/* طاولة (TAULA) — shell: store, numerals, sound, overlays, routing. */
window.TAULA = (function () {
  "use strict";

  var B = window.TAULA_BRAND;
  var STORE_KEY = "taula.v1";
  var AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

  var mods = {};
  var current = "menu";
  var state = null;

  function num(n) {
    return String(n).replace(/\d/g, function (d) { return AR[+d]; });
  }

  function $(id) { return document.getElementById(id); }

  /* ---------------- store ---------------- */
  function blank() {
    return {
      v: 1,
      muted: false,
      mode: "ai",
      dom: { won: 0, lost: 0, best: 0, saved: null },
      ladder: { dom: 1, bg: 1 },
      tier: { dom: 1, bg: 1 },
      bg: { won: 0, lost: 0, gammons: 0, saved: null, prefs: { target: 5, start: "normal" } }
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blank();
      var o = JSON.parse(raw);
      var base = blank();
      if (!o || typeof o !== "object") return base;
      base.muted = !!o.muted;
      base.mode = o.mode === "friend" ? "friend" : "ai";
      if (o.ladder && typeof o.ladder === "object") {
        base.ladder.dom = Math.min(5, Math.max(1, +o.ladder.dom || 1));
        base.ladder.bg = Math.min(5, Math.max(1, +o.ladder.bg || 1));
      }
      if (o.tier && typeof o.tier === "object") {
        base.tier.dom = Math.min(5, Math.max(1, +o.tier.dom || 1));
        base.tier.bg = Math.min(5, Math.max(1, +o.tier.bg || 1));
      }
      if (o.dom && typeof o.dom === "object") {
        base.dom.won = +o.dom.won || 0;
        base.dom.lost = +o.dom.lost || 0;
        base.dom.best = +o.dom.best || 0;
        base.dom.saved = o.dom.saved || null;
      }
      if (o.bg && typeof o.bg === "object") {
        base.bg.won = +o.bg.won || 0;
        base.bg.lost = +o.bg.lost || 0;
        base.bg.gammons = +o.bg.gammons || 0;
        base.bg.saved = o.bg.saved || null;
      }
      return base;
    } catch (e) { return blank(); }
  }

  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------------- sound ---------------- */
  var ac = null;
  function audio() {
    if (state && state.muted) return null;
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ac = new C(); } catch (e) { return null; }
    }
    if (ac.state === "suspended") { try { ac.resume(); } catch (e) {} }
    return ac;
  }

  function beep(type, freq, dur, vol, slide) {
    var c = audio();
    if (!c) return;
    try {
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }

  function sfx(name) {
    if (state && state.muted) return;
    if (name === "tap") beep("triangle", 520, 0.06, 0.045);
    else if (name === "place") { beep("square", 320, 0.07, 0.035, 240); }
    else if (name === "tick") { beep("triangle", 720, 0.05, 0.035); }
    else if (name === "dice") { beep("square", 240, 0.05, 0.03, 170); setTimeout(function () { beep("square", 300, 0.05, 0.028, 200); }, 70); }
    else if (name === "bad") { beep("sawtooth", 190, 0.14, 0.035, 120); }
    else if (name === "hit") { beep("square", 200, 0.13, 0.05, 90); }
    else if (name === "clack") {
      beep("square", 175, 0.09, 0.05, 110);
      setTimeout(function () { beep("square", 148, 0.07, 0.032, 96); }, 58);
    }
    else if (name === "good") { beep("triangle", 560, 0.1, 0.05); setTimeout(function () { beep("triangle", 760, 0.14, 0.05); }, 90); }
    else if (name === "win") {
      beep("triangle", 523, 0.13, 0.06); setTimeout(function () { beep("triangle", 659, 0.13, 0.06); }, 110);
      setTimeout(function () { beep("triangle", 784, 0.2, 0.06); }, 220);
    } else if (name === "lose") {
      beep("sine", 330, 0.18, 0.05); setTimeout(function () { beep("sine", 247, 0.26, 0.05); }, 150);
    }
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-in");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-in"); }, 1900);
  }

  /* ---------------- overlay ---------------- */
  function overlay(opt) {
    var ov = $("overlay"), body = $("ovBody"), x = $("ovClose");
    var html = "";
    if (opt.title) html += '<h2 class="ov-title" id="ovTitle">' + opt.title + "</h2>";
    if (opt.sub) html += '<p class="ov-sub">' + opt.sub + "</p>";
    if (opt.html) html += '<div class="ov-html">' + opt.html + "</div>";
    if (opt.stats && opt.stats.length) {
      html += '<div class="ov-stats">';
      opt.stats.forEach(function (s) {
        html += '<div class="ov-stat"><b>' + s.v + "</b><span>" + s.k + "</span></div>";
      });
      html += "</div>";
    }
    if (opt.actions && opt.actions.length) {
      html += '<div class="ov-actions">';
      opt.actions.forEach(function (a, i) {
        html += '<button class="btn ' + (a.cls || "btn-ghost") + '" data-i="' + i + '" type="button">' + a.label + "</button>";
      });
      html += "</div>";
    }
    body.innerHTML = html;
    if (opt.actions) {
      body.querySelectorAll(".ov-actions .btn").forEach(function (b) {
        b.addEventListener("click", function () {
          var a = opt.actions[+b.getAttribute("data-i")];
          if (a.keep) { sfx("tap"); a.fn && a.fn(); }
          else { closeOverlay(); sfx("tap"); a.fn && a.fn(); }
        });
      });
    }
    x.hidden = opt.closable === false;
    x.onclick = closeOverlay;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add("is-in"); });
  }

  function closeOverlay() {
    var ov = $("overlay");
    if (!ov || ov.hidden) return;
    ov.classList.remove("is-in");
    setTimeout(function () { ov.hidden = true; }, 180);
  }

  function overlayOpen() { var ov = $("overlay"); return !!ov && !ov.hidden; }

  /* ---------------- routing ---------------- */
  function show(name) {
    ["menuScreen", "domScreen", "bgScreen"].forEach(function (id) {
      var el = $(id);
      if (el) el.hidden = true;
    });
    var map = { menu: "menuScreen", dom: "domScreen", bg: "bgScreen" };
    var target = $(map[name]);
    if (target) target.hidden = false;
    current = name;
    document.body.setAttribute("data-screen", name);
    window.scrollTo(0, 0);
  }

  function openGame(key) {
    var m = mods[key];
    if (!m) return;
    closeOverlay();
    show(key);
    m.open();
  }

  function register(key, mod) { mods[key] = mod; }

  function goMenu() {
    closeOverlay();
    ["dom", "bg"].forEach(function (k) { if (mods[k] && mods[k].pause) mods[k].pause(); });
    show("menu");
    renderMenu();
  }

  /* ---------------- menu ---------------- */
  function recText(rec, withGammon) {
    var s = "فوز " + num(rec.won) + " · خسارة " + num(rec.lost);
    if (withGammon && rec.gammons) s += " · جيم " + num(rec.gammons);
    return s;
  }

  function mode() { return state.mode === "friend" ? "friend" : "ai"; }

  /* ---------------- إعدادات الماتش (طول الماتش والبداية) ---------------- */
  function bgPrefs() {
    var p = state.bg.prefs || {};
    return {
      target: p.target === 10 ? 10 : 5,
      start: p.start === "bar" || p.start === "behind" ? p.start : "normal"
    };
  }

  function setBgPref(k, v) {
    var p = bgPrefs();
    p[k] = v;
    state.bg.prefs = p;
    persist();
    renderBgPrefs();
    sfx("tap");
  }

  function renderBgPrefs() {
    var p = bgPrefs();
    var rows = [
      { attr: "data-target", cur: String(p.target) },
      { attr: "data-start", cur: p.start }
    ];
    rows.forEach(function (r) {
      var list = document.querySelectorAll("#bgPrefs [" + r.attr + "]");
      for (var i = 0; i < list.length; i++) {
        var on = list[i].getAttribute(r.attr) === r.cur;
        list[i].classList.toggle("is-on", on);
        list[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    });
  }

  function wireBgPrefs() {
    var box = document.getElementById("bgPrefs");
    if (!box) return;
    box.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-target],[data-start]") : null;
      if (!t) return;
      var tg = t.getAttribute("data-target");
      if (tg) { setBgPref("target", +tg); return; }
      var st = t.getAttribute("data-start");
      if (st) setBgPref("start", st);
    });
  }

  /* ---------------- المسيرة: خمس درجات لكل لعبة ---------------- */
  var LADDER = {
    dom: [
      { target: 51, name: "البداية" },
      { target: 76, name: "نص الطريق" },
      { target: 101, name: "الماتش الكامل" },
      { target: 126, name: "ماتش طويل" },
      { target: 151, name: "الطاولة الكبيرة" }
    ],
    bg: [
      { target: 3, start: "normal", name: "البداية" },
      { target: 5, start: "normal", name: "خمس نقط" },
      { target: 5, start: "bar", name: "ابدأ من البار" },
      { target: 7, start: "bar", name: "سبع نقط" },
      { target: 10, start: "behind", name: "متأخر من الأول" }
    ]
  };

  function tierOf(key) {
    var t = (state.tier && state.tier[key]) || 1;
    return Math.min(5, Math.max(1, t));
  }
  function unlocked(key) {
    return Math.min(5, Math.max(1, (state.ladder && state.ladder[key]) || 1));
  }
  function tierDef(key) {
    var list = LADDER[key] || LADDER.dom;
    return list[tierOf(key) - 1] || list[0];
  }
  function tierTarget(key) { return tierDef(key).target; }

  function setTier(key, n) {
    n = Math.min(5, Math.max(1, n | 0));
    if (n > unlocked(key)) return false;
    state.tier[key] = n;
    persist();
    renderLadder();
    return true;
  }

  function applyTier(key) {
    var d = tierDef(key);
    if (key === "bg") {
      state.bg.prefs = { target: d.target, start: d.start };
      persist();
    }
    return d;
  }

  function tierWin(key) {
    var u = unlocked(key);
    if (tierOf(key) !== u || u >= 5) return;
    state.ladder[key] = u + 1;
    state.tier[key] = u + 1;
    persist();
    renderLadder();
    toast("فتحت الدرجة الجديدة: " + (LADDER[key][u] || {}).name);
  }

  function renderLadder() {
    ["dom", "bg"].forEach(function (key) {
      var box = $("ladder" + (key === "dom" ? "Dom" : "Bg"));
      if (!box) return;
      var u = unlocked(key), cur = tierOf(key), list = LADDER[key];
      var html = "";
      for (var i = 0; i < list.length; i++) {
        var n = i + 1, cls = "tier";
        if (n > u) cls += " is-locked";
        if (n === cur) cls += " is-on";
        if (n < u) cls += " is-done";
        html += '<button class="' + cls + '" type="button" data-tier="' + n + '" data-game="' + key + '"' +
          (n > u ? ' disabled aria-disabled="true"' : '') +
          ' aria-label="' + list[i].name + '">' + (n > u ? "&#128274;" : num(n)) + "</button>";
      }
      box.innerHTML = html;
    });
  }

  function renderMenu() {
    var a = $("modeAi"), f = $("modeFriend");
    if (a && f) {
      var fr = mode() === "friend";
      a.classList.toggle("is-on", !fr);
      f.classList.toggle("is-on", fr);
      a.setAttribute("aria-pressed", fr ? "false" : "true");
      f.setAttribute("aria-pressed", fr ? "true" : "false");
    }
    $("recDom").textContent = recText(state.dom, false);
    $("recBg").textContent = recText(state.bg, true);
    renderBgPrefs();
    renderLadder();
    var r1 = $("resDom"), r2 = $("resBg");
    var d = state.dom.saved, b = state.bg.saved;
    if (d && d.phase !== "matchOver") {
      r1.hidden = false;
      r1.textContent = "فيه جولة ناقصة · " + num(d.scoreMe) + " - " + num(d.scoreAi) + " · كمّل";
    } else { r1.hidden = true; }
    if (b && b.phase !== "over") {
      r2.hidden = false;
      r2.textContent = "فيه لعبة ناقصة · " + num(b.scoreMe) + " - " + num(b.scoreAi) + " · كمّل";
    } else { r2.hidden = true; }
  }

  /* ---------------- help ---------------- */
  var HELP = {
    menu: {
      title: "طاولة",
      sub: "لعبتين على نفس الصفحة، ضد الكمبيوتر أو مع صديق على نفس الموبايل. اختار اللي تحبه، وكل لعبة بتحفظ حالتها لوحدها: تقفل الصفحة وترجع تكمل من نفس المكان.",
      html:
        '<ul class="ov-list">' +
        "<li><b>دومينو</b> — قواعد مصرية: ٢٨ حجر، ٧ في إيدك، أعلى دوبل يبدأ، والماتش لـ ١٠١.</li>" +
        "<li><b>طاولة زهر</b> — ١٥ حجر لكل واحد، أكل ورجوع من البار وطلوع من البيت، والجيم بيساوي نقطتين.</li>" +
        "</ul>" +
        '<p class="ov-note">الكمبيوتر بيلعب بقواعد اللعبة كاملة، مش بيساعد نفسه ولا بيغش.</p>'
    },
    dom: {
      title: "قواعد الدومينو",
      sub: "زي اللي بتتلعب في القهوة.",
      html:
        '<ul class="ov-list">' +
        "<li>٢٨ حجر (دوبل ستة). كل واحد بياخد ٧ أحجار، ومفيش سحب من النص.</li>" +
        "<li>اللي معاه أعلى دوبل بيبدأ وبيحط الدوبل في النص. لو مفيش دوبل عند حد، اللي معاه أعلى حجر يبدأ بيه.</li>" +
        "<li>بعد كده كل واحد بيحط حجر على طرف من الأطراف، بشرط إن الرقم يطابق. الدوبل بتتحط عادي زي أي حجر.</li>" +
        "<li>لو مفيش حجر راكب، بتعمل <b>باص</b> والدور بيروح للخصم.</li>" +
        "<li>اللي يخلص أحجاره الأول يكسب الجولة وياخد مجموع نقط اللي فضلت في إيد الخصم.</li>" +
        "<li>لو الجولة اتقفلت (الاتنين باص)، اللي نقطه أقل يكسب الجولة وياخد نقط الخصم.</li>" +
        "<li>أول واحد يوصل <b>١٠١</b> نقطة يكسب الماتش.</li>" +
        "</ul>"
    },
    bg: {
      title: "قواعد طاولة الزهر",
      sub: "القواعد الكاملة: حركة، أكل، رجوع من البار، وطلوع.",
      html:
        '<ul class="ov-list">' +
        "<li>كل واحد ١٥ حجر. إنت بتحرك من فوق لتحت في اتجاه بيتك (الربع اليمين تحت)، والكمبيوتر بيمشي في الاتجاه المعاكس.</li>" +
        "<li>الزهر بيرمي رقمين. الدوبل (٦-٦ مثلاً) بتديك الحركة ٤ مرات.</li>" +
        "<li>لازم تلعب الرقمين لو ينفع. لو ينفع واحد بس، لازم تلعب الأكبر.</li>" +
        "<li>نقطة فيها حجرين للخصم مسدودة. لو فيها حجر واحد وانت دخلت عليها، الحجر بيتأكل ويروح البار.</li>" +
        "<li>اللي عنده حجر في البار لازم يرجع الأول في بيت الخصم، وبعد كده يكمل عادي.</li>" +
        "<li>الطلوع بس لما الـ ١٥ حجر كلهم يبقوا في بيتك. لو الرقم أكبر من أبعد حجر عندك، بتطلع من أبعد حجر.</li>" +
        "<li>أول واحد يطلّع كل أحجاره يكسب. لو الخصم مطلّعش ولا حجر = <b>جيم</b> بنقطتين، ولو لسه في البار أو في بيتك = <b>باك جيم</b> بـ ٣ نقط.</li>" +
        "<li>الماتش لـ <b>٥</b> نقط.</li>" +
        "</ul>" +
        '<p class="ov-note">دوس على حجر عندك، والنقط اللي ينفع تروحها بتنوّر. دوس على «رجّع» لو عايز تلغي حركة في دورك.</p>'
    }
  };

  function help() {
    var k = current;
    if (overlayOpen()) { closeOverlay(); return; }
    overlay(HELP[k] || HELP.menu);
  }

  /* ---------------- sound toggle ---------------- */
  function applySound() {
    document.body.classList.toggle("is-muted", !!state.muted);
    var b = $("soundBtn");
    if (b) b.setAttribute("aria-pressed", state.muted ? "false" : "true");
  }

  /* ---------------- boot ---------------- */
  function boot() {
    state = load();

    var lg = $("brandLogo");
    if (lg) lg.innerHTML = B.logo;
    var ml = $("menuLogo");
    if (ml) ml.innerHTML = B.logo;

    $("soundBtn").addEventListener("click", function () {
      state.muted = !state.muted;
      persist();
      applySound();
      if (!state.muted) sfx("tap");
      toast(state.muted ? "الصوت مقفول" : "الصوت شغال");
    });

    $("modeAi").addEventListener("click", function () {
      if (mode() === "ai") return;
      state.mode = "ai"; persist(); sfx("tap"); renderMenu();
    });
    $("modeFriend").addEventListener("click", function () {
      if (mode() === "friend") return;
      state.mode = "friend"; persist(); sfx("tap"); renderMenu();
    });

    $("helpBtn").addEventListener("click", help);
    document.querySelector(".menu-cards").addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tier]") : null;
      if (!t) return;
      e.stopPropagation();
      var key = t.getAttribute("data-game"), n = +t.getAttribute("data-tier");
      if (!setTier(key, n)) { sfx("lose"); return; }
      sfx("tap");
      applyTier(key);
      openGame(key);
    });
    $("cardDom").addEventListener("click", function () { sfx("tap"); openGame("dom"); });
    $("cardBg").addEventListener("click", function () { sfx("tap"); openGame("bg"); });

    var ov = $("overlay");
    ov.addEventListener("click", function (e) { if (e.target === ov) closeOverlay(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlayOpen()) closeOverlay();
    });

    applySound();
    wireBgPrefs();
    renderMenu();
    show("menu");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  return {
    num: num, sfx: sfx, mode: mode, toast: toast, overlay: overlay, closeOverlay: closeOverlay,
    overlayOpen: overlayOpen, show: show, goMenu: goMenu, renderMenu: renderMenu,
    register: register, persist: persist,
    tierTarget: tierTarget, tierWin: tierWin, applyTier: applyTier, tier: tierOf, ladderUnlocked: unlocked,
    get state() { return state; },
    save: function () { persist(); }
  };
})();
