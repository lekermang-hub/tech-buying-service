import path from "node:path";
import { standBalance, listReceipts } from "./brain/cost.mjs";
import { inventory } from "./devices/bridge.mjs";
import { confirmStudio, prepareStudio } from "./studio/pipeline.mjs";
import { addEvent, finishTrace, startTrace } from "./knowledge/traces.mjs";
import { VoicePipeline } from "./voice/pipeline.mjs";
import { cueCatalog, renderCue } from "./voice/sounds.mjs";
import { synthesizeStandSpeech } from "./voice/local-tts.mjs";
import { synthesizeDeepVoice } from "./voice/polza-tts.mjs";
import { transcribeSpeech } from "./voice/polza-stt.mjs";
import { streamChat } from "./brain/polza-chat.mjs";
import { loadPolzaKey } from "./polza/key.mjs";
import { assertDailyBudget, recordSpend } from "./polza/spend.mjs";
import { CORE } from "./config.mjs";

export function runtimeFiles(dataDir) {
  return {
    dataDir,
    billingFile: path.join(dataDir, "billing.json"),
    receiptsFile: path.join(dataDir, "receipts.json"),
    devicesFile: path.join(dataDir, "devices.json"),
    tracesFile: path.join(dataDir, "traces.json"),
    spendFile: path.join(dataDir, "polza-spend.json"),
    resultsDir: path.join(dataDir, "results"),
    jobsFile: path.join(dataDir, "jobs.json"),
    jobs: new Map(),
    pipeline: new VoicePipeline(),
  };
}

export async function health(files) {
  return {
    ok: true,
    core: CORE.name,
    published: false,
    voiceId: CORE.voiceId,
    paidLimitRub: CORE.paidLimitRub,
    mainDailyLimitRub: CORE.mainDailyLimitRub,
    staffDailyLimitRub: CORE.staffDailyLimitRub,
    host: CORE.host,
    polzaKeyPresent: Boolean(await loadPolzaKey()),
    devices: await inventory(),
    balance: await standBalance(files),
  };
}

export async function handleTurn(files, body) {
  const trace = startTrace("voice.turn", { text: body.text });
  const speak = body.speak === true;
  const apiKey = await loadPolzaKey();
  const budget = apiKey ? await assertDailyBudget(files.spendFile, 1) : { ok: false, code: "missing_key" };
  const usePolza = Boolean(apiKey && budget.ok);
  const result = await files.pipeline.turn({
    text: body.text,
    speechEnd: body.speechEnd ?? Date.now(),
    speak,
    chat: usePolza
      ? async (turns, opts = {}) => {
          const messages = [
            {
              role: "system",
              content:
                "Ты АТОМ, один помощник. Отвечай коротко по-русски. Голос Deep_Voice_Man. Не выдумывай оплату и не обещай публикацию.",
            },
            ...turns.map((turn) => ({ role: turn.role === "assistant" ? "assistant" : "user", content: turn.text })),
          ];
          const primary = await streamChat(messages, { apiKey, model: opts.model, onDelta: opts.onDelta });
          if (primary.ok || !opts.fallbackModel || opts.fallbackModel === opts.model) return primary;
          return streamChat(messages, { apiKey, model: opts.fallbackModel, onDelta: opts.onDelta });
        }
      : undefined,
    synthesize: speak
      ? async (text) => {
          if (usePolza) {
            const speech = await synthesizeDeepVoice(text, { apiKey, stream: true });
            if (speech.ok) {
              await recordSpend(files.spendFile, {
                kind: "tts",
                spentRub: speech.spentRub,
                model: speech.model,
                detail: "Deep_Voice_Man",
              });
            }
            return speech;
          }
          return synthesizeStandSpeech(text);
        }
      : undefined,
  });
  if (result.extra?.chat?.spentRub) {
    await recordSpend(files.spendFile, {
      kind: "chat",
      spentRub: result.extra.chat.spentRub,
      model: result.extra.chat.model,
    });
  }
  if (result.speech?.audio) {
    result.speech = {
      ...result.speech,
      audioBase64: Buffer.from(result.speech.audio).toString("base64"),
      audio: undefined,
    };
  }
  addEvent(trace, "understood", { intent: result.understood?.intent });
  if (result.extra?.studio) {
    result.studio = await prepareStudio(files, body.text, body.product);
  }
  await finishTrace(files.tracesFile, trace, result.ok ? "ok" : "error");
  return result;
}

export async function handleConfirm(files, body) {
  return confirmStudio(files, body);
}

export function handleStop(files) {
  return files.pipeline.stop();
}

export function handleBargeIn(files) {
  return files.pipeline.bargeIn();
}

export function soundPayload(name, volume, muted) {
  if (muted) return { ok: true, muted: true, name };
  const wav = renderCue(name, volume);
  return { ok: true, muted: false, name, wav, cues: cueCatalog() };
}

export async function handleListen(files, { audioBase64, mime, filename }) {
  const apiKey = await loadPolzaKey();
  if (!apiKey) return { ok: false, code: "missing_key" };
  const budget = await assertDailyBudget(files.spendFile, 0.2);
  if (!budget.ok) return budget;
  const audio = Buffer.from(String(audioBase64 || ""), "base64");
  const stt = await transcribeSpeech(audio, { apiKey, mime, filename });
  if (stt.ok) {
    await recordSpend(files.spendFile, { kind: "stt", spentRub: stt.spentRub, model: stt.engine });
  }
  return stt;
}

export { listReceipts };
