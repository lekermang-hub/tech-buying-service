const taskEl = document.getElementById("task");
const statusEl = document.getElementById("status");
const planEl = document.getElementById("plan");
const resultsEl = document.getElementById("results");
const metricsEl = document.getElementById("metrics");
const confirmBtn = document.getElementById("confirm");
let jobId = null;

async function cue(name) {
  if (document.getElementById("mute").checked) return;
  const volume = document.getElementById("volume").value;
  const audio = new Audio(`/sound?name=${encodeURIComponent(name)}&volume=${volume}`);
  try { await audio.play(); } catch {}
}

async function turn(text) {
  window.AtomSphere.setState("listen");
  await cue("listen");
  window.AtomSphere.setState("think");
  await cue("think");
  const speechEnd = Date.now();
  const response = await fetch("/turn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, speechEnd, speak: true, product: extractProduct(text) }),
  });
  const data = await response.json();
  statusEl.textContent = data.reply || data.studio?.question || "Нет ответа";
  if (data.visual) window.AtomSphere.setVisual(data.visual);
  if (data.speech?.audioBase64) {
    window.AtomSphere.setState("speak");
    const audio = new Audio(`data:${data.speech.contentType || "audio/mpeg"};base64,${data.speech.audioBase64}`);
    try { await audio.play(); } catch {}
  }
  metricsEl.textContent = JSON.stringify({
    reply: data.reply,
    metrics: data.metrics,
    model: data.understood?.model,
    voiceId: data.voiceId,
    speech: data.speech ? { engine: data.speech.engine, firstChunkMs: data.speech.firstChunkMs, totalMs: data.speech.totalMs, productionVoiceUsed: data.speech.productionVoiceUsed } : null,
    chat: data.extra?.chat || null,
    visual: data.visual || null,
  }, null, 2);
  if (data.studio?.status === "need_product") {
    planEl.textContent = data.studio.question;
    confirmBtn.disabled = true;
    window.AtomSphere.setState("idle");
    return;
  }
  if (data.studio?.job) {
    jobId = data.studio.job.id;
    planEl.textContent = JSON.stringify({ plan: data.studio.job.plan, estimate: data.studio.job.plan.estimate }, null, 2);
    confirmBtn.disabled = false;
    await cue("confirm");
  } else {
    planEl.textContent = "";
    confirmBtn.disabled = true;
  }
  window.AtomSphere.setState("speak");
  await cue("speak");
  window.AtomSphere.setState("idle");
}

document.getElementById("talk").onclick = () => turn(taskEl.value);
document.getElementById("stop").onclick = async () => {
  await fetch("/stop", { method: "POST" });
  await cue("stop");
  window.AtomSphere.setState("idle");
  statusEl.textContent = "Остановлено.";
};
confirmBtn.onclick = async () => {
  if (!jobId) return;
  confirmBtn.disabled = true;
  window.AtomSphere.setState("think");
  const response = await fetch("/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, consent: "СОГЛАСЕН", saveToPc: true, openWindows: false }),
  });
  const data = await response.json();
  if (!data.ok) {
    statusEl.textContent = data.code || "Не выполнено";
    return;
  }
  const job = data.job;
  const card = job.result.rendered.artifacts.card?.png;
  const video = job.result.rendered.artifacts.video?.mp4;
  const site = job.result.rendered.artifacts.site?.html;
  resultsEl.replaceChildren();
  const title = document.createElement("h2");
  title.textContent = "Результат";
  const saved = document.createElement("p");
  saved.textContent = `Сохранено на ПК: ${job.result.saved.path || "нет"}`;
  const phone = document.createElement("p");
  phone.textContent = `Телефон: ${job.result.phone?.reason || "не запрашивался"}`;
  resultsEl.append(title, saved, phone);
  if (card) {
    const image = document.createElement("img");
    image.alt = "Карточка товара";
    image.src = `/results/${encodeURIComponent(job.id)}/card/card.png`;
    resultsEl.append(image);
  }
  if (video) {
    const player = document.createElement("video");
    player.controls = true;
    player.src = `/results/${encodeURIComponent(job.id)}/video/promo.mp4`;
    resultsEl.append(player);
  }
  if (site) {
    const linkWrap = document.createElement("p");
    const link = document.createElement("a");
    link.href = `/results/${encodeURIComponent(job.id)}/site/index.html`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Открыть сайт проекта";
    linkWrap.append(link);
    resultsEl.append(linkWrap);
  }
  statusEl.textContent = "Студия завершила задачу на стенде.";
  window.AtomSphere.setState("success");
  await cue("success");
};

document.getElementById("mic").onclick = () => {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) {
    statusEl.textContent = "Браузер не дал распознавание речи. Введите задачу текстом.";
    return;
  }
  const rec = new Speech();
  rec.lang = "ru-RU";
  rec.onresult = (event) => {
    const text = event.results[0][0].transcript;
    taskEl.value = text;
    turn(text);
  };
  rec.onerror = () => {
    statusEl.textContent = "Микрофон не дал фразу.";
  };
  window.AtomSphere.setState("listen");
  rec.start();
};

function extractProduct(text) {
  const named = text.match(/карточк[ауие]\s+товара\s+[«"]?([^,»"]+)/i);
  return named ? named[1].trim() : undefined;
}
