import { botToken } from "./config.mjs";
import { handleDialog, loadState } from "./dialog.mjs";
import { ensureTelegramActor } from "./identity.mjs";
import { rejectPaymentUpdate } from "./stars.mjs";
import { rememberUpdate } from "./webhook.mjs";
import { sendDialogReply } from "./botapi.mjs";

export async function processTelegramUpdate(files, update, { live = false } = {}) {
  const payment = rejectPaymentUpdate(update);
  if (!payment.ok) return payment;
  const remembered = await rememberUpdate({ updatesFile: files.updatesFile, updateId: update.update_id });
  if (!remembered.ok) return remembered;
  if (remembered.duplicate) return { ok: true, duplicate: true };

  const message = update.message || update.callback_query?.message;
  const from = update.message?.from || update.callback_query?.from;
  if (!from?.id || !message?.chat?.id) return { ok: true, ignored: true };

  const actor = await ensureTelegramActor(files, { telegramUserId: from.id, verified: true });
  if (!actor.ok) return actor;
  const state = await loadState(files, actor.actor.id);
  const dialog = await handleDialog(files, {
    actor: actor.actor,
    telegramUserId: from.id,
    text:
      update.callback_query?.data === "confirm" || update.callback_query?.data === "decline"
        ? update.callback_query.data === "confirm"
          ? "подтверждаю"
          : "отказ"
        : update.message?.text || update.message?.caption || "",
    callback: update.callback_query?.data,
    hasPhoto: Boolean(update.message?.photo),
    hasVoice: Boolean(update.message?.voice),
    hasDocument: Boolean(update.message?.document),
    hasVideo: Boolean(update.message?.video),
    attachments: update.message?.photo || update.message?.document ? ["telegram-file"] : [],
    startParam: String(update.message?.text || "").startsWith("/start ") ? String(update.message.text).slice(7) : "",
    awaitingLink: state.awaitingLink === true,
    idempotencyKey: `tg:${update.update_id}`,
  });
  if (live && botToken() && dialog.ok) await sendDialogReply(message.chat.id, dialog);
  return { ok: true, dialog, offline: !botToken() };
}
