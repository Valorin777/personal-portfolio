// The shapes of the logotype are separate so they can be animated independently.
const letters = [
 'M0 0H22L48 76 74 0H95L59 100H36Z',
 'M74 100 111 0H136L174 100H151L144 80H102L95 100Z M108 63H138L123 20Z',
 'M178 0H199V82H246V100H178Z',
 'M289 -2C319 -2 338 19 338 50S319 102 289 102 240 81 240 50 259 -2 289 -2ZM289 16C271 16 262 30 262 50S271 84 289 84 316 70 316 50 307 16 289 16Z',
 'M346 100V0H390Q426 0 426 32Q426 54 407 61L430 100H406L386 65H367V100Z M367 17V48H388Q405 48 405 32.5T388 17Z',
 'M436 0H457V100H436Z',
 'M470 100V0H492L535 67V0H555V100H534L490 33V100Z'
];
const signature = `<svg class="signature" viewBox="0 -3 555 106" aria-hidden="true"><g fill="currentColor" fill-rule="evenodd">${letters.map(l=>`<path d="${l}"/>`).join('')}</g></svg>`;
const icon = (path,size=22)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}" aria-hidden="true"><path d="${path}"/></svg>`;
const forward = icon("M3 12h18m-7-7 7 7-7 7");
const visual = {
  'porsche-911-gt3-rs': ['gt3rs-track.webp', 'gt3rs-studio.webp','Porsche 911','Интерактивная студия с круговым обзором, разборкой кузова и звуком двигателя.'],
  rusjet:['v5/rusjet-dusk-poster.jpg','v5/rusjet-taxi-poster.jpg','RusJet','От перрона до взлёта. Прокрутка управляет движением самолёта в кадре.'],
  okoshko:['v5/okoshko-og.png','','Окошко','Онлайн-запись к частным специалистам. От выбора услуги до подтверждения в Telegram.'],
  'one-zaabeel':['v5/one-zaabeel-link.jpg','zaabeel-gallery.jpg','One Za’abeel','Маршрут между двумя башнями Дубая, от панорамы города до галереи The Link.'],
  'last-wind':['v5/last-wind-field.webp','v5/last-wind-ronin.webp','Last Wind','Одинокий путник в лунном поле. Прокрутка управляет камерой, ветром и светом.'],
  orbit:['orbit-preview.jpg','','Orbit','Три вымышленные планеты. Ландшафт, атмосфера и звук создаются в браузере.']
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
       <span class="sequence-cta">Открыть проект ${arrow(18)}</span>
     </div>
   </a>
   </article>`;
 };
 return `${head('Портфолио','VALORIN. Валерий Чарыгин. Дизайн и разработка интерактивных сайтов, 3D-графики и приложений.','','','deep-space.jpg',true)}
<body class="home" id="top">${header()}
<main id="main-content">
  <button type="button" class="silence" hidden aria-label="Выключить звук"><span class="spectrum" aria-hidden="true">${[4,10,16,8,13,6].map((h,i)=>`<i style="--h:${h}px;--beat:-${i*91}ms"></i>`).join('')}</span></button>
  <div class="travel">
    <section class="cosmos" aria-labelledby="name">
      <div class="sky" aria-hidden="true"><div class="shadow-star"></div><canvas id="horizon"></canvas></div>
      <button class="gravity" type="button" aria-label="Ускорить вращение диска"><span aria-hidden="true"><i></i><i></i></span></button>
      <div class="shell space-layout">
        <div class="intro">
          <div class="pilot"><span class="name-rule"></span>Валерий Чарыгин</div>
          <h1 id="name"><span class="sr">VALORIN</span>${signature}</h1>
          <p>Проектирую сайты и приложения.<br>Создаю интерактивную 3D-графику.</p>
          <a href="#selected" class="launch" data-magnet><span>Смотреть работы</span><i>${down}</i></a>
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
  <section class="archive shell" aria-label="Архив проектов">
    <div class="archive-strip">
      ${['sochi','last-wind','rusjet','porsche-911-gt3-rs','one-zaabeel','glavny-geroy','orbit'].map((slug,i)=>{
        const p=bySlug.get(slug);
        const src=slug==='last-wind'?'v5/last-wind-field.webp':slug==='one-zaabeel'?'zaabeel-gallery.jpg':slug==='rusjet'?'v5/rusjet-dusk-poster.jpg':p.image;
        return `<a href="${see(p)}" class="archive-cell" aria-label="${esc(p.name)}" data-work="${slug}"><div>${preload(src,'')}<span>${esc(p.name)}</span></div></a>`;
      }).join('')}
    </div>
    <a class="archive-open" href="work.html"><span>Все проекты<sup>${n}</sup></span>${arrow(83)}</a>
  </section>
  <section class="lab shell" id="profile" aria-labelledby="profile-title">
    <div class="lab-copy"><p class="pilot"><span class="name-rule"></span>Обо мне</p>
      <h2 id="profile-title">Валерий<br>Чарыгин</h2>
      <p class="lab-story">Сам проектирую интерфейс, пишу код и довожу проект до запуска.</p>
      <p>Учусь на бизнес-информатике в НИУ ВШЭ. Разработал сервис записи <a href="projects/okoshko.html" class="prose-link">«Окошко»</a>. Вместе с командой делаю <a href="projects/lektoriy.html" class="prose-link">«Лекторий»</a>, который превращает аудиозаписи лекций в конспекты.</p>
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
     <div class="pilot"><span class="name-rule"></span>Telegram</div>
     <h2><a href="${contactHref}" target="_blank" rel="noopener noreferrer">Связаться ${arrow(105)}</a></h2>
     <div class="signal-line"><a href="${contactHref}" target="_blank" rel="noopener noreferrer">@${esc(contact.telegramUsername)}</a>
     <button hidden type="button" data-copy="@${esc(contact.telegramUsername)}" aria-label="Скопировать ник в Telegram">${icon("M9 8h11v13H9zM5 17H3V3h11v2",17)}<span aria-live="polite"></span></button></div>
    </div>
  </section>
</main>${footer()}</body></html>`;
}
