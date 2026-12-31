import { fetchSkupka24Stock } from "./skupka24.mjs";
import { normalizeStockItem, stripSensitive } from "./livesync.mjs";
import { parseYml, parseXmlGoods } from "./crm.mjs";

const MOYSKLAD = "https://api.moysklad.ru/api/remap/1.2";

function fail(code, message) {
  return { ok: false, code, message };
}

async function readJson(url, headers = {}) {
  const response = await fetch(url, { headers: { accept: "application/json", ...headers } });
  if (!response.ok) throw new Error(`http_${response.status}`);
  return response.json();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function pullSkupka24() {
  const payload = await fetchSkupka24Stock();
  return {
    ok: true,
    source: "skupka24-catalog",
    items: (payload.items || []).map((item) => ({ ...item, qty: item.inStock === false ? 0 : 1 })),
    catalogTotal: payload.catalogTotal,
    usedTotal: payload.usedTotal,
    note: payload.note,
  };
}

function moyskladPrice(product) {
  const sale = (product.salePrices || []).find((item) => Number(item.value) > 0);
  if (!sale) return 0;
  return Math.round(Number(sale.value) / 100);
}

export async function pullMoySklad(token) {
  if (!token) return fail("token", "Для МойСклад нужен токен официального JSON API 1.2.");
  const headers = { Authorization: `Bearer ${token}`, "Accept-Encoding": "gzip" };
  const products = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const page = await readJson(`${MOYSKLAD}/entity/product?limit=100&offset=${offset}`, headers);
    products.push(...(page.rows || []));
    if ((page.rows || []).length < 100) break;
    await sleep(250);
  }
  await sleep(250);
  const stock = await readJson(`${MOYSKLAD}/report/stock/all?stockMode=all&limit=1000`, headers);
  const qtyById = {};
  for (const row of stock.rows || []) {
    const href = row.meta?.href || row.assortment?.meta?.href || "";
    const id = href.split("/").pop();
    if (id) qtyById[id] = Number(row.stock ?? row.quantity ?? 0);
  }
  const items = products
    .map((product) =>
      normalizeStockItem({
        externalId: product.id,
        title: product.name,
        model: product.article || product.name,
        price: moyskladPrice(product),
        qty: qtyById[product.id] || 0,
        description: product.description || "",
        photos: [],
      }),
    )
    .filter(Boolean);
  return { ok: true, source: "moysklad", items, note: "Берутся название, цена продажи и остаток. Закупочная цена МойСклад не сохраняется." };
}

export async function pull1cOData({ baseUrl, login, password, catalog = "Catalog_Номенклатура", map = {} } = {}) {
  if (!baseUrl) return fail("url", "Для 1С нужен опубликованный адрес standard.odata.");
  const auth = login ? { Authorization: `Basic ${Buffer.from(`${login}:${password || ""}`).toString("base64")}` } : {};
  const url = `${String(baseUrl).replace(/\/$/, "")}/odata/standard.odata/${catalog}?$format=json`;
  const payload = await readJson(url, auth);
  const rows = payload.value || payload.d?.results || [];
  const items = rows
    .map((row) => {
      const clean = stripSensitive(row);
      return normalizeStockItem({
        externalId: clean[map.id || "Ref_Key"] || clean.Ref_Key,
        title: clean[map.title || "Description"] || clean.Description,
        price: clean[map.price || "Цена"] || clean.Price || clean.Цена,
        qty: clean[map.qty || "Остаток"] || clean.Quantity || clean.Остаток || 0,
        city: clean.city || "",
      });
    })
    .filter(Boolean);
  return { ok: true, source: "1c-odata", items, note: "OData 1С читает только сопоставленные публичные поля." };
}

export function parseCommerceMl(xml) {
  const text = String(xml || "");
  const goods = [...text.matchAll(/<Товар[\s\S]*?<\/Товар>/gi)].map((match) => {
    const block = match[0];
    const pick = (tag) => (block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i")) || [])[1] || "";
    return {
      externalId: pick("Ид"),
      title: pick("Наименование"),
      model: pick("Артикул") || pick("Наименование"),
    };
  });
  const offers = [...text.matchAll(/<Предложение[\s\S]*?<\/Предложение>/gi)].map((match) => {
    const block = match[0];
    const pick = (tag) => (block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i")) || [])[1] || "";
    const price = (block.match(/<ЦенаЗаЕдиницу[^>]*>([\s\S]*?)<\/ЦенаЗаЕдиницу>/i) || [])[1] || pick("Цена");
    return {
      externalId: pick("Ид"),
      title: pick("Наименование"),
      price,
      qty: pick("Количество") || pick("Остаток") || 0,
    };
  });
  const byId = new Map();
  for (const item of goods) {
    if (item.externalId) byId.set(item.externalId, { ...item, qty: 0, price: 0 });
  }
  for (const offer of offers) {
    const current = byId.get(offer.externalId) || { externalId: offer.externalId, title: offer.title };
    byId.set(offer.externalId, { ...current, ...offer, title: offer.title || current.title });
  }
  return [...byId.values()].map((item) => normalizeStockItem(item)).filter(Boolean);
}

export function parseGenericPayload({ format = "json", text = "", rows = [] } = {}) {
  if (rows.length) return rows.map((item) => normalizeStockItem(item)).filter(Boolean);
  if (format === "yml") return parseYml(text).map((item) => normalizeStockItem(item)).filter(Boolean);
  if (format === "xml" || format === "commerceml") {
    const commerce = parseCommerceMl(text);
    if (commerce.length) return commerce;
    return parseXmlGoods(text).map((item) => normalizeStockItem(item)).filter(Boolean);
  }
  try {
    const data = JSON.parse(text || "[]");
    const list = Array.isArray(data) ? data : data.items || data.rows || [];
    return list.map((item) => normalizeStockItem(item)).filter(Boolean);
  } catch {
    return [];
  }
}

export async function pullIntegration(integration) {
  if (!integration) return fail("missing", "Интеграция не найдена.");
  if (integration.kind === "skupka24") return pullSkupka24();
  if (integration.kind === "moysklad") return pullMoySklad(integration.secret);
  if (integration.kind === "1c-odata") {
    return pull1cOData({
      baseUrl: integration.baseUrl,
      login: integration.login,
      password: integration.secret,
      catalog: integration.catalog,
      map: integration.map || {},
    });
  }
  if (integration.kind === "json" && integration.baseUrl) {
    const payload = await readJson(integration.baseUrl, integration.secret ? { Authorization: `Bearer ${integration.secret}` } : {});
    const items = parseGenericPayload({ format: "json", rows: Array.isArray(payload) ? payload : payload.items || [] });
    return { ok: true, source: "json", items };
  }
  return fail("manual", "Эта система обновляется файлом или webhook, периодический опрос не нужен.");
}

export async function registerMoySkladWebhook(token, url) {
  if (!token || !url) return fail("webhook", "Для webhook МойСклад нужны токен и публичный адрес.");
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const created = [];
  for (const entityType of ["product", "variant"]) {
    for (const action of ["CREATE", "UPDATE", "DELETE"]) {
      const response = await fetch(`${MOYSKLAD}/entity/webhook`, {
        method: "POST",
        headers,
        body: JSON.stringify({ url, action, entityType }),
      });
      created.push({ entityType, action, ok: response.ok, status: response.status });
      await sleep(250);
    }
  }
  const stock = await fetch(`${MOYSKLAD}/entity/webhookstock`, {
    method: "POST",
    headers,
    body: JSON.stringify({ url, stockType: "stock", reportType: "all" }),
  }).catch(() => ({ ok: false, status: 0 }));
  created.push({ entityType: "stock", action: "UPDATE", ok: Boolean(stock.ok), status: stock.status || 0 });
  return { ok: created.some((item) => item.ok), created };
}