import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { estimateStudio } from "../src/brain/cost.mjs";
import { parseStudioTask, buildPlan } from "../src/studio/plan.mjs";
import { renderPaidStudio } from "../src/studio/live.mjs";
import { loadPolzaKey } from "../src/polza/key.mjs";
import { assertDailyBudget } from "../src/polza/spend.mjs";

const apiKey = await loadPolzaKey();
if (!apiKey) {
  console.log(JSON.stringify({ ok: false, code: "missing_key" }));
  process.exit(1);
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const spendFile = path.join(root, "data/runtime/polza-spend.json");
const task = parseStudioTask("создай карточку товара «Янтарный флакон», обработай фото, рекламное видео, музыку, документ и сайт");
const plan = buildPlan(task, "Янтарный флакон");
const budget = await assertDailyBudget(spendFile, plan.estimate.estimatedRub);
if (!budget.ok) {
  console.log(JSON.stringify({ ok: false, budget }, null, 2));
  process.exit(1);
}

const outDir = path.join(root, "data/runtime/polza-probe/studio-amber");
const started = Date.now();
const rendered = await renderPaidStudio({
  outDir,
  product: "Янтарный флакон",
  plan: task,
  apiKey,
  spendFile,
});
const report = {
  measuredAt: new Date().toISOString(),
  ok: rendered.ok,
  totalMs: Date.now() - started,
  estimate: estimateStudio(),
  spentRub: rendered.spentRub,
  errors: rendered.errors,
  artifacts: Object.fromEntries(
    Object.entries(rendered.artifacts || {}).map(([key, value]) => [
      key,
      {
        ok: value.ok !== false,
        path: value.path || value.html || value.txt || null,
        bytes: value.bytes || null,
        model: value.model || value.engine || null,
        totalMs: value.totalMs || null,
        requestId: value.requestId || null,
      },
    ]),
  ),
  project: rendered.project?.continueFrom || null,
};
await fs.writeFile(path.join(root, "data/runtime/polza-probe/studio-real.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
if (!rendered.ok) process.exit(1);
