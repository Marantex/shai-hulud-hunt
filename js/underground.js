(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  const crystals = [];
  const deposits = [];
  const boulders = [];
  const pending = [];
  let time = 0;
  let magnet = 0;

  function setMagnet(m) { magnet = m; }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function makeCrystal() {
    const Wd = SW.WORLD;
    const T = SW.terrain;
    const x = rand(Wd.WALL + 100, Wd.W - Wd.WALL - 100);
    const top = T.height(x) + 70;
    const y = top + (Wd.BEDROCK - 120 - top) * Math.sqrt(Math.random());
    return { x: x, y: y, r: 11, boost: 18, points: 5, phase: rand(0, 6.28), big: false };
  }

  function makeDeposit() {
    const Wd = SW.WORLD;
    const x = rand(Wd.WALL + 100, Wd.W - Wd.WALL - 100);
    const y = rand(Wd.BEDROCK - 170, Wd.BEDROCK - 90);
    return { x: x, y: y, r: 28, boost: 100, points: 50, phase: rand(0, 6.28), big: true };
  }

  function makeBoulder() {
    const Wd = SW.WORLD;
    for (let attempt = 0; attempt < 30; attempt++) {
      const x = rand(Wd.WALL + 150, Wd.W - Wd.WALL - 150);
      const y = rand(260, Wd.BEDROCK - 160);
      const r = rand(40, 80);
      // keep the worm's spawn zone near the arena center clear
      if (Math.abs(x - Wd.W / 2) < 350 && y < 600) continue;
      let overlaps = false;
      for (let i = 0; i < boulders.length; i++) {
        const o = boulders[i];
        if (Math.hypot(x - o.x, y - o.y) < r + o.r + 60) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;
      const pts = [];
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * TWO_PI;
        const rr = r * rand(0.8, 1.05);
        pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
      }
      return { x: x, y: y, r: r, pts: pts };
    }
    return null;
  }

  function reset() {
    crystals.length = 0;
    deposits.length = 0;
    boulders.length = 0;
    pending.length = 0;
    time = 0;
    magnet = 0;
    for (let i = 0; i < 70; i++) crystals.push(makeCrystal());
    for (let i = 0; i < 3; i++) deposits.push(makeDeposit());
    for (let i = 0; i < 14; i++) {
      const b = makeBoulder();
      if (b) boulders.push(b);
    }
  }

  function update(dt, worm, wave) {
    time += dt;
    for (let i = pending.length - 1; i >= 0; i--) {
      const p = pending[i];
      p.t -= dt;
      if (p.t <= 0) {
        pending.splice(i, 1);
        if (p.big) deposits.push(makeDeposit());
        else crystals.push(makeCrystal());
      }
    }
  }

  function collect(worm) {
    const got = [];
    for (let i = crystals.length - 1; i >= 0; i--) {
      const c = crystals[i];
      if (Math.hypot(worm.x - c.x, worm.y - c.y) < c.r + 34 + magnet) {
        crystals.splice(i, 1);
        got.push({ x: c.x, y: c.y, boost: c.boost, points: c.points, big: c.big });
        pending.push({ t: c.big ? 30 : 8, big: c.big });
      }
    }
    for (let i = deposits.length - 1; i >= 0; i--) {
      const c = deposits[i];
      if (Math.hypot(worm.x - c.x, worm.y - c.y) < c.r + 34 + magnet) {
        deposits.splice(i, 1);
        got.push({ x: c.x, y: c.y, boost: c.boost, points: c.points, big: c.big });
        pending.push({ t: c.big ? 30 : 8, big: c.big });
      }
    }
    return got;
  }

  function collide(worm) {
    const hits = [];
    if (worm.stun > 0) return hits;
    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      const d = Math.hypot(worm.x - b.x, worm.y - b.y);
      if (d < b.r + 26) {
        const nx = (worm.x - b.x) / (d || 1);
        const ny = (worm.y - b.y) / (d || 1);
        worm.x = b.x + nx * (b.r + 27);
        worm.y = b.y + ny * (b.r + 27);
        worm.bounce(nx, ny);
        hits.push({ x: b.x + nx * b.r, y: b.y + ny * b.r });
      }
    }
    return hits;
  }

  function offScreen(wx, wy, cam) {
    const sx = wx - cam.x;
    const sy = wy - cam.y;
    return sx < -100 || sx > cam.w + 100 || sy < -100 || sy > cam.h + 100;
  }

  function drawGlow(ctx, sx, sy, radius, alpha) {
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
    g.addColorStop(0, 'rgba(255,150,40,' + alpha + ')');
    g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, TWO_PI);
    ctx.fill();
  }

  function drawDiamond(ctx, sx, sy, r) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 1.3);
    ctx.lineTo(sx + r * 0.7, sy);
    ctx.lineTo(sx, sy + r * 1.3);
    ctx.lineTo(sx - r * 0.7, sy);
    ctx.closePath();
    ctx.fillStyle = '#ffb347';
    ctx.fill();
    ctx.strokeStyle = '#fff0c0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function draw(ctx, cam, light) {
    ctx.save();

    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      if (offScreen(b.x, b.y, cam)) continue;
      const sx = b.x - cam.x;
      const sy = b.y - cam.y;
      ctx.beginPath();
      ctx.moveTo(sx + b.pts[0].x, sy + b.pts[0].y);
      for (let k = 1; k < b.pts.length; k++) ctx.lineTo(sx + b.pts[k].x, sy + b.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = SW.mix('#5a4a3c', '#000000', 0.4 * (1 - light.ambient));
      ctx.fill();
      ctx.strokeStyle = '#2e241c';
      ctx.lineWidth = 3;
      ctx.stroke();
      // highlight: same outline halved and shifted up-left
      const hx = sx - b.r * 0.15;
      const hy = sy - b.r * 0.15;
      ctx.beginPath();
      ctx.moveTo(hx + b.pts[0].x * 0.5, hy + b.pts[0].y * 0.5);
      for (let k = 1; k < b.pts.length; k++) ctx.lineTo(hx + b.pts[k].x * 0.5, hy + b.pts[k].y * 0.5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,235,200,0.12)';
      ctx.fill();
    }

    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      if (offScreen(c.x, c.y, cam)) continue;
      const sx = c.x - cam.x;
      const sy = c.y - cam.y;
      const pulse = 0.75 + 0.25 * Math.sin(time * 3 + c.phase);
      drawGlow(ctx, sx, sy, c.r * 2.6, 0.45 * pulse);
      if (SW.spiceArt) SW.spiceArt.pocket(ctx, sx, sy, c.r, time, c.phase); else drawDiamond(ctx, sx, sy, c.r);
    }

    for (let i = 0; i < deposits.length; i++) {
      const c = deposits[i];
      if (offScreen(c.x, c.y, cam)) continue;
      const sx = c.x - cam.x;
      const sy = c.y - cam.y;
      const pulse = 0.75 + 0.25 * Math.sin(time * 3 + c.phase);
      drawGlow(ctx, sx, sy, c.r * 3.5, 0.6 * pulse);
      if (SW.spiceArt) SW.spiceArt.hoard(ctx, sx, sy, c.r, time, c.phase); else drawDiamond(ctx, sx, sy, c.r * 0.8);
    }

    ctx.restore();
  }

  function radar() {
    return deposits.map(d => ({ x: d.x, y: d.y, kind: 'deposit', bad: false }));
  }

  SW.underground = { reset: reset, update: update, draw: draw, collect: collect, collide: collide, radar: radar, setMagnet: setMagnet };
})();