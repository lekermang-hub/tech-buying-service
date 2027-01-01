import { nowIso } from "./ids.mjs";
import { pullIntegration, pullSkupka24 } from "./connectors.mjs";
import {
  applyStockSnapshot,
  clampInterval,
  defaultSyncSettings,
  ensureSyncState,
  journal,
  markIntegrationResult,
  refreshStaleFlags,
} from "./livesync.mjs";

export const OFFICIAL_USER_ID = "usr_skupka24";
export const OFFICIAL_SHOP_ID = "shop_skupka24";
export const OFFICIAL_INTEGRATION_ID = "int_skupka24";

export function ensureOfficialShop(state) {
  ensureSyncState(state);
  if (!state.users[OFFICIAL_USER_ID]) {
    state.users[OFFICIAL_USER_ID] = {
      id: OFFICIAL_USER_ID,
      name: "Скупка24",
      role: "retail",
      city: "Калуга",
      contacts: "",
      shopTitle: "Скупка24",
      maxUserId: null,
      maxChatId: null,
      tariff: "BUSINESS",
      tariffUntil: null,
      accountType: "pro",
      cities: ["Калуга"],
      categories: ["apple", "android", "pc", "electronics"],
      trialUsed: true,
      trialUntil: null,
      profileConfirmed: true,
      referralCode: "SKUPKA24",
      referredBy: null,
      bonusRub: 0,
      status: "active",
      warnings: 0,
      official: true,
      createdAt: nowIso(),
      memory: { city: "Калуга", shopTitle: "Скупка24", contacts: "" },
    };
  }
  if (!state.shops[OFFICIAL_SHOP_ID]) {
    state.shops[OFFICIAL_SHOP_ID] = {
      id: OFFICIAL_SHOP_ID,
      ownerId: OFFICIAL_USER_ID,
      slug: "skupka24",
      title: "Скупка24",
      description: "Официальная витрина магазина Скупка24 в Калуге. Цены реализации, наличие и фото из публичного каталога.",
      city: "Калуга",
      contacts: "",
      delivery: "Самовывоз в Калуге, доставка по согласованию.",
      paymentTerms: "Расчёт напрямую с магазином.",
      warranty: "По условиям магазина.",
      public: true,
      wholesaleOnly: false,
      rating: 0,
      reviews: [],
      official: true,
      syncSettings: defaultSyncSettings(),
      syncSecret: `s24${Date.now().toString(36)}`,
      createdAt: nowIso(),
    };
  }
  if (!state.shops[OFFICIAL_SHOP_ID].syncSecret) state.shops[OFFICIAL_SHOP_ID].syncSecret = `s24${Date.now().toString(36)}`;
  state.shops[OFFICIAL_SHOP_ID].syncSettings = { ...defaultSyncSettings(), ...(state.shops[OFFICIAL_SHOP_ID].syncSettings || {}) };
  state.users[OFFICIAL_USER_ID].shopId = OFFICIAL_SHOP_ID;
  if (!state.integrations[OFFICIAL_INTEGRATION_ID]) {
    state.integrations[OFFICIAL_INTEGRATION_ID] = {
      id: OFFICIAL_INTEGRATION_ID,
      shopId: OFFICIAL_SHOP_ID,
      kind: "skupka24",
      title: "Скупка24 публичный каталог",
      status: "idle",
      intervalSec: 120,
      webhook: false,
      autoPublish: true,
      restoreOnReturn: true,
    };
  }
  return { user: state.users[OFFICIAL_USER_ID], shop: state.shops[OFFICIAL_SHOP_ID] };
}

export function applyCatalogSync(state, items = [], now = Date.now()) {
  const official = ensureOfficialShop(state);
  return applyStockSnapshot(state, {
    shopId: official.shop.id,
    ownerId: official.user.id,
    source: "skupka24-catalog",
    items,
    mode: "full",
    now,
  });
}

export async function syncSkupka24(state, fetcher = pullSkupka24) {
  const official = ensureOfficialShop(state);
  try {
    const payload = await fetcher();
    if (!payload?.ok) {
      markIntegrationResult(state, state.integrations[OFFICIAL_INTEGRATION_ID], payload || { ok: false, message: "Каталог Скупка24 недоступен." });
      return payload || { ok: false, code: "sync", message: "Каталог Скупка24 недоступен." };
    }
    const result = applyCatalogSync(state, payload.items || []);
    markIntegrationResult(state, state.integrations[OFFICIAL_INTEGRATION_ID], result);
    return { ...result, catalogTotal: payload.catalogTotal, usedTotal: payload.usedTotal, note: payload.note };
  } catch (error) {
    const fail = { ok: false, code: "sync", message: "Каталог Скупка24 недоступен." };
    markIntegrationResult(state, state.integrations[OFFICIAL_INTEGRATION_ID], fail);
    journal(state, { shopId: official.shop.id, source: "skupka24-catalog", action: "error", note: String(error.message || error) });
    return fail;
  }
}

export function upsertShopIntegration(state, shop, patch = {}) {
  ensureSyncState(state);
  const id = patch.id || `int_${shop.id}_${patch.kind || "json"}`;
  const current = state.integrations[id] || {
    id,
    shopId: shop.id,
    kind: patch.kind || "json",
    title: patch.title || patch.kind || "Сторонняя система",
    status: "idle",
    intervalSec: 120,
    webhook: patch.kind === "1c" || patch.kind === "commerceml" || patch.kind === "json",
  };
  state.integrations[id] = {
    ...current,
    ...patch,
    id,
    shopId: shop.id,
    intervalSec: clampInterval(patch.intervalSec || current.intervalSec),
    secret: patch.secret != null ? String(patch.secret) : current.secret,
  };
  shop.syncSettings = {
    ...defaultSyncSettings(),
    ...(shop.syncSettings || {}),
    autoPublish: patch.autoPublish ?? shop.syncSettings?.autoPublish ?? true,
    restoreOnReturn: patch.restoreOnReturn ?? shop.syncSettings?.restoreOnReturn ?? true,
    intervalSec: clampInterval(patch.intervalSec || shop.syncSettings?.intervalSec),
  };
  return state.integrations[id];
}

export async function runIntegration(state, integration) {
  const shop = state.shops[integration.shopId];
  if (!shop) return { ok: false, code: "shop", message: "Витрина не найдена." };
  try {
    const payload = await pullIntegration(integration);
    if (!payload?.ok) {
      markIntegrationResult(state, integration, payload);
      return payload;
    }
    const result = applyStockSnapshot(state, {
      shopId: shop.id,
      ownerId: shop.ownerId,
      source: payload.source || integration.kind,
      items: payload.items || [],
      mode: "full",
    });
    markIntegrationResult(state, integration, result);
    return result;
  } catch (error) {
    const fail = { ok: false, code: "sync", message: "Учётная система недоступна." };
    markIntegrationResult(state, integration, fail);
    journal(state, { shopId: shop.id, source: integration.kind, action: "error", note: String(error.message || error) });
    return fail;
  }
}

export async function runDueIntegrations(state, now = Date.now()) {
  ensureOfficialShop(state);
  refreshStaleFlags(state, now);
  const results = [];
  for (const integration of Object.values(state.integrations || {})) {
    const interval = clampInterval(integration.intervalSec) * 1000;
    const last = Date.parse(integration.lastOkAt || integration.lastErrorAt || 0);
    if (last && now - last < interval) continue;
    if (integration.kind === "skupka24") results.push(await syncSkupka24(state));
    else if (["moysklad", "1c-odata", "json"].includes(integration.kind) && (integration.secret || integration.baseUrl)) {
      results.push(await runIntegration(state, integration));
    }
  }
  return { ok: true, results };
}

export function applyWebhookItems(state, shop, items, source = "webhook") {
  return applyStockSnapshot(state, {
    shopId: shop.id,
    ownerId: shop.ownerId,
    source,
    items,
    mode: "delta",
  });
}
