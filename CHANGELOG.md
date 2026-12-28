# Changelog

## 2026-12-28 — Memory 3.0

- Added chronological ATOM memory with a pinned first user turn.
- Voice ask and `/atom` text now pack model context from memory, including retrieved earlier turns.
- «Что я спрашивал в начале?» is answered from the stored first utterance.
- Memory is isolated by client/staff/guest account and can be cleared.
- Same-browser reload restores memory from `localStorage`. Cross-device sync is blocked: no ATOM memory server is available in this repo.
- Live Poehali was not changed.

## 2026-12-28 — V11 audit

- Documented live vs GitHub ATOM state in `docs/atom/CURRENT_STATE.md` and `docs/atom/FEATURE_MATRIX.md`.
