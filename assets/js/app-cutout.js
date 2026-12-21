/* FOX ONE Mobile App home + Limelight v2 (?view=app). */
(() => {
  'use strict';

  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const PRO_W = 402;
  const MAX_W = 440;

  const MUTE_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5zm8.5 7a4.5 4.5 0 0 0-2.1-3.8v7.7a4.48 4.48 0 0 0 2.1-3.9zM16 3.5a8.5 8.5 0 0 1 0 17v-2.2a6.3 6.3 0 0 0 0-12.6V3.5z"/></svg>';
  const UNMUTE_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12a4.5 4.5 0 0 0-2.1-3.8v7.6A4.48 4.48 0 0 0 16.5 12zM14 3.23v2.06a6.996 6.996 0 0 1 0 13.52v2.06A8.996 8.996 0 0 0 14 3.23zM11 5L6 9H3v6h3l5 4V5z"/></svg>';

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
  let showIdx = 0;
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
              <button type="button" class="app-ll-mute" aria-label="Unmute">${MUTE_ICON}</button>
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

  function feedHtml() {
    const root = TV.root;
    return `
      <div class="app-feed" tabindex="0">
        <img class="app-feed__img app-feed__img--top" src="${root}assets/img/app-home-top.png" alt="">
        <section class="app-ll-slot" aria-label="Limelight">${cardHtml(ORDER[showIdx])}</section>
        <img class="app-feed__img app-feed__img--bottom" src="${root}assets/img/app-home-bottom.png" alt="">
        <div class="app-feed__spacer" aria-hidden="true"></div>
      </div>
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

  function paintCard() {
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
    const muteBtn = cardEl.querySelector('.app-ll-mute');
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
    const btn = cardEl && cardEl.querySelector('.app-ll-mute');
    if (!btn) return;
    btn.innerHTML = muted ? MUTE_ICON : UNMUTE_ICON;
    btn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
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
    phone.viewportEl.innerHTML = feedHtml();
    scrollEl = phone.viewportEl.querySelector('.app-feed');
    paintCard();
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
    if (opts.size) phone.setSize(opts.size);
    if (opts.orientation) phone.setOrientation(opts.orientation);
    if (opts.hideOverlays != null) phone.setHideOverlays(opts.hideOverlays);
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