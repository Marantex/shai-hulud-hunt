(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  const MINE_R = 14;
  const MINE_WARN = 4;
  const BLAST_R = 150;
  const BLAST_DEPTH = 60;
  const FUSE = 2;
  const BOMB_G = 600;
  const BOMBER_ALT = 280;

  const mines = [];
  const bombers = [];
  const bombs = [];
  const blasts = [];
  let spawnT = 0;
  let time = 0;

  function mineWant(w) {
    return [2, 3, 4, 3, 3, 3, 3, 3, 3, 3][Math.min(w, 9)];
  }

  function bomberWant(w) {
    return [0, 1, 1, 2, 2, 2, 2, 2, 2, 3][Math.min(w, 9)];
  }

  function farX(worm, minDist) {
    const Wd = SW.WORLD;
    let x = Wd.WALL + 100;
    for (let i = 0; i < 20; i++) {
      x = Wd.WALL + 100 + Math.random() * (Wd.W - 2 * Wd.WALL - 200);
      if (Math.abs(x - worm.x) > minDist) break;
    }
    return x;
  }

  function reset() {
    mines.length = 0;
    bombers.length = 0;
    bombs.length = 0;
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
    const Wd = SW.WORLD;
    const T = SW.terrain;
    const mult = 1 + 0.08 * (wave - 1);
    time += dt;

    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 1;
      trimFar(bombers, bomberWant(wave), worm);
      if (mines.length < mineWant(wave)) {
        mines.push({ x: farX(worm, 600), phase: Math.random() * 6.28, age: 0, life: 30 + Math.random() * 10 });
      }
      if (bombers.length < bomberWant(wave)) {
        const left = Math.random() < 0.5;
        const x = left ? Wd.WALL + 40 : Wd.W - Wd.WALL - 40;
        bombers.push({ x: x, dir: left ? 1 : -1, cool: 2 + Math.random() * 2 });
      }
    }

    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      m.y = T.height(m.x) - 6;
      m.age += dt;
      if (m.age >= m.life) {
        SW.particles.burst('dust', m.x, m.y, 0.5);
        mines.splice(i, 1);
      }
    }

    for (let i = 0; i < bombers.length; i++) {
      const b = bombers[i];
      b.x += b.dir * 160 * mult * dt;
      if (b.x < Wd.WALL + 40) {
        b.x = Wd.WALL + 40;
        b.dir = 1;
      } else if (b.x > Wd.W - Wd.WALL - 40) {
        b.x = Wd.W - Wd.WALL - 40;
        b.dir = -1;
      }
      b.y = T.height(b.x) - BOMBER_ALT;
      b.cool -= dt;
      if (b.cool <= 0 && Math.abs(b.x - worm.x) < 300) {
        bombs.push({ x: b.x, y: b.y + 12, vy: 0, state: 'fall', t: FUSE, tx: b.x });
        b.cool = Math.max(1.8, 5 - 0.4 * wave);
      }
    }

    for (let i = bombs.length - 1; i >= 0; i--) {
      const bomb = bombs[i];
      if (bomb.state === 'fall') {
        bomb.vy += BOMB_G * dt;
        bomb.y += bomb.vy * dt;
        const ground = T.height(bomb.x);
        if (bomb.y >= ground) {
          bomb.state = 'buried';
          bomb.y = ground;
        }
      } else {
        bomb.t -= dt;
        if (bomb.t <= 0) {
          bombs.splice(i, 1);
          blasts.push({ x: bomb.x, y: T.height(bomb.x) + BLAST_DEPTH, age: 0, checked: false });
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
    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      if (Math.hypot(worm.x - m.x, worm.y - m.y) < MINE_R + 30) {
        mines.splice(i, 1);
        events.push({ x: m.x, y: m.y, hit: true, near: false, kind: 'mine' });
      }
    }
    for (let i = 0; i < blasts.length; i++) {
      const bl = blasts[i];
      if (bl.checked) continue;
      bl.checked = true;
      const mid = worm.segs[Math.floor(worm.segs.length / 2)];
      const d = Math.min(Math.hypot(worm.x - bl.x, worm.y - bl.y),
        mid ? Math.hypot(mid.x - bl.x, mid.y - bl.y) : Infinity);
      const hit = d < BLAST_R;
      const near = !hit && d < BLAST_R + 90;
      events.push({ x: bl.x, y: bl.y, hit: hit, near: near, kind: 'bomb' });
    }
    return events;
  }

  function draw(ctx, cam, light) {
    const T = SW.terrain;
    ctx.save();

    for (let i = 0; i < bombs.length; i++) {
      const bomb = bombs[i];
      if (bomb.tx < cam.x - 200 || bomb.tx > cam.x + cam.w + 200) continue;
      const k = bomb.state === 'buried' ? 1 - bomb.t / FUSE : 0;
      const cx = bomb.tx - cam.x;
      const cy = T.height(bomb.tx) + BLAST_DEPTH - cam.y;
      ctx.beginPath();
      ctx.arc(cx, cy, BLAST_R, 0, TWO_PI);
      ctx.fillStyle = 'rgba(255,50,20,' + (0.08 + 0.18 * k * (0.6 + 0.4 * Math.sin(time * (8 + 16 * k)))) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,80,40,0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (bomb.state === 'buried') {
        ctx.fillStyle = '#ff3a1a';
        ctx.beginPath();
        ctx.arc(bomb.x - cam.x, T.height(bomb.x) - cam.y, 5, 0, TWO_PI);
        ctx.fill();
      }
    }

    for (let i = 0; i < mines.length; i++) {
      const m = mines[i];
      if (m.x < cam.x - 200 || m.x > cam.x + cam.w + 200) continue;
      const sx = m.x - cam.x;
      const sy = m.y - cam.y;
      const rem = m.life - m.age;
      const rate = rem < MINE_WARN ? 6 + (MINE_WARN - rem) * 8 : 6;
      const lit = Math.sin(time * rate + m.phase) > 0;
      ctx.globalAlpha = rem < 1 ? Math.max(0, rem) : 1;
      ctx.fillStyle = '#3a3430';
      ctx.strokeStyle = '#1e1a18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 13, 6, 0, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      if (lit) {
        ctx.fillStyle = 'rgba(255,40,20,0.3)';
        ctx.beginPath();
        ctx.arc(sx, sy - 5, 14, 0, TWO_PI);
        ctx.fill();
      }
      ctx.fillStyle = lit ? '#ff2a1a' : '#5a1a10';
      ctx.beginPath();
      ctx.arc(sx, sy - 5, 3.5, 0, TWO_PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    for (let i = 0; i < bombers.length; i++) {
      const b = bombers[i];
      if (b.x < cam.x - 200 || b.x > cam.x + cam.w + 200) continue;
      const sx = b.x - cam.x;
      const sy = b.y - cam.y;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(b.dir, 1);
      ctx.beginPath();
      ctx.moveTo(-34, -6);
      ctx.lineTo(-20, -14);
      ctx.lineTo(26, -10);
      ctx.lineTo(38, 0);
      ctx.lineTo(26, 10);
      ctx.lineTo(-20, 10);
      ctx.closePath();
      ctx.fillStyle = '#2a2224';
      ctx.fill();
      ctx.strokeStyle = '#6a1a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(20, -9);
      ctx.lineTo(34, 0);
      ctx.lineTo(20, 4);
      ctx.closePath();
      ctx.fillStyle = '#c03020';
      ctx.fill();
      const flap = 5 * Math.sin(time * 28);
      ctx.fillStyle = 'rgba(120,110,110,0.7)';
      ctx.beginPath();
      ctx.ellipse(-6, -16 - flap, 26, 3, 0, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-6, -16 + flap, 26, 3, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = Math.sin(time * 8) > 0 ? '#ff2a1a' : '#5a1a10';
      ctx.beginPath();
      ctx.arc(0, 12, 3, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < bombs.length; i++) {
      const bomb = bombs[i];
      if (bomb.state !== 'fall') continue;
      if (bomb.x < cam.x - 200 || bomb.x > cam.x + cam.w + 200) continue;
      const sx = bomb.x - cam.x;
      const sy = bomb.y - cam.y;
      ctx.fillStyle = '#1a1616';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 5, 9, 0, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = '#6a1a1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 9);
      ctx.lineTo(sx, sy - 15);
      ctx.stroke();
    }

    for (let i = 0; i < blasts.length; i++) {
      const bl = blasts[i];
      if (bl.x < cam.x - 200 || bl.x > cam.x + cam.w + 200) continue;
      const a = bl.age / 0.6;
      const sx = bl.x - cam.x;
      const sy = bl.y - cam.y;
      const r = BLAST_R * (0.4 + 0.6 * a);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(255,230,150,' + (1 - a) + ')');
      g.addColorStop(0.5, 'rgba(255,120,30,' + (0.7 * (1 - a)) + ')');
      g.addColorStop(1, 'rgba(120,30,10,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }

  function radar() {
    const out = [];
    for (let i = 0; i < mines.length; i++) {
      out.push({ x: mines[i].x, y: mines[i].y, kind: 'mine', bad: true });
    }
    for (let i = 0; i < bombers.length; i++) {
      out.push({ x: bombers[i].x, y: bombers[i].y, kind: 'bomber', bad: true });
    }
    for (let i = 0; i < bombs.length; i++) {
      out.push({ x: bombs[i].x, y: bombs[i].y, kind: 'bomb', bad: true });
    }
    return out;
  }

  function clearNear(x, r) {
    let n = 0;
    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      if (Math.abs(m.x - x) < r) {
        SW.particles.burst('blast', m.x, m.y, 0.6);
        mines.splice(i, 1);
        n++;
      }
    }
    return n;
  }

  SW.hazards = { reset, update, draw, check, radar, clearNear };
})();