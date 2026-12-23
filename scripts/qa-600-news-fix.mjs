#!/usr/bin/env node
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = '/opt/cursor/artifacts';
mkdirSync(out, { recursive: true });

const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4'
};

function startServer(port = 8796) {
  return new Promise(resolve => {
    const server = createServer((req, res) => {
      let path = (req.url || '/').split('?')[0];
      const file = join(root, path.replace(/^\//, ''));
      try {
        const data = readFileSync(file);
        res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });
    server.listen(port, () => resolve({ server, base: `http://127.0.0.1:${port}` }));
  });
}

async function measure(page) {
  return page.evaluate(async () => {
    const card = document.querySelector('.cp-w-narrow-card[data-show="news"]');
    const logo = card?.querySelector('.cp-m-title-logo');
    const meta = card?.querySelector('.cp-meta');
    const actions = card?.querySelector('.cp-m-actions');
    const cta = card?.querySelector('.cp-cta-primary');
    const body = card?.querySelector('.cp-w-portrait-body');
    const cr = card?.getBoundingClientRect();
    const cardCenterX = cr ? cr.left + cr.width / 2 : 0;

    let inkCenterX = null;
    if (logo && logo.complete) {
      const c = document.createElement('canvas');
      const w = logo.naturalWidth;
      const h = logo.naturalHeight;
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(logo, 0, 0);
      const d = ctx.getImageData(0, 0, w, h).data;
      let minx = w, maxx = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 10) {
            if (x < minx) minx = x;
            if (x > maxx) maxx = x;
          }
        }
      }
      const inkCxNat = (minx + maxx + 1) / 2;
      const lr = logo.getBoundingClientRect();
      const sx = lr.width / w;
      const inkLeft = lr.left + minx * sx;
      const inkRight = lr.left + (maxx + 1) * sx;
      inkCenterX = (inkLeft + inkRight) / 2;
    }

    const logoR = logo?.getBoundingClientRect();
    const metaR = meta?.getBoundingClientRect();
    const actionsR = actions?.getBoundingClientRect();
    const bodyCs = body ? getComputedStyle(body) : null;
    const bodyBottom = body && card
      ? card.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom
      : null;

    return {
      cardCenterX,
      inkCenterX,
      logoInkDeltaX: inkCenterX != null ? inkCenterX - cardCenterX : null,
      inkBottomToMetaTop: logoR && metaR ? metaR.top - logoR.bottom : null,
      inkBottomToCtaTop: logoR && actionsR ? actionsR.top - logoR.bottom : null,
      bodyBottom,
      ctaRadius: cta ? getComputedStyle(cta).borderRadius : null,
      ctaH: cta ? getComputedStyle(cta).height : null,
      cardRadius: card ? getComputedStyle(card).borderRadius : null,
      playing: card?.classList.contains('is-playing'),
      cutSrc: card?.querySelector('.cp-w-portrait-cut')?.getAttribute('src')?.split('/').pop(),
      plateSrc: card?.querySelector('.cp-w-portrait-bg')?.getAttribute('src')?.split('/').pop(),
      bodyGap: bodyCs ? parseFloat(bodyCs.rowGap) : null
    };
  });
}

const { server, base } = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 600, height: 1100 } });

await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=600&title=6&v=cutoutnews600`, { waitUntil: 'networkidle' });
await page.evaluate(async () => { await document.fonts.ready; });
await page.waitForSelector('.cp-w-narrow-card[data-show="news"]', { timeout: 15000 });
await page.waitForFunction(() => {
  const bg = document.querySelector('.cp-w-portrait-bg');
  return bg && bg.complete && bg.naturalWidth > 0;
}, { timeout: 15000 });
await page.evaluate(() => window.CutoutWeb?.scrollLimelightIntoView?.(36));
await page.waitForTimeout(600);

const cardBox = await page.locator('.cp-w-narrow-card[data-show="news"]').boundingBox();
if (cardBox) {
  await page.screenshot({
    path: join(out, 'qa-600-news-rest.png'),
    clip: { x: Math.max(0, cardBox.x - 24), y: Math.max(0, cardBox.y - 40), width: Math.min(600, cardBox.width + 48), height: cardBox.height + 56 }
  });
} else {
  await page.screenshot({ path: join(out, 'qa-600-news-rest.png') });
}

const rest = await measure(page);
console.log('REST', JSON.stringify(rest, null, 2));

await page.evaluate(() => window.CutoutWeb?.beginPlay?.());
await page.waitForTimeout(900);
await page.waitForSelector('.cp-w-narrow-card.is-playing', { timeout: 5000 });

if (cardBox) {
  const box2 = await page.locator('.cp-w-narrow-card[data-show="news"]').boundingBox();
  if (box2) {
    await page.screenshot({
      path: join(out, 'qa-600-news-autoplay.png'),
      clip: { x: Math.max(0, box2.x - 24), y: Math.max(0, box2.y - 40), width: Math.min(600, box2.width + 48), height: box2.height + 56 }
    });
  }
}

const autoplay = await measure(page);
console.log('AUTOPLAY', JSON.stringify(autoplay, null, 2));

await browser.close();
server.close();