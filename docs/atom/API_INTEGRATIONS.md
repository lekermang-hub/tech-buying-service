# ATOM API integrations

## ATOM same-origin APIs

| Endpoint | Client | Server in GitHub | Live POST this turn |
| --- | --- | --- | --- |
| `/api/atom/ask` | `src/atom/site.ts` | NOT IMPLEMENTED | BLOCKED |
| `/api/atom/stt` | `src/atom/browserAudio.ts` | NOT IMPLEMENTED | BLOCKED |
| `/api/atom/tts` | `src/atom/browserAudio.ts`, body `{ text }` | NOT IMPLEMENTED | BLOCKED |

The browser does not send MiniMax or Polza keys.

## Polza

Shop backends call `https://api.polza.ai/v1/chat/completions` with `POLZA_AI_API_KEY`. That key is absent in this environment.

Public catalog, official docs: `GET https://polza.ai/api/v1/models` needs no authentication.

On 2026-12-28 this catalog GET returned 379 models:

| Type | Count |
| --- | --- |
| chat | 256 |
| image | 33 |
| video | 26 |
| embedding | 25 |
| tts | 12 |
| 3d | 10 |
| stt | 9 |
| music | 5 |
| classification | 3 |

`openai/gpt-4o` catalog price in that response: 308.45525000 RUB / 1M input, 1233.82100000 RUB / 1M output.

GitHub ATOM now:

- Routes each direction to a catalog type in `polzaCatalog.ts`.
- Lets `/reliseii/owner` GET the public catalog.
- Does not POST completions.
- Does not treat the catalog as the live ATOM model.

| Step | Status |
| --- | --- |
| Public catalog GET | PASS from this environment through the docs/fetch path. Shell `curl` to `polza.ai` failed TLS, so a second transport was used |
| Browser CORS for the owner-page GET | PASS on local preview `http://127.0.0.1:4173/reliseii/owner`. Live `skypka24.com` CORS for that GET was not checked |
| ATOM completions routing | BLOCKED. No key, no approved budget, ATOM server handlers absent |
| Live ATOM model id | BLOCKED |

## MiniMax

Live UI named MiniMax `Deep_Voice_Man`. Client TTS still posts `{ text }` only. Streaming MiniMax APIs are documented in `VOICE_ENGINE.md` and are not wired.

## YooKassa

Shop and safe-deal backends create and re-read payments. Webhook activation re-reads the YooKassa API and accepts only a UUID payment id. Live payment: BLOCKED.

ATOM `/reliseii/tariffs` has no checkout.

## Memory

Local only. No ATOM memory HTTP API in GitHub. Cross-device: BLOCKED.
