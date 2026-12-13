(() => {
  const page = document.querySelector('.bio');
  if (!page) return;
  const root = document.documentElement;
  const paused = () => root.classList.contains('motion-paused') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const film = page.querySelector('.bio-film');
  const controls = page.querySelector('.bio-switch');
  const photos = [...page.querySelectorAll('.bio-shot')];
  const captions = [...page.querySelectorAll('.bio-caption a')];
  const entries = [...page.querySelectorAll('.bio-project')];
  const counter = page.querySelector('.bio-count');
  let current = 0, pending = 0, intro, changes, scrollContext;
  const animate = () => !!gsap && !paused();

  function select(step) {
    // Keep rapid clicks responsive without snapping through unfinished wipes.
    if (changes) {
      pending = (pending + step) % photos.length;
      changes.timeScale(2.4);
      return;
    }
    const next = (current + step + photos.length) % photos.length;
    if (next === current) return;
    intro?.progress(1);
    const previous = photos[current], target = photos[next], forward = step > 0;
    captions[current].hidden = true;
    captions[next].hidden = target.hidden = false;
    current = next;
    if (!animate()) { previous.hidden = true; return; }

    // One advancing edge cuts through the print, with both photographs moving underneath.
    previous.setAttribute('inert','');
    target.style.zIndex = '1';
    changes = gsap.timeline({defaults: {ease: 'power4.inOut'}, onComplete: () => {
      previous.hidden = true;
      previous.removeAttribute('inert');
      gsap.set([previous,target,captions[next]], {clearProps: 'transform,clipPath,zIndex,opacity'});
      changes = null;
      if (pending) {
        const skip = pending;
        pending = 0;
        select(skip);
      }
    }});
    changes.to(previous, {xPercent: forward ? -16 : 16, duration:.84}, 0)
      .fromTo(target,{clipPath:forward?'inset(0 0 0 100%)':'inset(0 100% 0 0)', scale:1.16},
        {clipPath:'inset(0 0 0 0)',scale:1,duration:.85},0)
      .from(captions[next],{y:8,opacity:0,duration:.4,ease:'power2.out'},.1);
  }

  if (film && controls) {
    controls.hidden = false;
    const warm = () => photos.forEach(photo => { photo.querySelector('img').loading = 'eager'; });
    film.parentElement.addEventListener('pointerenter', warm, {once:true});
    film.parentElement.addEventListener('focusin', warm, {once:true});
    const [back,next] = controls.querySelectorAll('button');
    back.addEventListener('click',()=>select(-1));
    next.addEventListener('click',()=>select(1));
    controls.addEventListener('keydown',e=>{
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      if (!e.repeat) select(e.key === 'ArrowLeft' ? -1 : 1);
    });
    let start = null, swiped = false;
    film.addEventListener('pointerdown', e => {
      swiped = false;
      start = e.isPrimary && e.button === 0 ? [e.clientX,e.clientY] : null;
    });
    film.addEventListener('pointercancel',()=>{ start = null; });
    film.addEventListener('pointerup', e => {
      if (!start) return;
      const delta = e.clientX-start[0], vertical = Math.abs(e.clientY-start[1]);
      start = null;
      if (Math.abs(delta) < Math.max(42,1.3*vertical)) return;
      swiped = true;
      select(delta<0 ? 1 : -1);
    });
    film.addEventListener('click',e=>{ if (swiped && e.detail) e.preventDefault(); swiped = false; },true);
    if (animate() && scrollY < 60 && !location.hash) {
      intro = gsap.timeline({defaults:{ease:'power4.out'}});
      intro.from(page.querySelectorAll('.bio-intro h1 > span > span'),{yPercent:118,stagger:.09,duration:.88,clearProps:'transform'},0)
        .fromTo(film,{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)',duration:.92,ease:'power4.inOut',clearProps:'clipPath'},0)
        .from(photos[0],{scale:1.24,duration:1.45,clearProps:'transform'},0)
        .from(page.querySelectorAll('.bio-statement, .bio-links, .bio-caption'),{opacity:0,y:18,duration:.67,stagger:.07,clearProps:'transform,opacity'},.22);
    }
  }

  if (counter && entries.length) {
    const digits = counter.querySelector('.bio-digits');
    const desktop = matchMedia('(min-width: 761px) and (min-height: 530px)');
    let thresholds = [], folio = -1;
    function setFolio() {
      const position = scrollY;
      let nearest = thresholds.length;
      while (nearest && position <= thresholds[nearest - 1]) nearest--;
      if (nearest === folio) return;
      folio = nearest;
      digits.style.transform = 'translateY('+(-100*folio)+'%)';
    }
    // Read the article layout on resize only. Scrolling just compares offsets.
    function measure() {
      if (!desktop.matches) return;
      const offset = scrollY - innerHeight * .42;
      thresholds = entries.slice(1).map(entry => entry.getBoundingClientRect().top + offset);
      setFolio();
    }
    const observer = new ResizeObserver(measure);
    function mountCounter() {
      if (!desktop.matches) {
        removeEventListener('scroll',setFolio);
        observer.disconnect();
        counter.classList.remove('ready');
        return;
      }
      measure();
      counter.classList.add('ready');
      observer.observe(page);
      entries.forEach(entry => observer.observe(entry));
      addEventListener('scroll',setFolio,{passive:true});
    }
    desktop.addEventListener('change',mountCounter);
    addEventListener('resize',measure);
    addEventListener('pageshow',measure);
    mountCounter();
  }

  let running;
  function syncMotion() {
    const enabled = animate();
    if (enabled === running) return;
    running = enabled;
    if (!enabled) {
      intro?.progress(1);
      changes?.progress(1);
      scrollContext?.revert();
      scrollContext = null;
      return;
    }
    if (!window.ScrollTrigger) return;
    gsap.registerPlugin(window.ScrollTrigger);
    scrollContext = gsap.context(()=>{
      if (film) {
        gsap.fromTo(page.querySelectorAll('.bio-shot img'), {scale:1.025},
          {scale:1.24, transformOrigin:'60% 51%',ease:'none',scrollTrigger:{trigger:film,start:'top 20%',end:'bottom top',scrub:.5}});
      }
      page.querySelectorAll('.bio-project,.bio-method,.bio-source').forEach(section=>{
        gsap.from(section.children,{
          y:24,opacity:.18,duration:.8,ease:'power3.out',stagger:.055,clearProps:'transform,opacity',
          scrollTrigger:{trigger:section,start:'top 95%',once:true}
        });
      });
    },page);
  }
  syncMotion();
  new MutationObserver(syncMotion).observe(root,{attributes:true,attributeFilter:['class']});
})();
