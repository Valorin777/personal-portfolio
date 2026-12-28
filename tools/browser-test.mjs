import { chromium, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const projects = JSON.parse(readFileSync('project-data.json', 'utf8'));
const base = process.env.SITE || 'http://127.0.0.1:4183/';
const wk = !!process.env.WK;
const browser = await (wk ? webkit : chromium).launch({
  executablePath: process.env.BROWSER_PATH || undefined,
  args: wk ? [] : ['--enable-unsafe-swiftshader'],
});
const errors = [];
function monitor(page) {
  page.setDefaultTimeout(22000);
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
}
async function sizeCheck(page) {
  const failed = await page.evaluate(async () => {
    await document.fonts.ready;
    const problems = [];
    if (document.documentElement.scrollWidth > innerWidth + 1)
      problems.push('overflow ' + document.documentElement.scrollWidth + '/' + innerWidth);
    for (const el of document.querySelectorAll(
      'h1,h2,.case-title .pill,.topbar>*,.talk,.profile p,.steps button,.credit,.footline,.address,.card h2',
    )) {
      const r = el.getBoundingClientRect();
      if (r.left < -2 || r.right > innerWidth + 2 || el.scrollWidth > el.clientWidth + 3)
        problems.push([
          el.className || el.tagName,
          el.textContent.slice(0, 20),
          r.left,
          r.right,
          el.scrollWidth,
          el.clientWidth,
        ]);
    }
    return problems;
  });
  if (failed.length) errors.push([page.url(), page.viewportSize().width, failed]);
}
async function test() {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  monitor(p);
  for (const path of [
    '',
    'about.html',
    'work.html',
    'credits.html',
    ...projects.map((d) => 'projects/' + d.slug + '.html'),
  ]) {
    const res = await p.goto(base + path);
    assert(res.ok(), path);
    await p.waitForSelector('.motion');
    assert.equal(await p.locator('h1').count(), 1);
    await p.evaluate(async () => {
      for (const i of document.images) i.loading = 'eager';
      await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
    });
    const broken = await p.evaluate(() =>
      [...document.images].filter((el) => !el.naturalWidth).map((el) => el.src),
    );
    if (broken.length) errors.push(broken);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await sizeCheck(p);
    }
    if (path.startsWith('projects/')) {
      for (const n of [1, 2, 0]) {
        await p.locator('[data-step]').nth(n).click();
        assert.equal(await p.locator('[data-frame]:visible').getAttribute('data-frame'), String(n));
      }
      await p.locator('summary').nth(1).click();
      assert.equal(await p.locator('details[open]').count(), 2);
    }
  }
  console.log('Checked responsive layout and frame controls', errors.length);
  await p.goto(base + 'work.html');
  for (const [cat, count] of [
    ['business', 7],
    ['beauty', 6],
    ['experiments', 4],
    ['all', 17],
  ]) {
    await p.locator('[data-group="' + cat + '"]').click();
    const actual = await p.locator('.card:visible').count();
    if (actual !== count)
      console.log(
        await p.evaluate(() => [
          location.href,
          matchMedia('(prefers-reduced-motion: reduce)').matches,
          localStorage.getItem('v-motion'),
          document.querySelector('.archive').className,
          document.documentElement.dataset.still,
        ]),
      );
    assert.equal(actual, count);
  }
  await p.locator('[data-layout=list]').click();
  await p.reload();
  assert(await p.locator('.works.list').count());
  await p.setViewportSize({ width: 375, height: 720 });
  await sizeCheck(p);
  await p.locator('.card').first().click();
  await p.waitForURL(/porsche-911-gt3-rs/);
  await p.locator('.next').click();
  await p.waitForURL(/last-wind/);
  await p.close();
  const app = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'no-preference',
  });
  monitor(app);
  await app.goto(base);
  await app.waitForSelector('[data-film]');
  await app.waitForTimeout(1400);
  assert(await app.locator('.flight img').evaluate((img) => img.naturalWidth > 0));
  await app.locator('.reel-btn').click();
  await app.waitForSelector('dialog[open]');
  await app.waitForTimeout(550);
  await app.locator('.toggle').click();
  assert(await app.locator('#reel.stopped').count());
  await app.locator('input').evaluate((input) => {
    input.value = 13.1;
    input.dispatchEvent(new Event('input'));
  });
  assert.equal(await app.locator('output').innerText(), '00:13');
  await app.locator('.close').click();
  await app.locator('.motion').click();
  assert(!(await app.locator('[data-film]').count()));
  await app.reload();
  assert(await app.locator('[data-still]').count());
  await app.locator('.motion').click();
  await app.locator('.scroll').click();
  for (let i = 0; i < 4; i++) {
    if (i) await app.locator('.ticks button').nth(i).click();
    await app.waitForFunction((n) => document.querySelector('.rail b').textContent === '0' + n, i + 1);
    await app.waitForTimeout(450);
    assert.equal(await app.locator('.feature:not([inert])').count(), 1);
  }
  await app.locator('.feature:not([inert]) a').click();
  await app.waitForURL(/okoshko/);
  await app.goBack();
  await app.waitForSelector('.feature:not([inert])');
  await app.locator('.address').scrollIntoViewIfNeeded();
  assert.equal(await app.locator('.address').getAttribute('href'), 'https://t.me/valorinin');
  await app.close();
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  monitor(plain);
  await plain.goto(base);
  assert.equal(await plain.locator('.project-link:visible').count(), 4);
  await plain.locator('.project-link').first().click();
  await plain.waitForURL(/porsche-911/);
  assert.equal(await plain.locator('[data-frame]:visible').count(), 3);
  await plain.close();
}
try {
  await test();
} finally {
  console.log(JSON.stringify(errors, null, 1).slice(0, 3600));
  await browser.close();
}
assert.equal(errors.length, 0);
console.log('Passed catalog, cases, showreel, motion, touch navigation and no-script tests.');
