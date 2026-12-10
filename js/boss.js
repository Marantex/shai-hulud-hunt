(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const ENGINE_X = 230;
  const ENGINE_Y = 22;
  const ENGINE_R = 70;
  const BRIDGE_Y = -235;
  const BRIDGE_R = 80;
  const SPEED = 45;
  const DIE_TIME = 3;

  let active = false, done = false, x = 0, dir = 1, phase = 1, t = 0, dying = 0, explT = 0, smokeT = 0;
  const engines = [3, 3], flashE = [0, 0], hitCool = [0, 0, 0];
  let bridgeHp = 3, flashB = 0;
  let drill = 0, drillWarn = 0;
  let atkT = 4, atkIdx = 0, drillState = 'idle', drillT = 0, drillHit = false;
  const ATTACKS = ['mortar', 'drill', 'thopters'];

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function resetAttacks() {
    atkT = 4;
    atkIdx = 0;
    drillState = 'idle';
    drillT = 0;
    drillHit = false;
    drill = 0;
    drillWarn = 0;
  }

  function updateAttacks(dt, worm, gy) {
    if (drillState === 'warn') {
      drillWarn = 1;
      drillT -= dt;
      if (drillT <= 0) {
        drillState = 'slam';
        drillT = 0.25;
        drillHit = false;
      }
    } else if (drillState === 'slam') {
      drillT -= dt;
      drill = 1 - Math.max(0, drillT) / 0.25;
      if (drillT <= 0) {
        drillState = 'hold';
        drillT = 0.6;
        drill = 1;
        drillWarn = 0;
        SW.fx.kick(0.4);
        SW.particles.burst('thump', x, gy + 450, 1);
        SW.particles.burst('dust', x, gy + 20, 1);
        SW.audio.boom();
      }
    } else if (drillState === 'hold') {
      drillT -= dt;
      if (drillT <= 0) {
        drillState = 'retract';
        drillT = 0.5;
      }
    } else if (drillState === 'retract') {
      drillT -= dt;
      drill = Math.max(0, drillT) / 0.5;
      if (drillT <= 0) {
        drillState = 'idle';
        drill = 0;
      }
    }

    if (drillState !== 'idle') return;

    atkT -= dt;
    if (atkT > 0) return;
    atkT = phase === 1 ? 5 : 3.2;
    const kind = ATTACKS[atkIdx % 3];
    atkIdx += 1;

    const world = SW.WORLD;
    const W = world.W;
    const WALL = world.WALL;

    if (kind === 'mortar') {
      const n = phase === 1 ? 3 : 4;
      for (let k = 0; k < n; k++) {
        const px = clamp(worm.x + (k - (n - 1) / 2) * 170, WALL + 80, W - WALL - 80);
        SW.enemies.strike(px, Math.max(worm.y, SW.terrain.height(px) + 40));
      }
      SW.particles.burst('smoke', x + 60, gy - 215, 0.6);
      SW.audio.boom();
      SW.ui.toast('Mortar barrage!');
    } else if (kind === 'drill') {
      drillState = 'warn';
      drillT = 1;
      drillWarn = 1;
      SW.ui.toast('Drill incoming!');
    } else if (kind === 'thopters') {
      const n = phase === 1 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        SW.prey.add('thopter', clamp(x + (k % 2 === 0 ? -1 : 1) * (160 + 60 * k), WALL + 100, W - WALL - 100));
      }
      SW.ui.toast('Escort launched');
    }
  }

  function checkAttacks(worm, gy, events) {
    if ((drillState !== 'slam' && drillState !== 'hold') || drillHit) return;
    const L = 450 * drill;
    const mid = worm.segs[Math.floor(worm.segs.length / 2)];
    const points = [{ x: worm.x, y: worm.y }, mid];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p) continue;
      if (Math.abs(p.x - x) < 44 && p.y > gy - 10 && p.y < gy + L + 25) {
        drillHit = true;
        events.push({ x: p.x, y: p.y, hit: true, kind: 'drill' });
        break;
      }
    }
  }

  function reset() {
    active = false;
    done = false;
    dying = 0;
    resetAttacks();
  }

  function start(x0) {
    active = true;
    done = false;
    x = x0;
    dir = 1;
    phase = 1;
    t = 0;
    dying = 0;
    explT = 0;
    smokeT = 0;
    engines[0] = engines[1] = 3;
    flashE[0] = flashE[1] = 0;
    hitCool[0] = hitCool[1] = hitCool[2] = 0;
    bridgeHp = 3;
    flashB = 0;
    drill = 0;
    drillWarn = 0;
    resetAttacks();
  }

  function isActive() {
    return active;
  }

  function defeated() {
    return done;
  }

  function health() {
    if (!active) return null;
    return { frac: (engines[0] + engines[1] + bridgeHp) / 9, phase: phase };
  }

  function gyNow() {
    return SW.terrain.height(x);
  }

  function update(dt, worm) {
    if (!active) return;

    t += dt;
    flashE[0] = Math.max(0, flashE[0] - dt * 3);
    flashE[1] = Math.max(0, flashE[1] - dt * 3);
    flashB = Math.max(0, flashB - dt * 3);
    hitCool[0] = Math.max(0, hitCool[0] - dt);
    hitCool[1] = Math.max(0, hitCool[1] - dt);
    hitCool[2] = Math.max(0, hitCool[2] - dt);
    const gy = gyNow();

    if (dying > 0) {
      dying += dt / DIE_TIME;
      explT -= dt;
      if (explT <= 0) {
        explT = 0.15;
        const px = x + (Math.random() * 560 - 280);
        const py = gy - Math.random() * 240;
        SW.particles.burst('blast', px, py, 1);
        SW.particles.burst('fire', px, py, 0.6);
        SW.fx.kick(0.25);
        if (Math.random() < 0.5) SW.audio.boom();
      }
      if (dying >= 1) {
        for (let k = 0; k < 6; k++) {
          SW.particles.burst('blast', x + (k - 2.5) * 90, gy - 120, 1);
        }
        SW.particles.burst('smoke', x, gy - 150, 1);
        SW.audio.boom();
        SW.fx.kick(1);
        SW.fx.slow(0.8, 0.3);
        active = false;
        done = true;
      }
      return;
    }

    if (phase === 1) {
      const Wd = SW.WORLD;
      x += dir * SPEED * dt;
      if (x < Wd.WALL + 420) {
        x = Wd.WALL + 420;
        dir = 1;
      }
      if (x > Wd.W - Wd.WALL - 420) {
        x = Wd.W - Wd.WALL - 420;
        dir = -1;
      }
    }

    smokeT -= dt;
    if (smokeT <= 0) {
      smokeT = 0.3;
      SW.particles.burst('smoke', x - 170, gy - 300, 0.4);
      SW.particles.burst('smoke', x - 120, gy - 300, 0.4);
      if (phase === 2) {
        SW.particles.burst('fire', x - 200, gy - 150, 0.4);
        SW.particles.burst('smoke', x + 120, gy - 170, 0.5);
      }
    }

    updateAttacks(dt, worm, gy);
  }

  function tryHit(worm) {
    const out = [];
    if (!active || dying > 0) return out;
    const gy = gyNow();

    if (phase === 1) {
      for (let i = 0; i < 2; i++) {
        if (engines[i] <= 0 || hitCool[i] !== 0) continue;
        const ex = x + (i === 0 ? -ENGINE_X : ENGINE_X);
        const ey = gy + ENGINE_Y;
        const d = Math.hypot(worm.x - ex, worm.y - ey);
        if (d >= ENGINE_R) continue;
        const nx = (worm.x - ex) / (d || 1);
        const ny = (worm.y - ey) / (d || 1);
        if (worm.speed >= 650) {
          engines[i] -= 1;
          flashE[i] = 1;
          hitCool[i] = 0.8;
          worm.bounce(nx, ny);
          SW.particles.burst('spark', ex, ey, 1);
          SW.particles.burst('blast', ex, ey, 0.7);
          SW.audio.boom();
          SW.fx.kick(0.5);
          out.push({
            x: ex,
            y: ey,
            points: engines[i] === 0 ? 300 : 100,
            text: engines[i] === 0 ? 'Engine destroyed!' : 'Engine hit!'
          });
          if (engines[0] === 0 && engines[1] === 0) {
            phase = 2;
            out.push({ x: x, y: gy - 150, points: 0, text: 'The fortress burns! Bite the bridge!' });
          }
        } else if (worm.stun === 0) {
          worm.bounce(nx, ny);
          hitCool[i] = 0.5;
          out.push({ x: ex, y: ey, points: 0, text: 'Too slow! Boost into the engines' });
        }
      }
    } else if (phase === 2) {
      if (bridgeHp > 0 && hitCool[2] === 0 && worm.state === 'air') {
        const bx = x;
        const by = gy + BRIDGE_Y;
        const d = Math.hypot(worm.x - bx, worm.y - by);
        if (d < BRIDGE_R) {
          bridgeHp -= 1;
          flashB = 1;
          hitCool[2] = 0.8;
          const nx = (worm.x - bx) / (d || 1);
          const ny = (worm.y - by) / (d || 1);
          worm.bounce(nx, ny);
          SW.particles.burst('blast', bx, by, 1);
          SW.particles.burst('spark', bx, by, 1);
          SW.audio.boom();
          SW.fx.kick(0.6);
          out.push({
            x: bx,
            y: by,
            points: bridgeHp === 0 ? 1000 : 250,
            text: bridgeHp === 0 ? 'Fortress destroyed!' : 'Bridge hit!'
          });
          if (bridgeHp === 0) {
            dying = 0.001;
            explT = 0;
          }
        }
      }
    }

    return out;
  }

  function check(worm) {
    const events = [];
    if (!active || dying > 0) return events;
    const gy = gyNow();

    if (phase === 1 && worm.stun === 0 && Math.abs(worm.x - x) < 300 && worm.y > gy - 205 && worm.y < gy - 10) {
      let nx = Math.sign(worm.x - x) || 1;
      const ny = -0.35;
      const len = Math.hypot(nx, ny);
      nx /= len;
      worm.bounce(nx, ny / len);
      events.push({ x: worm.x, y: worm.y, hit: false, kind: 'hull' });
    }

    checkAttacks(worm, gy, events);
    return events;
  }

  function draw(ctx, cam, light) {
    if (!active || !SW.bossArt) return;
    const sx = x - cam.x;
    if (sx < -450 || sx > cam.w + 450) return;
    SW.bossArt.draw(ctx, sx, gyNow() - cam.y, {
      t: t,
      moving: phase === 1 && dying === 0,
      phase: phase,
      bridgeHp: bridgeHp,
      flashB: flashB,
      light: light,
      engines: engines,
      flashE: flashE,
      drill: drill,
      drillWarn: drillWarn,
      dying: dying
    });
  }

  function radar() {
    if (!active) return [];
    return [{ x: x, y: gyNow() - 100, kind: 'boss', bad: true }];
  }

  SW.boss = {
    reset,
    start,
    update,
    draw,
    check,
    tryHit,
    radar,
    isActive,
    defeated,
    health
  };
})();