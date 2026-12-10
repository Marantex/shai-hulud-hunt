(function () {
  'use strict';
  const SW = window.SW = window.SW || {};
  const TWO_PI = Math.PI * 2;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function poly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
  }

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TWO_PI);
  }

  function groundShadow(ctx, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 0, r * 0.6, r * 1.1, r * 0.25);
    ctx.fill();
  }

  function vgrad(ctx, y0, y1, c0, c1, M) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, M(c0));
    g.addColorStop(1, M(c1));
    return g;
  }

  function outline(ctx, M) {
    ctx.strokeStyle = M('#1e140c');
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function glow(ctx, x, y, r, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    circle(ctx, x, y, r);
    ctx.fill();
  }

  function drawSmuggler(ctx, p, time, M, N) {
    const w = time * (p.panic > 0 ? 14 : 6) + p.phase;
    const s = Math.sin(w);
    const panicked = p.panic > 0;

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 0, 8, 12, 3);
    ctx.fill();

    ctx.save();
    if (panicked) {
      ctx.translate(0, 8);
      ctx.rotate(0.18);
      ctx.translate(0, -8);
    }

    ctx.strokeStyle = M('#2a1d14');
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(5 * s, 8);
    ctx.moveTo(0, -2);
    ctx.lineTo(-5 * s, 8);
    ctx.stroke();
    ctx.fillStyle = M('#1a120c');
    ellipse(ctx, 5 * s, 8, 3, 1.5);
    ctx.fill();
    ellipse(ctx, -5 * s, 8, 3, 1.5);
    ctx.fill();

    ctx.fillStyle = vgrad(ctx, -17, -5, '#d09040', '#8a5520', M);
    ellipse(ctx, -7, -11, 5, 6);
    ctx.fill();
    outline(ctx, M);
    ctx.strokeStyle = M('#3a2618');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.lineTo(3, -6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.quadraticCurveTo(-9, -4, -8 - (panicked ? 2 * Math.abs(s) : 0), 3);
    ctx.lineTo(7, 3);
    ctx.quadraticCurveTo(7, -8, 4, -18);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, -18, 3, '#8a6a48', '#4e3826', M);
    ctx.fill();
    outline(ctx, M);
    ctx.strokeStyle = M('#2a1d14');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.stroke();

    ctx.strokeStyle = M('#5e452e');
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1, -15);
    if (panicked) {
      ctx.lineTo(-8, -29);
      ctx.moveTo(1, -15);
      ctx.lineTo(10, -28);
    } else {
      ctx.lineTo(4 - 3 * s, -6);
    }
    ctx.stroke();

    ctx.fillStyle = vgrad(ctx, -27, -16, '#7e6040', '#4e3826', M);
    circle(ctx, 1, -21, 5.5);
    ctx.fill();
    outline(ctx, M);
    ctx.fillStyle = M('#c99a70');
    ellipse(ctx, 3.5, -20.5, 2.2, 2.8);
    ctx.fill();
    ctx.fillStyle = M('#3a3a3a');
    ctx.fillRect(2.5, -19.5, 3, 2);
    ctx.fillStyle = '#5fa8ff';
    circle(ctx, 4.2, -21.5, 0.9);
    ctx.fill();

    if (panicked) {
      ctx.fillStyle = M('#ffd27a');
      ctx.font = 'bold 13px Georgia';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -34);
    }

    ctx.restore();
  }

  function drawBuggyBase(ctx, p, time, M, N, opt) {
    const b = 1.2 * Math.sin(time * 18 + p.phase);

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 0, 14, 28, 4);
    ctx.fill();

    for (let k = 0; k <= 2; k++) {
      ctx.fillStyle = 'rgba(210,175,120,' + (0.28 - 0.07 * k) + ')';
      circle(ctx, -32 - k * 10, 9 - k * 3, (5 + k * 2.5) * (1 + 0.2 * Math.sin(time * 10 + k)));
      ctx.fill();
    }

    ctx.strokeStyle = M('#333333');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.lineTo(-16, 1 + b);
    ctx.moveTo(17, 6);
    ctx.lineTo(17, 1 + b);
    ctx.stroke();

    const wheels = [-16, 17];
    for (let i = 0; i < 2; i++) {
      const wx = wheels[i];
      ctx.fillStyle = M('#1c1c1c');
      circle(ctx, wx, 6, 8);
      ctx.fill();
      ctx.strokeStyle = M('#3a3a3a');
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = time * 15 + k * TWO_PI / 8;
        ctx.moveTo(wx + Math.cos(a) * 6.3, 6 + Math.sin(a) * 6.3);
        ctx.lineTo(wx + Math.cos(a) * 8, 6 + Math.sin(a) * 8);
      }
      ctx.stroke();
      ctx.fillStyle = M('#8a8f96');
      circle(ctx, wx, 6, 3.5);
      ctx.fill();
      ctx.strokeStyle = M('#555555');
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = time * 15 + k * TWO_PI / 3;
        ctx.moveTo(wx, 6);
        ctx.lineTo(wx + Math.cos(a) * 6, 6 + Math.sin(a) * 6);
      }
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, b);

    poly(ctx, [[-27, 3], [-26, -6], [-14, -9], [14, -9], [24, -4], [27, 1], [24, 5], [-24, 5]]);
    ctx.fillStyle = vgrad(ctx, -9, 5, opt.body0, opt.body1, M);
    ctx.fill();
    outline(ctx, M);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(20, -6);
    ctx.stroke();

    ctx.strokeStyle = M('#2e3238');
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -9);
    ctx.lineTo(-10, -22);
    ctx.lineTo(6, -22);
    ctx.lineTo(12, -9);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -22);
    ctx.lineTo(2, -9);
    ctx.stroke();

    ctx.fillStyle = M('#5e452e');
    ellipse(ctx, -1, -10, 5, 3);
    ctx.fill();
    ctx.fillStyle = M('#4a3626');
    circle(ctx, 0, -15, 4);
    ctx.fill();
    ctx.fillStyle = '#8fd0ff';
    ctx.fillRect(1, -16.5, 4, 2);

    glow(ctx, 25, -2, 8 + 10 * N, '255,240,180', 0.35 + 0.5 * N);
    ctx.fillStyle = '#fff2b0';
    ellipse(ctx, 25, -2, 2.5, 2);
    ctx.fill();
    if (N > 0.2) {
      ctx.fillStyle = 'rgba(255,240,180,' + (0.22 * N) + ')';
      poly(ctx, [[26, -3], [75, -14], [75, 10]]);
      ctx.fill();
    }

    ctx.fillStyle = '#d03020';
    ctx.fillRect(-27, -4, 2, 3);

    ctx.restore();
  }

  function drawBuggy(ctx, p, time, M, N) {
    drawBuggyBase(ctx, p, time, M, N, { body0: '#c4cad2', body1: '#5c636c' });
  }

  function drawRigged(ctx, p, time, M, N) {
    drawBuggyBase(ctx, p, time, M, N, { body0: '#a87a62', body1: '#4e2e24' });

    const b = 1.2 * Math.sin(time * 18 + p.phase);
    ctx.save();
    ctx.translate(0, b);

    for (let k = 0; k < 5; k++) {
      const x = -20 + k * 9;
      ctx.fillStyle = M(k % 2 === 0 ? '#e0b030' : '#2a2622');
      poly(ctx, [[x, -3], [x + 4, -3], [x + 1, 3], [x - 3, 3]]);
      ctx.fill();
    }

    for (let i = 0; i < 2; i++) {
      const bx = i === 0 ? -24 : -16;
      ctx.beginPath();
      ctx.rect(bx, -18, 7, 10);
      ctx.fillStyle = vgrad(ctx, -18, -8, '#c03424', '#6e1a12', M);
      ctx.fill();
      outline(ctx, M);
      ctx.strokeStyle = M('#e8c040');
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, -15);
      ctx.lineTo(bx + 7, -15);
      ctx.moveTo(bx, -11);
      ctx.lineTo(bx + 7, -11);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.rect(-6, -17, 10, 8);
    ctx.fillStyle = M('#7a5a30');
    ctx.fill();
    outline(ctx, M);
    ctx.strokeStyle = M('#3a2818');
    ctx.beginPath();
    ctx.moveTo(-6, -17);
    ctx.lineTo(4, -9);
    ctx.moveTo(4, -17);
    ctx.lineTo(-6, -9);
    ctx.stroke();

    const on = Math.sin(time * 10) > 0;
    if (on) {
      glow(ctx, -2, -25, 16, '255,40,20', 0.6);
      ctx.fillStyle = '#ff2a1a';
    } else {
      ctx.fillStyle = '#5a1a10';
    }
    circle(ctx, -2, -25, 3.5);
    ctx.fill();

    ctx.restore();
  }

  function drawHarvester(ctx, p, time, M, N) {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ellipse(ctx, 0, 42, 80, 7);
    ctx.fill();

    // Smoke from chimney
    for (let k = 0; k < 4; k++) {
      const t = (time * 0.6 + k / 4) % 1;
      ctx.fillStyle = 'rgba(90,80,70,' + (0.4 * (1 - t)) + ')';
      circle(ctx, 33 - t * 25, -68 - t * 50, 6 + t * 12);
      ctx.fill();
    }

    // Tracks
    roundRect(ctx, -72, 20, 144, 22, 11);
    ctx.fillStyle = M('#26221e');
    ctx.fill();
    outline(ctx, M);
    
    // Track segments
    for (let i = 0; i < 14; i++) {
      const u = ((i * 10 + time * 30) % 140);
      ctx.fillStyle = M('#4a443c');
      ctx.fillRect(-68 + u, 20, 6, 3);
      ctx.fillRect(68 - u - 6, 39, 6, 3);
    }

    // Wheels
    for (let k = 0; k < 6; k++) {
      const x = -55 + k * 22;
      ctx.fillStyle = M('#5a524a');
      circle(ctx, x, 31, 7);
      ctx.fill();
      outline(ctx, M);
      
      ctx.fillStyle = M('#2a2622');
      circle(ctx, x, 31, 2.5);
      ctx.fill();
      
      ctx.strokeStyle = M('#2a2622');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 31);
      const angle = time * 4 + k;
      ctx.lineTo(x + Math.cos(angle) * 6, 31 + Math.sin(angle) * 6);
      ctx.stroke();
    }

    // Scoop
    poly(ctx, [[64, -6], [88, 8], [88, 22], [66, 22]]);
    ctx.fillStyle = vgrad(ctx, -6, 22, '#9a8a76', '#4a4038', M);
    ctx.fill();
    outline(ctx, M);
    
    // Scoop teeth
    ctx.fillStyle = M('#c8c0b0');
    for (let k = 0; k < 4; k++) {
      poly(ctx, [[70 + k * 4.5, 22], [72.2 + k * 4.5, 27], [74.5 + k * 4.5, 22]]);
      ctx.fill();
    }

    // Spice flow in scoop
    glow(ctx, 80, 18, 14, '255,170,60', 0.45);
    for (let k = 0; k < 6; k++) {
      const y = 20 - ((time * 60 + k * 9) % 40);
      ctx.fillStyle = 'rgba(255,179,71,0.85)';
      circle(ctx, 76 + Math.sin(k + time * 5) * 3, y, 2);
      ctx.fill();
    }

    // Body
    poly(ctx, [[-66, 20], [-62, -22], [-40, -34], [50, -34], [64, -18], [68, 20]]);
    ctx.fillStyle = vgrad(ctx, -34, 20, '#c8a264', '#6e5430', M);
    ctx.fill();
    outline(ctx, M);
    
    // Top edge highlight
    ctx.strokeStyle = 'rgba(255,240,200,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-38, -32);
    ctx.lineTo(48, -32);
    ctx.stroke();
    
    // Panel seams
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    for (const x of [-30, 0, 30]) {
      ctx.beginPath();
      ctx.moveTo(x, -32);
      ctx.lineTo(x, 10);
      ctx.stroke();
    }
    
    // Rivets
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = -56; x <= 56; x += 12) {
      circle(ctx, x, -27, 1);
      ctx.fill();
    }

    // Hazard stripes at bottom
    ctx.save();
    ctx.beginPath();
    ctx.rect(-64, 10, 130, 10);
    ctx.clip();
    
    ctx.fillStyle = M('#2a2622');
    ctx.fillRect(-64, 10, 130, 10);
    
    for (let x = -84; x <= 70; x += 20) {
      poly(ctx, [[x, 20], [x + 10, 20], [x + 20, 10], [x + 10, 10]]);
      ctx.fillStyle = M('#e0b030');
      ctx.fill();
    }
    
    ctx.restore();

    // Cabin
    poly(ctx, [[-40, -34], [-34, -56], [6, -56], [12, -34]]);
    ctx.fillStyle = vgrad(ctx, -56, -34, '#b8966a', '#6a5232', M);
    ctx.fill();
    outline(ctx, M);
    
    // Windows
    for (let i = 0; i < 3; i++) {
      const x = [-32, -18, -4][i];
      ctx.fillStyle = SW.mix('#9cc8d8', '#ffd27a', N);
      ctx.fillRect(x, -51, 11, 9);
      
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 2, -49);
      ctx.lineTo(x + 6, -49);
      ctx.stroke();
      
      if (N > 0.3) {
        glow(ctx, x + 5.5, -46.5, 14, '255,210,120', 0.35 * N);
      }
    }

    // Chimney
    ctx.fillStyle = vgrad(ctx, -62, -34, '#5a4630', '#3a2c1e', M);
    ctx.beginPath(); ctx.rect(28, -62, 10, 28); ctx.fill();
    outline(ctx, M);
    
    ctx.fillStyle = M('#2a2018');
    ctx.fillRect(26, -65, 14, 4);

    // Antenna
    ctx.strokeStyle = M('#3a2c1e');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, -56);
    ctx.lineTo(-20, -72);
    ctx.stroke();
    
    // Antenna light
    if (Math.sin(time * 4) > 0.6) {
      glow(ctx, -20, -73, 10, '255,50,30', 0.7);
      ctx.fillStyle = '#ff3a1a';
    } else {
      ctx.fillStyle = M('#5a1a10');
    }
    circle(ctx, -20, -73, 2);
    ctx.fill();

    // Warning lights
    for (let k = 0; k < 2; k++) {
      const x = k === 0 ? 48 : -58;
      const y = k === 0 ? -37 : -25;
      const a = 0.5 + 0.5 * Math.sin(time * 6 + k * Math.PI);
      glow(ctx, x, y, 10, '255,170,40', 0.6 * a);
      ctx.fillStyle = '#ffb347';
      circle(ctx, x, y, 2.5);
      ctx.fill();
    }

    // Headlight
    glow(ctx, 62, -14, 8 + 14 * N, '255,240,180', 0.3 + 0.5 * N);
    ctx.fillStyle = '#fff2b0';
    circle(ctx, 62, -14, 2.5);
    ctx.fill();
  }

  function drawThopter(ctx, p, time, M, N) {
    ctx.save();

    // Dragonfly-style wing: blur trail, wing disc, and veins from the root
    function wing(rx, ry, f) {
      ctx.fillStyle = 'rgba(210,225,235,0.18)';
      ellipse(ctx, rx - 4, ry - 4 - 6 * f * 0.4, 26, 3 + 2 * Math.abs(f));
      ctx.fill();
      ctx.fillStyle = 'rgba(215,230,240,0.5)';
      ellipse(ctx, rx - 4, ry - 4 - 6 * f, 26, 3 + 2 * Math.abs(f));
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,130,140,0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110,130,140,0.6)';
      ctx.lineWidth = 0.8;
      for (let d = -18; d <= 18; d += 18) {
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4 + d, ry - 4 - 6 * f);
        ctx.stroke();
      }
    }

    // Tail boom, fin, stabilizer
    poly(ctx, [[-14, -3], [-46, -2], [-46, 1], [-14, 4]]);
    ctx.fillStyle = vgrad(ctx, -3, 4, '#8a929c', '#3e444c', M);
    ctx.fill();
    outline(ctx, M);
    poly(ctx, [[-44, -2], [-53, -12], [-40, -2]]);
    ctx.fillStyle = M('#5a626c');
    ctx.fill();
    outline(ctx, M);
    ctx.fillStyle = M('#5a626c');
    ellipse(ctx, -44, 1, 6, 1.5);
    ctx.fill();

    // Landing skids
    ctx.strokeStyle = M('#3a3e44');
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.lineTo(-10, 14);
    ctx.moveTo(8, 8);
    ctx.lineTo(10, 14);
    ctx.moveTo(-16, 14);
    ctx.lineTo(16, 14);
    ctx.stroke();

    // Rear wings (behind the body)
    wing(-6, -7, Math.sin(time * 30 + p.phase + Math.PI));

    // Fuselage
    ctx.fillStyle = vgrad(ctx, -9, 9, '#a4acb6', '#4a525c', M);
    ellipse(ctx, 0, 0, 22, 9);
    ctx.fill();
    outline(ctx, M);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const x of [-10, -2, 6]) {
      ctx.moveTo(x, -8);
      ctx.lineTo(x, 8);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ellipse(ctx, -2, -5, 12, 2);
    ctx.fill();

    // Glass cockpit with pilot
    ctx.fillStyle = SW.mix('#8fc8e0', '#ffd27a', 0.5 * N);
    ellipse(ctx, 13, -2, 9, 6.5);
    ctx.fill();
    outline(ctx, M);
    ctx.fillStyle = M('#2a2a30');
    circle(ctx, 11, -1.5, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ellipse(ctx, 15, -4, 3.5, 1.8);
    ctx.fill();

    // Front wings (over the body)
    wing(6, -7, Math.sin(time * 30 + p.phase));

    // Engine exhaust
    glow(ctx, -16, 2, 7, '255,150,50', 0.6);

    // Anti-collision beacon on the fin
    if (Math.sin(time * 5 + p.phase) > 0.5) {
      glow(ctx, -53, -12, 9, '255,40,30', 0.7);
      ctx.fillStyle = '#ff3a1a';
      circle(ctx, -53, -12, 1.8);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawTransport(ctx, p, time, M, N) {
    ctx.save();

    // Swaying cargo container on cables
    ctx.save();
    ctx.translate(0, 12);
    ctx.rotate(0.05 * Math.sin(time * 1.5 + p.phase));
    ctx.strokeStyle = M('#2a2420');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-16, 12);
    ctx.moveTo(20, 0);
    ctx.lineTo(16, 12);
    ctx.stroke();
    roundRect(ctx, -22, 12, 44, 16, 3);
    ctx.fillStyle = vgrad(ctx, 12, 28, '#8a6a3a', '#4a3418', M);
    ctx.fill();
    outline(ctx, M);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -14; x <= 14; x += 8) {
      ctx.moveTo(x, 13);
      ctx.lineTo(x, 27);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    poly(ctx, [[0, 15], [4, 20], [0, 25], [-4, 20]]);
    ctx.fill();
    ctx.restore();

    // Rear engine blocks with flickering exhaust glow
    ctx.fillStyle = M('#3a3430');
    ctx.beginPath(); ctx.rect(-70, -10, 8, 7); ctx.fill();
    outline(ctx, M);
    ctx.beginPath(); ctx.rect(-70, 3, 8, 7); ctx.fill();
    outline(ctx, M);
    const fl = 0.6 + 0.4 * Math.sin(time * 30 + p.phase);
    glow(ctx, -72, -6.5, 12 * fl, '255,150,50', 0.8);
    glow(ctx, -72, 6.5, 12 * fl, '255,150,50', 0.8);

    // Main hull and nose
    ctx.fillStyle = vgrad(ctx, -14, 12, '#a8977f', '#4e4438', M);
    roundRect(ctx, -62, -14, 124, 26, 12);
    ctx.fill();
    outline(ctx, M);
    poly(ctx, [[60, -12], [80, -2], [78, 4], [60, 12]]);
    ctx.fillStyle = vgrad(ctx, -14, 12, '#a8977f', '#4e4438', M);
    ctx.fill();
    outline(ctx, M);

    // Panel seams, paint stripe, top highlight
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const x of [-36, -12, 12, 36]) {
      ctx.moveTo(x, -12);
      ctx.lineTo(x, 10);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,160,80,0.6)';
    ctx.fillRect(-58, -4, 116, 3);
    ctx.strokeStyle = 'rgba(255,240,210,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-50, -11);
    ctx.lineTo(55, -11);
    ctx.stroke();

    // Cockpit window and portholes (lit at night)
    ctx.fillStyle = SW.mix('#9cc8d8', '#ffd27a', N);
    poly(ctx, [[64, -9], [76, -3], [64, -2]]);
    ctx.fill();
    ctx.fillStyle = SW.mix('#5a6a78', '#ffd27a', N);
    for (let k = 0; k < 6; k++) {
      const x = -40 + k * 14;
      circle(ctx, x, -8, 2.5);
      ctx.fill();
      if (N > 0.3) {
        glow(ctx, x, -8, 8, '255,210,120', 0.4 * N);
      }
    }

    // Rotor masts with spinning discs
    const rotorX = [-44, -15, 15, 44];
    for (let k = 0; k < 4; k++) {
      const x = rotorX[k];
      ctx.strokeStyle = M('#4a4038');
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, -12);
      ctx.lineTo(x, -20);
      ctx.stroke();
      ctx.fillStyle = 'rgba(220,225,235,0.35)';
      ellipse(ctx, x, -22, 16, 2.2 + 1.2 * Math.abs(Math.sin(time * 25 + k)));
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = M('#2a2420');
      circle(ctx, x, -22, 2.5);
      ctx.fill();
    }

    // Navigation lights: red on the left tail, green on the nose
    if (Math.sin(time * 3) > 0.3) {
      glow(ctx, -60, -14, 10, '255,40,30', 0.75);
      ctx.fillStyle = '#ff3a1a';
      circle(ctx, -60, -14, 2);
      ctx.fill();
    }
    if (Math.sin(time * 3) < -0.3) {
      glow(ctx, 72, -6, 10, '60,255,90', 0.75);
      ctx.fillStyle = '#3aff5a';
      circle(ctx, 72, -6, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPrey(ctx, p, sx, sy, light, time) {
    const dk = 0.45 * (1 - light.ambient);
    const M = c => SW.mix(c, '#000000', dk);
    const N = 1 - light.ambient;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(p.dir, 1);
    switch (p.kind) {
      case 'smuggler': drawSmuggler(ctx, p, time, M, N); break;
      case 'buggy': drawBuggy(ctx, p, time, M, N); break;
      case 'rigged': drawRigged(ctx, p, time, M, N); break;
      case 'harvester': drawHarvester(ctx, p, time, M, N); break;
      case 'thopter': drawThopter(ctx, p, time, M, N); break;
      case 'transport': drawTransport(ctx, p, time, M, N); break;
    }
    ctx.restore();
  }

  SW.drawPrey = drawPrey;
})();