/* مقاليع — game.
   Drag back, let go, watch a real gravity arc. The preview and the live shot
   run the same fixed-step simulation from physics.js, so the dotted line is
   the truth, not an approximation. */
(function () {
  "use strict";

  var P = window.MKPhysics;
  var W = P.W;
  var LEVELS = window.MK_LEVELS || [];
  var B = window.MAKALEE || {};
  var STORE = "tantawe.makalee.v1";

  /* ---------------- text ---------------- */
  var T = {
    tagline: ["لعبة المقاليع", "The slingshot game"],
    intro: ["اسحب لورا وفلت: الحجر يطير بمسار حقيقي، تجيب جاذبية ويرتد ويتزحلق، ويكسر القُلَل. خلّص المرحلة بأقل عدد أحجار تاخد ٣ نجوم.",
            "Pull back, let go: the stone flies on a real gravity arc, bounces and rolls, and breaks the jars. Finish in fewer shots for more stars."],
    tip: ["النجوم: ٣ نجوم لو خلّصت في عدد الأحجار المثالي، نجمتين لو زوّدت حجر واحد، نجمة لو زوّدت أكتر.",
          "Stars: three if you finish in the target number of shots, two with one extra, one beyond that."],
    level: ["مرحلة", "Level"],
    shots: ["حجارة", "Stones"],
    jars: ["قُلَل", "Jars"],
    restart: ["من الأول", "Restart"],
    help: ["طريقة اللعب", "How to play"],
    mapShort: ["المراحل", "Levels"],
    dragHint: ["اسحب لورا من الملعب وفلت", "Drag back on the field, then let go"],
    win: ["المرحلة خلصت", "Level cleared"],
    winSub: ["كل القُلَل اتكسرت", "Every jar is broken"],
    lose: ["الأحجار خلصت", "Out of stones"],
    loseSub: ["فاضل قُلَل — جرّب زاوية تانية", "Jars left — try another angle"],
    next: ["المرحلة اللي بعدها", "Next level"],
    again: ["من الأول", "Try again"],
    back: ["المراحل", "Levels"],
    ok: ["تمام", "Got it"],
    shotsUsed: ["الأحجار", "Shots"],
    par: ["المثالي", "Target"],
    locked: ["المرحلة دي مقفولة — خلّص اللي قبلها", "Locked — clear the level before it"],
    helpTitle: ["طريقة اللعب", "How to play"],
    h1: ["<b>اسحب</b> لورا في أي مكان في الملعب وفلت. المسافة = القوة، والاتجاه هو اتجاه الطلقة بالعكس.",
         "<b>Drag back</b> anywhere on the field and let go. Distance is power; the stone flies the opposite way."],
    h2: ["<b>المسار المنقّط</b> هو نفس حساب الطلقة بالظبط — مش تقدير. اللي تشوفه هو اللي هيحصل.",
         "The <b>dotted arc</b> is the same simulation as the shot — not an estimate. What you see is what happens."],
    h3: ["<b>الارتداد</b>: الحجر يرتد من الطوب اللبن والأرض ويتزحلق. طلقة واحدة ممكن تكسر كذا قلة.",
         "<b>Bounce</b>: the stone rebounds off bricks and ground and rolls. One shot can break several jars."],
    h4: ["<b>النجوم</b>: ٣ نجوم في عدد الأحجار المثالي، نجمتين بزيادة حجر واحد، نجمة بأكتر.",
         "<b>Stars</b>: three at the target shot count, two with one extra, one beyond."],
    h5: ["<b>النيل</b>: في مراحل فيها ميه — لو الحجر وقع في الميه خلصت.",
         "<b>The Nile</b>: some levels have water — a stone that falls in is gone."],
    power: ["قوة", "power"],
    angle: ["زاوية", "angle"],
    progress: ["مرحلة مخلّصة", "levels cleared"]
  };
  function t(key) { var v = T[key]; return v ? v[lang === "en" ? 1 : 0] : key; }

  /* ---------------- state ---------------- */
  var lang = "ar";
  var prog = { s: {}, muted: false, lang: "ar" };

  var el = {};
  ["app", "mapScreen", "gameScreen", "levels", "mapBar", "mapProgress", "cv", "stage",
   "aimRead", "stageHint", "hudLevel", "hudShots", "hudJars", "shotsCell", "overlay",
   "ovStars", "ovTitle", "ovSub", "ovStats", "ovActions", "toast", "brandLogo",
   "mapLogo", "brandName", "mapTitle", "langBtn", "soundBtn", "restartBtn", "helpBtn",
   "mapBtn"].forEach(function (k) { el[k] = document.getElementById(k); });

  var cv = el.cv, ctx = cv.getContext("2d");

  var G = {
    idx: 0, level: null, shotsLeft: 0, shotsUsed: 0,
    alive: [], phase: "aim", stone: null, acc: 0,
    aim: null, preview: null, cam: 0, camT: 0, scale: 0.4, scaleT: 0.4,
    parts: [], trail: [], t: 0, settle: 0, shake: 0, winAt: 0
  };

  var dpr = 1, cw = 0, ch = 0;

  /* ---------------- progress ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          prog.s = d.s || {};
          prog.muted = !!d.muted;
          prog.lang = d.lang === "en" ? "en" : "ar";
        }
      }
    } catch (e) {}
  }
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ s: prog.s, muted: prog.muted, lang: prog.lang }));
    } catch (e) {}
  }
  function starsFor(n) { return prog.s[n] || 0; }
  function unlocked(n) { return n === 1 || starsFor(n - 1) > 0; }
  function cleared() {
    var c = 0;
    LEVELS.forEach(function (l) { if (starsFor(l.n) > 0) c++; });
    return c;
  }

  /* ---------------- sound ---------------- */
  var actx = null;
  function ac() {
    if (prog.muted) return null;
    if (!actx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { actx = new C(); } catch (e) { return null; }
    }
    if (actx.state === "suspended") { try { actx.resume(); } catch (e) {} }
    return actx;
  }
  function beep(type, freq, dur, vol, slide) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), a.currentTime + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, a.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  }
  function sfx(name) {
    if (prog.muted) return;
    if (name === "launch") beep("triangle", 180, 0.16, 0.07, 620);
    else if (name === "break") { beep("square", 420, 0.09, 0.05, 180); beep("triangle", 880, 0.14, 0.04, 300); }
    else if (name === "crack") beep("square", 300, 0.07, 0.04, 200);
    else if (name === "bounce") beep("sine", 140, 0.08, 0.05, 80);
    else if (name === "splash") beep("sine", 320, 0.22, 0.05, 90);
    else if (name === "win") { beep("triangle", 523, 0.13, 0.06); setTimeout(function () { beep("triangle", 659, 0.13, 0.06); }, 110); setTimeout(function () { beep("triangle", 784, 0.22, 0.06); }, 220); }
    else if (name === "lose") { beep("triangle", 300, 0.2, 0.05, 180); }
  }

  /* ---------------- text / language ---------------- */
  function applyLang() {
    lang = prog.lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    el.langBtn.querySelector("span").textContent = lang === "en" ? "ع" : "EN";
    el.brandName.textContent = lang === "en" ? B.name.en : B.name.ar;
    el.mapTitle.textContent = el.brandName.textContent;
    document.title = lang === "en" ? "MAKALEE — the slingshot game" : "مقاليع — لعبة تسديد بالفيزياء";
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      if (T[k]) nodes[i].innerHTML = t(k);
    }
    el.restartBtn.textContent = t("restart");
    el.helpBtn.textContent = t("help");
    el.mapBtn.textContent = t("mapShort");
    document.querySelector('[data-i18n="level"]') && (document.querySelector('[data-i18n="level"]').textContent = t("level"));
    document.querySelector('[data-i18n="shots"]') && (document.querySelector('[data-i18n="shots"]').textContent = t("shots"));
    document.querySelector('[data-i18n="jars"]') && (document.querySelector('[data-i18n="jars"]').textContent = t("jars"));
    renderMapStats();
    if (G.phase === "aim" && G.level) updateHud();
  }

  /* ---------------- toast ---------------- */
  var toastT = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.toast.classList.remove("is-on"); }, 1900);
  }

  /* ---------------- level map ---------------- */
  function buildMap() {
    el.levels.innerHTML = "";
    LEVELS.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lvl";
      b.setAttribute("role", "listitem");
      b.dataset.n = l.n;
      b.innerHTML = '<span class="lvl-num">' + l.n + '</span><span class="lvl-stars"><i></i><i></i><i></i></span>';
      b.addEventListener("click", function () {
        if (!unlocked(l.n)) { toast(t("locked")); return; }
        startLevel(l.n - 1);
      });
      el.levels.appendChild(b);
    });
    renderMapStats();
  }
  function renderMapStats() {
    var done = cleared(), tot = LEVELS.length;
    el.mapProgress.textContent = done + " / " + tot;
    el.mapBar.style.width = (done / tot * 100).toFixed(1) + "%";
    var next = 1;
    for (var i = 1; i <= tot; i++) { if (!starsFor(i)) { next = i; break; } next = tot; }
    var tiles = el.levels.children;
    for (var j = 0; j < tiles.length; j++) {
      var n = +tiles[j].dataset.n, st = starsFor(n), tile = tiles[j];
      tile.className = "lvl" + (st ? " lvl--done" : "") + (!unlocked(n) ? " lvl--locked" : "") + (n === next && unlocked(n) ? " lvl--next" : "");
      var star = tile.querySelectorAll(".lvl-stars i");
      for (var k = 0; k < 3; k++) star[k].className = k < st ? "on" : "";
      tile.querySelector(".lvl-num").innerHTML = unlocked(n) ? n :
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/></svg>';
    }
  }

  /* ---------------- screens ---------------- */
  function showMap() {
    hideOverlay();
    el.mapScreen.hidden = false;
    el.gameScreen.hidden = true;
    G.phase = "idle";
    renderMapStats();
    stopLoop();
  }
  function showGame() {
    el.mapScreen.hidden = true;
    el.gameScreen.hidden = false;
    resize();
    startLoop();
  }

  /* ---------------- level lifecycle ---------------- */
  function startLevel(i) {
    G.idx = i;
    G.level = LEVELS[i];
    G.shotsLeft = G.level.ammo;
    G.shotsUsed = 0;
    G.alive = P.levelTargets(G.level).map(function (tg) { return tg.hp; });
    G.phase = "aim";
    G.stone = null;
    G.aim = null;
    G.preview = null;
    G.parts = [];
    G.trail = [];
    G.settle = 0;
    G.winAt = 0;
    G.cam = 0; G.camT = 0;
    G.scale = G.scaleT = aimScale();
    el.stageHint.classList.remove("is-off");
    hideOverlay();
    updateHud();
    showGame();
    el.stageHint.textContent = t("dragHint");
    if (G.shotsUsed === 0) {
      setTimeout(function () { el.stageHint.classList.add("is-off"); }, 2600);
    }
  }
  function updateHud() {
    el.hudLevel.textContent = G.level ? G.level.n : 1;
    el.hudShots.textContent = G.shotsLeft;
    var left = 0;
    G.alive.forEach(function (hp) { if (hp > 0) left++; });
    el.hudJars.textContent = left;
    el.shotsCell.classList.toggle("is-low", G.shotsLeft <= 1);
  }

  /* ---------------- view ---------------- */
  function baseScale() { return Math.max(cw / 950, ch / 1250); }
  function aimScale() {
    var b = baseScale();
    if (!G.level) return b;
    return Math.max(b * 0.62, Math.min(cw / (G.level.w + 30), b));
  }
  function viewW() { return cw / G.scale; }
  function viewH() { return ch / G.scale; }
  function camY() {
    var vh = viewH();
    return vh >= W.H ? -(vh - W.H) / 2 : W.H - vh;
  }
  function clampCam(x) {
    var vw = viewW(), w = G.level ? G.level.w : 1000;
    if (vw >= w) return (w - vw) / 2;
    return Math.max(0, Math.min(w - vw, x));
  }

  function resize() {
    if (el.gameScreen.hidden) return;
    var r = el.stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    cw = r.width; ch = r.height;
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr);
    cv.height = Math.round(ch * dpr);
    cv.style.width = cw + "px";
    cv.style.height = ch + "px";
    if (G.phase === "aim") G.scale = G.scaleT = aimScale();
    else G.scale = baseScale();
  }

  /* ---------------- geometry helpers ---------------- */
  function toWorld(cx, cy) {
    return { x: cx / G.scale + G.cam, y: cy / G.scale + camY() };
  }

  /* ---------------- input ---------------- */
  var drag = null;
  function pointerPos(e) {
    var r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function onDown(e) {
    if (G.phase !== "aim") return;
    if (e.button != null && e.button !== 0) return;
    var p = pointerPos(e);
    drag = { x0: p.x, y0: p.y, x: p.x, y: p.y, id: e.pointerId };
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    el.stageHint.classList.add("is-off");
    e.preventDefault();
  }
  function onMove(e) {
    if (!drag) return;
    var p = pointerPos(e);
    drag.x = p.x; drag.y = p.y;
    updateAim();
    e.preventDefault();
  }
  function onUp(e) {
    if (!drag) return;
    var d = drag; drag = null;
    try { cv.releasePointerCapture(e.pointerId); } catch (err) {}
    var v = P.velocityFromDrag(d.x - d.x0, d.y - d.y0);
    var prevEnd = G.preview && G.preview.path ? G.preview.path[G.preview.path.length - 1].slice() : null;
    G.aim = null; G.preview = null; el.aimRead.classList.remove("is-on");
    if (!v) return;
    launch(v, prevEnd);
    e.preventDefault();
  }

  function updateAim() {
    var dx = drag.x - drag.x0, dy = drag.y - drag.y0;
    var v = P.velocityFromDrag(dx, dy);
    if (!v) { G.aim = { dx: dx, dy: dy, power: 0 }; G.preview = null; el.aimRead.classList.remove("is-on"); return; }
    var len = Math.hypot(dx, dy);
    var k = Math.min(len, W.MAX_DRAG) / len;
    G.aim = { dx: dx * k, dy: dy * k, power: v.power, angle: v.angle };
    G.preview = P.simulate(G.level, v.vx, v.vy, { stopOnImpact: true, maxT: 2.6, sampleEvery: 5, alive: G.alive });
    var deg = Math.round(v.angle * 180 / Math.PI);
    el.aimRead.innerHTML = t("power") + " <b>" + Math.round(v.power * 100) + "%</b> · " + t("angle") + " <b>" + deg + "°</b>";
    el.aimRead.classList.add("is-on");
  }

  function launch(v, prevEnd) {
    G.phase = "fly";
    G.shotsLeft--;
    G.shotsUsed++;
    G.stone = P.makeShot(G.level, v.vx, v.vy);
    G.stone.alive = G.alive.slice();
    G.stone.targets = P.levelTargets(G.level);
    G.acc = 0;
    G.trail = [];
    G.settle = 0;
    G.scaleT = baseScale();
    G.dbg = { previewEnd: prevEnd || null, impact: null };
    sfx("launch");
    updateHud();
  }

  /* ---------------- shot stepping ---------------- */
  function stepShot(dt) {
    var st = G.stone;
    G.acc += dt;
    var guard = 0;
    while (G.acc >= W.DT && guard++ < 400) {
      var ev = [];
      P.step(st, G.level, W.DT, ev);
      G.acc -= W.DT;
      if (ev.length) handleEvents(ev);
      if (st.done) break;
    }
    G.trail.push([st.x, st.y]);
    if (G.trail.length > 22) G.trail.shift();
    G.camT = clampCam(st.x - viewW() * 0.38);
    if (st.done) endShot();
  }

  function handleEvents(ev) {
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (G.dbg && !G.dbg.impact && (e.type === "break" || e.type === "crack" || e.type === "bounce")) {
        G.dbg.impact = [e.x, e.y];
      }
      if (e.type === "break") {
        G.alive[e.i] = 0;
        burst(e.x, e.y, 14, "clay");
        sfx("break");
        G.shake = Math.min(9, G.shake + 5);
        updateHud();
      } else if (e.type === "crack") {
        G.alive[e.i] -= 1;
        burst(e.x, e.y, 7, "clay");
        sfx("crack");
      } else if (e.type === "bounce") {
        if (e.speed > 120) {
          burst(e.x, e.y, 4, "dust");
          sfx("bounce");
        }
      } else if (e.type === "splash") {
        burst(e.x, e.y, 12, "water");
        sfx("splash");
      }
    }
  }

  function endShot() {
    G.phase = "settle";
    G.settle = 0.55;
    G.camT = clampCam(G.stone.x - viewW() * 0.5);
    var left = 0;
    G.alive.forEach(function (hp) { if (hp > 0) left++; });
    if (left === 0) { G.phase = "won"; G.winAt = 0.7; }
    else if (G.shotsLeft <= 0) { G.phase = "lost"; G.winAt = 0.7; }
  }

  function backToAim() {
    G.phase = "aim";
    G.stone = null;
    G.trail = [];
    G.camT = clampCam(0);
    G.scaleT = aimScale();
    updateHud();
  }

  /* ---------------- particles ---------------- */
  function burst(x, y, n, kind) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * (kind === "water" ? 220 : 180);
      G.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === "dust" ? 30 : 90),
        life: kind === "dust" ? 0.5 : 0.9, max: kind === "dust" ? 0.5 : 0.9,
        kind: kind, size: kind === "clay" ? 4 + Math.random() * 5 : 2 + Math.random() * 3,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12
      });
    }
    if (G.parts.length > 260) G.parts.splice(0, G.parts.length - 260);
  }
  function stepParts(dt) {
    for (var i = G.parts.length - 1; i >= 0; i--) {
      var p = G.parts[i];
      p.life -= dt;
      if (p.life <= 0) { G.parts.splice(i, 1); continue; }
      p.vy += (p.kind === "dust" ? 260 : 1250) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > W.GROUND - 2 && p.kind !== "water") { p.y = W.GROUND - 2; p.vy *= -0.35; p.vx *= 0.6; }
    }
  }

  /* ---------------- drawing ---------------- */
  var stars = [];
  (function () {
    var s = 12345;
    for (var i = 0; i < 60; i++) {
      s = (s * 16807) % 2147483647;
      var x = (s % 1000) / 1000;
      s = (s * 16807) % 2147483647;
      var y = (s % 1000) / 1000;
      s = (s * 16807) % 2147483647;
      stars.push({ x: x, y: y, r: 0.6 + (s % 100) / 220, a: 0.25 + (s % 70) / 100 });
    }
  })();

  var shakeX = 0, shakeY = 0;
  function setWorld() {
    ctx.setTransform(dpr * G.scale, 0, 0, dpr * G.scale,
      (-G.cam * G.scale + shakeX) * dpr, (-camY() * G.scale + shakeY) * dpr);
  }
  function setScreen() { ctx.setTransform(dpr, 0, 0, dpr, shakeX * dpr, shakeY * dpr); }

  function drawSky() {
    setScreen();
    var g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, "#150E19");
    g.addColorStop(0.35, "#2E1A2A");
    g.addColorStop(0.62, "#6B3128");
    g.addColorStop(0.82, "#C56A32");
    g.addColorStop(1, "#E89A48");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);

    /* stars, only up top */
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var sy = st.y * ch * 0.55;
      ctx.globalAlpha = st.a * (0.5 + 0.5 * Math.sin(G.t * 1.4 + i));
      ctx.fillStyle = "#FFF3D8";
      ctx.beginPath();
      ctx.arc(st.x * cw, sy, st.r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* sun */
    var sunY = ch * 0.52, sunX = cw * 0.72;
    var sg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, ch * 0.42);
    sg.addColorStop(0, "rgba(255,214,140,.55)");
    sg.addColorStop(0.35, "rgba(240,150,70,.22)");
    sg.addColorStop(1, "rgba(240,150,70,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "rgba(255,226,170,.92)";
    ctx.beginPath(); ctx.arc(sunX, sunY, Math.min(cw, ch) * 0.075, 0, 6.283); ctx.fill();
  }

  function drawFar() {
    setWorld();
    var horizon = W.GROUND;
    /* pyramid silhouettes, parallax 0.18 */
    var px = -G.cam * 0.82;
    ctx.save();
    ctx.translate(px, 0);
    ctx.fillStyle = "#2A1A25";
    var pyr = [[620, 240], [860, 180], [1060, 130]];
    for (var i = 0; i < pyr.length; i++) {
      var cx = pyr[i][0], h = pyr[i][1];
      ctx.beginPath();
      ctx.moveTo(cx - h * 1.15, horizon - 20);
      ctx.lineTo(cx, horizon - 20 - h);
      ctx.lineTo(cx + h * 1.15, horizon - 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#33202C";
      ctx.beginPath();
      ctx.moveTo(cx, horizon - 20 - h);
      ctx.lineTo(cx + h * 1.15, horizon - 20);
      ctx.lineTo(cx + h * 0.2, horizon - 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2A1A25";
    }
    /* a couple of domes and a minaret, further left */
    ctx.fillStyle = "#2A1A25";
    ctx.beginPath(); ctx.arc(360, horizon - 26, 46, Math.PI, 0); ctx.fill();
    ctx.fillRect(314, horizon - 26, 92, 26);
    ctx.fillRect(500, horizon - 96, 14, 96);
    ctx.beginPath(); ctx.arc(507, horizon - 96, 15, Math.PI, 0); ctx.fill();
    ctx.restore();

    /* palms, parallax 0.45 */
    var tx = -G.cam * 0.55;
    ctx.save();
    ctx.translate(tx, 0);
    var palms = [200, 420, 700, 940, 1180];
    for (var p = 0; p < palms.length; p++) drawPalm(palms[p], horizon - 14, 0.72 + (p % 3) * 0.12);
    ctx.restore();
  }

  function drawPalm(x, baseY, sc) {
    var h = 150 * sc;
    ctx.strokeStyle = "#140F12";
    ctx.fillStyle = "#140F12";
    ctx.lineWidth = 9 * sc;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + 12 * sc, baseY - h * 0.55, x + 26 * sc, baseY - h);
    ctx.stroke();
    var tx = x + 26 * sc, ty = baseY - h;
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI * 0.95 + i * (Math.PI * 0.85 / 6);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * 44 * sc, ty + Math.sin(a) * 40 * sc - 6,
        tx + Math.cos(a) * 62 * sc, ty + Math.sin(a) * 58 * sc + 16 * sc);
      ctx.lineWidth = 5 * sc;
      ctx.stroke();
    }
  }

  function drawGround() {
    setWorld();
    var lvl = G.level;
    var x0 = G.cam - 20, x1 = G.cam + viewW() + 20;
    var bottom = Math.max(W.GROUND + 320, camY() + viewH() + 40);

    /* the far Nile, a thin bright band right under the pyramids */
    var rg = ctx.createLinearGradient(0, W.GROUND - 34, 0, W.GROUND);
    rg.addColorStop(0, "rgba(20,60,74,0)");
    rg.addColorStop(0.45, "rgba(46,110,120,.75)");
    rg.addColorStop(1, "rgba(120,180,180,.55)");
    ctx.fillStyle = rg;
    ctx.fillRect(x0, W.GROUND - 34, x1 - x0, 34);
    ctx.fillStyle = "rgba(255,206,140,.20)";
    ctx.fillRect(cw * 0.55 - G.cam * 0.9, W.GROUND - 20, 120, 6);

    /* the river first, so the ground can cut holes in it */
    ctx.fillStyle = "#0E2A34";
    ctx.fillRect(x0, W.GROUND, x1 - x0, bottom - W.GROUND);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, W.GROUND, x1 - x0, bottom - W.GROUND);
    ctx.clip();
    for (var r = 0; r < 7; r++) {
      ctx.strokeStyle = "rgba(120,200,220," + (0.05 + r * 0.012) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath();
      var yy = W.GROUND + 16 + r * 26;
      for (var xx = x0; xx < x1; xx += 40) {
        ctx.lineTo(xx, yy + Math.sin((xx + G.t * 40 + r * 60) / 46) * 3.4);
      }
      ctx.stroke();
    }
    ctx.restore();

    /* earth, with gaps cut for the river */
    var segs = [[x0, x1]];
    (lvl.gaps || []).forEach(function (g) {
      var out = [];
      segs.forEach(function (s) {
        if (g[1] <= s[0] || g[0] >= s[1]) { out.push(s); return; }
        if (g[0] > s[0]) out.push([s[0], g[0]]);
        if (g[1] < s[1]) out.push([g[1], s[1]]);
      });
      segs = out;
    });
    segs.forEach(function (s) {
      var w = s[1] - s[0];
      if (w <= 0) return;
      var g = ctx.createLinearGradient(0, W.GROUND, 0, bottom);
      g.addColorStop(0, "#5A3620");
      g.addColorStop(0.10, "#3A2317");
      g.addColorStop(0.45, "#241610");
      g.addColorStop(1, "#120B0A");
      ctx.fillStyle = g;
      ctx.fillRect(s[0], W.GROUND, w, bottom - W.GROUND);
      ctx.fillStyle = "#6B4326";
      ctx.fillRect(s[0], W.GROUND - 3, w, 4);
      /* bank edges on gap sides */
    });
    (lvl.gaps || []).forEach(function (g) {
      ctx.fillStyle = "#3A2418";
      ctx.fillRect(g[0] - 7, W.GROUND - 3, 7, 40);
      ctx.fillRect(g[1], W.GROUND - 3, 7, 40);
    });

    /* dry grass along the bank */
    var gs = 31;
    for (var gi = 0; gi < 70; gi++) {
      gs = (gs * 16807) % 2147483647;
      var gx = (gs / 2147483647) * (x1 - x0) + x0;
      gs = (gs * 16807) % 2147483647;
      var gh = 7 + (gs % 12);
      var skipG = false;
      (lvl.gaps || []).forEach(function (g) { if (gx > g[0] - 6 && gx < g[1] + 6) skipG = true; });
      if (skipG) continue;
      ctx.strokeStyle = "rgba(120,96,58,.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, W.GROUND + 1);
      ctx.quadraticCurveTo(gx + (gi % 3 - 1) * 4, W.GROUND - gh * 0.6, gx + (gi % 5 - 2) * 3, W.GROUND - gh);
      ctx.stroke();
    }

    /* pebbles and reeds */
    var seed = 7;
    for (var i = 0; i < 90; i++) {
      seed = (seed * 16807) % 2147483647;
      var px = (seed / 2147483647) * (x1 - x0) + x0;
      seed = (seed * 16807) % 2147483647;
      var py = W.GROUND + 10 + (seed / 2147483647) * 90;
      var skip = false;
      (lvl.gaps || []).forEach(function (g) { if (px > g[0] - 8 && px < g[1] + 8) skip = true; });
      if (skip) continue;
      ctx.fillStyle = "rgba(227,168,87,.10)";
      ctx.fillRect(px, py, 4, 3);
    }
  }

  function drawBlocks() {
    var lvl = G.level;
    (lvl.blocks || []).forEach(function (b) {
      var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, "#9A6636");
      g.addColorStop(0.5, "#7A4E2A");
      g.addColorStop(1, "#5C3A20");
      ctx.fillStyle = g;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "rgba(20,10,6,.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      ctx.fillStyle = "rgba(255,220,170,.16)";
      ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 3);
      /* mud-brick courses */
      ctx.strokeStyle = "rgba(30,16,10,.30)";
      ctx.lineWidth = 1.5;
      var rowH = 24, i = 0;
      for (var y = b.y + rowH; y < b.y + b.h; y += rowH) {
        ctx.beginPath(); ctx.moveTo(b.x + 2, y); ctx.lineTo(b.x + b.w - 2, y); ctx.stroke();
        var off = (i++ % 2) ? 14 : 0;
        for (var x = b.x + off + 18; x < b.x + b.w - 4; x += 28) {
          ctx.beginPath(); ctx.moveTo(x, y - rowH); ctx.lineTo(x, y); ctx.stroke();
        }
      }
    });
  }

  function drawJar(x, y, r, hp, maxHp, kind) {
    ctx.save();
    ctx.translate(x, y);
    var body = kind === "zir" ? r * 1.06 : r;
    /* shadow */
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.beginPath(); ctx.ellipse(0, body * 0.96, body * 0.86, body * 0.20, 0, 0, 6.283); ctx.fill();

    /* body: a clay water jar */
    var g = ctx.createLinearGradient(-body, -body, body, body);
    g.addColorStop(0, "#E2A167");
    g.addColorStop(0.45, "#C4794A");
    g.addColorStop(1, "#8A4A2A");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-body * 0.30, -body * 0.92);           /* neck left */
    ctx.bezierCurveTo(-body * 0.34, -body * 0.55, -body * 1.02, -body * 0.42, -body * 0.96, body * 0.22);
    ctx.bezierCurveTo(-body * 0.90, body * 0.82, -body * 0.42, body * 0.98, 0, body * 0.98);
    ctx.bezierCurveTo(body * 0.42, body * 0.98, body * 0.90, body * 0.82, body * 0.96, body * 0.22);
    ctx.bezierCurveTo(body * 1.02, -body * 0.42, body * 0.34, -body * 0.55, body * 0.30, -body * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(60,26,12,.45)";
    ctx.lineWidth = Math.max(1.4, r * 0.055);
    ctx.stroke();

    /* rim */
    ctx.fillStyle = "#7A3F22";
    ctx.beginPath();
    ctx.ellipse(0, -body * 0.92, body * 0.34, body * 0.12, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = "#2A1208";
    ctx.beginPath();
    ctx.ellipse(0, -body * 0.94, body * 0.24, body * 0.08, 0, 0, 6.283);
    ctx.fill();

    /* gold band */
    ctx.strokeStyle = "rgba(227,168,87,.9)";
    ctx.lineWidth = Math.max(2, r * 0.11);
    ctx.beginPath();
    ctx.ellipse(0, body * 0.16, body * 0.80, body * 0.16, 0, 0, Math.PI);
    ctx.stroke();

    /* highlight */
    ctx.fillStyle = "rgba(255,236,205,.30)";
    ctx.beginPath();
    ctx.ellipse(-body * 0.42, -body * 0.30, body * 0.15, body * 0.34, -0.3, 0, 6.283);
    ctx.fill();

    if (hp < maxHp) {
      ctx.strokeStyle = "rgba(35,14,6,.75)";
      ctx.lineWidth = Math.max(1.6, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(-body * 0.1, -body * 0.55);
      ctx.lineTo(body * 0.16, -body * 0.12);
      ctx.lineTo(-body * 0.14, body * 0.24);
      ctx.lineTo(body * 0.2, body * 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSling() {
    var ax = W.AX, ay = W.AY;
    var stoneX = ax, stoneY = ay - 46;
    var pulled = false;
    if (G.aim && G.phase === "aim") {
      stoneX = ax + G.aim.dx / G.scale;
      stoneY = ay + G.aim.dy / G.scale;
      pulled = true;
    }
    var tipL = [ax - 26, ay - 62], tipR = [ax + 26, ay - 62];

    ctx.fillStyle = "rgba(0,0,0,.30)";
    ctx.beginPath(); ctx.ellipse(ax + 4, W.GROUND + 4, 34, 9, 0, 0, 6.283); ctx.fill();

    if (pulled) {
      ctx.strokeStyle = "#3A2016";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tipL[0], tipL[1]); ctx.lineTo(stoneX, stoneY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tipR[0], tipR[1]); ctx.lineTo(stoneX, stoneY); ctx.stroke();
      ctx.lineCap = "butt";
    }

    ctx.lineCap = "round";
    ctx.strokeStyle = "#6B4426";
    ctx.lineWidth = 19;
    ctx.beginPath(); ctx.moveTo(ax, ay + 92); ctx.lineTo(ax, ay + 12); ctx.stroke();
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(ax, ay + 16); ctx.lineTo(tipL[0], tipL[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax, ay + 16); ctx.lineTo(tipR[0], tipR[1]); ctx.stroke();
    ctx.strokeStyle = "rgba(255,214,160,.20)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ax - 4, ay + 86); ctx.lineTo(ax - 4, ay + 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax - 2, ay + 12); ctx.lineTo(tipL[0] + 5, tipL[1] + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 2, ay + 12); ctx.lineTo(tipR[0] - 5, tipR[1] + 8); ctx.stroke();
    ctx.strokeStyle = "#4A2A18";
    ctx.lineWidth = 21;
    ctx.beginPath(); ctx.moveTo(ax, ay + 26); ctx.lineTo(ax, ay + 44); ctx.stroke();
    ctx.lineCap = "butt";

    if (G.phase === "aim") {
      ctx.fillStyle = "#5A3020";
      ctx.beginPath(); ctx.ellipse(stoneX, stoneY + 2, W.R * 1.15, W.R * 0.95, 0, 0, 6.283); ctx.fill();
      drawStone(stoneX, stoneY, 0);
    }
  }

  function drawStone(x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    var r = W.R;
    var g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.2, 0, 0, r);
    g.addColorStop(0, "#E8DFC6");
    g.addColorStop(0.55, "#C6B99A");
    g.addColorStop(1, "#8A7C60");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "rgba(50,38,24,.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(90,74,50,.35)";
    ctx.beginPath(); ctx.arc(r * 0.3, r * 0.25, r * 0.16, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(-r * 0.25, r * 0.5, r * 0.11, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function drawPreview() {
    if (!G.preview || !G.preview.path) return;
    var path = G.preview.path;
    ctx.save();
    for (var i = 1; i < path.length; i += 2) {
      var a = 1 - i / path.length * 0.75;
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = "#FFE0AE";
      ctx.beginPath();
      ctx.arc(path[i][0], path[i][1], 3.2, 0, 6.283);
      ctx.fill();
    }
    var last = path[path.length - 1];
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "#FFE0AE";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(last[0], last[1], 9, 0, 6.283); ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(last[0], last[1], 4, 0, 6.283); ctx.fillStyle = "#FFE0AE"; ctx.fill();
    ctx.restore();
  }

  function drawParts() {
    for (var i = 0; i < G.parts.length; i++) {
      var p = G.parts[i];
      var a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      if (p.kind === "clay") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = "#C4794A";
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
        ctx.restore();
      } else if (p.kind === "water") {
        ctx.fillStyle = "#7FD3E8";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
      } else {
        ctx.fillStyle = "rgba(200,170,130,.8)";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    drawSky();
    drawFar();
    setWorld();
    drawGround();
    drawBlocks();

    /* targets */
    var tgs = P.levelTargets(G.level);
    for (var i = 0; i < tgs.length; i++) {
      var tg = tgs[i];
      if (G.alive[i] <= 0) continue;
      var pos = (G.phase === "fly" && G.stone) ? P.targetAt(tg, G.stone.t) : P.targetAt(tg, 0);
      drawJar(pos.x, pos.y, tg.r, G.alive[i], tg.hp, tg.kind);
    }

    drawSling();
    drawPreview();

    /* live stone + trail */
    if (G.stone && (G.phase === "fly" || G.phase === "settle" || G.phase === "won" || G.phase === "lost")) {
      ctx.globalAlpha = 0.35;
      for (var k = 0; k < G.trail.length; k++) {
        var q = G.trail[k];
        ctx.fillStyle = "#FFE0AE";
        ctx.beginPath(); ctx.arc(q[0], q[1], 2.4 + k * 0.12, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawStone(G.stone.x, G.stone.y, G.stone.x * 0.05);
    }
    drawParts();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---------------- loop ---------------- */
  var raf = 0, lastT = 0, running = false;
  function startLoop() {
    if (running) return;
    running = true;
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    tick(dt);
    render();
    raf = requestAnimationFrame(frame);
  }

  function tick(dt) {
    G.t += dt;
    if (G.phase === "fly") {
      stepShot(dt);
    } else if (G.phase === "settle") {
      stepParts(dt);
      G.settle -= dt;
      if (G.settle <= 0) backToAim();
    } else if (G.phase === "won" || G.phase === "lost") {
      stepParts(dt);
      G.winAt -= dt;
      if (G.winAt <= 0 && !G.shown) { G.shown = true; showResult(); }
    } else if (G.phase === "aim") {
      stepParts(dt);
      G.camT = clampCam(0);
      G.scaleT = aimScale();
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);

    /* camera easing */
    var k = 1 - Math.pow(0.0015, dt);
    G.cam += (G.camT - G.cam) * k;
    G.scale += (G.scaleT - G.scale) * k;
    if (G.phase !== "won" && G.phase !== "lost") G.shown = false;
  }

  function render() {
    if (G.shake > 0.2) {
      shakeX = (Math.random() - 0.5) * G.shake;
      shakeY = (Math.random() - 0.5) * G.shake;
    } else { shakeX = 0; shakeY = 0; }
    setScreen();
    ctx.clearRect(0, 0, cw, ch);
    draw();
  }

  /* ---------------- overlay ---------------- */
  function hideOverlay() {
    el.overlay.classList.remove("is-on");
    el.overlay.setAttribute("aria-hidden", "true");
  }
  function showResult() {
    var won = G.phase === "won";
    var stars = 0;
    if (won) {
      var used = G.shotsUsed, par = G.level.par;
      stars = used <= par ? 3 : used <= par + 1 ? 2 : 1;
      if (stars > starsFor(G.level.n)) prog.s[G.level.n] = stars;
      else if (!prog.s[G.level.n]) prog.s[G.level.n] = stars;
      save();
      sfx("win");
    } else {
      sfx("lose");
    }
    el.ovStars.innerHTML = won ? "<i></i><i></i><i></i>" : "";
    if (won) {
      var boxes = el.ovStars.querySelectorAll("i");
      for (var i = 0; i < boxes.length; i++) if (i < stars) boxes[i].className = "on";
      /* the pop-in is decoration: once it has played, drop it so the stars
         always rest in their final look */
      setTimeout(function () {
        for (var k = 0; k < boxes.length; k++) boxes[k].style.animation = "none";
      }, 620);
    }
    el.ovTitle.textContent = won ? t("win") : t("lose");
    el.ovSub.textContent = won ? t("winSub") : t("loseSub");
    el.ovStats.innerHTML = won
      ? '<div class="ov-stat"><b>' + G.shotsUsed + '</b><span>' + t("shotsUsed") + '</span></div>' +
        '<div class="ov-stat"><b>' + G.level.par + '</b><span>' + t("par") + '</span></div>'
      : "";
    el.ovActions.innerHTML = "";
    if (won && G.idx + 1 < LEVELS.length) {
      addBtn(t("next"), "btn-solid", function () { startLevel(G.idx + 1); });
    }
    addBtn(won ? t("again") : t("again"), won ? "btn-ghost" : "btn-solid", function () { startLevel(G.idx); });
    addBtn(t("back"), "btn-ghost", function () { showMap(); });
    el.overlay.classList.add("is-on");
    el.overlay.setAttribute("aria-hidden", "false");
    renderMapStats();
  }
  function addBtn(label, cls, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn " + cls;
    b.textContent = label;
    b.addEventListener("click", fn);
    el.ovActions.appendChild(b);
  }

  function showHelp() {
    el.ovStars.innerHTML = "";
    el.ovTitle.textContent = t("helpTitle");
    el.ovSub.textContent = "";
    el.ovStats.innerHTML = "";
    el.ovActions.innerHTML = "";
    var card = el.overlay.querySelector(".ov-card");
    var old = card.querySelector(".help-list");
    if (old) old.remove();
    var list = document.createElement("div");
    list.className = "help-list";
    ["h1", "h2", "h3", "h4", "h5"].forEach(function (k) {
      var row = document.createElement("div");
      row.className = "help-row";
      row.innerHTML = '<span class="help-txt">' + t(k) + '</span>';
      list.appendChild(row);
    });
    card.insertBefore(list, el.ovActions);
    addBtn(t("ok"), "btn-solid", function () {
      hideOverlay();
      var l = el.overlay.querySelector(".help-list");
      if (l) l.remove();
    });
    el.overlay.classList.add("is-on");
    el.overlay.setAttribute("aria-hidden", "false");
  }

  /* ---------------- wiring ---------------- */
  el.cv.addEventListener("pointerdown", onDown);
  el.cv.addEventListener("pointermove", onMove);
  el.cv.addEventListener("pointerup", onUp);
  el.cv.addEventListener("pointercancel", function () { drag = null; G.aim = null; G.preview = null; el.aimRead.classList.remove("is-on"); });
  el.cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  el.langBtn.addEventListener("click", function () {
    prog.lang = prog.lang === "en" ? "ar" : "en";
    save(); applyLang();
    if (G.phase === "aim") el.stageHint.textContent = t("dragHint");
  });
  el.soundBtn.addEventListener("click", function () {
    prog.muted = !prog.muted;
    document.body.classList.toggle("is-muted", prog.muted);
    el.soundBtn.setAttribute("aria-pressed", String(!prog.muted));
    save();
    if (!prog.muted) sfx("bounce");
  });
  el.restartBtn.addEventListener("click", function () { if (G.level) startLevel(G.idx); });
  el.mapBtn.addEventListener("click", showMap);
  el.helpBtn.addEventListener("click", showHelp);
  window.addEventListener("resize", function () { resize(); });
  window.addEventListener("orientationchange", function () { setTimeout(resize, 250); });
  if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(el.stage);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopLoop();
    else if (!el.gameScreen.hidden) { lastT = performance.now(); startLoop(); }
  });

  /* ---------------- boot ---------------- */
  load();
  document.body.classList.toggle("is-muted", prog.muted);
  el.soundBtn.setAttribute("aria-pressed", String(!prog.muted));
  el.brandLogo.innerHTML = B.logo || "";
  el.mapLogo.innerHTML = B.logo || "";
  applyLang();
  buildMap();
  showMap();

  /* small hook so the level select and tests can read state */
  window.MAKALEE_GAME = {
    state: G,
    levels: LEVELS,
    start: startLevel,
    progress: prog,
    physics: P
  };
})();
