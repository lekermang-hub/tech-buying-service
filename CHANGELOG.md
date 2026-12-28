# Changelog

## 2026-12-28 — Cost scenario estimates

- Measured ATOM bill stays unknown while live model ids are unknown.
- Added 1/10/30/60 minute scenario estimates from published MiniMax HD/Turbo/ASR prices and a labeled Polza GPT-4o catalog scenario.
- Stopped sending `X-Atom-Request-Id`. The id stays client-side because live Allow-Headers was never recorded.
- Live Poehali was not changed. No paid APIs were called.

## 2026-12-28 — Cost control

- Identical in-flight requests are not sent twice.
- Timeout, abort, circuit breaker, rate limit, and a retry cap of 1.
- Local ledger records counts. Cost stays unknown while live model ids are unknown.
- Live Poehali was not changed. No paid APIs were called.

## 2026-12-28 — Voice engine

- One voice controller aborts the previous in-flight STT and cancels TTS/playback on barge-in.
- Standard non-personal phrases can be cached after first decode. `Deep_Voice_Man` is unchanged.
- Latency marks split VAD, STT, LLM, TTS, and playback. No live P50/P95/P99 were measured.
- Streaming TTS/LLM were not invented: current ATOM endpoints still return full STT JSON, full ask JSON, and a full TTS file.
- Live Poehali was not changed.

## 2026-12-28 — Memory 3.0

- Added chronological ATOM memory with a pinned first user turn.
- Voice ask and `/atom` text now pack model context from memory, including retrieved earlier turns.
- «Что я спрашивал в начале?» is answered from the stored first utterance.
- Memory is isolated by client/staff/guest account and can be cleared.
- Same-browser reload restores memory from `localStorage`. Cross-device sync is blocked: no ATOM memory server is available in this repo.
- Live Poehali was not changed.

## 2026-12-28 — V11 audit

- Documented live vs GitHub ATOM state in `docs/atom/CURRENT_STATE.md` and `docs/atom/FEATURE_MATRIX.md`.
