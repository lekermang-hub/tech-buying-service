import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageSEO from "@/components/seo/PageSEO";
import {
  AtomBadge,
  AtomButton,
  AtomCard,
  AtomHeading,
  AtomPage,
  AtomSlogan,
  AtomText,
} from "@/atom/design";
import { AtomOrb } from "@/atom/Orb";
import { atom } from "@/atom/runtime";
import { DIRECTIONS, NOT_READY_CLAIMS } from "@/atom/commercial/catalog";
import { setAtomHandoff } from "@/atom/commercial/handoff";
import "@/atom/commercial/commercial.css";

export default function Reliseii() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [installNote, setInstallNote] = useState("");
  const voiceReady = atom.snapshot().voice;

  const start = (prompt?: string) => {
    setAtomHandoff({ text: prompt ?? text, files });
    navigate("/atom");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    start();
  };

  const install = async () => {
    const promptEvent = (window as Window & { deferredAtomInstall?: { prompt: () => Promise<void> } }).deferredAtomInstall;
    if (promptEvent) {
      await promptEvent.prompt();
      return;
    }
    setInstallNote("Отдельный установочный пакет ATOM в этой сборке не готов. Можно открыть сайт в браузере.");
  };

  const gallery = useMemo(
    () => DIRECTIONS.flatMap((item) => item.capabilities.map((src) => ({ src, name: item.name }))),
    [],
  );

  return (
    <AtomPage className="atom-commercial">
      <PageSEO
        title="ATOM — Твой интеллект. Твои возможности. Твой АТОМ"
        description="Коммерческая страница ATOM: живая сфера, направления LIFE–MEMORY, честные ограничения сборки. Живые тарифы здесь не меняются."
        url="https://skypka24.com/reliseii"
        ogImage="https://skypka24.com/atom-ai/hero/hero-atom.avif"
      />
      <div className="atom-commercial__wrap">
        <nav className="atom-commercial__nav" aria-label="ATOM">
          <AtomBadge>ATOM</AtomBadge>
          <div className="atom-commercial__actions">
            <Link to="/atom">Рабочий экран</Link>
            <a href="#directions">Направления</a>
            <a href="#faq">FAQ</a>
          </div>
        </nav>

        <section className="atom-commercial__hero">
          <AtomOrb size="brand" />
          <div className="atom-commercial__hero-copy">
            <AtomBadge>ATOM</AtomBadge>
            <AtomSlogan variant="primary" />
            <AtomSlogan variant="secondary" />
            <form className="atom-commercial__composer" onSubmit={onSubmit}>
              <label>
                <AtomText>Запрос</AtomText>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={3}
                  placeholder="Напишите задачу для ATOM"
                />
              </label>
              <div className="atom-commercial__actions">
                <AtomButton tone="voice" onClick={() => atom.toggle()} disabled={!voiceReady}>
                  Микрофон
                </AtomButton>
                <label className="atom-btn atom-btn--ghost">
                  Прикрепить фото
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(event) => setFiles(Array.from(event.target.files ?? []).slice(0, 4))}
                  />
                </label>
                <AtomButton type="submit">Начать бесплатно</AtomButton>
                <AtomButton tone="ghost" onClick={() => void install()}>
                  Установить ATOM
                </AtomButton>
              </div>
              {!voiceReady && (
                <p className="atom-commercial__note">
                  Голосовой контур в этой локальной сборке не подключён. Микрофон не имитирует готовый ответ.
                </p>
              )}
              {files.length > 0 && <p className="atom-commercial__muted">Выбрано фото: {files.length}</p>}
              {installNote && <p className="atom-commercial__note">{installNote}</p>}
            </form>
          </div>
        </section>

        <section className="atom-commercial__section" id="intro">
          <AtomHeading as="h2" size="lg">
            Введение
          </AtomHeading>
          <AtomText>
            ATOM — один интеллект и один голосовой контроллер. Магазин Скупка24 сохраняет свою витрину. Эта страница
            представляет направления и честно отмечает, что ещё не готово.
          </AtomText>
          <img className="atom-commercial__direction-image" src="/atom-ai/hero/hero-atom.avif" alt="ATOM" />
        </section>

        <section className="atom-commercial__section" id="directions">
          <AtomHeading as="h2" size="lg">
            Направления
          </AtomHeading>
          <div className="atom-commercial__grid">
            {DIRECTIONS.map((item) => (
              <AtomCard key={item.id}>
                <img className="atom-commercial__direction-image" src={item.image} alt={item.name} />
                <AtomBadge>{item.name}</AtomBadge>
                <AtomHeading as="h3" size="lg">
                  {item.headline}
                </AtomHeading>
                <AtomText>{item.description}</AtomText>
                <p className="atom-commercial__note">{item.readinessNote}</p>
                <Link className="atom-btn atom-btn--primary" to={item.path}>
                  Открыть {item.name}
                </Link>
              </AtomCard>
            ))}
          </div>
        </section>

        <section className="atom-commercial__section" id="gallery">
          <AtomHeading as="h2" size="lg">
            Галерея возможностей
          </AtomHeading>
          <AtomText>Иллюстрации направлений. Это оригинальная графика ATOM, не скриншоты чужого продукта.</AtomText>
          <div className="atom-commercial__gallery">
            {gallery.map((item) => (
              <img key={item.src} src={item.src} alt={item.name} />
            ))}
          </div>
        </section>

        <section className="atom-commercial__section" id="examples">
          <AtomHeading as="h2" size="lg">
            Примеры генерации
          </AtomHeading>
          <p className="atom-commercial__note">
            Рабочий генератор изображений, видео и музыки в этой сборке не готов. Ниже — оригинальные иллюстрации, не
            выданные за результат генерации.
          </p>
          <div className="atom-commercial__gallery">
            {["/atom-ai/showcase/demo-01.avif", "/atom-ai/showcase/demo-08.avif", "/atom-ai/showcase/demo-18.avif", "/atom-ai/showcase/demo-27.avif"].map(
              (src) => (
                <img key={src} src={src} alt="Иллюстрация ATOM" />
              ),
            )}
          </div>
        </section>

        <section className="atom-commercial__section" id="voice">
          <AtomHeading as="h2" size="lg">
            Голос
          </AtomHeading>
          <AtomText>
            Голос остаётся Deep_Voice_Man. Клиент по-прежнему отправляет только текст реплики. Живой Poehali этой веткой не
            заменяется.
          </AtomText>
        </section>

        <section className="atom-commercial__section" id="memory">
          <AtomHeading as="h2" size="lg">
            Память
          </AtomHeading>
          <AtomText>
            Memory 3.0 хранит разговор в этом браузере и отвечает на вопрос о первой реплике. Память между устройствами не
            готова.
          </AtomText>
        </section>

        <section className="atom-commercial__section" id="business">
          <AtomHeading as="h2" size="lg">
            Бизнес
          </AtomHeading>
          <img className="atom-commercial__direction-image" src="/atom-ai/business/business-04.avif" alt="BUSINESS" />
          <AtomText>Направление BUSINESS открывает разбор брифа. Отдельный кабинет компании не готов.</AtomText>
          <Link className="atom-btn atom-btn--ghost" to="/reliseii/business">
            Страница BUSINESS
          </Link>
        </section>

        <section className="atom-commercial__section" id="sites">
          <AtomHeading as="h2" size="lg">
            Создание сайтов
          </AtomHeading>
          <p className="atom-commercial__note">Не готово: конструктор и публикация сайтов в этой сборке отсутствуют.</p>
        </section>

        <section className="atom-commercial__section" id="mobile">
          <AtomHeading as="h2" size="lg">
            Мобильное приложение
          </AtomHeading>
          <img className="atom-commercial__mobile-image" src="/atom-ai/mobile/mobile-01.avif" alt="Мобильный макет ATOM" />
          <p className="atom-commercial__note">
            Не готово: отдельное приложение ATOM. Маршрута `/reliseii/app` в этой GitHub-сборке нет.
          </p>
        </section>

        <section className="atom-commercial__section" id="tariffs">
          <AtomHeading as="h2" size="lg">
            Тарифы
          </AtomHeading>
          <AtomText>
            В коде этой сборки нет таблицы действующих тарифов ATOM. Страница не меняет живые тарифы. Цифры брифа не
            показаны как текущие цены, потому что их нельзя прочитать из кода продукта.
          </AtomText>
        </section>

        <section className="atom-commercial__section" id="referral">
          <AtomHeading as="h2" size="lg">
            Реферальная программа
          </AtomHeading>
          <p className="atom-commercial__note">Не готово: реферальная программа в этой сборке не реализована.</p>
        </section>

        <section className="atom-commercial__section" id="faq">
          <AtomHeading as="h2" size="lg">
            FAQ
          </AtomHeading>
          <AtomCard>
            <AtomHeading as="h3" size="lg">
              Можно ли уже генерировать видео?
            </AtomHeading>
            <AtomText>Нет. Направление VIDEO описано, генератор не подключён.</AtomText>
          </AtomCard>
          <AtomCard>
            <AtomHeading as="h3" size="lg">
              Где открыть рабочий ATOM?
            </AtomHeading>
            <AtomText>На экране /atom: текст, фото и голос, если контур подключён.</AtomText>
          </AtomCard>
          <AtomCard>
            <AtomHeading as="h3" size="lg">
              Меняются ли тарифы магазина?
            </AtomHeading>
            <AtomText>Нет. Эта страница не трогает живые тарифы и витрину Скупка24.</AtomText>
          </AtomCard>
        </section>

        <section className="atom-commercial__section" id="legal">
          <AtomHeading as="h2" size="lg">
            Правовые ссылки
          </AtomHeading>
          <AtomText>
            Отдельные страницы политики конфиденциальности и оферты ATOM в этой сборке не опубликованы. Реквизиты магазина
            доступны на существующей странице.
          </AtomText>
          <Link to="/requisites">Реквизиты</Link>
        </section>

        <section className="atom-commercial__section" id="contacts">
          <AtomHeading as="h2" size="lg">
            Контакты
          </AtomHeading>
          <AtomText>Скупка24, Калуга, ул. Кирова, 11 и ул. Кирова, 7/47.</AtomText>
          <a href="tel:+79929990333">+7 (992) 999-03-33</a>
        </section>

        <section className="atom-commercial__section" id="limits">
          <AtomHeading as="h2" size="lg">
            Что ещё не готово
          </AtomHeading>
          <ul>
            {NOT_READY_CLAIMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </AtomPage>
  );
}
