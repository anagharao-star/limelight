/* C · Cutout — FOX One Web Hub (breakpoint PNG backgrounds + Limelight slot). */
(() => {
  'use strict';
  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const CARD = D.CARD;
  const BP_ROOT = 'assets/img/web-breakpoints/';

  /* Slot geometry locked to Figma empty Limelight rectangles (node 12805:110964). */
  const BREAKPOINTS = [
    { id: '1920', min: 1920, file: 'bp-1920.png', w: 1920, h: 3244,
      slot: { top: 0.5425, height: 0.2870, left: 0.0417, right: 0.0417 } },
    { id: '1280', min: 1280, file: 'bp-1280.png', w: 1280, h: 2605,
      slot: { top: 0.6000, height: 0.2257, left: 0.0625, right: 0.0625 } },
    { id: '960', min: 960, file: 'bp-960.png', w: 960, h: 2463,
      slot: { top: 0.6358, height: 0.1855, left: 0.0833, right: 0.0833 } },
    { id: '600', min: 600, file: 'bp-600.png', w: 600, h: 2532,
      slot: { top: 0.5502, height: 0.2713, left: 0.0533, right: 0.0533 } },
    { id: '360', min: 0, file: 'bp-360.png', w: 360, h: 2160,
      slot: { top: 0.6324, height: 0.1972, left: 0.0889, right: 0.0889 } }
  ];

  let root, sceneEl, slotEl, unitEl, showIdx = 0, added = new Set(), playing = false, activeBp = BREAKPOINTS[0];

  function pickBreakpoint() {
    const w = window.innerWidth;
    for (const bp of BREAKPOINTS) if (w >= bp.min) return bp;
    return BREAKPOINTS[BREAKPOINTS.length - 1];
  }

  function applyBreakpoint(bp) {
    activeBp = bp;
    if (!sceneEl) return;
    sceneEl.style.setProperty('--cp-img-w', bp.w);
    sceneEl.style.setProperty('--cp-img-h', bp.h);
    sceneEl.style.setProperty('--cp-slot-top', bp.slot.top);
    sceneEl.style.setProperty('--cp-slot-height', bp.slot.height);
    sceneEl.style.setProperty('--cp-slot-left', bp.slot.left);
    sceneEl.style.setProperty('--cp-slot-right', bp.slot.right);
    sceneEl.dataset.bp = bp.id;
    const img = sceneEl.querySelector('.cp-w-bg');
    if (img) {
      const src = `${TV.root}${BP_ROOT}${bp.file}`;
      if (img.getAttribute('src') !== src) img.src = src;
    }
  }

  function clipPaths() {
    const cR = 1920 - (CARD.x + CARD.w);
    const clipWin = `inset(${CARD.y}px ${cR}px ${1080 - CARD.y - CARD.h}px ${CARD.x}px round ${CARD.r}px)`;
    const clipCut = `inset(0px ${cR}px ${1080 - CARD.y - CARD.h}px ${CARD.x}px round 0px 0px ${CARD.r}px ${CARD.r}px)`;
    return { clipWin, clipCut };
  }

  function widescreenUnit(key) {
    const s = SHOWS[key];
    const skin = D.skinStyle(s);
    const cut = s.cut && s.cut.cut ? s.cut.cut : null;
    const on = added.has(key);
    const { clipWin, clipCut } = clipPaths();
    return `
      <div class="cp-w-unit cp-w-wide" data-show="${key}" style="${skin}">
        <div class="cp-w-glow" aria-hidden="true">
          <i class="cp-w-halo"></i><i class="cp-w-crown"></i>
        </div>
        <div class="cp-w-lr-root">
          <div class="cp-w-lr-canvas">
            <div class="cp-w-win" style="clip-path:${clipWin}">
              <div class="cp-w-plate" style="${D.plateStyle(s)}">
                <img class="cp-w-art" src="${TV.root}${s.img.hero}" alt="">
                <video class="cp-w-video" muted playsinline preload="auto"></video>
                <div class="cp-w-corner" aria-hidden="true"></div>
              </div>
            </div>
            ${cut ? `<div class="cp-w-cutwin" style="clip-path:${clipCut}">
              <div class="cp-w-plate" style="${D.plateStyle(s)}">
                <img class="cp-w-cut-art" src="${TV.root}${cut}" alt="">
              </div>
            </div>` : ''}
          </div>
        </div>
        <div class="cp-w-lock">
          <img class="cp-w-logo" src="${TV.root}${s.img.logo}" alt="${D.esc(s.title)}">
          ${D.webMetaRow(s.card)}
          <p class="cp-w-callout">${D.esc(D.statusUpper(s))}</p>
          ${s.card.progress ? `<div class="cp-w-progress"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>` : ''}
          ${D.webCtaRow(s.card, on)}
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
            ${D.verticalMediaHtml(key, tone, { web: true })}
            <div class="cp-m-card-body">${D.verticalCardBodyHtml(key, on)}</div>
          </div>
        </div>
      </article>`;
  }

  function applyLrScale() {
    const wide = unitEl && unitEl.querySelector('.cp-w-wide');
    if (!wide || !slotEl) return;
    const host = wide.querySelector('.cp-w-lr-root');
    if (!host) return;
    const sw = slotEl.clientWidth;
    const sh = slotEl.clientHeight;
    if (!sw || !sh) return;
    if (window.innerWidth >= 960) {
      const key = ORDER[showIdx];
      const outPx = (SHOWS[key]?.cut?.out) ?? 90;
      const ls = (sw / CARD.w) * 1.012;
      const breakout = outPx * ls;
      const topGap = 28;
      let lift = Math.round(Math.max(36, Math.min(88, 18 + sh * 0.042 + 26 * ls)));
      if (activeBp.id === '1280') lift += 24;
      slotEl.style.setProperty('--cp-slot-lift', `${lift}px`);
      const maxByVertical = sh - lift - breakout - topGap;
      const ch = Math.min(sw / 2.4, sh * 0.77, maxByVertical);
      wide.style.width = '100%';
      wide.style.height = `${Math.max(ch, 120)}px`;
      wide.style.aspectRatio = 'auto';
      host.style.setProperty('--cp-lr-scale', ls.toFixed(6));
      return;
    }
    slotEl.style.removeProperty('--cp-slot-lift');
    wide.style.width = '';
    wide.style.height = '';
    host.style.removeProperty('--cp-lr-scale');
  }

  function paintUnit(crossfade) {
    const key = ORDER[showIdx];
    const html = `<div class="cp-w-unit-stack">${widescreenUnit(key)}${mobileUnit(key)}</div>`;
    if (crossfade) {
      unitEl.classList.add('is-crossfading');
      requestAnimationFrame(() => {
        unitEl.innerHTML = html;
        const w = unitEl.querySelector('.cp-w-wide');
        if (w) w.classList.toggle('is-playing', playing);
        applyLrScale();
        bindUnit();
        requestAnimationFrame(() => unitEl.classList.remove('is-crossfading'));
      });
      return;
    }
    unitEl.innerHTML = html;
    const w = unitEl.querySelector('.cp-w-wide');
    if (w) w.classList.toggle('is-playing', playing);
    requestAnimationFrame(() => { applyLrScale(); requestAnimationFrame(applyLrScale); });
    bindUnit();
  }

  function syncPick() {
    if (window.CP_SYNC_TITLE_SELECT) CP_SYNC_TITLE_SELECT(showIdx);
  }

  function resetPlay() {
    playing = false;
    const v = unitEl && unitEl.querySelector('.cp-w-video');
    if (v) { v.pause(); v.removeAttribute('src'); }
    if (unitEl) paintUnit();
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
    if (!unitEl) return;
    unitEl.querySelectorAll('.cp-w-btn, .cp-cta-primary').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintUnit();
          return;
        }
        if (act === 'info' || act === 'secondary') {
          TV.toast && TV.toast('Series details', SHOWS[key].title);
          return;
        }
        if (act === 'watch' || act === 'primary') {
          if (playing) resetPlay();
          else startPlay();
        }
      });
    });
    unitEl.querySelectorAll('.cp-cta-glass').forEach(btn => {
      btn.addEventListener('click', () => TV.toast && TV.toast('Saved', SHOWS[ORDER[showIdx]].title));
    });
  }

  function scrollAnchor() {
    return slotEl || root.querySelector('.cp-w-slot');
  }

  function mount(host) {
    root = host;
    root.innerHTML = `
      <main class="cp-w-hub" aria-label="FOX One Web Hub">
        <div class="cp-w-scene" id="cp-limelight">
          <img class="cp-w-bg" alt="" decoding="async">
          <div class="cp-w-slot">
            <div class="cp-w-unit-host"></div>
          </div>
        </div>
      </main>`;

    sceneEl = root.querySelector('.cp-w-scene');
    slotEl = root.querySelector('.cp-w-slot');
    unitEl = root.querySelector('.cp-w-unit-host');

    applyBreakpoint(pickBreakpoint());
    paintUnit();

    addEventListener('resize', () => {
      const next = pickBreakpoint();
      if (next.id !== activeBp.id) applyBreakpoint(next);
      applyLrScale();
    });

    unitEl.addEventListener('mousemove', e => {
      const wide = unitEl.querySelector('.cp-w-wide');
      if (!wide || playing) return;
      const r = wide.querySelector('.cp-w-lr-root')?.getBoundingClientRect() || wide.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      wide.style.setProperty('--cp-parx', String(px * 6));
      wide.style.setProperty('--cp-pary', String(py * 4));
    });
  }

  function setShow(n) {
    const next = Math.max(0, Math.min(ORDER.length - 1, n));
    if (next === showIdx) { syncPick(); return showIdx; }
    playing = false;
    const v = unitEl && unitEl.querySelector('.cp-w-video');
    if (v) { v.pause(); v.removeAttribute('src'); }
    showIdx = next;
    paintUnit(true);
    syncPick();
    return showIdx;
  }

  window.CutoutWeb = { mount, resetPlay, setShow, getShowIdx: () => showIdx, scrollAnchor };
})();