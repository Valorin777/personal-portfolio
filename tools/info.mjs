export const practices = [
  [
    'Интерфейсы',
    'Для магазина одежды Faith over Fear я собрал каталог, корзину и личный кабинет. Бренд мог сам менять коллекции и управлять заказами через CMS.',
    'Next.js · React · TypeScript · Payload CMS',
    'faithoverfear',
    'Faith over Fear',
    'На заказ',
  ],
  [
    'Приложения',
    'В «Окошке» я связал календарь мастера с онлайн-записью. Клиент выбирает услугу и видит свободные часы. У мастера новая запись сразу появляется в расписании.',
    'React Native · Expo · FastAPI',
    'okoshko',
    'Окошко',
    'Свой продукт',
  ],
  [
    'Автоматизация',
    'Вместе с Владиком (@SAMSAIU) разрабатываю «Лекторий». После пары можно загрузить аудиозапись в Telegram и получить конспект с формулами и разбивкой по темам.',
    'Python · Whisper · Gemini · SQLite',
    'lektoriy',
    'Лекторий',
    'Вдвоём',
  ],
  [
    'Графика',
    'В фильме LAST WIND зритель управляет камерой с помощью прокрутки. Чтобы сцена оставалась живой, даже когда камера стоит, я добавил движение травы и ткани.',
    'Three.js · GLSL · GSAP',
    'last-wind',
    'LAST WIND',
    'Эксперимент',
  ],
];
const number = (i) => String(i + 1).padStart(2, '0');

export function creditsContent(external) {
  const ref = (url, name) => `<a href="${url}" ${external}>${name}</a>`;
  const sources = [
    [
      'Бенгальский тигр',
      `
      <p>За основу я взял модель ${ref('https://grab3d.com/models/animals/tiger/', 'Bengal Tiger')} от Grab3D, опубликованную на условиях ${ref('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0 1.0')}. Я переработал модель, сделал риг и анимацию прыжка. Для чёрной шерсти с огненными полосами написал свой шейдер.</p>
      <p>Фон с вулканической кальдерой я создал с помощью ImageGen. Тигра, землю, пламя и искры браузер рисует в реальном времени с помощью <a href="assets/three-license.txt">Three.js</a> и шейдеров на GLSL.</p>`,
    ],
    [
      'Оформление',
      `
      <p>В галерее есть снимки проектов, иллюстрации интерфейсов и видео. В «Монтажной» можно разобрать Porsche по кадрам, поднять ветер в LAST WIND и выбрать время в «Окошке». Это демонстрация, запись к специалисту не создаётся.</p>
      <p>Шрифты <a href="assets/Onest-OFL.txt">Onest</a>, <a href="assets/playfair-OFL.txt">Playfair Display</a> и <a href="assets/Manrope-OFL.txt">Manrope</a> распространяются по лицензии SIL Open Font License.</p>`,
    ],
    [
      'Porsche 911 GT3 RS',
      `
      <p>${ref('https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d', 'Porsche GT3 RS')} — Black Snow, ${ref('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. Оптимизация и разбиение модели — parthgu / Garage. В портфолио изменены материалы, освещение, анимация деталей и камеры. <a href="assets/meshopt-license.txt">Meshoptimizer</a> декодирует геометрию. Статичная обложка и фоны созданы с помощью генеративной графики.</p>
      <p>В демонстрации использованы 3D-модель Black Snow под лицензией CC BY 4.0 и реальные записи двигателя 991 под CC BY 3.0.</p>
      <p>${ref('https://valorin777.github.io/gt3rs/credits.txt', 'Авторы модели и звука, лицензии и инструменты')}</p>`,
    ],
    [
      'One Za’abeel',
      `
      <p>Фотография The Link — ${ref('https://commons.wikimedia.org/wiki/File:The_LinK-_The_Cantilever_of_One_Za%27abeel.jpg', 'AbhijithPC1')}, ${ref('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}. Размер изменён.</p>
      <p>${ref('https://www.pexels.com/photo/modern-glass-corridor-in-dubai-architecture-36339281/', 'Фото галереи Lajos Kristóf Kántor')} и ${ref('https://www.pexels.com/video/interior-of-an-aparment-8572176/', 'кадр интерьера cottonbro studio')} опубликованы по ${ref('https://www.pexels.com/license/', 'лицензии Pexels')}.</p>`,
    ],
    [
      'RusJet',
      `
      <p>В независимом концепте использованы авиационные кадры ${ref('https://www.pexels.com/video/airplane-preparing-for-take-off-1650628/', 'Jake Heinemann')} и ${ref('https://www.pexels.com/video/luxury-private-jet-on-tarmac-at-dusk-34746862/', 'Joerg Mangelsen')} по ${ref('https://www.pexels.com/license/', 'лицензии Pexels')}.</p>`,
    ],
    [
      'Другие проекты',
      `
      <p>Фон и сгенерированный персонаж LAST WIND взяты из самого проекта. Обложка «Окошка» — иллюстрация сценария записи. XcelMini показан на снимке опубликованного тренажёра. ORBIT и «Главный герой» представлены кадрами демонстраций.</p>
      <p>«Хроносфера» — командный проект НИУ ВШЭ. Имена авторов глав и ссылки на архивы собраны на ${ref('https://valorin777.github.io/sochi/istochniki/', 'странице источников')}.</p>`,
    ],
    [
      'Приватность и движение',
      `
      <p>На сайте нет аналитики и форм сбора данных. Медиа и файлы шрифтов хранятся вместе с сайтом. Для связи я оставил ссылку на Telegram.</p>
      <p>Вступление на главной можно пропустить. Кнопка паузы в верхнем меню останавливает анимацию. Браузер запоминает выбор. Сайт учитывает системную настройку уменьшения движения.</p>
      <p>Звук по умолчанию выключен. Если включить его в верхнем меню, браузер синтезирует рык тигра и треск огня через Web Audio.</p>`,
    ],
  ];
  return sources
    .map(
      ([title, text], i) =>
        `<section class="source"><span>${number(i)}</span><h2>${title}</h2><div>${text}</div></section>`,
    )
    .join('');
}
