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
    '--keysize': s.card.keysize || '100%',
    '--seed': s.bg,
    '--tint': s.card.tint,
    '--shade': s.card.shade,
    '--accent': s.card.accent,
    /* The three stops of this show's edge ombre, and how far back it is
       held. News is the only title that asks to be held back. */
    '--omb1': (s.card.ombre || [s.card.accent])[0],
    '--omb2': (s.card.ombre || [s.card.accent, s.card.accent])[1] || s.card.accent,
    '--omb3': (s.card.ombre || [s.card.accent, s.card.accent, s.card.accent])[2] || s.card.accent,
    '--omb-op': String(s.card.ombreOp != null ? s.card.ombreOp : 1)
  });

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  /* FOX · 81m • 2022 • Drama • TV-PG */
  const metaRow = c => `<div class="ll-metarow"><img class="ll-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    c.meta.map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  /* The two review overlays. Neither is part of the design: the crop guide
     draws the boundary between the copy zone and the face zone so a reframe
     can be measured against something, and the comparison puts Glass and
     Liquid Glass next to each other inside the card, where the blur has the
     card's own art to sample. */
  const guides = () => `
    <div class="ll-guides" aria-hidden="true">
      <i class="ll-gzone ll-gtext"></i><i class="ll-gzone ll-gface"></i><i class="ll-gsafe"></i>
      <u class="l">Copy + CTA</u><u class="r">Faces</u>
    </div>`;

  const compare = () => `
    <div class="ll-compare" aria-hidden="true">
      <div class="ll-chead">Remind Me · <span class="ll-cplat">STV</span></div>
      <div class="ll-crow"><span>Glass</span>
        <div class="ll-btn glass">${TV.icon('bellplus')}<span>Remind Me</span></div></div>
      <div class="ll-crow"><span>Liquid Glass</span>
        <div class="ll-btn liquid">${TV.icon('bellplus')}<span>Remind Me</span></div></div>
    </div>`;

  const body = s => {
    const c = s.card;
    return `
      <div class="ll-bleed"></div>
      <div class="ll-card">
        <div class="ll-plate">
          <video class="ll-video" muted playsinline loop preload="auto" aria-hidden="true" tabindex="-1"></video>
          <div class="ll-key">
            <div class="ll-art"></div>
            <div class="ll-artdim"></div>
          </div>
          <div class="ll-softwrap"><div class="ll-soft"></div></div>
          <div class="ll-tint"></div>
          <div class="ll-shade"></div>
          <div class="ll-scrim"></div>
        </div>
        <div class="ll-text">
          <h1 class="ll-quip"><span class="ll-quipin">${c.quip.map(esc).join('<br>')}</span></h1>
          <div class="ll-block">
            <div class="ll-title">
              <div class="ll-logobox"><img class="ll-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
              <div class="ll-meta">
                ${metaRow(c)}
                ${TV.statusRow(c, 'll-callout')}
              </div>
            </div>
            <div class="ll-ctas">${TV.ctaRow(c, 'll-btn')}</div>
          </div>
        </div>
        ${guides()}
        ${compare()}
        <div class="ll-edge" aria-hidden="true"></div>
      </div>`;
  };

  /* ---------------- Autoplay ----------------
     Two and a half seconds on Add to My Stuff and the trailer takes over.
     The sequence itself is three overlapping beats and all of it is in
     card.css, on delays, so this file only decides when it starts, when it
     stops, and how far the logo has to travel.

       0–400     the buttons dissolve, drifting 10 px down
       200–700   the tagline and the meta glide 20 px down and fade, the key
                 art dims, and the logo starts moving
       500–1100  the logo settles lower-left, the key art dissolves off a
                 clip that is already underneath it at full opacity, and
                 the corner shade goes with it

     Leaving is the same three beats mirrored across 1100 ms. One class
     drives both directions, which is what keeps them exact.

     The logo's travel is measured rather than guessed: the distance from
     the bottom of the logo box to the bottom of the block is exactly the
     meta, the gap and the button row, so dropping the logo by it lands it
     where the buttons were standing. Measured on every show swap and on
     every arm, because a different wordmark is a different box. */
  const DWELL = 2500, MOTION = 1100;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  let video = null, block = null, logobox = null;
  let dwellT = 0, outT = 0, rolled = false, rollT = 0;
  let state = 'off';   /* off | playing */

  function clearTimers() { clearTimeout(dwellT); clearTimeout(outT); dwellT = outT = 0; }

  /* Where the wordmark parks while the clip runs: local y 591 with the box
     capped at 110 tall, so its baseline sits at 701 in card space. The drop
     is measured rather than hard-coded because a different wordmark is a
     different box, and the scale rides on transform-origin left bottom so
     the corner the drop aims at is the corner that stays put. */
  const PLAY_LOGO_BOTTOM = 701, PLAY_LOGO_H = 110, REST_LOGO_H = 180;

  function measureDrop() {
    if (!card || !logobox) return;
    const s = TV.scale || 1;
    const cb = card.getBoundingClientRect();
    const bottom = (logobox.getBoundingClientRect().bottom - cb.top) / s;
    card.style.setProperty('--logo-drop', (PLAY_LOGO_BOTTOM - bottom).toFixed(1) + 'px');
    card.style.setProperty('--logo-scale', (PLAY_LOGO_H / REST_LOGO_H).toFixed(4));
  }

  /* The clip is rolled before the dwell is up, not when it is wanted. A video
     told to play at the same moment it is told to appear spends its first
     frames decoding, and what the card shows for those frames is black. So
     focus arriving on the button starts it muted at opacity 0 and pauses it
     on a decoded frame a third of a second later; by the time beat 3 asks
     for it there is a picture to dissolve into. */
  function preroll() {
    if (rolled || !TV.hasMedia(video) || !video.getAttribute('src')) return;
    rolled = true;
    try { video.currentTime = 0; } catch (e) {}
    const p = video.play();
    if (p && p.catch) p.catch(() => { rolled = false; });
    clearTimeout(rollT);
    rollT = setTimeout(() => { rollT = 0; if (state !== 'playing' && video) video.pause(); }, 340);
  }

  /* Armed by focus landing on Add to My Stuff, and only by that. Anything
     else — the other button, the nav, the rails, tabbing clean out of the
     card — calls stopPlaying instead. */
  function arm() {
    if (!TV.hasMedia(video)) return;
    clearTimers();
    measureDrop();
    preroll();
    if (state === 'playing') return;
    dwellT = setTimeout(() => { dwellT = 0; play(); }, DWELL);
  }

  function play() {
    if (state === 'playing') return;
    state = 'playing';
    clearTimeout(rollT); rollT = 0;
    card.classList.add('playing');
    const p = video.play();
    if (p && p.catch) p.catch(err => {
      /* Muted + playsinline should never be blocked, so if it is, say so
         rather than leaving a card that quietly does nothing. */
      console.warn('[limelight] trailer did not start:', err && err.name, err && err.message, video.currentSrc);
    });
  }

  /* The clip keeps running while it fades back out — pausing it on the first
     frame of the dissolve freezes the picture mid-crossfade, which reads as a
     stall rather than a hand-back. */
  function stopPlaying() {
    clearTimers();
    if (state === 'off') return;
    state = 'off';
    card.classList.remove('playing');
    outT = setTimeout(() => {
      outT = 0;
      if (state === 'off' && video) { video.pause(); rolled = false; }
    }, still.matches ? 0 : MOTION);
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

  /* ---------------- Review switches ----------------
     Two things that change how the card is rendered for review and nothing
     about what it is. `platform` is which TV the card is pretending to be
     drawn on — Roku has no backdrop-filter, so a Glass button there has to
     carry its own contrast — and `review` is which overlay is up. */
  let plat = 'stv', overlay = 'off', stroke = 'animated';

  function platform(p) {
    plat = p === 'roku' ? 'roku' : 'stv';
    const st = document.querySelector('.stage');
    if (st) st.classList.toggle('roku', plat === 'roku');
    const tag = card && card.querySelector('.ll-cplat');
    if (tag) tag.textContent = plat === 'roku' ? 'Roku' : 'STV';
    return plat;
  }

  function edge(m) {
    stroke = m === 'static' ? 'static' : 'animated';
    if (card) card.classList.toggle('edge-static', stroke === 'static');
    return stroke;
  }

  function review(o) {
    overlay = ['off', 'guides', 'compare'].includes(o) ? o : 'off';
    if (!card) return overlay;
    card.classList.toggle('guides', overlay === 'guides');
    card.classList.toggle('compare', overlay === 'compare');
    return overlay;
  }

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

    /* It never stops. Freezing the drift while the trailer is up and
       letting it go again on the way out means the plate's transform is
       held at one value for a second and then snaps to wherever the sine
       has got to — a jump, right in the middle of the hand-back. Three
       pixels of drift under a playing clip costs nothing; the snap did. */
    if (plate) {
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
      window.addEventListener('resize', () => measureDrop());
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
         it never cancels the dwell or reverses the sequence, because a card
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
      card.classList.remove('playing');
      const v = vars(s);
      apply(stack, v);
      apply(card, v);
      card.innerHTML = body(s);

      /* Muted and playsinline are set on the element as well as in the markup,
         because both are what let a clip start without a gesture and neither
         should depend on the attribute surviving a re-render. */
      plate = card.querySelector('.ll-plate');
      block = card.querySelector('.ll-block');
      logobox = card.querySelector('.ll-logobox');
      video = card.querySelector('.ll-video');
      video.muted = true;
      video.playsInline = true;
      rolled = false; clearTimeout(rollT); rollT = 0;
      TV.setMedia(video, s);

      /* The drop depends on the wordmark's box, so it is measured per show —
         once now, and again once the logo has actually arrived. */
      measureDrop();
      const logo = card.querySelector('.ll-logo');
      if (logo && !logo.complete) logo.addEventListener('load', measureDrop, { once: true });
      platform(plat); review(overlay); edge(stroke);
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

    /* Review chrome. stv | roku, and off | guides | compare. */
    get platform() { return plat; },
    setPlatform(p) { return platform(p); },
    get review() { return overlay; },
    setReview(o) { return review(o); },
    get stroke() { return stroke; },
    setStroke(m) { return edge(m); },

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
