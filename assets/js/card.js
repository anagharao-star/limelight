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

  let host = null, show = null, card = null, stack = null;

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
        <div class="ll-art"></div>
        <video class="ll-video" muted playsinline loop preload="auto" aria-hidden="true" tabindex="-1"></video>
        <div class="ll-softwrap"><div class="ll-soft"></div></div>
        <div class="ll-tint"></div>
        <div class="ll-shade"></div>
        <div class="ll-scrim"></div>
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

  /* ---------------- Logo fit ----------------
     Every treatment gets the same optical weight rather than the same
     bounding box. Fitting to the box — object-fit: contain — runs a one-line
     wordmark out to the full 380 px while a two-line lockup caps at 126, so
     the slate reads unevenly and the wide ones sit hard against the edge of
     the text column. Matching area instead puts them all in the same visual
     register, and the box is still a hard clamp, so nothing can escape the
     safe area and nothing is ever cropped — this only ever scales. */
  const LOGO = { w: 380, h: 126, area: 30000 };

  function fitLogo(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return;
    const s = Math.min(Math.sqrt(LOGO.area / (w * h)), LOGO.w / w, LOGO.h / h);
    img.style.width = (w * s).toFixed(1) + 'px';
    img.style.height = (h * s).toFixed(1) + 'px';
  }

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

  /* The single number the whole parallax runs on. Horizontal only. */
  function offset(x) {
    if (card) card.style.setProperty('--px', clamp(x).toFixed(3));
  }

  /* Sweeping: the thumb moving on the remote's touch surface, which the
     pointer stands in for here. Only the focused card answers to it, the same
     way a touch surface only drives whatever currently has focus. It feeds
     the same offset, so it runs the same single transition. */
  function onPointerMove(e) {
    if (!isLive) return;
    const r = card.getBoundingClientRect();
    offset((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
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
      /* The sweep ends where the thing that has focus rests, not at centre. */
      card.addEventListener('pointerleave', () => { if (isLive) offset(restX); });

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

      const img = card.querySelector('.ll-logo');
      img.complete ? fitLogo(img) : img.addEventListener('load', () => fitLogo(img), { once: true });

      meta = card.querySelector('.ll-meta');
      meta.addEventListener('transitionend', onMetaEnd);

      /* Muted and playsinline are set on the element as well as in the markup,
         because both are what let a clip start without a gesture and neither
         should depend on the attribute surviving a re-render. */
      video = card.querySelector('.ll-video');
      video.muted = true;
      video.playsInline = true;
      if (s.img.clip) video.src = TV.root + s.img.clip;
    },

    /* True while the remote is anywhere on the card; off means dead square.
       This drives the parallax only — autoplay is bound to one button. */
    live(on) {
      isLive = !!on;
      if (!isLive) { restX = 0; offset(0); }
    },

    /* Where the layers come to rest for the thing that now has focus. The
       card glides there and stops: there is no push-out and no return, so
       there is no end for it to bounce at. Off the card, rest is dead centre. */
    restAt(x) { restX = isLive ? x : 0; offset(restX); },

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
