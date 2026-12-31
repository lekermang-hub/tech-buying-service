import { randomBytes } from "node:crypto";
import { appendLedger, readLedger } from "../../../atlas/src/ledger.mjs";

export function startTrace(name, attrs = {}) {
  return {
    traceId: randomBytes(16).toString("hex"),
    spanId: randomBytes(8).toString("hex"),
    name,
    startedAt: Date.now(),
    attrs,
    events: [],
  };
}

export function addEvent(trace, name, attrs = {}) {
  trace.events.push({ at: Date.now(), name, attrs });
  return trace;
}

export async function finishTrace(file, trace, status = "ok") {
  const row = {
    ...trace,
    endedAt: Date.now(),
    durationMs: Date.now() - trace.startedAt,
    status,
    format: "atom-core-trace",
    tempoCompatible: true,
  };
  await appendLedger(file, row);
  return row;
}

export async function listTraces(file) {
  return readLedger(file);
}
