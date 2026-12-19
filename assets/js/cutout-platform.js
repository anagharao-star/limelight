/* C · Cutout — platform switcher + boot Web / Mobile surfaces. */
(() => {
  'use strict';
  const view = window.CUTOUT_VIEW || 'lr';
  const ORDER = window.CUT_ORDER || [];

  function navUrl(v) {
    const u = new URL(location.href);
    if (v === 'lr') u.searchParams.delete('view');
    else u.searchParams.set('view', v === 'mobile' ? 'app' : v);
    u.hash = '';
    return u.pathname + u.search;
  }

  function switcherHtml(active) {
    const sel = (id, label) => `<option value="${id}"${active === id ? ' selected' : ''}>${label}</option>`;
    return `<span class="label">Platform</span>
      <select class="cp-platform-select" aria-label="Platform">
        ${sel('lr', 'LR')}${sel('web', 'Web')}${sel('mobile', 'App')}
      </select>`;
  }

  function bindPlatformSelect(grp) {
    const sel = grp.querySelector('.cp-platform-select');
    if (!sel) return;
    sel.addEventListener('change', () => {
      const next = sel.value;
      if (next === view) return;
      location.assign(navUrl(next));
    });
  }

  function titlePickerHtml(idx) {
    return `<div class="grp cp-title-grp">
      <span class="label">Title</span>
      <button type="button" class="cp-title-step" data-step="-1" aria-label="Previous title">‹</button>
      <select class="cp-title-select" aria-label="Show title">${ORDER.map((k, i) =>
    `<option value="${i}"${i === idx ? ' selected' : ''}>${SHOWS[k].title}</option>`).join('')}</select>
      <button type="button" class="cp-title-step" data-step="1" aria-label="Next title">›</button>
    </div>`;
  }

  function currentShowIdx() {
    if (view === 'web' && window.CutoutWeb) return CutoutWeb.getShowIdx();
    if (view === 'mobile' && window.CutoutMobile) return CutoutMobile.getShowIdx();
    return 0;
  }

  function setShowIdx(n) {
    if (view === 'web' && window.CutoutWeb) CutoutWeb.setShow(n);
    if (view === 'mobile' && window.CutoutMobile) CutoutMobile.setShow(n);
    const sel = document.querySelector('.cp-title-select');
    if (sel && +sel.value !== n) sel.value = String(n);
  }

  window.CP_SYNC_TITLE_SELECT = n => {
    const sel = document.querySelector('.cp-title-select');
    if (sel) sel.value = String(n);
  };

  function injectSwitcher(bar) {
    if (bar.querySelector('.cp-platform-grp')) return;
    const grp = document.createElement('div');
    grp.className = 'grp cp-platform-grp cp-sw-grp';
    grp.innerHTML = switcherHtml(view);
    const spacer = bar.querySelector('.spacer');
    bar.insertBefore(grp, spacer);
    bindPlatformSelect(grp);
  }

  function injectTitlePicker(bar) {
    const grp = document.createElement('div');
    grp.className = 'grp cp-title-grp-wrap';
    grp.innerHTML = titlePickerHtml(currentShowIdx());
    const sw = bar.querySelector('.cp-sw-grp');
    if (sw) bar.insertBefore(grp, sw);
    else {
      const spacer = bar.querySelector('.spacer');
      bar.insertBefore(grp, spacer);
    }
    grp.addEventListener('change', e => {
      if (e.target.matches('.cp-title-select')) setShowIdx(+e.target.value);
    });
    grp.addEventListener('click', e => {
      const b = e.target.closest('.cp-title-step');
      if (!b) return;
      const n = (currentShowIdx() + +b.dataset.step + ORDER.length) % ORDER.length;
      setShowIdx(n);
    });
  }

  function buildAltReviewBar() {
    const bar = document.createElement('div');
    bar.className = 'review-bar cp-alt-bar';
    bar.innerHTML = `
      <a href="${TV.root}index.html" title="All prototypes">←<span class="label">All prototypes</span></a>
      <span class="name">C · Cutout</span>
      <div class="spacer"></div>`;
    document.body.appendChild(bar);
    injectTitlePicker(bar);
    injectSwitcher(bar);
    return bar;
  }

  function boot() {
    const vp = document.querySelector('.viewport');
    const webRoot = document.getElementById('cp-web-root');
    const mobRoot = document.getElementById('cp-mobile-root');

    if (view === 'lr') {
      if (webRoot) webRoot.hidden = true;
      if (mobRoot) mobRoot.hidden = true;
      if (vp) vp.hidden = false;
      const bar = document.querySelector('.review-bar');
      if (bar) injectSwitcher(bar);
    } else {
      if (vp) vp.hidden = true;
      document.body.classList.add('cp-alt-view');
      document.documentElement.classList.add(view === 'web' ? 'cv-web' : 'cv-mobile');
      buildAltReviewBar();
      if (view === 'web' && webRoot) {
        webRoot.hidden = false;
        CutoutWeb.mount(webRoot);
      }
      if (view === 'mobile' && mobRoot) {
        mobRoot.hidden = false;
        CutoutMobile.mount(mobRoot);
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.CutoutPlatform = { switcherHtml, navUrl, setShowIdx };
})();