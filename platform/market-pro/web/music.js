(() => {
  const btn = document.getElementById("musicBtn");
  if (!btn) return;
  const word = btn.querySelector(".music-word");
  const ico = btn.querySelector(".music-ico");
  const audio = new Audio("/assets/vitrina-market.mp3");
  audio.loop = true;
  audio.preload = "none";
  audio.volume = 0.38;

  const paint = () => {
    const on = !audio.paused && !audio.ended;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.classList.toggle("on", on);
    if (ico) ico.textContent = on ? "❚❚" : "♪";
    if (word) word.textContent = on ? "Играет" : "Музыка";
    btn.setAttribute("aria-label", on ? "Выключить музыку" : "Включить музыку");
  };

  btn.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        if (word) word.textContent = "Музыка";
      }
    } else {
      audio.pause();
    }
    paint();
  });
  audio.addEventListener("play", paint);
  audio.addEventListener("pause", paint);
  paint();
})();
