import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createMarketServer } from "../src/server.mjs";

const PIXEL = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

function photos(count) {
  return Array.from({ length: count }, (_, i) => PIXEL.replace("/9j/", `/9j/${i}`));
}

async function withServer(fn) {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-photos-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, { headers: { "content-type": "application/json", ...(options.headers || {}) }, ...options }).then((r) => r.json());
  try {
    await fn(json);
  } finally {
    server.close();
  }
}

const ROLES = [
  { accountType: "seller", name: "Иван", city: "Калуга" },
  { name: "Скупка", role: "buyer_shop", city: "Калуга" },
  { name: "Перекуп", role: "reseller", city: "Калуга" },
  { name: "Комиссия", role: "commission", city: "Калуга" },
  { name: "Розница", role: "retail", city: "Калуга" },
  { name: "Опт", role: "wholesale", city: "Калуга" },
  { name: "Сервис", role: "service", city: "Калуга" },
];

test("продавец, скупщик и перекуп публикуют лот с 1 и с 5 фото", async () => {
  await withServer(async (json) => {
    for (const role of ROLES) {
      const user = await json("/api/register", { method: "POST", body: JSON.stringify(role) });
      assert.equal(user.ok, true, role.role || role.accountType);
      for (const count of [1, 5]) {
        const draft = await json("/api/draft", {
          method: "POST",
          headers: { authorization: `Bearer ${user.sessionId}` },
          body: JSON.stringify({
            text: `Продам iPhone 13 128 хорошее ${35000 + count}`,
            condition: "хорошее",
            photos: photos(count),
          }),
        });
        assert.equal(draft.ok, true, `${role.role || "seller"} draft ${count}`);
        assert.equal(draft.drafts[0].photos.length, count);
        const published = await json("/api/publish", {
          method: "POST",
          headers: { authorization: `Bearer ${user.sessionId}` },
          body: JSON.stringify({ draftIds: [draft.drafts[0].id], priorityBuyout: false }),
        });
        assert.equal(published.ok, true, `${role.role || "seller"} publish ${count}`);
        assert.equal(published.listings[0].photos.length, count);
      }
    }
  });
});

test("шестое фото и пустая подделка отклоняются", async () => {
  await withServer(async (json) => {
    const user = await json("/api/register", { method: "POST", body: JSON.stringify({ accountType: "seller", name: "Оля", city: "Калуга" }) });
    const tooMany = await json("/api/draft", {
      method: "POST",
      headers: { authorization: `Bearer ${user.sessionId}` },
      body: JSON.stringify({ text: "Продам Samsung A54 128 хорошее 18000", condition: "хорошее", photos: photos(6) }),
    });
    assert.equal(tooMany.ok, false);
    assert.equal(tooMany.code, "photo_limit");
    const fake = await json("/api/draft", {
      method: "POST",
      headers: { authorization: `Bearer ${user.sessionId}` },
      body: JSON.stringify({ text: "Продам Samsung A54 128 хорошее 18000", condition: "хорошее", photos: ["not-a-photo"] }),
    });
    assert.equal(fake.ok, false);
    const draft = await json("/api/draft", {
      method: "POST",
      headers: { authorization: `Bearer ${user.sessionId}` },
      body: JSON.stringify({ text: "Продам Xiaomi 13 256 хорошее 29000", condition: "хорошее", photos: photos(5) }),
    });
    const extra = await json("/api/photo", {
      method: "POST",
      headers: { authorization: `Bearer ${user.sessionId}` },
      body: JSON.stringify({ draftId: draft.drafts[0].id, dataUrl: PIXEL }),
    });
    assert.equal(extra.ok, false);
    assert.equal(extra.code, "photo_limit");
  });
});
