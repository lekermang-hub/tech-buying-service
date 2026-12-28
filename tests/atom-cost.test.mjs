import test from "node:test";
import assert from "node:assert/strict";
import { CostLedger } from "../src/atom/cost/CostLedger.ts";
import { RequestGuard } from "../src/atom/cost/RequestGuard.ts";
import { estimateVoiceMinutes } from "../src/atom/cost/estimate.ts";
import { askSite } from "../src/atom/site.ts";

function memStore() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
}

test("повторный одинаковый in-flight запрос не уходит второй раз", async () => {
  let calls = 0;
  const ledger = new CostLedger(memStore());
  const guard = new RequestGuard({
    ledger,
    fetchImpl: async () => {
      calls++;
      await new Promise((ok) => setTimeout(ok, 20));
      return new Response(JSON.stringify({ text: "ok" }), { status: 200 });
    },
  });
  const init = { method: "POST", body: "{}" };
  const opts = { kind: "ask", key: "same", timeoutMs: 1000 };
  const [a, b] = await Promise.all([guard.send("/api/atom/ask", init, opts), guard.send("/api/atom/ask", init, opts)]);
  assert.equal(calls, 1);
  assert.equal(await a.json().then((x) => x.text), "ok");
  assert.equal(await b.json().then((x) => x.text), "ok");
  assert.equal(ledger.snapshot().duplicatesPrevented, 1);
  assert.equal(ledger.snapshot().counts.ask, 1);
  assert.equal(ledger.snapshot().cost.ask, "unknown");
});

test("request id уходит в заголовок, тело TTS не меняет голос", async () => {
  let seen;
  const guard = new RequestGuard({
    ledger: new CostLedger(memStore()),
    fetchImpl: async (_url, init) => {
      seen = init;
      return new Response("audio", { status: 200 });
    },
  });
  await guard.send(
    "/api/atom/tts",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "Открываю." }) },
    { kind: "tts", key: "tts1", requestId: "tts-test-1", timeoutMs: 1000, chars: 9 },
  );
  assert.equal(new Headers(seen.headers).get("X-Atom-Request-Id"), "tts-test-1");
  assert.deepEqual(JSON.parse(seen.body), { text: "Открываю." });
});

test("circuit breaker открывается после повторных ошибок", async () => {
  const guard = new RequestGuard({
    ledger: new CostLedger(memStore()),
    fetchImpl: async () => new Response("no", { status: 500 }),
  });
  for (let i = 0; i < 4; i++) {
    const response = await guard.send("/api/atom/ask", { method: "POST" }, { kind: "ask", key: "k" + i, timeoutMs: 1000 });
    assert.equal(response.ok, false);
  }
  await assert.rejects(
    () => guard.send("/api/atom/ask", { method: "POST" }, { kind: "ask", key: "k-open", timeoutMs: 1000 }),
    /circuit-open/,
  );
});

test("лимит запросов и потолок повторов не дают бесконечный цикл", async () => {
  let calls = 0;
  const guard = new RequestGuard({
    ledger: new CostLedger(memStore()),
    fetchImpl: async (url) => {
      calls++;
      if (String(url).includes("/stt")) return new Response("no", { status: 503 });
      return new Response("ok", { status: 200 });
    },
  });
  await guard.send("/api/atom/stt", { method: "POST" }, { kind: "stt", key: "retry", timeoutMs: 1000, retries: 9 });
  assert.equal(calls, 2);
  for (let i = 0; i < 20; i++) {
    await guard.send("/api/atom/ask", { method: "POST" }, { kind: "ask", key: "r" + i, timeoutMs: 1000 });
  }
  await assert.rejects(
    () => guard.send("/api/atom/ask", { method: "POST" }, { kind: "ask", key: "overflow", timeoutMs: 1000 }),
    /rate-limit/,
  );
});

test("оценка 1/10/30/60 минут блокирует стоимость без id модели", () => {
  for (const minutes of [1, 10, 30, 60]) {
    const row = estimateVoiceMinutes(minutes);
    assert.equal(row.turns, minutes * 3);
    assert.equal(row.ttsChars, minutes * 3 * 140);
    assert.equal(row.stt, "BLOCKED");
    assert.equal(row.ask, "BLOCKED");
    assert.equal(row.tts, "BLOCKED");
  }
});

test("askSite передаёт X-Atom-Request-Id и сохраняет history", async (t) => {
  Object.defineProperty(globalThis, "location", { value: { pathname: "/staff" }, configurable: true });
  t.after(() => delete globalThis.location);
  t.mock.method(globalThis, "fetch", async (url, opt) => {
    assert.equal(url, "/api/atom/ask");
    assert.equal(typeof new Headers(opt.headers).get("X-Atom-Request-Id"), "string");
    assert.deepEqual(JSON.parse(opt.body).history, [{ role: "user", content: "Привет" }]);
    return Response.json({ text: "Привет!" });
  });
  const text = await askSite([{ role: "user", text: "Привет" }], { section: "Кабинет" }, new AbortController().signal);
  assert.equal(text, "Привет!");
});
