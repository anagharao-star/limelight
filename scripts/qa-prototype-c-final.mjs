#!/usr/bin/env node
/**
 * Prototype C final polish — functional + visual QA.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFile, mkdir } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';
const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml'
};

function startServer(port = 4199) {
  return new Promise(resolve => {
    const server = createServer(async (req, res) => {
      try {
        let url = req.url?.split('?')[0] || '/';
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

async function shot(page, name, opts = {}) {
  await mkdir(ART, { recursive: true });
  await page.screenshot({ path: join(ART, name), ...opts });
}

async function pickShow(page, idx) {
  await page.evaluate(i => {
    if (window.CutoutPlatform) window.CutoutPlatform.setShowIdx(i);
    else if (window.CutoutWeb) window.CutoutWeb.setShow(i);
    else if (window.AppCutout) window.AppCutout.setShow(i);
  }, idx);
  await page.waitForTimeout(450);
}

async function beginWebAutoplay(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.beginPlay) window.CutoutWeb.beginPlay();
    else {
      const c = document.querySelector('.cp-w-wide.is-playing, .cp-w-narrow-card.is-playing')
        || document.querySelector('.cp-w-wide, .cp-w-narrow-card');
      c?.classList.add('is-playing');
      const v = c?.querySelector('.cp-w-video');
      if (v) { v.style.opacity = '1'; v.play().catch(() => {}); }
    }
  });
  await page.waitForTimeout(850);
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
  await page.waitForTimeout(400);
}

async function shotLimelightCard(page, name, pad = 14) {
  await scrollWebLimelight(page);
  const clip = await page.evaluate(p => {
    const card = document.querySelector('.cp-w-scene[data-bp-mode="narrow"] .cp-w-narrow-card')
      || document.querySelector('.cp-w-scene[data-bp-mode="wide"] .cp-w-wide');
    if (!card) return null;
    const r = card.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return null;
    return { x: Math.max(0, r.x - p), y: Math.max(0, r.y - p), width: r.width + p * 2, height: r.height + p * 2 };
  }, pad);
  await shot(page, name, clip ? { clip } : {});
}

const results = [];

function assert(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(ok ? 'PASS' : 'FAIL', name, detail || '');
}

async function main() {
  await mkdir(ART, { recursive: true });
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Index links
    await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
    const pills = await page.locator('.proto-quick a.proto-pill').allTextContents();
    assert('index C quick pills', pills.join(',') === 'LR,Web,App', pills.join(','));
    await shot(page, 'qa-index-c-links.png', { fullPage: true });

    const lrHref = await page.locator('.proto-quick a.proto-pill', { hasText: 'LR' }).getAttribute('href');
    await page.goto(`${base}/${lrHref}`, { waitUntil: 'domcontentloaded' });
    assert('index LR navigates view=lr', page.url().includes('view=lr'), page.url());

    // LR autoplay scrim + keyboard
    await page.goto(`${base}/prototypes/c-cutout.html?view=lr`, { waitUntil: 'domcontentloaded' });
    await pickShow(page, 2); // Doc for autoplay scrim
    await page.evaluate(() => {
      const el = document.querySelector('[data-act="watch"]') || document.querySelector('[data-f="cta-1"]');
      if (el && window.TV?.focusById && el.dataset.f) window.TV.focusById(el.dataset.f, 'qa');
      else if (el && el.focus) el.focus();
      const cu = document.querySelector('.cu');
      if (cu) cu.classList.add('play');
      if (window.Cutout?.autoplay) window.Cutout.autoplay(true, el);
    });
    await page.waitForTimeout(800);
    const lrShade = await page.evaluate(() => {
      const el = document.querySelector('.cu-lockshade');
      if (!el) return null;
      return getComputedStyle(el).opacity;
    });
    assert('LR autoplay lockshade visible', lrShade === '1', `opacity=${lrShade}`);
    await shot(page, 'qa-lr-doc-autoplay-scrim.png');

    await page.goto(`${base}/prototypes/c-cutout.html?view=lr`, { waitUntil: 'domcontentloaded' });
    await pickShow(page, 1); // Murder — Watch Now on cta-1
    await page.evaluate(() => {
      if (window.TV?.closePlayer) window.TV.closePlayer();
      window.TV?.focusById('cta-1', 'qa');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    await page.waitForTimeout(500);
    assert('LR Enter opens player', await page.evaluate(() => !!window.TV?.playerOpen));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    assert('LR Escape closes player', await page.evaluate(() => !window.TV?.playerOpen));

  // Web 1280 murder + doc
    for (const [key, file, idx] of [
      ['murder', 'qa-web-1280-murder.png', 1],
      ['doc', 'qa-web-1280-doc.png', 2]
    ]) {
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=1280&title=${idx}`, { waitUntil: 'domcontentloaded' });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.waitForTimeout(600);
      await page.evaluate(() => {
        const rail = document.querySelector('.cp-w-limelight-rail');
        if (rail) rail.scrollIntoView({ block: 'center' });
      });
      await page.waitForTimeout(300);
      const lockPos = await page.evaluate(() => {
        const card = document.querySelector('.cp-w-wide');
        const lock = document.querySelector('.cp-w-lock');
        if (!card || !lock) return null;
        const cr = card.getBoundingClientRect();
        const lr = lock.getBoundingClientRect();
        return { left: lr.left - cr.left, bottom: cr.bottom - lr.bottom };
      });
      assert(
        `Web 1280 ${key} lock breathing room`,
        lockPos && lockPos.left >= 44 && lockPos.left <= 90 && lockPos.bottom >= 36 && lockPos.bottom <= 60,
        JSON.stringify(lockPos)
      );
      await shot(page, file, { fullPage: false });
    }

    // Web 600 bear + sports
    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=600&title=3`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 600, height: 900 });
    await page.waitForTimeout(500);
    await shotLimelightCard(page, 'qa-web-600-bear.png');
    const glass600 = page.locator('.cp-cta-glass').first();
    const br600 = await glass600.evaluate(el => getComputedStyle(el).borderRadius);
    const before = await glass600.innerHTML();
    await glass600.click();
    await page.waitForTimeout(250);
    const br600After = await glass600.evaluate(el => getComputedStyle(el).borderRadius);
    const after = await glass600.innerHTML();
    assert('Web 600 glass 8px radius', br600 === '8px' && br600After === '8px', br600);
    assert('Web 600 glass toggles check', before !== after, 'icon unchanged');

    await pickShow(page, 5);
    await page.waitForTimeout(400);
    await shotLimelightCard(page, 'qa-web-600-sports-v2.png');

    // Web 360 news + bear autoplay
    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=360&title=6`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(400);
    await beginWebAutoplay(page);
    await shotLimelightCard(page, 'qa-web-360-news-autoplay.png');

    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=360&title=3`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await beginWebAutoplay(page);
    const calloutFs = await page.locator('.cp-m-callout').first().evaluate(el => getComputedStyle(el).fontSize);
    assert('Web 360 callout font size', ['11.5px', '12px'].includes(calloutFs), calloutFs);
    await shotLimelightCard(page, 'qa-web-360-bear-autoplay.png');

    // Web VP back + no explore
    await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=1920&title=1`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.locator('.cp-w-btn[data-act="watch"]').first().click();
    await page.waitForTimeout(600);
    const explore = await page.locator('.pv-explore').count();
    assert('Web VP no Explore', explore === 0);
    await page.locator('.pv-back').click();
    await page.waitForTimeout(500);
    assert('Web VP back closes', await page.evaluate(() => !window.TV?.playerOpen));
    await page.locator('.cp-w-btn[data-act="watch"]').first().click();
    await page.waitForTimeout(500);
    await shot(page, 'qa-web-vp-no-explore.png');

    // App landscape doc
    await page.goto(`${base}/prototypes/c-cutout.html?view=app&title=2`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 1100, height: 720 });
    await page.evaluate(() => window.AppCutout?.setDevice({ orientation: 'landscape' }));
    await page.waitForTimeout(800);
    await page.evaluate(() => window.AppCutout?.scrollToLimelight());
    await page.waitForTimeout(450);
    const ph = await page.locator('.phone-shell').boundingBox();
    if (ph) await shot(page, 'qa-app-landscape-doc-default.png', { clip: ph });
    else await shot(page, 'qa-app-landscape-doc-default.png', { fullPage: false });

    // App portrait VP rotation
    await page.evaluate(() => window.AppCutout?.setDevice({ orientation: 'portrait' }));
    await page.waitForTimeout(600);
    await page.locator('.app-ll-cta-primary[data-act="watch"]').first().click();
    await page.waitForTimeout(900);
    const orient = await page.evaluate(() => document.querySelector('.phone-shell')?.dataset.orientation);
    assert('App portrait opens landscape VP', orient === 'landscape', orient);
    await shot(page, 'qa-app-portrait-vp-rotated.png', { fullPage: false });
    const appExplore = await page.locator('.pv-explore, .app-player__explore').count();
    assert('App VP no Explore', appExplore === 0);
    await page.locator('.app-player__close, .pv-back').first().click();
    await page.waitForTimeout(700);
    const orientBack = await page.evaluate(() => document.querySelector('.phone-shell')?.dataset.orientation);
    assert('App VP back returns portrait', orientBack === 'portrait', orientBack);

    // Web back on breakpoints
    for (const bp of ['1280', '600', '360']) {
      await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=1`, { waitUntil: 'domcontentloaded' });
      if (bp === '600') await page.setViewportSize({ width: 600, height: 900 });
      if (bp === '360') await page.setViewportSize({ width: 360, height: 800 });
      await page.evaluate(() => {
        const anchor = document.querySelector('.cp-w-slot, .cp-w-limelight-rail');
        if (anchor) anchor.scrollIntoView({ block: 'center' });
      });
      await page.waitForTimeout(350);
      await page.evaluate(() => {
        const w = document.querySelector('.cp-w-btn[data-act="watch"], .cp-cta-primary[data-act="watch"]');
        if (w) w.click();
      });
      await page.waitForTimeout(500);
      await page.locator('.pv-back').click();
      await page.waitForTimeout(400);
      assert(`Web ${bp} VP back closes`, await page.evaluate(() => !window.TV?.playerOpen));
    }

  } finally {
    await browser.close();
    server.close();
  }

  const failed = results.filter(r => !r.ok);
  console.log('\n--- Summary ---');
  console.log(`Passed ${results.length - failed.length}/${results.length}`);
  if (failed.length) {
    console.error('Failures:', failed);
    process.exit(1);
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});