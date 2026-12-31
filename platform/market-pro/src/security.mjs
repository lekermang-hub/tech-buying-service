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

export function safePhotoSrc(src) {
  const value = String(src || "");
  if (value.startsWith("/assets/")) return value;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  return "/assets/cat-phones.jpg";
}

export function securityHeaders({ frameAncestors = "https://max.ru https://*.max.ru https://web.max.ru" } = {}) {
  return {
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-dns-prefetch-control": "off",
    "content-security-policy": `default-src 'self'; img-src 'self' data:; script-src 'self' https://st.max.ru; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors ${frameAncestors}`,
  };
}
