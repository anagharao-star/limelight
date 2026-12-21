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

async function clickShow(page, index) {
  const pills = page.locator('.review-bar [data-pick-name="0"]');
  await pills.nth(index).click().catch(async () => {
    await page.locator('.review-bar .pick button').nth(index).click();
  });
  await page.waitForTimeout(400);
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
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'verify-app-rest-baywatch.png'), fullPage: false });

  await clickSeg(page, 'll', 'v2');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'verify-app-v2-autoplay-baywatch.png'), fullPage: false });

  for (let i = 0; i < 2; i++) {
    await page.locator('button[data-pick="0"][data-pick-step="1"]').click();
  }
  await page.waitForTimeout(400);
  await clickSeg(page, 'll', 'v2');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'verify-app-v2-autoplay-doc.png'), fullPage: false });

  await clickSeg(page, 'size', 'max');
  await clickSeg(page, 'orientation', 'landscape');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, 'verify-app-max-landscape.png'), fullPage: false });

  await browser.close();
  console.log('Wrote 5 screenshots to', OUT);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});