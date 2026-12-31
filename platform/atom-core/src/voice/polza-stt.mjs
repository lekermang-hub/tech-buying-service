import { CORE } from "../config.mjs";
import { redactSecret } from "../polza/key.mjs";

const BASE = "https://polza.ai/api/v1";

export async function transcribeSpeech(audio, { apiKey, mime = "audio/mpeg", filename = "speech.mp3", signal, model = CORE.sttModel } = {}) {
  if (!apiKey) return { ok: false, code: "missing_key" };
  if (!audio || !audio.length) return { ok: false, code: "empty_audio" };
  const primary = await transcribeOnce(audio, { apiKey, mime, filename, signal, model });
  if (primary.ok) return primary;
  if (model !== CORE.sttFallbackModel) {
    const fallback = await transcribeOnce(audio, { apiKey, mime, filename, signal, model: CORE.sttFallbackModel });
    if (fallback.ok) return { ...fallback, fallbackFrom: model, primaryError: primary.code };
  }
  return primary;
}

async function transcribeOnce(audio, { apiKey, mime, filename, signal, model }) {
  const form = new FormData();
  form.set("model", model);
  form.set("language", "ru");
  form.set("file", new Blob([audio], { type: mime }), filename);
  const started = Date.now();
  const response = await fetch(`${BASE}/audio/transcriptions`, {
    method: "POST",
    signal,
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  const raw = await response.text();
  if (!response.ok) {
    return { ok: false, code: "stt_failed", status: response.status, engine: model, detail: redactSecret(raw, apiKey).slice(0, 300) };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, code: "stt_bad_json", engine: model };
  }
  const text = String(parsed.text ?? "").trim();
  return {
    ok: text.length > 0,
    engine: model,
    text,
    totalMs: Date.now() - started,
    spentRub: Number(parsed?.usage?.cost_rub ?? parsed?.usage?.cost ?? 0),
    streamed: false,
    note: "Polza отдаёт распознавание целой фразы. Поток на стенде: локальный конец речи, затем один вызов STT.",
  };
}
