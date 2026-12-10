(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  function shade(light) {
    const dk = 0.45 * (1 - light.ambient);
    return function (c) { return SW.mix(c, '#000000', dk); };
  }

  function outline(ctx, M, w) {
    ctx.strokeStyle = M('#1e140c');
    ctx.lineWidth = w || 2;
    ctx.stroke();
  }

  function poly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function vgrad(ctx, y0, y1, c0, c1) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    return g;
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
  }

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TWO_PI);
  }

  // Caller translates to the sand point under the fortress centre;
  // x is right, negative y is up, so the fortress is drawn above y = 0.
  // s: { t, moving, phase, bridgeHp, flashB, light }
  function body(ctx, s) {
    const M = shade(s.light);
    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 0, 4, 320, 14);
    ctx.fill();

    // Track housing
    rrect(ctx, -305, -64, 610, 70, 30);
    ctx.fillStyle = M('#2a2420');
    ctx.fill();
    outline(ctx, M, 2.5);

    // Track teeth scrolling along the top edge
    const off = s.moving ? (s.t * 40) % 16 : 0;
    ctx.fillStyle = M('#3a322c');
    for (let x = -290 + off; x <= 290; x += 16) {
      ctx.fillRect(x, -69, 8, 5);
    }

    // Road wheels: rim, hub, three spokes
    const spin = s.moving ? s.t * 1.5 : 0;
    for (let k = 0; k < 9; k++) {
      const x = -256 + k * 64;

      circle(ctx, x, -29, 22);
      ctx.fillStyle = M('#4e4640');
      ctx.fill();
      ctx.strokeStyle = M('#2a2420');
      ctx.lineWidth = 3;
      ctx.stroke();

      circle(ctx, x, -29, 6);
      ctx.fillStyle = M('#8a8078');
      ctx.fill();

      ctx.strokeStyle = M('#2a2420');
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let j = 0; j < 3; j++) {
        const a = spin + j * 2.094;
        ctx.moveTo(x, -29);
        ctx.lineTo(x + Math.cos(a) * 18, -29 + Math.sin(a) * 18);
      }
      ctx.stroke();
    }

    // Lower hull
    poly(ctx, [-300, -60, -270, -150, 270, -150, 300, -60]);
    ctx.fillStyle = vgrad(ctx, -150, -60, M('#8a5e3c'), M('#4e3220'));
    ctx.fill();
    outline(ctx, M, 2.5);

    // Hazard stripe band, clipped to the band rect
    ctx.save();
    ctx.beginPath();
    ctx.rect(-280, -84, 560, 10);
    ctx.clip();
    ctx.fillStyle = M('#2a1a10');
    ctx.fillRect(-280, -84, 560, 10);
    ctx.fillStyle = M('#d8a530');
    for (let x = -300; x <= 280; x += 20) {
      poly(ctx, [x, -74, x + 10, -74, x + 20, -84, x + 10, -84]);
      ctx.fill();
    }
    ctx.restore();

    // Armor plate seams
    ctx.strokeStyle = M('#3a2416');
    ctx.lineWidth = 2;
    ctx.beginPath();
    const seams = [-180, -60, 60, 180];
    for (let i = 0; i < seams.length; i++) {
      ctx.moveTo(seams[i], -150);
      ctx.lineTo(seams[i], -86);
    }
    ctx.stroke();

    // Rivet rows
    ctx.fillStyle = M('#3a2416');
    const rivetRows = [-140, -94];
    for (let i = 0; i < rivetRows.length; i++) {
      for (let x = -260; x <= 260; x += 40) {
        circle(ctx, x, rivetRows[i], 2.2);
        ctx.fill();
      }
    }

    // Deck
    poly(ctx, [-230, -150, -200, -205, 200, -205, 230, -150]);
    ctx.fillStyle = vgrad(ctx, -205, -150, M('#7a5236'), M('#5a3a26'));
    ctx.fill();
    outline(ctx, M);

    // Exhaust pipes with glowing muzzles
    const pipes = [-170, -120];
    for (let i = 0; i < pipes.length; i++) {
      const x = pipes[i];
      ctx.beginPath();
      ctx.rect(x - 12, -290, 24, 90);
      ctx.fillStyle = M('#4a403a');
      ctx.fill();
      outline(ctx, M);

      ctx.beginPath();
      ctx.rect(x - 15, -297, 30, 10);
      ctx.fillStyle = M('#2a2420');
      ctx.fill();

      ctx.fillStyle = 'rgba(255,120,40,0.6)';
      ellipse(ctx, x, -293, 9, 3);
      ctx.fill();
    }

    // Mast with crossbar
    ctx.strokeStyle = M('#8a8078');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, -205);
    ctx.lineTo(150, -300);
    ctx.moveTo(138, -280);
    ctx.lineTo(162, -280);
    ctx.stroke();

    // Blinking beacon with halo
    if (Math.sin(s.t * 4) > 0) {
      ctx.fillStyle = 'rgba(255,60,30,0.35)';
      circle(ctx, 150, -304, 14);
      ctx.fill();
      ctx.fillStyle = '#ff3a1a';
    } else {
      ctx.fillStyle = M('#5a1a10');
    }
    circle(ctx, 150, -304, 5);
    ctx.fill();

    // Side searchlights: beam cone, housing, lens
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      poly(ctx, [sx * 250, -120, sx * 420, -6, sx * 300, -6]);
      ctx.fillStyle = 'rgba(255,240,190,' + (0.1 + 0.2 * (1 - s.light.ambient)) + ')';
      ctx.fill();

      circle(ctx, sx * 250, -120, 12);
      ctx.fillStyle = M('#3a322c');
      ctx.fill();
      outline(ctx, M);

      circle(ctx, sx * 250, -120, 7);
      ctx.fillStyle = '#fff2c0';
      ctx.fill();
    }

    ctx.restore();
  }

  function bridge(ctx, s) {
    const M = shade(s.light);
    ctx.save();

    const blockPts = [-80, -205, -70, -265, 70, -265, 80, -205];

    // Spice core glow behind the block (phase 2)
    if (s.phase === 2) {
      const g = ctx.createRadialGradient(0, -235, 0, 0, -235, 150);
      g.addColorStop(0, 'rgba(255,90,40,' + (0.6 * (0.6 + 0.4 * Math.sin(s.t * 6))) + ')');
      g.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = g;
      circle(ctx, 0, -235, 150);
      ctx.fill();

      // Light rays fanning out above the bridge to draw the eye
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.38 + 0.06 * Math.sin(s.t * 1.5 + k);
        const len = 170 + 30 * Math.sin(s.t * 3 + k * 1.7);
        const lg = ctx.createLinearGradient(0, -235, len * Math.cos(a), -235 + len * Math.sin(a));
        lg.addColorStop(0, 'rgba(255,210,120,0.45)');
        lg.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = lg;
        poly(ctx, [
          0, -235,
          len * Math.cos(a - 0.05), -235 + len * Math.sin(a - 0.05),
          len * Math.cos(a + 0.05), -235 + len * Math.sin(a + 0.05)
        ]);
        ctx.fill();
      }
      ctx.restore();
    }

    // Command block
    poly(ctx, blockPts);
    ctx.fillStyle = vgrad(ctx, -265, -205, M('#6a4a32'), M('#4a3020'));
    ctx.fill();
    outline(ctx, M, 2.5);

    // Windows: closed shutters in phase 1, glowing slits in phase 2
    for (let k = 0; k < 5; k++) {
      const x = -62 + k * 26;
      if (s.phase === 1) {
        ctx.fillStyle = M('#3a2a20');
        ctx.fillRect(x, -252, 18, 20);
        ctx.strokeStyle = M('#1e140c');
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, -246);
        ctx.lineTo(x + 18, -246);
        ctx.moveTo(x, -241);
        ctx.lineTo(x + 18, -241);
        ctx.moveTo(x, -236);
        ctx.lineTo(x + 18, -236);
        ctx.stroke();
      } else {
        // Halo behind the glowing window
        ctx.fillStyle = 'rgba(255,220,140,0.25)';
        ctx.fillRect(x - 4, -256, 26, 28);
        ctx.fillStyle = 'rgba(255,232,150,' + (0.75 + 0.25 * Math.sin(s.t * 14 + k * 2)) + ')';
        ctx.fillRect(x, -252, 18, 20);
      }
    }

    // Damage cracks appear as bridgeHp drops
    ctx.strokeStyle = '#140a06';
    ctx.lineWidth = 2.5;
    if (s.bridgeHp < 3) {
      ctx.beginPath();
      ctx.moveTo(-50, -265);
      ctx.lineTo(-40, -245);
      ctx.lineTo(-48, -228);
      ctx.lineTo(-36, -206);
      ctx.stroke();
    }
    if (s.bridgeHp < 2) {
      ctx.beginPath();
      ctx.moveTo(30, -265);
      ctx.lineTo(42, -248);
      ctx.lineTo(34, -232);
      ctx.lineTo(48, -206);
      ctx.stroke();
    }
    if (s.bridgeHp < 1) {
      ctx.beginPath();
      ctx.moveTo(-6, -265);
      ctx.lineTo(6, -240);
      ctx.lineTo(-4, -220);
      ctx.stroke();
    }

    // Hit flash
    if (s.flashB > 0) {
      poly(ctx, blockPts);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * s.flashB) + ')';
      ctx.fill();
    }

    // Sparks rising above the roof (phase 2)
    if (s.phase === 2) {
      for (let k = 0; k < 6; k++) {
        const u = (s.t * 0.8 + k / 6) % 1;
        circle(ctx, -60 + k * 24 + Math.sin(s.t * 3 + k) * 6, -265 - u * 60, 1.8);
        ctx.fillStyle = 'rgba(255,224,138,' + (1 - u) + ')';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Engine pod i (0 = left, x = -230; 1 = right, x = 230) hanging under
  // the track and sinking into the sand; centre at (x, 22).
  function engine(ctx, s, i) {
    const M = shade(s.light);
    const x = i === 0 ? -230 : 230;
    ctx.save();

    // Capsule housing
    ellipse(ctx, x, 22, 46, 26);
    ctx.fillStyle = vgrad(ctx, -4, 48, M('#5a5048'), M('#2a2420'));
    ctx.fill();
    outline(ctx, M, 2.5);

    // Vent grille
    ctx.strokeStyle = M('#1e1a16');
    ctx.lineWidth = 2;
    ctx.beginPath();
    const grille = [-24, -12, 12, 24];
    for (let k = 0; k < grille.length; k++) {
      ctx.moveTo(x + grille[k], 8);
      ctx.lineTo(x + grille[k], 36);
    }
    ctx.stroke();

    const hp = s.engines[i];

    if (hp === 0) {
      // Burnt-out core with flame licks
      circle(ctx, x, 22, 11);
      ctx.fillStyle = '#1a1410';
      ctx.fill();

      ctx.fillStyle = '#ff8a2a';
      poly(ctx, [x - 14, 8, x - 6, 8, x - 10, -6 - 6 * Math.abs(Math.sin(s.t * 9))]);
      ctx.fill();
      poly(ctx, [x + 6, 8, x + 16, 8, x + 11, -10 - 6 * Math.abs(Math.sin(s.t * 7 + 1))]);
      ctx.fill();
    } else {
      let rgb;
      if (hp === 3) rgb = '120,220,255';
      else if (hp === 2) rgb = '255,170,60';
      else rgb = '255,60,30';

      let intensity = 1;
      if (hp === 1) intensity = 0.6 + 0.4 * Math.sin(s.t * 18);

      const g = ctx.createRadialGradient(x, 22, 0, x, 22, 30);
      g.addColorStop(0, 'rgba(' + rgb + ',' + (0.6 * intensity) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      circle(ctx, x, 22, 30);
      ctx.fill();

      circle(ctx, x, 22, 11);
      ctx.fillStyle = 'rgba(' + rgb + ',' + (0.95 * intensity) + ')';
      ctx.fill();
    }

    // Cracks grow as hp drops
    ctx.strokeStyle = '#140a06';
    ctx.lineWidth = 2;
    if (hp < 3) {
      ctx.beginPath();
      ctx.moveTo(x - 30, 14);
      ctx.lineTo(x - 18, 24);
      ctx.lineTo(x - 26, 34);
      ctx.stroke();
    }
    if (hp < 2) {
      ctx.beginPath();
      ctx.moveTo(x + 28, 12);
      ctx.lineTo(x + 16, 22);
      ctx.lineTo(x + 30, 32);
      ctx.stroke();
    }

    // Hit flash
    if (s.flashE[i] > 0) {
      ellipse(ctx, x, 22, 46, 26);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * s.flashE[i]) + ')';
      ctx.fill();
    }

    ctx.restore();
  }

  // Sand drill: warning zone, then the extended shaft and bit.
  function drill(ctx, s) {
    const M = shade(s.light);
    ctx.save();

    if (s.drillWarn > 0) {
      ctx.fillStyle = 'rgba(255,40,20,' + ((0.12 + 0.12 * Math.sin(s.t * 30)) * s.drillWarn) + ')';
      ctx.fillRect(-36, 0, 72, 450);

      ctx.strokeStyle = 'rgba(255,80,40,0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(-36, 450);
      ctx.moveTo(36, 0);
      ctx.lineTo(36, 450);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (s.drill > 0) {
      const L = 450 * s.drill;

      // Shaft
      ctx.beginPath();
      ctx.rect(-14, 0, 28, L);
      ctx.fillStyle = M('#6a625a');
      ctx.fill();
      outline(ctx, M);

      // Bit tip
      poly(ctx, [-30, L - 60, 30, L - 60, 0, L + 20]);
      ctx.fillStyle = M('#9a9088');
      ctx.fill();
      outline(ctx, M);

      // Spiral grooves scrolling down the tip
      ctx.strokeStyle = M('#4a443e');
      ctx.lineWidth = 2;
      for (let j = 0; j < 4; j++) {
        const yy = L - 52 + ((j * 18 + s.t * 120) % 72);
        if (yy < L + 10) {
          const half = 24 * (L + 20 - yy) / 80;
          ctx.beginPath();
          ctx.moveTo(-half, yy);
          ctx.lineTo(half, yy + 8);
          ctx.stroke();
        }
      }

      // Sparks at the tip
      ctx.fillStyle = '#ffd27a';
      for (let j = 0; j < 3; j++) {
        circle(ctx, Math.sin(s.t * 40 + j * 2) * 22, L + 10 + Math.cos(s.t * 33 + j) * 8, 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Flames on the hull, phase 2 only.
  function fires(ctx, s) {
    if (s.phase !== 2) return;
    const M = shade(s.light);
    ctx.save();

    const pts = [[-200, -150], [120, -160], [240, -92]];
    const colors = ['#c0301a', '#ff8a2a', '#ffcf5a'];
    for (let p = 0; p < pts.length; p++) {
      const fx = pts[p][0];
      const fy = pts[p][1];
      for (let j = 0; j < 3; j++) {
        const w = 22 - j * 6;
        const h = (38 - j * 9) * (0.75 + 0.25 * Math.sin(s.t * (11 + j * 3) + fx));
        poly(ctx, [fx - w / 2, fy, fx + w / 2, fy, fx, fy - h]);
        ctx.fillStyle = colors[j];
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Full fortress assembly. Caller passes the sand point (sx, sy).
  function draw(ctx, sx, sy, s) {
    ctx.save();
    const k = s.dying || 0;
    ctx.translate(sx + Math.sin(s.t * 53) * 8 * k, sy + Math.cos(s.t * 47) * 4 * k);

    drill(ctx, s);
    engine(ctx, s, 0);
    engine(ctx, s, 1);
    body(ctx, s);
    bridge(ctx, s);
    fires(ctx, s);

    if (k > 0) {
      ctx.globalAlpha = 0.45 * k;
      poly(ctx, [-300, -60, -270, -150, -200, -205, -80, -205, -70, -265, 70, -265, 80, -205, 200, -205, 270, -150, 300, -60, 305, 6, -305, 6]);
      ctx.fillStyle = '#ff7a2a';
      ctx.fill();
    }

    ctx.restore();
  }

  SW.bossArt = { draw: draw, body: body, bridge: bridge, engine: engine, drill: drill, fires: fires };
})();