# Как проверить MARKET PRO локально

```bash
node --test platform/market-pro/test/*.test.mjs
node platform/market-pro/src/listen.mjs
```

После запуска:

- приложение: http://127.0.0.1:8791/
- кабинет владельца: http://127.0.0.1:8791/owner
- токен владельца лежит в `platform/market-pro/data/secrets.local.json` и в отчёты не копируется

Живые адреса, которые уже существуют:

- бот: https://max.ru/id402810962699_bot
- канал: https://max.ru/id402810962699_biz
- магазин: https://skypka24.com
- CRM: https://skypka24.com/staff
- реквизиты: https://skypka24.com/requisites

Чтобы открыть MARKET PRO внутри MAX, нужен публичный HTTPS и сохранение URL мини-приложения в кабинете партнёра существующего бота. Новый бот для этого не создаётся.
