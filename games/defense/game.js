/* برج الدفاع (NILE DEFENSE) — the board, the art and the touch handling.
   Original canvas art, no dependencies, no build step. The rules live in core.js.
   Sections: text · state · audio · art · draw · input · ui · boot */
(function () {
  "use strict";

  var BRAND = window.DEFENSE || {};
  var DEF = window.DEF;
  var SAVE_KEY = "tantawe-defense-v1";
  var BEST_KEY = "tantawe-defense-best";
  var MAP = 0;
  function mapKey() { return DEF.MAPS[MAP] ? DEF.MAPS[MAP].key : "nile"; }
  function saveKey() { return SAVE_KEY + ":" + mapKey(); }
  function bestKey() { return BEST_KEY + ":" + mapKey(); }
  function mapCleared(i) {
    try { return (parseInt(localStorage.getItem(BEST_KEY + ":" + DEF.MAPS[i].key) || "0", 10) || 0) >= DEF.totalWaves(i); } catch (e) { return false; }
  }
  function mapUnlocked(i) { return i === 0 || mapCleared(i - 1); }
  var STEP = 1 / 60;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function fmt(n) { return Math.round(n).toString(); }
  /* one numeral system on the page: Arabic-Indic everywhere */
  var AR_D = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function num(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_D[+d]; }).replace(/\./g, "٫");
  }
  function numf(n, d) { return num(Number(n).toFixed(d == null ? 1 : d)); }

  var TXT = {
    tagline: "حصن النيل",
    hintPlace: "دوس على مربع فاضي جنب الطريق عشان تحط البرج. الدايره الحواليك بتوضح مداه.",
    hintPlay: "الأبراج بتضرب اللي في المقدمة. دوس على برج عشان تطوّره أو تبيعه.",
    hintNoGold: "الذهب مش كفاية للبرج ده — خلّص موجة وارجع.",
    start: "ابدأ الموجة",
    running: "الموجة شغالة",
    next: "اللي جاي",
    nextEmpty: "آخر موجة",
    gold: "ذهب", lives: "أرواح", wave: "موجة",
    up: "ترقية", sell: "بيع", max: "أقصى مستوى",
    lvl: "مستوى", dps: "ضرر/ث", range: "مدى", dmg: "ضرر",
    built: "البرج اتحط",
    upDone: "الترقية تمت",
    sold: "اتباع",
    noGold: "الذهب مش كفاية",
    waveClear: "الموجة خلصت",
    bonus: "مكافأة",
    saved: "تقدمك محفوظ على الجهاز",
    resumed: "رجعت من الموجة",
    over: "الأرواح خلصت",
    overSub: "الموجة اللي وقفتك",
    wonSub: "المعبد في أمان. جرّب تاني بمزيج تاني من الأبراج.",
    again: "من الأول", close: "تمام", help: "طريقة اللعب",
    reached: "وصلت للموجة", kills: "قتلت", unspent: "ذهب مش مصروف",
    leaks: "اللي عدّى",
    tipArmor: "الجعران والمومياء عندهم <b>درع</b>: بيقلل كل ضربة ثابت، فالمسلة السريعة بتعمل معاهم ضرر قليل. <b>الهرم</b> ضربته تقيلة فالدرع مش بيفرق معاه.",
    tipSwarm: "الزحمة الخفيفة محتاجة <b>ضرر مساحة</b>: عين حورس بتضرب كل اللي واقفين جنب بعض مرة واحدة.",
    tipBoss: "أبوفيس بيمشي ورا الحراس، فالأبراج بتضرب الحراس قبله. هرّم برج قريب من آخر الطريق أو زوّد الضرر.",
    tipGold: "كان معاك ذهب مش مصروف — الترقيات والبرج التاني بيوقفوا الموجة الجاية.",
    tipMix: "التلات أنواع مش بديل لبعض: مسلة للزحمة، هرم للدرع، عين للمجاميع.",
    helpTitle: "طريقة اللعب",
    h1: "حط أبراج على الرمل جنب الطريق. الأعداء بيمشوا من البوابة للمعبد — لو واحد وصل، تخسر روح.",
    h2: "المسلة: رخيصة وسريعة، أحسن حاجة للزحمة الخفيفة. الهرم: ضربة واحدة تقيلة، بيكسر الدرع. عين حورس: ضرر مساحة على كل اللي جنب بعض.",
    h3: "دوس على أي برج عشان تطوّره. كل مستوى بيزوّد الضرر والمدى — الفرق بيبان في الموجة اللي بعدها.",
    h4: "الأبراج بتضرب اللي في المقدمة. البيع بيرجّع ٦٠٪ من اللي اتصرف.",
    h5: "تقدمك بيتحفظ لوحده بعد كل موجة. تقدر تقفل وترجع تكمل.",
    speed: "سرعة"
  };

  /* ---------------- state ---------------- */
  var W = null;
  var ui = {
    tool: null,          /* tower type armed for placing */
    sel: null,           /* selected tower */
    hover: null,         /* {c,r} under the finger / mouse */
    press: null,         /* {c,r,x,y} where the pointer went down */
    speed: 1,
    paused: false,
    help: false,
    dragging: false
  };
  var view = { w: 0, h: 0, T: 0, ox: 0, oy: 0, dpr: 1 };
  var fx = [];           /* visual particles */
  var shake = 0;
  var leakFlash = 0;
  var lastTs = 0, acc = 0, running = false;
  var toastTimer = 0, comboEl = null;

  /* ---------------- audio ---------------- */
  var audio = (function () {
    var ctx = null, muted = false;
    try { muted = localStorage.getItem("mt-muted") === "1"; } catch (e) {}
    function ac() {
      if (ctx) return ctx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { ctx = null; }
      return ctx;
    }
    function blip(freq, dur, type, gain, slide) {
      if (muted) return;
      var c = ac();
      if (!c) return;
      if (c.state === "suspended") c.resume();
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), c.currentTime + dur);
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(gain || 0.06, c.currentTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur + 0.02);
    }
    return {
      isMuted: function () { return muted; },
      toggle: function () {
        muted = !muted;
        try { localStorage.setItem("mt-muted", muted ? "1" : "0"); } catch (e) {}
        document.body.classList.toggle("is-muted", muted);
        $("soundBtn").setAttribute("aria-pressed", muted ? "false" : "true");
        if (!muted) blip(660, 0.06, "triangle", 0.05);
        return muted;
      },
      shoot: function (type) {
        if (type === "pyramid") blip(150, 0.12, "sawtooth", 0.05, 70);
        else if (type === "eye") blip(520, 0.1, "sine", 0.035, 300);
        else if (type === "nile") blip(420, 0.1, "sine", 0.03, 260);
        else if (type === "storm") blip(760, 0.09, "square", 0.03, 480);
        else if (type === "sun") blip(240, 0.16, "sawtooth", 0.045, 120);
        else blip(760, 0.05, "square", 0.022, 620);
      },
      kill: function (boss) { blip(boss ? 90 : 220, boss ? 0.3 : 0.07, "triangle", boss ? 0.09 : 0.03, boss ? 50 : 150); },
      place: function () { blip(420, 0.09, "triangle", 0.05, 620); },
      up: function () { blip(560, 0.09, "triangle", 0.05); setTimeout(function () { blip(840, 0.12, "triangle", 0.05); }, 70); },
      sell: function () { blip(300, 0.1, "sine", 0.04, 180); },
      leak: function () { blip(120, 0.22, "sawtooth", 0.06, 60); },
      wave: function () { blip(300, 0.14, "triangle", 0.05, 420); },
      clear: function () { blip(600, 0.1, "triangle", 0.05); setTimeout(function () { blip(900, 0.16, "triangle", 0.05); }, 90); },
      lose: function () { blip(200, 0.5, "sawtooth", 0.08, 60); },
      win: function () { [520, 660, 780, 1040].forEach(function (f, i) { setTimeout(function () { blip(f, 0.16, "triangle", 0.05); }, i * 110); }); }
    };
  })();

  /* ---------------- save / load ---------------- */
  function save() {
    if (!W) return;
    try { localStorage.setItem(saveKey(), JSON.stringify(DEF.snapshot(W))); } catch (e) {}
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(saveKey());
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }
  function bestWave() {
    try { return parseInt(localStorage.getItem(bestKey()) || "0", 10) || 0; } catch (e) { return 0; }
  }
  function setBest(n) {
    try { if (n > bestWave()) localStorage.setItem(bestKey(), String(n)); } catch (e) {}
  }
  function clearSave() { try { localStorage.removeItem(saveKey()); } catch (e) {} }

  /* ---------------- canvas ---------------- */
  var canvas = $("board");
  var ctx = canvas.getContext("2d");
  var staticLayer = document.createElement("canvas");
  var sctx = staticLayer.getContext("2d");

  function resize() {
    var wrap = $("boardWrap");
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (w < 20 || h < 20) return;
    var dpr = Math.min(2.5, window.devicePixelRatio || 1);
    var T = Math.min(w / DEF.COLS, h / DEF.ROWS);
    T = Math.max(10, Math.floor(T * 2) / 2);
    var bw = Math.round(T * DEF.COLS), bh = Math.round(T * DEF.ROWS);
    T = bw / DEF.COLS;
    canvas.style.width = bw + "px";
    canvas.style.height = bh + "px";
    canvas.width = Math.round(bw * dpr);
    canvas.height = Math.round(bh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    staticLayer.width = Math.round(bw * dpr);
    staticLayer.height = Math.round(bh * dpr);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view = { w: bw, h: bh, T: T, ox: 0, oy: 0, dpr: dpr };
    buildStatic();
  }

  /* ---------------- art: the map ---------------- */
  /* آخر نقطة في الطريق = مكان المعبد بالظبط، جوّه اللوحة — عشان كل الخرايط تخلص
     بنهاية مستديرة نضيفة بدل ما الطريق يدخل في حرف الإطار ويبان مقصوص. */
  function exitCell() {
    var way = DEF.way(), e = way[way.length - 1], p = way[way.length - 2];
    var dx = e.x - p.x, dy = e.y - p.y;
    var len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    return {
      x: dx > 0 ? Math.min(e.x, 7.5) : dx < 0 ? Math.max(e.x, 0.5) : e.x,
      y: dy > 0 ? Math.min(e.y, 9.6) : dy < 0 ? Math.max(e.y, 0.4) : e.y,
      dx: dx, dy: dy
    };
  }

  function pathTrace(c, T) {
    c.beginPath();
    var p = DEF.way()[0];
    c.moveTo(p.x * T, p.y * T);
    var way = DEF.way();
    for (var i = 1; i < way.length - 1; i++) c.lineTo(way[i].x * T, way[i].y * T);
    var ex = exitCell();
    c.lineTo(ex.x * T, ex.y * T);
  }

  function buildStatic() {
    var T = view.T, w = view.w, h = view.h;
    var c = sctx;
    c.clearRect(0, 0, w, h);

    /* sand ground */
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#191410");
    g.addColorStop(0.55, "#141009");
    g.addColorStop(1, "#100D08");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    var rg = c.createRadialGradient(w * 0.5, h * 0.34, 0, w * 0.5, h * 0.34, Math.max(w, h) * 0.75);
    rg.addColorStop(0, "rgba(217, 165, 91,.075)");
    rg.addColorStop(1, "rgba(217, 165, 91,0)");
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);

    /* dune lines + grain, deterministic so a resize does not redraw a different map */
    var seed = 20261215;
    function r() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    c.strokeStyle = "rgba(217, 165, 91,.05)";
    c.lineWidth = Math.max(1, T * 0.02);
    for (var d = 0; d < 7; d++) {
      var y0 = r() * h, x0 = r() * w;
      c.beginPath();
      c.moveTo(x0 - w * 0.3, y0);
      c.bezierCurveTo(x0, y0 - T * 0.7, x0 + w * 0.25, y0 + T * 0.7, x0 + w * 0.55, y0);
      c.stroke();
    }
    for (var i = 0; i < 240; i++) {
      var x = r() * w, y = r() * h, s = r() * T * 0.035 + 0.4;
      c.fillStyle = "rgba(255, 243, 222," + (0.015 + r() * 0.03).toFixed(3) + ")";
      c.fillRect(x, y, s, s);
    }

    /* the road */
    c.lineCap = "round";
    c.lineJoin = "round";
    pathTrace(c, T);
    c.strokeStyle = "rgba(0,0,0,.55)";
    c.lineWidth = T * 1.02;
    c.stroke();
    pathTrace(c, T);
    c.strokeStyle = "#3A3021";
    c.lineWidth = T * 0.9;
    c.stroke();
    pathTrace(c, T);
    c.strokeStyle = "#4A3D2A";
    c.lineWidth = T * 0.76;
    c.stroke();
    pathTrace(c, T);
    c.strokeStyle = "rgba(238, 214, 181,.07)";
    c.lineWidth = T * 0.5;
    c.stroke();

    /* slab joints across the road */
    c.strokeStyle = "rgba(10,8,5,.5)";
    c.lineWidth = Math.max(1, T * 0.022);
    var step = 0.5;
    for (var dd = 0; dd < DEF.total(); dd += step) {
      var p = DEF.posAt(dd), a = p.a;
      var nx = -a.dy, ny = a.dx;
      var half = T * 0.37;
      c.beginPath();
      c.moveTo(p.x * T - nx * half, p.y * T - ny * half);
      c.lineTo(p.x * T + nx * half, p.y * T + ny * half);
      c.stroke();
    }

    /* dashed centre line */
    c.save();
    c.setLineDash([T * 0.16, T * 0.2]);
    pathTrace(c, T);
    c.strokeStyle = "rgba(217, 165, 91,.16)";
    c.lineWidth = Math.max(1.2, T * 0.045);
    c.stroke();
    c.restore();

    /* direction chevrons so the flow reads at a glance */
    c.strokeStyle = "rgba(238, 214, 181,.26)";
    c.lineWidth = Math.max(1.4, T * 0.045);
    c.lineCap = "round";
    for (var cd = 1.4; cd < DEF.total() - 0.6; cd += 1.9) {
      var pp = DEF.posAt(cd), aa = pp.a;
      var ang = Math.atan2(aa.dy, aa.dx);
      var cx2 = pp.x * T, cy2 = pp.y * T;
      c.save();
      c.translate(cx2, cy2);
      c.rotate(ang);
      c.beginPath();
      c.moveTo(-T * 0.09, -T * 0.1);
      c.lineTo(T * 0.07, 0);
      c.lineTo(-T * 0.09, T * 0.1);
      c.stroke();
      c.restore();
    }

    /* build pads: a faint dot on every buildable square */
    for (var cc = 0; cc < DEF.COLS; cc++) {
      for (var rr = 0; rr < DEF.ROWS; rr++) {
        if (DEF.isPathCell(cc, rr)) continue;
        c.fillStyle = "rgba(255, 243, 222,.11)";
        c.beginPath();
        c.arc((cc + 0.5) * T, (rr + 0.5) * T, Math.max(1, T * 0.035), 0, Math.PI * 2);
        c.fill();
      }
    }

    /* entrance gate (left) and temple (right, where a leak happens) */
    drawGate(c, T);
    drawTemple(c, T);

    /* frame */
    c.strokeStyle = "rgba(255, 243, 222,.07)";
    c.lineWidth = 1;
    c.strokeRect(0.5, 0.5, w - 1, h - 1);
  }

  /* بوابة واحدة نضيفة: عمودين على جنب الطريق وعتبة رفيعة بينهم */
  /* قد إيه في مساحة من نقطة لحد حرف اللوحة في اتجاه معيّن (بوحدات البلاط) */
  function roomToEdge(px, py, nx, ny) {
    var t = Infinity;
    if (nx > 1e-6) t = Math.min(t, (DEF.COLS - px) / nx);
    else if (nx < -1e-6) t = Math.min(t, (0 - px) / nx);
    if (ny > 1e-6) t = Math.min(t, (DEF.ROWS - py) / ny);
    else if (ny < -1e-6) t = Math.min(t, (0 - py) / ny);
    return Math.max(0, t);
  }

  function drawDoorway(c, T, px, py, dx, dy, big) {
    var gap = 0.56;                   /* بداية العمود من نص الطريق */
    var postH = big ? 1.0 : 0.78;     /* طول العمود */
    var postW = big ? 0.4 : 0.34;     /* تخانته على اتجاه الطريق */
    var col = "#3A3022";
    /* قرب الحرف: العمودين بيقرّبوا من الطريق ويقصّروا بدل ما يطلعوا برّه اللوحة */
    function side(sgn) {
      /* نسيب فراغ واضح بين العمود وحرف اللوحة، ونقصّر العمود بدل ما يلزق في الحرف */
      var avail = roomToEdge(px, py, sgn * -dy, sgn * dx) - 0.35;
      var g0 = Math.min(gap, Math.max(0.12, avail - 0.22));
      var L = Math.max(0.22, Math.min(postH, avail - g0));
      return { L: L, g0: g0, avail: avail };
    }
    var up = side(1), dn = side(-1);
    var half = Math.max(0.16, Math.min(gap + 0.1, Math.min(up.avail, dn.avail) - 0.02));
    c.save();
    c.translate(px * T, py * T);
    c.rotate(Math.atan2(dy, dx));
    c.fillStyle = col;
    [1, -1].forEach(function (sgn) {
      var g = sgn > 0 ? up : dn;
      var y0 = sgn > 0 ? g.g0 : -(g.g0 + g.L);
      c.fillRect(-postW / 2 * T, y0 * T, postW * T, g.L * T);
    });
    /* العتبة: خط رفيع بيعدّي على الطريق بين العمودين */
    c.fillStyle = "#4A3E2C";
    c.fillRect(-postW * 0.1 * T, -half * T, postW * 0.2 * T, half * 2 * T);
    /* خط ذهبي واحد على كل عمود */
    c.fillStyle = "rgba(217, 165, 91,.5)";
    [1, -1].forEach(function (sgn) {
      var g = sgn > 0 ? up : dn;
      var y0 = sgn > 0 ? g.g0 : -(g.g0 + g.L);
      c.fillRect(-postW / 2 * T, (sgn > 0 ? y0 : y0 + g.L - 0.06) * T, postW * T, Math.max(1, T * 0.06));
    });
    c.restore();
  }

  function drawGate(c, T) {
    var way = DEF.way();
    var a = way[0], b = way[1];
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    /* الدخول جوّه الخريطة، مش على الحرف */
    var px = dx > 0 ? 0.42 : dx < 0 ? 7.58 : a.x;
    var py = dy > 0 ? 0.42 : dy < 0 ? 10.58 : a.y;
    drawDoorway(c, T, px, py, dx, dy, false);
    /* أسهم بتقول الاتجاه */
    c.fillStyle = "rgba(255,107,107,.5)";
    for (var k = 0; k < 2; k++) {
      var ax = (px + dx * (0.7 + k * 0.5)) * T;
      var ay = (py + dy * (0.7 + k * 0.5)) * T;
      c.beginPath();
      c.moveTo(ax - dy * T * 0.13 - dx * T * 0.1, ay + dx * T * 0.13 - dy * T * 0.1);
      c.lineTo(ax + dx * T * 0.12, ay + dy * T * 0.12);
      c.lineTo(ax + dy * T * 0.13 - dx * T * 0.1, ay - dx * T * 0.13 - dy * T * 0.1);
      c.closePath();
      c.fill();
    }
  }

  function drawTemple(c, T) {
    var e = exitCell();
    drawDoorway(c, T, e.x, e.y, e.dx, e.dy, true);
  }

  function stone(c, x, y, w, h, base, edge) {
    c.fillStyle = base;
    c.fillRect(x, y, w, h);
    c.strokeStyle = edge;
    c.lineWidth = Math.max(1, w * 0.06);
    c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function drawTower(c, type, cx, cy, T, level, opts) {
    opts = opts || {};
    var s = T * 1.02;
    var recoil = opts.recoil || 0;
    c.save();
    c.translate(cx, cy);
    if (opts.alpha != null) c.globalAlpha = opts.alpha;

    /* shadow */
    c.fillStyle = "rgba(0,0,0,.45)";
    c.beginPath();
    c.ellipse(0, s * 0.34, s * 0.34, s * 0.12, 0, 0, Math.PI * 2);
    c.fill();

    if (type === "obelisk") {
      var col = opts.color || "#D9A55B";
      /* base */
      stone(c, -s * 0.33, s * 0.18, s * 0.66, s * 0.16, "#2C241A", "rgba(217, 165, 91,.4)");
      /* shaft */
      var top = -s * 0.4 + recoil * s * 0.04;
      c.beginPath();
      c.moveTo(-s * 0.22, s * 0.18);
      c.lineTo(s * 0.22, s * 0.18);
      c.lineTo(s * 0.13, top);
      c.lineTo(-s * 0.13, top);
      c.closePath();
      var sg = c.createLinearGradient(-s * 0.17, 0, s * 0.17, 0);
      sg.addColorStop(0, "#3A3022");
      sg.addColorStop(0.45, "#514433");
      sg.addColorStop(1, "#2A2318");
      c.fillStyle = sg;
      c.fill();
      c.strokeStyle = "rgba(217, 165, 91,.5)";
      c.lineWidth = Math.max(1, s * 0.02);
      c.stroke();
      /* cap */
      c.beginPath();
      c.moveTo(-s * 0.15, top);
      c.lineTo(0, top - s * 0.2);
      c.lineTo(s * 0.15, top);
      c.closePath();
      c.fillStyle = col;
      c.fill();
      /* glowing eye slit */
      if (level >= 3) {
        c.fillStyle = "rgba(238, 214, 181,.85)";
        c.beginPath();
        c.arc(0, top + s * 0.1, s * 0.035, 0, Math.PI * 2);
        c.fill();
      }
    } else if (type === "pyramid") {
      var col2 = opts.color || "#8FD6C4";
      var tiers = 3;
      for (var i = 0; i < tiers; i++) {
        var tw = s * (0.62 - i * 0.15);
        var th = s * 0.16;
        var ty = s * 0.26 - i * th;
        c.fillStyle = i % 2 ? "#2A3230" : "#333D3A";
        c.fillRect(-tw / 2, ty - th, tw, th);
        c.strokeStyle = "rgba(143,214,196,.28)";
        c.lineWidth = Math.max(1, s * 0.018);
        c.strokeRect(-tw / 2 + 0.5, ty - th + 0.5, tw - 1, th - 1);
      }
      /* capstone */
      var cy2 = s * 0.26 - tiers * s * 0.16;
      c.beginPath();
      c.moveTo(-s * 0.12, cy2);
      c.lineTo(0, cy2 - s * 0.17 - recoil * s * 0.03);
      c.lineTo(s * 0.12, cy2);
      c.closePath();
      c.fillStyle = col2;
      c.fill();
      if (level >= 3) {
        c.fillStyle = "rgba(143,214,196,.9)";
        c.beginPath();
        c.arc(0, cy2 - s * 0.08, s * 0.03, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      var col3 = opts.color || "#C9A6FF";
      var rr = s * (0.3 + (level - 1) * 0.012);
      c.fillStyle = "#2A2436";
      c.beginPath();
      c.arc(0, s * 0.06, rr, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(201,166,255,.45)";
      c.lineWidth = Math.max(1, s * 0.028);
      c.stroke();
      /* outer ring grows with level */
      c.strokeStyle = "rgba(201,166,255," + (0.25 + level * 0.12).toFixed(2) + ")";
      c.lineWidth = Math.max(1, s * 0.02);
      c.beginPath();
      c.arc(0, s * 0.06, rr + s * 0.06, 0, Math.PI * 2);
      c.stroke();
      /* eye */
      c.save();
      c.translate(0, s * 0.06);
      c.fillStyle = "rgba(255, 243, 222,.92)";
      c.beginPath();
      c.ellipse(0, 0, rr * 0.62, rr * 0.4, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = col3;
      c.beginPath();
      c.arc(0, 0, rr * 0.26 + recoil * s * 0.02, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#12101A";
      c.beginPath();
      c.arc(0, 0, rr * 0.11, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    if (type === "nile") {
      /* برج النيل: عمود ماء بقبة */
      stone(c, -s * 0.32, s * 0.18, s * 0.64, s * 0.16, "#1C2A33", "rgba(95,182,217,.45)");
      c.fillStyle = "#2C4E60";
      c.beginPath();
      c.moveTo(-s * 0.2, s * 0.18);
      c.lineTo(s * 0.2, s * 0.18);
      c.lineTo(s * 0.16, -s * 0.14 + recoil * s * 0.04);
      c.lineTo(-s * 0.16, -s * 0.14 + recoil * s * 0.04);
      c.closePath();
      c.fill();
      c.fillStyle = "#5FB6D9";
      c.beginPath();
      c.arc(0, -s * 0.16 + recoil * s * 0.04, s * 0.19, Math.PI, 0);
      c.fill();
      c.strokeStyle = "rgba(220,245,255,.85)";
      c.lineWidth = Math.max(1, s * 0.028);
      c.beginPath();
      c.moveTo(-s * 0.13, s * 0.02);
      c.quadraticCurveTo(-s * 0.05, -s * 0.05, s * 0.02, s * 0.02);
      c.quadraticCurveTo(s * 0.09, s * 0.09, s * 0.14, s * 0.02);
      c.stroke();
    } else if (type === "storm") {
      /* برج العاصفة: قرص وعليه صاعقة */
      stone(c, -s * 0.32, s * 0.18, s * 0.64, s * 0.16, "#2A2418", "rgba(232,193,90,.45)");
      c.fillStyle = "#4A3E22";
      c.beginPath();
      c.arc(0, s * 0.02, s * 0.27, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(232,193,90,.65)";
      c.lineWidth = Math.max(1, s * 0.024);
      c.stroke();
      c.fillStyle = "#FFE7A3";
      c.beginPath();
      c.moveTo(-s * 0.05, -s * 0.22 + recoil * s * 0.05);
      c.lineTo(s * 0.12, -s * 0.06);
      c.lineTo(s * 0.02, -s * 0.05);
      c.lineTo(s * 0.09, s * 0.18);
      c.lineTo(-s * 0.12, s * 0.0);
      c.lineTo(-s * 0.01, s * 0.01);
      c.closePath();
      c.fill();
    } else if (type === "sun") {
      /* برج الشمس: مسلة طويلة وعليها قرص */
      stone(c, -s * 0.32, s * 0.18, s * 0.64, s * 0.16, "#2E2116", "rgba(255,154,77,.45)");
      var spireG = c.createLinearGradient(-s * 0.12, 0, s * 0.12, 0);
      spireG.addColorStop(0, "#5A4227");
      spireG.addColorStop(0.5, "#8A6438");
      spireG.addColorStop(1, "#4A3520");
      c.fillStyle = spireG;
      c.beginPath();
      c.moveTo(-s * 0.13, s * 0.18);
      c.lineTo(s * 0.13, s * 0.18);
      c.lineTo(s * 0.09, -s * 0.24 + recoil * s * 0.05);
      c.lineTo(-s * 0.09, -s * 0.24 + recoil * s * 0.05);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(255,154,77,.5)";
      c.lineWidth = Math.max(1, s * 0.02);
      c.stroke();
      c.strokeStyle = "rgba(255,190,120,.55)";
      c.lineWidth = Math.max(1, s * 0.02);
      for (var sr = 0; sr < 8; sr++) {
        var sa = sr * Math.PI / 4;
        c.beginPath();
        c.moveTo(Math.cos(sa) * s * 0.2, -s * 0.3 + recoil * s * 0.05 + Math.sin(sa) * s * 0.2);
        c.lineTo(Math.cos(sa) * s * 0.28, -s * 0.3 + recoil * s * 0.05 + Math.sin(sa) * s * 0.28);
        c.stroke();
      }
      var sunG = c.createRadialGradient(-s * 0.04, -s * 0.34, 0, 0, -s * 0.3, s * 0.16);
      sunG.addColorStop(0, "#FFE7BE");
      sunG.addColorStop(1, "#FF8A34");
      c.fillStyle = sunG;
      c.beginPath();
      c.arc(0, -s * 0.3 + recoil * s * 0.05, s * 0.14, 0, Math.PI * 2);
      c.fill();
    }

    /* level pips */
    for (var p = 0; p < 4; p++) {
      var px = (p - 1.5) * s * 0.14;
      c.fillStyle = p < level ? "#EED6B5" : "rgba(255, 243, 222,.16)";
      c.beginPath();
      c.arc(px, s * 0.44, Math.max(1, s * 0.032), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  /* ---------------- art: enemies ---------------- */
  var ECO = {
    scorpion: "#C9553F",
    jackal: "#D9783B",
    mummy: "#D8D2C2",
    golem: "#8494A0",
    serpent: "#4FA36B",
    serpent2: "#D06A3A",
    serpent3: "#8A63C9"
  };

  function drawEnemy(c, e, T) {
    var p = DEF.posAt(e.d);
    var a = p.a;
    var ang = Math.atan2(a.dy, a.dx);
    var s = (DEF.ENEMY[e.type].r * 2) * T * 1.18;
    var x = p.x * T, y = p.y * T;
    var wob = Math.sin((e.d * 6 + e.id) * 1.4) * 0.06;
    var col = ECO[e.type];

    c.save();
    c.translate(x, y);

    /* shadow */
    c.fillStyle = "rgba(0,0,0,.4)";
    c.beginPath();
    c.ellipse(0, s * 0.3, s * 0.4, s * 0.14, 0, 0, Math.PI * 2);
    c.fill();

    c.rotate(ang);
    if (e.boss) {
      c.strokeStyle = "rgba(255,107,107,.35)";
      c.lineWidth = Math.max(1.5, s * 0.05);
      c.beginPath();
      c.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      c.stroke();
    }
    var flash = e.hitFlash > 0;

    if (e.type === "scorpion") {
      c.strokeStyle = col;
      c.lineWidth = Math.max(1.2, s * 0.1);
      c.lineCap = "round";
      /* legs */
      for (var i = 0; i < 3; i++) {
        var lx = -s * 0.18 + i * s * 0.16;
        c.beginPath(); c.moveTo(lx, -s * 0.1); c.lineTo(lx - s * 0.06, -s * 0.3 - wob * s); c.stroke();
        c.beginPath(); c.moveTo(lx, s * 0.1); c.lineTo(lx - s * 0.06, s * 0.3 + wob * s); c.stroke();
      }
      /* tail */
      c.beginPath();
      c.moveTo(-s * 0.26, 0);
      c.quadraticCurveTo(-s * 0.62, -s * 0.18, -s * 0.5, -s * 0.46);
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(-s * 0.56, -s * 0.44);
      c.lineTo(-s * 0.4, -s * 0.5);
      c.lineTo(-s * 0.5, -s * 0.62);
      c.closePath();
      c.fill();
      /* body */
      c.beginPath();
      c.ellipse(0, 0, s * 0.3, s * 0.19, 0, 0, Math.PI * 2);
      c.fillStyle = flash ? "#FFD9CF" : col;
      c.fill();
      /* claws */
      [-1, 1].forEach(function (sg) {
        c.beginPath();
        c.ellipse(s * 0.32, sg * s * 0.19, s * 0.13, s * 0.09, sg * 0.5, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = "#1A0E0A";
      c.beginPath(); c.arc(s * 0.14, -s * 0.05, s * 0.035, 0, 7); c.fill();
      c.beginPath(); c.arc(s * 0.14, s * 0.05, s * 0.035, 0, 7); c.fill();
    } else if (e.type === "jackal") {
      c.fillStyle = flash ? "#FFE2C7" : col;
      /* tail */
      c.strokeStyle = col;
      c.lineWidth = Math.max(1.2, s * 0.08);
      c.beginPath();
      c.moveTo(-s * 0.28, 0);
      c.quadraticCurveTo(-s * 0.5, -s * 0.1 + wob * s, -s * 0.58, -s * 0.3);
      c.stroke();
      /* body */
      c.beginPath();
      c.ellipse(-s * 0.04, 0, s * 0.3, s * 0.18, 0, 0, Math.PI * 2);
      c.fill();
      /* legs */
      c.lineWidth = Math.max(1.2, s * 0.09);
      c.beginPath(); c.moveTo(s * 0.1, s * 0.12); c.lineTo(s * 0.1 + wob * s, s * 0.3); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.16, s * 0.12); c.lineTo(-s * 0.16 - wob * s, s * 0.3); c.stroke();
      /* head */
      c.beginPath();
      c.moveTo(s * 0.22, -s * 0.06);
      c.lineTo(s * 0.52, 0);
      c.lineTo(s * 0.22, s * 0.1);
      c.closePath();
      c.fill();
      /* ears */
      [-1, 1].forEach(function (sg) {
        c.beginPath();
        c.moveTo(s * 0.2, sg * s * 0.08);
        c.lineTo(s * 0.14, sg * s * 0.3);
        c.lineTo(s * 0.3, sg * s * 0.1);
        c.closePath();
        c.fill();
      });
      c.fillStyle = "#FFE9C9";
      c.beginPath(); c.arc(s * 0.34, -s * 0.03, s * 0.032, 0, 7); c.fill();
    } else if (e.type === "mummy") {
      c.rotate(-ang);
      c.fillStyle = flash ? "#FFFFFF" : col;
      /* body */
      c.beginPath();
      if (c.roundRect) c.roundRect(-s * 0.2, -s * 0.28 + wob * s * 0.4, s * 0.4, s * 0.56, s * 0.1);
      else c.rect(-s * 0.2, -s * 0.28, s * 0.4, s * 0.56);
      c.fill();
      /* bandages */
      c.strokeStyle = "rgba(120,110,92,.55)";
      c.lineWidth = Math.max(1, s * 0.045);
      for (var b = 0; b < 4; b++) {
        var by = -s * 0.2 + b * s * 0.14;
        c.beginPath();
        c.moveTo(-s * 0.2, by);
        c.lineTo(s * 0.2, by + s * 0.05);
        c.stroke();
      }
      /* head */
      c.fillStyle = flash ? "#FFFFFF" : "#E7E1D2";
      c.beginPath();
      c.arc(0, -s * 0.34, s * 0.16, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#FFB03A";
      c.beginPath(); c.arc(-s * 0.05, -s * 0.36, s * 0.032, 0, 7); c.fill();
      c.beginPath(); c.arc(s * 0.05, -s * 0.36, s * 0.032, 0, 7); c.fill();
    } else if (e.type === "golem") {
      c.fillStyle = flash ? "#E6F2F7" : col;
      c.beginPath();
      var R = s * 0.42;
      for (var k = 0; k < 6; k++) {
        var th = (k / 6) * Math.PI * 2 + 0.3;
        var px = Math.cos(th) * R, py = Math.sin(th) * R * 0.8;
        if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(20,26,30,.55)";
      c.lineWidth = Math.max(1, s * 0.05);
      c.beginPath();
      c.moveTo(-R * 0.6, 0); c.lineTo(R * 0.6, 0);
      c.moveTo(0, -R * 0.5); c.lineTo(0, R * 0.5);
      c.stroke();
      /* scarab head */
      c.fillStyle = flash ? "#FFFFFF" : "#5F6F7A";
      c.beginPath();
      c.ellipse(R * 0.5, 0, s * 0.13, s * 0.1, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#FFC24A";
      c.beginPath(); c.arc(R * 0.52, -s * 0.04, s * 0.026, 0, 7); c.fill();
    } else {
      /* serpent */
      c.strokeStyle = col;
      c.lineCap = "round";
      for (var t2 = 3; t2 >= 1; t2--) {
        c.lineWidth = s * 0.42 * (t2 / 3) + s * 0.12;
        c.globalAlpha = 0.95;
        c.beginPath();
        c.moveTo(-s * 0.1 * t2, Math.sin(t2 * 1.1 + wob * 4) * s * 0.14);
        c.lineTo(-s * 0.34 * (t2 + 1), Math.sin((t2 + 1) * 1.1 + wob * 4) * s * 0.16);
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = flash ? "#DFFFE9" : col;
      c.beginPath();
      c.moveTo(s * 0.42, 0);
      c.lineTo(s * 0.02, -s * 0.24);
      c.lineTo(-s * 0.12, 0);
      c.lineTo(s * 0.02, s * 0.24);
      c.closePath();
      c.fill();
      c.fillStyle = "#FFE14A";
      c.beginPath(); c.arc(s * 0.14, -s * 0.08, s * 0.04, 0, 7); c.fill();
      c.beginPath(); c.arc(s * 0.14, s * 0.08, s * 0.04, 0, 7); c.fill();
      c.strokeStyle = "#FF5B5B";
      c.lineWidth = Math.max(1, s * 0.03);
      c.beginPath();
      c.moveTo(s * 0.42, 0); c.lineTo(s * 0.56, 0);
      c.stroke();
    }
    c.restore();

    /* hp bar + armor badge */
    if (e.hp < e.maxHp || e.boss) {
      var bw = T * (e.boss ? 0.86 : 0.6);
      var bh = Math.max(2.5, T * 0.055);
      var bx = x - bw / 2, by = y - s * (e.boss ? 0.72 : 0.62) - bh;
      c.fillStyle = "rgba(8,8,10,.72)";
      c.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      c.fillStyle = "rgba(255, 243, 222,.14)";
      c.fillRect(bx, by, bw, bh);
      c.fillStyle = e.boss ? "#FF6B6B" : (e.hp / e.maxHp > 0.45 ? "#5BD98A" : "#FFB03A");
      c.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
      if (e.armor > 0) {
        c.fillStyle = "rgba(143,214,196,.9)";
        var ax = bx - T * 0.13, ay = by + bh / 2;
        c.beginPath();
        c.moveTo(ax, ay - bh * 0.9);
        c.lineTo(ax + bh * 0.8, ay - bh * 0.45);
        c.lineTo(ax + bh * 0.8, ay + bh * 0.5);
        c.lineTo(ax, ay + bh * 1.1);
        c.lineTo(ax - bh * 0.8, ay + bh * 0.5);
        c.lineTo(ax - bh * 0.8, ay - bh * 0.45);
        c.closePath();
        c.fill();
      }
    }
  }

  /* ---------------- fx ---------------- */
  var typeCol = { obelisk: "#D9A55B", pyramid: "#8FD6C4", eye: "#C9A6FF", nile: "#5FB6D9", storm: "#E8C15A", sun: "#FF9A4D" };
  var sfxBudget = 0, sfxClock = 0;

  function sfx(fn) {
    if (sfxBudget <= 0) return;
    sfxBudget--;
    fn();
  }

  function drainFx() {
    var list = W.fx;
    if (!list.length) return;
    W.fx = [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (f.k === "shot") {
        fx.push({ k: "tracer", type: f.type, x: f.x, y: f.y, tx: f.tx, ty: f.ty, t: 0, ttl: f.type === "pyramid" ? 0.2 : 0.13 });
        if (f.type === "obelisk") sfx(function () { audio.shoot("obelisk"); });
      } else if (f.k === "hit") {
        fx.push({ k: "ring", x: f.x, y: f.y, r0: 0.04, r1: f.type === "pyramid" ? 0.4 : 0.24, col: typeCol[f.type] || "#fff", t: 0, ttl: 0.26 });
        if (f.type !== "obelisk") sfx(function () { audio.shoot(f.type); });
      } else if (f.k === "frost") {
        fx.push({ k: "ring", x: f.x, y: f.y, r0: 0.05, r1: 0.3, col: "#9FE0F5", t: 0, ttl: 0.3 });
      } else if (f.k === "chain") {
        fx.push({ k: "tracer", type: "storm", x: f.x, y: f.y, tx: f.tx, ty: f.ty, t: 0, ttl: 0.12 });
      } else if (f.k === "beam") {
        fx.push({ k: "tracer", type: "sun", x: f.x, y: f.y, tx: f.tx, ty: f.ty, t: 0, ttl: 0.22 });
      } else if (f.k === "splash") {
        fx.push({ k: "ring", x: f.x, y: f.y, r0: 0.15, r1: f.r, col: "#C9A6FF", t: 0, ttl: 0.32 });
      } else if (f.k === "kill") {
        fx.push({ k: "txt", x: f.x, y: f.y, txt: "+" + num(f.gold), col: "#EED6B5", t: 0, ttl: 0.75 });
        fx.push({ k: "ring", x: f.x, y: f.y, r0: 0.05, r1: 0.3, col: "rgba(238, 214, 181,.7)", t: 0, ttl: 0.25 });
        sfx(function () { audio.kill(f.boss); });
      } else if (f.k === "leak") {
        fx.push({ k: "txt", x: 7.2, y: 8.9, txt: "-" + num(f.leak), col: "#FF6B6B", t: 0, ttl: 1.2 });
        leakFlash = 1;
        shake = Math.min(7, shake + 4);
        audio.leak();
        $("livesCell").classList.remove("is-hit");
        void $("livesCell").offsetWidth;
        $("livesCell").classList.add("is-hit");
      } else if (f.k === "build") {
        audio.place();
        fx.push({ k: "ring", x: f.c + 0.5, y: f.r + 0.5, r0: 0.1, r1: 0.55, col: "rgba(217, 165, 91,.8)", t: 0, ttl: 0.35 });
      } else if (f.k === "upgrade") {
        audio.up();
        fx.push({ k: "ring", x: f.c + 0.5, y: f.r + 0.5, r0: 0.2, r1: 0.8, col: "rgba(238, 214, 181,.9)", t: 0, ttl: 0.45 });
        fx.push({ k: "txt", x: f.c + 0.5, y: f.r + 0.1, txt: "L" + num(f.level), col: "#EED6B5", t: 0, ttl: 0.7 });
      } else if (f.k === "sell") {
        audio.sell();
        fx.push({ k: "ring", x: f.c + 0.5, y: f.r + 0.5, r0: 0.4, r1: 0.1, col: "rgba(255, 243, 222,.5)", t: 0, ttl: 0.3 });
      } else if (f.k === "wave") {
        audio.wave();
        showCombo(TXT.wave + " " + num(f.wave + 1));
      } else if (f.k === "clear") {
        audio.clear();
        var w = DEF.waveDef(f.wave);
        fx.push({ k: "txt", x: 3.4, y: 5.2, txt: "+" + num(w.bonus) + " " + TXT.gold, col: "#EED6B5", t: 0, ttl: 1.4 });
        showCombo(TXT.waveClear + " · +" + num(w.bonus) + " " + TXT.gold);
        save();
        setBest(W.wave);
      } else if (f.k === "lose") {
        audio.lose();
        setTimeout(showLose, 520);
      } else if (f.k === "win") {
        audio.win();
        setBest(W.wave);
        clearSave();
        setTimeout(showWin, 620);
      }
    }
  }

  function updateFx(dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      fx[i].t += dt;
      if (fx[i].t >= fx[i].ttl) fx.splice(i, 1);
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 26);
    if (leakFlash > 0) leakFlash = Math.max(0, leakFlash - dt * 1.6);
    sfxClock += dt;
    if (sfxClock > 0.09) { sfxClock = 0; sfxBudget = 3; }
  }

  function drawFx(c, T) {
    for (var i = 0; i < fx.length; i++) {
      var f = fx[i], k = f.t / f.ttl, al = 1 - k;
      if (f.k === "tracer") {
        c.strokeStyle = typeCol[f.type] || "#fff";
        c.globalAlpha = al * 0.9;
        c.lineWidth = Math.max(1.2, T * (f.type === "pyramid" ? 0.09 : f.type === "eye" ? 0.06 : 0.035));
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(f.x * T, f.y * T);
        var mx = (f.x + (f.tx - f.x) * Math.min(1, k * 2.4)) * T;
        var my = (f.y + (f.ty - f.y) * Math.min(1, k * 2.4)) * T;
        c.lineTo(mx, my);
        c.stroke();
        c.globalAlpha = 1;
      } else if (f.k === "ring") {
        var rr = (f.r0 + (f.r1 - f.r0) * k) * T;
        c.globalAlpha = al * 0.85;
        c.strokeStyle = f.col;
        c.lineWidth = Math.max(1.2, T * 0.05);
        c.beginPath();
        c.arc(f.x * T, f.y * T, Math.max(0.5, rr), 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = 1;
      } else if (f.k === "txt") {
        c.globalAlpha = al;
        c.fillStyle = f.col;
        c.font = "600 " + Math.round(T * 0.36) + "px " + "'Alexandria', system-ui, sans-serif";
        c.direction = "ltr";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(f.txt, f.x * T, (f.y - k * 0.7) * T);
        c.globalAlpha = 1;
      }
    }
  }

  /* ---------------- range circle ---------------- */
  function rangeCircle(c, cx, cy, r, ok) {
    c.save();
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = ok ? "rgba(217, 165, 91,.09)" : "rgba(255,107,107,.10)";
    c.fill();
    c.setLineDash([Math.max(3, r * 0.09), Math.max(3, r * 0.07)]);
    c.lineWidth = Math.max(1.5, r * 0.02);
    c.strokeStyle = ok ? "rgba(217, 165, 91,.75)" : "rgba(255,107,107,.8)";
    c.stroke();
    c.restore();
  }

  /* ---------------- draw ---------------- */
  function draw() {
    if (!W) return;
    var T = view.T;
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.save();
    if (shake > 0.2) ctx.translate(rnd(-shake, shake) * 0.35, rnd(-shake, shake) * 0.35);

    ctx.drawImage(staticLayer, 0, 0, view.w, view.h);

    /* placement affordance */
    if (ui.tool) {
      var def = DEF.TOWER[ui.tool];
      for (var cc = 0; cc < DEF.COLS; cc++) {
        for (var rr = 0; rr < DEF.ROWS; rr++) {
          if (!DEF.canBuild(W, cc, rr)) continue;
          var ok = W.gold >= def.cost;
          ctx.strokeStyle = ok ? "rgba(217, 165, 91,.22)" : "rgba(154,150,141,.13)";
          ctx.lineWidth = 1;
          ctx.strokeRect(cc * T + 2, rr * T + 2, T - 4, T - 4);
        }
      }
    }

    /* towers */
    for (var i = 0; i < W.towers.length; i++) {
      var t = W.towers[i];
      drawTower(ctx, t.type, (t.c + 0.5) * T, (t.r + 0.5) * T, T, t.level, { recoil: t.recoil });
      if (ui.sel === t) {
        ctx.strokeStyle = "rgba(238, 214, 181,.75)";
        ctx.lineWidth = Math.max(1.5, T * 0.03);
        ctx.strokeRect(t.c * T + 2.5, t.r * T + 2.5, T - 5, T - 5);
      }
    }

    /* enemies */
    for (var j = 0; j < W.enemies.length; j++) drawEnemy(ctx, W.enemies[j], T);

    /* the temple swallows whoever gets through */
    var fade = ctx.createLinearGradient(7.35 * T, 0, view.w, 0);
    fade.addColorStop(0, "rgba(16,13,8,0)");
    fade.addColorStop(1, "rgba(16,13,8,.92)");
    ctx.fillStyle = fade;
    ctx.fillRect(7.35 * T, 8.4 * T, view.w - 7.35 * T, 2.2 * T);

    drawFx(ctx, T);

    /* ranges last so they read over the board */
    if (ui.sel) {
      var st = DEF.towerStats(ui.sel.type, ui.sel.level);
      rangeCircle(ctx, (ui.sel.c + 0.5) * T, (ui.sel.r + 0.5) * T, st.range * T, true);
    }
    if (ui.tool && ui.hover) {
      var d2 = DEF.TOWER[ui.tool];
      var okCell = DEF.canBuild(W, ui.hover.c, ui.hover.r) && W.gold >= d2.cost;
      rangeCircle(ctx, (ui.hover.c + 0.5) * T, (ui.hover.r + 0.5) * T, DEF.towerStats(ui.tool, 1).range * T, okCell);
      drawTower(ctx, ui.tool, (ui.hover.c + 0.5) * T, (ui.hover.r + 0.5) * T, T, 1, { alpha: okCell ? 0.85 : 0.4 });
      if (!okCell) {
        ctx.strokeStyle = "rgba(255,107,107,.75)";
        ctx.lineWidth = Math.max(2, T * 0.05);
        ctx.beginPath();
        ctx.moveTo(ui.hover.c * T + T * 0.3, ui.hover.r * T + T * 0.3);
        ctx.lineTo(ui.hover.c * T + T * 0.7, ui.hover.r * T + T * 0.7);
        ctx.moveTo(ui.hover.c * T + T * 0.7, ui.hover.r * T + T * 0.3);
        ctx.lineTo(ui.hover.c * T + T * 0.3, ui.hover.r * T + T * 0.7);
        ctx.stroke();
      }
    }

    if (leakFlash > 0) {
      ctx.fillStyle = "rgba(255,60,60," + (leakFlash * 0.16).toFixed(3) + ")";
      ctx.fillRect(0, 0, view.w, view.h);
    }
    ctx.restore();
  }

  /* ---------------- hud ---------------- */
  var hudCache = {};
  function setText(el, v) {
    if (!el) return;
    if (el.__v === v) return;
    el.__v = v;
    el.textContent = v;
  }

  function syncHud() {
    if (!W) return;
    setText($("hudGold"), num(fmt(W.gold)));
    setText($("hudLives"), num(fmt(W.lives)));
    var wv = $("hudWave");
    var wvTxt = num(W.wave);
    var wvTotal = num(DEF.totalWaves());
    var wvKey = wvTxt + "/" + wvTotal;
    if (wv.__n !== wvKey) {
      wv.__n = wvKey;
      wv.innerHTML = wvTxt + "<i>/" + wvTotal + "</i>";
    }
    $("livesCell").classList.toggle("is-low", W.lives <= 5);

    /* shop affordability */
    var cards = document.querySelectorAll(".shop-card");
    for (var i = 0; i < cards.length; i++) {
      var type = cards[i].getAttribute("data-type");
      cards[i].classList.toggle("is-poor", W.gold < DEF.TOWER[type].cost);
      cards[i].classList.toggle("is-on", ui.tool === type);
    }

    /* next wave strip */
    var idx = W.running ? W.wave : W.wave;
    var info = DEF.waveInfo(idx);
    var key = (info ? info.index + ":" + info.total + ":" + JSON.stringify(info.counts) : "end") + "|" + (W.running ? "r" : "i");
    if (hudCache.nw !== key) {
      hudCache.nw = key;
      var list = $("nwList");
      list.innerHTML = "";
      $("nwLabel").textContent = W.running ? (TXT.wave + " " + num(W.wave + 1)) : TXT.next;
      if (!info) {
        list.innerHTML = '<span class="nw-empty">' + TXT.nextEmpty + "</span>";
      } else {
        Object.keys(info.counts).forEach(function (k) {
          var el = document.createElement("span");
          el.className = "nw-item";
          el.innerHTML = enemyIcon(k) + "<b>" + num(info.counts[k]) + "</b>";
          list.appendChild(el);
        });
        var el2 = document.createElement("span");
        el2.className = "nw-item";
        el2.style.color = "var(--muted)";
        el2.textContent = TXT.bonus + " " + num(info.bonus);
        list.appendChild(el2);
      }
    }

    /* action row */
    var wb = $("waveBtn");
    if (W.over) {
      wb.textContent = W.won ? wonText() : TXT.over;
      wb.classList.add("is-busy");
    } else if (W.running) {
      var left = W.queue.length + W.enemies.length;
      wb.textContent = TXT.running + " " + num(W.wave + 1) + " · فاضل " + num(left);
      wb.classList.add("is-busy");
    } else {
      wb.textContent = TXT.start + " " + num(W.wave + 1);
      wb.classList.remove("is-busy");
    }

    /* tower panel */
    if (ui.sel && W.towers.indexOf(ui.sel) >= 0) {
      var t = ui.sel, st = DEF.towerStats(t.type, t.level), nx = DEF.upgradeCost(t);
      $("towerPanel").hidden = false;
      setText($("tpName"), DEF.TOWER[t.type].name);
      var pips = "";
      for (var p = 0; p < 4; p++) pips += '<i class="' + (p < t.level ? "on" : "") + '"></i>';
      if ($("tpLvl").__lvl !== t.level + t.type) { $("tpLvl").__lvl = t.level + t.type; $("tpLvl").innerHTML = pips; }
      setText($("tpStat"), TXT.dmg + " " + num(Math.round(st.dmg)) + " · " + TXT.dps + " " + num(Math.round(DEF.dps(t.type, t.level))) + " · " + TXT.range + " " + numf(st.range, 1));
      var upBtn = $("tpUp");
      if (nx == null) {
        upBtn.classList.add("is-max");
        upBtn.innerHTML = TXT.max;
      } else {
        upBtn.classList.remove("is-max");
        upBtn.classList.toggle("is-poor", W.gold < nx);
        upBtn.innerHTML = TXT.up + " <b>" + num(nx) + "</b>";
      }
      var sv = DEF.sellValue(t);
      if (hudCache.sell !== sv) {
        hudCache.sell = sv;
        $("tpSell").innerHTML = TXT.sell + " <b>" + num(sv) + "</b>";
      }
    } else {
      $("towerPanel").hidden = true;
      ui.sel = null;
    }
    $("boardHint").textContent = ui.tool ? TXT.hintPlace : TXT.hintPlay;
  }

  /* ---------------- icons ---------------- */
  function enemyIcon(k) {
    var col = ECO[k] || "#fff";
    if (k === "scorpion") return '<svg viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linecap="round"><path d="M6 12h7"/><path d="M9 12 8 8m1 4-1 4"/><path d="M13 12h5"/><path d="M13 9c4 0 6-3 5-5"/><path d="M16 3.5 18.6 4l-.6 2.6"/></svg>';
    if (k === "jackal") return '<svg viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linejoin="round"><path d="M4 15h8l5-3"/><path d="M12 12 10 6l4 3"/><path d="M12 12l-4-3-1 6"/><path d="M17 12h3"/></svg>';
    if (k === "mummy") return '<svg viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.7"><rect x="8" y="6" width="8" height="14" rx="3"/><circle cx="12" cy="5" r="3"/><path d="M8.5 10h7M8.5 13h7M8.5 16h7"/></svg>';
    if (k === "golem") return '<svg viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.7" stroke-linejoin="round"><path d="m12 3 7 4v7l-7 4-7-4V7z"/><path d="M12 3v15M5 7l14 7M19 7 5 14"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13c2 3 5 4 7 3"/><path d="M11 16c3 1 6-1 7-4"/><path d="M18 12l3-2-3-2z" fill="' + col + '"/><path d="M21 10v4"/></svg>';
  }

  /* ---------------- toast / combo ---------------- */
  function toast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 1900);
  }
  function showCombo(msg) {
    var el = $("combo");
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(el.__t);
    el.__t = setTimeout(function () { el.classList.remove("is-on"); }, 1500);
  }

  /* ---------------- overlay ---------------- */
  function overlayOpen() { return $("overlay").classList.contains("is-on"); }
  function closeOverlay() {
    $("overlay").classList.remove("is-on");
    $("overlay").setAttribute("aria-hidden", "true");
    ui.paused = false;
  }
  function openOverlay(build) {
    var ov = $("overlay");
    $("ovIcon").innerHTML = "";
    $("ovTitle").textContent = "";
    $("ovSub").textContent = "";
    $("ovStats").innerHTML = "";
    $("ovLeaks").innerHTML = "";
    $("ovTip").innerHTML = "";
    $("ovTip").style.padding = "";
    $("ovActions").innerHTML = "";
    build();
    ov.classList.add("is-on");
    ov.setAttribute("aria-hidden", "false");
    ui.paused = true;
  }
  function statBox(v, label) {
    return '<div class="ov-stat"><b>' + v + "</b><span>" + label + "</span></div>";
  }

  function showHelp() {
    openOverlay(function () {
      $("ovIcon").innerHTML = BRAND.logo || "";
      $("ovTitle").textContent = TXT.helpTitle;
      $("ovSub").textContent = TXT.tagline;
      var rows = [
        ['<svg viewBox="0 0 32 32" fill="none" stroke="#FFF3DE" stroke-width="1.6"><path d="M6 26V8h9"/><path d="m22 12 4 4-4 4"/></svg>', "الفكرة: حط أبراج جنب الطريق. أي عدو يوصل، تخسر روح."],
        ['<svg viewBox="0 0 32 32" fill="none"><path d="M16 6l11 21H5z" fill="#8FD6C4" opacity=".9"/><path d="M16 6l4 7h-8z" fill="#8FD6C4"/></svg>', "الأبراج: المسلة رخيصة سريعة للزحمة الخفيفة، الهرم ضربة تقيلة بتكسر الدرع، عين حورس ضرر مساحة على المجاميع."],
        ['<svg viewBox="0 0 32 32" fill="none"><path d="M14 29h4l-1-19h-2z" fill="#D9A55B"/><path d="M16 5l3.2 5h-6.4z" fill="#D9A55B"/></svg>', "الدرع: المومياء والجعران بيقللوا الضربة السريعة، والهرم مش بيفرق معاهم."],
        ['<svg viewBox="0 0 32 32" fill="none" stroke="#FFF3DE" stroke-width="1.6"><path d="M8 24V10h8"/><path d="m22 12 4 4-4 4"/></svg>', "الترتيب: الأبراج بتضرب اللي في المقدمة، فأبوفيس بياخد ضرب متأخر."],
        ['<svg viewBox="0 0 32 32" fill="none"><path d="M4 16c4-6 8.5-9 12-9s8 3 12 9c-4 6-8.5 9-12 9S8 22 4 16z" stroke="#C9A6FF" stroke-width="2"/><circle cx="16" cy="16" r="4" fill="#C9A6FF"/></svg>', "التطوير: دوس على البرج، كل مستوى بيزوّد الضرر والمدى."],
        ['<svg viewBox="0 0 32 32" fill="none" stroke="#FFF3DE" stroke-width="1.6"><rect x="6" y="6" width="20" height="20" rx="4"/><path d="M12 16h8"/></svg>', "البيع والحفظ: البيع بيرجّع ٦٠٪، وتقدمك بيتحفظ لوحده بعد كل موجة."]
      ];
      var html = "";
      rows.forEach(function (r) {
        html += '<div class="help-row"><span class="help-ic">' + r[0] + '</span><span class="help-txt">' + r[1] + "</span></div>";
      });
      $("ovTip").innerHTML = html;
      $("ovTip").style.padding = "4px 12px";
      $("ovActions").innerHTML = '<button class="btn-solid" id="ovOk" type="button">' + TXT.close + "</button>";
      $("ovOk").addEventListener("click", closeOverlay);
    });
  }

  function leakRows() {
    var html = "";
    Object.keys(W.stats.leaks).forEach(function (k) {
      if (!W.stats.leaks[k]) return;
      html += '<div class="ov-leak">' + enemyIcon(k) + "<span>" + DEF.ENEMY[k].name + "</span><b>" + num(W.stats.leaks[k]) + "</b></div>";
    });
    return html;
  }

  function whyLost() {
    var leaks = W.stats.leaks;
    var top = null, topN = 0;
    Object.keys(leaks).forEach(function (k) { if (leaks[k] > topN) { topN = leaks[k]; top = k; } });
    if (top === "golem" || top === "mummy") return TXT.tipArmor;
    if (top === "serpent") return TXT.tipBoss;
    if (top === "scorpion" || top === "jackal") return TXT.tipSwarm;
    return TXT.tipMix;
  }

  function showLose() {
    clearSave();
    openOverlay(function () {
      $("ovIcon").innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="#FF6B6B" stroke-width="2.4" stroke-linecap="round"><path d="M24 6 42 40H6z"/><path d="M24 20v9"/><path d="M24 34h.01"/></svg>';
      $("ovTitle").textContent = TXT.over;
      $("ovSub").textContent = TXT.overSub + " " + num(W.wave + 1);
      $("ovStats").innerHTML = statBox(num(W.wave), TXT.reached) + statBox(num(W.stats.kills), TXT.kills) + statBox(num(Math.round(W.gold)), TXT.unspent);
      $("ovLeaks").innerHTML = leakRows();
      var tip = whyLost();
      if (W.gold > 120) tip += "<br><br>" + TXT.tipGold;
      $("ovTip").innerHTML = tip;
      $("ovActions").innerHTML =
        '<button class="btn-solid" id="ovAgain" type="button">' + TXT.again + "</button>" +
        '<button class="btn-ghost" id="ovClose" type="button">' + TXT.close + "</button>";
      $("ovAgain").addEventListener("click", function () { closeOverlay(); newRun(); });
      $("ovClose").addEventListener("click", closeOverlay);
    });
  }

  function wonText() { return "خلصت الـ" + num(DEF.totalWaves()) + " موجة"; }

  function showWin() {
    openOverlay(function () {
      $("ovIcon").innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="#EED6B5" stroke-width="2.2" stroke-linejoin="round"><path d="M24 5 30 17l13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="rgba(238, 214, 181,.14)"/></svg>';
      $("ovTitle").textContent = wonText();
      $("ovSub").textContent = TXT.wonSub;
      $("ovStats").innerHTML = statBox(num(W.lives), TXT.lives) + statBox(num(W.stats.kills), TXT.kills) + statBox(num(bestWave()), "أحسن موجة");
      $("ovLeaks").innerHTML = leakRows();
      $("ovTip").innerHTML = TXT.tipMix;
      $("ovActions").innerHTML =
        '<button class="btn-solid" id="ovAgain" type="button">' + TXT.again + "</button>" +
        '<button class="btn-ghost" id="ovClose" type="button">' + TXT.close + "</button>";
      $("ovAgain").addEventListener("click", function () { closeOverlay(); newRun(); });
      $("ovClose").addEventListener("click", closeOverlay);
    });
  }

  function confirmRestart() {
    openOverlay(function () {
      $("ovIcon").innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="#D9A55B" stroke-width="2.4" stroke-linecap="round"><path d="M8 24a16 16 0 1 0 5-11.5"/><path d="M8 8v9h9"/></svg>';
      $("ovTitle").textContent = "من الأول؟";
      $("ovSub").textContent = "هتبدأ من الموجة ١ وتخسر تقدمك الحالي.";
      $("ovActions").innerHTML =
        '<button class="btn-solid" id="ovYes" type="button">أيوه، من الأول</button>' +
        '<button class="btn-ghost" id="ovNo" type="button">' + TXT.close + "</button>";
      $("ovYes").addEventListener("click", function () { closeOverlay(); newRun(); });
      $("ovNo").addEventListener("click", closeOverlay);
    });
  }

  /* ---------------- actions ---------------- */
  function newRun() {
    W = DEF.makeWorld();
    ui.sel = null;
    ui.tool = null;
    ui.hover = null;
    fx.length = 0;
    clearSave();
    syncHud();
    toast("موجة جديدة — حط أبراجك الأول");
  }

  function renderMaps() {
    var box = $("maps");
    if (!box) return;
    box.innerHTML = "";
    for (var i = 0; i < DEF.mapCount(); i++) {
      var d = DEF.MAPS[i];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "map-tab" + (i === MAP ? " is-on" : "") + (mapUnlocked(i) ? "" : " is-locked");
      b.textContent = (mapUnlocked(i) ? "" : "🔒 ") + d.name;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === MAP ? "true" : "false");
      (function (idx) { b.addEventListener("click", function () { switchMap(idx); }); })(i);
      box.appendChild(b);
    }
  }

  function setBrandSub() {
    var el = document.querySelector(".brand-sub");
    if (el) el.textContent = DEF.MAPS[MAP].sub;
  }

  var NEW_ICON = {
    nile: '<svg viewBox="0 0 32 32" fill="none"><path d="M16 4c4 5.5 7 9.2 7 13a7 7 0 0 1-14 0c0-3.8 3-7.5 7-13z" fill="currentColor" opacity=".85"/><path d="M11 18c2 1.6 4 1.6 6 0s4-1.6 5 .2" stroke="#1B1206" stroke-width="1.6" stroke-linecap="round" opacity=".5"/></svg>',
    storm: '<svg viewBox="0 0 32 32" fill="none"><path d="M18 3 9 18h6l-2 11 10-15h-6l3-11z" fill="currentColor"/></svg>',
    sun: '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="6" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8"/></g></svg>'
  };

  function renderShopNew() {
    var d = DEF.MAPS[MAP], t = DEF.TOWER[d.tower];
    if (!t || !$("shopNew")) return;
    if ($("shopNewIc") && NEW_ICON[d.tower]) $("shopNewIc").innerHTML = NEW_ICON[d.tower];
    $("shopNew").setAttribute("data-type", d.tower);
    $("shopNewName").textContent = t.name;
    $("shopNewRole").textContent = t.role;
    $("shopNewCost").textContent = num(t.cost);
    $("shopNewCost").setAttribute("data-cost", d.tower);
  }

  function switchMap(i) {
    if (!mapUnlocked(i)) { toast("خلّص " + DEF.MAPS[i - 1].name + " الأول"); return; }
    if (i === MAP) return;
    MAP = i;
    try { localStorage.setItem(SAVE_KEY + ":map", String(MAP)); } catch (e) {}
    DEF.setMap(MAP);
    ui.sel = null;
    ui.tool = null;
    ui.hover = null;
    fx.length = 0;
    var sv = loadSave();
    if (sv && sv.wave > 0 && sv.wave < DEF.totalWaves()) W = DEF.restore(sv);
    else W = DEF.makeWorld();
    renderMaps();
    renderShopNew();
    setBrandSub();
    buildStatic();
    resize();
    syncHud();
    toast(DEF.MAPS[MAP].name + " — " + DEF.MAPS[MAP].sub);
  }

  function arm(type) {
    if (ui.tool === type) { ui.tool = null; ui.sel = null; syncHud(); return; }
    if (W.gold < DEF.TOWER[type].cost) { toast(TXT.noGold); return; }
    ui.tool = type;
    ui.sel = null;
    syncHud();
  }

  function tryBuild(c, r) {
    if (!ui.tool) return;
    var existing = DEF.towerAt(W, c, r);
    if (existing) { ui.tool = null; ui.sel = existing; syncHud(); return; }
    if (DEF.isPathCell(c, r)) { toast("ده طريق — الأعداء بيمشوا من هنا"); return; }
    if (W.gold < DEF.TOWER[ui.tool].cost) { toast(TXT.noGold); return; }
    var t = DEF.build(W, ui.tool, c, r);
    if (t) {
      ui.hover = null;
      ui.press = null;
      drainFx();
      save();
      if (W.gold < DEF.TOWER[ui.tool].cost) ui.tool = null;
      syncHud();
    }
  }

  function startWave() {
    if (!W || W.over || W.running) return;
    if (DEF.startWave(W)) { drainFx(); syncHud(); }
  }

  /* ---------------- input ---------------- */
  function evtCell(e) {
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    var c = Math.floor(x / view.T), r = Math.floor(y / view.T);
    return { c: c, r: r, inside: c >= 0 && c < DEF.COLS && r >= 0 && r < DEF.ROWS };
  }

  function wireCanvas() {
    canvas.addEventListener("pointerdown", function (e) {
      if (!W) return;
      e.preventDefault();
      var p = evtCell(e);
      if (!p.inside) return;
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
      if (ui.tool) {
        ui.hover = { c: p.c, r: p.r };
        ui.press = { c: p.c, r: p.r };
        return;
      }
      var t = DEF.towerAt(W, p.c, p.r);
      ui.sel = t || null;
      syncHud();
    }, { passive: false });

    canvas.addEventListener("pointermove", function (e) {
      if (!W) return;
      if (!ui.tool) return;
      var p = evtCell(e);
      if (!p.inside) return;
      if (!ui.hover || ui.hover.c !== p.c || ui.hover.r !== p.r) ui.hover = { c: p.c, r: p.r };
    });

    canvas.addEventListener("pointerup", function (e) {
      if (!W || !ui.tool || !ui.press) return;
      var p = evtCell(e);
      var press = ui.press;
      ui.press = null;
      if (p.inside && p.c === press.c && p.r === press.r) tryBuild(p.c, p.r);
    });

    canvas.addEventListener("pointercancel", function () { ui.press = null; });
    canvas.addEventListener("pointerleave", function () { if (!ui.press) ui.hover = null; });
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  function wireUi() {
    var cards = document.querySelectorAll(".shop-card");
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener("click", function () { arm(this.getAttribute("data-type")); });
    }
    $("waveBtn").addEventListener("click", startWave);
    $("speedBtn").addEventListener("click", function () {
      ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 3 : 1;
      $("speedBtn").textContent = "×" + num(ui.speed);
    });
    $("restartBtn").addEventListener("click", confirmRestart);
    $("helpBtn").addEventListener("click", showHelp);
    $("soundBtn").addEventListener("click", function () { audio.toggle(); });
    $("tpClose").addEventListener("click", function () { ui.sel = null; syncHud(); });
    $("tpUp").addEventListener("click", function () {
      if (!ui.sel) return;
      var nx = DEF.upgradeCost(ui.sel);
      if (nx == null) { toast("البرج ده في أقصى مستوى"); return; }
      if (W.gold < nx) { toast(TXT.noGold); return; }
      if (DEF.upgrade(W, ui.sel)) { drainFx(); save(); syncHud(); }
    });
    $("tpSell").addEventListener("click", function () {
      if (!ui.sel) return;
      var v = DEF.sellValue(ui.sel);
      DEF.sell(W, ui.sel);
      drainFx();
      save();
      ui.sel = null;
      toast(TXT.sold + " · +" + num(v) + " " + TXT.gold);
      syncHud();
    });

    document.addEventListener("keydown", function (e) {
      if (overlayOpen()) {
        if (e.key === "Escape") closeOverlay();
        return;
      }
      if (e.key === "1") arm("obelisk");
      else if (e.key === "2") arm("pyramid");
      else if (e.key === "3") arm("eye");
      else if (e.key === "Escape") { ui.tool = null; ui.sel = null; syncHud(); }
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); startWave(); }
    });

    document.addEventListener("visibilitychange", function () {
      lastTs = 0;
      if (document.hidden) save();
    });
  }

  /* ---------------- loop ---------------- */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt > 0.25) dt = 0.25;

    if (W && !W.over && !overlayOpen()) {
      acc += dt * ui.speed;
      var guard = 0;
      while (acc >= STEP && guard++ < 20) {
        DEF.step(W, STEP);
        drainFx();
        acc -= STEP;
      }
      if (acc > STEP * 4) acc = 0;
    } else {
      acc = 0;
    }
    updateFx(dt);
    draw();
    syncHud();
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var b = window.DEFENSE || {};
    try {
      MAP = Math.max(0, Math.min(DEF.mapCount() - 1, parseInt(localStorage.getItem(SAVE_KEY + ":map") || "0", 10) || 0));
    } catch (e) { MAP = 0; }
    if (!mapUnlocked(MAP)) MAP = 0;
    DEF.setMap(MAP);
    var costEls = document.querySelectorAll(".shop-cost");
    for (var ci = 0; ci < costEls.length; ci++) {
      var ck = costEls[ci].getAttribute("data-cost");
      if (ck && DEF.TOWER[ck]) costEls[ci].textContent = num(DEF.TOWER[ck].cost);
    }
    $("speedBtn").textContent = "×" + num(ui.speed);
    renderMaps();
    renderShopNew();
    setBrandSub();
    if (b.logo) $("brandLogo").innerHTML = b.logo;
    if (b.name) $("brandName").textContent = b.name.ar;
    document.body.classList.toggle("is-muted", audio.isMuted());
    $("soundBtn").setAttribute("aria-pressed", audio.isMuted() ? "false" : "true");

    var saved = loadSave();
    if (saved && saved.wave > 0 && saved.wave < DEF.totalWaves()) {
      W = DEF.restore(saved);
      setTimeout(function () { toast(TXT.resumed + " " + num(W.wave + 1)); }, 700);
    } else {
      W = DEF.makeWorld();
    }

    resize();
    if (window.ResizeObserver) {
      new ResizeObserver(function () { resize(); }).observe($("boardWrap"));
    }
    window.addEventListener("resize", function () { resize(); });
    window.addEventListener("orientationchange", function () { setTimeout(resize, 260); });

    wireCanvas();
    wireUi();
    syncHud();
    requestAnimationFrame(frame);

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* exposed for the dev harness and the browser console */
  window.DEF_GAME = {
    world: function () { return W; },
    state: ui,
    startWave: startWave,
    build: function (t, c, r) { ui.tool = t; tryBuild(c, r); },
    upgrade: function (c, r) { var t = DEF.towerAt(W, c, r); if (t) { ui.sel = t; $("tpUp").click(); } },
    speed: function (n) { ui.speed = n; },
    newRun: newRun
  };
})();
