const HOSTS = ["https://platform-api2.max.ru", "https://botapi.max.ru"];

function connectFailed(error) {
  const text = String(error?.cause?.code || error?.code || error || "");
  return /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|UND_ERR_CONNECT_TIMEOUT|Connect Timeout/i.test(text);
}

export async function maxCall(token, method, { params, payload, httpMethod } = {}) {
  if (!token) return { ok: false, error: "MAX_BOT_TOKEN не задан" };
  const verb = (httpMethod || (payload ? "POST" : "GET")).toUpperCase();
  const mutating = verb !== "GET";
  let last = { ok: false, error: "no_host" };
  for (const host of HOSTS) {
    const url = new URL(`${host}/${method}`);
    if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    try {
      const res = await fetch(url, {
        method: verb,
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      const ok = res.ok && !data.error && data.code !== "not.found";
      last = { ok, status: res.status, data, host };
      if (ok || res.status === 401) return last;
      // Ответ получен, но исход неясен. Повтор на второй хост может отправить то же сообщение ещё раз.
      if (mutating) return last;
    } catch (error) {
      last = { ok: false, error: String(error), host, uncertain: mutating && !connectFailed(error) };
      // Соединение не установилось — запрос до хоста не дошёл, можно взять запасной адрес.
      // Любой другой сетевой сбой для отправки не повторяем: сообщение уже могло уйти.
      if (mutating && !connectFailed(error)) return last;
    }
  }
  return last;
}

export async function sendMaxMessage(token, chatId, text, buttons) {
  const payload = { text, format: "markdown" };
  if (buttons) payload.attachments = [{ type: "inline_keyboard", payload: { buttons } }];
  return maxCall(token, "messages", { params: { chat_id: chatId }, payload });
}

export async function sendMaxToUser(token, userId, text, buttons) {
  const payload = { text, format: "markdown" };
  if (buttons) payload.attachments = [{ type: "inline_keyboard", payload: { buttons } }];
  return maxCall(token, "messages", { params: { user_id: userId }, payload });
}
