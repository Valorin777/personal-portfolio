// Original two-ink plates for projects without a photograph. No SVG IDs, so
// the same drawing can be projected into the index without fragment conflicts.
const series = (length, draw) => Array.from({length}, (_,i) => draw(i)).join('');
const plate = (paper, ink, drawing) => `<div class="art pa-print" style="background:${paper};color:${ink}" aria-hidden="true"><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" fill="currentColor">${drawing}</svg></div>`;
export const editions = {
  'hse-coffee': () => plate('#292422','#e3c9a8',
    `<g transform="translate(446 257)"><g class="pa-turn">${series(60, i =>
      `<path transform="rotate(${i*6})" d="M-1 -294h${i%5 ? 2:9}v${i%5 ? 63:120}H-1z"/>`)}</g>
      <path d="M-10 5V-141H10V-9H202V5Z" transform="rotate(-45)"/>
      <circle r="12"/><circle r="4" fill="#292422"/></g>
      <text x="50" y="406" font-family="Helvetica Neue,Arial,sans-serif" font-size="122" font-weight="700" letter-spacing="-8" fill="#fffdf3">10:30</text>`),
  latelier: () => plate('#213628','#d1dca7',
    `<g transform="translate(476 512) rotate(25)"><path d="M0 0V-560" fill="none" stroke="currentColor" stroke-width="1.5"/>
      ${series(8,i=>`<g transform="translate(0 ${-i*64}) scale(${i%2 ? 1:-1} 1)"><path class="pa-leaf" style="--j:${i}" d="M0 0Q0 -176 175 -242Q162 -46 0 0M3 -6L157 -217" fill="none" stroke="currentColor" stroke-width="1.5"/></g>`)}</g>
      <text x="95" y="397" font-size="428" font-style="italic" font-family="Times New Roman,serif" fill="#f3f2d5" letter-spacing="-20">L’</text>`),
  'freelance-bot': () => plate('#153fff','#f6f5f0',
    `<g fill="none" stroke="currentColor" stroke-width="13">${series(9,i=>`<path class="pa-route" pathLength="1" style="--j:${i}" d="M-40 ${i*70-30}H140C320 ${i*70-30} 267 250 490 250H619"/>`)}
      <path d="M500 130L620 250 500 370"/></g>`),
  lektoriy: () => plate('#c4d2d3','#14262d',
    `<g>${series(53,i=>{
      const height=Math.round(12+365*Math.pow(Math.sin(i*.49),2)*(.5+.5*Math.cos(i*.22)));
      return `<rect class="pa-voice" style="--j:${i}" x="${i*16-14}" y="${250-height/2}" width="9" height="${height}"/>`;
    })}</g>`),
  'vlados-quiz': () => plate('#26212c','#ece8df',
    `<g font-family="Times New Roman,serif" font-size="545" font-style="italic" text-anchor="middle" stroke="currentColor" stroke-width="1.5">${series(6,i=>`<text class="pa-type" style="--j:${i}" x="${i*53+232}" y="425" fill="${i===5?'currentColor':'none'}">?</text>`)}</g>`),
  'focus-plus': () => plate('#dbd5c7','#20201b',
    `<g fill="none" stroke="currentColor" stroke-width="5">${series(2,side=>`<g class="pa-cross" style="--shift:${side ? -85:85}px">${series(17,i=>`<circle cx="${side?527:273}" cy="250" r="${i*15+54}"/>`)}</g>`)}</g>
      <path fill="#153fff" d="M380 178h40v52h52v40h-52v52h-40v-52h-52v-40h52Z"/>`),
  'b2-sprint': () => plate('#cfd598','#1b281b',
    `<g transform="skewX(-11)" font-family="Helvetica Neue,Arial,sans-serif" font-size="364" font-weight="700" letter-spacing="-30">${series(5,i=>`<text class="pa-type" style="--j:${i}" stroke="currentColor" stroke-width="2" x="${122+i*28}" y="381" fill="${i===4?'currentColor':'none'}">B2</text>`)}</g>`)
};

export function printArchive({head,header,footer,esc,see,order,kit,n,categories,projects,arrow,telegram}) {
  const tile = (project,i) => {
    const { d, surface } = kit(project,esc,'');
    const serial = String(i+1).padStart(2,'0');
    return `<article id="work-${project.slug}" data-card="${project.slug}" data-category="${project.category}" class="pa-entry">
      <a class="pa-link tile-link" href="${see(project)}" aria-labelledby="pa-title-${serial}" aria-describedby="pa-sub-${serial}">
        <div class="pa-window" data-parallax>${editions[project.slug]?.() ?? surface(i<2)}</div>
        <span class="pa-number" aria-hidden="true">${serial}</span>
        <h2 id="pa-title-${serial}">${esc(project.name)}</h2>
        <p class="pa-sub" id="pa-sub-${serial}">${esc(d.hook)}</p>
        <p class="pa-kind">${esc(d.label)}</p>
        <span class="pa-arrow" aria-hidden="true">${arrow(28)}</span>
      </a>
    </article>`;
  };
  return `${head('Проекты','Мои интерактивные сайты, приложения и эксперименты.','','work.html','gt3rs-track.webp')}
<body id="top" class="work">${header('', 'work')}
<main id="main-content" class="paper pa-main">
  <div class="shell" id="catalog">
    <div class="pa-lead">
      <h1>Проекты<sup aria-hidden="true">(${n})</sup></h1>
      <div role="group" aria-label="Вид каталога" class="pa-modes" hidden>
        <button type="button" aria-pressed="true" data-layout="grid"><svg aria-hidden="true" viewBox="0 0 32 22" fill="currentColor"><path d="M0 0h17v10H0zM19 0h13v10H19zM0 12h13v10H0zM15 12h17v10H15z"/></svg>Сетка</button>
        <button type="button" aria-pressed="false" data-layout="index"><svg aria-hidden="true" viewBox="0 0 32 22" fill="currentColor"><path d="M0 0h32v3H0zM0 6h32v3H0zM0 13h32v3H0zM0 19h32v3H0z"/></svg>Список</button>
      </div>
    </div>
    <div class="pa-tools" aria-label="Фильтр по направлению" role="group" data-filters hidden>
      <button type="button" data-filter="all" aria-pressed="true">Все<sup>${n}</sup></button>
      ${Object.entries(categories).map(([key,title])=>`<button type="button" id="${key}" data-filter="${key}" aria-pressed="false">${esc(title)}<sup>${projects.filter(p=>p.category===key).length}</sup></button>`).join('')}
      <span class="pa-glider" aria-hidden="true"></span>
    </div>
    <p class="sr" data-filter-status aria-live="polite"></p>
    <div class="pa-layout">
      <div class="pa-plates" data-catalog>${order.map(tile).join('\n')}</div>
      <aside class="pa-proof" aria-hidden="true" hidden>
        <div class="pa-projector"></div>
        <div class="pa-caption"><span></span><p></p></div>
      </aside>
    </div>
    <div class="pa-end">${telegram('Обсудить проект')}</div>
  </div>
</main>${footer()}</body></html>`;
}
