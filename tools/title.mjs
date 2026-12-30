// Cyrillic titling drawn specifically for the opening burn.
export function title() {
  const stems = [
    [
      0,
      'M1 4L42 7L42 8Q31 10 31 16V51Q31 75 54 75Q66 75 79 66V21Q79 10 66 8V7H111V8Q98 10 98 21V111Q98 125 116 135L75 126Q79 120 79 111V71Q65 82 48 82Q12 82 12 53V17Q12 10 1 4Z',
    ],
    [
      116,
      'M-2 126Q10 123 15 110L59 0L104 111Q109 123 120 126H72Q89 123 83 109L74 85H31L22 109Q16 123 31 126ZM33 79H72L52 29Z',
    ],
    [
      240,
      'M0 7H49C111 7 110 75 47 75L38 71C78 72 83 12 45 12H32V111Q32 124 49 126H0Q13 123 13 112V20Q13 9 0 7Z',
    ],
    [
      343,
      'M0 7H46Q32 9 32 21V57C109,48 112,126 49,126H0Q13 123 13 112V21Q13 9 0 7ZM32 62V121H43C80 121 79 57 32 62ZM82 7H127Q114 9 114 21V112Q114 123 127 126H82Q95 123 95 112V21Q95 9 82 7Z',
    ],
    [478, 'M0 7H87L82 39Q79 12 58 12H32V111Q32 123 49 126H0Q13 123 13 112V21Q13 9 0 7Z'],
    [573, 'M0 7H45Q32 9 32 21V93L105 3V112Q105 123 118 126H73Q86 123 86 112V40L13 130V21Q13 9 0 7Z'],
    [
      700,
      'M0 7H45Q32 9 32 21V62H82V21Q82 9 69 7H114Q101 9 101 21V111Q101 123 121 132L70 126Q82 123 82 111V67H32V112Q32 123 45 126H0Q13 123 13 112V21Q13 9 0 7Z',
    ],
  ];
  return `<h1 aria-label="Валерий Чарыгин"><span>Валерий</span><svg class="nameplate" viewBox="0 -2 823 140" aria-hidden="true" focusable="false"><title>Чарыгин</title><defs><linearGradient y1="0%" y2="100%" x1="0%" x2="0%" id="molten"><stop stop-color="#fff5e3"/><stop offset=".44" stop-color="#ffebce"/><stop offset=".83" stop-color="#eabb8f"/><stop offset="1" stop-color="#ffcf90"/></linearGradient></defs><g fill-rule="evenodd" fill="url(#molten)">${stems.map(([x, d]) => `<path transform="translate(${x})" d="${d}"/>`).join('')}</g></svg></h1>`;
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
