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
const PORT = 8791;
await new Promise(r => server.listen(PORT, r));
const base = `http://127.0.0.1:${PORT}/prototypes/c-cutout.html?view=web`;

const browser = await chromium.launch();
const page = await browser.newPage();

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
  await page.waitForTimeout(300);
}

async function shot(name, scroll = true) {
  if (scroll) await scrollToLimelight();
  else await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/${name}` });
}

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(base);
await page.waitForTimeout(900);

const defaultBp = await page.$eval('.cp-bp-btn.on', el => el.dataset.bp);
if (defaultBp !== '1920') throw new Error(`Expected default bp 1920+, got ${defaultBp}`);

await shot('verify-bp-1920-top.png', false);
await shot('verify-bp-1920-limelight.png');

for (const id of ['1280', '960', '600', '360']) {
  await setBp(id);
  await shot(`verify-bp-${id}-limelight.png`);
}

await browser.close();
server.close();
console.log('Saved 6 breakpoint verification screenshots to', out);