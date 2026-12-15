/* مزرعة (MAZRAA) — farm game. No libraries, no network, everything drawn in code. */
(function () {
  "use strict";

  var B = window.MAZRAA || {};
  var LEVELS = window.FARM_LEVELS || [];
  var STORE = "mazraa.v1";
  var DAY_MS = 12000;
  var PLOTS_MAX = 12;

  /* ---------------- crops ---------------- */
  var CROPS = {
    tomato: {
      key: "tomato", cost: 8, sell: 22, days: 2, thirst: 0.55,
      name: { ar: "طماطم", en: "Tomato" }, tint: "#C6402F"
    },
    wheat: {
      key: "wheat", cost: 5, sell: 32, days: 3, thirst: 0.40,
      name: { ar: "قمح", en: "Wheat" }, tint: "#D8A73E"
    },
    bean: {
      key: "bean", cost: 10, sell: 26, days: 1.6, thirst: 0.62,
      name: { ar: "فول", en: "Beans" }, tint: "#5E8A3C"
    },
    pumpkin: {
      key: "pumpkin", cost: 16, sell: 76, days: 4, thirst: 0.78,
      name: { ar: "قرع", en: "Pumpkin" }, tint: "#D97B2A"
    }
  };
  var CROP_ORDER = ["tomato", "wheat", "bean", "pumpkin"];

  /* how you count each crop out loud: Arabic uses a dual, then 3-10 plural,
     then the singular again from 11 up. */
  var UNITS = {
    tomato: { ar: { dual: "حبتين طماطم", few: "حبات طماطم", many: "حبة طماطم" }, en: { one: "tomato", many: "tomatoes" } },
    wheat: { ar: { dual: "حزمتين قمح", few: "حزم قمح", many: "حزمة قمح" }, en: { one: "bundle of wheat", many: "bundles of wheat" } },
    bean: { ar: { dual: "قرنين فول", few: "قرون فول", many: "قرن فول" }, en: { one: "bean pod", many: "bean pods" } },
    pumpkin: { ar: { dual: "قرعتين", few: "قرع", many: "قرعة" }, en: { one: "pumpkin", many: "pumpkins" } }
  };

  function cropCount(n, crop) {
    var u = UNITS[crop];
    if (lang === "en") return num(n) + " " + (n === 1 ? u.en.one : u.en.many);
    if (n === 2) return u.ar.dual;
    return num(n) + " " + (n >= 3 && n <= 10 ? u.ar.few : u.ar.many);
  }

  function dayWord(n) {
    if (lang === "en") return n === 1 ? "day" : "days";
    if (n === 2) return "يومين";
    return n >= 3 && n <= 10 ? "أيام" : "يوم";
  }
  function daysPhrase(n) {
    if (lang === "en") return num(n) + " " + dayWord(n);
    if (n === 2) return "يومين";
    return num(n) + " " + dayWord(n);
  }

  /* ---------------- seasons ---------------- */
  var SEASONS = [
    { key: "spring", name: { ar: "الربيع", en: "Spring" }, grow: 1.00, thirst: 1.00, pest: 1.00, price: 1.00 },
    { key: "summer", name: { ar: "الصيف", en: "Summer" }, grow: 1.15, thirst: 1.50, pest: 1.30, price: 1.00 },
    { key: "autumn", name: { ar: "الخريف", en: "Autumn" }, grow: 1.00, thirst: 0.80, pest: 0.80, price: 1.10 },
    { key: "winter", name: { ar: "الشتا", en: "Winter" }, grow: 0.72, thirst: 0.55, pest: 0.40, price: 1.00 }
  ];
  function seasonOf(day) { return SEASONS[Math.floor((day - 1) / 6) % 4]; }

  /* ---------------- text ---------------- */
  var T = {
    tagline: { ar: "أرض وحصاد", en: "Field & harvest" },
    intro: {
      ar: "ازرع، اسقي، احصد. كل محصول له وقته وسعره، والمواسم بتتغير وانت بتلعب. سيب النبتة عطشانة أو فيها حشرة وهتخسرها. ٢٠ مرحلة، وكل مرحلة بتحتاج خطة مختلفة.",
      en: "Plant, water, harvest. Every crop has its own time and price, and the seasons turn while you play. Leave a plant thirsty or buggy and you lose it. 20 levels, each asking for a different plan."
    },
    mapTip: {
      ar: "النجوم: ٣ نجوم لو خلّصت الهدف بسرعة ومن غير ولا نبتة تموت، نجمتين لو اتأخرت شوية أو ضاعت نبتة أو اتنين، نجمة لو خلّصت الهدف بس.",
      en: "Stars: 3 if you hit the goal fast with nothing dead, 2 if you were slower or lost a plant or two, 1 for finishing the goal at all."
    },
    day: { ar: "اليوم", en: "Day" },
    goal: { ar: "هدفك", en: "Goal" },
    shop: { ar: "الدكان", en: "Shop" },
    help: { ar: "طريقة اللعب", en: "How to play" },
    mapShort: { ar: "المراحل", en: "Levels" },
    harvest: { ar: "احصد", en: "Harvest" },
    thirsty: { ar: "عطشانة", en: "Thirsty" },
    pest: { ar: "حشرة", en: "Bug" },
    ripe: { ar: "جاهزة", en: "Ready" },
    deadTag: { ar: "ماتت", en: "Dead" },
    emptyHint: { ar: "فاضية", en: "Empty" },
    locked: { ar: "مقفولة", en: "Locked" },
    planted: { ar: "اتزرعت", en: "Planted" },
    noCoins: { ar: "مش معاك فلوس كفاية", en: "Not enough coins" },
    watered: { ar: "اتسقت", en: "Watered" },
    cleared: { ar: "الحشرة اتشالت", en: "Bug cleared" },
    got: { ar: "كسبت", en: "Earned" },
    lost: { ar: "النبتة ماتت", en: "A plant died" },
    clearDead: { ar: "اتشالت من الأرض", en: "Cleared from the bed" },
    pickSeed: { ar: "اختار بذرة من تحت الأول", en: "Pick a seed below first" },
    lockedBed: { ar: "الحتة دي لسه مقفولة. افتحها من الدكان.", en: "This bed is still locked. Open it in the shop." },
    bought: { ar: "اتشترى", en: "Bought" },
    days: { ar: "أيام", en: "Days" },
    harvests: { ar: "حصاد", en: "Harvested" },
    losses: { ar: "خسائر", en: "Lost" },
    winTitle: { ar: "المرحلة خلصت", en: "Level done" },
    winSub: { ar: "هدفك خلص. اللي بعده مستنيك.", en: "Goal met. The next one is waiting." },
    failTitle: { ar: "الأيام اللي معاك خلصت", en: "Your days ran out" },
    failSub: { ar: "جرّب تاني بخطة أسرع.", en: "Try again with a faster plan." },
    daysLeft: { ar: "فاضل", en: "Left" },
    next: { ar: "المرحلة الجاية", en: "Next level" },
    again: { ar: "من الأول", en: "Play again" },
    levels: { ar: "المراحل", en: "Levels" },
    share: { ar: "شارك", en: "Share" },
    shareTitle: { ar: "ابعت المزرعة", en: "Send the farm" },
    copyLink: { ar: "انسخ اللينك", en: "Copy link" },
    copied: { ar: "اللينك اتنسخ", en: "Link copied" },
    close: { ar: "قفل", en: "Close" },
    noLossGoal: { ar: "من غير ولا نبتة تموت", en: "with nothing dead" },
    land: { ar: "حتة أرض زيادة", en: "One more bed" },
    landDesc: { ar: "بتفتح حتة فاضية تزرع فيها.", en: "Opens an empty bed to plant in." },
    well: { ar: "البئر", en: "The well" },
    wellDesc: { ar: "كل رشة بتسقي أكتر، والأرض بتمسك المية أطول.", en: "Every pour gives more water, and the soil holds it longer." },
    scare: { ar: "الفزاعة", en: "Scarecrow" },
    scareDesc: { ar: "بتقلل الحشرات اللي بتيجي على المحصول.", en: "Cuts the bugs that come for the crop." },
    maxed: { ar: "أعلى مستوى", en: "Maxed" },
    shopTitle: { ar: "الدكان", en: "Shop" },
    shopSub: { ar: "فلوسك بتتبني في الأرض والمية والحماية.", en: "Your coins go into land, water and protection." },
    helpTitle: { ar: "طريقة اللعب", en: "How to play" },
    lockedLevel: { ar: "اقفل المرحلة اللي قبلها الأول", en: "Finish the level before it first" },
    dayNew: { ar: "يوم جديد", en: "New day" },
    seasonNow: { ar: "الموسم", en: "Season" },
    speed: { ar: "السرعة", en: "Speed" },
    goalHarvest: { ar: "احصد", en: "Harvest" },
    goalCoins: { ar: "اكسب", en: "Earn" },
    goalCoinUnit: { ar: "عملة من الحصاد", en: "coins from harvest" },
    star3: { ar: "٣ نجوم", en: "3 stars" },
    star2: { ar: "نجمتين", en: "2 stars" },
    star1: { ar: "نجمة", en: "1 star" },
    progress: { ar: "النجوم", en: "Stars" }
  };

  var lang = "ar";
  function t(key) {
    var e = T[key];
    if (!e) return key;
    return e[lang] || e.ar;
  }
  function cropName(k) { return CROPS[k].name[lang] || CROPS[k].name.ar; }
  function num(n) {
    var s = String(n);
    if (lang !== "ar") return s;
    return s.replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function pct(x) { return num(Math.round(x * 100)) + "٪"; }

  /* ---------------- small icons ---------------- */
  var IC = {
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    bug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><ellipse cx="12" cy="13.5" rx="4.2" ry="5.4"/><path d="M12 8.1V6.4M9.2 6.6 7.6 4.9M14.8 6.6l1.6-1.7M7.6 12H4.4M16.4 12h3.2M8.2 16.4 5.6 18M15.8 16.4 18.4 18"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.7c3.4 4.2 6.2 7.5 6.2 10.9A6.2 6.2 0 0 1 5.8 13.6C5.8 10.2 8.6 6.9 12 2.7z"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 8.5c3-1.4 6-1.4 9 0s6 1.4 9 0"/><path d="M3 13c3-1.4 6-1.4 9 0s6 1.4 9 0"/><path d="M3 17.5c3-1.4 6-1.4 9 0s6 1.4 9 0"/></svg>',
    well: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9h16M6 9v10.5h12V9"/><path d="M4 9l2.5-4h11L20 9"/><path d="M12 9v4.5"/><path d="M9.5 15.5c0-1.4 1.1-2.4 2.5-4 1.4 1.6 2.5 2.6 2.5 4a2.5 2.5 0 0 1-5 0z" fill="currentColor" stroke="none"/></svg>',
    scare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 3v18"/><path d="M5.5 8.5h13"/><circle cx="12" cy="5.4" r="2.2"/><path d="M7.5 21l4.5-4 4.5 4"/></svg>'
  };

  /* ---------------- crop art (drawn, no images) ---------------- */
  function leaves(color, y) {
    return '<path d="M50 ' + y + ' Q30 ' + (y - 2) + ' 22 ' + (y - 22) + ' Q46 ' + (y - 26) + ' 50 ' + (y - 6) + ' Z" fill="' + color + '"/>' +
           '<path d="M50 ' + y + ' Q70 ' + (y - 2) + ' 78 ' + (y - 22) + ' Q54 ' + (y - 26) + ' 50 ' + (y - 6) + ' Z" fill="' + color + '" opacity=".86"/>';
  }

  function artTomato(stage) {
    if (stage === 0) return '<g><path d="M50 96V84" stroke="#5E8A3C" stroke-width="4" stroke-linecap="round"/>' + leaves("#93A845", 86) + '</g>';
    if (stage === 1) return '<g><path d="M50 96V66" stroke="#5A7A34" stroke-width="4.5" stroke-linecap="round"/>' + leaves("#93A845", 82) + leaves("#7E9439", 70) + '</g>';
    var ripe = stage >= 3;
    var fruit = ripe ? "#C6402F" : "#8FAE4A";
    var shine = ripe ? "#E97A63" : "#B9D07A";
    var r = ripe ? 8.5 : 6.5;
    return '<g><path d="M50 96V56" stroke="#4E6B2C" stroke-width="5" stroke-linecap="round"/>' +
      leaves("#7E9439", 84) + leaves("#6E8038", 70) + leaves("#93A845", 58) +
      '<circle cx="34" cy="74" r="' + r + '" fill="' + fruit + '"/><circle cx="31.8" cy="71.4" r="2.2" fill="' + shine + '" opacity=".8"/>' +
      '<circle cx="66" cy="66" r="' + (r - 0.5) + '" fill="' + fruit + '"/><circle cx="64" cy="63.6" r="2" fill="' + shine + '" opacity=".75"/>' +
      '<circle cx="50" cy="52" r="' + (r - 0.8) + '" fill="' + fruit + '"/><circle cx="48" cy="49.8" r="1.9" fill="' + shine + '" opacity=".8"/></g>';
  }

  function artWheat(stage) {
    var stalk = function (x, top, col) {
      return '<path d="M' + x + ' 96V' + top + '" stroke="' + col + '" stroke-width="3" stroke-linecap="round"/>';
    };
    var head = function (x, y, col, col2) {
      return '<path d="M' + x + ' ' + y + ' q-5 -5 0 -13 q5 8 0 13z" fill="' + col + '"/>' +
             '<path d="M' + (x + 6) + ' ' + (y + 4) + ' q-4 -5 0 -12 q4 7 0 12z" fill="' + col2 + '"/>';
    };
    if (stage === 0) return '<g>' + stalk(50, 80, "#93A845") + '<path d="M50 84 Q38 82 34 72" stroke="#93A845" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M50 84 Q62 82 66 72" stroke="#93A845" stroke-width="3" stroke-linecap="round" fill="none"/></g>';
    if (stage === 1) return '<g>' + stalk(38, 60, "#93A845") + stalk(50, 52, "#93A845") + stalk(62, 62, "#93A845") +
      '<path d="M38 74 q-8 -4 -9 -12" stroke="#93A845" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M62 78 q8 -4 9 -12" stroke="#93A845" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
    if (stage === 2) return '<g>' + stalk(38, 60, "#A8B558") + stalk(50, 52, "#A8B558") + stalk(62, 62, "#A8B558") +
      head(38, 62, "#C3CC72", "#B8C268") + head(50, 54, "#C3CC72", "#B8C268") + head(62, 64, "#C3CC72", "#B8C268") + '</g>';
    return '<g>' + stalk(34, 50, "#C79A34") + stalk(46, 40, "#D8A73E") + stalk(58, 48, "#C79A34") + stalk(68, 58, "#D8A73E") +
      head(34, 52, "#E8C468", "#DDB24F") + head(46, 42, "#E8C468", "#DDB24F") + head(58, 50, "#E8C468", "#DDB24F") + head(68, 60, "#E8C468", "#DDB24F") +
      '<path d="M50 96V70" stroke="#8E6B22" stroke-width="3" stroke-linecap="round"/></g>';
  }

  function artBean(stage) {
    if (stage === 0) return '<g><path d="M50 96V84" stroke="#4E7A2C" stroke-width="3.5" stroke-linecap="round"/><circle cx="43" cy="82" r="4" fill="#93A845"/><circle cx="57" cy="86" r="3.6" fill="#93A845"/></g>';
    var vine = '<path d="M50 96 C50 78 40 72 42 56 C44 42 58 40 56 26" stroke="#4E7A2C" stroke-width="3.4" stroke-linecap="round" fill="none"/>';
    var leaf1 = '<path d="M44 66 Q30 62 28 48 Q44 46 48 60 Z" fill="#7E9439"/>';
    var leaf2 = '<path d="M55 52 Q68 46 72 34 Q56 34 52 46 Z" fill="#93A845"/>';
    if (stage === 1) return '<g>' + vine + leaf1 + leaf2 + '</g>';
    var podCol = stage >= 3 ? "#C9D96B" : "#A8BC5E";
    var podCol2 = stage >= 3 ? "#B5C95A" : "#96AC52";
    if (stage === 2) return '<g>' + vine + leaf1 + leaf2 +
      '<path d="M60 72 q8 2 8 10 q-9 0 -8 -10z" fill="' + podCol + '"/>' +
      '<path d="M38 46 q-8 3 -7 11 q9 -1 7 -11z" fill="' + podCol2 + '"/></g>';
    return '<g>' + vine + leaf1 + leaf2 +
      '<path d="M60 72 q9 2 9 11 q-10 0 -9 -11z" fill="' + podCol + '"/>' +
      '<path d="M38 46 q-9 3 -8 12 q10 -1 8 -12z" fill="' + podCol2 + '"/>' +
      '<path d="M52 34 q9 2 8 11 q-10 -1 -8 -11z" fill="' + podCol + '"/>' +
      '<path d="M64 50 q7 3 6 10 q-8 -1 -6 -10z" fill="' + podCol2 + '"/></g>';
  }

  function artPumpkin(stage) {
    if (stage === 0) return '<g><path d="M50 96V86" stroke="#5A7A34" stroke-width="4" stroke-linecap="round"/>' + leaves("#93A845", 88) + '</g>';
    if (stage === 1) return '<g><path d="M50 96V70" stroke="#4E6B2C" stroke-width="4" stroke-linecap="round"/>' + leaves("#7E9439", 88) + leaves("#93A845", 74) + '<circle cx="50" cy="66" r="5" fill="#8FAE4A"/></g>';
    var ripe = stage >= 3;
    var body = ripe ? "#D97B2A" : "#8FAE4A";
    var rib = ripe ? "#B85F1C" : "#6E8038";
    return '<g><path d="M50 96V64" stroke="#4E6B2C" stroke-width="4.5" stroke-linecap="round"/>' + leaves("#6E8038", 88) + leaves("#7E9439", 76) +
      '<ellipse cx="50" cy="72" rx="' + (ripe ? 20 : 15) + '" ry="' + (ripe ? 15 : 12) + '" fill="' + body + '"/>' +
      '<path d="M50 57v30" stroke="' + rib + '" stroke-width="2.4" opacity=".7"/>' +
      '<path d="M38 60q-6 6 0 24" stroke="' + rib + '" stroke-width="2.2" fill="none" opacity=".55"/>' +
      '<path d="M62 60q6 6 0 24" stroke="' + rib + '" stroke-width="2.2" fill="none" opacity=".55"/>' +
      '<path d="M50 57q-4 -6 1 -9" stroke="#5A7A34" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  }

  function artDead() {
    return '<g opacity=".85"><path d="M50 96V70" stroke="#6B5B48" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M50 78 Q36 76 32 64" stroke="#6B5B48" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
      '<path d="M50 84 Q64 82 68 72" stroke="#6B5B48" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
      '<path d="M50 70 q-7 -4 -4 -10" stroke="#6B5B48" stroke-width="3" stroke-linecap="round" fill="none"/></g>';
  }

  function cropArt(crop, stage, dead) {
    if (dead) return artDead();
    if (crop === "tomato") return artTomato(stage);
    if (crop === "wheat") return artWheat(stage);
    if (crop === "bean") return artBean(stage);
    return artPumpkin(stage);
  }
  function artSVG(crop, stage, dead) {
    return '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true">' + cropArt(crop, stage, dead) + '</svg>';
  }
  function seedSVG(crop) {
    return '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true">' + cropArt(crop, 3, false) + '</svg>';
  }

  /* ---------------- storage ---------------- */
  var P = { stars: {}, unlocked: 1, muted: false, lang: "ar" };

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && typeof o === "object") {
        if (o.stars && typeof o.stars === "object") P.stars = o.stars;
        if (typeof o.unlocked === "number") P.unlocked = Math.max(1, Math.min(LEVELS.length, o.unlocked));
        P.muted = !!o.muted;
        P.lang = o.lang === "en" ? "en" : "ar";
      }
    } catch (e) {}
  }
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        stars: P.stars, unlocked: P.unlocked, muted: P.muted, lang: P.lang
      }));
    } catch (e) {}
  }

  /* ---------------- sound ---------------- */
  var actx = null;
  function beep(freq, dur, type, vol) {
    if (P.muted) return;
    try {
      if (!actx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        actx = new C();
      }
      if (actx.state === "suspended") actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.value = 0;
      o.connect(g); g.connect(actx.destination);
      var now = actx.currentTime;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(vol == null ? 0.07 : vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.start(now); o.stop(now + dur + 0.02);
    } catch (e) {}
  }
  function sfxPlant() { beep(320, 0.12, "triangle", 0.06); }
  function sfxWater() { beep(520, 0.1, "sine", 0.05); }
  function sfxHarvest() { beep(660, 0.1, "triangle", 0.07); setTimeout(function () { beep(880, 0.13, "triangle", 0.06); }, 70); }
  function sfxBad() { beep(160, 0.24, "sawtooth", 0.05); }
  function sfxWin() { [523, 659, 784].forEach(function (f, i) { setTimeout(function () { beep(f, 0.22, "triangle", 0.06); }, i * 110); }); }
  function sfxTap() { beep(440, 0.05, "sine", 0.03); }

  /* ---------------- dom ---------------- */
  function $(id) { return document.getElementById(id); }
  var el = {};
  function grab() {
    ["app", "brandLogo", "brandName", "mapLogo", "mapTitle", "mapProgress", "mapBar", "levels",
     "mapScreen", "gameScreen", "field", "seeds", "hudDay", "hudCoins", "seasonChip", "seasonName",
     "seasonDot", "sky", "sunDot", "hudLeft", "leftChip", "goalText", "goalCount", "overlay", "ovBody", "ovClose",
     "toast", "langBtn", "soundBtn", "shopBtn", "helpBtn", "mapBtn", "speedBtn"].forEach(function (k) {
      el[k] = $(k);
    });
  }

  /* ---------------- economy ---------------- */
  function landCost(land) { return 26 + Math.max(0, land - 3) * 22; }
  function wellCost(level) { return level === 1 ? 90 : 190; }
  function scareCost(level) { return level === 0 ? 80 : 170; }
  function pourAmount(well) { return 0.55 + 0.12 * (well - 1); }
  function wellThirst(well) { return 1 - 0.09 * (well - 1); }
  function pestChance(level, scare, season) {
    var base = [0.17, 0.085, 0.03][scare] || 0.17;
    return base * (level.pest || 1) * season.pest;
  }

  /* ---------------- state ---------------- */
  var S = {
    level: null, coins: 0, day: 1, dayT: 0, plots: [], land: 0, well: 1, scare: 0,
    harvested: {}, harvestedTotal: 0, coinsEarned: 0, losses: 0, daysUsed: 1,
    running: false, speed: 1, sel: "tomato", selPlot: -1, over: false, last: 0, raf: 0
  };

  function emptyPlot() {
    return { crop: null, g: 0, water: 0, pest: false, pestT: 0, dryT: 0, dead: false, ripe: false, sig: "" };
  }

  function startLevel(n) {
    var L = LEVELS[n - 1];
    if (!L) return;
    S.level = L;
    S.coins = L.start.coins;
    S.day = L.start.day;
    S.dayT = 0;
    S.land = Math.min(PLOTS_MAX, L.start.plots);
    S.well = L.start.well || 1;
    S.scare = L.start.scare || 0;
    S.plots = [];
    for (var i = 0; i < PLOTS_MAX; i++) S.plots.push(emptyPlot());
    S.harvested = {};
    S.harvestedTotal = 0;
    S.coinsEarned = 0;
    S.losses = 0;
    S.daysUsed = 1;
    S.over = false;
    S.sel = "tomato";
    S.selPlot = -1;
    S.speed = 1;
    el.speedBtn.textContent = lang === "ar" ? "×١" : "×1";
    buildField();
    renderSeeds();
    renderHud();
    showScreen("game");
    S.running = true;
    S.last = 0;
    if (!S.raf) S.raf = requestAnimationFrame(loop);
    toast(levelLabel(L) + " · " + goalText(L));
  }

  function levelLabel(L) { return (lang === "ar" ? "مرحلة " : "Level ") + num(L.n); }

  function goalText(L) {
    var g = L.goal, parts = [];
    if (g.kind === "harvest") {
      parts.push(t("goalHarvest") + " " + (g.crop ? cropCount(g.count, g.crop)
        : (lang === "ar" ? num(g.count) + (g.count >= 3 && g.count <= 10 ? " حبات" : " حبة") : num(g.count) + (g.count === 1 ? " crop" : " crops"))));
    } else if (g.kind === "crops") {
      var bits = g.crops.map(function (c) { return cropCount(c.count, c.crop); });
      parts.push(t("goalHarvest") + " " + bits.join(" + "));
    } else if (g.kind === "coins") {
      parts.push(t("goalCoins") + " " + num(g.coins) + " " + t("goalCoinUnit"));
    }
    if (g.noLoss) parts.push("· " + t("noLossGoal"));
    return parts.join(" ");
  }

  function goalProgress() {
    var L = S.level, g = L.goal;
    if (!L) return { done: false, text: "" };
    if (g.kind === "harvest") {
      var c = S.harvested[g.crop || "__any"] || 0;
      if (!g.crop) c = S.harvestedTotal;
      return { done: c >= g.count, text: num(Math.min(c, g.count)) + " / " + num(g.count) };
    }
    if (g.kind === "crops") {
      var done = g.crops.every(function (x) { return (S.harvested[x.crop] || 0) >= x.count; });
      var txt = g.crops.map(function (x) { return num(Math.min(S.harvested[x.crop] || 0, x.count)) + "/" + num(x.count); }).join(" · ");
      return { done: done, text: txt };
    }
    return { done: S.coinsEarned >= g.coins, text: num(Math.min(S.coinsEarned, g.coins)) + " / " + num(g.coins) };
  }

  /* ---------------- screens ---------------- */
  function showScreen(which) {
    var game = which === "game";
    el.mapScreen.hidden = game;
    el.gameScreen.hidden = !game;
    if (game) { renderHud(); }
    else { S.running = false; renderMap(); }
  }

  function starRow(n, cls) {
    var out = "";
    for (var i = 0; i < 3; i++) {
      out += '<i class="' + (i < n ? "on" : "off") + '">' + IC.star + "</i>";
    }
    return out;
  }

  function renderMap() {
    var total = 0, got = 0;
    LEVELS.forEach(function (L) { total += 3; got += (P.stars[L.n] || 0); });
    el.mapProgress.textContent = num(got) + " / " + num(total);
    el.mapBar.style.width = (total ? (got / total) * 100 : 0) + "%";

    var html = "";
    LEVELS.forEach(function (L) {
      var stars = P.stars[L.n] || 0;
      var locked = L.n > P.unlocked;
      var cls = "lvl" + (stars ? " is-done" : "") + (locked ? " is-locked" : "") + (L.n === P.unlocked && !stars ? " is-next" : "");
      html += '<button class="' + cls + '" type="button" data-lvl="' + L.n + '" role="listitem" aria-label="' + levelLabel(L) + '">';
      html += '<span class="lvl-n">' + num(L.n) + "</span>";
      html += '<span class="lvl-name">' + L.name[lang] + "</span>";
      if (locked) html += '<span class="lvl-lock">' + IC.lock + "</span>";
      else html += '<span class="lvl-stars">' + starRow(stars) + "</span>";
      html += "</button>";
    });
    el.levels.innerHTML = html;
  }

  /* ---------------- field ---------------- */
  function buildField() {
    el.field.innerHTML = "";
    for (var i = 0; i < PLOTS_MAX; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "plot";
      b.setAttribute("data-i", String(i));
      b.innerHTML = '<span class="plot-art"></span><span class="plot-badge"></span>' +
        '<span class="plot-wet"><i></i></span><span class="plot-empty-hint"></span>';
      el.field.appendChild(b);
    }
    for (var j = 0; j < PLOTS_MAX; j++) renderPlot(j, true);
  }

  function stageOf(p) {
    var c = CROPS[p.crop];
    if (!c) return 0;
    var f = p.g / c.days;
    if (p.ripe) return 2;
    if (f < 0.42) return 0;
    if (f < 0.82) return 1;
    return 2;
  }

  function plotSig(p, i) {
    if (!p) return "none";
    var locked = i >= S.land;
    return [locked ? "L" : "o", p.crop || "-", stageOf(p), p.ripe ? "R" : "", p.dead ? "D" : "",
      p.pest ? "P" : "", p.water <= 0.02 ? "d" : (p.water < 0.3 ? "t" : ""), i === S.selPlot ? "S" : ""].join("|");
  }

  function renderPlot(i, force) {
    var p = S.plots[i];
    var node = el.field.children[i];
    if (!node) return;
    var sig = plotSig(p, i);
    var locked = i >= S.land;

    if (force || node.dataset.sig !== sig) {
      node.dataset.sig = sig;
      var art = node.querySelector(".plot-art");
      var badge = node.querySelector(".plot-badge");
      var hint = node.querySelector(".plot-empty-hint");
      node.className = "plot" + (locked ? " is-locked" : "") +
        (p.dead ? " is-dead" : "") + (p.ripe ? " is-ripe" : "") +
        (p.water < 0.3 && p.crop && !p.dead ? " is-dry" : "") +
        (i === S.selPlot ? " is-selected" : "");

      if (locked) {
        art.innerHTML = "";
        badge.innerHTML = "";
        hint.innerHTML = '<span class="plot-lock">' + IC.lock + "</span>";
      } else if (p.dead) {
        art.innerHTML = artSVG(p.crop || "tomato", 2, true);
        badge.innerHTML = '<span class="plot-tag tag-pest">' + t("deadTag") + "</span>";
        hint.textContent = "";
      } else if (p.crop) {
        art.innerHTML = artSVG(p.crop, p.ripe ? 3 : stageOf(p), false);
        hint.textContent = "";
        var tags = "";
        if (p.ripe) tags += '<span class="plot-tag tag-ripe">' + t("harvest") + "</span>";
        else if (p.pest) tags += '<span class="plot-tag tag-pest">' + t("pest") + "</span>";
        else if (p.water < 0.3) tags += '<span class="plot-tag tag-thirst">' + t("thirsty") + "</span>";
        badge.innerHTML = tags;
      } else {
        art.innerHTML = "";
        badge.innerHTML = "";
        hint.textContent = t("emptyHint");
      }
    }
    var wet = node.querySelector(".plot-wet");
    if (wet) wet.style.display = locked ? "none" : "";
    var bar = node.querySelector(".plot-wet i");
    if (bar) bar.style.width = Math.max(0, Math.min(1, p.water)) * 100 + "%";
  }

  function renderAllPlots(force) {
    for (var i = 0; i < PLOTS_MAX; i++) renderPlot(i, !!force);
  }

  /* ---------------- seeds + hud ---------------- */
  function renderSeeds() {
    var html = "";
    CROP_ORDER.forEach(function (k) {
      var c = CROPS[k];
      var poor = S.coins < c.cost;
      html += '<button class="seed' + (S.sel === k ? " is-on" : "") + (poor ? " is-poor" : "") + '" type="button" data-seed="' + k + '">' +
        '<span class="seed-ic">' + seedSVG(k) + "</span>" +
        '<span class="seed-n">' + cropName(k) + "</span>" +
        '<span class="seed-p">' + num(c.cost) + "</span>" +
        "</button>";
    });
    el.seeds.innerHTML = html;
  }

  function renderHud() {
    if (!S.level) return;
    var se = seasonOf(S.day);
    el.hudDay.textContent = num(S.day);
    el.hudCoins.textContent = num(S.coins);
    el.seasonName.textContent = se.name[lang];
    var left = Math.max(0, lastDay() - S.day + 1);
    el.hudLeft.textContent = daysPhrase(left);
    el.leftChip.className = "chip chip-days" + (left <= 2 ? " is-low" : "");
    el.sky.className = "sky season-" + se.key;
    var gp = goalProgress();
    el.goalText.textContent = goalText(S.level);
    el.goalCount.textContent = gp.text;
    el.goalCount.style.color = gp.done ? "var(--good)" : "";
  }

  function tickVisuals() {
    var frac = Math.min(1, S.dayT / DAY_MS);
    el.sunDot.style.insetInlineStart = (frac * 92) + "%";
    for (var i = 0; i < PLOTS_MAX; i++) renderPlot(i, false);
  }

  /* ---------------- toast + overlay ---------------- */
  var toastT = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-in");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.toast.classList.remove("is-in"); }, 1900);
  }

  function openOverlay(html, opts) {
    opts = opts || {};
    S.ovMode = opts.mode || "";
    el.ovBody.innerHTML = html;
    el.ovClose.hidden = opts.closable === false;
    el.overlay.hidden = false;
    requestAnimationFrame(function () { el.overlay.classList.add("is-in"); });
  }
  function closeOverlay() {
    if (S.ovMode === "share" && S.resultHtml) { openOverlay(S.resultHtml, { closable: false, mode: "result" }); return; }
    el.overlay.classList.remove("is-in");
    setTimeout(function () { el.overlay.hidden = true; }, 180);
  }

  /* ---------------- the clock ---------------- */
  function lastDay() { return S.level.start.day + S.level.days - 1; }

  function newDay() {
    S.day += 1;
    S.daysUsed = S.day - S.level.start.day + 1;
    var se = seasonOf(S.day);
    var pChance = pestChance(S.level, S.scare, se);
    for (var i = 0; i < S.land; i++) {
      var p = S.plots[i];
      if (!p.crop || p.dead || p.ripe) continue;
      if (!p.pest && Math.random() < pChance) { p.pest = true; p.pestT = 0; }
    }
    renderHud();
    if (S.day > lastDay()) { endLevel(false); return; }
    if (S.day === S.level.start.day + 1) toast(t("dayNew") + " · " + se.name[lang]);
  }

  function killPlot(i, why) {
    var p = S.plots[i];
    if (!p.crop || p.dead) return;
    p.dead = true;
    p.ripe = false;
    p.pest = false;
    S.losses += 1;
    sfxBad();
    toast(why || t("lost"));
    renderPlot(i, true);
  }

  function step(dt) {
    S.dayT += dt;
    while (S.dayT >= DAY_MS && !S.over) {
      S.dayT -= DAY_MS;
      newDay();
    }
    if (S.over) return;
    var dtDays = dt / DAY_MS;
    var se = seasonOf(S.day);
    var thirstMul = se.thirst * wellThirst(S.well);

    for (var i = 0; i < S.land; i++) {
      var p = S.plots[i];
      if (!p.crop || p.dead) continue;
      var c = CROPS[p.crop];
      if (p.ripe) continue;   /* a mature crop waits for the player, it does not die */
      {
        var speed = se.grow * (p.pest ? 0.35 : 1) * (p.water > 0.02 ? 1 : 0.5);
        p.g += dtDays * speed;
        if (p.g >= c.days) { p.g = c.days; p.ripe = true; p.pest = false; }
      }
      p.water = Math.max(0, p.water - dtDays * c.thirst * thirstMul);
      if (p.water <= 0.02) p.dryT += dtDays; else p.dryT = Math.max(0, p.dryT - dtDays * 1.5);
      if (p.pest) p.pestT += dtDays; else p.pestT = 0;

      if (p.dryT >= 0.7) { killPlot(i, t("lost") + " · " + (lang === "ar" ? "عطش" : "thirst")); continue; }
      if (p.pestT >= 1.2) { killPlot(i, t("lost") + " · " + (lang === "ar" ? "حشرات" : "pests")); continue; }
    }

    var gp = goalProgress();
    if (gp.done) { endLevel(true); return; }
  }

  var lastVis = 0;
  function loop(ts) {
    S.raf = requestAnimationFrame(loop);
    if (!S.last) S.last = ts;
    /* the speed button has to move the clock, not just its label */
    var dt = Math.min(240, ts - S.last) * S.speed;
    S.last = ts;
    if (S.running && !S.over) step(dt);
    if (ts - lastVis > 90) { lastVis = ts; tickVisuals(); }
  }

  /* ---------------- actions on a bed ---------------- */
  function plant(i, key) {
    var c = CROPS[key];
    if (S.coins < c.cost) { toast(t("noCoins")); sfxBad(); return; }
    S.coins -= c.cost;
    var p = emptyPlot();
    p.crop = key;
    p.water = 1;
    S.plots[i] = p;
    S.selPlot = i;
    sfxPlant();
    renderHud();
    renderSeeds();
    renderPlot(i, true);
  }

  function harvest(i) {
    var p = S.plots[i];
    if (!p.crop || !p.ripe) return;
    var c = CROPS[p.crop];
    var money = Math.round(c.sell * seasonOf(S.day).price);
    S.coins += money;
    S.coinsEarned += money;
    S.harvested[c.key] = (S.harvested[c.key] || 0) + 1;
    S.harvestedTotal += 1;
    var fresh = emptyPlot();
    fresh.water = 0.5;
    S.plots[i] = fresh;
    sfxHarvest();
    toast(t("got") + " " + num(money) + " · " + cropName(c.key));
    renderHud();
    renderSeeds();
    renderPlot(i, true);
    var gp = goalProgress();
    if (gp.done) endLevel(true);
  }

  function tapPlot(i) {
    if (S.over) return;
    if (i >= S.land) { toast(t("lockedBed")); openShop(); return; }
    var p = S.plots[i];
    if (p.dead) {
      S.plots[i] = emptyPlot();
      sfxTap();
      toast(t("clearDead"));
      renderPlot(i, true);
      return;
    }
    if (p.ripe) { harvest(i); return; }
    if (p.crop) {
      var hadPest = p.pest;
      p.pest = false;
      p.pestT = 0;
      p.water = Math.min(1, p.water + pourAmount(S.well));
      sfxWater();
      toast(hadPest ? t("cleared") : t("watered") + " · " + pct(p.water));
      renderPlot(i, true);
      return;
    }
    plant(i, S.sel);
  }

  /* ---------------- level end ---------------- */
  function starsFor(won) {
    if (!won) return 0;
    var L = S.level;
    if (S.daysUsed <= L.par.three && S.losses === 0) return 3;
    if (S.daysUsed <= L.par.two && S.losses <= 2) return 2;
    return 1;
  }

  function endLevel(won) {
    if (S.over) return;
    S.over = true;
    S.running = false;
    var stars = starsFor(won);
    if (won) {
      sfxWin();
      P.stars[S.level.n] = Math.max(P.stars[S.level.n] || 0, stars);
      if (S.level.n >= P.unlocked) P.unlocked = Math.min(LEVELS.length, S.level.n + 1);
      save();
    } else {
      sfxBad();
    }
    var shownDays = Math.min(S.daysUsed, S.level.days);
    var stats = '<div class="ov-stats">' +
      '<span class="ov-stat"><b>' + num(shownDays) + "</b><span>" + t("days") + "</span></span>" +
      '<span class="ov-stat"><b>' + num(S.harvestedTotal) + "</b><span>" + t("harvests") + "</span></span>" +
      '<span class="ov-stat"><b>' + num(S.losses) + "</b><span>" + t("losses") + "</span></span>" +
      "</div>";

    var html = "";
    if (won) {
      html += '<div class="ov-stars">' + starRow(stars) + "</div>";
      html += '<h2 class="ov-title" id="ovTitle">' + t("winTitle") + " · " + S.level.name[lang] + "</h2>";
      html += '<p class="ov-sub">' + t("winSub") + "</p>" + stats;
    } else {
      html += '<h2 class="ov-title" id="ovTitle">' + t("failTitle") + "</h2>";
      html += '<p class="ov-sub">' + (lang === "ar"
        ? "الهدف ما خلصش في " + daysPhrase(S.level.days) + ". جرّب تاني بخطة أسرع."
        : "The goal was not met in the " + daysPhrase(S.level.days) + " you had. Try again with a faster plan.") + "</p>" + stats;
    }
    html += '<div class="ov-actions">';
    if (won && S.level.n < LEVELS.length) html += '<button class="btn btn-main" type="button" data-act="next">' + t("next") + " · " + num(S.level.n + 1) + "</button>";
    html += '<button class="btn ' + (won && S.level.n < LEVELS.length ? "btn-ghost" : "btn-main") + '" type="button" data-act="again">' + t("again") + "</button>";
    html += '<div class="btn-row"><button class="btn btn-ghost" type="button" data-act="levels">' + t("levels") + "</button>" +
      '<button class="btn btn-ghost" type="button" data-act="share">' + t("share") + "</button></div>";
    html += "</div>";
    S.resultHtml = html;
    openOverlay(html, { closable: false, mode: "result" });
    renderMap();
  }

  /* ---------------- shop ---------------- */
  function shopRow(kind, icon, name, desc, price, maxed) {
    var btn = maxed
      ? '<span class="shop-buy" style="background:rgba(58,36,23,.10);color:var(--muted)">' + t("maxed") + "</span>"
      : '<button class="shop-buy" type="button" data-buy="' + kind + '"' + (S.coins < price ? " disabled" : "") + ">" + num(price) + "</button>";
    return '<div class="shop-row' + (maxed ? " is-bought" : "") + '">' +
      '<span class="shop-ic">' + icon + "</span>" +
      '<span class="shop-txt"><span class="shop-n">' + name + '</span><span class="shop-d">' + desc + "</span></span>" +
      btn + "</div>";
  }

  function openShop() {
    var landMax = S.land >= PLOTS_MAX;
    var wellMax = S.well >= 3;
    var scareMax = S.scare >= 2;
    var html = '<h2 class="ov-title" id="ovTitle">' + t("shopTitle") + "</h2>" +
      '<p class="ov-sub">' + t("shopSub") + "</p>" +
      '<p class="ov-sub" style="margin-bottom:10px;font-weight:700;color:var(--clay-dark)">' +
      (lang === "ar" ? "معاك " : "You have ") + num(S.coins) + (lang === "ar" ? " عملة" : " coins") + "</p>" +
      '<div class="shop-list">' +
      shopRow("land", IC.bed, t("land") + " · " + (lang === "ar" ? num(S.land) + " من " + num(PLOTS_MAX) : num(S.land) + " of " + num(PLOTS_MAX)), t("landDesc"), landCost(S.land), landMax) +
      shopRow("well", IC.well, t("well") + " · " + (wellMax ? t("maxed") : (lang === "ar" ? "للمستوى " + num(S.well + 1) : "to level " + num(S.well + 1))), t("wellDesc"), wellCost(S.well), wellMax) +
      shopRow("scare", IC.scare, t("scare") + " · " + (scareMax ? t("maxed") : (lang === "ar" ? "للمستوى " + num(S.scare + 1) : "to level " + num(S.scare + 1))), t("scareDesc"), scareCost(S.scare), scareMax) +
      "</div>" +
      '<div class="ov-actions" style="margin-top:14px"><button class="btn btn-ghost" type="button" data-act="close">' + t("close") + "</button></div>";
    openOverlay(html, { closable: true, mode: "shop" });
  }

  function buy(kind) {
    var price = 0;
    if (kind === "land") {
      if (S.land >= PLOTS_MAX) return;
      price = landCost(S.land);
      if (S.coins < price) { toast(t("noCoins")); sfxBad(); return; }
      S.coins -= price; S.land += 1;
    } else if (kind === "well") {
      if (S.well >= 3) return;
      price = wellCost(S.well);
      if (S.coins < price) { toast(t("noCoins")); sfxBad(); return; }
      S.coins -= price; S.well += 1;
    } else if (kind === "scare") {
      if (S.scare >= 2) return;
      price = scareCost(S.scare);
      if (S.coins < price) { toast(t("noCoins")); sfxBad(); return; }
      S.coins -= price; S.scare += 1;
    }
    sfxTap();
    toast(t("bought") + " · " + t(kind));
    renderHud();
    renderSeeds();
    renderAllPlots();
    openShop();
  }

  /* ---------------- help ---------------- */
  function openHelp() {
    var steps = lang === "ar" ? [
      "<b>اختار بذرة</b> من الشريط اللي تحت، وبعدين دوس على حتة فاضية تزرعها. كل محصول له سعر ووقت نمو.",
      "<b>المية:</b> الشريط الأزرق اللي تحت الحتة هو مية الأرض. دوس على النبتة تسقيها. لو المية خلصت النبتة بتبطّأ، ولو سبتها حوالي نص يوم كده بتموت.",
      "<b>الحشرات:</b> لو ظهرت حشرة على نبتة، دوس عليها على طول. لو سبتها أكتر من يوم المحصول بيضيع.",
      "<b>المواسم:</b> كل ٦ أيام بيبدأ موسم جديد. الصيف النمو فيه أسرع بس الأرض بتنشف أسرع، والشتا العكس، والخريف بيبيع أغلى.",
      "<b>الدكان:</b> فلوسك تروح لأرض زيادة، أو بئر أقوى، أو فزاعة. الأرض الزيادة بتزود دخلك، والبئر والفزاعة بيقللوا اللي ممكن يضيع.",
      "<b>النجوم:</b> ٣ نجوم لو خلّصت الهدف بسرعة ومن غير ولا نبتة تموت."
    ] : [
      "<b>Pick a seed</b> in the tray, then tap an empty bed to plant it. Every crop has its own price and growing time.",
      "<b>Water:</b> the blue bar under a bed is its moisture. Tap a plant to water it. At zero it slows down, then dies within most of a day.",
      "<b>Bugs:</b> if one shows up, tap the plant right away. Leave it a full day and you lose the crop.",
      "<b>Seasons:</b> a new season every 6 days. Summer grows faster but dries faster, winter the reverse, autumn pays more.",
      "<b>Shop:</b> coins go into more beds, a stronger well, or a scarecrow. Beds add income; the well and scarecrow cut what you can lose.",
      "<b>Stars:</b> 3 for reaching the goal fast with nothing dead."
    ];
    var html = '<h2 class="ov-title" id="ovTitle">' + t("helpTitle") + "</h2>" +
      '<ul class="help-list">' + steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul>" +
      '<div class="ov-actions"><button class="btn btn-main" type="button" data-act="close">' + t("close") + "</button></div>";
    openOverlay(html, { closable: true, mode: "help" });
  }

  /* ---------------- share ---------------- */
  var SITE = "https://tantawe.pages.dev/games/farm/";
  function shareText() {
    var lvl = S.level ? S.level.n : P.unlocked;
    var stars = P.stars[lvl] || 0;
    if (lang === "ar") {
      return "مزرعة — وصلت للمرحلة " + num(lvl) + " بـ" + num(stars) + " نجوم 🌱\n" + SITE;
    }
    return "MAZRAA — reached level " + lvl + " with " + stars + " stars 🌱\n" + SITE;
  }
  function openShare() {
    var lvl = S.level ? S.level.n : P.unlocked;
    var stars = S.level ? (P.stars[S.level.n] || 0) : (P.stars[P.unlocked] || 0);
    var html = '<h2 class="ov-title" id="ovTitle">' + t("shareTitle") + "</h2>" +
      '<div class="share-card">' +
      '<span class="share-logo">' + (B.logo || "") + "</span>" +
      '<span class="share-name">' + (B.name ? B.name[lang] : "مزرعة") + "</span>" +
      '<span class="share-line">' + (lang === "ar" ? "المرحلة " : "Level ") + num(lvl) + " · " + t(stars === 3 ? "star3" : stars === 2 ? "star2" : "star1") + "</span>" +
      '<span class="share-stars">' + starRow(stars) + "</span>" +
      '<span class="share-url" dir="ltr">tantawe.pages.dev/games/farm/</span>' +
      "</div>" +
      '<div class="ov-actions" style="margin-top:14px"><button class="btn btn-main" type="button" data-act="copy">' + t("copyLink") + "</button>" +
      '<button class="btn btn-ghost" type="button" data-act="close">' + t("close") + "</button></div>";
    openOverlay(html, { closable: true, mode: "share" });
  }
  function copyShare() {
    var text = shareText();
    var done = function () { toast(t("copied")); };
    if (navigator.share) {
      navigator.share({ text: text }).then(done).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { toast(text); });
      return;
    }
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast(text); }
    document.body.removeChild(ta);
  }

  /* ---------------- language ---------------- */
  function setLang(l) {
    lang = l === "en" ? "en" : "ar";
    P.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      var e = T[k];
      if (e) nodes[i].textContent = e[lang] || e.ar;
    }
    var nm = B.name ? B.name[lang] : "مزرعة";
    el.brandName.textContent = nm;
    el.mapTitle.textContent = nm;
    el.langBtn.querySelector("span").textContent = lang === "ar" ? "EN" : "ع";
    document.title = lang === "ar" ? "مزرعة — لعبة الأرض والحصاد" : "MAZRAA — the field and harvest game";
    el.speedBtn.textContent = lang === "ar" ? (S.speed === 2 ? "×٢" : "×١") : (S.speed === 2 ? "×2" : "×1");
    renderMap();
    if (S.level) {
      renderHud();
      renderSeeds();
      renderAllPlots(true);
    }
    save();
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    el.field.addEventListener("click", function (e) {
      var b = e.target.closest(".plot");
      if (!b) return;
      tapPlot(parseInt(b.getAttribute("data-i"), 10));
    });

    el.seeds.addEventListener("click", function (e) {
      var b = e.target.closest("[data-seed]");
      if (!b) return;
      S.sel = b.getAttribute("data-seed");
      sfxTap();
      renderSeeds();
    });

    document.addEventListener("click", function (e) {
      var lv = e.target.closest("[data-lvl]");
      if (lv) {
        var n = parseInt(lv.getAttribute("data-lvl"), 10);
        if (n > P.unlocked) { toast(t("lockedLevel")); sfxBad(); return; }
        closeOverlay();
        startLevel(n);
        return;
      }
      var buyBtn = e.target.closest("[data-buy]");
      if (buyBtn) { buy(buyBtn.getAttribute("data-buy")); return; }

      var act = e.target.closest("[data-act]");
      if (act) {
        var a = act.getAttribute("data-act");
        if (a === "next") { closeOverlay(); startLevel(Math.min(LEVELS.length, S.level.n + 1)); }
        else if (a === "again") { closeOverlay(); startLevel(S.level.n); }
        else if (a === "levels") { closeOverlay(); S.running = false; showScreen("map"); }
        else if (a === "share") { openShare(); }
        else if (a === "copy") { copyShare(); }
        else if (a === "close") { closeOverlay(); }
        return;
      }
    });

    el.langBtn.addEventListener("click", function () { setLang(lang === "ar" ? "en" : "ar"); });
    el.soundBtn.addEventListener("click", function () {
      P.muted = !P.muted;
      document.body.classList.toggle("is-muted", P.muted);
      el.soundBtn.setAttribute("aria-pressed", P.muted ? "false" : "true");
      save();
      if (!P.muted) sfxTap();
    });
    el.shopBtn.addEventListener("click", openShop);
    el.helpBtn.addEventListener("click", openHelp);
    el.mapBtn.addEventListener("click", function () {
      S.running = false;
      closeOverlay();
      showScreen("map");
    });
    el.speedBtn.addEventListener("click", function () {
      S.speed = S.speed === 1 ? 2 : 1;
      el.speedBtn.textContent = lang === "ar" ? (S.speed === 2 ? "×٢" : "×١") : (S.speed === 2 ? "×2" : "×1");
      toast(t("speed") + " · " + (lang === "ar" ? (S.speed === 2 ? "×٢" : "×١") : "×" + S.speed));
    });
    el.ovClose.addEventListener("click", closeOverlay);
    el.overlay.addEventListener("click", function (e) {
      if (e.target === el.overlay && !el.ovClose.hidden) closeOverlay();
    });
  }

  /* ---------------- boot ---------------- */
  function init() {
    load();
    grab();
    lang = P.lang === "en" ? "en" : "ar";
    if (B.logo) {
      el.brandLogo.innerHTML = B.logo;
      el.mapLogo.innerHTML = B.logo;
    }
    document.body.classList.toggle("is-muted", P.muted);
    el.soundBtn.setAttribute("aria-pressed", P.muted ? "false" : "true");
    wire();
    setLang(lang);
    showScreen("map");
    S.raf = requestAnimationFrame(loop);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
