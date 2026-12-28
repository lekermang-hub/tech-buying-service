# ATOM test report

Date: 2026-12-28. Branch `feature/atom-neural-brain-v12`. Live Poehali was not published.

## Commands run

| Command | Result |
| --- | --- |
| `node --experimental-strip-types --test tests/atom*.mjs` | PASS, 69/69, 0 failed |
| `npm run build` | PASS. Existing `index.html` noscript parse warning remains. Chunk-size warning remains |

New tests in that run:

- `tests/atom-pwa.test.mjs`: manifest icons, shop identity unchanged, install prompt storage
- `tests/atom-polza-catalog.test.mjs`: direction routing, catalog parser, GET-only fetch

## Local preview browser checks

Preview: `http://127.0.0.1:4173` after `npm run build`. Headless Chrome.

| Check | Result |
| --- | --- |
| `/reliseii` swaps manifest to `/atom-manifest.json` and theme `#050810` | PASS |
| `/reliseii` install button click | PASS for the fallback note. `beforeinstallprompt` did not fire. Native install dialog BLOCKED on this HTTP preview |
| `/` keeps `/manifest.json`, theme `#FFD700`, tech hero alt | PASS |
| `/reliseii/app` uses ATOM manifest | PASS |
| `/reliseii/owner` public Polza catalog GET | PASS. Browser received 379 models. Live ATOM model stayed BLOCKED |
| `/staff` stays staff login, not ATOM Control Center | PASS |

## Not exercised

| Check | Status |
| --- | --- |
| Live microphone | BLOCKED |
| Live staff PIN | BLOCKED |
| Live YooKassa payment | BLOCKED |
| Live latency P50/P95/P99 | BLOCKED |
| iPhone Safari and Android Chrome | BLOCKED |
| Paid Polza or MiniMax completions | BLOCKED |
