(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  const TANK_R = 34;
  const PROBE_R = 14;
  const SHELL_SPEED = 380;
  const SHELL_R = 80;
  const STRIKE_R = 130;
  const STRIKE_DELAY = 2;
  const MISSILE_TIME = 0.35;
  const DETECT_R = 260;

  const tanks = [];
  const probes = [];
  const shells = [];
  const strikes = [];
  const blasts = [];
  let spawnT = 0;
  let time = 0;

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function tankWant(w) {
    return [0, 0, 0, 1, 1, 2, 1, 2, 2, 2][Math.min(w, 9)];
  }

  function probeWant(w) {
    return [0, 0, 0, 0, 1, 1, 2, 2, 1, 2][Math.min(w, 9)];
  }

  function farX(worm) {
    const Wd = SW.WORLD;
    let x = Wd.WALL + 150;
    for (let i = 0; i < 20; i++) {
      x = Wd.WALL + 150 + Math.random() * (Wd.W - 2 * Wd.WALL - 300);
      if (Math.abs(x - worm.x) > 900) break;
    }
    return x;
  }

  function reset() {
    tanks.length = 0;
    probes.length = 0;
    shells.length = 0;
    strikes.length = 0;
    blasts.length = 0;
    spawnT = 0;
    time = 0;
  }

  function trimFar(arr, want, worm) {
    if (arr.length <= want) return;
    for (let i = 0; i < arr.length; i++) {
      if (Math.abs(arr[i].x - worm.x) > 1200) { arr.splice(i, 1); return; }
    }
  }

  function update(dt, worm, wave) {
    time += dt;
    const mult = 1 + 0.08 * (wave - 1);
    const T = SW.terrain;
    const Wd = SW.WORLD;

    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 1.5;
      trimFar(tanks, tankWant(wave), worm);
      trimFar(probes, probeWant(wave), worm);
      if (tanks.length < tankWant(wave)) {
        tanks.push({ x: farX(worm), dir: 1, aim: 0.3, cool: 2, flash: 0, y: 0, tilt: 0 });
      }
      if (probes.length < probeWant(wave)) {
        probes.push({ x: farX(worm), y: 0, alarm: 0, cool: 0 });
      }
    }

    for (let i = 0; i < tanks.length; i++) {
      const t = tanks[i];
      const dx = worm.x - t.x;
      if (Math.abs(dx) > 140) {
        t.dir = Math.sign(dx);
        t.x += t.dir * 85 * mult * dt;
      }
      t.x = clamp(t.x, Wd.WALL + 60, Wd.W - Wd.WALL - 60);
      t.y = T.height(t.x);
      t.tilt = Math.atan(T.slope(t.x));
      t.flash = Math.max(0, t.flash - dt * 4);

      const mx = t.x + t.dir * 2;
      const my = t.y - 30;
      const a = Math.atan2(worm.y - my, (worm.x - mx) * t.dir);
      t.aim += (clamp(a, -0.3, 1.3) - t.aim) * Math.min(1, dt * 4);

      t.cool -= dt;
      if (t.cool <= 0 && worm.state === 'sand' && worm.depth < 300 && Math.abs(dx) < 420) {
        const sy = my + Math.sin(t.aim) * 38;
        shells.push({
          x: mx + Math.cos(t.aim) * 38 * t.dir,
          y: sy,
          tx: worm.x,
          ty: worm.y,
          ang: Math.atan2(worm.y - sy, worm.x - (mx + Math.cos(t.aim) * 38 * t.dir))
        });
        t.cool = Math.max(2.4, 5.1 - 0.22 * wave);
        t.flash = 1;
      }
    }

    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      const step = SHELL_SPEED * dt;
      s.x += Math.cos(s.ang) * step;
      s.y += Math.sin(s.ang) * step;
      if (Math.hypot(s.tx - s.x, s.ty - s.y) < step || Math.hypot(s.tx - s.x, s.ty - s.y) < 10) {
        shells.splice(i, 1);
        blasts.push({ x: s.tx, y: s.ty, r: SHELL_R, age: 0, checked: false, kind: 'shell' });
      }
    }

    for (let i = 0; i < probes.length; i++) {
      const p = probes[i];
      p.y = T.height(p.x);
      p.cool = Math.max(0, p.cool - dt);
      p.alarm = Math.max(0, p.alarm - dt * 0.5);
      if (p.cool === 0 && worm.state === 'sand' && Math.hypot(worm.x - p.x, worm.y - p.y) < DETECT_R) {
        strikes.push({
          x: worm.x,
          y: Math.max(worm.y, T.height(worm.x) + 40),
          t: 0,
          missileY: 0,
          falling: false
        });
        p.alarm = 1;
        p.cool = 5;
      }
    }

    for (let i = strikes.length - 1; i >= 0; i--) {
      const s = strikes[i];
      s.t += dt;
      if (s.t >= STRIKE_DELAY) {
        s.falling = true;
        const k = (s.t - STRIKE_DELAY) / MISSILE_TIME;
        s.missileY = (T.height(s.x) - 700) + k * 700;
        if (k >= 1) {
          strikes.splice(i, 1);
          blasts.push({ x: s.x, y: s.y, r: STRIKE_R, age: 0, checked: false, kind: 'strike' });
        }
      }
    }

    for (let i = blasts.length - 1; i >= 0; i--) {
      blasts[i].age += dt;
      if (blasts[i].age > 0.6) blasts.splice(i, 1);
    }
  }

  function check(worm) {
    const events = [];
    const mid = worm.segs[Math.floor(worm.segs.length / 2)];
    for (let i = 0; i < blasts.length; i++) {
      const bl = blasts[i];
      if (bl.checked) continue;
      bl.checked = true;
      const d = Math.min(
        Math.hypot(worm.x - bl.x, worm.y - bl.y),
        mid ? Math.hypot(mid.x - bl.x, mid.y - bl.y) : Infinity
      );
      const hit = d < bl.r;
      const near = !hit && d < bl.r + 90;
      events.push({ x: bl.x, y: bl.y, hit: hit, near: near, kind: bl.kind });
    }
    if (worm.stun === 0) {
      for (let i = 0; i < tanks.length; i++) {
        const t = tanks[i];
        if (Math.hypot(worm.x - t.x, worm.y - (t.y - 14)) < TANK_R + 30) {
          let nx = worm.x - t.x;
          let ny = worm.y - (t.y - 14);
          const len = Math.hypot(nx, ny) || 1;
          nx /= len;
          ny /= len;
          worm.bounce(nx, ny);
          events.push({ x: t.x, y: t.y - 14, hit: true, near: false, kind: 'ram' });
        }
      }
    }
    return events;
  }

  function tryEat(worm) {
    const events = [];
    for (let i = tanks.length - 1; i >= 0; i--) {
      const t = tanks[i];
      if (Math.hypot(worm.x - t.x, worm.y - (t.y - 14)) < TANK_R + 30 && worm.speed >= 650) {
        tanks.splice(i, 1);
        events.push({ x: t.x, y: t.y - 14, points: 200, hunger: 30, kind: 'tank' });
      }
    }
    for (let i = probes.length - 1; i >= 0; i--) {
      const p = probes[i];
      if (Math.hypot(worm.x - p.x, worm.y - (p.y - 20)) < PROBE_R + 34) {
        probes.splice(i, 1);
        events.push({ x: p.x, y: p.y - 20, points: 40, hunger: 5, kind: 'probe' });
      }
    }
    return events;
  }

  function draw(ctx, cam, light) {
    const A = SW.enemyArt;
    if (!A) return;
    const lo = cam.x - 200;
    const hi = cam.x + cam.w + 200;

    for (let i = 0; i < strikes.length; i++) {
      const s = strikes[i];
      if (s.x < lo || s.x > hi) continue;
      A.mark(ctx, s.x - cam.x, s.y - cam.y, STRIKE_R, Math.min(1, s.t / STRIKE_DELAY), time);
      if (s.falling) A.missile(ctx, s.x - cam.x, s.missileY - cam.y, time);
    }

    for (let i = 0; i < probes.length; i++) {
      const p = probes[i];
      if (p.x < lo || p.x > hi) continue;
      A.probe(ctx, p.x - cam.x, p.y - cam.y, p.alarm, light, time);
    }

    for (let i = 0; i < tanks.length; i++) {
      const t = tanks[i];
      if (t.x < lo || t.x > hi) continue;
      A.tank(ctx, t.x - cam.x, t.y - cam.y, t.dir, t.tilt, t.aim, light, time, t.flash);
    }

    for (let i = 0; i < shells.length; i++) {
      const s = shells[i];
      if (s.x < lo || s.x > hi) continue;
      A.shell(ctx, s.x - cam.x, s.y - cam.y, s.ang);
    }

    for (let i = 0; i < blasts.length; i++) {
      const bl = blasts[i];
      if (bl.x < lo || bl.x > hi) continue;
      const a = bl.age / 0.6;
      const sx = bl.x - cam.x;
      const sy = bl.y - cam.y;
      const r = bl.r * (0.4 + 0.6 * a);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(255,230,150,' + (1 - a) + ')');
      g.addColorStop(0.5, 'rgba(255,120,30,' + (0.7 * (1 - a)) + ')');
      g.addColorStop(1, 'rgba(120,30,10,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, TWO_PI);
      ctx.fill();
    }
  }

  function radar() {
    const out = [];
    for (let i = 0; i < tanks.length; i++) {
      out.push({ x: tanks[i].x, y: tanks[i].y, kind: 'tank', bad: true });
    }
    for (let i = 0; i < probes.length; i++) {
      out.push({ x: probes[i].x, y: probes[i].y, kind: 'probe', bad: true });
    }
    for (let i = 0; i < strikes.length; i++) {
      out.push({ x: strikes[i].x, y: strikes[i].y, kind: 'strike', bad: true });
    }
    return out;
  }

  function strike(x, y) { strikes.push({ x: x, y: y, t: 0, missileY: 0, falling: false }); }

  function clearNear(x, r) {
    let n = 0;
    for (let i = probes.length - 1; i >= 0; i--) {
      const p = probes[i];
      if (Math.abs(p.x - x) < r) {
        SW.particles.burst('blast', p.x, p.y, 0.6);
        probes.splice(i, 1);
        n++;
      }
    }
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      if (Math.abs(s.x - x) < r) {
        shells.splice(i, 1);
      }
    }
    return n;
  }

  SW.enemies = { reset, update, draw, check, tryEat, radar, strike, clearNear };
})();