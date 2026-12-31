import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolzaKey, redactSecret } from "../src/polza/key.mjs";
import { CORE } from "../src/config.mjs";

const apiKey = await loadPolzaKey();
if (!apiKey) {
  console.log(JSON.stringify({ ok: false, code: "missing_key" }));
  process.exit(1);
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");
const imageUrl = "https://s3.polza.ai/f/org_2151516385981501441/2026/12/t_8a64fb59-7af7-4fd6-b67a-2c8c1bbbaf54.jpg";
const started = Date.now();
const created = await fetch("https://polza.ai/api/v1/media", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: CORE.videoModel,
    async: true,
    input: {
      prompt: "Cinematic 3-second commercial shot of an amber glass dropper bottle on a dark table, slow camera move, premium lighting, no text",
      aspect_ratio: "16:9",
      duration: "3",
      mode: "std",
      sound: "false",
      images: [{ type: "url", data: imageUrl }],
    },
  }),
});
const createdRaw = await created.text();
const createdJson = safeJson(createdRaw);
const requestId = createdJson?.id || createdJson?.requestId || null;
const polls = [];
let media = createdJson;
if (requestId) {
  for (let i = 0; i < 90; i++) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const statusRes = await fetch(`https://polza.ai/api/v1/media/${requestId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const statusRaw = await statusRes.text();
    media = safeJson(statusRaw) || { raw: redactSecret(statusRaw, apiKey).slice(0, 400) };
    polls.push({
      atMs: Date.now() - started,
      http: statusRes.status,
      status: media?.status || media?.state || null,
      keys: media && typeof media === "object" ? Object.keys(media) : [],
      url: media?.url || media?.output?.url || media?.data?.[0]?.url || media?.video_url || null,
    });
    const status = String(media?.status || media?.state || "").toLowerCase();
    if (polls.at(-1).url || ["completed", "failed", "error", "canceled"].includes(status)) break;
  }
}

const url = media?.url || media?.output?.url || media?.data?.[0]?.url || media?.video_url || null;
let saved = null;
if (url) {
  const file = await fetch(url);
  const bytes = Buffer.from(await file.arrayBuffer());
  const dest = path.join(root, "data/runtime/polza-probe/studio-amber/video/promo.mp4");
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, bytes);
  saved = { dest, bytes: bytes.length };
}

const report = {
  measuredAt: new Date().toISOString(),
  createHttp: created.status,
  createKeys: createdJson && typeof createdJson === "object" ? Object.keys(createdJson) : [],
  createStatus: createdJson?.status || null,
  requestId,
  createDetail: created.ok ? null : redactSecret(createdRaw, apiKey).slice(0, 400),
  polls: polls.slice(-8),
  finalStatus: media?.status || null,
  url: Boolean(url),
  saved,
  totalMs: Date.now() - started,
  spentRub: Number(media?.usage?.cost_rub ?? createdJson?.usage?.cost_rub ?? 0),
};
await fs.writeFile(path.join(outDir, "video-probe.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));

function safeJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
