#!/usr/bin/env node
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';
const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];
const V = 'anaghapolish6';

const server = createServer(async (req, res) => {
  const fp = join(ROOT, decodeURIComponent((req.url?.split('?')[0]) || '/'));
  try { res.end(await readFile(fp)); } catch { res.writeHead(404); res.end(); }
});

async function shot(page, name, sel = '.cp-w-narrow-card, .app-ll-card, .cu-win') {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(300);
  const box = await el.boundingBox().catch(() => null);
  const path = join(ART, name);
  if (box) await page.screenshot({ path, clip: box });
  else await page.screenshot({ path });
  return path;
}

async function inkGap(page) {
  return page.evaluate(() => {
    const logo = document.querySelector('.cp-m-title-logo, .app-ll-logo');
    const actions = document.querySelector('.cp-m-actions, .app-ll-ctas');
    if (!logo || !actions || !window.CutoutPlatformData?.logoInkBottom) return null;
    const D = window.CutoutPlatformData;
    const rect = logo.getBoundingClientRect();
    const act = actions.getBoundingClientRect();
    const inkInParent = D.logoInkBottom(logo) - logo.offsetTop;
    return Math.round((act.top - (rect.top + inkInParent)) * 10) / 10;
  });
}

async function main() {
  await mkdir(ART, { recursive: true });
  await new Promise(r => server.listen(4298, r));
  const base = 'http://127.0.0.1:4298';
  const browser = await chromium.launch();
  const measures = [];

  const webShots = [
    ['600', 'bear', 3], ['600', 'sports', 5],
    ['360', 'bear', 3], ['360', 'sports', 5], ['360', 'news', 6]
  ];
  for (const [bp, show, idx] of webShots) {
    for (const mode of ['rest', 'autoplay']) {
      if (mode === 'rest' && !['bear', 'sports'].includes(show)) continue;
      const vw = bp === '600' ? 600 : 360;
      const page = await browser.newPage({ viewport: { width: vw, height: 1200 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=${idx}&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.evaluate(() => { window.CutoutWeb?.setViewportAutoplayEnabled?.(false); window.CutoutWeb?.resetPlay?.(); });
      if (mode === 'autoplay') {
        await page.evaluate(() => window.CutoutWeb?.beginPlay?.());
        await page.waitForTimeout(950);
      } else await page.waitForTimeout(400);
      const file = `qa-${bp}-${show}-${mode}.png`;
      await shot(page, file);
      if (mode === 'autoplay') {
        const gap = await inkGap(page);
        measures.push({ bp, show, mode, gap });
        console.log(file, 'inkGap', gap);
      }
      await page.close();
    }
  }

  const mobileShows = [['doc', 2], ['bear', 3], ['sports', 5], ['news', 6]];
  for (const [show, idx] of mobileShows) {
    for (const mode of ['rest', 'autoplay']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=${idx}&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.evaluate(m => window.AppCutout?.setLimelightState(m === 'autoplay' ? 'v2' : 'rest'), mode);
      await page.waitForTimeout(mode === 'autoplay' ? 1000 : 450);
      const file = `qa-mobile-${show}-${mode}.png`;
      await shot(page, file, '.app-ll-card');
      if (mode === 'autoplay') {
        const gap = await inkGap(page);
        measures.push({ mobile: show, mode, gap });
        console.log(file, 'inkGap', gap);
      }
      await page.close();
    }
  }

  for (const [file, view, sel] of [
    ['qa-lr-doc-rest.png', 'lr&title=2', '.cu-win'],
    ['qa-web-1280-doc-rest.png', 'web&bp=1280&title=2', '.cp-w-wide']
  ]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 2 });
    await page.goto(`${base}/prototypes/c-cutout.html?view=${view}&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForTimeout(500);
    await shot(page, file, sel);
    await page.close();
  }

  await browser.close();
  server.close();
  console.log('MEASURES', JSON.stringify(measures, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });