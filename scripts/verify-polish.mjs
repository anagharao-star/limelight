import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
const V = process.env.LIME_VER || 'specfix13';
fs.mkdirSync(OUT, { recursive: true });

const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

async function pick(page, key) {
  await page.evaluate((n) => window.TV.pick(n, 0), ORDER.indexOf(key));
  await page.waitForTimeout(500);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

const pageC = await ctx.newPage();
await pageC.goto(`${ROOT}/prototypes/c-cutout.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });
for (const key of ['baywatch', 'doc']) {
  await pick(pageC, key);
  await pageC.waitForTimeout(450);
  await pageC.screenshot({ path: path.join(OUT, `C-${key}-polish.png`) });
  console.log('shot', `C-${key}-polish.png`);
}
await pageC.close();

const pageB = await ctx.newPage();
await pageB.goto(`${ROOT}/prototypes/b-full-bleed.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });
for (const key of ['baywatch', 'sports']) {
  await pick(pageB, key);
  await pageB.waitForTimeout(450);
  await pageB.screenshot({ path: path.join(OUT, `B-${key}-polish.png`) });
  console.log('shot', `B-${key}-polish.png`);
}
await pageB.close();

const pageA = await ctx.newPage();
await pageA.goto(`${ROOT}/prototypes/a-showcase.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });
await pick(pageA, 'baywatch');
await pageA.evaluate(() => {
  TV.focusById('cta-1', 'script');
  TV.openPlayer(SHOWS.baywatch);
});
await pageA.waitForTimeout(700);
await pageA.screenshot({ path: path.join(OUT, 'A-player-white.png') });
console.log('shot', 'A-player-white.png');
await pageA.close();

await browser.close();
console.log('done —', OUT);