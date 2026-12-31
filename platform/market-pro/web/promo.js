const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function render() {
  const kit = await fetch("/api/promo-kit").then((res) => res.json());
  const sellers = (kit.invites || []).find((item) => item.id === "sellers") || {};
  const buyers = (kit.invites || []).find((item) => item.id === "buyers") || {};
  const market = (kit.invites || []).find((item) => item.id === "market") || {};
  document.getElementById("promo").innerHTML = `
    <section class="hero premium">
      <div class="hero-copy">
        <p class="eyebrow">Скупка24 · Калуга и другие города</p>
        <h1>Продать вещь или открыть свою полку</h1>
        <p>Продавцу размещение бесплатно. Скупщик и перекуп держат витрину и предлагают цену. Площадка не берёт деньги за товар. Телефон скрыт, пока продавец сам его не откроет.</p>
      </div>
    </section>
    <div class="choice">
      <a class="card menu-card action-card" href="${esc(sellers.startapp || "https://max.ru/id402810962699_bot?startapp=sellers")}">
        <span class="mark">01</span>
        <span><b>Продать вещь</b><div class="muted">Бесплатная карточка. Скупщики предлагают цену.</div></span>
      </a>
      <a class="card menu-card action-card" href="${esc(buyers.startapp || "https://max.ru/id402810962699_bot?startapp=buyers")}">
        <span class="mark">02</span>
        <span><b>Я перекуп или скупщик</b><div class="muted">Своя полка, заявки с биржи, 7 дней PRO бесплатно.</div></span>
      </a>
    </div>
    <div class="card">
      <h3>Открыть в MAX</h3>
      <p class="muted">${esc(market.startapp || "")}</p>
      <div class="qr-box">${kit.qr?.market || ""}</div>
      <div class="row">
        <a class="btn" href="${esc(market.startapp || "#")}">Открыть приложение</a>
        <button class="btn ghost" data-copy="${esc(market.startapp || "")}">Скопировать ссылку</button>
      </div>
    </div>
    <div class="card">
      <h3>Как проходит сделка</h3>
      <div class="steps">
        <div class="step"><span class="num">1</span><div><b>Продавец публикует карточку</b><div class="muted">Город, состояние, фото и цена.</div></div></div>
        <div class="step"><span class="num">2</span><div><b>Перекуп видит лот или полку</b><div class="muted">Можно предложить цену и открыть чат.</div></div></div>
        <div class="step"><span class="num">3</span><div><b>Стороны договариваются сами</b><div class="muted">Деньги площадка не держит.</div></div></div>
      </div>
    </div>`;
}

document.getElementById("promo").onclick = async (e) => {
  const btn = e.target.closest("[data-copy]");
  if (!btn) return;
  const ok = await copyText(btn.dataset.copy);
  btn.textContent = ok ? "Ссылка скопирована" : "Скопируйте ссылку вручную";
};

render();
