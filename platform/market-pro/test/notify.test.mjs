import assert from "node:assert/strict";
import test from "node:test";
import { emptyState } from "../src/store.mjs";
import { bindSuperOwner, createInvoice, registerUser } from "../src/market.mjs";
import { notify, notifyOwner, queueMaxNotice } from "../src/notify.mjs";

test("уведомление пишется в кабинет и ставится в очередь MAX только при MAX ID", () => {
  const state = emptyState();
  bindSuperOwner(state, 28799083);
  const user = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга", maxUserId: 111 }).user;
  const silent = registerUser(state, { name: "Без MAX", role: "reseller", city: "Калуга" }).user;
  notify(state, user.id, "deal", "Сделка обновлена");
  notify(state, silent.id, "deal", "Сделка без MAX");
  notifyOwner(state, "receipt", "Чек по счёту MP-1");
  assert.equal(state.notifications.some((item) => item.userId === user.id && item.type === "deal"), true);
  assert.equal(state.maxOutbox.some((item) => item.maxUserId === 111 && item.status === "queued"), true);
  assert.equal(state.maxOutbox.some((item) => item.userId === silent.id), false);
  assert.equal(state.maxOutbox.some((item) => item.maxUserId === 28799083 && item.type === "receipt"), true);
  assert.equal(queueMaxNotice(state, silent.id, "нет адреса"), null);
});

test("счёт и чек уведомляют пользователя и владельца, чек не включает PRO", () => {
  const state = emptyState();
  bindSuperOwner(state, 28799083);
  const user = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга", maxUserId: 222 }).user;
  const invoice = createInvoice(state, user, "PRO");
  assert.equal(invoice.ok, true);
  assert.equal(state.users[user.id].tariff, "FREE");
  assert.equal(state.notifications.some((item) => item.userId === user.id && item.type === "invoice"), true);
  assert.equal(state.maxOutbox.some((item) => item.maxUserId === 28799083 && item.type === "invoice"), true);
});
