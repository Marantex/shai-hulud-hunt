(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  function tr(s) { return SW.i18n ? SW.i18n.t(s) : s; }

  const el = {};
  const prev = {
    score: '', wave: '', best: '', goal: '',
    hunger: -1, boost: -1,
    hungerLow: null, boostLow: null,
    lives: -1
  };
  let toastTimer = 0;
  let bannerTimer = 0;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function init() {
    const ids = ['hud', 'score', 'wave', 'best', 'goal', 'lives', 'hunger', 'hunger-fill',
      'boost', 'boost-fill', 'banner', 'toast', 'mute',
      'mod-lungs', 'mod-gut', 'mod-spring', 'mod-glutton',
      'menu', 'over', 'pause', 'final-score', 'final-wave', 'final-best',
      'new-best', 'restart', 'win', 'win-score', 'win-bonus', 'win-best',
      'win-new-best', 'win-restart', 'upgrade', 'upgrade-title', 'upgrade-cards',
      'boss-bar', 'boss-fill'];
    for (const id of ids) el[id] = document.getElementById(id);
    el.lifeIcons = el.lives.querySelectorAll('.life');
  }

  function hud(s) {
    const score = String(Math.floor(s.score));
    if (score !== prev.score) { prev.score = score; el.score.textContent = score; }
    const wave = s.waves ? Math.floor(s.wave) + ' / ' + s.waves : String(Math.floor(s.wave));
    if (wave !== prev.wave) { prev.wave = wave; el.wave.textContent = wave; }
    if (s.goal !== undefined) {
      const goal = s.goal === 0 ? tr('Boss') : Math.min(s.kills, s.goal) + ' / ' + s.goal;
      if (goal !== prev.goal) { prev.goal = goal; el.goal.textContent = goal; }
    }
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

    if (s.ups) {
      for (const k of ['lungs', 'gut', 'spring', 'glutton']) {
        const n = s.ups[k] || 0;
        const key = 'mod_' + k;
        if (n !== prev[key]) {
          prev[key] = n;
          const box = el['mod-' + k];
          box.hidden = n === 0;
          box.querySelector('b').textContent = n;
        }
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
    el.upgrade.hidden = true;
    el.hud.hidden = false;
  }

  function setPaused(b) {
    el.pause.hidden = !b;
  }

  function showOver(o) {
    el['final-score'].textContent = String(Math.floor(o.score));
    el['final-wave'].textContent = String(Math.floor(o.wave));
    el['final-best'].textContent = String(Math.floor(o.best));
    document.getElementById('final-combo').textContent = '×' + (o.combo || 1);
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

  function showRecords(r) {
    const scores = document.querySelectorAll('.rec-score');
    for (let i = 0; i < scores.length; i++) scores[i].textContent = String(r.score);
    const combos = document.querySelectorAll('.rec-combo');
    for (let i = 0; i < combos.length; i++) combos[i].textContent = String(r.combo);
    const waves = document.querySelectorAll('.rec-wave');
    for (let i = 0; i < waves.length; i++) waves[i].textContent = String(r.wave);
    const menus = document.querySelectorAll('.menu-records');
    for (let i = 0; i < menus.length; i++) menus[i].hidden = !(r.score > 0);
  }

  function showUpgrades(wave, list, onPick) {
    el['upgrade-title'].textContent = tr('Wave') + ' ' + wave + ' ' + tr('cleared');
    el['upgrade-cards'].innerHTML = '';

    let done = false;

    function pick(i) {
      if (done) return;
      done = true;
      window.removeEventListener('keydown', onKey);
      el.upgrade.hidden = true;
      onPick(list[i].id);
    }

    function onKey(e) {
      const n = {
        Digit1: 0, Digit2: 1, Digit3: 2,
        Numpad1: 0, Numpad2: 1, Numpad3: 2
      }[e.code];
      if (n !== undefined && n < list.length) {
        e.preventDefault();
        pick(n);
      }
    }

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const btn = document.createElement('button');
      btn.className = 'card';
      btn.type = 'button';

      const spanIcon = document.createElement('span');
      spanIcon.className = 'card-icon';
      spanIcon.textContent = item.icon;
      btn.appendChild(spanIcon);

      const spanName = document.createElement('span');
      spanName.className = 'card-name';
      spanName.textContent = tr(item.name);
      btn.appendChild(spanName);

      const spanDesc = document.createElement('span');
      spanDesc.className = 'card-desc';
      spanDesc.textContent = tr(item.desc);
      btn.appendChild(spanDesc);

      const spanKey = document.createElement('span');
      spanKey.className = 'card-key only-desktop';
      spanKey.textContent = tr('Press') + ' ' + (i + 1);
      btn.appendChild(spanKey);

      btn.addEventListener('click', function () { pick(i); });
      el['upgrade-cards'].appendChild(btn);
    }

    window.addEventListener('keydown', onKey);
    el.upgrade.hidden = false;
    el.hud.hidden = false;

    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function bossBar(h) {
    if (!h) {
      el['boss-bar'].hidden = true;
      return;
    }
    el['boss-bar'].hidden = false;
    el['boss-fill'].style.width = Math.round(clamp(h.frac, 0, 1) * 100) + '%';
    el['boss-bar'].classList.toggle('phase2', h.phase === 2);
  }

  function banner(text) {
    el.banner.textContent = tr(text);
    el.banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      el.banner.classList.remove('show');
    }, 2800);
  }

  function toast(text) {
    el.toast.textContent = tr(text);
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2000);
  }

  function setMuted(b) {
    el.mute.classList.toggle('muted', b);
  }

  function hash(n) { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawRadar(ctx, w, worm, items, cam, noise) {
    noise = noise || 0;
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

    const f = Math.floor(cam.t * 6);
    for (let i = 0; i < items.length; i++) {
      const o = items[i];
      if (noise > 0) {
        const h1 = hash(i * 7.1 + f * 3.3);
        const h2 = hash(i * 3.7 + f * 9.1);
        if (h1 < 0.55 * noise) continue;
        ctx.fillStyle = o.color || (o.kind === 'deposit' ? '#ffb347' : (o.bad ? '#ff4a3a' : '#7ae06a'));
        ctx.fillRect(mx(o.x) + (h2 - 0.5) * 60 * noise - 2, my(o.y) - 2, 4, 4);
      } else {
        ctx.fillStyle = o.color || (o.kind === 'deposit' ? '#ffb347' : (o.bad ? '#ff4a3a' : '#7ae06a'));
        ctx.fillRect(mx(o.x) - 2, my(o.y) - 2, 4, 4);
      }
    }
    if (noise > 0) {
      const n = Math.round(24 * noise);
      for (let j = 0; j < n; j++) {
        const a = hash(j * 5.3 + f * 1.7), b = hash(j * 8.9 + f * 2.9);
        ctx.fillStyle = 'rgba(243,223,179,' + (0.35 * noise) + ')';
        ctx.fillRect(x0 + a * (x1 - x0 - 30), y0 + b * h, 10 + 20 * hash(j + f), 1);
      }
    }

    ctx.beginPath();
    ctx.arc(mx(worm.x), my(worm.y), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd27a';
    ctx.fill();
    ctx.strokeStyle = '#3a2210';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (noise > 0.5) {
      ctx.font = '10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,120,80,' + (0.5 + 0.5 * Math.sin(cam.t * 8)) * noise + ')';
      ctx.fillText(tr('STATIC'), (x0 + x1) / 2, y0 + h / 2);
    }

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
    showUpgrades: showUpgrades, showRecords: showRecords,
    banner: banner, toast: toast, bossBar: bossBar,
    setMuted: setMuted,
    drawRadar: drawRadar, drawJoystick: drawJoystick
  };
})();