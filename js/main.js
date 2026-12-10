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
  let storm = 0, stormOn = false;
  const WAVES = 10;
  const WORLD_W = 7200;
  const BOSS_W = 3600;
  const START_WAVE = 1;
  let kills = 0;
  function waveGoal(w) { return 3 + 2 * w; }
  const UPGRADES = [
    { id: 'lungs', icon: '💨', name: 'Deep Lungs', desc: 'Boost lasts 35% longer' },
    { id: 'gut', icon: '⏳', name: 'Iron Gut', desc: 'Hunger drains 25% slower' },
    { id: 'spring', icon: '⤴', name: 'Spring Coil', desc: 'Leap 15% higher' },
    { id: 'glutton', icon: '🍖', name: 'Glutton', desc: 'Prey feeds you 30% more' },
    { id: 'regrow', icon: '❤', name: 'Regrowth', desc: 'Regrow a lost segment: +1 life' }
  ];
  let magnet = 0;
  const ups = { lungs: 0, gut: 0, spring: 0, glutton: 0 };
  let trackT = 0;
  let frenzyT = 0, tremorT = 0, shield = false, shock = false;
  const worm = new SW.Worm();
  function loadRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem('sw2-records') || 'null');
      // Accept the older signed format {d, s} so existing records are kept
      const d = raw && (raw.d || raw);
      if (d) return { score: Number(d.score) || 0, combo: Number(d.combo) || 0, wave: Number(d.wave) || 0 };
    } catch (e) { }
    return { score: 0, combo: 0, wave: 0 };
  }
  function storeRecords() {
    const d = { score: records.score, combo: records.combo, wave: records.wave };
    try { localStorage.setItem('sw2-records', JSON.stringify(d)); } catch (e) { }
  }
  let records = loadRecords();
  best = records.score;
  try { localStorage.removeItem('sw2-best'); } catch (e) { }
  let runCombo = 0;
  let airVx = 0;
  function saveRecords(reached) {
    records.score = Math.max(records.score, best);
    records.combo = Math.max(records.combo, runCombo);
    records.wave = Math.max(records.wave, reached);
    storeRecords();
    SW.ui.showRecords(records);
  }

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
    SW.WORLD.W = WORLD_W;
    SW.terrain.seed(Math.floor(Math.random() * 1000));
    SW.terrain.reset();
    SW.particles.reset();
    SW.underground.reset();
    SW.prey.reset();
    SW.hazards.reset();
    SW.enemies.reset();
    SW.boss.reset();
    SW.pickups.reset();
    worm.reset(SW.WORLD.W / 2);
  }

  function startRun() {
    ensureAudio();
    SW.device.enterLandscape();
    resetWorld();
    SW.fx.reset();
    SW.input.reset();
    score = 0; wave = START_WAVE; waveT = 0; lifeScore = 0; magnet = 0; runCombo = 0;
    ups.lungs = 0; ups.gut = 0; ups.spring = 0; ups.glutton = 0;
    kills = 0;
    storm = 0; stormOn = false;
    trackT = 0;
    frenzyT = 0; tremorT = 0; shield = false; shock = false;
    mode = 'play';
    SW.ui.hidePanels();
    if (wave === WAVES) beginBoss();
    else SW.ui.banner('Wave ' + wave);
    snapCamera();
  }

  function gameOver() {
    SW.prey.setTremor(0);
    storm = 0; SW.prey.setStorm(0);
    mode = 'over';
    SW.fx.kick(0.8);
    SW.particles.burst('splash', worm.x, worm.y, 1);
    const newBest = Math.floor(score) > best;
    if (newBest) {
      best = Math.floor(score);
    }
    saveRecords(wave);
    SW.ui.showOver({ score: Math.floor(score), wave: wave, best: best, newBest: newBest, combo: runCombo });
  }

  function victory() {
    SW.prey.setTremor(0);
    storm = 0; SW.prey.setStorm(0);
    mode = 'won';
    winT = 0;
    const bonus = 1000 * worm.lives + (SW.boss.defeated() ? 3000 : 0);
    score += bonus;
    const newBest = Math.floor(score) > best;
    if (newBest) {
      best = Math.floor(score);
    }
    saveRecords(WAVES);
    SW.ui.showWin({ score: Math.floor(score), bonus: bonus, best: best, newBest: newBest });
    for (let k = 0; k <= 5; k++) {
      setTimeout(function () { SW.audio.chime(k); }, k * 160);
    }
    SW.ui.banner('Victory!');
  }

  function pickUpgrades() {
    const pool = UPGRADES.slice();
    if (worm.lives >= 3) {
      const i = pool.findIndex(function (u) { return u.id === 'regrow'; });
      if (i >= 0) pool.splice(i, 1);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    return pool.slice(0, 3);
  }

  function applyUpgrade(id) {
    if (ups[id] !== undefined) ups[id] += 1;
    if (id === 'lungs') worm.mods.boostDrain *= 0.74;
    else if (id === 'gut') worm.mods.hunger *= 0.75;
    else if (id === 'spring') worm.mods.jump *= 1.15;
    else if (id === 'glutton') worm.mods.food *= 1.3;
    else if (id === 'regrow') worm.addLife();
    SW.audio.chime(5);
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

  function stormLevel() {
    if (mode !== 'play' && mode !== 'pause') return 0;
    if (wave !== 5 && wave !== 8 && wave !== 9) return 0;
    return clamp((waveT - 8) / 3, 0, 1) * clamp((34 - waveT) / 3, 0, 1);
  }

  function addScore(p) {
    if (frenzyT > 0) p *= 2;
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

  function trick(name, pts) {
    addScore(pts);
    SW.ui.toast(name + ' +' + pts);
    SW.audio.chime(3);
    SW.particles.burst('spice', worm.x, worm.y, 0.5);
  }

  function hurtWorm(x, y) {
    if (shield && worm.invuln === 0) {
      shield = false;
      worm.invuln = 1.5;
      SW.particles.burst('spark', worm.x, worm.y, 1);
      SW.audio.chime(2);
      SW.ui.toast('Shield absorbed the hit');
      return;
    }
    if (worm.hurt()) {
      lifeScore = 0;
      SW.audio.hurt();
    }
  }

  function beginBoss() {
    SW.WORLD.W = BOSS_W;
    const dx = BOSS_W * 0.72 - worm.x;
    worm.x += dx;
    for (const s of worm.segs) s.x += dx;
    SW.hazards.reset();
    SW.enemies.reset();
    SW.prey.reset();
    SW.underground.reset();
    SW.pickups.reset();
    SW.boss.start(BOSS_W * 0.28);
    snapCamera();
    SW.ui.banner('The Spice Fortress');
    SW.ui.toast('Boost into its engines from below');
  }

  function playStep(h) {
    storm = stormLevel();
    SW.prey.setStorm(storm);
    if (storm > 0.5 && !stormOn) { stormOn = true; SW.ui.banner('Sandstorm!'); SW.ui.toast('Prey is slowed · points ×1.5'); }
    if (storm === 0 && stormOn) { stormOn = false; SW.ui.toast('The storm has passed'); }
    const input = SW.input.getState();
    worm.update(h, input);

    if (worm.state === 'air') {
      if (airVx !== 0 && Math.sign(worm.vx) !== Math.sign(airVx) &&
          (worm.x < SW.WORLD.WALL + 80 || worm.x > SW.WORLD.W - SW.WORLD.WALL - 80)) {
        trick('Wall bounce', 75);
      }
      airVx = worm.vx;
    } else {
      airVx = 0;
    }

    const bossWave = wave === WAVES;
    SW.underground.update(h, worm, wave);
    SW.prey.update(h, worm, wave);
    SW.hazards.update(h, worm, bossWave ? 0 : wave);
    SW.enemies.update(h, worm, bossWave ? 0 : wave);
    SW.boss.update(h, worm);
    SW.pickups.update(h, worm, wave);

    if (frenzyT > 0) {
      frenzyT = Math.max(0, frenzyT - h);
      worm.boost = 100;
      if (frenzyT === 0) SW.ui.toast('Frenzy is over');
    }
    if (tremorT > 0) tremorT = Math.max(0, tremorT - h);
    SW.prey.setTremor(tremorT > 0 ? Math.min(1, tremorT) : 0);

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

    for (const b of SW.pickups.collect(worm)) {
      SW.particles.burst('spice', b.x, b.y, 1);
      SW.fx.kick(0.25);
      if (b.kind === 'bone') {
        if (worm.addLife()) {
          SW.ui.banner('Ancient Bone');
          SW.ui.toast('+1 life');
          SW.audio.chime(6);
        } else {
          addScore(300);
          SW.ui.toast('Ancient Bone +300');
          SW.audio.chime(5);
        }
      } else if (b.kind === 'frenzy') {
        frenzyT = 10;
        SW.ui.banner('Spice Frenzy!');
        SW.ui.toast('Endless boost · points ×2');
        SW.audio.chime(6);
      } else if (b.kind === 'shield') {
        shield = true;
        SW.ui.toast('Sand Shield · blocks one hit');
        SW.audio.chime(4);
      } else if (b.kind === 'tremor') {
        tremorT = 8;
        SW.ui.toast('Tremor! Prey is frozen in fear');
        SW.audio.chime(4);
        SW.fx.kick(0.5);
      } else if (b.kind === 'shock') {
        shock = true;
        SW.ui.toast('Shockwave ready · surface to unleash');
        SW.audio.chime(4);
      }
    }

    for (const e of SW.prey.tryEat(worm)) {
      if (e.rigged) {
        SW.particles.burst('blast', e.x, e.y, 1);
        SW.particles.burst('spark', e.x, e.y, 1);
        SW.audio.boom();
        SW.fx.kick(0.7);
        hurtWorm(e.x, e.y);
        SW.ui.toast('Rigged!');
        continue;
      }
      worm.feed(e.hunger);
      kills += 1;
      let k = 1;
      if (worm.state === 'air') {
        worm.airEaten += 1;
        k = worm.airEaten;
        if (k > runCombo) runCombo = k;
      }
      if (runCombo < 1) runCombo = 1;
      const hgt = Math.max(0, -worm.depth);
      const bonus = hgt > 100 ? Math.round(hgt / 5) : 0;
      const pts = Math.round((e.points * k + bonus) * (storm > 0.3 ? 1.5 : 1));
      addScore(pts);
      if (e.kind === 'smuggler') SW.particles.burst('blood', e.x, e.y, 1);
      else { SW.particles.burst('blast', e.x, e.y, 1); SW.audio.boom(); }
      SW.audio.eat(e.kind);
      SW.fx.kick(e.kind === 'harvester' || e.kind === 'transport' ? 0.45 : 0.2);
      if (k >= 2) SW.fx.slow(0.45, 0.35);
      let text = '+' + pts;
      if (k > 1) text += '  Combo ×' + k;
      if (bonus > 0) text += '  Height +' + bonus;
      if (storm > 0.3) text += '  Storm ×1.5';
      SW.ui.toast(text);
      if (k === 2) trick('Double!', 50);
      else if (k === 3) trick('Triple!', 150);
      else if (k >= 4) trick('Feast!', 300);
    }

    for (const e of SW.enemies.tryEat(worm)) {
      worm.feed(e.hunger);
      kills += 1;
      addScore(e.points);
      if (e.kind === 'tank') {
        SW.particles.burst('blast', e.x, e.y, 1);
        SW.particles.burst('spark', e.x, e.y, 1);
        SW.audio.boom();
        SW.audio.eat('harvester');
        SW.ui.toast('Tank crushed! +' + e.points);
        SW.fx.kick(0.6);
        SW.fx.slow(0.5, 0.3);
      } else {
        SW.particles.burst('spark', e.x, e.y, 0.7);
        SW.audio.eat('buggy');
        SW.ui.toast('Probe +' + e.points);
      }
    }

    for (const ev of SW.hazards.check(worm)) {
      SW.particles.burst('thump', ev.x, ev.y, 1);
      SW.particles.burst('dust', ev.x, ev.y, 1);
      SW.audio.boom();
      SW.fx.kick(ev.hit ? 0.7 : 0.35);
      if (ev.hit) hurtWorm(ev.x, ev.y);
      else if (ev.near && worm.invuln === 0) trick('Close call', 50);
    }

    for (const ev of SW.enemies.check(worm)) {
      if (ev.kind === 'ram') {
        SW.particles.burst('spark', ev.x, ev.y, 0.8);
        SW.audio.boom();
        SW.fx.kick(0.5);
        hurtWorm(ev.x, ev.y);
        SW.ui.toast('Armor! Boost to crush tanks');
        continue;
      }
      SW.particles.burst('blast', ev.x, ev.y, ev.kind === 'strike' ? 1 : 0.6);
      SW.particles.burst('dust', ev.x, ev.y, 1);
      SW.audio.boom();
      SW.fx.kick(ev.hit ? 0.7 : (ev.kind === 'strike' ? 0.45 : 0.3));
      if (ev.hit) hurtWorm(ev.x, ev.y);
      else if (ev.near && worm.invuln === 0) trick('Close call', 50);
    }

    for (const ev of SW.boss.check(worm)) {
      if (ev.kind === 'drill') {
        SW.particles.burst('blast', ev.x, ev.y, 1);
        SW.audio.boom();
        hurtWorm(ev.x, ev.y);
        SW.ui.toast('Drilled!');
      } else {
        SW.particles.burst('spark', ev.x, ev.y, 0.5);
      }
    }
    for (const r of SW.boss.tryHit(worm)) {
      if (r.points) addScore(r.points);
      SW.ui.toast(r.points ? r.text + ' +' + r.points : r.text);
    }
    if (SW.boss.defeated()) { victory(); return; }

    let dead = false;
    for (const ev of worm.events) {
      if (ev.type === 'exit') {
        airVx = worm.vx;
        SW.particles.burst('splash', ev.x, ev.y, clamp(ev.power / 940, 0.3, 1));
        if (shock) {
          shock = false;
          const n = SW.hazards.clearNear(ev.x, 800) + SW.enemies.clearNear(ev.x, 800);
          SW.particles.burst('blast', ev.x, ev.y, 1);
          SW.particles.burst('spark', ev.x, ev.y, 1);
          SW.audio.boom();
          SW.fx.kick(0.9);
          SW.ui.toast('Shockwave! ' + n + ' destroyed');
          if (n > 0) addScore(40 * n);
        }
      } else if (ev.type === 'land') {
        if (worm.airTime >= 1.6) trick('Big air', 100);
        SW.particles.burst('splash', ev.x, ev.y, clamp(ev.power / 1200, 0.2, 0.8));
        SW.fx.kick(Math.min(0.3, ev.power / 4000));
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

    trackT -= h;
    if (trackT <= 0) {
      trackT = 0.1;
      const x0 = cam.x - 300, x1 = cam.x + cam.w + 300;
      for (const o of SW.prey.radar()) {
        if (o.x < x0 || o.x > x1) continue;
        if (o.kind === 'smuggler') SW.terrain.addTrack(o.x, 'foot');
        else if (o.kind === 'buggy' || o.kind === 'rigged') SW.terrain.addTrack(o.x, 'wheel');
      }
      for (const o of SW.enemies.radar()) {
        if (o.kind === 'tank' && o.x >= x0 && o.x <= x1) SW.terrain.addTrack(o.x, 'tread');
      }
    }

    waveT += h;
    const cleared = !bossWave && kills >= waveGoal(wave);
    if ((!bossWave && waveT >= 45) || cleared) {
      if (cleared) SW.ui.toast('Hunt complete!');
      if (wave >= WAVES) { victory(); return; }
      waveT = 0;
      kills = 0;
      mode = 'upgrade';
      SW.audio.chime(4);
      SW.input.reset();
      SW.ui.showUpgrades(wave, pickUpgrades(), function (id) {
        applyUpgrade(id);
        wave += 1;
        mode = 'play';
        last = performance.now();
        acc = 0;
        if (wave === WAVES) beginBoss();
        else SW.ui.banner('Wave ' + wave);
        if (wave === 3) SW.ui.toast('Hunter tanks are coming');
        if (wave === 4) SW.ui.toast('Seismic probes deployed');
      });
      return;
    }
  }

  function menuStep(h) {
    worm.hunger = 100;
    worm.update(h, { dx: Math.cos(time * 0.5), dy: Math.sin(time * 0.9), boost: Math.sin(time * 0.7) > 0.6 });
    worm.events.length = 0;
  }

  function step(h) {
    time += h;
    SW.sky.setClock(mode === 'menu' ? null : ((wave - 1) + waveT / 45) * 0.25);
    SW.sky.update(h);
    SW.backdrop.update(h, cam);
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
    SW.particles.update(h, cam, { wind: 60 + 340 * storm, storm: storm });
    updateCamera(h);
    SW.audio.update({
      under: worm.state === 'sand' ? clamp(worm.depth / 120, 0, 1) : 0,
      speed: clamp(worm.speed / 1000, 0, 1),
      storm: storm, thumper: 0, playing: mode === 'play'
    });
  }

  function render() {
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
    const L = SW.sky.light;
    const sh = SW.fx.offset();
    cam.x += sh.x; cam.y += sh.y;
    SW.sky.draw(ctx, cam, storm);
    SW.backdrop.draw(ctx, cam, L, storm);
    const bump = worm.state === 'sand' && worm.depth < 160
      ? { x: worm.x, amp: 14 * (1 - Math.max(0, worm.depth) / 160) } : null;
    SW.terrain.draw(ctx, cam, L, bump);
    SW.underground.draw(ctx, cam, L);
    SW.pickups.draw(ctx, cam, L);
    SW.prey.draw(ctx, cam, L);
    SW.boss.draw(ctx, cam, L);
    const alpha = mode === 'play' && worm.invuln > 0 && Math.sin(time * 30) > 0 ? 0.35 : 1;
    SW.drawWorm(ctx, cam, worm, L, { alpha: alpha, rider: false, time: time });
    if (mode === 'play' || mode === 'pause') {
      const hx = worm.x - cam.x, hy = worm.y - cam.y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (frenzyT > 0) {
        const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 110);
        g.addColorStop(0, 'rgba(255,140,40,' + (0.45 + 0.15 * Math.sin(time * 12)) + ')');
        g.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(hx, hy, 110, 0, Math.PI * 2); ctx.fill();
      }
      if (shield) {
        ctx.strokeStyle = 'rgba(140,220,255,' + (0.55 + 0.2 * Math.sin(time * 6)) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(hx, hy, 58, 0, Math.PI * 2); ctx.stroke();
      }
      if (shock) {
        ctx.strokeStyle = 'rgba(170,200,255,' + (0.4 + 0.3 * Math.sin(time * 20)) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hx, hy, 46 + 4 * Math.sin(time * 9), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    SW.hazards.draw(ctx, cam, L);
    SW.enemies.draw(ctx, cam, L);
    SW.particles.drawWorld(ctx, cam);
    SW.particles.drawStorm(ctx, cam, storm);
    cam.x -= sh.x; cam.y -= sh.y;
    if (mode !== 'menu') {
      const items = SW.prey.radar().concat(SW.hazards.radar(), SW.underground.radar(), SW.enemies.radar(), SW.boss.radar(), SW.pickups.radar());
      SW.ui.drawRadar(ctx, cam.w, worm, items, cam, storm);
      SW.ui.drawJoystick(ctx, SW.input.joystick(), zoom);
      SW.ui.hud({
        score: score, wave: wave, hunger: worm.hunger, boost: worm.boost,
        lives: worm.lives, best: Math.max(best, Math.floor(score)),
        waves: WAVES, kills: kills, goal: wave === WAVES ? 0 : waveGoal(wave),
        ups: ups
      });
    }
    SW.ui.bossBar(mode === 'play' || mode === 'pause' || mode === 'upgrade' ? SW.boss.health() : null);
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    SW.fx.update(dt);
    if (mode !== 'pause' && mode !== 'upgrade') {
      acc += dt * (mode === 'play' ? SW.fx.scale() : 1);
      while (acc >= STEP) { step(STEP); acc -= STEP; }
    } else if (SW.input.consume('pause')) {
      setPause(false);
    }
    render();
    requestAnimationFrame(loop);
  }

  function lockDown() {
    if (SW.Worm) { Object.freeze(SW.Worm.prototype); Object.freeze(SW.Worm); }
    for (const k of Object.keys(SW)) {
      if (k === 'WORLD') continue;
      const v = SW[k];
      if (v && (typeof v === 'object' || typeof v === 'function')) Object.freeze(v);
    }
    Object.freeze(SW);
    try { Object.defineProperty(window, 'SW', { value: SW, writable: false, configurable: false }); } catch (e) { }
  }

  resize();
  SW.ui.init();
  SW.ui.setMuted(SW.audio.isMuted());
  SW.input.init(canvas);
  resetWorld();
  mode = 'menu';
  SW.ui.showRecords(records);
  SW.ui.showMenu(best);
  snapCamera();
  requestAnimationFrame(loop);
  lockDown();
})();