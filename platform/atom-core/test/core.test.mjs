import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { understand } from "../src/brain/router.mjs";
import { CoreMemory } from "../src/brain/memory.mjs";
import { estimateStudio } from "../src/brain/cost.mjs";
import { resolveSearch } from "../src/knowledge/bangs.mjs";
import { parseStudioTask, buildPlan } from "../src/studio/plan.mjs";
import { cueCatalog, renderCue } from "../src/voice/sounds.mjs";
import { decodeWav, firstAudibleOffsetMs } from "../src/voice/wav.mjs";
import { detectSpeechEnd } from "../src/voice/vad.mjs";
import { VoicePipeline } from "../src/voice/pipeline.mjs";
import { createCoreServer } from "../src/server.mjs";
import { CORE } from "../src/config.mjs";
import { observeVisual } from "../src/brain/emotion.mjs";
import { loadPolzaKey } from "../src/polza/key.mjs";

test("голос стенда сохраняет Deep_Voice_Man и не создаёт второй голос", () => {
  assert.equal(CORE.voiceId, "Deep_Voice_Man");
  assert.equal(CORE.paidLimitRub, 300);
  assert.equal(CORE.staffDailyLimitRub, 1000);
  assert.equal(CORE.ttsModel, "minimax/speech-2.8-turbo");
  assert.equal(CORE.sttModel, "ai-sage/gigaam-v3");
  assert.equal(CORE.sttFallbackModel, "openai/whisper-large-v3-turbo");
  assert.equal(CORE.published, false);
});

test("память отвечает на первый вопрос после нескольких реплик", async () => {
  const memory = new CoreMemory();
  memory.add("user", "Сколько стоит студия?");
  for (let i = 0; i < 20; i++) memory.add("user", `вопрос ${i}`);
  assert.equal(memory.chronologyAnswer("Что я спрашивал в начале?"), "В начале вы спросили: «Сколько стоит студия?».");
});

test("маршрутизатор выбирает студию и модель каталога без сетевого вызова", () => {
  const result = understand("АТОМ, создай карточку товара, рекламное видео и сайт");
  assert.equal(result.ok, true);
  assert.equal(result.intent, "studio");
  assert.equal(result.networkCalled, false);
  assert.ok(result.model);
});

test("поиск bang открывает GitHub", () => {
  const search = resolveSearch("Найди на GitHub распознавание речи");
  assert.equal(search.ok, true);
  assert.equal(search.sites[0].bang, "gh");
  assert.match(search.sites[0].href, /github.com/);
});

test("фирменные звуки содержат слышимый сигнал и каталог состояний", () => {
  assert.ok(cueCatalog().includes("listen"));
  const wav = renderCue("success", 0.4);
  const decoded = decodeWav(wav);
  assert.ok(decoded.samples.length > 100);
  assert.ok(firstAudibleOffsetMs(wav) != null);
});

test("VAD находит конец фразы по тишине", () => {
  const samples = new Float32Array(16000);
  for (let i = 2000; i < 8000; i++) samples[i] = 0.2;
  const ended = detectSpeechEnd(samples, 16000, { silenceMs: 200, minSpeechMs: 100 });
  assert.equal(ended.ended, true);
});

test("перебивание останавливает активный ход", async () => {
  const pipeline = new VoicePipeline();
  const pending = pipeline.turn({ text: "статус" });
  pipeline.bargeIn();
  const result = await pending;
  assert.equal(result.ok === true || result.code === "interrupted", true);
});

test("смета стенда не списывает деньги", () => {
  const estimate = estimateStudio();
  assert.ok(estimate.spentIfConfirmedRub > 0);
  assert.ok(estimate.spentIfConfirmedRub < 300);
  assert.equal(estimate.paidLimitRub, 300);
});

test("план студии требует подтверждения", () => {
  const task = parseStudioTask("создай карточку товара, видео и сайт");
  const plan = buildPlan(task, "Янтарный флакон");
  assert.equal(plan.confirmationRequired, true);
  assert.equal(plan.paidGeneration, true);
});

test("визуал сферы выбирает образ погоды без отдельного помощника", () => {
  const visual = observeVisual("Покажи дождь");
  assert.equal(visual.look, "weather");
  assert.equal(visual.cue, "rain");
});

test("ключ Polza не читается из клиента и отсутствует в пустом окружении теста", async () => {
  const previousFile = process.env.POLZA_KEY_FILE;
  const previousAi = process.env.POLZA_AI_API_KEY;
  const previous = process.env.POLZA_API_KEY;
  delete process.env.POLZA_KEY_FILE;
  delete process.env.POLZA_AI_API_KEY;
  delete process.env.POLZA_API_KEY;
  assert.equal(await loadPolzaKey(), "");
  if (previousFile) process.env.POLZA_KEY_FILE = previousFile;
  if (previousAi) process.env.POLZA_AI_API_KEY = previousAi;
  if (previous) process.env.POLZA_API_KEY = previous;
});

test("HTTP стенд отвечает health и отказывается выполнять без согласия", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atom-core-"));
  const server = createCoreServer({ dataDir: dir });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const health = await fetch(`http://127.0.0.1:${port}/health`).then((res) => res.json());
  assert.equal(health.ok, true);
  assert.equal(health.voiceId, "Deep_Voice_Man");
  const turn = await fetch(`http://127.0.0.1:${port}/turn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "создай карточку товара «Янтарный флакон», видео и сайт", product: "Янтарный флакон" }),
  }).then((res) => res.json());
  assert.equal(turn.studio.status, "awaiting_confirmation");
  const denied = await fetch(`http://127.0.0.1:${port}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: turn.studio.job.id, consent: "нет" }),
  }).then((res) => res.json());
  assert.equal(denied.ok, false);
  assert.equal(denied.code, "consent_required");
  await new Promise((resolve) => server.close(resolve));
});
