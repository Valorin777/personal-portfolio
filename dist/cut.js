const root = document.querySelector('#cut');
if (root) setup(root);

function setup(section) {
  const find = (selector) => section.querySelector(selector);
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const gt = find('.cut-gt'),
    wind = find('.cut-wind'),
    car = find('.cut-car'),
    movie = find('.cut-movie'),
    slider = find('.cut-track input');
  const leaves = find('.cut-leaves'),
    ctx = leaves.getContext('2d'),
    gust = find('.cut-gust');
  let render,
    frame = 1,
    pending = 0,
    auto = true,
    inWind = false,
    inCar = false,
    animated = false,
    lastScroll = scrollY,
    lastTime = 0;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const short = matchMedia('(max-height:539px)');
  const wake = () => {
    if (!pending && !document.hidden) pending = requestAnimationFrame(draw);
  };
  const progress = (el) =>
    clamp(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - el.firstElementChild.offsetHeight));
  const seek = () => {
    if (!movie.seeking && movie.readyState > 0 && Math.abs(movie.currentTime - (frame - 1) / 30) > 0.016)
      movie.currentTime = (frame - 1) / 30;
  };
  const fallback = () => {
    section.classList.remove('cut-3d');
    render = seek;
    movie.controls = false;
    movie.addEventListener('loadedmetadata', seek);
    movie.addEventListener('seeked', seek);
    movie.preload = 'auto';
    movie.load();
    wake();
  };
  const load = async () => {
    try {
      if (!car.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' }))
        return fallback();
      const { showroom } = await import('./rs.js?v=13');
      const model = await showroom(car);
      render = () => {
        const f = (frame - 1) / 209,
          t = f * 7,
          stretch = smooth((t - 1.42) / 0.88) * (1 - smooth((t - 3.15) / 1.21));
        model.paint({
          w: car.clientWidth,
          h: car.clientHeight,
          angle: 52 + 360 * f - 24 * Math.sin(f * 2 * Math.PI),
          px: Math.cos(f * Math.PI * 2),
          py: 0,
          stretch,
          dt: 1 / 30,
          time: performance.now() / 1000,
          energy: 0,
          axle: 0,
          anchor: 0.53,
          exit: 0,
        });
        section.classList.add('cut-3d');
      };
      car.addEventListener('webglcontextlost', fallback, { once: true });
      wake();
    } catch {
      fallback();
    }
  };
  const set = (n) => {
    frame = Math.max(1, Math.min(210, n));
    slider.value = frame;
    find('.cut-time span').textContent = String(frame).padStart(3, '0');
    gt.style.setProperty('--cut-pan', ((frame - 1) / 209 - 0.5) * 8 + '%');
  };
  // The project gallery also listens for arrow keys on document.
  slider.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') event.stopPropagation();
  });
  slider.addEventListener('input', () => {
    auto = false;
    set(+slider.value);
    wake();
  });
  for (const button of section.querySelectorAll('[data-cut-step]'))
    button.addEventListener('click', () => {
      auto = false;
      set(frame + Number(button.dataset.cutStep));
      wake();
    });
  find('.cut-track').hidden = false;
  find('.cut-time').hidden = false;
  find('.cut-foot p').hidden = false;

  const reeds = Array.from({ length: 94 }, () => ({
    x: Math.random(),
    length: 0.08 + Math.random() * 0.23,
    phase: Math.random() * 6.28,
    curve: Math.random() - 0.5,
  }));
  // Each petal travels on a slightly different arc. Large foreground petals move faster.
  const petals = Array.from({ length: 105 }, () => ({
    x: Math.random(),
    y: Math.random(),
    a: Math.random() * 6.28,
    z: 0.12 + Math.random() ** 3,
    v: 0.4 + Math.random(),
    c: ['#ff532a', '#f7ccb5', '#a92313', '#ff7842'][Math.floor(Math.random() * 4)],
  }));
  let speed = 1,
    target = 1,
    burst = 0,
    lift = 0,
    clock = 0;
  const squall = () => {
    burst = 5;
    wake();
  };
  gust.addEventListener('click', squall);
  wind.addEventListener('pointermove', (e) => {
    target = 1 + 3 * (e.clientX / innerWidth - 0.5);
    lift = clamp(e.clientY / innerHeight) - 0.5;
  });
  wind.addEventListener('pointerleave', () => {
    target = 1;
    lift = 0;
  });
  wind.addEventListener('click', (e) => {
    if (!e.target.closest('button,a')) squall();
  });
  function field(dt) {
    const zoom = 1 + smooth(short.matches ? 0 : progress(wind)) * 0.46;
    const screen = wind.firstElementChild;
    const w = leaves.clientWidth,
      h = leaves.clientHeight,
      ratio = Math.min(devicePixelRatio, 1.5);
    if (leaves.width !== Math.round(w * ratio) || leaves.height !== Math.round(h * ratio)) {
      leaves.width = Math.round(w * ratio);
      leaves.height = Math.round(h * ratio);
    }
    speed += (target + burst - speed) * Math.min(1, dt * 6);
    burst *= Math.exp(-dt * 1.6);
    clock += dt;
    screen.style.setProperty('--cut-zoom', zoom);
    screen.style.setProperty('--cut-breeze', (speed - 1) * 3 + Math.sin(clock * 1.2) * 2 + 'px');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Near grass leans into the same gust that drives the falling leaves.
    const sway = Math.tanh(speed * 0.42);
    for (const blade of reeds) {
      const x = blade.x * w,
        h1 = blade.length * Math.min(h, w * 1.35);
      const bend = h1 * (blade.curve + 0.8 * sway + 0.13 * Math.sin(clock * 1.9 + blade.phase));
      const y = h - h1 + Math.abs(bend) * 0.31;
      ctx.fillStyle = '#08090c';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(x - 3, h);
      ctx.quadraticCurveTo(x, y + h1 * 0.4, x + bend, y);
      ctx.quadraticCurveTo(x + 2, y + h1 * 0.44, x + 3, h);
      ctx.fill();
    }
    for (const p of petals) {
      const velocity = (0.17 + p.z) * p.v;
      p.x = (p.x + dt * 0.19 * speed * velocity + 1) % 1;
      p.y =
        (p.y + dt * velocity * (0.06 + lift * 0.28 + Math.sin(clock * 1.9 + p.a) * 0.11 - burst * 0.09) + 1) %
        1;
      p.a += dt * (p.v + speed * 0.26);
      const size = p.z * (6 + Math.min(w, 1400) * 0.009);
      ctx.save();
      ctx.translate(p.x * (w + 48) - 24, p.y * (h + 48) - 24);
      ctx.rotate(0.8 * Math.sin(p.a) + speed * 0.04);
      ctx.scale(size, size * Math.sin(p.a * 2));
      ctx.fillStyle = p.c;
      ctx.globalAlpha = Math.min(1, 0.34 + p.z);
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(-0.13, -0.65, 1, 0);
      ctx.quadraticCurveTo(0.12, 0.48, -1, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  function draw(now) {
    pending = 0;
    if (inCar) {
      if (auto && animated && !short.matches) {
        const next = Math.round(progress(gt) * 209) + 1;
        if (next !== frame) set(next);
      }
      if (render) render();
    }
    if (inWind && animated && ctx) {
      field(Math.min(0.06, (now - lastTime) / 1000));
      wake();
    }
    lastTime = now;
  }
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.target === wind) inWind = e.isIntersecting;
        else inCar = e.isIntersecting;
      }
      if (inCar && !render) {
        render = () => {};
        load();
      }
      wake();
    },
    { rootMargin: '160px' },
  );
  const update = () => {
    animated =
      !document.documentElement.hasAttribute('data-still') &&
      (!media.matches || document.documentElement.classList.contains('enhanced'));
    section.classList.toggle('cut-motion', animated);
    gust.hidden = !animated || !ctx;
    leaves.hidden = !animated;
    if (!animated) {
      wind.firstElementChild.style.removeProperty('--cut-zoom');
      wind.firstElementChild.style.removeProperty('--cut-breeze');
    }
    wake();
  };
  document.addEventListener('motionchange', update);
  media.addEventListener('change', update);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', wake);
  window.addEventListener(
    'scroll',
    () => {
      if (scrollY !== lastScroll) auto = true;
      lastScroll = scrollY;
      if (inCar || inWind) wake();
    },
    { passive: true },
  );
  update();
  watcher.observe(gt);
  watcher.observe(wind);
  booking(section, find);
}

function booking(section, find) {
  const names = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const form = find('.cut-select'),
    done = find('.cut-done'),
    digits = find('.cut-digits'),
    when = find('.cut-when');
  form.hidden = false;
  for (const selector of ['.cut-days', '.cut-slots']) {
    const buttons = [...section.querySelectorAll(selector + ' button')];
    buttons.forEach((button, index) =>
      button.addEventListener('click', () => {
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
        if (selector === '.cut-days')
          when.textContent = names[index] + ', ' + button.querySelector('b').textContent + ' октября';
        else {
          if (digits.textContent === button.textContent) return;
          digits.textContent = button.textContent;
          if (section.classList.contains('cut-motion')) {
            digits.animate(
              [
                { transform: 'translateY(.16em)', opacity: 0.12, clipPath: 'inset(0 0 25% 0)' },
                { transform: 'translateY(0)', opacity: 1, clipPath: 'inset(0)' },
              ],
              { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' },
            );
          }
          const [hour, minute] = button.textContent.split(':').map(Number);
          find('.cut-hand').style.transform = 'rotate(' + ((hour - 12) * 30 + minute * 0.5) + 'deg)';
          find('.cut-minute').style.transform = 'rotate(' + minute * 6 + 'deg)';
        }
      }),
    );
  }
  find('.cut-confirm').addEventListener('click', () => {
    form.style.visibility = 'hidden';
    done.hidden = false;
    const status = done.querySelector('p');
    status.textContent = 'Вы выбрали ' + when.textContent.split(', ')[1] + ' в ' + digits.textContent + '.';
    status.focus({ preventScroll: true });
    if (section.classList.contains('cut-motion')) {
      done.animate(
        [
          { transform: 'translateY(16px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 480, easing: 'ease-out' },
      );
    }
  });
  find('.cut-reset').addEventListener('click', () => {
    done.hidden = true;
    form.style.visibility = '';
    find('.cut-days [aria-pressed=true]').focus({ preventScroll: true });
  });
}
