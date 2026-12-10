(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const POOL = 1600, TWO_PI = Math.PI * 2;
  const pool = [];
  for (let i = 0; i < POOL; i++) pool.push({ on: false, kind: '', x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', ph: 0 });
  let cursor = 0;
  let glintFlip = 0;
  const trail = [];

  function spawn(kind, x, y, vx, vy, max, size, color) {
    for (let n = 0; n < POOL; n++) {
      const i = (cursor + n) % POOL, p = pool[i];
      if (p.on) continue;
      cursor = (i + 1) % POOL;
      p.on = true; p.kind = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = 0;
      p.max = max; p.size = size; p.color = color;
      return p;
    }
    return null;
  }

  function sandUp(x, y, count, spread, sMin, sVar) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() * 2 - 1) * spread;
      const s = sMin + Math.random() * sVar;
      spawn('sand', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.5 + Math.random() * 0.7, 1.5 + Math.random() * 2, '#d9a866');
    }
  }
  function dustPuff(x, y, count, spread, sMax, size) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() * 2 - 1) * spread;
      const s = Math.random() * sMax;
      spawn('dust', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.8 + Math.random() * 0.6, size, '');
    }
  }
  function sparks(x, y, count, sMin, sVar) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TWO_PI;
      const s = sMin + Math.random() * sVar;
      spawn('spark', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.25, 1, '#cfe8ff');
    }
  }
  function spawnWisp(x, y, wind) {
    const p = spawn('wisp', x + (Math.random() - 0.5) * 30, y - Math.random() * 10,
      wind * (0.6 + Math.random() * 0.6), -8 - Math.random() * 28,
      1.6 + Math.random(), 0.8 + Math.random() * 1.4, 'rgb(236,200,140)');
    if (p) p.ph = Math.random() * 6.28;
  }

  function burst(kind, x, y, power) {
    power = Math.max(0, Math.min(1, power || 0));
    if (kind === 'splash') {
      sandUp(x, y, Math.round(20 + 50 * power), 1.1, 200, 600 * (0.4 + power));
      dustPuff(x, y, Math.round(4 + 6 * power), 0.9, 90, 12);
      if (power > 0.5) sparks(x, y, 8, 400, 0);
    } else if (kind === 'dust') {
      dustPuff(x, y, 14, Math.PI / 2, 160, 20);
    } else if (kind === 'spice') {
      for (let i = 0; i < 14; i++) {
        glintFlip = 1 - glintFlip;
        spawn('glint', x, y, (Math.random() * 2 - 1) * 160, -60, 0.5 + Math.random() * 0.4, 2.5, glintFlip ? '#ffb347' : '#8fd0ff');
      }
    } else if (kind === 'thump') {
      sandUp(x, y, 24, 0.6, 160, 420);
      dustPuff(x, y, 6, 0.9, 80, 12);
    } else if (kind === 'spark') {
      sparks(x, y, 10, 260, 160);
    } else if (kind === 'blood') {
      const bloodColors = ['#8a0d0d', '#b3161b', '#6e0a0a'];
      for (let i = 0; i < 28; i++) {
        const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.3;
        const s = 120 + Math.random() * 300;
        spawn('sand', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.6 + Math.random() * 0.5,
          2 + Math.random() * 2.5, bloodColors[Math.floor(Math.random() * 3)]);
      }
      for (let i = 0; i < 5; i++) {
        spawn('mist', x, y, (Math.random() * 2 - 1) * 60, -20 - Math.random() * 40,
          0.7 + Math.random() * 0.4, 14 + Math.random() * 8, '');
      }
    } else if (kind === 'blast') {
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * TWO_PI;
        const s = 40 + Math.random() * 200;
        spawn('fire', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.45 + Math.random() * 0.3, 18 + Math.random() * 16, '');
      }
      for (let i = 0; i < 10; i++) {
        spawn('smoke', x + (Math.random() - 0.5) * 40, y - Math.random() * 20,
          (Math.random() - 0.5) * 60, -40 - Math.random() * 60, 1.2 + Math.random() * 0.7, 16 + Math.random() * 10, '');
      }
      sparks(x, y, 18, 300, 250);
      const debrisColors = ['#3a3836', '#5a5550', '#2a2624'];
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.3;
        const s = 200 + Math.random() * 350;
        spawn('sand', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.6 + Math.random() * 0.5,
          3 + Math.random() * 3, debrisColors[Math.floor(Math.random() * 3)]);
      }
    }
  }

  function update(dt, cam, env) {
    const wind = env.wind || 0, storm = env.storm || 0;
    const damp = Math.exp(-1.5 * dt);
    for (let i = 0; i < POOL; i++) {
      const p = pool[i];
      if (!p.on) continue;
      p.life += dt;
      if (p.life >= p.max) { p.on = false; continue; }
      if (p.kind === 'sand') {
        p.vy += 900 * dt;
        p.vx += wind * 0.3 * dt;
      } else if (p.kind === 'dust') {
        p.vx *= damp; p.vy *= damp;
        p.size += 40 * dt;
      } else if (p.kind === 'wisp') {
        p.vy += Math.sin(p.ph + p.life * 5) * 40 * dt;
        p.vx += (wind * 0.9 - p.vx) * dt;
      } else if (p.kind === 'fire' || p.kind === 'smoke' || p.kind === 'mist') {
        p.vx *= damp; p.vy *= damp;
        if (p.kind === 'fire') {
          p.size += 60 * dt;
        } else if (p.kind === 'smoke') {
          p.size += 30 * dt;
          p.vy -= 25 * dt;
        } else {
          p.size += 20 * dt;
          p.vy += 60 * dt;
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    // y grows downward, so a crest has a smaller height than both neighbours
    const attempts = Math.round((25 + 160 * storm) * dt * 6);
    for (let i = 0; i < attempts; i++) {
      const wx = cam.x + Math.random() * cam.w;
      const h = SW.terrain.height(wx);
      if (Math.abs(SW.terrain.slope(wx)) < 0.12 && h < SW.terrain.height(wx - 40) && h < SW.terrain.height(wx + 40)) {
        spawnWisp(wx, h, wind);
      }
    }
    if (storm > 0.3) {
      for (let i = 0; i < attempts; i++) {
        spawnWisp(cam.x + Math.random() * cam.w, cam.y + Math.random() * cam.h, wind);
      }
    }
    const tdamp = Math.exp(-0.35 * dt);
    for (let i = 0; i < trail.length; i++) trail[i].amp *= tdamp;
    while (trail.length && (trail[0].amp < 0.5 || trail[0].x < cam.x - 60)) trail.shift();
  }

  function addTrail(x, amp) {
    const last = trail[trail.length - 1];
    if (last && x - last.x < 12) {
      if (amp > last.amp) last.amp = amp;
      return;
    }
    trail.push({ x: x, amp: amp });
  }

  function trailPiece(ctx, cam, from, to) {
    const h = SW.terrain.height;
    ctx.beginPath();
    ctx.moveTo(trail[from].x - cam.x, h(trail[from].x) - trail[from].amp - cam.y);
    for (let k = from + 1; k <= to; k++) ctx.lineTo(trail[k].x - cam.x, h(trail[k].x) - trail[k].amp - cam.y);
    for (let k = to; k >= from; k--) ctx.lineTo(trail[k].x - cam.x, h(trail[k].x) + 2 - cam.y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(trail[from].x - cam.x, h(trail[from].x) - trail[from].amp - cam.y);
    for (let k = from + 1; k <= to; k++) ctx.lineTo(trail[k].x - cam.x, h(trail[k].x) - trail[k].amp - cam.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawTrail(ctx, cam, light) {
    const n = trail.length;
    if (n < 2) return;
    ctx.fillStyle = SW.mix(light.sandLight, light.sandDark, 0.35);
    ctx.strokeStyle = SW.mix(light.sandLight, '#ffffff', 0.25);
    ctx.lineWidth = 2;
    let start = 0;
    for (let i = 0; i < n; i++) {
      if ((i < n - 1 && trail[i + 1].x - trail[i].x > 40) || i === n - 1) {
        if (i - start >= 1) trailPiece(ctx, cam, start, i);
        start = i + 1;
      }
    }
  }

  function drawWorld(ctx, cam) {
    let glints = false;
    for (let i = 0; i < POOL; i++) {
      const p = pool[i];
      if (!p.on) continue;
      const sx = p.x - cam.x, sy = p.y - cam.y;
      const fade = Math.max(0, 1 - p.life / p.max);
      if (p.kind === 'sand') {
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        ctx.fillRect(sx - p.size * 0.5, sy - p.size * 0.5, p.size, p.size);
      } else if (p.kind === 'wisp') {
        ctx.globalAlpha = Math.sin(Math.PI * p.life / p.max) * 0.5;
        ctx.fillStyle = p.color;
        ctx.fillRect(sx - p.size * 0.5, sy - p.size * 0.5, p.size, p.size);
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(196,150,96,' + (0.32 * fade) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.5, 0, TWO_PI);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#cfe8ff';
        ctx.lineWidth = 1.5;
        const len = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - p.vx / len * 8, sy - p.vy / len * 8);
        ctx.stroke();
      } else if (p.kind === 'glint') {
        glints = true;
      } else if (p.kind === 'fire') {
        const k = p.life / p.max;
        const col = k < 0.3 ? '255,240,170' : (k < 0.6 ? '255,140,40' : '120,50,20');
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(' + col + ',' + (0.85 * fade) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.5, 0, TWO_PI);
        ctx.fill();
      } else if (p.kind === 'smoke') {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(45,36,30,' + (0.45 * fade) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.5, 0, TWO_PI);
        ctx.fill();
      } else if (p.kind === 'mist') {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(140,15,15,' + (0.35 * fade) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.5, 0, TWO_PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (glints) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < POOL; i++) {
        const p = pool[i];
        if (!p.on || p.kind !== 'glint') continue;
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - cam.x - p.size * 0.5, p.y - cam.y - p.size * 0.5, p.size, p.size);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
  }

  function drawStorm(ctx, cam, storm) {
    if (storm <= 0.01) return;
    ctx.fillStyle = 'rgba(150,96,48,' + (0.5 * storm) + ')';
    ctx.fillRect(0, 0, cam.w, cam.h);
    const n = Math.round(260 * storm);
    ctx.strokeStyle = 'rgba(230,180,120,0.35)';
    for (let i = 0; i < n; i++) {
      const speed = 900 + (i % 7) * 140;
      const sx = ((i * 137.7 + cam.t * speed) % (cam.w + 300)) - 150;
      const sy = (i * 71.3 + cam.t * 120 * (1 + i % 3)) % cam.h;
      ctx.lineWidth = 1 + (i % 3) * 0.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 60 - (i % 5) * 20, sy + 10);
      ctx.stroke();
    }
  }

  function applyHaze(ctx, canvas, dpr, yTop, yBottom, strength, t) {
    if (strength <= 0.01) return;
    const y0 = Math.max(0, yTop), y1 = Math.min(canvas.height / dpr, yBottom);
    if (y1 - y0 < 3) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = y0; y < y1; y += 3) {
      const k = Math.sin(Math.PI * (y - y0) / (y1 - y0));
      const off = Math.sin(y * 0.18 + t * 3.2) * 2.2 * strength * k;
      ctx.drawImage(canvas, 0, y * dpr, canvas.width, 3 * dpr, off * dpr, y * dpr, canvas.width, 3 * dpr);
    }
    ctx.restore();
  }

  function reset() {
    trail.length = 0;
    for (let i = 0; i < POOL; i++) pool[i].on = false;
  }

  SW.particles = { reset, update, burst, addTrail, drawTrail, drawWorld, drawStorm, applyHaze };
})();