(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const list = [];
  let spawnT = 0;
  let time = 0;
  let nextId = 1;
  let storm = 0;
  function setStorm(s) { storm = s; }
  let tremor = 0;
  function setTremor(v) { tremor = v; }

  const KINDS = {
    smuggler: { r: 14, pts: 10, food: 12, alt: null, speed: 45 },
    buggy: { r: 22, pts: 25, food: 18, alt: null, speed: 170 },
    harvester: { r: 62, pts: 100, food: 40, alt: null, speed: 0 },
    thopter: { r: 24, pts: 60, food: 20, alt: [150, 230], speed: 140 },
    transport: { r: 36, pts: 150, food: 35, alt: [330, 420], speed: 90 },
    rigged: { r: 22, pts: 0, food: 0, alt: null, speed: 150 }
  };

  function want(kind, w) {
    if (w >= 10) return { smuggler: 13, buggy: 3, harvester: 1, thopter: 2 }[kind] || 0;
    switch (kind) {
      case 'smuggler': return 6 + w;
      case 'buggy': return 2 + Math.floor(w / 2);
      case 'harvester': return Math.min(3, 1 + Math.floor(w / 3));
      case 'thopter': return 1 + Math.floor(w / 2);
      case 'transport': return w >= 2 ? 1 + Math.floor(w / 4) : 0;
      case 'rigged': return [0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 0][Math.min(w, 10)];
    }
    return 0;
  }

  function setAltitude(p) {
    const T = SW.terrain;
    if (KINDS[p.kind].alt) {
      p.y = T.height(p.x) - p.alt + 8 * Math.sin(time * 2 + p.phase);
    } else {
      p.y = T.height(p.x) - p.r * 0.6;
    }
  }

  function spawn(kind, worm) {
    const Wd = SW.WORLD, K = KINDS[kind];
    let x = 0;
    for (let n = 0; n < 20; n++) {
      x = Wd.WALL + 120 + Math.random() * (Wd.W - 2 * Wd.WALL - 240);
      if (Math.abs(x - worm.x) > 900) break;
    }
    const p = {
      id: nextId++,
      kind: kind,
      x: x,
      y: 0,
      dir: Math.random() < 0.5 ? -1 : 1,
      home: x,
      alt: K.alt ? K.alt[0] + Math.random() * (K.alt[1] - K.alt[0]) : 0,
      panic: 0,
      phase: Math.random() * 6.28,
      r: K.r
    };
    setAltitude(p);
    list.push(p);
  }

  function reset() {
    list.length = 0;
    spawnT = 0;
    time = 0;
  }

  function update(dt, worm, wave) {
    time += dt;
    const T = SW.terrain, Wd = SW.WORLD;
    const mult = 1 + 0.08 * (wave - 1);
    const fear = 400 + 30 * (wave - 1);

    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 1;
      for (const kind in KINDS) {
        let n = 0;
        for (let i = 0; i < list.length; i++) if (list[i].kind === kind) n++;
        if (n < want(kind, wave)) spawn(kind, worm);
        else if (n > want(kind, wave)) {
          const i = list.findIndex(p => p.kind === kind && Math.abs(p.x - worm.x) > 1200);
          if (i >= 0) list.splice(i, 1);
        }
      }
    }

    for (let i = 0; i < list.length; i++) {
      const p = list[i], K = KINDS[p.kind];
      const dxw = p.x - worm.x;
      const near = Math.abs(dxw) < fear && (worm.state === 'air' || worm.depth < 260);
      let speed;

      if (p.kind === 'smuggler') {
        if (near) p.panic = 1.5;
        p.panic = Math.max(0, p.panic - dt);
        if (p.panic > 0) {
          p.dir = dxw >= 0 ? 1 : -1;
          speed = 130 * mult;
        } else {
          speed = K.speed;
          if (Math.abs(p.x - p.home) > 250 && (p.x - p.home) * p.dir > 0) p.dir = -p.dir;
        }
      } else if (p.kind === 'buggy' || p.kind === 'rigged') {
        speed = K.speed * mult;
        if (Math.abs(p.x - p.home) > 450 && (p.x - p.home) * p.dir > 0) p.dir = -p.dir;
        if (near && p.kind === 'buggy') {
          p.dir = dxw >= 0 ? 1 : -1;
          speed = 260 * mult;
        }
      } else if (p.kind === 'harvester') {
        speed = 0;
      } else {
        speed = K.speed * mult;
        if (Math.abs(p.x - p.home) > 900 && (p.x - p.home) * p.dir > 0) p.dir = -p.dir;
      }

      p.x += p.dir * speed * (1 - 0.45 * storm) * (1 - tremor) * dt;
      if (p.x < Wd.WALL + 40) {
        p.x = Wd.WALL + 40;
        p.dir = 1;
        p.home = p.x + 300;
      } else if (p.x > Wd.W - Wd.WALL - 40) {
        p.x = Wd.W - Wd.WALL - 40;
        p.dir = -1;
        p.home = p.x - 300;
      }

      setAltitude(p);
    }
  }

  function tryEat(worm) {
    const eaten = [];
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i], K = KINDS[p.kind];
      const d = Math.hypot(worm.x - p.x, worm.y - p.y);
      if (d >= p.r + 30) continue;
      if (p.kind === 'harvester' && worm.speed < 650) {
        const nx = (worm.x - p.x) / (d || 1), ny = (worm.y - p.y) / (d || 1);
        if (worm.stun === 0) worm.bounce(nx, ny);
        continue;
      }
      list.splice(i, 1);
      eaten.push({
        x: p.x,
        y: p.y,
        points: K.pts,
        hunger: K.food,
        rigged: p.kind === 'rigged',
        kind: p.kind,
        alt: Math.max(0, SW.terrain.height(p.x) - p.y)
      });
    }
    return eaten;
  }

  function draw(ctx, cam, light) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.x < cam.x - 200 || p.x > cam.x + cam.w + 200) continue;
      const sx = p.x - cam.x, sy = p.y - cam.y;
      if (SW.drawPrey) {
        SW.drawPrey(ctx, p, sx, sy, light, time);
      } else {
        ctx.fillStyle = p.kind === 'rigged' ? '#e04030' : '#7ad06a';
        ctx.beginPath();
        ctx.arc(sx, sy, p.r, 0, 6.283185307179586);
        ctx.fill();
      }
    }
  }

  function radar() {
    return list.map(p => ({ x: p.x, y: p.y, kind: p.kind, bad: p.kind === 'rigged' }));
  }

  function count() {
    return list.length;
  }

  function add(kind, x) {
    spawn(kind, { x: -1e9 });
    const p = list[list.length - 1];
    p.x = x; p.home = x; setAltitude(p);
  }

  SW.prey = { reset, update, draw, tryEat, radar, count, setStorm, setTremor, add };
})();