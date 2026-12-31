# -*- coding: utf-8 -*-
"""Build the owner PDF and voice/cost charts for ATOM ULTIMATE 2027."""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Image, ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

FONT_CANDIDATES = [
    Path(r"C:\Windows\Fonts\arial.ttf"),
    Path(r"C:\Windows\Fonts\segoeui.ttf"),
    Path(r"C:\Windows\Fonts\times.ttf"),
]
FONT_BOLD_CANDIDATES = [
    Path(r"C:\Windows\Fonts\arialbd.ttf"),
    Path(r"C:\Windows\Fonts\segoeuib.ttf"),
    Path(r"C:\Windows\Fonts\timesbd.ttf"),
]


def first_existing(paths):
    for path in paths:
        if path.exists():
            return path
    raise FileNotFoundError("No Cyrillic TTF font found")


def build_charts():
    plt.rcParams["font.family"] = "Arial"
    fig, ax = plt.subplots(figsize=(8.2, 4.2))
    labels = ["Цель ТЗ", "STT стенд", "Первый токен чата", "Первый кадр TTS", "Полная петля"]
    values = [1500, 1359, 1026, 3442, 6254]
    colors = ["#2f9e44", "#4c6ef5", "#4c6ef5", "#e67700", "#c92a2a"]
    ax.bar(labels, values, color=colors)
    ax.axhline(1500, color="#2f9e44", linestyle="--", linewidth=1)
    ax.set_ylabel("миллисекунды")
    ax.set_title("Голос Deep_Voice_Man: лабораторные замеры, не живой микрофон")
    ax.tick_params(axis="x", labelrotation=15)
    fig.tight_layout()
    voice_path = ASSETS / "voice-latency.png"
    fig.savefig(voice_path, dpi=140)
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(8.2, 4.2))
    labels = ["GitHub ATOM", "ATLAS", "atom-core", "stream-player"]
    values = [69, 31, 16, 1]
    ax.bar(labels, values, color="#364fc7")
    ax.set_ylabel("пройдено тестов")
    ax.set_title("Автотесты 31.12.2026: 117/117")
    for index, value in enumerate(values):
        ax.text(index, value + 0.6, str(value), ha="center")
    fig.tight_layout()
    tests_path = ASSETS / "test-counts.png"
    fig.savefig(tests_path, dpi=140)
    plt.close(fig)
    return voice_path, tests_path


def build_pdf(links):
    font = first_existing(FONT_CANDIDATES)
    bold = first_existing(FONT_BOLD_CANDIDATES)
    pdfmetrics.registerFont(TTFont("AtomSans", str(font)))
    pdfmetrics.registerFont(TTFont("AtomSans-Bold", str(bold)))

    styles = getSampleStyleSheet()
    title = ParagraphStyle("TitleRu", parent=styles["Title"], fontName="AtomSans-Bold", fontSize=16, leading=20)
    heading = ParagraphStyle("HeadRu", parent=styles["Heading2"], fontName="AtomSans-Bold", fontSize=12, leading=16, spaceBefore=8)
    body = ParagraphStyle("BodyRu", parent=styles["BodyText"], fontName="AtomSans", fontSize=9.5, leading=13)
    small = ParagraphStyle("SmallRu", parent=body, fontSize=8.5, leading=11)

    voice_chart, tests_chart = build_charts()
    story = [
        Paragraph("ATOM AI ULTIMATE 2027 — отчёт владельцу", title),
        Paragraph("31.12.2026. Живой продукт: https://atoq.ru. Публикация этим отчётом не выполнялась.", body),
        Spacer(1, 4 * mm),
        Paragraph("Ссылки", heading),
        Paragraph(f"Репозиторий: {links['repo']}", body),
        Paragraph(f"Ветка: {links['branch']}", body),
        Paragraph(f"Базовый коммит V12: {links['base']}", body),
        Paragraph(f"Коммит релиза: {links['commit']}", body),
        Paragraph(f"Pull Request: {links['pr']}", body),
        Paragraph("1. Что было до начала разработки", heading),
        Paragraph(
            "АТОМ уже работал на atoq.ru, сборка 10a5fa9ddc68bc624572966d30ae5754b62f8896/10453, версия 8Б.4. "
            "Были сфера, кабинет, студии, каталог 378 моделей и голос Deep_Voice_Man. "
            "GitHub хранил клиент V12, но это не сервер Poehali. Лаборатории atom-core и ATLAS не были боевым сайтом. "
            "Каталог показывал working: 0. Оплата была выключена. Цель голоса 1,5 с не была доказана.",
            body,
        ),
        Paragraph("2. Что разработано", heading),
        Paragraph(
            "Создана отдельная ветка feature/atom-ultimate-2027 от базы V12 8bd84e5. "
            "Подготовлены SUPER BRAIN, атомарный журнал, идемпотентный биллинг стенда, сохранение задач студии, "
            "пакет потокового MP3 для Юры и полный комплект документации. MARKET PRO не смешивался с этой веткой.",
            body,
        ),
        Paragraph("3. Что исправлено", heading),
        Paragraph(
            "На стенде исправлены гонки журнала, повторное списание по ключу идемпотентности, потеря задач после перезапуска, "
            "вставка HTML в лабораторный UI, запрограммированный ответ при сбое модели и Windows-путь теста ассетов. "
            "whisper tiny убран из обычного замера. Локальный fallback студии помечен как не генерация модели.",
            body,
        ),
        Paragraph("4. Какие новые возможности получил АТОМ", heading),
        Paragraph(
            "Живой atoq.ru новых опубликованных возможностей этим релизом не получил: публикация остаётся за Юрой. "
            "В GitHub и пакете интеграции появились честный маршрутизатор моделей, эталон кассы стенда, "
            "сохранение студийных задач и инструкция переноса без повторной разработки.",
            body,
        ),
        Paragraph("5. Какие интеллекты реально подключены", heading),
        Paragraph(
            "На живом сайте доступен каталог 378 моделей как AVAILABLE. Контрольный запуск не подтверждён: working: 0, with_results: 6. "
            "Ранее на стенде реально вызывались DeepSeek Flash, Whisper Large V3 Turbo, MiniMax Deep_Voice_Man и FLUX. "
            "В текущей сверке ключа Polza не было, новые платные вызовы не делались.",
            body,
        ),
        Paragraph("6. Какие модели работают совместно", heading),
        Paragraph(
            "На стенде вместе работали STT Whisper Large V3 Turbo, чат DeepSeek и TTS MiniMax. Полная петля заняла 6254 мс. "
            "FLUX вызывался отдельно. Остальной каталог совместно на живом Project Flow не подтверждался.",
            body,
        ),
        Paragraph("7. Насколько ускорился голос", heading),
        Paragraph(
            "Живой голос atoq.ru не ускорялся: сервер Poehali не публиковался. "
            "Лабораторная петля 6254 мс цель 1500 мс не проходит. Узкое место — первый кадр MiniMax около 2,9–3,4 с. "
            "Windows Irina 422 мс скоростью фирменного голоса не считается.",
            body,
        ),
        Image(str(voice_chart), width=170 * mm, height=87 * mm),
        Paragraph("8. Какие открытые разработки использованы", heading),
        Paragraph(
            "В репозитории используется модель мозга BodyParts3D по CC BY 4.0 и Three.js. "
            "LiveKit, Pipecat, whisper.cpp, Silero, Kokoro, ComfyUI и другие проекты исследованы, в боевой АТОМ не встраивались. "
            "Подробности — LICENSES.md.",
            body,
        ),
        Paragraph("9. Какие устройства реально управляются", heading),
        Paragraph(
            "На стендовом Windows мост видит компьютер и отклоняет команды без СОГЛАСЕН и remote shell. "
            "Android недоступен: adb не установлен. iPhone не подключён. Телефон не открывался. "
            "Боевых компаньонов нет.",
            body,
        ),
        Paragraph("10. Какие генерации проверены", heading),
        Paragraph(
            "Живые студии на atoq.ru существуют, но контрольный эксперимент не запускался. "
            "Главная прямо называет примеры иллюстрациями. Ранее стенд успешно вызвал FLUX за 22788 мс. "
            "Локальные карточка, ролик и HTML стенда генерацией модели не считаются.",
            body,
        ),
        Image(str(ASSETS / "atoq-home.png"), width=170 * mm, height=95 * mm),
        Paragraph("Живая главная atoq.ru 31.12.2026: сфера, задача, вход в кабинет.", small),
        Image(str(ASSETS / "atoq-pricing.png"), width=170 * mm, height=95 * mm),
        Paragraph("Живые тарифы. Онлайн-оплата на странице названа неподключённой.", small),
        Paragraph("11. Сколько тестов пройдено", heading),
        Paragraph(
            "Автотесты: GitHub ATOM 69/69, ATLAS 31/31, atom-core 16/16, stream-player 1/1. Итого 117/117. "
            "Сборка npm run build прошла. Живые публичные API проверены без списаний. "
            "Это не закрывает микрофон, 100 голосовых испытаний и контрольный эксперимент.",
            body,
        ),
        Image(str(tests_chart), width=170 * mm, height=87 * mm),
        Paragraph("12. Сколько средств потрачено", heading),
        Paragraph(
            "Текущая сверка: 0 ₽, ключа Polza не было. Ранее стенд оставил следы около 1,33 ₽, "
            "из них 1,2 ₽ image-probe не попали в spend-журнал. Лимиты 300/1000 ₽ не менялись. "
            "Боевая касса пользователей не списывалась.",
            body,
        ),
        Paragraph("13. Какие ограничения остались", heading),
        Paragraph(
            "Нет исходников Poehali в этой среде. Нет живого микрофонного замера. working: 0. "
            "Оплата и реквизиты не готовы. Телефоны не управляются. /contacts отвечает 404. "
            "Публичный каталог Polza вернул 375 моделей при 378 на atoq.ru.",
            body,
        ),
        Paragraph("14. Какие функции готовы к публикации", heading),
        Paragraph(
            "К публикации через Юру готовы только после сверки с живыми исходниками: ускорение текущего голоса без смены Deep_Voice_Man, "
            "память первого вопроса, barge-in, смета и идемпотентность, честный статус каталога. "
            "Сам лабораторный стенд к публикации не готов и на atoq.ru не выкладывается.",
            body,
        ),
        Paragraph("15. Какие функции требуют дальнейшей работы", heading),
        Paragraph(
            "Голос быстрее 1,5 с, живой микрофон на целевых устройствах, контрольный запуск моделей, "
            "оплата и реквизиты, компаньоны Windows/Android/iPhone, контрольный эксперимент, "
            "публикация через Poehali и проверка отката.",
            body,
        ),
        Paragraph("Готовые к передаче Юре материалы: ZIP ATOM-ULTIMATE-2027 и POEHALI_MASTER_PROMPT.txt.", body),
        Paragraph("Один АТОМ. Один интеллект. Единая разработка.", body),
    ]

    out = ROOT / "ATOM-ULTIMATE-2027-OWNER-REPORT.pdf"
    doc = SimpleDocTemplate(
        str(out),
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title="ATOM AI ULTIMATE 2027 — отчёт владельцу",
    )
    doc.build(story)
    return out


if __name__ == "__main__":
    import json
    import sys

    links = {
        "repo": "https://github.com/lekermang-hub/tech-buying-service",
        "branch": "https://github.com/lekermang-hub/tech-buying-service/tree/feature/atom-ultimate-2027",
        "base": "8bd84e5",
        "commit": "будет записан после коммита",
        "pr": "будет записан после открытия Pull Request",
    }
    if len(sys.argv) > 1:
        links.update(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    pdf = build_pdf(links)
    print(pdf)
