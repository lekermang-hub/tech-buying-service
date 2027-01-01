import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createMarketServer } from "../src/server.mjs";

test("сервер регистрирует продавца, публикует лот и не считает чек оплатой", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const health = await fetch(`${base}/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.published, false);

    const html = await fetch(`${base}/`).then((r) => r.text());
    assert.match(html, /MARKET PRO/);

    const registered = await fetch(`${base}/api/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Тест Скупка", role: "buyer_shop", city: "Калуга" }),
    }).then((r) => r.json());
    assert.equal(registered.ok, true);

    const draft = await fetch(`${base}/api/draft`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${registered.sessionId}` },
      body: JSON.stringify({ text: "Продам 15 про макс 256, 89 АКБ, 49000" }),
    }).then((r) => r.json());
    assert.equal(draft.ok, true);

    const published = await fetch(`${base}/api/publish`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${registered.sessionId}` },
      body: JSON.stringify({ draftIds: draft.drafts.map((d) => d.id) }),
    }).then((r) => r.json());
    assert.equal(published.listings[0].status, "priority");

    const invoice = await fetch(`${base}/api/invoice`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${registered.sessionId}` },
      body: JSON.stringify({ tariff: "PRO" }),
    }).then((r) => r.json());
    const receipt = await fetch(`${base}/api/receipt`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${registered.sessionId}` },
      body: JSON.stringify({ invoiceId: invoice.invoice.id, receiptText: "операция 777 сумма 500" }),
    }).then((r) => r.json());
    assert.equal(receipt.activated, false);

    const denied = await fetch(`${base}/api/owner/dashboard`).then((r) => r.json());
    assert.equal(denied.ok, false);

    const dash = await fetch(`${base}/api/owner/dashboard`, { headers: { authorization: "Bearer owner-test" } }).then((r) => r.json());
    assert.equal(dash.ok, true);
    assert.equal(dash.priority.length, 1);
  } finally {
    server.close();
  }
});

test("список из одной строки сохраняет цену из отдельного поля", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-bulk-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, { headers: { "content-type": "application/json", ...(options.headers || {}) }, ...options }).then((r) => r.json());
  try {
    const seller = await json("/api/register", { method: "POST", body: JSON.stringify({ name: "Перекуп", role: "reseller", city: "Калуга" }) });
    const bulk = await json("/api/bulk", {
      method: "POST",
      headers: { authorization: `Bearer ${seller.sessionId}` },
      body: JSON.stringify({ text: "Samsung A54 хорошее", price: "35 000", condition: "хорошее", source: "csv", photos: ["data:image/jpeg;base64,/9j/4AAQ"] }),
    });
    assert.equal(bulk.ok, true);
    assert.equal(bulk.drafts[0].price, 35000);
    assert.equal(bulk.drafts[0].condition, "хорошее");
    assert.equal(bulk.drafts[0].photos.length, 1);
  } finally {
    server.close();
  }
});

test("сервер отдаёт избранное, аукцион, расход и закрывает модерацию оператору", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-trade-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, { headers: { "content-type": "application/json", ...(options.headers || {}) }, ...options }).then((r) => r.json());
  try {
    const seller = await json("/api/register", { method: "POST", body: JSON.stringify({ accountType: "seller", name: "Иван", city: "Калуга" }) });
    const buyer = await json("/api/register", { method: "POST", body: JSON.stringify({ name: "Скупка", role: "buyer_shop", city: "Калуга" }) });
    const draft = await json("/api/draft", { method: "POST", headers: { authorization: `Bearer ${seller.sessionId}` }, body: JSON.stringify({ text: "Продам iPhone 13 128 хорошее 35000", condition: "хорошее" }) });
    const published = await json("/api/publish", { method: "POST", headers: { authorization: `Bearer ${seller.sessionId}` }, body: JSON.stringify({ draftIds: draft.drafts.map((d) => d.id), priorityBuyout: false }) });
    const listingId = published.listings[0].id;
    const fav = await json("/api/favorite", { method: "POST", headers: { authorization: `Bearer ${buyer.sessionId}` }, body: JSON.stringify({ listingId }) });
    assert.equal(fav.ok, true);
    const auction = await json("/api/auction", { method: "POST", headers: { authorization: `Bearer ${seller.sessionId}` }, body: JSON.stringify({ listingId, hours: 2 }) });
    assert.equal(auction.ok, true);
    const expense = await json("/api/owner/expense", { method: "POST", headers: { authorization: "Bearer owner-test" }, body: JSON.stringify({ amountRub: 900, note: "проверка" }) });
    assert.equal(expense.ok, true);
    const dash = await json("/api/owner/dashboard", { headers: { authorization: "Bearer owner-test" } });
    assert.equal(dash.expensesRub, 900);
    const employee = await json("/api/owner/employee", { method: "POST", headers: { authorization: "Bearer owner-test" }, body: JSON.stringify({ name: "Оператор", staffRole: "operator" }) });
    const login = await json("/api/staff/login", { method: "POST", body: JSON.stringify({ code: employee.employee.accessCode }) });
    const denied = await json("/api/staff/moderate", { method: "POST", headers: { authorization: `Bearer ${login.session}` }, body: JSON.stringify({ userId: seller.user.id, action: "warn", reason: "тест" }) });
    assert.equal(denied.ok, false);
    const health = await json("/health");
    assert.equal(health.published, false);
  } finally {
    server.close();
  }
});
