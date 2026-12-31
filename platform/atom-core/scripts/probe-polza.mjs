import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");
const { loadPolzaKey } = await import("../src/polza/key.mjs");
const key = await loadPolzaKey();
if (!key) {
  console.log(JSON.stringify({ ok: false, code: "missing_key" }));
  process.exit(1);
}

const BASE = "https://polza.ai/api/v1";
const DAILY_MAIN_LIMIT_RUB = 300;
let spentRub = 0;

await fs.mkdir(outDir, { recursive: true });

function redact(text) {
  return String(text ?? "").split(key).join("[redacted]");
}

async function post(pathname, body, { binary = false } = {}) {
  const started = Date.now();
  const response = await fetch(`${BASE}${pathname}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const firstByteMs = Date.now() - started;
  const contentType = response.headers.get("content-type") || "";
  if (binary || contentType.startsWith("audio/") || contentType.includes("octet-stream") || contentType.includes("text/event-stream")) {
    const reader = response.body.getReader();
    const chunks = [];
    let firstChunkMs = null;
    let bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (firstChunkMs == null) firstChunkMs = Date.now() - started;
      chunks.push(Buffer.from(value));
      bytes += value.byteLength;
    }
    const buf = Buffer.concat(chunks);
    return {
      ok: response.ok,
      status: response.status,
      contentType,
      firstByteMs,
      firstChunkMs,
      totalMs: Date.now() - started,
      bytes,
      preview: contentType.includes("json") || contentType.includes("text") ? redact(buf.toString("utf8").slice(0, 400)) : null,
      buffer: buf,
    };
  }
  const raw = await response.text();
  return {
    ok: response.ok,
    status: response.status,
    contentType,
    firstByteMs,
    firstChunkMs: firstByteMs,
    totalMs: Date.now() - started,
    bytes: Buffer.byteLength(raw),
    preview: redact(raw.slice(0, 500)),
    raw,
  };
}

function addCost(value) {
  const n = Number(value);
  if (Number.isFinite(n)) spentRub += n;
}

const report = {
  measuredAt: new Date().toISOString(),
  liveBuildHint: "checked separately",
  voice: "Deep_Voice_Man",
  model: "minimax/speech-2.8-turbo",
  dailyMainLimitRub: DAILY_MAIN_LIMIT_RUB,
  tests: {},
};

const phrase = "Готов.";
const ttsPlain = await post("/audio/speech", {
  model: "minimax/speech-2.8-turbo",
  input: phrase,
  voice: "Deep_Voice_Man",
  response_format: "mp3",
});
let plainAudio = null;
if (ttsPlain.raw) {
  try {
    const parsed = JSON.parse(ttsPlain.raw);
    addCost(parsed?.usage?.cost_rub ?? parsed?.usage?.cost);
    if (parsed.audio) {
      plainAudio = Buffer.from(parsed.audio, "base64");
      await fs.writeFile(path.join(outDir, "deep-voice-plain.mp3"), plainAudio);
    }
    report.tests.ttsPlain = {
      ok: ttsPlain.ok && Boolean(parsed.audio),
      status: ttsPlain.status,
      contentType: ttsPlain.contentType,
      totalMs: ttsPlain.totalMs,
      model: parsed.model ?? null,
      voiceReturned: parsed.voice ?? null,
      contentTypeAudio: parsed.contentType ?? null,
      duration: parsed.duration ?? null,
      usage: parsed.usage ?? null,
      audioBytes: plainAudio?.length ?? 0,
      keys: Object.keys(parsed),
    };
  } catch {
    report.tests.ttsPlain = { ok: false, status: ttsPlain.status, preview: ttsPlain.preview };
  }
} else {
  report.tests.ttsPlain = { ok: false, status: ttsPlain.status, preview: ttsPlain.preview };
}

if (spentRub < DAILY_MAIN_LIMIT_RUB) {
  const ttsStream = await post(
    "/audio/speech",
    {
      model: "minimax/speech-2.8-turbo",
      input: phrase,
      voice: "Deep_Voice_Man",
      response_format: "mp3",
      stream_format: "audio",
    },
    { binary: true },
  );
  const looksJson = ttsStream.contentType.includes("json") || (ttsStream.buffer && ttsStream.buffer.subarray(0, 1).toString() === "{");
  if (looksJson) {
    try {
      const parsed = JSON.parse(ttsStream.buffer.toString("utf8"));
      addCost(parsed?.usage?.cost_rub ?? parsed?.usage?.cost);
      report.tests.ttsStreamAudio = {
        ok: ttsStream.ok,
        status: ttsStream.status,
        contentType: ttsStream.contentType,
        firstChunkMs: ttsStream.firstChunkMs,
        totalMs: ttsStream.totalMs,
        mode: "json-base64",
        usage: parsed.usage ?? null,
        audioBytes: parsed.audio ? Buffer.from(parsed.audio, "base64").length : 0,
        keys: Object.keys(parsed),
      };
    } catch {
      report.tests.ttsStreamAudio = { ok: false, status: ttsStream.status, preview: ttsStream.preview };
    }
  } else if (ttsStream.buffer) {
    await fs.writeFile(path.join(outDir, "deep-voice-stream.mp3"), ttsStream.buffer);
    report.tests.ttsStreamAudio = {
      ok: ttsStream.ok && ttsStream.bytes > 100,
      status: ttsStream.status,
      contentType: ttsStream.contentType,
      firstChunkMs: ttsStream.firstChunkMs,
      totalMs: ttsStream.totalMs,
      mode: "binary-stream",
      bytes: ttsStream.bytes,
    };
  } else {
    report.tests.ttsStreamAudio = { ok: false, status: ttsStream.status, preview: ttsStream.preview };
  }
}

if (spentRub < DAILY_MAIN_LIMIT_RUB) {
  const ttsSse = await post(
    "/audio/speech",
    {
      model: "minimax/speech-2.8-turbo",
      input: phrase,
      voice: "Deep_Voice_Man",
      response_format: "mp3",
      stream_format: "sse",
    },
    { binary: true },
  );
  const text = ttsSse.buffer ? ttsSse.buffer.toString("utf8") : "";
  await fs.writeFile(path.join(outDir, "deep-voice-sse.txt"), redact(text).slice(0, 4000), "utf8");
  report.tests.ttsStreamSse = {
    ok: ttsSse.ok,
    status: ttsSse.status,
    contentType: ttsSse.contentType,
    firstChunkMs: ttsSse.firstChunkMs,
    totalMs: ttsSse.totalMs,
    bytes: ttsSse.bytes,
    preview: redact(text.slice(0, 240)),
  };
}

if (spentRub < DAILY_MAIN_LIMIT_RUB) {
  const chatStarted = Date.now();
  const response = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "deepseek/deepseek-v4.1-flash-1214",
      stream: true,
      max_tokens: 40,
      messages: [
        { role: "system", content: "Отвечай одним коротким предложением по-русски." },
        { role: "user", content: "Скажи, что ты готов помочь с карточкой товара." },
      ],
    }),
  });
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let firstTokenMs = null;
  let text = "";
  let raw = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    raw += decoder.decode(value, { stream: true });
    if (firstTokenMs == null && raw.includes("data:")) firstTokenMs = Date.now() - chatStarted;
    for (const line of raw.split("\n")) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload);
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) text += delta;
        if (parsed.usage) addCost(parsed.usage.cost_rub ?? parsed.usage.cost);
      } catch {
        /* incomplete SSE line */
      }
    }
  }
  report.tests.chatStream = {
    ok: response.ok && text.trim().length > 0,
    status: response.status,
    firstTokenMs,
    totalMs: Date.now() - chatStarted,
    text: text.trim().slice(0, 240),
  };
}

report.spentRubObserved = Math.round(spentRub * 10000) / 10000;
report.withinMainLimit = spentRub <= DAILY_MAIN_LIMIT_RUB;
await fs.writeFile(path.join(outDir, "probe.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
if (!report.tests.ttsPlain?.ok) process.exit(1);
