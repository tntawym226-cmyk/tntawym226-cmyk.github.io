/* عدّاء (RUNNER) — المحرك. كله مرسوم بالكود: مفيش مكتبات، مفيش صور، مفيش نت. */
(function () {
  "use strict";

  var B = window.RUNNER || {};
  var LEVELS = window.RUNNER_LEVELS || [];
  var STORE = "runner.v1";

  var VIEW_H = 260;      /* ارتفاع المشهد بوحدات اللعبة */
  var GROUND_AT = 0.80;  /* مكان خط الأرض من ارتفاع الكانفس */
  /* الفيزياء كلها في sim.js — نفس الملف بيتحمّل في نود للاختبار، فمفيش نسخة تانية من الأرقام. */
  var SIM = window.RUNNER_SIM;
  var PW = SIM.K.PW, PH = SIM.K.PH;
  var TAP_DELAY = 0.075; /* نافذة صغيرة تفرق بين الدوسة والسحبة لتحت */

  /* ---------------- أدوات ---------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  /* الأرقام لاتيني على شاشة اللعب: العدّادات والوقت وأرقام المراحل. النص عربي زي ما هو. */
  function num(n) {
    return String(n);
  }
  function fmt(t) {
    if (t == null || !isFinite(t)) return "—";
    var s = Math.max(0, t);
    var m = Math.floor(s / 60), r = s - m * 60;
    var txt = (r < 10 ? "0" : "") + num(r.toFixed(2));
    return m > 0 ? num(m) + ":" + txt : txt;
  }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------------- الصوت: كله متولّد في الكود ---------------- */
  var sfx = (function () {
    var ac = null, on = true, last = {};
    function ctx() {
      if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
      if (ac.state === "suspended") ac.resume();
      return ac;
    }
    function tone(f0, f1, dur, type, vol, delay) {
      if (!on) return;
      var a = ctx(); if (!a) return;
      var t0 = a.currentTime + (delay || 0);
      var o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(a.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
    function noise(dur, vol, hp) {
      if (!on) return;
      var a = ctx(); if (!a) return;
      var n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = a.createBufferSource(); src.buffer = buf;
      var f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp || 700;
      var g = a.createGain(); g.gain.value = vol || 0.1;
      src.connect(f); f.connect(g); g.connect(a.destination); src.start();
    }
    return {
      set: function (v) { on = !!v; },
      get: function () { return on; },
      jump: function () { tone(360, 620, 0.13, "triangle", 0.16); },
      land: function () { tone(150, 80, 0.09, "sine", 0.13); },
      slide: function () { noise(0.22, 0.07, 1400); },
      die: function () { tone(300, 70, 0.34, "sawtooth", 0.14); noise(0.2, 0.09, 300); },
      win: function () { tone(520, 660, 0.12, "triangle", 0.14); tone(660, 880, 0.16, "triangle", 0.13, 0.11); tone(880, 1180, 0.22, "triangle", 0.12, 0.24); },
      tap: function () { tone(700, 900, 0.05, "square", 0.05); },
      coin: function (n) {
        var k = Math.min(n || 1, 12);
        var f = 660 * Math.pow(1.0595, k);
        tone(f, f * 1.45, 0.085, "triangle", 0.10);
        tone(f * 2, f * 2.15, 0.06, "sine", 0.045, 0.028);
      }
    };
  })();

  /* ---------------- الحفظ ---------------- */
  var save = { unlocked: 1, best: {}, medal: {}, bestPct: {}, sound: true };
  function loadSave() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          save.unlocked = clamp(d.unlocked || 1, 1, LEVELS.length);
          save.best = d.best || {};
          save.bestPct = d.bestPct || {};
          save.medal = d.medal || {};
          save.sound = d.sound !== false;
        }
      }
    } catch (e) {}
  }
  function writeSave() {
    try { localStorage.setItem(STORE, JSON.stringify({ unlocked: save.unlocked, best: save.best, medal: save.medal, bestPct: save.bestPct, sound: save.sound })); } catch (e) {}
  }

  /* ---------------- الثيمات: كل واحد له سما وألوان وشكل مختلف ---------------- */
  var THEMES = {
    street: {
      sky: ["#FFE0B0", "#FFB07A", "#F2765C", "#6B4A6E", "#2A2140"],
      sun: { x: 0.74, y: 0.30, r: 34, c: "#FFF0C8", glow: "rgba(255,222,160,.55)" },
      far: { c: "#7C5570", p: 0.12, kind: "city", base: 0.70, h: 1.0 },
      mid: { c: "#4A3350", p: 0.34, kind: "palms", base: 0.80, h: 1.0 },
      ground: { top: "#5B4257", face: "#2C2233", edge: "#FFD9A0", mark: "rgba(255,235,200,.35)" },
      haze: "rgba(255,170,120,.10)"
    },
    roofs: {
      sky: ["#F6C7A6", "#C58BA8", "#7E5F9C", "#3C2E5E", "#1C1733"],
      sun: { x: 0.24, y: 0.26, r: 26, c: "#FFF2D4", glow: "rgba(255,230,190,.4)" },
      far: { c: "#6B4E7E", p: 0.10, kind: "skyline", base: 0.66, h: 1.0 },
      mid: { c: "#3B2B4C", p: 0.32, kind: "tanks", base: 0.80, h: 1.0 },
      ground: { top: "#4C3A5C", face: "#241B30", edge: "#FFC79B", mark: "rgba(255,215,180,.22)" },
      haze: "rgba(180,140,220,.12)"
    },
    desert: {
      sky: ["#FFEFC4", "#FFD98A", "#FFAE5C", "#E0763F", "#7A3A38"],
      sun: { x: 0.62, y: 0.34, r: 40, c: "#FFF7DC", glow: "rgba(255,220,150,.6)" },
      far: { c: "#C97B52", p: 0.10, kind: "pyramids", base: 0.74, h: 1.0 },
      mid: { c: "#9E5B3C", p: 0.30, kind: "dunes", base: 0.80, h: 1.0 },
      ground: { top: "#D79A5C", face: "#7A4A2E", edge: "#FFE7B4", mark: "rgba(255,240,200,.4)" },
      haze: "rgba(255,190,120,.14)"
    },
    night: {
      sky: ["#1B1B3A", "#241E44", "#2E2350", "#3A2A58", "#181328"],
      sun: { x: 0.78, y: 0.22, r: 24, c: "#F4F1FF", glow: "rgba(200,200,255,.28)" },
      far: { c: "#1E1A36", p: 0.10, kind: "skyline", base: 0.70, h: 1.0, lit: "#FFC46B" },
      mid: { c: "#2A2342", p: 0.32, kind: "tanks", base: 0.80, h: 1.0, lit: "#FFB457" },
      ground: { top: "#332A48", face: "#191428", edge: "#9FE6DC", mark: "rgba(159,230,220,.28)" },
      haze: "rgba(120,120,220,.12)",
      stars: 1
    },
    nile: {
      sky: ["#FFD9C0", "#FFAE9A", "#E4829B", "#8E5C93", "#2E2A52"],
      sun: { x: 0.30, y: 0.36, r: 30, c: "#FFEFD0", glow: "rgba(255,210,170,.5)" },
      far: { c: "#6E5478", p: 0.10, kind: "skyline", base: 0.70, h: 1.0 },
      mid: { c: "#3E3352", p: 0.30, kind: "boats", base: 0.80, h: 1.0 },
      ground: { top: "#3B3152", face: "#1E1A2E", edge: "#FFD3B0", mark: "rgba(255,215,180,.28)" },
      haze: "rgba(255,160,160,.12)"
    }
  };

  /* ---------------- رسم الخلفيات ---------------- */
  function paintLayer(g, th, L, camX, W, H, scale, camY) {
    var viewW = W / scale, x0 = camX * L.p, x1 = x0 + viewW + 60, i, k, bx, by = (0 - camY) * scale;
    g.fillStyle = L.c;
    if (L.kind === "city" || L.kind === "skyline") {
      var S = L.kind === "city" ? 76 : 58;
      for (i = Math.floor(x0 / S) - 1; i * S < x1; i++) {
        var r1 = hash(i * 1.7 + L.p * 13), r2 = hash(i * 3.1 + 5);
        var w = (L.kind === "city" ? 44 : 26) + r1 * 40;
        var h = (L.kind === "city" ? 52 : 78) + r2 * 96 * L.h;
        bx = (i * S + r1 * 16 - x0) * scale;
        var bw = w * scale, bh = h * scale;
        g.fillRect(bx, by - bh, bw + 0.6, bh);
        if (L.lit) {
          for (k = 0; k < 7; k++) {
            var wr = hash(i * 5.3 + k * 2.7);
            if (wr < 0.45) continue;
            var wx = bx + (0.18 + (k % 3) * 0.3) * bw, wy = by - bh + (0.14 + Math.floor(k / 3) * 0.26) * bh;
            g.fillStyle = L.lit;
            g.globalAlpha = 0.55 + wr * 0.45;
            g.fillRect(wx, wy, Math.max(1.5, bw * 0.13), Math.max(2, bh * 0.07));
            g.globalAlpha = 1;
          }
          g.fillStyle = L.c;
        } else {
          for (k = 0; k < 6; k++) {
            var wr2 = hash(i * 5.3 + k * 2.7);
            if (wr2 < 0.4) continue;
            g.fillStyle = "rgba(0,0,0,.13)";
            g.fillRect(bx + (0.2 + (k % 2) * 0.36) * bw, by - bh + (0.16 + Math.floor(k / 2) * 0.28) * bh, bw * 0.15, bh * 0.09);
          }
          g.fillStyle = L.c;
        }
      }
    } else if (L.kind === "palms") {
      var S2 = 108;
      for (i = Math.floor(x0 / S2) - 1; i * S2 < x1; i++) {
        var rr = hash(i * 2.3 + 9);
        bx = (i * S2 + rr * 40 - x0) * scale;
        var hh = (62 + rr * 34) * scale, tx = bx + (rr > 0.5 ? 6 : -6) * scale;
        g.strokeStyle = L.c; g.lineWidth = 4.5 * scale; g.lineCap = "round";
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(tx, by - hh * 0.6, tx + 4 * scale, by - hh); g.stroke();
        g.lineWidth = 3.4 * scale;
        for (k = 0; k < 5; k++) {
          var a = -0.5 + k * 0.42;
          g.beginPath(); g.moveTo(tx + 4 * scale, by - hh);
          g.quadraticCurveTo(tx + Math.cos(a) * 16 * scale, by - hh - 12 * scale, tx + Math.cos(a) * 26 * scale, by - hh + Math.sin(a) * 16 * scale);
          g.stroke();
        }
      }
    } else if (L.kind === "tanks") {
      var S3 = 92;
      for (i = Math.floor(x0 / S3) - 1; i * S3 < x1; i++) {
        var r3 = hash(i * 4.1 + 2);
        bx = (i * S3 + r3 * 34 - x0) * scale;
        var tw = (14 + r3 * 10) * scale, th2 = (18 + r3 * 12) * scale;
        g.fillRect(bx, by - th2, tw, th2);
        g.fillRect(bx - 2 * scale, by - th2 - 3 * scale, tw + 4 * scale, 3 * scale);
        if (r3 > 0.45) {
          g.strokeStyle = L.c; g.lineWidth = 2 * scale;
          g.beginPath(); g.moveTo(bx + tw * 0.6, by - th2 - 3 * scale); g.lineTo(bx + tw * 0.6, by - th2 - 26 * scale); g.stroke();
          g.beginPath(); g.moveTo(bx + tw * 0.2, by - th2 - 20 * scale); g.lineTo(bx + tw * 1.0, by - th2 - 20 * scale); g.stroke();
          if (L.lit) { g.fillStyle = L.lit; g.beginPath(); g.arc(bx + tw * 0.6, by - th2 - 28 * scale, 2.2 * scale, 0, 7); g.fill(); g.fillStyle = L.c; }
        }
      }
    } else if (L.kind === "pyramids") {
      var S4 = 260;
      for (i = Math.floor(x0 / S4) - 1; i * S4 < x1; i++) {
        var r4 = hash(i * 1.3 + 7), pw = (120 + r4 * 90) * scale, ph = (70 + r4 * 60) * scale;
        bx = (i * S4 + r4 * 90 - x0) * scale;
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + pw * 0.5, by - ph); g.lineTo(bx + pw, by); g.closePath(); g.fill();
      }
    } else if (L.kind === "dunes") {
      g.beginPath(); g.moveTo(0, by);
      for (i = 0; i <= 40; i++) {
        var dx = i / 40 * W;
        var wv = (i / 40 * 4 + x0 / 200);
        g.lineTo(dx, by - (14 + Math.sin(wv * 2.1) * 9 + Math.sin(wv * 5.3) * 4) * scale);
      }
      g.lineTo(W, by); g.closePath(); g.fill();
    } else if (L.kind === "boats") {
      var S5 = 150;
      for (i = Math.floor(x0 / S5) - 1; i * S5 < x1; i++) {
        var r5 = hash(i * 3.7 + 4);
        bx = (i * S5 + r5 * 60 - x0) * scale;
        var sail = (22 + r5 * 18) * scale;
        g.beginPath(); g.moveTo(bx - 16 * scale, by - 6 * scale); g.lineTo(bx + 18 * scale, by - 6 * scale); g.lineTo(bx + 10 * scale, by + 1 * scale); g.lineTo(bx - 12 * scale, by + 1 * scale); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(bx, by - 6 * scale); g.lineTo(bx, by - 6 * scale - sail); g.lineTo(bx + 14 * scale, by - 8 * scale); g.closePath(); g.fill();
      }
    }
  }

  function drawSky(g, th, W, H, scale, camY, t, seed) {
    var grd = g.createLinearGradient(0, 0, 0, H);
    for (var i = 0; i < th.sky.length; i++) grd.addColorStop(i / (th.sky.length - 1), th.sky[i]);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    if (th.stars) {
      for (var s = 0; s < 46; s++) {
        var sx = hash(s * 2.1 + seed) * W, sy = hash(s * 5.7 + 3) * H * 0.55;
        var tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + s));
        g.globalAlpha = 0.35 + tw * 0.6;
        g.fillStyle = "#FFF8E8";
        g.fillRect(sx, sy, 1.6, 1.6);
      }
      g.globalAlpha = 1;
    }
    if (th.sun) {
      var cx = th.sun.x * W, cy = th.sun.y * H, r = th.sun.r * scale * 0.55;
      var gl = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 4.2);
      gl.addColorStop(0, th.sun.glow); gl.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r * 4.2, 0, 7); g.fill();
      g.fillStyle = th.sun.c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    }
  }

  /* ---------------- الأرض والحفر ---------------- */
  function drawGround(g, th, lvl, camX, W, H, scale, camY) {
    var viewW = W / scale, x0 = camX - 30, x1 = camX + viewW + 30, by = (0 - camY) * scale;
    var topH = Math.max(3, 7 * scale), edgeH = Math.max(1.6, 2.4 * scale);
    for (var i = 0; i < lvl.spans.length; i++) {
      var sp = lvl.spans[i];
      if (sp.x1 < x0 || sp.x0 > x1) continue;
      var a = Math.max(sp.x0, x0), b = Math.min(sp.x1, x1);
      var ax = (a - camX) * scale, bw = (b - a) * scale;
      g.fillStyle = th.ground.face; g.fillRect(ax, by, bw, H - by);
      g.fillStyle = th.ground.top; g.fillRect(ax, by, bw, topH);
      g.fillStyle = th.ground.edge; g.fillRect(ax, by, bw, edgeH);
      g.fillStyle = th.ground.mark;
      for (var m = Math.ceil(a / 52) * 52; m < b; m += 52) {
        var mx = (m - camX) * scale;
        g.fillRect(mx, by + topH * 0.55, 22 * scale, Math.max(1.4, 2 * scale));
      }
      if (sp.x0 > x0 - 10) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(ax, by, Math.max(1.5, 3 * scale), H - by); }
      if (sp.x1 < x1 + 10) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(ax + bw - Math.max(1.5, 3 * scale), by, Math.max(1.5, 3 * scale), H - by); }
    }
  }

  /* ---------------- اللاعب ---------------- */
  function drawRunner(g, sx, sy, scale, st, th) {
    var skin = "#FFDCC0", hair = "#241B2B", coat = "#12C4B4", coat2 = "#0E9E92", trouser = "#F4E7D6", scarf = "#FF6B4A";
    g.save();
    g.translate(sx, sy);
    g.scale(scale, scale);
    if (st.dead) g.rotate(clamp(st.deadT * 3.2, 0, 1) * 1.1);
    var p = st.phase, sp = clamp(st.speed / 240, 0.7, 1.7);

    if (st.slide) {
      g.strokeStyle = trouser; g.lineWidth = 6.4; g.lineCap = "round";
      g.beginPath(); g.moveTo(-2, -12); g.lineTo(13, -5); g.stroke();
      g.beginPath(); g.moveTo(-2, -10); g.lineTo(12, -3); g.stroke();
      g.fillStyle = coat; g.beginPath();
      g.moveTo(-11, -16); g.quadraticCurveTo(-2, -19, 7, -13); g.lineTo(7, -6); g.quadraticCurveTo(-2, -8, -11, -9); g.closePath(); g.fill();
      g.fillStyle = coat2; g.fillRect(-11, -11, 18, 2.6);
      g.fillStyle = scarf; g.beginPath(); g.moveTo(-8, -16); g.quadraticCurveTo(-19, -19, -25, -14); g.quadraticCurveTo(-18, -13, -9, -13); g.closePath(); g.fill();
      g.fillStyle = skin; g.beginPath(); g.arc(11, -14, 5.4, 0, 7); g.fill();
      g.fillStyle = hair; g.beginPath(); g.arc(10.5, -16.4, 5.2, Math.PI * 0.95, Math.PI * 2.05); g.fill();
      g.restore(); return;
    }

    var air = !st.grounded;
    var th1 = air ? (st.vy < 0 ? -0.9 : 0.5) : Math.sin(p);
    var th2 = air ? (st.vy < 0 ? 0.6 : -0.7) : Math.sin(p + Math.PI);
    /* الرجلين */
    g.strokeStyle = trouser; g.lineWidth = 6.6; g.lineCap = "round";
    var hipY = -15;
    [[th1, 1], [th2, 0]].forEach(function (pair) {
      var a = pair[0] * 0.85, kx = Math.sin(a) * 8, ky = hipY + 7 + Math.abs(Math.cos(a)) * 2;
      g.globalAlpha = pair[1] ? 1 : 0.82;
      g.beginPath(); g.moveTo(0, hipY); g.lineTo(kx, ky); g.lineTo(kx * 1.5, air ? ky + 5 : 0.5); g.stroke();
    });
    g.globalAlpha = 1;
    /* الجسم */
    g.fillStyle = coat;
    g.beginPath();
    g.moveTo(-5.4, -29); g.quadraticCurveTo(0, -31.5, 5.6, -28.5); g.lineTo(5.2, -14); g.quadraticCurveTo(0, -12, -5.2, -14.5); g.closePath(); g.fill();
    g.fillStyle = coat2; g.fillRect(-5, -18, 10.4, 2.4);
    /* الوشبة */
    g.fillStyle = scarf;
    var wob = Math.sin(p * 1.6) * 2.4;
    g.beginPath();
    g.moveTo(-1, -28); g.quadraticCurveTo(-13, -32 + wob, -21 - sp * 3, -26 + wob);
    g.quadraticCurveTo(-13, -25 + wob, -1, -24.5); g.closePath(); g.fill();
    /* الإيد */
    g.strokeStyle = skin; g.lineWidth = 4.6;
    var aa = air ? (st.vy < 0 ? -1.5 : 1.1) : Math.sin(p + Math.PI * 0.5) * 1.1;
    g.beginPath(); g.moveTo(1.5, -26); g.lineTo(1.5 + Math.cos(aa) * 9, -26 + Math.sin(aa) * 8); g.stroke();
    /* الراس */
    g.fillStyle = skin; g.beginPath(); g.arc(2.6, -33.2, 5.6, 0, 7); g.fill();
    g.fillStyle = hair;
    g.beginPath(); g.arc(2.2, -34.6, 5.5, Math.PI * 1.02, Math.PI * 2.02); g.fill();
    g.beginPath(); g.ellipse(-1.4, -33, 2.6, 3.2, -0.4, 0, 7); g.fill();
    g.restore();
  }

  /* ---------------- العوائق ---------------- */
  function drawItems(g, lvl, th, camX, W, H, scale, camY, t) {
    var viewW = W / scale, x0 = camX - 60, x1 = camX + viewW + 60;
    var by = (0 - camY) * scale;
    for (var i = 0; i < lvl.items.length; i++) {
      var it = lvl.items[i];
      if (it.x > x1 || it.x + it.w < x0) continue;
      var sx = (it.x - camX) * scale, sw = it.w * scale;
      if (it.t === "box") {
        var hh = it.h * scale;
        var grd = g.createLinearGradient(0, by - hh, 0, by);
        grd.addColorStop(0, "#5B4A6B"); grd.addColorStop(1, "#2A2036");
        g.fillStyle = grd; g.fillRect(sx, by - hh, sw, hh);
        g.fillStyle = th.ground.edge; g.fillRect(sx, by - hh, sw, Math.max(1.6, 2.4 * scale));
        g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = Math.max(1, 1.4 * scale);
        g.strokeRect(sx + 0.5, by - hh + 0.5, sw - 1, hh - 1);
        g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(sx + sw * 0.18, by - hh * 0.72, sw * 0.22, hh * 0.4);
        if (it.thorn) {
          g.fillStyle = "#FF5A3C";
          var n = Math.max(2, Math.round(it.w / 9));
          for (var k = 0; k < n; k++) {
            var tx = sx + (k + 0.5) * (sw / n);
            g.beginPath(); g.moveTo(tx - sw / n * 0.42, by - hh); g.lineTo(tx, by - hh - 7 * scale); g.lineTo(tx + sw / n * 0.42, by - hh); g.closePath(); g.fill();
          }
        }
      } else if (it.t === "spike") {
        var sh = it.h * scale, ns = Math.max(2, Math.round(it.w / 11));
        g.fillStyle = "#FF5A3C";
        for (var s = 0; s < ns; s++) {
          var bx2 = sx + s * (sw / ns);
          g.beginPath(); g.moveTo(bx2, by); g.lineTo(bx2 + sw / ns / 2, by - sh); g.lineTo(bx2 + sw / ns, by); g.closePath(); g.fill();
        }
        g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(sx, by - 2 * scale, sw, 2 * scale);
      } else if (it.t === "bar") {
        var bb = by - it.bottom * scale;
        g.fillStyle = "#2A2036"; g.fillRect(sx, bb - 8 * scale, sw, 8 * scale);
        g.fillStyle = th.ground.edge; g.fillRect(sx, bb - 1.6 * scale, sw, 1.6 * scale);
        g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = Math.max(1, 1.6 * scale);
        g.beginPath(); g.moveTo(sx + sw * 0.12, bb - 8 * scale); g.lineTo(sx + sw * 0.12, bb - 34 * scale);
        g.moveTo(sx + sw * 0.88, bb - 8 * scale); g.lineTo(sx + sw * 0.88, bb - 34 * scale); g.stroke();
        g.fillStyle = "rgba(255,90,60,.85)";
        g.fillRect(sx + sw * 0.3, bb + 1 * scale, sw * 0.4, 3 * scale);
      }
    }
    /* خط النهاية */
    var fx = (lvl.finish - camX) * scale;
    if (fx > -60 && fx < W + 60) {
      var fh = 96 * scale;
      g.strokeStyle = "#FFE9C4"; g.lineWidth = Math.max(2, 2.6 * scale);
      g.beginPath(); g.moveTo(fx, by); g.lineTo(fx, by - fh); g.stroke();
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 2; c++) {
          g.fillStyle = (r + c) % 2 ? "#FF6B4A" : "#FFF3E0";
          g.fillRect(fx + c * 14 * scale, by - fh + r * 11 * scale, 14 * scale, 11 * scale);
        }
      }
      g.fillStyle = th.ground.mark;
      for (var d2 = 0; d2 < 6; d2++) g.fillRect(fx - 18 * scale + d2 * 7 * scale, by + 2 * scale, 4 * scale, 2.4 * scale);
    }
  }

  /* ---------------- حالة اللعب ---------------- */
  var cv = document.getElementById("cv");
  var g = cv.getContext("2d");
  var W = 0, H = 0, scale = 1, camY = -GROUND_AT * VIEW_H;

  var run = {
    lvl: null, idx: 0, state: "idle", t: 0, speed: 0, mul: 1, flow: 0,
    deaths: 0, camX: 0, shake: 0, parts: [], best: null, auto: false,
    coins: 0, chain: 0, chainT: 0, deadPct: 0, bestPct: 0
  };
  var p = { x: 0, y: 0, vy: 0, grounded: true, coyote: 0, sliding: false, slideT: 0, phase: 0, dead: false, deadT: 0, cut: false, jumpT: 0 };
  var input = { jumpQueued: false, jumpBuf: 0, held: false, slide: false, tapT: 0, tapPending: false };

  /* ---------------- الخطوة: الفيزياء من sim.js، والصوت والجزيئات والكاميرا هنا ---------------- */
  var world = { lvl: null, p: null, input: null, run: null };

  /* ---------------- الحلقات ---------------- */
  function buildCoins(lvl) {
    var out = [], i, k, it;
    for (i = 0; i < lvl.items.length; i++) {
      it = lvl.items[i];
      if (it.t !== "box") continue;
      for (k = -1; k <= 1; k++) {
        out.push({ x: Math.round(it.x + it.w / 2 + k * 15), y: it.h + 15 + (k === 0 ? 9 : 0), got: 0 });
      }
    }
    for (var gx = 240; gx < lvl.finish - 160; gx += 132) {
      var clear = true;
      for (i = 0; i < lvl.items.length; i++) {
        it = lvl.items[i];
        if (gx > it.x - 40 && gx < it.x + it.w + 40) { clear = false; break; }
      }
      if (clear) out.push({ x: gx, y: 15, got: 0 });
    }
    out.sort(function (a, b) { return a.x - b.x; });
    return out;
  }

  function drawCoins(g, lvl, camX, W, scale, camY, t) {
    if (!lvl.coins) return;
    var viewW = W / scale, x0 = camX - 40, x1 = camX + viewW + 40;
    var by = (0 - camY) * scale;
    for (var i = 0; i < lvl.coins.length; i++) {
      var c = lvl.coins[i];
      if (c.got || c.x < x0 || c.x > x1) continue;
      var sx = (c.x - camX) * scale, sy = by - c.y * scale;
      var r = 8.6 * scale, wob = Math.sin(t * 4 + c.x * 0.05) * 1.6 * scale;
      g.save();
      g.translate(sx, sy + wob);
      g.fillStyle = "rgba(255, 211, 107, .22)";
      g.beginPath(); g.arc(0, 0, r * 1.6, 0, 7); g.fill();
      g.fillStyle = "#FFD36B";
      g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.fillStyle = "rgba(255, 246, 214, .85)";
      g.beginPath(); g.arc(-r * 0.28, -r * 0.3, r * 0.34, 0, 7); g.fill();
      g.restore();
    }
  }

  function showDeath(pct, best, coins) {
    var el = document.getElementById("deathCard");
    if (!el) return;
    el.innerHTML = '<b>وصلت ' + num(pct) + '٪</b>' +
      '<span>أحسن مسافة ليك ' + num(best) + '٪ · حلقات ' + num(coins || 0) + '</span>' +
      '<i>دوس تاني على طول</i>';
    el.hidden = false;
    resize();
  }

  function dust(n, y) {
    for (var i = 0; i < n; i++) {
      run.parts.push({
        x: p.x - 6 + Math.random() * 10, y: y,
        vx: -40 - Math.random() * 60, vy: -20 - Math.random() * 50,
        life: 0.3, c: "rgba(255,240,220,.8)"
      });
    }
  }

  function step(dt) {
    world.lvl = run.lvl; world.p = p; world.input = input; world.run = run;
    var ev = SIM.step(world, dt);
    if (!ev) return;

    if (ev.jump) sfx.jump();
    if (ev.slide) sfx.slide();
    if (ev.land != null && ev.land > 120) { sfx.land(); dust(5, p.y); }
    if (ev.dead) {
      run.shake = 0.28; sfx.die();
      var pct = Math.round(clamp((p.x - 90) / (run.lvl.finish - 90), 0, 1) * 100);
      run.deadPct = pct;
      var bp = save.bestPct[run.lvl.id] || 0;
      if (pct > bp) { save.bestPct[run.lvl.id] = pct; bp = pct; writeSave(); }
      run.bestPct = bp;
      showDeath(pct, bp, run.coins);
      for (var i = 0; i < 14; i++) {
        run.parts.push({
          x: p.x, y: p.y - 16, vx: (Math.random() - 0.35) * 180, vy: -Math.random() * 240,
          life: 0.5 + Math.random() * 0.3, c: i % 3 ? "#FF6B4A" : "#FFE9C4"
        });
      }
      if (run.auto) setTimeout(function () { if (run.auto) restart(); }, 90);
    }
    if (ev.finish) finishLevel();
    if (p.dead && p.deadT > 1.15 && !run.auto) restart();

    /* الحلقات والسلسلة */
    if (run.lvl && run.lvl.coins && run.state === "run" && !p.dead) {
      var coins = run.lvl.coins, cxm = p.x + PW * 0.5;
      var top = p.y + (p.sliding ? PH * 0.5 : PH), bot = p.y - 3;
      for (var ci = 0; ci < coins.length; ci++) {
        var cn = coins[ci];
        if (cn.got) continue;
        if (cn.x < cxm - 26) continue;
        if (cn.x > cxm + 26) break;
        if (Math.abs(cn.x - cxm) < 15 && cn.y >= bot && cn.y <= top + 4) {
          cn.got = 1; run.coins++; run.chain++; run.chainT = 2.2;
          sfx.coin(run.chain);
          for (var q = 0; q < 6; q++) run.parts.push({
            x: cn.x, y: cn.y, vx: (Math.random() - 0.5) * 100, vy: 40 + Math.random() * 90,
            life: 0.4 + Math.random() * 0.2, c: "#FFD36B"
          });
        }
      }
    }
    if (run.chainT > 0) { run.chainT -= dt; if (run.chainT <= 0) run.chain = 0; }

    /* الكاميرا */
    var viewW = W / scale;
    run.camX = p.x - viewW * 0.30;
    if (run.shake > 0) run.shake = Math.max(0, run.shake - dt);

    /* الجزيئات */
    for (var k = run.parts.length - 1; k >= 0; k--) {
      var pt = run.parts[k];
      pt.life -= dt;
      if (pt.life <= 0) { run.parts.splice(k, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 900 * dt;
    }
  }

  function restart() {
    var lvl = run.lvl;
    p.x = 90; p.y = 0; p.vy = 0; p.grounded = true; p.coyote = 0;
    p.sliding = false; p.slideT = 0; p.dead = false; p.deadT = 0; p.cut = false; p.phase = 0;
    run.t = 0; run.flow = 0; run.mul = 1; run.speed = 0; run.parts.length = 0; run.shake = 0; run.flowJump = false;
    run.state = "ready";
    run.coins = 0; run.chain = 0; run.chainT = 0; run.deaths = 0;
    if (lvl && lvl.coins) for (var ci2 = 0; ci2 < lvl.coins.length; ci2++) lvl.coins[ci2].got = 0;
    /* كارت الموت بيفضل ظاهر لحد ما الجولة الجديدة تبدأ — مش بيختفي مع نهاية الجولة */
    input.jumpBuf = 0; input.jumpQueued = false; input.slide = false;
    run.camX = p.x - (W / scale) * 0.30;
    if (lvl) {
      run.best = save.best[lvl.id] || null;
      showMsg("دوس عشان تبدأ", lvl.name + " · سرعة " + num(Math.round(lvl.speed)));
    }
    updateHud();
  }

  function startRun() {
    if (run.state !== "ready") return;
    run.state = "run";
    var dc = document.getElementById("deathCard");
    if (dc && !dc.hidden) { dc.hidden = true; resize(); }
    sfx.tap();
    hideMsg();
  }

  function finishLevel() {
    run.state = "done";
    var lvl = run.lvl, t = run.t;
    var prevBest = save.best[lvl.id];
    var isBest = !prevBest || t < prevBest;
    if (isBest) save.best[lvl.id] = Math.round(t * 100) / 100;
    var medal = t <= lvl.gold ? 3 : t <= lvl.silver ? 2 : 1;
    save.medal[lvl.id] = Math.max(save.medal[lvl.id] || 0, medal);
    save.bestPct[lvl.id] = 100; run.bestPct = 100;
    if (lvl.id + 1 > save.unlocked && lvl.id < LEVELS.length) save.unlocked = lvl.id + 1;
    writeSave();
    sfx.win();
    showWin(t, isBest, medal);
  }

  /* ---------------- الرسم ---------------- */
  var dpr = 1, cssW = 0, cssH = 0;

  function resize() {
    var stage = document.getElementById("stage");
    if (!stage) return;
    var play = document.getElementById("playScreen");
    var availW = stage.clientWidth, availH = stage.clientHeight;
    /* الطول من المساحة الفاضية في الشاشة (مش من حجم الكانفس نفسه) — من غير ما الكانفس يحدد مقاسه بنفسه */
    if (play && !play.hidden) {
      if (!availW) availW = play.clientWidth;
      var used = 0, kids = play.children, i, cs = window.getComputedStyle(play);
      var gaps = (parseFloat(cs.rowGap) || 0) * Math.max(0, kids.length - 1);
      for (i = 0; i < kids.length; i++) if (kids[i] !== stage) used += kids[i].offsetHeight;
      var free = play.clientHeight - used - gaps;
      if (free > 80) availH = free;
    }
    var w = Math.min(availW, 980, availH / 0.60);
    var h = Math.min(availH, w * 0.60);
    w = Math.max(240, Math.floor(w)); h = Math.max(150, Math.floor(h));
    stage.style.height = h + "px";
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.style.width = w + "px"; cv.style.height = h + "px";
    cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
    cssW = w; cssH = h; W = w; H = h;
    scale = H / VIEW_H;
    if (run.lvl) run.camX = p.x - (W / scale) * 0.30;
  }

  function render(ts) {
    var th = THEMES[run.lvl ? run.lvl.theme : "street"];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    var sh = run.shake > 0 ? run.shake * 12 : 0;
    if (sh) g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);

    drawSky(g, th, W, H, scale, camY, run.t, run.lvl ? run.lvl.seed : 1);
    if (run.lvl) {
      paintLayer(g, th, th.far, run.camX, W, H, scale, camY);
      paintLayer(g, th, th.mid, run.camX, W, H, scale, camY);
      drawGround(g, th, run.lvl, run.camX, W, H, scale, camY);
      drawItems(g, run.lvl, th, run.camX, W, H, scale, camY, run.t);
      drawCoins(g, run.lvl, run.camX, W, scale, camY, run.t);
      /* ظل اللاعب */
      var by = (0 - camY) * scale;
      var gy = p.grounded ? 0 : Math.min(0, p.y);
      var shadowY = (gy - camY) * scale;
      var lift = clamp((by - shadowY) / (60 * scale), 0, 1);
      g.globalAlpha = 0.26 * (1 - lift * 0.7);
      g.fillStyle = "#000";
      g.beginPath(); g.ellipse((p.x - run.camX) * scale, by + 1, (PW * 0.5) * scale * (1 - lift * 0.35), 3.4 * scale, 0, 0, 7); g.fill();
      g.globalAlpha = 1;
      drawRunner(g, (p.x - run.camX) * scale, (p.y - camY) * scale, scale, {
        phase: p.phase, slide: p.sliding, grounded: p.grounded, vy: p.vy,
        dead: p.dead, deadT: p.deadT, speed: run.speed
      }, th);
      /* الجزيئات */
      for (var i = 0; i < run.parts.length; i++) {
        var pt = run.parts[i];
        g.globalAlpha = clamp(pt.life * 2, 0, 1);
        g.fillStyle = pt.c;
        g.fillRect((pt.x - run.camX) * scale, (pt.y - camY) * scale, 3 * scale, 3 * scale);
      }
      g.globalAlpha = 1;
      /* خطوط سرعة لما الـflow يعلى */
      if (run.flow > 0.25 && run.state === "run") {
        g.strokeStyle = "rgba(255,255,255,.22)";
        g.lineWidth = Math.max(1, 1.6 * scale);
        for (var s = 0; s < 6; s++) {
          var ly = (hash(s * 3.3 + Math.floor(ts / 90) * 0.01) * H * 0.7) + H * 0.1;
          var lx = (hash(s * 7.1 + Math.floor(ts / 70) * 0.013) * W);
          var ll = (14 + hash(s + 2) * 26) * scale * (0.5 + run.flow);
          g.globalAlpha = 0.25 * run.flow;
          g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx - ll, ly); g.stroke();
        }
        g.globalAlpha = 1;
      }
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* غبش لوني فوق المشهد */
    if (th.haze) { g.fillStyle = th.haze; g.fillRect(0, H * 0.55, W, H * 0.45); }
    var vg = g.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, "rgba(0,0,0,.18)"); vg.addColorStop(0.35, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.22)");
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  var lastTs = 0, acc = 0, hudTick = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    acc += dt;
    var fixed = 1 / 120, guard = 0;
    while (acc >= fixed && guard < 40) { step(fixed); acc -= fixed; guard++; }
    if (guard >= 40) acc = 0;
    if (run.state === "run") {
      hudTick += dt;
      if (hudTick > 0.06) { hudTick = 0; updateHud(); }
    }
    render(ts);
    requestAnimationFrame(loop);
  }

  /* ---------------- واجهة ---------------- */
  var $ = function (id) { return document.getElementById(id); };
  var THEME_NAME = { street: "شوارع", roofs: "سطوح", desert: "صحرا", night: "ليل", nile: "النيل" };

  function medalMark(m) {
    if (!m) return '<span class="md md-0" aria-hidden="true"></span>';
    return '<span class="md md-' + m + '" aria-hidden="true"></span>';
  }

  function buildMap() {
    var host = $("levels"), html = "";
    for (var i = 0; i < LEVELS.length; i++) {
      var lv = LEVELS[i];
      var locked = lv.id > save.unlocked;
      var best = save.best[lv.id];
      html += '<button class="lv' + (locked ? " is-locked" : "") + '" type="button" data-id="' + lv.id + '"' + (locked ? ' aria-disabled="true"' : "") + ' role="listitem">' +
        '<span class="lv-no">' + num(lv.id) + '</span>' +
        '<span class="lv-body"><span class="lv-name">' + lv.name + '</span>' +
        '<span class="lv-meta"><i class="th th-' + lv.theme + '"></i>' + THEME_NAME[lv.theme] +
        (best ? ' · <b>' + fmt(best) + '</b>' : "") + '</span></span>' +
        '<span class="lv-end">' + (locked ? '<span class="lock" aria-hidden="true"></span>' : medalMark(save.medal[lv.id])) + '</span>' +
        '</button>';
    }
    host.innerHTML = html;
    var done = 0;
    for (var k = 0; k < LEVELS.length; k++) if (save.best[LEVELS[k].id]) done++;
    $("mapBar").style.width = Math.round((done / LEVELS.length) * 100) + "%";
    $("mapProgress").textContent = num(done) + " / " + num(LEVELS.length);
    if (run.active) buildSide();
  }

  function buildSide() {
    var strip = $("strip");
    if (!strip) return;
    var cur = run.lvl ? run.lvl.id : 0, html = "", i, lv, best, md;
    for (i = 0; i < LEVELS.length; i++) {
      lv = LEVELS[i]; best = save.best[lv.id]; md = save.medal[lv.id] || 0;
      html += '<span class="st' + (lv.id === cur ? " is-now" : "") + (best ? " is-done md-" + md : "") + '">' +
        '<b>' + num(lv.id) + '</b><i>' + (best ? fmt(best) : "—") + '</i></span>';
    }
    strip.innerHTML = html;

    var next = null;
    for (i = 0; i < LEVELS.length; i++) if (!save.best[LEVELS[i].id]) { next = LEVELS[i]; break; }
    var nEl = $("nextName"), sEl = $("nextSub");
    if (!nEl || !sEl) return;
    if (next) {
      nEl.innerHTML = "<bdi>" + num(next.id) + "</bdi> · " + next.name;
      sEl.textContent = "لسه مفيش زمن ليك، الهدف " + fmt(next.gold);
    } else {
      var total = 0;
      for (i = 0; i < LEVELS.length; i++) total += save.best[LEVELS[i].id] || 0;
      nEl.textContent = "كل المراحل خلصت";
      sEl.textContent = "مجموع أحسن أزمنتك " + fmt(total);
    }
  }

  function updateHud() {
    if (!run.lvl) return;
    var tEl = $("hudTime"), lEl = $("hudLevel"), bEl = $("hudBest");
    if (tEl) tEl.textContent = fmt(run.t);
    if (lEl) lEl.innerHTML = "<bdi>" + num(run.lvl.id) + "</bdi> · " + run.lvl.name;
    if (bEl) bEl.textContent = run.best ? fmt(run.best) : "لسه";
    var pr = clamp((p.x - 90) / (run.lvl.finish - 90), 0, 1);
    var bar = $("progBar"); if (bar) bar.style.width = (pr * 100).toFixed(1) + "%";
    var fl = $("flowBar"); if (fl) fl.style.width = (run.flow * 100).toFixed(0) + "%";
    var paceEl = $("hudPace");
    if (paceEl) {
      var prg = clamp((p.x - 90) / (run.lvl.finish - 90), 0, 1);
      var goalT = run.lvl.gold * prg, diff = goalT - run.t;
      if (run.state === "ready" || prg <= 0.03) {
        paceEl.textContent = "الهدف " + fmt(run.lvl.gold);
        paceEl.className = "hud-pace";
      } else if (diff > 0.35) {
        paceEl.textContent = "سابق " + fmt(diff);
        paceEl.className = "hud-pace is-ahead";
      } else if (diff < -0.35) {
        paceEl.textContent = "متأخر " + fmt(-diff);
        paceEl.className = "hud-pace is-behind";
      } else {
        paceEl.textContent = "على الهدف";
        paceEl.className = "hud-pace is-even";
      }
    }
    var cc = $("chipCoins"); if (cc) cc.textContent = num(run.coins);
    var chc = $("chipChain");
    if (chc) {
      if (run.chain >= 2) { chc.hidden = false; chc.textContent = "×" + num(run.chain); }
      else chc.hidden = true;
    }
    var mul = $("flowMul");
    if (mul) {
      var mx = run.mul || 1;
      mul.textContent = "×" + num(mx.toFixed(2).replace(/\.?0+$/, ""));
      mul.className = "meter-v" + (mx < 0.995 ? " is-slow" : mx > 1.005 ? " is-fast" : "");
    }
  }

  function showMsg(txt, sub) {
    var m = $("stageMsg");
    if (!m) return;
    m.innerHTML = '<span class="msg-main">' + txt + '</span>' + (sub ? '<span class="msg-sub">' + sub + '</span>' : "");
    m.hidden = false;
  }
  function hideMsg() { var m = $("stageMsg"); if (m) m.hidden = true; }

  var toastT = 0;
  function toast(txt) {
    var el = $("toast");
    if (!el) return;
    el.textContent = txt; el.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove("is-on"); }, 1800);
  }

  function overlay(html, cls) {
    var ov = $("overlay");
    ov.firstElementChild.className = "ov-card" + (cls ? " " + cls : "");
    ov.firstElementChild.innerHTML = html;
    ov.hidden = false;
  }
  function closeOverlay() { $("overlay").hidden = true; }

  function showWin(t, isBest, medal) {
    var lvl = run.lvl;
    var mname = medal === 3 ? "دهبي" : medal === 2 ? "فضي" : "برونزي";
    var next = lvl.id < LEVELS.length ? '<button class="btn-solid" id="ovNext" type="button">المرحلة ' + num(lvl.id + 1) + '</button>' : "";
    overlay(
      '<div class="ov-eyebrow">خلصت</div>' +
      '<h2 class="ov-title">' + lvl.name + '</h2>' +
      '<div class="ov-medal md-big md-' + medal + '"><span>' + mname + '</span></div>' +
      '<div class="ov-stats">' +
      '<div><span>زمنك</span><b>' + fmt(t) + '</b></div>' +
      '<div><span>أحسن زمن</span><b>' + fmt(save.best[lvl.id]) + '</b></div>' +
      '<div><span>هدف الدهبي</span><b>' + fmt(lvl.gold) + '</b></div>' +
      '</div>' +
      (isBest ? '<p class="ov-note">أحسن زمن ليك في المرحلة دي.</p>' : '<p class="ov-note">هدف الدهبي ' + fmt(lvl.gold) + ' — جرّب تاني.</p>') +
      '<div class="ov-acts">' + next +
      '<button class="btn-ghost" id="ovAgain" type="button">تاني</button>' +
      '<button class="btn-ghost" id="ovMap" type="button">المراحل</button></div>',
      "ov-win"
    );
    var nb = $("ovNext");
    if (nb) nb.onclick = function () { closeOverlay(); openLevel(lvl.id + 1); };
    $("ovAgain").onclick = function () { closeOverlay(); restart(); };
    $("ovMap").onclick = function () { closeOverlay(); toMap(); };
  }

  function showPause() {
    if (run.state !== "run" && run.state !== "ready") return;
    run.prevState = run.state; run.state = "paused";
    overlay(
      '<div class="ov-eyebrow">وقفة</div>' +
      '<h2 class="ov-title">' + (run.lvl ? run.lvl.name : "") + '</h2>' +
      '<div class="ov-acts ov-acts--col">' +
      '<button class="btn-solid" id="ovResume" type="button">كمّل</button>' +
      '<button class="btn-ghost" id="ovAgain" type="button">من الأول</button>' +
      '<button class="btn-ghost" id="ovHelp" type="button">طريقة اللعب</button>' +
      '<button class="btn-ghost" id="ovMap" type="button">المراحل</button>' +
      '</div>', "ov-pause"
    );
    $("ovResume").onclick = function () { closeOverlay(); run.state = run.prevState || "run"; };
    $("ovAgain").onclick = function () { closeOverlay(); restart(); };
    $("ovMap").onclick = function () { closeOverlay(); toMap(); };
    $("ovHelp").onclick = function () { showHelp(true); };
  }

  function showHelp(fromPause) {
    overlay(
      '<div class="ov-eyebrow">طريقة اللعب</div>' +
      '<h2 class="ov-title">إيد واحدة بس</h2>' +
      '<ul class="ov-list">' +
      '<li><b>دوس</b> في أي حتة عشان تنط. كل ما تفضل داس، النطة تطلع أعلى.</li>' +
      '<li><b>اسحب لتحت</b> عشان تتزحلق تحت الحاجات اللي فوق.</li>' +
      '<li><b>السرعة</b> بتزيد كل مرحلة. لو نطيت عدل ونزلت على الأرض كمل، السرعة بتزيد شوية (×) — وده اللي بيجيب الدهبي.</li>' +
      '<li><b>لو وقعت</b> بترجع من أول المرحلة على طول، من غير عقاب.</li>' +
      '</ul>' +
      '<div class="ov-acts"><button class="btn-solid" id="ovOk" type="button">تمام</button></div>',
      "ov-help"
    );
    $("ovOk").onclick = function () { closeOverlay(); if (fromPause) showPause(); };
  }

  /* ---------------- التنقل ---------------- */
  function openLevel(id) {
    id = clamp(id, 1, LEVELS.length);
    if (id > save.unlocked) { toast("خلّص المرحلة " + num(save.unlocked) + " الأول"); return; }
    run.idx = id - 1; run.lvl = LEVELS[run.idx]; run.active = true;
    if (!run.lvl.coins) run.lvl.coins = buildCoins(run.lvl);
    $("mapScreen").hidden = true; $("playScreen").hidden = false;
    var dc0 = document.getElementById("deathCard");
    if (dc0 && !dc0.hidden) { dc0.hidden = true; }
    resize(); restart();
    showMsg("دوس عشان تبدأ", run.lvl.name + " · سرعة " + num(Math.round(run.lvl.speed)));
    buildMap(); buildSide();
  }

  function toMap() {
    run.active = false; run.state = "idle";
    $("playScreen").hidden = true; $("mapScreen").hidden = false;
    buildMap();
  }

  /* ---------------- التحكم ---------------- */
  var tapTimer = null;
  function clearTap() { if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; } }

  function commitJump() { clearTap(); input.tapPending = false; input.jumpQueued = true; }

  function onDown(e) {
    if (!run.active) return;
    if (p.dead && run.state === "run") { restart(); return; }
    if (e.target && e.target.closest && e.target.closest("button,a")) return;
    if (run.state === "done" || run.state === "paused") return;
    if (run.state === "ready") startRun();
    input.tapY = e.clientY; input.tapPending = true; input.slide = false;
    clearTap();
    tapTimer = setTimeout(function () { if (input.tapPending) commitJump(); }, TAP_DELAY * 1000);
  }
  function onMove(e) {
    if (!run.active || run.state !== "run") return;
    if (input.tapPending && e.clientY - input.tapY > 13) { clearTap(); input.tapPending = false; input.slide = true; }
    if (input.slide && e.clientY - input.tapY < -18) input.slide = false;
  }
  function onUp() {
    if (!run.active) return;
    if (input.tapPending) commitJump();
    input.slide = false; input.tapPending = false;
  }

  /* ---------------- التشغيل ---------------- */
  function boot() {
    loadSave();
    sfx.set(save.sound);
    document.body.classList.toggle("is-muted", !save.sound);
    var bl = $("brandLogo"), ml = $("mapLogo");
    if (bl && B.logo) bl.innerHTML = B.logo;
    if (ml && B.logo) ml.innerHTML = B.logo;
    buildMap();
    buildSide();

    var levels = $("levels");
    if (levels) levels.addEventListener("click", function (e) {
      var b = e.target.closest(".lv"); if (!b) return;
      openLevel(parseInt(b.getAttribute("data-id"), 10));
    });

    var play = $("playScreen");
    play.addEventListener("pointerdown", onDown, { passive: true });
    play.addEventListener("pointermove", onMove, { passive: true });
    play.addEventListener("pointerup", onUp, { passive: true });
    play.addEventListener("pointercancel", onUp, { passive: true });
    play.addEventListener("touchmove", function (e) { if (run.active) e.preventDefault(); }, { passive: false });

    var pz = $("pauseBtn"); if (pz) pz.onclick = function () { showPause(); };
    var hb = $("helpBtn"); if (hb) hb.onclick = function () { showHelp(false); };
    var sb = $("soundBtn");
    if (sb) sb.onclick = function () {
      save.sound = !save.sound; sfx.set(save.sound); writeSave();
      document.body.classList.toggle("is-muted", !save.sound);
      sb.setAttribute("aria-pressed", save.sound ? "true" : "false");
      if (save.sound) sfx.tap();
    };
    var back = $("backMap"); if (back) back.onclick = function () { toMap(); };

    window.addEventListener("keydown", function (e) {
      if (e.repeat) return;
      var c = e.code;
      if (c === "Space" || c === "ArrowUp" || c === "KeyW") {
        e.preventDefault();
        if (!run.active) return;
        if (run.state === "ready") startRun();
        if (run.state === "run") input.jumpQueued = true;
      } else if (c === "ArrowDown" || c === "KeyS") {
        e.preventDefault(); if (run.state === "run") input.slide = true;
      } else if (c === "KeyP" || c === "Escape") {
        if (run.state === "paused") { closeOverlay(); run.state = run.prevState || "run"; }
        else showPause();
      } else if (c === "KeyR") {
        if (run.active && run.state !== "paused") { closeOverlay(); restart(); }
      }
    });
    window.addEventListener("keyup", function (e) {
      if (e.code === "ArrowDown" || e.code === "KeyS") input.slide = false;
    });

    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", function () { setTimeout(resize, 220); });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(document.getElementById("playScreen"));
    }
    resize();
    requestAnimationFrame(loop);
  }

  /* ---------------- واجهة للاختبار الآلي ---------------- */
  window.RUNNER_DEBUG = {
    levels: LEVELS,
    state: function () {
      return {
        id: run.lvl ? run.lvl.id : 0, state: run.state, t: run.t, x: p.x, y: p.y, vy: p.vy,
        grounded: p.grounded, sliding: p.sliding, dead: p.dead, flow: run.flow, speed: run.speed,
        finish: run.lvl ? run.lvl.finish : 0, deaths: run.deaths,
        items: run.lvl ? run.lvl.items : [], spans: run.lvl ? run.lvl.spans : []
      };
    },
    jump: function () { if (run.state === "ready") startRun(); input.jumpQueued = true; },
    slide: function (v) { input.slide = !!v; },
    open: function (id) { openLevel(id); },
    restart: function () { restart(); },
    map: function () { toMap(); },
    unlockAll: function () { save.unlocked = LEVELS.length; writeSave(); buildMap(); },
    setAuto: function (v) { run.auto = !!v; },
    tick: function (n) { for (var i = 0; i < (n || 1); i++) step(1 / 60); },
    sim: function (acts) {
      var snap = JSON.parse(JSON.stringify(p));
      var s0 = run.state, t0 = run.t, f0 = run.flow, j0 = run.flowJump, d0 = run.deaths;
      var died = 0;
      for (var i = 0; i < acts.length; i++) {
        input.jumpQueued = !!acts[i][0];
        input.slide = !!acts[i][1];
        step(1 / 60);
        if (p.dead) { died = 1; break; }
      }
      p = snap; run.state = s0; run.t = t0; run.flow = f0; run.flowJump = j0; run.deaths = d0;
      input.jumpQueued = false; input.slide = false;
      return died;
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
