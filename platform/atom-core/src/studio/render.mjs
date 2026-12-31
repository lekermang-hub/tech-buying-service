import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export async function renderStudioResults({ outDir, product, plan }) {
  await fs.mkdir(outDir, { recursive: true });
  const artifacts = {};
  if (plan.wantsCard) artifacts.card = await renderCard(outDir, product);
  if (plan.wantsVideo) artifacts.video = await renderVideo(outDir, product, artifacts.card?.png);
  if (plan.wantsSite) artifacts.site = await renderSite(outDir, product, artifacts);
  const project = {
    product,
    createdAt: new Date().toISOString(),
    artifacts,
    paidGeneration: false,
    published: false,
  };
  await fs.writeFile(path.join(outDir, "project.json"), `${JSON.stringify(project, null, 2)}\n`, "utf8");
  artifacts.project = path.join(outDir, "project.json");
  return { ok: true, outDir, artifacts, project };
}

async function renderCard(outDir, product) {
  const dir = path.join(outDir, "card");
  await fs.mkdir(dir, { recursive: true });
  const specPath = path.join(dir, "spec.json");
  const png = path.join(dir, "card.png");
  const spec = {
    title: product,
    lead: "Карточка собрана на стенде АТОМ: название, свойства и короткое предложение.",
    points: ["Понятное имя товара", "Короткое описание для витрины", "Готово к сохранению на ПК"],
    footer: "АТОМ CORE 2027 · локальный стенд",
  };
  await fs.writeFile(specPath, `${JSON.stringify(spec, null, 2)}\n`, "utf8");
  const html = path.join(dir, "card.html");
  await fs.writeFile(
    html,
    `<!doctype html><meta charset="utf-8"><title>${escapeHtml(product)}</title>
<body style="margin:0;background:#050810;color:#F5F7FC;font-family:Segoe UI,sans-serif">
<main style="max-width:720px;margin:40px auto;padding:32px;background:#101B32;border-radius:24px">
<h1>${escapeHtml(product)}</h1>
<p>${escapeHtml(spec.lead)}</p>
<ul>${spec.points.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
</main></body>`,
    "utf8",
  );
  const py = await run("python", [path.join(root, "../../scripts/render_card.py"), specPath, png], 20000);
  if (py.code !== 0) throw Object.assign(new Error(py.stderr || "card_failed"), { code: "card_failed" });
  return { png, html, spec: specPath };
}

async function renderVideo(outDir, product, cardPng) {
  const dir = path.join(outDir, "video");
  await fs.mkdir(dir, { recursive: true });
  const mp4 = path.join(dir, "promo.mp4");
  const frame = path.join(dir, "frame.png");
  const specPath = path.join(dir, "spec.json");
  const input = cardPng || path.join(outDir, "card", "card.png");
  await fs.writeFile(specPath, `${JSON.stringify({ title: product }, null, 2)}\n`, "utf8");
  const framed = await run("python", [path.join(root, "../../scripts/render_promo.py"), specPath, input, frame], 20000);
  if (framed.code !== 0) throw Object.assign(new Error(framed.stderr || "promo_frame_failed"), { code: "video_failed" });
  const result = await run(
    "ffmpeg",
    ["-y", "-loop", "1", "-i", frame, "-t", "6", "-pix_fmt", "yuv420p", "-r", "25", mp4],
    30000,
  );
  if (result.code !== 0) throw Object.assign(new Error(result.stderr.slice(-400) || "video_failed"), { code: "video_failed" });
  const stat = await fs.stat(mp4);
  return { mp4, bytes: stat.size, durationSec: 6 };
}

async function renderSite(outDir, product, artifacts) {
  const dir = path.join(outDir, "site");
  await fs.mkdir(dir, { recursive: true });
  const html = path.join(dir, "index.html");
  const cardRel = artifacts.card ? "../card/card.png" : "";
  const videoRel = artifacts.video ? "../video/promo.mp4" : "";
  await fs.writeFile(
    html,
    `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(product)} — АТОМ</title>
<style>
body{margin:0;background:#050810;color:#F5F7FC;font-family:Segoe UI,sans-serif}
main{max-width:880px;margin:0 auto;padding:32px}
img,video{width:100%;border-radius:20px;background:#101B32}
.card{background:#101B32;padding:24px;border-radius:20px;margin:20px 0}
a{color:#B9D7FF}
</style></head>
<body><main>
<p>Один интеллект. Безграничные возможности</p>
<h1>${escapeHtml(product)}</h1>
<div class="card"><p>Сайт собран на локальном стенде АТОМ. Публикации на atoq.ru нет.</p></div>
${cardRel ? `<img src="${cardRel}" alt="${escapeHtml(product)}">` : ""}
${videoRel ? `<video src="${videoRel}" controls></video>` : ""}
</main></body></html>`,
    "utf8",
  );
  return { html };
}

function run(command, args, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

