import { chromium, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const projects = JSON.parse(readFileSync('project-data.json', 'utf8'));
const contact = JSON.parse(readFileSync('contact-data.json', 'utf8'));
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
async function checkObjectImage(page) {
  const image = page.locator('img.rest');
  await image.waitFor({ state: 'visible' });
  assert.match(await image.getAttribute('alt'), /знак/i);
  await image.evaluate((img) => img.decode());
  assert.equal(await image.evaluate((img) => img.currentSrc), new URL('assets/object.webp', base).href);
  assert.equal(await page.locator('.stage.rendered').count(), 0);
}

async function checkCatalog(page) {
  const cards = await page.locator('[data-card]:visible').evaluateAll((links) =>
    links.map((link) => {
      const img = link.querySelector('img');
      return {
        slug: link.dataset.card,
        path: new URL(link.href).pathname,
        plate: new URL(link.dataset.plate, document.baseURI).pathname,
        loaded:
          img?.naturalWidth > 0 && img.currentSrc === new URL(link.dataset.plate, document.baseURI).href,
      };
    }),
  );
  assert.equal(cards.length, projects.length);
  for (const { slug } of projects) {
    assert.deepEqual(
      cards.find((card) => card.slug === slug),
      {
        slug,
        path: new URL('projects/' + slug + '.html', base).pathname,
        plate: new URL('assets/plates/' + slug + '.webp', base).pathname,
        loaded: true,
      },
    );
  }
}

async function sizeCheck(page) {
  const failed = await page.evaluate(async () => {
    await document.fonts.ready;
    const problems = [];
    const mast = document.querySelector('.mast');
    const lead = document.querySelector('.biography,.identity');
    if (lead && lead.getBoundingClientRect().top < mast.getBoundingClientRect().bottom - 1)
      problems.push('Overlapping heading and navigation');
    if (document.documentElement.scrollWidth > innerWidth + 1)
      problems.push('overflow ' + document.documentElement.scrollWidth + '/' + innerWidth);
    for (const row of document.querySelectorAll('.mast, .selector')) {
      if (!row.getClientRects().length) continue;
      const entries = [...row.children].filter((el) => el.getClientRects().length);
      const rects = entries.map((el) => el.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      if (
        rects.some(
          (r, i) => r.left < -1 || r.right > innerWidth + 1 || (i > 0 && r.left < rects[i - 1].right - 1),
        )
      )
        problems.push('Clipped or overlapping controls in ' + row.className);
    }
    for (const el of document.querySelectorAll(
      'h1,h2,.case-title .pill,.mast>*,.talk,.profile p,.steps button,.credit,.footline,.address,.card h2',
    )) {
      if (!el.getClientRects().length || el.matches('.skip')) continue;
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
    assert.equal(await p.locator('a.contact-link').getAttribute('href'), contact.telegramUrl);
    assert.equal(await p.locator('.skip-shot,.brake,.replay,html[data-opening]').count(), 0);
    await p.evaluate(async () => {
      for (const i of document.images) i.loading = 'eager';
      await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
    });
    const broken = await p.evaluate(() =>
      [...document.images].filter((el) => !el.naturalWidth).map((el) => el.src),
    );
    if (broken.length) errors.push(broken);
    if (path === '' || path === 'about.html') await checkObjectImage(p);
    if (path === '' || path === 'work.html') await checkCatalog(p);
    for (const [width, height] of [
      [320, 568],
      [667, 375],
      [390, 844],
      [752, 828],
      [780, 870],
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
    await p.locator('[data-filter="' + cat + '"]').click();
    const actual = await p.locator('[data-card]:visible').count();
    assert.equal(actual, count);
  }
  await p.goto(base + 'index.html');
  assert.equal(await p.locator('[data-card]:visible').count(), 17);
  assert.equal(await p.locator('.rendered').count(), 0);
  await p.close();
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  monitor(plain);
  for (const path of ['', 'about.html', 'work.html', 'projects/okoshko.html']) {
    await plain.goto(base + path);
    if (path === '' || path === 'about.html') await checkObjectImage(plain);
    assert.equal(await plain.locator('a.contact-link').getAttribute('href'), contact.telegramUrl);
    if (path.startsWith('projects/')) assert.equal(await plain.locator('[data-frame]:visible').count(), 3);
    else if (path !== 'about.html') assert.equal(await plain.locator('[data-card]:visible').count(), 17);
  }
  await plain.close();
  const fallback = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
  });
  monitor(fallback);
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/.test(type) ? null : get.call(this, type, ...args);
    };
  });
  for (const path of ['', 'about.html']) {
    await fallback.goto(base + path);
    await fallback.waitForSelector('.motion');
    await checkObjectImage(fallback);
    if (!path) assert.equal(await fallback.locator('[data-card]:visible').count(), 17);
    for (const state of ['true', 'false']) {
      await fallback.locator('.motion').click();
      assert.equal(await fallback.locator('.motion').getAttribute('aria-pressed'), state);
      await checkObjectImage(fallback);
    }
  }
  await fallback.close();
}
try {
  await test();
  assert.deepEqual(errors, []);
  console.log('Static sign, reduced motion, Telegram links, all filters, 51 frames, no-JS routes and responsive layout passed.');
} finally {
  await browser.close();
}
