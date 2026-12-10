(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const keys = {};
  const pressed = { pause: false, fps: false, mute: false };
  const joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let boostId = null;
  let touchMode = false;

  function clearJoy() {
    joy.active = false;
    joy.id = null;
    joy.ox = joy.oy = joy.x = joy.y = 0;
  }

  function clearKeys() {
    for (const code in keys) keys[code] = false;
  }

  // Keyboard listeners are attached once at load; init() only adds canvas ones.
  window.addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyP' || e.code === 'Escape') pressed.pause = true;
    else if (e.code === 'KeyF') pressed.fps = true;
    else if (e.code === 'KeyM') pressed.mute = true;
  });

  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
  });

  window.addEventListener('blur', function () {
    clearKeys();
    clearJoy();
    boostId = null;
  });

  function isTouch(e) {
    if (e.pointerType !== 'touch') return false;
    e.preventDefault();
    return true;
  }

  function init(canvas) {
    canvas.addEventListener('pointerdown', function (e) {
      if (!isTouch(e)) return;
      touchMode = true;
      const x = e.clientX, y = e.clientY;
      if (x < window.innerWidth / 2 && !joy.active) {
        joy.active = true;
        joy.id = e.pointerId;
        joy.ox = x; joy.oy = y;
        joy.x = x; joy.y = y;
      } else if (boostId === null) {
        boostId = e.pointerId;
      }
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!isTouch(e)) return;
      if (e.pointerId === joy.id) {
        joy.x = e.clientX;
        joy.y = e.clientY;
      }
    });

    function release(e) {
      if (!isTouch(e)) return;
      if (e.pointerId === joy.id) {
        joy.active = false;
        joy.id = null;
      } else if (e.pointerId === boostId) {
        boostId = null;
      }
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  function keyboardDir() {
    let kx = ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
    let ky = ((keys.ArrowDown || keys.KeyS) ? 1 : 0) - ((keys.ArrowUp || keys.KeyW) ? 1 : 0);
    if (kx !== 0 && ky !== 0) {
      kx *= Math.SQRT1_2;
      ky *= Math.SQRT1_2;
    }
    return { dx: kx, dy: ky };
  }

  function joyDir() {
    const vx = joy.x - joy.ox;
    const vy = joy.y - joy.oy;
    const len = Math.hypot(vx, vy);
    if (len < 12) return { dx: 0, dy: 0 };
    return { dx: vx / len, dy: vy / len };
  }

  function getState() {
    const dir = joy.active ? joyDir() : keyboardDir();
    return { dx: dir.dx, dy: dir.dy, boost: !!keys.Space || boostId !== null };
  }

  function consume(name) {
    const v = pressed[name];
    pressed[name] = false;
    return v;
  }

  function joystick() {
    let x = joy.x, y = joy.y;
    const vx = x - joy.ox, vy = y - joy.oy;
    const len = Math.hypot(vx, vy);
    if (len > 60) {
      x = joy.ox + vx / len * 60;
      y = joy.oy + vy / len * 60;
    }
    return { active: joy.active, ox: joy.ox, oy: joy.oy, x: x, y: y };
  }

  function reset() {
    clearKeys();
    pressed.pause = false;
    pressed.fps = false;
    pressed.mute = false;
    clearJoy();
    boostId = null;
  }

  SW.input = {
    init: init,
    getState: getState,
    consume: consume,
    joystick: joystick,
    reset: reset,
    get touchMode() { return touchMode; }
  };
})();