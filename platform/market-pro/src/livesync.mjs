import { makeId, nowIso } from "./ids.mjs";
import { allowedRemotePhoto } from "./security.mjs";

const BLOCKED = ["buy_price", "buyprice", "purchase", "purchase_price", "cost", "imei", "serial", "phone", "client", "customer", "passport", "wholesale_price"];

export function defaultSyncSettings() {
  return {
    autoPublish: true,
    restoreOnReturn: true,
    hideZero: true,
    intervalSec: 120,
  };
}

export function clampInterval(sec) {
  const value = Number(sec || 120);
  if (!Number.isFinite(value)) return 120;
  return Math.min(300, Math.max(60, Math.round(value)));
}

function blockedKey(key) {
  const lower = String(key || "").toLowerCase();
  return BLOCKED.some((item) => lower.includes(item));
}

export function stripSensitive(row = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(row || {})) {
    if (!blockedKey(key)) clean[key] = value;
  }
  return clean;
}

export function publicTitle(value) {
  return String(value || "")
    .replace(/\b\d{15}\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function normalizeStockItem(raw = {}) {
  const clean = stripSensitive(raw);
  const title = publicTitle(clean.title || clean.name || clean.model || "");
  const externalId = String(clean.externalId || clean.id || clean.code || "").trim() || (title ? `title:${title}` : "");
  const price = Number(clean.price || clean.salePrice || clean.retail_price || clean.sell_price || 0);
  const qty = Number(clean.qty ?? clean.quantity ?? clean.stock ?? (clean.inStock === false ? 0 : 1));
  const photos = (Array.isArray(clean.photos) ? clean.photos : clean.photo ? [clean.photo] : [])
    .map((item) => String(item || ""))
    .filter((item) => item.startsWith("data:image/") || allowedRemotePhoto(item))
    .slice(0, 5);
  if (!externalId || !title || !price) return null;
  return {
    externalId,
    title,
    model: publicTitle(clean.model || title),
    category: String(clean.category || "electronics"),
    storage: String(clean.storage || ""),
    color: String(clean.color || ""),
    ram: String(clean.ram || ""),
    price,
    qty: Number.isFinite(qty) ? Math.max(0, qty) : 0,
    city: String(clean.city || ""),
    condition: String(clean.condition || ""),
    photos,
    inStock: qty > 0 && clean.inStock !== false,
    description: String(clean.description || "").slice(0, 400),
  };
}

export function ensureSyncState(state) {
  state.integrations = state.integrations || {};
  state.syncLog = state.syncLog || [];
  state.sync = state.sync || {};
  return state;
}

export function journal(state, entry) {
  ensureSyncState(state);
  state.syncLog.unshift({
    id: makeId("syn"),
    at: nowIso(),
    ...entry,
  });
  state.syncLog = state.syncLog.slice(0, 500);
}

function listingKey(listing) {
  return `${listing.shopId || ""}:${listing.externalId || ""}`;
}

function findListing(state, shopId, externalId) {
  return Object.values(state.listings).find((item) => item.shopId === shopId && item.externalId === externalId);
}

function shopSettings(state, shop) {
  return { ...defaultSyncSettings(), ...(shop?.syncSettings || {}), intervalSec: clampInterval(shop?.syncSettings?.intervalSec) };
}

export function applyStockSnapshot(state, { shopId, ownerId, source, items = [], mode = "full", now = Date.now() } = {}) {
  ensureSyncState(state);
  const shop = state.shops[shopId];
  const owner = state.users[ownerId];
  if (!shop || !owner) return { ok: false, code: "shop", message: "Витрина для синхронизации не найдена." };
  const settings = shopSettings(state, shop);
  const seen = new Set();
  let created = 0;
  let updated = 0;
  let hidden = 0;
  let restored = 0;
  let skipped = 0;
  for (const raw of items) {
    const item = normalizeStockItem(raw);
    if (!item) {
      skipped += 1;
      continue;
    }
    seen.add(item.externalId);
    const current = findListing(state, shopId, item.externalId);
    const zero = settings.hideZero && (item.qty <= 0 || item.inStock === false);
    if (current) {
      const before = { price: current.price, qty: current.qty, status: current.status };
      current.title = item.title;
      current.model = item.model;
      current.category = item.category;
      current.price = item.price;
      current.qty = item.qty;
      current.city = item.city || current.city || owner.city || "";
      current.condition = item.condition || current.condition || "";
      current.photos = item.photos.length ? item.photos : current.photos || [];
      current.storage = item.storage;
      current.color = item.color;
      current.ram = item.ram;
      current.inStock = !zero;
      current.source = source;
      current.updatedAt = nowIso(now);
      if (current.status === "reserved" && zero) {
        journal(state, { shopId, source, action: "reserve_conflict", externalId: item.externalId, listingId: current.id, note: "CRM показала нулевой остаток по забронированному товару." });
      } else if (zero && current.status !== "sold" && current.status !== "hidden") {
        current.status = "hidden";
        hidden += 1;
        journal(state, { shopId, source, action: "hide_zero", externalId: item.externalId, listingId: current.id });
      } else if (!zero && (current.status === "hidden" || current.status === "sold") && settings.restoreOnReturn) {
        current.status = "exchange";
        restored += 1;
        journal(state, { shopId, source, action: "restore", externalId: item.externalId, listingId: current.id });
      } else if (!zero && current.status === "hidden" && !settings.restoreOnReturn) {
        current.status = "hidden";
      }
      if (before.price !== current.price) {
        journal(state, { shopId, source, action: "price", externalId: item.externalId, listingId: current.id, from: before.price, to: current.price });
      }
      updated += 1;
      continue;
    }
    if (!settings.autoPublish && !zero) {
      skipped += 1;
      journal(state, { shopId, source, action: "hold_new", externalId: item.externalId, note: "Автовпубликация выключена владельцем витрины." });
      continue;
    }
    state.seq.listing += 1;
    const listing = {
      id: makeId("lst"),
      number: state.seq.listing,
      ownerId,
      shopId,
      title: item.title,
      model: item.model,
      category: item.category,
      storageGb: null,
      storage: item.storage,
      color: item.color,
      ram: item.ram,
      battery: "",
      price: item.price,
      city: item.city || owner.city || shop.city || "",
      condition: item.condition || "",
      defects: "",
      kit: "",
      photos: item.photos,
      qty: item.qty,
      intent: "sell",
      urgent: false,
      wholesale: false,
      inStock: !zero,
      region: "",
      delivery: shop.delivery || "",
      pickup: true,
      offers: [],
      contactShare: [],
      status: zero ? "hidden" : "exchange",
      reservedBy: null,
      reservedUntil: null,
      createdAt: nowIso(now),
      updatedAt: nowIso(now),
      views: 0,
      externalId: item.externalId,
      source,
      official: Boolean(shop.official),
    };
    state.listings[listing.id] = listing;
    created += 1;
    journal(state, { shopId, source, action: zero ? "hold_zero" : "publish", externalId: item.externalId, listingId: listing.id });
  }
  if (mode === "full") {
    for (const listing of Object.values(state.listings)) {
      if (listing.shopId !== shopId || !listing.externalId || listing.source !== source) continue;
      if (seen.has(listing.externalId)) continue;
      if (listing.status === "sold" || listing.status === "hidden") continue;
      if (listing.status === "reserved") {
        journal(state, { shopId, source, action: "reserve_conflict", externalId: listing.externalId, listingId: listing.id, note: "Товар пропал из остатков, бронь сохранена." });
        continue;
      }
      listing.status = "hidden";
      listing.inStock = false;
      listing.qty = 0;
      listing.updatedAt = nowIso(now);
      hidden += 1;
      journal(state, { shopId, source, action: "hide_missing", externalId: listing.externalId, listingId: listing.id });
    }
  }
  const result = { ok: true, created, updated, hidden, restored, skipped, total: seen.size, shop: shop.slug, source };
  state.sync[source] = { at: nowIso(now), ...result };
  journal(state, { shopId, source, action: "sync", ...result });
  return result;
}

export function integrationPublic(row) {
  if (!row) return null;
  return {
    id: row.id,
    shopId: row.shopId,
    kind: row.kind,
    title: row.title,
    status: row.status,
    lastOkAt: row.lastOkAt || null,
    lastErrorAt: row.lastErrorAt || null,
    lastError: row.lastError || "",
    lastCount: row.lastCount || 0,
    stale: Boolean(row.stale),
    webhook: Boolean(row.webhook),
    intervalSec: clampInterval(row.intervalSec),
    hasSecret: Boolean(row.secret),
    autoPublish: row.autoPublish !== false,
    restoreOnReturn: row.restoreOnReturn !== false,
  };
}

export function markIntegrationResult(state, integration, result, now = Date.now()) {
  ensureSyncState(state);
  if (result?.ok) {
    integration.status = "ok";
    integration.lastOkAt = nowIso(now);
    integration.lastError = "";
    integration.lastCount = result.total || 0;
    integration.stale = false;
  } else {
    integration.status = "error";
    integration.lastErrorAt = nowIso(now);
    integration.lastError = result?.message || result?.code || "sync_failed";
    integration.stale = true;
    journal(state, { shopId: integration.shopId, source: integration.kind, action: "error", note: integration.lastError });
  }
}

export function refreshStaleFlags(state, now = Date.now()) {
  ensureSyncState(state);
  for (const integration of Object.values(state.integrations)) {
    const limit = clampInterval(integration.intervalSec) * 3 * 1000;
    const last = Date.parse(integration.lastOkAt || 0);
    integration.stale = !last || now - last > Math.max(limit, 10 * 60 * 1000);
  }
}

export function shopStockWarning(state, shop, now = Date.now()) {
  refreshStaleFlags(state, now);
  const rows = Object.values(state.integrations || {}).filter((item) => item.shopId === shop?.id);
  if (!rows.length) return "";
  if (rows.some((item) => item.stale || item.status === "error")) {
    return "Связь с учётной системой прервалась. Остатки на витрине могут быть неактуальны.";
  }
  return "";
}

export function syncDashboard(state, now = Date.now()) {
  refreshStaleFlags(state, now);
  const integrations = Object.values(state.integrations || {}).map(integrationPublic);
  return {
    ok: true,
    integrations,
    log: (state.syncLog || []).slice(0, 80),
    synced: Object.values(state.listings || {}).filter((item) => item.externalId && (item.status === "exchange" || item.status === "reserved")).length,
    hidden: Object.values(state.listings || {}).filter((item) => item.externalId && item.status === "hidden").length,
    lastSync: state.sync || {},
  };
}

export { listingKey };
