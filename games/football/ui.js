/* EGYPTIAN LEAGUE · الدوري المصري · ui: menus, controls, league, storage. */
(function () {
  'use strict';
  var FB = window.FB;
  var $ = function (id) { return document.getElementById(id); };
  var halfTimer = 0;
  /* the break card closes itself; the button is only a shortcut */
  function closeHalfCard() {
    var c = $('htCard');
    if (c) c.hidden = true;
    if (match) match.paused = false;
    lastTs = 0;
  }
  var S = {
    lang: 'ar', mode: 'quick', team: 0, opp: 1,
    format: 11, diff: 'normal', half: 180, sound: true, coins: 0,
    autoSwitch: 'full', switchSens: 0.5
  };
  var match = null, raf = 0, lastTs = 0, acc = 0, chargePct = -1, qGovT = 0;
  var fpsBox = null, fpsAcc = 0, fpsUpd = 0, fpsRnd = 0, fpsN = 0, fpsLast = 0;
  var league = null;

  /* ---------------- storage ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem('fbd-state-v1');
      if (raw) {
        var o = JSON.parse(raw);
        for (var k in o) if (S.hasOwnProperty(k)) S[k] = o[k];
        /* the button map is created lazily, so it is not a key of S yet: carry it over by hand
           or a remap is lost on the next load */
        if (o.binds && typeof o.binds === 'object') S.binds = o.binds;
      }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem('fbd-state-v1', JSON.stringify(S)); } catch (e) {}
  }
  /* ---------------- actions and buttons ----------------
     One list of actions, one list of slots. A button carries an action id, so the
     remap screen only moves ids between slots and nothing else has to know. The
     slot names are the css class suffixes: they fix where a button sits on screen. */
  var ACTS = [
    { id: 'shoot',  key: 'A', ar: 'تسديد',     en: 'Shoot'  },
    { id: 'pass',   key: 'S', ar: 'تمرير',     en: 'Pass'   },
    { id: 'cross',  key: 'D', ar: 'عرضية',     en: 'Cross'  },
    { id: 'press',  key: 'X', ar: 'ضغط',       en: 'Press'  },
    { id: 'sprint', key: 'E', ar: 'جري',       en: 'Sprint' },
    { id: 'lift',   key: 'W', ar: 'رفع الكرة', en: 'Lift'   },
    { id: 'switch', key: 'Q', ar: 'تبديل',     en: 'Switch' },
    { id: 'trick',  key: 'F', ar: 'مراوغة',    en: 'Take on' }
  ];
  var SLOTS = ['switch', 'pass', 'shoot', 'sprint', 'tackle', 'cross', 'trick'];
  var DEFAULT_BINDS = { switch: 'switch', pass: 'pass', shoot: 'shoot', sprint: 'sprint', tackle: 'press', cross: 'cross', trick: 'trick' };
  function findAct(id) {
    for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === id) return ACTS[i];
    return null;
  }
  function actName(a) { return S.lang === 'en' ? a.en : a.ar; }
  function binds() {
    if (!S.binds || typeof S.binds !== 'object') S.binds = {};
    SLOTS.forEach(function (sl) {
      if (!findAct(S.binds[sl])) S.binds[sl] = DEFAULT_BINDS[sl];
    });
    return S.binds;
  }
  function applyBinds() {
    var b = binds();
    var btns = document.querySelectorAll('.abtn[data-slot]');
    for (var i = 0; i < btns.length; i++) {
      var a = findAct(b[btns[i].getAttribute('data-slot')]) || ACTS[0];
      btns[i].setAttribute('data-act', a.id);
      btns[i].setAttribute('aria-label', a.key + ' · ' + actName(a));
      var lbl = btns[i].querySelector('.abtn-lbl');
      if (lbl) lbl.textContent = actName(a);
    }
  }

  /* ---------------- the remap screen ---------------- */
  function renderKeys() {
    var box = $('keysList');
    if (!box) return;
    var b = binds();
    box.innerHTML = '';
    SLOTS.forEach(function (sl) {
      var a = findAct(b[sl]) || ACTS[0];
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'keys-row';
      row.innerHTML = '<i class="keys-key">' + a.key + '</i><b>' + actName(a) + '</b>' +
        '<span class="keys-pos">' + FB.t('slot_' + sl) + '</span>' +
        '<span class="keys-go">' + FB.t('keysPick') + '</span>';
      row.addEventListener('click', function () { pickActFor(sl); });
      box.appendChild(row);
    });
  }
  function pickActFor(slot) {
    var box = $('keysList');
    if (!box) return;
    var b = binds();
    box.innerHTML = '<p class="mini-title">' + FB.t('keysPick') + '</p>';
    ACTS.forEach(function (a) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'keys-row' + (b[slot] === a.id ? ' is-on' : '');
      row.innerHTML = '<i class="keys-key">' + a.key + '</i><b>' + actName(a) + '</b>';
      row.addEventListener('click', function () { assignAct(slot, a.id); });
      box.appendChild(row);
    });
  }
  function assignAct(slot, actId) {
    var b = binds(), from = null;
    SLOTS.forEach(function (s2) { if (b[s2] === actId) from = s2; });
    var old = b[slot];
    b[slot] = actId;
    if (from && from !== slot) b[from] = old;   /* swap, so no action is ever lost */
    save(); applyBinds(); renderKeys();
  }
  var keysBack = 's-menu';
  function openKeys(back) {
    keysBack = back || 's-menu';
    if (back === 's-match' && match) match.paused = true;
    renderKeys();
    show('s-keys');
  }
  function bindKeysScreen() {
    /* the controls screen is reachable from the menu and from the pause card, so the
       buttons can be changed before a match and again in the middle of one */
    if ($('btnKeys')) $('btnKeys').addEventListener('click', function () { openKeys('s-menu'); });
    if ($('btnCloseKeys')) $('btnCloseKeys').addEventListener('click', function () { show(keysBack); });
    if ($('btnKeysReset')) $('btnKeysReset').addEventListener('click', function () {
      S.binds = null; save(); applyBinds(); renderKeys();
    });
  }

  /* a season belongs to the club that started it, so each club keeps its own and
     switching club in the picker shows that club's table, never another one's */
  var leagues = {};
  function lkey(i) { var t = FB.TEAMS[i]; return t ? t.id : ''; }
  function selectLeague(i) { league = leagues[lkey(i)] || null; }
  function fixLeague(L) {
    if (L.divs) applyDivFlags(L.divs);
    if (!L.divIds) {
      L.div = L.div || 0;
      L.divIds = {};
      L.divIds[L.div] = divIdx(L.div);
      L.divIds[L.div ? 0 : 1] = divIdx(L.div ? 0 : 1);
    }
    if (!L.fixtures2) {                          // a save from before the two divisions
      var oids = divIdx((L.div || 0) ? 0 : 1);
      L.table2 = newTable(oids);
      L.fixtures2 = makeFixtures(oids);
      L.results2 = [];
    }
    return L;
  }
  function loadLeague() {
    leagues = {};
    try {
      var raw = localStorage.getItem('fbd-league-v1');
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.team != null && d.fixtures) {          // the old single-season save
          var t0 = FB.TEAMS[d.team];
          if (t0) leagues[t0.id] = d;
        } else if (d && typeof d === 'object') {
          leagues = d;
        }
      }
    } catch (e) { leagues = {}; }
    Object.keys(leagues).forEach(function (k) { if (leagues[k] && leagues[k].fixtures) fixLeague(leagues[k]); else delete leagues[k]; });
    selectLeague(S.team);
  }
  function saveLeague() {
    if (league && league.team != null) leagues[lkey(league.team)] = league;
    try { localStorage.setItem('fbd-league-v1', JSON.stringify(leagues)); } catch (e) {}
  }

  /* ---------------- i18n ---------------- */
  function applyLang() {
    FB.lang = S.lang;
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === 'en' ? 'ltr' : 'rtl';
    var dict = FB.I18N[S.lang] || FB.I18N.ar;
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      if (dict[key] != null) els[i].textContent = dict[key];
    }
    var opts = document.querySelectorAll('[data-i18n-opt]');
    for (var j = 0; j < opts.length; j++) {
      var k2 = opts[j].getAttribute('data-i18n-opt');
      if (dict[k2] != null) opts[j].textContent = dict[k2];
    }
    var brandEls = document.querySelectorAll('[data-brand-name]');
    for (var b = 0; b < brandEls.length; b++) brandEls[b].textContent = FB.brand();
    document.title = FB.brand() + (S.lang === 'en' ? ' — TANTAWE' : ' — طنطاوي');
    var meta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (meta) meta.setAttribute('content', FB.brand());
    var btn = document.querySelectorAll('.lang-btn[data-lang]');
    for (var q = 0; q < btn.length; q++) btn[q].classList.toggle('is-on', btn[q].getAttribute('data-lang') === S.lang);
    try { localStorage.setItem('fbd-lang', S.lang); } catch (e) {}
  }

  /* ---------------- menus ---------------- */
  function buildTeams() {
    var grid = $('teamGrid');
    grid.innerHTML = '';
    var groups = [
      { d: 0, ar: 'القسم الأول', en: 'Premier division' },
      { d: 1, ar: 'القسم الثاني', en: 'Second division' }
    ];
    groups.forEach(function (g) {
      var ids = divIdx(g.d);
      if (!ids.length) return;
      var h = document.createElement('div');
      h.className = 'team-group';
      h.textContent = S.lang === 'en' ? g.en : g.ar;
      grid.appendChild(h);
      ids.forEach(function (i) { teamCard(grid, i); });
    });
    $('teamNote').textContent = S.lang === 'en' ? FB.TEAMS[S.team].en : FB.TEAMS[S.team].ar;
  }
  /* one club card; the picker shows both divisions, each under its own heading */
  function teamCard(grid, i) {
      var t = FB.TEAMS[i];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'team' + (i === S.team ? ' is-on' : '');
      b.setAttribute('data-team', i);
      var kit = document.createElement('span');
      kit.className = 'kit';
      if (FB.badgeSVG) { kit.innerHTML = FB.badgeSVG(t, 30); kit.classList.add('has-badge'); }
      else kit.style.background = 'linear-gradient(100deg,' + t.c1 + ' 0 32%,' + t.c2 + ' 32% 68%,' + t.c1 + ' 68% 100%)';
      var nm = document.createElement('span');
      nm.className = 'team-name';
      var bb = document.createElement('b');
      bb.textContent = S.lang === 'en' ? t.en : t.ar;
      var ii = document.createElement('i');
      ii.textContent = S.lang === 'en' ? t.sEn : '';
      if (S.lang === 'ar') ii.textContent = '';
      nm.appendChild(bb); nm.appendChild(ii);
      b.appendChild(kit); b.appendChild(nm);
      b.addEventListener('click', function () {
        S.team = i;
        if (S.opp === i) S.opp = (i + 1) % FB.TEAMS.length;
        save(); selectLeague(i); buildTeams(); buildOpps();
      });
      grid.appendChild(b);
  }

  function buildOpps() {
    var sel = $('optOpp');
    sel.innerHTML = '';
    FB.TEAMS.forEach(function (t, i) {
      if (i === S.team) return;
      var o = document.createElement('option');
      o.value = i;
      o.textContent = S.lang === 'en' ? t.en : t.ar;
      if (i === S.opp) o.selected = true;
      sel.appendChild(o);
    });
  }

  function teamName(side) {
    var t = match ? match.teams[side].club : FB.TEAMS[side === 0 ? S.team : S.opp];
    return S.lang === 'en' ? t.en : t.ar;
  }
  /* a club badge in place of the flat colour chip */
  function setBadge(el, team, size) {
    if (!el || !FB.badgeSVG) return;
    el.innerHTML = FB.badgeSVG(team, size);
    el.classList.add('has-badge');
  }

  function kitOf(side) {
    var k = match ? match.teams[side].kit : FB.TEAMS[side === 0 ? S.team : S.opp];
    return { c1: k.c1, c2: k.c2 };
  }

  /* ---------------- league ---------------- */
  function makeFixtures(list) {
    var ids = list.slice(), i, n = ids.length;
    var rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var pairs = [];
      for (i = 0; i < n / 2; i++) {
        var a = ids[i], b = ids[n - 1 - i];
        pairs.push(r % 2 ? [b, a] : [a, b]);
      }
      rounds.push(pairs);
      ids.splice(1, 0, ids.pop());
    }
    return rounds;
  }
  /* the two divisions share one club list, so a club's index is stable and a
     promotion only flips its div flag */
  function divIdx(d) {
    var out = [];
    FB.TEAMS.forEach(function (t, i) { if ((t.div || 0) === d) out.push(i); });
    return out;
  }
  function newTable(ids) {
    var t = {};
    ids.forEach(function (i) { t[FB.TEAMS[i].id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; });
    return t;
  }
  function newLeague(team) {
    var flags = null;
    if (league && league.table && league.round >= league.fixtures.length && !league.promoted) { applyPromotion(); flags = league.divs; }
    var div = FB.TEAMS[team].div || 0, other = div ? 0 : 1;
    var ids = divIdx(div), oids = divIdx(other);
    league = {
      season: league && league.season ? league.season + 1 : 1,
      team: team, div: div, round: 0,
      table: newTable(ids), fixtures: makeFixtures(ids),
      table2: newTable(oids), fixtures2: makeFixtures(oids),
      divIds: (function () { var o = {}; o[div] = ids; o[other] = oids; return o; })(),
      results: [], results2: []
    };
    if (flags) { league.divs = flags; applyDivFlags(flags); }
    saveLeague();
  }
  /* the bottom two of the top flight swap with the top two of the second */
  function applyPromotion() {
    var ids0 = league.divIds ? league.divIds[0] : divIdx(0);
    var ids1 = league.divIds ? league.divIds[1] : divIdx(1);
    var t1 = league.div ? league.table2 : league.table;
    var t2 = league.div ? league.table : league.table2;
    var down = tableRows(t1, ids0).slice(-2).map(function (x) { return x.t; });
    var up = tableRows(t2, ids1).slice(0, 2).map(function (x) { return x.t; });
    down.forEach(function (t) { t.div = 1; });
    up.forEach(function (t) { t.div = 0; });
    var flags = {};
    FB.TEAMS.forEach(function (t) { flags[t.id] = t.div || 0; });
    league.divs = flags;
    league.lastSwap = {
      up: up.map(function (t) { return t.id; }),
      down: down.map(function (t) { return t.id; })
    };
  }
  function applyDivFlags(flags) {
    FB.TEAMS.forEach(function (t) { if (flags[t.id] != null) t.div = flags[t.id]; });
  }
  function tableRows(tbl, ids) {
    tbl = tbl || league.table;
    ids = ids || (league.divIds ? league.divIds[league.div || 0] : divIdx(league.div || 0));
    return ids.map(function (i) {
      var t = FB.TEAMS[i], r = tbl[t.id] || { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
      return { t: t, r: r, pts: r.w * 3 + r.d, gd: r.gf - r.ga };
    }).sort(function (a, b) {
      return b.pts - a.pts || b.gd - a.gd || b.r.gf - a.r.gf || (a.t.div - b.t.div);
    });
  }
  function recordResult(home, away, gh, ga, tbl) {
    tbl = tbl || league.table;
    var a = tbl[FB.TEAMS[home].id], b = tbl[FB.TEAMS[away].id];
    a.p++; b.p++; a.gf += gh; a.ga += ga; b.gf += ga; b.ga += gh;
    if (gh > ga) { a.w++; b.l++; } else if (gh < ga) { b.w++; a.l++; } else { a.d++; b.d++; }
  }
  function pois(l) {
    var L = Math.exp(-l), k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L);
    return k - 1;
  }
  function simMatch(home, away) {
    var a = FB.TEAMS[home].str, b = FB.TEAMS[away].str;
    var ha = 1.35 + (a - b) * 0.11, hb = 1.05 + (b - a) * 0.11;
    return [Math.min(6, pois(Math.max(0.2, ha))), Math.min(6, pois(Math.max(0.2, hb)))];
  }
  function userFixture(round) {
    var pairs = league.fixtures[round] || [];
    for (var i = 0; i < pairs.length; i++) {
      if (pairs[i][0] === league.team || pairs[i][1] === league.team) return pairs[i];
    }
    return null;
  }
  function playLeagueRound(gh, ga) {
    var pairs = league.fixtures[league.round] || [];
    var mine = userFixture(league.round);
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      var sh, sa;
      if (mine && p === mine) { sh = gh; sa = ga; }
      else { var sm = simMatch(p[0], p[1]); sh = sm[0]; sa = sm[1]; }
      recordResult(p[0], p[1], sh, sa);
      if (!league.results) league.results = [];
      if (!league.results[league.round]) league.results[league.round] = [];
      league.results[league.round].push([p[0], p[1], sh, sa]);
    }
    var opairs = league.fixtures2[league.round] || [];
    for (var j = 0; j < opairs.length; j++) {
      var q = opairs[j], sm2 = simMatch(q[0], q[1]);
      recordResult(q[0], q[1], sm2[0], sm2[1], league.table2);
      if (!league.results2[league.round]) league.results2[league.round] = [];
      league.results2[league.round].push([q[0], q[1], sm2[0], sm2[1]]);
    }
    league.round++;
    saveLeague();
  }
  /* ---------------- season: the six competitions ---------------- */
  var COMPS_KEY = 'fbd-comps-v1';
  var comps = null, pendingComp = null, oppClubObj = null;
  function loadComps() {
    try { comps = JSON.parse(localStorage.getItem(COMPS_KEY) || 'null'); } catch (e) { comps = null; }
  }
  function saveComps() {
    try { localStorage.setItem(COMPS_KEY, JSON.stringify(comps)); } catch (e) {}
  }
  function ensureComps() {
    var myId = FB.TEAMS[S.team].id;
    if (comps && comps.team === myId) return comps;
    var seed = (Math.floor(Date.now() / 1000) % 90000) + 11;
    var s = FB.buildSeason(myId, seed);
    comps = {
      team: myId, seed: seed,
      cup: s.cup, cafCl: s.cafCl, cafConfed: s.cafConfed,
      egyptSuper: s.egyptSuper, cafSuper: s.cafSuper
    };
    /* item 16: a competition he is not in is played out on the spot, so the row shows a
       winner instead of sitting on "not started" all season */
    ['cup', 'cafCl', 'cafConfed', 'egyptSuper', 'cafSuper'].forEach(function (k) {
      var comp = comps[k];
      if (comp && !userInComp(comp, myId) && FB.settleComp) FB.settleComp(comp);
    });
    /* item 16: the African Super Cup only exists once the two African finals are known,
       so it is filled in here and settled if he is not one of the two */
    var cafS = comps.cafSuper;
    if (cafS && !cafS.winner && (!cafS.pairs || !cafS.pairs.length) &&
        comps.cafCl && comps.cafCl.winner && comps.cafConfed && comps.cafConfed.winner) {
      cafS.pairs = [[comps.cafCl.winner, comps.cafConfed.winner]];
      if (!userInComp(cafS, myId) && FB.settleComp) FB.settleComp(cafS);
    }
    /* a super cup is one match, so if he is in it, it opens for him */
    ['egyptSuper', 'cafSuper'].forEach(function (k) {
      var comp = comps[k];
      if (!comp || comp.winner || !comp.pairs || !comp.pairs.length) return;
      var pr = comp.pairs[0];
      if (pr[0] === myId || pr[1] === myId) {
        comp.open = true;
        comp.userTie = { me: myId, opp: pr[0] === myId ? pr[1] : pr[0], pair: 0 };
      }
    });
    saveComps();
    return comps;
  }
  function compOpenTie(comp) {
    if (!comp || !comp.rounds || !comp.rounds.length) return null;
    var last = comp.rounds[comp.rounds.length - 1];
    return last && last.open && last.userTie ? last : null;
  }
  /* was his club ever in this competition at all? */
  function userInComp(comp, myId) {
    if (!comp) return false;
    if (comp.pairs) {
      for (var q = 0; q < comp.pairs.length; q++) {
        if (comp.pairs[q][0] === myId || comp.pairs[q][1] === myId) return true;
      }
    }
    if (!comp.rounds) return false;
    for (var i = 0; i < comp.rounds.length; i++) {
      var r = comp.rounds[i];
      if (r.userTie) return true;
      var pr = r.pairs || [];
      for (var j = 0; j < pr.length; j++) {
        if (pr[j][0] === myId || pr[j][1] === myId) return true;
      }
    }
    return false;
  }
  function compStatus(comp) {
    var myId = FB.TEAMS[S.team].id;
    if (!comp) return { txt: FB.t('compSoon'), can: false };
    if (!comp.rounds && comp.pairs) {
      if (comp.winner) {
        if (comp.winner === myId) return { txt: FB.t('compWon'), can: false, won: true };
        if (userInComp(comp, myId)) return { txt: FB.t('compOut'), can: false };
        return { txt: FB.t('compWinnerIs') + ' ' + teamNameById(comp.winner), can: false };
      }
      if (comp.open && comp.userTie) return { txt: FB.t('compNext') + ' ' + teamNameById(comp.userTie.opp), can: true, opp: comp.userTie.opp };
      return { txt: FB.t('compSoon'), can: false };
    }
    if (comp.winner) {
      if (comp.winner === myId) return { txt: FB.t('compWon'), can: false, won: true };
      /* item 16: knocked out is a thing that happens to you. A competition he was never
         in is not his elimination, it is somebody else's trophy. */
      if (userInComp(comp, myId)) return { txt: FB.t('compOut'), can: false };
      return { txt: FB.t('compWinnerIs') + ' ' + teamNameById(comp.winner), can: false };
    }
    var tie = compOpenTie(comp);
    if (tie) return { txt: FB.t('compNext') + ' ' + teamNameById(tie.userTie.opp), can: true, opp: tie.userTie.opp };
    return { txt: FB.t('compSoon'), can: false };
  }
  function teamNameById(id) {
    var t = FB.TEAMS.filter(function (x) { return x.id === id; })[0];
    if (!t) t = (FB.AFRICA || []).filter(function (x) { return x.id === id; })[0];
    if (!t) return id;
    return S.lang === 'en' ? (t.en || t.ar) : (t.ar || t.en);
  }
  function teamIndexById(id) {
    for (var i = 0; i < FB.TEAMS.length; i++) if (FB.TEAMS[i].id === id) return i;
    return -1;
  }
  function renderSeason() {
    var box = $('seasonComps');
    if (!box) return;
    var c = ensureComps();
    var rows = [
      { key: 'league', comp: null },
      { key: 'cup', comp: c.cup },
      { key: 'egyptSuper', comp: c.egyptSuper },
      { key: 'cafCl', comp: c.cafCl },
      { key: 'cafConfed', comp: c.cafConfed },
      { key: 'cafSuper', comp: c.cafSuper }
    ];
    /* item 16: a competition that cannot exist yet is not listed. The African Super Cup
       needs the two African finals, so it appears once they are decided. */
    if (c.cafSuper && !c.cafSuper.winner && (!c.cafSuper.pairs || !c.cafSuper.pairs.length)) {
      rows = rows.filter(function (r) { return r.key !== 'cafSuper'; });
    }
    var myDiv = FB.TEAMS[S.team].div || 0;   // the list describes the club you have picked
    if (myDiv) {
      var notForDiv2 = ['cafCl', 'cafConfed', 'cafSuper', 'egyptSuper'];
      rows = rows.filter(function (r) { return notForDiv2.indexOf(r.key) < 0; });
    }
    box.innerHTML = '<p class="mini-title">' + FB.t('compsTitle') + '</p>' + rows.map(function (row) {
      var def = FB.COMPS.filter(function (x) { return x.id === row.key; })[0] || { ar: row.key, en: row.key };
      var name = S.lang === 'en' ? def.en : def.ar;
      var st;
      if (row.key === 'league') {
        var rows2 = league ? tableRows() : [];
        var pos = 0;
        rows2.forEach(function (r, i) { if (r.t.id === FB.TEAMS[league ? league.team : S.team].id) pos = i + 1; });
        st = { txt: pos ? '#' + pos + ' · ' + FB.t('matchday') + ' ' + ((league ? league.round : 0) + 1) : FB.t('compSoon'), can: false };
      } else st = compStatus(row.comp);
      return '<div class="comp-row' + (st.won ? ' is-won' : '') + '">' +
        '<span class="comp-name">' + name + '</span>' +
        '<span class="comp-state">' + st.txt + '</span>' +
        (st.can ? '<button type="button" class="comp-play" data-comp="' + row.key + '">' + FB.t('compPlay') + '</button>' : '') +
        '</div>';
    }).join('');
    var btns = box.querySelectorAll('.comp-play');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () { playCompTie(this.getAttribute('data-comp')); });
    }
  }
  function playCompTie(key) {
    var c = ensureComps();
    var comp = c[key];
    var tie = comp.rounds ? compOpenTie(comp) : (comp && comp.open && comp.userTie ? { userTie: comp.userTie } : null);
    if (!tie) return;
    var oppIdx = teamIndexById(tie.userTie.opp);
    if (oppIdx < 0) {
      // an African club: the engine can field it, with a squad of its own
      var ac = (FB.AFRICA || []).filter(function (x) { return x.id === tie.userTie.opp; })[0];
      if (!ac) return;
      oppClubObj = ac;
      pendingComp = key;
      S.mode = 'cup';
      startMatch();
      return;
    }
    oppClubObj = null;
    pendingComp = key;
    S.mode = 'cup';
    S.opp = oppIdx;
    startMatch();
  }
  var TROPHY_SVG = '<svg viewBox="0 0 64 64" width="88" height="88" aria-hidden="true">' +
    '<path d="M20 6h24v6h8v6c0 8-6 13-12 14v6h6a4 4 0 014 4v4H14v-4a4 4 0 014-4h6v-6C18 25 12 20 12 12V8h8z" fill="#E63946"/>' +
    '<path d="M20 6h24v6h8v6c0 6-4 10-8 12 3-6 2-14 0-18H20z" fill="#F7C877" opacity=".55"/>' +
    '<rect x="14" y="48" width="36" height="8" rx="2" fill="#B87F2C"/></svg>';
  function showTrophy(key) {
    var def = FB.COMPS.filter(function (x) { return x.id === key; })[0] || { ar: '', en: '' };
    var myId = FB.TEAMS[S.team].id;
    /* the pitch does the celebrating now: the winners round a podium, the cup in the captain's
       hands, the ground on its feet. The card was eight seconds of text over a frozen match. */
    if (match && FB.startCeremony && !match.ceremony) {
      var ti = match.teams[0].club.id === myId ? 0 : 1;
      FB.startCeremony(match, ti);
      var cl = match.teams[ti].club;
      match.ceremony.team = S.lang === 'en' ? (cl.en || cl.ar) : (cl.ar || cl.en);
      match.ceremony.comp = S.lang === 'en' ? def.en : def.ar;
      show('s-match');
      var sm = $('s-match');
      if (sm) sm.classList.add('is-ceremony');
      if (FB.Audio && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.9);
      /* the celebration is a scene, not a state you are left standing in: after ten seconds
         it hands over to the result board */
      clearTimeout(showTrophy._cer);
      showTrophy._cer = setTimeout(function () {
        var sm2 = $('s-match');
        if (sm2) sm2.classList.remove('is-ceremony');
        if (match) { match.ceremony = null; match.state = 'ended'; }
        show('s-result');
      }, 10000);
      return;
    }
    // the celebration owns the screen: pitch, HUD and controls step out of the way
    var scr = $('s-match');
    if (scr) scr.classList.add('is-trophy');
    overlay('trophyWon', teamNameById(myId), S.lang === 'en' ? def.en : def.ar, 8000, TROPHY_SVG);
    var ov = $('ov');
    if (ov) ov.classList.add('is-trophy');
    if (FB.Audio && FB.Audio.crowdSwell) FB.Audio.crowdSwell(0.7);
    clearTimeout(showTrophy._t);
    showTrophy._t = setTimeout(function () {
      if (scr) scr.classList.remove('is-trophy');
      if (ov) ov.classList.remove('is-trophy');
    }, 8000);
  }
  FB.showTrophy = showTrophy;   // playtest hook
  FB.show = show;
  FB.getTeam = function () { return S.team; };
  FB.renderSeason = renderSeason;

  function renderLeagueMini() {
    var box = $('leagueMini');
    box.innerHTML = '';
    if (!league) return;
    var rows = tableRows();
    var myPos = 0;
    rows.forEach(function (r, i) { if (r.t.id === FB.TEAMS[league.team].id) myPos = i + 1; });
    var fx = userFixture(league.round);
    var line1 = document.createElement('div');
    line1.className = 'row';
    line1.innerHTML = '<span>' + FB.t('matchday') + ' ' + (league.round + 1) + '</span><b>#' + myPos + '</b>';
    box.appendChild(line1);
    var line2 = document.createElement('div');
    line2.className = 'row';
    if (fx) {
      var home = S.lang === 'en' ? FB.TEAMS[fx[0]].en : FB.TEAMS[fx[0]].ar;
      var away = S.lang === 'en' ? FB.TEAMS[fx[1]].en : FB.TEAMS[fx[1]].ar;
      line2.innerHTML = '<span>' + home + '</span><b>' + away + '</b>';
    } else {
      line2.innerHTML = '<span>' + FB.t('seasonOver') + '</span><b>' + FB.t('newSeason') + '</b>';
    }
    box.appendChild(line2);
    $('leagueNote').textContent = FB.t('leagueNote');
    $('btnPlayTxt').textContent = league.round >= league.fixtures.length ? FB.t('newSeason') : FB.t('continueLeague');
  }

  /* item 15: the screens between matches - where you stand, what the rest of the
     matchday did, and who is next. Nothing here changes the table; it reports it. */
  function renderHub(rd) {
    var box = $('resHub');
    if (!box) return;
    if (!league) { box.innerHTML = ''; return; }
    var myId = FB.TEAMS[league.team].id;
    var rows = tableRows(), pos = 0;
    rows.forEach(function (r, i) { if (r.t.id === myId) pos = i + 1; });
    var res = (league.results && league.results[rd]) || [];
    var others = res.filter(function (r) {
      return FB.TEAMS[r[0]].id !== myId && FB.TEAMS[r[1]].id !== myId;
    });
    var html = '<p class="mini-title">' + FB.t('hubTitle') + '</p>' +
      '<div class="hub-pos"><b dir="ltr">' + ld(pos) + '</b><span>' + FB.t('hubPos') +
      ' · ' + FB.t('matchday') + ' ' + ld(league.round) + '</span></div>';
    if (others.length) {
      html += '<p class="hub-sub">' + FB.t('hubOthers') + '</p><div class="hub-list">' +
        others.map(function (r) {
          var h = FB.TEAMS[r[0]], aw = FB.TEAMS[r[1]];
          return '<div class="hub-row"><span>' + (S.lang === 'en' ? h.en : h.ar) + '</span>' +
            '<b dir="ltr">' + ld(r[2]) + ' - ' + ld(r[3]) + '</b>' +
            '<span>' + (S.lang === 'en' ? aw.en : aw.ar) + '</span></div>';
        }).join('') + '</div>';
    }
    var nx = userFixture(league.round);
    html += '<p class="hub-sub">' + FB.t('hubNext') + '</p>';
    if (nx) {
      var h2 = FB.TEAMS[nx[0]], a3 = FB.TEAMS[nx[1]];
      var mineHome = h2.id === myId;
      var opp = mineHome ? a3 : h2;
      html += '<div class="hub-next"><b>' + (S.lang === 'en' ? opp.en : opp.ar) + '</b>' +
        '<span>' + FB.t('matchday') + ' ' + ld(league.round + 1) + '</span></div>';
    } else {
      html += '<div class="hub-next"><b>' + FB.t('hubNoNext') + '</b></div>';
    }
    box.innerHTML = html;
  }

  function renderTable() {
    var body = $('tableBody');
    body.innerHTML = '';
    if (!league) {
      // an empty table with no explanation looks broken, so offer the season right here
      var er = document.createElement('tr');
      er.innerHTML = '<td colspan="9" class="table-empty"><button type="button" class="btn-solid" id="btnStartSeason">' +
        FB.t('startSeason') + '</button><small>' + FB.t('noSeasonYet') + '</small></td>';
      body.appendChild(er);
      var sb = $('btnStartSeason');
      if (sb) sb.addEventListener('click', function () { newLeague(S.team); renderTable(); });
      $('seasonNote').textContent = '';
      $('tableNote').textContent = '';
      if ($('divHead')) $('divHead').textContent = '';
      if ($('zoneLegend')) $('zoneLegend').textContent = '';
      return;
    }
    tableRows().forEach(function (row, i) {
      var tr = document.createElement('tr');
      if (row.t.id === FB.TEAMS[league.team].id) tr.className = 'is-me';
      if (i === 0) tr.className += ' is-top';
      tr.innerHTML = '<td class="pos">' + (i + 1) + '</td>' +
        '<td><span class="tname"><i class="chip has-badge">' + (FB.badgeSVG ? FB.badgeSVG(row.t, 15) : '') + '</i>' +
        (S.lang === 'en' ? row.t.en : row.t.ar) + '</span></td>' +
        '<td>' + row.r.p + '</td><td>' + row.r.w + '</td><td>' + row.r.d + '</td><td>' + row.r.l + '</td>' +
        '<td>' + row.r.gf + '</td><td>' + row.r.ga + '</td><td class="pts">' + row.pts + '</td>';
      body.appendChild(tr);
    });
    var rows = tableRows();
    body.querySelectorAll('tr').forEach(function (tr, i) {
      if (i < 2) tr.classList.add('is-up');
      if (i >= rows.length - 2) tr.classList.add('is-down');
    });
    $('seasonNote').textContent = FB.t('matchday') + ' ' + Math.min(league.round + 1, league.fixtures.length);
    if ($('divHead')) {
      $('divHead').textContent = S.lang === 'en'
        ? (league.div ? 'Second division' : 'Premier division')
        : (league.div ? 'القسم الثاني' : 'القسم الأول');
    }
    var legend = S.lang === 'en'
      ? (league.div ? 'Green: promoted · Red: bottom two' : 'Green: top two · Red: relegated')
      : (league.div ? 'الأخضر: تصعيد · الأحمر: آخر موضعين' : 'الأخضر: أول موضعين · الأحمر: هبوط');
    if ($('zoneLegend')) $('zoneLegend').textContent = legend;
    $('tableNote').textContent = FB.t('tableNote');
  }

  /* ---------------- screens ---------------- */
  /* ---------------- wide screen ----------------
     The match is built for a landscape phone. Android hands us fullscreen and an
     orientation lock from the kick-off tap; iOS refuses to lock, so there we ask
     for the turn with an overlay instead of showing a broken portrait pitch. */
  function isPhonePortrait() {
    var w = window.innerWidth, h = window.innerHeight;
    return h > w && Math.min(w, h) <= 560;
  }
  function enterImmersive() {
    try {
      var el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        var p = el.requestFullscreen({ navigationUI: 'hide' });
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    try {
      if (screen.orientation && screen.orientation.lock) {
        var q = screen.orientation.lock('landscape');
        if (q && q.catch) q.catch(function () {});
      }
    } catch (e) {}
    updateGate();
  }
  function exitImmersive() {
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    updateGate();
  }
  function updateGate() {
    var gate = $('rotateGate');
    if (!gate) return;
    var sm = $('s-match');
    var onMatch = !!(match && !match.done && sm && sm.classList.contains('is-on'));
    var show = onMatch && isPhonePortrait();
    gate.hidden = !show;
    gate.classList.toggle('is-on', show);
    if (show && match && !match.paused) { match.paused = true; gate.pausedByGate = true; }
    else if (!show && gate.pausedByGate && match) { match.paused = false; gate.pausedByGate = false; lastTs = 0; }
    var fsb = $('btnFs');
    if (fsb) fsb.hidden = !document.fullscreenElement;
  }
  FB.updateGate = updateGate;

  function show(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.toggle('is-on', screens[i].id === id);
    if (id === 's-market' && FB.Market) FB.Market.render();
    if (id === 's-match') {
      FB.Renderer.resize();
      window.scrollTo(0, 0);
    }
    if (typeof updateGate === 'function') updateGate();
  }

  var ovTimer = 0;
  function overlay(kickerKey, title, sub, ms, icon) {
    var ov = $('ov');
    var ic = $('ovIcon');
    if (ic) ic.innerHTML = icon || '';
    $('ovKicker').textContent = kickerKey ? FB.t(kickerKey) : '';
    $('ovTitle').textContent = title || '';
    $('ovSub').textContent = sub || '';
    if ($('ovGround') && kickerKey !== 'kickoffMsg') { var gg = $('ovGround'); if (gg) gg.textContent = ''; }
    ov.hidden = false;
    clearTimeout(ovTimer);
    ovTimer = setTimeout(function () { ov.hidden = true; }, ms || 1500);
  }

  /* one line of commentary under the scoreboard, the way a broadcast does it */
  var tickTimer = 0;
  function ticker(text) {
    var el = $('ticker');
    if (!el || !text) return;
    var sp = el.querySelector('span');
    if (sp) sp.textContent = text;
    el.hidden = false;
    el.classList.remove('is-in');
    void el.offsetWidth;
    el.classList.add('is-in');
    clearTimeout(tickTimer);
    tickTimer = setTimeout(function () { el.hidden = true; el.classList.remove('is-in'); }, 2600);
  }

  /* the commentator. Every line runs as a caption under the scoreboard; if
     audio/commentary.json exists the same line also plays as bundled audio, so the
     game is never silent and never needs the network while you play. */
  var commTimer = 0, commAudio = null, commTried = false, commLastAt = 0, commPlaying = null, commRecent = [];
  // how soon the next line may follow this one: a designed pair like the formation read then the kickoff is tighter
  var commGapNext = 4200;
  // item 9: commentary has its own level, separate from the crowd and the effects
  var commVol = 1;
  try { var cv0 = parseFloat(localStorage.getItem('fb.commvol')); if (cv0 >= 0 && cv0 <= 1) commVol = cv0; } catch (e0) {}
  FB.setCommVol = function (v) {
    commVol = Math.max(0, Math.min(1, +v || 0));
    try { localStorage.setItem('fb.commvol', String(commVol)); } catch (e) {}
  };
  FB.commVol = function () { return commVol; };
  // the engine fires the opening kickoff inside createMatch, before this file has the match in hand:
  // that line belongs after the formation read, so the read owns the opening whistle and line
  var commOpening = false, preReadUntil = 0;
  // the commentary switch lives in the HUD and remembers the answer between matches
  var commOn = true;
  try { commOn = localStorage.getItem('fb.comm') !== '0'; } catch (e) { commOn = true; }
  function paintComm() {
    var b = $('btnComm');
    if (!b) return;
    b.classList.toggle('is-off', !commOn);
    b.setAttribute('aria-pressed', commOn ? 'true' : 'false');
  }
  function loadCommAudio() {
    if (commTried) return;
    commTried = true;
    try {
      fetch('audio/commentary.json', { cache: 'force-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { commAudio = j; })
        .catch(function () { commAudio = null; commTried = false; });
    } catch (e) { commAudio = null; commTried = false; }
  }
  /* one line, once per match: the rotation is shuffled with a seed taken at kickoff,
     so three matches in a row do not sound the same */
  function commPick(pick) {
    var m = match;
    if (!m) return pick[Math.floor(Math.random() * pick.length)];
    if (!m._commUsed) m._commUsed = {};
    if (!m._commOrder) { m._commOrder = {}; }
    var fresh = pick.filter(function (k) { return !m._commUsed[k]; });
    if (!fresh.length) { m._commUsed = {}; fresh = pick.slice(); }   // pool exhausted: start it again
    var salt = (m._commSeed = m._commSeed || Math.floor(Math.random() * 100000));
    var idx = Math.abs((fresh.length * 7919 + salt + (m._commN = (m._commN || 0) + 1) * 31)) % fresh.length;
    var key = fresh[idx];
    m._commUsed[key] = 1;
    return key;
  }

  /* the scorer's name is its own clip, played after the shout the way a commentator does it */
  function sayName(p) {
    if (!commOn || !p || !p.name) return;
    var key = (p.name && (p.name.ar || p.name.en)) || '';
    var files = commAudio && commAudio.__names && commAudio.__names[key];
    if (!files) return;
    try {
      var src = files[Math.floor(Math.random() * files.length)];
      var a = new Audio('audio/' + src);
      a.volume = 0.85 * commVol;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function sayThenName(keys, p) {
    say(keys);
    if (p) setTimeout(function () { sayName(p); }, 1100);
  }

  var commUsedAt = {};
  /* opt.text: a line with no recorded clip, carried by the caption (the formation read);
     opt.nextGap: how soon the next line may follow, for a pair that is meant to run together */
  function say(keys, opt) {
    if (!commOn) return;
    var el = $('comm'), tx = $('commText');
    if (!el || !tx) return;
    opt = opt || {};
    var pick = Array.isArray(keys) ? keys : (keys == null ? [] : [keys]);
    var nowPick = Date.now();
    var fresh = pick.filter(function (k) { return commRecent.indexOf(k) < 0; });
    if (!fresh.length) fresh = pick;
    // a line heard in the last 45 seconds only comes back when every line in the pool is that recent
    var cool = fresh.filter(function (k) { return !commUsedAt[k] || nowPick - commUsedAt[k] > 45000; });
    if (cool.length) fresh = cool;
    else fresh = fresh.slice().sort(function (a, b) { return (commUsedAt[a] || 0) - (commUsedAt[b] || 0); });
    var key = commPick(fresh);
    var line = opt.text || (key ? FB.t(key) : '');
    if (!line) return;
    // a goal always wins; every other line keeps a gap so two lines never step on each other
    var nowMs = Date.now();
    if (!opt.text && !/^commentGoal/.test(key || '') && nowMs - commLastAt < commGapNext) return;
    commLastAt = nowMs;
    commGapNext = opt.nextGap || 4200;
    if (key) { commUsedAt[key] = nowMs; commRecent.push(key); }
    if (commRecent.length > 5) commRecent.shift();
    tx.textContent = line;
    el.hidden = false;
    el.classList.remove('is-in');
    void el.offsetWidth;
    el.classList.add('is-in');
    clearTimeout(commTimer);
    /* three seconds, not three and a half: the strip sits over the pitch and every tenth of a
       second it holds is grass the player cannot see */
    commTimer = setTimeout(function () { el.hidden = true; el.classList.remove('is-in'); }, 3000);
    loadCommAudio();
    if (commAudio && commAudio[key]) {
      try {
        var clips = commAudio[key];
        var src = clips[Math.floor(Math.random() * clips.length)];
        if (commPlaying) { try { commPlaying.pause(); } catch (e2) {} commPlaying = null; }
        var a = new Audio('audio/' + src);
        a.volume = 0.85 * commVol;
        commPlaying = a;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    }
  }
  /* the match does not go quiet: every few seconds the commentator says what he sees,
     picked from the part of the pitch the ball is in, never a line used in the last five */
  function ambientLine() {
    var b = match.ball, P = match.pitch, gk = null, i;
    for (i = 0; i < match.players.length; i++) {
      var q = match.players[i];
      if (q.team === match.userTeam && q.isGK) { gk = q; break; }
    }
    var dir = gk && gk.y ? -Math.sign(gk.y) : 1;
    var prog = (b.y * dir) / (P.l / 2);
    var theirs = !!(b.owner && b.owner.team !== match.userTeam);
    if (prog < -0.3) {
      return theirs ? ['commentTense1', 'commentTense2', 'commentTense3']
                    : ['commentOwn1', 'commentOwn2', 'commentOwn3', 'commentOwn4', 'commentOwn5'];
    }
    if (prog < 0.25) return ['commentMid1', 'commentMid2', 'commentMid3', 'commentMid4', 'commentMid5', 'commentMid6'];
    if (prog < 0.68) return ['commentAtt1', 'commentAtt2', 'commentAtt3', 'commentAtt4', 'commentAtt5', 'commentAtt6'];
    return ['commentBox1', 'commentBox2', 'commentBox3', 'commentBox4'];
  }
  FB.say = say;

  /* the same stat rows serve the result card and the half-time card */
  function statsHTML(st) {
    if (!st) return '';
    var poss = st.possFrames[0] + st.possFrames[1];
    var possPct = poss > 0 ? Math.round(st.possFrames[0] / poss * 100) : 50;
    /* possession is one number with its label, not a number on each side: the box used
       to print the same figure twice and the percent sign landed before the digits */
    var html = '<div class="stat"><b dir="ltr">' + ldB(possPct) + '%</b><span>' +
      FB.t('statPossession') + '</span><b></b></div>';
    var rows = [
      [FB.t('statShots'), st.shots[0], st.shots[1]],
      [FB.t('statOnTarget'), st.onTarget[0], st.onTarget[1]],
      [FB.t('statSaves'), st.saves[0], st.saves[1]],
      [FB.t('statCorners'), st.corners[0], st.corners[1]],
      [FB.t('statFouls'), st.fouls[0], st.fouls[1]]
    ];
    html += rows.map(function (s) {
      return '<div class="stat"><b dir="ltr">' + ld(s[1]) + '</b><span>' + s[0] + '</span><b dir="ltr">' + ld(s[2]) + '</b></div>';
    }).join('');
    return html;
  }

  /* ---------------- match ---------------- */
  function startMatch() {
    enterImmersive();
    var oppIdx = S.opp;
    var home = S.team, away = oppIdx, userHome = true;
    if (S.mode === 'league' && league) {
      var fx = userFixture(league.round);
      if (fx) { userHome = fx[0] === S.team; away = userHome ? fx[1] : fx[0]; }
      if (!fx) { newLeague(S.team); return startMatch(); }
    }
    commOpening = true;
    match = FB.createMatch({
      home: home, away: away, awayClub: oppClubObj || undefined,
      format: S.format, difficulty: S.diff,
      autoSwitch: S.autoSwitch, switchSens: S.switchSens,
      halfLen: S.half, mode: S.mode, human: true, onEvent: onEvent,
      knockout: !!pendingComp   // a competition tie can never be decided by a draw
    });
    oppClubObj = null;
    match.userHome = userHome;
    /* the result board says what the match was, like a broadcast scorebar */
    var compLabel = '';
    if (pendingComp) {
      var cd = (FB.COMPS || []).filter(function (x) { return x.id === pendingComp; })[0];
      if (cd) compLabel = S.lang === 'en' ? cd.en : cd.ar;
    } else if (S.mode === 'quick') {
      compLabel = FB.t('quickMatch');
    } else if (S.mode === 'league' && league) {
      var lg = (FB.COMPS || [])[0] || { ar: 'الدوري المصري', en: 'Egyptian League' };
      compLabel = (S.lang === 'en' ? lg.en : lg.ar) + ' · ' + FB.t('matchday') + ' ' + ld(league.round + 1);
    }
    match.compLabel = compLabel;
    match.userTeam = 0;
    FB.Renderer.resize();
    $('hudHomeName').textContent = teamName(0);
    $('hudAwayName').textContent = teamName(1);
    var k0 = kitOf(0), k1 = kitOf(1);
    $('hudHomeKit').style.setProperty('--k1', k0.c1);
    $('hudHomeKit').style.setProperty('--k2', k0.c2);
    $('hudAwayKit').style.setProperty('--k1', k1.c1);
    $('hudAwayKit').style.setProperty('--k2', k1.c2);
    setBadge($('hudHomeKit'), match.teams[0].club, 20);
    setBadge($('hudAwayKit'), match.teams[1].club, 20);
    $('pause').hidden = true;
    show('s-match');
    var smc = $('s-match');
    if (smc) smc.classList.remove('is-ceremony');
    lastTs = 0; acc = 0;
    var tk = $('ticker');
    if (tk) { tk.hidden = true; tk.classList.remove('is-in'); }
    var cm = $('comm');
    if (cm) { cm.hidden = true; cm.classList.remove('is-in'); }
    var htc = $('htCard');
    if (htc) htc.hidden = true;
    /* the ground is named before the whistle: a stadium the player can name is a stadium he
       notices changing */
    var st = FB.stadiumOf ? FB.stadiumOf(match) : null;
    var groundName = st ? (st.name || (S.lang === 'en' ? st.en : st.ar)) : '';
    /* On a first run the controls panel opens over the pitch and the match stays paused, so an
       overlay fired here expires behind it and the player never sees the ground named. The
       card waits for the whistle instead of running on a timer behind a panel. */
    (function nameGround(tries) {
      if (!match) return;
      if (match.paused && (tries || 0) < 60) { setTimeout(function () { nameGround((tries || 0) + 1); }, 250); return; }
      overlay('kickoffMsg', teamName(0) + ' × ' + teamName(1),
              (S.lang === 'en' ? 'standing = feint · running = take-on' : 'واقف = فينت · جاري = مراوغة'), 2200);
      var gEl = $('ovGround');
      if (gEl) gEl.textContent = groundName;
    })(0);
    preMatchRead();
    if (FB.Audio) FB.Audio.init();
    if (location.search.indexOf('debug') >= 0) FB.match = match;   // playtest hook
    if (!raf) raf = requestAnimationFrame(loop);
    if (FB.Coach) FB.Coach.onStart(match);
  }

  /* item 8: DLS reads both formations before the whistle. There is no recorded clip for this
     line, so the caption carries it and the whistle waits for the read to finish. */
  function formationOf(i) {
    var tm = match && match.teams && match.teams[i];
    return tm && tm.club && tm.club.form ? String(tm.club.form) : '';
  }
  function preMatchRead() {
    if (!match) return;
    commOpening = false;
    var kickoff = function () {
      if (!match) return;
      match.paused = false;
      if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
      say(['commentKickoff1', 'commentKickoff2', 'commentKickoff3']);
    };
    var f0 = formationOf(0), f1 = formationOf(1);
    var line = f0 && f1 ? FB.t('commFormation') : '';
    if (!line) { kickoff(); return; }
    line = line.split('{a}').join(teamName(0)).split('{f0}').join(ld(f0))
               .split('{b}').join(teamName(1)).split('{f1}').join(ld(f1));
    match.paused = true;
    say([], { text: line, nextGap: 3000 });
    preReadUntil = Date.now() + 3300;   // the frame loop releases the whistle, so nothing is left on a timer
  }
  /* the formation read holds the whistle for as long as the caption is up, then the whistle goes */
  function preReadTick() {
    if (!preReadUntil || Date.now() < preReadUntil) return;
    preReadUntil = 0;
    if (!match) return;
    match.paused = false;
    if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
    say(['commentKickoff1', 'commentKickoff2', 'commentKickoff3']);
  }
  FB.preReadTick = preReadTick;

  // the caption already said it: a second box under it repeating the same foul reads as a bug
  function captionLive() {
    var el = $('comm');
    return !!(commOn && el && !el.hidden);
  }

  // every number on an Arabic screen is Arabic-Indic
  function ld(v) { return FB.localDigits ? FB.localDigits(String(v)) : String(v); }
  /* ٠ and ١ are the two Arabic-Indic digits that read as a speck and a bare stroke at
     small sizes; a stat value wraps them so the stylesheet can size them up */
  function ldB(v) {
    return ld(v).replace(/٠/g, '<span class="d0">٠</span>').replace(/١/g, '<span class="d1">١</span>');
  }

  var offsideAt = 0, hintAt = 0, hintSeen = 0;
  function onEvent(type, data) {
    if (type === 'goal') {
      sayThenName(['commentGoal1', 'commentGoal2', 'commentGoal3'], data && data.scorer);
      if (FB.Audio && FB.Audio.pa) setTimeout(function () { FB.Audio.pa(); }, 2600);
      var sc = data.scorer;
      // the score is the headline and reads left to right; the team and the scorer sit under it
      var scoreTxt = '\u2066' + ld(data.score[0]) + ' - ' + ld(data.score[1]) + '\u2069';
      overlay('goal', scoreTxt, teamName(data.team) + (sc && sc.name ? '  ·  ' + sc.name + ' ' + sc.minute + "'" : ''), 2800);
    } else if (type === 'offside') {
      // item 17: the flag reaches him. The engine has called it since item 10 but the player
      // never saw a whistle, a line or a reason for the stoppage.
      offsideAt = Date.now();
      say(['commentOff1', 'commentOff2']);
      ticker(FB.t('tickOff') + ' ' + teamName(data.team));
      if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
      overlay('offsideKick', FB.t('offsideMsg'), teamName(data.team), 1500);
      // hold the stoppage a beat longer than a throw-in so he reads why the whistle went
      if (match && match.restart) match.timer = Math.max(match.timer || 0, 1.7);
    } else if (type === 'corner') {
      say(['commentCorner1', 'commentCorner2']);
      if (!captionLive()) ticker(FB.t('tickCorner') + ' ' + teamName(data.team));
    } else if (type === 'foul') {
      sayThenName(['commentFoul1', 'commentFoul2'], data && data.player);
      if (!captionLive()) ticker(FB.t('tickFoul') + ' ' + teamName(data.team));
    } else if (type === 'save') {
      sayThenName(['commentSave1', 'commentSave2', 'commentSave3'], data && data.player);
      if (FB.Audio && FB.Audio.saveOh) FB.Audio.saveOh();
      if (!captionLive()) ticker(FB.t('tickSave'));
    } else if (type === 'block') {
      say('commentBlock1');
      if (!captionLive()) ticker(FB.t('tickBlock'));
    } else if (type === 'miss') {
      say(['commentMiss1', 'commentMiss2', 'commentMiss3']);
      ticker(FB.t('tickMiss'));
    } else if (type === 'post') {
      say(['commentPost1', 'commentPost2']);
      ticker(FB.t('tickPost'));
    } else if (type === 'stoppage') {
      ticker(FB.t('tickStoppage') + '  +' + data.minutes + "'");
    } else if (type === 'card') {
      var isRed = data && data.color === 'red';
      sayThenName(isRed ? ['commentRed1'] : ['commentYellow1', 'commentYellow2'], data && data.player);
      var pn = data && data.player && data.player.name ? (data.player.name[FB.lang] || data.player.name.ar) : '';
      ticker((isRed ? '🟥 ' : '🟨 ') + pn);
      if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
      // item 9: the ground answers the card, and the PA reads it out
      if (isRed && FB.Audio && FB.Audio.redCard) FB.Audio.redCard();
      if (FB.Audio && FB.Audio.pa) setTimeout(function () { FB.Audio.pa(); }, 1400);
    } else if (type === 'tackle') {
      say(['commentTackle1', 'commentTackle2', 'commentTackle3']);
    } else if (type === 'penalty') {
      say('commentPen1');
      if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
    } else if (type === 'trick') {
      overlay('trickDone', '', '', 1200);
    } else if (type === 'trickLost') {
      overlay('trickLost', '', '', 1200);
    } else if (type === 'kickoff') {
      // the opening one is spoken by the formation read, after it has read both sides
      if (commOpening) { commOpening = false; return; }
      // every kickoff gets the whistle and the line, not only the first one of the match
      if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
      say(['commentKickoff1', 'commentKickoff2', 'commentKickoff3']);
    } else if (type === 'restart') {
      if (FB.Audio && FB.Audio.whistle) FB.Audio.whistle();
      if (data && data.type === 'throwIn') say(['commentThrow1', 'commentThrow2']);
      else if (data && data.type === 'corner') say(['commentCorner1', 'commentCorner2']);
      else if (data && data.type === 'goalKick') say(['commentGoalKick1', 'commentGoalKick2']);
      else if (data && data.type === 'freeKick') say(['commentFoul1', 'commentFoul2']);
      // a set piece you are taking already has the aim hint on screen
      // an offside restart keeps the offside card up: it is the reason play stopped
      if (Date.now() - offsideAt > 900 && (!match || match.state !== 'setpiece')) overlay('', FB.t(data.type), '', 1100);
    } else if (type === 'play' && match && match.elapsed < 0.5) {
      // the kickoff event owns the whistle and the line: nothing repeated here
    } else if (type === 'halftime') {
      say(['commentHalf1', 'commentHalf2']);
      if (FB.Audio) FB.Audio.whistle();
      if (match) {
        match.paused = true;
        // the card is the only thing on screen at the break
        var co = $('coach'); if (co) co.hidden = true;
        var tkc = $('ticker'); if (tkc) { tkc.hidden = true; tkc.classList.remove('is-in'); }
        /* the scoreline is western digits, like the HUD and the result card: in the
           display face the Arabic-Indic zero is a dot, and "· - ١" is not a score */
        $('htScore').innerHTML = '<span>' + teamName(0) + '</span><b dir="ltr">' +
          data.score[0] + ' - ' + data.score[1] + '</b><span>' + teamName(1) + '</span>';
        $('htStats').innerHTML = statsHTML(match.stats);
        var htTitle = $('htCard') && $('htCard').querySelector('.htcard-title');
        if (htTitle) {
          var hh = match ? match.half : 1;
          htTitle.textContent = FB.t(hh >= 3 ? 'htTitleEt' : (hh === 2 ? 'htTitleSecond' : 'htTitleFirst'));
        }
        $('htCard').hidden = false;
        clearTimeout(halfTimer);
        halfTimer = setTimeout(function () {
          if ($('htCard') && !$('htCard').hidden) closeHalfCard();
        }, 6000);
      }
    } else if (type === 'trick') {
      overlay('trickDone', '', '', 1200);
    } else if (type === 'trickLost') {
      overlay('trickLost', '', '', 1200);
    } else if (type === 'kickoff') {
      // after a goal the game restarts from the centre spot, and says so
      if (match && (match.score[0] + match.score[1]) > 0) overlay('kickoffAgain', '', '', 1300);
    } else if (type === 'secondHalf') {
      overlay(data && data.et ? 'extraTime' : 'secondHalf', '', '', 1400);
    } else if (type === 'shootout') {
      overlay('pensStart', '', '', 1600);
    } else if (type === 'penskick') {
      var tally = ld(data.me) + '-' + ld(data.opp);
      overlay(data.scored ? 'pensScored' : 'pensSaved', tally, '', 1200);
    } else if (type === 'fulltime') {
      say(['commentFull1', 'commentFull2']);
      if (FB.Audio) FB.Audio.whistle();
      finish(data);
      if (pendingComp) {
        var ck = pendingComp;
        pendingComp = null;
        var cc = ensureComps();
        var won = data.pens ? data.pens.won : (data.score[0] > data.score[1]);
        if (cc[ck].rounds) FB.playUserTie(cc[ck], won);
        else {
          // a one-match competition: the winner is whoever won it
          cc[ck].winner = won ? FB.TEAMS[S.team].id : cc[ck].userTie.opp;
          cc[ck].open = false;
        }
        saveComps();
        renderSeason();
        if (cc[ck].winner === FB.TEAMS[S.team].id) showTrophy(ck);
      }
    }
  }

  /* ---------------- quality governor ----------------
     three named levels the phone picks for itself, decided on the MEDIAN frame time of the
     last 120 frames so one bad frame (a garbage collection, a texture upload) cannot knock
     the game down a level. The level is remembered between sessions. */
  var Q_STEPS = { high: 0, med: 1, low: 2 };
  var Q_KEY = 'derby_q';
  var qNames = ['high', 'med', 'low'];
  /* absolute pixel ratios, not a fraction of the device ratio: the phone was already capped
     at 2 and still stuttered, so med has to mean 1.0 on a phone, not "2 x 0.75". */
  var qTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
  var qCapFor = qTouch ? [1.35, 1.0, 0.75] : [2, 1.5, 1];
  /* the stands are never cut: after the colour batching they cost ~89 of the ~1077 canvas
     ops a frame (~8%), and turning them off leaves the stadium visibly empty - the screenshot
     at ?q=low read as broken, not as "lower quality". The pixel ratio is the real lever. */
  var qCrowdFor = [true, true, true];
  var qLevel = 1, qMs = new Float32Array(120), qMsN = 0, qMsI = 0, qGoodSince = 0, qLastUp = 0;
  function qNameOf(n) { return qNames[n] || 'med'; }
  function qPush(ms) { qMs[qMsI] = ms; qMsI = (qMsI + 1) % qMs.length; if (qMsN < qMs.length) qMsN++; }
  function qMedian() {
    if (!qMsN) return 0;
    var a = Array.prototype.slice.call(qMs, 0, qMsN).sort(function (x, y) { return x - y; });
    return a[a.length >> 1];
  }
  function qApply() {
    try { FB.Renderer.setQuality(qCapFor[qLevel], qCrowdFor[qLevel]); } catch (e) {}
    try { localStorage.setItem(Q_KEY, String(qLevel)); } catch (e) {}
  }
  function qInitial() {
    var want = null;
    try { want = new URLSearchParams(location.search).get('q'); } catch (e) {}
    if (want && Q_STEPS[want] !== undefined) return Q_STEPS[want];
    try { var s = parseInt(localStorage.getItem(Q_KEY), 10); if (s >= 0 && s <= 2) return s; } catch (e) {}
    // a phone never starts on high
    return qTouch ? 1 : 0;
  }
  function governor() {
    if (!qMsN) return;
    var med = qMedian(), now = performance.now();
    if (med > 45) { if (qLevel < 2) { qLevel = 2; qGoodSince = 0; qApply(); } return; }
    if (med > 28) { if (qLevel < 2) { qLevel++; qGoodSince = 0; qApply(); } return; }
    if (med < 18) {
      if (!qGoodSince) qGoodSince = now;
      if (now - qGoodSince > 10000 && now - qLastUp > 15000 && qLevel > 0) {
        qLevel--; qLastUp = now; qGoodSince = 0; qApply();
      }
    } else qGoodSince = 0;
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    preReadTick();
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    qPush(dt * 1000);
    if (!qGovT || ts - qGovT > 1000) { qGovT = ts; if (match && !match.paused && !match.done) governor(); }
    if (match) {
      var tA = performance.now();
      if (!match.paused && !match.done) {
        acc += dt;
        var guard = 0;
        while (acc >= 1 / 60 && guard < 5) { FB.step(match, 1 / 60); acc -= 1 / 60; guard++; }
        if (guard >= 5) acc = 0;
      }
      var tB = performance.now();
      FB.Renderer.frame(match, dt);
      updateRail(match);
      var tC = performance.now();
      if (fpsBox) { fpsAcc += dt; fpsUpd += tB - tA; fpsRnd += tC - tB; fpsN++; fpsLast = dt; }
      if (FB.Coach && !match.paused) FB.Coach.update(match, dt);
      if (match.state === 'play' && !match.paused && !match.done) {
        // the running commentary: a line every few seconds while the ball is live
        match._beat = (match._beat || 0) + dt;
        if (match._beat > 6.5 && Date.now() - commLastAt > 6200) {
          match._beat = 0;
          say(ambientLine());
        }
        // closing minutes, once per match
        if (!match._lateSaid && match.half === 2 && match.clock > match.halfLen - 5) {
          match._lateSaid = true;
          say(['commentLate1', 'commentLate2']);
        }
        // sustained possession: one side keeps the ball for nine seconds
        var own = match.ball.owner;
        if (own) {
          if (match._possTeam !== own.team) { match._possTeam = own.team; match._possT = 0; match._possSaid = false; }
          match._possT = (match._possT || 0) + dt;
          if (!match._possSaid && match._possT > 9) {
            match._possSaid = true;
            say(['commentPoss1', 'commentPoss2', 'commentPoss3']);
          }
        } else {
          match._possT = 0;
        }
      }
      if (FB.Audio && FB.Audio.tick && match.state === 'play') {
        var gy = match.pitch.l / 2, bb = match.ball;
        var near = Math.min(Math.abs(bb.y - gy), Math.abs(bb.y + gy));
        FB.Audio.tick(Math.max(0, Math.min(1, 1 - near / 30)), dt);
      }
      var sph = $('setPieceHint');
      if (sph) {
        var isPen = match.state === 'penalty';
        var mine = isPen || (match.setPiece && match.setPiece.team === match.userTeam);
        var want = (match.state === 'setpiece' || isPen) && mine;
        // item 18: a coaching line is shown once, for a few seconds, and it goes the moment he
        // takes the kick. A permanent bar across the pitch hid a player in every set piece.
        if (want) {
          if (!hintAt) { hintAt = Date.now(); hintSeen++; }
          var charging = (match.charge || 0) > 0.04 || (match.setPiece && (match.setPiece.charge || 0) > 0.04);
          if (hintSeen > 1 || charging || Date.now() - hintAt > 4500) want = false;
        } else { hintAt = 0; }
        sph.hidden = !want;
        if (!sph.hidden) {
          var hk = isPen ? 'penHint' : 'setPieceHint';
          if (sph._hk !== hk) {
            sph._hk = hk;
            var spSpan = sph.querySelector('span');
            if (spSpan) spSpan.textContent = FB.t(hk);
          }
        }
      }
      var pct = Math.round((match.charge || 0) * 100);
      if (pct !== chargePct) {
        chargePct = pct;
        var ch = $('charge');
        if (ch) ch.style.height = pct + '%';
      }
    }
  }

  /* the wide layout puts live numbers beside the pitch */
  /* the rail is updated from the frame loop, but its numbers only change every few seconds:
     writing the same string back to the DOM every frame forces a style recalculation each time
     for nothing. Keep the last value and only touch the node when it actually differs. */
  var railLast = {};
  function railSet(id, val) {
    if (railLast[id] === val) return;
    var el = $(id); if (!el) return;
    railLast[id] = val; el.textContent = val;
  }
  function updateRail(m) {
    var r = $('matchRail');
    if (!r || !m || !m.stats) return;
    var st = m.stats, pf = st.possFrames[0] + st.possFrames[1];
    var poss = pf > 0 ? Math.round(st.possFrames[0] / pf * 100) : 50;
    railSet('railShots', st.shots[0] + ' - ' + st.shots[1]);
    railSet('railOn', st.onTarget[0] + ' - ' + st.onTarget[1]);
    railSet('railSaves', st.saves[0] + ' - ' + st.saves[1]);
    railSet('railPoss', poss + '%');
  }

  function finish(res) {
    var mine = 0, theirs = 1;
    var gh = res.score[0], ga = res.score[1];
    /* the Arabic-Indic zero is a dot glyph, so on its own it reads as a speck next
       to a full-size digit; the zero gets its own span and a size nudge */
    function scoreDigits(n) {
      return ld(n).replace(/٠/g, '<span class="z0">٠</span>');
    }
    /* western numerals on the board: an Arabic-Indic zero is a dot, so 0-0 read as empty */
    $('resHomeGoals').textContent = String(gh);
    $('resAwayGoals').textContent = String(ga);
    $('resHomeName').textContent = teamName(0);
    $('resAwayName').textContent = teamName(1);
    var k0 = kitOf(0), k1 = kitOf(1);
    $('resHomeKit').style.setProperty('--k1', k0.c1);
    $('resHomeKit').style.setProperty('--k2', k0.c2);
    $('resAwayKit').style.setProperty('--k1', k1.c1);
    $('resAwayKit').style.setProperty('--k2', k1.c2);
    setBadge($('resHomeKit'), match ? match.teams[0].club : k0, 34);
    setBadge($('resAwayKit'), match ? match.teams[1].club : k1, 34);
    /* his side of the score, not the home side's: a 2-3 away win used to read as a loss */
    var hisHome = !match || match.userHome !== false;
    var mine = hisHome ? gh : ga, theirs = hisHome ? ga : gh;
    var line = mine > theirs ? FB.t('win') : (mine === theirs ? FB.t('draw') : FB.t('loss'));
    var status = FB.t('fullTime');
    if (res.pens) status = FB.t('pensTally') + ' ' + ld(res.pens.me) + '-' + ld(res.pens.opp);
    else if (res.et) status = FB.t('afterEt');
    /* the eyebrow over the card already reads "full time", so the line under the score
       only speaks when it has something the eyebrow does not: penalties or extra time */
    if ($('resStatus')) $('resStatus').textContent = (res.pens || res.et) ? status : '';
    if ($('resComp')) $('resComp').textContent = (match && match.compLabel) || '';
    /* item 15: a knockout tie decided on penalties says so, and says by how much */
    if (res.pens) {
      line = (res.pens.won ? FB.t('pensWin') : FB.t('pensLoss')) + ' ' +
        ld(res.pens.me) + '-' + ld(res.pens.opp);
      if (res.et) line += ' · ' + FB.t('afterEt');
    }
    $('resLine').textContent = line;
    var st = res.stats;
    // scorers split by team, so the list says who scored for whom
    var allSc = (res.scorers || []).slice().sort(function (a, b) { return a.minute - b.minute; });
    var sc = [0, 1].map(function (t) {
      var list = allSc.filter(function (g) { return g.team === t; });
      if (!list.length) return '';
      return '<div class="scorer-group t' + t + '"><h5>' + teamName(t) + '</h5>' +
        list.map(function (g) {
          return '<div class="scorer"><b dir="ltr">' + ld(g.minute) + "'</b><span>" +
            (g.name || (FB.t('playerFallback') + ' ' + ld(g.num || 0))) + (g.og ? ' (' + FB.t('ownGoal') + ')' : '') + '</span></div>';
        }).join('') + '</div>';
    }).join('');
    /* a card that shows 2-0 must never say there were no goals, whatever the log holds */
    $('resScorers').innerHTML = sc
      ? '<p class="mini-title">' + FB.t('scorers') + '</p>' + sc
      : (gh + ga === 0 ? '<p class="mini-title">' + FB.t('noGoals') + '</p>' : '');

    /* item 7: at full time a sent-off man is listed with the card that took him off, not
       as one of the eleven, and the header says how many men finished the match */
    function lineupHTML(team) {
      var list = (res.lineups && res.lineups[team] || []);
      function nm(pl) { return plLabel(pl); }
      var on = list.filter(function (pl) { return !pl.off; }).map(function (pl) {
        return '<li><b dir="ltr">' + ld(pl.num) + '</b><span>' + nm(pl) + '</span>' +
          '<i class="rate" dir="ltr">' + ld(ratingOf(pl).toFixed(1)) + '</i></li>';
      }).join('');
      var gone = list.filter(function (pl) { return pl.off; }).map(function (pl) {
        return '<li class="sent-off"><i class="card-red" aria-hidden="true"></i><b dir="ltr">' + ld(pl.num) + '</b><span>' + nm(pl) + '</span></li>';
      }).join('');
      return on + gone;
    }
    function menTag(team) {
      var list = (res.lineups && res.lineups[team] || []);
      var on = list.filter(function (pl) { return !pl.off; }).length;
      return on < 11 ? ' <small class="men-down">' + ld(on) + ' ' + (FB.lang === 'ar' ? 'لاعبين' : 'men') + '</small>' : '';
    }
    $('resLineups').innerHTML =
      '<div><h4>' + teamName(0) + menTag(0) + '</h4><ul>' + lineupHTML(0) + '</ul></div>' +
      '<div><h4>' + teamName(1) + menTag(1) + '</h4><ul>' + lineupHTML(1) + '</ul></div>';

    $('resStats').innerHTML = statsHTML(st);

    /* item 11: the man of the match and a rating for every player, from what he actually did */
    function ratingOf(pl) {
      var r = 6.0 + (pl.g || 0) * 1.1 + (pl.sh || 0) * 0.12 + (pl.sv || 0) * 0.22 +
              (pl.tk || 0) * 0.16 + (pl.pa || 0) * 0.02 - (pl.off ? 0.8 : 0);
      return Math.max(4, Math.min(10, r));
    }
    var rated = [];
    [0, 1].forEach(function (t) {
      (res.lineups && res.lineups[t] || []).forEach(function (pl) { pl._t = t; pl._r = ratingOf(pl); rated.push(pl); });
    });
    rated.sort(function (a, b) {
      if (Math.abs(b._r - a._r) > 0.001) return b._r - a._r;
      return a._t - b._t;   // a tie goes to the home side
    });
    var motm = rated[0];
    /* the squad source names eleven men; the rest are real shirts with no name we can
       stand behind, and a nameless shirt can still be man of the match - so he is called
       what he is, a player, with his number, never an invented name */
    function plLabel(pl, num) {
      var n = pl && pl.name && pl.name[FB.lang] ? pl.name[FB.lang] : (pl && pl.name && pl.name.ar) || '';
      return n || (FB.t('playerFallback') + ' ' + ld(num === undefined ? pl.num : num));
    }
    function nm2(pl) { return plLabel(pl); }
    if (motm && $('resMotm')) {
      /* only counters the match actually records go on this row: shots, passes and
         tackles are not tracked per player yet, so showing them as zero told the
         reader the man of the match had no shots in a match he scored in */
      var cells = [[FB.t('goals'), motm.g || 0]];
      if (motm.sv) cells.push([FB.t('statSaves'), motm.sv]);
      $('resMotm').innerHTML = '<p class="mini-title">' + FB.t('motm') + '</p>' +
        '<div class="motm"><div class="motm-who"><b dir="ltr">' + ld(motm.num) + '</b><span>' + nm2(motm) + '</span>' +
        '<small>' + teamName(motm._t) + '</small></div>' +
        '<div class="motm-nums">' + cells.map(function (c) {
          return '<i><b dir="ltr">' + ld(c[1]) + '</b>' + c[0] + '</i>';
        }).join('') + '<i class="motm-rating"><b dir="ltr">' + ld(motm._r.toFixed(1)) + '</b>' + FB.t('rating') + '</i></div></div>';
    }

    // the three match objectives pay coins, once per match
    /* once per match: replaying a match used to pay the objectives again */
    if (!match || !match.paidOut) {
      if (match) match.paidOut = true;
      var goals = FB.GOALS.evaluate(res.score, !match || match.userHome !== false);
      S.coins = (S.coins || 0) + goals.coins;
      save();
    }
    var gBox = $('resGoals');
    if (gBox) {
      gBox.innerHTML = '<p class="mini-title">' + FB.t('goalsTitle') + '</p>' +
        goals.goals.map(function (g) {
          return '<div class="goal-row' + (g.done ? ' is-done' : '') + '"><i>' + (g.done ? '✓' : '·') + '</i>' +
            '<span>' + FB.t(g.key) + '</span><b>' + (g.done ? '+' + ld(g.coins) : ld(0)) + '</b></div>';
        }).join('') +
        '<div class="goal-total"><span>' + FB.t('coinsEarned') + '</span><b dir="ltr">+' + goals.coins + ' ' +
        FB.t('coinsShort') + '</b><span class="goal-wallet">' + FB.t('coinsTotal') + ' ' +
        ld(S.coins) + '</span></div>';
    }

    var leagueMode = S.mode === 'league' && league;
    $('btnToTable').hidden = !leagueMode;
    if (leagueMode) {
      var uh = !match || match.userHome !== false;
      var playedRound = league.round;
      playLeagueRound(uh ? gh : ga, uh ? ga : gh);
      renderLeagueMini();
      renderHub(playedRound);
      // the window opens between rounds, and the AI clubs come for your players
      if (FB.Market) FB.Market.afterRound(league.round);
      if (league.round >= league.fixtures.length) {
        var rows = tableRows();
        var myId = FB.TEAMS[league.team].id;
        var myPos = 0;
        rows.forEach(function (r, i) { if (r.t.id === myId) myPos = i + 1; });
        var moved = '';
        if (!league.promoted) {
          var wasDiv = league.div;
          applyPromotion();
          league.promoted = true;
          if (league.div !== wasDiv || (FB.TEAMS[league.team].div || 0) !== wasDiv) {
            moved = (FB.TEAMS[league.team].div || 0) === 0 ? FB.t('promoted') : FB.t('relegated');
          }
          saveLeague();
        }
        $('resLine').textContent = FB.t('seasonOver') + ' — ' + FB.t('champion') + ': ' +
          (S.lang === 'en' ? rows[0].t.en : rows[0].t.ar) + (moved ? ' · ' + moved : '');
      }
    }
    if (FB.Audio) FB.Audio.whistle();
    show('s-result');
  }

  /* ---------------- input ---------------- */
  function resetInput() {
    FB.input.x = 0; FB.input.y = 0; FB.input.sprint = false;
    FB.input.pass = false; FB.input.tackle = false; FB.input.cross = false;
    FB.input.shootHeld = false; FB.input.shootPress = false;
    FB.input.crossHeld = false; FB.input.crossFire = false; FB.input.crossLow = false;
  }

  function bindStick() {
    var stick = $('stick'), knob = $('knob');
    var id = null, cx = 0, cy = 0, R = 46;
    function setKnob(dx, dy) {
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    stick.addEventListener('pointerdown', function (e) {
      id = e.pointerId;
      stick.setPointerCapture(id);
      var r = stick.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      R = r.width * 0.36;
      move(e);
    });
    function move(e) {
      if (id === null || e.pointerId !== id) return;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var d = Math.hypot(dx, dy) || 1;
      var lim = Math.min(d, R);
      var nx = dx / d * lim, ny = dy / d * lim;
      setKnob(nx, ny);
      FB.input.x = nx / R;
      FB.input.y = ny / R;
      var m = Math.hypot(FB.input.x, FB.input.y);
      if (m > 1) { FB.input.x /= m; FB.input.y /= m; }
    }
    stick.addEventListener('pointermove', move);
    function end(e) {
      if (e.pointerId !== id) return;
      id = null; setKnob(0, 0);
      FB.input.x = 0; FB.input.y = 0;
    }
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    stick.addEventListener('pointerleave', function (e) { if (id !== null && e.buttons === 0) end(e); });
  }

  function bindButtons() {
    var btns = document.querySelectorAll('.abtn');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        var downAt = 0;
        btn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          FB.inputType = 'touch';
          btn.classList.add('is-down');
          var act = btn.getAttribute('data-act');
          downAt = Date.now();
          if (act === 'press') FB.input.tackle = true;
          if (act === 'trick') FB.input.trick = true;
          if (act === 'cross') FB.input.crossHeld = true;
          if (act === 'sprint') FB.input.sprint = true;
          if (act === 'lift') FB.input.liftPass = true;
          if (act === 'shoot') { FB.input.shootHeld = true; FB.input.shootPress = true; }
          if (act === 'switch' && match && FB.switchPlayer) FB.switchPlayer(match, match.ctrl);
        });
        function up(e) {
          var act = btn.getAttribute('data-act');
          btn.classList.remove('is-down');
          /* a tap passes along the deck, holding the same button lifts it */
          if (act === 'pass') {
            if (Date.now() - downAt > 150) FB.input.liftPass = true;
            else FB.input.pass = true;
          }
          if (act === 'sprint') FB.input.sprint = false;
          if (act === 'shoot') FB.input.shootHeld = false;
          if (act === 'cross') {
            /* item 14: a tap is the low driven cross, a hold is the floated one */
            FB.input.crossHeld = false;
            FB.input.crossLow = Date.now() - downAt < 160;
            FB.input.crossFire = true;
          }
        }
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      })(btns[i]);
    }
  }

  function bindKeys() {
    var map = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      ShiftLeft: 'sprint', ShiftRight: 'sprint'
    };
    /* one key per action, so a remapped action keeps its own key */
    ACTS.forEach(function (a) { map['Key' + a.key] = a.id; });
    map.Space = 'pass';
    var held = {};
    function sync() {
      FB.input.x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      FB.input.y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      var m = Math.hypot(FB.input.x, FB.input.y);
      if (m > 1) { FB.input.x /= m; FB.input.y /= m; }
      FB.input.sprint = !!held.sprint;
    }
    var passAt = 0, crossAt = 0;
    window.addEventListener('keydown', function (e) {
      var k = map[e.code];
      if (!k) return;
      FB.inputType = 'keys';
      if (match && !match.done) e.preventDefault();
      if (k === 'pass' && !held.pass) passAt = Date.now();
      if (k === 'press' && !held.press) FB.input.tackle = true;
      if (k === 'trick' && !held.trick) FB.input.trick = true;
      if (k === 'cross' && !held.cross) { crossAt = Date.now(); FB.input.crossHeld = true; }
      if (k === 'lift' && !held.lift) FB.input.liftPass = true;
      if (k === 'shoot' && !held.shoot) { FB.input.shootHeld = true; FB.input.shootPress = true; }
      if (k === 'switch' && !held.switch && match && FB.switchPlayer) FB.switchPlayer(match, match.ctrl);
      held[k] = true;
      sync();
    });
    window.addEventListener('keyup', function (e) {
      var k = map[e.code];
      if (!k) return;
      held[k] = false;
      if (k === 'shoot') FB.input.shootHeld = false;
      if (k === 'cross') {
        FB.input.crossHeld = false;
        FB.input.crossLow = Date.now() - crossAt < 160;
        FB.input.crossFire = true;
      }
      /* same rule as the touch button: a tap is along the deck, a hold lifts it */
      if (k === 'pass') { if (Date.now() - passAt > 150) FB.input.liftPass = true; else FB.input.pass = true; }
      sync();
    });
    window.addEventListener('blur', function () { held = {}; sync(); FB.input.shootHeld = false; });
  }

  /* ---------------- boot ---------------- */
  function bindUI() {
    document.querySelectorAll('.lang-btn[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.lang = b.getAttribute('data-lang');
        save(); applyLang(); applyBinds(); buildTeams(); buildOpps(); renderLeagueMini();
        if (league) renderTable();
      });
    });
    document.querySelectorAll('.mode').forEach(function (b) {
      b.addEventListener('click', function () {
        S.mode = b.getAttribute('data-mode');
        document.querySelectorAll('.mode').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        $('oppBlock').hidden = S.mode === 'league';
        $('leagueBlock').hidden = S.mode !== 'league';
        $('btnPlayTxt').textContent = S.mode === 'league' ? FB.t('continueLeague') : FB.t('kickOff');
        save();
        if (S.mode === 'league') {
          if (!league || league.team !== S.team) newLeague(S.team);
          renderLeagueMini();
        }
      });
    });
    $('optOpp').addEventListener('change', function () { S.opp = +this.value; save(); });
    $('optFormat').addEventListener('change', function () { S.format = +this.value; save(); });
    $('optDiff').addEventListener('change', function () { S.diff = this.value; save(); });
    /* item 10: auto-switch and its sensitivity are settings, not fixed behaviour */
    if ($('optSwitch')) $('optSwitch').addEventListener('change', function () { S.autoSwitch = this.value; save(); });
    if ($('optSens')) $('optSens').addEventListener('change', function () { S.switchSens = +this.value; save(); });
    $('optHalf').addEventListener('change', function () { S.half = +this.value; save(); });
    $('optSound').addEventListener('click', function () {
      S.sound = !S.sound;
      this.classList.toggle('is-on', S.sound);
      this.setAttribute('aria-pressed', S.sound ? 'true' : 'false');
      if (FB.Audio) FB.Audio.setMuted(!S.sound);
      save();
    });
    $('btnPlay').addEventListener('click', function () {
      loadCommAudio();   // the clip list is ready before the first line, not after it
      if (S.mode === 'league') {
        if (!league || league.team !== S.team) newLeague(S.team);
        if (league.round >= league.fixtures.length) newLeague(S.team);
      }
      startMatch();
    });
    $('btnTable').addEventListener('click', function () { renderTable(); renderSeason(); show('s-league'); });
    var bm = $('btnMarket'); if (bm) bm.addEventListener('click', function () { if (FB.Market) FB.Market.open(); });
    var bm2 = $('btnMarket2'); if (bm2) bm2.addEventListener('click', function () { if (FB.Market) FB.Market.open(); });
    $('btnCloseTable').addEventListener('click', function () {
      show(S.mode === 'league' && !match ? 's-menu' : 's-menu');
    });
    /* the gate asks for the turn and offers the turn: leaving the match is a small
       second choice, not the only button on the screen */
    var rg = $('rotateGo');
    if (rg) rg.addEventListener('click', function () {
      try { if (screen.orientation && screen.orientation.lock) { var lp = screen.orientation.lock('landscape'); if (lp && lp.catch) lp.catch(function () {}); } } catch (e) {}
      try { if (document.documentElement.requestFullscreen) { var fp = document.documentElement.requestFullscreen(); if (fp && fp.catch) fp.catch(function () {}); } } catch (e) {}
      setTimeout(updateGate, 400);
    });
    var rq = $('rotateQuit');
    if (rq) rq.addEventListener('click', function () { $('btnQuit').click(); });
    var fsb = $('btnFs');
    if (fsb) fsb.addEventListener('click', function () { exitImmersive(); });
    window.addEventListener('resize', function () { updateGate(); });
    window.addEventListener('orientationchange', function () { setTimeout(updateGate, 140); });
    document.addEventListener('fullscreenchange', function () { updateGate(); });

    paintComm();
    function pname(p) {
      // a squad record can carry only one language, so fall back to the other before a dash
      var n = p && p.name ? (p.name[FB.lang] || p.name.ar || p.name.en) : '';
      return n || '\u2014';
    }
    /* most squads name only the eleven, so a man on the bench is known by his shirt:
       we say "number 16" rather than invent a name for a real club's player */
    function hasName(p) { return !!(p && p.name && (p.name.ar || p.name.en)); }
    function plabel(p) {
      if (hasName(p)) return pname(p);
      return p && p.num ? FB.t('subNoNum') + ' ' + ld(p.num) : '\u2014';
    }
    function roleWord(r) {
      if (!r) return '';
      if (r === 'GK') return FB.t('posGK');
      if (/^(CB|RB|LB|DF|SW)$/.test(r)) return FB.t('posDF');
      if (/^(CM|DM|AM|RM|LM|MF)$/.test(r)) return FB.t('posMF');
      return FB.t('posFW');
    }
    function ptitle(p) {
      if (!p) return '\u2014';
      if (hasName(p)) return (p.num ? ld(p.num) + ' \u00b7 ' : '') + pname(p);
      return plabel(p) + (p.role ? ' \u00b7 ' + roleWord(p.role) : '');
    }
    /* the man who comes off for him: same role if there is one, else the tiredest */
    function tiredFor(b) {
      var mine = match.players.filter(function (p) { return p.team === match.userTeam && !p.isGK && !p.off; });
      var same = mine.filter(function (p) { return p.role === b.role; });
      var pool = same.length ? same : mine;
      pool.sort(function (a, c) { return a.stamina - c.stamina; });
      return pool[0] || null;
    }
    /* item 19: every change is named - in the commentary, on the ticker and in the panel -
       so nobody has to remember who came off for whom */
    var subsLog = [], subPick = null;
    function subLine(inP, outP) {
      return FB.t('subSay').replace('{in}', plabel(inP)).replace('{out}', plabel(outP));
    }
    function doSub(outP, inP) {
      if (!FB.makeSub(match, outP, inP)) return;
      if (FB.Audio && FB.Audio.subOn) FB.Audio.subOn();
      if (FB.Audio && FB.Audio.pa) setTimeout(function () { FB.Audio.pa(); }, 900);
      subsLog.push({ into: inP, out: outP });
      subPick = null;
      // the caption is the line; the ticker said the same thing right under it, so it goes
      say(null, { text: subLine(inP, outP) });
      openSubs();
    }
    function openSubs() {
      if (!match) return;
      var box = $('subsBody');
      var left = (match.subsLeft && match.subsLeft[match.userTeam]) || 0;
      // the bench is who is available: a man who has already come off is not on it
      var bench = ((match.bench && match.bench[match.userTeam]) || []).filter(function (b) { return !b.subbedOff; });
      var list = FB.suggestSub ? FB.suggestSub(match) : [];
      var i, k;
      box.innerHTML = '';
      // the card already carries the title: this row is the count of changes left, and
      // at zero it says nothing - an Arabic-Indic zero is a single dot and reads as a
      // bullet, so the "all three used" row below carries that news instead
      if (left > 0) {
        var head = document.createElement('div');
        head.className = 'subs-row subs-head';
        head.innerHTML = '<span>' + FB.t('subsLeftLbl') + ' <b>' + ld(left) + '</b></span>';
        box.appendChild(head);
      }
      /* the confirmation stays in the panel: this is who came off for whom */
      for (i = 0; i < subsLog.length; i++) {
        (function (s) {
          var dn = document.createElement('div');
          // the log is a sequence: one change per line, full width, in the order they
          // happened, and it always reads the same way - who came off, then who came on
          dn.className = 'subs-row subs-done subs-wide';
          dn.innerHTML = '<span>' + FB.t('subOut') + ' <b>' + plabel(s.out) + '</b> \u00b7 ' +
            FB.t('subIn') + ' <b>' + plabel(s.into) + '</b></span>';
          box.appendChild(dn);
        })(subsLog[i]);
      }
      if (left && subPick) {
        /* step two of the bench flow: who makes way for the man he picked */
        var ph = document.createElement('div');
        ph.className = 'subs-row subs-head';
        ph.innerHTML = '<span><b>' + FB.t('subsPick') + '</b> ' + ptitle(subPick) + '</span>';
        box.appendChild(ph);
        var mine = match.players.filter(function (p) {
          return p.team === match.userTeam && !p.off && !p.isGK;
        });
        mine.sort(function (a, c) { return a.stamina - c.stamina; });
        for (i = 0; i < mine.length; i++) {
          (function (out) {
            var r2 = document.createElement('div');
            r2.className = 'subs-row';
            var pc2 = Math.round((out.stamina || 1) * 100);
            r2.innerHTML = '<span><b>' + ptitle(out) + '</b>' +
              '<small>' + roleWord(out.role) + ' \u00b7 ' + ld(pc2) + '%</small></span>';
            var g3 = document.createElement('i');
            g3.className = 'subs-go'; g3.setAttribute('aria-hidden', 'true'); g3.textContent = '\u2039';
            r2.appendChild(g3);
            // the whole row is the target: a chip this small had no room for the word
            r2.className += ' subs-tap';
            r2.setAttribute('role', 'button');
            r2.setAttribute('aria-label', FB.t('subsDo') + ' ' + ptitle(out));
            r2.addEventListener('click', function () { doSub(out, subPick); });
            box.appendChild(r2);
          })(mine[i]);
        }
        var backRow = document.createElement('div');
        backRow.className = 'subs-row';
        backRow.innerHTML = '<span></span>';
        var bb = document.createElement('button');
        bb.type = 'button'; bb.className = 'btn-ghost'; bb.textContent = FB.t('subsBack');
        bb.addEventListener('click', function () { subPick = null; openSubs(); });
        backRow.appendChild(bb);
        box.appendChild(backRow);
      } else if (!left) {
        var d0 = document.createElement('div');
        d0.className = 'subs-row subs-wide';
        d0.innerHTML = '<span>' + FB.t('subsUsed') + '</span>';
        box.appendChild(d0);
      } else if (!list.length) {
        var d1 = document.createElement('div');
        d1.className = 'subs-row subs-wide';
        d1.innerHTML = '<span>' + FB.t('subsNone') + '</span>';
        box.appendChild(d1);
      } else {
        for (i = 0; i < list.length; i++) {
          (function (row) {
            var el = document.createElement('div');
            el.className = 'subs-row';
            el.innerHTML = '<span><b>' + plabel(row.into) + '</b> \u2190 ' + plabel(row.out) +
              '<small>' + FB.t(row.reason) + '</small></span>';
            var g2 = document.createElement('i');
            g2.className = 'subs-go'; g2.setAttribute('aria-hidden', 'true'); g2.textContent = '\u2039';
            el.appendChild(g2);
            el.className += ' subs-tap';
            el.setAttribute('role', 'button');
            el.setAttribute('aria-label', FB.t('subsDo') + ' ' + ptitle(row.into));
            el.addEventListener('click', function () { doSub(row.out, row.into); });
            box.appendChild(el);
          })(list[i]);
        }
      }
      /* item 14: the whole bench, so the manager can bring on anyone he likes */
      if (left) {
        var bh = document.createElement('div');
        bh.className = 'subs-row subs-head';
        bh.innerHTML = '<span>' + FB.t('subsBench') + '</span>';
        box.appendChild(bh);
        for (k = 0; k < bench.length; k++) {
          (function (b) {
            var row = document.createElement('div');
            row.className = 'subs-row';
            var pc = Math.round((b.stamina || 1) * 100);
            row.innerHTML = '<span><b>' + ptitle(b) + '</b>' +
              '<small>' + (hasName(b) ? roleWord(b.role) + ' \u00b7 ' : '') + FB.t('subsFresh') + ' ' + ld(pc) + '%</small></span>';
            var gt = document.createElement('i');
            gt.className = 'subs-go'; gt.setAttribute('aria-hidden', 'true'); gt.textContent = '\u2039';
            row.appendChild(gt);
            row.className += ' subs-tap';
            row.setAttribute('role', 'button');
            row.setAttribute('aria-label', FB.t('subsDo') + ' ' + ptitle(b));
            row.addEventListener('click', function () {
              subPick = b;
              openSubs();
            });
            box.appendChild(row);
          })(bench[k]);
        }
      }
      match.paused = true;
      $('subs').hidden = false;
    }
    /* item 12: the squad screen - every number and name the club actually fields,
       with the source named when the names are real ones.
       item 15: the captain is picked here, and he wears the band. */
    var CAP_KEY = 'fbd-cap-v1';
    var caps = {};
    try { caps = JSON.parse(localStorage.getItem(CAP_KEY) || '{}') || {}; } catch (e) { caps = {}; }
    function saveCaps() { try { localStorage.setItem(CAP_KEY, JSON.stringify(caps)); } catch (e) {} }
    function openSquad() {
      var ti = S.team, club = FB.TEAMS[ti], list = FB.squad(ti, 16);
      var src = (FB.SQUAD_SRC || {})[club.id];
      var host = src ? String(typeof src === 'string' ? src : (src.host || src.url || '')).replace(/^https?:\/\//, '').split('/')[0] : '';
      var body = $('squadBody'), real = 0, k;
      for (k = 0; k < list.length; k++) if (list[k].real) real++;
      body.innerHTML = '';
      var head = document.createElement('div');
      head.className = 'subs-row';
      head.innerHTML = '<span>' + (src
        ? FB.t('squadSource') + ': ' + host
        : FB.t('squadOwn')) + '</span>';
      body.appendChild(head);
      for (k = 0; k < list.length; k++) {
        (function (pl) {
          var el = document.createElement('div');
          el.className = 'subs-row';
          var nm = FB.lang === 'en' ? (pl.en || pl.ar) : (pl.ar || pl.en);
          var pos = pl.pos ? FB.t('mktPos' + pl.pos) : '';
          if (!nm) nm = '\u2014';
          var isCap = caps[club.id] && caps[club.id] === pl.no;
          if (isCap) el.className += ' is-cap';
          el.innerHTML = '<span><b>' + (pl.no ? ld(pl.no) + ' \u00b7 ' : '') + nm +
            (isCap ? ' <i class="cap-band" title="' + FB.t('capMark') + '">C</i>' : '') + '</b>' +
            (pos ? ' <small>' + pos + '</small>' : '') + '</span>';
          /* a man with no sourced name cannot be captain, and once picked the row
             stops offering the same button as everyone else */
          if (nm !== '\u2014') {
            var bt = document.createElement('button');
            bt.type = 'button';
            bt.className = 'btn-solid' + (isCap ? ' is-cap-btn' : '');
            bt.textContent = isCap ? FB.t('capMark') : FB.t('capPick');
            if (isCap) bt.disabled = true;
            bt.addEventListener('click', function () {
              if (pl.no) { caps[club.id] = pl.no; saveCaps(); }
              openSquad();
            });
            el.appendChild(bt);
          }
          body.appendChild(el);
        })(list[k]);
      }
      $('squadNote').textContent = src ? (real + ' ' + FB.t('squadReal')) : FB.t('squadMade');
      $('squadSheet').hidden = false;
    }
    $('btnSquad').addEventListener('click', openSquad);
    $('btnSquadClose').addEventListener('click', function () { $('squadSheet').hidden = true; });
    $('btnSubs').addEventListener('click', openSubs);
    $('btnSubsClose').addEventListener('click', function () {
      $('subs').hidden = true;
      if (match) match.paused = false;
      lastTs = 0;
    });
    $('btnComm').addEventListener('click', function () {
      commOn = !commOn;
      try { localStorage.setItem('fb.comm', commOn ? '1' : '0'); } catch (e) {}
      paintComm();
      if (!commOn) {
        if (commPlaying) { try { commPlaying.pause(); } catch (e) {} commPlaying = null; }
        var c = $('comm');
        if (c) { c.hidden = true; c.classList.remove('is-in'); }
      }
    });
    /* camera settings: type, height and zoom, the three controls DLS exposes */
    function loadCam() {
      var c = { type: 'tv', height: 75, zoom: 35 };
      try {
        var s = JSON.parse(localStorage.getItem('fb.cam') || 'null');
        if (s && s.type) c = { type: s.type === 'tele' ? 'tele' : 'tv',
          height: Math.max(70, Math.min(80, +s.height || 75)),
          zoom: Math.max(30, Math.min(40, +s.zoom || 35)) };
      } catch (e) {}
      try { FB.autoReplay = localStorage.getItem('fb.autoreplay') !== '0'; } catch (e2) { FB.autoReplay = true; }
      FB.cam = c;
      return c;
    }
    function paintCam() {
      var c = FB.cam || loadCam();
      if ($('camType')) $('camType').value = c.type;
      if ($('camHeight')) { $('camHeight').value = c.height; $('camHeightV').textContent = c.height; }
      if ($('camZoom')) { $('camZoom').value = c.zoom; $('camZoomV').textContent = c.zoom; }
      if ($('autoReplay')) $('autoReplay').checked = FB.autoReplay !== false;
    }
    function saveCam() { try { localStorage.setItem('fb.cam', JSON.stringify(FB.cam)); } catch (e) {} }
    loadCam();
    /* item 9: one slider per audible layer, saved with the rest of the settings */
    function paintVol() {
      var v = FB.Audio && FB.Audio.volumes ? FB.Audio.volumes() : { crowd: 1, sfx: 1, music: 1 };
      [['volCrowd', 'crowd'], ['volSfx', 'sfx']].forEach(function (pair) {
        var el = $(pair[0]), lab = $(pair[0] + 'V');
        if (!el) return;
        el.value = Math.round(v[pair[1]] * 100);
        if (lab) lab.textContent = el.value;
      });
      var ce = $('volComm'), cl = $('volCommV');
      if (ce) { ce.value = Math.round(commVol * 100); if (cl) cl.textContent = ce.value; }
    }
    paintVol();
    FB.paintVol = paintVol;
    [['volCrowd', 'crowd'], ['volSfx', 'sfx']].forEach(function (pair) {
      var el = $(pair[0]);
      if (!el) return;
      el.addEventListener('input', function () {
        if (FB.Audio && FB.Audio.setVolume) FB.Audio.setVolume(pair[1], this.value / 100);
        var lab = $(pair[0] + 'V'); if (lab) lab.textContent = this.value;
      });
    });
    if ($('volComm')) $('volComm').addEventListener('input', function () {
      FB.setCommVol(this.value / 100);
      var lab = $('volCommV'); if (lab) lab.textContent = this.value;
    });
    if ($('camType')) {
      $('camType').addEventListener('change', function () { FB.cam.type = this.value === 'tele' ? 'tele' : 'tv'; saveCam(); paintCam(); });
      $('camHeight').addEventListener('input', function () { FB.cam.height = +this.value; saveCam(); paintCam(); });
      $('camZoom').addEventListener('input', function () { FB.cam.zoom = +this.value; saveCam(); paintCam(); });
      if ($('autoReplay')) $('autoReplay').addEventListener('change', function () {
        FB.autoReplay = !!this.checked;
        try { localStorage.setItem('fb.autoreplay', FB.autoReplay ? '1' : '0'); } catch (e) {}
      });
      paintCam();
    }
    $('btnPause').addEventListener('click', function () {
      if (!match) return;
      match.paused = true;
      $('pause').hidden = false;
    });
    $('btnResume').addEventListener('click', function () { match.paused = false; $('pause').hidden = true; lastTs = 0; });
    $('btnHtGo').addEventListener('click', function () {
      clearTimeout(halfTimer);
      closeHalfCard();
    });
    $('btnRestart').addEventListener('click', function () { $('pause').hidden = true; startMatch(); });
    $('btnQuit').addEventListener('click', function () {
      if (match) match.paused = true;
      $('pause').hidden = true;
      match = null;
      exitImmersive();
      show('s-menu');
      renderLeagueMini();
    });
    $('btnAgain').addEventListener('click', function () { startMatch(); });
    $('btnToTable').addEventListener('click', function () { renderTable(); renderSeason(); show('s-league'); });
    $('btnToMenu').addEventListener('click', function () { match = null; show('s-menu'); renderLeagueMini(); });
    window.addEventListener('resize', function () { FB.Renderer.resize(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && match && !match.done) { match.paused = true; $('pause').hidden = false; }
    });
  }

  function boot() {
    load();
    qLevel = qInitial(); qApply();   // start on the level this phone settled on last time
    try {
      /* debug-only: lets a test drive the governor without waiting for real slow frames */
      if (location.search.indexOf('debug') >= 0) {
        window.__qTest = {
          fill: function (ms) { qMsN = 0; qMsI = 0; for (var i = 0; i < qMs.length; i++) qPush(ms); },
          gov: function () { governor(); return qLevel; },
          reset: function () { qMsN = 0; qMsI = 0; qGoodSince = 0; qLastUp = 0; },
          get lvl() { return qLevel; }, set lvl(v) { qLevel = v; },
          get med() { return qMedian(); }
        };
      }
      if (new URLSearchParams(location.search).get('debug') === '1') {
        fpsBox = document.createElement('div');
        fpsBox.id = 'fpsBox';
        fpsBox.setAttribute('dir', 'ltr');
        /* same shape as the driving game's readout: one big frame number, then the details */
        fpsBox.innerHTML = '<b id="fpsBig">-</b><span id="fpsDet"></span>';
        document.body.appendChild(fpsBox);
        // the readout is written on its own timer so a stalled loop still says so
        var big = fpsBox.querySelector('#fpsBig'), det = fpsBox.querySelector('#fpsDet');
        var opsPrev = 0;
        /* what the offline cache holds, and what this session has actually downloaded.
           Read straight from CacheStorage: the page can open the same cache the worker fills,
           so this needs no messaging and works even before the worker controls the page. */
        var pc = null, pcAt = 0;
        function readCache() {
          if (Date.now() - pcAt < 5000) return;
          pcAt = Date.now();
          caches.keys().then(function (names) {
            var n = names.filter(function (k) { return k.indexOf('eldawry-') === 0; })[0];
            if (!n) return;
            return caches.open(n).then(function (c) {
              return c.keys().then(function (ks) {
                return Promise.all(ks.map(function (k) {
                  return c.match(k).then(function (r) {
                    return r ? r.clone().arrayBuffer().then(function (b) { return b.byteLength; }).catch(function () { return 0; }) : 0;
                  });
                })).then(function (sizes) {
                  pc = { precacheBytes: sizes.reduce(function (a, b) { return a + b; }, 0), precacheCount: sizes.length };
                });
              });
            });
          }).catch(function () {});
        }
        setInterval(function () {
          if (!fpsBox) return;
          readCache();
          if (!fpsN) { big.textContent = '- fps'; det.textContent = 'no frames yet'; return; }
          var avgMs = (fpsAcc / fpsN) * 1000;
          var ops = window.__fbOps || 0, opsFrame = Math.round((ops - opsPrev) / fpsN);
          opsPrev = ops;
          var audioRs = performance.getEntriesByType('resource').filter(function (r) { return r.name.indexOf('/audio/') >= 0; });
          var audioKB = Math.round(audioRs.reduce(function (a, r) { return a + (r.transferSize || r.encodedBodySize || 0); }, 0) / 1024);
          /* fpsLast is a duration in SECONDS: 1/dt is the frame rate. Dividing 1000 by it
             printed 10000 fps next to a 100 ms frame, which made the whole readout suspect. */
          big.textContent = (fpsLast > 0 ? (1 / fpsLast).toFixed(0) : '-') + ' fps';
          det.textContent = (fpsLast * 1000).toFixed(1) + ' ms   avg ' + avgMs.toFixed(1) + '   ' + fpsN + ' fr'
            + '\n' + opsFrame + ' calls   ' + (fpsUpd / fpsN).toFixed(1) + '/' + (fpsRnd / fpsN).toFixed(1) + ' ms u/r'
            + '\nq ' + qNameOf(qLevel) + ' (' + qLevel + ')   dpr ' + (window.FB && FB.Renderer && FB.Renderer.quality ? FB.Renderer.quality().dpr : '-')
            + '\n' + (pc ? 'cache ' + Math.round(pc.precacheBytes / 1024) + 'KB/' + pc.precacheCount : 'cache ...')
            + '   audio ' + audioRs.length + ' (' + audioKB + 'KB)';
          fpsAcc = 0; fpsUpd = 0; fpsRnd = 0; fpsN = 0;
        }, 500);
      }
    } catch (e) {}
    try {
      var q = new URLSearchParams(location.search);
      var h = parseInt(q.get('half'), 10);
      if (h >= 8 && h <= 300) S.half = h;   // short halves for a quick test match
    } catch (e) {}
    try { var l = localStorage.getItem('fbd-lang'); if (l === 'en' || l === 'ar') S.lang = l; } catch (e) {}
    loadLeague();
    if (location.search.indexOf('debug') >= 0) {
      FB.dbg = {
        get league() { return league; },
        newLeague: newLeague, tableRows: tableRows, playRound: playLeagueRound,
        divIdx: divIdx, flags: function () { return FB.TEAMS.map(function (t) { return t.id + ':' + (t.div || 0); }); }
      };
    }
    loadComps();
    applyLang();
    applyBinds();
    buildTeams();
    buildOpps();
    bindUI();
    bindKeysScreen();
    bindStick();
    bindButtons();
    bindKeys();
    if (FB.Coach) FB.Coach.init(function () { return match; }, function () { applyLang(); });
    FB.Renderer.init($('cv'), $('rd'));
    $('optFormat').value = String(S.format);
    $('optDiff').value = S.diff;
    if ($('optSwitch')) $('optSwitch').value = S.autoSwitch || 'full';
    if ($('optSens')) $('optSens').value = String(S.switchSens == null ? 0.5 : S.switchSens);
    $('optHalf').value = String(S.half);
    $('optSound').classList.toggle('is-on', S.sound);
    if (FB.Audio) FB.Audio.setMuted(!S.sound);
    if (S.mode === 'league') {
      document.querySelectorAll('.mode').forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-mode') === 'league'); });
      $('oppBlock').hidden = true;
      $('leagueBlock').hidden = false;
      if (!league) newLeague(S.team);
      renderLeagueMini();
    }
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
    document.addEventListener('pointerdown', function once() {
      if (FB.Audio) FB.Audio.init();
      document.removeEventListener('pointerdown', once);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
