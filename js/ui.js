(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const el = {};
  const prev = {
    score: '', wave: '', best: '',
    hunger: -1, boost: -1,
    hungerLow: null, boostLow: null,
    lives: -1
  };
  let toastTimer = 0;
  let bannerTimer = 0;
  let fpsFrames = 0;
  let fpsTime = 0;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function init() {
    const ids = ['hud', 'score', 'wave', 'best', 'lives', 'hunger', 'hunger-fill',
      'boost', 'boost-fill', 'banner', 'toast', 'fps', 'mute',
      'menu', 'over', 'pause', 'final-score', 'final-wave', 'final-best',
      'new-best', 'restart', 'win', 'win-score', 'win-bonus', 'win-best',
      'win-new-best', 'win-restart'];
    for (const id of ids) el[id] = document.getElementById(id);
    el.lifeIcons = el.lives.querySelectorAll('.life');
  }

  function hud(s) {
    const score = String(Math.floor(s.score));
    if (score !== prev.score) { prev.score = score; el.score.textContent = score; }
    const wave = s.waves ? Math.floor(s.wave) + ' / ' + s.waves : String(Math.floor(s.wave));
    if (wave !== prev.wave) { prev.wave = wave; el.wave.textContent = wave; }
    const best = String(Math.floor(s.best));
    if (best !== prev.best) { prev.best = best; el.best.textContent = best; }

    const hunger = Math.round(clamp(s.hunger, 0, 100));
    if (hunger !== prev.hunger) {
      prev.hunger = hunger;
      el['hunger-fill'].style.width = hunger + '%';
    }
    const hungerLow = s.hunger < 25;
    if (hungerLow !== prev.hungerLow) {
      prev.hungerLow = hungerLow;
      el.hunger.classList.toggle('low', hungerLow);
    }

    const boost = Math.round(clamp(s.boost, 0, 100));
    if (boost !== prev.boost) {
      prev.boost = boost;
      el['boost-fill'].style.width = boost + '%';
    }
    const boostLow = s.boost < 10;
    if (boostLow !== prev.boostLow) {
      prev.boostLow = boostLow;
      el.boost.classList.toggle('low', boostLow);
    }

    if (s.lives !== prev.lives) {
      prev.lives = s.lives;
      for (let i = 0; i < el.lifeIcons.length; i++) {
        el.lifeIcons[i].classList.toggle('lost', i >= s.lives);
      }
    }
  }

  function showMenu(best) {
    el.best.textContent = String(Math.floor(best));
    prev.best = String(Math.floor(best));
    el.menu.hidden = false;
    el.over.hidden = true;
    el.win.hidden = true;
    el.pause.hidden = true;
    el.hud.hidden = true;
  }

  function hidePanels() {
    el.menu.hidden = true;
    el.over.hidden = true;
    el.win.hidden = true;
    el.pause.hidden = true;
    el.hud.hidden = false;
  }

  function setPaused(b) {
    el.pause.hidden = !b;
  }

  function showOver(o) {
    el['final-score'].textContent = String(Math.floor(o.score));
    el['final-wave'].textContent = String(Math.floor(o.wave));
    el['final-best'].textContent = String(Math.floor(o.best));
    el['new-best'].hidden = !o.newBest;
    el.over.hidden = false;
    el.pause.hidden = true;
    setTimeout(function () { el.restart.focus(); }, 50);
  }

  function showWin(o) {
    el['win-score'].textContent = String(Math.floor(o.score));
    el['win-bonus'].textContent = '+' + o.bonus;
    el['win-best'].textContent = String(Math.floor(o.best));
    el['win-new-best'].hidden = !o.newBest;
    el.win.hidden = false;
    el.pause.hidden = true;
    el.over.hidden = true;
    setTimeout(function () { el['win-restart'].focus(); }, 50);
  }

  function banner(text) {
    el.banner.textContent = text;
    el.banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      el.banner.classList.remove('show');
    }, 2200);
  }

  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 1100);
  }

  function frame(dt) {
    fpsFrames++;
    fpsTime += dt;
    if (fpsTime >= 0.5) {
      if (!el.fps.hidden) el.fps.textContent = Math.round(fpsFrames / fpsTime) + ' FPS';
      fpsFrames = 0;
      fpsTime = 0;
    }
  }

  function toggleFps() {
    el.fps.hidden = !el.fps.hidden;
  }

  function setMuted(b) {
    el.mute.classList.toggle('muted', b);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawRadar(ctx, w, worm, items, cam) {
    const Wd = SW.WORLD;
    const x0 = 12, x1 = w - 12, y0 = 6, h = 30;
    const mx = function (wx) { return x0 + wx / Wd.W * (x1 - x0); };
    const my = function (wy) { return y0 + clamp((wy + 500) / (Wd.BEDROCK + 500), 0, 1) * h; };

    ctx.save();

    roundRectPath(ctx, x0 - 4, y0 - 3, (x1 + 4) - (x0 - 4), h + 6, 6);
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(243,223,179,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const sy = my(0);
    ctx.strokeStyle = 'rgba(232,190,120,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, sy);
    ctx.lineTo(x1, sy);
    ctx.stroke();
    ctx.fillStyle = 'rgba(150,100,50,0.25)';
    ctx.fillRect(x0, sy, x1 - x0, y0 + h - sy);

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx(cam.x), my(cam.y), mx(cam.x + cam.w) - mx(cam.x), my(cam.y + cam.h) - my(cam.y));

    for (const o of items) {
      ctx.fillStyle = o.kind === 'deposit' ? '#ffb347' : (o.bad ? '#ff4a3a' : '#7ae06a');
      ctx.fillRect(mx(o.x) - 2, my(o.y) - 2, 4, 4);
    }

    ctx.beginPath();
    ctx.arc(mx(worm.x), my(worm.y), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd27a';
    ctx.fill();
    ctx.strokeStyle = '#3a2210';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function drawJoystick(ctx, j, zoom) {
    if (!j.active) return;
    const ox = j.ox / zoom, oy = j.oy / zoom;
    const x = j.x / zoom, y = j.y / zoom;

    ctx.beginPath();
    ctx.arc(ox, oy, 60 / zoom, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,0.45)';
    ctx.lineWidth = 3 / zoom;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, 24 / zoom, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,220,160,0.5)';
    ctx.fill();
  }

  SW.ui = {
    init: init, hud: hud, showMenu: showMenu, hidePanels: hidePanels,
    setPaused: setPaused, showOver: showOver, showWin: showWin,
    banner: banner, toast: toast,
    frame: frame, toggleFps: toggleFps, setMuted: setMuted,
    drawRadar: drawRadar, drawJoystick: drawJoystick
  };
})();