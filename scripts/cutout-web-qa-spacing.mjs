#!/usr/bin/env node
/**
 * Web spacing, centering, gradient QA for Prototype C (view=web only).
 */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = '/opt/cursor/artifacts';
mkdirSync(out, { recursive: true });

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};

function startServer(port = 8792) {
  return new Promise(resolve => {
    const server = createServer((req, res) => {
      let path = (req.url || '/').split('?')[0];
      if (path === '/') path = '/index.html';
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

const BPS = [
  { id: '1920', vw: 1920, vh: 1080, title: 0, shot: 'qa-web-1920-default.png' },
  { id: '1280', vw: 1280, vh: 800, title: 1, shot: 'qa-web-1280-default.png' },
  { id: '960', vw: 960, vh: 900, title: 2, shot: 'qa-web-960-default.png' },
  { id: '600', vw: 600, vh: 900, title: 0, shot: 'qa-web-600-default.png' },
  { id: '360', vw: 360, vh: 780, title: 0, shot: 'qa-web-360-default.png' }
];

const fails = [];

function assert(name, ok, detail = '') {
  const line = `${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`;
  console.log(line);
  if (!ok) fails.push({ name, detail });
}

async function scrollFramed(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.scrollLimelightIntoView) {
      window.CutoutWeb.scrollLimelightIntoView(36);
      return;
    }
    const card = document.querySelector('.cp-w-wide, .cp-w-narrow-card');
    if (card) {
      const r = card.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top - 48, behavior: 'instant' });
    }
  });
  await page.waitForTimeout(450);
}

async function centerDelta(page) {
  return page.evaluate(() => {
    const scene = document.querySelector('.cp-w-scene');
    const card = scene?.dataset.bpMode === 'narrow'
      ? document.querySelector('.cp-w-narrow-card')
      : document.querySelector('.cp-w-wide');
    const stage = document.querySelector('.cp-w-stage');
    if (!card || !stage) return null;
    const cr = card.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const left = cr.left - sr.left;
    const right = sr.right - cr.right;
    return { left, right, delta: Math.abs(left - right) };
  });
}

/** Bottom hub slice must peek into viewport (Game Recaps row lives in PNG). */
async function belowRowPeek(page) {
  return page.evaluate(() => {
    const below = document.querySelector('.cp-w-slice--bottom:not([hidden]), .cp-w-hub-bottom:not([hidden])');
    const vh = window.innerHeight;
    if (!below) return { ok: false, reason: 'no-below-el' };
    const r = below.getBoundingClientRect();
    const visiblePx = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    return {
      ok: r.top < vh * 0.92 && visiblePx >= Math.min(72, r.height * 0.12),
      top: r.top,
      vh,
      visiblePx,
      height: r.height
    };
  });
}

async function cornerGradient60(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.cp-w-corner');
    if (!el) return null;
    const bg = getComputedStyle(el).backgroundImage || '';
    return bg.includes('60deg');
  });
}

async function autoplayCorner(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.beginPlay) window.CutoutWeb.beginPlay();
    else document.querySelector('.cp-w-wide')?.classList.add('is-playing');
  });
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const el = document.querySelector('.cp-w-autoplay-scrim');
    if (!el) return null;
    const bg = getComputedStyle(el).backgroundImage || '';
  return bg.includes('0.78') && bg.includes('0.42');
  });
}

const { server, base } = await startServer();
const browser = await chromium.launch();

try {
  const diffA = execSync('git diff -- prototypes/a-showcase.html prototypes/b-full-bleed.html', {
    cwd: root,
    encoding: 'utf8'
  }).trim();
  assert('A/B prototypes untouched', diffA === '', diffA || 'clean');

  const page = await browser.newPage();

  for (const bp of BPS) {
    const url = `${base}/prototypes/c-cutout.html?view=web&bp=${bp.id}&title=${bp.title}`;
    await page.setViewportSize({ width: bp.vw, height: bp.vh });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.cp-w-unit-host', { timeout: 15000 });
    const cardSel = bp.id === '600' || bp.id === '360' ? '.cp-w-narrow-card' : '.cp-w-wide';
    await page.waitForFunction(
      sel => {
        const el = document.querySelector(sel);
        return el && el.getBoundingClientRect().width > 80;
      },
      cardSel,
      { timeout: 12000 }
    );
    await page.waitForTimeout(400);
    await scrollFramed(page);
    const cd = await centerDelta(page);
    assert(
      `center Δ≤2px @${bp.id}`,
      cd && cd.delta <= 2,
      cd ? `L=${cd.left.toFixed(1)} R=${cd.right.toFixed(1)} Δ=${cd.delta.toFixed(2)}` : 'no card'
    );
    const peek = await belowRowPeek(page);
    assert(
      `Game Recaps row peeks @${bp.id}`,
      peek?.ok,
      peek ? `top=${peek.top?.toFixed?.(0)} vis=${peek.visiblePx?.toFixed?.(0)}` : 'n/a'
    );
    if (['1920', '1280', '960'].includes(bp.id)) {
      const g60 = await cornerGradient60(page);
      assert(`60deg corner default @${bp.id}`, g60 === true, String(g60));
    }
    await page.screenshot({ path: join(out, bp.shot) });
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=1280&title=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.cp-w-wide', { timeout: 12000 });
  await page.waitForTimeout(500);
  await scrollFramed(page);
  const ap = await autoplayCorner(page);
  assert('1280 autoplay dark corner scrim', ap === true, String(ap));
  await page.screenshot({ path: join(out, 'qa-web-1280-autoplay.png') });

  if (fails.length) {
    console.error('\nQA failures:', fails.length);
    process.exitCode = 1;
  } else {
    console.log('\nAll QA checks passed. Screenshots in', out);
  }
} finally {
  await browser.close();
  server.close();
}