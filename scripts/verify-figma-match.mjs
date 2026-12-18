import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
const V = process.env.LIME_VER || 'specfix11';
fs.mkdirSync(OUT, { recursive: true });

const CUT = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];
async function pickShow(page, key) {
  await page.evaluate((n) => window.TV.pick(n, 0), CUT.indexOf(key));
  await page.waitForTimeout(500);
}

async function focusCta(page) {
  await page.evaluate(() => TV.focusById('cta-1', 'script'));
  await page.waitForTimeout(200);
}

const shots = [
  { id: 'A-baywatch-figma-match', page: 'a', key: 'baywatch', bleed: false, autoplay: false },
  { id: 'B-baywatch-figma-match', page: 'b', key: 'baywatch', bleed: true },
  { id: 'B-doc-figma-match', page: 'b', key: 'doc', bleed: true },
  { id: 'C-baywatch-figma-match', page: 'c', key: 'baywatch', bleed: false },
  { id: 'C-doc-figma-match', page: 'c', key: 'doc', bleed: false },
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

const pageA = await ctx.newPage();
await pageA.goto(`${ROOT}/prototypes/a-showcase.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });
const pageB = await ctx.newPage();
await pageB.goto(`${ROOT}/prototypes/b-full-bleed.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });
const pageC = await ctx.newPage();
await pageC.goto(`${ROOT}/prototypes/c-cutout.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });

for (const s of shots) {
  const page = s.page === 'a' ? pageA : s.page === 'b' ? pageB : pageC;
  await pickShow(page, s.key);
  if (s.autoplay) {
    await focusCta(page);
    await page.waitForTimeout(3600);
  } else {
    await page.waitForTimeout(450);
  }
  const file = `${s.id}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  console.log('shot', file);
}

await browser.close();
console.log('done —', OUT);