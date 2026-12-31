import { randomBytes } from "node:crypto";
import { defaultBudget, charge } from "../../atlas/src/policy.mjs";
import { TEST_MODE, VOICE_ID } from "./config.mjs";
import { quoteExpired } from "./quote.mjs";
import { rememberJobKey } from "./webhook.mjs";
import { appendLedger } from "../../atlas/src/ledger.mjs";

export async function executeQuotedJob({
  jobsFile,
  accountId,
  quote,
  consent,
  text,
  attachments = [],
  idempotencyKey,
}) {
  if (consent !== true) return { ok: false, code: "consent_required" };
  if (!quote?.ok) return { ok: false, code: "quote_required" };
  if (quoteExpired(quote)) return { ok: false, code: "quote_expired" };
  if (!TEST_MODE) return { ok: false, code: "paid_mode_blocked", note: "Платные генерации не согласованы." };

  const seen = await rememberJobKey({ jobsFile, key: idempotencyKey });
  if (seen.duplicate) return { ok: true, duplicate: true, job: seen.job };

  const budget = defaultBudget();
  const priced = charge(budget, 0);
  if (!priced.ok) return priced;

  const job = {
    id: randomBytes(8).toString("hex"),
    idempotencyKey,
    accountId,
    quoteId: quote.quoteId,
    toolId: quote.toolId,
    model: quote.model,
    status: "done",
    testMode: true,
    paid: false,
    debitRub: 0,
    createdAt: new Date().toISOString(),
    result: buildTestResult({ quote, text, attachments }),
  };
  await appendLedger(jobsFile, job);
  return { ok: true, job, budget: priced.budget };
}

function buildTestResult({ quote, text, attachments }) {
  const prompt = String(text ?? "").trim() || "без текста";
  if (quote.toolId === "marketplace") {
    return {
      demo: true,
      kind: "marketplace_draft",
      title: "Черновик карточки товара",
      body: [
        "Тестовый режим: платная генерация изображения не запускалась.",
        `Модель каталога для следующего шага: ${quote.model.name} (${quote.model.id}).`,
        attachments.length ? `Получено файлов: ${attachments.length}.` : "Фото ещё не приложено.",
        "",
        "Название: уточните короткое имя товара.",
        "Выгоды: 3 пункта по фактам, без обещаний, которых нет у товара.",
        "Характеристики: материал, размер, комплектация.",
        `Задача пользователя: ${prompt.slice(0, 240)}`,
        "Следующий шаг: пришлите точное название, цвет и площадку WB или Ozon.",
      ].join("\n"),
    };
  }
  if (quote.toolId === "voice") {
    return {
      demo: true,
      kind: "voice_pending",
      title: "Озвучка не синтезирована",
      body: `Тестовый режим. Голос АТОМа остаётся ${VOICE_ID}, модель каталога ${quote.model.id}. Аудиофайл появится только после серверного ключа и отдельного согласования платного вызова.`,
    };
  }
  if (quote.toolId === "listen") {
    return {
      demo: true,
      kind: "stt_pending",
      title: "Голос не расшифрован автоматически",
      body: "Входящее голосовое не запускает платную работу. Пришлите задачу текстом или подтвердите расшифровку, когда появится серверный ключ STT.",
    };
  }
  if (quote.model.type === "image" || quote.model.type === "video" || quote.model.type === "music") {
    return {
      demo: true,
      kind: "media_pending",
      title: "Медиафайл не создан",
      body: [
        "Тестовый режим: платная генерация не запускалась.",
        `Инструмент: ${quote.toolTitle}.`,
        `Модель из снимка каталога Polza: ${quote.model.name} (${quote.model.id}).`,
        `Рабочий промпт: ${prompt.slice(0, 400)}`,
        "Следующий шаг: уточните формат, площадку и ограничения. Когда владелец согласует платный режим, этот же проект можно продолжить.",
      ].join("\n"),
    };
  }
  return {
    demo: true,
    kind: "text_draft",
    title: quote.toolTitle,
    body: [
      "Тестовый режим: внешняя модель не вызывалась, списания нет.",
      `Выбранный инструмент: ${quote.toolTitle}.`,
      `Модель каталога: ${quote.model.id}.`,
      "",
      draftText(quote.toolId, prompt),
    ].join("\n"),
  };
}

function draftText(toolId, prompt) {
  if (toolId === "translate") return `Черновик перевода не выдаётся за готовый машинный перевод.\nИсходный текст: ${prompt.slice(0, 400)}\nПришлите целевой язык.`;
  if (toolId === "site") return `Структура сайта:\n1. Первый экран с оффером\n2. Для кого\n3. Как это работает\n4. Доказательства без выдуманных отзывов\n5. Контакт\nЗадача: ${prompt.slice(0, 240)}`;
  if (toolId === "code") return `План решения:\n1. Уточнить вход и выход\n2. Набросать функцию\n3. Проверить крайние случаи\nЗадача: ${prompt.slice(0, 240)}`;
  if (toolId === "academy") return `Мини-урок:\n1. Что получится\n2. Какой материал нужен\n3. Какой инструмент АТОМа выбрать\n4. Как проверить результат\nТема: ${prompt.slice(0, 240)}`;
  return `Принял задачу: ${prompt.slice(0, 400)}\nМогу уточнить цель, предложить инструмент и сохранить это в проект.`;
}
