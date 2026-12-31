import assert from "node:assert/strict";
import test from "node:test";
import { emptyState } from "../src/store.mjs";
import { bindSuperOwner, createInvoice, isSuperOwner, menuFor, publicInvites, registerUser } from "../src/market.mjs";
import { COMMUNITIES } from "../src/ops.mjs";
import { postCommunityMessage } from "../src/exchange.mjs";

test("PRO счёт равен 500 ₽ и 30 дням после подтверждения", () => {
  const state = emptyState();
  const { user } = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга" });
  const invoice = createInvoice(state, user, "PRO");
  assert.equal(invoice.invoice.amountRub, 500);
  assert.equal(state.settings.proDays, 30);
});

test("постоянные приглашения содержат startapp и веб-вход", () => {
  const invites = publicInvites("https://market.example");
  assert.equal(invites.length >= 6, true);
  assert.equal(invites[0].startapp.includes("startapp=buyers"), true);
  assert.equal(invites.find((item) => item.id === "sellers").web, "https://market.example/#/join/sellers");
});

test("SUPER_OWNER закрепляется один раз и получает отдельное меню", () => {
  const state = emptyState();
  const first = registerUser(state, { name: "Владелец", role: "buyer_shop", city: "Калуга", maxUserId: 101 });
  const second = registerUser(state, { name: "Другой", role: "reseller", city: "Тула", maxUserId: 202 });
  assert.equal(bindSuperOwner(state, 101).ok, true);
  assert.equal(bindSuperOwner(state, 202).ok, false);
  assert.equal(isSuperOwner(state, first.user), true);
  assert.equal(menuFor(state, first.user).some((item) => item.id === "owner"), true);
  assert.equal(menuFor(state, second.user).some((item) => item.id === "owner"), false);
});

test("сообщества делятся на рабочие и информационные, первая реклама даёт предупреждение", () => {
  const state = emptyState();
  const { user } = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга" });
  assert.equal(COMMUNITIES.some((item) => item.kind === "trade"), true);
  assert.equal(COMMUNITIES.some((item) => item.kind === "info"), true);
  const news = postCommunityMessage(state, user, "news", "Всем привет");
  assert.equal(news.ok, false);
  const ad = postCommunityMessage(state, user, "russia", "Реклама тут https://example.com");
  assert.equal(ad.ok, false);
  assert.equal(user.warnings, 1);
  assert.equal(user.status, "active");
});
