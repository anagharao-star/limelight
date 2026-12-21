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

const SHOTS = [
  { file: 'qa-web-1920-baywatch.png', view: 'web', bp: '1920', title: 0, vw: 1920, vh: 1400 },
  { file: 'qa-web-1280-murder.png', view: 'web', bp: '1280', title: 1, vw: 1280, vh: 1200 },
  { file: 'qa-web-1280-doc.png', view: 'web', bp: '1280', title: 2, vw: 1280, vh: 1200 },
  { file: 'qa-web-960-baywatch.png', view: 'web', bp: '960', title: 0, vw: 960, vh: 1100 },
  ...ORDER.map((k, i) => ({ file: `qa-web-600-${k}.png`, view: 'web', bp: '600', title: i, vw: 600, vh: 1200 })),
  { file: 'qa-web-360-baywatch.png', view: 'web', bp: '360', title: 0, vw: 360, vh: 1100 },
  { file: 'qa-web-360-news.png', view: 'web', bp: '360', title: 6, vw: 360, vh: 1100 },
  { file: 'qa-app-portrait-bestmed.png', view: 'app', title: 4, state: 'rest', vw: 1280, vh: 1200 },
  { file: 'qa-app-portrait-news.png', view: 'app', title: 6, state: 'rest', vw: 1280, vh: 1200 },
  { file: 'qa-app-v2-baywatch.png', view: 'app', title: 0, state: 'v2', vw: 1280, vh: 1200 },
  { file: 'qa-app-landscape-baywatch.png', view: 'app', title: 0, orientation: 'landscape', vw: 1280, vh: 900 }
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

async function scrollWebLimelight(page) {
  await page.evaluate(() => {
    const rail = document.querySelector('.cp-w-limelight-rail');
    if (!rail) return;
    const r = rail.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top - 80, behavior: 'instant' });
  });
  await page.waitForTimeout(300);
}

async function main() {
  await mkdir(ART, { recursive: true });
  const { server, base } = await startServer();
  const browser = await chromium.launch();

  try {
    for (const shot of SHOTS) {
      const page = await browser.newPage({ viewport: { width: shot.vw, height: shot.vh } });
      const q = new URLSearchParams({
        view: shot.view,
        title: String(shot.title),
        state: shot.state || 'rest',
        v: 'cutoutqa33'
      });
      if (shot.bp) q.set('bp', shot.bp);
      await page.goto(`${base}/prototypes/c-cutout.html?${q}`, { waitUntil: 'networkidle', timeout: 120000 });

      if (shot.view === 'web' && shot.bp) {
        await page.evaluate(bp => window.CutoutWeb && window.CutoutWeb.setBreakpoint(bp), shot.bp);
        await page.waitForTimeout(400);
        await holdWebRest(page);
        await scrollWebLimelight(page);
      }

      await pickTitle(page, shot.title);

      if (shot.view === 'app') {
        if (shot.orientation === 'landscape') {
          await page.click('.cp-app-seg[data-app-seg="orientation"] button[data-val="landscape"]');
          await page.waitForTimeout(700);
        } else if (shot.state === 'v2') {
          await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('v2'));
          await page.waitForTimeout(700);
        } else {
          await page.evaluate(() => window.AppCutout && window.AppCutout.setLimelightState('rest'));
          await page.waitForTimeout(400);
        }
      }

      await page.waitForTimeout(350);
      await page.screenshot({ path: join(ART, shot.file), fullPage: shot.view === 'web' });
      await page.close();
      console.log('wrote', shot.file);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('QA screenshots saved under', ART);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});