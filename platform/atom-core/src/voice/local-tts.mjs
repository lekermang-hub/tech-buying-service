import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { firstAudibleOffsetMs } from "./wav.mjs";

export async function synthesizeStandSpeech(text, { voice = "Microsoft Irina Desktop" } = {}) {
  const phrase = String(text ?? "").trim();
  if (!phrase) return { ok: false, code: "empty" };
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atom-core-tts-"));
  const wavPath = path.join(dir, "speech.wav");
  const started = Date.now();
  const script = [
    "Add-Type -AssemblyName System.Speech",
    "$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer",
    `$synth.SelectVoice('${voice.replace(/'/g, "''")}')`,
    `$synth.SetOutputToWaveFile('${wavPath.replace(/'/g, "''")}')`,
    `$synth.Speak(${JSON.stringify(phrase)})`,
    "$synth.Dispose()",
  ].join("; ");
  const result = await run("powershell.exe", ["-NoProfile", "-Command", script], 20000);
  if (result.code !== 0) {
    return { ok: false, code: "tts_failed", detail: result.stderr.slice(0, 300) };
  }
  const wav = await fs.readFile(wavPath);
  const firstMs = firstAudibleOffsetMs(wav);
  return {
    ok: true,
    engine: "windows-sapi-stand",
    voiceUsed: voice,
    productionVoice: "Deep_Voice_Man",
    productionVoiceUsed: false,
    wavPath,
    wav,
    bytes: wav.length,
    synthesisMs: Date.now() - started,
    firstAudibleOffsetMs: firstMs,
    note: "Локальный замер стенда. Боевой голос Deep_Voice_Man не вызывался.",
  };
}

function run(command, args, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}
