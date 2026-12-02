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
        <video class="ll-video" muted playsinline loop preload="none" aria-hidden="true" tabindex="-1"></video>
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
                <div class="ll-btn" role="button" data-f="cta-add" data-group="cta" data-label="Add to My Stuff" data-sub="Adds the title to My Stuff">${TV.icon('plus')}<span id="ll-add">Add to My Stuff</span></div>
                <div class="ll-btn" role="button" data-f="cta-remind" data-group="cta" data-label="Remind Me" data-sub="Sets a reminder for the premiere">${TV.icon('bellplus')}<span id="ll-remind">Remind Me</span></div>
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
     Rest on the card for DWELL and the trailer takes over: the clip crossfades
     up over the key art, the quip and the shade behind it clear off, and the
     meta collapses so the buttons rise into the space. Moving off the card
     runs it backwards. The lockup and the buttons never fade.

     The collapse is measured here because CSS cannot transition to or from
     auto; everything else is opacity and lives in card.css. None of this
     touches --px, so the parallax is exactly what it was. */
  const DWELL = 2000;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  let video = null, meta = null, dwell = 0, playing = false;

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
    if (e.propertyName === 'height' && !playing) meta.style.height = '';
  }

  /* Called the moment the card takes focus. The clip only starts downloading
     here, so a card nobody has landed on costs nothing, and the two seconds of
     dwell double as its head start. Moving between the two buttons is still
     resting on the same card, so the timer is not restarted for it. */
  function arm() {
    if (!video || !video.src || playing || dwell) return;
    video.preload = 'auto';
    video.load();
    dwell = setTimeout(() => { dwell = 0; startPlaying(); }, DWELL);
  }

  function startPlaying() {
    if (!video || !video.src || playing) return;
    video.currentTime = 0;
    const p = video.play();
    const go = () => { playing = true; card.classList.add('playing'); collapse(true); };
    p && p.then ? p.then(go).catch(() => {}) : go();
  }

  /* The clip keeps running while it fades back out — pausing it on the first
     frame of the crossfade freezes the picture mid-dissolve, which reads as a
     stall rather than a hand-back. */
  function stopPlaying() {
    clearTimeout(dwell); dwell = 0;
    if (!playing) return;
    playing = false;
    card.classList.remove('playing');
    collapse(false);
    const v = video;
    setTimeout(() => { if (v && !playing) v.pause(); }, 600);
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
      /* Nothing plays to an empty room, and coming back re-starts the dwell
         rather than leaving a focused card sitting dead. */
      document.addEventListener('visibilitychange',
        () => { if (document.hidden) stopPlaying(); else if (isLive) arm(); });
      this.set(s);
    },

    /* Swaps the show. Re-renders rather than cross-fading: the card is a
       single unit, so there is no transition to design yet.

       Autoplay is torn down and re-armed with it: a new title means a new
       clip, and the dwell starts again from zero. */
    set(s) {
      show = s;
      stopPlaying();
      const v = vars(s);
      apply(stack, v);
      apply(card, v);
      card.innerHTML = body(s);

      const img = card.querySelector('.ll-logo');
      img.complete ? fitLogo(img) : img.addEventListener('load', () => fitLogo(img), { once: true });

      meta = card.querySelector('.ll-meta');
      meta.addEventListener('transitionend', onMetaEnd);

      video = card.querySelector('.ll-video');
      video.muted = true;
      if (s.img.clip) video.src = TV.root + s.img.clip;
      if (isLive) arm();
    },

    /* True while the remote is on the card; off means dead square.

       Arriving plays a shift in the direction you travelled, which is how the
       card says it has taken focus — without it there is nothing to tell you
       the unit is selected, since the art looks the same either way. */
    live(on) {
      isLive = !!on;
      if (isLive) { arm(); } else { restX = 0; offset(0); stopPlaying(); }
    },

    /* Where the layers come to rest for the thing that now has focus. The
       card glides there and stops: there is no push-out and no return, so
       there is no end for it to bounce at. Off the card, rest is dead centre. */
    restAt(x) { restX = isLive ? x : 0; offset(restX); }
  };
})();
