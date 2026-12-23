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
const V = 'anaghapolish4';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml'
};

function startServer(port = 4288) {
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

async function holdWebRest(page) {
  await page.evaluate(() => {
    window.CutoutWeb?.setViewportAutoplayEnabled?.(false);
    window.CutoutWeb?.resetPlay?.();
    window.CutoutWeb?.clearDwell?.();
  });
}

async function webAutoplay(page) {
  await page.evaluate(() => {
    if (window.CutoutWeb?.beginPlay) {
      window.CutoutWeb.beginPlay();
      return;
    }
    document.querySelector('.cp-w-narrow-card')?.classList.add('is-playing');
    const v = document.querySelector('.cp-w-video');
    if (v) {
      v.style.opacity = '1';
      v.play().catch(() => {});
    }
    window.CutoutWeb?.syncNarrowLogoTravel?.(
      document.querySelector('.cp-w-narrow-card')
    );
  });
  await page.waitForTimeout(950);
}

async function measure(page) {
  return page.evaluate(() => {
    const card = document.querySelector('.cp-w-narrow-card');
    const plate = card?.querySelector('.cp-w-portrait-plate');
    const scrim = card?.querySelector('.cp-w-portrait-scrim');
    const v2 = card?.querySelector('.cp-w-portrait-v2-scrim');
    const blur = card?.querySelector('.cp-w-progressive-blur');
    const logo = card?.querySelector('.cp-m-title-logo');
    const actions = card?.querySelector('.cp-m-actions');
    const plateR = plate?.getBoundingClientRect();
    const bgStyle = scrim && getComputedStyle(scrim).backgroundImage;
    const v2Style = v2 && getComputedStyle(v2).backgroundImage;
    const scrimOp = scrim && parseFloat(getComputedStyle(scrim).opacity);
    const v2Op = v2 && parseFloat(getComputedStyle(v2).opacity);
    const blurOp = blur && parseFloat(getComputedStyle(blur).opacity);
    let logoCtaGap = null;
    let logoInkCtaGap = null;
    if (logo && actions) {
      const lb = logo.getBoundingClientRect().bottom;
      const at = actions.getBoundingClientRect().top;
      logoCtaGap = Math.round((at - lb) * 10) / 10;
      if (window.CutoutWeb?.syncNarrowLogoTravel) {
        const body = logo.offsetParent;
        const inkBottom = (() => {
          const natW = logo.naturalWidth;
          const natH = logo.naturalHeight;
          const boxW = logo.offsetWidth;
          const boxH = logo.offsetHeight;
          if (!natW || !natH) return logo.offsetTop + boxH;
          const c = document.createElement('canvas');
          c.width = natW;
          c.height = natH;
          const ctx = c.getContext('2d');
          ctx.drawImage(logo, 0, 0);
          const d = ctx.getImageData(0, 0, natW, natH).data;
          let maxY = -1;
          for (let y = natH - 1; y >= 0; y--) {
            for (let x = 0; x < natW; x++) {
              if (d[(y * natW + x) * 4 + 3] > 8) { maxY = y; break; }
            }
            if (maxY >= 0) break;
          }
          const st = getComputedStyle(logo);
          const s = Math.min(boxW / natW, boxH / natH);
          const rh = natH * s;
          const oy = boxH - rh;
          return logo.offsetTop + oy + (maxY + 1) * s;
        })();
        logoInkCtaGap = Math.round((actions.offsetTop - inkBottom) * 10) / 10;
      }
    }
  const parseStops = (bg) => {
      if (!bg || bg === 'none') return [];
      const stops = [];
      const re = /(rgba?\([^)]+\)|#[0-9a-fA-F]+|color-mix\([^)]+\)|transparent)\s+([\d.]+%)/g;
      let m;
      while ((m = re.exec(bg))) stops.push({ color: m[1].slice(0, 24), at: m[2] });
      return stops.slice(-6);
    };
    return {
      playing: card?.classList.contains('is-playing'),
      scrimVisible: scrimOp > 0.5,
      v2Visible: v2Op > 0.5,
      blurVisible: blurOp > 0.05,
      scrimBgLen: bgStyle?.length || 0,
      v2BgLen: v2Style?.length || 0,
      bgMatch: bgStyle === v2Style || (card?.classList.contains('is-playing') ? v2Style : bgStyle),
      activeScrimStops: parseStops(
        card?.classList.contains('is-playing') ? v2Style : bgStyle
      ),
      plateH: plateR ? Math.round(plateR.height) : null,
      logoCtaGap,
      logoInkCtaGap
    };
  });
}

const SHOTS = [
  ['600', 'bear', 3],
  ['360', 'bear', 3],
  ['600', 'doc', 2],
  ['600', 'sports', 5],
  ['360', 'sports', 5],
  ['360', 'news', 6]
];

async function main() {
  await mkdir(ART, { recursive: true });
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  const measures = [];

  try {
    for (const [bp, show, idx] of SHOTS) {
      for (const mode of ['rest', 'autoplay']) {
        const vw = bp === '600' ? 600 : 360;
        const page = await browser.newPage({ viewport: { width: vw, height: 1200 }, deviceScaleFactor: 2 });
        await page.goto(`${base}/prototypes/c-cutout.html?view=web&bp=${bp}&title=${idx}&v=${V}`, {
          waitUntil: 'networkidle',
          timeout: 120000
        });
        await holdWebRest(page);
        await page.waitForSelector('.cp-w-narrow-card', { timeout: 60000 });
        if (mode === 'autoplay') await webAutoplay(page);
        else await page.waitForTimeout(400);

        const file = `qa-${bp}-${show}-${mode}.png`;
        const card = page.locator('.cp-w-narrow-card');
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(250);
        const box = await card.boundingBox();
        await page.screenshot({
          path: join(ART, file),
          clip: box || undefined
        });
        const m = await measure(page);
        measures.push({ bp, show, mode, file, ...m });
        console.log(JSON.stringify({ bp, show, mode, file, logoCtaGap: m.logoCtaGap, logoInkCtaGap: m.logoInkCtaGap, blurVisible: m.blurVisible }));
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('MEASURES', JSON.stringify(measures, null, 2));
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});