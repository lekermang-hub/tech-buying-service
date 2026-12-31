import { parseCsv } from "./parser.mjs";

const BLOCKED = ["buy_price", "buyPrice", "purchase", "purchase_price", "cost", "imei", "serial", "phone", "client", "customer", "passport"];

function fail(code, message) {
  return { ok: false, code, message };
}

export function crmAdapters() {
  return {
    ok: true,
    adapters: [
      { id: "csv", title: "CSV", status: "работает", note: "Предпросмотр и публикация после подтверждения." },
      { id: "excel", title: "Excel", status: "работает", note: "XLSX читается локально." },
      { id: "yml", title: "YML", status: "работает", note: "Берутся offer/name/price/picture, без закупочных полей." },
      { id: "xml", title: "XML", status: "работает", note: "Читаются товарные узлы с ценой реализации." },
      { id: "json", title: "REST JSON", status: "работает", note: "Универсальный массив товаров." },
      { id: "skupka24", title: "Скупка24", status: "работает", note: "Публичный каталог витрины, без CRM и без закупочных цен." },
      { id: "moysklad", title: "МойСклад", status: "готов к токену", note: "Официальный JSON API 1.2 и webhooks. Живой аккаунт магазина ещё не подключался." },
      { id: "1c", title: "1С", status: "готов к публикации", note: "CommerceML 2, протокол обмена с сайтом и OData standard.odata. Живая база ещё не подключалась." },
      { id: "amocrm", title: "amoCRM", status: "не проверено", note: "Интеграция не заявляется готовой." },
      { id: "bitrix", title: "Битрикс24", status: "не проверено", note: "Интеграция не заявляется готовой." },
    ],
  };
}

function stripBlocked(row) {
  const clean = { ...row };
  for (const key of Object.keys(clean)) {
    if (BLOCKED.some((item) => key.toLowerCase().includes(item.toLowerCase()))) delete clean[key];
  }
  return clean;
}

function normalizeRow(row) {
  const clean = stripBlocked(row || {});
  return {
    id: String(clean.id || clean.externalId || clean.code || "").trim(),
    title: String(clean.title || clean.name || clean.model || "").trim(),
    price: Number(clean.price || clean.retail_price || clean.sell_price || 0) || null,
    city: String(clean.city || "").trim(),
    condition: String(clean.condition || "").trim(),
    photos: Array.isArray(clean.photos) ? clean.photos : clean.photo ? [clean.photo] : [],
    qty: Number(clean.qty || clean.quantity || 1) || 1,
  };
}

export function parseYml(text) {
  const offers = [...String(text || "").matchAll(/<offer[\s\S]*?<\/offer>/gi)];
  return offers.map((match) => {
    const block = match[0];
    const pick = (tag) => (block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i")) || [])[1] || "";
    return normalizeRow({ title: pick("name") || pick("model"), price: pick("price"), photo: pick("picture"), city: pick("city") });
  });
}

export function parseXmlGoods(text) {
  const nodes = [...String(text || "").matchAll(/<(?:item|product|товар)[\s\S]*?<\/(?:item|product|товар)>/gi)];
  return nodes.map((match) => {
    const block = match[0];
    const pick = (tag) => (block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i")) || [])[1] || "";
    return normalizeRow({ title: pick("title") || pick("name"), price: pick("price"), city: pick("city"), condition: pick("condition") });
  });
}

export function previewCrmImport({ format = "csv", text = "", rows = [] } = {}) {
  let parsed = rows;
  if (!parsed.length && format === "csv") parsed = parseCsv(text);
  if (!parsed.length && format === "yml") parsed = parseYml(text);
  if (!parsed.length && format === "xml") parsed = parseXmlGoods(text);
  if (!parsed.length && format === "json") {
    try {
      const data = JSON.parse(text || "[]");
      parsed = Array.isArray(data) ? data : data.items || [];
    } catch {
      return fail("json", "JSON не разобран.");
    }
  }
  const preview = parsed.map(normalizeRow).filter((item) => item.title || item.price);
  return {
    ok: true,
    format,
    total: preview.length,
    preview: preview.slice(0, 50),
    blockedFields: BLOCKED,
    note: "Закупочные цены, IMEI, серийные номера и данные клиентов в витрину не попадают.",
  };
}
