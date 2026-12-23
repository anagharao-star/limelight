#!/usr/bin/env node
/** Re-capture the 4 mis-framed Limelight shots + Sports logo v2. */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFile, mkdir } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4'
};

function startServer(port = 4201) {
  return new Promise(resolve => {
    const server = createServer(async (req, res) => {
      try {
        let url = req.url?.split('?')[0] || '/';
        const filePath = join(ROOT, decodeURIComponent(url));
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(await readFile(filePath));
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });
    server.listen(port, () => resolve({ server, base: `http://127.0.0.1:${port}` }));
  });
}

async function scrollWebLimelight(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.scrollLimelightIntoView) {
      window.CutoutWeb.scrollLimelightIntoView(36);
      return;
    }
    const card = document.querySelector('.cp-w-scene[data-bp-mode="narrow"] .cp-w-narrow-card')
      || document.querySelector('.cp-w-scene[data-bp-mode="wide"] .cp-w-wide');
    const rail = document.querySelector('.cp-w-limelight-rail');
    const el = card || rail;
    if (el) {
      const r = el.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top - 36, behavior: 'instant' });
    }
  });
  await page.waitForTimeout(450);
}

function limelightCardSelector() {
  return `.cp-w-scene[data-bp-mode="narrow"] .cp-w-narrow-card,
    .cp-w-scene[data-bp-mode="wide"] .cp-w-wide,
    .cp-w-narrow-card:not([style*="display: none"]),
    .cp-w-wide:not([style*="display: none"])`;
}

async function clipCard(page, padding = 12) {
  return page.evaluate(pad => {
    const card = document.querySelector('.cp-w-scene[data-bp-mode="narrow"] .cp-w-narrow-card')
      || document.querySelector('.cp-w-scene[data-bp-mode="wide"] .cp-w-wide')
      || document.querySelector('.cp-w-narrow-card')
      || document.querySelector('.cp-w-wide');
    if (!card) return null;
    const r = card.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return null;
    return {
      x: Math.max(0, r.x - pad),
      y: Math.max(0, r.y - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2
    };
  }, padding);
}

async function shotCard(page, name, padding = 14) {
  await mkdir(ART, { recursive: true });
  const clip = await clipCard(page, padding);
  const path = join(ART, name);
  if (clip) {
    await page.screenshot({ path, clip });
    return;
  }
  await scrollWebLimelight(page);
  await page.screenshot({ path, fullPage: false });
}

async function beginWebAutoplay(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.beginPlay) window.CutoutWeb.beginPlay();
    else {
      const c = document.querySelector('.cp-w-narrow-card');
      c?.classList.add('is-playing');
      const v = c?.querySelector('.cp-w-video');
      if (v) { v.style.opacity = '1'; v.play().catch(() => {}); }
    }
  });
  await page.waitForTimeout(850);
}

async function pickShow(page, idx) {
  await page.evaluate(i => window.CutoutWeb?.setShow(i), idx);
  await page.waitForTimeout(450);
}

async function main() {
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Web 600 Bear
    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=600&title=3`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 600, height: 900 });
    await page.waitForTimeout(500);
    await scrollWebLimelight(page);
    await shotCard(page, 'qa-web-600-bear.png', 18);

    // Web 600 Sports v2
    await pickShow(page, 5);
    await scrollWebLimelight(page);
    await shotCard(page, 'qa-web-600-sports-v2.png', 18);

    // Web 360 News autoplay
    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=360&title=6`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(500);
    await scrollWebLimelight(page);
    await beginWebAutoplay(page);
    await shotCard(page, 'qa-web-360-news-autoplay.png', 14);

    // Web 360 Bear autoplay
    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=360&title=3`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await scrollWebLimelight(page);
    await beginWebAutoplay(page);
    await shotCard(page, 'qa-web-360-bear-autoplay.png', 14);

    // App landscape Doc
    await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=2`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 1100, height: 720 });
    await page.evaluate(() => window.AppCutout?.setDevice({ orientation: 'landscape' }));
    await page.waitForTimeout(850);
    await page.evaluate(() => window.AppCutout?.scrollToLimelight());
    await page.waitForTimeout(500);
    const phone = page.locator('.phone-shell');
    const box = await phone.boundingBox();
    if (box) {
      await mkdir(ART, { recursive: true });
      await page.screenshot({
        path: join(ART, 'qa-app-landscape-doc-default.png'),
        clip: box
      });
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('Recaptured 5 screenshots in', ART);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});