import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
fs.mkdirSync(OUT, { recursive: true });

const CUT_ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

async function pickBaywatch(page) {
  await page.evaluate((n) => window.TV.pick(n, 0), CUT_ORDER.indexOf('baywatch'));
  await page.waitForTimeout(500);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

for (const [proto, url] of [
  ['A', '/prototypes/a-showcase.html'],
  ['B', '/prototypes/b-full-bleed.html'],
  ['C', '/prototypes/c-cutout.html']
]) {
  const page = await ctx.newPage();
  await page.goto(`${ROOT}${url}`, { waitUntil: 'networkidle', timeout: 60000 });
  const layout = await page.evaluate(() => ({
    noTopShelf: !document.querySelector('[data-section="shelf-top"]'),
    heroTy: document.querySelector('.page')?.style.transform || ''
  }));
  console.log(`${proto} layout`, layout);
  await pickBaywatch(page);
  await page.screenshot({ path: path.join(OUT, `${proto}-baywatch.png`) });
  console.log('shot', `${proto}-baywatch.png`);
  if (proto === 'C') {
    await page.evaluate(() => TV.focusById('cta-1', 'script'));
    await page.waitForTimeout(3200);
    await page.screenshot({ path: path.join(OUT, 'C-baywatch-autoplay.png') });
    console.log('shot C-baywatch-autoplay.png');
  }
  await page.close();
}

await browser.close();
console.log('done —', OUT);