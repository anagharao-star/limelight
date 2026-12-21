#!/usr/bin/env node
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function startServer(port = 4177) {
  return new Promise(resolve => {
    const server = createServer(async (req, res) => {
      try {
        let url = req.url?.split('?')[0] || '/';
        if (url === '/') url = '/prototypes/c-cutout.html';
        const filePath = join(ROOT, decodeURIComponent(url));
        const data = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });
    server.listen(port, () => resolve({ server, base: `http://127.0.0.1:${port}` }));
  });
}

const SHOTS = [
  { file: 'verify-web-1920-baywatch.png', url: 'view=web&bp=1920&title=0' },
  { file: 'verify-web-1280-baywatch.png', url: 'view=web&bp=1280&title=0' },
  { file: 'verify-web-960-baywatch.png', url: 'view=web&bp=960&title=0' },
  { file: 'verify-web-600-baywatch.png', url: 'view=web&bp=600&title=0' },
  { file: 'verify-web-600-doc.png', url: 'view=web&bp=600&title=2' },
  { file: 'verify-web-360-baywatch.png', url: 'view=web&bp=360&title=0' },
  { file: 'verify-web-360-autoplay.png', url: 'view=web&bp=360&title=0', autoplay: true },
  { file: 'verify-app-rest-baywatch.png', url: 'view=app&title=0&state=rest' },
  { file: 'verify-app-rest-doc.png', url: 'view=app&title=2&state=rest' },
  { file: 'verify-app-rest-murder.png', url: 'view=app&title=1&state=rest' },
  { file: 'verify-app-v2-baywatch.png', url: 'view=app&title=0&state=v2' },
  { file: 'verify-app-v2-doc.png', url: 'view=app&title=2&state=v2' }
];

async function pickTitle(page, idx) {
  await page.evaluate(i => {
    if (window.CutoutPlatform) window.CutoutPlatform.setShowIdx(i);
    else if (window.CutoutWeb) window.CutoutWeb.setShow(i);
    else if (window.AppCutout) window.AppCutout.setShow(i);
  }, idx);
  await page.waitForTimeout(500);
}

async function main() {
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  const errors = [];

  try {
    for (const shot of SHOTS) {
      let vw = 1280;
      if (shot.url.includes('view=app')) vw = 480;
      else if (shot.url.includes('bp=1920')) vw = 1920;
      else if (shot.url.includes('bp=1280')) vw = 1280;
      else if (shot.url.includes('bp=960')) vw = 960;
      else if (shot.url.includes('bp=600')) vw = 600;
      else if (shot.url.includes('bp=360')) vw = 360;
      const vh = shot.url.includes('view=app') ? 920 : (vw >= 1920 ? 1500 : 1200);
      const page = await browser.newPage({ viewport: { width: vw, height: vh } });
      const consoleErr = [];
      page.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text()); });
      page.on('pageerror', e => consoleErr.push(String(e)));

      const q = `${shot.url}&v=parity30`;
      await page.goto(`${base}/prototypes/c-cutout.html?${q}`, { waitUntil: 'networkidle', timeout: 120000 });

      const titleMatch = shot.url.match(/title=(\d+)/);
      if (titleMatch) await pickTitle(page, Number(titleMatch[1]));

      if (shot.url.includes('view=app')) {
        await page.waitForTimeout(600);
        if (shot.url.includes('state=v2')) {
          const v2Btn = page.locator('.cp-app-seg button').filter({ hasText: 'Video v2' });
          if (await v2Btn.count()) await v2Btn.click();
          await page.waitForTimeout(1200);
        } else if (shot.url.includes('state=rest')) {
          const restBtn = page.locator('.cp-app-seg button').filter({ hasText: 'Rest' });
          if (await restBtn.count()) await restBtn.click();
        }
      }

      if (shot.autoplay) {
        await page.waitForTimeout(2000);
      } else {
        await page.waitForTimeout(800);
      }

      const broken = await page.evaluate(() =>
        [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)
      );
      if (broken.length) errors.push(`${shot.file} broken images: ${broken.join(', ')}`);
      if (consoleErr.length) errors.push(`${shot.file} console: ${consoleErr.join(' | ')}`);

      await page.screenshot({ path: join(ART, shot.file), fullPage: true });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('All screenshots saved to', ART);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});