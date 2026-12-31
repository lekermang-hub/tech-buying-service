import fs from "node:fs/promises";
import { CORE } from "../config.mjs";
import { redactSecret } from "../polza/key.mjs";

const BASE = "https://polza.ai/api/v1";

export async function generateImage(prompt, { apiKey, signal } = {}) {
  const media = await generateMedia({
    apiKey,
    signal,
    model: CORE.imageModel,
    input: {
      prompt: String(prompt ?? "").slice(0, 1500),
      aspect_ratio: "1:1",
      image_resolution: "1K",
    },
    fallbackCostRub: 1.2,
    timeoutMs: 90000,
  });
  if (media.ok) return media;
  return generateImageLegacy(prompt, { apiKey, signal });
}

async function generateImageLegacy(prompt, { apiKey, signal } = {}) {
  if (!apiKey) return { ok: false, code: "missing_key" };
  const started = Date.now();
  const response = await fetch(`${BASE}/images/generations`, {
    method: "POST",
    signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CORE.imageModel,
      prompt: String(prompt ?? "").slice(0, 1500),
      n: 1,
      size: "1024x1024",
    }),
  });
  const raw = await response.text();
  if (!response.ok) {
    return { ok: false, code: "image_failed", status: response.status, detail: redactSecret(raw, apiKey).slice(0, 400) };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, code: "image_bad_json" };
  }
  const item = parsed?.data?.[0] ?? parsed;
  const b64 = item?.b64_json || item?.b64 || null;
  const url = item?.url || parsed?.url || null;
  const requestId = parsed?.requestId || parsed?.id || item?.id || null;
  if (!b64 && !url && requestId) {
    const polled = await pollMedia(requestId, { apiKey, signal, started, timeoutMs: 90000 });
    return { ...polled, requestId, model: CORE.imageModel };
  }
  return {
    ok: Boolean(b64 || url),
    model: CORE.imageModel,
    requestId,
    url,
    b64,
    totalMs: Date.now() - started,
    spentRub: Number(parsed?.usage?.cost_rub ?? parsed?.cost_rub ?? 1.2),
  };
}

export async function editImage(prompt, image, { apiKey, signal } = {}) {
  const data = image?.url
    ? { type: "url", data: image.url }
    : { type: "base64", data: Buffer.from(image?.bytes || []).toString("base64") };
  return generateMedia({
    apiKey,
    signal,
    model: CORE.imageEditModel,
    input: {
      prompt: String(prompt ?? "").slice(0, 1500),
      aspect_ratio: "1:1",
      images: [data],
    },
    fallbackCostRub: 2.9,
    timeoutMs: 90000,
  });
}

export async function generateVideo(prompt, { apiKey, signal, imageUrl } = {}) {
  const input = {
    prompt: String(prompt ?? "").slice(0, 2400),
    aspect_ratio: "16:9",
    duration: String(CORE.videoDurationSec),
    mode: "std",
    sound: "false",
    images: imageUrl ? [{ type: "url", data: imageUrl }] : [],
  };
  return generateMedia({
    apiKey,
    signal,
    model: CORE.videoModel,
    input,
    fallbackCostRub: 10 * CORE.videoDurationSec,
    timeoutMs: 300000,
  });
}

export async function generateMusic(prompt, { apiKey, signal } = {}) {
  return generateMedia({
    apiKey,
    signal,
    model: CORE.musicModel,
    input: {
      prompt: String(prompt ?? "").slice(0, 800),
      instrumental: true,
    },
    fallbackCostRub: 15,
    timeoutMs: 240000,
  });
}

export async function generateMedia({ apiKey, signal, model, input, fallbackCostRub = 0, timeoutMs = 120000 }) {
  if (!apiKey) return { ok: false, code: "missing_key" };
  const started = Date.now();
  const response = await fetch(`${BASE}/media`, {
    method: "POST",
    signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, input, async: true }),
  });
  const raw = await response.text();
  if (!response.ok) {
    return { ok: false, code: "media_failed", status: response.status, model, detail: redactSecret(raw, apiKey).slice(0, 400) };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, code: "media_bad_json", model };
  }
  const ready = extractMedia(parsed);
  if (ready.url || ready.b64) {
    return finishMedia(ready, { model, parsed, started, fallbackCostRub });
  }
  const requestId = parsed?.id || parsed?.requestId || parsed?.data?.id || null;
  if (!requestId) {
    return { ok: false, code: "media_no_id", model, detail: redactSecret(raw, apiKey).slice(0, 300) };
  }
  const polled = await pollMedia(requestId, { apiKey, signal, started, timeoutMs });
  return { ...polled, requestId, model };
}

export async function downloadMedia(url, dest) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download_failed_${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(dest, bytes);
  return { dest, bytes: bytes.length, contentType: response.headers.get("content-type") };
}

async function pollMedia(requestId, { apiKey, signal, started, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const response = await fetch(`${BASE}/media/${requestId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal,
    });
    const raw = await response.text();
    if (!response.ok) continue;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }
    const status = String(parsed.status || parsed.state || "").toLowerCase();
    const ready = extractMedia(parsed);
    if (ready.url || ready.b64) {
      return finishMedia(ready, { model: parsed.model, parsed, started, fallbackCostRub: 0, status });
    }
    if (["failed", "error", "canceled", "cancelled"].includes(status)) {
      return {
        ok: false,
        code: "media_failed",
        status,
        detail: redactSecret(raw, apiKey).slice(0, 300),
        totalMs: Date.now() - started,
      };
    }
  }
  return { ok: false, code: "media_timeout", requestId, totalMs: Date.now() - started };
}

function extractMedia(parsed) {
  const data = parsed?.data;
  const item = Array.isArray(data) ? data[0] : data && typeof data === "object" ? data : parsed?.output ?? parsed;
  const url =
    item?.url ||
    parsed?.url ||
    parsed?.data?.url ||
    parsed?.output?.url ||
    parsed?.audio_url ||
    parsed?.video_url ||
    parsed?.data?.[0]?.url ||
    parsed?.result?.url ||
    null;
  const b64 = item?.b64_json || parsed?.b64_json || parsed?.data?.b64_json || parsed?.data?.[0]?.b64_json || null;
  return { url, b64 };
}

function finishMedia(ready, { model, parsed, started, fallbackCostRub, status }) {
  return {
    ok: true,
    model: model || parsed?.model || null,
    url: ready.url,
    b64: ready.b64,
    status: status || parsed?.status || "completed",
    totalMs: Date.now() - started,
    spentRub: Number(parsed?.usage?.cost_rub ?? parsed?.cost_rub ?? fallbackCostRub ?? 0),
  };
}
