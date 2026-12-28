import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { assignPlan, cabinetView, draftPlans, openCabinet, resetCabinets } from "../src/cabinet.mjs";

test("кабинет создаётся один раз и хранит черновик плана", () => {
  resetCabinets();
  const first = openCabinet("account-a");
  assert.equal(first.ok, true);
  assert.equal(first.cabinet.accountId, "account-a");
  assert.equal(first.cabinet.planId, "FREE");
  assert.equal(first.cabinet.status, "draft");
  assert.deepEqual(first.cabinet.ledger, []);
  assert.deepEqual(draftPlans(), ["FREE", "START", "PLUS", "PRO"]);

  const again = openCabinet("account-a");
  assert.equal(again.ok, true);
  assert.equal(again.cabinet.planId, "FREE");
  assert.equal(again.cabinet.ledger.length, 0);

  const view = cabinetView("account-a");
  assert.equal(view.ok, true);
  assert.equal(view.plan, "FREE");
  assert.equal(view.status, "draft");
  assert.equal(view.balance, 0);
  assert.equal("orderId" in view, false);
  assert.equal("shopOrderId" in view, false);
  assert.equal(JSON.stringify(view).includes("yookassa"), false);
});

test("смена плана пишется в журнал кабинета", () => {
  resetCabinets();
  openCabinet("account-a");
  const changed = assignPlan("account-a", "PLUS");
  assert.equal(changed.ok, true);
  assert.equal(changed.cabinet.planId, "PLUS");
  assert.equal(changed.cabinet.status, "draft");
  assert.equal(changed.change.fromPlanId, "FREE");
  assert.equal(changed.change.toPlanId, "PLUS");
  assert.equal(changed.cabinet.ledger.length, 1);
  assert.equal(changed.cabinet.ledger[0].accountId, "account-a");

  const view = cabinetView("account-a");
  assert.equal(view.plan, "PLUS");
  assert.equal(view.status, "draft");
  assert.equal(view.balance, 0);
});

test("неизвестный план отклоняется и кабинет не меняется", () => {
  resetCabinets();
  openCabinet("account-a");
  const rejected = assignPlan("account-a", "BUSINESS");
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, "unknown_plan");
  const view = cabinetView("account-a");
  assert.equal(view.plan, "FREE");
  const cabinet = openCabinet("account-a");
  assert.equal(cabinet.cabinet.ledger.length, 0);
});

test("кабинеты разных аккаунтов изолированы", () => {
  resetCabinets();
  openCabinet("account-a");
  openCabinet("account-b");
  assignPlan("account-a", "PRO");
  assignPlan("account-b", "START");

  const viewA = cabinetView("account-a");
  const viewB = cabinetView("account-b");
  assert.equal(viewA.plan, "PRO");
  assert.equal(viewB.plan, "START");
  assert.equal(viewA.balance, 0);
  assert.equal(viewB.balance, 0);

  const cabinetA = openCabinet("account-a").cabinet;
  const cabinetB = openCabinet("account-b").cabinet;
  assert.equal(cabinetA.ledger.length, 1);
  assert.equal(cabinetB.ledger.length, 1);
  assert.equal(cabinetA.ledger[0].toPlanId, "PRO");
  assert.equal(cabinetB.ledger[0].toPlanId, "START");
  assert.equal(cabinetA.accountId, "account-a");
  assert.equal(cabinetB.accountId, "account-b");
});

test("кабинет хранит черновик подписки отдельно от кассы магазина", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atlas-cabinet-"));
  const cabinetsFile = path.join(dir, "cabinets.json");
  const opened = await openCabinet({ cabinetsFile, accountId: "owner" });
  assert.equal(opened.cabinet.planId, "FREE");
  const unknown = await assignPlan({ cabinetsFile, accountId: "owner", planId: "UNLIMITED" });
  assert.equal(unknown.code, "unknown_plan");
  const changed = await assignPlan({ cabinetsFile, accountId: "owner", planId: "START" });
  assert.equal(changed.cabinet.planId, "START");
  await openCabinet({ cabinetsFile, accountId: "other" });
  const view = await cabinetView({ cabinetsFile, accountId: "owner" });
  assert.equal(view.planId, "START");
  assert.equal(view.shopPayment, false);
  assert.equal(view.tariffFinal, false);
  const other = await cabinetView({ cabinetsFile, accountId: "other" });
  assert.equal(other.planId, "FREE");
});
