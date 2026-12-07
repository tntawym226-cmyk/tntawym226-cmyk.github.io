/* EGYPTIAN LEAGUE · الدوري المصري · sound: synthesised, no files, no CDN. */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});
  var crowdBase = 0, nextClap = 0;
  var ctx = null, master = null, crowdGain = null, crowdFilter = null, muted = false, ready = false;

  function makeNoise(sec) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * sec));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);

    var src = ctx.createBufferSource();
    src.buffer = makeNoise(3);
    src.loop = true;
    crowdFilter = ctx.createBiquadFilter();
    crowdFilter.type = 'bandpass';
    crowdFilter.frequency.value = 620;
    crowdFilter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.055;
    src.connect(crowdFilter);
    crowdFilter.connect(crowdGain);
    crowdGain.connect(master);
    src.start(0);
    ready = true;
    return ctx;
  }

  function env(node, peak, attack, decay) {
    var t = ctx.currentTime;
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function tone(freq, peak, attack, decay, type, slideTo) {
    if (!ready || muted) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + attack + decay);
    env(g, peak, attack, decay);
    o.connect(g); g.connect(master);
    o.start(); o.stop(ctx.currentTime + attack + decay + 0.02);
  }

  function noiseBurst(peak, decay, freq, q) {
    if (!ready || muted) return;
    var src = ctx.createBufferSource();
    src.buffer = makeNoise(decay + 0.05);
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 1400; f.Q.value = q || 1;
    var g = ctx.createGain();
    env(g, peak, 0.004, decay);
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  var API = {
    init: init,
    setMuted: function (v) {
      muted = !!v;
      if (master) master.gain.value = muted ? 0 : 0.85;
    },
    isMuted: function () { return muted; },
    kick: function (power) {
      if (!ready) return;
      var p = power == null ? 0.6 : power;
      tone(120 + p * 40, 0.16 * (0.5 + p), 0.004, 0.10, 'sine', 60);
      noiseBurst(0.10 + p * 0.10, 0.055, 1800 + p * 900, 1.2);
    },
    whistle: function () {
      if (!ready) return;
      var t = ctx.currentTime;
      [2350, 2950].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        var lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 22 + i * 3; lg.gain.value = 55;
        lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.055, t + 0.03);
        g.gain.setValueAtTime(0.055, t + 0.26);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g); g.connect(master);
        o.start(); lfo.start(); o.stop(t + 0.42); lfo.stop(t + 0.42);
      });
    },
    goal: function () {
      if (!ready || muted) return;
      if (crowdGain) {
        var t = ctx.currentTime;
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
        crowdGain.gain.linearRampToValueAtTime(0.34, t + 0.18);
        crowdGain.gain.linearRampToValueAtTime(0.055, t + 4.2);
        crowdBase = 0;
      }
      noiseBurst(0.22, 0.7, 900, 0.7);
      [523.25, 659.25, 783.99].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.10, 0.02, 0.9, 'triangle'); }, i * 90);
      });
    },
    catchBall: function () { noiseBurst(0.09, 0.09, 1100, 1.0); },
    head: function () { tone(190, 0.13, 0.003, 0.09, 'sine', 105); noiseBurst(0.07, 0.05, 800, 1.2); },
    thud: function () { tone(95, 0.15, 0.003, 0.12, 'sine', 55); noiseBurst(0.07, 0.07, 500, 0.9); },
    bounce: function (v) { tone(150 + 60 * (v || 0.5), 0.07 * (0.4 + (v || 0.5)), 0.002, 0.08, 'sine', 90); },
    /* crowd follows the game: louder and brighter near a goal, with clapping when it heats up */
    tick: function (excite, dt) {
      if (!ready || !crowdGain || muted) return;
      var t = ctx.currentTime;
      var target = 0.05 + excite * 0.09;
      crowdGain.gain.setTargetAtTime(Math.max(target, crowdBase), t, 0.4);
      if (crowdFilter) crowdFilter.frequency.setTargetAtTime(520 + excite * 520, t, 0.5);
      if (excite > 0.55 && t > nextClap) {
        var n = 3, k;
        for (k = 0; k < n; k++) setTimeout(function () { noiseBurst(0.03 + excite * 0.03, 0.05, 2400, 1.4); }, k * 190);
        nextClap = t + 1.7;
      }
    },
    switchPlayer: function () { noiseBurst(0.05, 0.04, 2600, 1.6); },
    post: function () { tone(420, 0.13, 0.002, 0.35, 'triangle', 260); },
    slide: function () { noiseBurst(0.09, 0.22, 900, 0.6); },
    dive: function () { noiseBurst(0.06, 0.18, 500, 0.8); },
    crowdSwell: function (amount) {
      if (!ready || !crowdGain || muted) return;
      var t = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
      crowdGain.gain.linearRampToValueAtTime(0.06 + amount * 0.16, t + 0.4);
      crowdGain.gain.linearRampToValueAtTime(0.055, t + 2.6);
    }
  };

  FB.Audio = API;
})();
