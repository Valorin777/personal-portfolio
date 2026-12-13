/* A miniature edit, built on demand. One playhead drives the cuts, seek bar and source film. */
(() => {
  'use strict';
  const launch = document.querySelectorAll('[data-open-reel]');
  if (!launch.length || !window.gsap || !window.HTMLDialogElement?.prototype.showModal) return;
  const seconds = 18;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || document.documentElement.classList.contains('motion-paused');
  const dialog = document.createElement('dialog');
  dialog.className = 'pr-film';
  dialog.setAttribute('aria-label','Шоурил VALORIN, 18 секунд без звука');
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="'+path+'"/></svg>';
  const type = word => '<div class="pr-logo">'+[...word].map(c=>'<i>'+c+'</i>').join('')+'</div>';
  const img = (file, cls='pr-full') => '<img draggable="false" alt="" class="'+cls+'" src="assets/'+file+'">';
  const shot = (name, body) => '<div class="pr-shot pr-'+name+'">'+body+'</div>';
  const title = type('VALORIN');
  const chapters = [
    [0, 'Valorin'], [1.21, 'Porsche 911 GT3 RS'], [5.17, 'RusJet'],
    [8.77, 'One Za’abeel'], [12.52, 'Last Wind'], [16.59, 'Valorin']
  ];
  const markup = () => `
    <div class="pr-stage" aria-hidden="true">
      ${shot('entry', title.repeat(3))}
      ${shot('wheel',img('gt3rs-wheel.webp'))}
      ${shot('side','<span class="pr-number">911</span>'+img('gt3rs-profile.webp','pr-car')+'<strong>Porsche</strong>')}
      ${shot('track',img('gt3rs-pass.webp')+'<strong>GT3 RS</strong>')}
      ${shot('jet','<video muted playsinline preload="auto" class="pr-full" poster="assets/v5/rusjet-taxi-poster.jpg" src="assets/v5/rusjet-taxi.mp4"></video>'+type('RusJet'))}
      ${shot('bridge','<div class="pr-crop">'+img('v5/one-zaabeel-link.jpg')+'</div><div class="pr-arch-title">One <em>Za’abeel</em></div>')}
      ${shot('gallery',img('zaabeel-gallery.jpg'))}
      ${shot('wind',img('v5/last-wind-field.webp')+'<div class="pr-logo"><span>LAST</span><span>WIND</span></div>'+img('v5/last-wind-ronin.webp','pr-actor'))}
      ${shot('exit',title)}
    </div>
    <div class="pr-mast">
      <span></span>
      <button type="button" class="pr-close" aria-label="Закрыть шоурил">${icon('M4 4 20 20M4 20 20 4')}</button>
    </div>
    <div class="pr-control">
      <button type="button" class="pr-play" autofocus aria-label="Смотреть шоурил" data-running="false">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path class="pr-bars" d="M5 3h4v18H5zM15 3h4v18h-4z"/>
          <path class="pr-triangle" d="M5 2 22 12 5 22Z"/>
        </svg>
      </button>
      <output aria-live="off">00:00 / 00:18</output>
      <input type="range" min="0" max="${seconds}" value="0" step=".01" aria-label="Позиция шоурила в секундах">
      <button type="button" class="pr-reset" aria-label="Начать сначала">${icon('M3 11a9 9 0 1 1 2.4 7.2M3 4v7h7')}</button>
    </div>`;

  const find = cls => dialog.querySelector(cls);
  const all = cls => dialog.querySelectorAll(cls);
  const fill = 'inset(0% 0% 0% 0%)';
  function edit() {
    // All starts are absolute, so reversing or seeking does not drift across cuts.
    const film = gsap.timeline({ paused:true, defaults:{ease:'power3.inOut'} });
    gsap.set(find('.pr-entry .pr-logo:first-child'),{yPercent:-107});
    gsap.set(find('.pr-entry .pr-logo:last-child'),{yPercent:107});
    function pan(selector, start, duration, from, to, ease='power3.inOut') {
      film.fromTo(all(selector),from,{...to,ease,duration,immediateRender:false},start);
    }
    pan('.pr-entry .pr-logo:first-child',0,.95,{yPercent:-107},{yPercent:-215},'power3.in');
    pan('.pr-entry .pr-logo:last-child',0,.95,{yPercent:107},{yPercent:215},'power3.in');
    pan('.pr-entry .pr-logo:nth-child(2) i',.18,1.08,{yPercent:0},{yPercent:-154,stagger:.027},'power4.in');
    pan('.pr-wheel',1.05,.51,{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(73% at 50% 50%)'},'power3.out');
    pan('.pr-wheel img',1.05,1.03,{scale:1.55},{scale:1.03},'power2.out');
    pan('.pr-side',1.84,.35,{clipPath:'inset(0% 0% 0% 100%)'},{clipPath:fill},'power4.out');
    pan('.pr-number',1.84,.75,{yPercent:60},{yPercent:0},'expo.out');
    pan('.pr-side img',1.84,.74,{xPercent:67},{xPercent:4},'power4.out');
    film.to(find('.pr-side img'),{xPercent:-3,duration:.52,ease:'none'},2.58);
    film.to(find('.pr-side img'),{xPercent:-91,duration:.45,ease:'power4.in'},3.1);
    pan('.pr-track',3.31,.33,{clipPath:'inset(0% 0% 0% 100%)'},{clipPath:fill},'power3.out');
    pan('.pr-track img',3.31,1.99,{scale:1.28},{scale:1.025},'power2.out');
    pan('.pr-track strong',3.45,.52,{yPercent:75,autoAlpha:0},{yPercent:0,autoAlpha:1},'power4.out');
    pan('.pr-jet',4.85,.65,{clipPath:'inset(49.99% 0% 49.99% 0%)'},{clipPath:fill});
    pan('.pr-jet video',4.85,4.1,{scale:1.18},{scale:1},'none');
    pan('.pr-jet .pr-logo i',5.28,.78,{yPercent:-95,autoAlpha:0},{yPercent:0,autoAlpha:1,stagger:.05},'expo.out');
    film.to(all('.pr-jet .pr-logo i'),{yPercent:-145,duration:.51,stagger:.026,ease:'power3.in'},7.94);
    pan('.pr-bridge',8.4,.74,{clipPath:'inset(0% 49.99% 0% 49.99%)'},{clipPath:fill});
    pan('.pr-bridge img',8.4,2.77,{scale:1.25},{scale:1},'power1.out');
    pan('.pr-arch-title',8.74,.81,{yPercent:40,clipPath:'inset(0% 0% 100% 0%)'},{yPercent:0,clipPath:fill},'power3.out');
    pan('.pr-gallery',10.48,.69,{clipPath:'polygon(0% 125%,100% 100%,100% 100%,0% 125%)'},{clipPath:'polygon(0% 0%,100% -25%,100% 100%,0% 125%)'});
    pan('.pr-gallery img',10.48,2.31,{scale:1},{scale:1.87},'power2.in');
    pan('.pr-wind',12.26,.53,{opacity:0},{opacity:1});
    pan('.pr-wind .pr-full',12.26,4.36,{scale:1.23},{scale:1.01},'power1.out');
    pan('.pr-wind .pr-actor',12.26,4.5,{scale:1.41,xPercent:18,yPercent:4},{scale:.95,xPercent:-6,yPercent:0},'power2.out');
    pan('.pr-wind span',12.61,1.15,{clipPath:'inset(100% 0% 0% 0%)',yPercent:55},{clipPath:fill,yPercent:0,stagger:.11},'expo.out');
    film.to(find('.pr-wind .pr-logo'),{yPercent:-14,duration:1.42,ease:'power2.in'},15.15);
    pan('.pr-exit',16.3,.57,{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:fill});
    pan('.pr-exit i',16.52,.71,{yPercent:81,autoAlpha:0},{yPercent:0,autoAlpha:1,stagger:.05},'expo.out');
    pan('.pr-exit',16.92,1.08,{'--rule':0},{'--rule':1},'power3.out');
    return film;
  }

  let open;
  function mount() {
    dialog.innerHTML = markup();
    document.body.append(dialog);
    const reel = edit();
    const media = find('video');
    const play = find('.pr-play');
    const range = find('input');
    const clock = find('output');
    const head = find('.pr-mast span');
    const shots = [...all('.pr-shot')];
    const visible = [[0,1.57],[1.05,2.2],[1.84,3.65],[3.31,5.51],[4.85,9.15],[8.4,11.18],[10.48,12.8],[12.26,16.88],[16.3,19]];
    let playing = false, resume = false, rolling = false;
    let seekFrame = 0, pendingTime = 0, resync = false;
    media.muted = true;

    function sync(force=false) {
      const t = reel.time();
      const inShot = dialog.open && t >= 4.85 && t < 9.15;
      const run = inShot && playing;
      if (!inShot) resync = false;
      if (inShot && media.readyState > 0) {
        const local = t - 4.85;
        // Avoid restarting a pending decoder seek on every movement of the thumb.
        if (media.seeking) resync ||= force;
        else if ((force || run) && Math.abs(local-media.currentTime) > (force ? .02 : .38)) {
          media.currentTime = local;
        }
      }
      if (run === rolling) return;
      rolling = run;
      if (run) media.play().catch(()=>{ /* The poster still carries the cut. */ });
      else media.pause();
    }
    function draw(force=false) {
      const t = reel.time();
      for (const [i,elem] of shots.entries()) {
        const hide = t < visible[i][0] || t >= visible[i][1];
        if (elem.hidden !== hide) elem.hidden = hide;
      }
      const label = chapters.reduce((label,[at,name])=>t>=at?name:label,'Valorin');
      if (head.textContent !== label) head.textContent = label;
      const stamp = '00:'+String(Math.floor(t)).padStart(2,'0')+' / 00:18';
      if (clock.value !== stamp) clock.value = stamp;
      range.value = String(t);
      range.style.setProperty('--played',(100*t/seconds)+'%');
      sync(force);
    }
    function state(on) {
      if (on && reel.time() >= seconds) seek(0);
      playing = on;
      play.dataset.running=String(on);
      play.setAttribute('aria-label',on?'Пауза шоурила':(reel.time()>=seconds?'Повторить шоурил':'Смотреть шоурил'));
      if (on) reel.play(); else reel.pause();
      sync(true);
    }
    function seek(value) {
      reel.time(Math.max(0,Math.min(seconds,value)),true);
      if (reel.time() >= seconds) state(false);
      else if (!playing) play.setAttribute('aria-label','Смотреть шоурил');
      draw(true);
    }
    const toggle=()=>state(!playing);
    reel.eventCallback('onUpdate',draw);
    reel.eventCallback('onComplete',()=>state(false));
    media.addEventListener('loadedmetadata',()=>sync(true));
    media.addEventListener('seeked',()=>{
      if (!resync) return;
      resync = false;
      sync(true);
    });
    range.addEventListener('pointerdown',()=>{ resume=playing; state(false); });
    function flushSeek() {
      if (!seekFrame) return;
      cancelAnimationFrame(seekFrame);
      seekFrame = 0;
      if (dialog.open) seek(pendingTime);
    }
    range.addEventListener('input',()=>{
      pendingTime = Number(range.value);
      if (!seekFrame) seekFrame = requestAnimationFrame(flushSeek);
    });
    function finishDrag() {
      flushSeek();
      if (resume && dialog.open && reel.time()<seconds) state(true);
      resume=false;
    }
    window.addEventListener('pointerup',finishDrag);
    window.addEventListener('pointercancel',finishDrag);
    play.addEventListener('click',toggle);
    find('.pr-stage').addEventListener('click',toggle);
    find('.pr-reset').addEventListener('click',()=>{ seek(0);state(true); });
    find('.pr-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{ resume=false; flushSeek(); state(false); });
    dialog.addEventListener('keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      if (e.code==='Space' && !e.target.matches('.pr-close,.pr-reset')) {
        e.preventDefault(); if (!e.repeat) toggle();
      } else if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
        e.preventDefault(); seek(reel.time() + (e.key==='ArrowRight'?1:-1));
      }
    });
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden && dialog.open) { resume=false; state(false); }
    });
    reduced.addEventListener('change',()=>{ if (dialog.open && still()) state(false); });
    return () => {
      dialog.showModal();
      seek(0);
      state(!still());
    };
  }
  for (const trigger of launch) {
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.addEventListener('click',()=>{ open ??= mount(); open(); });
    trigger.hidden=false;
  }
})();
