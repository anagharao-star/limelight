/* FOX ONE Mobile App home + Limelight v2 (?view=app). */
(() => {
  'use strict';

  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const PRO_W = 402;
  const MAX_W = 440;

  const NEBULA_PLAY =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6.02539 3.52502C6.03372 3.09169 6.50039 2.82502 6.87539 3.05002C9.48372 4.60002 13.9087 7.45836 16.4254 9.27502C16.9587 9.65836 16.9587 10.3417 16.4254 10.7334C13.9087 12.5417 9.48372 15.4 6.87539 16.95C6.50039 17.175 6.03372 16.9084 6.02539 16.475C5.94206 12.8917 5.94206 7.10836 6.02539 3.52502Z" fill="currentColor" stroke="currentColor" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NEBULA_PAUSE =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7 4.5h2.5v11H7V4.5zm4.5 0H14v11h-2.5V4.5z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NEBULA_VOL_ON =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.2 7.2v5.6h3.1l4.2 3.4V3.8L7.3 7.2H4.2z" fill="currentColor" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.2 6.3a4.6 4.6 0 0 1 0 7.4" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.4 4.1a7.5 7.5 0 0 1 0 11.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NEBULA_VOL_MUTED =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.2 7.2v5.6h3.1l4.2 3.4V3.8L7.3 7.2H4.2z" fill="currentColor" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 7.2l4.3 4.3M17.8 7.2l-4.3 4.3" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const TAB_HOME =
    '<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z"/></svg>';
  const TAB_LIVE =
    '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5L10 9.5z"/></svg>';
  const TAB_SHORTS =
    '<svg viewBox="0 0 24 24"><path d="M8 6v12l10-6L8 6z"/><path d="M4 6v12"/><path d="M20 6v12"/></svg>';
  const TAB_STUFF =
    '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>';
  const TAB_SEARCH =
    '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16.5 16.5 20 20"/></svg>';

  let host;
  let phone;
  let scrollEl;
  let cardEl;
  let videoEl;
  let lsVideoEl;
  let showIdx = 0;
  let viewMode = 'portrait';
  let added = new Set();
  let io;
  let dwellTimer;
  let forceState = null;
  let muted = true;

  function cardWidthForSize(size) {
    const sw = size === 'max' ? MAX_W : PRO_W;
    return Math.round(370 * (sw / PRO_W));
  }

  function syncCardScale() {
    if (!phone || !cardEl) return;
    const w = cardWidthForSize(phone.getSize());
    const scale = w / 370;
    const wrap = cardEl && cardEl.closest('.app-ll-wrap');
    const slot = scrollEl && scrollEl.querySelector('.app-ll-slot');
    const rise = Math.round(D.portraitCutoutRise(false) * scale);
    const clear = Math.round(D.PORTRAIT_CAROUSEL_CLEAR * scale);
    if (wrap) {
      wrap.style.setProperty('--app-card-w', `${w}px`);
      wrap.style.setProperty('--app-card-scale', String(scale));
      wrap.style.setProperty('--cp-cut-rise', `${rise}px`);
      wrap.style.setProperty('--cp-carousel-clear', `${clear}px`);
    }
    if (slot) {
      slot.style.setProperty('--app-card-w', `${w}px`);
      slot.style.setProperty('--app-card-scale', String(scale));
      slot.style.setProperty('--cp-cut-rise', `${rise}px`);
      slot.style.setProperty('--cp-carousel-clear', `${clear}px`);
    }
  }

  function metaHtml(key) {
    const s = SHOWS[key];
    const m = D.MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    const on = added.has(key);
    const p = s.card.cta.primary;
    let label = p.label;
    if (p.act === 'add') label = on ? 'In My Stuff' : 'Add to My Stuff';

    const progress = s.card.progress
      ? `<div class="app-ll-progress" aria-hidden="true"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>`
      : '';

    const secKind = m.secondary;
    const secIcon = secKind === 'bell' ? 'bell' : 'plus';

    const ctaW = D.portraitCtaWidth(key, false);
    return `
      <img class="app-ll-logo" src="${TV.root}${s.img.logo}" alt="${D.esc(s.title)}">
      ${D.metaRowHtml(m.parts, m.racing)}
      <p class="app-ll-callout">${D.esc(D.statusUpper(s))}</p>
      ${progress}
      <div class="app-ll-ctas" style="--cp-cta-w:${ctaW}px">
        <button type="button" class="app-ll-cta-primary" data-act="${p.act}">${TV.icon(p.icon)}<span>${D.esc(label.toUpperCase())}</span></button>
        <button type="button" class="app-ll-cta-glass" data-act="secondary" aria-label="${secKind === 'bell' ? 'Remind me' : 'Add'}">${TV.icon(secIcon)}</button>
      </div>`;
  }

  function toneVars(key) {
    const tone = D.portraitMatte(key);
    const glowRgb = tone.glowRgb || '255, 209, 102';
    return {
      style: `--app-matte:${tone.css};--app-matte2:${tone.css2};--app-bleed:${tone.bleed};--app-glow-color:${tone.glow};--glow:${glowRgb};--card-fill:${tone.css};--cp-matte:${tone.css};--cp-matte2:${tone.css2};--cp-bleed:${tone.bleed};--cp-cta-w:${D.portraitCtaWidth(key, false)}px`,
      tone
    };
  }

  function cardHtml(key) {
    const { style } = toneVars(key);
    return `
      <div class="app-ll-wrap" style="${style}" data-show-wrap="${key}">
        <div class="app-ll-glow-outer" aria-hidden="true"></div>
        <div class="app-ll-glow-rim" aria-hidden="true"></div>
        <article class="app-ll-card" data-show="${key}" data-state="rest">
          <div class="app-ll-card-surface">
            <div class="app-ll-rest">${D.appPortraitRestHtml(key)}</div>
            <div class="app-ll-v2">
            <div class="app-ll-v2-video-zone">
              <video class="app-ll-video" muted playsinline loop preload="auto"></video>
              <div class="app-ll-v2-controls">
                <button type="button" class="app-ll-v2-btn app-ll-v2-btn--play" data-act="play-toggle" aria-label="Pause">${NEBULA_PAUSE}</button>
                <button type="button" class="app-ll-v2-btn app-ll-v2-btn--mute" data-act="mute" aria-label="Unmute">${NEBULA_VOL_MUTED}</button>
              </div>
            </div>
            <div class="app-ll-v2-base" aria-hidden="true"></div>
            <div class="app-ll-progressive-blur" aria-hidden="true">
              <i class="app-ll-blur-layer app-ll-blur-layer--1"></i>
              <i class="app-ll-blur-layer app-ll-blur-layer--2"></i>
              <i class="app-ll-blur-layer app-ll-blur-layer--3"></i>
              <i class="app-ll-blur-layer app-ll-blur-layer--4"></i>
            </div>
            <div class="app-ll-v2-scrim" aria-hidden="true"></div>
            </div>
          </div>
          ${D.appPortraitCutoutHtml(key)}
          <div class="app-ll-meta">${metaHtml(key)}</div>
        </article>
      </div>`;
  }

  function landscapeFeedHtml() {
    return `
      <div class="app-ls-feed" tabindex="0">
        <section class="app-ls-slot" aria-label="Limelight landscape">
          <div class="app-ls-wide-host">${D.webWideUnitHtml(ORDER[showIdx], { added: added.has(ORDER[showIdx]) })}</div>
        </section>
      </div>`;
  }

  function portraitFeedHtml() {
    const root = TV.root;
    return `
      <div class="app-feed" tabindex="0">
        <img class="app-feed__img app-feed__img--top" src="${root}assets/img/app-home-top.png" alt="">
        <section class="app-ll-slot" aria-label="Limelight">${cardHtml(ORDER[showIdx])}</section>
        <img class="app-feed__img app-feed__img--bottom" src="${root}assets/img/app-home-bottom.png" alt="">
        <div class="app-feed__spacer" aria-hidden="true"></div>
      </div>`;
  }

  function feedHtml() {
    return portraitFeedHtml() + `
      <nav class="app-tabbar" aria-label="App navigation">
        <div class="app-tabbar-pill">
          <button type="button" class="app-tab on" aria-current="page">${TAB_HOME}Home</button>
          <button type="button" class="app-tab">${TAB_LIVE}Live</button>
          <button type="button" class="app-tab">${TAB_SHORTS}Shorts</button>
          <button type="button" class="app-tab">${TAB_STUFF}My Stuff</button>
        </div>
        <button type="button" class="app-tabbar-search" aria-label="Search">${TAB_SEARCH}</button>
      </nav>`;
  }

  function screenInner() {
    const size = phone.getSize();
    const o = phone.getOrientation();
    const map = size === 'max'
      ? { portrait: { w: 440, h: 956 }, landscape: { w: 956, h: 440 } }
      : { portrait: { w: 402, h: 874 }, landscape: { w: 874, h: 402 } };
    return map[o] || map.portrait;
  }

  function applyLandscapeLayout() {
    const hostW = scrollEl && scrollEl.querySelector('.app-ls-wide-host');
    const wide = hostW && hostW.querySelector('.cp-w-wide');
    if (!hostW || !wide) return;
    const scr = screenInner();
    const padX = 14;
    const padY = 10;
    const availW = scr.w - padX * 2;
    const availH = scr.h - padY * 2 - 8;
    const key = ORDER[showIdx];
    const outPx = (SHOWS[key]?.cut?.out) ?? 90;
    const outRatio = outPx / D.CARD.h;
    let cardH = availH / (1 + outRatio);
    let cardW = cardH * (D.CARD.w / D.CARD.h);
    if (cardW > availW) {
      cardW = availW;
      cardH = cardW * (D.CARD.h / D.CARD.w);
    }
    cardH = Math.round(cardH);
    cardW = Math.round(cardW);
    const cardR = Math.max(10, Math.round(D.CARD.r * (cardH / D.CARD.h)));
    const breakout = Math.round(outPx * (cardH / D.CARD.h));
    wide.style.width = `${cardW}px`;
    wide.style.height = `${cardH + breakout}px`;
    wide.style.paddingTop = `${breakout}px`;
    wide.style.boxSizing = 'border-box';
    wide.style.setProperty('--cp-card-win-h', `${cardH}px`);
    wide.style.setProperty('--cp-card-r', `${cardR}px`);
    wide.style.setProperty('--cp-breakout', `${breakout}px`);
    const plate = D.webPlateVars(SHOWS[key], cardW, cardH);
    Object.entries(plate).forEach(([k, v]) => wide.style.setProperty(k, v));
    hostW.style.setProperty('--cp-breakout', `${breakout}px`);
    hostW.style.minHeight = `${cardH + breakout + 8}px`;
  }

  function paintLandscape() {
    const slot = scrollEl.querySelector('.app-ls-slot');
    const hostEl = scrollEl.querySelector('.app-ls-wide-host');
    if (!slot || !hostEl) return;
    hostEl.innerHTML = D.webWideUnitHtml(ORDER[showIdx], { added: added.has(ORDER[showIdx]) });
    cardEl = null;
    lsVideoEl = hostEl.querySelector('.cp-w-video');
  applyLandscapeLayout();
    bindLandscapeCard(hostEl);
    if (forceState === 'v2' || forceState == null) beginLandscapePlay();
    else resetLandscapePlay();
  }

  function paintCard() {
    if (!scrollEl) return;
    if (viewMode === 'landscape') {
      paintLandscape();
      return;
    }
    const slot = scrollEl.querySelector('.app-ll-slot');
    if (!slot) return;
    slot.innerHTML = cardHtml(ORDER[showIdx]);
    cardEl = slot.querySelector('.app-ll-card');
    videoEl = slot.querySelector('.app-ll-video');
    syncCardScale();
    bindCard();
    resetAutoplayState();
    setupObserver();
    if (forceState === 'v2') enterV2(true);
    else scheduleDwell();
  }

  function renderShellContent() {
    if (!phone) return;
    if (viewMode === 'landscape') {
      phone.viewportEl.innerHTML = landscapeFeedHtml();
    } else {
      phone.viewportEl.innerHTML = feedHtml();
    }
    scrollEl = phone.viewportEl.querySelector(viewMode === 'landscape' ? '.app-ls-feed' : '.app-feed');
    paintCard();
  }

  function resetAutoplayState() {
    clearTimeout(dwellTimer);
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
    }
    if (cardEl) cardEl.dataset.state = 'rest';
    muted = true;
    updateMuteBtn();
  }

  function scheduleDwell() {
    clearTimeout(dwellTimer);
    if (forceState === 'v2' || forceState === 'rest') return;
    dwellTimer = setTimeout(() => {
      if (cardEl && cardEl.dataset.state === 'rest') enterV2(false);
    }, 1200);
  }

  function enterV2(immediate) {
    if (!cardEl || !videoEl) return;
    const key = ORDER[showIdx];
    const s = SHOWS[key];
    TV.setMedia(videoEl, s);
    videoEl.muted = muted;
    if (TV.hasMedia(videoEl)) {
      videoEl.currentTime = 0;
      videoEl.play().catch(() => {});
    }
    cardEl.dataset.state = 'v2';
    if (immediate && forceState !== 'v2') {
      /* no-op */
    }
  }

  function setLimelightState(mode) {
    forceState = mode === 'v2' ? 'v2' : mode === 'rest' ? 'rest' : null;
    scrollToLimelight();
    resetAutoplayState();
    if (forceState === 'v2') enterV2(true);
    else scheduleDwell();
    window.CP_SYNC_APP_STATE && window.CP_SYNC_APP_STATE(forceState || 'auto');
  }

  function bindCard() {
    cardEl.querySelectorAll('.app-ll-cta-primary').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintCard();
          return;
        }
        TV.toast && TV.toast(btn.textContent.trim(), SHOWS[key].title);
      });
    });
    cardEl.querySelectorAll('.app-ll-cta-glass').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        TV.toast && TV.toast('Saved', SHOWS[ORDER[showIdx]].title);
      });
    });
    const playBtn = cardEl.querySelector('[data-act="play-toggle"]');
    if (playBtn) {
      playBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (!videoEl) return;
        if (videoEl.paused) {
          videoEl.play().catch(() => {});
          playBtn.innerHTML = NEBULA_PAUSE;
          playBtn.setAttribute('aria-label', 'Pause');
        } else {
          videoEl.pause();
          playBtn.innerHTML = NEBULA_PLAY;
          playBtn.setAttribute('aria-label', 'Play');
        }
      });
    }
    const muteBtn = cardEl.querySelector('[data-act="mute"]');
    if (muteBtn) {
      muteBtn.addEventListener('click', e => {
        e.stopPropagation();
        muted = !muted;
        if (videoEl) videoEl.muted = muted;
        updateMuteBtn();
      });
    }
  }

  function updateMuteBtn() {
    const btn = cardEl && cardEl.querySelector('[data-act="mute"]');
    if (!btn) return;
    btn.innerHTML = muted ? NEBULA_VOL_MUTED : NEBULA_VOL_ON;
    btn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  }

  function beginLandscapePlay() {
    if (!lsVideoEl) return;
    const s = SHOWS[ORDER[showIdx]];
    TV.setMedia(lsVideoEl, s);
    lsVideoEl.muted = true;
    lsVideoEl.loop = true;
    const wide = lsVideoEl.closest('.cp-w-wide');
    if (wide) wide.classList.add('is-playing');
    if (TV.hasMedia(lsVideoEl)) lsVideoEl.play().catch(() => {});
  }

  function resetLandscapePlay() {
    if (lsVideoEl) {
      lsVideoEl.pause();
      try { lsVideoEl.currentTime = 0; } catch (e) { /* */ }
    }
    const wide = scrollEl && scrollEl.querySelector('.cp-w-wide');
    if (wide) wide.classList.remove('is-playing');
  }

  function bindLandscapeCard(hostEl) {
    hostEl.querySelectorAll('.cp-w-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintCard();
        }
      });
    });
    hostEl.addEventListener('click', () => {
      const wide = hostEl.querySelector('.cp-w-wide');
      if (!wide) return;
      if (wide.classList.contains('is-playing')) resetLandscapePlay();
      else beginLandscapePlay();
    });
  }

  function setupObserver() {
    if (io) io.disconnect();
    const target = cardEl && cardEl.closest('.app-ll-slot');
    if (!scrollEl || !target) return;
    io = new IntersectionObserver(
      entries => {
        entries.forEach(en => {
          if (en.isIntersecting && en.intersectionRatio >= 0.65) scheduleDwell();
          else clearTimeout(dwellTimer);
        });
      },
      { root: scrollEl, threshold: [0, 0.65, 1] }
    );
    io.observe(target);
  }

  function mount(mountHost) {
    host = mountHost;
    host.innerHTML = '';
    phone = window.createPhoneShell(host, { orientation: 'portrait', size: 'pro' });
    viewMode = 'portrait';
    renderShellContent();
    scrollEl.scrollTop = 0;

    const qs = new URLSearchParams(location.search);
    if (qs.get('focus') === 'limelight') scrollToLimelight();
    if (qs.get('state') === 'v2') setLimelightState('v2');
    else if (qs.get('state') === 'rest') setLimelightState('rest');
  }

  function setShow(n) {
    showIdx = Math.max(0, Math.min(ORDER.length - 1, n));
    paintCard();
    scrollToLimelight();
    return showIdx;
  }

  function scrollToLimelight() {
    const slot = scrollEl && scrollEl.querySelector('.app-ll-slot');
    if (scrollEl && slot) {
      const scale = parseFloat(slot.style.getPropertyValue('--app-card-scale')) || 1;
      /* Crown ~96px from viewport top — ~35px breathing room below Dynamic Island at scale 1. */
      const rise = Math.round(D.portraitCutoutRise(false) * scale);
      const clear = Math.round(D.PORTRAIT_CAROUSEL_CLEAR * scale);
      const top = slot.offsetTop - rise - clear;
      scrollEl.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    }
  }

  function setDevice(opts = {}) {
    if (!phone) return;
    const prevO = phone.getOrientation();
    if (opts.size) phone.setSize(opts.size);
    if (opts.orientation) phone.setOrientation(opts.orientation);
    if (opts.hideOverlays != null) phone.setHideOverlays(opts.hideOverlays);
    const nextO = phone.getOrientation();
    if (nextO !== prevO || opts.orientation) {
      viewMode = nextO === 'landscape' ? 'landscape' : 'portrait';
      renderShellContent();
      return;
    }
    if (viewMode === 'landscape') {
      applyLandscapeLayout();
      return;
    }
    syncCardScale();
  }

  function destroy() {
    clearTimeout(dwellTimer);
    if (io) io.disconnect();
    if (phone) phone.destroy();
    phone = null;
  }

  window.AppCutout = {
    mount,
    setShow,
    getShowIdx: () => showIdx,
    scrollToLimelight,
    setLimelightState,
    setDevice,
    getPhone: () => phone,
    destroy
  };
})();