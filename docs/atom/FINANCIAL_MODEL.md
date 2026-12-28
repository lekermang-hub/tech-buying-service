# ATOM financial model

This file is scenario math. It is not a P&L, not an invoice, and not a measured result.

No revenue, user count, conversion, CAC, or LTV was measured. Those values stay unknown. Guideline tariffs below are **not live prices**. `/reliseii/tariffs` still says live ATOM prices are unavailable.

USD and RUB stay in separate columns. No FX rate is documented in this repository, so the two currencies are not added together.

## Documented provider prices

Taken from `COST_CONTROL.md` and the 2026-12-28 public Polza catalog read. These are catalog prices, not the live ATOM bill.

| Source | Item | Price |
| --- | --- | --- |
| MiniMax docs, recorded in `COST_CONTROL.md` | `speech-2.8-hd` | $100 / M characters |
| MiniMax docs, recorded in `COST_CONTROL.md` | `speech-2.8-turbo` | $60 / M characters |
| MiniMax docs, recorded in `COST_CONTROL.md` | ASR `asr-1.0` | $0.38 / hour |
| Polza catalog, recorded in `COST_CONTROL.md` | `openai/gpt-4o` | 308.46 ₽ / 1M input, 1 233.82 ₽ / 1M output |
| Public Polza `GET /api/v1/models` on 2026-12-28 | `openai/gpt-4o` | 308.45525000 RUB / 1M input, 1233.82100000 RUB / 1M output |

The live ATOM ask, STT, and TTS model ids are unknown. The GPT-4o line is a catalog scenario only. MiniMax HD/Turbo/ASR lines assume those published products.

## Shared usage assumptions

These assumptions are stated so the tables can be recomputed. They are not measurements.

From `COST_CONTROL.md`, for one minute of continuous voice dialogue:

- 3 voice turns
- 140 TTS characters per assistant reply
- 8 seconds of user speech per turn
- 1 TTS character = 1 billable MiniMax character
- 800 input tokens and 120 output tokens per ask
- One STT, one ask, and one TTS per turn

Added for the monthly user tables:

- One scenario month
- Free-tier voice user: 30 minutes of the voice dialogue above
- Free-tier text user: 30 asks, no STT, no TTS
- Paid-tier voice user, used only in the break-even formula: 120 minutes of the same voice dialogue
- Paid-tier text user, used only in the break-even formula: 120 asks, no STT, no TTS
- Guideline tariffs are treated as monthly RUB amounts for the arithmetic. The live billing period is unknown
- ENTERPRISE “from 29 990” uses 29 990 as the floor. A higher quote is unknown
- Hosting, payment fees, support, CAC, and tax are omitted because they were not measured

Per ask, GPT-4o catalog cost:

`800 × 308.46 / 1 000 000 + 120 × 1 233.82 / 1 000 000 = 0.3948264 ₽`

## Minute table from COST_CONTROL

Not a measured bill.

| Minutes | Turns | TTS chars | STT audio | HD TTS USD | Turbo TTS USD | ASR USD | GPT-4o catalog RUB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3 | 420 | 24 s | 0.042 | 0.0252 | 0.002533 | 1.184479 |
| 10 | 30 | 4 200 | 240 s | 0.42 | 0.252 | 0.025333 | 11.844792 |
| 30 | 90 | 12 600 | 720 s | 1.26 | 0.756 | 0.076 | 35.534376 |
| 60 | 180 | 25 200 | 1 440 s | 2.52 | 1.512 | 0.152 | 71.068752 |

## Free-tier cost per user

Scenario only. FREE guideline price is 0 ₽ and is not a live price.

| Free-tier path | Usage assumption | HD TTS USD | Turbo TTS USD | ASR USD | GPT-4o RUB |
| --- | --- | --- | --- | --- | --- |
| Voice | 30 min / user / month | 1.26 | 0.756 | 0.076 | 35.534376 |
| Text | 30 asks / user / month | 0 | 0 | 0 | 11.844792 |

Voice free-tier provider cost is the 30-minute row. Text free-tier cost is `30 × 0.3948264`.

## User-count scenarios: all users on the free tier

These counts are scenario sizes, not measured users. Every user is assumed to be FREE. Paid conversion is not assumed.

### Voice free tier, 30 min / user / month

| Scenario users | HD TTS USD | Turbo TTS USD | ASR USD | GPT-4o RUB |
| --- | --- | --- | --- | --- |
| 100 | 126 | 75.6 | 7.6 | 3 553.4376 |
| 1 000 | 1 260 | 756 | 76 | 35 534.376 |
| 10 000 | 12 600 | 7 560 | 760 | 355 343.76 |
| 100 000 | 126 000 | 75 600 | 7 600 | 3 553 437.6 |

### Text free tier, 30 asks / user / month

| Scenario users | GPT-4o RUB |
| --- | --- |
| 100 | 1 184.4792 |
| 1 000 | 11 844.792 |
| 10 000 | 118 447.92 |
| 100 000 | 1 184 479.2 |

## Guideline tariff scenarios

Not live prices. Not a forecast. The revenue columns are arithmetic: `scenario users × tariff`, as if every user in that row paid that one tariff. Real mix, conversion, and churn were not measured.

| Tariff | Scenario RUB / month | Status |
| --- | --- | --- |
| FREE | 0 | Guideline only. Not a live price |
| START | 490 | Guideline only. Not a live price |
| PLUS | 990 | Guideline only. Not a live price |
| PRO | 1 990 | Guideline only. Not a live price |
| ULTRA | 3 990 | Guideline only. Not a live price |
| BUSINESS | 9 990 | Guideline only. Not a live price |
| ENTERPRISE | from 29 990 | Guideline floor only. Not a live price |

| Scenario users | FREE | START | PLUS | PRO | ULTRA | BUSINESS | ENTERPRISE floor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 100 | 0 | 49 000 | 99 000 | 199 000 | 399 000 | 999 000 | 2 999 000 |
| 1 000 | 0 | 490 000 | 990 000 | 1 990 000 | 3 990 000 | 9 990 000 | 29 990 000 |
| 10 000 | 0 | 4 900 000 | 9 900 000 | 19 900 000 | 39 900 000 | 99 900 000 | 299 900 000 |
| 100 000 | 0 | 49 000 000 | 99 000 000 | 199 000 000 | 399 000 000 | 999 000 000 | 2 999 000 000 |

These RUB figures are not recorded revenue.

## Break-even formula

Shown only as a formula. No break-even user count is claimed, because conversion, FX, hosting, and live model ids are unknown.

Let:

- `F` = scenario free users
- `N` = scenario paid users
- `P` = one guideline tariff in RUB / month
- `C_ask` = GPT-4o catalog RUB for the stated asks of one user
- `C_voice_usd` = HD or Turbo TTS USD + ASR USD for the stated voice minutes of one user
- `R` = RUB per 1 USD. **Not documented here**
- `O` = other monthly costs. **Not measured**

Free-tier text cost uses `C_ask_free = 11.844792`.  
Paid-tier text cost uses `C_ask_paid = 47.379168` under the 120-ask assumption.

Free-tier voice cost uses `C_ask_free = 35.534376` and `C_voice_usd_free = 1.26 + 0.076` with HD, or `0.756 + 0.076` with Turbo.  
Paid-tier voice cost uses `C_ask_paid = 142.137504` and `C_voice_usd_paid = 5.04 + 0.304` with HD, or `3.024 + 0.304` with Turbo.

Provider-cost break-even, ignoring unmeasured `O`:

```text
N × P  ≥  F × (C_ask_free + R × C_voice_usd_free)
        +  N × (C_ask_paid + R × C_voice_usd_paid)
```

If the paid contribution is positive:

```text
N  ≥  F × (C_ask_free + R × C_voice_usd_free)
      /  (P − C_ask_paid − R × C_voice_usd_paid)
```

Text-only form, with `C_voice_usd = 0`:

```text
N  ≥  F × C_ask_free / (P − C_ask_paid)
```

Full break-even, still unsolved:

```text
N × P  ≥  provider cost(F, N) + O
```

`O` includes hosting, payment fees, support, CAC, and tax. CAC and LTV are not estimated.

## What remains unknown

| Item | Status |
| --- | --- |
| Live ATOM tariff table | NOT IMPLEMENTED |
| ATOM checkout | NOT IMPLEMENTED |
| Measured ATOM provider bill | BLOCKED |
| Measured revenue, users, conversion, CAC, LTV | BLOCKED |
| FX rate for USD+RUB total | BLOCKED |
| Shop YooKassa live payment | BLOCKED |

No paid MiniMax or Polza completion call was made for this document.
