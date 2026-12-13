import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { kit, directions } from './portfolio-art.mjs';
import { supplementalPages } from './supplemental-pages.mjs';

const projects = JSON.parse(readFileSync('project-data.json', 'utf8'));
const contact = JSON.parse(readFileSync('contact-data.json', 'utf8'));
const selected = ['porsche-911-gt3-rs', 'okoshko', 'rusjet', 'hse-coffee', 'one-zaabeel', 'last-wind'];
const categories = { beauty: 'Веб и графика', business: 'Продукты', experiments: 'Эксперименты' };
const esc = value => String(value).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const external = 'target="_blank" rel="noopener noreferrer"';
const arrow = (size = 19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const down = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2v15m-6-6 6 6 6-6" stroke="currentColor" stroke-width="1.25"/></svg>`;
const ring = `<svg class="brand-mark" viewBox="0 0 26 26" width="26" height="26" fill="none" aria-hidden="true"><path d="M2 5h4l7 16h-4L2 5Zm17 0h5l-8 16-2-5 5-11Z" fill="currentColor"/><circle cx="13" cy="7" r="2" fill="currentColor"/></svg>`;
const bySlug = new Map(projects.map(project => [project.slug, project]));
const order = [...new Set([...selected.map(slug => bySlug.get(slug)), ...projects])];
const see = (project, base = '') => base + 'projects/' + project.slug + '.html';
const contactHref = esc(contact.telegramUrl);
const para = values => values.map(value => `<p>${esc(value)}</p>`).join('');
const n = String(projects.length);
for (const project of order) {
  if (!project || !directions[project.slug] || !categories[project.category]) throw Error('Missing art direction or category');
}

function head(title, description, base = '', url = '', poster = '', home = false) {
  const fullTitle = title === 'Портфолио' ? 'Валерий Чарыгин — дизайн и разработка' : title + ' — Валерий Чарыгин';
  const site = 'https://valorininfo.online/';
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#111310">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${site}${esc(url)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
${poster ? `<meta property="og:image" content="${site}assets/${esc(poster)}">` : ''}
<link rel="icon" href="${base}icon.svg" type="image/svg+xml">
<link rel="preload" href="${base}assets/manrope-regular.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="${base}portfolio.css?v=8">
<script defer src="${base}portfolio.js?v=8"></script>
${home ? '<script type="module" src="portfolio-object.js?v=8"></script>' : ''}
</head>`;
}

function header(base = '', active = 'home') {
  const home = active==='home', work = active==='work';
  return `<a class="skip" href="#main-content">К содержанию</a>
<div class="read-progress" aria-hidden="true"></div>
<header class="site-head shell">
  <a class="brand" href="${base}index.html" aria-label="Valorin, главная">${ring}<span>VALORIN</span></a>
  <nav class="head-links" aria-label="Главная навигация">
    <a href="${work?'#catalog':base+'work.html'}"${work?' aria-current="page"':''}>Проекты</a>
    <a href="${base}about.html"${active==='about'?' aria-current="page"':''}>Обо мне</a>
    <a class="head-contact" href="${home?'#contact':base+'index.html#contact'}">Контакт ${arrow(13)}</a>
  </nav>
</header>`;
}

function footer(base = '') {
  return `<footer class="site-end paper"><div class="shell footer-row">
  <a class="brand" href="${base}index.html" aria-label="Valorin, главная">${ring}<span>VALORIN</span></a>
  <a href="${base}credits.html">Материалы и авторство</a>
  <a href="${contactHref}" ${external}>Telegram</a>
  <a href="#top">Наверх</a>
</div></footer>`;
}
const telegram = label => `<a class="pill" href="${contactHref}" ${external}><span>${esc(label)}</span>${arrow()}</a>`;
const tags = project => `<ul class="tags" aria-label="Технологии">${project.stack.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;

function feature(project, i) {
  const { d, surface } = kit(project, esc, '');
  return `<article id="cine-${project.slug}" class="feature-item" data-feature="${project.slug}">
  <a class="feature-link" href="${see(project)}" style="--art-accent:${d.color};--art-ink:${d.ink}">
    <div class="feature-view" data-reveal data-parallax>${surface(i===0)}<span class="feature-arrow" aria-hidden="true">${arrow(27)}</span></div>
    <div class="feature-caption">
      <div><p class="meta">${esc(d.label)}</p><h3>${esc(project.name)}</h3></div>
      <p>${esc(d.hook)}</p>
    </div>
  </a>
</article>`;
}

function projectTile(project, i) {
  const { d, surface } = kit(project, esc, '');
  return `<article class="catalog-card" id="work-${project.slug}" data-card="${project.slug}" data-category="${project.category}">
    <a href="${see(project)}" class="tile-link">
      <div class="tile-picture" data-parallax>${surface(i<2)}<span class="tile-arrow" aria-hidden="true">${arrow(23)}</span></div>
      <div class="tile-meta"><p class="meta">${esc(d.label)}</p><h2>${esc(project.name)}</h2><p>${esc(d.hook)}</p></div>
    </a>
  </article>`;
}

const home = `${head('Портфолио', 'Валерий Чарыгин. Дизайн и разработка интерактивных сайтов, веб-сервисов и приложений.', '', '', 'gt3rs-track.webp', true)}
<body class="home" id="top">${header()}
<main id="main-content">
  <section class="hero shell" aria-labelledby="hero-title">
    <div class="hero-stage" aria-hidden="true">
      <div class="hero-glow"></div><div class="fallback-loop"><i></i><i></i><i></i></div>
      <canvas id="portfolio-object"></canvas>
      <span class="art-corner top-left"></span><span class="art-corner bottom-right"></span>
    </div>
    <div class="hero-copy">
      <p class="meta hero-label"><span></span> Дизайн и разработка</p>
      <h1 id="hero-title"><span><span>Валерий</span></span><span><span>Чарыгин<span class="hero-dot">.</span></span></span></h1>
      <p class="hero-intro">Интерактивные сайты, веб-сервисы<br class="desk-break"> и приложения для Telegram.</p>
      <a class="pill primary" href="#selected"><span>Смотреть работы</span>${down}</a>
    </div>
    <div class="hero-base"><span>Портфолио</span><a href="work.html">${n} проектов ${arrow(13)}</a><button type="button" class="motion-control" data-motion-control hidden aria-pressed="false">Пауза анимации</button></div>
  </section>
  <section class="selected paper" id="selected" aria-labelledby="selected-title">
    <div class="shell selected-main">
      <div class="feature-index">
        <p class="meta"><span class="index-square"></span> Портфолио</p>
        <h2 id="selected-title">Избранные<br>работы<span class="accent-period">.</span></h2>
        <nav class="feature-nav" aria-label="Избранные работы">${selected.map(slug=>{
          const p=bySlug.get(slug);
          return `<a href="#cine-${slug}" data-feature-link="${slug}"><span>${esc(p.name)}</span><i></i></a>`;
        }).join('')}</nav>
        <a class="text-arrow" href="work.html">Все ${n} проектов ${arrow(16)}</a>
      </div>
      <div class="feature-list">${selected.map((slug,i)=>feature(bySlug.get(slug),i)).join('')}</div>
    </div>
  </section>
  <section class="about-strip shell" id="profile" aria-labelledby="profile-title">
    <p class="meta">Обо мне</p>
    <div><h2 id="profile-title" data-reveal>От интерфейса<br>до запуска.</h2><p>Учусь на бизнес-информатике в НИУ ВШЭ. Собираю сервисы целиком, от интерфейса и анимации до API и публикации. В команде развиваю <a class="prose-link" href="projects/lektoriy.html">Лекторий</a> — приложение для учебных материалов и конспектов.</p><a class="text-arrow" href="about.html">Опыт и технологии ${arrow(16)}</a></div>
  </section>
  <section class="contact-strip" id="contact"><div class="shell contact-content">
    <h2 data-reveal>Обсудим<br>проект?</h2>${telegram('@'+contact.telegramUsername)}
  </div></section>
</main>${footer()}</body></html>`;

const catalog = `${head('Все проекты','Мои интерактивные сайты, сервисы, приложения и эксперименты.','','work.html','gt3rs-track.webp')}
<body id="top" class="work">${header('', 'work')}
<main id="main-content" class="paper">
  <section class="shell work-lead" id="catalog">
    
    <h1>Все проекты<sup>${n}</sup></h1>
    <div class="work-filters" aria-label="Фильтр по направлению" role="group" data-filters hidden>
      <button type="button" data-filter="all" aria-pressed="true">Все <span>${n}</span></button>
      ${Object.entries(categories).map(([key,title])=>`<button type="button" id="${key}" data-filter="${key}" aria-pressed="false">${title} <span>${projects.filter(p=>p.category===key).length}</span></button>`).join('')}
    </div>
    <p class="sr" data-filter-status aria-live="polite"></p>
  </section>
  <div class="shell catalog-grid" data-catalog>${order.map(projectTile).join('\n')}</div>
  <div class="shell catalog-end">${telegram('Обсудить проект')}</div>
</main>${footer()}</body></html>`;

function study(project, art) {
  const { d, step, caption } = art;
  return `<section class="study-block" aria-labelledby="scenario-title" data-study style="--art-accent:${d.color};--art-ink:${d.ink}">
  <div class="shell study-head"><h2 id="scenario-title">${esc(d.tag)}</h2><p class="meta">${['porsche-911-gt3-rs','one-zaabeel','last-wind','rusjet'].includes(project.slug)?'Просмотр кадров':'Иллюстрация сценария'}</p></div>
  <div class="shell study-layout">
    <div class="study-controls" data-study-controls hidden>
      <div class="study-buttons" role="group" aria-label="Выбрать шаг">
        ${d.modes.map((mode,i)=>`<button type="button" data-step="${i}" aria-pressed="${i===0}" aria-controls="study-${i}"><span>${i+1}</span>${esc(mode)}${arrow(16)}</button>`).join('')}
      </div>
    </div>
    <div class="study-scenes">${d.modes.map((mode,i)=>`<figure id="study-${i}" class="study-frame" data-frame="${i}">
      <div class="study-media art" data-art="${project.slug}" data-shot="${i}">${step(i)}</div>
      <figcaption><strong>${esc(mode)}</strong><span>${esc(caption(i))}</span></figcaption>
    </figure>`).join('')}</div>
  </div>
</section>`;
}

function casePage(project, i) {
  const base = '../', art = kit(project, esc, base);
  const { d, surface, illustrative } = art;
  const next = order[(i+1)%order.length];
  const desc = project.summary;
  return `${head(project.name,desc,base,see(project),project.image)}
<body class="case" id="top" style="--case-accent:${d.color}">
${header(base,'case')}
<main id="main-content">
  <section class="shell case-lead">
    <div class="case-breadcrumb"><a href="../work.html">Все проекты</a><p class="meta">${esc(d.label)}</p></div>
    <div class="case-heading"><h1>${esc(project.name)}</h1><p>${esc(desc)}</p></div>
    <div class="case-actions">
      ${project.demo?`<a class="pill primary" href="${esc(project.demo)}" ${external}><span>${esc(project.demoLabel)}</span>${arrow()}</a>`:''}
      <a class="text-arrow" href="#case-story">О проекте ${down}</a>
    </div>
    <figure class="case-art" data-hero-image>${surface(true)}<figcaption>${esc(illustrative?'Графическая иллюстрация сценария проекта.':project.imageCaption)}</figcaption></figure>
  </section>
  <div class="paper case-paper" id="case-story">
    <div class="shell case-information">
      <section class="case-row" aria-labelledby="task-title">
        <h2 id="task-title">Задача</h2><div class="case-prose">${para(project.task)}</div>
      </section>
      <section class="case-row" aria-labelledby="build-title">
        <h2 id="build-title">Как устроено</h2><div class="case-prose">${para(project.architecture)}${tags(project)}</div>
      </section>
    </div>
    ${study(project, art)}
    <div class="shell case-information">
      <section class="case-row features" aria-labelledby="features-title">
        <h2 id="features-title">Возможности</h2>
        <div class="feature-notes">${project.features.map(feature=>`<article data-reveal><h3>${esc(feature.title)}</h3><p>${esc(feature.text)}</p></article>`).join('')}</div>
      </section>
      <section class="case-row status" aria-labelledby="status-title">
        <h2 id="status-title">Статус</h2><div class="case-prose"><p>${esc(project.status)}</p></div>
      </section>
    </div>
  </div>
  <a class="next-work shell" href="${next.slug}.html" aria-label="Следующий проект: ${esc(next.name)}">
    <div><p class="meta">Следующий проект</p><strong>${esc(next.name)}</strong></div><span class="next-arrow">${arrow(40)}</span>
  </a>
</main>
${footer(base)}</body></html>`;
}

const { about, credits } = supplementalPages({
  head:(title,desc)=>head(title,desc,'',title==='Обо мне'?'about.html':'credits.html'),
  header:active=>header('',active||'credits'), footer:()=>footer(),
  n, contact, external, escapeHtml:esc,
  contactActions:()=>`<div class="contact-actions">${telegram('Написать в Telegram')}</div>`
});
mkdirSync('dist/projects', { recursive:true });
for (const [file,page] of Object.entries({index:home,work:catalog,about,credits})) writeFileSync(`dist/${file}.html`, page+'\n');
for (const [i,project] of order.entries()) writeFileSync(`dist/projects/${project.slug}.html`, casePage(project,i)+'\n');
console.log(`Generated ${order.length} project cases, home, catalog, biography and credits.`);
