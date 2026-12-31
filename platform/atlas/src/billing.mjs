import { randomBytes } from "node:crypto";
import { readLedger, withLedger, writeLedger } from "./ledger.mjs";

export async function postEntry({ ledgerFile, accountId, amountRub, kind, reason, idempotencyKey }) {
  if (typeof accountId !== "string" || accountId.length < 8) return { ok: false, code: "bad_account" };
  if (!["credit", "debit", "reserve", "capture", "release"].includes(kind)) return { ok: false, code: "bad_kind" };
  if (!Number.isFinite(amountRub) || amountRub <= 0 || amountRub > 1_000_000) return { ok: false, code: "bad_amount" };
  if (typeof reason !== "string" || reason.trim().length < 4 || reason.length > 200) return { ok: false, code: "bad_reason" };
  if (idempotencyKey != null && (typeof idempotencyKey !== "string" || idempotencyKey.length < 8 || idempotencyKey.length > 120)) {
    return { ok: false, code: "bad_idempotency" };
  }

  return withLedger(ledgerFile, async () => {
    const rows = await readLedger(ledgerFile);
    if (idempotencyKey) {
      const existing = rows.find((row) => row.accountId === accountId && row.idempotencyKey === idempotencyKey);
      if (existing) return { ok: true, entry: existing, replayed: true };
    }

    const snapshot = balancesOf(rows, accountId);
    if (kind === "debit" || kind === "reserve") {
      if (snapshot.available < amountRub) return { ok: false, code: "insufficient", balance: snapshot.available };
    }
    if (kind === "capture" || kind === "release") {
      if (snapshot.reserved < amountRub) return { ok: false, code: "reserve_missing", reserved: snapshot.reserved };
    }

    const nextAvailable =
      kind === "credit"
        ? snapshot.available + amountRub
        : kind === "debit" || kind === "reserve"
          ? snapshot.available - amountRub
          : kind === "release"
            ? snapshot.available + amountRub
            : snapshot.available;

    const entry = {
      id: randomBytes(16).toString("hex"),
      at: new Date().toISOString(),
      accountId,
      kind,
      amountRub: round(amountRub),
      reason: reason.trim(),
      balance: round(nextAvailable),
      reserved: round(
        kind === "reserve"
          ? snapshot.reserved + amountRub
          : kind === "capture" || kind === "release"
            ? snapshot.reserved - amountRub
            : snapshot.reserved,
      ),
      shopPayment: false,
      ...(idempotencyKey ? { idempotencyKey } : {}),
    };
    rows.push(entry);
    await writeLedger(ledgerFile, rows);
    return { ok: true, entry, replayed: false };
  });
}

export async function accountBalance(ledgerFile, accountId) {
  const rows = await readLedger(ledgerFile);
  const snapshot = balancesOf(rows, accountId);
  return {
    ok: true,
    accountId,
    balanceRub: snapshot.available,
    reservedRub: snapshot.reserved,
    shopPayment: false,
  };
}

function balancesOf(rows, accountId) {
  let available = 0;
  let reserved = 0;
  for (const row of rows) {
    if (row.accountId !== accountId) continue;
    const amount = Number(row.amountRub) || 0;
    if (row.kind === "credit") available += amount;
    else if (row.kind === "debit") available -= amount;
    else if (row.kind === "reserve") {
      available -= amount;
      reserved += amount;
    } else if (row.kind === "capture") {
      reserved -= amount;
    } else if (row.kind === "release") {
      reserved -= amount;
      available += amount;
    }
  }
  return { available: round(available), reserved: round(reserved) };
}

function round(value) {
  return Math.round(value * 100) / 100;
}
