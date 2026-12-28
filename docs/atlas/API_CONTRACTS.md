# Контракты

## Polza AI

- Список моделей: `GET https://polza.ai/api/v1/models`
- Чат: `POST https://polza.ai/api/v1/chat/completions`
- Заголовок: `Authorization: Bearer <ключ сервера>`
- Ключ читается только сервером из `POLZA_API_KEY`.
- На 28.12.2026 каталог вернул 378 моделей.

Снимок ролей: `platform/atlas/data/catalog-summary.json`.
Обновление: `node platform/atlas/scripts/sync-models.mjs`.

## Шлюз инструментов

Вызов: `executeTool(ctx, name, args)`.

`ctx` задаёт сервер: кто вызывает, роль, проект, режим, корень рабочей копии, автор коммита, журнал.

Модель не передаёт корень, ключи и роль.

Ответ успеха: `{ ok: true, tool, data }`.
Ответ отказа: `{ ok: false, code }`.

Имена инструментов совпадают со спецификацией: `project.list`, `file.read`, `file.patch`, `git.branch`, `deployment.publish` и остальные из `platform/atlas/src/tools.mjs`.

Сейчас реально выполняются чтение, поиск, правка, создание файла, ветка, коммит, `node --test` и поиск секретов. Публикация, push, Pull Request, сборка и браузер возвращают `runner_required` и ничего не выкладывают.

## Живой магазин

Контракты `/api/atom/ask`, `/api/atom/stt` и `/api/atom/tts` принадлежат сборке Poehali. Этот этап их не менял.
