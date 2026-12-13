// The shapes of the logotype are separate so they can be animated independently.
const letters = [
  'M0 0H29L64 74 99 0H128L78 100H49Z',
  'M92 100 143 0H174L225 100H195L158 25 139 64H166L176 84H130L122 100Z',
  'M231 0H258V77H319L331 100H231Z',
  'M376 0H421Q460 0 460 38V62Q460 100 421 100H376Q337 100 337 62V38Q337 0 376 0Z M381 23Q364 23 364 40V60Q364 77 381 77H416Q433 77 433 60V40Q433 23 416 23Z',
  'M472 100V0H555Q590 0 590 33V37Q590 61 567 66L596 100H561L535 69H508V48H551Q563 48 563 36V34Q563 22 551 22H499V100Z',
  'M604 0H631V100H604Z',
  'M645 100V0H679L741 68V0H767V100H735L671 30V100Z'
];
const signature = `<svg class="signature" viewBox="0 -2 779 104" aria-hidden="true"><g transform="translate(11 0) skewX(-6)" fill="currentColor" fill-rule="evenodd">${letters.map(l=>`<path d="${l}"/>`).join('')}</g></svg>`;
const icon = (path,size=22)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}" aria-hidden="true"><path d="${path}"/></svg>`;
const forward = icon("M3 12h18m-7-7 7 7-7 7");
const visual = {
  'porsche-911-gt3-rs': ['gt3rs-track.webp', 'gt3rs-studio.webp','Porsche 911','Поверни GT3 RS, включи DRS и послушай оппозитную шестёрку.'],
  rusjet:['v5/rusjet-dusk-poster.jpg','v5/rusjet-taxi-poster.jpg','RusJet','От перрона до взлёта. Прокрутка управляет движением самолёта в кадре.'],
  okoshko:['v5/okoshko-og.png','','Окошко','Найди свободное время у мастера и запишись в пару касаний.'],
  'one-zaabeel':['v5/one-zaabeel-link.jpg','zaabeel-gallery.jpg','One Za’abeel','Пролети между башнями Дубая и пройди по стеклянной галерее The Link.'],
  'last-wind':['v5/last-wind-field.webp','v5/last-wind-ronin.webp','Last Wind','Проведи странника через лунное поле. Скролл меняет глубину и свет сцены.'],
  orbit:['orbit-preview.jpg','','Orbit','Загляни на три вымышленные планеты с процедурным рельефом и своим звуком.']
};
const num=i=>String(i+1).padStart(2,'0');
export function flight({head,header,footer,selected,bySlug,kit,esc,see,arrow,down,n,contactHref,contact}){
 const works=selected.map(slug=>bySlug.get(slug));
 const preload=(file,alt,pre=false,cl='')=>`<img class="${cl}" src="assets/${file}" alt="${esc(alt)}" loading="${pre?'eager':'lazy'}" decoding="async" draggable="false">`;
 function cover(p,i){
   const [file,second]=visual[p.slug];
   if(p.slug==='orbit')return '<canvas id="kepler" aria-hidden="true"></canvas>'+preload(file,'Экран проекта ORBIT',false,'orb-backup');
   if(p.slug==='okoshko') return kit(p,esc,'').surface();
   const main=preload(i===0?'gt3rs-floor.webp':file,p.name,i===0,'main-shot');
   if(p.slug==='rusjet')return `${main}<video muted loop playsinline preload="none" poster="assets/${second}" src="assets/v5/rusjet-taxi.mp4" aria-hidden="true"></video>`;
   return main+(second?preload(second,'',false,'over-shot'):'');
 }
 const frame=(p,i)=>{
   const [, ,name,desc]=visual[p.slug];
   const { d }=kit(p,esc,'');
   return `<article id="cine-${p.slug}" data-film="${p.slug}" class="sequence" style="--project:${d.color}">
   <a class="seq-link" href="${see(p)}" aria-label="Открыть кейс ${esc(p.name)}">
     <div class="seq-image">${cover(p,i)}</div>
     <div class="seq-info"><div class="meta"><span>${num(i)} / 06</span>${esc(d.label)}</div>
       <h3>${esc(name)}${i===0?'<em>GT3 RS</em>':''}</h3>
       <p>${esc(desc)}</p>
       <span class="sequence-cta">Смотреть кейс ${arrow(18)}</span>
     </div>
   </a>
   </article>`;
 };
 return `${head('Портфолио','VALORIN. Валерий Чарыгин. Интерактивные сайты, 3D-миры, игры и приложения.','','','deep-space.jpg',true)}
<body class="home" id="top">${header()}
<main id="main-content">
  <div class="travel">
    <section class="cosmos" aria-labelledby="name">
      <div class="sky" aria-hidden="true"><div class="shadow-star"></div><canvas id="horizon"></canvas></div>
      <button class="eva" type="button" aria-label="Ускорить полёт" title="Ускорить полёт"><img src="assets/eva.png" alt="" draggable="false"></button>
      <div class="shell space-layout">
        <div class="intro">
          <div class="pilot"><span class="beacon"></span>Валерий Чарыгин</div>
          <h1 id="name"><span class="sr">VALORIN</span>${signature}</h1>
          <p>Делаю интерактивные сайты,<br>игры и 3D-миры.</p>
          <a href="#selected" class="launch" data-magnet><span>Смотреть работы</span>${down}</a>
        </div>
        <div class="deck">
          <div class="deck-tools">
            <button type="button" data-sound aria-pressed="false" hidden><span class="spectrum" aria-hidden="true">${[3,7,13,6,16,10,5].map((h,i)=>`<i style="--h:${h}px;--beat:${(-i*.194).toFixed(3)}s"></i>`).join('')}</span><span data-sound-text>Звук выкл</span></button>
            <span class="deck-rule"></span>
            <span class="local">МСК <time data-clock></time></span>
          </div>
          <a href="#selected" class="flight-guide" aria-label="К избранным работам"><span></span>${down}</a>
          <div class="trailer">
           <div class="trailer-aperture">${works.map((p,i)=>`<a href="${see(p)}" class="reel-chip" ${i?'hidden':''}>${preload(visual[p.slug][0],'',i===0)}<span><small>Избранное <b>${num(i)} / 06</b></small><strong>${esc(p.name)} ${arrow(13)}</strong></span></a>`).join('')}</div>
           <button type="button" data-skip aria-label="Показать следующую работу">${forward}</button>
          </div>
        </div>
      </div>
    </section>
  </div>
  <section id="selected" class="showcase" aria-label="Избранное">
    <div class="theatre">
      <div class="stage-head shell"><h2>Избранное</h2><a href="work.html">Все ${n} проектов ${arrow(15)}</a></div>
      <div class="reel">${works.map(frame).join('\n')}</div>
      <div class="timeline shell" hidden>
        <div class="reel-picker" role="group" aria-label="Выбрать проект">${works.map((p,i)=>`<button type="button" aria-label="${esc(p.name)}" aria-pressed="${!i}" data-index="${i}">${preload(visual[p.slug][0],'',i===0)}<i></i></button>`).join('')}</div>
        <div class="reel-arrows"><button type="button" aria-label="Предыдущий проект" data-delta="-1">${forward}</button><button type="button" aria-label="Следующий проект" data-delta="1">${forward}</button></div>
      </div>
    </div>
  </section>
  <div class="ribbon-cut"><a href="work.html" class="ticker" aria-label="Все ${n} проектов">${Array.from({length:6},()=>`<span aria-hidden="true">Все <em>${n}</em> проектов ${arrow(82)}</span>`).join('')}</a></div>
  <section class="lab shell" id="profile" aria-labelledby="profile-title">
    <div class="lab-copy"><p class="pilot"><span class="beacon"></span>Обо мне</p>
      <h2 id="profile-title">Валерий<br>Чарыгин</h2>
      <p class="lab-story">Мне нравится, когда от одного движения меняется целый мир. Попробуй сдвинуть звёзды в этой галактике.</p>
      <p>Учусь на бизнес-информатике в НИУ ВШЭ. Делаю 3D-сайты и приложения. Вместе с командой развиваю <a href="projects/lektoriy.html" class="prose-link">«Лекторий»</a> для разбора лекций.</p>
      <a class="text-arrow" href="about.html">Опыт и технологии ${arrow(17)}</a>
    </div>
    <div class="laboratory">
      <div class="lab-orbit"><canvas id="lab-field"></canvas></div>
      <div class="modes" role="group" aria-label="Форма частиц">${['Галактика','Узел','Монограмма'].map((name,i)=>`<button type="button" data-form="${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div>
    </div>
  </section>
  <section class="transmission" id="contact">
    <div class="rim" aria-hidden="true"><i></i></div>
    <div class="shell" data-reveal>
     <div class="pilot"><span class="beacon"></span>Telegram</div>
     <h2><a href="${contactHref}" target="_blank" rel="noopener noreferrer">Есть идея? ${arrow(105)}</a></h2>
     <div class="signal-line"><a href="${contactHref}" target="_blank" rel="noopener noreferrer">@${esc(contact.telegramUsername)}</a>
     <button hidden type="button" data-copy="@${esc(contact.telegramUsername)}" aria-label="Скопировать ник в Telegram">${icon("M9 8h11v13H9zM5 17H3V3h11v2",17)}<span aria-live="polite"></span></button></div>
    </div>
  </section>
</main>${footer()}</body></html>`;
}
