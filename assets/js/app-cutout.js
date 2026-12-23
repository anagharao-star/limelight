/* FOX ONE Mobile App home + Limelight v2 (?view=app). */
(() => {
  'use strict';

  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const PRO_W = 402;
  const MAX_W = 440;
  const APP_DWELL_MS = 3000;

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
  let wideCtrl = null;
  let playerRestorePortrait = false;
  let playerEl = null;
  let playerVideo = null;
  let autoplaySuppressed = false;
  let lastWatchBtn = null;

  function openWatchFromCta(btn, show) {
    lastWatchBtn = btn;
    if (phone && phone.getOrientation() === 'portrait') {
      openAppPlayer(show);
      return;
    }
    if (TV.playShowFromCta && btn) {
      TV.playShowFromCta(btn, show);
      return;
    }
    if (TV.openPlayer) TV.openPlayer(show, btn);
    else openAppPlayer(show);
  }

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
    const pads = D.appPortraitSlotPads(false, scale);
    if (wrap) {
      wrap.style.setProperty('--app-card-w', `${w}px`);
      wrap.style.setProperty('--app-card-scale', String(scale));
      wrap.style.setProperty('--cp-cut-rise', `${pads.rise}px`);
      wrap.style.setProperty('--cp-carousel-clear', `${Math.round(D.PORTRAIT_CAROUSEL_CLEAR * scale)}px`);
    }
    if (slot) {
      slot.style.setProperty('--app-card-w', `${w}px`);
      slot.style.setProperty('--app-card-scale', String(scale));
      slot.style.setProperty('--cp-cut-rise', `${pads.rise}px`);
      slot.style.setProperty('--cp-carousel-clear', `${Math.round(D.PORTRAIT_CAROUSEL_CLEAR * scale)}px`);
      slot.style.setProperty('--app-ll-pad-top', `${pads.padTop}px`);
      slot.style.setProperty('--app-ll-pad-bottom', `${pads.padBottom}px`);
    }
  }

  function metaHtml(key) {
    const s = SHOWS[key];
    let m = D.MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    if (key === 'sports') m = { parts: ['Racing', 'TV-G'], racing: false };
    const on = added.has(key);
    const p = s.card.cta.primary;
    let label = p.label;
    let pIcon = p.icon;
    if (p.act === 'add') {
      label = on ? 'In My Stuff' : 'Add to My Stuff';
      pIcon = on ? 'check' : p.icon;
    }

    const progress = s.card.progress
      ? `<div class="app-ll-progress" aria-hidden="true"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>`
      : '';

    const ctaW = D.portraitCtaWidth(key, false);
    const secBtn = D.portraitSecondaryBtn(key, on).replace(/cp-cta-glass/g, 'app-ll-cta-glass');
    return `
      <img class="app-ll-logo" src="${TV.root}${D.portraitLogoSrc(key)}" alt="${D.esc(s.title)}">
      ${D.metaRowHtml(m.parts, m.racing)}
      <p class="app-ll-callout">${D.esc(D.statusUpper(s))}</p>
      ${progress}
      <div class="app-ll-ctas" style="--cp-cta-w:${ctaW}px">
        <button type="button" class="app-ll-cta-primary" data-act="${p.act}" data-label="${D.esc(p.label)}">${TV.icon(pIcon)}<span>${D.esc(label)}</span></button>
        ${secBtn}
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
          ${key === 'news' ? D.appPortraitCutoutHtml(key) : ''}
          <div class="app-ll-meta">${metaHtml(key)}</div>
        </article>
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

  function landscapeFeedHtml() {
    const root = TV.root;
    return `
      <div class="app-feed app-feed--landscape" tabindex="0">
        <img class="app-feed__img app-feed__img--top" src="${root}assets/img/app-home-top.png" alt="">
        <section class="app-ll-slot app-ll-slot--landscape" aria-label="Limelight landscape">
          <div class="app-ls-wide-host"></div>
        </section>
        <img class="app-feed__img app-feed__img--bottom" src="${root}assets/img/app-home-bottom.png" alt="">
        <div class="app-feed__spacer" aria-hidden="true"></div>
      </div>`;
  }

  function feedHtml() {
    const body = viewMode === 'landscape' ? landscapeFeedHtml() : portraitFeedHtml();
    return body + `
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

  const LS_TAB_CLEAR = 82;
  function alignLandscapeCardAboveTabBar() {
    const feed = scrollEl;
    const wide = feed && feed.querySelector('.app-ls-wide-host .cp-w-wide');
    const vp = phone && phone.viewportEl;
    if (!feed || !wide || !vp) return;
    const slot = feed.querySelector('.app-ll-slot--landscape');
    if (slot) {
      feed.scrollTop = Math.max(0, slot.offsetTop - 4);
    }
    const safeBottom = vp.getBoundingClientRect().bottom - LS_TAB_CLEAR;
    const wideRect = wide.getBoundingClientRect();
    if (wideRect.bottom > safeBottom) {
      feed.scrollTop += wideRect.bottom - safeBottom;
    }
    const vpTop = vp.getBoundingClientRect().top + 6;
    const top = wide.getBoundingClientRect().top;
    if (top < vpTop) {
      feed.scrollTop = Math.max(0, feed.scrollTop - (vpTop - top));
    }
    if (window.CutoutWeb && CutoutWeb.syncWideLogoTravel) {
      const cardH = parseFloat(wide.style.getPropertyValue('--cp-card-win-h')) || 200;
      CutoutWeb.syncWideLogoTravel(wide, cardH);
    }
  }

  function applyLandscapeLayout() {
    const hostW = scrollEl && scrollEl.querySelector('.app-ls-wide-host');
    const wide = hostW && hostW.querySelector('.cp-w-wide');
    if (!hostW || !wide) return;
    const scr = screenInner();
    const padX = 26;
    const padY = 8;
    const availW = scr.w - padX * 2;
    const availH = scr.h - padY * 2 - LS_TAB_CLEAR - 10;
    const key = ORDER[showIdx];
    const outPx = (SHOWS[key]?.cut?.out) ?? 90;
    /* Width-first: fill 26px gutters; crop media vertically when aspect is taller than slot. */
    let cardW = availW;
    let cardH = Math.round(cardW * (D.CARD.h / D.CARD.w));
    let breakout = Math.min(
      Math.round(outPx * (cardH / D.CARD.h)),
      Math.round(48 * (cardH / D.CARD.h))
    );
    if (cardH + breakout > availH) {
      breakout = Math.min(breakout, Math.max(20, Math.round(28 * (availH / D.CARD.h))));
      cardH = Math.max(160, availH - breakout);
    }
    cardW = Math.round(cardW);
    const cardR = Math.max(10, Math.round(D.CARD.r * (cardH / D.CARD.h)));
    wide.style.width = `${cardW}px`;
    wide.style.height = `${cardH + breakout}px`;
    wide.style.paddingTop = `${breakout}px`;
    wide.style.boxSizing = 'border-box';
    wide.style.setProperty('--cp-card-win-h', `${cardH}px`);
    wide.style.setProperty('--cp-card-r', `${cardR}px`);
    wide.style.setProperty('--cp-breakout', `${breakout}px`);
    let biasDelta = 0;
    if (key === 'doc') biasDelta = 0.12;
    else if (key === 'murder') biasDelta = 0.16;
    const plate = D.webPlateVars(SHOWS[key], cardW, cardH, { biasDelta });
    Object.entries(plate).forEach(([k, v]) => wide.style.setProperty(k, v));
    hostW.style.setProperty('--cp-breakout', `${breakout}px`);
    hostW.style.minHeight = `${cardH + breakout + 8}px`;
    if (window.CutoutWeb && CutoutWeb.syncWideLogoTravel) {
      CutoutWeb.syncWideLogoTravel(wide, cardH);
    }
    requestAnimationFrame(() => alignLandscapeCardAboveTabBar());
  }

  function paintLandscape() {
    if (wideCtrl) {
      wideCtrl.destroy();
      wideCtrl = null;
    }
    const hostEl = scrollEl && scrollEl.querySelector('.app-ls-wide-host');
    if (!hostEl) return;
    hostEl.innerHTML = D.webWideUnitHtml(ORDER[showIdx], { added: added.has(ORDER[showIdx]) });
    cardEl = null;
    lsVideoEl = hostEl.querySelector('.cp-w-video');
    applyLandscapeLayout();
    TV.paintAdd && TV.paintAdd(hostEl, added.has(ORDER[showIdx]));
  wideCtrl = window.CutoutWeb && CutoutWeb.bindWideLimelight
      ? CutoutWeb.bindWideLimelight(hostEl, {
        getShowIdx: () => showIdx,
        scrollRoot: scrollEl,
        dwellMs: APP_DWELL_MS,
        hoverAutoplay: false,
        autoplaySuppressed: () => autoplaySuppressed,
        isAdded: k => added.has(k),
        toggleAdded: k => {
          added.has(k) ? added.delete(k) : added.add(k);
          TV.paintAdd && TV.paintAdd(hostEl, added.has(k));
        },
        onWatch: (s, btn) => {
          openWatchFromCta(btn || null, s);
        },
        onPlayingChange: playing => {
          window.CP_SYNC_APP_STATE && window.CP_SYNC_APP_STATE(playing ? 'v2' : 'rest');
          requestAnimationFrame(() => alignLandscapeCardAboveTabBar());
        }
      })
      : null;
    if (forceState === 'v2' && wideCtrl && !autoplaySuppressed) wideCtrl.beginPlay();
    else if (wideCtrl) wideCtrl.resetPlay();
    setupObserver();
    if (forceState !== 'v2' && forceState !== 'rest') scheduleDwell();
    requestAnimationFrame(() => alignLandscapeCardAboveTabBar());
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
    phone.viewportEl.innerHTML = feedHtml();
    scrollEl = phone.viewportEl.querySelector('.app-feed');
    if (viewMode === 'landscape') {
      paintLandscape();
      requestAnimationFrame(() => requestAnimationFrame(() => scrollToLimelight()));
    } else paintCard();
  }

  function clearAppDwell() {
    clearTimeout(dwellTimer);
    dwellTimer = 0;
    if (wideCtrl && wideCtrl.clearDwell) wideCtrl.clearDwell();
  }

  function resetAutoplayState() {
    clearAppDwell();
    autoplaySuppressed = false;
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
    }
    if (cardEl) {
      cardEl.dataset.state = 'rest';
      cardEl.style.removeProperty('--app-logo-tf');
    }
    muted = true;
    updateMuteBtn();
  }

  function scheduleDwell() {
    clearAppDwell();
    if (forceState === 'v2' || forceState === 'rest' || autoplaySuppressed) return;
    if (viewMode === 'landscape') {
      if (wideCtrl && wideCtrl.scheduleDwell) wideCtrl.scheduleDwell();
      return;
    }
    dwellTimer = setTimeout(() => {
      dwellTimer = 0;
      if (autoplaySuppressed || forceState === 'rest') return;
      if (cardEl && cardEl.dataset.state === 'rest') enterV2(false);
    }, APP_DWELL_MS);
  }

  function syncAppLogoTravel() {
    if (!cardEl || cardEl.dataset.state !== 'v2') return;
    const meta = cardEl.querySelector('.app-ll-meta');
    const logo = meta?.querySelector('.app-ll-logo');
    const ctas = meta?.querySelector('.app-ll-ctas');
    if (!logo || !ctas) return;
    if (!logo.complete || !logo.naturalWidth) {
      logo.addEventListener('load', () => syncAppLogoTravel(), { once: true });
      return;
    }
    const rowGap = meta ? parseFloat(getComputedStyle(meta).rowGap) || 10 : 10;
    const tf = D.portraitAutoplayLogoTransform({
      logo,
      actions: ctas,
      bpId: 'app',
      showKey: ORDER[showIdx],
      rowGap
    });
    if (tf) {
      cardEl.classList.remove('app-ll-logo-travel-ready');
      cardEl.style.removeProperty('--app-logo-tf');
      void logo.offsetHeight;
      requestAnimationFrame(() => {
        cardEl.style.setProperty('--app-logo-tf', tf);
        requestAnimationFrame(() => cardEl.classList.add('app-ll-logo-travel-ready'));
      });
    }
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
    window.CP_SYNC_APP_STATE && window.CP_SYNC_APP_STATE('v2');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => syncAppLogoTravel());
    });
  }

  function setLimelightState(mode) {
    forceState = mode === 'v2' ? 'v2' : mode === 'rest' ? 'rest' : null;
    scrollToLimelight();
    if (viewMode === 'landscape') {
      if (forceState === 'v2' && wideCtrl) wideCtrl.beginPlay();
      else if (wideCtrl) wideCtrl.resetPlay();
      window.CP_SYNC_APP_STATE && window.CP_SYNC_APP_STATE(forceState || 'auto');
      requestAnimationFrame(() => alignLandscapeCardAboveTabBar());
      return;
    }
    resetAutoplayState();
    if (forceState === 'v2') enterV2(true);
    else scheduleDwell();
    window.CP_SYNC_APP_STATE && window.CP_SYNC_APP_STATE(forceState || 'auto');
  }

  function paintSecondaryBtn(btn, key) {
    const m = D.MOBILE_META[key] || { secondary: 'plus' };
    if (m.secondary === 'bell') return;
    const on = added.has(key);
    const icon = btn.querySelector('.ico') || btn.firstElementChild;
    if (icon) icon.outerHTML = TV.icon(on ? 'check' : 'plus');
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
        if (act === 'watch') {
          openWatchFromCta(btn, SHOWS[key]);
          return;
        }
        TV.toast && TV.toast(btn.textContent.trim(), SHOWS[key].title);
      });
    });
    cardEl.querySelectorAll('.app-ll-cta-glass').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (act === 'info') {
          TV.toast && TV.toast('Series details', SHOWS[key].title + ' · ' + SHOWS[key].card.status);
          return;
        }
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintCard();
          TV.toast && TV.toast(added.has(key) ? 'Added to My Stuff' : 'Removed from My Stuff', SHOWS[key].title);
        }
      });
    });
    const playBtn = cardEl.querySelector('[data-act="play-toggle"]');
    if (playBtn) {
      playBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (!videoEl) return;
        clearAppDwell();
        if (videoEl.paused) {
          autoplaySuppressed = false;
          videoEl.play().catch(() => {});
          playBtn.innerHTML = NEBULA_PAUSE;
          playBtn.setAttribute('aria-label', 'Pause');
        } else {
          autoplaySuppressed = true;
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

  function openAppPlayer(show) {
    if (!phone) return;
    playerRestorePortrait = phone.getOrientation() === 'portrait';
    if (playerRestorePortrait) {
      phone.el.classList.add('is-orient-anim');
      phone.setOrientation('landscape');
      viewMode = 'landscape';
      renderShellContent();
      requestAnimationFrame(() => phone.el.classList.remove('is-orient-anim'));
    }
    const vp = phone.viewportEl;
    if (playerEl) playerEl.remove();
    playerEl = document.createElement('div');
    playerEl.className = 'app-player is-open';
    playerEl.innerHTML = `
      <video class="app-player__video" playsinline preload="auto"></video>
      <div class="app-player__shade" aria-hidden="true"></div>
      <div class="app-player__top">
        <button type="button" class="app-player__close" data-act="close-player">Close</button>
        <p class="app-player__title">${D.esc(show.title)}</p>
      </div>
      <div class="app-player__bottom">
        <img class="app-player__logo" src="${TV.root}${show.img.logo}" alt="">
        <div class="app-player__scrub" aria-hidden="true"><i class="app-player__played"></i></div>
        <div class="app-player__tools">
          <button type="button" class="app-player__tool app-player__tool--play" data-act="pv-play" aria-label="Pause">${NEBULA_PAUSE}</button>
          <button type="button" class="app-player__tool" data-act="pv-mute" aria-label="Unmute">${NEBULA_VOL_MUTED}</button>
        </div>
      </div>`;
    vp.appendChild(playerEl);
    playerVideo = playerEl.querySelector('.app-player__video');
    TV.setMedia(playerVideo, show);
    playerVideo.muted = false;
    playerVideo.loop = true;
    playerVideo.play().catch(() => {});
    playerEl.querySelector('[data-act="close-player"]').addEventListener('click', e => {
      e.stopPropagation();
      closeAppPlayer();
    });
    const playBtn = playerEl.querySelector('[data-act="pv-play"]');
    playBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (!playerVideo) return;
      if (playerVideo.paused) {
        playerVideo.play().catch(() => {});
        playBtn.innerHTML = NEBULA_PAUSE;
        playBtn.setAttribute('aria-label', 'Pause');
      } else {
        playerVideo.pause();
        playBtn.innerHTML = NEBULA_PLAY;
        playBtn.setAttribute('aria-label', 'Play');
      }
    });
    const muteBtn = playerEl.querySelector('[data-act="pv-mute"]');
    muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (!playerVideo) return;
      playerVideo.muted = !playerVideo.muted;
      muteBtn.innerHTML = playerVideo.muted ? NEBULA_VOL_MUTED : NEBULA_VOL_ON;
      muteBtn.setAttribute('aria-label', playerVideo.muted ? 'Unmute' : 'Mute');
    });
  }

  function closeAppPlayer() {
    if (playerVideo) {
      playerVideo.pause();
      playerVideo.removeAttribute('src');
      playerVideo = null;
    }
    if (playerEl) {
      playerEl.remove();
      playerEl = null;
    }
    if (playerRestorePortrait && phone) {
      playerRestorePortrait = false;
      phone.el.classList.add('is-orient-anim');
      phone.setOrientation('portrait');
      viewMode = 'portrait';
      renderShellContent();
      requestAnimationFrame(() => {
        phone.el.classList.remove('is-orient-anim');
        if (lastWatchBtn && lastWatchBtn.focus) lastWatchBtn.focus({ preventScroll: true });
      });
    } else if (lastWatchBtn && lastWatchBtn.focus) {
      lastWatchBtn.focus({ preventScroll: true });
    }
  }

  function setupObserver() {
    if (io) io.disconnect();
    const target = viewMode === 'landscape'
      ? scrollEl && scrollEl.querySelector('.app-ll-slot--landscape')
      : cardEl && cardEl.closest('.app-ll-slot');
    if (!scrollEl || !target) return;
    io = new IntersectionObserver(
      entries => {
        entries.forEach(en => {
          if (en.isIntersecting && en.intersectionRatio >= 0.65) scheduleDwell();
          else clearAppDwell();
        });
      },
      { root: scrollEl, threshold: [0, 0.65, 1] }
    );
    io.observe(target);
  }

  function onAppKeydown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (playerEl && (e.key === 'Escape' || e.key === 'Backspace')) {
      e.preventDefault();
      closeAppPlayer();
      return;
    }
    if (TV.playerOpen && e.key === 'Escape') {
      e.preventDefault();
      TV.closePlayer && TV.closePlayer();
    }
  }

  function mount(mountHost) {
    host = mountHost;
    host.innerHTML = '';
    document.addEventListener('keydown', onAppKeydown, true);
    phone = window.createPhoneShell(host, { orientation: 'portrait', size: 'pro' });
    viewMode = 'portrait';
    renderShellContent();
    scrollEl.scrollTop = 0;

    const qs = new URLSearchParams(location.search);
    const titleIdx = parseInt(qs.get('title') || '', 10);
    if (!Number.isNaN(titleIdx)) setShow(titleIdx);
    if (qs.get('focus') === 'limelight') scrollToLimelight();
    if (qs.get('state') === 'v2') setLimelightState('v2');
    else if (qs.get('state') === 'rest') setLimelightState('rest');
  }

  function setShow(n) {
    showIdx = Math.max(0, Math.min(ORDER.length - 1, n));
    autoplaySuppressed = false;
    forceState = null;
    clearAppDwell();
    paintCard();
    scrollToLimelight();
    window.CP_SYNC_APP_STATE && window.CP_SYNC_APP_STATE('rest');
    return showIdx;
  }

  function scrollToLimelight() {
    if (viewMode === 'landscape') {
      const feed = scrollEl;
      const slot = feed && feed.querySelector('.app-ll-slot--landscape');
      if (feed && slot) {
        feed.scrollTop = Math.max(0, slot.offsetTop - 10);
      }
      requestAnimationFrame(() => alignLandscapeCardAboveTabBar());
      return;
    }
    const slot = scrollEl && scrollEl.querySelector('.app-ll-slot:not(.app-ll-slot--landscape)');
    if (scrollEl && slot) {
      const padTop = parseFloat(getComputedStyle(slot).paddingTop) || 0;
      const top = slot.offsetTop - padTop;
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
      autoplaySuppressed = false;
      clearAppDwell();
      renderShellContent();
      return;
    }
    if (viewMode === 'landscape') {
      paintLandscape();
      return;
    }
    syncCardScale();
  }

  function destroy() {
    document.removeEventListener('keydown', onAppKeydown, true);
    clearTimeout(dwellTimer);
    if (io) io.disconnect();
    if (wideCtrl) wideCtrl.destroy();
    wideCtrl = null;
    closeAppPlayer();
    if (phone) phone.destroy();
    phone = null;
  }

  window.AppCutout = {
    mount,
    setShow,
    getShowIdx: () => showIdx,
    scrollToLimelight,
    alignLandscapeCardAboveTabBar,
    setLimelightState,
    setDevice,
    getPhone: () => phone,
    destroy
  };
})();