import { webkit } from 'playwright';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const folder = process.argv[2] || 'dist/assets';
const still = join(folder, 'drake-still.webp');
const motion = join(folder, 'drake-loop.webp');
if (existsSync(still) || existsSync(motion))
  throw Error('Provide a directory without drake-still.webp or drake-loop.webp');
const browser = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto((process.env.SITE || 'http://127.0.0.1:4183/') + 'credits.html');
  await page.evaluate(async () => {
    const T = await import('./three.module.min.js');
    const { stone, wyvern } = await import('./wyvern.js');
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(28, 16 / 9, 0.01, 220);
    camera.position.z = 14;
    const dragon = wyvern(scene, false, false, await stone());
    // The wings advance by one full beat. The slower head sway and breathing
    // use their own periodic time so the last pose flows into the first.
    const wing = { value: 0 };
    let body;
    dragon.root.traverse(({ material }) => {
      if (!material?.uniforms?.clock) return;
      if (material.defines.FAN) material.uniforms = { ...material.uniforms, clock: wing };
      else body = material.uniforms;
    });
    if (!body) throw Error('Missing wyvern uniforms');
    window.draw = ([angle, width]) => {
      if (renderer.domElement.width !== width) renderer.setSize(width, Math.round((width * 9) / 16));
      const { sin, cos } = Math;
      const beat = sin(angle),
        sway = cos(angle + 0.51);
      const bite = 0.098 + 0.077 * cos(angle - 0.88);
      const yaw = -0.25 + 0.064 * sway,
        pitch = -0.255 - 0.033 * cos(angle - 0.14);
      const roll = 0.021 + 0.019 * cos(angle - 0.72);
      dragon.root.scale.setScalar(5.05 + 0.095 * sin(angle - 0.8));
      dragon.root.position.set(-0.233 - 0.08 * sway, 0.536 + 0.012 * beat, 0);
      dragon.root.rotation.set(0, -0.38 + 0.029 * cos(angle), roll);
      wing.value = angle / 3.47;
      dragon.animate(wing.value, { yaw, pitch, bite, heat: 0.146 + 0.105 * cos(angle - 1.11), roll });
      body.clock.value = 0.18 + 0.49 * sin(angle + 0.67);
      body.breathing.value = 0.5 + 0.5 * cos(angle - 1.18);
      body.jaw.value = bite * 0.83 - 0.045 + 0.034 * body.breathing.value;
      // Keep the light attached to the swaying muzzle, in view space.
      const offset = 0.051 * (sin(body.clock.value * 1.52) - sin(wing.value * 1.52));
      body.fire.value.add(
        new T.Vector3(offset, 0, 0)
          .multiplyScalar(dragon.root.scale.x)
          .applyQuaternion(dragon.root.quaternion),
      );
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png').split(',')[1];
    };
  });
  const frame = async (angle, width) =>
    Buffer.from(await page.evaluate((p) => window.draw(p), [angle, width]), 'base64');
  const start = 0.865;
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
    .webp({ quality: 89, alphaQuality: 95, loop: 0, delay: 38, effort: 4 })
    .toBuffer();
  const result = await sharp(loop, { animated: true }).metadata();
  if (!result.hasAlpha || result.pages !== count || loop.length > 4000000)
    throw Error('Bad animation, check frame count, alpha, and size ' + loop.length);
  await writeFile(still, poster, { flag: 'wx' });
  await writeFile(motion, loop, { flag: 'wx' });
  console.log('Drake', result.pages, result.width, result.pageHeight, loop.length);
} finally {
  await browser.close();
}
