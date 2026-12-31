const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const box = document.getElementById("staff");
const key = "mp_staff";

async function api(path, options = {}) {
  const session = JSON.parse(localStorage.getItem(key) || "null");
  const headers = { "content-type": "application/json", ...(options.headers || {}) };
  if (session?.session) {
    headers.authorization = `Bearer ${session.session}`;
    headers["x-market-token"] = session.session;
  }
  const res = await fetch(path, { ...options, headers });
  return res.json();
}

function login() {
  box.innerHTML = `<div class="card tone-3"><h3>Вход в команду</h3><p class="muted">Введите код сотрудника или помощника, который выдал владелец.</p><label class="field">Код<input id="code"/></label><button class="btn" id="in">Открыть задачи</button></div>`;
  document.getElementById("in").onclick = async () => {
    const result = await api("/api/staff/login", { method: "POST", body: JSON.stringify({ code: document.getElementById("code").value }) });
    if (!result.ok) return alert(result.message);
    localStorage.setItem(key, JSON.stringify(result));
    render();
  };
}

async function deskHtml() {
  const desk = await api("/api/staff/desk");
  if (!desk.ok) return "";
  return `<div class="card"><h3>Рабочий стол · ${desk.role}</h3>
    <p>Платежи на проверке: ${(desk.payments || []).length}</p>
    ${(desk.payments || []).map((p) => `<p>${p.number} · ${p.amountRub} ₽ · ${p.status}</p>`).join("")}
    ${(desk.complaints || []).map((c) => `<p>Жалоба: ${esc(c.reason)}</p>`).join("")}
    ${(desk.appeals || []).map((a) => `<p>Апелляция: ${esc(a.text)}</p>`).join("")}
    ${(desk.quality || []).map((q) => `<p>Качество: ${q.code}</p>`).join("")}
    ${desk.role === "moderator" || desk.role === "admin" ? `<label class="field">ID пользователя<input id="modUser" placeholder="usr_..."/></label>
      <div class="row">
        <button class="btn ghost" data-mod="warn">Предупредить</button>
        <button class="btn ghost" data-mod="limit">Ограничить</button>
        ${desk.role === "admin" ? `<button class="btn" data-mod="confirm_ban">Постоянный бан</button>` : ""}
      </div>` : "<p class='muted'>Оператор видит платежи и качество, модерацию не выполняет.</p>"}
  </div>`;
}

async function render() {
  const session = JSON.parse(localStorage.getItem(key) || "null");
  if (!session?.person || !session.session) return login();
  const board = await api("/api/staff/board");
  if (!board.ok) {
    localStorage.removeItem(key);
    return login();
  }
  const asOpts = (board.assistants || []).map((a) => `<option value="${a.id}">${a.name}</option>`).join("");
  box.innerHTML = `
    <section class="hero"><img src="/assets/community.jpg" alt=""/><div class="hero-copy"><h1>${session.person.name}</h1><p>${session.kind === "assistant" ? "Помощник сотрудника" : "Сотрудник"} · свои задачи</p></div></section>
    ${session.kind === "employee" ? `<div class="card tone-1"><h3>Мои помощники</h3>${(board.assistants || []).map((a) => `<p>${a.name} · ${a.skill}</p>`).join("") || "<p class='muted'>Помощников пока нет</p>"}
      <label class="field">Задача помощнику<input id="asTask" placeholder="Проверить фото лотов"/></label>
      <label class="field">Помощник<select id="asWho">${asOpts}</select></label>
      <button class="btn" id="giveTask">Поставить задачу</button></div>` : ""}
    <div class="grid">${(board.tasks || []).map((t) => `<article class="card task ${t.priority} ${t.status === "done" ? "done" : ""}"><b>${t.title}</b><p class="muted">${t.details || "Без описания"}</p><span class="pill">${t.status}</span><div class="row"><button class="btn ghost" data-task="${t.id}" data-st="in_progress">В работу</button><button class="btn ok" data-task="${t.id}" data-st="done">Готово</button></div></article>`).join("") || "<p class='muted'>Задач нет</p>"}</div>
    ${session.kind === "employee" ? await deskHtml() : ""}
    <p><button class="btn ghost" id="out">Выйти</button></p>`;
}

box.onclick = async (e) => {
  const t = e.target.closest("button") || e.target;
  if (t.id === "out") {
    localStorage.removeItem(key);
    return login();
  }
  if (t.dataset.mod) {
    const result = await api("/api/staff/moderate", { method: "POST", body: JSON.stringify({ userId: document.getElementById("modUser").value, action: t.dataset.mod, reason: "решение сотрудника" }) });
    alert(result.ok ? "Действие записано в журнал." : result.message);
    return render();
  }
  if (t.id === "giveTask") {
    const result = await api("/api/staff/task-create", { method: "POST", body: JSON.stringify({ title: document.getElementById("asTask").value, assigneeId: document.getElementById("asWho").value, priority: "normal" }) });
    if (!result.ok) alert(result.message);
    return render();
  }
  if (!t.dataset.task) return;
  await api("/api/staff/task", { method: "POST", body: JSON.stringify({ taskId: t.dataset.task, status: t.dataset.st }) });
  render();
};

render();
