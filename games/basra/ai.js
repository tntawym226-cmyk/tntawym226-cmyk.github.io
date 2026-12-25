/* بصرة — الكمبيوتر. مفيش عشوائية في الاختيار: بيجرّب كل حركة، وبيقيّم النتيجة،
   وبياخد في حسابه اللي الخصم يقدر يشيله في دوره الجاي. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BASRA_AI = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function clone(st) {
    return {
      deck: st.deck.slice(),
      hands: [st.hands[0].slice(), st.hands[1].slice()],
      table: st.table.slice(),
      captured: [st.captured[0].slice(), st.captured[1].slice()],
      basras: [st.basras[0], st.basras[1]],
      turn: st.turn,
      lastCapturer: st.lastCapturer,
      over: st.over,
      rules: st.rules
    };
  }

  /* إيه اللي الخصم يقدر يشيله من الطاولة دلوقتي (من غير ما يلعب) */
  function bestCaptureFor(st, seat) {
    var hand = st.hands[seat] || [];
    var R = st.rules || { JACK_TAKES_ALL: true };
    var best = 0;
    for (var i = 0; i < hand.length; i++) {
      var c = hand[i];
      if (c.r === 11 && R.JACK_TAKES_ALL) { best = Math.max(best, st.table.length); continue; }
      for (var j = 0; j < st.table.length; j++) {
        if (st.table[j].r === c.r) { best = Math.max(best, 1); break; }
      }
    }
    return best;
  }

  /* قيمة الطاولة للخصم: كروت + ديناري */
  function tableValue(table) {
    var v = 0;
    for (var i = 0; i < table.length; i++) v += 1 + (table[i].s === 2 ? 0.6 : 0);
    return v;
  }

  /* التقييم بالنقط نفسها: كل حاجة وزنها من قيمتها في النقط */
  function evaluate(st, me) {
    var opp = me === 0 ? 1 : 0;
    var R = st.rules || { BASRA: 10, MOST_CARDS: 7, DIAMONDS: 3, JACK_TAKES_ALL: true };
    var myCards = st.captured[me], oppCards = st.captured[opp];
    /* الأوزان من قواعد التحدي نفسه: لو الورق ملوش نقط، متجريش وراه */
    var wCard = R.MOST_CARDS / 26, wDia = R.DIAMONDS / 13, wBasra = R.BASRA;
    var v = (myCards.length - oppCards.length) * wCard;
    v += (diamondsOf(myCards) - diamondsOf(oppCards)) * wDia;
    v += (st.basras[me] - st.basras[opp]) * wBasra;

    /* لو سبت طاولة الخصم يقدر يفضيها، دي بصرة هتاخد منه */
    var oppTake = bestCaptureFor(st, opp);
    if (st.table.length && oppTake >= st.table.length) v -= wBasra;
    v -= oppTake * wCard;

    /* نفس الحكاية ليا: لو أقدر أفضيها دلوقتي، دي بصرة ليا */
    if (st.table.length && bestCaptureFor(st, me) >= st.table.length) v += wBasra * 0.4;

    var hand = st.hands[me] || [];
    for (var i = 0; i < hand.length; i++) {
      if (hand[i].r === 11) v -= R.JACK_TAKES_ALL ? 0.35 : 0.05;
    }
    return v;
  }

  function diamondsOf(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) if (list[i].s === 2) n++;
    return n;
  }

  /* البحث: قيمة الحركة من ناحية اللاعب اللي بدأ البحث.
     النسخة القديمة كانت بتخلّي الخصم في العمق بيجرّي ورا مصلحتي أنا (maximize في الدورين)،
     فكل ما العمق يزيد اللعب يسوء — ده اللي خلّى «خبير» أضعف من «متوسط» في القياس. */
  function gainOf(res, st) {
    return (res.taken && res.taken.length ? 0.4 : -0.6) + (res.basra ? (st.rules ? st.rules.BASRA : 10) * 0.5 : 0);
  }

  function valueFor(E, st, me, toMove, depth) {
    var legal = E.legal(st, toMove);
    if (!legal.length) return evaluate(st, me);
    var best = toMove === me ? -Infinity : Infinity;
    for (var i = 0; i < legal.length; i++) {
      var sim = clone(st);
      var res = E.play(sim, toMove, legal[i]);
      if (!res) continue;
      var v = (depth > 1 && !sim.over) ? valueFor(E, sim, me, toMove === 0 ? 1 : 0, depth - 1) : evaluate(sim, me);
      v += toMove === me ? gainOf(res, st) : -gainOf(res, st);
      if (toMove === me) { if (v > best) best = v; } else if (v < best) best = v;
    }
    if (best === Infinity || best === -Infinity) return evaluate(st, me);
    return best;
  }

  function search(E, st, seat, depth) {
    var legal = E.legal(st, seat);
    if (!legal.length) return -1;
    var bestIdx = legal[0], bestVal = -Infinity;
    for (var i = 0; i < legal.length; i++) {
      var sim = clone(st);
      var res = E.play(sim, seat, legal[i]);
      if (!res) continue;
      var v = (depth > 1 && !sim.over) ? valueFor(E, sim, seat, seat === 0 ? 1 : 0, depth - 1) : evaluate(sim, seat);
      v += gainOf(res, st);
      if (v > bestVal) { bestVal = v; bestIdx = legal[i]; }
    }
    return bestIdx;
  }

  /* ثلاثة مستويات: العمق هو الفرق الحقيقي، والضوضاء بتخلي الأضعف بيغلط زي اللاعب الجديد */
  var LEVELS = [
    { id: 1, name: "مبتدئ", depth: 1, noise: 0.30 },
    { id: 2, name: "متوسط", depth: 2, noise: 0.10 },
    { id: 3, name: "خبير", depth: 3, noise: 0 }
  ];

  function choose(E, st, seat, level) {
    var cfg = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, ((level | 0) || 2) - 1))];
    var legal = E.legal(st, seat);
    if (!legal.length) return -1;
    if (cfg.noise > 0 && Math.random() < cfg.noise) return legal[Math.floor(Math.random() * legal.length)];
    return search(E, st, seat, cfg.depth);
  }

  return { choose: choose, evaluate: evaluate, LEVELS: LEVELS };
});
