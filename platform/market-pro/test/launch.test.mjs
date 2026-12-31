import assert from "node:assert/strict";
import test from "node:test";
import { emptyState } from "../src/store.mjs";
import { bindSuperOwner, bindVerifiedSuperOwner, createInvoice, isSuperOwner, listPublicShops, menuFor, noteVerifiedMax, promoKit, publicInvites, registerUser } from "../src/market.mjs";
import { COMMUNITIES } from "../src/ops.mjs";
import { postCommunityMessage } from "../src/exchange.mjs";

test("PRO счёт равен 500 ₽ и 30 дням после подтверждения", () => {
  const state = emptyState();
  const { user } = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга" });
  const invoice = createInvoice(state, user, "PRO");
  assert.equal(invoice.invoice.amountRub, 500);
  assert.equal(state.settings.proDays, 30);
});

test("полки показывают только витрины перекупов и скупщиков", () => {
  const state = emptyState();
  registerUser(state, { name: "Иван", accountType: "seller", role: "private", city: "Калуга" });
  const pro = registerUser(state, { name: "Скупка Центр", role: "reseller", city: "Калуга", categories: ["apple"] });
  const shelves = listPublicShops(state);
  assert.equal(shelves.shops.length, 1);
  assert.equal(shelves.shops[0].title, "Скупка Центр");
  assert.equal(shelves.shops[0].slug, pro.shop.slug);
  assert.equal(listPublicShops(state, { category: "android" }).shops.length, 0);
});

test("постоянные приглашения содержат startapp и веб-вход", () => {
  const invites = publicInvites("https://market.example");
  assert.equal(invites.length >= 6, true);
  assert.equal(invites[0].startapp.includes("startapp=buyers"), true);
  assert.equal(invites.find((item) => item.id === "sellers").web, "https://market.example/#/join/sellers");
});

test("пустая площадка не показывает чужие полки", () => {
  const state = emptyState();
  assert.equal(listPublicShops(state).shops.length, 0);
  assert.equal(COMMUNITIES.length >= 23, true);
});

test("бесплатный промо-набор ведёт продавцов и перекупов без рассылки", () => {
  const kit = promoKit("https://market.example");
  assert.equal(kit.promo, "https://market.example/promo");
  assert.equal(kit.posts.some((item) => item.id === "sellers" && item.text.includes("startapp=sellers")), true);
  assert.equal(kit.posts.some((item) => item.id === "buyers" && item.text.includes("startapp=buyers")), true);
  assert.equal(kit.rules.some((item) => /рассыл/i.test(item)), true);
});

test("SUPER_OWNER закрепляется только за подтверждённым входом MAX", () => {
  const state = emptyState();
  assert.equal(bindVerifiedSuperOwner(state, 303).ok, false);
  noteVerifiedMax(state, { maxUserId: 303, name: "Владелец", startParam: "market" });
  assert.equal(bindVerifiedSuperOwner(state, 303).ok, true);
  assert.equal(bindVerifiedSuperOwner(state, 404).ok, false);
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
