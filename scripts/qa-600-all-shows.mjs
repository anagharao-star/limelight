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
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json'
};

const SHOWS = [
  ['baywatch', 0], ['murder', 1], ['doc', 2], ['bear', 3],
  ['bestmed', 4], ['sports', 5], ['news', 6]
];

function startServer(port = 8794) {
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

const { server, base } = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 600, height: 1100 } });

await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=600`, { waitUntil: 'networkidle' });
await page.evaluate(async () => { await document.fonts.ready; });
await page.waitForSelector('.cp-w-narrow-card', { timeout: 15000 });
await page.waitForFunction(() => {
  const t = document.querySelector('.cp-w-slice--top');
  return t && t.complete && t.naturalWidth > 0;
}, { timeout: 15000 });
await page.waitForTimeout(800);

const rows = [];
let bearRef = null;

for (const [name, idx] of SHOWS) {
  await page.evaluate(i => window.CutoutWeb?.setShow(i), idx);
  await page.waitForFunction(
    ([showName]) => document.querySelector('.cp-w-narrow-card')?.dataset.show === showName,
    [name],
    { timeout: 8000 }
  );
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.evaluate(() => {
    if (window.CutoutWeb?.scrollLimelightIntoView) window.CutoutWeb.scrollLimelightIntoView(36);
  });
  await page.waitForTimeout(400);

  const m = await page.evaluate(() => {
    const card = document.querySelector('.cp-w-narrow-card');
    const media = card?.querySelector('.cp-w-portrait-media');
    const cut = card?.querySelector('.cp-w-portrait-cut');
    const cr = card?.getBoundingClientRect();
    const mr = media?.getBoundingClientRect();
    const cutNat = cut ? { nw: cut.naturalWidth, nh: cut.naturalHeight } : null;
    const cutR = cut?.getBoundingClientRect();
    let distortion = null;
    if (cut && cutNat?.nw && cutR) {
      const fitW = cutNat.nw / cutNat.nh > cutR.width / cutR.height
        ? cutR.height * (cutNat.nw / cutNat.nh) : cutR.width;
      const fitH = cutNat.nw / cutNat.nh > cutR.width / cutR.height
        ? cutR.height : cutR.width / (cutNat.nw / cutNat.nh);
      const of = getComputedStyle(cut).objectFit;
      if (of === 'fill' && cutNat.nw) {
        const sx = cutR.width / cutNat.nw;
        const sy = cutR.height / cutNat.nh;
        distortion = Math.abs(1 - Math.min(sx, sy) / Math.max(sx, sy)) * 100;
      } else if (cutR.width && cutR.height) {
        distortion = 0;
      }
    }
    const plate = card?.querySelector('.cp-w-portrait-plate');
    const plateClip = plate ? getComputedStyle(plate).clipPath : '';
    const cutFit = cut ? getComputedStyle(cut).objectFit : '';
    const glass = card?.querySelector('.cp-cta-glass');
    const glassBr = glass ? getComputedStyle(glass).borderRadius : '';
    const sidePour = (() => {
      if (!cut || !cr) return null;
      const cutL = cut.getBoundingClientRect().left;
      const cutR = cut.getBoundingClientRect().right;
      const tol = 2;
      return cutL >= cr.left - tol && cutR <= cr.right + tol;
    })();
    return {
      card: cr ? { top: cr.top, left: cr.left, width: cr.width, height: cr.height } : null,
      media: mr ? { top: mr.top, left: mr.left, width: mr.width, height: mr.height } : null,
      cutFit, distortion, sidePour, plateClip: plateClip?.slice(0, 60),
      glassBorderRadius: glassBr
    };
  });

  const shot = `qa-600-${idx}-${name}.png`;
  await page.screenshot({ path: join(out, shot) });

  if (name === 'bear') bearRef = m.card;
  const delta = bearRef && m.card
    ? {
      dTop: +(m.card.top - bearRef.top).toFixed(2),
      dLeft: +(m.card.left - bearRef.left).toFixed(2),
      dW: +(m.card.width - bearRef.width).toFixed(2),
      dH: +(m.card.height - bearRef.height).toFixed(2)
    }
    : null;

  rows.push({ name, idx, ...m, delta, shot });
  const glassOk = m.glassBorderRadius === '8px';
  console.log(JSON.stringify({
    name, card: m.card, delta, sidePour: m.sidePour, cutFit: m.cutFit,
    distortion: m.distortion, glassBorderRadius: m.glassBorderRadius, glassOk
  }));
  if (!glassOk) process.exitCode = 1;
}

await browser.close();
server.close();
console.log('\nBear ref:', bearRef);