import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeFiles, handleTurn, handleConfirm } from "../src/runtime.mjs";
import { inventory } from "../src/devices/bridge.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data/runtime");
const files = runtimeFiles(dataDir);
const command =
  "АТОМ, создай карточку товара «Янтарный флакон», рекламное видео и сайт, сохрани результаты на моём ПК и открой их на телефоне";

const started = Date.now();
const turn = await handleTurn(files, { text: command, product: "Янтарный флакон", speak: false });
if (turn.studio?.status !== "awaiting_confirmation") {
  console.log(JSON.stringify({ ok: false, turn }, null, 2));
  process.exit(1);
}
const confirmed = await handleConfirm(files, {
  jobId: turn.studio.job.id,
  consent: "СОГЛАСЕН",
  saveToPc: true,
  openWindows: false,
});

const artifacts = confirmed.job?.result?.rendered?.artifacts ?? {};
const checks = {};
for (const [name, file] of Object.entries({
  card: artifacts.card?.png,
  video: artifacts.video?.mp4,
  site: artifacts.site?.html,
  project: artifacts.project,
})) {
  if (!file) {
    checks[name] = { ok: false };
    continue;
  }
  const stat = await fs.stat(file);
  checks[name] = { ok: stat.size > 0, bytes: stat.size, file };
}

const savedPath = confirmed.job?.result?.saved?.path;
const savedExists = savedPath ? await exists(path.join(savedPath, "project.json")) : false;
const report = {
  ok: confirmed.ok === true && checks.card?.ok && checks.video?.ok && checks.site?.ok && savedExists,
  command,
  durationMs: Date.now() - started,
  plan: turn.studio.job.plan,
  estimate: turn.studio.job.plan.estimate,
  spentRub: 0,
  savedPath,
  savedExists,
  phone: confirmed.job?.result?.phone,
  devices: await inventory(),
  checks,
  hostname: os.hostname(),
  published: false,
};
await fs.mkdir(dataDir, { recursive: true });
await fs.writeFile(path.join(dataDir, "experiment.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);

async function exists(file) {
  try {
    await fs.stat(file);
    return true;
  } catch {
    return false;
  }
}
