import crypto from "node:crypto";

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function safeEqual(left, right) {
  const a = Buffer.from(String(left || ""), "utf8");
  const b = Buffer.from(String(right || ""), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function clientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || req.socket?.remoteAddress || "unknown";
}

export function createRateLimiter({ windowMs = 60000, max = 60 } = {}) {
  const hits = new Map();
  return function hit(key) {
    const now = Date.now();
    const row = hits.get(key) || { count: 0, from: now };
    if (now - row.from > windowMs) {
      row.count = 0;
      row.from = now;
    }
    row.count += 1;
    hits.set(key, row);
    return row.count > max;
  };
}

export const PHOTO_LIMIT = 5;
export const PHOTO_MAX_CHARS = 550000;

export function allowedRemotePhoto(src) {
  try {
    const parsed = new URL(String(src || ""));
    return parsed.protocol === "https:" && (parsed.hostname === "cdn.poehali.dev" || parsed.hostname === "skypka24.com" || parsed.hostname.endsWith(".skypka24.com"));
  } catch {
    return false;
  }
}

export function safePhotoSrc(src) {
  const value = String(src || "");
  if (value.startsWith("/assets/")) return value;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  if (allowedRemotePhoto(value)) return value;
  return "/assets/cat-other-vivid.jpg";
}

export function normalizePhotos(photos) {
  if (photos == null || photos === "") return { ok: true, photos: [] };
  if (!Array.isArray(photos)) return { ok: false, code: "photo", message: "Фото нужно передать списком." };
  if (photos.length > PHOTO_LIMIT) return { ok: false, code: "photo_limit", message: "Можно загрузить от 1 до 5 фото." };
  const out = [];
  for (const item of photos) {
    const value = String(item || "");
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(value)) {
      return { ok: false, code: "photo", message: "Нужна реальная фотография товара." };
    }
    if (value.length > PHOTO_MAX_CHARS) return { ok: false, code: "too_large", message: "Фото слишком большое для быстрой загрузки." };
    out.push(value);
  }
  return { ok: true, photos: out };
}

export function securityHeaders({ frameAncestors = "https://max.ru https://*.max.ru https://web.max.ru" } = {}) {
  return {
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-dns-prefetch-control": "off",
    "content-security-policy": `default-src 'self'; img-src 'self' data: https://cdn.poehali.dev https://skypka24.com; media-src 'self'; script-src 'self' https://st.max.ru; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors ${frameAncestors}`,
  };
}
