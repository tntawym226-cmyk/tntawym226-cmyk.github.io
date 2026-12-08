/* EGYPTIAN LEAGUE · سوق الانتقالات · market: player values, wages, club budgets,
   offers, negotiation and the transfer window between rounds. Everything the
   market changes is stored in one localStorage key and read back through
   FB.squad, so a signed player really turns out for his new club. */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});
  var KEY = 'fb-market-v1';
  var BUDGET0 = 30;              /* default budget for every club, million EGP */
  var WIN_OPEN = 2, WIN_SHUT = 2; /* rounds the window stays open, then shut */
  var BASE_N = 16, MIN_SQ = 13, MAX_SQ = 22;
  var origSquad = FB.squad;
  var st = null, tab = 'buy', filterClub = '', sheet = null, q = '', posF = '';

  function r2(n) { return Math.round(n * 10) / 10; }
  function ageOf(bd) {
    var p = String(bd || '').split('-');
    if (p.length < 3) return null;
    var y = +p[0], m = +p[1] - 1, d = +p[2], now = new Date();
    var a = now.getFullYear() - y;
    if (now.getMonth() < m || (now.getMonth() === m && now.getDate() < d)) a--;
    return a > 14 && a < 50 ? a : null;
  }
  function posOf(i) { return i < 2 ? 'GK' : i < 7 ? 'DF' : i < 12 ? 'MF' : 'FW'; }
  var PORD = { GK: 0, DF: 1, MF: 2, FW: 3 };
  function myIdx() { return FB.getTeam ? FB.getTeam() : 0; }
  function allClubs() { return FB.TEAMS.concat(FB.AFRICA || []); }
  function clubById(id) { return allClubs().filter(function (c) { return c.id === id; })[0] || null; }
  function isLeague(club) { return FB.TEAMS.indexOf(club) >= 0; }
  function myId() { return (FB.TEAMS[myIdx()] || {}).id; }
  function t(k) { return FB.t(k); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function nameOf(p) { return FB.lang === 'en' ? (p.name.en || p.name.ar) : (p.name.ar || p.name.en); }
  function clubName(id) {
    var c = clubById(id);
    if (!c) return id;
    return FB.lang === 'en' ? (c.en || c.ar) : (c.ar || c.en);
  }

  /* ---------------- squads and their numbers ---------------- */
  var baseCache = {};
  /* the generator's first draw barely moves with the seed, so warm it up before use */
  function warm(seed) { var r = FB.seeded(seed); for (var k = 0; k < 6; k++) r(); return r; }
  function base(club) {
    var key = club.id;
    if (baseCache[key]) return baseCache[key];
    var idx = FB.TEAMS.indexOf(club);
    var names = idx >= 0 ? origSquad(idx, BASE_N) : FB.squadClub(club, BASE_N);
    var rnd = FB.seeded(1234 + (idx >= 0 ? idx : 40 + key.length) * 977);
    var out = [], counts = { GK: 0, DF: 0, MF: 0, FW: 0 };
    var want = { GK: 2, DF: 5, MF: 5, FW: 4 };
    function spare() {
      var best = 'FW', gap = -99;
      ['GK', 'DF', 'MF', 'FW'].forEach(function (k) {
        if (want[k] - counts[k] > gap) { gap = want[k] - counts[k]; best = k; }
      });
      return best;
    }
    for (var i = 0; i < BASE_N; i++) {
      var nm = names[i] || { ar: 'لاعب', en: 'Player' };
      /* every player rolls from his own fixed seed, so his age, rating, value,
         wage and contract never change between builds */
      var pid0 = club.id + '-' + i, h0 = 0;
      for (var hc = 0; hc < pid0.length; hc++) h0 = (h0 * 31 + pid0.charCodeAt(hc)) >>> 0;
      var pr = warm((h0 % 2147483640) + 3), pr2 = warm((h0 % 2147483630) + 7919);
      /* the real position from the club's squad table; invented men fill the gaps */
      var pos = nm.pos || spare();
      counts[pos] = (counts[pos] || 0) + 1;
      /* a real player's age comes from his birth date; if we could not find one
         he is shown without an age rather than with an invented one */
      var real = !!nm.pos;
      var age = nm.bd ? ageOf(nm.bd) : (real ? null : 19 + Math.floor(pr() * 15));
      /* the men who start are the club's best; age costs a little, not everything */
      var ovr = Math.round(46 + club.str * 2.6 + pr() * 10 + (i < 11 ? 6 : 0)
        - (age && age > 32 ? (age - 32) * 0.8 : 0) - (real ? 0 : 5));
      /* the rating is a whole number, so two men can share it; the value keeps a
         small fixed wobble of its own so a squad never shows one price five times */
      var val = r2(0.30 * Math.exp((ovr - 52) / 8.5) *
        (age && age <= 23 ? 1.35 : (age && age >= 31 ? 0.62 : 1)) * (0.94 + pr2() * 0.12));
      out.push({
        pid: club.id + '-' + i, name: { ar: nm.ar, en: nm.en }, pos: pos,
        age: age, bd: nm.bd || '', real: real, ovr: ovr, val: val,
        wage: Math.round(val * 6 + 5), yrs: 1 + Math.floor(pr() * 4), no: nm.no || 0
      });
    }
    baseCache[key] = out;
    return out;
  }
  function roster(club) {
    if (typeof club === 'number') club = FB.TEAMS[club];
    if (!club) return [];
    var cid = club.id, away = {}, seen = {};
    st.moves.forEach(function (m) { if (m.from === cid) away[m.pid] = 1; });
    var list = [];
    base(club).forEach(function (p) { if (!away[p.pid] && !seen[p.pid]) { seen[p.pid] = 1; list.push(p); } });
    st.moves.forEach(function (m) {
      if (m.to === cid && !away[m.pid] && !seen[m.pid]) { seen[m.pid] = 1; list.push(m.player); }
    });
    if (list.length < BASE_N) {
      base(club).forEach(function (p) {
        if (list.length < BASE_N && !away[p.pid] && !seen[p.pid]) { seen[p.pid] = 1; list.push(p); }
      });
    }
    /* one keeper starts: a club with two real keepers puts the second on the bench, or he
       would be handed a defender's slot on the pitch */
    var gkOrd = {}, gkSeen = 0;
    list.forEach(function (p) { gkOrd[p.pid] = (p.pos === 'GK' && p.real && gkSeen++ === 0) ? 0 : (p.pos === 'GK' ? 1 : 0); });
    list.sort(function (a, b) {
      /* real men come first: the eleven on the pitch are the club's own players, and only
         then by position, so the keeper still leads and the formation order still holds */
      return ((b.real ? 1 : 0) - (a.real ? 1 : 0)) || ((gkOrd[a.pid] || 0) - (gkOrd[b.pid] || 0)) ||
             (PORD[a.pos] - PORD[b.pos]) || (b.ovr - a.ovr);
    });
    return list;
  }
  /* the engine asks for names, and gets the market's squads */
  FB.squad = function (teamIndex, count) {
    if (typeof teamIndex !== 'number' || teamIndex < 0 || !FB.TEAMS[teamIndex] || !st) return origSquad(teamIndex, count);
    var r = roster(FB.TEAMS[teamIndex]), fallback = null, out = [];
    for (var i = 0; i < count; i++) {
      var p = r[i];
      if (p) out.push({ ar: p.name.ar, en: p.name.en, no: p.no || 0, real: !!p.real, pos: p.pos || '' });
      else { fallback = fallback || origSquad(teamIndex, count); out.push(fallback[i] || { ar: 'لاعب', en: 'Player' }); }
    }
    return out;
  };

  /* ---------------- state ---------------- */
  function fresh() {
    var b = {};
    allClubs().forEach(function (c) { b[c.id] = BUDGET0; });
    return { team: myId(), budget: b, moves: [], listed: {}, offers: [], open: true, round: 0,
      left: WIN_OPEN, reopen: 0, log: [], news: [] };
  }
  function load() {
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    if (!st || st.team !== myId()) st = fresh();
    st.offers = st.offers || []; st.listed = st.listed || {}; st.moves = st.moves || []; st.log = st.log || [];
    st.news = st.news || [];
    st.budget = st.budget || {}; st.budget[myId()] = st.budget[myId()] == null ? BUDGET0 : st.budget[myId()];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function money(v) { return r2(v).toFixed(1) + ' ' + t('mktMillion'); }
  function budget() { return st.budget[myId()] || 0; }
  function findPlayer(pid) {
    var cs = allClubs();
    for (var i = 0; i < cs.length; i++) {
      var r = roster(cs[i]);
      for (var j = 0; j < r.length; j++) if (r[j].pid === pid) return { p: r[j], club: cs[i], cid: cs[i].id };
    }
    return null;
  }
  function myRoster() { return roster(FB.TEAMS[myIdx()]); }
  function myClub() { return FB.TEAMS[myIdx()]; }
  /* what the squad costs every round, in million */
  function wageBill() {
    var s = 0;
    myRoster().forEach(function (p) { s += p.wage; });
    return r2(s / 1000);
  }

  /* ---------------- offers from the AI clubs ---------------- */
  function genBids() {
    var mine = myRoster();
    var other = FB.TEAMS.filter(function (c) { return c.id !== myId(); });
    var rnd = Math.random;
    var cap = 3 - st.offers.length;
    if (cap <= 0) return 0;
    var made = 0;
    var pool = mine.slice().sort(function (a, b) { return b.ovr - a.ovr; });
    for (var i = 0; i < pool.length && made < cap; i++) {
      var p = pool[i];
      var listed = !!st.listed[p.pid];
      var chance = listed ? 0.62 : (p.ovr >= 72 ? 0.16 : 0.05);
      if (rnd() > chance) continue;
      if (st.offers.some(function (o) { return o.pid === p.pid; })) continue;
      var ask = listed ? Math.max(p.val, st.listed[p.pid]) : p.val;
      var amount = r2(ask * (0.72 + rnd() * 0.5));
      var buyer = other[Math.floor(rnd() * other.length)];
      if ((st.budget[buyer.id] || 0) < amount) continue;
      st.offers.push({ id: 'o' + Date.now() + '-' + i, pid: p.pid, from: buyer.id, amount: amount, round: st.round });
      made++;
    }
    return made;
  }

  /* ---------------- the transfer window ---------------- */
  function afterRound(round) {
    load();
    st.round = round == null ? (st.round + 1) : round;
    /* the window runs on the calendar: two rounds open, two rounds shut */
    var phase = st.round % (WIN_OPEN + WIN_SHUT);
    var wasOpen = !!st.open;
    st.open = phase < WIN_OPEN;
    st.left = st.open ? (WIN_OPEN - phase) : 0;
    st.reopen = st.open ? 0 : ((WIN_OPEN + WIN_SHUT) - phase);
    // the squad gets paid every round, open window or not
    var bill = wageBill();
    if (bill > 0) {
      st.budget[myId()] = r2(budget() - bill);
      st.log.push({ k: 'wages:' + st.round, round: st.round, amount: bill });
    }
    if (st.open) {
      if (!wasOpen) st.news.unshift({ round: st.round, open: true });
      aiToAi();
      genBids();
    } else if (wasOpen) {
      st.news.unshift({ round: st.round, shut: true });
    }
    st.news = st.news.slice(0, 6);
    save();
    paintBadge();
    return st.offers.length;
  }

  /* clubs other than his buy and sell between themselves, so the league moves */
  function aiToAi() {
    var cs = allClubs().filter(function (c) { return c.id !== myId(); });
    var made = 1 + (Math.random() < 0.45 ? 1 : 0);
    for (var k = 0; k < made; k++) {
      var from = cs[Math.floor(Math.random() * cs.length)];
      var to = cs[Math.floor(Math.random() * cs.length)];
      if (!from || !to || from.id === to.id) continue;
      var r = roster(from);
      if (r.length <= MIN_SQ) continue;
      var p = r[Math.floor(Math.random() * r.length)];
      if (!p) continue;
      var fee = r2(p.val * (0.9 + Math.random() * 0.35));
      if ((st.budget[to.id] || 0) < fee) continue;
      st.budget[to.id] = r2((st.budget[to.id] || 0) - fee);
      st.budget[from.id] = r2((st.budget[from.id] || 0) + fee);
      st.moves.push({ pid: p.pid, from: from.id, to: to.id, fee: fee, player: p });
      st.news.unshift({ round: st.round, name: p.name, from: from.id, to: to.id, fee: fee });
    }
    st.news = st.news.slice(0, 6);
  }
  function closeWindow() { st.open = false; save(); paintBadge(); render(); }

  /* ---------------- buying ---------------- */
  function offerFor(pid, amount) {
    if (!st.open) return { res: 'closed' };
    var f = findPlayer(pid);
    if (!f) return { res: 'reject' };
    var p = f.p;
    if (budget() < 0 || amount > budget()) return { res: 'money' };
    if (myRoster().length >= MAX_SQ) return { res: 'full' };
    var ask = p.val * 1.12, floor = p.val * 0.92;
    var ckey = 'c:' + pid, prev = null;
    for (var i = st.log.length - 1; i >= 0; i--) if (st.log[i].k === ckey) { prev = st.log[i]; break; }
    // he already named his price: match it and he is yours
    if (prev && amount >= prev.amount) return finishBuy(f, amount, 'accepted');
    if (amount >= ask) return finishBuy(f, amount, 'accepted');
    if (amount >= floor && !prev) {
      var counter = r2(p.val * 1.08);
      st.log.push({ k: ckey, round: st.round, amount: counter });
      save();
      return { res: 'counter', amount: counter, pid: pid };
    }
    return { res: 'reject' };
  }
  function finishBuy(f, amount, why) {
    var p = f.p;
    st.budget[myId()] = r2(budget() - amount);
    st.budget[f.cid] = r2((st.budget[f.cid] || BUDGET0) + amount);
    p.yrs = 3;
    st.moves.push({ pid: p.pid, from: f.cid, to: myId(), fee: amount, player: p });
    delete st.listed[p.pid];
    st.offers = st.offers.filter(function (o) { return o.pid !== p.pid; });
    st.log.push({ k: 'buy:' + p.pid, round: st.round, fee: amount });
    save();
    return { res: 'accepted', amount: amount, pid: p.pid, why: why };
  }
  function sellTo(offerId) {
    var o = null;
    for (var i = 0; i < st.offers.length; i++) if (st.offers[i].id === offerId) o = st.offers[i];
    if (!o) return false;
    var f = findPlayer(o.pid);
    if (!f) { st.offers = st.offers.filter(function (x) { return x.id !== offerId; }); save(); return false; }
    if (myRoster().length <= MIN_SQ) return false;
    st.budget[myId()] = r2(budget() + o.amount);
    st.budget[o.from] = r2((st.budget[o.from] || BUDGET0) - o.amount);
    st.moves.push({ pid: f.p.pid, from: myId(), to: o.from, fee: o.amount, player: f.p });
    delete st.listed[f.p.pid];
    st.offers = st.offers.filter(function (x) { return x.id !== offerId; });
    st.log.push({ k: 'sell:' + f.p.pid, round: st.round, fee: o.amount, to: o.from });
    save();
    return true;
  }
  function rejectOffer(offerId) {
    st.offers = st.offers.filter(function (x) { return x.id !== offerId; });
    save();
  }
  function toggleList(pid) {
    if (st.listed[pid]) delete st.listed[pid];
    else {
      var f = findPlayer(pid);
      st.listed[pid] = f ? r2(f.p.val * 1.05) : 0;
    }
    save();
  }

  /* ---------------- the screen ---------------- */
  function paintBadge() {
    var b = document.getElementById('mktDot');
    if (b) b.hidden = !(st && st.offers && st.offers.length);
  }
  function posLabel(p) { return t('mktPos' + p); }
  function rowBuy(f) {
    var p = f.p;
    return '<button type="button" class="mkt-row" data-offer="' + p.pid + '">' +
      '<span class="mkt-nm">' + esc(nameOf(p)) + '<i>' + clubName(f.cid) + '</i></span>' +
      '<span class="mkt-pos p' + p.pos + '">' + posLabel(p.pos) + '</span>' +
      '<span class="mkt-ovr">' + p.ovr + '</span>' +
      '<span class="mkt-val">' + money(p.val) + '</span></button>';
  }
  function rowSquad(p) {
    var on = !!st.listed[p.pid];
    return '<div class="mkt-row is-sq">' +
      '<span class="mkt-nm">' + esc(nameOf(p)) + '<i>' + (p.age ? p.age + ' ' + t('mktYear') + ' · ' : '') +
        p.wage + ' ' + t('mktThousand') + '/' + t('mktWeek') + ' · ' + t('mktContract') + ' ' + p.yrs + ' ' + t('mktYears') + '</i></span>' +
      '<span class="mkt-pos p' + p.pos + '">' + posLabel(p.pos) + '</span>' +
      '<span class="mkt-ovr">' + p.ovr + '</span>' +
      '<span class="mkt-val">' + money(p.val) + '</span>' +
      '<button type="button" class="mkt-mini' + (on ? ' is-on' : '') + '" data-list="' + p.pid + '">' +
      (on ? t('mktUnlistBtn') : t('mktListBtn')) + '</button></div>';
  }
  function rowOffer(o) {
    var f = findPlayer(o.pid);
    var nm = f ? nameOf(f.p) : '';
    return '<div class="mkt-row is-of">' +
      '<span class="mkt-nm">' + esc(nm) + '<i>' + clubName(o.from) + '</i></span>' +
      '<span class="mkt-val"><i>' + t('mktBidLbl') + '</i>' + money(o.amount) + '</span>' +
      '<span class="mkt-val"><i>' + t('mktValueLbl') + '</i>' + (f ? money(f.p.val) : '') + '</span>' +
      '<button type="button" class="mkt-mini is-on" data-accept="' + o.id + '">' + t('mktAccept') + '</button>' +
      '<button type="button" class="mkt-mini" data-reject="' + o.id + '">' + t('mktReject') + '</button></div>';
  }
  function render() {
    if (!st) load();
    var strip = document.getElementById('mktStrip');
    if (strip) {
      strip.innerHTML =
        '<div><i>' + t('mktBudget') + '</i><b dir="ltr">' + money(budget()) + '</b></div>' +
        '<div><i>' + t('mktWindow') + '</i><b>' + (st.open
          ? t('mktClosesIn') + ' ' + st.left
          : t('mktOpensIn') + ' ' + st.reopen) + '</b></div>' +
        '<div><i>' + t('mktSquadTab') + '</i><b>' + myRoster().length + '</b></div>' +
        '<div><i>' + t('mktWages') + '</i><b dir="ltr">' + money(wageBill()) + '</b></div>';
    }
    var tabs = document.getElementById('mktTabs');
    if (tabs) {
      var oc = st.offers.length;
      tabs.innerHTML =
        '<button type="button" data-tab="buy" class="' + (tab === 'buy' ? 'is-on' : '') + '">' + t('mktBuy') + '</button>' +
        '<button type="button" data-tab="squad" class="' + (tab === 'squad' ? 'is-on' : '') + '">' + t('mktSquadTab') + '</button>' +
        '<button type="button" data-tab="offers" class="' + (tab === 'offers' ? 'is-on' : '') + '">' + t('mktOffersTab') +
        (oc ? ' <span class="mkt-cnt">' + oc + '</span>' : '') + '</button>';
    }
    renderTools();
    renderList();
  }

  function renderTools() {
    var box = document.getElementById('mktTools');
    if (!box) return;
    if (tab !== 'buy') { box.innerHTML = ''; return; }
    var opts = '<option value="">' + t('mktAll') + '</option>';
    allClubs().forEach(function (c) {
      if (c.id === myId()) return;
      opts += '<option value="' + c.id + '"' + (filterClub === c.id ? ' selected' : '') + '>' +
        (FB.lang === 'en' ? (c.en || c.ar) : (c.ar || c.en)) + '</option>';
    });
    var chips = [['', t('mktAllPos')], ['GK', t('mktPosGK')], ['DF', t('mktPosDF')], ['MF', t('mktPosMF')], ['FW', t('mktPosFW')]];
    box.innerHTML = '<div class="mkt-tools-row"><input id="mktQ" type="search" value="' + esc(q) + '" placeholder="' + t('mktSearch') + '">' +
      '<select id="mktClub">' + opts + '</select></div>' +
      '<div class="mkt-chips">' + chips.map(function (c) {
        return '<button type="button" data-posf="' + c[0] + '" class="' + (posF === c[0] ? 'is-on' : '') + '">' + c[1] + '</button>';
      }).join('') + '</div>';
  }

  function renderList() {
    var foot = document.getElementById('mktFoot');
    if (foot) {
      foot.textContent = st.open
        ? t('mktWindowOpenMsg') + ' · ' + t('mktClosesIn') + ' ' + st.left + ' ' + t('mktRound')
        : t('mktWindowShutMsg') + ' · ' + t('mktOpensIn') + ' ' + st.reopen + ' ' + t('mktRound');
      foot.className = 'mkt-foot-note' + (st.open ? ' is-open' : '');
    }
    var list = document.getElementById('mktList');
    if (!list) return;
    var html = '';
    if (tab === 'buy') {
      var needle = q.trim().toLowerCase(), shown = 0;
      var cs = allClubs();
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].id === myId()) continue;
        if (filterClub && cs[i].id !== filterClub) continue;
        var r = roster(cs[i]);
        for (var j = 0; j < r.length && shown < 80; j++) {
          var p = r[j];
          if (posF && p.pos !== posF) continue;
          if (needle && (nameOf(p) + ' ' + (p.name.en || '') + ' ' + clubName(cs[i].id)).toLowerCase().indexOf(needle) < 0) continue;
          html += rowBuy({ p: p, cid: cs[i].id });
          shown++;
        }
      }
      if (!shown) html = '<p class="mkt-empty">' + t('mktNoHit') + '</p>';
    } else if (tab === 'squad') {
      var myClub = FB.TEAMS[myIdx()];
      html += '<div class="mkt-sqhead">' + (FB.badgeSVG ? FB.badgeSVG(myClub, 22) : '') +
        '<b>' + (FB.lang === 'en' ? myClub.en : myClub.ar) + '</b>' +
        '<span>' + myRoster().length + ' · ' + money(budget()) + '</span></div>';
      myRoster().forEach(function (p) { html += rowSquad(p); });
    } else {
      html = st.offers.length ? st.offers.map(rowOffer).join('') : '<p class="mkt-empty">' + t('mktNoOffers') + '</p>';
      if (st.news && st.news.length) {
        html += '<p class="mkt-newsh">' + t('mktNews') + '</p>' + st.news.map(function (n) {
          if (n.open) return '<div class="mkt-news"><b>' + t('mktWinOpenNews') + '</b><i>' + t('mktRound') + ' ' + n.round + '</i></div>';
          if (n.shut) return '<div class="mkt-news"><b>' + t('mktWinShutNews') + '</b><i>' + t('mktRound') + ' ' + n.round + '</i></div>';
          var pn = FB.lang === 'en' ? (n.name.en || n.name.ar) : (n.name.ar || n.name.en);
          return '<div class="mkt-news"><b>' + esc(pn) + '</b><i>' +
            (FB.lang === 'en'
              ? 'from ' + clubName(n.from) + ' to ' + clubName(n.to)
              : 'انتقل من ' + clubName(n.from) + ' إلى ' + clubName(n.to)) +
            ' · ' + money(n.fee) + '</i></div>';
        }).join('');
      }
    }
    list.innerHTML = html;
    paintBadge();
  }

  function openSheet(pid) {
    var f = findPlayer(pid);
    if (!f) return;
    sheet = { pid: pid, amount: Math.max(0.5, r2(f.p.val * 0.95)) };
    drawSheet();
  }
  function drawSheet(msg, counter) {
    var box = document.getElementById('mktSheet');
    if (!box) return;
    if (!sheet) { box.hidden = true; box.innerHTML = ''; return; }
    var f = findPlayer(sheet.pid);
    if (!f) { sheet = null; box.hidden = true; return; }
    var p = f.p;
    box.hidden = false;
    box.innerHTML =
      '<div class="mkt-sheet-in">' +
      '<div class="mkt-sh-head"><b>' + esc(nameOf(p)) + '</b><span>' + clubName(f.cid) + ' · ' + posLabel(p.pos) +
      (p.age ? ' · ' + p.age + ' ' + t('mktYear') : '') + '</span></div>' +
      '<div class="mkt-sh-nums"><span><i>' + t('mktValue') + '</i><b dir="ltr">' + money(p.val) + '</b></span>' +
      '<span><i>' + t('mktOvr') + '</i><b>' + p.ovr + '</b></span>' +
      '<span><i>' + t('mktWage') + '</i><b dir="ltr">' + p.wage + ' ' + t('mktThousand') + '</b></span>' +
      '<span><i>' + t('mktContract') + '</i><b>' + p.yrs + ' ' + t('mktYears') + '</b></span></div>' +
      (msg ? '<p class="mkt-msg">' + msg + '</p>' : '') +
      (counter
        ? '<div class="mkt-sh-act"><button type="button" class="btn-solid" data-pay="' + counter + '">' + t('mktAccept') + ' ' + money(counter) + '</button>' +
          '<button type="button" class="btn-ghost" data-close="1">' + t('mktReject') + '</button></div>'
        : '<div class="mkt-amt"><button type="button" data-step="-0.5">−</button>' +
          '<b dir="ltr">' + money(sheet.amount) + '</b>' +
          '<button type="button" data-step="0.5">+</button></div>' +
          '<div class="mkt-sh-act"><button type="button" class="btn-solid" data-bid="1">' + t('mktOfferBtn') + '</button>' +
          '<button type="button" class="btn-ghost" data-close="1">' + t('mktCancel') + '</button></div>') +
      '</div>';
  }
  function submitBid(amount) {
    var res = offerFor(sheet.pid, amount);
    if (res.res === 'accepted') {
      drawSheet('<b class="ok">' + t('mktAccepted') + ' · ' + t('mktBought') + '</b>');
      render();
      setTimeout(function () { sheet = null; drawSheet(); }, 1400);
    } else if (res.res === 'counter') {
      drawSheet(t('mktCounter') + ' ' + money(res.amount), res.amount);
    } else if (res.res === 'closed') {
      drawSheet('<b class="bad">' + t('mktShut') + '</b>');
    } else if (res.res === 'money') {
      drawSheet('<b class="bad">' + t('mktNoMoney') + '</b>');
    } else if (res.res === 'full') {
      drawSheet('<b class="bad">' + t('mktFull') + '</b>');
    } else {
      drawSheet('<b class="bad">' + t('mktRejected') + '</b>');
    }
  }

  function open() {
    load();
    if (FB.show) FB.show('s-market');
    render();
    drawSheet();
  }

  /* ---------------- wiring ---------------- */
  function bind() {
    var scr = document.getElementById('s-market');
    if (!scr) return;
    scr.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-tab],[data-posf],[data-offer],[data-list],[data-accept],[data-reject],[data-step],[data-bid],[data-pay],[data-close],#btnCloseMarket,#btnCloseWindow') : null;
      if (!el) return;
      if (el.id === 'btnCloseMarket') { sheet = null; drawSheet(); if (FB.show) FB.show('s-league'); return; }
      if (el.id === 'btnCloseWindow') { closeWindow(); return; }   /* kept for older markup */
      if (el.hasAttribute('data-tab')) { tab = el.getAttribute('data-tab'); render(); return; }
      if (el.hasAttribute('data-posf')) { posF = el.getAttribute('data-posf'); renderTools(); renderList(); return; }
      if (el.hasAttribute('data-offer')) { openSheet(el.getAttribute('data-offer')); return; }
      if (el.hasAttribute('data-list')) { toggleList(el.getAttribute('data-list')); render(); return; }
      if (el.hasAttribute('data-accept')) { if (sellTo(el.getAttribute('data-accept'))) render(); return; }
      if (el.hasAttribute('data-reject')) { rejectOffer(el.getAttribute('data-reject')); render(); return; }
      if (el.hasAttribute('data-close')) { sheet = null; drawSheet(); return; }
      if (el.hasAttribute('data-step')) {
        var d = parseFloat(el.getAttribute('data-step'));
        sheet.amount = Math.max(0.5, r2(sheet.amount + d));
        drawSheet();
        return;
      }
      if (el.hasAttribute('data-bid')) { submitBid(sheet.amount); return; }
      if (el.hasAttribute('data-pay')) { submitBid(parseFloat(el.getAttribute('data-pay'))); return; }
    });
    scr.addEventListener('change', function (e) {
      if (e.target.id === 'mktClub') { filterClub = e.target.value; renderList(); }
    });
    scr.addEventListener('input', function (e) {
      if (e.target.id === 'mktQ') { q = e.target.value; renderList(); }
    });
  }

  FB.Market = {
    open: open, render: render, afterRound: afterRound, closeWindow: closeWindow,
    roster: roster, budget: budget, state: function () { return st; },
    offerFor: offerFor, sellTo: sellTo, genBids: genBids, save: save, load: load,
    reset: function () { st = fresh(); save(); render(); },
    BUDGET0: BUDGET0, wageBill: wageBill, aiToAi: aiToAi, allClubs: allClubs
  };

  function boot() {
    load();
    bind();
    paintBadge();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
