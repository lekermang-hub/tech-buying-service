const cache = new Map();

function fallbackFor(item) {
  const cat = String(item?.category || "");
  if (cat.startsWith("iphone") || cat.startsWith("apple") || ["ipad", "macbook", "imac", "mac-mini", "mac-studio", "airpods", "airtag"].includes(cat)) {
    return "/assets/cat-apple-vivid.jpg";
  }
  if (["samsung-s", "samsung-z", "samsung-a", "samsung-m", "xiaomi", "redmi", "poco", "honor", "huawei", "pixel", "nothing", "oneplus", "realme"].includes(cat)) {
    return "/assets/cat-android-vivid.jpg";
  }
  if (["playstation", "xbox", "nintendo", "steam-deck"].includes(cat)) return "/assets/cat-consoles-vivid.jpg";
  if (["macbook", "imac"].includes(cat)) return "/assets/cat-pc-vivid.jpg";
  return "/assets/cat-electronics-vivid.jpg";
}

export function publicPhotoPath(item) {
  if (item?.photos?.[0]) return item.photos[0];
  if (item?.photoSource) return `/retail-photo/${item.id}`;
  return fallbackFor(item);
}

export function photoIdFromSource(photoSource) {
  return (String(photoSource || "").match(/appledysonphoto\/(\d+)/) || [])[1] || "";
}

export async function resolveTelegramPhoto(photoSource, photoDir = "") {
  const url = String(photoSource || "");
  const id = photoIdFromSource(url);
  if (!id) return null;
  if (cache.has(id)) return cache.get(id);
  if (photoDir) {
    for (const ext of ["jpg", "jpeg", "webp", "png"]) {
      try {
        const file = `${photoDir}/${id}.${ext}`.replaceAll("\\", "/");
        const { readFile } = await import("node:fs/promises");
        const buf = await readFile(file);
        const packed = { buf, type: ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg" };
        cache.set(id, packed);
        return packed;
      } catch {
        /* next extension */
      }
    }
  }
  try {
    const page = await fetch(`https://t.me/appledysonphoto/${id}`, { headers: { "user-agent": "Mozilla/5.0 MARKET-PRO" } });
    if (!page.ok) return null;
    const html = await page.text();
    const image = (html.match(/property="og:image" content="([^"]+)"/) || [])[1] || (html.match(/https:\/\/cdn\d*\.telesco\.pe\/file\/[^"' ]+/) || [])[0];
    if (!image || !/^https:\/\//.test(image)) return null;
    const file = await fetch(image);
    if (!file.ok) return null;
    const buf = Buffer.from(await file.arrayBuffer());
    const type = file.headers.get("content-type") || "image/jpeg";
    const packed = { buf, type };
    cache.set(id, packed);
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    return packed;
  } catch {
    return null;
  }
}

export function photoMatchReport(products = []) {
  const list = Object.values(products);
  return {
    matched: list.filter((item) => item.photoSource || item.photos?.length).length,
    unmatched: list.filter((item) => !item.photoSource && !item.photos?.length).map((item) => ({ id: item.id, title: item.title })),
    note: "Покупателю отдаётся локальный путь. Ссылки поставщика в публичный каталог не попадают.",
  };
}

export { fallbackFor };
