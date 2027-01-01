import assert from "node:assert/strict";
import test from "node:test";
import zlib from "node:zlib";
import { emptyState } from "../src/store.mjs";
import { advanceDeal, confirmDrafts, createDraftFromText, registerUser, reserveListing } from "../src/market.mjs";
import { addReview, evaluateListing, matchWantsForListing, priceGuide, updateProfile } from "../src/ops.mjs";
import { parseXlsx } from "../src/xlsx.mjs";

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function makeZip(files) {
  const chunks = [];
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text);
    const compressed = zlib.deflateRawSync(data);
    const nameBuf = Buffer.from(name);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(8, 8);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(nameBuf.length, 26);
    chunks.push(header, nameBuf, compressed);
  }
  return Buffer.concat(chunks);
}

test("оценщик не выдумывает дефекты и опирается на похожие лоты", () => {
  const state = emptyState();
  const seller = registerUser(state, { name: "A", role: "reseller", city: "Калуга" }).user;
  const first = createDraftFromText(state, seller, "Продам iPhone 13 128 35000");
  const published = confirmDrafts(state, seller, [first.drafts[0].id], { priorityBuyout: false });
  published.listings[0].status = "sold";
  const second = createDraftFromText(state, seller, "Продам iPhone 13 128 33000");
  const next = confirmDrafts(state, seller, [second.drafts[0].id], { priorityBuyout: false });
  const evaled = evaluateListing(state, next.listings[0]);
  assert.equal(evaled.invented, false);
  assert.equal(evaled.marketPrice, 35000);
  assert.ok(evaled.notes.some((n) => n.includes("не додумывает")));
});

test("ориентир цены берёт только живые объявления той же модели", () => {
  const state = emptyState();
  const seller = registerUser(state, { name: "A", role: "reseller", city: "Калуга" }).user;
  const empty = priceGuide(state, "айфон 13 128");
  assert.equal(empty.invented, false);
  assert.equal(empty.count, 0);
  assert.equal(empty.minPrice, null);
  const first = createDraftFromText(state, seller, "Продам iPhone 13 128 хорошее 35000");
  confirmDrafts(state, seller, [first.drafts[0].id], { priorityBuyout: false });
  const second = createDraftFromText(state, seller, "Продам iPhone 13 128 хорошее 31000");
  confirmDrafts(state, seller, [second.drafts[0].id], { priorityBuyout: false });
  const pro = createDraftFromText(state, seller, "Продам iPhone 13 Pro 128 хорошее 50000");
  confirmDrafts(state, seller, [pro.drafts[0].id], { priorityBuyout: false });
  const guide = priceGuide(state, "Продам айфон 13 128");
  assert.equal(guide.invented, false);
  assert.equal(guide.count, 2);
  assert.match(guide.message, /2 похожих объявления/);
  assert.equal(guide.minPrice, 31000);
  assert.equal(guide.maxPrice, 35000);
  assert.equal(guide.samples.some((item) => item.price === 50000), false);
  const plain = createDraftFromText(state, seller, "Продам iPhone 12 128 хорошее 25000");
  confirmDrafts(state, seller, [plain.drafts[0].id], { priorityBuyout: false });
  const pro12 = createDraftFromText(state, seller, "Продам iPhone 12 Pro 128 хорошее 40000");
  confirmDrafts(state, seller, [pro12.drafts[0].id], { priorityBuyout: false });
  const guide12 = priceGuide(state, "iPhone 12 Pro 128");
  assert.equal(guide12.count, 1);
  assert.equal(guide12.minPrice, 40000);
  const samsungA = createDraftFromText(state, seller, "Продам Samsung A54 128 хорошее 18000");
  confirmDrafts(state, seller, [samsungA.drafts[0].id], { priorityBuyout: false });
  const samsungS = createDraftFromText(state, seller, "Продам Samsung S23 128 хорошее 42000");
  confirmDrafts(state, seller, [samsungS.drafts[0].id], { priorityBuyout: false });
  const samsungGuide = priceGuide(state, "Samsung A54 128");
  assert.equal(samsungGuide.count, 1);
  assert.equal(samsungGuide.minPrice, 18000);
  const wide = priceGuide(state, "Samsung");
  assert.equal(wide.count, 0);
  assert.equal(wide.minPrice, null);
  const nearby = createDraftFromText(state, seller, "Продам Samsung A5 128 хорошее 9000");
  confirmDrafts(state, seller, [nearby.drafts[0].id], { priorityBuyout: false });
  const a5 = priceGuide(state, "Samsung A5 Тула среднее 128 GB");
  assert.equal(a5.count, 1);
  assert.equal(a5.minPrice, 9000);
  const ipad = priceGuide(state, "iPad");
  assert.equal(ipad.count, 0);
  const fold = createDraftFromText(state, seller, "Продам Samsung Z Fold 5 хорошее 70000");
  confirmDrafts(state, seller, [fold.drafts[0].id], { priorityBuyout: false });
  const flip = createDraftFromText(state, seller, "Продам Samsung Z Flip 5 хорошее 45000");
  confirmDrafts(state, seller, [flip.drafts[0].id], { priorityBuyout: false });
  const foldGuide = priceGuide(state, "Samsung Z Fold 5");
  assert.equal(foldGuide.count, 1);
  assert.equal(foldGuide.minPrice, 70000);
  const spaced = createDraftFromText(state, seller, "Продам Samsung S23 128 хорошее 39000");
  confirmDrafts(state, seller, [spaced.drafts[0].id], { priorityBuyout: false });
  const spacedGuide = priceGuide(state, "Samsung S 23");
  assert.equal(spacedGuide.count, 2);
  assert.equal(spacedGuide.minPrice, 39000);
  assert.equal(spacedGuide.maxPrice, 42000);
  const priced = priceGuide(state, "Samsung A5 9000");
  assert.equal(priced.count, 1);
  assert.equal(priced.minPrice, 9000);
  const ruFold = priceGuide(state, "Самсунг фолд 5");
  assert.equal(ruFold.count, 1);
  assert.equal(ruFold.minPrice, 70000);
  const compact = priceGuide(state, "Samsung Fold5");
  assert.equal(compact.count, 1);
  const ps = createDraftFromText(state, seller, "Продам PS5 хорошее 42000");
  confirmDrafts(state, seller, [ps.drafts[0].id], { priorityBuyout: false });
  const psGuide = priceGuide(state, "PlayStation 5");
  assert.equal(psGuide.count, 1);
  assert.equal(psGuide.minPrice, 42000);
  const ram = priceGuide(state, "Samsung A54 8/128");
  assert.equal(ram.count, 1);
  assert.equal(ram.minPrice, 18000);
  const air = createDraftFromText(state, seller, "Продам MacBook Air, 13 хорошее 62000");
  confirmDrafts(state, seller, [air.drafts[0].id], { priorityBuyout: false });
  const airGuide = priceGuide(state, "MacBook Air 13");
  assert.equal(airGuide.count, 1);
  assert.equal(airGuide.minPrice, 62000);
  const proStorage = priceGuide(state, "MacBook Pro 256");
  assert.equal(proStorage.count, 0);
  const redmi = createDraftFromText(state, seller, "Продам Redmi 12 хорошее 11000");
  confirmDrafts(state, seller, [redmi.drafts[0].id], { priorityBuyout: false });
  const redmiGuide = priceGuide(state, "Редми 12");
  assert.equal(redmiGuide.count, 1);
  assert.equal(redmiGuide.minPrice, 11000);
  const ipad10 = createDraftFromText(state, seller, "Продам iPad 10 хорошее 24000");
  confirmDrafts(state, seller, [ipad10.drafts[0].id], { priorityBuyout: false });
  const ipadPro = createDraftFromText(state, seller, "Продам iPad Pro 11 хорошее 48000");
  confirmDrafts(state, seller, [ipadPro.drafts[0].id], { priorityBuyout: false });
  const ipadGuide = priceGuide(state, "Айпад 10");
  assert.equal(ipadGuide.count, 1);
  assert.equal(ipadGuide.minPrice, 24000);
  const ipadProGuide = priceGuide(state, "Айпад про 11");
  assert.equal(ipadProGuide.count, 1);
  assert.equal(ipadProGuide.minPrice, 48000);
  const xboxX = createDraftFromText(state, seller, "Продам Xbox Series X хорошее 42000");
  confirmDrafts(state, seller, [xboxX.drafts[0].id], { priorityBuyout: false });
  const xboxS = createDraftFromText(state, seller, "Продам Xbox Series S хорошее 28000");
  confirmDrafts(state, seller, [xboxS.drafts[0].id], { priorityBuyout: false });
  const xboxGuide = priceGuide(state, "Xbox Series X");
  assert.equal(xboxGuide.count, 1);
  assert.equal(xboxGuide.minPrice, 42000);
  const ultra23 = createDraftFromText(state, seller, "Продам Samsung S23 Ultra хорошее 61000");
  confirmDrafts(state, seller, [ultra23.drafts[0].id], { priorityBuyout: false });
  const ultra24 = createDraftFromText(state, seller, "Galaxy S24 Ultra хорошее 78000");
  confirmDrafts(state, seller, [ultra24.drafts[0].id], { priorityBuyout: false });
  const ultraGuide = priceGuide(state, "Самсунг S23 Ultra");
  assert.equal(ultraGuide.count, 1);
  assert.match(ultraGuide.message, /1 похожее объявление/);
  assert.equal(ultraGuide.minPrice, 61000);
  const galaxyGuide = priceGuide(state, "Galaxy S23 Ultra");
  assert.equal(galaxyGuide.count, 1);
  assert.equal(galaxyGuide.minPrice, 61000);
  state.listings.pixel = {
    id: "pixel",
    title: "Pixel 8",
    raw: "Pixel 8 хорошее 39000",
    model: "",
    price: 39000,
    status: "exchange",
    city: "Калуга",
    createdAt: new Date().toISOString(),
  };
  const pixelGuide = priceGuide(state, "Продам Pixel 8");
  assert.equal(pixelGuide.count, 1);
  assert.equal(pixelGuide.minPrice, 39000);
  const oldSamsung = Object.values(state.listings).find((item) => item.price === 18000 && /a54/i.test(`${item.title} ${item.raw}`));
  oldSamsung.raw = "";
  oldSamsung.title = "Samsung A54 128 ГБ";
  const oldGuide = priceGuide(state, "Samsung A54");
  assert.equal(oldGuide.count, 1);
  assert.equal(oldGuide.minPrice, 18000);
  const russianUltra = priceGuide(state, "Самсунг S23 Ультра");
  assert.equal(russianUltra.count, 1);
  assert.equal(russianUltra.minPrice, 61000);
  const compactUltra = priceGuide(state, "S23Ultra");
  assert.equal(compactUltra.count, 1);
  assert.equal(compactUltra.minPrice, 61000);
  const plus = createDraftFromText(state, seller, "Продам Samsung S23+ хорошее 47000");
  confirmDrafts(state, seller, [plus.drafts[0].id], { priorityBuyout: false });
  const plainS23 = priceGuide(state, "Samsung S23");
  assert.equal(plainS23.count, 2);
  assert.equal(plainS23.minPrice, 39000);
  assert.equal(plainS23.maxPrice, 42000);
  const plusGuide = priceGuide(state, "Samsung S23 Plus");
  assert.equal(plusGuide.count, 1);
  assert.equal(plusGuide.minPrice, 47000);
  const batteryGuide = priceGuide(state, "Samsung A54 89 АКБ");
  assert.equal(batteryGuide.count, 1);
  assert.equal(batteryGuide.minPrice, 18000);
  state.listings.honor = {
    id: "honor",
    title: "Honor 90",
    raw: "Honor 90 хорошее 22000",
    model: "",
    price: 22000,
    status: "exchange",
    city: "Калуга",
    createdAt: new Date().toISOString(),
  };
  state.listings.batteryNoise = {
    id: "battery-noise",
    title: "iPhone 13 128 ГБ",
    raw: "iPhone 13 АКБ 90",
    model: "iPhone 13",
    price: 30000,
    status: "exchange",
    city: "Калуга",
    createdAt: new Date().toISOString(),
  };
  const honorGuide = priceGuide(state, "Honor 90");
  assert.equal(honorGuide.count, 1);
  assert.equal(honorGuide.minPrice, 22000);
  state.listings.honor200 = {
    id: "honor200",
    title: "Honor 200",
    raw: "Honor 200 хорошее 28000",
    model: "",
    price: 28000,
    status: "exchange",
    city: "Калуга",
    createdAt: new Date().toISOString(),
  };
  const honor200 = priceGuide(state, "Honor 200");
  assert.equal(honor200.count, 1);
  assert.equal(honor200.minPrice, 28000);
  const plusRu = priceGuide(state, "Samsung S23 плюс");
  assert.equal(plusRu.count, 1);
  assert.equal(plusRu.minPrice, 47000);
  const kitPlus = Object.values(state.listings).find((item) => item.price === 39000);
  kitPlus.raw = `${kitPlus.raw || kitPlus.title} коробка + зарядка, не про`;
  const plainAfterKit = priceGuide(state, "Samsung S23");
  assert.equal(plainAfterKit.count, 2);
  const batteryWord = priceGuide(state, "Samsung A54 аккумулятор 89");
  assert.equal(batteryWord.count, 1);
  assert.equal(batteryWord.minPrice, 18000);
  const modelBattery = priceGuide(state, "Samsung A54 АКБ");
  assert.equal(modelBattery.count, 1);
  assert.equal(modelBattery.minPrice, 18000);
  const honorBattery = priceGuide(state, "Honor 90 АКБ");
  assert.equal(honorBattery.count, 1);
  assert.equal(honorBattery.minPrice, 22000);
  const airBattery = priceGuide(state, "MacBook Air 13 АКБ");
  assert.equal(airBattery.count, 1);
  assert.equal(airBattery.minPrice, 62000);
  const batteryFirst = priceGuide(state, "АКБ Samsung A54");
  assert.equal(batteryFirst.count, 1);
  assert.equal(batteryFirst.minPrice, 18000);
  const groupedPrice = priceGuide(state, "Samsung A54 100 000");
  assert.equal(groupedPrice.count, 1);
  assert.equal(groupedPrice.minPrice, 18000);
  const dottedPrice = priceGuide(state, "Samsung A54 100.000");
  assert.equal(dottedPrice.count, 1);
  assert.equal(dottedPrice.minPrice, 18000);
  const plainWithKit = Object.values(state.listings).find((item) => item.price === 39000);
  plainWithKit.raw = `${plainWithKit.raw || plainWithKit.title} коробка плюс зарядка`;
  const plainKitGuide = priceGuide(state, "Samsung S23");
  assert.equal(plainKitGuide.count, 2);
  const punctBattery = priceGuide(state, "Samsung A54 АКБ - 89%");
  assert.equal(punctBattery.count, 1);
  assert.equal(punctBattery.minPrice, 18000);
  const commaBattery = priceGuide(state, "Samsung A54 АКБ, 89");
  assert.equal(commaBattery.count, 1);
  const foldPrice = priceGuide(state, "Samsung Z Fold 5 100 000");
  assert.equal(foldPrice.count, 1);
  assert.equal(foldPrice.minPrice, 70000);
  const note = createDraftFromText(state, seller, "Продам Redmi Note 12 хорошее 14000");
  confirmDrafts(state, seller, [note.drafts[0].id], { priorityBuyout: false });
  const notePrice = priceGuide(state, "Redmi Note 12 100%");
  assert.equal(notePrice.count, 1);
  assert.equal(notePrice.minPrice, 14000);
  const airPrice = priceGuide(state, "MacBook Air 90 000");
  assert.equal(airPrice.count, 1);
  assert.equal(airPrice.minPrice, 62000);
  const brandPrice = priceGuide(state, "Samsung 35 000");
  assert.equal(brandPrice.count, 0);
  assert.match(brandPrice.message, /слишком широко/);
  const ultraMillion = priceGuide(state, "Samsung S23 Ultra 1 000 000");
  assert.equal(ultraMillion.count, 1);
  assert.equal(ultraMillion.minPrice, 61000);
  const airGeneration = priceGuide(state, "MacBook Air 13 90 000");
  assert.equal(airGeneration.count, 1);
  assert.equal(airGeneration.minPrice, 62000);
  const longRaw = Object.values(state.listings).find((item) => item.price === 14000);
  longRaw.raw = `${longRaw.raw} ${"1.1.".repeat(20000)}`;
  const started = Date.now();
  const stillNote = priceGuide(state, "Redmi Note 12");
  assert.equal(stillNote.count, 1);
  assert.equal(stillNote.minPrice, 14000);
  assert.ok(Date.now() - started < 500);
  state.listings.honorPrice = {
    id: "honorPrice",
    title: "Honor 8",
    raw: "Продам Honor 8 хорошее 12 000",
    model: "",
    price: 12000,
    status: "exchange",
    city: "Калуга",
    createdAt: new Date().toISOString(),
  };
  const honorEight = priceGuide(state, "Honor 8");
  assert.equal(honorEight.count, 1);
  assert.equal(honorEight.minPrice, 12000);
  const honorTwelve = priceGuide(state, "Honor 12");
  assert.equal(honorTwelve.count, 0);
});

test("черновик с фото сохраняет цену, дефекты и комплект", () => {
  const state = emptyState();
  const seller = registerUser(state, { name: "A", role: "private", accountType: "seller", city: "Калуга" }).user;
  const photo = "data:image/jpeg;base64,/9j/4AAQ";
  const draft = createDraftFromText(state, seller, "", { photos: [photo], price: 35000, condition: "хорошее", defects: "дефектов нет", kit: "коробка и зарядка" });
  assert.equal(draft.drafts[0].price, 35000);
  assert.equal(draft.drafts[0].defects, "дефектов нет");
  assert.equal(draft.drafts[0].kit, "коробка и зарядка");
  assert.equal(draft.drafts[0].missing.includes("price"), false);
  const lines = createDraftFromText(state, seller, "iPhone 13 128\nSamsung A54", { photos: [photo], price: 34100, condition: "хорошее", single: true });
  assert.equal(lines.drafts.length, 1);
  assert.equal(lines.drafts[0].price, 34100);
});

test("заявка покупателя получает уведомление о новом лоте", () => {
  const state = emptyState();
  const seller = registerUser(state, { name: "Продавец", role: "reseller", city: "Калуга" }).user;
  const buyer = registerUser(state, { name: "Покупатель", role: "customer", city: "Калуга" }).user;
  createDraftFromText(state, buyer, "Ищу iPhone 15 Pro Max до 50000");
  const draft = createDraftFromText(state, seller, "Продам 15 про макс 256, 89 АКБ, 49000");
  const published = confirmDrafts(state, seller, [draft.drafts[0].id], { priorityBuyout: false });
  const hits = matchWantsForListing(state, published.listings[0]);
  assert.equal(hits.length, 1);
  assert.equal(state.notifications.some((n) => n.userId === buyer.id && n.type === "want_match"), true);
});

test("сделка закрывается только после подтверждения обеих сторон", () => {
  const state = emptyState();
  const seller = registerUser(state, { name: "Продавец", role: "reseller", city: "Калуга" }).user;
  const buyer = registerUser(state, { name: "Покупатель", role: "buyer_shop", city: "Калуга" }).user;
  const draft = createDraftFromText(state, seller, "Продам iPhone 13 128 35000");
  const listing = confirmDrafts(state, seller, [draft.drafts[0].id], { priorityBuyout: false }).listings[0];
  const reserved = reserveListing(state, buyer, listing.id);
  const one = advanceDeal(state, buyer, reserved.deal.id, "complete");
  assert.equal(one.deal.status, "waiting_peer");
  const two = advanceDeal(state, seller, reserved.deal.id, "complete");
  assert.equal(two.deal.status, "completed");
  const review = addReview(state, buyer, reserved.deal.id, 5, "Всё честно");
  assert.equal(review.ok, true);
});

test("профиль запоминает город и контакты", () => {
  const state = emptyState();
  const user = registerUser(state, { name: "Магазин", role: "commission", city: "Тула" }).user;
  const updated = updateProfile(state, user, { city: "Калуга", contacts: "MAX" });
  assert.equal(updated.user.city, "Калуга");
  assert.equal(updated.shop.contacts, "MAX");
});

test("xlsx прайс читается без выдуманных строк", () => {
  const zip = makeZip({
    "xl/sharedStrings.xml": "<sst><si><t>название</t></si><si><t>цена</t></si><si><t>iPhone 14 128</t></si></sst>",
    "xl/worksheets/sheet1.xml": '<worksheet><sheetData><row><c t="s"><v>0</v></c><c t="s"><v>1</v></c></row><row><c t="s"><v>2</v></c><c><v>39000</v></c></row></sheetData></worksheet>',
  });
  const rows = parseXlsx(zip);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].price, 39000);
});
