/* Enhancements for the archive, case studies and profile. No navigation interception. */
(() => {
  'use strict';
  const page = document.querySelector(':is(.work,.case,.about-page,.credits-page) main');
  if (!page) return;
  const get = (sel,node=page) => node.querySelector(sel);
  const all = (sel,node=page) => [...node.querySelectorAll(sel)];
  const root = document.documentElement;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const motion = () => !quiet.matches && !root.classList.contains('motion-paused') && !!Element.prototype.animate;
  const easing = 'cubic-bezier(.19,.95,.18,1)';
  const playing = new Set();
  function animate(node, keyframes, duration, delay=0, curve=easing) {
    if (!node || !motion()) return;
    const run = node.animate(keyframes, {duration,delay,easing:curve,fill:'backwards'});
    playing.add(run);
    run.oncancel = run.onfinish = () => playing.delete(run);
    return run;
  }
  new MutationObserver(() => {
    if (!motion()) for (const run of playing) run.cancel();
  }).observe(root, {attributes:true,attributeFilter:['class']});
  const observeOnce = new IntersectionObserver(entries => {
    let count = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = entry.target;
      observeOnce.unobserve(item);
      item.classList.add('ch-entered');
      if (!motion()) continue;
      const delay = Math.min(5,count++) * 44;
      if (item.matches('.tile-picture,.case-art,.study-scenes')) {
        if (!item.closest('.ch-index')) animate(item,[
          {clipPath:'inset(12% 0 42% 0)',opacity:.46},
          {clipPath:'inset(0 0 0 0)',opacity:1}
        ],780,delay);
      } else {
        const children = all(':scope > :is(h2,h3,p,dd,dt,span,strong,div,a,button)',item);
        for (const [i,child] of children.entries()) {
          if (child.matches('.case-prose,.feature-notes,.project-references')) continue;
          const prominent = child.matches('h2,h3,strong,.all-work,.next-arrow');
          const start = prominent
            ? {clipPath:'inset(0 0 94% 0)',transform:'translate3d(0,22px,0)'}
            : {opacity:0,transform:'translate3d(0,14px,0)'};
          animate(child,[start,{opacity:1,transform:'none',clipPath:'inset(-5% -5%)'}],
            prominent?780:540,delay+49*i);
          if (child.matches('h2')) animate(get('em',child),[{opacity:0},{opacity:1}],650,delay+170);
        }
        all('li,.project-references a,.case-prose>p,.next-work strong',item).forEach((tag,i) => animate(tag,[
          {opacity:0,transform:'translate3d(0,15px,0)'},
          {opacity:1,transform:'none'}
        ],570,delay+100+Math.min(i,7)*41));
      }
    }
  },{rootMargin:'0px 0px -3% 0px'});
  const lines = '.case-row,.about-page .section:not(.about-hero),.process-row,.about-facts>div,.about-page article,.credits-content .case-section';
  for (const item of all(lines)) item.classList.add('ch-line');
  for (const item of all('.tile-picture,.tile-meta,.case-art,.case-row,.study-head,.study-buttons,.study-scenes,.about-page .section-heading,.process-row,.about-facts>div,.about-page article,.credits-content .case-section,.about-contact,.about-next,.next-work')) observeOnce.observe(item);
  for (const line of all('.ch-line.section:not(.about-contact,.about-next,.case-section)')) line.classList.add('ch-entered');
  all('.case-row h2').forEach((heading,i) => { heading.dataset.chapter = String(i+1).padStart(2,'0'); });

  // Preserve the text nodes' word breaks and the heading's accessible name.
  const title = get('h1');
  const letters = [];
  if (title && motion()) {
    const name = get('sup',title) ? 'Все проекты, показано '+get('sup',title).textContent : title.textContent;
    const text = [];
    const walker = document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement.closest('sup')) text.push(walker.currentNode);
    }
    for (const original of text) {
      const replacement = document.createDocumentFragment();
      for (const token of original.textContent.split(/(\s+)/u)) {
        if (!token.trim()) { replacement.append(token); continue; }
        const word = document.createElement('span');
        word.className = 'ch-word';
        word.setAttribute('aria-hidden','true');
        for (const glyph of token) {
          const letter = document.createElement('span');
          letter.textContent = glyph;
          letter.className = 'ch-glyph';
          word.append(letter);
          letters.push(letter);
        }
        replacement.append(word);
      }
      original.replaceWith(replacement);
    }
    title.setAttribute('aria-label',name);
    letters.forEach((letter,i) => animate(letter, [
      {transform:'perspective(460px) translate3d(0,.54em,-35px) rotateX(-42deg)',opacity:0},
      {transform:'perspective(460px) translate3d(0,0,0) rotateX(0deg)',opacity:1}
    ], 710, i * Math.min(29,370 / letters.length)));
    let last = performance.now();
    title.addEventListener('pointerenter',event => {
      if (!motion() || !mouse.matches || performance.now()-last<960) return;
      last = performance.now();
      const bounds = title.getBoundingClientRect();
      const start = letters.length * (event.clientX-bounds.left)/bounds.width;
      letters.forEach((letter,i) => animate(letter, [
        {transform:'none'},{transform:'translate3d(0,-.052em,0)',offset:.34},{transform:'none'}
      ],510, Math.abs(start-i)*21,'cubic-bezier(.39,.01,.14,1)'));
    });
  }
  all('.case-heading p,.case-actions,.about-hero .eyebrow,.about-hero-bottom .large-copy,.work-filters').forEach((element,i) =>
    animate(element,[{opacity:.12,transform:'translateY(17px)'},{opacity:1,transform:'none'}],640,180+45*i)
  );

  const catalog = get('[data-catalog]');
  const choices = get('[data-filters]');
  if (catalog && choices) {
    const cards = all('[data-card]',catalog);
    const group = document.createElement('div');
    group.className = 'ch-tools';
    choices.before(group);
    group.append(choices);
    group.insertAdjacentHTML('beforeend',
      '<div class="ch-views" role="group" aria-label="Вид каталога">'+
      '<button type="button" data-layout="grid" aria-pressed="true"><svg aria-hidden="true" viewBox="0 0 18 18" fill="currentColor"><path d="M1 1h7v7H1zm9 0h7v7h-7zM1 10h7v7H1zm9 0h7v7h-7z"/></svg>Сетка</button>'+
      '<button type="button" data-layout="index" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M1 3.5h16M1 9h16M1 14.5h16"/></svg>Список</button></div>');
    const score = document.createElement('div');
    score.className = 'ch-score';
    score.setAttribute('aria-hidden','true');
    const marks = cards.map((card,i) => {
      get('.tile-meta',card).dataset.serial = String(i+1).padStart(2,'0');
      const mark = document.createElement('i');
      mark.style.setProperty('--depth',.25+.49*Math.abs(Math.sin(i*.68-.42)));
      mark.style.transitionDelay = (i*12)+'ms';
      score.append(mark);
      animate(mark,[{transform:'scaleY(0)'},{transform:'scaleY(1)',offset:.55},{}],735,90+i*23);
      return mark;
    });
    const lead = get('.work-lead');
    lead.append(score);
    const indicate = index => marks.forEach((mark,i)=>{
      mark.classList.toggle('lead',i===index);
      mark.classList.toggle('near',index>=0 && Math.abs(i-index)===1);
    });
    lead.addEventListener('pointermove',ev=>{
      if(!mouse.matches||!motion()) return;
      const rect=lead.getBoundingClientRect();
      indicate(Math.floor((ev.clientX-rect.left)/rect.width*marks.length));
    },{passive:true});
    lead.addEventListener('pointerleave',()=>indicate(-1));
    function paintScore(key) {
      cards.forEach((card,i)=>marks[i].classList.toggle('dim',key!=='all' && card.dataset.category!==key));
    }
    for (const filter of all('[data-filter]',choices)) {
      filter.addEventListener('pointerenter',()=>paintScore(filter.dataset.filter));
      filter.addEventListener('pointerleave',()=>paintScore(get('[aria-pressed=true]',choices)?.dataset.filter||'all'));
    }
    let moving = [];
    const modes = all('[data-layout]',group);
    const count = get('h1 sup');
    function syncCount(withMotion) {
      paintScore(get('[aria-pressed=true]',choices)?.dataset.filter||'all');
      if (!count) return;
      const total = String(cards.filter(card => !card.hidden).length);
      if (count.textContent === total) return;
      count.textContent = total;
      title.setAttribute('aria-label','Все проекты, показано '+total);
      if (withMotion) animate(count,[{transform:'translateY(.55em)',opacity:.1},{transform:'none',opacity:1}],375);
    }
    function stopSwitch() {
      moving.forEach(run => run?.cancel());
      moving = [];
    }
    function switchView(layout,withMotion) {
      stopSwitch();
      const list = layout === 'index';
      const visible = cards.filter(el => !el.hidden && el.getBoundingClientRect().top < innerHeight*1.25);
      const positions = visible.map(card=>get('h2',card).getBoundingClientRect());
      catalog.classList.toggle('ch-index',list);
      for (const mode of modes) mode.setAttribute('aria-pressed',String(mode.dataset.layout === layout));
      if (!withMotion || !motion()) return;
      const finish = visible.map(card=>get('h2',card).getBoundingClientRect());
      visible.forEach((card,i) => {
        const before = positions[i], after = finish[i];
        if (after.top>innerHeight*1.5) return;
        const heading = get('h2',card);
        moving.push(animate(heading,[
          {transform:'translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px)',opacity:.36},
          {transform:'translate(0,0)',opacity:1}
        ],495,i*32));
      });
      all('.tile-picture',catalog).forEach(shot => {
        if (!list && shot.getBoundingClientRect().top<innerHeight*1.35) {
          moving.push(animate(shot,[{clipPath:'inset(42% 0 58% 0)'},{clipPath:'inset(0 0 0 0)'}],590));
        }
      });
    }
    for (const button of modes) button.addEventListener('click',() => {
      if (button.getAttribute('aria-pressed')==='true') return;
      switchView(button.dataset.layout,true);
      try { sessionStorage.setItem('valorin-archive-layout',button.dataset.layout); } catch {}
    });
    choices.addEventListener('click',() => { stopSwitch(); syncCount(true); });
    syncCount(false);
    try { if (sessionStorage.getItem('valorin-archive-layout')==='index') switchView('index',false); } catch {}
    let tracking = 0;
    catalog.addEventListener('pointermove',event => {
      if (tracking || !motion() || !mouse.matches || innerWidth<901 || !catalog.classList.contains('ch-index')) return;
      const link = event.target.closest('.tile-link');
      if (!link) return;
      tracking = requestAnimationFrame(() => {
        tracking = 0;
        const rect = link.getBoundingClientRect();
        const x = (event.clientX-rect.left)/rect.width-.5;
        const y = Math.max(-1, Math.min(1, (event.clientY-rect.top)/rect.height-.5));
        const edge = Math.min(innerHeight*.44,innerWidth*.09,162);
        const center = rect.top+rect.height*.5;
        const offset = Math.max(edge-center,Math.min(innerHeight-edge-center,y*51));
        link.style.setProperty('--fx',x * rect.width * .06+'px');
        link.style.setProperty('--fy',offset+'px');
        link.style.setProperty('--bank',x * 3 +'deg');
      });
    },{passive:true});
  }

  const slides = get('[data-study]');
  if (slides) {
    const buttons = all('[data-step]',slides);
    const viewport = get('.study-scenes',slides);
    let touch;
    viewport.addEventListener('touchstart',event => {
      touch = event.touches.length===1 && !event.target.closest('video,button,a') ? event.touches[0] : null;
    },{passive:true});
    viewport.addEventListener('touchcancel',() => {touch = null;},{passive:true});
    viewport.addEventListener('touchend',event => {
      if (!touch || event.touches.length) return;
      const dx = event.changedTouches[0].clientX - touch.clientX;
      const dy = event.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx)<43 || Math.abs(dx)<1.65*Math.abs(dy)) return;
      const active = buttons.findIndex(btn=>btn.getAttribute('aria-pressed')==='true');
      buttons[(active-Math.sign(dx)+buttons.length)%buttons.length]?.click();
    },{passive:true});
    // Keep the previous frame behind the new one while it wipes into place.
    const progress = document.createElement('div');
    progress.className='ch-step-progress';
    progress.setAttribute('aria-hidden','true');
    progress.style.setProperty('--unit',100/buttons.length+'%');
    progress.append(document.createElement('i'));
    get('.study-buttons',slides).after(progress);
    const frames = all('[data-frame]',viewport);
    let active = frames.find(frame=>!frame.hidden);
    let currentRuns=[];
    const release = frame => {frame.classList.remove('ch-outgoing');frame.inert=false;};
    new MutationObserver(() => {
      const fig = frames.find(frame=>!frame.hidden);
      if (!fig || active===fig) return;
      currentRuns.forEach(run=>run?.cancel());
      currentRuns=[];
      const old = active;
      active = fig;
      frames.forEach(release);
      const index = frames.indexOf(fig);
      progress.style.setProperty('--step',index*100+'%');
      if(!motion() || !old) return;
      const forward = index>frames.indexOf(old);
      old.classList.add('ch-outgoing');
      old.inert = true;
      const leaving = animate(old,[{opacity:1,transform:'none'},{opacity:.4,transform:'translateX('+(forward?-6:6)+'%)'}],550);
      currentRuns.push(leaving);
      leaving.finished.then(()=>release(old),()=>{});
      currentRuns.push(animate(get('figcaption',fig),[
        {opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}
      ],435,130));
      currentRuns.push(animate(fig,[{clipPath:forward?'inset(0 0 0 100%)':'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],565));
    }).observe(viewport,{subtree:true,attributes:true,attributeFilter:['hidden']});
    new MutationObserver(()=>{if(!motion()) frames.forEach(release);}).observe(root,{attributes:true,attributeFilter:['class']});
  }

  const profile=get('.about-hero');
  const sections=all('.about-fields,.about-stack,.about-process,.about-roles,.about-contact');
  const rows=all('.process-row');
  const follow=all('.section-heading,.case-row,.next-work,.about-hero-bottom p:not(.large-copy),.about-contact,.about-next,.case-art');
  const links=[];
  let nav,hover,focus=-1,queued;
  if (profile && sections.length) {
    nav=document.createElement('nav');
    nav.className='ch-contents shell';
    nav.setAttribute('aria-label','Разделы биографии');
    sections.forEach((section,i)=>{
      const link=document.createElement('a');
      section.id=section.id||section.classList[0];
      link.href='#'+section.id;
      link.innerHTML='<small aria-hidden="true">0'+(i+1)+'</small>'+['Работы','Стек','Процесс','Роли','Контакт'][i];
      link.addEventListener('click',event=>{
        if (!motion() || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        if(location.hash!==link.hash) history.pushState(null,'',link.hash);
        section.scrollIntoView({behavior:'smooth'});
      });
      nav.append(link); links.push(link);
    });
    nav.append(document.createElement('i'));
    profile.after(nav);
    rows.forEach(row=>{
      row.addEventListener('pointerenter',()=>{ if (mouse.matches) {hover=row; schedule();} });
      row.addEventListener('pointerleave',()=>{hover=null;schedule();});
    });
    document.fonts?.ready.then(()=>{focus=-1;schedule();});
  }
  for(const control of all('.ch-views button,.work-filters button,.study-buttons button,.ch-contents a,.case-breadcrumb a')) {
    const source=[...control.childNodes].find(node=>node.nodeType===3 && node.textContent.trim());
    if (!source) continue;
    const mask=document.createElement('i');
    mask.className='ch-roll'; mask.setAttribute('aria-hidden','true');
    const label=document.createElement('b');
    label.dataset.repeat=label.textContent=source.textContent.trim();
    if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label',source.textContent.trim());
    mask.append(label); source.replaceWith(mask);
  }
  const clamp=x=>Math.min(1,Math.max(0,x));
  function refresh() {
    queued=0;
    const h=innerHeight;
    const enabled=motion();
    const boxes=follow.map(node=>node.getBoundingClientRect());
    if (nav) {
      let selected=0;
      sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<=h*.34) selected=i;});
      if(innerHeight+scrollY>=root.scrollHeight-4) selected=sections.length-1;
      if(focus!==selected) {
        focus=selected;
        nav.style.setProperty('--left',links[focus].offsetLeft+'px');
        nav.style.setProperty('--width',links[focus].offsetWidth);
        links.forEach((a,i)=>i===focus?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
      }
      let distance=Infinity,current;
      for(const row of rows) {
        const rect=row.getBoundingClientRect();
        const d=Math.abs(rect.top+rect.height*.5-h*.52);
        if(d<distance) {distance=d; current=row;}
      }
      for(const row of rows) row.classList.toggle('ch-current',row===(hover||(enabled?current:null)));
    }
    follow.forEach((node,i)=>{
      const rect=boxes[i];
      if(enabled && (rect.top>h+110 || rect.bottom < -110)) return;
      const progress=enabled?clamp((h-rect.top)/(.56*h)):1;
      node.style.setProperty('--rise',Math.round((1-progress)*31)+'px');
      node.style.setProperty('--cross',progress.toFixed(3));
    });
  }
  function schedule() {if (!queued) queued=requestAnimationFrame(refresh);}
  if(follow.length) {
    addEventListener('scroll',schedule,{passive:true});
    addEventListener('resize',()=>{focus=-1;schedule();},{passive:true});
    new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['class']});
    schedule();
  }

  const next = get('.next-work');
  next?.addEventListener('pointermove',event => {
    if (!motion() || !mouse.matches) return;
    const rect = next.getBoundingClientRect();
    next.style.setProperty('--beam-x',event.clientX-rect.left+'px');
    next.style.setProperty('--beam-y',event.clientY-rect.top+'px');
  },{passive:true});
  function bridge(transition,element) {
    if (!element || !transition || !motion()) return;
    element.style.viewTransitionName = 'chapter-name';
    const clear = () => element.style.removeProperty('view-transition-name');
    transition.finished.then(clear,clear);
  }
  addEventListener('pageswap', event => {
    const dest = event.activation?.entry?.url;
    if (!dest || !event.viewTransition) return;
    const path = new URL(dest).pathname;
    const origin = all('.next-work,.tile-link').find(link => link.pathname===path);
    if (origin) bridge(event.viewTransition,get('strong,h2',origin));
  });
  addEventListener('pagereveal',event => {
    if (!get('.case-heading') || !event.viewTransition) return;
    const source = window.navigation?.activation?.from?.url;
    if (source && /\/(?:work|projects\/[^/]+)\.html$/.test(new URL(source).pathname)) bridge(event.viewTransition,title);
  });

  if (get('.about-hero')) sculpture();

  // Project sections of a curved glass tube onto the canvas. A single painter's
  // pass sorts the sections in depth and makes the ridges catch the backlight.
  function sculpture() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const fixture=document.createElement('figure');
    fixture.className='ch-instrument';
    canvas.className='ch-glass';
    canvas.tabIndex=0;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label','Серебряная скульптура. Перетаскивайте мышью или поворачивайте стрелками. Для смены формы нажмите Enter.');
    fixture.append(canvas);
    const arrow=direction=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45"><path transform="rotate('+direction+' 12 12)" d="M2 12h19m-7-7 7 7-7 7"/></svg>';
    fixture.insertAdjacentHTML('beforeend','<figcaption class="ch-sculpt-controls"><small>Форма <output>01</output> / 03</small><div><button type="button" aria-label="Предыдущая форма">'+arrow(180)+'</button><button type="button" aria-label="Следующая форма">'+arrow(0)+'</button></div></figcaption>');
    get('.about-hero h1').after(fixture);
    const output = get('output',fixture);
    animate(fixture,[{opacity:.08,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0)'}],1090,50);
    const tau = 2*Math.PI;
    const {sin,cos,sqrt,max,min,atan2} = Math;
    const sections = Array.from({length:150},(_,i) => {
      const t = tau*i/150;
      return {t,c:cos(t),s:sin(t)};
    });
    let edge=1, elapsed=0, last=0, frame=0, inView=false;
    let dx=0,dy=0,mx=0,my=0,travel=0,turn=0,lift=0,velocity=0,drag=null,mode=0;
    const mix=[1,0,0];
    const scrollPosition=()=>min(1.3,max(0,scrollY/max(1,innerHeight)));
    function draw() {
      const t = elapsed;
      const tilt = .72 + .24*sin(.27*t) + .36*dy + lift + travel*.89;
      const spin = -.56 + .23*t + .42*dx + turn + travel*1.35;
      const pitch = .29*cos(.43*t) + dx*.38 - travel*.81;
      const a=cos(tilt), b=sin(tilt), c=cos(spin), d=sin(spin), e=cos(pitch), f=sin(pitch);
      const project = (x,y,z) => {
        const xx = x*e + z*f, zz = z*e - x*f;
        const yy = a*y - b*zz;
        return [c*xx-d*yy,d*xx+c*yy,b*y+a*zz];
      };
      ctx.clearRect(0,0,edge,edge);
      const scale = edge*.438;
      const h = edge/2;
      for (const part of sections) {
        const u = part.t, w = 3*u+.48*t;
        const radius = mix[0]*(.61+.085*cos(w)) + mix[1]*(.49+.228*cos(2*u-.28*t)) + mix[2]*(.61+.081*sin(5*u+.46*t));
        const z= mix[0]*.34*sin(w) + mix[1]*.41*sin(2*u-.28*t) + mix[2]*.215*sin(5*u+.46*t);
        const thickness = mix[0]*(.202+.062*cos(2*u-.53*t)+.034*sin(3*u+t)) + mix[1]*(.22+.069*sin(4*u-.3*t)) + mix[2]*(.133+.046*cos(5*u+.46*t));
        const slope= mix[0]*1.02*cos(w) + mix[1]*.82*cos(2*u-.28*t) + mix[2]*1.075*cos(5*u+.46*t);
        const tangent = atan2(slope,radius);
        const center = project(radius*part.c,radius*part.s,z);
        const axisU = project(part.c,part.s,0);
        const axisV = project(part.s*sin(tangent),-part.c*sin(tangent),cos(tangent));
        const s = scale * 3.8/(3.8-center[2]);
        const xx = axisU[0]*axisU[0]+axisV[0]*axisV[0];
        const yy = axisU[1]*axisU[1]+axisV[1]*axisV[1];
        const xy = axisU[0]*axisU[1]+axisV[0]*axisV[1];
        const delta = sqrt((xx-yy)**2+4*xy*xy);
        part.x = h+center[0]*s;
        part.y = h+center[1]*s;
        part.z = center[2];
        part.rx = s*thickness*sqrt(max(.0002,(xx+yy+delta)*.5));
        part.ry = s*thickness*sqrt(max(.0002,(xx+yy-delta)*.5));
        part.phase = atan2(2*xy,xx-yy)*.5;
        part.shine = (.5+.5*cos(u*4-t*.97))**7;
      }
      sections.sort((a,b) => a.z-b.z);
      ctx.lineWidth=max(.86,edge*.00145);
      for (const p of sections) {
        const light = min(1,max(.1,.57+.48*p.z));
        ctx.beginPath();
        ctx.ellipse(p.x,p.y,p.rx,p.ry,p.phase,0,tau);
        ctx.fillStyle = 'rgba(11,12,14,.32)';
        ctx.fill();
        ctx.globalAlpha = min(1,.17+light*.61+p.shine*.24);
        ctx.strokeStyle = p.shine>.52 ? '#ffffff' : p.z>0 ? '#cdd2d7' : '#969ea7';
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Individual highlights track the moving surface.
      ctx.globalCompositeOperation = 'lighter';
      for (const p of sections) {
        if (p.shine<.16 || p.z<-.3) continue;
        const k = .74 - p.phase + p.t + .2*t;
        const x = p.x + p.rx*cos(k)*cos(p.phase)-p.ry*sin(k)*sin(p.phase);
        const y = p.y + p.rx*cos(k)*sin(p.phase)+p.ry*sin(k)*cos(p.phase);
        const r = edge*.047;
        const g = ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,'rgba(242,246,255,.46)');
        g.addColorStop(.21,'rgba(216,225,236,.12)');
        g.addColorStop(1,'rgba(134,154,167,0)');
        ctx.globalAlpha = p.shine*.7;
        ctx.fillStyle = g;
        ctx.fillRect(x-r,y-r,2*r,2*r);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    function tick(now) {
      frame=0;
      if (!inView || document.hidden || !motion()) return;
      const dt = last ? min(56,now-last) : 0;
      if (!last || dt>=(innerWidth<=650?31:15)) {
        elapsed += dt*.001;
        last=now;
        const follow = 1-Math.exp(-dt*.0068);
        dx += (mx-dx)*follow;
        dy += (my-dy)*follow;
        travel += (scrollPosition()-travel)*(1-Math.exp(-dt*.009));
        if (!drag) {
          turn+=velocity*dt;
          velocity*=Math.exp(-dt*.0045);
        }
        for(let i=0;i<3;i++) mix[i]+=((i===mode?1:0)-mix[i])*(1-Math.exp(-dt*.0075));
        draw();
      }
      frame=requestAnimationFrame(tick);
    }
    function resume() {
      if (frame) cancelAnimationFrame(frame);
      frame=0; last=0;
      if (!inView || document.hidden) return;
      if (motion()) frame=requestAnimationFrame(tick);
      else draw();
    }
    function size() {
      const next = min(1380,Math.round(canvas.clientWidth*min(devicePixelRatio||1,2)));
      if (next<=0 || next===edge) return;
      edge=next;
      canvas.width=canvas.height=edge;
      draw();
    }
    size();
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(entries => {
      inView=entries[0].isIntersecting;
      resume();
    }).observe(canvas);
    new MutationObserver(resume).observe(root,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',resume);
    function changeMode(step) {
      mode=(mode+step+3)%3;
      output.value=String(mode+1).padStart(2,'0');
      animate(output,[{opacity:0,transform:'translateY(60%)'},{opacity:1,transform:'none'}],460);
      if(!motion()) {
        for(let i=0;i<3;i++) mix[i]=i===mode?1:0;
        draw();
      } else velocity=step*.0032;
    }
    all('button',fixture).forEach((button,i)=>button.addEventListener('click',()=>changeMode(i===0?-1:1)));
    canvas.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(event.key)) return;
      event.preventDefault();
      if(event.key==='Enter'||event.key===' ') return changeMode(1);
      const delta=event.key==='ArrowRight'||event.key==='ArrowDown'?1:-1;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight') turn+=delta*.16;
      else lift+=delta*.16;
      draw();
    });
    canvas.addEventListener('pointerdown',event=>{
      if (!event.isPrimary || event.button!==0) return;
      canvas.setPointerCapture(event.pointerId);
      drag={x:event.clientX,y:event.clientY,id:event.pointerId,at:event.timeStamp,width:canvas.clientWidth};
      velocity=0;
    });
    canvas.addEventListener('pointermove',event=>{
      if (!drag || drag.id!==event.pointerId) return;
      const delta=(event.clientX-drag.x)*tau/drag.width;
      const duration=max(12,event.timeStamp-drag.at);
      turn+=delta;
      lift+=(event.clientY-drag.y)*Math.PI/drag.width;
      velocity=motion()?max(-.008,min(.008,delta/duration)):0;
      drag.x=event.clientX;drag.y=event.clientY;drag.at=event.timeStamp;
      if(!motion())draw();
    },{passive:true});
    canvas.addEventListener('lostpointercapture',event=>{
      if(!drag||drag.id!==event.pointerId) return;
      if(event.timeStamp-drag.at>110) velocity=0;
      drag=null;
    });
    get('.about-hero').addEventListener('pointermove',event => {
      if (!motion() || !inView || drag || event.pointerType==='touch') return;
      const rect=canvas.getBoundingClientRect();
      mx=max(-1,min(1,(event.clientX-rect.left)/rect.width*2-1));
      my=max(-1,min(1,(event.clientY-rect.top)/rect.height*2-1));
    },{passive:true});
    get('.about-hero').addEventListener('pointerleave',()=>{mx=my=0;});
  }
})();
