#!/usr/bin/env node
/**
 * Visual + functional QA for c-cutout.html — writes PNGs to /opt/cursor/artifacts/
 */
import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = '/opt/cursor/artifacts';
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8765';

async function shot(page, name, setup) {
  if (setup) await setup(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log('saved', name);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const pageUrl = (q = '') => `${BASE}/prototypes/c-cutout.html${q}`;

  await page.goto(pageUrl(), { waitUntil: 'networkidle' });
  await shot(page, 'qa-lr-baywatch-default.png');

  await page.evaluate(() => {
    const b = document.querySelector('.cu-btn');
    if (b && window.TV) {
      window.TV.focusById('cta-1', 'script');
      window.Cutout.autoplay(true, b);
    }
  });
  await page.waitForTimeout(3200);
  await shot(page, 'qa-lr-baywatch-autoplay.png');

  await page.goto(pageUrl('?idle=400'), { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    if (window.CutoutPlatform && window.SHOWS) {
      const order = window.CUT_ORDER;
      const i = order.indexOf('doc');
      if (i >= 0 && document.querySelector('.review-bar')) {
        const pick = document.querySelector('.review-bar select, .review-bar .grp.pick select');
        if (pick) {
          pick.value = String(i);
          pick.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    }
  });
  await page.waitForTimeout(800);
  await shot(page, 'qa-lr-doc-default.png');

  await page.evaluate(() => {
    const b = document.querySelector('.cu-btn');
    if (b && window.Cutout) {
      window.TV.focusById('cta-1', 'script');
      window.Cutout.autoplay(true, b);
    }
  });
  await page.waitForTimeout(3200);
  await shot(page, 'qa-lr-doc-autoplay.png');

  await page.goto(pageUrl('?view=web&bp=1920'), { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const sel = document.querySelector('.cp-w-show-select, .cp-m-show-select, .review-bar select');
    const order = window.CUT_ORDER || [];
    const i = order.indexOf('doc');
    if (sel && i >= 0) { sel.value = String(i); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.waitForTimeout(500);
  await page.setViewportSize({ width: 1920, height: 1400 });
  await shot(page, 'qa-web-1920-doc-default.png');

  await page.goto(pageUrl('?view=web&bp=1280'), { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const sel = document.querySelector('.cp-w-show-select, .review-bar select');
    const order = window.CUT_ORDER || [];
    const i = order.indexOf('doc');
    if (sel && i >= 0) { sel.value = String(i); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.waitForTimeout(500);
  await page.setViewportSize({ width: 1280, height: 1200 });
  await shot(page, 'qa-web-1280-doc-default.png');

  await page.goto(pageUrl('?view=web&bp=960'), { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const sel = document.querySelector('.cp-w-show-select, .review-bar select');
    const order = window.CUT_ORDER || [];
    const i = order.indexOf('doc');
    if (sel && i >= 0) { sel.value = String(i); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.waitForTimeout(500);
  await page.setViewportSize({ width: 960, height: 1100 });
  await shot(page, 'qa-web-960-doc-default.png');

  await page.evaluate(() => {
    if (window.CutoutWeb && CutoutWeb.beginPlay) CutoutWeb.beginPlay();
  });
  await page.waitForTimeout(900);
  await shot(page, 'qa-web-960-doc-autoplay.png');

  for (const [bp, name] of [['600', 'qa-web-600-default.png'], ['360', 'qa-web-360-default.png']]) {
    await page.goto(pageUrl(`?view=web&bp=${bp}`), { waitUntil: 'networkidle' });
    await page.setViewportSize({ width: +bp, height: 1200 });
    await page.waitForTimeout(400);
    await shot(page, name);
    await page.evaluate(() => {
      if (window.CutoutWeb && CutoutWeb.beginPlay) CutoutWeb.beginPlay();
    });
    await page.waitForTimeout(900);
    await shot(page, name.replace('default', 'autoplay'));
  }

  await page.goto(pageUrl('?view=mobile'), { waitUntil: 'networkidle' });
  await page.setViewportSize({ width: 1200, height: 900 });
  await shot(page, 'qa-app-portrait-centered.png');

  await page.evaluate(() => {
    const sel = document.querySelector('.cp-m-show-select, .review-bar select');
    const order = window.CUT_ORDER || [];
    const i = order.indexOf('news');
    if (sel && i >= 0) { sel.value = String(i); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.waitForTimeout(600);
  await shot(page, 'qa-app-news-cutout.png', async p => {
    const card = p.locator('.app-ll-wrap, .cp-m-card').first();
    if (await card.count()) await card.scrollIntoViewIfNeeded();
  });

  await page.evaluate(() => {
    if (window.AppCutout && AppCutout.setLimelightState) AppCutout.setLimelightState('v2');
  });
  await page.waitForTimeout(1000);
  await shot(page, 'qa-app-autoplay.png');

  await page.evaluate(() => {
    const btn = document.querySelector('.cp-app-grp [data-val="landscape"]');
    if (btn) btn.click();
  });
  await page.waitForTimeout(1200);
  await shot(page, 'qa-app-landscape.png');

  await page.goto(pageUrl(), { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const order = window.CUT_ORDER || [];
    const i = order.indexOf('doc');
    if (i >= 0 && document.querySelector('.review-bar select')) {
      const pick = document.querySelector('.review-bar select');
      pick.value = String(i);
      pick.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const watch = document.querySelector('[data-act="watch"]');
    if (watch && window.SHOWS && window.TV?.openPlayer) {
      window.TV.openPlayer(window.SHOWS.doc);
    }
  });
  await page.waitForTimeout(1200);
  await shot(page, 'qa-videoplayer.png');

  const navFocus = await page.evaluate(() => {
    const nav = document.querySelector('.nav .tab.focused');
    const cta = document.querySelector('.cu-btn.focused');
    return { navFocused: !!nav, ctaFocused: !!cta, playerOpen: !!window.TV?.playerOpen };
  });

  await browser.close();

  if (errors.length) {
    console.error('Console errors:', errors);
    process.exitCode = 1;
  }
  if (!navFocus.ctaFocused && !navFocus.playerOpen) {
    console.warn('LR focus check:', navFocus);
  }
  console.log('QA complete. Focus check:', navFocus);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});