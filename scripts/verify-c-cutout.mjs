#!/usr/bin/env node
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const ART = '/opt/cursor/artifacts';
const ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];
const MIN_GAP = 16;

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function startServer(port = 4177) {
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

const SHOTS = [
  ...ORDER.map((_, i) => ({ file: `verify-app-${ORDER[i]}.png`, view: 'app', title: i, state: 'rest' })),
  { file: 'verify-app-v2-baywatch.png', view: 'app', title: 0, state: 'v2' },
  { file: 'verify-web-600-baywatch.png', view: 'web', bp: '600', title: 0 },
  { file: 'verify-web-600-doc.png', view: 'web', bp: '600', title: 2 },
  { file: 'verify-web-600-sports.png', view: 'web', bp: '600', title: 5 },
  { file: 'verify-web-360-baywatch.png', view: 'web', bp: '360', title: 0 },
  { file: 'verify-web-360-doc.png', view: 'web', bp: '360', title: 2 },
  { file: 'verify-web-360-murder.png', view: 'web', bp: '360', title: 1 }
];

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

function expectedCardSize(shot) {
  if (shot.view === 'app' || shot.bp === '600') return { w: 370, h: 555 };
  if (shot.bp === '360') return { w: 296, h: 444 };
  return null;
}

async function measure(page, shot) {
  return page.evaluate(
    ({ minGap, isApp }) => {
      const card = isApp
        ? document.querySelector('.app-ll-card')
        : document.querySelector('.cp-w-narrow-card');
      const cutout = isApp
        ? document.querySelector('.app-ll-cutout')
        : document.querySelector('.cp-w-portrait-cut');
      const carousel = isApp
        ? document.querySelector('.app-feed__img--top')
        : document.querySelector('.cp-w-slice--top');
      if (!card || !cutout) return { err: 'missing card or cutout' };

      const cardR = card.getBoundingClientRect();
      const cutR = cutout.getBoundingClientRect();
      const cardW = parseFloat(getComputedStyle(card).width) || cardR.width;
      const cardH = parseFloat(getComputedStyle(card).height) || cardR.height;

      let carouselBottom = 0;
      if (carousel) {
        const cr = carousel.getBoundingClientRect();
        carouselBottom = cr.bottom;
      } else {
        const slice = document.querySelector('.cp-w-hub-top');
        if (slice) carouselBottom = slice.getBoundingClientRect().bottom;
      }

      const gap = cutR.top - carouselBottom;
      return {
        cardW,
        cardH,
        gap,
        minGap,
        okGap: gap >= minGap
      };
    },
    { minGap: MIN_GAP, isApp: shot.view === 'app' }
  );
}

async function main() {
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  const errors = [];

  try {
    for (const shot of SHOTS) {
      const vw = shot.view === 'app' ? 1280 : shot.bp === '360' ? 360 : 600;
      const vh = shot.view === 'app' ? 1200 : 1200;
      const page = await browser.newPage({ viewport: { width: vw, height: vh } });
      const q = `view=${shot.view}${shot.bp ? `&bp=${shot.bp}` : ''}&title=${shot.title}&state=${shot.state || 'rest'}&v=cutoutcarousel32`;
      await page.goto(`${base}/prototypes/c-cutout.html?${q}`, { waitUntil: 'networkidle', timeout: 120000 });

      await pickTitle(page, shot.title);
      if (shot.view === 'web') {
        await holdWebRest(page);
        await page.waitForTimeout(400);
      }
      if (shot.view === 'app' && shot.state === 'v2') {
        await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('v2'));
        await page.waitForTimeout(600);
      } else if (shot.view === 'app') {
        const restBtn = page.locator('.cp-app-seg[data-app-seg="ll"] button').filter({ hasText: 'Rest' });
        if (await restBtn.count()) await restBtn.click();
        await page.waitForTimeout(400);
      }

      const exp = expectedCardSize(shot);
      if (exp) {
        const m = await measure(page, shot);
        if (m.err) errors.push(`${shot.file}: ${m.err}`);
        else {
          if (Math.abs(m.cardW - exp.w) > 1) errors.push(`${shot.file}: card width ${m.cardW.toFixed(1)} expected ${exp.w}`);
          if (Math.abs(m.cardH - exp.h) > 1) errors.push(`${shot.file}: card height ${m.cardH.toFixed(1)} expected ${exp.h}`);
          if (!m.okGap) errors.push(`${shot.file}: carousel/cutout gap ${m.gap.toFixed(1)}px < ${MIN_GAP}px`);
        }
      }

      if (shot.view === 'app' && shot.state !== 'v2') {
        for (let ti = 0; ti < ORDER.length; ti++) {
          await pickTitle(page, ti);
          await page.waitForTimeout(200);
          const m = await measure(page, shot);
          if (m.err || !m.okGap) {
            errors.push(`app ${ORDER[ti]} carousel gap: ${m.err || `${m.gap?.toFixed(1)}px`}`);
            break;
          }
        }
      }

      await page.screenshot({ path: join(ART, shot.file), fullPage: true });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('All verifications passed. Screenshots in', ART);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});