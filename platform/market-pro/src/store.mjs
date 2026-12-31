import fs from "node:fs/promises";
import path from "node:path";
import { nowIso } from "./ids.mjs";

export const DEFAULT_SETTINGS = {
  brand: "СКУПКА24 MARKET PRO",
  botUsername: "id402810962699_bot",
  botLink: "https://max.ru/id402810962699_bot",
  publicBaseUrl: "",
  trialDays: 7,
  buyoutSeconds: 300,
  refundDays: 3,
  referralBonusRub: 100,
  referralPaidForFreeMonth: 5,
  minMarginRub: 3000,
  buyoutBudgetRub: 150000,
  autoBuyEnabled: false,
  autoBuyLimitRub: 0,
  listingStaleDays: 7,
  freeListingLimit: 8,
  tariffs: {
    FREE: { code: "FREE", title: "FREE", priceRub: 0, listings: 8, bulk: false, ai: false, showcase: true },
    PRO: { code: "PRO", title: "PRO", priceRub: 500, listings: 200, bulk: true, ai: true, showcase: true },
    BUSINESS: { code: "BUSINESS", title: "BUSINESS", priceRub: 1490, listings: 2000, bulk: true, ai: true, showcase: true },
  },
  bank: {
    recipient: "ИНДИВИДУАЛЬНЫЙ ПРЕДПРИНИМАТЕЛЬ МАМЕДОВ АДИЛЬ МИРЗА ОГЛЫ",
    inn: "402810962699",
    account: "40802810422270001866",
    bankName: "КАЛУЖСКОЕ ОТДЕЛЕНИЕ N8608 ПАО СБЕРБАНК",
    bik: "042908612",
    corr: "30101810100000000612",
  },
  allowedLinkHosts: ["max.ru", "skypka24.com"],
  forbiddenWords: ["оружие", "наркотик", "украден", "поддельн", "обнал", "спайс"],
  ownerMaxUserIds: [],
};

export function emptyState() {
  return {
    version: 1,
    createdAt: nowIso(),
    settings: structuredClone(DEFAULT_SETTINGS),
    users: {},
    shops: {},
    listings: {},
    drafts: {},
    invoices: {},
    payments: {},
    deals: {},
    referrals: {},
    wants: {},
    moderation: [],
    audit: [],
    sessions: {},
    ownerQueue: [],
    aiCache: {},
    seq: { invoice: 1000, deal: 1000, listing: 1000 },
  };
}

export function runtimeFile(dataDir) {
  return path.join(dataDir, "market-state.json");
}

export async function loadState(dataDir) {
  await fs.mkdir(dataDir, { recursive: true });
  const file = runtimeFile(dataDir);
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw);
    return { ...emptyState(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) } };
  } catch (error) {
    if (error && error.code === "ENOENT") {
      const state = emptyState();
      await saveState(dataDir, state);
      return state;
    }
    throw error;
  }
}

export async function saveState(dataDir, state) {
  await fs.mkdir(dataDir, { recursive: true });
  const file = runtimeFile(dataDir);
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tmp, file);
}

export function audit(state, actorId, action, detail = {}) {
  state.audit.unshift({
    at: nowIso(),
    actorId: actorId || "system",
    action,
    detail,
  });
  state.audit = state.audit.slice(0, 2000);
}
