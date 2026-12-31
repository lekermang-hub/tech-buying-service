const buckets = new Map();

export function allowRequest({ key, limit = 30, windowMs = 60_000, now = Date.now() }) {
  if (typeof key !== "string" || key.length === 0) return { ok: false, code: "bad_key" };
  const current = buckets.get(key) ?? { count: 0, resetAt: now + windowMs };
  if (now >= current.resetAt) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }
  current.count += 1;
  buckets.set(key, current);
  if (current.count > limit) return { ok: false, code: "rate_limited", retryAt: current.resetAt };
  return { ok: true, remaining: limit - current.count };
}

export function resetGuard() {
  buckets.clear();
}
