import assert from "node:assert/strict";
import test from "node:test";
import { createAtlasServer } from "../src/server.mjs";

test("локальный сервер ATLAS отдаёт каталог и не публикует платформу", async () => {
  const server = createAtlasServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const health = await fetch(`http://127.0.0.1:${port}/health`).then((res) => res.json());
    assert.equal(health.ok, true);
    assert.equal(health.published, false);
    assert.equal(health.catalog.count, 378);

    const models = await fetch(`http://127.0.0.1:${port}/models?type=tts`).then((res) => res.json());
    assert.ok(models.models.length >= 1);
    assert.equal(models.models.every((model) => model.type === "tts"), true);

    const kernel = await fetch(`http://127.0.0.1:${port}/kernel`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "Покажи статус", purpose: "fast" }),
    }).then((res) => res.json());
    assert.equal(kernel.ok, true);
    assert.equal(kernel.published, false);
    assert.equal(kernel.networkCalled, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
