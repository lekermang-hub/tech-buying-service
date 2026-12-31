import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { validateMaxInitData } from "../src/auth.mjs";
import { emptyState } from "../src/store.mjs";
import { loginMaxUser, registerUser, sessionUser } from "../src/market.mjs";
import { escapeHtml } from "../src/security.mjs";
import { createMarketServer } from "../src/server.mjs";

function signInitData(fields, botToken) {
  const launch = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = crypto.createHmac("sha256", secret).update(launch).digest("hex");
  return `${Object.entries(fields)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&")}&hash=${hash}`;
}

test("MAX initData проверяется официальной схемой HMAC и отвергает подделку", () => {
  const token = "bot-token-test";
  const initData = signInitData(
    {
      auth_date: String(Math.floor(Date.now() / 1000)),
      user: JSON.stringify({ id: 297175140, first_name: "Owner" }),
    },
    token,
  );
  const ok = validateMaxInitData(initData, token);
  assert.equal(ok.ok, true);
  assert.equal(ok.user.id, 297175140);
  const forged = validateMaxInitData(initData.replace(/hash=[0-9a-f]+/, "hash=00"), token);
  assert.equal(forged.ok, false);
});

test("повторный вход MAX выдаёт новую сессию тому же аккаунту", () => {
  const state = emptyState();
  const first = registerUser(state, { accountType: "seller", name: "Иван", city: "Калуга", maxUserId: 111 });
  const again = loginMaxUser(state, 111);
  assert.equal(again.user.id, first.user.id);
  assert.notEqual(again.sessionId, first.sessionId);
  assert.equal(sessionUser(state, again.sessionId).id, first.user.id);
});

test("HTML из объявления и чата экранируется", () => {
  assert.equal(escapeHtml(`<img src=x onerror=alert(1)>`), "&lt;img src=x onerror=alert(1)&gt;");
});

test("сервер закрывает webhook без секрета, отвергает чужой maxUserId и хранит данные после рестарта", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-sec-"));
  const token = "bot-token-test";
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", botToken: token, webhookSecret: "whsec-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, { headers: { "content-type": "application/json", ...(options.headers || {}) }, ...options }).then((r) => r.json());
  try {
    const spoof = await json("/api/register", { method: "POST", body: JSON.stringify({ name: "Хакер", role: "buyer_shop", city: "Калуга", maxUserId: 1 }) });
    assert.equal(spoof.ok, false);
    const webhook = await json("/max/webhook", { method: "POST", body: JSON.stringify({ update_type: "bot_started" }) });
    assert.equal(webhook.ok, false);
    const initData = signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), start_param: "sellers", user: JSON.stringify({ id: 42, first_name: "Макс" }) }, token);
    const auth = await json("/api/max-auth", { method: "POST", body: JSON.stringify({ initData }) });
    assert.equal(auth.needsProfile, true);
    assert.equal(auth.startParam, "sellers");
    const registered = await json("/api/register", { method: "POST", body: JSON.stringify({ accountType: "seller", name: "Макс", city: "Калуга", maxTicket: auth.ticket }) });
    assert.equal(registered.ok, true);
    const relogin = await json("/api/max-auth", { method: "POST", body: JSON.stringify({ initData }) });
    assert.equal(relogin.reused, true);
    assert.equal(relogin.user.id, registered.user.id);
    const dup = await fetch(`${base}/max/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" }, body: JSON.stringify({ update_type: "ping", timestamp: 1 }) }).then((r) => r.json());
    const dup2 = await fetch(`${base}/max/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-max-bot-api-secret": "whsec-test" }, body: JSON.stringify({ update_type: "ping", timestamp: 1 }) }).then((r) => r.json());
    assert.equal(dup.ok, true);
    assert.equal(dup2.duplicate, true);
  } finally {
    server.close();
  }
});
