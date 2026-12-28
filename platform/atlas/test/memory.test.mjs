import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { forget, learn, recall } from "../src/memory.mjs";

test("память изолирована по аккаунту и не хранит персональные данные", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atlas-memory-"));
  const memoryFile = path.join(dir, "memory.json");
  const saved = await learn({ memoryFile, accountId: "a1", fact: "Предпросмотр останавливается до публикации" });
  assert.equal(saved.ok, true);
  await learn({ memoryFile, accountId: "a2", fact: "Другой аккаунт хранит свой урок" });
  const personal = await learn({ memoryFile, accountId: "a1", fact: "Почта owner@example.com" });
  assert.equal(personal.code, "personal_data");
  const found = await recall({ memoryFile, accountId: "a1", query: "предпросмотр" });
  assert.equal(found.facts.length, 1);
  assert.equal(found.facts[0].accountId, "a1");
  const removed = await forget({ memoryFile, accountId: "a1" });
  assert.equal(removed.removed, 1);
  const left = await recall({ memoryFile, accountId: "a2", query: "" });
  assert.equal(left.facts.length, 1);
});
