(() => {
  'use strict';
  const page = document.querySelector('.pa-main');
  if (!page) return;
  const get = (s, n=page) => n.querySelector(s);
  const items = [...page.querySelectorAll('.pa-entry')];
  const layout = get('.pa-layout');
  const modes = get('.pa-modes');
  const filters = get('[data-filters]');
  const total = get('h1 sup');
  const proof = get('.pa-proof');
  const screen = get('.pa-projector');
  const glider = get('.pa-glider');
  const wide = matchMedia('(min-width:950px) and (hover:hover) and (pointer:fine)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const inMotion = () => !calm.matches && !root.classList.contains('motion-paused') && !!Element.prototype.animate;
  const active = new Set();
  function play(el, steps, duration, delay=0, easing='cubic-bezier(.16,.88,.25,1)') {
    if (!inMotion()) return;
    const run = el.animate(steps,{duration,delay,easing,fill:'backwards'});
    active.add(run);
    run.onfinish = run.oncancel = () => active.delete(run);
    return run;
  }
  function stop() {
    active.forEach(run => run.cancel());
    active.clear();
  }
  new MutationObserver(() => {
    if (!inMotion()) stop();
  }).observe(root,{attributes:true,attributeFilter:['class']});

  let index = false, focus = null;
  let printMotion, captionMotion, railMotion, totalMotion;
  const visible = () => items.filter(item=>!item.hidden);
  function project(item) {
    if (!index || !wide.matches || !item || item.hidden || item===focus) return;
    // A rapid hover must leave a complete plate beneath the next wipe.
    if (printMotion?.playState==='running') printMotion.finish();
    captionMotion?.cancel();
    const direction = items.indexOf(item) < items.indexOf(focus) ? -1 : 1;
    focus?.classList.remove('pa-current');
    item.classList.add('pa-current');
    focus = item;
    // Keep only the immediate predecessor beneath the incoming print.
    const picture = get('.art', item).cloneNode(true);
    picture.classList.add('is-live');
    picture.querySelectorAll('img').forEach(image=>image.loading='eager');
    while (screen.childElementCount>1) screen.firstElementChild.remove();
    const previous = screen.lastElementChild;
    screen.append(picture);
    printMotion = previous && play(picture, [
      { clipPath:direction>0?'inset(100% 0 0)':'inset(0 0 100%)', transform:'scale(1.11)' },
      { clipPath:'inset(0 0 0)', transform:'scale(1)' }
    ], 510,0,'cubic-bezier(.5,0,.12,1)');
    if (previous) {
      // finish and cancel both release the covered node
      if (printMotion) printMotion.finished.then(()=>previous.remove(),()=>previous.remove());
      else previous.remove();
    }
    get('.pa-caption span').textContent = get('.pa-number',item).textContent;
    const line = get('.pa-caption p');
    line.textContent = get('.pa-sub',item).textContent;
    captionMotion = play(line,[{opacity:0,transform:'translateY('+direction*14+'px)'},{opacity:1,transform:'none'}],430,40);
  }
  function resetProof() {
    printMotion?.cancel();
    captionMotion?.cancel();
    printMotion = captionMotion = null;
    focus?.classList.remove('pa-current');
    focus = null;
    screen.replaceChildren();
    proof.hidden = !index || !wide.matches;
    if (!proof.hidden) project(visible()[0]);
  }
  wide.addEventListener('change',resetProof);
  for (const item of items) {
    item.addEventListener('pointerenter',()=>project(item));
    item.addEventListener('focusin',()=>project(item));
  }

  function unveil(windowEl,delay=0) {
    play(windowEl,[{clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}],740,delay,'cubic-bezier(.58,0,.12,1)');
    play(get('.art',windowEl),[{transform:'scale(1.14) translateY(-4%)'},{transform:'scale(1) translateY(0)'}],1030,delay);
  }
  const reveal = new IntersectionObserver(batch=>{
    let n=0;
    for(const entry of batch) {
      if(!entry.isIntersecting) continue;
      const item = entry.target;
      reveal.unobserve(item);
      if(index || !inMotion()) continue;
      const delay = Math.min(3,n++)*75;
      unveil(get('.pa-window',item),delay);
      item.querySelectorAll('h2,.pa-kind,.pa-number,.pa-sub,.pa-arrow').forEach((line,i)=>
        play(line,[{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'none'}],500,delay+180+i*33));
    }
  },{rootMargin:'0px 0px -2% 0px'});
  items.forEach(item=>reveal.observe(item));
  modes.hidden = false;
  modes.addEventListener('click',event=>{
    const button = event.target.closest('[data-layout]');
    if (!button || button.getAttribute('aria-pressed')==='true') return;
    stop();
    // Carry the actual first plate across the spread as the index opens.
    const from = !index && inMotion() && wide.matches ? get('.pa-window',visible()[0]).getBoundingClientRect() : null;
    index = button.dataset.layout==='index';
    modes.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    layout.classList.toggle('pa-index',index);
    resetProof();
    if (from && from.bottom>0 && from.top<innerHeight) {
      const to = screen.getBoundingClientRect();
      if (to.width && to.height) {
        const dx = from.left - to.left + (from.width - to.width)/2;
        const dy = from.top - to.top + (from.height - to.height)/2;
        play(screen,[
          {transform:'translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+','+from.height/to.height+')'},
          {transform:'none'}
        ],675,0,'cubic-bezier(.65,0,.14,1)');
      }
    }
    const showing = visible().filter(item=>item.getBoundingClientRect().top<innerHeight+100);
    showing.forEach((item,i)=>{
      reveal.unobserve(item);
      const delay = Math.min(i,8)*38;
      if (!index) unveil(get('.pa-window',item),delay);
      play(get('.pa-link',item),[
        {opacity:.05,transform:'translate('+ (index ? '-25px,0':'0,18px') +')'},
        {opacity:1,transform:'none'}
      ],540,delay);
    });
  });
  function mark(animate=false) {
    const button = get('button[aria-pressed="true"]', filters);
    if (!button) return;
    const from = glider.getBoundingClientRect();
    const target = button.getBoundingClientRect();
    const to = button.offsetLeft;
    const next = button.offsetWidth;
    railMotion?.cancel();
    glider.style.left = to+'px';
    glider.style.width = next+'px';
    if (animate && next>0) railMotion = play(glider,[
      {transform:'translateX('+(from.left-target.left)+'px) scaleX('+from.width/next+')'},
      {transform:'none'}
    ],520);
  }
  function recount(animate=false) {
    const value = '('+visible().length+')';
    if (value !== total.textContent) {
      totalMotion?.cancel();
      total.textContent = value;
      if (animate) totalMotion = play(total,[{transform:'translateY(.42em)',opacity:0},{transform:'none',opacity:1}],500);
    }
    mark(animate);
    if(index && (!focus || focus.hidden)) resetProof();
  }
  recount();
  filters.addEventListener('click',event=>{
    if(event.target.closest('button')) recount(true);
  });
  new ResizeObserver(()=>mark()).observe(filters);
  play(get('h1'),[{clipPath:'inset(-10% -10% 110% -10%)',transform:'translateY(26%)'},{clipPath:'inset(-20% -10%)',transform:'none'}],720);
  page.querySelectorAll('button').forEach((b,i)=>play(b,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],540,i*40+90));
})();
