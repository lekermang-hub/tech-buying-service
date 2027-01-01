(() => {
  const BOT = "id402810962699_bot";

  function maxApp() {
    return window.WebApp || null;
  }

  function haptic(kind = "light") {
    try {
      maxApp()?.HapticFeedback?.impactOccurred?.(kind);
    } catch {
      /* MAX Bridge is optional outside the messenger */
    }
  }

  function syncBackButton(visible, onBack) {
    const back = maxApp()?.BackButton;
    if (!back) return;
    if (visible) back.show?.();
    else back.hide?.();
    if (syncBackButton.handler) back.offClick?.(syncBackButton.handler);
    syncBackButton.handler = onBack;
    if (visible && onBack) back.onClick?.(onBack);
  }

  function syncMainButton(text, onClick) {
    const button = maxApp()?.MainButton;
    if (!button) return;
    if (syncMainButton.handler) button.offClick?.(syncMainButton.handler);
    syncMainButton.handler = null;
    if (!text || !onClick) {
      button.hide?.();
      return;
    }
    button.setText?.(text);
    button.show?.();
    syncMainButton.handler = onClick;
    button.onClick?.(onClick);
  }

  function setClosingGuard(on) {
    try {
      if (on) maxApp()?.enableClosingConfirmation?.();
      else maxApp()?.disableClosingConfirmation?.();
    } catch {
      /* ignore */
    }
  }

  function isShareCancel(error) {
    const name = String(error?.name || error?.error?.code || error?.code || "");
    const message = String(error?.message || error?.error?.message || error || "");
    if (name === "NotAllowedError" || name === "DataError" || name === "InvalidStateError") return false;
    return name === "AbortError" || /abort|cancel|dismiss|отмен/i.test(`${name} ${message}`);
  }

  async function shareInMax(text, link) {
    const app = maxApp();
    if (app?.shareMaxContent) {
      try {
        const result = await app.shareMaxContent({ text, link });
        const status = String(result?.status || "").toLowerCase();
        if (status === "cancelled" || status === "canceled" || status === "cancel") return "cancelled";
        return status || "shared";
      } catch (error) {
        return isShareCancel(error) ? "cancelled" : "fallback";
      }
    }
    const shareUrl = `https://max.ru/:share?text=${encodeURIComponent(`${text}\n${link}`)}`;
    if (app?.openMaxLink) {
      app.openMaxLink(shareUrl);
      return "opened";
    }
    return "fallback";
  }

  async function shareMarket(text, link) {
    const status = await shareInMax(text, link);
    if (status === "shared" || status === "opened" || status === "cancelled") return status;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Скупка24 MARKET PRO", text, url: link });
        return "shared";
      } catch (error) {
        if (isShareCancel(error)) return "cancelled";
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${link}`);
      return "copied";
    } catch {
      return "failed";
    }
  }

  async function requestMaxPhone() {
    const app = maxApp();
    if (!app?.requestContact) return { ok: false, message: "Запрос телефона доступен только внутри MAX." };
    try {
      const data = await app.requestContact();
      if (!data?.phone || !data?.hash) return { ok: false, message: "MAX не передал номер." };
      return { ok: true, phone: data.phone, authDate: data.authDate, hash: data.hash };
    } catch (error) {
      const reason = error?.error?.code || error?.code || "";
      if (String(reason).includes("user_refused")) return { ok: false, message: "Вы не отправили номер. Его можно вписать вручную." };
      return { ok: false, message: "Не удалось запросить телефон в MAX." };
    }
  }

  async function scanMaxCode() {
    const app = maxApp();
    if (!app?.openCodeReader) return { ok: false, message: "Сканер QR доступен внутри MAX." };
    try {
      const data = await app.openCodeReader(true);
      return { ok: true, value: String(data?.value || "") };
    } catch {
      return { ok: false, message: "QR-код не распознан." };
    }
  }

  function startParamFromScan(value) {
    const text = String(value || "").trim();
    const fromLink = text.match(/[?&]startapp=([A-Za-z0-9_-]+)/);
    if (fromLink) return fromLink[1];
    if (/^[A-Za-z0-9_-]{1,64}$/.test(text)) return text;
    return "";
  }

  window.MarketMax = {
    inMax: () => Boolean(maxApp()?.initData),
    haptic,
    syncBackButton,
    syncMainButton,
    setClosingGuard,
    shareInMax,
    shareMarket,
    requestMaxPhone,
    scanMaxCode,
    startParamFromScan,
    marketLink: (payload = "market") => `https://max.ru/${BOT}?startapp=${payload}`,
  };
})();
