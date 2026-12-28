# ATOM AI — единый пакет передачи в Poehali.dev

Дата: 2026-12-28.  
Роли: Grok подготовил исходники, проверку и этот пакет. Poehali.dev выполняет безопасную интеграцию и публикацию.  
Этот репозиторий сайт не публикует и живой Poehali не перезаписывает.

## Что нельзя делать при интеграции

1. Не выкладывать ветку целиком поверх живого сайта `https://skypka24.com`.
2. Не менять голос `Deep_Voice_Man`. Клиент TTS по-прежнему отправляет только `{ text }`.
3. Не ломать магазин Скупка24 и CRM: витрина `/` сохраняет техническое фото героя и компактный виджет 62/96 px.
4. Не открывать `/atom/lab` в production.
5. Не включать второй микрофон и второй голосовой контроллер.
6. Не считать локальные кабинеты ATOM серверной CRM, биллингом или выплатами.

## Ветки и коммиты

Репозиторий: `https://github.com/lekermang-hub/tech-buying-service`

| Слой | Ветка | Полный SHA | Состояние |
| --- | --- | --- | --- |
| V10 Emotional Core, исходный коммит | история V10 | `e42618e06647f945688cd21b746cac21dce88a92` | коммит сохранён, не переписывался |
| V10 после squash-merge PR #1 | `feature/atom-emotional-core-v10` | `32bec53f16731036e2ad71d62933e4e60f5847bd` | указатель сдвинул владелец при merge PR #1; дерево совпадает с V11 |
| V11 Ultimate Commercial | `feature/atom-ultimate-commercial-v11` | `3e770c8fc3a20a33ae090e2fd5cda2f333a891d0` | сохранена, PR #1 влит |
| V12 Neural Brain | `feature/atom-neural-brain-v12` | HEAD ветки после последнего push; полный SHA в PR #2 | PR #2 |

PR #1: `https://github.com/lekermang-hub/tech-buying-service/pull/1`  
Владелец squash-merge влил его в базовую ветку `feature/atom-emotional-core-v10`. Squash commit: `32bec53f16731036e2ad71d62933e4e60f5847bd`.  
Исходный V10-коммит `e42618e06647f945688cd21b746cac21dce88a92` остаётся родителем этого squash.  
HEAD ветки V11 остаётся `3e770c8fc3a20a33ae090e2fd5cda2f333a891d0`. Дерево squash совпадает с деревом V11.  
Этот агент ветку V10 не двигал и force push не делал. Возврат указателя V10 на `e42618e` потребовал бы force push и здесь не выполнялся.

PR #2: `https://github.com/lekermang-hub/tech-buying-service/pull/2`  
База: `feature/atom-ultimate-commercial-v11`. Голова: `feature/atom-neural-brain-v12`.

### Коммиты PR #1 / V11

- `83681857f1589ec137e3636da797f73ab40b8afc` — аудит live Poehali vs GitHub V10
- `4bafafea034d5e4e20606ea0e85cf55517b5493e` — Memory 3.0
- `679b5c8dd82e642247bdce5da0a4e15ba7d8c30b` — голосовой движок, abort/barge-in
- `3b8024f1b96882a99b87020d2223f9bc9bd35d82` — контроль стоимости
- `be006e8dcf414fa3afb6966506e7fe05e48b5704` — сценарии стоимости
- `98c152c59f24db1e2b82c86a0072e68689018626` — Living Sphere V11
- `1ae2d9b6886212900c73c7b92782516a590272a6` — дизайн-система
- `bbb39c0e0c10429bbea6939e9258bfc3cb720a3c` — первый набор из 112 процедурных изображений
- `3e770c8fc3a20a33ae090e2fd5cda2f333a891d0` — 113 оригинальных коммерческих изображений

### Коммиты V12

- `10ae4944963eb58ebe37616271b67f4510627cd2` — коммерческие страницы `/reliseii` и 12 направлений
- `f372b6c63296821d822dd4b24883bbd88326ea27` — анатомический цифровой мозг и лицензированная модель
- `d3bc558ed4d46dd2ae1ebe811cf01a09252a6d84` — коммерческие маршруты, 36 профилей, скриншоты, проверка webhook ЮKassa
- `e20fe14c41025ef917090c28dae51e80d6184e84` — пакет передачи Poehali.dev и UUID-проверка `payment_id` ЮKassa
- `18f51a05acc4d049d0bb572882108aeb4ac2a3e2` — прозрачный холст, цифровой цвет мозга, продуктовые тексты и коммерческая раскладка рабочего пространства

Полный SHA головы `feature/atom-neural-brain-v12` после push указан в PR #2. Содержательный пакет передачи зафиксирован коммитом `e20fe14c41025ef917090c28dae51e80d6184e84`.

## Проверка PR #1 и 113 изображений

- PR #1 закрыт и влит. 9 коммитов, 158 файлов. Аккаунт GitHub не менялся.
- `public/atom-ai/assets-manifest.json`: target 113, created 113, missing 0.
- На диске 113 файлов AVIF/WebP. Роли: 12 direction, 1 hero, 24 capability, 30 demo, 12 banner, 8 mobile, 8 business, 8 background, 10 icon.
- `tests/atom-assets.test.mjs` подтверждает совпадение манифеста с файлами.
- Дополнительно в V12 лежат модель мозга и 6 PNG профилей мозга. Они не входят в исходные 113.

## Что переносить

### Фронтенд ATOM

- `src/atom/**`
- `src/pages/Reliseii.tsx`, `ReliseiiApp.tsx`, `AtomDirection.tsx`, `AtomGallery.tsx`, `AtomTariffs.tsx`, `AtomCabinet.tsx`, `AtomSettings.tsx`, `AtomReferral.tsx`, `AtomOwner.tsx`, `AtomPreview.tsx`
- маршруты в `src/App.tsx`
- `public/atom-ai/**`, включая `models/atom-brain.glb` и лицензии
- `public/atom-manifest.json`
- тесты `tests/atom*.mjs`
- документы `docs/atom/**`

### Магазин и CRM

Переносить только точечно:

- `src/atom/Surface.tsx` и компактный виджет на публичных страницах магазина
- `src/components/skupka/hero/HeroLeft.tsx` должен сохранить фото с alt `iPhone, MacBook, Apple Watch, AirPods и золото — выкуп в Скупка24`
- staff ATOM после PIN не расширять
- CRM-маршруты `/staff`, `/admin`, безопасные сделки не заменять страницами ATOM

### Платежи

- `backend/safe-deals/index.py`: webhook ЮKassa перечитывает платёж через API ЮKassa и принимает только UUID платежа. Тело webhook само по себе услугу не активирует.
- `backend/yookassa-payment/index.py`: GET статуса принимает только UUID `payment_id`.
- Живой платёж в этой задаче не создавался.
- Оплата ATOM на `/reliseii/tariffs` не подключена: страница честно пишет, что живой прайс в репозитории отсутствует.
- Оплата техники, ремонта и безопасных сделок остаётся в магазине.

### API ATOM

Клиент вызывает живые Poehali endpoints:

- `POST /api/atom/ask`
- `POST /api/atom/stt`
- `POST /api/atom/tts`

Серверные обработчики ATOM в этом GitHub-репозитории отсутствуют. Их нельзя выдумывать на клиенте. Стриминг STT/TTS/SSE на текущих ATOM endpoint не реализован.

## Маршруты V12

| Маршрут | Назначение |
| --- | --- |
| `/` | магазин Скупка24, компактный мозг 62/96 |
| `/atom` | рабочее пространство ATOM: направления, разговор, память и честные ограничения |
| `/reliseii` | коммерческая витрина с большим мозгом |
| `/reliseii/app` | то же рабочее пространство, без второго голоса |
| `/reliseii/gallery` | 113 оригинальных материалов |
| `/reliseii/tariffs` | честные тарифы без выдуманных цен |
| `/reliseii/cabinet` | локальная память и расходы браузера |
| `/reliseii/settings` | локальный вид мозга, голос не меняется |
| `/reliseii/referral` | локальный код, выплаты не подключены |
| `/reliseii/owner` | Control Center, недоступные серверные данные помечены |
| `/reliseii/preview` | дизайн-система и 36 профилей |
| `/reliseii/{life,business,image,video,music,dev,agents,research,office,academy,vision,memory}` | 12 направлений |
| `/atom/lab` | только localhost |

## Мозг и 36 профилей

Документ: `docs/atom/NEURAL_BRAIN.md`.

Профили: IDLE, GREETING, LISTENING, USER_SPEAKING, SPEAKING, THINKING, DEEP_ANALYSIS, FOCUSED, CURIOUS, SUPPORTIVE, EMPATHETIC, CALM, JOYFUL, HUMOROUS, INSPIRATIONAL, MOTIVATIONAL, SERIOUS, CREATIVE, BUSINESS, FINANCIAL, CODING, RESEARCH, LEARNING, MEMORY_RECALL, IMAGE_GENERATION, VIDEO_GENERATION, MUSIC_GENERATION, DOCUMENT_CREATION, VISION, AGENT_WORKING, WORKING, SUCCESS, CELEBRATION, ERROR, SLEEP, CINEMATIC_POWER.

У каждого профиля своё движение, не только цвет. Звук берётся из существующего `atom.meter()`.

## Совместимость V10 / V11 / V12

| Проверка | Результат |
| --- | --- |
| Исходный V10-коммит сохранён | `e42618e06647f945688cd21b746cac21dce88a92` |
| Ветка V10 после merge PR #1 | `32bec53f16731036e2ad71d62933e4e60f5847bd`, дерево равно V11 |
| V11 HEAD не сдвинут | `3e770c8fc3a20a33ae090e2fd5cda2f333a891d0` |
| V12 основан на V11 | да |
| Memory 3.0, voice abort, cost guard | сохранены, тесты проходят |
| Shop hero и 62/96 | сохранены |
| `Deep_Voice_Man` / TTS `{ text }` | сохранены |
| Force push | не использовался |
| Живой сайт | не публиковался из этой задачи |

V10 GitHub нельзя выкладывать поверх live: там сфера стояла вместо фото героя, размеры были 74/106, позиция виджета не сохранялась. V12 сохраняет исправления V11.

## Доказательства

- Страницы: `docs/atom/page-screenshots/`, включая desktop и mobile для `/reliseii` и рабочего пространства
- Мозг: `docs/atom/brain-screenshots/`
- Видео анимации: `docs/atom/brain-screenshots/brain-animation.mp4` (6.5 с, 512×512, 20 fps, 130 кадров)
- Матрица: `docs/atom/FEATURE_MATRIX.md`
- После проверки HEAD `1752202e` холст мозга сделан прозрачным, силуэт оставлен анатомическим, цвет стал цифровым, публичные тексты переписаны как продуктовые, рабочее пространство получило коммерческую раскладку.

## Проверки, выполненные перед передачей

- `node --experimental-strip-types --test tests/atom*.mjs` — 62/62
- `npm run build` — успешно; остаётся прежнее предупреждение `index.html` noscript
- локальный preview: коммерческие маршруты, GLB и манифест отвечают HTTP 200
- микрофон, живой staff PIN, живой платёж и live latency не проверялись

## Порядок безопасной интеграции для Poehali.dev

1. Снять текущий live-релиз и сохранить `Deep_Voice_Man`.
2. Сверить live-исходники с GitHub: live уже отличается от V10/V11/V12.
3. Перенести `src/atom`, коммерческие страницы, ассеты и модель мозга.
4. Привязать существующий аудиокласс. Не создавать второй микрофон.
5. Оставить shop hero и компактный виджет.
6. Оставить серверные `/api/atom/*` на стороне Poehali.
7. Перенести проверку webhook ЮKassa только вместе с действующими `YOOKASSA_SHOP_ID` и `YOOKASSA_SECRET_KEY`.
8. Проверить iPhone Safari, Android Chrome, оплату магазина, CRM PIN и staff ATOM уже на preview Poehali.
9. Публиковать только после этой проверки. Эта задача публикацию не выполняет.

## Откат

Вернуть предыдущий live-комплект Poehali. Ветки V10 и V11 в GitHub не изменялись и остаются точками сравнения.

## Честные ограничения готовой сборки

- Живые цены и оплата ATOM в репозитории не подключены.
- Реферальные выплаты не подключены.
- Серверная память между устройствами не реализована.
- Генерация видео, музыки, сайтов и часть студийных инструментов отмечены как неготовые.
- `/api/atom/ask|stt|tts` живут на Poehali, не в GitHub.
- Live CORS ATOM ранее отвечал `Access-Control-Allow-Origin: *`.
- Production `https://skypka24.com` на момент аудита уже отдавал ATOM; эта сборка туда не выкладывалась.
