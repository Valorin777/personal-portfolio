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
function launch(scene) {
  const astronaut = $('.flight'),
    boot = $('.launch'),
    sky = $('.terminator'),
    cord = all('.tether path'),
    canvas = $('.dust');
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    charge = 0,
    adv = 0,
    holding = false,
    active = false,
    draw,
    attempt = false;
  let size = 0,
    w = 0,
    h = 0,
    cy = 0;
  function measure() {
    w = scene.offsetWidth;
    h = scene.offsetHeight;
    cy = astronaut.offsetTop;
    size = astronaut.offsetWidth;
  }
  new ResizeObserver(measure).observe(scene);
  measure();
  function stop() {
    holding = false;
  }
  function start() {
    if (!still() && !active) holding = true;
  }
  scene.addEventListener('pointermove', (e) => {
    tx = (e.clientX / w) * 2 - 1;
    ty = (e.clientY / h) * 2 - 1;
  });
  scene.onpointerleave = () => {
    tx = ty = 0;
    stop();
  };
  scene.onpointerdown = (e) => {
    if (e.button === 0 && !e.target.closest('a,.reel-btn')) {
      scene.setPointerCapture(e.pointerId);
      start();
    }
  };
  // Capture on the launch button itself to preserve keyboard and tap activation.
  boot.onpointerdown = (e) => {
    e.stopPropagation();
    boot.setPointerCapture(e.pointerId);
    start();
  };
  boot.onclick = () => {
    if (!active) $('.scroll').click();
  };
  boot.hidden = false;
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
  window.addEventListener('blur', stop);
  function reset() {
    if (still()) {
      stop();
      charge = adv = 0;
      astronaut.style.transform = sky.style.transform = '';
      scene.style.removeProperty('--boost');
    }
  }
  document.addEventListener('motionchange', reset);
  animateWhile(
    scene,
    (t, dt) => {
      if (!attempt) {
        attempt = true;
        import('./debris.js?v=13')
          .then(({ debris }) => {
            draw = debris(canvas);
          })
          .catch(() => {});
      }
      const k = +astronaut.dataset.travel || 0,
        fly = ramp(k, 0, 0.57);
      if (k > 0.07) stop();
      x = approach(x, tx, 1 - Math.exp(-4.3 * dt));
      y = approach(y, ty, 1 - Math.exp(-4.3 * dt));
      charge = clamp(charge + (holding ? dt * 1.03 : -dt * 1.84));
      if (charge === 1 && holding) {
        active = true;
        stop();
        $('.scroll').click();
        setTimeout(() => {
          active = false;
        }, 800);
      }
      const boost = smooth(charge),
        speed = Math.max(boost, Math.sin(fly * 2.4));
      adv += dt * (0.008 + boost * 0.76);
      scene.style.setProperty('--boost', boost);
      const bob = Math.cos(t * 0.98),
        tilt = ((3.6 * x + 2.25 * Math.sin(t * 0.59) - fly * 18) * Math.PI) / 180;
      const shiftX = size * (0.061 * x + 0.025 * Math.sin(t * 0.73)),
        shiftY = size * (0.045 * y + 0.026 * bob);
      const ox = w / 2 - size * 0.1,
        oy = cy - size * 0.382;
      const dx = (w / 2 - ox) * fly + shiftX * (1 - fly),
        dy = (h / 2 - oy) * fly + shiftY * (1 - fly);
      const scale = (1 + boost * 0.24) * Math.pow(10, fly ** 1.54);
      astronaut.style.transform =
        'translate3d(' + dx + 'px,' + dy + 'px,0) rotate(' + tilt + 'rad) scale(' + scale + ')';
      sky.style.transform =
        'translate(' + -x * 0.86 + '%,' + -y * 0.86 + '%) scale(' + (1 + 0.4 * fly + 0.085 * boost) + ')';
      const cx = ox + dx + scale * size * (-0.23 * Math.cos(tilt) - 0.286 * Math.sin(tilt));
      const cyEnd = oy + dy + scale * size * (0.286 * Math.cos(tilt) - 0.23 * Math.sin(tilt));
      const curve =
        'M-14 ' +
        h * (0.52 + 0.08 * Math.sin(t * 0.77)) +
        ' C ' +
        [
          w * 0.15,
          h * (0.58 + y * 0.13),
          w * 0.06,
          h * (0.94 + 0.08 * bob),
          w * 0.215,
          h * (0.79 + 0.045 * bob),
        ].join(' ') +
        ' S ' +
        [cx - size * 0.27, cyEnd + size * 0.08, cx, cyEnd].join(' ');
      for (const path of cord) path.setAttribute('d', curve);
      draw?.(w, h, t, -x, y, speed, adv + fly * 0.82, ((ox + dx) * 2) / w - 1, 1 - ((oy + dy) * 2) / h);
    },
    () => Number(astronaut.dataset.travel || 0) < 0.85 && scene.style.visibility !== 'hidden',
  );
}
if ($('.opening')) launch($('.opening'));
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
function projectDial(section) {
  const index = all('.card'),
    teeth = all('.spindle button'),
    table = $('.turntable'),
    works = $('.works');
  const enabled = () => section.classList.contains('screen');
  let list = [],
    ring = [],
    target = 0,
    pos = 0,
    vel = 0,
    current = null,
    raf = 0,
    then = 0,
    drag = null,
    denyClick = false,
    wheel = 0,
    wheelStamp = -1000;
  const label = $('.focus-link'),
    link = $('.console .open-case');
  function position() {
    const total = list.length,
      pitch = ring[0]?.offsetWidth * 1.17 || 74,
      r = innerWidth * (innerWidth < 740 ? 1 : 0.875);
    ring.forEach((b, i) => {
      const d = wrap(i - pos + total / 2, total) - total / 2;
      const a = (d * pitch) / r;
      const x = r * Math.sin(a),
        y = r * (1 - Math.cos(a)),
        scale = 1 + 0.088 * Math.exp(-d * d * 0.95);
      const alpha = total > 5 ? clamp(total / 2 - Math.abs(d)) : 1;
      b.style.transform =
        'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + a + 'rad) scale(' + scale + ')';
      b.style.opacity = (0.54 + 0.46 * Math.exp(-d * d * 0.175)) * alpha;
    });
  }
  function run(stamp) {
    raf = 0;
    const dt = then ? clamp((stamp - then) / 1000, 0.003, 0.035) : 0.016;
    then = stamp;
    // Damped angular spring. The dial follows the hand directly during a scrub.
    if (!drag) {
      vel += (target - pos) * dt * 210;
      vel *= Math.exp(-dt * 20);
      pos += vel * dt;
    }
    if (still() || (!drag && Math.abs(pos - target) < 0.002 && Math.abs(vel) < 0.03)) {
      pos = target;
      vel = 0;
      then = 0;
    } else if (!drag) raf = requestAnimationFrame(run);
    position();
  }
  function animate() {
    if (!raf) raf = requestAnimationFrame(run);
  }
  function updateURL() {
    const url = new URL(location.href);
    if (current === list[0]) url.searchParams.delete('project');
    else url.searchParams.set('project', current.dataset.card);
    if (url.href !== location.href) history.replaceState(history.state, '', url.href);
  }
  function select(n, transition = true, sync = true) {
    const old = current,
      dir = n >= target ? 1 : -1;
    target = n;
    const selected = wrap(n, list.length);
    current = list[selected];
    ring.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === selected));
      b.tabIndex = i === selected ? 0 : -1;
    });
    if (!drag) animate();
    if (old === current && transition) return;
    for (const c of index) {
      c.getAnimations().forEach((a) => a.cancel());
      c.classList.remove('leaving');
      c.classList.toggle('now', current === c);
      c.inert = c !== current;
      if (c === current) all('img', c).forEach((i) => (i.loading = 'eager'));
    }
    label.href = link.href = current.href;
    label.textContent = $('h2', current).textContent;
    $('.kind').textContent = current.querySelector(':scope > span').textContent;
    $('.counter').textContent =
      String(selected + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
    if (sync) updateURL();
    document.dispatchEvent(new Event('dialchange'));
    if (!old || still() || !transition || old === current) return;
    const fast = drag || Math.abs(vel) > 8;
    const options = { duration: fast ? 420 : 910, easing: 'cubic-bezier(.16,.88,.16,1)' };
    old.classList.add('leaving');
    const out = old.animate(
      [
        { transform: 'scale(1)' },
        {
          transform: 'translateX(' + dir * -24 + '%) scale(.75) rotate(' + dir * -8 + 'deg)',
          filter: 'brightness(.31)',
        },
      ],
      options,
    );
    out.onfinish = () => old.classList.remove('leaving');
    const left =
      dir > 0 ? 'polygon(125% 0,130% 0,130% 100%,94% 100%)' : 'polygon(-30% 0,6% 0,-25% 100%,-30% 100%)';
    current.animate(
      [
        { clipPath: left, transform: 'scale(1.38) rotate(' + dir * 5 + 'deg)' },
        { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', transform: 'none' },
      ],
      options,
    );
    label.animate(
      [
        { transform: 'translateY(45%) rotate(2deg)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      options,
    );
  }
  function rebuild() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    drag = null;
    vel = 0;
    for (const c of index) {
      c.inert = false;
      c.classList.remove('now', 'leaving');
      c.getAnimations().forEach((a) => a.cancel());
      if (enabled()) {
        $('.thumbnail', c)
          .getAnimations()
          .forEach((a) => a.cancel());
        window.gsap?.killTweensOf($('.thumbnail', c));
        $('.thumbnail', c).removeAttribute('style');
      }
    }
    if (!enabled()) {
      current = null;
      document.dispatchEvent(new Event('dialchange'));
      return;
    }
    list = index.filter((c) => !c.hidden);
    ring = teeth.filter((b, i) => {
      b.hidden = index[i].hidden;
      return !b.hidden;
    });
    ring.forEach((b, i) => ($('span', b).textContent = String(i + 1).padStart(2, '0')));
    const slug = new URL(location.href).searchParams.get('project');
    target = pos = Math.max(
      0,
      list.findIndex((c) => c.dataset.card === slug),
    );
    select(target, false);
    position();
  }
  section.addEventListener('selection', rebuild);
  rebuild();
  addEventListener('resize', () => {
    if (enabled()) position();
  });
  addEventListener('pageshow', () => {
    if (enabled()) position();
  });
  for (const b of teeth)
    b.onclick = () => {
      const i = ring.indexOf(b);
      if (i !== -1)
        select(
          target +
            wrap(i - target + Math.floor(list.length / 2), list.length) -
            Math.floor(list.length / 2),
        );
    };
  for (const b of all('[data-turn]')) b.onclick = () => select(target + Number(b.dataset.turn));
  document.addEventListener('keydown', (e) => {
    if (!enabled() || e.altKey || e.ctrlKey || e.metaKey || scrollY > innerHeight * 0.45) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -target, End: list.length - 1 - target }[e.key];
    if (step == null) return;
    e.preventDefault();
    select(target + step);
    if (table.contains(e.target)) ring[wrap(target, list.length)].focus({ preventScroll: true });
  });
  for (const surface of [table, works]) {
    surface.addEventListener('pointerdown', (e) => {
      if (!enabled() || e.button !== 0 || !e.isPrimary) return;
      denyClick = false;
      drag = {
        x: e.clientX,
        y: e.clientY,
        start: pos,
        px: e.clientX,
        stamp: e.timeStamp,
        speed: 0,
        table: surface === table,
      };
      vel = 0;
    });
    surface.addEventListener('dragstart', (e) => {
      if (enabled()) e.preventDefault();
    });
    surface.addEventListener('pointermove', (e) => {
      if (!drag || !e.isPrimary) return;
      const delta = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!denyClick && (Math.abs(delta) < 7 || Math.abs(delta) < Math.abs(dy))) return;
      if (!denyClick) surface.setPointerCapture(e.pointerId);
      denyClick = true;
      const step = drag.table ? ring[0].offsetWidth * 1.17 : Math.min(innerWidth * 0.51, 480);
      const shift = -delta / step;
      drag.speed = approach(
        drag.speed,
        ((-(e.clientX - drag.px) / step) * 1000) / Math.max(7, e.timeStamp - drag.stamp),
        0.56,
      );
      drag.px = e.clientX;
      drag.stamp = e.timeStamp;
      pos = drag.start + shift;
      if (Math.round(pos) !== target) select(Math.round(pos), true, false);
      position();
    });
    surface.addEventListener(
      'click',
      (e) => {
        if (denyClick && e.detail) {
          denyClick = false;
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
    surface.addEventListener(
      'wheel',
      (e) => {
        if (!enabled() || e.ctrlKey || !e.cancelable || scrollY > 8) return;
        const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);

        const units = horizontal ? e.deltaX : e.deltaY;
        if (!units) return;
        const next = list.indexOf(current) + Math.sign(units);
        // Let vertical scrolling reach the footer after the final project.
        if (surface === works && !horizontal && (next < 0 || next >= list.length)) return;
        e.preventDefault();
        if (e.timeStamp - wheelStamp > 360 || Math.sign(wheel) !== Math.sign(units)) wheel = 0;
        wheel += units * (e.deltaMode === 1 ? 22 : 1);
        if (Math.abs(wheel) > 52 && e.timeStamp - wheelStamp > (surface === table ? 135 : 390)) {
          select(target + Math.sign(wheel));
          wheel = 0;
          wheelStamp = e.timeStamp;
        }
      },
      { passive: false },
    );
  }
  function release(e) {
    if (!drag) return;
    const was = drag;
    drag = null;
    if (denyClick) {
      const speed = e.timeStamp - was.stamp < 90 ? clamp(was.speed, -13, 13) : 0;
      vel = speed;
      const step = Math.round(pos + speed * (was.table ? 0.147 : 0.065));
      select(step);
      updateURL();
      setTimeout(() => {
        if (!drag) denyClick = false;
      }, 180);
    } else animate();
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
}
if ($('.archive')) projectDial($('.archive'));
// Named page transitions preserve the selected shot across real HTML documents.
function matchShot(destination) {
  if (still() || !destination) return;
  const url = new URL(destination);
  if (url.origin !== location.origin) return;
  let shot = $('.cover');
  if (url.pathname.includes('/projects/')) {
    const origin = all('a[href]').find((a) => {
      if (a.pathname !== url.pathname || !a.querySelector('.poster') || a.closest('[inert]')) return false;
      const r = a.getBoundingClientRect();
      return r.height > 0 && r.top < innerHeight && r.bottom > 0;
    });
    if (origin) shot = $('.poster', origin);
  }
  if (!shot) return;
  const r = shot.getBoundingClientRect();
  if (r.top < innerHeight && r.bottom > 0 && r.height > 0) {
    shot.style.viewTransitionName = 'frame';
    return shot;
  }
}
for (const type of ['pageswap', 'pagereveal'])
  addEventListener(type, (e) => {
    if (!e.viewTransition) return;
    const dest =
      type === 'pageswap'
        ? e.activation?.entry?.url
        : window.navigation?.activation?.from?.url || document.referrer;
    const shot = matchShot(dest);
    if (shot) e.viewTransition.finished.finally(() => shot.style.removeProperty('view-transition-name'));
  });
const footer = $('footer');
footer.addEventListener('pointermove', (e) => {
  if (!still()) footer.style.setProperty('--light', (e.clientX / innerWidth) * 100 + '%');
});
const bio = $('.profile .unit');
if (bio) {
  const follow = () => {
    bio.dataset.travel = String(still() ? 0 : clamp((scrollY / innerHeight) * 0.93));
  };
  addEventListener('scroll', follow, { passive: true });
  follow();
}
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
    if (
      e.type === 'pointerdown' ||
      (power > 24 && Math.abs(width / 2 - x) < width * 0.26 && split < 0.25)
    ) {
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
