/* صمود (SUMUD) — core: the one simulation the game and the balance tests share.
   No DOM, no dependencies, seeded randomness so a test run can be replayed. */
window.SURV = (function () {
  "use strict";

  var W = 520, H = 820;           /* logical arena, portrait */
  var BASE_AREA = W * H;          /* the arena the wave counts were tuned on */
  var MAX_WAVE = 12;

  /* ---------------- seeded random ---------------- */
  function RNG(seed) {
    var s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* ---------------- enemies ---------------- */
  /* Each type threatens a different thing:
     crawler  = numbers, straight line
     spitter  = ranged pressure, keeps its distance
     leaper   = one big telegraphed jump
     brute    = a wall that splits into crawlers
     diver    = circles you, then dives                                     */
  var ENEMY = {
    crawler: { key: "crawler", name: "زاحف", hp: 20, speed: 56, r: 19, dmg: 7, pts: 10, color: "#FF4D6D" },
    spitter: { key: "spitter", name: "رامي", hp: 26, speed: 38, r: 21, dmg: 6, pts: 18, color: "#FFC24B" },
    leaper:  { key: "leaper",  name: "نطّاط", hp: 30, speed: 45, r: 20, dmg: 13, pts: 22, color: "#FF8A3D" },
    brute:   { key: "brute",   name: "حجري", hp: 150, speed: 70, r: 34, dmg: 17, pts: 45, color: "#8492B4" },
    diver:   { key: "diver",   name: "خطّاف", hp: 34, speed: 102, r: 19, dmg: 11, pts: 26, color: "#B36BFF" },
    king:    { key: "king",    name: "الزعيم", hp: 1450, speed: 31, r: 56, dmg: 24, pts: 600, color: "#FF2D55" }
  };

  /* ---------------- weapons ---------------- */
  /* Four that feel different in the hand:
     bolt  = a fast aimed stream (you point it by standing)
     pulse = a ring around you (you decide when to be close)
     orbs  = two blades on an orbit (you steer the blades by walking)
     beam  = a line that cuts everything behind the first target                */
  var WEAPON = {
    bolt:  { key: "bolt",  name: "نبلة",  role: "رشاش مصوّب", color: "#35E0B0" },
    pulse: { key: "pulse", name: "نبضة",  role: "دايرة حواليّا", color: "#C8FF4D" },
    orbs:  { key: "orbs",  name: "أقمار", role: "حديد بيلف", color: "#7FD8FF" },
    beam:  { key: "beam",  name: "شعاع",  role: "خط بيشق", color: "#FFE066" }
  };

  var BOLT = { rate: 0.30, dmg: 11, speed: 600, life: 0.9, r: 6, range: 385 };
  var PULSE = { rate: 1.85, dmg: 16, radius: 104, wide: 150, windup: 0.12 };
  var ORBS = { count: 2, radius: 58, spin: 2.5, dmg: 10, hitCd: 0.42 };
  var BEAM = { dmg: 30, width: 15, range: 340, tick: 0.1 };

  /* ---------------- upgrades ---------------- */
  /* Every card changes what you do, not a percentage. Weapons first, then rules. */
  var UPGRADES = [
    { id: "w_pulse", kind: "weapon", w: "pulse", name: "النبضة", tag: "سلاح جديد",
      text: "دايرة بتطلع منك كل ثانيتين وبتضرب كل اللي حواليك. هجومك بقى قريب المدى." },
    { id: "w_orbs", kind: "weapon", w: "orbs", name: "الأقمار", tag: "سلاح جديد",
      text: "كورتين بيلفّوا حواليك وبيقطعوا أي حد بيلمسهم. لازم تروح انت ليهم." },
    { id: "w_beam", kind: "weapon", w: "beam", name: "الشعاع", tag: "سلاح جديد",
      text: "شعاع ثابت على أقرب عدو، وبيقطع كل اللي وراه في نفس الخط. اقف صح." },
    /* مستويات الأسلحة: نفس السلاح بس أقوى. المستوى 1 هو الكارت اللي فوق. */
    { id: "w_bolt_2", kind: "level", w: "bolt", lvl: 2, name: "النبلة · 2", tag: "ترقية سلاح",
      text: "النبلة بقت بتضرب أقوى. نفس الطلقة، ضرر أكبر." },
    { id: "w_bolt_3", kind: "level", w: "bolt", lvl: 3, name: "النبلة · 3", tag: "ترقية سلاح",
      text: "النبلة في أقصى قوتها. أقوى طلقة في اللعبة." },
    { id: "w_pulse_2", kind: "level", w: "pulse", lvl: 2, name: "النبضة · 2", tag: "ترقية سلاح",
      text: "النبضة بقت بتضرب أقوى في نفس الدايرة." },
    { id: "w_pulse_3", kind: "level", w: "pulse", lvl: 3, name: "النبضة · 3", tag: "ترقية سلاح",
      text: "النبضة في أقصى قوتها." },
    { id: "w_orbs_2", kind: "level", w: "orbs", lvl: 2, name: "الأقمار · 2", tag: "ترقية سلاح",
      text: "الكور بتقطع أقوى لما تلمسها." },
    { id: "w_orbs_3", kind: "level", w: "orbs", lvl: 3, name: "الأقمار · 3", tag: "ترقية سلاح",
      text: "الأقمار في أقصى قوتها." },
    { id: "w_beam_2", kind: "level", w: "beam", lvl: 2, name: "الشعاع · 2", tag: "ترقية سلاح",
      text: "الشعاع بيقطع أقوى في نفس الخط." },
    { id: "w_beam_3", kind: "level", w: "beam", lvl: 3, name: "الشعاع · 3", tag: "ترقية سلاح",
      text: "الشعاع في أقصى قوته." },
    { id: "dash_bomb", kind: "mod", name: "دش ناري", tag: "حركة",
      text: "الدش بينفجر في مكانه ويولّع اللي حواليه. الدش بقى سلاح مش هروب بس." },
    { id: "gravity", kind: "mod", name: "جاذبية", tag: "تحكّم",
      text: "أي عدو داخل دايرة حواليك بيبطّأ. تقدر تخلّي الزحمة تلزق فيك." },
    { id: "leech", kind: "mod", name: "امتصاص", tag: "بقاء",
      text: "كل عدو بتموّته بيرجّعلك صحة. تقدر تعوّض بدل ما تجري." },
    { id: "chain", kind: "mod", name: "سلسلة", tag: "انفجار",
      text: "العدو اللي بيموت بينفجر ويضرب اللي جنبه. الزحمة بقت سلاح ليك." },
    { id: "shield", kind: "mod", name: "درع متجدد", tag: "دفاع",
      text: "درع بيمتص ضربة واحدة ويرجع لوحده كل ٧ ثواني. تدخل بيه على الخطر." },
    { id: "pulse_wide", kind: "mod", name: "موجة عريضة", tag: "نبضة",
      text: "النبضة بقت أوسع وبطّأت كل اللي ضربته. مساحة أمان حواليك." },
    { id: "orbs_more", kind: "mod", name: "قمر زيادة", tag: "أقمار",
      text: "كرة تالتة بتلف أسرع. الحديدة بقت أطول." },
    { id: "beam_burn", kind: "mod", name: "شعاع بيحرق", tag: "شعاع",
      text: "الشعاع بيسيب حرق بيضرب بعد ما تبعد. تقدر تحرّك وانت بتضرب." },
    { id: "bolt_chain", kind: "mod", name: "نبلة بترتد", tag: "نبلة",
      text: "النبلة بعد ما تضرب بترتد على عدو تاني قريب. المدى بقى أوسع." },
    /* repeatable: a run that outlives the twelve cards still gets a choice */
    { id: "hp_up", kind: "stat", repeat: true, name: "صحة زايدة", tag: "بقاء",
      text: "أقصى صحة +٣٠، وترجعلك على طول." },
    { id: "speed_up", kind: "stat", repeat: true, name: "خفة", tag: "حركة",
      text: "سرعة حركتك +٧٪. تعرف تلف حواليهم أسرع." }
  ];

  /* ---------------- stages ---------------- */
  /* Seven stages, three waves each. Every stage adds one rule and keeps it;
     the heart in stage five is the one rule that stays behind. */
  var STAGE_WAVES = 5;
  var STAGES = [
    { id: "field", name: "الميدان", rule: "الأساس", spawn: "edges", walls: [], vision: 0, doors: false, core: false,
      waves: [
        { hp: 1.00, groups: [{ t: "crawler", n: 16, gap: 0.92 }] },
        { hp: 1.06, groups: [{ t: "crawler", n: 16, gap: 0.92 }, { t: "spitter", n: 2, gap: 3.20, at: 2.6 }] },
        { hp: 1.12, groups: [{ t: "crawler", n: 22, gap: 0.74 }, { t: "leaper", n: 4, gap: 2.80, at: 2.0 }] }
      ] },
    { id: "ring", name: "الطوق", rule: "دايرة حواليك", spawn: "ring", walls: [], vision: 0, doors: false, core: false,
      waves: [
        { hp: 1.18, groups: [{ t: "crawler", n: 20, gap: 0.78 }] },
        { hp: 1.24, groups: [{ t: "crawler", n: 22, gap: 0.70 }, { t: "spitter", n: 4, gap: 2.70, at: 2.0 }] },
        { hp: 1.30, groups: [{ t: "crawler", n: 24, gap: 0.66 }, { t: "brute", n: 1, gap: 6.0, at: 2.0 }] }
      ] },
    { id: "walls", name: "العوائق", rule: "أعمدة", spawn: "ring", vision: 0, doors: false, core: false,
      walls: [
        { x: 0.20, y: 0.22, w: 0.13, h: 0.11 },
        { x: 0.67, y: 0.22, w: 0.13, h: 0.11 },
        { x: 0.20, y: 0.67, w: 0.13, h: 0.11 },
        { x: 0.67, y: 0.67, w: 0.13, h: 0.11 }
      ],
      waves: [
        { hp: 1.36, groups: [{ t: "crawler", n: 20, gap: 0.74 }, { t: "brute", n: 1, gap: 6.0, at: 2.0 }] },
        { hp: 1.42, groups: [{ t: "spitter", n: 5, gap: 2.60 }, { t: "crawler", n: 22, gap: 0.70, at: 1.0 }] },
        { hp: 1.48, groups: [{ t: "brute", n: 2, gap: 5.4 }, { t: "leaper", n: 4, gap: 2.80, at: 1.6 }, { t: "crawler", n: 20, gap: 0.70, at: 3.0 }] }
      ] },
    { id: "night", name: "الليل", rule: "ضلمة", spawn: "ring", vision: 268, doors: false, core: false,
      walls: [
        { x: 0.20, y: 0.22, w: 0.13, h: 0.11 },
        { x: 0.67, y: 0.22, w: 0.13, h: 0.11 },
        { x: 0.20, y: 0.67, w: 0.13, h: 0.11 },
        { x: 0.67, y: 0.67, w: 0.13, h: 0.11 }
      ],
      waves: [
        { hp: 1.54, groups: [{ t: "leaper", n: 6, gap: 2.60 }, { t: "crawler", n: 20, gap: 0.72, at: 1.2 }] },
        { hp: 1.60, groups: [{ t: "spitter", n: 6, gap: 2.40 }, { t: "diver", n: 4, gap: 3.20, at: 2.0 }] },
        { hp: 1.66, groups: [{ t: "brute", n: 2, gap: 5.2 }, { t: "diver", n: 4, gap: 3.00, at: 1.6 }, { t: "crawler", n: 22, gap: 0.68, at: 3.0 }] }
      ] },
    { id: "heart", name: "القلب", rule: "حاجة لازم تحميها", spawn: "ring", vision: 268, doors: false, core: true,
      walls: [
        { x: 0.20, y: 0.24, w: 0.13, h: 0.12 },
        { x: 0.67, y: 0.64, w: 0.13, h: 0.12 }
      ],
      waves: [
        { hp: 1.72, groups: [{ t: "crawler", n: 22, gap: 0.70 }, { t: "brute", n: 1, gap: 6.0, at: 2.4 }] },
        { hp: 1.78, groups: [{ t: "diver", n: 4, gap: 3.20 }, { t: "spitter", n: 5, gap: 2.50, at: 1.0 }, { t: "crawler", n: 20, gap: 0.70, at: 2.6 }] },
        { hp: 1.84, groups: [{ t: "brute", n: 2, gap: 5.0 }, { t: "leaper", n: 5, gap: 2.60, at: 1.4 }, { t: "crawler", n: 24, gap: 0.66, at: 3.2 }] }
      ] },
    { id: "doors", name: "القفلة", rule: "أبواب", spawn: "doors", vision: 268, doors: true, core: false,
      walls: [
        { x: 0.20, y: 0.24, w: 0.13, h: 0.12 },
        { x: 0.67, y: 0.64, w: 0.13, h: 0.12 }
      ],
      waves: [
        { hp: 1.90, groups: [{ t: "crawler", n: 24, gap: 0.70 }, { t: "spitter", n: 5, gap: 2.50, at: 2.0 }] },
        { hp: 1.96, groups: [{ t: "brute", n: 2, gap: 5.0 }, { t: "diver", n: 5, gap: 3.00, at: 1.2 }, { t: "crawler", n: 20, gap: 0.70, at: 3.0 }] },
        { hp: 2.02, groups: [{ t: "leaper", n: 6, gap: 2.50 }, { t: "spitter", n: 6, gap: 2.30, at: 1.0 }, { t: "crawler", n: 24, gap: 0.64, at: 2.6 }] }
      ] },
    { id: "boss", name: "الزعيم", rule: "مرحلتين", spawn: "doors", vision: 268, doors: true, core: false, lair: true,
      /* his court, not the corridors: two long benches make a wide middle */
      walls: [
        { x: 0.13, y: 0.30, w: 0.11, h: 0.24 },
        { x: 0.76, y: 0.30, w: 0.11, h: 0.24 },
        { x: 0.13, y: 0.62, w: 0.11, h: 0.16 },
        { x: 0.76, y: 0.62, w: 0.11, h: 0.16 }
      ],
      waves: [
        { hp: 2.08, groups: [{ t: "crawler", n: 22, gap: 0.70 }, { t: "brute", n: 2, gap: 5.0, at: 2.0 }] },
        { hp: 2.14, groups: [{ t: "diver", n: 5, gap: 3.00 }, { t: "leaper", n: 5, gap: 2.50, at: 1.0 }, { t: "spitter", n: 5, gap: 2.40, at: 2.4 }, { t: "crawler", n: 20, gap: 0.70, at: 3.2 }] },
        { hp: 2.20, boss: true, groups: [{ t: "crawler", n: 18, gap: 0.70, at: 1.0 }, { t: "spitter", n: 4, gap: 2.40, at: 4.0 }] }
      ] }
  ];

  /* ---- Run B: five waves per stage instead of three (21 -> 35) ---- */
  (function () {
    var EXTRA = {"field":["{ hp: 1.15, groups: [{ t: \"crawler\", n: 24, gap: 0.66 }, { t: \"leaper\", n: 3, gap: 2.90, at: 2.0 }] }","{ hp: 1.18, groups: [{ t: \"crawler\", n: 26, gap: 0.60 }, { t: \"diver\", n: 3, gap: 3.40, at: 3.0 }] }"],"ring":["{ hp: 1.34, groups: [{ t: \"crawler\", n: 26, gap: 0.62 }, { t: \"diver\", n: 4, gap: 3.10, at: 2.0 }] }","{ hp: 1.38, groups: [{ t: \"spitter\", n: 6, gap: 2.40 }, { t: \"crawler\", n: 24, gap: 0.64, at: 1.0 }] }"],"walls":["{ hp: 1.52, groups: [{ t: \"leaper\", n: 8, gap: 2.20 }, { t: \"crawler\", n: 26, gap: 0.62, at: 1.4 }] }","{ hp: 1.56, groups: [{ t: \"brute\", n: 1, gap: 5.0 }, { t: \"diver\", n: 6, gap: 2.80, at: 2.0 }] }"],"night":["{ hp: 1.70, groups: [{ t: \"diver\", n: 6, gap: 2.80 }, { t: \"leaper\", n: 7, gap: 2.30, at: 1.6 }] }","{ hp: 1.74, groups: [{ t: \"crawler\", n: 30, gap: 0.55 }, { t: \"spitter\", n: 6, gap: 2.30, at: 1.0 }] }"],"heart":["{ hp: 2.00, groups: [{ t: \"brute\", n: 2, gap: 4.4 }, { t: \"leaper\", n: 10, gap: 2.00, at: 2.0 }] }","{ hp: 2.10, groups: [{ t: \"diver\", n: 10, gap: 2.20 }, { t: \"crawler\", n: 32, gap: 0.52, at: 1.2 }] }"],"doors":["{ hp: 2.20, groups: [{ t: \"brute\", n: 3, gap: 4.0 }, { t: \"spitter\", n: 9, gap: 2.00, at: 1.5 }] }","{ hp: 2.30, groups: [{ t: \"leaper\", n: 12, gap: 1.80 }, { t: \"diver\", n: 10, gap: 2.20, at: 2.0 }] }"],"boss":["{ hp: 2.50, groups: [{ t: \"brute\", n: 3, gap: 4.0 }, { t: \"diver\", n: 8, gap: 2.40, at: 1.4 }, { t: \"crawler\", n: 28, gap: 0.58, at: 3.0 }] }","{ hp: 2.70, groups: [{ t: \"leaper\", n: 12, gap: 1.80 }, { t: \"spitter\", n: 10, gap: 2.00, at: 1.2 }, { t: \"brute\", n: 2, gap: 4.6, at: 4.0 }] }"]};
    for (var i = 0; i < STAGES.length; i++) {
      var st = STAGES[i], add = [];
      var raw = EXTRA[st.id] || [];
      for (var r = 0; r < raw.length; r++) add.push(new Function("return (" + raw[r] + ");")());
      if (!add.length) continue;
      var bossAt = -1;
      for (var j = 0; j < st.waves.length; j++) if (st.waves[j].boss) bossAt = j;
      if (bossAt >= 0) st.waves.splice.apply(st.waves, [bossAt, 0].concat(add));
      else st.waves = st.waves.concat(add);
    }
  })();

  var WAVES = [];
  for (var _s = 0; _s < STAGES.length; _s++) {
    STAGES[_s].idx = _s;
    for (var _w = 0; _w < STAGES[_s].waves.length; _w++) WAVES.push(STAGES[_s].waves[_w]);
  }
  MAX_WAVE = WAVES.length;

  function stageIndexFor(waveIndex) {
    var i = Math.floor(waveIndex / STAGE_WAVES);
    return Math.max(0, Math.min(STAGES.length - 1, i));
  }
  function stageFor(waveIndex) { return STAGES[stageIndexFor(waveIndex)]; }

  /* walls live as fractions of the arena, so the same stage fits any screen */
  function wallPx(st) {
    if (st._px) return st._px;
    var out = [];
    for (var i = 0; i < st.walls.length; i++) {
      var wl = st.walls[i];
      out.push({ x: wl.x * W, y: wl.y * H, w: wl.w * W, h: wl.h * H });
    }
    st._px = out;
    return out;
  }
  function wallAt(st, x, y, r) {
    if (!st || !st.walls.length) return null;
    var ws = wallPx(st);
    for (var i = 0; i < ws.length; i++) {
      var wl = ws[i];
      if (x + r > wl.x && x - r < wl.x + wl.w && y + r > wl.y && y - r < wl.y + wl.h) return wl;
    }
    return null;
  }

  /* four gates, one per side, each open for part of a shared cycle */
  var DOORS = [
    { x: W / 2, y: 10, dx: 0, dy: 1, side: "top" },
    { x: W - 10, y: H / 2, dx: -1, dy: 0, side: "right" },
    { x: W / 2, y: H - 10, dx: 0, dy: -1, side: "bottom" },
    { x: 10, y: H / 2, dx: 1, dy: 0, side: "left" }
  ];
  var DOOR_CYCLE = 5.0, DOOR_OPEN = 2.6;
  function doorOpen(world, i) {
    var ph = (world.t + i * (DOOR_CYCLE / 4)) % DOOR_CYCLE;
    return ph < DOOR_OPEN;
  }

  function setSize(w, h) {
    if (!w || !h || (w === W && h === H)) return false;
    W = w; H = h;
    for (var i = 0; i < STAGES.length; i++) STAGES[i]._px = null;
    DOORS[0].x = W / 2; DOORS[1].x = W - 10; DOORS[2].x = W / 2; DOORS[3].x = 10;
    DOORS[1].y = H / 2; DOORS[2].y = H - 10; DOORS[3].y = H / 2;
    return true;
  }

  function setStage(world, waveIndex) {
    world.stage = stageIndexFor(waveIndex);
    world.arena = stageFor(waveIndex);
    if (world.arena.core) {
      if (!world.core) {
        world.core = { x: W / 2, y: H / 2, r: 34, hp: 320, maxHp: 320, hurt: 0 };
        /* you stand beside the heart, not on it */
        world.player.x = W / 2;
        world.player.y = H / 2 + 104;
      }
    } else {
      world.core = null;
    }
    return world.arena;
  }

  /* ---------------- world ---------------- */
  function makeWorld(seed) {
    var w = {
      seed: seed || (Date.now() % 1000000) + 1,
      t: 0,
      phase: "ready",          /* ready | fight | upgrade | over | won */
      wave: 0,                 /* index of the wave on the road */
      waveClock: 0,
      spawnQ: [],
      enemies: [], bolts: [], ebolts: [], fx: [],
      player: {
        x: W / 2, y: H / 2, vx: 0, vy: 0, r: 22, hp: 120, maxHp: 120,
        speed: 188, dashT: 0, dashCd: 0, inv: 0, faceX: 0, faceY: -1,
        shield: 0, shieldCd: 0, hurt: 0
      },
      weapons: { bolt: { on: true, cd: 0 }, pulse: { on: false, cd: 0 }, orbs: { on: false, cd: 0 }, beam: { on: false, cd: 0 } },
      wl: { bolt: 1, pulse: 1, orbs: 1, beam: 1 },   /* مستوى كل سلاح: 1..3 */
      mods: {},
      orbAng: 0,
      beam: null,
      score: 0, kills: 0, taken: 0,
      combo: 0, comboT: 0, bestCombo: 0,
      boss: null, surged: false, waveLen: 0,
      stage: 0, arena: null, core: null, loseReason: null,
      nextId: 1,
      upgradeChoices: [],
      upgradeTaken: [],
      hitStop: 0
    };
    w.rnd = RNG(w.seed);
    setStage(w, 0);
    return w;
  }

  function enemyDef(type) { return ENEMY[type]; }

  /* ---------------- waves ---------------- */
  function queueFor(waveIndex) {
    var wv = WAVES[waveIndex];
    if (!wv) return [];
    /* the first two waves used to spend 40 seconds teaching nothing: pull them in */
    var pace = waveIndex === 0 ? 0.72 : waveIndex === 1 ? 0.84 : 1;
    var out = [];
    for (var g = 0; g < wv.groups.length; g++) {
      var grp = wv.groups[g], at = grp.at || 0;
      /* crawlers arrive in clumps: a wave should look like a swarm, not a queue */
      var clump = grp.clump || (grp.t === "crawler" ? 3 : grp.t === "diver" ? 2 : 1);
      var n = Math.max(1, Math.round(grp.n * (W * H) / BASE_AREA));
      for (var i = 0; i < n; i++) {
        out.push({ at: (at + Math.floor(i / clump) * grp.gap * clump) * pace, type: grp.t, hp: wv.hp });
      }
    }
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }

  function waveCounts(i) {
    var wv = WAVES[i];
    if (!wv) return {};
    var c = {};
    for (var g = 0; g < wv.groups.length; g++) c[wv.groups[g].t] = (c[wv.groups[g].t] || 0) + wv.groups[g].n;
    return c;
  }

  function startWave(world) {
    if (world.phase !== "ready" && world.phase !== "upgrade") return false;
    if (world.wave >= WAVES.length) return false;
    setStage(world, world.wave);
    world.spawnQ = queueFor(world.wave);
    world.healedWave = 0;
    world.waveLen = world.spawnQ.length;
    world.surged = false;
    world.waveClock = 0;
    world.phase = "fight";
    world.beam = null;
    var wv = WAVES[world.wave];
    if (wv && wv.boss) {
      var bs = spawnEnemy(world, "king", 1, { x: W / 2, y: 150 });
      bs.state = "walk"; bs.st = 5.0; bs.spawnCd = 7.0;
      world.boss = bs;
      world.fx.push({ k: "ring", x: bs.x, y: bs.y, r: 120, color: "#FF2D55", life: 0.7, max: 0.7 });
    }
    return true;
  }

  function spawnPoint(world) {
    var p = world.player, arena = world.arena, tries = 0, x, y;
    /* stage 6-7: they only come through a gate that is open right now */
    if (arena && arena.doors) {
      var open = [];
      for (var gi = 0; gi < DOORS.length; gi++) if (doorOpen(world, gi)) open.push(gi);
      if (open.length) {
        var dd = DOORS[open[Math.floor(world.rnd() * open.length)]];
        return { x: dd.x + dd.dx * 30, y: dd.y + dd.dy * 30 };
      }
    }
    /* stage 2 on: a ring around you, so backing into one corner stops working */
    if (arena && arena.spawn === "ring") {
      for (var k = 0; k < 16; k++) {
        var a = world.rnd() * 6.2832, rad = 218 + world.rnd() * 96;
        x = p.x + Math.cos(a) * rad; y = p.y + Math.sin(a) * rad;
        if (x < 36 || x > W - 36 || y < 36 || y > H - 36) continue;
        if (wallAt(arena, x, y, 22)) continue;
        return { x: x, y: y };
      }
    }
    do {
      var side = Math.floor(world.rnd() * 4);
      if (side === 0) { x = 40 + world.rnd() * (W - 80); y = 40; }
      else if (side === 1) { x = 40 + world.rnd() * (W - 80); y = H - 40; }
      else if (side === 2) { x = 40; y = 40 + world.rnd() * (H - 80); }
      else { x = W - 40; y = 40 + world.rnd() * (H - 80); }
      tries++;
    } while (tries < 12 && Math.hypot(x - p.x, y - p.y) < 215);
    return { x: x, y: y };
  }

  function spawnEnemy(world, type, hpMul, at) {
    var d = ENEMY[type];
    /* صحة العدو بتطلع هندسياً مع الموجة: ترقيات اللاعب بتضرب في بعضها
       (4 أسلحة + mods) فخط 5% لكل موجة مش بيلحقها، والعدو بيموت قبل ما يوصل. */
    var waveMul = Math.min(6, Math.pow(1.10, Math.max(0, world.wave - 2)));
    var hp = Math.round(d.hp * hpMul * waveMul);
    var sp = at || spawnPoint(world);
    var e = {
      id: world.nextId++, type: type, x: sp.x, y: sp.y, r: d.r,
      hp: hp, maxHp: hp, speed: d.speed * (0.94 + world.rnd() * 0.12) * (1 + 0.06 * Math.max(0, world.wave - 2)),
      dmg: d.dmg, pts: d.pts, hurt: 0, hitCd: 0,
      state: "walk", st: 0, dirX: 0, dirY: 0, ang: 0, seed: world.rnd() * 6.28,
      slow: 0, burn: 0, born: 0
    };
    if (type === "spitter") e.shootCd = 1.2 + world.rnd() * 1.2;
    if (type === "leaper") e.st = 0.8 + world.rnd() * 0.8;
    if (type === "diver") { e.ang = Math.atan2(e.y - world.player.y, e.x - world.player.x); e.st = 2.2 + world.rnd() * 1.2; }
    world.enemies.push(e);
    return e;
  }

  /* ---------------- damage ---------------- */
  function hurtEnemy(world, e, dmg, kind, kx, ky) {
    if (e.dead) return;
    /* ضرر اللاعب بيطلع مع ترقيات الضرر اللي بياخدها، مش مع الموجة: لو طلع
       مع الموجة زي العدو، كل البيلدات بتبقى زي بعض والاختيار مبيبقاش بيفرق. */
    dmg = dmg * (1 + 0.18 * (world.dmgPicks || 0));
    e.hp -= dmg;
    e.hurt = 0.16;
    if (kx || ky) { e.kx = (e.kx || 0) + kx; e.ky = (e.ky || 0) + ky; }
    if (e.hp <= 0) killEnemy(world, e, kind);
  }

  function killEnemy(world, e, kind) {
    if (e.dead) return;
    e.dead = true;
    world.kills++;
    /* a kill inside the streak window keeps the streak alive and pays more */
    world.combo = world.comboT > 0 ? world.combo + 1 : 1;
    world.comboT = 2.4;
    if (world.combo > world.bestCombo) world.bestCombo = world.combo;
    world.score += Math.round(e.pts * comboMult(world.combo));
    if (e.type === "king") {
      world.boss = null;
      world.fx.push({ k: "burst", x: e.x, y: e.y, color: "#FF2D55", r: 90, big: true });
      world.fx.push({ k: "ring", x: e.x, y: e.y, r: 200, color: "#FF2D55", life: 0.8, max: 0.8 });
    }
    world.fx.push({ k: "burst", x: e.x, y: e.y, color: ENEMY[e.type].color, r: e.r, big: e.r > 26 });
    world.fx.push({ k: "bits", x: e.x, y: e.y, color: ENEMY[e.type].color, r: e.r, a0: world.rnd() * 6.283 });
    if (world.mods.leech) heal(world, 1);
    if (world.mods.chain) {
      world.fx.push({ k: "ring", x: e.x, y: e.y, r: 58, color: "#C8FF4D", life: 0.35, max: 0.35 });
      for (var i = 0; i < world.enemies.length; i++) {
        var o = world.enemies[i];
        if (o === e || o.dead) continue;
        if (Math.hypot(o.x - e.x, o.y - e.y) < 58) hurtEnemy(world, o, 9, "chain");
      }
    }
    if (e.type === "brute") {
      for (var j = 0; j < 2; j++) {
        var sp = { x: e.x + (j ? 26 : -26), y: e.y + (j ? 14 : -14) };
        var c = spawnEnemy(world, "crawler", 0.85, sp);
        c.born = 0;
      }
    }
  }

  function comboMult(c) {
    if (c < 2) return 1;
    return Math.min(3, 1 + 0.15 * (c - 1));
  }

  /* الشفاء الكلي في الموجة الواحدة مسقوف بـ40% من الصحة القصوى: من غير السقف
     ده hp_up + الامتصاص + شفاء نهاية الموجة بيرجّعوا الصحة كاملة كل موجة،
     فالمنحنى بيفضل مسطح مهما طلعت صعوبة الأعداء. */
  function heal(world, n) {
    var p = world.player;
    if (!(n > 0)) return;
    var cap = p.maxHp * 0.2;
    var left = cap - (world.healedWave || 0);
    if (left <= 0) return;
    if (n > left) n = left;
    world.healedWave = (world.healedWave || 0) + n;
    p.hp = Math.min(p.maxHp, p.hp + n);
  }

  function hurtPlayer(world, dmg) {
    var p = world.player;
    if (p.inv > 0 || world.phase !== "fight") return;
    /* الضرر بيطلع مع رقم الموجة: من غير كده كل ضربة بتفضل 7 من موجة 1
       لموجة 35، والصحة بترجع لـ120 فالمؤخرة بتبقى مسطحة. */
    dmg = Math.round(dmg * (1 + 0.12 * Math.max(0, world.wave - 2)));
    if (p.shield > 0) {
      p.shield = 0; p.shieldCd = 7;
      p.inv = 0.55;
      world.fx.push({ k: "shieldpop", x: p.x, y: p.y });
      return;
    }
    p.hp -= dmg;
    world.combo = 0;
    world.comboT = 0;
    p.inv = 0.75;
    p.hurt = 0.3;
    world.taken += dmg;
    if (p.hp <= 0) {
      p.hp = 0;
      world.phase = "over";
      world.fx.push({ k: "death", x: p.x, y: p.y });
    }
  }

  /* ---------------- upgrades ---------------- */
  /* الترقيات اللي بتزود قوة الضرب — كل واحدة +18% ضرر لكل الأسلحة. */
  var DAMAGE_IDS = ["w_pulse", "w_orbs", "w_beam", "bolt_chain", "orbs_more",
                    "pulse_wide", "beam_burn", "chain", "gravity"];

  function applyUpgrade(world, id) {
    var up = null;
    for (var i = 0; i < UPGRADES.length; i++) if (UPGRADES[i].id === id) up = UPGRADES[i];
    if (!up) return false;
    if (up.kind === "level") {
      world.wl[up.w] = up.lvl;
    } else if (up.kind === "weapon") {
      world.weapons[up.w].on = true;
      world.weapons[up.w].cd = 0.25;
    } else if (up.kind === "stat") {
      if (up.id === "hp_up") { world.player.maxHp += 30; heal(world, 15); }
      if (up.id === "speed_up") { world.player.speed *= 1.07; }
    } else {
      world.mods[up.id] = true;
      if (up.id === "shield") { world.player.shield = 1; world.player.shieldCd = 7; }
      if (up.id === "orbs_more" && world.weapons.orbs.on) world.weapons.orbs.cd = 0;
    }
    if (DAMAGE_IDS.indexOf(up.id) >= 0) world.dmgPicks = (world.dmgPicks || 0) + 1;
    world.upgradeTaken.push(id);
    return true;
  }

  function hasUpgrade(world, id) {
    if (world.upgradeTaken.indexOf(id) >= 0) return true;
    return false;
  }

  /* three cards: a weapon you do not own yet early, then a mix */
  function rollUpgrades(world) {
    var pool = [], repeats = [];
    for (var i = 0; i < UPGRADES.length; i++) {
      var u = UPGRADES[i];
      if (u.repeat) { repeats.push(u); continue; }
      if (hasUpgrade(world, u.id)) continue;
      if (u.kind === "level") {
        if (!world.weapons[u.w] || !world.weapons[u.w].on) continue;
        if ((world.wl[u.w] || 1) !== u.lvl - 1) continue;
      }
      if (u.kind === "mod") {
        var need = u.id === "pulse_wide" ? "pulse" : u.id === "orbs_more" ? "orbs" : u.id === "beam_burn" ? "beam" : u.id === "bolt_chain" ? "bolt" : null;
        if (need && !world.weapons[need].on) continue;
      }
      pool.push(u);
    }
    var picks = [];
    /* the next wave after the first always offers a weapon you do not have */
    var missing = [];
    for (var k in world.weapons) if (!world.weapons[k].on) missing.push(k);
    if (missing.length && world.wave <= 4) {
      var want = missing[0];
      for (var m = 0; m < pool.length; m++) if (pool[m].kind === "weapon" && pool[m].w === want) { picks.push(pool[m]); pool.splice(m, 1); break; }
    }
    while (picks.length < 3 && pool.length) {
      var idx = Math.floor(world.rnd() * pool.length);
      picks.push(pool[idx]);
      pool.splice(idx, 1);
    }
    /* when the unique cards run out the screen still offers something */
    while (picks.length < 3 && repeats.length) {
      picks.push(repeats[Math.floor(world.rnd() * repeats.length)]);
    }
    world.upgradeChoices = picks;
    return picks;
  }

  /* ---------------- step ---------------- */
  var STEP_BEAM_TICK = 0.1;

  function nearestEnemy(world, x, y, range, skip) {
    var best = null, bd = range * range;
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead || e === skip) continue;
      var dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function step(world, dt, inp) {
    if (world.phase === "over" || world.phase === "won") { stepFx(world, dt); return; }
    if (world.phase !== "fight") { stepFx(world, dt); return; }

    world.t += dt;
    var p = world.player;

    /* ---- player move ---- */
    var mx = (inp && inp.mx) || 0, my = (inp && inp.my) || 0;
    var ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; ml = 1; }
    if (ml > 0.08) { p.faceX = mx / ml; p.faceY = my / ml; }

    if (inp && inp.dash && p.dashCd <= 0 && p.dashT <= 0) {
      p.dashT = 0.18;
      p.dashCd = 1.45;
      p.inv = Math.max(p.inv, 0.22);
      world.fx.push({ k: "dash", x: p.x, y: p.y, ax: -p.faceX, ay: -p.faceY });
      if (world.mods.dash_bomb) {
        world.fx.push({ k: "boom", x: p.x, y: p.y, r: 108, life: 0.3, max: 0.3 });
        for (var b = 0; b < world.enemies.length; b++) {
          var be = world.enemies[b];
          if (!be.dead && Math.hypot(be.x - p.x, be.y - p.y) < 108) hurtEnemy(world, be, 34, "dash");
        }
      }
    }

    var spd = p.speed * (p.dashT > 0 ? 3.1 : 1);
    if (p.dashT > 0) { mx = p.faceX; my = p.faceY; ml = 1; }
    var prevX = p.x, prevY = p.y;
    p.x += mx * spd * dt;
    p.y += my * spd * dt;
    p.x = Math.max(p.r + 6, Math.min(W - p.r - 6, p.x));
    p.y = Math.max(p.r + 6, Math.min(H - p.r - 6, p.y));
    /* a pillar is solid: slide along it instead of stopping dead */
    if (wallAt(world.arena, p.x, p.y, p.r)) {
      if (!wallAt(world.arena, prevX, p.y, p.r)) p.x = prevX;
      else if (!wallAt(world.arena, p.x, prevY, p.r)) p.y = prevY;
      else { p.x = prevX; p.y = prevY; }
    }
    if (p.dashT > 0) p.dashT -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.inv > 0) p.inv -= dt;
    if (p.hurt > 0) p.hurt -= dt;
    if (world.mods.shield && p.shield === 0) {
      p.shieldCd -= dt;
      if (p.shieldCd <= 0) { p.shield = 1; world.fx.push({ k: "shieldup", x: p.x, y: p.y }); }
    }

    /* ---- streak clock ---- */
    if (world.comboT > 0) {
      world.comboT -= dt;
      if (world.comboT <= 0) world.combo = 0;
    }

    /* ---- spawns ---- */
    world.waveClock += dt;
    /* halfway through a wave, a ring closes in: the fight has a middle, not just an end */
    if (!world.surged && world.wave >= 1 && world.waveLen > 8 && world.spawnQ.length <= Math.ceil(world.waveLen * 0.4)) {
      world.surged = true;
      var sa = world.rnd() * 6.2832;
      for (var si = 0; si < 4; si++) {
        var aa = sa + si * 1.5708;
        var sxp = Math.max(30, Math.min(W - 30, p.x + Math.cos(aa) * 235));
        var syp = Math.max(30, Math.min(H - 30, p.y + Math.sin(aa) * 235));
        var se = spawnEnemy(world, "crawler", WAVES[world.wave].hp * 0.9, { x: sxp, y: syp });
        se.born = 0;
        world.fx.push({ k: "ring", x: sxp, y: syp, r: 44, color: "#FF4D6D", life: 0.4, max: 0.4 });
      }
    }
    while (world.spawnQ.length && world.spawnQ[0].at <= world.waveClock) {
      var item = world.spawnQ.shift();
      if (world.enemies.length < 110) spawnEnemy(world, item.type, item.hp);
    }

    /* nothing may stall a wave: if the fight goes quiet, they come for you */
    if (!world.spawnQ.length && world.enemies.length) {
      if (world.stallKills == null) world.stallKills = world.kills;
      if (world.kills === world.stallKills) {
        world.stallT = (world.stallT || 0) + dt;
        if (world.stallT > 10) world.enraged = true;
      } else {
        world.stallKills = world.kills; world.stallT = 0; world.enraged = false;
      }
    } else {
      world.stallT = 0; world.stallKills = null; world.enraged = false;
    }

    /* ---- weapons ---- */
    stepWeapons(world, dt);

    /* ---- enemies ---- */
    stepEnemies(world, dt);

    /* ---- bolts ---- */
    stepBolts(world, dt);

    /* ---- fx ---- */
    stepFx(world, dt);

    world.enemies = world.enemies.filter(function (e) { return !e.dead; });

    /* ---- wave clear ---- */
    if (!world.spawnQ.length && !world.enemies.length) {
      world.score += 100 + world.wave * 40;
      heal(world, world.wave < 5 ? 10 - world.wave : 0);
      if (world.wave >= WAVES.length - 1) {
        world.phase = "won";
      } else {
        world.wave++;
        world.phase = "upgrade";
        rollUpgrades(world);
      }
    }
  }

  /* مضاعف قوة السلاح حسب مستواه: 1 = 1.0، 2 = 2.25، 3 = 3.5 */
  function wlMul(world, w) { return 1 + 1.25 * ((world.wl[w] || 1) - 1); }

  function stepWeapons(world, dt) {
    var p = world.player, ws = world.weapons;

    if (ws.bolt.on) {
      ws.bolt.cd -= dt;
      if (ws.bolt.cd <= 0) {
        var tgt = nearestEnemy(world, p.x, p.y, BOLT.range);
        if (tgt) {
          var ang = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          world.bolts.push({ x: p.x + Math.cos(ang) * 18, y: p.y + Math.sin(ang) * 18, vx: Math.cos(ang) * BOLT.speed, vy: Math.sin(ang) * BOLT.speed, life: BOLT.life, dmg: BOLT.dmg * wlMul(world, "bolt"), r: BOLT.r, bounce: world.mods.bolt_chain ? 1 : 0, hit: null });
          ws.bolt.cd = BOLT.rate;
          world.fx.push({ k: "muzzle", x: p.x + Math.cos(ang) * 16, y: p.y + Math.sin(ang) * 16, ang: ang });
        } else ws.bolt.cd = 0;
      }
    }

    if (ws.pulse.on) {
      ws.pulse.cd -= dt;
      if (ws.pulse.cd <= 0) {
        var rad = world.mods.pulse_wide ? PULSE.wide : PULSE.radius;
        var any = nearestEnemy(world, p.x, p.y, rad + 20);
        if (any) {
          world.fx.push({ k: "ring", x: p.x, y: p.y, r: rad, color: WEAPON.pulse.color, life: 0.32, max: 0.32 });
          for (var i = 0; i < world.enemies.length; i++) {
            var e = world.enemies[i];
            if (e.dead) continue;
            var d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < rad + e.r) {
              hurtEnemy(world, e, PULSE.dmg * wlMul(world, "pulse"), "pulse", (e.x - p.x) * 2.4, (e.y - p.y) * 2.4);
              if (world.mods.pulse_wide) e.slow = Math.max(e.slow, 1.6);
            }
          }
          ws.pulse.cd = PULSE.rate;
        } else ws.pulse.cd = 0;
      }
    }

    if (ws.orbs.on) {
      var n = ORBS.count + (world.mods.orbs_more ? 1 : 0);
      var spin = ORBS.spin * (world.mods.orbs_more ? 1.35 : 1);
      world.orbAng += spin * dt;
      for (var k = 0; k < n; k++) {
        var a = world.orbAng + (Math.PI * 2 * k) / n;
        var ox = p.x + Math.cos(a) * ORBS.radius, oy = p.y + Math.sin(a) * ORBS.radius;
        for (var j = 0; j < world.enemies.length; j++) {
          var en = world.enemies[j];
          if (en.dead || en.hitCd > 0) continue;
          if (Math.hypot(en.x - ox, en.y - oy) < en.r + 11) {
            hurtEnemy(world, en, ORBS.dmg * wlMul(world, "orbs"), "orbs");
            en.hitCd = ORBS.hitCd;
            world.fx.push({ k: "spark", x: ox, y: oy, color: WEAPON.orbs.color });
          }
        }
      }
    }

    if (ws.beam.on) {
      var bt = nearestEnemy(world, p.x, p.y, BEAM.range);
      if (bt) {
        var ang2 = Math.atan2(bt.y - p.y, bt.x - p.x);
        world.beam = { x: p.x, y: p.y, ang: ang2, len: Math.hypot(bt.x - p.x, bt.y - p.y) + 40 };
        ws.beam.cd -= dt;
        if (ws.beam.cd <= 0) {
          ws.beam.cd = STEP_BEAM_TICK;
          var tickDmg = BEAM.dmg * STEP_BEAM_TICK * wlMul(world, "beam");
          for (var m = 0; m < world.enemies.length; m++) {
            var ee = world.enemies[m];
            if (ee.dead) continue;
            var dx = ee.x - p.x, dy = ee.y - p.y;
            var proj = dx * Math.cos(ang2) + dy * Math.sin(ang2);
            if (proj < 0 || proj > BEAM.range) continue;
            var perp = Math.abs(-dx * Math.sin(ang2) + dy * Math.cos(ang2));
            if (perp < BEAM.width / 2 + ee.r) {
              hurtEnemy(world, ee, tickDmg, "beam");
              if (world.mods.beam_burn) ee.burn = Math.max(ee.burn, 1.2);
            }
          }
        }
      } else { world.beam = null; ws.beam.cd = 0; }
    } else world.beam = null;
  }

  function stepEnemies(world, dt) {
    var p = world.player;
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead) continue;
      e.born += dt;
      if (e.hurt > 0) e.hurt -= dt;
      if (e.hitCd > 0) e.hitCd -= dt;
      if (e.slow > 0) e.slow -= dt;
      if (e.kx || e.ky) {
        e.x += e.kx * dt; e.y += e.ky * dt;
        var dmp = Math.min(1, 11 * dt);
        e.kx -= e.kx * dmp; e.ky -= e.ky * dmp;
        if (Math.abs(e.kx) < 2 && Math.abs(e.ky) < 2) { e.kx = 0; e.ky = 0; }
      }
      if (e.burn > 0) {
        e.burn -= dt;
        e.hp -= 7 * dt;
        if (e.hp <= 0) { killEnemy(world, e, "burn"); continue; }
      }

      var tx = p.x, ty = p.y;
      if (world.core && world.core.hp > 0) {
        var dCore = Math.hypot(world.core.x - e.x, world.core.y - e.y);
        if (dCore < Math.hypot(p.x - e.x, p.y - e.y) * 1.15) { tx = world.core.x; ty = world.core.y; }
      }
      var dx = tx - e.x, dy = ty - e.y;
      var dist = Math.hypot(dx, dy) || 1;
      var nx = dx / dist, ny = dy / dist;
      var ex0 = e.x, ey0 = e.y;
      var sp = e.speed * (e.slow > 0 ? 0.6 : 1) * (world.enraged ? 1.8 : 1);
      if (world.mods.gravity && dist < 150) sp *= 0.62;

      if (e.type === "crawler") {
        e.x += nx * sp * dt; e.y += ny * sp * dt;
        e.ang = Math.atan2(ny, nx);
      } else if (e.type === "brute") {
        e.x += nx * sp * dt; e.y += ny * sp * dt;
        e.ang = Math.atan2(ny, nx);
      } else if (e.type === "spitter") {
        /* keeps a ring between 190 and 300 units, shoots on a timer */
        var want = 235;
        var mv = dist > want + 55 ? 1 : dist < want - 55 ? -1 : 0;
        var strafe = Math.sin(world.t * 0.9 + e.seed) * 0.7;
        e.x += (nx * mv + -ny * strafe) * sp * dt;
        e.y += (ny * mv + nx * strafe) * sp * dt;
        e.ang = Math.atan2(ny, nx);
        e.shootCd -= dt;
        if (e.shootCd <= 0 && dist < 420) {
          e.shootCd = 2.3 + world.rnd() * 0.5;
          var sa = Math.atan2(dy, dx);
          world.ebolts.push({ x: e.x, y: e.y, vx: Math.cos(sa) * 235, vy: Math.sin(sa) * 235, life: 3.2, dmg: 9, r: 6 });
        }
      } else if (e.type === "leaper") {
        e.st -= dt;
        if (e.state === "walk") {
          e.x += nx * sp * dt; e.y += ny * sp * dt;
          e.ang = Math.atan2(ny, nx);
          if (e.st <= 0) { e.state = "wind"; e.st = 0.45; e.dirX = nx; e.dirY = ny; }
        } else if (e.state === "wind") {
          e.dirX = nx; e.dirY = ny;   /* tracks you while it crouches */
          e.ang = Math.atan2(e.dirY, e.dirX);
          if (e.st <= 0) { e.state = "leap"; e.st = 0.34; }
        } else if (e.state === "leap") {
          e.x += e.dirX * 430 * dt; e.y += e.dirY * 430 * dt;
          if (e.st <= 0) { e.state = "rest"; e.st = 0.5; }
        } else {
          if (e.st <= 0) { e.state = "walk"; e.st = 1.7 + world.rnd() * 0.8; }
        }
      } else if (e.type === "king") {
        if (!e.phase2 && e.hp < e.maxHp * 0.5) {
          e.phase2 = true;
          e.speed *= 1.12;
          world.fx.push({ k: "ring", x: e.x, y: e.y, r: 170, color: "#FF2D55", life: 0.8, max: 0.8 });
          for (var pk = 0; pk < 4; pk++) {
            var pa = world.rnd() * 6.2832;
            var pe = spawnEnemy(world, "diver", 1.05, { x: e.x + Math.cos(pa) * 84, y: e.y + Math.sin(pa) * 84 });
            pe.born = 0;
          }
        }
        var rage = e.hp < e.maxHp * 0.5 ? 1.3 : 1;
        e.st -= dt;
        if (e.state === "walk") {
          e.x += nx * sp * rage * dt; e.y += ny * sp * rage * dt;
          e.ang = Math.atan2(ny, nx);
          if (e.st <= 0) { e.state = "wind"; e.st = 0.6; e.dirX = nx; e.dirY = ny; }
        } else if (e.state === "wind") {
          e.dirX = nx; e.dirY = ny;
          e.ang = Math.atan2(e.dirY, e.dirX);
          if (e.st <= 0) { e.state = "charge"; e.st = 0.55; }
        } else {
          e.x += e.dirX * 360 * rage * dt; e.y += e.dirY * 360 * rage * dt;
          if (e.st <= 0) { e.state = "walk"; e.st = 2.4; }
        }
        e.spawnCd -= dt;
        if (e.spawnCd <= 0) {
          e.spawnCd = rage > 1 ? 4.4 : 6.6;
          for (var bq = 0; bq < 3; bq++) {
            var aq = world.rnd() * 6.2832;
            var ce = spawnEnemy(world, "crawler", 0.95, { x: e.x + Math.cos(aq) * 64, y: e.y + Math.sin(aq) * 64 });
            ce.born = 0;
          }
          world.fx.push({ k: "ring", x: e.x, y: e.y, r: 76, color: "#FF2D55", life: 0.4, max: 0.4 });
        }
      } else if (e.type === "diver") {
        e.st -= dt;
        if (e.state === "orbit") {
          e.ang += 1.5 * dt;
          var want2 = 250;
          var tx = p.x + Math.cos(e.ang) * want2, ty = p.y + Math.sin(e.ang) * want2;
          e.x += (tx - e.x) * Math.min(1, 3.2 * dt);
          e.y += (ty - e.y) * Math.min(1, 3.2 * dt);
          if (e.st <= 0) { e.state = "dive"; e.st = 0.75; e.dirX = nx; e.dirY = ny; }
        } else {
          e.x += e.dirX * 400 * dt; e.y += e.dirY * 400 * dt;
          if (e.st <= 0) { e.state = "orbit"; e.st = 2.4 + world.rnd() * 1.4; e.ang = Math.atan2(e.y - p.y, e.x - p.x); }
        }
      }

      /* separation so they do not stack into one blob */
      for (var j = i + 1; j < world.enemies.length; j++) {
        var o = world.enemies[j];
        if (o.dead) continue;
        var ddx = o.x - e.x, ddy = o.y - e.y;
        var dd = ddx * ddx + ddy * ddy;
        var min = (e.r + o.r) * 0.92;
        if (dd > 0.01 && dd < min * min) {
          var dl = Math.sqrt(dd), push = (min - dl) * 0.5;
          var ux = ddx / dl, uy = ddy / dl;
          e.x -= ux * push; e.y -= uy * push;
          o.x += ux * push; o.y += uy * push;
        }
      }

      if (!world.enraged && world.arena && world.arena.walls.length && wallAt(world.arena, e.x, e.y, e.r)) {
        if (!wallAt(world.arena, ex0, e.y, e.r)) e.x = ex0;
        else if (!wallAt(world.arena, e.x, ey0, e.r)) e.y = ey0;
        else { e.x = ex0; e.y = ey0; }
      }

      e.x = Math.max(e.r, Math.min(W - e.r, e.x));
      e.y = Math.max(e.r, Math.min(H - e.r, e.y));

      /* separation can shove one inside a pillar: push it back out, or the wave never clears */
      if (world.arena && world.arena.walls.length) {
        var hit = wallAt(world.arena, e.x, e.y, e.r);
        if (hit) {
          var qx = Math.min(Math.max(e.x, hit.x), hit.x + hit.w);
          var qy = Math.min(Math.max(e.y, hit.y), hit.y + hit.h);
          var qdx = e.x - qx, qdy = e.y - qy, qd = Math.hypot(qdx, qdy);
          if (qd < 0.001) {
            var dl = e.x - hit.x, dr = hit.x + hit.w - e.x, dt2 = e.y - hit.y, db = hit.y + hit.h - e.y;
            var mn = Math.min(dl, dr, dt2, db);
            if (mn === dl) e.x = hit.x - e.r - 1;
            else if (mn === dr) e.x = hit.x + hit.w + e.r + 1;
            else if (mn === dt2) e.y = hit.y - e.r - 1;
            else e.y = hit.y + hit.h + e.r + 1;
          } else {
            e.x = qx + qdx / qd * (e.r + 1);
            e.y = qy + qdy / qd * (e.r + 1);
          }
        }
      }

      /* the heart bleeds while something is standing on it */
      if (world.core && world.core.hp > 0) {
        if (Math.hypot(e.x - world.core.x, e.y - world.core.y) < e.r + world.core.r) {
          world.core.hp -= e.dmg * dt * 0.8;
          world.core.hurt = 0.12;
          if (world.core.hp <= 0) {
            world.core.hp = 0;
            world.phase = "over";
            world.loseReason = "core";
            world.fx.push({ k: "ring", x: world.core.x, y: world.core.y, r: 220, color: "#35E0B0", life: 0.9, max: 0.9 });
          }
        }
      }

      /* contact damage */
      if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r - 2) hurtPlayer(world, e.dmg);
    }
  }

  function stepBolts(world, dt) {
    var p = world.player;
    for (var i = 0; i < world.bolts.length; i++) {
      var b = world.bolts[i];
      b.life -= dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { b.dead = true; continue; }
      if (world.arena && world.arena.walls.length && wallAt(world.arena, b.x, b.y, b.r)) {
        world.fx.push({ k: "spark", x: b.x, y: b.y, color: WEAPON.bolt.color });
        b.dead = true; continue;
      }
      for (var j = 0; j < world.enemies.length; j++) {
        var e = world.enemies[j];
        if (e.dead || e === b.hit) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
          hurtEnemy(world, e, b.dmg, "bolt", b.vx * 0.045, b.vy * 0.045);
          world.fx.push({ k: "spark", x: b.x, y: b.y, color: WEAPON.bolt.color });
          if (b.bounce > 0) {
            var nxt = nearestEnemy(world, b.x, b.y, 220, e);
            if (nxt) {
              b.bounce--;
              b.hit = e;
              var ang = Math.atan2(nxt.y - b.y, nxt.x - b.x);
              b.vx = Math.cos(ang) * BOLT.speed; b.vy = Math.sin(ang) * BOLT.speed;
              b.life = Math.max(b.life, 0.4);
              continue;
            }
          }
          b.dead = true;
          break;
        }
      }
    }
    world.bolts = world.bolts.filter(function (b) { return !b.dead; });

    for (var k = 0; k < world.ebolts.length; k++) {
      var eb = world.ebolts[k];
      eb.life -= dt;
      eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (eb.life <= 0 || eb.x < -20 || eb.x > W + 20 || eb.y < -20 || eb.y > H + 20) { eb.dead = true; continue; }
      if (Math.hypot(p.x - eb.x, p.y - eb.y) < p.r + eb.r) {
        hurtPlayer(world, eb.dmg);
        world.fx.push({ k: "spark", x: eb.x, y: eb.y, color: ENEMY.spitter.color });
        eb.dead = true;
      }
    }
    world.ebolts = world.ebolts.filter(function (b) { return !b.dead; });
  }

  function stepFx(world, dt) {
    for (var i = 0; i < world.fx.length; i++) {
      var f = world.fx[i];
      if (f.life != null) { f.life -= dt; if (f.life <= 0) f.dead = true; }
      else { f.age = (f.age || 0) + dt; if (f.age > 0.5) f.dead = true; }
    }
    if (world.fx.length > 60) world.fx = world.fx.filter(function (f) { return !f.dead; });
    else world.fx = world.fx.filter(function (f) { return !f.dead; });
  }

  /* ---------------- score ---------------- */
  function finalScore(world) {
    return world.score;
  }

  return {
    get W() { return W; }, get H() { return H; }, MAX_WAVE: MAX_WAVE,
    ENEMY: ENEMY, WEAPON: WEAPON, UPGRADES: UPGRADES, WAVES: WAVES,
    STAGES: STAGES, STAGE_WAVES: STAGE_WAVES, stageFor: stageFor, stageIndexFor: stageIndexFor,
    DOORS: DOORS, doorOpen: doorOpen, wallPx: wallPx, wallAt: wallAt, setStage: setStage, setSize: setSize,
    BOLT: BOLT, PULSE: PULSE, ORBS: ORBS, BEAM: BEAM,
    makeWorld: makeWorld, startWave: startWave, step: step,
    queueFor: queueFor, waveCounts: waveCounts, rollUpgrades: rollUpgrades,
    applyUpgrade: applyUpgrade, hasUpgrade: hasUpgrade,
    spawnEnemy: spawnEnemy, finalScore: finalScore, RNG: RNG, comboMult: comboMult
  };
})();
