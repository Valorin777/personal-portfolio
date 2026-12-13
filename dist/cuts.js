(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || root.classList.contains('motion-paused');
  const links = document.querySelectorAll('.site-head a:not(.brand),.site-end a:not(.brand),.text-arrow,.about-page .text-link,.pill');
  const jobs = new Set();

  function cancelMotion() {
    if (!still()) return;
    for (const stop of jobs) stop();
    document.querySelector('.cut-veil')?.remove();
  }
  reduced.addEventListener('change',cancelMotion);
  new MutationObserver(cancelMotion).observe(root,{attributes:true,attributeFilter:['class']});

  // Keep the label as a single readable, selectable string. Measure the live
  // glyph positions at interaction time, including the loaded font's kerning.
  for (const link of links) {
    const host = link.matches('.pill') ? link.querySelector(':scope > span') || link : link;
    const node = [...host.childNodes].find(n => n.nodeType===3 && n.data.trim());
    if (!node || node.data.length>42 || !document.createRange) continue;
    const label = document.createElement('span');
    const source = document.createElement('span');
    label.className = 'cut-label';
    source.className = 'cut-source';
    node.replaceWith(label);
    node.data = node.data.trim();
    source.append(node);
    label.append(source);

    function roll(event) {
      if (still() || label.classList.contains('cut-rolling')) return;
      if (event.type==='pointerenter' && event.pointerType==='touch') return;
      if (event.type==='pointerdown' && event.pointerType!=='touch') return;
      if (event.type==='focus' && !link.matches(':focus-visible')) return;
      if (source.getClientRects().length!==1) return;
      const bounds = label.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const range = document.createRange();
      const strip = document.createElement('span');
      strip.className = 'cut-strip';
      strip.setAttribute('aria-hidden','true');
      const backwards = event.type!=='focus' && event.clientX>bounds.left+bounds.width*.5;
      const value = node.data;
      const stagger = Math.min(20,165/Math.max(1,value.length-1));
      let offset = 0;
      for (const letter of value) {
        const pos=offset;
        offset+=letter.length;
        if (!letter.trim()) continue;
        range.setStart(node,pos);
        range.setEnd(node,offset);
        const x=(range.getBoundingClientRect().left-bounds.left)/bounds.width;
        const glyph=document.createElement('span');
        glyph.dataset.letter=letter;
        glyph.style.setProperty('--x',100*x+'%');
        glyph.style.setProperty('--delay',(backwards ? value.length-offset : pos)*stagger+'ms');
        strip.append(glyph);
      }
      if (!strip.childElementCount) return;
      label.append(strip);
      label.classList.add('cut-rolling');
      function stop() {
        clearTimeout(timer);
        label.classList.remove('cut-rolling');
        strip.remove();
        jobs.delete(stop);
      }
      const timer=setTimeout(stop,690);
      jobs.add(stop);
      const last=backwards ? strip.firstElementChild : strip.lastElementChild;
      last.addEventListener('animationend',stop,{once:true});
    }
    link.addEventListener('pointerenter',roll,{passive:true});
    link.addEventListener('pointerdown',roll,{passive:true});
    link.addEventListener('focus',roll);
  }
  addEventListener('pagehide',()=>{ for(const stop of jobs) stop(); });

  // Let the browser own navigation, history, scroll restoration and back/forward
  // caching. Share a mark only if it is actually on screen in this document.
  function share(transition,element,name) {
    if (!element || element.style.viewTransitionName) return;
    const rect=element.getBoundingClientRect();
    if (rect.height<1 || rect.top>=innerHeight || rect.bottom<=0) return;
    element.style.viewTransitionName=name;
    const clear=()=>element.style.removeProperty('view-transition-name');
    transition.finished.then(clear,clear);
  }
  const header=document.querySelector('.site-head');
  let revealed=false;
  let release;
  addEventListener('pageswap',event=>{
    release?.();
    const transition=event.viewTransition;
    if (!transition) return;
    if (still()) { transition.skipTransition(); return; }
    share(transition,header,'cut-nav');
    const url=event.activation?.entry?.url;
    if (!url || !document.body.classList.contains('home')) return;
    const path=new URL(url).pathname;
    const current=document.querySelector('.proof:not([hidden]):not([inert]) a.proof-link');
    if(current?.pathname===path)share(transition,current.querySelector('.proof-window'),'project-cover');
  });
  addEventListener('pagereveal',event=>{
    const transition=event.viewTransition;
    if (!transition) return;
    revealed=true;
    if (still()) { transition.skipTransition(); return; }
    // Only the departing document is a bitmap. Leave the new links in the
    // normal hit-test tree even while the old snapshot peels away.
    root.classList.add('cut-live');
    const active=window.navigation?.activation;
    if (active && active.from?.index>active.entry?.index && active.navigationType==='traverse') {
      root.classList.add('cut-back');
    }
    const input=new AbortController();
    const dismiss=()=>transition.skipTransition();
    for (const name of ['pointerdown','wheel','keydown']) {
      addEventListener(name,dismiss,{capture:true,passive:true,signal:input.signal});
    }
    const clear=()=>{
      input.abort();
      if (release!==clear) return;
      root.classList.remove('cut-live','cut-back');
      release=null;
    };
    release=clear;
    transition.finished.then(clear,clear);
  });

  // This fallback is a transparent moving accent over already-visible content.
  // Never apply it to a restored page, and never hold a click for an animation.
  function arrive() {
    if (revealed || still() || document.hidden || document.body.classList.contains('home')) return;
    const navigation=performance.getEntriesByType('navigation')[0];
    if (navigation?.type==='back_forward' || scrollY>innerHeight*.35) return;
    const veil=document.createElement('div');
    veil.className='cut-veil';
    veil.setAttribute('aria-hidden','true');
    for(let i=0;i<4;i++){
      const blade=document.createElement('i');
      blade.style.setProperty('--i',i);
      veil.append(blade);
    }
    document.body.append(veil);
    veil.lastElementChild.addEventListener('animationend',()=>veil.remove(),{once:true});
    setTimeout(()=>veil.remove(),810);
  }
  requestAnimationFrame(arrive);
})();
