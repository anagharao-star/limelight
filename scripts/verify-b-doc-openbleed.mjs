import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ROOT = process.env.LIME_ROOT || 'http://127.0.0.1:8766';
const OUT = process.env.LIME_SHOTS || '/opt/cursor/artifacts/limelight-verify';
const V = process.env.LIME_VER || 'specfix20';
fs.mkdirSync(OUT, { recursive: true });

const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${ROOT}/prototypes/b-full-bleed.html?v=${V}`, { waitUntil: 'networkidle', timeout: 60000 });
await page.evaluate((n) => window.TV.pick(n, 0), ORDER.indexOf('doc'));
await page.waitForTimeout(600);
const file = 'B-doc-openbleed.png';
await page.screenshot({ path: path.join(OUT, file) });
console.log('shot', file, '—', OUT);
await browser.close();