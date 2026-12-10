(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  function halo(ctx, r, stops) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fill();
  }

  function hexPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * TWO_PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function bone(ctx, x, y, t) {
    ctx.save();
    const bob = Math.sin(t * 2) * 3;
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    ctx.translate(x, y + bob);

    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, 46 * pulse, [
      [0, 'rgba(255,236,190,0.55)'],
      [1, 'rgba(255,236,190,0)']
    ]);
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.rotate(-0.5 + Math.sin(t * 1.3) * 0.15);

    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 18, 30, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = '#efe2c4';
    ctx.lineWidth = 9;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 18, 30, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 3;
    ctx.stroke();

    const crackAngles = [-0.72, -0.5, -0.28];
    ctx.strokeStyle = '#9c8660';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const a = crackAngles[i] * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(ca * 25, 18 + sa * 25);
      ctx.lineTo(ca * 30 - sa * 2, 18 + sa * 30 + ca * 2);
      ctx.lineTo(ca * 35, 18 + sa * 35);
      ctx.stroke();
    }

    const endAngles = [-Math.PI * 0.85, -Math.PI * 0.15];
    for (let i = 0; i < 2; i++) {
      const ex = Math.cos(endAngles[i]) * 30;
      const ey = 18 + Math.sin(endAngles[i]) * 30;
      ctx.beginPath();
      ctx.arc(ex, ey, 7, 0, TWO_PI);
      ctx.fillStyle = '#e6d5b0';
      ctx.fill();
      ctx.strokeStyle = '#b8a27a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 4; i++) {
      const a = t * 1.5 + i * TWO_PI / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 34, Math.sin(a) * 34, 2, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }

  function frenzy(ctx, x, y, t) {
    ctx.save();
    const bob = Math.sin(t * 2) * 3;
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    ctx.translate(x, y + bob);

    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, 52 * pulse, [
      [0, 'rgba(255,120,30,0.7)'],
      [0.5, 'rgba(255,60,20,0.25)'],
      [1, 'rgba(255,60,20,0)']
    ]);

    ctx.strokeStyle = 'rgba(255,190,90,0.5)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = t * 0.8 + i * TWO_PI / 8;
      const len = 40 + 8 * Math.sin(t * 6 + i);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';

    const grains = [[0, 0, 10], [-11, -4, 7], [10, -6, 8], [-6, 9, 7], [8, 8, 6], [0, -12, 6], [-13, 6, 5]];
    for (let i = 0; i < grains.length; i++) {
      const gx = grains[i][0];
      const gy = grains[i][1];
      const gr = grains[i][2];
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, '#ffe08a');
      g.addColorStop(1, '#e0541a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, TWO_PI);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff4d0';
    ctx.beginPath();
    ctx.arc(0, 0, 5 * pulse, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  function shield(ctx, x, y, t) {
    ctx.save();
    const bob = Math.sin(t * 2) * 3;
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    ctx.translate(x, y + bob);

    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, 44 * pulse, [
      [0, 'rgba(120,220,255,0.45)'],
      [1, 'rgba(120,220,255,0)']
    ]);
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.rotate(t * 0.6);

    hexPath(ctx, 22);
    const g = ctx.createLinearGradient(0, -22, 0, 22);
    g.addColorStop(0, 'rgba(200,245,255,0.85)');
    g.addColorStop(1, 'rgba(60,150,200,0.85)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 2;
    ctx.stroke();

    hexPath(ctx, 11);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const a = (i * 2) * TWO_PI / 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(-7, -9, 7, 3, -0.6, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  function tremor(ctx, x, y, t) {
    ctx.save();
    const bob = Math.sin(t * 2) * 3;
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    ctx.translate(x, y + bob);

    const radii = [22, 19, 21, 18, 22, 20, 19];
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = i * TWO_PI / 7 - Math.PI / 2;
      const px = Math.cos(a) * radii[i];
      const py = Math.sin(a) * radii[i];
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#4a3a2c';
    ctx.fill();
    ctx.strokeStyle = '#2a2018';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ffcf6a';
    ctx.lineWidth = 2;
    const runeRadii = [5, 9, 13];
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 2, runeRadii[i], Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();

    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.8) + i / 3) % 1;
      const r = 22 + 38 * k;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TWO_PI);
      ctx.strokeStyle = 'rgba(255,200,110,' + (0.5 * (1 - k)) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function shock(ctx, x, y, t) {
    ctx.save();
    const bob = Math.sin(t * 2) * 3;
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    ctx.translate(x, y + bob);

    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, 48 * pulse, [
      [0, 'rgba(170,200,255,0.7)'],
      [1, 'rgba(170,200,255,0)']
    ]);

    ctx.strokeStyle = 'rgba(200,220,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + 3 * Math.sin(t * 8), 0, TWO_PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(200,220,255,0.9)';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    for (let i = 0; i < 5; i++) {
      const a = i * TWO_PI / 5 + t * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ctx.beginPath();
      for (let j = 0; j <= 4; j++) {
        const d = 16 + j * 8.5;
        const off = Math.sin(t * 40 + i * 7 + j * 3) * 5;
        const px = ca * d - sa * off;
        const py = sa * d + ca * off;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#9ab8ff');
    g.addColorStop(1, '#3a58c8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  SW.pickupArt = { bone, frenzy, shield, tremor, shock };
})();