(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const DAY = 160;
  const TWO_PI = Math.PI * 2;

  // [phase, skyTop, skyHorizon, sandLight, sandDark, ambient]
  const KEYS = [
    [0.00, '#1b2240', '#e8956a', '#c98d5c', '#7a4a2e', 0.60],
    [0.12, '#6fa9d6', '#f3d6a4', '#e8b878', '#a8703e', 0.90],
    [0.30, '#3f8fd8', '#f6e2b8', '#f2c486', '#b9793f', 1.00],
    [0.47, '#6a3b5c', '#ff7a3d', '#d98a52', '#7c3f26', 0.78],
    [0.56, '#241a3a', '#8a3f45', '#8a5a48', '#3e2430', 0.45],
    [0.66, '#070b1c', '#1c2547', '#5a5f80', '#262a44', 0.30],
    [0.92, '#070b1c', '#1c2547', '#5a5f80', '#262a44', 0.30],
    [1.00, '#1b2240', '#e8956a', '#c98d5c', '#7a4a2e', 0.60]
  ];

  const hexCache = {};

  function parseHex(hex) {
    let c = hexCache[hex];
    if (!c) {
      c = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
      hexCache[hex] = c;
    }
    return c;
  }

  function channelHex(v) {
    v = Math.max(0, Math.min(255, Math.round(v)));
    return (v < 16 ? '0' : '') + v.toString(16);
  }

  function mix(c1, c2, t) {
    t = Math.max(0, Math.min(1, t));
    const a = parseHex(c1);
    const b = parseHex(c2);
    return '#' + channelHex(a[0] + (b[0] - a[0]) * t) +
      channelHex(a[1] + (b[1] - a[1]) * t) +
      channelHex(a[2] + (b[2] - a[2]) * t);
  }
  SW.mix = mix;

  function smooth(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  function nightAmount(phase) {
    if (phase < 0.52) return 0;
    if (phase < 0.64) return smooth((phase - 0.52) / 0.12);
    if (phase < 0.9) return 1;
    if (phase < 0.99) return 1 - smooth((phase - 0.9) / 0.09);
    return 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const stars = [];
  (function buildStars() {
    const rnd = mulberry32(7);
    for (let i = 0; i < 180; i++) {
      stars.push({ x: rnd(), y: rnd() * 0.7, r: 0.6 + rnd() * 1.2 });
    }
  })();

  const light = {
    phase: 0,
    night: 0,
    mirage: 0,
    skyTop: '#1b2240',
    skyHorizon: '#e8956a',
    sandLight: '#c98d5c',
    sandDark: '#7a4a2e',
    ambient: 0.6,
    sunX: 0,
    sunY: 0,
    sunVisible: false
  };

  let time = 0;
  let clock = null;
  let cur = 0.08;
  let glowT = 0;
  const meteors = [];
  let meteorT = 0;
  let sunU = 0;

  function setClock(c) {
    clock = (c === null || c === undefined) ? null : c;
  }

  function update(dt) {
    time += dt;
    const target = clock === null ? (time / DAY + 0.08) % 1 : (clock + 0.08) % 1;
    let diff = target - cur;
    diff -= Math.round(diff);
    cur = dt > 0 ? cur + diff * Math.min(1, dt * 1.5) : target;
    cur = ((cur % 1) + 1) % 1;
    const phase = cur;
    light.phase = phase;
    light.night = nightAmount(phase);
    light.mirage = Math.max(0, 1 - Math.abs(phase - 0.3) / 0.14);

    let i = 0;
    while (i < KEYS.length - 2 && phase > KEYS[i + 1][0]) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const t = smooth((phase - a[0]) / (b[0] - a[0]));
    light.skyTop = mix(a[1], b[1], t);
    light.skyHorizon = mix(a[2], b[2], t);
    light.sandLight = mix(a[3], b[3], t);
    light.sandDark = mix(a[4], b[4], t);
    light.ambient = a[5] + (b[5] - a[5]) * t;

    sunU = (phase - 0.01) / 0.54;

    glowT = Math.max(0, 1 - Math.abs(phase - 0.53) / 0.07, 1 - Math.abs(phase - 0.97) / 0.05);

    meteorT -= dt;
    if (light.night > 0.5 && meteorT <= 0) {
      meteorT = 2 + Math.random() * 5;
      meteors.push({
        x: 0.15 + Math.random() * 0.8,
        y: 0.04 + Math.random() * 0.3,
        vx: -(0.35 + Math.random() * 0.25),
        vy: 0.12 + Math.random() * 0.1,
        life: 1
      });
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt * 1.4;
      if (m.life <= 0) meteors.splice(i, 1);
    }
  }

  function drawSun(ctx, cam) {
    light.sunVisible = light.phase >= 0.01 && light.phase <= 0.55;
    if (!light.sunVisible) return;
    light.sunX = cam.w * (0.1 + 0.8 * sunU);
    light.sunY = cam.h * (0.62 - 0.5 * Math.sin(sunU * Math.PI));
    const sunset = Math.min(1, Math.abs(sunU - 0.5) * 2) ** 3;
    const glow = ctx.createRadialGradient(light.sunX, light.sunY, 0, light.sunX, light.sunY, 140);
    glow.addColorStop(0, 'rgba(255,220,150,0.55)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(light.sunX, light.sunY, 140, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = mix('#fff4d6', '#ff7a3d', sunset);
    ctx.beginPath();
    ctx.arc(light.sunX, light.sunY, 26, 0, TWO_PI);
    ctx.fill();
  }

  function drawMoons(ctx, cam) {
    const mx = cam.w * 0.72;
    const my = cam.h * 0.2;
    let glow = ctx.createRadialGradient(mx, my, 0, mx, my, 90);
    glow.addColorStop(0, 'rgba(239,230,210,0.25)');
    glow.addColorStop(1, 'rgba(239,230,210,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 90, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#efe6d2';
    ctx.beginPath();
    ctx.arc(mx, my, 34, 0, TWO_PI);
    ctx.fill();

    // Muad'Dib (desert jerboa) silhouette on the big moon
    ctx.fillStyle = 'rgba(120,105,85,0.55)';
    ctx.beginPath();
    ctx.ellipse(mx - 4, my + 6, 11, 7, -0.3, 0, TWO_PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 8, my - 2, 5, 0, TWO_PI);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mx + 11, my - 9, 2, 5, 0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,105,85,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 14, my + 10);
    ctx.quadraticCurveTo(mx - 26, my + 2, mx - 30, my - 8);
    ctx.stroke();

    const sx = cam.w * 0.84;
    const sy = cam.h * 0.12;
    glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 40);
    glow.addColorStop(0, 'rgba(188,214,255,0.25)');
    glow.addColorStop(1, 'rgba(188,214,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 40, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#bcd6ff';
    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, TWO_PI);
    ctx.fill();
  }

  function draw(ctx, cam, storm) {
    const sky = ctx.createLinearGradient(0, 0, 0, cam.h);
    sky.addColorStop(0, light.skyTop);
    sky.addColorStop(0.75, light.skyHorizon);
    sky.addColorStop(1, light.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cam.w, cam.h);

    if (light.night > 0.02) {
      ctx.fillStyle = '#fff8e8';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = light.night * (0.55 + 0.45 * Math.sin(cam.t * (1 + i % 5) + i));
        if (a <= 0) continue;
        ctx.globalAlpha = a;
        ctx.fillRect(s.x * cam.w - s.r * 0.5, s.y * cam.h - s.r * 0.5, s.r, s.r);
      }
      ctx.globalAlpha = 1;
    }

    if (meteors.length > 0) {
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        const x = m.x * cam.w;
        const y = m.y * cam.h;
        const tx = x - m.vx * cam.w * 0.18;
        const ty = y - m.vy * cam.h * 0.18;
        const a = m.life * light.night;
        const tail = ctx.createLinearGradient(x, y, tx, ty);
        tail.addColorStop(0, 'rgba(255,250,235,' + a + ')');
        tail.addColorStop(1, 'rgba(255,250,235,0)');
        ctx.strokeStyle = tail;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    drawSun(ctx, cam);

    if (glowT > 0.01) {
      ctx.save();
      const glow = ctx.createLinearGradient(0, cam.h * 0.3, 0, cam.h * 0.78);
      glow.addColorStop(0, 'rgba(255,140,60,0)');
      glow.addColorStop(0.65, 'rgba(255,150,70,' + (0.32 * glowT) + ')');
      glow.addColorStop(1, 'rgba(255,190,110,' + (0.18 * glowT) + ')');
      ctx.fillStyle = glow;
      ctx.fillRect(0, cam.h * 0.3, cam.w, cam.h * 0.48);
      ctx.restore();
    }

    if (light.night > 0.02) {
      ctx.save();
      ctx.globalAlpha = light.night;
      drawMoons(ctx, cam);
      ctx.restore();
    }

    if (storm > 0) {
      ctx.fillStyle = 'rgba(92,58,30,' + (0.6 * storm) + ')';
      ctx.fillRect(0, 0, cam.w, cam.h);
    }
  }

  SW.sky = { update, draw, light, setClock };
  update(0);
})();