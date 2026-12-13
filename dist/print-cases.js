(() => {
  'use strict';
  const page = document.querySelector('.pc-main');
  if (!page) return;

  const one = selector => page.querySelector(selector);
  const all = selector => [...page.querySelectorAll(selector)];
  const root = document.documentElement;
  const paused = () => root.classList.contains('motion-paused') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = all('[data-step]');
  const gallery = one('.pc-frames');
  const current = () => steps.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  const go = delta => steps[(current()+delta+steps.length)%steps.length].click();
  all('[data-skip]').forEach(button => button.addEventListener('click', () => go(Number(button.dataset.skip))));

  let start;
  gallery.addEventListener('touchstart', event => {
    start = !event.target.closest('video') && event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  gallery.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(43, Math.abs(dy)*1.45)) go(dx < 0 ? 1 : -1);
    start = null;
  }, {passive:true});

  // Keep the outgoing image in the foreground while the new frame slides underneath.
  let previous, cut;
  function clearPrevious() {
    if (cut) cut.onfinish = null;
    cut?.cancel();
    previous?.remove();
    cut = previous = null;
  }
  one('.pc-steps').addEventListener('click', event => {
    const target = event.target.closest('[data-step]');
    if (!target || paused() || target.getAttribute('aria-pressed') === 'true') return;
    const media = gallery.querySelector('[data-frame]:not([hidden]) .study-media');
    if (!media || !media.animate) return;
    clearPrevious();
    previous = media.cloneNode(true);
    previous.querySelectorAll('video').forEach(video => {
      const still = new Image();
      still.src = video.poster;
      still.className = 'study-film';
      video.replaceWith(still);
    });
    previous.setAttribute('aria-hidden','true');
    previous.style.cssText = 'position:absolute;inset:0 0 auto;z-index:2;pointer-events:none';
    gallery.append(previous);
    const ahead = Number(target.dataset.step) > current();
    cut = previous.animate([
      {clipPath:'inset(0 0 0 0)'},
      {clipPath: ahead ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)'}
    ], {duration:595, easing:'cubic-bezier(.72,0,.2,1)', fill:'both'});
    cut.onfinish = clearPrevious;
  }, true);
  one('.pc-controls').addEventListener('keydown', event => {
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) clearPrevious();
  });

  const anchor = () => {
    const match = /^#study-([0-2])$/.exec(location.hash);
    if (!match) return;
    steps[Number(match[1])].click();
    gallery.scrollIntoView({block:'center'});
  };
  addEventListener('hashchange', anchor);
  anchor();

  const links = all('.pc-nav a');
  const sections = links.map(link => one(link.hash));
  let scheduled = false, currentSection = -1;
  function updateIndex() {
    scheduled = false;
    const line = innerHeight*.38;
    let active = 0;
    for (let i=1;i<sections.length;i++) {
      if (sections[i].getBoundingClientRect().top > line) break;
      active=i;
    }
    if (currentSection===active) return;
    links[currentSection]?.removeAttribute('aria-current');
    links[active].setAttribute('aria-current','location');
    currentSection=active;
  }
  function scheduleIndex() {
    if (scheduled || innerWidth <= 760) return;
    scheduled = true;
    requestAnimationFrame(updateIndex);
  }
  addEventListener('scroll', scheduleIndex, {passive:true});
  addEventListener('resize', scheduleIndex);
  scheduleIndex();

  const gs = window.gsap, scroll = window.ScrollTrigger;
  if (!gs || !scroll) return;
  gs.registerPlugin(scroll);
  const title = one('#pc-name');
  const words = title.textContent.split(' ');
  title.setAttribute('aria-label', title.textContent);
  title.replaceChildren();
  words.forEach((text, i) => {
    const span = document.createElement('span');
    span.className = 'pc-word';
    span.textContent = text;
    if (i) title.append(' ');
    title.append(span);
  });

  let effects;
  function install(intro) {
    effects?.revert();
    clearPrevious();
    if (paused()) return;
    effects = gs.context(() => {
      if (intro && scrollY < 40 && !location.hash) {
        const reveal = gs.timeline({defaults:{ease:'power4.out'}});
        reveal
          .from('.pc-word', {yPercent:60, clipPath:'inset(0 0 100% 0)', duration:.94, stagger:.052})
          .from('.pc-mast .pc-cta', {y:16, opacity:0, duration:.64}, .18)
          .from('.pc-window', {clipPath:'inset(0 0 98% 0)', duration:1, ease:'power4.inOut'}, .015);
      }
      gs.to('.pc-window .art', {
        scale:1.088, yPercent:3.9, ease:'none',
        scrollTrigger:{trigger:'.pc-window', start:'top 28%', end:'bottom top', scrub:.38}
      });
      all('.pc-essay, .pc-detail, .pc-status, .pc-next').forEach(block => {
        gs.timeline({scrollTrigger:{trigger:block, start:'top 93%', once:true}})
          .from(block, {'--pc-width':0, duration:.95, ease:'power4.inOut'})
          .from(block.children, {duration:.82, y:23, opacity:0, stagger:.066, ease:'power3.out'}, .22);
      });
      gs.from('.pc-intro', {
        duration:.88, y:44, opacity:.15, ease:'power3.out',
        scrollTrigger:{trigger:'.pc-intro',start:'top 96%',once:true}
      });
      gs.from('.pc-frames', {
        clipPath:'inset(0 0 0 100%)', duration:1.02, ease:'power4.inOut',
        scrollTrigger:{trigger:'.pc-contact-sheet',start:'top 88%',once:true}
      });
      gs.from('.pc-steps button', {
        y:14,opacity:0,duration:.64,stagger:.09,ease:'power3.out',
        scrollTrigger:{trigger:'.pc-steps',start:'top 94%',once:true}
      });
    }, page);
  }
  install(true);
  let motionPaused = paused();
  new MutationObserver(() => {
    if (paused() === motionPaused) return;
    motionPaused = paused();
    install(false);
  }).observe(root, {attributes:true, attributeFilter:['class']});
})();

