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
  statusEl.textContent = "Идёт платная генерация. Это может занять несколько минут.";
  const response = await fetch("/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, consent: "СОГЛАСЕН", saveToPc: true, openWindows: false }),
  });
  const data = await response.json();
  if (!data.ok && !data.job) {
    statusEl.textContent = data.code || "Не выполнено";
    return;
  }
  const job = data.job;
  const rendered = job.result.rendered.artifacts || {};
  const card = rendered.card?.path;
  const photo = rendered.photo?.path;
  const video = rendered.video?.path;
  const music = rendered.music?.path;
  const voice = rendered.voice?.path;
  const site = rendered.site?.html;
  const doc = rendered.document?.html;
  if (card) window.AtomSphere.showResult(`/results/${job.id}/card/card.png`);
  resultsEl.innerHTML = `
    <h2>Результат</h2>
    <p>Проект: ${job.id}</p>
    <p>Сохранено на ПК: ${job.result.saved.path || "нет"}</p>
    <p>Телефон: ${job.result.phone?.reason || "не запрашивался"}</p>
    <p>Списание: ${job.result.rendered.spentRub ?? 0} ₽</p>
    ${card ? `<img alt="Карточка товара" src="/results/${job.id}/card/card.png">` : ""}
    ${photo ? `<img alt="Обработанное фото" src="/results/${job.id}/photo/edited.png">` : ""}
    ${video ? `<video controls src="/results/${job.id}/video/promo.mp4"></video>` : ""}
    ${music ? `<audio controls src="/results/${job.id}/music/track.mp3"></audio>` : ""}
    ${voice ? `<audio controls src="/results/${job.id}/voice/offer.mp3"></audio>` : ""}
    ${doc ? `<p><a href="/results/${job.id}/document/brief.html" target="_blank">Открыть документ проекта</a></p>` : ""}
    ${site ? `<p><a href="/results/${job.id}/site/index.html" target="_blank">Открыть сайт проекта</a></p>` : ""}
  `;
  statusEl.textContent = data.ok ? "Студия завершила задачу и связала результаты в один проект." : "Студия вернула частичный результат. Ошибки записаны в project.json.";
  window.AtomSphere.setState(data.ok ? "success" : "think");
  await cue(data.ok ? "success" : "think");
};

document.getElementById("mic").onclick = async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    statusEl.textContent = "Браузер не дал микрофон. Введите задачу текстом.";
    return;
  }
  window.AtomSphere.setState("listen");
  statusEl.textContent = "Слушаю. Говорите, затем нажмите микрофон ещё раз.";
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [];
  const recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  const stopped = new Promise((resolve) => {
    recorder.onstop = resolve;
  });
  recorder.start();
  document.getElementById("mic").onclick = () => recorder.state === "recording" && recorder.stop();
  await stopped;
  stream.getTracks().forEach((track) => track.stop());
  const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
  const audioBase64 = await blobToBase64(blob);
  const listen = await fetch("/listen", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      audioBase64,
      mime: blob.type || "audio/webm",
      filename: blob.type.includes("wav") ? "speech.wav" : "speech.webm",
    }),
  }).then((res) => res.json());
  if (!listen.ok) {
    statusEl.textContent = listen.code || "Распознавание не удалось.";
    window.AtomSphere.setState("idle");
    return;
  }
  taskEl.value = listen.text;
  await turn(listen.text);
};

function extractProduct(text) {
  const named = text.match(/карточк[ауие]\s+товара\s+[«"]?([^,»"]+)/i);
  return named ? named[1].trim() : undefined;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
