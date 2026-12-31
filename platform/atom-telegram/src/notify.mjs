import { randomBytes } from "node:crypto";
import { appendLedger, readLedger } from "../../atlas/src/ledger.mjs";

export async function setSubscription({ notifyFile, accountId, enabled }) {
  const rows = await readLedger(notifyFile);
  const current = rows.find((row) => row.accountId === accountId && row.kind === "subscription");
  if (current) current.enabled = Boolean(enabled);
  else rows.push({ kind: "subscription", accountId, enabled: Boolean(enabled), at: new Date().toISOString() });
  await writeJson(notifyFile, rows);
  return { ok: true, enabled: Boolean(enabled) };
}

export async function isSubscribed({ notifyFile, accountId }) {
  const rows = await readLedger(notifyFile);
  const current = rows.find((row) => row.accountId === accountId && row.kind === "subscription");
  return current ? current.enabled === true : true;
}

export async function enqueueNotice({ notifyFile, accountId, text, jobId }) {
  const subscribed = await isSubscribed({ notifyFile, accountId });
  if (!subscribed) return { ok: true, queued: false, reason: "unsubscribed" };
  const notice = {
    id: randomBytes(8).toString("hex"),
    kind: "notice",
    accountId,
    jobId: jobId || null,
    text: String(text).slice(0, 400),
    status: "queued",
    at: new Date().toISOString(),
  };
  await appendLedger(notifyFile, notice);
  return { ok: true, queued: true, notice };
}

export async function listQueue({ notifyFile }) {
  const rows = await readLedger(notifyFile);
  return { ok: true, items: rows.filter((row) => row.kind === "notice").slice(-50).reverse() };
}

async function writeJson(file, rows) {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
}
