/* طاولة — طاولة زهر: محرك كامل، خصم، وواجهة. */
(function () {
  "use strict";

  var T = window.TAULA;
  var num = T.num;
  var TARGET = 5;

  /* display columns: top row = 13..18 then 19..24, bottom row = 12..7 then 6..1 */
  var POINTS = [];
  (function () {
    var i;
    for (i = 0; i < 6; i++) POINTS.push({ p: 13 + i, row: 1, col: 1 + i });
    for (i = 0; i < 6; i++) POINTS.push({ p: 19 + i, row: 1, col: 8 + i });
    for (i = 0; i < 6; i++) POINTS.push({ p: 12 - i, row: 2, col: 1 + i });
    for (i = 0; i < 6; i++) POINTS.push({ p: 6 - i, row: 2, col: 8 + i });
  })();

  var S = null;
  var sel = null;
  var timers = [];
  var wired = false;

  function $(id) { return document.getElementById(id); }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  /* ---------------- state ---------------- */
  function blankState(keepScore) {
    var pts = new Array(25);
    for (var i = 0; i < 25; i++) pts[i] = 0;
    pts[24] = 2; pts[13] = 5; pts[8] = 3; pts[6] = 5;
    pts[1] = -2; pts[12] = -5; pts[17] = -3; pts[19] = -5;
    return {
      pts: pts, bar: { w: 0, b: 0 }, off: { w: 0, b: 0 },
      turn: "w", dice: [], rolled: null, phase: "roll", token: 1,
      cube: 1, cubeOwner: null, offer: null, crawford: false, crawfordDone: false,
      scoreMe: keepScore ? keepScore.scoreMe : 0,
      scoreAi: keepScore ? keepScore.scoreAi : 0,
      moves: 0, msg: "", lastTo: null, lastFrom: null, lastMover: null,
      mode: (T.mode ? T.mode() : "ai")
    };
  }

  function clone(st) {
    return {
      pts: st.pts.slice(), bar: { w: st.bar.w, b: st.bar.b }, off: { w: st.off.w, b: st.off.b },
      turn: st.turn, dice: st.dice.slice(), rolled: st.rolled ? st.rolled.slice() : null,
      phase: st.phase, token: st.token, scoreMe: st.scoreMe, scoreAi: st.scoreAi, moves: st.moves, msg: st.msg, lastTo: st.lastTo, lastFrom: st.lastFrom, lastMover: st.lastMover,
      mode: st.mode || "ai"
    };
  }

  function mineSign(pl) { return pl === "w" ? 1 : -1; }
  function other(pl) { return pl === "w" ? "b" : "w"; }
  function friend() { return !!(S && S.mode === "friend"); }
  function sideName(pl) {
    if (friend()) return pl === "w" ? "الأبيض" : "الأسود";
    return pl === "w" ? "إنت" : "الكمبيوتر";
  }
  function myTurnNow() { return !!S && (S.turn === "w" || friend()); }
  function inHome(pl, p) { return pl === "w" ? (p >= 1 && p <= 6) : (p >= 19 && p <= 24); }

  /* ---------------- rules ---------------- */
  function canLand(st, pl, q) { return st.pts[q] * mineSign(pl) >= -1; }

  function canBearOff(st, pl) {
    if (st.bar[pl] > 0) return false;
    var sign = mineSign(pl);
    for (var p = 1; p <= 24; p++) {
      if (st.pts[p] * sign > 0 && !inHome(pl, p)) return false;
    }
    return true;
  }

  function bearLegal(st, pl, p, d) {
    var q;
    if (pl === "w") {
      if (p - d === 0) return true;
      if (p - d < 0) {
        for (q = p + 1; q <= 6; q++) if (st.pts[q] > 0) return false;
        return true;
      }
      return false;
    }
    if (p + d === 25) return true;
    if (p + d > 25) {
      for (q = 19; q < p; q++) if (st.pts[q] < 0) return false;
      return true;
    }
    return false;
  }

  function movesFor(st, pl, d) {
    var out = [], sign = mineSign(pl), p, dest;
    if (st.bar[pl] > 0) {
      var entry = pl === "w" ? 25 - d : d;
      if (canLand(st, pl, entry)) out.push({ from: "bar", to: entry, die: d });
      return out;
    }
    var bear = canBearOff(st, pl);
    for (p = 1; p <= 24; p++) {
      if (st.pts[p] * sign <= 0) continue;
      dest = pl === "w" ? p - d : p + d;
      if (dest >= 1 && dest <= 24) {
        if (canLand(st, pl, dest)) out.push({ from: p, to: dest, die: d });
      } else if (bear && bearLegal(st, pl, p, d)) {
        out.push({ from: p, to: "off", die: d });
      }
    }
    return out;
  }

  function applyMove(st, pl, mv) {
    var sign = mineSign(pl), opp = other(pl);
    if (mv.from === "bar") st.bar[pl]--;
    else st.pts[mv.from] -= sign;
    if (mv.to === "off") { st.off[pl]++; return; }
    if (st.pts[mv.to] === -sign) { st.pts[mv.to] = 0; st.bar[opp]++; }
    st.pts[mv.to] += sign;
  }

  function anyMove(st, pl) {
    for (var i = 0; i < st.dice.length; i++) if (movesFor(st, pl, st.dice[i]).length) return true;
    return false;
  }

  function boardSig(st) {
    var s = st.bar.w + ":" + st.bar.b + ":" + st.off.w + ":" + st.off.b + "|";
    for (var p = 1; p <= 24; p++) s += st.pts[p] + ",";
    return s;
  }

  /* every distinct position reachable with the remaining dice, keeping the longest plays */
  function sequences(st, pl) {
    var results = [], seen = {}, nodes = 0;
    function rec(cur, dice, moves) {
      if (nodes++ > 24000) { results.push({ st: cur, moves: moves }); return; }
      var key = boardSig(cur) + "#" + dice.slice().sort().join("");
      if (seen[key]) return;
      seen[key] = 1;
      var used = {}, any = false;
      for (var i = 0; i < dice.length; i++) {
        if (used[dice[i]]) continue;
        used[dice[i]] = 1;
        var list = movesFor(cur, pl, dice[i]);
        for (var j = 0; j < list.length; j++) {
          any = true;
          var ns = clone(cur);
          applyMove(ns, pl, list[j]);
          var nd = dice.slice(0, i).concat(dice.slice(i + 1));
          rec(ns, nd, moves.concat([list[j]]));
        }
      }
      if (!any) results.push({ st: cur, moves: moves });
    }
    rec(clone(st), st.dice.slice(), []);
    var max = 0;
    for (var k = 0; k < results.length; k++) if (results[k].moves.length > max) max = results[k].moves.length;
    var best = results.filter(function (r) { return r.moves.length === max; });
    if (max === 1 && st.dice.length === 2 && st.dice[0] !== st.dice[1]) {
      var hi = Math.max(st.dice[0], st.dice[1]);
      var withHi = best.filter(function (r) { return r.moves[0].die === hi; });
      if (withHi.length) best = withHi;
    }
    return best;
  }

  /* الكمبيوتر بيلعب بنظرة لنقلة الخصم اللي بعدها: بياخد أحسن ٦ نقلات بتقييمه،
     وبعدين يشوف أسوأ حاجة ممكنة تحصل له من زهرة واحدة للخصم، ويلعب اللي
     أسوأ احتمال فيها أحسن. القياس على ١٢٠٠ ماتش: ده بيكسب التقييم الثابت
     بحوالي ٤٪، ونظرة أعمق (تسلسل كامل للخصم) بتخسر — بتبقى متحفظة زيادة. */
  var LOOK_TOP = 6;

  function worstReply(after, pl) {
    var opp = other(pl), worst = null;
    for (var d = 1; d <= 6; d++) {
      var list = movesFor(after, opp, d);
      for (var i = 0; i < list.length; i++) {
        var ns = clone(after);
        applyMove(ns, opp, list[i]);
        var v = evaluate(ns, pl);
        if (worst === null || v < worst) worst = v;
      }
    }
    return worst;
  }

  function bestPlay(st, pl) {
    var opts = sequences(st, pl);
    if (!opts.length) return null;
    var scored = [];
    for (var i = 0; i < opts.length; i++) scored.push({ o: opts[i], v: evaluate(opts[i].st, pl) });
    scored.sort(function (a, b) { return b.v - a.v; });
    var cands = scored.slice(0, LOOK_TOP);
    var best = null, bv = -Infinity;
    for (var k = 0; k < cands.length; k++) {
      var w = worstReply(cands[k].o.st, pl);
      if (w === null) w = cands[k].v;
      if (w > bv) { bv = w; best = cands[k].o; }
    }
    if (!best) best = opts[0];
    return { sc: bv, moves: best.moves, st: best.st };
  }

  /* ---------------- evaluation ---------------- */
  function pipCount(st, pl) {
    var s = 0, sign = mineSign(pl);
    for (var p = 1; p <= 24; p++) {
      var c = st.pts[p] * sign;
      if (c > 0) s += c * (pl === "w" ? p : 25 - p);
    }
    return s + st.bar[pl] * 25;
  }

  function hitters(st, pl, p) {
    /* how many checkers of pl can hit a blot on point p with one die */
    var n = 0, sign = mineSign(pl);
    for (var q = 1; q <= 24; q++) {
      if (st.pts[q] * sign <= 0) continue;
      var d = pl === "w" ? q - p : p - q;
      if (d >= 1 && d <= 6) n++;
    }
    if (st.bar[pl] > 0) n += 0.5;
    return n;
  }

  function evaluate(st, pl) {
    var sign = mineSign(pl), opp = other(pl), s = 0, p, c, i;
    s -= pipCount(st, pl) * 1.2;
    s += st.off[pl] * 20;
    s += st.bar[opp] * 22;
    s -= st.bar[pl] * 6;

    var homeLo = pl === "w" ? 1 : 19, homeHi = pl === "w" ? 6 : 24;
    var made = 0, prevMade = false;
    for (p = 1; p <= 24; p++) {
      c = st.pts[p] * sign;
      if (c > 0) {
        var home = (p >= homeLo && p <= homeHi);
        if (c === 1) {
          var h = hitters(st, opp, p);
          if (h > 0) {
            var risk = h * (home ? 4.2 : 6.4);
            if (p <= 6 || p >= 19) risk *= 0.85;
            s -= risk;
          } else s += 1.4;
        } else {
          made++;
          s += 5 + (home ? 5 : 0);
          if (c === 2) s += 1.2;
          if (c > 5) s -= (c - 5) * 4.5;
          if (pl === "w" && p === 5) s += 7;
          if (pl === "b" && p === 20) s += 7;
          if (pl === "w" && p === 4) s += 3;
          if (pl === "b" && p === 21) s += 3;
          if (prevMade) s += 4;
          prevMade = true;
          continue;
        }
        /* opponent home board liability */
        if (pl === "w" && p >= 19) s -= 1.6;
        if (pl === "b" && p <= 6) s -= 1.6;
      } else {
        prevMade = false;
      }
    }
    /* opponent entry pressure when we hold their home board */
    if (st.bar[opp] > 0) {
      var closed = 0;
      for (p = homeLo; p <= homeHi; p++) if (st.pts[p] * sign >= 2) closed++;
      s += closed * 3.2;
    }
    /* race: when clearly ahead, blots matter less, made points less */
    var myPip = pipCount(st, pl), opPip = pipCount(st, opp);
    if (myPip < opPip - 30) {
      s += st.off[pl] * 8;
      s += (opPip - myPip) * 0.35;
    }
    return s;
  }

  /* ---------------- turn flow ---------------- */
  function setMsg(m) { if (!S) return; S.msg = m; var el = $("bMsg"); if (el) el.textContent = m; }

  function save() {
    if (!S) return;
    if (S.phase === "over") { T.state.bg.saved = null; T.save(); return; }
    var copy = {};
    for (var k in S) if (k !== "history") copy[k] = S[k];
    T.state.bg.saved = copy;
    T.save();
  }

  function newGame(keep) {
    clearTimers();
    closeWarn = { w: false, b: false };
    sel = null;
    var prevDone = keep && S ? !!S.crawfordDone : false;
    var pf = prefs();
    S = blankState(keep ? { scoreMe: S.scoreMe, scoreAi: S.scoreAi } : null);
    S.target = keep && S.target ? S.target : pf.target;
    if (!keep) {
      /* بدايات متلعوبة: من غير ما تغيّر قواعد اللعبة، بس من موضع مختلف */
      if (pf.start === "behind") { S.scoreMe = 0; S.scoreAi = Math.max(0, S.target - 1); }
      else if (pf.start === "bar") {
        var moved = 0;
        for (var q = 24; q >= 1 && moved < 2; q--) {
          while (S.pts[q] > 0 && moved < 2) { S.pts[q]--; S.bar.w++; moved++; }
        }
      }
    }
    /* قاعدة كروفورد: اللعبة اللي بعد ما حد يوصل لنقطة الماتش ناقص واحد
       بتتلعب من غير مكعب، ومرة واحدة بس في الماتش. */
    S.crawfordDone = prevDone;
    S.crawford = (S.scoreMe === tgt() - 1 || S.scoreAi === tgt() - 1) && !prevDone;
    if (S.crawford) S.crawfordDone = true;
    S.phase = "roll";
    save();
    render();
    setMsg(friend() ? "الأبيض يبدأ، ارمي الزهر."
      : (S.bar.w > 0 ? "معاك " + num(S.bar.w) + " على البار — لازم تدخلهم الأول." : "دورك، ارمي الزهر."));
  }

  function rollDice(pl) {
    var d1 = 1 + Math.floor(Math.random() * 6);
    var d2 = 1 + Math.floor(Math.random() * 6);
    S.rolled = [d1, d2];
    S.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    S.phase = "move";
    sel = null;
    T.sfx("dice");
    render();
    tumble(S.token);
    if (!anyMove(S, pl)) {
      setMsg(friend() ? sideName(pl) + " مفيش عنده حركة بالزهر ده." : (pl === "w" ? "الزهر ده مفيش بيه حركة، الدور بيروح للكمبيوتر." : "الكمبيوتر مفيش عنده حركة."));
      var tok = S.token;
      later(function () { if (S && S.token === tok) endTurn(); }, 1200);
      return false;
    }
    return true;
  }

  function endTurn() {
    clearTimers();
    if (!S || S.phase === "over") return;
    sel = null;
    S.history = [];
    S.dice = [];
    S.rolled = null;
    S.phase = "roll";
    S.turn = other(S.turn);
    S.token = (S.token || 0) + 1;
    save();
    render();
    if (friend()) setMsg(sideName(S.turn) + "، ارمي الزهر.");
    else if (S.turn === "w") setMsg(S.bar.w > 0 ? "معاك " + num(S.bar.w) + " على البار — لازم تدخلهم الأول." : "دورك، ارمي الزهر.");
    else { setMsg("الكمبيوتر بيلعب…"); later(aiTurn, 620); }
  }

  function humanRoll() {
    if (rolling) return;
    if (!S || !myTurnNow() || S.phase !== "roll") return;
    T.sfx("tap");
    rollDice(S.turn);
    render();
  }

  function doMove(mv) {
    S.history = S.history || [];
    S.history.push({ st: clone(S), sel: sel });
    var mover = S.turn;
    var wasHit = mv.to !== "off" && S.pts[mv.to] === -mineSign(mover);
    applyMove(S, mover, mv);
    var i = S.dice.indexOf(mv.die);
    if (i >= 0) S.dice.splice(i, 1);
    S.lastTo = mv.to;
    S.lastFrom = mv.from;
    S.lastMover = mover;
    S.moves++;
    T.sfx(mv.to === "off" ? "good" : (wasHit || mv.hit ? "hit" : "place"));
    if (wasHit) T.toast(friend() ? sideName(mover) + " قتل حجر " + sideName(other(mover)) : (mover === "w" ? "قتلته! حجره رجع للبار" : "قتلك — حجرك في البار"));
    sel = null;
    if (S.off[S.turn] >= 15) { finish(); return; }
    save(); render();
  }

  /* one place decides what happens after a move, so a timer can never both
     end the turn and keep playing the same dice */
  function afterHumanMove() {
    if (!S || S.phase === "over") return;
    if (!anyMove(S, S.turn)) {
      setMsg("مفيش حركة بالزهر اللي فاضل.");
      var tok = S.token;
      later(function () { if (S && S.token === tok) endTurn(); }, 900);
    }
  }

  function humanTapPoint(p) {
    if (rolling) return;
    if (!S || !myTurnNow() || S.phase !== "move") return;
    var sign = mineSign(S.turn);
    if (sel === null) {
      if (S.pts[p] * sign > 0) { sel = { from: p }; T.sfx("tick"); render(); }
      return;
    }
    if (sel.from === p) { sel = null; T.sfx("tap"); render(); return; }
    var mv = pickMove(sel.from, p);
    if (mv) { doMove(mv); afterHumanMove(); return; }
    if (S.pts[p] * sign > 0) { sel = { from: p }; T.sfx("tick"); render(); return; }
    T.sfx("bad");
  }

  function pickMove(from, to) {
    var best = null;
    for (var i = 0; i < S.dice.length; i++) {
      var list = movesFor(S, "w", S.dice[i]);
      for (var j = 0; j < list.length; j++) {
        if (list[j].from === from && list[j].to === to) {
          var cand = list[j];
          var trial = clone(S);
          applyMove(trial, "w", cand);
          var rest = S.dice.slice(0, i).concat(S.dice.slice(i + 1));
          trial.dice = rest;
          var ok = !anyMove(trial, "w");
          if (!best) best = { mv: cand, ok: ok };
          else if (ok && !best.ok) best = { mv: cand, ok: ok };
          else if (ok === best.ok && cand.die > best.mv.die) best = { mv: cand, ok: ok };
        }
      }
    }
    return best ? best.mv : null;
  }

  function humanBar() {
    if (!S || !myTurnNow() || S.phase !== "move") return;
    if (S.bar[S.turn] <= 0) return;
    sel = { from: "bar" };
    T.sfx("tick");
    render();
  }

  function humanOff() {
    if (!S || !myTurnNow() || S.phase !== "move" || !sel) return;
    var mv = pickMove(sel.from, "off");
    if (mv) { doMove(mv); afterHumanMove(); }
    else T.sfx("bad");
  }

  function undo() {
    if (!S || !myTurnNow() || S.phase !== "move" || !S.history || !S.history.length) {
      T.toast("مفيش حركة ترجعها");
      return;
    }
    var h = S.history.pop();
    var diceLeft = S.dice;
    var keepTok = S.token;
    S = h.st;
    S.token = keepTok;
    S.history = S.history || [];
    S.dice = diceLeft;
    sel = null;
    T.sfx("tap");
    save(); render();
    setMsg("رجّعت الحركة.");
  }

  /* ---------------- المكعب ----------------
     المكعب من قواعد الطاولة نفسها: بيبدأ في النص بقيمة ١، وأي لاعب يقدر يضاعف
     قبل ما يرمي الزهر لو المكعب في النص أو معاه. الخصم ياخد (القيمة تتضاعف
     والمكعب يبقى مع اللي أخده) أو يسيب (اللي ضاعف بياخد قيمة المكعب الحالية). */
  function cubeVal() { return S && S.cube ? S.cube : 1; }

  function tgt() { return (S && S.target) || TARGET; }

  function prefs() {
    var p = (T.state.bg && T.state.bg.prefs) || {};
    return {
      target: p.target === 10 ? 10 : 5,
      start: p.start === "bar" || p.start === "behind" ? p.start : "normal"
    };
  }

  function canDouble(pl) {
    return !!S && S.phase === "roll" && !S.offer && !S.crawford && S.turn === pl &&
      (S.cubeOwner === null || S.cubeOwner === pl);
  }

  function cubeWho() {
    if (!S || !S.cubeOwner) return "في النص";
    if (friend()) return sideName(S.cubeOwner);
    return S.cubeOwner === "w" ? "معاك" : "مع الكمبيوتر";
  }

  function offerDouble(pl) {
    if (!canDouble(pl)) return;
    S.offer = pl;
    S.msg = (friend() ? sideName(pl) : (pl === "w" ? "إنت" : "الكمبيوتر")) + " ضاعف — المكعب " + num(cubeVal() * 2) + " نقط.";
    save(); render();
    if (pl === "b" && !friend()) {
      T.overlay({
        title: "الكمبيوتر ضاعف",
        sub: "المكعب بقى " + num(cubeVal() * 2) + " نقط. تاخده ولا تسيب؟",
        stats: [{ k: "المكعب", v: num(cubeVal()) + " → " + num(cubeVal() * 2) }, { k: "النتيجة", v: num(S.scoreMe) + " - " + num(S.scoreAi) }],
        actions: [
          { label: "آخده", cls: "btn-primary", fn: function () { takeCube("w"); } },
          { label: "أسيبها", cls: "btn-ghost", fn: function () { dropCube("w"); } }
        ]
      });
    } else if (pl === "w" && !friend()) {
      later(function () { aiAnswerCube(); }, 700);
    }
  }

  function takeCube(pl) {
    if (!S || !S.offer) return;
    S.cube = cubeVal() * 2;
    S.cubeOwner = pl;
    S.offer = null;
    S.msg = (friend() ? sideName(pl) : (pl === "w" ? "إنت" : "الكمبيوتر")) + " أخد — المكعب " + num(S.cube) + " نقط.";
    T.sfx("tap");
    save(); render();
    if (S.turn === "b" && !friend()) later(aiTurn, 520);
  }

  function dropCube(pl) {
    if (!S || !S.offer) return;
    var by = S.offer;
    S.offer = null;
    finish({ drop: true, winner: by });
  }

  function finish(opt) {
    clearTimers();
    var drop = !!(opt && opt.drop);
    var winner = drop ? opt.winner : (S.off.w >= 15 ? "w" : "b");
    var loser = other(winner);
    var kind = 1, label = drop ? "انسحاب" : "لعبة عادية";
    if (!drop && S.off[loser] === 0) {
      kind = 2; label = "جيم";
      for (var p = 1; p <= 24; p++) {
        var c = S.pts[p] * mineSign(loser);
        if (c > 0 && inHome(winner, p)) { kind = 3; label = "باك جيم"; break; }
      }
      if (S.bar[loser] > 0) { kind = 3; label = "باك جيم"; }
    }
    S.phase = "over";
    var mult = drop ? cubeVal() : (S.cube || 1);
    var pts = kind * mult;
    if (winner === "w") S.scoreMe += pts; else S.scoreAi += pts;

    var rec = T.state.bg;
    if (winner === "w") rec.won++; else rec.lost++;
    if (kind > 1) rec.gammons++;
    T.state.bg.saved = null;

    var matchOver = S.scoreMe >= tgt() || S.scoreAi >= tgt();
    if (matchOver && winner === "w") { rec.matchWon = (rec.matchWon || 0) + 1; if (T.tierWin) T.tierWin("bg"); }
    if (matchOver && winner === "b") rec.matchLost = (rec.matchLost || 0) + 1;
    T.save();
    T.renderMenu();
    render();

    T.sfx(winner === "w" ? "win" : "lose");
    var stats = [
      { k: sideName("w"), v: num(S.scoreMe) },
      { k: sideName("b"), v: num(S.scoreAi) }
    ];
    var sub = label + (kind > 1 ? " (" + num(kind) + " نقط)" : "") + (mult > 1 ? " · المكعب ×" + num(mult) : "") + " · النتيجة " + num(S.scoreMe) + " - " + num(S.scoreAi) + ".";
    if (matchOver) {
      T.overlay({
        title: friend() ? sideName(winner) + " كسب الماتش" : (winner === "w" ? "كسبت الماتش" : "الكمبيوتر كسب الماتش"),
        sub: sub,
        stats: stats,
        actions: [
          { label: "ماتش جديد", cls: "btn-primary", fn: function () { newGame(false); } },
          { label: "الطاولة", cls: "btn-ghost", fn: T.goMenu }
        ]
      });
    } else {
      T.overlay({
        title: friend() ? sideName(winner) + " كسب اللعبة" : (winner === "w" ? "كسبت اللعبة" : "الكمبيوتر كسب اللعبة"),
        sub: sub,
        stats: stats,
        actions: [
          { label: "اللعبة اللي بعدها", cls: "btn-primary", fn: function () { newGame(true); } },
          { label: "الطاولة", cls: "btn-ghost", fn: T.goMenu }
        ]
      });
    }
  }

  /* ---------------- computer ---------------- */
  /* تقدير فرصة الفوز بسرعة: بنلعب من الموضع ده ماتشات عشوائية
     ونشوف الكمبيوتر كسب كام. ده مش حل مثالي، ده تقدير رخيص للمكعب. */
  function randDie() { return 1 + Math.floor(Math.random() * 6); }

  function playoutFrom(st0, me) {
    var st = clone(st0);
    st.dice = [];
    for (var t = 0; t < 400; t++) {
      var pl = st.turn;
      var a = randDie(), b = randDie();
      st.dice = a === b ? [a, a, a, a] : [a, b];
      var guard = 0;
      while (st.dice.length && guard++ < 8) {
        var moved = false;
        for (var i = 0; i < st.dice.length; i++) {
          var list = movesFor(st, pl, st.dice[i]);
          if (!list.length) continue;
          var mv = list[Math.floor(Math.random() * list.length)];
          applyMove(st, pl, mv);
          st.dice.splice(i, 1);
          moved = true;
          break;
        }
        if (!moved) break;
      }
      if (st.off.w >= 15) return "w";
      if (st.off.b >= 15) return "b";
      st.turn = other(pl);
    }
    return null;
  }

  function winChance(me, n) {
    var w = 0, played = 0;
    for (var i = 0; i < n; i++) {
      var r = playoutFrom(S, me);
      if (!r) continue;
      played++;
      if (r === me) w++;
    }
    return played ? w / played : 0.5;
  }

  function aiAnswerCube() {
    if (!S || !S.offer || S.offer !== "w") return;
    var p = winChance("b", 80);
    if (p >= 0.25) takeCube("b");
    else dropCube("b");
  }

  function aiTurn() {
    if (friend()) return;
    if (!S || S.turn !== "b" || S.phase === "over") return;
    var tok = S.token;
    if (S.phase === "roll") {
      if (canDouble("b") && winChance("b", 60) >= 0.62) { offerDouble("b"); return; }
      if (!rollDice("b")) return;
      later(function () { if (S && S.token === tok && S.phase !== "over") aiPlay(tok); }, 430);
      return;
    }
    aiPlay(tok);
  }


  /* الدرجة الأولى والتانية: بيلعب من أحسن ٣ حركات بس مش دايماً الأحسن. */
  function aiPlayPick() {
    var opts = sequences(S, "b");
    if (!opts.length) return null;
    var t = (T.tier ? T.tier("bg") : 1);
    var soft = t <= 1 ? 0.55 : (t === 2 ? 0.35 : 0);
    if (soft && opts.length > 1 && Math.random() < soft) {
      var scored = opts.map(function (o) { return { o: o, v: evaluate(o.st, "b") }; });
      scored.sort(function (a, b) { return b.v - a.v; });
      var top = Math.min(3, scored.length - 1);
      var k = 1 + Math.floor(Math.random() * top);
      return scored[k].o;
    }
    return bestPlay(S, "b");
  }

  function aiPlay(tok) {
    if (!S || S.token !== tok || S.phase === "over") return;
    var play = aiPlayPick();
    if (!play || !play.moves.length) {
      later(function () { if (S && S.token === tok) endTurn(); }, 800);
      return;
    }
    stepAi(play.moves, 0, tok);
  }

  function stepAi(moves, i, tok) {
    if (!S || S.phase === "over" || S.token !== tok) return;
    if (i >= moves.length || !anyMove(S, "b")) {
      later(function () { if (S && S.token === tok) endTurn(); }, 620);
      return;
    }
    var mv = moves[i];
    var legal = false;
    if (S.dice.indexOf(mv.die) >= 0) {
      var list = movesFor(S, "b", mv.die);
      for (var k = 0; k < list.length; k++) {
        if (list[k].from === mv.from && list[k].to === mv.to) { legal = true; break; }
      }
    }
    if (!legal) {
      later(function () { if (S && S.token === tok) endTurn(); }, 300);
      return;
    }
    doMove(mv);
    if (S.phase === "over") return;
    later(function () { stepAi(moves, i + 1, tok); }, 430);
  }

  /* ---------------- rendering ---------------- */
  function checkerEl(pl, n) {
    var d = document.createElement("span");
    d.className = "bg-ck " + (pl === "w" ? "is-w" : "is-b");
    if (n && n > 1) {
      var s = document.createElement("span");
      s.className = "bg-ck-n";
      s.textContent = num(n);
      d.appendChild(s);
    }
    return d;
  }

  function render() {
    if (!S) return;
    var cb = $("bCubeV");
    if (cb) cb.textContent = S.crawford ? "كروفورد — من غير مكعب" : ("المكعب " + num(cubeVal()) + " · " + cubeWho());
    var db = $("bDouble");
    if (db) {
      var canD = S.phase === "roll" && !S.offer && (friend() ? true : S.turn === "w") && canDouble(S.turn);
      db.hidden = !canD;
      db.textContent = "ضاعف لـ" + num(cubeVal() * 2);
    }
    $("bScoreMe").textContent = num(S.scoreMe) + " / " + num(tgt());
    $("bScoreAi").textContent = num(S.scoreAi) + " / " + num(tgt());
    $("bPipMe").textContent = "خرج " + num(S.off.w) + "/" + num(15);
    $("bPipAi").textContent = "خرج " + num(S.off.b) + "/" + num(15);
    var meChip = $("bPipMe").closest(".bchip"), aiChip = $("bPipAi").closest(".bchip");
    if (friend()) {
      var mk = $("bMatchK");
      if (mk) mk.textContent = "دور " + sideName(S.turn);
      if (meChip) meChip.classList.toggle("is-turn", S.turn === "w");
      if (aiChip) aiChip.classList.toggle("is-turn", S.turn === "b");
    } else {
      if (meChip) meChip.classList.remove("is-turn");
      if (aiChip) aiChip.classList.remove("is-turn");
      var mk2 = $("bMatchK");
      if (mk2) {
        var lbl = "الماتش " + num(tgt()) + " نقط";
        if (mk2.textContent !== lbl) mk2.textContent = lbl;
      }
    }
    if (meChip) meChip.classList.toggle("is-close", S.off.w === 14);
    if (aiChip) aiChip.classList.toggle("is-close", S.off.b === 14);
    if (S.off.w === 14 && !closeWarn.w) { closeWarn.w = true; T.toast("آخر حجر ليك — قرّبت تخلص!"); }
    if (S.off.b === 14 && !closeWarn.b) { closeWarn.b = true; T.toast("الكمبيوتر فضله حجر واحد"); }

    var kMe = $("bScoreMeK"), kAi = $("bScoreAiK");
    if (kMe) kMe.textContent = sideName("w");
    if (kAi) kAi.textContent = sideName("b");
    var board = $("bBoard");
    var canAct = myTurnNow() && S.phase === "move";
    var dests = {};
    if (canAct && sel) {
      for (var i = 0; i < S.dice.length; i++) {
        var list = movesFor(S, S.turn, S.dice[i]);
        for (var j = 0; j < list.length; j++) {
          if (list[j].from === sel.from) dests[list[j].to] = true;
        }
      }
    }
    var srcs = {};
    if (canAct && !sel) {
      for (var k = 0; k < S.dice.length; k++) {
        var l2 = movesFor(S, S.turn, S.dice[k]);
        for (var m = 0; m < l2.length; m++) srcs[l2[m].from] = true;
      }
    }

    board.innerHTML = "";

    POINTS.forEach(function (spec) {
      var p = spec.p;
      var cell = document.createElement("div");
      cell.className = "bg-pt " + (spec.col % 2 ? "is-a" : "is-b") + (spec.row === 1 ? " is-top" : " is-bot");
      cell.style.gridRow = String(spec.row);
      cell.style.gridColumn = String(spec.col);
      cell.setAttribute("data-p", String(p));

      var tri = document.createElement("span");
      tri.className = "bg-tri";
      cell.appendChild(tri);

      var stack = document.createElement("div");
      stack.className = "bg-stack";
      var c = S.pts[p];
      var count = Math.abs(c);
      var owner = c > 0 ? "w" : c < 0 ? "b" : null;
      for (var n = 0; n < count; n++) stack.appendChild(checkerEl(owner, n === count - 1 ? count : 0));
      cell.appendChild(stack);

      if (dests[p]) cell.classList.add("is-dest");
      if (dests[p] === true && S.pts[p] * mineSign(S.turn) === -1) cell.classList.add("is-hit");
      if (srcs[p]) cell.classList.add("is-src");
      if (sel && sel.from === p) cell.classList.add("is-sel");
      if (S.lastTo === p) cell.classList.add("is-last");
      if (S.lastFrom === p) cell.classList.add("is-from");
      board.appendChild(cell);
    });

    /* bar */
    var bar = document.createElement("div");
    bar.className = "bg-bar";
    ["b", "w"].forEach(function (pl) {
      var cell = document.createElement("div");
      cell.className = "bg-barcell bg-barcell--" + pl;
      cell.setAttribute("data-zone", "bar");
      cell.setAttribute("data-owner", pl);
      if (pl === S.turn && sel && sel.from === "bar") cell.classList.add("is-sel");
      if (pl === S.turn && srcs["bar"]) cell.classList.add("is-src");
      if (pl === S.turn && dests["bar"]) cell.classList.add("is-dest");
      if (S.lastFrom === "bar" && S.lastMover === pl) cell.classList.add("is-from");
      var stack = document.createElement("div");
      stack.className = "bg-stack";
      var cnt = S.bar[pl];
      /* البار شريط ضيق: حجر واحد وعليه العدد أوضح من كذا حجر صغير */
      if (cnt > 0) stack.appendChild(checkerEl(pl, cnt));
      cell.appendChild(stack);
      bar.appendChild(cell);
    });
    board.appendChild(bar);

    /* trays */
    ["b", "w"].forEach(function (pl) {
      var cell = document.createElement("div");
      cell.className = "bg-tray bg-tray--" + pl;
      cell.setAttribute("data-zone", "off");
      cell.setAttribute("data-owner", pl);
      if (pl === S.turn && dests["off"]) cell.classList.add("is-dest");
      var inner = document.createElement("span");
      inner.className = "bg-tray-n";
      /* صفر في خانة الخروج بيتقري كقطعة زيادة، فبنكتبه بس لما يبقى فيه حجر طالع فعلًا */
      inner.textContent = S.off[pl] > 0 ? num(S.off[pl]) : "";
      if (!S.off[pl]) cell.classList.add("is-empty");
      cell.appendChild(inner);
      board.appendChild(cell);
    });

    renderDice();
    sizeBoard();

    $("bRoll").disabled = !(myTurnNow() && S.phase === "roll");
    $("bUndo").disabled = !(myTurnNow() && S.phase === "move" && S.history && S.history.length);
    $("bMsg").textContent = S.msg || "";
  }

  function sizeBoard() {
    var b = $("bBoard");
    if (!b) return;
    var cell = b.querySelector(".bg-pt");
    if (!cell) return;
    var w = cell.getBoundingClientRect().width;
    var rowH = b.getBoundingClientRect().height / 2;
    if (w > 0) {
      /* الحجر بيملأ عرض النقطة، وبس صف ٥ حجار لازم يدخل في المثلث */
      var ck = Math.min(w * 1.15, rowH / 5.15);
      b.style.setProperty("--ck", Math.max(11, Math.round(ck)) + "px");
    }
    var barCell = b.querySelector(".bg-barcell");
    if (barCell) {
      var bw = barCell.getBoundingClientRect().width;
      if (bw > 0) b.style.setProperty("--ckbar", Math.max(9, Math.round(bw * 0.8)) + "px");
    }
  }

  function dieEl(v, dim) {
    var d = document.createElement("span");
    d.className = "bg-die" + (dim ? " is-used" : "") + (v ? "" : " is-idle");
    for (var i = 0; i < 9; i++) {
      var c = document.createElement("i");
      if (v && [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][v - 1].indexOf(i) >= 0) c.className = "on";
      d.appendChild(c);
    }
    return d;
  }

  var rolling = false, rollTimer = null, closeWarn = { w: false, b: false };

  function tumble(tok) {
    rolling = true;
    var frames = 0;
    clearTimeout(rollTimer);
    (function tick() {
      if (!S || S.token !== tok || frames >= 5) {
        rolling = false;
        if (S) { $("bDice").classList.remove("is-rolling"); renderDice(); }
        T.sfx("clack");
        return;
      }
      frames++;
      renderDice();
      rollTimer = setTimeout(tick, 62);
    })();
  }

  function renderDice() {
    var box = $("bDice");
    box.innerHTML = "";
    box.classList.toggle("is-rolling", !!rolling);
    if (rolling) {
      box.appendChild(dieEl(1 + Math.floor(Math.random() * 6), false));
      box.appendChild(dieEl(1 + Math.floor(Math.random() * 6), false));
      return;
    }
    if (S.phase === "roll") {
      box.classList.add("is-empty");
      return;
    }
    box.classList.remove("is-empty");
    var shown = S.rolled ? S.rolled.slice() : [];
    var remaining = S.dice.slice();
    shown.forEach(function (v) {
      var idx = remaining.indexOf(v);
      if (idx >= 0) { remaining.splice(idx, 1); box.appendChild(dieEl(v, false)); }
      else box.appendChild(dieEl(v, true));
    });
    if (S.rolled && S.rolled[0] === S.rolled[1]) {
      /* doubles: show the extra two moves */
      for (var i = 0; i < remaining.length; i++) box.appendChild(dieEl(remaining[i], false));
    }
    if (S.rolled && S.rolled[0] === S.rolled[1]) {
      var tag = document.createElement("span");
      tag.className = "bg-dice-tag";
      tag.textContent = "×٤";
      box.appendChild(tag);
    }
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    var board = $("bBoard");
    board.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-p],[data-zone]") : null;
      if (!el) return;
      if (el.getAttribute("data-zone") === "bar") {
        if (el.getAttribute("data-owner") === "w") humanBar();
        return;
      }
      if (el.getAttribute("data-zone") === "off") {
        if (el.getAttribute("data-owner") === "w") humanOff();
        return;
      }
      humanTapPoint(+el.getAttribute("data-p"));
    });

    $("bRoll").addEventListener("click", humanRoll);
    $("bDice").addEventListener("click", humanRoll);
    window.addEventListener("resize", function () { if (S) sizeBoard(); });
    window.addEventListener("orientationchange", function () { setTimeout(sizeBoard, 260); });
    var dbl = $("bDouble");
    if (dbl) dbl.addEventListener("click", function () { if (S && canDouble(S.turn)) offerDouble(S.turn); });
    $("bUndo").addEventListener("click", undo);
    $("bMenu").addEventListener("click", function () { T.sfx("tap"); T.goMenu(); });
  }

  function restore() {
    var saved = T.state.bg.saved;
    if (!saved || !saved.pts || !saved.pts.length) return false;
    if (saved.phase === "over") return false;
    S = saved;
    S.history = [];
    S.token = (S.token || 0) + 1;
    if (typeof S.phase !== "string") S.phase = "roll";
    if (!S.dice) S.dice = [];
    /* the stored message can be one turn old, so derive it from the real state */
    if (S.mode === "friend") {
      if (S.phase === "roll") S.msg = sideName(S.turn) + "، ارمي الزهر.";
      else if (!S.msg) S.msg = "دور " + sideName(S.turn) + ".";
    } else {
      if (S.phase === "roll") S.msg = S.turn === "w" ? "دورك، ارمي الزهر." : "الكمبيوتر بيلعب…";
      else if (!S.msg) S.msg = S.turn === "w" ? "دورك." : "الكمبيوتر بيلعب…";
    }
    sel = null;
    render();
    if (S.turn === "b" && !friend()) later(aiTurn, 800);
    return true;
  }

  if (location.hash === "#dev") {
    window.TAULA_BG_DEV = {
      get: function () { return S; },
      set: function (o) { if (!S || !o) return; for (var k in o) S[k] = o[k]; render(); },
      roll: humanRoll, move: doMove, ai: aiTurn, state: function () { return { off: S.off, turn: S.turn, phase: S.phase, dice: S.dice, lastFrom: S.lastFrom, lastMover: S.lastMover, pts: S.pts.slice() }; }
    };
  }

  T.register("bg", {
    open: function () {
      if (!wired) { wire(); wired = true; }
      clearTimers();
      if (!restore()) newGame(false);
    },
    pause: function () { clearTimers(); if (S && S.phase !== "over") save(); }
  });
})();
