import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import sharp from 'sharp';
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
const rendered = () => p.waitForSelector('html:not([data-opening]) .stage.rendered canvas.tiger');
async function checkOpening() {
  // Start polling before slow media finish loading. The peak flash is brief.
  await p.goto(site, { waitUntil: 'commit' });
  await p.waitForFunction(
    () => Number(document.querySelector('.stage')?.style.getPropertyValue('--flash')) > 0.96,
  );
  await p.waitForFunction(
    () => Number(document.querySelector('.identity')?.style.getPropertyValue('--etch')) === 1,
  );
  await rendered();
}
const tiger = p.locator('.stage.rendered canvas.tiger');
const brake = p.locator('.brake').and(p.getByRole('button', { name: /тигр/i }));
async function sampleTiger() {
  const bounds = await tiger.boundingBox();
  assert(bounds, 'Expected a visible 3D canvas');
  // Sample the central/right portion of the hero. Exclude the title, controls
  // and CSS lighting so an animated overlay alone cannot satisfy this check.
  const clip = {
    x: Math.floor(bounds.x + bounds.width * 0.39),
    y: Math.floor(bounds.y + bounds.height * 0.14),
    width: Math.floor(bounds.width * 0.58),
    height: Math.floor(bounds.height * 0.71),
  };
  const png = await p.screenshot({
    clip,
    style: `
      .stage > :not(.tiger), .stage::before, .stage::after { visibility: hidden !important }
      .stage { background: #e8e8e8 !important }
    `,
  });
  return sharp(png).resize(96, 96, { fit: 'fill' }).greyscale().raw().toBuffer();
}
function assertMotion(a, b, label) {
  let changed = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 12) changed++;
  assert(changed > a.length * 0.005, label + ': only ' + changed + ' pixels changed');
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
  assert.equal(problems, 0, 'Clipped or overlapping menu with motion and audio enabled');
}
const press = async (x, y) => {
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.waitForSelector('.darkroom .stage[data-macro]');
};
try {
  await checkOpening();
  await p.getByRole('button', { name: 'Повторить прыжок', exact: true }).click();
  await p.waitForSelector('html[data-opening] .skip-shot');
  await p.keyboard.press('Escape');
  await rendered();
  await brake.waitFor({ state: 'visible' });
  await checkMenu();
  await p.waitForTimeout(1600);
  const idle = await sampleTiger();
  await p.waitForTimeout(380);
  assertMotion(idle, await sampleTiger(), 'Idle animation');
  await p.locator('.audio').click();
  await p.waitForSelector('.audio[aria-pressed=true]');
  await p.mouse.click(784, 342);
  await p.waitForFunction(() => +document.querySelector('.stage').style.getPropertyValue('--flash') > 0.64);
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
  await p.locator('.audio').click();
  await p.waitForSelector('.audio[aria-pressed=false]');
  await press(795, 390);
  const held = await sampleTiger();
  assertMotion(idle, held, 'Hold to inspect the tiger');
  await p.mouse.move(453, 434, { steps: 9 });
  await p.waitForTimeout(380);
  assertMotion(held, await sampleTiger(), 'Drag to rotate');
  await p.mouse.up();
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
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
  await p.goto(site + 'index.html');
  await rendered();
  await checkMenu();
  await brake.focus();
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => +document.querySelector('.stage').style.getPropertyValue('--flash') > 0.64);
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
  await p.keyboard.down('Space');
  await p.waitForSelector('.darkroom .stage[data-macro]');
  await p.keyboard.up('Space');
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
  await press(192, 522);
  await p.mouse.up();
  await p.waitForFunction(() => !document.body.classList.contains('darkroom'));
  await p.locator('.contact-link').tap();
  await p.waitForFunction(() => document.querySelector('footer').getBoundingClientRect().top < innerHeight);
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
  console.log('Passed replay, skip, direct cut URL, 3D scrub, wind, interactive booking, and project rows.');
  console.log(
    'Passed introductory fire and name reveal, WebGL, press and spin, mobile interaction, scroll, selection, gestures, filters, listing, reload, case return, booking, sword, planet, car and Telegram section.',
  );
} finally {
  console.log('Errors', errors);
  await browser.close();
}
assert.deepEqual(errors, []);
