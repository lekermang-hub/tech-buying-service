# ATOM cost control — V11

GitHub-only. Live Poehali was not published. `Deep_Voice_Man` is unchanged. No paid API calls were made.

## Client controls

STT, ask, and TTS now go through `RequestGuard`.

- Request id is sent as header `X-Atom-Request-Id`. TTS body stays `{ text }`.
- An identical in-flight request is not sent twice.
- Each call has a timeout and respects abort/cancel.
- After 4 consecutive failures the circuit opens for 20 seconds.
- Rate limits per rolling minute: STT 20, ask 20, TTS 40.
- Retry cap is 1. Default retries are 0.
- `CostLedger` stores request counts in `localStorage` key `atom.cost.v11`.

Live ATOM STT provider, ask model id, and MiniMax TTS model id are unknown. The ledger records counts and marks cost `unknown`. It does not invent an invoice.

## Estimate for 1 / 10 / 30 / 60 minutes

This is an estimate, not a measured bill.

Assumptions:

- 3 voice turns per minute of continuous dialogue.
- 140 spoken TTS characters per assistant reply.
- One STT, one ask, and one TTS synthesis per turn.
- Phrase prefetch pipelines the same reply and is not counted twice.
- Published MiniMax prices already recorded: `speech-2.8-hd` $100 / M characters, `speech-2.8-turbo` $60 / M characters, ASR `asr-1.0` $0.38 / hour.
- Published Polza GPT-4o catalog price already recorded: 308.46 ₽ / 1M input tokens, 1 233.82 ₽ / 1M output tokens.

| Minutes | Turns | TTS chars | STT cost | Ask cost | TTS cost |
| --- | --- | --- | --- | --- | --- |
| 1 | 3 | 420 | BLOCKED | BLOCKED | BLOCKED |
| 10 | 30 | 4 200 | BLOCKED | BLOCKED | BLOCKED |
| 30 | 90 | 12 600 | BLOCKED | BLOCKED | BLOCKED |
| 60 | 180 | 25 200 | BLOCKED | BLOCKED | BLOCKED |

Each cost line is BLOCKED because the live model/provider id is missing. The published unit prices are not applied to ATOM until those ids are known.

## Remaining limits

- Live Poehali does not have this guard.
- Server-side idempotency is not available: ATOM server sources are not in this repo.
- A cancelled request may still be billed by the provider if the server already accepted it.
