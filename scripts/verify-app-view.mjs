import { chromium } from '@playwright/test';
import { mkdir } from 'fs/promises';
import path from 'path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765';
const OUT = '/opt/cursor/artifacts';
const pagePath = '/prototypes/c-cutout.html?view=app';

async function waitForApp(page) {
  await page.goto(`${BASE}${pagePath}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.phone-shell__viewport .app-feed');
}

async function clickSeg(page, seg, val) {
  await page.locator(`.cp-app-seg[data-app-seg="${seg}"] button[data-val="${val}"]`).click();
  await page.waitForTimeout(500);
}

async function advanceShow(page, steps = 1) {
  for (let i = 0; i < steps; i++) {
    await page.locator('button[data-pick="0"][data-pick-step="1"]').click();
    await page.waitForTimeout(350);
  }
}

async function setShowIndex(page, index) {
  const name = await page.locator('[data-pick-name="0"]').textContent();
  const target = await page.evaluate(idx => window.SHOWS[window.CUT_ORDER[idx]].title, index);
  let guard = 0;
  while (guard++ < 12) {
    const cur = await page.locator('[data-pick-name="0"]').textContent();
    if (cur && cur.trim() === target) break;
    await advanceShow(page, 1);
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();

  await waitForApp(page);
  await page.screenshot({ path: path.join(OUT, 'verify-app-top.png'), fullPage: false });

  await clickSeg(page, 'll', 'rest');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'verify-app-rest-baywatch.png'), fullPage: false });

  await clickSeg(page, 'll', 'v2');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'verify-app-v2-autoplay-baywatch.png'), fullPage: false });

  await setShowIndex(page, 2);
  await clickSeg(page, 'll', 'rest');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'verify-app-rest-doc.png'), fullPage: false });

  await browser.close();
  console.log('Wrote verification screenshots to', OUT);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});