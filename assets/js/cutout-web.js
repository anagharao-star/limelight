/* C · Cutout — FOX One Web Hub with responsive Limelight section. */
(() => {
  'use strict';
  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const CARD = D.CARD;

  let root, unitEl, showIdx = 0, added = new Set(), playing = false;

  const shelf = (title, items) => `
    <section class="cp-w-shelf">
      <h2>${D.esc(title)}</h2>
      <div class="cp-w-rail">${items.join('')}</div>
    </section>`;

  const tile = (label, bg, num) => `
    <article class="cp-w-tile${num != null ? ' cp-w-top10' : ''}" style="${bg}">
      ${num != null ? `<span class="cp-w-num">${num}</span>` : ''}
      <span class="cp-w-cap">${D.esc(label)}</span>
    </article>`;

  const lineupTiles = ORDER.slice(0, 6).map(k => tile(SHOWS[k].title, TV.cardBg(k), null));
  const top10 = ORDER.map((k, i) => tile(SHOWS[k].title, TV.cardBg(k), i + 1));

  const recapTiles = [
    tile('Chiefs vs Bills', 'background:linear-gradient(120deg,#0e2a52,#3a74c4)', null),
    tile('Lakers vs Celtics', 'background:linear-gradient(120deg,#5a1414,#d86a3a)', null),
    tile('Yankees vs Red Sox', 'background:linear-gradient(120deg,#142a5a,#c42a3a)', null),
    tile('US Open Final', 'background:linear-gradient(120deg,#0a3a2a,#3ac47a)', null)
  ];

  const newsTiles = [
    tile('Election Night', TV.cardBg('news'), null),
    tile('Morning Brief', 'background:linear-gradient(120deg,#2a3442,#4a5a72)', null),
    tile('Weather Alert', 'background:linear-gradient(120deg,#1a3a5a,#5a8ac4)', null)
  ];

  function widescreenUnit(key) {
    const s = SHOWS[key];
    const tone = D.matteFromShow(s);
    const plate = D.plateStyle(s);
    const cut = s.cut && s.cut.cut ? s.cut.cut : null;
    const on = added.has(key);
    const m = D.MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    const cR = 1920 - (CARD.x + CARD.w);
    const clipWin = `inset(${CARD.y}px ${cR}px ${1080 - CARD.y - CARD.h}px ${CARD.x}px round ${CARD.r}px)`;
    const clipCut = `inset(0px ${cR}px ${1080 - CARD.y - CARD.h}px ${CARD.x}px round 0px 0px ${CARD.r}px ${CARD.r}px)`;

    return `
      <div class="cp-w-unit cp-w-wide" data-show="${key}" style="--cp-glow:${tone.glow};--cp-base:${tone.css};--cp-bleed:${tone.bleed}">
        <div class="cp-w-glow" aria-hidden="true"></div>
        <div class="cp-w-lr-root">
          <div class="cp-w-lr-canvas">
            <div class="cp-w-win" style="clip-path:${clipWin}">
              <div class="cp-w-plate" style="${plate}">
                <img class="cp-w-art" src="${TV.root}${s.img.hero}" alt="">
                <video class="cp-w-video" muted playsinline preload="auto"></video>
                <div class="cp-w-corner" aria-hidden="true"></div>
              </div>
            </div>
            ${cut ? `<div class="cp-w-cutwin" style="clip-path:${clipCut}">
              <div class="cp-w-plate" style="${plate}">
                <img class="cp-w-cut-art" src="${TV.root}${cut}" alt="">
              </div>
            </div>` : ''}
          </div>
        </div>
        <div class="cp-w-lock">
          <img class="cp-w-logo" src="${TV.root}${s.img.logo}" alt="${D.esc(s.title)}">
          ${D.metaRowHtml(m.parts, m.racing)}
          <p class="cp-m-callout">${D.esc(D.statusUpper(s))}</p>
          ${s.card.progress ? `<div class="cp-m-progress"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>` : ''}
          <div class="cp-m-actions">
            ${D.ctaPrimary(s.card, on)}
            ${D.ctaSecondary(m.secondary)}
          </div>
        </div>
      </div>`;
  }

  function mobileUnit(key) {
    const s = SHOWS[key];
    const tone = D.matteFromShow(s);
    const on = added.has(key);

    return `
      <article class="cp-m-card cp-w-narrow-card" data-show="${key}">
        <div class="cp-m-card-inner" style="--cp-matte:${tone.css};--cp-matte2:${tone.css2};--cp-glow:${tone.glow};--cp-bleed:${tone.bleed}">
          <div class="cp-m-card-glow" aria-hidden="true"></div>
          <div class="cp-m-card-rest">
            ${D.verticalMediaHtml(key, tone)}
            <div class="cp-m-card-body">${D.verticalCardBodyHtml(key, on)}</div>
          </div>
        </div>
      </article>`;
  }

  function applyLrScale() {
    const wide = unitEl.querySelector('.cp-w-wide');
    if (!wide) return;
    const host = wide.querySelector('.cp-w-lr-root');
    if (!host) return;
    const scale = host.clientWidth / CARD.w;
    host.style.setProperty('--cp-lr-scale', scale.toFixed(6));
  }

  function paintUnit() {
    const key = ORDER[showIdx];
    const wide = widescreenUnit(key);
    const narrow = mobileUnit(key);
    unitEl.innerHTML = `<div class="cp-w-unit-stack">${wide}${narrow}</div>`;
    const w = unitEl.querySelector('.cp-w-wide');
    if (w) w.classList.toggle('is-playing', playing);
    requestAnimationFrame(() => { applyLrScale(); requestAnimationFrame(applyLrScale); });
    bindUnit();
  }

  function resetPlay() {
    playing = false;
    const v = unitEl.querySelector('.cp-w-video');
    if (v) { v.pause(); v.removeAttribute('src'); }
    paintUnit();
  }

  function startPlay() {
    const key = ORDER[showIdx];
    const s = SHOWS[key];
    playing = true;
    paintUnit();
    const v = unitEl.querySelector('.cp-w-video');
    TV.setMedia(v, s);
    if (TV.hasMedia(v)) { v.currentTime = 0; v.play().catch(() => {}); }
    unitEl.querySelector('.cp-w-wide').classList.add('is-playing');
  }

  function bindUnit() {
    unitEl.querySelectorAll('.cp-cta-primary').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintUnit();
          return;
        }
        if (playing) resetPlay();
        else startPlay();
      });
    });
    unitEl.querySelectorAll('.cp-cta-glass').forEach(btn => {
      btn.addEventListener('click', () => TV.toast && TV.toast('Saved', SHOWS[ORDER[showIdx]].title));
    });
  }

  function mount(host) {
    root = host;
    root.innerHTML = `
      <div class="cp-w-page">
        <header class="cp-w-nav">
          <img src="${TV.root}assets/img/foxone-logo.png" alt="FOX ONE" class="cp-w-nav-logo">
          <nav class="cp-w-nav-links">
            <a href="#" aria-current="page">Home</a>
            <a href="#">Live</a>
            <a href="#">Hubs</a>
            <a href="#">My Stuff</a>
          </nav>
          <div class="cp-w-nav-icons">${TV.icon('search')} ${TV.icon('user')}</div>
        </header>
        <section class="cp-w-hero-banner" aria-label="Hero">
          <div class="cp-w-hero-inner" style="background:linear-gradient(120deg,#121212 0%,#2a1a40 50%,#0a1628 100%)">
            <p class="cp-w-eyebrow">Featured on FOX One</p>
            <h1>Your hub for live sports, news &amp; entertainment</h1>
            <button type="button" class="cp-w-hero-cta">Explore FOX One</button>
          </div>
        </section>
        ${shelf('Live Lineup', lineupTiles)}
        ${shelf('Top 10', top10)}
        <section class="cp-w-limelight" id="cp-limelight">
          <h2>Limelight</h2>
          <div class="cp-w-unit-host"></div>
        </section>
        ${shelf('Game Recaps', recapTiles)}
        ${shelf('FOX News Highlights', newsTiles)}
        <footer class="cp-w-foot">
          <img src="${TV.root}assets/img/foxone-logo.png" alt="" class="cp-w-foot-logo">
          <p>© FOX One · PLACEHOLDER prototype footer</p>
        </footer>
      </div>`.replace(/<\/?motion\.div>/g, t => t.replace('motion.', ''));

    unitEl = root.querySelector('.cp-w-unit-host');
    paintUnit();
    addEventListener('resize', applyLrScale);

    unitEl.addEventListener('mousemove', e => {
      const wide = unitEl.querySelector('.cp-w-wide');
      if (!wide || playing) return;
      const r = wide.querySelector('.cp-w-lr-root')?.getBoundingClientRect() || wide.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      wide.style.setProperty('--cp-parx', String(px * 8));
      wide.style.setProperty('--cp-pary', String(py * 6));
    });
  }

  function setShow(n) {
    resetPlay();
    showIdx = Math.max(0, Math.min(ORDER.length - 1, n));
    paintUnit();
    if (window.CP_SYNC_TITLE_SELECT) CP_SYNC_TITLE_SELECT(showIdx);
    return showIdx;
  }

  window.CutoutWeb = { mount, resetPlay, setShow, getShowIdx: () => showIdx };
})();