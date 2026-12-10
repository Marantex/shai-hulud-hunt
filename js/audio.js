(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  let ac = null, master = null, noiseBuf = null, delay = null;
  const wind = { src: null, filter: null, gain: null };
  const rumble = { filter: null, gain: null, osc: null, oscGain: null };
  let muted = false;
  try { muted = localStorage.getItem('sw2-muted') === '1'; } catch (e) { /* storage unavailable */ }
  let gamePaused = false;
  let thumpTimer = 0, lfo = 0;

  function init() {
    if (ac) { wake(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }

    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ac.destination);

    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    wind.src = ac.createBufferSource();
    wind.src.buffer = noiseBuf; wind.src.loop = true;
    wind.filter = ac.createBiquadFilter();
    wind.filter.type = 'bandpass'; wind.filter.frequency.value = 500; wind.filter.Q.value = 0.8;
    wind.gain = ac.createGain(); wind.gain.gain.value = 0;
    wind.src.connect(wind.filter); wind.filter.connect(wind.gain); wind.gain.connect(master);
    wind.src.start();

    const rSrc = ac.createBufferSource();
    rSrc.buffer = noiseBuf; rSrc.loop = true;
    rumble.filter = ac.createBiquadFilter();
    rumble.filter.type = 'lowpass'; rumble.filter.frequency.value = 140; rumble.filter.Q.value = 1;
    rumble.gain = ac.createGain(); rumble.gain.gain.value = 0;
    rSrc.connect(rumble.filter); rumble.filter.connect(rumble.gain); rumble.gain.connect(master);
    rSrc.start();

    rumble.osc = ac.createOscillator();
    rumble.osc.type = 'sine'; rumble.osc.frequency.value = 38;
    rumble.oscGain = ac.createGain(); rumble.oscGain.gain.value = 0;
    rumble.osc.connect(rumble.oscGain); rumble.oscGain.connect(master);
    rumble.osc.start();

    // Feedback delay bus for the spice chime.
    delay = ac.createDelay(1);
    delay.delayTime.value = 0.19;
    const fb = ac.createGain(); fb.gain.value = 0.35;
    delay.connect(fb); fb.connect(delay); delay.connect(master);
  }

  function thump(power) {
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.55 * power, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + 0.25);
    osc.onended = function () { osc.disconnect(); g.disconnect(); };

    const click = ac.createBufferSource();
    click.buffer = noiseBuf;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 1800;
    const cg = ac.createGain();
    cg.gain.setValueAtTime(0.15 * power, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    click.connect(hp); hp.connect(cg); cg.connect(master);
    click.start(t); click.stop(t + 0.03);
    click.onended = function () { click.disconnect(); hp.disconnect(); cg.disconnect(); };
  }

  function update(s) {
    if (!ac) return;
    lfo += 1 / 120;
    const t = ac.currentTime;
    wind.gain.gain.setTargetAtTime(0.02 + 0.22 * s.storm, t, 0.15);
    wind.filter.frequency.setTargetAtTime(420 + 900 * s.storm + 160 * Math.sin(lfo * 0.35), t, 0.15);
    const k = s.playing ? s.under * (0.25 + 0.75 * s.speed) : 0;
    rumble.gain.gain.setTargetAtTime(0.35 * k, t, 0.15);
    rumble.oscGain.gain.setTargetAtTime(0.25 * k, t, 0.15);
    rumble.filter.frequency.setTargetAtTime(100 + 120 * s.speed, t, 0.15);
    if (s.thumper > 0.05) {
      thumpTimer -= 1 / 120;
      if (thumpTimer <= 0) { thump(s.thumper); thumpTimer = 0.9; }
    } else {
      thumpTimer = 0;
    }
  }

  function splash(power) {
    if (!ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800 + 1400 * power, t);
    lp.frequency.exponentialRampToValueAtTime(120, t + 0.55);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.25 + 0.45 * power, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(t, Math.random() * 1.2); src.stop(t + 0.8);
    src.onended = function () { src.disconnect(); lp.disconnect(); g.disconnect(); };

    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.3);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.4 * power, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(og); og.connect(master);
    osc.start(t); osc.stop(t + 0.8);
    osc.onended = function () { osc.disconnect(); og.disconnect(); };
  }

  function boom() {
    if (!ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(80, t + 0.9);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.9, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(t, Math.random() * 1.2); src.stop(t + 1.1);
    src.onended = function () { src.disconnect(); lp.disconnect(); g.disconnect(); };

    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.5);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.7, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(og); og.connect(master);
    osc.start(t); osc.stop(t + 0.7);
    osc.onended = function () { osc.disconnect(); og.disconnect(); };
  }

  function hurt() {
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.45);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.35, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    osc.connect(lp); lp.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + 0.55);
    osc.onended = function () { osc.disconnect(); lp.disconnect(); g.disconnect(); };
  }

  function eat(kind) {
    if (!ac) return;
    const m = { smuggler: 1.3, buggy: 1, thopter: 1, harvester: 0.6, transport: 0.7 }[kind] || 1;
    const t = ac.currentTime;

    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900 * m;
    bp.Q.value = 1.2;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t, Math.random() * 1.2); src.stop(t + 0.3);
    src.onended = function () { src.disconnect(); bp.disconnect(); g.disconnect(); };

    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140 * m, t);
    osc.frequency.exponentialRampToValueAtTime(60 * m, t + 0.2);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.4, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(og); og.connect(master);
    osc.start(t); osc.stop(t + 0.3);
    osc.onended = function () { osc.disconnect(); og.disconnect(); };
  }

  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

  function chime(step) {
    if (!ac) return;
    const f = Math.min(SCALE[step % 6] * (step >= 6 ? 2 : 1), 2093);
    const t = ac.currentTime;
    const env = ac.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(1, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    env.connect(master); env.connect(delay);
    const parts = [[1, 0.18], [2.01, 0.07], [3.03, 0.035]];
    for (let i = 0; i < parts.length; i++) {
      const o = ac.createOscillator();
      o.type = 'sine'; o.frequency.value = f * parts[i][0];
      const g = ac.createGain(); g.gain.value = parts[i][1];
      o.connect(g); g.connect(env);
      o.start(t); o.stop(t + 1.5);
      o.onended = function () { o.disconnect(); g.disconnect(); };
    }
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('sw2-muted', muted ? '1' : '0'); } catch (e) { /* storage unavailable */ }
    if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.7, ac.currentTime, 0.05);
    wake();
    return muted;
  }

  function isMuted() { return muted; }

  function setPaused(b) {
    gamePaused = b;
    if (!ac) return;
    if (b) ac.suspend(); else wake();
  }

  function rebuild() {
    const old = ac;
    ac = null;
    if (old && old.state !== 'closed') old.close().catch(function () {});
    init();
  }

  function wake() {
    if (!ac || gamePaused || document.hidden) return;
    if (ac.state === 'closed') { rebuild(); return; }
    if (ac.state === 'running') return;
    const p = ac.resume();
    if (p && p.then) {
      p.then(function () {
        if (ac && ac.state !== 'running' && !gamePaused && !document.hidden) rebuild();
      }).catch(function () {
        if (!gamePaused && !document.hidden) rebuild();
      });
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else wake();
  });
  ['pointerdown', 'touchend', 'keydown'].forEach(function (name) {
    window.addEventListener(name, wake, true);
  });

  SW.audio = { init: init, update: update, splash: splash, chime: chime, boom: boom, hurt: hurt, eat: eat, toggleMute: toggleMute, isMuted: isMuted, setPaused: setPaused, wake: wake };
})();