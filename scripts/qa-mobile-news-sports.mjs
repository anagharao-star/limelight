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
const V = 'anaghapolish7';

const server = createServer(async (req, res) => {
  const fp = join(ROOT, decodeURIComponent((req.url?.split('?')[0]) || '/'));
  try { res.end(await readFile(fp)); } catch { res.writeHead(404); res.end(); }
});

async function shot(page, name) {
  const el = page.locator('.app-ll-card').first();
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(350);
  const box = await el.boundingBox();
  const path = join(ART, name);
  await page.screenshot({ path, clip: box || undefined });
  return path;
}

async function inkGap(page) {
  return page.evaluate(() => {
    const D = window.CutoutPlatformData;
    const logo = document.querySelector('.app-ll-logo');
    const actions = document.querySelector('.app-ll-ctas');
    if (!logo || !actions) return null;
    const lr = logo.getBoundingClientRect();
    const ar = actions.getBoundingClientRect();
    const ink = D.logoInkBottom(logo) - logo.offsetTop;
    return Math.round((ar.top - (lr.top + ink)) * 10) / 10;
  });
}

async function main() {
  await mkdir(ART, { recursive: true });
  await new Promise(r => server.listen(4297, r));
  const base = 'http://127.0.0.1:4297';
  const browser = await chromium.launch();

  for (const [show, idx, mode] of [
    ['news', 6, 'rest'],
    ['news', 6, 'autoplay'],
    ['sports', 5, 'rest'],
    ['sports', 5, 'autoplay']
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=${idx}&v=${V}`, {
      waitUntil: 'networkidle',
      timeout: 120000
    });
    await page.evaluate(m => window.AppCutout?.setLimelightState(m === 'autoplay' ? 'v2' : 'rest'), mode);
    await page.waitForTimeout(mode === 'autoplay' ? 1200 : 450);
    const file = `qa-mobile-${show}-${mode}.png`;
    await shot(page, file);
    if (mode === 'autoplay') {
      console.log(file, 'inkGap', await inkGap(page));
    } else {
      const fox = await page.locator('.app-ll-meta .cp-fox').count();
      console.log(file, 'foxBadge', show === 'sports' ? fox > 0 : 'n/a');
    }
    await page.close();
  }

  await browser.close();
  server.close();
}

main().catch(e => { console.error(e); process.exit(1); });