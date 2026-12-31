const CATALOG_URL = "https://functions.poehali.dev/e0e6576c-f000-4288-86ef-1de08ad7bcc4";
const USED_URL = "https://functions.poehali.dev/de4c1e8e-0c7b-4f25-a3fd-155c46fa3399";
const PHOTO_HOSTS = ["cdn.poehali.dev", "skypka24.com"];
const CDN = "https://cdn.poehali.dev/projects/aebcc4b4-364a-471f-b076-f05b82d2d364/files/";
const MODEL_PHOTOS = {
  "iPhone 17 Pro Max": `${CDN}1c312591-3452-4c86-8e7c-c63cbb0552ba.jpg`,
  "iPhone 17 Pro": `${CDN}5c3fb7c4-72ae-4a8d-8bef-79b34ce97fd7.jpg`,
  "iPhone 17": `${CDN}131a730c-2663-4bdb-a35e-37578a43613f.jpg`,
  "iPhone 16 Pro Max": `${CDN}2c599457-8ae2-4c16-b5fc-80683e390d82.jpg`,
  "iPhone 16 Pro": `${CDN}0e432e39-7b12-4765-9e27-18b6e82b33d0.jpg`,
  "iPhone 16": `${CDN}e0b9b9b3-9005-4055-a889-3fbed49f7f23.jpg`,
  "iPhone 15 Pro Max": `${CDN}a3cce28e-e548-4464-afc7-964ae59f636a.jpg`,
  "iPhone 15 Pro": `${CDN}e04dbcf8-eeee-4f3d-815d-740c4479c56b.jpg`,
  "iPhone 15": `${CDN}31fef314-f9c9-4ba2-be86-30f847c077df.jpg`,
  "iPhone 14": `${CDN}93e202ea-d4e4-4bc3-b61d-041962d233a9.jpg`,
  "iPhone 13": `${CDN}3fb09238-18c7-4aaf-ab71-726cd9e599a1.jpg`,
  "iPhone 12": `${CDN}f61afe22-626b-4087-a269-8706f3e167bb.jpg`,
};
const CATEGORY_PHOTOS = {
  "iPhone 17/AIR/PRO/MAX": `${CDN}1f9762ed-f76c-4460-823f-56fffef437ba.jpg`,
  "iPhone 16/e/+/PRO/MAX": `${CDN}2c599457-8ae2-4c16-b5fc-80683e390d82.jpg`,
  "iPhone 15/+/PRO/MAX": `${CDN}a3cce28e-e548-4464-afc7-964ae59f636a.jpg`,
  "iPhone 11/12/13/14": `${CDN}3fb09238-18c7-4aaf-ab71-726cd9e599a1.jpg`,
  MacBook: `${CDN}5a481fe7-4c63-497b-affd-333a782d9ccd.jpg`,
  "Apple Watch": `${CDN}c5f504a6-119c-41a4-89f3-2c6745b954ae.jpg`,
  "Samsung S-Z": `${CDN}aea356f9-c478-40d9-bb00-0456fe539f13.jpg`,
  "Samsung A-M": `${CDN}309163b7-e435-45fe-81ad-dcd31dd6fc16.jpg`,
  "Dyson / Garmin": `${CDN}bb8a642c-7c98-435a-a8c0-e56c7bd5389a.jpg`,
  "Яндекс / JBL / Marshall": `${CDN}42629f0e-709f-4d14-aaf7-07485feb10df.jpg`,
  AirPods: `${CDN}52692f65-09b8-42db-b15c-c3a42cb901b3.jpg`,
  "Apple iPad": `${CDN}1443d700-d05c-496a-a826-bc02a80c70f8.jpg`,
  "Honor / PIXEL": `${CDN}ca4d0f84-81d9-4923-9c2b-42b15b714eed.jpg`,
  "POCO M-X-F": `${CDN}32e4fae9-41cb-49e3-b926-27fa64206f57.jpg`,
  "Xiaomi/Redmi/Pad": `${CDN}597ec7d3-31f9-4090-b635-e740cbc0e6e5.jpg`,
  "Sony / XBOX / GoPro": `${CDN}323f0a69-fee5-4dd7-a2fc-367d9b77c9c9.jpg`,
  "Realme / OnePlus / Nothing": `${CDN}10bcbd91-c6fb-44ec-b3a0-9e50a6810166.jpg`,
};

function fallbackPhoto(item) {
  return MODEL_PHOTOS[item.model] || CATEGORY_PHOTOS[item.category] || "";
}

const CATEGORY_MAP = [
  [/iphone|apple watch|airpods|ipad|macbook|apple/i, "apple"],
  [/samsung|xiaomi|poco|honor|pixel|android|смартфон/i, "android"],
  [/macbook|ноутбук|laptop/i, "pc"],
  [/playstation|xbox|пристав/i, "consoles"],
  [/ dyson|пылесос|наушник|jbl|marshall|аксессуар|кабель/i, "electronics"],
];

function fail(code, message) {
  return { ok: false, code, message };
}

function mapCategory(item) {
  const text = `${item.category || ""} ${item.brand || ""} ${item.model || ""} ${item.title || ""}`;
  for (const [re, category] of CATEGORY_MAP) {
    if (re.test(text)) return category;
  }
  return "electronics";
}

function allowedPhoto(url) {
  try {
    const parsed = new URL(String(url || ""));
    return parsed.protocol === "https:" && PHOTO_HOSTS.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

function publicSalePrice(item, markup = 0) {
  const retail = Number(item.retail_price || 0);
  if (retail > 0) return retail;
  const base = Number(item.price || item.sell_price || 0);
  if (!base) return null;
  return item.sell_price ? base : base + Number(markup || 0);
}

export function sanitizeCatalogItem(item, markup = 0) {
  if (!item || item.id == null) return null;
  const price = publicSalePrice(item, markup);
  if (!price) return null;
  const title = [item.brand, item.model, item.storage, item.color].filter(Boolean).join(" ").trim() || String(item.title || "").trim();
  if (!title) return null;
  const photos = [];
  if (allowedPhoto(item.photo_url)) photos.push(item.photo_url);
  else if (allowedPhoto(fallbackPhoto(item))) photos.push(fallbackPhoto(item));
  return {
    externalId: `catalog:${item.id}`,
    source: "skupka24-catalog",
    title,
    model: String(item.model || title),
    category: mapCategory(item),
    storage: item.storage || "",
    color: item.color || "",
    ram: item.ram || "",
    price,
    city: "Калуга",
    condition: item.availability === "in_stock" ? "новое, в наличии" : "",
    photos,
    inStock: item.availability === "in_stock",
    availability: item.availability || "",
    description: String(item.description || "").slice(0, 400),
  };
}

export function sanitizeUsedItem(item) {
  if (!item || item.id == null) return null;
  const price = Number(item.sell_price || item.price || 0);
  const title = String(item.title || [item.brand, item.model, item.storage].filter(Boolean).join(" ")).trim();
  if (!price || !title) return null;
  return {
    externalId: `used:${item.id}`,
    source: "skupka24-used",
    title,
    model: String(item.model || title),
    category: mapCategory(item),
    storage: item.storage || "",
    price,
    city: "Калуга",
    condition: String(item.condition || "").trim(),
    photos: allowedPhoto(item.photo_url) ? [item.photo_url] : [],
    inStock: true,
    availability: "in_stock",
    description: "",
  };
}

async function readJson(url) {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`skupka24_${response.status}`);
  return response.json();
}

export async function fetchSkupka24Stock() {
  const catalog = await readJson(`${CATALOG_URL}?availability=in_stock&limit=500`);
  const used = await readJson(`${USED_URL}?status=available&limit=200`).catch(() => ({ items: [], total: 0 }));
  const markup = Number(catalog.markup || 0);
  const catalogItems = (catalog.items || []).map((item) => sanitizeCatalogItem(item, markup)).filter(Boolean);
  const usedItems = (used.items || []).map((item) => sanitizeUsedItem(item)).filter(Boolean);
  return {
    ok: true,
    markup,
    catalogTotal: Number(catalog.total || catalogItems.length),
    usedTotal: Number(used.total || usedItems.length),
    items: [...catalogItems, ...usedItems],
    note: "Берутся только публичные поля витрины: название, фото, цена реализации, наличие, состояние и город. Закупочные цены и данные CRM не запрашиваются.",
  };
}

export function skupka24SourceStatus() {
  return {
    catalogUrl: "https://skypka24.com/catalog",
    catalogApi: CATALOG_URL,
    usedApi: USED_URL,
    allowed: ["title", "photos", "specs", "salePrice", "availability", "condition", "city"],
    forbidden: ["buy_price", "wholesale_price", "imei", "serial", "client", "staff"],
  };
}

export { fail as skupkaFail };
