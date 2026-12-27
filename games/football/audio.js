/* EGYPTIAN LEAGUE · الدوري المصري · sound: synthesised, no files, no CDN. */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});
  var crowdBase = 0, nextClap = 0, nextChant = 0;
  /* The stands are a real recording. Three cuts of the same tape - a France-USA friendly in
     front of 58,241 people, CC0 on Wikimedia Commons (author Romainbehar, 2018-06-09):
     the quiet bed, the roar when the ground reacts, and the whistling jeer at a foul. The
     synthesised noise stays underneath as the fallback for the first tap before they load. */
  var ambEl = null, roarEl = null, jeerEl = null;
  function crowdFile(el, src, loop) {
    if (!el) { try { el = new Audio(src); el.preload = 'auto'; el.loop = !!loop; } catch (e) { return null; } }
    return el;
  }
  function playCrowd(el, level, restart) {
    if (!el || muted) return false;
    try {
      el.volume = Math.max(0, Math.min(1, level * vol.crowd));
      if (restart) el.currentTime = 0;
      var pr = el.play();
      if (pr && pr.catch) pr.catch(function () { });
      return true;
    } catch (e) { return false; }
  }
  var ctx = null, master = null, crowdGain = null, crowdFilter = null, muted = false, ready = false;
  /* item 9: the mix is four buses, the way DLS exposes it, so each layer has its own level */
  var busCrowd = null, busSfx = null, busMusic = null;
  var anCrowd = null, anSfx = null, anMusic = null;
  var vol = { crowd: 1, sfx: 1, music: 1 };
  try {
    var sv = JSON.parse(localStorage.getItem('fb.vol') || 'null');
    if (sv) for (var vk in vol) if (typeof sv[vk] === 'number') vol[vk] = Math.max(0, Math.min(1, sv[vk]));
  } catch (e0) {}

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
    function bus(v) {
      var g = ctx.createGain();
      g.gain.value = v;
      g.connect(master);
      var an = ctx.createAnalyser();
      an.fftSize = 1024;
      g.connect(an);
      return { g: g, an: an };
    }
    var bc = bus(vol.crowd), bs = bus(vol.sfx), bm = bus(vol.music);
    busCrowd = bc.g; anCrowd = bc.an;
    busSfx = bs.g; anSfx = bs.an;
    busMusic = bm.g; anMusic = bm.an;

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
    crowdGain.connect(busCrowd);
    src.start(0);
    ready = true;
    /* the real bed under the synthesised one: it starts on the tap that starts the match, so
       the browser's autoplay rule is already satisfied */
    ambEl = crowdFile(ambEl, 'audio/crowd-ambience.mp3?v=2', true);
    playCrowd(ambEl, 0.34, false);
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
    o.connect(g); g.connect(busSfx || master);
    o.start(); o.stop(ctx.currentTime + attack + decay + 0.02);
  }

  function noiseBurst(peak, decay, freq, q, bus) {
    if (!ready || muted) return;
    var src = ctx.createBufferSource();
    src.buffer = makeNoise(decay + 0.05);
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 1400; f.Q.value = q || 1;
    var g = ctx.createGain();
    env(g, peak, 0.004, decay);
    src.connect(f); f.connect(g); g.connect(bus || busSfx || master);
    src.start();
  }

  var API = {
    init: init,
    setMuted: function (v) {
      muted = !!v;
      if (master) master.gain.value = muted ? 0 : 0.85;
      if (ambEl) { try { if (muted) ambEl.pause(); else playCrowd(ambEl, 0.34, false); } catch (e3) {} }
    },
    isMuted: function () { return muted; },
    kick: function (power) {
      if (!ready) return;
      var p = power == null ? 0.6 : power;
      tone(120 + p * 40, 0.16 * (0.5 + p), 0.004, 0.10, 'sine', 60);
      noiseBurst(0.10 + p * 0.10, 0.055, 1800 + p * 900, 1.2);
    },
    /* A referee's whistle is a real object: a pea in a chamber, and the trill is the pea
       bouncing, which no oscillator does. The sound is a CC0 recording (SpliceSound, via
       Wikimedia Commons) trimmed to the blow; the synthesised version stays as the fallback
       for the first tap before the file has loaded. */
    whistleFile: function () {
      try {
        if (!whistleEl) {
          whistleEl = new Audio('audio/whistle-1a.mp3');
          whistleEl.preload = 'auto';
          whistleEl.volume = Math.min(1, (vol.sfx == null ? 0.8 : vol.sfx) * 1.15);
        }
        whistleEl.currentTime = 0;
        var pr = whistleEl.play();
        if (pr && pr.catch) pr.catch(function () { });
        return true;
      } catch (e) { return false; }
    },
    whistle: function () {
      if (FB.Audio.whistleFile()) return;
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
        o.connect(g); g.connect(busSfx || master);
        o.start(); lfo.start(); o.stop(t + 0.42); lfo.stop(t + 0.42);
      });
    },
    goal: function () {
      if (!ready || muted) return;
      roarEl = crowdFile(roarEl, 'audio/crowd-roar.mp3', false);
      playCrowd(roarEl, 0.95, true);
      if (crowdGain) {
        var t = ctx.currentTime;
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
        crowdGain.gain.linearRampToValueAtTime(0.34, t + 0.18);
        crowdGain.gain.linearRampToValueAtTime(0.055, t + 4.2);
        crowdBase = 0;
      }
      noiseBurst(0.22, 0.7, 900, 0.7, busCrowd);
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
      if (t > nextChant) {
        nextChant = t + 22 + Math.random() * 20;
        if (excite > 0.25) setTimeout(function () { API.chant(); }, 120);
      }
      if (excite > 0.55 && t > nextClap) {
        var n = 3, k;
        for (k = 0; k < n; k++) (function (d, ex) {
          setTimeout(function () { noiseBurst(0.03 + ex * 0.03, 0.05, 2400, 1.4, busCrowd); }, d);
        })(k * 190, excite);
        nextClap = t + 1.7;
      }
    },
    switchPlayer: function () { noiseBurst(0.05, 0.04, 2600, 1.6); },
    post: function () { tone(420, 0.13, 0.002, 0.35, 'triangle', 260); },
    slide: function () { noiseBurst(0.09, 0.22, 900, 0.6); },
    dive: function () { noiseBurst(0.06, 0.18, 500, 0.8); },
    /* a wordless chant from the stands, no words and no club song: a rhythm, not a lyric */
    chant: function () {
      if (!ready || muted) return;
      var t = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = makeNoise(2.2);
      var f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 430; f.Q.value = 3.2;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.17, t + 0.25);
      g.gain.setValueAtTime(0.17, t + 1.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      /* the rhythm of a crowd chant: the filter opens and closes three times */
      for (var i = 0; i < 3; i++) {
        f.frequency.setValueAtTime(430, t + i * 0.7);
        f.frequency.linearRampToValueAtTime(700, t + i * 0.7 + 0.22);
        f.frequency.linearRampToValueAtTime(380, t + i * 0.7 + 0.5);
      }
      src.connect(f); f.connect(g); g.connect(busCrowd);
      src.start(t); src.stop(t + 2.25);
      [0, 0.7, 1.4].forEach(function (d) { setTimeout(function () { tone(196, 0.05, 0.05, 0.3, 'triangle'); }, d * 1000); });
    },
    /* the PA: a two-note chime, deliberately muffled and far away. No voice, no announcer. */
    pa: function () {
      if (!ready || muted) return;
      var t = ctx.currentTime;
      [[784, 0], [1175, 0.22]].forEach(function (pair) {
        var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'sine'; o.frequency.value = pair[0];
        f.type = 'lowpass'; f.frequency.value = 1500;
        g.gain.setValueAtTime(0.0001, t + pair[1]);
        g.gain.exponentialRampToValueAtTime(0.045, t + pair[1] + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + pair[1] + 0.34);
        o.connect(f); f.connect(g); g.connect(busSfx || master);
        o.start(t + pair[1]); o.stop(t + pair[1] + 0.36);
      });
    },
    /* a sending-off: the ground boos, low and long */
    redCard: function () {
      if (!ready || muted) return;
      jeerEl = crowdFile(jeerEl, 'audio/crowd-jeer.mp3', false);
      playCrowd(jeerEl, 0.8, true);
      noiseBurst(0.20, 1.5, 260, 0.5, busCrowd);
      noiseBurst(0.13, 1.1, 180, 0.6, busCrowd);
      if (crowdGain) {
        var t = ctx.currentTime;
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
        crowdGain.gain.linearRampToValueAtTime(0.30, t + 0.5);
        crowdGain.gain.linearRampToValueAtTime(0.055, t + 3.4);
      }
    },
    /* a change: applause from the stand the player walks to */
    subOn: function () {
      if (!ready || muted) return;
      for (var k = 0; k < 9; k++) (function (d) {
        setTimeout(function () { noiseBurst(0.095, 0.06, 2600 + Math.random() * 900, 1.5, busCrowd); }, d);
      })(k * 85);
    },
    /* a save: the collective "ohh" as the ground takes a breath */
    saveOh: function () {
      if (!ready || muted) return;
      if (!ready) return;
      var src = ctx.createBufferSource();
      src.buffer = makeNoise(0.55);
      var f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 1.6;
      var t = ctx.currentTime;
      f.frequency.setValueAtTime(1250, t);
      f.frequency.exponentialRampToValueAtTime(620, t + 0.45);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      src.connect(f); f.connect(g); g.connect(busCrowd);
      src.start(t);
    },
    /* playtest hook: what the three crowd files are doing right now */
    crowdFiles: function () {
      function st(el) { return el ? { paused: el.paused, vol: +el.volume.toFixed(2), t: +el.currentTime.toFixed(2) } : null; }
      return { amb: st(ambEl), roar: st(roarEl), jeer: st(jeerEl) };
    },
    setVolume: function (name, v) {
      if (!(name in vol)) return;
      vol[name] = Math.max(0, Math.min(1, +v || 0));
      var b = name === 'crowd' ? busCrowd : name === 'sfx' ? busSfx : busMusic;
      if (b && ctx) b.gain.setTargetAtTime(vol[name], ctx.currentTime, 0.05);
      if (name === 'crowd' && ambEl) { try { ambEl.volume = Math.max(0, Math.min(1, 0.34 * vol.crowd)); } catch (e2) {} }
      try { localStorage.setItem('fb.vol', JSON.stringify(vol)); } catch (e) {}
    },
    volumes: function () { return { crowd: vol.crowd, sfx: vol.sfx, music: vol.music }; },
    /* the mix can be tapped for a recording: the master bus is connected to whatever node is passed */
    tap: function (node) { if (master && node) { try { master.connect(node); return true; } catch (e) { return false; } } return false; },
    ctxOf: function () { return ctx; },
    /* the level of each bus, for the mix reading: rms of what is actually going out */
    meter: function () {
      if (!ready) return null;
      function rms(an) {
        if (!an) return 0;
        var b = new Float32Array(an.fftSize);
        an.getFloatTimeDomainData(b);
        var s = 0;
        for (var i = 0; i < b.length; i++) s += b[i] * b[i];
        return Math.sqrt(s / b.length);
      }
      return { crowd: rms(anCrowd), sfx: rms(anSfx), music: rms(anMusic), vol: { crowd: vol.crowd, sfx: vol.sfx, music: vol.music } };
    },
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
