import { botToken } from "./config.mjs";
import { safeLog } from "./redact.mjs";

export async function telegramCall(method, payload, { fetchImpl = fetch } = {}) {
  const token = botToken();
  if (!token) return { ok: false, code: "bot_token_missing", offline: true };
  const response = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({ ok: false }));
  if (!data.ok) {
    console.error(safeLog({ method, code: data.error_code, description: data.description }));
  }
  return data;
}

export async function sendDialogReply(chatId, dialog, extras = {}) {
  return telegramCall("sendMessage", {
    chat_id: chatId,
    text: dialog.text,
    reply_markup: dialog.inline ? { inline_keyboard: dialog.inline } : dialog.keyboard,
    ...extras,
  });
}
