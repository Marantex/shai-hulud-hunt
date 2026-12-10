(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const KINDS = ['frenzy', 'shield', 'tremor', 'shock'];
  const COLORS = {
    bone: '#fff1c8',
    frenzy: '#ff8a2a',
    shield: '#7fdcff',
    tremor: '#ffcf6a',
    shock: '#a8c0ff'
  };
  const PICK_R = 60;

  const items = [];
  let time = 0, lastWave = -1, boneT = 0, boneDone = true, bonusT = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function placeX(worm) {
    const Wd = SW.WORLD;
    let x = Wd.WALL + 150;
    for (let i = 0; i < 20; i++) {
      x = Wd.WALL + 150 + Math.random() * (Wd.W - 2 * Wd.WALL - 300);
      if (Math.abs(x - worm.x) > 700) break;
    }
    return x;
  }

  function spawn(kind, worm) {
    const x = placeX(worm);
    const top = SW.terrain.height(x);
    let depth;
    if (kind === 'bone') {
      depth = Math.random() < 0.4 ? rand(70, 180) : rand(350, SW.WORLD.BEDROCK - 150 - top);
    } else {
      depth = rand(80, 520);
    }
    const y = Math.min(top + depth, SW.WORLD.BEDROCK - 120);
    items.push({ kind, x, y, age: 0, life: kind === 'bone' ? 40 : 25 });
  }

  function reset() {
    items.length = 0;
    time = 0;
    lastWave = -1;
    boneDone = true;
    bonusT = rand(14, 22);
  }

  function update(dt, worm, wave) {
    time += dt;

    if (wave !== lastWave) {
      lastWave = wave;
      boneDone = false;
      boneT = rand(6, 22);
    }
    if (!boneDone) {
      boneT -= dt;
      if (boneT <= 0) {
        spawn('bone', worm);
        boneDone = true;
      }
    }

    bonusT -= dt;
    if (bonusT <= 0) {
      bonusT = rand(18, 28);
      let hasBonus = false;
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind !== 'bone') { hasBonus = true; break; }
      }
      if (!hasBonus) {
        spawn(KINDS[Math.floor(Math.random() * KINDS.length)], worm);
      }
    }

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.age += dt;
      if (it.age >= it.life) {
        SW.particles.burst('dust', it.x, it.y, 0.4);
        items.splice(i, 1);
      }
    }
  }

  function collect(worm) {
    const picked = [];
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (Math.hypot(worm.x - it.x, worm.y - it.y) < PICK_R) {
        picked.push({ kind: it.kind, x: it.x, y: it.y });
        items.splice(i, 1);
      }
    }
    return picked;
  }

  function draw(ctx, cam, light) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.x < cam.x - 100 || it.x > cam.x + cam.w + 100) continue;
      const rem = it.life - it.age;
      ctx.globalAlpha = rem < 3 ? (Math.sin(time * 18) > 0 ? 1 : 0.35) * Math.min(1, rem) : 1;
      SW.pickupArt[it.kind](ctx, it.x - cam.x, it.y - cam.y, time + it.x * 0.01);
    }
    ctx.globalAlpha = 1;
  }

  function radar() {
    return items.map(it => ({ x: it.x, y: it.y, kind: it.kind, bad: false, color: COLORS[it.kind] }));
  }

  SW.pickups = { reset, update, draw, collect, radar };
})();