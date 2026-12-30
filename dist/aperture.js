const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const root = document.documentElement,
  body = document.body,
  still = () => root.hasAttribute('data-still');
const media = matchMedia('(prefers-reduced-motion: reduce)'),
  motion = $('.motion');
const front = body.matches('.home'),
  work = body.matches('.work'),
  profile = body.matches('.about');
const stage = $('.stage'),
  strip = $('.passage'),
  marks = $('.marks'),
  caption = $('.caption'),
  show = $('.show'),
  cards = all('[data-card]');
const params = new URLSearchParams(location.search);
root.classList.add('enhanced');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (x, a, b) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const wrap = (k, n) => ((k % n) + n) % n,
  number = (i) => String(i + 1).padStart(2, '0');
const selected = () => cards.map((a, i) => (a.hidden ? -1 : i)).filter((i) => i >= 0);
let engine,
  raf = 0,
  stamp = 0,
  aim = 0,
  pos = 0,
  index = -1,
  filter = 'all',
  drag = null,
  stopped = false,
  loading = false;
let visible = selected(),
  choice = 0;
function refresh() {
  motion.hidden = false;
  motion.setAttribute('aria-pressed', String(still()));
  motion.title = still() ? 'Включить движение' : 'Остановить движение';
  motion.setAttribute('aria-label', motion.title);
  document.dispatchEvent(new Event('motionchange'));
}
function toggle(value) {
  root.toggleAttribute('data-still', value);
  refresh();
  if (!stage) return;
  if (stopped) updateStill();
  if (value) {
    root.removeAttribute('data-opening');
    const was = front && pos > 2.65;
    root.classList.remove('scene');
    body.classList.remove('darkroom');
    body.classList.remove('listing');
    if (work) {
      $('.switch').setAttribute('aria-pressed', 'false');
      $('.switch span').textContent = 'Список';
    }
    engine?.pause(true);
    stage.removeAttribute('data-macro');
    stage.removeAttribute('style');
    stage.classList.remove('rendered');
    for (const child of stage.querySelectorAll('.identity, .launch')) {
      child.removeAttribute('style');
      child.inert = false;
    }
    if (was) cards[choice].scrollIntoView({ block: 'center', behavior: 'instant' });
    else if (front) scrollTo({ top: 0, behavior: 'instant' });
  } else {
    if (front) {
      scrollTo({ top: 0, behavior: 'instant' });
      pos = aim = 0;
    }
    boot();
  }
}
motion.onclick = () => {
  const value = !still();
  try {
    localStorage.setItem('v-motion', value ? 'off' : 'on');
  } catch {}
  toggle(value);
};
media.addEventListener('change', () => {
  try {
    if (localStorage.getItem('v-motion')) return;
  } catch {}
  toggle(media.matches);
});
refresh();
const copy = $('.copy');
if (navigator.clipboard) {
  copy.hidden = false;
  let timer;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      copy.querySelector('span').textContent = 'Ссылка скопирована';
      clearTimeout(timer);
      timer = setTimeout(() => (copy.querySelector('span').textContent = 'Копировать ссылку'), 2300);
    } catch {
      window.prompt('Ссылка на Telegram', copy.dataset.copy);
    }
  };
}
const list = () => body.classList.contains('listing');
function save() {
  if (!work) return;
  const path = new URL(location.href);
  for (const [key, value] of Object.entries({
    project: cards[choice].dataset.card,
    category: filter === 'all' ? '' : filter,
    view: list() ? 'list' : '',
  })) {
    if (value) path.searchParams.set(key, value);
    else path.searchParams.delete(key);
  }
  path.hash = '';
  history.replaceState(null, '', path);
}
function change(next, update = true) {
  if (!cards.length || next === index) return;
  index = next;
  choice = visible[index];
  const a = cards[choice],
    title = a.querySelector('b').textContent,
    info = a.querySelector('span').textContent;
  $('.caption h2 a').textContent = title;
  caption.style.setProperty('--chars', title.length);
  $('.caption p').textContent = info;
  $('.edition i').textContent = number(index);
  $('.edition em').textContent = front ? '05' : number(visible.length - 1);
  all('.caption a,.inspect').forEach((el) => (el.href = a.href));
  $('.inspect').setAttribute('aria-label', 'Открыть проект «' + title + '»');
  all('.marks button').forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
  if (update && !still()) {
    if (work) save();
    const lines = all('.caption h2,.caption p,.edition i');
    lines.forEach((el, i) => {
      el.getAnimations().forEach((x) => x.cancel());
      el.animate(
        [
          { opacity: 0.06, transform: 'translate(0, .6em)', clipPath: 'inset(-5% -5% 90% -5%)' },
          { opacity: 1, transform: 'none', clipPath: 'inset(-5%)' },
        ],
        { duration: 480 + i * 42, easing: 'cubic-bezier(.15,1,.28,1)' },
      );
    });
  }
}
function controls() {
  marks.replaceChildren();
  for (const [k, i] of visible.slice(0, front ? 5 : 17).entries()) {
    const b = document.createElement('button');
    b.setAttribute('aria-label', cards[i].querySelector('b').textContent);
    b.onclick = () => go(k);
    marks.appendChild(b);
  }
}
function go(k, relative = false) {
  // A new selection takes priority over the shared cover. Keeping the old
  // snapshot here also lets WebKit scroll it before delivering a wheel event.
  opening?.skipTransition();
  if (front) {
    const target = wrap(relative ? index + k : k, 5);
    scrollTo({ top: (target + 3) * unit(), behavior: 'smooth' });
  } else {
    const n = visible.length;
    aim = relative ? Math.round(aim) + k : aim + wrap(k - aim + n / 2, n) - n / 2;
    wake();
  }
}
if (cards.length) {
  all('[data-go]').forEach((b) => (b.onclick = () => go(+b.dataset.go, true)));
  document.addEventListener('keydown', (e) => {
    if (
      !engine ||
      still() ||
      list() ||
      (front && pos < 2.66) ||
      (scrollY > stage.offsetHeight * 0.6 && work) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1, true);
    }
  });
  controls();
  change(0, false);
}
const unit = () => stage.clientHeight * 0.87;
function measure() {
  if (!stage || work) return;
  if (front) aim = clamp(scrollY / unit(), 0, 7);
  if (profile) aim = clamp(scrollY / stage.clientHeight);
  wake();
}
function wake() {
  if (!raf && engine && !still() && !list()) raf = requestAnimationFrame(draw);
}
function draw(t) {
  raf = 0;
  if (!engine || still() || list()) return;
  const dt = stamp ? Math.min(0.065, (t - stamp) / 1000) : 1 / 60;
  stamp = t;
  pos += (aim - pos) * (1 - Math.exp(-(drag ? 32 : 10.4) * dt));
  if (Math.abs(aim - pos) < 0.0008) pos = aim;
  else wake();
  if (work) {
    engine.turn = pos;
    change(wrap(Math.round(pos), visible.length));
  } else if (front) {
    const i = Math.floor(pos),
      p = pos < 3 ? pos : i + smooth(pos - i, 0.065, 0.935);
    engine.progress = p;
    const enter = 1 - smooth(p, 0.04, 0.48),
      folio = smooth(p, 0.6, 0.98) * (1 - smooth(p, 1.22, 1.71)),
      open = smooth(p, 2.52, 2.99);
    $('.launch').style.opacity = enter;
    $('.launch').inert = p > 0.31;
    $('.launch').style.transform = 'translateY(' + (1 - enter) * 55 + 'px)';
    $('.folio-count').style.opacity = folio;
    $('.folio-count').style.transform = 'translateY(' + (1 - folio) * 35 + '%)';
    show.style.opacity = open;
    show.style.transform = 'translateY(' + (1 - open) * 32 + 'px)';
    show.setAttribute('aria-hidden', String(!open));
    show.inert = open < 0.45;
    change(clamp(Math.round(p) - 3, 0, 4));
  } else engine.progress = pos * 0.65;
}
function ready() {
  if (still()) return;
  root.classList.add('scene');
  engine.selected = visible;
  engine.pause(list());
  if (front && location.hash === '#works') scrollTo({ top: 3 * unit(), behavior: 'instant' });
  // Switching to the pinned gallery changes the height above fragment links.
  if (front && ['#cut', '#contact'].includes(location.hash)) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
  if (work) engine.turn = pos;
  measure();
  wake();
}
async function boot() {
  if (still() || !stage || loading || stopped) return;
  if (engine) {
    ready();
    return;
  }
  loading = true;
  try {
    const { mount } = await import('./eruption.js?v=17.0.0');
    if (still()) return;
    engine = await mount($('.tiger'), cards, body.classList[0]);
    if (still()) {
      engine.pause(true);
      return;
    }
    ready();
  } catch (err) {
    console.warn('3D unavailable', err.message);
    fallback();
  } finally {
    loading = false;
  }
}
function updateStill() {
  const rest = $('.rest');
  if (rest) rest.src = still() ? 'assets/tiger-still.webp' : 'assets/tiger-loop.webp';
}
// The fallback uses a clean capture of the same jump. Keep the title in
// the DOM so it can fill narrow screens without cropping any letters.
function playPlate() {
  if (still() || stage.classList.contains('screening')) return;
  const replay = $('.replay');
  const film = document.createElement('video'),
    title = $('.identity'),
    skip = $('.skip-shot');
  film.className = 'arrival';
  film.defaultMuted = film.muted = film.playsInline = film.autoplay = true;
  film.setAttribute('muted', '');
  film.setAttribute('playsinline', '');
  film.setAttribute('aria-hidden', 'true');
  film.src = 'assets/leap.mp4';
  const scope = new AbortController();
  const options = { signal: scope.signal };
  let id, end, timer;
  function finish() {
    if (scope.signal.aborted) return;
    scope.abort();
    clearTimeout(timer);
    cancelAnimationFrame(id);
    film.pause();
    film.remove();
    stage.classList.remove('screening');
    root.removeAttribute('data-opening');
    title.removeAttribute('style');
    stage.style.removeProperty('--awake');
    skip.hidden = true;
  }
  function frame(now) {
    if (window.scrollY > 8 || still()) return finish();
    if (film.ended && !end) end = now;
    const t = film.currentTime + 0.06 + (end ? (now - end) / 1000 : 0);
    if (t > 4.96) return finish();
    const settle = smooth(t, 3.83, 4.95);
    title.style.setProperty('--etch', smooth(t, 2.695, 3.258));
    title.style.setProperty('--settle', settle);
    stage.style.setProperty('--awake', settle);
    film.style.opacity = 1 - settle;
    skip.hidden = t > 2.16;
    id = requestAnimationFrame(frame);
  }
  timer = setTimeout(finish, 12500);
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') finish();
    },
    options,
  );
  document.addEventListener('motionchange', finish, options);
  skip.addEventListener('click', finish, options);
  film.addEventListener('error', finish, options);
  stage.append(film);
  root.setAttribute('data-opening', '');
  stage.classList.add('screening');
  frame(performance.now());
  // Play synchronously when invoked by a tap on a restricted device.
  film
    .play()
    .then(() => {
      replay.setAttribute('aria-label', 'Повторить прыжок');
      replay.querySelector('span').textContent = 'Повторить прыжок';
    })
    .catch((error) => {
      if (scope.signal.aborted) return;
      if (error.name !== 'NotAllowedError') replay.hidden = true;
      finish();
    });
}
function fallback() {
  const intro = front && root.hasAttribute('data-opening') && !still() && scrollY < 5;
  root.removeAttribute('data-opening');
  updateStill();
  stopped = true;
  root.classList.remove('scene');
  body.classList.remove('darkroom');
  body.classList.remove('listing');
  engine?.pause(true);
  engine = null;
  if (work) filterCards(filter, false);
  if (front) {
    $('.identity').removeAttribute('style');
    $('.launch').removeAttribute('style');
    $('.launch').inert = false;
  }
  stage.removeAttribute('data-macro');
  stage.removeAttribute('style');
  stage.classList.remove('rendered');
  if (front) {
    const replay = $('.replay');
    root.classList.add('cinema');
    replay.setAttribute('aria-label', 'Смотреть прыжок');
    replay.querySelector('span').textContent = 'Смотреть прыжок';
    replay.onclick = playPlate;
    if (intro) playPlate();
  }
}
if (stage) {
  stage.addEventListener('unsupported', fallback);
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', measure);
  addEventListener('pageshow', measure);
  const skip = $('.skip-shot');
  if (skip)
    skip.onclick = () => {
      root.removeAttribute('data-opening');
      root.setAttribute('data-bypass', '');
      skip.hidden = true;
    };
  const brake = $('.brake');
  if (brake) {
    brake.onkeydown = (e) => {
      if (engine && e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) engine.ignite();
      }
      if (engine && e.key === ' ') {
        e.preventDefault();
        engine.hold = true;
      }
    };
    brake.onblur = brake.onkeyup = () => {
      if (engine) engine.hold = false;
    };
  }
  if (front)
    $('.jump').onclick = (e) => {
      if (engine && !still()) {
        e.preventDefault();
        go(0);
      }
    };
}
function filterCards(name, update) {
  filter = name;
  for (const a of cards) a.hidden = filter !== 'all' && filter !== a.dataset.category;
  visible = selected();
  all('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(filter === b.dataset.filter)));
  if (engine) engine.selected = visible;
  $('.directory sup').textContent = visible.length;
  controls();
  const loc = visible.findIndex((i) => cards[i].dataset.card === params.get('project'));
  pos = aim = update ? 0 : Math.max(0, loc);
  index = -1;
  change(pos, update);
  wake();
}
if (work) {
  const buttons = all('[data-filter]'),
    switcher = $('.switch');
  function view(toList) {
    body.classList.toggle('listing', toList);
    switcher.setAttribute('aria-pressed', String(toList));
    $('.switch span').textContent = toList ? 'Галерея' : 'Список';
    engine?.pause(toList || still());
    if (!toList) wake();
  }
  view(params.get('view') === 'list');
  switcher.onclick = () => {
    view(!list());
    save();
  };
  buttons.forEach((b) => (b.onclick = () => filterCards(b.dataset.filter, true)));
  filterCards(
    buttons.find((b) => b.dataset.filter === params.get('category'))?.dataset.filter || 'all',
    false,
  );
  let wheel = 0,
    lastWheel = 0,
    lastStep = -1000,
    moved = false;
  // During a keyboard-initiated switch WebKit's scrolling thread can apply
  // a wheel delta without sending the DOM wheel event. Consume it once, only
  // at the top of a moving gallery. Keep native touch and page keys intact.
  let followingArrow = -Infinity;
  document.addEventListener('keydown', (event) => {
    followingArrow =
      event.defaultPrevented && /^(ArrowLeft|ArrowRight)$/.test(event.key) && scrollY === 0
        ? performance.now()
        : -Infinity;
  });
  const releaseScroll = () => {
    followingArrow = -Infinity;
  };
  document.addEventListener('pointerdown', releaseScroll, { passive: true });
  document.addEventListener('touchstart', releaseScroll, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      const now = performance.now();
      if (now - followingArrow > 620 || !engine || still() || list() || scrollY < 8) return;
      releaseScroll();
      if (scrollY >= innerHeight * 0.6 || index >= visible.length - 1) return;
      scrollTo({ top: 0, behavior: 'instant' });
      go(1, true);
      lastStep = now;
      wheel = 0;
    },
    { passive: true },
  );
  // WebKit can deliver the first wheel event to the root while a shared
  // image is crossing pages. Route it only over the visible gallery.
  document.addEventListener(
    'wheel',
    (e) => {
      if (e.cancelable) releaseScroll();
      if (e.ctrlKey || e.metaKey || !engine || still() || list() || scrollY > 8) return;
      if (!stage.contains(e.target)) {
        if (e.target !== root) return;
        const bounds = stage.getBoundingClientRect();
        if (e.clientY < bounds.top || e.clientY >= bounds.bottom) return;
      }
      const now = performance.now(),
        delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      if (
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) &&
        ((index === visible.length - 1 && delta > 0) || (index === 0 && delta < 0)) &&
        now - lastStep > 550
      )
        return;
      e.preventDefault();
      if (now - lastWheel > 150) wheel = 0;
      lastWheel = now;
      wheel += delta * (e.deltaMode === 1 ? 32 : 1);
      if (Math.abs(wheel) > 30 && now - lastStep > 410) {
        go(Math.sign(wheel), true);
        wheel = 0;
        lastStep = now;
      }
    },
    { passive: false },
  );
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button,.caption')) return;
    moved = false;
    drag = { x: e.clientX, from: pos, at: performance.now(), target: e.target };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const delta = drag.x - e.clientX;
    if (!moved && Math.abs(delta) < 5) return;
    moved = true;
    drag.target.setPointerCapture(e.pointerId);
    aim = drag.from + delta / (innerWidth * 0.45);
    wake();
  });
  function release(e) {
    if (!drag) return;
    if (moved) {
      const velocity = (drag.x - e.clientX) / Math.max(45, performance.now() - drag.at);
      aim = Math.round(aim + clamp(velocity * 0.4, -1.3, 1.3));
      wake();
    }
    drag = null;
  }
  stage.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) {
        e.preventDefault();
        moved = false;
      }
    },
    true,
  );
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
}
boot();

// Give the exact sheet a shared name only on a matching cross-page navigation.
let shared, opening;
function bridge(other) {
  if (still() || !other) return;
  const path = new URL(other, location.href).pathname;
  const slug = path.match(/projects\/([^/]+)\.html$/)?.[1];
  if (slug) {
    shared =
      cards.find((a) => a.dataset.card === slug && a.getClientRects().length)?.querySelector('img') ||
      $('.next[href="' + slug + '.html"] img');
    if (!shared && cards[choice]?.dataset.card === slug) {
      const surface = $('.inspect');
      if (surface?.getClientRects().length) {
        shared = surface;
        surface.style.background = 'center / cover no-repeat url(' + cards[choice].dataset.plate + ')';
      }
    }
  } else if (body.matches('.case')) shared = $('.cover');
  if (shared) shared.style.viewTransitionName = 'print';
}
for (const type of ['pageswap', 'pagereveal'])
  addEventListener(type, (e) => {
    if (!e.viewTransition) return;
    if (type === 'pagereveal') opening = e.viewTransition;
    bridge(type === 'pageswap' ? e.activation?.entry?.url : window.navigation?.activation?.from?.url);
    e.viewTransition.finished.finally(() => {
      if (opening === e.viewTransition) opening = null;
      if (!shared) return;
      shared.style.removeProperty('view-transition-name');
      shared.style.removeProperty('background');
      shared = null;
    });
  });
