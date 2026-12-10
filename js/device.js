(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  let touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  const box = document.getElementById('rotate');

  let dismissed = false;
  try {
    dismissed = sessionStorage.getItem('sw2-portrait-ok') === '1';
  } catch (e) {
    dismissed = false;
  }

  function portrait() {
    return window.innerHeight > window.innerWidth;
  }

  function blocking() {
    return touch && portrait() && !dismissed;
  }

  function update() {
    if (box) box.hidden = !blocking();
  }

  function setTouch(b) {
    touch = b;
    document.documentElement.classList.toggle('touch', b);
    update();
  }

  setTouch(touch);

  // Detect real input devices that media queries guessed wrong (hybrid setups).
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch' && !touch) setTouch(true);
    else if (e.pointerType === 'mouse' && touch) setTouch(false);
  }, true);

  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);

  const dismissBtn = document.getElementById('rotate-dismiss');
  if (dismissBtn) {
    dismissBtn.addEventListener('click', function () {
      dismissed = true;
      try {
        sessionStorage.setItem('sw2-portrait-ok', '1');
      } catch (e) {
        // Storage may be unavailable; the in-memory flag is enough.
      }
      update();
    });
  }

  document.addEventListener('selectstart', function (e) {
    e.preventDefault();
  });
  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  function lock() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(function () {});
      }
    } catch (e) {
      // iPhone has no orientation lock; ignore.
    }
  }

  function enterLandscape() {
    if (standalone() || fsElement()) return;
    if (!touch) return;
    try {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req && !document.fullscreenElement) {
        const result = req.call(el);
        if (result && typeof result.then === 'function') {
          result.then(lock).catch(function () {});
        } else {
          lock();
        }
      } else {
        lock();
      }
    } catch (e) {
      // Older browsers may throw synchronously; ignore.
    }
  }

  function standalone() {
    return window.navigator.standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches;
  }

  // iPadOS reports a desktop user agent, so detect it via platform + touch points.
  function isIOS() {
    return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function canFullscreen() {
    return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  }

  function toggleFullscreen() {
    try {
      if (fsElement()) {
        const ex = document.exitFullscreen || document.webkitExitFullscreen;
        if (ex) {
          const r = ex.call(document);
          if (r && r.catch) r.catch(function () {});
        }
        return;
      }
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        const result = req.call(el);
        if (result && typeof result.then === 'function') {
          result.then(function () { if (touch) lock(); }).catch(function () {});
        } else if (touch) {
          lock();
        }
      } else if (touch) {
        lock();
      }
    } catch (e) {
      // Older browsers may throw synchronously; ignore.
    }
  }

  function updateFsButton() {
    const b = document.getElementById('fs-btn');
    if (!b) return;
    b.hidden = !canFullscreen() || standalone();
    b.classList.toggle('on', !!fsElement());
  }

  const fsBtn = document.getElementById('fs-btn');
  if (fsBtn) {
    fsBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFullscreen();
    });
  }
  document.addEventListener('fullscreenchange', updateFsButton);
  document.addEventListener('webkitfullscreenchange', updateFsButton);
  updateFsButton();

  const hint = document.getElementById('ios-hint');
  if (hint) {
    hint.hidden = !(isIOS() && !standalone() && !canFullscreen());
  }

  SW.device = {
    get touch() { return touch; },
    portrait: portrait,
    blocking: blocking,
    enterLandscape: enterLandscape,
    standalone: standalone,
    toggleFullscreen: toggleFullscreen
  };
})();