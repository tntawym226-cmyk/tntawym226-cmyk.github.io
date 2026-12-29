/* صمود (SUMUD) — the arena, the art and the touch handling.
   Original canvas art, no dependencies, no build step. The rules live in core.js.
   Sections: text · state · audio · resize · art · draw */
(function () {
  "use strict";

  var S = window.SURV;
  var BRAND = window.SUMUD || {};
  var BEST_KEY = "tantawe-sumud-best";
  var MUTE_KEY = "tantawe-sumud-mute";
  var BEST_WAVE_KEY = "tantawe-sumud-bestwave";
  var STEP = 1 / 60;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  function num(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return num(m) + ":" + (s < 10 ? "٠" + num(s) : num(s));
  }

  var TXT = {
    start: "ابدأ الصمود",
    again: "من الأول",
    resume: "كمّل",
    wave: "موجة",
    score: "نقطة",
    best: "أحسن",
    hp: "صحة",
    kills: "قتلت",
    time: "استمريت",
    dash: "دش",
    pick: "اختار ترقية",
    pickSub: "واحدة بس. اللي تختاره بيغيّر طريقة لعبك.",
    next: "الموجة الجاية",
    over: "خلصت",
    overSub: "وقفت في الموجة",
    won: "صمدت لآخر موجة",
    wonSub: "خلصت الـ٣٥ موجة. جرّب تاني بترقيات تانية.",
    record: "أحسن نتيجة جديدة",
    streak: "أطول سلسلة",
    bestWave: "أعلى موجة",
    waveRecord: "أعلى موجة جديدة",
    hint: "اسحب في أي مكان في الساحة تتحرك. السلاح بيضرب لوحده.",
    hint2: "دوس دش عشان تنقذ نفسك أو تعدّي من نص الزحمة.",
    helpTitle: "طريقة اللعب",
    help1: "<b>الحركة:</b> اسحب صباعك في أي مكان في الساحة — مش لازم على حاجة معيّنة. سيب صباعك تقف.",
    help2: "<b>السلاح:</b> بيضرب لوحده. انت اللي بتختار مكانك، وده اللي بيحدد مين هيضرب.",
    help3: "<b>الدش:</b> الزرار اللي تحت. بيخليك أسرع لحظة وانت مش بتتضرب فيها. استعمله قبل ما تتزنق.",
    help4: "<b>بين الموجات:</b> تختار ترقية واحدة من تلاتة. الترقيات بتغيّر طريقة لعبك — سلاح جديد، انفجار، جاذبية.",
    help5: "<b>الهدف:</b> تخلص ٣٥ موجة. الصحة بتزيد شوية بعد كل موجة، ولو خلصت خلاص.",
    close: "تمام"
  };

  /* ---------------- state ---------------- */
  var world = null;
  var ui = { help: false, picking: false, started: false, paused: false, dragging: false };
  var view = { w: 0, h: 0, k: 1, ox: 0, oy: 0, dpr: 1 };
  var canvas, ctx, floor;
  var joy = { on: false, ox: 0, oy: 0, x: 0, y: 0, mx: 0, my: 0 };
  var dashWanted = false;
  var keys = {};
  var shake = 0, flash = 0, hurtVig = 0;
  var lastTs = 0, acc = 0;
  var best = 0;
  try { best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; } catch (e) { best = 0; }
  var bestWave = 0;
  try { bestWave = parseInt(localStorage.getItem(BEST_WAVE_KEY) || "0", 10) || 0; } catch (e) { bestWave = 0; }

  /* ---------------- audio ---------------- */
  var audio = (function () {
    var actx = null, muted = false;
    try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) {}
    function ac() {
      if (actx) return actx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { actx = null; }
      return actx;
    }
    function tone(f, dur, type, gain, to) {
      if (muted) return;
      var c = ac();
      if (!c) return;
      if (c.state === "suspended") c.resume();
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, c.currentTime);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(40, to), c.currentTime + dur);
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(gain || 0.05, c.currentTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur + 0.02);
    }
    var lastShot = 0;
    return {
      muted: function () { return muted; },
      toggle: function () {
        muted = !muted;
        try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
        document.body.classList.toggle("is-muted", muted);
        $("soundBtn").setAttribute("aria-pressed", muted ? "false" : "true");
        if (!muted) tone(660, 0.06, "triangle", 0.05);
      },
      shot: function () {
        var now = performance.now();
        if (now - lastShot < 70) return;
        lastShot = now;
        tone(880, 0.05, "square", 0.018, 640);
      },
      pulse: function () { tone(220, 0.24, "sine", 0.05, 90); },
      hit: function () { tone(180, 0.07, "triangle", 0.03, 120); },
      kill: function (combo) {
        var c = Math.min(24, combo || 0);
        tone(300 + c * 22, 0.09, "sawtooth", 0.024, 520 + c * 26);
      },
      streak: function (n) { tone(760 + Math.min(6, n) * 60, 0.08, "triangle", 0.05, 1180); },
      boss: function () { tone(96, 0.7, "sawtooth", 0.075, 46); setTimeout(function () { tone(70, 0.9, "sine", 0.06, 40); }, 220); },
      hurt: function () { tone(120, 0.22, "sawtooth", 0.06, 60); },
      wave: function () { tone(520, 0.12, "triangle", 0.05); setTimeout(function () { tone(780, 0.14, "triangle", 0.05); }, 110); },
      pick: function () { tone(700, 0.09, "triangle", 0.05, 900); },
      over: function () { tone(320, 0.5, "sine", 0.06, 90); },
      win: function () { [520, 660, 880, 1040].forEach(function (f, i) { setTimeout(function () { tone(f, 0.2, "triangle", 0.05); }, i * 130); }); },
      dash: function () { tone(420, 0.09, "sine", 0.04, 900); }
    };
  })();

  /* ---------------- resize ---------------- */
  function resize() {
    var wrap = $("arenaWrap");
    /* a laptop gets a wider arena, and the wave counts scale with the area */
    S.setSize(window.innerWidth >= 1000 ? 720 : 520, 820);
    if (world) {
      world.player.x = Math.max(30, Math.min(S.W - 30, world.player.x));
      world.player.y = Math.max(30, Math.min(S.H - 30, world.player.y));
    }
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (w < 20 || h < 20) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var k = Math.min(w / S.W, h / S.H);
    var cw = Math.round(S.W * k), ch = Math.round(S.H * k);
    k = cw / S.W;
    canvas.style.width = cw + "px";
    canvas.style.height = ch + "px";
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view = { w: cw, h: ch, k: k, ox: 0, oy: 0, dpr: dpr };
    buildFloor();
  }

  /* ---------------- static floor ---------------- */
  function buildFloor() {
    var w = view.w, h = view.h, dpr = view.dpr;
    if (w < 20 || h < 20) return;
    floor.width = Math.round(w * dpr);
    floor.height = Math.round(h * dpr);
    var f = floor.getContext("2d");
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.clearRect(0, 0, w, h);
    var x0 = view.ox, y0 = view.oy, aw = S.W * view.k, ah = S.H * view.k;
    /* outside the arena: nothing, just the page */
    f.save();
    f.beginPath();
    f.rect(x0, y0, aw, ah);
    f.clip();
    var g = f.createLinearGradient(x0, y0, x0, y0 + ah);
    g.addColorStop(0, "#0C1526");
    g.addColorStop(0.55, "#0A1120");
    g.addColorStop(1, "#070D19");
    f.fillStyle = g;
    f.fillRect(x0, y0, aw, ah);
    /* grid */
    var step = 60 * view.k;
    f.lineWidth = 1;
    f.strokeStyle = "rgba(53,224,176,.075)";
    f.beginPath();
    for (var gx = x0 + step; gx < x0 + aw - 1; gx += step) { f.moveTo(gx, y0); f.lineTo(gx, y0 + ah); }
    for (var gy = y0 + step; gy < y0 + ah - 1; gy += step) { f.moveTo(x0, gy); f.lineTo(x0 + aw, gy); }
    f.stroke();
    /* grain + cracks so the floor is not a flat sheet */
    var seed = 1337;
    function rr2() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    for (var gi = 0; gi < 260; gi++) {
      var gx2 = x0 + rr2() * aw, gy2 = y0 + rr2() * ah;
      f.fillStyle = "rgba(120,200,190," + (0.02 + rr2() * 0.05).toFixed(3) + ")";
      f.fillRect(gx2, gy2, 1.6, 1.6);
    }
    f.strokeStyle = "rgba(120,200,190,.07)";
    f.lineWidth = 1.4;
    for (var ci = 0; ci < 9; ci++) {
      var cx2 = x0 + rr2() * aw, cy2 = y0 + rr2() * ah;
      f.beginPath();
      f.moveTo(cx2, cy2);
      for (var seg = 0; seg < 4; seg++) {
        cx2 += (rr2() - 0.5) * 90 * view.k;
        cy2 += (rr2() - 0.5) * 90 * view.k;
        f.lineTo(cx2, cy2);
      }
      f.stroke();
    }

    /* corner ticks */
    f.strokeStyle = "rgba(200,255,77,.5)";
    f.lineWidth = 2;
    var c = 22 * view.k;
    [[x0, y0, 1, 1], [x0 + aw, y0, -1, 1], [x0, y0 + ah, 1, -1], [x0 + aw, y0 + ah, -1, -1]].forEach(function (p) {
      f.beginPath();
      f.moveTo(p[0] + p[2] * c, p[1]); f.lineTo(p[0], p[1]); f.lineTo(p[0], p[1] + p[3] * c);
      f.stroke();
    });
    /* vignette */
    var rg = f.createRadialGradient(x0 + aw / 2, y0 + ah / 2, Math.min(aw, ah) * 0.2, x0 + aw / 2, y0 + ah / 2, Math.max(aw, ah) * 0.78);
    rg.addColorStop(0, "rgba(0,0,0,0)");
    rg.addColorStop(1, "rgba(0,0,0,.55)");
    f.fillStyle = rg;
    f.fillRect(x0, y0, aw, ah);
    f.restore();
  }

  /* ---------------- art ---------------- */
  function drawEnemy(e, t) {
    var def = S.ENEMY[e.type];
    var c = def.color;
    var x = e.x, y = e.y, r = e.r;
    /* ground shadow keeps them planted */
    ctx.fillStyle = "rgba(0,0,0,.34)";
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.82, r * 0.82, r * 0.34, 0, 0, 6.2832);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(6,12,22,.92)";
    ctx.lineWidth = Math.max(2.5, r * 0.16);
    var body = e.hurt > 0 ? "#FFFFFF" : c;

    if (e.type === "crawler") {
      ctx.rotate(e.ang);
      /* legs */
      ctx.strokeStyle = "rgba(6,12,22,.9)";
      ctx.lineWidth = Math.max(2, r * 0.14);
      var wig = Math.sin(t * 16 + e.seed) * r * 0.16;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.4); ctx.lineTo(-r * 0.75, -r * 0.85 + wig);
      ctx.moveTo(-r * 0.1, r * 0.4); ctx.lineTo(-r * 0.75, r * 0.85 - wig);
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.lineTo(-r * 0.6, r * 0.92);
      ctx.lineTo(-r * 0.15, 0);
      ctx.lineTo(-r * 0.6, -r * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0A1120";
      ctx.beginPath(); ctx.arc(r * 0.34, 0, r * 0.2, 0, 6.2832); ctx.fill();
    } else if (e.type === "spitter") {
      ctx.rotate(e.ang);
      ctx.fillStyle = body;
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = (i / 6) * 6.2832;
        var px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      /* barrel */
      ctx.fillStyle = "#0A1120";
      ctx.fillRect(r * 0.3, -r * 0.16, r * 0.95, r * 0.32);
      var charge = e.shootCd != null ? clamp(1 - e.shootCd / 2.3, 0, 1) : 0;
      ctx.fillStyle = charge > 0.7 ? "#FFF6D0" : c;
      ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.3 + charge * r * 0.22, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "#0A1120";
      ctx.beginPath(); ctx.arc(-r * 0.2, 0, r * 0.24, 0, 6.2832); ctx.fill();
    } else if (e.type === "leaper") {
      ctx.rotate(e.ang);
      var sq = e.state === "wind" ? 1 + Math.sin(t * 42) * 0.14 : 1;
      ctx.scale(sq, 1 / sq);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(r * 1.3, 0); ctx.lineTo(0, r * 1.02); ctx.lineTo(-r * 0.95, 0); ctx.lineTo(0, -r * 1.02);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0A1120";
      ctx.beginPath(); ctx.arc(r * 0.32, -r * 0.2, r * 0.16, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.32, r * 0.2, r * 0.16, 0, 6.2832); ctx.fill();
    } else if (e.type === "brute") {
      ctx.rotate(e.ang * 0.15);
      ctx.fillStyle = body;
      var rr = r * 0.3;
      ctx.beginPath();
      ctx.moveTo(-r + rr, -r); ctx.lineTo(r - rr, -r); ctx.quadraticCurveTo(r, -r, r, -r + rr);
      ctx.lineTo(r, r - rr); ctx.quadraticCurveTo(r, r, r - rr, r);
      ctx.lineTo(-r + rr, r); ctx.quadraticCurveTo(-r, r, -r, r - rr);
      ctx.lineTo(-r, -r + rr); ctx.quadraticCurveTo(-r, -r, -r + rr, -r);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(6,12,22,.55)";
      ctx.lineWidth = Math.max(2, r * 0.11);
      ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.45); ctx.lineTo(r * 0.05, r * 0.05); ctx.lineTo(-r * 0.25, r * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.55, -r * 0.55); ctx.lineTo(r * 0.28, r * 0.2); ctx.stroke();
      ctx.fillStyle = "#0A1120";
      ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.12, r * 0.13, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.06, -r * 0.12, r * 0.13, 0, 6.2832); ctx.fill();
    } else if (e.type === "king") {
      var kp = 1 + Math.sin(t * 4 + e.seed) * 0.03;
      ctx.rotate(e.ang * 0.12);
      ctx.scale(kp, kp);
      ctx.fillStyle = body;
      ctx.beginPath();
      for (var ki = 0; ki < 8; ki++) {
        var ka = (ki / 8) * 6.2832 + 0.39;
        var kx = Math.cos(ka) * r, ky = Math.sin(ka) * r;
        if (ki) ctx.lineTo(kx, ky); else ctx.moveTo(kx, ky);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = body;
      for (var ks = 0; ks < 4; ks++) {
        ctx.save();
        ctx.rotate(ks * 1.5708 + 0.785);
        ctx.beginPath();
        ctx.moveTo(r * 0.82, 0); ctx.lineTo(r * 1.34, -r * 0.17); ctx.lineTo(r * 1.34, r * 0.17);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = "rgba(10,17,32,.7)";
      ctx.lineWidth = Math.max(3, r * 0.1);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = "rgba(255,45,85,.4)";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0, 6.2832); ctx.fill();
      ctx.fillStyle = e.hp < e.maxHp * 0.5 ? "#FFE066" : "#FFFFFF";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "#0A1120";
      ctx.beginPath(); ctx.arc(-r * 0.15, -r * 0.07, r * 0.1, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.15, -r * 0.07, r * 0.1, 0, 6.2832); ctx.fill();
    } else {
      var wing = e.state === "dive" ? 0.35 : 1;
      ctx.rotate(e.ang + Math.PI / 2);
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.2);
      ctx.quadraticCurveTo(r * 1.7 * wing, -r * 1.1, r * 0.4, r * 0.55);
      ctx.quadraticCurveTo(0, r * 0.2, -r * 0.4, r * 0.55);
      ctx.quadraticCurveTo(-r * 1.7 * wing, -r * 1.1, 0, -r * 0.2);
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#0A1120";
      ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 0.22, 0, 6.2832); ctx.fill();
    }
    ctx.restore();

    /* hp bar for anything that has taken a hit */
    if (e.hp < e.maxHp) {
      var bw = Math.max(24, r * 2);
      var frac = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = "rgba(4,8,16,.72)";
      ctx.fillRect(x - bw / 2, y - r - 13, bw, 5);
      ctx.fillStyle = frac > 0.5 ? "#C8FF4D" : frac > 0.22 ? "#FFC24B" : "#FF4D6D";
      ctx.fillRect(x - bw / 2, y - r - 13, bw * frac, 5);
    }
    if (e.slow > 0) {
      ctx.strokeStyle = "rgba(127,216,255,.6)";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 6.2832); ctx.stroke();
    }
    if (e.burn > 0) {
      ctx.fillStyle = "rgba(255,224,102,.9)";
      ctx.beginPath(); ctx.arc(x + Math.sin(t * 20 + e.seed) * r * 0.5, y - r * 0.8, 3, 0, 6.2832); ctx.fill();
    }
  }

  function drawPlayer(p, t) {
    var r = p.r;
    /* shadow */
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + r * 0.95, r * 0.8, r * 0.32, 0, 0, 6.2832);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y);
    var ang = Math.atan2(p.faceY, p.faceX);

    /* dash after-image */
    if (p.dashT > 0) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = "#35E0B0";
      ctx.beginPath(); ctx.arc(-p.faceX * 30, -p.faceY * 30, r * 0.85, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    }

    var blink = p.inv > 0 && Math.floor(t * 20) % 2 === 0;
    var hurt = p.hurt > 0;
    var skin = hurt ? "#FFD9DE" : blink ? "#9FF2DC" : "#F4FBFF";

    /* legs */
    var step = Math.sin(t * 9) * (Math.hypot(p.faceX, p.faceY) > 0 ? 1 : 0);
    ctx.strokeStyle = "#0A1120";
    ctx.lineWidth = Math.max(3, r * 0.2);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-r * 0.05, r * 0.55); ctx.lineTo(-r * 0.05 + step * r * 0.18, r * 1.05);
    ctx.moveTo(r * 0.22, r * 0.55); ctx.lineTo(r * 0.22 - step * r * 0.18, r * 1.05);
    ctx.stroke();

    /* body: a small guard with a chest plate */
    ctx.fillStyle = "#1B3B52";
    ctx.strokeStyle = "#0A1120";
    ctx.lineWidth = Math.max(2.5, r * 0.14);
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-r * 0.5, -r * 0.15, r * 1.0, r * 0.95, r * 0.3)
      : ctx.rect(-r * 0.5, -r * 0.15, r * 1.0, r * 0.95);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#35E0B0";
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-r * 0.3, r * 0.02, r * 0.6, r * 0.42, r * 0.16)
      : ctx.rect(-r * 0.3, r * 0.02, r * 0.6, r * 0.42);
    ctx.fill();

    /* head */
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.46, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "#0A1120"; ctx.lineWidth = Math.max(2, r * 0.12); ctx.stroke();

    /* visor: shows which way he faces */
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = "#0A1120";
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(r * 0.02, -r * 0.62, r * 0.42, r * 0.24, r * 0.1)
      : ctx.rect(r * 0.02, -r * 0.62, r * 0.42, r * 0.24);
    ctx.fill();
    /* weapon in hand, pointing at the aim */
    ctx.strokeStyle = "#C8FF4D";
    ctx.lineWidth = Math.max(3, r * 0.17);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(r * 0.2, r * 0.28);
    ctx.lineTo(r * 0.95, r * 0.1);
    ctx.stroke();
    ctx.fillStyle = "rgba(200,255,77,.35)";
    ctx.beginPath(); ctx.arc(r * 0.98, r * 0.08, r * 0.18, 0, 6.2832); ctx.fill();
    ctx.restore();
    ctx.restore();

    /* shield bubble */
    if (p.shield > 0) {
      ctx.strokeStyle = "rgba(127,216,255,.95)";
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 13 + Math.sin(t * 4) * 2, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = "rgba(127,216,255,.08)";
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 13, 0, 6.2832); ctx.fill();
    }
  }

  function drawFx(f, t) {
    if (f.k === "burst") {
      var a = f.age || 0, k = clamp(1 - a / 0.42, 0, 1);
      ctx.globalAlpha = k;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r + (1 - k) * 26, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === "ring") {
      var p = 1 - clamp(f.life / f.max, 0, 1);
      ctx.globalAlpha = clamp(1 - p, 0, 1) * 0.9;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 4 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.35 + p * 0.75), 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === "boom") {
      var pb = 1 - clamp(f.life / f.max, 0, 1);
      ctx.globalAlpha = clamp(1 - pb, 0, 1) * 0.7;
      ctx.fillStyle = "#FF8A3D";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + pb * 0.6), 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.k === "bits") {
      var kb = clamp(1 - (f.age || 0) / 0.45, 0, 1);
      ctx.globalAlpha = kb;
      ctx.fillStyle = f.color;
      for (var bi = 0; bi < 6; bi++) {
        var ba = f.a0 + bi * 1.047;
        var bd = (1 - kb) * (f.r + 34);
        var bx2 = f.x + Math.cos(ba) * bd, by2 = f.y + Math.sin(ba) * bd;
        ctx.beginPath();
        ctx.arc(bx2, by2, 3.2 * kb + 0.8, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (f.k === "spark") {
      var ks = clamp(1 - (f.age || 0) / 0.2, 0, 1);
      ctx.globalAlpha = ks;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y, 3 + ks * 4, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.k === "muzzle") {
      var km = clamp(1 - (f.age || 0) / 0.12, 0, 1);
      ctx.globalAlpha = km * 0.8;
      ctx.fillStyle = "#8FF0D8";
      ctx.beginPath(); ctx.arc(f.x, f.y, 4 + km * 3, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.k === "dash") {
      var kd = clamp(1 - (f.age || 0) / 0.3, 0, 1);
      ctx.globalAlpha = kd * 0.5;
      ctx.strokeStyle = "#35E0B0";
      ctx.lineWidth = 6 * kd;
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + f.ax * 40, f.y + f.ay * 40); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === "shieldpop" || f.k === "shieldup") {
      var kp = clamp(1 - (f.age || 0) / 0.4, 0, 1);
      ctx.globalAlpha = kp;
      ctx.strokeStyle = "#7FD8FF";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, 28 + (1 - kp) * 22, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === "death") {
      var kde = clamp(1 - (f.age || 0) / 0.6, 0, 1);
      ctx.globalAlpha = kde;
      ctx.strokeStyle = "#FF4D6D";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, 20 + (1 - kde) * 70, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function draw() {
    var w = view.w, h = view.h;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 9, (Math.random() - 0.5) * shake * 9);
    ctx.drawImage(floor, 0, 0, w, h);
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.k, view.k);

    if (!world) { ctx.restore(); return; }
    var t = world.t, p = world.player;

    /* a pool of light around the player: the eye goes there first */
    var pl = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 260);
    pl.addColorStop(0, "rgba(53,224,176,.13)");
    pl.addColorStop(0.5, "rgba(53,224,176,.05)");
    pl.addColorStop(1, "rgba(53,224,176,0)");
    ctx.fillStyle = pl;
    ctx.fillRect(p.x - 260, p.y - 260, 520, 520);

    /* gravity well */
    if (world.mods.gravity) {
      ctx.strokeStyle = "rgba(127,216,255,.18)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 150, 0, 6.2832); ctx.stroke();
    }

    /* pulse ring under everything else */
    for (var i = 0; i < world.fx.length; i++) if (world.fx[i].k === "ring") drawFx(world.fx[i], t);

    /* stage furniture: gates, pillars, the heart */
    drawStageFurniture(t);

    /* enemy bolts */
    for (var b = 0; b < world.ebolts.length; b++) {
      var eb = world.ebolts[b];
      ctx.fillStyle = "#FFC24B";
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = "rgba(255,194,75,.35)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r + 3, 0, 6.2832); ctx.stroke();
    }

    /* beam */
    if (world.beam) {
      var bm = world.beam;
      ctx.save();
      ctx.translate(bm.x, bm.y);
      ctx.rotate(bm.ang);
      var lg = ctx.createLinearGradient(0, 0, bm.len, 0);
      lg.addColorStop(0, "rgba(255,224,102,.32)");
      lg.addColorStop(0.8, "rgba(255,224,102,.14)");
      lg.addColorStop(1, "rgba(255,224,102,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, -S.BEAM.width, bm.len, S.BEAM.width * 2);
      var lg2 = ctx.createLinearGradient(0, 0, bm.len, 0);
      lg2.addColorStop(0, "rgba(255,244,180,.95)");
      lg2.addColorStop(0.75, "rgba(255,224,102,.75)");
      lg2.addColorStop(1, "rgba(255,224,102,.1)");
      ctx.fillStyle = lg2;
      ctx.fillRect(0, -S.BEAM.width / 2, bm.len, S.BEAM.width);
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.fillRect(0, -2.5, bm.len, 5);
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath(); ctx.arc(bm.len - 6, 0, 7, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    /* orbs */
    if (world.weapons.orbs.on) {
      var n = S.ORBS.count + (world.mods.orbs_more ? 1 : 0);
      for (var o = 0; o < n; o++) {
        var oa = world.orbAng + (Math.PI * 2 * o) / n;
        var ox = p.x + Math.cos(oa) * S.ORBS.radius, oy = p.y + Math.sin(oa) * S.ORBS.radius;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(oa + Math.PI / 2);
        ctx.fillStyle = "rgba(127,216,255,.22)";
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.2832); ctx.fill();
        ctx.fillStyle = "#EAFBFF";
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.quadraticCurveTo(11, -3, 0, 13);
        ctx.quadraticCurveTo(4, 0, 0, -13);
        ctx.fill();
        ctx.fillStyle = "#7FD8FF";
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 6.2832); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = "rgba(127,216,255,.13)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, S.ORBS.radius, 0, 6.2832); ctx.stroke();
    }

    /* enemies */
    for (var e = 0; e < world.enemies.length; e++) drawEnemy(world.enemies[e], t);

    /* leaper telegraphs on top */
    for (var q = 0; q < world.enemies.length; q++) {
      var le = world.enemies[q];
      if (le.type === "leaper" && le.state === "wind") {
        ctx.strokeStyle = "rgba(255,138,61," + (0.25 + Math.sin(t * 30) * 0.2) + ")";
        ctx.lineWidth = 3;
        ctx.setLineDash([9, 8]);
        ctx.beginPath();
        ctx.moveTo(le.x, le.y);
        ctx.lineTo(le.x + le.dirX * 300, le.y + le.dirY * 300);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (le.type === "king" && le.state === "wind") {
        ctx.strokeStyle = "rgba(255,45,85," + (0.3 + Math.sin(t * 26) * 0.25) + ")";
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        ctx.beginPath();
        ctx.moveTo(le.x, le.y);
        ctx.lineTo(le.x + le.dirX * 340, le.y + le.dirY * 340);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (le.type === "diver" && le.state === "dive") {
        ctx.strokeStyle = "rgba(179,107,255,.35)";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(le.x, le.y); ctx.lineTo(le.x + le.dirX * 70, le.y + le.dirY * 70); ctx.stroke();
      }
    }

    /* player bolts */
    for (var k = 0; k < world.bolts.length; k++) {
      var bo = world.bolts[k];
      var ba2 = Math.atan2(bo.vy, bo.vx);
      ctx.save();
      ctx.translate(bo.x, bo.y);
      ctx.rotate(ba2);
      ctx.fillStyle = "rgba(53,224,176,.35)";
      ctx.fillRect(-26, -2.5, 26, 5);
      ctx.fillStyle = "#EAFFFA";
      ctx.beginPath();
      ctx.moveTo(9, 0); ctx.lineTo(-6, 5); ctx.lineTo(-6, -5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#35E0B0";
      ctx.beginPath(); ctx.arc(-2, 0, 2.4, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    if (world.phase !== "over" && world.phase !== "won") drawPlayer(p, t);

    /* other fx on top */
    for (var f = 0; f < world.fx.length; f++) {
      if (world.fx[f].k !== "ring") drawFx(world.fx[f], t);
    }

    /* joystick */
    if (joy.on) {
      ctx.strokeStyle = "rgba(244,251,255,.28)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 46, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = "rgba(53,224,176,.85)";
      ctx.beginPath(); ctx.arc(joy.ox + joy.mx * 30, joy.oy + joy.my * 30, 20, 0, 6.2832); ctx.fill();
    }

    drawNight(t);

    drawArenaHud(t);
    ctx.restore();

    /* hurt vignette */
    if (hurtVig > 0) {
      var vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.62);
      vg.addColorStop(0, "rgba(255,77,109,0)");
      vg.addColorStop(1, "rgba(255,77,109," + (0.5 * hurtVig) + ")");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* ---------------- arena hud: streak, boss, wave banner ---------------- */
  var banner = { t: 0, wave: -1 };
  var ARENA_FONT = '"Cairo", "IBM Plex Sans Arabic", system-ui, sans-serif';

  function waveBanner(waveIdx) {
    var wv = S.WAVES[waveIdx];
    if (!wv) return null;
    var st = S.stageFor(waveIdx);
    var firstOfStage = waveIdx % S.STAGE_WAVES === 0;
    if (wv.boss) return { title: "الموجة " + num(waveIdx + 1) + " — الزعيم", sub: "آخر موجة. الزعيم بيردّ عليك في النص." };
    if (firstOfStage && st) return { title: "المرحلة " + num(st.idx + 1) + " — " + st.name, sub: st.rule };
    var types = {}, prev = {};
    (wv.groups || []).forEach(function (g) { types[g.t] = 1; });
    var pv = S.WAVES[waveIdx - 1];
    if (pv) (pv.groups || []).forEach(function (g) { prev[g.t] = 1; });
    var fresh = null;
    for (var k in types) if (!prev[k]) { fresh = k; break; }
    return { title: "الموجة " + num(waveIdx + 1), sub: fresh ? "جديد: " + S.ENEMY[fresh].name : null };
  }

  function pill(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------------- stage furniture ---------------- */
  function drawStageFurniture(t) {
    var arena = world.arena;
    if (!arena) return;

    /* the boss gets his own floor: red court, a ring in the middle, spikes on the wall */
    if (arena.lair) {
      var lg = ctx.createRadialGradient(S.W / 2, S.H / 2, 40, S.W / 2, S.H / 2, S.H * 0.62);
      lg.addColorStop(0, "rgba(255,45,85,.20)");
      lg.addColorStop(0.55, "rgba(255,45,85,.09)");
      lg.addColorStop(1, "rgba(255,45,85,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, S.W, S.H);
      /* his platform, not a danger ring: a circle on the floor reads as a zone */
      ctx.save();
      ctx.fillStyle = "rgba(255,45,85,.10)";
      ctx.beginPath(); ctx.arc(S.W / 2, S.H / 2, 96, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = "rgba(198,212,226,.16)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(S.W / 2, S.H / 2, 96, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }

    /* gates: only stage six and seven */
    if (arena.doors) {
      for (var di = 0; di < S.DOORS.length; di++) {
        var d0 = S.DOORS[di], open = S.doorOpen(world, di);
        ctx.save();
        ctx.translate(d0.x, d0.y);
        ctx.rotate(Math.atan2(d0.dy, d0.dx));
        var gw = 128, bar = 15;
        if (open) {
          ctx.fillStyle = "rgba(53,224,176,.14)";
          ctx.fillRect(-gw / 2, -bar / 2, gw, bar);
          ctx.fillStyle = "#35E0B0";
          ctx.fillRect(-gw / 2 - 9, -bar / 2 - 3, 12, bar + 6);
          ctx.fillRect(gw / 2 - 3, -bar / 2 - 3, 12, bar + 6);
          ctx.fillStyle = "rgba(53,224,176,.55)";
          ctx.fillRect(-gw / 2, -2, gw, 4);
        } else {
          ctx.fillStyle = "#2A3546";
          ctx.fillRect(-gw / 2, -bar / 2, gw, bar);
          ctx.fillStyle = "rgba(255,194,75,.5)";
          for (var st2 = 0; st2 < 4; st2++) ctx.fillRect(-gw / 2 + 8 + st2 * 38, -bar / 2 + 3, 16, bar - 6);
          ctx.fillStyle = "#3C4A5E";
          ctx.fillRect(-gw / 2 - 9, -bar / 2 - 3, 12, bar + 6);
          ctx.fillRect(gw / 2 - 3, -bar / 2 - 3, 12, bar + 6);
        }
        ctx.restore();
      }
    }

    /* pillars: solid for you, your shots, and them */
    if (arena.walls.length) {
      var ws = S.wallPx(arena);
      for (var wi = 0; wi < ws.length; wi++) {
        var wl = ws[wi];
        ctx.save();
        ctx.fillStyle = "rgba(4,8,16,.45)";
        ctx.fillRect(wl.x + 4, wl.y + 6, wl.w, wl.h);
        ctx.fillStyle = "#26313F";
        ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
        ctx.fillStyle = "rgba(120,140,165,.28)";
        ctx.fillRect(wl.x, wl.y, wl.w, 5);
        ctx.strokeStyle = "rgba(120,140,165,.35)";
        ctx.lineWidth = 2;
        ctx.strokeRect(wl.x + 1, wl.y + 1, wl.w - 2, wl.h - 2);
        ctx.restore();
      }
    }

    /* the heart: stage five only */
    if (world.core && world.core.hp > 0) {
      var c0 = world.core, frac = Math.max(0, Math.min(1, c0.hp / c0.maxHp));
      ctx.save();
      ctx.translate(c0.x, c0.y);
      ctx.strokeStyle = "rgba(53,224,176,.22)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, c0.r + 16, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = frac > 0.4 ? "#35E0B0" : "#FF4D6D";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, c0.r + 16, -1.5708, -1.5708 + frac * 6.2832); ctx.stroke();
      ctx.rotate(t * 0.6);
      ctx.fillStyle = c0.hurt > 0 ? "#FFFFFF" : "#35E0B0";
      ctx.beginPath();
      ctx.moveTo(0, -c0.r); ctx.lineTo(c0.r * 0.72, 0); ctx.lineTo(0, c0.r); ctx.lineTo(-c0.r * 0.72, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(7,13,25,.5)";
      ctx.beginPath();
      ctx.moveTo(0, -c0.r * 0.5); ctx.lineTo(c0.r * 0.34, 0); ctx.lineTo(0, c0.r * 0.5); ctx.lineTo(-c0.r * 0.34, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  /* ---------------- night ---------------- */
  function drawNight(t) {
    var arena = world.arena;
    if (!arena || !arena.vision) return;
    var p = world.player, vr = arena.vision;
    var dg = ctx.createRadialGradient(p.x, p.y, vr * 0.52, p.x, p.y, vr);
    dg.addColorStop(0, "rgba(4,8,16,0)");
    dg.addColorStop(0.72, "rgba(4,8,16,.74)");
    dg.addColorStop(1, "rgba(4,8,16,.93)");
    ctx.save();
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, S.W, S.H);

    /* anything about to hit you shows at the edge of the lamp first */
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead) continue;
      var atk = (e.type === "leaper" && (e.state === "wind" || e.state === "leap")) ||
                (e.type === "king" && (e.state === "wind" || e.state === "charge")) ||
                (e.type === "diver" && e.state === "dive") ||
                (e.type === "spitter" && e.shootCd < 0.6);
      if (!atk) continue;
      var d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < vr * 0.9) continue;
      var a = Math.atan2(e.y - p.y, e.x - p.x);
      var wx = p.x + Math.cos(a) * vr * 0.94, wy = p.y + Math.sin(a) * vr * 0.94;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(a);
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 12);
      ctx.fillStyle = S.ENEMY[e.type].color;
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, 8); ctx.lineTo(-7, -8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    /* incoming shots glow as they cross the lamp edge */
    for (var b = 0; b < world.ebolts.length; b++) {
      var eb = world.ebolts[b];
      var dd = Math.hypot(eb.x - p.x, eb.y - p.y);
      if (dd < vr * 0.92) continue;
      var aa = Math.atan2(eb.y - p.y, eb.x - p.x);
      ctx.fillStyle = "rgba(255,194,75,.75)";
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(aa) * vr * 0.95, p.y + Math.sin(aa) * vr * 0.95, 5, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawArenaHud(t) {
    /* streak: shows only once it is worth chasing */
    if (world.combo >= 2 && world.comboT > 0) {
      var m = S.comboMult(world.combo);
      var frac = Math.max(0, Math.min(1, world.comboT / 2.4));
      var cw = 128, ch = 40, cx = S.W - cw - 14, cy = world.boss ? 36 : 12;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = "rgba(6,12,22,.72)";
      pill(cx, cy, cw, ch, 12); ctx.fill();
      ctx.strokeStyle = m > 1.9 ? "rgba(255,224,102,.8)" : "rgba(200,255,77,.55)";
      ctx.lineWidth = 1.6;
      pill(cx, cy, cw, ch, 12); ctx.stroke();
      ctx.fillStyle = "rgba(200,255,77,.16)";
      pill(cx + 4, cy + ch - 9, (cw - 8) * frac, 5, 2.5); ctx.fill();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.font = "700 21px " + ARENA_FONT;
      ctx.fillStyle = m > 1.9 ? "#FFE066" : "#C8FF4D";
      ctx.fillText("×" + m.toFixed(1), cx + cw - 10, cy + 15);
      ctx.font = "600 10px " + ARENA_FONT;
      ctx.fillStyle = "rgba(198,212,226,.85)";
      ctx.fillText("سلسلة " + num(world.combo), cx + cw - 10, cy + 31);
      ctx.restore();
    }

    /* boss bar */
    if (world.boss) {
      var b = world.boss, bw = S.W - 200, bx = 100, by = 10;
      var bf = Math.max(0, Math.min(1, b.hp / b.maxHp));
      ctx.save();
      ctx.fillStyle = "rgba(6,12,22,.75)";
      pill(bx, by, bw, 13, 6.5); ctx.fill();
      ctx.fillStyle = bf > 0.5 ? "#FF4D6D" : "#FF2D55";
      pill(bx + 2, by + 2, Math.max(3, (bw - 4) * bf), 9, 4.5); ctx.fill();
      ctx.strokeStyle = "rgba(255,45,85,.5)";
      ctx.lineWidth = 1.4;
      pill(bx, by, bw, 13, 6.5); ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = "700 12px " + ARENA_FONT;
      ctx.fillStyle = b.state === "wind" ? "#FFE066" : "#FF8FA3";
      ctx.fillText(b.state === "wind" ? "الزعيم بيردّ عليك — ابعد" : "الزعيم", S.W / 2, by + 17);
      ctx.restore();
    }

    /* wave banner */
    if (banner.t > 0) {
      var bn = waveBanner(banner.wave);
      if (bn) {
        var a = banner.t > 1.55 ? (1.9 - banner.t) / 0.35 : Math.min(1, banner.t / 0.45);
        a = Math.max(0, Math.min(1, a));
        ctx.save();
        ctx.globalAlpha = a * 0.95;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "700 30px " + ARENA_FONT;
        ctx.fillStyle = "rgba(6,12,22,.55)";
        ctx.fillText(bn.title, S.W / 2 + 1.5, S.H * 0.3 + 1.5);
        ctx.fillStyle = "#F4FBFF";
        ctx.fillText(bn.title, S.W / 2, S.H * 0.3);
        if (bn.sub) {
          ctx.font = "600 15px " + ARENA_FONT;
          ctx.fillStyle = "#C8FF4D";
          ctx.fillText(bn.sub, S.W / 2, S.H * 0.3 + 30);
        }
        ctx.restore();
      }
    }
  }

  /* ---------------- hud ---------------- */
  var hudCache = {};
  function setText(id, v) {
    if (hudCache[id] === v) return;
    hudCache[id] = v;
    var el = $(id);
    if (el) el.textContent = v;
  }
  function syncHud() {
    if (!world) return;
    var p = world.player;
    var frac = clamp(p.hp / p.maxHp, 0, 1);
    var bar = $("hpBar");
    if (bar) bar.style.width = (frac * 100).toFixed(1) + "%";
    setText("hpVal", num(Math.ceil(p.hp)));
    setText("waveVal", num(Math.min(world.wave + 1, S.MAX_WAVE)) + "/" + num(S.MAX_WAVE));
    var stNow = S.stageFor(world.wave);
    if (stNow) {
      setText("stageVal", num(stNow.idx + 1) + " · " + stNow.name);
      setText("stageRule", stNow.rule);
    }
    setText("scoreVal", num(world.score));
    setText("bestVal", num(best));
    var cell = $("hpCell");
    if (cell) cell.classList.toggle("is-low", frac <= 0.3);
    var chipKey = "";
    for (var wk in world.weapons) if (world.weapons[wk].on) chipKey += wk;
    if (hudCache.chips !== chipKey) {
      hudCache.chips = chipKey;
      var chips = $("chips");
      if (chips) chips.innerHTML = weaponChips();
    }
    var db = $("dashBtn");
    if (db) {
      var cd = Math.max(0, p.dashCd);
      var ready = cd <= 0;
      if (db.classList.contains("is-ready") !== ready) db.classList.toggle("is-ready", ready);
      var pct = ready ? 0 : Math.round((cd / 1.45) * 100);
      if (db.dataset.pct !== String(pct)) {
        db.dataset.pct = String(pct);
        db.style.setProperty("--cd", pct + "%");
      }
    }
  }

  /* ---------------- overlay ---------------- */
  function ovOpen(html, cls) {
    var ov = $("overlay"), card = $("ovCard");
    card.className = "ov-card" + (cls ? " " + cls : "");
    card.innerHTML = html;
    ov.classList.add("is-on");
    ov.setAttribute("aria-hidden", "false");
  }
  function ovClose() {
    var ov = $("overlay");
    ov.classList.remove("is-on");
    ov.setAttribute("aria-hidden", "true");
  }
  function isOvOpen() { return $("overlay").classList.contains("is-on"); }

  function weaponChips() {
    var out = [];
    for (var k in world.weapons) {
      if (!world.weapons[k].on) continue;
      var w = S.WEAPON[k];
      out.push('<span class="chip" style="--c:' + w.color + '">' + w.name + "</span>");
    }
    return out.join("");
  }

  function showStart() {
    var html =
      '<div class="ov-mark">' + (BRAND.logo || "") + "</div>" +
      '<h1 class="ov-title">' + (BRAND.name ? BRAND.name.ar : "صمود") + "</h1>" +
      '<p class="ov-sub">' + (BRAND.sub ? BRAND.sub.ar : "آخر واحد واقف") + "</p>" +
      '<p class="ov-line">' + TXT.hint + "</p>" +
      '<p class="ov-line">' + TXT.hint2 + "</p>" +
      '<div class="ov-best"><span>' + TXT.best + "</span><b>" + num(best) + "</b></div>" +
      (bestWave > 0 ? '<div class="ov-best"><span>' + TXT.bestWave + "</span><b>" + num(bestWave) + "/" + num(S.MAX_WAVE) + "</b></div>" : "") +
      '<div class="ov-actions"><button class="btn-solid" id="ovStart" type="button">' + TXT.start + "</button></div>" +
      '<button class="ov-link" id="ovHelp" type="button">' + TXT.helpTitle + "</button>";
    ovOpen(html, "ov-start");
    $("ovStart").addEventListener("click", startRun);
    $("ovHelp").addEventListener("click", showHelp);
  }

  function showHelp() {
    ui.help = true;
    var html =
      '<h2 class="ov-title ov-title--sm">' + TXT.helpTitle + "</h2>" +
      '<div class="help">' +
      "<p>" + TXT.help1 + "</p><p>" + TXT.help2 + "</p><p>" + TXT.help3 + "</p>" +
      "<p>" + TXT.help4 + "</p><p>" + TXT.help5 + "</p>" +
      "</div>" +
      '<div class="ov-actions"><button class="btn-solid" id="ovCloseHelp" type="button">' + TXT.close + "</button></div>";
    ovOpen(html, "ov-help");
    $("ovCloseHelp").addEventListener("click", function () {
      ui.help = false;
      if (!ui.started) showStart();
      else if (world && world.phase === "upgrade") showUpgrade();
      else ovClose();
    });
  }

  function showUpgrade() {
    ui.picking = true;
    var picks = world.upgradeChoices || [];
    var cards = picks.map(function (u, i) {
      var kind = u.kind === "weapon" ? "سلاح جديد" : u.tag;
      return '<button class="up-card" type="button" data-i="' + i + '">' +
        '<span class="up-tag">' + kind + "</span>" +
        '<span class="up-name">' + u.name + "</span>" +
        '<span class="up-text">' + u.text + "</span>" +
        "</button>";
    }).join("");
    var html =
      '<div class="ov-kicker">' + TXT.wave + " " + num(world.wave) + " خلصت · +" + num(10) + " " + TXT.hp + "</div>" +
      '<h2 class="ov-title ov-title--sm">' + TXT.pick + "</h2>" +
      '<p class="ov-sub">' + TXT.pickSub + "</p>" +
      '<div class="up-list">' + cards + "</div>" +
      '<div class="ov-chips">' + weaponChips() + "</div>";
    ovOpen(html, "ov-up");
    var btns = $("ovCard").querySelectorAll(".up-card");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (ev) {
        var idx = +ev.currentTarget.getAttribute("data-i");
        var pick = picks[idx];
        if (!pick) return;
        S.applyUpgrade(world, pick.id);
        ui.picking = false;
        audio.pick();
        toast(pick.name + " معاك");
        ovClose();
        S.startWave(world);
        audio.wave();
        syncHud();
      });
    }
  }

  function showEnd(won) {
    var score = world.score;
    var record = score > best;
    if (record) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {} }
    var reached = Math.min(world.wave + (won ? 1 : 0), S.MAX_WAVE);
    var waveRecord = reached > bestWave;
    if (waveRecord) { bestWave = reached; try { localStorage.setItem(BEST_WAVE_KEY, String(bestWave)); } catch (e) {} }
    var html =
      '<h2 class="ov-title ov-title--sm">' + (won ? TXT.won : TXT.over) + "</h2>" +
      '<div class="ov-score"><b>' + num(score) + "</b><span>" + TXT.score + "</span></div>" +
      (record ? '<div class="ov-record">' + TXT.record + "</div>" : "") +
      '<div class="ov-stats">' +
      '<div class="ov-stat"><b>' + num(world.kills) + "</b><span>" + TXT.kills + "</span></div>" +
      '<div class="ov-stat"><b>' + num(Math.min(world.wave + (won ? 1 : 0), S.MAX_WAVE)) + "</b><span>" + TXT.wave + "</span></div>" +
      '<div class="ov-stat"><b>' + num(Math.max(best, score)) + "</b><span>" + TXT.best + "</span></div>" +
      '<div class="ov-stat"><b>' + num(world.bestCombo) + "</b><span>" + TXT.streak + "</span></div>" +
      "</div>" +
      (waveRecord ? '<div class="ov-record">' + TXT.waveRecord + " · " + num(bestWave) + "/" + num(S.MAX_WAVE) + "</div>" : "") +
      '<p class="ov-sub">' + (won ? TXT.wonSub : (world.loseReason === "core" ? "القلب اتكسر. الوحوش وصلت له وانت مش هناك." : TXT.overSub + " " + num(world.wave + 1))) + "</p>" +
      '<div class="ov-chips">' + weaponChips() + "</div>" +
      '<div class="ov-actions"><button class="btn-solid" id="ovAgain" type="button">' + TXT.again + "</button></div>";
    ovOpen(html, "ov-end");
    $("ovAgain").addEventListener("click", startRun);
  }

  var toastTimer = 0;
  function toast(msg) {
    var el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 1600);
  }

  /* ---------------- run ---------------- */
  var lastKills = 0, lastHp = 0, lastBolts = 0, lastRings = 0, prevPhase = "ready";
  var lastBoss = false, shownWave = -1;

  function startRun() {
    world = S.makeWorld();
    ui.started = true;
    ui.picking = false;
    ui.paused = false;
    shake = 0; hurtVig = 0;
    S.startWave(world);
    ovClose();
    syncHud();
    audio.wave();
    lastKills = 0; lastHp = world.player.hp; lastBolts = 0; lastRings = 0; prevPhase = "fight";
    lastBoss = false; shownWave = -1; banner.t = 0;
    syncPauseButton();
  }

  function syncPauseButton() {
    var btn = $("pauseBtn");
    if (!btn) return;
    var fighting = !!(world && world.phase === "fight" && ui.started);
    if (!fighting) ui.paused = false;
    btn.hidden = !fighting;
    btn.classList.toggle("is-paused", fighting && ui.paused);
    var label = ui.paused ? "استئناف اللعبة" : "إيقاف اللعبة مؤقتًا";
    btn.setAttribute("aria-label", label);
    btn.title = label;
  }

  function setPaused(paused) {
    if (!world || world.phase !== "fight" || isOvOpen()) return;
    ui.paused = !!paused;
    if (ui.paused) {
      joy.on = false; joy.mx = 0; joy.my = 0;
      ui.dragging = false;
      dashWanted = false;
      keys = {};
      acc = 0;
    }
    syncPauseButton();
  }

  /* ---------------- input ---------------- */
  function worldPoint(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left - view.ox) / view.k,
      y: (ev.clientY - r.top - view.oy) / view.k
    };
  }
  function setJoy(ev) {
    var p = worldPoint(ev);
    var dx = p.x - joy.ox, dy = p.y - joy.oy;
    var m = Math.hypot(dx, dy);
    var dead = 6, full = 52;
    if (m < dead) { joy.mx = 0; joy.my = 0; return; }
    var s = Math.min(1, (m - dead) / (full - dead));
    joy.mx = (dx / m) * s;
    joy.my = (dy / m) * s;
  }
  function bindInput() {
    canvas.addEventListener("pointerdown", function (ev) {
      if (!world || world.phase !== "fight" || ui.paused || isOvOpen()) return;
      ev.preventDefault();
      ui.dragging = true;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      var p = worldPoint(ev);
      joy.on = true; joy.ox = p.x; joy.oy = p.y; joy.mx = 0; joy.my = 0;
    }, { passive: false });

    canvas.addEventListener("pointermove", function (ev) {
      if (!joy.on) return;
      ev.preventDefault();
      setJoy(ev);
    }, { passive: false });

    function endTouch() {
      if (!joy.on) return;
      joy.on = false; joy.mx = 0; joy.my = 0; ui.dragging = false;
    }
    canvas.addEventListener("pointerup", endTouch);
    canvas.addEventListener("pointercancel", endTouch);
    canvas.addEventListener("lostpointercapture", endTouch);

    var db = $("dashBtn");
    db.addEventListener("pointerdown", function (ev) {
      if (ui.paused) return;
      ev.preventDefault();
      dashWanted = true;
      if (world && world.phase === "fight" && world.player.dashCd <= 0) audio.dash();
    }, { passive: false });

    window.addEventListener("keydown", function (ev) {
      var k = ev.key.toLowerCase();
      keys[k] = true;
      if (k === " " || k === "shift") { dashWanted = true; ev.preventDefault(); }
      if (k === "escape" && ui.started && world && world.phase === "fight" && !isOvOpen()) showHelp();
    });
    window.addEventListener("keyup", function (ev) { keys[ev.key.toLowerCase()] = false; });

    $("helpBtn").addEventListener("click", function () {
      if (isOvOpen() && ui.picking) return;
      showHelp();
    });
    $("soundBtn").addEventListener("click", function () { audio.toggle(); });
    $("pauseBtn").addEventListener("click", function () { setPaused(!ui.paused); });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { joy.on = false; joy.mx = 0; joy.my = 0; }
      lastTs = 0;
    });
  }

  function keyboardDir() {
    var mx = 0, my = 0;
    if (keys["a"] || keys["arrowleft"]) mx -= 1;
    if (keys["d"] || keys["arrowright"]) mx += 1;
    if (keys["w"] || keys["arrowup"]) my -= 1;
    if (keys["s"] || keys["arrowdown"]) my += 1;
    return { mx: mx, my: my };
  }

  /* ---------------- loop ---------------- */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    if (world && world.phase === "fight" && !ui.paused && !isOvOpen()) {
      var inp = { mx: joy.mx, my: joy.my, dash: dashWanted };
      var kd = keyboardDir();
      if (kd.mx || kd.my) { inp.mx = kd.mx; inp.my = kd.my; }
      dashWanted = false;
      acc += dt * (ui.speed || 1);
      var guard = 0;
      while (acc >= STEP && guard < 24) { S.step(world, STEP, inp); acc -= STEP; guard++; }
      if (guard >= 5) acc = 0;

      if (world.kills > lastKills) {
        audio.kill(world.combo);
        if (world.combo === 5 || world.combo === 10 || world.combo === 15 || world.combo === 20) audio.streak(world.combo);
        lastKills = world.kills;
      }
      if (world.boss && !lastBoss) { audio.boss(); shake = 1; }
      lastBoss = !!world.boss;
      if (world.player.hp < lastHp) { audio.hurt(); shake = 1; hurtVig = 1; lastHp = world.player.hp; }
      else if (world.player.hp > lastHp) lastHp = world.player.hp;
      if (world.bolts.length > lastBolts) audio.shot();
      lastBolts = world.bolts.length;
      var rings = 0;
      for (var i = 0; i < world.fx.length; i++) if (world.fx[i].k === "ring") rings++;
      if (rings > lastRings) audio.pulse();
      lastRings = rings;

      syncHud();
    } else {
      dashWanted = false;
      if (world && world.phase === "fight") syncHud();
    }

    if (world && world.phase === "fight" && world.wave !== shownWave) {
      shownWave = world.wave;
      banner.wave = world.wave;
      banner.t = 1.9;
    }
    if (banner.t > 0 && !ui.paused) banner.t = Math.max(0, banner.t - dt);

    /* phase changes are handled even when a frame skips the step block */
    if (world && world.phase !== prevPhase) {
      var was = prevPhase;
      prevPhase = world.phase;
      if (world.phase === "upgrade" && was === "fight") {
        joy.on = false; joy.mx = 0; joy.my = 0;
        showUpgrade();
      } else if (world.phase === "over") {
        audio.over(); setTimeout(function () { showEnd(false); }, 620);
      } else if (world.phase === "won") {
        audio.win(); setTimeout(function () { showEnd(true); }, 700);
      }
    }

    if (!ui.paused) {
      if (shake > 0) shake = Math.max(0, shake - dt * 3.2);
      if (hurtVig > 0) hurtVig = Math.max(0, hurtVig - dt * 1.6);
    }
    syncPauseButton();
    draw();
  }

  /* ---------------- boot ---------------- */
  function boot() {
    canvas = $("arena");
    ctx = canvas.getContext("2d");
    floor = document.createElement("canvas");
    document.body.classList.toggle("is-muted", audio.muted());
    $("soundBtn").setAttribute("aria-pressed", audio.muted() ? "false" : "true");
    var lg = $("brandLogo");
    if (lg && BRAND.logo) lg.innerHTML = BRAND.logo;
    resize();
    if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe($("arenaWrap"));
    window.addEventListener("resize", function () { resize(); });
    window.addEventListener("orientationchange", function () { setTimeout(resize, 250); });
    bindInput();
    world = S.makeWorld();
    syncHud();
    showStart();
    if (location.hash === "#dev") {
      window.SUMUD_DEV = {
        world: function () { return world; },
        jump: function (n) { world = S.makeWorld(7); ui.started = true; world.wave = n; S.startWave(world); ovClose(); syncHud(); },
        speed: function (n) { ui.speed = n; },
        snap: function () { return JSON.stringify(world); },
        load: function (json) {
          world = JSON.parse(json);
          world.rnd = S.RNG(world.seed + Math.floor(world.t * 1000));
          ui.started = true; ovClose(); syncHud();
          /* a snapshot taken between waves resumes into the next one */
          if (world.phase === "upgrade") { S.startWave(world); syncHud(); }
        },
        combo: function (n) { world.combo = n; world.comboT = 2.4; }
      };
    }
    requestAnimationFrame(frame);
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
  }

  /* debug hook: only when the page is opened with ?debug */
  if (/[?&]debug/.test(location.search)) {
    window.__sumud = {
      get world() { return world; },
      get view() { return view; },
      get joy() { return joy; },
      start: startRun,
      step: function (n, inp) { for (var i = 0; i < n; i++) S.step(world, STEP, inp || { mx: 0, my: 0 }); },
      pick: function (i) {
        var b = $("ovCard").querySelectorAll(".up-card")[i];
        if (b) b.click();
      },
      applyFirst: function () {
        var pick = world.upgradeChoices && world.upgradeChoices[0];
        if (!pick) return false;
        S.applyUpgrade(world, pick.id);
        S.startWave(world);
        prevPhase = "fight";
        return true;
      },
      best: function () { return best; }
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
