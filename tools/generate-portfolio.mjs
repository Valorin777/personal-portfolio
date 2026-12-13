import { printHome } from './print-home.mjs';
import { printCase } from './print-cases.mjs';
import { printArchive } from './print-archive.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { kit, directions } from './portfolio-art.mjs';
import { supplementalPages } from './supplemental-pages.mjs';

const projects = JSON.parse(readFileSync('project-data.json', 'utf8'));
const contact = JSON.parse(readFileSync('contact-data.json', 'utf8'));
const selected = ['porsche-911-gt3-rs', 'rusjet', 'one-zaabeel', 'last-wind', 'okoshko', 'lektoriy', 'b2-sprint'];
const categories = { beauty: 'Веб и графика', business: 'Продукты', experiments: 'Эксперименты' };
const esc = value => String(value).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const external = 'target="_blank" rel="noopener noreferrer"';
const arrow = (size = 19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 18.7 5.3M6 5h13v13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const down = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2v15m-6-6 6 6 6-6" stroke="currentColor" stroke-width="1.25"/></svg>`;

const bySlug = new Map(projects.map(project => [project.slug, project]));
const order = [...new Set([...selected.map(slug => bySlug.get(slug)), ...projects])];
const see = (project, base = '') => base + 'projects/' + project.slug + '.html';
const contactHref = esc(contact.telegramUrl);
const para = values => values.map(value => `<p>${esc(value)}</p>`).join('');
const n = String(projects.length);
for (const project of order) {
  if (!project || !directions[project.slug] || !categories[project.category]) throw Error('Missing art direction or category');
}


const version='11.2.2';
const sign = `<svg class="print-sign" viewBox="0 0 56 34" fill="currentColor" aria-hidden="true"><path d="M0 1h12l9 18 9-18h12L26.5 33h-11Z"/><path d="M45 1H56L40.5 33h-11Z"/></svg>`;
function head(title, description, base='', url='', poster='', home=false) {
  const fullTitle = title === 'Портфолио' ? 'VALORIN — Валерий Чарыгин' : title + ' — Валерий Чарыгин';
  const site = 'https://valorininfo.online/';
  const section=home?'home':base?'cases':url==='work.html'?'archive':'bio';
  const custom=home?['home','reel']:[section];
  const css = name => `<link rel="stylesheet" href="${base}${name}.css?v=${version}">`;
  const js = name => `<script defer src="${base}${name}.js${name.endsWith('.min')?'':'?v='+version}"></script>`;
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
<meta name="theme-color" content="#f6f5f0">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${site}${esc(url)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${site}assets/${esc(poster||'cover-911.webp')}">
<link rel="icon" href="${base}icon.svg?v=${version}" type="image/svg+xml">
${home?'<link rel="preload" href="assets/cover-911.webp" media="(min-width:681px), (orientation:landscape)" as="image" fetchpriority="high"><link rel="preload" href="assets/cover-911-vertical.webp" media="(max-width:680px) and (orientation:portrait)" as="image" fetchpriority="high">':''}
${['portfolio','project-motion','cuts','press',...custom.map(k=>'print-'+k)].map(css).join('\n')}
${['gsap.min','CustomEase.min','ScrollTrigger.min','SplitText.min','portfolio','cuts','press',...custom.map(k=>'print-'+k)].map(js).join('\n')}
</head>`;
}

function header(base = '', active='home') {
 const home=active==='home', work=active==='work';
 return `<a class="skip" href="#main-content">К содержанию</a>
<div class="read-progress" aria-hidden="true"></div>
<header class="site-head shell">
 <a class="press-brand brand" href="${home?'#top':base+'index.html'}" aria-label="Valorin, главная">${sign}<span>Валерий Чарыгин</span></a>
 <div class="city-time" hidden>Москва <time data-city></time></div>
 <nav class="head-links" aria-label="Главная навигация">
   <a href="${work?'#catalog':base+'work.html'}"${work?' aria-current="page"':''}>Проекты<sup>${n}</sup></a>
   <a href="${base}about.html"${active==='about'?' aria-current="page"':''}>Обо мне</a>
 </nav>
 <div class="press-actions"><button type="button" class="motion-control" data-motion-control hidden aria-pressed="false" aria-label="Пауза анимации"><i></i><i></i></button>
 <a class="head-contact" href="#contact">Связаться ${arrow(18)}</a></div>
</header>`;
}

function footer(base='') {
 return `<footer id="contact" class="site-end">
 <div class="shell">
  <div class="press-call">
   <span>Связаться со мной</span>
   <a class="press-mail" href="${contactHref}" ${external}>@${esc(contact.telegramUsername)}</a>
   <button type="button" hidden class="press-copy" data-copy="${contactHref}">Скопировать ссылку</button>
   <span role="status" class="sr"></span>
  </div>
  <a class="press-telegram" href="${contactHref}" ${external}><span>Telegram</span>${arrow(150)}</a>
  <div class="press-bottom">
   <a class="press-stamp" href="${base}index.html" aria-label="Valorin, главная">${sign} © VALORIN 2026</a>
   <a href="${base}credits.html">Материалы и авторство</a>
   <a href="#top">Наверх ${down}</a>
  </div>
 </div>
</footer>`;
}
const telegram = label => `<a class="pill" href="${contactHref}" ${external}><span>${esc(label)}</span>${arrow()}</a>`;
const tags = project => `<ul class="tags" aria-label="Технологии">${project.stack.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;

const ctx={head,header,footer,esc,see,order,kit,para,tags,external,arrow,down,n,categories,projects,telegram,bySlug,contact,sign};
const home = printHome(ctx);
const catalog = printArchive(ctx);
const { about, credits } = supplementalPages({
  head:(title,desc)=>head(title,desc,'',title==='Обо мне'?'about.html':'credits.html'),
  header:active=>header('',active||'credits'), footer:()=>footer(),
  n, contact, external, escapeHtml:esc,
  contactActions:()=>`<div class="contact-actions">${telegram('Написать в Telegram')}</div>`
});
mkdirSync('dist/projects', { recursive:true });
for (const [file,page] of Object.entries({index:home,work:catalog,about,credits})) writeFileSync(`dist/${file}.html`, page+'\n');
for (const [i,project] of order.entries()) writeFileSync(`dist/projects/${project.slug}.html`, printCase(project,i,ctx)+'\n');
console.log(`Generated ${order.length} project cases, home, catalog, biography and credits.`);
