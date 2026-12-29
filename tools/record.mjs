import { webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { existsSync } from 'node:fs';
const output = process.argv[2];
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
    '16',
    '-movflags',
    '+faststart',
    output,
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
);
const finish = once(encoder, 'exit');
const smooth = (v) => ((v = Math.max(0, Math.min(v, 1))), v * v * (3 - 2 * v));
async function capture(path, duration, action) {
  const page = await b.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  page.on('pageerror', (err) => console.error(err.message));
  const epoch = Date.now();
  await page.clock.install({ time: epoch });
  await page.clock.pauseAt(epoch + 2000);
  await page.addInitScript(() => {
    // Drive the silent gallery clips from the same clock as the camera.
    window.clips = new Map();
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.isConnected) return original.apply(this, arguments);
      window.clips.set(this, performance.now());
      this.load();
      return Promise.resolve();
    };
  });
  await page.goto(base + path);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = 'eager';
        return img.decode().catch(() => {});
      }),
    );
    const clip = document.querySelector('video');
    if (clip) {
      clip.preload = 'auto';
      clip.load();
    }
  });
  await page.clock.runFor(240);
  await page.waitForLoadState('networkidle');
  await page.clock.runFor(170);
  for (let i = 0; i < duration * fps; i++) {
    const t = i / fps;
    await action(page, t, i);
    await page.clock.runFor(Math.round(((i + 1) * 1000) / fps) - Math.round((i * 1000) / fps));
    await page.evaluate(
      async ({ t, path }) => {
        for (const a of document.getAnimations()) {
          if (a.playState === 'finished') continue;
          if (!a.__zero) {
            a.__zero = a instanceof CSSAnimation ? -1 : t || 0.0001;
            a.pause();
          }
          a.currentTime = Math.max(0, (t - a.__zero) * 1000);
        }
        for (const [video, since] of window.clips) {
          if (!video.duration || performance.now() - since > 4600) continue;
          video.currentTime = Math.max(0, (performance.now() - since) / 1000) % video.duration;
          if (video.seeking) await new Promise((r) => video.addEventListener('seeked', r, { once: true }));
        }
      },
      { t, path },
    );
    if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 94 })))
      await once(encoder.stdin, 'drain');
    if (i % fps === 0) console.log(path || 'home', t, new Date().toISOString());
  }
  await page.close();
}
try {
  await capture('', 18.5, async (p, clock, k) => {
    if (k === 29) await p.mouse.click(801, 358);
    const i = k - 48,
      t = clock - 2;

    const q =
      smooth((t - 5.3) / 1.77) +
      1.15 * smooth((t - 7.22) / 1.52) +
      0.85 * smooth((t - 8.94) / 1.37) +
      smooth((t - 12.47) / 1.09) +
      smooth((t - 14.08) / 1.18);
    if (i === 41) await p.mouse.down();
    if (i === 108) await p.mouse.up();
    if (i < 123) {
      const turn = smooth((t - 2.31) / 1.94);
      await p.mouse.move(812 - 699 * turn + 516 * smooth((t - 4.52) / 0.59), 383 + 57 * Math.sin(t * 2.7));
    }
    if (t > 5.23)
      await p.evaluate((q) => {
        scrollTo({ top: q * document.querySelector('.stage').clientHeight * 0.87, behavior: 'instant' });
        dispatchEvent(new Event('scroll'));
      }, q);
  });
  await capture('work.html?project=okoshko', 3.45, async (p, t, i) => {
    if ([24, 42, 61].includes(i)) await p.evaluate(() => document.querySelector('[data-go="1"]').click());
  });
  await capture('projects/porsche-911-gt3-rs.html', 3.75, async (p, t, i) => {
    if (i === 26) await p.evaluate(() => document.querySelector('.motor').click());
    if (i === 69) await p.evaluate(() => document.querySelector('.motor').click());
    await p.mouse.move(500 + 425 * Math.sin(t * 1.93), 560);
    await p.evaluate(
      (k) =>
        scrollTo({
          top: document.querySelector('.spread .case-head').offsetHeight * k * 1.04,
          behavior: 'instant',
        }),
      smooth(t / 1.26),
    );
  });
} finally {
  await b.close();
  encoder.stdin.end();
  const [status] = await finish;
  if (status) throw Error('video encoding failed');
}
