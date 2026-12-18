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

  /* The status line is the show's own status in both states now. It used to
     cross over to "Trailer playing" while the clip ran; it no longer does,
     and nothing on screen announces the trailer in words. */

  let host = null, show = null, root = null;
  let video = null, meta = null;

  const vars = s => ({
    /* B can take a different master from A where it has to. Accused does:
       the character overlay was cut from the series-detail art, so that is
       what has to be underneath it. Everything else uses the same hero. */
    '--key': url(s.img.bleed || s.img.hero),
    /* Full Bleed can frame a show differently from Showcase. Doc does:
       the melt here is long and Molly's hairline has to clear the nav at
       y 96, so the art rides lower in this prototype than in the card. */
    '--focal': s.img.bleedFocal || s.card.focal || s.pos || '50% 50%',
    '--bleed-scale': (() => {
      const z = s.img.bleedSize;
      if (z && String(z).endsWith('%')) return String(parseFloat(z) / 100);
      return '1';
    })(),
  '--bleed-offset-y': s.img.bleedOffsetY != null ? `${s.img.bleedOffsetY}px` : '0px',
    /* The overlay's own alpha, feathered 60 px — see .fb-halo. Named
       rather than derived from the overlay's filename, because a hard-edged
       overlay must not get one: a feathered lift under a clean cut is the
       halo the guardrails rule out. No img.halo, no lift. */
    '--halo': s.img.halo ? url(s.img.halo) : 'none',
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
    /* The lift only exists where the show names one. Baywatch does not:
       its overlay is a hard cut and stays a hard cut. */
    const halo = s.img.halo ? '<div class="fb-halo"></div>' : '';
    return `
      <div class="fb-topclip" aria-hidden="true"><div class="fb-above">${aboveRow()}</div></div>
      <div class="fb-feather" aria-hidden="true"></div>
      <div class="fb-media">
        <div class="fb-zoom">
          <div class="fb-art"></div>
          <video class="fb-video" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
        </div>
        <div class="fb-top"></div>
        <div class="fb-wash"></div>
        <div class="fb-lockscrim" aria-hidden="true"></div>
        <div class="fb-bot"></div>
        <div class="fb-botv"></div>
        <div class="fb-glass"></div>
        <div class="fb-glow"></div>
      </div>
      ${over || halo ? `<div class="fb-cutlayer" aria-hidden="true"><div class="fb-zoom">${halo}${over}</div></div>` : ''}
      <div class="fb-ui">
        <div class="fb-shadow"></div>
        <div class="fb-group">
          <div class="fb-logobox"><img class="fb-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
          <div class="fb-meta">${metaRow(c)}</div>
        </div>
        <div class="fb-morph">
          <img class="fb-poster" src="${TV.root}${s.img.poster}" alt="">
        </div>
        ${TV.statusRow(c, 'fb-status')}
        <div class="fb-ctas">${TV.ctaRow(c, 'fb-btn')}</div>
      </div>
      <div class="fb-seal"></div>`;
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

  /* ---------------- The sequence ----------------
     Two phases in order, the first allowed to settle before the second
     starts, and the same two reversed on the way out. These are the
     durations in bleed.css; both directions read them, so the way out is
     the way in backwards. */
  const PHASE = ['morph', 'roll'];
  const MS = { morph: 600, roll: 800 };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- The idle model ----------------
     The preview is not a one-shot on arrival. It is what happens whenever
     the remote stops moving: focus on either button plus IDLE_MS of
     nothing starts it, and every input — a key, a pointer move, stepping
     between the two buttons — clears that timer and starts it again from
     zero. So ◀ ▶ ◀ ▶ and then a pause plays it once, IDLE_MS after the
     last move, however many times you do it.

     The same applies while it is up: any input reverses it, and the timer
     starts again the moment it is back at rest, so pausing again replays
     it. With AUTO_REPLAY off it needs one input before it will re-arm,
     which is the "play once per visit" reading of the same machine. */
  const IDLE_MS = Math.max(400, +new URLSearchParams(location.search).get('idle') || 2200);
  const AUTO_REPLAY = true;

  /* `at` is the index of the last phase applied: -1 is at rest, 1 is fully
     running, and the classes on .fb are always exactly PHASE[0..at]. */
  let dwellT = 0, stepT = 0, at = -1, unwinding = false;
  /* armed: focus is on one of this unit's buttons.
     needInput: the machine is holding until one input arrives (AUTO_REPLAY off). */
  let armed = false, needInput = false;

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

  /* Focus on either button arms the machine; leaving the unit disarms it
     and puts away whatever is up. */
  function arm() { armed = true; needInput = false; kick(); }
  function disarm() { armed = false; clearTimeout(dwellT); dwellT = 0; unwind(); }

  /* One input. At rest it restarts the dwell from zero; with the preview up
     or on its way up it reverses it, and the dwell starts again by itself
     once that has landed. */
  function kick() {
    if (!armed) return;
    needInput = false;
    if (at >= 0 || unwinding) { unwind(); return; }
    dwell();
  }

  function dwell() {
    clearTimeout(dwellT); dwellT = 0;
    if (!armed || needInput || at >= 0 || unwinding) return;
    if (!TV.hasMedia(video)) return;
    dwellT = setTimeout(() => { dwellT = 0; stepUp(); }, IDLE_MS);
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
    if (at >= 0) { stepT = setTimeout(stepDown, still.matches ? 0 : MS[p]); return; }
    stepT = 0; unwinding = false;
    /* Back at rest. The dwell starts again at once, so standing still here
       plays it again; with AUTO_REPLAY off it waits for one input first. */
    if (AUTO_REPLAY) dwell(); else needInput = true;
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

  /* Every key is an input: at rest it restarts the dwell, and while the
     sequence is up it puts it away. Select is swallowed in that second
     case, so the first press only exits and does not also toggle My Stuff,
     and it hands focus back to the primary button. A direction is let
     through, so it both exits and moves where it was going. */
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const up = at >= 0 || unwinding;
    kick();
    if (!up) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault(); e.stopPropagation(); rest();
    }
  }

  function rest() { TV.focusById('nav-home', 'script'); }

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

      /* A pointer move is an input too — the stand-in for a thumb on the
         remote's touch surface. Moving the mouse restarts the dwell and
         puts a running preview away; a hand off the remote is what makes
         it play. */
      document.addEventListener('pointermove', kick);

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
      root.classList.remove('morph', 'roll', 'fb-readability');
      root.classList.toggle('fb-readability', s === SHOWS.sports);
      apply(root, vars(s));
      root.innerHTML = body(s);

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
      TV.setMedia(video, s);
    },

    /* Focus is on one of this unit's buttons, or it is not. Either one is
       armed: the preview is what happens when the remote stops, not what
       happens on one particular button. `el` is the element the engine
       just focused — mirroring DOM focus onto it is what makes focusin and
       Tab work. */
    autoplay(on, el) {
      if (el && el.focus && document.activeElement !== el) {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      on ? arm() : disarm();
    },

    /* Any input the engine knows about but the DOM does not — the review
       bar's own D-pad buttons call TV.input directly. */
    kick
  };
})();
