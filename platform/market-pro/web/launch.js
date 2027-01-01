(() => {
  function parseLaunch(payload) {
    const raw = String(payload || "").trim();
    if (!raw) return null;
    const join = raw.toLowerCase().split(/[^a-z]/)[0];
    if (join === "sellers" || join === "customers") return { entry: "seller", previewSeen: true };
    if (join === "buyers" || join === "suppliers" || join === "pro") return { entry: "pro", previewSeen: true };
    if (join === "market") return { view: "home", guestBrowse: false, previewSeen: true };
    if (raw === "shop" || raw.startsWith("shop_")) {
      return { view: "retail", previewSeen: true, retailCategory: raw === "shop" ? "" : raw.slice(5) };
    }
    if (raw.startsWith("shelf_")) return { view: "shelf", previewSeen: true, shopSlug: raw.slice(6) };
    if (raw.startsWith("lot_")) return { view: "lot", previewSeen: true, listingId: raw.slice(4) };
    if (raw.startsWith("item_")) return { view: "retailItem", previewSeen: true, itemId: raw.slice(5) };
    return null;
  }
  window.MarketLaunch = { parseLaunch };
})();
