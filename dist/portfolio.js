'use strict';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const motionControl = document.querySelector('[data-motion-control]');
const ease = 'cubic-bezier(.22,1,.36,1)';
let paused = false;
try { paused = localStorage.getItem('valorin-motion') === 'paused'; } catch {}

function updateMotion() {
  root.classList.toggle('motion-paused', paused || reduced.matches);
  if (!motionControl) return;
  motionControl.hidden = reduced.matches;
  motionControl.setAttribute('aria-pressed', String(paused));
  motionControl.textContent = paused ? 'Включить анимацию' : 'Пауза анимации';
}
const gentle = () => paused || reduced.matches;
motionControl?.addEventListener('click', () => {
  paused = !paused;
  try { localStorage.setItem('valorin-motion', paused ? 'paused' : 'running'); } catch {}
  updateMotion();
  requestUpdate();
});
reduced.addEventListener('change', () => { updateMotion(); requestUpdate(); });
updateMotion();

// A single scroll observer owns the small set of onscreen transforms.
const hero = document.querySelector('.hero');
const visibleArt = new Set();
const viewportMotion = new IntersectionObserver(items => {
  for (const item of items) {
    if (item.isIntersecting) visibleArt.add(item.target);
    else visibleArt.delete(item.target);
  }
  requestUpdate();
}, { rootMargin: '55px' });
document.querySelectorAll('[data-parallax]').forEach(node => viewportMotion.observe(node));

let frame;
function updateScroll() {
  frame = undefined;
  const height = innerHeight;
  const range = document.documentElement.scrollHeight - height;
  root.style.setProperty('--read', range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0);
  if (hero) {
    hero.style.setProperty('--hero-pull', gentle() ? 0 : Math.min(1.6, Math.max(0, scrollY / height)));
  }
  for (const node of visibleArt) {
    const rect = node.getBoundingClientRect();
    const relative = (rect.top + rect.height / 2 - height / 2) / Math.max(1, height);
    const shift = gentle() ? 0 : Math.min(15, rect.height * .033) * Math.max(-1, Math.min(1, relative));
    node.style.setProperty('--drift', shift.toFixed(2) + 'px');
  }
}
function requestUpdate() {
  if (frame === undefined) frame = requestAnimationFrame(updateScroll);
}
addEventListener('scroll', requestUpdate, { passive:true });
addEventListener('resize', requestUpdate, { passive:true });
requestUpdate();

if (hero && !gentle()) {
  const title = [...hero.querySelectorAll('h1 > span > span')];
  title.forEach((line, i) => line.animate([
    { transform:'translateY(112%) skewY(4deg)' },
    { transform:'translateY(0)' }
  ], { duration:820, delay:45+i*92, easing:ease, fill:'backwards' }));
  hero.querySelectorAll('.hero-intro, .hero-label, .pill').forEach((el,i) => el.animate([
    { opacity:0, transform:'translateY(13px)' },
    { opacity:1, transform:'translateY(0)' }
  ], { duration:540, delay:130+i*48, easing:ease, fill:'backwards' }));
}
const appear = new IntersectionObserver(entries => {
  let i = 0;
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    appear.unobserve(entry.target);
    if (gentle()) continue;
    if (entry.target.hasAttribute('data-curtain')) {
      entry.target.animate([
        { clipPath:'inset(5% 0 22% 0)', transform:'translateY(25px)' },
        { clipPath:'inset(0 0 0 0)', transform:'translateY(0)' }
      ], { duration:820, easing:ease });
      const shot=entry.target.querySelector('.art');
      shot?.animate([{ transform:'scale(1.11)' },{ transform:'scale(1)' }], { duration:920, easing:ease });
    } else entry.target.animate([
      { opacity:.28, transform:'translateY(21px)' },
      { opacity:1, transform:'translateY(0)' }
    ], { duration:680, delay:Math.min(i++, 4)*44, easing:ease, fill:'backwards' });
  }
}, { threshold:.10 });
document.querySelectorAll('[data-reveal]').forEach(node=>appear.observe(node));

const featureLinks = [...document.querySelectorAll('[data-feature-link]')];
const selected = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    for (const link of featureLinks) {
      if (link.dataset.featureLink === entry.target.dataset.feature) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
}, {rootMargin:'-25% 0px -45% 0px'});
document.querySelectorAll('[data-feature]').forEach(node=>selected.observe(node));

const catalog = document.querySelector('[data-catalog]');
const filters = document.querySelector('[data-filters]');
if (catalog && filters) {
  const cards = [...catalog.querySelectorAll('[data-card]')];
  const buttons = [...filters.querySelectorAll('[data-filter]')];
  const status = document.querySelector('[data-filter-status]');
  let running = [];
  function filter(category, animate) {
    running.forEach(animation=>animation.cancel());
    running = [];
    const old = new Map(animate && !gentle() ? cards.filter(card=>!card.hidden)
      .map(card=>[card, card.getBoundingClientRect()]) : []);
    const showing = [];
    cards.forEach(card => {
      card.hidden = category !== 'all' && card.dataset.category !== category;
      if (!card.hidden) showing.push(card);
    });
    for (const [i,card] of showing.entries()) {
      if (!animate || gentle()) break;
      const previous = old.get(card);
      if (previous) {
        const now = card.getBoundingClientRect();
        const dx = previous.left-now.left, dy = previous.top-now.top;
        if (dx || dy) running.push(card.animate([
          { transform:`translate(${dx}px,${dy}px)` },{ transform:'translate(0)' }
        ], { duration:440, easing:ease }));
      } else {
        running.push(card.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{
          duration:345, delay:Math.min(i,5)*24, easing:ease, fill:'backwards'
        }));
      }
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    status.textContent = `Показано ${showing.length} из ${cards.length}`;
    requestUpdate();
  }
  filters.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => filter(button.dataset.filter,true)));
  const category = location.hash.slice(1);
  filter(buttons.some(button=>button.dataset.filter===category) ? category : 'all',false);
}

for (const study of document.querySelectorAll('[data-study]')) {
  const controls = study.querySelector('[data-study-controls]');
  const choices = [...study.querySelectorAll('[data-step]')];
  const frames = [...study.querySelectorAll('[data-frame]')];
  let active = -1;
  let entering;
  function show(index, animate) {
    if (active === index) return;
    entering?.cancel();
    const direction = index > active ? 1 : -1;
    active = index;
    for (const [i,button] of choices.entries()) button.setAttribute('aria-pressed', String(i===index));
    for (const [i,figure] of frames.entries()) {
      figure.hidden = i!==index;
      if (figure.hidden) figure.querySelector('video')?.pause();
    }
    if (animate && !gentle()) entering = frames[index].animate([
      { opacity:.25, transform:`translateX(${12*direction}px)` },
      { opacity:1, transform:'translateX(0)' }
    ], { duration:330, easing:ease });
    requestUpdate();
  }
  for (const [i,button] of choices.entries()) button.addEventListener('click', () => show(i,true));
  controls.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    let next = active + (['ArrowLeft','ArrowUp'].includes(event.key)?-1:1);
    if (event.key==='Home') next = 0;
    if (event.key==='End') next = choices.length-1;
    next = (next+choices.length)%choices.length;
    show(next,false);
    choices[next].focus();
  });
  show(0,false);
  controls.hidden = false;
}

// An image retains its position during navigation on browsers with MPA transitions.
addEventListener('pageswap', event => {
  if (!event.viewTransition || gentle() || !event.activation?.entry?.url) return;
  const nextPath = new URL(event.activation.entry.url).pathname;
  const source = [...document.querySelectorAll('.feature-link, .tile-link')].find(link => new URL(link.href).pathname === nextPath);
  const art = source?.querySelector('.art');
  if (art) {
    art.style.viewTransitionName = 'project-cover';
    const clear=()=>art.style.removeProperty('view-transition-name');
    event.viewTransition.finished.then(clear,clear);
  }
});
addEventListener('pagereveal', event => {
  if (!event.viewTransition || gentle()) return;
  const art = document.querySelector('[data-hero-image] .art');
  if (!art) return;
  art.style.viewTransitionName = 'project-cover';
  event.viewTransition.finished.then(()=>art.style.removeProperty('view-transition-name'),()=>art.style.removeProperty('view-transition-name'));
});
