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
   thumb on the remote's touch surface.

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
        <div class="ll-softwrap"><div class="ll-soft"></div></div>
        <div class="ll-tint"></div>
        <div class="ll-shade"></div>
        <div class="ll-scrim"></div>
        <div class="ll-text">
          <h1 class="ll-quip">${c.quip.map(esc).join('<br>')}</h1>
          <div class="ll-block">
            <img class="ll-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}">
            <div class="ll-lower">
              <div class="ll-details">
                ${metaRow(c)}
                <div class="ll-tagline">${esc(c.tagline)}</div>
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

  /* ---------------- Parallax ----------------
     --px is -1..1 and horizontal only. Each focus position on the card has a
     resting value; the layers glide to it on one 600 ms ease and stop. There
     is no push-and-return anywhere, so there is no end to bounce at. Nothing
     moves unless the remote is actually on the card. */

  let isLive = false;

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
      card.addEventListener('pointerleave', () => { if (isLive) rest(); });
      this.set(s);
    },

    /* Swaps the show. Re-renders rather than cross-fading: the card is a
       single unit, so there is no transition to design yet. */
    set(s) {
      show = s;
      const v = vars(s);
      apply(stack, v);
      apply(card, v);
      card.innerHTML = body(s);
    },

    /* True while the remote is on the card; off means dead square.

       Arriving plays a shift in the direction you travelled, which is how the
       card says it has taken focus — without it there is nothing to tell you
       the unit is selected, since the art looks the same either way. */
    live(on) {
      isLive = !!on;
      if (!isLive) offset(0);
    },

    /* Where the layers come to rest for the thing that now has focus. The
       card glides there and stops: there is no push-out and no return, so
       there is no end for it to bounce at. Off the card, rest is dead centre. */
    restAt(x) { offset(isLive ? x : 0); }
  };
})();
