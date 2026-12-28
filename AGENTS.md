# AGENTS.md

Instructions for agents working in this repository.

## Product split

- Shop identity is Скупка24. Keep `/` tech hero image and the compact 62/96 ATOM widget.
- ATOM identity lives on `/reliseii`, `/reliseii/*`, and `/atom`.
- CRM lives on `/staff`, `/admin`, and related staff routes. Do not replace CRM with ATOM pages.
- Voice id stays `Deep_Voice_Man`. Client TTS body stays `{ text }`.

## Do not

- Do not publish or overwrite live Poehali / `https://skypka24.com`.
- Do not force-push.
- Do not change `Deep_Voice_Man`, the shop hero, or CRM unless a later brief explicitly asks.
- Do not invent revenue, users, reviews, latency, or a live ATOM bill.
- Do not call paid MiniMax or Polza completion APIs without an approved budget and a server key.
- Do not put provider keys in the client.

## Status words

Use only **PASS**, **FAIL**, **BLOCKED**, and **NOT IMPLEMENTED**.

- PASS: checked in source, a local test, or a recorded live read.
- FAIL: a bug or a false claim was found.
- BLOCKED: the check needs a mic, login, payment, POST, key, device, or Poehali sources.
- NOT IMPLEMENTED: the feature is absent in the named tree.

## Checks

```bash
node --experimental-strip-types --test tests/atom*.mjs
npm run build
```

## Docs

Start with `docs/atom/MASTER_PLAN.md`, `docs/atom/FEATURE_MATRIX.md`, and `docs/atom/POEHALI_HANDOFF.md`.
