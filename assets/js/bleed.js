/* ==================================================================
   Full Bleed — renderer and the autoplay sequence.

   One show in, one unit out, the same contract as the Showcase card:
   everything that differs between titles lives in SHOWS[key] and this
   file only decides how those values become markup and properties.

   Usage:
     FullBleed.mount(document.getElementById('unit'), SHOWS.murder);
     FullBleed.set(SHOWS.doc);           // swap the show
     FullBleed.autoplay(on, el);         // focus landed on / left the CTA

   Depends on tv.js for TV.root, TV.icon and TV.cardBg.
   ================================================================== */
(() => {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const url = p => `url('${TV.root}${p}')`;

  const NET_LOGO = 'assets/img/fox-logo.png';

  /* What the green line says while the clip runs. The row is set in
     uppercase, so this is written plainly. */
  const ROLLING = 'Trailer playing';

  let host = null, show = null, root = null;
  let video = null, meta = null;

  const vars = s => ({
    /* B can take a different master from A where it has to. Accused does:
       the character overlay was cut from the series-detail art, so that is
       what has to be underneath it. Everything else uses the same hero. */
    '--key': url(s.img.bleed || s.img.hero),
    '--focal': s.card.focal || s.pos || '50% 50%',
    '--seed': s.bg,
    '--accent': s.card.accent
  });

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  /* FOX · 45m • 2026 • Drama • TV-14 */
  const metaRow = c => `<div class="fb-metarow"><img class="fb-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    c.meta.map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  const aboveRow = () => ((window.SHELVES && SHELVES[1] && SHELVES[1].items) || [])
    .slice(0, 7).map(([, bg]) => `<i style="${TV.cardBg(bg)}"></i>`).join('');

  const body = s => {
    const c = s.card;
    /* z3 is simply absent for a title with no overlay. Nothing else in the
       stack cares, so a show without one is a quieter unit, not an error. */
    const over = s.img.overlay
      ? `<img class="fb-over" src="${TV.root}${s.img.overlay}" alt="" aria-hidden="true">` : '';
    return `
      <div class="fb-above" aria-hidden="true">${aboveRow()}</div>
      <div class="fb-media">
        <div class="fb-art"></div>
        <video class="fb-video" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
        <div class="fb-top"></div>
        <div class="fb-topv"></div>
        <div class="fb-wash"></div>
        ${over}
        <div class="fb-bot"></div>
        <div class="fb-botv"></div>
        <div class="fb-glass"></div>
        <div class="fb-glow"></div>
      </div>
      <div class="fb-ui">
        <div class="fb-shadow"></div>
        <div class="fb-morph">
          <img class="fb-poster" src="${TV.root}${s.img.poster}" alt="">
          <div class="fb-group">
            <div class="fb-logobox"><img class="fb-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
            <div class="fb-meta">${metaRow(c)}</div>
          </div>
        </div>
        <div class="fb-status">
          <span class="fb-s0">${esc(c.tagline)}</span>
          <span class="fb-s1">${esc(ROLLING)}</span>
        </div>
        <div class="fb-ctas">
          <div class="fb-btn" role="button" tabindex="0" data-f="cta-add" data-group="cta" data-label="Add to My Stuff" data-sub="Adds the title to My Stuff">${TV.icon('plus')}<span id="fb-add">Add to My Stuff</span></div>
          <div class="fb-btn" role="button" tabindex="0" data-f="cta-remind" data-group="cta" data-label="Remind Me" data-sub="Sets a reminder for the premiere">${TV.icon('bellplus')}<span id="fb-remind">Remind Me</span></div>
        </div>
      </div>`;
  };

  /* ---------------- The text column ----------------
     The unit's left edge is the My Watchlist heading's, read off that
     element rather than written down here, so the two stay aligned if the
     shelf ever moves. Both states use it, so rest and playing are the same
     column. Falls back to the canvas safe margin if the shelf has not been
     rendered yet. */
  function alignLeft() {
    const h2 = document.querySelector('.shelf h2');
    if (!h2) return;
    const cs = getComputedStyle(h2);
    const left = h2.offsetLeft + parseFloat(cs.paddingLeft || 0);
    if (left > 0) root.style.setProperty('--ui-left', left + 'px');
  }

  /* ---------------- Logo fit ----------------
     Constant optical area rather than a constant bounding box, so a
     one-line wordmark and a two-line lockup read at the same weight. The
     box is still a hard clamp and this only ever scales. */
  const LOGO = { w: 380, h: 126, area: 30000 };

  function fitLogo(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return;
    const k = Math.min(Math.sqrt(LOGO.area / (w * h)), LOGO.w / w, LOGO.h / h);
    img.style.width = (w * k).toFixed(1) + 'px';
    img.style.height = (h * k).toFixed(1) + 'px';
  }

  /* ---------------- The sequence ----------------
     Two phases in order, the first allowed to settle before the second
     starts, and the same two reversed on the way out. These are the
     durations in bleed.css; both directions read them, so the way out is
     the way in backwards. */
  const DWELL = 3000;
  const PHASE = ['morph', 'roll'];
  const MS = { morph: 600, roll: 800 };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* `at` is the index of the last phase applied: -1 is at rest, 1 is fully
     running, and the classes on .fb are always exactly PHASE[0..at]. */
  let dwellT = 0, stepT = 0, at = -1, unwinding = false;

  function clearTimers() { clearTimeout(dwellT); clearTimeout(stepT); dwellT = stepT = 0; }

  /* The meta's height, pinned so it can be transitioned. Reading
     scrollHeight on a collapsed box gives the content height back, so
     expanding never needs the value cached. */
  function collapse(on) {
    if (!meta || still.matches) return;
    if (on) {
      meta.style.height = meta.scrollHeight + 'px';
      meta.getBoundingClientRect();
      meta.style.height = '0px';
      meta.style.marginTop = '0px';
    } else {
      meta.style.height = meta.scrollHeight + 'px';
      meta.style.marginTop = '';
    }
  }

  function onMetaEnd(e) {
    if (e.propertyName === 'height' && at < 0) meta.style.height = '';
  }

  /* Focus landing on the primary button arms the dwell; anything else
     unwinds. Coming back part-way through an unwind picks up from wherever
     it got to rather than starting over. */
  function arm() {
    if (!video || !video.src) return;
    clearTimers();
    unwinding = false;
    if (at >= PHASE.length - 1) return;
    if (at >= 0) { stepUp(); return; }
    dwellT = setTimeout(() => { dwellT = 0; stepUp(); }, DWELL);
  }

  function stepUp() {
    at += 1;
    const p = PHASE[at];
    root.classList.add(p);
    if (p === 'morph') collapse(true);
    if (p === 'roll') play();
    if (at < PHASE.length - 1) {
      stepT = setTimeout(() => { stepT = 0; stepUp(); }, still.matches ? 0 : MS[p]);
    }
  }

  /* Leaving, from wherever it got to. Guarded because several things can
     ask for it at once — a key press during playback also moves focus, and
     both arrive here — and an unwind already in flight must keep its
     staging rather than being stepped twice in one frame. */
  function unwind() {
    if (at < 0) { clearTimers(); return; }
    if (unwinding) return;
    clearTimers();
    unwinding = true;
    stepDown();
  }

  function stepDown() {
    const p = PHASE[at];
    root.classList.remove(p);
    if (p === 'roll') stopVideo();
    if (p === 'morph') collapse(false);
    at -= 1;
    if (at >= 0) stepT = setTimeout(stepDown, still.matches ? 0 : MS[p]);
    else { stepT = 0; unwinding = false; }
  }

  function play() {
    try { video.currentTime = 0; } catch (e) {}
    const p = video.play();
    if (p && p.catch) p.catch(err => {
      /* Muted + playsinline should never be blocked, so if it is, say so
         rather than leaving a unit that quietly does nothing. */
      console.warn('[limelight] trailer did not start:', err && err.name, err && err.message, video.currentSrc);
    });
  }

  /* The clip is still dissolving away for the length of the roll phase, so
     the picture keeps running underneath it — pausing on the first frame
     of an 800 ms dissolve freezes it mid-shot. */
  function stopVideo() {
    const v = video;
    setTimeout(() => { if (v && at < PHASE.length - 1) v.pause(); }, MS.roll);
  }

  /* Any key while the sequence is up puts it away. Select is swallowed, so
     the first press only exits and does not also toggle My Stuff, and it
     hands focus back to the primary button. A direction is let through, so
     it both exits and moves where it was going. */
  function onKey(e) {
    if (at < 0) return;
    const sel = e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
    unwind();
    if (sel) { e.preventDefault(); e.stopPropagation(); rest(); }
  }

  function rest() { TV.focusById('cta-add', 'script'); }

  window.FullBleed = {
    get show() { return show; },

    mount(container, s) {
      host = container;
      host.insertAdjacentHTML('afterbegin', '<div class="fb" id="fb"></div>');
      root = host.querySelector('.fb');

      /* tv.js moves focus with a class and never calls focus(), so nothing
         on this site fires a focus event and nothing can be driven by Tab.
         The buttons are real focus targets here and the two models are
         kept in step both ways. */
      root.addEventListener('focusin', e => {
        const b = e.target.closest && e.target.closest('.fb-btn');
        if (b && TV.current !== b) TV.focusById(b.dataset.f, 'focus');
      });

      /* Only a genuine move to something else outside the unit counts as
         leaving. A null relatedTarget is the window itself losing focus —
         clicking away from the preview, switching app — and that must not
         cancel a dwell or unwind a running clip. The remote has not gone
         anywhere; the window has. */
      root.addEventListener('focusout', e => {
        if (e.relatedTarget && !root.contains(e.relatedTarget)) unwind();
      });

      /* The pointer resting on a button focuses it, the same as the remote
         arriving there, so the unit behaves when it is driven with a mouse.
         tv.js has no hover model at all — it focuses on click, which also
         selects. */
      root.addEventListener('pointerover', e => {
        const b = e.target.closest && e.target.closest('.fb-btn');
        if (b && TV.current !== b) TV.focusById(b.dataset.f, 'hover');
      });

      document.addEventListener('keydown', onKey, true);

      /* Only ever pauses the picture: a unit that still has focus when you
         come back should still be running. */
      document.addEventListener('visibilitychange', () => {
        if (!video) return;
        if (document.hidden) video.pause();
        else if (at >= PHASE.length - 1) video.play().catch(() => {});
      });

      this.set(s);
      /* The shelves are rendered by tv.init, which runs after mount. */
      requestAnimationFrame(alignLeft);
      window.addEventListener('resize', alignLeft);
    },

    set(s) {
      show = s;
      clearTimers();
      at = -1; unwinding = false;
      root.classList.remove('morph', 'roll');
      apply(root, vars(s));
      root.innerHTML = body(s);

      const img = root.querySelector('.fb-logo');
      img.complete ? fitLogo(img) : img.addEventListener('load', () => fitLogo(img), { once: true });

      meta = root.querySelector('.fb-meta');
      meta.addEventListener('transitionend', onMetaEnd);
      alignLeft();

      /* Muted and playsinline are set on the element as well as in the
         markup: both are what let a clip start without a gesture, and
         neither should depend on an attribute surviving a re-render. */
      video = root.querySelector('.fb-video');
      video.muted = true;
      video.playsInline = true;
      /* No loop. The clip plays once and the unit puts itself away. */
      video.loop = false;
      video.addEventListener('ended', () => { unwind(); rest(); });
      if (s.img.clip) video.src = TV.root + s.img.clip;
    },

    /* Autoplay is tied to the primary button: holding there is what says
       the unit is selected. `el` is the element the engine just focused —
       mirroring DOM focus onto it is what makes focusin and Tab work. */
    autoplay(on, el) {
      if (el && el.focus && document.activeElement !== el) {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      on ? arm() : unwind();
    }
  };
})();
