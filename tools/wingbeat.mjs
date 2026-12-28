import { webkit } from 'playwright';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
const path = process.argv[2];
if (!path || existsSync(path)) throw Error('Provide a new WebP path');
const b = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
try {
  const page = await b.newPage({ reducedMotion: 'reduce' });
  await page.goto((process.env.SITE || 'http://127.0.0.1:4183/') + 'credits.html');
  await page.evaluate(async () => {
    const T = await import('./three.module.min.js');
    const { swift } = await import('./swift.js');
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setSize(928, 794);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(29, 928 / 794, 0.05, 110);
    camera.position.set(0, 0.35, 14.4);
    camera.lookAt(0, 0.37, 0);
    const bird = swift(scene);
    let previous = 0;
    window.renderBird = (angle) => {
      const time = 2.2 + 0.22 * Math.sin(angle);
      bird.root.position.set(0.03 + 0.16 * Math.cos(angle), 0.065 * Math.sin(angle * 2), 0);
      bird.root.rotation.set(
        -0.106 + 0.088 * Math.sin(angle),
        0.45 + 0.127 * Math.sin(angle),
        -0.49 + 0.046 * Math.cos(angle),
        'ZXY',
      );
      bird.beat(time, ((angle - previous) * 2) / (7.95 + 1.65 * Math.sin(time * 1.79)));
      previous = angle;
      r.render(scene, camera);
      return r.domElement.toDataURL('image/png').split(',')[1];
    };
  });
  const images = [];
  for (let i = 0; i < 42; i++)
    images.push(
      Buffer.from(await page.evaluate((a) => window.renderBird(a), (2 * Math.PI * i) / 42), 'base64'),
    );
  await sharp(images, { join: { animated: true } })
    .webp({ quality: 79, loop: 0, delay: 39, effort: 3 })
    .toFile(path);
  const result = await sharp(path, { animated: true }).metadata();
  if (result.pages !== images.length) throw Error('Missing frames');
  console.log('Wingbeat', result.pages, result.width, result.pageHeight);
} finally {
  await b.close();
}
