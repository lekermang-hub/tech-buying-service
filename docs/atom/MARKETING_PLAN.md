# ATOM marketing plan

This plan uses only copy that the current product can support. It does not invent reviews, user counts, conversion, or campaign results.

Official slogans stay:

- «Твой интеллект. Твои возможности. Твой АТОМ»
- «Один интеллект. Безграничные возможности»

ATOM pages use `DESIGN_SYSTEM.md`. Shop pages keep gold and black. Guideline tariffs in the business files are not live prices and must not appear as a live price list.

## Positioning

ATOM helps a person start a request, keep the thread of the conversation in this browser, and continue in the workspace. Скупка24 remains the shop.

Say what works now: text, photo attach, local memory, 12 direction pages, honest limits.  
Do not say that image, video, music, site building, checkout, or cross-device memory already work.

## Ready copy

### Hero

- Badge: Цифровой интеллект
- Slogan: Твой интеллект. Твои возможности. Твой АТОМ
- Second line: Один интеллект. Безграничные возможности
- Body: Напишите задачу или приложите фото. ATOM продолжит разговор в рабочем пространстве и сохранит ход беседы в этом браузере.
- Primary CTA: Начать бесплатно
- Secondary CTA: Установить ATOM
- Ограничение голоса: В этой сборке голос недоступен, пока не подключён существующий голосовой контроллер. Можно начать с текстового запроса. Живой микрофон в этой задаче не проверялся.

### Product sections

- Один интеллект для разговора и дела
- Двенадцать направлений
- Галерея возможностей
- Голос: В этой сборке голос работает только вместе с уже существующим голосовым контроллером. Если контроллер не подключён, страница пишет: «Голос сейчас недоступен. Можно начать с текстового запроса.» На живом сайте голос остаётся Deep_Voice_Man. Живой микрофон не проверялся.
- Память: Разговор сохраняется в этом браузере. Можно спросить, с чего началась беседа. Память между устройствами пока недоступна.

### Limits, short form

- Генерация изображений пока недоступна
- Генерация видео пока недоступна
- Генерация музыки пока недоступна
- Оплата пакетов ATOM пока недоступна
- Живые тарифы ATOM пока недоступны

## Banner text

Use these as draft banners. They are not live ads and have no measured CTR.

| Slot | Banner |
| --- | --- |
| `/reliseii` hero | Твой интеллект. Твои возможности. Твой АТОМ |
| Start | Напишите задачу. ATOM продолжит разговор. |
| Workspace | Откройте рабочее пространство и продолжите с того же запроса. |
| Memory | Спросите, с чего началась беседа. Память хранится в этом браузере. |
| Honest limit | Генерация видео и музыки пока недоступна. |
| Shop split | Покупка техники остаётся в Скупка24. ATOM — отдельный интеллект. |
| Install | Установите ATOM в браузере. Отдельный пакет пока недоступен. |

Do not put “уже выбрали тысячи клиентов”, star ratings, or earnings claims on a banner.

## Video-script structure

This is a shooting structure, not a produced film and not a testimonial reel. Voice remains `Deep_Voice_Man` if a live voice take is used later. No live voice take was recorded in this task.

| Beat | Time | Picture | Spoken or on-screen line |
| --- | --- | --- | --- |
| 1. Open | 0–4 s | Transparent brain on the ATOM page background | Твой интеллект. Твои возможности. Твой АТОМ |
| 2. Start | 4–10 s | `/reliseii` request field | Напишите задачу или приложите фото |
| 3. Continue | 10–18 s | `/reliseii/app` directions rail and conversation | Разговор продолжается в рабочем пространстве |
| 4. Memory | 18–24 s | Local memory note | Можно спросить, с чего началась беседа |
| 5. Directions | 24–32 s | Two or three direction cards | Личные планы, работа, учёба, фото |
| 6. Limit | 32–38 s | Unavailable tool note | Генерация видео пока недоступна |
| 7. Close | 38–45 s | Slogan and CTA | Один интеллект. Безграничные возможности. Начать бесплатно |

Do not insert customer quotes, user counts, or “results in N seconds”.

## Channels already built on GitHub

| Channel | Route | Status |
| --- | --- | --- |
| Marketing page | `/reliseii` | PASS |
| 12 direction pages | `/reliseii/{life…memory}` | PASS |
| Gallery of 113 images | `/reliseii/gallery` | PASS |
| Workspace | `/reliseii/app`, `/atom` | PASS |
| Preview | `/reliseii/preview` | PASS |
| Browser install action | `/reliseii` «Установить ATOM» | PASS for manifest and prompt listener. Actual install dialog BLOCKED until a browser fires `beforeinstallprompt` |
| Live ads, SEO rank, social proof | — | BLOCKED. Not measured |

## Assets

- Brain and page screenshots: `docs/atom/brain-screenshots/`, `docs/atom/page-screenshots/`
- Commercial images: `public/atom-ai/`
- PWA icons: `public/atom-ai/pwa/`
- Existing brain recording: `docs/atom/brain-screenshots/brain-animation.mp4`

## Not in this plan

Paid acquisition, influencer work, and live conversion tests were not run. Status: BLOCKED. CAC is unknown.
