import fs from "node:fs/promises";

export async function loadPolzaKey() {
  const direct = String(process.env.POLZA_AI_API_KEY || process.env.POLZA_API_KEY || "").trim();
  if (direct) return direct;
  const file = String(process.env.POLZA_KEY_FILE || "").trim();
  if (!file) return "";
  try {
    return (await fs.readFile(file, "utf8")).trim();
  } catch {
    return "";
  }
}

export function redactSecret(text, key) {
  const value = String(text ?? "");
  if (!key) return value;
  return value.split(key).join("[redacted]");
}
