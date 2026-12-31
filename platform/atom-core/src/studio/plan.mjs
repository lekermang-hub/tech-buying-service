import { estimateStudio } from "../brain/cost.mjs";

export function parseStudioTask(text) {
  const value = String(text ?? "").trim();
  const wantsCard = /карточк/i.test(value);
  const wantsVideo = /видео|ролик|реклам/i.test(value);
  const wantsSite = /сайт/i.test(value);
  const wantsSave = /сохран/i.test(value);
  const wantsPhone = /телефон/i.test(value);
  const wantsMusic = /музык|трек|мелод/i.test(value) || wantsVideo || wantsSite;
  const wantsPhoto = /фото|обработ/i.test(value) || wantsCard;
  const wantsDocument = /документ|бриф|описан/i.test(value) || wantsCard || wantsSite;
  const product = extractProduct(value);
  return {
    ok: wantsCard || wantsVideo || wantsSite,
    text: value,
    product,
    needsProduct: !product,
    wantsCard,
    wantsVideo,
    wantsSite,
    wantsSave,
    wantsPhone,
    wantsMusic,
    wantsPhoto,
    wantsDocument,
    wantsVoice: true,
  };
}

export function buildPlan(task, productName) {
  const product = productName || task.product || "товар";
  const steps = ["Понять задачу", "Собрать план", "Посчитать смету", "Дождаться подтверждения"];
  if (task.wantsCard) steps.push("Сделать фотореалистичную карточку товара");
  if (task.wantsPhoto) steps.push("Обработать фотографию товара");
  if (task.wantsVideo) steps.push("Сделать рекламное видео");
  if (task.wantsMusic) steps.push("Сделать музыку проекта");
  if (task.wantsVoice) steps.push("Озвучить предложение голосом Deep_Voice_Man");
  if (task.wantsDocument) steps.push("Собрать документ проекта");
  if (task.wantsSite) steps.push("Сделать сайт");
  steps.push("Связать результаты в один проект, который можно продолжить");
  if (task.wantsSave) steps.push("Сохранить результаты на ПК");
  if (task.wantsPhone) steps.push("Проверить телефон и открыть результаты, если устройство доступно");
  return {
    product,
    steps,
    estimate: estimateStudio({
      image: task.wantsCard,
      video: task.wantsVideo,
      site: task.wantsSite,
      voice: true,
      music: task.wantsMusic,
      photo: task.wantsPhoto,
      document: task.wantsDocument,
    }),
    confirmationRequired: true,
    paidGeneration: true,
  };
}

function extractProduct(text) {
  const named = text.match(/карточк[ауие]\s+товара\s+[«"]?([^,»"]+)/i);
  if (named) return named[1].trim();
  const about = text.match(/для\s+[«"]([^»"]+)[»"]/i);
  if (about) return about[1].trim();
  return null;
}
