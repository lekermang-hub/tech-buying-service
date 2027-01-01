import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createMarketServer } from "../src/server.mjs";

test("MARKET PRO отдаёт свою тему и кнопку музыки в мини-приложении", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-music-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(`${base}/`).then((response) => response.text());
    assert.match(page, /id="musicBtn"/);
    const css = await fetch(`${base}/app.css`).then((response) => response.text());
    assert.match(css, /@media \(max-width: 560px\)[\s\S]*\.music-word \{ display: none; \}/);
    assert.match(page, /\/music\.js/);
    assert.match(page, /Включить музыку/);

    const script = await fetch(`${base}/music.js`);
    assert.equal(script.status, 200);
    assert.match(script.headers.get("content-type") || "", /javascript/);
    const source = await script.text();
    assert.match(source, /\/assets\/vitrina-market\.mp3/);
    assert.match(source, /audio\.loop = true/);

    const head = await fetch(`${base}/assets/vitrina-market.mp3`, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-type"), "audio/mpeg");

    const full = await fetch(`${base}/assets/vitrina-market.mp3`);
    assert.equal(full.status, 200);
    assert.equal(full.headers.get("content-type"), "audio/mpeg");
    assert.match(full.headers.get("content-security-policy") || "", /media-src 'self'/);
    const bytes = Buffer.from(await full.arrayBuffer());
    assert.ok(bytes.length > 100000);
    assert.equal(bytes.subarray(0, 3).toString("ascii") === "ID3" || bytes[0] === 0xff, true);

    const partial = await fetch(`${base}/assets/vitrina-market.mp3`, { headers: { range: "bytes=0-15" } });
    assert.equal(partial.status, 206);
    assert.equal(partial.headers.get("content-type"), "audio/mpeg");
    assert.equal(partial.headers.get("content-range"), `bytes 0-15/${bytes.length}`);
    assert.equal((await partial.arrayBuffer()).byteLength, 16);
  } finally {
    server.close();
  }
});
