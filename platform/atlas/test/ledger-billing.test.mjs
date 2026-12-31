import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { accountBalance, postEntry } from "../src/billing.mjs";
import { appendLedger, readLedger } from "../src/ledger.mjs";

test("повтор ключа идемпотентности не списывает второй раз", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atlas-idem-"));
  const ledgerFile = path.join(dir, "billing.json");
  const accountId = "owner-account";
  await postEntry({ ledgerFile, accountId, amountRub: 100, kind: "credit", reason: "пополнение платформы" });
  const first = await postEntry({
    ledgerFile,
    accountId,
    amountRub: 10,
    kind: "debit",
    reason: "списание задачи",
    idempotencyKey: "task-voice-0001",
  });
  const second = await postEntry({
    ledgerFile,
    accountId,
    amountRub: 10,
    kind: "debit",
    reason: "списание задачи",
    idempotencyKey: "task-voice-0001",
  });
  assert.equal(first.ok, true);
  assert.equal(second.replayed, true);
  assert.equal(second.entry.id, first.entry.id);
  const balance = await accountBalance(ledgerFile, accountId);
  assert.equal(balance.balanceRub, 90);
});

test("резерв, списание и возврат неиспользованной суммы", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atlas-reserve-"));
  const ledgerFile = path.join(dir, "billing.json");
  const accountId = "owner-account";
  await postEntry({ ledgerFile, accountId, amountRub: 50, kind: "credit", reason: "пополнение платформы" });
  const reserved = await postEntry({ ledgerFile, accountId, amountRub: 20, kind: "reserve", reason: "резерв генерации" });
  assert.equal(reserved.ok, true);
  let balance = await accountBalance(ledgerFile, accountId);
  assert.equal(balance.balanceRub, 30);
  assert.equal(balance.reservedRub, 20);
  const captured = await postEntry({ ledgerFile, accountId, amountRub: 12, kind: "capture", reason: "факт генерации" });
  assert.equal(captured.ok, true);
  const released = await postEntry({ ledgerFile, accountId, amountRub: 8, kind: "release", reason: "возврат резерва" });
  assert.equal(released.ok, true);
  balance = await accountBalance(ledgerFile, accountId);
  assert.equal(balance.balanceRub, 38);
  assert.equal(balance.reservedRub, 0);
});

test("параллельная запись журнала не теряет строки", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atlas-ledger-"));
  const ledgerFile = path.join(dir, "ledger.json");
  await Promise.all(
    Array.from({ length: 20 }, (_, index) => appendLedger(ledgerFile, { id: index, value: `row-${index}` })),
  );
  const rows = await readLedger(ledgerFile);
  assert.equal(rows.length, 20);
});
