/* C-only display tweaks for Web / Mobile (LR reads SHOWS unchanged). */
(() => {
  'use strict';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const NET = 'assets/img/fox-logo.png';
  const W = 1920, H = 1080;
  const CARD = { x: 160, y: 200, w: 1621, h: 724, r: 35 };
  const COVER = CARD.w / W;

  const MOBILE_META = {
    baywatch: { parts: ['2022', 'Drama', 'TV-14'], secondary: 'bell' },
    murder: { parts: ['2022', 'Drama', 'TV-PG'], secondary: 'plus' },
    doc: { parts: ['2022', 'Medical drama', 'TV-14'], secondary: 'plus' },
    bear: { parts: ['2026', 'Adventure', 'TV-PG'], secondary: 'plus' },
    bestmed: { parts: ['2025', 'Comedy drama', 'TV-PG'], secondary: 'plus' },
    sports: { parts: ['FOX Racing', 'TV-G'], secondary: 'bell', racing: true },
    news: { parts: ['2026', 'News', 'TV-PG'], secondary: 'bell' }
  };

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

  /** Web portrait 600/360 — Figma-tinted bottom scrims. */
  const PORTRAIT_MATTE = {
    baywatch: { matte: '#0f2438', matte2: '#152e48', bleed: 'rgba(255, 180, 100, 0.5)' },
    murder: { matte: '#0a1c16', matte2: '#0f2820', bleed: 'rgba(47, 211, 163, 0.4)' },
    doc: { matte: '#2a1738', matte2: '#341f48', bleed: 'rgba(255, 120, 70, 0.44)' },
    bear: { matte: '#121c14', matte2: '#1a2a1c', bleed: 'rgba(143, 203, 79, 0.38)' },
    bestmed: { matte: '#0a1624', matte2: '#0e1e32', bleed: 'rgba(80, 190, 255, 0.4)' },
    sports: { matte: '#1c140c', matte2: '#2a1e14', bleed: 'rgba(255, 185, 90, 0.42)' },
    news: { matte: '#08121e', matte2: '#0c1a2c', bleed: 'rgba(70, 155, 255, 0.36)' }
  };

  const portraitMatte = key => {
    const P = PORTRAIT_MATTE[key];
    const s = SHOWS[key];
    if (!P) return matteFromShow(s);
    return { css: P.matte, css2: P.matte2, bleed: P.bleed };
  };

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

  function webPlateVars(s, cardW, cardH) {
    const c = s.cut || {};
    const sc = Math.max(COVER, c.s || COVER);
    const ty = CARD.y - (c.out || 0) - sc * (c.ink || 0);
    const cardL = CARD.x;
    const cardR = CARD.x + CARD.w;
    const slack = W * sc - CARD.w;
    const bias = c.frameBias != null ? c.frameBias : 0.5;
    let tx = slack > 0.5 ? cardL - slack * bias : cardL + (CARD.w - W * sc) / 2;
    if (tx > cardL) tx = cardL;
    if (tx + W * sc < cardR) tx = cardR - W * sc;
    const m = Math.max(cardW / CARD.w, cardH / CARD.h);
    return {
      '--wp-tx': `${((tx - CARD.x) * m).toFixed(3)}px`,
      '--wp-ty': `${((ty - CARD.y) * m).toFixed(3)}px`,
      '--wp-s': (sc * m).toFixed(6)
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

  const webMetaRow = c => metaRowHtml(c.meta, false);

  const webCtaRow = (c, added) => {
    const primary = c.cta.primary;
    let label = primary.label;
    if (primary.act === 'add') label = added ? 'In My Stuff' : 'Add to My Stuff';
    const sec = c.cta.secondary;
    return `<div class="cp-w-ctas">
      <button type="button" class="cp-w-btn" data-act="${primary.act}">${TV.icon(primary.icon)}<span>${esc(label)}</span></button>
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
    if (p.act === 'add') label = added ? 'IN MY STUFF' : 'ADD TO MY STUFF';
    return `<button type="button" class="cp-cta-primary" data-act="${p.act}">${TV.icon(p.icon)}<span>${esc(label.toUpperCase())}</span></button>`;
  };

  const ctaSecondary = kind => {
    const icon = kind === 'bell' ? 'bell' : 'plus';
    return `<button type="button" class="cp-cta-glass" data-act="secondary" aria-label="${kind === 'bell' ? 'Remind me' : 'Add'}">${TV.icon(icon)}</button>`;
  };

  /** Web 600/360 — bg clip + cutout + scrim over cutout (Figma). */
  function mapWebPortraitToApp(html) {
    return html
      .replace(/cp-w-portrait-media/g, 'app-ll-portrait-media')
      .replace(/cp-p-clip/g, 'app-ll-p-clip')
      .replace(/cp-w-portrait-bg/g, 'app-ll-hero')
      .replace(/cp-w-portrait-scrim/g, 'app-ll-scrim')
      .replace(/cp-p-cutout-wrap--sports/g, 'app-ll-cutout-wrap--sports')
      .replace(/cp-p-cutout-wrap/g, 'app-ll-cutout-wrap')
      .replace(/cp-w-portrait-cut/g, 'app-ll-cutout')
      .replace(/cp-w-video/g, 'app-ll-rest-video');
  }

  const APP_POSTER_SOLO = new Set(['doc', 'news']);

  /** App 370×555 rest — Baywatch/sports: Web plate; doc/news: 2:3 poster breakout; others: poster + body overlay. */
  function appPortraitRestHtml(key) {
    if (key === 'sports') return mapWebPortraitToApp(webPortraitMediaHtml(key));
    if (key === 'baywatch') return mapWebPortraitToApp(webPortraitMediaHtml(key));

    const s = SHOWS[key];
    const scrim = '<div class="app-ll-scrim" aria-hidden="true"></div>';
    const poster = s.img.poster || s.img.hero;

    if (APP_POSTER_SOLO.has(key)) {
      const bgPos = key === 'doc' ? 'center 6%' : 'center 14%';
      return `<div class="app-ll-portrait-media app-ll-portrait-media--poster-solo">
        <div class="app-ll-p-clip">
          <img class="app-ll-hero" src="${TV.root}${poster}" alt="" style="object-position:${bgPos}">
        </div>
        ${scrim}
      </div>`;
    }

    const cutSrc = s.img.overlay || (s.cut && s.cut.cut) || '';
    const bgPos = {
      murder: 'center 22%',
      bear: 'center 20%',
      bestmed: 'center 18%'
    }[key] || 'center 20%';

    return `<div class="app-ll-portrait-media">
      <div class="app-ll-p-clip">
        <img class="app-ll-hero" src="${TV.root}${poster}" alt="" style="object-position:${bgPos}">
      </div>
      ${cutSrc ? `<div class="app-ll-cutout-wrap app-ll-cutout-wrap--overlay"><img class="app-ll-cutout" src="${TV.root}${cutSrc}" alt=""></div>` : ''}
      ${scrim}
    </div>`;
  }

  function webPortraitMediaHtml(key) {
    const scrim = '<div class="cp-w-portrait-scrim" aria-hidden="true"></div>';
    if (key === 'sports') {
      return `<div class="cp-w-portrait-media">
        <div class="cp-p-clip">
          <img class="cp-w-portrait-bg" src="${TV.root}assets/img/sports-track-bg.png" alt="">
          <video class="cp-w-video" muted playsinline loop preload="auto"></video>
        </div>
        <div class="cp-p-cutout-wrap cp-p-cutout-wrap--sports">
          <img class="cp-w-portrait-cut" src="${TV.root}assets/img/sports-red-racer.png" alt="">
        </div>
        ${scrim}
      </div>`;
    }
    const s = SHOWS[key];
    const c = s.cut || {};
    const bg = s.img.hero;
    const cut = c.cut ? c.cut : null;
    const bgPos = key === 'baywatch' ? '22% 20%' : key === 'doc' ? 'center 14%' : 'center 22%';
    return `<div class="cp-w-portrait-media">
      <div class="cp-p-clip">
        <img class="cp-w-portrait-bg" src="${TV.root}${bg}" alt="" style="object-position:${bgPos}">
        <video class="cp-w-video" muted playsinline loop preload="auto"></video>
      </div>
      ${cut ? `<div class="cp-p-cutout-wrap"><img class="cp-w-portrait-cut" src="${TV.root}${cut}" alt=""></div>` : ''}
      ${scrim}
    </div>`;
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
            <img class="cp-m-title-logo" src="${TV.root}${s.img.logo}" alt="${esc(s.title)}">
            ${metaRowHtml(m.parts, m.racing)}
            <p class="cp-m-callout">${esc(statusUpper(s))}</p>
            ${progress}
            <div class="cp-m-actions">
              ${ctaPrimary(s.card, on)}
              ${ctaSecondary(m.secondary)}
            </div>`;
  }

  window.CutoutPlatformData = {
    esc, MOBILE_META, matteFromShow, portraitMatte, mobileAssets, statusUpper, metaRowHtml, ctaPrimary, ctaSecondary,
    plateStyle, frameVars, webPlateVars, showSkinVars, skinStyle, webMetaRow, webCtaRow,
    webPortraitMediaHtml, appPortraitRestHtml, verticalMediaHtml, verticalCardBodyHtml, CARD, ORDER: window.CUT_ORDER
  };
})();