/* طرنيب (TARNEEB) — the game itself, no DOM.
   Four players, partners across, 52 cards, 13 tricks.
   One round of bidding: everyone either passes or names a higher tarneeb
   (2–13). The highest bidder picks the trump and his TEAM has to take that
   many tricks. Made it, the team scores the bid; missed it, the other team
   scores it. First team to the target wins the match.

   Everything here is pure: deal, bid, play, score, and the AI. The page
   drives it; the headless tests drive the same code. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TRN = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SUITS = ["S", "H", "D", "C"];
  var SUIT_AR = ["بستوني", "كبة", "ديناري", "سباتي"];
  var SUIT_GLYPH = ["♠", "♥", "♦", "♣"];
  var RANK_LABEL = { 11: "J", 12: "Q", 13: "K", 14: "A" };

  function rankLabel(r) { return RANK_LABEL[r] || String(r); }
  function cardCode(c) { return rankLabel(c.r) + SUITS[c.s]; }
  function team(p) { return p % 2; }          /* 0 & 2 against 1 & 3 */
  function partnerOf(p) { return (p + 2) % 4; }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function makeDeck() {
    var d = [];
    for (var s = 0; s < 4; s++) for (var r = 2; r <= 14; r++) d.push({ s: s, r: r });
    return d;
  }

  function shuffle(d, rnd) {
    for (var i = d.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = d[i]; d[i] = d[j]; d[j] = t;
    }
    return d;
  }

  function cmpCard(a, b) { return a.s - b.s || a.r - b.r; }

  /* ---------------- match ---------------- */

  function newMatch(cfg) {
    cfg = cfg || {};
    return {
      target: cfg.target || 31,
      tier: cfg.tier || 2,
      scores: [0, 0],
      dealer: cfg.dealer == null ? 0 : cfg.dealer,
      round: 0,
      history: [],
      over: false,
      winner: -1
    };
  }

  function startRound(m, rnd) {
    var deck = shuffle(makeDeck(), rnd);
    var hands = [[], [], [], []];
    for (var i = 0; i < 52; i++) hands[i % 4].push(deck[i]);
    hands.forEach(function (h) { h.sort(cmpCard); });
    m.round++;
    return {
      hands: hands,
      trump: -1, bidder: -1, bid: 0,
      phase: "bid",
      turn: (m.dealer + 1) % 4,
      bids: [null, null, null, null],
      active: [true, true, true, true],
      high: 0, highP: -1,
      trick: [], leader: -1,
      tricksWon: [0, 0, 0, 0],
      played: [],
      voids: [{}, {}, {}, {}],
      trickNo: 0,
      trickLog: [],
      result: null
    };
  }

  var BID_MIN = 7, BID_MAX = 13;

  function nextActive(r, from) {
    for (var i = 1; i <= 4; i++) {
      var q = (from + i) % 4;
      if (r.active[q]) return q;
    }
    return -1;
  }

  function activeCount(r) {
    var n = 0;
    for (var i = 0; i < 4; i++) if (r.active[i]) n++;
    return n;
  }

  function placeBid(r, p, v) {
    if (r.phase !== "bid" || r.turn !== p || !r.active[p]) return false;
    if (v !== 0 && (v < BID_MIN || v > BID_MAX || v <= r.high)) return false;
    r.bids[p] = v;
    if (v === 0) {
      r.active[p] = false;
    } else {
      r.high = v; r.highP = p;
    }
    /* a bid of 13 cannot be beaten, and the auction is over when everyone
       else has passed */
    if (r.high === BID_MAX || activeCount(r) <= 1) {
      if (r.high === 0) { r.phase = "redeal"; return true; }
      r.bidder = r.highP; r.bid = r.high; r.phase = "trump";
      return true;
    }
    var n = nextActive(r, p);
    if (n < 0) { r.phase = "redeal"; return true; }
    r.turn = n;
    return true;
  }

  function setTrump(r, s) {
    if (r.phase !== "trump" || s < 0 || s > 3) return false;
    r.trump = s;
    r.phase = "play";
    r.leader = r.bidder;
    r.turn = r.bidder;
    return true;
  }

  function legal(r, p) {
    var h = r.hands[p];
    if (!r.trick.length) return h.slice();
    var led = r.trick[0].c.s;
    var same = h.filter(function (c) { return c.s === led; });
    return same.length ? same : h.slice();
  }

  function trickWinner(trick, trump) {
    var best = trick[0];
    for (var i = 1; i < trick.length; i++) {
      var a = trick[i];
      var at = a.c.s === trump, bt = best.c.s === trump;
      if (at && !bt) best = a;
      else if (at === bt && a.c.s === best.c.s && a.c.r > best.c.r) best = a;
    }
    return best;
  }

  function play(r, m, p, c) {
    if (r.phase !== "play" || r.turn !== p) return false;
    var h = r.hands[p], idx = -1, i;
    for (i = 0; i < h.length; i++) if (h[i].s === c.s && h[i].r === c.r) { idx = i; break; }
    if (idx < 0) return false;
    var ok = legal(r, p).some(function (x) { return x.s === c.s && x.r === c.r; });
    if (!ok) return false;
    h.splice(idx, 1);
    r.trick.push({ p: p, c: c });
    r.played.push({ p: p, c: c });
    if (r.trick.length > 1) {
      var led = r.trick[0].c.s;
      if (c.s !== led) r.voids[p][led] = true;
    }
    if (r.trick.length === 4) resolveTrick(r, m);
    else r.turn = (p + 1) % 4;
    return true;
  }

  function resolveTrick(r, m) {
    var w = trickWinner(r.trick, r.trump);
    r.tricksWon[w.p]++;
    r.trickLog.push({ p: w.p, cards: r.trick.slice() });
    r.trick = [];
    r.trickNo++;
    r.leader = w.p;
    r.turn = w.p;
    if (r.trickNo === 13) {
      r.phase = "roundOver";
      scoreRound(m, r);
    }
  }

  function scoreRound(m, r) {
    var bt = team(r.bidder);
    var got = r.tricksWon[bt] + r.tricksWon[bt + 2];
    var oppTricks = 13 - got;
    var made = got >= r.bid;
    var pts = 0, oppPts = 0, note = "";
    if (made) {
      if (r.bid === 13) { pts = 26; note = "bid13"; }
      else if (got === 13) { pts = 16; note = "kaboot"; }
      else pts = got;
      m.scores[bt] += pts;
    } else {
      if (r.bid === 13) { pts = -16; oppPts = 2 * oppTricks; note = "bid13fail"; }
      else { pts = -r.bid; oppPts = oppTricks; }
      m.scores[bt] += pts;
      m.scores[1 - bt] += oppPts;
    }
    r.result = {
      team: bt, got: got, bid: r.bid, made: made, pts: pts, oppPts: oppPts,
      note: note, trump: r.trump, bidder: r.bidder
    };
    m.history.push({
      round: m.round, bidder: r.bidder, bid: r.bid, trump: r.trump,
      tricks: got, made: made, team: bt, pts: pts, oppPts: oppPts, note: note,
      scores: [m.scores[0], m.scores[1]]
    });
    if (m.scores[0] >= m.target || m.scores[1] >= m.target) {
      if (m.scores[0] !== m.scores[1]) {
        m.over = true;
        m.winner = m.scores[0] > m.scores[1] ? 0 : 1;
      }
    }
    return r.result;
  }

  function nextRound(m, rnd) {
    m.dealer = (m.dealer + 1) % 4;
    return startRound(m, rnd);
  }

  /* ---------------- small helpers the AI needs ---------------- */

  function suitCounts(h) {
    var c = [0, 0, 0, 0];
    for (var i = 0; i < h.length; i++) c[h[i].s]++;
    return c;
  }

  function hcp(h) {
    var p = 0;
    for (var i = 0; i < h.length; i++) {
      var r = h[i].r;
      if (r === 14) p += 4; else if (r === 13) p += 3; else if (r === 12) p += 2; else if (r === 11) p += 1;
    }
    return p;
  }

  function topRun(h, t) {
    var has = {};
    for (var i = 0; i < h.length; i++) if (h[i].s === t) has[h[i].r] = 1;
    var n = 0;
    for (var r = 14; r >= 2; r--) { if (has[r]) n++; else break; }
    return n;
  }

  /* highest rank of suit s that is still out (not played, not in my hand).
     When memory is off the caller does not use this. */
  function highestOut(r, p, s) {
    var seen = {};
    for (var i = 0; i < r.played.length; i++) if (r.played[i].c.s === s) seen[r.played[i].c.r] = 1;
    var h = r.hands[p];
    for (var j = 0; j < h.length; j++) if (h[j].s === s) seen[h[j].r] = 1;
    for (var rk = 14; rk >= 2; rk--) if (!seen[rk]) return rk;
    return 0;
  }

  function trumpsLeftOut(r, p) {
    var seen = {};
    for (var i = 0; i < r.played.length; i++) if (r.played[i].c.s === r.trump) seen[r.played[i].c.r] = 1;
    var h = r.hands[p];
    for (var j = 0; j < h.length; j++) if (h[j].s === r.trump) seen[h[j].r] = 1;
    var n = 0;
    for (var rk = 14; rk >= 2; rk--) if (!seen[rk]) n++;
    return n;
  }

  /* ---------------- bidding ---------------- */

  /* Estimate of the tricks this hand takes on its own if `t` is trump.
     Coefficients fitted against simulated play (see dev/calibrate.js). */
  function estimateTricks(h, t) {
    var cnt = suitCounts(h);
    var pts = hcp(h);
    var shorts = 0;
    for (var s = 0; s < 4; s++) if (s !== t && cnt[s] <= 1) shorts++;
    var tr = cnt[t];
    var top = topRun(h, t);
    var sideAces = 0, sideKings = 0;
    for (var i = 0; i < h.length; i++) {
      if (h[i].s === t) continue;
      if (h[i].r === 14) sideAces++;
      else if (h[i].r === 13) sideKings++;
    }
    return -2.417 + 0.196 * pts + 0.893 * tr + 0.45 * shorts + 0.247 * top
      + 0.224 * sideAces + 0.022 * sideKings;
  }

  function bestTrumpFor(h) {
    var best = -1, bestV = -99;
    for (var t = 0; t < 4; t++) {
      var v = estimateTricks(h, t);
      if (v > bestV) { bestV = v; best = t; }
    }
    return { suit: best, value: bestV };
  }

  /* Team-level bid: my own tricks plus what an average partner adds. */
  function bidValue(h) {
    var b = bestTrumpFor(h);
    var v = b.value + 2.9;          /* my tricks plus what a partner adds */
    var n = Math.round(v);
    if (n < BID_MIN) n = BID_MIN;
    if (n > BID_MAX) n = BID_MAX;
    return { bid: n, suit: b.suit, raw: v, open: v >= BID_MIN + 0.3 };
  }

  /* tier: 1 careless, 2 ordinary, 3 sharp, 4 ruthless */
  function aiBid(r, p, tier, rnd) {
    var h = r.hands[p];
    var est = bidValue(h);
    var n = est.bid;
    if (tier === 1) {
      /* loose: wanders a trick either way, and sometimes overreaches badly */
      n += rnd() < 0.7 ? (rnd() < 0.5 ? -1 : 1) : 0;
      if (rnd() < 0.18) n += 2;
    } else if (tier === 2) {
      if (rnd() < 0.45) n += rnd() < 0.5 ? -1 : 1;
    } else if (tier === 3) {
      if (rnd() < 0.15) n += rnd() < 0.5 ? -1 : 1;
    }
    if (n > BID_MAX) n = BID_MAX;
    if (n < BID_MIN) n = BID_MIN;

    /* stay out of partner's way: only raise a partner who is already high
       when the hand is genuinely better than what was promised */
    var par = partnerOf(p);
    if (r.bids[par] !== null && r.bids[par] > 0 && tier >= 2) {
      var promised = r.bids[par];
      var spare = est.raw - (promised - 2.9);
      if (spare < 1.1) return { pass: true };
      n = Math.max(n, promised + 1);
      if (n > BID_MAX) return { pass: true };
    }
    /* a tarneeb is a promise: open only with a hand that supports seven,
       and go over someone else's bid only when the hand really carries it */
    if (!est.open) return { pass: true };
    if (r.high > 0 && est.raw < r.high + 1.2) return { pass: true };
    n = Math.floor(est.raw - 0.3);
    if (n < BID_MIN) n = BID_MIN;
    if (n <= r.high) return { pass: true };
    return { bid: n, suit: est.suit };
  }

  function aiTrump(r, p) {
    return bestTrumpFor(r.hands[p]).suit;
  }

  /* ---------------- card play ---------------- */

  function byRankAsc(a, b) { return a.r - b.r; }

  function lowestOf(list, trump) {
    var pool = list.filter(function (c) { return c.s !== trump; });
    if (!pool.length) pool = list.slice();
    pool.sort(byRankAsc);
    return pool[0];
  }

  function highestOf(list) {
    var l = list.slice().sort(byRankAsc);
    return l[l.length - 1];
  }

  function pickRandom(list, rnd) { return list[Math.floor(rnd() * list.length)]; }

  /* how many tricks my team still needs to make the contract */
  function needFor(r, p) {
    if (team(p) !== team(r.bidder)) return 0;
    var bt = team(r.bidder);
    var got = r.tricksWon[bt] + r.tricksWon[bt + 2];
    return Math.max(0, r.bid - got);
  }

  function tricksLeft(r) { return 13 - r.trickNo - (r.trick.length ? 0 : 0); }

  function leadCard(r, p, tier, rnd, L) {
    var trump = r.trump;
    var mem = tier >= 2;
    var trumps = L.filter(function (c) { return c.s === trump; });
    var side = L.filter(function (c) { return c.s !== trump; });
    var iDeclare = team(p) === team(r.bidder);
    var left = 13 - r.trickNo;
    var need = needFor(r, p);

    /* last few tricks: if we still need tricks, cash the highest card */
    if (left <= 4 && need >= left) {
      return highestOf(L);
    }

    /* declarer draws trumps while the opponents still hold any */
    if (iDeclare && trumps.length >= 2) {
      var out = mem ? trumpsLeftOut(r, p) : 6;
      if (out >= trumps.length - 1 && out > 0) {
        var hi = highestOf(trumps);
        if (hi.r >= 13 || trumps.length >= 5) return hi;
      }
    }

    /* cash a boss in a side suit — ace first, then the longest suit I own */
    var bossCards = side.filter(function (c) {
      var top = mem ? highestOut(r, p, c.s) : 13;
      return c.r >= top;
    });
    if (bossCards.length) {
      var cnt = suitCounts(L);
      bossCards.sort(function (a, b) { return (cnt[b.s] - cnt[a.s]) || (b.r - a.r); });
      return bossCards[0];
    }

    /* lead low towards length, but not into a suit an opponent can ruff */
    var pool = side.length ? side : L;
    if (mem) {
      var safe = pool.filter(function (c) {
        for (var q = 1; q <= 3; q++) {
          var o = (p + q) % 4;
          if (team(o) !== team(p) && r.voids[o][c.s] && r.hands[o].length > 0) return false;
        }
        return true;
      });
      if (safe.length) pool = safe;
    }
    var bySuit = {};
    pool.forEach(function (c) { (bySuit[c.s] = bySuit[c.s] || []).push(c); });
    var bestSuit = null, bestLen = -1;
    Object.keys(bySuit).forEach(function (k) {
      var len = bySuit[k].length;
      if (len > bestLen) { bestLen = len; bestSuit = +k; }
    });
    if (bestSuit === null) return lowestOf(L, trump);
    var grp = bySuit[bestSuit].sort(byRankAsc);
    return grp[0];
  }

  function choosePlay(r, p, tier, rnd) {
    var L = legal(r, p);
    if (L.length === 1) return L[0];
    if (r.trick.length === 0) return leadCard(r, p, tier, rnd, L);

    var trump = r.trump;
    var led = r.trick[0].c.s;
    var best = trickWinner(r.trick, trump);
    var partnerBest = team(best.p) === team(p);
    var last = r.trick.length === 3;
    var mem = tier >= 2;

    /* a careless player sometimes just plays something legal */
    if (tier === 1 && rnd() < 0.45) return pickRandom(L, rnd);
    if (tier === 2 && rnd() < 0.17) return pickRandom(L, rnd);
    if (tier === 3 && rnd() < 0.05) return pickRandom(L, rnd);

    var follow = L.filter(function (c) { return c.s === led; });

    if (follow.length) {
      var bossRank = mem ? highestOut(r, p, led) : 13;
      if (partnerBest) {
        /* partner is winning: stay low unless his card can be beaten */
        if (last || best.c.r >= bossRank) return follow.sort(byRankAsc)[0];
        var cover = follow.filter(function (c) { return c.r > best.c.r && c.r >= bossRank; });
        if (cover.length) return cover.sort(byRankAsc)[0];
        return follow.sort(byRankAsc)[0];
      }
      /* an opponent is winning: take it as cheaply as possible */
      var winners = follow.filter(function (c) { return c.r > best.c.r; }).sort(byRankAsc);
      if (winners.length) return winners[0];
      return follow.sort(byRankAsc)[0];
    }

    /* void in the led suit */
    var trumps = L.filter(function (c) { return c.s === trump; });
    var bossRankLed = mem ? highestOut(r, p, led) : 13;

    if (partnerBest) {
      /* partner has it: do not burn a trump, throw the lowest card */
      if (last || best.c.r >= bossRankLed) return lowestOf(L, trump);
      var coverT = trumps.filter(function (c) { return c.s !== best.c.s || c.r > best.c.r; });
      if (coverT.length && best.c.s !== trump) return coverT.sort(byRankAsc)[0];
      return lowestOf(L, trump);
    }

    if (trumps.length) {
      var need = best.c.s === trump ? best.c.r : 0;
      var ruffs = trumps.filter(function (c) { return c.r > need; }).sort(byRankAsc);
      if (ruffs.length) {
        /* ruffing is worth it while the contract is still live; keep the
           biggest trump for later by always using the cheapest that wins */
        return ruffs[0];
      }
    }

    /* nothing to win here: discard the least useful card, keeping short
       suits short so they can ruff later */
    var cnt = suitCounts(L);
    var pool = L.filter(function (c) { return c.s !== trump; });
    if (!pool.length) pool = L.slice();
    pool.sort(function (a, b) {
      var ca = cnt[a.s], cb = cnt[b.s];
      if (ca !== cb) return ca - cb;
      return a.r - b.r;
    });
    return pool[0];
  }

  function aiPlay(r, p, tier, rnd) { return choosePlay(r, p, tier, rnd || Math.random); }

  /* ---------------- self-play (used by the tests, not by the page) ------ */

  function playRound(m, rnd, tierOf) {
    var r = startRound(m, rnd);
    var guard = 0;
    while (r.phase === "bid" && guard++ < 40) {
      var p = r.turn;
      var b = aiBid(r, p, tierOf(p), rnd);
      if (!placeBid(r, p, b.pass ? 0 : b.bid)) placeBid(r, p, 0);
    }
    if (r.phase === "redeal") return { redeal: true };
    setTrump(r, aiTrump(r, r.bidder));
    guard = 0;
    while (r.phase === "play" && guard++ < 200) {
      var q = r.turn;
      var c = choosePlay(r, q, tierOf(q), rnd);
      if (!play(r, m, q, c)) throw new Error("illegal AI card " + cardCode(c));
    }
    return r;
  }

  return {
    SUITS: SUITS, BID_MIN: BID_MIN, BID_MAX: BID_MAX, SUIT_AR: SUIT_AR, SUIT_GLYPH: SUIT_GLYPH,
    rankLabel: rankLabel, cardCode: cardCode,
    team: team, partnerOf: partnerOf,
    mulberry32: mulberry32, makeDeck: makeDeck, shuffle: shuffle, cmpCard: cmpCard,
    newMatch: newMatch, startRound: startRound, nextRound: nextRound,
    placeBid: placeBid, setTrump: setTrump, legal: legal, play: play,
    trickWinner: trickWinner, scoreRound: scoreRound,
    hcp: hcp, suitCounts: suitCounts, estimateTricks: estimateTricks,
    bestTrumpFor: bestTrumpFor, bidValue: bidValue,
    aiBid: aiBid, aiTrump: aiTrump, aiPlay: aiPlay,
    highestOut: highestOut, trumpsLeftOut: trumpsLeftOut,
    playRound: playRound
  };
});
