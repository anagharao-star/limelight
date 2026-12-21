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
  '.json': 'application/json'
};

function serve(req, res) {
  let path = req.url.split('?')[0];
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
}

const server = createServer(serve);
const PORT = 8791;
await new Promise(r => server.listen(PORT, r));
const base = `http://127.0.0.1:${PORT}/prototypes/c-cutout.html?view=web`;

const browser = await chromium.launch();
const page = await browser.newPage();

/** Frame Limelight with Top 10 above and Game Recaps below visible. */
async function scrollToLimelightFramed() {
  await page.evaluate(() => {
    const scene = document.querySelector('.cp-w-scene');
    const bg = document.querySelector('.cp-w-bg');
    if (!scene || !bg || !bg.naturalHeight) return;
    const imgH = bg.clientHeight;
    const scale = imgH / bg.naturalHeight;
    const sceneStyle = getComputedStyle(scene);
    const slotTop = parseFloat(sceneStyle.getPropertyValue('--cp-slot-top') || '0.54');
    const slotH = parseFloat(sceneStyle.getPropertyValue('--cp-slot-height') || '0.28');
    const yTop = slotTop * imgH - scale * 100;
    const yBot = (slotTop + slotH) * imgH + scale * 88;
    const mid = (yTop + yBot) / 2;
    const vh = window.innerHeight;
    window.scrollTo({ top: Math.max(0, mid - vh * 0.48), behavior: 'instant' });
  });
  await page.waitForTimeout(500);
}

async function setBp(id) {
  await page.click(`.cp-bp-btn[data-bp="${id}"]`);
  await page.waitForFunction(
    bp => document.querySelector('.cp-w-scene')?.dataset.bp === bp
      && document.querySelector('.cp-w-bg')?.complete,
    id,
    { timeout: 8000 }
  );
  await page.waitForTimeout(400);
}

async function shot(name, opts = {}) {
  const keep = opts === false || opts.scroll === 'keep';
  if (!keep) await scrollToLimelightFramed();
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/${name}` });
}

async function hoverLimelight() {
  await scrollToLimelightFramed();
  const box = await page.$eval('.cp-w-unit-host', el => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.45 };
  });
  await page.mouse.move(8, 8);
  await page.waitForTimeout(80);
  await page.mouse.move(box.x, box.y);
  await page.waitForTimeout(900);
}

async function videoState() {
  return page.evaluate(() => {
    const mode = document.querySelector('.cp-w-scene')?.dataset.bpMode;
    const root = mode === 'narrow'
      ? document.querySelector('.cp-w-narrow-card')
      : document.querySelector('.cp-w-wide');
    const v = root?.querySelector('.cp-w-video');
    if (!v) return { found: false, mode };
    return {
      found: true,
      mode,
      playingUi: root?.classList.contains('is-playing'),
      paused: v.paused,
      currentTime: v.currentTime,
      readyState: v.readyState,
      hasSrc: !!(v.currentSrc || v.getAttribute('src'))
    };
  });
}

await page.setViewportSize({ width: 1440, height: 1040 });
await page.goto(base);
await page.waitForSelector('.cp-w-unit-host', { timeout: 12000 });
await page.waitForTimeout(600);

const defaultBp = await page.$eval('.cp-bp-btn.on', el => el.dataset.bp);
if (defaultBp !== '1920') throw new Error(`Expected default bp 1920+, got ${defaultBp}`);

await shot('verify-v2-1920-rest.png');
await hoverLimelight();
const hover1920 = await videoState();
await shot('verify-v2-1920-hover.png', { scroll: 'keep' });
console.log('1920+ hover video:', JSON.stringify(hover1920, null, 2));
if (!hover1920.found || hover1920.paused || hover1920.readyState < 2) {
  throw new Error(`1920+ hover video not playing: ${JSON.stringify(hover1920)}`);
}

for (const id of ['1280', '960']) {
  await setBp(id);
  await shot(`verify-v2-${id}-rest.png`);
}

await setBp('600');
await shot('verify-v2-600-rest.png');

await setBp('360');
await hoverLimelight();
const hover360 = await videoState();
await shot('verify-v2-360-hover.png', { scroll: 'keep' });
console.log('360 hover video:', JSON.stringify(hover360, null, 2));
if (!hover360.found || hover360.paused || hover360.readyState < 2) {
  throw new Error(`360 hover video not playing: ${JSON.stringify(hover360)}`);
}

await browser.close();
server.close();
console.log('Saved 6 v2 verification screenshots to', out);