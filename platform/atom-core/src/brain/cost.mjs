import { accountBalance, postEntry } from "../../../atlas/src/billing.mjs";
import { appendLedger, readLedger } from "../../../atlas/src/ledger.mjs";
import { CORE } from "../config.mjs";

export async function standBalance(files) {
  return accountBalance(files.billingFile, CORE.standAccountId);
}

export async function writeReceipt(files, { reason, estimatedRub, spentRub = 0, taskId }) {
  const receipt = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`,
    at: new Date().toISOString(),
    accountId: CORE.standAccountId,
    kind: "receipt",
    reason,
    estimatedRub: round(estimatedRub),
    spentRub: round(spentRub),
    taskId: taskId ?? null,
    shopPayment: false,
    productionLedger: false,
  };
  await appendLedger(files.receiptsFile, receipt);
  return receipt;
}

export async function listReceipts(files) {
  return readLedger(files.receiptsFile);
}

export function estimateStudio({ image = true, video = true, site = true, voice = true, music = true, photo = true, document = true } = {}) {
  const items = [];
  if (voice) items.push({ name: "понимание, план и озвучка Deep_Voice_Man", rub: 0.3 });
  if (image) items.push({ name: "фотореалистичная карточка FLUX 3 Klein 1K", rub: 1.2, model: CORE.imageModel });
  if (photo) items.push({ name: "обработка фото Nano Banana", rub: 2.9, model: CORE.imageEditModel });
  if (video) items.push({ name: `рекламный ролик Kling 3.0, ${CORE.videoDurationSec} с без звука`, rub: 10 * CORE.videoDurationSec, model: CORE.videoModel });
  if (music) items.push({ name: "инструментальная музыка Suno", rub: 15, model: CORE.musicModel });
  if (site) items.push({ name: "сайт проекта из одной задачи", rub: 0.05, model: CORE.chatModel });
  if (document) items.push({ name: "документ проекта", rub: 0.05, model: CORE.chatModel });
  const estimatedRub = round(items.reduce((sum, item) => sum + item.rub, 0));
  return {
    estimatedRub,
    spentIfConfirmedRub: estimatedRub,
    paidLimitRub: CORE.paidLimitRub,
    items,
    note: "Смета платной студии. Списание только после слова СОГЛАСЕН и в пределах суточного лимита.",
  };
}

export async function refusePaidCall() {
  return {
    ok: false,
    code: "paid_limit",
    paidLimitRub: CORE.paidLimitRub,
    reason: `Платный вызов закрыт текущим лимитом ${CORE.paidLimitRub} ₽ или отсутствием ключа на сервере.`,
  };
}

export { postEntry };

function round(value) {
  return Math.round(Number(value) * 100) / 100;
}
