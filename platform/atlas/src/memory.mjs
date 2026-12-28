import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import { readLedger } from "./ledger.mjs";
import { containsPersonalData } from "./policy.mjs";

export async function learn({ memoryFile, accountId, fact }) {
  if (!accountId || typeof fact !== "string" || fact.trim().length < 4 || fact.length > 400) {
    return { ok: false, code: "bad_fact" };
  }
  if (containsPersonalData(fact)) return { ok: false, code: "personal_data" };
  const rows = await readLedger(memoryFile);
  const entry = {
    id: randomUUID(),
    accountId,
    fact: fact.trim(),
    at: new Date().toISOString(),
  };
  rows.push(entry);
  await fs.writeFile(memoryFile, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
  return { ok: true, entry };
}

export async function recall({ memoryFile, accountId, query }) {
  const rows = await readLedger(memoryFile);
  const needle = String(query ?? "").trim().toLowerCase();
  const facts = rows
    .filter((row) => row.accountId === accountId)
    .filter((row) => !needle || row.fact.toLowerCase().includes(needle))
    .slice(-12)
    .reverse();
  return { ok: true, facts };
}

export async function forget({ memoryFile, accountId }) {
  const rows = await readLedger(memoryFile);
  const kept = rows.filter((row) => row.accountId !== accountId);
  await fs.writeFile(memoryFile, `${JSON.stringify(kept, null, 2)}\n`, "utf8");
  return { ok: true, removed: rows.length - kept.length };
}
