const MODEL_ALIASES = [
  { re: /(?:iphone|айфон|iph|айф)\s*15\s*(?:pro\s*max|про\s*макс|промакс|pm)/i, title: "iPhone 15 Pro Max", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*15\s*(?:pro|про)(?![a-zа-яё])/i, title: "iPhone 15 Pro", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*15(?!\s*(?:pro|про)(?![a-zа-яё]))/i, title: "iPhone 15", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*14\s*(?:pro\s*max|про\s*макс|промакс)/i, title: "iPhone 14 Pro Max", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*14\s*(?:pro|про)(?![a-zа-яё])/i, title: "iPhone 14 Pro", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*14(?!\s*(?:pro|про)(?![a-zа-яё]))/i, title: "iPhone 14", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*13\s*(?:pro\s*max|про\s*макс|промакс)/i, title: "iPhone 13 Pro Max", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*13\s*(?:pro|про)(?![a-zа-яё])/i, title: "iPhone 13 Pro", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*13(?!\s*(?:pro|про)(?![a-zа-яё]))/i, title: "iPhone 13", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*12\s*(?:pro\s*max|про\s*макс|промакс)/i, title: "iPhone 12 Pro Max", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*12\s*(?:pro|про)(?![a-zа-яё])/i, title: "iPhone 12 Pro", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*12(?!\s*(?:pro|про)(?![a-zа-яё]))/i, title: "iPhone 12", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*11\s*(?:pro\s*max|про\s*макс|промакс)/i, title: "iPhone 11 Pro Max", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*11\s*(?:pro|про)(?![a-zа-яё])/i, title: "iPhone 11 Pro", category: "apple" },
  { re: /(?:iphone|айфон|айф)\s*11(?!\s*(?:pro|про)(?![a-zа-яё]))/i, title: "iPhone 11", category: "apple" },
  { re: /(?:^|[^\d])15\s*(?:про\s*макс|промакс|pro\s*max)/i, title: "iPhone 15 Pro Max", category: "apple" },
  { re: /(?:^|[^\d])14\s*(?:про\s*макс|промакс|pro\s*max)/i, title: "iPhone 14 Pro Max", category: "apple" },
  { re: /(?:^|[^\d])13\s*(?:про\s*макс|промакс|pro\s*max)/i, title: "iPhone 13 Pro Max", category: "apple" },
  { re: /samsung\s*(?:galaxy\s*)?s2[0-9]\s*ultra/i, title: "Samsung Galaxy S Ultra", category: "android" },
  { re: /samsung|самсунг|galaxy/i, title: "Samsung", category: "android" },
  { re: /xiaomi|redmi|poco|ксиоми|редми/i, title: "Xiaomi", category: "android" },
  { re: /macbook|макбук/i, title: "MacBook", category: "laptops" },
  { re: /ноутбук|laptop/i, title: "Ноутбук", category: "laptops" },
  { re: /ipad|айпад/i, title: "iPad", category: "tablets" },
  { re: /playstation|ps5|ps4|xbox|приставк/i, title: "Игровая приставка", category: "consoles" },
  { re: /золот|серебр|кольц|цеп[ьи]|браслет|украшен|бриллиант/i, title: "Украшение", category: "jewelry" },
  { re: /компьютер|пк\b|системн/i, title: "Компьютер", category: "pc" },
];

function detectModel(text) {
  const ultra = String(text || "").match(/(?:samsung|самсунг|galaxy|галакси)?\s*(?:galaxy\s*|галакси\s*)?s\s*(2[0-9])\s*(?:ultra|ультра)/i);
  if (ultra && /samsung|самсунг|galaxy|галакси|s\s*2[0-9]\s*(?:ultra|ультра)/i.test(text)) {
    return { title: `Samsung S${ultra[1]} Ultra`, category: "android", known: true };
  }
  for (const item of MODEL_ALIASES) {
    if (item.re.test(text)) return { title: item.title, category: item.category, known: true };
  }
  return { title: "", category: "electronics", known: false };
}

function detectStorage(text) {
  const tb = text.match(/(\d)\s*(?:тб|tb)(?![a-zа-яё])/i);
  if (tb) return Number(tb[1]) * 1024;
  const matches = [...text.matchAll(/(\d{2,4})\s*(?:гб|gb|гиг)?/gi)];
  for (const match of matches) {
    const value = Number(match[1]);
    if ([32, 64, 128, 256, 512, 1024].includes(value)) return value;
  }
  return null;
}

function detectBattery(text) {
  const m = text.match(/(?:акб|аккум|battery|бат)[^\d]{0,6}(\d{2,3})\s*%?|(\d{2,3})\s*%?\s*(?:акб|аккум|battery)/i);
  if (!m) return null;
  const value = Number(m[1] || m[2]);
  return value >= 50 && value <= 100 ? value : null;
}

const STORAGE_SIZES = new Set([32, 64, 128, 256, 512, 1024]);

function detectPrice(text) {
  const priceThenStorage = String.raw`\s+\d{2,3}(?:[.\s,]\d{3})+(?:\s+(?:32|64|128|256|512|1024)(?!\d))?`;
  const source = String(text || "")
    .replace(new RegExp(String.raw`(^|[^a-zа-яё])(fold|flip|note|redmi|poco|galaxy|s|a)\s+\d{1,2}(?=${priceThenStorage})`, "gi"), "$1$2 ")
    .replace(new RegExp(String.raw`(^|[^a-zа-яё])(iphone|ipad|air|pro|max)\s+\d{2}(?=${priceThenStorage})`, "gi"), "$1$2 ");
  const grouped = [...source.matchAll(/(?:^|[^0-9a-zа-яё])(\d{1,3}(?:[.\s,]\d{3})+)(?=$|[^0-9%])/gi)]
    .map((match) => {
      const spaced = /\d\s+\d/.test(match[1]);
      const parts = match[1].split(/[.\s,]/);
      while (spaced && parts.length > 2 && STORAGE_SIZES.has(Number(parts[parts.length - 1]))) parts.pop();
      return { spaced, parts };
    })
    .filter((match) => !match.spaced || !match.parts.slice(1).some((part) => STORAGE_SIZES.has(Number(part))))
    .map((match) => Number(match.parts.join("")))
    .filter((price) => price >= 1000 && price <= 2000000);
  if (grouped.length) return grouped[grouped.length - 1];
  const cleaned = source.replace(/\s+/g, " ");
  const withCurrency = cleaned.match(/(\d[\d\s]{2,8})\s*(?:₽|руб|р)(?:\s|$)/i);
  if (withCurrency) return Number(withCurrency[1].replace(/\s/g, ""));
  const nums = [...cleaned.matchAll(/(?:^|[^\d])(\d{4,7})(?:[^\d]|$)/g)].map((m) => Number(m[1]));
  const prices = nums.filter((n) => n >= 1000 && n <= 2000000 && ![32, 64, 128, 256, 512, 1024].includes(n));
  return prices.length ? prices[prices.length - 1] : null;
}

function detectCity(text) {
  const m = text.match(/(?:город|г\.)\s*([А-ЯЁA-Z][а-яёa-z\-]+)/);
  return m ? m[1] : "";
}

function detectIntent(text) {
  const t = text.toLowerCase();
  if (/куплю|ищу|нужен|нужна|заявк/.test(t)) return "want";
  if (/продан|продано|отметь.*продан/.test(t)) return "sold";
  if (/снизь|подними|измени цен|цены на/.test(t)) return "reprice";
  if (/остатк|мои товары|витрин/.test(t)) return "stock";
  if (/приглас/.test(t)) return "invite";
  if (/добав|продам|продаю|лот|позиц/.test(t) || detectPrice(text)) return "sell";
  return "unknown";
}

export function readListingPrice(value) {
  const raw = String(value ?? "").trim().replace(/\s+/g, "").replace(/(?:₽|руб\.?)$/i, "");
  if (!raw) return null;
  const grouped = /^\d{1,3}([.,]\d{3})+$/.test(raw);
  if (!grouped && !/^\d+$/.test(raw)) return null;
  const price = Number(grouped ? raw.replace(/[.,]/g, "") : raw);
  return price >= 100 && price <= 2000000 ? price : null;
}

const COARSE_TITLES = new Set(["Samsung", "Xiaomi", "MacBook", "Ноутбук", "iPad", "Игровая приставка", "Украшение", "Компьютер"]);

function listingTitle(text, modelTitle, storageGb, price) {
  if (!COARSE_TITLES.has(modelTitle)) {
    let value = modelTitle || String(text || "");
    if (!modelTitle && price) {
      const edge = "(^|[^0-9A-Za-zА-Яа-яЁё])";
      const end = "(?=$|[^0-9A-Za-zА-Яа-яЁё])";
      const grouped = String(price).replace(/\B(?=(\d{3})+(?!\d))/g, "[.\\s,]");
      value = value.replace(new RegExp(`${edge}${grouped}${end}`, "g"), "$1 ");
      value = value.replace(new RegExp(`${edge}${price}${end}`, "g"), "$1 ");
      if (storageGb) value = value.replace(new RegExp(`${edge}${storageGb}${end}`, "g"), "$1 ");
      value = value.replace(/\s+/g, " ").trim();
    }
    return [value.slice(0, 80) || modelTitle || String(text || "").slice(0, 80), storageGb ? `${storageGb} ГБ` : ""].filter(Boolean).join(" ");
  }
  const edge = "(^|[^0-9A-Za-zА-Яа-яЁё])";
  const end = "(?=$|[^0-9A-Za-zА-Яа-яЁё])";
  let value = String(text || "");
  if (price) {
    const grouped = String(price).replace(/\B(?=(\d{3})+(?!\d))/g, "[.\\s,]");
    value = value.replace(new RegExp(`${edge}${grouped}${end}`, "g"), "$1 ");
    value = value.replace(new RegExp(`${edge}${price}${end}`, "g"), "$1 ");
  }
  value = value
    .replace(/(^|[^а-яёa-z])(продам|продаю|куплю|ищу)(?![а-яёa-z])/gi, "$1")
    .replace(new RegExp(`${edge}(новый|новая|новое|новые|идеал[а-яё]*|хорош[а-яё]*|средн[а-яё]*|плох[а-яё]*|разбит[а-яё]*|потёрт[а-яё]*|потерт[а-яё]*)${end}`, "gi"), "$1 ")
    .replace(/\d{1,2}\s*[\/]\s*\d{2,4}/g, " ")
    .replace(new RegExp(`${edge}\\d{2,4}\\s*(?:гб|gb|тб|tb)${end}`, "gi"), "$1 ")
    .replace(new RegExp(`${edge}(калуга|москва|тула)${end}`, "gi"), "$1 ")
    .replace(new RegExp(`${edge}(?:аккумулятор|аккум|акб|battery)[\\s:,\\-–—]*\\d{2,3}\\s*%?`, "gi"), "$1 ")
    .replace(new RegExp(`${edge}(\\d{2,3})\\s*(?:аккумулятор|аккум|акб|battery)`, "gi"), (match, lead, num, offset, source) => {
      const rest = `${source.slice(0, offset)} ${source.slice(offset + match.length)}`;
      return /[a-zа-яё]\d|\d/i.test(rest) ? `${lead} ` : match;
    })
    .replace(new RegExp(`${edge}(?:аккумулятор|аккум|акб|battery)${end}`, "gi"), "$1 ")
    .replace(new RegExp(`${edge}\\d{2,3}\\s*%${end}`, "g"), "$1 ")
    .replace(/[₽]|руб\.?/gi, " ")
    .replace(/,/g, " ");
  if (storageGb) value = value.replace(new RegExp(`${edge}${storageGb}${end}`, "g"), "$1 ");
  value = value.replace(/\s+/g, " ").trim();
  if (storageGb && value) value = `${value} ${storageGb} ГБ`;
  return (value || modelTitle || String(text || "").slice(0, 80)).slice(0, 80);
}

export const LISTING_TEXT_LIMIT = 500;

export function parseListingLine(raw, defaults = {}) {
  const text = String(raw || "").trim().slice(0, LISTING_TEXT_LIMIT);
  const model = detectModel(text);
  const storageGb = detectStorage(text);
  const battery = detectBattery(text);
  const price = detectPrice(text);
  const city = detectCity(text) || defaults.city || "";
  const conditionMatch = text.match(/(новый|идеал[а-яё]*|хорош[а-яё]*|средн[а-яё]*|плох[а-яё]*|разбит[а-яё]*|потёрт[а-яё]*|потерт[а-яё]*)/i);
  const missing = [];
  if (!model.known && !text) missing.push("model");
  if (!model.known) missing.push("model");
  if (!price) missing.push("price");
  const title = listingTitle(text, model.title, storageGb, price);
  return {
    raw: text,
    intent: detectIntent(text),
    title,
    model: model.title,
    category: model.category,
    storageGb,
    battery,
    price,
    city,
    condition: conditionMatch ? conditionMatch[1] : "",
    defects: "",
    kit: "",
    urgent: /срочн/i.test(text),
    qty: Number((text.match(/(\d{1,4})\s*(шт|штук)/i) || [])[1] || 1),
    wholesale: /опт|парти/i.test(text) || Number((text.match(/(\d{1,4})\s*(шт|штук)/i) || [])[1] || 1) > 1,
    intent: /куплю|ищу/i.test(text) ? "buy" : "sell",
    invented: false,
    missing: [...new Set(missing.filter((field) => (field === "model" ? !model.known : field === "price" ? !price : false)))],
  };
}

export function parseNaturalCommand(text, defaults = {}) {
  const source = String(text || "").trim();
  const intent = detectIntent(source);
  if (intent === "reprice") {
    const brand = /samsung|самсунг/i.test(source) ? "Samsung" : /iphone|айфон|apple/i.test(source) ? "iPhone" : "";
    const deltaMatch = source.match(/на\s+(\d{2,6})/);
    const sign = /сниз|уменьш|дешевл/i.test(source) ? -1 : 1;
    return {
      intent,
      brand,
      deltaRub: deltaMatch ? sign * Number(deltaMatch[1]) : 0,
      needsConfirm: true,
    };
  }
  if (intent === "want") {
    const item = parseListingLine(source, defaults);
    return { intent, query: item.title || source, maxPrice: item.price, category: item.category, city: item.city };
  }
  const lines = source.split(/\n|;/).map((line) => line.trim()).filter(Boolean);
  const items = (lines.length > 1 ? lines : [source]).map((line) => parseListingLine(line, defaults));
  return { intent: items.length > 1 ? "bulk" : intent, items, needsConfirm: true };
}

export function parseCsv(text) {
  const rows = String(text || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!rows.length) return [];
  const split = (line) => {
    if (line.includes("\t")) return line.split("\t");
    if (line.includes(";")) return line.split(";");
    return line.split(",");
  };
  const header = split(rows[0]).map((h) => h.trim().toLowerCase());
  const hasHeader = header.some((h) => /назван|title|модель|model|цена|price|город|city/.test(h));
  const body = hasHeader ? rows.slice(1) : rows;
  return body.map((line) => {
    const cols = split(line).map((c) => c.trim());
    if (!hasHeader) return parseListingLine(cols.join(" "));
    const get = (...names) => {
      const idx = header.findIndex((h) => names.includes(h));
      return idx >= 0 ? cols[idx] : "";
    };
    const raw = [get("название", "title", "модель", "model", "name"), get("память", "storage"), get("цена", "price"), get("город", "city")]
      .filter(Boolean)
      .join(" ");
    const parsed = parseListingLine(raw || cols.join(" "));
    const price = Number(String(get("цена", "price")).replace(/\s/g, "")) || parsed.price;
    return {
      ...parsed,
      title: get("название", "title", "name") || parsed.title,
      price,
      city: get("город", "city") || parsed.city,
      condition: get("состояние", "condition") || "",
      qty: Number(get("кол-во", "qty", "количество")) || parsed.qty || 1,
      wholesale: Boolean(parsed.wholesale) || Number(get("кол-во", "qty", "количество") || parsed.qty || 1) > 1,
      missing: [!(get("название", "title", "модель", "model") || parsed.model) ? "model" : null, !price ? "price" : null].filter(Boolean),
    };
  });
}

export function parseSpreadsheetXml(xml) {
  const rows = [];
  const rowRe = /<row[^>]*>([\s\S]*?)<\/row>/gi;
  let rowMatch;
  while ((rowMatch = rowRe.exec(xml))) {
    const cells = [];
    const cellRe = /<c[^>]*>(?:[\s\S]*?<v>([\s\S]*?)<\/v>)?/gi;
    let cellMatch;
    while ((cellMatch = cellRe.exec(rowMatch[1]))) cells.push((cellMatch[1] || "").trim());
    if (cells.some(Boolean)) rows.push(cells.join(","));
  }
  return parseCsv(rows.join("\n"));
}
