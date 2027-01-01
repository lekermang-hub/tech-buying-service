import assert from "node:assert/strict";
import test from "node:test";
import { emptyState } from "../src/store.mjs";
import { confirmDrafts, createDraftFromText, createInvoice, registerUser } from "../src/market.mjs";
import { createEmployee, staffCan } from "../src/staff.mjs";
import {
  addExpense,
  addMarketingLead,
  bidAuction,
  createAuction,
  dailyReport,
  offerExchange,
  suggestDescription,
  tickPriceDrops,
  toggleFavorite,
  updateMarketingLead,
  watchPriceDrop,
  wholesaleListings,
} from "../src/trade.mjs";

function publish(state, user, text, condition = "хорошее") {
  const draft = createDraftFromText(state, user, text, { condition });
  return confirmDrafts(state, user, [draft.drafts[0].id], { priorityBuyout: false });
}

test("избранное и снижение цены дают уведомление без выдуманных данных", () => {
  const state = emptyState();
  const seller = registerUser(state, { accountType: "seller", name: "Иван", city: "Калуга" });
  const buyer = registerUser(state, { name: "Скупка", role: "buyer_shop", city: "Калуга" });
  const listing = publish(state, seller.user, "Продам iPhone 13 128 хорошее 35000").listings[0];
  assert.equal(toggleFavorite(state, buyer.user, listing.id).favorite, true);
  watchPriceDrop(state, buyer.user, listing.id);
  listing.price = 33000;
  tickPriceDrops(state);
  assert.equal(state.notifications.some((item) => item.type === "price_drop"), true);
  const description = suggestDescription(listing);
  assert.equal(description.invented, false);
  assert.match(description.text, /хорошее/);
});

test("аукцион принимает только более высокую ставку и не списывает деньги", () => {
  const state = emptyState();
  const seller = registerUser(state, { name: "Магазин", role: "commission", city: "Тула" });
  const buyer = registerUser(state, { name: "Перекуп", role: "reseller", city: "Тула" });
  const listing = publish(state, seller.user, "Продам iPhone 12 128 хорошее 25000").listings[0];
  const auction = createAuction(state, seller.user, { listingId: listing.id, startPrice: 25000, hours: 2 });
  assert.equal(bidAuction(state, buyer.user, auction.auction.id, 24000).ok, false);
  const bid = bidAuction(state, buyer.user, auction.auction.id, 26000);
  assert.equal(bid.ok, true);
  assert.equal(bid.auction.currentPrice, 26000);
});

test("обмен требует свой товар, расход пишется в отчёт, рассылка без согласия запрещена", () => {
  const state = emptyState();
  const a = registerUser(state, { accountType: "seller", name: "Анна", city: "Калуга" });
  const b = registerUser(state, { accountType: "seller", name: "Борис", city: "Калуга" });
  const first = publish(state, a.user, "Продам кольцо золото хорошее 15000").listings[0];
  const second = publish(state, b.user, "Продам iPhone 11 64 хорошее 18000").listings[0];
  const offered = offerExchange(state, b.user, { listingId: first.id, offerListingId: second.id });
  assert.equal(offered.ok, true);
  addExpense(state, 1200, "проверка");
  assert.equal(dailyReport(state).expensesRub, 1200);
  const lead = addMarketingLead(state, { name: "Скупка Тула", city: "Тула" });
  const invited = updateMarketingLead(state, lead.lead.id, { status: "invited" });
  assert.equal(invited.ok, false);
});

test("оптовый список показывает только партии, обычный лот туда не попадает", () => {
  const state = emptyState();
  const seller = registerUser(state, { accountType: "seller", name: "Иван", city: "Калуга" });
  const single = publish(state, seller.user, "Продам iPhone 13 128 хорошее 35000").listings[0];
  const bulk = publish(state, seller.user, "Продам iPhone 12 64 хорошее 10 шт 22000 опт").listings[0];
  assert.equal(single.wholesale, false);
  assert.equal(bulk.wholesale, true);
  const items = wholesaleListings(state, seller.user).items;
  assert.equal(items.some((item) => item.id === bulk.id), true);
  assert.equal(items.some((item) => item.id === single.id), false);
});

test("акция меняет сумму счёта, роли сотрудников ограничены", () => {
  const state = emptyState();
  state.settings.promo = { active: true, priceRub: 450, until: null, title: "Акция" };
  const pro = registerUser(state, { name: "Профи", role: "reseller", city: "Калуга" });
  const invoice = createInvoice(state, pro.user, "PRO");
  assert.equal(invoice.invoice.amountRub, 450);
  const moderator = createEmployee(state, { name: "Модератор", staffRole: "moderator" }).employee;
  const operator = createEmployee(state, { name: "Оператор", staffRole: "operator" }).employee;
  assert.equal(staffCan(moderator, "moderate"), true);
  assert.equal(staffCan(operator, "moderate"), false);
  assert.equal(staffCan(operator, "payments_view"), true);
});
