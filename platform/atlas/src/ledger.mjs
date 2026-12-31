import fs from "node:fs/promises";
import path from "node:path";

const queues = new Map();

export async function readLedger(file) {
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw Object.assign(new Error("Журнал повреждён"), { code: "bad_ledger" });
    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export async function writeLedger(file, rows) {
  if (!Array.isArray(rows)) throw Object.assign(new Error("Журнал должен быть списком"), { code: "bad_ledger" });
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const next = `${JSON.stringify(rows, null, 2)}\n`;
  await fs.writeFile(tmp, next, "utf8");
  try {
    await fs.rename(tmp, file);
  } catch {
    await fs.copyFile(tmp, file);
    await fs.unlink(tmp).catch(() => {});
  }
  return rows;
}

export async function withLedger(file, fn) {
  const previous = queues.get(file) ?? Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  queues.set(
    file,
    previous.then(() => current).catch(() => current),
  );
  await previous.catch(() => {});
  const lockFile = `${file}.lock`;
  await acquireLock(lockFile);
  try {
    return await fn();
  } finally {
    await fs.unlink(lockFile).catch(() => {});
    release();
  }
}

export async function appendLedger(file, entry) {
  return withLedger(file, async () => {
    const rows = await readLedger(file);
    rows.push(entry);
    await writeLedger(file, rows);
    return rows;
  });
}

async function acquireLock(lockFile, { retries = 80, waitMs = 15 } = {}) {
  await fs.mkdir(path.dirname(lockFile), { recursive: true });
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      const handle = await fs.open(lockFile, "wx");
      await handle.close();
      return;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      await sleep(waitMs);
    }
  }
  throw Object.assign(new Error("Журнал занят"), { code: "ledger_locked" });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
