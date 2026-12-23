#!/usr/bin/env node
/** QA captures for Web gradient, 1280 sizing, 600 placement, narrow autoplay. */
import { chromium } from '@playwright/test';
import { createServer } from 'http';
import { readFileSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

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

function startServer(port = 8793) {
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

async function openWeb(page, base, { bp, title }) {
  const q = new URLSearchParams({ view: 'web' });
  if (bp !== '1920') q.set('bp', bp);
  if (title != null) q.set('title', String(title));
  await page.goto(`${base}/prototypes/c-cutout.html?${q}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    if (window.CutoutWeb?.scrollLimelightIntoView) window.CutoutWeb.scrollLimelightIntoView(36);
  });
  await page.waitForTimeout(500);
}

async function snap(page, name) {
  await page.screenshot({ path: join(out, name), fullPage: false });
  console.log('wrote', join(out, name));
}

const { server, base } = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage();

try {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openWeb(page, base, { bp: '1920', title: 0 });
  await snap(page, 'qa-web-1920-baywatch.png');

  await openWeb(page, base, { bp: '1920', title: 4 });
  await snap(page, 'qa-web-1920-bestmed.png');

  await page.setViewportSize({ width: 1280, height: 800 });
  await openWeb(page, base, { bp: '1280', title: 1 });
  await snap(page, 'qa-web-1280-murder.png');

  await page.setViewportSize({ width: 600, height: 900 });
  await openWeb(page, base, { bp: '600', title: 0 });
  await snap(page, 'qa-web-600-placement.png');

  await openWeb(page, base, { bp: '600', title: 1 });
  await page.evaluate(() => {
    window.CutoutWeb?.setViewportAutoplayEnabled?.(false);
    window.CutoutWeb?.beginPlay?.();
  });
  await page.waitForTimeout(900);
  await snap(page, 'qa-web-600-autoplay.png');

  await page.setViewportSize({ width: 360, height: 780 });
  await openWeb(page, base, { bp: '360', title: 1 });
  await page.evaluate(() => {
    window.CutoutWeb?.setViewportAutoplayEnabled?.(false);
    window.CutoutWeb?.beginPlay?.();
  });
  await page.waitForTimeout(900);
  await snap(page, 'qa-web-360-autoplay.png');
} finally {
  await browser.close();
  server.close();
}