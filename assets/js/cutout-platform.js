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
    return `<span class="label">View</span>
      <select class="cp-platform-select" aria-label="Prototype view">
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

  function syncPickBar(idx) {
    const p = TV.cfg && TV.cfg.pick;
    if (!p) return;
    p.value = idx;
    document.querySelectorAll('.review-bar [data-pick-name="0"]').forEach(el => {
      el.textContent = p.options[idx];
    });
  }

  function currentShowIdx() {
    if (view === 'web' && window.CutoutWeb) return CutoutWeb.getShowIdx();
    if (view === 'mobile' && window.CutoutMobile) return CutoutMobile.getShowIdx();
    const p = TV.cfg && TV.cfg.pick;
    return p && p.value != null ? p.value : 0;
  }

  function setShowIdx(n) {
    const next = (n + ORDER.length) % ORDER.length;
    if (view === 'web' && window.CutoutWeb) CutoutWeb.setShow(next);
    else if (view === 'mobile' && window.CutoutMobile) CutoutMobile.setShow(next);
    else if (TV.pick) TV.pick(next, 0);
    else syncPickBar(next);
    return next;
  }

  window.CP_SYNC_TITLE_SELECT = n => syncPickBar(n);

  function injectSwitcher(bar) {
    if (bar.querySelector('.cp-platform-grp')) return;
    const grp = document.createElement('div');
    grp.className = 'grp cp-platform-grp cp-sw-grp';
    grp.innerHTML = switcherHtml(view);
    const tools = bar.querySelector('.tools-wrap');
    if (tools) bar.insertBefore(grp, tools);
    else bar.appendChild(grp);
    bindPlatformSelect(grp);
  }

  function patchTitlePicker() {
    const p = TV.cfg && TV.cfg.pick;
    if (!p) return;
    const orig = p.onPick;
    p.onPick = n => {
      if (view === 'lr') { orig(n); return; }
      if (view === 'web' && window.CutoutWeb) CutoutWeb.setShow(n);
      else if (view === 'mobile' && window.CutoutMobile) CutoutMobile.setShow(n);
    };
    syncPickBar(currentShowIdx());
  }

  function hideRemoteIfNeeded(bar) {
    const dpad = bar.querySelector('.grp.dpad');
    if (dpad && view !== 'lr') dpad.hidden = true;
  }

  function boot() {
    const vp = document.querySelector('.viewport');
    const webRoot = document.getElementById('cp-web-root');
    const mobRoot = document.getElementById('cp-mobile-root');
    const bar = document.querySelector('.review-bar');

    if (bar) {
      injectSwitcher(bar);
      patchTitlePicker();
      hideRemoteIfNeeded(bar);
    }

    if (view === 'lr') {
      if (webRoot) webRoot.hidden = true;
      if (mobRoot) mobRoot.hidden = true;
      if (vp) vp.hidden = false;
      document.body.classList.remove('cp-alt-view');
    } else {
      if (vp) vp.hidden = true;
      document.body.classList.add('cp-alt-view');
      document.documentElement.classList.add(view === 'web' ? 'cv-web' : 'cv-mobile');
      if (view === 'web' && webRoot) {
        webRoot.hidden = false;
        CutoutWeb.mount(webRoot);
        syncPickBar(CutoutWeb.getShowIdx());
      }
      if (view === 'mobile' && mobRoot) {
        mobRoot.hidden = false;
        CutoutMobile.mount(mobRoot);
        syncPickBar(CutoutMobile.getShowIdx());
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.CutoutPlatform = { switcherHtml, navUrl, setShowIdx, syncPickBar };
})();