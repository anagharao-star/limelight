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
const base = `http://127.0.0.1:${PORT}/prototypes/c-cutout.html`;

const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(name, url, viewport, scrollToSlot = true) {
  await page.setViewportSize(viewport);
  await page.goto(url);
  await page.waitForTimeout(1000);
  if (await page.locator('.cp-alt-bar').count()) throw new Error('cp-alt-bar should be removed');
  if (scrollToSlot) {
    await page.evaluate(() => {
      const slot = document.querySelector('.cp-w-slot');
      if (!slot) return;
      const r = slot.getBoundingClientRect();
      const target = r.top + window.scrollY - (window.innerHeight - r.height) * 0.42;
      window.scrollTo({ top: Math.max(0, target), behavior: 'instant' });
    });
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: `${out}/${name}` });
}

const web = `${base}?view=web`;
await shot('verify-web-1440-top.png', web, { width: 1440, height: 900 }, false);
await shot('verify-web-1440-limelight.png', web, { width: 1440, height: 900 });
await shot('verify-web-1920-limelight.png', web, { width: 1920, height: 1080 });
await shot('verify-web-1080-limelight.png', web, { width: 1080, height: 900 });
await shot('verify-web-720-limelight.png', web, { width: 720, height: 900 });
await shot('verify-web-430-limelight.png', web, { width: 430, height: 900 });

await browser.close();
server.close();
console.log('Saved 6 web verification screenshots to', out);