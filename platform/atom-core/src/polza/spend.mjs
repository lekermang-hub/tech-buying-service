import { appendLedger, readLedger } from "../../../atlas/src/ledger.mjs";
import { CORE } from "../config.mjs";

export async function todaySpend(spendFile) {
  const rows = await readLedger(spendFile);
  const day = new Date().toISOString().slice(0, 10);
  return rows
    .filter((row) => String(row.at || "").startsWith(day))
    .reduce((sum, row) => sum + Number(row.spentRub || 0), 0);
}

export async function assertDailyBudget(spendFile, estimateRub, surface = "main") {
  const limit = surface === "staff" ? CORE.staffDailyLimitRub : CORE.mainDailyLimitRub;
  const spent = await todaySpend(spendFile);
  if (spent + Number(estimateRub || 0) > limit) {
    return {
      ok: false,
      code: "daily_limit",
      spentRub: round(spent),
      limitRub: limit,
      reason: `Суточный лимит ${limit} ₽ уже выбран или будет превышен.`,
    };
  }
  return { ok: true, spentRub: round(spent), limitRub: limit };
}

export async function recordSpend(spendFile, { kind, spentRub, model, detail }) {
  const row = {
    at: new Date().toISOString(),
    kind,
    model: model ?? null,
    spentRub: round(spentRub),
    detail: detail ?? null,
    shopPayment: false,
    productionLedger: false,
  };
  await appendLedger(spendFile, row);
  return row;
}

function round(value) {
  return Math.round(Number(value || 0) * 10000) / 10000;
}
