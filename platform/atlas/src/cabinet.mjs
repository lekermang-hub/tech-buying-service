import fs from "node:fs/promises";
import { readLedger } from "./ledger.mjs";

export const plans = ["FREE", "START", "PLUS", "PRO"];

export async function openCabinet({ cabinetsFile, accountId }) {
  if (!accountId) return { ok: false, code: "bad_account" };
  const rows = await readLedger(cabinetsFile);
  const existing = rows.find((row) => row.accountId === accountId);
  if (existing) return { ok: true, cabinet: existing };
  const cabinet = {
    accountId,
    planId: "FREE",
    status: "draft",
    balanceRub: 0,
    shopPayment: false,
    history: [{ at: new Date().toISOString(), planId: "FREE" }],
  };
  rows.push(cabinet);
  await fs.writeFile(cabinetsFile, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
  return { ok: true, cabinet };
}

export async function assignPlan({ cabinetsFile, accountId, planId }) {
  if (!plans.includes(planId)) return { ok: false, code: "unknown_plan" };
  const opened = await openCabinet({ cabinetsFile, accountId });
  if (!opened.ok) return opened;
  const rows = await readLedger(cabinetsFile);
  const cabinet = rows.find((row) => row.accountId === accountId);
  cabinet.planId = planId;
  cabinet.history.push({ at: new Date().toISOString(), planId });
  await fs.writeFile(cabinetsFile, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
  return { ok: true, cabinet };
}

export async function cabinetView({ cabinetsFile, accountId }) {
  const opened = await openCabinet({ cabinetsFile, accountId });
  if (!opened.ok) return opened;
  return {
    ok: true,
    accountId,
    planId: opened.cabinet.planId,
    status: opened.cabinet.status,
    balanceRub: opened.cabinet.balanceRub,
    shopPayment: false,
    tariffFinal: false,
  };
}
