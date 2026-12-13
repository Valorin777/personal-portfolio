const arrow = '<svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><path d="M3 12h17M12 3l9 9-9 9"/></svg>';
const photoIndex = [
  ['One Za’abeel', 'one-zaabeel', 'zaabeel-gallery.jpg', 'Свет и тень в галерее One Za’abeel'],
  ['RusJet', 'rusjet', 'v5/rusjet-dusk-poster.jpg', 'Частный самолёт в сумерках'],
  ['Хроносфера', 'sochi', 'sochi.jpg', 'Закат на берегу Чёрного моря'],
  ['Porsche 911 GT3 RS', 'porsche-911-gt3-rs', 'gt3rs-track.webp', 'Porsche 911 GT3 RS на трассе']
];
const practices = [
  ['Интерфейсы', 'Для магазина одежды Faith over Fear я собрал каталог, корзину и личный кабинет. Бренд мог сам менять коллекции и управлять заказами через CMS.', 'Next.js · React · TypeScript · Payload CMS', 'faithoverfear', 'Faith over Fear', 'На заказ'],
  ['Приложения', 'В «Окошке» я связал календарь мастера с онлайн-записью. Клиент выбирает услугу и видит свободные часы. У мастера новая запись сразу появляется в расписании.', 'React Native · Expo · FastAPI', 'okoshko', 'Окошко', 'Свой продукт'],
  ['Автоматизация', 'Вместе с Владиком (@SAMSAIU) разрабатываю «Лекторий». После пары можно загрузить аудиозапись в Telegram и получить конспект с формулами и разбивкой по темам.', 'Python · Whisper · Gemini · SQLite', 'lektoriy', 'Лекторий', 'Вдвоём'],
  ['Графика', 'В фильме LAST WIND зритель управляет камерой с помощью прокрутки. Чтобы сцена оставалась живой, даже когда камера стоит, я добавил движение травы и ткани.', 'Three.js · GLSL · GSAP', 'last-wind', 'LAST WIND', 'Эксперимент']
];
const number = i => String(i + 1).padStart(2, '0');

export function supplementalPages({head,header,footer,n,contact,escapeHtml,external}) {
  const about = `${head('Обо мне', 'Я Валерий Чарыгин. Проектирую сайты, создаю приложения и интерактивную графику. Учусь на бизнес-информатике в НИУ ВШЭ.')}
<body class="about-page" id="top">${header('about')}
<main class="bio shell" id="main-content" tabindex="-1">
  <section class="bio-cover" aria-labelledby="about-title">
    <div class="bio-intro">
      <h1 id="about-title"><span><span>Валерий</span></span> <span><span>Чарыгин</span></span></h1>
      <div class="bio-statement">
        <p>Проектирую сайты, пишу приложения и&nbsp;создаю интерактивную графику.</p>
        <p>Учусь на бизнес-информатике в&nbsp;НИУ&nbsp;ВШЭ.</p>
      </div>
      <nav class="bio-links" aria-label="Об авторе">
        <a href="#practice">Практика ${arrow}</a>
        <a href="#method">Как работаю ${arrow}</a>
        <a href="${escapeHtml(contact.telegramUrl)}" ${external}>Telegram ${arrow}</a>
      </nav>
    </div>
    <figure class="bio-plates" aria-label="Кадры из проектов">
      <div class="bio-film">${photoIndex.map(([name,slug,file,alt],i)=>`
        <a class="bio-shot" href="projects/${slug}.html" aria-label="Открыть проект ${name}" ${i?'hidden':''}>
          <img src="assets/${file}" alt="${alt}" draggable="false" ${i?'loading="lazy"':'fetchpriority="high"'}>
        </a>`).join('')}
      </div>
      <figcaption class="bio-caption">
        <div aria-live="polite" aria-atomic="true">${photoIndex.map(([name,slug],i)=>`
          <a href="projects/${slug}.html" ${i?'hidden':''}><span class="bio-mono">${number(i)} / ${number(photoIndex.length-1)}</span> ${name} ${arrow}</a>`).join('')}
        </div>
        <div class="bio-switch" hidden><button type="button" aria-label="Предыдущий кадр">${arrow}</button><button type="button" aria-label="Следующий кадр">${arrow}</button></div>
      </figcaption>
    </figure>
  </section>
  <section id="practice" class="bio-practice" aria-labelledby="practice-title">
    <div class="bio-spine">
      <h2 id="practice-title">Практика</h2>
      <div class="bio-count" aria-hidden="true"><span>0</span><div class="bio-viewport"><div class="bio-digits">${practices.map((_,i)=>`<span>${i+1}</span>`).join('')}</div></div></div>
    </div>
    <div class="bio-projects">${practices.map(([topic,copy,stack,slug,project,role], i)=>`
      <article class="bio-project">
        <p class="bio-mono"><span>${number(i)}</span> ${role}</p>
        <h3>${topic}</h3>
        <p class="bio-copy">${copy}</p>
        <p class="bio-stack">${stack}</p>
        <a class="bio-case" href="projects/${slug}.html">${project} ${arrow}</a>
      </article>`).join('')}
    </div>
  </section>
  <section class="bio-method" id="method" aria-labelledby="method-title">
    <h2 id="method-title">Как работаю</h2>
    <div>
      <p>Начинаю с&nbsp;одного действия. Например, как записаться к&nbsp;мастеру без десяти сообщений в&nbsp;чате?</p>
      <p>Собираю короткий путь от выбора услуги до подтверждения. Проверяю его на телефоне. Дальше разбираю, что произойдёт, если два человека выберут одно время или пропадёт связь.</p>
      <p>С помощью ИИ сравниваю варианты и пишу код. Сам проверяю логику, поведение интерфейса и то, как он работает без анимации.</p>
      <a class="bio-case" href="work.html">Все проекты <sup>${n}</sup> ${arrow}</a>
    </div>
  </section>
</main>${footer()}</body></html>`;

  const ref = (url, name) => `<a href="${url}" ${external}>${name}</a>`;
  const sources = [
    ['Оформление',`
      <p>Для анимаций я использую GSAP, ScrollTrigger и Web Animations API. В каталоге рядом со снимками проектов есть схематические иллюстрации интерфейсов.</p>
      <p>Manrope распространяется по <a href="assets/Manrope-OFL.txt">лицензии SIL Open Font License</a>.</p>`],
    ['Porsche 911 GT3 RS',`
      <p>Обложка Porsche и фоны интерактивной демонстрации созданы с помощью генеративной графики.</p>
      <p>В демонстрации использованы 3D-модель Black Snow под лицензией CC BY 4.0 и реальные записи двигателя 991 под CC BY 3.0.</p>
      <p>${ref('https://valorin777.github.io/gt3rs/credits.txt','Авторы модели и звука, лицензии и инструменты')}</p>`],
    ['One Za’abeel',`
      <p>Фотография The Link — ${ref('https://commons.wikimedia.org/wiki/File:The_LinK-_The_Cantilever_of_One_Za%27abeel.jpg','AbhijithPC1')}, ${ref('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}. Размер изменён.</p>
      <p>${ref('https://www.pexels.com/photo/modern-glass-corridor-in-dubai-architecture-36339281/','Фото галереи Lajos Kristóf Kántor')} и ${ref('https://www.pexels.com/video/interior-of-an-aparment-8572176/','кадр интерьера cottonbro studio')} опубликованы по ${ref('https://www.pexels.com/license/','лицензии Pexels')}.</p>`],
    ['RusJet',`
      <p>В независимом концепте использованы авиационные кадры ${ref('https://www.pexels.com/video/airplane-preparing-for-take-off-1650628/','Jake Heinemann')} и ${ref('https://www.pexels.com/video/luxury-private-jet-on-tarmac-at-dusk-34746862/','Joerg Mangelsen')} по ${ref('https://www.pexels.com/license/','лицензии Pexels')}.</p>`],
    ['Другие проекты',`
      <p>На обложке LAST WIND — снимок сайта. Фон и сгенерированный персонаж взяты из самого проекта. «Окошко» показано на официальной обложке сервиса, XcelMini — на снимке опубликованного тренажёра. ORBIT и «Главный герой» представлены кадрами демонстраций.</p>
      <p>«Хроносфера» — командный проект НИУ ВШЭ. Имена авторов глав и ссылки на архивы собраны на ${ref('https://valorin777.github.io/sochi/istochniki/','странице источников')}.</p>`],
    ['Приватность и движение',`
      <p>На сайте нет аналитики и форм сбора данных. Медиа и файлы шрифтов хранятся вместе с сайтом. Для связи я оставил ссылку на Telegram.</p>
      <p>Кнопка паузы в верхнем меню останавливает анимацию. Браузер запоминает выбор. Сайт учитывает системную настройку уменьшения движения.</p>`]
  ];
  const credits = `${head('Материалы и авторство','Источники изображений и видео, лицензии и авторство работ в портфолио.')}
<body class="credits-page" id="top">${header()}
<main class="bio shell" id="main-content" tabindex="-1">
  <h1 class="bio-credits-title">Материалы<br>и авторство</h1>
  ${sources.map(([title,text],i)=>`<section class="bio-source"><span class="bio-mono">${number(i)}</span><h2>${title}</h2><div>${text}</div></section>`).join('')}
</main>${footer()}</body></html>`;
  return {about,credits};
}
