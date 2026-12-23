#!/usr/bin/env node
/** Web 360 placement/glow + Mobile App breakout cutout verification */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = '/opt/cursor/artifacts';
mkdirSync(out, { recursive: true });
const V = 'anaghapolish9';

const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.json': 'application/json'
};

function startServer(port = 8801) {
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

const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

async function web360ContextShot(page, key, base) {
  const idx = ORDER.indexOf(key);
  await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=360&title=${idx}&v=${V}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.cp-w-narrow-card', { timeout: 15000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    window.CutoutWeb?.setViewportAutoplayEnabled?.(false);
    window.CutoutWeb?.resetPlay?.();
    window.CutoutWeb?.scrollLimelightIntoView?.();
  });
  await page.waitForTimeout(500);

  const m = await page.evaluate(() => {
    const card = document.querySelector('.cp-w-narrow-card');
    const glow = document.querySelector('.cp-w-narrow-glow-fill');
    const topSlice = document.querySelector('.cp-w-slice--top');
    const below = document.querySelector('.cp-w-slice--bottom:not([hidden])');
    const cut = document.querySelector('.cp-w-portrait-cut');
    const cr = card?.getBoundingClientRect();
    const gr = glow?.parentElement?.getBoundingClientRect();
    const tr = topSlice?.getBoundingClientRect();
    const br = below?.getBoundingClientRect();
    const cutR = cut?.getBoundingClientRect();
    const fillSt = glow ? getComputedStyle(glow) : null;
    const cardBottom = Math.max(cr?.bottom || 0, gr?.bottom || 0);
    return {
      show: card?.dataset.show,
      cardBottom,
      gameRecapsTop: br?.top,
      clearanceBelow: br ? br.top - cardBottom : null,
      cutoutTop: cutR?.top,
      topCarouselBottom: tr?.bottom,
      clearanceAbove: cutR && tr ? cutR.top - tr.bottom : null,
      glowOpacity: fillSt?.opacity,
      glowBlur: fillSt?.filter
    };
  });

  const clip = await page.evaluate(() => {
    const topSlice = document.querySelector('.cp-w-slice--top');
    const below = document.querySelector('.cp-w-slice--bottom:not([hidden])');
    const card = document.querySelector('.cp-w-narrow-card');
    const boxes = [topSlice, card, below].filter(Boolean).map(el => el.getBoundingClientRect());
    const x = Math.max(0, Math.min(...boxes.map(b => b.left)) - 8);
    const y = Math.max(0, Math.min(...boxes.map(b => b.top)) - 12);
    const right = Math.min(window.innerWidth, Math.max(...boxes.map(b => b.right)) + 8);
    const bottom = Math.min(window.innerHeight, Math.max(...boxes.map(b => b.bottom)) + 20);
    return { x, y, width: right - x, height: bottom - y };
  });

  const png = `qa-web-360-context-${key}-rest.png`;
  await page.screenshot({ path: join(out, png), clip });
  return { ...m, png };
}

async function appContextShot(page, key, base) {
  const idx = ORDER.indexOf(key);
  await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=${idx}&v=${V}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.app-ll-card', { timeout: 15000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const slot = document.querySelector('.app-ll-slot');
    const card = document.querySelector('.app-ll-card');
    if (slot && card) {
      const r = card.getBoundingClientRect();
      const feed = document.querySelector('.app-feed');
      if (feed) feed.scrollTop = Math.max(0, slot.offsetTop - 28);
    }
  });
  await page.waitForTimeout(400);

  const m = await page.evaluate(() => {
    const card = document.querySelector('.app-ll-card');
    const cut = document.querySelector('.app-ll-card > .app-ll-portrait-cutout-window .app-ll-cutout');
    const plateCut = document.querySelector('.app-ll-portrait-plate .app-ll-cutout');
    const cr = card?.getBoundingClientRect();
    const cutR = cut?.getBoundingClientRect();
    const rise = parseFloat(getComputedStyle(card).getPropertyValue('--cp-cut-rise')) || 83;
    return {
      show: card?.dataset.show,
      cardTop: cr?.top,
      cutoutTop: cutR?.top,
      headAboveCard: cr && cutR ? cr.top - cutR.top : null,
      cutRise: rise,
      cardLevelCutout: !!cut,
      plateCutout: !!plateCut,
      breakoutPx: cr && cutR ? cr.top - cutR.top : 0
    };
  });

  const clip = await page.evaluate(() => {
    const slot = document.querySelector('.app-ll-slot');
    const cut = document.querySelector('.app-ll-cutout');
    const card = document.querySelector('.app-ll-card');
    const boxes = [slot, card, cut].filter(Boolean).map(el => el.getBoundingClientRect());
    const x = Math.max(0, Math.min(...boxes.map(b => b.left)) - 12);
    const y = Math.max(0, Math.min(...boxes.map(b => b.top)) - 48);
    const right = Math.min(window.innerWidth, Math.max(...boxes.map(b => b.right)) + 12);
    const bottom = Math.min(window.innerHeight, Math.max(...boxes.map(b => b.bottom)) + 24);
    return { x, y, width: right - x, height: bottom - y };
  });

  const png = `qa-app-cutout-context-${key}-rest.png`;
  await page.screenshot({ path: join(out, png), clip });
  return { ...m, png };
}

const { server, base } = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage();

const report = { web360: [], app: [] };

await page.setViewportSize({ width: 360, height: 780 });
for (const key of ['doc', 'bear', 'sports']) {
  report.web360.push(await web360ContextShot(page, key, base));
}

await page.setViewportSize({ width: 440, height: 956 });
for (const key of ['doc', 'bear', 'sports']) {
  report.app.push(await appContextShot(page, key, base));
}

writeFileSync(join(out, 'qa-anagha-web360-app-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

await browser.close();
server.close();