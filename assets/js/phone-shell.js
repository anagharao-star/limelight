/* Reusable pure HTML + CSS iPhone device frame. */
(() => {
  'use strict';

  const SCREENS = {
    pro: { portrait: { width: 402, height: 874 }, landscape: { width: 874, height: 402 } },
    max: { portrait: { width: 440, height: 956 }, landscape: { width: 956, height: 440 } }
  };

  const BEZEL = 11;

  function screenDims(size, orientation) {
    return SCREENS[size][orientation];
  }

  function outerDims(size, orientation) {
    const s = screenDims(size, orientation);
    return { width: s.width + BEZEL * 2, height: s.height + BEZEL * 2 };
  }

  function shellMarkup() {
    return `
      <div class="phone-shell" data-orientation="portrait" data-size="pro">
        <div class="phone-shell__hw" aria-hidden="true">
          <span class="phone-shell__btn phone-shell__btn--action"></span>
          <span class="phone-shell__btn phone-shell__btn--vol-up"></span>
          <span class="phone-shell__btn phone-shell__btn--vol-down"></span>
          <span class="phone-shell__btn phone-shell__btn--power"></span>
        </div>
        <div class="phone-shell__island" aria-hidden="true"></div>
        <div class="phone-shell__viewport"></div>
        <div class="phone-shell__home-indicator" aria-hidden="true"></div>
      </div>`;
  }

  function applyGeometry(api) {
    const { el: shell, fit, stage, viewportEl, size, orientation, hideOverlays } = api;
    const scr = screenDims(size, orientation);
    const outer = outerDims(size, orientation);

    shell.dataset.orientation = orientation;
    shell.dataset.size = size;
    shell.style.width = `${outer.width}px`;
    shell.style.height = `${outer.height}px`;
    viewportEl.style.width = `${scr.width}px`;
    viewportEl.style.height = `${scr.height}px`;

    shell.classList.toggle('is-hide-overlays', !!hideOverlays);
    api._outer = outer;
    api._scheduleScale();
  }

  function createPhoneShell(mountEl, opts = {}) {
    let size = opts.size === 'max' ? 'max' : 'pro';
    let orientation = opts.orientation === 'landscape' ? 'landscape' : 'portrait';
    let hideOverlays = !!opts.hideOverlays;

    const stage = document.createElement('div');
    stage.className = 'device-stage';
    const fit = document.createElement('div');
    fit.className = 'device-stage__fit';
    fit.innerHTML = shellMarkup();

    const shell = fit.querySelector('.phone-shell');
    const viewportEl = fit.querySelector('.phone-shell__viewport');

    stage.appendChild(fit);
    mountEl.appendChild(stage);

    const api = {
      el: shell,
      viewportEl,
      stage,
      fit,
      size,
      orientation,
      hideOverlays,
      _outer: null,
      _ro: null,
      _scale: 1
    };

    api._scheduleScale = () => {
      requestAnimationFrame(() => {
        const outer = api._outer || outerDims(api.size, api.orientation);
        const padW = 24;
        const padH = 16;
        const scale = Math.min(
          (stage.clientWidth - padW) / outer.width,
          (stage.clientHeight - padH) / outer.height,
          1
        );
        api._scale = scale;
        fit.style.width = `${outer.width}px`;
        fit.style.height = `${outer.height * scale}px`;
        fit.style.transform = `scale(${scale})`;
      });
    };

    applyGeometry(api);

    api._ro = new ResizeObserver(() => api._scheduleScale());
    api._ro.observe(stage);

    return {
      el: shell,
      viewportEl,
      setOrientation(next) {
        orientation = next === 'landscape' ? 'landscape' : 'portrait';
        api.orientation = orientation;
        applyGeometry(api);
      },
      setSize(next) {
        size = next === 'max' ? 'max' : 'pro';
        api.size = size;
        applyGeometry(api);
        return size;
      },
      setHideOverlays(v) {
        hideOverlays = !!v;
        api.hideOverlays = hideOverlays;
        shell.classList.toggle('is-hide-overlays', hideOverlays);
      },
      getSize: () => size,
      getOrientation: () => orientation,
      destroy() {
        api._ro.disconnect();
        stage.remove();
      }
    };
  }

  window.createPhoneShell = createPhoneShell;
})();