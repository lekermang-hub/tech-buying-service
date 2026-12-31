const state = {
  session: localStorage.getItem("mp_session") || "",
  me: null,
  view: "home",
  exchange: [],
  drafts: [],
  notice: "",
  filters: { q: "", city: "", category: "", intent: "", urgent: "", inStock: "" },
  section: "",
  chatId: "",
  listingId: "",
  entry: "",
  guestBrowse: false,
  maxTicket: "",
  maxName: "",
  shopSlug: "",
  community: "",
  home: { listings: 0, shops: 0, communities: 23 },
};

const CATS = [
  ["apple", "iPhone"],
  ["android", "Android"],
  ["pc", "Компьютеры"],
  ["consoles", "Приставки"],
  ["electronics", "Техника"],
  ["jewelry", "Украшения"],
  ["other", "Другое"],
];

const ROLE_TITLE = {
  buyer_shop: "Скупщик",
  reseller: "Перекупщик",
  commission: "Комиссионный магазин",
  retail: "Розничный магазин",
  wholesale: "Оптовый поставщик",
  service: "Сервисный центр",
};

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const photoSrc = (src) => {
  const value = String(src || "");
  if (value.startsWith("/assets/")) return value;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(value)) return value;
  return "/assets/cat-phones.jpg";
};

const api = async (path, options = {}) => {
  const headers = { "content-type": "application/json", ...(options.headers || {}) };
  if (state.session) {
    headers["x-market-token"] = state.session;
  }
  const res = await fetch(path, { ...options, headers });
  return res.json();
};

const $ = (html) => {
  document.getElementById("app").innerHTML = html;
  window.scrollTo(0, 0);
};

function nav() {
  const navEl = document.getElementById("nav");
  if (!state.me) {
    navEl.className = "nav";
    navEl.innerHTML = [
      ["home", "Начало"],
      ["shelves", "Полки"],
      ["buy", "Биржа"],
      ["chats", "Чаты"],
    ]
      .map(([id, title]) => `<button class="${(id === "home" ? !state.entry && state.view === "home" : state.view === id || (id === "shelves" && state.view === "shelf")) ? "active" : ""}" data-view="${id}">${title}</button>`)
      .join("");
    return;
  }
  navEl.className = "nav";
  const owner = state.me?.user?.platformRole === "SUPER_OWNER";
  const seller = state.me.user.accountType === "seller";
  const items = owner
    ? [
        ["owner", "Кабинет"],
        ["shelves", "Полки"],
        ["chats", "Чаты"],
        ["more", "Ещё"],
      ]
    : seller
      ? [
          ["add", "Продать"],
          ["shelves", "Полки"],
          ["chats", "Чаты"],
          ["more", "Ещё"],
        ]
      : [
          ["buy", "Биржа"],
          ["shop", "Полка"],
          ["chats", "Чаты"],
          ["more", "Ещё"],
        ];
  navEl.innerHTML = items
    .map(([id, title]) => `<button class="${state.view === id || (id === "more" && ["profile", "pro", "invite", "trade", "auctions"].includes(state.view)) || (id === "shelves" && state.view === "shelf") ? "active" : ""}" data-view="${id}">${title}</button>`)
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
  const hello = state.maxTicket
    ? `<p class="notice">Вы вошли через MAX. Выберите, что хотите сделать.</p>`
    : `<p class="notice">Откройте это приложение из MAX, чтобы сохранить профиль.</p>`;
  const maxName = state.maxName && state.maxName !== "." ? esc(state.maxName) : "";
  if (!state.me) {
    if (state.entry === "seller") {
      return `
        <section class="hero"><div class="hero-copy"><h1>Продать вещь</h1><p>Это бесплатно. Сначала имя и город, потом само объявление.</p></div></section>
        <div class="card">
          <label class="field">Как к вам обращаться<input id="name" placeholder="Имя" value="${maxName}"/></label>
          <label class="field">Город<input id="city" placeholder="Калуга"/></label>
          ${state.maxTicket ? "" : `<p class="muted">Сначала откройте приложение из MAX.</p>`}
          <div class="choice">
            <button class="btn" id="regSeller">Продолжить</button>
            <button class="btn ghost" id="backEntry">Назад</button>
          </div>
        </div>`;
    }
    if (state.entry === "pro") {
      return `
        <section class="hero"><div class="hero-copy"><h1>Я скупаю технику</h1><p>Первые 7 дней PRO бесплатно, один раз. Потом 500 ₽ за 30 дней. Автосписаний нет.</p></div></section>
        <div class="card">
          <label class="field">Имя или название магазина<input id="name" placeholder="Скупка Центр" value="${maxName}"/></label>
          <label class="field">Город<input id="city" placeholder="Калуга"/></label>
          <label class="field">Где ещё работаете<input id="cities" placeholder="Калуга, Тула"/></label>
          <div class="field">Что покупаете
            <div class="chips">
              <label><input type="checkbox" data-cat value="apple"/> iPhone</label>
              <label><input type="checkbox" data-cat value="android"/> Android</label>
              <label><input type="checkbox" data-cat value="pc"/> Компьютеры</label>
              <label><input type="checkbox" data-cat value="consoles"/> Приставки</label>
              <label><input type="checkbox" data-cat value="electronics"/> Техника</label>
              <label><input type="checkbox" data-cat value="jewelry"/> Украшения</label>
            </div>
          </div>
          <label class="field">Кто вы
            <select id="role">
              <option value="buyer_shop">Скупщик</option>
              <option value="reseller">Перекупщик</option>
              <option value="commission">Комиссионный магазин</option>
              <option value="retail">Розничный магазин</option>
              <option value="wholesale">Оптовый поставщик</option>
              <option value="service">Сервисный центр</option>
            </select>
          </label>
          ${state.maxTicket ? "" : `<p class="muted">Сначала откройте приложение из MAX.</p>`}
          <div class="choice">
            <button class="btn" id="regPro">Создать профиль</button>
            <button class="btn ghost" id="backEntry">Назад</button>
          </div>
        </div>`;
    }
    return `
      ${hello}
      <section class="hero premium">
        <div class="hero-copy">
          <p class="eyebrow">Скупка24 MARKET PRO</p>
          <h1>Площадка техники для продавцов и перекупов</h1>
          <p>Продавец выкладывает вещь бесплатно. Перекуп держит свою полку и предлагает цену. Деньги за товар площадка не берёт.</p>
        </div>
      </section>
      <div class="stats">
        <div class="stat-pill"><b>${state.home.listings || 0}</b><span>объявлений</span></div>
        <div class="stat-pill"><b>${state.home.shops || 0}</b><span>полок</span></div>
        <div class="stat-pill"><b>${state.home.communities || 23}</b><span>разделов</span></div>
      </div>
      <div class="choice">
        <button class="card menu-card action-card" id="entrySeller">
          <span class="mark">01</span>
          <span><b>Продать вещь</b><div class="muted">Бесплатно. Карточка, фото, цена. Скупщики отвечают предложением.</div></span>
        </button>
        <button class="card menu-card action-card" id="entryPro">
          <span class="mark">02</span>
          <span><b>Открыть полку перекупа</b><div class="muted">Своя витрина, заявки с биржи, чат с продавцом. 7 дней PRO бесплатно.</div></span>
        </button>
      </div>
      <div class="card">
        <h3>Категории</h3>
        <div class="cats">${CATS.map(([id, title]) => `<button class="cat" data-catgo="${id}">${title}</button>`).join("")}</div>
      </div>
      <div class="card">
        <h3>Разделы площадки</h3>
        <div class="more-list">
          <button class="more-item" data-view="buy"><b>Биржа заявок</b><span>Лоты продавцов по городам и категориям</span></button>
          <button class="more-item" data-view="shelves"><b>Полки перекупов</b><span>Витрины скупщиков, магазинов и сервисов</span></button>
          <button class="more-item" data-view="trade"><b>Опт, выкуп, обмен, аукцион</b><span>Партии, срочная продажа и торг</span></button>
          <button class="more-item" data-view="chats"><b>Чаты и группа</b><span>Чат по товару и 23 раздела сообщества</span></button>
        </div>
      </div>
      <div class="card">
        <h3>Как проходит сделка</h3>
        <div class="steps">
          <div class="step"><span class="num">1</span><div><b>Продавец публикует карточку</b><div class="muted">Город, состояние, фото и цена. Система ничего не додумывает.</div></div></div>
          <div class="step"><span class="num">2</span><div><b>Перекуп видит лот или свою полку</b><div class="muted">Можно предложить цену и открыть чат по товару.</div></div></div>
          <div class="step"><span class="num">3</span><div><b>Стороны договариваются сами</b><div class="muted">Телефон скрыт, пока продавец сам его не откроет.</div></div></div>
        </div>
      </div>
      <div class="card">
        <button class="btn ghost" id="shareMarket">Поделиться площадкой</button>
      </div>`;
  }
  return buyView();
}

function addView() {
  const drafts = state.drafts
    .map((d) => `<div class="card"><b>${d.title || d.raw || "Черновик"}</b><div class="price">${d.price || "цена?"} ₽</div><div class="muted">${d.condition || "состояние не указано"} · ${d.missing?.length ? "Уточнить: " + d.missing.join(", ") : "Можно публиковать"}</div></div>`)
    .join("");
  return `
    <div class="card">
      <h3>Подать заявку</h3>
      <p class="muted">Текст, голос или фото. Неуказанные характеристики система не додумывает.</p>
      <label class="field"><textarea id="lotText" rows="4" placeholder="Продам 15 про макс 256, хорошее, 49000"></textarea></label>
      <label class="field">Состояние<input id="lotCondition" placeholder="хорошее"/></label>
      <label class="field">Фото<input id="lotPhoto" type="file" accept="image/*"/></label>
      <div class="row">
        <button class="btn" id="draftBtn">Разобрать</button>
        <button class="btn ghost" id="voiceBtn">Голос</button>
        <button class="btn ghost" id="bulkBtn">Массово CSV/список</button>
      </div>
    </div>
    ${drafts}
    ${state.drafts.length ? `<button class="btn" id="pubBtn">Подтвердить публикацию</button>` : ""}`;
}

function buyView() {
  const sectionTitle = state.section === "wholesale" ? "Оптовые партии" : state.section === "urgentBuy" ? "Срочный выкуп" : "Объявления";
  const lots = state.exchange
    .map(
      (lot) => `<article class="card lot">
        <img class="ph" src="${photoSrc(lot.photos?.[0])}" alt=""/>
        <h3>${esc(lot.title)}</h3>
        <div class="price">${esc(lot.price)} ₽</div>
        <div class="muted">${esc(lot.city || "город не указан")} · ${esc(lot.condition || "состояние не указано")} · ${esc(lot.sellerName)}</div>
        <div class="row">
          <button class="btn" data-open="${lot.id}">Карточка</button>
          <button class="btn ghost" data-offer="${lot.id}">Своя цена</button>
          <button class="btn ghost" data-chat="${lot.id}">Чат</button>
          <button class="btn ghost" data-eval="${lot.id}">Оценка</button>
          <button class="btn ghost" data-fav="${lot.id}">Избранное</button>
          <button class="btn ghost" data-complain="${lot.id}">Жалоба</button>
        </div>
      </article>`,
    )
    .join("");
  return `
    ${state.notice ? `<p class="notice">${state.notice}</p>` : ""}
    ${state.me ? "" : `<p class="notice">Смотрите объявления. Чтобы продать вещь или предложить цену, сначала выберите роль на экране «Начало».</p>`}
    <div class="card">
      <h3>${sectionTitle}</h3>
      <div class="chips">
        <button class="btn ghost ${!state.section ? "ok" : ""}" data-section="">Все лоты</button>
        <button class="btn ghost ${state.section === "wholesale" ? "ok" : ""}" data-section="wholesale">Опт</button>
        <button class="btn ghost ${state.section === "urgentBuy" ? "ok" : ""}" data-section="urgentBuy">Срочный выкуп</button>
        <button class="btn ghost" data-view="auctions">Аукционы</button>
      </div>
      <label class="field">Поиск<input id="q" value="${state.filters.q}" placeholder="Например, iPhone 15"/></label>
      <label class="field">Город<input id="fCity" placeholder="Калуга" value="${state.filters.city}"/></label>
      <label class="field">Категория
        <select id="fCat"><option value="">Все</option>${CATS.map(([id, title]) => `<option value="${id}" ${state.filters.category === id ? "selected" : ""}>${title}</option>`).join("")}</select>
      </label>
      <input type="hidden" id="fIntent" value="${state.filters.intent}"/>
      <div class="row">
        <button class="btn" id="searchBtn">Найти</button>
        <button class="btn ghost" id="allLotsBtn">Сбросить</button>
      </div>
    </div>
    <div class="grid">${lots || `<div class="card empty"><h3>Пока нет объявлений</h3><p class="muted">Когда продавец выложит вещь, она появится здесь.</p>${state.me ? "" : `<button class="btn" id="entrySeller">Продать вещь</button>`}</div>`}</div>`;
}

async function lotView() {
  const data = await api(`/api/listing/${state.listingId}`);
  if (!data.ok) return `<p class="notice">${data.message || "Лот не найден"}</p>`;
  const lot = data.listing;
  const offers = (lot.offers || []).map((offer) => `<p>${esc(offer.price)} ₽ <button class="btn" data-accept="${esc(offer.id)}">Выбрать</button> <button class="btn ghost" data-share="${esc(offer.userId)}">Открыть телефон</button></p>`).join("");
  const matches = (data.matches || []).map((b) => `<label><input type="checkbox" data-buyer="${esc(b.id)}"/> ${esc(b.name)} · ${esc(b.city || "")}</label>`).join("<br>");
  const auctions = await api("/api/auctions");
  const auction = (auctions.items || []).find((item) => item.listingId === lot.id && item.status === "open");
  const mine = state.me ? await api("/api/mine") : { listings: [] };
  const myLots = (mine.listings || []).filter((item) => item.id !== lot.id && item.status !== "sold");
  return `
    <article class="card lot">
      <img class="ph" src="${photoSrc(lot.photos?.[0])}" alt=""/>
      <h3>${esc(lot.title)}</h3>
      <div class="price">${esc(lot.price)} ₽</div>
      <p class="muted">${esc(lot.city || "")} · ${esc(lot.condition || "состояние не указано")} · комплект: ${esc(lot.kit || "не указан")}</p>
      <p>${lot.phoneHidden ? "Телефон продавца скрыт до его согласия." : `Контакт: ${esc(lot.phone || "не указан")}`}</p>
      <div class="row">
        <button class="btn" data-offer="${lot.id}">Предложить цену</button>
        <button class="btn ghost" data-chat="${lot.id}">Чат по товару</button>
        <button class="btn ghost" data-sharelot="${lot.id}">Поделиться</button>
        <button class="btn ghost" data-fav="${lot.id}">Избранное</button>
        <button class="btn ghost" data-watch="${lot.id}">Следить за ценой</button>
        <button class="btn ghost" data-desc="${lot.id}">Описание</button>
        <button class="btn ghost" data-similar="${lot.id}">Похожие</button>
        <button class="btn ghost" data-auction="${lot.id}">На аукцион</button>
        <button class="btn ghost" data-promote="${lot.id}">Поднять</button>
        ${auction ? `<button class="btn" data-bid="${auction.id}">Ставка на аукцион · ${auction.currentPrice} ₽</button>` : ""}
      </div>
    </article>
    ${myLots.length && state.me && lot.ownerId !== state.me.user.id ? `<div class="card"><h3>Предложить обмен</h3>
      <label class="field">Ваш товар<select id="exMine">${myLots.map((item) => `<option value="${item.id}">${item.title} · ${item.price} ₽</option>`).join("")}</select></label>
      <button class="btn" data-exoffer="${lot.id}">Предложить обмен</button>
    </div>` : ""}
    <div class="card"><h3>Предложения</h3>${offers || "<p class='muted'>Пока нет предложений</p>"}</div>
    ${matches ? `<div class="card"><h3>Отправить заявку скупщикам</h3>${matches}<button class="btn" id="sendReq">Отправить с моего согласия</button></div>` : ""}`;
}

async function shelvesView() {
  const params = new URLSearchParams();
  if (state.filters.city) params.set("city", state.filters.city);
  const data = await api(`/api/shops?${params}`);
  const cards = (data.shops || []).map((shop) => `
    <article class="card shelf">
      <div class="shelf-top">
        <div>
          <h3>${esc(shop.title)}</h3>
          <p class="muted">${esc(ROLE_TITLE[shop.role] || "Перекуп")} · ${esc(shop.city || "город не указан")} · ${shop.listingCount} на полке</p>
        </div>
        <button class="btn" data-shelf="${esc(shop.slug)}">Открыть полку</button>
      </div>
      <div class="shelf-lots">${(shop.preview || []).map((lot) => `<button class="shelf-lot" data-open="${esc(lot.id)}"><b>${esc(lot.title)}</b><span>${esc(lot.price)} ₽</span></button>`).join("") || "<p class='muted'>На полке пока пусто</p>"}</div>
    </article>`).join("");
  return `
    <section class="hero premium">
      <div class="hero-copy">
        <p class="eyebrow">Витрины</p>
        <h1>Полки перекупов</h1>
        <p>У каждого скупщика и магазина своя витрина. Здесь можно выбрать полку и открыть товар.</p>
      </div>
    </section>
    <div class="card">
      <label class="field">Город<input id="shelfCity" placeholder="Калуга" value="${esc(state.filters.city)}"/></label>
      <button class="btn" id="shelfSearch">Найти полки</button>
    </div>
    <div class="grid">${cards || `<div class="card empty"><h3>Полок пока нет</h3><p class="muted">Полка появится, когда перекуп создаст профиль.</p><button class="btn" id="entryPro">Открыть свою полку</button></div>`}</div>`;
}

async function publicShopView() {
  const shop = await api(`/api/shop/${state.shopSlug}`);
  if (!shop.ok) return `<p class="notice">${shop.message || "Полка не найдена"}</p>`;
  const lots = (shop.listings || []).map((lot) => `<article class="card lot"><h3>${esc(lot.title)}</h3><div class="price">${esc(lot.price)} ₽</div><p class="muted">${esc(lot.city || "")} · ${esc(lot.condition || "состояние не указано")}</p><button class="btn" data-open="${esc(lot.id)}">Открыть карточку</button></article>`).join("");
  return `
    <div class="card">
      <h3>${esc(shop.shop?.title || "Полка")}</h3>
      <p class="muted">${esc(ROLE_TITLE[shop.shop?.role] || "Перекуп")} · ${esc(shop.shop?.city || "")}</p>
      <button class="btn ghost" data-view="shelves">Все полки</button>
    </div>
    <div class="grid">${lots || "<div class='card'><p class='muted'>На этой полке пока нет товаров.</p></div>"}</div>`;
}

async function shopView() {
  if (!state.me) return homeView();
  const shop = await api(`/api/shop/${state.me.shop.slug}`);
  const mine = await api("/api/mine");
  const lots = (shop.listings || []).map((lot) => `<div class="card"><b>${esc(lot.title)}</b><div class="price">${esc(lot.price)} ₽</div><button class="btn ghost" data-open="${lot.id}">Открыть</button></div>`).join("");
  const myLots = (mine.listings || []).map((l) => `<p>${esc(l.title)} · ${esc(l.price)} ₽ · ${esc(l.status)} <button class="btn ghost" data-open="${l.id}">Предложения</button> <button class="btn ghost" data-sold="${l.id}">Продан</button> <button class="btn ghost" data-refresh="${l.id}">Актуально</button></p>`).join("");
  return `
    <section class="hero premium">
      <div class="hero-copy"><p class="eyebrow">Моя витрина</p><h1>${esc(shop.shop?.title || "Моя полка")}</h1><p>${esc(shop.shop?.city || "")}. Это ваша витрина для покупателей и других перекупов.</p></div>
    </section>
    <div class="grid">${lots || "<div class='card'><p class='muted'>Опубликуйте первый товар на полку.</p></div>"}</div>
    <div class="card"><h3>Мои товары и история</h3>${myLots || "<p class='muted'>Пусто</p>"}</div>`;
}

async function chatsView() {
  const mine = state.me ? await api("/api/chats") : { chats: [] };
  const meta = await api("/api/communities");
  const groups = [
    ["talk", "Общение"],
    ["trade", "Торговые разделы"],
    ["info", "Правила и новости"],
    ["pro", "PRO-клуб"],
  ];
  const rooms = groups.map(([kind, title]) => {
    const items = (meta.communities || []).filter((c) => c.kind === kind);
    if (!items.length) return "";
    return `<div class="card"><h3>${title}</h3><div class="rooms">${items.map((c) => `<button class="room ${state.community === c.id ? "active" : ""}" data-community="${c.id}">${esc(c.title)}</button>`).join("")}</div></div>`;
  }).join("");
  const feed = state.community ? await api(`/api/community-feed/${state.community}`) : { messages: [] };
  const chats = (mine.chats || []).map((c) => `<button class="btn ghost" data-openchat="${esc(c.id)}">${esc(c.title)}</button>`).join("");
  const current = (mine.chats || []).find((c) => c.id === state.chatId);
  return `
    <section class="hero premium">
      <div class="hero-copy"><p class="eyebrow">Сообщество</p><h1>Чаты и группа</h1><p>Чат по товару открывается из карточки. Ниже 23 раздела: торговля, ремонт, опт, правила и общение.</p></div>
    </section>
    <div class="card">
      <h3>Группа MARKET PRO</h3>
      <p class="muted">Это общая группа площадки внутри приложения. Здесь продавцы и перекупы обсуждают товар, выкуп и правила. Отдельный групповой чат в MAX создаётся только из аккаунта владельца.</p>
    </div>
    <div class="card"><h3>Чаты по товарам</h3><div class="row">${chats || `<p class='muted'>${state.me ? "Чатов пока нет. Откройте карточку товара и нажмите «Чат»." : "Войдите, чтобы писать продавцу или перекупу."}</p>`}</div>
      ${current ? `<div>${(current.messages || []).map((m) => `<p>${esc(m.text)}</p>`).join("")}<label class="field"><input id="chatText" placeholder="Сообщение"/></label><button class="btn" id="chatSend">Отправить</button></div>` : ""}
    </div>
    ${state.community ? `<div class="card"><h3>Лента раздела</h3>
      ${(feed.messages || []).map((m) => `<p><b>${esc(m.name)}</b>: ${esc(m.text)}</p>`).join("") || "<p class='muted'>В разделе пока тихо.</p>"}
      ${state.me ? `<label class="field"><input id="commText" placeholder="Сообщение в раздел"/></label><button class="btn" id="commSend">Отправить</button>` : `<p class="muted">Чтобы писать в раздел, сначала создайте профиль.</p>`}
    </div>` : ""}
    ${rooms}`;
}

function tradeView() {
  return `
    <section class="hero premium">
      <div class="hero-copy">
        <p class="eyebrow">Торговля</p>
        <h1>Все способы купить и продать</h1>
        <p>Продавец выкладывает вещь. Перекуп держит полку и закупает. Деньги за товар площадка не берёт и не хранит.</p>
      </div>
    </section>
    <div class="card">
      <div class="more-list">
        <button class="more-item" data-view="buy" data-section=""><b>Биржа заявок</b><span>Лоты продавцов по городам</span></button>
        <button class="more-item" data-view="shelves"><b>Полки перекупов</b><span>Витрины скупщиков и магазинов</span></button>
        <button class="more-item" data-view="buy" data-section="wholesale"><b>Оптовые партии</b><span>Несколько единиц одним лотом</span></button>
        <button class="more-item" data-view="buy" data-section="urgentBuy"><b>Срочный выкуп</b><span>Нужно продать быстро</span></button>
        <button class="more-item" data-openroom="exchange"><b>Обмен</b><span>Свой товар на чужой</span></button>
        <button class="more-item" data-view="auctions"><b>Аукционы</b><span>Ставка выше текущей цены</span></button>
        <button class="more-item" data-openroom="repair"><b>Ремонт и запчасти</b><span>Сервис, детали, инструменты</span></button>
        <button class="more-item" data-openroom="want"><b>Ищу товар</b><span>Заявка покупателя в разделе</span></button>
      </div>
    </div>
    <div class="card">
      <h3>Кто здесь работает</h3>
      <p class="muted">Частный продавец — бесплатно. Скупщик, перекуп, комиссионка, розница, опт и сервис открывают полку. Первые 7 дней PRO один раз, затем 500 ₽ за 30 дней. BUSINESS — 1490 ₽. Автосписаний нет.</p>
      ${state.me ? `<button class="btn" data-view="pro">Тариф PRO</button>` : `<button class="btn" id="entryPro">Открыть полку</button>`}
    </div>`;
}

function moreView() {
  if (!state.me) return tradeView();
  const seller = state.me.user.accountType === "seller";
  return `
    <div class="card">
      <h3>Ещё</h3>
      <div class="more-list">
        <button class="more-item" data-view="trade"><b>Торговля</b><span>Опт, выкуп, обмен, аукционы</span></button>
        <button class="more-item" data-view="shelves"><b>Полки перекупов</b><span>Чужие витрины</span></button>
        <button class="more-item" data-view="buy"><b>Биржа</b><span>Все объявления</span></button>
        ${seller ? "" : `<button class="more-item" data-view="pro"><b>PRO</b><span>500 ₽ / 30 дней, чек сам не включает</span></button>`}
        <button class="more-item" data-view="invite"><b>Приглашения</b><span>Постоянные ссылки</span></button>
        <button class="more-item" data-view="profile"><b>Профиль и сделки</b><span>Город, избранное, поддержка</span></button>
      </div>
    </div>`;
}

async function proView() {
  if (!state.me) return homeView();
  const notes = await api("/api/notifications");
  return `
    <div class="card">
      <h3>MARKET PRO — 500 ₽ / 30 дней</h3>
      <p>Сейчас: ${state.me.tariff.trial ? "пробный период" : state.me.tariff.title}. Автосписаний нет.</p>
      <p class="muted">Витрина, массовая загрузка, заявки, торг, поиск, избранное, уведомления, статистика и сообщество.</p>
      ${state.me.user.accountType === "seller" ? "<p>Обычному продавцу платить не нужно.</p>" : `<button class="btn" id="payBtn">Счёт PRO 500 ₽</button><button class="btn ghost" id="payBiz">Счёт BUSINESS 1490 ₽</button><div id="invoiceBox"></div>`}
    </div>
    <div class="card"><h3>Напоминания</h3>${(notes.items || []).map((n) => `<p>${n.text}</p>`).join("") || "<p class='muted'>Пока тихо</p>"}</div>`;
}

async function inviteView() {
  if (!state.me) return homeView();
  const invite = await api("/api/invite");
  const stats = await api("/api/referral-stats");
  const pub = await api("/api/public-invites");
  return `
    <div class="card">
      <h3>${state.me.user.accountType === "seller" ? "Поделиться витриной" : "Пригласить профессионала"}</h3>
      <p class="muted">${invite.start || ""}</p>
      <div>${invite.qr || ""}</div>
      <p>${(invite.text || "").replaceAll("\n", "<br>")}</p>
      <button class="btn" data-copy="${esc(invite.text || invite.start || "")}">Скопировать приглашение</button>
      ${state.me.user.accountType === "seller" ? "<p>Продавцу не нужно платить или приглашать других.</p>" : `<p>Переходы: ${stats.clicks || 0} · регистрации: ${stats.registrations || 0} · оплаты: ${stats.paid || 0} · скидки: ${stats.discounts || 0} ₽</p>`}
    </div>
    <div class="card"><h3>Постоянные ссылки</h3>${(pub.invites || []).map((item) => `<p><b>${esc(item.title)}</b><br>${esc(item.startapp)}<br><button class="btn ghost" data-copy="${esc(item.startapp)}">Скопировать</button></p>`).join("")}</div>`;
}

async function profileView() {
  if (!state.me) return homeView();
  const mine = await api("/api/mine");
  const analytics = await api("/api/analytics");
  return `
    <div class="card">
      <h3>Профиль</h3>
      <label class="field">Город<input id="setCity" value="${state.me.user.city || ""}"/></label>
      <label class="field">Контакты<input id="setContacts" value="${state.me.shop?.contacts || ""}"/></label>
      <button class="btn" id="saveProfile">Сохранить</button>
      <button class="btn ghost" id="logoutBtn">Выйти</button>
      <p class="muted">Телефон не показывается другим, пока вы сами не откроете его в карточке.</p>
    </div>
    <div class="card"><h3>Сделки</h3>${(mine.deals || []).map((d) => `<p>${d.number} · ${d.status}
      <button class="btn ghost" data-deal="${d.id}" data-act="agree">Согласовать</button>
      <button class="btn ghost" data-deal="${d.id}" data-act="complete">Завершить</button></p>`).join("") || "<p class='muted'>Пока нет</p>"}</div>
    <div class="card"><h3>Статистика</h3><p>Активные: ${analytics.active || 0} · продано: ${analytics.sold || 0} · бонусы: ${analytics.bonusRub || 0} ₽</p></div>
    <div class="card"><h3>Избранное</h3>${((await api("/api/favorites")).items || []).map((l) => `<p>${l.title} · ${l.price} ₽</p>`).join("") || "<p class='muted'>Пока пусто</p>"}</div>
    <div class="card"><h3>Мои покупатели и поставщики</h3>${(() => "")()}
      ${((await api("/api/partners")).buyers || []).map((p) => `<p>Покупатель: ${p.name} · ${p.status}</p>`).join("")}
      ${((await api("/api/partners")).suppliers || []).map((p) => `<p>Поставщик: ${p.name} · ${p.status}</p>`).join("")}
      ${!((await api("/api/partners")).buyers || []).length && !((await api("/api/partners")).suppliers || []).length ? "<p class='muted'>Пока нет сделок</p>" : ""}
    </div>
    <div class="card"><h3>Обмены</h3>${((await api("/api/exchanges")).items || []).map((x) => `<p>${x.status} <button class="btn ghost" data-ex="${x.id}" data-ok="1">Принять</button></p>`).join("") || "<p class='muted'>Нет предложений обмена</p>"}</div>
    <div class="card"><h3>Поддержка и апелляция</h3>
      <label class="field"><input id="supportText" placeholder="Как оплатить PRO?"/></label>
      <button class="btn ghost" id="supportBtn">Спросить</button>
      <p id="supportAnswer" class="muted"></p>
      <label class="field"><input id="appealText" placeholder="Текст апелляции"/></label>
      <button class="btn ghost" id="appealBtn">Отправить апелляцию</button>
    </div>`;
}

async function auctionsView() {
  const data = await api("/api/auctions");
  const items = (data.items || []).map((auction) => `<article class="card">
    <b>${auction.listing?.title || auction.listingId}</b>
    <div class="price">${auction.currentPrice} ₽</div>
    <p class="muted">${auction.status} · до ${auction.endsAt || ""}</p>
    ${auction.status === "open" ? `<button class="btn" data-bid="${auction.id}">Сделать ставку</button>` : ""}
    ${auction.listingId ? `<button class="btn ghost" data-open="${auction.listingId}">Карточка</button>` : ""}
  </article>`).join("");
  return `<div class="card"><h3>Аукционы</h3><p class="muted">Победитель рассчитывается напрямую. Площадка деньги не списывает.</p></div><div class="grid">${items || "<p class='muted'>Аукционов нет</p>"}</div>`;
}

async function loadExchange() {
  if (state.section === "wholesale") {
    const data = await api("/api/wholesale");
    state.exchange = data.items || [];
    return;
  }
  if (state.section === "urgentBuy") {
    const data = await api("/api/urgent");
    state.exchange = data.items || [];
    return;
  }
  const params = new URLSearchParams();
  if (state.filters.q) params.set("q", state.filters.q);
  if (state.filters.city) params.set("city", state.filters.city);
  if (state.filters.category) params.set("category", state.filters.category);
  if (state.filters.intent) params.set("intent", state.filters.intent);
  if (state.filters.urgent) params.set("urgent", "1");
  if (state.filters.inStock) params.set("inStock", "1");
  const data = await api(`/api/exchange?${params}`);
  state.exchange = data.listings || [];
}

async function render() {
  nav();
  await refreshMe();
  if (state.me && state.view === "home") {
    state.view = state.me.user.platformRole === "SUPER_OWNER" ? "owner" : state.me.user.accountType === "seller" ? "add" : "shop";
  }
  if (!state.me && state.view === "home" && !state.entry) {
    state.home = await api("/api/home");
    $(homeView());
    return;
  }
  if (!state.me && state.entry) {
    $(homeView());
    return;
  }
  if (!state.me && (state.view === "add" || state.view === "shop" || state.view === "pro" || state.view === "invite" || state.view === "profile")) {
    state.home = await api("/api/home");
    $(homeView());
    return;
  }
  if (!state.me && state.view === "more") {
    $(tradeView());
    return;
  }
  if (state.view === "buy") {
    await loadExchange();
    $(buyView());
  }
  if (state.view === "lot") $(await lotView());
  if (state.view === "auctions") $(await auctionsView());
  if (state.view === "add") $(state.me ? addView() : homeView());
  if (state.view === "shelves") $(await shelvesView());
  if (state.view === "shelf") $(await publicShopView());
  if (state.view === "shop") $(await shopView());
  if (state.view === "chats") $(await chatsView());
  if (state.view === "trade") $(tradeView());
  if (state.view === "more") $(moreView());
  if (state.view === "pro") $(await proView());
  if (state.view === "invite") $(await inviteView());
  if (state.view === "profile") $(await profileView());
  if (state.view === "owner" || state.view === "payments" || state.view === "moderation") $(ownerAppView());
}

function ownerAppView() {
  if (state.me?.user?.platformRole !== "SUPER_OWNER") return homeView();
  return `
    <div class="card">
      <h3>Кабинет владельца</h3>
      <p>Здесь платежи, модерация и приглашения.</p>
      <div class="choice">
        <a class="btn" href="/owner">Открыть кабинет</a>
      </div>
      <p class="muted">Подписку включайте только после поступления денег. Чек сам её не включает.</p>
    </div>`;
}

document.getElementById("nav").onclick = (e) => {
  const view = (e.target.closest("button") || e.target).dataset.view;
  if (!view) return;
  if (view === "home") {
    state.view = "home";
    state.guestBrowse = false;
    state.entry = "";
    return render();
  }
  if (view === "buy") {
    state.section = "";
    if (!state.me) state.guestBrowse = true;
  }
  state.view = view;
  render();
};

async function fileToDataUrl(file) {
  if (!file) return "";
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

document.getElementById("app").onclick = async (e) => {
  const t = e.target.closest("button") || e.target;
  if (t.id === "entrySeller") { state.entry = "seller"; return render(); }
  if (t.id === "entryPro") { state.entry = "pro"; return render(); }
  if (t.dataset.copy) {
    try { await navigator.clipboard.writeText(t.dataset.copy); t.textContent = "Скопировано"; } catch { alert(t.dataset.copy); }
    return;
  }
  if (t.id === "shareMarket") {
    const link = "https://max.ru/id402810962699_bot?startapp=market";
    const text = "Скупка24 MARKET PRO: продать технику бесплатно или открыть полку перекупа.";
    if (navigator.share) {
      try { await navigator.share({ title: "Скупка24 MARKET PRO", text, url: link }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(`${text}\n${link}`); alert("Ссылка скопирована"); } catch { alert(link); }
    return;
  }
  if (t.id === "guestBuy") { state.guestBrowse = true; state.section = ""; state.view = "buy"; return render(); }
  if (t.dataset.openroom) { state.community = t.dataset.openroom; state.view = "chats"; return render(); }
  if (t.dataset.section !== undefined) { state.section = t.dataset.section; state.guestBrowse = true; state.view = "buy"; return render(); }
  if (t.dataset.catgo) { state.filters.category = t.dataset.catgo; state.section = ""; state.guestBrowse = true; state.view = "buy"; return render(); }
  if (t.dataset.view) { state.view = t.dataset.view; if (t.dataset.view === "buy") { state.guestBrowse = true; if (t.dataset.section === undefined) state.section = ""; } return render(); }
  if (t.dataset.shelf) { state.shopSlug = t.dataset.shelf; state.view = "shelf"; return render(); }
  if (t.id === "shelfSearch") { state.filters.city = document.getElementById("shelfCity")?.value || ""; return render(); }
  if (t.id === "backEntry") { state.entry = ""; return render(); }
  if (t.id === "regSeller" || t.id === "regPro") {
    const ref = new URLSearchParams(location.hash.split("?")[1] || "").get("ref") || "";
    if (ref) await api("/api/ref-hit", { method: "POST", body: JSON.stringify({ code: ref }) });
    const payload = t.id === "regSeller"
      ? { accountType: "seller", role: "private", name: document.getElementById("name").value, city: document.getElementById("city").value, referralCode: ref, maxTicket: state.maxTicket }
      : {
          accountType: "pro",
          name: document.getElementById("name").value,
          city: document.getElementById("city").value,
          role: document.getElementById("role").value,
          cities: document.getElementById("cities").value.split(",").map((s) => s.trim()).filter(Boolean),
          categories: [...document.querySelectorAll("[data-cat]:checked")].map((item) => item.value),
          referralCode: ref,
          maxTicket: state.maxTicket,
        };
    const result = await api("/api/register", { method: "POST", body: JSON.stringify(payload) });
    if (!result.ok) return alert(result.message || "Ошибка регистрации");
    state.session = result.sessionId;
    localStorage.setItem("mp_session", state.session);
    notice(t.id === "regSeller" ? "Можно бесплатно подать объявление." : "Профиль создан. Пробный PRO на 7 дней включается один раз.");
    state.view = t.id === "regSeller" ? "add" : "shop";
    return render();
  }
  if (t.id === "voiceBtn") {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) return alert("Голосовой ввод в этом браузере недоступен. Используйте текст или фото.");
    const rec = new Rec();
    rec.lang = "ru-RU";
    rec.onresult = (ev) => { document.getElementById("lotText").value = ev.results[0][0].transcript; };
    rec.start();
    return;
  }
  if (t.id === "draftBtn" || t.id === "bulkBtn") {
    const photo = await fileToDataUrl(document.getElementById("lotPhoto")?.files?.[0]);
    const result = await api(t.id === "bulkBtn" ? "/api/bulk" : "/api/draft", {
      method: "POST",
      body: JSON.stringify({
        text: document.getElementById("lotText").value,
        source: t.id === "bulkBtn" ? "csv" : "text",
        condition: document.getElementById("lotCondition").value,
        photos: photo ? [photo] : [],
      }),
    });
    if (!result.ok) return alert(result.message);
    if (result.drafts?.[0]?.id && photo) await api("/api/photo", { method: "POST", body: JSON.stringify({ draftId: result.drafts[0].id, dataUrl: photo }) });
    state.drafts = result.drafts || [];
    if (result.hint) notice(result.hint);
    return render();
  }
  if (t.id === "pubBtn") {
    const result = await api("/api/publish", { method: "POST", body: JSON.stringify({ draftIds: state.drafts.map((d) => d.id), priorityBuyout: false }) });
    if (!result.ok) return alert(result.message);
    state.drafts = [];
    notice("Объявление опубликовано на бирже. Предложения появятся в карточке.");
    state.view = "shop";
    return render();
  }
  if (t.id === "searchBtn" || t.id === "urgentBtn" || t.id === "stockBtn" || t.id === "allLotsBtn") {
    state.filters.q = document.getElementById("q")?.value || "";
    state.filters.city = document.getElementById("fCity")?.value || "";
    state.filters.category = document.getElementById("fCat")?.value || "";
    state.filters.intent = document.getElementById("fIntent")?.value || "";
    if (t.id === "urgentBtn") state.filters.urgent = state.filters.urgent ? "" : "1";
    if (t.id === "stockBtn") state.filters.inStock = state.filters.inStock ? "" : "1";
    if (t.id === "allLotsBtn") {
      state.section = "";
      state.filters.urgent = "";
      state.filters.inStock = "";
    }
    state.view = "buy";
    return render();
  }
  if (t.dataset.open) { state.listingId = t.dataset.open; state.view = "lot"; return render(); }
  if (t.dataset.chat) {
    const opened = await api("/api/chat-open", { method: "POST", body: JSON.stringify({ listingId: t.dataset.chat }) });
    if (!opened.ok) return alert(opened.message);
    state.chatId = opened.chat.id;
    state.view = "chats";
    return render();
  }
  if (t.dataset.openchat) { state.chatId = t.dataset.openchat; return render(); }
  if (t.id === "chatSend") {
    const result = await api("/api/chat", { method: "POST", body: JSON.stringify({ chatId: state.chatId, text: document.getElementById("chatText").value }) });
    if (!result.ok) return alert(result.message);
    return render();
  }
  if (t.id === "commSend") {
    const result = await api("/api/community-message", { method: "POST", body: JSON.stringify({ communityId: state.community, text: document.getElementById("commText").value }) });
    if (!result.ok) return alert(result.message);
    return render();
  }
  if (t.dataset.offer) {
    const price = prompt("Ваша цена, ₽");
    if (!price) return;
    const result = await api("/api/offer", { method: "POST", body: JSON.stringify({ listingId: t.dataset.offer, price }) });
    alert(result.ok ? "Предложение записано в карточке." : result.message);
    return render();
  }
  if (t.dataset.accept) {
    const result = await api("/api/offer-accept", { method: "POST", body: JSON.stringify({ listingId: state.listingId, offerId: t.dataset.accept }) });
    alert(result.ok ? "Предложение выбрано. Расчёт напрямую между сторонами." : result.message);
    return render();
  }
  if (t.dataset.share) {
    const result = await api("/api/share-phone", { method: "POST", body: JSON.stringify({ listingId: state.listingId, buyerId: t.dataset.share }) });
    alert(result.ok ? "Телефон открыт выбранному участнику." : result.message);
    return render();
  }
  if (t.id === "sendReq") {
    const buyerIds = [...document.querySelectorAll("[data-buyer]:checked")].map((el) => el.dataset.buyer);
    const result = await api("/api/request-buyers", { method: "POST", body: JSON.stringify({ listingId: state.listingId, buyerIds, consent: true }) });
    alert(result.ok ? `Заявка отправлена: ${result.sent.length}` : result.message);
  }
  if (t.dataset.sharelot) {
    const result = await api(`/api/share-listing?listingId=${encodeURIComponent(t.dataset.sharelot)}`);
    alert(result.ok ? result.text : result.message);
  }
  if (t.dataset.eval) {
    const result = await api(`/api/eval?listingId=${encodeURIComponent(t.dataset.eval)}`);
    alert(result.ok ? `По похожим лотам: ${result.marketPrice || "мало данных"} · ${result.liquidity}. ${result.notes.join(" ")}` : result.message);
  }
  if (t.dataset.fav) {
    const result = await api("/api/favorite", { method: "POST", body: JSON.stringify({ listingId: t.dataset.fav }) });
    alert(result.ok ? (result.favorite ? "Добавлено в избранное." : "Убрано из избранного.") : result.message);
  }
  if (t.dataset.watch) {
    const result = await api("/api/watch-price", { method: "POST", body: JSON.stringify({ listingId: t.dataset.watch }) });
    alert(result.ok ? "Сообщим, если цена снизится." : result.message);
  }
  if (t.dataset.desc) {
    const result = await api(`/api/describe?listingId=${encodeURIComponent(t.dataset.desc)}`);
    alert(result.ok ? result.text : result.message);
  }
  if (t.dataset.similar) {
    const result = await api(`/api/similar?listingId=${encodeURIComponent(t.dataset.similar)}`);
    alert(result.ok ? (result.items.map((i) => `${i.title} · ${i.price} ₽`).join("\n") || "Похожих лотов нет") : result.message);
  }
  if (t.dataset.auction) {
    const result = await api("/api/auction", { method: "POST", body: JSON.stringify({ listingId: t.dataset.auction, hours: 24 }) });
    alert(result.ok ? "Аукцион открыт на 24 часа. Оплата площадке не списывается." : result.message);
  }
  if (t.dataset.promote) {
    const result = await api("/api/promote", { method: "POST", body: JSON.stringify({ listingId: t.dataset.promote, kind: "bump" }) });
    alert(result.ok ? result.note : result.message);
  }
  if (t.id === "wholeBtn") {
    state.section = "wholesale";
    state.view = "buy";
    return render();
  }
  if (t.id === "urgentBuyBtn") {
    state.section = "urgentBuy";
    state.view = "buy";
    return render();
  }
  if (t.id === "aucListBtn") {
    state.view = "auctions";
    return render();
  }
  if (t.dataset.bid) {
    const price = prompt("Ваша ставка, ₽");
    if (!price) return;
    const result = await api("/api/auction", { method: "POST", body: JSON.stringify({ auctionId: t.dataset.bid, price }) });
    alert(result.ok ? `Ставка принята: ${result.auction.currentPrice} ₽` : result.message);
    return render();
  }
  if (t.dataset.exoffer) {
    const offerListingId = document.getElementById("exMine")?.value;
    const result = await api("/api/exchange-offer", { method: "POST", body: JSON.stringify({ listingId: t.dataset.exoffer, offerListingId }) });
    alert(result.ok ? "Предложение обмена отправлено. Решение за сторонами." : result.message);
    return render();
  }
  if (t.dataset.react) {
    const result = await api("/api/react", { method: "POST", body: JSON.stringify({ messageId: t.dataset.react }) });
    if (!result.ok) alert(result.message);
    return render();
  }
  if (t.dataset.ex) {
    await api("/api/exchange-offer", { method: "POST", body: JSON.stringify({ exchangeId: t.dataset.ex, accept: true }) });
    return render();
  }
  if (t.dataset.complain) {
    const reason = prompt("Причина жалобы");
    if (!reason) return;
    const result = await api("/api/complaint", { method: "POST", body: JSON.stringify({ listingId: t.dataset.complain, reason }) });
    alert(result.ok ? "Жалоба принята. Автоматической блокировки нет." : result.message);
  }
  if (t.id === "payBtn" || t.id === "payBiz") {
    const result = await api("/api/invoice", { method: "POST", body: JSON.stringify({ tariff: t.id === "payBiz" ? "BUSINESS" : "PRO" }) });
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
  if (t.dataset.refresh) {
    await api("/api/refresh", { method: "POST", body: JSON.stringify({ listingId: t.dataset.refresh }) });
    return render();
  }
  if (t.dataset.deal) {
    const result = await api("/api/deal", { method: "POST", body: JSON.stringify({ dealId: t.dataset.deal, action: t.dataset.act || "complete" }) });
    alert(result.ok ? `Статус: ${result.deal.status}` : result.message);
    return render();
  }
  if (t.dataset.community) {
    state.community = t.dataset.community;
    return render();
  }
  if (t.id === "logoutBtn") {
    await api("/api/logout", { method: "POST", body: "{}" });
    state.session = "";
    state.me = null;
    state.guestBrowse = false;
    state.entry = "";
    localStorage.removeItem("mp_session");
    state.view = "buy";
    return render();
  }
  if (t.id === "saveProfile") {
    await api("/api/profile", { method: "POST", body: JSON.stringify({ city: document.getElementById("setCity").value, contacts: document.getElementById("setContacts").value }) });
    notice("Настройки сохранены.");
    return render();
  }
  if (t.id === "supportBtn") {
    const result = await api("/api/support", { method: "POST", body: JSON.stringify({ text: document.getElementById("supportText").value }) });
    document.getElementById("supportAnswer").textContent = result.answer || "";
  }
  if (t.id === "appealBtn") {
    const result = await api("/api/appeal", { method: "POST", body: JSON.stringify({ text: document.getElementById("appealText").value }) });
    alert(result.ok ? "Апелляция принята." : result.message);
  }
};

function applyLaunch(payload) {
  const join = String(payload || "").toLowerCase().split(/[^a-z]/)[0];
  if (join === "sellers" || join === "customers") state.entry = "seller";
  if (join === "buyers" || join === "suppliers" || join === "pro") state.entry = "pro";
  if (join === "market") state.guestBrowse = false;
}

function launchFromLocation() {
  applyLaunch((location.hash.match(/join\/([a-z]+)/) || [])[1] || "");
  const query = new URLSearchParams(location.search);
  applyLaunch(query.get("WebAppStartParam") || query.get("startapp") || "");
  applyLaunch(window.WebApp?.initDataUnsafe?.start_param || "");
}

launchFromLocation();
window.addEventListener("hashchange", () => {
  launchFromLocation();
  render();
});

if (window.WebApp?.initData) {
  api("/api/max-auth", { method: "POST", body: JSON.stringify({ initData: window.WebApp.initData }) }).then((result) => {
    if (result.startParam) applyLaunch(result.startParam);
    if (result.ok && result.sessionId) {
      state.session = result.sessionId;
      localStorage.setItem("mp_session", state.session);
    } else if (result.ok && result.needsProfile) {
      state.maxTicket = result.ticket;
      state.maxName = result.name || "";
    }
    render();
  });
} else {
  render();
}
