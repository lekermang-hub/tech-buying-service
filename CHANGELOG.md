# Changelog

## 2027-01-01 — MARKET PRO look inside MAX

- The mini app uses one typeface, a dark header, and a photo-first home screen.
- Listing cards show the price in dark type, and the bottom menu sits above the phone edge.
- Light and dark themes keep the selected section visible.
- A long heading on a photo stays fully visible, and links in the dark theme stay light enough to read.
- Button links keep white text, the photo banner stays cropped, and the selected filter stays visible in the dark theme.
- The storefront keeps the clear first screen, the buyer preview, and the empty-exchange invitation.

## 2027-01-01 — MARKET PRO premium entry

- The first screen says what a person can do: sell at their own price or find a device.
- Add and Profile no longer drop a guest back to the first screen. Selling asks for name and city, and Profile explains how to save it in MAX.
- The sell form shows the card buyers will see. An empty exchange invites the first listing.
- The deal is shown in three steps. Dark theme keeps the hero text readable.
- The MAX welcome opens with free selling and the exchange.
- Leaving the seller questionnaire opens the chosen tab. A failed form keeps the entered name, city, role and categories. An empty wholesale or urgent section no longer looks like an empty exchange.
- A seller or PRO launch link opens the questionnaire even if another screen is already open.
- The MAX catalog starts with iPhones, newest models first, the same way as the Скупка24 catalog. The full catalog page still includes later categories, while the short home lists keep the leading iPhone models.

## 2027-01-01 — MARKET PRO and MAX safety

- MARKET PRO webhook stays closed without the MAX secret, and a repeated event is ignored.
- A confirmed phone is saved only for the MAX account that signed it, and not if another account already has that number.
- A send to MAX is not repeated on the second host after an uncertain network failure.
- Cancelling share on MAX or in the browser does not copy the link.
- The CRM MAX bot rejects a webhook without `MAX_WEBHOOK_SECRET`, accepts admin commands only with `X-Admin-Token`, and does not write the phone into the journal.
- A confirmed MAX contact is stored only when the contact card belongs to the sender. A failed webhook can be retried, and a later button press is not treated as a repeat of the same message.
- A client reply from a manager is accepted in the bound staff group. Another group cannot take over that channel.
- A button press does not create a second MARKET PRO draft from the original message, and a webhook that is still being handled is not started again.
- Closing share does not copy the link. If the share window cannot open, the link is copied. A stuck webhook can be retried after the first attempt is no longer running, and only the current attempt can finish or release that event.
- An HTTP error from MAX is not retried on the second host, and a dismissed share sheet does not copy the link.
- The first staff group can bind again from a bot-added event, a stuck webhook can be retried after a minute, and lead buttons work in the leads chat.
- A webhook retry cannot release or finish an event that a later attempt already took.
- Price guide keeps Samsung Ultra generations apart, Xbox Series X apart from Series S, and unknown models by their model words. A spaced million price stays with its model, and a battery percent is not read as a price. Listing text used for matching is capped, so one long description cannot stall the exchange.
- Russian «Ультра», compact S23Ultra, S23+, and a battery percent no longer mix or hide the matching live prices.
- Listing titles keep the model once, and «Список или CSV» keeps the price typed in the sell form.
- The sell form shows live similar prices as soon as the model is written, and prices are shown with a thousands space.
- A price written before memory, such as «200 000 128», stays the price. A spaced listing price is not treated as another model number.
- Live bot, shop site, and CRM are not switched by this change.

## 2027-01-01 — MARKET PRO 0.9.0

- The exchange shows listing photos and prices first. City, category, and price filters open from one control.
- The sell form is shorter: photo, model, price, and condition chips are visible without a long instruction block.
- Old listings saved as "хорош" are shown as "хорошее".

## 2027-01-01 — MARKET PRO 0.8.0

- The first screen says the seller sets the price, the phone stays hidden, and a private listing is free.
- Selling asks for photos, condition, defects, kit, and the seller's own price.
- After the card is checked, the app shows prices of similar live listings and does not invent a buyout price.
- A published listing opens as a card with defects, kit, and the deal steps. Extra actions stay under one menu.
- Similar prices stay within the same exact model, and a grouped price such as 35.000 is read as 35000.

## 2027-01-01 — MARKET PRO review fixes

- A signed-in seller who taps sell again opens the listing form.
- Cancelling the MAX share sheet no longer copies the link.
- A MAX API timeout is not retried on the second host, so a reply is not sent twice.
- A verified phone from MAX is stored on the client card when that number is free.

## 2027-01-01 — MARKET PRO 0.7.0 and MAX entry

- The Mini App starts with three actions: sell, browse the exchange, or open a shelf.
- Photo upload keeps the typed description and shows how many photos were accepted.
- Inside MAX the app uses share, back button, phone request, QR reader, and close confirmation.
- The bot menu opens MARKET PRO, asks for a verified phone, and can show offices after a location share.
- Live webhook, shop, and CRM are not switched by this change.

## 2026-12-28 — Commercial-quality visual assets

- Replaced the procedural blob set with original artwork from the built-in image generator.
- The 12 direction images now match LIFE, BUSINESS, IMAGE, VIDEO, MUSIC, DEV, AGENTS, RESEARCH, OFFICE, ACADEMY, VISION, and MEMORY.
- Added a dedicated hero image. Removed `direction-brand` and `direction-hero`.
- The set is 113 files: 12 direction, 1 hero, 24 capability, 30 demo, 12 banners, 8 mobile, 8 business, 8 backgrounds, 10 icons.
- Manifests: `public/atom-ai/assets-manifest.json` and `docs/atom/ASSETS_MANIFEST.md`.
- The built-in generator did not bill MiniMax, Polza, or other ATOM provider accounts. No paid image API was called.
- Commercial pages were not built. Live Poehali was not changed.

## 2026-12-28 — Original visual assets

- Created 112 original procedural ATOM images under `public/atom-ai/`.
- Formats are compressed AVIF, with WebP kept where it was smaller. Total image weight is under 1 MB.
- Manifests: `public/atom-ai/assets-manifest.json` and `docs/atom/ASSETS_MANIFEST.md`.
- No paid MiniMax, Polza, or other paid image APIs were called. Commercial pages were not built.
- Live Poehali was not changed.

## 2026-12-28 — Design system and brand guidelines

- Added ATOM color tokens, slogans, and reusable UI primitives for later pages.
- Shop gold/black identity stays separate from the ATOM AI identity.
- `/reliseii` stub, commercial pages, and the image set were not built in this commit.
- Live Poehali was not changed.

## 2026-12-28 — Living Sphere V11

- Shop homepage keeps the compact floating sphere at 62 px idle and 96 px while talking, and shows the shop tech hero image again.
- `/reliseii` mounts the large living ATOM as the brand character. One runtime and one voice controller remain.
- Sphere motion uses real `atom.meter()` RMS. Listening reads the input meter. Voice reaction is not a random animation.
- Color profiles stay independent of emotion: silver, light blue, bright blue, violet, copper-orange, turquoise, gold.
- Compact GPU budget is adaptive and lower than the brand budget. Canvas fallback remains. Reduced motion is respected.
- Local headless Chrome rendered 325 compact particles and 1200 brand particles in ECO. Thousands were not rendered in that session.
- Live Poehali was not changed.

## 2026-12-28 — Cost scenario estimates

- Measured ATOM bill stays unknown while live model ids are unknown.
- Added 1/10/30/60 minute scenario estimates from published MiniMax HD/Turbo/ASR prices and a labeled Polza GPT-4o catalog scenario.
- Stopped sending `X-Atom-Request-Id`. The id stays client-side because live Allow-Headers was never recorded.
- Live Poehali was not changed. No paid APIs were called.

## 2026-12-28 — Cost control

- Identical in-flight requests are not sent twice.
- Timeout, abort, circuit breaker, rate limit, and a retry cap of 1.
- Local ledger records counts. Cost stays unknown while live model ids are unknown.
- Live Poehali was not changed. No paid APIs were called.

## 2026-12-28 — Voice engine

- One voice controller aborts the previous in-flight STT and cancels TTS/playback on barge-in.
- Standard non-personal phrases can be cached after first decode. `Deep_Voice_Man` is unchanged.
- Latency marks split VAD, STT, LLM, TTS, and playback. No live P50/P95/P99 were measured.
- Streaming TTS/LLM were not invented: current ATOM endpoints still return full STT JSON, full ask JSON, and a full TTS file.
- Live Poehali was not changed.

## 2026-12-28 — Memory 3.0

- Added chronological ATOM memory with a pinned first user turn.
- Voice ask and `/atom` text now pack model context from memory, including retrieved earlier turns.
- «Что я спрашивал в начале?» is answered from the stored first utterance.
- Memory is isolated by client/staff/guest account and can be cleared.
- Same-browser reload restores memory from `localStorage`. Cross-device sync is blocked: no ATOM memory server is available in this repo.
- Live Poehali was not changed.

## 2026-12-28 — V11 audit

- Documented live vs GitHub ATOM state in `docs/atom/CURRENT_STATE.md` and `docs/atom/FEATURE_MATRIX.md`.
