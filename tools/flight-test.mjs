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
const waitForSlide = (slug) =>
  p.waitForFunction(
    (slug) => document.querySelector('.caption h2 a').pathname.endsWith('/' + slug + '.html'),
    slug,
  );
const rendered = () => p.waitForSelector('.stage.rendered canvas');
const press = async (x, y) => {
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.waitForSelector('.darkroom .stage[data-macro]');
};
try {
  await p.goto(site);
  await rendered();
  await p.locator('.audio').click();
  await p.waitForSelector('.audio[aria-pressed=true]');
  await p.mouse.click(784, 342);
  await p.waitForTimeout(1710);
  await p.locator('.audio').click();
  await p.waitForSelector('.audio[aria-pressed=false]');
  await press(795, 390);
  await p.mouse.move(453, 434, { steps: 9 });
  await p.mouse.up();
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
  await p.locator('.jump').click();
  await p.waitForSelector('.show:not([inert]) .open-case');
  await p.waitForTimeout(1400);
  await p.keyboard.press('ArrowRight');
  await waitForSlide('last-wind');
  await p.waitForTimeout(1400);
  await p.locator('.marks button').nth(3).click();
  await waitForSlide('okoshko');
  await p.waitForTimeout(1300);
  await p.locator('.open-case').click();
  await p.waitForURL('**/projects/okoshko.html');
  await p.waitForSelector('.cover .book[role=button]');
  await p.locator('.cover .hours b').first().click();
  await p.locator('.cover .book').click();
  assert((await p.locator('.cover .event small').textContent()).includes('10:00'));
  await p.locator('.crumb a').click();
  await p.waitForURL('**/work.html?project=okoshko');
  await rendered();
  await waitForSlide('okoshko');
  await p.keyboard.press('ArrowRight');
  await waitForSlide('one-zaabeel');
  await p.mouse.move(677, 350);
  await p.mouse.wheel(0, 160);
  await waitForSlide('lektoriy');
  await p.waitForTimeout(700);
  await p.mouse.move(804, 338);
  await p.mouse.down();
  await p.mouse.move(350, 338, { steps: 9 });
  await p.mouse.up();
  await p.waitForFunction(() => !document.querySelector('.caption h2 a').pathname.endsWith('lektoriy.html'));
  assert.equal(new URL(p.url()).pathname, '/work.html');
  await p.locator('[data-filter=business]').click();
  await p.locator('.switch').click();
  assert.equal(await p.locator('[data-card]:visible').count(), 7);
  await p.reload();
  assert.equal(await p.locator('[data-card]:visible').count(), 7);
  await p.locator('.switch').click();
  await rendered();
  await p.locator('.motion').click();
  assert.equal(await p.locator('[data-card]:visible').count(), 7);
  await p.reload();
  assert.equal(await p.locator('[data-card]:visible').count(), 7);
  await p.locator('.motion').click();
  await rendered();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator('[data-filter=all]').tap();
  await p.locator('[data-go="1"]').tap();
  await waitForSlide('last-wind');
  await p.locator('.switch').tap();
  assert.equal(await p.locator('[data-card]:visible').count(), 17);
  await p.goto(site + 'projects/last-wind.html');
  await p.locator('.cover').tap();
  assert.equal(await p.locator('.cover canvas.embers').count(), 1);
  await p.goto(site + 'projects/orbit.html');
  await p.waitForSelector('.rotating .rings');
  await p.goto(site + 'projects/porsche-911-gt3-rs.html');
  await p.waitForSelector('.motor-live');
  await p.locator('.motor').tap();
  assert.equal(await p.locator('.motor').getAttribute('aria-pressed'), 'true');
  await p.goto(site + 'about.html');
  await rendered();
  await p.goto(site + 'index.html');
  await rendered();
  await press(192, 522);
  await p.mouse.up();
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
  await p.locator('.contact-link').tap();
  await p.waitForFunction(() => document.querySelector('footer').getBoundingClientRect().top < innerHeight);
  console.log(
    'Passed WebGL, press and spin, mobile interaction, scroll, selection, gestures, filters, listing, reload, case return, booking, sword, planet, car and Telegram section.',
  );
} finally {
  console.log('Errors', errors);
  await browser.close();
}
assert.deepEqual(errors, []);
