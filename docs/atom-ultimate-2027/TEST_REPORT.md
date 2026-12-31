# Результаты тестов

Дата прогона: 31.12.2026, 21:10–21:25 MSK.
Среда: Windows 11, Node, worktree `D:\atom-ultimate-2027`, ветка `feature/atom-ultimate-2027`.

Симуляции в этот отчёт как пройденные продуктовые сценарии не входят.

## Автоматические тесты

| Набор | Команда | Результат |
| --- | --- | --- |
| GitHub-клиент АТОМа | `node --experimental-strip-types --test tests/atom*.mjs` | **69/69** |
| ATLAS | `node --test test/*.test.mjs` в `platform/atlas` | **31/31** |
| atom-core | `node --test test/*.test.mjs` в `platform/atom-core` | **16/16** |
| Потоковый плеер | `node --test integrations/atom-ultimate-2027/test/stream-player.test.mjs` | **1/1** |
| **Итого автотестов** | | **117/117** |

До исправления Windows-пути тест ассетов падал: `root.pathname` давал `D:\D:\...`, затем `split("/atom-ai/")` давал `undefined`. После `fileURLToPath` и разбора через `[/\\]` набор 69/69.

## Сборка

`npm run build` завершился успешно за 5,78 с.
Предупреждения: `noscript` в `index.html`, крупные чанки магазина. Сборка не публиковалась.

`npm install` в чистом дереве ранее падал из-за некорректной зависимости `"-" : "^0.0.1"` в корневом `package.json`. Для прогона использовался уже существующий `node_modules`. Это дефект корневого пакета магазина, не лаборатории АТОМа.

## Живые API без секретов и без списаний

| Вызов | Результат |
| --- | --- |
| `GET https://atoq.ru/` | 200, build `10a5fa9d…/10453` |
| `/offer` `/pricing` `/air` `/app` | 200 |
| `/contacts` | 404 |
| `GET /api/atom/speak` | 200, `atom-site-speech-v2` |
| `GET /api/atom/ask` | 404 |
| `chat?action=catalog_summary` | 378 / working 0 / with_results 6 |
| `generate?action=voice_stt_info` | `atom-client-stt-v1` |
| `staff?action=voice_info` | `media-async-v2`, лимит 300 ₽ |
| `staff?action=owner_voice_info` | `atom-owner-speech-v2` |
| `staff?action=budget_info` | staff 1000 ₽, memory `atom-owner-memory-v2` |
| `billing?action=legal_info` | `payments_ready: false`, `requisites: null` |
| `billing?action=payment_gate_info` | `checkout_ready: false`, `refund_ready: false` |
| Polza public models | 375 |

## Голос, интеллект, финансы, устройства

| Проверка | Результат |
| --- | --- |
| Живое голосовое общение с микрофоном | Не выполнялось |
| Лабораторный Deep_Voice_Man | Ранее измерен; сегодня без ключа не повторялся |
| Коллективный интеллект / SUPER BRAIN | Автотесты прошли; живой контур 46.6 не закрыт; `working: 0` |
| Финансовые операции atoq.ru | Списания не вызывались; оплата выключена |
| Биллинг стенда | Идемпотентность, резерв, параллельная запись — автотесты прошли |
| Устройства | Windows inventory; телефон не управлялся |
| Совместимость с живым АТОМом | Живая сборка 8Б.4 не менялась; GitHub V12 ≠ Poehali 8Б.4 |

## Не проводилось

- 100 голосовых испытаний.
- Safari / iPhone / iPad / Samsung.
- Вход в кабинет и staff.
- Платная генерация на atoq.ru.
- Контрольный эксперимент ТЗ 41.

Итого автотестов пройдено: 117 из 117.
Продуктовые критерии ТЗ 45 этим числом не закрываются.
