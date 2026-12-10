(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  SW.WORLD = { W: 7200, WALL: 60, BEDROCK: 1400, G: 1100 };

  const WAVES = [
    { amp: 34, len: 1300 },
    { amp: 18, len: 560 },
    { amp: 6, len: 230 },
    { amp: 1.5, len: 90 }
  ];
  const LAYER_DEPTHS = [120, 300, 500, 720, 960, 1200];
  const phases = [0, 0, 0, 0];
  const TWO_PI = Math.PI * 2;
  const TUNNEL_MAX_AGE = 3.5;
  const TUNNEL_MAX_POINTS = 500;
  const TUNNEL_MIN_STEP = 14;

  const tunnels = [];
  const TRACK_MAX = 500;
  const TRACK_AGE = 10;
  const tracks = [];

  function frac(v) {
    return v - Math.floor(v);
  }

  function hash(a, b) {
    return frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
  }

  function seed(n) {
    for (let i = 0; i < WAVES.length; i++) {
      phases[i] = frac(Math.sin((n + 1) * 12.9898 + i * 78.233) * 43758.5453) * TWO_PI;
    }
  }

  function height(x) {
    let y = 0;
    for (let i = 0; i < WAVES.length; i++) {
      const w = WAVES[i];
      y -= w.amp * Math.sin(x * TWO_PI / w.len + phases[i]);
    }
    return y;
  }

  function slope(x) {
    let s = 0;
    for (let i = 0; i < WAVES.length; i++) {
      const w = WAVES[i];
      s -= w.amp * (TWO_PI / w.len) * Math.cos(x * TWO_PI / w.len + phases[i]);
    }
    return s;
  }

  function addTunnel(x, y) {
    const last = tunnels[tunnels.length - 1];
    if (!last || Math.hypot(x - last.x, y - last.y) >= TUNNEL_MIN_STEP) {
      tunnels.push({ x: x, y: y, age: 0 });
    }
    if (tunnels.length > TUNNEL_MAX_POINTS) tunnels.shift();
  }

  function updateTunnels(dt) {
    let kept = 0;
    for (let i = 0; i < tunnels.length; i++) {
      const t = tunnels[i];
      t.age += dt;
      if (t.age <= TUNNEL_MAX_AGE) tunnels[kept++] = t;
    }
    tunnels.length = kept;

    let kept2 = 0;
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      t.age += dt;
      if (t.age <= TRACK_AGE) tracks[kept2++] = t;
    }
    tracks.length = kept2;
  }

  function addTrack(x, kind) {
    const start = Math.max(0, tracks.length - 30);
    for (let i = tracks.length - 1; i >= start; i--) {
      const t = tracks[i];
      if (t.kind === kind && Math.abs(t.x - x) < 5) return;
    }
    tracks.push({ x: x, kind: kind, age: 0, n: tracks.length + Math.floor(x) });
    if (tracks.length > TRACK_MAX) tracks.shift();
  }

  function reset() {
    tunnels.length = 0;
    tracks.length = 0;
  }

  function surfacePoints(cam, bump) {
    const pts = [];
    for (let sx = -10; sx <= cam.w + 10; sx += 8) {
      const wx = cam.x + sx;
      let wy = height(wx);
      if (bump) {
        wy -= bump.amp * Math.exp(-(((wx - bump.x) / 90) ** 2));
      }
      pts.push({ x: sx, y: wy - cam.y });
    }
    return pts;
  }

  function traceSandPath(ctx, pts, cam) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    const bottom = SW.WORLD.BEDROCK + 40 - cam.y;
    ctx.lineTo(pts[pts.length - 1].x, bottom);
    ctx.lineTo(pts[0].x, bottom);
    ctx.closePath();
  }

  function traceSurfaceLine(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  }

  function traceLayer(ctx, cam, k, depth) {
    ctx.beginPath();
    for (let sx = -10; sx <= cam.w + 10; sx += 16) {
      const wx = cam.x + sx;
      const wy = depth + 10 * Math.sin(wx * 0.004 + k * 1.3) + 4 * Math.sin(wx * 0.017 + k);
      if (sx === -10) ctx.moveTo(sx, wy - cam.y);
      else ctx.lineTo(sx, wy - cam.y);
    }
    ctx.stroke();
  }

  function traceBedrockTop(ctx, cam) {
    ctx.beginPath();
    for (let sx = -10; sx <= cam.w + 10; sx += 12) {
      const wx = cam.x + sx;
      const wy = SW.WORLD.BEDROCK + 8 * Math.sin(wx * 0.03) + 5 * Math.sin(wx * 0.011);
      if (sx === -10) ctx.moveTo(sx, wy - cam.y);
      else ctx.lineTo(sx, wy - cam.y);
    }
  }

  function wallEdgePoints(cam, right) {
    const W = SW.WORLD;
    const pts = [];
    for (let sy = -10; sy <= cam.h + 10; sy += 10) {
      const wy = cam.y + sy;
      const wob = 10 * Math.sin(wy * 0.02) + 6 * Math.sin(wy * 0.057);
      const wx = right ? W.W - W.WALL - wob : W.WALL + wob;
      pts.push({ x: wx - cam.x, y: sy });
    }
    return pts;
  }

  function drawWall(ctx, cam, right) {
    const W = SW.WORLD;
    const pts = wallEdgePoints(cam, right);
    const outerX = right ? W.W + 200 - cam.x : -200 - cam.x;
    const innerX = right ? W.W - W.WALL - cam.x : W.WALL - cam.x;

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.lineTo(outerX, cam.h + 10);
    ctx.lineTo(outerX, -10);
    ctx.closePath();
    const grad = ctx.createLinearGradient(outerX, 0, innerX, 0);
    grad.addColorStop(0, '#3a2a1f');
    grad.addColorStop(1, '#5c4433');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = '#7a5c44';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function draw(ctx, cam, light, bump) {
    const W = SW.WORLD;
    const pts = surfacePoints(cam, bump);

    // Sand body down to the bedrock zone
    traceSandPath(ctx, pts, cam);
    const sandGrad = ctx.createLinearGradient(0, -60 - cam.y, 0, W.BEDROCK - cam.y);
    sandGrad.addColorStop(0, light.sandLight);
    sandGrad.addColorStop(0.15, light.sandDark);
    sandGrad.addColorStop(1, SW.mix(light.sandDark, '#1e130b', 0.65));
    ctx.fillStyle = sandGrad;
    ctx.fill();

    // Underground details clipped to the sand silhouette
    ctx.save();
    traceSandPath(ctx, pts, cam);
    ctx.clip();

    ctx.strokeStyle = SW.mix(light.sandDark, '#000000', 0.3);
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    for (let k = 0; k < LAYER_DEPTHS.length; k++) {
      const d = LAYER_DEPTHS[k];
      if (d - cam.y < -20 || d - cam.y > cam.h + 20) continue;
      traceLayer(ctx, cam, k, d);
    }

    const ix0 = Math.floor(cam.x / 90);
    const ix1 = Math.floor((cam.x + cam.w) / 90);
    const iy0 = Math.max(0, Math.floor(cam.y / 70));
    const iy1 = Math.floor((cam.y + cam.h) / 70);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iy = iy0; iy <= iy1; iy++) {
        const h = hash(ix, iy);
        const cx = (ix + hash(iy, ix)) * 90;
        const cy = (iy + hash(ix + 7, iy)) * 70;
        if (cy < height(cx) + 30 || cy > W.BEDROCK - 10) continue;
        const sx = cx - cam.x;
        const sy = cy - cam.y;
        if (h < 0.14) {
          const r = 3 + 6 * hash(ix + 3, iy);
          ctx.fillStyle = SW.mix(light.sandDark, '#3a2a1c', 0.55);
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.ellipse(sx, sy, r, r * 0.7, 0, 0, TWO_PI);
          ctx.fill();
        } else if (h < 0.165 && cy > 250) {
          const L = 18 + 14 * hash(ix, iy + 5);
          const a = hash(ix + 9, iy) * Math.PI;
          const dx = Math.cos(a) * L / 2;
          const dy = Math.sin(a) * L / 2;
          const nx = -Math.sin(a) * 3;
          const ny = Math.cos(a) * 3;
          ctx.strokeStyle = '#d8c8a8';
          ctx.fillStyle = '#d8c8a8';
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx - dx, sy - dy);
          ctx.lineTo(sx + dx, sy + dy);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx - dx + nx, sy - dy + ny, 3, 0, TWO_PI);
          ctx.moveTo(sx - dx - nx + 3, sy - dy - ny);
          ctx.arc(sx - dx - nx, sy - dy - ny, 3, 0, TWO_PI);
          ctx.moveTo(sx + dx + nx + 3, sy + dy + ny);
          ctx.arc(sx + dx + nx, sy + dy + ny, 3, 0, TWO_PI);
          ctx.moveTo(sx + dx - nx + 3, sy + dy - ny);
          ctx.arc(sx + dx - nx, sy + dy - ny, 3, 0, TWO_PI);
          ctx.fill();
        }
      }
    }

    // Single continuous stroke for the whole tunnel trail (gaps > 40px break the chain)
    if (tunnels.length >= 2) {
      ctx.beginPath();
      for (let i = 0; i < tunnels.length; i++) {
        const t = tunnels[i];
        const sx = t.x - cam.x;
        const sy = t.y - cam.y;
        if (i === 0) {
          ctx.moveTo(sx, sy);
        } else {
          const prev = tunnels[i - 1];
          const dist = Math.hypot(t.x - prev.x, t.y - prev.y);
          if (dist >= 40) {
            ctx.moveTo(sx, sy);
          } else {
            ctx.lineTo(sx, sy);
          }
        }
      }
      ctx.strokeStyle = 'rgba(22,13,7,0.3)';
      ctx.lineWidth = 46;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    ctx.restore();

    // Bright rim along the surface
    traceSurfaceLine(ctx, pts);
    ctx.strokeStyle = SW.mix(light.sandLight, '#fff4dc', 0.45);
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55 * light.ambient;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.fillStyle = SW.mix(light.sandDark, '#2a170a', 0.5);
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      if (t.x < cam.x - 20 || t.x > cam.x + cam.w + 20) continue;
      const sx = t.x - cam.x;
      const sy = height(t.x) - cam.y;
      ctx.globalAlpha = 0.45 * (1 - t.age / TRACK_AGE);
      if (t.kind === 'foot') {
        ctx.beginPath();
        ctx.ellipse(sx, sy + (t.n % 2 ? 2 : 4), 2.2, 1, 0, 0, TWO_PI);
        ctx.fill();
      } else if (t.kind === 'wheel') {
        ctx.fillRect(sx - 4, sy + 1.5, 8, 1.6);
        ctx.fillRect(sx - 4, sy + 4.5, 8, 1.2);
      } else {
        ctx.fillRect(sx - 5, sy + 1, 10, 4);
        ctx.globalAlpha *= 0.6;
        ctx.fillRect(sx - 5, sy + 6, 10, 1.5);
      }
    }
    ctx.restore();

    // Bedrock
    if (W.BEDROCK - cam.y < cam.h + 20) {
      traceBedrockTop(ctx, cam);
      ctx.lineTo(cam.w + 10, cam.h + 10);
      ctx.lineTo(-10, cam.h + 10);
      ctx.closePath();
      ctx.fillStyle = '#2b2420';
      ctx.fill();

      traceBedrockTop(ctx, cam);
      ctx.strokeStyle = '#4a3d33';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Rock walls at the arena edges
    if (cam.x < W.WALL + 30) drawWall(ctx, cam, false);
    if (cam.x + cam.w > W.W - W.WALL - 30) drawWall(ctx, cam, true);

    ctx.globalAlpha = 1;
  }

  seed(1);

  SW.terrain = { seed, height, slope, draw, addTunnel, addTrack, updateTunnels, reset };
})();