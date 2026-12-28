const DRAFT_PLANS = Object.freeze(["FREE", "START", "PLUS", "PRO"]);
const cabinets = new Map();

export function draftPlans() {
  return DRAFT_PLANS.slice();
}

export function openCabinet(accountId) {
  const id = normalizeAccountId(accountId);
  if (!id) return { ok: false, code: "bad_account" };
  if (!cabinets.has(id)) {
    cabinets.set(id, {
      accountId: id,
      planId: "FREE",
      status: "draft",
      ledger: [],
    });
  }
  return { ok: true, cabinet: publicCabinet(cabinets.get(id)) };
}

export function assignPlan(accountId, planId) {
  const id = normalizeAccountId(accountId);
  if (!id) return { ok: false, code: "bad_account" };
  if (!DRAFT_PLANS.includes(planId)) return { ok: false, code: "unknown_plan" };
  const opened = openCabinet(id);
  if (!opened.ok) return opened;
  const cabinet = cabinets.get(id);
  const change = {
    at: new Date().toISOString(),
    accountId: id,
    fromPlanId: cabinet.planId,
    toPlanId: planId,
    status: "draft",
  };
  cabinet.planId = planId;
  cabinet.status = "draft";
  cabinet.ledger.push(change);
  return { ok: true, cabinet: publicCabinet(cabinet), change };
}

export function cabinetView(accountId) {
  const id = normalizeAccountId(accountId);
  if (!id) return { ok: false, code: "bad_account" };
  const cabinet = cabinets.get(id);
  if (!cabinet) return { ok: false, code: "no_cabinet" };
  return {
    ok: true,
    accountId: cabinet.accountId,
    plan: cabinet.planId,
    status: cabinet.status,
    balance: 0,
  };
}

export function resetCabinets() {
  cabinets.clear();
}

function normalizeAccountId(accountId) {
  if (typeof accountId !== "string") return "";
  const value = accountId.trim();
  return value.length >= 1 && value.length <= 128 ? value : "";
}

function publicCabinet(cabinet) {
  return {
    accountId: cabinet.accountId,
    planId: cabinet.planId,
    status: cabinet.status,
    ledger: cabinet.ledger.map((row) => ({ ...row })),
  };
}
