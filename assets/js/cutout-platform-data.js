/* C-only display tweaks for Web / Mobile (LR reads SHOWS unchanged). */
(() => {
  'use strict';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const NET = 'assets/img/fox-logo.png';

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

  const mobileAssets = key => {
    if (key === 'sports') {
      return { hero: 'assets/img/sports-track-bg.png', cut: 'assets/img/sports-red-racer.png' };
    }
    const s = SHOWS[key];
    return { hero: s.img.hero, cut: s.cut && s.cut.cut ? s.cut.cut : null, poster: s.img.poster };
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

  window.CutoutPlatformData = {
    esc, MOBILE_META, matteFromShow, mobileAssets, statusUpper, metaRowHtml, ctaPrimary, ctaSecondary,
    ORDER: window.CUT_ORDER
  };
})();