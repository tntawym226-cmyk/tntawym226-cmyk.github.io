/* EGYPTIAN LEAGUE · الدوري المصري · engine: match state, physics, AI.
   Part 1/3 — setup. (Appended below: movement, AI, rules.) */
(function () {
  'use strict';
  var FB = window.FB;

  var clamp = FB.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var dist = FB.dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  var dxy = FB.dxy = function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); };
  /* One match is stepped at a time, so the engine can carry a single source of
     randomness and a seeded match repeats exactly. A match created without a seed
     resets it to Math.random, so the arcade is bit-for-bit what it was. */
  var RNG = Math.random;
  var rand = FB.rand = function (a, b) { return a + RNG() * (b - a); };

  /* What a man is good at, when the caller brings squads of its own (coach mode):
     pace, control, pass, shoot, tackle, gk, fit, each 0..1. With no squads passed
     nothing below reads these, and the arcade plays exactly as it did. */
  function qOf(p, key) {
    if (!p || !p.att || p.att[key] == null) return 0.5;
    return p.att[key];
  }
  /* The five numbers the coach mode's balance hangs on. They are one object so the
     harness can measure a change instead of guessing at it, and they are only read
     when a match is tuned. */
  var TUNE = FB.TUNE = {
    pace: 0.5,        /* how much of a man's pace reaches his legs */
    shotErr: 1.2,      /* how much a finisher's shooting pulls the shot on target */
    keeper: 1.4,       /* how far a good keeper's dive and reach carry */
    tackle: 2.4,       /* how much a tackle beats a man's control */
    duel: 1.8,         /* how much the difference in a duel tilts it (equals cancel) */
    homeEdge: 0.96,    /* the away side's legs, the same idea as the arcade's 0.95 */
    blockMen: 7,       /* men behind the ball that count as a block */
    blockTempo: 0.85,  /* how much quicker the ball moves against a block */
    blockCross: 1.5,   /* and how much more often it goes in early */
    blockThrough: 2.4, /* and how much more often he tries the ball in behind */
    aqBase: 0.79,      /* the attack quality a side has to have to get the plain rate */
    aqExp: 1.4,        /* how hard the chance rate follows it */
    aqPush: 18,        /* how many metres a good attack pushes further up than a plain one */
    filter: 1,         /* 0 turns the shot-selection rule off, for measuring */
    shotRate: 0.9,       /* shots taken per chance (the selection below does the filtering) */
    longRate: 1,       /* the same for the shot from range */
    errBase: 1.65,    /* how wide a shot spreads, all other things equal */
    crossRate: 0.45,   /* how often a side whips a cross in, against the arcade's 1 */
    claim: 1.3,        /* how far a keeper comes for a ball hanging in his box */
    headRate: 0.45,    /* how often a header inside nineteen metres is aimed at goal */
    headErr: 1.6,      /* and how wide it goes when it is */
    save: 0.95         /* how often a keeper who reaches the ball stops it */
  };
  function norm(x, y) { var d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d, d: d }; }

  FB.PITCH = {
    11: { w: 84, l: 96, goalW: 8.0, goalD: 2.2, boxW: 42.32, boxD: 17.5, sixW: 18.32, sixD: 5.5, spot: 11, r: 9.15 },
    7: { w: 50, l: 74, goalW: 5.2, goalD: 1.8, boxW: 30, boxD: 12, sixW: 14, sixD: 4, spot: 8, r: 7 }
  };

  var DIFF = FB.DIFF = {
    easy:   { think: 0.46, speed: 0.93, pass: 0.66, shoot: 0.58, tackle: 0.36, gk: 0.66, react: 0.26, press: 1, line: -2, slip: 0.10, mark: 0.55 },
    normal: { think: 0.34, speed: 0.95, pass: 0.72, shoot: 0.66, tackle: 0.42, gk: 0.72, react: 0.21, press: 1, line: 0,  slip: 0.07, mark: 0.7 },
    hard:   { think: 0.22, speed: 1.04, pass: 0.84, shoot: 0.78, tackle: 0.56, gk: 0.82, react: 0.15, press: 2, line: 4,  slip: 0.03, mark: 1.0 },
    pro:    { think: 0.16, speed: 1.09, pass: 0.91, shoot: 0.86, tackle: 0.66, gk: 0.88, react: 0.11, press: 2, line: 6,  slip: 0.01, mark: 1.0 }
  };

  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function colorGap(a, b) {
    var x = hex2rgb(a), y = hex2rgb(b);
    return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
  }

  /* how far apart two whole kits are: the closest colour of one to any colour of the other.
     Two kits that share a colour score low however they are arranged, which is the point. */
  function kitBag(a, b) {
    function near(c) { return Math.min(colorGap(c, b.c1), colorGap(c, b.c2)); }
    return Math.min(near(a.c1), near(a.c2));
  }
  /* what the eye actually sees at the size a player is drawn: the shirt is the bigger area
     but the shorts sit right under it, and red-over-white against white-over-red is the same
     smudge on a phone. So the comparison is a 60/40 blend of shirt and shorts. */
  function kitBlend(k) {
    var x = hex2rgb(k.c1), y = hex2rgb(k.c2);
    return [x[0] * 0.6 + y[0] * 0.4, x[1] * 0.6 + y[1] * 0.4, x[2] * 0.6 + y[2] * 0.4];
  }
  function kitGap(a, b) {
    var x = kitBlend(a), y = kitBlend(b);
    return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
  }
  /* far enough apart to sort at a glance: the blended kits separate, and the shirts differ too */
  function kitApart(a, b) { return kitGap(a, b) >= 200 && colorGap(a.c1, b.c1) >= 110; }
  /* the number on the shirt has to survive the shirt */
  function kitInk(c1) { return colorGap('#FFFFFF', c1) < 210 ? '#141414' : '#FFFFFF'; }
  FB.kitBag = kitBag; FB.kitGap = kitGap; FB.kitApart = kitApart;

  /* ------------------------------------------------------------------ */
  FB.createMatch = function (o) {
    RNG = o.seed != null ? FB.seeded(o.seed) : Math.random;
    var fmt = o.format === 7 ? 7 : 11;
    var pitch = FB.PITCH[fmt];
    var home = o.homeClub || FB.TEAMS[o.home], away = o.awayClub || FB.TEAMS[o.away];
    // a club outside the league table (an African side) still gets a full squad
    function squadFor(club, n) {
      if (o.squadOf) { var given = o.squadOf(club, n); if (given && given.length) return given; }
      var ci = FB.TEAMS.indexOf(club);
      if (ci >= 0) return FB.squad(ci, n);
      return FB.squadClub ? FB.squadClub(club, n) : FB.squad(-1, n);
    }

    var kitA = { c1: home.c1, c2: home.c2, ink: home.ink, gk: '#1E6E4C' };
    var kitB = { c1: away.c1, c2: away.c2, ink: away.ink, gk: '#3A3F8F' };
    /* A kit is read as a set of colours, not as one shirt. Al Ahly (red shirt, white shorts)
       against Zamalek (white shirt, red shorts) is the same kit seen in a mirror, and at the
       size a player is drawn on a phone the two sides read as one team. So the test is the
       nearest colour of one kit to any colour of the other, and the away side moves to its
       own change colours before a neutral set is forced on it. */
    if (!kitApart(kitA, kitB)) {
      /* the club keeps its own shirt as long as the shirt is the thing that separates; only
         when the shirt is the problem does it wear its change colours, and a neutral kit is
         the last resort, so no club ends up in a generic white shirt for nothing */
      var cands = [
        { c1: away.c1, c2: away.c3 },
        { c1: away.c1, c2: '#151A22' },
        { c1: away.c1, c2: '#F4F1E8' },
        { c1: away.c2, c2: away.c3 },
        { c1: away.c3, c2: away.c2 },
        { c1: '#F4F1E8', c2: '#F4F1E8' },
        { c1: '#151A22', c2: '#151A22' },
        { c1: '#F2C300', c2: '#1B2430' },
        { c1: '#1E7FC2', c2: '#F4F1E8' }
      ];
      var bestB = null, bestGap = -1;
      for (var ci = 0; ci < cands.length; ci++) {
        var cd = cands[ci];
        var cand = { c1: cd.c1, c2: cd.c2, ink: kitInk(cd.c1), gk: kitB.gk };
        if (kitApart(kitA, cand)) { bestB = cand; break; }
        var gap = kitGap(kitA, cand);
        if (gap > bestGap) { bestGap = gap; bestB = cand; }
      }
      if (bestB) kitB = bestB;
    }
    kitB.ink = kitInk(kitB.c1);
    if (colorGap(kitA.c1, kitA.gk) < 110) kitA.gk = '#E63946';
    if (colorGap(kitB.c1, kitB.gk) < 110) kitB.gk = '#E63946';
    if (colorGap(kitA.gk, kitB.gk) < 110) kitB.gk = '#F2C300';

    var m = {
      fmt: fmt, pitch: pitch,
      mode: o.mode || 'quick',
      diff: DIFF[o.difficulty] || DIFF.normal,
      diffKey: o.difficulty || 'normal',
      halfLen: o.halfLen || 180,
      score: [0, 0], half: 1, clock: 0, elapsed: 0,
      extra: 0, extraLeft: 0, addedMin: [0, 0],
      state: 'kickoff', timer: 1.4,
      ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, lastTeam: -1, spin: 0 },
      players: [], teams: [], fx: [], shake: 0, flash: 0,
      ctrl: null, poss: -1, done: false, paused: false, result: null,
      restart: null, celebrate: 0, lastGoalTeam: -1,
      human: !!o.human, knockout: !!o.knockout, setPiece: null, scorers: [], elapsed: 0, charge: 0,
      /* tuned is the switch the whole quality patch hangs on: false for the arcade */
      tuned: !!(o.squadOf || o.teamParams),
      tp: o.teamParams ? o.teamParams : null,
      stats: {
        shots: [0, 0], onTarget: [0, 0], tackles: [0, 0], saves: [0, 0], headers: [0, 0], tricks: [0, 0],
        corners: [0, 0], fouls: [0, 0],
        passes: [0, 0], possFrames: [0, 0],
        // item 10: what the proof counts, kept in the match so the tester reads them off the engine
        crosses: [0, 0], through: [0, 0], off: [0, 0]
      },
      onEvent: o.onEvent || function () {},
      userTeam: 0,
      // item 10: auto-switch is a setting, full / semi / off, with a switching sensitivity
      autoSwitch: o.autoSwitch || 'full',
      switchSens: (o.switchSens == null ? 0.5 : o.switchSens),
      // item 14: seconds since each side last shot, so shots come on a rhythm
      shotClock: [99, 99],
      /* the referee. He is on the pitch, in black, and he follows the play the way a referee
         does: wide of the ball and behind it, never in the passing lane. He is not a player -
         he does not tackle, he is not in m.players, and nothing in the sim reads him. */
      ref: { x: 0, y: -8, vx: 0, vy: 0, dir: 0, team: -1, i: 99, isGK: false, ref: true,
             c1: '#141414', c2: '#0E0E0E', ink: '#F2C300', num: '',
             name: { ar: 'الحكم', en: 'Ref' }, seed: 707 }
    };

    m.teams = [
      { club: home, side: 0, attackY: -1, kit: kitA, name: FB.name(home) },
      { club: away, side: 1, attackY: 1, kit: kitB, name: FB.name(away) }
    ];

    for (var s = 0; s < 2; s++) {
      var club = m.teams[s].club;
      var forms = FB.FORMATIONS[fmt];
      var slots = forms[club.form] || forms[Object.keys(forms)[0]];
      var names = squadFor(club, slots.length + 5);
      // pick by the slot's role, not by list order: a forward plays up front and a midfielder
      // plays in midfield, so a club with five real midfielders does not put one at centre forward
      var ROLEPOS = { GK: 'GK', CB: 'DF', RB: 'DF', LB: 'DF', DM: 'MF', CM: 'MF', RM: 'MF', LM: 'MF', AM: 'MF', RW: 'FW', LW: 'FW', ST: 'FW', CF: 'FW' };
      var poolN = names.slice(), picked = [];
      function pickRole(r2) {
        var want = ROLEPOS[r2] || 'MF';
        for (var q = 0; q < poolN.length; q++) {
          if (poolN[q] && poolN[q].pos === want) { var got = poolN[q]; poolN[q] = null; return got; }
        }
        return null;
      }
      for (var kk = 0; kk < slots.length; kk++) picked.push(pickRole(slots[kk].r));
      for (kk = 0; kk < slots.length; kk++) {
        if (picked[kk]) continue;
        for (var qq = 0; qq < poolN.length; qq++) if (poolN[qq]) { picked[kk] = poolN[qq]; poolN[qq] = null; break; }
      }
      for (var k = 0; k < slots.length; k++) {
        var slot = slots[k];
        var isGK = slot.r === 'GK';
        var quick = (slot.r === 'ST' || slot.r === 'RW' || slot.r === 'LW' || slot.r === 'RM' || slot.r === 'LM');
        var rec = picked[k] || {};
        var qa = rec.att || null;
        m.players.push({
          i: m.players.length, team: s, idx: k, role: slot.r, slot: slot,
          x: 0, y: 0, vx: 0, vy: 0, dir: 0, want: { x: 0, y: 0 },
          stamina: 1, isGK: isGK, num: (picked[k] && picked[k].no) ? picked[k].no : (isGK ? 1 : k + 1),
          real: !!(picked[k] && picked[k].real),
          pos: (picked[k] && picked[k].pos) || slot.r,
          name: picked[k],
          c1: isGK ? m.teams[s].kit.gk : m.teams[s].kit.c1,
          c2: isGK ? '#101010' : m.teams[s].kit.c2,
          ink: isGK ? '#FFFFFF' : m.teams[s].kit.ink,
          attackY: m.teams[s].attackY,
          think: RNG() * 0.2, slide: 0, dive: 0, diveX: 0, touchLock: 0, blockT: 0,
          celebrate: 0, run: 0,
          /* a quicker man really is quicker; with no squads passed the multiplier is 1 */
          speed: ((isGK ? 4.7 : 5.5) + (quick ? 0.35 : 0) + (slot.r === 'CB' ? -0.15 : 0)) *
                 (s === 1 ? (o.squadOf ? TUNE.homeEdge : (DIFF[o.difficulty] || DIFF.normal).speed) : 1) *
                 (qa ? (0.88 + TUNE.pace * (qa.pace == null ? 0.5 : qa.pace)) : 1),
          att: qa, ovr: rec.ovr || 0,
          accel: isGK ? 12 : 24, controlR: isGK ? 1.85 : 1.05,
          mark: null
        });
      }
    }

    placeFormation(m, true);
    /* the match does not start playing the instant it is created: it starts with the whistle,
       with both sides in their own halves and the ball on the spot. That was the first thing
       Mohamed asked for and it was the one thing the opening never did. */
    setKickoff(m, 0, false);
    // the bench: five men per side, clones of the shape with their own name and legs
    m.bench = [[], []];
    for (var bs = 0; bs < 2; bs++) {
      var bnames = squadFor(m.teams[bs].club, 16).slice(11, 16);
      var pool = m.players.filter(function (q) { return q.team === bs && !q.isGK; });
      for (var bj = 0; bj < bnames.length; bj++) {
        var base = pool[bj % pool.length], q2 = {};
        for (var kk in base) q2[kk] = base[kk];
        // item 14: the bench carries the squad record's own numbers and positions
        var rec = bnames[bj] || {};
        var taken = {}, num2 = 0;
        for (var sk = 0; sk < m.players.length; sk++) if (m.players[sk].team === bs) taken[m.players[sk].num] = 1;
        for (var bk = 0; bk < m.bench[bs].length; bk++) if (m.bench[bs][bk].num) taken[m.bench[bs][bk].num] = 1;
        if (rec.no && !taken[rec.no]) num2 = rec.no;
        else { num2 = 12; while (taken[num2]) num2++; }
        var roleMap = { GK: 'CB', DF: 'CB', MF: 'CM', FW: 'ST' };
        q2.name = bnames[bj];
        q2.num = num2;
        if (rec.pos && roleMap[rec.pos]) q2.role = roleMap[rec.pos];
        q2.stamina = 1; q2.isBench = true;
        q2.want = { x: 0, y: 0 }; q2.vx = q2.vy = 0; q2.slide = 0; q2.touchLock = 0;
        m.bench[bs].push(q2);
      }
    }
    /* item 19: three changes per side, and the panel counts them down */
    m.subsLeft = [3, 3];
    /* How good a side's attack is in absolute terms, not against the other side.
       A good attack creates chances even against a good defence; a poor one does
       not, however poor the defence is. This is the number the chance rate is
       scaled by, so two strong sides still make a game of it. */
    if (m.tuned) {
      m.aq = [0.5, 0.5];
      for (var aqT = 0; aqT < 2; aqT++) {
        var sum = 0, cnt = 0;
        for (var aqI = 0; aqI < m.players.length; aqI++) {
          var aqP = m.players[aqI];
          if (aqP.team !== aqT || aqP.isGK) continue;
          sum += (qOf(aqP, 'pass') + qOf(aqP, 'control') + qOf(aqP, 'shoot')) / 3;
          cnt++;
        }
        m.aq[aqT] = cnt ? sum / cnt : 0.5;
      }
    }
    return m;
  };

  /* place everyone on their formation spot (kickoff: own half only) */
  function placeFormation(m, kickoff) {
    var P = m.pitch;
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i], atk = p.attackY;
      var tx = p.slot.x * P.w * 0.40;
      var ty = atk * p.slot.y * P.l * 0.46;
      if (kickoff && (ty * -atk) < 0) ty = (-atk) * P.l * 0.10 * (1 - Math.abs(p.slot.x) * 0.3);
      if (p.isGK) { tx = 0; ty = (-atk) * (P.l / 2 - 1.6); }
      p.x = clamp(tx, -P.w / 2 + 2, P.w / 2 - 2);
      p.y = clamp(ty, -P.l / 2 + 1, P.l / 2 - 1);
      p.vx = p.vy = 0;
      p.celeb = null;
      p.neutralT = 0;
      p.dir = atk < 0 ? -Math.PI / 2 : Math.PI / 2;
    }
  }
  FB.placeFormation = placeFormation;

  function setKickoff(m, team, instant) {
    m.rec = { t: 0, frames: [] };
    placeFormation(m, true);
    m.ball.x = 0; m.ball.y = 0; m.ball.z = 0;
    m.ball.vx = m.ball.vy = m.ball.vz = 0;
    m.ball.owner = null; m.ball.last = null; m.ball.lastTeam = -1;
    m.poss = -1;
    m.restart = null;
    // the kicking side's most advanced player takes the ball
    var best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (p.team !== team || p.isGK) continue;
      var d = Math.hypot(p.x, p.y - 1.2);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) {
      // the ball stays on the centre spot and he stands over it: the whistle starts the
      // game, not the placement
      best.x = 0; best.y = -best.attackY * 0.75; best.vx = best.vy = 0;
      best.dir = best.attackY < 0 ? -Math.PI / 2 : Math.PI / 2;
      m.kickoffTaker = best;
      /* And an opponent stands on the other side of the ball, facing him, the way a kickoff
         is actually taken: two men and a ball on the spot, not one man alone in a circle. */
      var opp = null, od = 1e9;
      for (var oi = 0; oi < m.players.length; oi++) {
        var op = m.players[oi];
        if (op.team === team || op.isGK || op.off) continue;
        var odx = op.x, ody = op.y;
        var odist = Math.hypot(odx, ody - best.attackY * 0.75);
        if (odist < od) { od = odist; opp = op; }
      }
      if (opp) {
        opp.x = 0; opp.y = best.attackY * 0.75; opp.vx = opp.vy = 0;
        opp.dir = best.attackY < 0 ? Math.PI / 2 : -Math.PI / 2;
        m.kickoffOpp = opp;
      } else m.kickoffOpp = null;
    }
    m.ball.owner = null;
    m.ball.x = 0; m.ball.y = 0;
    m.state = instant ? 'play' : 'kickoff';
    /* Long enough that the restart is a moment and not a jump cut: the men are in their own
       halves, the ball is on the spot, the whistle goes, and only then does the game start.
       The clock is not running - it only ticks in live play. */
    m.timer = instant ? 0 : 2.8;
    m.kickoffTeam = team;
    // every kickoff gets the whistle and the line, including the first one of the match
    if (m.ref) m.ref.hold = 2.0;
    m.onEvent('kickoff', { team: team, half: m.half || 1 });
  }
  FB.setKickoff = setKickoff;

  /* item 7: one answer to "is this man on the pitch". The renderer, the name loop, the
     number loop, the radar, the substitution list, the lineup card and the HUD count all
     read these two functions, so a sent-off man cannot survive in one list and vanish from
     another. shown() is the single exception: for the two seconds the card is held up he is
     still drawn, because that is the sending-off being presented, but onPitch() is already
     false for him, so nothing that counts men counts him. */
  FB.onPitch = function (p) { return !!p && !p.off; };
  FB.shown = function (p) { return !!p && (!p.off || !!p.cardShow); };

  /* ------------------------------------------------------------------ */
  FB.step = function (m, dt) {
    if (m.paused || m.done) return;
    if (dt > 0.06) dt = 0.06;

    updateFx(m, dt);
    /* item 13: a man who jumped is off the ground for half a second */
    for (var hj = 0; hj < m.players.length; hj++) {
      var hp = m.players[hj];
      if (hp.hopT > 0) {
        hp.hopT -= dt;
        hp.hopH = hp.hopT > 0 ? Math.sin(Math.PI * (1 - hp.hopT / 0.5)) * 0.62 : 0;
      } else if (hp.hopH) hp.hopH = 0;
    }
    if (m.shake > 0) m.shake = Math.max(0, m.shake - dt * 3.2);
    if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 1.8);

    /* item 6: a goal is shown again, so the last three seconds are kept while the ball is live */
    if (!m.paused && (m.state === 'play' || m.state === 'setpiece' || m.state === 'penalty')) {
      if (!m.rec) m.rec = { t: 0, frames: [] };
      m.rec.t += dt;
      if (m.rec.t >= 1 / 30) {
        m.rec.t = 0;
        var rc = [m.ball.x, m.ball.y, m.ball.z, m.ball.vx, m.ball.vy];
        for (var rk = 0; rk < m.players.length; rk++) {
          var rq = m.players[rk];
          rc.push(rq.x, rq.y, rq.dir, rq.celeb ? 1 : 0);
        }
        m.rec.frames.push(rc);
        if (m.rec.frames.length > 90) m.rec.frames.shift();
      }
    }
    if (m.state === 'replay') {
      var rv = m.replay;
      if (!rv || !rv.frames || !rv.frames.length) { setKickoff(m, 1 - m.lastGoalTeam, false); return; }
      rv.t += dt * 0.8;
      var ridx = Math.min(rv.frames.length - 1, Math.floor(rv.t * 30));
      var fr = rv.frames[ridx];
      m.ball.x = fr[0]; m.ball.y = fr[1]; m.ball.z = fr[2]; m.ball.vx = fr[3]; m.ball.vy = fr[4];
      for (var rj = 0; rj < m.players.length; rj++) {
        var rpl = m.players[rj], ro = 5 + rj * 4;
        if (ro + 2 < fr.length) { rpl.x = fr[ro]; rpl.y = fr[ro + 1]; rpl.dir = fr[ro + 2]; rpl.celeb = null; }
      }
      if (rv.t >= rv.dur) setKickoff(m, 1 - m.lastGoalTeam, false);
      return;
    }
    if (m.state === 'goal') {
      m.timer -= dt;
      m.celebrate += dt;
      var scor = m.lastScorer || null;
      for (var g = 0; g < m.players.length; g++) {
        var gp = m.players[g];
        if (gp.team !== m.lastGoalTeam || gp.off) continue;
        // the scorer slides, the rest of the side runs to him with their arms up:
        // a goal has to look like one from the first second
        if (!gp.celeb) gp.celeb = { type: gp === scor ? 'slide' : (gp.isGK ? 'arms' : (g % 2 ? 'jump' : 'arms')), t: 2.7 };
        if (scor && gp !== scor) {
          var cdx = scor.x - gp.x, cdy = scor.y - gp.y, cdd = Math.hypot(cdx, cdy) || 1;
          if (cdd > 2.6) {
            var step = Math.min(cdd - 2.6, 6.4 * dt);
            gp.x += (cdx / cdd) * step; gp.y += (cdy / cdd) * step;
            gp.dir = Math.atan2(cdy, cdx);
            gp.celeb = { type: 'arms', t: 2.7 };
          } else {
            gp.dir = Math.atan2(cdy, cdx);
            gp.celeb = { type: 'jump', t: 2.7 };
          }
        } else if (scor) {
          gp.dir = Math.atan2(m.ball.y - gp.y, m.ball.x - gp.x);
          gp.x += Math.cos(gp.dir) * 0.02;
        }
      }
      if (m.timer <= 0) {
        if (m.extra && m.extraLeft <= 0) { endHalf(m); return; }
        var conceded = 1 - m.lastGoalTeam;
        /* Auto Replay is a setting: with it off the celebration goes straight to the kickoff */
        if (m.replay && FB.autoReplay !== false) {
          m.state = 'replay';
          m.replay.t = 0;
          m.timer = 0;
          return;
        }
        setKickoff(m, conceded, false);
      }
      return;
    }

    if (m.state === 'ended') return;
    if (m.state === 'ceremony') { m.ceremony.t += dt; return; }

    if (m.state === 'penalty') { penStep(m, dt); return; }
    if (m.state === 'setpiece') { setPieceStep(m, dt); return; }

    if (m.state === 'halftime') {
      m.timer -= dt;
      if (m.timer <= 0) {
        m.half = m.half + 1; m.clock = 0; m.extra = 0; m.extraLeft = 0; m.state = 'kickoff'; m.timer = 2.8;
        if (m.et && m.half === 3) m.halfLen = m.etHalfLen;
        setKickoff(m, 1, false);
        m.onEvent('secondHalf', { half: m.half, et: !!(m.et && m.half >= 3) });
      }
      return;
    }

    if (m.state === 'kickoff') {
      m.timer -= dt;
      // players drift to shape while the whistle is coming
      for (var k = 0; k < m.players.length; k++) {
        var kp = m.players[k];
        if (m.ball.owner === kp) continue;
        if (kp === m.kickoffOpp) {
          kp.x = 0; kp.y = (m.kickoffTaker ? m.kickoffTaker.attackY : 1) * 0.75;
          kp.vx = kp.vy = 0;
          continue;
        }
        if (kp === m.kickoffTaker) {
          // the taker stays over the ball through the countdown, not walking back to shape
          kp.x = m.ball.x; kp.y = m.ball.y - (kp.attackY || 0) * 0.6;
          kp.vx = kp.vy = 0;
          kp.dir = (kp.attackY || 1) > 0 ? 0 : Math.PI;
          continue;
        }
        aiMove(m, kp, dt, 0.5);
      }
      if (m.timer <= 0) {
        // the whistle: the taker gets the ball where he stands over the spot
        if (m.kickoffTaker && !m.kickoffTaker.off && !m.ball.owner) {
          // he may have drifted a step off the spot while the whistle was coming: he still
          // takes it, and the ball goes to his feet
          m.ball.owner = m.kickoffTaker;
        }
        m.state = 'play'; m.onEvent('play', {});
      }
      return;
    }

    if (m.state === 'restart') {
      m.timer -= dt;
      for (var r = 0; r < m.players.length; r++) {
        var rp = m.players[r];
        if (m.restart && rp === m.restart.player) {
          // he waits over the ball instead of wandering off it
          rp.x = m.ball.x; rp.y = m.ball.y - (rp.attackY || 0) * 0.55; rp.vx = rp.vy = 0;
          continue;
        }
        aiMove(m, rp, dt, 0.6);
      }
      if (m.timer <= 0) {
        var rs = m.restart;
        m.restart = null;
        m.state = 'play';
        if (rs && rs.player) {
          m.ball.owner = rs.player;
          m.ball.x = rs.player.x; m.ball.y = rs.player.y;
          m.ball.vx = m.ball.vy = 0;
        }
        m.onEvent('play', {});
      }
      return;
    }

    /* ---- live play ---- */
    moveRef(m, dt);
    // the match clock stops for a shootout: penalties are not match time
    if (!(m.shootout && m.shootout.active)) m.clock += dt;
    m.elapsed += dt;
    if (m.shotClock) { m.shotClock[0] += dt; m.shotClock[1] += dt; }
    if (!m.extra && m.clock >= m.halfLen) {
      // the referee adds time; the whistle waits for the ball to go dead
      var add = clamp(m.halfLen * (0.04 + 0.015 * (m.score[0] + m.score[1]) + rand(0, 0.02)), m.halfLen * 0.03, m.halfLen * 0.16);
      m.extra = add;
      m.extraLeft = add;
      m.addedMin[m.half - 1] = Math.max(1, Math.round(add / m.halfLen * 45));
      m.onEvent('stoppage', { half: m.half, minutes: m.addedMin[m.half - 1] });
    }
    if (m.extra && !(m.shootout && m.shootout.active)) {
      m.extraLeft -= dt;
      if (m.extraLeft <= -m.extra * 0.5) { endHalf(m); return; }
    }

    updateControl(m);
    for (var ci = 0; ci < m.players.length; ci++) {
      var cpi = m.players[ci];
      if (cpi.cardShow) { cpi.cardShow.t -= dt; if (cpi.cardShow.t <= 0) cpi.cardShow = null; }
      if (cpi.celeb) { cpi.celeb.t -= dt; if (cpi.celeb.t <= 0) cpi.celeb = null; }
      if (m.tackleCd) m.tackleCd = Math.max(0, m.tackleCd - dt);
    }
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      p.touchLock = Math.max(0, p.touchLock - dt);
      p.shield = Math.max(0, (p.shield || 0) - dt);
      p.trick = Math.max(0, (p.trick || 0) - dt);
      p.feintCd = Math.max(0, (p.feintCd || 0) - dt);
      p.trickCd = Math.max(0, (p.trickCd || 0) - dt);
      p.tricked = Math.max(0, (p.tricked || 0) - dt);
      p.slide = Math.max(0, p.slide - dt);
      p.dive = Math.max(0, p.dive - dt);
      /* item 10: a controlled player is driven by the thumb, so with no human in the match
         nobody is controlled and every player thinks for himself */
      if (m.human && p === m.ctrl) controlledMove(m, p, dt);
      else if (m.ball.owner === p) carrierMove(m, p, dt);
      else if (p.blockT > 0) blockMove(m, p, dt);
      else aiMove(m, p, dt, 1);
    }

    ballStep(m, dt);
    possessionStep(m, dt);
    checkRules(m, dt);

    /* possession is a share of the time in play, not a share of the moments someone happened to
       be holding the ball: a loose ball still belongs to the side that last touched it, so the
       two counts always add up to the match and a clean 100 to 0 cannot come from dropped frames */
    if (m.poss >= 0) m.stats.possFrames[m.poss] += dt;
    else if (m.ball.lastTeam === 0 || m.ball.lastTeam === 1) m.stats.possFrames[m.ball.lastTeam] += dt;
  };

  function endHalf(m) {
    if (m.shootout && m.shootout.active) return;
    var level = m.score[0] === m.score[1];
    /* item 15: a knockout tie is never decided by a draw. Level after ninety means
       extra time, level after extra time means penalties - never "خرجت" on a draw. */
    if (m.half === 1 || m.half === 3) {
      m.state = 'halftime'; m.timer = 2.4;
      m.onEvent('halftime', { score: m.score.slice(), etBreak: m.half === 3 });
      return;
    }
    if (m.half === 2 && m.knockout && level) {
      m.et = true;
      m.etHalfLen = Math.max(20, Math.round(m.halfLen * 0.5));
      m.state = 'halftime'; m.timer = 2.4;
      m.onEvent('halftime', { score: m.score.slice(), extraTime: true });
      return;
    }
    if (m.half === 4 && m.knockout && level) { startShootout(m); return; }
    endMatch(m);
  }

  /* ---------------- penalties ---------------- */
  /* A shootout is the same penalty kick, taken five times each and then in sudden death,
     with its own tally. The ball flies on the engine's own physics and the keeper dives
     exactly as he does in a penalty; only the rules underneath are replaced. */
  function startShootout(m) {
    m.shootout = { active: true, me: 0, opp: 0, kicks: [], turn: 0, taken: [0, 0],
                   flight: false, flightT: 0, lastGoal: false, done: false, winner: null, note: '' };
    /* the whistle that ends extra time leaves stoppage time on the clock; if it stays set
       the play branch ends the half again every frame and the shootout never advances */
    m.extra = 0; m.extraLeft = 0;
    m.state = 'shootout';
    m.onEvent('shootout', {});
    shootoutKick(m);
  }
  FB.startShootout = startShootout;

  function shootoutSide(m) { return m.shootout.turn === 0 ? m.userTeam : 1 - m.userTeam; }

  function shootoutKick(m) {
    var so = m.shootout;
    so.flight = false; so.flightT = 0; so.lastGoal = false;
    var team = shootoutSide(m);
    var goalY = m.teams[team].attackY * (m.pitch.l / 2);
    startPenalty(m, team, goalY);
    m.pen.shootout = true;
  }

  /* the rules of a shootout, in place of checkRules while one is on: a goal, a save,
     or the kick is over. No rebounds, no restarts, no clock. */
  function shootoutRules(m, dt) {
    var so = m.shootout, b = m.ball, P = m.pitch;
    if (!so.active || so.done) return;
    if (!so.flight) {
      if (!m.pen) { so.flight = true; so.flightT = 0; }
      return;
    }
    so.flightT += dt;
    var keeper = null, i;
    for (i = 0; i < m.players.length; i++) if (m.players[i].isGK && m.players[i].team !== shootoutSide(m)) keeper = m.players[i];
    var inMouth = Math.abs(b.x) < P.goalW / 2 - 0.05;
    var overLine = Math.abs(b.y) > P.l / 2 + 0.05;
    if (overLine && inMouth && b.z < 2.44) { so.lastGoal = true; shootoutResolve(m, true); return; }
    if (b.owner && b.owner.isGK && b.owner.team !== shootoutSide(m)) { shootoutResolve(m, false); return; }
    if (overLine || Math.abs(b.x) > P.w / 2 + 0.5) { shootoutResolve(m, false); return; }
    if (so.flightT > 1.8) shootoutResolve(m, false);
  }

  function shootoutResolve(m, scored) {
    var so = m.shootout, team = shootoutSide(m);
    var side = team === m.userTeam ? 0 : 1;
    if (scored) { if (side === 0) so.me++; else so.opp++; }
    so.taken[side]++;
    so.kicks.push({ side: side, scored: !!scored, me: so.me, opp: so.opp });
    if (FB.Audio) { if (scored && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.8); if (FB.Audio.whistle) FB.Audio.whistle(); }
    m.onEvent('penskick', { side: side, scored: !!scored, me: so.me, opp: so.opp,
                            taken: so.taken.slice(), sudden: so.taken[0] > 5 || so.taken[1] > 5 });
    /* decided: five each, and after that any lead once both have taken the same number */
    var a = so.taken[0], b2 = so.taken[1];
    var done = false;
    if (a >= 5 && b2 >= 5 && so.me !== so.opp) done = true;
    else if (a > 5 || b2 > 5) { if (Math.abs(a - b2) <= 1 && so.me !== so.opp && a === b2) done = true; }
    else {
      var leftA = 5 - a, leftB = 5 - b2;
      if (so.me > so.opp + leftB || so.opp > so.me + leftA) done = true;
    }
    if (done) {
      so.done = true;
      so.winner = so.me > so.opp ? m.userTeam : 1 - m.userTeam;
      m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.owner = null; m.ball.z = 0;
      m.state = 'shootout';
      m.onEvent('shootoutDone', { me: so.me, opp: so.opp, won: so.winner === m.userTeam });
      endMatch(m);
      return;
    }
    so.turn = 1 - so.turn;
    shootoutKick(m);
  }

  function endMatch(m) {
    m.state = 'ended'; m.done = true;
    m.ball.owner = null;
    var lineups = [[], []];
    for (var li = 0; li < m.players.length; li++) {
      var lp = m.players[li];
      // item 11: what each man did, so the full-time screen can rate him and pick a man of the match
      lineups[lp.team].push({ num: lp.num, name: lp.name, role: lp.role, off: !!lp.off, card: lp.off ? 'red' : null,
        g: lp.nGoal || 0, sh: lp.nShot || 0, pa: lp.nPass || 0, tk: lp.nTackle || 0, sv: lp.nSave || 0 });
    }
    lineups[0].sort(function (a, b) { return a.num - b.num; });
    lineups[1].sort(function (a, b) { return a.num - b.num; });
    m.result = {
      score: m.score.slice(), stats: m.stats, halfLen: m.halfLen,
      scorers: m.scorers.slice(), lineups: lineups,
      et: !!m.et,
      pens: m.shootout && m.shootout.done
        ? { me: m.shootout.me, opp: m.shootout.opp, won: m.shootout.winner === m.userTeam,
            kicks: m.shootout.kicks.slice() }
        : null
    };
    m.onEvent('fulltime', m.result);
  }
  FB.endMatch = endMatch;

  /* ---------------- the trophy ----------------
     Winning used to be an eight-second card over a frozen pitch. This is the pitch itself:
     the winners gather round a podium at the centre circle, the captain lifts the cup, the
     losers are off the field, and the ground does the wave. It runs after the whistle, so it
     cannot touch the match. */
  FB.startCeremony = function (m, team) {
    if (!m || m.ceremony) return;
    var P = m.pitch, i, p;
    m.ceremony = { team: team, t: 0, confetti: [] };
    m.state = 'ceremony';
    m.paused = false;
    m.ball.owner = null; m.ball.x = 0; m.ball.y = 0;
    m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.z = 0;
    var wi = 0;
    for (i = 0; i < m.players.length; i++) {
      p = m.players[i];
      p.vx = 0; p.vy = 0; p.slide = 0; p.dive = 0;
      if (p.team === team) {
        var ang = -Math.PI / 2 + (wi - 5) * 0.27;
        var rad = 8.5 + (wi % 2) * 1.5;
        p.x = Math.cos(ang) * rad;
        p.y = Math.sin(ang) * rad + 5.5;
        p.dir = -Math.PI / 2;
        p.celeb = { type: (wi === 0 || wi === 2) ? 'arms' : 'jump' };
        wi++;
      } else {
        // off the field and out of shot: this is the winners' minute
        p.x = -P.w / 2 - 6 - (i % 5);
        p.y = -P.l / 2 - 4 - (i % 4);
        p.celeb = null;
      }
    }
    m.captain = null;
    for (i = 0; i < m.players.length; i++) {
      if (m.players[i].team === team && !m.players[i].isGK) { m.captain = m.players[i]; break; }
    }
    if (m.captain) { m.captain.x = 0; m.captain.y = 2.4; m.captain.dir = -Math.PI / 2; m.captain.celeb = { type: 'arms' }; }
    for (i = 0; i < 90; i++) {
      m.ceremony.confetti.push({ x: (RNG() - 0.5) * 46, y: (RNG() - 0.5) * 34,
        v: 1.2 + RNG() * 2.4, ph: RNG() * 6.28,
        c: ['#F2C300', '#E63946', '#2BE3C4', '#FFFFFF', '#1E7FC2'][i % 5] });
    }
    if (m.onEvent) m.onEvent('ceremony', { team: team });
  };

  /* item 7: the sending-off in one place. The foul path calls this and so does the test
     harness, so what is proven is the code that actually runs in a match. He leaves the
     pitch, his side closes ranks, and if he was yours you take the next man. */
  function sendOff(m, q) {
    q.off = true; q.slide = 0; q.dive = 0; q.vx = q.vy = 0;
    q.cardShow = { color: 'red', t: 2.6 };
    m.onEvent('card', { team: q.team, player: q, color: 'red' });
    if (m.ball.owner === q) { m.ball.owner = null; m.ball.vx = m.ball.vy = 0; }
    reshape(m, q.team);
    if (m.ctrl === q) switchPlayer(m, q);
    if (m.ctrl === q) m.ctrl = null;
  }
  FB.sendOff = sendOff;

  /* ------------------------------------------------------------------ */
  function updateFx(m, dt) {
    for (var i = m.fx.length - 1; i >= 0; i--) {
      var f = m.fx[i];
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.vx *= 0.92; f.vy *= 0.92;
      f.life -= dt;
      if (f.life <= 0) m.fx.splice(i, 1);
    }
  }
  function puff(m, x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var a = RNG() * Math.PI * 2, s = rand(0.6, 2.6);
      m.fx.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.25, 0.6), max: 0.6, c: color || 'rgba(226,239,206,' });
    }
  }
  FB.puff = puff;

  /* ==================================================================
     Part 2/3 — input, movement, ball, kicks, keeper
     ================================================================== */
  FB.input = { x: 0, y: 0, sprint: false, pass: false, tackle: false, cross: false,
               crossHeld: false, crossFire: false, crossLow: false,
               shootHeld: false, shootPress: false, trick: false };

  function angLerp(a, b, t) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  function updateControl(m) {
    var b = m.ball;
    /* item 10: the control only belongs to a man when there is a human playing. Without one
       (AI against AI, and the tester's per-difficulty matches) every player thinks for himself,
       otherwise the side on the ball stands still and its numbers read as zero. */
    if (m.human && b.owner && b.owner.team === 0) { m.ctrl = b.owner; m.ctrlLock = 0; return; }
    // the opponent has it: you defend with the man nearest the ball without pressing
    // anything. Not while your thumb is on the stick, and never twice in one second.
    var steering = !!(FB.input && Math.hypot(FB.input.x || 0, FB.input.y || 0) > 0.2);
    var autoMode = m.autoSwitch || 'full';
    if (b.owner && b.owner.team === 1 && m.human && autoMode !== 'off') {
      var now = m.clock || 0;
      if (!m._autoAt || now - m._autoAt > 1.0) {
        var nb = null, nd = 1e9, ii;
        for (ii = 0; ii < m.players.length; ii++) {
          var qq = m.players[ii];
          if (qq.team !== 0) continue;
          var dd = Math.hypot(qq.x - b.owner.x, qq.y - b.owner.y) + (qq.isGK ? 20 : 0);
          if (dd < nd) { nd = dd; nb = qq; }
        }
        /* semi: he only takes over when the ball is inside his reach, so the man you picked stays yours */
        var reach = autoMode === 'semi' ? 8 + (m.switchSens == null ? 0.5 : m.switchSens) * 18 : 1e9;
        if (nb && nd < reach && nb !== m.ctrl && !(steering && m.ctrl)) {
          m.ctrl = nb; m._autoAt = now; m.ctrlLock = 0; m.ctrlHold = 0;
          return;
        }
      }
    }
    // the player you picked by hand stays yours for a moment
    if (m.ctrlLock > 0) {
      m.ctrlLock -= 1 / 60;
      if (m.ctrl && m.ctrl.team === 0 && !m.ctrl.isGK) return;
    }
    // otherwise the closest of my outfield players to the ball
    var best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (p.team !== 0) continue;
      var d = Math.hypot(p.x - b.x, p.y - b.y);
      if (p.isGK) d += 14;
      if (d < bd) { bd = d; best = p; }
    }
    // a thumb on the stick keeps the man it is driving, and the automatic switch
    // never fires twice inside one second
    if (m.human && steering && m.ctrl && m.ctrl.team === 0 && !m.ctrl.isGK) return;
    if (m.human && m._autoAt && (m.clock || 0) - m._autoAt <= 1.0 && m.ctrl && m.ctrl.team === 0 && !m.ctrl.isGK) return;
    // hysteresis: stay on the current player unless another is clearly closer
    if (m.ctrl && m.ctrl.team === 0 && !m.ctrl.isGK && best && best !== m.ctrl) {
      var dc = Math.hypot(m.ctrl.x - b.x, m.ctrl.y - b.y);
      if (dc < bd + 3.5 && (m.ctrlHold || 0) > 0) { m.ctrlHold -= 1 / 60; return; }
    }
    if (best !== m.ctrl) { m.ctrlHold = 0.45; if (m.human) m._autoAt = m.clock || 0; }
    m.ctrl = best;
  }

  /* the closest outfield teammate to the loose ball */
  function nearestMine(m, not) {
    var b = m.ball, best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== 0 || q.isGK || q.off) continue;
      var d = Math.hypot(q.x - b.x, q.y - b.y);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  /* cycle the controlled player to the next teammate nearest the ball */
  function switchPlayer(m, cur) {
    var b = m.ball, list = [], i;
    for (i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== 0 || q.isGK || q.off) continue;   // a sent-off man is never selectable
      list.push({ p: q, d: Math.hypot(q.x - b.x, q.y - b.y) });
    }
    if (!list.length) return;
    list.sort(function (a, c) { return a.d - c.d; });
    // one press takes the man nearest the ball; pressing again cycles on from him
    var next = (cur === list[0].p && list.length > 1) ? list[1].p : list[0].p;
    m.ctrl = next; m.ctrlLock = 0.35; m.charge = 0;
    if (FB.Audio && FB.Audio.switchPlayer) FB.Audio.switchPlayer();
  }
  FB.switchPlayer = switchPlayer;

  /* a man down: the rest close ranks instead of leaving a hole where he stood */
  function reshape(m, team) {
    var club = m.teams[team] && m.teams[team].club;
    if (!club) return;
    var forms = FB.FORMATIONS[m.fmt === 7 ? 7 : 11] || FB.FORMATIONS[11];
    var slots = (forms[club.form] || forms[Object.keys(forms)[0]]).slice();
    var live = m.players.filter(function (p) { return p.team === team && !p.isGK && !p.off; });
    if (!live.length) return;
    slots.sort(function (a, b) { return a.y - b.y; });        // own half first
    live.sort(function (a, b) { return (a.slot ? a.slot.y : 0) - (b.slot ? b.slot.y : 0); });
    for (var i = 0; i < live.length; i++) {
      live[i].slot = slots[i] || slots[slots.length - 1];
      live[i].role = live[i].slot.r;
    }
  }
  FB.reshape = reshape;

  /* who needs to come off, and who is the best man on the bench for him */
  FB.suggestSub = function (m) {
    if (!m || !m.bench) return [];
    // a man who has been sent off is not on the pitch: never offer him as the one to take off
    var mine = m.players.filter(function (p) { return p.team === m.userTeam && !p.isGK && !p.off; });
    mine.sort(function (a, b) { return a.stamina - b.stamina; });
    var bench = m.bench[m.userTeam] || [], list = [], i, j;
    for (i = 0; i < mine.length && list.length < 3; i++) {
      var p = mine[i];
      if (p.stamina > 0.42) continue;
      var cand = null, bd = -1;
      for (j = 0; j < bench.length; j++) {
        var b = bench[j];
        if (!b.name || b.subbedOff) continue;
        var score = (b.role === p.role ? 2 : 0) + (b.speed || 5);
        if (score > bd) { bd = score; cand = b; }
      }
      if (!cand) continue;
      list.push({ out: p, into: cand, reason: p.stamina < 0.2 ? 'subWhy1' : 'subWhy2' });
    }
    return list;
  };

  FB.makeSub = function (m, outP, inP) {
    if (!m || !m.bench || !outP || !inP) return false;
    // item 19: three changes is the limit, enforced here and not only by the panel
    if (m.subsLeft && (m.subsLeft[m.userTeam] || 0) <= 0) return false;
    if (outP.subbedOff || inP.subbedOff) return false;   // already changed: no way back on
    var i = m.players.indexOf(outP);
    var bench = m.bench[m.userTeam] || [];
    var j = bench.indexOf(inP);
    if (i < 0 || j < 0) return false;
    inP.x = outP.x; inP.y = outP.y; inP.dir = outP.dir; inP.slot = outP.slot;
    inP.role = outP.role; inP.attackY = outP.attackY; inP.team = outP.team;
    inP.i = outP.i; inP.idx = outP.idx; inP.isBench = false;
    inP.stamina = 1; inP.vx = inP.vy = 0; inP.want = { x: outP.x, y: outP.y };
    m.players[i] = inP;
    bench[j] = outP; outP.isBench = true;
    // a change is final: the man who came off cannot come back on, so he is no bench option
    outP.subbedOff = true; inP.subbedOn = true;
    if (m.ctrl === outP) m.ctrl = inP;
    if (m.subsLeft) m.subsLeft[m.userTeam] = Math.max(0, (m.subsLeft[m.userTeam] || 0) - 1);
    // item 19: the change is an event like a goal or a card, so the commentary can name it
    m.onEvent('sub', { team: inP.team, out: outP, into: inP, left: m.subsLeft ? m.subsLeft[inP.team] : 0 });
    return true;
  };

  /* ---- the take-on: you beat your man with a decision, not with speed ----
     The ball is pushed past him on the side he is not covering, his own momentum is what
     decides which side that is, and the timing window is his distance: too far and there
     is nothing to beat, already in your feet and he has won it before you moved. */
  function tryTrick(m, p) {
    var b = m.ball;
    if (b.owner !== p || (p.trickCd || 0) > 0) return;
    p.trickCd = 0.8;
    var best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var o = m.players[i];
      if (o.team === p.team || o.off || o.isGK) continue;
      var dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
      if (d > 2.4 || d < 0.01) continue;
      var ahead = (dx * Math.cos(p.dir) + dy * Math.sin(p.dir)) / d;
      if (ahead < 0.2) continue;              // he is behind you: there is nothing to beat
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) { m.onEvent('trickEmpty', {}); return; }
    if (bd < 0.8) {                            // he was already on top of you
      takeBall(m, best);
      m.onEvent('trickLost', {});
      return;
    }
    var rx = Math.cos(p.dir), ry = Math.sin(p.dir);   // where you are facing
    var sx = -ry, sy = rx;                             // your right
    /* Which way to go is read from where he IS, not only from where he is running: a defender
       standing on your right is beaten on your left, whatever his feet are doing. His momentum
       only decides when he is square in front of you. */
    var latPos = (best.x - p.x) * sx + (best.y - p.y) * sy;
    var latVel = best.vx * sx + best.vy * sy;
    var side = Math.abs(latPos) > 0.35 ? (latPos > 0 ? -1 : 1) : (latVel > 0 ? -1 : 1);
    /* Measured before this change: the ball was kept 73.9% of the time but the defender ended
       up behind you only 37.3% of the time, at 1.46 m away. That is a shuffle, not a take-on.
       The ball now goes further past him and the body goes with it, so the move ends with the
       defender behind you rather than beside you. */
    /* A defender who is already moving into the side you are going to has shut that door,
       and going through it anyway is not a take-on, it is a giveaway. This is the difference
       between a move that works on anyone and a move that works on a defender who has been
       sold: the man who reads it keeps the ball. */
    var exx = sx * side, exy = sy * side;
    var cover = best.vx * exx + best.vy * exy;          // metres per second into the exit
    /* And a second man standing in the door shuts it whatever the first one is doing: beating
       one defender is a take-on, walking into two is a wall. */
    var second = 1e9;
    for (var si = 0; si < m.players.length; si++) {
      var so = m.players[si];
      if (so.team === p.team || so.off || so.isGK || so === best) continue;
      var sdx = so.x - p.x, sdy = so.y - p.y, sd = Math.hypot(sdx, sdy);
      if (sd < second) second = sd;
    }
    if (second < 2.95) {
      takeBall(m, best);
      best.tricked = 0; p.trick = 0;
      m.onEvent('trickLost', {});
      return;
    }
    if (bd < 2.0 && cover > 0.85) {
      takeBall(m, best);
      best.tricked = 0; p.trick = 0; p.trickCd = 0.8;
      m.onEvent('trickLost', {});
      return;
    }
    var push = 9.8 + Math.min(3.0, bd * 1.3);
    b.owner = null; b.last = p; b.lastTeam = p.team;
    b.vx = (rx * 0.72 + sx * side * 0.95) * push;
    b.vy = (ry * 0.72 + sy * side * 0.95) * push;
    b.z = 0; b.vz = 0; b.spin = 0; b.shotInfo = null;
    p.x += sx * side * 0.72; p.y += sy * side * 0.72;  // the body goes with the ball
    p.vx = (rx * 0.55 + sx * side * 0.95) * 4.6; p.vy = (ry * 0.55 + sy * side * 0.95) * 4.6;
    p.trick = 0.24; p.touchLock = 0.12;   // he has to go and get it: that is the take-on
    best.tricked = 0.62; best.touchLock = 0.62;         // sold: he cannot turn in time
    m.stats.tricks[p.team] = (m.stats.tricks[p.team] || 0) + 1;
    puff(m, b.x, b.y, 4);
    m.onEvent('trick', { team: p.team, num: p.num });
  }
  /* The feint is the same button as the take-on, and the difference is speed: running at a
     defender is a take-on, standing still with the ball is a feint. A feint is not a dodge you
     can always use - it is a bet that he is coming. If he is coming, he goes past you and the
     ball goes the other way. If he is set, he keeps you, you have stopped the ball for nothing,
     and if he is close enough he takes it. That is the decision the button buys. */
  function tryFeint(m, p) {
    var b = m.ball;
    if (b.owner !== p || (p.feintCd || 0) > 0) return;
    var sp = Math.hypot(p.vx, p.vy);
    if (sp > 2.6) return;                        // moving: that is a take-on, not a feint
    p.feintCd = 0.85;
    var best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var o = m.players[i];
      if (o.team === p.team || o.off || o.isGK) continue;
      var dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
      if (d > 3.4 || d < 0.01) continue;
      var ahead = (dx * Math.cos(p.dir) + dy * Math.sin(p.dir)) / d;
      if (ahead < 0.15) continue;
      if (d < bd) { bd = d; best = o; }
    }
    m.stats.feints = m.stats.feints || [0, 0, 0, 0];
    if (!best) { m.onEvent('feintEmpty', {}); return; }
    var ux = p.x - best.x, uy = p.y - best.y, un = Math.hypot(ux, uy) || 1;
    ux /= un; uy /= un;
    /* is he coming, or is he set? closing speed into me is the whole read */
    var commit = best.vx * ux + best.vy * uy;
    var rx = Math.cos(p.dir), ry = Math.sin(p.dir);
    var sx = -ry, sy = rx;
    var latPos = (best.x - p.x) * sx + (best.y - p.y) * sy;
    var side = latPos > 0 ? -1 : 1;
    if (commit > 2.0) {
      // sold: he is already travelling, so the ball goes where he came from
      b.x += sx * side * 0.85; b.y += sy * side * 0.85;
      p.x += sx * side * 0.55; p.y += sy * side * 0.55;
      best.tricked = 0.75; best.touchLock = 0.75;
      p.touchLock = 0.10;
      m.stats.feints[0]++;
      m.onEvent('feint', { team: p.team });
      return;
    }
    // he holds: the move costs you the stride, and a man on top of you takes the ball
    p.touchLock = 0.30;
    m.stats.feints[1]++;
    if (bd < 1.3) { takeBall(m, best); m.onEvent('feintLost', { team: p.team }); }
    else m.onEvent('feintHeld', { team: p.team });
  }
  FB.tryTrick = tryTrick;
  FB.tryFeint = tryFeint;

  function controlledMove(m, p, dt) {
    if (p.off) return;
    var inp = FB.input;
    var jx = inp.x, jy = inp.y;
    var mag = Math.hypot(jx, jy);
    /* item 14: a charged shot has to fire even when the stick is neutral - standing still
       and releasing the shoot button is how most shots are taken on a phone */
    if (mag < 0.08 && !inp.pass && !inp.liftPass && !inp.tackle && !inp.shootHeld && !inp.shootPress &&
        !inp.cross && !inp.crossFire && !inp.crossHeld && !inp.trick && (m.charge || 0) <= 0.05) {
      // keys up: he brakes with his own momentum and stays under your control. He is
      // never handed to the AI, so letting go stops him instead of running him on.
      moveTo(m, p, p.x, p.y, dt, false, 0);
      return;
    }
    // analog stick: how far you push is how fast you run. A light push walks the
    // ball, a full push is top speed, and the curve is shallow at the top so the
    // last part of the ring still gives finer control.
    // analog: how far the stick is pushed is how fast he runs, not a switch at 20%
    var push = Math.min(1, mag);
    var sprint = inp.sprint && push > 0.5;   /* stamina is a read-out now, not a gate */
    if (push > 0.08) moveTo(m, p, p.x + jx * 8, p.y + jy * 8, dt, sprint, push);
    else moveTo(m, p, p.x, p.y, dt, false, 0);
    // with the stick neutral a pass still goes where you are facing, not wherever
    // the scoring likes best: predictable beats clever
    var ax = jx, ay = jy;
    if (Math.hypot(ax, ay) < 0.25) { ax = Math.cos(p.dir) * 0.7; ay = Math.sin(p.dir) * 0.7; }

    if (inp.pass) {
      inp.pass = false;
      var owned = m.ball.owner;
      if (owned === p) doPass(m, p, ax, ay, false);
      else if (!owned && Math.hypot(p.x - m.ball.x, p.y - m.ball.y) < 2.2) takeBall(m, p);
      else if (owned && owned.team !== 0) switchPlayer(m, p);   // defending: pick the next man
      else if (!owned && nearestMine(m, p) !== p) switchPlayer(m, p);
      else m.passBuf = 0.35;   // pressed a touch early: fire the pass as soon as the ball arrives
    }
    if (inp.liftPass) {
      inp.liftPass = false;
      var ownedL = m.ball.owner;
      if (ownedL === p) doPass(m, p, ax, ay, true, true);
      else if (!ownedL && Math.hypot(p.x - m.ball.x, p.y - m.ball.y) < 2.2) takeBall(m, p);
    }
    if ((m.passBuf || 0) > 0) {
      m.passBuf -= dt;
      if (m.ball.owner === p) { m.passBuf = 0; doPass(m, p, ax, ay, false); }
    }
    if (inp.trick) {
      inp.trick = false;
      if (Math.hypot(p.vx, p.vy) < 2.6) tryFeint(m, p);
      else tryTrick(m, p);
    }
    if (inp.tackle) {
      inp.tackle = false;
      // same button does two jobs: through ball on the ball, slide tackle without it
      if (m.ball.owner === p) doPass(m, p, ax, ay, true);
      else startSlide(m, p);
    }

    if (inp.crossFire) {
      /* item 14: the cross fires on release, so a tap is the low driven one and a hold
         is the floated one - the same button, two balls, like a modern football game */
      inp.crossFire = false;
      var lowCross = !!inp.crossLow;
      inp.crossLow = false;
      if (m.ball.owner === p) doCross(m, p, ax, ay, lowCross);
      else if (!m.ball.owner && Math.hypot(p.x - m.ball.x, p.y - m.ball.y) < 2.2) takeBall(m, p);
    }
    if (inp.cross) inp.cross = false;

    if (inp.shootPress) { inp.shootPress = false; m.charge = Math.max(m.charge || 0, 0.16); }
    if (m.ball.owner === p) {
      if (inp.shootHeld) m.charge = Math.min(1, (m.charge || 0) + dt * 1.25);
      else if ((m.charge || 0) > 0.05) { doShoot(m, p, Math.max(0.4, m.charge), jx); m.charge = 0; }
    } else if ((m.charge || 0) > 0) m.charge = 0;
  }

  function moveTo(m, p, tx, ty, dt, sprint, speedScale) {
    if (p.slide > 0) {
      p.vx *= (1 - 2.1 * dt); p.vy *= (1 - 2.1 * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
      clampPitch(m, p);
      return;
    }
    var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    var base = p.speed;   /* never slower for being tired: stamina no longer touches speed */
    var scale = speedScale == null ? 1 : speedScale;
    // sprint has to be felt: your man gets a real gear the AI cannot match, and pays for it
    var top = base * (sprint ? (p === m.ctrl ? 1.62 : 1.42) : 1) * scale;
    var desired = Math.min(top, d * 4.2);
    var nx = d > 0.001 ? dx / d : 0, ny = d > 0.001 ? dy / d : 0;
    // Split the current velocity into the part along the way we want to go and the
    // part across it. Speed along the line builds at the normal accel; the across
    // part is scrubbed off fast, which is what a turn is. Turning this way is
    // immediate without making the player a hovercraft or a train.
    var along2, latx = 0, laty = 0;
    if (p === m.ctrl) {
      // the stick asks for a direction and a speed; he gets there at a rate his own
      // attributes allow. He carries momentum into a turn, he cannot reverse inside one
      // frame, and letting go brakes him instead of zeroing his velocity.
      var curSp = Math.hypot(p.vx, p.vy);
      var wantDir = d > 0.001 ? Math.atan2(ny, nx) : p.dir;
      var curDir = curSp > 0.25 ? Math.atan2(p.vy, p.vx) : wantDir;
      var quick = p.role === 'ST' || p.role === 'RW' || p.role === 'LW' ||
                  p.role === 'RM' || p.role === 'LM';
      var baseTurn = quick ? 400 : (p.role === 'CB' ? 240 : 320);
      var turnMax = baseTurn * (1 - 0.45 * Math.min(1, curSp / (base * 1.55 || 1)));
      var dd2 = wantDir - curDir;
      while (dd2 > Math.PI) dd2 -= Math.PI * 2;
      while (dd2 < -Math.PI) dd2 += Math.PI * 2;
      var maxTurn = turnMax * Math.PI / 180 * dt;
      var nd = curDir + clamp(dd2, -maxTurn, maxTurn);
      var acc2 = (p.accel || 24) * 0.5;
      var sp2 = desired > curSp ? Math.min(desired, curSp + acc2 * dt)
                                : Math.max(desired, curSp - acc2 * 1.35 * dt);
      p.vx = Math.cos(nd) * sp2;
      p.vy = Math.sin(nd) * sp2;
      along2 = sp2;
      latx = 0; laty = 0;
    } else {
      var along = p.vx * nx + p.vy * ny;
      latx = p.vx - along * nx; laty = p.vy - along * ny;
      var grip = 1 - Math.min(1, dt * (p.isGK ? 8 : 13));
      latx *= grip; laty *= grip;
      var acc = p.accel;
      if (along < 0) {
        // still travelling against the way you now want to go: brake hard. This is
        // the half of a turn you actually feel, so it is quicker than speeding up.
        along2 = Math.min(0, along + acc * 2.6 * dt);
      } else {
        along2 = along + clamp(desired - along, -acc * dt, acc * dt);
      }
      p.vx = nx * along2 + latx;
      p.vy = ny * along2 + laty;
    }
    var sp = Math.hypot(p.vx, p.vy);
    if (sprint && sp > base * 1.02) p.stamina = Math.max(0.55, p.stamina - (p === m.ctrl ? 0.075 : 0.05) * dt);
    else if (sp < base * 0.55) p.stamina = Math.min(1, p.stamina + 0.020 * dt);
    else p.stamina = Math.min(1, p.stamina + 0.005 * dt);
    p.run = (p.run || 0) + sp * dt * 1.55;
    p.x += p.vx * dt; p.y += p.vy * dt;
    // bodies do not overlap: an opponent can press you, he cannot stand inside you.
    // Without this the chaser converged on the carrier's own position and looked
    // like he was parked on the shooter's toes.
    for (var bi = 0; bi < m.players.length; bi++) {
      var bo = m.players[bi];
      if (bo === p || bo.slide > 0) continue;
      var ox = p.x - bo.x, oy = p.y - bo.y, od = Math.hypot(ox, oy);
      if (od > 0.0001 && od < 0.95) {
        var push = (0.95 - od) * 0.5;
        p.x += (ox / od) * push; p.y += (oy / od) * push;
      }
    }
    clampPitch(m, p);
    if (sp > 0.35) p.dir = angLerp(p.dir, Math.atan2(p.vy, p.vx), Math.min(1, dt * 19));
  }

  FB.moveTo = moveTo;

  function clampPitch(m, p) {
    var P = m.pitch;
    p.x = clamp(p.x, -P.w / 2 - 2.6, P.w / 2 + 2.6);
    p.y = clamp(p.y, -P.l / 2 - 2.6, P.l / 2 + 2.6);
  }

  /* ---------------- ball ---------------- */
  function ballStep(m, dt) {
    var b = m.ball;
    if (b.owner) {
      var p = b.owner;
      var sp = Math.hypot(p.vx, p.vy);
      var limY = m.pitch.l / 2 - 0.5, limX = m.pitch.w / 2 - 0.4;
      /* The ball is pushed, not carried. Every few tenths of a second the man taps it ahead
         and it rolls on its own; his foot only shepherds it once it comes back within reach.
         That is the difference between dribbling and a ball welded to a boot. */
      b.tapT = (b.tapT || 0) - dt;
      if (!b.tap && sp > 0.8 && b.tapT <= 0) {
        b.tapT = clamp(0.52 - sp * 0.035, 0.22, 0.52);
        var push = 2.0 + sp * 0.85;
        b.vx = Math.cos(p.dir) * push + p.vx * 0.3;
        b.vy = Math.sin(p.dir) * push + p.vy * 0.3;
        b.tap = 1;
      }
      if (b.tap) {
        // the ball is live and rolling: it can run away from him, and anyone can reach it
        b.x += b.vx * dt; b.y += b.vy * dt;
        var spb = Math.hypot(b.vx, b.vy);
        var decb = 3.0 * dt + spb * 1.05 * dt;
        var fb = Math.max(0, spb - decb);
        if (spb > 0.0001) { b.vx = b.vx / spb * fb; b.vy = b.vy / spb * fb; }
        b.spin += spb * dt * 3.2;
        var gapb = Math.hypot(b.x - p.x, b.y - p.y);
        if (gapb < 0.6 || fb < 0.8) b.tap = 0;        // it has come back under his foot
        else if (gapb > 2.15) {                        // he overran it: it is loose
          b.owner = null; b.last = p; b.lastTeam = p.team; b.tap = 0;
        }
      } else {
        var ahead = 0.5 + sp * 0.05;
        var tx = p.x + Math.cos(p.dir) * ahead;
        var ty = p.y + Math.sin(p.dir) * ahead;
        if (ty > limY) ty = limY; else if (ty < -limY) ty = -limY;
        if (tx > limX) tx = limX; else if (tx < -limX) tx = -limX;
        var k = Math.min(1, dt * 8.5);
        b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
        b.vx = p.vx; b.vy = p.vy;
        b.spin += sp * dt * 2.4;
      }
      b.z = 0; b.vz = 0;
      if (b.x > limX) { b.x = limX; b.vx *= -0.4; }
      if (b.x < -limX) { b.x = -limX; b.vx *= -0.4; }
      if (b.y > limY) { b.y = limY; b.vy *= -0.4; }
      if (b.y < -limY) { b.y = -limY; b.vy *= -0.4; }
      return;
    }
    if (b.curve) {
      var cs = Math.hypot(b.vx, b.vy) || 1;
      b.vx += (b.vy / cs) * b.curve * dt;
      b.vy -= (b.vx / cs) * b.curve * dt;
      b.curve *= (1 - 1.1 * dt);
      if (Math.abs(b.curve) < 0.06) b.curve = 0;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.z > 0 || b.vz > 0) {
      b.vz -= 19 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        if (b.vz < -1.4) { b.vz = -b.vz * 0.5; puff(m, b.x, b.y, 3); if (FB.Audio && FB.Audio.bounce) FB.Audio.bounce(Math.min(1, -b.vz / 6)); }
        else b.vz = 0;
      }
    }
    var sp2 = Math.hypot(b.vx, b.vy);
    if (b.z <= 0.02) {
      var dec = 3.0 * dt + sp2 * 1.05 * dt;
      var f = Math.max(0, sp2 - dec);
      if (sp2 > 0.0001) { b.vx = b.vx / sp2 * f; b.vy = b.vy / sp2 * f; }
    } else {
      b.vx *= (1 - 0.10 * dt); b.vy *= (1 - 0.10 * dt);
    }
    b.spin += sp2 * dt * 3.2;
    if (sp2 > 36) { b.vx = b.vx / sp2 * 36; b.vy = b.vy / sp2 * 36; }
  }

  /* item 10: the offside line. At the moment the pass leaves the foot a man is offside when he
     is in the opponents' half, ahead of the ball, and beyond the second-last defender. */
  function isOffside(m, p, q) {
    var dir = p.attackY, ys = [], i, o;
    if (!dir) return false;
    for (i = 0; i < m.players.length; i++) {
      o = m.players[i];
      if (o.team === p.team || o.off) continue;
      ys.push(o.y * dir);
    }
    if (!ys.length) return false;
    ys.sort(function (a, b) { return b - a; });
    var line = ys.length > 1 ? ys[1] : ys[0];
    var ry = q.y * dir, by = m.ball.y * dir;
    return ry > Math.max(line, by) + 0.6 && ry > 0.5;
  }
  function offsideCall(m, p) {
    m.offsideFlag = null;
    if (!m.stats.off) m.stats.off = [0, 0];
    m.stats.off[p.team]++;
    m.onEvent('offside', { team: p.team, player: p });
    restartAt(m, 'freeKick', 1 - p.team, p.x, p.y);
  }
  FB.isOffside = isOffside;

  function takeBall(m, p) {
    if (m.offsideFlag === p) { offsideCall(m, p); return; }
    if (m.offsideFlag) m.offsideFlag = null;   // someone else got there first: play on
    var b = m.ball;
    m.passTo = null;
    p.shield = 0.55;
    b.owner = p; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
    b.last = p; b.lastTeam = p.team;
    b.shotInfo = null; b.curve = 0; b._kc = 0;
    m.poss = p.team;
    p.touchLock = 0.05;
  }
  FB.takeBall = takeBall;

  /* your side takes the ball off them: the commentator notices, but not every single time */
  function wonIt(m, p) {
    if (p.team !== m.userTeam || (m.tackleCd || 0) > 0) return;
    m.tackleCd = 7;
    m.onEvent('tackle', { team: p.team });
  }

  /* the controlled man is quicker to the ball only while the human is actually driving him */
  function humanDriven(m, p) {
    return !!(p && p === m.ctrl && m.human && FB.input &&
      (Math.hypot(FB.input.x || 0, FB.input.y || 0) > 0.2 || FB.input.tackle));
  }

  function possessionStep(m, dt) {
    var b = m.ball, P = m.pitch, i, p;
    if (b.owner) {
      var o = b.owner;
      if (Math.hypot(o.x - b.x, o.y - b.y) > 2.6) { b.owner = null; b.last = o; b.lastTeam = o.team; return; }
      for (i = 0; i < m.players.length; i++) {
        p = m.players[i];
        if (p.team === o.team || p.touchLock > 0 || p.off || p.tricked > 0) continue;
        var d = Math.hypot(p.x - b.x, p.y - b.y);
        var reach = p.isGK
          ? (m.tuned ? (1.7 + (p.dive > 0 ? 1.25 : 0)) * (0.85 + 0.3 * qOf(p, 'gk')) : 1.7)
          : (p.slide > 0 ? 1.65 : (humanDriven(m, p) ? 2.0 : 1.15));
        if (d > reach) continue;
        if (p.slide > 0 && p.slide < 0.34) {
          // a slide that reaches the ball from the front wins it cleanly: timing, not luck
          var fr = Math.cos(p.dir) * (b.x - p.x) + Math.sin(p.dir) * (b.y - p.y);
          if (fr > 0.15 && RNG() < 0.9) {
            b.owner = null; b.last = p; b.lastTeam = p.team;
            b.vx = Math.cos(p.dir) * 7; b.vy = Math.sin(p.dir) * 7; b.vz = 0;
            o.touchLock = 0.4; p.touchLock = 0; m.poss = p.team;
            puff(m, b.x, b.y, 5); m.stats.tackles[p.team]++;
            if (FB.Audio && FB.Audio.thud) FB.Audio.thud();
            if (FB.Audio && FB.Audio.slide) FB.Audio.slide();
            wonIt(m, p);
            return;
          }
        }
        if (o.shield > 0) continue;
        var facing = Math.cos(p.dir) * (b.x - p.x) + Math.sin(p.dir) * (b.y - p.y);
        // your man wins it more often than the AI does: pressing tackle should feel like it works
        // the human's man wins it more often only while the human is actually driving him;
        // a stationary ctrl player is no better than anyone else, and the away side is not
        // handicapped just because its challengers are never the controlled man
        var driven = humanDriven(m, p);
        var rate = p.isGK ? 2.4 : (p.slide > 0 ? 2.6 : (facing > 0 ? (driven ? 2.7 : 0.75) : (driven ? 1.3 : 0.22)));
        /* the duel is where quality is felt, and it is felt as a difference: two good
           sides cancel out and the game opens up the way it always did, while a good
           tackler against a poor carrier tilts the other way */
        if (m.tuned) {
          if (p.isGK) rate *= (0.6 + 0.8 * qOf(p, 'gk'));
          else rate *= clamp(1 + TUNE.duel * (qOf(p, 'tackle') - qOf(o, 'control')), 0.3, 2.4);
        }
        /* A defender arriving at speed used to run straight past the man on the ball, so the
           feint was a margin on top of a move that already worked on its own. A man who
           arrives at speed now challenges, and if he does not win it he checks his run
           instead of overrunning: the feint becomes the way past him, not a bonus. */
        var clCar = b.owner, clD = 99, clV = 0;
        if (clCar) {
          var clx = clCar.x - p.x, cly = clCar.y - p.y;
          clD = Math.hypot(clx, cly) || 1;
          clV = (p.vx * clx + p.vy * cly) / clD;
          if (clV > 2.2 && clD < 1.5) rate += 2.6;
        }
        if (RNG() < rate * dt) {
          if (p.slide > 0) { b.owner = null; b.vx = Math.cos(p.dir) * 6; b.vy = Math.sin(p.dir) * 6; b.last = p; b.lastTeam = p.team; puff(m, b.x, b.y, 4); }
          else { takeBall(m, p); wonIt(m, p); }
          return;
        }
        if (clV > 2.2 && clD < 1.5) { p.vx *= 0.5; p.vy *= 0.5; }   // he checks the run, he does not fly past
      }
      return;
    }
    var best = null, bd = 1e9;
    var bspd = Math.hypot(b.vx, b.vy);
    for (i = 0; i < m.players.length; i++) {
      p = m.players[i];
      if (p.touchLock > 0 || p.off) continue;
      // a ball flying above a man's head is over him, not his to touch - unless he jumped
      if (b.z > 2.2 + (p.hopH || 0) * 1.35) continue;
      var dd = Math.hypot(p.x - b.x, p.y - b.y);
      var rr = p.controlR * (b.z > 1.05 ? 1.15 : 1) * (p.slide > 0 ? 1.2 : 1) * (p.dive > 0 ? 1.75 : 1) * (humanDriven(m, p) ? 1.14 : 1);
      // a struck ball is only ever touched by a body, not caught in a control zone:
      // without this, a shot passing a body's width from any defender was vacuumed
      // up the frame it entered his radius, whatever its speed
      if (!p.isGK && bspd > 13 && b.shotInfo && b.shotInfo.team !== p.team) rr = Math.min(rr, 0.85);
      if (dd < rr && dd < bd) { bd = dd; best = p; }
    }
    if (!best) return;
    var speed = bspd;
    var shot = b.shotInfo;
    if (best.isGK && speed > 7 && b.vy * (-best.attackY) > 2 &&
        shot && shot.team !== best.team && shot.atGoal) {
      var skill = m.diff.gk;
      if (RNG() < 0.50 + skill * 0.48) {
        m.stats.saves[best.team]++;
        if (best.player) best.player.nSave = (best.player.nSave || 0) + 1;
        m.onEvent('save', { team: best.team, player: best });
        if (FB.Audio && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.35);
        if (!shot.counted) { m.stats.onTarget[shot.team]++; shot.counted = true; }
        if (shot.by) b.lastShot = shot.by;   // the man who struck it stays with the ball through the touch
        b.shotInfo = null;
        if (speed < 15) { takeBall(m, best); return; }
        best.touchLock = 0.5;
        var away = best.x === 0 ? (RNG() < 0.5 ? -1 : 1) : Math.sign(b.x || 1);
        if (RNG() < 0.42) {
          // fingertips: the ball is tipped over the bar and behind for a corner
          b.vx = away * speed * 0.16;
          b.vy = -best.attackY * speed * 1.1;
          b.vz = 7; b.z = 1.2;
        } else {
          b.vx = away * speed * 0.35; b.vy = (RNG() < 0.5 ? 1 : -1) * speed * 0.25;
          b.vz = 2.5; b.z = 0.2;
        }
        b.last = best; b.lastTeam = best.team;
        puff(m, b.x, b.y, 5);
        return;
      }
      // beaten: the ball goes past the keeper
      best.touchLock = 0.4;
      return;
    }
    // a defender throws himself in front of a shot: the block can skid behind for a corner
    if (!best.isGK && shot && shot.team !== best.team && speed > 13) {
      if (RNG() < 0.45) {
        // he got his body in the way: the ball ricochets back off him
        var backY = -best.attackY * Math.max(8, speed * 0.55);
        b.vx = (RNG() - 0.5) * 4;
        b.vy = backY;
        b.vz = 3.2; b.z = 1.1;
        b.last = best; b.lastTeam = best.team;
        if (b.shotInfo && b.shotInfo.by) b.lastShot = b.shotInfo.by;
        b.shotInfo = null;
        best.touchLock = 0.4;
        m.stats.tackles[best.team]++;
        m.onEvent('block', { team: best.team });
        puff(m, b.x, b.y, 5);
        if (FB.Audio && FB.Audio.thud) FB.Audio.thud();
        return;
      }
      // beaten by the pace of it: the ball carries on past him
      best.touchLock = 0.35;
      return;
    }
    if (!best.isGK && speed > 5.5 && b.z < 1.2) {
      /* A hard ball is not glued to the foot: the first touch kills most of the pace and
         sometimes fails to kill it. The threshold used to sit at 16 m/s, which is faster than
         most passes in this game travel, so almost every reception was a clean trap. It now
         starts where passes actually arrive, and the man's own control decides the rest:
         the one you are driving traps better than a stranger, and a better passer traps
         better than a worse one. */
      var skillT = (best === m.ctrl && m.human) ? 0.86 : (0.6 + (m.diff.pass || 0.7) * 0.3);
      /* how often a first touch is heavy: measured receptions in this game run 52 under 6 m/s,
         25 at 6-11, 10 at 11-18 and 3 over 18 in a half. A rule that only looks above 11 can
         never produce more than 13 a half, so the chance now rises with the pace from 5.5 m/s
         and the man's control decides the multiplier. */
      var chance = clamp((speed - 5.5) / 21, 0, 0.46) * (0.75 + (1 - skillT) * 1.6) * (humanDriven(m, best) ? 0.88 : 1);
      if (RNG() < chance) {
        var keep2 = 0.34 + (1 - Math.min(1, (speed - 9) / 16)) * 0.2;
        b.vx *= keep2; b.vy *= keep2;
        b.last = best; b.lastTeam = best.team;
        best.touchLock = 0.26; m.poss = best.team;
        if (!m.stats.firstTouch) m.stats.firstTouch = [0, 0];
        m.stats.firstTouch[best.team]++;
        puff(m, b.x, b.y, 3);
        if (FB.Audio && FB.Audio.thud) FB.Audio.thud();
        return;
      }
    }
    // a ball in the air is headed, not trapped on the chest
    if (!best.isGK && b.z > 1.05) {
      headerBall(m, best, speed);
      return;
    }
    takeBall(m, best);
  }

  /* ---------------- heading ---------------- */
  function headerBall(m, p, speed) {
    var P = m.pitch, b = m.ball;
    var goalY = p.attackY * (P.l / 2);
    var dGoal = Math.hypot(p.x, goalY - p.y);
    var a, spd, loft;
    if (dGoal < 19 && RNG() < (m.tuned ? TUNE.headRate : 0.78)) {
      var err = (p === m.ctrl ? 0.13 : 0.2) * (m.tuned ? TUNE.headErr * (1.6 - 0.9 * qOf(p, 'shoot')) : 1);
      var gx = rand(-1, 1) * P.goalW * 0.42;
      a = Math.atan2(goalY - b.y, gx - b.x) + rand(-1, 1) * err;
      spd = 12 + rand(0, 6) + Math.min(6, speed * 0.15);
      loft = 0.5;
      m.stats.shots[p.team]++;
      p.nShot = (p.nShot || 0) + 1;
      m.ball.shotInfo = { team: p.team, atGoal: true, counted: false, by: p, from: { x: m.ball.x, y: m.ball.y } };
      if (FB.Audio && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.4);
    } else {
      var tgt = bestTarget(m, p, 0, 0, false).target;
      if (tgt) {
        a = Math.atan2(tgt.y - b.y, tgt.x - b.x) + rand(-0.18, 0.18);
        spd = clamp(Math.hypot(tgt.x - b.x, tgt.y - b.y) * 1.2 + 6, 10, 22);
      } else {
        a = p.attackY > 0 ? Math.PI / 2 : -Math.PI / 2;
        spd = 16;
      }
      loft = 2.6;
    }
    m.stats.headers[p.team]++;
    b.owner = null;
    b.vx = Math.cos(a) * spd; b.vy = Math.sin(a) * spd;
    b.vz = loft; b.z = Math.max(b.z, 1.35);
    b.curve = 0;
    b.last = p; b.lastTeam = p.team;
    p.touchLock = 0.4;
    m.poss = p.team;
    if (FB.Audio && FB.Audio.head) FB.Audio.head();
  }
  FB.headerBall = headerBall;

  /* ---------------- kicks ---------------- */
  function kick(m, p, dx, dy, speed, loft) {
    var b = m.ball;
    var n = norm(dx, dy);
    b.owner = null;
    b.x = p.x + n.x * 0.55; b.y = p.y + n.y * 0.55;
    b.vx = n.x * speed; b.vy = n.y * speed;
    b.vz = loft || 0; b.z = 0.02;
    b.last = p; b.lastTeam = p.team;
    b.shotInfo = null; b.curve = 0; b._kc = 0;
    p.touchLock = 0.22;
    m.poss = p.team;
    puff(m, b.x, b.y, 3);
    if (FB.Audio) FB.Audio.kick(Math.min(1, speed / 30));
  }

  /* The referee keeps his distance from the ball on the side the play is not using, and he
     drifts back towards the middle when the ball is dead. He is slower than the players: a
     referee who arrives with the counter-attack reads as a third team. */
  function moveRef(m, dt) {
    var r = m.ref, b = m.ball;
    if (!r) return;
    /* At the whistle he stops. A referee who keeps strolling while the game is stopped is a
       man walking around a football pitch for no reason; a referee who plants himself and
       looks at the ball is the man who just blew. */
    if (r.hold > 0) r.hold -= dt;
    if (m.state !== 'play' || r.hold > 0) {
      r.vx = r.vy = 0;
      r.dir = Math.atan2(b.y - r.y, b.x - r.x);
      return;
    }
    var sideX = b.x >= 0 ? -1 : 1;          // the far side from the ball
    var tx = b.x + sideX * 9.5;
    /* he leads the play a couple of metres rather than trailing it: a referee behind the ball
       is drawn at the bottom of the frame, which is where the thumbs are */
    var ty = b.y + (m.teams && m.teams[m.userTeam] ? m.teams[m.userTeam].attackY : 1) * 2.5;
    /* the bottom corners of the frame are where the thumbs are: a referee who stands under
       the shoot button is a body in the one part of the screen the player is staring at */
    var limX = m.pitch.w * 0.30;
    tx = clamp(tx, -limX, limX);
    ty = clamp(ty, -m.pitch.l / 2 + 2, m.pitch.l / 2 - 2);
    var dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy) || 1;
    var sp = Math.min(6.4, d * 1.5);
    r.vx = (dx / d) * sp; r.vy = (dy / d) * sp;
    r.x += r.vx * dt; r.y += r.vy * dt;
    if (Math.hypot(r.vx, r.vy) > 0.3) r.dir = Math.atan2(r.vy, r.vx);
  }
  FB.moveRef = moveRef;

  function laneRisk(m, p, q) {
    var risk = 0, dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
    var nx = dx / d, ny = dy / d;
    for (var i = 0; i < m.players.length; i++) {
      var o = m.players[i];
      if (o.team === p.team) continue;
      var ox = o.x - p.x, oy = o.y - p.y;
      var along = ox * nx + oy * ny;
      if (along < 0.4 || along > d) continue;
      var perp = Math.abs(ox * ny - oy * nx);
      if (perp < 2.2) risk += (1 - perp / 2.2) * (1 - along / (d + 1));
    }
    return risk;
  }

  function bestTarget(m, p, aimx, aimy, through) {
    var best = null, bestScore = -1e9, hasAim = Math.hypot(aimx, aimy) > 0.28;
    var bestClear = null, bestClearScore = -1e9, bestClearRisk = 0;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== p.team || q === p) continue;
      if (q.isGK && !through) continue;
      var dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
      if (d < 3 || d > 58) continue;
      var nx = dx / d, ny = dy / d;
      var prog = (dy * p.attackY) / d;
      /* What a pass costs was almost nothing: 20 extra metres was worth 0.32 while being
         twenty metres further up the pitch was worth 2.6, so the model asked for the long
         forward ball every time and the long forward ball is the one that gets cut out.
         Distance now costs what it costs, and the lane is weighed by how many bodies are
         actually in it (laneRisk counts them, nearer ones heavier). */
      var risk = laneRisk(m, p, q);
      var s = prog * 2.0 - d * 0.075 - risk * 2.6;
      if (hasAim) s += (nx * aimx + ny * aimy) * 3.4;
      if (through) s += prog * 1.6 + d * 0.01;
      if (q.isGK) s -= 3;
      if (s > bestScore) { bestScore = s; best = q; }
      if (risk < 0.30 && s > bestClearScore) { bestClearScore = s; bestClear = q; bestClearRisk = risk; }
    }
    /* Under pressure the model used to have two choices, forward into the crowd or nothing,
       and "nothing" was not a choice it could take: the best-scoring forward ball wins even
       when the lane is shut, because being further up the pitch is worth more than the lane
       is worth. Measured: 47% of all passes went through a blocked lane and 35.9% of those
       arrived, against 69.6% in a clear lane. A side or a backward ball that arrives keeps
       the move alive; the forced forward ball is the one that ends it. So when the best
       option's lane is shut and a clear one exists at a sane price, take the clear one. */
    if (!hasAim && best && bestClear && bestClear !== best && !through) {
      var bdx = best.x - p.x, bdy = best.y - p.y, bd = Math.hypot(bdx, bdy) || 1;
      var bProg = (bdy * p.attackY) / bd;
      if (laneRisk(m, p, best) > 0.68 && bProg > 0.2 && bestClearScore > bestScore - 4.8) {
        if (!m.stats.safePass) m.stats.safePass = [0, 0];
        m.stats.safePass[p.team]++;
        return { target: bestClear, score: bestClearScore };
      }
    }
    return { target: best, score: bestScore };
  }

  function doPass(m, p, aimx, aimy, through, lift) {
    var res = bestTarget(m, p, aimx, aimy, through);
    var q = res.target;
    if (!q) {
      var dir = Math.hypot(aimx, aimy) > 0.2 ? norm(aimx, aimy) : norm(p.x * 0.2, p.attackY);
      kick(m, p, dir.x, dir.y, 22, 4.5);
      return;
    }
    var d0 = Math.hypot(q.x - p.x, q.y - p.y);
    var speed0 = clamp(d0 * (through ? 1.95 : 1.75) + 7, 10, through ? 32 : 28);
    var flight = clamp(d0 / speed0, 0.1, 1.7);   // a long ball is in the air longer than 0.95 s, and the lead has to know it
    /* How far in front of the man the ball is put down. The lead used to be the full flight
       for every pass: a ten-metre ball arrived in 0.4 s and was aimed 2.4 m in front of a man
       running at 6 m/s, so the defender standing on that spot won it. Measured: on the passes
       lost near the receiver the defender was 0.94 m from the ball and the receiver 2.16 m.
       A short ball goes to his feet; only a long one needs to be put out in front. */
    /* the lead follows the man, not the pass: a man standing still gets the ball at his feet
       however long the pass, and only a man running into space is led. Distance still damps it,
       because a long ball is in the air long enough for a short lead to be wrong. */
    var qSpeed = Math.hypot(q.vx || 0, q.vy || 0);
    var leadK = clamp((qSpeed - 0.8) / 5, 0, 1) * clamp(d0 / 26, 0.15, 1);
    var tx = q.x + q.vx * flight * leadK;
    var ty = q.y + q.vy * flight * leadK + (through ? p.attackY * 9 : 0) + (lift ? p.attackY * 7 : 0);
    var d = Math.hypot(tx - p.x, ty - p.y);
    var err = (1 - m.diff.pass * (m.tuned ? (0.6 + 0.8 * qOf(p, 'pass')) : 1)) * rand(-0.11, 0.11);
    var a = Math.atan2(ty - p.y, tx - p.x) + err;
    var speed = clamp(d * (through ? 1.95 : 1.75) + 7, 10, through ? 32 : 28);
    kick(m, p, Math.cos(a), Math.sin(a), lift ? speed * 1.06 : speed, lift ? 6.8 : (through ? 1.4 : 0));
    m.passTo = q;
    m.passT = 1.6;
    m.stats.passes[p.team]++;
    p.nPass = (p.nPass || 0) + 1;
    if (through) m.stats.through[p.team]++;
    if (q.team === p.team && isOffside(m, p, q)) m.offsideFlag = q;
  }
  FB.doPass = doPass;

  /* a real cross: the ball is lifted, not drilled along the ground, and it is aimed
     at the man in the box rather than at whoever scores best in open play */
  function doCross(m, p, aimx, aimy, low) {
    var P = m.pitch, boxY = p.attackY * (P.l / 2);
    var hasAim = Math.hypot(aimx, aimy) > 0.28;
    var best = null, bestS = -1e9;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== p.team || q === p || q.isGK) continue;
      var dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
      if (d < 7 || d > 56) continue;
      var nx = dx / d, ny = dy / d;
      // the ball is meant to land in the box, so being near the box is most of the score
      var inBox = 1 - Math.min(1, Math.abs(q.y - boxY) / 26);
      var sc = inBox * 3.6 - laneRisk(m, p, q) * 0.5 - d * 0.012;
      if (hasAim) sc += (nx * aimx + ny * aimy) * 2.2;
      if (sc > bestS) { bestS = sc; best = q; }
    }
    var tx, ty, speed;
    if (best) {
      var d0 = Math.hypot(best.x - p.x, best.y - p.y);
      speed = clamp(d0 * 1.05 + 11, 16, 30);
      var flight = d0 / speed;
      tx = best.x + best.vx * flight * 0.7;
      ty = best.y + best.vy * flight * 0.7;
      m.passTo = best; m.passT = 2.2;
    } else {
      tx = clamp(p.x * 0.35 + (aimx || 0) * 12, -P.goalW * 2, P.goalW * 2);
      ty = boxY - p.attackY * 9;
      speed = 22;
    }
    /* item 14: the ball has to arrive at head height, not roll along the grass. A held
       cross hangs and drops on the man; a tapped one is whipped flat and hard across
       the face of goal, which is the low cross. */
    var dist = Math.hypot(tx - p.x, ty - p.y);
    var plan = low
      ? flightPlan(p.x, p.y, 0.05, tx, ty, 0.55, { minT: 0.3, maxT: 0.75, hangPerM: 0.010 })
      : flightPlan(p.x, p.y, 0.05, tx, ty, 1.75, { minT: 0.85, maxT: 1.9, hangPerM: 0.030 });
    var a = Math.atan2(ty - p.y, tx - p.x);
    kick(m, p, Math.cos(a), Math.sin(a), clamp(Math.hypot(plan.vx, plan.vy), 10, 34), 0);
    m.ball.vx = plan.vx; m.ball.vy = plan.vy; m.ball.vz = plan.vz; m.ball.z = 0.05;
    m.ball.curve = clamp((aimx || 0) * 1.6, -1.6, 1.6);
    /* a cross is a cross whichever way it was ordered. The AI's own delivery counted itself in
       carrierMove and this function did not, so every cross the player hit went uncounted: the
       stats said he never crossed and the game believed it. */
    m.stats.crosses[p.team]++;
    m.stats.passes[p.team]++;
  }
  FB.doCross = doCross;

  function doShoot(m, p, power, aimx) {
    var P = m.pitch;
    var goalY = p.attackY * (P.l / 2);
    var gk = null;
    for (var i = 0; i < m.players.length; i++) if (m.players[i].isGK && m.players[i].team !== p.team) gk = m.players[i];
    var away = gk ? -Math.sign(gk.x || (RNG() - 0.5)) : 1;
    var gx = clamp(away * P.goalW * 0.28 + (aimx || 0) * P.goalW * 0.30, -P.goalW * 0.44, P.goalW * 0.44);
    var d = Math.hypot(gx - p.x, goalY - p.y);
    var isHuman = (p === m.ctrl);
    var errM = isHuman ? (1.6 + d * 0.045) : (3.6 + d * 0.27);
    /* a finisher puts it nearer the corner than a defender does */
    if (m.tuned && !isHuman) {
      /* a shot from six metres is a chance and a shot from twenty-five is a punt: the
         wide spread belongs to the long one, so a game with few clear chances is not
         punished twice for the shots it has to take from distance */
      var far = clamp((d - 8) / 18, 0, 1);
      errM *= (1 + (TUNE.errBase - 1) * far) * Math.max(0.85, 1.7 - TUNE.shotErr * qOf(p, 'shoot'));
    }
    // aim bends the shot: the ball starts off-line and swerves onto the target
    var bend = isHuman ? clamp(aimx || 0, -1, 1) * 1.5 * (0.35 + power * 0.65) : rand(-0.6, 0.6);
    // the ball leaves along the line you are shown; the swerve only shapes it
    var a = Math.atan2(goalY - p.y, gx + rand(-1, 1) * errM - p.x);
    var speed = 19 + power * 21;   /* harder shots: a full charge leaves at 40 m/s, not 34 */
    kick(m, p, Math.cos(a), Math.sin(a), speed, 0.6 + power * 1.6);
    m.ball.curve = bend * 1.1;
    // if someone is still standing on the strike, the ball starts past him rather
    // than dying on his shin a frame later
    var clear = 0;
    while (clear < 1.2) {
      var stuck = false;
      for (var q2 = 0; q2 < m.players.length; q2++) {
        var opp = m.players[q2];
        if (opp.team === p.team || opp.isGK) continue;
        if (Math.hypot(opp.x - m.ball.x, opp.y - m.ball.y) < 0.55) { stuck = true; break; }
      }
      if (!stuck) break;
      m.ball.x += Math.cos(a) * 0.3; m.ball.y += Math.sin(a) * 0.3;
      clear += 0.3;
    }
    m.stats.shots[p.team]++;
    if (m.shotClock) m.shotClock[p.team] = 0;
    var tGoal = (goalY - p.y) / Math.sin(a);
    var atGoal = tGoal > 0 && Math.abs(p.x + Math.cos(a) * tGoal) < P.goalW / 2;
    // on target is an outcome, not a prediction: a shot is on target when it ends
    // in a goal or in the keeper's hands, so goals + saves always account for it
    m.ball.shotInfo = { team: p.team, atGoal: atGoal, counted: false, by: p, t: m.elapsed, from: { x: m.ball.x, y: m.ball.y } };
    // defenders standing in the lane throw themselves in front of the shot
    var bb = m.ball, ux = Math.cos(a), uy = Math.sin(a);
    for (var di = 0; di < m.players.length; di++) {
      var d = m.players[di];
      if (d.team === p.team || d.isGK || d.blockT > 0) continue;
      var rx = d.x - bb.x, ry = d.y - bb.y;
      var along = rx * ux + ry * uy;
      var lat = Math.abs(-rx * uy + ry * ux);
      if (along > 0.4 && along < 9 && lat < 2.4 && RNG() < 0.6) d.blockT = 0.45;
    }
    m.shake = Math.min(1, m.shake + 0.25);
    if (FB.Audio) { FB.Audio.kick(1); if (atGoal && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.55); }
  }
  FB.doShoot = doShoot;
  FB.bestTarget = function (m, p, ax, ay) { return bestTarget(m, p, ax, ay, false).target; };

  function startSlide(m, p) {
    if (p.slide > 0) return;
    p.slide = 0.42;
    p.vx = Math.cos(p.dir) * 8.6;
    p.vy = Math.sin(p.dir) * 8.6;
    p.stamina = Math.max(0.55, p.stamina - 0.07);
    /* a tackle is the ball won, not the slide started. possessionStep counts the win, so this
       only records the attempt: before, a clean slide counted twice and a missed one counted
       once, which made the rail's tackle number roughly double the truth. */
    if (!m.stats.tackleTries) m.stats.tackleTries = [0, 0];
    m.stats.tackleTries[p.team]++;
    p.nTackle = (p.nTackle || 0) + 1;
    puff(m, p.x, p.y, 6);
    if (FB.Audio) FB.Audio.slide();
  }
  FB.startSlide = startSlide;

  /* ---------------- keeper ---------------- */
  function keeperStep(m, k, dt) {
    var P = m.pitch, b = m.ball;
    var ownY = -k.attackY * (P.l / 2);
    var toBall = Math.hypot(b.x - k.x, b.y - k.y);
    var goalX = clamp(b.x * (m.tuned ? 0.78 : 0.5), -P.goalW * 0.46, P.goalW * 0.46);
    var advance = 0;
    var threat = Math.hypot(b.x, b.y - ownY);
    if (b.owner && b.owner.team !== k.team) {
      advance = clamp((16 - toBall) * 0.28, 0, 4.2);
      if (threat < 11) advance = Math.max(advance, clamp(11 - threat, 0, 7.5));
    } else if (!b.owner) {
      advance = clamp((14 - toBall) * 0.22, 0, 3.2);
      if (threat < 8) advance = Math.max(advance, clamp(8 - threat, 0, 5));
    }
    var tx = goalX;
    var ty = ownY + k.attackY * (1.15 + advance);

    // come and claim a ball hanging in the box
    if (!b.owner && b.z > 1.1 && b.vy * (-k.attackY) > 1) {
      var tl = (b.vz + Math.sqrt(Math.max(0, b.vz * b.vz + 2 * 19 * b.z))) / 19;
      var lx = b.x + b.vx * tl, ly = b.y + b.vy * tl;
      if (tl < 2.4 && Math.abs(lx) < P.sixW / 2 + 2.5 && Math.abs(ly - ownY) < (P.sixD + 3) * (m.tuned ? TUNE.claim : 1)) {
        if (!b._kc) b._kc = RNG() < clamp((0.35 + m.diff.gk * 0.5) * (m.tuned ? (0.7 + 0.6 * qOf(k, 'gk')) : 1), 0.2, 0.94) ? 1 : -1;
        if (b._kc === 1) {
          moveTo(m, k, lx, ly, dt, true);
          if (Math.hypot(k.x - b.x, k.y - b.y) < (m.tuned ? 1.6 * TUNE.claim : 1.6) && b.z < 2.4) {
            takeBall(m, k);
            k.hold = 0;
            if (FB.Audio && FB.Audio.catchBall) FB.Audio.catchBall();
          }
          return;
        }
      }
    }

    if (!b.owner) {
      var sp = Math.hypot(b.vx, b.vy);
      var toward = b.vy * (-k.attackY);
      if (sp > 8 && toward > 3) {
        var t = (ownY - b.y) / b.vy;
        if (t > 0 && t < 1.5) {
          var crossX = b.x + b.vx * t;
          if (Math.abs(crossX) < P.goalW / 2 + 2) {
            if (k.dive <= 0 && RNG() < 0.9) {
              k.dive = 0.62; k.diveX = clamp(crossX, -P.goalW * 0.6, P.goalW * 0.6);
              if (FB.Audio) FB.Audio.dive();
            }
          }
        }
      }
    }
    /* A keeper who gets to the ball saves it. Without this the dive is only a picture:
       the ball goes past him and the goal is credited as a fumble. One roll per shot,
       and the better the keeper the more of them he gets. Tuned matches only. */
    if (m.tuned && !b.owner) {
      var gline = -k.attackY * (P.l / 2);
      var atHim = Math.hypot(k.x - b.x, k.y - b.y);
      var coming = (b.vy * (-k.attackY)) > 1.5 && Math.abs(b.y - gline) < 8 && Math.abs(b.x) < P.goalW * 0.95;
      if (coming && atHim < 2.0) {
        if (!k.saveRoll) {
          k.saveRoll = 1;
          if (RNG() < TUNE.save * (0.25 + 0.6 * qOf(k, 'gk'))) {
            takeBall(m, k);
            k.hold = 0;
            m.stats.saves[k.team] = (m.stats.saves[k.team] || 0) + 1;
            if (FB.Audio && FB.Audio.catchBall) FB.Audio.catchBall();
            if (m.onEvent) m.onEvent('save', { team: k.team, player: k });
            return;
          }
        }
      } else if (atHim > 3.5) k.saveRoll = 0;
    }
    if (k.dive > 0) {
      var spd = (8 + m.diff.gk * 5.5) * (m.tuned ? (0.5 + TUNE.keeper * qOf(k, 'gk')) : 1);
      var dx = k.diveX - k.x;
      moveTo(m, k, k.x + Math.sign(dx) * 5, k.y, dt, true);
      k.vx = Math.sign(dx) * Math.min(spd, Math.abs(dx) * 6);
      k.x += k.vx * dt;
      k.dir = Math.sign(dx) * Math.PI / 2 + (k.attackY < 0 ? 0 : Math.PI);
    } else {
      moveTo(m, k, tx, ty, dt, advance > 1);
      k.dir = k.attackY < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
  FB.keeperStep = keeperStep;

  /* ==================================================================
     Part 3/3 — team AI, rules, restarts
     ================================================================== */
  /* a defender in the shooting lane throws himself at the ball */
  function blockMove(m, p, dt) {
    p.blockT -= dt;
    var b = m.ball;
    moveTo(m, p, b.x + b.vx * 0.12, b.y + b.vy * 0.12, dt, true);
  }

  function nearestOpponent(m, p, x, y) {
    var bx = x == null ? p.x : x, by = y == null ? p.y : y;
    var best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var o = m.players[i];
      if (o.team === p.team || o.isGK) continue;
      var d = Math.hypot(o.x - bx, o.y - by);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  function pressureDist(m, p) {
    var o = nearestOpponent(m, p);
    return o ? Math.hypot(o.x - p.x, o.y - p.y) : 99;
  }

  /* ---------------- how a side plays ----------------
     Every team used to play the same way: one set of numbers for both sides, so a match
     between two clubs was the same match with different shirts. A side now has a way of
     playing, fixed to the club, and it shows up in three places that can be measured: how
     high the back line stands, how far the nearest man goes to close the ball down, and how
     wide the shape is. */
  var STYLES = {
    press: { line: 6,  stand: 1.20, wide: 1.00, ar: 'بيضغط' },
    lock:  { line: -6, stand: 1.95, wide: 1.00, ar: 'بيقفل' },
    wing:  { line: 1,  stand: 1.45, wide: 1.30, ar: 'من الأطراف' }
  };
  var STYLE_ORDER = ['press', 'lock', 'wing'];
  function styleIdFor(club) {
    /* spread by the club's place in the league, not by a hash of its name: twenty-two clubs
       hashed gave ten of one style and five of the others, and a style half the league plays
       is not a style, it is the default. */
    var id = (club && club.id) || 'x', i, idx = 0;
    if (FB.TEAMS) for (i = 0; i < FB.TEAMS.length; i++) if (FB.TEAMS[i].id === id) { idx = i; break; }
    return STYLE_ORDER[idx % STYLE_ORDER.length];
  }
  function styleOf(m, team) {
    var base = null;
    if (m && m.styleForced) base = STYLES[m.styleForced[team]] || STYLES.press;
    else {
      var tm = m && m.teams && m.teams[team];
      var id = (m && m.styleIds && m.styleIds[team]) || styleIdFor(tm && tm.club);
      base = STYLES[id] || STYLES.press;
    }
    /* a manager sets his own line, his own pressing distance and his own width;
       anything he does not set keeps the club's way of playing */
    if (m && m.tp && m.tp[team]) {
      var tp = m.tp[team];
      return {
        line: tp.line == null ? base.line : tp.line,
        stand: tp.stand == null ? base.stand : tp.stand,
        wide: tp.wide == null ? base.wide : tp.wide,
        ar: base.ar
      };
    }
    return base;
  }
  FB.styleOf = styleOf;
  FB.styleIdFor = styleIdFor;

  function shapePoint(m, p, push) {
    var P = m.pitch, b = m.ball, atk = p.attackY;
    var bx = clamp(b.x, -P.w / 2, P.w / 2), by = clamp(b.y, -P.l / 2, P.l / 2);
    var baseX = p.slot.x * P.w * 0.42 * styleOf(m, p.team).wide;
    var baseY = atk * p.slot.y * P.l * 0.44;
    var tx = baseX * 0.62 + bx * 0.38;
    var ty = baseY * 0.66 + by * 0.34 + atk * (push || 0);
    return {
      x: clamp(tx, -P.w / 2 + 2, P.w / 2 - 2),
      y: clamp(ty, -P.l / 2 + 1.5, P.l / 2 - 1.5)
    };
  }

  function teamTarget(m, p) {
    var b = m.ball, P = m.pitch;
    var mine = b.owner && b.owner.team === p.team;
    var chase = m.chaser && m.chaser[p.team] === p.i;
    var press2 = m.chaser2 && m.chaser2[p.team] === p.i && b.owner && b.owner.team !== p.team;
    // team 0 is the human's side: its AI mates play at a steady normal level
    var dl = (p.team === 1 ? m.diff.line : 0) + styleOf(m, p.team).line;

    // the player a pass was aimed at goes and meets it
    if (!b.owner && m.passTo === p) {
      var lead = clamp(Math.hypot(p.x - b.x, p.y - b.y) / 9, 0, 1.4);
      return { x: b.x + b.vx * lead, y: b.y + b.vy * lead, sprint: true };
    }

    if (!b.owner) {
      if (chase) {
        var lead = clamp(Math.hypot(p.x - b.x, p.y - b.y) / 11, 0, 0.55);
        return { x: b.x + b.vx * lead, y: b.y + b.vy * lead, sprint: true };
      }
      var s0 = shapePoint(m, p, 0);
      return { x: s0.x, y: s0.y, sprint: false };
    }

    if (!mine) {
      if (press2) {
        var o2 = b.owner;
        return { x: o2.x + Math.cos(o2.dir) * 2.4, y: o2.y + Math.sin(o2.dir) * 2.4, sprint: false };
      }
      if (chase) {
        var o = b.owner;
        // close him down goal-side, at a body's length: close enough to tackle,
        // far enough that he is not standing on top of the man with the ball
        var gx = 0 - o.x, gy = (-p.attackY * (P.l / 2)) - o.y;
        var gd = Math.hypot(gx, gy) || 1;
        var stand = styleOf(m, p.team).stand;
        return { x: o.x + (gx / gd) * stand, y: o.y + (gy / gd) * stand, sprint: true };
      }
      /* the back line stands where the side's way of playing puts it: pressing sides hold a
         high line, a side that locks sits deep. This is the number a spectator sees first. */
      var s = shapePoint(m, p, styleOf(m, p.team).line * 0.6);
      var mark = nearestOpponent(m, p, s.x, s.y);
      if (mark && Math.hypot(mark.x - s.x, mark.y - s.y) < 10) {
        var ownY = -p.attackY * (P.l / 2);
        s.x = mark.x * 0.72 + s.x * 0.28;
        s.y = mark.y + Math.sign(ownY - mark.y) * 1.7;
      }
      return { x: s.x, y: s.y, sprint: chase };
    }

    // we have it: push up, spread, offer options
    var carrier0 = b.owner;
    if (m.support && (m.support[0] === p.i || m.support[1] === p.i) && carrier0) {
      var sx = carrier0.x + (p.slot.x >= 0 ? 6.5 : -6.5);
      var sy = carrier0.y + p.attackY * 7.5;
      var sd = Math.hypot(sx - p.x, sy - p.y);
      if (sd > 5) {
        return {
          x: clamp(sx, -P.w / 2 + 2, P.w / 2 - 2),
          y: clamp(sy, -P.l / 2 + 1.5, P.l / 2 - 1.5),
          sprint: sd > 11
        };
      }
    }
    var push = (p.slot.y > 0.2 ? 15 : (p.slot.y < -0.45 ? -1 : 7))
             + (p.team === 1 ? m.diff.line * 0.35 : 0) + styleOf(m, p.team).line * 0.5;
    /* a good attack pushes men into the last third even against a good defence; a poor
       one does not, and stays behind the ball */
    if (m.tuned && m.aq) push += (m.aq[p.team] - TUNE.aqBase) * TUNE.aqPush;
    var sp = shapePoint(m, p, push);
    sp.x *= 1.06;
    var carrier = b.owner;
    var dCar = Math.hypot(carrier.x - p.x, carrier.y - p.y);
    if (p.slot.y < -0.4 && dCar > 22) {
      // defenders stay compact behind the ball
      sp.x = sp.x * 0.8 + carrier.x * 0.2;
    }
    return { x: sp.x, y: sp.y, sprint: p.slot.y > 0.25 && dCar < 32 };
  }

  function aiMove(m, p, dt, scale) {
    if (p.off) return;
    if (p.isGK) { keeperStep(m, p, dt); return; }
    p.slideCd = Math.max(0, (p.slideCd || 0) - dt);
    var bb = m.ball;
    if (bb.owner && bb.owner.team !== p.team && p.slideCd <= 0 && p.slide <= 0 && scale > 0.8) {
      var dd = Math.hypot(bb.owner.x - p.x, bb.owner.y - p.y);
      /* the tackle is a duel: the difference between the defender's tackling and
         the carrier's control, so equals cancel and the game stays open */
      var duel = m.tuned
        ? clamp(1 + TUNE.duel * (qOf(p, 'tackle') - qOf(bb.owner, 'control')), 0.3, 2.4)
        : 1;
      if (dd < 1.7 && RNG() < m.diff.tackle * dt * 0.75 * duel) {
        p.dir = Math.atan2(bb.owner.y - p.y, bb.owner.x - p.x);
        startSlide(m, p);
        p.slideCd = 3.4;
      }
    }
    var t = teamTarget(m, p);
    moveTo(m, p, t.x, t.y, dt, !!t.sprint && scale > 0.8);
  }

  /* Is this a shot worth taking? The arcade lets a man shoot from anywhere inside
     range, which is why a match carries twenty-five shots and six goals. A manager's
     match only takes the chances that are chances: inside the box, or central and
     close, and never from the byline. Everything else is a pass or a dribble, so the
     shots that do happen mean something. Only read when the match is tuned. */
  function shotLook(m, p, dGoal) {
    var P = m.pitch;
    var toLine = Math.abs(p.attackY * (P.l / 2) - p.y);
    var inBox = toLine < P.boxD && Math.abs(p.x) < P.boxW / 2;
    var angle = Math.abs(p.x) / Math.max(1.5, toLine);
    if (angle > 1.15) return 0;
    if (inBox) return angle < 0.75 ? 1.3 : 1.0;
    if (dGoal < 26 && angle < 1.0) return 0.85;
    return 0;
  }

  /* How many men the other side has behind the ball, in their own third. A side that
     sits deep is the case the manager's match was short of chances in: two strong
     defences cancelled each other and the game had fifteen shots instead of twenty.
     The answer is not to make defending worse, it is to make the attack try the
     things that beat a block: the ball in behind, the early cross, quicker feet. */
  function deepBlock(m, team) {
    var P = m.pitch, n = 0;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team === team || q.isGK || q.off) continue;
      if (q.y * q.attackY < 0) n++;
    }
    return n;
  }

  function carrierMove(m, p, dt) {
    var P = m.pitch, b = m.ball;
    if (p.isGK) {
      // hold it a beat, then throw it upfield to a teammate
      p.hold = (p.hold || 0) + dt;
      moveTo(m, p, p.x, p.y, dt, false);
      if (p.hold > 0.8) {
        p.hold = 0;
        var gt = bestTarget(m, p, 0, 0, false).target;
        if (gt) {
          var ga = Math.atan2(gt.y - p.y, gt.x - p.x);
          kick(m, p, Math.cos(ga), Math.sin(ga), clamp(Math.hypot(gt.x - p.x, gt.y - p.y) * 1.3 + 6, 12, 30), 5.5);
          m.passTo = gt; m.passT = 2.0;
        } else {
          kick(m, p, rand(-0.3, 0.3), p.attackY, 28, 6);
        }
        m.stats.passes[p.team]++;
      }
      return;
    }
    var goalY = p.attackY * (P.l / 2);
    var dGoal = Math.hypot(p.x, goalY - p.y);
    var press = pressureDist(m, p);
    var shootRange = m.fmt === 11 ? 26 : 19;
    p.think -= dt;
    p.shootCd = Math.max(0, (p.shootCd || 0) - dt);
    // item 14: a side does not shoot twice inside a few seconds, and the urge builds with
    // the wait, so the shot count stays close from match to match instead of 3 one night, 30 the next
    var shotWait = m.shotClock ? m.shotClock[p.team] : 99;
    var shotUrge = clamp((shotWait - 6) / 10, 0.06, 1);
    /* the block in front of him: more men behind the ball means he tries the ball
       through and the early cross, and he does it a beat sooner */
    var block = m.tuned ? deepBlock(m, p.team) : 0;
    var vsBlock = block >= TUNE.blockMen ? 1 : 0;
    /* the chance rate follows how good this side's attack is, in absolute terms */
    var aqf = 1;
    if (m.tuned && m.aq) aqf = clamp(Math.pow(m.aq[p.team] / TUNE.aqBase, TUNE.aqExp), 0.55, 1.12);

    if (p.think <= 0) {
      p.think = m.diff.think * rand(0.75, 1.3) * (vsBlock ? TUNE.blockTempo : 1);
      // he only pulls the trigger from range when he has a look at it, not every time he crosses the line
      var tempo = m.tp && m.tp[p.team] && m.tp[p.team].tempo != null ? m.tp[p.team].tempo : 1;
      var look = m.tuned && TUNE.filter ? shotLook(m, p, dGoal) : 1;
      if (dGoal < shootRange && p.shootCd <= 0 && press > 1.15 && look > 0 && RNG() < 0.85 * shotUrge * (m.tuned ? TUNE.shotRate * look * aqf : 1) * (0.75 + 0.25 * tempo)) {
        p.shootCd = 1.2;
        doShoot(m, p, rand(0.5, 1), rand(-0.35, 0.35));
        return;
      }
      var farRange = shootRange + (m.fmt === 11 ? 6 : 4);
      if (dGoal < farRange && p.shootCd <= 0 && look > 0 &&
          RNG() < m.diff.shoot * 0.75 * (m.tuned ? TUNE.longRate * look * aqf : 1) * (1 - (dGoal - shootRange) / (farRange - shootRange)) * shotUrge) {
        p.shootCd = 2.0;
        doShoot(m, p, rand(0.45, 1), rand(-0.35, 0.35));
        return;
      }
      // from wide and deep, whip a cross into the box instead of running into trouble
      var wide = Math.abs(p.x) > P.w * 0.26;
      var deepAtt = (p.y * p.attackY) > (P.l * 0.5 - 26);
      if (wide && deepAtt && RNG() < m.diff.pass * 0.75 * (m.tuned ? TUNE.crossRate * (vsBlock ? TUNE.blockCross : 1) : 1)) {
        var ct = null, ctScore = -1e9, ci;
        for (ci = 0; ci < m.players.length; ci++) {
          var cq = m.players[ci];
          if (cq.team !== p.team || cq === p || cq.isGK) continue;
          var s2 = (cq.y * p.attackY) * 0.12 - Math.abs(cq.x) * 0.07 - Math.hypot(cq.x - p.x, cq.y - p.y) * 0.03;
          if (s2 > ctScore) { ctScore = s2; ct = cq; }
        }
        if (ct) {
          var crossX = clamp(ct.x * 0.45, -P.goalW * 1.8, P.goalW * 1.8);
          var crossY = p.attackY * (P.l / 2 - 9);
          var cd2 = Math.hypot(crossX - p.x, crossY - p.y);
          var ca = Math.atan2(crossY - p.y, crossX - p.x);
          kick(m, p, Math.cos(ca), Math.sin(ca), clamp(cd2 * 1.35 + 6, 14, 30), 7.2);
          m.stats.crosses[p.team]++;
          m.passTo = ct; m.passT = 2.0;
          m.stats.passes[p.team]++;
          return;
        }
      }
      if (p.team === 1 && RNG() < m.diff.slip * (press < 3 ? 1.5 : 0.5)) {
        // loose touch: the carrier loses control of it for a moment
        kick(m, p, rand(-1, 1), rand(-1, 1), 5, 0);
        return;
      }
      var res = bestTarget(m, p, 0, 0, false);
      var needPass = press < 2.0 || res.score > 1.2;
      if (res.target && needPass && RNG() < m.diff.pass) {
        doPass(m, p, 0, 0, false);
        return;
      }
      var risk = m.tp && m.tp[p.team] && m.tp[p.team].risk != null ? m.tp[p.team].risk : 1;
      if (res.target && res.score > (vsBlock ? 0.1 : 0.6) && RNG() < 0.18 * (0.6 + 0.4 * risk) * (vsBlock ? TUNE.blockThrough : 1)) { doPass(m, p, 0, 0, true); return; }
      // own third means well behind halfway in his own attack direction: a third of the
      // 56 m half, about 18 m back from the line, which is where a clearance belongs
      var deep = (p.y * p.attackY) < -18;
      if (press < 1.2 && deep && RNG() < 0.5) {
        // deep in our own third and closed down: clear it
        kick(m, p, rand(-0.25, 0.25), p.attackY, 24, 6);
        return;
      }
    }

    var n = norm(0 - p.x, goalY - p.y);
    var ax = n.x, ay = n.y;
    var opp = nearestOpponent(m, p);
    if (opp) {
      var ox = p.x - opp.x, oy = p.y - opp.y, od = Math.hypot(ox, oy) || 1;
      var w = clamp((4 - od) / 4, 0, 1) * 1.7;
      ax += (ox / od) * w; ay += (oy / od) * w;
    }
    if (Math.abs(p.x) > P.w / 2 - 4) ax += -Math.sign(p.x) * 1.6;
    moveTo(m, p, p.x + ax * 6, p.y + ay * 6, dt, press > 2.4);
  }

  function assignChasers(m) {
    var b = m.ball;
    if (!m.chaser) m.chaser = [-1, -1];
    for (var t = 0; t < 2; t++) {
      var best = null, bd = 1e9;
      for (var i = 0; i < m.players.length; i++) {
        var p = m.players[i];
        if (p.team !== t || p.isGK) continue;
        if (b.owner === p) { best = p; bd = -1; break; }
        var d = Math.hypot(p.x - b.x, p.y - b.y);
        var pen = Math.hypot(p.x - p.slot.x * m.pitch.w * 0.42, p.y - p.attackY * p.slot.y * m.pitch.l * 0.44) * 0.10;
        if (d + pen < bd) { bd = d + pen; best = p; }
      }
      m.chaser[t] = best ? best.i : -1;
      // harder levels send a second player to close the carrier down
      if (!m.chaser2) m.chaser2 = [-1, -1];
      m.chaser2[t] = -1;
      if (m.diff.press >= 2 && b.owner && b.owner.team !== t) {
        var b2 = null, bd2 = 1e9;
        for (var i3 = 0; i3 < m.players.length; i3++) {
          var q2 = m.players[i3];
          if (q2.team !== t || q2.isGK || q2.i === m.chaser[t]) continue;
          var d2 = Math.hypot(q2.x - b.x, q2.y - b.y);
          if (d2 < bd2 && d2 < 16) { bd2 = d2; b2 = q2; }
        }
        if (b2) m.chaser2[t] = b2.i;
      }
    }
    // the two nearest teammates of the carrier offer options
    m.support = [-1, -1];
    if (b.owner) {
      var c = b.owner, best2 = [], i2, q;
      for (i2 = 0; i2 < m.players.length; i2++) {
        q = m.players[i2];
        if (q.team !== c.team || q === c || q.isGK) continue;
        best2.push({ i: q.i, d: Math.hypot(q.x - c.x, q.y - c.y) });
      }
      best2.sort(function (a2, b2) { return a2.d - b2.d; });
      if (best2[0]) m.support[0] = best2[0].i;
      if (best2[1]) m.support[1] = best2[1].i;
    }
  }

  /* ---------------- rules ---------------- */
  function checkRules(m, dt) {
    if (m.shootout && m.shootout.active) { shootoutRules(m, dt); return; }
    if (m.passT > 0) {
      m.passT -= dt;
      if (m.passT <= 0) m.passTo = null;
    }
    m.assign = (m.assign || 0) - dt;
    if (m.assign <= 0) { assignChasers(m); m.assign = 0.14; }
    if (!m.chaser) assignChasers(m);

    var b = m.ball, P = m.pitch;

    // posts
    if (Math.abs(b.y) > P.l / 2 - 0.15) {
      var ax = Math.abs(b.x);
      if (ax > P.goalW / 2 - 0.16 && ax < P.goalW / 2 + 0.3 && b.z < 2.5) {
        if (b.y * Math.sign(b.y) > P.l / 2 - 0.16) {
          b.y = Math.sign(b.y) * (P.l / 2 - 0.2);
          b.vy *= -0.62; b.vx *= 0.75;
          if (FB.Audio) { FB.Audio.post(); if (FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.8); }
          m.shake = Math.min(1, m.shake + 0.4);
          if (b.shotInfo && !b.shotInfo.wood) { b.shotInfo.wood = true; m.onEvent('post', { team: b.shotInfo.team }); }
        }
      }
    }

    // goals
    if (b.y < -P.l / 2 && Math.abs(b.x) < P.goalW / 2 && b.z < 2.44) { scoreGoal(m, 0); return; }
    if (b.y > P.l / 2 && Math.abs(b.x) < P.goalW / 2 && b.z < 2.44) { scoreGoal(m, 1); return; }

    // out of play
    if (Math.abs(b.x) > P.w / 2 + 0.1) {
      var team = b.lastTeam === 0 ? 1 : 0;
      if (b.lastTeam < 0) team = RNG() < 0.5 ? 0 : 1;
      var sx = Math.sign(b.x) * (P.w / 2 - 0.35);
      var sy = clamp(b.y, -P.l / 2 + 2, P.l / 2 - 2);
      restartAt(m, 'throwIn', team, sx, sy);
      return;
    }
    if (Math.abs(b.y) > P.l / 2 + 0.1) {
      if (b.shotInfo && FB.Audio && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.45);
      var att = b.y > 0 ? 1 : 0;          // team attacking that end (team 1 attacks +y)
      var def = 1 - att;
      if (b.lastTeam === def) {
        // corner for the attacking side
        var cx = Math.sign(b.x || 1) * (P.w / 2 - 0.4);
        var cy = Math.sign(b.y) * (P.l / 2 - 0.4);
        m.stats.corners[att]++;
        m.onEvent('corner', { team: att });
        restartAt(m, 'corner', att, cx, cy);
      } else {
        var gy = Math.sign(b.y) * (P.l / 2 - 5.5);
        // a shot that goes wide and behind: the attacking side put it out
        if (b.shotInfo && b.shotInfo.team === att && !b.shotInfo.wood &&
            m.elapsed - b.shotInfo.t < 6) {
          m.onEvent('miss', { team: att });
        }
        restartAt(m, 'goalKick', def, 0, gy);
      }
      return;
    }

    // fouls: a sliding player who takes the man, not the ball
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (p.slide <= 0) continue;
      for (var j = 0; j < m.players.length; j++) {
        var q = m.players[j];
        if (q.team === p.team) continue;
        if (Math.hypot(q.x - p.x, q.y - p.y) > 1.15) continue;
        if (Math.hypot(b.x - p.x, b.y - p.y) < 1.25) continue;
        if (RNG() < 0.62) {
          p.slide = 0;
          m.shake = Math.min(1, m.shake + 0.25);
          m.stats.fouls[p.team]++;
          m.onEvent('foul', { team: q.team, player: q });
          // cards are rare: most fouls are nothing, a few are yellow, and a red is either a
          // second yellow or the last man taking a man who was through on goal
          var roll = RNG();
          var dgy = -p.attackY * (P.l / 2);
          var lastMan = Math.abs(q.y - dgy) < 24 && m.players.every(function (z) {
            return z.team !== p.team || z.isGK || z === p || Math.abs(z.y - dgy) >= Math.abs(q.y - dgy);
          });
          if ((q.yellow && roll < 0.05) || (lastMan && roll < 0.15)) {
            sendOff(m, q);
          } else if (roll < 0.13) {
            q.yellow = (q.yellow || 0) + 1;
            q.cardShow = { color: 'yellow', t: 2.2 };
            m.onEvent('card', { team: q.team, player: q, color: 'yellow' });
          }
          if (FB.Audio) FB.Audio.whistle();
          // a foul inside the box is a penalty
          var defGoalY = dgy;
          if (Math.abs(q.y - defGoalY) < P.boxD && Math.abs(q.x) < P.boxW / 2) {
            startPenalty(m, q.team, defGoalY);
            return;
          }
          restartAt(m, 'freeKick', q.team, q.x, q.y, q);
          return;
        }
      }
    }
  }

  /* ---------------- penalty ---------------- */
  function startPenalty(m, team, goalY) {
    var P = m.pitch, sgn = goalY > 0 ? 1 : -1, i;
    var spotY = goalY - sgn * P.spot;
    var taker = null, bd = 1e9, keeper = null;
    for (i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (p.isGK) { if (p.team !== team) keeper = p; continue; }
      if (p.team !== team) continue;
      var d = Math.hypot(p.x, p.y - spotY);
      if (d < bd) { bd = d; taker = p; }
    }
    // everyone else waits outside the box
    var lineY = goalY - sgn * (P.boxD + 4);
    var n = 0;
    for (i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      q.vx = 0; q.vy = 0; q.slide = 0; q.dive = 0; q.touchLock = 0;
      if (q === taker) continue;
      if (q.isGK) {
        if (q === keeper) { q.x = 0; q.y = goalY - sgn * 0.7; }
        else { q.x = 0; q.y = -goalY * 0.72; }
        continue;
      }
      q.x = clamp(-P.w * 0.40 + (n % 9) * (P.w * 0.80 / 8), -P.w / 2 + 3, P.w / 2 - 3);
      q.y = lineY - sgn * (Math.floor(n / 9) * 3.2 + RNG() * 1.6);
      q.dir = goalY > 0 ? Math.PI / 2 : -Math.PI / 2;
      n++;
    }
    if (taker) { taker.x = 0; taker.y = spotY; taker.dir = goalY > 0 ? Math.PI / 2 : -Math.PI / 2; }
    m.ball.owner = null; m.ball.last = null; m.ball.lastTeam = team;
    m.ball.x = 0; m.ball.y = spotY; m.ball.z = 0;
    m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.curve = 0;
    m.ball.shotInfo = null;
    m.state = 'penalty';
    m.charge = 0;
    m.pen = { team: team, goalY: goalY, sgn: sgn, taker: taker, keeper: keeper, t: 0, aim: 0, aiAim: null, charge: 0 };
    m.onEvent('penalty', { team: team, human: team === m.userTeam });
  }
  FB.startPenalty = startPenalty;

  function penStep(m, dt) {
    var pen = m.pen, P = m.pitch, b = m.ball;
    if (!pen) { m.state = 'play'; return; }
    pen.t += dt;
    var taker = pen.taker, k = pen.keeper;
    if (taker) { taker.x = b.x; taker.y = b.y; taker.vx = 0; taker.vy = 0; }
    if (k) { k.x += clamp(-k.x, -2.5 * dt, 2.5 * dt); k.vx = 0; k.vy = 0; k.dir = pen.sgn > 0 ? -Math.PI / 2 : Math.PI / 2; }
    var human = m.human && pen.team === m.userTeam;
    if (human) {
      pen.aim = clamp(FB.input.x || 0, -1, 1);
      if (FB.input.shootHeld) pen.charge = Math.min(1, pen.charge + dt * 1.1);
      m.charge = pen.charge;
      if (pen.t > 0.4 && ((pen.charge > 0.08 && !FB.input.shootHeld) || pen.t > 9)) firePenalty(m, pen);
    } else {
      if (pen.aiAim == null && pen.t > 0.5) {
        pen.aiAim = (RNG() < 0.5 ? -1 : 1) * rand(0.3, 0.95) * (m.tuned ? (1.35 - 0.6 * qOf(pen.taker, 'shoot')) : 1);
        pen.charge = rand(0.5, 1);
      }
      if (pen.t > 1.6) firePenalty(m, pen);
    }
  }

  function firePenalty(m, pen) {
    var P = m.pitch, b = m.ball, k = pen.keeper;
    var human = m.human && pen.team === m.userTeam;
    var aim = human ? pen.aim : (pen.aiAim == null ? 0 : pen.aiAim);
    var err = human ? 0.03 : (1 - m.diff.shoot) * 0.42;
    var gx = clamp(aim * P.goalW * 0.46 + rand(-1, 1) * P.goalW * err, -P.goalW * 0.54, P.goalW * 0.54);
    var power = Math.max(0.5, pen.charge || 0.75);
    var speed = 24 + power * 8;
    var a = Math.atan2(pen.goalY - b.y, gx - b.x);
    m.pen = null; m.charge = 0; m.state = 'play';
    b.owner = null;
    /* item 15: the ball starts a stride in front of the taker. It used to start inside
       his body, so the first collision ate two thirds of the pace (30 m/s became 11)
       and most penalties died in the six yard box. */
    if (pen.taker) {
      b.x = pen.taker.x + Math.cos(a) * 0.75;
      b.y = pen.taker.y + Math.sin(a) * 0.75;
      pen.taker.touchLock = 0.35;
    }
    b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed;
    b.z = 0.1; b.vz = 0.6; b.curve = 0;
    b.last = pen.taker; b.lastTeam = pen.team;
    b.shotInfo = { team: pen.team, atGoal: true, counted: false, by: pen.taker };
    m.stats.shots[pen.team]++;
    if (k) {
      var guess = 0.30 + m.diff.gk * 0.42;
      var side = RNG() < guess ? (gx >= 0 ? 1 : -1) : (gx >= 0 ? -1 : 1);
      k.dive = 0.72;
      k.diveX = clamp(side * Math.abs(gx) * rand(0.65, 1.2), -P.goalW * 0.64, P.goalW * 0.64);
      k.touchLock = 0;
    }
    if (FB.Audio) { FB.Audio.kick(1); if (FB.Audio.whistle) FB.Audio.whistle(); }
    m.onEvent('play', {});
  }

  /* the attacker in the box nearest the aim: the corner is delivered to him, not to a patch of grass */
  function cornerTarget(m, sp, ax, ay) {
    var P = m.pitch, best = null, bd = 1e9;
    var gy = sp.player ? sp.player.attackY * (P.l / 2) : -P.l / 2;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== sp.team || q.isGK || q === sp.player) continue;
      if (Math.abs(q.y - gy) > P.boxD + 5 || Math.abs(q.x) > P.boxW / 2 + 6) continue;
      var d = Math.hypot(q.x - ax, q.y - ay);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  /* the man the throw is aimed at: a teammate offering short on that side */
  function throwTarget(m, sp, ax, ay) {
    var P = m.pitch, best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== sp.team || q.isGK || q === sp.player || q.off) continue;
      if (Math.hypot(q.x - m.ball.x, q.y - m.ball.y) > 19) continue;
      var d = Math.hypot(q.x - ax, q.y - ay) * 0.7 + Math.abs(q.y - m.ball.y) * 0.3;
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  function setPieceStep(m, dt) {
    var sp = m.setPiece, b = m.ball, P = m.pitch, i;
    if (!sp) { m.state = 'play'; return; }
    sp.t += dt;
    /* item 13: the wall jumps - press tackle while the other side stands over a free kick */
    if (sp.type === 'freeKick' && FB.input.tackle && sp.team !== m.userTeam) {
      FB.input.tackle = false;
      var wallJump = 0;
      for (var wj = 0; wj < m.players.length; wj++) {
        var wp = m.players[wj];
        if (wp.team === sp.team || wp.isGK || wp.off) continue;
        if (Math.hypot(wp.x - b.x, wp.y - b.y) < 13) { wp.hopT = 0.5; wallJump++; }
      }
      if (wallJump && FB.Audio && FB.Audio.pa) FB.Audio.pa(0.22);
    }
    for (i = 0; i < m.players.length; i++) {
      var cp = m.players[i];
      if (sp.type === 'throwIn' && cp.team === sp.team && !cp.isGK && cp !== sp.player) {
        // two men come short for the throw, one goes long
        var toLine = cp.slot.x > 0 ? 1 : -1;
        if (Math.abs(cp.slot.x) < 0.55) continue;
        moveTo(m, cp, b.x + (b.x > 0 ? -1 : 1) * (3 + cp.slot.y * 6),
               clamp(cp.y, b.y - 14, b.y + 14), dt, true);
        continue;
      }
      if (sp.type === 'corner' && cp.team === sp.team && !cp.isGK && !cp.off && cp !== sp.player) {
        // a real routine: near post, far post, the spot, the edge - and two men back
        if (!sp.runks) {
          sp.runks = m.players.filter(function (q) {
            return q.team === sp.team && !q.isGK && !q.off && q !== sp.player;
          });
        }
        var rk = sp.runks.indexOf(cp);
        var gy2 = cp.attackY * (P.l / 2), atk2 = cp.attackY;
        var spots = [
          [P.goalW * 0.55, 4.0], [-P.goalW * 0.55, 5.0], [0, 9.0],
          [P.goalW * 0.2, 13.0], [-P.goalW * 0.75, 11.0]
        ];
        if (rk >= 0 && rk < spots.length) {
          moveTo(m, cp, spots[rk][0], gy2 - atk2 * spots[rk][1], dt, true);
          continue;
        }
        moveTo(m, cp, clamp(cp.slot.x * P.w * 0.35, -P.goalW * 2, P.goalW * 2), gy2 - atk2 * 26, dt, false);
        continue;
      }
      // nobody stands over the ball: at a free kick the defending side keeps the legal
      // distance until the kick is actually taken, instead of walking onto it
      if (sp.type === 'freeKick' && sp.team !== undefined && cp.team !== sp.team && !cp.isGK) {
        var qdx = cp.x - b.x, qdy = cp.y - b.y, qd = Math.hypot(qdx, qdy);
        if (qd < 9.15) {
          if (qd < 0.05) { qdx = 0; qdy = (cp.attackY || 1) * -1; qd = 1; }
          cp.x = b.x + (qdx / qd) * 9.15;
          cp.y = b.y + (qdy / qd) * 9.15;
          cp.vx = cp.vy = 0;
          continue;
        }
      }
      aiMove(m, cp, dt, 0.45);
    }

    var taker = sp.player;
    var gy = taker ? taker.attackY * (P.l / 2) : -P.l / 2;
    if (!sp.aim) {
      if (sp.type === 'throwIn') {
        var atk = taker ? (taker.attackY || 1) : 1;
        sp.aim = { x: b.x + (b.x > 0 ? -8 : 8), y: b.y - atk * 5 };
      } else {
        sp.aim = { x: 0, y: gy + (gy > 0 ? -11 : 11) };
      }
    }

    if (sp.ai) {
      // he waits for his runners, then swings it in
      if (sp.shoot) sp.charge = sp.t > 1.5 ? clamp((sp.t - 1.5) * 2.2, 0.45, 1) : 0;
      else sp.charge = sp.t > 2.6 ? clamp((sp.t - 2.6) * 1.6, 0.25, 1) : 0;
      if (sp.type === 'corner') sp.target = cornerTarget(m, sp, sp.aim.x, sp.aim.y);
      if (sp.type === 'throwIn') sp.target = throwTarget(m, sp, sp.aim.x, sp.aim.y);
      if (taker) {
        if (sp.type === 'throwIn') {
          taker.x = b.x + (b.x > 0 ? 0.45 : -0.45); taker.y = b.y;
          b.z = 2.2;
        } else if (sp.type === 'freeKick') {
          var fx2 = sp.aim.x - b.x, fy2 = sp.aim.y - b.y, fl2 = Math.hypot(fx2, fy2) || 1;
          taker.x = b.x - (fx2 / fl2) * 1.15; taker.y = b.y - (fy2 / fl2) * 1.15;
        } else { taker.x = b.x; taker.y = b.y; }
        taker.vx = taker.vy = 0;
        taker.dir = Math.atan2(sp.aim.y - b.y, sp.aim.x - b.x);
      }
      if (sp.charge > 0) deliverSetPiece(m, sp);
      return;
    }

    var ix = FB.input.x || 0, iy = FB.input.y || 0;
    var mag = Math.hypot(ix, iy);
    var crossHeld = !!FB.input.crossHeld;
    var charging = !!FB.input.shootHeld || crossHeld || (sp.charge || 0) > 0;
    if (mag > 0.25 && !charging) {
      var reach = sp.type === 'corner' ? 26 : (sp.type === 'freeKick' ? 19 : 24);
      sp.aim = {
        x: clamp(b.x + (ix / mag) * reach, -P.w / 2 + 1, P.w / 2 - 1),
        y: clamp(b.y + (iy / mag) * reach, -P.l / 2 + 1, P.l / 2 - 1)
      };
    }
    /* item 13: once the shot is charging the stick bends the ball instead of moving the aim */
    if (charging && Math.abs(ix) > 0.3) sp.curl = clamp((sp.curl || 0) + ix * dt * 1.7, -1, 1);
    if (!charging) sp.curl = 0;
    /* item 13: the cross button lifts the free kick over the wall instead of bending it */
    if (charging && (FB.input.cross || crossHeld)) sp.loft = 1;
    if (!charging) sp.loft = 0;
    if (sp.type === 'corner') sp.target = cornerTarget(m, sp, sp.aim.x, sp.aim.y);
    if (FB.input.shootHeld || crossHeld) sp.charge = Math.min(1, sp.charge + dt * 1.4);
    m.charge = sp.charge;

    if (taker) {
      if (sp.type === 'throwIn') {
        taker.x = b.x + (b.x > 0 ? 0.45 : -0.45); taker.y = b.y;
        b.z = 2.2;
      } else if (sp.type === 'freeKick') {
        // behind the ball, so the ball and the aim line stay in view
        var fx = sp.aim.x - b.x, fy = sp.aim.y - b.y, fl = Math.hypot(fx, fy) || 1;
        taker.x = b.x - (fx / fl) * 1.15; taker.y = b.y - (fy / fl) * 1.15;
      } else { taker.x = b.x; taker.y = b.y; }
      taker.vx = taker.vy = 0;
      taker.dir = Math.atan2(sp.aim.y - b.y, sp.aim.x - b.x);
    }
    /* the dotted line on the pitch is the flight the ball is about to take */
    var pvp = setPiecePlan(m, sp, Math.max(0.2, sp.charge || 0.35));
    if (pvp && pvp.plan) {
      var pvpts = [], pvi, pvT = pvp.plan.T;
      for (pvi = 0; pvi <= 16; pvi++) {
        var pvt = (pvi / 16) * pvT;
        pvpts.push({ x: b.x + pvp.plan.vx * pvt, y: b.y + pvp.plan.vy * pvt,
                     z: 0.02 + pvp.plan.vz * pvt - 0.5 * 19 * pvt * pvt });
      }
      sp.preview = pvpts;
    } else sp.preview = null;
    if (sp.type === 'throwIn' && !sp.target) sp.target = throwTarget(m, sp, sp.aim.x, sp.aim.y);
    if ((sp.charge > 0 && !FB.input.shootHeld && !crossHeld) || sp.t > 8) deliverSetPiece(m, sp);
  }

  /* item 13: the second taker stands over it with him, so either can strike it */
  function secondTaker(m, sp) {
    var b = m.ball, best = null, bd = 1e9;
    if (sp.alt && !sp.alt.off && Math.hypot(sp.alt.x - b.x, sp.alt.y - b.y) < 8) return sp.alt;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== sp.team || q === sp.player || q.isGK || q.off) continue;
      var d = Math.hypot(q.x - b.x, q.y - b.y);
      if (d < bd && d < 14) { bd = d; best = q; }
    }
    return best;
  }

  /* ---------------- ball flight ---------------- */
  /* One arc, worked out from the same gravity the ball obeys (19 in ballStep). Give it
     where the ball starts, where it should arrive and how high it should be when it gets
     there, and it returns the velocity for that. clearAt/clearZ is the extra demand a
     free kick has: at that distance along the way the ball must still be above that
     height, which is what lifts it over the wall and back down under the bar. */
  function flightPlan(sx, sy, sz, tx, ty, tz, opts) {
    opts = opts || {};
    var d = Math.hypot(tx - sx, ty - sy);
    var T = opts.T || clamp(0.55 + d * (opts.hangPerM || 0.028),
                            opts.minT || 0.55, opts.maxT || 2.0);
    var vz = 0, wallZ = 0, tries = 0;
    while (true) {
      vz = (tz - sz + 0.5 * 19 * T * T) / T;
      if (opts.clearAt > 0) {
        var horiz = d / Math.max(0.001, T);
        var tw = Math.min(T * 0.95, opts.clearAt / Math.max(0.001, horiz));
        wallZ = sz + vz * tw - 0.5 * 19 * tw * tw;
        if (wallZ < opts.clearZ && tries < 7) { T *= 1.08; tries++; continue; }
      }
      break;
    }
    return { vx: (tx - sx) / T, vy: (ty - sy) / T, vz: vz, T: T, d: d,
             apex: sz + Math.max(0, vz) * Math.max(0, vz) / 38, wallZ: wallZ, tries: tries };
  }

  /* the man a floated free kick is aimed at: the nearest teammate in the box to the aim */
  function boxTarget(m, sp) {
    var P = m.pitch, best = null, bd = 1e9;
    var gy = sp.player ? sp.player.attackY * (P.l / 2) : -P.l / 2;
    var ax = sp.aim ? sp.aim.x : 0, ay = sp.aim ? sp.aim.y : gy;
    for (var i = 0; i < m.players.length; i++) {
      var q = m.players[i];
      if (q.team !== sp.team || q.isGK || q === sp.player || q.off) continue;
      if (Math.abs(q.y - gy) > P.boxD + 6) continue;
      if (Math.abs(q.x) > P.boxW / 2 + 8) continue;
      var d = Math.hypot(q.x - ax, q.y - ay);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  /* the flight a set piece is going to take: from the flag or the spot, up, and down
     where it is aimed. One function so the dotted line on the pitch and the ball itself
     cannot disagree, and so every one of them is a real arc rather than a guess. */
  function setPiecePlan(m, sp, power) {
    var P = m.pitch, b = m.ball, taker = sp.player;
    if (sp.type !== 'corner' && sp.type !== 'freeKick') return null;
    var aimX = clamp(sp.aim ? sp.aim.x : 0, -P.w / 2 + 1.5, P.w / 2 - 1.5);
    var aimY = clamp(sp.aim ? sp.aim.y : 0, -P.l / 2 + 1.5, P.l / 2 - 1.5);
    var gy = taker ? taker.attackY * (P.l / 2) : -P.l / 2;
    if (sp.type === 'corner') {
      var tgt = sp.target;
      var cx = clamp(tgt ? tgt.x + tgt.vx * 0.45 : aimX, -P.w / 2 + 1.5, P.w / 2 - 1.5);
      var cy = clamp(tgt ? tgt.y + tgt.vy * 0.45 : aimY, -P.l / 2 + 1.5, P.l / 2 - 1.5);
      // a corner swung in at the near post is flatter and quicker than one floated to the far
      var near = Math.abs(cy - gy) < 7;
      var hang = (near ? 0.024 : 0.030) * (1.25 - (power || 0.7) * 0.45);
      return { kind: 'corner', target: tgt,
               plan: flightPlan(b.x, b.y, 0.02, cx, cy, near ? 1.9 : 1.65,
                                { minT: 0.8, maxT: 2.0, hangPerM: hang }) };
    }
    /* where the aim points, not how far away the ring is: the ring sits at most 19 units
       from the ball, so a free kick from 30 out could never be aimed *at* the goal. What
       matters is whether the line you are pointing down crosses the goal line in the mouth. */
    var adx = aimX - b.x, ady = aimY - b.y, toGoal = gy - b.y;
    var crossX = null;
    if (Math.abs(ady) > 0.06 && toGoal / ady > 0) crossX = b.x + adx * (toGoal / ady);
    var atMouth = crossX !== null && Math.abs(crossX) < P.goalW * 0.85;
    if (sp.loft) {
      var boxMan = boxTarget(m, sp);
      return { kind: 'loft', target: boxMan,
               plan: flightPlan(b.x, b.y, 0.05,
                                boxMan ? clamp(boxMan.x, -P.w / 2 + 1.5, P.w / 2 - 1.5) : aimX,
                                boxMan ? clamp(boxMan.y, -P.l / 2 + 1.5, P.l / 2 - 1.5) : aimY,
                                1.8, { minT: 0.95, maxT: 2.0, hangPerM: 0.033 }) };
    }
    if (atMouth) {
      // over the wall: above 3.15 at 9.15 units out (a jumping wall reaches about 3), then under the bar
      var gxF = clamp(crossX, -P.goalW * 0.46, P.goalW * 0.46);
      var distGoal = Math.hypot(gxF - b.x, gy - b.y);
      return { kind: 'shot', target: null,
               plan: flightPlan(b.x, b.y, 0.05, gxF, gy + (taker ? taker.attackY * 0.7 : 0), 1.05,
                                { T: clamp(distGoal / (15 + (power || 0.7) * 12), 0.55, 1.7),
                                  clearAt: 9.15, clearZ: 3.15 }) };
    }
    return { kind: 'drive', target: null,
             plan: flightPlan(b.x, b.y, 0.05, aimX, aimY, 0.9,
                              { minT: 0.5, maxT: 1.2, hangPerM: 0.016 }) };
  }

  function deliverSetPiece(m, sp) {
    var b = m.ball, taker = sp.player, P = m.pitch;
    var power = clamp(0.55 + (sp.charge || 0) * 0.45, 0.55, 1);
    var a = Math.atan2(sp.aim.y - b.y, sp.aim.x - b.x);
    var corner = sp.type === 'corner';
    m.setPiece = null;
    m.charge = 0;
    m.state = 'play';
    if (taker && sp.type === 'throwIn') {
      // thrown, not kicked: a lob off his hands, slower and flatter than a corner
      var tt = sp.target;
      var dist2 = tt ? Math.hypot(tt.x - b.x, tt.y - b.y) : 12;
      var T2 = clamp(0.55 + dist2 * 0.028, 0.6, 1.1);
      var tx2 = tt ? clamp(tt.x, -P.w / 2 + 1, P.w / 2 - 1) : clamp(b.x + (b.x > 0 ? -10 : 10), -P.w / 2 + 1, P.w / 2 - 1);
      var ty2 = tt ? clamp(tt.y, -P.l / 2 + 1, P.l / 2 - 1) : b.y;
      b.owner = null;
      b.vx = (tx2 - b.x) / T2;
      b.vy = (ty2 - b.y) / T2;
      b.z = 2.2;
      b.vz = (1.1 - b.z + 0.5 * 19 * T2 * T2) / T2;
      b.curve = 0;
      b.shotInfo = null;
      b.last = taker; b.lastTeam = taker.team;
      taker.touchLock = 0.3;
      m.poss = taker.team;
      m.passTo = tt; m.passT = 1.6;
      m.onEvent('play', {});
      return;
    }
    if (taker && (sp.type === 'corner' || sp.type === 'freeKick')) {
      /* item 14: every set piece leaves the ground on a real arc, and the plan it is
         kicked from is the same one the dotted line on the pitch is drawn from */
      var spp = setPiecePlan(m, sp, power);
      if (spp) {
        var pl = spp.plan;
        b.owner = null;
        b.vx = pl.vx; b.vy = pl.vy; b.vz = pl.vz; b.z = 0.02;
        b.curve = spp.kind === 'corner' ? -(sp.curl || 0) * 2.2 : 0;
        b.shotInfo = null; b._kc = 0;
        b.last = taker; b.lastTeam = taker.team;
        taker.touchLock = 0.22;
        m.poss = taker.team;
        m.passTo = spp.target || null;
        m.passT = spp.target ? 2.0 : 0;
        m.lastFlight = { kind: spp.kind, apex: pl.apex, T: pl.T, wallZ: pl.wallZ };
        puff(m, b.x, b.y, 3);
        if (FB.Audio) FB.Audio.kick(Math.min(1, Math.hypot(pl.vx, pl.vy) / 30));
        /* the wall jumps at the strike, so a low one can be charged down and a lifted one can clear them */
        for (var dw = 0; dw < m.players.length; dw++) {
          var dp = m.players[dw];
          if (dp.team === taker.team || dp.isGK || dp.off) continue;
          if (Math.hypot(dp.x - b.x, dp.y - b.y) < 13) dp.hopT = 0.5;
        }
        if (spp.kind === 'shot') sp.shoot = true;
        if (sp.shoot) {
          // a struck free kick is a shot: the keeper can save it and it counts
          // item 13: the curl is the taker's, and only the AI improvises
          var crl = sp.curl || 0;
          m.ball.curve = Math.abs(crl) > 0.12 ? -crl * 12 : rand(-0.7, 0.7);
          m.ball.shotInfo = { team: taker.team, atGoal: true, counted: false, by: taker };
          m.stats.shots[taker.team]++;
          if (FB.Audio && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.45);
        }
      }
    }
    m.onEvent('play', {});
  }

  function restartAt(m, type, team, x, y, preferred) {
    if (m.extra && m.extraLeft <= 0) { endHalf(m); return; }
    var P = m.pitch;
    m.state = 'restart';
    m.timer = type === 'goalKick' ? 1.1 : 0.95;
    m.ball.owner = null;
    m.ball.x = clamp(x, -P.w / 2 + 0.3, P.w / 2 - 0.3);
    m.ball.y = clamp(y, -P.l / 2 + 0.3, P.l / 2 - 0.3);
    m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.z = 0;
    m.ball.lastTeam = 1 - team;
    m.offsideFlag = null;

    var best = null, bd = 1e9;
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (p.team !== team) continue;
      if (p.isGK && type !== 'goalKick') continue;
      var d = Math.hypot(p.x - m.ball.x, p.y - m.ball.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) {
      for (var k = 0; k < m.players.length; k++) if (m.players[k].team === team && m.players[k].isGK) best = m.players[k];
    }
    // the man who was fouled takes his own free kick when he is close enough
    if (type === 'freeKick' && preferred && preferred.team === team && !preferred.isGK &&
        Math.hypot(preferred.x - m.ball.x, preferred.y - m.ball.y) < 9) {
      best = preferred;
    }
    if (best) {
      var inward = type === 'throwIn' ? -Math.sign(m.ball.x || 1) : 0;
      if (type === 'freeKick') {
        // standing on it, not beside it: the ball and the taker are the same spot
        best.x = m.ball.x; best.y = m.ball.y - (best.attackY || 0) * 0.55;
      } else {
        best.x = m.ball.x + inward * 0.9;
        best.y = m.ball.y + (type === 'goalKick' ? best.attackY * 1.4 : (RNG() < 0.5 ? -0.4 : 0.4));
      }
      best.vx = best.vy = 0;
      best.touchLock = 0;
      m.restart = { type: type, team: team, player: best };
      // the guide belongs to the taker and nobody else, so no second player owns the aim line
      if (m.human && team === m.userTeam) { m.ctrl = best; m.ctrlLock = 0.5; m.charge = 0; }
    }
    // a free kick near goal gets a wall
    if (type === 'freeKick') {
      var dTeam = 1 - team;
      var dGoalY = -m.teams[dTeam].attackY * (P.l / 2);
      var dxg = 0 - m.ball.x, dyg = dGoalY - m.ball.y;
      var dist = Math.hypot(dxg, dyg);
      if (dist < 34 && dist > 6) {
        var ux = dxg / dist, uy = dyg / dist;
        var px2 = -uy, py2 = ux;
        var wallX = m.ball.x + ux * 9.15, wallY = m.ball.y + uy * 9.15;
        var cand = [];
        for (var w = 0; w < m.players.length; w++) {
          var wp = m.players[w];
          if (wp.team !== dTeam || wp.isGK || wp === best) continue;
          cand.push({ p: wp, d: Math.hypot(wp.x - wallX, wp.y - wallY) });
        }
        cand.sort(function (a2, b2) { return a2.d - b2.d; });
        for (var wi = 0; wi < Math.min(3, cand.length); wi++) {
          var wq = cand[wi].p;
          var off = (wi - 1) * 0.85;
          wq.x = wallX + px2 * off;
          wq.y = wallY + py2 * off;
          wq.vx = wq.vy = 0;
          wq.dir = Math.atan2(-uy, -ux);
        }
      }
    }
    // the wall is set the moment the kick is given: nobody starts inside the legal distance
    if (type === 'freeKick') {
      var kTeam = 1 - team;
      for (var kk = 0; kk < m.players.length; kk++) {
        var kp = m.players[kk];
        if (kp.team !== kTeam || kp.isGK) continue;
        var kdx = kp.x - m.ball.x, kdy = kp.y - m.ball.y, kd = Math.hypot(kdx, kdy);
        if (kd < 9.15) {
          if (kd < 0.05) { kdx = 0; kdy = (kp.attackY || 1) * -1; kd = 1; }
          kp.x = m.ball.x + (kdx / kd) * 9.15;
          kp.y = m.ball.y + (kdy / kd) * 9.15;
          kp.vx = kp.vy = 0;
        }
      }
    }
    m.poss = team;
    m.onEvent('restart', { type: type, team: team });

    // a throw-in is a throw: the man stands on the touchline with the ball in his hands
    if (type === 'throwIn' && best) {
      m.state = 'setpiece';
      m.setPiece = {
        type: 'throwIn', team: team, player: best, t: 0, charge: 0,
        ai: !(m.human && team === m.userTeam), aim: null
      };
      m.ball.owner = null;
      m.ball.vx = m.ball.vy = m.ball.vz = 0;
      m.ball.z = 2.2;
      m.charge = 0;
      return;
    }

    // the AI takes its corners properly too: a delivery into the box, not a dribble from the flag
    if (type === 'corner' && best && !(m.human && team === m.userTeam)) {
      var agy = best.attackY * (P.l / 2);
      m.state = 'setpiece';
      m.setPiece = {
        type: type, team: team, player: best, t: 0, charge: 0, ai: true,
        aim: { x: rand(-P.goalW * 0.55, P.goalW * 0.55), y: agy - best.attackY * rand(5, 9) }
      };
      m.ball.owner = null;
      m.ball.x = best.x; m.ball.y = best.y;
      m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.z = 0;
      m.charge = 0;
      placeCorner(m, team);
      return;
    }

    // the AI has a go from a free kick in range, once the wall is set
    if (type === 'freeKick' && best && !(m.human && team === m.userTeam)) {
      var fgy = best.attackY * (P.l / 2);
      var fdist = Math.hypot(best.x, fgy - best.y);
      if (fdist < 30 && fdist > 9) {
        m.state = 'setpiece';
        m.setPiece = {
          type: type, team: team, player: best, t: 0, charge: 0, ai: true, shoot: true,
          aim: { x: rand(-P.goalW * 0.45, P.goalW * 0.45), y: fgy }
        };
        m.ball.owner = null;
        m.ball.x = best.x; m.ball.y = best.y;
        m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.z = 0;
        m.charge = 0;
        return;
      }
    }

    if (m.human && team === m.userTeam && best && (type === 'corner' || type === 'freeKick')) {
      m.state = 'setpiece';
      m.setPiece = { type: type, team: team, player: best, t: 0, charge: 0, aim: null };
      m.ball.owner = null;
      m.ball.x = best.x; m.ball.y = best.y;
      m.ball.vx = m.ball.vy = m.ball.vz = 0; m.ball.z = 0;
      m.charge = 0;
      if (type === 'corner') placeCorner(m, team);
    }
  }

  FB.restartAt = restartAt;
  FB.secondTaker = secondTaker;


  /* a corner is set up, not jogged to: the box is packed the moment the kick is given */
  function placeCorner(m, team) {
    var P = m.pitch, atk = m.teams[team].attackY, gy = atk * (P.l / 2);
    var spots = [[P.goalW * 0.55, 4.0], [-P.goalW * 0.55, 5.0], [0, 9.0],
                 [P.goalW * 0.2, 13.0], [-P.goalW * 0.75, 11.0]];
    var taker = m.restart && m.restart.player;
    var mine = m.players.filter(function (p) { return p.team === team && !p.isGK && !p.off && p !== taker; });
    var i, j;
    for (i = 0; i < mine.length && i < spots.length; i++) {
      var p = mine[i];
      p.x = clamp(spots[i][0], -P.w / 2 + 1, P.w / 2 - 1);
      p.y = gy - atk * spots[i][1];
      p.vx = p.vy = 0;
      p.dir = Math.atan2(-(0 - p.x), -(gy - p.y));
    }
    for (j = spots.length; j < mine.length; j++) {
      var q = mine[j];
      q.x = clamp(q.slot.x * P.w * 0.35, -P.goalW * 2, P.goalW * 2);
      q.y = gy - atk * 26;
      q.vx = q.vy = 0;
    }
    var def = m.players.filter(function (p) { return p.team !== team && !p.isGK && !p.off; });
    for (i = 0; i < def.length && i < spots.length + 2; i++) {
      var d = def[i];
      if (i < spots.length && mine[i]) {
        d.x = mine[i].x * 0.72;
        d.y = gy - atk * (spots[i][1] - 1.7);
      } else {
        d.x = (i % 2 ? -1 : 1) * P.goalW * 0.8;
        d.y = gy - atk * 0.9;
      }
      d.vx = d.vy = 0;
    }
    var gk = m.players.filter(function (p) { return p.team !== team && p.isGK; })[0];
    if (gk) { gk.x = 0; gk.y = gy - atk * 0.8; gk.vx = gk.vy = 0; }
  }

  function scoreGoal(m, team) {
    var shot = m.ball.shotInfo;
    if (shot && !shot.counted) { m.stats.onTarget[shot.team]++; shot.counted = true; }
    else { m.stats.shots[team]++; m.stats.onTarget[team]++; }
    // the man who struck it gets the goal even if the keeper got a hand to it on the way in
    var scorer = (shot && shot.by && shot.by.team === team) ? shot.by : (m.ball.last || null);
    // a keeper who pushes a shot into his own net has not scored: the man who struck it has
    if (scorer && scorer.team !== team && scorer.isGK) {
      if (shot && shot.by && shot.by.team === team) scorer = shot.by;
      else if (m.ball.lastShot && m.ball.lastShot.team === team) scorer = m.ball.lastShot;
    }
    var sName = scorer ? (scorer.name && scorer.name[FB.lang] ? scorer.name[FB.lang] : (scorer.name && scorer.name.ar) || '') : '';
    if (scorer && scorer.team === team) scorer.nGoal = (scorer.nGoal || 0) + 1;
    m.scorers.push({
      team: team,
      name: sName,
      num: scorer ? scorer.num : 0,
      og: !scorer || scorer.team !== team,
      minute: Math.max(1, Math.round(((m.half === 1 ? 0 : m.halfLen) + m.clock) / (m.halfLen * 2) * 90))
    });
    m.lastScorer = scorer || null;
    // he celebrates his own goal: a knee slide, arms wide, or a jump
    if (scorer) {
      var celType = ['slide', 'arms', 'jump'][Math.floor(RNG() * 3)];
      scorer.celeb = { type: celType, t: 2.6 };
    }
    /* item 6: keep what just happened, and play it back after the celebration */
    var recs = (m.rec && m.rec.frames) ? m.rec.frames.slice(0) : [];
    m.replay = null;
    if (recs.length > 6) {
      var peak = 0;
      for (var fi = 0; fi < recs.length; fi++) {
        var fsp = Math.hypot(recs[fi][3], recs[fi][4]);
        if (fsp > peak) peak = fsp;
      }
      var fo = (shot && shot.from) ? shot.from : { x: recs[0][0], y: recs[0][1] };
      var gy2 = team === 0 ? -m.pitch.l / 2 : m.pitch.l / 2;
      m.replay = { frames: recs, t: 0, dur: recs.length / 30,
                   dist: Math.hypot(m.ball.x - fo.x, gy2 - fo.y), speed: peak * 3.6 };
    }
    m.score[team]++;
    m.lastGoalTeam = team;
    m.state = 'goal';
    m.timer = 2.9;
    m.celebrate = 0;
    m.shake = 1;
    m.flash = 1;
    m.ball.owner = null;
    m.ball.vx *= 0.2; m.ball.vy *= 0.2;
    if (FB.Audio) FB.Audio.goal();
    puff(m, m.ball.x, m.ball.y, 14);
    m.onEvent('goal', { team: team, score: m.score.slice(), scorer: m.scorers[m.scorers.length - 1] });
  }
  FB.scoreGoal = scoreGoal;

  FB.startSlide = startSlide;
})();
