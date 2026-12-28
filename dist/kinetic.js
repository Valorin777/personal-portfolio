(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let explicit;
  try {
    explicit = localStorage.getItem('v-motion');
  } catch {}
  if (!explicit) root.toggleAttribute('data-still', systemMotion.matches);
  const reduced = () => root.hasAttribute('data-still');
  const gs = window.gsap;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const ramp = (x, a, b) => ease(clamp((x - a) / (b - a)));
  const motion = $('.motion'),
    clock = $('.time time');
  const moscow = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Moscow',
  });
  const tick = () => (clock.textContent = moscow.format(new Date()));
  tick();
  setInterval(tick, 1000);
  function refresh() {
    root.classList.toggle('motion-paused', reduced());
    motion.setAttribute('aria-pressed', String(reduced()));
    motion.setAttribute('aria-label', reduced() ? 'Включить анимацию' : 'Пауза анимации');
    motion.title = motion.getAttribute('aria-label');
    document.dispatchEvent(new Event('motionchange'));
  }
  motion.hidden = false;
  function setMood(off) {
    explicit = off ? 'off' : 'on';
    root.toggleAttribute('data-still', off);
    try {
      localStorage.setItem('v-motion', off ? 'off' : 'on');
    } catch {}
    refresh();
  }
  motion.onclick = () => setMood(!reduced());
  function systemChange() {
    if (explicit || systemMotion.matches === reduced()) return;
    root.toggleAttribute('data-still', systemMotion.matches);
    refresh();
    document.dispatchEvent(new Event('systemmotion'));
  }
  systemMotion.addEventListener('change', systemChange);
  addEventListener('pageshow', systemChange);
  const unit = $('.unit') || $('.flight'),
    theatre = $('.theatre'),
    stage = $('.stage'),
    opening = $('.opening');
  if (unit?.matches('.unit')) {
    import('./unit.js?v=13.0.0')
      .then(({ mount }) => {
        mount(unit);
        const hit = unit.querySelector('button');
        hit.removeAttribute('aria-hidden');
        hit.tabIndex = 0;
      })
      .catch(() => unit.classList.remove('rendered'));
  }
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
  const sections = all('.feature'),
    rail = $('.rail'),
    ticks = all('.ticks button');

  const films = all('.layers video');
  let chapter = -1,
    distance = 1,
    film = false;
  function updateVideo() {
    for (const video of films) {
      const el = video.closest('.feature');
      const visible =
        el && film
          ? chapter === sections.indexOf(el)
          : video.dataset.seen === 'true' && !video.closest('.screen .card:not(.now)');
      if (
        !visible ||
        (matchMedia('(max-aspect-ratio: 4/5)').matches && !video.closest('.cover,.screen')) ||
        reduced() ||
        document.hidden ||
        $('dialog[open]')
      )
        video.pause();
      else video.play().catch(() => {});
    }
  }
  document.addEventListener('dialchange', updateVideo);
  const observer = new IntersectionObserver((items) => {
    for (const item of items) {
      const el = item.target;
      el.classList.toggle('is-live', item.isIntersecting);
      if (el.tagName === 'VIDEO') el.dataset.seen = String(item.isIntersecting);
    }
    updateVideo();
  });
  all('.poster,.art,.layers video').forEach((el) => observer.observe(el));
  document.addEventListener('visibilitychange', updateVideo);
  function measure() {
    film = !!theatre && !reduced() && innerHeight >= 450;
    root.toggleAttribute('data-film', film);
    if (!theatre) return;
    distance = Math.max(1, (theatre.offsetHeight - stage.offsetHeight) / 4.35);
    chapter = -2;
    if (!film) {
      for (const el of [
        opening,
        unit,
        $('.launch'),
        ...all('.feature,.feature .layers,.credit,.open-case,.opening h1,.intro,.scroll,.reel-btn'),
      ]) {
        el.removeAttribute('style');
        el.inert = false;
      }
      unit.dataset.travel = 0;
      rail.hidden = true;
      unit.removeAttribute('data-sleep');
      unit.dispatchEvent(new Event('resume'));
      sections[0].querySelector('.motor').style.removeProperty('opacity');
    }
  }
  function jump(i, instant = false) {
    const pos = film ? i * distance : sections[i - 1].getBoundingClientRect().top + scrollY;
    scrollTo({ top: pos, behavior: reduced() || instant ? 'instant' : 'smooth' });
  }
  function reveal(i, p) {
    if (p >= 1) return 'none';
    if (i < 2) return 'circle(' + p * 74 + '% at 50% ' + (i === 0 ? 50 : 43) + '%)';
    if (i === 2) {
      const k = 70 * p;
      return (
        'polygon(0 ' + (69 - k) + '%,100% ' + (31 - k) + '%,100% ' + (31 + k) + '%,0 ' + (69 + k) + '%)'
      );
    }
    return 'inset(' + (1 - p) * 49 + '% ' + (1 - p) * 49 + '% round ' + (1 - p) * 27 + 'vw)';
  }
  const front = all('.intro,.scroll,.reel-btn,.launch');
  const frames = sections.map((el) => ({
    el,
    layer: el.querySelector('.layers'),
    copy: el.querySelector('.credit'),
    link: el.querySelector('.open-case'),
  }));
  function booking(el, t) {
    el.style.setProperty('--settle', ramp(t, 0.56, 0.81));
    el.style.setProperty('--pulse', ramp(t, 0.68, 0.84) * (1 - ramp(t, 0.84, 1)));
    el.style.setProperty('--booking', ramp(t, 0.81, 0.99));
  }
  function scrollFilm() {
    const p = Math.max(0, scrollY / distance);
    const active = p < 0.76 ? -1 : Math.min(3, Math.floor(p - 0.64));
    if (chapter !== active) {
      chapter = active;
      opening.inert = chapter !== -1;
      // Stop rendering the 3D canvas once the first project covers it.
      unit.toggleAttribute('data-sleep', chapter >= 0);
      if (chapter === -1) unit.dispatchEvent(new Event('resume'));
      sections.forEach((s, i) => (s.inert = i !== chapter));
      rail.hidden = chapter < 0;
      rail.querySelector('b').textContent = '0' + (chapter + 1);
      ticks.forEach((b, i) => b.setAttribute('aria-pressed', String(chapter === i)));
      updateVideo();
    }
    if (p <= 1.05) {
      unit.dataset.travel = Math.min(1, p).toFixed(4);
      opening.style.setProperty('--fly', ramp(p, 0, 0.54));
      opening.style.setProperty('--heat', ramp(p, 0.34, 0.57));
      front.forEach((el) => (el.style.opacity = 1 - ramp(p, 0, 0.36)));
    }
    opening.style.visibility = p >= 1 ? 'hidden' : 'visible';
    for (const [i, { el, layer, copy, link }] of frames.entries()) {
      const age = p - i;
      const t = ramp(age, i === 0 ? 0.52 : i === 1 ? 0.44 : 0.32, 1);
      const show = t > 0 && (i === 3 || age < 2);
      el.style.visibility = show ? 'visible' : 'hidden';
      if (!show) continue;
      el.dataset.age = age.toFixed(4);
      el.style.setProperty('--in', t);
      if (i === 1) el.style.setProperty('--cut', ramp(age, 1.18, 1.38));
      el.style.clipPath = reveal(i, t);
      layer.style.setProperty('--drift', Math.min(1, age - 1).toFixed(3));
      layer.style.setProperty('--zoom', 1 + (1 - t) * 0.39 + (i === 3 ? 0 : ramp(age, 1.22, 2) * 0.24));
      if (i === 3) booking(layer, age);
      const a = ramp(age, 0.75, 0.98) * (i < 3 ? 1 - ramp(age, 1.26, 1.54) : 1);
      copy.style.opacity = link.style.opacity = a;
      if (!i) el.querySelector('.motor').style.opacity = a;
      copy.style.transform = 'translateY(' + (1 - a) * 55 + '%)';
      link.style.transform = 'translateY(' + (1 - a) * 95 + '%)';
      ticks[i].style.setProperty('--fill', clamp((age - 0.64) / 0.72));
    }
  }
  const fan = $('.fan'),
    cover = $('.cover');
  const follow = all('.card,.sample,.cover,.project-link,.next');
  for (const el of follow) {
    const layers = el.querySelector('.layers');
    const steer = (x, y) => {
      if (!reduced() && gs)
        gs.to(layers, { '--x': x, '--y': y, duration: 0.65, ease: 'power3.out', overwrite: 'auto' });
    };
    el.onpointermove = (e) => {
      if (e.pointerType === 'mouse') {
        const r = el.getBoundingClientRect();
        steer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      }
    };
    el.onpointerleave = () => steer(0, 0);
  }
  function paint() {
    if (film) scrollFilm();
    if (!reduced() && fan) {
      const y = fan.getBoundingClientRect().top;
      fan.style.setProperty('--spread', ramp(1 - y / innerHeight, 0.0, 0.64));
    }
    if (!reduced() && cover) {
      const rect = cover.getBoundingClientRect();
      const k = clamp(-rect.top / rect.height);
      cover.querySelector('.layers').style.setProperty('--drift', k);
      cover.querySelector('.layers').style.setProperty('--zoom', 1 + k * 0.29);
    }
  }
  let frame;
  addEventListener(
    'scroll',
    () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          paint();
        });
    },
    { passive: true },
  );
  addEventListener('resize', () => {
    measure();
    paint();
    updateVideo();
  });
  document.addEventListener('motionchange', () => {
    measure();
    paint();
    updateVideo();
    if (reduced()) {
      gs?.globalTimeline.clear();
      document.getAnimations().forEach((a) => a.cancel());
      all(
        '.flight img,.mast-lift,.unit,.thumbnail,.sample,.case-title,h1,.topbar,.cover,.note p,.overview p,.specs h2,.story h2,.next strong',
      ).forEach((el) => {
        for (const key of ['transform', 'transform-origin', 'opacity', 'visibility'])
          el.style.removeProperty(key);
      });
      all('.layers').forEach((el) => el.removeAttribute('style'));
      fan?.style.removeProperty('--spread');
    }
  });
  if (theatre) {
    // A selected chapter is one keyboard stop. The marker buttons remain reachable.
    $('.scroll').onclick = (e) => {
      e.preventDefault();
      jump(1);
    };
    ticks.forEach((b, i) => (b.onclick = () => jump(i + 1)));
    document.addEventListener('keydown', (e) => {
      if (
        !film ||
        $('dialog[open]') ||
        chapter < 0 ||
        scrollY > distance * 4.38 ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (dir) {
        e.preventDefault();
        jump(1 + ((chapter + dir + 4) % 4));
      }
    });
    if (location.hash === '#selected') addEventListener('load', () => jump(1, true));
  }
  refresh();
  if (theatre) {
    new ResizeObserver(() => {
      measure();
      paint();
    }).observe(theatre);
    addEventListener('pageshow', () => {
      measure();
      paint();
    });
  }
  const reel = $('#reel');
  if (reel) {
    const play = $('.toggle'),
      slider = $('.player input'),
      out = $('.player output');
    const posters = all('.cinema .poster');
    let time = 0,
      stamp = 0,
      playing = false,
      task = 0;
    function seek(t) {
      time = t;
      slider.value = t;
      out.value = '00:' + String(Math.floor(time)).padStart(2, '0');
      slider.setAttribute('aria-valuetext', out.value + ' из 00:18');
      const which = Math.min(5, Math.floor(t / 3));
      posters.forEach((post, i) => {
        const local = t / 3 - i,
          vis = i === which || (i === which + 1 && local > -0.21);
        post.style.display = vis ? 'block' : 'none';
        if (!vis) return;
        post.style.clipPath = reveal(i % 4, ramp(local, -0.21, 0));
        const l = post.firstElementChild;
        if (i === 3) booking(l, 0.5 + local * 0.9);
        l.style.setProperty('--drift', (local - 0.48) * 1.48);
        l.style.setProperty('--zoom', 1.04 + Math.pow(local - 0.39, 2) * 0.98);
        l.style.setProperty('--x', Math.sin(local * 5));
        l.style.setProperty('--y', Math.cos(local * 4));
      });
    }
    function run(now) {
      if (!playing) return;
      const step = stamp ? (now - stamp) * 0.001 : 0;
      stamp = now;
      seek(Math.min(18, time + step));
      if (time >= 18) toggle(false);
      else task = requestAnimationFrame(run);
    }
    function toggle(on) {
      playing = on;
      stamp = 0;
      cancelAnimationFrame(task);
      reel.classList.toggle('stopped', !on);
      play.setAttribute('aria-label', on ? 'Пауза' : time >= 18 ? 'Повторить' : 'Воспроизвести');
      if (on) {
        if (time >= 18) seek(0);
        task = requestAnimationFrame(run);
      }
    }
    slider.oninput = () => {
      seek(Number(slider.value));
      stamp = 0;
    };
    play.onclick = () => toggle(!playing);
    reel.onkeydown = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        toggle(!playing);
      }
      if (e.target !== slider && ['ArrowLeft', 'ArrowRight'].includes(e.key))
        seek(clamp((time + (e.key === 'ArrowRight' ? 1 : -1)) / 18) * 18);
    };
    $('.close').onclick = () => reel.close();
    $('.reel-btn').hidden = false;
    $('.reel-btn').onclick = () => {
      reel.showModal();
      updateVideo();
      reel.querySelectorAll('img').forEach((el) => (el.loading = 'eager'));
      seek(0);
      toggle(true);
      document.dispatchEvent(new Event('reelstate'));
    };
    reel.onclose = () => {
      toggle(false);
      updateVideo();
      document.dispatchEvent(new Event('reelstate'));
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && reel.open) toggle(false);
    });
  }
  const archive = $('.archive');
  if (archive) {
    const works = $('.works'),
      cards = all('.card'),
      filters = all('[data-group]'),
      layouts = all('[data-layout]');
    let group = 'all',
      mode = 'grid';
    function select(update = false) {
      for (const b of filters) b.setAttribute('aria-pressed', String(b.dataset.group === group));
      for (const b of layouts) b.setAttribute('aria-pressed', String(b.dataset.layout === mode));
      works.classList.toggle('list', mode === 'list');
      archive.classList.toggle('screen', mode === 'dial');
      $('.console').hidden = mode !== 'dial';
      for (const c of cards) c.hidden = group !== 'all' && c.dataset.category !== group;
      const shown = cards.filter((c) => !c.hidden);
      $('.archive h1 sup').textContent = shown.length;
      archive.dispatchEvent(new Event('selection'));
      if (update) {
        const u = new URL(location.href);
        if (group === 'all') u.searchParams.delete('category');
        else u.searchParams.set('category', group);
        if (mode === 'dial') u.searchParams.delete('view');
        else u.searchParams.set('view', mode);
        if (mode !== 'dial') u.searchParams.delete('project');
        u.hash = '';
        history.replaceState(null, '', u.href);
        if (!reduced() && mode !== 'dial')
          shown.forEach((c, i) =>
            c.animate(
              [
                { transform: 'translateY(35px) rotateX(-15deg)', opacity: 0.16 },
                { transform: 'none', opacity: 1 },
              ],
              {
                duration: 570,
                delay: Math.min(i * 45, 270),
                easing: 'cubic-bezier(.16,1,.3,1)',
                fill: 'backwards',
              },
            ),
          );
      }
    }
    const q = new URLSearchParams(location.search);
    if (!q.has('category') && location.hash) q.set('category', location.hash.slice(1));
    if (filters.some((b) => b.dataset.group === q.get('category'))) group = q.get('category');
    if (['list', 'grid', 'dial'].includes(q.get('view'))) mode = q.get('view');
    else if (!reduced() && !location.hash.startsWith('#work-')) mode = 'dial';
    document.addEventListener('systemmotion', () => {
      if (!new URL(location.href).searchParams.has('view') && !location.hash.startsWith('#work-')) {
        mode = reduced() ? 'grid' : 'dial';
        select();
      }
    });
    $('.filters').hidden = false;
    filters.forEach(
      (btn) =>
        (btn.onclick = () => {
          group = btn.dataset.group;
          select(true);
        }),
    );
    layouts.forEach(
      (btn) =>
        (btn.onclick = () => {
          mode = btn.dataset.layout;
          select(true);
        }),
    );
    select();
  }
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
      if (!reduced() && animate)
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
  // Inter-document navigation is native. The entrance never delays a link.
  if (!reduced() && gs && scrollY < 8 && !location.hash) {
    const rise = (el, vars) =>
      gs.from(el, { ease: 'power4.out', duration: 1, clearProps: 'transform,opacity,visibility', ...vars });
    if (theatre) {
      rise('.mast-lift', { yPercent: 67, scaleY: 0.48, opacity: 0, stagger: 0.042, duration: 0.91 });
      gs.from('.flight img', {
        duration: 2.1,
        rotate: -21,
        scale: 0.54,
        yPercent: 12,
        ease: 'power4.out',
        clearProps: 'transform',
      });
    } else {
      const title = $('h1');
      rise(title, { y: 45, opacity: 0 });
      if (unit) rise(unit, { rotation: 32, scale: 0.6, opacity: 0 });
    }
    const enter = new IntersectionObserver(
      (items) => {
        for (const item of items)
          if (item.isIntersecting && !item.target.closest('.screen')) {
            enter.unobserve(item.target);
            if (!reduced()) rise(item.target, { yPercent: 11, rotation: 1.5, scale: 0.94, duration: 0.94 });
          }
      },
      { threshold: 0.08 },
    );
    all('.sample,.archive:not(.screen) .card .thumbnail,.note p').forEach((el) => enter.observe(el));
  }
})();
