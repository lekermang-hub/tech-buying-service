import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const TELEGRAM_PORT = Number(process.env.ATOM_TELEGRAM_PORT || 8790);
export const TEST_MODE = process.env.ATOM_TELEGRAM_PAID !== "1";
export const PAYMENTS_ENABLED = false;
export const STARS_CURRENCY = "XTR";
export const INITDATA_MAX_AGE_SEC = 60 * 60;
export const LINK_CODE_TTL_MS = 10 * 60 * 1000;
export const VOICE_ID = "Deep_Voice_Man";
export const BOT_USERNAME = "AIStudio360Ultimate_bot";
export const SITE_STATUS = {
  domain: "atoq.ru",
  published: false,
  https: false,
  note: "Домен на парковке. HTTPS нет. Продолжение на сайте станет доступно после публикации atoq.ru.",
};

const secretsFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "../data/secrets.local.json");

export function envFlag(name) {
  return process.env[name] === "1";
}

export function botToken() {
  return process.env.ATOM_TELEGRAM_BOT_TOKEN || readLocalSecret("botToken");
}

export function webhookSecret() {
  return process.env.ATOM_TELEGRAM_WEBHOOK_SECRET || readLocalSecret("webhookSecret");
}

export function publicConfig() {
  return {
    testMode: TEST_MODE,
    paymentsEnabled: PAYMENTS_ENABLED,
    starsCurrency: STARS_CURRENCY,
    voiceId: VOICE_ID,
    botUsername: BOT_USERNAME,
    botConfigured: Boolean(botToken()),
    webhookSecretConfigured: Boolean(webhookSecret()),
    published: false,
    shopUntouched: true,
    poehaliUntouched: true,
    site: SITE_STATUS,
  };
}

function readLocalSecret(key) {
  try {
    const parsed = JSON.parse(fs.readFileSync(secretsFile, "utf8"));
    return typeof parsed[key] === "string" ? parsed[key] : "";
  } catch {
    return "";
  }
}
