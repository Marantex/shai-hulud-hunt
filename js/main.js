(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  const cam = { x: 0, y: 0, w: 1440, h: 810, t: 0 };
  let dpr = 1, zoom = 1;
  let mode = 'menu';
  let score = 0, best = 0, wave = 1, waveT = 0, lifeScore = 0, time = 0;
  let winT = 0;
  const WAVES = 10;
  const worm = new SW.Worm();
  try { best = Number(localStorage.getItem('sw2-best')) || 0; } catch (e) { best = 0; }

  const STEP = 1 / 120;
  let last = performance.now(), acc = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    zoom = Math.max(innerWidth / 1440, innerHeight / 1000);
    cam.w = innerWidth / zoom;
    cam.h = innerHeight / zoom;
  }

  function camTarget() {
    const tx = clamp(worm.x - cam.w / 2, 0, SW.WORLD.W - cam.w);
    // Prefer the surface at ~42% of the view while the worm stays within 20-78% of it
    const ty = clamp(clamp(-cam.h * 0.42, worm.y - cam.h * 0.78, worm.y - cam.h * 0.2), -900, SW.WORLD.BEDROCK + 80 - cam.h);
    return { x: tx, y: ty };
  }
  function updateCamera(h) {
    const t = camTarget();
    cam.x += (t.x - cam.x) * Math.min(1, h * 6);
    cam.y += (t.y - cam.y) * Math.min(1, h * 3);
    cam.t = time;
  }
  function snapCamera() {
    const t = camTarget();
    cam.x = t.x; cam.y = t.y; cam.t = time;
  }

  let audioInited = false;
  function ensureAudio() {
    if (!audioInited) { audioInited = true; SW.audio.init(); }
  }
  function toggleMute() {
    ensureAudio();
    SW.ui.setMuted(SW.audio.toggleMute());
  }

  function resetWorld() {
    SW.terrain.seed(Math.floor(Math.random() * 1000));
    SW.terrain.reset();
    SW.particles.reset();
    SW.underground.reset();
    SW.prey.reset();
    SW.hazards.reset();
    worm.reset(SW.WORLD.W / 2);
  }

  function startRun() {
    ensureAudio();
    SW.device.enterLandscape();
    resetWorld();
    SW.input.reset();
    score = 0; wave = 1; waveT = 0; lifeScore = 0;
    mode = 'play';
    SW.ui.hidePanels();
    SW.ui.banner('Wave 1');
    snapCamera();
  }

  function gameOver() {
    mode = 'over';
    SW.particles.burst('splash', worm.x, worm.y, 1);
    const newBest = Math.floor(score) > best;
    if (newBest) {
      best = Math.floor(score);
      try { localStorage.setItem('sw2-best', String(best)); } catch (e) { }
    }
    SW.ui.showOver({ score: Math.floor(score), wave: wave, best: best, newBest: newBest });
  }

  function victory() {
    mode = 'won';
    winT = 0;
    const bonus = 1000 * worm.lives;
    score += bonus;
    const newBest = Math.floor(score) > best;
    if (newBest) {
      best = Math.floor(score);
      try { localStorage.setItem('sw2-best', String(best)); } catch (e) { }
    }
    SW.ui.showWin({ score: Math.floor(score), bonus: bonus, best: best, newBest: newBest });
    for (let k = 0; k <= 5; k++) {
      setTimeout(function () { SW.audio.chime(k); }, k * 160);
    }
    SW.ui.banner('Victory!');
  }

  function setPause(b) {
    if (mode !== 'play' && mode !== 'pause') return;
    mode = b ? 'pause' : 'play';
    SW.ui.setPaused(b);
    SW.audio.setPaused(b);
    if (!b) { last = performance.now(); acc = 0; }
  }

  document.getElementById('start').addEventListener('click', startRun);
  document.getElementById('restart').addEventListener('click', startRun);
  document.getElementById('win-restart').addEventListener('click', startRun);
  document.getElementById('mute').addEventListener('click', toggleMute);
  document.getElementById('pause-btn').addEventListener('click', function () { setPause(mode === 'play'); });
  document.getElementById('pause').addEventListener('click', function () { setPause(false); });

  window.addEventListener('keydown', function (e) {
    if ((mode === 'menu' || mode === 'over' || mode === 'won') && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      startRun();
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && mode === 'play') setPause(true);
  });
  window.addEventListener('resize', resize);

  function addScore(p) {
    score += p;
    lifeScore += p;
    if (lifeScore >= 1500) {
      lifeScore -= 1500;
      if (worm.addLife()) {
        SW.ui.toast('+1 life');
        SW.audio.chime(6);
      }
    }
  }

  function hurtWorm(x, y) {
    if (worm.hurt()) {
      lifeScore = 0;
      SW.audio.hurt();
    }
  }

  function playStep(h) {
    const input = SW.input.getState();
    worm.update(h, input);

    SW.underground.update(h, worm, wave);
    SW.prey.update(h, worm, wave);
    SW.hazards.update(h, worm, wave);

    for (const p of SW.underground.collide(worm)) {
      SW.particles.burst('thump', p.x, p.y, 0.6);
      SW.audio.splash(0.3);
    }

    for (const c of SW.underground.collect(worm)) {
      worm.addBoost(c.boost);
      addScore(c.points);
      SW.particles.burst('spice', c.x, c.y, c.big ? 1 : 0.4);
      SW.audio.chime(c.big ? 5 : 1);
      if (c.big) SW.ui.toast('Spice hoard +' + c.points);
    }

    for (const e of SW.prey.tryEat(worm)) {
      if (e.rigged) {
        SW.particles.burst('blast', e.x, e.y, 1);
        SW.particles.burst('spark', e.x, e.y, 1);
        SW.audio.boom();
        hurtWorm(e.x, e.y);
        SW.ui.toast('Rigged!');
        continue;
      }
      worm.feed(e.hunger);
      let k = 1;
      if (worm.state === 'air') {
        worm.airEaten += 1;
        k = worm.airEaten;
      }
      const hgt = Math.max(0, -worm.depth);
      const bonus = hgt > 100 ? Math.round(hgt / 5) : 0;
      const pts = e.points * k + bonus;
      addScore(pts);
      if (e.kind === 'smuggler') SW.particles.burst('blood', e.x, e.y, 1);
      else { SW.particles.burst('blast', e.x, e.y, 1); SW.audio.boom(); }
      SW.audio.eat(e.kind);
      let text = '+' + pts;
      if (k > 1) text += '  Combo ×' + k;
      if (bonus > 0) text += '  Height +' + bonus;
      SW.ui.toast(text);
    }

    for (const ev of SW.hazards.check(worm)) {
      SW.particles.burst('thump', ev.x, ev.y, 1);
      SW.particles.burst('dust', ev.x, ev.y, 1);
      SW.audio.boom();
      if (ev.hit) hurtWorm(ev.x, ev.y);
    }

    let dead = false;
    for (const ev of worm.events) {
      if (ev.type === 'exit') {
        SW.particles.burst('splash', ev.x, ev.y, clamp(ev.power / 940, 0.3, 1));
        SW.audio.splash(clamp(ev.power / 940, 0.2, 1));
      } else if (ev.type === 'land') {
        SW.particles.burst('splash', ev.x, ev.y, clamp(ev.power / 1200, 0.2, 0.8));
        SW.audio.splash(0.4);
      } else if (ev.type === 'hurt') {
        SW.particles.burst('splash', ev.x, ev.y, 0.8);
        SW.particles.burst('spark', ev.x, ev.y, 0.6);
      } else if (ev.type === 'starve') {
        SW.ui.toast('Starving!');
        SW.audio.hurt();
      } else if (ev.type === 'dead') {
        dead = true;
      }
    }
    worm.events.length = 0;
    if (dead) { gameOver(); return; }

    waveT += h;
    if (waveT >= 45) {
      if (wave >= WAVES) { victory(); return; }
      waveT -= 45;
      wave += 1;
      SW.ui.banner(wave === WAVES ? 'Final wave' : 'Wave ' + wave);
      SW.audio.chime(4);
    }
  }

  function menuStep(h) {
    worm.hunger = 100;
    worm.update(h, { dx: Math.cos(time * 0.5), dy: Math.sin(time * 0.9), boost: Math.sin(time * 0.7) > 0.6 });
    worm.events.length = 0;
  }

  function step(h) {
    time += h;
    SW.sky.update(h);
    SW.backdrop.update(h, cam);
    if (SW.input.consume('fps')) SW.ui.toggleFps();
    if (SW.input.consume('mute')) toggleMute();
    if (SW.input.consume('pause')) setPause(mode === 'play');
    if (mode === 'play' && SW.device.blocking()) setPause(true);
    if (mode === 'pause') return;
    if (mode === 'play') playStep(h);
    else if (mode === 'menu') menuStep(h);
    else if (mode === 'won') {
      menuStep(h);
      winT += h;
      if (winT < 8 && Math.floor(winT * 3) !== Math.floor((winT - h) * 3)) {
        SW.particles.burst('spice',
          cam.x + cam.w * (0.15 + Math.random() * 0.7),
          cam.y + cam.h * (0.15 + Math.random() * 0.25), 1);
      }
    }
    SW.terrain.updateTunnels(h);
    SW.particles.update(h, cam, { wind: 60, storm: 0 });
    updateCamera(h);
    SW.audio.update({
      under: worm.state === 'sand' ? clamp(worm.depth / 120, 0, 1) : 0,
      speed: clamp(worm.speed / 1000, 0, 1),
      storm: 0, thumper: 0, playing: mode === 'play'
    });
  }

  function render() {
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
    const L = SW.sky.light;
    SW.sky.draw(ctx, cam, 0);
    SW.backdrop.draw(ctx, cam, L, 0);
    const bump = worm.state === 'sand' && worm.depth < 160
      ? { x: worm.x, amp: 14 * (1 - Math.max(0, worm.depth) / 160) } : null;
    SW.terrain.draw(ctx, cam, L, bump);
    SW.underground.draw(ctx, cam, L);
    SW.prey.draw(ctx, cam, L);
    const alpha = mode === 'play' && worm.invuln > 0 && Math.sin(time * 30) > 0 ? 0.35 : 1;
    SW.drawWorm(ctx, cam, worm, L, { alpha: alpha, rider: false, time: time });
    SW.hazards.draw(ctx, cam, L);
    SW.particles.drawWorld(ctx, cam);
    if (mode !== 'menu') {
      const items = SW.prey.radar().concat(SW.hazards.radar(), SW.underground.radar());
      SW.ui.drawRadar(ctx, cam.w, worm, items, cam);
      SW.ui.drawJoystick(ctx, SW.input.joystick(), zoom);
      SW.ui.hud({
        score: score, wave: wave, hunger: worm.hunger, boost: worm.boost,
        lives: worm.lives, best: Math.max(best, Math.floor(score)),
        waves: WAVES
      });
    }
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode !== 'pause') {
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
    } else if (SW.input.consume('pause')) {
      setPause(false);
    }
    render();
    SW.ui.frame(dt);
    requestAnimationFrame(loop);
  }

  resize();
  SW.ui.init();
  SW.ui.setMuted(SW.audio.isMuted());
  SW.input.init(canvas);
  resetWorld();
  mode = 'menu';
  SW.ui.showMenu(best);
  snapCamera();
  requestAnimationFrame(loop);
})();