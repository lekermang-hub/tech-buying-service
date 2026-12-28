# ATOM architecture

GitHub tree `feature/atom-neural-brain-v12`. Live Poehali still serves a different build.

## Surfaces

| Surface | Code | Role |
| --- | --- | --- |
| Shop `/` | `src/pages/Index.tsx`, `HeroLeft.tsx` | Скупка24, tech hero, compact brain widget |
| ATOM marketing | `src/pages/Reliseii.tsx` and direction pages | Public ATOM copy and 12 directions |
| ATOM workspace | `src/atom/Workspace.tsx` on `/atom` and `/reliseii/app` | Text, photo, local memory |
| Staff ATOM | `src/atom/Host.tsx`, `Surface.tsx` | After employee PIN re-check |
| CRM | `/staff`, `/admin`, safe deals | Shop operations, not ATOM Control Center |

## Client runtime

- One `AtomHost` and one voice controller.
- Visual engine: `AtomSphereEngine.ts`, `AtomBrainShaders.ts`, `AtomBrainProfiles.ts`.
- Mesh: `public/atom-ai/models/atom-brain.glb`.
- Memory: `ConversationMemory`, keys `atom.memory.v3.*`.
- Cost: `RequestGuard` and `CostLedger`.
- Commercial local state: `src/atom/commercial/localStore.ts`.
- PWA: `public/atom-manifest.json`, icons in `public/atom-ai/pwa/`, install listener in `pwa.ts`.
- Public Polza catalog router: `polzaCatalog.ts`. It lists models. It does not call completions.

## Network contracts used by the ATOM client

| Call | Contract | Where the server lives |
| --- | --- | --- |
| Ask | `POST /api/atom/ask` JSON `{ history, ctx }` → `{ text }` | Live Poehali. Not in this GitHub repo |
| STT | `POST /api/atom/stt` WAV → `{ text }` | Live Poehali. Not in this GitHub repo |
| TTS | `POST /api/atom/tts` `{ text }` → audio file | Live Poehali. Not in this GitHub repo |
| Polza catalog | `GET https://polza.ai/api/v1/models` | Public Polza API. No key |
| Polza completions | `POST .../chat/completions` | Shop backends use this. ATOM client does not |
| YooKassa | shop / safe-deal backends | `backend/yookassa-payment`, `backend/safe-deals` |

`src/main.tsx` attaches `browserAudio` only when `VITE_ATOM_AUDIO=same-origin`. On `skypka24.com` it calls `connectSite({})` so Poehali can keep its existing audio class.

## Isolation

`pageInfo()` hides staff paths, `/ii`, `/reliseii/*`, and `/atom` from public shop item context. The exact path `/reliseii` is not in that hide list. See `SECURITY_AUDIT.md`.

Memory accounts are `guest`, `client:<fingerprint>`, or `staff:<fingerprint>`. Raw tokens are not stored in the memory blob.

## What this architecture does not include

- ATOM server source
- Streaming STT, ask, or TTS
- Cross-device memory
- ATOM payment capture
- A second microphone
