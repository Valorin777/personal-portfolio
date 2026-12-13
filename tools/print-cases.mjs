import { editions } from './print-archive.mjs';

const folio = n => String(n).padStart(2, '0');
const move = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 12H21M13 4l8 8-8 8"/></svg>';
const photoSlugs = new Set(['porsche-911-gt3-rs', 'one-zaabeel', 'last-wind', 'rusjet']);

function study(project, art, esc) {
  const { d, step, caption } = art;
  return `<section class="pc-contact-sheet" id="frames" aria-labelledby="scenario-title" data-study style="--art-accent:${d.color};--art-ink:${d.ink}">
    <div class="shell pc-spread">
      <div class="pc-spine">
        <p class="pc-mono">${photoSlugs.has(project.slug) ? 'Кадры проекта' : 'Иллюстрация сценария'}</p>
        <h2 id="scenario-title">${esc(d.tag)}</h2>
        <div class="pc-controls" data-study-controls hidden>
          <div class="pc-steps" role="group" aria-label="Выбрать кадр">
          ${d.modes.map((mode, i) => `<button type="button" data-step="${i}" aria-pressed="${i === 0}" aria-controls="study-${i}"><span class="pc-mono" aria-hidden="true">${folio(i+1)}</span><span>${esc(mode)}</span>${move}</button>`).join('')}
          </div>
          <div class="pc-pager">
            <button type="button" data-skip="-1" aria-label="Предыдущий кадр">${move}</button>
            <button type="button" data-skip="1" aria-label="Следующий кадр">${move}</button>
          </div>
        </div>
      </div>
      <div class="pc-frames" aria-live="polite">
        ${d.modes.map((mode, i) => `<figure id="study-${i}" class="pc-frame" data-frame="${i}">
          <div class="study-media art" data-art="${project.slug}" data-shot="${i}">${step(i)}</div>
          <figcaption><span class="pc-mono">${folio(i+1)} / 03</span><span><strong class="sr">${esc(mode)}. </strong>${esc(caption(i))}</span></figcaption>
        </figure>`).join('')}
      </div>
    </div>
  </section>`;
}

export function printCase(project, i, ctx) {
  const {head, header, footer, esc, see, order, kit, para, tags, external, arrow, down} = ctx;
  const base = '../', art = kit(project, esc, base);
  const { d, surface, illustrative } = art;
  const nextIndex = (i+1) % order.length;
  const next = order[nextIndex];
  const nextArt = kit(next, esc, base);
  const titleScale = ({
    'porsche-911-gt3-rs': 8.15, latelier: 7.7, 'glavny-geroy': 8.85,
    sochi: 9.9, 'vlados-quiz': 7.45, 'freelance-bot': 9.8,
    faithoverfear: 9.3
  })[project.slug] || 10.1;
  const launch = project.demo
    ? `<a class="pc-cta" href="${esc(project.demo)}" ${external}><span>${esc(project.demoLabel)}</span>${arrow(23)}</a>`
    : '';
  return `${head(project.name,project.summary,base,see(project),project.image)}
<body class="case print-case" id="top">
${header(base,'case')}
<main class="pc-main" id="main-content">
  <article aria-labelledby="pc-name">
    <div class="shell">
      <div class="pc-topline pc-mono">
        <a href="../work.html" aria-label="Все проекты">${move} Все проекты</a>
        <span>${esc(d.label)}</span>
        <span class="pc-count"><b>${folio(i+1)}</b> / ${folio(order.length)}</span>
      </div>
      <div class="pc-mast">
        <h1 id="pc-name" style="--pc-size:${titleScale}vw">${esc(project.name)}</h1>
        ${launch || `<a class="pc-cta" href="#frames"><span>Посмотреть сценарий</span>${down}</a>`}
      </div>
      <figure class="pc-photo" data-hero-image>
        <div class="pc-window">${editions[project.slug]?.() ?? surface(true)}</div>
        <figcaption>
          <a href="#case-story" class="pc-mono">О проекте ${down}</a>
          <span>${esc(illustrative ? 'Графическая иллюстрация сценария проекта.' : project.imageCaption)}</span>
        </figcaption>
      </figure>
    </div>
    <div id="case-story" class="shell pc-overview">
      <aside class="pc-guide" aria-label="Разделы проекта">
        <nav class="pc-nav pc-mono" aria-label="В этом проекте">
          <a href="#case-story">Задача</a>
          <a href="#build">Как устроено</a>
          <a href="#frames">${esc(d.tag)}</a>
          <a href="#features">Возможности</a>
          <a href="#status">Статус</a>
        </nav>
      </aside>
      <div class="pc-story">
        <p class="pc-intro">${esc(project.summary)}</p>
        <section class="pc-essay" aria-labelledby="task-title">
          <h2 id="task-title">Задача</h2><div class="pc-copy">${para(project.task)}</div>
        </section>
        <section id="build" class="pc-essay" aria-labelledby="build-title">
          <h2 id="build-title">Как устроено</h2><div class="pc-copy">${para(project.architecture)}${tags(project)}</div>
        </section>
      </div>
    </div>
    ${study(project, art, esc)}
    <div class="shell">
      <section id="features" class="pc-features" aria-labelledby="features-title">
        <h2 id="features-title">Возможности</h2>
        <div class="pc-list">
        ${project.features.map((feature, j) => `<div class="pc-detail">
          <span class="pc-mono" aria-hidden="true">${folio(j+1)}</span>
          <h3>${esc(feature.title)}</h3><p>${esc(feature.text)}</p>
        </div>`).join('')}
        </div>
      </section>
      <section id="status" class="pc-status" aria-labelledby="status-title">
        <h2 id="status-title">Статус</h2>
        <div class="pc-copy"><p>${esc(project.status)}</p>${launch}</div>
      </section>
    </div>
  </article>
  <a class="pc-next shell" href="${next.slug}.html" aria-label="Следующий проект: ${esc(next.name)}">
    <div class="pc-mono"><span>Следующий проект</span><span>${folio(nextIndex+1)} / ${folio(order.length)}</span></div>
    <div class="pc-next-line">
      <div class="pc-next-art" aria-hidden="true">${editions[next.slug]?.() ?? nextArt.surface(false)}</div>
      <strong>${esc(next.name)}</strong>${move}
    </div>
  </a>
</main>
${footer(base)}</body></html>`;
}
