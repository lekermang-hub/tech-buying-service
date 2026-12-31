import { audit } from "./store.mjs";
import { makeId, nowIso } from "./ids.mjs";
import { publicListing, searchListings, tariffOf } from "./market.mjs";
import { hasProAccess, isProfessional, recordQuality, visibleListing } from "./exchange.mjs";
import { notify } from "./ops.mjs";

function fail(code, message) {
  return { ok: false, code, message };
}

function bag(state, key, fallback) {
  state[key] = state[key] || fallback;
  return state[key];
}

export function toggleFavorite(state, user, listingId) {
  if (!user) return fail("auth", "Нужна регистрация.");
  if (isProfessional(user) && !hasProAccess(state, user)) return fail("pro_expired", "Избранное для профессионалов доступно на PRO. Витрина и сделки сохранены.");
  const listing = state.listings[listingId];
  if (!listing) return fail("not_found", "Лот не найден.");
  const favorites = bag(state, "favorites", {});
  favorites[user.id] = favorites[user.id] || [];
  const has = favorites[user.id].includes(listingId);
  favorites[user.id] = has ? favorites[user.id].filter((id) => id !== listingId) : [...favorites[user.id], listingId];
  if (!has) {
    const watches = bag(state, "priceWatches", {});
    watches[user.id] = watches[user.id] || {};
    watches[user.id][listingId] = listing.price;
  }
  audit(state, user.id, "favorite", { listingId, on: !has });
  return { ok: true, favorite: !has, items: listFavorites(state, user).items };
}

export function listFavorites(state, user) {
  const ids = (state.favorites || {})[user.id] || [];
  const items = ids.map((id) => state.listings[id]).filter(Boolean).map((listing) => visibleListing(state, listing, user));
  return { ok: true, items };
}

export function watchPriceDrop(state, user, listingId) {
  if (!user) return fail("auth", "Нужна регистрация.");
  const listing = state.listings[listingId];
  if (!listing) return fail("not_found", "Лот не найден.");
  const watches = bag(state, "priceWatches", {});
  watches[user.id] = watches[user.id] || {};
  watches[user.id][listingId] = listing.price;
  return { ok: true, listingId, price: listing.price };
}

export function tickPriceDrops(state) {
  const watches = state.priceWatches || {};
  for (const [userId, map] of Object.entries(watches)) {
    for (const [listingId, oldPrice] of Object.entries(map)) {
      const listing = state.listings[listingId];
      if (!listing || listing.price >= oldPrice) continue;
      notify(state, userId, "price_drop", `${listing.title}: цена снизилась с ${oldPrice} до ${listing.price} ₽`, { listingId });
      map[listingId] = listing.price;
    }
  }
}

export function suggestDescription(listing) {
  if (!listing) return fail("not_found", "Лот не найден.");
  const parts = [listing.title];
  if (listing.condition) parts.push(`состояние: ${listing.condition}`);
  if (listing.storageGb) parts.push(`${listing.storageGb} ГБ`);
  if (listing.battery != null) parts.push(`АКБ ${listing.battery}%`);
  if (listing.kit) parts.push(`комплект: ${listing.kit}`);
  if (listing.city) parts.push(listing.city);
  return {
    ok: true,
    text: parts.join(", ") + ".",
    invented: false,
    note: "В описание попали только поля, которые указал продавец.",
  };
}

export function similarListings(state, listingId, viewer) {
  const listing = state.listings[listingId];
  if (!listing) return fail("not_found", "Лот не найден.");
  const items = searchListings(state, { q: listing.model || listing.title, category: listing.category }, viewer)
    .filter((item) => item.id !== listing.id)
    .slice(0, 8)
    .map((item) => publicListing(state, item));
  return { ok: true, items, invented: false };
}

export function createAuction(state, user, { listingId, startPrice, hours = 24 }) {
  if (!user) return fail("auth", "Нужна регистрация.");
  if (isProfessional(user) && !hasProAccess(state, user)) return fail("pro_expired", "Новые аукционы доступны на PRO.");
  const listing = state.listings[listingId];
  if (!listing || listing.ownerId !== user.id) return fail("not_found", "Можно выставить только свой товар.");
  const price = Number(startPrice || listing.price);
  if (!price) return fail("price", "Укажите стартовую цену.");
  const auctions = bag(state, "auctions", {});
  const auction = {
    id: makeId("auc"),
    listingId,
    sellerId: user.id,
    startPrice: price,
    currentPrice: price,
    bids: [],
    status: "open",
    endsAt: new Date(Date.now() + Number(hours) * 3600000).toISOString(),
    createdAt: nowIso(),
  };
  auctions[auction.id] = auction;
  listing.auctionId = auction.id;
  audit(state, user.id, "auction_create", { auctionId: auction.id });
  return { ok: true, auction };
}

export function bidAuction(state, user, auctionId, price) {
  const auction = (state.auctions || {})[auctionId];
  if (!auction || auction.status !== "open") return fail("not_found", "Аукцион недоступен.");
  if (Date.parse(auction.endsAt) <= Date.now()) {
    auction.status = "ended";
    return fail("ended", "Аукцион завершён.");
  }
  if (user.id === auction.sellerId) return fail("own", "Нельзя делать ставку на свой лот.");
  if (isProfessional(user) && !hasProAccess(state, user)) return fail("pro_expired", "Ставки профессионалов доступны на PRO.");
  const amount = Number(price);
  if (!amount || amount <= auction.currentPrice) return fail("price", "Ставка должна быть выше текущей цены.");
  auction.bids.push({ userId: user.id, price: amount, at: nowIso() });
  auction.currentPrice = amount;
  notify(state, auction.sellerId, "auction_bid", `Новая ставка ${amount} ₽`, { auctionId });
  audit(state, user.id, "auction_bid", { auctionId, price: amount });
  return { ok: true, auction };
}

export function closeAuction(state, user, auctionId) {
  const auction = (state.auctions || {})[auctionId];
  if (!auction || auction.sellerId !== user.id) return fail("not_found", "Аукцион не найден.");
  auction.status = "ended";
  const best = auction.bids[auction.bids.length - 1] || null;
  auction.winnerId = best?.userId || null;
  audit(state, user.id, "auction_close", { auctionId, winnerId: auction.winnerId });
  return { ok: true, auction, note: "Победитель не оплачивает площадке. Расчёт напрямую после согласия сторон." };
}

export function listAuctions(state) {
  for (const auction of Object.values(state.auctions || {})) {
    if (auction.status === "open" && Date.parse(auction.endsAt) <= Date.now()) auction.status = "ended";
  }
  const items = Object.values(state.auctions || {}).map((auction) => ({
    id: auction.id,
    listingId: auction.listingId,
    startPrice: auction.startPrice,
    currentPrice: auction.currentPrice,
    bidCount: (auction.bids || []).length,
    status: auction.status,
    endsAt: auction.endsAt,
    createdAt: auction.createdAt,
    listing: state.listings[auction.listingId] ? publicListing(state, state.listings[auction.listingId]) : null,
  }));
  return { ok: true, items };
}

export function offerExchange(state, user, { listingId, offerListingId }) {
  if (!user) return fail("auth", "Нужна регистрация.");
  const target = state.listings[listingId];
  const mine = state.listings[offerListingId];
  if (!target || !mine || mine.ownerId !== user.id) return fail("not_found", "Для обмена нужен ваш опубликованный товар.");
  if (target.ownerId === user.id) return fail("own", "Нельзя обменять товар на свой же.");
  const exchanges = bag(state, "exchanges", {});
  const item = { id: makeId("ex"), listingId, offerListingId, fromId: user.id, toId: target.ownerId, status: "offered", createdAt: nowIso() };
  exchanges[item.id] = item;
  notify(state, target.ownerId, "exchange", `Предложен обмен: ${mine.title} на ${target.title}`, { exchangeId: item.id });
  audit(state, user.id, "exchange_offer", { exchangeId: item.id });
  return { ok: true, exchange: item };
}

export function answerExchange(state, user, exchangeId, accept) {
  const item = (state.exchanges || {})[exchangeId];
  if (!item || item.toId !== user.id) return fail("not_found", "Предложение обмена не найдено.");
  item.status = accept ? "accepted" : "declined";
  audit(state, user.id, "exchange_answer", { exchangeId, accept: Boolean(accept) });
  return { ok: true, exchange: item, note: "Обмен проходит напрямую между участниками. Площадка вещи не забирает." };
}

export function listExchanges(state, user) {
  const items = Object.values(state.exchanges || {}).filter((item) => item.fromId === user.id || item.toId === user.id);
  return { ok: true, items };
}

export function tradePartners(state, user) {
  const deals = Object.values(state.deals).filter((deal) => deal.buyerId === user.id || deal.sellerId === user.id);
  const buyers = [];
  const suppliers = [];
  for (const deal of deals) {
    if (deal.sellerId === user.id) buyers.push({ dealId: deal.id, userId: deal.buyerId, name: state.users[deal.buyerId]?.name || "Покупатель", status: deal.status });
    if (deal.buyerId === user.id) suppliers.push({ dealId: deal.id, userId: deal.sellerId, name: state.users[deal.sellerId]?.shopTitle || state.users[deal.sellerId]?.name || "Поставщик", status: deal.status });
  }
  return { ok: true, buyers, suppliers };
}

export function promoteListing(state, user, listingId, kind) {
  if (!user) return fail("auth", "Нужна регистрация.");
  if (!hasProAccess(state, user) && isProfessional(user)) return fail("pro_expired", "Продвижение доступно на PRO.");
  const listing = state.listings[listingId];
  if (!listing || listing.ownerId !== user.id) return fail("not_found", "Лот не найден.");
  if (!["bump", "pin", "urgent"].includes(kind)) return fail("kind", "Можно поднять, закрепить или отметить срочным.");
  listing.promo = { kind, until: new Date(Date.now() + 86400000).toISOString() };
  if (kind === "urgent") listing.urgent = true;
  listing.updatedAt = nowIso();
  audit(state, user.id, "promote", { listingId, kind });
  return { ok: true, listing, note: "Продвижение на первом этапе не списывает деньги автоматически." };
}

export function addExpense(state, amountRub, note) {
  const amount = Number(amountRub);
  if (!amount) return fail("amount", "Укажите расход.");
  state.expenses = state.expenses || [];
  const item = { id: makeId("exp"), amountRub: amount, note: String(note || "").slice(0, 200), createdAt: nowIso() };
  state.expenses.unshift(item);
  state.expensesRub = (state.expensesRub || 0) + amount;
  audit(state, "owner", "expense", item);
  return { ok: true, item, expensesRub: state.expensesRub };
}

export function dailyReport(state, now = Date.now()) {
  const paid = Object.values(state.invoices).filter((item) => item.status === "paid");
  return {
    ok: true,
    at: nowIso(now),
    users: Object.keys(state.users).length,
    listings: Object.keys(state.listings).length,
    deals: Object.keys(state.deals).length,
    revenueSubscriptions: paid.reduce((sum, item) => sum + item.amountRub, 0),
    expensesRub: state.expensesRub || 0,
    pendingPayments: Object.values(state.invoices).filter((item) => item.status === "receipt_uploaded").length,
    disputes: Object.values(state.deals).filter((item) => item.status === "dispute").length,
  };
}

export function saveKnowledge(state, items) {
  if (!Array.isArray(items) || !items.length) return fail("empty", "База знаний пуста.");
  state.knowledge = items.map((item) => ({ id: item.id || makeId("kb"), q: String(item.q || "").slice(0, 200), a: String(item.a || "").slice(0, 1000) }));
  audit(state, "owner", "knowledge", { count: state.knowledge.length });
  return { ok: true, knowledge: state.knowledge };
}

export function addMarketingLead(state, input) {
  const leads = bag(state, "marketingLeads", {});
  const lead = {
    id: makeId("lead"),
    name: String(input.name || "").trim(),
    city: String(input.city || "").trim(),
    kind: String(input.kind || "скупка").trim(),
    source: String(input.source || "открытый каталог").trim(),
    status: "found",
    consent: false,
    createdAt: nowIso(),
  };
  if (!lead.name) return fail("name", "Укажите название партнёра.");
  leads[lead.id] = lead;
  audit(state, "owner", "lead_add", { leadId: lead.id });
  return { ok: true, lead };
}

export function updateMarketingLead(state, leadId, patch) {
  const lead = (state.marketingLeads || {})[leadId];
  if (!lead) return fail("not_found", "Карточка не найдена.");
  if (patch.status) lead.status = String(patch.status);
  if (patch.consent != null) lead.consent = Boolean(patch.consent);
  if (lead.status === "invited" && !lead.consent) return fail("consent", "Приглашение можно отметить только после согласия на коммуникацию.");
  audit(state, "owner", "lead_update", { leadId, status: lead.status });
  return { ok: true, lead, note: "Рассылка не отправляется автоматически." };
}

export function reactCommunity(state, user, messageId) {
  if (!user) return fail("auth", "Нужна регистрация.");
  const message = (state.communityMessages || []).find((item) => item.id === messageId);
  if (!message) return fail("not_found", "Сообщение не найдено.");
  message.reactions = message.reactions || [];
  if (!message.reactions.includes(user.id)) message.reactions.push(user.id);
  return { ok: true, count: message.reactions.length };
}

export function wholesaleListings(state, viewer) {
  const items = searchListings(state, {}, viewer).filter((item) => (item.qty || 1) > 1 || /опт|парти/i.test(`${item.title || ""} ${item.raw || ""}`));
  return { ok: true, items: items.map((item) => visibleListing(state, item, viewer)) };
}

export function urgentBuyouts(state, viewer) {
  const items = searchListings(state, {}, viewer).filter((item) => item.urgent || item.status === "priority");
  return { ok: true, items: items.map((item) => visibleListing(state, item, viewer)) };
}

export function backupState(state) {
  return { ok: true, at: nowIso(), bytes: JSON.stringify(state).length, note: "Резервная копия тестовой базы формируется локально, без публикации." };
}

export function noteQualityError(state, code, detail) {
  recordQuality(state, code, detail);
  return { ok: true };
}
