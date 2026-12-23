#!/usr/bin/env node
/** Bear Grylls Mobile App rest + autoplay QA (horizontal clip + head breakout). */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = '/opt/cursor/artifacts';
mkdirSync(out, { recursive: true });
const V = 'anaghapolish14';

const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.json': 'application/json'
};

function startServer(port = 8814) {
  return new Promise(resolve => {
    const server = createServer((req, res) => {
      const path = (req.url || '/').split('?')[0];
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

async function scrollAppSlot(page) {
  await page.evaluate(() => {
    const slot = document.querySelector('.app-ll-slot');
    const feed = document.querySelector('.app-feed');
    if (slot && feed) feed.scrollTop = Math.max(0, slot.offsetTop - 28);
  });
  await page.waitForTimeout(400);
}

async function bearShot(page, base, png, { v2 = false } = {}) {
  const state = v2 ? '&state=v2' : '';
  await page.setViewportSize({ width: 440, height: 956 });
  await page.goto(`${base}/prototypes/c-cutout.html?view=app&bp=360&title=3${state}&v=${V}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.app-ll-card[data-show="bear"]', { timeout: 15000 });
  await page.waitForTimeout(v2 ? 1100 : 900);
  if (v2) {
    await page.waitForFunction(
      () => document.querySelector('.app-ll-card')?.dataset.state === 'v2',
      { timeout: 8000 }
    );
    await page.waitForTimeout(500);
  }
  await scrollAppSlot(page);

  const metrics = await page.evaluate(() => {
    const card = document.querySelector('.app-ll-card');
    const cutWin = document.querySelector('.app-ll-card > .app-ll-portrait-cutout-window');
    const cut = cutWin?.querySelector('.app-ll-cutout');
    const glow = document.querySelector('.app-ll-glow-outer');
    const rim = document.querySelector('.app-ll-glow-rim');
    const cr = card?.getBoundingClientRect();
    const cutR = cut?.getBoundingClientRect();
    const winSt = cutWin ? getComputedStyle(cutWin) : null;
    const checkYs = cr ? [cr.top + 60, cr.top + 120, cr.top + 180] : [];
    let visibleSpillL = false;
    let visibleSpillR = false;
    for (const y of checkYs) {
      const leftEl = document.elementFromPoint(cr.left - 5, y);
      const rightEl = document.elementFromPoint(cr.right + 5, y);
      if (leftEl && cut && (leftEl === cut || cut.contains(leftEl))) visibleSpillL = true;
      if (rightEl && cut && (rightEl === cut || cut.contains(rightEl))) visibleSpillR = true;
    }
    return {
      headAboveCard: cr && cutR ? +(cr.top - cutR.top).toFixed(2) : null,
      visibleSpillLeft: visibleSpillL,
      visibleSpillRight: visibleSpillR,
      clipPath: winSt?.clipPath || null,
      cutoutOpacity: winSt ? parseFloat(winSt.opacity) : null,
      glowOpacity: glow ? parseFloat(getComputedStyle(glow).opacity) : null,
      rimOpacity: rim ? parseFloat(getComputedStyle(rim).opacity) : null,
      state: card?.dataset.state
    };
  });

  const clip = await page.evaluate(() => {
    const slot = document.querySelector('.app-ll-slot');
    const card = document.querySelector('.app-ll-card');
    const cut = document.querySelector('.app-ll-cutout');
    const boxes = [slot, card, cut].filter(Boolean).map(el => el.getBoundingClientRect());
    const x = Math.max(0, Math.min(...boxes.map(b => b.left)) - 12);
    const y = Math.max(0, Math.min(...boxes.map(b => b.top)) - 48);
    const right = Math.min(window.innerWidth, Math.max(...boxes.map(b => b.right)) + 12);
    const bottom = Math.min(window.innerHeight, Math.max(...boxes.map(b => b.bottom)) + 24);
    return { x, y, width: right - x, height: bottom - y };
  });

  await page.screenshot({ path: join(out, png), clip });
  return { ...metrics, png };
}

const { server, base } = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage();

const rest = await bearShot(page, base, 'qa-app-bear-rest.png');
const autoplay = await bearShot(page, base, 'qa-app-bear-autoplay.png', { v2: true });

const report = { rest, autoplay };
writeFileSync(join(out, 'qa-app-bear-cutout-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

if (rest.visibleSpillLeft || rest.visibleSpillRight) {
  console.error('FAIL: visible horizontal cutout spill on rest');
  process.exitCode = 1;
}
if (rest.headAboveCard != null && rest.headAboveCard < 8) {
  console.error('FAIL: head breakout too small above card top');
  process.exitCode = 1;
}

await browser.close();
server.close();