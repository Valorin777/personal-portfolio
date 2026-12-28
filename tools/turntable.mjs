import { webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { existsSync } from 'node:fs';
const output = process.argv[2];
if (!output || existsSync(output)) throw Error('Provide a new MP4 path.');
const b = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
const width = 1024,
  height = 640,
  fps = 30;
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
    'medium',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '20',
    '-movflags',
    '+faststart',
    output,
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
);
const finish = once(encoder, 'exit');
const smooth = (v) => ((v = Math.max(0, Math.min(v, 1))), v * v * (3 - 2 * v));
try {
  const page = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  await page.goto(base + 'projects/porsche-911-gt3-rs.html');
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    document.body.replaceChildren(canvas);
    document.body.style.background =
      'radial-gradient(ellipse at 53% 55%,#ffb35a -15%,#fe5213 38%,#e62905 68%,#790f04 114%)';
    canvas.style.cssText =
      'display:block;width:100vw;height:100vh;background:linear-gradient(transparent 48%,#ac24053d 60%,#ff831e44 73%,#5007009c 97%)';
    const { showroom } = await import('../rs.js');
    window.model = await showroom(canvas);
  });
  for (let i = 0; i < fps * 7; i++) {
    const t = i / fps,
      f = t / 7,
      angle = 52 + 360 * f - 24 * Math.sin(f * 2 * Math.PI);
    const stretch = smooth((t - 1.42) / 0.88) * (1 - smooth((t - 3.15) / 1.21));
    await page.evaluate(
      ({ angle, t, stretch }) => {
        window.model.paint({
          w: innerWidth,
          h: innerHeight,
          px: Math.cos((t * 2 * Math.PI) / 7),
          py: 0,
          angle,
          stretch,
          dt: 1 / 30,
          time: t,
          energy: 0,
          axle: 0,
          anchor: 0.52,
          exit: 0,
        });
      },
      { angle, t, stretch },
    );
    if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 94 })))
      await once(encoder.stdin, 'drain');
    if (i % 30 === 0) console.log(i);
  }
} finally {
  await b.close();
  encoder.stdin.end();
  if ((await finish)[0]) throw Error('Encoding failed');
}
