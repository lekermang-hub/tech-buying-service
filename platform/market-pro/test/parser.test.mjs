import assert from "node:assert/strict";
import test from "node:test";
import { parseCsv, parseListingLine, parseNaturalCommand, readListingPrice } from "../src/parser.mjs";

test("разбирает живую фразу продавца без выдуманных дефектов", () => {
  const item = parseListingLine("Продам 15 про макс 256, 89 АКБ, 49000");
  assert.equal(item.model, "iPhone 15 Pro Max");
  assert.equal(item.storageGb, 256);
  assert.equal(item.battery, 89);
  assert.equal(item.price, 49000);
  assert.equal(item.defects, "");
  assert.equal(item.invented, false);
});

test("массовый список и CSV дают отдельные черновики", () => {
  const cmd = parseNaturalCommand("iPhone 13 128 35000\nSamsung S23 42000");
  assert.equal(cmd.items.length, 2);
  const rows = parseCsv("название,цена,город\niPhone 14 128,39000,Калуга");
  assert.equal(rows[0].price, 39000);
  assert.equal(rows[0].city, "Калуга");
});

test("оптовая партия и количество читаются из фразы", () => {
  const item = parseListingLine("Продам iPhone 13 128 хорошее 10 шт 35000 опт");
  assert.equal(item.qty, 10);
  assert.equal(item.wholesale, true);
  assert.equal(item.condition, "хорошее");
});

test("карточка сохраняет точную модель, а не только бренд", () => {
  assert.equal(parseListingLine("Редми 12").title, "Редми 12");
  assert.equal(parseListingLine("Редми 12").model, "Xiaomi");
  assert.equal(parseListingLine("Продам Samsung Z Fold 5 хорошее 70000").title, "Samsung Z Fold 5");
  assert.equal(parseListingLine("iPhone 13 128").title, "iPhone 13 128 ГБ");
});

test("Samsung Ultra разных написаний получает одно поколение", () => {
  assert.equal(parseListingLine("Samsung S23 Ultra").model, "Samsung S23 Ultra");
  assert.equal(parseListingLine("Galaxy S23 Ultra").model, "Samsung S23 Ultra");
  assert.equal(parseListingLine("Самсунг S23 Ultra").model, "Samsung S23 Ultra");
  assert.equal(parseListingLine("Samsung S24 Ultra").model, "Samsung S24 Ultra");
  assert.equal(parseListingLine("Самсунг S23 Ультра").model, "Samsung S23 Ultra");
  assert.equal(parseListingLine("S23Ultra").model, "Samsung S23 Ultra");
});

test("iPhone 12 Pro не смешивается с обычным iPhone 12", () => {
  assert.equal(parseListingLine("iPhone 12 Pro 128").model, "iPhone 12 Pro");
  assert.equal(parseListingLine("iPhone 12 128").model, "iPhone 12");
  assert.equal(parseListingLine("айфон 12 просто").model, "iPhone 12");
  assert.equal(parseListingLine("iPhone 12 problem").model, "iPhone 12");
});

test("название карточки не повторяет память, город и цену", () => {
  assert.equal(parseListingLine("Redmi 12 128 хорошее 11000").title, "Redmi 12 128 ГБ");
  assert.equal(parseListingLine("Samsung A54 128 гб Калуга хорошее 18000").title, "Samsung A54 128 ГБ");
  assert.equal(parseListingLine("Samsung A54 35.000 хорошее").title, "Samsung A54");
  assert.equal(parseListingLine("Samsung A54 35.000 хорошее").price, 35000);
  assert.equal(parseListingLine("Samsung A54 35 000 хорошее").title, "Samsung A54");
  assert.equal(parseListingLine("Samsung A54 35,000 хорошее").title, "Samsung A54");
  assert.equal(parseListingLine("Samsung A54 35 000 хорошее").price, 35000);
  assert.equal(parseListingLine("MacBook Air новое 62000").title, "MacBook Air");
  assert.equal(parseListingLine("Samsung A54 АКБ хорошее 18000").title, "Samsung A54");
  assert.equal(parseListingLine("Samsung A54 89 АКБ хорошее 18000").title, "Samsung A54");
  assert.equal(parseListingLine("Samsung Z Fold 5 100 000").title, "Samsung Z Fold 5");
  assert.equal(parseListingLine("Samsung Z Fold 5 100 000").price, 100000);
  assert.equal(parseListingLine("MacBook Pro 1 500 000").price, 1500000);
  assert.equal(parseListingLine("Samsung 1 000 000").price, 1000000);
  assert.equal(parseListingLine("MacBook Air 90 000").price, 90000);
  assert.equal(parseListingLine("MacBook Air 13 90 000").price, 90000);
  assert.equal(parseListingLine("MacBook Air 13 100.000").price, 100000);
  assert.equal(parseListingLine("iPad Pro 11 80 000").price, 80000);
  assert.equal(parseListingLine("Redmi Note 12 100%").price, null);
  assert.equal(parseListingLine("Redmi Note 12 100%").title, "Redmi Note 12");
  assert.equal(parseListingLine("Samsung Z Fold 5 200 000 128").price, 200000);
  assert.equal(parseListingLine("Samsung Z Fold 5 200 000 128").title, "Samsung Z Fold 5 128 ГБ");
  assert.equal(parseListingLine("Fold 1 200 000 128").price, 200000);
  assert.equal(parseListingLine("Fold 1 200 000 128").title, "Fold 1 128 ГБ");
  assert.equal(parseListingLine("Honor 8 12 000").title, "Honor 8");
  assert.equal(parseListingLine("MacBook Air 13 90 000 256").price, 90000);
  assert.equal(parseListingLine("MacBook Pro 1 500 000").price, 1500000);
});

test("цена с разделителем тысяч читается целиком", () => {
  assert.equal(readListingPrice("35.000"), 35000);
  assert.equal(readListingPrice("35,000"), 35000);
  assert.equal(readListingPrice("35 000"), 35000);
  assert.equal(readListingPrice("35000"), 35000);
  assert.equal(readListingPrice("35"), null);
  assert.equal(readListingPrice("2.500.000"), null);
  assert.equal(readListingPrice("0.099"), null);
});

test("команда снижения цен требует подтверждения", () => {
  const cmd = parseNaturalCommand("Снизь цены на все Samsung на 1000 рублей");
  assert.equal(cmd.intent, "reprice");
  assert.equal(cmd.deltaRub, -1000);
  assert.equal(cmd.needsConfirm, true);
});
