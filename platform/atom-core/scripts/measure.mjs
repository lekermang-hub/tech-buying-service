import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

import { synthesizeStandSpeech } from "../src/voice/local-tts.mjs";
import { renderCue } from "../src/voice/sounds.mjs";
import { firstAudibleOffsetMs } from "../src/voice/wav.mjs";
import { understand } from "../src/brain/router.mjs";
import { CORE } from "../src/config.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime");

const phrase = "АТОМ готов помочь с карточкой товара.";
const speechEnd = Date.now();
const understoodAt = Date.now();
const understood = understand(phrase);
const understandMs = Date.now() - understoodAt;

const cueStarted = Date.now();
const cue = renderCue("listen", 0.35);
const cueFirst = firstAudibleOffsetMs(cue);
const cueMs = Date.now() - cueStarted;

const tts = await synthesizeStandSpeech(phrase);
const firstContentSoundMs = tts.ok ? Date.now() - speechEnd : null;

const whisper = process.env.ATOM_DIAGNOSTIC_TINY === "1"
  ? await measureWhisper(tts)
  : {
      available: false,
      skipped: true,
      productionStt: CORE.sttModel,
      reason: "whisper tiny не используется как STT АТОМа. Боевая модель: openai/whisper-large-v3-turbo. Для диагностического tiny задайте ATOM_DIAGNOSTIC_TINY=1.",
    };

const report = {
  measuredAt: new Date().toISOString(),
  goalMs: CORE.firstSoundGoalMs,
  productionVoice: CORE.voiceId,
  productionTtsMeasured: false,
  productionReason: "Нет ключа MiniMax/Polza и нет согласованного платного лимита. Deep_Voice_Man не вызывался.",
  stand: {
    understandMs,
    model: understood.model,
    cueGenerationMs: cueMs,
    cueFirstAudibleOffsetMs: cueFirst,
    localTts: tts.ok
      ? {
          engine: tts.engine,
          voiceUsed: tts.voiceUsed,
          synthesisMs: tts.synthesisMs,
          firstAudibleOffsetMs: tts.firstAudibleOffsetMs,
          firstContentSoundMs,
          note: tts.note,
        }
      : tts,
    whisper,
  },
  localLoopMs:
    tts.ok && whisper.ok ? whisper.sttMs + understandMs + tts.synthesisMs : null,
  goalReachedOnStandLocalTts: Boolean(tts.ok && firstContentSoundMs <= CORE.firstSoundGoalMs),
  goalReachedOnLocalMicLoop: Boolean(
    tts.ok && whisper.ok && whisper.sttMs + understandMs + tts.synthesisMs <= CORE.firstSoundGoalMs,
  ),
  goalReachedOnProductionDeepVoiceMan: false,
  countedWaitingCueAsContent: false,
};

await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(path.join(outDir, "measurements.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));

async function measureWhisper(ttsResult) {
  const model = path.join(root, "data/models/ggml-tiny.bin");
  try {
    await fs.access(model);
  } catch {
    return {
      available: false,
      reason: "Нет модели ggml-tiny.bin. Отдельный бинарник whisper.cpp тоже не установлен.",
    };
  }
  if (!ttsResult?.ok) return { available: true, ok: false, reason: "Нет WAV для распознавания" };
  const dest = path.join(outDir, "whisper-stt.txt");
  await fs.mkdir(outDir, { recursive: true });
  await fs.rm(dest, { force: true });
  const modelArg = "data/models/ggml-tiny.bin";
  const destArg = "data/runtime/whisper-stt.txt";
  const started = Date.now();
  const result = await run("ffmpeg", [
    "-hide_banner",
    "-y",
    "-i",
    ttsResult.wavPath,
    "-ar",
    "16000",
    "-ac",
    "1",
    "-af",
    `whisper=model=${modelArg}:language=ru:destination=${destArg}:format=text:use_gpu=false`,
    "-f",
    "null",
    "-",
  ]);
  const text = result.code === 0 ? await fs.readFile(dest, "utf8").catch(() => "") : "";
  return {
    available: true,
    engine: "ffmpeg-whisper-cpp-tiny",
    ok: result.code === 0 && text.trim().length > 0,
    sttMs: Date.now() - started,
    transcript: text.trim(),
    error: result.code === 0 ? null : result.stderr.slice(-300),
    note: "Локальный whisper.cpp через фильтр ffmpeg. Это не боевой STT АТОМа.",
  };
}

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { windowsHide: true, cwd: root });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => resolve({ code, stderr }));
  });
}
