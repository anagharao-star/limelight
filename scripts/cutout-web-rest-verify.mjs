import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync } from 'fs';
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
const PORT = 8793;
await new Promise(r => server.listen(PORT, r));
const base = `http://127.0.0.1:${PORT}/prototypes/c-cutout.html`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

async function scrollToLimelight() {
  await page.evaluate(() => {
    const slot = document.querySelector('.cp-w-slot');
    if (!slot) return;
    const r = slot.getBoundingClientRect();
    const target = r.top + window.scrollY - (window.innerHeight - r.height) * 0.42;
    window.scrollTo({ top: Math.max(0, target), behavior: 'instant' });
  });
  await page.waitForTimeout(450);
}

async function setBp(id) {
  await page.click(`.cp-bp-btn[data-bp="${id}"]`);
  await page.waitForFunction(
    bp => document.querySelector('.cp-w-scene')?.dataset.bp === bp
      && document.querySelector('.cp-w-bg')?.complete,
    id,
    { timeout: 8000 }
  );
  await page.waitForTimeout(400);
}

async function shot(name, scroll = true) {
  if (scroll) await scrollToLimelight();
  else await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/${name}` });
}

await page.goto(`${base}?view=web&v=cutoutwm20`);
await page.waitForTimeout(1000);

for (const id of ['1920', '1280', '600', '360']) {
  if (id !== '1920') await setBp(id);
  await shot(`verify-${id}-rest.png`);
}

await setBp('360');
const card = page.locator('.cp-w-narrow-card');
await card.hover();
await page.waitForTimeout(1200);
await shot('verify-360-hover.png');

await page.goto(`${base}?v=specfix15`);
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/verify-lr-rest.png` });

await browser.close();
server.close();
console.log('Saved verification screenshots to', out);