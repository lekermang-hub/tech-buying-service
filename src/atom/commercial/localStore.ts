const SETTINGS_KEY = "atom.settings.v12";
const REFERRAL_KEY = "atom.referral.v12";
const OWNER_KEY = "atom.owner.v12";

export type AtomLocalSettings = {
  reducedMotion: boolean;
  fiberDensity: number;
  neuronDensity: number;
  glow: number;
};

export type AtomReferralState = {
  code: string;
  createdAt: number;
  visits: number;
};

export type AtomOwnerDraft = {
  markupNote: string;
  promoDraft: string;
  knowledgeNote: string;
};

const defaultSettings: AtomLocalSettings = {
  reducedMotion: false,
  fiberDensity: 1,
  neuronDensity: 1,
  glow: 1,
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadAtomSettings() {
  return read(SETTINGS_KEY, defaultSettings);
}

export function saveAtomSettings(next: AtomLocalSettings) {
  write(SETTINGS_KEY, next);
}

export function loadReferral(): AtomReferralState {
  const existing = read<AtomReferralState | null>(REFERRAL_KEY, null);
  if (existing?.code) return existing;
  const code = `ATOM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const created = { code, createdAt: Date.now(), visits: 0 };
  write(REFERRAL_KEY, created);
  return created;
}

export function loadOwnerDraft(): AtomOwnerDraft {
  return read(OWNER_KEY, { markupNote: "", promoDraft: "", knowledgeNote: "" });
}

export function saveOwnerDraft(next: AtomOwnerDraft) {
  write(OWNER_KEY, next);
}

export function memorySummary() {
  const keys = Object.keys(localStorage).filter((key) => key.startsWith("atom.memory.v3."));
  return {
    accounts: keys.length,
    keys,
  };
}

export function costSummary() {
  try {
    const raw = localStorage.getItem("atom.cost.v11");
    if (!raw) return { present: false as const };
    const data = JSON.parse(raw) as { entries?: unknown[]; duplicatesPrevented?: number; blocked?: number };
    return {
      present: true as const,
      requests: Array.isArray(data.entries) ? data.entries.length : 0,
      duplicatesPrevented: Number(data.duplicatesPrevented) || 0,
      blocked: Number(data.blocked) || 0,
    };
  } catch {
    return { present: false as const };
  }
}
