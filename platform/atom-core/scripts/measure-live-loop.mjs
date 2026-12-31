import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolzaKey } from "../src/polza/key.mjs";
import { synthesizeDeepVoice } from "../src/voice/polza-tts.mjs";
import { transcribeSpeech } from "../src/voice/polza-stt.mjs";
import { streamChat } from "../src/brain/polza-chat.mjs";
import { CORE } from "../src/config.mjs";

const apiKey = await loadPolzaKey();
if (!apiKey) {
  console.log(JSON.stringify({ ok: false, code: "missing_key" }));
  process.exit(1);
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");
await fs.mkdir(outDir, { recursive: true });

const spoken = await synthesizeDeepVoice("АТОМ готов помочь с карточкой товара.", { apiKey, stream: true });
if (!spoken.ok) {
  console.log(JSON.stringify({ ok: false, spoken }, null, 2));
  process.exit(1);
}
await fs.writeFile(path.join(outDir, "loop-user.mp3"), spoken.audio);

const speechEnd = Date.now();
const stt = await transcribeSpeech(spoken.audio, { apiKey, mime: "audio/mpeg", filename: "user.mp3" });
const chat = await streamChat(
  [
    { role: "system", content: "Ты АТОМ. Ответь одним коротким предложением." },
    { role: "user", content: stt.text || "АТОМ готов помочь с карточкой товара." },
  ],
  { apiKey, maxTokens: 80 },
);
const firstPhrase = (chat.text || "Готов помочь.").split(/(?<=[.!?])\s/)[0];
const answerVoice = await synthesizeDeepVoice(firstPhrase, { apiKey, stream: true });
const firstContentSoundMs = Date.now() - speechEnd;

const report = {
  measuredAt: new Date().toISOString(),
  goalMs: CORE.firstSoundGoalMs,
  voiceId: CORE.voiceId,
  productionVoiceUsed: Boolean(answerVoice.productionVoiceUsed),
  sttModel: CORE.sttModel,
  chatModel: CORE.chatModel,
  ttsModel: CORE.ttsModel,
  userSynthMs: spoken.totalMs,
  sttMs: stt.totalMs,
  transcript: stt.text,
  chatFirstTokenMs: chat.firstTokenMs,
  chatTotalMs: chat.totalMs,
  chatText: chat.text,
  ttsFirstChunkMs: answerVoice.firstChunkMs,
  ttsTotalMs: answerVoice.totalMs,
  firstContentSoundMs,
  goalReached: firstContentSoundMs <= CORE.firstSoundGoalMs,
  waitingCueCounted: false,
  note: "Полная петля после готового пользовательского аудио: STT + первый токен/ответ + первый кусок Deep_Voice_Man. Это не живой микрофон atoq.ru.",
};
await fs.writeFile(path.join(outDir, "live-loop.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
if (answerVoice.audio) await fs.writeFile(path.join(outDir, "loop-answer.mp3"), answerVoice.audio);
console.log(JSON.stringify(report, null, 2));
