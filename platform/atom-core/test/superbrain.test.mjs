import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { routeSuperBrain } from "../src/brain/superbrain.mjs";
import { understand } from "../src/brain/router.mjs";
import { createCoreServer } from "../src/server.mjs";
import { VoicePipeline } from "../src/voice/pipeline.mjs";

test("SUPER BRAIN не объявляет модели WORKING при живом working: 0", () => {
  const routed = routeSuperBrain({ text: "Привет, Атом", intent: "chat" });
  assert.equal(routed.ok, true);
  assert.equal(routed.liveWorkingCount, 0);
  assert.equal(routed.claimedWorking, false);
  assert.notEqual(routed.status, "WORKING");
  assert.ok(routed.model);
  assert.ok(routed.fallbackModel);
});

test("маршрутизатор студии отдаёт статус модели и не ходит в сеть", () => {
  const result = understand("создай карточку товара и сайт");
  assert.equal(result.intent, "studio");
  assert.equal(result.networkCalled, false);
  assert.equal(result.claimedWorking, false);
  assert.ok(result.modelStatus);
});

test("без модели чат не подменяет ответ запрограммированной фразой", async () => {
  const pipeline = new VoicePipeline();
  const result = await pipeline.turn({ text: "Расскажи, кто ты" });
  assert.equal(result.ok, true);
  assert.match(result.reply, /нет подключения к интеллекту/i);
  assert.equal(result.extra.offline, true);
});

test("задача студии переживает перезапуск процесса", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atom-jobs-"));
  const first = createCoreServer({ dataDir: dir });
  await new Promise((resolve) => first.listen(0, "127.0.0.1", resolve));
  const port = first.address().port;
  const turn = await fetch(`http://127.0.0.1:${port}/turn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "создай карточку товара «Янтарный флакон», видео и сайт", product: "Янтарный флакон" }),
  }).then((res) => res.json());
  const jobId = turn.studio.job.id;
  await new Promise((resolve) => first.close(resolve));

  const second = createCoreServer({ dataDir: dir });
  await new Promise((resolve) => second.listen(0, "127.0.0.1", resolve));
  const port2 = second.address().port;
  const denied = await fetch(`http://127.0.0.1:${port2}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, consent: "нет" }),
  }).then((res) => res.json());
  assert.equal(denied.code, "consent_required");
  await new Promise((resolve) => second.close(resolve));
});
