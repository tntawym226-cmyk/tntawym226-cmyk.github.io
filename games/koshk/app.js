/* كشك (KOSHK) — screens, playback and saving. The rules all live in sim.js;
   this file only shows them and never recomputes money on its own. */
(function () {
  "use strict";

  var D = window.KOSHK_DATA, S = window.KOSHK_SIM, B = window.KOSHK_BRAND, ST = window.KOSHK_STREET;
  var P = S.P;
  var KEY = "tantawe.koshk.v1", BEST = "tantawe.koshk.best", KEY_NAME = "tantawe.koshk.name";
  var savedSpeed = 1;
  try { savedSpeed = +(localStorage.getItem("tantawe.koshk.speed") || 1); } catch (e) {}
  if ([0, 1, 2].indexOf(savedSpeed) < 0) savedSpeed = 1;
  var st = null, speed = savedSpeed, runDays = 1, running = false, order = {}, tab = "market", lastBuy = null;
  var DAY_MS = 7000, lastRes = null;

  function $(id) { return document.getElementById(id); }
  /* western digits: the arabic-indic ones are too easy to confuse at 15px
     (3 and 6 and 5 and 0 all read wrong on a phone), and this game is money */
  function num(x) { return String(x); }
  function group(n) {
    var s = String(n), out = "", i;
    for (i = 0; i < s.length; i++) {
      if (i && (s.length - i) % 3 === 0) out += ",";
      out += s[i];
    }
    return out;
  }
  /* whole pounds only: every price in the engine is a whole pound, so the
     label never has to round anything and never shows two separators */
  function egp(piasters) {
    var v = Math.round(piasters / P);
    return (v < 0 ? "−" : "") + num(group(Math.abs(v)));
  }
  function money(piasters) { return egp(piasters) + " ج"; }
  function owed(piasters) { return piasters < 0 ? "عليك " + money(-piasters) : money(piasters); }
  function shopNoun(st) {
    var t = S.tierOf(st).id;
    return t === 3 ? "السوبر ماركت" : (t === 2 ? "البقالة" : "الكشك");
  }
  function profitText(p) { return p >= 0 ? egp(p) : "خسارة " + egp(-p); }
  function hour(t) { var h = 8 + Math.round(t * 12); return num(h > 12 ? h - 12 : h); }

  /* before there is any history, guess a day's demand from how popular the
     item is, not from a flat three-a-day for everything */
  var MEAN_POP = null;
  function popRate(id) {
    var s = S.skuById(id);
    if (MEAN_POP == null) {
      var sum = 0, n = 0;
      for (var i = 0; i < S.SKUS.length; i++) { sum += S.SKUS[i].pop; n++; }
      MEAN_POP = n ? sum / n : 1;
    }
    return Math.max(0.6, 3 * (s.pop / MEAN_POP));
  }

  function rateOf(id, days) {
    var d = st.days.slice(-(days || 7));
    if (!d.length) return null;
    var sold = 0, miss = 0;
    for (var i = 0; i < d.length; i++) { sold += (d[i].sold[id] || 0); miss += ((d[i].missedBy && d[i].missedBy[id]) || 0); }
    return (sold + miss * 0.8) / d.length;
  }

  /* -------------------------------------------------------------- sound */
  /* nothing is created until the player touches the game: browsers block audio
     before a gesture, so the context is built on the first sound we play */
  var KEY_SOUND = "tantawe.koshk.sound", KEY_SPEED = "tantawe.koshk.speed";
  var AC = null, soundOn = true;
  try { soundOn = localStorage.getItem(KEY_SOUND) !== "0"; } catch (e) {}
  function ac() {
    if (!soundOn) return null;
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
    if (AC && AC.state === "suspended") { try { AC.resume(); } catch (e) {} }
    return AC;
  }
  function note(f, dur, type, gain, at) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(a.destination);
    o.start(at); o.stop(at + dur + 0.03);
  }
  function sfx(name) {
    var a = ac(); if (!a) return;
    var t = a.currentTime + 0.005;
    if (name === "sale") { note(740, .07, "triangle", .05, t); note(988, .09, "triangle", .04, t + .06); }
    else if (name === "walk") { note(300, .09, "sine", .035, t); note(220, .1, "sine", .028, t + .05); }
    else if (name === "miss") { note(170, .11, "square", .02, t); }
    else if (name === "ask") { note(520, .05, "sine", .022, t); }
    else if (name === "buy") { note(520, .06, "triangle", .04, t); note(392, .09, "triangle", .032, t + .05); }
    else if (name === "coin") { note(880, .07, "triangle", .04, t); note(1174, .1, "triangle", .034, t + .06); note(1568, .12, "triangle", .026, t + .13); }
    else if (name === "day") { note(523, .1, "sine", .035, t); note(659, .1, "sine", .035, t + .1); note(784, .14, "sine", .035, t + .2); }
    else if (name === "win") { note(523, .12, "triangle", .045, t); note(659, .12, "triangle", .045, t + .12); note(784, .12, "triangle", .045, t + .24); note(1047, .24, "triangle", .045, t + .36); }
    else if (name === "lose") { note(392, .16, "sine", .04, t); note(311, .16, "sine", .04, t + .15); note(233, .3, "sine", .04, t + .3); }
    else if (name === "tap") { note(620, .04, "sine", .02, t); }
  }
  function setSound(on) {
    soundOn = !!on;
    $("soundBtn").setAttribute("aria-pressed", String(soundOn));
    try { localStorage.setItem(KEY_SOUND, soundOn ? "1" : "0"); } catch (e) {}
    if (soundOn) sfx("tap");
  }

  /* ----------------------------------------------------------- settings */
  function openSettings() {
    var sp = [1, 2, 0].map(function (v) {
      var label = v === 0 ? "تخطي" : v + "×";
      return '<button class="set-sp" type="button" data-setsp="' + v + '" aria-pressed="' + String(speed === v) + '">' + label + "</button>";
    }).join("");
    var body =
      '<div class="set-row"><span>اسم المحل</span><b class="set-name">' + esc(shopName()) + '</b><button class="btn btn-ghost" type="button" data-set="name">تغيير</button></div>' +
      '<div class="set-row"><span>الصوت</span><button class="btn ' + (soundOn ? "btn-primary" : "btn-ghost") + '" type="button" data-set="sound">' + (soundOn ? "شغال" : "مقفول") + "</button></div>" +
      '<div class="set-row"><span>سرعة اليوم</span><span class="set-speeds">' + sp + "</span></div>" +
      '<div class="set-row"><span>التقدم</span><button class="btn btn-ghost" type="button" data-set="wipe">امسح التقدم</button></div>';
    sheet("الإعدادات", body, [{ label: "قفل", kind: "btn-primary", on: closeSheet }]);
    $("sheetBody").querySelectorAll("[data-set]").forEach(function (b) {
      b.onclick = function () {
        var what = b.getAttribute("data-set");
        if (what === "sound") { setSound(!soundOn); openSettings(); }
        else if (what === "name") askName(afterRename, false);
        else if (what === "wipe") confirmWipe();
      };
    });
    $("sheetBody").querySelectorAll("[data-setsp]").forEach(function (b) {
      b.onclick = function () {
        setSpeed(+b.getAttribute("data-setsp"));
        sfx("tap");
        openSettings();
      };
    });
  }
  function confirmWipe() {
    sheet("امسح التقدم",
      '<div class="slip-line"><span></span><b style="font-weight:400;text-align:right">هيمسح الحفظ وأحسن نتيجة والدرجة اللي فتحتها. مش هينفع ترجع.</b></div>',
      [{ label: "رجوع", on: openSettings },
       { label: "امسح", kind: "btn-primary", on: function () {
         try {
           [KEY, BEST, "tantawe.koshk.tier", "tantawe.koshk.lastOrder"].forEach(function (k) { localStorage.removeItem(k); });
         } catch (e) {}
         location.reload();
       } }]);
  }

  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    /* the toast answers a button, so it sits with the buttons that were
       pressed instead of in a corner of the window */
    var host = null;
    var d = $("dayScreen");
    if (d && !d.hidden) host = d.querySelector(".day-actions");
    if (!host) { var sh = $("shopScreen"); if (sh && !sh.hidden) host = sh.querySelector(".shop-body") || sh; }
    if (!host) { var stt = $("streetScreen"); if (stt && !stt.hidden) host = stt.querySelector(".street-foot") || stt; }
    if (host && host.getBoundingClientRect().height) {
      var hr = host.getBoundingClientRect();
      t.style.left = Math.round(hr.left + hr.width / 2) + "px";
      t.style.right = "auto";
      t.style.bottom = Math.round(window.innerHeight - hr.top + 10) + "px";
    } else { t.style.left = ""; t.style.right = ""; t.style.bottom = ""; }
    t.classList.add("on");
    clearTimeout(toast.tm);
    toast.tm = setTimeout(function () { t.classList.remove("on"); }, 1900);
  }

  function show(id) {
    ["menuScreen", "dayScreen", "shopScreen", "streetScreen", "endScreen"].forEach(function (k) {
      $(k).hidden = k !== id;
    });
  }

  var sheetClose = null;
  function sheet(title, body, foot, onClose) {
    $("toast").classList.remove("on");
    $("sheetTitle").textContent = title;
    $("sheetBody").innerHTML = body;
    $("sheetFoot").innerHTML = "";
    sheetClose = onClose || null;
    if (foot) foot.forEach(function (b) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "btn " + (b.kind || "btn-ghost");
      el.textContent = b.label;
      el.onclick = function () { sheetClose = null; b.on(); };
      $("sheetFoot").appendChild(el);
    });
    $("sheet").hidden = false;
  }
  function closeSheet() {
    $("sheet").hidden = true;
    var f = sheetClose;
    sheetClose = null;
    if (f) f();
  }

  /* ------------------------------------------------------------ saving */
  function saveNow() { try { localStorage.setItem(KEY, S.save(st)); } catch (e) {} }
  function loadSaved() {
    try { var raw = localStorage.getItem(KEY); return raw ? S.load(raw) : null; } catch (e) { return null; }
  }
  function best() { try { return JSON.parse(localStorage.getItem(BEST) || "null"); } catch (e) { return null; } }
  function keepBest(g) {
    var b = best();
    if (!b || g.score > b.score) { try { localStorage.setItem(BEST, JSON.stringify(g)); } catch (e) {} }
  }

  /* ------------------------------------------------------- the shop's name */
  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function storedName() { try { return localStorage.getItem(KEY_NAME) || ""; } catch (e) { return ""; } }
  function shopName() { return storedName() || (st && st.name) || "كشك"; }

  /* the tier word is swapped, never stacked: «كشك النور» opens as «بقالة النور»,
     and a name that never said كشك is left exactly as the player wrote it */
  function signName(state) {
    var t = S.tierOf(state).id, name = shopName();
    if (t === 1) return name;
    var bare = name.replace(/^كشك\s+/, "");
    if (bare === name) return name;
    return (t === 2 ? "بقالة " : "سوبر ماركت ") + bare;
  }

  function setDocTitle(n) {
    document.title = n ? n + " — دُكّان" : "دُكّان — افتح دُكّانك واشتغل";
    fixShareTitle();
  }

  /* share.js reads document.title once, when the page loads, and bakes it into
     the share links. A name typed after that is written back into them here. */
  function fixShareTitle() {
    var t = (document.title || "").split("—")[0].trim();
    if (!t) return;
    var url = "https://tantawe.pages.dev/games/koshk/";
    Array.prototype.forEach.call(document.querySelectorAll(".gshare"), function (row) {
      var wa = row.querySelector('a[href^="https://wa.me/"]');
      if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(t + "\n" + url);
      var tg = row.querySelector('a[href^="https://t.me/share"]');
      if (tg) tg.href = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(t);
    });
  }

  function applyName(raw, fallback) {
    var n = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim();
    if (!n) n = fallback;
    n = n.slice(0, 24).trim() || fallback;
    try { localStorage.setItem(KEY_NAME, n); } catch (e) {}
    if (st) { st.name = n; saveNow(); }
    setDocTitle(n);
    return n;
  }

  function afterRename() {
    if (!$("dayScreen").hidden) { renderDay(); return; }
    if (!$("shopScreen").hidden) { renderShop(tab); return; }
    if (!$("streetScreen").hidden) { renderStreet(); return; }
    if (!$("endScreen").hidden) { $("endShop").textContent = shopName(); return; }
    renderMenu();
  }

  /* one sheet, first time the game opens: the name, a suggestion ready to take,
     and the three steps. Typing is optional; one tap on يلا is enough. */
  function askName(onDone, first) {
    var pool = D.NAMES, i = 0, cur = storedName();
    var suggest = cur || pool[Math.floor(Math.random() * pool.length)];
    var body =
      '<p class="name-hint">ده الاسم اللي هيبان على لافتة المحل، وفي قسيمة آخر اليوم، وفي اللينك اللي بتشاركه. تقدر تغيّره بعدين من الإعدادات.</p>' +
      '<div class="name-field">' +
        '<input class="name-input" id="nameInput" type="text" maxlength="24" autocomplete="off" spellcheck="false" aria-label="اسم المحل" value="' + esc(suggest) + '">' +
        '<button class="mini" id="nameDice" type="button" title="اقتراح تاني">اقتراح تاني</button>' +
      "</div>" +
      (first ? stepsBlock() : "");
    sheet("اسم المحل", body, [{ label: "يلا", kind: "btn-primary", on: function () { go(); } }]);
    var input = $("nameInput");
    input.onfocus = function () { try { this.select(); } catch (e) {} };
    input.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } };
    $("nameDice").onclick = function () {
      i = (i + 1) % pool.length;
      input.value = pool[i];
      input.focus();
    };
    function go() {
      applyName(input.value, suggest);
      closeSheet();
      if (onDone) onDone();
    }
  }

  /* -------------------------------------------------------------- menu */
  function renderMenu() {
    $("brandLogo").innerHTML = B.logo;
    $("menuLogo").innerHTML = B.logo;
    $("menuStreet").innerHTML = B.scene({ name: "كشك", items: ["bottle", "bag", "bread", "can", "carton", "biscuit", "milk", "gum"] });
    var saved = loadSaved();
    $("btnResume").hidden = !saved;
    if (saved) $("resumeDay").textContent = num(Math.min(saved.day + 1, 360));
    var b = best();
    $("menuBest").hidden = !b;
    if (b) $("menuBest").textContent = "أحسن نتيجة: " + b.letter + " · " + money(b.cash * P);
    var nm = storedName();
    $("menuShop").hidden = !nm;
    if (nm) $("menuShop").textContent = "محلك: " + nm;
    show("menuScreen");
    var seen = false;
    try { seen = localStorage.getItem("tantawe.koshk.seen") === "1"; } catch (e) {}
    if (!seen) { try { localStorage.setItem("tantawe.koshk.seen", "1"); } catch (e) {} }
    /* nobody has named a shop yet (a new player, or a save from before names
       existed): ask once, with the three steps and the win rule on the sheet */
    if (!nm) askName(renderMenu, true);
    else if (!seen) openSteps();
  }

  /* the three steps and the win rule, as stage 4 wrote them: the first-run sheet
     and the help sheet show the same block */
  function stepsBlock() {
    return '<div class="slip-line"><span>1</span><b style="font-weight:400">اشتري من السوق</b></div>' +
      '<div class="slip-line"><span>2</span><b style="font-weight:400">حدّد سعرك</b></div>' +
      '<div class="slip-line"><span>3</span><b style="font-weight:400">افتح الكشك</b></div>' +
      '<p class="guide-rule">تكسب لو خلّصت السنة بدرجة ب أو أعلى — وقتها بتفتح البقالة.</p>';
  }

  function openSteps() {
    sheet("كشك", stepsBlock(), [{ label: "يلا", kind: "btn-primary", on: closeSheet }]);
  }

  function unlockedTier() {
    try { return Math.max(1, Math.min(3, +(localStorage.getItem("tantawe.koshk.tier") || 1))); } catch (e) { return 1; }
  }
  function setUnlockedTier(n) { try { localStorage.setItem("tantawe.koshk.tier", String(n)); } catch (e) {} }

  function startRun(hoodId) {
    var forced = /[?&]seed=(\d+)/.exec(location.search);
    st = S.newCareer({ seed: forced ? (+forced[1] >>> 0) : ((Date.now() ^ (Math.random() * 1e9)) >>> 0), hood: hoodId, tier: unlockedTier(), name: shopName() });
    order = {};
    lastRes = null;
    saveNow();
    renderDay();
    show("dayScreen");
  }

  function pickHood() {
    var rows = D.HOODS.map(function (h) {
      return '<button class="upcard" type="button" data-hood="' + h.id + '">' +
        '<span class="upcard-body"><b>' + h.ar + '</b><span>' + h.desc + "</span></span>" +
        '<span class="upcard-price">' + "</span></button>";
    }).join("");
    sheet("افتح فين؟", rows, [{ label: "بعدين", on: closeSheet }]);
    Array.prototype.forEach.call($("sheetBody").querySelectorAll("[data-hood]"), function (el) {
      el.onclick = function () { closeSheet(); startRun(el.getAttribute("data-hood")); };
    });
  }

  /* --------------------------------------------------------------- day */
  /* the day's sheet, said in one line on the day screen: whoever never opens
     the tab still knows that something moved in the market today */
  var FEM = { water: 1, cheese: 1, chips: 1, choc: 1, pasta: 1, tuna: 1 };
  function adj(id, m, f) { return FEM[id] ? f : m; }
  function paintSheetLine() {
    var sh = S.sheetFor(st);
    $("daySheet").innerHTML = "النهاردة في الجملة: <b>" + S.skuById(sh.hot).ar + "</b> " +
      adj(sh.hot, "ساخن", "ساخنة") + " · <b>" + S.skuById(sh.cheap).ar + "</b> " +
      adj(sh.cheap, "رخيص", "رخيصة");
  }

  function renderDay() {
    var month = Math.floor(st.day / 30) + 1;
    $("hudCash").textContent = egp(st.cash);
    $("hudMonth").textContent = "شهر " + num(Math.min(month, 12));
    $("hudDay").textContent = "يوم " + num(Math.min(st.day + 1, 360));
    $("repBar").style.width = Math.max(4, st.rep) + "%";
    var icons = st.carried.map(function (id) { return S.skuById(id).icon; });
    var tierId = S.tierOf(st).id;
    $("sceneArt").innerHTML = B.scene({
      name: signName(st),
      items: icons.length ? icons : ["bottle", "bag", "bread"],
      lit: true,
      tier: tierId
    });
    $("btnOpen").disabled = running;
    $("btnGoMarket").disabled = running;
    $("btnGoShelf").disabled = running;
    $("btnOpen").textContent = runDays > 1 ? "افتح " + num(runDays) + " أيام" : "افتح " + shopNoun(st);
    var t3 = S.tierOf(st).id;
    $("btnBackDay").textContent = t3 === 3 ? "للسوبر ماركت" : (t3 === 2 ? "للبقالة" : "للكشك");
    setSpeed(speed);
    setRun(runDays);
    $("btnBorrow").hidden = !S.canBorrow(st);
    paintIdle();
    paintSheetLine();
    renderGoal();
    renderLog();
  }

  /* the goal: where you are, what is left, and what it opens */
  function renderGoal(cashPiasters, repNow) {
    var g = S.grade(st);
    var pounds = cashPiasters == null ? g.cash : Math.round(cashPiasters / S.P);
    var rep = Math.round(repNow == null ? g.rep : repNow);
    var score = st.bankrupt ? 0 : Math.max(0, Math.round(pounds + rep * 100));
    var t = S.GRADE[st.tier] || S.GRADE[1];
    var last = st.tier >= 3;
    var goalScore = last ? t.a : t.b;
    var goalLetter = last ? "أ" : "ب";
    var nextName = last ? "" : S.TIERS[st.tier].ar;
    var left = Math.max(0, goalScore - score);
    var pct = Math.min(100, Math.round(score / goalScore * 100));
    var daysLeft = Math.max(0, 360 - st.day);
    var reached = left <= 0;
    var head = last ? "الهدف: تقييم أ" : "الهدف: افتح " + nextName;
    var line = reached
      ? "وصلت لدرجة " + goalLetter + " — خلّيها لآخر السنة"
      : "نقطتك " + num(score) + " من " + num(goalScore) + " · فاضل " + num(left);
    var why = "الكاش " + num(pounds) + " + السمعة " + num(Math.round(rep)) + "×100";
    var rule = "تكسب لو خلّصت السنة بدرجة " + goalLetter + " أو أعلى";
    var after = (!last && st.tier === 1) ? "بعدها: سوبر ماركت" : (last ? "أعلى درجة في اللعبة" : "");
    $("goal").innerHTML =
      '<div class="goal-top"><b>' + head + "</b><span>" + (reached ? "الشرط خلص" : "فاضل " + num(daysLeft) + " يوم") + "</span></div>" +
      '<div class="goal-bar' + (reached ? " on" : "") + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="goal-line">' + line + "</div>" +
      '<div class="goal-rule">' + rule + "</div>" +
      '<div class="goal-why">' + why + (after ? " · " + after : "") + "</div>";
  }

  /* the counters show the last day until a new one starts, so day one is not a wall of zeros */
  function paintIdle() {
    var last = st.days.length ? st.days[st.days.length - 1] : null;
    var cells = [
      ["مبيعات", last ? egp(last.revenue) : "—", "money"],
      ["دخلوا", last ? num(last.footfall) : "—", ""],
      ["مشيوا", last ? num(last.walkouts) : "—", ""],
      ["نواقص", last ? num(last.missed) : "—", ""]
    ];
    $("tally").innerHTML = cells.map(function (c) {
      return '<div class="tally-cell ' + c[2] + '"><span>' + c[0] + "</span><b>" + c[1] + "</b></div>";
    }).join("");
    $("tallyNote").textContent = last ? "يوم " + num(Math.min(last.day + 1, 360)) : "لسه ما فتحتش";
    $("tallyNote").hidden = false;
  }

  /* the reputation, said on the street before it is said in a number */
  function paintTier(rep) {
    var t = S.repTier({ rep: rep });
    var el = $("hudTier");
    if (el) el.textContent = t.ar;
    var scene = $("scene");
    if (scene) {
      scene.classList.toggle("is-star", t.ar === "أسطورة الشارع");
      scene.setAttribute("data-tier", t.ar);
    }
    var box = $("sceneIdle");
    if (!box) return;
    if (box.getAttribute("data-n") !== String(t.crowd)) {
      box.setAttribute("data-n", String(t.crowd));
      var html = "";
      for (var i = 0; i < t.crowd; i++) html += '<span class="idle i' + i + '">' + B.person(i + 2) + "</span>";
      box.innerHTML = html;
    }
  }

  function paintLive(rev, cust, walk, miss, cash, rep) {
    $("tallyNote").textContent = "النهاردة";
    $("tallyNote").hidden = false;
    $("tally").innerHTML = [
      '<div class="tally-cell money"><span>مبيعات</span><b>' + egp(rev) + "</b></div>",
      '<div class="tally-cell"><span>دخلوا</span><b>' + num(cust) + "</b></div>",
      '<div class="tally-cell"><span>مشيوا</span><b>' + num(walk) + "</b></div>",
      '<div class="tally-cell"><span>نواقص</span><b>' + num(miss) + "</b></div>"
    ].join("");
    $("hudCash").textContent = egp(cash);
    $("repBar").style.width = Math.max(4, rep) + "%";
    paintTier(rep);
    renderGoal(cash, rep);
  }

  function dayRow(r) {
    var p = r.revenue - r.cogs - r.spoilValue;
    var empty = r.revenue === 0 && r.unitsSold === 0;
    return '<div class="log-row' + (empty ? " is-empty" : "") + '">' +
      '<span class="log-day">يوم ' + num(r.day + 1) + "</span>" +
      '<span class="log-col">' + (empty ? "مفيش حركة" : egp(r.revenue)) + "</span>" +
      '<span class="log-col log-end ' + (empty ? "" : (p >= 0 ? "plus" : "minus")) + '">' +
      (empty ? "" : profitText(p)) + "</span></div>";
  }
  function logHead() {
    return '<div class="log-row log-head-row"><span class="log-day">اليوم</span>' +
      '<span class="log-col">مبيعات</span><span class="log-col log-end">ربح</span></div>';
  }
  function renderLog() {
    var rows = st.days.slice(-5);
    if (!rows.length) { $("log").innerHTML = ""; $("logHead").hidden = true; return; }
    $("logHead").hidden = false;
    $("log").innerHTML = logHead() + rows.map(dayRow).join("");
  }

  function setSpeed(v) {
    speed = v;
    try { localStorage.setItem(KEY_SPEED, String(v)); } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll(".sp"), function (b) {
      b.setAttribute("aria-pressed", String(+b.getAttribute("data-sp") === v));
    });
  }
  function setRun(v) {
    runDays = v;
    Array.prototype.forEach.call(document.querySelectorAll(".rn"), function (b) {
      b.setAttribute("aria-pressed", String(+b.getAttribute("data-run") === v));
    });
    if (!running) $("btnOpen").textContent = v > 1 ? "افتح " + num(v) + " أيام" : "افتح " + shopNoun(st);
  }

  /* --------------------------------------------------------- the run */
  function startRunNow() {
    if (running) return;
    if (st.done || st.bankrupt) { renderEnd(); return; }
    running = true;
    $("btnOpen").disabled = true;
    st._runLeft = runDays;
    st._runStartCash = st.cash;
    st._runDays = [];
    step();
  }

  function step() {
    if (st._runLeft <= 0) { endOfRun(); return; }
    var ev = S.eventFor(st);
    if (ev && !st.event) {
      st.event = ev;
      sheet(ev.ar, '<div class="slip-line"><span></span><b style="font-weight:400;text-align:right">' + ev.text + "</b></div>", [
        { label: ev.no, on: function () { closeSheet(); playNext("no"); } },
        { label: ev.yes, kind: "btn-primary", on: function () { closeSheet(); playNext("yes"); } }
      ]);
      return;
    }
    playNext("no");
  }

  function playNext(choice) {
    var res = S.playDay(st, { eventChoice: choice });
    /* a finished career returns nothing: show the end card instead of throwing */
    if (!res) { running = false; $("btnOpen").disabled = false; renderEnd(); return; }
    st._runLeft--;
    st._runDays.push(res.row);
    lastRes = res;
    saveNow();
    renderLog();
    if (st.bankrupt || st.day >= 360) { running = false; renderEnd(); return; }
    if (speed === 0) { paintFinal(res); step(); return; }
    playback(res, step);
  }

  function paintFinal(res) {
    var r = res.row;
    paintLive(r.revenue, r.footfall, r.walkouts, r.missed, st.cash, r.rep);
    paintSheetLine();
  }

  /* a bubble for the customer at the edge of the picture would be cut in half
     by the frame, so nudge it back inside */
  function clampBubble(bub, frame) {
    requestAnimationFrame(function () {
      var f = frame.getBoundingClientRect(), b = bub.getBoundingClientRect();
      if (!f.width) return;
      var dx = 0;
      if (b.left < f.left + 4) dx = f.left + 4 - b.left;
      else if (b.right > f.right - 4) dx = f.right - 4 - b.right;
      if (dx) bub.style.transform = "translateX(calc(-50% + " + Math.round(dx) + "px))";
    });
  }

  function playback(res, done) {
    var events = res.events || [];
    var total = events.length || 1;
    var dur = speed === 2 ? DAY_MS / 2 : DAY_MS;
    var crowd = $("sceneCrowd");
    crowd.innerHTML = "";
    var slots = [null, null, null];
    var SLOT_X = [15, 28, 41];
    var started = performance.now(), shown = 0, custCount = 0;

    function spawn(ev) {
      var slot = -1;
      for (var i = 0; i < slots.length; i++) { if (!slots[i]) { slot = i; break; } }
      if (slot < 0) return;                    /* three at a time is plenty, and they never overlap */
      var el = document.createElement("div");
      el.className = "cust";
      el.style.left = SLOT_X[slot] + "%";
      el.innerHTML = B.person(custCount++);
      var bub = document.createElement("span");
      bub.className = "cust-bub " + (ev.k === "sale" ? "good" : (ev.k === "walk" || ev.k === "miss" ? "bad" : ""));
      sfx(ev.k);
      var who = ev.who ? ev.who + ": " : "";
      var label = ev.k === "sale" ? "+" + egp(ev.p) : who + (ev.k === "walk" ? "غالي" : (ev.k === "miss" ? "مش موجود" : "بيسأل"));
      bub.innerHTML = B.icon(ev.sku) + "<span>" + label + "</span>";
      /* three customers talk at once, so their bubbles stack in rows above the
         counter instead of landing on top of each other */
      bub.style.bottom = "calc(104% + " + (slot * 34) + "px)";
      el.appendChild(bub);
      crowd.appendChild(el);
      clampBubble(bub, crowd);
      slots[slot] = el;
      setTimeout(function () { el.classList.add("leaving"); bub.style.opacity = "0"; }, 950);
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        if (slots[slot] === el) slots[slot] = null;
      }, 1550);
      if (ev.k === "sale") {
        var coin = document.createElement("span");
        coin.className = "coin";
        coin.textContent = "+" + egp(ev.p);
        coin.style.left = SLOT_X[slot] + "%";
        coin.style.bottom = "38%";
        $("scene").appendChild(coin);
        setTimeout(function () { if (coin.parentNode) coin.parentNode.removeChild(coin); }, 900);
      }
    }

    function paint(upto) {
      var rev = 0, cust = 0, walk = 0, miss = 0;
      for (var i = 0; i < upto; i++) {
        var e = events[i];
        if (e.k === "sale") rev += e.p;
        else if (e.k === "walk") walk++;
        else if (e.k === "miss") miss++;
        if (e.k === "sale" || e.k === "walk" || e.k === "miss" || e.k === "ask") cust++;
      }
      paintLive(rev, cust, walk, miss, st.cash - res.row.revenue + rev, res.row.rep);
    }

    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      crowd.innerHTML = "";
      slots = [null, null, null];
      paintFinal(res);
      done();
    }
    setTimeout(finish, dur + 400);

    function tick(now) {
      var u = Math.min(1, (now - started) / dur);
      var upto = Math.floor(u * total);
      while (shown < upto) {
        var ev = events[shown];
        if (ev.k !== "sale" || shown % 2 === 0) spawn(ev);
        shown++;
      }
      paint(upto);
      if (u < 1) requestAnimationFrame(tick);
      else finish();
    }
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------- the street */
  function renderStreet() {
    $("streetCash").textContent = egp(st.cash);
    $("streetSub").textContent = "شارع " + S.hoodOf(st).ar + " · " + num(ST.SHOPS.length) + " محلات حواليك";
    $("streetBody").innerHTML = ST.render(st, { egp: egp });
  }

  /* ------------------------------------------------------ end of a run */
  function endOfRun() {
    running = false;
    sfx("day");
    $("btnOpen").disabled = false;
    renderDay();
    if (st._runDays.length === 1) showSlip(lastRes);
    else showSummary();
  }

  /* what was missing, said once, with the fix next to it */
  function shortageBlock(r) {
    var short = Object.keys(r.missedBy || {}).sort(function (a, b) { return r.missedBy[b] - r.missedBy[a]; });
    var asked = Object.keys(r.askedBy || {}).sort(function (a, b) { return r.askedBy[b] - r.askedBy[a]; });
    if (!short.length && !asked.length) return [];
    /* every item the street asked for and did not find, the whole list: it is
       the player's shopping list for tomorrow */
    var chips = short.map(function (id) {
      return '<span class="short-item">' + B.icon(S.skuById(id).icon) + S.skuById(id).ar + " ×" + num(r.missedBy[id]) + "</span>";
    }).concat(asked.map(function (id) {
      return '<span class="short-item off">' + B.icon(S.skuById(id).icon) + S.skuById(id).ar + "</span>";
    }));
    var fix = [];
    if (short.length) fix.push("اشتري " + short.slice(0, 2).map(function (id) { return S.skuById(id).ar; }).join(" و") + " أكتر");
    if (asked.length) fix.push("فكّر تشتري " + asked.slice(0, 2).map(function (id) { return S.skuById(id).ar; }).join(" و"));
    return ['<div class="slip-line"><span>نواقص النهاردة</span><b></b></div>',
      '<div class="short-list">' + chips.join("") + "</div>",
      '<p class="slip-fix">' + fix.join(" · ") + "</p>"];
  }

  function slipHead() {
    return '<div class="slip-shop">' + esc(shopName()) + "</div>";
  }

  function showSlip(res) {
    sfx("coin");
    var r = res.row, lines = [];
    var tierNow = S.repTier(st), tierWas = S.repTier({ rep: st._tierRep == null ? 0 : st._tierRep });
    if (tierNow.ar !== tierWas.ar) {
      lines.push('<div class="slip-promo"><b>وصلت لـ ' + tierNow.ar + "</b><span>" + tierNow.gain + "</span></div>");
      sfx("coin");
    }
    st._tierRep = st.rep;
    var profit = r.revenue - r.cogs - r.spoilValue;
    lines.push('<div class="slip-row"><span>مبيعات</span><b>' + money(r.revenue) + "</b></div>");
    lines.push('<div class="slip-row minus-row"><span>تكلفة اللي اتباع</span><b>− ' + money(r.cogs) + "</b></div>");
    if (r.spoilValue > 0) lines.push('<div class="slip-row minus-row"><span>ضايع</span><b>− ' + money(r.spoilValue) + "</b></div>");
    lines.push('<div class="slip-row slip-total ' + (profit >= 0 ? "good" : "bad") + '"><span>ربح اليوم</span><b>' + profitText(profit) + "</b></div>");
    lines.push('<div class="slip-line"><span>دخلوا المحل</span><b>' + num(r.footfall) + "</b></div>");
    if (r.walkouts) lines.push('<div class="slip-line bad"><span>فاتوا عشان السعر</span><b>' + num(r.walkouts) + "</b></div>");
    /* who walked away from the price: the same shelf, two different customers */
    var walked = Object.keys(r.byTypeWalk || {}).filter(function (k) { return r.byTypeWalk[k] > 0; })
      .sort(function (a, b) { return r.byTypeWalk[b] - r.byTypeWalk[a]; });
    if (walked.length) {
      var byId = {};
      (S.customers || []).forEach(function (c) { byId[c.id] = c.ar; });
      lines.push('<div class="slip-line"><span>اللي فاتوا</span><b style="font-weight:400">' +
        walked.slice(0, 3).map(function (k) { return (byId[k] || k) + " " + num(r.byTypeWalk[k]); }).join(" · ") + "</b></div>");
    }
    /* the other reason people leave: the shelf did not have what they came for */
    var missing = Object.keys(r.byTypeMiss || {}).filter(function (k) { return r.byTypeMiss[k] > 0; })
      .sort(function (a, b) { return r.byTypeMiss[b] - r.byTypeMiss[a]; });
    if (missing.length) {
      var byId2 = {};
      (S.customers || []).forEach(function (c) { byId2[c.id] = c.ar; });
      lines.push('<div class="slip-line"><span>مش لاقي اللي عايزه</span><b style="font-weight:400">' +
        missing.slice(0, 3).map(function (k) { return (byId2[k] || k) + " " + num(r.byTypeMiss[k]); }).join(" · ") + "</b></div>");
    }
    if (r.notCarried) lines.push('<div class="slip-line"><span>طلبات على حاجة مش عندك</span><b>' + num(r.notCarried) + "</b></div>");
    if (r.queuedOut) lines.push('<div class="slip-line bad"><span>مشيوا من الزحمة</span><b>' + num(r.queuedOut) + "</b></div>");
    var seenRem = {}, rem = [];
    (r.remarks || []).forEach(function (e) {
      var key = (e.who || "") + e.k;
      if (seenRem[key] || rem.length >= 2) return;
      seenRem[key] = 1; rem.push(e);
    });
    if (rem.length) {
      lines.push('<div class="slip-line"><span>من اللي حصل</span><b style="font-weight:400">' +
        rem.map(function (e) {
          return (e.who || "زبون") + ": " + (e.k === "walk" ? "غالي" : (e.k === "miss" ? "مش موجود" : "مش بتبيعه"));
        }).join(" · ") + "</b></div>");
    }
    var moves = (r.rivalMoves || []).slice(0, 2);
    if (moves.length) {
      lines.push('<div class="slip-line"><span>جارك</span><b style="font-weight:400">' +
        moves.map(function (m) {
          return (m.dir === "down" ? "نزّل " : "رفع ") + S.skuById(m.id).ar + " لـ " + money(m.price);
        }).join(" · ") + "</b></div>");
    }
    lines = lines.concat(shortageBlock(r));
    if (r.event && r.event.text) lines.push('<div class="slip-line"><span>الحدث</span><b>' + r.event.text + "</b></div>");
    lines = lines.concat(billLines(res.bills));
    sheet("يوم " + num(Math.min(r.day + 1, 360)), slipHead() + lines.join(""), [
      { label: "السوق", on: function () { closeSheet(); renderShop("market"); show("shopScreen"); } },
      { label: "قفل", kind: "btn-primary", on: function () { closeSheet(); renderDay(); } }
    ]);
  }

  function billLines(bills) {
    if (!bills) return [];
    var out = [];
    out.push('<div class="slip-line big"><span>الشهر خلص</span><b></b></div>');
    out.push('<div class="slip-line bad"><span>إيجار</span><b>' + money(bills.rent) + "</b></div>");
    if (bills.wages) out.push('<div class="slip-line bad"><span>مرتب الولد</span><b>' + money(bills.wages) + "</b></div>");
    if (bills.loan) out.push('<div class="slip-line bad"><span>سداد السلفة</span><b>' + money(bills.loan) + "</b></div>");
    if (bills.tookLoan) out.push('<div class="slip-line"><span>أخدت سلفة</span><b>' + money(bills.tookLoan) + "</b></div>");
    out.push('<div class="slip-line"><span>الكاش بعد الشهر</span><b>' + money(bills.cashAfter) + "</b></div>");
    return out;
  }

  function showSummary() {
    sfx("coin");
    var days = st._runDays, i;
    var rev = 0, profit = 0, spoil = 0, miss = 0, out = [];
    var gone = {};
    for (i = 0; i < days.length; i++) {
      rev += days[i].revenue;
      profit += days[i].revenue - days[i].cogs - days[i].spoilValue;
      spoil += days[i].spoilValue;
      miss += days[i].missed;
      (days[i].soldOut || []).forEach(function (o) { gone[o.id] = (gone[o.id] || 0) + 1; });
    }
    out.push('<div class="slip-line"><span>مبيعات</span><b>' + money(rev) + "</b></div>");
    out.push('<div class="slip-line ' + (profit >= 0 ? "good" : "bad") + '"><span>صافي التشغيلة</span><b>' + profitText(profit) + "</b></div>");
    if (spoil) out.push('<div class="slip-line bad"><span>ضايع</span><b>' + money(spoil) + "</b></div>");
    out.push('<div class="slip-line"><span>الكاش دلوقتي</span><b>' + money(st.cash) + "</b></div>");
    out.push('<div class="slip-line"><span>أيام</span><b>' + num(days.length) + "</b></div>");

    var goneIds = Object.keys(gone).sort(function (a, b) { return gone[b] - gone[a]; }).slice(0, 4);
    if (goneIds.length) {
      out.push('<div class="slip-line"><span>خلص من الرف</span><b></b></div>');
      out.push('<div class="short-list">' + goneIds.map(function (id) {
        var n = gone[id];
        return '<span class="short-item">' + B.icon(S.skuById(id).icon) + S.skuById(id).ar + " · " + (n === 1 ? "مرة" : (n === 2 ? "مرتين" : num(n) + " مرات")) + "</span>";
      }).join("") + "</div>");
    }
    var rows = days.map(dayRow).join("");
    var totalRow = '<div class="log-row log-total"><span class="log-day">الإجمالي</span>' +
      '<span class="log-col">' + egp(rev) + "</span>" +
      '<span class="log-col log-end ' + (profit >= 0 ? "plus" : "minus") + '">' + profitText(profit) + "</span></div>";
    out.push('<div class="log-head"><span>يوم بيوم</span></div><div class="log">' + logHead() + rows + totalRow + "</div>");

    sheet("حساب " + num(days.length) + " أيام", slipHead() + out.join(""), [
      { label: "السوق", on: function () { closeSheet(); renderShop("market"); show("shopScreen"); } },
      { label: "قفل", kind: "btn-primary", on: function () { closeSheet(); renderDay(); } }
    ]);
  }

  /* -------------------------------------------------------------- shop */
  function renderShop(which) {
    tab = which || tab;
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
      t.classList.toggle("is-on", t.getAttribute("data-tab") === tab);
    });
    $("shopCash").textContent = egp(st.cash);
    $("btnBuy").hidden = tab !== "market";
    $("shopSumK").parentNode.hidden = tab !== "market";
    var body = $("shopBody");
    if (tab === "market") body.innerHTML = marketRows();
    else if (tab === "shelf") body.innerHTML = shelfRows();
    else if (tab === "sheet") body.innerHTML = sheetRows();
    else body.innerHTML = upgradeRows();
    var sh = S.sheetFor(st);
    $("shopSheet").hidden = tab === "up";
    $("shopSheet").innerHTML = "نشرة النهاردة: <b>" + S.skuById(sh.hot).ar + "</b> غالي في الجملة · " +
      "<b>" + S.skuById(sh.cheap).ar + "</b> رخيص في الجملة";
    wireShop();
    updateSum();
  }

  function marketRows() {
    var C = S.caps(st);
    return D.SKUS.map(function (s) {
      var qty = order[s.id] || 0;
      var unit = S.unitCost(st, s, qty || 1);
      var carried = st.carried.indexOf(s.id) >= 0;
      var full = st.stock[s.id] >= C.hold;
      var tags = "";
      if (carried) tags += '<i class="tag on">على الرف</i>';
      if (s.cold) tags += '<i class="tag cold">تلاجة</i>';
      if (s.staple) tags += '<i class="tag staple">سعره معروف</i>';
      tags += full ? '<i class="tag warn">الرف مليان</i>'
        : (st.stock[s.id] ? '<i class="tag">في المخزن ' + num(st.stock[s.id]) + "</i>" : '<i class="tag">فاضي</i>');
      return '<div class="row" data-sku="' + s.id + '">' +
        '<span class="row-ic">' + B.icon(s.icon) + "</span>" +
        '<span class="row-name"><b>' + s.ar + "</b>" +
        '<span class="row-price">الجملة ' + egp(unit) + ' · عند الناس ' + egp(S.competitorPrice(st, s)) + "</span>" +
        '<span class="row-tags">' + tags + "</span></span>" +
        '<span class="row-side"><button class="fillbtn" type="button" data-fill="' + s.id + '">على قد البيع</button>' +
        '<span class="stepper"><button type="button" data-d="-10">−</button>' +
        '<b data-q="' + s.id + '">' + num(qty) + "</b>" +
        '<button type="button" data-d="1">+</button></span></span></div>';
    }).join("");
  }

  function shelfRows() {
    if (!st.carried.length) return '<div class="row"><span class="row-name"><b>الرف فاضي</b><span class="row-meta">اشتري من السوق</span></span></div>';
    return st.carried.map(function (id) {
      var s = S.skuById(id);
      var comp = S.competitorPrice(st, s);
      var diff = st.prices[id] - comp;
      var above = st.prices[id] > comp;
      return '<div class="row" data-shelf="' + id + '">' +
        '<span class="row-ic">' + B.icon(s.icon) + "</span>" +
        '<span class="row-name"><b>' + s.ar + "</b>" +
        '<span class="row-tags">' +
        '<i class="tag">في المخزن ' + num(st.stock[id]) + " " + (s.life === 1 ? "يوم" : "وحدة") + "</i>" +
        (above ? '<i class="tag warn">أغلى من جارك بـ ' + money(st.prices[id] - comp) + "</i>" : "") +
        '<i class="tag ' + (diff > 0 ? "warn" : "on") + '">بيتباع جنبك بـ ' + egp(comp) + " ج</i>" +
        '<i class="tag">الناس بتقبل +' + num(Math.round((S.tolerance(st) - 1) * 100)) + "٪</i>" +
        (s.staple ? '<i class="tag staple">سعره معروف</i>' : "") + "</span></span>" +
        '<span class="row-side"><span class="pricestep">' +
        '<button type="button" data-p="-100">−</button>' +
        "<b>" + egp(st.prices[id]) + " ج</b>" +
        '<button type="button" data-p="100">+</button></span></span></div>';
    }).join("");
  }

  /* today's wholesale sheet: what the market wants for each item today, what it
     wanted yesterday, and which two items the day singled out */
  function sheetRows() {
    var sh = S.sheetFor(st), prevDay = Math.max(0, st.day - 1);
    return D.SKUS.map(function (s) {
      var today = S.wholesaleOn(st, s, st.day), was = S.wholesaleOn(st, s, prevDay);
      var d = today - was;
      var delta = st.day === 0 ? '<i class="sd same">أول يوم</i>'
        : (d === 0 ? '<i class="sd same">زي امبارح</i>'
          : '<i class="sd ' + (d > 0 ? "up" : "down") + '">' + (d > 0 ? "+" : "−") + egp(Math.abs(d)) + " ج</i>");
      var tag = s.id === sh.hot ? '<i class="tag warn">ساخن النهاردة</i>'
        : (s.id === sh.cheap ? '<i class="tag on">رخيص في الجملة</i>' : "");
      return '<div class="srow' + (s.id === sh.hot ? " is-hot" : (s.id === sh.cheap ? " is-cheap" : "")) + '">' +
        '<span class="srow-ic">' + B.icon(s.icon) + "</span>" +
        '<span class="srow-name"><b>' + s.ar + "</b>" + (tag ? '<span class="srow-tags">' + tag + "</span>" : "") + "</span>" +
        '<span class="srow-price"><b>' + egp(today) + " ج</b>" + delta + "</span></div>";
    }).join("");
  }

  function upgradeRows() {
    return Object.keys(D.UPGRADES).map(function (k) {
      var u = D.UPGRADES[k], owned = !!st.upgrades[k];
      var short = u.cost - st.cash;
      var can = short <= 0;
      return '<div class="upcard ' + (owned ? "is-owned" : (can ? "" : "is-locked")) + '" data-up="' + k + '">' +
        '<span class="upcard-body"><b>' + u.ar + "</b><span>" + u.desc + "</span>" +
        (!owned && !can ? '<span class="upcard-short">ناقص ' + money(short) + "</span>" : "") + "</span>" +
        '<span class="upcard-price">' + (owned ? "شغال" : egp(u.cost) + " ج") + "</span>" +
        (owned ? "" : '<button class="btn ' + (can ? "btn-primary" : "btn-ghost") + '" type="button" data-buy="' + k + '"' +
          (can ? "" : " disabled") + ' style="min-height:38px;padding:0 14px;font-size:13px">اشتري</button>') +
        "</div>";
    }).join("");
  }

  function wireShop() {
    Array.prototype.forEach.call($("shopBody").querySelectorAll("[data-d]"), function (b) {
      b.onclick = function () {
        var row = b.closest("[data-sku]");
        var id = row.getAttribute("data-sku");
        var C = S.caps(st);
        var step = +b.getAttribute("data-d");
        var room = C.hold - st.stock[id];
        order[id] = Math.max(0, Math.min(room, (order[id] || 0) + step));
        row.querySelector("[data-q]").textContent = num(order[id]);
        if (step > 0 && order[id] >= room) toast("الرف مليان");
        updateSum();
      };
    });
    Array.prototype.forEach.call($("shopBody").querySelectorAll("[data-fill]"), function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-fill");
        var C = S.caps(st);
        var rate = rateOf(id) || popRate(id);
        var want = Math.ceil(rate * 7 * 1.1);
        var room = C.hold - st.stock[id];
        var affordable = Math.floor(Math.max(0, st.cash - 600 * P) / S.unitCost(st, S.skuById(id), want));
        order[id] = Math.max(0, Math.min(want, room, affordable));
        renderShop("market");
        toast(order[id] ? "على قد البيع" : "مفيش مكان أو كاش");
      };
    });
    Array.prototype.forEach.call($("shopBody").querySelectorAll("[data-p]"), function (b) {
      b.onclick = function () {
        var id = b.closest("[data-shelf]").getAttribute("data-shelf");
        S.setPrice(st, id, st.prices[id] + (+b.getAttribute("data-p")));
        saveNow();
        renderShop("shelf");
      };
    });
    Array.prototype.forEach.call($("shopBody").querySelectorAll("[data-buy]"), function (b) {
      b.onclick = function () {
        var r = S.buyUpgrade(st, b.getAttribute("data-buy"));
        if (!r.ok) { toast(r.why === "cash" ? "الكاش مش كفاية" : "مش متاح"); return; }
        saveNow(); renderShop("up"); toast("تم");
      };
    });
  }

  function undoBuy() {
    if (!lastBuy) { toast("مفيش حاجة ترجعها"); return; }
    var refund = 0, id, left;
    for (id in lastBuy.items) {
      left = lastBuy.items[id];
      var base = S.skuById(id).cost;
      while (left > 0 && st.batches[id] && st.batches[id].length) {
        var b = st.batches[id][st.batches[id].length - 1];
        var take = Math.min(b.q, left);
        /* refund the price that was paid for these units, not today's sheet */
        refund += take * (b.c == null ? base : b.c);
        b.q -= take; left -= take;
        if (b.q <= 0) st.batches[id].pop();
      }
      st.stock[id] -= lastBuy.items[id] - left;
    }
    if (refund > 0) { st.cash += refund; st.ledger.push({ d: st.day, k: "undo", a: refund }); }
    lastBuy = null;
    saveNow();
    renderShop("market");
    renderDay();
    toast("رجّعت الطلب");
  }

  function repeatOrder() {
    var raw = null;
    try { raw = localStorage.getItem("tantawe.koshk.lastOrder"); } catch (e) {}
    if (!raw) { toast("مفيش طلب قديم"); return; }
    order = JSON.parse(raw);
    renderShop("market");
    updateSum();
    toast("طلب زي اللي قبله");
  }

  function updateSum() {
    var total = S.orderTotal(st, order);
    $("shopSum").textContent = egp(total);
    var short = total > st.cash;
    $("btnBuy").disabled = total <= 0 || short;
    $("btnBuy").textContent = short ? "الكاش مش كفاية" : "اشتري";
    $("shopSumK").textContent = short ? "ناقص " + money(total - st.cash) : "حساب السوق";
  }

  /* --------------------------------------------------------------- end */
  function renderEnd() {
    var g = S.grade(st);
    keepBest(g);
    var closed = !!st.bankrupt;
    sfx(closed ? "lose" : (g.letter === "أ" || g.letter === "ب" ? "win" : "day"));
    var unlocked = false;
    if (!closed && (g.letter === "أ" || g.letter === "ب") && S.tierOf(st).id < 3) {
      var next = S.tierOf(st).id + 1;
      if (next > unlockedTier()) { setUnlockedTier(next); unlocked = true; }
    }
    $("endShop").textContent = shopName();
    var el = $("endGrade");
    el.textContent = closed ? "ف" : g.letter;
    el.className = "end-grade " + (closed ? "f" : (g.letter === "أ" || g.letter === "ب" ? "a" : ""));
    var gt = S.GRADE[st.tier] || S.GRADE[1];
    var needScore = st.tier >= 3 ? gt.a : gt.b;
    var needLetter = st.tier >= 3 ? "أ" : "ب";
    var nextName = st.tier >= 3 ? "" : S.TIERS[st.tier].ar;
    var short = Math.max(0, needScore - g.score);
    var won = !closed && short <= 0;
    $("endTitle").textContent = closed ? "خسرت" : (won ? "كسبت" : "خلصت السنة ومفتحتش");
    $("endTitle").className = "end-title " + (closed ? "lose" : (won ? "win" : "flat"));
    $("endWord").textContent = closed
      ? "الكاش خلص يوم " + num(Math.min(st.day + 1, 360)) + " وقفلت المحل"
      : (won
        ? (nextName ? "قفلت السنة بدرجة " + g.letter + " وفتحت " + nextName : "قفلت السنة بدرجة " + g.letter + " — أعلى درجة في اللعبة")
        : "درجتك " + g.letter + " — عشان تفتح " + nextName + " كنت محتاج " + needLetter + " على الأقل");
    var rows = [
      ["الكاش في الآخر", owed(st.cash)],
      ["السمعة", num(Math.round(st.rep))],
      ["أيام شغلت", num(st.day) + " من 360"],
      ["التقييم", won ? num(g.score) + " نقطة" : num(g.score) + " من " + num(needScore)]
    ];
    if (!won) rows.push(["اللي كان فاضل", num(short) + " نقطة"]);
    $("endRows").innerHTML = rows.map(function (r) {
      return '<div class="end-row"><span>' + r[0] + "</span><b>" + r[1] + "</b></div>";
    }).join("");
    $("btnAgain").textContent = unlocked ? "افتح " + S.TIERS[S.tierOf(st).id].ar : "من الأول";
    $("toast").classList.remove("on");
    show("endScreen");
  }

  /* -------------------------------------------------------------- wire */
  function init() {
    renderMenu();
    $("soundBtn").setAttribute("aria-pressed", String(soundOn));

    $("btnNew").onclick = pickHood;
    $("btnResume").onclick = function () {
      var saved = loadSaved();
      if (!saved) { pickHood(); return; }
      st = saved;
      if (!storedName() && saved.name) { try { localStorage.setItem(KEY_NAME, saved.name); } catch (e) {} setDocTitle(saved.name); }
      if (st.done || st.bankrupt) { renderEnd(); return; }
      renderDay();
      show("dayScreen");
    };
    $("btnBorrow").onclick = function () {
      var r = S.borrow(st);
      if (!r.ok) { toast("مش متاح"); return; }
      saveNow(); renderDay(); toast("خدت 1,500 من الجيران");
    };
    $("btnGoMarket").onclick = function () { if (running) return; renderShop("market"); show("shopScreen"); };
    $("btnGoShelf").onclick = function () { if (running) return; renderShop("shelf"); show("shopScreen"); };
    $("btnGoStreet").onclick = function () { if (running) return; renderStreet(); show("streetScreen"); };
    $("btnStreetBack").onclick = function () { renderDay(); show("dayScreen"); };
    $("btnStreetShelf").onclick = function () { renderShop("shelf"); show("shopScreen"); };
    $("btnOpen").onclick = function () {
      var any = 0;
      for (var i = 0; i < S.SKUS.length; i++) any += st.stock[S.SKUS[i].id];
      if (!any) {
        toast(st.carried.length ? "مفيش بضاعة، اشتري الأول" : "الرف فاضي، اشتري الأول");
        renderShop("market");
        show("shopScreen");
        return;
      }
      startRunNow();
    };

    Array.prototype.forEach.call(document.querySelectorAll(".sp"), function (b) {
      b.onclick = function () { setSpeed(+b.getAttribute("data-sp")); };
    });
    Array.prototype.forEach.call(document.querySelectorAll(".rn"), function (b) {
      b.onclick = function () { setRun(+b.getAttribute("data-run")); };
    });
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
      t.onclick = function () { renderShop(t.getAttribute("data-tab")); };
    });

    $("btnRepeat").onclick = repeatOrder;
    $("btnUndo").onclick = undoBuy;
    $("btnBuy").onclick = function () {
      var r = S.order(st, order);
      if (!r.ok) {
        toast(r.why === "cash" ? "الكاش مش كفاية" : (r.why === "slots" ? "الرف مليان" : "مفيش حاجة"));
        return;
      }
      lastBuy = { items: order, total: r.total };
      try { localStorage.setItem("tantawe.koshk.lastOrder", JSON.stringify(order)); } catch (e) {}
      var held = (r.refused || []).filter(function (x) { return x.why === "hold"; });
      if (held.length) toast("الرف مليان، الباقي مردود");
      else if (r.refused && r.refused.length) toast("مش فاضي مكان على الرف");
      order = {};
      sfx("buy");
      saveNow();
      renderShop("market");
      renderDay();
    };
    $("btnBackDay").onclick = function () { renderDay(); show("dayScreen"); };
    $("btnAgain").onclick = pickHood;
    $("sheetX").onclick = closeSheet;
    $("sheet").onclick = function (e) { if (e.target === $("sheet")) closeSheet(); };

    $("helpBtn").onclick = function () {
      sheet("طريقة اللعب", stepsBlock(), [{ label: "تمام", kind: "btn-primary", on: closeSheet }]);
    };
    $("soundBtn").onclick = function () { setSound(!soundOn); };
    $("settingsBtn").onclick = function () { sfx("tap"); openSettings(); };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  }

  window.__koshk = function () {
    return { running: running, runDays: runDays, speed: speed, day: st && st.day, carried: st && st.carried.length, open: !$("btnOpen").disabled, sheet: !$("sheet").hidden };
  };
  (function bootTitle() {
    var n = storedName();
    if (!n) { var sv = loadSaved(); if (sv && sv.name) n = sv.name; }
    setDocTitle(n);
  })();
  /* share.js bakes the title into the share links when it loads, so a name
     typed later is written into them as soon as the row appears */
  if (window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType === 1 && ((n.classList && n.classList.contains("gshare")) || (n.querySelector && n.querySelector(".gshare")))) { fixShareTitle(); return; }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
