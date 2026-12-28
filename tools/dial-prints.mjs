import { webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
const b = await webkit.launch({ executablePath: process.env.BROWSER_PATH || undefined });
try {
  const page = await b.newPage({ viewport: { width: 980, height: 700 }, reducedMotion: 'reduce' });
  await page.goto((process.env.SITE || 'http://127.0.0.1:4183/') + 'work.html?view=grid');
  await page.addStyleTag({
    content:
      '.works{display:grid!important;grid-template-columns:repeat(3,240px)!important}.card .thumbnail{border-radius:0!important;aspect-ratio:1.55}.card .poster{transform:none!important}',
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = 'eager';
        return img.decode().catch(() => {});
      }),
    );
  });
  mkdirSync('dist/assets/dial', { recursive: true });
  for (const card of await page.locator('.card').all()) {
    const slug = await card.getAttribute('data-card');
    const frame = await card.locator('.thumbnail').screenshot();
    await sharp(frame)
      .webp({ quality: 79 })
      .toFile('dist/assets/dial/' + slug + '.webp');
  }
} finally {
  await b.close();
}
