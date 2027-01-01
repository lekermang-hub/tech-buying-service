import assert from "node:assert/strict";
import test from "node:test";
import { categoryFamily, mapRetailCategory, parsePriceLine, parsePriceMessage, productKey } from "../src/retail-parse.mjs";
import { applyPrice, retailFromSupplier } from "../src/price-engine.mjs";
import { applyRetailImport, createRetailOrder, ensureRetailState, listRetailCatalog, publicRetailProduct, updateRetailOrder } from "../src/retail.mjs";
import { emptyState } from "../src/store.mjs";
import { isCompletePriceMessage } from "../src/retail-import.mjs";

test("парсер не выдумывает цену и не склеивает варианты", () => {
  const black = parsePriceLine("🇪🇺 13 128 Midnight - 43000 ✅", { category: "iPhone 11/12/13/14", updatedAt: "2026-01-07T08:00:00.000Z" });
  const blue = parsePriceLine("🇪🇺 13 128 Blue - 43100 🚗", { category: "iPhone 11/12/13/14" });
  const ask = parsePriceLine("15 256 Green- Цену уточняйте✅", { category: "iPhone 15/+/PRO/MAX" });
  const dual = parsePriceLine("11 128 Black - 40000 / 42200", { category: "iPhone 11/12/13/14" });
  assert.equal(black.supplierPrice, 43000);
  assert.equal(black.stock, "supplier");
  assert.equal(black.region, "EU");
  assert.equal(black.storage, "128GB");
  assert.equal(black.color, "midnight");
  assert.equal(blue.stock, "preorder");
  assert.notEqual(productKey(black), productKey(blue));
  assert.equal(ask.askPrice, true);
  assert.equal(ask.supplierPrice, null);
  assert.equal(dual.supplierPrice, 40000);
  const garmin = parsePriceLine("🇺🇸 010-02256-01 — Garmin eTrex 22x TopoActive Europe - 19600 🚗", { category: "Garmin" });
  const sony = parsePriceLine("Sony WH-1000XM5 Black - 25000 🚗", { category: "Наушники" });
  const xiaomi = parsePriceLine("🇨🇳 Redmi Note 17 Pro 5G 8/512 Purple - 25000 🚗", { category: "Xiaomi/Redmi" });
  const pencilVac = parsePriceLine("Dyson PencilVac SV50 FF MTBK Matte Black — Micro Fluffy - 40000 🚗", { category: "Dyson" });
  assert.equal(garmin.model.includes("eTrex"), true);
  assert.equal(garmin.supplierPrice, 19600);
  assert.equal(sony.model.includes("WH-1000XM5"), true);
  assert.equal(xiaomi.category, "redmi");
  assert.equal(pencilVac.category, "dyson");
  assert.equal(categoryFamily("Dyson"), "dyson");
  assert.equal(categoryFamily("Garmin"), "garmin");
  assert.equal(categoryFamily("Samsung"), "samsung-a-family");
  assert.equal(categoryFamily("Samsung A-M"), "samsung-a-family");
  assert.equal(mapRetailCategory("Наушники", "Huawei FreeClip 2 Black"), "headphones");
});

test("наценка +3000 применяется один раз от закупочной цены", () => {
  assert.equal(retailFromSupplier(18400), 21400);
  assert.equal(retailFromSupplier(85600), 88600);
  assert.equal(retailFromSupplier(132600), 135600);
  const once = applyPrice({ id: "1", supplierPrice: 18400, askPrice: false });
  const twice = applyPrice({ ...once, supplierPrice: 18400 });
  assert.equal(once.retailPrice, 21400);
  assert.equal(twice.retailPrice, 21400);
  const updated = applyPrice({ ...once, supplierPrice: 19000 });
  assert.equal(updated.retailPrice, 22000);
});

test("публичный каталог скрывает закупку и не показывает пустые категории как заполненные", () => {
  const state = emptyState();
  applyRetailImport(state, [
    parsePriceLine("🇪🇺 HD07 Fuchsia/Nickel (без кейса) - 40000 🚗", { category: "Dyson", updatedAt: new Date().toISOString() }),
    parsePriceLine("🇪🇺 13 128 Midnight - 43000 ✅", { category: "iPhone 11/12/13/14", updatedAt: new Date().toISOString() }),
    parsePriceLine("iPhone 17 Pro 256 Black - 110000 ✅", { category: "iPhone 17/AIR/PRO/MAX", updatedAt: new Date().toISOString() }),
    parsePriceLine("iPhone 17 Pro 512 White - 120000 ✅", { category: "iPhone 17/AIR/PRO/MAX", updatedAt: new Date().toISOString() }),
    parsePriceLine("iPhone 17 256 Blue - 90000 ✅", { category: "iPhone 17/AIR/PRO/MAX", updatedAt: new Date().toISOString() }),
  ], { latestAt: new Date().toISOString() });
  const catalog = listRetailCatalog(state);
  assert.equal(catalog.total, 5);
  assert.equal(catalog.categories[0].id, "iphone-17");
  assert.equal(catalog.categories[1].id, "iphone-11-14");
  assert.equal(catalog.items[0].category, "iphone-17");
  assert.equal(String(catalog.items[0].title).includes("17"), true);
  const leading = listRetailCatalog(state, { limit: 3 });
  assert.equal(leading.items.length, 3);
  assert.equal(leading.items.every((item) => item.category === "iphone-17"), true);
  const shortPage = listRetailCatalog(state, { limit: 3, spread: "1" });
  assert.equal(shortPage.items.length, 3);
  assert.equal(shortPage.items[0].category, "iphone-17");
  assert.equal(shortPage.items.some((item) => item.brand === "Dyson"), true);
  assert.equal(shortPage.total, 5);
  assert.ok(catalog.categories.every((item) => item.count > 0));
  assert.ok(catalog.categories.every((item) => item.cover));
  assert.notEqual(catalog.categories.find((item) => item.id === "iphone-11-14").cover, catalog.categories.find((item) => item.id === "dyson").cover);
  assert.ok(!catalog.categories.some((item) => item.id === "iphone-18"));
  const raw = JSON.stringify(catalog);
  assert.equal(raw.includes("supplierPrice"), false);
  assert.equal(raw.includes("danel"), false);
  assert.equal(catalog.items.find((item) => item.storage === "128GB").retailPrice, 46000);
  assert.equal(catalog.items.find((item) => item.brand === "Dyson").retailPrice, 43000);
  const iphone = catalog.items.find((item) => item.storage === "128GB");
  const dyson = catalog.items.find((item) => item.brand === "Dyson");
  assert.equal(iphone.photos[0], "/assets/cat-apple-vivid.jpg");
  assert.equal(dyson.photos[0], "/assets/cat-dyson-vivid.jpg");
  assert.equal(iphone.photoNote.includes("заглушка"), true);
  const filtered = listRetailCatalog(state, { brand: "Dyson", stock: "preorder" });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].brand, "Dyson");
  assert.ok(filtered.facets.brands.includes("Apple") || filtered.facets.brands.includes("Dyson"));
  assert.equal(JSON.stringify(filtered).includes("supplierPrice"), false);
});

test("заказ сохраняет имя, телефон, Калугу и замораживает цену", () => {
  const state = emptyState();
  const now = Date.now();
  applyRetailImport(state, [
    parsePriceLine("🇪🇺 13 128 Midnight - 43000 ✅", { category: "iPhone 11/12/13/14", updatedAt: new Date(now).toISOString() }),
  ], { latestAt: new Date(now).toISOString() });
  const product = Object.values(state.retail.products)[0];
  const denied = createRetailOrder(state, { productId: product.id, name: "Анна", phone: "+7900", city: "Калуга" }, now);
  assert.equal(denied.ok, false);
  const created = createRetailOrder(state, { productId: product.id, name: "Анна", phone: "+79001112233", city: "Калуга", consent: true }, now);
  assert.equal(created.ok, true);
  assert.equal(created.order.city, "Калуга");
  assert.equal(created.order.retailPrice, 46000);
  const stored = state.retail.orders[created.order.id];
  assert.equal(stored.supplierPriceAtOrder, 43000);
  product.supplierPrice = 45000;
  product.retailPrice = 48000;
  const confirm = updateRetailOrder(state, stored.id, "confirmed", now);
  assert.equal(confirm.ok, false);
  assert.equal(state.retail.orders[created.order.id].retailPriceAtOrder, 46000);
  const pub = JSON.stringify(created.order);
  assert.equal(pub.includes("43000"), false);
});

test("устаревшая цена не оформляется без повторной проверки", () => {
  const state = emptyState();
  applyRetailImport(state, [
    parsePriceLine("🇪🇺 13 128 Midnight - 43000 ✅", { category: "iPhone 11/12/13/14", updatedAt: "2026-01-07T08:00:00.000Z" }),
  ], { latestAt: "2026-01-07T08:00:00.000Z" });
  const product = Object.values(ensureRetailState(state).products)[0];
  const pub = publicRetailProduct(state.retail, product, Date.parse("2026-12-31T12:00:00.000Z"));
  assert.equal(pub.stale, true);
  assert.equal(pub.retailPrice, null);
  const blocked = createRetailOrder(state, { productId: product.id, name: "Анна", phone: "+7900", consent: true }, Date.parse("2026-12-31T12:00:00.000Z"));
  assert.equal(blocked.code, "stale_price");
});

test("неполная выгрузка не считается полным прайсом", () => {
  assert.equal(isCompletePriceMessage("Категория: Honor<br>Honor 200 - 21600 ✅<br><strong>PIXEL</strong>"), false);
  assert.equal(isCompletePriceMessage("Категория: Dyson<br>HD07 Fuchsia - 40000 🚗"), true);
  const pack = parsePriceMessage("Категория: iPhone 16<br>16e 128 Black - 46200 ✅<br>16e 128 White - 43400 ✅<br>16 128 Black - 54400 ✅");
  assert.equal(pack.items.length, 3);
});
