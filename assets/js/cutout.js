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
  const LOCK = { x: CARD.x + 84, ctaBottom: CARD.y + CARD.h - 67, ctaH: 60, gap: 42, logoH: 150 };

  /* Where the wordmark parks while the clip runs — in the card now, not
     on a player frame, because there is no player frame any more. Canvas
     coordinates: left 243, top 735, capped at 98 tall, so its baseline
     lands at 833. The left edge is a pixel off the lockup's own, which is
     what makes the travel read as a drop rather than a drift. */
  /* Parked logo: generous gap above the CTA row (CTA top ≈ 797 at 1080 canvas). */
  const PARK = { logoX: 243, logoTop: 662, logoH: 98 };

  let host = null, show = null, root = null, stage = null;
  let video = null, meta = null, lock = null;

  const apply = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };

  const showKey = s => Object.keys(window.SHOWS || {}).find(k => SHOWS[k] === s) || '';
  const lrMetaParts = (key, c) => (
    window.CutoutPlatformData && CutoutPlatformData.cCardMeta
      ? CutoutPlatformData.cCardMeta(key, c)
      : c.meta
  );
  const metaRow = (key, c) => `<div class="cu-metarow"><img class="cu-net" src="${TV.root}${NET_LOGO}" alt="FOX">${
    lrMetaParts(key, c).map(m => `<b>${esc(m)}</b>`).join('<s>•</s>')}</div>`;

  const aboveRow = () => ((window.SHELVES && SHELVES[1] && SHELVES[1].items) || [])
    .slice(0, 7).map(([, bg]) => `<i style="${TV.cardBg(bg)}"></i>`).join('');

  /* Two windows on one plate. The plate is written out twice because the
     two windows clip differently — the card on all four sides, the cutout
     with its top side open — but both copies are the same element with
     the same rule and the same three properties, so they resolve to the
     same matrix every frame. A show with no cutout simply has no second
     window; nothing else in the unit changes. */
  const body = s => `
    <div class="cu-topclip" aria-hidden="true"><div class="cu-above">${aboveRow()}</div></div>
    <div class="cu-glow" aria-hidden="true">
      <i class="cu-halo"></i><i class="cu-crown"></i><i class="cu-dither"></i>
    </div>
    <div class="cu-win">
      <div class="cu-plate">
        <img class="cu-art" src="${TV.root}${s.img.hero}" alt="">
        <video class="cu-video" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
      </div>
      <div class="cu-corner"></div>
      <div class="cu-vignette" aria-hidden="true"></div>
      <div class="cu-lockshade" aria-hidden="true"></div>
    </div>
    ${s.cut.cut ? `<div class="cu-cutwin" aria-hidden="true">
      <div class="cu-plate">
        <img class="cu-cut" src="${TV.root}${s.cut.cut}" alt="">
      </div>
      <div class="cu-cutcorner"></div>
    </div>` : ''}
    <div class="cu-ui">
      <div class="cu-lock">
        <div class="cu-logobox"><img class="cu-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}"></div>
        <div class="cu-meta">
          ${metaRow(showKey(s), s.card)}
          ${TV.statusRow(s.card, 'cu-tagline')}
        </div>
        <div class="cu-ctas">${TV.ctaRow(s.card, 'cu-btn')}</div>
      </div>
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

     Horizontally, any slack from zooming past a cover fit is spent with
     frameBias (0 = figure right / clear of lockup, 1 = figure left) within
     the horizontal slack. */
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
    const cardL = CARD.x, cardR = CARD.x + CARD.w;
    const slack = W * sc - CARD.w;
    const bias = c.frameBias != null ? c.frameBias : 0.5;
    let tx = slack > 0.5 ? cardL - slack * bias : cardL + (CARD.w - W * sc) / 2;
    if (tx > cardL) tx = cardL;
    if (tx + W * sc < cardR) tx = cardR - W * sc;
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
        console.info('[limelight] cutout: the corner fall reaches the cutout for',
          s.title, { alphaOnTheFigure: +a.toFixed(3) },
          '- matched on the figure by .cu-cutcorner, so there is no seam.');
      }
    }
    /* The same translate and scale again, written as a mask placement,
       so the copy of the corner fall that rides on the cutout is masked
       by the cutout in exactly the place the cutout is drawn. */
    return {
      '--tx': tx.toFixed(2) + 'px',
      '--ty': ty.toFixed(2) + 'px',
      '--s': sc.toFixed(5),
      '--gx': gx.toFixed(1) + 'px',
      '--cut-mask': c.cut ? `url('${TV.root}${c.cut}')` : 'none',
      '--cut-size': (W * sc).toFixed(2) + 'px ' + (H * sc).toFixed(2) + 'px',
      '--cut-pos': tx.toFixed(2) + 'px ' + ty.toFixed(2) + 'px'
    };
  }

  /* Where the wordmark travels to while the clip runs. One transform
     about its bottom-left corner, so the scale cannot move the corner the
     translate is aiming at and the landing is exact rather than nearly
     right. The meta no longer travels at all — it fades where it stands,
     along with the status line and the buttons. */
  function travel() {
    if (!lock) return;
    const ctas = root.querySelector('.cu-ctas');
    const logobox = root.querySelector('.cu-logobox');
    if (!ctas || !logobox) return;
    const gap = parseFloat(getComputedStyle(lock).rowGap) || LOCK.gap;
    const logoBottom = logobox.offsetTop + logobox.offsetHeight;
    const targetBottom = ctas.offsetTop - gap;
    const dy = targetBottom - logoBottom;
    const dx = ctas.offsetLeft - logobox.offsetLeft;
    const logoH = logobox.offsetHeight || LOCK.logoH;
    root.style.setProperty('--logo-tf',
      `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${(PARK.logoH / logoH).toFixed(6)})`);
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
  /* 650 in, 350 out. The sequence happens inside the card now, so there
     is no screen to open and nothing that needs a second to travel. */
  const MOTION = 650, EXIT = 350;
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
  const IDLE_MS = Math.max(400, +QS.get('idle') || 2200);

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
    if (rolled || !TV.hasMedia(video) || !video.getAttribute('src')) return;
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
    if (!armed || playing || !TV.hasMedia(video)) return;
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
    }, still.matches ? 0 : EXIT);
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
    if (swallow) { e.preventDefault(); e.stopPropagation(); TV.focusById('cta-1', 'script'); }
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
      const sk = Object.keys(window.SHOWS || {}).find(k => SHOWS[k] === s);
      if (sk) root.dataset.show = sk;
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
      video.addEventListener('ended', () => { stop(); TV.focusById('cta-1', 'script'); });
      rolled = false; clearTimeout(rollT); rollT = 0;
      TV.setMedia(video, s);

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
