/* ==================================================================
   Cutout — renderer, the backlit glow and the expand into the player.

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
  /* The supplied player overlay, trimmed of the one-pixel frame it was
     exported with and resampled to the canvas. */
  const SCRIM = 'assets/img/player-scrim.png';

  /* The canvas and the card, the two fixed things in here. */
  const W = 1920, H = 1080;
  const CARD = { x: 160, y: 200, w: 1621, h: 724 };
  /* A plain cover fit of the card: the scale at which the full-width art
     exactly spans it. Every show starts here and zooms in only as far as
     its own cutout needs to clear the card's top edge. */
  const COVER = CARD.w / W;

  /* The lockup, laid out from the card's floor upwards, which is how the
     flex column actually resolves. Worked out rather than measured off
     the DOM, so the travel into the player is right on the first frame,
     before anything has been laid out or scaled. */
  const LOCK = { x: CARD.x + 84, ctaBottom: CARD.y + CARD.h - 56, ctaH: 60, gap: 32, logoH: 150 };

  /* The player frame, to its own coordinates. The logo box there has the
     same 2.8 aspect as the card's, which is what lets one uniform scale
     carry any of the five logos from one to the other and land exactly:
     object-fit resolves the same way in both, so the travel is a scale
     and a translate and nothing else. */
  const PLAYER = {
    logoW: 240.8, logoH: 86,          /* 420 x 150 at 0.573333 */
    logoX: 84, logoBottom: 727,
    metaX: 90, metaTop: 744, metaK: 1.5
  };

  let host = null, show = null, root = null, stage = null;
  let video = null, meta = null, lock = null;

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  const metaRow = c => `<div class="cu-metarow"><img class="cu-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    c.meta.map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  const aboveRow = () => ((window.SHELVES && SHELVES[1] && SHELVES[1].items) || [])
    .slice(0, 7).map(([, bg]) => `<i style="${TV.cardBg(bg)}"></i>`).join('');

  /* The player's own furniture, straight off the frame. Chapter ticks as
     a share of the scrubber, so they stay put at any width. */
  const TICKS = [34.9, 48.9, 63.2, 77.2];
  const player = () => `
    <div class="cu-player" aria-hidden="true">
      <div class="cu-pctrls">
        <i><svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4.5v4.2h4.2"/></svg></i>
        <i><svg class="solid" viewBox="0 0 24 24"><path d="M5 5.4v13.2c0 .8.9 1.3 1.6.9l9.2-6.6c.6-.4.6-1.4 0-1.8L6.6 4.5C5.9 4.1 5 4.6 5 5.4z"/><rect x="17.6" y="4.3" width="2.1" height="15.4" rx="1"/></svg></i>
        <i><svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="2.4"/><path d="M10 10.3a2.6 2.6 0 1 0 0 3.4M17.5 10.3a2.6 2.6 0 1 0 0 3.4"/></svg></i>
      </div>
      <div class="cu-scrub">
        <div class="cu-track">
          <i class="cu-fill"></i>
          ${TICKS.map(t => `<i class="cu-tick" style="left:${t}%"></i>`).join('')}
          <i class="cu-knob"></i>
        </div>
        <div class="cu-times"><span class="cu-now">26m</span><span class="cu-dur">1h 35m</span></div>
      </div>
      <div class="cu-explore">EXPLORE <svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6"/></svg></div>
    </div>`;

  /* Two windows on one plate. The plate is written out twice because the
     two windows clip differently — the card on all four sides, the cutout
     with its top side open — but both copies are the same element with
     the same rule and the same three properties, so they resolve to the
     same matrix every frame. A show with no cutout simply has no second
     window; nothing else in the unit changes. */
  const body = s => `
    <div class="cu-topclip" aria-hidden="true"><div class="cu-above">${aboveRow()}</div></div>
    <div class="cu-glow" aria-hidden="true">
      <i class="cu-halo"></i><i class="cu-rim"></i><i class="cu-crown"></i><i class="cu-dither"></i>
    </div>
    <div class="cu-win">
      <div class="cu-plate">
        <img class="cu-art" src="${TV.root}${s.img.hero}" alt="">
        <video class="cu-video" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
      </div>
      <div class="cu-cornerblur"></div>
      <div class="cu-corner"></div>
    </div>
    ${s.cut.cut ? `<div class="cu-cutwin" aria-hidden="true">
      <div class="cu-plate">
        <img class="cu-cut" src="${TV.root}${s.cut.cut}" alt="">
      </div>
    </div>` : ''}
    <div class="cu-scrim" aria-hidden="true"><img src="${TV.root}${SCRIM}" alt=""></div>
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
      ${player()}
    </div>`;

  /* ---------------- The plate ----------------
     Two numbers describe the resting frame: how far the show's lowest
     head should rise above the card, and how much the art is allowed to
     be zoomed past a plain cover fit to let it. Everything else follows.

       y of that ink on screen = ty + s * ink
       the breakout            = cardTop - that
     so                     ty = cardTop - breakout - s * ink

     and the art has to keep covering the card, which is the floor:
       ty + H*s >= cardBottom   and   ty <= cardTop

     The horizontal is centred on the card rather than on the canvas,
     because at a cover fit the art is exactly the card's width and has
     nothing to spare on either side. */
  /* The corner fall, evaluated the way the browser evaluates it: the
     same 72° line, the same stops as cutout.css, times the same
     vertical ease. Kept here so the guard below is reading the real
     treatment rather than an impression of it. */
  const FALL_A = 72 * Math.PI / 180;
  const FALL_L = W * Math.sin(FALL_A) + H * Math.cos(FALL_A);
  const FALL_D = [[0, .94], [.08, .92], [.15, .85], [.22, .73], [.28, .55],
                  [.318, .37], [.347, .28], [.376, .19], [.406, .105], [.43, 0]];
  const FALL_Y = [[200, .45], [400, .72], [560, .90], [700, .98], [860, 1]];
  const ramp = (stops, v) => {
    if (v <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      if (v <= stops[i][0]) {
        const [a, av] = stops[i - 1], [b, bv] = stops[i];
        return av + (bv - av) * (v - a) / (b - a);
      }
    }
    return stops[stops.length - 1][1];
  };
  const fallAt = (x, y) =>
    ramp(FALL_D, (x * Math.sin(FALL_A) + (H - y) * Math.cos(FALL_A)) / FALL_L) * ramp(FALL_Y, y);

  function frame(s) {
    const c = s.cut;
    const sc = Math.max(COVER, c.s || COVER);
    const ty = CARD.y - (c.out || 0) - sc * (c.ink || 0);
    const tx = CARD.x + (CARD.w - W * sc) / 2;
    /* If a show ever asks for more breakout than its scale can pay for,
       the art would lift off the card floor. Say so rather than shipping
       a hairline of page colour under the picture. */
    if (ty + H * sc < CARD.y + CARD.h - 0.5 || ty > CARD.y + 0.5) {
      console.warn('[limelight] cutout: the frame does not cover the card for',
        s.title, { scale: sc, top: ty, floor: ty + H * sc });
    }
    /* The brightest part of the backlight goes where the figures are,
       through the same transform, so it follows them if the frame is
       ever retuned. */
    const gx = tx + sc * (c.inkX != null ? c.inkX : W / 2);
    /* Nothing is drawn on a cutout, so if a figure ever stood far enough
       into the corner fall, the plate under it would be shaded and the
       figure would not, and the join would draw a silhouette. The fall
       is a straight gradient, so this is answerable rather than a matter
       of opinion: work out its alpha at the figure's nearest corner —
       as far left and as far down as its ink goes — and say so if it is
       ever enough to see. A tenth of a near-black over a dark plate is
       three or four levels across a soft ramp; twice that is not. */
    if (c.cut && c.cutX != null && c.cutY != null) {
      const a = fallAt(tx + sc * c.cutX, Math.min(CARD.y + CARD.h, ty + sc * c.cutY));
      if (a > 0.12) {
        console.warn('[limelight] cutout: the corner fall reaches the cutout for',
          s.title, { alphaOnTheFigure: +a.toFixed(3) });
      }
    }
    return {
      '--tx': tx.toFixed(2) + 'px',
      '--ty': ty.toFixed(2) + 'px',
      '--s': sc.toFixed(5),
      '--gx': gx.toFixed(1) + 'px'
    };
  }

  /* Where the title and the meta line have to travel to land on the
     player frame. Both are one transform about a corner that is easy to
     reason about — the logo about its bottom-left, the meta about its
     top-left — so the travel is exact rather than nearly right. */
  function travel() {
    if (!meta || !lock) return;
    const gap = parseFloat(getComputedStyle(lock).rowGap) || LOCK.gap;
    const metaTop = LOCK.ctaBottom - LOCK.ctaH - gap - meta.offsetHeight;
    const logoBottom = metaTop - gap;
    root.style.setProperty('--logo-tf',
      `translate(${(PLAYER.logoX - LOCK.x).toFixed(2)}px, ${(PLAYER.logoBottom - logoBottom).toFixed(2)}px) scale(${(PLAYER.logoH / LOCK.logoH).toFixed(6)})`);
    root.style.setProperty('--meta-tf',
      `translate(${(PLAYER.metaX - LOCK.x).toFixed(2)}px, ${(PLAYER.metaTop - metaTop).toFixed(2)}px) scale(${PLAYER.metaK})`);
  }

  const vars = s => Object.assign({
    '--glow': s.cut.glow,
    '--glow-op': String(s.cut.glowOp != null ? s.cut.glowOp : 1),
    '--base': s.cut.base || s.card.shade,
    '--base2': s.cut.base2 || s.cut.base || s.card.shade,
    '--accent': s.card.accent
  }, frame(s));

  /* ---------------- The sequence ----------------
     One class and one continuous motion. The staging lives in the CSS
     delays — 0 for the lockup, 300 for the card, 600 for the player's
     own controls — so there is nothing here to keep in step with it;
     this only decides when it starts and when the clip is paused on the
     way out. */
  const MOTION = 1000;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* A frame-time recorder for review. Off unless ?perf=1, and it only
     runs for the length of one motion: it times every frame the browser
     presents while the card is opening or closing and leaves the worst
     of them on Cutout.frames, which is how the no-stutter line in the
     brief gets answered with a number rather than an opinion. */
  const perf = (() => {
    const on = QS.get('perf') === '1';
    let last = 0, until = 0, running = false, out = [];
    function tick(t) {
      if (last) out.push(+(t - last).toFixed(2));
      last = t;
      if (t < until) requestAnimationFrame(tick);
      else {
        running = false;
        const worst = out.slice().sort((a, b) => b - a);
        window.Cutout.frames = { n: out.length, max: worst[0] || 0,
          over32: out.filter(v => v > 32).length, over50: out.filter(v => v > 50).length,
          worst5: worst.slice(0, 5), all: out };
        console.log('[limelight] frames', window.Cutout.frames);
      }
    }
    return { watch() {
      if (!on) return;
      until = performance.now() + MOTION + 120;
      if (running) return;
      running = true; last = 0; out = [];
      requestAnimationFrame(tick);
    } };
  })();

  /* Idle-triggered, and it re-arms. Focus on either button plus IDLE_MS
     of nothing starts it; every input — a key, a pointer move, stepping
     between the buttons — clears that timer and starts it again from
     zero; any input while it is up reverses it; and the timer starts
     again the moment it is back at rest, so pausing replays it. */
  const IDLE_MS = Math.max(400, +QS.get('idle') || 3000);

  let dwellT = 0, outT = 0, playing = false, armed = false;

  function clearTimers() { clearTimeout(dwellT); clearTimeout(outT); dwellT = outT = 0; }

  /* The clip is rolled before the idle fires, not when it is wanted. A
     video that is told to play at the same moment it is told to appear
     spends its first frames decoding, and what the card shows for those
     frames is black — the flash. So focus arriving on the unit starts it
     muted at opacity 0, and a third of a second later, once a frame has
     been decoded and presented, it is paused on that frame. By the time
     the expand asks for it there is a picture to fade up and nothing to
     wait for. */
  let rolled = false, rollT = 0;
  function preroll() {
    if (rolled || !video || !video.src) return;
    rolled = true;
    try { video.currentTime = 0; } catch (e) {}
    const p = video.play();
    if (p && p.catch) p.catch(() => { rolled = false; });
    clearTimeout(rollT);
    rollT = setTimeout(() => { rollT = 0; if (!playing && video) video.pause(); }, 340);
  }

  function arm() { armed = true; preroll(); kick(); }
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

  /* The clip is already decoded and holding a frame, so starting is a
     resume and a class — no seek, no node swapped, no image replaced. */
  function start() {
    if (playing) return;
    playing = true;
    clearTimeout(outT); outT = 0;
    clearTimeout(rollT); rollT = 0;
    perf.watch();
    root.classList.add('play');
    stage.classList.add('playing');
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
    perf.watch();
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
      window.addEventListener('resize', travel);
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

      video = root.querySelector('.cu-video');
      video.muted = true;
      video.playsInline = true;
      /* No loop. The clip plays once and the card puts itself back. */
      video.loop = false;
      video.addEventListener('ended', () => { stop(); TV.focusById('cta-add', 'script'); });
      rolled = false; clearTimeout(rollT); rollT = 0;
      if (s.img.clip) video.src = TV.root + s.img.clip;

      /* Decode the overlay and the cutout off the critical path, so the
         first frame of the expand is not the first time either is
         rasterised. Both are already in the document; this only makes
         sure the bitmap is ready before anything asks to composite it. */
      root.querySelectorAll('.cu-scrim img, .cu-cut').forEach(img => {
        if (img.decode) img.decode().catch(() => {});
      });

      travel();
      /* The logo decides where the meta sits, so the travel is only right
         once it has arrived. */
      const logo = root.querySelector('.cu-logo');
      if (logo && !logo.complete) logo.addEventListener('load', travel, { once: true });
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
