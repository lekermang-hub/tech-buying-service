# Установка лабораторного контура

Этот документ описывает стенд, не установку atoq.ru.
Живой продукт публикует Юра через Poehali.

## Требования

- Windows 11 или совместимая среда с Node.js.
- Для платных проб: `POLZA_AI_API_KEY`, `POLZA_API_KEY` или `POLZA_KEY_FILE`.
- Ключ в git не класть.

## ATLAS

```
cd platform/atlas
node --test test/*.test.mjs
node src/listen.mjs
```

## ATOM CORE

```
cd platform/atom-core
node --test test/*.test.mjs
node src/listen.mjs
```

Стенд слушает `127.0.0.1:8801`. Это не сайт АТОМа.

## Проверка GitHub-клиента

```
node --experimental-strip-types --test tests/atom*.mjs
```

## Откат стенда

Остановить локальный процесс. Живой atoq.ru этот шаг не меняет.
