/* C · Cutout — platform view gate. Keeps LR boot identical on default view. */
(() => {
  'use strict';
  const qs = new URLSearchParams(location.search);
  let view = (qs.get('view') || '').toLowerCase();
  if (!view && location.hash) view = location.hash.replace(/^#/, '').toLowerCase();
  if (view === 'livingroom' || view === 'lr' || view === 'tv') view = 'lr';
  else if (view === 'app') view = 'mobile';
  else if (view !== 'web' && view !== 'mobile') view = 'lr';

  window.CUTOUT_VIEW = view;
  document.documentElement.dataset.cutoutView = view;
  document.documentElement.classList.add(view === 'lr' ? 'cv-lr' : view === 'web' ? 'cv-web' : 'cv-mobile');

  if (view !== 'lr') {
    const noop = () => {};
    const stashInit = TV.init;
    TV.init = cfg => {
      window.__cutoutLrCfg = cfg;
      TV.ensureReviewBar(cfg);
    };
    const mount = Cutout.mount;
    const set = Cutout.set;
    Cutout.mount = noop;
    Cutout.set = noop;
    Cutout.autoplay = noop;
    Cutout.kick = noop;
    window.__cutoutLrRestore = () => {
      TV.init = stashInit;
      Cutout.mount = mount;
      Cutout.set = set;
    };
  }
})();