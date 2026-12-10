(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  let trauma = 0, slowT = 0, slowDur = 0, slowK = 1, t = 0;
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function reset() {
    trauma = 0; slowT = 0; slowK = 1;
  }

  function kick(a) {
    if (calm) return;
    trauma = Math.min(1, trauma + a);
  }

  function slow(dur, k) {
    slowT = dur; slowDur = dur; slowK = k;
  }

  function update(dt) {
    t += dt;
    trauma = Math.max(0, trauma - dt * 1.8);
    slowT = Math.max(0, slowT - dt);
  }

  function scale() {
    if (slowT <= 0) return 1;
    const u = slowT / slowDur;
    return u > 0.33 ? slowK : slowK + (1 - slowK) * (1 - u / 0.33);
  }

  function offset() {
    const s = trauma * trauma * 22;
    return {
      x: s * (Math.sin(t * 61.3) * 0.6 + Math.sin(t * 37.1) * 0.4),
      y: s * (Math.sin(t * 53.7 + 1.3) * 0.6 + Math.sin(t * 29.9 + 0.7) * 0.4)
    };
  }

  SW.fx = { reset, kick, slow, update, scale, offset };
})();