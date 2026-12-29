import { webkit } from 'playwright';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
const folder = process.argv[2] || 'dist/assets';
const still = join(folder, 'guardian.webp');
const motion = join(folder, 'coil.webp');
if (existsSync(still) || existsSync(motion))
  throw Error('Provide a directory without guardian.webp or coil.webp');
const b = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
try {
  const page = await b.newPage({ reducedMotion: 'reduce' });
  await page.goto((process.env.SITE || 'http://127.0.0.1:4183/') + 'credits.html');
  await page.evaluate(async () => {
    const T = await import('./three.module.min.js');
    const { dragon } = await import('./dragon.js');
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(28, 9 / 8, 0.05, 110);
    camera.position.set(0, 0, 14);
    const model = dragon(scene);
    model.mat.uniforms.forge.value.set(0, 0, -13);
    window.draw = ([angle, width]) => {
      if (r.domElement.width !== width) r.setSize(width, (width * 8) / 9);
      const sn = Math.sin(angle),
        cs = Math.cos(angle);
      const t = 1.521 + sn * 0.944;
      model.animate(t, { x: -cs * 0.314, y: sn * 0.164, bite: 0.168 * (1 - cs) });
      model.head.rotation.y = 0.622 + 0.241 * cs;
      model.head.rotation.z += 0.08 + 0.07 * sn;
      model.root.scale.setScalar(0.91);
      model.root.position.set(0.103 * sn, 0.26 + 0.085 * cs, 0);
      model.root.rotation.set(0.08 * cs, 0.096 * sn, 0.048 * cs - 0.031, 'ZXY');
      r.render(scene, camera);
      return r.domElement.toDataURL('image/png').split(',')[1];
    };
  });
  const frame = async (angle, w) =>
    Buffer.from(await page.evaluate((p) => window.draw(p), [angle, w]), 'base64');
  const cover = await frame(0.49, 1530);
  await sharp(cover).webp({ quality: 93, effort: 5 }).toFile(still);
  const images = [];
  for (let i = 0; i < 54; i++) images.push(await frame((2 * Math.PI * i) / 54, 864));
  await sharp(images, { join: { animated: true } })
    .webp({ quality: 78, loop: 0, delay: 58, effort: 3 })
    .toFile(motion);
  const result = await sharp(motion, { animated: true }).metadata();
  if (result.pages !== images.length) throw Error('Missing frames');
  console.log('Coil', result.pages, result.width, result.pageHeight);
} finally {
  await b.close();
}
