import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { kit, directions } from './portfolio-art.mjs';
import { practices, creditsContent } from './info.mjs';

const projects = JSON.parse(readFileSync('project-data.json', 'utf8'));
const contact = JSON.parse(readFileSync('contact-data.json', 'utf8'));
const selected = [
  'porsche-911-gt3-rs',
  'last-wind',
  'rusjet',
  'okoshko',
  'one-zaabeel',
  'lektoriy',
  'b2-sprint',
];
const categories = { beauty: 'Веб и графика', business: 'Продукты', experiments: 'Эксперименты' };
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
  );
const external = 'target="_blank" rel="noopener noreferrer"';
const arrow = (size = 19) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 18.7 5.3M6 5h13v13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const down = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2v15m-6-6 6 6 6-6" stroke="currentColor" stroke-width="1.25"/></svg>`;

const bySlug = new Map(projects.map((project) => [project.slug, project]));
const order = [...new Set([...selected.map((slug) => bySlug.get(slug)), ...projects])];
const see = (project, base = '') => base + 'projects/' + project.slug + '.html';
const contactHref = esc(contact.telegramUrl);
const para = (values) => values.map((value) => `<p>${esc(value)}</p>`).join('');
const n = String(projects.length);
for (const project of order) {
  if (!project || !directions[project.slug] || !categories[project.category])
    throw Error('Missing art direction or category');
}

const sign = `<svg class="print-sign" viewBox="0 0 56 34" fill="currentColor" aria-hidden="true"><path d="M0 1h12l9 18 9-18h12L26.5 33h-11Z"/><path d="M45 1H56L40.5 33h-11Z"/></svg>`;
const wordmark = `<svg class="mast-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 569 104" preserveAspectRatio="none" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><g class="mast-band"><g class="mast-lift"><path d="M0 0H30L49 68L68 0H98L65 100H33Z"/></g><g class="mast-lift"><path d="M69 100L102 0H137L171 100H141L136 82H103L98 100ZM109 61H130L119.5 24Z"/></g></g><g class="mast-band"><g class="mast-lift"><path d="M174 0H202V77H239V100H174Z"/></g><g class="mast-lift"><path d="M290 -2C322 -2 342 18 342 50C342 82 322 102 290 102C258,102 238,82 238,50C238 18 258 -2 290 -2ZM290 21C275 21 267 32 267 50S275 79 290 79 313 68 313 50 305 21 290 21Z"/></g></g><g class="mast-band"><g class="mast-lift"><path d="M346 0H398Q435 0 435 33Q435 54 417 62L439 100H408L390 67H374V100H346ZM374 22V46H393Q407 46 407 34T393 22Z"/></g></g><g class="mast-band"><g class="mast-lift"><path d="M442 0H470V100H442Z"/></g></g><g class="mast-band"><g class="mast-lift"><path d="M476 0H504L542 55V0H569V100H542L503 44V100H476Z"/></g></g></svg>`;
const play =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.6Q6 2 7.5 2.8L22 11.1Q23.4 12 22 12.9L7.5 21.2Q6 22 6 20.4Z"/></svg>';
const hold =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3h5v18H5zm9 0h5v18h-5z"/></svg>';
const num = (i) => String(i + 1).padStart(2, '0');
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const logo = `<span class="sign">${sign}</span>`;
const scenes = order.slice(0, 4);
const release = '13.0.1';
function start(kind, title, descr, path, poster = 'flight.webp') {
  const b = kind === 'case' ? '../' : '';
  const name = esc(title + ' — Валерий Чарыгин');
  return `<!doctype html><html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#09090a"><title>${name}</title>
<meta name="description" content="${esc(descr)}"><link rel="canonical" href="https://valorininfo.online/${path}">
<meta property="og:type" content="website"><meta property="og:url" content="https://valorininfo.online/${path}"><meta property="og:locale" content="ru_RU"><meta name="twitter:card" content="summary_large_image"><meta property="og:title" content="${name}"><meta property="og:description" content="${esc(descr)}">
<meta property="og:image" content="https://valorininfo.online/assets/${esc(poster)}">
<link rel="icon" type="image/svg+xml" href="${b}icon.svg">
<script>try{if((localStorage.getItem('v-motion')??(matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'))==='off')document.documentElement.dataset.still=''}catch{if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.still=''}</script>
<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
<link rel="preload" href="${b}assets/onest-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${kind === 'home' ? '<link rel="preload" href="assets/voyager.webp" as="image" fetchpriority="high"><link rel="preload" href="assets/dawn.webp" as="image" fetchpriority="high"><link rel="modulepreload" href="three.module.min.js">' : ''}
${kind === 'about' ? '<link rel="preload" href="assets/v01.webp" as="image" fetchpriority="high"><link rel="modulepreload" href="unit.js?v=' + release + '"><link rel="modulepreload" href="three.module.min.js">' : ''}
${kind === 'case' ? '<link rel="stylesheet" href="../project-motion.css?v=' + release + '">' : ''}
<link rel="stylesheet" href="${b}kinetic.css?v=${release}">
<link rel="stylesheet" href="${b}flight.css?v=${release}">
<script src="${b}gsap.min.js" defer></script><script src="${b}kinetic.js?v=${release}" defer></script><script type="module" src="${b}flight.js?v=${release}"></script></head>
<body class="${kind}" id="top"><a href="#main-content" class="skip">К содержанию</a>
<header class="topbar">
  <div class="top-left"><a aria-label="Valorin, главная" href="${kind === 'home' ? '#top' : b + 'index.html'}">${logo}</a><span class="time">Москва <time></time></span></div>
  <nav aria-label="Основное меню"><a href="${b}work.html" ${kind === 'work' ? 'aria-current="page"' : ''}>Проекты<sup>${n}</sup></a><a href="${b}about.html" ${kind === 'about' ? 'aria-current="page"' : ''}>Обо мне</a></nav>
  <div class="top-right"><button class="motion" hidden aria-label="Пауза анимации" aria-pressed="false">${hold}${play}</button>
  <a class="pill primary" href="#contact"><span>Связаться</span>${arrow(18)}</a></div>
</header><main id="main-content" tabindex="-1">`;
}
function end(b = '') {
  return `</main><footer id="contact">
 <div class="talk"><h2>Обсудим проект?</h2>
  <button class="copy" hidden data-copy="${contactHref}"><svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="7" y="7" width="12" height="12" rx="3"/><path d="M14 5q0-3-3-3H5Q2 2 2 5v6q0 3 3 3"/></svg><span role="status">Копировать ссылку</span></button>
 </div>
 <a class="address" href="${contactHref}" ${external} aria-label="Написать @${contact.telegramUsername} в Telegram"><span>@${contact.telegramUsername}</span>${arrow(128)}</a>
 <div class="footline"><a href="${b}index.html">${logo} © 2026</a><a href="${b}credits.html">Материалы и авторство</a><a href="#top">Наверх ${down}</a></div>
</footer></body></html>`;
}
function robot(bio = false) {
  return `<div class="unit" ${bio ? 'data-bio' : ''}><img src="assets/v01.webp" alt="Робот V-01 в наушниках" width="1720" height="1720" fetchpriority="high"><canvas aria-hidden="true"></canvas>
 <button type="button" aria-label="Робот V-01. Нажмите для смены эмоции, вращайте перетаскиванием или стрелками" aria-hidden="true" tabindex="-1"></button></div>`;
}
function phone() {
  return `<div class="phone"><div class="glass"><div class="notch"></div><div class="app-name">Окошко</div>
 <div class="app-month">Октябрь</div><div class="week">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day, i) => `<span>${day}<b>${i + 14}</b></span>`).join('')}</div>
 <div class="app-label">Свободное время</div><div class="hours">${['10:00', '12:00', '13:30', '16:00', '18:30', '20:00'].map((time) => '<b>' + time + '</b>').join('')}</div>
 <div class="book">Записаться</div></div></div>
 <div class="event"><i>18</i><div>Консультация<small>Пятница, 18:30</small></div></div>
 <div class="confirmed"><i>&#10003;</i>Вы записаны</div>`;
}
function scene(p, b = '', eager = false, film = false) {
  const img = (f, cl = 'bg') =>
    `<img class="${cl}" src="${b}assets/${f}" loading="${eager ? 'eager' : 'lazy'}" alt="" draggable="false" decoding="async">`;
  const petals = repeat(
    23,
    (i) =>
      `<i style="--dx:${(i * 53) % 100}%;--d:${((i * 0.73) % 6).toFixed(2)}s;--s:${(0.45 + (i % 5) * 0.26).toFixed(2)}"></i>`,
  );
  let visual = '';
  switch (p.visual) {
    case 'porsche':
      visual = `${img('gt3rs-floor.webp')}<b class="display">GT3 RS</b><div class="car">${img('gt3rs-studio.webp', 'model')}</div>`;
      break;
    case 'wind':
      visual = `${img('v5/last-wind-field.webp')}<div class="sol"></div><b class="display">LAST WIND</b>${img('v5/last-wind-ronin.webp', 'ronin')}<div class="petals">${petals}</div>`;
      break;
    case 'jet':
      visual = film
        ? img('v5/rusjet-dusk-poster.jpg') +
          `<video muted playsinline loop preload="none" poster="${b}assets/v5/rusjet-dusk-poster.jpg" src="${b}assets/v5/rusjet-taxi.mp4"></video>`
        : img('v5/rusjet-dusk-poster.jpg');
      visual += '<b class="display">RusJet</b>';
      break;
    case 'okoshko':
      visual = `<b class="display">Окошко</b><div class="app">${phone()}</div>`;
      break;
    case 'one-zaabeel':
      visual = img(p.image) + '<b class="display">One Za’abeel</b>';
      break;
    case 'lektoriy':
      visual = `<div class="soundwave">${repeat(90, (i) => `<i style="--a:${(0.1 + 0.8 * Math.abs(Math.sin(i * 0.48) * Math.cos(i * 0.105))).toFixed(2)};--shift:-${(i * 0.125).toFixed(2)}s"></i>`)}</div><b class="display">Лекторий</b>`;
      break;
    case 'orbit':
      visual = img('deep-space.jpg') + '<b class="display">ORBIT</b><div class="sphere"></div>';
      break;
    case 'sprint':
      visual = repeat(
        7,
        (i) => `<b class="flash" style="--i:${i - 3}">${i === 3 ? 'B2' : 'Day ' + (i + 1)}</b>`,
      );
      break;
    case 'latelier':
      visual = '<div class="dish"></div><b class="display">L’atelier</b>';
      break;
    case 'hse':
      visual = '<b class="display">HSE Coffee</b><div class="coffee"><span></span></div>';
      break;
    case 'bot':
      visual = repeat(
        5,
        (i) =>
          `<div class="ticket" style="--i:${i - 2}"><span>${['Бот', 'Сценарий', 'Лендинг', 'Магазин', 'Сервис'][i]}</span><i></i><i></i></div>`,
      );
      break;
    case 'quiz':
      visual = repeat(5, (i) => `<b class="bubble" style="--i:${i}">?</b>`);
      break;
    case 'focus':
      visual = '<div class="coin">0</div><div class="coin">1</div>';
      break;
    default:
      visual = img(p.image);
  }
  return `<div class="poster ${p.visual}" aria-hidden="true"><div class="layers">${visual}</div></div>`;
}
const choices = [
  ['Porsche 911 GT3 RS', '3D и разработка'],
  ['LAST WIND', 'Интерактивный фильм'],
  ['RusJet', 'Сайт о частной авиации'],
  ['Окошко', 'Сервис онлайн-записи'],
];
const motor =
  '<button hidden class="motor" aria-pressed="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg><span>Разобрать</span></button>';
function home() {
  return (
    start(
      'home',
      'VALORIN',
      'Валерий Чарыгин. Дизайн и разработка сайтов, мобильных приложений и интерактивных 3D-проектов.',
      '',
    ) +
    `
 <div class="theatre">
 <div class="stage">
  <section class="opening" aria-label="Знакомство">
   <div class="terminator"></div>
   <canvas class="dust" aria-hidden="true"></canvas>
   <h1 id="name"><span class="sr">VALORIN</span>${wordmark}</h1>
   <svg class="tether" aria-hidden="true" width="100%" height="100%"><g fill="none" stroke-linecap="round"><path stroke="#271b1a" stroke-width="9"/><path stroke="#bc300e" stroke-width="6"/><path stroke="#ff9d5a" stroke-width="2.5"/><path stroke="#411e12" stroke-dasharray="1 4" stroke-width="6" opacity=".55"/><path stroke="#e5d6be" stroke-width="8" stroke-dasharray="11 340"/></g></svg>
   <div class="flight"><img width="1254" height="1254" draggable="false" alt="" src="assets/voyager.webp" fetchpriority="high"><i></i></div>
   <div class="burn"></div>
   <button class="launch" hidden aria-label="Удерживайте для разгона или нажмите для перехода к проектам"><span></span>Удерживай для разгона</button>
   <div class="intro"><p>Валерий Чарыгин</p><span>Дизайнер и разработчик</span></div>
   <a class="scroll" href="#selected" aria-label="Избранные работы">${down}</a>
   <button class="reel-btn" aria-haspopup="dialog" aria-controls="reel" hidden aria-label="Смотреть шоурил, 18 секунд"><span class="preview"><img src="assets/cover-911.webp" alt="">${play}</span><span>Шоурил<small>00:18</small></span></button>
  </section>
  ${scenes
    .map(
      (p, i) => `<section class="feature" ${i === 0 ? 'id="selected"' : ''} aria-label="${p.name}">
    <a class="project-link" aria-label="Открыть проект ${esc(p.name)}" href="${see(p)}">
     ${scene(p, '', i === 0, true)}
     <div class="credit"><span>${choices[i][1]}</span><h2>${choices[i][0]}</h2></div>
     <span class="open-case">Открыть проект ${arrow(24)}</span>
    </a>
${!i ? motor : ''}
   </section>`,
    )
    .join('')}
   <div class="rail" hidden>
    <a href="work.html">Все проекты<sup>${n}</sup></a>
    <div class="ticks" role="group" aria-label="Избранные работы">${scenes.map((p, i) => `<button aria-label="${p.name}" data-go="${i + 1}"><i></i></button>`).join('')}</div>
    <span><b>01</b> / 04</span>
   </div>
 </div>
 </div>
 <section class="discover" id="products">
 <a id="archive-title" class="all" href="work.html"><span>Все проекты<sup>${n}</sup></span>${arrow(120)}</a>
 <div class="fan">${[4, 5, 6, 13, 8]
   .map((j, i) => {
     const p = order[j];
     return `<a href="${see(p)}" style="--i:${i - 2}" aria-label="${p.name}">${scene(p)}<span>${p.name} ${arrow()}</span></a>`;
   })
   .join('')}</div>
 </section>
 <section class="note"><h2>Обо мне</h2><div>
 <p>Я Валерий, живу в Москве и учусь на бизнес-информатике в НИУ ВШЭ. Делаю сайты с интерактивной графикой и разрабатываю приложения.</p>
 <p>Сейчас вместе с однокурсником делаем <a href="projects/lektoriy.html">«Лекторий»</a>. Он превращает запись пары в конспект с формулами.</p>
 <a class="pill" href="about.html">Как я работаю ${arrow()}</a>
 </div></section>
 <dialog aria-label="Шоурил" id="reel">
 <div class="cinema">${scenes
   .concat(
     order[4],
     order.find((p) => p.visual === 'orbit'),
   )
   .map((p) => scene(p, '', false, false))
   .join('')}</div>
 <button class="close" aria-label="Закрыть шоурил">×</button>
 <div class="player"><button class="toggle" aria-label="Пауза">${hold}${play}</button><output>00:00</output><input type="range" min="0" max="18" step=".01" value="0" aria-label="Позиция в шоуриле"><span>00:18</span></div>
 </dialog>` +
    end()
  );
}
function catalog() {
  return (
    start(
      'work',
      'Проекты',
      'Сайты, мобильные приложения, эксперименты и трёхмерная графика.',
      'work.html',
    ) +
    `
 <section class="archive shell" id="catalog">
 <h1>Проекты<sup aria-live="polite">${n}</sup></h1>
 <div class="filters" hidden><div class="groups" role="group" aria-label="Категории">
 ${Object.entries({ all: 'Все', ...categories })
   .map(([key, title]) => `<button data-group="${key}" aria-pressed="${key === 'all'}">${title}</button>`)
   .join('')}</div>
 <div class="layouts"><button aria-label="Кинозал" data-layout="dial" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4Z" fill="currentColor"/></svg></button><button aria-label="Плитка" data-layout="grid" aria-pressed="true"><svg viewBox="0 0 22 22" fill="currentColor"><path d="M2 2h8v8H2zm10 0h8v8h-8zM2 12h8v8H2zm10 0h8v8h-8z"/></svg></button><button aria-label="Список" data-layout="list" aria-pressed="false"><svg viewBox="0 0 22 22" stroke="currentColor" stroke-width="2.5"><path d="M1 4h20M1 11h20M1 18h20"/></svg></button></div></div>
 <div class="works">${order
   .map(
     (
       p,
       i,
     ) => `<a class="card" aria-label="Открыть проект ${esc(p.name)}" id="work-${p.slug}" data-card="${p.slug}" data-category="${p.category}" href="${see(p)}">
 <div class="thumbnail">${scene(p, '', i < 2, i === 2)}</div><h2>${esc(p.name)}</h2><span>${esc(directions[p.slug].label)}</span>${arrow(23)}</a>`,
   )
   .join('')}</div>
  <div class="console" hidden>
    <div class="readout"><span class="counter"></span><span class="kind"></span><a class="focus-link" aria-live="polite"></a></div>
    <div class="controls"><button aria-label="Предыдущий проект" data-turn="-1">${arrow(29)}</button><button aria-label="Следующий проект" data-turn="1">${arrow(29)}</button></div>
    <div class="turntable" role="group" aria-label="Выбор проекта">
      <div class="scale"></div><div class="spindle">${order.map((p, i) => `<button data-index="${i}" aria-label="${esc(p.name)}"><img class="print" src="assets/dial/${p.slug}.webp" width="240" height="155" draggable="false" alt=""><span>${num(i)}</span></button>`).join('')}</div>
      <i></i>
    </div>
    <a class="open-case">Открыть проект ${arrow(24)}</a>
    ${motor}
  </div>
 </section>` +
    end()
  );
}
function about() {
  return (
    start(
      'about',
      'Обо мне',
      'Проектирую сайты, создаю приложения и интерактивную графику. Учусь на бизнес-информатике в НИУ ВШЭ.',
      'about.html',
    ) +
    `
 <section class="profile shell"><div class="bio-text"><h1 id="about-title">Валерий<br>Чарыгин</h1>
 <p>Я дизайнер и разработчик из Москвы. Делаю сайты, приложения и трёхмерные сцены в браузере. Учусь на бизнес-информатике в НИУ ВШЭ.</p>
 <a href="${contactHref}" ${external} class="pill">Написать в Telegram ${arrow()}</a></div>${robot(true)}</section>
 <section id="practice" class="practices shell"><h2>Практика</h2>
 ${practices.map(([title, copy, stack, slug, project]) => `<article><a class="sample" href="projects/${slug}.html" aria-label="${project}">${scene(bySlug.get(slug))}</a><div><h3>${title}</h3><p>${copy}</p><small>${stack}</small><a class="inline" href="projects/${slug}.html">${project} ${arrow()}</a></div></article>`).join('')}</section>
 <section id="method" class="note"><h2>Как работаю</h2><div>
 <p>Начинаю с одного действия. Например, как записаться к мастеру без десяти сообщений в чате?</p>
 <p>Собираю короткий путь от выбора услуги до подтверждения. Проверяю его на телефоне. Дальше разбираю, что произойдёт, если два человека выберут одно время или пропадёт связь.</p>
 <p>С помощью ИИ сравниваю варианты и пишу код. Сам проверяю логику и поведение интерфейса, в том числе без анимации.</p>
 <a class="pill" href="work.html">Все проекты ${arrow()}</a></div></section>` +
    end()
  );
}
function detail(p, i) {
  const b = '../',
    next = order[(i + 1) % order.length];
  const { d, step, caption } = kit(p, esc, b);
  const demo = p.demo
    ? `<a href="${esc(p.demo)}" class="pill" ${external}>${esc(p.demoLabel)} ${arrow()}</a>`
    : '';
  const shortcut = demo || `<a href="#frames" class="pill">Смотреть сценарий ${down}</a>`;
  const media = ['porsche', 'wind', 'jet', 'one-zaabeel'].includes(p.visual);
  return (
    start('case', p.name, p.summary, see(p), p.image) +
    `
 <article class="study" data-visual="${p.visual}">
  <div class="marquee">
  <div class="shell case-head">
   <div class="crumb"><a href="../work.html">${down} Все проекты</a><span>${esc(p.type)}</span></div>
   <div class="case-title"><h1 style="--chars:${p.name.length}">${esc(p.name)}</h1>${shortcut}</div>
  </div>
  <div class="cover">${scene(p, b, true, true)}</div>${p.visual === 'porsche' ? motor : ''}
  </div>
  <div class="overview shell" id="case-story">
   <div class="aside"><h2>О проекте</h2><ul class="tags">${p.stack.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div><p class="lead">${esc(p.summary)}</p>
     <h3>Задача</h3>${para(p.task)}
     <h3 id="build">Как устроено</h3>${para(p.architecture)}</div>
  </div>
  <section id="frames" style="--paper:${d.color};--art-ink:${d.ink};--art-accent:${d.color}">
   <div class="story"><p>${media ? 'Кадры проекта' : 'Иллюстрация сценария'}</p><h2>${esc(d.tag)}</h2>
   <div class="steps" role="group" aria-label="Выбрать кадр" hidden>${d.modes.map((mode, j) => `<button data-step="${j}" aria-controls="study-${j}" aria-pressed="${!j}"><small>${num(j)}</small>${esc(mode)}${arrow()}</button>`).join('')}</div></div>
   <div class="slides" aria-live="polite">${d.modes.map((mode, j) => `<figure id="study-${j}" data-frame="${j}"><div class="art" data-art="${p.slug}" data-shot="${j}">${step(j)}</div><figcaption><span>${num(j)} / 03</span> ${esc(caption(j))}</figcaption></figure>`).join('')}</div>
  </section>
  <section id="features" class="shell specs"><h2>Возможности</h2><div>${p.features.map((feat, j) => `<details ${j ? '' : 'open'}><summary>${esc(feat.title)}</summary><p>${esc(feat.text)}</p></details>`).join('')}</div></section>
  <section class="shell specs status" id="status"><h2>Статус</h2><div><p>${esc(p.status)}</p>${demo}</div></section>
 </article>
 <a class="next" href="${next.slug}.html">${scene(next, b)}<div><span>Следующий проект</span><strong>${esc(next.name)} ${arrow(68)}</strong></div></a>` +
    end(b)
  );
}
const credits =
  start(
    'credits',
    'Материалы и авторство',
    'Источники изображений и видео, лицензии и авторство работ в портфолио.',
    'credits.html',
  ) +
  `<article class="shell sources"><h1>Материалы<br>и авторство</h1>${creditsContent(external)}</article>` +
  end();
mkdirSync('dist/projects', { recursive: true });
for (const [file, html] of Object.entries({ index: home(), work: catalog(), about: about(), credits }))
  writeFileSync('dist/' + file + '.html', html + '\n');
for (const [i, p] of order.entries()) writeFileSync('dist/' + see(p), detail(p, i) + '\n');

const canonicalPages = ['', 'work.html', 'about.html', 'credits.html', ...order.map((p) => see(p))];
const urls = canonicalPages.map((path) => `  <url><loc>https://valorininfo.online/${path}</loc></url>`);
writeFileSync(
  'dist/sitemap.xml',
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n'),
);
writeFileSync(
  'dist/robots.txt',
  'User-agent: *\nAllow: /\nSitemap: https://valorininfo.online/sitemap.xml\n',
);
