export const DEFAULT_MARKUP = 3000;

export function defaultPriceSettings() {
  return {
    autoPricing: true,
    markupRub: DEFAULT_MARKUP,
    minMarginRub: DEFAULT_MARKUP,
    categoryMarkup: {},
    brandMarkup: {},
    productMarkup: {},
    fixedPrice: {},
  };
}

export function markupFor(settings, item) {
  const cfg = { ...defaultPriceSettings(), ...(settings || {}) };
  if (!cfg.autoPricing) return 0;
  if (cfg.productMarkup?.[item.id] != null) return Number(cfg.productMarkup[item.id]);
  if (cfg.brandMarkup?.[item.brand] != null) return Number(cfg.brandMarkup[item.brand]);
  if (cfg.categoryMarkup?.[item.category] != null) return Number(cfg.categoryMarkup[item.category]);
  return Number(cfg.markupRub ?? DEFAULT_MARKUP);
}

export function retailFromSupplier(supplierPrice, markupRub = DEFAULT_MARKUP) {
  if (supplierPrice == null || supplierPrice === "") return null;
  const base = Number(supplierPrice);
  if (!Number.isFinite(base) || base <= 0) return null;
  return base + Number(markupRub || 0);
}

export function applyPrice(item, settings = {}) {
  const cfg = { ...defaultPriceSettings(), ...(settings || {}) };
  if (cfg.fixedPrice?.[item.id]) {
    return { ...item, markupRub: null, retailPrice: Number(cfg.fixedPrice[item.id]), priceMode: "fixed" };
  }
  if (item.askPrice || item.supplierPrice == null) {
    return { ...item, markupRub: markupFor(cfg, item), retailPrice: null, priceMode: "ask" };
  }
  const markupRub = markupFor(cfg, item);
  const retailPrice = retailFromSupplier(item.supplierPrice, markupRub);
  const minMargin = Number(cfg.minMarginRub || 0);
  return {
    ...item,
    markupRub,
    retailPrice,
    priceMode: "auto",
    marginOk: retailPrice != null && retailPrice - item.supplierPrice >= minMargin,
  };
}

export function repriceCatalog(products, settings) {
  return products.map((item) => applyPrice(item, settings));
}
