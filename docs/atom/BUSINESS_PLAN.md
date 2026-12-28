# ATOM business plan

This is a product and scenario plan from the current GitHub build. It is not a forecast and not a measured result.

No revenue, user count, conversion, CAC, LTV, or review figure is stated as fact. Guideline tariffs are scenarios only and are **not live prices**.

## Offer

ATOM is a conversation and workspace product on the same host as Скупка24.

What a visitor can do on this GitHub build:

- Open `/reliseii` and start a text request.
- Continue in `/reliseii/app` or `/atom`.
- Attach a photo for the existing workspace photo path.
- Keep the current conversation in this browser when memory is enabled.
- Read 12 direction pages with honest limits.

What this build does not sell as ready:

- Image, video, or music generation
- Site builder
- Agent catalog
- Live ATOM tariff checkout
- Referral payouts
- Cross-device memory
- A native store package

## Relationship to the shop

Скупка24 remains the shop. ATOM does not take over catalog, repair, gold, staff, or safe-deal checkout. Shop payments stay in the shop backends.

## Guideline tariffs, scenarios only

These amounts come from the requested guideline. They are not published on `/reliseii/tariffs` and are not live prices.

| Tariff | Scenario RUB | What this build can honestly attach |
| --- | --- | --- |
| FREE | 0 | Text start, local memory, workspace. Voice depends on the live audio path |
| START | 490 | Scenario paid step. Checkout NOT IMPLEMENTED |
| PLUS | 990 | Scenario paid step. Checkout NOT IMPLEMENTED |
| PRO | 1 990 | Scenario paid step. Checkout NOT IMPLEMENTED |
| ULTRA | 3 990 | Scenario paid step. Checkout NOT IMPLEMENTED |
| BUSINESS | 9 990 | Scenario paid step. Checkout NOT IMPLEMENTED |
| ENTERPRISE | from 29 990 | Scenario floor. Quote process NOT IMPLEMENTED |

The billing period is not defined in the live repo. `FINANCIAL_MODEL.md` treats these figures as monthly only for the scenario arithmetic.

## Free-tier cost scenario

Assumptions and full tables are in `FINANCIAL_MODEL.md`. Summary, not a bill:

- Free voice user, 30 min / month: 1.26 USD HD TTS + 0.076 USD ASR + 35.534376 RUB GPT-4o catalog
- Free text user, 30 asks / month: 11.844792 RUB GPT-4o catalog
- 100 / 1 000 / 10 000 / 100 000 free voice users scale those unit costs linearly

USD and RUB are not combined. Live ATOM model ids are unknown, so these lines are catalog scenarios.

## User-count scenarios

100, 1 000, 10 000, and 100 000 are scenario sizes. They are not current users.

Two separate arithmetics are used:

1. All scenario users stay on FREE. Cost scales. Revenue stays 0.
2. All scenario users pay one guideline tariff. Revenue = users × tariff. This is not a mix and not a forecast.

Break-even is only the formula in `FINANCIAL_MODEL.md`. No break-even headcount is claimed.

## Local owner view

`/reliseii/owner` shows local browser memory and cost-ledger counts. Users, revenue, profit, subscriptions, and live ATOM model ids are marked unavailable.

## Security FAIL items that affect the business

These FAIL rows from `SECURITY_AUDIT.md` stay open:

- Tokens in `localStorage`: XSS on this origin can read `client_token` and `employee_token`
- `yookassa-payment` CORS is `Access-Control-Allow-Origin: *`
- Exact `/reliseii` is not hidden in `pageInfo()`
- Live ATOM CORS previously returned `Access-Control-Allow-Origin: *`
- Same-browser XSS can read unencrypted `localStorage` memory

Live staff login, live payment, and guest ATOM POST remain BLOCKED.

## Go-to-market constraints

- No fake reviews or invented client counts
- Official slogans only, from `BRAND_GUIDELINES.md`
- Live site is not published from this branch
- Marketing copy lives in `MARKETING_PLAN.md`

## BLOCKED commercial facts

- Live ATOM demand
- Live conversion from `/reliseii`
- Willingness to pay
- Current live studio token sales
- Measured CAC and LTV
