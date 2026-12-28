# ATOM security audit

Source review of the current GitHub tree plus the earlier live audit. Live login, payment, mic, and ATOM POST were not exercised.

## Auth

| Check | Status | Evidence |
| --- | --- | --- |
| Client login stores `client_token` in `localStorage` | PASS | `ClientAuthScreen.tsx`, `Client.tsx` |
| Staff ATOM re-fetches employee auth | PASS | `Surface.tsx` `VerifiedStaff` uses `X-Employee-Token` |
| Live staff login | BLOCKED | No credentials used |
| Auth hardening branch fully reviewed | BLOCKED | `security/auth-hardening-20261216` was not re-audited here |
| Tokens in `localStorage` | FAIL as a residual risk | XSS on this origin can read `client_token` and `employee_token` |

## Payments

| Check | Status | Evidence |
| --- | --- | --- |
| Safe-deal webhook re-reads YooKassa | PASS | `action_yookassa_webhook` calls `_yookassa_fetch_payment` |
| Payment id must be a UUID | PASS | `safe-deals` and `yookassa-payment` |
| `yookassa-payment` CORS | FAIL | `Access-Control-Allow-Origin: *` |
| Live payment | BLOCKED | Not submitted |
| ATOM checkout | NOT IMPLEMENTED | Tariffs page has no payment form |

Webhook body alone is not treated as proof of payment. Shop id and secret must be present or the re-read returns nothing.

## Memory isolation

| Check | Status | Evidence |
| --- | --- | --- |
| Guest / client / staff keys differ | PASS | `resolveAccount()` in `ConversationMemory.ts` |
| Raw tokens stay out of the memory blob | PASS | fingerprint only |
| Clear removes the current account store | PASS | `MEMORY_ENGINE.md`, memory tests |
| Cross-device isolation | BLOCKED | No server memory |
| Same-browser XSS can read `localStorage` memory | FAIL as a residual risk | Memory is origin localStorage, not encrypted |

## Public ATOM versus CRM

| Check | Status | Evidence |
| --- | --- | --- |
| Staff paths use `VerifiedStaff` | PASS | `Host.tsx` |
| `pageInfo` hides `/staff`, `/ii`, `/reliseii/*`, `/atom` shop items | PASS | `site.ts` |
| Exact `/reliseii` hide | FAIL | hide list uses `/reliseii/` and `/atom`, not `/reliseii` itself |
| Owner page does not control shop, CRM, or payments | PASS | `AtomOwner.tsx` copy and local drafts only |
| CRM routes replaced by ATOM | PASS | `/staff` and `/admin` routes remain |
| Live ATOM CORS | FAIL | Earlier OPTIONS `/api/atom/ask` returned `Access-Control-Allow-Origin: *` |
| Guest ATOM APIs unauthenticated | BLOCKED | POST not sent |

## PWA and catalog

ATOM install code does not register a new service worker and does not change the shop manifest link in `index.html`. Public Polza catalog GET sends no API key. Completions are not called from the ATOM client.

## Secrets

No MiniMax, Polza, or YooKassa secret was present in this environment. Client ATOM TTS/STT/ask calls send no provider key.
