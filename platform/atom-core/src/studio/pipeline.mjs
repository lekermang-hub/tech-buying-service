import { randomUUID } from "node:crypto";
import path from "node:path";
import { writeReceipt } from "../brain/cost.mjs";
import { openOnPhone, runDeviceAction } from "../devices/bridge.mjs";
import { getJob, saveJob } from "../jobs.mjs";
import { loadPolzaKey } from "../polza/key.mjs";
import { assertDailyBudget } from "../polza/spend.mjs";
import { renderPaidStudio } from "./live.mjs";
import { buildPlan, parseStudioTask } from "./plan.mjs";
import { renderStudioResults } from "./render.mjs";

export async function prepareStudio(files, text, productOverride) {
  const task = parseStudioTask(text);
  if (!task.ok) return { ok: false, code: "not_studio" };
  const product = productOverride || task.product;
  if (!product) {
    return {
      ok: true,
      status: "need_product",
      question: "Как называется товар для карточки, ролика и сайта?",
      task,
    };
  }
  const plan = buildPlan(task, product);
  const job = {
    id: randomUUID(),
    status: "awaiting_confirmation",
    text,
    product,
    task,
    plan,
    createdAt: new Date().toISOString(),
  };
  files.jobs.set(job.id, job);
  if (files.jobsFile) await saveJob(files.jobsFile, job);
  await writeReceipt(files, {
    reason: "смета студии, без списания",
    estimatedRub: plan.estimate.estimatedRub,
    spentRub: 0,
    taskId: job.id,
  });
  return { ok: true, status: job.status, job };
}

export async function confirmStudio(files, { jobId, consent, saveToPc = true, openWindows = false }) {
  const job = files.jobs.get(jobId) || (files.jobsFile ? await getJob(files.jobsFile, jobId) : null);
  if (!job) return { ok: false, code: "unknown_job" };
  files.jobs.set(job.id, job);
  if (consent !== "СОГЛАСЕН") return { ok: false, code: "consent_required", job };
  if (job.status === "done" && job.result) return { ok: true, job, replayed: true };
  job.status = "running";
  if (files.jobsFile) await saveJob(files.jobsFile, job);
  const outDir = path.join(files.resultsDir, job.id);
  const apiKey = await loadPolzaKey();
  const budget = apiKey ? await assertDailyBudget(files.spendFile, job.plan.estimate.estimatedRub) : { ok: false, code: "missing_key" };
  const rendered =
    apiKey && budget.ok
      ? await renderPaidStudio({
          outDir,
          product: job.product,
          plan: job.task,
          apiKey,
          spendFile: files.spendFile,
        })
      : await renderStudioResults({ outDir, product: job.product, plan: job.task });
  const saved = saveToPc
    ? await runDeviceAction(files, {
        action: "save_results",
        consent,
        resultsDir: outDir,
      })
    : { ok: true, executed: false };
  const opened = openWindows
    ? await runDeviceAction(files, {
        action: "open_results",
        consent,
        resultsDir: saved.path || outDir,
        open: true,
      })
    : { ok: true, executed: false };
  const phone = job.task.wantsPhone ? await openOnPhone(saved.path || outDir) : null;
  job.status = rendered.ok ? "done" : "partial";
  job.result = {
    rendered,
    saved,
    opened,
    phone,
    paid: Boolean(apiKey && budget.ok),
    standFallback: !(apiKey && budget.ok),
    note: apiKey && budget.ok
      ? "Платный контур Polza. Это стенд, не публикация atoq.ru."
      : "Локальная сборка стенда без модели. Не считать генерацией нейросети.",
  };
  if (files.jobsFile) await saveJob(files.jobsFile, job);
  await writeReceipt(files, {
    reason: apiKey && budget.ok ? "студия выполнена платными моделями Polza" : "студия выполнена локальной проверкой, платный вызов недоступен",
    estimatedRub: job.plan.estimate.estimatedRub,
    spentRub: rendered.spentRub || 0,
    taskId: job.id,
  });
  return { ok: Boolean(rendered.ok), job, code: rendered.ok ? undefined : "studio_partial" };
}
