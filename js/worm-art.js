(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  function bez(p0x, p0y, cx, cy, p1x, p1y, u) {
    const v = 1 - u;
    return {
      x: v * v * p0x + 2 * v * u * cx + u * u * p1x,
      y: v * v * p0y + 2 * v * u * cy + u * u * p1y
    };
  }

  function strokePoly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }

  // Leaf-shaped mouth petal rooted at F along (vx,vy); teeth row on the edge given by `side`
  function drawPetal(ctx, Fx, Fy, vx, vy, L, w, base, side) {
    const qx = -vy, qy = vx;
    const hw = w * 0.5;
    const b1x = Fx + qx * hw, b1y = Fy + qy * hw;
    const b2x = Fx - qx * hw, b2y = Fy - qy * hw;
    const tx = Fx + vx * L, ty = Fy + vy * L;
    const c1x = Fx + vx * L * 0.55 + qx * w * 0.45, c1y = Fy + vy * L * 0.55 + qy * w * 0.45;
    const c2x = Fx + vx * L * 0.55 - qx * w * 0.45, c2y = Fy + vy * L * 0.55 - qy * w * 0.45;
    ctx.beginPath();
    ctx.moveTo(b1x, b1y);
    ctx.quadraticCurveTo(c1x, c1y, tx, ty);
    ctx.quadraticCurveTo(c2x, c2y, b2x, b2y);
    ctx.closePath();
    ctx.fillStyle = base;
    ctx.fill();
    ctx.strokeStyle = 'rgba(35,20,8,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // translucent tint on the throat-facing half — fleshy inner side
    ctx.beginPath();
    ctx.moveTo(Fx, Fy);
    if (side > 0) {
      ctx.lineTo(b1x, b1y);
      ctx.quadraticCurveTo(c1x, c1y, tx, ty);
    } else {
      ctx.lineTo(b2x, b2y);
      ctx.quadraticCurveTo(c2x, c2y, tx, ty);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(120,30,10,0.35)';
    ctx.fill();
    ctx.lineWidth = 1;
    for (let j = 0; j < 3; j++) {
      const u = 0.35 + j * 0.2;
      const s1 = bez(b1x, b1y, c1x, c1y, tx, ty, u);
      const s2 = bez(tx, ty, c2x, c2y, b2x, b2y, u);
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.lineTo(s2.x, s2.y);
      ctx.stroke();
    }
    ctx.fillStyle = '#f4ead2';
    const tb = w * 0.05, th = w * 0.14;
    for (let j = 0; j < 8; j++) {
      const u = 0.15 + j * 0.1;
      const e = side > 0 ? bez(b1x, b1y, c1x, c1y, tx, ty, u)
        : bez(tx, ty, c2x, c2y, b2x, b2y, u);
      const e2 = side > 0 ? bez(b1x, b1y, c1x, c1y, tx, ty, Math.min(1, u + 0.03))
        : bez(tx, ty, c2x, c2y, b2x, b2y, Math.min(1, u + 0.03));
      let ex = e2.x - e.x, ey = e2.y - e.y;
      const el = Math.hypot(ex, ey) || 1;
      ex /= el; ey /= el;
      let nx = -ey, ny = ex;
      const ox = qx * side, oy = qy * side;
      if (nx * ox + ny * oy < 0) { nx = -nx; ny = -ny; }
      ctx.beginPath();
      ctx.moveTo(e.x + ex * tb, e.y + ey * tb);
      ctx.lineTo(e.x - ex * tb, e.y - ey * tb);
      ctx.lineTo(e.x + nx * th, e.y + ny * th);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWorm(ctx, cam, worm, light, opts) {
    const segs = worm.segs, N = segs.length, t = opts.time;
    const base = SW.mix(SW.mix('#8a6a3e', light.sandDark, 0.35), '#000000', 0.55 * (1 - light.ambient));
    const P = [], R = [], DIR = [], NOR = [], TOP = [], BOT = [];
    for (let i = 0; i < N; i++) {
      P.push({ x: segs[i].x - cam.x, y: segs[i].y - cam.y });
      R.push(44 * (1 - 0.72 * Math.pow(i / (N - 1), 1.2)));
    }
    for (let i = 0; i < N; i++) {
      const a = segs[Math.min(i + 1, N - 1)], b = segs[Math.max(i - 1, 0)];
      let dx = b.x - a.x, dy = b.y - a.y;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l; dy /= l;
      DIR.push({ x: dx, y: dy });
      NOR.push({ x: -dy, y: dx });
      TOP.push({ x: P[i].x + dy * R[i], y: P[i].y - dx * R[i] });
      BOT.push({ x: P[i].x - dy * R[i], y: P[i].y + dx * R[i] });
    }

    function traceBody() {
      const loop = TOP.concat(BOT.slice().reverse());
      const n = loop.length;
      ctx.beginPath();
      ctx.moveTo((loop[n - 1].x + loop[0].x) / 2, (loop[n - 1].y + loop[0].y) / 2);
      for (let i = 0; i < n; i++) {
        const p = loop[i], q = loop[(i + 1) % n];
        ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
      }
      ctx.closePath();
    }

    ctx.save();
    ctx.globalAlpha = opts.alpha;
    traceBody();
    ctx.fillStyle = base;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const hi = [], sh = [];
    for (let i = 0; i < N; i++) {
      hi.push({ x: P[i].x - NOR[i].x * R[i] * 0.45, y: P[i].y - NOR[i].y * R[i] * 0.45 });
      sh.push({ x: P[i].x + NOR[i].x * R[i] * 0.6, y: P[i].y + NOR[i].y * R[i] * 0.6 });
    }
    ctx.strokeStyle = SW.mix(base, '#ffe2a8', 0.45);
    ctx.lineWidth = 10;
    ctx.globalAlpha = opts.alpha * 0.35;
    strokePoly(ctx, hi);
    ctx.strokeStyle = SW.mix(base, '#000000', 0.5);
    ctx.lineWidth = 12;
    ctx.globalAlpha = opts.alpha * 0.4;
    strokePoly(ctx, sh);

    ctx.strokeStyle = '#ffcf7a';
    ctx.lineWidth = 4;
    for (let i = 0; i < N - 1; i++) {
      ctx.globalAlpha = opts.alpha * 0.25 * (0.5 + 0.5 * Math.sin(t * 2 - i * 0.5));
      ctx.beginPath();
      ctx.moveTo(P[i].x - NOR[i].x * R[i] * 0.2, P[i].y - NOR[i].y * R[i] * 0.2);
      ctx.lineTo(P[i + 1].x - NOR[i + 1].x * R[i + 1] * 0.2, P[i + 1].y - NOR[i + 1].y * R[i + 1] * 0.2);
      ctx.stroke();
    }

    for (let i = 1; i < N - 1; i++) {
      const cx = P[i].x + DIR[i].x * R[i] * 0.45;
      const cy = P[i].y + DIR[i].y * R[i] * 0.45;
      ctx.globalAlpha = opts.alpha;
      ctx.strokeStyle = 'rgba(35,20,8,0.6)';
      ctx.lineWidth = Math.max(1, R[i] * 0.09);
      ctx.beginPath();
      ctx.moveTo(TOP[i].x, TOP[i].y);
      ctx.quadraticCurveTo(cx, cy, BOT[i].x, BOT[i].y);
      ctx.stroke();
      ctx.globalAlpha = opts.alpha * 0.5;
      ctx.strokeStyle = SW.mix(base, '#ffe2a8', 0.3);
      ctx.lineWidth = 1;
      const ox = -DIR[i].x * 3, oy = -DIR[i].y * 3;
      ctx.beginPath();
      ctx.moveTo(TOP[i].x + ox, TOP[i].y + oy);
      ctx.quadraticCurveTo(cx + ox, cy + oy, BOT[i].x + ox, BOT[i].y + oy);
      ctx.stroke();
    }

    ctx.strokeStyle = light.sandLight;
    ctx.lineWidth = 2;
    for (let i = 0; i < N; i += 3) {
      const fx = P[i].x - NOR[i].x * R[i] * 0.6;
      const fy = P[i].y - NOR[i].y * R[i] * 0.6;
      const fr = R[i] * 0.5, ba = i * 0.9;
      ctx.globalAlpha = opts.alpha * 0.35;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, ba, ba + 1.1);
      ctx.moveTo(fx + Math.cos(ba + 1.7) * fr, fy + Math.sin(ba + 1.7) * fr);
      ctx.arc(fx, fy, fr, ba + 1.7, ba + 2.6);
      ctx.stroke();
    }
    ctx.restore();

    const ang = worm.angle;
    const d0x = Math.cos(ang), d0y = Math.sin(ang);
    const n0x = -d0y, n0y = d0x;
    const r0 = R[0], m = worm.mouth;
    const Hx = P[0].x, Hy = P[0].y;
    const Fx = Hx + d0x * r0 * 0.7, Fy = Hy + d0y * r0 * 0.7;

    ctx.globalAlpha = opts.alpha;
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(Hx, Hy, r0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(35,20,8,0.5)';
    ctx.lineWidth = 2;
    const back = ang + Math.PI;
    const ringR = [0.55, 0.8, 1];
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(Fx, Fy, r0 * ringR[k], back - 1.1, back + 1.1);
      ctx.stroke();
    }

    const L = r0 * 1.7, o = 0.2 + 1.3 * m;
    const wBase = r0 * 1.0;
    const cosO = Math.cos(o), sinO = Math.sin(o);
    const uvx = d0x * cosO + d0y * sinO, uvy = -d0x * sinO + d0y * cosO;
    const lvx = d0x * cosO - d0y * sinO, lvy = d0x * sinO + d0y * cosO;

    drawPetal(ctx, Fx, Fy, d0x, d0y, L * (1 - 0.85 * m), wBase * 1.2, base, 1);
    const lside = lvx * d0y - lvy * d0x > 0 ? 1 : -1;
    drawPetal(ctx, Fx, Fy, lvx, lvy, L, wBase, base, lside);

    const Gx = Fx + d0x * r0 * 0.3 * m, Gy = Fy + d0y * r0 * 0.3 * m;

    if (m > 0.04) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = opts.alpha;
      const lg = ctx.createRadialGradient(Gx, Gy, 0, Gx, Gy, r0 * 2.4 * m);
      lg.addColorStop(0, 'rgba(255,140,50,0.55)');
      lg.addColorStop(0.5, 'rgba(255,90,20,0.18)');
      lg.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(Gx, Gy, r0 * 2.4 * m, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = opts.alpha * (0.75 + 0.25 * Math.sin(t * 9));
      const g = ctx.createRadialGradient(Gx, Gy, 0, Gx, Gy, r0 * 1.2 * m);
      g.addColorStop(0, '#fff6c8');
      g.addColorStop(0.2, '#ffb347');
      g.addColorStop(0.45, '#ff5a14');
      g.addColorStop(0.75, '#8a1a04');
      g.addColorStop(1, '#1a0602');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(Gx, Gy, r0 * 0.6 * m, r0 * 1.2 * m, ang, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      for (let k = 0; k < 4; k++) {
        const s = 1 - k * 0.2;
        ctx.globalAlpha = opts.alpha * (0.95 - k * 0.18);
        ctx.fillStyle = SW.mix('#f4ead2', '#ffb347', k * 0.25);
        for (let j = 0; j < 20; j++) {
          const th = (j / 20) * TWO_PI;
          const ct = Math.cos(th), st = Math.sin(th);
          const ex = Gx + (d0x * ct * 0.6 + n0x * st * 1.2) * r0 * m * s;
          const ey = Gy + (d0y * ct * 0.6 + n0y * st * 1.2) * r0 * m * s;
          const ax = ex - Gx, ay = ey - Gy;
          const al = Math.hypot(ax, ay) || 1;
          const px = (-ay / al) * r0 * 0.06, py = (ax / al) * r0 * 0.06;
          ctx.beginPath();
          ctx.moveTo(ex + px, ey + py);
          ctx.lineTo(ex - px, ey - py);
          ctx.lineTo(Gx + ax * 0.7, Gy + ay * 0.7);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    ctx.globalAlpha = opts.alpha;
    const uside = uvx * d0y - uvy * d0x > 0 ? 1 : -1;
    drawPetal(ctx, Fx, Fy, uvx, uvy, L, wBase, base, uside);

    if (opts.rider && N > 6) {
      const n5 = NOR[5], d5 = DIR[5];
      const rx = TOP[5].x, ry = TOP[5].y;
      ctx.strokeStyle = '#24160c';
      ctx.fillStyle = '#24160c';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - n5.x * 11, ry - n5.y * 11);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx - n5.x * 12.5, ry - n5.y * 12.5, 2.6, 0, TWO_PI);
      ctx.fill();
      const fl = Math.sin(t * 11) * 3;
      const sx = rx - n5.x * 9, sy = ry - n5.y * 9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - d5.x * 9 + n5.x * 3, sy - d5.y * 9 + n5.y * 3);
      ctx.lineTo(sx - d5.x * 6 - n5.x * (2 - fl), sy - d5.y * 6 - n5.y * (2 - fl));
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(TOP[4].x, TOP[4].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  SW.drawWorm = drawWorm;
})();