import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const contact = JSON.parse(readFileSync('contact-data.json', 'utf8'));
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
const rendered = () => p.waitForSelector('html.scene .stage.rendered canvas');
const instrument = p.locator('.stage.rendered canvas.instrument');
const finishes = p.locator('.finish-controls button[data-finish]');
async function sampleSign() {
  const bounds = await instrument.boundingBox();
  assert(bounds, 'Expected a visible 3D canvas');
  // Exclude the labels, static image and controls. The 3D canvas itself must change.
  const png = await p.screenshot({
    clip: bounds,
    style: `
      .stage > :not(.instrument):not(:has(.instrument)), .stage::before, .stage::after, .mast { visibility: hidden !important }
      .stage { background: #e8e8e8 !important }
    `,
  });
  return sharp(png).resize(96, 96, { fit: 'fill' }).removeAlpha().raw().toBuffer();
}
function assertMotion(a, b, label) {
  let changed = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 12) changed++;
  assert(changed > a.length * 0.005, label + ': only ' + changed + ' channel values changed');
}
async function checkMenu() {
  const problems = await p.locator('.mast').evaluate((header) => {
    const buttons = [...header.querySelectorAll('a,button')].filter((el) => el.getClientRects().length);
    // Measure icons instead of their expanded invisible hit areas.
    const rects = buttons.map((el) =>
      ((el.matches('button') && el.querySelector('svg')) || el).getBoundingClientRect(),
    );
    return rects.filter(
      (r, i) =>
        r.left < -1 ||
        r.right > innerWidth + 1 ||
        r.top < -1 ||
        r.bottom > innerHeight + 1 ||
        (i > 0 && r.left < rects[i - 1].right - 1),
    ).length;
  });
  assert.equal(problems, 0, 'Clipped or overlapping menu with motion enabled');
  const link = p.locator('a.contact-link');
  assert.equal(await link.getAttribute('href'), contact.telegramUrl);
  assert.equal(await link.isVisible(), true);
  assert.equal(await p.locator('.skip-shot,.brake,.replay,html[data-opening]').count(), 0);
}
async function checkMaterials(touch = false) {
  await instrument.waitFor({ state: 'visible' });
  await finishes.first().waitFor({ state: 'visible' });
  const current = finishes.and(p.locator('[aria-pressed="true"]'));
  assert.equal(await finishes.count(), 3);
  assert.equal(await current.count(), 1);
  const initial = Number(await current.getAttribute('data-finish'));
  let before = touch ? null : await sampleSign();
  for (const step of [1, 2, 3]) {
    const id = String((initial + step) % 3);
    const button = finishes.and(p.locator('[data-finish="' + id + '"]'));
    if (touch) await button.tap();
    else if (step === 2) await button.press('Enter');
    else if (step === 3) await button.press('Space');
    else await button.click();
    await button.and(current).waitFor({ state: 'visible' });
    assert.equal(await current.count(), 1);
    if (!touch) {
      await p.waitForTimeout(460);
      const after = await sampleSign();
      assertMotion(before, after, 'Switch finish to ' + id);
      before = after;
    }
  }
}
async function checkRotation() {
  const { x, y, width, height } = await instrument.boundingBox();
  const narrow = p.viewportSize().width < 700;
  const startX = x + width * (narrow ? 0.56 : 0.72);
  const startY = y + height * (narrow ? 0.62 : 0.48);
  await p.mouse.move(startX, startY);
  const before = await sampleSign();
  await p.mouse.down();
  await p.mouse.move(startX - width * 0.31, startY + height * 0.075, { steps: 10 });
  await p.waitForSelector('.stage[data-dragging]');
  await p.waitForTimeout(280);
  assertMotion(before, await sampleSign(), 'Drag to rotate sign');
  await p.mouse.up();
  await p.waitForSelector('.stage[data-dragging]', { state: 'detached' });
}
try {
  await p.goto(site);
  await rendered();
  await p.waitForSelector('.identity');
  await p.waitForSelector('.launch');
  await p.waitForSelector('.jump');
  await checkMenu();
  const sound = p.locator('.audio');
  const interactiveSound = await sound.isVisible();
  if (interactiveSound) {
    assert.equal(await sound.getAttribute('aria-pressed'), 'false');
    await sound.click();
    await p.waitForSelector('.audio[aria-pressed=true]');
  }
  await checkMaterials();
  await checkRotation();
  if (interactiveSound) {
    await sound.click();
    await p.waitForSelector('.audio[aria-pressed=false]');
  }
  await p.locator('.jump').click();
  await p.waitForSelector('.show:not([inert]) .open-case');
  await p.waitForFunction(() => window.scrollY > innerHeight);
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
  assert.equal(await p.evaluate(() => window.scrollY), 0, 'First wheel must stay in the gallery');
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
  await checkMenu();
  await checkMaterials(true);
  await p.goto(site + 'index.html');
  await rendered();
  await checkMenu();
  await checkMaterials(true);
  await checkRotation();
  await p.goto(site + '#cut');
  await p.waitForFunction(
    () =>
      document.documentElement.classList.contains('scene') &&
      Math.abs(document.querySelector('#cut').getBoundingClientRect().top) < 3,
  );
  await p.waitForSelector('#cut.cut-3d');
  await p.locator('.cut-track input').press('Home');
  await p.locator('[data-cut-step="1"]').tap();
  assert.equal(await p.locator('.cut-time span').textContent(), '002');
  await p.locator('.cut-wind').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await p.locator('.cut-gust').tap();
  await p.waitForFunction(
    () => document.querySelector('.cut-wind .cut-screen').style.getPropertyValue('--cut-breeze') !== '',
  );
  await p.locator('.cut-app').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await p.locator('.cut-days button').first().tap();
  await p.locator('.cut-slots button').last().tap();
  await p.locator('.cut-confirm').tap();
  assert.match(await p.locator('.cut-done p').textContent(), /14 октября в 20:00/);
  await p.locator('.cut-reset').tap();
  assert.equal(await p.locator('.vault a[href^="projects/"]').count(), 12);
  console.log('Passed sign materials and rotation, direct cut URL, 3D scrub, wind, interactive booking, and project rows.');
  console.log(
    'Passed WebGL, mobile interaction, scroll, selection, gestures, filters, listing, reload, case return, booking, sword, planet, car and direct Telegram links.',
  );
} finally {
  console.log('Errors', errors);
  await browser.close();
}
assert.deepEqual(errors, []);
