import { webkit } from 'playwright';
import sharp from 'sharp';
import { join } from 'node:path';
// A single studio render powers both the static page and the social card.
const browser = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
const dest = process.argv[2] || 'dist/assets';
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 840 },
    deviceScaleFactor: 2,
    reducedMotion: 'no-preference',
  });
  await page.goto(process.env.SITE || 'http://127.0.0.1:4183/');
  await page.waitForSelector('.stage.rendered');
  await page.evaluate(async () => document.fonts.ready);
  await page.waitForTimeout(2240);
  await page.addStyleTag({ content: '.mast,.launch{visibility:hidden}.stage{isolation:isolate}' });
  const img = await page.screenshot();
  await sharp(img).resize(1800).webp({ quality: 93 }).toFile(join(dest, 'edition.webp'));
  await page.addStyleTag({
    content:
      'html,body,main,.stage,.passage{background:transparent!important}.stage > :not(.instrument),.stage:after,.stage:before{display:none!important}',
  });
  const frame = await page.screenshot({ omitBackground: true });
  const part = await sharp(frame).trim({ threshold: 3 }).png().toBuffer();
  const data = await sharp(part).metadata();
  if (data.width < 700 || data.width > 1560 || data.height > 1400)
    throw Error('Unexpected mark bounds ' + data.width + 'x' + data.height);
  await sharp(part)
    .resize(1280, 1280, { fit: 'contain', background: '#0000' })
    .webp({ quality: 93, alphaQuality: 99 })
    .toFile(join(dest, 'object.webp'));
} finally {
  await browser.close();
}
