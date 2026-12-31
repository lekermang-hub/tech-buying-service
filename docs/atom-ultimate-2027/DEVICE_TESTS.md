# Испытания устройств

Дата: 31.12.2026, 21:11 MSK.
Команда: `node platform/atom-core/scripts/probe-devices.mjs`.
Симуляция успехом не считалась.

## Результат пробы

| Устройство | Факт |
| --- | --- |
| Windows | `present: true`, имя `DESKTOP-7IGPEGS` |
| Разрешённые действия Windows | `status`, `save_results`, `open_results`, `open_folder`, `launch_app` |
| Android | `adb` не установлен, `connected: false` |
| iPhone | не подключён, `connected: false` |
| Скрытый доступ | `false` |
| Remote shell | `false` |
| Команда без согласия | `consent_required` |
| `shell` даже с `СОГЛАСЕН` | `command_blocked` |
| Телефон открыт | `false` |

Публичные пути живого сайта `/devices`, `/api/devices`, `/api/atom/devices` ранее отвечали 404.

## Что реально управляется

На этом ПК лабораторный мост видит Windows и умеет отказать в опасной команде.
Открытие результатов на телефоне не выполнялось.
Боевые компаньоны Android и iPhone не существуют.
Текущий `src-tauri` — кабинет Скупка24, не приложение АТОМа.

## Что требуется дальше

1. Отдельное Windows-приложение АТОМа без TITAN, работающее через облачный API.
2. Android-компаньон с явными разрешениями владельца.
3. iPhone: Shortcuts, App Intents, Deep Links, Share Sheet — без обещаний запрещённых iOS функций.
4. Реальное сопряжение, отзыв и история действий на atoq.ru.
5. Повтор пробы с подключённым Samsung и iPhone.

Отключённое устройство не считается успешно выполнившим команду.
