/* C · Cutout — Mobile FOX One home (inside iPhone frame). */
(() => {
  'use strict';
  const D = window.CutoutPlatformData;
  const ORDER = D.ORDER;
  const HERO = {
    title: 'Star Trek: Strange New Worlds',
    sub: 'Season 3 · New episodes',
    bg: 'linear-gradient(135deg,#0a1628 0%,#1e3a5f 45%,#3d5a80 100%)'
  };

  let root, screen, cardEl, showIdx = 0, added = new Set(), autoplayTimer = null, loadingTimer = null;

  const posterRail = () => ORDER.slice(0, 6).map((k, i) => {
    const s = SHOWS[k];
    return `<div class="cp-poster" style="background:${s.bg} url('${TV.root}${s.img.poster}') center/cover no-repeat" aria-hidden="true"></div>`;
  }).join('');

  const suggestedRail = () => ['Special Forces', 'Next Level Chef', 'The Simpsons', 'Bob\'s Burgers'].map(t =>
    `<div class="cp-poster cp-poster-sm" style="background:linear-gradient(120deg,#2a2a3a,#4a4f7a)" aria-hidden="true"><span>${D.esc(t)}</span></div>`
  ).join('');

  const shell = () => `
    <div class="cp-phone-stage" role="region" aria-label="FOX One Mobile">
      <div class="cp-phone">
        <div class="cp-phone-screen">
          <div class="cp-mobile-scroll" tabindex="0">
            <header class="cp-m-head">
              <img src="${TV.root}assets/img/foxone-logo.png" alt="FOX ONE" class="cp-m-logo">
              <div class="cp-m-icons">${TV.icon('search')} ${TV.icon('user')}</div>
            </header>
            <section class="cp-m-hero" style="background:${HERO.bg}">
              <div class="cp-m-hero-copy">
                <p class="cp-m-eyebrow">Featured</p>
                <h1>${D.esc(HERO.title)}</h1>
                <p class="cp-m-sub">${D.esc(HERO.sub)}</p>
              </div>
            </section>
            <section class="cp-m-shelf">
              <h2>Posters</h2>
              <div class="cp-m-rail">${posterRail()}</div>
            </section>
            <section class="cp-m-limelight" aria-label="Limelight Cutout">
              <h2>Recommended For You</h2>
              <label class="cp-m-picker">Title
                <select class="cp-m-show-select" aria-label="Switch show">${ORDER.map((k, i) =>
    `<option value="${i}">${D.esc(SHOWS[k].title)}</option>`).join('')}</select>
              </label>
              <div class="cp-m-card-wrap">
                <article class="cp-m-card" data-state="rest"></article>
              </div>
            </section>
            <section class="cp-m-shelf">
              <h2>Suggested</h2>
              <div class="cp-m-rail">${suggestedRail()}</div>
            </section>
            <div class="cp-m-scroll-pad" aria-hidden="true"></div>
          </div>
          <nav class="cp-m-tabs" aria-label="App navigation">
            <button type="button" class="on">Home</button>
            <button type="button">Live</button>
            <button type="button">Hubs</button>
            <button type="button">My Stuff</button>
          </nav>
        </div>
        <img class="cp-phone-bezel" src="${TV.root}assets/img/iphone-frame-cutout.png" alt="" aria-hidden="true">
      </div>
    </div>`;

  function cardHtml(key) {
    const s = SHOWS[key];
    const m = D.MOBILE_META[key] || { parts: s.card.meta.slice(1), secondary: 'plus' };
    const tone = D.matteFromShow(s);
    const assets = D.mobileAssets(key);
    const on = added.has(key);
    const progress = s.card.progress
      ? `<div class="cp-m-progress" aria-hidden="true"><i style="width:${Math.round(s.card.progress * 100)}%"></i></div>` : '';

    return `
      <div class="cp-m-card-inner" style="--cp-matte:${tone.css};--cp-matte2:${tone.css2};--cp-glow:${tone.glow};--cp-bleed:${tone.bleed}">
        <div class="cp-m-card-glow" aria-hidden="true"></div>
        <div class="cp-m-card-rest">
          <div class="cp-m-card-media">
            <img class="cp-m-hero-img" src="${TV.root}${assets.hero}" alt="">
            ${assets.cut ? `<img class="cp-m-cut" src="${TV.root}${assets.cut}" alt="">` : ''}
            <div class="cp-m-matte" aria-hidden="true"></div>
          </div>
          <div class="cp-m-card-body">
            <img class="cp-m-title-logo" src="${TV.root}${s.img.logo}" alt="${D.esc(s.title)}">
            ${D.metaRowHtml(m.parts, m.racing)}
            <p class="cp-m-callout">${D.esc(D.statusUpper(s))}</p>
            ${progress}
            <div class="cp-m-actions">
              ${D.ctaPrimary(s.card, on)}
              ${D.ctaSecondary(m.secondary)}
            </div>
          </div>
        </div>
        <div class="cp-m-card-play" hidden>
          <div class="cp-m-vid-wrap">
            <video class="cp-m-video" muted playsinline preload="auto"></video>
            <img class="cp-m-vid-fallback" src="${TV.root}${s.img.hero}" alt="">
            <div class="cp-m-vid-bleed" aria-hidden="true"></div>
          </div>
          <div class="cp-m-play-body">
            <img class="cp-m-title-logo" src="${TV.root}${s.img.logo}" alt="${D.esc(s.title)}">
            ${D.metaRowHtml(m.parts, m.racing)}
            <p class="cp-m-callout">${D.esc(D.statusUpper(s))}</p>
            ${progress}
            <div class="cp-m-actions">
              ${D.ctaPrimary(s.card, on)}
              ${D.ctaSecondary(m.secondary)}
            </div>
          </div>
        </div>
      </div>`;
  }

  function paintCard() {
    const key = ORDER[showIdx];
    cardEl.innerHTML = cardHtml(key);
    cardEl.dataset.show = key;
    cardEl.dataset.state = 'rest';
    cardEl.classList.remove('is-loading', 'is-autoplay');
    bindCard();
  }

  function resetAutoplay() {
    clearTimeout(loadingTimer);
    clearTimeout(autoplayTimer);
    const v = cardEl.querySelector('.cp-m-video');
    if (v) { v.pause(); v.removeAttribute('src'); }
    cardEl.classList.remove('is-loading', 'is-autoplay');
    cardEl.dataset.state = 'rest';
    const play = cardEl.querySelector('.cp-m-card-play');
    const rest = cardEl.querySelector('.cp-m-card-rest');
    if (play) play.hidden = true;
    if (rest) rest.hidden = false;
  }

  function enterAutoplay() {
    const key = ORDER[showIdx];
    const s = SHOWS[key];
    const play = cardEl.querySelector('.cp-m-card-play');
    const rest = cardEl.querySelector('.cp-m-card-rest');
  if (!play || !rest) return;
    rest.hidden = true;
    play.hidden = false;
    cardEl.classList.add('is-autoplay');
    cardEl.dataset.state = 'autoplay';
    const v = play.querySelector('.cp-m-video');
    TV.setMedia(v, s);
    if (TV.hasMedia(v)) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  }

  function bindCard() {
    cardEl.querySelectorAll('.cp-cta-primary').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = ORDER[showIdx];
        const act = btn.dataset.act;
        if (cardEl.dataset.state === 'autoplay') {
          resetAutoplay();
          return;
        }
        if (act === 'add') {
          added.has(key) ? added.delete(key) : added.add(key);
          paintCard();
          return;
        }
        cardEl.classList.add('is-loading');
        loadingTimer = setTimeout(() => {
          cardEl.classList.remove('is-loading');
          enterAutoplay();
        }, 2000);
      });
    });
    cardEl.querySelectorAll('.cp-cta-glass').forEach(btn => {
      btn.addEventListener('click', e => { e.stopPropagation(); TV.toast && TV.toast('Saved', SHOWS[ORDER[showIdx]].title); });
    });
  }

  function mount(host) {
    root = host;
    root.innerHTML = shell();
    screen = root.querySelector('.cp-phone-screen');
    cardEl = root.querySelector('.cp-m-card');
    const sel = root.querySelector('.cp-m-show-select');
    sel.addEventListener('change', () => {
      resetAutoplay();
      showIdx = +sel.value;
      paintCard();
      cardEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    paintCard();
    /* Scroll Limelight into view when opening Mobile view with ?focus=limelight */
    const qs = new URLSearchParams(location.search);
    if (qs.get('focus') === 'limelight') {
      requestAnimationFrame(() => {
        const ll = root.querySelector('.cp-m-limelight');
        const sc = root.querySelector('.cp-mobile-scroll');
        if (ll && sc) sc.scrollTop = ll.offsetTop - 24;
      });
    }
  }

  window.CutoutMobile = { mount, resetAutoplay, scrollToLimelight() {
    const sc = root && root.querySelector('.cp-mobile-scroll');
    const ll = root && root.querySelector('.cp-m-limelight');
    if (sc && ll) sc.scrollTop = ll.offsetTop - 24;
  }};
})();