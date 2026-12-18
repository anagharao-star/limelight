import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
fs.mkdirSync(OUT, { recursive: true });

const CUT = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

async function pick(page, key) {
  await page.evaluate((n) => window.TV.pick(n, 0), CUT.indexOf(key));
  await page.waitForTimeout(500);
}

async function focusCta(page) {
  await page.evaluate(() => TV.focusById('cta-1', 'script'));
  await page.waitForTimeout(200);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

const pageA = await ctx.newPage();
await pageA.goto(`${ROOT}/prototypes/a-showcase.html?v=specfix10`, { waitUntil: 'networkidle', timeout: 60000 });
for (const key of ['baywatch', 'doc']) {
  await pick(pageA, key);
  await focusCta(pageA);
  await pageA.waitForTimeout(3600);
  await pageA.screenshot({ path: path.join(OUT, `A-${key}-autoplay.png`) });
  console.log('shot', `A-${key}-autoplay.png`);
  await pageA.evaluate(() => { document.querySelector('.ll')?.classList.remove('playing'); TV.focusById('nav-home', 'script'); });
  await pageA.waitForTimeout(300);
}
await pageA.close();

const pageB = await ctx.newPage();
await pageB.goto(`${ROOT}/prototypes/b-full-bleed.html?v=specfix10`, { waitUntil: 'networkidle' });
for (const key of ['baywatch', 'doc', 'sports']) {
  await pick(pageB, key);
  await pageB.waitForTimeout(450);
  await pageB.screenshot({ path: path.join(OUT, `B-${key}.png`) });
  console.log('shot', `B-${key}.png`);
}
await pageB.close();

const pageC = await ctx.newPage();
await pageC.goto(`${ROOT}/prototypes/c-cutout.html?v=specfix10`, { waitUntil: 'networkidle' });
for (const key of ['baywatch', 'doc']) {
  await pick(pageC, key);
  await pageC.waitForTimeout(450);
  await pageC.screenshot({ path: path.join(OUT, `C-${key}.png`) });
  console.log('shot', `C-${key}.png`);
}
await pageC.close();

await browser.close();
console.log('done —', OUT);