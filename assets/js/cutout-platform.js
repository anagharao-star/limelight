/* C · Cutout — platform switcher + boot Web / Mobile surfaces. */
(() => {
  'use strict';
  const view = window.CUTOUT_VIEW || 'lr';

  function navUrl(v) {
    const u = new URL(location.href);
    if (v === 'lr') u.searchParams.delete('view');
    else u.searchParams.set('view', v);
    u.hash = '';
    return u.pathname + u.search;
  }

  function switcherHtml(active) {
    const mk = (id, label) => {
      const on = active === id;
      return on
        ? `<span class="cp-sw on" aria-current="true">${label}</span>`
        : `<a class="cp-sw" href="${navUrl(id)}">${label}</a>`;
    };
    return `<div class="cp-switcher" role="navigation" aria-label="Platform">${mk('lr', 'LR')}${mk('web', 'Web')}${mk('mobile', 'Mobile')}</div>`;
  }

  function injectSwitcher() {
    const html = switcherHtml(view);
    const bar = document.querySelector('.review-bar');
    if (bar) {
      const grp = document.createElement('div');
      grp.className = 'grp cp-sw-grp';
      grp.innerHTML = html;
      bar.insertBefore(grp, bar.querySelector('.spacer'));
      return;
    }
    const top = document.createElement('div');
    top.className = 'cp-topbar';
    top.innerHTML = `<span class="cp-topbar-title">C · Cutout</span>${html}`;
    document.body.prepend(top);
  }

  function boot() {
    const vp = document.querySelector('.viewport');
    const webRoot = document.getElementById('cp-web-root');
    const mobRoot = document.getElementById('cp-mobile-root');

    if (view === 'lr') {
      if (webRoot) webRoot.hidden = true;
      if (mobRoot) mobRoot.hidden = true;
      if (vp) vp.hidden = false;
    } else {
      if (vp) vp.hidden = true;
      document.body.classList.add('cp-alt-view');
      if (view === 'web' && webRoot) {
        webRoot.hidden = false;
        CutoutWeb.mount(webRoot);
      }
      if (view === 'mobile' && mobRoot) {
        mobRoot.hidden = false;
        CutoutMobile.mount(mobRoot);
      }
    }
    injectSwitcher();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.CutoutPlatform = { switcherHtml, navUrl };
})();