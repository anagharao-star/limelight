/* Shared full-screen player — Figma 12224:173536 · Watch Now click/OK only. */
(() => {
  'use strict';
  const TV = window.TV;
  if (!TV) return;

  const TOTAL_DEMO = 95 * 60;   /* 1h 35m — layout reference */
  const START_DEMO = 26 * 60;   /* opening position in comp */
  const TICKS = [.38, .52, .66, .78];

  const CLOSE_MS = 340;
  let layer = null, video = null, returnFocus = null;
  let ui = {}, raf = 0, closeT = 0;

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  function episodeLine(s) {
    const st = s.card?.status || '';
    const ep = st.match(/S\d+\s*E\d+/i);
    if (ep) return ep[0].replace(/\s+/g, ' ').toUpperCase();
    const num = st.match(/Episode\s*(\d+)/i);
    if (num) return `Episode ${num[1]}`;
    if (s.meta && /season/i.test(s.meta[0] || '')) return s.meta[0];
    return 'Episode 1';
  }

  function setProgress(sec, total) {
    const pct = Math.min(100, Math.max(0, (sec / total) * 100));
    layer.style.setProperty('--pv-pct', pct + '%');
    if (ui.now) ui.now.textContent = fmt(sec);
    if (ui.dur) ui.dur.textContent = fmt(total);
  }

  function tick() {
    if (!TV.playerOpen || !video) return;
    const total = video.duration && isFinite(video.duration) && video.duration > 120
      ? video.duration : TOTAL_DEMO;
    const base = total === TOTAL_DEMO ? START_DEMO : 0;
    setProgress(base + (video.currentTime || 0), total);
    raf = requestAnimationFrame(tick);
  }

  function ensure() {
    if (layer) return;
    const nextIco = '<svg class="ico" viewBox="0 0 24 24"><path d="M5.5 5.5v13"/><path d="M9.2 12l9.8 6.9V5.1L9.2 12z"/></svg>';
    layer = document.createElement('div');
    layer.className = 'tv-player';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.display = 'block';
    layer.innerHTML = `
      <video class="pv-video" playsinline preload="auto" tabindex="-1"></video>
      <div class="pv-shade" aria-hidden="true"></div>
      <div class="pv-ui">
        <p class="pv-back" role="button" tabindex="0" data-f="player-back" data-group="player"
          data-label="Back" data-sub="Return to Home">Back</p>
        <div class="pv-lock">
          <img class="pv-logo" alt="">
          <div class="pv-ep"></div>
          <div class="pv-tools" role="toolbar" aria-label="Player controls">
            <button type="button" class="pv-ico" data-f="player-restart" data-group="player"
              data-label="Restart" aria-label="Restart">${TV.icon('restart')}</button>
            <button type="button" class="pv-ico" data-f="player-next" data-group="player"
              data-label="Next episode" aria-label="Next">${nextIco}</button>
            <button type="button" class="pv-ico pv-ico-cc" data-f="player-cc" data-group="player"
              data-label="Closed captions" aria-label="Closed captions">CC</button>
          </div>
        </div>
        <div class="pv-scrub" aria-hidden="true">
          <div class="pv-rail">
            <i class="pv-played"></i>
            ${TICKS.map(t => `<i class="pv-tick" style="left:${t * 100}%"></i>`).join('')}
            <i class="pv-knob"></i>
          </div>
          <span class="pv-now">26m</span>
          <span class="pv-dur">1h 35m</span>
        </div>
      </div>`;
    const phoneScreen = document.querySelector('.phone-shell__viewport')
      || document.querySelector('.phone-shell__screen');
    const webRoot = document.getElementById('cp-web-root');
    const mountEl = (document.documentElement.classList.contains('cv-mobile') && phoneScreen)
      ? phoneScreen
      : (webRoot && !webRoot.hidden ? webRoot : null)
        || document.querySelector('.stage')
        || document.body;
    mountEl.appendChild(layer);
    video = layer.querySelector('.pv-video');
    ui = {
      logo: layer.querySelector('.pv-logo'),
      ep: layer.querySelector('.pv-ep'),
      now: layer.querySelector('.pv-now'),
      dur: layer.querySelector('.pv-dur')
    };
    video.loop = true;
    video.addEventListener('loadedmetadata', () => {
      if (TV.playerOpen) setProgress(START_DEMO, TOTAL_DEMO);
    });
    layer.addEventListener('click', e => {
      if (e.target.closest('.pv-back')) {
        e.preventDefault();
        e.stopPropagation();
        TV.closePlayer && TV.closePlayer();
      }
    });
    layer.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const back = e.target.closest('.pv-back');
        if (back) {
          e.preventDefault();
          TV.closePlayer && TV.closePlayer();
        }
      }
    });
  }

  function setPlayerMedia(s) {
    video.removeAttribute('src');
    video.removeAttribute('poster');
    if (s.img.clip) video.src = TV.root + s.img.clip;
    else if (s.img.poster) video.poster = TV.root + s.img.poster;
    else if (s.img.hero) video.poster = TV.root + s.img.hero;
    return !!(s.img.clip || s.img.poster || s.img.hero);
  }

  TV.openPlayer = function (show, focusEl) {
    ensure();
    returnFocus = focusEl || TV.current;
    TV.playerOpen = true;
    ui.logo.src = TV.root + show.img.logo;
    ui.logo.alt = show.title;
    ui.ep.textContent = episodeLine(show);
    setPlayerMedia(show);
    setProgress(START_DEMO, TOTAL_DEMO);
    layer.classList.remove('closing');
    layer.classList.add('open');
    layer.removeAttribute('aria-hidden');
    void layer.offsetWidth;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
    TV.focusById('player-back', 'player');
  };

  TV.closePlayer = function () {
    if (!TV.playerOpen || !layer) return;
    TV.playerOpen = false;
    cancelAnimationFrame(raf);
    clearTimeout(closeT);
  const el = returnFocus;
    returnFocus = null;
    layer.classList.add('closing');
    layer.classList.remove('open');
    closeT = setTimeout(() => {
      closeT = 0;
      if (!layer) return;
      layer.classList.remove('closing');
      layer.setAttribute('aria-hidden', 'true');
      video.pause();
    }, CLOSE_MS);
    if (el && el.focus) {
      try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    } else if (el && el.dataset && el.dataset.f) TV.focusById(el.dataset.f, 'back');
    else if (TV.cfg && TV.cfg.primary) TV.focusById(TV.cfg.primary, 'back');
  };

  TV.isWatchNow = el => {
    if (!el || el.dataset.act !== 'watch') return false;
    const label = (el.dataset.label || el.textContent || '').toLowerCase();
    return /watch|continue|restart|play|s\d+\s*e\d+/i.test(label);
  };

  TV.playShowFromCta = function (el, show) {
    if (!el || !show || el.dataset.act !== 'watch') return false;
    if (!TV.openPlayer) return false;
    TV.openPlayer(show);
    return true;
  };

})();