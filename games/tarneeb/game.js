/* طرنيب — the page: bidding panel, the table, the hand, the result cards.
   All game rules live in engine.js; this file only drives and draws them. */
(function () {
  "use strict";

  var E = window.TRN;
  var LEVELS = window.TB_LEVELS || [];
  var B = window.TARNEEB || {};
  var STORE = "tantawe.tarneeb.v1";
  var URL = "https://tantawe.pages.dev/games/tarneeb/";

  /* ---------------- text ---------------- */
  var T = {
    tagline: ["أربعة على الطاولة", "Four at the table"],
    intro: ["أربعة لاعبين، وشريكك قاعد قدامك. كل جولة ١٣ لمّة: زايد من ٧ لـ١٣ لمّة، واللي يزايد أعلى يختار الطرنيب. كسبت المزايدة بتاخد اللمّات اللي كسبتها، خسرتها بيتخصم منك عدد المزايدة والخصوم بياخدوا لمّاتهم. أول فريق يوصل الهدف يكسب الماتش.",
      "Four players, your partner sits across from you. Thirteen tricks a round: bid seven to thirteen, and the highest bidder names the trump. Make it and you score the tricks you took; miss it and you lose the bid while the opponents score theirs. First team to the target wins."],
    tip: ["النجوم على الهامش: ٣ نجوم لو الخصوم وقفوا عند حد قليل، ونجمتين لو قربوا، ونجمة لو الماتش كان شديد. القواعد على طريقة الطاولة المصرية: المزايدة من ٧، والنقط على اللمّات اللي كسبتها فعلًا.",
      "Stars come from the margin: three if the opponents stay low, two if they get close, one if it went to the wire. Rules as played at an Egyptian table: bids from seven, and you score the tricks you actually took."],
    levels: ["الماتشات", "Matches"],
    restart: ["من الأول", "Restart"],
    help: ["طريقة اللعب", "How to play"],
    us: ["إنت وشريكك", "You + partner"],
    them: ["الخصوم", "Opponents"],
    partner: ["شريكك", "Partner"],
    opp1: ["خصم ١", "Opponent 1"],
    opp2: ["خصم ٢", "Opponent 2"],
    target: ["لـ", "to"],
    you: ["إنت", "You"],
    match: ["ماتش", "Match"],
    bidTitle: ["المزايدة", "Bidding"],
    bidNone: ["لسه محدش زايد", "Nobody has bid yet"],
    bidHigh: ["أعلى مزايدة", "Highest bid"],
    bidAsk: ["زايد كام لمّة لفريقك؟", "How many tricks will your team take?"],
    pass: ["بس", "Pass"],
    passed: ["بس", "pass"],
    trumpTitle: ["اختار الطرنيب", "Name the trump"],
    trumpSub: ["إنت اللي زايدت أعلى، فالنوع على مزاجك", "You bid highest, so the suit is yours to pick"],
    trumpIs: ["الطرنيب", "Trump"],
    deal: ["توزيع جديد", "New deal"],
    redeal: ["محدش زايد، توزيع تاني", "Nobody bid, dealing again"],
    yourTurn: ["دورك", "Your turn"],
    playPrompt: ["العب ورقة", "Play a card"],
    followSuit: ["لازم تتبع نفس النوع", "You must follow suit"],
    waiting: ["مستني", "waiting"],
    tookTrick: ["خد اللمّة", "took the trick"],
    roundTitle: ["الجولة خلصت", "Round over"],
    nextRound: ["الجولة اللي بعدها", "Next round"],
    winTitle: ["كسبت الماتش", "Match won"],
    loseTitle: ["خسرت الماتش", "Match lost"],
    share: ["شارك النتيجة", "Share the result"],
    again: ["من الأول", "Play again"],
    nextLevel: ["الماتش اللي بعده", "Next match"],
    backToLevels: ["الماتشات", "Matches"],
    locked: ["مقفول، خلّص اللي قبله", "Locked, clear the one before it"],
    logTitle: ["سجل الجولات", "Round by round"],
    logFoot: ["كل سطر: مين زايد كام، وطلع كام لمّة، ومين خد النقط.", "Each line: who bid what, how many tricks came in, who scored."],
    helpTitle: ["طريقة اللعب", "How to play"],
    h1: ["<b>الشريك:</b> إنت واللي قدامك فريق واحد، والاتنين اللي على يمينك وشمالك الفريق التاني.", "<b>Partners:</b> you and the player across from you are one team; the two on your sides are the other."],
    h2: ["<b>المزايدة:</b> من ٧ لـ١٣ لمّة. أقل مزايدة ٧ لأنها أكتر من نص اللمّات. كل مزايدة لازم تعلّي على اللي قبلها، واللي يقول «بس» بيخرج من المزايدة خلاص. لو الكل قال «بس» الورق بيتوزّع تاني.", "<b>Bidding:</b> seven to thirteen tricks. Seven is the floor because it is more than half the tricks. Every bid must beat the last one, and a pass takes you out of the auction for good. If all four pass, the hand is dealt again."],
    h3: ["<b>الطرنيب:</b> أعلى مزايد يختار نوع الورق اللي يكسر كل حاجة. أي ورقة طرنيب تغلب أي ورقة من الأنواع التانية.", "<b>Trump:</b> the highest bidder picks the suit that beats everything else. Any trump beats any card of another suit."],
    h4: ["<b>اللعب:</b> لازم تتبع نفس نوع أول ورقة نزلت. لو مش معاك، نزّل أي حاجة، وده وقت الطرنيب.", "<b>Playing:</b> you must follow the suit that was led. If you have none, play anything, and that is when trumps come out."],
    h5: ["<b>النقط:</b> لو فريق المزايد كسب العدد اللي وعد بيه، بياخد عدد اللمّات اللي كسبها فعلًا (زايد ٨ وطلع ٩، ياخد ٩)، والخصوم صفر. لو قصّر، بيتخصم منه عدد المزايدة، والخصوم بياخدوا اللمّات اللي كسبوها. النقط ممكن تنزل تحت الصفر.", "<b>Scoring:</b> make the bid and you score every trick you actually took (bid 8, take 9, score 9); the opponents score nothing. Fall short and you lose the bid, while the opponents score the tricks they took. Scores can go below zero."],
    h6: ["<b>كبووت:</b> لو كسبتوا الـ١٣ كلها على مزايدة أقل من ١٣، بتاخدوا ١٦ نقطة. زايدت ١٣ وكسبتها، ٢٦. زايدت ١٣ وخسرت لمّة، ناقص ١٦ والخصوم بياخدوا لمّاتهم مضاعفة. والجولات بتكمل لحد ما فريق يوصل الهدف.", "<b>Kaboot:</b> take all thirteen tricks on a bid under thirteen and you score 16. Bid thirteen and make it for 26. Bid thirteen and drop a trick and it is minus 16 with the opponents scoring double. Rounds continue until a team reaches the target."],
    starLine: ["الخصوم وقفوا عند", "Opponents finished on"],
    youBid: ["إنت زايدت", "You bid"],
    usMade: ["زايدتوا {bid} وكسبتوا {got}، {pts} نقطة ليكم.",
      "You bid {bid} and took {got}: {pts} points to you."],
    usMiss: ["زايدتوا {bid} وكسبتوا {got} بس. اتخصم منكم {bid} نقطة والخصوم خدوا {opp}.",
      "You bid {bid} but took only {got}: {bid} off your score, {opp} to them."],
    themMade: ["الخصوم زايدوا {bid} وكسبوا {got}، {pts} نقطة ليهم.",
      "The opponents bid {bid} and took {got}: {pts} points to them."],
    themMiss: ["الخصوم زايدوا {bid} وكسبوا {got} بس. اتخصم منهم {bid} نقطة وأنتوا خدتوا {opp}.",
      "The opponents bid {bid} but took only {got}: {bid} off their score, {opp} to you."],
    kaboot: ["كبووت: الـ١٣ لمّة كلها على مزايدة {bid}، ١٦ نقطة {to}.",
      "Kaboot: all thirteen tricks on a bid of {bid}, 16 points {to}."],
    bid13: ["مزايدة ١٣ والـ١٣ لمّة كلها: ٢٦ نقطة {to}.",
      "A bid of thirteen with every trick taken: 26 points {to}."],
    bid13fail: ["مزايدة ١٣ ما كملتش: ناقص ١٦ على صاحب المزايدة، و{opp} مضاعفة للفريق التاني.",
      "A bid of thirteen missed: minus 16, and {opp} doubled to the other team."],
    matchLine: ["{us} ضد {them}", "{us} to {them}"],
    toUs: ["ليكم", "to you"],
    toThem: ["لهم", "to them"],
    shareText: ["طرنيب: {line} في ماتش رقم {n}.", "Tarneeb: {line} in match {n}."]
  };
  function t(k) { var v = T[k]; return v ? v[lang === "en" ? 1 : 0] : k; }
  function fmt(s, map) {
    return s.replace(/\{(\w+)\}/g, function (_, k) { return map[k] != null ? map[k] : ""; });
  }

  var AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  function num(n) {
    var s = String(n);
    if (lang !== "ar") return s;
    return s.replace(/\d/g, function (d) { return AR_DIGITS[+d]; });
  }
  var SUIT_GLYPH = ["♠", "♥", "♦", "♣"];
  var SUIT_NAME = [
    ["بستوني", "spades"], ["كبة", "hearts"], ["ديناري", "diamonds"], ["سباتي", "clubs"]
  ];
  function suitName(s) { return SUIT_NAME[s][lang === "en" ? 1 : 0]; }
  function isRed(s) { return s === 1 || s === 2; }
  /* a negative score reads "-10"; keep the sign on the left of the digits */
  function scoreText(n) {
    var v = num(n);
    return n < 0 ? "\u2066" + v + "\u2069" : v;
  }
  /* "8 لمّات", "لمّتين" (never "٢ لمّتين"), "١١ لمّة" */
  function tricksPhrase(n) {
    if (lang === "en") return n + (n === 1 ? " trick" : " tricks");
    if (n === 2) return "لمّتين";
    return num(n) + " " + trickWord(n);
  }
  function trickWord(n) {
    if (lang === "en") return n === 1 ? "trick" : "tricks";
    if (n === 1) return "لمّة";
    if (n === 2) return "لمّتين";
    if (n >= 3 && n <= 10) return "لمّات";
    return "لمّة";
  }
  function rankText(r) {
    if (r <= 10) return num(r);
    return { 11: "J", 12: "Q", 13: "K", 14: "A" }[r];
  }

  /* ---------------- state ---------------- */
  var lang = "ar";
  var prog = { stars: {}, muted: false, lang: "ar" };
  var level = null, m = null, r = null;
  var rnd = Math.random;
  var busy = false, timer = null;

  /* وضع «مع صديق»: أربع بشوات على نفس الموبايل، وحاجز قبل كل دور */
  var MODE_KEY = "tarneeb.mode";
  var mode = "ai";
  try { mode = localStorage.getItem(MODE_KEY) === "friend" ? "friend" : "ai"; } catch (e) {}
  var gateOk = false, gateUp = false;

  function friend() { return mode === "friend"; }
  function humanSeat(p) { return friend() ? true : p === 0; }
  /* the page moves at a watchable pace; the headless tests ask for ?fast=1 */
  var FAST = /[?&]fast=1/.test(location.search);
  var AI_MS = FAST ? 20 : 620;
  var TRICK_MS = FAST ? 60 : 780;
  var END_MS = FAST ? 60 : 450;
  var lastTrick = null, logRows = [];

  var el = {};
  ["app", "mapScreen", "gameScreen", "levels", "mapBar", "mapProgress", "scoreUs", "scoreThem",
   "scoreTarget", "pipsUs", "table", "trick", "tableMsg", "trumpChip", "bidPanel", "bidTitle",
   "bidSub", "bidNums", "bidPass", "trumpPick", "hand", "meBid", "meTricks", "meHint",
   "overlay", "ovStars", "ovTitle", "ovSub", "ovStats", "ovActions", "toast",
   "brandLogo", "mapLogo", "langBtn", "soundBtn", "restartBtn", "helpBtn", "mapBtn", "log",
   "gate", "gateName", "gateScore", "gateBtn", "modeAi", "modeFriend"
  ].forEach(function (k) { el[k] = document.getElementById(k); });

  /* ---------------- progress ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          prog.stars = d.stars || {};
          prog.muted = !!d.muted;
          prog.lang = d.lang === "en" ? "en" : "ar";
        }
      }
    } catch (e) {}
    lang = prog.lang;
  }
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ stars: prog.stars, muted: prog.muted, lang: lang }));
    } catch (e) {}
  }
  function starsOf(n) { return prog.stars[n] || 0; }
  function unlocked(n) { return n === 1 || starsOf(n - 1) > 0; }
  function clearedCount() {
    var c = 0;
    LEVELS.forEach(function (l) { if (starsOf(l.n) > 0) c++; });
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
    g.gain.exponentialRampToValueAtTime(vol || 0.06, a.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  }
  function sfx(name) {
    if (prog.muted) return;
    if (name === "card") beep("triangle", 320, 0.06, 0.05, 240);
    else if (name === "bid") beep("sine", 520, 0.09, 0.05);
    else if (name === "trick") { beep("triangle", 620, 0.1, 0.05); setTimeout(function () { beep("triangle", 830, 0.12, 0.045); }, 80); }
    else if (name === "win") { beep("triangle", 523, 0.14, 0.06); setTimeout(function () { beep("triangle", 659, 0.14, 0.06); }, 120); setTimeout(function () { beep("triangle", 784, 0.24, 0.06); }, 240); }
    else if (name === "lose") { beep("triangle", 300, 0.22, 0.05, 170); }
    else if (name === "star") beep("sine", 880, 0.16, 0.05, 1180);
  }

  /* ---------------- language ---------------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      if (T[k]) nodes[i].textContent = t(k);
    }
    el.langBtn.querySelector("span").textContent = lang === "ar" ? "EN" : "ع";
    if (friend()) {
      for (var p = 1; p <= 3; p++) {
        var seat = document.getElementById("seat" + p);
        var nm = seat && seat.querySelector(".seat-name");
        if (nm) nm.textContent = seatLabel(p);
      }
      var us = document.querySelector(".score-us .score-k");
      var them = document.querySelector(".score-them .score-k");
      if (us) us.textContent = lang === "en" ? "Team 1" : "فريق ١";
      if (them) them.textContent = lang === "en" ? "Team 2" : "فريق ٢";
    }
    renderMap();
    if (m) { renderScore(); renderSeats(); renderHand(); renderTrick(); renderLog(); renderMe(); }
    if (r && r.phase === "bid" && r.turn === 0) showBidPanel();
    if (r && r.phase === "trump" && r.bidder === 0) showTrumpPanel();
  }

  /* ---------------- levels screen ---------------- */
  function renderMap() {
    el.levels.innerHTML = "";
    var next = 1;
    for (var i = 0; i < LEVELS.length; i++) if (starsOf(LEVELS[i].n) > 0) next = LEVELS[i].n + 1;
    LEVELS.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lvl";
      var open = unlocked(l.n);
      if (!open) b.className += " is-locked";
      if (open && l.n === next) b.className += " is-next";
      var stars = starsOf(l.n);
      var starHtml = '<span class="lvl-stars"><i class="' + (stars > 0 ? "on" : "") + '"></i><i class="' + (stars > 1 ? "on" : "") + '"></i><i class="' + (stars > 2 ? "on" : "") + '"></i></span>';
      b.innerHTML = '<span class="lvl-num">' + num(l.n) + '</span>' +
        '<span class="lvl-target">' + t("target") + " " + num(l.target) + '</span>' + starHtml;
      b.setAttribute("aria-label", t("match") + " " + num(l.n) + " · " + t("target") + " " + num(l.target));
      if (open) b.addEventListener("click", function () { startLevel(l.n); });
      else b.addEventListener("click", function () { toast(t("locked")); });
      el.levels.appendChild(b);
    });
    var pct = Math.round(100 * clearedCount() / LEVELS.length);
    el.mapBar.style.width = pct + "%";
    el.mapProgress.textContent = num(clearedCount()) + " " + (lang === "ar" ? "من" : "of") + " " + num(LEVELS.length);
  }

  /* ---------------- match flow ---------------- */
  /* your partner is a steady player at every level; the three others are
     the difficulty knob */
  function tierOf(p) { return p === 2 ? 3 : level.tier; }

  function startLevel(n) {
    level = LEVELS[n - 1];
    if (!level) return;
    m = E.newMatch({ target: level.target, tier: level.tier, dealer: Math.floor(Math.random() * 4) });
    rnd = Math.random;
    logRows = [];
    el.mapScreen.hidden = true;
    el.gameScreen.hidden = false;
    closeOverlay();
    beginRound();
  }

  function beginRound() {
    clearTimeout(timer);
    closeOverlay();
    busy = false;
    lastTrick = null;
    r = m.round === 0 ? E.startRound(m, rnd) : E.nextRound(m, rnd);
    renderAll();
    step();
  }

  function step() {
    if (!r) return;
    if (r.phase === "redeal") {
      toast(t("redeal"));
      renderAll();
      timer = setTimeout(beginRound, 1100);
      return;
    }
    if (r.phase === "bid") {
      renderAll();
      if (humanSeat(r.turn)) { if (!gateReady(r.turn)) return; showBidPanel(); return; }
      hideBidPanel();
      busy = true;
      timer = setTimeout(function () {
        var b = E.aiBid(r, r.turn, tierOf(r.turn), rnd);
        E.placeBid(r, r.turn, b.pass ? 0 : b.bid);
        sfx("bid");
        busy = false;
        step();
      }, AI_MS);
      return;
    }
    if (r.phase === "trump") {
      renderAll();
      if (humanSeat(r.bidder)) { if (!gateReady(r.bidder)) return; showTrumpPanel(); return; }
      hideBidPanel();
      busy = true;
      timer = setTimeout(function () {
        E.setTrump(r, E.aiTrump(r, r.bidder));
        busy = false;
        sfx("bid");
        step();
      }, AI_MS);
      return;
    }
    if (r.phase === "play") {
      hideBidPanel();
      renderAll();
      if (humanSeat(r.turn)) { busy = false; if (!gateReady(r.turn)) return; return; }
      busy = true;
      timer = setTimeout(function () {
        var c = E.aiPlay(r, r.turn, tierOf(r.turn), rnd);
        E.play(r, m, r.turn, c);
        sfx("card");
        afterPlay();
      }, AI_MS);
      return;
    }
    if (r.phase === "roundOver") {
      hideBidPanel();
      renderAll();
      timer = setTimeout(showRoundResult, END_MS);
    }
  }

  function afterPlay() {
    busy = false;
    if (r.trick.length === 0 && r.trickLog.length) {
      lastTrick = r.trickLog[r.trickLog.length - 1];
      renderTrick();
      sfx("trick");
      timer = setTimeout(function () {
        lastTrick = null;
        renderTrick();
        step();
      }, TRICK_MS);
      return;
    }
    step();
  }

  function humanPlay(card) {
    var seat = friend() ? (r ? r.turn : 0) : 0;
    if (!r || r.phase !== "play" || !humanSeat(r.turn) || busy) return;
    var ok = E.play(r, m, seat, card);
    if (!ok) {
      var okLegal = E.legal(r, seat).some(function (x) { return x.s === card.s && x.r === card.r; });
      toast(okLegal ? t("waiting") : t("followSuit"));
      return;
    }
    sfx("card");
    afterPlay();
  }

  /* ---------------- bidding UI ---------------- */
  function showBidPanel() {
    var bidSeat = friend() ? r.turn : 0;
    el.bidPanel.hidden = false;
    el.tableMsg.textContent = "";
    el.trumpPick.hidden = true;
    el.bidNums.hidden = false;
    el.bidPass.hidden = false;
    el.bidTitle.textContent = friend() ? seatLabel(r.turn) : t("bidTitle");
    el.bidSub.textContent = r.high ? t("bidHigh") + ": " + num(r.high) + " · " + seatName(r.highP) : t("bidNone");
    el.bidNums.innerHTML = "";
    for (var v = E.BID_MIN; v <= E.BID_MAX; v++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bid-num";
      b.textContent = num(v);
      if (v <= r.high) b.disabled = true;
      b.setAttribute("data-v", v);
      b.addEventListener("click", function (ev) {
        var val = +ev.currentTarget.getAttribute("data-v");
        if (val <= r.high) return;
        E.placeBid(r, bidSeat, val);
        sfx("bid");
        hideBidPanel();
        step();
      });
      el.bidNums.appendChild(b);
    }
    el.bidPass.textContent = t("pass");
  }

  function showTrumpPanel() {
    el.bidPanel.hidden = false;
    el.bidNums.hidden = true;
    el.bidPass.hidden = true;
    el.trumpPick.hidden = false;
    el.bidTitle.textContent = friend() ? seatLabel(r.bidder) : t("trumpTitle");
    el.bidSub.textContent = t("trumpSub");
    el.trumpPick.innerHTML = "";
    for (var s = 0; s < 4; s++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "trump-btn" + (isRed(s) ? " red" : "");
      b.innerHTML = "<span>" + SUIT_GLYPH[s] + "</span><small>" + suitName(s) + "</small>";
      b.setAttribute("data-s", s);
      b.addEventListener("click", function (ev) {
        var suit = +ev.currentTarget.getAttribute("data-s");
        E.setTrump(r, suit);
        hideBidPanel();
        sfx("bid");
        step();
      });
      el.trumpPick.appendChild(b);
    }
  }

  function hideBidPanel() { el.bidPanel.hidden = true; }

  /* ---------------- rendering ---------------- */
  function seatName(p) {
    return [t("you"), t("opp1"), t("partner"), t("opp2")][p];
  }

  var SEAT_WORD = ["الأول", "التاني", "التالت", "الرابع"];
  function seatLabel(p) {
    if (!friend()) return seatName(p);
    /* كلمات مش أرقام: ٣ و٤ بيتقروا زي بعض على كارت صغير */
    return lang === "en" ? ["First", "Second", "Third", "Fourth"][p] : SEAT_WORD[p];
  }

  function teamLabel(p) {
    var one = p % 2 === 0;
    if (lang === "en") return one ? "Team 1" : "Team 2";
    return one ? "فريق ١" : "فريق ٢";
  }

  function showGate(seat) {
    gateUp = true;
    el.gateName.textContent = seatLabel(seat);
    el.gateScore.textContent = m ? (lang === "en" ? "Team 1 " : "فريق ١ ") + num(m.scores[0]) + " · " + (lang === "en" ? "Team 2 " : "فريق ٢ ") + num(m.scores[1]) : "";
    el.gate.hidden = false;
    renderAll();
  }

  /* كل دور جديد بيبدأ والحاجز مقفول: بنرفعه مرة واحدة بس لكل دور */
  function gateReady(seat) {
    if (!friend()) return true;
    if (gateOk) { gateOk = false; return true; }
    showGate(seat);
    return false;
  }

  function renderAll() { renderScore(); renderSeats(); renderHand(); renderTrick(); renderMe(); renderLog(); renderTrump(); }

  function renderScore() {
    if (!m) return;
    el.scoreUs.textContent = scoreText(m.scores[0]);
    el.scoreThem.textContent = scoreText(m.scores[1]);
    el.scoreTarget.textContent = t("target") + " " + num(m.target);
    el.pipsUs.style.width = Math.min(100, 100 * m.scores[0] / m.target) + "%";
  }

  function renderSeats() {
    if (!r) return;
    for (var p = 1; p <= 3; p++) {
      var seat = document.getElementById("seat" + p);
      if (!seat) continue;
      var nm = seat.querySelector(".seat-name");
      if (nm && friend()) {
        nm.textContent = seatLabel(p);
        nm.setAttribute("data-team", String(p % 2));
        seat.setAttribute("data-team", String(p % 2));
      }
      seat.classList.toggle("is-turn", (r.phase === "bid" && r.turn === p) || (r.phase === "play" && r.turn === p));
      seat.classList.toggle("is-bidder", r.bidder === p);
      var bidEl = seat.querySelector(".seat-bid");
      var trEl = seat.querySelector(".seat-tricks");
      var b = r.bids[p];
      if (b === null) bidEl.textContent = "";
      else if (b === 0) bidEl.textContent = t("passed");
      else bidEl.textContent = num(b);
      trEl.textContent = r.tricksWon[p] > 0 ? tricksPhrase(r.tricksWon[p]) : "";
    }
  }

  function renderMe() {
    if (!r) return;
    var p = friend() ? r.turn : 0;
    var b = r.bids[p];
    if (friend()) el.meBid.textContent = b === null ? "" : seatLabel(p) + " · " + teamLabel(p) + " " + (b === 0 ? t("passed") : num(b));
    else el.meBid.textContent = b === null ? "" : (b === 0 ? t("passed") : t("youBid") + " " + num(b));
    el.meTricks.textContent = r.tricksWon[p] > 0 ? tricksPhrase(r.tricksWon[p]) : "";
    var hint = "";
    if (r.phase === "bid" && humanSeat(r.turn)) hint = (friend() ? seatLabel(r.turn) + " · " + teamLabel(r.turn) + " · " : "") + t("bidAsk");
    else if (r.phase === "trump" && humanSeat(r.bidder)) hint = (friend() ? seatLabel(r.bidder) + " · " : "") + t("trumpSub");
    else if (r.phase === "play" && humanSeat(r.turn)) hint = (friend() ? seatLabel(r.turn) + " · " + teamLabel(r.turn) + " · " : "") + t("yourTurn") + " · " + t("playPrompt");
    else if (r.phase === "play") hint = seatLabel(r.turn) + " · " + t("waiting");
    el.meHint.textContent = hint;
  }

  function cardEl(card, cls) {
    var d = document.createElement("div");
    d.className = (cls || "card") + (isRed(card.s) ? " red" : "");
    d.innerHTML = '<span class="c-idx"><b>' + rankText(card.r) + '</b><i>' + SUIT_GLYPH[card.s] + '</i></span>' +
      '<span class="c-big">' + SUIT_GLYPH[card.s] + '</span>';
    return d;
  }

  function renderHand() {
    if (!r) { el.hand.innerHTML = ""; return; }
    /* والحاجز مرفوع مفيش إيد بتترسم خالص */
    if (friend() && gateUp) { el.hand.innerHTML = ""; return; }
    var seatNow = friend() ? r.turn : 0;
    var hand = r.hands[seatNow] || [];
    /* هامش ١٢ من كل ناحية: الكارت الأول والتاني ما يلمسوش حرف الشاشة */
    var PAD = 12;
    var W = (el.hand.clientWidth || 370) - PAD * 2;
    var cw = Math.max(40, Math.min(62, Math.round(W * 0.148)));
    var step = hand.length > 1 ? Math.min((W - cw - 2) / (hand.length - 1), cw * 0.68) : 0;
    var total = cw + step * Math.max(0, hand.length - 1);
    var start = Math.max(PAD, (W - total) / 2 + PAD);
    el.hand.style.setProperty("--cw", cw + "px");
    el.hand.innerHTML = "";
    var legalList = (r.phase === "play" && humanSeat(r.turn) && !busy) ? E.legal(r, r.turn) : null;
    hand.forEach(function (card, i) {
      var d = cardEl(card, "card");
      d.style.insetInlineStart = Math.round(start + i * step) + "px";
      d.style.zIndex = String(10 + i);
      if (legalList) {
        var ok = legalList.some(function (x) { return x.s === card.s && x.r === card.r; });
        d.classList.add(ok ? "is-playable" : "is-dim");
      }
      d.addEventListener("click", function () {
        if (!legalList) return;
        var ok2 = legalList.some(function (x) { return x.s === card.s && x.r === card.r; });
        if (!ok2) {
          d.classList.add("is-shake");
          setTimeout(function () { d.classList.remove("is-shake"); }, 320);
          toast(t("followSuit"));
          return;
        }
        humanPlay(card);
      });
      el.hand.appendChild(d);
    });
  }

  function renderTrick() {
    var slots = el.trick.querySelectorAll(".trick-slot");
    for (var i = 0; i < slots.length; i++) slots[i].innerHTML = "";
    if (!r) return;
    var trick = r.trick.length ? r.trick : (lastTrick ? lastTrick.cards : null);
    if (!trick) return;
    var winP = lastTrick ? lastTrick.p : -1;
    trick.forEach(function (item) {
      var slot = el.trick.querySelector('.trick-slot[data-seat="' + item.p + '"]');
      if (!slot) return;
      var d = cardEl(item.c, "pcard");
      if (lastTrick && item.p === winP) d.classList.add("is-win");
      slot.appendChild(d);
    });
  }

  function renderTrump() {
    if (!r || r.trump < 0) { el.trumpChip.hidden = true; return; }
    el.trumpChip.hidden = false;
    el.trumpChip.textContent = t("trumpIs") + " " + SUIT_GLYPH[r.trump] + " " + suitName(r.trump);
  }

  function renderLog() {
    el.log.innerHTML = "";
    if (!logRows.length) {
      var empty = document.createElement("li");
      empty.className = "is-empty";
      empty.textContent = lang === "en" ? "No rounds yet" : "مفيش جولات لسه";
      el.log.appendChild(empty);
      return;
    }
    logRows.forEach(function (row) {
      var li = document.createElement("li");
      if (row.mine) li.className = "mine";
      li.innerHTML = row.html;
      el.log.appendChild(li);
    });
  }

  function tableMsg(text) { el.tableMsg.textContent = text || ""; }

  /* ---------------- results ---------------- */
  function sentenceFor(res) {
    var mine = res.team === 0;
    if (res.note) {
      return fmt(t(res.note), {
        bid: num(res.bid), got: tricksPhrase(res.got),
        opp: num(res.oppPts), to: res.team === 0 ? t("toUs") : t("toThem")
      });
    }
    var key = mine ? (res.made ? "usMade" : "usMiss") : (res.made ? "themMade" : "themMiss");
    return fmt(t(key), {
      bid: num(res.bid), got: tricksPhrase(res.got),
      pts: num(Math.abs(res.pts)), opp: num(res.oppPts)
    });
  }

  function showRoundResult() {
    var res = r.result;
    if (!res) return;
    var line = sentenceFor(res);
    logRows.push({
      mine: res.team === 0,
      html: "<b>" + t("roundTitle") + " " + num(m.round) + "</b><br>" + line
    });
    renderLog();
    tableMsg(line);
    if (m.over) { setTimeout(showMatchResult, 700); return; }
    showOverlay({
      title: t("roundTitle"),
      sub: line,
      stats: fmt(t("matchLine"), { us: scoreText(m.scores[0]), them: scoreText(m.scores[1]) }),
      actions: [{ label: t("nextRound"), cls: "primary", fn: beginRound }]
    });
  }

  function starCount() {
    var opp = m.scores[1];
    if (opp <= level.star3) return 3;
    if (opp <= level.star2) return 2;
    return 1;
  }

  function showMatchResult() {
    var won = m.winner === 0;
    var line = fmt(t("matchLine"), { us: scoreText(m.scores[0]), them: scoreText(m.scores[1]) });
    var last = m.history.length ? sentenceFor(r.result) : "";
    var stars = won ? starCount() : 0;
    if (won) {
      prog.stars[level.n] = Math.max(starsOf(level.n), stars);
      save();
      sfx("win");
    } else {
      sfx("lose");
    }
    var title = won ? t("winTitle") : t("loseTitle");
    var sub = won
      ? (lang === "ar"
        ? "خلصت الماتش " + line + ". " + last
        : "You closed it out " + line + ". " + last)
      : (lang === "ar"
        ? "الماتش راح " + line + ". جرّب تاني، المزايدة هي اللي بتفرق."
        : "The match went " + line + ". Try again, the bidding is what decides it.");
    var actions = [];
    if (won && level.n < LEVELS.length) actions.push({ label: t("nextLevel"), cls: "primary", fn: function () { startLevel(level.n + 1); } });
    actions.push({ label: t("again"), cls: won ? "" : "primary", fn: function () { startLevel(level.n); } });
    if (won) actions.push({ label: t("share"), cls: "", fn: function () { shareCard(stars, line); } });
    actions.push({ label: t("backToLevels"), cls: "", fn: goMap });
    showOverlay({ title: title, sub: sub, stars: won ? stars : 0, stats: t("starLine") + " " + num(m.scores[1]), actions: actions });
    renderMap();
  }

  function showHelp() {
    var html = '<div class="ov-help">' + ["h1", "h2", "h3", "h4", "h5", "h6"].map(function (k) {
      return "<p>" + t(k) + "</p>";
    }).join("") + "</div>";
    showOverlay({ title: t("helpTitle"), html: html, actions: [{ label: t("backToLevels"), cls: "primary", fn: closeOverlay }] });
  }

  function showOverlay(o) {
    el.ovTitle.textContent = o.title || "";
    el.ovSub.textContent = o.sub || "";
    el.ovStats.textContent = o.stats || "";
    el.ovStars.innerHTML = "";
    var n = o.stars || 0;
    if (n) {
      for (var i = 0; i < 3; i++) {
        var s = document.createElement("i");
        if (i < n) s.className = "on";
        el.ovStars.appendChild(s);
      }
    }
    el.ovActions.innerHTML = "";
    if (o.html) {
      var box = document.createElement("div");
      box.innerHTML = o.html;
      el.ovActions.appendChild(box);
    }
    (o.actions || []).forEach(function (a) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ov-btn" + (a.cls ? " " + a.cls : "");
      b.textContent = a.label;
      b.addEventListener("click", a.fn);
      el.ovActions.appendChild(b);
    });
    el.overlay.classList.add("is-open");
    el.overlay.setAttribute("aria-hidden", "false");
  }
  function closeOverlay() {
    el.overlay.classList.remove("is-open");
    el.overlay.setAttribute("aria-hidden", "true");
  }

  function goMap() {
    clearTimeout(timer);
    closeOverlay();
    el.gameScreen.hidden = true;
    el.mapScreen.hidden = false;
    m = null; r = null;
    renderMap();
  }

  /* ---------------- share card ---------------- */
  function shareCard(stars, line) {
    var c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    var g = c.getContext("2d");
    var W = c.width, H = c.height;
    var grad = g.createRadialGradient(W / 2, H * 0.35, 60, W / 2, H * 0.5, H * 0.8);
    grad.addColorStop(0, "#13604f");
    grad.addColorStop(0.55, "#10231A");
    grad.addColorStop(1, "#041a16");
    g.fillStyle = grad; g.fillRect(0, 0, W, H);

    g.strokeStyle = "rgba(168, 181, 74,.55)"; g.lineWidth = 6;
    g.strokeRect(46, 46, W - 92, H - 92);
    g.strokeStyle = "rgba(168, 181, 74,.22)"; g.lineWidth = 2;
    g.strokeRect(66, 66, W - 132, H - 132);

    g.textAlign = "center";
    g.fillStyle = "#D8DEAE";
    g.font = '700 96px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    g.fillText("طرنيب", W / 2, 250);
    g.font = '400 34px "IBM Plex Sans Arabic", sans-serif';
    g.fillStyle = "rgba(246, 241, 228,.6)";
    g.fillText("TARNEEB", W / 2, 300);

    /* stars */
    var cx = W / 2 - 110;
    for (var i = 0; i < 3; i++) {
      drawStar(g, cx + i * 110, 400, 34, i < stars ? "#A8B54A" : "rgba(246, 241, 228,.16)");
    }

    g.fillStyle = "#F6F1E4";
    g.font = '700 62px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    g.fillText(lang === "ar" ? "ماتش " + num(level.n) : "Match " + level.n, W / 2, 540);
    g.font = '400 44px "IBM Plex Sans Arabic", sans-serif';
    g.fillStyle = "rgba(246, 241, 228,.85)";
    g.fillText(line, W / 2, 620);

    g.font = '400 40px "IBM Plex Sans Arabic", sans-serif';
    g.fillStyle = "rgba(246, 241, 228,.6)";
    g.fillText(lang === "ar" ? "الخصوم وقفوا عند " + num(m.scores[1]) : "Opponents finished on " + m.scores[1], W / 2, 700);

    g.fillStyle = "rgba(168, 181, 74,.75)";
    g.font = '400 32px "IBM Plex Sans Arabic", sans-serif';
    g.fillText("tantawe.pages.dev/games/tarneeb", W / 2, H - 110);
    g.fillStyle = "rgba(246, 241, 228,.4)";
    g.font = '400 26px "IBM Plex Sans Arabic", sans-serif';
    g.fillText("TANTAWE", W / 2, H - 70);

    c.toBlob(function (blob) {
      if (!blob) return;
      var name = "tarneeb-" + level.n + ".png";
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      var text = fmt(t("shareText"), { line: line, n: num(level.n) });
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: text }).catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast(lang === "ar" ? "الصورة اتحفظت" : "Image saved");
    }, "image/png");
  }

  function drawStar(g, x, y, r, color) {
    g.save();
    g.translate(x, y);
    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var rad = i % 2 ? r * 0.45 : r;
      g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.restore();
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove("is-on"); }, 1800);
  }

  /* ---------------- wiring ---------------- */
  el.langBtn.addEventListener("click", function () {
    lang = lang === "ar" ? "en" : "ar";
    prog.lang = lang;
    save();
    applyLang();
  });
  el.soundBtn.addEventListener("click", function () {
    prog.muted = !prog.muted;
    el.soundBtn.setAttribute("aria-pressed", prog.muted ? "false" : "true");
    save();
    if (!prog.muted) sfx("bid");
  });
  el.gateBtn.addEventListener("click", function () {
    gateUp = false;
    el.gate.hidden = true;
    gateOk = true;
    sfx("tap");
    step();
  });
  function setMode(v) {
    mode = v === "friend" ? "friend" : "ai";
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    gateOk = false; gateUp = false;
    if (el.gate) el.gate.hidden = true;
    el.modeAi.classList.toggle("is-on", mode === "ai");
    el.modeFriend.classList.toggle("is-on", mode === "friend");
    el.modeAi.setAttribute("aria-pressed", mode === "ai" ? "true" : "false");
    el.modeFriend.setAttribute("aria-pressed", mode === "friend" ? "true" : "false");
    if (r) goMap();          /* تغيير الوضع في نص ماتش بيرجّعك للماتشات */
    else { applyLang(); renderMap(); }
  }
  el.modeAi.addEventListener("click", function () { if (mode !== "ai") { sfx("tap"); setMode("ai"); } });
  el.modeFriend.addEventListener("click", function () { if (mode !== "friend") { sfx("tap"); setMode("friend"); } });

  el.restartBtn.addEventListener("click", function () { if (level) startLevel(level.n); });
  el.helpBtn.addEventListener("click", showHelp);
  el.mapBtn.addEventListener("click", goMap);
  el.overlay.addEventListener("click", function (e) { if (e.target === el.overlay) closeOverlay(); });
  window.addEventListener("resize", function () { if (r) { renderHand(); } });

  load();
  el.brandLogo.innerHTML = B.logo || "";
  el.mapLogo.innerHTML = B.logo || "";
  el.soundBtn.setAttribute("aria-pressed", prog.muted ? "false" : "true");
  applyLang();
  renderMap();
  el.modeAi.classList.toggle("is-on", mode === "ai");
  el.modeFriend.classList.toggle("is-on", mode === "friend");

  /* a small hook so the headless tests can drive the same page */
  window.TB_UI = {
    start: startLevel,
    state: function () { return { m: m, r: r, level: level, busy: busy }; },
    play: humanPlay,
    bid: function (v) { if (r && r.phase === "bid" && humanSeat(r.turn)) { E.placeBid(r, friend() ? r.turn : 0, v); hideBidPanel(); step(); } },
    trump: function (s) { if (r && r.phase === "trump" && humanSeat(r.bidder)) { E.setTrump(r, s); hideBidPanel(); step(); } },
    legal: function () { return r && r.phase === "play" && humanSeat(r.turn) ? E.legal(r, r.turn) : []; },
    mode: function () { return mode; },
    setMode: setMode,
    seat: function () { return r ? r.turn : -1; },
    gateUp: function () { return gateUp; },
    dismissGate: function () { el.gateBtn.click(); },
    overlayOpen: function () { return el.overlay.classList.contains("is-open"); },
    overlayAction: function (i) {
      var b = el.ovActions.querySelectorAll(".ov-btn");
      if (b[i]) b[i].click();
    },
    stars: starsOf
  };
})();
