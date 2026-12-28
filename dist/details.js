const $ = (s, el = document) => el.querySelector(s),
  all = (s, el = document) => Array.from(el.querySelectorAll(s));
const still = () => document.documentElement.hasAttribute('data-still');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b)),
  smooth = (k) => k * k * (3 - 2 * k);
const ramp = (x, a, b) => smooth(clamp((x - a) / (b - a)));
const approach = (a, b, s) => a + (b - a) * s;
const wrap = (n, len) => ((n % len) + len) % len;
function animateWhile(el, draw, visible = () => true) {
  let seen = false,
    id = 0,
    stamp = 0,
    t = 0;
  function step(now) {
    id = 0;
    if (!seen || document.hidden || $('dialog[open]') || still() || !visible()) {
      stamp = 0;
      return;
    }
    const dt = stamp ? clamp((now - stamp) * 0.001, 0.001, 0.06) : 0.016;
    stamp = now;
    t += dt;
    if (draw(t, dt) !== false) id = requestAnimationFrame(step);
  }
  function wake() {
    if (!id) id = requestAnimationFrame(step);
  }
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    wake();
  }).observe(el);
  for (const event of ['motionchange', 'visibilitychange', 'reelstate', 'dialchange'])
    document.addEventListener(event, wake);
  for (const event of ['scroll', 'resize', 'pageshow']) addEventListener(event, wake, { passive: true });
  return wake;
}
function garage(panel) {
  const button = $('.motor'),
    feature = panel.closest('.feature'),
    card = panel.closest('.card'),
    cover = panel.closest('.cover');
  const anchor = card || feature || cover;
  const canvas = document.createElement('canvas');
  canvas.className = 'motor-view';
  canvas.setAttribute('aria-hidden', 'true');
  let showroom = null,
    inflight = false,
    px = 0,
    py = 0,
    dx = 0,
    dy = 0,
    spin = 0,
    drag = null,
    spinTo = 0,
    unfold = 0,
    explode = false,
    arrival = 0;
  let moved = false,
    lastRender = 0;
  function onScreen() {
    if (card) return card.matches('.screen .now');
    return (
      !feature ||
      !document.documentElement.hasAttribute('data-film') ||
      feature.style.visibility === 'visible'
    );
  }
  function load() {
    if (inflight || still() || navigator.connection?.saveData) return;
    inflight = true;
    import('./rs.js?v=13')
      .then(({ showroom }) => showroom(canvas))
      .then((api) => {
        showroom = api;
        panel.append(canvas);
        wake();
      })
      .catch(() => panel.classList.remove('motor-live'));
  }
  const wake = animateWhile(
    anchor,
    (t, dt) => {
      if (!showroom) {
        load();
        return false;
      }
      if (!onScreen()) return false;
      const width = panel.clientWidth,
        height = panel.clientHeight;
      if (!width || !height) return false;
      const cinema = !!card;
      const age =
        feature && document.documentElement.hasAttribute('data-film') ? +feature.dataset.age || 1 : 1;
      const pull = cover ? ramp(-cover.getBoundingClientRect().top / height, 0, 0.7) : 0;
      const exit = ramp(age, 1.12, 1.47),
        approachIn = 1 - ramp(age, 0.54, 1.03);
      const axle = Math.max(exit, approachIn);
      arrival = Math.min(1, arrival + dt * 0.9);
      px = approach(px, dx, 1 - Math.exp(-dt * 5.2));
      py = approach(py, dy, 1 - Math.exp(-dt * 5.2));
      spin = approach(spin, spinTo, 1 - Math.exp(-dt * 8.15));
      unfold = approach(unfold, +explode, 1 - Math.exp(-dt * 4.4));
      const stretch =
        Math.max(
          unfold,
          cover ? pull : 0,
          (1 - ramp(arrival, 0.05, 0.97)) * 0.84,
          feature ? Math.sin(approachIn * Math.PI) * 0.82 : 0,
        ) *
        (1 - axle);
      if (showroom.software) {
        if (t - lastRender < 0.066 && arrival < 1) return;
        lastRender = t;
      }
      const angle =
        48 +
        spin +
        px * 31 +
        (showroom.software ? 0 : Math.sin(t * 0.57) * 7) +
        70 * pull +
        (1 - ramp(arrival, 0, 1)) * 73 +
        approachIn * 78;
      showroom.paint({
        w: width,
        h: height,
        px,
        py,
        angle,
        stretch,
        dt,
        time: t,
        energy: axle,
        axle,
        anchor: cinema ? 0.5 : 0.523,
        exit,
      });
      if (!panel.classList.contains('motor-live')) {
        panel.classList.add('motor-live');
        button.hidden = false;
      }
      if (
        showroom.software &&
        arrival === 1 &&
        Math.abs(unfold - Number(explode)) < 0.001 &&
        Math.abs(px - dx) + Math.abs(py - dy) + Math.abs(spinTo - spin) < 0.004
      )
        return false;
    },
    onScreen,
  );
  function reset() {
    if (still()) {
      panel.classList.remove('motor-live');
      button.hidden = true;
      explode = false;
      button.setAttribute('aria-pressed', 'false');
      $('span', button).textContent = 'Разобрать';
    } else if (!card || onScreen()) load();
  }
  document.addEventListener('motionchange', reset);
  document.addEventListener('dialchange', () => {
    if (card && onScreen()) {
      arrival = 0;
      load();
      wake();
    }
  });
  button.onclick = () => {
    explode = !explode;
    wake();
    button.setAttribute('aria-pressed', String(explode));
    $('span', button).textContent = explode ? 'Собрать' : 'Разобрать';
  };
  anchor.addEventListener('pointermove', (e) => {
    wake();
    const rect = anchor.getBoundingClientRect();
    dx = clamp((2 * (e.clientX - rect.left)) / rect.width - 1, -1, 1);
    dy = clamp((2 * (e.clientY - rect.top)) / rect.height - 1, -1, 1);
    if (drag && !card) {
      const delta = e.clientX - drag.x;
      spinTo = drag.v - (delta * 340) / rect.width;
      if (Math.abs(delta) > 6) moved = true;
    }
  });
  anchor.addEventListener('dragstart', (e) => e.preventDefault());
  anchor.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,.open-case') || !showroom || still() || card) return;
    drag = { x: e.clientX, v: spinTo };
    moved = false;
    e.target.setPointerCapture(e.pointerId);
  });
  anchor.addEventListener('pointerleave', () => {
    dx = dy = 0;
    wake();
  });
  anchor.addEventListener('pointerup', () => {
    drag = null;
  });
  anchor.addEventListener('pointercancel', () => {
    drag = null;
    moved = false;
  });
  anchor.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail && !e.target.closest('button,.open-case')) {
        e.preventDefault();
        moved = false;
      }
    },
    true,
  );
  canvas.addEventListener('webglcontextlost', () => {
    panel.classList.remove('motor-live');
    button.hidden = true;
    showroom = null;
  });
  if (!feature) reset();
  else if (document.readyState === 'complete') load();
  else addEventListener('load', load, { once: true });
}
const vehicle = $('.feature .porsche,.cover .porsche,.archive .card .porsche');
if (vehicle) garage(vehicle);
if ($('.study')) {
  const ink = getComputedStyle($('#frames')).getPropertyValue('--paper');
  if (ink) $('.study').style.setProperty('--case', ink);
  const back = $('.crumb a');
  const slug = location.pathname.split('/').pop().split('.')[0];
  back.href += '#work-' + slug;
  if (!still()) back.href = '../work.html?project=' + slug;
  if (!still() && window.gsap) {
    const observe = new IntersectionObserver((items) => {
      for (const item of items)
        if (item.isIntersecting) {
          observe.unobserve(item.target);
          if (!still())
            window.gsap.from(item.target, {
              yPercent: 16,
              opacity: 0.02,
              duration: 0.85,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            });
        }
    });
    for (const node of all('.overview p,.specs h2,.story h2,.next strong')) observe.observe(node);
  }
}
// The blade throws embers and slices the two halves of the sun independently.
function blade(panel) {
  const source = panel.closest('.feature,.card,.cover');
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d');
  canvas.className = 'embers';
  panel.append(canvas);
  const sun = $('.sol', panel),
    lower = sun.cloneNode(false);
  sun.after(lower);
  sun.classList.add('north');
  lower.classList.add('south');
  let trail = [],
    sparks = [],
    last = 0,
    frame = 0,
    width = 0,
    height = 0,
    split = 0;
  function resize() {
    width = panel.clientWidth;
    height = panel.clientHeight;
    const dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
  }
  function burst(x, y, n, vx, vy) {
    for (let i = 0; i < n; i++) {
      const life = 0.26 + Math.random() * 0.54,
        angle = Math.random() * 6.28,
        force = 47 + Math.random() * 240;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * force + vx * 0.74,
        vy: Math.sin(angle) * force + vy * 0.6 - 92,
        life,
        len: 0.4 + Math.random() * 3,
      });
    }
  }
  function paint(now) {
    frame = 0;
    const dt = clamp((now - last) / 1000, 0, 0.042);
    last = now;
    ctx.clearRect(0, 0, width, height);
    if (still()) {
      trail = [];
      sparks = [];
      split = 0;
    }
    trail = trail.filter((point) => now - point.t < 235);
    sparks = sparks.filter((p) => (p.life -= dt) > 0).slice(-180);
    ctx.globalCompositeOperation = 'lighter';
    if (trail.length > 1) {
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1],
          b = trail[i],
          power = clamp(1 - (now - b.t) / 235);
        if (b.t - a.t > 80) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(255,32,1,' + power * 0.4 + ')';
        ctx.lineWidth = power * 11 + 0.1;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,202,115,' + power + ')';
        ctx.lineWidth = power * 2.7 + 0.05;
        ctx.stroke();
      }
    }
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-2 * dt);
      p.vy += 380 * dt;
      ctx.lineWidth = p.len * 0.65;
      ctx.strokeStyle = 'rgba(255,' + Math.floor(p.life * 360) + ',22,' + clamp(p.life * 3) + ')';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028);
      ctx.stroke();
    }
    split = Math.max(0, split - dt * 1.14);
    panel.style.setProperty('--slice', Math.sin(split * Math.PI) ** 0.66);
    if (trail.length || sparks.length || split) frame = requestAnimationFrame(paint);
  }
  function slash(e) {
    if (still() || source.matches('.card:not(.now)')) return;
    if (panel.clientWidth !== width || panel.clientHeight !== height) resize();
    const r = panel.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top,
      t = performance.now();
    const prev = trail.at(-1),
      vx = prev ? x - prev.x : 0,
      vy = prev ? y - prev.y : 0;
    const power = Math.hypot(vx, vy);
    if (power > 1 || e.type === 'pointerdown')
      burst(x, y, Math.min(14, Math.ceil(power * 0.14)) + 1, vx * 3, vy * 3);
    if (e.type === 'pointerdown' || (power > 24 && Math.abs(width / 2 - x) < width * 0.26 && split < 0.25)) {
      split = 1;
      burst(x, y, 39, vx, vy);
    }
    trail.push({ x, y, t });
    if (!frame) {
      last = t;
      frame = requestAnimationFrame(paint);
    }
  }
  source.addEventListener('pointermove', slash, { passive: true });
  source.addEventListener('pointerdown', slash, { passive: true });
}
const samurai = $('.feature .wind,.card .wind,.cover .wind');
if (samurai) blade(samurai);
function bookingDemo(phone) {
  const slots = all('.hours b', phone),
    days = all('.week span', phone);
  let time = 4,
    day = 4;
  const app = phone.parentElement;
  phone.closest('.poster').removeAttribute('aria-hidden');
  app.setAttribute('role', 'group');
  app.setAttribute('aria-label', 'Интерактивный пример записи');
  $('.app-name', app).textContent = 'Пример записи';
  const book = $('.book', phone);
  book.textContent = 'Подтвердить выбор';
  $('.confirmed', app).setAttribute('role', 'status');
  function keyable(item) {
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.onkeydown = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        item.click();
      }
    };
  }
  for (const item of [...slots, ...days, book]) keyable(item);
  function pick(items, i) {
    items.forEach((b, j) => {
      b.classList.toggle('picked', i === j);
      b.setAttribute('aria-pressed', String(i === j));
    });
  }
  function update(confirm = false) {
    $('.confirmed', app).lastChild.textContent = confirm ? 'Время выбрано' : 'Выберите время';
    $('.confirmed', app).style.visibility = confirm ? 'visible' : 'hidden';
    pick(slots, time);
    pick(days, day);
    $('.event i', app).textContent = 14 + day;
    $('.event small', app).textContent =
      ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'][day] +
      ', ' +
      slots[time].textContent;
    if (!still()) {
      $('.event', app).animate(
        [
          { scale: 0.63, opacity: 0 },
          { scale: 1, opacity: 1 },
        ],
        { duration: 420, easing: 'cubic-bezier(.15,1.45,.42,1)' },
      );
      $('.confirmed', app).animate(
        [
          { scale: 1, opacity: 1 },
          { scale: 0.62, opacity: 0, offset: 0.12 },
          { scale: 0.62, opacity: 0, offset: 0.62 },
          { scale: 1, opacity: 1 },
        ],
        { duration: 900, easing: 'ease-out' },
      );
    }
  }
  slots.forEach(
    (el, i) =>
      (el.onclick = () => {
        time = i;
        update();
      }),
  );
  days.forEach(
    (el, i) =>
      (el.onclick = () => {
        day = i;
        update();
      }),
  );
  book.onclick = () => update(true);
  update(true);
}
if ($('.cover .phone')) bookingDemo($('.cover .phone'));
function gasGiant(panel) {
  const host = panel.closest('.card,.cover');
  const canvas = document.createElement('canvas');
  canvas.className = 'rings';
  canvas.setAttribute('aria-hidden', 'true');
  let requested = false,
    draw,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  const wake = animateWhile(
    host,
    (t, dt) => {
      if (!requested) {
        requested = true;
        import('./rings.js?v=13')
          .then(({ planet }) => {
            panel.append(canvas);
            draw = planet(canvas);
            wake();
          })
          .catch(() => canvas.remove());
      }
      if (!draw) return false;
      x = approach(x, tx, 1 - Math.exp(-4 * dt));
      y = approach(y, ty, 1 - Math.exp(-4 * dt));
      draw(t, x, y, canvas.offsetWidth);
      panel.classList.add('rotating');
    },
    () => !host.matches('.card') || host.matches('.screen .now'),
  );
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    tx = clamp((2 * (e.clientX - r.left)) / r.width - 1, -1, 1);
    ty = clamp((2 * (e.clientY - r.top)) / r.height - 1, -1, 1);
  });
  host.addEventListener('pointerleave', () => {
    tx = ty = 0;
  });
  canvas.addEventListener('webglcontextlost', () => panel.classList.remove('rotating'));
}
const globe = $('.cover .orbit,.card .orbit');
if (globe) gasGiant(globe);
const steps = all('[data-step]');
if (steps.length) {
  const frames = all('[data-frame]');
  $('.steps').hidden = false;
  function setFrame(n, animate = true) {
    frames.forEach((frame, i) => {
      frame.hidden = i !== n;
      steps[i].setAttribute('aria-pressed', String(i === n));
      if (i !== n) frame.querySelector('video')?.pause();
    });
    if (!still() && animate)
      frames[n].animate(
        [
          { clipPath: 'inset(0 90% 0 0 round 2vw)', transform: 'scale(1.055)' },
          { clipPath: 'inset(0 0 0 0 round 0)', transform: 'none' },
        ],
        { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' },
      );
  }
  steps.forEach((b, i) => {
    b.onclick = () => setFrame(i);
    b.onkeydown = (e) => {
      const d = ['ArrowRight', 'ArrowDown'].includes(e.key)
        ? 1
        : ['ArrowLeft', 'ArrowUp'].includes(e.key)
          ? -1
          : 0;
      if (!d) return;
      e.preventDefault();
      const n = (i + d + 3) % 3;
      steps[n].focus();
      setFrame(n);
    };
  });
  setFrame(0, false);
}

// Keep the frame tabs addressable while scroll drives the same three shots.
const spread = $('.sequence'),
  screen = $('.cover'),
  layer = $('.cover .layers');
const coverFilm = $('.layers video');
const sight = new IntersectionObserver((entries) => {
  for (const item of entries) item.target.classList.toggle('is-live', item.isIntersecting);
  playback();
});
all('.art,.poster').forEach((box) => sight.observe(box));
function playback() {
  root.classList.toggle('motion-paused', still());
  root.classList.toggle('reading', !still());
  if (!coverFilm) return;
  if (document.hidden || still() || !$('.cover .poster').classList.contains('is-live')) coverFilm.pause();
  else coverFilm.play().catch(() => {});
}
const root = document.documentElement;
document.addEventListener('motionchange', playback);
document.addEventListener('visibilitychange', playback);
playback();
let latest = 0,
  frameId = 0,
  pointerX = 0,
  pointerY = 0,
  x = 0,
  y = 0;
function watch() {
  frameId = 0;
  if (still()) {
    screen.style.clipPath = 'none';
    layer.style.removeProperty('--x');
    layer.style.removeProperty('--y');
    layer.style.removeProperty('--drift');
    return;
  }
  const area = screen.getBoundingClientRect();
  const left = ramp(area.top, 0, innerHeight * 0.69);
  screen.style.clipPath = 'inset(0 ' + left * 6 + '%)';
  x = approach(x, pointerX, 0.14);
  y = approach(y, pointerY, 0.14);
  layer.style.setProperty('--x', x);
  layer.style.setProperty('--y', y);
  layer.style.setProperty('--drift', clamp(-area.top / area.height) * 0.68);
  const box = spread.getBoundingClientRect();
  const gap = box.height - $('#frames').offsetHeight;
  if (gap > 100) {
    const n = Math.round(clamp(-box.top / gap) * 2);
    if (n !== latest) {
      latest = n;
      if (steps[n].getAttribute('aria-pressed') !== 'true') steps[n].click();
    }
  }
  if (Math.abs(x - pointerX) + Math.abs(y - pointerY) > 0.002) queue();
}
function queue() {
  if (!frameId) frameId = requestAnimationFrame(watch);
}
screen.addEventListener(
  'pointermove',
  (e) => {
    const rect = screen.getBoundingClientRect();
    pointerX = (2 * (e.clientX - rect.x)) / rect.width - 1;
    pointerY = (2 * (e.clientY - rect.y)) / rect.height - 1;
    queue();
  },
  { passive: true },
);
screen.addEventListener('pointerleave', () => {
  pointerX = pointerY = 0;
  queue();
});
document.addEventListener('motionchange', queue);
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
queue();
