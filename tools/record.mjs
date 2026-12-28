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
  await page.clock.runFor(450);
  await page.waitForLoadState('networkidle');
  await page.clock.runFor(400);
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
        const v = document.querySelector('video');
        if (!path && v?.readyState > 0 && t > 8.3 && t < 11.38) {
          v.pause();
          v.currentTime = (t - 8.3) % v.duration;
          if (v.seeking) await new Promise((r) => v.addEventListener('seeked', r, { once: true }));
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
  await capture('', 12.5, async (p, t, i) => {
    const q =
      smooth((t - 1.42) / 1.94) +
      smooth((t - 5.22) / 1.84) +
      smooth((t - 8.03) / 1.44) +
      smooth((t - 10.24) / 1.63);
    await p.evaluate(
      ({ q, t, i }) => {
        const f = document.querySelector('.feature');
        scrollTo(0, q * innerHeight);
        const target =
          q < 0.6
            ? document.querySelector('.opening')
            : q < 1.6
              ? f
              : q < 2.6
                ? f.nextElementSibling
                : null;
        if (target)
          target.dispatchEvent(
            new PointerEvent('pointermove', {
              clientX: innerWidth * (0.5 + 0.34 * Math.sin(2.04 * t + (q > 1.6 ? 1 : 0))),
              clientY: innerHeight * (0.42 + 0.1 * Math.sin(t * 4.8)),
              pointerType: 'mouse',
              bubbles: true,
            }),
          );
        if (i === 94 || i === 119) document.querySelector('.motor').click();
      },
      { q, t, i },
    );
  });
  await capture('work.html', 5, async (p, t, i) => {
    if (i > 84)
      await p.evaluate((t) => {
        document
          .querySelector('.card.now')
          .dispatchEvent(
            new PointerEvent('pointermove', {
              clientX: innerWidth * (0.5 + 0.4 * Math.sin(t * 4.2)),
              clientY: innerHeight * (0.5 + 0.31 * Math.cos(t * 3)),
              pointerType: 'mouse',
              bubbles: true,
            }),
          );
      }, t);
    if ([24, 46, 65, 84].includes(i))
      await p.evaluate(
        (index) => document.querySelectorAll('.spindle button')[index].click(),
        { 24: 1, 46: 4, 65: 5, 84: 13 }[i],
      );
  });
  await capture('about.html', 2.5, async (p, t, i) => {
    await p.evaluate(
      ({ t, i }) => {
        window.dispatchEvent(
          new PointerEvent('pointermove', {
            clientX: innerWidth * (0.5 + 0.47 * Math.sin(t * 3)),
            clientY: innerHeight * (0.5 + 0.23 * Math.cos(t * 2)),
            pointerType: 'mouse',
          }),
        );
        if (i === 16) document.querySelector('.unit button').click();
      },
      { t, i },
    );
  });
} finally {
  await b.close();
  encoder.stdin.end();
  const [status] = await finish;
  if (status) throw Error('video encoding failed');
}
