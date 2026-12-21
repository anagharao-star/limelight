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
    if (view === 'mobile' && window.AppCutout) return AppCutout.getShowIdx();
    const p = TV.cfg && TV.cfg.pick;
    return p && p.value != null ? p.value : 0;
  }

  function setShowIdx(n) {
    const next = (n + ORDER.length) % ORDER.length;
    if (view === 'web' && window.CutoutWeb) CutoutWeb.setShow(next);
    else if (view === 'mobile' && window.AppCutout) AppCutout.setShow(next);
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
      else if (view === 'mobile' && window.AppCutout) AppCutout.setShow(n);
    };
    syncPickBar(currentShowIdx());
  }

  function hideRemoteIfNeeded(bar) {
    const dpad = bar.querySelector('.grp.dpad');
    if (dpad && view !== 'lr') dpad.hidden = true;
  }

  function bpSwitcherHtml(activeId) {
    const bps = window.CutoutWeb && CutoutWeb.BREAKPOINTS ? CutoutWeb.BREAKPOINTS : [
      { id: '1920', label: '1920+' }, { id: '1280', label: '1280' }, { id: '960', label: '960' },
      { id: '600', label: '600' }, { id: '360', label: '360' }
    ];
    const cur = activeId || '1920';
    const btn = bp => `<button type="button" class="cp-bp-btn${bp.id === cur ? ' on' : ''}" data-bp="${bp.id}" title="${bp.label} breakpoint">${bp.label}</button>`;
    return `<span class="label">Breakpoint</span>
      <motion.div class="cp-bp-seg" role="group" aria-label="Web breakpoint">${bps.map(btn).join('')}</motion.div>`;
  }

  function bindBpSwitcher(grp) {
    const sync = id => {
      grp.querySelectorAll('.cp-bp-btn').forEach(b => b.classList.toggle('on', b.dataset.bp === id));
    };
    window.CP_SYNC_BP_SWITCHER = sync;
    grp.addEventListener('click', e => {
      const b = e.target.closest('.cp-bp-btn');
      if (!b || !window.CutoutWeb) return;
      CutoutWeb.setBreakpoint(b.dataset.bp);
      sync(b.dataset.bp);
    });
    sync(CutoutWeb.getBreakpoint());
  }

  function appControlsHtml() {
    return `<div class="grp cp-app-grp" role="group" aria-label="App preview">
      <div class="cp-app-seg" data-app-seg="size">
        <button type="button" data-val="pro" class="on">Pro</button>
        <button type="button" data-val="max">Max</button>
      </div>
      <div class="cp-app-seg" data-app-seg="orientation">
        <button type="button" data-val="portrait" class="on">Portrait</button>
        <button type="button" data-val="landscape">Landscape</button>
      </div>
      <div class="cp-app-seg" data-app-seg="ll">
        <button type="button" data-val="rest">Rest</button>
        <button type="button" data-val="v2">Video v2</button>
      </div>
    </div>`;
  }

  function bindAppControls(bar) {
    const grp = bar.querySelector('.cp-app-grp');
    if (!grp || !window.AppCutout) return;
    const syncSeg = (name, val) => {
      const seg = grp.querySelector(`[data-app-seg="${name}"]`);
      if (!seg) return;
      seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.val === val));
    };
    window.CP_SYNC_APP_STATE = mode => {
      if (mode === 'v2') syncSeg('ll', 'v2');
      else if (mode === 'rest') syncSeg('ll', 'rest');
    };
    grp.addEventListener('click', e => {
      const btn = e.target.closest('button[data-val]');
      if (!btn) return;
      const seg = btn.closest('[data-app-seg]');
      const kind = seg && seg.dataset.appSeg;
      const val = btn.dataset.val;
      if (kind === 'size') {
        AppCutout.setDevice({ size: val });
        syncSeg('size', val);
      } else if (kind === 'orientation') {
        AppCutout.setDevice({ orientation: val });
        syncSeg('orientation', val);
      } else if (kind === 'll') {
        syncSeg('ll', val);
        AppCutout.setLimelightState(val);
      }
    });
  }

  function injectAppControls(bar) {
    if (view !== 'mobile' || bar.querySelector('.cp-app-grp')) return;
    const node = document.createElement('div');
    node.innerHTML = appControlsHtml().trim();
    const grp = node.firstElementChild;
    const bp = bar.querySelector('.cp-bp-grp');
    const sw = bar.querySelector('.cp-sw-grp');
    const anchor = bp || sw;
    if (anchor) bar.insertBefore(grp, anchor);
    else bar.appendChild(grp);
    bindAppControls(bar);
  }

  function injectBpSwitcher(bar) {
    if (view !== 'web' || bar.querySelector('.cp-bp-grp')) return;
    const grp = document.createElement('div');
    grp.className = 'grp cp-bp-grp';
    grp.innerHTML = bpSwitcherHtml('1920').replace(/<\/?motion\.div>/g, t => t.replace('motion.', ''));
    const sw = bar.querySelector('.cp-sw-grp');
    if (sw) bar.insertBefore(grp, sw);
    else bar.appendChild(grp);
    if (window.CutoutWeb) bindBpSwitcher(grp);
    else requestAnimationFrame(() => bindBpSwitcher(grp));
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
        if (bar) injectBpSwitcher(bar);
      }
      if (view === 'mobile' && mobRoot) {
        mobRoot.hidden = false;
        AppCutout.mount(mobRoot);
        syncPickBar(AppCutout.getShowIdx());
        if (bar) injectAppControls(bar);
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.CutoutPlatform = { switcherHtml, navUrl, setShowIdx, syncPickBar };
})();