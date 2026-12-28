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

export const DIRECTIONS: Direction[] = [
  {
    id: "life",
    name: "LIFE",
    path: "/reliseii/life",
    image: "/atom-ai/life/direction-life.avif",
    mobileImage: "/atom-ai/mobile/mobile-01.avif",
    capabilities: ["/atom-ai/life/capability-life-a.avif", "/atom-ai/life/capability-life-b.avif"],
    headline: "Соберите день и ближайшие дела в одном разговоре",
    description:
      "LIFE — направление для личных планов, списков и спокойного разбора задачи. На этой сборке можно открыть рабочий экран ATOM и задать вопрос текстом или голосом, если голосовой контур подключён.",
    seoTitle: "ATOM LIFE — личные планы и разговор с Атомом",
    seoDescription:
      "Направление ATOM LIFE: личные планы и вопросы в рабочем экране ATOM. Отдельный планировщик жизни в этой сборке не готов.",
    readiness: "partial",
    readinessNote:
      "Готово: разговор в /atom и локальная память в этом браузере. Не готово: отдельный планировщик LIFE, календарь и напоминания.",
    demos: [
      { src: "/atom-ai/showcase/demo-01.avif", caption: art },
      { src: "/atom-ai/showcase/demo-02.avif", caption: art },
    ],
    scenarios: [
      "Разобрать список дел на сегодня и выбрать три главных шага.",
      "Сформулировать спокойный план вечера без обещаний автоматических напоминаний.",
      "Вернуться к первому вопросу разговора: память в этом браузере это умеет.",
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
    headline: "Разберите задачу бизнеса до следующего конкретного шага",
    description:
      "BUSINESS помогает сформулировать бриф, письмо или список решений. Это разговорный контур, не готовая CRM и не отдельный кабинет компании.",
    seoTitle: "ATOM BUSINESS — брифы и рабочие формулировки",
    seoDescription:
      "Направление ATOM BUSINESS: брифы, письма и разбор задачи. Отдельный бизнес-кабинет в этой сборке не готов.",
    readiness: "partial",
    readinessNote:
      "Готово: текстовый разбор задачи в /atom. Не готово: отдельный бизнес-кабинет, счета и командная работа.",
    demos: [
      { src: "/atom-ai/business/business-01.avif", caption: art },
      { src: "/atom-ai/showcase/demo-03.avif", caption: art },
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
    headline: "Прикрепите фото и правьте его в рабочем экране ATOM",
    description:
      "IMAGE на этой сборке умеет локальные правки фото в /atom: поворот, кадр, свет, контраст. Генерация новых изображений по запросу здесь не подключена.",
    seoTitle: "ATOM IMAGE — правка фото в рабочем экране",
    seoDescription:
      "Направление ATOM IMAGE: прикрепить фото и править его локально. Генератор изображений в этой сборке не готов.",
    readiness: "partial",
    readinessNote:
      "Готово: прикрепить фото и локальные правки в /atom. Не готово: генерация изображений и студийный image pipeline.",
    demos: [
      { src: "/atom-ai/showcase/demo-08.avif", caption: art },
      { src: "/atom-ai/image/capability-image-a.avif", caption: art },
    ],
    scenarios: [
      "Прикрепить фото товара и повернуть или кадрировать его.",
      "Сделать светлее тёмный снимок перед разговором.",
      "Не выдавать иллюстрацию страницы за готовый результат генератора.",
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
    headline: "Видео как направление описано, генератор ещё не подключён",
    description:
      "VIDEO показывает замысел направления: сценарий, ритм, кадр. В этой сборке нет рабочего видеогенератора, таймлайна и экспорта ролика.",
    seoTitle: "ATOM VIDEO — направление без готового генератора",
    seoDescription:
      "Направление ATOM VIDEO. Генерация и монтаж видео в этой сборке не реализованы.",
    readiness: "not-ready",
    readinessNote: "Не готово: генерация видео, монтаж, экспорт ролика. Страница не запускает скрытый генератор.",
    demos: [
      { src: "/atom-ai/showcase/demo-09.avif", caption: art },
      { src: "/atom-ai/video/capability-video-a.avif", caption: art },
    ],
    scenarios: [
      "Набросать текстовый сценарий ролика в /atom.",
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
    headline: "Музыкальное направление пока без генератора треков",
    description:
      "MUSIC может помочь с текстом, структурой куплета или описанием настроения. Генерация музыки и сведение в этой сборке не реализованы.",
    seoTitle: "ATOM MUSIC — тексты без генератора треков",
    seoDescription:
      "Направление ATOM MUSIC. Генерация музыки в этой сборке не реализована.",
    readiness: "not-ready",
    readinessNote: "Не готово: генерация музыки, аранжировка, экспорт трека. Текстовый разбор идеи доступен в /atom.",
    demos: [
      { src: "/atom-ai/showcase/demo-10.avif", caption: art },
      { src: "/atom-ai/music/capability-music-b.avif", caption: art },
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
      "DEV помогает сформулировать задачу, прочитать фрагмент и предложить правку. В этой сборке нет отдельной среды запуска кода и репозитория агента.",
    seoTitle: "ATOM DEV — разбор кода в разговоре",
    seoDescription:
      "Направление ATOM DEV: разбор задачи и фрагмента кода. Отдельная среда запуска в этой сборке не готова.",
    readiness: "partial",
    readinessNote:
      "Готово: текстовый разбор в /atom. Не готово: запуск кода, репозиторий агента и автодеплой.",
    demos: [
      { src: "/atom-ai/showcase/demo-18.avif", caption: art },
      { src: "/atom-ai/dev/capability-dev-b.avif", caption: art },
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
    headline: "Агенты описаны как направление, каталог агентов ещё не готов",
    description:
      "AGENTS — будущий контур поручений и ролей. Сейчас есть один ATOM и один голосовой контроллер. Отдельный магазин агентов и автономные исполнители не запущены.",
    seoTitle: "ATOM AGENTS — направление без каталога агентов",
    seoDescription:
      "Направление ATOM AGENTS. Каталог агентов и автономные исполнители в этой сборке не реализованы.",
    readiness: "not-ready",
    readinessNote: "Не готово: каталог агентов, роли, автономный запуск задач. Второй ATOM на сайте не создаётся.",
    demos: [
      { src: "/atom-ai/showcase/demo-19.avif", caption: art },
      { src: "/atom-ai/agents/capability-agents-a.avif", caption: art },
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
    headline: "Соберите вопросы исследования и отметьте, чего ещё нет в источниках",
    description:
      "RESEARCH помогает структурировать вопрос, гипотезу и список проверки. Отдельный поисковый движок и база источников в этой сборке не подключены.",
    seoTitle: "ATOM RESEARCH — структура вопроса без отдельного поиска",
    seoDescription:
      "Направление ATOM RESEARCH: структура вопроса и гипотезы. Отдельный исследовательский поиск в этой сборке не готов.",
    readiness: "partial",
    readinessNote:
      "Готово: текстовый разбор вопроса в /atom. Не готово: отдельный поиск по источникам и отчёт с цитатами.",
    demos: [
      { src: "/atom-ai/showcase/demo-20.avif", caption: art },
      { src: "/atom-ai/research/capability-research-a.avif", caption: art },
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
    headline: "Черновики писем и документов без отдельного офисного пакета",
    description:
      "OFFICE помогает собрать текст письма, повестку или короткий документ. Редактор таблиц, почтовый ящик и совместная правка в этой сборке не реализованы.",
    seoTitle: "ATOM OFFICE — черновики без офисного пакета",
    seoDescription:
      "Направление ATOM OFFICE: черновики писем и повесток. Отдельный офисный пакет в этой сборке не готов.",
    readiness: "partial",
    readinessNote:
      "Готово: текстовые черновики в /atom. Не готово: таблицы, почта, совместное редактирование.",
    demos: [
      { src: "/atom-ai/showcase/demo-21.avif", caption: art },
      { src: "/atom-ai/office/capability-office-b.avif", caption: art },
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
    headline: "Разберите тему урока, без готовой платформы курсов",
    description:
      "ACADEMY помогает объяснить тему, собрать план занятия и вопросы для проверки. Каталог курсов, прогресс ученика и сертификаты в этой сборке не реализованы.",
    seoTitle: "ATOM ACADEMY — разбор темы без платформы курсов",
    seoDescription:
      "Направление ATOM ACADEMY: объяснение темы и план занятия. Платформа курсов в этой сборке не готова.",
    readiness: "partial",
    readinessNote:
      "Готово: объяснение темы в /atom. Не готово: курсы, прогресс ученика, сертификаты.",
    demos: [
      { src: "/atom-ai/showcase/demo-22.avif", caption: art },
      { src: "/atom-ai/academy/capability-academy-a.avif", caption: art },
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
    headline: "Фото и камера доступны только после явного согласия",
    description:
      "VISION на этой сборке связан с фото в /atom и камерой после согласия. Распознавание сцены как готовый коммерческий сервис и генерация по фото не подключены.",
    seoTitle: "ATOM VISION — фото и камера после согласия",
    seoDescription:
      "Направление ATOM VISION: фото в рабочем экране и камера после согласия. Генерация по фото в этой сборке не готова.",
    readiness: "partial",
    readinessNote:
      "Готово: прикрепить фото; камера только после согласия. Не готово: коммерческое распознавание и генерация по снимку.",
    demos: [
      { src: "/atom-ai/showcase/demo-23.avif", caption: art },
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
    headline: "Память держит хронологию разговора в этом браузере",
    description:
      "MEMORY 3.0 хранит ходы разговора локально, закрепляет первый вопрос и отвечает на «Что я спрашивал в начале?». Память между устройствами в этой сборке не реализована.",
    seoTitle: "ATOM MEMORY — локальная хронология разговора",
    seoDescription:
      "Направление ATOM MEMORY: локальная память разговора в этом браузере. Память между устройствами не готова.",
    readiness: "partial",
    readinessNote:
      "Готово: локальная память, первый вопрос, изоляция аккаунта, очистка. Не готово: память между устройствами и сервер ATOM memory.",
    demos: [
      { src: "/atom-ai/showcase/demo-24.avif", caption: art },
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
