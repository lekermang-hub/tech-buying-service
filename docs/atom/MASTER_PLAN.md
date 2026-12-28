# ATOM master plan

Date: 2026-12-28. Tree: `feature/atom-neural-brain-v12`. Live Poehali was not published.

This plan is taken from the current GitHub code and the existing audit in `CURRENT_STATE.md` and `FEATURE_MATRIX.md`. It does not invent users, revenue, or live measurements.

## Goal

Ship ATOM as a commercial AI surface on top of the existing shop, without replacing Скупка24 or CRM, and without changing `Deep_Voice_Man`.

## Done on this GitHub branch

| Item | Status | Evidence |
| --- | --- | --- |
| Audit of live vs GitHub | PASS | `CURRENT_STATE.md`, `FEATURE_MATRIX.md` |
| Memory 3.0 | PASS | `MEMORY_ENGINE.md`, `tests/atom-memory.test.mjs` |
| Voice abort / barge-in | PASS | `VOICE_ENGINE.md` |
| Cost guard and scenario prices | PASS | `COST_CONTROL.md` |
| Design system and brand split | PASS | `DESIGN_SYSTEM.md`, `BRAND_GUIDELINES.md` |
| 113 commercial images | PASS | `ASSETS_MANIFEST.md` |
| Commercial `/reliseii` pages | PASS | routes in `src/App.tsx` |
| Neural brain, transparent canvas, 36 profiles | PASS | `NEURAL_BRAIN.md`, visual review of `5b29dde` |
| Shop hero and 62/96 widget | PASS | `HeroLeft.tsx`, `orb.css` |
| YooKassa UUID + API re-read | PASS | `backend/safe-deals/index.py`, `backend/yookassa-payment/index.py` |
| Plan docs in this set | PASS | files listed in `CHANGELOG.md` |
| Scenario business, finance, and marketing math | PASS | `BUSINESS_PLAN.md`, `FINANCIAL_MODEL.md`, `MARKETING_PLAN.md`. Not measured results |
| ATOM PWA manifest, icons, install listener | PASS | `public/atom-manifest.json`, `src/atom/commercial/pwa.ts` |
| Public Polza catalog GET and direction routing | PASS | `src/atom/commercial/polzaCatalog.ts`. Completions stay BLOCKED |

## Not finished

| Item | Status | Why |
| --- | --- | --- |
| Publish V12 to live Poehali | NOT IMPLEMENTED | This task does not publish |
| ATOM server handlers in GitHub | NOT IMPLEMENTED | `/api/atom/ask\|stt\|tts` live on Poehali |
| Live ATOM model id | BLOCKED | Server sources absent |
| Polza completions / generation from ATOM | BLOCKED | No approved budget, no key, would spend |
| Image / video / music generation | NOT IMPLEMENTED | Pages mark these unavailable |
| ATOM checkout and live tariff table | NOT IMPLEMENTED | No live price list in repo |
| Referral payouts | NOT IMPLEMENTED | Local code only |
| Cross-device memory | BLOCKED | No ATOM memory server |
| Native ATOM install package | NOT IMPLEMENTED | Browser PWA only |
| Live mic, staff PIN, payment, latency | BLOCKED | Not exercised |
| Dedicated ATOM service worker | NOT IMPLEMENTED | Shop already registers `/sw.js` and `/site-sw.js` |
| MASTER DESIGN DIRECTIVE 2027 | NOT IMPLEMENTED | Still absent; brand rules live in `BRAND_GUIDELINES.md` |

## Rules that stay in force

1. Do not deploy this branch as a whole over live Poehali.
2. Do not change `Deep_Voice_Man`.
3. Do not change the shop hero or CRM.
4. Mark anything not exercised as BLOCKED.
5. Use provider prices only from `COST_CONTROL.md` or a recorded public catalog read.

## Next

See `NEXT_TASK.md`.
