import { appendLedger, readLedger } from "./ledger.mjs";

const BLOCKED = /password|token|secret|authorization|polza_api_key/i;

export async function writeAudit({ auditFile, actorId, action, ok, detail = "" }) {
  const text = String(detail ?? "").slice(0, 200);
  if (BLOCKED.test(text) || BLOCKED.test(action)) {
    return { ok: false, code: "secret_blocked" };
  }
  const entry = {
    at: new Date().toISOString(),
    actorId: actorId || "anonymous",
    action: String(action).slice(0, 80),
    ok: Boolean(ok),
    detail: text,
    published: false,
  };
  await appendLedger(auditFile, entry);
  return { ok: true, entry };
}

export async function readAudit(auditFile, actorId) {
  const rows = await readLedger(auditFile);
  return {
    ok: true,
    events: rows.filter((row) => !actorId || row.actorId === actorId).slice(-50),
  };
}
