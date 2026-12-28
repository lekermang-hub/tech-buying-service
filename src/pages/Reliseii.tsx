import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageSEO from "@/components/seo/PageSEO";
import { AtomBadge, AtomButton, AtomCard, AtomHeading, AtomSlogan, AtomText } from "@/atom/design";
import { AtomOrb } from "@/atom/Orb";
import { atom } from "@/atom/runtime";
import { DIRECTIONS, NOT_READY_CLAIMS } from "@/atom/commercial/catalog";
import { setAtomHandoff } from "@/atom/commercial/handoff";
import { AtomCommercialShell } from "@/atom/commercial/AtomCommercialShell";

export default function Reliseii() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [installNote, setInstallNote] = useState("");
  const voiceReady = atom.snapshot().voice;

  const start = (prompt?: string) => {
    setAtomHandoff({ text: prompt ?? text, files });
    navigate("/reliseii/app");
  };

  const install = async () => {
    const promptEvent = (window as Window & { deferredAtomInstall?: { prompt: () => Promise<void> } }).deferredAtomInstall;
    if (promptEvent) {
      await promptEvent.prompt();
      return;
    }
    setInstallNote("Отдельный установочный пакет ATOM пока не готов. Откройте рабочее пространство в браузере.");
  };

  const gallery = useMemo(
    () => DIRECTIONS.flatMap((item) => item.capabilities.map((src) => ({ src, name: item.name }))),
    [],
  );

  return (
    <AtomCommercialShell title="ATOM — Твой интеллект. Твои возможности. Твой АТОМ">
      <PageSEO
        title="ATOM — Твой интеллект. Твои возможности. Твой АТОМ"
        description="ATOM помогает вести разговор, удерживать память и переходить к делу. Двенадцать направлений. Неготовые инструменты отмечены честно."
        url="https://skypka24.com/reliseii"
        ogImage="https://skypka24.com/atom-ai/brain/atom-core.png"
      />

      <section className="atom-commercial__hero">
        <AtomOrb size="brand" />
        <div className="atom-commercial__hero-copy">
          <AtomBadge>Цифровой интеллект</AtomBadge>
          <AtomSlogan variant="primary" />
          <AtomSlogan variant="secondary" />
          <AtomText>
            Напишите задачу, задайте вопрос голосом или приложите фото. ATOM продолжит разговор в рабочем пространстве и
            сохранит нить беседы в этом браузере.
          </AtomText>
          <form
            className="atom-commercial__composer"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              start();
            }}
          >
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
              <p className="atom-commercial__note">Голос сейчас недоступен. Можно начать с текстового запроса.</p>
            )}
            {files.length > 0 && <p className="atom-commercial__muted">Выбрано фото: {files.length}</p>}
            {installNote && <p className="atom-commercial__note">{installNote}</p>}
          </form>
        </div>
      </section>

      <section className="atom-commercial__section atom-commercial__intro" id="intro">
        <div>
          <AtomHeading as="h2" size="lg">
            Один интеллект для разговора и дела
          </AtomHeading>
            <AtomText>
            ATOM помогает сформулировать мысль, удержать контекст и выбрать следующий шаг. Разговор можно начать сразу и
            продолжить в рабочем пространстве.
          </AtomText>
          <div className="atom-commercial__actions">
            <Link className="atom-btn atom-btn--primary" to="/reliseii/app">
              Открыть рабочее пространство
            </Link>
            <Link className="atom-btn atom-btn--ghost" to="/reliseii/gallery">
              Смотреть галерею
            </Link>
          </div>
        </div>
        <img className="atom-commercial__brain-still" src="/atom-ai/brain/atom-core.png" alt="Цифровой мозг ATOM" />
      </section>

      <section className="atom-commercial__section" id="directions">
        <AtomHeading as="h2" size="lg">
          Двенадцать направлений
        </AtomHeading>
        <AtomText>У каждого направления своя страница, понятная польза и честная отметка готовности.</AtomText>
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
        <AtomText>Оригинальная графика направлений. Это иллюстрации, а не кадры чужого продукта.</AtomText>
        <div className="atom-commercial__gallery">
          {gallery.map((item) => (
            <img key={item.src} src={item.src} alt={item.name} />
          ))}
        </div>
        <Link className="atom-btn atom-btn--ghost" to="/reliseii/gallery">
          Открыть полную галерею
        </Link>
      </section>

      <section className="atom-commercial__section" id="voice">
        <AtomHeading as="h2" size="lg">
          Голос
        </AtomHeading>
        <AtomText>ATOM отвечает тем же голосом, что и в рабочем экране. Отдельный голосовой движок здесь не создаётся.</AtomText>
      </section>

      <section className="atom-commercial__section" id="memory">
        <AtomHeading as="h2" size="lg">
          Память
        </AtomHeading>
        <AtomText>
          Разговор сохраняется в этом браузере. Можно спросить, с чего началась беседа. Память между устройствами пока не
          готова.
        </AtomText>
      </section>

      <section className="atom-commercial__section" id="business">
        <AtomHeading as="h2" size="lg">
          Для работы
        </AtomHeading>
        <img className="atom-commercial__direction-image" src="/atom-ai/business/business-04.avif" alt="BUSINESS" />
        <AtomText>В BUSINESS можно разобрать бриф, письмо и следующий шаг. Отдельный кабинет компании не готов.</AtomText>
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

      <section className="atom-commercial__section" id="tariffs">
        <AtomHeading as="h2" size="lg">
          Тарифы
        </AtomHeading>
        <AtomText>
          Страница не меняет живые тарифы. Действующий прайс ATOM в этом репозитории не опубликован, поэтому цифры не
          показаны как текущие цены.
        </AtomText>
        <Link className="atom-btn atom-btn--ghost" to="/reliseii/tariffs">
          Открыть раздел тарифов
        </Link>
      </section>

      <section className="atom-commercial__section" id="referral">
        <AtomHeading as="h2" size="lg">
          Реферальная программа
        </AtomHeading>
        <p className="atom-commercial__note">Не готово: реферальная программа в этой сборке не реализована.</p>
        <Link className="atom-btn atom-btn--ghost" to="/reliseii/referral">
          Открыть реферальный раздел
        </Link>
      </section>

      <section className="atom-commercial__section" id="faq">
        <AtomHeading as="h2" size="lg">
          Частые вопросы
        </AtomHeading>
        <div className="atom-commercial__grid">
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
            <AtomText>В рабочем пространстве /reliseii/app и на экране /atom.</AtomText>
          </AtomCard>
          <AtomCard>
            <AtomHeading as="h3" size="lg">
              Меняются ли тарифы магазина?
            </AtomHeading>
            <AtomText>Нет. Витрина Скупка24 и живые тарифы остаются прежними.</AtomText>
          </AtomCard>
        </div>
      </section>

      <section className="atom-commercial__section" id="legal">
        <AtomHeading as="h2" size="lg">
          Правовые ссылки
        </AtomHeading>
        <AtomText>Политика конфиденциальности и оферта ATOM здесь не опубликованы. Реквизиты магазина открываются отдельно.</AtomText>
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
        <ul className="atom-commercial__limits">
          {NOT_READY_CLAIMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </AtomCommercialShell>
  );
}
