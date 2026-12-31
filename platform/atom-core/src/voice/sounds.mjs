import fs from "node:fs/promises";
import path from "node:path";
import { encodeWav } from "./wav.mjs";

const RATE = 22050;

const CUES = {
  listen: [{ f: 523.25, t: 0.09 }, { f: 659.25, t: 0.11 }],
  think: [{ f: 392.0, t: 0.08 }, { f: 349.23, t: 0.1 }],
  speak: [{ f: 440.0, t: 0.07 }],
  success: [{ f: 659.25, t: 0.08 }, { f: 783.99, t: 0.12 }],
  error: [{ f: 196.0, t: 0.16 }],
  interrupt: [{ f: 174.61, t: 0.07 }, { f: 146.83, t: 0.08 }],
  confirm: [{ f: 493.88, t: 0.07 }, { f: 587.33, t: 0.1 }],
  stop: [{ f: 329.63, t: 0.12 }],
};

export function renderCue(name, volume = 0.35) {
  const notes = CUES[name];
  if (!notes) throw Object.assign(new Error("unknown_cue"), { code: "unknown_cue" });
  const gain = Math.max(0, Math.min(1, Number(volume) || 0));
  const samples = [];
  for (const note of notes) {
    const count = Math.round(RATE * note.t);
    for (let i = 0; i < count; i++) {
      const env = envelope(i, count);
      const tone = Math.sin((2 * Math.PI * note.f * i) / RATE);
      const overtone = 0.18 * Math.sin((2 * Math.PI * note.f * 2 * i) / RATE);
      samples.push((tone + overtone) * env * gain);
    }
  }
  return encodeWav(Float32Array.from(samples), RATE);
}

export function cueCatalog() {
  return Object.keys(CUES);
}

export async function writeCueSet(dir, volume = 0.35) {
  await fs.mkdir(dir, { recursive: true });
  const files = {};
  for (const name of cueCatalog()) {
    const file = path.join(dir, `${name}.wav`);
    await fs.writeFile(file, renderCue(name, volume));
    files[name] = file;
  }
  return files;
}

function envelope(index, count) {
  const attack = Math.min(1, index / Math.max(1, count * 0.12));
  const release = Math.min(1, (count - index) / Math.max(1, count * 0.28));
  return Math.min(attack, release);
}
