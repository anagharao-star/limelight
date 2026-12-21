/* C · Cutout — FOX One Web Hub (manual breakpoints + Limelight slot). */
(() => {
  'use strict';
  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const CARD = D.CARD;
  const BP_ROOT = 'assets/img/web-breakpoints/';

  const BREAKPOINTS = [
    { id: '1920', label: '1920+', file: 'bp-1920.png', w: 1920, h: 3244, edge: true,
      slot: { top: 0.5425, height: 0.2870, left: 0.0417, right: 0.0417 }, mode: 'wide', liftExtra: 0,
      hub: { top: 0.5425, bot: 0.8295 } },
    { id: '1280', label: '1280', file: 'bp-1280.png', w: 1280, h: 2605, edge: false,
      slot: { top: 0.6230, height: 0.1880, left: 0.0625, right: 0.0625 }, mode: 'wide', liftExtra: 0,
      hub: { top: 0.6230, bot: 0.8110 } },
    { id: '960', label: '960', file: 'bp-960.png', w: 960, h: 2463, edge: false,
      slot: { top: 0.6358, height: 0.1855, left: 0.0833, right: 0.0833 }, mode: 'wide', liftExtra: 0,
      hub: { top: 0.6358, bot: 0.8213 } },
    { id: '600', label: '600', file: 'bp-600.png', w: 600, h: 2520, edge: false,
      slot: { top: 0, height: 1, left: 0, right: 0 }, mode: 'narrow',
      narrow: { w: 370, h: 555, leftPx: 115, railH: 702, padTop: 107, r: 16 }, liftExtra: 0,
      hubSlices: { top: 'web-600-top.png', topH: 1393, bottom: 'web-600-bottom.png', bottomH: 439, railH: 702 } },
    { id: '360', label: '360', file: 'bp-360.png', w: 360, h: 2160, edge: false,
      slot: { top: 0, height: 1, left: 0, right: 0 }, mode: 'narrow',
      narrow: { w: 296, h: 444, leftPx: 32, railH: 534, padTop: 90, r: 16 }, liftExtra: 0,
      hubSlices: { top: 'web-360-top.png', topH: 1364, bottom: 'web-360-bottom.png', bottomH: 352, railH: 534 } }
  ];

  let root, stageEl, sceneEl, slotEl, unitEl;
  let showIdx = 0;
  let added = new Set();
  let reminded = new Set();
  let playing = false;
  let activeBp = BREAKPOINTS[0];
  let hoverArmed = false;
  let hoverTimer = 0;
  let exitTimer = 0;
  let rollTimer = 0;
  let videoMuted = true;
  let viewportIo;
  let dwellTimer = 0;
  const HOVER_MS = 320;
  const DWELL_MS = 1200;
  const EXIT_MS = 350;
  const ROLL_MS = 720;

  const MUTE_ICO = {
    on: '<svg class="ico" viewBox="0 0 24 24"><path d="M11 5.8v12.4a.8.8 0 0 0 1.3.64l5.8-4.7a1 1 0 0 0 .4-.8v-.68a1 1 0 0 0-.4-.8l-5.8-4.7A.8.8 0 0 0 11 5.8z"/><path d="M18.5 8.5L21 11M21 8.5 18.5 11"/></svg>',
    off: '<svg class="ico" viewBox="0 0 24 24"><path d="M11 5.8v12.4a.8.8 0 0 0 1.3.64l5.8-4.7a1 1 0 0 0 .4-.8v-.68a1 1 0 0 0-.4-.8l-5.8-4.7A.8.8 0 0 0 11 5.8z"/><path d="M4.5 9.5v5"/><path d="M19.5 9.5a4.5 4.5 0 0 1 0 5M16.5 7.8a7.5 7.5 0 0 1 0 8.4"/></svg>'
  };

  function bpById(id) {
    return BREAKPOINTS.find(b => b.id === id) || BREAKPOINTS[0];
  }

  function bpFromUrl() {
    const q = (new URLSearchParams(location.search).get('bp') || '1920').toLowerCase();
    return bpById(q);
  }

  function syncBpUrl(id) {
    const u = new URL(location.href);
    u.searchParams.set('view', 'web');
    if (id === '1920') u.searchParams.delete('bp');
    else u.searchParams.set('bp', id);
    history.replaceState(null, '', u.pathname + u.search);
  }

  function isWide(bp = activeBp) {
    return bp.mode === 'wide';
  }

  function webWideMediaBlock(key) {
    const s = SHOWS[key];
    const cut = s.cut && s.cut.cut ? s.cut.cut : null;
    return `
      <div class="cp-w-card-win">
        <div class="cp-w-plate">
          <img class="cp-w-art" src="${TV.root}${s.img.hero}" alt="">
          <video class="cp-w-video" muted playsinline loop preload="auto"></video>
        </div>
      </div>
      ${cut ? `<div class="cp-w-cutout-wrap"><div class="cp-w-plate"><img class="cp-w-cut-art" src="${TV.root}${cut}" alt=""></div></div>` : ''}`;
  }

  function muteBtn() {
    return `<button type="button" class="cp-w-btn icon cp-w-mute" data-act="mute" aria-label="${videoMuted ? 'Unmute' : 'Mute'}">${videoMuted ? MUTE_ICO.on : MUTE_ICO.off}</button>`;
  }

  function widescreenUnit(key) {
    const s = SHOWS[key];
    const skin = D.skinStyle(s);
    const on = added.has(key);
  return `
      <div class="cp-w-unit cp-w-wide" data-show="${key}" style="${skin}">
        <div class="cp-w-glow" aria-hidden="true"><i class="cp-w-halo"></i></div>
        <div class="cp-w-lr-root">
          ${webWideMediaBlock(key)}
          <div class="cp-w-card-scrim" aria-hidden="true"></div>
          ${muteBtn()}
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

  function narrowUnit(key) {
    const s = SHOWS[key];
    const skin = D.skinStyle(s);
    const tone = D.portraitMatte(key);
    const spec = activeBp.narrow || BREAKPOINTS.find(b => b.id === '600').narrow;
    const on = added.has(key);
    const bellOn = reminded.has(key);
    const m = D.MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    const sec = m.secondary === 'bell' ? 'bell' : 'plus';
    const ctaW = D.portraitCtaWidth(key, activeBp.id === '360');
    const glowRgb = tone.glowRgb || '255, 209, 102';
    return `
      <article class="cp-w-narrow-card" data-show="${key}" style="${skin};--cp-matte:${tone.css};--cp-matte2:${tone.css2};--cp-bleed:${tone.bleed};--glow:${glowRgb};--cp-cta-w:${ctaW}px;--card-fill:${tone.css}">
        <div class="cp-w-narrow-glow" aria-hidden="true"><i class="cp-w-narrow-glow-fill"></i><i class="cp-w-narrow-glow-rim"></i></div>
        ${D.webPortraitPlateHtml(key, { bp360: activeBp.id === '360' })}
        ${muteBtn()}
        <div class="cp-w-portrait-body">
          <img class="cp-m-title-logo" src="${TV.root}${s.img.logo}" alt="${D.esc(s.title)}">
          ${D.metaRowHtml(m.parts, m.racing)}
          <p class="cp-m-callout">${D.esc(D.statusUpper(s))}</p>
          <div class="cp-m-actions">
            ${D.ctaPrimary(s.card, on)}
            <button type="button" class="cp-cta-glass${bellOn ? ' is-on' : ''}" data-act="secondary" aria-label="${sec === 'bell' ? 'Remind me' : 'Add'}">${TV.icon(sec)}</button>
          </div>
        </div>
      </article>`;
  }

  function hubRail() {
    return sceneEl && sceneEl.querySelector('.cp-w-limelight-rail');
  }

  function railSliceHeight() {
    if (!sceneEl || !activeBp?.hub) return 0;
    const sceneW = sceneEl.getBoundingClientRect().width;
    return sceneW * (activeBp.h / activeBp.w) * (activeBp.hub.bot - activeBp.hub.top);
  }

  function cardWinHeightForBp(bpId, viewportW) {
    const bp = bpById(bpId);
    if (!bp.hub) return 0;
    const stageW = bp.edge ? viewportW : Math.min(viewportW, bp.w);
    const sh = stageW * (bp.h / bp.w) * (bp.hub.bot - bp.hub.top);
    const { top: topGap, bottom: bottomGap } = slotGutters(sh, bp.mode === 'narrow');
    let lift = Math.round(Math.max(26, Math.min(64, sh * 0.036)));
    if (bpId === '1280') lift = 28;
    if (bpId === '960') lift = Math.min(lift, 32);
    const availH = Math.max(96, sh - lift - topGap - bottomGap);
    const outPx = (SHOWS[ORDER[showIdx]]?.cut?.out) ?? 90;
    return availH / (1 + outPx / CARD.h);
  }

  function slotGutters(sh, narrow = false) {
    if (narrow) {
      return {
        top: Math.round(Math.max(36, Math.min(72, sh * 0.09))),
        bottom: Math.round(Math.max(22, Math.min(48, sh * 0.038)))
      };
    }
    return {
      top: Math.round(Math.max(30, Math.min(58, sh * 0.055))),
      bottom: Math.round(Math.max(20, Math.min(44, sh * 0.034)))
    };
  }

  function applyWideScale(depth = 0) {
    const wide = unitEl && unitEl.querySelector('.cp-w-wide');
    const rail = hubRail();
    if (!wide || !slotEl) return;
    const host = wide.querySelector('.cp-w-lr-root');
    if (!host) return;
    const sw = slotEl.clientWidth;
    const sh = slotEl.clientHeight;
    if (!sw || !sh) return;
    const key = ORDER[showIdx];
    const outPx = (SHOWS[key]?.cut?.out) ?? 90;
    const { top: topGap, bottom: bottomGap } = slotGutters(sh);
    let lift = Math.round(Math.max(26, Math.min(64, sh * 0.036))) + (activeBp.liftExtra || 0);
    if (activeBp.id === '1280') lift = 28;
    if (activeBp.id === '960') lift = Math.min(lift, 32);

    const availH = Math.max(96, sh - lift - topGap - bottomGap);
    const outRatio = outPx / CARD.h;
    let cardWinH = availH / (1 + outRatio);
    if (activeBp.id === '1280') {
      cardWinH = Math.max(cardWinH, cardWinHeightForBp('1920', window.innerWidth));
    }

    const needSlotH = cardWinH * (1 + outRatio) + lift + topGap + bottomGap;
    const padTop = parseFloat(getComputedStyle(sceneEl).getPropertyValue('--cp-rail-pad-top')) || 32;
    const padBot = parseFloat(getComputedStyle(sceneEl).getPropertyValue('--cp-rail-pad-bot')) || 40;
    if (rail && sh < needSlotH - 4 && depth < 5) {
      rail.style.minHeight = `${Math.ceil(needSlotH + padTop + padBot)}px`;
      return applyWideScale(depth + 1);
    }

    const breakout = outPx * (cardWinH / CARD.h);
    const scaleY = cardWinH / CARD.h;

    const cardWinHpx = Math.round(cardWinH);
    const cardRpx = Math.max(12, Math.round(CARD.r * scaleY));
    slotEl.style.setProperty('--cp-slot-lift', `${lift}px`);
    wide.style.width = '100%';
    wide.style.height = `${cardWinHpx}px`;
    wide.style.aspectRatio = 'auto';
    wide.style.setProperty('--cp-card-win-h', `${cardWinHpx}px`);
    wide.style.setProperty('--cp-card-r', `${cardRpx}px`);
    wide.style.setProperty('--cp-breakout', `${Math.round(breakout)}px`);
    const plate = D.webPlateVars(SHOWS[key], sw, cardWinHpx);
    Object.entries(plate).forEach(([k, v]) => wide.style.setProperty(k, v));
  }

  function applyNarrowScale(depth = 0) {
    const card = unitEl && unitEl.querySelector('.cp-w-narrow-card');
    const rail = hubRail();
    if (!card || !slotEl || !activeBp.narrow || !sceneEl) return;
    const spec = activeBp.narrow;
    const sceneW = sceneEl.getBoundingClientRect().width;
    const scale = sceneW > 0 ? sceneW / activeBp.w : 1;
    const bpNative = Math.abs(window.innerWidth - activeBp.w) <= 3;
    const cardW = bpNative ? spec.w : Math.round(spec.w * scale);
    const cardH = bpNative ? spec.h : Math.round(spec.h * scale);
    const padTop = Math.round(spec.padTop * scale);
    const left = Math.round(spec.leftPx * scale);
    if (activeBp.hubSlices && rail) {
      const railH = Math.round(activeBp.hubSlices.railH * scale);
      rail.style.minHeight = `${railH}px`;
      rail.style.height = `${railH}px`;
      sceneEl.style.setProperty('--cp-rail-pad-top', `${padTop}px`);
      sceneEl.style.setProperty('--cp-rail-pad-bot', '0px');
    }
    slotEl.style.setProperty('--cp-slot-lift', '0px');
    slotEl.style.top = `${padTop}px`;
    slotEl.style.bottom = '0';
    slotEl.style.alignItems = 'flex-start';
    card.style.width = `${cardW}px`;
    card.style.marginLeft = `${left}px`;
    card.style.marginRight = 'auto';
    card.style.aspectRatio = 'auto';
    card.style.height = `${cardH}px`;
    card.style.maxHeight = 'none';
    const rise = Math.round(D.portraitCutoutRise(activeBp.id === '360') * scale);
    card.style.setProperty('--cp-cut-rise', `${rise}px`);
    card.style.setProperty('--cp-cut-radius', `${Math.round(spec.r * scale)}px`);
  }

  function applyLayoutScale() {
    if (!slotEl) return;
    if (isWide()) applyWideScale();
    else applyNarrowScale();
  }

  function relayoutAfterBg() {
    requestAnimationFrame(() => {
      applyLayoutScale();
      requestAnimationFrame(applyLayoutScale);
    });
  }

  function applyBreakpoint(bp) {
    activeBp = bp;
    syncBpUrl(bp.id);
    if (!sceneEl) return;
    stageEl.classList.toggle('is-edge', !!bp.edge);
    stageEl.classList.toggle('is-framed', !bp.edge);
    stageEl.style.setProperty('--cp-stage-w', `${bp.w}px`);
    sceneEl.dataset.bp = bp.id;
    sceneEl.dataset.bpMode = bp.mode;
    const slotL = bp.mode === 'narrow' ? 0 : bp.slot.left;
    const slotR = bp.mode === 'narrow' ? 0 : bp.slot.right;
    sceneEl.style.setProperty('--cp-slot-left', slotL);
    sceneEl.style.setProperty('--cp-slot-right', slotR);
    sceneEl.style.setProperty('--cp-img-w', bp.w);
    sceneEl.style.setProperty('--cp-img-h', bp.h);
    if (bp.hub) {
      sceneEl.style.setProperty('--cp-hub-top', bp.hub.top);
      sceneEl.style.setProperty('--cp-hub-bot', bp.hub.bot);
    }
    const sliceTop = sceneEl.querySelector('.cp-w-slice--top');
    const sliceBot = sceneEl.querySelector('.cp-w-slice--bottom');
    if (bp.hubSlices) {
      const S = bp.hubSlices;
      const topUrl = `${TV.root}${BP_ROOT}${S.top}`;
      const botUrl = `${TV.root}${BP_ROOT}${S.bottom}`;
      if (sliceTop) { sliceTop.src = topUrl; sliceTop.hidden = false; }
      if (sliceBot) { sliceBot.src = botUrl; sliceBot.hidden = false; }
      sceneEl.style.setProperty('--cp-bg-url', 'none');
      sceneEl.dataset.hubSlices = '1';
    } else {
      if (sliceTop) { sliceTop.removeAttribute('src'); sliceTop.hidden = true; }
      if (sliceBot) { sliceBot.removeAttribute('src'); sliceBot.hidden = true; }
      sceneEl.style.setProperty('--cp-bg-url', `url("${TV.root}${BP_ROOT}${bp.file}")`);
      sceneEl.dataset.hubSlices = '';
    }
    const rail = hubRail();
    if (rail && !bp.hubSlices) {
      const sliceH = railSliceHeight();
      const gutters = slotGutters(sliceH || 400, bp.mode === 'narrow');
      sceneEl.style.setProperty('--cp-rail-pad-top', `${gutters.top}px`);
      sceneEl.style.setProperty('--cp-rail-pad-bot', `${gutters.bottom}px`);
      rail.style.minHeight = `${Math.max(120, Math.round(sliceH + gutters.top + gutters.bottom))}px`;
      rail.style.height = '';
      if (slotEl) {
        slotEl.style.top = '';
        slotEl.style.bottom = '';
      }
    }
    relayoutAfterBg();
    window.CP_SYNC_BP_SWITCHER && CP_SYNC_BP_SWITCHER(bp.id);
    relayoutAfterBg();
    setupViewportAutoplay();
  }

  function clearDwell() {
    clearTimeout(dwellTimer);
    dwellTimer = 0;
  }

  function scheduleViewportPlay() {
    clearDwell();
    if (playing || hoverArmed) return;
    const v = activeVideo();
    if (!v || !TV.hasMedia(v)) return;
    dwellTimer = setTimeout(() => {
      dwellTimer = 0;
      if (!playing) beginPlay();
    }, DWELL_MS);
  }

  function setupViewportAutoplay() {
    if (viewportIo) viewportIo.disconnect();
    const anchor = slotEl || root?.querySelector('.cp-w-slot');
    if (!anchor || typeof IntersectionObserver === 'undefined') return;
    viewportIo = new IntersectionObserver(
      entries => {
        entries.forEach(en => {
          if (en.isIntersecting && en.intersectionRatio >= 0.42) scheduleViewportPlay();
          else clearDwell();
        });
      },
      { threshold: [0, 0.42, 0.72, 1], rootMargin: '0px 0px -8% 0px' }
    );
    viewportIo.observe(anchor);
  }

  function paintUnit(crossfade) {
    const key = ORDER[showIdx];
    const wide = widescreenUnit(key);
    const narrow = narrowUnit(key);
    const html = `<div class="cp-w-unit-stack">${wide}${narrow}</div>`;
    const done = () => {
      applyLayoutScale();
      wireVideoNodes();
      bindUnit();
      if (playing) beginPlay();
    };
    if (crossfade) {
      unitEl.classList.add('is-crossfading');
      requestAnimationFrame(() => {
        unitEl.innerHTML = html;
        done();
        requestAnimationFrame(() => unitEl.classList.remove('is-crossfading'));
        setupViewportAutoplay();
      });
      return;
    }
    unitEl.innerHTML = html;
    done();
    setupViewportAutoplay();
  }

  function syncPick() {
    if (window.CP_SYNC_TITLE_SELECT) CP_SYNC_TITLE_SELECT(showIdx);
  }

  function activeCard() {
    if (!unitEl) return null;
    return isWide() ? unitEl.querySelector('.cp-w-wide') : unitEl.querySelector('.cp-w-narrow-card');
  }

  function activeVideo() {
    return activeCard()?.querySelector('.cp-w-video') || null;
  }

  function clearPlayTimers() {
    clearTimeout(hoverTimer);
    clearTimeout(exitTimer);
    clearTimeout(rollTimer);
    hoverTimer = exitTimer = rollTimer = 0;
  }

  function syncVideoShow(v) {
    if (!v) return;
    const s = SHOWS[ORDER[showIdx]];
    TV.setMedia(v, s);
    v.muted = videoMuted;
    v.loop = true;
    v.playsInline = true;
  }

  function setPlaying(on) {
    playing = on;
    activeCard()?.classList.toggle('is-playing', on);
  }

  function updateMuteUi() {
    const btn = unitEl?.querySelector('[data-act="mute"]');
    if (!btn) return;
    btn.setAttribute('aria-label', videoMuted ? 'Unmute' : 'Mute');
    btn.innerHTML = videoMuted ? MUTE_ICO.on : MUTE_ICO.off;
  }

  function preroll() {
    const v = activeVideo();
    if (!v || !TV.hasMedia(v)) return;
    syncVideoShow(v);
    try { v.currentTime = 0; } catch (e) { /* seek blocked */ }
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
    clearTimeout(rollTimer);
    rollTimer = setTimeout(() => {
      rollTimer = 0;
      if (!playing && v) v.pause();
    }, ROLL_MS);
  }

  function beginPlay() {
    hoverTimer = 0;
    const v = activeVideo();
    if (!v || !TV.hasMedia(v)) return;
    clearTimeout(rollTimer);
    rollTimer = 0;
    setPlaying(true);
    syncVideoShow(v);
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }

  function resetPlay() {
    clearPlayTimers();
    setPlaying(false);
    const v = activeVideo();
    if (v) {
      v.pause();
      try { v.currentTime = 0; } catch (e) { /* */ }
    }
  }

  function scheduleHoverPlay() {
    clearTimeout(hoverTimer);
    if (playing || !hoverArmed) return;
    const v = activeVideo();
    if (!v || !TV.hasMedia(v)) return;
    hoverTimer = setTimeout(() => {
      hoverTimer = 0;
      if (hoverArmed) beginPlay();
    }, HOVER_MS);
  }

  function armHover() {
    hoverArmed = true;
    preroll();
    scheduleHoverPlay();
  }

  function disarmHover() {
    hoverArmed = false;
    clearTimeout(hoverTimer);
    hoverTimer = 0;
    clearTimeout(rollTimer);
    rollTimer = 0;
    if (!playing) {
      const v = activeVideo();
      if (v) { v.pause(); try { v.currentTime = 0; } catch (e) { /* */ } }
      return;
    }
    clearTimeout(exitTimer);
    exitTimer = setTimeout(() => {
      exitTimer = 0;
      resetPlay();
    }, EXIT_MS);
  }

  function wireVideoNodes() {
    unitEl?.querySelectorAll('.cp-w-video').forEach(v => syncVideoShow(v));
    updateMuteUi();
    setPlaying(false);
  }

  function bindUnit() {
    if (!unitEl) return;
    unitEl.querySelectorAll('.cp-w-btn, .cp-cta-primary, .cp-cta-glass').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (act === 'mute') {
          videoMuted = !videoMuted;
          activeVideo() && (activeVideo().muted = videoMuted);
          updateMuteUi();
          return;
        }
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintUnit();
          return;
        }
        if (act === 'info') {
          TV.toast && TV.toast('Series details', SHOWS[key].title);
          return;
        }
        if (act === 'secondary') {
          reminded.has(key) ? reminded.delete(key) : reminded.add(key);
          paintUnit();
          TV.toast && TV.toast(reminded.has(key) ? 'Reminder set' : 'Reminder cleared', SHOWS[key].title);
          return;
        }
        if (act === 'watch' || act === 'primary') {
          if (playing) resetPlay();
          else beginPlay();
        }
      });
    });
  }

  function mount(host) {
    root = host;
    root.innerHTML = `
      <main class="cp-w-hub" aria-label="FOX One Web Hub">
        <div class="cp-w-stage is-edge">
          <div class="cp-w-scene" id="cp-limelight">
            <img class="cp-w-slice cp-w-slice--top" alt="" decoding="async">
            <div class="cp-w-hub-top" aria-hidden="true"></div>
            <div class="cp-w-limelight-rail">
              <div class="cp-w-slot">
                <div class="cp-w-unit-host"></div>
              </div>
            </div>
            <div class="cp-w-hub-bottom" aria-hidden="true"></div>
            <img class="cp-w-slice cp-w-slice--bottom" alt="" decoding="async">
          </div>
        </div>
      </main>`;

    stageEl = root.querySelector('.cp-w-stage');
    sceneEl = root.querySelector('.cp-w-scene');
    slotEl = root.querySelector('.cp-w-slot');
    unitEl = root.querySelector('.cp-w-unit-host');

    applyBreakpoint(bpFromUrl());
    paintUnit();

    addEventListener('resize', () => relayoutAfterBg());
    setupViewportAutoplay();

    unitEl.addEventListener('click', () => {
      if (!playing && activeVideo() && TV.hasMedia(activeVideo())) beginPlay();
    });

    unitEl.addEventListener('mousemove', e => {
      const el = activeCard();
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--cp-parx', String(px * 5));
      el.style.setProperty('--cp-pary', String(py * 3));
      if (!hoverArmed) armHover();
      else scheduleHoverPlay();
    });

    unitEl.addEventListener('mouseenter', () => armHover());
    unitEl.addEventListener('mouseleave', () => disarmHover());

    document.addEventListener('visibilitychange', () => {
      const v = activeVideo();
      if (!v) return;
      if (document.hidden) v.pause();
      else if (playing) v.play().catch(() => {});
    });
  }

  function setBreakpoint(id) {
    const bp = bpById(id);
    if (bp.id === activeBp.id) return activeBp.id;
    resetPlay();
    hoverArmed = false;
    applyBreakpoint(bp);
    paintUnit();
    return bp.id;
  }

  function setShow(n) {
    const next = Math.max(0, Math.min(ORDER.length - 1, n));
    if (next === showIdx) { syncPick(); return showIdx; }
    resetPlay();
    hoverArmed = false;
    showIdx = next;
    paintUnit(true);
    syncPick();
    return showIdx;
  }

  function setViewportAutoplayEnabled(on) {
    if (!on) clearDwell();
    if (viewportIo) {
      viewportIo.disconnect();
      if (!on) { viewportIo = null; return; }
    }
    if (on) setupViewportAutoplay();
  }

  window.CutoutWeb = {
    mount, resetPlay, setShow, getShowIdx: () => showIdx,
    setBreakpoint, getBreakpoint: () => activeBp.id,
    setViewportAutoplayEnabled, clearDwell,
    scrollAnchor: () => slotEl || root?.querySelector('.cp-w-slot'),
    BREAKPOINTS
  };
})();