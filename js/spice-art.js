(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  // deterministic 0..1 from a number; shape depends only on phase, no Math.random()
  function h(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function granule(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x - r * 0.3, y - r * 0.3, r * 1.2);
    g.addColorStop(0, '#fff0b0');
    g.addColorStop(0.45, '#ffb347');
    g.addColorStop(1, '#c4561c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.fill();
  }

  function pocket(ctx, sx, sy, r, t, phase) {
    ctx.save();

    ctx.beginPath();
    ctx.ellipse(sx, sy + r * 0.15, r * 1.25, r * 0.85, 0, 0, TWO_PI);
    ctx.fillStyle = 'rgba(110,42,14,0.55)';
    ctx.fill();

    // far granules first, near ones on top
    for (let k = 6; k >= 0; k--) {
      const a = phase + k * 2.39996;
      const d = r * 0.62 * Math.sqrt((k + 0.5) / 7);
      const gx = sx + Math.cos(a) * d;
      const gy = sy + Math.sin(a) * d * 0.75;
      const gr = r * (0.3 + 0.16 * h(phase * 10 + k));
      granule(ctx, gx, gy, gr);
    }

    for (let k = 0; k < 3; k++) {
      const b = t * 1.6 + phase + k * 2.094;
      const ex = sx + Math.cos(b) * r * 1.45;
      const ey = sy + Math.sin(b) * r * 0.75;
      const bright = 0.5 + 0.5 * Math.sin(t * 5 + k * 1.7 + phase);
      ctx.beginPath();
      ctx.arc(ex, ey, 1.6, 0, TWO_PI);
      ctx.fillStyle = 'rgba(255,240,176,' + bright + ')';
      ctx.fill();
    }

    ctx.restore();
  }

  function hoard(ctx, sx, sy, r, t, phase) {
    ctx.save();
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.4 + phase);

    ctx.beginPath();
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * TWO_PI;
      const rad = r * (0.95 + 0.3 * h(phase * 7 + k));
      const px = sx + Math.cos(a) * rad;
      const py = sy + Math.sin(a) * rad * 0.72;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#4a2412';
    ctx.fill();
    ctx.strokeStyle = '#24100a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const crackDist = [0.25, 0.55, 0.9];
    for (let k = 0; k < 6; k++) {
      const a = phase + k * TWO_PI / 6 + 0.3 * h(k + phase);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      for (let j = 0; j < 3; j++) {
        const dir = a + (h(k * 3 + j) - 0.5) * 0.6;
        const dist = r * crackDist[j];
        ctx.lineTo(sx + Math.cos(dir) * dist, sy + Math.sin(dir) * dist * 0.72);
      }
      ctx.strokeStyle = 'rgba(255,140,40,' + (0.35 * pulse) + ')';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,225,140,' + (0.9 * pulse) + ')';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // granule mound on top, far granules first
    for (let k = 13; k >= 0; k--) {
      const a = phase + k * 2.39996;
      const d = r * 0.55 * Math.sqrt((k + 0.5) / 14);
      const gx = sx + Math.cos(a) * d;
      const gy = sy - r * 0.12 + Math.sin(a) * d * 0.6;
      const gr = r * (0.13 + 0.07 * h(phase * 5 + k));
      granule(ctx, gx, gy, gr);
    }

    for (let k = 0; k < 7; k++) {
      const u = (t * 0.45 + h(k + phase)) % 1;
      const dx = sx + (h(k * 2 + phase) - 0.5) * r * 1.6 + Math.sin(t * 2 + k) * 4;
      const dy = sy - r * 0.3 - u * r * 2.2;
      const alpha = (1 - u) * 0.9;
      const dr = 1.2 + 1.3 * (1 - u);
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, TWO_PI);
      ctx.fillStyle = (k === 2 || k === 5)
        ? 'rgba(140,210,255,' + alpha + ')'
        : 'rgba(255,214,120,' + alpha + ')';
      ctx.fill();
    }

    ctx.restore();
  }

  SW.spiceArt = { pocket: pocket, hoard: hoard };
})();