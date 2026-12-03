/* ==================================================================
   Cutout — renderer and the step-in sequence.

   One show in, one unit out, the same contract as the other two:
   everything that differs between titles lives in SHOWS[key] and this
   file only decides how those values become markup and properties.

   Usage:
     Cutout.mount(document.getElementById('unit'), SHOWS.murder, 'm');
     Cutout.set(SHOWS.doc);        // swap the show
     Cutout.autoplay(on, el);      // focus landed on / left the buttons
     Cutout.kick();                // any input

   Depends on tv.js for TV.root, TV.icon and TV.cardBg.
   ================================================================== */
(() => {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const url = p => `url('${TV.root}${p}')`;
  const QS = new URLSearchParams(location.search);

  const NET_LOGO = 'assets/img/fox-logo.png';

  /* Phone or television. Only the numbers differ — see the bottom of
     cutout.css — so this is one class and one table of geometry. */
  const PHONE = { w: 358, h: 444 };
  const TVC   = { w: 1621, h: 640 };

  let host = null, show = null, root = null, phone = false;
  let video = null, logobox = null, meta = null, lock = null;

  const geo = () => (phone ? PHONE : TVC);

  const vars = s => {
    const c = s.cut;
    return {
      '--key': url(c.art || s.img.hero),
      '--focal': c.focal || s.card.focal || s.pos || '50% 50%',
      '--seed': s.bg,
      '--glow': c.glow,
      '--core': c.core || c.glow,
      '--glow-op': String(c.glowOp),
      '--grade-op': String(c.gradeOp != null ? c.gradeOp : .35),
      '--shade': s.card.shade,
      '--accent': s.card.accent
    };
  };

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  const metaRow = c => `<div class="cu-metarow"><img class="cu-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    c.meta.map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  const aboveRow = () => ((window.SHELVES && SHELVES[1] && SHELVES[1].items) || [])
    .slice(0, 7).map(([, bg]) => `<i style="${TV.cardBg(bg)}"></i>`).join('');

  const body = s => {
    const c = s.card;
    return `
      ${phone ? '' : `<div class="cu-above" aria-hidden="true">${aboveRow()}</div>`}
      <div class="cu-glow" aria-hidden="true"></div>
      <div class="cu-card">
        <div class="cu-plate">
          <div class="cu-art"></div>
          <video class="cu-video" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
          <div class="cu-grade"></div>
          <div class="cu-light"></div>
        </div>
        <div class="cu-quipshade"></div>
        <div class="cu-botshade"></div>
      </div>
      <div class="cu-cutclip" aria-hidden="true"><div class="cu-cutscale">
        <img class="cu-cut" src="${TV.root}${s.cut.cutout}" alt="">
      </div></div>
      <div class="cu-ui">
        <h1 class="cu-quip">${c.quip.map(esc).join('<br>')}</h1>
        <div class="cu-lock">
          <div class="cu-logobox"><img class="cu-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
          <div class="cu-meta">
            ${metaRow(c)}
            <div class="cu-tagline">${esc(c.tagline)}</div>
          </div>
          <div class="cu-ctas">
            <div class="cu-btn" role="button" tabindex="0" data-f="cta-add" data-group="cta" data-label="Add to My Stuff" data-sub="Adds the title to My Stuff">${TV.icon('plus')}<span id="cu-add">Add to My Stuff</span></div>
            <div class="cu-btn" role="button" tabindex="0" data-f="cta-remind" data-group="cta" data-label="Remind Me" data-sub="Sets a reminder for the premiere">${TV.icon('bellplus')}<span id="cu-remind">Remind Me</span></div>
          </div>
        </div>
      </div>
      ${s.cut.tbd ? '<div class="cu-tbd">ART TBD</div>' : ''}`;
  };

  /* ---------------- Placement ----------------
     The cutout is placed by two numbers and nothing else: where it
     stands across the card, and how far it rises above the card top.
     Its height follows from the second of those — bottom flush with the
     card floor, top --out above the card ceiling — and its width from
     the picture's own aspect, so the figures are never stretched.

     The push scales the plate and the cutout from the same point in
     space: the face line of the cutout, written per show as a fraction
     of the cutout's own height. The two boxes are different sizes and
     sit at different origins, so the point is resolved in pixels for
     each of them rather than shared as a percentage. */
  function place(s) {
    const g = geo(), c = s.cut;
    const out = phone ? c.outM : c.out;
    const h = g.h + out;
    const w = h * (c.ar || 1);
    const x = g.w * c.x / 100;

    root.style.setProperty('--out', out + 'px');
    root.style.setProperty('--cut-w', w.toFixed(1) + 'px');
    root.style.setProperty('--cut-x', x.toFixed(1) + 'px');

    /* The face, in page terms: down from the cutout's top edge, which is
       `out` above the card top. */
    const faceY = -out + h * (c.face || .1);
    const el = root.querySelector('.cu-cutscale');
    const plate = root.querySelector('.cu-plate');
    /* The clip box starts --room above the card, so the cutout's own
       origin is measured from there. */
    const room = phone ? 90 : 96;
    if (el) el.style.transformOrigin = `${x.toFixed(1)}px ${(faceY + room).toFixed(1)}px`;
    if (plate) plate.style.transformOrigin = `${x.toFixed(1)}px ${faceY.toFixed(1)}px`;
  }

  /* How far the title has to travel to land on the button row: the meta's
     own height plus the gap that goes with it. Measured rather than
     written down, because the meta is two lines of real copy. */
  function measure() {
    if (!meta || !lock) return;
    const gap = parseFloat(getComputedStyle(lock).rowGap) || 0;
    root.style.setProperty('--drop', (meta.offsetHeight + gap).toFixed(1) + 'px');
  }

  /* ---------------- The sequence ----------------
     Three rungs, because clear and push start together:

       0   clear 450 + push 700      700
       1   wipe                      900
       2   step                      500

     Each is allowed to land before the next begins, which is what makes
     it read as one move. Out is the same ladder downwards on the same
     durations, so the way out is the way in backwards. */
  const RUNG = [['clear', 'push'], ['wipe'], ['step']];
  const MS = [700, 900, 500];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* The idle model, identical to Full Bleed's: focus on either button
     plus IDLE_MS of nothing starts it, every input clears that timer and
     starts it again from zero, and it re-arms itself at rest, so it
     plays as many times as you let it. */
  const IDLE_MS = Math.max(400, +QS.get('idle') || 3000);
  const AUTO_REPLAY = true;

  let dwellT = 0, stepT = 0, at = -1, unwinding = false;
  let armed = false, needInput = false;

  function clearTimers() { clearTimeout(dwellT); clearTimeout(stepT); dwellT = stepT = 0; }

  function arm() { armed = true; needInput = false; kick(); }
  function disarm() { armed = false; clearTimeout(dwellT); dwellT = 0; unwind(); }

  function kick() {
    if (!armed) return;
    needInput = false;
    if (at >= 0 || unwinding) { unwind(); return; }
    dwell();
  }

  function dwell() {
    clearTimeout(dwellT); dwellT = 0;
    if (!armed || needInput || at >= 0 || unwinding) return;
    if (!video || !video.src) return;
    dwellT = setTimeout(() => { dwellT = 0; stepUp(); }, IDLE_MS);
  }

  function stepUp() {
    at += 1;
    RUNG[at].forEach(k => root.classList.add(k));
    if (at === 1) play();
    if (at < RUNG.length - 1) {
      stepT = setTimeout(() => { stepT = 0; stepUp(); }, still.matches ? 0 : MS[at]);
    }
  }

  /* Leaving, from wherever it got to. Guarded because several things can
     ask for it at once — a key press also moves focus, and both arrive
     here — and an unwind already in flight must keep its staging rather
     than be stepped twice in one frame. */
  function unwind() {
    if (at < 0) { clearTimers(); return; }
    if (unwinding) return;
    clearTimers();
    unwinding = true;
    stepDown();
  }

  function stepDown() {
    const i = at;
    RUNG[i].forEach(k => root.classList.remove(k));
    if (i === 1) stopVideo();
    at -= 1;
    if (at >= 0) { stepT = setTimeout(stepDown, still.matches ? 0 : MS[i]); return; }
    stepT = 0; unwinding = false;
    if (AUTO_REPLAY) dwell(); else needInput = true;
  }

  function play() {
    try { video.currentTime = 0; } catch (e) {}
    const p = video.play();
    if (p && p.catch) p.catch(err => {
      console.warn('[limelight] trailer did not start:', err && err.name, err && err.message, video.currentSrc);
    });
  }

  /* The clip keeps running all the way down its own reverse wipe —
     pausing it on the first frame of a 900 ms reveal freezes the picture
     mid-shot, which reads as a stall rather than a hand-back. */
  function stopVideo() {
    const v = video;
    setTimeout(() => { if (v && at < RUNG.length - 1) v.pause(); }, MS[1]);
  }

  /* Every key is an input. At rest that restarts the dwell; with the
     sequence up it puts it away, and OK and Back are both swallowed so
     the first press only exits — it must not also toggle My Stuff or
     take the page back. A direction is let through, so it both exits and
     moves where it was going. */
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const up = at >= 0 || unwinding;
    kick();
    if (!up) return;
    const swallow = e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'
      || e.key === 'Escape' || e.key === 'Backspace';
    if (swallow) { e.preventDefault(); e.stopPropagation(); rest(); }
  }

  function rest() { TV.focusById('cta-add', 'script'); }

  window.Cutout = {
    get show() { return show; },
    get phone() { return phone; },

    mount(container, s, mode) {
      host = container;
      phone = mode === 'phone';
      host.insertAdjacentHTML('afterbegin', `<div class="cu${phone ? ' m' : ''}" id="cu"></div>`);
      root = host.querySelector('.cu');
      if (QS.get('debug')) root.classList.add('debug');

      /* tv.js moves focus with a class and never calls focus(), so nothing
         on this site fires a focus event and nothing can be driven by Tab.
         The buttons are real focus targets here and the two models are
         kept in step both ways. */
      root.addEventListener('focusin', e => {
        const b = e.target.closest && e.target.closest('.cu-btn');
        if (b && TV.current !== b) TV.focusById(b.dataset.f, 'focus');
      });

      /* Only a genuine move to something else outside the unit counts as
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
        else if (at >= RUNG.length - 1) video.play().catch(() => {});
      });

      this.set(s);
      window.addEventListener('resize', measure);
    },

    set(s) {
      show = s;
      clearTimers();
      at = -1; unwinding = false; needInput = false;
      root.classList.remove('clear', 'push', 'wipe', 'step');
      apply(root, vars(s));
      root.innerHTML = body(s);

      logobox = root.querySelector('.cu-logobox');
      meta = root.querySelector('.cu-meta');
      lock = root.querySelector('.cu-lock');

      video = root.querySelector('.cu-video');
      video.muted = true;
      video.playsInline = true;
      /* No loop. The clip plays once and the unit puts itself away. */
      video.loop = false;
      video.addEventListener('ended', () => { unwind(); rest(); });
      if (s.img.clip) video.src = TV.root + s.img.clip;

      place(s);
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
