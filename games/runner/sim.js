/* عدّاء (RUNNER) — الفيزياء والتصادم وبناء المراحل. موديول نقي: مفيش DOM ولا canvas ولا صوت.
   نفس الملف بيتحمّل في الصفحة (window.RUNNER_SIM) وفي نود (module.exports)، فاللي بيتحسب في
   الاختبار هو بالظبط اللي اللاعب بيلعبه. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RUNNER_SIM = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ---------------- أرقام الحركة ----------------
     النطة: ارتفاع أقصى = JUMP_V² / (2·GRAV) ≈ ٦٢ وحدة، وزمن الهوا الكامل ≈ ٠٫٤٩ ثانية. */
  var K = {
    GRAV: 2050, JUMP_V: 505, MAX_FALL: 1020,
    COYOTE: 0.09, BUFFER: 0.13, SLIDE_MIN: 0.19,
    PW: 24, PH: 36, PSH: 18,
    AIR: 0.488,          /* زمن النطة الكاملة — بيتحسب منه أقصى مسافة نطة */
    FLOW_MAX: 0.30,      /* أقصى زيادة سرعة من الـflow */
    FLOW_GAIN: 0.26,     /* اللي بتضيفه كل نطة بتخلص على الأرض */
    SLIDE_SLOW: 0.08,    /* التزحلق بيكلّف ٨٪ سرعة — عشان يبقى قرار مش وضع دائم */
    FALL_LIMIT: 46       /* تحت كده = وقع في حفرة */
  };
  K.JUMP_H = (K.JUMP_V * K.JUMP_V) / (2 * K.GRAV);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------------- بناء المرحلة من الوصف المختصر ----------------
     الرموز: run مسافة، b صندوق، s شوك، bar حاجة فوق، g حفرة، x صندوق عليه شوك.
     الرقم الأخير الاختياري = المسافة الفاضية بعد العائق. */
  function buildLevel(d) {
    var speed = d.speed;
    var jumpDist = speed * K.AIR;
    var cur = 90;
    var feats = [];

    for (var i = 0; i < d.seq.length; i++) {
      var t = d.seq[i];
      var k = t[0];
      if (k === "run") {
        cur += t[1];
      } else if (k === "b") {
        feats.push({ t: "box", x: cur, w: t[1], h: t[2] });
        cur += t[1] + (t[3] == null ? speed * 0.62 : t[3]);
      } else if (k === "x") {
        feats.push({ t: "box", x: cur, w: t[1], h: t[2], thorn: 1 });
        cur += t[1] + (t[3] == null ? speed * 0.7 : t[3]);
      } else if (k === "s") {
        feats.push({ t: "spike", x: cur, w: t[1], h: t[2] || 15 });
        cur += t[1] + (t[3] == null ? speed * 0.58 : t[3]);
      } else if (k === "bar") {
        feats.push({ t: "bar", x: cur, w: t[1], bottom: t[2] });
        cur += t[1] + (t[3] == null ? speed * 0.5 : t[3]);
      } else if (k === "g") {
        feats.push({ t: "gap", x: cur, w: t[1] });
        cur += t[1] + (t[2] == null ? speed * 0.3 : t[2]);
      }
    }

    /* تمريرة التباعد: مفيش عائق بيبدأ قبل ما اللاعب ينزل من العائق اللي قبله وياخد ربع ثانية يقرا.
       المسافات المكتوبة بتفضل زي ما هي لو كانت كافية، والناقص بيتزق لقدام لوحده. */
    var minX = -1e9, shift = 0, j, f, jumpable;
    for (j = 0; j < feats.length; j++) {
      f = feats[j];
      f.x += shift;
      if (f.x < minX) { shift += minX - f.x; f.x = minX; }
      jumpable = f.t !== "bar";
      minX = f.x + (jumpable ? jumpDist : f.w) + speed * 0.25;
    }

    var items = [], gaps = [], end = 0;
    for (j = 0; j < feats.length; j++) {
      f = feats[j];
      if (f.t === "gap") gaps.push({ x: f.x, w: f.w });
      else items.push({ t: f.t, x: f.x, w: f.w, h: f.h, bottom: f.bottom, thorn: f.thorn });
      if (f.x + f.w > end) end = f.x + f.w;
    }

    var finish = end + Math.round(speed * (d.tail == null ? 0.9 : d.tail));

    /* الأرض بتتقسم حسب الحفر */
    var spans = [], sx = -900;
    gaps.sort(function (a, b) { return a.x - b.x; });
    for (var g = 0; g < gaps.length; g++) {
      spans.push({ x0: sx, x1: gaps[g].x });
      sx = gaps[g].x + gaps[g].w;
    }
    spans.push({ x0: sx, x1: finish + 1200 });

    items.sort(function (a, b) { return a.x - b.x; });

    var run = (finish - 90) / speed;
    var par = d.gold != null ? d.gold : run / 1.12;

    return {
      id: d.id, name: d.name, theme: d.theme, speed: speed,
      items: items, gaps: gaps, spans: spans, finish: finish,
      jumpDist: jumpDist, seed: d.id * 37 + 11,
      gold: Math.round(par * 100) / 100,
      silver: Math.round(par * (d.silverMul == null ? 1.16 : d.silverMul) * 100) / 100
    };
  }

  function buildLevels(defs) {
    var out = [];
    for (var i = 0; i < defs.length; i++) out.push(buildLevel(defs[i]));
    return out;
  }

  /* ---------------- التصادم ---------------- */
  function surfaceY(lvl, x, fromY, toY) {
    var best = null, l = x - K.PW * 0.34, r = x + K.PW * 0.34, i;
    for (i = 0; i < lvl.spans.length; i++) {
      var sp = lvl.spans[i];
      if (r > sp.x0 && l < sp.x1) {
        if (0 >= fromY - 0.6 && 0 <= toY + 0.6 && (best === null || 0 < best)) best = 0;
      }
    }
    for (i = 0; i < lvl.items.length; i++) {
      var it = lvl.items[i];
      if (it.t !== "box" || it.thorn) continue;
      if (it.x > x + 40 || it.x + it.w < x - 40) continue;
      if (r > it.x + 2 && l < it.x + it.w - 2) {
        var ty = -it.h;
        if (ty >= fromY - 0.6 && ty <= toY + 0.6 && (best === null || ty < best)) best = ty;
      }
    }
    return best;
  }

  function bodyRect(p) {
    var h = p.sliding ? K.PSH : K.PH;
    return { x0: p.x - K.PW * 0.42, x1: p.x + K.PW * 0.42, y0: p.y - h * 0.97, y1: p.y - 0.5 };
  }

  function hits(a, b) { return a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1; }

  function newPlayer(x) {
    return {
      x: x == null ? 90 : x, y: 0, vy: 0, grounded: true, coyote: 0,
      sliding: false, slideT: 0, phase: 0, dead: false, deadT: 0, cut: false, jumpT: 0
    };
  }

  function newInput() {
    return { jumpQueued: false, jumpBuf: 0, held: false, slide: false, tapT: 0, tapPending: false };
  }

  function newRun(state) {
    return { state: state || "ready", t: 0, speed: 0, mul: 1, flow: 0, deaths: 0, flowJump: false };
  }

  /* ---------------- خطوة فيزياء ----------------
     w = { lvl, p, input, run }. بترجّع {} لو مفيش حاجة مميزة، وnull لو اللعبة مش شغالة.
     الأحداث: jump / slide / land (vy) / dead / finish. */
  function step(w, dt) {
    var lvl = w.lvl, p = w.p, input = w.input, run = w.run;
    if (run.state !== "run") return null;
    var ev = {};
    run.t += dt;

    /* النطة */
    if (input.jumpQueued) { input.jumpBuf = K.BUFFER; input.jumpQueued = false; }
    if (input.jumpBuf > 0) input.jumpBuf -= dt;
    if (p.grounded) { p.coyote = K.COYOTE; } else if (p.coyote > 0) p.coyote -= dt;

    if (input.jumpBuf > 0 && (p.grounded || p.coyote > 0) && !p.dead) {
      p.vy = -K.JUMP_V; p.grounded = false; p.coyote = 0; input.jumpBuf = 0;
      p.sliding = false; p.slideT = 0; p.jumpT = 0; p.cut = false; run.flowJump = true;
      ev.jump = true;
    }
    if (p.jumpT >= 0 && p.jumpT < 1) p.jumpT += dt;

    /* التزحلق */
    var wantSlide = input.slide;
    if (wantSlide && !p.dead) {
      if (p.grounded) { if (!p.sliding) ev.slide = true; p.sliding = true; p.slideT += dt; }
      else if (p.vy < 640) { p.vy += 2600 * dt; }
    } else if (p.sliding) {
      if (p.slideT > K.SLIDE_MIN) { p.sliding = false; p.slideT = 0; }
      else p.slideT += dt;
    }

    /* سرعة قدامية: الـflow بيزود لحد ٣٠٪، والتزحلق بينقص ٨٪ */
    run.mul = (1 + K.FLOW_MAX * run.flow) * (p.sliding ? 1 - K.SLIDE_SLOW : 1);
    run.speed = lvl.speed * run.mul;
    if (run.flow > 0) run.flow = clamp(run.flow - dt * (p.grounded ? 0.16 : 0.02), 0, 1);

    /* حركة أفقية */
    p.x += run.speed * dt;
    p.phase += dt * (run.speed / 26);

    /* حركة رأسية */
    if (!p.grounded) {
      p.vy = Math.min(p.vy + K.GRAV * dt, K.MAX_FALL);
    }
    var prevY = p.y;
    if (!p.grounded) p.y += p.vy * dt;

    /* الأرض */
    if (p.vy >= 0 || p.grounded) {
      var sy = surfaceY(lvl, p.x, Math.min(prevY, p.y), p.y);
      if (sy !== null) {
        var wasAir = !p.grounded;
        p.y = sy; var v = p.vy; p.vy = 0; p.grounded = true;
        if (wasAir) {
          ev.land = v;
          p.cut = false;
          if (run.flowJump) { run.flow = clamp(run.flow + K.FLOW_GAIN, 0, 1); run.flowJump = false; }
        }
      } else if (p.grounded) {
        p.grounded = false; p.vy = 0;
      }
    }
    if (p.grounded && p.vy === 0) {
      var still = surfaceY(lvl, p.x, p.y, p.y);
      if (still === null) { p.grounded = false; p.vy = 0; }
      else p.y = still;
    }

    /* تصادم */
    if (!p.dead) {
      var b = bodyRect(p), i, it;
      for (i = 0; i < lvl.items.length; i++) {
        it = lvl.items[i];
        if (it.x > p.x + 60 || it.x + it.w < p.x - 60) continue;
        if (it.t === "box") {
          var br = { x0: it.x + 3, x1: it.x + it.w - 3, y0: -it.h, y1: 0 };
          if (hits(b, br)) { ev.dead = true; break; }
          if (it.thorn) {
            var tr = { x0: it.x + 2, x1: it.x + it.w - 2, y0: -it.h - 8, y1: -it.h };
            if (hits(b, tr)) { ev.dead = true; break; }
          }
        } else if (it.t === "spike") {
          if (hits(b, { x0: it.x + 2, x1: it.x + it.w - 2, y0: -it.h + 1, y1: 0 })) { ev.dead = true; break; }
        } else if (it.t === "bar") {
          if (hits(b, { x0: it.x + 2, x1: it.x + it.w - 2, y0: -it.bottom - 60, y1: -it.bottom })) { ev.dead = true; break; }
        }
      }
      if (!ev.dead && p.y > K.FALL_LIMIT) ev.dead = true;
      if (!ev.dead && p.x >= lvl.finish) { ev.finish = true; run.state = "done"; }
    }

    if (ev.dead) {
      p.dead = true; p.deadT = 0; run.deaths++;
    }
    if (p.dead) p.deadT += dt;

    return ev;
  }

  return {
    K: K, clamp: clamp,
    buildLevel: buildLevel, buildLevels: buildLevels,
    surfaceY: surfaceY, bodyRect: bodyRect, hits: hits,
    newPlayer: newPlayer, newInput: newInput, newRun: newRun,
    step: step
  };
});
