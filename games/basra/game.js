/* بصرة — الواجهة. القواعد في engine.js، والكمبيوتر في ai.js. */
(function () {
  "use strict";
  var E = window.BASRA_ENGINE, A = window.BASRA_AI;
  var AR = "٠١٢٣٤٥٦٧٨٩";
  var SUIT = ["♠", "♥", "♦", "♣"];
  var TARGET = 100;
  var STORE = "tantawe-basra-v1";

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
        muted = !!o.muted;
      }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ mode: mode, muted: muted })); } catch (e) {}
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
      $("sCards").textContent = num(S.captured[0].length) + " · " + num(S.captured[1].length);
      $("sDiamonds").textContent = num(d0) + " · " + num(d1);
      $("sBasras").textContent = num(S.basras[0]) + " · " + num(S.basras[1]);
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
      var idx = A.choose(E, S, S.turn);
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
    var over = match.me >= TARGET || match.opp >= TARGET;
    var title = sc.p[0] > sc.p[1] ? (friend() ? nameOf(0) + " كسب الجولة" : "كسبت الجولة")
      : sc.p[1] > sc.p[0] ? (friend() ? nameOf(1) + " كسب الجولة" : "الكمبيوتر كسب الجولة")
      : "تعادل في الجولة";
    if (over) title = match.me >= TARGET ? (friend() ? nameOf(0) + " كسب الماتش" : "كسبت الماتش") : (friend() ? nameOf(1) + " كسب الماتش" : "الكمبيوتر كسب الماتش");

    overlay({
      title: title,
      sub: "المجموع " + num(match.me) + " - " + num(match.opp) + " · الهدف " + num(TARGET),
      stats: stats,
      head: [nameOf(0), nameOf(1)],
      actions: [
        { label: over ? "ماتش جديد" : "الجولة اللي بعدها", cls: "btn-primary", fn: function () {
            if (over) { match.me = 0; match.opp = 0; match.round = 1; } else { match.round++; }
            newRound();
          } },
        { label: "الألعاب", cls: "btn-ghost", fn: function () { location.href = "/games/"; } }
      ]
    });
  }

  /* ---------- overlay ---------- */
  function overlay(opt) {
    var ov = $("overlay");
    $("ovTitle").textContent = opt.title;
    $("ovSub").textContent = opt.sub || "";
    var st = $("ovStats");
    st.innerHTML = "";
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
    S = E.newRound(Date.now() + match.round * 7);
    S.msg = "";
    render();
    step();
  }

  /* ---------- wiring ---------- */
  function setMode(m) {
    mode = m === "friend" ? "friend" : "ai";
    save();
    $("modeAi").classList.toggle("is-on", mode === "ai");
    $("modeFriend").classList.toggle("is-on", mode === "friend");
    match.me = 0; match.opp = 0; match.round = 1;
    newRound();
  }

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
  $("soundBtn").setAttribute("aria-pressed", muted ? "false" : "true");
  newRound();

  window.BASRA_UI = {
    state: function () { return { S: S, match: match, mode: mode, gateUp: gateUp }; },
    play: humanPlay, dismissGate: function () { $("gateBtn").click(); }
  };
})();
