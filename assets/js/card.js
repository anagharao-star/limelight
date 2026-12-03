/* ==================================================================
   Limelight promo card — renderer and parallax.

   One show in, one card out. Everything that differs between shows
   lives in SHOWS[key].card (see data.js); this file only decides how
   those values become markup and custom properties, so re-skinning the
   card for a new title never means touching CSS.

   Usage:
     LimelightCard.mount(container, SHOWS.murder);   // first paint
     LimelightCard.set(SHOWS.doc);                   // swap the show
     LimelightCard.live(true);                       // remote is on the card
     LimelightCard.restAt(-.5);                      // glide to this offset
   While live, a pointer over the card sweeps it — standing in for a
   thumb on the remote's touch surface, and two seconds of rest start the
   trailer. Both stop the moment focus leaves.

   Depends on tv.js for TV.root, TV.icon and TV.cardBg.
   ================================================================== */
(() => {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const url = p => `url('${TV.root}${p}')`;
  const clamp = n => Math.max(-1, Math.min(1, n));

  /* The network badge. Cut from the FOX ONE lockup we already ship, since the
     card wants the FOX mark on its own, without the ONE pill. */
  const NET_LOGO = 'assets/img/fox-logo.png';

  let host = null, show = null, card = null, stack = null, plate = null;

  const vars = s => ({
    '--key': url(s.img.hero),
    '--focal': s.card.focal || s.pos || '50% 50%',
    '--seed': s.bg,
    '--tint': s.card.tint,
    '--shade': s.card.shade,
    '--accent': s.card.accent
  });

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  /* FOX · 81m • 2022 • Drama • TV-PG */
  const metaRow = c => `<div class="ll-metarow"><img class="ll-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    c.meta.map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  const body = s => {
    const c = s.card;
    return `
      <div class="ll-bleed"></div>
      <div class="ll-card">
        <div class="ll-plate">
          <div class="ll-art"></div>
          <video class="ll-video" muted playsinline loop preload="auto" aria-hidden="true" tabindex="-1"></video>
          <div class="ll-softwrap"><div class="ll-soft"></div></div>
          <div class="ll-tint"></div>
          <div class="ll-shade"></div>
          <div class="ll-scrim"></div>
        </div>
        <div class="ll-text">
          <h1 class="ll-quip">${c.quip.map(esc).join('<br>')}</h1>
          <div class="ll-block">
            <div class="ll-logobox"><img class="ll-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
            <div class="ll-lower">
              <div class="ll-meta">
                <div class="ll-details">
                  ${metaRow(c)}
                  <div class="ll-tagline">${esc(c.tagline)}</div>
                </div>
              </div>
              <div class="ll-ctas">
                <div class="ll-btn" role="button" tabindex="0" data-f="cta-add" data-group="cta" data-label="Add to My Stuff" data-sub="Adds the title to My Stuff">${TV.icon('plus')}<span id="ll-add">Add to My Stuff</span></div>
                <div class="ll-btn" role="button" tabindex="0" data-f="cta-remind" data-group="cta" data-label="Remind Me" data-sub="Sets a reminder for the premiere">${TV.icon('bellplus')}<span id="ll-remind">Remind Me</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  };

  /* ---------------- Autoplay ----------------
     Hold the remote on Add to My Stuff for DWELL and the trailer takes over,
     in two phases rather than one:

       1  COLLAPSE — the quip and the shade behind it clear off, the meta
          collapses, and the lockup glides down onto the buttons. The lockup
          moves because the block is laid out off the button row, so the two
          are the same animation and cannot drift apart.
       2  CROSSFADE — once that has settled, the clip fades up over the key
          art and plays, looping for as long as focus stays put.

     Leaving runs it backwards in the same order reversed: the clip fades out
     and pauses first, then the lockup rises and the meta comes back.

     The collapse is measured here because CSS cannot transition to or from
     auto; everything else is opacity and lives in card.css. None of this
     touches --px, so the parallax is exactly what it was. */
  const DWELL = 3000, COLLAPSE = 650, FADE = 500;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  let video = null, meta = null;
  let dwellT = 0, stepT = 0, state = 'off';   /* off | collapsed | playing */

  function clearTimers() { clearTimeout(dwellT); clearTimeout(stepT); dwellT = stepT = 0; }

  /* Pins the meta at its measured height, then releases it to that height or
     to zero. Reading scrollHeight on a collapsed box gives the content height
     back, so expanding never needs the value cached. */
  function collapse(on) {
    if (!meta || still.matches) return;
    if (on) {
      meta.style.height = meta.scrollHeight + 'px';
      meta.getBoundingClientRect();
      meta.style.height = '0px';
      meta.style.marginBottom = '0px';
    } else {
      meta.style.height = meta.scrollHeight + 'px';
      meta.style.marginBottom = '';
    }
  }

  /* Once expanded, hand the height back to the content so a show swap or a
     reflow is never measured against a stale number. */
  function onMetaEnd(e) {
    if (e.propertyName === 'height' && state === 'off') meta.style.height = '';
  }

  /* Armed by focus landing on Add to My Stuff, and only by that. Anything
     else — the other button, the nav, the rails, tabbing clean out of the
     card — calls stopPlaying instead. */
  function arm() {
    if (!video || !video.src) return;
    clearTimers();
    if (state === 'playing') return;
    /* Coming back mid-exit: the collapse is still up, so rejoin at phase 2
       rather than making the user sit through the dwell again. */
    if (state === 'collapsed') { toPlaying(); return; }
    dwellT = setTimeout(() => { dwellT = 0; toCollapsed(); }, DWELL);
  }

  function toCollapsed() {
    state = 'collapsed';
    /* Back to the top of the trailer on a fresh arrival — rejoining mid-exit
       goes straight to toPlaying and picks up where it was. */
    try { video.currentTime = 0; } catch (e) {}
    card.classList.add('collapsed');
    collapse(true);
    stepT = setTimeout(() => { stepT = 0; toPlaying(); }, still.matches ? 0 : COLLAPSE);
  }

  function toPlaying() {
    state = 'playing';
    card.classList.add('playing');
    const p = video.play();
    if (p && p.catch) p.catch(err => {
      /* Muted + playsinline should never be blocked, so if it is, say so
         rather than leaving a card that quietly does nothing. */
      console.warn('[limelight] trailer did not start:', err && err.name, err && err.message, video.currentSrc);
    });
  }

  /* The clip keeps running while it fades back out — pausing it on the first
     frame of the crossfade freezes the picture mid-dissolve, which reads as a
     stall rather than a hand-back. */
  function stopPlaying() {
    clearTimers();
    if (state === 'off') return;
    if (state === 'playing') {
      state = 'collapsed';
      card.classList.remove('playing');
      stepT = setTimeout(() => { stepT = 0; if (video) video.pause(); unwind(); }, FADE);
    } else {
      unwind();
    }
  }

  function unwind() {
    state = 'off';
    card.classList.remove('collapsed');
    collapse(false);
  }

  /* ---------------- Parallax ----------------
     --px is -1..1 and horizontal only. Each focus position on the card has a
     resting value; the layers glide to it on one 600 ms ease and stop. There
     is no push-and-return anywhere, so there is no end to bounce at. Nothing
     moves unless the remote is actually on the card. */

  let isLive = false, restX = 0;

  /* The single number the remote parallax runs on. Horizontal only — ◀ ▶
     are the only keys that set a resting offset. */
  function offset(x) {
    if (card) card.style.setProperty('--px', clamp(x).toFixed(3));
  }

  /* ---------------- Variant ----------------
     full   every layer follows the pointer, the lockup included
     still  the lockup, meta and buttons are nailed down, and the first
            movement after focus arrives is the quip on its own

     ?parallax=still picks it on load, P flips it live. The class lives on
     .ll, which outlives a show swap, so flipping mid-session holds. */
  let variant = 'full', moves = 0;

  function applyVariant() {
    if (!card) return;
    card.classList.toggle('still', variant === 'still');
    card.classList.toggle('cue', variant === 'still' && moves === 1);
  }

  /* One "movement" is one discrete thing that changes where the layers are
     headed: arriving on a CTA, stepping to the other one, or the pointer
     picking the card up. The cue is only ever the first of them. */
  function movement() {
    moves += 1;
    applyVariant();
  }

  /* ---------------- Pointer follow ----------------
     The remote path above is untouched. This is the mouse — the stand-in
     for a thumb on the remote's touch surface — and it drives both axes
     off the same measurement: the pointer's distance from the centre of
     the card as a fraction of half its width and half its height.

     It is smoothed by a lerp on every frame rather than by a transition —
     current += (target - current) * 0.08 — so it glides and can never
     snap, and the CSS transition is off while it is running because a
     600 ms ease on top of a per-frame lerp is just lag. Leaving the card
     hands it back to a 900 ms ease to the resting offset, vertical to
     dead centre. */
  const EASE_IN = 0.08, BACK = 900;

  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, tracking = false, backT = 0;

  function onPointerMove(e) {
    if (!isLive || still.matches) return;
    const r = card.getBoundingClientRect();
    tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
    ty = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2));
    if (!tracking) {
      tracking = true;
      clearTimeout(backT);
      card.classList.remove('returning');
      card.classList.add('tracking');
      cx = parseFloat(card.style.getPropertyValue('--px')) || 0;
      cy = parseFloat(card.style.getPropertyValue('--py')) || 0;
      movement();
    }
  }

  /* Back to where the remote says it rests, on an ease rather than a lerp,
     and the vertical axis back to dead centre. */
  function releasePointer() {
    if (!tracking) return;
    tracking = false;
    card.classList.remove('tracking');
    card.classList.add('returning');
    card.style.setProperty('--px', restX.toFixed(3));
    card.style.setProperty('--py', '0');
    clearTimeout(backT);
    backT = setTimeout(() => card.classList.remove('returning'), BACK);
  }

  /* ---------------- Idle drift ----------------
     So the card is never quite still. One sine loop on the plate — which
     is the whole picture and nothing else — ±3 px across, ±2 px down and
     1.000 to 1.015, over 14 s and 17 s so the two axes never line up and
     the loop has no seam. It sits under the pointer parallax, which rides
     on the plate's children, and the two compose. */
  const IDLE = { x: 3, y: 2, s: 0.015, tx: 14000, ty: 17000, ts: 23000 };

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!card) return;

    if (tracking) {
      cx += (tx - cx) * EASE_IN;
      cy += (ty - cy) * EASE_IN;
      card.style.setProperty('--px', cx.toFixed(4));
      card.style.setProperty('--py', cy.toFixed(4));
    }

    /* Paused while the trailer is up: the clip is the motion then. */
    if (plate && !card.classList.contains('collapsed')) {
      const k = Math.PI * 2;
      plate.style.setProperty('--ix', (Math.sin(now / IDLE.tx * k) * IDLE.x).toFixed(3) + 'px');
      plate.style.setProperty('--iy', (Math.sin(now / IDLE.ty * k) * IDLE.y).toFixed(3) + 'px');
      plate.style.setProperty('--is', (1 + (Math.sin(now / IDLE.ts * k) * .5 + .5) * IDLE.s).toFixed(5));
    }
  }

  function startIdle() {
    if (raf || still.matches) return;
    raf = requestAnimationFrame(frame);
  }

  window.LimelightCard = {
    get show() { return show; },

    /* Paints the backdrop stack, the row above and the card into `container`.

       The row above is the point of the unit: a Limelight is not a hero, it is
       a card part-way down a page with a carousel clipped off the top of the
       screen above it and My Watchlist below. It is page context here, so it
       is not focusable — ▲ from the card still goes to the nav. */
    mount(container, s) {
      host = container;
      const above = ((window.SHELVES && SHELVES[1] && SHELVES[1].items) || [])
        .slice(0, 7).map(([, bg]) => `<i style="${TV.cardBg(bg)}"></i>`).join('');
      host.insertAdjacentHTML('afterbegin',
        `<div class="ll-stack">
           <div class="ll-base"></div>
           <div class="ll-aura"></div>
           <div class="ll-dim"></div>
           <div class="ll-above" aria-hidden="true">${above}</div>
           <div class="ll-feather"></div>
         </div>
         <div class="ll" id="ll"></div>`);
      stack = host.querySelector('.ll-stack');
      card = host.querySelector('.ll');
      card.addEventListener('pointermove', onPointerMove);
      card.addEventListener('pointerleave', releasePointer);
      applyVariant();
      startIdle();

      /* Real DOM focus, not just the engine's class.

         tv.js moves focus by adding a class — it never calls el.focus() — so
         nothing on this site fires a focus event and nothing can be driven by
         Tab. The buttons are proper focus targets here, and the two models are
         kept in step both ways: the engine's focus is mirrored onto the
         element (see autoplay below), and a real focusin is handed back to the
         engine, so Tab and the arrow keys end up in the same place. */
      card.addEventListener('focusin', e => {
        const b = e.target.closest && e.target.closest('.ll-btn');
        if (b && TV.current !== b) TV.focusById(b.dataset.f, 'focus');
      });
      /* Tabbing clean out of the card is leaving it. */
      card.addEventListener('focusout', e => {
        if (!e.relatedTarget || !card.contains(e.relatedTarget)) stopPlaying();
      });

      /* Nothing plays to an empty room. This only ever pauses the picture —
         it never cancels the dwell or unwinds the collapse, because a card
         that is still focused when you come back should still be playing. */
      document.addEventListener('visibilitychange', () => {
        if (!video) return;
        if (document.hidden) video.pause();
        else if (state === 'playing') video.play().catch(() => {});
      });
      this.set(s);
    },

    /* Swaps the show. Re-renders rather than cross-fading: the card is a
       single unit, so there is no transition to design yet.

       Autoplay is torn down with it and re-armed by the focus that follows:
       a new title means a new clip, and the dwell starts again from zero. */
    set(s) {
      show = s;
      clearTimers();
      state = 'off';
      card.classList.remove('collapsed', 'playing');
      const v = vars(s);
      apply(stack, v);
      apply(card, v);
      card.innerHTML = body(s);

      meta = card.querySelector('.ll-meta');
      meta.addEventListener('transitionend', onMetaEnd);

      /* Muted and playsinline are set on the element as well as in the markup,
         because both are what let a clip start without a gesture and neither
         should depend on the attribute surviving a re-render. */
      plate = card.querySelector('.ll-plate');
      video = card.querySelector('.ll-video');
      video.muted = true;
      video.playsInline = true;
      if (s.img.clip) video.src = TV.root + s.img.clip;
    },

    /* True while the remote is anywhere on the card; off means dead square.
       This drives the parallax only — autoplay is bound to one button.
       Leaving takes both axes back to 0 and re-arms the still variant's
       cue, so the next arrival starts with the quip on its own again. */
    live(on) {
      const was = isLive;
      isLive = !!on;
      if (!isLive) {
        restX = 0; releasePointer(); offset(0);
        card.style.setProperty('--py', '0');
        moves = 0; applyVariant();
      } else if (!was) { moves = 0; applyVariant(); }
    },

    /* Where the layers come to rest for the thing that now has focus. The
       card glides there and stops: there is no push-out and no return, so
       there is no end for it to bounce at. Off the card, rest is dead centre. */
    restAt(x) {
      const to = isLive ? x : 0;
      if (isLive && to !== restX) movement();
      restX = to; offset(restX);
    },

    /* Arriving on the card with ▼ or ▲ leans it the way the remote came
       from and glides that lean out: -0.6 from above, +0.6 from below, to
       0 on the card's own 600 ms ease. The lean is set with the transition
       off for one frame, so it is in place before the glide starts and
       nothing snaps into it. ◀ ▶ never touch this axis. */
    enterFrom(dir) {
      if (!card || still.matches) return;
      const py = dir === 'down' ? -0.6 : dir === 'up' ? 0.6 : null;
      if (py === null) return;
      card.classList.add('jump');
      card.style.setProperty('--py', String(py));
      void card.offsetWidth;
      card.classList.remove('jump');
      /* Released on the next frame, so the lean is painted before the glide
         starts. The timeout is the backstop: rAF does not run in a
         background tab, and without it the card would sit leaned until the
         tab came back. */
      const release = () => { if (!tracking) card.style.setProperty('--py', '0'); };
      requestAnimationFrame(release);
      setTimeout(release, 60);
    },

    /* full | still — see applyVariant. */
    get variant() { return variant; },
    setVariant(v) { variant = v === 'still' ? 'still' : 'full'; applyVariant(); return variant; },

    /* Autoplay is tied to one target: the primary button. Holding there is
       what "the unit is selected" means, and three seconds of it is the cue.
       Moving to the other button, up to the nav, down to the rails or out of
       the card entirely all leave, and all cancel a dwell still counting.

       `el` is the element the engine just focused; mirroring DOM focus onto
       it here is what makes focusin, focusout and Tab work at all. */
    autoplay(on, el) {
      if (el && el.focus && document.activeElement !== el) {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      on ? arm() : stopPlaying();
    }
  };
})();
