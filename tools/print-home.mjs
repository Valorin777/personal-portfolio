// A custom display face. Each outline runs in its own printing pass.
const type = [
'M0 0H30L49 68L68 0H98L65 100H33Z',
'M69 100L102 0H137L171 100H141L136 82H103L98 100ZM109 61H130L119.5 24Z',
'M174 0H202V77H239V100H174Z',
'M290 -2C322 -2 342 18 342 50C342 82 322 102 290 102C258,102 238,82 238,50C238 18 258 -2 290 -2ZM290 21C275 21 267 32 267 50S275 79 290 79 313 68 313 50 305 21 290 21Z',
'M346 0H398Q435 0 435 33Q435 54 417 62L439 100H408L390 67H374V100H346ZM374 22V46H393Q407 46 407 34T393 22Z',
'M442 0H470V100H442Z',
'M476 0H504L542 55V0H569V100H542L503 44V100H476Z'
];
const signature=`<svg class="mast-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 569 104" preserveAspectRatio="none" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${[type.slice(0,2),type.slice(2,4),...type.slice(4).map(p=>[p])].map(pair=>`<g class="mast-band">${pair.map(shape=>`<g class="mast-lift"><path d="${shape}"/></g>`).join('')}</g>`).join('')}</svg>`;
const axis=`<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 16H28M17 5l11 11-11 11"/></svg>`;
const pictures=[
 ['cover-911.webp','Белый Porsche на гоночной трассе','3D и разработка'],
 ['v5/rusjet-taxi-poster.jpg','Самолёт на взлётной полосе','Сайт об авиации'],
 ['zaabeel-gallery.jpg','Стеклянная галерея The Link в Дубае','Сайт о жилом комплексе'],
 ['v5/last-wind-field.webp','Странник в лунном поле','Интерактивный фильм']
];
const folio=i=>String(i+1).padStart(2,'0');
const times=['10:00','13:30','16:00','18:30','20:00'];
const art=[
 `<div class="hours-object"><div class="hours-day"><b>Пт</b><span>18</span></div><div class="hours-stack">${times.map((time,i)=>`<span style="--j:${i}">${time}</span>`).join('')}</div>
  <div class="hours-footer"><span>Консультация</span><span>60 мин</span></div></div>`,
 `<div class="sound-caption"><span>Лекция 04</span><span>12:45</span></div>
  <div class="soundbars">${Array.from({length:101},(_,i)=>`<i style="--h:${(6+((1+Math.sin(i*.155))*.3+(1+Math.sin(i*.31))*.15)*(36+Math.sin(32*i)*24+Math.cos(3*i)*28)).toFixed(1)}%;--d:${(-.03*i).toFixed(2)}s"></i>`).join('')}</div>
  <span class="sound-needle"></span><strong>Лекторий</strong>`,
 `<div class="sprint-print">${['B2','B2','B2','B2','B2','B2','B2'].map((m,i)=>`<span style="--j:${i}">${m}</span>`).join('')}</div><div class="sprint-tag"><b>Sprint</b><span>01 — 07</span></div>`
];
const notes=[
 ['Онлайн-запись','Мастер публикует свободные часы. Клиент выбирает услугу и время, подтверждение приходит в Telegram.'],
 ['Учебное приложение','С однокурсником делаем приложение для студентов. Из аудиозаписи лекции оно собирает конспект и сохраняет его в тетрадь по предмету.'],
 ['Тренажёр английского','Собрал недельный курс для уровня B2. Первая диагностика определяет, какие темы стоит повторить в следующих занятиях.']
];

export function printHome({head,header,footer,order,esc,see,n,arrow,down}) {
 const highlights=order.slice(0,4).map((item,i)=>{
   const [file,alt,field]=pictures[i];
   return `<article class="proof" data-proof="${i}"${i?' hidden':''}>
    <a class="proof-link" href="${see(item)}" draggable="false">
     <div class="proof-window">
      <picture>${i===0?'<source media="(max-width:680px) and (orientation:portrait)" srcset="assets/cover-911-vertical.webp">':''}<img src="assets/${file}" alt="${alt}" draggable="false" ${i?'loading="lazy" decoding="async"':'fetchpriority="high"'}></picture>
      ${i===1?'<video loop muted playsinline preload="none" src="assets/v5/rusjet-taxi.mp4" poster="assets/v5/rusjet-taxi-poster.jpg" aria-hidden="true"></video>':''}
      ${i===3?'<img class="wind-actor" src="assets/v5/last-wind-ronin.webp" loading="lazy" draggable="false" alt="">':''}
     </div>
     <div class="proof-caption"><span>${field}</span><h2>${esc(item.name)} ${arrow(32)}</h2></div>
    </a></article>`;
 }).join('\n');
 const products=order.slice(4,7).map((p,i)=>`<article class="product-print">
  <a class="product-plate plate-${i}" href="${see(p)}" aria-label="Открыть проект ${esc(p.name)}">
   <div class="plate-frame" aria-hidden="true">${art[i]}</div>
  </a>
  <div class="product-edition"><span class="imprint">${folio(i)} / 03</span><span class="imprint">${notes[i][0]}</span></div>
  <div class="product-blurb"><h3><a href="${see(p)}">${esc(p.name)}${arrow(42)}</a></h3><p>${notes[i][1]}</p></div>
 </article>`).join('\n');
 return `${head('Портфолио','Валерий Чарыгин. Дизайн и разработка сайтов, мобильных приложений и интерактивных 3D-проектов.','','','cover-911.webp',true)}
<body id="top" class="home">${header()}
<main id="main-content">
  <section class="cover-page shell" aria-labelledby="name">
    <h1 id="name"><span class="sr">VALORIN</span>${signature}</h1>
    <div class="mast-row">
     <p>Дизайн и разработка</p>
     <button hidden type="button" class="watch-reel" data-open-reel aria-label="Смотреть шоурил, 18 секунд"><svg aria-hidden="true" viewBox="0 0 18 18" width="18" height="18" fill="currentColor"><path d="M3 1 17 9 3 17Z"/></svg>Шоурил <span>00:18</span></button>
    </div>
    <div class="contact-print" id="selected" role="region" aria-label="Избранные проекты" aria-roledescription="Карусель">
     <div class="proofs">${highlights}</div>
     <div class="proof-tools" hidden>
      <span class="proof-num" aria-hidden="true"><b>01</b><span> / 04</span></span>
      <button type="button" data-prev aria-label="Предыдущий проект">${axis}</button>
      <button type="button" data-next aria-label="Следующий проект">${axis}</button>
     </div>
     <span role="status" aria-live="polite" class="sr" data-proof-name></span>
     <div class="proof-cursor" aria-hidden="true">${arrow(38)}</div>
    </div>
    <div class="below-photo"><span>Избранные работы</span><a href="#products">Дальше ${down}</a></div>
  </section>
  <section class="shell lead-print" aria-label="Обо мне">
   <div><h2 class="imprint">Валерий Чарыгин</h2><a href="about.html">Обо мне ${arrow(20)}</a></div>
   <div><p class="ink-sentence">Проектирую интерфейсы и пишу код. В одних проектах можно разобрать Porsche прямо в браузере. В других — записаться на занятие или превратить лекцию в конспект.</p>
   <p class="bio-note">Живу в Москве, учусь на бизнес-информатике в НИУ ВШЭ.</p></div>
  </section>
  <section id="products" class="shell products-print" aria-labelledby="p-title">
    <h2 id="p-title">Сервисы <em>и</em> приложения</h2>
    <div class="product-list">${products}</div>
  </section>
  <section class="last-spread shell" aria-labelledby="archive-title">
    <a href="work.html" class="bind-link"><h2 id="archive-title">Все проекты<sup>(${n})</sup></h2>${axis}</a>
    <div class="print-strip">
     ${[['gt3rs-wheel.webp',0],['v5/rusjet-dusk-poster.jpg',1],['zaabeel-interior.jpg',2],['v5/last-wind-field.webp',3],['sochi.jpg',order.findIndex(p=>p.slug==='sochi')],['glavny-geroy-cafe.jpg',order.findIndex(p=>p.slug==='glavny-geroy')]].map(([src,id],i)=>`<a href="${see(order[id])}" aria-label="${esc(order[id].name)}" style="--i:${i}"><img loading="lazy" src="assets/${src}" alt=""><span>${esc(order[id].name)}</span></a>`).join('')}
    </div>
  </section>
</main>${footer()}</body></html>`;
}
