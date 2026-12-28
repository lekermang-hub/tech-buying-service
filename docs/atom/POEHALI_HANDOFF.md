# Передача ATOM в Poehali.dev

Дата: 2026-12-28.  
Полный пакет: `docs/atom/FINAL_POEHALI_HANDOFF.md`.  
Этот файл фиксирует текущую голову ветки и то, что нельзя публиковать вслепую.

Репозиторий: `https://github.com/lekermang-hub/tech-buying-service`  
Ветка: `feature/atom-neural-brain-v12`  
PR: `https://github.com/lekermang-hub/tech-buying-service/pull/2`  
База: `feature/atom-ultimate-commercial-v11` @ `3e770c8fc3a20a33ae090e2fd5cda2f333a891d0`

Полный SHA головы смотрите в PR #2 после последнего push. Предыдущая принятая визуальная голова: `5b29dde962bb646280c24f0ea1cc0bf55045928a`.

## Нельзя

1. Не выкладывать ветку целиком поверх `https://skypka24.com`.
2. Не менять `Deep_Voice_Man`. TTS по-прежнему `{ text }`.
3. Не менять фото героя магазина и компактный виджет 62/96.
4. Не заменять CRM страницами ATOM.
5. Не открывать `/atom/lab` в production.
6. Не считать локальный кабинет серверной CRM или биллингом.

## Что переносить точечно

- `src/atom/**`, коммерческие страницы, `src/App.tsx`
- `public/atom-ai/**`, `public/atom-manifest.json`
- документы `docs/atom/**`, тесты `tests/atom*.mjs`
- проверку UUID и повторного чтения платежа ЮKassa только вместе с живыми ключами магазина

Серверные `/api/atom/ask|stt|tts` остаются на стороне Poehali. Их нет в GitHub.

## Новое в этой передаче

- PWA: манифест, иконки `public/atom-ai/pwa/`, перехват `beforeinstallprompt`
- Публичный каталог Polza и маршрутизация направления к типу модели
- Генерация через Polza completions не подключена
- Документы плана перечислены в `docs/atom/CHANGELOG.md`

## Откат

См. `docs/atom/ROLLBACK.md`.

## Проверки, которые Poehali.dev должен сделать уже на preview

iPhone Safari, Android Chrome, микрофон, staff PIN, оплата магазина, CORS ATOM, установка PWA. В этой задаче они BLOCKED.
