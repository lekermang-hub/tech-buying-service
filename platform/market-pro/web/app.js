const state = {
  session: localStorage.getItem("mp_session") || "",
  me: null,
  view: "home",
  exchange: [],
  drafts: [],
  notice: "",
  filters: { q: "", city: "", category: "", intent: "", urgent: "", inStock: "", minPrice: "", maxPrice: "" },
  section: "",
  chatId: "",
  listingId: "",
  entry: "",
  guestBrowse: false,
  maxTicket: "",
  maxName: "",
  shopSlug: "",
  community: "",
  home: { listings: 0, shops: 0, communities: 23, newest: [], examples: [], shelves: [] },
  draftPhotos: [],
  draftText: "",
  draftCondition: "",
  draftDefects: "",
  draftKit: "",
  draftPrice: "",
  formError: "",
  regName: null,
  regCity: null,
  regCities: "",
  regRole: "buyer_shop",
  regCategories: [],
  priceGuide: null,
  photoNote: "",
  photoBusy: false,
  previewSeen: localStorage.getItem("mp_preview_seen") === "1",
  theme: localStorage.getItem("mp_theme") || "light",
  retail: { category: "", q: "", stock: "", brand: "", storage: "", color: "", sim: "", minPrice: "", maxPrice: "", itemId: "", compare: JSON.parse(localStorage.getItem("mp_retail_compare") || "[]") },
  retailHome: null,
  retailCatalog: null,
  retailItem: null,
};

const CATS = [
  ["apple", "iPhone", "/assets/cat-apple-vivid.jpg"],
  ["android", "Android", "/assets/cat-android-vivid.jpg"],
  ["pc", "Компьютеры", "/assets/cat-pc-vivid.jpg"],
  ["consoles", "Приставки", "/assets/cat-consoles-vivid.jpg"],
  ["electronics", "Техника", "/assets/cat-electronics-vivid.jpg"],
  ["jewelry", "Украшения", "/assets/cat-jewelry-vivid.jpg"],
  ["other", "Другое", "/assets/cat-other-vivid.jpg"],
];
const NAV_ICO = { home: "⌂", shelves: "▣", buy: "☰", chats: "✉", add: "＋", shop: "▤", more: "•••", owner: "★", profile: "☺" };

const DEAL_STATUS = {
  offered: "Предложение отправлено",
  reserved: "Забронировано",
  agreed: "Цена согласована",
  paid_direct: "Ожидает передачи",
  shipped: "Ожидает передачи",
  waiting_peer: "Ожидает подтверждения второй стороны",
  completed: "Сделка завершена",
  cancelled: "Сделка отменена",
  dispute: "Спор",
};

const ROLE_TITLE = {
  buyer_shop: "Скупщик",
  reseller: "Перекупщик",
  commission: "Комиссионный магазин",
  retail: "Розничный магазин",
  wholesale: "Оптовый поставщик",
  service: "Сервисный центр",
};

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const money = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return `${esc(value)}&nbsp;₽`;
  return `${esc(number.toLocaleString("ru-RU"))}&nbsp;₽`;
};
const showCondition = (value) => {
  const text = String(value || "").trim();
  if (text === "хорош") return "хорошее";
  return text;
};
const readFormPrice = (value) => {
  const raw = String(value ?? "").trim().replace(/\s+/g, "").replace(/(?:₽|руб\.?)$/i, "");
  const grouped = /^\d{1,3}([.,]\d{3})+$/.test(raw);
  if (!grouped && !/^\d+$/.test(raw)) return null;
  const price = Number(grouped ? raw.replace(/[.,]/g, "") : raw);
  return price >= 100 && price <= 2000000 ? price : null;
};
const photoSrc = (src) => {
  const value = String(src || "");
  if (value.startsWith("/assets/")) return value;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(value)) return value;
  if (/^https:\/\/(cdn\.poehali\.dev|skypka24\.com)\//i.test(value)) return value;
  if (value.startsWith("/retail-photo/")) return value;
  return "/assets/cat-other-vivid.jpg";
};
const gallery = (photos) => {
  const list = (photos || []).slice(0, 5);
  if (!list.length) return `<img class="ph" src="${photoSrc()}" alt=""/>`;
  return `<div class="gallery">${list.map((src) => `<img src="${photoSrc(src)}" alt=""/>`).join("")}</div>`;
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

function applyTheme() {
  const dark = state.theme === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", dark ? "#101218" : "#17151c");
}

function nav() {
  const navEl = document.getElementById("nav");
  navEl.className = "nav nav-5";
  const items = [
    ["home", "Главная"],
    ["buy", "Биржа"],
    ["add", "Добавить"],
    ["chats", "Чаты"],
    ["profile", "Профиль"],
  ];
  navEl.innerHTML = items
    .map(([id, title]) => `<button class="${state.view === id || (id === "profile" && ["profile", "pro", "invite", "trade", "auctions", "owner", "more", "shop", "shelves"].includes(state.view)) || (id === "buy" && state.view === "lot") ? "active" : ""}" data-view="${id}"><span class="ico">${NAV_ICO[id]}</span>${title}</button>`)
    .join("");
}

function lotCards(items, emptyText) {
  if (!items?.length) return `<p class="muted">${emptyText}</p>`;
  return `<div class="rail">${items.map((lot) => `<button class="lot-mini" data-open="${esc(lot.id)}"><img src="${photoSrc(lot.photos?.[0])}" alt=""/><b>${esc(lot.title)}</b><span>${lot.example ? "Пример" : money(lot.price)}</span><i>${esc([lot.city, showCondition(lot.condition)].filter(Boolean).join(" · "))}</i></button>`).join("")}</div>`;
}

function previewView() {
  return `
    <section class="hero photo preview-hero">
      <img src="/assets/hero-vivid.jpg" alt=""/>
      <div class="hero-copy">
        <p class="eyebrow">MARKET PRO</p>
        <h1>Продать технику или найти свою</h1>
        <p>Вы ставите цену. Покупатель предлагает свою. Телефон открывается только тому, кого вы выберете.</p>
        <p>Фото, модель и состояние — и карточка готова к публикации.</p>
      </div>
    </section>
    <div class="trust-row">
      <span>Цена ваша</span>
      <span>Телефон скрыт</span>
      <span>Без комиссии с продажи</span>
    </div>
    <div class="choice">
      <button class="card menu-card action-card sell" id="entrySeller"><img src="/assets/sell-vivid.jpg" alt=""/><span><b>1. Продать технику</b><div class="muted">Фото, состояние и ваша цена. Покупатели предложат свою.</div></span></button>
      <button class="card menu-card action-card shelf" id="guestBuy"><img src="/assets/trade-vivid.jpg" alt=""/><span><b>2. Посмотреть биржу</b><div class="muted">Цены, фото и город без анкеты.</div></span></button>
      <button class="card menu-card action-card pro" id="entryPro"><img src="/assets/shelf-vivid.jpg" alt=""/><span><b>3. Скупаю и перепродаю</b><div class="muted">Своя полка и 7 дней PRO один раз.</div></span></button>
    </div>
    <div class="card">
      <div class="more-list">
        <button class="more-item" data-view="retail"><b>Новая техника в Калуге</b><span>Каталог Скупка24 без подписки</span></button>
        <button class="more-item" id="scanQr"><b>Открыть по QR-коду</b><span>Камера MAX считает ссылку площадки</span></button>
      </div>
    </div>`;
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
        <section class="hero photo entry-hero"><img src="/assets/sell-vivid.jpg" alt=""/><div class="hero-copy"><h1>Продать вещь</h1><p>Это бесплатно. Имя и город, затем фото, модель и ваша цена. Покупатели увидят карточку, телефон останется скрытым.</p></div></section>
        <div class="card">
          ${state.formError ? `<p class="notice">${esc(state.formError)}</p>` : ""}
          <label class="field">Как к вам обращаться<input id="name" placeholder="Имя" value="${state.regName === null ? maxName : esc(state.regName)}"/></label>
          <label class="field">Город<input id="city" placeholder="Калуга" value="${esc(state.regCity === null ? "Калуга" : state.regCity)}"/></label>
          ${state.maxTicket ? "" : `<p class="muted">Можно продолжить здесь. Если открыть приложение из MAX, профиль сохранится в мессенджере.</p>`}
          <div class="choice">
            <button class="btn" id="regSeller">Продолжить</button>
            <button class="btn ghost" id="backEntry">Назад</button>
          </div>
        </div>`;
    }
    if (state.entry === "pro") {
      return `
        <section class="hero photo entry-hero"><img src="/assets/shelf-vivid.jpg" alt=""/><div class="hero-copy"><h1>Я скупаю технику</h1><p>Первые 7 дней PRO бесплатно, один раз. Потом 500 ₽ за 30 дней. Автосписаний нет.</p></div></section>
        <div class="card">
          ${state.formError ? `<p class="notice">${esc(state.formError)}</p>` : ""}
          <label class="field">Имя или название магазина<input id="name" placeholder="Скупка Центр" value="${state.regName === null ? maxName : esc(state.regName)}"/></label>
          <label class="field">Город<input id="city" placeholder="Калуга" value="${esc(state.regCity === null ? "Калуга" : state.regCity)}"/></label>
          <label class="field">Где ещё работаете<input id="cities" placeholder="Калуга, Тула" value="${esc(state.regCities)}"/></label>
          <div class="field">Что покупаете
            <div class="chips">
              ${[["apple", "iPhone"], ["android", "Android"], ["pc", "Компьютеры"], ["consoles", "Приставки"], ["electronics", "Техника"], ["jewelry", "Украшения"]].map(([id, title]) => `<label><input type="checkbox" data-cat value="${id}" ${state.regCategories.includes(id) ? "checked" : ""}/> ${title}</label>`).join("")}
            </div>
          </div>
          <label class="field">Кто вы
            <select id="role">
              ${[["buyer_shop", "Скупщик"], ["reseller", "Перекупщик"], ["commission", "Комиссионный магазин"], ["retail", "Розничный магазин"], ["wholesale", "Оптовый поставщик"], ["service", "Сервисный центр"]].map(([id, title]) => `<option value="${id}" ${state.regRole === id ? "selected" : ""}>${title}</option>`).join("")}
            </select>
          </label>
          ${state.maxTicket ? "" : `<p class="muted">Можно продолжить здесь. Если открыть приложение из MAX, профиль сохранится в мессенджере.</p>`}
          <div class="choice">
            <button class="btn" id="regPro">Создать профиль</button>
            <button class="btn ghost" id="backEntry">Назад</button>
          </div>
        </div>`;
    }
    return marketHome(hello);
  }
  return marketHome("");
}

function liveSection(title, items, emptyText) {
  if (!items?.length) return "";
  return `<div class="card"><h3>${title}</h3>${lotCards(items, emptyText)}</div>`;
}

function marketHome(hello = "") {
  const home = state.home || {};
  const status = state.me
    ? `Вы вошли как ${esc(state.me.user?.name || "участник")}.`
    : state.maxTicket
      ? "Вход через MAX подтверждён. Выберите действие."
      : "Чтобы сохранить профиль, откройте приложение из MAX.";
  return `
      <p class="notice">${status}</p>
      ${hello && !state.me ? "" : hello}
      <section class="hero photo">
        <img src="/assets/hero-vivid.jpg" alt=""/>
        <div class="hero-copy">
          <p class="eyebrow">MARKET PRO</p>
          <h1>Продать или купить технику</h1>
          <p>Вы ставите цену сами. Покупатели предлагают свою. Телефон открывается только тому, кого вы выберете.</p>
        </div>
      </section>
      <div class="trust-row">
        <span>Продажа бесплатная</span>
        <span>Сделка после согласия обоих</span>
        <span>Деньги площадка не держит</span>
      </div>
      <div class="card steps-card">
        <h3>Как проходит сделка</h3>
        <ol class="deal-steps">
          <li><b>Продавец</b> выкладывает фото и свою цену.</li>
          <li><b>Покупатель</b> предлагает цену. Телефон пока скрыт.</li>
          <li><b>Оба</b> подтверждают сделку. Расчёт напрямую, без оплаты площадке.</li>
        </ol>
      </div>
      <div class="choice">
        <button class="card menu-card action-card sell" id="entrySeller"><img src="/assets/sell-vivid.jpg" alt=""/><span><b>Продать технику</b><div class="muted">Фото, состояние, комплект и ваша цена.</div></span></button>
        <button class="card menu-card action-card shelf" id="guestBuy"><img src="/assets/trade-vivid.jpg" alt=""/><span><b>Смотреть биржу</b><div class="muted">${home.listings ? `Сейчас объявлений: ${home.listings}.` : "Живых объявлений пока нет. Можно посмотреть биржу или выложить первую вещь."}</div></span></button>
      </div>
      ${liveSection("Новые объявления", home.newest, "")}
      ${liveSection("Горячие предложения", home.hot, "")}
      ${liveSection("Срочный выкуп", home.urgent, "")}
      <div class="card search-card">
        <label class="field">Найти товар<input id="homeQ" placeholder="iPhone, ноутбук, приставка" value="${esc(state.filters.q)}"/></label>
        <button class="btn" id="homeSearch">Найти</button>
      </div>
      <div class="card">
        <h3>Категории</h3>
        <div class="cats">${CATS.map(([id, title, img]) => `<button class="cat" data-catgo="${id}"><img src="${img}" alt=""/><span>${title}</span></button>`).join("")}</div>
      </div>
      <button class="card menu-card action-card" data-view="retail"><img src="/assets/cat-apple-vivid.jpg" alt=""/><span><b>Новая техника в Калуге</b><div class="muted">Каталог Скупка24. Заказ без подписки PRO.</div></span></button>
      <button class="card menu-card action-card" id="entryPro"><img src="/assets/shelf-vivid.jpg" alt=""/><span><b>Открыть свою полку</b><div class="muted">Для скупщика, магазина и сервиса.</div></span></button>
      <div class="card">
        <h3>Ещё разделы</h3>
        <div class="more-list">
          <button class="tile" data-view="buy"><img src="/assets/trade-vivid.jpg" alt=""/><span><b>Биржа заявок</b><span>Лоты продавцов по городам и категориям</span></span></button>
          <button class="tile" data-view="shelves"><img src="/assets/shelf-vivid.jpg" alt=""/><span><b>Полки перекупов</b><span>Сейчас полок: ${home.shops || 0}</span></span></button>
          <button class="tile" data-view="trade"><img src="/assets/hero-vivid.jpg" alt=""/><span><b>Опт, выкуп, обмен, аукцион</b><span>Партии, срочная продажа и торг</span></span></button>
          <button class="tile" data-view="chats"><img src="/assets/chats-vivid.jpg" alt=""/><span><b>Чаты и сообщества</b><span>Разделы внутри приложения</span></span></button>
          <button class="more-item" id="scanQr"><b>Открыть по QR-коду</b><span>Сканер MAX</span></button>
        </div>
      </div>
      <div class="card">
        <h3>Примеры карточек</h3>
        <p class="muted">Это образцы оформления, не товары в продаже.</p>
        ${lotCards(home.examples, "Примеры загружаются.")}
      </div>
      <div class="card">
        <button class="btn ghost" id="shareMarket">Поделиться в MAX</button>
        <p class="muted"><a href="/legal">Правила, подписка и персональные данные</a></p>
      </div>`;
}

function retailPrice(item) {
  if (!item) return "Цена уточняется";
  if (item.stale) return "Цена на проверке";
  if (item.askPrice || !item.retailPrice) return "Цену уточняйте";
  return `${item.retailPrice} ₽`;
}

function retailCards(items) {
  if (!items?.length) return `<p class="muted">В этой подборке пока нет реальных товаров.</p>`;
  return `<div class="retail-grid">${items.map((item) => `
    <button class="retail-card" data-retail="${esc(item.id)}">
      <img src="${photoSrc(item.photos?.[0])}" alt=""/>
      <em class="stock-pill ${esc(item.stock || "")}">${esc(item.stockLabel)}</em>
      ${item.photoNote && item.photoNote.includes("заглушка") ? `<em class="muted">${esc(item.photoNote)}</em>` : ""}
      <b>${esc(item.title)}</b>
      <span>${esc([item.storage, item.color, item.region, item.sim].filter(Boolean).join(" · "))}</span>
      <strong>${esc(retailPrice(item))}</strong>
    </button>`).join("")}</div>`;
}

function optionList(values, current, emptyLabel) {
  return `<option value="">${emptyLabel}</option>${(values || []).map((value) => `<option value="${esc(value)}" ${current === value ? "selected" : ""}>${esc(value)}</option>`).join("")}`;
}

function retailView() {
  const home = state.retailHome || {};
  const catalog = state.retailCatalog || { items: [], categories: [] };
  return `
    <section class="hero photo">
      <img src="/assets/hero-vivid.jpg" alt=""/>
      <div class="hero-copy">
        <p class="eyebrow">Скупка24 · Калуга</p>
        <h1>Новая техника</h1>
        <p>Розничный каталог без подписки. Цены и наличие подтверждаются перед выдачей.</p>
      </div>
    </section>
    ${home.stale ? `<div class="card"><p>Последнее подтверждённое обновление: ${esc(home.latestAt || "нет данных")}. Старые цены не выдаются за текущие.</p></div>` : ""}
    <div class="card search-card filter-card">
      <div class="filter-head">
        <h3>Фильтры</h3>
        <span class="muted">${catalog.total || 0} товаров</span>
      </div>
      <label class="field">Поиск<input id="retailQ" value="${esc(state.retail.q)}" placeholder="iPhone, Dyson, Samsung"/></label>
      <div class="chips">
        ${[["", "Все"], ["kaluga", "Калуга"], ["supplier", "У поставщика"], ["preorder", "Под заказ"], ["ask", "Уточнить"]].map(([id, title]) => `<button class="btn ghost ${state.retail.stock === id ? "ok" : ""}" data-retailstock="${id}">${title}</button>`).join("")}
      </div>
      <div class="filter-grid">
        <label class="field">Бренд<select id="retailBrand">${optionList(catalog.facets?.brands || catalog.brands, state.retail.brand, "Все бренды")}</select></label>
        <label class="field">Память<select id="retailStorage">${optionList(catalog.facets?.storages, state.retail.storage, "Любая")}</select></label>
        <label class="field">Цвет<select id="retailColor">${optionList(catalog.facets?.colors, state.retail.color, "Любой")}</select></label>
        <label class="field">SIM<select id="retailSim">${optionList(catalog.facets?.sims, state.retail.sim, "Любая")}</select></label>
        <label class="field">Цена от<input id="retailMin" inputmode="numeric" value="${esc(state.retail.minPrice)}" placeholder="${esc(catalog.facets?.minPrice || "")}"/></label>
        <label class="field">Цена до<input id="retailMax" inputmode="numeric" value="${esc(state.retail.maxPrice)}" placeholder="${esc(catalog.facets?.maxPrice || "")}"/></label>
      </div>
      <div class="row">
        <button class="btn" id="retailSearch">Показать</button>
        <button class="btn ghost" id="retailReset">Сбросить</button>
      </div>
    </div>
    <div class="card">
      <h3>Категории</h3>
      <div class="cats">${(catalog.categories || home.categories || []).map((cat) => `<button class="cat ${state.retail.category === cat.id ? "active" : ""}" data-retailcat="${esc(cat.id)}"><img src="${photoSrc(cat.cover)}" alt=""/><span>${esc(cat.title)} · ${cat.count}</span></button>`).join("") || "<p class='muted'>Категории появятся после импорта прайса.</p>"}</div>
    </div>
    ${state.retail.category || state.retail.q || state.retail.stock || state.retail.brand ? "" : `<div class="card"><h3>Товары в наличии у поставщика</h3>${retailCards(home.inStock)}</div>`}
    <div class="card"><h3>Каталог</h3>${retailCards(catalog.items)}</div>
    <div class="card">
      <button class="btn ghost" data-view="retailCompare">Сравнение</button>
      <button class="btn ghost" data-view="retailOrders">Мои заказы</button>
    </div>`;
}

function retailItemView() {
  const data = state.retailItem || {};
  const item = data.item;
  if (!item) return `<div class="card"><p>Товар не найден.</p><button class="btn" data-view="retail">К каталогу</button></div>`;
  return `
    <div class="card">
      <img class="ph" src="${photoSrc(item.photos?.[0])}" alt=""/>
      <p class="muted">${esc(item.photoNote || "")}</p>
      <h2>${esc(item.title)}</h2>
      <p>${esc([item.storage, item.ram, item.color, item.region, item.sim, item.kit].filter(Boolean).join(" · "))}</p>
      <p class="stat">${esc(retailPrice(item))}</p>
      <p>${esc(item.stockLabel)}</p>
      <p class="muted">${esc(item.fulfillment)}</p>
      <p class="muted">Срок поставщика «на следующий день» для Калуги не обещается без подтверждения логистики.</p>
      <div class="retail-variants">${(data.variants || []).map((variant) => `<button class="btn ghost" data-retail="${esc(variant.id)}">${esc([variant.color, variant.storage, variant.sim, variant.region].filter(Boolean).join(" · ") || variant.title)}</button>`).join("")}</div>
      <button class="btn" data-retailorder="${esc(item.id)}">Заказать</button>
      <button class="btn ghost" data-compare="${esc(item.id)}">Сравнить</button>
      <button class="btn ghost" data-view="retail">Назад</button>
    </div>`;
}

function retailOrderView() {
  const item = state.retailItem?.item;
  const saved = JSON.parse(localStorage.getItem("mp_retail_customer") || "{}");
  if (!item) return `<div class="card"><p>Товар не найден.</p></div>`;
  return `
    <div class="card">
      <h2>Заказ</h2>
      <p>${esc(item.title)} · ${esc(retailPrice(item))}</p>
      <label class="field">Имя<input id="ordName" value="${esc(saved.name || state.me?.name || "")}"/></label>
      <label class="field">Телефон<input id="ordPhone" value="${esc(saved.phone || "")}"/></label>
      <button class="btn ghost" id="maxPhoneOrder" type="button">Взять телефон из MAX</button>
      <label class="field">Город<input id="ordCity" value="${esc(saved.city || "Калуга")}"/></label>
      <label class="field">Получение
        <select id="ordGet"><option value="pickup">Получение в Калуге после подтверждения</option><option value="ask">Уточнить способ</option></select>
      </label>
      <label class="field">Комментарий<textarea id="ordComment"></textarea></label>
      <label class="check"><input id="ordConsent" type="checkbox"/> Согласен на обработку персональных данных</label>
      ${item.stale || item.askPrice ? `<label class="check"><input id="ordRecheck" type="checkbox"/> Понимаю, что цену и наличие проверят перед подтверждением</label>` : ""}
      <button class="btn" id="ordSend">Отправить заказ</button>
      <p class="muted">Предоплата за неподтверждённый товар не принимается.</p>
    </div>`;
}

function retailOrdersView() {
  const ids = JSON.parse(localStorage.getItem("mp_retail_orders") || "[]");
  return `<div class="card"><h2>Мои заказы</h2>${ids.map((id) => `<p data-myorder="${esc(id)}">${esc(id)}</p>`).join("") || "<p class='muted'>Заказов пока нет.</p>"}<button class="btn" data-view="retail">К каталогу</button></div>`;
}

async function retailCompareView() {
  const ids = state.retail.compare || [];
  const items = [];
  for (const id of ids) {
    const data = await api(`/api/retail/item?id=${encodeURIComponent(id)}`);
    if (data.item) items.push(data.item);
  }
  return `<div class="card"><h2>Сравнение</h2>${items.map((item) => `<p><b>${esc(item.title)}</b><br>${esc(retailPrice(item))} · ${esc(item.stockLabel)} · ${esc(item.storage || "")} · ${esc(item.color || "")}</p>`).join("") || "<p class='muted'>Добавьте товары из карточки.</p>"}<button class="btn" data-view="retail">К каталогу</button></div>`;
}

function chipRow(items, current, attr) {
  return `<div class="chips">${items.map((item) => `<button type="button" class="btn ghost ${current === item ? "ok" : ""}" ${attr}="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
}

function priceGuideCard() {
  const guide = state.priceGuide;
  if (!guide) return "";
  if (!guide.count) return `<div class="card guide-card"><h3>Цены на бирже</h3><p class="muted">${esc(guide.message)}</p></div>`;
  const priceLine = guide.count === 1
    ? money(guide.minPrice)
    : guide.minPrice === guide.maxPrice
      ? money(guide.minPrice)
      : `${money(guide.minPrice)} – ${money(guide.maxPrice)}`;
  const caption = guide.count === 1
    ? "Похожее объявление сейчас"
    : guide.minPrice === guide.maxPrice
      ? "Похожие объявления сейчас"
      : `Обычная цена ${money(guide.medianPrice)}`;
  const more = guide.count > guide.samples.length ? `<p class="muted">Показаны ${guide.samples.length} из ${guide.count}.</p>` : "";
  return `<div class="card guide-card">
    <h3>Похожие объявления сейчас</h3>
    <p class="guide-price">${priceLine}</p>
    <p class="muted">${caption}. Цену ставите вы, площадка её не назначает.</p>
    ${guide.samples.map((item) => `<div class="guide-sample"><span><b>${esc(item.title)}</b><i>${esc(item.city || "город не указан")}</i></span><strong>${money(item.price)}</strong></div>`).join("")}
    ${more}
  </div>`;
}

function draftPreview() {
  const price = readFormPrice(state.draftPrice);
  const title = state.draftText.trim() || "Модель появится здесь";
  const photo = state.draftPhotos[0] || "/assets/sell-vivid.jpg";
  return `<div class="card draft-preview" id="draftPreview">
    <p class="eyebrow">Так увидят покупатели</p>
    <div class="draft-preview-row">
      <img src="${photoSrc(photo)}" alt=""/>
      <div>
        <strong>${price ? money(price) : "Цена не указана"}</strong>
        <b>${esc(title)}</b>
        <span>${esc(state.draftCondition || "состояние не указано")} · ${esc(state.draftKit || "комплект не указан")}</span>
      </div>
    </div>
  </div>`;
}

function guestGateView() {
  return `
    <div class="card">
      <p class="eyebrow">Профиль</p>
      <h3>Сохраните профиль в MAX</h3>
      <p>Сделки, избранное и уведомления появляются после входа. Откройте MARKET PRO из чата с ботом, и профиль сохранится сам.</p>
      <div class="choice">
        <button class="btn" id="guestBuy">Смотреть биржу</button>
        <button class="btn ghost" id="entrySeller">Продать технику</button>
      </div>
    </div>
    <div class="card steps-card">
      <h3>Что можно сделать сейчас</h3>
      <p class="muted">Биржу можно смотреть без анкеты. Чтобы выложить вещь, достаточно имени и города.</p>
    </div>`;
}

function refreshDraftPreview() {
  const box = document.getElementById("draftPreview");
  if (!box) return;
  rememberDraftForm();
  box.outerHTML = draftPreview();
}

function addView() {
  const drafts = state.drafts
    .map((d) => `<div class="card draft-card"><p class="eyebrow">Проверьте карточку</p><b>${esc(d.title || d.raw || "Черновик")}</b><div class="price">${d.price ? money(d.price) : "Цена не указана"}</div><div class="draft-facts"><span>${esc(d.condition || "состояние не указано")}</span><span>${esc(d.defects || "дефекты не указаны")}</span><span>${esc(d.kit || "комплект не указан")}</span><span>фото: ${(d.photos || state.draftPhotos).length}</span></div><p class="${d.missing?.length ? "muted" : "draft-ready"}">${d.missing?.length ? "Уточнить: " + esc(d.missing.join(", ")) : "Можно публиковать"}</p></div>`)
    .join("");
  const photoCount = state.draftPhotos.length;
  return `
    ${state.notice ? `<p class="notice">${esc(state.notice)}</p>` : ""}
    <div class="card">
      <p class="eyebrow">Продажа техники</p>
      <h3>Новое объявление</h3>
      <p class="muted">Фото, модель, ваша цена и состояние. Публикация бесплатная.</p>
      ${draftPreview()}
      <div class="field photo-pick"><b>Шаг 1. Фото</b>
        <p class="muted">От 1 до 5 фото: экран, корпус и дефект, если он есть.</p>
        <label class="btn ghost file-btn">Выбрать фото<input id="lotPhoto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*" multiple/></label>
        <p class="notice" id="photoStatus">${esc(state.photoBusy ? "Загружаю фото…" : state.photoNote || (photoCount ? `Фото добавлено: ${photoCount} из 5.` : "Фото ещё не выбраны."))}</p>
        <div class="thumbs">${state.draftPhotos.map((src, i) => `<div class="thumb"><img src="${src}" alt=""/><button type="button" data-rmphoto="${i}">×</button></div>`).join("")}</div>
      </div>
      <label class="field"><b>Шаг 2. Модель и описание</b><textarea id="lotText" rows="3" placeholder="iPhone 15 Pro Max 256 ГБ, Калуга">${esc(state.draftText)}</textarea></label>
      <label class="field"><b>Шаг 3. Ваша цена, ₽</b><input id="lotPrice" inputmode="numeric" placeholder="35000" value="${esc(state.draftPrice)}"/></label>
      <div class="field"><b>Шаг 4. Состояние</b>
        ${chipRow(["как новое", "хорошее", "есть следы", "на запчасти"], state.draftCondition, "data-condition")}
      </div>
      <div class="field"><b>Дефекты</b>
        ${chipRow(["дефектов нет", "царапины", "трещина экрана", "не включается"], state.draftDefects, "data-defect")}
      </div>
      <div class="field"><b>Комплект</b>
        ${chipRow(["только устройство", "коробка и зарядка", "полный комплект"], state.draftKit, "data-kit")}
      </div>
      <details class="more-actions">
        <summary>Уточнить своими словами</summary>
        <label class="field">Состояние<input id="lotCondition" placeholder="или напишите своё состояние" value="${esc(state.draftCondition)}"/></label>
        <label class="field">Дефекты<input id="lotDefects" placeholder="дефектов нет" value="${esc(state.draftDefects)}"/></label>
        <label class="field">Комплект<input id="lotKit" placeholder="что отдаёте вместе с техникой" value="${esc(state.draftKit)}"/></label>
      </details>
      <div class="row">
        <button class="btn" id="draftBtn">Проверить объявление</button>
        <button class="btn ghost" id="voiceBtn">Сказать голосом</button>
        <button class="btn ghost" id="bulkBtn">Список или CSV</button>
      </div>
    </div>
    ${drafts}
    ${priceGuideCard()}
    ${state.drafts.length ? `<button class="btn" id="pubBtn">Опубликовать на бирже</button><p class="muted">После публикации покупатели смогут предложить цену. Телефон останется скрытым.</p>` : ""}`;
}

function buyView() {
  const sectionTitle = state.section === "wholesale" ? "Оптовые партии" : state.section === "urgentBuy" ? "Срочный выкуп" : "Объявления";
  const categoryTitle = CATS.find(([id]) => id === state.filters.category)?.[1] || "";
  const activeFilters = [state.filters.city, categoryTitle, state.filters.minPrice, state.filters.maxPrice, state.filters.inStock ? "в наличии" : "", state.filters.urgent ? "срочные" : ""].filter(Boolean);
  const lots = state.exchange
    .map(
      (lot) => `<button class="lot-tile" data-open="${esc(lot.id)}">
        <img src="${photoSrc(lot.photos?.[0])}" alt=""/>
        <strong>${money(lot.price)}</strong>
        <b>${esc(lot.title)}</b>
        <span>${esc(lot.city || "город не указан")} · ${esc(showCondition(lot.condition) || "состояние не указано")}</span>
      </button>`,
    )
    .join("");
  return `
    ${state.notice ? `<p class="notice">${state.notice}</p>` : ""}
    ${state.me ? "" : `<p class="notice">Смотрите объявления без анкеты. Чтобы продать вещь или предложить цену, достаточно имени и города.</p>`}
    <div class="card search-card">
      <div class="filter-head">
        <h3>${sectionTitle}</h3>
        <span class="muted">${state.exchange.length}</span>
      </div>
      <label class="field">Поиск<input id="q" value="${esc(state.filters.q)}" placeholder="Например, iPhone 15"/></label>
      <div class="chips">
        <button class="btn ghost ${!state.section ? "ok" : ""}" data-section="">Все</button>
        <button class="btn ghost ${state.section === "wholesale" ? "ok" : ""}" data-section="wholesale">Опт</button>
        <button class="btn ghost ${state.section === "urgentBuy" ? "ok" : ""}" data-section="urgentBuy">Срочный выкуп</button>
        <button class="btn ghost" data-view="auctions">Аукционы</button>
      </div>
      ${activeFilters.length ? `<p class="muted">Фильтр: ${esc(activeFilters.join(" · "))}</p>` : ""}
      <details class="more-actions" ${activeFilters.length ? "open" : ""}>
        <summary>Фильтры</summary>
        <label class="field">Город<input id="fCity" placeholder="Калуга" value="${esc(state.filters.city)}"/></label>
        <label class="field">Категория
          <select id="fCat"><option value="">Все</option>${CATS.map(([id, title]) => `<option value="${id}" ${state.filters.category === id ? "selected" : ""}>${title}</option>`).join("")}</select>
        </label>
        <div class="filter-grid">
          <label class="field">Цена от<input id="fMin" inputmode="numeric" value="${esc(state.filters.minPrice)}" placeholder="0"/></label>
          <label class="field">Цена до<input id="fMax" inputmode="numeric" value="${esc(state.filters.maxPrice)}" placeholder="Любая"/></label>
        </div>
        <div class="chips">
          <button class="btn ghost ${state.filters.inStock ? "ok" : ""}" id="fStock">В наличии</button>
          <button class="btn ghost ${state.filters.urgent ? "ok" : ""}" id="fUrgent">Срочные</button>
        </div>
      </details>
      <input type="hidden" id="fIntent" value="${esc(state.filters.intent)}"/>
      <div class="row">
        <button class="btn" id="searchBtn">Найти</button>
        <button class="btn ghost" id="allLotsBtn">Сбросить</button>
      </div>
    </div>
    <div class="lot-grid">${lots || emptyLotsCard(activeFilters)}</div>`;
}

function emptyLotsCard(activeFilters) {
  if (state.section === "wholesale") {
    return `<div class="card empty"><h3>Оптовых партий пока нет</h3><p class="muted">В этом разделе появятся лоты из нескольких единиц. Остальные объявления остаются на общей бирже.</p><button class="btn ghost" data-section="">Все объявления</button></div>`;
  }
  if (state.section === "urgentBuy") {
    return `<div class="card empty"><h3>Срочных объявлений пока нет</h3><p class="muted">Срочный выкуп появится здесь, когда продавец отметит быструю продажу.</p><button class="btn ghost" data-section="">Все объявления</button></div>`;
  }
  if (activeFilters.length || state.filters.q) {
    return `<div class="card empty"><h3>По этому запросу ничего нет</h3><p class="muted">Сбросьте фильтр или измените поиск.</p><button class="btn ghost" id="allLotsBtn">Сбросить</button></div>`;
  }
  return `<div class="card empty"><h3>Биржа только открывается</h3><p class="muted">Живых объявлений пока нет. Первая карточка появится здесь сразу после публикации: фото, цена продавца и скрытый телефон.</p><div class="choice"><button class="btn" id="entrySeller">Выложить первую вещь</button><button class="btn ghost" data-view="retail">Новая техника в Калуге</button></div></div>`;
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
      ${gallery(lot.photos)}
      <h3>${esc(lot.title)}</h3>
      <div class="price">${money(lot.price)}</div>
      <p class="muted">${esc(lot.city || "")} · ${esc(showCondition(lot.condition) || "состояние не указано")}</p>
      <p>Дефекты: ${esc(lot.defects || "продавец не указал")}</p>
      <p>Комплект: ${esc(lot.kit || "продавец не указал")}</p>
      ${lot.example ? `<p class="notice">Это пример карточки, не товар в продаже.</p>` : lot.own ? `<p>Это ваше объявление. Телефон другим не показывается, пока вы сами не откроете его выбранному покупателю.</p>` : `<p>${lot.phoneHidden ? "Телефон скрыт. Продавец откроет его только выбранному покупателю." : `Контакт: ${esc(lot.phone || "не указан")}`}</p>`}
      ${lot.example ? "" : lot.own ? `<ol class="steps-plain"><li>Покупатель предложит цену или напишет вам.</li><li>Вы выбираете предложение и открываете телефон.</li><li>Сделка закрывается, когда обе стороны подтвердят передачу.</li></ol>` : `<ol class="steps-plain"><li>Предложите цену или напишите продавцу.</li><li>Договоритесь о проверке техники.</li><li>Сделка закрывается, когда обе стороны подтвердят передачу.</li></ol>`}
      <div class="row">
        ${lot.example || lot.own ? "" : `<button class="btn" data-buy="${lot.id}">Купить</button>
        <button class="btn" data-offer="${lot.id}">Предложить цену</button>
        <button class="btn ghost" data-chat="${lot.id}">Написать</button>`}
        <button class="btn ghost" data-sharelot="${lot.id}">Поделиться</button>
      </div>
      <details class="more-actions">
        <summary>Ещё действия</summary>
        <div class="row">
          ${lot.example || lot.own ? "" : `<button class="btn ghost" data-reserve="${lot.id}">Забронировать</button>`}
          <button class="btn ghost" data-fav="${lot.id}">Избранное</button>
          <button class="btn ghost" data-watch="${lot.id}">Следить за ценой</button>
          <button class="btn ghost" data-desc="${lot.id}">Описание</button>
          <button class="btn ghost" data-similar="${lot.id}">Похожие</button>
          ${lot.example || lot.own ? "" : `<button class="btn ghost" data-complain="${lot.id}">Жалоба</button>`}
          ${lot.own ? `<button class="btn ghost" data-auction="${lot.id}">На аукцион</button>
          <button class="btn ghost" data-promote="${lot.id}">Поднять</button>` : ""}
          ${auction ? `<button class="btn" data-bid="${auction.id}">Ставка на аукцион · ${auction.currentPrice} ₽</button>` : ""}
        </div>
      </details>
    </article>
    ${myLots.length && state.me && !lot.own ? `<div class="card"><h3>Предложить обмен</h3>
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
    <section class="hero photo">
      <img src="/assets/shelf-vivid.jpg" alt=""/>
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
      <p class="muted">${esc(ROLE_TITLE[shop.shop?.role] || "Перекуп")} · ${esc(shop.shop?.city || "")} · рейтинг ${esc(shop.shop?.rating || 0)} · сделки ${esc(shop.shop?.confirmedDeals || 0)}</p>
      <p class="muted">${esc(shop.shop?.delivery || "Условия доставки продавец не указал.")}</p>
      ${shop.shop?.stockWarning ? `<p class="notice">${esc(shop.shop.stockWarning)}</p>` : ""}
      <div class="row">
        <button class="btn ghost" data-view="shelves">Все полки</button>
        ${state.me && !shop.shop?.own ? `<button class="btn" data-follow="${esc(shop.shop?.slug)}">${shop.shop?.following ? "Отписаться" : "Подписаться"}</button>` : ""}
        <button class="btn ghost" data-copy="${esc(`https://max.ru/id402810962699_bot?startapp=shop_${shop.shop?.slug || ""}`)}">Поделиться витриной</button>
      </div>
    </div>
    <div class="grid">${lots || "<div class='card'><p class='muted'>На этой полке пока нет товаров.</p></div>"}</div>`;
}

async function shopView() {
  if (!state.me) return homeView();
  const shop = await api(`/api/shop/${state.me.shop.slug}`);
  const mine = await api("/api/mine");
  const lots = (shop.listings || []).map((lot) => `<div class="card"><b>${esc(lot.title)}</b><div class="price">${esc(lot.price)} ₽</div><button class="btn ghost" data-open="${lot.id}">Открыть</button></div>`).join("");
  const myLots = (mine.listings || []).map((l) => `<p>${esc(l.title)} · ${esc(l.price)} ₽ · ${esc(l.status)} <button class="btn ghost" data-open="${l.id}">Предложения</button> <button class="btn ghost" data-sold="${l.id}">Продано</button> ${l.status === "sold" || l.status === "hidden" ? `<button class="btn ghost" data-restore="${l.id}">Вернуть на витрину</button>` : ""} <button class="btn ghost" data-refresh="${l.id}">Актуально</button></p>`).join("");
  return `
    <section class="hero premium">
      <div class="hero-copy"><p class="eyebrow">Моя витрина</p><h1>${esc(shop.shop?.title || "Моя полка")}</h1><p>${esc(shop.shop?.city || "")}. Это ваша витрина для покупателей и других перекупов.</p></div>
    </section>
    <div class="grid">${lots || "<div class='card'><p class='muted'>Опубликуйте первый товар на полку.</p></div>"}</div>
    <div class="card"><h3>Мои товары и история</h3>
      <button class="btn" data-view="add">Выложить товар с 1–5 фото</button>
      ${myLots || "<p class='muted'>Пусто</p>"}</div>
    <div class="card">
      <h3>Импорт остатков</h3>
      <p class="muted">CSV или Excel. Сначала предпросмотр, публикация только после подтверждения. Закупочные цены в витрину не попадают.</p>
      <label class="field">Таблица<textarea id="importText" rows="4" placeholder="title,price,city,condition"></textarea></label>
      <button class="btn" id="importPreview">Предпросмотр</button>
      <div id="importBox" class="muted"></div>
    </div>
    <div class="card">
      <h3>LIVE SYNC</h3>
      <p class="muted">CRM продолжает быть основной системой. Витрина обновляет цену, фото, остаток и снимает проданное. IMEI и закупочные цены не публикуются.</p>
      <p><a href="/live-sync">Документация подключения</a></p>
    </div>`;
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
    <section class="hero photo">
      <img src="/assets/chats-vivid.jpg" alt=""/>
      <div class="hero-copy"><p class="eyebrow">Сообщество</p><h1>Чаты и группа</h1><p>Чат по товару открывается из карточки. Ниже ${(meta.communities || []).length} разделов: торговля, ремонт, опт, правила и общение.</p></div>
    </section>
    ${state.me ? "" : `<div class="card">
      <h3>Написать продавцу можно после входа</h3>
      <p>Биржу и карточки можно смотреть сразу. Предложение цены и чат открываются, когда профиль сохранён.</p>
      <div class="choice">
        <button class="btn" data-view="buy">Смотреть биржу</button>
        <button class="btn ghost" id="entrySeller">Продать технику</button>
      </div>
    </div>`}
    <div class="card">
      <h3>Группа MARKET PRO</h3>
      <p class="muted">Это общая группа площадки внутри приложения. Здесь продавцы и перекупы обсуждают товар, выкуп и правила. Отдельный групповой чат в MAX создаётся только из аккаунта владельца.</p>
    </div>
    <div class="card"><h3>Чаты по товарам</h3><div class="row">${chats || `<p class='muted'>${state.me ? "Чатов пока нет. Откройте карточку товара и нажмите «Чат»." : "Войдите, чтобы писать продавцу или перекупу."}</p>`}</div>
      ${current ? `<div>${(current.messages || []).map((m) => `<p>${esc(m.text)}</p>`).join("")}<label class="field"><input id="chatText" placeholder="Сообщение"/></label><button class="btn" id="chatSend">Отправить</button></div>` : ""}
    </div>
    ${state.community ? `<div class="card"><h3>Лента раздела</h3>
      <p class="muted">${esc((meta.communities || []).find((c) => c.id === state.community)?.welcome || "Это раздел внутри приложения, не группа MAX. Карточки товаров отправляйте с биржи.")}</p>
      ${(feed.messages || []).map((m) => `<p><b>${esc(m.name)}</b>: ${esc(m.text)}</p>`).join("") || "<p class='muted'>В разделе пока тихо.</p>"}
      ${state.me ? `<label class="field"><input id="commText" placeholder="Сообщение в раздел"/></label><button class="btn" id="commSend">Отправить</button>` : `<p class="muted">Чтобы писать в раздел, сначала создайте профиль.</p>`}
    </div>` : ""}
    ${rooms}`;
}

function tradeView() {
  return `
    <section class="hero photo">
      <img src="/assets/trade-vivid.jpg" alt=""/>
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
        <button class="more-item" data-view="add"><b>Продать товар</b><span>Карточка и 1–5 фото</span></button>
        <button class="more-item" data-view="trade"><b>Торговля</b><span>Опт, выкуп, обмен, аукционы</span></button>
        <button class="more-item" data-view="shelves"><b>Полки перекупов</b><span>Чужие витрины</span></button>
        <button class="more-item" data-view="buy"><b>Биржа</b><span>Все объявления</span></button>
        ${seller ? "" : `<button class="more-item" data-view="pro"><b>PRO</b><span>500 ₽ / 30 дней, чек сам не включает</span></button>`}
        <button class="more-item" data-view="invite"><b>Приглашения</b><span>Постоянные ссылки</span></button>
        <button class="more-item" data-view="notices"><b>Уведомления</b><span>Сделки, подписка, чаты и заказы</span></button>
        <button class="more-item" data-view="profile"><b>Профиль и сделки</b><span>Город, избранное, поддержка</span></button>
      </div>
    </div>`;
}

async function noticesView() {
  if (!state.me) return `<div class="card"><h3>События</h3><p>Предложения цены, чаты и сделки появятся после входа. Откройте MARKET PRO из MAX, и профиль сохранится сам.</p><div class="choice"><button class="btn" data-view="buy">Смотреть биржу</button><button class="btn ghost" id="entrySeller">Продать технику</button></div></div>`;
  const notes = await api("/api/notifications");
  return `<div class="card"><h2>Уведомления</h2><p class="muted">Сделки, подписка, чаты и заказы. В MAX приходят те же события, если вход был через MAX.</p>${(notes.items || []).map((n) => `<p class="note-item"><b>${esc(n.type || "событие")}</b><br>${esc(n.text)}<br><span class="muted">${esc(n.createdAt || "")}</span></p>`).join("") || "<p class='muted'>Пока тихо</p>"}</div>`;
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
      <div class="more-list">
        <button class="more-item" data-view="shelves"><b>Полки</b><span>Витрины и подписки</span></button>
        <button class="more-item" data-view="shop"><b>Моя витрина</b><span>Ваши товары и остатки</span></button>
        <button class="more-item" data-view="pro"><b>Подписка</b><span>PRO 500 ₽ / 30 дней, чек сам не включает</span></button>
        <button class="more-item" data-view="invite"><b>Приглашения</b><span>Ссылка, QR и бонус после оплаты</span></button>
        <button class="more-item" data-view="notices"><b>Уведомления</b><span>Сделки, подписка, чаты и заказы</span></button>
        ${state.me.user.platformRole === "SUPER_OWNER" ? `<a class="more-item" href="/owner"><b>Кабинет владельца</b><span>Платежи, развитие и модерация</span></a>` : ""}
      </div>
      <label class="field">Город<input id="setCity" value="${state.me.user.city || ""}"/></label>
      <label class="field">Контакты<input id="setContacts" value="${state.me.shop?.contacts || state.me.user?.contacts || ""}"/></label>
      <button class="btn ghost" id="maxPhoneBtn">Взять телефон из MAX</button>
      <button class="btn" id="saveProfile">Сохранить</button>
      <button class="btn ghost" id="logoutBtn">Выйти</button>
      <p class="muted">Телефон не показывается другим, пока вы сами не откроете его в карточке.</p>
    </div>
    <div class="card"><h3>Сделки</h3>${(mine.deals || []).map((d) => `<p>${d.number} · ${esc(DEAL_STATUS[d.status] || d.status)}
      <button class="btn ghost" data-deal="${d.id}" data-act="agree">Согласовать</button>
      <button class="btn ghost" data-deal="${d.id}" data-act="complete">Завершить</button>
      ${d.status === "completed" ? `<button class="btn ghost" data-review="${d.id}">Отзыв</button>` : ""}</p>`).join("") || "<p class='muted'>Пока нет</p>"}</div>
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
  if (state.filters.minPrice) params.set("minPrice", state.filters.minPrice);
  if (state.filters.maxPrice) params.set("maxPrice", state.filters.maxPrice);
  const data = await api(`/api/exchange?${params}`);
  state.exchange = data.listings || [];
}

function markDraftChip(attr, value) {
  document.querySelectorAll(`[${attr}]`).forEach((btn) => {
    btn.classList.toggle("ok", btn.getAttribute(attr) === value);
  });
}

function rememberRegForm() {
  const name = document.getElementById("name");
  const city = document.getElementById("city");
  const cities = document.getElementById("cities");
  const role = document.getElementById("role");
  if (name) state.regName = name.value;
  if (city) state.regCity = city.value;
  if (cities) state.regCities = cities.value;
  if (role) state.regRole = role.value;
  if (document.querySelector("[data-cat]")) {
    state.regCategories = [...document.querySelectorAll("[data-cat]:checked")].map((item) => item.value);
  }
}

function rememberDraftForm() {
  const text = document.getElementById("lotText");
  const condition = document.getElementById("lotCondition");
  const defects = document.getElementById("lotDefects");
  const kit = document.getElementById("lotKit");
  const price = document.getElementById("lotPrice");
  if (text) state.draftText = text.value;
  if (condition) state.draftCondition = condition.value;
  if (defects) state.draftDefects = defects.value;
  if (kit) state.draftKit = kit.value;
  if (price) state.draftPrice = price.value;
}

function syncMaxChrome() {
  const bridge = window.MarketMax;
  if (!bridge) return;
  const nested = !["home", "preview", "buy"].includes(state.view) || Boolean(state.entry) || Boolean(state.listingId && state.view === "lot");
  bridge.syncBackButton(nested || state.view !== "home", () => {
    if (state.view === "lot") {
      state.view = "buy";
      state.listingId = "";
    } else if (state.entry && !state.me) {
      state.entry = "";
      state.view = "home";
    } else {
      state.view = "home";
      state.entry = "";
    }
    render();
  });
  bridge.setClosingGuard(state.draftPhotos.length > 0 || Boolean(state.draftText) || state.view === "add");
}

async function render() {
  applyTheme();
  await refreshMe();
  if (state.me && state.entry) {
    state.view = state.entry === "seller" ? "add" : "shop";
    state.entry = "";
  }
  nav();
  syncMaxChrome();
  if (!state.previewSeen && !state.entry && (state.view === "home" || state.view === "preview")) {
    $(previewView());
    return;
  }
  if (state.view === "home" && !state.entry) {
    state.home = await api("/api/home");
    $(homeView());
    return;
  }
  if (state.view === "retail") {
    state.retailHome = await api("/api/retail/home");
    state.retailCatalog = await api(`/api/retail/catalog?${new URLSearchParams({
      category: state.retail.category,
      q: state.retail.q,
      stock: state.retail.stock,
      brand: state.retail.brand,
      storage: state.retail.storage,
      color: state.retail.color,
      sim: state.retail.sim,
      minPrice: state.retail.minPrice,
      maxPrice: state.retail.maxPrice,
      limit: "500",
      spread: state.retail.category || state.retail.q || state.retail.brand ? "" : "1",
    })}`);
    $(retailView());
    return;
  }
  if (state.view === "retailItem") {
    state.retailItem = await api(`/api/retail/item?id=${encodeURIComponent(state.retail.itemId)}`);
    $(retailItemView());
    return;
  }
  if (state.view === "retailOrder") {
    state.retailItem = await api(`/api/retail/item?id=${encodeURIComponent(state.retail.itemId)}`);
    $(retailOrderView());
    return;
  }
  if (state.view === "retailOrders") {
    $(retailOrdersView());
    return;
  }
  if (state.view === "retailCompare") {
    $(await retailCompareView());
    return;
  }
  if (state.view === "notices") {
    $(await noticesView());
    return;
  }
  if (!state.me && state.entry && state.view === "home") {
    $(homeView());
    return;
  }
  if (!state.me && state.view === "add") {
    state.previewSeen = true;
    state.entry = "seller";
    state.view = "home";
    $(homeView());
    return;
  }
  if (!state.me && state.view === "profile") {
    $(guestGateView());
    return;
  }
  if (!state.me && (state.view === "shop" || state.view === "pro" || state.view === "invite")) {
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
  if (state.view === "profile") $(state.me ? await profileView() : guestGateView());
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
  state.notice = "";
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
  if (view !== "add") {
    state.entry = "";
    state.formError = "";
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

async function compressPhoto(file) {
  if (!file) return "";
  try {
    const bitmap = await createImageBitmap(file);
    const max = 1280;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let quality = 0.8;
    let data = canvas.toDataURL("image/jpeg", quality);
    while (data.length > 480000 && quality > 0.42) {
      quality -= 0.08;
      data = canvas.toDataURL("image/jpeg", quality);
    }
    return data;
  } catch {
    const raw = await fileToDataUrl(file);
    return /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(raw) ? raw : "";
  }
}

document.getElementById("app").addEventListener("focusin", (e) => {
  if (e.target.matches("input, textarea, select")) e.target.scrollIntoView({ block: "center", behavior: "smooth" });
});

document.getElementById("app").addEventListener("input", (e) => {
  if (["lotText", "lotPrice", "lotCondition", "lotDefects", "lotKit"].includes(e.target.id)) refreshDraftPreview();
});

document.getElementById("app").onchange = async (e) => {
  if (e.target.id !== "lotPhoto") return;
  if (state.photoBusy) return;
  rememberDraftForm();
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  const room = 5 - state.draftPhotos.length;
  if (room <= 0) {
    state.photoNote = "Уже 5 фото. Удалите лишнее, если нужно заменить.";
    return render();
  }
  const picked = files.slice(0, room);
  state.photoBusy = true;
  state.photoNote = `Загружаю фото: ${picked.length} шт.`;
  render();
  let added = 0;
  let failed = 0;
  for (const file of picked) {
    const photo = await compressPhoto(file);
    if (!photo) {
      failed += 1;
      continue;
    }
    if (photo.length > 550000) {
      failed += 1;
      continue;
    }
    if (state.draftPhotos.length >= 5) break;
    state.draftPhotos.push(photo);
    added += 1;
  }
  state.photoBusy = false;
  if (added && !failed) state.photoNote = `Фото добавлено: ${state.draftPhotos.length} из 5. Описание сохранено, можно проверять объявление.`;
  else if (added) state.photoNote = `Добавлено ${added}. Не прочитано: ${failed}. Нужен JPEG, PNG, WEBP или фото, которое MAX открывает. Сейчас ${state.draftPhotos.length} из 5.`;
  else state.photoNote = "Фото не добавилось. Выберите JPEG, PNG или WEBP и повторите.";
  if (files.length > room) state.photoNote += " Лишние файлы сверх 5 не взяты.";
  window.MarketMax?.haptic(added ? "medium" : "light");
  render();
};

document.getElementById("app").onclick = async (e) => {
  const t = e.target.closest("button") || e.target;
  if (t.id === "skipPreview" || t.id === "guestBuy") {
    state.previewSeen = true;
    localStorage.setItem("mp_preview_seen", "1");
    state.entry = "";
    state.formError = "";
    state.guestBrowse = t.id === "guestBuy";
    state.section = "";
    state.view = t.id === "guestBuy" ? "buy" : "home";
    return render();
  }
  if (t.id === "themeBtn") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("mp_theme", state.theme);
    applyTheme();
    return;
  }
  if (t.id === "homeSearch") {
    state.filters.q = document.getElementById("homeQ")?.value || "";
    state.entry = "";
    state.formError = "";
    state.view = "buy";
    return render();
  }
  if (t.id === "entrySeller") { state.previewSeen = true; localStorage.setItem("mp_preview_seen", "1"); state.formError = ""; state.entry = "seller"; state.view = "home"; return render(); }
  if (t.id === "entryPro") { state.previewSeen = true; localStorage.setItem("mp_preview_seen", "1"); state.formError = ""; state.entry = "pro"; state.view = "home"; return render(); }
  if (t.dataset.copy) {
    try { await navigator.clipboard.writeText(t.dataset.copy); t.textContent = "Скопировано"; } catch { alert(t.dataset.copy); }
    return;
  }
  if (t.id === "shareMarket") {
    const link = window.MarketMax?.marketLink("market") || "https://max.ru/id402810962699_bot?startapp=market";
    const text = "Скупка24 MARKET PRO: продать технику бесплатно или открыть полку перекупа.";
    const shared = await window.MarketMax?.shareMarket?.(text, link);
    if (shared === "copied") alert("Ссылка скопирована");
    else if (shared === "failed") alert(link);
    return;
  }
  if (t.id === "scanQr") {
    const scanned = await window.MarketMax?.scanMaxCode();
    if (!scanned?.ok) return alert(scanned?.message || "Сканер QR доступен внутри MAX.");
    const payload = window.MarketMax.startParamFromScan(scanned.value);
    if (!payload) return alert("Этот QR не ведёт на MARKET PRO.");
    applyLaunch(payload);
    state.previewSeen = true;
    return render();
  }
  if (t.id === "maxPhoneBtn" || t.id === "maxPhoneOrder") {
    const phone = await window.MarketMax?.requestMaxPhone();
    if (!phone?.ok) return alert(phone?.message || "Не удалось получить телефон.");
    if (t.id === "maxPhoneOrder") {
      const input = document.getElementById("ordPhone");
      if (input) input.value = phone.phone;
      notice("Телефон из MAX подставлен в заказ.");
      return;
    }
    const saved = await api("/api/max-contact", { method: "POST", body: JSON.stringify(phone) });
    if (!saved.ok) return alert(saved.message || "MAX не подтвердил номер.");
    const input = document.getElementById("setContacts");
    if (input) input.value = saved.phone;
    notice(saved.message);
    return render();
  }
  if (t.id === "guestBuy") { state.entry = ""; state.formError = ""; state.guestBrowse = true; state.section = ""; state.view = "buy"; return render(); }
  if (t.dataset.openroom) { state.entry = ""; state.formError = ""; state.community = t.dataset.openroom; state.view = "chats"; return render(); }
  if (t.dataset.section !== undefined) { state.entry = ""; state.formError = ""; state.section = t.dataset.section; state.guestBrowse = true; state.view = "buy"; return render(); }
  if (t.dataset.catgo) { state.entry = ""; state.formError = ""; state.filters.category = t.dataset.catgo; state.section = ""; state.guestBrowse = true; state.view = "buy"; return render(); }
  if (t.dataset.view) { state.notice = ""; state.view = t.dataset.view; if (t.dataset.view !== "add") { state.entry = ""; state.formError = ""; } if (t.dataset.view === "buy") { state.guestBrowse = true; if (t.dataset.section === undefined) state.section = ""; } if (t.dataset.view === "retail") state.previewSeen = true; return render(); }
  if (t.dataset.retailcat) { state.retail.category = t.dataset.retailcat; state.view = "retail"; return render(); }
  if (t.dataset.retail) { state.retail.itemId = t.dataset.retail; state.view = "retailItem"; return render(); }
  if (t.dataset.retailorder) { state.retail.itemId = t.dataset.retailorder; state.view = "retailOrder"; return render(); }
  if (t.dataset.compare) {
    state.retail.compare = [...new Set([...(state.retail.compare || []), t.dataset.compare])].slice(0, 4);
    localStorage.setItem("mp_retail_compare", JSON.stringify(state.retail.compare));
    alert("Товар добавлен к сравнению.");
    return;
  }
  if (t.dataset.retailstock !== undefined) {
    state.retail.stock = t.dataset.retailstock;
    return render();
  }
  if (t.id === "retailSearch") {
    state.retail.q = document.getElementById("retailQ")?.value || "";
    state.retail.brand = document.getElementById("retailBrand")?.value || "";
    state.retail.storage = document.getElementById("retailStorage")?.value || "";
    state.retail.color = document.getElementById("retailColor")?.value || "";
    state.retail.sim = document.getElementById("retailSim")?.value || "";
    state.retail.minPrice = document.getElementById("retailMin")?.value || "";
    state.retail.maxPrice = document.getElementById("retailMax")?.value || "";
    return render();
  }
  if (t.id === "retailReset") {
    state.retail = { ...state.retail, category: "", q: "", stock: "", brand: "", storage: "", color: "", sim: "", minPrice: "", maxPrice: "" };
    return render();
  }
  if (t.id === "ordSend") {
    const payload = {
      productId: state.retail.itemId,
      name: document.getElementById("ordName").value,
      phone: document.getElementById("ordPhone").value,
      city: document.getElementById("ordCity").value || "Калуга",
      fulfillment: document.getElementById("ordGet").value,
      comment: document.getElementById("ordComment").value,
      consent: document.getElementById("ordConsent").checked,
      acceptPriceCheck: Boolean(document.getElementById("ordRecheck")?.checked),
    };
    const result = await api("/api/retail/order", { method: "POST", body: JSON.stringify(payload) });
    if (!result.ok) return alert(result.message || "Не удалось оформить заказ.");
    localStorage.setItem("mp_retail_customer", JSON.stringify({ name: payload.name, phone: payload.phone, city: payload.city }));
    const ids = JSON.parse(localStorage.getItem("mp_retail_orders") || "[]");
    localStorage.setItem("mp_retail_orders", JSON.stringify([result.order.id, ...ids].slice(0, 20)));
    alert(`Заказ ${result.order.number} принят. Цена будет подтверждена перед выдачей.`);
    state.view = "retailOrders";
    return render();
  }
  if (t.dataset.shelf) { state.shopSlug = t.dataset.shelf; state.view = "shelf"; return render(); }
  if (t.dataset.follow) {
    const result = await api("/api/shop-follow", { method: "POST", body: JSON.stringify({ slug: t.dataset.follow }) });
    alert(result.ok ? (result.following ? "Вы подписались на витрину." : "Подписка снята.") : result.message);
    return render();
  }
  if (t.id === "importPreview") {
    const result = await api("/api/import/preview", { method: "POST", body: JSON.stringify({ text: document.getElementById("importText")?.value || "" }) });
    const box = document.getElementById("importBox");
    if (box) box.textContent = result.ok ? `Строк: ${result.total}. Дублей в предпросмотре: ${result.duplicates}. ${result.note}` : (result.message || "Нужна регистрация.");
    return;
  }
  if (t.id === "shelfSearch") { state.filters.city = document.getElementById("shelfCity")?.value || ""; return render(); }
  if (t.id === "backEntry") { state.entry = ""; state.formError = ""; return render(); }
  if (t.id === "regSeller" || t.id === "regPro") {
    const ref = new URLSearchParams(location.hash.split("?")[1] || "").get("ref") || "";
    if (ref) await api("/api/ref-hit", { method: "POST", body: JSON.stringify({ code: ref }) });
    rememberRegForm();
    state.regName = String(state.regName || "").trim();
    state.regCity = String(state.regCity || "").trim();
    if (!state.regName || !state.regCity) {
      state.formError = "Укажите имя и город.";
      return render();
    }
    state.formError = "";
    const payload = t.id === "regSeller"
      ? { accountType: "seller", role: "private", name: state.regName, city: state.regCity, referralCode: ref, maxTicket: state.maxTicket }
      : {
          accountType: "pro",
          name: state.regName,
          city: state.regCity,
          role: state.regRole,
          cities: state.regCities.split(",").map((s) => s.trim()).filter(Boolean),
          categories: state.regCategories,
          referralCode: ref,
          maxTicket: state.maxTicket,
        };
    const result = await api("/api/register", { method: "POST", body: JSON.stringify(payload) });
    if (!result.ok) {
      state.formError = result.message || "Не удалось создать профиль.";
      return render();
    }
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
    rec.onresult = (ev) => {
      const input = document.getElementById("lotText");
      if (!input) return;
      input.value = ev.results[0][0].transcript;
      refreshDraftPreview();
    };
    rec.start();
    return;
  }
  if (t.dataset.rmphoto !== undefined) {
    rememberDraftForm();
    state.draftPhotos.splice(Number(t.dataset.rmphoto), 1);
    state.photoNote = state.draftPhotos.length ? `Осталось фото: ${state.draftPhotos.length} из 5.` : "Фото удалены. Добавьте хотя бы одно.";
    return render();
  }
  if (t.dataset.condition) {
    rememberDraftForm();
    state.draftCondition = t.dataset.condition;
    const input = document.getElementById("lotCondition");
    if (input) input.value = state.draftCondition;
    markDraftChip("data-condition", state.draftCondition);
    refreshDraftPreview();
    return;
  }
  if (t.dataset.defect) {
    rememberDraftForm();
    state.draftDefects = t.dataset.defect;
    const input = document.getElementById("lotDefects");
    if (input) input.value = state.draftDefects;
    markDraftChip("data-defect", state.draftDefects);
    return;
  }
  if (t.dataset.kit) {
    rememberDraftForm();
    state.draftKit = t.dataset.kit;
    const input = document.getElementById("lotKit");
    if (input) input.value = state.draftKit;
    markDraftChip("data-kit", state.draftKit);
    refreshDraftPreview();
    return;
  }
  if (t.id === "draftBtn" || t.id === "bulkBtn") {
    rememberDraftForm();
    if (t.id === "draftBtn") {
      const modelText = String(state.draftText || "").trim();
      state.priceGuide = modelText ? await api(`/api/price-guide?q=${encodeURIComponent(modelText)}`) : null;
    }
    const showGuide = async () => {
      await render();
      (document.querySelector(".guide-card") || document.getElementById("photoStatus"))?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    if (t.id === "draftBtn" && !state.draftPhotos.length) {
      state.photoNote = "Сначала добавьте хотя бы одно фото. Так покупатель увидит состояние техники.";
      return showGuide();
    }
    if (t.id === "draftBtn" && !String(state.draftCondition || "").trim()) {
      notice("Отметьте состояние. Покупатель должен видеть его до предложения цены.");
      return showGuide();
    }
    const priceValue = readFormPrice(state.draftPrice);
    if (t.id === "draftBtn" && !String(state.draftText || "").trim()) {
      notice("Напишите модель. По фото площадка её не угадывает.");
      return render();
    }
    if (t.id === "draftBtn" && !priceValue) {
      notice("Укажите свою цену целым числом, например 35000 или 35 000.");
      return showGuide();
    }
    const result = await api(t.id === "bulkBtn" ? "/api/bulk" : "/api/draft", {
      method: "POST",
      body: JSON.stringify({
        text: document.getElementById("lotText").value,
        source: t.id === "bulkBtn" ? "csv" : "text",
        condition: state.draftCondition,
        defects: state.draftDefects,
        kit: state.draftKit,
        price: priceValue || undefined,
        single: t.id === "draftBtn",
        photos: state.draftPhotos.slice(0, 5),
      }),
    });
    if (!result.ok) {
      notice(result.message || "Не удалось собрать карточку.");
      return render();
    }
    state.drafts = result.drafts || [];
    state.priceGuide = state.drafts.length === 1 ? await api(`/api/price-guide?q=${encodeURIComponent(state.draftText)}`) : null;
    notice(result.hint || "Карточка собрана. Проверьте цену и состояние, затем опубликуйте.");
    window.MarketMax?.haptic("medium");
    await render();
    document.getElementById("pubBtn")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  if (t.id === "pubBtn") {
    const result = await api("/api/publish", { method: "POST", body: JSON.stringify({ draftIds: state.drafts.map((d) => d.id), priorityBuyout: false }) });
    if (!result.ok) {
      notice(result.message || "Не удалось опубликовать объявление.");
      return render();
    }
    state.drafts = [];
    state.draftPhotos = [];
    state.draftText = "";
    state.draftCondition = "";
    state.draftDefects = "";
    state.draftKit = "";
    state.draftPrice = "";
    state.priceGuide = null;
    state.photoNote = "";
    notice("Объявление опубликовано. Покупатели увидят фото, состояние и вашу цену. Телефон скрыт.");
    if (result.listings?.[0]?.id) {
      state.listingId = result.listings[0].id;
      state.view = "lot";
    } else {
      state.view = "buy";
      state.guestBrowse = true;
    }
    return render();
  }
  if (t.id === "searchBtn" || t.id === "urgentBtn" || t.id === "stockBtn" || t.id === "allLotsBtn" || t.id === "fStock" || t.id === "fUrgent") {
    state.filters.q = document.getElementById("q")?.value || "";
    state.filters.city = document.getElementById("fCity")?.value || "";
    state.filters.category = document.getElementById("fCat")?.value || "";
    state.filters.intent = document.getElementById("fIntent")?.value || "";
    state.filters.minPrice = document.getElementById("fMin")?.value || "";
    state.filters.maxPrice = document.getElementById("fMax")?.value || "";
    if (t.id === "urgentBtn" || t.id === "fUrgent") state.filters.urgent = state.filters.urgent ? "" : "1";
    if (t.id === "stockBtn" || t.id === "fStock") state.filters.inStock = state.filters.inStock ? "" : "1";
    if (t.id === "allLotsBtn") {
      state.section = "";
      state.filters = { q: "", city: "", category: "", intent: "", urgent: "", inStock: "", minPrice: "", maxPrice: "" };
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
  if (t.dataset.buy || t.dataset.reserve) {
    const result = await api("/api/reserve", { method: "POST", body: JSON.stringify({ listingId: t.dataset.buy || t.dataset.reserve }) });
    alert(result.ok ? "Товар забронирован. Расчёт напрямую между сторонами." : result.message);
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
  if (t.dataset.restore) {
    await api("/api/restore", { method: "POST", body: JSON.stringify({ listingId: t.dataset.restore }) });
    return render();
  }
  if (t.dataset.refresh) {
    await api("/api/refresh", { method: "POST", body: JSON.stringify({ listingId: t.dataset.refresh }) });
    return render();
  }
  if (t.dataset.deal) {
    const result = await api("/api/deal", { method: "POST", body: JSON.stringify({ dealId: t.dataset.deal, action: t.dataset.act || "complete" }) });
    alert(result.ok ? `Статус: ${DEAL_STATUS[result.deal.status] || result.deal.status}` : result.message);
    return render();
  }
  if (t.dataset.review) {
    const text = prompt("Короткий отзыв после сделки");
    if (!text) return;
    const result = await api("/api/review", { method: "POST", body: JSON.stringify({ dealId: t.dataset.review, rating: 5, text }) });
    alert(result.ok ? "Отзыв сохранён." : result.message);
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
  if (join === "market") {
    state.entry = "";
    state.guestBrowse = true;
    state.previewSeen = true;
    state.section = "";
    state.view = "buy";
  }
  if (join === "sellers" || join === "customers" || join === "buyers" || join === "suppliers" || join === "pro") {
    state.previewSeen = true;
    state.view = "home";
    state.formError = "";
  }
  if (String(payload || "").startsWith("shop")) {
    state.previewSeen = true;
    state.view = "retail";
    state.retail.category = String(payload).split("_")[1] || "";
  }
  if (String(payload || "").startsWith("item_")) {
    state.previewSeen = true;
    state.view = "retailItem";
    state.retail.itemId = String(payload).slice(5);
  }
}

function launchFromLocation() {
  const query = new URLSearchParams(location.search);
  applyLaunch(window.WebApp?.initDataUnsafe?.start_param || "");
  applyLaunch(query.get("WebAppStartParam") || query.get("startapp") || "");
  applyLaunch((location.hash.match(/join\/([a-z]+)/) || [])[1] || "");
}

applyTheme();
document.getElementById("themeBtn")?.addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  localStorage.setItem("mp_theme", state.theme);
  applyTheme();
});
document.getElementById("noticeBtn")?.addEventListener("click", () => {
  state.entry = "";
  state.formError = "";
  state.view = "notices";
  render();
});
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
