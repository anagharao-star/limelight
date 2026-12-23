#!/usr/bin/env node
/** Web 600/360 placement, Mobile App News/Sports parity, autoplay glow QA */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = '/opt/cursor/artifacts';
mkdirSync(out, { recursive: true });
const V = 'anaghapolish12';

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

async function scrollWebLimelight(page) {
  await page.evaluate(() => {
    window.CutoutWeb?.setViewportAutoplayEnabled?.(false);
    window.CutoutWeb?.resetPlay?.();
    window.CutoutWeb?.scrollLimelightIntoView?.();
  });
  await page.waitForTimeout(500);
}

async function contextClip(page) {
  return page.evaluate(() => {
    const topSlice = document.querySelector('.cp-w-slice--top');
    const below = document.querySelector('.cp-w-slice--bottom:not([hidden])');
    const card = document.querySelector('.cp-w-narrow-card, .cp-w-wide');
    const boxes = [topSlice, card, below].filter(Boolean).map(el => el.getBoundingClientRect());
    const x = Math.max(0, Math.min(...boxes.map(b => b.left)) - 8);
    const y = Math.max(0, Math.min(...boxes.map(b => b.top)) - 12);
    const right = Math.min(window.innerWidth, Math.max(...boxes.map(b => b.right)) + 8);
    const bottom = Math.min(window.innerHeight, Math.max(...boxes.map(b => b.bottom)) + 20);
    return { x, y, width: right - x, height: bottom - y };
  });
}

async function webNarrowShot(page, bp, key, base, png) {
  const idx = ORDER.indexOf(key);
  await page.setViewportSize({ width: bp === '360' ? 360 : 600, height: bp === '360' ? 780 : 900 });
  await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=${idx}&v=${V}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.cp-w-narrow-card', { timeout: 15000 });
  await page.waitForTimeout(700);
  await scrollWebLimelight(page);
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
    const host = document.querySelector('.cp-w-unit-host');
    const hostTf = host ? getComputedStyle(host).transform : 'none';
    const fillSt = glow ? getComputedStyle(glow) : null;
    const cardBottom = Math.max(cr?.bottom || 0, gr?.bottom || 0);
    return {
      show: card?.dataset.show,
      hostTransform: hostTf,
      cardBottom,
      gameRecapsTop: br?.top,
      clearanceBelow: br ? br.top - cardBottom : null,
      cutoutTop: cutR?.top,
      topCarouselBottom: tr?.bottom,
      clearanceAbove: cutR && tr ? cutR.top - tr.bottom : null,
      glowOpacity: fillSt?.opacity
    };
  });
  const clip = await contextClip(page);
  await page.screenshot({ path: join(out, png), clip });
  return { ...m, png };
}

async function scrollAppSlot(page) {
  await page.evaluate(() => {
    const slot = document.querySelector('.app-ll-slot');
    const feed = document.querySelector('.app-feed');
    if (slot && feed) feed.scrollTop = Math.max(0, slot.offsetTop - 28);
  });
  await page.waitForTimeout(400);
}

async function appShot(page, key, base, png, { v2 = false } = {}) {
  const idx = ORDER.indexOf(key);
  const state = v2 ? '&state=v2' : '';
  await page.setViewportSize({ width: 440, height: 956 });
  await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=${idx}${state}&v=${V}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.app-ll-card', { timeout: 15000 });
  await page.waitForTimeout(v2 ? 1100 : 900);
  if (v2) {
    await page.waitForFunction(
      () => document.querySelector('.app-ll-card')?.dataset.state === 'v2',
      { timeout: 8000 }
    );
    await page.waitForTimeout(500);
  }
  await scrollAppSlot(page);

  const m = await page.evaluate((isV2) => {
    const card = document.querySelector('.app-ll-card');
    const cutWin = document.querySelector('.app-ll-card > .app-ll-portrait-cutout-window');
    const cut = cutWin?.querySelector('.app-ll-cutout');
    const glow = document.querySelector('.app-ll-glow-outer');
    const cr = card?.getBoundingClientRect();
    const cutR = cut?.getBoundingClientRect();
    const winSt = cutWin ? getComputedStyle(cutWin) : null;
    const glowSt = glow ? getComputedStyle(glow) : null;
    return {
      show: card?.dataset.show,
      state: card?.dataset.state,
      headAboveCard: cr && cutR ? cr.top - cutR.top : null,
      cutoutOpacity: winSt ? parseFloat(winSt.opacity) : null,
      glowOpacity: glowSt ? parseFloat(glowSt.opacity) : null,
      cardLevelCutout: !!cut,
      plateCutout: !!document.querySelector('.app-ll-portrait-plate .app-ll-cutout')
    };
  }, v2);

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

  await page.screenshot({ path: join(out, png), clip });
  return { ...m, png };
}

async function webWideAutoplayGlow(page, base, bp) {
  await page.setViewportSize({ width: bp === '1280' ? 1280 : 1920, height: 800 });
  await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=2&v=${V}`, {
    waitUntil: 'domcontentloaded', timeout: 60000
  });
  await page.waitForSelector('.cp-w-wide', { timeout: 15000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.CutoutWeb?.setViewportAutoplayEnabled?.(false);
    window.CutoutWeb?.beginPlay?.();
  });
  await page.waitForTimeout(900);
  return page.evaluate(() => {
    const g = document.querySelector('.cp-w-glow');
    return {
      bp: document.querySelector('.cp-w-scene')?.dataset.bp,
      playing: document.querySelector('.cp-w-wide')?.classList.contains('is-playing'),
      glowOpacity: g ? getComputedStyle(g).opacity : null
    };
  });
}

async function lrAutoplayGlow(page, base) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/prototypes/c-cutout.html?view=lr&title=2&v=${V}`, {
    waitUntil: 'domcontentloaded', timeout: 60000
  });
  await page.waitForSelector('.cu', { timeout: 15000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const cu = document.querySelector('.cu');
    if (cu) cu.classList.add('play');
  });
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    const g = document.querySelector('.cu-glow');
    return {
      playing: document.querySelector('.cu')?.classList.contains('play'),
      glowOpacity: g ? getComputedStyle(g).opacity : null
    };
  });
}

const { server, base } = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage();

const web600 = await webNarrowShot(page, '600', 'sports', base, 'qa-web-600-context-sports-rest.png');
const web360 = await webNarrowShot(page, '360', 'sports', base, 'qa-web-360-context-sports-rest.png');
const sportsRest = await appShot(page, 'sports', base, 'qa-app-cutout-context-sports-rest.png');
const sportsAutoplay = await appShot(page, 'sports', base, 'qa-app-cutout-context-sports-autoplay.png', { v2: true });
const newsRest = await appShot(page, 'news', base, 'qa-app-cutout-context-news-rest.png');

const report = {
  web600,
  web360,
  app: {
    sportsRest,
    sportsAutoplay,
    newsRest,
    newsAutoplay: await appShot(page, 'news', base, 'qa-app-cutout-context-news-autoplay.png', { v2: true })
  },
  glowUnified: {
    web600Fill: web600.glowOpacity,
    web360Fill: web360.glowOpacity,
    appSportsRestGlow: sportsRest.glowOpacity,
    appSportsV2Glow: sportsAutoplay.glowOpacity
  },
  glow: {
    lr: await lrAutoplayGlow(page, base),
    web1280: await webWideAutoplayGlow(page, base, '1280')
  }
};

writeFileSync(join(out, 'qa-anagha-web360-app-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

await browser.close();
server.close();