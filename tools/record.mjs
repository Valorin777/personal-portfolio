import { webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { existsSync } from 'node:fs';
const output = process.argv[2];
const plate = process.argv[3] === '--plate';
if (!output || existsSync(output)) throw Error('Provide a new MP4 path.');
const b = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
const width = 1280,
  height = 800,
  fps = 24;
const base = process.env.SITE || 'http://127.0.0.1:4183/';
const encoder = spawn(
  ffmpeg.path,
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-i',
    'pipe:0',
    '-an',
    '-vcodec',
    'libx264',
    '-preset',
    'veryfast',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    plate ? '21' : '16',
    '-movflags',
    '+faststart',
    output,
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
);
const finish = once(encoder, 'exit');
const smooth = (v) => ((v = Math.max(0, Math.min(v, 1))), v * v * (3 - 2 * v));
const ramp = (t, a, b) => smooth((t - a) / (b - a));
const frameTime = (i) => Math.round((i * 1000) / fps);

// Only advance the virtual clock until a real frame exists. Network and GPU
// warmup have no place on the recorded timeline.
async function prime(page, ready, lead) {
  const end = Date.now() + 45000;
  while (Date.now() < end) {
    if (await page.evaluate(ready)) {
      if (lead) {
        const elapsed = await page.evaluate(
          () => performance.now() - (window.firstRender ?? performance.now()),
        );
        const remaining = lead - Math.round(elapsed);
        if (remaining < 0) throw Error('Missed the first rendered frame');
        if (remaining) await page.clock.runFor(remaining);
      }
      return;
    }
    await page.clock.runFor(16);
  }
  throw Error('Timed out waiting for a rendered scene on ' + page.url());
}

function setupCapture() {
  let seed = 164028;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // CSS transitions and WAAPI use the browser's compositor clock, which keeps
  // moving while the encoder waits. Hold them at explicit camera timestamps.
  const starts = new WeakMap();
  function track(a) {
    if (a.timeline !== document.timeline || typeof a.currentTime !== 'number') return a;
    if (!starts.has(a)) {
      starts.set(a, performance.now());
      a.pause();
    }
    a.currentTime = performance.now() - starts.get(a);
    return a;
  }
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    return track(animate.apply(this, args));
  };
  window.syncAnimations = () => {
    for (const a of document.getAnimations()) track(a);
  };

  // Drive detached gallery video textures from the same clock, without
  // starting native playback while screenshots are being compressed.
  const clips = new Map(),
    play = HTMLMediaElement.prototype.play,
    pause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.play = function (...args) {
    if (this.isConnected) return play.apply(this, args);
    clips.set(this, performance.now());
    if (!this.readyState) this.load();
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function (...args) {
    clips.delete(this);
    return pause.apply(this, args);
  };
  window.syncVideos = async () => {
    const seek = async (v, t) => {
      if (!Number.isFinite(t) || !Number.isFinite(v.duration) || v.error) return;
      if (Math.abs(v.currentTime - t) > 0.001) v.currentTime = t;
      if (v.seeking) await new Promise((resolve) => v.addEventListener('seeked', resolve, { once: true }));
    };
    for (const [v, start] of clips) await seek(v, ((performance.now() - start) / 1000) % v.duration);
    const movie = document.querySelector('#cut:not(.cut-3d) .cut-movie');
    if (movie && !movie.controls && movie.getBoundingClientRect().bottom > 0) {
      await seek(movie, (Number(document.querySelector('.cut-track input').value) - 1) / 30);
    }
  };
}

async function capture(path, frames, action) {
  const page = await b.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  page.on('pageerror', (err) => console.error(err.message));
  const epoch = Date.now();
  await page.clock.install({ time: epoch });
  await page.clock.pauseAt(epoch + 2000);
  await page.addInitScript(setupCapture);
  await page.goto(base + path);
  if (plate)
    await page.addStyleTag({
      content: '.mast, .launch, .skip-shot, .identity, .folio-count, .show { display: none !important }',
    });
  await page.evaluate(async () => {
    const stage = document.querySelector('.stage');
    if (stage) {
      // The first render can land partway through a 16 ms clock step.
      const first = new MutationObserver(mark);
      function mark() {
        if (stage.matches('.rendered')) {
          window.firstRender = performance.now();
          first.disconnect();
        }
      }
      first.observe(stage, { attributes: true, attributeFilter: ['class'] });
      mark();
    }
    window.syncAnimations();
    await Promise.all([
      document.fonts.ready,
      ...[...document.images].map((img) => {
        img.loading = 'eager';
        return img.decode().catch(() => {});
      }),
    ]);
  });
  await page.waitForLoadState('networkidle');
  if (path.startsWith('projects/')) {
    await prime(page, () => !!document.querySelector('.motor-live'), 410);
  } else {
    await prime(
      page,
      () => {
        const stage = document.querySelector('.stage.rendered');
        return (
          !!stage &&
          stage.getBoundingClientRect().height > 0 &&
          getComputedStyle(stage).visibility === 'visible'
        );
      },
      path ? 410 : 60,
    );
  }
  for (let i = 0; i < frames; i++) {
    await action(page, i / fps, i);
    // Frame zero is already at its intended timestamp.
    if (i) await page.clock.runFor(frameTime(i) - frameTime(i - 1));
    await page.evaluate(async () => {
      window.syncAnimations();
      await window.syncVideos();
    });
    if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 94 })))
      await once(encoder.stdin, 'drain');
    if (i % fps === 0) console.log(path || 'home', i / fps, new Date().toISOString());
  }
  await page.close();
}

async function home(page, t, i) {
  // Leave the opening flight and its built-in fire cue entirely untouched.
  if (i === 125) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.down();
  }
  if (i >= 126 && i < 190) {
    const arc = ramp(t, 5.37, 6.99) - 0.85 * ramp(t, 7.09, 7.91);
    await page.mouse.move(width / 2 + 155 * arc, height / 2 - 43 * Math.sin(arc * Math.PI * 0.77));
  }
  if (i === 190) {
    await page.mouse.up();
    await page.mouse.move(width / 2, height / 2);
  }
  if (t < 8.35) return;
  if (t < 16.5) {
    const q =
      1.23 * ramp(t, 8.35, 10.05) + 1.77 * ramp(t, 10.24, 12.61) + ramp(t, 13.45, 14.4) + ramp(t, 15, 15.95);
    await page.evaluate((q) => {
      scrollTo({ top: q * document.querySelector('.stage').clientHeight * 0.87, behavior: 'instant' });
      dispatchEvent(new Event('scroll'));
    }, q);
    return;
  }

  // Hard cut to the first pinned project. Warm the lazy showroom at frame
  // 001 before starting its scrub, including the site's own movie fallback.
  if (i === 396) {
    await page.evaluate(() => {
      const top = document.querySelector('#cut .cut-gt').getBoundingClientRect().top + scrollY;
      scrollTo({ top, behavior: 'instant' });
      dispatchEvent(new Event('scroll'));
    });
    await prime(
      page,
      () => {
        const film = document.querySelector('.cut-movie');
        return !!document.querySelector('#cut.cut-3d') || (!film.controls && film.readyState >= 2);
      },
      0,
    );
  }
  const car = Math.min(1, (t - 16.5) / 3.75);
  await page.evaluate(
    ({ car, toWind, travel, toApp, i }) => {
      const gt = document.querySelector('.cut-gt'),
        wind = document.querySelector('.cut-wind'),
        app = document.querySelector('.cut-app');
      const pin = (el, progress) =>
        el.getBoundingClientRect().top +
        scrollY +
        (el.offsetHeight - el.firstElementChild.offsetHeight) * progress;
      const link = (a, b, f) => a + (b - a) * f;
      const y = link(link(pin(gt, car), pin(wind, travel), toWind), pin(app, 0), toApp);
      scrollTo({ top: y, behavior: 'instant' });
      dispatchEvent(new Event('scroll'));
      if (toWind < 1) {
        const slider = document.querySelector('.cut-track input');
        slider.value = String(1 + Math.round(209 * car));
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (i === 512) document.querySelector('.cut-gust').click();
      if (i === 567) document.querySelector('.cut-slots button:last-child').click();
      if (i === 581) document.querySelector('.cut-confirm').click();
    },
    {
      car,
      i,
      toWind: ramp(t, 19.98, 20.52),
      travel: ramp(t, 20.48, 22.77),
      toApp: ramp(t, 22.73, 23.27),
    },
  );
}

try {
  if (plate) {
    // Leave the title and controls as live, responsive HTML.
    await capture('', 95, home);
  } else {
    // 600 + 83 + 91 = 774 frames = 32.25 seconds at 24 fps.
    await capture('', 600, home);
    await capture('work.html?project=okoshko', 83, async (p, t, i) => {
      if ([24, 42, 61].includes(i)) await p.evaluate(() => document.querySelector('[data-go="1"]').click());
    });
    await capture('projects/porsche-911-gt3-rs.html', 91, async (p, t, i) => {
      if (i === 26 || i === 69) await p.evaluate(() => document.querySelector('.motor').click());
      await p.mouse.move(500 + 425 * Math.sin(t * 1.93), 560);
      await p.evaluate(
        (k) => {
          scrollTo({
            top: document.querySelector('.spread .case-head').offsetHeight * k * 1.04,
            behavior: 'instant',
          });
          dispatchEvent(new Event('scroll'));
        },
        smooth(t / 1.26),
      );
    });
  }
} finally {
  await b.close();
  encoder.stdin.end();
  const [status] = await finish;
  if (status) throw Error('video encoding failed');
}
