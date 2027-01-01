export function isShareCancel(error) {
  const name = String(error?.name || "");
  const message = String(error?.message || error || "");
  if (name === "NotAllowedError" || name === "DataError" || name === "InvalidStateError") return false;
  return name === "AbortError" || /abort|cancel|dismiss|отмен/i.test(`${name} ${message}`);
}

export async function shareMarket({ text, link, shareInMax, nativeShare, copy }) {
  let status = "fallback";
  if (shareInMax) {
    try {
      status = (await shareInMax(text, link)) || "fallback";
    } catch (error) {
      status = isShareCancel(error) ? "cancelled" : "fallback";
    }
  }
  if (status === "shared" || status === "opened" || status === "cancelled") return status;
  if (nativeShare) {
    try {
      await nativeShare({ title: "Скупка24 MARKET PRO", text, url: link });
      return "shared";
    } catch (error) {
      if (isShareCancel(error)) return "cancelled";
    }
  }
  if (copy) await copy(`${text}\n${link}`);
  return "copied";
}
