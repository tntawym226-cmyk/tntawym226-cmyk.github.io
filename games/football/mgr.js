/* EGYPTIAN LEAGUE · وضع المدرب · mgr: a career on top of the same match engine.
   You take one club, the board sets the target, and the season runs eighteen
   league rounds plus the Egypt Cup. Your own match is played by engine.js with
   no human in it (the same physics, the same events); every other match is
   settled on the squads' ratings. Nothing here touches the arcade save:
   its own localStorage key, its own squads, its own money. */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});
  var KEY = 'fbd-mgr-v1';
  var DIV = [0, 1];
  var ROUNDS = 18;                 /* ten clubs a division: eighteen rounds, home and away */
  var SQUAD_N = 20, MAX_SQ = 24, MIN_SQ = 14;
  var WEEKS_CUP = { 2: 0, 6: 1, 10: 2, 14: 3, 17: 4 };   /* after these league rounds a cup round is played */
  var CUP_NAMES = ['round1', 'round16', 'quarter', 'semi', 'final'];

  /* ---------------- small helpers ---------------- */
  function r2(n) { return Math.round(n * 10) / 10; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  /* the coach mode's own words; anything it does not name falls through to the
     game's dictionary, so the two never drift apart */
  var MSTR = { ar: {}, en: {} };
  function t(k) {
    var d = MSTR[lang()] || MSTR.ar;
    if (d[k] != null) return d[k];
    return FB.t ? FB.t(k) : k;
  }
  function lang() { return FB.lang === 'en' ? 'en' : 'ar'; }
  function clubById(id) {
    for (var i = 0; i < FB.TEAMS.length; i++) if (FB.TEAMS[i].id === id) return FB.TEAMS[i];
    for (var j = 0; j < (FB.AFRICA || []).length; j++) if (FB.AFRICA[j].id === id) return FB.AFRICA[j];
    return null;
  }
  function clubIdx(id) { for (var i = 0; i < FB.TEAMS.length; i++) if (FB.TEAMS[i].id === id) return i; return -1; }
  function clubName(id) { var c = clubById(id); return c ? (lang() === 'en' ? (c.en || c.ar) : (c.ar || c.en)) : id; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function num(v) { return FB.dig ? FB.dig(v) : String(v); }
  function money(v) { return num(r2(v).toFixed(1)) + ' ' + t('mgrMillion'); }
  /* one percent sign, one place: an LTR isolate keeps the sign left of the digits the same
     way in every run of Arabic, instead of drifting to the other side of the number. */
  /* the number first, then the sign: an Arabic paragraph reads the isolate left to right,
     so "%58" printed the percent before the figure it belongs to */
  function pct(v) { return '\u2066' + num(v) + '%\u2069'; }

  /* ---------------- squads ----------------
     The ratings use the same numbers the arcade's transfer market uses, so a
     player is worth in the career what he is worth in the market. A club whose
     real squad we have keeps those eleven by name; the places past them are
     men with a number and a position and no name, because the site never puts
     an invented name in a real club's squad. A club with no sourced squad at
     all gets invented men, the way the African clubs already do. */
  var FIRST = ['محمد', 'أحمد', 'محمود', 'كريم', 'عمر', 'يوسف', 'مصطفى', 'حسين', 'إسلام', 'شادي',
    'طارق', 'زياد', 'مروان', 'أيمن', 'رامي', 'سيف', 'أدهم', 'بلال', 'حمزة', 'عمرو',
    'وليد', 'هاني', 'معاذ', 'فادي', 'نادر', 'خالد', 'إبراهيم', 'عبد الله', 'يحيى', 'سامح'];
  var LAST = ['عبد الرحمن', 'الشناوي', 'فتحي', 'السعيد', 'حمدي', 'مرسي', 'جابر', 'عادل', 'شعبان', 'صبحي',
    'حسن', 'علي', 'سالم', 'زكي', 'رشدي', 'لطفي', 'سعيد', 'منصور', 'غالي', 'توفيق',
    'بدوي', 'الدسوقي', 'العشري', 'الشامي', 'نجيب', 'فهمي', 'حجازي', 'سليمان', 'عوض', 'بركات'];
  var FIRST_EN = ['Mohamed', 'Ahmed', 'Mahmoud', 'Karim', 'Omar', 'Youssef', 'Mostafa', 'Hussein', 'Islam', 'Shady',
    'Tarek', 'Ziad', 'Marwan', 'Ayman', 'Ramy', 'Seif', 'Adham', 'Belal', 'Hamza', 'Amr',
    'Walid', 'Hany', 'Moaz', 'Fady', 'Nader', 'Khaled', 'Ibrahim', 'Abdullah', 'Yahia', 'Sameh'];
  var LAST_EN = ['Abdelrahman', 'El Shenawy', 'Fathy', 'El Said', 'Hamdy', 'Morsi', 'Gaber', 'Adel', 'Shaban', 'Sobhy',
    'Hassan', 'Ali', 'Salem', 'Zaki', 'Roshdy', 'Lotfy', 'Said', 'Mansour', 'Ghali', 'Tawfik',
    'Badawy', 'El Desouky', 'El Ashry', 'El Shamy', 'Naguib', 'Fahmy', 'Hegazy', 'Soliman', 'Awad', 'Barakat'];
  var POS_ORDER = { GK: 0, DF: 1, MF: 2, FW: 3 };
  var WANT = { GK: 2, DF: 6, MF: 6, FW: 6 };

  function ageFromBd(bd) {
    var p = String(bd || '').split('-');
    if (p.length < 3) return null;
    var y = +p[0], m = +p[1] - 1, d = +p[2];
    var now = new Date();
    var a = now.getFullYear() - y;
    if (now.getMonth() < m || (now.getMonth() === m && now.getDate() < d)) a--;
    return a > 14 && a < 46 ? a : null;
  }

  /* the seven things a player is good at, 0..1, from his rating and his position */
  function attrsFor(pos, ovr, rnd) {
    var base = clamp((ovr - 46) / 34, 0.05, 1);          /* 46 .. 80 */
    function bump(k) { return (rnd() - 0.5) * 0.14 + k; }
    var a = {
      pace: bump(base + (pos === 'FW' ? 0.10 : (pos === 'GK' ? -0.34 : (pos === 'DF' ? 0.02 : 0)))),
      control: bump(base + (pos === 'MF' ? 0.10 : (pos === 'FW' ? 0.07 : (pos === 'GK' ? -0.34 : -0.04)))),
      pass: bump(base + (pos === 'MF' ? 0.12 : (pos === 'FW' ? -0.03 : (pos === 'GK' ? -0.40 : 0.01)))),
      shoot: bump(base + (pos === 'FW' ? 0.17 : (pos === 'MF' ? -0.02 : (pos === 'GK' ? -0.48 : -0.16)))),
      tackle: bump(base + (pos === 'DF' ? 0.14 : (pos === 'MF' ? 0.05 : (pos === 'GK' ? -0.42 : -0.14)))),
      gk: pos === 'GK' ? clamp(0.45 + base * 0.5, 0.2, 1) : 0.08,
      fit: clamp(0.45 + base * 0.5, 0.2, 1)
    };
    ['pace', 'control', 'pass', 'shoot', 'tackle', 'fit'].forEach(function (k) { a[k] = clamp(a[k], 0.05, 1); });
    return a;
  }

  function careerSquad(club) {
    var idx = clubIdx(club.id);
    var real = idx >= 0 ? FB.squad(idx, SQUAD_N) : [];
    var invented = FB.squadClub(club, SQUAD_N);          /* a club with no sourced squad gets its own men */
    var rnd = FB.seeded(4207 + hash(club.id) % 90000);
    var out = [], counts = { GK: 0, DF: 0, MF: 0, FW: 0 }, usedNo = {};
    function spare() {
      var best = 'FW', gap = -99;
      ['GK', 'DF', 'MF', 'FW'].forEach(function (k) { if (WANT[k] - counts[k] > gap) { gap = WANT[k] - counts[k]; best = k; } });
      return best;
    }
    for (var i = 0; i < SQUAD_N; i++) {
      var src = real[i] || null;
      var nm = src && src.ar ? src : (real.length ? null : invented[i]);
      var pos = (src && src.pos) || (nm && nm.pos) || spare();
      counts[pos] = (counts[pos] || 0) + 1;
      var starter = i < 11;
      var age = src && src.bd ? ageFromBd(src.bd) : (nm ? 19 + Math.floor(rnd() * 13) : null);
      var ovr = Math.round(46 + club.str * 2.6 + rnd() * 10 + (starter ? 6 : 0) - (age && age > 32 ? (age - 32) * 0.8 : 0));
      var val = r2(0.30 * Math.exp((ovr - 52) / 8.5) * (age && age <= 23 ? 1.35 : (age && age >= 31 ? 0.62 : 1)) * (0.94 + rnd() * 0.12));
      var no = (src && src.no) || 0;
      if (!no || usedNo[no]) { no = 2; while (usedNo[no]) no++; }
      usedNo[no] = 1;
      out.push({
        pid: club.id + '-' + (i + 1),
        ar: nm ? (nm.ar || '') : '', en: nm ? (nm.en || '') : '',
        no: no, pos: pos, age: age, real: !!(src && src.ar),
        ovr: ovr, val: val, wage: Math.round(val * 6 + 5), yrs: 1 + Math.floor(rnd() * 4),
        att: attrsFor(pos, ovr, rnd)
      });
    }
    return out;
  }

  function playerName(p) {
    if (!p) return '';
    var n = lang() === 'en' ? (p.en || p.ar) : (p.ar || p.en);
    if (n) return n;
    /* the squad source names eleven men; the rest are real shirts with no name we can
       stand behind, so they are called what they are - a player, with his number */
    return t('mgrPlayerFallback') + ' ' + num(p.no);
  }
  function posLabel(pos) { return t('mgrPos' + pos); }

  /* ---------------- the career save ---------------- */
  var st = null;

  function emptyTable(ids) {
    var o = {};
    ids.forEach(function (id) { o[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; });
    return o;
  }
  /* a double round robin: the circle method, then the same rounds with the
     venues swapped, so every club plays every other one at home and one away */
  function makeRounds(ids) {
    var list = ids.slice(), n = list.length, out = [], i;
    for (var r = 0; r < n - 1; r++) {
      var pairs = [];
      for (i = 0; i < n / 2; i++) {
        var a = list[i], b = list[n - 1 - i];
        pairs.push(r % 2 ? [b, a] : [a, b]);
      }
      out.push(pairs);
      list.splice(1, 0, list.pop());
    }
    var back = out.map(function (rd) { return rd.map(function (p) { return [p[1], p[0]]; }); });
    return out.concat(back);
  }
  function divClubs(d) {
    var out = [];
    FB.TEAMS.forEach(function (c) { if ((c.div || 0) === d) out.push(c.id); });
    return out;
  }
  function strengthOf(id) {
    var sq = st && st.squads && st.squads[id];
    if (sq && sq.length) {
      var sorted = sq.slice().sort(function (a, b) { return b.ovr - a.ovr; });
      var n = Math.min(11, sorted.length), s = 0;
      for (var i = 0; i < n; i++) s += sorted[i].ovr;
      return n ? s / n : 60;
    }
    var c = clubById(id);
    return c ? 46 + (c.str || 5) * 2.6 + 6 : 60;
  }

  function buildCup(seed) {
    var ids = FB.TEAMS.map(function (c) { return c.id; });
    /* strongest twelve sit out the first round; the other eight play it */
    var byStr = ids.slice().sort(function (a, b) { return strengthOf(b) - strengthOf(a); });
    var byes = byStr.slice(0, 12), first = byStr.slice(12);
    var pairs = [[first[0], first[1]], [first[2], first[3]], [first[4], first[5]], [first[6], first[7]]];
    return {
      seed: seed,
      rounds: [{ name: CUP_NAMES[0], pairs: pairs, winners: [null, null, null, null], carried: byes, open: false, userTie: null }],
      winner: null
    };
  }
  /* the cup's next round: winners plus the clubs that were waiting */
  function cupNext(cup) {
    var last = cup.rounds[cup.rounds.length - 1];
    var list = [], i;
    for (i = 0; i < last.pairs.length; i++) {
      var w = last.winners[i];
      if (!w) return false;                       /* a tie is still open */
      list.push(w);
    }
    if (last.carried && last.carried.length) list = list.concat(last.carried);
    if (list.length === 1) { cup.winner = list[0]; return true; }
    var pairs = [];
    for (i = 0; i + 1 < list.length; i += 2) pairs.push([list[i], list[i + 1]]);
    if (i < list.length) pairs.push([list[i], null]);     /* a bye, if the draw is odd */
    cup.rounds.push({ name: CUP_NAMES[Math.min(4, cup.rounds.length)], pairs: pairs,
      winners: pairs.map(function () { return null; }), carried: [], open: false, userTie: null });
    return true;
  }

  function newSeason(clubId, seasonNo, prev) {
    var divs = {};
    FB.TEAMS.forEach(function (c) { divs[c.id] = (c.div || 0); });
    var fixtures = {}, tables = {};
    [0, 1].forEach(function (d) {
      var ids = divClubs(d);
      fixtures[d] = makeRounds(ids);
      tables[d] = emptyTable(ids);
    });
    var sq = {};
    FB.TEAMS.forEach(function (c) { sq[c.id] = careerSquad(c); });
    var money = {};
    FB.TEAMS.forEach(function (c) {
      var d = divs[c.id];
      money[c.id] = d === 0 ? r2(30 + c.str * 5) : r2(10 + c.str * 3);
    });
    var cal = [];
    for (var r = 0; r < ROUNDS; r++) {
      cal.push({ type: 'league', round: r });
      if (WEEKS_CUP[r] != null) cal.push({ type: 'cup', round: WEEKS_CUP[r] });
    }
    var s = {
      v: 2, clubId: clubId, season: seasonNo || 1, week: 0, calendar: cal,
      divs: divs, fixtures: fixtures, tables: tables, results: { 0: [], 1: [] },
      cup: buildCup(1234 + (seasonNo || 1) * 77), squads: sq, money: money,
      tactics: defaultTactics(sq[clubId]),
      board: null, window: null, news: [], log: [], offers: [],
      confidence: 60, done: false, history: (prev && prev.history) || []
    };
    s.board = makeBoard(s);
    return s;
  }
  function defaultTactics(squad) {
    var form = '4-3-3';
    return { formation: form, xi: pickXI(squad, form), style: { line: 0, press: 1, tempo: 1, risk: 1 } };
  }
  /* the best eleven for a shape: a keeper, then the men whose position the slot
     wants, best rating first; anyone left fills the gaps by rating */
  function pickXI(squad, formation) {
    var slots = (FB.FORMATIONS[11] || {})[formation] || [];
    var ROLE = { GK: 'GK', CB: 'DF', RB: 'DF', LB: 'DF', DM: 'MF', CM: 'MF', RM: 'MF', LM: 'MF', AM: 'MF', RW: 'FW', LW: 'FW', ST: 'FW', CF: 'FW' };
    /* a man with a name starts ahead of a man without one: the eleven on the pitch are
       the club's own players, and an unnamed shirt in the line-up reads as a hole */
    var pool = (squad || []).slice().sort(function (a, b) {
      var an = (a.ar || a.en) ? 1 : 0, bn = (b.ar || b.en) ? 1 : 0;
      return (bn - an) || (b.ovr - a.ovr);
    });
    var used = {}, xi = [];
    slots.forEach(function (sl) {
      var want = ROLE[sl.r], best = null;
      for (var i = 0; i < pool.length; i++) {
        var p = pool[i];
        if (used[p.pid]) continue;
        if (p.pos === want) { best = p; break; }
      }
      if (!best) for (var j = 0; j < pool.length; j++) if (!used[pool[j].pid]) { best = pool[j]; break; }
      if (best) { used[best.pid] = 1; xi.push(best.pid); }
    });
    return xi;
  }
  function squadOf(id) { return (st.squads[id] || []).slice(); }
  function playerOf(id, pid) {
    var sq = st.squads[id] || [];
    for (var i = 0; i < sq.length; i++) if (sq[i].pid === pid) return sq[i];
    return null;
  }
  function xiPlayers(id) {
    var sq = squadOf(id), out = [];
    (st.tactics && st.tactics.xi || []).forEach(function (pid) {
      var p = playerOf(id, pid);
      if (p) out.push(p);
    });
    /* a man sold or retired leaves a hole: fill it from the squad, best first */
    if (out.length < 11) {
      var rest = sq.filter(function (p) { return out.indexOf(p) < 0; }).sort(function (a, b) {
        var an = (a.ar || a.en) ? 1 : 0, bn = (b.ar || b.en) ? 1 : 0;
        return (bn - an) || (b.ovr - a.ovr);
      });
      for (var i = 0; out.length < 11 && i < rest.length; i++) out.push(rest[i]);
    }
    return out.slice(0, 11);
  }

  /* ---------------- the board ---------------- */
  function makeBoard(s) {
    var div = s.divs[s.clubId];
    var ids = divClubs(div);
    var ranked = ids.slice().sort(function (a, b) { return strengthOf(b) - strengthOf(a); });
    var rank = ranked.indexOf(s.clubId) + 1;
    var target;
    if (div === 0) {
      if (rank <= 2) target = { pos: 1, cup: 3, key: 'mgrBoardTitle' };
      else if (rank <= 5) target = { pos: 3, cup: 2, key: 'mgrBoardTop3' };
      else if (rank <= 8) target = { pos: 6, cup: 1, key: 'mgrBoardTop6' };
      else target = { pos: 8, cup: 1, key: 'mgrBoardSurvive' };
    } else {
      if (rank <= 2) target = { pos: 1, cup: 1, key: 'mgrBoardPromote' };
      else if (rank <= 6) target = { pos: 3, cup: 1, key: 'mgrBoardTop3' };
      else target = { pos: 8, cup: 0, key: 'mgrBoardSafe' };
    }
    return { target: target, rank: rank, confidence: 60 };
  }

  /* ---------------- table, fixtures, the week ---------------- */
  function rows(div) {
    var tbl = st.tables[div] || {};
    var ids = divClubs(div);
    return ids.map(function (id) {
      var r = tbl[id] || { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
      return { id: id, r: r, pts: r.w * 3 + r.d, gd: r.gf - r.ga };
    }).sort(function (a, b) {
      return b.pts - a.pts || b.gd - a.gd || b.r.gf - a.r.gf || (clubName(a.id) < clubName(b.id) ? -1 : 1);
    });
  }
  function record(div, home, away, gh, ga) {
    var tbl = st.tables[div];
    var a = tbl[home], b = tbl[away];
    if (!a || !b) return;
    a.p++; b.p++; a.gf += gh; a.ga += ga; b.gf += ga; b.ga += gh;
    if (gh > ga) { a.w++; b.l++; } else if (gh < ga) { b.w++; a.l++; } else { a.d++; b.d++; }
  }
  function pois(l, rnd) {
    var L = Math.exp(-l), k = 0, p = 1;
    do { k++; p *= rnd(); } while (p > L && k < 12);
    return k - 1;
  }
  /* every match the manager is not in: two attacks against two defences, home
     advantage as one extra man's worth of rating. Measured against the engine's
     own matches, so the table the manager is in stays honest. */
  function simScore(home, away) {
    var rnd = Math.random;
    var a = strengthOf(home), b = strengthOf(away);
    var ha = 1.32 + (a - b) * 0.085, hb = 1.02 + (b - a) * 0.085;
    return [Math.min(6, pois(Math.max(0.15, ha), rnd)), Math.min(6, pois(Math.max(0.15, hb), rnd))];
  }
  function week() { return st.calendar[st.week] || null; }
  function myFixture() {
    var w = week();
    if (!w || w.type !== 'league') return null;
    var div = st.divs[st.clubId];
    var pairs = (st.fixtures[div] || [])[w.round] || [];
    for (var i = 0; i < pairs.length; i++) {
      if (pairs[i][0] === st.clubId || pairs[i][1] === st.clubId) return pairs[i];
    }
    return null;
  }
  /* the cup tie the manager has to play this week, if the draw gave him one */
  function myCupTie() {
    var w = week();
    if (!w || w.type !== 'cup') return null;
    var r = st.cup.rounds[st.cup.rounds.length - 1];
    if (!r) return null;
    for (var i = 0; i < r.pairs.length; i++) {
      var pr = r.pairs[i];
      if (!r.winners[i] && (pr[0] === st.clubId || pr[1] === st.clubId)) {
        return { round: r, pair: i, home: pr[0], away: pr[1], me: st.clubId, opp: pr[0] === st.clubId ? pr[1] : pr[0] };
      }
    }
    return null;
  }
  function nextMatch() {
    var w = week();
    if (!w) return null;
    if (w.type === 'league') {
      var fx = myFixture();
      if (!fx) return null;
      return { type: 'league', round: w.round, home: fx[0], away: fx[1], me: st.clubId,
               opp: fx[0] === st.clubId ? fx[1] : fx[0], atHome: fx[0] === st.clubId };
    }
    var tie = myCupTie();
    if (tie) return { type: 'cup', round: null, home: tie.home, away: tie.away, me: st.clubId, opp: tie.opp, atHome: tie.home === st.clubId, cupRound: tie.round };
    return null;
  }

  /* ---------------- one week of the season ---------------- */
  /* the manager's own match is played by the engine and comes back as a score;
     every other match of the week is settled here, then the week moves on. */
  function playWeek(res) {
    var w = week();
    if (!w || st.done) return;
    var myId = st.clubId, mine = nextMatch();

    if (w.type === 'league') {
      [0, 1].forEach(function (d) {
        var pairs = (st.fixtures[d] || [])[w.round] || [];
        pairs.forEach(function (p) {
          var sc;
          if (mine && p[0] === mine.home && p[1] === mine.away && d === st.divs[myId]) sc = res;
          else sc = simScore(p[0], p[1]);
          record(d, p[0], p[1], sc[0], sc[1]);
        });
      });
      if (mine) {
        var rowsNow = rows(st.divs[myId]);
        var pos = 0;
        rowsNow.forEach(function (r, i) { if (r.id === myId) pos = i + 1; });
        confidenceFrom(pos);
        if (mine.atHome) st.money[myId] = r2((st.money[myId] || 0) + gate());
      }
    } else {
      /* cup week: the draw's ties, with the manager's own one played by the engine */
      var r = st.cup.rounds[st.cup.rounds.length - 1];
      if (r) {
        for (var i = 0; i < r.pairs.length; i++) {
          if (r.winners[i]) continue;
          var pr = r.pairs[i];
          if (!pr[0] || !pr[1]) { r.winners[i] = pr[0] || pr[1]; continue; }
          var isMine = pr[0] === myId || pr[1] === myId;
          if (isMine && res) {
            var myGoals = pr[0] === myId ? res[0] : res[1];
            var hisGoals = pr[0] === myId ? res[1] : res[0];
            var won = myGoals > hisGoals;
            if (myGoals === hisGoals) won = !!(res.pens && res.pens.won);
            r.winners[i] = won ? myId : (pr[0] === myId ? pr[1] : pr[0]);
          } else {
            r.winners[i] = cupWinner(pr[0], pr[1]);
          }
        }
        cupNext(st.cup);
      }
    }
    st.week++;
    /* a window opens once, and shuts by itself a couple of weeks later */
    var justPlayedLeague = w.type === 'league' ? w.round : -1;
    if (justPlayedLeague === 2) openWindow(1);
    if (justPlayedLeague === 9) openWindow(2);
    if (st.window && st.window.open) {
      st.window.left--;
      if (st.window.left <= 0) closeWindow();
    }
    wages();
    if (st.week >= st.calendar.length) finishSeason();
    save();
  }
  /* a cup tie between two clubs the manager is not managing: decided on the
     squads, and a level tie goes to penalties, which is a coin with the better
     side's thumb on it */
  function cupWinner(a, b) {
    var sa = strengthOf(a) + (Math.random() - 0.5) * 5, sb = strengthOf(b) + (Math.random() - 0.5) * 5;
    return sa >= sb ? a : b;
  }
  function confidenceFrom(pos) {
    var target = st.board.target.pos;
    var delta = target - pos;                 /* ahead of the target is positive */
    st.confidence = clamp(st.confidence + (delta >= 0 ? 2 : -2), 0, 100);
  }

  /* ---------------- money ---------------- */
  function wageBill() {
    var sq = st.squads[st.clubId] || [], s = 0;
    sq.forEach(function (p) { s += p.wage; });
    return s / 1000;                          /* thousand a week into million */
  }
  function wages() {
    var id = st.clubId;
    st.money[id] = r2((st.money[id] || 0) - wageBill());
  }
  function gate() {
    var c = clubById(st.clubId);
    return r2(1.1 + (c ? c.str : 5) * 0.12);
  }

  /* ---------------- the transfer window ---------------- */
  function openWindow(id) {
    st.window = { id: id, open: true, left: 2, targets: makeTargets(id), offers: makeOffers(id) };
    st.news.unshift({ week: st.week, key: 'mgrWindowOpen' });
  }
  function closeWindow() {
    st.window = null;
    st.news.unshift({ week: st.week, key: 'mgrWindowShut' });
  }
  /* who is available, from the other clubs, priced off his value */
  function makeTargets(winId) {
    var rnd = FB.seeded(900 + winId * 31 + st.season * 7);
    var out = [];
    FB.TEAMS.forEach(function (c) {
      if (c.id === st.clubId) return;
      var sq = st.squads[c.id] || [];
      var pool = sq.filter(function (p) { return p.ovr >= 52; });
      pool.sort(function (a, b) { return b.ovr - a.ovr; });
      var take = Math.min(3, pool.length);
      for (var i = 0; i < take; i++) {
        var p = pool[i];
        if (!p || out.some(function (x) { return x.pid === p.pid; })) continue;
        out.push({ pid: p.pid, club: c.id, ask: r2(p.val * (1.05 + rnd() * 0.35)) });
      }
    });
    return out;
  }
  function makeOffers(winId) {
    var rnd = FB.seeded(4400 + winId * 17 + st.season * 13);
    var sq = (st.squads[st.clubId] || []).slice().sort(function (a, b) { return b.ovr - a.ovr; });
    var out = [], others = FB.TEAMS.filter(function (c) { return c.id !== st.clubId; });
    for (var i = 0; i < Math.min(3, sq.length); i++) {
      var p = sq[Math.min(sq.length - 1, i + Math.floor(rnd() * 3))];
      if (!p || out.some(function (x) { return x.pid === p.pid; })) continue;
      var buyer = others[Math.floor(rnd() * others.length)];
      out.push({ pid: p.pid, club: buyer.id, amount: r2(p.val * (0.85 + rnd() * 0.35)) });
    }
    return out;
  }
  function buy(target) {
    if (!st.window || !st.window.open) return { ok: false, why: 'closed' };
    var sq = st.squads[st.clubId] || [];
    if (sq.length >= MAX_SQ) return { ok: false, why: 'full' };
    if ((st.money[st.clubId] || 0) < target.ask) return { ok: false, why: 'money' };
    var from = st.squads[target.club] || [];
    if (from.length <= MIN_SQ) return { ok: false, why: 'thin' };
    var p = null, at = -1;
    for (var i = 0; i < from.length; i++) if (from[i].pid === target.pid) { p = from[i]; at = i; break; }
    if (!p) return { ok: false, why: 'gone' };
    from.splice(at, 1);
    var np = JSON.parse(JSON.stringify(p));
    np.pid = st.clubId + '-n' + (st.squads[st.clubId].length + 1) + '-' + at;
    sq.push(np);
    st.money[st.clubId] = r2(st.money[st.clubId] - target.ask);
    st.money[target.club] = r2((st.money[target.club] || 0) + target.ask);
    st.window.targets = st.window.targets.filter(function (x) { return x.pid !== target.pid; });
    st.news.unshift({ week: st.week, key: 'mgrSigned', name: playerName(np), club: clubName(target.club), fee: target.ask });
    save();
    return { ok: true, player: np };
  }
  function sell(offer) {
    if (!st.window || !st.window.open) return { ok: false, why: 'closed' };
    var sq = st.squads[st.clubId] || [];
    if (sq.length <= MIN_SQ) return { ok: false, why: 'thin' };
    var p = null, at = -1;
    for (var i = 0; i < sq.length; i++) if (sq[i].pid === offer.pid) { p = sq[i]; at = i; break; }
    if (!p) return { ok: false, why: 'gone' };
    sq.splice(at, 1);
    st.tactics.xi = st.tactics.xi.filter(function (x) { return x !== p.pid; });
    if (st.tactics.xi.length < 11) st.tactics.xi = pickXI(sq, st.tactics.formation);
    st.money[st.clubId] = r2((st.money[st.clubId] || 0) + offer.amount);
    var to = st.squads[offer.club] || [];
    to.push(p);
    st.squads[offer.club] = to;
    st.window.offers = st.window.offers.filter(function (x) { return x.pid !== offer.pid; });
    st.news.unshift({ week: st.week, key: 'mgrSold', name: playerName(p), club: clubName(offer.club), fee: offer.amount });
    save();
    return { ok: true };
  }

  /* ---------------- the end of a season ---------------- */
  function cupReachedIndex() {
    var best = -1;
    st.cup.rounds.forEach(function (r, i) {
      (r.pairs || []).forEach(function (pr) {
        if (pr[0] === st.clubId || pr[1] === st.clubId) best = Math.max(best, i);
      });
    });
    return best;
  }
  function prizeFor(pos, div) {
    var base = div === 0 ? 26 : 12;
    return r2(Math.max(2, base - (pos - 1) * (div === 0 ? 2.4 : 1.1)));
  }
  function finishSeason() {
    var div = st.divs[st.clubId];
    var table = rows(div);
    var pos = 1;
    table.forEach(function (r, i) { if (r.id === st.clubId) pos = i + 1; });
    var cupIdx = cupReachedIndex();
    var target = st.board.target;
    var metLeague = pos <= target.pos;
    var metCup = cupIdx >= target.cup;
    var prize = prizeFor(pos, div);
    st.money[st.clubId] = r2((st.money[st.clubId] || 0) + prize);
    var verdict = (metLeague && metCup) ? 'happy' : ((metLeague || metCup) ? 'ok' : 'angry');
    var sacked = !metLeague && (pos > target.pos + 2 || st.confidence < 25);
    var champion = table[0] ? table[0].id : null;
    var budgetNext = verdict === 'happy' ? r2(prize * 0.8 + 8) : verdict === 'ok' ? r2(prize * 0.5 + 3) : r2(prize * 0.2);
    st.seasonEnd = {
      pos: pos, div: div, cupIdx: cupIdx, champion: champion,
      metLeague: metLeague, metCup: metCup, verdict: verdict, sacked: sacked,
      prize: prize, budgetNext: budgetNext, cupWinner: st.cup.winner
    };
    /* the bottom two of the top flight swap with the top two of the second */
    var top0 = rows(0), top1 = rows(1);
    var down = top0.slice(-2).map(function (r) { return r.id; });
    var up = top1.slice(0, 2).map(function (r) { return r.id; });
    down.forEach(function (id) { st.divs[id] = 1; });
    up.forEach(function (id) { st.divs[id] = 0; });
    st.seasonEnd.up = up; st.seasonEnd.down = down;
    st.done = true;
  }
  /* the board's offers when a manager is out of work: the clubs that finished
     near the bottom of either division */
  function makeOffersForJob() {
    var out = [];
    [1, 0].forEach(function (d) {
      var t = rows(d);
      t.slice(-4).forEach(function (r) {
        if (r.id === st.clubId) return;
        if (out.length >= 3) return;
        out.push({ club: r.id, div: d, pos: t.indexOf(r) + 1 });
      });
    });
    return out.slice(0, 3);
  }
  function ageSquads() {
    Object.keys(st.squads).forEach(function (cid) {
      var sq = st.squads[cid] || [];
      var out = [];
      sq.forEach(function (p) {
        var np = JSON.parse(JSON.stringify(p));
        if (np.age != null) np.age++;
        var drift = np.age == null ? 0 : (np.age <= 23 ? 2 : (np.age <= 28 ? 0.5 : (np.age <= 31 ? -1 : -2.5)));
        np.ovr = clamp(Math.round(np.ovr + drift + (Math.random() - 0.5) * 2), 40, 92);
        np.att = attrsFor(np.pos, np.ovr, FB.seeded(hash(np.pid + 'x') + st.season));
        np.val = r2(0.30 * Math.exp((np.ovr - 52) / 8.5) * (np.age && np.age <= 23 ? 1.35 : (np.age && np.age >= 31 ? 0.62 : 1)));
        np.wage = Math.round(np.val * 6 + 5);
        var retire = (np.age != null && np.age >= 35) || (np.age != null && np.age >= 33 && np.ovr < 58);
        if (!retire) out.push(np);
      });
      var club = clubById(cid);
      while (out.length < SQUAD_N && club) {
        var y = careerSquad(club)[out.length % SQUAD_N];
        var yy = JSON.parse(JSON.stringify(y));
        yy.pid = cid + '-y' + out.length + '-' + st.season;
        yy.age = 18 + Math.floor(Math.random() * 3);
        yy.ovr = clamp(Math.round(strengthOf(cid) - 12 + Math.random() * 8), 40, 70);
        yy.att = attrsFor(yy.pos, yy.ovr, FB.seeded(hash(yy.pid)));
        yy.val = r2(0.30 * Math.exp((yy.ovr - 52) / 8.5) * 1.35);
        yy.wage = Math.round(yy.val * 6 + 5);
        out.push(yy);
      }
      st.squads[cid] = out;
    });
  }
  function startNextSeason(newClub) {
    var end = st.seasonEnd || {};
    var clubId = newClub || st.clubId;
    var carried = r2((st.money[clubId] || 0) + (newClub ? 0 : (end.budgetNext || 0)));
    var season = st.season + 1;
    var history = (st.history || []).slice();
    history.push({ season: st.season, club: st.clubId, pos: end.pos, div: end.div, cupIdx: end.cupIdx, verdict: end.verdict });
    var squads = st.squads, money = st.money, divs = st.divs, style = st.tactics.style, formation = st.tactics.formation;
    var fresh = newSeason(clubId, season, { history: history });
    fresh.squads = squads;
    fresh.money = money;
    Object.keys(divs).forEach(function (id) { fresh.divs[id] = divs[id]; });
    fresh.money[clubId] = carried;
    [0, 1].forEach(function (d) {
      var ids = divClubs(d);
      fresh.fixtures[d] = makeRounds(ids);
      fresh.tables[d] = emptyTable(ids);
    });
    fresh.tactics = { formation: formation, xi: [], style: style };
    fresh.board = makeBoard(fresh);
    fresh.confidence = end.verdict === 'angry' ? 35 : 60;
    st = fresh;
    ageSquads();
    st.tactics.xi = pickXI(st.squads[clubId], st.tactics.formation);
    save();
  }

  /* ---------------- the engine's match ---------------- */
  function paramsFor(id) {
    var s = id === st.clubId ? st.tactics.style : { line: 0, press: 1, tempo: 1, risk: 1 };
    return {
      line: (s.line || 0) * 4,
      stand: clamp(1.9 - (s.press || 1) * 0.35, 1.0, 2.2),
      wide: 1 + ((s.risk || 1) - 1) * 0.12,
      tempo: s.tempo || 1,
      risk: s.risk || 1
    };
  }
  function recordsFor(club, count) {
    var id = club && club.id;
    var sq = (st.squads[id] || []).slice();
    var ordered;
    if (id === st.clubId) {
      var xi = xiPlayers(id);
      var rest = sq.filter(function (p) { return xi.indexOf(p) < 0; }).sort(function (a, b) { return b.ovr - a.ovr; });
      ordered = xi.concat(rest);
    } else {
      ordered = sq.sort(function (a, b) { return b.ovr - a.ovr; });
    }
    return ordered.slice(0, count || SQUAD_N).map(function (p) {
      return { ar: p.ar, en: p.en, no: p.no, pos: p.pos, real: p.real, ovr: p.ovr, att: p.att };
    });
  }
  function matchOptions(nm, onEvent) {
    var home = JSON.parse(JSON.stringify(clubById(nm.home)));
    var away = JSON.parse(JSON.stringify(clubById(nm.away)));
    if (nm.home === st.clubId) home.form = st.tactics.formation;
    if (nm.away === st.clubId) away.form = st.tactics.formation;
    return {
      homeClub: home, awayClub: away, format: 11, difficulty: 'normal',
      halfLen: 180, human: false, knockout: nm.type === 'cup',
      userTeam: nm.atHome ? 0 : 1,
      squadOf: recordsFor,
      teamParams: [paramsFor(nm.home), paramsFor(nm.away)],
      seed: 7919 + st.season * 131 + st.week * 17 + hash(nm.home + nm.away) % 997,
      onEvent: onEvent || function () {}
    };
  }
  /* the same match, played out on the spot: what the skip button does, and what
     the balance harness measures. It is the engine either way. */
  function simNow(nm) {
    var m = FB.createMatch(matchOptions(nm));
    m.replay = null;
    var guard = 0;
    while (!m.done && guard++ < 400000) FB.step(m, 1 / 24);
    return m.result || { score: m.score.slice(), stats: m.stats, scorers: m.scorers };
  }

  /* ---------------- save, load, start ---------------- */
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function load() {
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    if (st && (!st.v || st.v < 2 || !st.squads)) st = null;
    if (st) {
      st.news = st.news || []; st.log = st.log || [];
      st.tactics = st.tactics || defaultTactics(st.squads[st.clubId]);
      st.tactics.style = st.tactics.style || { line: 0, press: 1, tempo: 1, risk: 1 };
      if (!st.tactics.xi || st.tactics.xi.length < 11) st.tactics.xi = pickXI(st.squads[st.clubId], st.tactics.formation);
    }
    return st;
  }
  function has() { if (!st) load(); return !!st; }
  function start(clubId) {
    st = newSeason(clubId, 1, null);
    save();
    return st;
  }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} st = null; }
  function state() { return st; }
  function weekNo() {
    var n = 0;
    for (var i = 0; i < st.week && i < st.calendar.length; i++) if (st.calendar[i].type === 'league') n++;
    return n;
  }
  function myPos() {
    var r = rows(st.divs[st.clubId]), pos = 1;
    r.forEach(function (x, i) { if (x.id === st.clubId) pos = i + 1; });
    return pos;
  }
  function cupLabel(idx) {
    if (idx == null || idx < 0) return t('mgrCupOut');
    return t('mgrCup' + CUP_NAMES[Math.min(4, idx)]);
  }

  FB.Mgr = {
    has: has, start: start, state: state, save: save, load: load, reset: reset,
    rows: rows, nextMatch: nextMatch, playWeek: playWeek, simNow: simNow,
    matchOptions: matchOptions, weekNo: weekNo, myPos: myPos,
    squadOf: squadOf, playerOf: playerOf, xiPlayers: xiPlayers, pickXI: pickXI,
    strengthOf: strengthOf, clubName: clubName, playerName: playerName, posLabel: posLabel,
    money: money, num: num, esc: esc, r2: r2, cupLabel: cupLabel, CUP_NAMES: CUP_NAMES,
    buy: buy, sell: sell, finishSeason: finishSeason, startNextSeason: startNextSeason,
    recordsFor: recordsFor, paramsFor: paramsFor, openWindow: openWindow,
    rowsAll: function () { return { 0: rows(0), 1: rows(1) }; },
    makeOffersForJob: makeOffersForJob, defaultTactics: defaultTactics, attrsFor: attrsFor,
    careerSquad: careerSquad, DIVS: DIV, ROUNDS: ROUNDS, MAX_SQ: MAX_SQ, MIN_SQ: MIN_SQ
  };

  /* ==================================================================
     UI — the screens. Every screen is a .screen like the arcade's, so the
     site's own show() moves between them and the back gesture works.
     ================================================================== */
  var $ = function (id) { return document.getElementById(id); };
  var ui = { busy: false, tab: 'buy', pick: null, lastRes: null, offers: null };

  function show(id) {
    if (FB.show) { FB.show(id); return; }
    var scr = document.querySelectorAll('.screen');
    for (var i = 0; i < scr.length; i++) scr[i].classList.toggle('is-on', scr[i].id === id);
  }
  function badge(id, size) {
    var c = clubById(id);
    if (!c) return '';
    return FB.badgeSVG ? FB.badgeSVG(c, size || 26) : '<i class="mg-kit" style="background:' + c.c1 + '"></i>';
  }
  function style(name) { return st ? st.tactics.style : { line: 0, press: 1, tempo: 1, risk: 1 }; }
  function myMoney() { return (st.money[st.clubId] || 0); }

  /* ---------------- dashboard ---------------- */
  function renderHome() {
    if (!st) return;
    var box = $('mgHome');
    if (!box) return;
    var club = clubById(st.clubId);
    var div = st.divs[st.clubId];
    var nm = nextMatch();
    var wk = week();
    var rowsN = rows(div);
    var pos = myPos();
    var target = st.board.target;
    var played = 0;
    rowsN.forEach(function (r) { if (r.id === st.clubId) played = r.r.p; });
    var w = st.window;
    var head =
      '<header class="brandbar">' +
        '<div class="mg-brand">' + badge(st.clubId, 30) +
          '<span class="mg-brand-txt"><b>' + esc(clubName(st.clubId)) + '</b>' +
          '<i>' + t(div === 0 ? 'mgrDiv1' : 'mgrDiv2') + ' · ' + t('mgrSeason') + ' ' + num(st.season) + '</i></span>' +
        '</div>' +
        '<button type="button" class="lang-btn" data-mg="quit" aria-label="' + t('mgrQuit') + '">✕</button>' +
      '</header>';

    var boardCard =
      '<div class="mg-card mg-board">' +
        '<div class="mg-card-top"><span class="mg-k">' + t('mgrBoard') + '</span>' +
          '<b class="mg-pos">' + num(pos) + ' / ' + num(rowsN.length) + '</b></div>' +
        '<p class="mg-board-goal">' + t(target.key) + '</p>' +
        '<div class="mg-conf"><i style="width:' + st.confidence + '%"></i></div>' +
        '<p class="mg-note">' + t('mgrConfidence') + ' · ' + pct(st.confidence) + '</p>' +
      '</div>';

    var nextCard;
    if (nm) {
      var isCup = nm.type === 'cup';
      var oppName = clubName(nm.opp);
      var roundLabel = isCup ? cupRoundName(nm) : (t('mgrRound') + ' ' + num(nm.round + 1));
      nextCard =
        '<div class="mg-card mg-next">' +
          '<div class="mg-card-top"><span class="mg-k">' + (isCup ? t('mgrCup') : t('mgrLeague')) + '</span>' +
            '<span class="mg-note">' + roundLabel + '</span></div>' +
          '<div class="mg-vs">' + badge(st.clubId, 34) +
            '<div class="mg-vs-mid"><b>' + (nm.atHome ? t('mgrHome') : t('mgrAway')) + '</b>' +
              '<span>' + esc(clubName(nm.atHome ? nm.home : nm.away)) + ' × ' + esc(clubName(nm.atHome ? nm.away : nm.home)) + '</span></div>' +
            badge(nm.opp, 34) + '</div>' +
          '<button type="button" class="btn-solid mg-wide" data-mg="play">' + t('mgrPlayMatch') + '</button>' +
        '</div>';
    } else if (wk && wk.type === 'cup') {
      nextCard = '<div class="mg-card mg-next"><div class="mg-card-top"><span class="mg-k">' + t('mgrCup') + '</span></div>' +
        '<p class="mg-board-goal">' + t('mgrBye') + '</p>' +
        '<button type="button" class="btn-solid mg-wide" data-mg="advance">' + t('mgrContinue') + '</button></div>';
    } else if (st.done) {
      nextCard = '<div class="mg-card mg-next"><p class="mg-board-goal">' + t('mgrSeasonDone') + '</p>' +
        '<button type="button" class="btn-solid mg-wide" data-mg="end">' + t('mgrSeasonReview') + '</button></div>';
    } else {
      nextCard = '<div class="mg-card"><p class="mg-board-goal">' + t('mgrNoMatch') + '</p></div>';
    }

    var grid =
      '<div class="mg-grid">' +
        '<button type="button" class="mg-tile" data-mg="table"><b>' + t('mgrTable') + '</b><i>' + num(pos) + '</i></button>' +
        '<button type="button" class="mg-tile" data-mg="squad"><b>' + t('mgrSquad') + '</b><i>' + num((st.squads[st.clubId] || []).length) + '</i></button>' +
        '<button type="button" class="mg-tile" data-mg="tactics"><b>' + t('mgrTactics') + '</b><i>' + num(st.tactics.formation) + '</i></button>' +
        '<button type="button" class="mg-tile' + (w ? ' is-hot' : '') + '" data-mg="market"><b>' + t('mgrMarket') + '</b><i>' +
          (w ? t('mgrOpen') : t('mgrShut')) + '</i></button>' +
      '</div>';

    var moneyRow =
      '<div class="mg-strip">' +
        '<span><i>' + t('mgrBudget') + '</i><b dir="ltr">' + money(myMoney()) + '</b></span>' +
        '<span><i>' + t('mgrWages') + '</i><b dir="ltr">' + money(wageBill()) + '</b></span>' +
        '<span><i>' + t('mgrPlayed') + '</i><b>' + num(played) + ' / ' + num(ROUNDS) + '</b></span>' +
      '</div>';

    var news = (st.news || []).slice(0, 4).map(function (n) {
      var txt;
      if (n.key === 'mgrSigned') txt = t('mgrSigned') + ': ' + esc(n.name) + ' (' + esc(n.club) + ') · ' + money(n.fee);
      else if (n.key === 'mgrSold') txt = t('mgrSold') + ': ' + esc(n.name) + ' (' + esc(n.club) + ') · ' + money(n.fee);
      else txt = t(n.key);
      return '<div class="mg-news-row"><i>' + (n.week != null ? num(n.week + 1) : '') + '</i><span>' + txt + '</span></div>';
    }).join('');

    box.innerHTML = head + moneyRow + boardCard + nextCard + grid +
      (news ? '<div class="mg-card"><div class="mg-card-top"><span class="mg-k">' + t('mgrNews') + '</span></div>' + news + '</div>' : '');
  }
  function cupRoundName(nm) {
    var r = nm.cupRound;
    if (!r) return t('mgrCup');
    var i = st.cup.rounds.indexOf(r);
    return t('mgrCup' + CUP_NAMES[Math.max(0, Math.min(4, i))]);
  }

  /* ---------------- the table ---------------- */
  function renderTable() {
    var box = $('mgTable');
    if (!box) return;
    var myDiv = st.divs[st.clubId];
    var shown = ui.tableDiv == null ? myDiv : ui.tableDiv;
    var list = rows(shown);
    function tableHTML(div) {
      var rs = rows(div);
      return '<div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>#</th><th>' + t('thTeam') + '</th><th>' + t('thP') + '</th><th>' + t('thW') + '</th>' +
        '<th>' + t('thD') + '</th><th>' + t('thL') + '</th><th>' + t('thGF') + '</th><th>' + t('thGA') + '</th><th>' + t('thPts') + '</th>' +
        '</tr></thead><tbody>' +
        rs.map(function (r, i) {
          var me = r.id === st.clubId;
          return '<tr class="' + (me ? 'is-me' : '') + '"><td>' + num(i + 1) + '</td>' +
            '<td class="mg-td-team">' + badge(r.id, 18) + '<span>' + esc(clubName(r.id)) + '</span></td>' +
            '<td>' + num(r.r.p) + '</td><td>' + num(r.r.w) + '</td><td>' + num(r.r.d) + '</td><td>' + num(r.r.l) + '</td>' +
            '<td>' + num(r.r.gf) + '</td><td>' + num(r.r.ga) + '</td><td><b>' + num(r.pts) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    box.innerHTML =
      '<header class="brandbar"><div class="mg-brand"><span class="mg-brand-txt"><b>' + t('mgrTable') + '</b>' +
        '<i>' + t('mgrSeason') + ' ' + num(st.season) + '</i></span></div>' +
        '<button type="button" class="lang-btn" data-mg="home" aria-label="close">✕</button></header>' +
      '<div class="mg-tabs">' +
        '<button type="button" class="' + (shown === 0 ? 'is-on' : '') + '" data-mg-div="0">' + t('mgrDiv1') + '</button>' +
        '<button type="button" class="' + (shown === 1 ? 'is-on' : '') + '" data-mg-div="1">' + t('mgrDiv2') + '</button>' +
      '</div>' + tableHTML(shown) +
      '<p class="mg-note">' + t('mgrZones') + '</p>';
  }

  /* ---------------- the squad ---------------- */
  function renderSquad() {
    var box = $('mgSquad');
    if (!box) return;
    var sq = squadOf(st.clubId).sort(function (a, b) { return b.ovr - a.ovr; });
    var xi = st.tactics.xi;
    var w = st.window;
    function row(p) {
      var inXI = xi.indexOf(p.pid) >= 0;
      var sel = ui.pick === p.pid;
      return '<button type="button" class="mg-prow' + (inXI ? ' is-xi' : '') + (sel ? ' is-pick' : '') + '" data-mg-p="' + p.pid + '">' +
        '<i class="mg-no">' + num(p.no) + '</i>' +
        '<span class="mg-pname"><b>' + esc(playerName(p)) + '</b>' +
          '<i>' + posLabel(p.pos) + (p.age ? ' · ' + num(p.age) + ' ' + t('mgrYears') : '') + '</i></span>' +
        '<span class="mg-ovr">' + num(p.ovr) + '</span>' +
        '<span class="mg-att">' + attBar(p) + '</span>' +
        '</button>';
    }
    function attBar(p) {
      var a = p.att || {};
      function bar(v) { return '<i style="width:' + Math.round(clamp(v || 0, 0, 1) * 100) + '%"></i>'; }
      return '<span class="mg-bars"><b title="pace">' + bar(a.pace) + '</b><b title="pass">' + bar(a.pass) + '</b>' +
        '<b title="shoot">' + bar(a.shoot) + '</b><b title="tackle">' + bar(a.tackle) + '</b></span>';
    }
    var starters = xi.map(function (pid) { return playerOf(st.clubId, pid); }).filter(Boolean);
    var bench = sq.filter(function (p) { return xi.indexOf(p.pid) < 0; });
    box.innerHTML =
      '<header class="brandbar"><div class="mg-brand"><span class="mg-brand-txt"><b>' + t('mgrSquad') + '</b>' +
        '<i>' + num(st.tactics.formation) + ' · ' + num(sq.length) + ' ' + t('mgrPlayers') + '</i></span></div>' +
        '<button type="button" class="lang-btn" data-mg="home" aria-label="close">✕</button></header>' +
      '<p class="mg-note">' + (ui.pick ? t('mgrPickSwap') : t('mgrPickHint')) + '</p>' +
      '<p class="mg-sec">' + t('mgrXI') + '</p>' + starters.map(row).join('') +
      '<p class="mg-sec">' + t('mgrBench') + '</p>' + bench.map(row).join('') +
      (w ? '<p class="mg-note is-hot">' + t('mgrWindowOpen') + '</p>' : '');
  }

  /* ---------------- tactics ---------------- */
  function renderTactics() {
    var box = $('mgTactics');
    if (!box) return;
    var forms = Object.keys(FB.FORMATIONS[11] || {});
    var s = style();
    function slider(key, label, min, max, step) {
      /* no number next to the name: a lone Arabic zero is a dot and reads as a stray mark,
         so the thumb position and the line under the sliders carry the value instead. */
      return '<label class="mg-slide"><span>' + t(label) + '</span>' +
        '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + s[key] + '" data-mg-style="' + key + '">' +
        '</label>';
    }
    box.innerHTML =
      '<header class="brandbar"><div class="mg-brand"><span class="mg-brand-txt"><b>' + t('mgrTactics') + '</b>' +
        '<i>' + esc(clubName(st.clubId)) + '</i></span></div>' +
        '<button type="button" class="lang-btn" data-mg="home" aria-label="close">✕</button></header>' +
      '<p class="mg-sec">' + t('mgrFormation') + '</p>' +
      '<div class="mg-forms">' + forms.map(function (f) {
        return '<button type="button" class="' + (f === st.tactics.formation ? 'is-on' : '') + '" data-mg-form="' + f + '">' + num(f) + '</button>';
      }).join('') + '</div>' +
      '<p class="mg-sec">' + t('mgrStyle') + '</p>' +
      slider('line', 'mgrStyleLine', -2, 2, 1) +
      slider('press', 'mgrStylePress', 0, 2, 1) +
      slider('tempo', 'mgrStyleTempo', 0, 2, 1) +
      slider('risk', 'mgrStyleRisk', 0, 2, 1) +
      '<p class="mg-note">' + t('mgrStyleNote') + '</p>' +
      '<button type="button" class="btn-ghost mg-wide" data-mg="autoxi">' + t('mgrAutoXI') + '</button>';
  }

  /* ---------------- the transfer window ---------------- */
  function renderMarket() {
    var box = $('mgMarket');
    if (!box) return;
    var w = st.window;
    var sq = squadOf(st.clubId);
    var head =
      '<header class="brandbar"><div class="mg-brand"><span class="mg-brand-txt"><b>' + t('mgrMarket') + '</b>' +
        '<i>' + money(myMoney()) + ' · ' + num(sq.length) + ' ' + t('mgrPlayers') + '</i></span></div>' +
        '<button type="button" class="lang-btn" data-mg="home" aria-label="close">✕</button></header>';
    if (!w) {
      box.innerHTML = head + '<div class="mg-card"><p class="mg-board-goal">' + t('mgrWindowShutLong') + '</p></div>';
      return;
    }
    var targets = (w.targets || []).map(function (tg) {
      var p = playerOf(tg.club, tg.pid);
      if (!p) return '';
      return '<div class="mg-trow">' +
        '<span class="mg-pname"><b>' + esc(playerName(p)) + '</b><i>' + esc(clubName(tg.club)) + ' · ' + posLabel(p.pos) + ' · ' + num(p.ovr) + '</i></span>' +
        '<span class="mg-price" dir="ltr">' + money(tg.ask) + '</span>' +
        '<button type="button" class="mg-buy" data-mg-buy="' + tg.pid + '">' + t('mgrBuy') + '</button></div>';
    }).join('');
    var offers = (w.offers || []).map(function (of) {
      var p = playerOf(st.clubId, of.pid);
      if (!p) return '';
      return '<div class="mg-trow">' +
        '<span class="mg-pname"><b>' + esc(playerName(p)) + '</b><i>' + esc(clubName(of.club)) + ' · ' + posLabel(p.pos) + ' · ' + num(p.ovr) + '</i></span>' +
        '<span class="mg-price" dir="ltr">' + money(of.amount) + '</span>' +
        '<button type="button" class="mg-sell" data-mg-sell="' + of.pid + '">' + t('mgrSell') + '</button></div>';
    }).join('');
    box.innerHTML = head +
      '<div class="mg-tabs"><button type="button" class="' + (ui.tab === 'buy' ? 'is-on' : '') + '" data-mg-tab="buy">' + t('mgrBuyTab') + '</button>' +
        '<button type="button" class="' + (ui.tab === 'sell' ? 'is-on' : '') + '" data-mg-tab="sell">' + t('mgrSellTab') + '</button></div>' +
      '<p class="mg-note is-hot">' + t('mgrWindowOpen') + ' · ' + num(w.left) + ' ' + t('mgrWeeks') + '</p>' +
      (ui.tab === 'buy'
        ? (targets || '<p class="mg-note">' + t('mgrNoTargets') + '</p>')
        : (offers || '<p class="mg-note">' + t('mgrNoOffers') + '</p>'));
  }

  /* ---------------- the broadcast ----------------
     The manager does not play: the engine does, and what he watches is the
     engine's own events as they happen, with the clock. No invented ticker. */
  var live = null, rafId = 0;

  function minuteOf(m) {
    var halfLen = m.halfLen || 180, half = m.half || 1;
    if (m.done) return 90;
    var played = ((half <= 1 ? 0 : (half - 1)) * halfLen + (m.clock || 0)) / (halfLen * 2) * 90;
    return clamp(Math.round(played), 0, 90);
  }
  function nmTeam(side) {
    if (!live || !live.nm) return '';
    return clubName(side === 0 ? live.nm.home : live.nm.away);
  }
  function playerNameOf(p) {
    if (!p) return '';
    var n = p.name || {};
    var s = lang() === 'en' ? (n.en || n.ar) : (n.ar || n.en);
    return s || (t('mgrNumber') + ' ' + num(p.num));
  }
  function feedAdd(text, kind, min) {
    if (!live) return;
    live.feed.push({ text: text, kind: kind || '', min: min == null ? minuteOf(live.m || {}) : min });
    if (live.feed.length > 90) live.feed.shift();
    paintFeed();
  }
  function paintFeed() {
    var box = $('mgFeed');
    if (!box || !live) return;
    var pv = $('mgPreview');
    if (pv) pv.hidden = live.feed.length >= 2;
    box.innerHTML = live.feed.map(function (f) {
      return '<div class="mg-ev ' + f.kind + '"><i>' + num(f.min) + "'" + '</i><span>' + f.text + '</span></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }
  /* before the whistle the screen was a black rectangle with one line on it. The two
     sides, their shapes and the ground fill it, so a match that has just started reads
     as a match that is about to, not as a game that hung. */
  function previewHTML() {
    var nm = live.nm;
    var hc = clubById(nm.home), ac = clubById(nm.away);
    function side(c, id) {
      return '<div class="mg-pv-team">' + badge(id, 44) + '<b>' + esc(clubName(id)) + '</b>' +
        '<i>' + (c && c.form ? num(c.form) : '') + '</i></div>';
    }
    return '<div class="mg-preview" id="mgPreview">' +
      side(hc, nm.home) +
      '<div class="mg-pv-mid">' +
        '<p>' + t('mgrKickSoon') + '</p></div>' +
      side(ac, nm.away) +
      '</div>';
  }
  function paintScore() {
    if (!live || !live.m) return;
    var m = live.m;
    var hg = $('mgHomeGoals'), ag = $('mgAwayGoals'), cl = $('mgClock');
    /* the scoreboard and the clock keep western digits: in this face an Arabic-Indic
       zero is a dot, so 0-0 reads as two bullets. Every other number is Arabic-Indic. */
    if (hg) hg.textContent = String(m.score[0]);
    if (ag) ag.textContent = String(m.score[1]);
    if (cl) cl.textContent = String(minuteOf(m)) + "'";
    var stBox = $('mgLiveStats');
    if (stBox) {
      var s = m.stats, poss = s.possFrames[0] + s.possFrames[1];
      var pp = poss > 0 ? Math.round(s.possFrames[0] / poss * 100) : 50;
      stBox.innerHTML =
        statRow('statShots', s.shots) + statRow('statOnTarget', s.onTarget) +
        statRow('statCorners', s.corners) + statRow('statFouls', s.fouls) +
        '<div class="mg-stat"><b>' + pct(pp) + '</b><span>' + t('statPossession') + '</span><b>' + pct(100 - pp) + '</b></div>';
    }
  }
  function statRow(key, pair) {
    return '<div class="mg-stat"><b>' + num(pair[0]) + '</b><span>' + t(key) + '</span><b>' + num(pair[1]) + '</b></div>';
  }
  function renderMatch() {
    var box = $('mgMatch');
    if (!box || !live) return;
    var nm = live.nm;
    var comp = nm.type === 'cup' ? (t('mgrCup') + ' · ' + cupRoundName(nm)) : (t('mgrLeague') + ' · ' + t('mgrRound') + ' ' + num(nm.round + 1));
    box.innerHTML =
      '<header class="mg-score">' +
        '<div class="mg-side">' + badge(nm.home, 30) + '<b>' + esc(clubName(nm.home)) + '</b></div>' +
        '<div class="mg-mid"><span class="mg-comp">' + comp + '</span>' +
          '<div class="mg-digits"><b id="mgHomeGoals" dir="ltr">' + String(live.m.score[0]) + '</b><i>:</i><b id="mgAwayGoals" dir="ltr">' + String(live.m.score[1]) + '</b></div>' +
          '<span class="mg-clock" id="mgClock" dir="ltr">' + String(minuteOf(live.m)) + "'" + '</span></div>' +
        '<div class="mg-side mg-side--a">' + badge(nm.away, 30) + '<b>' + esc(clubName(nm.away)) + '</b></div>' +
      '</header>' +
      '<div class="mg-live-tools">' +
        '<button type="button" class="mg-spd" data-mg-spd="1">×1</button>' +
        '<button type="button" class="mg-spd" data-mg-spd="2">×2</button>' +
        '<button type="button" class="mg-spd" data-mg-spd="4">×4</button>' +
        '<button type="button" class="mg-skip" data-mg="skip">' + t('mgrSkip') + '</button>' +
      '</div>' +
      previewHTML() +
      '<div class="mg-feed" id="mgFeed"></div>' +
      '<div class="mg-stats" id="mgLiveStats"></div>' +
      '<div class="mg-fulltime" id="mgFull" hidden></div>';
    paintFeed();
    paintScore();
    paintSpeed();
  }
  function paintSpeed() {
    var bs = document.querySelectorAll('#mgMatch .mg-spd');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('is-on', +bs[i].getAttribute('data-mg-spd') === (live ? live.speed : 1));
  }

  function onMatchEvent(type, data) {
    if (!live) return;
    var m = live.m;
    var min = m ? minuteOf(m) : 0;
    function teamName(side) { return nmTeam(side); }
    switch (type) {
      case 'kickoff':
        if (!m || (m.half === 1 && !m.clock)) feedAdd(t('mgrEvKickoff'), 'is-start', 0);
        break;
      case 'halftime':
        feedAdd(t('mgrEvHalf') + ' — ' + (m ? num(m.score[0]) + ' : ' + num(m.score[1]) : ''), 'is-break', min);
        break;
      case 'secondHalf':
        feedAdd(t('mgrEvSecond'), 'is-start', min);
        break;
      case 'stoppage':
        feedAdd(t('mgrEvAdded') + ' ' + num(data && data.minutes), '', min);
        break;
      case 'goal':
        feedAdd('<b>' + t('mgrEvGoal') + '</b> ' + esc(teamName(data.team)) +
          (data.scorer ? ' — ' + esc(playerNameOf(data.scorer)) : '') +
          ' <b dir="ltr">' + num(data.score[0]) + ' : ' + num(data.score[1]) + '</b>', 'is-goal', min);
        paintScore();
        break;
      case 'save':
        feedAdd(t('mgrEvSave') + ' ' + esc(teamName(1 - data.team)), 'is-chance', min);
        break;
      case 'miss':
        feedAdd(t('mgrEvMiss') + ' ' + esc(teamName(data.team)), '', min);
        break;
      case 'post':
        feedAdd(t('mgrEvPost') + ' ' + esc(teamName(data.team)), 'is-chance', min);
        break;
      case 'corner':
        feedAdd(t('mgrEvCorner') + ' ' + esc(teamName(data.team)), '', min);
        break;
      case 'foul':
        feedAdd(t('mgrEvFoul') + ' ' + esc(teamName(data.team)), '', min);
        break;
      case 'card':
        feedAdd((data.color === 'red' ? t('mgrEvRed') : t('mgrEvYellow')) + ' ' +
          esc(teamName(data.team)) + (data.player ? ' — ' + esc(playerNameOf(data.player)) : ''), data.color === 'red' ? 'is-red' : 'is-card', min);
        break;
      case 'offside':
        feedAdd(t('mgrEvOffside') + ' ' + esc(teamName(data.team)), '', min);
        break;
      case 'penalty':
        feedAdd('<b>' + t('mgrEvPen') + '</b> ' + esc(teamName(data.team)), 'is-chance', min);
        break;
      case 'shootout':
        feedAdd(t('mgrEvShootout'), 'is-break', 90);
        break;
      case 'penskick':
        feedAdd((data.scored ? t('mgrEvPenScored') : t('mgrEvPenMissed')) + ' ' +
          esc(nmTeam(data.side)) +
          ' <b dir="ltr">' + String(data.me) + ' : ' + String(data.opp) + '</b>', data.scored ? 'is-goal' : '', 90);
        break;
      case 'fulltime':
        paintScore();
        showFulltime(data);
        break;
      default:
        break;
    }
  }
  /* the ticker a broadcast shows: one line, the latest thing that happened */
  function matchLoop(ts) {
    if (!live || !live.m) return;
    if (!live.lastTs) live.lastTs = ts;
    var real = Math.min(0.08, (ts - live.lastTs) / 1000);
    live.lastTs = ts;
    live.acc += real * live.speed;
    var step = 1 / 24, guard = 0;
    while (live.acc >= step && guard++ < 40 && !live.m.done) {
      FB.step(live.m, step);
      live.acc -= step;
    }
    paintScore();
    if (live.m.done) { finishLive(); return; }
    rafId = requestAnimationFrame(matchLoop);
  }
  function startLive() {
    var nm = nextMatch();
    if (!nm) { advanceWeek(null); return; }
    live = { nm: nm, m: null, feed: [], speed: 1, acc: 0, lastTs: 0, done: false, res: null };
    live.m = FB.createMatch(matchOptions(nm, onMatchEvent));
    live.m.replay = null;
    live.m.userTeam = nm.atHome ? 0 : 1;
    show('s-mgr-match');
    renderMatch();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(matchLoop);
  }
  function finishLive() {
    if (!live || live.done) return;
    live.done = true;
    var m = live.m;
    live.res = m.result || { score: m.score.slice(), stats: m.stats, scorers: m.scorers, pens: null };
    paintScore();
    showFulltime(live.res);
  }
  function showFulltime(res) {
    var box = $('mgFull');
    if (!box) return;
    var nm = live.nm;
    var gh = res.score[0], ga = res.score[1];
    var mine = nm.atHome ? gh : ga, theirs = nm.atHome ? ga : gh;
    var line = mine > theirs ? t('win') : (mine === theirs ? t('draw') : t('loss'));
    if (res.pens) line = (res.pens.won ? t('pensWin') : t('pensLoss')) + ' ' + num(res.pens.me) + '-' + num(res.pens.opp);
    var scorers = (res.scorers || []).map(function (g) {
      return '<div class="mg-scorer"><b>' + num(g.minute) + "'" + '</b><span>' +
        esc(g.name || (t('mgrPlayerFallback') + ' ' + num(g.num || 0))) + '</span><i>' + esc(clubName(g.team === 0 ? nm.home : nm.away)) + '</i></div>';
    }).join('');
    box.hidden = false;
    box.innerHTML = '<div class="mg-full-in">' +
      '<p class="mg-k">' + t('fullTime') + '</p>' +
      '<div class="mg-full-score"><b dir="ltr">' + String(gh) + ' : ' + String(ga) + '</b></div>' +
      '<p class="mg-full-line">' + line + '</p>' +
      (scorers ? '<div class="mg-scorers">' + scorers + '</div>' : '<p class="mg-note">' + t('noGoals') + '</p>') +
      '<button type="button" class="btn-solid mg-wide" data-mg="cont">' + t('mgrContinue') + '</button>' +
      '</div>';
  }
  /* skipping is the same match played out on the spot, not a different result */
  function skipMatch() {
    if (!live || !live.m) return;
    var m = live.m, guard = 0;
    while (!m.done && guard++ < 400000) FB.step(m, 1 / 24);
    if (rafId) cancelAnimationFrame(rafId);
    paintScore();
    finishLive();
  }
  function advanceWeek(res) {
    playWeek(res);
    renderHome();
    show('s-mgr');
  }

  /* ---------------- the end of the season ---------------- */
  function renderEnd() {
    var box = $('mgEnd');
    if (!box) return;
    var end = st.seasonEnd || {};
    var verdictText = end.verdict === 'happy' ? t('mgrVerdictHappy') : end.verdict === 'ok' ? t('mgrVerdictOk') : t('mgrVerdictAngry');
    var moved = '';
    if (end.up && end.up.indexOf(st.clubId) >= 0) moved = t('mgrPromoted');
    if (end.down && end.down.indexOf(st.clubId) >= 0) moved = t('mgrRelegated');
    var offers = end.sacked ? makeOffersForJob() : [];
    box.innerHTML =
      '<header class="brandbar"><div class="mg-brand"><span class="mg-brand-txt"><b>' + t('mgrSeasonReview') + '</b>' +
        '<i>' + t('mgrSeason') + ' ' + num(st.season) + '</i></span></div></header>' +
      '<div class="mg-card mg-board">' +
        '<div class="mg-card-top"><span class="mg-k">' + esc(clubName(st.clubId)) + '</span><b class="mg-pos">' + num(end.pos) + ' / ' + num(10) + '</b></div>' +
        '<p class="mg-board-goal">' + t('mgrLeaguePos') + ': ' + num(end.pos) + ' · ' + t('mgrCup') + ': ' + cupLabel(end.cupIdx) + '</p>' +
        '<p class="mg-note">' + t('mgrBoard') + ': ' + t(st.board.target.key) + '</p>' +
        (moved ? '<p class="mg-note is-hot">' + moved + '</p>' : '') +
      '</div>' +
      '<div class="mg-card"><p class="mg-board-goal">' + verdictText + '</p>' +
        '<p class="mg-note">' + t('mgrPrize') + ': ' + money(end.prize || 0) + ' · ' + t('mgrBudgetNext') + ': ' + money(end.budgetNext || 0) + '</p>' +
        (end.champion ? '<p class="mg-note">' + t('champion') + ': ' + esc(clubName(end.champion)) + '</p>' : '') +
        (end.cupWinner ? '<p class="mg-note">' + t('mgrCup') + ': ' + esc(clubName(end.cupWinner)) + '</p>' : '') +
      '</div>' +
      (end.sacked
        ? '<div class="mg-card"><p class="mg-board-goal">' + t('mgrSacked') + '</p>' +
          offers.map(function (o) {
            return '<button type="button" class="mg-trow mg-offer" data-mg-job="' + o.club + '">' +
              badge(o.club, 24) + '<span class="mg-pname"><b>' + esc(clubName(o.club)) + '</b><i>' +
              t(o.div === 0 ? 'mgrDiv1' : 'mgrDiv2') + '</i></span><b class="mg-buy">' + t('mgrAccept') + '</b></button>';
          }).join('') + '</div>'
        : '<button type="button" class="btn-solid mg-wide" data-mg="nextseason">' + t('mgrNextSeason') + '</button>');
  }

  /* ---------------- a new career: pick the club ---------------- */
  function renderNew() {
    var box = $('mgNew');
    if (!box) return;
    var groups = [0, 1].map(function (d) {
      var ids = FB.TEAMS.filter(function (c) { return (c.div || 0) === d; }).map(function (c) { return c.id; });
      var ranked = ids.slice().sort(function (a, b) { return (clubById(b).str || 0) - (clubById(a).str || 0); });
      return '<p class="mg-sec">' + t(d === 0 ? 'mgrDiv1' : 'mgrDiv2') + '</p>' +
        ids.map(function (id) {
          var rank = ranked.indexOf(id) + 1;
          var goal = d === 0
            ? (rank <= 2 ? t('mgrBoardTitle') : rank <= 5 ? t('mgrBoardTop3') : rank <= 8 ? t('mgrBoardTop6') : t('mgrBoardSurvive'))
            : (rank <= 2 ? t('mgrBoardPromote') : rank <= 6 ? t('mgrBoardTop3') : t('mgrBoardSafe'));
          return '<button type="button" class="mg-club' + (ui.pick === id ? ' is-on' : '') + '" data-mg-club="' + id + '">' +
            badge(id, 28) + '<span class="mg-pname"><b>' + esc(clubName(id)) + '</b><i>' + goal + '</i></span></button>';
        }).join('');
    }).join('');
    box.innerHTML =
      '<header class="brandbar"><div class="mg-brand"><span class="mg-brand-txt"><b>' + t('mgrNewTitle') + '</b>' +
        '<i>' + t('mgrNewSub') + '</i></span></div>' +
        '<button type="button" class="lang-btn" data-mg="quit" aria-label="close">✕</button></header>' +
      groups +
      '<button type="button" class="btn-solid mg-wide" data-mg="start" ' + (ui.pick ? '' : 'disabled') + '>' + t('mgrStart') + '</button>';
  }

  /* ---------------- wiring ---------------- */
  function swapXI(pid) {
    var xi = st.tactics.xi;
    var at = xi.indexOf(pid);
    if (!ui.pick) {
      if (at < 0) return;                       /* a bench player alone: nothing to swap with */
      ui.pick = pid;
      renderSquad();
      return;
    }
    if (ui.pick === pid) { ui.pick = null; renderSquad(); return; }
    var other = xi.indexOf(ui.pick);
    if (at >= 0) { xi[other] = pid; xi[at] = ui.pick; }
    else { xi[other] = pid; }
    ui.pick = null;
    save();
    renderSquad();
  }
  function onAction(e) {
    var el = e.target.closest ? e.target.closest('[data-mg],[data-mg-club],[data-mg-p],[data-mg-form],[data-mg-tab],[data-mg-div],[data-mg-buy],[data-mg-sell],[data-mg-spd],[data-mg-job]') : null;
    if (!el) return;
    var v;
    if ((v = el.getAttribute('data-mg-club')) != null) { ui.pick = v; renderNew(); return; }
    if ((v = el.getAttribute('data-mg-p')) != null) { swapXI(v); return; }
    if ((v = el.getAttribute('data-mg-form')) != null) {
      st.tactics.formation = v;
      st.tactics.xi = pickXI(squadOf(st.clubId), v);
      save(); renderTactics(); return;
    }
    if ((v = el.getAttribute('data-mg-tab')) != null) { ui.tab = v; renderMarket(); return; }
    if ((v = el.getAttribute('data-mg-div')) != null) { ui.tableDiv = +v; renderTable(); return; }
    if ((v = el.getAttribute('data-mg-spd')) != null) {
      if (live) { live.speed = +v; paintSpeed(); }
      return;
    }
    if ((v = el.getAttribute('data-mg-buy')) != null) {
      var tg = (st.window && st.window.targets || []).filter(function (x) { return x.pid === v; })[0];
      if (tg) { var r = buy(tg); ui.msg = r.ok ? 'ok' : r.why; renderMarket(); }
      return;
    }
    if ((v = el.getAttribute('data-mg-sell')) != null) {
      var of = (st.window && st.window.offers || []).filter(function (x) { return x.pid === v; })[0];
      if (of) { sell(of); renderMarket(); }
      return;
    }
    if ((v = el.getAttribute('data-mg-job')) != null) {
      startNextSeason(v);
      renderHome(); show('s-mgr');
      return;
    }
    var act = el.getAttribute('data-mg');
    if (act === 'open') { open(); return; }
    if (act === 'quit') { show('s-menu'); return; }
    if (act === 'home') { renderHome(); show('s-mgr'); return; }
    if (act === 'table') { ui.tableDiv = null; renderTable(); show('s-mgr-table'); return; }
    if (act === 'squad') { ui.pick = null; renderSquad(); show('s-mgr-squad'); return; }
    if (act === 'tactics') { renderTactics(); show('s-mgr-tactics'); return; }
    if (act === 'market') { ui.tab = 'buy'; renderMarket(); show('s-mgr-market'); return; }
    if (act === 'autoxi') { st.tactics.xi = pickXI(squadOf(st.clubId), st.tactics.formation); save(); renderTactics(); return; }
    if (act === 'play') { startLive(); return; }
    if (act === 'advance') { advanceWeek(null); return; }
    if (act === 'cont') {
      var res = null;
      if (live && live.res) {
        res = [live.res.score[0], live.res.score[1]];
        res.pens = live.res.pens;
      }
      var nmKeep = live ? live.nm : null;
      live = null;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      advanceWeek(res);
      return;
    }
    if (act === 'skip') { skipMatch(); return; }
    if (act === 'end') { renderEnd(); show('s-mgr-end'); return; }
    if (act === 'nextseason') { startNextSeason(); renderHome(); show('s-mgr'); return; }
    if (act === 'start') {
      if (!ui.pick) return;
      start(ui.pick);
      ui.pick = null;
      renderHome(); show('s-mgr');
      return;
    }
  }
  function onInput(e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute('data-mg-style')) {
      var k = el.getAttribute('data-mg-style');
      st.tactics.style[k] = +el.value;
      save();
    }
  }
  function bind() {
    if (!document.getElementById('s-mgr')) return;
    document.addEventListener('click', onAction);
    document.addEventListener('input', onInput);
    var tt = document.getElementById('mgEntryTitle'), ss = document.getElementById('mgEntrySub');
    if (tt) tt.textContent = t('mgrNewTitle');
    if (ss) ss.textContent = t('mgrNewSub');
  }

  /* ---------------- the way in ---------------- */
  function open() {
    if (!has()) {
      ui.pick = null;
      renderNew();
      show('s-mgr-new');
      return;
    }
    if (st.done) { renderEnd(); show('s-mgr-end'); return; }
    renderHome();
    show('s-mgr');
  }
  FB.Mgr.open = open;
  FB.Mgr.renderHome = renderHome;
  FB.Mgr.bind = bind;

  /* ---------------- words ---------------- */
  MSTR.ar = {
    mgrMillion: 'مليون', mgrNumber: 'رقم', mgrPlayerFallback: 'لاعب', mgrKickSoon: 'الماتش بيبدأ بعد لحظات…', mgrYears: 'سنة',
    mgrPosGK: 'حارس', mgrPosDF: 'دفاع', mgrPosMF: 'وسط', mgrPosFW: 'هجوم',
    mgrDiv1: 'القسم الأول', mgrDiv2: 'القسم الثاني',
    mgrSeason: 'موسم', mgrQuit: 'خروج', mgrBoard: 'هدف الإدارة', mgrConfidence: 'ثقة الإدارة',
    mgrRound: 'الجولة', mgrLeague: 'الدوري', mgrCup: 'كأس مصر', mgrHome: 'على أرضك', mgrAway: 'برّه',
    mgrPlayMatch: 'العب الماتش', mgrBye: 'عندك راحة في الدور ده — مفيش ماتش', mgrContinue: 'كمّل',
    mgrSeasonDone: 'الموسم خلص — راجع النتيجة', mgrSeasonReview: 'حصيلة الموسم', mgrNoMatch: 'مفيش ماتش جاي',
    mgrTable: 'الجدول', mgrSquad: 'الفريق', mgrTactics: 'الخطة', mgrMarket: 'الانتقالات',
    mgrOpen: 'مفتوح', mgrShut: 'مقفول', mgrBudget: 'الميزانية', mgrWages: 'الأجور/جولة', mgrPlayed: 'جولات',
    mgrNews: 'آخر الأخبار', mgrSigned: 'تعاقد', mgrSold: 'بيع',
    mgrWindowOpen: 'شباك الانتقالات مفتوح', mgrWindowShut: 'الشباك مقفول',
    mgrWindowShutLong: 'الشباك مقفول. بيفتح بعد الجولة 3 وبعد الجولة 10.',
    mgrPlayers: 'لاعب', mgrPickSwap: 'دوس على اللاعب اللي عايز تنزّله من التشكيلة',
    mgrPickHint: 'دوس على أي لاعب في التشكيلة وبدّله بواحد من البدلاء',
    mgrXI: 'التشكيلة الأساسية', mgrBench: 'البدلاء',
    mgrFormation: 'الطريقة', mgrStyle: 'أسلوب اللعب',
    mgrStyleLine: 'الخط الخلفي', mgrStylePress: 'الضغط', mgrStyleTempo: 'الإيقاع', mgrStyleRisk: 'المخاطرة',
    mgrStyleNote: 'الخط: \u2066-2\u2069 متأخر · \u2066+2\u2069 متقدم. الضغط: \u20660\u2069 بيفضل ورا · \u20662\u2069 بيضغط عالي.',
    mgrAutoXI: 'اختار أفضل تشكيلة لوحدك',
    mgrBuy: 'اشتري', mgrSell: 'بيع', mgrBuyTab: 'معروضين', mgrSellTab: 'عروض ليك',
    mgrNoTargets: 'مفيش عروض جديدة في الشباك ده', mgrNoOffers: 'مفيش حد طلب حد من لاعبينك',
    mgrWeeks: 'أسابيع', mgrSkip: 'تخطي',
    mgrEvKickoff: 'ضربة البداية', mgrEvHalf: 'نهاية الشوط الأول', mgrEvSecond: 'بداية الشوط الثاني',
    mgrEvAdded: 'وقت بدل ضائع:', mgrEvGoal: 'هدف!', mgrEvSave: 'تصدي من حارس',
    mgrEvMiss: 'تسديدة برّه', mgrEvPost: 'في العارضة!', mgrEvCorner: 'ركنية لـ',
    mgrEvFoul: 'خطأ لـ', mgrEvRed: 'كارت أحمر لـ', mgrEvYellow: 'كارت أصفر لـ',
    mgrEvOffside: 'تسلل على', mgrEvPen: 'بنالتي لـ', mgrEvShootout: 'ركلات الترجيح',
    mgrEvPenScored: 'ترجيح داخل', mgrEvPenMissed: 'ترجيح ضايع',
    mgrLeaguePos: 'المركز', mgrPrize: 'مكافأة الموسم', mgrBudgetNext: 'ميزانية الموسم الجاي',
    mgrSacked: 'الإدارة قررت تستغنى عنك. عندك عروض من الأندية دي:',
    mgrAccept: 'اقبل', mgrNextSeason: 'ابدأ الموسم الجاي',
    mgrNewTitle: 'وضع المدرب', mgrNewSub: 'اختار النادي اللي هتدربه',
    mgrStart: 'ابدأ المسيرة',
    mgrVerdictHappy: 'الإدارة راضية — الموسم طلع زي ما طلبوا.',
    mgrVerdictOk: 'الإدارة مقبولة — نص الطريق.',
    mgrVerdictAngry: 'الإدارة مش راضية — الموسم ده فشل.',
    mgrPromoted: 'طلعت للقسم الأول', mgrRelegated: 'نزلت للقسم الثاني',
    mgrBoardTitle: 'الفوز بالدوري', mgrBoardTop3: 'المركز التالت أو أحسن',
    mgrBoardTop6: 'النص الأول من الجدول', mgrBoardSurvive: 'ما تنزلش',
    mgrBoardPromote: 'الصعود للقسم الأول', mgrBoardSafe: 'متوسط الجدول',
    mgrCupRound1: 'دور الـ32', mgrCupRound16: 'دور الـ16', mgrCupQuarter: 'ربع النهائي',
    mgrCupSemi: 'نص النهائي', mgrCupFinal: 'النهائي', mgrCupOut: 'برّه الكأس',
    mgrZones: 'الأول والوصيف لبطولة أفريقيا · آخر اتنين بينزلوا'
  };
  MSTR.en = {
    mgrMillion: 'M', mgrNumber: 'No.', mgrPlayerFallback: 'Player', mgrKickSoon: 'Kick-off is moments away…', mgrYears: 'yrs',
    mgrPosGK: 'GK', mgrPosDF: 'DEF', mgrPosMF: 'MID', mgrPosFW: 'ATT',
    mgrDiv1: 'Premier division', mgrDiv2: 'Second division',
    mgrSeason: 'Season', mgrQuit: 'Exit', mgrBoard: 'Board target', mgrConfidence: 'Board confidence',
    mgrRound: 'Round', mgrLeague: 'League', mgrCup: 'Egypt Cup', mgrHome: 'At home', mgrAway: 'Away',
    mgrPlayMatch: 'Play the match', mgrBye: 'No tie for you this round', mgrContinue: 'Continue',
    mgrSeasonDone: 'The season is over', mgrSeasonReview: 'Season review', mgrNoMatch: 'No match next',
    mgrTable: 'Table', mgrSquad: 'Squad', mgrTactics: 'Tactics', mgrMarket: 'Transfers',
    mgrOpen: 'open', mgrShut: 'shut', mgrBudget: 'Budget', mgrWages: 'Wages/round', mgrPlayed: 'Rounds',
    mgrNews: 'News', mgrSigned: 'Signed', mgrSold: 'Sold',
    mgrWindowOpen: 'The transfer window is open', mgrWindowShut: 'The window is shut',
    mgrWindowShutLong: 'The window is shut. It opens after round 3 and after round 10.',
    mgrPlayers: 'players', mgrPickSwap: 'Tap the man you want to take off',
    mgrPickHint: 'Tap a starter, then a substitute, to swap them',
    mgrXI: 'Starting eleven', mgrBench: 'Substitutes',
    mgrFormation: 'Shape', mgrStyle: 'How you play',
    mgrStyleLine: 'Back line', mgrStylePress: 'Pressing', mgrStyleTempo: 'Tempo', mgrStyleRisk: 'Risk',
    mgrStyleNote: 'Line: -2 deep, +2 high. Pressing: 0 sits off, 2 presses high.',
    mgrAutoXI: 'Pick my best eleven',
    mgrBuy: 'Buy', mgrSell: 'Sell', mgrBuyTab: 'Available', mgrSellTab: 'Offers for yours',
    mgrNoTargets: 'Nobody new is available in this window', mgrNoOffers: 'No bids for your players',
    mgrWeeks: 'weeks', mgrSkip: 'Skip',
    mgrEvKickoff: 'Kick-off', mgrEvHalf: 'Half time', mgrEvSecond: 'Second half under way',
    mgrEvAdded: 'Added time:', mgrEvGoal: 'GOAL!', mgrEvSave: 'Save by the keeper of',
    mgrEvMiss: 'Shot off target by', mgrEvPost: 'Off the post!', mgrEvCorner: 'Corner for',
    mgrEvFoul: 'Foul by', mgrEvRed: 'Red card for', mgrEvYellow: 'Yellow card for',
    mgrEvOffside: 'Offside against', mgrEvPen: 'Penalty for', mgrEvShootout: 'Penalties',
    mgrEvPenScored: 'Scored', mgrEvPenMissed: 'Missed',
    mgrLeaguePos: 'Position', mgrPrize: 'Prize money', mgrBudgetNext: 'Budget next season',
    mgrSacked: 'The board has let you go. These clubs are interested:',
    mgrAccept: 'Accept', mgrNextSeason: 'Start next season',
    mgrNewTitle: 'Coach mode', mgrNewSub: 'Pick the club you will manage',
    mgrStart: 'Start the career',
    mgrVerdictHappy: 'The board is pleased — the season went as asked.',
    mgrVerdictOk: 'The board accepts it — half a job.',
    mgrVerdictAngry: 'The board is not happy — this season failed.',
    mgrPromoted: 'Promoted to the premier division', mgrRelegated: 'Relegated to the second division',
    mgrBoardTitle: 'Win the league', mgrBoardTop3: 'Third place or better',
    mgrBoardTop6: 'Top half', mgrBoardSurvive: 'Stay up',
    mgrBoardPromote: 'Win promotion', mgrBoardSafe: 'Mid-table',
    mgrCupRound1: 'First round', mgrCupRound16: 'Round of 16', mgrCupQuarter: 'Quarter-final',
    mgrCupSemi: 'Semi-final', mgrCupFinal: 'Final', mgrCupOut: 'Out of the cup',
    mgrZones: 'Top two go to Africa · bottom two are relegated'
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
