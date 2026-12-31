const state = {
  session: localStorage.getItem("mp_session") || "",
  me: null,
  view: "home",
  exchange: [],
  drafts: [],
  notice: "",
};

const api = async (path, options = {}) => {
  const headers = { "content-type": "application/json", ...(options.headers || {}) };
  if (state.session) headers.authorization = `Bearer ${state.session}`;
  const res = await fetch(path, { ...options, headers });
  return res.json();
};

const $ = (html) => {
  document.getElementById("app").innerHTML = html;
};

function nav() {
  const items = [
    ["home", "Главная"],
    ["add", "Товар"],
    ["buy", "Биржа"],
    ["shop", "Витрина"],
    ["more", "Ещё"],
  ];
  document.getElementById("nav").innerHTML = items
    .map(([id, title]) => `<button class="${state.view === id ? "active" : ""}" data-view="${id}">${title}</button>`)
    .join("");
}

function notice(text) {
  state.notice = text || "";
}

async function refreshMe() {
  if (!state.session) return;
  const me = await api("/api/me");
  if (me.ok) state.me = me;
  else {
    state.session = "";
    localStorage.removeItem("mp_session");
  }
}

function homeView() {
  if (!state.me) {
    return `
      <section class="hero">
        <img src="/assets/cover.jpg" alt=""/>
        <div class="hero-copy">
          <h1>Торговля техникой за минуты</h1>
          <p>Одно сообщение — готовая карточка. Скупка24 получает приоритет на 5 минут, затем лот выходит на биржу.</p>
        </div>
      </section>
      <div class="card">
        <h3>Регистрация</h3>
        <label class="field">Имя или магазин<input id="name" placeholder="Например, Скупка Центр"/></label>
        <label class="field">Город<input id="city" placeholder="Калуга"/></label>
        <label class="field">Роль
          <select id="role">
            <option value="buyer_shop">Скупщик</option>
            <option value="reseller">Перекупщик</option>
            <option value="commission">Комиссионный магазин</option>
            <option value="retail">Розничный магазин</option>
            <option value="wholesale">Оптовый поставщик</option>
            <option value="service">Сервисный центр</option>
            <option value="private">Частный продавец</option>
            <option value="customer">Покупатель</option>
          </select>
        </label>
        <button class="btn" id="regBtn">Создать профиль и витрину</button>
        <p class="muted">Пробный PRO включается автоматически. Подписка не активируется по фото чека.</p>
      </div>`;
  }
  const menu = (state.me.menu || [])
    .map((item) => `<button class="card ${item.locked ? "lock" : ""}" data-menu="${item.id}"><b>${item.title}</b><div class="muted">${item.locked ? item.lockReason : "Открыть"}</div></button>`)
    .join("");
  return `
    <section class="hero">
      <img src="/assets/welcome.jpg" alt=""/>
      <div class="hero-copy">
        <h1>${state.me.shop?.title || state.me.user.name}</h1>
        <p>${({buyer_shop:"Скупщик",reseller:"Перекупщик",commission:"Комиссионный магазин",retail:"Розничный магазин",wholesale:"Оптовый поставщик",service:"Сервисный центр",private:"Частный продавец",customer:"Покупатель"})[state.me.user.role] || state.me.user.role} · ${state.me.tariff.trial ? "пробный PRO" : state.me.tariff.title} · ${state.me.user.city || "город не указан"}</p>
      </div>
    </section>
    ${state.notice ? `<p class="notice">${state.notice}</p>` : ""}
    <div class="grid">${menu}</div>`;
}

function addView() {
  const drafts = state.drafts
    .map((d) => `<div class="card"><b>${d.title || d.raw}</b><div class="price">${d.price || "цена?"} ₽</div><div class="muted">${d.missing?.length ? "Уточнить: " + d.missing.join(", ") : "Можно публиковать"}</div></div>`)
    .join("");
  return `
    <div class="card">
      <h3>Добавить товар одним сообщением</h3>
      <p class="muted">Пример: Продам 15 про макс 256, 89 АКБ, 49000</p>
      <label class="field"><textarea id="lotText" rows="4" placeholder="Текст, список или команда"></textarea></label>
      <div class="row">
        <button class="btn" id="draftBtn">Разобрать</button>
        <button class="btn ghost" id="bulkBtn">Массово CSV/список</button>
      </div>
    </div>
    ${drafts}
    ${state.drafts.length ? `<button class="btn" id="pubBtn">Подтвердить публикацию</button>` : ""}`;
}

function buyView() {
  const lots = state.exchange
    .map(
      (lot) => `<article class="card lot">
        <img class="ph" src="${lot.photos?.[0] || "/assets/cat-phones.jpg"}" alt=""/>
        <h3>${lot.title}</h3>
        <div class="price">${lot.price} ₽</div>
        <div class="muted">${lot.city || "город не указан"} · ${lot.sellerName} · рейтинг ${lot.sellerRating}</div>
        <div class="row">
          <button class="btn" data-reserve="${lot.id}">Бронь</button>
        </div>
      </article>`,
    )
    .join("");
  return `<div class="card"><label class="field">Поиск<input id="q" placeholder="iPhone 15 Pro Max"/></label><button class="btn" id="searchBtn">Найти</button></div><div class="grid">${lots || "<p class='muted'>На бирже пока нет лотов.</p>"}</div>`;
}

async function shopView() {
  if (!state.me) return homeView();
  const shop = await api(`/api/shop/${state.me.shop.slug}`);
  const invite = await api("/api/invite");
  const lots = (shop.listings || []).map((lot) => `<div class="card"><b>${lot.title}</b><div class="price">${lot.price} ₽</div></div>`).join("");
  return `
    <div class="card">
      <h3>${shop.shop?.title || "Витрина"}</h3>
      <p class="muted">${shop.shop?.city || ""} · ${invite.start || ""}</p>
      <div>${invite.qr || ""}</div>
      <p>${(invite.text || "").replaceAll("\n", "<br>")}</p>
    </div>
    <div class="grid">${lots || "<p class='muted'>Опубликуйте первый товар.</p>"}</div>`;
}

async function moreView() {
  if (!state.me) return homeView();
  const mine = await api("/api/mine");
  return `
    <div class="card">
      <h3>Оплата PRO — 500 ₽</h3>
      <p class="muted">Перевод по реквизитам, уникальное назначение платежа, затем проверка владельцем.</p>
      <button class="btn" id="payBtn">Выставить счёт</button>
      <div id="invoiceBox"></div>
    </div>
    <div class="card">
      <h3>Мои товары</h3>
      ${(mine.listings || []).map((l) => `<p>${l.title} · ${l.price} ₽ · ${l.status} <button class="btn ghost" data-sold="${l.id}">Продан</button></p>`).join("") || "<p class='muted'>Пусто</p>"}
    </div>
    <div class="card">
      <h3>Мои сделки</h3>
      ${(mine.deals || []).map((d) => `<p>${d.number} · ${d.status} <button class="btn ghost" data-deal="${d.id}">Завершить</button></p>`).join("") || "<p class='muted'>Пока нет</p>"}
    </div>`;
}

async function render() {
  nav();
  await refreshMe();
  if (state.view === "home") $ (homeView());
  if (state.view === "add") $(state.me ? addView() : homeView());
  if (state.view === "buy") {
    const data = await api("/api/exchange");
    state.exchange = data.listings || [];
    $(buyView());
  }
  if (state.view === "shop") $(await shopView());
  if (state.view === "more") $(await moreView());
}

document.getElementById("themeBtn").onclick = () => {
  const html = document.documentElement;
  html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
};

document.getElementById("nav").onclick = (e) => {
  const view = e.target.dataset.view;
  if (!view) return;
  state.view = view;
  render();
};

document.getElementById("app").onclick = async (e) => {
  const t = e.target;
  if (t.id === "regBtn") {
    const ref = new URLSearchParams(location.hash.split("?")[1] || "").get("ref") || "";
    const result = await api("/api/register", {
      method: "POST",
      body: JSON.stringify({
        name: document.getElementById("name").value,
        city: document.getElementById("city").value,
        role: document.getElementById("role").value,
        referralCode: ref,
      }),
    });
    if (!result.ok) return alert(result.message || "Ошибка регистрации");
    state.session = result.sessionId;
    localStorage.setItem("mp_session", state.session);
    notice("Профиль и витрина созданы. Пробный PRO уже активен.");
    state.view = "home";
    return render();
  }
  if (t.dataset.menu) {
    const map = { add: "add", bulk: "add", buy: "buy", hot: "buy", showcase: "shop", goods: "more", deals: "more", invite: "shop", pay: "more", want: "add", support: "more", settings: "more", pro: "buy" };
    const item = (state.me.menu || []).find((m) => m.id === t.dataset.menu);
    if (item?.locked) notice(item.lockReason);
    state.view = map[t.dataset.menu] || "home";
    return render();
  }
  if (t.id === "draftBtn" || t.id === "bulkBtn") {
    const text = document.getElementById("lotText").value;
    const result = await api(t.id === "bulkBtn" ? "/api/bulk" : "/api/draft", { method: "POST", body: JSON.stringify({ text, source: t.id === "bulkBtn" ? "csv" : "text" }) });
    if (!result.ok) return alert(result.message);
    if (result.command?.intent === "reprice") {
      if (confirm(`Изменить цены ${result.command.brand || "всех товаров"} на ${result.command.deltaRub} ₽?`)) {
        await api("/api/publish", { method: "POST", body: JSON.stringify({ reprice: true, brand: result.command.brand, deltaRub: result.command.deltaRub }) });
      }
      return render();
    }
    if (result.want) {
      notice(`Заявка создана. Совпадений: ${result.matches.length}`);
      state.view = "buy";
      return render();
    }
    state.drafts = result.drafts || [];
    return render();
  }
  if (t.id === "pubBtn") {
    const result = await api("/api/publish", { method: "POST", body: JSON.stringify({ draftIds: state.drafts.map((d) => d.id), priorityBuyout: true }) });
    if (!result.ok) return alert(result.message);
    state.drafts = [];
    notice("Лот отправлен на 5 минут приоритета Скупка24, затем на биржу.");
    state.view = "more";
    return render();
  }
  if (t.id === "searchBtn") {
    const q = document.getElementById("q").value;
    const data = await api(`/api/exchange?q=${encodeURIComponent(q)}`);
    state.exchange = data.listings || [];
    return $(buyView());
  }
  if (t.dataset.reserve) {
    const result = await api("/api/reserve", { method: "POST", body: JSON.stringify({ listingId: t.dataset.reserve }) });
    alert(result.ok ? `Сделка ${result.deal.number} создана. Расчёт напрямую между сторонами.` : result.message);
    return render();
  }
  if (t.id === "payBtn") {
    const result = await api("/api/invoice", { method: "POST", body: JSON.stringify({ tariff: "PRO" }) });
    if (!result.ok) return alert(result.message);
    document.getElementById("invoiceBox").innerHTML = `
      <p>Счёт ${result.invoice.number}: <b>${result.invoice.amountRub} ₽</b></p>
      <p>Назначение: ${result.invoice.purpose}</p>
      <p>${result.bank.recipient}<br>р/с ${result.bank.account}<br>БИК ${result.bank.bik}</p>
      <p class="notice">${result.warning}</p>
      <label class="field">Текст чека или номер операции<textarea id="receiptText"></textarea></label>
      <button class="btn" id="receiptBtn">Отправить на проверку</button>`;
    document.getElementById("receiptBtn").onclick = async () => {
      const rec = await api("/api/receipt", { method: "POST", body: JSON.stringify({ invoiceId: result.invoice.id, receiptText: document.getElementById("receiptText").value }) });
      alert(rec.ok ? "Чек принят в очередь. Подписка ещё не активна." : rec.message);
    };
  }
  if (t.dataset.sold) {
    await api("/api/sold", { method: "POST", body: JSON.stringify({ listingId: t.dataset.sold }) });
    return render();
  }
  if (t.dataset.deal) {
    const result = await api("/api/deal", { method: "POST", body: JSON.stringify({ dealId: t.dataset.deal, action: "complete" }) });
    alert(result.ok ? `Статус: ${result.deal.status}` : result.message);
    return render();
  }
};

if (window.WebApp?.initData) {
  api("/api/max-auth", { method: "POST", body: JSON.stringify({ initData: window.WebApp.initData, role: "reseller" }) }).then((result) => {
    if (result.ok) {
      state.session = result.sessionId;
      localStorage.setItem("mp_session", state.session);
    }
    render();
  });
} else {
  render();
}
