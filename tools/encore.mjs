import { webkit } from 'playwright';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const folder = process.argv[2] || 'dist/assets';
const still = join(folder, 'tiger-still.webp');
const motion = join(folder, 'tiger-loop.webp');
if (existsSync(still) || existsSync(motion))
  throw Error('Provide a directory without tiger-still.webp or tiger-loop.webp');
const browser = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto((process.env.SITE || 'http://127.0.0.1:4183/') + 'credits.html');
  await page.evaluate(async () => {
    const T = await import('./three.module.min.js');
    const { loadTiger, tiger } = await import('./tiger.js');
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(28, 16 / 9, 0.01, 220);
    camera.position.z = 14;
    const cat = tiger(scene, false, false, await loadTiger());
    // Drive the same pose through one closed breathing cycle.
    window.draw = ([angle, width]) => {
      if (renderer.domElement.width !== width) renderer.setSize(width, Math.round((width * 9) / 16));
      const { sin, cos } = Math;
      const yaw = 0.664 + 0.105 * cos(angle);
      const pitch = -0.018 - 0.033 * sin(angle + 0.47);
      const roll = 0.015 * sin(angle - 0.76);
      cat.root.scale.setScalar(7.14);
      cat.root.position.set(-0.31 + 0.048 * cos(angle), 1.032 + 0.046 * sin(angle), -0.6);
      cat.root.rotation.set(-0.032, -0.82 + 0.051 * sin(angle), roll);
      cat.animate(1.38 + 0.69 * sin(angle), {
        yaw,
        pitch,
        roll,
        bite: 0.034 + 0.022 * sin(angle),
        heat: 0.037 + 0.056 * (1 + sin(angle)),
        breath: 0.5 - 0.5 * cos(angle),
        walk: 0.12,
        gait: angle,
        blink: Math.max(0, 1 - 15 * (1 + cos(angle))),
      });
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png').split(',')[1];
    };
  });
  const frame = async (angle, width) =>
    Buffer.from(await page.evaluate((p) => window.draw(p), [angle, width]), 'base64');
  const start = 0.358;
  const cover = await frame(start, 1920);
  const images = [];
  const count = 48;
  for (let i = 0; i < count; i++)
    images.push(
      await sharp(await frame(start + (Math.PI * 2 * i) / count, 1856))
        .resize(928)
        .png()
        .toBuffer(),
    );
  const poster = await sharp(cover).webp({ quality: 94, effort: 5 }).toBuffer();
  const loop = await sharp(images, { join: { animated: true } })
    .webp({ quality: 84, alphaQuality: 95, loop: 0, delay: 61, effort: 4 })
    .toBuffer();
  const result = await sharp(loop, { animated: true }).metadata();
  if (!result.hasAlpha || result.pages !== count || loop.length > 4000000)
    throw Error('Bad animation, check frame count, alpha, and size ' + loop.length);
  await writeFile(still, poster, { flag: 'wx' });
  await writeFile(motion, loop, { flag: 'wx' });
  console.log('Tiger', result.pages, result.width, result.pageHeight, loop.length);
} finally {
  await browser.close();
}
