import { ensureRetailState } from "./retail.mjs";

const ALLOWED = [
  { id: "danel", title: "DanEL export", kind: "telegram-export", url: "" },
  { id: "photos", title: "appledysonphoto", kind: "public-telegram", url: "https://t.me/s/appledysonphoto" },
  { id: "vk", title: "VK club235938711", kind: "vk-public", url: "https://vk.ru/club235938711" },
];

export function allowedSupplierSources() {
  return ALLOWED;
}

export async function checkAllowedSources(state, now = Date.now()) {
  const retail = ensureRetailState(state);
  const report = [];
  for (const source of ALLOWED) {
    if (!source.url) {
      report.push({ id: source.id, ok: Boolean(retail.suppliers.danel.lastUpdate), status: retail.suppliers.danel.lastUpdate ? "snapshot" : "waiting_import", at: new Date(now).toISOString() });
      continue;
    }
    try {
      const res = await fetch(source.url, { method: "GET", redirect: "manual" });
      report.push({
        id: source.id,
        ok: res.ok,
        status: res.status,
        at: new Date(now).toISOString(),
        note: res.ok ? "публичная страница доступна" : "источник недоступен без обхода ограничений",
      });
    } catch (error) {
      report.push({ id: source.id, ok: false, status: "error", note: String(error.message || error), at: new Date(now).toISOString() });
    }
  }
  retail.monitor = {
    lastCheck: new Date(now).toISOString(),
    intervalMinutes: retail.settings.monitorMinutes || 15,
    sources: report,
  };
  if (report.some((item) => item.id === "vk" && !item.ok)) {
    retail.errors = retail.errors || [];
    retail.errors.unshift({ at: new Date(now).toISOString(), source: "vk", message: "VK недоступен без входа. Цены из VK не подставлялись." });
    retail.errors = retail.errors.slice(0, 50);
  }
  return { ok: true, ...retail.monitor };
}

export function supplierMonitorDue(state, now = Date.now()) {
  const retail = ensureRetailState(state);
  const minutes = Number(retail.settings.monitorMinutes || 15);
  const last = Date.parse(retail.monitor?.lastCheck || 0);
  return !last || now - last >= minutes * 60000;
}
