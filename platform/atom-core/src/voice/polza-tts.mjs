import { CORE } from "../config.mjs";
import { redactSecret } from "../polza/key.mjs";

const BASE = "https://polza.ai/api/v1";

export async function synthesizeDeepVoice(text, { apiKey, signal, stream = true, onFirstChunk } = {}) {
  const phrase = String(text ?? "").trim();
  if (!phrase) return { ok: false, code: "empty" };
  if (!apiKey) return { ok: false, code: "missing_key" };

  const started = Date.now();
  const response = await fetch(`${BASE}/audio/speech`, {
    method: "POST",
    signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CORE.ttsModel,
      input: phrase.slice(0, 5000),
      voice: CORE.voiceId,
      response_format: "mp3",
      ...(stream ? { stream_format: "audio" } : {}),
    }),
  });

  const contentType = response.headers.get("content-type") || "";
  if (!response.ok) {
    const detail = redactSecret(await response.text(), apiKey).slice(0, 300);
    return { ok: false, code: "tts_failed", status: response.status, detail };
  }

  if (contentType.includes("application/json")) {
    const parsed = await response.json();
    if (!parsed?.audio) return { ok: false, code: "tts_empty", detail: "Polza не вернула аудио." };
    const audio = Buffer.from(parsed.audio, "base64");
    const firstChunkMs = Date.now() - started;
    onFirstChunk?.(audio, firstChunkMs);
    return {
      ok: true,
      engine: "polza-minimax",
      voiceId: CORE.voiceId,
      model: parsed.model || CORE.ttsModel,
      productionVoiceUsed: true,
      streamed: false,
      contentType: parsed.contentType || "audio/mpeg",
      audio,
      bytes: audio.length,
      firstChunkMs,
      totalMs: Date.now() - started,
      duration: parsed.duration ?? null,
      spentRub: Number(parsed?.usage?.cost_rub ?? parsed?.usage?.cost ?? 0),
    };
  }

  const reader = response.body.getReader();
  const chunks = [];
  let firstChunkMs = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = Buffer.from(value);
    if (firstChunkMs == null) {
      firstChunkMs = Date.now() - started;
      onFirstChunk?.(chunk, firstChunkMs);
    }
    chunks.push(chunk);
  }
  const audio = Buffer.concat(chunks);
  const chars = phrase.length;
  const spentRub = Math.round(((chars / 1_000_000) * 7693.76) * 10000) / 10000;
  return {
    ok: audio.length > 100,
    engine: "polza-minimax",
    voiceId: CORE.voiceId,
    model: CORE.ttsModel,
    productionVoiceUsed: true,
    streamed: true,
    contentType: contentType || "audio/mpeg",
    audio,
    bytes: audio.length,
    firstChunkMs,
    totalMs: Date.now() - started,
    spentRub,
  };
}
