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
      hub: { top: 0.5425, bot: 0.8295 }, hubBottom: 'web-1920-bottom.png' },
    { id: '1280', label: '1280', file: 'bp-1280.png', w: 1280, h: 2605, edge: false,
      /* ~1120px slot; card height from WIDE_CARD_ASPECT (same 2.24:1 as 1920+) */
      slot: { top: 0.6230, height: 0.1880, left: 0.0625, right: 0.0625 }, mode: 'wide', liftExtra: 0,
      hub: { top: 0.6230, bot: 0.8110 }, hubBottom: 'web-1280-bottom.png' },
    { id: '960', label: '960', file: 'bp-960.png', w: 960, h: 2463, edge: false,
      slot: { top: 0.6358, height: 0.1855, left: 0.0833, right: 0.0833 }, mode: 'wide', liftExtra: 0,
      hub: { top: 0.6358, bot: 0.8213 }, hubBottom: 'web-960-bottom.png' },
    { id: '600', label: '600', file: 'bp-600.png', w: 600, h: 2520, edge: false,
      slot: { top: 0, height: 1, left: 0, right: 0 }, mode: 'narrow',
      narrow: { w: 370, h: 555, leftPx: 115, railH: 678, padTop: 70, r: 16 }, liftExtra: 0,
      hubSlices: { top: 'web-600-top.png', topH: 1393, bottom: 'web-600-bottom.png', bottomH: 439, railH: 702 } },
    { id: '360', label: '360', file: 'bp-360.png', w: 360, h: 2160, edge: false,
      slot: { top: 0, height: 1, left: 0, right: 0 }, mode: 'narrow',
      narrow: { w: 296, h: 444, leftPx: 32, railH: 560, padTop: 72, r: 16 }, liftExtra: 0,
      hubSlices: { top: 'web-360-top.png', topH: 1364, bottom: 'web-360-bottom.png', bottomH: 352, railH: 560 } }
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
  const WIDE_CARD_ASPECT = CARD.w / CARD.h;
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

  function widescreenUnit(key) {
    return D.webWideUnitHtml(key, { added: added.has(key) });
  }

  function narrowUnit(key) {
    const s = SHOWS[key];
    const skin = D.skinStyle(s);
    const tone = D.portraitMatte(key);
    const sportsNarrowMatte = key === 'sports' && (activeBp.id === '600' || activeBp.id === '360');
    const matteCss = sportsNarrowMatte ? '#2a1214' : tone.css;
    const matte2Css = sportsNarrowMatte ? '#261113' : tone.css2;
    const spec = activeBp.narrow || BREAKPOINTS.find(b => b.id === '600').narrow;
    const on = added.has(key);
    let m = D.MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    if (key === 'sports' && (activeBp.id === '600' || activeBp.id === '360')) {
      m = { parts: ['Racing', 'TV-G'], racing: false };
    }
    const portraitOpts = { bp360: activeBp.id === '360', bp600: activeBp.id === '600' };
    const ctaW = D.portraitCtaWidth(key, activeBp.id === '360');
    const glowRgb = tone.glowRgb || '255, 209, 102';
    const progress = s.card.progress
      ? `<div class="cp-w-progress" aria-hidden="true"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>` : '';
    return `
      <article class="cp-w-narrow-card" data-show="${key}" style="${skin};--cp-matte:${matteCss};--cp-matte2:${matte2Css};--cp-bleed:${tone.bleed};--glow:${glowRgb};--cp-cta-w:${ctaW}px;--card-fill:${matteCss}">
        <div class="cp-w-narrow-glow" aria-hidden="true"><i class="cp-w-narrow-glow-fill"></i><i class="cp-w-narrow-glow-rim"></i></div>
        ${D.webPortraitPlateHtml(key, portraitOpts)}
        <div class="cp-w-portrait-body">
          <img class="cp-m-title-logo" src="${TV.root}${D.portraitLogoSrc(key)}" alt="${D.esc(s.title)}">
          ${D.metaRowHtml(m.parts, m.racing)}
          <p class="cp-m-callout">${D.esc(D.statusUpper(s))}</p>
          ${progress}
          <div class="cp-m-actions">
            ${D.ctaPrimary(s.card, on)}
            ${D.portraitSecondaryBtn(key, on)}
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
    const { top: topGap, bottom: bottomGap } = slotGutters(sh, bp.mode === 'narrow', bpId);
    let lift = Math.round(Math.max(26, Math.min(64, sh * 0.036)));
    if (bpId === '1280') lift = 28;
    if (bpId === '960') lift = 22;
    const availH = Math.max(96, sh - lift - topGap - bottomGap);
    const outPx = (SHOWS[ORDER[showIdx]]?.cut?.out) ?? 90;
    return availH / (1 + outPx / CARD.h);
  }

  function slotGutters(sh, narrow = false, bpId = '') {
    if (narrow) {
      return {
        top: Math.round(Math.max(22, Math.min(48, sh * 0.055))),
        bottom: Math.round(Math.max(20, Math.min(36, sh * 0.026)))
      };
    }
    if (bpId === '960') {
      return {
        top: Math.round(Math.max(16, Math.min(34, sh * 0.028))),
        bottom: Math.round(Math.max(18, Math.min(32, sh * 0.022)))
      };
    }
    if (bpId === '1280') {
      return {
        top: Math.round(Math.max(18, Math.min(36, sh * 0.03))),
        bottom: Math.round(Math.max(20, Math.min(34, sh * 0.024)))
      };
    }
    return {
      top: Math.round(Math.max(20, Math.min(40, sh * 0.032))),
      bottom: Math.round(Math.max(22, Math.min(36, sh * 0.024)))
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
    const { top: topGap, bottom: bottomGap } = slotGutters(sh, false, activeBp.id);
    let lift = Math.round(Math.max(20, Math.min(48, sh * 0.028))) + (activeBp.liftExtra || 0);
    if (activeBp.id === '1280') lift = 28;
    if (activeBp.id === '960') lift = 20;

    const availH = Math.max(96, sh - lift - topGap - bottomGap);
    const outRatio = outPx / CARD.h;
    let cardWinH = availH / (1 + outRatio);
    let plateW = sw;

    if (activeBp.id === '1280') {
      wide.style.width = '100%';
      wide.style.marginLeft = '';
      wide.style.marginRight = '';
      cardWinH = sw / WIDE_CARD_ASPECT;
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
    const breakoutPx = Math.round(breakout);
    wide.style.width = '100%';
    wide.style.height = `${cardWinHpx + breakoutPx}px`;
    wide.style.paddingTop = `${breakoutPx}px`;
    wide.style.boxSizing = 'border-box';
    wide.style.aspectRatio = 'auto';
    wide.style.setProperty('--cp-card-win-h', `${cardWinHpx}px`);
    wide.style.setProperty('--cp-card-r', `${cardRpx}px`);
    wide.style.setProperty('--cp-breakout', `${breakoutPx}px`);
    plateW = wide.clientWidth || plateW;
    const plate = D.webPlateVars(SHOWS[key], plateW, cardWinHpx);
    Object.entries(plate).forEach(([k, v]) => wide.style.setProperty(k, v));
    syncWideLogoTravel(wide, cardWinHpx);
  }

  /** LR-equivalent wordmark travel while wide Web card is in autoplay. */
  function syncWideLogoTravel(wide, cardWinH = 0) {
    if (!wide) return;
    const lock = wide.querySelector('.cp-w-lock');
    const logo = wide.querySelector('.cp-w-logo');
    const ctas = wide.querySelector('.cp-w-ctas');
    if (!lock || !logo || !ctas) return;
    const winH = cardWinH || parseFloat(wide.style.getPropertyValue('--cp-card-win-h')) || CARD.h;
    const m = winH / CARD.h;
    const gap = parseFloat(getComputedStyle(lock).rowGap) || 14;
    const park = { logoH: 98 };
    const logoBottom = logo.offsetTop + logo.offsetHeight;
    const targetBottom = ctas.offsetTop - gap;
    const dy = targetBottom - logoBottom;
    const dx = ctas.offsetLeft - logo.offsetLeft;
    const logoH = logo.offsetHeight || park.logoH * m;
    const scale = (park.logoH * m) / logoH;
    wide.style.setProperty('--logo-tf',
      `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${scale.toFixed(6)})`);
  }

  const NEWS_600_LOGO_TX = 17.3;
  const NEWS_360_LOGO_TX = 13.8;

  /** Wordmark glides down above CTAs on narrow Web cards during autoplay. */
  function syncNarrowLogoTravel(card) {
    if (!card) return;
    const body = card.querySelector('.cp-w-portrait-body');
    const logo = card.querySelector('.cp-m-title-logo');
    const actions = card.querySelector('.cp-m-actions');
    if (!body || !logo || !actions) return;
    const gap = parseFloat(getComputedStyle(body).rowGap) || 10;
    const bp = sceneEl?.dataset.bp;
    const inkExtra = bp === '600' ? 6 : bp === '360' ? 4 : 0;
    const logoInkGap =
      bp === '600' || bp === '360' ? gap + inkExtra : gap;
    const logoBottom = logo.offsetTop + logo.offsetHeight;
    const targetBottom = actions.offsetTop - logoInkGap;
    let dy = targetBottom - logoBottom;
    if (card.dataset.show === 'sports' && bp === '600') {
      dy += 49 - inkExtra;
    } else if (card.dataset.show === 'sports' && bp === '360') {
      /* Tall 128px logo box — optical travel is baked into layout; ink gap only */
      dy += 0;
    }
    let tf = `translateY(${dy.toFixed(2)}px)`;
    if (card.dataset.show === 'news' && bp === '600') {
      tf = `translate(${NEWS_600_LOGO_TX}px, ${dy.toFixed(2)}px)`;
    } else if (card.dataset.show === 'news' && bp === '360') {
      tf = `translate(${NEWS_360_LOGO_TX}px, ${dy.toFixed(2)}px)`;
    }
    card.style.setProperty('--cp-narrow-logo-tf', tf);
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
    const slotPads = D.appPortraitSlotPads
      ? D.appPortraitSlotPads(activeBp.id === '360', scale)
      : null;
    let padTop = slotPads ? slotPads.padTop : Math.round(spec.padTop * scale);
    const left = Math.max(0, Math.round((sceneW - cardW) / 2));
    if (activeBp.hubSlices && rail) {
      const railH = Math.round(activeBp.hubSlices.railH * scale);
      const centeredPad = Math.max(8, Math.round((railH - cardH) / 2));
      if (activeBp.id === '600') {
        padTop = Math.max(24, centeredPad - Math.round(10 * scale));
      } else if (activeBp.id === '360') {
        /* Tallest cutout heads must sit below the hub carousel — not vertically centered. */
        const clearanceTop = slotPads ? slotPads.padTop : padTop;
        const hubExtra = Math.round(22 * scale);
        padTop = Math.max(clearanceTop + hubExtra, Math.round(24 * scale));
      }
      const railNeed = padTop + cardH + Math.round(12 * scale);
      const railUse = Math.max(railH, railNeed);
      rail.style.minHeight = `${railUse}px`;
      rail.style.height = `${railUse}px`;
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
    if (playing) syncNarrowLogoTravel(card);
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
    const hubBottomEl = sceneEl.querySelector('.cp-w-hub-bottom');
    if (bp.hubSlices) {
      const S = bp.hubSlices;
      const topUrl = `${TV.root}${BP_ROOT}${S.top}`;
      const botUrl = `${TV.root}${BP_ROOT}${S.bottom}`;
      if (sliceTop) { sliceTop.src = topUrl; sliceTop.hidden = false; }
      if (sliceBot) { sliceBot.src = botUrl; sliceBot.hidden = false; }
      if (hubBottomEl) hubBottomEl.hidden = true;
      sceneEl.style.setProperty('--cp-bg-url', 'none');
      sceneEl.dataset.hubSlices = '1';
    } else if (bp.hubBottom) {
      if (sliceTop) { sliceTop.removeAttribute('src'); sliceTop.hidden = true; }
      if (sliceBot) {
        sliceBot.src = `${TV.root}${BP_ROOT}${bp.hubBottom}`;
        sliceBot.hidden = false;
      }
      if (hubBottomEl) hubBottomEl.hidden = true;
      sceneEl.style.setProperty('--cp-bg-url', `url("${TV.root}${BP_ROOT}${bp.file}")`);
      sceneEl.dataset.hubSlices = 'bottom';
    } else {
      if (sliceTop) { sliceTop.removeAttribute('src'); sliceTop.hidden = true; }
      if (sliceBot) { sliceBot.removeAttribute('src'); sliceBot.hidden = true; }
      if (hubBottomEl) hubBottomEl.hidden = false;
      sceneEl.style.setProperty('--cp-bg-url', `url("${TV.root}${BP_ROOT}${bp.file}")`);
      sceneEl.dataset.hubSlices = '';
    }
    const rail = hubRail();
    if (rail && !bp.hubSlices && bp.mode === 'wide') {
      const sliceH = railSliceHeight();
      const gutters = slotGutters(sliceH || 400, bp.mode === 'narrow', bp.id);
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
    const card = activeCard();
    card?.classList.toggle('is-playing', on);
    if (!card) return;
    if (card.classList.contains('cp-w-wide')) {
      syncWideLogoTravel(card);
      return;
    }
    if (on) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => syncNarrowLogoTravel(card));
      });
    } else {
      card.style.removeProperty('--cp-narrow-logo-tf');
    }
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
    if (!v) return;
    syncVideoShow(v);
    if (!TV.hasMedia(v)) return;
    clearTimeout(rollTimer);
    rollTimer = 0;
    setPlaying(true);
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
    if (!isWide()) {
      scheduleHoverPlay();
      return;
    }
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
    setPlaying(false);
  }

  function handleCtaClick(btn) {
    const key = ORDER[showIdx];
    const act = btn.dataset.act;
    if (act === 'add') {
      added.has(key) ? added.delete(key) : added.add(key);
      paintUnit();
      TV.toast && TV.toast(added.has(key) ? 'Added to My Stuff' : 'Removed from My Stuff', SHOWS[key].title);
      return;
    }
    if (act === 'info') {
      TV.toast && TV.toast('Series details', SHOWS[key].title + ' · ' + SHOWS[key].card.status);
      return;
    }
    if (act === 'watch') {
      if (TV.playShowFromCta) TV.playShowFromCta(btn, SHOWS[key]);
      else if (TV.openPlayer) TV.openPlayer(SHOWS[key]);
      return;
    }
  }

  function bindUnit() {
    if (!unitEl) return;
    const stack = unitEl.querySelector('.cp-w-unit-stack') || unitEl;
    if (TV.paintAdd) TV.paintAdd(stack, added.has(ORDER[showIdx]));
    stack.querySelectorAll('.cp-w-btn, .cp-cta-primary, .cp-cta-glass').forEach(btn => {
      if (!btn.hasAttribute('tabindex')) btn.setAttribute('tabindex', '0');
    });
  }

  function wirePlatformKeys() {
    if (wirePlatformKeys._on) return;
    wirePlatformKeys._on = true;
    document.addEventListener('keydown', e => {
      if (!document.documentElement.classList.contains('cv-web')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (TV.playerOpen) {
        if (e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
          TV.closePlayer && TV.closePlayer();
        }
        return;
      }
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = document.activeElement;
      if (!el || !unitEl || !unitEl.contains(el)) return;
      if (el.dataset.act !== 'watch') return;
      e.preventDefault();
      handleCtaClick(el);
    }, true);
  }

  /** Web 960–style hover / scroll dwell autoplay on any wide Limelight host (e.g. App landscape). */
  function bindWideLimelight(hostEl, opts = {}) {
    if (!hostEl) return { destroy() {} };
    const getIdx = () => (typeof opts.getShowIdx === 'function' ? opts.getShowIdx() : showIdx);
    let lp = false;
    let armed = false;
    let hT = 0;
    let eT = 0;
    let rT = 0;
    let dwellT = 0;
    let io;

    const card = () => hostEl.querySelector('.cp-w-wide');
    const vid = () => card()?.querySelector('.cp-w-video');

    const syncV = v => {
      if (!v) return;
      const s = SHOWS[ORDER[getIdx()]];
      TV.setMedia(v, s);
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
    };

    const setLp = on => {
      lp = on;
      const c = card();
      c?.classList.toggle('is-playing', on);
      if (c) syncWideLogoTravel(c);
      opts.onPlayingChange && opts.onPlayingChange(on);
    };

    const clearT = () => {
      clearTimeout(hT);
      clearTimeout(eT);
      clearTimeout(rT);
      clearTimeout(dwellT);
      hT = eT = rT = dwellT = 0;
    };

    const reset = () => {
      clearT();
      setLp(false);
      const v = vid();
      if (v) {
        v.pause();
        try { v.currentTime = 0; } catch (e) { /* */ }
      }
    };

    const begin = () => {
      hT = 0;
      const v = vid();
      if (!v) return;
      syncV(v);
      if (!TV.hasMedia(v)) return;
      clearTimeout(rT);
      rT = 0;
      setLp(true);
      v.play().catch(() => {});
    };

    const preroll = () => {
      const v = vid();
      if (!v || !TV.hasMedia(v)) return;
      syncV(v);
      try { v.currentTime = 0; } catch (e) { /* */ }
      v.play().catch(() => {});
      clearTimeout(rT);
      rT = setTimeout(() => {
        rT = 0;
        if (!lp && v) v.pause();
      }, ROLL_MS);
    };

    const schedHover = () => {
      clearTimeout(hT);
      if (lp || !armed) return;
      if (!vid() || !TV.hasMedia(vid())) return;
      hT = setTimeout(() => {
        hT = 0;
        if (armed) begin();
      }, HOVER_MS);
    };

    const arm = () => {
      armed = true;
      preroll();
      schedHover();
    };

    const disarm = () => {
      armed = false;
      clearTimeout(hT);
      hT = 0;
      clearTimeout(rT);
      rT = 0;
      if (!lp) {
        const v = vid();
        if (v) {
          v.pause();
          try { v.currentTime = 0; } catch (e) { /* */ }
        }
        return;
      }
      clearTimeout(eT);
      eT = setTimeout(() => {
        eT = 0;
        reset();
      }, EXIT_MS);
    };

    const dwellMs = opts.dwellMs != null ? opts.dwellMs : DWELL_MS;
    const hoverOn = opts.hoverAutoplay !== false;

    const scheduleDwell = () => {
      clearTimeout(dwellT);
      if (opts.autoplaySuppressed && opts.autoplaySuppressed()) return;
      if (lp || (hoverOn && armed)) return;
      if (!vid() || !TV.hasMedia(vid())) return;
      dwellT = setTimeout(() => {
        dwellT = 0;
        if (opts.autoplaySuppressed && opts.autoplaySuppressed()) return;
        if (!lp) begin();
      }, dwellMs);
    };

    hostEl.querySelectorAll('.cp-w-video').forEach(syncV);
    setLp(false);

    hostEl.querySelectorAll('.cp-w-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = ORDER[getIdx()];
        const act = btn.dataset.act;
        if (act === 'add' && opts.toggleAdded) {
          opts.toggleAdded(key);
          TV.paintAdd && TV.paintAdd(hostEl, opts.isAdded && opts.isAdded(key));
          TV.toast && TV.toast(opts.isAdded && opts.isAdded(key) ? 'Added to My Stuff' : 'Removed from My Stuff', SHOWS[key].title);
          return;
        }
        if (act === 'info') {
          TV.toast && TV.toast('Series details', SHOWS[key].title + ' · ' + SHOWS[key].card.status);
          return;
        }
        if (act === 'watch') {
          if (TV.playShowFromCta && TV.playShowFromCta(btn, SHOWS[key])) return;
          if (opts.onWatch) opts.onWatch(SHOWS[key], btn);
          else if (TV.openPlayer) TV.openPlayer(SHOWS[key], btn);
          return;
        }
      });
    });

    const onMove = () => {
      if (!hoverOn) return;
      if (!armed) arm();
      else schedHover();
    };
    if (hoverOn) {
      hostEl.addEventListener('mouseenter', arm);
      hostEl.addEventListener('mousemove', onMove);
      hostEl.addEventListener('mouseleave', disarm);
      hostEl.addEventListener('click', () => {
        if (!lp && vid() && TV.hasMedia(vid())) begin();
      });
    }

    const anchor = hostEl.querySelector('.cp-w-wide') || hostEl;
    if (opts.scrollRoot && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        entries => {
          entries.forEach(en => {
            if (en.isIntersecting && en.intersectionRatio >= 0.42) scheduleDwell();
            else clearTimeout(dwellT);
          });
        },
        { root: opts.scrollRoot, threshold: [0, 0.42, 0.72, 1], rootMargin: '0px 0px -8% 0px' }
      );
      io.observe(anchor);
    }

    return {
      beginPlay: begin,
      resetPlay: reset,
      clearDwell: () => clearTimeout(dwellT),
      scheduleDwell,
      wireVideos: () => hostEl.querySelectorAll('.cp-w-video').forEach(syncV),
      destroy() {
        clearT();
        if (hoverOn) {
          hostEl.removeEventListener('mouseenter', arm);
          hostEl.removeEventListener('mousemove', onMove);
          hostEl.removeEventListener('mouseleave', disarm);
        }
        if (io) io.disconnect();
      }
    };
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
    const titleIdx = parseInt(new URLSearchParams(location.search).get('title') || '', 10);
    if (!Number.isNaN(titleIdx)) showIdx = Math.max(0, Math.min(ORDER.length - 1, titleIdx));
    wirePlatformKeys();
    paintUnit();

    addEventListener('resize', () => relayoutAfterBg());
    setupViewportAutoplay();

    unitEl.addEventListener('click', e => {
      const btn = e.target.closest('.cp-w-btn, .cp-cta-primary, .cp-cta-glass');
      if (btn && unitEl.contains(btn)) {
        e.stopPropagation();
        handleCtaClick(btn);
        return;
      }
      if (!playing && activeVideo() && TV.hasMedia(activeVideo())) beginPlay();
    });

    unitEl.addEventListener('mousemove', () => {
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
    paintUnit(isWide());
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

  function scrollLimelightIntoView(offsetPx = 44) {
    const scene = sceneEl;
    const card = (scene?.dataset.bpMode === 'narrow'
      ? unitEl?.querySelector('.cp-w-narrow-card')
      : unitEl?.querySelector('.cp-w-wide'))
      || unitEl?.querySelector('.cp-w-narrow-card, .cp-w-wide');
    const rail = hubRail();
    const below = scene?.querySelector('.cp-w-slice--bottom:not([hidden]), .cp-w-hub-bottom:not([hidden])');
    const vh = window.innerHeight;
    if (rail && below) {
      const railR = rail.getBoundingClientRect();
      const belowR = below.getBoundingClientRect();
      const cardR = card?.getBoundingClientRect();
      let cutRise = 0;
      if (card && scene?.dataset.bpMode === 'narrow') {
        cutRise = parseFloat(getComputedStyle(card).getPropertyValue('--cp-cut-rise')) || 0;
      }

      /** Web 600 portrait — match Figma: Top 10 peek, full cutout breakout, Game Recaps below. */
      if ((scene?.dataset.bp === '600' || scene?.dataset.bp === '360')
        && scene?.dataset.bpMode === 'narrow' && cardR) {
        const k = scene.dataset.bp === '360' ? 0.8 : 1;
        const minCardTop = Math.round((scene?.dataset.bp === '360' ? 132 : 120) * k);
        const maxCardTop = Math.round((scene?.dataset.bp === '360' ? 196 : 180) * k);
        const targetCardTop = Math.round((scene?.dataset.bp === '360' ? 164 : 150) * k);
        const minBelowVisible = Math.round(56 * k);
        let top = window.scrollY + cardR.top - targetCardTop;
        const belowTopAfter = belowR.top - (top - window.scrollY);
        if (belowTopAfter > vh - minBelowVisible) {
          top += belowTopAfter - (vh - minBelowVisible);
        }
        let cardTopAfter = cardR.top - (top - window.scrollY);
        if (cardTopAfter < minCardTop) {
          top = window.scrollY + cardR.top - minCardTop;
        } else if (cardTopAfter > maxCardTop) {
          top = window.scrollY + cardR.top - maxCardTop;
        }
        window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
        return;
      }

      const cutTop = cardR
        ? cardR.top - cutRise - (parseFloat(getComputedStyle(card).paddingTop) || 0)
        : railR.top;
      let top = window.scrollY + cutTop - Math.round(vh * 0.1);
      const belowPeek = belowR.top - (window.scrollY + top);
      if (belowPeek > vh * 0.62) {
        top = window.scrollY + belowR.top - Math.round(vh * 0.58);
      }
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      return;
    }
    const anchor = card || rail;
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    window.scrollTo({
      top: Math.max(0, window.scrollY + r.top - offsetPx),
      behavior: 'instant'
    });
  }

  window.CutoutWeb = {
    mount, resetPlay, beginPlay, setShow, getShowIdx: () => showIdx,
    setBreakpoint, getBreakpoint: () => activeBp.id,
    setViewportAutoplayEnabled, clearDwell,
    scrollAnchor: () => slotEl || root?.querySelector('.cp-w-slot'),
    scrollLimelightIntoView,
    bindWideLimelight, syncWideLogoTravel, syncNarrowLogoTravel,
    BREAKPOINTS
  };
})();