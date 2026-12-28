export const ATOM_BRAIN_PROFILES = [
  "IDLE",
  "GREETING",
  "LISTENING",
  "USER_SPEAKING",
  "SPEAKING",
  "THINKING",
  "DEEP_ANALYSIS",
  "FOCUSED",
  "CURIOUS",
  "SUPPORTIVE",
  "EMPATHETIC",
  "CALM",
  "JOYFUL",
  "HUMOROUS",
  "INSPIRATIONAL",
  "MOTIVATIONAL",
  "SERIOUS",
  "CREATIVE",
  "BUSINESS",
  "FINANCIAL",
  "CODING",
  "RESEARCH",
  "LEARNING",
  "MEMORY_RECALL",
  "IMAGE_GENERATION",
  "VIDEO_GENERATION",
  "MUSIC_GENERATION",
  "DOCUMENT_CREATION",
  "VISION",
  "AGENT_WORKING",
  "WORKING",
  "SUCCESS",
  "CELEBRATION",
  "ERROR",
  "SLEEP",
  "CINEMATIC_POWER",
] as const;

export type AtomBrainProfileId = (typeof ATOM_BRAIN_PROFILES)[number];

export type AtomBrainMotion = {
  spin: number;
  breath: number;
  fiber: number;
  pulse: number;
  core: number;
  orbit: number;
  inward: number;
  outward: number;
  structured: number;
  restore: number;
  weave: number;
  successWave: number;
  errorSoft: number;
  deform: number;
  glow: number;
  camera: number;
};

export type AtomBrainProfile = {
  id: AtomBrainProfileId;
  colors: [string, string, string, string];
  motion: AtomBrainMotion;
};

const BASE: AtomBrainMotion = {
  spin: 0.12,
  breath: 0.34,
  fiber: 0.28,
  pulse: 0.32,
  core: 0.36,
  orbit: 0.22,
  inward: 0,
  outward: 0,
  structured: 0,
  restore: 0,
  weave: 0.2,
  successWave: 0,
  errorSoft: 0,
  deform: 0.012,
  glow: 0.42,
  camera: 0.08,
};

function motion( partial: Partial<AtomBrainMotion>): AtomBrainMotion {
  return { ...BASE, ...partial };
}

export const ATOM_BRAIN_LOOKS: Record<AtomBrainProfileId, AtomBrainProfile> = {
  IDLE: { id: "IDLE", colors: ["#DCEEFF", "#00D9FF", "#7547FF", "#287CFF"], motion: motion({ breath: 0.46, pulse: 0.28, spin: 0.1 }) },
  GREETING: { id: "GREETING", colors: ["#F5FAFF", "#00D9FF", "#FFD66B", "#287CFF"], motion: motion({ outward: 0.35, pulse: 0.55, glow: 0.58, spin: 0.16 }) },
  LISTENING: { id: "LISTENING", colors: ["#00D9FF", "#287CFF", "#DCEEFF", "#00F5D4"], motion: motion({ inward: 0.2, orbit: 0.4, pulse: 0.4 }) },
  USER_SPEAKING: { id: "USER_SPEAKING", colors: ["#287CFF", "#00D9FF", "#DCEEFF", "#00F5D4"], motion: motion({ inward: 0.85, pulse: 0.62, fiber: 0.5 }) },
  SPEAKING: { id: "SPEAKING", colors: ["#FF7838", "#FFD66B", "#00D9FF", "#FFB347"], motion: motion({ outward: 0.55, pulse: 0.78, fiber: 0.7, core: 0.62 }) },
  THINKING: { id: "THINKING", colors: ["#7547FF", "#287CFF", "#B58CFF", "#00D9FF"], motion: motion({ fiber: 0.74, pulse: 0.66, core: 0.5, structured: 0.25 }) },
  DEEP_ANALYSIS: { id: "DEEP_ANALYSIS", colors: ["#7547FF", "#287CFF", "#00D9FF", "#B58CFF"], motion: motion({ fiber: 0.92, pulse: 0.84, core: 0.88, structured: 0.4, glow: 0.7 }) },
  FOCUSED: { id: "FOCUSED", colors: ["#DCEEFF", "#287CFF", "#7547FF", "#00D9FF"], motion: motion({ spin: 0.06, deform: 0.006, structured: 0.55, glow: 0.38 }) },
  CURIOUS: { id: "CURIOUS", colors: ["#00D9FF", "#B58CFF", "#FFD66B", "#287CFF"], motion: motion({ orbit: 0.62, pulse: 0.5, spin: 0.2 }) },
  SUPPORTIVE: { id: "SUPPORTIVE", colors: ["#00F5D4", "#B58CFF", "#00D9FF", "#DCEEFF"], motion: motion({ breath: 0.28, pulse: 0.22, fiber: 0.24, deform: 0.006, glow: 0.4 }) },
  EMPATHETIC: { id: "EMPATHETIC", colors: ["#00F5D4", "#B58CFF", "#FF69BC", "#DCEEFF"], motion: motion({ breath: 0.26, pulse: 0.2, weave: 0.45, glow: 0.46 }) },
  CALM: { id: "CALM", colors: ["#DCEEFF", "#00F5D4", "#00D9FF", "#B58CFF"], motion: motion({ spin: 0.05, breath: 0.22, pulse: 0.16, orbit: 0.12 }) },
  JOYFUL: { id: "JOYFUL", colors: ["#FFD66B", "#00F5D4", "#FF69BC", "#00D9FF"], motion: motion({ pulse: 0.7, orbit: 0.55, glow: 0.66, spin: 0.22 }) },
  HUMOROUS: { id: "HUMOROUS", colors: ["#FFB347", "#00D9FF", "#E83DFF", "#FFD66B"], motion: motion({ pulse: 0.64, weave: 0.7, orbit: 0.48 }) },
  INSPIRATIONAL: { id: "INSPIRATIONAL", colors: ["#FFD66B", "#B58CFF", "#00D9FF", "#F5FAFF"], motion: motion({ outward: 0.4, core: 0.7, glow: 0.68 }) },
  MOTIVATIONAL: { id: "MOTIVATIONAL", colors: ["#FF7838", "#FFD66B", "#287CFF", "#00F5D4"], motion: motion({ pulse: 0.8, fiber: 0.72, outward: 0.3 }) },
  SERIOUS: { id: "SERIOUS", colors: ["#DCEEFF", "#287CFF", "#7547FF", "#F5FAFF"], motion: motion({ spin: 0.07, pulse: 0.24, glow: 0.3, deform: 0.005 }) },
  CREATIVE: { id: "CREATIVE", colors: ["#E83DFF", "#00F5D4", "#FFB347", "#B58CFF"], motion: motion({ weave: 0.95, fiber: 0.8, pulse: 0.58, orbit: 0.5 }) },
  BUSINESS: { id: "BUSINESS", colors: ["#FFD66B", "#287CFF", "#00D994", "#DCEEFF"], motion: motion({ structured: 0.7, fiber: 0.6, pulse: 0.46 }) },
  FINANCIAL: { id: "FINANCIAL", colors: ["#FFD66B", "#00D994", "#287CFF", "#FFB347"], motion: motion({ structured: 0.82, pulse: 0.4, core: 0.48 }) },
  CODING: { id: "CODING", colors: ["#00D9FF", "#00D994", "#7547FF", "#DCEEFF"], motion: motion({ structured: 1, pulse: 0.7, fiber: 0.66 }) },
  RESEARCH: { id: "RESEARCH", colors: ["#B58CFF", "#00D9FF", "#DCEEFF", "#287CFF"], motion: motion({ fiber: 0.7, structured: 0.35, pulse: 0.5, core: 0.55 }) },
  LEARNING: { id: "LEARNING", colors: ["#00D9FF", "#FFD66B", "#00F5D4", "#B58CFF"], motion: motion({ restore: 0.45, pulse: 0.42, fiber: 0.5 }) },
  MEMORY_RECALL: { id: "MEMORY_RECALL", colors: ["#B58CFF", "#DCEEFF", "#FFD66B", "#00D9FF"], motion: motion({ restore: 1, pulse: 0.36, fiber: 0.44, glow: 0.5 }) },
  IMAGE_GENERATION: { id: "IMAGE_GENERATION", colors: ["#E83DFF", "#00D9FF", "#FF69BC", "#FFD66B"], motion: motion({ weave: 0.8, outward: 0.25, glow: 0.64 }) },
  VIDEO_GENERATION: { id: "VIDEO_GENERATION", colors: ["#287CFF", "#E83DFF", "#00D9FF", "#FF7838"], motion: motion({ pulse: 0.74, orbit: 0.58, fiber: 0.7 }) },
  MUSIC_GENERATION: { id: "MUSIC_GENERATION", colors: ["#B58CFF", "#00F5D4", "#FF69BC", "#FFD66B"], motion: motion({ weave: 0.88, pulse: 0.76, breath: 0.5 }) },
  DOCUMENT_CREATION: { id: "DOCUMENT_CREATION", colors: ["#DCEEFF", "#FFD66B", "#287CFF", "#00D994"], motion: motion({ structured: 0.64, pulse: 0.34 }) },
  VISION: { id: "VISION", colors: ["#00D9FF", "#F5FAFF", "#7547FF", "#00F5D4"], motion: motion({ inward: 0.4, orbit: 0.46, pulse: 0.52 }) },
  AGENT_WORKING: { id: "AGENT_WORKING", colors: ["#FFB347", "#287CFF", "#00D994", "#7547FF"], motion: motion({ structured: 0.76, orbit: 0.7, pulse: 0.6 }) },
  WORKING: { id: "WORKING", colors: ["#287CFF", "#FFD66B", "#00D9FF", "#7547FF"], motion: motion({ orbit: 0.66, fiber: 0.62, pulse: 0.54 }) },
  SUCCESS: { id: "SUCCESS", colors: ["#FFD66B", "#F5FAFF", "#00D994", "#00D9FF"], motion: motion({ successWave: 1, glow: 0.72, outward: 0.45 }) },
  CELEBRATION: { id: "CELEBRATION", colors: ["#FFD66B", "#FF69BC", "#00F5D4", "#F5FAFF"], motion: motion({ successWave: 0.8, orbit: 0.8, pulse: 0.86, glow: 0.8 }) },
  ERROR: { id: "ERROR", colors: ["#FF7838", "#DCEEFF", "#FF69BC", "#FFB347"], motion: motion({ errorSoft: 1, pulse: 0.18, glow: 0.34, spin: 0.06 }) },
  SLEEP: { id: "SLEEP", colors: ["#DCEEFF", "#7547FF", "#287CFF", "#B58CFF"], motion: motion({ spin: 0.03, breath: 0.18, pulse: 0.08, glow: 0.18, orbit: 0.06 }) },
  CINEMATIC_POWER: { id: "CINEMATIC_POWER", colors: ["#00D9FF", "#00F5D4", "#7547FF", "#FFD66B"], motion: motion({ spin: 0.16, fiber: 0.9, pulse: 0.8, core: 0.92, orbit: 0.74, glow: 0.78, camera: 0.22, weave: 0.7 }) },
};

export function brainProfile(id: AtomBrainProfileId): AtomBrainProfile {
  return ATOM_BRAIN_LOOKS[id];
}

export function profileFromRuntime(
  state: string,
  emotion: string,
): AtomBrainProfileId {
  if (state === "ERROR") return "ERROR";
  if (state === "SLEEP" || state === "DISCONNECTED") return "SLEEP";
  if (state === "SUCCESS") return emotion === "CELEBRATION" ? "CELEBRATION" : "SUCCESS";
  if (emotion === "CELEBRATION") return "CELEBRATION";
  if (emotion === "SUPPORTIVE") return "SUPPORTIVE";
  if (emotion === "EMPATHETIC") return "EMPATHETIC";
  if (emotion === "CALM") return "CALM";
  if (emotion === "JOYFUL") return "JOYFUL";
  if (emotion === "FOCUSED") return "FOCUSED";
  if (emotion === "CURIOUS") return "CURIOUS";
  if (emotion === "SERIOUS") return "SERIOUS";
  if (state === "CONNECTING") return "GREETING";
  if (state === "LISTENING") return "LISTENING";
  if (state === "USER_SPEAKING") return "USER_SPEAKING";
  if (state === "SPEAKING") return "SPEAKING";
  if (state === "THINKING" || state === "PROCESSING") return "THINKING";
  if (state === "WORKING") return "WORKING";
  if (state === "INTERRUPTED") return "LISTENING";
  return "IDLE";
}

export function mixMotion(a: AtomBrainMotion, b: AtomBrainMotion, t: number): AtomBrainMotion {
  const k = Math.max(0, Math.min(1, t));
  const out = { ...a };
  (Object.keys(a) as (keyof AtomBrainMotion)[]).forEach((key) => {
    out[key] = a[key] + (b[key] - a[key]) * k;
  });
  return out;
}
