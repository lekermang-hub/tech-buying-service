import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { maxCall } from "../src/maxapi.mjs";
import { createMarketServer } from "../src/server.mjs";
import { shareMarket } from "../src/share.mjs";

function signContact({ phone, authDate, userId }, botToken) {
  const launch = [`authDate=${authDate}`, `phone=${phone}`, `userId=${userId}`].join("\n");
  return crypto.createHmac("sha256", botToken).update(launch).digest("hex");
}

function signInitData(fields, botToken) {
  const launch = Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = crypto.createHmac("sha256", secret).update(launch).digest("hex");
  return `${Object.entries(fields).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}&hash=${hash}`;
}

async function withServer(run) {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-safe-"));
  const token = "bot-token-test";
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", botToken: token, webhookSecret: "whsec-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, {
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  }).then(async (response) => ({ status: response.status, body: await response.json() }));
  try {
    await run({ base, json, token });
  } finally {
    server.close();
  }
}

async function registerMax(json, token, userId, name) {
  const initData = signInitData({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: userId, first_name: name }),
  }, token);
  const auth = await json("/api/max-auth", { method: "POST", body: JSON.stringify({ initData }) });
  const registered = await json("/api/register", {
    method: "POST",
    body: JSON.stringify({ name, accountType: "seller", role: "private", city: "Калуга", maxTicket: auth.body.ticket }),
  });
  assert.equal(registered.body.ok, true);
  return registered.body.sessionId;
}

test("отмена окна «Поделиться» не копирует ссылку", async () => {
  let copied = 0;
  const cancelledMax = await shareMarket({
    text: "текст",
    link: "https://example.test",
    shareInMax: async () => "cancelled",
    nativeShare: async () => { throw new Error("native share must stay closed"); },
    copy: async () => { copied += 1; },
  });
  assert.equal(cancelledMax, "cancelled");

  const cancelledNative = await shareMarket({
    text: "текст",
    link: "https://example.test",
    shareInMax: async () => "fallback",
    nativeShare: async () => {
      const error = new Error("Share canceled");
      error.name = "AbortError";
      throw error;
    },
    copy: async () => { copied += 1; },
  });
  assert.equal(cancelledNative, "cancelled");

  const dismissedWithoutAbortName = await shareMarket({
    text: "текст",
    link: "https://example.test",
    shareInMax: async () => "fallback",
    nativeShare: async () => { throw new Error("Share dismissed"); },
    copy: async () => { copied += 1; },
  });
  assert.equal(dismissedWithoutAbortName, "cancelled");
  assert.equal(copied, 0);

  const failedShare = await shareMarket({
    text: "текст",
    link: "https://example.test",
    shareInMax: async () => "fallback",
    nativeShare: async () => {
      const error = new Error("Share is not allowed");
      error.name = "NotAllowedError";
      throw error;
    },
    copy: async () => { copied += 1; },
  });
  assert.equal(failedShare, "copied");
  assert.equal(copied, 1);

  const copiedAfterMiss = await shareMarket({
    text: "текст",
    link: "https://example.test",
    shareInMax: async () => "fallback",
    copy: async () => { copied += 1; },
  });
  assert.equal(copiedAfterMiss, "copied");
  assert.equal(copied, 2);
});

test("сбой отправки MAX не повторяется на втором хосте", async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const error = new Error("socket hang up");
    error.code = "ECONNRESET";
    throw error;
  };
  try {
    const result = await maxCall("token", "messages", { params: { chat_id: 1 }, payload: { text: "привет" } });
    assert.equal(result.ok, false);
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("ответ 500 на отправку не повторяется на втором хосте", async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return { ok: false, status: 500, json: async () => ({ error: "busy" }) };
  };
  try {
    const result = await maxCall("token", "messages", { params: { chat_id: 1 }, payload: { text: "привет" } });
    assert.equal(result.ok, false);
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("если первый хост MAX недоступен, отправка уходит на запасной", async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes("platform-api2.max.ru")) {
      const error = new Error("connect refused");
      error.cause = { code: "ECONNREFUSED" };
      throw error;
    }
    return { ok: true, status: 200, json: async () => ({}) };
  };
  try {
    const result = await maxCall("token", "messages", { params: { chat_id: 1 }, payload: { text: "привет" } });
    assert.equal(result.ok, true);
    assert.equal(calls.length, 2);
    assert.match(calls[1], /botapi\.max\.ru/);
  } finally {
    globalThis.fetch = original;
  }
});

test("подтверждённый телефон сохраняется только в свой аккаунт и не занимает чужой номер", async () => {
  await withServer(async ({ json, token }) => {
    const first = await registerMax(json, token, 42, "Иван");
    const second = await registerMax(json, token, 77, "Пётр");
    const authDate = String(Math.floor(Date.now() / 1000));
    const hash = signContact({ phone: "79990001122", authDate, userId: "42" }, token);

    const wrongAccount = await json("/api/max-contact", {
      method: "POST",
      headers: { authorization: `Bearer ${second}` },
      body: JSON.stringify({ phone: "79990001122", authDate, hash, userId: 42 }),
    });
    assert.equal(wrongAccount.body.ok, false);

    const saved = await json("/api/max-contact", {
      method: "POST",
      headers: { authorization: `Bearer ${first}` },
      body: JSON.stringify({ phone: "79990001122", authDate, hash }),
    });
    assert.equal(saved.body.ok, true);

    const again = await json("/api/max-contact", {
      method: "POST",
      headers: { authorization: `Bearer ${first}` },
      body: JSON.stringify({ phone: "79990001122", authDate, hash }),
    });
    assert.equal(again.body.ok, true);

    const stolenHash = signContact({ phone: "79990001122", authDate, userId: "77" }, token);
    const taken = await json("/api/max-contact", {
      method: "POST",
      headers: { authorization: `Bearer ${second}` },
      body: JSON.stringify({ phone: "79990001122", authDate, hash: stolenHash }),
    });
    assert.equal(taken.body.ok, false);
    assert.equal(taken.body.code, "phone_taken");

    const third = await registerMax(json, token, 88, "Олег");
    const fourth = await registerMax(json, token, 89, "Нина");
    const raceDate = String(Math.floor(Date.now() / 1000));
    const [raceA, raceB] = await Promise.all([
      json("/api/max-contact", {
        method: "POST",
        headers: { authorization: `Bearer ${third}` },
        body: JSON.stringify({ phone: "79990003344", authDate: raceDate, hash: signContact({ phone: "79990003344", authDate: raceDate, userId: "88" }, token) }),
      }),
      json("/api/max-contact", {
        method: "POST",
        headers: { authorization: `Bearer ${fourth}` },
        body: JSON.stringify({ phone: "79990003344", authDate: raceDate, hash: signContact({ phone: "79990003344", authDate: raceDate, userId: "89" }, token) }),
      }),
    ]);
    const winners = [raceA, raceB].filter((item) => item.body.ok);
    const losers = [raceA, raceB].filter((item) => item.body.code === "phone_taken");
    assert.equal(winners.length, 1);
    assert.equal(losers.length, 1);

    const me = await json("/api/me", { headers: { authorization: `Bearer ${second}` } });
    assert.equal(me.body.shop.contacts, "");
  });
});

test("повтор webhook не обрабатывается второй раз, чужой секрет отклоняется", async () => {
  await withServer(async ({ base }) => {
    const denied = await fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "wrong" },
      body: JSON.stringify({ update_type: "bot_started", timestamp: 9, payload: "market" }),
    });
    assert.equal(denied.status, 401);

    const payload = {
      update_type: "message_created",
      timestamp: 11,
      message: { body: { mid: "mid-1", text: "просто текст" }, sender: { user_id: 5 }, recipient: { chat_id: 5 } },
    };
    const first = await fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" },
      body: JSON.stringify(payload),
    }).then((response) => response.json());
    const second = await fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" },
      body: JSON.stringify(payload),
    }).then((response) => response.json());
    assert.equal(first.ok, true);
    assert.equal(first.duplicate, undefined);
    assert.equal(second.duplicate, true);

    const callback = (callbackId) => fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" },
      body: JSON.stringify({
        update_type: "message_callback",
        timestamp: 12,
        callback: { callback_id: callbackId },
        message: { body: { mid: "same-message", text: "кнопка" }, sender: { user_id: 5 }, recipient: { chat_id: 5 } },
      }),
    }).then((response) => response.json());
    const firstPress = await callback("press-1");
    const secondPress = await callback("press-2");
    const repeatPress = await callback("press-1");
    assert.equal(firstPress.duplicate, undefined);
    assert.equal(secondPress.duplicate, undefined);
    assert.equal(repeatPress.duplicate, true);

    const trade = await fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" },
      body: JSON.stringify({
        update_type: "message_created",
        timestamp: 13,
        message: { body: { mid: "trade-1", text: "Продам 15 про макс 256, 89 АКБ, 49000" }, sender: { user_id: 15, name: "Иван" }, recipient: { chat_id: 15 } },
      }),
    }).then((response) => response.json());
    const pressOnTrade = await fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" },
      body: JSON.stringify({
        update_type: "message_callback",
        timestamp: 14,
        callback: { callback_id: "press-trade" },
        message: { body: { mid: "trade-1", text: "Продам 15 про макс 256, 89 АКБ, 49000" }, sender: { user_id: 15, name: "Иван" }, recipient: { chat_id: 15 } },
      }),
    }).then((response) => response.json());
    assert.equal(trade.handled, true);
    assert.equal(pressOnTrade.handled, false);
    assert.equal(pressOnTrade.draftIds, undefined);

    const addPress = await fetch(`${base}/max/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" },
      body: JSON.stringify({
        update_type: "message_callback",
        timestamp: 15,
        callback: { callback_id: "press-add", payload: "mp:add" },
        message: { body: { mid: "trade-1", text: "Продам 15 про макс 256, 89 АКБ, 49000" }, sender: { user_id: 15, name: "Иван" }, recipient: { chat_id: 15 } },
      }),
    }).then((response) => response.json());
    assert.equal(addPress.handled, true);
    assert.equal(addPress.draftIds, undefined);

    const owner = await fetch(`${base}/api/owner/dashboard`);
    assert.equal(owner.status, 401);
  });
});
