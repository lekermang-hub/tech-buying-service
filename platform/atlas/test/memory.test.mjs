import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { forget, learn, recall, remember } from "../src/memory.mjs";

async function memoryFile() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atlas-memory-"));
  return path.join(dir, "memory.json");
}

function factOf(row) {
  return row.fact ?? row.text;
}

test("память изолирована по аккаунту и не хранит персональные данные", async () => {
  const file = await memoryFile();
  const saved = await learn({ memoryFile: file, accountId: "a1", fact: "Предпросмотр останавливается до публикации" });
  assert.equal(saved.ok, true);
  await learn({ memoryFile: file, accountId: "a2", fact: "Другой аккаунт хранит свой урок" });
  const personal = await learn({ memoryFile: file, accountId: "a1", fact: "Почта owner@example.com" });
  assert.equal(personal.code, "personal_data");
  const found = await recall({ memoryFile: file, accountId: "a1", query: "предпросмотр" });
  assert.equal(found.facts.length, 1);
  assert.equal(found.facts[0].accountId, "a1");
  const removed = await forget({ memoryFile: file, accountId: "a1" });
  assert.equal(removed.removed, 1);
  const left = await recall({ memoryFile: file, accountId: "a2", query: "" });
  assert.equal(left.facts.length, 1);
});

test("память изолирует факты разных аккаунтов", async () => {
  const file = await memoryFile();
  const owner = "owner-account";
  const developer = "developer-acc";

  const storedOwner = await remember({
    memoryFile: file,
    accountId: owner,
    fact: "Каталог Polza читается только сервером",
    now: Date.parse("2026-12-28T10:00:00.000Z"),
  });
  const storedDeveloper = await remember({
    memoryFile: file,
    accountId: developer,
    fact: "Студия пишет журнал отдельно от магазина",
    now: Date.parse("2026-12-28T10:01:00.000Z"),
  });
  assert.equal(storedOwner.ok, true);
  assert.equal(storedDeveloper.ok, true);

  const ownerFacts = await recall({ memoryFile: file, accountId: owner, query: "каталог" });
  assert.equal(ownerFacts.ok, true);
  assert.equal(ownerFacts.facts.length, 1);
  assert.equal(ownerFacts.facts[0].accountId, owner);
  assert.match(factOf(ownerFacts.facts[0]), /Polza/);

  const developerFacts = await recall({ memoryFile: file, accountId: developer, query: "" });
  assert.equal(developerFacts.facts.length, 1);
  assert.equal(developerFacts.facts[0].accountId, developer);
  assert.equal(
    developerFacts.facts.some((row) => factOf(row).includes("Polza")),
    false,
  );

  const forgotten = await forget({ memoryFile: file, accountId: owner });
  assert.equal(forgotten.ok, true);
  assert.equal(forgotten.removed, 1);

  const afterOwner = await recall({ memoryFile: file, accountId: owner, query: "" });
  const afterDeveloper = await recall({ memoryFile: file, accountId: developer, query: "" });
  assert.equal(afterOwner.facts.length, 0);
  assert.equal(afterDeveloper.facts.length, 1);
  assert.equal(factOf(afterDeveloper.facts[0]), "Студия пишет журнал отдельно от магазина");
});

test("память отклоняет почту, телефон и номер документа", async () => {
  const file = await memoryFile();
  const accountId = "owner-account";

  const email = await remember({
    memoryFile: file,
    accountId,
    fact: "Написать клиенту на owner@example.com",
  });
  const phone = await learn({
    memoryFile: file,
    accountId,
    fact: "После задачи позвонить +7 900 123-45-67",
  });
  const passport = await remember({
    memoryFile: file,
    accountId,
    fact: "Документ клиента 4500 123456",
  });

  assert.equal(email.ok, false);
  assert.equal(email.code, "personal_data");
  assert.equal(phone.ok, false);
  assert.equal(phone.code, "personal_data");
  assert.equal(passport.ok, false);
  assert.equal(passport.code, "personal_data");

  const rawExists = await fs
    .readFile(file, "utf8")
    .then(() => true)
    .catch((error) => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
  assert.equal(rawExists, false);
});

test("recall возвращает совпадения новыми первыми и не больше 12 фактов", async () => {
  const file = await memoryFile();
  const accountId = "owner-account";
  const start = Date.parse("2026-12-28T12:00:00.000Z");

  for (let index = 0; index < 14; index += 1) {
    const stored = await remember({
      memoryFile: file,
      accountId,
      fact: `Урок каталога номер ${index + 1}`,
      now: start + index * 1000,
    });
    assert.equal(stored.ok, true);
  }

  await remember({
    memoryFile: file,
    accountId,
    fact: "Баланс платформы не пишет кассу магазина",
    now: start + 20_000,
  });
  const lesson = await learn({
    memoryFile: file,
    accountId,
    fact: "После задачи каталога сверять цену в рублях",
    now: start + 21_000,
  });
  assert.equal(lesson.ok, true);
  assert.equal(lesson.entry.kind, "lesson");

  const matched = await recall({ memoryFile: file, accountId, query: "каталог" });
  assert.equal(matched.ok, true);
  assert.equal(matched.facts.length, 12);
  assert.equal(factOf(matched.facts[0]), "После задачи каталога сверять цену в рублях");
  assert.equal(factOf(matched.facts[1]), "Урок каталога номер 14");
  assert.equal(factOf(matched.facts[11]), "Урок каталога номер 4");
  assert.equal(
    matched.facts.every((row, index, rows) => index === 0 || Date.parse(rows[index - 1].at) >= Date.parse(row.at)),
    true,
  );
  assert.equal(
    matched.facts.some((row) => factOf(row).includes("кассу магазина")),
    false,
  );

  const raw = await fs.readFile(file, "utf8");
  assert.equal(raw.includes("yookassa"), false);
  assert.equal(raw.includes("skupka24"), false);
});
