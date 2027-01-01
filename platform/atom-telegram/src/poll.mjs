import path from "node:path";
import { fileURLToPath } from "node:url";
import { telegramCall } from "./botapi.mjs";
import { botToken, publicConfig } from "./config.mjs";
import { telegramFiles } from "./runtime.mjs";
import { processTelegramUpdate } from "./updates.mjs";
import { safeLog } from "./redact.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const files = telegramFiles(path.join(root, "../data/runtime"));

if (!botToken()) {
  console.log(JSON.stringify({ ok: false, code: "bot_token_missing", hint: "Положите новый токен в platform/atom-telegram/data/secrets.local.json" }));
  process.exit(1);
}

const me = await telegramCall("getMe", {});
if (!me.ok) {
  console.log(JSON.stringify({ ok: false, code: "bot_unauthorized" }));
  process.exit(1);
}

await telegramCall("setMyDescription", {
  description: "Личный ИИ АТОМ: карточки WB/Ozon, фото, видео, голос, сайты и код. Сейчас тестовый режим, оплата выключена.",
});
await telegramCall("setMyShortDescription", {
  short_description: "АТОМ AI в Telegram. Тестовый режим.",
});
const miniAppUrl = process.env.ATOM_TELEGRAM_MINIAPP_URL || "";
if (miniAppUrl.startsWith("https://")) {
  await telegramCall("setChatMenuButton", {
    menu_button: { type: "web_app", text: "ATOM Studio", web_app: { url: miniAppUrl } },
  });
}

await telegramCall("setMyCommands", {
  commands: [
    { command: "start", description: "Начать" },
    { command: "new", description: "Новый диалог" },
    { command: "create", description: "Создать" },
    { command: "projects", description: "Мои проекты" },
    { command: "history", description: "История" },
    { command: "trends", description: "Тренды" },
    { command: "balance", description: "Баланс" },
    { command: "support", description: "Поддержка" },
    { command: "settings", description: "Настройки" },
    { command: "help", description: "Помощь" },
    { command: "paysupport", description: "Поддержка по оплате" },
    { command: "terms", description: "Условия" },
  ],
});

console.log(safeLog({ ok: true, polling: true, username: me.result?.username, ...publicConfig() }));

let offset = 0;
for (;;) {
  const batch = await telegramCall("getUpdates", { offset, timeout: 25, allowed_updates: ["message", "callback_query"] });
  if (!batch.ok) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    continue;
  }
  for (const update of batch.result || []) {
    offset = update.update_id + 1;
    await processTelegramUpdate(files, update, { live: true });
  }
}
