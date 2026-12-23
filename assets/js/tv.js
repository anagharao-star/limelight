/* ==================================================================
   tv.js — stage scaling, D-pad focus engine and review chrome.

   Routing model (same idea as a real TV client):
     1. Every focusable element has  data-f="unique-id"  and an optional
        data-group="zone" (used for memory and group-level routes).
     2. A move first looks for an EXPLICIT route:
            routes['@group'] then routes['element-id']   (id wins)
        value = id | null (blocked) | function(el) -> id | null
     3. If there is no explicit route, it falls back to nearest-neighbour
        geometry in that direction (what Android TV / Roku do by default).
   Press F in the browser to draw the resolved routes for the focused item.
   ================================================================== */
(() => {
  'use strict';

  /* The canvas. 1920 × 1080 unless a prototype asks for another one —
     C ships a 390 × 844 phone variant of the same unit, and everything
     that measures the canvas reads these rather than a literal. */
  let W = 1920, H = 1080;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const EMBED = new URLSearchParams(location.search).has('embed');
  if (EMBED) document.documentElement.classList.add('embed');
  const ROOT = (document.currentScript && document.currentScript.src || '').replace(/assets\/js\/tv\.js.*$/, '');

  const DIRS = ['up', 'right', 'down', 'left'];
  const GLYPH = { up: '▲', right: '▶', down: '▼', left: '◀' };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', GoBack: 'back' };

  const ICONS = {
    play: '<svg class="ico fill" viewBox="0 0 24 24"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.4-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    info: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/></svg>',
    restart: '<svg class="ico" viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4.5v4.2h4.2"/></svg>',
    bell: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15L6 16.5z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
    bellplus: '<svg class="ico" viewBox="0 0 24 24"><path d="M5.6 16.3V11a6.4 6.4 0 0 1 8.3-6.1"/><path d="M18.4 11.9v4.4l1.6 1.6H4L5.6 16.3"/><path d="M9.8 20.6a2.3 2.3 0 0 0 4.4 0"/><path d="M18.4 2.8v5.6M15.6 5.6h5.6"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>',
    user: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="9.5" r="3.2"/><path d="M5.6 18.4c1.3-2.5 3.5-3.7 6.4-3.7s5.1 1.2 6.4 3.7"/></svg>'
  };

  const TV = window.TV = { current: null, scale: 1, memory: {}, cfg: {}, icon: n => ICONS[n] || '', root: ROOT, embed: EMBED, playerOpen: false };
  let stage, page, routes = {}, toastT, mapT, lastKeyAt = 0;
  const flags = { safe: false, map: false, ref: false, notes: false };
  if (!EMBED) { try { Object.assign(flags, JSON.parse(sessionStorage.getItem('tv.flags') || '{}')); } catch (e) { /* storage blocked */ } }

  /* Art helpers.
     artVars keeps the generated-gradient path alive for the live event in C,
     which has no supplied key art. The rest draw the real images, painted over
     the title's dominant tone so a slow load shows that rather than black. */
  /* ---------------------------------------------------------------
     The CTA row and the status line, shared by all three prototypes.

     The copy, the order and the shape of these are the same in A, B and
     C — that is the point of them living here rather than three times
     over. A show declares what its buttons say in data.js and every
     prototype renders the identical row from it.

     Two buttons. The first is the primary, the second is either a second
     text button or a 60 x 60 icon-only square, which is what `act:
     "info"` means. Both hug their text; nothing is stretched to a width.

     Ids are positional — cta-1 and cta-2 — because the labels change per
     show and the routing cannot. `data-act` is what the prototype's
     onSelect switches on. */
  TV.ctaRow = function (c, cls) {
    return [c.cta.primary, c.cta.secondary].map((d, i) => {
      const only = d.act === 'info';
      return `<div class="${cls}${only ? ' icon' : ''}" role="button" tabindex="0"`
        + ` data-f="cta-${i + 1}" data-group="cta" data-act="${d.act}"`
        + ` data-label="${esc(d.label)}" aria-label="${esc(d.label)}">${TV.icon(d.icon)}`
        + (only ? '' : `<span data-cta="${i}">${esc(d.label)}</span>`) + '</div>';
    }).join('');
  };

  /* The status line, and the progress bar that sits inline to the right
     of it on the one title that is part-way through. */
  TV.statusRow = (c, cls) => `<div class="${cls}"><span class="st-t">${esc(c.status)}</span>`
    + (c.progress ? `<i class="st-bar"><b style="width:${Math.round(c.progress * 100)}%"></b></i>` : '')
    + '</div>';

  /* Re-labels whichever of the two buttons is the Add to My Stuff one,
     wherever it sits in the row, and leaves the other alone. */
  TV.paintAdd = function (root, on) {
    if (!root) return;
    root.querySelectorAll('[data-act="add"]').forEach(b => {
      const sp = b.querySelector('span');
      if (sp) sp.textContent = on ? 'In My Stuff' : 'Add to My Stuff';
      const ico = b.querySelector('.ico');
      const isIconOnly = b.classList.contains('icon') || b.classList.contains('cp-cta-glass')
        || b.classList.contains('app-ll-cta-glass');
      if (ico) ico.outerHTML = TV.icon(on ? 'check' : 'plus');
      else if (isIconOnly) b.insertAdjacentHTML('afterbegin', TV.icon(on ? 'check' : 'plus'));
      else if (b.firstElementChild) b.firstElementChild.outerHTML = TV.icon(on ? 'check' : 'plus');
    });
  };

  /* ---------------- The autoplay source ----------------
     img.clip is the H.264 the prototypes play. img.still is an optional
     poster fallback only when no clip exists yet. hasMedia gates dwell. */
  TV.setMedia = function (video, s) {
    if (!video) return false;
    video.removeAttribute('src');
    video.removeAttribute('poster');
    if (s.img.clip) video.src = TV.root + s.img.clip;
    else if (s.img.still) video.poster = TV.root + s.img.still;
    return TV.hasMedia(video);
  };
  TV.hasMedia = v => !!(v && (v.getAttribute('src') || v.getAttribute('poster')));

  TV.artVars = a => Object.entries(a).map(([k, v]) => `--${k}:${v}`).join(';');
  const esc = s => String(s).replace(/"/g, '&quot;');
  /* single-quoted url() so these can sit inside a double-quoted style attribute */
  TV.heroBg = s => `background:${s.bg} url('${ROOT}${s.img.hero}') ${s.pos || '50% 50%'}/cover no-repeat`;
  TV.tileBg = s => `background:${s.bg} url('${ROOT}${s.img.tile}') 50% 50%/cover no-repeat`;
  TV.titleArt = s => s.img && s.img.logo
    ? `<img class="title-logo" src="${ROOT}${s.img.logo}" alt="${esc(s.title)}">`
    : `<div class="title-art ${s.treat}">${s.title}</div>`;
  /* A rail card's art is either a SHOWS key (real tile art) or a raw CSS value. */
  TV.cardBg = v => (window.SHOWS && SHOWS[v]) ? TV.tileBg(SHOWS[v]) : `background:${v}`;

  /* ---------------------------------------------------------------
     Shell: the parts of the Home screen that sit around the Limelight
     unit (top nav + the rails below), taken from the supplied comp.
  ---------------------------------------------------------------- */
  TV.shell = function (opts = {}) {
    stage = $('.stage'); page = $('.page');
    const sel = opts.selected || 'home';
    const tabs = [['home', 'Home'], ['live', 'Live'], ['hubs', 'Hubs'], ['mystuff', 'My Stuff']];
    stage.appendChild(h(`<header class="nav" id="nav">
      <img class="logo" src="${ROOT}assets/img/foxone-logo.png" alt="FOX ONE">
      <div class="tabs">
        <div class="tab icon" role="button" aria-label="Search" data-f="nav-search" data-group="nav" data-label="Search" data-sub="Opens search">${ICONS.search}</div>
        ${tabs.map(([id, t]) => `<div class="tab${id === sel ? ' selected' : ''}" role="button" data-f="nav-${id}" data-group="nav" data-label="${t}" data-sub="Switches tab">${t}</div>`).join('')}
      </div>
      <div class="tab icon profile" role="button" aria-label="Profile" data-f="nav-profile" data-group="nav" data-label="Profile" data-sub="Opens profile menu">${ICONS.user}</div>
    </header>`));

    page.insertAdjacentHTML('beforeend', (window.SHELVES || []).map((s, i) => `
      <section class="shelf" data-section="shelf-${i}">
        <h2>${s.title}</h2>
        <div class="rail">${s.items.map(([t, bg], j) => `<div class="card" data-f="s${i}-${j}" data-group="shelf-${i}" data-label="${t}" data-sub="Opens details" style="${TV.cardBg(bg)}"><span class="cap">${t}</span></div>`).join('')}</div>
      </section>`).join(''));
  };

  /* ---------------------------------------------------------------
     Init
  ---------------------------------------------------------------- */
  TV.init = function (cfg) {
    TV.cfg = cfg;
    /* A prototype may author on another canvas. Set before anything
       measures it, so fit(), the focus map and the rail clamps all agree. */
    if (cfg.canvas) {
      W = cfg.canvas.w; H = cfg.canvas.h;
      TV.W = W; TV.H = H;
      document.documentElement.style.setProperty('--canvas-w', W + 'px');
      document.documentElement.style.setProperty('--canvas-h', H + 'px');
    }
    stage = $('.stage'); page = $('.page');
    if (cfg.shell !== false && !$('.nav')) TV.shell({ selected: cfg.selectedTab });

    // Default routes for the shell, then prototype routes on top.
    const base = {
      '@nav': { up: null, down: () => cfg.primary },
      '@shelf-0': { up: () => cfg.primary },
      '@player': {
        up: null,
        down: (el) => (el.dataset.f === 'player-back' ? 'player-restart' : null),
        left: (el) => ({ 'player-next': 'player-restart', 'player-cc': 'player-next' }[el.dataset.f] || null),
        right: (el) => ({ 'player-restart': 'player-next', 'player-next': 'player-cc' }[el.dataset.f] || null)
      }
    };
    routes = {};
    [base, cfg.routes || {}].forEach(src => Object.keys(src).forEach(k => { routes[k] = Object.assign(routes[k] || {}, src[k]); }));

    stage.insertAdjacentHTML('beforeend', `<div class="guide-safe"></div><img class="guide-ref" src="${ROOT}assets/img/reference-comp.png" alt=""><svg class="map" viewBox="0 0 ${W} ${H}"></svg><div class="toast" role="status"><b></b><span></span></div>`);
    if (!EMBED) buildBar();

    fit();
    addEventListener('resize', fit);
    if (!EMBED) addEventListener('keydown', onKey);
    stage.addEventListener('click', e => {
      const f = e.target.closest('[data-f]');
      if (!f) return;
      setFocus(f, 'click');
      select(f);
    });
    stage.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      const f = e.target.closest('[data-f]');
      if (!f || f !== TV.current) return;
      e.preventDefault();
      select(f);
    });
    applyFlags();
    setFocus(byId(cfg.start), 'init');
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fit(); drawMap(); });
  };

  const byId = id => id && (id.nodeType ? id : $(`[data-f="${id}"]`));
  TV.focusById = (id, via) => { const el = byId(id); if (el) setFocus(el, via || 'script'); };

  function fit() {
    const vp = $('.viewport');
    const vw = vp.clientWidth, vh = vp.clientHeight;
    const s = Math.min(vw / W, vh / H);
    TV.scale = s;
    stage.style.transform = `translate(${Math.round((vw - W * s) / 2)}px,${Math.round((vh - H * s) / 2)}px) scale(${s})`;
    drawMap();
  }

  /* ---------------------------------------------------------------
     Input
  ---------------------------------------------------------------- */
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = KEYS[e.key];
    if (k) { e.preventDefault(); input(k, e.repeat); return; }
    const flag = { s: 'safe', f: 'map', c: 'ref', n: 'notes' }[e.key.toLowerCase()];
    if (flag) return toggle(flag);
    /* A prototype's own review keys — P flips A's parallax variant, M flips
       C between the TV canvas and the phone. Claimed here so they can never
       collide with the remote keys or the overlay flags above. */
    if (TV.cfg.onKey && TV.cfg.onKey(e) === true) { e.preventDefault(); return; }
    if (pickers().length && /^[1-9]$/.test(e.key)) { e.preventDefault(); TV.pick(+e.key - 1); }
  }

  function input(k, repeat) {
    const now = performance.now();
    if (repeat && now - lastKeyAt < 110) return;   // throttle held keys like a TV remote does
    lastKeyAt = now;
    flash(k);
    if (TV.playerOpen && !['back', 'ok', 'up', 'down', 'left', 'right'].includes(k)) return;
    if (TV.cfg.onInput) TV.cfg.onInput(k);
    if (k === 'ok') return select(TV.current);
    if (k === 'back') return back();
    move(k);
  }

  /* ---------------------------------------------------------------
     Routing
  ---------------------------------------------------------------- */
  function routeFor(el) {
    const g = el.dataset.group ? routes['@' + el.dataset.group] : null;
    return Object.assign({}, g, routes[el.dataset.f]);
  }

  function resolve(cur, dir) {
    const r = routeFor(cur);
    if (dir in r) {
      let t = r[dir];
      if (typeof t === 'function') t = t(cur);
      if (t === null) return { blocked: true, how: 'blocked by route' };
      if (t !== undefined) { const el = byId(t); return el ? { el, how: 'route' } : { blocked: true }; }
    }
    const el = geo(cur, dir);
    return el ? { el, how: 'geometry' } : { blocked: true, how: 'nothing in that direction' };
  }

  function geo(cur, dir) {
    const rect = el => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 }; };
    const a = rect(cur), tol = 14 * TV.scale;
    let best = null, bestScore = Infinity;
    $$('[data-f]').forEach(el => {
      if (el === cur || el.hidden) return;
      const b = rect(el);
      let main, cross, ok;
      if (dir === 'right') { ok = b.l >= a.r - tol && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0; main = b.l - a.r; cross = Math.abs(b.cy - a.cy); }
      if (dir === 'left') { ok = b.r <= a.l + tol && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0; main = a.l - b.r; cross = Math.abs(b.cy - a.cy); }
      if (dir === 'down') { ok = b.t >= a.b - tol; main = b.t - a.b; cross = Math.abs(b.cx - a.cx); }
      if (dir === 'up') { ok = b.b <= a.t + tol; main = a.t - b.b; cross = Math.abs(b.cx - a.cx); }
      if (!ok) return;
      const score = Math.max(0, main) + cross * (dir === 'left' || dir === 'right' ? 2.5 : 1.3);
      if (score < bestScore) { bestScore = score; best = el; }
    });
    return best;
  }

  function move(dir) {
    const res = resolve(TV.current, dir);
    if (res.el && res.el !== TV.current) setFocus(res.el, dir); else bump(dir);
  }

  function bump(dir) {
    const el = TV.current;
    el.classList.remove('bump'); void el.offsetWidth;
    el.dataset.bump = dir; el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 240);
  }

  function setFocus(el, via) {
    if (!el || el === TV.current) return;
    const prev = TV.current;
    if (prev) prev.classList.remove('focused');
    el.classList.add('focused');
    TV.current = el;
    if (el.dataset.group) TV.memory[el.dataset.group] = el.dataset.f;
    scrollInto(el);
    if (TV.cfg.onFocus) TV.cfg.onFocus(el, prev, via);
    refreshOverlays();
  }

  /* Vertical page scroll + horizontal rail scroll that keep the focused item in view. */
  function scrollInto(el) {
    const sec = el.closest('[data-section]');
    if (sec) {
      const want = sec.dataset.section === 'hero' ? 0 : sec.offsetTop - (TV.cfg.rowTop != null ? TV.cfg.rowTop : 164);
      const ty = -Math.max(0, Math.min(want, page.scrollHeight - H));
      page.style.transform = `translateY(${ty}px)`;
      stage.classList.toggle('scrolled', ty < 0);
    }
    const rail = el.closest('.rail');
    if (rail && !rail.hasAttribute('data-fixed')) {
      let tx = +rail.dataset.tx || 0;
      const pad = TV.cfg.railPad != null ? TV.cfg.railPad : 160;
      const left = el.offsetLeft, minL = pad, maxL = W - pad - el.offsetWidth;
      if (left + tx > maxL) tx = maxL - left; else if (left + tx < minL) tx = minL - left;
      tx = Math.min(0, tx);
      rail.dataset.tx = tx; rail.style.transform = `translateX(${tx}px)`;
    }
  }

  function select(el) {
    el.classList.add('pressed'); setTimeout(() => el.classList.remove('pressed'), 130);
    if (el.dataset.f === 'player-back') { TV.closePlayer && TV.closePlayer(); return true; }
    if (el.dataset.f === 'player-restart' && document.querySelector('.pv-video')) {
      const v = document.querySelector('.pv-video'); v.currentTime = 0; v.play(); return true;
    }
    if (TV.cfg.onSelect && TV.cfg.onSelect(el) === true) return;
    TV.toast(el.dataset.label || el.dataset.f, el.dataset.sub || 'Select · not prototyped');
  }

  /* Default Back behaviour: rails -> primary action -> Home tab -> exit prompt. */
  function back() {
    if (TV.playerOpen && TV.closePlayer) { TV.closePlayer(); return; }
    const cur = TV.current, cfg = TV.cfg;
    if (cfg.onBack && cfg.onBack(cur) === true) return;
    const inNav = cur.closest('.nav'), inHero = cur.closest('[data-section="hero"]');
    if (!inNav && !inHero) { TV.focusById(cfg.primary, 'back'); TV.toast('Back', 'Returns to the Limelight primary action'); }
    else if (inHero && cur.dataset.f !== cfg.primary) { TV.focusById(cfg.primary, 'back'); TV.toast('Back', 'Returns to the primary action'); }
    else if (inHero) { TV.focusById('nav-home', 'back'); TV.toast('Back', 'Moves up to the Home tab'); }
    else if (cur.dataset.f !== 'nav-home') { TV.focusById('nav-home', 'back'); }
    else TV.toast('Exit FOX One?', 'Back on Home opens the exit dialog · not prototyped');
  }

  TV.toast = function (title, sub) {
    const t = $('.toast'); if (!t) return;
    $('b', t).textContent = title; $('span', t).textContent = sub || '';
    t.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2400);
  };

  /* ---------------------------------------------------------------
     Review overlays: safe area, comp overlay, focus map
  ---------------------------------------------------------------- */
  function refreshOverlays() { drawMap(); clearTimeout(mapT); mapT = setTimeout(drawMap, 600); }

  function drawMap() {
    const svg = $('.map'); if (!svg) return;
    svg.innerHTML = '';
    if (!flags.map || !TV.current) return;
    const sr = stage.getBoundingClientRect(), s = TV.scale;
    const R = el => { const r = el.getBoundingClientRect(); return { l: (r.left - sr.left) / s, t: (r.top - sr.top) / s, w: r.width / s, h: r.height / s }; };
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const a = R(TV.current), ac = { x: a.l + a.w / 2, y: a.t + a.h / 2 };
    let out = '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5dffc5"/></marker></defs>';
    DIRS.forEach(dir => {
      const res = resolve(TV.current, dir);
      const e = { up: [ac.x, a.t], down: [ac.x, a.t + a.h], left: [a.l, ac.y], right: [a.l + a.w, ac.y] }[dir];
      if (res.el) {
        const b = R(res.el), bc = { x: b.l + b.w / 2, y: b.t + b.h / 2 };
        const t = { up: [bc.x, b.t + b.h], down: [bc.x, b.t], left: [b.l + b.w, bc.y], right: [b.l, bc.y] }[dir];
        const mx = clamp((e[0] + t[0]) / 2, 90, W - 90), my = clamp((e[1] + t[1]) / 2, 34, H - 34);
        out += `<g><line x1="${e[0]}" y1="${e[1]}" x2="${t[0]}" y2="${t[1]}" stroke="#5dffc5" stroke-width="3.5" marker-end="url(#ah)"/><text x="${mx}" y="${my}" text-anchor="middle">${GLYPH[dir]} ${res.el.dataset.f}${res.how === 'route' ? ' ·route' : ''}</text></g>`;
      } else {
        const mx = clamp(e[0], 60, W - 60), my = clamp(e[1] + (dir === 'down' ? 28 : dir === 'up' ? -14 : 0), 30, H - 20);
        out += `<g class="blocked"><text x="${mx}" y="${my}" text-anchor="middle">${GLYPH[dir]} ✕</text></g>`;
      }
    });
    svg.innerHTML = out;
  }

  function toggle(flag) { flags[flag] = !flags[flag]; applyFlags(); }
  function applyFlags() {
    stage.classList.toggle('show-safe', flags.safe);
    stage.classList.toggle('show-ref', flags.ref);
    stage.classList.toggle('show-map', flags.map);
    const n = $('.notes'); if (n) n.classList.toggle('open', flags.notes);
    $$('.review-bar [data-flag]').forEach(b => b.setAttribute('aria-pressed', String(!!flags[b.dataset.flag])));
    if (!EMBED) { try { sessionStorage.setItem('tv.flags', JSON.stringify(flags)); } catch (e) { /* storage blocked */ } }
    drawMap();
  }

  function flash(k) {
    const b = $(`.review-bar [data-k="${k}"]`); if (!b) return;
    b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 120);
  }

  /* ---------------------------------------------------------------
     Review bar (outside the 1920×1080 canvas)
  ---------------------------------------------------------------- */
  /* Optional per-prototype pickers, declared as cfg.pick — one object or an
     array of them. They live in the review bar, outside the canvas, so a
     prototype can offer a way to flip through content or switch a variant
     without putting a control into the design. The first one is the one the
     number keys drive; the rest are clicked, or driven by a prototype key. */
  const pickers = () => [].concat(TV.cfg.pick || []);

  function pickGroup(indices) {
    return indices.map(i => {
      const p = pickers()[i];
      if (!p) return '';
      return `<div class="grp" title="${p.title || ''}">
      <span class="label">${p.label}</span>
      <button data-pick="${i}" data-pick-step="-1" aria-label="Previous ${p.label}">‹</button>
      <span class="name pick-name" data-pick-name="${i}">${p.options[p.value || 0]}</span>
      <button data-pick="${i}" data-pick-step="1" aria-label="Next ${p.label}">›</button>
    </div>`;
    }).join('');
  }

  /* Selects the nth option of picker `i`, from the bar, a number key or script. */
  TV.pick = function (n, i) {
    const p = pickers()[i || 0];
    if (!p) return;
    n = (n + p.options.length) % p.options.length;
    p.value = n;
    $$(`.review-bar [data-pick-name="${i || 0}"]`).forEach(el => { el.textContent = p.options[n]; });
    p.onPick(n);
  };

  function buildBar() {
    const protos = window.PROTOS || [];
    const file = location.pathname.split('/').pop();
    const i = Math.max(0, protos.findIndex(p => p.file === file));
    const cur = protos[i] || { name: document.title }, prev = protos[(i + protos.length - 1) % protos.length], next = protos[(i + 1) % protos.length];
    const all = pickers();
    const toolIndices = all.map((_, j) => j).slice(1);
    const flagBtns = `<button data-flag="safe" aria-pressed="false" title="Title-safe area (5%)">Safe area <kbd>S</kbd></button>
        <button data-flag="map" aria-pressed="false" title="Show where each D-pad key goes from the focused item">Focus map <kbd>F</kbd></button>
        <button data-flag="ref" aria-pressed="false" title="Overlay the original comp at 55%">Compare <kbd>C</kbd></button>
        ${$('#notes') ? '<button data-flag="notes" aria-pressed="false" title="Design notes and routing spec">Notes <kbd>N</kbd></button>' : ''}`;
    const bar = h(`<div class="review-bar">
      <a href="${ROOT}index.html" title="All prototypes">←<span class="label">All prototypes</span></a>
      <div class="grp">
        ${prev ? `<a href="${prev.file}" title="Previous prototype" aria-label="Previous prototype">‹</a>` : ''}
        <span class="name">${cur.name}</span>
        ${next ? `<a href="${next.file}" title="Next prototype" aria-label="Next prototype">›</a>` : ''}
      </div>
      ${all.length ? pickGroup([0]) : ''}
      <div class="spacer"></div>
      <div class="grp dpad" title="On-screen remote. Arrow keys, Enter and Esc also work.">
        <button data-k="left" aria-label="Left">◀</button><button data-k="up" aria-label="Up">▲</button><button data-k="down" aria-label="Down">▼</button><button data-k="right" aria-label="Right">▶</button>
        <button data-k="ok">OK</button><button data-k="back">Back</button>
      </div>
      <div class="spacer"></div>
      <div class="grp tools-wrap">
        <button type="button" class="tools-toggle" aria-expanded="false" title="Extra pickers, safe area, focus map, compare and notes">Tools</button>
        <div class="tools-pop" hidden>
          ${toolIndices.length ? `<div class="tools-pickers">${pickGroup(toolIndices)}</div>` : ''}
          <div class="grp tools-flags">${flagBtns}</div>
        </div>
      </div>
    </div>`);
    document.body.appendChild(bar);
    const pop = $('.tools-pop', bar);
    const toggleTools = $('.tools-toggle', bar);
    const setToolsOpen = open => {
      if (!pop || !toggleTools) return;
      pop.hidden = !open;
      toggleTools.setAttribute('aria-expanded', String(open));
    };
    toggleTools && toggleTools.addEventListener('click', e => {
      e.stopPropagation();
      setToolsOpen(pop.hidden);
    });
    document.addEventListener('click', e => {
      if (pop && !pop.hidden && !e.target.closest('.tools-wrap')) setToolsOpen(false);
    });
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) input(b.dataset.k);
      else if (b.dataset.flag) { toggle(b.dataset.flag); setToolsOpen(false); }
      else if (b.classList.contains('tools-toggle')) return;
      else if (b.dataset.pickStep) {
        const pi = +b.dataset.pick || 0, p = pickers()[pi];
        TV.pick((p.value || 0) + +b.dataset.pickStep, pi);
      }
      b.blur();
    });
    const tpl = $('#notes');
    if (tpl) { const n = h('<aside class="notes" aria-label="Design notes"></aside>'); n.innerHTML = tpl.innerHTML; document.body.appendChild(n); }
  }

  /* Lets non-LR C surfaces build the same review chrome without booting the TV canvas. */
  TV.ensureReviewBar = function (cfg) {
    if (cfg) TV.cfg = cfg;
    if (!EMBED && !$('.review-bar')) buildBar();
  };
})();
