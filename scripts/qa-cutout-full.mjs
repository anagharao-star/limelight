#!/usr/bin/env node
/** Full breakpoint QA: corners + app autoplay dwell. */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFile, mkdir } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';
const V = 'cutoutqa39';
const FIGMA_KEYS = ['baywatch', 'bear', 'sports', 'news'];

function safeClip(viewport, box, pad = 0) {
  if (!box || box.width <= 0 || box.height <= 0) return null;
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  const right = Math.min(viewport.width, box.x + box.width + pad);
  const bottom = Math.min(viewport.height, box.y + box.height + pad);
  const w = right - x;
  const h = bottom - y;
  if (w < 2 || h < 2) return null;
  return { x, y, width: w, height: h };
}

async function shotClip(page, path, clip) {
  if (!clip) return;
  await page.screenshot({ path, clip });
}
const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml'
};

function startServer(port = 4192) {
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

async function webAutoplay(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.beginPlay) window.CutoutWeb.beginPlay();
  });
  await page.waitForTimeout(800);
}

async function holdWebRest(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb) {
      window.CutoutWeb.setViewportAutoplayEnabled(false);
      window.CutoutWeb.resetPlay();
      window.CutoutWeb.clearDwell();
    }
  });
}

async function cornerCrops(page, locator, prefix) {
  const box = await locator.boundingBox();
  if (!box) return;
  const pad = 40;
  const crops = [
    ['tl', box.x, box.y, pad, pad],
    ['tr', box.x + box.width - pad, box.y, pad, pad],
    ['bl', box.x, box.y + box.height - pad, pad, pad],
    ['br', box.x + box.width - pad, box.y + box.height - pad, pad, pad]
  ];
  for (const [name, x, y, w, h] of crops) {
    await page.screenshot({
      path: join(ART, `${prefix}-corner-${name}.png`),
      clip: { x, y, width: w, height: h }
    });
  }
}

async function main() {
  await mkdir(ART, { recursive: true });
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  const webBps = [
    { bp: '1920', vw: 1920, vh: 1400 },
    { bp: '1280', vw: 1280, vh: 1200 },
    { bp: '960', vw: 960, vh: 1100 },
    { bp: '600', vw: 600, vh: 1200 },
    { bp: '360', vw: 360, vh: 1200 }
  ];

  try {
    for (const { bp, vw, vh } of webBps) {
      for (const mode of ['rest', 'autoplay']) {
        const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
        await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=0&v=${V}`, {
          waitUntil: 'networkidle',
          timeout: 120000
        });
        await holdWebRest(page);
        if (bp !== '1920') await page.evaluate(id => window.CutoutWeb?.setBreakpoint(id), bp);
        await page.waitForTimeout(400);
        if (mode === 'autoplay') await webAutoplay(page);
        const card =
          bp === '600' || bp === '360'
            ? page.locator('.cp-w-narrow-card')
            : page.locator('.cp-w-wide');
        await card.scrollIntoViewIfNeeded();
        const box = await card.boundingBox();
        const vp = page.viewportSize();
        const fullClip = safeClip(vp, box);
        const glowClip = safeClip(vp, box, 100);
        await shotClip(page, join(ART, `qa5-web-${bp}-${mode}.png`), fullClip);
        await shotClip(page, join(ART, `qa5-web-glow-${bp}-${mode}.png`), glowClip);
        if (bp === '960') {
          await cornerCrops(page, card, `qa4-web-960-${mode}`);
        }
        if (bp === '600' || bp === '360') {
          await cornerCrops(page, card, `qa4-web-${bp}-${mode}`);
        }
        await page.close();
      }
    }

    // App portrait: all shows corners + dwell test
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      const restState = await page.locator('.app-ll-card').getAttribute('data-state');
      await page.screenshot({ path: join(ART, 'qa4-app-dwell-t0.png') });
      await page.waitForTimeout(3200);
      const v2State = await page.locator('.app-ll-card').getAttribute('data-state');
      await mkdir(join(ART), { recursive: true });
      await readFile(join(ART, 'qa4-app-dwell-t0.png')); // ensure written
      const card = page.locator('.app-ll-card');
      await card.scrollIntoViewIfNeeded();
      await shotClip(page, join(ART, 'qa4-app-dwell-t3.png'), safeClip(page.viewportSize(), await card.boundingBox()));
      console.log('dwell', { restState, v2State });
      if (restState !== 'rest' || v2State !== 'v2') {
        console.warn('WARN: dwell transition unexpected');
      }
      await page.close();
    }

    for (let i = 0; i < ORDER.length; i++) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=${i}&v=${V}`, {
        waitUntil: 'networkidle',
        timeout: 120000
      });
      await page.evaluate(() => window.AppCutout?.setLimelightState('rest'));
      await page.waitForTimeout(350);
      const card = page.locator('.app-ll-card');
      await cornerCrops(page, card, `qa4-app-${ORDER[i]}-rest`);
      await page.evaluate(() => window.AppCutout?.setLimelightState('v2'));
      await page.waitForTimeout(900);
      await cornerCrops(page, card, `qa4-app-${ORDER[i]}-autoplay`);
      await page.close();
    }

    // App landscape
    for (const mode of ['rest', 'autoplay']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.click('.cp-app-seg[data-app-seg="orientation"] button[data-val="landscape"]');
      await page.waitForTimeout(600);
      await page.evaluate(s => window.AppCutout?.setLimelightState(s), mode === 'autoplay' ? 'v2' : 'rest');
      await page.waitForTimeout(800);
      const card = page.locator('.app-ls-wide-host .cp-w-wide');
      const box = await card.boundingBox();
      if (box) await page.screenshot({ path: join(ART, `qa4-app-landscape-${mode}.png`), clip: box });
      await cornerCrops(page, card, `qa4-app-landscape-${mode}`);
      await page.close();
    }

    // Mandatory user artifacts
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&bp=360&title=0&v=${V}`, {
        waitUntil: 'networkidle',
        timeout: 120000
      });
      await page.evaluate(() => window.AppCutout?.setLimelightState('v2'));
      await page.waitForTimeout(900);
      const card = page.locator('.app-ll-card');
      await card.scrollIntoViewIfNeeded();
      const box = await card.boundingBox();
      await shotClip(page, join(ART, 'qa3-app-portrait-autoplay.png'), safeClip(page.viewportSize(), box));
      const h = 48;
      if (box) {
        const bottomClip = safeClip(page.viewportSize(), { ...box, y: box.y + box.height - h, height: h });
        await shotClip(page, join(ART, 'qa3-app-bottom-corners-autoplay.png'), bottomClip);
      }
      await page.close();
    }

    // Web wide gradient vs LR reference (1920 rest, first title)
    {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1400 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=1920&title=0&v=${V}`, {
        waitUntil: 'networkidle',
        timeout: 120000
      });
      await holdWebRest(page);
      await page.waitForTimeout(400);
      const webCard = page.locator('.cp-w-wide');
      await webCard.scrollIntoViewIfNeeded();
      await shotClip(page, join(ART, 'qa5-web-gradient-1920.png'), safeClip(page.viewportSize(), await webCard.boundingBox()));
      await page.close();
    }
    {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/prototypes/c-cutout.html?view=lr&title=0&v=${V}`, {
        waitUntil: 'networkidle',
        timeout: 120000
      });
      await page.waitForTimeout(400);
      const lrCard = page.locator('.cu-win');
      await shotClip(page, join(ART, 'qa5-lr-gradient-1920.png'), safeClip(page.viewportSize(), await lrCard.boundingBox()));
      await page.close();
    }

    for (const key of FIGMA_KEYS) {
      const idx = ORDER.indexOf(key);
      for (const mode of ['rest', 'autoplay']) {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
        await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=${idx}&v=${V}`, {
          waitUntil: 'networkidle',
          timeout: 120000
        });
        await page.evaluate(s => window.AppCutout?.setLimelightState(s), mode === 'autoplay' ? 'v2' : 'rest');
        await page.waitForTimeout(mode === 'autoplay' ? 900 : 400);
        const card = page.locator('.app-ll-card');
        await card.scrollIntoViewIfNeeded();
        const box = await card.boundingBox();
        await shotClip(page, join(ART, `qa5-app-figma-${key}-${mode}.png`), safeClip(page.viewportSize(), box));
        await page.close();
      }
    }

    for (const key of ['bear', 'sports', 'news']) {
      const idx = ORDER.indexOf(key);
      for (const bp of ['600', '360']) {
        const vw = bp === '600' ? 600 : 360;
        const page = await browser.newPage({ viewport: { width: vw, height: 1200 }, deviceScaleFactor: 2 });
        await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=${idx}&v=${V}`, {
          waitUntil: 'networkidle',
          timeout: 120000
        });
        await holdWebRest(page);
        if (bp !== '1920') await page.evaluate(id => window.CutoutWeb?.setBreakpoint(id), bp);
        await page.waitForTimeout(400);
        const card = page.locator('.cp-w-narrow-card');
        await card.scrollIntoViewIfNeeded();
        await shotClip(page, join(ART, `qa5-web-cta-${bp}-${key}-rest.png`), safeClip(page.viewportSize(), await card.boundingBox()));
        await page.close();
      }
    }

    console.log('qa-cutout-full done');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});