/* ألغاز فيزيائية — واجهة اللعب والرسم.
   المحرك في sim.js (نقي ومتزامن)، والمراحل في levels.js. هنا بس: كانفس، لمس،
   شاشات، نجوم محفوظة، وتلميح بيوري الحركة الجاية بس. */
(function () {
  "use strict";

  var S = window.PUZZLE_SIM, DATA = window.PUZZLE_LEVELS, BRAND = window.PUZZLE;
  var W = S.W, H = S.H, R = S.R;
  var LV = DATA.levels, WORLDS = DATA.worlds;
  var KEY = "tantawe.puzzle.v1";

  var el = {};
  ["board", "boardWrap", "hudWorld", "hudLevel", "hudMoves", "hudStars", "say", "overlay", "ovCard",
   "toast", "brandLogo", "helpBtn", "soundBtn", "restartBtn", "hintBtn", "levelsBtn"].forEach(function (id) {
    el[id] = document.getElementById(id);
  });

  /* ---------------- تخزين ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== "object") return { stars: {}, last: 1, muted: false };
      if (!o.stars) o.stars = {};
      if (!o.last) o.last = 1;
      return o;
    } catch (e) { return { stars: {}, last: 1, muted: false }; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  }
  var store = load();

  /* ---------------- أرقام عربية ---------------- */
  var AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  function num(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }

  function starSVG(on) {
    return '<svg class="star' + (on ? " on" : "") + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  }
  function starsRow(n, cls) {
    var h = "";
    for (var i = 1; i <= 3; i++) h += starSVG(i <= n);
    return h;
  }
  function starsFor(moves, par) {
    if (moves <= par) return 3;
    if (moves <= par + 2) return 2;
    return 1;
  }

  /* ---------------- صوت ---------------- */
  var actx = null;
  function sfx(kind) {
    if (store.muted) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.connect(g); g.connect(actx.destination);
      var map = {
        cut: [660, 0.06, "triangle", 0.05],
        pop: [880, 0.09, "sine", 0.06],
        magnet: [300, 0.1, "square", 0.04],
        bounce: [200, 0.05, "sine", 0.03],
        portal: [520, 0.16, "sine", 0.05],
        win: [740, 0.3, "sine", 0.07],
        fail: [150, 0.3, "sawtooth", 0.05]
      };
      var m = map[kind] || map.pop;
      o.type = m[2];
      o.frequency.setValueAtTime(m[0], t);
      if (kind === "win") o.frequency.exponentialRampToValueAtTime(m[0] * 1.6, t + m[1]);
      if (kind === "fail") o.frequency.exponentialRampToValueAtTime(80, t + m[1]);
      g.gain.setValueAtTime(m[3], t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + m[1]);
      o.start(t); o.stop(t + m[1] + 0.02);
    } catch (e) {}
  }

  /* ---------------- الكانفس ---------------- */
  var cv = el.board, ctx = cv.getContext("2d");
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var box = { w: 0, h: 0, s: 1, ox: 0, oy: 0 };

  function fit() {
    var wrap = el.boardWrap.getBoundingClientRect();
    var cw = Math.max(120, wrap.width), ch = Math.max(120, wrap.height);
    var s = Math.min(cw / W, ch / H);
    box.w = cw; box.h = ch; box.s = s;
    box.ox = (cw - W * s) / 2;
    box.oy = (ch - H * s) / 2;
    cv.width = Math.round(cw * dpr);
    cv.height = Math.round(ch * dpr);
    cv.style.width = cw + "px";
    cv.style.height = ch + "px";
    draw();
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(el.boardWrap);

  /* ---------------- حالة اللعب ---------------- */
  var world = null, cur = 0, raf = 0, lastT = 0;
  var trail = [], bits = [], hintUntil = 0, endedAt = 0, tipUntil = 0;
  var attempt = [], ghost = null;
  var COL = {
    date: "#D89A4E", dateHi: "#F8D6A2", dateDark: "#9C6122",
    rope: "#E8DCC6", ropeDark: "#8C8272",
    bubble: "99,216,198", bubbleRim: "#BFF3EA",
    spin: "#FF8A6B", spinDark: "#B34B33",
    wind: "#8FB6FF", magnet: "#D18CFF", portal: "#9C7BFF", portal2: "#63D8C6",
    basket: "#C9A15E", basketDark: "#7A5B2C", spike: "#F07171"
  };

  function level() { return LV[cur]; }

  function startLevel(i, quiet) {
    cur = Math.max(0, Math.min(LV.length - 1, i));
    world = new S.World(level());
    trail = []; bits = []; hintUntil = 0; endedAt = 0; attempt = [];
    if (ghost && ghost.n !== cur) ghost = null;
    store.last = cur + 1; save();
    el.say.classList.remove("on");
    if (!quiet && level().tip) {
      el.say.textContent = level().tip;
      el.say.classList.add("on");
      tipUntil = performance.now() + 4200;
    }
    updateHud();
    if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); }
    draw();
  }

  function updateHud() {
    var lv = level(), w = WORLDS[lv.w - 1];
    var inWorld = LV.filter(function (l) { return l.w === lv.w; });
    var idx = inWorld.indexOf(lv) + 1;
    el.hudWorld.textContent = w.name;
    el.hudLevel.innerHTML = num(idx) + "<i>/" + num(inWorld.length) + "</i>";
    var moves = world ? world.moves : 0;
    var live = !!(world && world.status === "play");
    el.hudMoves.innerHTML = num(moves) + (lv.par ? "<i>/" + num(lv.par) + "</i>" : "");
    /* the stars fall while you play: three moves in and you can see them go */
    el.hudStars.innerHTML = starsRow(live ? starsFor(moves, lv.par) : (store.stars[lv.id] || 0));
    el.hudStars.classList.toggle("is-live", live);
  }

  /* ---------------- الحلقة ---------------- */
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (!lastT) lastT = ts;
    var dt = Math.min(0.05, (ts - lastT) / 1000);
    lastT = ts;
    if (world && !document.hidden && world.status === "play") {
      world.step(dt);
      // أثر البلحة
      var b = world.body;
      trail.push({ x: b.x, y: b.y, t: ts });
      if (trail.length > 14) trail.shift();
      var ap = attempt[attempt.length - 1];
      if (!ap || Math.hypot(b.x - ap.x, b.y - ap.y) > 5) {
        attempt.push({ x: b.x, y: b.y });
        if (attempt.length > 600) attempt.shift();
      }
      if (ghost && world.moves > 0) ghost = null;
      // أحداث صوت/جزيئات
      if (world.fx.length) {
        for (var i = 0; i < world.fx.length; i++) {
          var f = world.fx[i];
          sfx(f.k);
          if (f.k === "cut" || f.k === "pop" || f.k === "win") burst(f.x, f.y, f.k);
        }
        world.fx.length = 0;
      }
      updateHud();
    }
    if (world && world.status !== "play") {
      if (!endedAt) endedAt = ts + (world.status === "win" ? 520 : 420);
      if (ts > endedAt) { endedAt = 0; finish(world.status); }
    }
    if (tipUntil && ts > tipUntil) { tipUntil = 0; el.say.classList.remove("on"); }
    stepBits(dt);
    draw(ts);
  }

  function burst(x, y, kind) {
    var n = kind === "win" ? 26 : 9;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      var sp = kind === "win" ? 120 + Math.random() * 180 : 60 + Math.random() * 90;
      bits.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, k: kind });
    }
  }
  function stepBits(dt) {
    for (var i = bits.length - 1; i >= 0; i--) {
      var p = bits[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 420 * dt; p.life -= dt * 1.7;
      if (p.life <= 0) bits.splice(i, 1);
    }
  }

  /* ---------------- الرسم ---------------- */
  function draw(ts) {
    ts = ts || performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box.w, box.h);
    ctx.save();
    ctx.translate(box.ox, box.oy);
    ctx.scale(box.s, box.s);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    drawBg(ts);
    if (world) {
      drawWinds(ts);
      drawPortals(ts);
      drawWalls();
      drawSpikes();
      drawBasket(ts);
      drawSpinners(ts);
      drawMagnets(ts);
      drawGhost();
      drawTrail();
      drawRopes();
      drawBubbles(ts);
      drawDate(ts);
      drawHint(ts);
      drawBits();
    }
    ctx.restore();
  }

  function drawBg(ts) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0A0D1C");
    g.addColorStop(0.55, "#101634");
    g.addColorStop(1, "#0C1128");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // نجوم ثابتة (نفس المرحلة = نفس النجوم)
    var seed = (level() ? level().id : 1) * 9301 + 49297;
    ctx.fillStyle = "rgba(244,241,234,.5)";
    for (var i = 0; i < 46; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      var x = (seed / 233280) * W;
      seed = (seed * 9301 + 49297) % 233280;
      var y = (seed / 233280) * H * 0.92;
      var a = 0.06 + ((i * 37) % 11) / 60;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(x, y, (i % 3 === 0 ? 1.9 : 1.2), 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // هالة سفلية
    var g2 = ctx.createRadialGradient(W / 2, H + 40, 20, W / 2, H + 40, 460);
    g2.addColorStop(0, "rgba(227,168,87,.14)");
    g2.addColorStop(1, "rgba(227,168,87,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, H - 520, W, 520);
  }

  function drawWalls() {
    var lv = level();
    if (!lv.walls) return;
    ctx.lineCap = "round";
    for (var i = 0; i < lv.walls.length; i++) {
      var s = lv.walls[i];
      ctx.strokeStyle = "rgba(244,241,234,.16)";
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
      ctx.strokeStyle = "#2B3459";
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
      ctx.strokeStyle = "rgba(143,182,255,.35)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
    }
  }

  function drawSpikes() {
    var lv = level();
    if (!lv.spikes) return;
    for (var i = 0; i < lv.spikes.length; i++) {
      var s = lv.spikes[i];
      var dx = s[2] - s[0], dy = s[3] - s[1];
      var len = Math.hypot(dx, dy), n = Math.max(2, Math.round(len / 26));
      var ux = dx / len, uy = dy / len;
      var nx = -uy, ny = ux;
      for (var k = 0; k < n; k++) {
        var t0 = k / n, t1 = (k + 0.5) / n, t2 = (k + 1) / n;
        var ax = s[0] + dx * t0, ay = s[1] + dy * t0;
        var bx = s[0] + dx * t2, by = s[1] + dy * t2;
        var mx = s[0] + dx * t1, my = s[1] + dy * t1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(mx + nx * 16, my + ny * 16);
        ctx.lineTo(bx, by);
        ctx.closePath();
        ctx.fillStyle = COL.spike;
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawBasket(ts) {
    var g = level().basket;
    if (!g) return;
    var near = world && Math.abs(world.body.x - g.x) < g.w * 0.9 && world.body.y > g.y - 420;
    var glow = near ? 0.5 + 0.2 * Math.sin(ts / 260) : 0.16;
    var rg = ctx.createRadialGradient(g.x, g.y + 26, 8, g.x, g.y + 26, g.w * 0.8);
    rg.addColorStop(0, "rgba(227,168,87," + glow + ")");
    rg.addColorStop(1, "rgba(227,168,87,0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(g.x, g.y + 26, g.w * 0.8, 0, 6.283); ctx.fill();

    var x0 = g.x - g.w / 2, x1 = g.x + g.w / 2, y0 = g.y, y1 = g.y + 64;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + 10, y1);
    ctx.lineTo(x1 - 10, y1);
    ctx.lineTo(x1, y0);
    ctx.closePath();
    ctx.fillStyle = "#4A3A1C";
    ctx.fill();
    ctx.strokeStyle = COL.basket;
    ctx.lineWidth = 4;
    ctx.stroke();
    // حلقات السبت
    ctx.strokeStyle = "rgba(201,161,94,.55)";
    ctx.lineWidth = 2;
    for (var i = 1; i <= 2; i++) {
      var yy = y0 + (64 * i) / 3;
      ctx.beginPath(); ctx.moveTo(x0 + 3 * i, yy); ctx.lineTo(x1 - 3 * i, yy); ctx.stroke();
    }
    // الفتحة
    ctx.strokeStyle = COL.basket;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x0 - 4, y0); ctx.lineTo(x1 + 4, y0); ctx.stroke();
  }

  function drawRopes() {
    if (!world) return;
    for (var i = 0; i < world.ropes.length; i++) {
      var r = world.ropes[i];
      if (r.cut) continue;
      var ax = r.a[0], ay = r.a[1], bx = world.body.x, by = world.body.y;
      var d = Math.hypot(bx - ax, by - ay);
      var slack = Math.max(0, r.len - d);
      ctx.strokeStyle = COL.rope;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      if (slack > 4) {
        var mx = (ax + bx) / 2, my = (ay + by) / 2 + slack * 0.85;
        ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by);
      } else {
        ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
      }
      ctx.stroke();
      // مسمار التعليق
      ctx.fillStyle = "#3A4368";
      ctx.beginPath(); ctx.arc(ax, ay, 9, 0, 6.283); ctx.fill();
      ctx.strokeStyle = "rgba(232,220,198,.7)";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(ax, ay, 9, 0, 6.283); ctx.stroke();
      ctx.fillStyle = "rgba(244,241,234,.5)";
      ctx.beginPath(); ctx.arc(ax, ay, 3, 0, 6.283); ctx.fill();
    }
  }

  function bubblePos(i) {
    var b = world.bubbles[i], p = world.body;
    var a = b.ang || 0;
    return { x: p.x + Math.sin(a) * (R + 18), y: p.y - Math.cos(a) * (R + 18), r: 27 };
  }

  function drawBubbles(ts) {
    if (!world) return;
    for (var i = 0; i < world.bubbles.length; i++) {
      var b = world.bubbles[i];
      if (!b.alive) continue;
      var p = bubblePos(i);
      var wob = Math.sin(ts / 320 + i) * 2;
      var rg = ctx.createRadialGradient(p.x - 7, p.y - 9 + wob, 2, p.x, p.y + wob, p.r);
      rg.addColorStop(0, "rgba(" + COL.bubble + ",.42)");
      rg.addColorStop(0.7, "rgba(" + COL.bubble + ",.16)");
      rg.addColorStop(1, "rgba(" + COL.bubble + ",.05)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(p.x, p.y + wob, p.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = "rgba(191,243,234,.75)";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(p.x, p.y + wob, p.r, 0, 6.283); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.arc(p.x - 8, p.y - 9 + wob, 4.4, 0, 6.283); ctx.fill();
    }
  }

  function drawGhost() {
    if (!ghost || ghost.n !== cur || !ghost.path || ghost.path.length < 4) return;
    if (world && world.moves > 0) return;
    var path = ghost.path;
    ctx.save();
    ctx.lineCap = "round";
    ctx.setLineDash([7, 9]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(248,214,162,.22)";
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (var i = 1; i < path.length; i += 2) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke();
    ctx.setLineDash([]);
    /* where it stopped — pinned to the edge when it left the board */
    var gx = Math.max(R * 1.2, Math.min(W - R * 1.2, ghost.x));
    var gy = Math.max(R * 1.2, Math.min(H - R * 1.2, ghost.y));
    ctx.strokeStyle = "rgba(240,113,113,.55)";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(gx, gy, R * 0.9, 0, 6.283); ctx.stroke();
    ctx.fillStyle = "rgba(240,113,113,.16)";
    ctx.beginPath(); ctx.arc(gx, gy, R * 0.9, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "rgba(240,113,113,.75)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(gx - R * 0.42, gy - R * 0.42); ctx.lineTo(gx + R * 0.42, gy + R * 0.42);
    ctx.moveTo(gx + R * 0.42, gy - R * 0.42); ctx.lineTo(gx - R * 0.42, gy + R * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  function drawTrail() {
    if (!trail.length) return;
    for (var i = 0; i < trail.length; i++) {
      var p = trail[i], f = i / trail.length;
      ctx.fillStyle = "rgba(248,214,162," + (f * 0.11) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.42 * f, 0, 6.283); ctx.fill();
    }
  }

  function drawDate(ts) {
    if (!world) return;
    var b = world.body;
    var tilt = Math.max(-0.5, Math.min(0.5, b.vx / 1400));
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(tilt);
    var rg = ctx.createRadialGradient(-7, -9, 2, 0, 0, R + 6);
    rg.addColorStop(0, COL.dateHi);
    rg.addColorStop(0.6, COL.date);
    rg.addColorStop(1, COL.dateDark);
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.86, R, 0, 0, 6.283);
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = "rgba(60,32,8,.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // لمعة
    ctx.beginPath();
    ctx.ellipse(-6, -9, 5.4, 7.6, -0.4, 0, 6.283);
    ctx.fillStyle = "rgba(255,246,230,.72)";
    ctx.fill();
    // عود البلحة
    ctx.beginPath();
    ctx.moveTo(0, -R + 1);
    ctx.lineTo(1.5, -R - 7);
    ctx.strokeStyle = "#6E4A1E";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  function drawSpinners(ts) {
    var lv = level();
    if (!lv.spinners) return;
    for (var i = 0; i < lv.spinners.length; i++) {
      var sp = lv.spinners[i];
      var ang = sp.phase + sp.w * (world ? world.t : 0);
      for (var j = 0; j < 2; j++) {
        var a = ang + j * Math.PI;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(a);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-4, -sp.r, 18, sp.r, 9);
        else ctx.rect(-4, -sp.r, 18, sp.r);
        var lg = ctx.createLinearGradient(0, -sp.r, 0, 0);
        lg.addColorStop(0, COL.spin);
        lg.addColorStop(1, COL.spinDark);
        ctx.fillStyle = lg;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 11, 0, 6.283);
      ctx.fillStyle = "#2A1A18"; ctx.fill();
      ctx.strokeStyle = COL.spin; ctx.lineWidth = 3; ctx.stroke();
    }
  }

  function drawMagnets(ts) {
    var lv = level();
    if (!lv.magnets) return;
    for (var i = 0; i < lv.magnets.length; i++) {
      var m = lv.magnets[i], on = world && world.magnets[i].on;
      if (on) {
        var rg = ctx.createRadialGradient(m.x, m.y, 6, m.x, m.y, m.r);
        rg.addColorStop(0, "rgba(209,140,255,.22)");
        rg.addColorStop(1, "rgba(209,140,255,0)");
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
      }
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.globalAlpha = on ? 1 : 0.45;
      ctx.strokeStyle = on ? COL.magnet : "#7B6A8C";
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, 20, Math.PI * 0.78, Math.PI * 2.22);
      ctx.stroke();
      ctx.strokeStyle = on ? "#F2D6FF" : "#9C90A8";
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(-15, 6); ctx.lineTo(-15, 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(15, 6); ctx.lineTo(15, 22); ctx.stroke();
      ctx.restore();
      if (on) {
        ctx.fillStyle = "rgba(209,140,255,.9)";
        ctx.beginPath(); ctx.arc(m.x, m.y, 3.4, 0, 6.283); ctx.fill();
      }
    }
  }

  function drawPortals(ts) {
    var lv = level();
    if (!lv.portals) return;
    for (var i = 0; i < lv.portals.length; i++) {
      var p = lv.portals[i];
      portalRing(p.a[0], p.a[1], p.r, COL.portal, ts, i);
      portalRing(p.b[0], p.b[1], p.r, COL.portal2, ts, i + 1);
    }
  }
  function portalRing(x, y, r, col, ts, k) {
    var rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, "rgba(11,14,30,.9)");
    rg.addColorStop(0.7, col + "44");
    rg.addColorStop(1, col + "00");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -(ts / 40 + k * 20);
    ctx.beginPath(); ctx.arc(x, y, r - 3, 0, 6.283); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(ts / 300 + k);
    ctx.beginPath(); ctx.arc(x, y, r * 0.26, 0, 6.283); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawWinds(ts) {
    var lv = level();
    if (!lv.winds) return;
    for (var i = 0; i < lv.winds.length; i++) {
      var w = lv.winds[i];
      var g = w.dx ? ctx.createLinearGradient(w.x, 0, w.x + w.w, 0) : ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
      var fwd = w.dx > 0 || w.dy > 0;
      /* التيار بيبان في نصه وبيخف عند الحواف، عشان ما يبقاش صندوق */
      g.addColorStop(0, "rgba(143,182,255,0)");
      g.addColorStop(fwd ? 0.72 : 0.28, "rgba(143,182,255,.11)");
      g.addColorStop(1, "rgba(143,182,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      // أسهم متحركة
      ctx.strokeStyle = "rgba(143,182,255,.5)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      var n = 5, span = w.dx ? w.w : w.h, off = ((ts / 22) % (span / n));
      for (var k = 0; k < n; k++) {
        var t = k * (span / n) + off;
        if (w.dx) {
          var ax = w.dx > 0 ? w.x + t : w.x + w.w - t;
          var ay = w.y + w.h / 2;
          arrow(ax, ay, w.dx > 0 ? 1 : -1, 0);
        } else {
          var by = w.dy > 0 ? w.y + t : w.y + w.h - t;
          var bx = w.x + w.w / 2;
          arrow(bx, by, 0, w.dy > 0 ? 1 : -1);
        }
      }
    }
  }
  function arrow(x, y, dx, dy) {
    var L = 11;
    ctx.beginPath();
    ctx.moveTo(x - dx * L, y - dy * L);
    ctx.lineTo(x + dx * L, y + dy * L);
    ctx.moveTo(x + dx * L, y + dy * L);
    ctx.lineTo(x + dx * L - dy * 5 - dx * 6, y + dy * L + dx * 5 - dy * 6);
    ctx.stroke();
  }

  function drawBits() {
    for (var i = 0; i < bits.length; i++) {
      var p = bits[i];
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.k === "win" ? "#FFE0AE" : p.k === "pop" ? "#BFF3EA" : "#E8DCC6";
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * p.life + 1, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHint(ts) {
    if (!world || ts > hintUntil) return;
    var lv = level(), i = world.moves, m = lv.sol[i];
    if (!m) return;
    var tx = 0, ty = 0, rad = 46;
    if (m.a === "cut") {
      var r = world.ropes[m.i];
      if (!r || r.cut) return;
      tx = (r.a[0] + world.body.x) / 2;
      ty = (r.a[1] + world.body.y) / 2;
      rad = 40;
    } else if (m.a === "pop") {
      var p = bubblePos(m.i);
      tx = p.x; ty = p.y; rad = 44;
    } else {
      var mg = lv.magnets[m.i];
      tx = mg.x; ty = mg.y; rad = 44;
    }
    var pulse = 0.5 + 0.5 * Math.sin(ts / 170);
    ctx.strokeStyle = "rgba(227,168,87," + (0.5 + pulse * 0.5) + ")";
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(tx, ty, rad + pulse * 8, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = "rgba(255,224,174,.9)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, rad - 10 + pulse * 4, 0, 6.283); ctx.stroke();
  }

  /* ---------------- اللمس ---------------- */
  var ptr = { down: false, x: 0, y: 0, moved: 0, lx: 0, ly: 0 };

  function toWorld(ev) {
    var rect = cv.getBoundingClientRect();
    var cx = (ev.clientX - rect.left - box.ox) / box.s;
    var cy = (ev.clientY - rect.top - box.oy) / box.s;
    return { x: cx, y: cy };
  }

  cv.addEventListener("pointerdown", function (ev) {
    if (!world || world.status !== "play") return;
    ev.preventDefault();
    var p = toWorld(ev);
    ptr.down = true; ptr.x = p.x; ptr.y = p.y; ptr.lx = p.x; ptr.ly = p.y; ptr.moved = 0;
    el.say.classList.remove("on");
    try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
  });

  cv.addEventListener("pointermove", function (ev) {
    if (!ptr.down || !world || world.status !== "play") return;
    var p = toWorld(ev);
    ptr.moved += Math.hypot(p.x - ptr.lx, p.y - ptr.ly);
    if (ptr.moved > 6) {
      if (world.swipe(ptr.lx, ptr.ly, p.x, p.y)) updateHud();
    }
    ptr.lx = p.x; ptr.ly = p.y;
  });

  cv.addEventListener("pointerup", function (ev) {
    if (!ptr.down) return;
    ptr.down = false;
    if (!world || world.status !== "play") return;
    if (ptr.moved > 10) return;              // ده كان سحب، اتعالج فوق
    var p = toWorld(ev);
    // فقاعة؟
    for (var i = 0; i < world.bubbles.length; i++) {
      if (!world.bubbles[i].alive) continue;
      var b = bubblePos(i);
      if (Math.hypot(p.x - b.x, p.y - b.y) < 58) { world.popBubble(i); updateHud(); return; }
    }
    // مغناطيس؟
    var lv = level();
    if (lv.magnets) {
      for (var k = 0; k < lv.magnets.length; k++) {
        var m = lv.magnets[k];
        if (Math.hypot(p.x - m.x, p.y - m.y) < 66) { world.toggleMagnet(k); updateHud(); return; }
      }
    }
    // دوسة قريبة من البلحة = تفقيع أقرب فقاعة (تسهيل للمس)
    if (world.liveBubbles() > 0 && Math.hypot(p.x - world.body.x, p.y - world.body.y) < 78) {
      var near = -1, nd = 1e9;
      for (var q = 0; q < world.bubbles.length; q++) {
        if (!world.bubbles[q].alive) continue;
        var bq = bubblePos(q);
        var dq = Math.hypot(p.x - bq.x, p.y - bq.y);
        if (dq < nd) { nd = dq; near = q; }
      }
      if (near >= 0 && world.popBubble(near)) { updateHud(); return; }
    }
    // حبل؟
    if (world.tapRope(p.x, p.y) >= 0) { updateHud(); return; }
  });

  cv.addEventListener("pointercancel", function () { ptr.down = false; });

  /* ---------------- نهاية المرحلة ---------------- */
  function finish(kind) {
    var lv = level(), moves = world.moves;
    if (kind === "win") {
      var st = starsFor(moves, lv.par);
      var prev = store.stars[lv.id] || 0;
      if (st > prev) store.stars[lv.id] = st;
      save();
      var isLast = cur === LV.length - 1;
      var inWorld = LV.filter(function (l) { return l.w === lv.w; });
      var isWorldEnd = !isLast && inWorld[inWorld.length - 1] === lv;
      var wd = WORLDS[lv.w - 1], nextWd = WORLDS[lv.w];
      var wStars = 0;
      for (var wi = 0; wi < inWorld.length; wi++) wStars += (store.stars[inWorld[wi].id] || 0);
      ghost = null;
      showCard(
        '<div class="ov-icon">' + starBig("win") + "</div>" +
        '<h2 class="ov-title" id="ovTitle">وصلت السبت</h2>' +
        '<p class="ov-sub">' + lv.n + "</p>" +
        '<div class="ov-stars">' + starsRow(st) + "</div>" +
        '<div class="ov-stats">' +
          '<div class="ov-stat"><b>' + num(moves) + "</b><span>حركة</span></div>" +
          '<div class="ov-stat"><b>' + num(lv.par) + "</b><span>الهدف</span></div>" +
        "</div>" +
        (isWorldEnd ? '<div class="ov-world"><b>خلصت عالم ' + wd.name + "</b><span>" + num(wStars) + "/" + num(inWorld.length * 3) + " نجمة</span>" +
          (nextWd ? '<span class="ov-world-next">الجاي: ' + nextWd.name + " — " + nextWd.sub + "</span>" : "") + "</div>" : "") +
        '<div class="ov-actions">' +
          (isLast ? "" : '<button class="btn-solid" id="ovNext" type="button">' + (isWorldEnd ? "العالم الجاي" : "المرحلة الجاية") + "</button>") +
          '<button class="btn-ghost" id="ovAgain" type="button">جرّبها تاني</button>' +
          '<button class="btn-ghost" id="ovLevels" type="button">كل المراحل</button>' +
        "</div>"
      );
      var nx = document.getElementById("ovNext");
      if (nx) nx.onclick = function () { closeCard(); startLevel(cur + 1); };
      document.getElementById("ovAgain").onclick = function () { closeCard(); startLevel(cur); };
      document.getElementById("ovLevels").onclick = function () { openLevels(); };
      if (isLast) toast("خلّصت الأربعين مرحلة كلها");
    } else {
      var bk = lv.basket;
      var d = Math.hypot(world.body.x - bk.x, world.body.y - bk.y);
      ghost = { n: cur, path: attempt.slice(), x: world.body.x, y: world.body.y, d: d };
      showCard(
        '<div class="ov-icon">' + starBig("fail") + "</div>" +
        '<h2 class="ov-title" id="ovTitle">البلحة ضاعت</h2>' +
        '<p class="ov-sub">' + (world.reason === "spikes" ? "خبطت في الشوك." : "خرجت بره الساحة.") + "</p>" +
        (d < 220 ? '<p class="ov-near">قربت — عدّت السلة على ' + num(Math.round(d)) + ".</p>" : "") +
        '<p class="ov-near">أثر المحاولة دي هيفضل مرسوم في المرحلة، عشان تشوف راحت فين.</p>' +
        '<div class="ov-actions">' +
          '<button class="btn-solid" id="ovAgain" type="button">من الأول</button>' +
          '<button class="btn-ghost" id="ovLevels" type="button">كل المراحل</button>' +
        "</div>"
      );
      document.getElementById("ovAgain").onclick = function () { closeCard(); startLevel(cur); };
      document.getElementById("ovLevels").onclick = function () { openLevels(); };
    }
    updateHud();
  }

  function starBig(kind) {
    return kind === "win"
      ? '<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z" fill="#E3A857"/></svg>'
      : '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#F07171" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v6M12 16.5h.01"/></svg>';
  }

  /* ---------------- شاشات ---------------- */
  function showCard(html) {
    el.ovCard.innerHTML = html;
    el.overlay.classList.add("on");
    el.overlay.setAttribute("aria-hidden", "false");
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    draw();
  }
  function closeCard() {
    el.overlay.classList.remove("on");
    el.overlay.setAttribute("aria-hidden", "true");
    el.ovCard.innerHTML = "";
    if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); }
  }

  function openLevels() {
    var html = '<h2 class="ov-title" id="ovTitle">المراحل</h2><p class="ov-sub">٤٠ مرحلة في ٤ عوالم. النجم بيتحسب على عدد الحركات.</p>';
    var done = 0;
    for (var i = 0; i < LV.length; i++) if (store.stars[LV[i].id]) done++;
    html += '<div class="ov-stats"><div class="ov-stat"><b>' + num(done) + "</b><span>مرحلة خلصت</span></div>" +
            '<div class="ov-stat"><b>' + num(totalStars()) + "</b><span>نجمة من " + num(LV.length * 3) + "</span></div></div>";
    for (var w = 0; w < WORLDS.length; w++) {
      var wd = WORLDS[w];
      var inW = LV.filter(function (l) { return l.w === wd.id; });
      html += '<div class="lv-world"><div class="lv-head"><span class="lv-wname">' + wd.name + '</span><span class="lv-wsub">' + wd.sub + "</span></div><div class=\"lv-grid\">";
      for (var k = 0; k < inW.length; k++) {
        var lv = inW[k];
        var idx = LV.indexOf(lv);
        var unlocked = idx === 0 || !!store.stars[LV[idx - 1].id];
        var st = store.stars[lv.id] || 0;
        var cls = "lv-tile" + (st ? " is-done" : "") + (idx === cur ? " is-now" : "") + (unlocked ? "" : " is-lock");
        html += '<button class="' + cls + '" type="button" data-i="' + idx + '"' + (unlocked ? "" : " disabled") + '>' +
                '<span class="n">' + num(k + 1) + "</span>" +
                (unlocked ? '<span class="st">' + starsRow(st) + "</span>" : lockSVG()) +
                "</button>";
      }
      html += "</div></div>";
    }
    html += '<div class="ov-actions"><button class="btn-ghost" id="ovClose" type="button">اقفل</button></div>';
    showCard(html);
    document.getElementById("ovClose").onclick = closeCard;
    var tiles = el.ovCard.querySelectorAll(".lv-tile");
    for (var t = 0; t < tiles.length; t++) {
      tiles[t].addEventListener("click", function () {
        var i = +this.getAttribute("data-i");
        closeCard();
        startLevel(i);
      });
    }
  }
  function lockSVG() {
    return '<span class="st"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="rgba(244,241,234,.45)" stroke-width="2" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg></span>';
  }
  function totalStars() {
    var n = 0;
    for (var k in store.stars) if (store.stars.hasOwnProperty(k)) n += store.stars[k];
    return n;
  }

  function openHelp() {
    var rows = [
      ["rope", "الحبل", "اسحب صباعك عليه أو دوس عليه، والبلحة تبدأ تنزل وتتأرجح."],
      ["bubble", "الفقاعة", "بتشيل البلحة لفوق. دوس عليها تبوظ، والبلحة تنزل."],
      ["spin", "المروحة", "ريشة بتلف. بتضرب البلحة، وبتقطع الحبل اللي في طريقها."],
      ["wind", "الهوا", "التيار بيدفع البلحة في اتجاهه وهي جواه."],
      ["mag", "المغناطيس", "دوس عليه تشغّله وتطفيه. وهو شغال بيسحب البلحة ناحيته."],
      ["port", "الباب", "البلحة تدخل من باب وتطلع من التاني وهي شايلة سرعتها."],
      ["spike", "الشوك", "لو خبطت فيه، المرحلة تبدأ من الأول."],
      ["basket", "السبت", "ده الهدف. وصّل البلحة جواه."]
    ];
    var html = '<h2 class="ov-title" id="ovTitle">طريقة اللعب</h2><p class="ov-sub">وصّل البلحة للسبت بأقل عدد حركات.</p>';
    for (var i = 0; i < rows.length; i++) {
      html += '<div class="hp-row"><span class="hp-ic">' + helpIcon(rows[i][0]) + "</span>" +
              '<span class="hp-tx"><b>' + rows[i][1] + "</b><br>" + rows[i][2] + "</span></div>";
    }
    html += '<p class="ov-sub" style="margin-top:6px">النجوم: ٣ لو خلّصتها في عدد الحركات المستهدف أو أقل، ٢ لو زوّدت حركتين، وغير كده نجمة. زرار «تلميح» بيوريك الحركة الجاية بس، مش الحل.</p>';
    html += '<div class="ov-actions"><button class="btn-solid" id="ovClose" type="button">تمام</button></div>';
    showCard(html);
    document.getElementById("ovClose").onclick = closeCard;
  }
  function helpIcon(k) {
    var c = { rope: COL.rope, bubble: "#63D8C6", spin: COL.spin, wind: COL.wind, mag: COL.magnet, port: COL.portal, spike: COL.spike, basket: COL.basket }[k];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      (k === "rope" ? '<path d="M12 3v9"/><circle cx="12" cy="17" r="4"/>' :
       k === "bubble" ? '<circle cx="12" cy="12" r="8"/><path d="M8.5 9.5a3 3 0 0 1 2-2"/>' :
       k === "spin" ? '<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6V3M12 14.4V21"/>' :
       k === "wind" ? '<path d="M3 9h10a3 3 0 1 0-3-3"/><path d="M3 15h13a3 3 0 1 1-3 3"/>' :
       k === "mag" ? '<path d="M7 4v8a5 5 0 0 0 10 0V4"/><path d="M7 8h4M13 8h4"/>' :
       k === "port" ? '<ellipse cx="12" cy="12" rx="5" ry="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="4"/>' :
       k === "spike" ? '<path d="M3 18l4.5-8 4.5 8zM12 18l4.5-8 4.5 8z"/>' :
       '<path d="M4 9h16l-2 11H6z"/><path d="M4 9l2-4h12l2 4"/>') + "</svg>";
  }

  /* ---------------- أزرار ---------------- */
  el.helpBtn.onclick = openHelp;
  el.levelsBtn.onclick = openLevels;
  el.restartBtn.onclick = function () { startLevel(cur); };
  el.hintBtn.onclick = function () {
    if (!world || world.status !== "play") return;
    var m = level().sol[world.moves];
    hintUntil = performance.now() + 3000;
    if (!m) toast("مفيش تلميح أكتر في المرحلة دي");
    else toast(m.a === "cut" ? "اقطع الحبل اللي عليه الدايرة" : m.a === "pop" ? "دوس على الفقاعة اللي عليها الدايرة" : "دوس على المغناطيس اللي عليه الدايرة");
  };
  el.soundBtn.onclick = function () {
    store.muted = !store.muted;
    save();
    el.soundBtn.setAttribute("aria-pressed", store.muted ? "false" : "true");
    if (!store.muted) sfx("pop");
  };
  el.soundBtn.setAttribute("aria-pressed", store.muted ? "false" : "true");

  var toastT = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.toast.classList.remove("on"); }, 2400);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (el.overlay.classList.contains("on")) closeCard(); }
    if (e.key === "r" || e.key === "R") startLevel(cur);
    if (e.key === "h" || e.key === "H") el.hintBtn.click();
  });

  /* ---------------- بداية ---------------- */
  if (BRAND && BRAND.logo && el.brandLogo) el.brandLogo.innerHTML = BRAND.logo;
  fit();
  startLevel((store.last || 1) - 1, true);
  if (location.hash === "#dev") {
    window.PUZZLE_DEV = {
      goto: function (i) { closeCard(); startLevel(i); },
      win: function (moves) { if (moves != null) world.moves = moves; finish("win"); },
      fail: function () { finish("fail"); },
      state: function () { return { cur: cur, moves: world.moves, status: world.status, ghost: ghost && ghost.n }; }
    };
  }
  setTimeout(fit, 60);
})();
