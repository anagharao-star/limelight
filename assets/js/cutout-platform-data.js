/* C-only display tweaks for Web / Mobile (LR reads SHOWS unchanged). */
(() => {
  'use strict';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const NET = 'assets/img/fox-logo.png';
  const W = 1920, H = 1080;
  const CARD = { x: 160, y: 200, w: 1621, h: 724, r: 35 };
  const COVER = CARD.w / W;

  const MOBILE_META = {
    baywatch: { parts: ['2026', 'Drama', 'TV-14'], secondary: 'bell' },
    murder: { parts: ['2022', 'Drama', 'TV-14'], secondary: 'plus' },
    doc: { parts: ['2025', 'Drama', 'TV-14'], secondary: 'plus' },
    bear: { parts: ['2026', 'Adventure', 'TV-PG'], secondary: 'plus' },
    bestmed: { parts: ['2025', 'Comedy drama', 'TV-PG'], secondary: 'plus' },
    sports: { parts: ['FOX Racing', 'TV-G'], secondary: 'bell', racing: true },
    news: { parts: ['News', 'TV-PG'], secondary: 'bell' }
  };

  const PORTRAIT_LOGO_ROOT = 'assets/img/portrait-logos/';
  const PORTRAIT_LOGOS = {
    bear: `${PORTRAIT_LOGO_ROOT}logo-bear-portrait.png`,
    sports: `${PORTRAIT_LOGO_ROOT}logo-sports-portrait.png`,
    news: `${PORTRAIT_LOGO_ROOT}logo-news-portrait.png`
  };

  /** Figma Block 03 plate framing inside 370×555 card. */
  const PORTRAIT_PLATE = {
    bear: {
      pos: '50% 22%',
      src: 'assets/content/bear/hero.jpg',
      plate600: 'assets/content/bear/sky-plate-600.jpg',
      pos600: '50% 42%'
    },
    sports: { pos: '50% 12%' },
    news: {
      pos: '52% 36%',
      plate600: 'assets/content/news/news-plate-600.jpg',
      pos600: '50% 50%'
    }
  };

  function portraitLogoSrc(key) {
    return PORTRAIT_LOGOS[key] || SHOWS[key].img.logo;
  }

  const matteFromShow = s => {
    const b = s.cut && s.cut.base ? s.cut.base.split(',').map(n => +n.trim()) : [18, 18, 22];
    const b2 = s.cut && s.cut.base2 ? s.cut.base2.split(',').map(n => +n.trim()) : [b[0] + 8, b[1] + 10, b[2] + 12];
    const g = s.cut && s.cut.glow ? s.cut.glow.split(',').map(n => +n.trim()) : [255, 200, 100];
    return {
      b, b2, g,
      css: `rgb(${b.join(',')})`,
      css2: `rgb(${b2.join(',')})`,
      glow: `rgba(${g.join(',')}, .55)`,
      bleed: `rgba(${g.join(',')}, .38)`
    };
  };

  /** Web portrait 600/360 + App — Figma card matte and glow (1:1). */
  const PORTRAIT_MATTE = {
    baywatch: { matte: '#0e2537', matte2: '#0e2537', glow: '#ffd166', bleed: 'rgba(255, 209, 102, 0.42)' },
    murder: { matte: '#0e221d', matte2: '#0e221d', glow: '#3cff8a', bleed: 'rgba(60, 255, 138, 0.36)' },
    doc: { matte: '#281828', matte2: '#281828', glow: '#ff6a1f', bleed: 'rgba(255, 106, 31, 0.4)' },
    bear: { matte: '#17251b', matte2: '#17251b', glow: '#8fcb4f', bleed: 'rgba(143, 203, 79, 0.34)' },
    bestmed: { matte: '#13283c', matte2: '#13283c', glow: '#7fd8ff', bleed: 'rgba(127, 216, 255, 0.38)' },
    sports: { matte: '#2f1616', matte2: '#2f1616', glow: '#ffd166', bleed: 'rgba(255, 209, 102, 0.4)' },
    news: { matte: '#121d32', matte2: '#121d32', glow: '#7fd8ff', bleed: 'rgba(127, 216, 255, 0.34)' }
  };

  const glowRgb = hex => {
    const h = hex.replace('#', '');
    return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
  };

  const portraitMatte = key => {
    const P = PORTRAIT_MATTE[key];
    const s = SHOWS[key];
    if (!P) return matteFromShow(s);
    return { css: P.matte, css2: P.matte2, bleed: P.bleed, glow: P.glow, glowRgb: glowRgb(P.glow) };
  };

  const PORTRAIT_CUTOUT_ROOT = 'assets/img/portrait-cutouts/';
  /** Registered coords inside 370×638 (296×510 @360) cutout window — Figma Block 02/03. */
  const PORTRAIT_CUTOUTS = {
    baywatch: { file: 'cutout-baywatch-portrait.png', pct: { left: '0.27%', top: '8.31%', width: '100%', height: '88.09%' } },
    murder: { file: 'cutout-murder-portrait.png', pct: { left: '8.38%', top: '10.03%', width: '83.51%', height: '76.49%' } },
    doc: { file: 'cutout-doc-portrait.png', pct: { left: '4.05%', top: '10.03%', width: '92.43%', height: '84.48%' } },
    bear: {
      file: 'cutout-bear-portrait.png',
      pct: { left: '-8.65%', top: '9.09%', width: '117.30%', height: '86.99%' },
      pct600: { left: '-8.52%', top: '9.13%', width: '117.03%', height: '87.00%' }
    },
    bestmed: { file: 'cutout-bestmed-portrait.png', pct: { left: '-115.41%', top: '0.63%', width: '288.65%', height: '94.20%' } },
    sports: {
      file: 'cutout-sports-portrait.png',
      pct: { left: '0%', top: '8.93%', width: '97.30%', height: '68.34%' },
      pct600: { left: '1.35%', top: '3.45%', width: '97.30%', height: '81.35%' }
    },
    news: {
      file: 'cutout-news-portrait.png',
      file600: 'news-cutout-600.png',
      cutoutDir600: 'assets/content/news/',
      pct: { left: '0.7%', top: '5.1%', width: '98.6%', height: '84.8%' },
      pct600: { left: '0.81%', top: '10.19%', width: '98.38%', height: '84.64%' }
    }
  };

  const PORTRAIT_PLATE_ROOT = 'assets/img/portrait-plates/';
  const PORTRAIT_CUTOUT_RISE = { m: 83, s: 66 };
  /** Breathing room between carousel row above and tallest cutout head (all shows). */
  const PORTRAIT_CAROUSEL_CLEAR = 30;
  /** Below card + glow before Suggested rail heading (blur bleed + rail gap). */
  const PORTRAIT_SLOT_PAD_BOTTOM = 44;
  const PORTRAIT_CARD_ASPECT = 555 / 370;

  function portraitCardHeight(cardW = 370) {
    return Math.round(cardW * PORTRAIT_CARD_ASPECT);
  }

  function portraitCutoutHeadAbovePx(key, bp360 = false) {
    const rise = portraitCutoutRise(bp360);
    const cardW = bp360 ? 296 : 370;
    const cardH = portraitCardHeight(cardW);
    const pct = portraitCutoutPct(key, bp360, !bp360);
    if (!pct || pct.top == null) return rise;
    const topPct = parseFloat(String(pct.top)) / 100;
    const windowH = cardH + rise;
    const imageTopY = -rise + topPct * windowH;
    return Math.min(rise, Math.max(0, -imageTopY));
  }

  function portraitMaxCutoutHeadAbove(bp360 = false) {
    const order = window.CUT_ORDER || Object.keys(PORTRAIT_CUTOUTS);
    let max = 0;
    for (const key of order) max = Math.max(max, portraitCutoutHeadAbovePx(key, bp360));
    return max;
  }

  /** Mobile App portrait slot gutters (scale × Pro 370 card). */
  function appPortraitSlotPads(bp360 = false, scale = 1) {
    const rise = portraitCutoutRise(bp360);
    const head = portraitMaxCutoutHeadAbove(bp360);
    const padTop = Math.round((head + PORTRAIT_CAROUSEL_CLEAR) * scale);
    const padBottom = Math.round(PORTRAIT_SLOT_PAD_BOTTOM * scale);
    return { padTop, padBottom, rise: Math.round(rise * scale) };
  }

  const portraitCtaWidth = (key, bp360) => {
    const w600 = { baywatch: 202, murder: 161, doc: 186, bear: 158, bestmed: 161, sports: 202, news: 202 };
    const w360 = { baywatch: 162, murder: 130, doc: 149, bear: 127, bestmed: 130, sports: 162, news: 162 };
    return bp360 ? (w360[key] || 162) : (w600[key] || 202);
  };

  function progressiveBlurHtml(prefix) {
    return `<div class="${prefix}-progressive-blur" aria-hidden="true">
      <i class="${prefix}-blur-layer ${prefix}-blur-layer--1"></i>
      <i class="${prefix}-blur-layer ${prefix}-blur-layer--2"></i>
      <i class="${prefix}-blur-layer ${prefix}-blur-layer--3"></i>
      <i class="${prefix}-blur-layer ${prefix}-blur-layer--4"></i>
    </div>`;
  }

  function portraitCutoutRise(bp360) {
    return bp360 ? PORTRAIT_CUTOUT_RISE.s : PORTRAIT_CUTOUT_RISE.m;
  }

  function portraitCutoutPct(key, bp360 = false, bp600 = false) {
    const C = PORTRAIT_CUTOUTS[key];
    if (!C) return null;
    if (bp360 && C.pct600) return C.pct600;
    if (bp360 && C.pct360) return C.pct360;
    if (bp600 && C.pct600) return C.pct600;
    return C.pct;
  }

  function portraitCutoutImgHtml(key, opts = {}) {
    const spec = PORTRAIT_CUTOUTS[key];
    const p = portraitCutoutPct(key, !!opts.bp360, !!opts.bp600);
    if (!spec || !p) return '';
    const use600Cut = !!(spec.file600 && (opts.bp600 || opts.bp360));
    const cutFile = use600Cut ? spec.file600 : spec.file;
    const cutRoot = use600Cut && spec.cutoutDir600 ? spec.cutoutDir600 : PORTRAIT_CUTOUT_ROOT;
    const wrapCls = opts.wrapClass || 'cp-portrait-cutout-window';
    const imgCls = opts.imgClass || 'cp-w-portrait-cut';
    return `<div class="${wrapCls}" aria-hidden="true">
      <img class="${imgCls}" src="${TV.root}${cutRoot}${cutFile}" alt=""
        style="left:${p.left};top:${p.top};width:${p.width};height:${p.height}">
    </div>`;
  }

  function portraitHeroBg(key, opts = {}) {
    const bp360 = !!opts.bp360;
    const bp600 = !!opts.bp600;
    if (key === 'sports' && (bp360 || bp600)) {
      return { src: 'assets/img/sports-track-bg.png', pos: '50% 38%', soft: false };
    }
    const plate = PORTRAIT_PLATE[key];
    if ((bp600 || bp360) && plate?.plate600) {
      return { src: plate.plate600, pos: plate.pos600 || 'center center', soft: false };
    }
    return {
      src: plate && plate.src
        ? plate.src
        : `${PORTRAIT_PLATE_ROOT}plate-${key}-portrait.png`,
      pos: plate ? plate.pos : 'center center',
      soft: false
    };
  }

  function frameVars(s) {
    const c = s.cut || {};
    const sc = Math.max(COVER, c.s || COVER);
    const ty = CARD.y - (c.out || 0) - sc * (c.ink || 0);
    const cardL = CARD.x, cardR = CARD.x + CARD.w;
    const slack = W * sc - CARD.w;
    const bias = c.frameBias != null ? c.frameBias : 0.5;
    let tx = slack > 0.5 ? cardL - slack * bias : cardL + (CARD.w - W * sc) / 2;
    if (tx > cardL) tx = cardL;
    if (tx + W * sc < cardR) tx = cardR - W * sc;
    return {
      '--tx': `${tx.toFixed(2)}px`,
      '--ty': `${ty.toFixed(2)}px`,
      '--s': sc.toFixed(5)
    };
  }

  const plateStyle = s => Object.entries(frameVars(s)).map(([k, v]) => `${k}:${v}`).join(';');

  function webPlateVars(s, cardW, cardH, opts = {}) {
    const c = s.cut || {};
    const sc = Math.max(COVER, c.s || COVER);
    const ty = CARD.y - (c.out || 0) - sc * (c.ink || 0);
    const cardL = CARD.x;
    const cardR = CARD.x + CARD.w;
    const slack = W * sc - CARD.w;
    let bias = c.frameBias != null ? c.frameBias : 0.5;
    if (opts.biasDelta) bias = Math.min(1, Math.max(0, bias + opts.biasDelta));
    let tx = slack > 0.5 ? cardL - slack * bias : cardL + (CARD.w - W * sc) / 2;
    if (tx > cardL) tx = cardL;
    if (tx + W * sc < cardR) tx = cardR - W * sc;
    const m = Math.max(cardW / CARD.w, cardH / CARD.h);
    const wpTx = (tx - CARD.x) * m;
    const wpTy = (ty - CARD.y) * m;
    const wpS = sc * m;
    return {
      '--wp-tx': `${wpTx.toFixed(3)}px`,
      '--wp-ty': `${wpTy.toFixed(3)}px`,
      '--wp-s': wpS.toFixed(6),
      '--cut-mask': c.cut ? `url('${TV.root}${c.cut}')` : 'none',
      '--cut-size': `${(W * wpS).toFixed(2)}px ${(H * wpS).toFixed(2)}px`,
      '--cut-pos': `${wpTx.toFixed(2)}px ${wpTy.toFixed(2)}px`
    };
  }

  function showSkinVars(s) {
    const c = s.cut || {};
    const gx = (() => {
      const fv = frameVars(s);
      const tx = parseFloat(fv['--tx']);
      const sc = parseFloat(fv['--s']);
      return tx + sc * (c.inkX != null ? c.inkX : W / 2);
    })();
    return Object.assign({}, frameVars(s), {
      '--glow': c.glow,
      '--glow-op': String(c.glowOp != null ? c.glowOp : 1),
      '--base': c.base || s.card.shade,
      '--base2': c.base2 || c.base || s.card.shade,
      '--accent': s.card.accent,
      '--gx': `${gx.toFixed(1)}px`,
      '--card-fill': s.bg || '#121212'
    });
  }

  const skinStyle = s => Object.entries(showSkinVars(s)).map(([k, v]) => `${k}:${v}`).join(';');

  /** C prototype only — LR/Web wide read SHOWS.card.meta unchanged in data.js. */
  function cMetaParts(key, parts) {
    return parts.map(p => {
      if (key === 'doc' && /^Medical [Dd]rama$/i.test(p)) return 'Drama';
      if (key === 'sports' && p === 'Racing') return 'Sports';
      return p;
    });
  }

  function cCardMeta(key, card) {
    return cMetaParts(key, card.meta);
  }

  const webMetaRow = (key, c) => metaRowHtml(cCardMeta(key, c), false);

  const webCtaRow = (c, added) => {
    const primary = c.cta.primary;
    let label = primary.label;
    let icon = primary.icon;
    if (primary.act === 'add') {
      label = added ? 'In My Stuff' : 'Add to My Stuff';
      icon = added ? 'check' : primary.icon;
    }
    const sec = c.cta.secondary;
    return `<div class="cp-w-ctas">
      <button type="button" class="cp-w-btn" data-act="${primary.act}" data-label="${esc(primary.label)}">${TV.icon(icon)}<span>${esc(label)}</span></button>
      <button type="button" class="cp-w-btn icon" data-act="${sec.act}" aria-label="${esc(sec.label)}">${TV.icon(sec.icon)}</button>
    </div>`;
  };

  const mobileAssets = key => {
    if (key === 'sports') {
      return { mode: 'sports', hero: 'assets/img/sports-track-bg.png', cut: 'assets/img/sports-red-racer.png' };
    }
    const s = SHOWS[key];
    return { mode: 'hero', hero: s.img.poster || s.img.hero, focal: '50% 8%' };
  };

  const statusUpper = s => String(s.card.status).toUpperCase();

  const metaRowHtml = (parts, racing) =>
    `<div class="cp-meta">${racing ? '' : `<img src="${TV.root}${NET}" alt="FOX" class="cp-fox">`}
      ${parts.map(p => `<span>${esc(p)}</span>`).join('<i aria-hidden="true">·</i>')}</div>`;

  const ctaPrimary = (c, added) => {
    const p = c.cta.primary;
    let label = p.label;
    let icon = p.icon;
    if (p.act === 'add') {
      label = added ? 'In My Stuff' : 'Add to My Stuff';
      icon = added ? 'check' : p.icon;
    }
    return `<button type="button" class="cp-cta-primary" data-act="${p.act}" data-label="${esc(p.label)}">${TV.icon(icon)}<span>${esc(label)}</span></button>`;
  };

  const portraitSecondaryBtn = (key, added) => {
    const sec = SHOWS[key].card.cta.secondary;
    if (sec.act === 'info') {
      return `<button type="button" class="cp-cta-glass" data-act="info" aria-label="${esc(sec.label || 'More info')}">${TV.icon(sec.icon)}</button>`;
    }
    const on = added;
    return `<button type="button" class="cp-cta-glass" data-act="add" aria-label="${esc(sec.label || 'Add to My Stuff')}">${TV.icon(on ? 'check' : 'plus')}</button>`;
  };

  function mapWebPortraitToApp(html) {
    return html
      .replace(/cp-w-portrait-plate/g, 'app-ll-portrait-plate')
      .replace(/cp-w-portrait-media/g, 'app-ll-portrait-media')
      .replace(/cp-p-clip/g, 'app-ll-p-clip')
      .replace(/cp-w-portrait-bg--soft/g, 'app-ll-hero app-ll-hero--soft')
      .replace(/cp-w-portrait-bg/g, 'app-ll-hero')
      .replace(/cp-w-portrait-scrim/g, 'app-ll-scrim')
      .replace(/cp-w-portrait-v2-scrim/g, 'app-ll-v2-scrim')
      .replace(/cp-w-progressive-blur/g, 'app-ll-progressive-blur')
      .replace(/cp-w-blur-layer/g, 'app-ll-blur-layer')
      .replace(/cp-portrait-cutout-window/g, 'app-ll-portrait-cutout-window')
      .replace(/cp-w-portrait-cut/g, 'app-ll-cutout')
      .replace(/cp-w-video/g, 'app-ll-rest-video');
  }

  function portraitMediaHtml(key, opts = {}) {
    const hero = portraitHeroBg(key, opts);
    return `<div class="cp-w-portrait-media">
        <div class="cp-p-clip">
          <img class="cp-w-portrait-bg" src="${TV.root}${hero.src}" alt="" style="object-position:${hero.pos}">
          <video class="cp-w-video" muted playsinline loop preload="auto"></video>
        </div>
      </div>`;
  }

  function webWideCardBlock(key) {
    const s = SHOWS[key];
    return `
      <div class="cp-w-card-win">
        <div class="cp-w-media-shell">
          <div class="cp-w-plate">
            <img class="cp-w-art" src="${TV.root}${s.img.hero}" alt="">
            <video class="cp-w-video" muted playsinline loop preload="auto"></video>
          </div>
          <div class="cp-w-autoplay-scrim" aria-hidden="true"></div>
          <div class="cp-w-cornerblur" aria-hidden="true"></div>
          <div class="cp-w-corner" aria-hidden="true"></div>
        </div>
      </div>`;
  }

  function webWideCutoutBlock(key) {
    const s = SHOWS[key];
    const cut = s.cut && s.cut.cut ? s.cut.cut : null;
    if (!cut) return '';
    return `<div class="cp-w-cutout-wrap" aria-hidden="true">
        <div class="cp-w-plate"><img class="cp-w-cut-art" src="${TV.root}${cut}" alt=""></div>
        <div class="cp-w-cutcorner" aria-hidden="true"></div>
      </div>`;
  }

  function webWideUnitHtml(key, { added = false } = {}) {
    const s = SHOWS[key];
    const skin = skinStyle(s);
    const on = added;
    return `
      <div class="cp-w-unit cp-w-wide" data-show="${key}" style="${skin}">
        <div class="cp-w-glow" aria-hidden="true"><i class="cp-w-halo"></i><i class="cp-w-crown"></i></div>
        ${webWideCutoutBlock(key)}
        <div class="cp-w-lr-root">
          ${webWideCardBlock(key)}
        </div>
        <div class="cp-w-lock">
          <img class="cp-w-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}">
          ${webMetaRow(key, s.card)}
          <p class="cp-w-callout">${esc(statusUpper(s))}</p>
          ${s.card.progress ? `<div class="cp-w-progress"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>` : ''}
          ${webCtaRow(s.card, on)}
        </div>
      </div>`;
  }

  function portraitDissolveHtml() {
    const blur = progressiveBlurHtml('cp-w');
    const scrim = '<div class="cp-w-portrait-scrim" aria-hidden="true"></div>';
    const v2Scrim = '<div class="cp-w-portrait-v2-scrim" aria-hidden="true"></div>';
    return `${blur}${scrim}${v2Scrim}`;
  }

  function portraitInteriorHtml(key, opts = {}) {
    return `${portraitMediaHtml(key, opts)}${portraitDissolveHtml()}`;
  }

  const LOGO_ALPHA_THRESH = 8;
  const logoInkBoundsCache = new Map();

  function parseObjectPosition(pos) {
    const parts = String(pos || '50% 50%').trim().split(/\s+/);
    const axis = (tok, isY) => {
      if (!tok) return 0.5;
      if (tok === 'left' || tok === 'top') return 0;
      if (tok === 'center') return 0.5;
      if (tok === 'right' || tok === 'bottom') return 1;
      if (tok.endsWith('%')) return parseFloat(tok) / 100;
      return 0.5;
    };
    if (parts.length === 1) {
      if (parts[0] === 'top' || parts[0] === 'bottom' || parts[0] === 'center') {
        return [0.5, axis(parts[0], true)];
      }
      return [axis(parts[0], false), 0.5];
    }
    return [axis(parts[0], false), axis(parts[1], true)];
  }

  function inkBottomRow(data, natW, natH) {
    const tiers = [
      { alpha: 64, frac: 0.12 },
      { alpha: 48, frac: 0.2 },
      { alpha: LOGO_ALPHA_THRESH, frac: 0.04 }
    ];
    for (const { alpha, frac } of tiers) {
      const minCount = Math.max(12, Math.round(natW * frac));
      for (let y = natH - 1; y >= 0; y--) {
        let count = 0;
        for (let x = 0; x < natW; x++) {
          if (data[(y * natW + x) * 4 + 3] > alpha) count++;
        }
        if (count >= minCount) return y;
      }
    }
    for (let y = natH - 1; y >= 0; y--) {
      for (let x = 0; x < natW; x++) {
        if (data[(y * natW + x) * 4 + 3] > LOGO_ALPHA_THRESH) return y;
      }
    }
    return natH - 1;
  }

  function logoInkBounds(img) {
    const key = img.currentSrc || img.src;
    if (logoInkBoundsCache.has(key)) return logoInkBoundsCache.get(key);
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) return null;
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    try {
      const c = document.createElement('canvas');
      c.width = natW;
      c.height = natH;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, natW, natH).data;
      const maxY = inkBottomRow(data, natW, natH);
      const bounds = { maxY, natW, natH };
      logoInkBoundsCache.set(key, bounds);
      return bounds;
    } catch {
      return null;
    }
  }

  /** Visible logo ink bottom in offsetParent coordinates. */
  function logoInkBottom(logo) {
    const boxW = logo.offsetWidth;
    const boxH = logo.offsetHeight;
    const bounds = logoInkBounds(logo);
    if (!bounds || !boxW || !boxH) return logo.offsetTop + boxH;
    const st = getComputedStyle(logo);
    const fit = st.objectFit || 'fill';
    const { maxY, natW, natH } = bounds;
    const [px, py] = parseObjectPosition(st.objectPosition);
    let scaleX;
    let scaleY;
    let rw;
    let rh;
    if (fit === 'contain' || fit === 'scale-down') {
      const s = Math.min(boxW / natW, boxH / natH);
      scaleX = scaleY = s;
      rw = natW * s;
      rh = natH * s;
    } else if (fit === 'cover') {
      const s = Math.max(boxW / natW, boxH / natH);
      scaleX = scaleY = s;
      rw = natW * s;
      rh = natH * s;
    } else {
      scaleX = boxW / natW;
      scaleY = boxH / natH;
      rw = boxW;
      rh = boxH;
    }
    const ox = (boxW - rw) * px;
    const oy = (boxH - rh) * py;
    return logo.offsetTop + oy + (maxY + 1) * scaleY;
  }

  const NEWS_600_LOGO_TX = 17.3;
  const NEWS_360_LOGO_TX = 13.8;

  function portraitAutoplayInkGap(bpId, rowGap) {
    const gap = rowGap || 10;
    if (bpId === '360') return gap + 4;
    if (bpId === '600' || bpId === 'app') return gap + 6;
    return gap;
  }

  function portraitAutoplayLogoTransform({ logo, actions, bpId, showKey, rowGap }) {
    if (!logo || !actions) return null;
    const logoInkGap = portraitAutoplayInkGap(bpId, rowGap);
    let dy = actions.offsetTop - logoInkGap - logoInkBottom(logo);
    if (bpId === 'app') {
      const parent = logo.offsetParent;
      if (parent && parent === actions.offsetParent) {
        const pr = parent.getBoundingClientRect();
        const actVis = actions.getBoundingClientRect().top - pr.top;
        const logoVis = logo.getBoundingClientRect().top - pr.top;
        const scale = actions.offsetTop > 0 ? actVis / actions.offsetTop : 1;
        const inkInset = logoInkBottom(logo) - logo.offsetTop;
        const ty = new DOMMatrixReadOnly(getComputedStyle(logo).transform).m42 || 0;
        dy = actVis - logoInkGap - logoVis - inkInset * scale + ty;
      }
      if (showKey === 'sports') dy -= 2;
    }
    let tf = `translateY(${dy.toFixed(2)}px)`;
    if (showKey === 'news' && bpId === '600') {
      tf = `translate(${NEWS_600_LOGO_TX}px, ${dy.toFixed(2)}px)`;
    } else if (showKey === 'news' && bpId === '360') {
      tf = `translate(${NEWS_360_LOGO_TX}px, ${dy.toFixed(2)}px)`;
    }
    return tf;
  }

  /** Portrait Limelight plate — cutout torso under frosted blur + scrim (Paramount+ dissolve). */
  function webPortraitPlateHtml(key, opts = {}) {
    const cutout = opts.omitCutout ? '' : portraitCutoutImgHtml(key, {
      app: opts.app,
      bp360: opts.bp360,
      bp600: opts.bp600,
      wrapClass: 'cp-portrait-cutout-window',
      imgClass: 'cp-w-portrait-cut'
    });
    return `<div class="cp-w-portrait-plate">${portraitMediaHtml(key, opts)}${cutout}${portraitDissolveHtml()}</div>`;
  }

  function appPortraitRestHtml(key) {
    return mapWebPortraitToApp(webPortraitPlateHtml(key, { omitCutout: true, bp600: true }));
  }

  function appPortraitCutoutHtml(key) {
    return mapWebPortraitToApp(portraitCutoutImgHtml(key, {
      app: true,
      bp600: true,
      wrapClass: 'cp-portrait-cutout-window',
      imgClass: 'cp-w-portrait-cut'
    }));
  }

  function webPortraitMediaHtml(key) {
    return webPortraitPlateHtml(key);
  }

  function verticalMediaHtml(key, tone, opts = {}) {
    const assets = opts.web
      ? (key === 'sports' ? mobileAssets(key) : { mode: 'hero', hero: SHOWS[key].img.hero, focal: '50% 18%' })
      : mobileAssets(key);
    if (assets.mode === 'sports') {
      return `<div class="cp-m-card-media cp-m-sports-stack">
            <img class="cp-m-hero-img" src="${TV.root}${assets.hero}" alt="">
            <img class="cp-m-cut" src="${TV.root}assets/img/sports-red-racer.png" alt="">
            <div class="cp-m-sports-feather" aria-hidden="true"></div>
            <div class="cp-m-matte" aria-hidden="true"></div>
          </div>`;
    }
    const pos = opts.web ? 'center 18%' : `var(--cp-focal, ${assets.focal})`;
    return `<div class="cp-m-card-media">
            <img class="cp-m-hero-img cp-m-hero-single" src="${TV.root}${assets.hero}" alt="" style="object-position:${pos}">
            <div class="cp-m-matte" aria-hidden="true"></div>
          </div>`;
  }

  function verticalCardBodyHtml(key, on) {
    const s = SHOWS[key];
    const m = MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    const progress = s.card.progress
      ? `<div class="cp-m-progress" aria-hidden="true"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>` : '';
    return `
            <img class="cp-m-title-logo" src="${TV.root}${portraitLogoSrc(key)}" alt="${esc(s.title)}">
            ${metaRowHtml(m.parts, m.racing)}
            <p class="cp-m-callout">${esc(statusUpper(s))}</p>
            ${progress}
            <div class="cp-m-actions">
              ${ctaPrimary(s.card, on)}
              ${portraitSecondaryBtn(key, on)}
            </div>`;
  }

  window.CutoutPlatformData = {
    esc, MOBILE_META, cMetaParts, cCardMeta, matteFromShow, portraitMatte, portraitCtaWidth, mobileAssets, statusUpper, metaRowHtml,
    ctaPrimary, portraitSecondaryBtn, plateStyle, frameVars, webPlateVars, showSkinVars, skinStyle, webMetaRow, webCtaRow,
    webPortraitMediaHtml, webPortraitPlateHtml, portraitInteriorHtml, appPortraitRestHtml, appPortraitCutoutHtml,
    webWideCardBlock, webWideCutoutBlock, webWideUnitHtml, verticalMediaHtml, verticalCardBodyHtml,
    CARD, ORDER: window.CUT_ORDER, PORTRAIT_MATTE, PORTRAIT_CUTOUT_RISE, PORTRAIT_CAROUSEL_CLEAR, PORTRAIT_SLOT_PAD_BOTTOM,
    portraitCutoutRise, portraitCutoutHeadAbovePx, portraitMaxCutoutHeadAbove, appPortraitSlotPads, portraitCardHeight,
    portraitHeroBg, portraitLogoSrc, PORTRAIT_PLATE_ROOT, PORTRAIT_LOGOS,
    logoInkBottom, portraitAutoplayInkGap, portraitAutoplayLogoTransform, NEWS_600_LOGO_TX, NEWS_360_LOGO_TX
  };
})();