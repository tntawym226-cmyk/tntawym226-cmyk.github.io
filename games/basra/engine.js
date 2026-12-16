/* بصرة — قواعد اللعبة والنقط. مفيش DOM هنا خالص، عشان تتختبر لوحدها.
   أرقام النقط كلها في SCORE تحت: لو البيت بيلعبها غير كده، بتتغير هنا وبس. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BASRA_ENGINE = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SCORE = {
    BASRA: 10,      /* الطاولة تفضل فاضية بعد ما تشيل = بصرة */
    MOST_CARDS: 7,  /* اللي معاه أكتر كروت */
    DIAMONDS: 3,    /* اللي معاه أكتر ديناري */
    JACK_TAKES_ALL: true
  };

  var RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]; /* 11=J 12=Q 13=K 1=A */
  var SUITS = [0, 1, 2, 3];                                  /* 0=♠ 1=♥ 2=♦ 3=♣ */
  var DIAMOND = 2;
  var JACK = 11;

  function isJack(c) { return c.r === JACK; }
  function cardId(c) { return c.r + "-" + c.s; }

  function makeDeck() {
    var d = [];
    for (var s = 0; s < SUITS.length; s++) {
      for (var i = 0; i < RANKS.length; i++) d.push({ r: RANKS[i], s: SUITS[s] });
    }
    return d;
  }

  function rng(seed) {
    var t = (seed >>> 0) || 1;
    return function () {
      t += 0x6D2B79F5;
      var x = t;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rand) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /* قواعد الجولة: الأساسي + اللي التحدي بيغيّره */
  function rulesFor(rules) {
    var r = { BASRA: SCORE.BASRA, MOST_CARDS: SCORE.MOST_CARDS, DIAMONDS: SCORE.DIAMONDS, JACK_TAKES_ALL: SCORE.JACK_TAKES_ALL, HAND: 4, TABLE: 4, NO_JACKS: false };
    if (rules) for (var k in rules) if (rules.hasOwnProperty(k)) r[k] = rules[k];
    return r;
  }

  function newRound(seed, rules) {
    var rand = rng(seed || Date.now());
    var R = rulesFor(rules);
    var deck = shuffle(makeDeck().filter(function (c) { return !(R.NO_JACKS && c.r === JACK); }), rand);
    var st = {
      deck: deck,
      hands: [[], []],
      table: [],
      captured: [[], []],   /* الكروت اللي كل واحد شالها */
      basras: [0, 0],
      turn: 0,
      lastCapturer: -1,
      over: false,
      rules: R
    };
    deal(st, R.TABLE);     /* اللي التحدي بيحدده على الطاولة */
    var hand = st.rules.HAND;
    for (var i = 0; i < hand; i++) { st.hands[0].push(st.deck.pop()); st.hands[1].push(st.deck.pop()); }
    return st;
  }

  function deal(st, n) {
    for (var i = 0; i < n && st.deck.length; i++) st.table.push(st.deck.pop());
  }

  /* كل كارت في إيد اللاعب ينفع يتلعب، ما عدا إن الإيد فاضية */
  function legal(st, seat) {
    if (st.over) return [];
    var out = [];
    var hand = st.hands[seat] || [];
    for (var i = 0; i < hand.length; i++) out.push(i);
    return out;
  }

  /* بيرجّع { taken: [كروت], basra: bool } أو null لو الحركة مش مسموحة */
  function play(st, seat, index) {
    if (st.over || seat !== st.turn) return null;
    var hand = st.hands[seat];
    if (!hand || index < 0 || index >= hand.length) return null;
    var card = hand.splice(index, 1)[0];
    var taken = [];

    if (isJack(card) && st.rules.JACK_TAKES_ALL) {
      taken = st.table.slice();
      st.table = [];
    } else {
      var hit = -1;
      for (var i = 0; i < st.table.length; i++) {
        if (st.table[i].r === card.r) { hit = i; break; }
      }
      if (hit >= 0) {
        taken = [st.table.splice(hit, 1)[0]];
      }
    }

    var basra = false;
    if (taken.length) {
      taken.push(card);
      st.captured[seat] = st.captured[seat].concat(taken);
      st.lastCapturer = seat;
      /* بصرة = الطاولة فضيت بعد الشيل */
      if (!st.table.length) { basra = true; st.basras[seat]++; }
    } else {
      st.table.push(card);
    }

    if (!st.hands[0].length && !st.hands[1].length) {
      if (st.deck.length) {
        for (var k = 0; k < 4; k++) {
          if (st.deck.length) st.hands[0].push(st.deck.pop());
          if (st.deck.length) st.hands[1].push(st.deck.pop());
        }
      } else {
        /* خلص الورق: اللي على الطاولة بيروح لآخر واحد شال */
        if (st.table.length && st.lastCapturer >= 0) {
          st.captured[st.lastCapturer] = st.captured[st.lastCapturer].concat(st.table);
          st.table = [];
        }
        st.over = true;
      }
    }

    if (!st.over) st.turn = seat === 0 ? 1 : 0;
    return { taken: taken, basra: basra };
  }

  function diamonds(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) if (list[i].s === DIAMOND) n++;
    return n;
  }

  /* النقط: بصرة + أكتر كروت + أكتر ديناري. التعادل في الكروت أو الديناري = صفر للاتنين. */
  function score(st) {
    var R = st.rules || SCORE;
    var c0 = st.captured[0], c1 = st.captured[1];
    var out = { p: [0, 0], detail: { basra: [st.basras[0] * R.BASRA, st.basras[1] * R.BASRA], cards: [0, 0], diamonds: [0, 0] } };

    out.p[0] += st.basras[0] * R.BASRA;
    out.p[1] += st.basras[1] * R.BASRA;

    if (c0.length !== c1.length) {
      var moreCards = c0.length > c1.length ? 0 : 1;
      out.p[moreCards] += R.MOST_CARDS;
      out.detail.cards[moreCards] = R.MOST_CARDS;
    }

    var d0 = diamonds(c0), d1 = diamonds(c1);
    if (d0 !== d1) {
      var moreD = d0 > d1 ? 0 : 1;
      out.p[moreD] += R.DIAMONDS;
      out.detail.diamonds[moreD] = R.DIAMONDS;
    }

    out.detail.captured = [c0.length, c1.length];
    out.detail.diamondsCount = [d0, d1];
    return out;
  }

  return {
    SCORE: SCORE, rulesFor: rulesFor, newRound: newRound, legal: legal, play: play, score: score,
    cardId: cardId, isJack: isJack, makeDeck: makeDeck, rng: rng
  };
});
