#!/usr/bin/env node
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { mkdir } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';
const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];
const V = 'cutoutqa36';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml'
};

function startServer(port = 4188) {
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

async function pickTitle(page, idx) {
  await page.evaluate(i => {
    if (window.CutoutPlatform) window.CutoutPlatform.setShowIdx(i);
    else if (window.CutoutWeb) window.CutoutWeb.setShow(i);
    else if (window.AppCutout) window.AppCutout.setShow(i);
  }, idx);
  await page.waitForTimeout(450);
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

async function webAutoplay(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb && window.CutoutWeb.beginPlay) {
      window.CutoutWeb.beginPlay();
      return;
    }
    const wide = document.querySelector('.cp-w-wide');
    const narrow = document.querySelector('.cp-w-narrow-card');
    if (wide) wide.classList.add('is-playing');
    if (narrow) narrow.classList.add('is-playing');
    const v = document.querySelector('.cp-w-video');
    if (v) {
      v.style.opacity = '1';
      v.play().catch(() => {});
    }
  });
  await page.waitForTimeout(900);
}

async function scrollWebLimelight(page) {
  await page.evaluate(() => {
    const rail = document.querySelector('.cp-w-limelight-rail');
    if (!rail) return;
    const r = rail.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top - 80, behavior: 'instant' });
  });
  await page.waitForTimeout(300);
}

async function shot(page, file, opts = {}) {
  const path = join(ART, file);
  const clip = opts.clip;
  try {
    if (clip) await page.screenshot({ path, clip });
    else await page.screenshot({ path, fullPage: opts.fullPage !== false });
  } catch (e) {
    await page.screenshot({ path, fullPage: opts.fullPage !== false });
  }
  console.log('wrote', file);
}

async function main() {
  await mkdir(ART, { recursive: true });
  const { server, base } = await startServer();
  const browser = await chromium.launch();

  try {
    // Web 1920 autoplay — rounded corners + logo + CTA
    {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1400 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&title=0&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.waitForSelector('.cp-w-wide', { timeout: 90000 });
      await page.evaluate(() => window.CutoutWeb.setBreakpoint('1920'));
      await page.waitForSelector('.cp-w-wide', { timeout: 30000 });
      await holdWebRest(page);
      await scrollWebLimelight(page);
      await pickTitle(page, 0);
      await page.mouse.move(960, 900);
      await webAutoplay(page);
      const card = page.locator('.cp-w-wide');
      const box = await card.boundingBox({ timeout: 15000 });
      if (box) await shot(page, 'qa2-web-1920-autoplay.png', { fullPage: false, clip: box });
      else await shot(page, 'qa2-web-1920-autoplay.png');
      await page.close();
    }

    // Web 1280 murder + doc
    for (const [file, idx] of [['qa2-web-1280-murder.png', 1], ['qa2-web-1280-doc.png', 2]]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=1280&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await holdWebRest(page);
      await scrollWebLimelight(page);
      await pickTitle(page, idx);
      await shot(page, file, { fullPage: false });
      await page.close();
    }

    // Web 960 baywatch — tightened vertical spacing
    {
      const page = await browser.newPage({ viewport: { width: 960, height: 1100 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=960&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await holdWebRest(page);
      await scrollWebLimelight(page);
      await pickTitle(page, 0);
      await shot(page, 'qa2-web-960-baywatch.png', { fullPage: true });
      await page.close();
    }

    // Web 600 autoplay (baywatch)
    {
      const page = await browser.newPage({ viewport: { width: 600, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=600&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await holdWebRest(page);
      await pickTitle(page, 0);
      await page.locator('.cp-w-narrow-card').hover();
      await webAutoplay(page);
      await shot(page, 'qa2-web-600-autoplay.png', { fullPage: false });
      await page.close();
    }

    // Web 600 news overlay
    {
      const page = await browser.newPage({ viewport: { width: 600, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=600&title=6&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await holdWebRest(page);
      await pickTitle(page, 6);
      const card = page.locator('.cp-w-narrow-card[data-show="news"]');
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const box = await card.boundingBox();
      if (box) await shot(page, 'qa2-web-600-news.png', { clip: box });
      else await shot(page, 'qa2-web-600-news.png');
      await page.close();
    }

    // Web 360 news
    {
      const page = await browser.newPage({ viewport: { width: 360, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=360&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await holdWebRest(page);
      await pickTitle(page, 6);
      const card = page.locator('.cp-w-narrow-card[data-show="news"]');
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const box = await card.boundingBox();
      if (box) await shot(page, 'qa2-web-360-news.png', { clip: box });
      else await shot(page, 'qa2-web-360-news.png');
      await page.close();
    }

    // App portrait baywatch
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=0&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('rest'));
      await page.waitForTimeout(500);
      const card = page.locator('.app-ll-card');
      const box = await card.boundingBox();
      if (box) await shot(page, 'qa2-app-portrait-baywatch.png', { clip: box });
      else await shot(page, 'qa2-app-portrait-baywatch.png');
      await page.close();
    }

    // App portrait autoplay (v2)
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=0&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('v2'));
      await page.waitForTimeout(900);
      const card = page.locator('.app-ll-card');
      const box = await card.boundingBox();
      if (box) await shot(page, 'qa2-app-portrait-autoplay.png', { clip: box });
      else await shot(page, 'qa2-app-portrait-autoplay.png');
      await page.close();
    }

    // App Watch Now → landscape player
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await pickTitle(page, ORDER.indexOf('doc') >= 0 ? ORDER.indexOf('murder') : 0);
      // use baywatch if watch now — check show with watch cta
      await pickTitle(page, ORDER.indexOf('doc'));
      await page.click('.app-ll-cta-primary[data-act="watch"], .app-ll-cta-primary');
      await page.waitForTimeout(1200);
      await shot(page, 'qa2-app-watchnow-player.png', { fullPage: false });
      await page.close();
    }

    // App landscape rest + autoplay
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=0&v=${V}`, { waitUntil: 'networkidle', timeout: 120000 });
      await page.click('.cp-app-seg[data-app-seg="orientation"] button[data-val="landscape"]');
      await page.waitForTimeout(800);
      await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('rest'));
      await page.waitForTimeout(400);
      await shot(page, 'qa2-app-landscape-rest.png', { fullPage: false });
      await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('v2'));
      await page.waitForTimeout(700);
      await page.locator('.app-ls-wide-host').hover();
      await page.waitForTimeout(1200);
      await shot(page, 'qa2-app-landscape-autoplay.png', { fullPage: false });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('QA2 screenshots saved under', ART);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});