import { createDraftFromText, confirmDrafts, invitePack, registerUser, sessionUser } from "./market.mjs";
import { sendMaxMessage } from "./maxapi.mjs";

function marketKeyboard(baseUrl) {
  const rows = [
    [{ type: "open_app", text: "Продать технику", web_app: "id402810962699_bot", payload: "sellers" }],
    [{ type: "open_app", text: "Смотреть биржу", web_app: "id402810962699_bot", payload: "market" }],
    [{ type: "callback", text: "Добавить товар", payload: "mp:add" }, { type: "callback", text: "Биржа", payload: "mp:buy" }],
    [{ type: "callback", text: "Моя витрина", payload: "mp:shop" }, { type: "callback", text: "PRO 500 ₽", payload: "mp:pay" }],
  ];
  if (baseUrl) rows.push([{ type: "link", text: "Открыть в браузере", url: baseUrl }]);
  rows.push([{ type: "callback", text: "Услуги Скупка24", payload: "menu:home" }]);
  return rows;
}

export async function handleMarketUpdate(state, update, { token, publicBaseUrl }) {
  const type = update.update_type || update.type || "";
  if (type === "message_callback" || type === "callback") {
    const payload = String(update.callback?.payload || "");
    const chatId = update.message?.recipient?.chat_id || update.chat_id || update.callback?.user?.user_id;
    const hints = {
      "mp:add": "Отправьте товар одним сообщением, например «Продам iPhone 13 128, 35000».",
      "mp:buy": "Откройте биржу кнопкой «Смотреть биржу» или командой /market.",
      "mp:shop": "Витрина открывается в приложении MARKET PRO.",
      "mp:pay": "PRO стоит 500 ₽ за 30 дней. Откройте приложение и раздел PRO.",
    };
    if (hints[payload] && chatId) {
      await sendMaxMessage(token, chatId, hints[payload], marketKeyboard(publicBaseUrl));
      return { handled: true };
    }
    return { handled: false };
  }
  if (type === "bot_started") {
    const payload = String(update.payload || "");
    if (payload.startsWith("ref_") || payload.startsWith("market") || payload.startsWith("mp_")) {
      const chatId = update.chat_id;
      await sendMaxMessage(
        token,
        chatId,
        "СКУПКА24 MARKET PRO\n\n1. Продать технику — бесплатно, цена ваша, телефон скрыт.\n2. Смотреть биржу — фото, цена и город.\n3. Услуги магазина остаются в команде /start.",
        marketKeyboard(publicBaseUrl),
      );
      return { handled: true, referralCode: payload.startsWith("ref_") ? payload.slice(4) : "" };
    }
  }
  const msg = update.message || update;
  const text = String(msg?.body?.text || msg?.text || "").trim();
  const sender = msg?.sender || msg?.from || {};
  const chatId = msg?.recipient?.chat_id || update.chat_id;
  if (!text) return { handled: false };
  if (/^\/(market|pro|биржа)$/i.test(text) || text.toLowerCase() === "маркет") {
    await sendMaxMessage(token, chatId, "MARKET PRO: отправьте товар одним сообщением, например «Продам 15 про макс 256, 89 АКБ, 49000».", marketKeyboard(publicBaseUrl));
    return { handled: true };
  }
  const looksLikeTrade = /продам|продаю|куплю|акб|\d{4,6}/i.test(text);
  if (!looksLikeTrade) return { handled: false };
  let user = Object.values(state.users).find((u) => u.maxUserId === Number(sender.user_id));
  if (!user) {
    const created = registerUser(state, {
      name: sender.name || sender.first_name || "Партнёр MAX",
      role: "reseller",
      maxUserId: sender.user_id,
      maxChatId: chatId,
    });
    user = created.user;
  }
  const draft = createDraftFromText(state, user, text, { source: "max" });
  if (!draft.ok) {
    await sendMaxMessage(token, chatId, draft.message);
    return { handled: true };
  }
  if (draft.want) {
    await sendMaxMessage(token, chatId, `Заявка создана: ${draft.want.query}. Найдено лотов: ${draft.matches.length}.`);
    return { handled: true };
  }
  const first = draft.drafts[0];
  const miss = first.missing?.length ? `\nНужно уточнить: ${first.missing.join(", ")}.` : "\nПодтвердите публикацию командой «да».";
  await sendMaxMessage(token, chatId, `Черновик: ${first.title}\nЦена: ${first.price || "не указана"} ₽${miss}\nХарактеристики не додумываются.`);
  return { handled: true, draftIds: draft.drafts.map((d) => d.id) };
}

export async function confirmLastDrafts(state, user, token, chatId) {
  const ids = Object.values(state.drafts).filter((d) => d.ownerId === user.id && d.status === "draft").map((d) => d.id);
  const result = confirmDrafts(state, user, ids, { priorityBuyout: true });
  if (token && chatId) {
    await sendMaxMessage(token, chatId, result.ok ? `Опубликовано лотов: ${result.listings.length}. Сначала 5 минут приоритет Скупка24, затем общая биржа.` : result.message);
  }
  return result;
}

export function marketInvite(state, user, publicBaseUrl) {
  return invitePack(state, user, publicBaseUrl);
}

export { sessionUser };
