import { accountBalance } from "./billing.mjs";
import { readLedger } from "./ledger.mjs";

export async function statement({ billingFile, accountId }) {
  if (typeof accountId !== "string" || accountId.length < 8) return { ok: false, code: "bad_account" };
  const rows = await readLedger(billingFile);
  const entries = rows.filter((row) => row.accountId === accountId);
  const creditRub = round(entries.filter((row) => row.kind === "credit").reduce((sum, row) => sum + row.amountRub, 0));
  const debitRub = round(
    entries.filter((row) => row.kind === "debit" || row.kind === "capture").reduce((sum, row) => sum + row.amountRub, 0),
  );
  const snapshot = await accountBalance(billingFile, accountId);
  return {
    ok: true,
    accountId,
    creditRub,
    debitRub,
    reservedRub: snapshot.reservedRub,
    balanceRub: snapshot.balanceRub,
    entries: entries.slice(-50),
    shopPayment: false,
    tariffFinal: false,
  };
}

function round(value) {
  return Math.round(value * 100) / 100;
}
