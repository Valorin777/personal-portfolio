// Tight, single-width wordmark. The AV cut, counters and legs are drawn
// explicitly so a font swap cannot change the overlap with the sculpture.
export function title() {
  const strokes = [
    'M0 3H47L79 105L110 3H155L104 148H53Z',
    'M111 148L165 3H218L272 148H226L219 124H162L155 148ZM173 90H208L191 34Z',
    'M276 3H319V111H383V148H276Z',
    'M455 0C502 0 532 29 532 75C532 121 502 151 455 151C407 151 378 121 378 75C378 29 407 0 455 0ZM455 36C434 36 422 51 422 75C422 100 434 115 455 115C476 115 488 100 488 75C488 51 476 36 455 36Z',
    'M538 3H614Q673 3 673 52Q673 85 645 95L681 148H631L602 102H581V148H538ZM581 37V69H610Q630 69 630 53Q630 37 610 37Z',
    'M685 3H728V148H685Z',
    'M739 3H783L837 83V3H879V148H837L781 67V148H739Z',
  ];
  return `<h1 aria-label="VALORIN — Валерий Чарыгин, дизайнер и разработчик"><svg class="nameplate" viewBox="0 0 879 151" preserveAspectRatio="none" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${strokes.map((d, i) => `<path style="--i:${i}" d="${d}"/>`).join('')}</svg></h1>`;
}
export function archive(order, esc, arrow) {
  const sets = [
    ['Веб-дизайн', ['orbit', 'sochi', 'faithoverfear']],
    ['Приложения', ['hse-coffee', 'latelier', 'lektoriy', 'xcelmini']],
    ['Эксперименты', ['glavny-geroy', 'b2-sprint', 'vlados-quiz', 'focus-plus', 'freelance-bot']],
  ];
  return `<section class="vault"><div class="vault-title"><h2>Ещё <em>12 работ</em></h2><a class="link" href="work.html">Весь каталог ${arrow()}</a></div>
 <div class="stacks">${sets
   .map(
     ([name, slugs], i) => `<article class="roll"><h3>${name}</h3>
 <div class="reel">${slugs
   .map((slug) => {
     const p = order.find((p) => p.slug === slug);
     return `<a href="projects/${slug}.html"><span><img loading="lazy" decoding="async" alt="" width="1280" height="800" src="assets/plates/${slug}.webp"></span><strong>${esc(p.name)} ${arrow(22)}</strong><small>${esc(p.type)}</small></a>`;
   })
   .join('')}</div></article>`,
   )
   .join('')}</div></section>`;
}
