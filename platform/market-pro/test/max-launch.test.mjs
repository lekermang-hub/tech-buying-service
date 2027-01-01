import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parseLaunch } from "../src/launch.mjs";
import { createMarketServer } from "../src/server.mjs";

test("ссылка MAX открывает карточку, полку и каталог Калуги", () => {
  assert.deepEqual(parseLaunch("lot_lst_abc123"), { view: "lot", previewSeen: true, listingId: "lst_abc123" });
  assert.deepEqual(parseLaunch("shelf_centr"), { view: "shelf", previewSeen: true, shopSlug: "centr" });
  assert.equal(parseLaunch("shop_iphone-15").view, "retail");
  assert.equal(parseLaunch("shop_iphone-15").retailCategory, "iphone-15");
  assert.equal(parseLaunch("shop").view, "retail");
  assert.equal(parseLaunch("item_42").itemId, "42");
  assert.equal(parseLaunch("sellers").entry, "seller");
});

test("карточка открывается по номеру и по ссылке MAX", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "market-pro-launch-"));
  const server = createMarketServer({ dataDir, ownerToken: "owner-test", publicBaseUrl: "" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const json = (pathName, options = {}) => fetch(`${base}${pathName}`, {
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  }).then((response) => response.json());
  try {
    const seller = await json("/api/register", { method: "POST", body: JSON.stringify({ accountType: "seller", name: "Иван", city: "Калуга" }) });
    const draft = await json("/api/draft", {
      method: "POST",
      headers: { authorization: `Bearer ${seller.sessionId}` },
      body: JSON.stringify({ text: "Продам iPhone 13 128 хорошее 35000", condition: "хорошее" }),
    });
    const published = await json("/api/publish", {
      method: "POST",
      headers: { authorization: `Bearer ${seller.sessionId}` },
      body: JSON.stringify({ draftIds: draft.drafts.map((item) => item.id), priorityBuyout: false }),
    });
    const listing = published.listings[0];
    const byId = await json(`/api/listing/${listing.id}`);
    const byNumber = await json(`/api/listing/${listing.number}`);
    const pack = await json(`/api/share-listing?listingId=${listing.id}`);
    const page = await fetch(`${base}/?startapp=lot_${listing.id}`).then((response) => response.text());
    assert.equal(byId.listing.id, listing.id);
    assert.equal(byNumber.listing.id, listing.id);
    assert.match(pack.startapp, new RegExp(`startapp=lot_${listing.id}$`));
    assert.match(page, /launch\.js/);
  } finally {
    server.close();
  }
});
