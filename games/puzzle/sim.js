/* ألغاز فيزيائية — محرك الفيزياء.
   نقي: مفيش DOM، مفيش مؤقتات، مفيش Math.random. نفس الكود بالظبط بيشتغل في
   المتصفح وفي Node، فكل حل مرجعي لمستوى بيتجرب على الكود اللي اللاعب بيلعبه. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PUZZLE_SIM = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var W = 720, H = 1080;      // مساحة اللعب المنطقية
  var DT = 1 / 120;           // خطوة ثابتة
  var G = 1700;               // الجاذبية
  var R = 32;                 // نصف قطر البلحة
  var MAXV = 2400;
  var BLADE_W = 9;            // نص تخانة الريشة

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function closest(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var t = l2 > 1e-9 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
    t = clamp(t, 0, 1);
    return { x: x1 + dx * t, y: y1 + dy * t };
  }

  /* تقاطع قطعتين مستقيمتين (للقطع بالسحب) */
  function segsCross(ax, ay, bx, by, cx, cy, dx, dy) {
    function o(px, py, qx, qy, rx, ry) {
      var v = (qy - py) * (rx - qx) - (qx - px) * (ry - qy);
      return v > 1e-9 ? 1 : v < -1e-9 ? -1 : 0;
    }
    var o1 = o(ax, ay, bx, by, cx, cy), o2 = o(ax, ay, bx, by, dx, dy);
    var o3 = o(cx, cy, dx, dy, ax, ay), o4 = o(cx, cy, dx, dy, bx, by);
    return o1 !== o2 && o3 !== o4;
  }

  /* السلة ممكن تتحرك: {dx, dy, period, phase} - عشان اللحظة اللي تقطع فيها تفرق */
  function basketPos(lv, t) {
    var g = lv.basket;
    if (!g) return null;
    var m = g.move;
    if (!m) return { x: g.x, y: g.y };
    var per = m.period || 2.6;
    var ph = m.phase || 0;
    var k = Math.sin(2 * Math.PI * (t / per + ph));
    return { x: g.x + (m.dx || 0) * k, y: g.y + (m.dy || 0) * k };
  }

  function World(level) {
    this.level = level;
    this.reset();
  }

  World.prototype.reset = function () {
    var lv = this.level;
    this.t = 0;
    this.acc = 0;
    this.moves = 0;
    this.status = "play";     // play | win | fail
    this.reason = "";
    this.body = { x: lv.date[0], y: lv.date[1], vx: 0, vy: 0, r: R };
    this.ropes = (lv.ropes || []).map(function (r) {
      return { a: [r.a[0], r.a[1]], len: r.len, cut: false };
    });
    this.bubbles = (lv.bubbles || []).map(function (b) {
      return { ang: b.ang || 0, alive: true, r: 27 };
    });
    this.magnets = (lv.magnets || []).map(function (m) { return { on: !!m.on }; });
    this.movers = (lv.movers || []).map(function (m) {
      return { a: [m.a[0], m.a[1]], b: [m.b[0], m.b[1]], dx: m.dx || 0, dy: m.dy || 0, period: m.period || 2.4, phase: m.phase || 0 };
    });
    this.portalCool = 0;
    this.fx = [];             // أحداث للصوت والجزيئات: {k:'cut'|'pop'|'magnet'|'bounce'|'portal'|'win'|'fail'}
    this.dropped = 0;
  };

  World.prototype.emit = function (k, x, y) { this.fx.push({ k: k, x: x, y: y }); };

  World.prototype.liveBubbles = function () {
    var n = 0;
    for (var i = 0; i < this.bubbles.length; i++) if (this.bubbles[i].alive) n++;
    return n;
  };

  /* ---------- الحركات ---------- */
  World.prototype.cutRope = function (i) {
    if (this.status !== "play") return false;
    var r = this.ropes[i];
    if (!r || r.cut) return false;
    r.cut = true;
    this.moves++;
    this.emit("cut", this.body.x, this.body.y);
    return true;
  };

  World.prototype.popBubble = function (i) {
    if (this.status !== "play") return false;
    var b = this.bubbles[i];
    if (!b || !b.alive) return false;
    b.alive = false;
    this.moves++;
    this.emit("pop", this.body.x, this.body.y);
    return true;
  };

  World.prototype.toggleMagnet = function (i) {
    if (this.status !== "play") return false;
    var m = this.magnets[i];
    if (!m) return false;
    m.on = !m.on;
    this.moves++;
    this.emit("magnet", this.level.magnets[i].x, this.level.magnets[i].y);
    return true;
  };

  /* سحب بإصبع: يقطع أي حبل بيعدي عليه */
  World.prototype.swipe = function (x1, y1, x2, y2) {
    var n = 0;
    for (var i = 0; i < this.ropes.length; i++) {
      var r = this.ropes[i];
      if (r.cut) continue;
      if (segsCross(x1, y1, x2, y2, r.a[0], r.a[1], this.body.x, this.body.y)) {
        if (this.cutRope(i)) n++;
      }
    }
    return n;
  };

  /* دوسة على حبل (نفس القطع، مساحة أكبر للمس) */
  World.prototype.tapRope = function (x, y) {
    var best = -1, bd = 34;
    for (var i = 0; i < this.ropes.length; i++) {
      var r = this.ropes[i];
      if (r.cut) continue;
      var q = closest(x, y, r.a[0], r.a[1], this.body.x, this.body.y);
      var d = Math.hypot(x - q.x, y - q.y);
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0 && this.cutRope(best)) return best;
    return -1;
  };

  /* ---------- الخطوة ---------- */
  World.prototype.step = function (dtReal) {
    if (this.status !== "play") return;
    this.acc += dtReal;
    var guard = 0;
    while (this.acc >= DT && guard++ < 900) {
      this.substep();
      this.acc -= DT;
      if (this.status !== "play") { this.acc = 0; break; }
    }
    if (this.acc > DT * 8) this.acc = 0;   // لو التبويب كان واقف
  };

  World.prototype.substep = function () {
    var lv = this.level, b = this.body;
    var i, j;

    /* 1) القوى */
    var ax = 0, ay = 0;
    var nb = this.liveBubbles();
    var lift = Math.min(nb, 2);
    /* فقاعة واحدة = طلوع هادي، اتنين = طلوع سريع. مقاومة الهوا بتزيد
       وهي طالعة عشان الطلوع يبقى مقروء على شاشة الموبايل. */
    var drag = 0.35;
    ay += G;
    /* منطقة جاذبية: [x, y, w, h, ax, ay] — تسارع زيادة جوه المستطيل.
       ay سالب بيشيل الجاذبية ويرفع، وax بيدفع جنب. */
    var zones = lv.grav || [];
    for (i = 0; i < zones.length; i++) {
      var z = zones[i];
      if (b.x > z[0] && b.x < z[0] + z[2] && b.y > z[1] && b.y < z[1] + z[3]) {
        ax += z[4] || 0;
        ay += z[5] || 0;
        break;
      }
    }
    if (lift > 0) {
      ay -= G * (1.25 + 0.75 * (lift - 1));
      drag = 1.2;
    }

    var winds = lv.winds || [];
    for (i = 0; i < winds.length; i++) {
      var w = winds[i];
      if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
        ax += w.dx * w.f;
        ay += w.dy * w.f;
      }
    }
    var mags = lv.magnets || [];
    for (i = 0; i < mags.length; i++) {
      if (!this.magnets[i].on) continue;
      var m = mags[i];
      var dx = m.x - b.x, dy = m.y - b.y;
      var d = Math.hypot(dx, dy) || 1;
      if (d < m.r) {
        var f = m.f * (1 - d / m.r);
        ax += (dx / d) * f;
        ay += (dy / d) * f;
        /* قريب من القلب المغناطيس بيمسكها: تخميد قوي عشان ما تعديش وتطير */
        if (d < m.r * 0.45) { b.vx *= 0.93; b.vy *= 0.93; }
      }
    }

    /* مقاومة هواء خفيفة عشان السرعات ما تفرطش */
    b.vx += ax * DT - b.vx * drag * DT;
    b.vy += ay * DT - b.vy * drag * DT;
    var sp = Math.hypot(b.vx, b.vy);
    if (sp > MAXV) { b.vx = b.vx / sp * MAXV; b.vy = b.vy / sp * MAXV; }
    b.x += b.vx * DT;
    b.y += b.vy * DT;

    /* 2) الحبال */
    for (i = 0; i < this.ropes.length; i++) {
      var r = this.ropes[i];
      if (r.cut) continue;
      var rx = b.x - r.a[0], ry = b.y - r.a[1];
      var rl = Math.hypot(rx, ry) || 1;
      if (rl > r.len) {
        var ux = rx / rl, uy = ry / rl;
        b.x = r.a[0] + ux * r.len;
        b.y = r.a[1] + uy * r.len;
        var vr = b.vx * ux + b.vy * uy;
        if (vr > 0) { b.vx -= ux * vr; b.vy -= uy * vr; }
      }
    }

    /* 3) الحيطة والأرضيات (مرتين عشان الزوايا) */
    var walls = (lv.walls || []).slice();

    for (var it = 0; it < 2; it++) {
      for (i = 0; i < walls.length; i++) {
        var s = walls[i];
        var q = closest(b.x, b.y, s[0], s[1], s[2], s[3]);
        var ex = b.x - q.x, ey = b.y - q.y;
        var ed = Math.hypot(ex, ey);
        if (ed < b.r) {
          var nx = ed > 0.0001 ? ex / ed : 0, ny = ed > 0.0001 ? ey / ed : -1;
          b.x = q.x + nx * b.r;
          b.y = q.y + ny * b.r;
          var vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= nx * vn * 1.15;
            b.vy -= ny * vn * 1.15;
            b.vx *= 0.985; b.vy *= 0.985;
            if (vn < -260) this.emit("bounce", b.x, b.y);
          }
        }
      }
    }

    /* 3أ) المنصات المتحركة: بتمنع، وبتحمل اللي واقف عليها */
    this.onMover = -1;
    for (i = 0; i < this.movers.length; i++) {
      var mv = this.movers[i];
      var ph = (this.t / mv.period) * Math.PI * 2 + mv.phase;
      var kk = Math.sin(ph), om = Math.cos(ph) * Math.PI * 2 / mv.period;
      var ox = mv.dx * kk, oy = mv.dy * kk;
      var mvx = mv.dx * om, mvy = mv.dy * om;
      var qm = closest(b.x, b.y, mv.a[0] + ox, mv.a[1] + oy, mv.b[0] + ox, mv.b[1] + oy);
      var emx = b.x - qm.x, emy = b.y - qm.y;
      var emd = Math.hypot(emx, emy);
      if (emd < b.r) {
        var nmx = emd > 0.0001 ? emx / emd : 0, nmy = emd > 0.0001 ? emy / emd : -1;
        b.x = qm.x + nmx * b.r;
        b.y = qm.y + nmy * b.r;
        var vnm = b.vx * nmx + b.vy * nmy;
        if (vnm < 0) { b.vx -= nmx * vnm; b.vy -= nmy * vnm; }
        if (nmy < -0.5) { b.x += mvx * DT; b.y += mvy * DT; this.onMover = i; }
      }
    }

    /* 3ب) منصات الردّ: بترجّع البلحة بقوة ثابتة على اتجاه عمودها */
    var pads = lv.pads || [];
    for (i = 0; i < pads.length; i++) {
      var pd = pads[i];
      var q4 = closest(b.x, b.y, pd[0], pd[1], pd[2], pd[3]);
      var e4x = b.x - q4.x, e4y = b.y - q4.y;
      var e4d = Math.hypot(e4x, e4y);
      if (e4d < b.r) {
        var n4x = e4d > 0.0001 ? e4x / e4d : 0, n4y = e4d > 0.0001 ? e4y / e4d : -1;
        b.x = q4.x + n4x * b.r;
        b.y = q4.y + n4y * b.r;
        var vn4 = b.vx * n4x + b.vy * n4y;
        if (vn4 < 0) {
          var pw = pd[4] || 900;
          var t4x = b.vx - n4x * vn4, t4y = b.vy - n4y * vn4;
          b.vx = t4x * 0.3 + n4x * pw;
          b.vy = t4y * 0.3 + n4y * pw;
          this.emit("bounce", b.x, b.y);
        }
      }
    }

    /* 4) المراوح الدوّارة */
    var sps = lv.spinners || [];
    for (i = 0; i < sps.length; i++) {
      var spn = sps[i];
      var ang = spn.phase + spn.w * this.t;
      for (j = 0; j < 2; j++) {
        var a2 = ang + j * Math.PI;
        var tx = spn.x + Math.cos(a2) * spn.r, ty = spn.y + Math.sin(a2) * spn.r;
        var q2 = closest(b.x, b.y, spn.x, spn.y, tx, ty);
        var ddx = b.x - q2.x, ddy = b.y - q2.y;
        var dd = Math.hypot(ddx, ddy);
        if (dd < b.r + BLADE_W) {
          var n2x = dd > 0.0001 ? ddx / dd : 1, n2y = dd > 0.0001 ? ddy / dd : 0;
          b.x = q2.x + n2x * (b.r + BLADE_W);
          b.y = q2.y + n2y * (b.r + BLADE_W);
          /* سرعة نقطة الريشة عند موضع التلامس */
          var vqx = -spn.w * (q2.y - spn.y), vqy = spn.w * (q2.x - spn.x);
          var rvx = b.vx - vqx, rvy = b.vy - vqy;
          var rvn = rvx * n2x + rvy * n2y;
          if (rvn < 0) {
            b.vx -= n2x * rvn * 1.5;
            b.vy -= n2y * rvn * 1.5;
            this.emit("bounce", b.x, b.y);
          }
          b.vx += vqx * 0.16; b.vy += vqy * 0.16;
        }
        /* الريشة بتقطع الحبال اللي بتعدي عليها */
        for (var k = 0; k < this.ropes.length; k++) {
          var rr = this.ropes[k];
          if (rr.cut) continue;
          if (segsCross(spn.x, spn.y, tx, ty, rr.a[0], rr.a[1], b.x, b.y)) {
            rr.cut = true;
            this.emit("cut", b.x, b.y);
          }
        }
      }
    }

    /* 5) البوابات */
    var ports = lv.portals || [];
    if (this.portalCool > 0) this.portalCool -= DT;
    for (i = 0; i < ports.length && this.portalCool <= 0; i++) {
      var p = ports[i];
      var dA = Math.hypot(b.x - p.a[0], b.y - p.a[1]);
      var dB = Math.hypot(b.x - p.b[0], b.y - p.b[1]);
      if (dA < p.r) {
        b.x = p.b[0]; b.y = p.b[1];
        this.portalCool = 0.5;
        this.emit("portal", p.b[0], p.b[1]);
      } else if (dB < p.r) {
        b.x = p.a[0]; b.y = p.a[1];
        this.portalCool = 0.5;
        this.emit("portal", p.a[0], p.a[1]);
      }
    }

    /* 6) الشوك */
    var spikes = lv.spikes || [];
    for (i = 0; i < spikes.length; i++) {
      var sp2 = spikes[i];
      var q3 = closest(b.x, b.y, sp2[0], sp2[1], sp2[2], sp2[3]);
      if (Math.hypot(b.x - q3.x, b.y - q3.y) < b.r - 3) {
        this.status = "fail";
        this.reason = "spikes";
        this.emit("fail", b.x, b.y);
        return;
      }
    }

    /* 7) السبت (الهدف) */
    var g = basketPos(lv, this.t);
    if (g && Math.abs(b.x - g.x) < lv.basket.w / 2 && b.y > g.y && b.y < g.y + 76) {
      this.status = "win";
      this.emit("win", g.x, g.y);
      return;
    }

    /* 8) خرج من الشاشة */
    if (b.y > H + 260 || b.y < -260 || b.x < -260 || b.x > W + 260) {
      this.status = "fail";
      this.reason = "out";
      this.emit("fail", b.x, b.y);
      return;
    }

    this.t += DT;
  };

  /* ---------- أدوات للحل المرجعي ---------- */
  World.prototype.clone = function () {
    var w = new World(this.level);
    w.t = this.t; w.acc = this.acc; w.moves = this.moves;
    w.status = this.status; w.reason = this.reason;
    w.body = { x: this.body.x, y: this.body.y, vx: this.body.vx, vy: this.body.vy, r: R };
    w.ropes = this.ropes.map(function (r) { return { a: r.a, len: r.len, cut: r.cut }; });
    w.bubbles = this.bubbles.map(function (b) { return { ang: b.ang, alive: b.alive, r: b.r }; });
    w.magnets = this.magnets.map(function (m) { return { on: m.on }; });
    w.portalCool = this.portalCool;
    w.fx = [];
    return w;
  };

  /* يشغّل سيناريو حركات [{t, a:'cut'|'pop'|'mag', i}] ويرجع النتيجة */
  World.prototype.run = function (script, maxT) {
    var s = script.slice().sort(function (a, b) { return a.t - b.t; });
    var k = 0;
    maxT = maxT || 14;
    while (this.status === "play" && this.t < maxT) {
      while (k < s.length && s[k].t <= this.t) {
        var m = s[k++];
        if (m.a === "cut") this.cutRope(m.i);
        else if (m.a === "pop") this.popBubble(m.i);
        else if (m.a === "mag") this.toggleMagnet(m.i);
      }
      this.substep();
    }
    return { status: this.status, reason: this.reason, t: this.t, moves: this.moves, x: this.body.x, y: this.body.y };
  };

  /* ---------- تلميح من الحالة الحالية ----------
     التلميح القديم كان بياخد الحركة رقم (عدد الحركات) من الحل المرجعي. أول ما
     اللاعب يعمل حركة مش في الحل، الرقم بيبقى غلط: بيشاور على حركة اتعملت خلاص
     أو على حركة مش موجودة، واللاعب يقف قدام مرحلة مقفولة من غير ما يعرف.
     ده بحث حقيقي من الوضع اللي اللاعب واقف فيه: بيجرّب الحركات المتاحة على
     محرك الفيزياء نفسه ويرجّع أول حركة بتوصل لحل. لو مفيش حل من هنا، بيرجّع
     null والواجهة بتقول للاعب يبدأ من الأول. */

  function availableActions(w) {
    var out = [], i;
    for (i = 0; i < w.ropes.length; i++) if (!w.ropes[i].cut) out.push({ a: "cut", i: i });
    for (i = 0; i < w.bubbles.length; i++) if (w.bubbles[i].alive) out.push({ a: "pop", i: i });
    for (i = 0; i < w.magnets.length; i++) out.push({ a: "mag", i: i });
    return out;
  }

  function applyAction(w, act) {
    if (act.a === "cut") return w.cutRope(act.i);
    if (act.a === "pop") return w.popBubble(act.i);
    return w.toggleMagnet(act.i);
  }

  function nearScore(w) {
    var g = basketPos(w.level, w.t);
    if (!g) return -1e9;
    var dx = w.body.x - g.x, dy = w.body.y - g.y;
    /* المسافة للسبت، والارتفاع بيفرق أكتر من العرض: البلحة اللي فوق السبت
       أقرب لحل من اللي على نفس المستوى بعيد عنه. */
    return -Math.hypot(dx, dy * 1.15);
  }

  /* الخطة المرجعية: نفس الحل المسجّل للمرحلة، بس متزحزح على الوقت الحالي.
     ده أرخص وأدق طريق لما اللاعب ماشي صح أو قريب من الصح. */
  function refPlan(start) {
    var sol = (start.level && start.level.sol) || [];
    if (!sol.length) return null;
    var T = start.t, best = null;
    for (var k = 0; k < sol.length; k++) {
      /* لو اللاعب عمل k حركات، حالته المفروض تقابل الزمن اللي الحركة k-1
         اتعملت فيه. بنجرّب الزحزحة دي وكمان الخط الزمني الأصلي (لو اللاعب
         لسه ما عملش حاجة، الحل المرجعي نفسه لسه شغال من وقته المطلق). */
      var anchor = k === 0 ? 0 : sol[k - 1].t;
      var shifts = [Math.max(0, T - anchor), 0];
      for (var sh = 0; sh < shifts.length; sh++) {
        var shift = shifts[sh], script = [];
        for (var j = k; j < sol.length; j++) {
          var tt = sol[j].t + shift;
          if (tt < T) tt = T;
          script.push({ t: tt, a: sol[j].a, i: sol[j].i });
        }
        var w = start.clone();
        if (w.run(script, 16).status === "win") {
          var at = Math.max(0, script[0].t - T);
          if (!best || at < best.at) best = { act: { a: sol[k].a, i: sol[k].i }, at: at };
          break;
        }
      }
    }
    return best;
  }

  function planHint(start, opts) {
    opts = opts || {};
    var direct = refPlan(start);
    if (direct) return direct;
    var STEP = opts.step || 0.2;
    var HORIZON = opts.horizon || 9;
    var WIDTH = opts.width || 16;
    var BUDGET = opts.budget || 220;
    var t0 = Date.now();
    var beam = [{ w: start.clone(), first: null, at: 0, sc: nearScore(start) }];
    for (var t = 0; t < HORIZON; t += STEP) {
      var next = [];
      for (var n = 0; n < beam.length; n++) {
        var node = beam[n];
        node.w.step(STEP);
        if (node.w.status === "win") return { act: node.first, at: node.at };
        if (node.w.status !== "play") continue;
        next.push({ w: node.w, first: node.first, at: node.at, sc: nearScore(node.w) });
        var acts = availableActions(node.w);
        for (var q = 0; q < acts.length; q++) {
          var c = node.w.clone();
          if (!applyAction(c, acts[q])) continue;
          if (c.status === "win") return { act: node.first || acts[q], at: node.first ? node.at : t + STEP };
          if (c.status !== "play") continue;
          next.push({ w: c, first: node.first || acts[q], at: node.first ? node.at : t + STEP, sc: nearScore(c) });
        }
      }
      if (!next.length) return null;
      next.sort(function (p, q) { return q.sc - p.sc; });
      /* نصيب من الشعاع لل states اللي مش الأقرب للسبت: في مراحل المغناطيس
         الطريق الصح بيبعد البلحة الأول، ولو قصّينا على المسافة بس بنرميه. */
      var keep = Math.max(2, Math.round(WIDTH * 0.7));
      if (next.length > keep) {
        var extra = [];
        for (var e = keep; e < next.length; e++) extra.push(next[e]);
        for (var s2 = extra.length - 1; s2 > 0; s2--) {
          var j2 = Math.floor(Math.random() * (s2 + 1)), tmp = extra[s2]; extra[s2] = extra[j2]; extra[j2] = tmp;
        }
        beam = next.slice(0, keep).concat(extra.slice(0, WIDTH - keep));
      } else beam = next.slice(0, WIDTH);
      if (Date.now() - t0 > BUDGET) break;
    }
    return null;
  }

  return {
    World: World,
    basketPos: basketPos,
    planHint: planHint,
    availableActions: availableActions,
    W: W, H: H, DT: DT, G: G, R: R,
    segsCross: segsCross,
    closest: closest
  };
});
