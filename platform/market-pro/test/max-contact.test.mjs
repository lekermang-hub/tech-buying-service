import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { verifyMaxContact } from "../src/auth.mjs";
import { createMarketServer } from "../src/server.mjs";
import { loginMaxUser, registerUser } from "../src/market.mjs";
import { emptyState } from "../src/store.mjs";

function signContact({ phone, authDate, userId }, botToken) {
  const launch = [`authDate=${authDate}`, `phone=${phone}`, `userId=${userId}`].join("\n");
  return crypto.createHmac("sha256", botToken).update(launch).digest("hex");
}

test("телефон из MAX принимается только с верной подписью", () => {
  const token = "bot-token-test";
  const authDate = String(Math.floor(Date.now() / 1000));
  const hash = signContact({ phone: "79990001122", authDate, userId: "42" }, token);
  const ok = verifyMaxContact({ phone: "+79990001122", authDate, hash, userId: 42 }, token);
  assert.equal(ok.ok, true);
  assert.equal(ok.phone, "79990001122");
  const forged = verifyMaxContact({ phone: "79990001122", authDate, hash: "00", userId: 42 }, token);
  assert.equal(forged.ok, false);
  const stale = verifyMaxContact({ phone: "+79990001122", authDate: "1700000000", hash: signContact({ phone: "79990001122", authDate: "1700000000", userId: "42" }, token), userId: 42 }, token);
  assert.equal(stale.ok, false);
});

function signInitData(fields, botToken) {
  const launch = Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = crypto.createHmac("sha256", secret).update(launch).digest("hex");
  return `${Object.entries(fields).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}&hash=${hash}`;
}

test("подтверждённый телефон MAX сохраняется в профиле и не принимается без сессии", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-contact-"));
  const token = "bot-token-test";
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", botToken: token, publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, { headers: { "content-type": "application/json", ...(options.headers || {}) }, ...options }).then((r) => r.json());
  try {
    const denied = await json("/api/max-contact", { method: "POST", body: JSON.stringify({ phone: "79990001122", authDate: "1", hash: "ab" }) });
    assert.equal(denied.ok, false);

    const local = await json("/api/register", { method: "POST", body: JSON.stringify({ name: "Иван", accountType: "seller", role: "private", city: "Калуга" }) });
    const authDate = String(Math.floor(Date.now() / 1000));
    const hash = signContact({ phone: "79990001122", authDate, userId: "42" }, token);
    const rejected = await json("/api/max-contact", {
      method: "POST",
      headers: { authorization: `Bearer ${local.sessionId}` },
      body: JSON.stringify({ phone: "79990001122", authDate, hash }),
    });
    assert.equal(rejected.code, "max_auth");

    const initData = signInitData({
      auth_date: String(Math.floor(Date.now() / 1000)),
      user: JSON.stringify({ id: 42, first_name: "Иван" }),
    }, token);
    const auth = await json("/api/max-auth", { method: "POST", body: JSON.stringify({ initData }) });
    assert.equal(auth.needsProfile, true);
    const registered = await json("/api/register", {
      method: "POST",
      body: JSON.stringify({ name: "Иван", accountType: "seller", role: "private", city: "Калуга", maxTicket: auth.ticket }),
    });
    assert.equal(registered.ok, true);
    const saved = await json("/api/max-contact", {
      method: "POST",
      headers: { authorization: `Bearer ${registered.sessionId}` },
      body: JSON.stringify({ phone: "+79990001122", authDate, hash }),
    });
    assert.equal(saved.ok, true);
    assert.equal(saved.phone, "79990001122");
    const me = await json("/api/me", { headers: { authorization: `Bearer ${registered.sessionId}` } });
    assert.equal(me.shop.contacts, "79990001122");
  } finally {
    server.close();
  }
});

test("главная и форма продажи отдают понятные шаги и мост MAX", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-ui-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const html = await fetch(`${base}/`).then((r) => r.text());
    assert.match(html, /max-bridge\.js/);
    const js = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.match(js, /Продать технику или найти свою/);
    assert.match(js, /Так увидят покупатели/);
    assert.match(js, /Сохраните профиль в MAX/);
    assert.match(js, /Биржа только открывается/);
    assert.match(js, /Фото добавлено/);
    assert.match(js, /Проверить объявление/);
    assert.match(js, /shareMarket/);
    assert.match(js, /Похожие объявления сейчас/);
    assert.match(js, /Телефон скрыт/);
    assert.match(js, /state\.view === "add"/);
    assert.match(js, /state\.entry = "seller"/);
    assert.match(js, /state\.me && state\.entry/);
    assert.equal(js.indexOf("state.me && state.entry") < js.indexOf("nav();"), true);
    assert.match(js, /if \(state\.photoBusy\) return/);
    const bridge = await fetch(`${base}/max-bridge.js`).then((r) => r.text());
    assert.match(bridge, /shareMarket/);
    assert.match(bridge, /cancelled/);
    assert.match(bridge, /requestContact/);
    assert.match(bridge, /openCodeReader/);
    assert.match(bridge, /BackButton/);
  } finally {
    server.close();
  }
});
