import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
const V = process.env.LIME_VER || 'specfix15';
fs.mkdirSync(OUT, { recursive: true });

const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];
const SHOTS = ['doc', 'baywatch', 'sports', 'bear'];

async function pick(page, key) {
  await page.evaluate((n) => window.TV.pick(n, 0), ORDER.indexOf(key));
  await page.waitForTimeout(500);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${ROOT}/prototypes/b-full-bleed.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });

for (const key of SHOTS) {
  await pick(page, key);
  await page.waitForTimeout(450);
  const file = `B-${key}-topfix.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  console.log('shot', file);
}

for (const key of ORDER) {
  if (SHOTS.includes(key)) continue;
  await pick(page, key);
  await page.waitForTimeout(300);
  console.log('audit ok', key);
}

await browser.close();
console.log('done —', OUT);