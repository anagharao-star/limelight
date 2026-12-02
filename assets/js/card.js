/* ==================================================================
   Limelight promo card — renderer and parallax.

   One show in, one card out. Everything that differs between shows
   lives in SHOWS[key].card (see data.js); this file only decides how
   those values become markup and custom properties, so re-skinning the
   card for a new title never means touching CSS.

   Usage:
     LimelightCard.mount(container, SHOWS.murder);   // first paint
     LimelightCard.set(SHOWS.doc);                   // swap the show
     LimelightCard.live(true);                       // remote arrives on the card
     LimelightCard.nudge('right');                   // moved between the CTAs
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
     <div class="ll-motion">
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
      </div>
     </div>`;
  };

  /* ---------------- Parallax ----------------
     --px / --py are -1..1. Pointer movement sets them directly; a D-pad press
     leans the card that way and lets it fall back. Nothing moves unless the
     remote is actually on the card. */

  let isLive = false, settleT = 0;

  function tilt(x, y) {
    if (!card) return;
    card.style.setProperty('--px', clamp(x).toFixed(3));
    card.style.setProperty('--py', clamp(y).toFixed(3));
  }

  const rest = () => { clearTimeout(settleT); card.classList.remove('tracking', 'pressing'); tilt(0, 0); };

  /* The card's one gesture, used for every select state so the prototype has
     a single motion language: the card gathers itself against the direction of
     travel, carries through past rest, then springs home. 740 ms end to end,
     one timeline — a shift and a separate return is what read as a nod.
     `dir` is 'left' or 'right'; the whole motion mirrors. */
  const PRESS_MS = 740;
  function press(dir) {
    clearTimeout(settleT);
    card.classList.remove('tracking', 'pressing');
    tilt(0, 0);                              // hand the layers back from a sweep
    card.style.setProperty('--dir', dir === 'left' ? '-1' : '1');
    void card.offsetWidth;                   // restart the animation
    card.classList.add('pressing');
    settleT = setTimeout(() => card.classList.remove('pressing'), PRESS_MS);
  }

  /* Sweeping: the thumb moving on the remote's touch surface, which the
     pointer stands in for here. Only the focused card answers to it, the same
     way a touch surface only drives whatever currently has focus. */
  function onPointerMove(e) {
    if (!isLive || card.classList.contains('pressing')) return;
    const r = card.getBoundingClientRect();
    card.classList.add('tracking');
    tilt((e.clientX - (r.left + r.width / 2)) / (r.width / 2),
         (e.clientY - (r.top + r.height / 2)) / (r.height / 2));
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
      const was = isLive;
      isLive = !!on;
      if (!isLive) return rest();
      if (!was) press('right');
    },

    /* Moving between the two CTAs runs the same motion, mirrored to the way
       you moved: right to Remind Me, left back again. */
    nudge(dir) {
      if (isLive) press(dir);
    },

    /* OK on a CTA. Same motion again — one language for every select state. */
    press(dir) { if (isLive) press(dir || 'right'); },

    /* Where in the press the card is gliding, so a label can crossfade during
       that glide rather than after it. */
    glideAt: [100, 240]
  };
})();
