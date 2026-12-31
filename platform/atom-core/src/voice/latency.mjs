export class LatencyMonitor {
  constructor() {
    this.samples = [];
  }

  start(turnId, speechEnd = now()) {
    this.current = { turnId, speechEnd };
    return this.current;
  }

  mark(name, at = now()) {
    if (!this.current) return;
    if (this.current[name] == null) this.current[name] = at;
  }

  finish() {
    if (!this.current) return null;
    const sample = this.current;
    this.samples.push(sample);
    this.current = null;
    return summarizeSample(sample);
  }

  summary() {
    const totals = this.samples
      .map((sample) => delta(sample.speechEnd, sample.firstContentSound ?? sample.playbackStart))
      .filter((value) => value != null)
      .sort((a, b) => a - b);
    return {
      samples: totals.length,
      p50: percentile(totals, 0.5),
      p95: percentile(totals, 0.95),
      p99: percentile(totals, 0.99),
      marks: this.samples.slice(-20),
    };
  }
}

export function summarizeSample(sample) {
  return {
    turnId: sample.turnId,
    vadMs: delta(sample.speechEnd, sample.vadDone),
    sttMs: delta(sample.vadDone ?? sample.speechEnd, sample.sttDone),
    understandMs: delta(sample.sttDone ?? sample.speechEnd, sample.understood),
    ttsFirstByteMs: delta(sample.ttsStart, sample.firstContentSound),
    firstContentSoundMs: delta(sample.speechEnd, sample.firstContentSound),
    waitingCueMs: delta(sample.speechEnd, sample.waitingCue),
    countedWaitingCue: false,
  };
}

function delta(from, to) {
  if (from == null || to == null) return null;
  return Math.max(0, Math.round(to - from));
}

function percentile(sorted, q) {
  if (!sorted.length) return null;
  return sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)];
}

function now() {
  return Date.now();
}
