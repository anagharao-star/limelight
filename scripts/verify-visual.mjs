import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
fs.mkdirSync(OUT, { recursive: true });

const CUT_ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

async function shot(page, file, label) {
  await page.screenshot({ path: path.join(OUT, file) });
  console.log('shot', label);
}

async function pickShow(page, key) {
  await page.evaluate((n) => window.TV.pick(n, 0), CUT_ORDER.indexOf(key));
  await page.waitForTimeout(450);
}

async function focusCta(page) {
  await page.evaluate(() => TV.focusById('cta-1', 'script'));
  await page.waitForTimeout(350);
}

async function logoCtaGapA(page) {
  return page.evaluate(() => {
    const card = document.querySelector('.ll');
    const lb = card?.querySelector('.ll-logobox');
    const ctas = card?.querySelector('.ll-ctas');
    if (!card || !lb || !ctas) return null;
    return ctas.getBoundingClientRect().top - lb.getBoundingClientRect().bottom;
  });
}

async function logoCtaGapC(page) {
  return page.evaluate(() => {
    const lock = document.querySelector('.cu-lock');
    const lb = lock?.querySelector('.cu-logobox');
    const ctas = lock?.querySelector('.cu-ctas');
    if (!lb || !ctas) return null;
    return ctas.getBoundingClientRect().top - lb.getBoundingClientRect().bottom;
  });
}

async function cutoutBarGap(page) {
  return page.evaluate(() => {
    const win = document.querySelector('.cu-win');
    const art = document.querySelector('.cu-art');
    if (!win || !art) return null;
    const wr = win.getBoundingClientRect();
    const ar = art.getBoundingClientRect();
    return { gapL: ar.left - wr.left, gapR: wr.right - ar.right };
  });
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

const pageA = await ctx.newPage();
await pageA.goto(`${ROOT}/prototypes/a-showcase.html`, { waitUntil: 'networkidle', timeout: 60000 });
for (const key of ['baywatch', 'doc', 'bear', 'sports', 'news']) {
  await pickShow(pageA, key);
  await shot(pageA, `A-${key}-rest.png`, `A ${key} rest`);
  await focusCta(pageA);
  await pageA.waitForTimeout(2600);
  const gap = await logoCtaGapA(pageA);
  console.log(`A ${key} autoplay logo-cta gap (px, want > 8):`, gap);
  await shot(pageA, `A-${key}-autoplay.png`, `A ${key} autoplay`);
  await pageA.evaluate(() => { document.querySelector('.ll')?.classList.remove('playing'); });
  await pageA.evaluate(() => TV.focusById('nav-home', 'script'));
  await pageA.waitForTimeout(300);
}
await pageA.close();

const pageB = await ctx.newPage();
await pageB.goto(`${ROOT}/prototypes/b-full-bleed.html`, { waitUntil: 'networkidle' });
for (const key of ['baywatch', 'doc', 'bear', 'sports', 'news']) {
  await pickShow(pageB, key);
  await shot(pageB, `B-${key}-rest.png`, `B ${key} rest`);
}
await pageB.close();

const pageC = await ctx.newPage();
await pageC.goto(`${ROOT}/prototypes/c-cutout.html`, { waitUntil: 'networkidle' });
for (const key of CUT_ORDER) {
  await pickShow(pageC, key);
  const restGap = await cutoutBarGap(pageC);
  console.log(`C ${key} rest bar gaps (px, want < 3):`, restGap);
  await shot(pageC, `C-${key}-rest.png`, `C ${key} rest`);
  await focusCta(pageC);
  await pageC.waitForTimeout(3300);
  const logoGap = await logoCtaGapC(pageC);
  console.log(`C ${key} autoplay logo-cta gap (px, want > 12):`, logoGap);
  const playGap = await cutoutBarGap(pageC);
  console.log(`C ${key} autoplay bar gaps:`, playGap);
  await shot(pageC, `C-${key}-autoplay.png`, `C ${key} autoplay`);
  await pageC.keyboard.press('Escape');
  await pageC.waitForTimeout(600);
}
await pageC.close();

await browser.close();
console.log('done —', OUT);