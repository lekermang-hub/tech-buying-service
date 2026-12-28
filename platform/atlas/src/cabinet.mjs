import fs from "node:fs/promises";
import path from "node:path";
import { readLedger } from "./ledger.mjs";

export const plans = ["FREE", "START", "PLUS", "PRO"];
const memoryCabinets = new Map();

export function draftPlans() {
  return plans.slice();
}

export function resetCabinets() {
  memoryCabinets.clear();
}

export function openCabinet(accountIdOrOpts) {
  if (isFileCall(accountIdOrOpts)) return openCabinetFile(accountIdOrOpts);
  return openCabinetMemory(accountIdOrOpts);
}

export function assignPlan(accountIdOrOpts, planId) {
  if (isFileCall(accountIdOrOpts)) return assignPlanFile(accountIdOrOpts);
  return assignPlanMemory(accountIdOrOpts, planId);
}

export function cabinetView(accountIdOrOpts) {
  if (isFileCall(accountIdOrOpts)) return cabinetViewFile(accountIdOrOpts);
  return cabinetViewMemory(accountIdOrOpts);
}

function isFileCall(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function openCabinetMemory(accountId) {
  const id = normalizeAccountId(accountId);
  if (!id) return { ok: false, code: "bad_account" };
  if (!memoryCabinets.has(id)) memoryCabinets.set(id, createCabinet(id));
  return { ok: true, cabinet: publicCabinet(memoryCabinets.get(id)) };
}

function assignPlanMemory(accountId, planId) {
  const id = normalizeAccountId(accountId);
  if (!id) return { ok: false, code: "bad_account" };
  if (!plans.includes(planId)) return { ok: false, code: "unknown_plan" };
  const opened = openCabinetMemory(id);
  if (!opened.ok) return opened;
  const cabinet = memoryCabinets.get(id);
  const change = recordPlanChange(cabinet, planId);
  return { ok: true, cabinet: publicCabinet(cabinet), change };
}

function cabinetViewMemory(accountId) {
  const id = normalizeAccountId(accountId);
  if (!id) return { ok: false, code: "bad_account" };
  const cabinet = memoryCabinets.get(id);
  if (!cabinet) return { ok: false, code: "no_cabinet" };
  return viewOf(cabinet);
}

async function openCabinetFile({ cabinetsFile, accountId }) {
  if (!accountId) return { ok: false, code: "bad_account" };
  const rows = await readLedger(cabinetsFile);
  const existing = rows.find((row) => row.accountId === accountId);
  if (existing) return { ok: true, cabinet: publicCabinet(existing) };
  const cabinet = createCabinet(accountId);
  rows.push(cabinet);
  await writeCabinets(cabinetsFile, rows);
  return { ok: true, cabinet: publicCabinet(cabinet) };
}

async function assignPlanFile({ cabinetsFile, accountId, planId }) {
  if (!plans.includes(planId)) return { ok: false, code: "unknown_plan" };
  const opened = await openCabinetFile({ cabinetsFile, accountId });
  if (!opened.ok) return opened;
  const rows = await readLedger(cabinetsFile);
  const cabinet = rows.find((row) => row.accountId === accountId);
  const change = recordPlanChange(cabinet, planId);
  await writeCabinets(cabinetsFile, rows);
  return { ok: true, cabinet: publicCabinet(cabinet), change };
}

async function cabinetViewFile({ cabinetsFile, accountId }) {
  const opened = await openCabinetFile({ cabinetsFile, accountId });
  if (!opened.ok) return opened;
  return viewOf(opened.cabinet);
}

function createCabinet(accountId) {
  return {
    accountId,
    planId: "FREE",
    status: "draft",
    balanceRub: 0,
    shopPayment: false,
    ledger: [],
    history: [{ at: new Date().toISOString(), planId: "FREE" }],
  };
}

function recordPlanChange(cabinet, planId) {
  const change = {
    at: new Date().toISOString(),
    accountId: cabinet.accountId,
    fromPlanId: cabinet.planId,
    toPlanId: planId,
    planId,
    status: "draft",
  };
  cabinet.planId = planId;
  cabinet.status = "draft";
  if (!Array.isArray(cabinet.ledger)) cabinet.ledger = [];
  if (!Array.isArray(cabinet.history)) cabinet.history = [];
  cabinet.ledger.push(change);
  cabinet.history.push({ at: change.at, planId });
  return change;
}

function viewOf(cabinet) {
  return {
    ok: true,
    accountId: cabinet.accountId,
    plan: cabinet.planId,
    planId: cabinet.planId,
    status: cabinet.status,
    balance: 0,
    balanceRub: 0,
    shopPayment: false,
    tariffFinal: false,
  };
}

function publicCabinet(cabinet) {
  return {
    accountId: cabinet.accountId,
    planId: cabinet.planId,
    status: cabinet.status,
    balanceRub: 0,
    shopPayment: false,
    ledger: Array.isArray(cabinet.ledger) ? cabinet.ledger.map((row) => ({ ...row })) : [],
    history: Array.isArray(cabinet.history) ? cabinet.history.map((row) => ({ ...row })) : [],
  };
}

function normalizeAccountId(accountId) {
  if (typeof accountId !== "string") return "";
  const value = accountId.trim();
  return value.length >= 1 && value.length <= 128 ? value : "";
}

async function writeCabinets(file, rows) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
}
