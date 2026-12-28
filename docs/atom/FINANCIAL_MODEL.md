# ATOM financial model

This file records documented provider prices and local cost controls. It is not a P&L. Revenue, users, margin, and the live ATOM bill are unknown.

## Known provider prices

These figures are already recorded in `COST_CONTROL.md` or were read from the public Polza catalog. They are catalog prices, not an ATOM invoice.

| Source | Item | Price |
| --- | --- | --- |
| MiniMax docs, recorded in `COST_CONTROL.md` | `speech-2.8-hd` | $100 / M characters |
| MiniMax docs, recorded in `COST_CONTROL.md` | `speech-2.8-turbo` | $60 / M characters |
| MiniMax docs, recorded in `COST_CONTROL.md` | ASR `asr-1.0` | $0.38 / hour |
| Polza catalog, recorded in `COST_CONTROL.md` | `openai/gpt-4o` | 308.46 ₽ / 1M input, 1 233.82 ₽ / 1M output |
| Public Polza `GET /api/v1/models` on 2026-12-28 | `openai/gpt-4o` | `prompt_per_million` 308.45525000 RUB, `completion_per_million` 1233.82100000 RUB |

The 2026-12-28 catalog read matches the earlier documented GPT-4o line after rounding. It does not identify the live ATOM ask model.

## Scenario table

Copied from `COST_CONTROL.md`. Assumptions there: 3 voice turns per minute, 140 TTS characters per reply, 8 seconds of user speech, GPT-4o catalog scenario of 800 input and 120 output tokens. Not a measured bill.

| Minutes | Turns | TTS chars | STT audio | HD TTS USD | Turbo TTS USD | ASR USD | GPT-4o catalog RUB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3 | 420 | 24 s | 0.042 | 0.0252 | 0.002533 | 1.184479 |
| 10 | 30 | 4 200 | 240 s | 0.42 | 0.252 | 0.025333 | 11.844792 |
| 30 | 90 | 12 600 | 720 s | 1.26 | 0.756 | 0.076 | 35.534376 |
| 60 | 180 | 25 200 | 1 440 s | 2.52 | 1.512 | 0.152 | 71.068752 |

## ATOM retail and revenue

| Item | Status |
| --- | --- |
| Live ATOM tariff table | NOT IMPLEMENTED in this repo |
| ATOM checkout | NOT IMPLEMENTED |
| Measured ATOM provider bill | BLOCKED |
| Revenue, users, profit | BLOCKED. No ledger exists |
| Shop YooKassa payments | Separate shop path. Live payment BLOCKED |

## Cost controls present in GitHub

Client `RequestGuard`: coalesce identical in-flight calls, timeout, circuit breaker, rate limits, retry cap 1. Ledger cost stays `unknown` until live model ids are known.

No paid MiniMax or Polza completion call was made for this document.
