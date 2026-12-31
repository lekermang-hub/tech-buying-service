import fs from "node:fs/promises";
import path from "node:path";
import { streamChat } from "../brain/polza-chat.mjs";
import { CORE } from "../config.mjs";
import { recordSpend } from "../polza/spend.mjs";
import { synthesizeDeepVoice } from "../voice/polza-tts.mjs";
import { downloadMedia, editImage, generateImage, generateMusic, generateVideo } from "./polza-media.mjs";

export async function renderPaidStudio({ outDir, product, plan, apiKey, spendFile }) {
  await fs.mkdir(outDir, { recursive: true });
  const artifacts = {};
  const errors = [];
  let spentRub = 0;

  if (plan.wantsCard) {
    const image = await generateImage(
      `Photorealistic studio product photo of ${product}, amber glass bottle, clean dark background, soft light, commercial catalog shot, no text`,
      { apiKey },
    );
    artifacts.card = await saveGenerated(outDir, "card", "card.png", image);
    spentRub += await noteSpend(spendFile, "image", image);
    if (!image.ok) errors.push({ step: "card", ...safeError(image) });
  }

  if (plan.wantsPhoto && artifacts.card?.ok) {
    const edited = await editImage(
      `Keep the same product ${product}. Make a cleaner commercial photo: richer amber highlights, darker premium background, no text.`,
      { url: artifacts.card.url, bytes: artifacts.card.bytesBuffer },
      { apiKey },
    );
    artifacts.photo = await saveGenerated(outDir, "photo", "edited.png", edited);
    spentRub += await noteSpend(spendFile, "photo", edited);
    if (!edited.ok) errors.push({ step: "photo", ...safeError(edited) });
  }

  if (plan.wantsVideo) {
    const video = await generateVideo(
      `Cinematic 3-second commercial shot of ${product}, amber glass bottle on a dark table, slow camera move, premium lighting, no text`,
      { apiKey, imageUrl: artifacts.photo?.url || artifacts.card?.url },
    );
    artifacts.video = await saveGenerated(outDir, "video", "promo.mp4", video);
    spentRub += await noteSpend(spendFile, "video", video);
    if (!video.ok) errors.push({ step: "video", ...safeError(video) });
  }

  if (plan.wantsMusic) {
    const music = await generateMusic(`Premium instrumental ambient commercial bed for ${product}, warm, short, no vocals`, { apiKey });
    artifacts.music = await saveGenerated(outDir, "music", "track.mp3", music);
    spentRub += await noteSpend(spendFile, "music", music);
    if (!music.ok) errors.push({ step: "music", ...safeError(music) });
  }

  if (plan.wantsVoice !== false) {
    const speech = await synthesizeDeepVoice(`Представляю ${product}. Это готовый проект АТОМ, его можно продолжить.`, { apiKey, stream: true });
    artifacts.voice = await saveSpeech(outDir, speech);
    spentRub += await noteSpend(spendFile, "tts", speech);
    if (!speech.ok) errors.push({ step: "voice", ...safeError(speech) });
  }

  const brief = await streamChat(
    [
      { role: "system", content: "Ты АТОМ. Напиши короткий документ проекта на русском: название, описание, свойства, предложение. Без выдуманных цен." },
      { role: "user", content: `Товар: ${product}` },
    ],
    { apiKey, maxTokens: 280 },
  );
  spentRub += await noteSpend(spendFile, "chat", brief);
  artifacts.document = await saveDocument(outDir, product, brief.text || `${product}. Проект АТОМ.`);
  artifacts.site = await saveSite(outDir, product, artifacts, brief.text || product);

  const project = {
    product,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    continueFrom: path.basename(outDir),
    artifacts: publicArtifacts(artifacts),
    paidGeneration: true,
    published: false,
    spentRub: round(spentRub),
    errors,
    voiceId: CORE.voiceId,
  };
  await fs.writeFile(path.join(outDir, "project.json"), `${JSON.stringify(project, null, 2)}\n`, "utf8");
  return {
    ok: Boolean(artifacts.card?.ok || artifacts.video?.ok || artifacts.site?.html),
    outDir,
    artifacts: publicArtifacts(artifacts),
    project,
    spentRub: round(spentRub),
    errors,
  };
}

async function saveGenerated(outDir, folder, filename, media) {
  const dir = path.join(outDir, folder);
  await fs.mkdir(dir, { recursive: true });
  const dest = path.join(dir, filename);
  if (!media?.ok) return { ok: false, code: media?.code || "media_failed", detail: media?.detail || null, model: media?.model || null, requestId: media?.requestId || null };
  if (media.b64) {
    const bytes = Buffer.from(media.b64, "base64");
    await fs.writeFile(dest, bytes);
    return { ok: true, path: dest, url: media.url || null, bytes: bytes.length, bytesBuffer: bytes, model: media.model, totalMs: media.totalMs, spentRub: media.spentRub, requestId: media.requestId || null };
  }
  if (media.url) {
    const saved = await downloadMedia(media.url, dest);
    const bytes = await fs.readFile(dest);
    return { ok: true, path: dest, url: media.url, bytes: saved.bytes, bytesBuffer: bytes, model: media.model, totalMs: media.totalMs, spentRub: media.spentRub, requestId: media.requestId || null };
  }
  return { ok: false, code: "media_empty", model: media.model };
}

async function saveSpeech(outDir, speech) {
  const dir = path.join(outDir, "voice");
  await fs.mkdir(dir, { recursive: true });
  const dest = path.join(dir, "offer.mp3");
  if (!speech?.ok || !speech.audio) return { ok: false, code: speech?.code || "tts_failed" };
  await fs.writeFile(dest, speech.audio);
  return {
    ok: true,
    path: dest,
    bytes: speech.audio.length,
    engine: speech.engine,
    voiceId: speech.voiceId,
    firstChunkMs: speech.firstChunkMs,
    totalMs: speech.totalMs,
    spentRub: speech.spentRub,
  };
}

async function saveDocument(outDir, product, text) {
  const dir = path.join(outDir, "document");
  await fs.mkdir(dir, { recursive: true });
  const html = path.join(dir, "brief.html");
  const txt = path.join(dir, "brief.txt");
  await fs.writeFile(txt, `${text}\n`, "utf8");
  await fs.writeFile(
    html,
    `<!doctype html><html lang="ru"><meta charset="utf-8"><title>${escapeHtml(product)} — документ</title>
<body style="margin:0;background:#050810;color:#F5F7FC;font-family:Segoe UI,sans-serif">
<main style="max-width:760px;margin:40px auto;padding:32px;background:#101B32;border-radius:24px">
<h1>${escapeHtml(product)}</h1>
<p>${escapeHtml(text).replaceAll("\n", "<br>")}</p>
</main></body></html>`,
    "utf8",
  );
  return { ok: true, html, txt };
}

async function saveSite(outDir, product, artifacts, text) {
  const dir = path.join(outDir, "site");
  await fs.mkdir(dir, { recursive: true });
  const html = path.join(dir, "index.html");
  await fs.writeFile(
    html,
    `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(product)} — АТОМ</title>
<style>
body{margin:0;background:#050810;color:#F5F7FC;font-family:Segoe UI,sans-serif}
main{max-width:880px;margin:0 auto;padding:32px}
img,video,audio{width:100%;border-radius:20px;background:#101B32;margin:12px 0}
.card{background:#101B32;padding:24px;border-radius:20px;margin:20px 0}
a{color:#B9D7FF}
</style></head>
<body><main>
<p>Один интеллект. Безграничные возможности</p>
<h1>${escapeHtml(product)}</h1>
<div class="card"><p>${escapeHtml(text)}</p></div>
${artifacts.card?.ok ? `<img src="../card/card.png" alt="${escapeHtml(product)}">` : ""}
${artifacts.photo?.ok ? `<img src="../photo/edited.png" alt="Обработанное фото">` : ""}
${artifacts.video?.ok ? `<video src="../video/promo.mp4" controls></video>` : ""}
${artifacts.music?.ok ? `<audio src="../music/track.mp3" controls></audio>` : ""}
${artifacts.voice?.ok ? `<audio src="../voice/offer.mp3" controls></audio>` : ""}
${artifacts.document?.html ? `<p><a href="../document/brief.html">Документ проекта</a></p>` : ""}
</main></body></html>`,
    "utf8",
  );
  return { ok: true, html };
}

function publicArtifacts(artifacts) {
  const out = {};
  for (const [key, value] of Object.entries(artifacts)) {
    if (!value) continue;
    const { bytesBuffer, ...rest } = value;
    out[key] = rest;
  }
  return out;
}

async function noteSpend(spendFile, kind, result) {
  const spentRub = Number(result?.spentRub || 0);
  if (!spendFile || !result?.ok || !spentRub) return spentRub;
  await recordSpend(spendFile, { kind, spentRub, model: result.model || result.engine || null });
  return spentRub;
}

function safeError(result) {
  return { code: result?.code || "failed", status: result?.status || null, detail: result?.detail || null };
}

function round(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
