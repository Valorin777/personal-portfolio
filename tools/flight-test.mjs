import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const wk = !!process.env.WK;
const browser = await (wk ? webkit : chromium).launch({
  executablePath: process.env.BROWSER_PATH || undefined,
  args: wk ? [] : ['--enable-unsafe-swiftshader'],
});
const site = process.env.SITE || 'http://127.0.0.1:4183/';
const errors = [];
const p = await browser.newPage({
  viewport: { width: 1180, height: 760 },
  reducedMotion: 'no-preference',
  hasTouch: true,
});
p.setDefaultTimeout(20000);
p.on('pageerror', (err) => errors.push(err.message));
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200));
});
p.on('response', (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
const pick = () => p.locator('.card.now').getAttribute('data-card');
try {
  await p.goto(site + 'work.html');
  await p.waitForSelector('.now .motor-live');
  assert.equal(await pick(), 'porsche-911-gt3-rs');
  await p.locator('.motor').click();
  assert.equal(await p.locator('.motor').getAttribute('aria-pressed'), 'true');
  await p.keyboard.press('ArrowRight');
  await p.waitForSelector('.now .wind');
  assert.equal(await pick(), 'last-wind');
  await p
    .locator('.card.now')
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))));
  await p.mouse.move(110, 410);
  await p.mouse.move(560, 320, { steps: 4 });
  await p.waitForFunction(
    () => +document.querySelector('.card.now .wind').style.getPropertyValue('--slice') > 0,
  );
  await p.locator('.focus-link').click();
  await p.waitForURL(/projects\/last-wind/);
  await p.goBack();
  await p.waitForSelector('.screen .now .wind');
  assert.equal(await pick(), 'last-wind');
  await p.waitForTimeout(950);
  const r = await p.locator('.turntable').boundingBox();
  await p.mouse.move(r.x + r.width * 0.51, r.y + r.height * 0.46);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * 0.24, r.y + r.height * 0.46, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(870);
  assert.notEqual(await pick(), 'last-wind');
  await p.keyboard.press('Home');
  await p.waitForTimeout(460);
  await p.mouse.move(453, 338);
  await p.mouse.wheel(0, 120);
  await p.waitForSelector('.now .wind');
  await p.locator('[data-group="business"]').click();
  assert.equal(await p.locator('.spindle button:not([hidden])').count(), 7);
  assert.equal(await p.locator('.card.now').getAttribute('data-category'), 'business');
  await p.setViewportSize({ width: 375, height: 812 });
  await p.locator('[data-turn="1"]').tap();
  assert.equal(await pick(), 'lektoriy');
  await p.locator('[data-layout=list]').tap();
  assert.equal(await p.locator('.list .card:visible').count(), 7);
  await p.locator('[data-layout=dial]').tap();
  await p.locator('.motion').tap();
  await p.locator('[data-turn="1"]').tap();
  assert.equal(await p.locator('.card.now').count(), 1);
  await p.locator('.motion').tap();
  await p.goto(site + 'projects/okoshko.html');
  await p.locator('.cover .hours b').first().tap();
  await p.locator('.cover .book').tap();
  assert((await p.locator('.cover .event small').textContent()).includes('10:00'));
  await p.goto(site + 'projects/orbit.html');
  await p.waitForSelector('.orbit.rotating .rings');
  await p.goto(site + 'about.html');
  await p.waitForSelector('.unit.rendered');
  await p.locator('.unit button').tap();
  await p.goto(site);
  await p.waitForSelector('.launch');
  await p.waitForTimeout(1100);
  await p.mouse.move(206, 366);
  await p.mouse.down();
  await p.waitForSelector('.feature:not([inert]) .motor-view', { timeout: 21000 });
  await p.mouse.up();
  await p.waitForTimeout(550);
  assert.equal(await p.locator('.feature:not([inert])').getAttribute('id'), 'selected');
  await p.mouse.move(277, 371);
  await p.mouse.down();
  await p.mouse.move(94, 376, { steps: 6 });
  await p.mouse.up();
  assert.equal(new URL(p.url()).pathname, '/');
  await p.locator('.motor').tap();
  await p.locator('.ticks button').nth(1).tap();
  await p.waitForFunction(() => document.querySelector('.rail b').textContent === '02');
  console.log(
    'Passed WebGL, assembly, dial, drag, keyboard, touch, blade, history, booking, V-01, launch and chapter controls.',
  );
} finally {
  console.log('Errors', errors);
  await browser.close();
}
assert.deepEqual(errors, []);
