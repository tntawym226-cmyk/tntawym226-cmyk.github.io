/* EGYPTIAN LEAGUE · سوق الانتقالات · market: player values, wages, club budgets,
   offers, negotiation and the transfer window between rounds. Everything the
   market changes is stored in one localStorage key and read back through
   FB.squad, so a signed player really turns out for his new club. */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});
  var KEY = 'fb-market-v1';
  var BUDGET0 = 30;              /* default budget for every club, million EGP */
  var BASE_N = 16, MIN_SQ = 13, MAX_SQ = 22;
  var origSquad = FB.squad;
  var st = null, tab = 'buy', filterClub = '', sheet = null;

  function r2(n) { return Math.round(n * 10) / 10; }
  function posOf(i) { return i < 2 ? 'GK' : i < 7 ? 'DF' : i < 12 ? 'MF' : 'FW'; }
  var PORD = { GK: 0, DF: 1, MF: 2, FW: 3 };
  function myIdx() { return FB.getTeam ? FB.getTeam() : 0; }
  function myId() { return (FB.TEAMS[myIdx()] || {}).id; }
  function t(k) { return FB.t(k); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function nameOf(p) { return FB.lang === 'en' ? (p.name.en || p.name.ar) : (p.name.ar || p.name.en); }
  function clubName(id) {
    var c = FB.TEAMS.filter(function (x) { return x.id === id; })[0];
    return c ? (FB.lang === 'en' ? c.en : c.ar) : id;
  }

  /* ---------------- squads and their numbers ---------------- */
  var baseCache = {};
  function base(idx) {
    if (baseCache[idx]) return baseCache[idx];
    var club = FB.TEAMS[idx];
    var names = origSquad(idx, BASE_N);
    var rnd = FB.seeded(1234 + idx * 977);
    var out = [];
    for (var i = 0; i < BASE_N; i++) {
      var nm = names[i] || { ar: 'لاعب', en: 'Player' };
      var pos = posOf(i);
      var age = 19 + Math.floor(rnd() * 15);
      var ovr = Math.round(46 + club.str * 2.6 + rnd() * 12 - (age > 30 ? (age - 30) * 1.4 : 0));
      var val = r2(0.30 * Math.exp((ovr - 52) / 8.5) * (age <= 23 ? 1.35 : (age >= 31 ? 0.62 : 1)));
      out.push({
        pid: club.id + '-' + i, name: { ar: nm.ar, en: nm.en }, pos: pos,
        age: age, ovr: ovr, val: val, wage: Math.round(val * 6 + 5), no: nm.no || 0
      });
    }
    baseCache[idx] = out;
    return out;
  }
  function roster(idx) {
    var cid = (FB.TEAMS[idx] || {}).id;
    var away = {};
    st.moves.forEach(function (m) { if (m.from === cid) away[m.pid] = 1; });
    var list = base(idx).filter(function (p) { return !away[p.pid]; });
    st.moves.forEach(function (m) { if (m.to === cid) list.push(m.player); });
    if (list.length < BASE_N) {
      base(idx).forEach(function (p) {
        if (list.length < BASE_N && !away[p.pid] && list.indexOf(p) < 0) list.push(p);
      });
    }
    list.sort(function (a, b) { return (PORD[a.pos] - PORD[b.pos]) || (b.ovr - a.ovr); });
    return list;
  }
  /* the engine asks for names, and gets the market's squads */
  FB.squad = function (teamIndex, count) {
    if (typeof teamIndex !== 'number' || teamIndex < 0 || !FB.TEAMS[teamIndex] || !st) return origSquad(teamIndex, count);
    var r = roster(teamIndex), fallback = null, out = [];
    for (var i = 0; i < count; i++) {
      var p = r[i];
      if (p) out.push({ ar: p.name.ar, en: p.name.en, no: p.no || 0, real: true });
      else { fallback = fallback || origSquad(teamIndex, count); out.push(fallback[i] || { ar: 'لاعب', en: 'Player' }); }
    }
    return out;
  };

  /* ---------------- state ---------------- */
  function fresh() {
    var b = {};
    FB.TEAMS.forEach(function (c) { b[c.id] = BUDGET0; });
    return { team: myId(), budget: b, moves: [], listed: {}, offers: [], open: false, round: 0, log: [] };
  }
  function load() {
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    if (!st || st.team !== myId()) st = fresh();
    st.offers = st.offers || []; st.listed = st.listed || {}; st.moves = st.moves || []; st.log = st.log || [];
    st.budget = st.budget || {}; st.budget[myId()] = st.budget[myId()] == null ? BUDGET0 : st.budget[myId()];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function money(v) { return r2(v).toFixed(1) + ' ' + t('mktMillion'); }
  function budget() { return st.budget[myId()] || 0; }
  function findPlayer(pid) {
    for (var i = 0; i < FB.TEAMS.length; i++) {
      var r = roster(i);
      for (var j = 0; j < r.length; j++) if (r[j].pid === pid) return { p: r[j], idx: i, cid: FB.TEAMS[i].id };
    }
    return null;
  }
  function myRoster() { return roster(myIdx()); }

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
    st.open = true;
    genBids();
    save();
    paintBadge();
    return st.offers.length;
  }
  function closeWindow() { st.open = false; save(); paintBadge(); render(); }

  /* ---------------- buying ---------------- */
  function offerFor(pid, amount) {
    var f = findPlayer(pid);
    if (!f) return { res: 'reject' };
    var p = f.p;
    if (amount > budget()) return { res: 'money' };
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
      '<span class="mkt-nm">' + esc(nameOf(p)) + '<i>' + p.age + ' ' + t('mktYear') + ' · ' + money(p.wage) + ' ' + t('mktThousand') + '/' + t('mktWeek') + '</i></span>' +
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
      '<span class="mkt-nm">' + esc(nm) + '<i>' + clubName(o.from) + ' · ' + (f ? money(f.p.val) : '') + '</i></span>' +
      '<span class="mkt-val">' + money(o.amount) + '</span>' +
      '<button type="button" class="mkt-mini is-on" data-accept="' + o.id + '">' + t('mktAccept') + '</button>' +
      '<button type="button" class="mkt-mini" data-reject="' + o.id + '">' + t('mktReject') + '</button></div>';
  }
  function render() {
    if (!st) load();
    var strip = document.getElementById('mktStrip');
    if (strip) {
      strip.innerHTML =
        '<div><i>' + t('mktBudget') + '</i><b dir="ltr">' + money(budget()) + '</b></div>' +
        '<div><i>' + t('mktWindow') + '</i><b>' + (st.open ? t('mktOpen') : t('mktClosed')) + '</b></div>' +
        '<div><i>' + t('mktSquadTab') + '</i><b>' + myRoster().length + '</b></div>';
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
    var list = document.getElementById('mktList');
    if (!list) return;
    var html = '';
    if (tab === 'buy') {
      var opts = '<option value="">' + t('mktAll') + '</option>';
      FB.TEAMS.forEach(function (c) {
        if (c.id === myId()) return;
        opts += '<option value="' + c.id + '"' + (filterClub === c.id ? ' selected' : '') + '>' +
          (FB.lang === 'en' ? c.en : c.ar) + '</option>';
      });
      html += '<div class="mkt-filter"><select id="mktClub">' + opts + '</select></div>';
      for (var i = 0; i < FB.TEAMS.length; i++) {
        if (FB.TEAMS[i].id === myId()) continue;
        if (filterClub && FB.TEAMS[i].id !== filterClub) continue;
        roster(i).forEach(function (p) { html += rowBuy({ p: p, idx: i, cid: FB.TEAMS[i].id }); });
      }
    } else if (tab === 'squad') {
      myRoster().forEach(function (p) { html += rowSquad(p); });
    } else {
      html = st.offers.length ? st.offers.map(rowOffer).join('') : '<p class="mkt-empty">' + t('mktNoOffers') + '</p>';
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
      '<div class="mkt-sh-head"><b>' + esc(nameOf(p)) + '</b><span>' + clubName(f.cid) + ' · ' + posLabel(p.pos) + ' · ' + p.age + ' ' + t('mktYear') + '</span></div>' +
      '<div class="mkt-sh-nums"><span><i>' + t('mktValue') + '</i><b dir="ltr">' + money(p.val) + '</b></span>' +
      '<span><i>' + t('mktOvr') + '</i><b>' + p.ovr + '</b></span>' +
      '<span><i>' + t('mktWage') + '</i><b dir="ltr">' + p.wage + ' ' + t('mktThousand') + '</b></span></div>' +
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
      var el = e.target.closest ? e.target.closest('[data-tab],[data-offer],[data-list],[data-accept],[data-reject],[data-step],[data-bid],[data-pay],[data-close],#btnCloseMarket,#btnCloseWindow') : null;
      if (!el) return;
      if (el.id === 'btnCloseMarket') { sheet = null; drawSheet(); if (FB.show) FB.show('s-league'); return; }
      if (el.id === 'btnCloseWindow') { closeWindow(); return; }
      if (el.hasAttribute('data-tab')) { tab = el.getAttribute('data-tab'); render(); return; }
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
      if (e.target.id === 'mktClub') { filterClub = e.target.value; render(); }
    });
  }

  FB.Market = {
    open: open, render: render, afterRound: afterRound, closeWindow: closeWindow,
    roster: roster, budget: budget, state: function () { return st; },
    offerFor: offerFor, sellTo: sellTo, genBids: genBids, save: save, load: load,
    reset: function () { st = fresh(); save(); render(); },
    BUDGET0: BUDGET0
  };

  function boot() {
    load();
    bind();
    paintBadge();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
