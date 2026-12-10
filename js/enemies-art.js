(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  function shade(light) {
    const dk = 0.45 * (1 - light.ambient);
    return function (c) { return SW.mix(c, '#000000', dk); };
  }

  function outline(ctx, M) {
    ctx.strokeStyle = M('#1e140c');
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
  }

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TWO_PI);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function tank(ctx, sx, sy, dir, tilt, aim, light, time, flash) {
    const M = shade(light);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(tilt);
    ctx.scale(dir, 1);

    // Track housing
    roundRect(ctx, -38, -12, 76, 16, 7);
    ctx.fillStyle = M('#2a2622');
    ctx.fill();
    outline(ctx, M);

    // Road wheels with hubs
    const wheels = [-27, -13.5, 0, 13.5, 27];
    ctx.fillStyle = M('#5a524a');
    for (let i = 0; i < 5; i++) {
      circle(ctx, wheels[i], -4, 5);
      ctx.fill();
    }
    ctx.fillStyle = M('#1e1a16');
    for (let i = 0; i < 5; i++) {
      circle(ctx, wheels[i], -4, 1.6);
      ctx.fill();
    }

    // Track links scrolling along the top edge
    const shift = (time * 60) % 6;
    ctx.strokeStyle = M('#141210');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -34 + shift; x <= 34; x += 6) {
      ctx.moveTo(x, -12);
      ctx.lineTo(x, -9);
    }
    ctx.stroke();

    // Hull
    ctx.beginPath();
    ctx.moveTo(-34, -12);
    ctx.lineTo(-28, -26);
    ctx.lineTo(24, -26);
    ctx.lineTo(36, -14);
    ctx.lineTo(32, -12);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, -26, 0, -12);
    hg.addColorStop(0, M('#9a8a5c'));
    hg.addColorStop(1, M('#5e5236'));
    ctx.fillStyle = hg;
    ctx.fill();
    outline(ctx, M);

    // Camouflage patches
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = M('#6e6040');
    ellipse(ctx, -16, -20, 8, 3);
    ctx.fill();
    ellipse(ctx, 4, -22, 6, 2.5);
    ctx.fill();
    ellipse(ctx, 18, -18, 7, 3);
    ctx.fill();
    ctx.restore();

    // Barrel (drawn under the turret)
    ctx.save();
    ctx.translate(2, -30);
    ctx.rotate(aim);
    ctx.beginPath();
    ctx.rect(0, -2.5, 34, 5);
    ctx.fillStyle = M('#3e3a30');
    ctx.fill();
    outline(ctx, M);

    ctx.beginPath();
    ctx.rect(32, -3.5, 6, 7);
    ctx.fillStyle = M('#2a2620');
    ctx.fill();

    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,200,90,' + flash + ')';
      circle(ctx, 42, 0, 6 + 10 * flash);
      ctx.fill();
    }
    ctx.restore();

    // Turret with hatch
    ctx.fillStyle = M('#7e7048');
    ellipse(ctx, -2, -30, 15, 8);
    ctx.fill();
    outline(ctx, M);
    ctx.fillStyle = M('#4e4430');
    ellipse(ctx, -6, -36, 5, 2);
    ctx.fill();

    // Blinking beacon
    const lit = Math.sin(time * 8) > 0;
    if (lit) {
      ctx.fillStyle = 'rgba(255,60,30,0.3)';
      circle(ctx, -12, -38, 7);
      ctx.fill();
    }
    ctx.fillStyle = lit ? '#ff3a1a' : '#5a1a10';
    circle(ctx, -12, -38, 2.5);
    ctx.fill();

    ctx.restore();
  }

  function probe(ctx, sx, sy, alarm, light, time) {
    const M = shade(light);
    ctx.save();

    // Seismic wave rings
    if (alarm > 0) {
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const r = ((time * 140 + k * 40) % 120) + 10;
        ctx.strokeStyle = 'rgba(255,70,40,' + (alarm * (1 - r / 130)) + ')';
        circle(ctx, sx, sy, r);
        ctx.stroke();
      }
    }

    // Stake
    ctx.beginPath();
    ctx.rect(sx - 2, sy - 36, 4, 46);
    ctx.fillStyle = M('#6a6a72');
    ctx.fill();
    outline(ctx, M);

    // Base plate at the sand line
    ctx.fillStyle = M('#3a3a40');
    ellipse(ctx, sx, sy, 9, 3);
    ctx.fill();

    // Sensor block with slit
    ctx.beginPath();
    ctx.rect(sx - 7, sy - 46, 14, 12);
    ctx.fillStyle = M('#4a4a54');
    ctx.fill();
    outline(ctx, M);
    ctx.fillStyle = M('#22222a');
    ctx.fillRect(sx - 4, sy - 42, 8, 2);

    // Antenna
    ctx.strokeStyle = M('#8a8a92');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 46);
    ctx.lineTo(sx, sy - 58);
    ctx.stroke();

    // Tip lamp: fast red blink on alarm, slow green idle blink, dark otherwise
    const lx = sx, ly = sy - 59;
    let lampOn, lampColor, haloR, haloRgb;
    if (alarm > 0) {
      lampOn = Math.sin(time * 20) > 0;
      lampColor = '#ff3020';
      haloR = 10;
      haloRgb = '255,50,30';
    } else {
      lampOn = Math.sin(time * 3) > 0.6;
      lampColor = '#6aff7a';
      haloR = 7;
      haloRgb = '90,255,110';
    }
    if (lampOn) {
      ctx.fillStyle = 'rgba(' + haloRgb + ',' + (alarm > 0 ? '0.45' : '0.3') + ')';
      circle(ctx, lx, ly, haloR);
      ctx.fill();
      ctx.fillStyle = lampColor;
    } else {
      ctx.fillStyle = M('#2a3a2a');
    }
    circle(ctx, lx, ly, 3);
    ctx.fill();

    ctx.restore();
  }

  function shell(ctx, sx, sy, ang) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.strokeStyle = 'rgba(255,170,80,0.5)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = '#2a2622';
    ellipse(ctx, 0, 0, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffb060';
    circle(ctx, 4, 0, 1.8);
    ctx.fill();
    ctx.restore();
  }

  function missile(ctx, sx, sy, time) {
    ctx.save();

    // Exhaust flame
    ctx.fillStyle = '#ffb040';
    ctx.beginPath();
    ctx.moveTo(sx - 4, sy - 16);
    ctx.lineTo(sx + 4, sy - 16);
    ctx.lineTo(sx, sy - 30 - 6 * Math.abs(Math.sin(time * 40)));
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = '#3a3a40';
    ctx.fillRect(sx - 4, sy - 16, 8, 24);
    ctx.strokeStyle = '#1a1a1e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 4, sy - 16, 8, 24);

    // Nose
    ctx.fillStyle = '#c03020';
    ctx.beginPath();
    ctx.moveTo(sx - 4, sy + 8);
    ctx.lineTo(sx + 4, sy + 8);
    ctx.lineTo(sx, sy + 16);
    ctx.closePath();
    ctx.fill();

    // Stabilizers
    ctx.fillStyle = '#2a2a30';
    ctx.beginPath();
    ctx.moveTo(sx - 4, sy - 16);
    ctx.lineTo(sx - 9, sy - 18);
    ctx.lineTo(sx - 4, sy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx + 4, sy - 16);
    ctx.lineTo(sx + 9, sy - 18);
    ctx.lineTo(sx + 4, sy - 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function mark(ctx, sx, sy, r, k, time) {
    ctx.save();
    const pulse = 0.6 + 0.4 * Math.sin(time * (8 + 18 * k));
    ctx.fillStyle = 'rgba(255,50,20,' + (0.07 + 0.2 * k * pulse) + ')';
    circle(ctx, sx, sy, r);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,80,40,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -time * 40;
    circle(ctx, sx, sy, r);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshair
    ctx.strokeStyle = 'rgba(255,90,50,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.75, sy);
    ctx.lineTo(sx - r * 0.25, sy);
    ctx.moveTo(sx + r * 0.25, sy);
    ctx.lineTo(sx + r * 0.75, sy);
    ctx.moveTo(sx, sy - r * 0.75);
    ctx.lineTo(sx, sy - r * 0.25);
    ctx.moveTo(sx, sy + r * 0.25);
    ctx.lineTo(sx, sy + r * 0.75);
    ctx.stroke();

    // Contracting inner ring
    ctx.strokeStyle = 'rgba(255,220,120,0.8)';
    ctx.lineWidth = 2;
    circle(ctx, sx, sy, r * (1 - k));
    ctx.stroke();

    ctx.restore();
  }

  SW.enemyArt = { tank, probe, shell, missile, mark };
})();