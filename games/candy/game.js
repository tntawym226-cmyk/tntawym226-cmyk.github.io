/* SUGARFALL (حلاوة) — match-3. Original canvas art, no dependencies, no build step.
   Sections: text · levels · state · audio · art · board · rules · input · draw · ui */
(function () {
  "use strict";

  var BRAND = window.HALWA || {};
  var COLS = 8, ROWS = 8, NCOL = 6;
  var SAVE_KEY = "halwa-save-v1";

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function K(r, c) { return r * 16 + c; }
  function KR(k) { return Math.floor(k / 16); }
  function KC(k) { return k % 16; }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  /* ============================ text ============================ */
  var TXT = {
    ar: {
      tagline: "لعبة الحلويات",
      intro: "اسحب حلويتين متجاورتين، أو دوس على واحدة وبعدها التانية، عشان تبدّل مكانهم. لازم التبديل يعمل ٣ في صف.",
      tip: "٤ في صف = قاضية صف أو عمود · ٥ في صف = قنبلة ألوان · L أو T = مفرقعة ٩ مربعات · صاروخ = يشيل صفه كله",
      level: "مستوى", moves: "حركات", score: "نقط",
      settings: "الإعدادات", volume: "مستوى الصوت", sound: "الصوت",
      reach: "اوصل", jelly: "جيلي", collect: "اجمع",
      restart: "من الأول", help: "طريقة اللعب", mapShort: "المستويات",
      won: "برافو!", wonSub: "خلصت المستوى {n}",
      almost: "فاضل حركتين!", almostSub: "قربت خلاص. خد ٥ حركات زيادة من رصيدك اليومي.",
      addFive: "+٥ حركات", rescueChip: "فاضل {n} النهاردة",
      lost: "خلصت الحركات", lostSub: "كنت قريب. جرّب خطة تانية.",
      next: "المستوى اللي بعده", retry: "حاول تاني", toMap: "خريطة المستويات", close: "تمام",
      locked: "مقفول", best: "أحسن نتيجة", levelScore: "النقط", movesUsed: "حركات فاضلة",
      reshuffle: "مفيش حركة… بنخلط اللوحة",
      drop: "شيل", bring: "وصّل", frozen: "دي متجمّدة، فكّها الأول", lockOpen: "القفل اتفتح!", lockChip: "قفل",
      hammer: "مطرقة", shuffle: "خلط", addMoves: "+٣ حركات",
      noBoost: "خلصت", pickCell: "دوس على حلوية عشان تشيلها",
      combo: "كومبو",
      helpTitle: "طريقة اللعب",
      h1: "اسحب حلويتين متجاورتين، أو دوس على واحدة وبعدها التانية. التبديل لازم يعمل ٣ على الأقل.",
      h2: "٤ في صف: قاضية تشيل صف كامل أو عمود كامل.",
      h3: "شكل L أو T: قنبلة تشيل ٩ مربعات حوالينها.",
      h4: "٥ في صف: قنبلة ألوان، تشيل كل حلويات لون واحد من اللوحة.",
      h6: "صاروخ: بيبقى جاهز على اللوحة من أول المستوى. أول ما تشيله بيطير ويشيل صفه كله معاه.",
      h5: "لو خلصت الحركات قبل ما توصل للهدف، المستوى بيتعاد من غير ما تخسر نجومك.",
      done: "خلصت", lockedMsg: "خلّص المستوى اللي قبله الأول"
    },
    en: {
      settings: "Settings", volume: "Volume", sound: "Sound",
      tagline: "The sweets game",
      intro: "Swipe two neighbouring sweets, or tap one then the other, to swap them. The swap has to make a line of 3.",
      tip: "4 in a line = row or column clearer · 5 = colour bomb · L or T = 9-square popper · rocket = wipes its row",
      level: "Level", moves: "Moves", score: "Score",
      reach: "Reach", jelly: "Jelly", collect: "Collect",
      restart: "Restart", help: "How to play", mapShort: "Levels",
      won: "Nice one!", wonSub: "Level {n} cleared",
      almost: "So close!", almostSub: "Take 5 more moves from today's allowance.",
      addFive: "+5 moves", rescueChip: "{n} left today",
      lost: "Out of moves", lostSub: "So close. Try a different plan.",
      next: "Next level", retry: "Try again", toMap: "Level map", close: "Got it",
      locked: "Locked", best: "Best", levelScore: "Score", movesUsed: "Moves left",
      reshuffle: "No moves left — reshuffling",
      drop: "Clear", bring: "Bring", frozen: "That one is frozen — break the ice first", lockOpen: "Lock opened!", lockChip: "Lock",
      hammer: "Hammer", shuffle: "Shuffle", addMoves: "+3 moves",
      noBoost: "Used up", pickCell: "Tap a sweet to clear it",
      combo: "combo",
      helpTitle: "How to play",
      h1: "Swipe two neighbouring sweets, or tap one then the other. The swap must make a line of 3.",
      h2: "4 in a line: a clearer that wipes a whole row or column.",
      h3: "An L or T shape: a bomb that wipes the 9 squares around it.",
      h4: "5 in a line: a colour bomb that clears every sweet of one colour.",
      h6: "Rocket: it sits on the board from the start. Clear it and it launches, wiping its whole row.",
      h5: "If you run out of moves before the goal, the level restarts and you keep your stars.",
      done: "Cleared", lockedMsg: "Clear the level before it first"
    }
  };
  var TIPS = {
    ar: [
      { ic: "☰", txt: "٤ في صف = قاضية صف أو عمود" },
      { ic: "★", txt: "٥ في صف = قنبلة ألوان" },
      { ic: "✳", txt: "L أو T = مفرقعة ٩ مربعات" },
      { ic: "▲", txt: "صاروخ = يشيل صفه كله" },
      { ic: "⤓", txt: "المكوّن = وصّله لآخر صف" }
    ],
    en: [
      { ic: "☰", txt: "4 in a line = row or column clearer" },
      { ic: "★", txt: "5 in a line = colour bomb" },
      { ic: "✳", txt: "L or T = 9-square popper" },
      { ic: "▲", txt: "Rocket = wipes its whole row" },
      { ic: "⤓", txt: "Ingredient = bring it to the bottom row" }
    ]
  };
  var LANG = "ar";
  function t(k) { return (TXT[LANG] && TXT[LANG][k]) || TXT.en[k] || k; }

  /* ============================ levels ============================ */
  var LEVELS = [
    /* 1-11 · The basics */
    { moves: 24, goal: { type: "score", target: 2000 } },
    { moves: 22, goal: { type: "score", target: 3500 } },
    { moves: 26, goal: { type: "jelly", pattern: "center", layers: 1 } },
    { moves: 22, goal: { type: "collect", need: { 0: 15 } } },
    { moves: 24, goal: { type: "score", target: 4500 } },
    { moves: 26, goal: { type: "jelly", pattern: "checker", layers: 1 } },
    { moves: 24, goal: { type: "collect", need: { 0: 14, 4: 14 } } },
    { moves: 22, goal: { type: "score", target: 5500 } },
    { moves: 26, goal: { type: "ingredients", count: 3 } },
    { moves: 24, goal: { type: "jelly", pattern: "border", layers: 1 } },
    { moves: 26, goal: { type: "score", target: 6000 }, goal2: { type: "jelly", pattern: "center", layers: 1 } },
    /* 12-22 · Ice */
    { moves: 22, goal: { type: "score", target: 6000 }, ice: { pattern: "corners", layers: 1 } },
    { moves: 26, goal: { type: "jelly", pattern: "center", layers: 2 }, ice: { pattern: "ring", layers: 1 } },
    { moves: 24, goal: { type: "collect", need: { 2: 18, 5: 18 } }, ice: { pattern: "edges", layers: 1 } },
    { moves: 22, goal: { type: "score", target: 7000 }, ice: { pattern: "corners", layers: 1 } },
    { moves: 28, goal: { type: "jelly", pattern: "diamond", layers: 1 }, ice: { pattern: "edges", layers: 1 } },
    { moves: 24, goal: { type: "ingredients", count: 4 }, ice: { pattern: "corners", layers: 1 } },
    { moves: 26, goal: { type: "collect", need: { 1: 16, 3: 16 } }, ing: 2 },
    { moves: 24, goal: { type: "score", target: 8000 }, goal2: { type: "collect", need: { 0: 12 } } },
    { moves: 28, goal: { type: "jelly", pattern: "checker", layers: 2 } },
    { moves: 26, goal: { type: "ingredients", count: 5 }, ice: { pattern: "ring", layers: 1 } },
    { moves: 24, goal: { type: "score", target: 8500 }, ice: { pattern: "checker", layers: 1 } },
    /* 23-33 · Heavy ice and locks */
    { moves: 26, goal: { type: "jelly", pattern: "center", layers: 2 }, ice: { pattern: "corners", layers: 2 } },
    { moves: 28, goal: { type: "collect", need: { 0: 20, 3: 20 } }, lockColor: { color: 4, need: 12 } },
    { moves: 26, goal: { type: "score", target: 9000 }, ice: { pattern: "edges", layers: 2 } },
    { moves: 30, goal: { type: "jelly", pattern: "border", layers: 2 }, lockColor: { color: 1, need: 14 } },
    { moves: 26, goal: { type: "ingredients", count: 5 }, ice: { pattern: "ring", layers: 2 } },
    { moves: 24, goal: { type: "collect", need: { 2: 22, 5: 22 } }, ice: { pattern: "corners", layers: 2 } },
    { moves: 28, goal: { type: "jelly", pattern: "diamond", layers: 2 }, ice: { pattern: "ring", layers: 1 } },
    { moves: 26, goal: { type: "score", target: 10000 }, ice: { pattern: "checker", layers: 2 }, lockColor: { color: 0, need: 16 } },
    { moves: 30, goal: { type: "jelly", pattern: "checker", layers: 2 }, lockColor: { color: 3, need: 12 } },
    { moves: 26, goal: { type: "ingredients", count: 6 }, ice: { pattern: "edges", layers: 2 }, ing: 2 },
    { moves: 28, goal: { type: "collect", need: { 1: 18, 4: 18 } }, goal2: { type: "jelly", pattern: "checker", layers: 1 }, ice: { pattern: "ring", layers: 2 } },
    /* 34-44 · Rockets and peppermints */
    { moves: 26, goal: { type: "score", target: 10000 }, rockets: 2 },
    { moves: 28, goal: { type: "jelly", pattern: "border", layers: 2 }, ice: { pattern: "corners", layers: 1 }, rockets: 3 },
    { moves: 26, goal: { type: "collect", need: { 1: 18, 5: 18 } }, ing: 2, rockets: 2 },
    { moves: 28, goal: { type: "ingredients", count: 6 }, ice: { pattern: "checker", layers: 2 }, rockets: 3 },
    { moves: 26, goal: { type: "score", target: 12000 }, ice: { pattern: "edges", layers: 2 }, ing: 3, rockets: 2 },
    { moves: 30, goal: { type: "jelly", pattern: "diamond", layers: 2 }, ice: { pattern: "ring", layers: 1 }, rockets: 3 },
    { moves: 26, goal: { type: "collect", need: { 0: 16, 2: 16, 4: 16 } }, rockets: 2 },
    { moves: 28, goal: { type: "ingredients", count: 6 }, ice: { pattern: "corners", layers: 2 }, ing: 2 },
    { moves: 26, goal: { type: "score", target: 11000 }, lockColor: { color: 5, need: 14 }, rockets: 2 },
    { moves: 30, goal: { type: "jelly", pattern: "center", layers: 2 }, goal2: { type: "collect", need: { 3: 14 } }, ice: { pattern: "edges", layers: 2 } },
    { moves: 28, goal: { type: "ingredients", count: 6 }, ice: { pattern: "ring", layers: 2 }, rockets: 4 },
    /* 45-55 · Two goals at once */
    { moves: 28, goal: { type: "score", target: 11000 }, goal2: { type: "jelly", pattern: "checker", layers: 1 }, ice: { pattern: "corners", layers: 1 } },
    { moves: 28, goal: { type: "ingredients", count: 6 }, goal2: { type: "collect", need: { 0: 14 } }, ice: { pattern: "edges", layers: 2 } },
    { moves: 26, goal: { type: "jelly", pattern: "diamond", layers: 2 }, goal2: { type: "collect", need: { 2: 14 } }, rockets: 2 },
    { moves: 30, goal: { type: "score", target: 11500 }, goal2: { type: "ingredients", count: 5 }, ice: { pattern: "checker", layers: 2 } },
    { moves: 28, goal: { type: "jelly", pattern: "border", layers: 2 }, goal2: { type: "collect", need: { 1: 16, 4: 16 } }, lockColor: { color: 0, need: 12 } },
    { moves: 26, goal: { type: "ingredients", count: 6 }, goal2: { type: "jelly", pattern: "center", layers: 1 }, ing: 2 },
    { moves: 32, goal: { type: "score", target: 11000 }, goal2: { type: "jelly", pattern: "border", layers: 1 }, ice: { pattern: "ring", layers: 2 }, rockets: 3 },
    { moves: 28, goal: { type: "collect", need: { 0: 14, 3: 14, 5: 14 } }, goal2: { type: "jelly", pattern: "checker", layers: 1 }, ice: { pattern: "corners", layers: 1 } },
    { moves: 30, goal: { type: "ingredients", count: 6 }, goal2: { type: "jelly", pattern: "diamond", layers: 1 }, lockColor: { color: 2, need: 14 } },
    { moves: 28, goal: { type: "score", target: 12500 }, goal2: { type: "collect", need: { 2: 12 } }, ice: { pattern: "edges", layers: 2 }, rockets: 2 },
    { moves: 30, goal: { type: "jelly", pattern: "checker", layers: 2 }, goal2: { type: "ingredients", count: 5 }, ice: { pattern: "checker", layers: 2 } },
    /* 56-66 · The last stretch */
    { moves: 28, goal: { type: "score", target: 12500 }, ice: { pattern: "edges", layers: 2 }, ing: 3, rockets: 3 },
    { moves: 32, goal: { type: "jelly", pattern: "border", layers: 2 }, ice: { pattern: "corners", layers: 2 }, lockColor: { color: 4, need: 16 } },
    { moves: 28, goal: { type: "ingredients", count: 6 }, ice: { pattern: "checker", layers: 2 }, rockets: 3 },
    { moves: 28, goal: { type: "score", target: 13500 }, goal2: { type: "collect", need: { 0: 16 } }, ice: { pattern: "ring", layers: 2 }, ing: 2 },
    { moves: 34, goal: { type: "jelly", pattern: "diamond", layers: 2 }, goal2: { type: "score", target: 12500 }, ice: { pattern: "corners", layers: 1 }, ing: 2, rockets: 4 },
    { moves: 28, goal: { type: "collect", need: { 1: 20, 5: 20 } }, ice: { pattern: "edges", layers: 2 }, rockets: 3 },
    { moves: 30, goal: { type: "ingredients", count: 6 }, goal2: { type: "jelly", pattern: "checker", layers: 1 }, lockColor: { color: 3, need: 14 } },
    { moves: 30, goal: { type: "score", target: 14500 }, ice: { pattern: "checker", layers: 2 }, ing: 3, rockets: 2 },
    { moves: 32, goal: { type: "jelly", pattern: "checker", layers: 2 }, ice: { pattern: "ring", layers: 2 }, rockets: 3 },
    { moves: 30, goal: { type: "ingredients", count: 6 }, goal2: { type: "collect", need: { 2: 18 } }, ice: { pattern: "corners", layers: 2 } },
    { moves: 36, goal: { type: "jelly", pattern: "center", layers: 2 }, goal2: { type: "score", target: 16000 }, ice: { pattern: "edges", layers: 2 }, ing: 3, rockets: 4 }
  ];

  /* الأبواب: كل باب بيعلّم قاعدة واحدة، والقاعدة بتفضل بعده */
  var BLOCKS = [
    { from: 1, to: 11, name: { ar: "الأساسيات", en: "The basics" },
      rule: { ar: "مطابقة ٣ وأكتر، وهدف جديد في كل مستوى", en: "Match three or more; a new goal each level" } },
    { from: 12, to: 22, name: { ar: "التلج", en: "Ice" },
      rule: { ar: "حلويات متجمدة مش بتتحرك غير لما تتكسر", en: "Frozen sweets that cannot move until they break" } },
    { from: 23, to: 33, name: { ar: "التلج التقيل والقفل", en: "Heavy ice and locks" },
      rule: { ar: "تلج محتاج كسرتين، وخلايا مقفولة بلون بتتفتح لما تنضّف اللون ده", en: "Ice takes two hits, and colour locks open only when you clear that colour" } },
    { from: 34, to: 44, name: { ar: "الصواريخ والحلويات", en: "Rockets and peppermints" },
      rule: { ar: "صواريخ جاهزة على اللوحة، وحلويات محتاجة كسرتين عشان تتشال", en: "Rockets sit on the board ready, and peppermints need two clears" } },
    { from: 45, to: 55, name: { ar: "هدفين في مستوى", en: "Two goals at once" },
      rule: { ar: "هدفين مع بعض في نفس المستوى، والحركات على قدّهم", en: "Two goals in the same level, with the moves to match" } },
    { from: 56, to: 66, name: { ar: "آخر الشوط", en: "The last stretch" },
      rule: { ar: "كل حاجة مع بعض، وأقل حركات في اللعبة", en: "Everything together, with the tightest moves in the game" } }
  ];



  /* ice: frozen sweets that cannot be swapped. Never on the bottom row,
     so an ingredient can always reach it. */
  var ICE = {
    corners: function (r, c) { return (r < 2 || r > 5) && (c < 2 || c > 5); },
    ring: function (r, c) { return r === 1 || r === 6; },
    edges: function (r, c) { return c === 0 || c === COLS - 1; },
    checker: function (r, c) { return (r + c) % 2 === 0 && r < 4; }
  };

  var PATTERN = {
    center: function (r, c) { return r >= 2 && r <= 5 && c >= 2 && c <= 5; },
    checker: function (r, c) { return (r + c) % 2 === 0; },
    border: function (r, c) { return r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1; },
    diamond: function (r, c) { return Math.abs(r - 3.5) + Math.abs(c - 3.5) <= 3.4; }
  };

  /* ============================ sweets ============================ */
  var SWEETS = [
    { a: "#FF7A8F", b: "#B0112F", shape: "bonbon", name: { ar: "فراولة", en: "Strawberry" } },
    { a: "#FFB067", b: "#C0561A", shape: "hex", name: { ar: "كراميل", en: "Caramel" } },
    { a: "#FFDD5C", b: "#C08A00", shape: "star", name: { ar: "ليمون", en: "Lemon" } },
    { a: "#6FE39A", b: "#1E7A46", shape: "square", name: { ar: "نعناع", en: "Mint" } },
    { a: "#68BEFF", b: "#1B5FA8", shape: "drop", name: { ar: "توت", en: "Blueberry" } },
    { a: "#C39BFF", b: "#6A3BC0", shape: "flower", name: { ar: "عنب", en: "Grape" } }
  ];

  /* ============================ state ============================ */
  var canvas, ctx, dpr = 1, CS = 44, BW = 0, BH = 0;
  var sprites = [];
  var grid = [], jelly = [], jellyTotal = 0;
  var locked = [], iceLeft = 0;
  /* قفل بلون: خلايا مقفولة لحد ما تنضّف عدد معين من لون معيّن */
  var lockKind = [], lockColor = -1, lockLeft = 0, lockNeed = 0, lockCells = [];
  var ingredientsLeft = 0, ingredientsTotal = 0;
  var boosters = { hammer: 2, shuffle: 1, moves: 1 };
  var flowId = 0;
  var hammerMode = false, hint = null, idleAt = 0;
  var levelIdx = 0, movesLeft = 0, movesStart = 0, score = 0, collected = {}, goal = null, goal2 = null;
  var mode = "map";                 // map | play | over
  var busy = false, selected = -1;
  var particles = [], floats = [], confetti = [];
  var uid = 1, comboCount = 0, shake = 0, clock = 0, rocketsOn = 0;
  var soundOn = true;
  var save = { levels: {}, unlocked: 1, sound: true, volume: 0.5 };
  var last = 0, rafId = 0;

  /* ============================ storage ============================ */
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") {
          if (o.levels) save.levels = o.levels;
          if (o.rescue && typeof o.rescue.left === "number") save.rescue = o.rescue;
          if (typeof o.unlocked === "number") save.unlocked = clamp(o.unlocked, 1, LEVELS.length);
          if (typeof o.sound === "boolean") save.sound = o.sound;
          if (typeof o.volume === "number") save.volume = clamp(o.volume, 0, 1);
        }
      }
    } catch (e) {}
    soundOn = save.sound !== false;
  }
  function persist() {
    save.sound = soundOn;
    save.volume = clamp(save.volume, 0, 1);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }
  function starsOf(i) { var r = save.levels[i]; return r && r.stars ? r.stars : 0; }
  function bestOf(i) { var r = save.levels[i]; return r && r.best ? r.best : 0; }

  /* ============================ audio ============================ */
  var actx = null, master = null;
  function audio() {
    if (actx === false) return null;
    if (!actx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        actx = new AC();
        master = actx.createGain();
        master.gain.value = soundOn ? save.volume : 0;
        master.connect(actx.destination);
      } catch (e) { actx = false; return null; }
    }
    if (actx.state === "suspended" && actx.resume) actx.resume();
    return actx;
  }
  /* مستوى الصوت بيتحكم في مخرج الصوت كله من مكان واحد */
  function applyVolume() {
    if (master && master.gain) master.gain.value = soundOn ? clamp(save.volume, 0, 1) : 0;
  }
  function tone(freq, dur, type, gain, slideTo, delay) {
    if (!soundOn) return;
    var a = audio(); if (!a) return;
    var t0 = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.09, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, gain, freq) {
    if (!soundOn) return;
    var a = audio(); if (!a) return;
    var n = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, n, a.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = a.createBufferSource(); src.buffer = buf;
    var f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 900; f.Q.value = 0.9;
    var g = a.createGain(); g.gain.value = gain || 0.14;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }
  function sfx(kind, n) {
    switch (kind) {
      case "tap": tone(660, 0.05, "triangle", 0.04); break;
      case "swap": tone(520, 0.09, "triangle", 0.05, 720); break;
      case "nope": tone(170, 0.13, "sawtooth", 0.045, 120); break;
      case "match": tone(420 * Math.pow(1.13, Math.min(7, (n || 1) - 1)), 0.16, "sine", 0.085, 640 * Math.pow(1.13, Math.min(7, (n || 1) - 1))); break;
      case "fall": tone(280, 0.07, "sine", 0.025, 200); break;
      case "special": noise(0.3, 0.16, 1100); tone(150, 0.34, "square", 0.07, 60); break;
      case "bomb": noise(0.4, 0.2, 700); tone(110, 0.4, "sawtooth", 0.08, 45); break;
      case "win":
        [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.26, "triangle", 0.09, f, i * 0.1); });
        break;
      case "lose":
        [392, 330, 262].forEach(function (f, i) { tone(f, 0.3, "sine", 0.08, f, i * 0.13); });
        break;
      case "star": tone(880, 0.16, "triangle", 0.07, 1320); break;
    }
  }
  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ============================ art ============================ */
  function shapePath(g, shape, R) {
    g.beginPath();
    var i, a, x, y;
    if (shape === "bonbon") {
      g.arc(0, 0, R, 0, Math.PI * 2);
    } else if (shape === "hex") {
      for (i = 0; i < 6; i++) {
        a = Math.PI / 6 + i * Math.PI / 3;
        x = Math.cos(a) * R; y = Math.sin(a) * R;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    } else if (shape === "star") {
      for (i = 0; i < 10; i++) {
        a = -Math.PI / 2 + i * Math.PI / 5;
        var rr = i % 2 ? R * 0.46 : R;
        x = Math.cos(a) * rr; y = Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    } else if (shape === "square") {
      var s = R * 0.86, rad = R * 0.3;
      g.moveTo(-s + rad, -s);
      g.arcTo(s, -s, s, s, rad);
      g.arcTo(s, s, -s, s, rad);
      g.arcTo(-s, s, -s, -s, rad);
      g.arcTo(-s, -s, s, -s, rad);
      g.closePath();
    } else if (shape === "drop") {
      g.moveTo(0, -R);
      g.bezierCurveTo(R * 0.95, -R * 0.25, R * 0.78, R * 0.85, 0, R);
      g.bezierCurveTo(-R * 0.78, R * 0.85, -R * 0.95, -R * 0.25, 0, -R);
      g.closePath();
    } else { /* flower */
      for (i = 0; i < 6; i++) {
        a = i * Math.PI / 3;
        var px = Math.cos(a) * R * 0.5, py = Math.sin(a) * R * 0.5;
        g.moveTo(px + R * 0.52, py);
        g.arc(px, py, R * 0.52, 0, Math.PI * 2);
      }
      g.closePath();
    }
  }

  function drawSweet(g, idx, size) {
    var sw = SWEETS[idx], R = size * 0.36;
    var grad = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.12, 0, 0, R * 1.3);
    grad.addColorStop(0, sw.a);
    grad.addColorStop(1, sw.b);

    if (sw.shape === "bonbon") {
      g.save();
      g.fillStyle = sw.b;
      g.beginPath(); g.moveTo(-R * 0.9, 0); g.lineTo(-R * 1.32, -R * 0.36); g.lineTo(-R * 1.32, R * 0.36); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(R * 0.9, 0); g.lineTo(R * 1.32, -R * 0.36); g.lineTo(R * 1.32, R * 0.36); g.closePath(); g.fill();
      g.restore();
    }

    g.save();
    g.shadowColor = "rgba(0,0,0,.5)";
    g.shadowBlur = size * 0.11;
    g.shadowOffsetY = size * 0.045;
    shapePath(g, sw.shape, R);
    g.fillStyle = grad;
    g.fill();
    g.restore();

    shapePath(g, sw.shape, R);
    g.strokeStyle = "rgba(8,8,10,.38)";
    g.lineWidth = Math.max(1, size * 0.032);
    g.stroke();

    g.save();
    shapePath(g, sw.shape, R);
    g.clip();
    g.beginPath();
    g.ellipse(-R * 0.28, -R * 0.42, R * 0.4, R * 0.24, -0.55, 0, Math.PI * 2);
    g.fillStyle = "rgba(255,255,255,.55)";
    g.fill();
    g.beginPath();
    g.ellipse(R * 0.3, R * 0.44, R * 0.5, R * 0.2, -0.4, 0, Math.PI * 2);
    g.fillStyle = "rgba(0,0,0,.13)";
    g.fill();
    if (sw.shape === "star") {
      g.beginPath(); g.arc(0, 0, R * 0.16, 0, Math.PI * 2);
      g.fillStyle = "rgba(255,255,255,.32)"; g.fill();
    }
    g.restore();
  }

  function buildSprites() {
    sprites = [];
    var px = Math.max(16, Math.round(CS * dpr));
    for (var i = 0; i < NCOL; i++) {
      var cv = document.createElement("canvas");
      cv.width = px; cv.height = px;
      var g = cv.getContext("2d");
      g.scale(px / CS, px / CS);
      g.translate(CS / 2, CS / 2);
      drawSweet(g, i, CS);
      sprites.push(cv);
    }
  }

  /* ============================ board ============================ */
  function newTile(color, special) {
    return {
      id: uid++, color: color, special: special || null, target: null,
      gr: 0, gc: 0, px: 0, py: 0, scale: 1, alpha: 1, dying: false, ing: false
    };
  }

  function emptyGrid() {
    grid = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) row.push(null);
      grid.push(row);
    }
  }

  function fillBoard() {
    emptyGrid();
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var color, tries = 0;
        do {
          color = rnd(NCOL); tries++;
        } while (tries < 40 && (
          (c >= 2 && grid[r][c - 1].color === color && grid[r][c - 2].color === color) ||
          (r >= 2 && grid[r - 1][c].color === color && grid[r - 2][c].color === color)));
        var tl = newTile(color);
        tl.gr = r; tl.gc = c; tl.px = c * CS; tl.py = r * CS;
        grid[r][c] = tl;
      }
    }
    syncTargets();
    if (!hasMove()) fillBoard();
  }

  function placeIngredients() {
    if (!ingredientsTotal) return;
    var placed = 0, guard = 0;
    while (placed < ingredientsTotal && guard < 400) {
      guard++;
      var r = 2 + rnd(4), c = rnd(COLS);
      if (locked[r] && locked[r][c]) continue;
      var tl = grid[r][c];
      if (!tl || tl.ing) continue;
      tl.ing = true;
      tl.color = -1;
      tl.special = null;
      tl.scale = 0.4;
      tl.hits = 2;
      placed++;
    }
  }

  /* صواريخ: بتتحط جاهزة على اللوحة، وأول ما تتشال بتطير وتشيل صفها كله */
  function placeRockets(n) {
    rocketsOn = 0;
    if (!n) return;
    var guard = 0;
    while (rocketsOn < n && guard < 500) {
      guard++;
      var r = rnd(ROWS), c = rnd(COLS);
      if (locked[r] && locked[r][c]) continue;
      if (lockKind[r] && lockKind[r][c] === "color") continue;
      var tl = grid[r][c];
      if (!tl || tl.ing || tl.special) continue;
      tl.special = "rocket";
      tl.scale = 0.5;
      rocketsOn++;
    }
  }

  function findMove() {
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      if (locked[r][c]) continue;
      if (c + 1 < COLS && !locked[r][c + 1]) {
        swapCells({ r: r, c: c }, { r: r, c: c + 1 });
        var ok = runs().length > 0;
        swapCells({ r: r, c: c }, { r: r, c: c + 1 });
        if (ok) return { a: { r: r, c: c }, b: { r: r, c: c + 1 } };
      }
      if (r + 1 < ROWS && !locked[r + 1][c] && !(grid[r + 1][c] && grid[r + 1][c].ing)) {
        swapCells({ r: r, c: c }, { r: r + 1, c: c });
        var ok2 = runs().length > 0;
        swapCells({ r: r, c: c }, { r: r + 1, c: c });
        if (ok2) return { a: { r: r, c: c }, b: { r: r + 1, c: c } };
      }
    }
    return null;
  }

  function syncTargets() {
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var tl = grid[r][c];
        if (tl) { tl.gr = r; tl.gc = c; }
      }
    }
  }

  function runs() {
    var out = [], r, c, e, i;
    for (r = 0; r < ROWS; r++) {
      c = 0;
      while (c < COLS) {
        var tl = grid[r][c];
        if (!tl || tl.color < 0) { c++; continue; }
        e = c;
        while (e + 1 < COLS && grid[r][e + 1] && grid[r][e + 1].color === tl.color) e++;
        if (e - c + 1 >= 3) {
          var cells = [];
          for (i = c; i <= e; i++) cells.push(K(r, i));
          out.push({ dir: "h", cells: cells, color: tl.color, len: e - c + 1 });
        }
        c = e + 1;
      }
    }
    for (c = 0; c < COLS; c++) {
      r = 0;
      while (r < ROWS) {
        var tv = grid[r][c];
        if (!tv || tv.color < 0) { r++; continue; }
        e = r;
        while (e + 1 < ROWS && grid[e + 1][c] && grid[e + 1][c].color === tv.color) e++;
        if (e - r + 1 >= 3) {
          var cells2 = [];
          for (i = r; i <= e; i++) cells2.push(K(i, c));
          out.push({ dir: "v", cells: cells2, color: tv.color, len: e - r + 1 });
        }
        r = e + 1;
      }
    }
    return out;
  }

  function groups() {
    var rs = runs(), gs = [], i, j;
    for (i = 0; i < rs.length; i++) {
      var run = rs[i], hit = null;
      for (j = 0; j < gs.length; j++) {
        var found = false;
        for (var n = 0; n < run.cells.length; n++) {
          if (gs[j].cells.has(run.cells[n])) { found = true; break; }
        }
        if (found) { hit = gs[j]; break; }
      }
      if (!hit) { hit = { cells: new Set(), runs: [], color: run.color }; gs.push(hit); }
      for (j = 0; j < run.cells.length; j++) hit.cells.add(run.cells[j]);
      hit.runs.push(run);

      var merged = true;
      while (merged) {
        merged = false;
        for (j = 0; j < gs.length; j++) {
          if (gs[j] === hit) continue;
          var other = gs[j], over = false;
          other.cells.forEach(function (k) { if (hit.cells.has(k)) over = true; });
          if (over) {
            other.cells.forEach(function (k) { hit.cells.add(k); });
            hit.runs = hit.runs.concat(other.runs);
            gs.splice(j, 1);
            merged = true;
            break;
          }
        }
      }
    }
    return gs;
  }

  function specialFor(g, swapKeys) {
    var maxH = 0, maxV = 0, hasH = false, hasV = false;
    g.runs.forEach(function (run) {
      if (run.dir === "h") { hasH = true; if (run.len > maxH) maxH = run.len; }
      else { hasV = true; if (run.len > maxV) maxV = run.len; }
    });
    var spec = null;
    if (maxH >= 5 || maxV >= 5) spec = "color";
    else if (hasH && hasV && maxH >= 3 && maxV >= 3) spec = "bomb";
    else if (maxH === 4) spec = "row";
    else if (maxV === 4) spec = "col";
    if (!spec) return null;

    var pos = null;
    if (swapKeys) {
      for (var i = 0; i < swapKeys.length; i++) {
        if (g.cells.has(swapKeys[i])) pos = swapKeys[i];
      }
    }
    if (pos == null) {
      var best = g.runs[0];
      g.runs.forEach(function (run) { if (run.cells.length > best.cells.length) best = run; });
      pos = best.cells[Math.floor(best.cells.length / 2)];
    }
    return { pos: pos, special: spec, color: g.color };
  }

  function commonColor() {
    var counts = [0, 0, 0, 0, 0, 0], best = 0, r, c;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var tl = grid[r][c];
      if (tl && tl.color >= 0) counts[tl.color]++;
    }
    for (var i = 1; i < NCOL; i++) if (counts[i] > counts[best]) best = i;
    return best;
  }

  function expand(seed) {
    var set = new Set(seed);
    var queue = Array.from(set);
    var done = new Set();
    while (queue.length) {
      var k = queue.pop();
      if (done.has(k)) continue;
      done.add(k);
      var r = KR(k), c = KC(k);
      var tl = grid[r] && grid[r][c];
      if (!tl || !tl.special) continue;
      var add = [], i, dr, dc;
      if (tl.special === "row") {
        for (i = 0; i < COLS; i++) add.push(K(r, i));
      } else if (tl.special === "col") {
        for (i = 0; i < ROWS; i++) add.push(K(i, c));
      } else if (tl.special === "bomb") {
        for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) {
          var rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) add.push(K(rr, cc));
        }
      } else if (tl.special === "rocket") {
        for (i = 0; i < COLS; i++) add.push(K(r, i));
        floats.push({ x: c * CS + CS / 2, y: r * CS + CS / 2, text: "▲", life: 1, size: 22 });
        shake = Math.min(12, shake + 5);
      } else if (tl.special === "color") {
        var target = tl.target != null ? tl.target : commonColor();
        for (dr = 0; dr < ROWS; dr++) for (dc = 0; dc < COLS; dc++) {
          var tc = grid[dr][dc];
          if (tc && tc.color === target) add.push(K(dr, dc));
        }
      }
      for (i = 0; i < add.length; i++) {
        if (!set.has(add[i])) { set.add(add[i]); queue.push(add[i]); }
        else if (!done.has(add[i])) queue.push(add[i]);
      }
    }
    return set;
  }

  function countJelly() {
    var n = 0, r, c;
    if (!jelly || !jelly.length) return 0;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (jelly[r][c] > 0) n++;
    return n;
  }

  async function clearSet(set, combo) {
    var list = Array.from(set), i;
    var gained = 0, sx = 0, sy = 0, n = 0, hasSpecial = false;

    /* a peppermint beside a cleared sweet is destroyed too */
    var kill = [];
    for (i = 0; i < list.length; i++) {
      var kr = KR(list[i]), kc = KC(list[i]);
      var sides = [[kr - 1, kc], [kr + 1, kc], [kr, kc - 1], [kr, kc + 1]];
      for (var si = 0; si < 4; si++) {
        var pr = sides[si][0], pc = sides[si][1];
        if (pr < 0 || pr >= ROWS || pc < 0 || pc >= COLS) continue;
        var pt = grid[pr][pc];
        if (pt && pt.ing && kill.indexOf(K(pr, pc)) < 0) kill.push(K(pr, pc));
      }
    }

    for (i = 0; i < list.length; i++) {
      var r = KR(list[i]), c = KC(list[i]);
      var tl = grid[r][c];
      if (!tl || tl.ing) continue;
      tl.dying = true;
      if (locked[r] && locked[r][c]) {
        if (lockKind[r] && lockKind[r][c] === "color") {
          /* القفل باللون ما بيتكسرش باللمس، بيتفتح لما العدد يخلص */
        } else {
          locked[r][c] = (locked[r][c] === true ? 1 : locked[r][c]) - 1;
          if (locked[r][c] <= 0) { locked[r][c] = false; iceLeft = Math.max(0, iceLeft - 1); }
        }
      }
      if (tl.special) hasSpecial = true;
      gained += 60;
      if (tl.color >= 0) collected[tl.color] = (collected[tl.color] || 0) + 1;
      if (lockColor >= 0 && tl.color === lockColor && lockLeft > 0) {
        lockLeft--;
        if (lockLeft === 0) {
          lockCells.forEach(function (rc) {
            locked[rc[0]][rc[1]] = false;
            lockKind[rc[0]][rc[1]] = null;
          });
          lockCells = [];
          sfx("star");
          toast(t("lockOpen"));
        }
      }
      if (jelly[r][c] > 0) jelly[r][c] = jelly[r][c] - 1;
      burst(c * CS + CS / 2, r * CS + CS / 2, tl.color);
      sx += c * CS + CS / 2; sy += r * CS + CS / 2; n++;
    }

    for (i = 0; i < kill.length; i++) {
      var qr = KR(kill[i]), qc = KC(kill[i]);
      var qt = grid[qr][qc];
      if (!qt) continue;
      if (qt.hits > 1) {
        qt.hits--;
        qt.scale = 0.78;
        burst(qc * CS + CS / 2, qr * CS + CS / 2, 2);
        sfx("tap");
        continue;
      }
      qt.dying = true;
      ingredientsLeft = Math.max(0, ingredientsLeft - 1);
      gained += 300;
      hasSpecial = true;
      burst(qc * CS + CS / 2, qr * CS + CS / 2, 2);
      floats.push({ x: qc * CS + CS / 2, y: qr * CS + CS / 2, text: "+300", life: 1, size: 15 });
    }

    var mult = Math.min(8, Math.max(1, combo));
    var add = Math.round(gained * mult);
    score += add;
    if (n) {
      floats.push({ x: sx / n, y: sy / n, text: "+" + add, life: 1, size: 15 + Math.min(9, mult * 1.6) });
    }
    if (combo > 1) showCombo(combo);
    if (hasSpecial) { sfx("special"); shake = Math.min(10, 5 + combo); haptic(24); }
    else { sfx("match", combo); haptic(10); }
    updateHUD();

    await sleep(hasSpecial ? 240 : 175);
    for (i = 0; i < list.length; i++) {
      var r2 = KR(list[i]), c2 = KC(list[i]);
      if (grid[r2][c2] && grid[r2][c2].dying) grid[r2][c2] = null;
    }
    for (i = 0; i < kill.length; i++) {
      var k2 = kill[i];
      if (grid[KR(k2)][KC(k2)] && grid[KR(k2)][KC(k2)].dying) grid[KR(k2)][KC(k2)] = null;
    }
  }

  function fallSegments() {
    var moved = false;
    for (var c = 0; c < COLS; c++) {
      var segs = [], start = -1, r;
      for (r = 0; r < ROWS; r++) {
        if (locked[r][c]) {
          if (start >= 0) { segs.push([start, r - 1]); start = -1; }
        } else if (start < 0) start = r;
      }
      if (start >= 0) segs.push([start, ROWS - 1]);

      for (var si = 0; si < segs.length; si++) {
        var top = segs[si][0], bot = segs[si][1], write = bot;
        for (var rr = bot; rr >= top; rr--) {
          var tl = grid[rr][c];
          if (!tl) continue;
          if (write !== rr) { grid[write][c] = tl; grid[rr][c] = null; moved = true; }
          write--;
        }
        var empty = write - top + 1;
        for (var r2 = write; r2 >= top; r2--) {
          var nt = newTile(rnd(NCOL));
          nt.px = c * CS;
          nt.py = (r2 - empty) * CS;
          nt.scale = 0.92;
          grid[r2][c] = nt;
          moved = true;
        }
      }
    }
    syncTargets();
    return moved;
  }

  function takeIngredients() {
    if (!ingredientsTotal) return 0;
    var got = 0, c;
    for (c = 0; c < COLS; c++) {
      var tl = grid[ROWS - 1][c];
      if (tl && tl.ing) {
        grid[ROWS - 1][c] = null;
        ingredientsLeft = Math.max(0, ingredientsLeft - 1);
        got++;
        floats.push({ x: c * CS + CS / 2, y: (ROWS - 1) * CS + CS / 2, text: "+300", life: 1, size: 16 });
        burst(c * CS + CS / 2, (ROWS - 1) * CS + CS / 2, 2);
      }
    }
    return got;
  }

  async function fall() {
    var moved = fallSegments();
    var got = takeIngredients();
    var total = got;
    var guard = 0;
    while (got > 0 && guard < 6) {
      guard++;
      if (fallSegments()) moved = true;
      got = takeIngredients();
      total += got;
    }
    if (moved) { sfx("fall"); await sleep(280); }
    if (total > 0) {
      score += 300 * total;
      sfx("star");
      haptic(20);
      updateHUD();
      await sleep(160);
    }
  }

  async function resolveBoard(swapKeys) {
    var combo = 0;
    while (true) {
      var gs = groups();
      if (!gs.length) break;
      combo++;
      var seed = new Set(), spawns = [];
      gs.forEach(function (g) {
        g.cells.forEach(function (k) { seed.add(k); });
        var sp = specialFor(g, swapKeys);
        if (sp) spawns.push(sp);
      });
      swapKeys = null;
      var full = expand(seed);
      await clearSet(full, combo);
      spawns.forEach(function (sp) {
        var r = KR(sp.pos), c = KC(sp.pos);
        if (grid[r][c]) return;
        var tl = newTile(sp.special === "color" ? -1 : sp.color, sp.special);
        tl.gr = r; tl.gc = c; tl.px = c * CS; tl.py = r * CS; tl.scale = 0.25;
        grid[r][c] = tl;
        floats.push({ x: c * CS + CS / 2, y: r * CS + CS / 2, text: sp.special === "color" ? "★" : "✦", life: 1, size: 20 });
      });
      await fall();
    }
    if (!hasMove()) await shuffleBoard();
  }

  function swapCells(a, b) {
    var tmp = grid[a.r][a.c];
    grid[a.r][a.c] = grid[b.r][b.c];
    grid[b.r][b.c] = tmp;
  }

  function hasMove() {
    var r, c;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var tl = grid[r][c];
      if (!tl || tl.ing) continue;
      if (tl.special && !locked[r][c]) return true;
      if (locked[r][c]) continue;
      if (c + 1 < COLS && !locked[r][c + 1] && !(grid[r][c + 1] && grid[r][c + 1].ing)) {
        swapCells({ r: r, c: c }, { r: r, c: c + 1 });
        var ok = runs().length > 0;
        swapCells({ r: r, c: c }, { r: r, c: c + 1 });
        if (ok) return true;
      }
      if (r + 1 < ROWS && !locked[r + 1][c]) {
        swapCells({ r: r, c: c }, { r: r + 1, c: c });
        var ok2 = runs().length > 0;
        swapCells({ r: r, c: c }, { r: r + 1, c: c });
        if (ok2) return true;
      }
    }
    return false;
  }

  function reshuffleSync() {
    function attempt() {
      var colors = [], r, c, i = 0;
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
        var tl = grid[r][c];
        if (tl && !tl.ing && !(locked[r] && locked[r][c])) colors.push(tl.color < 0 ? rnd(NCOL) : tl.color);
      }
      var guard = 0;
      do {
        shuffleArray(colors);
        i = 0;
        for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
          var t2 = grid[r][c];
          if (!t2 || t2.ing || (locked[r] && locked[r][c])) continue;
          if (t2.color >= 0) t2.color = colors[i++];
        }
        guard++;
      } while (guard < 80 && (runs().length > 0 || !hasMove()));
    }
    attempt();
    /* لو التلج زنق اللوحة كلها ومفيش أي حركة ممكنة، نكسّر طبقة تلج
       لحد ما حركة تبقى متاحة — المستوى ما يقفش أبداً */
    var tries = 0;
    while (!hasMove() && tries < 2) {
      var freed = false, rr, cc;
      for (rr = 0; rr < ROWS && !freed; rr++) {
        for (cc = 0; cc < COLS && !freed; cc++) {
          if (locked[rr] && locked[rr][cc] && rr < ROWS - 1) {
            locked[rr][cc] = 0;
            if (iceLeft > 0) iceLeft--;
            freed = true;
          }
        }
      }
      if (!freed) break;
      attempt();
      tries++;
    }
  }

  function shuffleArray(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
  }

  async function shuffleBoard() {
    toast(t("reshuffle"));
    var colors = [], r, c, i = 0;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var tl = grid[r][c];
      if (tl) colors.push(tl.color < 0 ? rnd(NCOL) : tl.color);
    }
    var guard = 0;
    do {
      shuffleArray(colors);
      i = 0;
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
        var tl2 = grid[r][c];
        if (!tl2) continue;
        if (tl2.color >= 0) tl2.color = colors[i++];
        tl2.scale = 0.55;
      }
      guard++;
    } while (guard < 60 && (runs().length > 0 || !hasMove()));
    await sleep(340);
  }

  /* ============================ effects ============================ */
  function burst(x, y, color) {
    if (particles.length > 240) return;
    var sw = SWEETS[color] || SWEETS[0];
    for (var i = 0; i < 5; i++) {
      var a = Math.random() * Math.PI * 2, sp = 55 + Math.random() * 165;
      particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
        life: 1, color: sw.a, size: 1.8 + Math.random() * 3.2
      });
    }
  }

  function confettiBurst() {
    var cols = ["#FF5FA2", "#FFB7D5", "#FF7A8F", "#68BEFF", "#6FE39A", "#C39BFF"];
    for (var i = 0; i < 70; i++) {
      confetti.push({
        x: Math.random() * BW, y: -20 - Math.random() * BH * 0.4,
        vx: (Math.random() - 0.5) * 90, vy: 90 + Math.random() * 220,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 9,
        w: 4 + Math.random() * 4, h: 6 + Math.random() * 7,
        color: cols[rnd(cols.length)], life: 1
      });
    }
  }

  function showCombo(n) {
    var el = $("combo");
    if (!el) return;
    el.textContent = t("combo") + " ×" + n;
    el.classList.add("is-on");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("is-on"); }, 700);
  }

  var toastT = 0;
  function toast(msg) {
    var el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove("is-on"); }, 1700);
  }

  /* ============================ moves ============================ */
  async function trySwap(a, b) {
    if (busy || mode !== "play") return;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return;
    var t1 = grid[a.r][a.c], t2 = grid[b.r][b.c];
    if (!t1 || !t2) return;
    if ((locked[a.r] && locked[a.r][a.c]) || (locked[b.r] && locked[b.r][b.c])) {
      sfx("nope");
      toast(t("frozen"));
      return;
    }
    idleAt = 0;
    hint = null;

    busy = true;
    selected = -1;
    audio();
    sfx("swap");
    swapCells(a, b);
    syncTargets();
    await sleep(155);

    var gs = groups();
    var activation = null;
    var colorPair = (t1.special === "color") || (t2.special === "color");
    if (colorPair) {
      if (t1.special === "color") t1.target = t2.color >= 0 ? t2.color : commonColor();
      if (t2.special === "color") t2.target = t1.color >= 0 ? t1.color : commonColor();
      activation = new Set([K(a.r, a.c), K(b.r, b.c)]);
    } else if (!gs.length && (t1.special || t2.special)) {
      activation = new Set([K(a.r, a.c), K(b.r, b.c)]);
    }

    if (!gs.length && !activation) {
      swapCells(a, b);
      syncTargets();
      sfx("nope");
      await sleep(160);
      busy = false;
      return;
    }

    movesLeft = Math.max(0, movesLeft - 1);
    updateHUD();

    if (activation) {
      sfx("bomb");
      await clearSet(expand(activation), 1);
      await fall();
    }
    await resolveBoard(gs.length ? [K(a.r, a.c), K(b.r, b.c)] : null);
    busy = false;
    afterMove();
  }

  function oneGoalMet(g) {
    if (!g) return true;
    if (g.type === "score") return score >= g.target;
    if (g.type === "jelly") return countJelly() === 0;
    if (g.type === "ingredients") return ingredientsLeft <= 0;
    if (g.type === "collect") {
      for (var k in g.need) { if ((collected[k] || 0) < g.need[k]) return false; }
      return true;
    }
    return false;
  }

  function goalMet() {
    if (!goal) return false;
    return oneGoalMet(goal) && oneGoalMet(goal2);
  }

  function afterMove() {
    updateHUD();
    var id = flowId;
    /* لو الحركة سابت اللوحة من غير أي حركة ممكنة، نخلطها بدل ما اللاعب يقف */
    if (mode === "play" && movesLeft > 0 && !goalMet() && !hasMove()) reshuffleSync();
    if (goalMet()) {
      setTimeout(function () { if (id === flowId) winLevel(); }, 320);
      return;
    }
    if (movesLeft <= 0) {
      setTimeout(function () { if (id === flowId) loseLevel(); }, 320);
    }
  }

  function starsFor() {
    if (!goal) return 1;
    if (goal.type === "score") {
      return score >= goal.target * 1.8 ? 3 : score >= goal.target * 1.35 ? 2 : 1;
    }
    var frac = movesStart ? movesLeft / movesStart : 0;
    return frac >= 0.32 ? 3 : frac >= 0.12 ? 2 : 1;
  }

  function winLevel() {
    if (mode !== "play") return;
    mode = "over";
    var stars = starsFor();
    var prev = save.levels[levelIdx] || { stars: 0, best: 0 };
    save.levels[levelIdx] = {
      stars: Math.max(prev.stars || 0, stars),
      best: Math.max(prev.best || 0, score)
    };
    if (levelIdx + 1 >= save.unlocked) save.unlocked = Math.min(LEVELS.length, levelIdx + 2);
    persist();
    sfx("win");
    haptic([14, 60, 14]);
    confettiBurst();
    var isLast = levelIdx >= LEVELS.length - 1;
    showOverlay({
      stars: stars,
      title: t("won"),
      sub: t("wonSub").replace("{n}", String(levelIdx + 1)),
      stats: [
        { v: String(score), k: t("levelScore") },
        { v: String(movesLeft), k: t("movesUsed") }
      ],
      actions: [
        { label: isLast ? t("toMap") : t("next"), primary: true, fn: function () { if (isLast) goMap(); else startLevel(levelIdx + 1); } },
        { label: t("retry"), fn: function () { startLevel(levelIdx); } },
        { label: t("toMap"), fn: goMap }
      ]
    });
  }

  /* ============== لحظة الخسارة: رصيد حركات يومي صغير ============== */
  var RESCUE_PER_DAY = 3, RESCUE_MOVES = 5;

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  /* الرصيد بيتجدد كل يوم، وبيتحفظ مع باقي التقدم */
  function rescueLeft() {
    var today = dayKey();
    if (!save.rescue || save.rescue.day !== today) {
      save.rescue = { day: today, left: RESCUE_PER_DAY };
      persist();
    }
    return Math.max(0, save.rescue.left | 0);
  }

  /* هل اللاعب قريب من الهدف؟ الكارت ما يظهرش غير في اللحظة اللي يستاهلها */
  function closeToGoal() {
    function near(g) {
      if (!g) return true;
      if (g.type === "score") return score >= g.target * 0.8;
      if (g.type === "jelly") return countJelly() <= Math.max(3, Math.ceil(jellyTotal * 0.15));
      if (g.type === "collect") {
        var left = 0, k;
        for (k in g.need) {
          if (Object.prototype.hasOwnProperty.call(g.need, k)) left += Math.max(0, g.need[k] - (collected[k] || 0));
        }
        return left <= 3;
      }
      if (g.type === "ingredients") return ingredientsLeft <= 2;
      return true;
    }
    return near(goal) && near(goal2);
  }

  /* +٥ حركات على نفس اللوحة، من غير ما الضغط يضيّع التقدم */
  function useRescue() {
    if (rescueLeft() <= 0) return;
    save.rescue.left = rescueLeft() - 1;
    persist();
    movesLeft += RESCUE_MOVES;
    mode = "play";
    hideOverlay();
    updateHUD();
    sfx("special");
    haptic(20);
  }

  function loseLevel() {
    if (mode !== "play") return;
    mode = "over";
    sfx("lose");
    haptic(40);
    var left = rescueLeft();
    if (left > 0 && closeToGoal()) {
      showOverlay({
        title: t("almost"),
        sub: t("almostSub"),
        stats: [
          { v: String(score), k: t("levelScore") },
          { v: goal && goal.type === "score" ? Math.max(0, goal.target - score) + "" : String(countJelly() || ingredientsLeft || 0), k: t("reach") }
        ],
        actions: [
          { label: t("addFive") + " · " + left, primary: true, fn: useRescue },
          { label: t("retry"), fn: function () { startLevel(levelIdx); } },
          { label: t("toMap"), fn: goMap }
        ]
      });
      return;
    }
    showOverlay({
      title: t("lost"),
      sub: t("lostSub"),
      stats: [
        { v: String(score), k: t("levelScore") },
        { v: goal && goal.type === "score" ? Math.max(0, goal.target - score) + "" : "—", k: t("reach") }
      ],
      actions: [
        { label: t("retry"), primary: true, fn: function () { startLevel(levelIdx); } },
        { label: t("toMap"), fn: goMap }
      ]
    });
  }

  /* ============================ input ============================ */
  function cellAt(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var x = (clientX - rect.left) * (BW / rect.width);
    var y = (clientY - rect.top) * (BH / rect.height);
    var c = Math.floor(x / CS), r = Math.floor(y / CS);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    return { r: r, c: c };
  }

  function tapCell(cell) {
    if (mode !== "play" || busy) return;
    idleAt = 0;
    hint = null;
    if (hammerMode) { useHammer(cell); return; }
    var k = K(cell.r, cell.c);
    if (selected < 0) { selected = k; sfx("tap"); return; }
    if (selected === k) { selected = -1; return; }
    var sr = KR(selected), sc = KC(selected);
    if (Math.abs(sr - cell.r) + Math.abs(sc - cell.c) === 1) {
      selected = -1;
      trySwap({ r: sr, c: sc }, { r: cell.r, c: cell.c });
    } else {
      selected = k;
      sfx("tap");
    }
  }

  function bindInput() {
    var drag = null;

    canvas.addEventListener("pointerdown", function (e) {
      if (mode !== "play" || busy) return;
      var cell = cellAt(e.clientX, e.clientY);
      if (!cell) return;
      drag = { r: cell.r, c: cell.c, x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!drag || busy) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.sqrt(dx * dx + dy * dy) < Math.max(12, CS * 0.42)) return;
      var tr = drag.r, tc = drag.c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
      else tr += dy > 0 ? 1 : -1;
      var from = { r: drag.r, c: drag.c };
      drag = null;
      if (tr < 0 || tr >= ROWS || tc < 0 || tc >= COLS) return;
      trySwap(from, { r: tr, c: tc });
    });

    canvas.addEventListener("pointerup", function (e) {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (busy || mode !== "play") return;
      var cell = cellAt(e.clientX, e.clientY) || { r: d.r, c: d.c };
      tapCell(cell);
    });

    canvas.addEventListener("pointercancel", function () { drag = null; });
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  /* ============================ draw ============================ */
  function rrPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawRainbow(size, phase) {
    for (var i = 0; i < NCOL; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size * 0.44, i * Math.PI / 3 + phase, (i + 1) * Math.PI / 3 + phase);
      ctx.closePath();
      ctx.fillStyle = SWEETS[i].a;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.44, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,.85)";
    ctx.lineWidth = Math.max(1.5, size * 0.055);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = "#2A0B1E";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.fill();
  }

  function drawIngredient(s, tl) {
    var r = s * 0.38;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = "#FDFBF6";
    ctx.fill();
    ctx.strokeStyle = "rgba(8,8,10,.32)";
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "#E4483F";
    ctx.lineWidth = s * 0.052;
    ctx.lineCap = "round";
    for (var i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.26 + i * 0.2), i * 0.9 + clock * 0.3, i * 0.9 + 2.1 + clock * 0.3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.44, r * 0.32, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.8)";
    ctx.fill();
    if (tl && tl.hits <= 1) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.45);
      ctx.lineTo(-r * 0.08, -r * 0.05);
      ctx.lineTo(-r * 0.3, r * 0.3);
      ctx.lineTo(r * 0.1, r * 0.62);
      ctx.moveTo(-r * 0.08, -r * 0.05);
      ctx.lineTo(r * 0.45, -r * 0.2);
      ctx.strokeStyle = "rgba(20,18,16,.55)";
      ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  }

  function drawTile(tl) {
    var s = CS;
    ctx.save();
    ctx.translate(tl.px + s / 2, tl.py + s / 2);
    var sc = tl.scale;
    if (sc !== 1) ctx.scale(sc, sc);
    if (tl.alpha !== 1) ctx.globalAlpha = tl.alpha;

    if (tl.ing) {
      drawIngredient(s, tl);
      ctx.restore();
      return;
    }
    if (tl.special === "color") {
      drawRainbow(s, clock * 0.6);
    } else {
      var sp = sprites[tl.color];
      if (sp) ctx.drawImage(sp, -s / 2, -s / 2, s, s);
      if (tl.special === "row" || tl.special === "col") {
        ctx.strokeStyle = "rgba(255,255,255,.92)";
        ctx.lineWidth = Math.max(2, s * 0.065);
        ctx.lineCap = "round";
        ctx.beginPath();
        if (tl.special === "row") {
          ctx.moveTo(-s * 0.29, -s * 0.15); ctx.lineTo(s * 0.29, -s * 0.15);
          ctx.moveTo(-s * 0.29, s * 0.15); ctx.lineTo(s * 0.29, s * 0.15);
        } else {
          ctx.moveTo(-s * 0.15, -s * 0.29); ctx.lineTo(-s * 0.15, s * 0.29);
          ctx.moveTo(s * 0.15, -s * 0.29); ctx.lineTo(s * 0.15, s * 0.29);
        }
        ctx.stroke();
      } else if (tl.special === "rocket") {
        /* جسم الصاروخ */
        ctx.fillStyle = "rgba(255,255,255,.96)";
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.34);
        ctx.quadraticCurveTo(s * 0.16, -s * 0.12, s * 0.13, s * 0.08);
        ctx.lineTo(-s * 0.13, s * 0.08);
        ctx.quadraticCurveTo(-s * 0.16, -s * 0.12, 0, -s * 0.34);
        ctx.closePath();
        ctx.fill();
        /* الريش */
        ctx.beginPath();
        ctx.moveTo(-s * 0.13, s * 0.0); ctx.lineTo(-s * 0.29, s * 0.2); ctx.lineTo(-s * 0.13, s * 0.2);
        ctx.closePath();
        ctx.moveTo(s * 0.13, s * 0.0); ctx.lineTo(s * 0.29, s * 0.2); ctx.lineTo(s * 0.13, s * 0.2);
        ctx.closePath();
        ctx.fill();
        /* الشباك */
        ctx.beginPath();
        ctx.arc(0, -s * 0.13, s * 0.062, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(18,14,26,.88)";
        ctx.fill();
        /* الشعلة */
        ctx.beginPath();
        ctx.moveTo(-s * 0.085, s * 0.1);
        ctx.lineTo(0, s * 0.35);
        ctx.lineTo(s * 0.085, s * 0.1);
        ctx.closePath();
        ctx.fillStyle = "rgba(255,168,64,.95)";
        ctx.fill();
      } else if (tl.special === "bomb") {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.29, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(8,8,10,.55)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.92)";
        ctx.lineWidth = Math.max(1.5, s * 0.045);
        ctx.stroke();
        ctx.beginPath();
        for (var i = 0; i < 10; i++) {
          var a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? s * 0.055 : s * 0.13;
          var x = Math.cos(a) * rr2, y = Math.sin(a) * rr2;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,.95)";
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw() {
    if (!ctx || !BW || !grid.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, BW, BH);

    var sh = shake > 0 ? shake : 0;
    var ox = sh ? (Math.random() - 0.5) * sh : 0;
    var oy = sh ? (Math.random() - 0.5) * sh : 0;

    ctx.save();
    ctx.translate(ox, oy);

    rrPath(ctx, 0, 0, BW, BH, CS * 0.42);
    var plate = ctx.createLinearGradient(0, 0, 0, BH);
    plate.addColorStop(0, "rgba(255,255,255,.055)");
    plate.addColorStop(1, "rgba(255,255,255,.012)");
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 243, 230,.07)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    rrPath(ctx, 1, 1, BW - 2, BH - 2, CS * 0.4);
    ctx.clip();

    var r, c;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var j = jelly[r][c];
        if (j > 0) {
          var pad = CS * 0.055;
          rrPath(ctx, c * CS + pad, r * CS + pad, CS - pad * 2, CS - pad * 2, CS * 0.22);
          ctx.fillStyle = j > 1 ? "rgba(255, 95, 162,.30)" : "rgba(255, 95, 162,.15)";
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 95, 162,.45)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }


    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (!locked[r] || !locked[r][c]) continue;
        if (lockKind[r] && lockKind[r][c] === "color") continue;
        var ip = CS * 0.045;
        rrPath(ctx, c * CS + ip, r * CS + ip, CS - ip * 2, CS - ip * 2, CS * 0.2);
        ctx.fillStyle = "rgba(150,205,255,.22)";
        ctx.fill();
        ctx.strokeStyle = "rgba(196,230,255,.6)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(c * CS + ip + 2, r * CS + CS * 0.62);
        ctx.lineTo(c * CS + CS * 0.62, r * CS + ip + 2);
        ctx.strokeStyle = "rgba(255,255,255,.32)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (locked[r][c] >= 2) {
          /* طبقة تانية: إطار داخلي تقيل، عشان اللاعب يشوف إنها محتاجة كسرتين */
          var ip2 = CS * 0.16;
          rrPath(ctx, c * CS + ip2, r * CS + ip2, CS - ip2 * 2, CS - ip2 * 2, CS * 0.16);
          ctx.fillStyle = "rgba(190,225,255,.20)";
          ctx.fill();
          ctx.strokeStyle = "rgba(225,242,255,.75)";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }
    }

    if (hint && !busy && mode === "play") {
      var hp = 0.35 + Math.sin(clock * 5) * 0.28;
      [hint.a, hint.b].forEach(function (h) {
        rrPath(ctx, h.c * CS + 3, h.r * CS + 3, CS - 6, CS - 6, CS * 0.24);
        ctx.strokeStyle = "rgba(255,255,255," + hp.toFixed(2) + ")";
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    }

    if (selected >= 0) {
      var sr = KR(selected), sc = KC(selected);
      var pulse = 0.55 + Math.sin(clock * 6) * 0.25;
      rrPath(ctx, sc * CS + 2, sr * CS + 2, CS - 4, CS - 4, CS * 0.26);
      ctx.strokeStyle = "rgba(255, 95, 162," + pulse.toFixed(2) + ")";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var tl = grid[r][c];
        if (tl) drawTile(tl);
      }
    }

    /* القفل باللون: خطوط قطرية وقفل صغير، من غير إطار ملوّن
       عشان ما يتلخبطش مع علامة التحديد */
    if (lockColor >= 0) {
      for (var lr2 = 0; lr2 < ROWS; lr2++) {
        for (var lc2 = 0; lc2 < COLS; lc2++) {
          if (!lockKind[lr2] || lockKind[lr2][lc2] !== "color" || !locked[lr2][lc2]) continue;
          var sw2 = SWEETS[lockColor] || SWEETS[0];
          var x0 = lc2 * CS, y0 = lr2 * CS;
          rrPath(ctx, x0 + CS * 0.03, y0 + CS * 0.03, CS * 0.94, CS * 0.94, CS * 0.2);
          ctx.fillStyle = "rgba(9,8,14,.6)";
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = "rgba(255,255,255,.13)";
          ctx.lineWidth = Math.max(1.4, CS * 0.05);
          for (var hx = -CS; hx < CS * 2; hx += CS * 0.24) {
            ctx.beginPath();
            ctx.moveTo(x0 + hx, y0);
            ctx.lineTo(x0 + hx + CS, y0 + CS);
            ctx.stroke();
          }
          ctx.restore();
          var cx2 = x0 + CS / 2, cy2 = y0 + CS * 0.56, lw2 = CS * 0.32, lh2 = CS * 0.24;
          ctx.strokeStyle = "rgba(255,255,255,.88)";
          ctx.lineWidth = Math.max(1.6, CS * 0.045);
          ctx.beginPath();
          ctx.arc(cx2, cy2 - lh2 * 0.7, lw2 * 0.32, Math.PI, 0);
          ctx.stroke();
          rrPath(ctx, cx2 - lw2 / 2, cy2 - lh2 * 0.36, lw2, lh2, CS * 0.06);
          ctx.fillStyle = sw2.a;
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    var i;
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (i = 0; i < confetti.length; i++) {
      var cf = confetti[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, cf.life);
      ctx.translate(cf.x, cf.y);
      ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color;
      ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
      ctx.restore();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (i = 0; i < floats.length; i++) {
      var f = floats[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.font = "600 " + f.size + "px " + (window.getComputedStyle ? "Alexandria, system-ui, sans-serif" : "sans-serif");
      ctx.fillStyle = "rgba(42, 11, 30,.55)";
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = "#FFB7D5";
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.restore();
  }

  /* ============================ loop ============================ */
  function update(dt) {
    clock += dt;
    var k = Math.min(1, dt * 14), r, c, i;
    if (!grid.length) return;
    if (mode === "play" && !busy && !overlayOpen && !hammerMode) {
      idleAt += dt;
      if (idleAt > 7 && !hint) hint = findMove();
    }
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var tl = grid[r][c];
        if (!tl) continue;
        var tx = tl.gc * CS, ty = tl.gr * CS;
        tl.px += (tx - tl.px) * k;
        tl.py += (ty - tl.py) * k;
        if (tl.dying) {
          tl.scale = Math.max(0, tl.scale - dt * 5.2);
          tl.alpha = Math.max(0, tl.alpha - dt * 5.2);
        } else if (tl.scale < 1) {
          tl.scale = Math.min(1, tl.scale + dt * 3.4);
        }
      }
    }
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 620 * dt;
      p.vx *= 0.985;
      p.life -= dt * 1.9;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (i = floats.length - 1; i >= 0; i--) {
      var f = floats[i];
      f.y -= 42 * dt;
      f.life -= dt * 1.05;
      if (f.life <= 0) floats.splice(i, 1);
    }
    for (i = confetti.length - 1; i >= 0; i--) {
      var cf = confetti[i];
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.vy += 140 * dt;
      cf.rot += cf.vr * dt;
      if (cf.y > BH + 40) { confetti.splice(i, 1); continue; }
      if (cf.life < 1 && cf.y > BH * 0.6) cf.life -= dt * 0.7;
      if (cf.life <= 0) confetti.splice(i, 1);
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 42);
  }

  /* ------------------------------------------------------------ debug readout */
  /* ?debug=1 puts the same live readout the driving game has on the page: one big frame
     number, then frame time, worst frame, canvas draw calls per frame and pixel ratio.
     The box sits under the header bar and its score cards: header bottom 58px + card row bottom 108px,
     measured on an 844x390 phone viewport. */
  var DBG = false;
  try { DBG = new URLSearchParams(location.search).get("debug") === "1"; } catch (e) {}
  var dbgEl = null, dbgPrev = 0, dbgAcc = 0, dbgN = 0, dbgWorst = 0, dbgLastMs = 0;
  var dbgOps = 0, dbgOpsAcc = 0, dbgWrapped = false;
  var DBG_OPS = ["fill", "stroke", "fillRect", "strokeRect", "drawImage", "fillText", "strokeText", "clearRect"];
  function dbgWrap() {
    if (!DBG || dbgWrapped || !ctx) return;
    dbgWrapped = true;
    for (var i = 0; i < DBG_OPS.length; i++) {
      (function (name) {
        var orig = ctx[name];
        if (typeof orig !== "function") return;
        /* count the calls, do not time them: a per-call timer here would cost more than
           the drawing it measures */
        ctx[name] = function () { dbgOps++; return orig.apply(this, arguments); };
      })(DBG_OPS[i]);
    }
  }
  function dbgFrame(now) {
    if (!dbgEl) return;
    if (dbgPrev) { var d = now - dbgPrev; dbgLastMs = d; dbgAcc += d; dbgN++; if (d > dbgWorst) dbgWorst = d; }
    dbgPrev = now; dbgOpsAcc += dbgOps; dbgOps = 0;
  }
  function dbgStart() {
    if (!DBG || dbgEl) return;
    dbgWrap();
    dbgEl = document.createElement("div");
    dbgEl.id = "fpsBox";
    dbgEl.setAttribute("dir", "ltr");
    dbgEl.style.cssText = "position:fixed;left:8px;top:116px;z-index:99999;background:rgba(0,0,0,.62);color:#fff;padding:6px 10px 7px;border-radius:8px;pointer-events:none;text-align:left;text-shadow:0 1px 3px #000;min-width:104px";
    dbgEl.innerHTML = '<div id="fpsBig" style="font:800 26px/1.05 ui-monospace,monospace;color:#fff">-</div>'
      + '<div id="fpsDet" style="font:600 11px/1.35 ui-monospace,monospace;color:#d8d8d8;white-space:pre"></div>';
    document.body.appendChild(dbgEl);
    var big = dbgEl.querySelector("#fpsBig"), det = dbgEl.querySelector("#fpsDet");
    setInterval(function () {
      if (!dbgN) { big.textContent = "- fps"; det.textContent = "no frames yet"; return; }
      var avg = dbgAcc / dbgN, last = dbgLastMs || 0;
      big.textContent = (last > 0 ? (1000 / last).toFixed(0) : "-") + " fps";
      det.textContent = last.toFixed(1) + " ms   avg " + avg.toFixed(1) + "   worst " + dbgWorst.toFixed(0)
        + "\n" + Math.round(dbgOpsAcc / dbgN) + " calls   " + BW + "x" + BH
        + "\n" + ROWS + "x" + COLS + "   dpr " + dpr;
      dbgAcc = 0; dbgN = 0; dbgWorst = 0; dbgOpsAcc = 0;
    }, 500);
  }

  function loop(ts) {
    dbgFrame(ts);
    rafId = requestAnimationFrame(loop);
    if (!last) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    if (mode !== "map" && !$("gameScreen").hidden) draw();
  }

  function startLoop() {
    if (!rafId) { last = 0; rafId = requestAnimationFrame(loop); }
    dbgStart();
  }

  /* ============================ layout ============================ */
  function resize() {
    if (!canvas) return;
    var wrap = $("boardWrap");
    if (!wrap) return;
    var availW = wrap.clientWidth || (window.innerWidth - 28);
    var availH = wrap.clientHeight || 400;
    var wide = window.matchMedia("(min-width: 900px)").matches;
    /* على الشاشة الكبيرة الخلية بتتقاس من عرض الحاوية، واللوحة بتاخد اللي متاح
       لحد ٧٦٠px، والإطار بيقرب على اللوحة عشان ما يبقاش فيه فراغ على الجنبين */
    var size = Math.floor(wide ? Math.min(availW, availH, 760) : Math.min(availW, availH));
    if (size < 180) size = 180;
    var nextCS = Math.floor(size / COLS);
    if (nextCS === CS && BW && canvas.width) { syncAppWidth(); return; }
    CS = nextCS;
    BW = CS * COLS;
    BH = CS * ROWS;
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(BW * dpr);
    canvas.height = Math.round(BH * dpr);
    canvas.style.width = BW + "px";
    canvas.style.height = BH + "px";
    ctx = canvas.getContext("2d");
    buildSprites();
    syncAppWidth();
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var tl = grid[r] && grid[r][c];
        if (tl) { tl.px = tl.gc * CS; tl.py = tl.gr * CS; }
      }
    }
  }

  function syncAppWidth() {
    var app = document.querySelector(".app");
    if (!app || !BW) return;
    var wide = window.matchMedia("(min-width: 900px)").matches;
    app.style.maxWidth = wide ? (BW + 52) + "px" : "";
  }

  /* ============================ ui ============================ */
  function updateHUD() {
    $("hudLevel").textContent = levelIdx + 1;
    $("hudMoves").textContent = movesLeft;
    $("hudScore").textContent = score;
    $("movesCell").classList.toggle("is-low", movesLeft <= 3);
    renderGoals();
    renderBoosters();
  }

  function goalChip(kind, label, frac, done) {
    var chip = document.createElement("span");
    chip.className = "goal" + (done ? " is-done" : "");
    var dot = document.createElement("i");
    dot.className = "goal-dot" + (kind === "jelly" ? " goal-dot--jelly" : kind === "score" ? " goal-dot--score" : kind === "ing" ? " goal-dot--ing" : "");
    chip.appendChild(dot);
    var txt = document.createElement("span");
    txt.textContent = label;
    chip.appendChild(txt);
    var bar = document.createElement("span");
    bar.className = "goal-bar";
    var fill = document.createElement("i");
    var pct = Math.round(clamp(frac, 0, 1) * 100);
    fill.style.width = (pct < 4 ? 4 : pct) + "%";
    bar.appendChild(fill);
    chip.appendChild(bar);
    return chip;
  }

  function renderGoals() {
    var box = $("goals");
    if (!box) return;
    box.innerHTML = "";
    if (!goal) return;
    [goal, goal2].forEach(function (g) { if (g) renderOneGoal(box, g); });
    if (lockColor >= 0) {
      var lOpen = Math.max(0, lockNeed - lockLeft);
      var lc = goalChip("color", lOpen + "/" + lockNeed, lockNeed ? lOpen / lockNeed : 1, lockLeft <= 0);
      var lsw = SWEETS[lockColor] || SWEETS[0];
      lc.className += " goal--lock";
      var ldot = lc.querySelector(".goal-dot");
      ldot.className = "goal-lock";
      ldot.style.background = "linear-gradient(180deg, " + lsw.a + ", " + lsw.b + ")";
      box.appendChild(lc);
    }
    /* المكوّن: لو موجود ومالوش هدف مكتوب، لازم يبقى ليه عدّاد */
    if (ingredientsTotal > 0 && !(goal && goal.type === "ingredients") && !(goal2 && goal2.type === "ingredients")) {
      var idrop = ingredientsTotal - ingredientsLeft;
      box.appendChild(goalChip("ing", t("bring") + " " + idrop + "/" + ingredientsTotal,
        ingredientsTotal ? idrop / ingredientsTotal : 1, ingredientsLeft === 0));
    }
  }

  function renderOneGoal(box, goal) {
    if (goal.type === "score") {
      var shown = Math.min(score, goal.target);
      box.appendChild(goalChip("score", t("reach") + " " + shown + "/" + goal.target, score / goal.target, score >= goal.target));
    } else if (goal.type === "jelly") {
      var left = countJelly();
      var done = jellyTotal - left;
      box.appendChild(goalChip("jelly", t("jelly") + " " + done + "/" + jellyTotal, jellyTotal ? done / jellyTotal : 1, left === 0));
    } else if (goal.type === "ingredients") {
      var dropped = ingredientsTotal - ingredientsLeft;
      box.appendChild(goalChip("ing", t("bring") + " " + dropped + "/" + ingredientsTotal,
        ingredientsTotal ? dropped / ingredientsTotal : 1, ingredientsLeft === 0));
    } else if (goal.type === "collect") {
      Object.keys(goal.need).forEach(function (ck) {
        var need = goal.need[ck], got = Math.min(need, collected[ck] || 0);
        var chip = goalChip("color", got + "/" + need, got / need, got >= need);
        var sw = SWEETS[+ck];
        chip.querySelector(".goal-dot").style.background =
          "radial-gradient(circle at 35% 30%, " + sw.a + ", " + sw.b + ")";
        box.appendChild(chip);
      });
    }
  }

  function renderMap() {
    var box = $("levels");
    if (!box) return;
    box.innerHTML = "";
    var cleared = 0;
    var lang = (typeof LANG !== "undefined" && LANG === "en") ? "en" : "ar";
    for (var i = 0; i < LEVELS.length; i++) {
      if (starsOf(i) > 0) cleared++;
      for (var bi = 0; bi < BLOCKS.length; bi++) {
        if (BLOCKS[bi].from === i + 1) {
          var head = document.createElement("div");
          head.className = "blockhead";
          var done = 0, total = BLOCKS[bi].to - BLOCKS[bi].from + 1;
          for (var q = BLOCKS[bi].from; q <= BLOCKS[bi].to; q++) if (starsOf(q - 1) > 0) done++;
          head.innerHTML = '<span class="blockhead-n">' + done + "/" + total + "</span>" +
            '<span class="blockhead-t">' + BLOCKS[bi].name[lang] + "</span>" +
            '<span class="blockhead-r">' + BLOCKS[bi].rule[lang] + "</span>";
          box.appendChild(head);
        }
      }
      (function (idx) {
        var stars = starsOf(idx);
        var unlocked = idx < save.unlocked;
        var b = document.createElement("button");
        b.type = "button";
        var isBoss = !!LEVELS[idx].goal2;
        b.className = "lvl" +
          (isBoss ? " lvl--boss" : "") +
          (unlocked ? "" : " lvl--locked") +
          (unlocked && stars === 0 ? " lvl--next" : "") +
          (stars > 0 ? " lvl--done" : "");
        b.setAttribute("aria-label", t("level") + " " + (idx + 1) + (unlocked ? "" : " — " + t("locked")));
        var num = document.createElement("span");
        num.className = "lvl-num";
        if (unlocked) {
          num.textContent = String(idx + 1);
        } else {
          num.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10.6" width="14" height="9.4" rx="2.4"/><path d="M8.4 10.6V8.1a3.6 3.6 0 0 1 7.2 0v2.5"/></svg>';
        }
        b.appendChild(num);
        var row = document.createElement("span");
        row.className = "lvl-stars";
        for (var s = 0; s < 3; s++) {
          var d = document.createElement("i");
          if (s < stars) d.className = "on";
          row.appendChild(d);
        }
        b.appendChild(row);
        if (isBoss) {
          var crown = document.createElement("span");
          crown.className = "lvl-boss";
          crown.textContent = "★";
          b.appendChild(crown);
        }
        b.addEventListener("click", function () {
          if (!unlocked) { toast(t("lockedMsg")); return; }
          audio();
          startLevel(idx);
        });
        box.appendChild(b);
      })(i);
    }
    var bar = $("mapBar");
    if (bar) bar.style.width = Math.round((cleared / LEVELS.length) * 100) + "%";
    var pt = $("mapProgress");
    if (pt) pt.textContent = cleared + " / " + LEVELS.length;
  }

  var overlayOpen = false;

  function showOverlay(o) {
    overlayOpen = true;
    var ov = $("overlay");
    $("ovTitle").textContent = o.title || "";
    $("ovSub").textContent = o.sub || "";

    var st = $("ovStars");
    st.innerHTML = "";
    if (o.stars) {
      for (var i = 0; i < 3; i++) {
        var d = document.createElement("i");
        if (i < o.stars) d.className = "on";
        st.appendChild(d);
      }
    }

    var stats = $("ovStats");
    if (o.html) {
      stats.innerHTML = o.html;
      stats.style.display = "block";
    } else {
      stats.style.display = "";
      stats.innerHTML = "";
      (o.stats || []).forEach(function (s) {
        var w = document.createElement("span");
        w.className = "ov-stat";
        var b = document.createElement("b");
        b.textContent = s.v;
        var k = document.createElement("span");
        k.textContent = s.k;
        w.appendChild(b); w.appendChild(k);
        stats.appendChild(w);
      });
    }

    var acts = $("ovActions");
    acts.innerHTML = "";
    (o.actions || []).forEach(function (a) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + (a.primary ? "btn-solid" : "btn-ghost");
      btn.textContent = a.label;
      btn.addEventListener("click", function () {
        hideOverlay();
        if (a.fn) a.fn();
      });
      acts.appendChild(btn);
    });

    ov.classList.add("is-on");
    ov.setAttribute("aria-hidden", "false");
  }

  function hideOverlay() {
    overlayOpen = false;
    var ov = $("overlay");
    if (ov) {
      ov.classList.remove("is-on");
      ov.setAttribute("aria-hidden", "true");
    }
  }

  function showHelp() {
    var rows = ["h1", "h2", "h3", "h4", "h5"].map(function (k, i) {
      return '<div class="help-row"><span class="help-ic">' + helpIcon(i) + '</span><span class="help-txt">' + t(k) + "</span></div>";
    }).join("");
    showOverlay({
      title: t("helpTitle"),
      html: rows,
      actions: [{ label: t("close"), primary: true, fn: function () {} }]
    });
  }

  function helpIcon(i) {
    var gold = "#FF5FA2";
    if (i === 0) return '<svg viewBox="0 0 24 24" fill="none" stroke="' + gold + '" stroke-width="1.6" stroke-linecap="round"><path d="M4 12h9M13 12l-3-3M13 12l-3 3"/><rect x="16.5" y="7.5" width="4" height="9" rx="1.2" stroke="' + gold + '"/></svg>';
    if (i === 1) return '<svg viewBox="0 0 24 24" fill="none" stroke="' + gold + '" stroke-width="1.6"><rect x="4" y="10" width="16" height="4" rx="2" fill="' + gold + '" opacity=".85" stroke="none"/><circle cx="12" cy="12" r="3.2"/></svg>';
    if (i === 2) return '<svg viewBox="0 0 24 24" fill="none" stroke="' + gold + '" stroke-width="1.6"><circle cx="12" cy="12" r="5" fill="' + gold + '" opacity=".8" stroke="none"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></svg>';
    if (i === 3) return '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="' + gold + '" stroke-width="1.6"/><path d="M12 7.5l1.2 3.3 3.3 1.2-3.3 1.2L12 16.5l-1.2-3.3L7.5 12l3.3-1.2z" fill="' + gold + '"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + gold + '" stroke-width="1.6"><path d="M4 15V9M20 15V9M4 12h16"/><circle cx="12" cy="12" r="3" fill="' + gold + '" stroke="none" opacity=".8"/></svg>';
  }

  /* ============================ boosters ============================ */
  function renderBoosters() {
    var ids = { hammer: "bHammer", shuffle: "bShuffle", moves: "bMoves" };
    var nums = { hammer: "bHammerN", shuffle: "bShuffleN", moves: "bMovesN" };
    Object.keys(ids).forEach(function (k) {
      var num = $(nums[k]);
      if (num) num.textContent = boosters[k];
      var btn = $(ids[k]);
      if (btn) {
        btn.classList.toggle("is-off", !boosters[k]);
        btn.setAttribute("aria-disabled", boosters[k] ? "false" : "true");
      }
    });
    var hb = $("bHammer");
    if (hb) hb.classList.toggle("is-on", hammerMode);
  }

  async function useHammer(cell) {
    if (boosters.hammer <= 0) return;
    var tl = grid[cell.r] && grid[cell.r][cell.c];
    if (!tl || tl.ing) {
      hammerMode = false;
      renderBoosters();
      toast(t("pickCell"));
      return;
    }
    busy = true;
    boosters.hammer--;
    hammerMode = false;
    renderBoosters();
    sfx("special");
    shake = 5;
    await clearSet(expand(new Set([K(cell.r, cell.c)])), 1);
    await fall();
    await resolveBoard(null);
    busy = false;
    afterMove();
  }

  async function boosterShuffle() {
    if (!boosters.shuffle || busy || mode !== "play") return;
    busy = true;
    boosters.shuffle--;
    renderBoosters();
    await shuffleBoard();
    await resolveBoard(null);
    busy = false;
    afterMove();
  }

  function boosterMoves() {
    if (!boosters.moves || busy || mode !== "play") return;
    boosters.moves--;
    movesLeft += 3;
    renderBoosters();
    updateHUD();
    sfx("star");
    toast("+3");
  }

  /* ============================ flow ============================ */
  function startLevel(i) {
    flowId++;
    levelIdx = clamp(i, 0, LEVELS.length - 1);
    var L = LEVELS[levelIdx];
    goal = L.goal;
    goal2 = L.goal2 || null;
    /* البوس بيدّي هدفين مع بعض: اللي محتاج تجهيز على الرقعة هو اللي بيجهّز */
    var jellyGoal = goal && goal.type === "jelly" ? goal : (goal2 && goal2.type === "jelly" ? goal2 : null);
    var ingGoal = goal && goal.type === "ingredients" ? goal : (goal2 && goal2.type === "ingredients" ? goal2 : null);
    movesStart = movesLeft = L.moves;
    score = 0;
    collected = {};
    selected = -1;
    busy = false;
    particles = [];
    floats = [];
    confetti = [];
    shake = 0;

    locked = [];
    iceLeft = 0;
    for (var ri = 0; ri < ROWS; ri++) {
      var lrow = [];
      for (var ci = 0; ci < COLS; ci++) {
        var lock = false;
        if (L.ice && ICE[L.ice.pattern] && ICE[L.ice.pattern](ri, ci) && ri < ROWS - 1) {
          /* عدد طبقات التلج: ١ عادي، ٢ محتاج كسرتين */
          lock = L.ice.layers === 2 ? 2 : 1;
          iceLeft++;
        }
        lrow.push(lock);
      }
      locked.push(lrow);
    }
    lockKind = []; lockColor = -1; lockLeft = 0; lockNeed = 0; lockCells = [];
    for (var lr = 0; lr < ROWS; lr++) { lockKind.push(new Array(COLS).fill(null)); }
    if (L.lockColor) {
      lockColor = L.lockColor.color;
      lockLeft = lockNeed = L.lockColor.need || 10;
      var cells = L.lockColor.cells || [[2, 3], [2, 4], [3, 3], [3, 4]];
      cells.forEach(function (rc) {
        if (rc[0] < ROWS - 1 && !locked[rc[0]][rc[1]]) {
          locked[rc[0]][rc[1]] = 1;
          lockKind[rc[0]][rc[1]] = "color";
          lockCells.push(rc);
        }
      });
    }
    ingredientsTotal = ingGoal ? (ingGoal.count || 3) : (L.ing || 0);
    ingredientsLeft = ingredientsTotal;
    boosters = { hammer: 2, shuffle: 1, moves: 1 };
    hammerMode = false;
    hint = null;
    idleAt = 0;

    jelly = [];
    jellyTotal = 0;
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) {
        var v = 0;
        if (jellyGoal && PATTERN[jellyGoal.pattern] && PATTERN[jellyGoal.pattern](r, c)) v = jellyGoal.layers || 1;
        row.push(v);
        if (v > 0) jellyTotal++;
      }
      jelly.push(row);
    }

    $("mapScreen").hidden = true;
    $("gameScreen").hidden = false;
    hideOverlay();
    mode = "play";
    resize();
    fillBoard();
    placeIngredients();
    placeRockets(L.rockets || 0);
    if (!hasMove() || runs().length > 0) reshuffleSync();
    for (var r2 = 0; r2 < ROWS; r2++) {
      for (var c2 = 0; c2 < COLS; c2++) {
        var tl = grid[r2][c2];
        if (tl) { tl.scale = 0.35; tl.alpha = 0; }
      }
    }
    for (var r3 = 0; r3 < ROWS; r3++) {
      for (var c3 = 0; c3 < COLS; c3++) {
        var tl3 = grid[r3][c3];
        if (tl3) tl3.alpha = 1;
      }
    }
    updateHUD();
    startLoop();
    resize();
    requestAnimationFrame(function () { resize(); });
    setTimeout(resize, 120);
  }

  function goMap() {
    mode = "map";
    hideOverlay();
    $("gameScreen").hidden = true;
    $("mapScreen").hidden = false;
    selected = -1;
    busy = false;
    renderMap();
  }

  /* ============================ language ============================ */
  function setLang(l) {
    LANG = l === "en" ? "en" : "ar";
    var html = document.documentElement;
    html.lang = LANG;
    html.dir = LANG === "en" ? "ltr" : "rtl";
    try { localStorage.setItem("mt-lang", LANG); } catch (e) {}

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));

    /* سطور الشرح: كل قاعدة في سطر قصير بأيقونة */
    var tipNodes = document.querySelectorAll("[data-tips]");
    for (var ti = 0; ti < tipNodes.length; ti++) {
      var tbox = tipNodes[ti];
      tbox.innerHTML = "";
      (TIPS[LANG] || TIPS.ar).forEach(function (it) {
        var row = document.createElement("div");
        row.className = "tip-row";
        var ic = document.createElement("i");
        ic.className = "tip-ic";
        ic.textContent = it.ic;
        var tx = document.createElement("span");
        tx.textContent = it.txt;
        row.appendChild(ic);
        row.appendChild(tx);
        tbox.appendChild(row);
      });
    }

    var lb = $("langBtn");
    if (lb) lb.firstChild.textContent = LANG === "en" ? "ع" : "EN";

    var nm = BRAND.name ? BRAND.name[LANG] : "SUGARFALL";
    document.title = LANG === "en" ? nm + " — match 3" : nm + " — لعبة الحلويات";
    var md = document.querySelector('meta[name="description"]');
    if (md && BRAND.desc) md.setAttribute("content", BRAND.desc[LANG]);
    if ($("brandName")) $("brandName").textContent = nm;
    if ($("mapTitle")) $("mapTitle").textContent = nm;
    if ($("mapFootName")) $("mapFootName").textContent = nm;
    if ($("soundBtn")) $("soundBtn").setAttribute("aria-label", LANG === "en" ? "Sound" : "الصوت");
    if ($("restartBtn")) $("restartBtn").textContent = t("restart");

    renderMap();
    if (mode !== "map") updateHUD();
  }

  /* ============================ boot ============================ */
  function debounce(fn, ms) {
    var tm = 0;
    return function () {
      clearTimeout(tm);
      tm = setTimeout(fn, ms);
    };
  }

  function bindUI() {
    $("soundBtn").addEventListener("click", function () {
      soundOn = !soundOn;
      document.body.classList.toggle("is-muted", !soundOn);
      $("soundBtn").setAttribute("aria-pressed", soundOn ? "true" : "false");
      if (window.__paintSettings) window.__paintSettings();
      applyVolume();
      persist();
      if (soundOn) sfx("tap");
    });

    $("langBtn").addEventListener("click", function () {
      setLang(LANG === "en" ? "ar" : "en");
    });

    /* ===== الإعدادات: صوت + مستوى الصوت ===== */
    var sheet = $("settingsSheet"), vol = $("volRange"), sw = $("sndSwitch");
    function paintSettings() {
      if (vol) vol.value = String(Math.round(clamp(save.volume, 0, 1) * 100));
      if (sw) sw.checked = soundOn;
      if ($("soundBtn")) $("soundBtn").setAttribute("aria-pressed", soundOn ? "true" : "false");
    }
    function openSettings(open) {
      if (!sheet) return;
      sheet.hidden = !open;
      if ($("settingsBtn")) $("settingsBtn").setAttribute("aria-pressed", open ? "true" : "false");
      if (open) paintSettings();
    }
    if ($("settingsBtn")) $("settingsBtn").addEventListener("click", function () { openSettings(sheet && sheet.hidden); });
    if ($("settingsClose")) $("settingsClose").addEventListener("click", function () { openSettings(false); });
    if (sheet) sheet.addEventListener("click", function (e) { if (e.target === sheet) openSettings(false); });
    if (vol) vol.addEventListener("input", function () {
      save.volume = clamp(Number(vol.value) / 100, 0, 1);
      applyVolume();
      persist();
      if (Number(vol.value) % 20 === 0) sfx("tap");
    });
    if (sw) sw.addEventListener("change", function () {
      soundOn = !!sw.checked;
      document.body.classList.toggle("is-muted", !soundOn);
      paintSettings();
      applyVolume();
      persist();
      if (soundOn) sfx("tap");
    });
    window.__paintSettings = paintSettings;

    $("restartBtn").addEventListener("click", function () {
      startLevel(levelIdx);
    });

    $("mapBtn").addEventListener("click", goMap);

    $("helpBtn").addEventListener("click", showHelp);

    $("bHammer").addEventListener("click", function () {
      if (mode !== "play" || busy) return;
      if (!boosters.hammer) { toast(t("noBoost")); return; }
      hammerMode = !hammerMode;
      renderBoosters();
      if (hammerMode) toast(t("pickCell"));
    });

    $("bShuffle").addEventListener("click", function () {
      if (!boosters.shuffle) { toast(t("noBoost")); return; }
      boosterShuffle();
    });

    $("bMoves").addEventListener("click", function () {
      if (!boosters.moves) { toast(t("noBoost")); return; }
      boosterMoves();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (overlayOpen) hideOverlay();
        else if (mode === "play") goMap();
      }
    });

    window.addEventListener("resize", debounce(function () { resize(); }, 140));
    if (window.ResizeObserver && $("boardWrap")) {
      var ro = new ResizeObserver(debounce(function () { resize(); }, 60));
      ro.observe($("boardWrap"));
    }
    window.addEventListener("orientationchange", debounce(function () { resize(); }, 220));
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && mode === "play" && !overlayOpen) { /* keep state, no timer runs */ }
    });
  }

  function init() {
    canvas = $("board");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    dbgStart();

    if (BRAND.logo) {
      if ($("brandLogo")) $("brandLogo").innerHTML = BRAND.logo;
      if ($("mapLogo")) $("mapLogo").innerHTML = BRAND.logo;
    }

    loadSave();
    document.body.classList.toggle("is-muted", !soundOn);

    var stored = null;
    try { stored = localStorage.getItem("mt-lang"); } catch (e) {}
    setLang(stored === "en" ? "en" : "ar");

    bindInput();
    bindUI();
    renderMap();
    startLoop();

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }

    /* testing hook: open index.html?debug=1 to inspect and drive the game */
    if (String(location.search).indexOf("debug") >= 0) {
      window.HALWA_DEBUG = {
        start: startLevel,
        map: goMap,
        swap: trySwap,
        grid: function () { return grid; },
        runs: runs,
        groups: groups,
        hasMove: hasMove,
        state: function () {
          return {
            level: levelIdx, moves: movesLeft, score: score, mode: mode,
            jelly: countJelly(), jellyTotal: jellyTotal, collected: collected,
            ice: iceLeft, ingredientsLeft: ingredientsLeft, ingredientsTotal: ingredientsTotal,
            boosters: { hammer: boosters.hammer, shuffle: boosters.shuffle, moves: boosters.moves },
            hint: hint ? 1 : 0,
            goal: goal, goalMet: goalMet(), stars: save.levels[levelIdx] || null,
            unlocked: save.unlocked, busy: busy, selected: selected,
            tiles: (function () {
              var out = [], r, c;
              if (!grid.length) return out;
              for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
                var tl = grid[r][c];
                out.push(tl ? (tl.special ? tl.special : tl.color) : null);
              }
              return out;
            })()
          };
        },
        allMoves: function () {
          var out = [], r, c;
          for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
            if (locked[r][c]) continue;
            if (grid[r][c] && grid[r][c].ing) continue;
            if (c + 1 < COLS && !locked[r][c + 1] && !(grid[r][c + 1] && grid[r][c + 1].ing)) {
              swapCells({ r: r, c: c }, { r: r, c: c + 1 });
              var ok = runs().length > 0;
              swapCells({ r: r, c: c }, { r: r, c: c + 1 });
              if (ok) out.push({ a: { r: r, c: c }, b: { r: r, c: c + 1 } });
            }
            if (r + 1 < ROWS && !locked[r + 1][c] && !(grid[r + 1][c] && grid[r + 1][c].ing)) {
              swapCells({ r: r, c: c }, { r: r + 1, c: c });
              var ok2 = runs().length > 0;
              swapCells({ r: r, c: c }, { r: r + 1, c: c });
              if (ok2) out.push({ a: { r: r, c: c }, b: { r: r + 1, c: c } });
            }
          }
          return out;
        },
        hammer: function (r, c) { return useHammer({ r: r, c: c }); },
        shuffleBoost: function () { return boosterShuffle(); },
        addMoves: function () { return boosterMoves(); },
        locked: function () { return locked; },
        jellyMap: function () { return jelly; },
        setMoves: function (m) { movesLeft = Math.max(0, m | 0); updateHUD(); },
        setScore: function (v) { score = Math.max(0, v | 0); updateHUD(); },
        loseNow: loseLevel,
        rescueLeft: rescueLeft,
        useRescue: useRescue,
        findMove: function () {
          var r, c;
          for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
            if (c + 1 < COLS) {
              swapCells({ r: r, c: c }, { r: r, c: c + 1 });
              var ok = runs().length > 0;
              swapCells({ r: r, c: c }, { r: r, c: c + 1 });
              if (ok) return { a: { r: r, c: c }, b: { r: r, c: c + 1 } };
            }
            if (r + 1 < ROWS) {
              swapCells({ r: r, c: c }, { r: r + 1, c: c });
              var ok2 = runs().length > 0;
              swapCells({ r: r, c: c }, { r: r + 1, c: c });
              if (ok2) return { a: { r: r, c: c }, b: { r: r + 1, c: c } };
            }
          }
          return null;
        }
      };
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
