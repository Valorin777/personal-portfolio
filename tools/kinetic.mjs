import { cut } from './cut.mjs';
import { title as mark, archive } from './title.mjs';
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

const sign = `<svg viewBox="0 0 52 41" fill="currentColor" aria-hidden="true"><path d="M0 1L12 5 25 27 39 5 52 1 26 41Z"/><path d="M17 3L26 8 35 3 26 21Z"/></svg>`;
const logo = `<span class="brand">${sign}<b>VALORIN</b></span>`;
writeFileSync(
  'dist/icon.svg',
  sign.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor', '#bb2f1e'),
);
const release = JSON.parse(readFileSync('package.json', 'utf8')).version;
const audio = `<button class="audio" aria-pressed="false" aria-label="Включить звуковые эффекты" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 9v6l4 0 5 4V5L7 9Z"/><path d="m16 10 5 5m0-5-5 5"/><path d="M15.5 9c2 2 2 4 0 6M18.5 6q6 6 0 12"/></svg></button>`;
const pause = `<button class="motion" hidden aria-pressed="false" aria-label="Остановить движение"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/><path d="M6 3l15 9-15 9z"/></svg></button>`;
const num = (i) => String(i + 1).padStart(2, '0');
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
function start(kind, title, descr, path, poster = 'ambush.webp') {
  const b = kind === 'case' ? '../' : '';
  const name = esc(title + ' — Валерий Чарыгин');
  return `<!doctype html><html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${['home', 'about'].includes(kind) ? '#0d0b0a' : '#eee9df'}" ><title>${name}</title>
<meta name="description" content="${esc(descr)}"><link rel="canonical" href="https://valorininfo.online/${path}">
<meta property="og:type" content="website"><meta property="og:url" content="https://valorininfo.online/${path}"><meta property="og:locale" content="ru_RU"><meta name="twitter:card" content="summary_large_image"><meta property="og:title" content="${name}"><meta property="og:description" content="${esc(descr)}">
<meta property="og:image" content="https://valorininfo.online/assets/${esc(poster)}">
<link rel="icon" type="image/svg+xml" href="${b}icon.svg">
<script>try{if((localStorage.getItem('v-motion')??(matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'))==='off')document.documentElement.dataset.still=''}catch{if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.still=''}</script>
<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
<link rel="preload" href="${b}assets/onest-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>

${kind === 'case' ? `<link rel="stylesheet" href="../project-motion.css?v=${release}"><link rel="stylesheet" href="../details.css?v=${release}"><script src="../gsap.min.js" defer></script><script type="module" src="../details.js?v=${release}"></script>` : ''}
${['work', 'about', 'home'].includes(kind) ? ['three.module.min.js', 'eruption.js?v=' + release, 'lacquer.js', 'projection.js', 'breath.js', 'kinetics.js?v=' + release, 'tiger.js', 'scoria.js', 'meshopt_decoder.module.js', 'inferno.js'].map((src) => `<link rel="modulepreload" href="${src}">`).join('') : ''}
<link rel="preload" href="${b}assets/playfair-display-cyrillic-wght-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${b}aperture.css?v=${release}">
${
  kind === 'home'
    ? `<script>if(!document.documentElement.hasAttribute('data-still')&&!location.hash){document.documentElement.setAttribute('data-opening','')}</script>
<link rel="stylesheet" href="cut.css?v=${release}"><script type="module" src="cut.js?v=${release}"></script>`
    : ''
}
${
  ['home', 'about'].includes(kind)
    ? `<link rel="preload" as="image" href="assets/caldera.webp" fetchpriority="high">
<link rel="preload" as="image" href="assets/tiger.webp" crossorigin media="(prefers-reduced-motion:no-preference)">
<link rel="preload" as="image" href="assets/pelt.webp" crossorigin media="(prefers-reduced-motion:no-preference)">`
    : ''
}
<link rel="stylesheet" href="${b}saga.css?v=${release}">
<script type="module" src="${b}aperture.js?v=${release}"></script></head>
<body class="${kind}" id="top"><a href="#main-content" class="skip">К содержанию</a>
<header class="mast"><a aria-label="Valorin, главная" href="${kind === 'home' ? '#top' : b + 'index.html'}">${logo}</a>
<nav aria-label="Основное меню"><a href="${b}work.html" ${kind === 'work' ? 'aria-current="page"' : ''}>Работы<sup>${n}</sup></a>${kind === 'home' ? '<a href="#cut" class="cut-jump">Монтажная</a>' : ''}<a href="${b}about.html" ${kind === 'about' ? 'aria-current="page"' : ''}>Обо мне</a></nav>
<div>${['home', 'work', 'about'].includes(kind) ? audio : ''}${pause}<a href="#contact" class="contact-link">Связаться ${arrow(17)}</a></div>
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
const motor =
  '<button hidden class="motor" aria-pressed="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg><span>Разобрать</span></button>';

const sheets = order
  .map(
    (p, i) =>
      `<a id="work-${p.slug}" href="${see(p)}" data-plate="assets/plates/${p.slug}.webp" data-card="${p.slug}" data-category="${p.category}"><small>${num(i)}</small><img width="160" height="100" loading="lazy" src="assets/plates/${p.slug}.webp" alt=""><b>${esc(p.name)}</b><span>${esc(p.type)}</span>${arrow(26)}</a>`,
  )
  .join('');
const studio = `<div class="caldera" aria-hidden="true"></div><img class="rest" fetchpriority="low" width="1600" height="900" src="assets/tiger-still.webp" alt="Чёрный бенгальский тигр с огненными полосами"><div class="smoke" aria-hidden="true"></div><canvas class="tiger" aria-hidden="true"></canvas>`;
const hands = `<div class="hands"><button class="brake" aria-label="Нажми для огня и рыка тигра. Зажми и вращай, чтобы осмотреть тигра" aria-keyshortcuts="Enter Space"><svg viewBox="0 0 44 44" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="22" cy="22" r="20" opacity=".23"/><circle class="meter" cx="22" cy="22" r="20" pathLength="100"/><g stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l10-6 10 6-10 5Z"/><path d="M12 23l10 5 10-5M12 27l10 5 10-5"/></g><path class="spark" fill="currentColor" stroke="none" fill-rule="evenodd" d="M22 33c-9 0-12-10-5-17 0 2 0 3 2 4 2-4 3-7 1-10 5 1 8 7 7 11 2-1 2-2 2-3 6 9-1 15-7 15zm0-2c4 0 5-4 0-9 0 3-4 4-4 6 0 2 2 3 4 3z"/></svg><span><b>Нажми для огня</b><b>Зажми и вращай</b></span></button></div>`;
const showcase = `<div class="caption"><div aria-live="polite"><div class="edition"><i>01</i><span>/</span><em>05</em></div><h2><a href="${see(order[0])}">${esc(order[0].name)}</a></h2><p></p></div><a class="open-case link" href="${see(order[0])}">Открыть проект ${arrow()}</a></div>
<a class="inspect" aria-label="Открыть проект" draggable="false" tabindex="-1" href="${see(order[0])}"></a>
<div class="control"><button data-go="-1" aria-label="Предыдущий проект">${down}</button><div class="marks"></div><button data-go="1" aria-label="Следующий проект">${down}</button></div>`;
function home() {
  return (
    start(
      'home',
      'VALORIN',
      'Валерий Чарыгин. Дизайн и разработка сайтов, мобильных приложений и трёхмерная графика.',
      '',
    ) +
    `
 <div class="passage">
 <section class="stage">
 ${studio}
 <div class="identity">${mark()}<p>Дизайнер и разработчик из Москвы</p></div>
 <button class="skip-shot">Пропустить ${arrow(16)}</button>
 <div class="launch"><a class="jump" href="#works">${down} Смотреть работы</a><button class="replay" aria-label="Повторить прыжок"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4.6 8a8.6 8.6 0 1 1-1 6M4 3v6h6"/></svg><span>Повторить прыжок</span></button>${hands}</div>
 <div class="folio-count" aria-hidden="true"><em>17</em>работ</div>
 <div class="show" inert>${showcase}<a class="all link" href="work.html">Все работы ${arrow()}</a></div>
 </section></div>
 <section class="directory shell" id="works"><h2>Работы<sup>17</sup></h2>${sheets}</section>
 ${cut()}
 ${archive(order, esc, arrow)}
 <section class="outro shell"><div class="eye" aria-hidden="true"><img src="assets/tiger-still.webp" width="1600" height="900" loading="lazy" alt=""></div>
 <div class="portrait-note"><p><em>Я Валерий.</em> Живу в Москве, учусь на бизнес-информатике в НИУ ВШЭ. В одних проектах рисую интерфейсы, в других пишу код. В сцене с тигром я совместил и то и другое.</p><a class="link" href="about.html">Как я работаю ${arrow()}</a></div></section>` +
    end()
  );
}
function catalog() {
  return (
    start(
      'work',
      'Работы',
      '17 проектов. Сайты, приложения, сервисы и эксперименты с графикой.',
      'work.html',
    ) +
    `
 <div class="collection"><h1 class="skip">Работы</h1>
 <div class="selector"><div role="group" aria-label="Категории">${Object.entries({
   all: 'Все',
   ...categories,
 })
   .map(([id, title]) => `<button data-filter="${id}" aria-pressed="${id === 'all'}">${title}</button>`)
   .join('')}</div>
 <button class="switch" aria-pressed="false"><svg viewBox="0 0 26 18" width="22" height="17" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M0 2h26M0 9h26M0 16h26"/></svg><span>Список</span></button></div>
 <section class="stage"><canvas class="tiger" aria-hidden="true"></canvas>${showcase}</section>
 <section class="directory shell" id="works"><h2>Работы<sup>17</sup></h2>${sheets}</section></div>` +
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
 <section class="stage profile">${studio}<div class="biography"><h1>Привет,<br> <em>я Валерий</em></h1>
 <p>Я дизайнер и разработчик из Москвы. Учусь на бизнес-информатике в НИУ ВШЭ. Люблю задачи, в которых можно придумать движение и самому написать для него код.</p>
 <a href="${contactHref}" ${external} class="link">Написать в Telegram ${arrow()}</a></div>${hands}</section>
 <section id="practice" class="practices shell"><h2>Чем <em>занимаюсь</em></h2>
 ${practices.map(([title, copy, stack, slug, project], i) => `<article><small>${num(i)}</small><a class="sample" href="projects/${slug}.html" aria-label="${project}"><img width="1280" height="800" loading="lazy" alt="" src="assets/plates/${slug}.webp"></a><div><h3>${title}</h3><p>${copy}</p><small>${stack}</small><a class="link" href="projects/${slug}.html">${project} ${arrow()}</a></div></article>`).join('')}</section>` +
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
    start('case', p.name, p.summary, see(p), 'plates/' + p.slug + '.webp') +
    `
 <article class="study" data-visual="${p.visual}">
  <div class="spread">
  <div class="shell case-head">
   <div class="crumb"><a href="../work.html">${down} Все работы</a><span><i>${num(i)} / ${n}</i> ${esc(p.type)}</span></div>
   <div class="case-title"><h1 style="--chars:${p.name.length}">${esc(p.name)}</h1>${shortcut}</div>
  </div>
  <div class="cover">${scene(p, b, true, true)}${p.visual === 'porsche' ? motor : ''}</div>
  </div>
  <div class="overview shell" id="case-story">
   <div class="aside"><h2>О проекте</h2><ul class="tags">${p.stack.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div><p class="lead">${esc(p.summary)}</p>
     <h3>Задача</h3>${para(p.task)}
     <h3 id="build">Как устроено</h3>${para(p.architecture)}</div>
  </div>
  <div class="sequence"><section id="frames" style="--paper:${d.color};--art-ink:${d.ink};--art-accent:${d.color}">
   <div class="story"><p>${media ? 'Кадры проекта' : 'Иллюстрация сценария'}</p><h2>${esc(d.tag)}</h2>
   <div class="steps" role="group" aria-label="Выбрать кадр" hidden>${d.modes.map((mode, j) => `<button data-step="${j}" aria-controls="study-${j}" aria-pressed="${!j}"><small>${num(j)}</small>${esc(mode)}${arrow()}</button>`).join('')}</div></div>
   <div class="slides" aria-live="polite">${d.modes.map((mode, j) => `<figure id="study-${j}" data-frame="${j}"><div class="art" data-art="${p.slug}" data-shot="${j}">${step(j)}</div><figcaption><span>${num(j)} / 03</span> ${esc(caption(j))}</figcaption></figure>`).join('')}</div>
  </section>
  </div><section id="features" class="shell specs"><h2>Возможности</h2><div>${p.features.map((feat, j) => `<details ${j ? '' : 'open'}><summary>${esc(feat.title)}</summary><p>${esc(feat.text)}</p></details>`).join('')}</div></section>
  <section class="shell specs status" id="status"><h2>Статус</h2><div><p>${esc(p.status)}</p>${demo}</div></section>
 </article>
 <a class="next" href="${next.slug}.html"><img width="1280" height="800" loading="lazy" src="../assets/plates/${next.slug}.webp" alt=""><div><span>Следующий проект</span><strong>${esc(next.name)} ${arrow(68)}</strong></div></a>` +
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
