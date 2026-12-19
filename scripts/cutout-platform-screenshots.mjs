import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, statSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = '/opt/cursor/artifacts';

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.json': 'application/json'
};

function serve(req, res) {
  let path = req.url.split('?')[0];
  if (path === '/') path = '/index.html';
  const file = join(root, path.replace(/^\//, ''));
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}

const server = createServer(serve);
await new Promise(r => server.listen(8765, r));
const base = 'http://127.0.0.1:8765/prototypes/c-cutout.html';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

async function assertPlatform(page, want) {
  const plat = page.locator('.cp-platform-select');
  if (await plat.count() !== 1) throw new Error('Platform dropdown missing');
  if (await plat.locator('option').count() !== 3) throw new Error('Platform dropdown should have 3 options');
  const v = await plat.inputValue();
  if (v !== want) throw new Error(`Platform select expected "${want}", got "${v}"`);
}

await page.goto(base);
await page.waitForTimeout(1200);
await assertPlatform(page, 'lr');
await page.screenshot({ path: `${out}/verify-lr-cutout.png` });

await page.goto(`${base}?view=lr`);
await page.waitForTimeout(600);
await assertPlatform(page, 'lr');

await page.locator('.cp-platform-select').selectOption('web');
await page.waitForTimeout(900);
if (!page.url().includes('view=web')) throw new Error('Platform dropdown did not navigate to view=web');
await assertPlatform(page, 'web');

await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/verify-web-cutout-full.png`, fullPage: true });
await page.locator('#cp-limelight').scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/verify-web-limelight-wide.png` });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}?view=web#`);
await page.waitForTimeout(600);
await page.locator('#cp-limelight').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${out}/verify-web-cutout-narrow.png` });

await page.setViewportSize({ width: 1280, height: 900 });
await page.goto(`${base}?view=web`);
await page.waitForTimeout(500);
await page.locator('.cp-platform-select').selectOption('mobile');
await page.waitForTimeout(900);
if (!page.url().includes('view=app')) throw new Error('App view should use ?view=app in URL');
await assertPlatform(page, 'mobile');

await page.goto(`${base}?view=mobile&focus=limelight`);
await page.waitForTimeout(800);
await assertPlatform(page, 'mobile');
const sel = page.locator('.cp-title-select');
await sel.selectOption({ label: 'Baywatch' });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/verify-mobile-rest-baywatch.png` });

await sel.selectOption({ label: 'Milwaukee Mile 250' });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/verify-mobile-rest-sports.png` });

await sel.selectOption({ label: 'Doc' });
await page.waitForTimeout(400);
await page.locator('.cp-m-card-rest .cp-cta-primary[data-act="watch"]').click();
await page.waitForTimeout(2300);
await page.screenshot({ path: `${out}/verify-mobile-autoplay-03b.png` });

await browser.close();
server.close();
console.log('Screenshots saved to', out);