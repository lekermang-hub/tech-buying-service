import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createMarketServer } from "../src/server.mjs";
import { emptyState } from "../src/store.mjs";
import { registerUser, createDraftFromText, confirmDrafts } from "../src/market.mjs";
import { visibleListing, openListingChat } from "../src/exchange.mjs";
import { offerPrice } from "../src/ops.mjs";
import { homeBoard } from "../src/board.mjs";

test("гость видит карточку, но не получает контакт и MAX ID", () => {
  const state = emptyState();
  const seller = registerUser(state, { accountType: "seller", name: "Иван", city: "Калуга", contacts: "+79001112233", maxUserId: 111 });
  const draft = createDraftFromText(state, seller.user, "Продам iPhone 13 128 хорошее 35000", { condition: "хорошее" });
  const published = confirmDrafts(state, seller.user, [draft.drafts[0].id], { priorityBuyout: false });
  const view = visibleListing(state, published.listings[0], null);
  assert.equal(view.phone, "");
  assert.equal(view.phoneHidden, true);
  assert.equal(view.maxUserId, undefined);
  assert.equal(JSON.stringify(view).includes("+79001112233"), false);
  assert.equal(JSON.stringify(view).includes("111"), false);
});

test("FREE профессионал не предлагает цену и не пишет по профессиональной витрине", () => {
  const state = emptyState();
  const seller = registerUser(state, { accountType: "seller", name: "Иван", city: "Калуга" });
  const shop = registerUser(state, { name: "Перекуп", role: "reseller", city: "Калуга" });
  const buyer = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга", confirmProfile: false });
  buyer.user.trialUntil = null;
  buyer.user.trialUsed = true;
  buyer.user.tariff = "FREE";
  shop.user.trialUntil = null;
  shop.user.tariff = "PRO";
  shop.user.tariffUntil = new Date(Date.now() + 86400000).toISOString();
  const draft = createDraftFromText(state, seller.user, "Продам iPhone 13 128 хорошее 35000", { condition: "хорошее" });
  const published = confirmDrafts(state, seller.user, [draft.drafts[0].id], { priorityBuyout: false });
  const shopDraft = createDraftFromText(state, shop.user, "Продам iPhone 14 128 хорошее 45000", { condition: "хорошее" });
  const shopLot = confirmDrafts(state, shop.user, [shopDraft.drafts[0].id], { priorityBuyout: false });
  const offer = offerPrice(state, buyer.user, published.listings[0].id, 30000);
  const chat = openListingChat(state, buyer.user, shopLot.listings[0].id);
  assert.equal(offer.ok, false);
  assert.equal(chat.ok, false);
});

test("главная считает только реальные лоты и отдельно показывает примеры", () => {
  const state = emptyState();
  const board = homeBoard(state, null);
  assert.equal(board.listings, 0);
  assert.equal(board.examples.length >= 1, true);
  assert.equal(board.examples.every((item) => item.example && /пример/i.test(item.note || item.title)), true);
});

test("сервер не отдаёт закрытый контакт через карточку", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-access-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, { headers: { "content-type": "application/json", ...(options.headers || {}) }, ...options }).then((r) => r.json());
  try {
    const seller = await json("/api/register", { method: "POST", body: JSON.stringify({ accountType: "seller", name: "Иван", city: "Калуга", contacts: "+79001112233" }) });
    const draft = await json("/api/draft", { method: "POST", headers: { authorization: `Bearer ${seller.sessionId}` }, body: JSON.stringify({ text: "Продам iPhone 13 128 хорошее 35000", condition: "хорошее" }) });
    const published = await json("/api/publish", { method: "POST", headers: { authorization: `Bearer ${seller.sessionId}` }, body: JSON.stringify({ draftIds: [draft.drafts[0].id], priorityBuyout: false }) });
    const card = await json(`/api/listing/${published.listings[0].id}`);
    assert.equal(card.listing.phone, "");
    assert.equal(JSON.stringify(card).includes("+79001112233"), false);
    const example = await json("/api/listing/ex_iphone");
    assert.equal(example.listing.example, true);
    const home = await json("/api/home");
    assert.equal(home.listings, 1);
    assert.equal(home.examples.length >= 1, true);
    const auctions = await json("/api/auctions");
    assert.equal(JSON.stringify(auctions).includes("sellerId"), false);
    assert.equal(JSON.stringify(auctions).includes("userId"), false);
  } finally {
    server.close();
  }
});
