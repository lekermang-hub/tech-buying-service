import { readLedger, withLedger, writeLedger } from "../../atlas/src/ledger.mjs";

export async function loadJobs(jobsFile) {
  const rows = await readLedger(jobsFile);
  return new Map(rows.filter((row) => row && row.id).map((row) => [row.id, row]));
}

export async function saveJob(jobsFile, job) {
  return withLedger(jobsFile, async () => {
    const rows = await readLedger(jobsFile);
    const index = rows.findIndex((row) => row.id === job.id);
    if (index >= 0) rows[index] = job;
    else rows.push(job);
    await writeLedger(jobsFile, rows);
    return job;
  });
}

export async function getJob(jobsFile, jobId) {
  const rows = await readLedger(jobsFile);
  return rows.find((row) => row.id === jobId) ?? null;
}
