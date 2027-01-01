import crypto from "node:crypto";
import { safeEqual } from "./security.mjs";

function hmac(key, data) {
  return crypto.createHmac("sha256", key).update(data).digest();
}

export function extractInitData(raw) {
  const text = String(raw || "").trim();
  if (!text) return "";
  if (!text.includes("WebAppData=")) return text.startsWith("#") ? text.slice(1) : text;
  const fragment = text.includes("#") ? text.slice(text.indexOf("#") + 1) : text;
  for (const part of fragment.split("&")) {
    if (part.startsWith("WebAppData=")) return decodeURIComponent(part.slice("WebAppData=".length));
  }
  return text;
}

export function validateMaxInitData(initData, botToken, { now = Date.now(), maxAgeSec = 3600 } = {}) {
  const raw = extractInitData(initData);
  if (!raw || !botToken) return { ok: false, code: "missing_init_data" };
  const pairs = raw.split("&").filter(Boolean);
  const keys = new Set();
  const map = {};
  for (const pair of pairs) {
    const eq = pair.indexOf("=");
    if (eq < 0) return { ok: false, code: "bad_pair" };
    const key = pair.slice(0, eq);
    let value = pair.slice(eq + 1);
    try {
      value = decodeURIComponent(value);
    } catch {
      return { ok: false, code: "bad_encoding" };
    }
    if (keys.has(key)) return { ok: false, code: "duplicate_key" };
    keys.add(key);
    map[key] = value;
  }
  const hash = map.hash;
  if (!hash) return { ok: false, code: "missing_hash" };
  const launch = Object.keys(map)
    .filter((key) => key !== "hash")
    .sort()
    .map((key) => `${key}=${map[key]}`)
    .join("\n");
  const secret = hmac("WebAppData", botToken);
  const expected = hmac(secret, launch).toString("hex");
  if (!safeEqual(expected, hash.toLowerCase()) && !safeEqual(expected, hash)) return { ok: false, code: "bad_hash" };
  const authDate = Number(map.auth_date || 0);
  if (!authDate || now / 1000 - authDate > maxAgeSec) return { ok: false, code: "expired" };
  let user = null;
  try {
    user = map.user ? JSON.parse(map.user) : null;
  } catch {
    return { ok: false, code: "bad_user" };
  }
  if (!user?.id) return { ok: false, code: "missing_user" };
  return { ok: true, user, startParam: map.start_param || "", chat: map.chat ? JSON.parse(map.chat) : null };
}

export function verifyMaxContact({ phone, authDate, hash, userId }, botToken, { now = Date.now(), maxAgeSec = 86400 } = {}) {
  const cleanPhone = String(phone || "").replace(/^\+/, "").trim();
  const cleanDate = String(authDate || "").trim();
  const cleanUser = String(userId || "").trim();
  const got = String(hash || "").trim().toLowerCase();
  if (!botToken || !cleanPhone || !cleanDate || !cleanUser || !got) return { ok: false, code: "missing_contact" };
  if (!/^\d{10,15}$/.test(cleanPhone)) return { ok: false, code: "bad_phone" };
  const authUnix = Number(cleanDate);
  if (!authUnix || now / 1000 - authUnix > maxAgeSec || authUnix - now / 1000 > 300) return { ok: false, code: "expired_contact" };
  const launch = [`authDate=${cleanDate}`, `phone=${cleanPhone}`, `userId=${cleanUser}`].join("\n");
  const expected = hmac(botToken, launch).toString("hex");
  if (!safeEqual(expected, got)) return { ok: false, code: "bad_hash" };
  return { ok: true, phone: cleanPhone, userId: cleanUser };
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    city: user.city,
    tariff: user.tariff,
    trialUntil: user.trialUntil,
    shopId: user.shopId,
    referralCode: user.referralCode,
    bonusRub: user.bonusRub,
    status: user.status,
    accountType: user.accountType || (user.role === "private" || user.role === "customer" ? "seller" : "pro"),
    categories: user.categories || [],
    cities: user.cities || [],
    tariffUntil: user.tariffUntil,
    maxLinked: Boolean(user.maxUserId),
    platformRole: user.platformRole || "",
  };
}
