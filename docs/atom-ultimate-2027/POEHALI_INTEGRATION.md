# Инструкция интеграции для Юры

Проект Poehali: https://poehali.dev/project/06900166-77af-46ba-801e-ab02fac69d9f
Живой сайт: https://atoq.ru
Сверять с сборкой `10a5fa9ddc68bc624572966d30ae5754b62f8896/10453`, версия `8Б.4`.
Ветка GitHub: `feature/atom-ultimate-2027`.
База: `feature/atom-neural-brain-v12` @ `8bd84e5`.
Pull Request: https://github.com/lekermang-hub/tech-buying-service/pull/7

Полный промт: `docs/atom-ultimate-2027/POEHALI_MASTER_PROMPT.txt`.

## Что сделать Юре

1. Скачать архив `ATOM-ULTIMATE-2027.zip` или открыть ветку на GitHub.
2. Сверить живые исходники Poehali с текущей сборкой 8Б.4. Не считать GitHub `src/atom` сервером atoq.ru.
3. Сделать резервную копию текущего релиза Poehali.
4. Переносить только проверенные изменения существующего продукта.
5. Не выкладывать `platform/atom-core` и стендовый UI на atoq.ru.
6. Не менять `Deep_Voice_Man`, `minimax/speech-2.8-turbo`, `atom-site-speech-v2`, `atom-owner-speech-v2`.
7. Не менять MARKET PRO, Скупка24, MAX, Telegram.
8. После переноса проверить главную, голос, каталог, кассу, откат.

Владелец не переносит исходники вручную. Интеграцию выполняет Юра.

## Что можно брать в работу

- Ускорение текущего голоса: ранний STT, поток ответа, первая фраза, отмена хода. Пакет `docs/atom/packets/VOICE_P0.md` и `integrations/atom-ultimate-2027/voice/stream-player.mjs`.
- Память первого вопроса и barge-in из `src/atom`.
- Смета, подтверждение, идемпотентность. Лабораторный эталон: `platform/atlas/src/billing.mjs` и `ledger.mjs`. Боевая касса остаётся функцией `billing`.
- Честный статус каталога: не писать WORKING при `working: 0`. Эталон: `platform/atom-core/src/brain/superbrain.mjs`.
- Allowlist устройств и отказ без согласия.

## Что нельзя публиковать

- Лабораторный сервер `127.0.0.1:8801`.
- Windows Irina и whisper tiny как голос или STT АТОМа.
- Локальные HTML/PNG/ffmpeg шаблоны как генерации моделей.
- Второй микрофон, второй голос, вторая касса.
- Заявление, что 1,5 с достигнуты.
- Включение оплаты без реквизитов и `legal_reviewed`.

## Проверка совместимости перед публикацией

- Главная открывается, сфера на месте, версия не ломает 8Б.4 без записи новой версии.
- `GET /api/atom/speak` сохраняет `atom-site-speech-v2`.
- Каталог остаётся согласованным с живым реестром.
- Голос не подменяется.
- Касса не списывает без подтверждения.
- MARKET PRO и Скупка24 не затронуты.

## Если проверка не прошла

Откатить релиз Poehali по `ROLLBACK.md`.
GitHub-ветку не force-push.
