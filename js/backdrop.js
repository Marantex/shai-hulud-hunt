(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;
  const ROCK_F = 0.06;

  function hash(n) {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  }

  function baseOf(cam, f) {
    const ground = -cam.y;
    return cam.h * 0.5 * (1 - f) + (ground - 60) * f;
  }

  function horizonY(cam) {
    return baseOf(cam, ROCK_F) - 60;
  }

  function buildLayers(light) {
    return [
      { f: 0.06,
        h: (u) => 70 + 55 * Math.abs(Math.sin(u / 310)) + 28 * Math.abs(Math.sin(u / 97 + 1)) + 9 * Math.sin(u / 23),
        color: SW.mix(light.sandDark, light.skyHorizon, 0.55) },
      { f: 0.16,
        h: (u) => 34 + 26 * Math.sin(u / 400) + 14 * Math.sin(u / 170 + 2),
        color: SW.mix(light.sandDark, light.skyHorizon, 0.35) },
      { f: 0.34,
        h: (u) => 30 + 38 * Math.sin(u / 520 + 1) + 16 * Math.sin(u / 210),
        color: SW.mix(light.sandLight, light.skyHorizon, 0.25) }
    ];
  }

  function forEachCell(uMin, uMax, P, prob, fn) {
    for (let c = Math.floor(uMin / P) - 1; c <= Math.floor(uMax / P) + 1; c++) {
      if (hash(c) < prob) fn(c * P + P * (0.2 + 0.6 * hash(c + 11)), c);
    }
  }

  function drawOasis(ctx, cam, base, layer, u0, cell, color) {
    const f = layer.f;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = u0 + (i - 1) * 14;
      const sx = u - cam.x * f;
      const y = base - layer.h(u);
      const hgt = 40 + 15 * hash(cell * 7 + i);
      const bend = (hash(cell * 13 + i) - 0.5) * 16;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.quadraticCurveTo(sx + bend * 0.3, y - hgt * 0.6, sx + bend, y - hgt);
      ctx.stroke();
      const cx = sx + bend, cy = y - hgt;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const a = -Math.PI / 2 + (j - 2.5) * 0.5 + 0.08 * Math.sin(cam.t * 1.3 + j);
        const L = 16;
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + Math.cos(a - 0.45) * L * 0.55, cy + Math.sin(a - 0.45) * L * 0.55,
          cx + Math.cos(a) * L, cy + Math.sin(a) * L);
      }
      ctx.stroke();
    }
    // windtrap beside the palms
    const u = u0 + 40;
    const sx = u - cam.x * f;
    const y = base - layer.h(u);
    ctx.fillRect(sx - 3, y - 46, 6, 46);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ry = y - 10 - k * 10;
      ctx.moveTo(sx - 5, ry);
      ctx.lineTo(sx + 5, ry);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, y - 46, 6, Math.PI, 0);
    ctx.fill();
  }

  function drawHarvester(ctx, cam, base, layer, u0, color) {
    const sx = u0 - cam.x * layer.f;
    const y = base - layer.h(u0);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(sx - 16 + i * 11, y - 4, 4, 0, TWO_PI);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(sx - 23, y - 8);
    ctx.lineTo(sx + 23, y - 8);
    ctx.lineTo(sx + 18, y - 26);
    ctx.lineTo(sx - 18, y - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(sx - 15, y - 34, 14, 8);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 8, y - 26);
    ctx.lineTo(sx + 30, y - 46);
    ctx.stroke();
  }

  function drawFremen(ctx, cam, base, layer, u0, color) {
    const sx = u0 - cam.x * layer.f;
    const y = base - layer.h(u0);
    const s = Math.sin(cam.t * 4) * 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sx, y - 12);
    ctx.lineTo(sx + 4.5, y - 1);
    ctx.quadraticCurveTo(sx + s, y + 2, sx - 4.5, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, y - 11.5, 2.5, 0, TWO_PI);
    ctx.fill();
  }

  let flyTimer = 0;
  let flight = null;

  function update(dt, cam) {
    flyTimer += dt;
    if (flight) {
      flight.t += dt;
      if (flight.t >= 14) flight = null;
    } else if (flyTimer >= 38) {
      flyTimer = 0;
      flight = { t: 0, y: cam.h * (0.16 + 0.1 * Math.random()) };
    }
  }

  function drawWingPair(ctx, ax, flap, dir) {
    for (let s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.translate(ax, 0);
      ctx.rotate(s * (0.5 + flap));
      ctx.beginPath();
      ctx.ellipse(dir * 8, 0, 8, 1.5, 0, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawOrni(ctx, cam, light) {
    if (!flight) return;
    const x = cam.w + 100 - flight.t * ((cam.w + 200) / 14);
    const col = SW.mix(light.skyTop, '#000000', 0.45);
    const flap = Math.sin(cam.t * 28) * 0.6;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.translate(x, flight.y);
    drawWingPair(ctx, -5, flap, -1);
    drawWingPair(ctx, 5, -flap, 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 2.5, 0, 0, TWO_PI);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(16, -4);
    ctx.stroke();
    ctx.restore();
  }

  function drawLayer(ctx, cam, layer, idx) {
    const base = baseOf(cam, layer.f);
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    for (let sx = -10; sx <= cam.w + 10; sx += 8) {
      const u = sx + cam.x * layer.f;
      const y = base - layer.h(u);
      if (sx === -10) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.lineTo(cam.w + 10, cam.h);
    ctx.lineTo(-10, cam.h);
    ctx.closePath();
    ctx.fill();
    const sil = SW.mix(layer.color, '#000000', 0.35);
    const uMin = cam.x * layer.f - 120;
    const uMax = cam.w + cam.x * layer.f + 120;
    if (idx === 0) {
      forEachCell(uMin, uMax, 2600, 0.5, (u, c) => drawOasis(ctx, cam, base, layer, u, c, sil));
    } else if (idx === 1) {
      forEachCell(uMin, uMax, 5200, 0.45, (u) => drawHarvester(ctx, cam, base, layer, u, sil));
    } else {
      forEachCell(uMin, uMax, 3800, 0.5, (u) => drawFremen(ctx, cam, base, layer, u, sil));
    }
  }

  function drawHaze(ctx, cam, base, light) {
    const h = light.skyHorizon;
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    const top = base - 90, bottom = base + 40;
    const grad = ctx.createLinearGradient(0, top, 0, bottom);
    grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    grad.addColorStop(0.5, 'rgba(' + r + ',' + g + ',' + b + ',0.35)');
    grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, cam.w, bottom - top);
  }

  function draw(ctx, cam, light, storm) {
    drawOrni(ctx, cam, light);
    const layers = buildLayers(light);
    for (let i = 0; i < layers.length; i++) {
      drawLayer(ctx, cam, layers[i], i);
      if (i === 2) drawHaze(ctx, cam, baseOf(cam, layers[i].f), light);
    }
    if (storm > 0) {
      ctx.fillStyle = 'rgba(120,80,40,' + (0.45 * storm) + ')';
      ctx.fillRect(0, 0, cam.w, cam.h);
    }
  }

  SW.backdrop = { update, draw, horizonY };
})();