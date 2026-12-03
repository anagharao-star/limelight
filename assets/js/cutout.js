/* ==================================================================
   Cutout — renderer and the expand.

   One show in, one unit out, the same contract as the other two:
   everything that differs between titles lives in SHOWS[key] and this
   file only decides how those values become markup and properties.

   The whole prototype turns on one number per show. The cutout was cut
   from the key art, so the two are the same pixels; this file works out
   one transform that frames the art in the card, writes it to one custom
   property, and both the art and the cutout are drawn by it. There is no
   second calculation that could disagree with the first.

   Usage:
     Cutout.mount(document.getElementById('unit'), SHOWS.murder);
     Cutout.set(SHOWS.doc);        // swap the show
     Cutout.autoplay(on, el);      // focus landed on / left the buttons
     Cutout.kick();                // any input

   Depends on tv.js for TV.root, TV.icon and TV.cardBg.
   ================================================================== */
(() => {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const QS = new URLSearchParams(location.search);

  const NET_LOGO = 'assets/img/fox-logo.png';

  /* The canvas and the card, the two fixed things in here. */
  const W = 1920, H = 1080;
  const CARD = { x: 160, y: 200, w: 1621, h: 724 };
  /* A plain cover fit of the card: the scale at which the full-width art
     exactly spans it. Every show starts here and zooms in only as far as
     its own cutout needs to clear the card's top edge. */
  const COVER = CARD.w / W;

  let host = null, show = null, root = null, stage = null;
  let video = null, meta = null, lock = null, logobox = null;

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  const metaRow = c => `<div class="cu-metarow"><img class="cu-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    c.meta.map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  const aboveRow = () => ((window.SHELVES && SHELVES[1] && SHELVES[1].items) || [])
    .slice(0, 7).map(([, bg]) => `<i style="${TV.cardBg(bg)}"></i>`).join('');

  /* Two windows on one plate. The plate is written out twice because the
     two windows clip differently — the card on all four sides, the cutout
     with its top side open — but both copies are the same element with
     the same rule and the same three properties, so they resolve to the
     same matrix every frame. */
  const body = s => `
    <div class="cu-topclip" aria-hidden="true"><div class="cu-above">${aboveRow()}</div></div>
    <div class="cu-glow" aria-hidden="true"></div>
    <div class="cu-win">
      <div class="cu-plate">
        <img class="cu-art" src="${TV.root}${s.img.hero}" alt="">
        <video class="cu-video" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
      </div>
      <div class="cu-grade"></div>
      <div class="cu-light"></div>
      <div class="cu-bot"></div>
    </div>
    <div class="cu-cutwin" aria-hidden="true">
      <div class="cu-plate"><img class="cu-cut" src="${TV.root}${s.cut.cut}" alt=""></div>
    </div>
    <div class="cu-ui">
      <div class="cu-lock">
        <div class="cu-logobox"><img class="cu-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
        <div class="cu-meta">
          ${metaRow(s.card)}
          <div class="cu-tagline">${esc(s.card.tagline)}</div>
        </div>
        <div class="cu-ctas">
          <div class="cu-btn" role="button" tabindex="0" data-f="cta-add" data-group="cta" data-label="Add to My Stuff" data-sub="Adds the title to My Stuff">${TV.icon('plus')}<span id="cu-add">Add to My Stuff</span></div>
          <div class="cu-btn" role="button" tabindex="0" data-f="cta-remind" data-group="cta" data-label="Remind Me" data-sub="Sets a reminder for the premiere">${TV.icon('bellplus')}<span id="cu-remind">Remind Me</span></div>
        </div>
      </div>
    </div>`;

  /* ---------------- The plate ----------------
     Two numbers describe the resting frame: how far the show's tallest
     head should rise above the card, and how much the art is allowed to
     be zoomed past a plain cover fit to let it. Everything else follows.

       y of the ink on screen   = ty + s * ink
       the breakout             = cardTop - that
     so                      ty = cardTop - breakout - s * ink

     and the art has to keep covering the card, which is the floor:
       ty + H*s >= cardBottom   and   ty <= cardTop

     The horizontal is centred on the card rather than on the canvas,
     because at a cover fit the art is exactly the card's width and has
     nothing to spare on either side. */
  function frame(s) {
    const c = s.cut;
    const sc = Math.max(COVER, c.s || COVER);
    const ty = CARD.y - (c.out || 0) - sc * (c.ink || 0);
    const tx = CARD.x + (CARD.w - W * sc) / 2;
    /* If a show ever asks for more breakout than its scale can pay for,
       the art would lift off the card floor. Say so rather than shipping
       a hairline of page colour under the picture. */
    const floor = ty + H * sc;
    if (floor < CARD.y + CARD.h - 0.5 || ty > CARD.y + 0.5) {
      console.warn('[limelight] cutout: the frame does not cover the card for',
        s.title, { scale: sc, ty, floor, needs: CARD.y + CARD.h });
    }
    return {
      '--tx': tx.toFixed(2) + 'px',
      '--ty': ty.toFixed(2) + 'px',
      '--s': sc.toFixed(5),
      /* The light behind the card is centred on the cutout rather than on
         the card, so it reads as coming from behind the figures. Taken
         through the same transform as everything else, so it follows them
         if the frame is ever retuned. */
      '--glow-x': (tx + sc * (c.inkX || W / 2) - CARD.x).toFixed(1) + 'px'
    };
  }

  const vars = s => Object.assign({
    '--glow': s.cut.glow,
    '--core': s.cut.core || s.cut.glow,
    '--glow-op': String(s.cut.glowOp),
    '--grade-op': String(s.cut.gradeOp != null ? s.cut.gradeOp : .35),
    '--shade': s.card.shade,
    '--accent': s.card.accent
  }, frame(s));

  /* How far the title has to travel to sit just above the buttons: the
     meta's own height plus the gap that goes with it. Measured, because
     the meta is two lines of real copy and the logos are all different
     shapes. */
  function measure() {
    if (!meta || !lock) return;
    const gap = parseFloat(getComputedStyle(lock).rowGap) || 0;
    root.style.setProperty('--drop', (meta.offsetHeight + gap).toFixed(1) + 'px');
  }

  /* ---------------- The sequence ----------------
     One class and one continuous motion. The staging lives in the CSS
     delays — 0 for the title, 300 for the card — so there is nothing
     here to keep in step with it; this only decides when it starts and
     how long to wait before the clip is paused on the way out. */
  const MOTION = 900;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Idle-triggered, and it re-arms. Focus on either button plus IDLE_MS
     of nothing starts it; every input — a key, a pointer move, stepping
     between the buttons — clears that timer and starts it again from
     zero; any input while it is up reverses it; and the timer starts
     again the moment it is back at rest, so pausing again replays it. */
  const IDLE_MS = Math.max(400, +QS.get('idle') || 3000);

  let dwellT = 0, outT = 0, playing = false, armed = false;

  function clearTimers() { clearTimeout(dwellT); clearTimeout(outT); dwellT = outT = 0; }

  function arm() { armed = true; kick(); }
  function disarm() { armed = false; clearTimeout(dwellT); dwellT = 0; stop(); }

  function kick() {
    if (!armed) return;
    if (playing) { stop(); return; }
    dwell();
  }

  function dwell() {
    clearTimeout(dwellT); dwellT = 0;
    if (!armed || playing || !video || !video.src) return;
    dwellT = setTimeout(() => { dwellT = 0; start(); }, IDLE_MS);
  }

  function start() {
    if (playing) return;
    playing = true;
    clearTimeout(outT); outT = 0;
    root.classList.add('play');
    stage.classList.add('playing');
    try { video.currentTime = 0; } catch (e) {}
    const p = video.play();
    if (p && p.catch) p.catch(err => {
      console.warn('[limelight] trailer did not start:', err && err.name, err && err.message, video.currentSrc);
    });
  }

  /* The same motion mirrored. The clip keeps running the whole way down —
     pausing it on the first frame of a 600 ms close freezes the picture
     mid-shot, which reads as a stall rather than a hand-back — and the
     dwell starts again as soon as the card is a card again. */
  function stop() {
    if (!playing) return;
    playing = false;
    root.classList.remove('play');
    stage.classList.remove('playing');
    clearTimeout(outT);
    outT = setTimeout(() => {
      outT = 0;
      if (!playing && video) video.pause();
      dwell();
    }, still.matches ? 0 : MOTION);
  }

  /* Every key is an input. At rest it restarts the dwell; with the card
     open it closes it, and OK and Back are both swallowed in that case,
     so the first press only returns — it must not also toggle My Stuff
     or take the page back. A direction is let through, so it both
     returns and moves where it was going. */
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const open = playing;
    kick();
    if (!open) return;
    const swallow = e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'
      || e.key === 'Escape' || e.key === 'Backspace';
    if (swallow) { e.preventDefault(); e.stopPropagation(); TV.focusById('cta-add', 'script'); }
  }

  window.Cutout = {
    get show() { return show; },
    get playing() { return playing; },

    mount(container, s) {
      host = container;
      stage = document.querySelector('.stage');
      host.insertAdjacentHTML('afterbegin', '<div class="cu" id="cu"></div>');
      root = host.querySelector('.cu');

      /* tv.js moves focus with a class and never calls focus(), so nothing
         on this site fires a focus event and nothing can be driven by Tab.
         The buttons are real focus targets here and the two models are
         kept in step both ways. */
      root.addEventListener('focusin', e => {
        const b = e.target.closest && e.target.closest('.cu-btn');
        if (b && TV.current !== b) TV.focusById(b.dataset.f, 'focus');
      });

      /* Only a genuine move to something outside the unit counts as
         leaving. A null relatedTarget is the window itself losing focus —
         clicking away, switching app — and that must not disarm. */
      root.addEventListener('focusout', e => {
        if (e.relatedTarget && !root.contains(e.relatedTarget)) disarm();
      });

      root.addEventListener('pointerover', e => {
        const b = e.target.closest && e.target.closest('.cu-btn');
        if (b && TV.current !== b) TV.focusById(b.dataset.f, 'hover');
      });

      /* A pointer move is an input too, the same as a key. */
      document.addEventListener('pointermove', kick);
      document.addEventListener('keydown', onKey, true);

      document.addEventListener('visibilitychange', () => {
        if (!video) return;
        if (document.hidden) video.pause();
        else if (playing) video.play().catch(() => {});
      });

      this.set(s);
      window.addEventListener('resize', measure);
    },

    set(s) {
      show = s;
      clearTimers();
      playing = false;
      root.classList.remove('play');
      stage.classList.remove('playing');
      apply(root, vars(s));
      root.innerHTML = body(s);

      meta = root.querySelector('.cu-meta');
      lock = root.querySelector('.cu-lock');
      logobox = root.querySelector('.cu-logobox');

      video = root.querySelector('.cu-video');
      video.muted = true;
      video.playsInline = true;
      /* No loop. The clip plays once and the card puts itself back. */
      video.loop = false;
      video.addEventListener('ended', () => { stop(); TV.focusById('cta-add', 'script'); });
      if (s.img.clip) video.src = TV.root + s.img.clip;

      measure();
      /* The logo decides the lockup's height, so the drop is only right
         once it has arrived. */
      const logo = root.querySelector('.cu-logo');
      if (logo && !logo.complete) logo.addEventListener('load', measure, { once: true });
    },

    /* Focus is on one of this unit's buttons, or it is not. `el` is the
       element the engine just focused — mirroring DOM focus onto it is
       what makes focusin and Tab work at all. */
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
