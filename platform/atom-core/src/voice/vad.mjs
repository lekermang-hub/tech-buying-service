import { rms } from "./wav.mjs";

export function detectSpeechEnd(samples, sampleRate, { silenceMs = 480, minSpeechMs = 180 } = {}) {
  const frame = Math.max(1, Math.round(sampleRate * 0.02));
  let speechMs = 0;
  let silence = 0;
  let heard = false;
  for (let i = 0; i + frame <= samples.length; i += frame) {
    const energy = rms(samples.subarray(i, i + frame));
    const speaking = energy > 0.02;
    if (speaking) {
      heard = true;
      speechMs += 20;
      silence = 0;
    } else if (heard) {
      silence += 20;
      if (speechMs >= minSpeechMs && silence >= silenceMs) {
        return { ended: true, atMs: Math.round(((i + frame) / sampleRate) * 1000), speechMs };
      }
    }
  }
  return { ended: heard, atMs: Math.round((samples.length / sampleRate) * 1000), speechMs };
}
