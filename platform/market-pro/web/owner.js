const box = document.getElementById("owner");
const tokenKey = "mp_owner";

async function api(path, options = {}) {
  const token = localStorage.getItem(tokenKey) || "";
  const res = await fetch(path, {
    ...options,
    headers: { "content-type": "application/json", authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });
  return res.json();
}

function login() {
  box.innerHTML = `<div class="card"><h3>Вход владельца</h3><p class="muted">Токен создаётся локально в data/secrets.local.json и не публикуется.</p><label class="field">Токен<input id="tok"/></label><button class="btn" id="in">Открыть AUTOPILOT</button></div>`;
  document.getElementById("in").onclick = () => {
    localStorage.setItem(tokenKey, document.getElementById("tok").value.trim());
    render();
  };
}

async function render() {
  const data = await api("/api/owner/dashboard");
  if (!data.ok) return login();
  box.innerHTML = `
    <section class="hero"><img src="/assets/pro-club.jpg" alt=""/><div class="hero-copy"><h1>AUTOPILOT</h1><p>Владелец видит выгодные закупки, платежи и исключения.</p></div></section>
    <div class="grid">
      <div class="card"><b>Пользователи</b><div class="price">${data.users}</div></div>
      <div class="card"><b>Биржа</b><div class="price">${data.exchange}</div></div>
      <div class="card"><b>Подписки</b><div class="price">${data.revenueSubscriptions} ₽</div></div>
      <div class="card"><b>Сделки</b><div class="price">${data.deals}</div></div>
    </div>
    <div class="card"><h3>Приоритетный выкуп</h3>
      ${(data.interesting || data.priority || []).map((lot) => `<p>${lot.title} · ${lot.price} ₽
        <button class="btn" data-buy="${lot.id}">Покупаю</button>
        <button class="btn ghost" data-skip="${lot.id}">На биржу</button></p>`).join("") || "<p class='muted'>Нет интересных лотов</p>"}
    </div>
    <div class="card"><h3>Платежи</h3>
      ${(data.paymentsPending || []).map((inv) => `<p>${inv.number} · ${inv.amountRub} ₽ · ${inv.status}
        <button class="btn" data-pay="${inv.id}">Подтвердить</button>
        <button class="btn ghost" data-rej="${inv.id}">Отклонить</button></p>`).join("") || "<p class='muted'>Очередь пуста</p>"}
    </div>
    <div class="card"><h3>Споры и жалобы</h3>
      ${(data.disputes || []).map((d) => `<p>${d.number} · ${d.status}</p>`).join("") || "<p class='muted'>Споров нет</p>"}
      ${(data.complaints || []).map((c) => `<p>${c.reason} · ${c.status}</p>`).join("")}
    </div>
    <div class="card"><h3>Настройки</h3>
      <p>PRO: ${data.settings.tariffs.PRO.priceRub} ₽ · приоритет ${data.settings.buyoutSeconds} сек · trial ${data.settings.trialDays} дн.</p>
      <p class="muted">Автопокупка за деньги владельца выключена.</p>
    </div>`;
}

box.onclick = async (e) => {
  const t = e.target;
  if (t.dataset.buy) await api("/api/owner/buyout", { method: "POST", body: JSON.stringify({ listingId: t.dataset.buy, action: "buy" }) });
  if (t.dataset.skip) await api("/api/owner/buyout", { method: "POST", body: JSON.stringify({ listingId: t.dataset.skip, action: "publish" }) });
  if (t.dataset.pay) await api("/api/owner/invoice", { method: "POST", body: JSON.stringify({ invoiceId: t.dataset.pay, action: "confirm" }) });
  if (t.dataset.rej) await api("/api/owner/invoice", { method: "POST", body: JSON.stringify({ invoiceId: t.dataset.rej, action: "reject" }) });
  if (t.dataset.buy || t.dataset.skip || t.dataset.pay || t.dataset.rej) render();
};

render();
