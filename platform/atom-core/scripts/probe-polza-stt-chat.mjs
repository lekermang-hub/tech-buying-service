import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");
const { loadPolzaKey } = await import("../src/polza/key.mjs");
const key = await loadPolzaKey();
const BASE = "https://polza.ai/api/v1";

function redact(text) {
  return String(text ?? "").split(key).join("[redacted]");
}

const audioPath = path.join(outDir, "deep-voice-stream.mp3");
const audio = await fs.readFile(audioPath);
const form = new FormData();
form.set("model", "openai/whisper-large-v3-turbo");
form.set("language", "ru");
form.set("file", new Blob([audio], { type: "audio/mpeg" }), "speech.mp3");

const sttStarted = Date.now();
const sttRes = await fetch(`${BASE}/audio/transcriptions`, {
  method: "POST",
  headers: { Authorization: `Bearer ${key}` },
  body: form,
});
const sttRaw = await sttRes.text();
let sttJson = null;
try {
  sttJson = JSON.parse(sttRaw);
} catch {
  sttJson = null;
}

const chatStarted = Date.now();
const chatRes = await fetch(`${BASE}/chat/completions`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "deepseek/deepseek-v4.1-flash-1214",
    stream: true,
    max_tokens: 40,
    messages: [
      { role: "system", content: "Отвечай одним коротким предложением по-русски." },
      { role: "user", content: "Скажи, что ты готов помочь с карточкой товара." },
    ],
  }),
});
const reader = chatRes.body.getReader();
const decoder = new TextDecoder();
let raw = "";
let firstTokenMs = null;
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  raw += decoder.decode(value, { stream: true });
  if (firstTokenMs == null && raw.length > 0) firstTokenMs = Date.now() - chatStarted;
}
await fs.writeFile(path.join(outDir, "chat-sse.txt"), redact(raw).slice(0, 6000), "utf8");

let text = "";
for (const line of raw.split(/\r?\n/)) {
  if (!line.startsWith("data:")) continue;
  const payload = line.slice(5).trim();
  if (!payload || payload === "[DONE]") continue;
  try {
    const parsed = JSON.parse(payload);
    const delta = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? parsed.delta ?? "";
    if (typeof delta === "string") text += delta;
  } catch {
    /* ignore partial */
  }
}

const report = {
  measuredAt: new Date().toISOString(),
  stt: {
    ok: sttRes.ok && Boolean(sttJson?.text),
    status: sttRes.status,
    totalMs: Date.now() - sttStarted,
    text: sttJson?.text ?? null,
    usage: sttJson?.usage ?? null,
    preview: sttJson ? null : redact(sttRaw.slice(0, 300)),
    keys: sttJson ? Object.keys(sttJson) : [],
  },
  chatStream: {
    ok: chatRes.ok && text.trim().length > 0,
    status: chatRes.status,
    contentType: chatRes.headers.get("content-type"),
    firstTokenMs,
    totalMs: Date.now() - chatStarted,
    text: text.trim().slice(0, 240),
    rawPreview: redact(raw.slice(0, 400)),
  },
};
await fs.writeFile(path.join(outDir, "probe-stt-chat.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
if (!report.stt.ok) process.exit(1);
