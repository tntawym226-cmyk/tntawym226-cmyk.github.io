/* TANTAWE · برج الدفاع — core: the one simulation the game and the balance tests share.
   No DOM, no dependencies. Everything that decides the outcome of a wave lives here. */
window.DEF = (function () {
  "use strict";

  var COLS = 8, ROWS = 11;

  /* ---------------- the roads: one per map ---------------- */
  /* كل خريطة ليها طريقها واقتصادها وبرجها الجديد. الموجات محفوظة حسب الخريطة، وإجماليها بيتحسب من البيانات. */
  var MAPS = [
    {
      key: "nile", name: "حصن النيل", nameEn: "Nile fort", sub: "الطريق الأول", subEn: "The first road",
      gold: 210, lives: 20, tower: "nile", tint: "#2E6E8E",
      way: [
        { x: -1.1, y: 1.5 }, { x: 6.5, y: 1.5 }, { x: 6.5, y: 3.5 }, { x: 1.5, y: 3.5 },
        { x: 1.5, y: 5.5 }, { x: 6.5, y: 5.5 }, { x: 6.5, y: 7.5 }, { x: 1.5, y: 7.5 },
        { x: 1.5, y: 9.5 }, { x: 8.6, y: 9.5 }
      ]
    },
    {
      key: "desert", name: "طريق الصحرا", nameEn: "Desert road", sub: "الرمال بتقصّر الطريق", subEn: "The sand cuts the road short",
      gold: 330, lives: 20, tower: "storm", tint: "#8A6A2F",
      way: [
        { x: -1.1, y: 1.5 }, { x: 6.5, y: 1.5 }, { x: 6.5, y: 4.5 }, { x: 1.5, y: 4.5 },
        { x: 1.5, y: 7.5 }, { x: 6.5, y: 7.5 }, { x: 6.5, y: 10.2 }
      ]
    },
    {
      key: "temple", name: "المعبد الأخير", nameEn: "The last temple", sub: "أطول طريق وأصعب بوس", subEn: "Longest road, hardest boss",
      gold: 750, lives: 18, tower: "sun", tint: "#7A5AA8",
      way: [
        { x: -1.1, y: 9.5 }, { x: 2.5, y: 9.5 }, { x: 2.5, y: 6.5 }, { x: 5.5, y: 6.5 },
        { x: 5.5, y: 3.5 }, { x: 2.5, y: 3.5 }, { x: 2.5, y: 1.5 }, { x: 8.6, y: 1.5 }
      ]
    }
  ];
  var CUR_MAP = 0;

  var WAY = MAPS[0].way, SEG = [], TOTAL = 0;

  function buildPath(way) {
    SEG = [];
    TOTAL = 0;
    for (var i = 0; i < way.length - 1; i++) {
      var a = way[i], b = way[i + 1];
      var dx = b.x - a.x, dy = b.y - a.y;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (!len) continue;
      SEG.push({ x0: a.x, y0: a.y, dx: dx / len, dy: dy / len, len: len, s0: TOTAL });
      TOTAL += len;
    }
    PATH_CELL = {};
    for (var d = 0; d <= TOTAL; d += 0.03) {
      var p = posAt(d);
      var c = Math.floor(p.x), r = Math.floor(p.y);
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) PATH_CELL[r * COLS + c] = 1;
    }
  }

  function setMap(i) {
    CUR_MAP = Math.max(0, Math.min(MAPS.length - 1, i | 0));
    WAY = MAPS[CUR_MAP].way;
    buildPath(WAY);
    return CUR_MAP;
  }
  function mapIndex() { return CUR_MAP; }
  function mapDef(i) { return MAPS[Math.max(0, Math.min(MAPS.length - 1, i == null ? CUR_MAP : i))]; }
  function mapCount() { return MAPS.length; }

  function posAt(d) {
    if (!SEG.length) return { x: 0, y: 0, a: { dx: 1, dy: 0 } };
    if (d <= 0) return { x: SEG[0].x0 + SEG[0].dx * d, y: SEG[0].y0 + SEG[0].dy * d, a: SEG[0] };
    for (var i = 0; i < SEG.length; i++) {
      var s = SEG[i];
      if (d <= s.s0 + s.len) {
        var t = d - s.s0;
        return { x: s.x0 + s.dx * t, y: s.y0 + s.dy * t, a: s };
      }
    }
    var l = SEG[SEG.length - 1];
    return { x: l.x0 + l.dx * l.len, y: l.y0 + l.dy * l.len, a: l };
  }

  /* cells the road crosses: never buildable */
  var PATH_CELL = {};
  buildPath(WAY);

  function isPathCell(c, r) { return !!PATH_CELL[r * COLS + c]; }
  function inGrid(c, r) { return c >= 0 && c < COLS && r >= 0 && r < ROWS; }
  function cellKey(c, r) { return r * COLS + c; }

  /* ---------------- enemies ---------------- */
  /* armor is flat: a hit does max(dmg * .15, dmg - armor), so a fast cheap tower
     nearly stops against a heavy one and a heavy shot barely notices. */
  var ENEMY = {
    scorpion: { hp: 34, speed: 1.95, armor: 0, gold: 3, r: 0.28, leak: 1, name: "عقرب", nameEn: "Scorpion" },
    jackal: { hp: 74, speed: 1.45, armor: 0, gold: 5, r: 0.32, leak: 1, name: "ابن آوى", nameEn: "Jackal" },
    mummy: { hp: 170, speed: 0.95, armor: 6, gold: 8, r: 0.35, leak: 1, name: "مومياء", nameEn: "Mummy" },
    golem: { hp: 400, speed: 0.72, armor: 14, gold: 13, r: 0.42, leak: 1, name: "جعران حجري", nameEn: "Stone scarab" },
    serpent: { hp: 1600, speed: 0.70, armor: 12, gold: 90, r: 0.5, leak: 1, boss: true, name: "أبوفيس", nameEn: "Apophis" },
    serpent2: { hp: 2400, speed: 0.62, armor: 16, gold: 120, r: 0.52, leak: 1, boss: true, name: "سيت", nameEn: "Set" },
    serpent3: { hp: 3600, speed: 0.55, armor: 20, gold: 160, r: 0.54, leak: 1, boss: true, name: "أبوفيس الأكبر", nameEn: "Apophis the elder" }
  };

  /* ---------------- towers ---------------- */
  /* three roles that answer three different enemies:
     obelisk = cheap and fast (swarms of light enemies, useless on armor)
     pyramid = slow heavy single shot (armor, bosses, one fat target)
     eye     = area damage (a crowd standing in the same spot) */
  var TOWER = {
    obelisk: {
      key: "obelisk", name: "المسلة", nameEn: "Obelisk", role: "سريع ورخيص", roleEn: "Fast & cheap",
      cost: 50, color: "#D9A55B",
      levels: [
        { dmg: 6, rate: 0.50, range: 2.60 },
        { dmg: 10, rate: 0.48, range: 2.75, cost: 45 },
        { dmg: 17, rate: 0.44, range: 2.90, cost: 85 },
        { dmg: 27, rate: 0.40, range: 3.05, cost: 145 }
      ]
    },
    pyramid: {
      key: "pyramid", name: "الهرم", nameEn: "Pyramid", role: "ضربة تقيلة", roleEn: "Slow & heavy",
      cost: 130, color: "#8FD6C4",
      levels: [
        { dmg: 55, rate: 2.20, range: 3.00 },
        { dmg: 95, rate: 2.10, range: 3.10, cost: 120 },
        { dmg: 160, rate: 2.00, range: 3.20, cost: 210 },
        { dmg: 265, rate: 1.90, range: 3.35, cost: 360 }
      ]
    },
    eye: {
      key: "eye", name: "عين حورس", nameEn: "Eye of Horus", role: "ضرر مساحة", roleEn: "Area damage",
      cost: 120, color: "#C9A6FF",
      levels: [
        { dmg: 18, rate: 1.00, range: 2.70, splash: 1.15 },
        { dmg: 31, rate: 0.95, range: 2.80, splash: 1.20, cost: 115 },
        { dmg: 52, rate: 0.90, range: 2.90, splash: 1.30, cost: 210 },
        { dmg: 86, rate: 0.85, range: 3.05, splash: 1.40, cost: 350 }
      ]
    }
  };
  /* الأبراج الجديدة: كل واحد بيفتح في خريطة، وكل واحد بيعمل حاجة
     التلاتة التانيين ما بيعملهاش. */
  TOWER.nile = {
    key: "nile", name: "برج النيل", nameEn: "Nile tower", role: "بيبطّأ", roleEn: "Slows them down",
    cost: 90, color: "#5FB6D9", slow: true,
    levels: [
      { dmg: 8, rate: 0.55, range: 2.60, slow: 0.62, slowT: 1.4 },
      { dmg: 13, rate: 0.52, range: 2.75, slow: 0.55, slowT: 1.6, cost: 80 },
      { dmg: 20, rate: 0.50, range: 2.90, slow: 0.48, slowT: 1.8, cost: 150 },
      { dmg: 30, rate: 0.46, range: 3.05, slow: 0.40, slowT: 2.0, cost: 240 }
    ]
  };
  TOWER.storm = {
    key: "storm", name: "برج العاصفة", nameEn: "Storm tower", role: "بيضرب كذا واحد", roleEn: "Chains targets",
    cost: 140, color: "#E8C15A", chain: true,
    levels: [
      { dmg: 26, rate: 1.10, range: 2.90, chain: 3 },
      { dmg: 44, rate: 1.05, range: 3.00, chain: 4, cost: 130 },
      { dmg: 70, rate: 1.00, range: 3.15, chain: 5, cost: 220 },
      { dmg: 110, rate: 0.95, range: 3.30, chain: 6, cost: 380 }
    ]
  };
  TOWER.sun = {
    key: "sun", name: "برج الشمس", nameEn: "Sun tower", role: "مدى بعيد للبوس", roleEn: "Long range, boss killer",
    cost: 170, color: "#FF9A4D", sniper: true,
    levels: [
      { dmg: 120, rate: 1.90, range: 4.60 },
      { dmg: 200, rate: 1.80, range: 4.90, cost: 150 },
      { dmg: 330, rate: 1.70, range: 5.20, cost: 260 },
      { dmg: 520, rate: 1.60, range: 5.50, cost: 430 }
    ]
  };
  var TOWER_ORDER = ["obelisk", "pyramid", "eye", "nile", "storm", "sun"];

  function towerStats(type, level) {
    var t = TOWER[type];
    return t.levels[Math.max(0, Math.min(t.levels.length - 1, level - 1))];
  }
  function dps(type, level) {
    var s = towerStats(type, level);
    return s.dmg / s.rate;
  }

  /* ---------------- waves ---------------- */
  /* hp is a multiplier on the enemy's base hp; bonus is gold for clearing.
     Every wave is beatable with the right mix and none of them dies on its own. */
  var WAVES_BY_MAP = [
    [
      /* ---------- الخريطة ١ · حصن النيل (١-١٤) ---------- */
      { hp: 1.00, bonus: 26, groups: [{ t: "scorpion", n: 6, gap: 1.0 }] },
      { hp: 1.00, bonus: 26, groups: [{ t: "scorpion", n: 9, gap: 0.8 }] },
      { hp: 1.00, bonus: 28, groups: [{ t: "scorpion", n: 6, gap: 0.8 }, { t: "jackal", n: 2, gap: 1.4, at: 3 }] },
      { hp: 1.00, bonus: 30, groups: [{ t: "jackal", n: 8, gap: 0.8 }] },
      { hp: 1.00, bonus: 32, groups: [{ t: "jackal", n: 5, gap: 0.9 }, { t: "mummy", n: 2, gap: 2.4, at: 2 }] },
      { hp: 1.05, bonus: 34, groups: [{ t: "scorpion", n: 16, gap: 0.35 }, { t: "jackal", n: 4, gap: 1.2, at: 2 }] },
      { hp: 1.05, bonus: 36, groups: [{ t: "mummy", n: 4, gap: 2.0 }, { t: "jackal", n: 7, gap: 0.8, at: 1 }] },
      { hp: 1.15, bonus: 38, groups: [{ t: "jackal", n: 8, gap: 0.7 }, { t: "golem", n: 1, gap: 1, at: 4 }] },
      { hp: 1.05, bonus: 44, groups: [{ t: "scorpion", n: 14, gap: 0.40 }, { t: "mummy", n: 1, gap: 2.4, at: 3 }] },
      { hp: 1.10, bonus: 46, groups: [{ t: "jackal", n: 10, gap: 0.60 }, { t: "golem", n: 1, gap: 3.2, at: 5 }] },
      { hp: 1.12, bonus: 48, groups: [{ t: "mummy", n: 3, gap: 1.9 }, { t: "scorpion", n: 16, gap: 0.32, at: 2 }] },
      { hp: 1.18, bonus: 50, groups: [{ t: "golem", n: 1, gap: 3.0 }, { t: "jackal", n: 9, gap: 0.60, at: 1 }] },
      { hp: 1.25, bonus: 56, groups: [{ t: "jackal", n: 12, gap: 0.45 }, { t: "mummy", n: 3, gap: 2.0, at: 2 }] },
      { hp: 0.70, bonus: 70, boss: true, groups: [{ t: "serpent", n: 1, gap: 1, at: 2 }, { t: "jackal", n: 6, gap: 0.8 }, { t: "mummy", n: 2, gap: 2, at: 5 }] },
    ],
    [
      /* ---------- الخريطة ٢ · طريق الصحرا (١٥-٢٨) ---------- */
      { hp: 1.15, bonus: 40, groups: [{ t: "jackal", n: 7, gap: 0.85 }, { t: "mummy", n: 1, gap: 2.2, at: 3 }] },
      { hp: 1.20, bonus: 42, groups: [{ t: "mummy", n: 3, gap: 1.8 }, { t: "scorpion", n: 12, gap: 0.35, at: 1 }] },
      { hp: 1.25, bonus: 44, groups: [{ t: "golem", n: 1, gap: 3.0 }, { t: "jackal", n: 10, gap: 0.6, at: 2 }] },
      { hp: 1.30, bonus: 46, groups: [{ t: "scorpion", n: 30, gap: 0.22 }, { t: "mummy", n: 3, gap: 2.0, at: 3 }] },
      { hp: 1.35, bonus: 48, groups: [{ t: "golem", n: 3, gap: 2.6 }, { t: "mummy", n: 4, gap: 2.0, at: 2 }] },
      { hp: 1.40, bonus: 50, groups: [{ t: "jackal", n: 16, gap: 0.45 }, { t: "golem", n: 2, gap: 3.0, at: 4 }] },
      { hp: 1.45, bonus: 52, groups: [{ t: "mummy", n: 8, gap: 1.3 }, { t: "scorpion", n: 24, gap: 0.25, at: 1 }] },
      { hp: 1.55, bonus: 54, groups: [{ t: "golem", n: 5, gap: 2.0 }, { t: "jackal", n: 12, gap: 0.5, at: 1 }] },
      { hp: 1.60, bonus: 56, groups: [{ t: "scorpion", n: 36, gap: 0.18 }, { t: "golem", n: 1, gap: 3.0, at: 3 }] },
      { hp: 1.65, bonus: 58, groups: [{ t: "mummy", n: 7, gap: 1.3 }, { t: "jackal", n: 14, gap: 0.45, at: 1 }] },
      { hp: 1.70, bonus: 60, groups: [{ t: "golem", n: 4, gap: 2.2 }, { t: "scorpion", n: 30, gap: 0.22, at: 2 }] },
      { hp: 1.80, bonus: 62, groups: [{ t: "jackal", n: 22, gap: 0.30 }, { t: "mummy", n: 6, gap: 1.5, at: 2 }] },
      { hp: 1.95, bonus: 66, groups: [{ t: "golem", n: 3, gap: 2.4 }, { t: "mummy", n: 8, gap: 1.2, at: 1 }, { t: "jackal", n: 16, gap: 0.4, at: 4 }] },
      { hp: 1.00, bonus: 90, boss: true, groups: [{ t: "serpent2", n: 1, gap: 1, at: 2 }, { t: "mummy", n: 4, gap: 1.8 }, { t: "jackal", n: 8, gap: 0.7, at: 1 }] },
    ],
    [
      /* ---------- الخريطة ٣ · المعبد الأخير (٢٩-٤٢) ---------- */
      { hp: 1.70, bonus: 56, groups: [{ t: "jackal", n: 9, gap: 0.7 }, { t: "golem", n: 1, gap: 2.6, at: 3 }] },
      { hp: 1.80, bonus: 58, groups: [{ t: "mummy", n: 4, gap: 1.7 }, { t: "scorpion", n: 16, gap: 0.3, at: 1 }] },
      { hp: 1.90, bonus: 60, groups: [{ t: "golem", n: 2, gap: 2.6 }, { t: "mummy", n: 3, gap: 1.9, at: 2 }] },
      { hp: 2.00, bonus: 62, groups: [{ t: "jackal", n: 20, gap: 0.35 }, { t: "golem", n: 3, gap: 2.6, at: 3 }] },
      { hp: 2.00, bonus: 64, groups: [{ t: "mummy", n: 7, gap: 1.4 }, { t: "golem", n: 3, gap: 2.6, at: 2 }] },
      { hp: 2.20, bonus: 66, groups: [{ t: "scorpion", n: 30, gap: 0.2 }, { t: "jackal", n: 12, gap: 0.55, at: 1 }] },
      { hp: 2.35, bonus: 68, groups: [{ t: "golem", n: 4, gap: 2.2 }, { t: "mummy", n: 5, gap: 1.8, at: 2 }] },
      { hp: 2.50, bonus: 70, groups: [{ t: "jackal", n: 22, gap: 0.3 }, { t: "golem", n: 4, gap: 2.4, at: 2 }, { t: "mummy", n: 4, gap: 2.0, at: 4 }] },
      { hp: 2.20, bonus: 70, groups: [{ t: "jackal", n: 24, gap: 0.30 }, { t: "golem", n: 2, gap: 2.8, at: 2 }] },
      { hp: 2.30, bonus: 72, groups: [{ t: "mummy", n: 9, gap: 1.2 }, { t: "scorpion", n: 30, gap: 0.22, at: 1 }] },
      { hp: 2.40, bonus: 74, groups: [{ t: "golem", n: 5, gap: 2.0 }, { t: "jackal", n: 18, gap: 0.35, at: 2 }] },
      { hp: 2.55, bonus: 78, groups: [{ t: "mummy", n: 12, gap: 1.0 }, { t: "golem", n: 3, gap: 2.4, at: 3 }] },
      { hp: 2.75, bonus: 84, groups: [{ t: "jackal", n: 28, gap: 0.25 }, { t: "golem", n: 4, gap: 2.2, at: 2 }, { t: "mummy", n: 8, gap: 1.2, at: 5 }] },
      { hp: 1.00, bonus: 120, boss: true, groups: [{ t: "serpent3", n: 1, gap: 1, at: 3 }, { t: "golem", n: 4, gap: 2.4 }, { t: "mummy", n: 6, gap: 1.6, at: 2 }] }
    ]
  ];
  var WAVES = [];
  WAVES_BY_MAP.forEach(function (mapWaves) { WAVES = WAVES.concat(mapWaves); });

  function waveDef(i) { return (WAVES_BY_MAP[CUR_MAP] || [])[i | 0] || null; }

  /* ---------------- world ---------------- */
  function makeWorld() {
    var md = MAPS[CUR_MAP];
    return {
      map: CUR_MAP,
      gold: md.gold,
      lives: md.lives,
      wave: 0,              /* waves cleared */
      time: 0,
      waveTime: 0,
      running: false,       /* a wave is on the road */
      over: false,
      won: false,
      towers: [],
      enemies: [],
      queue: [],
      fx: [],
      nextId: 1,
      stats: {
        kills: 0, goldEarned: 0, damage: { obelisk: 0, pyramid: 0, eye: 0, nile: 0, storm: 0, sun: 0 },
        leaks: { scorpion: 0, jackal: 0, mummy: 0, golem: 0, serpent: 0, serpent2: 0, serpent3: 0 },
        spent: 0
      },
      lastWave: null
    };
  }

  function totalWaves(mapIndex) {
    var i = mapIndex == null ? CUR_MAP : (mapIndex | 0);
    return (WAVES_BY_MAP[i] || []).length;
  }

  function queueFor(waveIndex) {
    var w = waveDef(waveIndex);
    if (!w) return [];
    var out = [];
    for (var g = 0; g < w.groups.length; g++) {
      var grp = w.groups[g], at = grp.at || 0;
      for (var i = 0; i < grp.n; i++) out.push({ t: at + i * grp.gap, type: grp.t, hp: w.hp });
    }
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }

  function waveInfo(i) {
    var w = waveDef(i);
    if (!w) return null;
    var counts = {};
    for (var g = 0; g < w.groups.length; g++) counts[w.groups[g].t] = (counts[w.groups[g].t] || 0) + w.groups[g].n;
    return { index: i, hp: w.hp, bonus: w.bonus, counts: counts, total: queueFor(i).length };
  }

  function startWave(world) {
    if (world.running || world.over) return false;
    if (world.wave >= totalWaves()) return false;
    world.queue = queueFor(world.wave);
    world.waveTime = 0;
    world.running = true;
    world.lastWave = world.wave;
    world.fx.push({ k: "wave", wave: world.wave });
    return true;
  }

  function spawn(world, item) {
    var base = ENEMY[item.type];
    var hp = Math.round(base.hp * item.hp);
    world.enemies.push({
      id: world.nextId++, type: item.type,
      hp: hp, maxHp: hp,
      d: 0, speed: base.speed, armor: base.armor,
      gold: base.gold, r: base.r, leak: base.leak,
      boss: !!base.boss, hitFlash: 0, hurt: 0
    });
  }

  function pos(e) { return posAt(e.d); }

  function damageTo(raw, armor) {
    return Math.max(raw * 0.15, raw - armor);
  }

  function applyDamage(world, e, raw, kind) {
    var dmg = damageTo(raw, e.armor);
    e.hp -= dmg;
    e.hitFlash = 0.12;
    world.stats.damage[kind] = (world.stats.damage[kind] || 0) + dmg;
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      world.gold += e.gold;
      world.stats.goldEarned += e.gold;
      world.stats.kills++;
      world.fx.push({ k: "kill", x: pos(e).x, y: pos(e).y, gold: e.gold, boss: e.boss });
    }
  }

  function findTarget(world, tower) {
    var s = towerStats(tower.type, tower.level);
    var best = null, bestD = -1;
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead) continue;
      var p = pos(e);
      var dx = p.x - (tower.c + 0.5), dy = p.y - (tower.r + 0.5);
      if (dx * dx + dy * dy <= s.range * s.range && e.d > bestD) { best = e; bestD = e.d; }
    }
    return best;
  }

  function fire(world, tower, target) {
    var s = towerStats(tower.type, tower.level);
    var p = pos(target);
    tower.angle = Math.atan2(p.y - (tower.r + 0.5), p.x - (tower.c + 0.5));
    tower.recoil = 1;
    world.fx.push({ k: "shot", type: tower.type, x: tower.c + 0.5, y: tower.r + 0.5, tx: p.x, ty: p.y });

    if (tower.type === "nile") {
      applyDamage(world, target, s.dmg, "nile");
      target.slowF = s.slow;
      target.slowT = s.slowT;
      world.fx.push({ k: "frost", x: p.x, y: p.y });
    } else if (tower.type === "storm") {
      var hit = [target];
      applyDamage(world, target, s.dmg, "storm");
      var last = target;
      for (var n = 1; n < (s.chain || 1); n++) {
        var near = null, nearD = 1e9, lp = pos(last);
        for (var q = 0; q < world.enemies.length; q++) {
          var eq = world.enemies[q];
          if (eq.dead || hit.indexOf(eq) >= 0) continue;
          var qp = pos(eq);
          var qd = (qp.x - lp.x) * (qp.x - lp.x) + (qp.y - lp.y) * (qp.y - lp.y);
          if (qd < nearD && qd <= 2.2 * 2.2) { near = eq; nearD = qd; }
        }
        if (!near) break;
        hit.push(near);
        applyDamage(world, near, s.dmg * 0.8, "storm");
        world.fx.push({ k: "chain", x: pos(last).x, y: pos(last).y, tx: pos(near).x, ty: pos(near).y });
        last = near;
      }
      world.fx.push({ k: "hit", x: p.x, y: p.y, type: "storm" });
    } else if (tower.type === "sun") {
      applyDamage(world, target, s.dmg, "sun");
      world.fx.push({ k: "beam", x: tower.c + 0.5, y: tower.r + 0.5, tx: p.x, ty: p.y });
    } else if (tower.type === "eye") {
      applyDamage(world, target, s.dmg, "eye");
      world.fx.push({ k: "splash", x: p.x, y: p.y, r: s.splash });
      for (var i = 0; i < world.enemies.length; i++) {
        var e = world.enemies[i];
        if (e === target || e.dead) continue;
        var ep = pos(e);
        var dx = ep.x - p.x, dy = ep.y - p.y;
        if (dx * dx + dy * dy <= s.splash * s.splash) applyDamage(world, e, s.dmg, "eye");
      }
    } else {
      applyDamage(world, target, s.dmg, tower.type);
      world.fx.push({ k: "hit", x: p.x, y: p.y, type: tower.type });
    }
  }

  function step(world, dt) {
    if (world.over) return;
    world.time += dt;

    if (world.running) {
      world.waveTime += dt;
      while (world.queue.length && world.queue[0].t <= world.waveTime) spawn(world, world.queue.shift());
    }

    /* enemies */
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead) continue;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT < 0) e.slowT = 0; }
      e.d += e.speed * (e.slowT > 0 ? (e.slowF || 1) : 1) * dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.d >= TOTAL) {
        e.dead = true;
        e.leaked = true;
        world.lives -= e.leak;
        world.stats.leaks[e.type] = (world.stats.leaks[e.type] || 0) + 1;
        world.fx.push({ k: "leak", leak: e.leak, type: e.type });
        if (world.lives <= 0) {
          world.lives = 0;
          world.over = true;
          world.fx.push({ k: "lose" });
        }
      }
    }

    /* towers */
    for (var j = 0; j < world.towers.length; j++) {
      var t = world.towers[j];
      if (t.cool > 0) t.cool -= dt;
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 6);
      if (t.cool <= 0) {
        var target = findTarget(world, t);
        if (target) {
          fire(world, t, target);
          t.cool = towerStats(t.type, t.level).rate;
        } else {
          t.cool = 0;
        }
      }
    }

    if (world.enemies.length && world.enemies.some(function (x) { return x.dead; })) {
      world.enemies = world.enemies.filter(function (x) { return !x.dead; });
    }

    /* wave over */
    if (world.running && !world.queue.length && !world.enemies.length && !world.over) {
      world.running = false;
      var w = waveDef(world.wave);
      world.gold += w.bonus;
      world.stats.goldEarned += w.bonus;
      world.wave++;
      world.fx.push({ k: "clear", wave: world.wave - 1, bonus: w.bonus });
      if (world.wave >= totalWaves()) { world.over = true; world.won = true; world.fx.push({ k: "win" }); }
    }
  }

  /* ---------------- building ---------------- */
  function towerAt(world, c, r) {
    for (var i = 0; i < world.towers.length; i++) if (world.towers[i].c === c && world.towers[i].r === r) return world.towers[i];
    return null;
  }
  function canBuild(world, c, r) {
    if (!inGrid(c, r)) return false;
    if (isPathCell(c, r)) return false;
    if (towerAt(world, c, r)) return false;
    return true;
  }
  function build(world, type, c, r) {
    if (!canBuild(world, c, r)) return null;
    var def = TOWER[type];
    if (world.gold < def.cost) return null;
    world.gold -= def.cost;
    world.stats.spent += def.cost;
    var t = { id: world.nextId++, type: type, c: c, r: r, level: 1, cool: 0, angle: -Math.PI / 2, recoil: 0, spent: def.cost };
    world.towers.push(t);
    world.fx.push({ k: "build", c: c, r: r, type: type });
    return t;
  }
  function upgradeCost(t) {
    if (t.level >= TOWER[t.type].levels.length) return null;
    var s = TOWER[t.type].levels[t.level];
    return s && s.cost ? s.cost : null;
  }
  function upgrade(world, t) {
    var cost = upgradeCost(t);
    if (cost == null || world.gold < cost) return false;
    world.gold -= cost;
    world.stats.spent += cost;
    t.spent += cost;
    t.level++;
    world.fx.push({ k: "upgrade", c: t.c, r: t.r, type: t.type, level: t.level });
    return true;
  }
  function sellValue(t) { return Math.floor(t.spent * 0.6); }
  function sell(world, t) {
    var i = world.towers.indexOf(t);
    if (i < 0) return false;
    world.towers.splice(i, 1);
    world.gold += sellValue(t);
    world.fx.push({ k: "sell", c: t.c, r: t.r });
    return true;
  }

  /* ---------------- save / load ---------------- */
  function snapshot(world) {
    return {
      v: 1,
      wave: world.wave, lives: world.lives, gold: world.gold,
      towers: world.towers.map(function (t) { return { t: t.type, c: t.c, r: t.r, l: t.level, s: t.spent }; }),
      kills: world.stats.kills
    };
  }
  function restore(data) {
    var w = makeWorld();
    if (!data || data.v !== 1) return w;
    w.wave = Math.max(0, Math.min(totalWaves(), data.wave | 0));
    w.lives = Math.max(1, Math.min(MAPS[CUR_MAP].lives, data.lives | 0));
    w.gold = Math.max(0, data.gold | 0);
    w.stats.kills = data.kills | 0;
    (data.towers || []).forEach(function (s) {
      if (!TOWER[s.t] || !canBuild(w, s.c, s.r)) return;
      w.towers.push({ id: w.nextId++, type: s.t, c: s.c, r: s.r, level: Math.max(1, Math.min(4, s.l | 0)), cool: 0, angle: -Math.PI / 2, recoil: 0, spent: s.s || TOWER[s.t].cost });
    });
    return w;
  }

  return {
    COLS: COLS, ROWS: ROWS,
    MAPS: MAPS, mapCount: mapCount, setMap: setMap, mapIndex: mapIndex, mapDef: mapDef,
    way: function () { return WAY; }, seg: function () { return SEG; }, total: function () { return TOTAL; },
    waveDef: waveDef, get wavesPerMap() { return totalWaves(); },
    WAY: WAY, SEG: SEG, TOTAL: TOTAL,
    posAt: posAt, pos: pos, isPathCell: isPathCell, inGrid: inGrid, cellKey: cellKey,
    ENEMY: ENEMY, TOWER: TOWER, TOWER_ORDER: TOWER_ORDER, towerStats: towerStats, dps: dps,
    WAVES: WAVES, totalWaves: totalWaves, waveInfo: waveInfo, queueFor: queueFor,
    makeWorld: makeWorld, startWave: startWave, step: step,
    towerAt: towerAt, canBuild: canBuild, build: build, upgradeCost: upgradeCost,
    upgrade: upgrade, sellValue: sellValue, sell: sell,
    snapshot: snapshot, restore: restore, damageTo: damageTo
  };
})();
