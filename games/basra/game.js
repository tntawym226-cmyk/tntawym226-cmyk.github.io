/* بصرة — الواجهة. القواعد في engine.js، والكمبيوتر في ai.js. */
(function () {
  "use strict";
  var E = window.BASRA_ENGINE, A = window.BASRA_AI;
  var AR = "٠١٢٣٤٥٦٧٨٩";
  var SUIT = ["♠", "♥", "♦", "♣"];
  var TARGET = 100;
  var STORE = "tantawe-basra-v1";

  /* ---------- التحديات: كل واحد بقاعدة مختلفة ---------- */
  var CHALLENGES = [
    { n: "أول مباراة", rules: {}, line: "القواعد زي ما هي: بصرة ١٠، أكتر ورق ٧، ديناري ٣." },
    { n: "بصرة ممنوعة", rules: { BASRA: 0 }, line: "البصرة مش محسوبة خالص — الفوز بالورق والديناري." },
    { n: "الورق بس", rules: { DIAMONDS: 0, MOST_CARDS: 25 }, line: "الديناري مش محسوب، والورق بـ٢٥ نقطة — اللي بيشيل أكتر كروت بيكسب." },
    { n: "الديناري بس", rules: { MOST_CARDS: 0 }, line: "أكتر ورق مش محسوب. اللي معاه ديناري أكتر هو اللي بيكسب." },
    { n: "بصرة بس", rules: { MOST_CARDS: 0, DIAMONDS: 0 }, line: "الورق والديناري مش محسوبين. البصرة لوحدها." },
    { n: "إيد مليانة", rules: { HAND: 6, DIAMONDS: 10 }, line: "٦ كروت في الإيد بدل ٤، والديناري بـ١٠ نقط بدل ٣." },
    { n: "طاولة مليانة", rules: { TABLE: 6, BASRA: 0 }, line: "٦ كروت على الطاولة بدل ٤، والبصرة مش محسوبة خالص." },
    { n: "طاولة فاضية", rules: { TABLE: 0, MOST_CARDS: 12 }, line: "الجولة بتبدأ من غير كروت، والورق بـ١٢ نقطة بدل ٧." },
    { n: "بصرة غالية", rules: { BASRA: 20 }, line: "البصرة بـ٢٠ نقطة بدل ١٠ — خطر ومكسب أكبر." },
    { n: "التحدي", rules: { HAND: 6, TABLE: 6, BASRA: 20 }, line: "٦ كروت في الإيد، ٦ على الطاولة، والبصرة بـ٢٠." },
    { n: "من غير جاك", rules: { JACK_TAKES_ALL: false }, line: "الجاك بقى كارت عادي — مش بياخد الطاولة كلها." },
    { n: "كوتشينة من غير جاك", rules: { NO_JACKS: true }, line: "الجاك اتشال من الكوتشينة خالص — ٤٨ كارت." },
    { n: "بصرة رخيصة", rules: { BASRA: 4 }, line: "البصرة بـ٤ نقط بس. الورق بقى هو اللي بيفرق." },
    { n: "ديناري غالي", rules: { DIAMONDS: 8 }, line: "الديناري بـ٨ نقط بدل ٣ — كل ديناري بيفرق." },
    { n: "الكل مع بعض", rules: { HAND: 8, TABLE: 2, BASRA: 20, JACK_TAKES_ALL: false }, line: "٨ كروت في الإيد، ٢ على الطاولة، بصرة بـ٢٠، والجاك مش بياخد الطاولة." }
  ];
  var chal = 0;
  var chalDone = [];
  function chalNow() { return CHALLENGES[chal] || CHALLENGES[0]; }
  function matchTarget() { return chalNow().target || TARGET; }
  function chalUnlocked(i) { return i === 0 || chalDone.indexOf(i - 1) >= 0 || chalDone.indexOf(i) >= 0; }

  function num(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }

  /* جمع عربي سليم للكروت: ٠ / ١ / ٢ / ٣-١٠ / ١١+ */
  function cards(n) {
    if (n === 0) return "مفيش كروت";
    if (n === 1) return "كارت واحد";
    if (n === 2) return "كارتين";
    if (n <= 10) return num(n) + " كروت";
    return num(n) + " كارت";
  }
  function $(id) { return document.getElementById(id); }

  var S = null;          /* الجولة الحالية */
  var match = { me: 0, opp: 0, round: 1 };
  var mode = "ai";
  var diff = 2;          /* ١ مبتدئ · ٢ متوسط · ٣ خبير */
  var gateUp = false, gateOk = false, busy = false;
  var lastTaken = null;
  var muted = false;

  function friend() { return mode === "friend"; }
  function nameOf(seat) {
    if (friend()) return seat === 0 ? "الأول" : "التاني";
    return seat === 0 ? "إنت" : "الكمبيوتر";
  }
  function isHuman(seat) { return friend() ? true : seat === 0; }

  /* ---------- store ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && typeof o === "object") {
        if (o.mode === "friend" || o.mode === "ai") mode = o.mode;
        if (typeof o.diff === "number" && o.diff >= 1 && o.diff <= 3) diff = o.diff;
        muted = !!o.muted;
        if (typeof o.chal === "number" && o.chal >= 0 && o.chal < CHALLENGES.length) chal = o.chal;
        if (Array.isArray(o.done)) chalDone = o.done.filter(function (n) { return typeof n === "number"; });
      }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ mode: mode, muted: muted, chal: chal, done: chalDone, diff: diff })); } catch (e) {}
  }

  /* ---------- sound ---------- */
  var actx = null;
  function beep(freq, dur, type, vol) {
    if (muted) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "triangle"; o.frequency.value = freq;
      g.gain.value = vol || 0.04;
      o.connect(g); g.connect(actx.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.stop(actx.currentTime + dur);
    } catch (e) {}
  }
  function sfx(kind) {
    if (kind === "take") { beep(520, 0.09); setTimeout(function () { beep(700, 0.1); }, 70); }
    else if (kind === "basra") { beep(600, 0.1); setTimeout(function () { beep(820, 0.12); }, 90); setTimeout(function () { beep(1040, 0.16); }, 190); }
    else if (kind === "drop") beep(300, 0.08, "square", 0.03);
    else if (kind === "end") beep(440, 0.14, "sine", 0.05);
  }

  /* ---------- card drawing ---------- */
  function rankText(r) { return r <= 10 ? num(r) : { 11: "J", 12: "Q", 13: "K", 1: "A" }[r]; }
  function cardEl(c, cls) {
    var d = document.createElement("div");
    d.className = "card" + (cls ? " " + cls : "") + (c.s === 1 || c.s === 2 ? " red" : "");
    d.innerHTML = '<span class="r">' + rankText(c.r) + '</span><span class="big">' + SUIT[c.s] + '</span><span class="s">' + SUIT[c.s] + '</span>';
    return d;
  }

  /* ---------- rendering ---------- */
  function render() {
    if (!S) return;
    $("nameMe").textContent = nameOf(0);
    $("nameOpp").textContent = nameOf(1);
    /* الصفر في الأرقام الهندية بيتقري نقطة، فبنكتب شرطة لحد ما حد يجيب نقط */
    $("ptsMe").textContent = match.me > 0 ? num(match.me) : "—";
    $("ptsOpp").textContent = match.opp > 0 ? num(match.opp) : "—";
    var cm = $("cardsMid");
    cm.innerHTML = '<i class="dot dot--me"></i>' + num(S.captured[0].length) + '<i class="dot dot--opp"></i>' + num(S.captured[1].length);
    cm.setAttribute("aria-label", nameOf(0) + " " + num(S.captured[0].length) + " · " + nameOf(1) + " " + num(S.captured[1].length));
    var d0 = 0, d1 = 0;
    S.captured[0].forEach(function (c) { if (c.s === 2) d0++; });
    S.captured[1].forEach(function (c) { if (c.s === 2) d1++; });
    if ($("sNameMe")) { $("sNameMe").textContent = nameOf(0); $("sNameOpp").textContent = nameOf(1); }
    if ($("sCards")) {
      $("sCards").innerHTML = sideNums(S.captured[0].length, S.captured[1].length);
      $("sDiamonds").innerHTML = sideNums(d0, d1);
      $("sBasras").innerHTML = sideNums(S.basras[0], S.basras[1]);
    }
    $("deckN").textContent = num(S.deck.length) + " في المخزن";

    var tc = $("tableCards");
    tc.innerHTML = "";
    S.table.forEach(function (c, i) {
      var el = cardEl(c, "card--table" + (lastTaken && lastTaken.indexOf(E.cardId(c)) >= 0 ? " is-new" : ""));
      tc.appendChild(el);
    });
    if (!S.table.length) {
      var empty = document.createElement("p");
      empty.className = "tmsg";
      empty.textContent = "الطاولة فاضية";
      tc.appendChild(empty);
    }

    var seatNow = friend() ? S.turn : 0;
    var hd = $("hand");
    hd.innerHTML = "";
    $("handLabel").textContent = friend() ? "إيد " + nameOf(seatNow) : "إيدك";
    var hand = (gateUp && friend()) ? [] : (S.hands[seatNow] || []);
    $("handCount").textContent = cards(hand.length);
    var myTurn = !S.over && isHuman(S.turn) && (!friend() || (seatNow === S.turn && !gateUp));
    hand.forEach(function (c, i) {
      var el = cardEl(c, "is-play" + (myTurn ? "" : " is-dim"));
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", rankText(c.r) + " " + SUIT[c.s]);
      el.addEventListener("click", function () { if (myTurn) humanPlay(i); });
      hd.appendChild(el);
    });

    $("tableMsg").textContent = S.msg || "";
  }

  function setMsg(m) { if (S) { S.msg = m; } var el = $("tableMsg"); if (el) el.textContent = m || ""; }

  /* ---------- gate ---------- */
  function showGate() {
    gateUp = true;
    $("gateName").textContent = nameOf(S.turn);
    var sc0 = match.me + match.opp;
    $("gateScore").textContent = sc0 ? (nameOf(0) + " " + num(match.me) + " · " + nameOf(1) + " " + num(match.opp)) : "";
    $("gateScore").hidden = !sc0;
    $("gate").hidden = false;
    render();
  }
  function gateReady() {
    if (!friend()) return true;
    if (gateOk) { gateOk = false; return true; }
    showGate();
    return false;
  }

  /* ---------- play ---------- */
  function humanPlay(i) {
    if (!S || S.over || busy) return;
    if (!isHuman(S.turn)) return;
    var seat = friend() ? S.turn : 0;
    var card = S.hands[seat][i];
    var res = E.play(S, seat, i);
    if (!res) return;
    after(res, seat, card);
  }

  function after(res, seat, card) {
    lastTaken = res.taken.map(E.cardId);
    if (res.basra) { setMsg("بصرة!"); sfx("basra"); }
    else if (res.taken.length > 1) { setMsg(nameOf(seat) + " شال " + cards(res.taken.length)); sfx("take"); }
    else if (res.taken.length) { setMsg(nameOf(seat) + " شال " + rankText(card.r)); sfx("take"); }
    else { setMsg(nameOf(seat) + " لعب " + rankText(card.r) + SUIT[card.s]); sfx("drop"); }
    render();
    if (S.over) { setTimeout(endRound, 620); return; }
    step();
  }

  function step() {
    if (!S || S.over) return;
    if (isHuman(S.turn)) {
      if (!gateReady()) return;
      render();
      return;
    }
    busy = true;
    setMsg(nameOf(S.turn) + " بيلعب…");
    setTimeout(function () {
      if (!S || S.over) { busy = false; return; }
      var idx = A.choose(E, S, S.turn, diff);
      var card = S.hands[S.turn][idx];
      var res = E.play(S, S.turn, idx);
      busy = false;
      if (res) after(res, S.turn === 0 ? 0 : 1, card);
    }, 620);
  }

  /* ---------- round end ---------- */
  function endRound() {
    var sc = E.score(S);
    match.me += sc.p[0];
    match.opp += sc.p[1];
    sfx("end");
    render();

    var me = nameOf(0), op = nameOf(1);
    var stats = [
      { k: "كروت (عدد)", v: me + " " + num(sc.detail.captured[0]) + " · " + op + " " + num(sc.detail.captured[1]) },
      { k: "ديناري (عدد)", v: me + " " + num(sc.detail.diamondsCount[0]) + " · " + op + " " + num(sc.detail.diamondsCount[1]) },
      { k: "بصرة (عدد)", v: me + " " + num(S.basras[0]) + " · " + op + " " + num(S.basras[1]) },
      { k: "نقط البصرة", v: me + " " + num(sc.detail.basra[0]) + " · " + op + " " + num(sc.detail.basra[1]) },
      { k: "نقط الجولة", v: me + " " + num(sc.p[0]) + " · " + op + " " + num(sc.p[1]) }
    ];
    var over = match.me >= matchTarget() || match.opp >= matchTarget();
    // كسب التحدي أول مرة = مكافأة: التحدي اللي بعده بيتفتح. قبل كده الشاشة كانت بتقول
    // «كسبت الماتش» وتقفل، والمكافأة كانت بتحصل في السكات من غير ما اللاعب يشوفها.
    var wonChal = over && match.me > match.opp && chalDone.indexOf(chal) < 0;
    if (wonChal) { chalDone.push(chal); save(); }
    var nextC = CHALLENGES[chal + 1];
    var left = CHALLENGES.length - chalDone.length;
    var reward = "";
    if (wonChal) {
      reward = nextC
        ? '<div class="ov-reward"><b>اتفتح تحدّي جديد</b>' +
          '<span class="ov-reward-name">' + num(chal + 2) + " · " + nextC.n + "</span>" +
          '<span class="ov-reward-line">' + nextC.line + "</span>" +
          '<i class="ov-reward-left">باقي ' + num(left) + " تحدّي</i></div>"
        : '<div class="ov-reward is-final"><b>خلصت التحديات ' + num(CHALLENGES.length) + ' كلها</b>' +
          '<span class="ov-reward-line">مفيش تحدّي ورا ده. ارجع للي كسبتهم وحاول تكسبهم بفرق أكبر.</span></div>';
    }
    var title = sc.p[0] > sc.p[1] ? (friend() ? nameOf(0) + " كسب الجولة" : "كسبت الجولة")
      : sc.p[1] > sc.p[0] ? (friend() ? nameOf(1) + " كسب الجولة" : "الكمبيوتر كسب الجولة")
      : "تعادل في الجولة";
    if (over) title = match.me >= matchTarget() ? (friend() ? nameOf(0) + " كسب الماتش" : "كسبت الماتش") : (friend() ? nameOf(1) + " كسب الماتش" : "الكمبيوتر كسب الماتش");

    var acts = [];
    if (wonChal && nextC) {
      acts.push({ label: "التحدي الجاي: " + nextC.n, cls: "btn-primary", fn: function () {
          chal++; save(); match.me = 0; match.opp = 0; match.round = 1; newRound();
        } });
    } else {
      acts.push({ label: over ? "ماتش جديد" : "الجولة اللي بعدها", cls: "btn-primary", fn: function () {
          if (over) { match.me = 0; match.opp = 0; match.round = 1; } else { match.round++; }
          newRound();
        } });
    }
    if (wonChal) acts.push({ label: "التحديات", cls: "btn-ghost", fn: openChallenges });
    acts.push({ label: "الألعاب", cls: "btn-ghost", fn: function () { location.href = "/games/"; } });
    overlay({
      title: title,
      sub: "المجموع " + num(match.me) + " - " + num(match.opp) + " · الهدف " + num(matchTarget()),
      html: reward,
      stats: stats,
      head: [nameOf(0), nameOf(1)],
      actions: acts
    });
  }

  /* ---------- overlay ---------- */
  function overlay(opt) {
    var ov = $("overlay");
    $("ovTitle").textContent = opt.title;
    $("ovSub").textContent = opt.sub || "";
    var st = $("ovStats");
    st.innerHTML = opt.html || "";
    if (opt.head) {
      var hd = document.createElement("div");
      hd.className = "ov-head";
      hd.innerHTML = "<span>" + opt.head[0] + "</span><span>" + opt.head[1] + "</span>";
      st.appendChild(hd);
    }
    (opt.stats || []).forEach(function (s) {
      var d = document.createElement("div");
      d.className = "ov-stat";
      d.innerHTML = "<span>" + s.k + "</span><b>" + s.v + "</b>";
      st.appendChild(d);
    });
    var ac = $("ovActions");
    ac.innerHTML = "";
    (opt.actions || []).forEach(function (a) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn " + (a.cls || "");
      b.textContent = a.label;
      b.addEventListener("click", function () { ov.hidden = true; a.fn && a.fn(); });
      ac.appendChild(b);
    });
    ov.hidden = false;
  }

  /* ---------- round start ---------- */
  function newRound() {
    lastTaken = null;
    gateOk = false; gateUp = false;
    $("gate").hidden = true;
    S = E.newRound(Date.now() + match.round * 7, chalNow().rules);
    S.msg = "";
    paintChal();
    render();
    step();
  }

  /* ---------- شريط التحدي ---------- */
  function sideNums(a, b) {
    return '<i class="sv-me">' + num(a) + '</i><i class="sv-opp">' + num(b) + "</i>";
  }

  function paintChal() {
    var c = chalNow();
    var cr = c.rules || {};
    /* التحدي اللي بيغيّر قاعدة الجاك بيقولها في وصفه، فالسطر الثابت بيتشال بدل ما يتكرر */
    var jackChanges = !!(cr.NO_JACKS || cr.JACK_TAKES_ALL === false);
    var jackTxt = "الجاك بياخد الطاولة كلها — أهم قاعدة في اللعبة.";
    $("chalName").textContent = "التحدي " + num(chal + 1) + " · " + c.n;
    $("chalLine").textContent = c.line;
    if ($("chalJack")) { $("chalJack").textContent = jackTxt; $("chalJack").hidden = jackChanges; }
    if ($("chalJack2")) { $("chalJack2").textContent = jackTxt; $("chalJack2").hidden = jackChanges; }
    if ($("chalName2")) {
      $("chalName2").textContent = c.n;
      $("chalLine2").textContent = c.line;
      $("chalProg").textContent = "خلصت " + num(chalDone.length) + " من " + num(CHALLENGES.length);
      paintMini();
    }
  }

  function paintMini() {
    var box = $("chalMini");
    if (!box) return;
    box.innerHTML = CHALLENGES.map(function (c, i) {
      var open = chalUnlocked(i), done = chalDone.indexOf(i) >= 0;
      return '<button class="mini-row' + (i === chal ? " is-cur" : "") + (done ? " is-done" : "") + '" type="button" data-chal="' + i + '"' +
        (open ? "" : " disabled") + '><i>' + (done ? "✓" : num(i + 1)) + "</i><span>" + c.n + "</span></button>";
    }).join("");
    Array.prototype.forEach.call(box.querySelectorAll(".mini-row"), function (b) {
      b.addEventListener("click", function () {
        var idx = +b.getAttribute("data-chal");
        if (!chalUnlocked(idx)) return;
        chal = idx; save();
        match.me = 0; match.opp = 0; match.round = 1;
        $("overlay").hidden = true;
        newRound();
      });
    });
  }

  function openChallenges() {
    var rows = CHALLENGES.map(function (c, i) {
      var open = chalUnlocked(i);
      var done = chalDone.indexOf(i) >= 0;
      return '<button class="chal-row' + (i === chal ? " is-cur" : "") + (done ? " is-done" : "") + '" type="button" data-chal="' + i + '"' +
        (open ? "" : " disabled") +
        '><span class="chal-n">' + num(i + 1) + "</span>" +
        '<span class="chal-mid"><b>' + c.n + "</b><i>" + c.line + "</i></span>" +
        '<span class="chal-st">' + (done ? "✓" : open ? "" : "🔒") + "</span></button>";
    }).join("");
    overlay({
      title: "التحديات",
      sub: "كل تحدٍّ بقاعدة مختلفة. اللي بيكسبه بيفتح اللي بعده.",
      html: '<div class="chal-list">' + rows + "</div>",
      actions: [{ label: "قفل", cls: "btn-ghost" }]
    });
    var list = document.querySelectorAll(".chal-row");
    for (var i = 0; i < list.length; i++) {
      list[i].addEventListener("click", function (ev) {
        var idx = +ev.currentTarget.getAttribute("data-chal");
        if (!chalUnlocked(idx)) return;
        chal = idx; save();
        match.me = 0; match.opp = 0; match.round = 1;
        $("overlay").hidden = true;
        newRound();
      });
    }
  }

  /* ---------- wiring ---------- */
  function setMode(m) {
    mode = m === "friend" ? "friend" : "ai";
    save();
    $("modeAi").classList.toggle("is-on", mode === "ai");
    paintDiff();
    $("modeFriend").classList.toggle("is-on", mode === "friend");
    match.me = 0; match.opp = 0; match.round = 1;
    newRound();
  }

  function paintDiff() {
    var row = $("diffs");
    if (!row) return;
    row.hidden = friend();
    Array.prototype.forEach.call(row.querySelectorAll(".diff-btn"), function (b) {
      b.classList.toggle("is-on", +b.getAttribute("data-diff") === diff);
    });
  }
  var diffRow = $("diffs");
  if (diffRow) Array.prototype.forEach.call(diffRow.querySelectorAll(".diff-btn"), function (b) {
    b.addEventListener("click", function () {
      diff = +b.getAttribute("data-diff") || 2;
      save(); paintDiff();
      match.me = 0; match.opp = 0; match.round = 1;
      newRound();
    });
  });

  $("chalBtn").addEventListener("click", openChallenges);
  if ($("chalMore")) $("chalMore").addEventListener("click", openChallenges);
  $("modeAi").addEventListener("click", function () { if (mode !== "ai") setMode("ai"); });
  $("modeFriend").addEventListener("click", function () { if (mode !== "friend") setMode("friend"); });
  $("gateBtn").addEventListener("click", function () {
    gateUp = false; $("gate").hidden = true; gateOk = true;
    beep(480, 0.05);
    render();
    step();
  });
  $("newBtn").addEventListener("click", function () {
    overlay({
      title: "جولة جديدة؟",
      sub: "الجولة الحالية بتضيع، والمجموع بيفضل زي ما هو.",
      actions: [{ label: "ابدأ", cls: "btn-primary", fn: newRound }, { label: "لا", cls: "btn-ghost" }]
    });
  });
  $("menuBtn").addEventListener("click", function () { location.href = "/games/"; });
  $("soundBtn").addEventListener("click", function () {
    muted = !muted; save();
    $("soundBtn").setAttribute("aria-pressed", muted ? "false" : "true");
  });

  load();
  $("modeAi").classList.toggle("is-on", mode === "ai");
  $("modeFriend").classList.toggle("is-on", mode === "friend");
  paintDiff();
  $("soundBtn").setAttribute("aria-pressed", muted ? "false" : "true");
  newRound();

  window.BASRA_UI = {
    state: function () { return { S: S, match: match, mode: mode, gateUp: gateUp }; },
    play: humanPlay, dismissGate: function () { $("gateBtn").click(); }
  };
  window.__t = { endRound: endRound, match: match, chalDone: chalDone, setChal: function(i){ chal = i; } };
})();
