export type Readiness = "ready" | "partial" | "not-ready";

export type DirectionId =
  | "life"
  | "business"
  | "image"
  | "video"
  | "music"
  | "dev"
  | "agents"
  | "research"
  | "office"
  | "academy"
  | "vision"
  | "memory";

export type Direction = {
  id: DirectionId;
  name: string;
  path: string;
  image: string;
  mobileImage: string;
  capabilities: [string, string];
  headline: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  readiness: Readiness;
  readinessNote: string;
  demos: { src: string; caption: string }[];
  scenarios: string[];
  prompts: string[];
};

const art = "Оригинальная иллюстрация ATOM. Это не результат живого генератора.";

/** Showcase files whose baked-in labels were checked against the 30 demo images. */
export const SHOWCASE_DEMO_DIRECTION: Record<string, DirectionId> = {
  "/atom-ai/showcase/demo-01.avif": "life",
  "/atom-ai/showcase/demo-02.avif": "life",
  "/atom-ai/showcase/demo-03.avif": "life",
  "/atom-ai/showcase/demo-04.avif": "business",
  "/atom-ai/showcase/demo-05.avif": "business",
  "/atom-ai/showcase/demo-06.avif": "business",
  "/atom-ai/showcase/demo-07.avif": "image",
  "/atom-ai/showcase/demo-08.avif": "image",
  "/atom-ai/showcase/demo-09.avif": "image",
  "/atom-ai/showcase/demo-10.avif": "video",
  "/atom-ai/showcase/demo-11.avif": "video",
  "/atom-ai/showcase/demo-12.avif": "video",
  "/atom-ai/showcase/demo-13.avif": "music",
  "/atom-ai/showcase/demo-14.avif": "music",
  "/atom-ai/showcase/demo-15.avif": "music",
  "/atom-ai/showcase/demo-16.avif": "dev",
  "/atom-ai/showcase/demo-17.avif": "dev",
  "/atom-ai/showcase/demo-18.avif": "dev",
  "/atom-ai/showcase/demo-19.avif": "agents",
  "/atom-ai/showcase/demo-20.avif": "agents",
  "/atom-ai/showcase/demo-21.avif": "agents",
  "/atom-ai/showcase/demo-22.avif": "research",
  "/atom-ai/showcase/demo-23.avif": "research",
  "/atom-ai/showcase/demo-24.avif": "research",
  "/atom-ai/showcase/demo-25.avif": "office",
  "/atom-ai/showcase/demo-26.avif": "office",
  "/atom-ai/showcase/demo-27.avif": "academy",
  "/atom-ai/showcase/demo-28.avif": "academy",
  "/atom-ai/showcase/demo-29.avif": "vision",
  "/atom-ai/showcase/demo-30.avif": "memory",
};

export const DIRECTIONS: Direction[] = [
  {
    id: "life",
    name: "LIFE",
    path: "/reliseii/life",
    image: "/atom-ai/life/direction-life.avif",
    mobileImage: "/atom-ai/mobile/mobile-01.avif",
    capabilities: ["/atom-ai/life/capability-life-a.avif", "/atom-ai/life/capability-life-b.avif"],
    headline: "Соберите день и ближайшие дела в одном спокойном разговоре",
    description:
      "LIFE помогает разложить личные планы, выбрать главные шаги и вернуться к началу беседы. Отдельный календарь и напоминания пока не подключены.",
    seoTitle: "ATOM LIFE — личные планы и ясный следующий шаг",
    seoDescription: "Направление ATOM LIFE: личные планы и разговор с ATOM. Отдельный планировщик жизни пока не готов.",
    readiness: "partial",
    readinessNote:
      "Готово: разговор в рабочем экране и локальная память в этом браузере. Не готово: отдельный планировщик LIFE, календарь и напоминания.",
    demos: [
      { src: "/atom-ai/showcase/demo-01.avif", caption: art },
      { src: "/atom-ai/showcase/demo-02.avif", caption: art },
    ],
    scenarios: [
      "Разобрать список дел на сегодня и выбрать три главных шага.",
      "Сформулировать спокойный план вечера.",
      "Вернуться к первому вопросу разговора.",
    ],
    prompts: [
      "Помоги собрать план на сегодня из пяти дел.",
      "Что я спрашивал в начале?",
      "Сделай короткий список покупок для спокойного вечера.",
    ],
  },
  {
    id: "business",
    name: "BUSINESS",
    path: "/reliseii/business",
    image: "/atom-ai/business/direction-business.avif",
    mobileImage: "/atom-ai/mobile/mobile-02.avif",
    capabilities: ["/atom-ai/business/capability-business-a.avif", "/atom-ai/business/capability-business-b.avif"],
    headline: "Доведите рабочую задачу до следующего конкретного шага",
    description:
      "BUSINESS помогает собрать бриф, сократить письмо и сравнить варианты решения. Отдельный кабинет компании, счета и командная работа пока не готовы.",
    seoTitle: "ATOM BUSINESS — брифы, письма и рабочие решения",
    seoDescription: "Направление ATOM BUSINESS: брифы, письма и разбор задачи. Отдельный бизнес-кабинет пока не готов.",
    readiness: "partial",
    readinessNote: "Готово: текстовый разбор задачи в рабочем экране. Не готово: отдельный бизнес-кабинет, счета и командная работа.",
    demos: [
      { src: "/atom-ai/business/business-01.avif", caption: art },
      { src: "/atom-ai/showcase/demo-04.avif", caption: art },
    ],
    scenarios: [
      "Собрать бриф для подрядчика.",
      "Сократить длинное письмо до решения и следующего шага.",
      "Сравнить два варианта запуска без выдуманных цифр рынка.",
    ],
    prompts: [
      "Собери бриф для лендинга студии.",
      "Сократи это письмо до пяти строк.",
      "Какие вопросы задать перед запуском услуги?",
    ],
  },
  {
    id: "image",
    name: "IMAGE",
    path: "/reliseii/image",
    image: "/atom-ai/image/direction-image.avif",
    mobileImage: "/atom-ai/mobile/mobile-03.avif",
    capabilities: ["/atom-ai/image/capability-image-a.avif", "/atom-ai/image/capability-image-b.avif"],
    headline: "Прикрепите фото и поправьте кадр, свет и контраст",
    description:
      "IMAGE открывает локальные правки фото в рабочем экране: поворот, кадр, свет и контраст. Генерация новых изображений по запросу пока не подключена.",
    seoTitle: "ATOM IMAGE — правка фото в рабочем экране",
    seoDescription: "Направление ATOM IMAGE: прикрепить фото и править его локально. Генератор изображений пока не готов.",
    readiness: "partial",
    readinessNote: "Готово: прикрепить фото и локальные правки. Не готово: генерация изображений и студийный конвейер обработки.",
    demos: [
      { src: "/atom-ai/showcase/demo-07.avif", caption: art },
      { src: "/atom-ai/showcase/demo-08.avif", caption: art },
    ],
    scenarios: [
      "Прикрепить фото товара и повернуть или кадрировать его.",
      "Сделать светлее тёмный снимок перед разговором.",
      "Не принимать иллюстрацию страницы за готовый результат генератора.",
    ],
    prompts: [
      "Открой редактор и помоги кадрировать фото.",
      "Сделай этот снимок светлее.",
      "Какие правки доступны без генерации нового изображения?",
    ],
  },
  {
    id: "video",
    name: "VIDEO",
    path: "/reliseii/video",
    image: "/atom-ai/video/direction-video.avif",
    mobileImage: "/atom-ai/mobile/mobile-04.avif",
    capabilities: ["/atom-ai/video/capability-video-a.avif", "/atom-ai/video/capability-video-b.avif"],
    headline: "Соберите сценарий ролика, пока сам генератор ещё не подключён",
    description:
      "VIDEO помогает описать замысел: сцены, ритм и кадр. Готового видеофайла, монтажа и экспорта ролика пока нет.",
    seoTitle: "ATOM VIDEO — сценарий без готового генератора",
    seoDescription: "Направление ATOM VIDEO. Генерация и монтаж видео пока не реализованы.",
    readiness: "not-ready",
    readinessNote: "Не готово: генерация видео, монтаж, экспорт ролика. Страница не запускает скрытый генератор.",
    demos: [
      { src: "/atom-ai/showcase/demo-10.avif", caption: art },
      { src: "/atom-ai/showcase/demo-11.avif", caption: art },
    ],
    scenarios: [
      "Набросать текстовый сценарий ролика.",
      "Разобрать структуру короткого видео без обещания готового файла.",
      "Остановиться, если нужен сам видеофайл: инструмента ещё нет.",
    ],
    prompts: [
      "Напиши сценарий ролика на 30 секунд.",
      "Разбей идею видео на три сцены.",
      "Какие ограничения у ATOM VIDEO сейчас?",
    ],
  },
  {
    id: "music",
    name: "MUSIC",
    path: "/reliseii/music",
    image: "/atom-ai/music/direction-music.avif",
    mobileImage: "/atom-ai/mobile/mobile-05.avif",
    capabilities: ["/atom-ai/music/capability-music-a.avif", "/atom-ai/music/capability-music-b.avif"],
    headline: "Соберите текст и настроение трека, пока генератор музыки не готов",
    description:
      "MUSIC помогает написать куплет, разложить форму песни и описать звучание словами. Генерация трека и сведение пока не реализованы.",
    seoTitle: "ATOM MUSIC — тексты без генератора треков",
    seoDescription: "Направление ATOM MUSIC. Генерация музыки пока не реализована.",
    readiness: "not-ready",
    readinessNote: "Не готово: генерация музыки, аранжировка, экспорт трека. Текстовый разбор идеи доступен в рабочем экране.",
    demos: [
      { src: "/atom-ai/showcase/demo-13.avif", caption: art },
      { src: "/atom-ai/showcase/demo-14.avif", caption: art },
    ],
    scenarios: [
      "Написать черновик текста песни.",
      "Описать настроение трека словами.",
      "Не обещать готовый аудиофайл.",
    ],
    prompts: [
      "Напиши куплет о ночном городе.",
      "Разложи идею трека на вступление, куплет и припев.",
      "Что ATOM MUSIC пока не умеет?",
    ],
  },
  {
    id: "dev",
    name: "DEV",
    path: "/reliseii/dev",
    image: "/atom-ai/dev/direction-dev.avif",
    mobileImage: "/atom-ai/mobile/mobile-06.avif",
    capabilities: ["/atom-ai/dev/capability-dev-a.avif", "/atom-ai/dev/capability-dev-b.avif"],
    headline: "Разберите код и следующий шаг разработки в разговоре",
    description:
      "DEV помогает сформулировать задачу, прочитать фрагмент и предложить правку. Отдельной среды запуска кода и репозитория агента пока нет.",
    seoTitle: "ATOM DEV — разбор кода в разговоре",
    seoDescription: "Направление ATOM DEV: разбор задачи и фрагмента кода. Отдельная среда запуска пока не готова.",
    readiness: "partial",
    readinessNote: "Готово: текстовый разбор в рабочем экране. Не готово: запуск кода, репозиторий агента и автодеплой.",
    demos: [
      { src: "/atom-ai/showcase/demo-16.avif", caption: art },
      { src: "/atom-ai/showcase/demo-17.avif", caption: art },
    ],
    scenarios: [
      "Объяснить ошибку по фрагменту кода.",
      "Составить план правки без обещания автоматического коммита.",
      "Проверить, что предлагаемый шаг можно сделать вручную.",
    ],
    prompts: [
      "Объясни этот фрагмент кода простыми словами.",
      "Какие тесты добавить к этой функции?",
      "Собери план рефакторинга без запуска деплоя.",
    ],
  },
  {
    id: "agents",
    name: "AGENTS",
    path: "/reliseii/agents",
    image: "/atom-ai/agents/direction-agents.avif",
    mobileImage: "/atom-ai/mobile/mobile-07.avif",
    capabilities: ["/atom-ai/agents/capability-agents-a.avif", "/atom-ai/agents/capability-agents-b.avif"],
    headline: "Опишите поручение для одного ATOM: каталог агентов ещё не открыт",
    description:
      "AGENTS — будущее направление поручений и ролей. Сейчас работает один ATOM и один голосовой контроллер. Магазин агентов и автономные исполнители не запущены.",
    seoTitle: "ATOM AGENTS — направление без каталога агентов",
    seoDescription: "Направление ATOM AGENTS. Каталог агентов и автономные исполнители пока не реализованы.",
    readiness: "not-ready",
    readinessNote: "Не готово: каталог агентов, роли, автономный запуск задач. Второй ATOM на сайте не создаётся.",
    demos: [
      { src: "/atom-ai/showcase/demo-19.avif", caption: art },
      { src: "/atom-ai/showcase/demo-20.avif", caption: art },
    ],
    scenarios: [
      "Описать поручение текстом для одного ATOM.",
      "Разделить задачу на шаги без обещания автозапуска.",
      "Не создавать второй голосовой контроллер.",
    ],
    prompts: [
      "Разбей эту задачу на шаги для одного помощника.",
      "Какие агенты пока не готовы?",
      "Составь чеклист проверки результата вручную.",
    ],
  },
  {
    id: "research",
    name: "RESEARCH",
    path: "/reliseii/research",
    image: "/atom-ai/research/direction-research.avif",
    mobileImage: "/atom-ai/mobile/mobile-08.avif",
    capabilities: ["/atom-ai/research/capability-research-a.avif", "/atom-ai/research/capability-research-b.avif"],
    headline: "Соберите вопрос исследования и отделите известное от проверки",
    description:
      "RESEARCH помогает сформулировать вопрос, гипотезу и список проверки. Отдельный поиск по источникам и отчёт с цитатами пока не подключены.",
    seoTitle: "ATOM RESEARCH — структура вопроса без отдельного поиска",
    seoDescription: "Направление ATOM RESEARCH: структура вопроса и гипотезы. Отдельный исследовательский поиск пока не готов.",
    readiness: "partial",
    readinessNote: "Готово: текстовый разбор вопроса. Не готово: отдельный поиск по источникам и отчёт с цитатами.",
    demos: [
      { src: "/atom-ai/showcase/demo-22.avif", caption: art },
      { src: "/atom-ai/showcase/demo-23.avif", caption: art },
    ],
    scenarios: [
      "Сформулировать исследовательский вопрос.",
      "Отделить известное от того, что нужно проверить.",
      "Не выдавать иллюстрацию за найденный источник.",
    ],
    prompts: [
      "Помоги сформулировать исследовательский вопрос.",
      "Какие факты нужно проверить отдельно?",
      "Собери план чтения по теме без выдуманных ссылок.",
    ],
  },
  {
    id: "office",
    name: "OFFICE",
    path: "/reliseii/office",
    image: "/atom-ai/office/direction-office.avif",
    mobileImage: "/atom-ai/mobile/mobile-01.avif",
    capabilities: ["/atom-ai/office/capability-office-a.avif", "/atom-ai/office/capability-office-b.avif"],
    headline: "Соберите письмо, повестку или короткий документ",
    description:
      "OFFICE помогает подготовить текст письма, план встречи или черновик документа. Таблицы, почтовый ящик и совместная правка пока не реализованы.",
    seoTitle: "ATOM OFFICE — черновики без офисного пакета",
    seoDescription: "Направление ATOM OFFICE: черновики писем и повесток. Отдельный офисный пакет пока не готов.",
    readiness: "partial",
    readinessNote: "Готово: текстовые черновики. Не готово: таблицы, почта, совместное редактирование.",
    demos: [
      { src: "/atom-ai/showcase/demo-25.avif", caption: art },
      { src: "/atom-ai/showcase/demo-26.avif", caption: art },
    ],
    scenarios: [
      "Собрать повестку встречи.",
      "Переписать письмо короче.",
      "Не обещать автоматическую отправку почты.",
    ],
    prompts: [
      "Собери повестку встречи на 20 минут.",
      "Сделай это письмо короче и вежливее.",
      "Какие офисные инструменты пока не готовы?",
    ],
  },
  {
    id: "academy",
    name: "ACADEMY",
    path: "/reliseii/academy",
    image: "/atom-ai/academy/direction-academy.avif",
    mobileImage: "/atom-ai/mobile/mobile-02.avif",
    capabilities: ["/atom-ai/academy/capability-academy-a.avif", "/atom-ai/academy/capability-academy-b.avif"],
    headline: "Разберите тему урока и соберите короткий план занятия",
    description:
      "ACADEMY помогает объяснить тему простыми словами, собрать план занятия и вопросы для проверки. Каталог курсов, прогресс ученика и сертификаты пока не реализованы.",
    seoTitle: "ATOM ACADEMY — разбор темы без платформы курсов",
    seoDescription: "Направление ATOM ACADEMY: объяснение темы и план занятия. Платформа курсов пока не готова.",
    readiness: "partial",
    readinessNote: "Готово: объяснение темы. Не готово: курсы, прогресс ученика, сертификаты.",
    demos: [
      { src: "/atom-ai/showcase/demo-27.avif", caption: art },
      { src: "/atom-ai/showcase/demo-28.avif", caption: art },
    ],
    scenarios: [
      "Объяснить тему простыми словами.",
      "Собрать план занятия на 15 минут.",
      "Не обещать выдачу сертификата.",
    ],
    prompts: [
      "Объясни тему так, будто я слышу её впервые.",
      "Собери план занятия на 15 минут.",
      "Какие учебные функции пока не готовы?",
    ],
  },
  {
    id: "vision",
    name: "VISION",
    path: "/reliseii/vision",
    image: "/atom-ai/vision/direction-vision.avif",
    mobileImage: "/atom-ai/mobile/mobile-03.avif",
    capabilities: ["/atom-ai/vision/capability-vision-a.avif", "/atom-ai/vision/capability-vision-b.avif"],
    headline: "Прикрепите фото, а камеру включайте только после согласия",
    description:
      "VISION работает с фото в рабочем экране и с камерой после явного согласия. Коммерческое распознавание сцены и генерация по снимку пока не подключены.",
    seoTitle: "ATOM VISION — фото и камера после согласия",
    seoDescription: "Направление ATOM VISION: фото в рабочем экране и камера после согласия. Генерация по фото пока не готова.",
    readiness: "partial",
    readinessNote: "Готово: прикрепить фото; камера только после согласия. Не готово: коммерческое распознавание и генерация по снимку.",
    demos: [
      { src: "/atom-ai/showcase/demo-29.avif", caption: art },
      { src: "/atom-ai/vision/capability-vision-a.avif", caption: art },
    ],
    scenarios: [
      "Прикрепить снимок и править его локально.",
      "Включить камеру только после согласия.",
      "Не выдавать иллюстрацию за распознанный результат.",
    ],
    prompts: [
      "Какие действия с фото доступны сейчас?",
      "Что происходит после согласия на камеру?",
      "Что ATOM VISION пока не умеет?",
    ],
  },
  {
    id: "memory",
    name: "MEMORY",
    path: "/reliseii/memory",
    image: "/atom-ai/memory/direction-memory.avif",
    mobileImage: "/atom-ai/mobile/mobile-04.avif",
    capabilities: ["/atom-ai/memory/capability-memory-a.avif", "/atom-ai/memory/capability-memory-b.avif"],
    headline: "Вернитесь к началу разговора в этом браузере",
    description:
      "MEMORY хранит ходы беседы локально, закрепляет первый вопрос и отвечает на «Что я спрашивал в начале?». Память между устройствами пока не реализована.",
    seoTitle: "ATOM MEMORY — локальная хронология разговора",
    seoDescription: "Направление ATOM MEMORY: локальная память разговора в этом браузере. Память между устройствами не готова.",
    readiness: "partial",
    readinessNote:
      "Готово: локальная память, первый вопрос, изоляция аккаунта, очистка. Не готово: память между устройствами и сервер ATOM memory.",
    demos: [
      { src: "/atom-ai/showcase/demo-30.avif", caption: art },
      { src: "/atom-ai/memory/capability-memory-b.avif", caption: art },
    ],
    scenarios: [
      "Спросить, что было сказано в начале разговора.",
      "Перезагрузить страницу и продолжить тот же локальный диалог.",
      "Очистить память текущего аккаунта.",
    ],
    prompts: [
      "Что я спрашивал в начале?",
      "Кратко повтори последние три хода.",
      "Что память ATOM пока не умеет?",
    ],
  },
];

export const DIRECTION_BY_ID = Object.fromEntries(DIRECTIONS.map((item) => [item.id, item])) as Record<
  DirectionId,
  Direction
>;

export function isDirectionId(value: string | undefined): value is DirectionId {
  return !!value && value in DIRECTION_BY_ID;
}

export const NOT_READY_CLAIMS = [
  "Генерация изображений",
  "Генерация видео",
  "Генерация музыки",
  "Каталог агентов",
  "Создание сайтов",
  "Отдельное мобильное приложение ATOM",
  "Установка отдельного пакета ATOM",
  "Реферальная программа",
  "Живые тарифы в этом репозитории",
  "Память между устройствами",
  "Серверные обработчики ATOM в GitHub-сборке без Poehali",
] as const;

export const RELISEII_NAV = [
  { to: "/reliseii", label: "Платформа" },
  { to: "/reliseii/app", label: "Рабочее пространство" },
  { to: "/atom", label: "ATOM" },
  { to: "/reliseii/gallery", label: "Галерея" },
  { to: "/reliseii/tariffs", label: "Тарифы" },
  { to: "/reliseii/cabinet", label: "Кабинет" },
  { to: "/reliseii/settings", label: "Настройки" },
  { to: "/reliseii/referral", label: "Рефералы" },
  { to: "/reliseii/owner", label: "Владелец" },
] as const;
