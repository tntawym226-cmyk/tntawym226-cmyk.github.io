/* طاولة — دومينو: قواعد، خصم، وواجهة. */
(function () {
  "use strict";

  var T = window.TAULA;
  var num = T.num;

  var PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  var TARGET = 101;
  function target() { var t = T.tierTarget ? T.tierTarget("dom") : 0; return t || TARGET; }

  var S = null;          // live state
  var pending = null;    // {i: hand index, ends: ['L','R']}
  var busy = false;
  var timers = [];

  function $(id) { return document.getElementById(id); }

  var gateOn = false;

  function friend() { return !!(S && S.mode === "friend"); }
  function handOf(who) { return who === "me" ? S.hand : S.ai; }
  function nameOf(who) {
    if (friend()) return who === "me" ? "لاعب ١" : "لاعب ٢";
    return who === "me" ? "إنت" : "الكمبيوتر";
  }

  function showGate() {
    var g = $("dGate");
    if (!g || !S) return;
    gateOn = true;
    var n = $("dGateName");
    if (n) n.textContent = nameOf(S.turn);
    var sc = $("dGateScore");
    if (sc) sc.textContent = nameOf("me") + " " + num(S.scoreMe) + " · " + nameOf("ai") + " " + num(S.scoreAi);
    g.hidden = false;
    render();
    requestAnimationFrame(function () { g.classList.add("is-in"); });
  }

  function hideGate() {
    var g = $("dGate");
    if (!g) return;
    gateOn = false;
    g.classList.remove("is-in");
    setTimeout(function () { if (!gateOn) g.hidden = true; }, 170);
    render();
  }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  /* ---------------- engine ---------------- */
  function fullSet() {
    var out = [];
    for (var a = 0; a <= 6; a++) for (var b = a; b <= 6; b++) out.push([a, b]);
    return out;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function pipSum(hand) {
    var s = 0;
    for (var i = 0; i < hand.length; i++) s += hand[i][0] + hand[i][1];
    return s;
  }

  function isDouble(t) { return t[0] === t[1]; }

  function endsOf(tile) {
    if (!S.chain.length) return ["C"];
    var out = [];
    if (tile[0] === S.left || tile[1] === S.left) out.push("L");
    if (tile[0] === S.right || tile[1] === S.right) out.push("R");
    return out;
  }

  function playableIn(hand) {
    var out = [];
    for (var i = 0; i < hand.length; i++) if (endsOf(hand[i]).length) out.push(i);
    return out;
  }

  function bestDouble(hand) {
    var best = null;
    for (var i = 0; i < hand.length; i++) {
      if (isDouble(hand[i]) && (!best || hand[i][0] > best[0])) best = hand[i];
    }
    return best;
  }

  function highestTile(hand) {
    var best = hand[0];
    for (var i = 1; i < hand.length; i++) {
      var s = hand[i][0] + hand[i][1], bs = best[0] + best[1];
      if (s > bs || (s === bs && Math.max(hand[i][0], hand[i][1]) > Math.max(best[0], best[1]))) best = hand[i];
    }
    return best;
  }

  function layTile(tile, end) {
    if (!S.chain.length) {
      S.chain.push({ a: tile[0], b: tile[1] });
      S.left = tile[0]; S.right = tile[1];
      return;
    }
    var laid;
    if (end === "L") {
      laid = (tile[1] === S.left) ? { a: tile[0], b: tile[1] } : { a: tile[1], b: tile[0] };
      S.chain.unshift(laid);
      S.left = laid.a;
    } else {
      laid = (tile[0] === S.right) ? { a: tile[0], b: tile[1] } : { a: tile[1], b: tile[0] };
      S.chain.push(laid);
      S.right = laid.b;
    }
  }

  function removeAt(hand, i) { return hand.splice(i, 1)[0]; }

  function newRound(carry) {
    clearTimers();
    pending = null;
    busy = false;
    var set = shuffle(fullSet());
    var mine = set.slice(0, 7), theirs = set.slice(7, 14);
    var st = {
      hand: mine, ai: theirs, chain: [], left: null, right: null,
      turn: "me", phase: "start", scoreMe: carry ? carry.scoreMe : 0,
      scoreAi: carry ? carry.scoreAi : 0, round: carry ? carry.round : 1,
      starter: "me", mustOpen: null, passStreak: 0, passBy: null,
      mode: (T.mode ? T.mode() : "ai"),
      knownMissing: [], lastPlaced: null, msg: ""
    };
    S = st;
    var md = bestDouble(mine), ad = bestDouble(theirs);
    if (md || ad) {
      if (md && (!ad || md[0] >= ad[0])) { st.starter = "me"; st.mustOpen = md; }
      else { st.starter = "ai"; st.mustOpen = ad; }
    } else {
      var ht = highestTile(mine), at = highestTile(theirs);
      var hs = ht[0] + ht[1], as = at[0] + at[1];
      if (hs >= as) { st.starter = "me"; st.mustOpen = ht; }
      else { st.starter = "ai"; st.mustOpen = at; }
    }
    st.turn = st.starter;
    save();
    render();
    if (st.turn === "ai") {
      if (st.mode === "friend") showGate();
      else later(aiTurn, 700);
    } else if (st.starter === "me") {
      setMsg((friend() ? nameOf("me") + " يبدأ" : "إنت اللي بتبدأ") + ". حط " + nameTile(st.mustOpen) + " في النص.");
    }
  }

  function nameTile(t) { return num(t[0]) + "-" + num(t[1]); }

  function setMsg(m) { S.msg = m; var h = $("dHint"); if (h) h.textContent = m; }

  function save() {
    if (!S) return;
    T.state.dom.saved = serialize();
    T.save();
  }

  function serialize() {
    return {
      hand: S.hand, ai: S.ai, chain: S.chain, left: S.left, right: S.right,
      turn: S.turn, phase: S.phase, scoreMe: S.scoreMe, scoreAi: S.scoreAi,
      round: S.round, starter: S.starter, mustOpen: S.mustOpen,
      passStreak: S.passStreak, passBy: S.passBy, knownMissing: S.knownMissing,
      lastPlaced: S.lastPlaced, msg: S.msg, mode: S.mode
    };
  }

  /* ---------------- player moves ---------------- */
  function humanPlay(i, end) {
    if (!S || S.phase !== "play" && S.phase !== "start") return;
    if (S.turn !== "me" && !friend()) return;
    var tile = handOf(S.turn)[i];
    if (!tile) return;
    var ends = endsOf(tile);
    if (!ends.length) { T.sfx("bad"); T.toast("الحجر ده مش راكب على الأطراف"); return; }
    if (!S.chain.length) {
      if (S.mustOpen && (S.mustOpen[0] !== tile[0] || S.mustOpen[1] !== tile[1])) {
        T.sfx("bad"); T.toast("لازم تبدأ بـ " + nameTile(S.mustOpen)); return;
      }
      end = "C";
    }
    if (!end) {
      if (ends.length === 1) end = ends[0];
      else { pending = { i: i, ends: ends }; T.sfx("tick"); render(); setMsg("الحجر ينفع في الطرفين، دوس على الطرف اللي تحبه."); return; }
    }
    if (ends.indexOf(end) < 0) { T.sfx("bad"); return; }
    commit(i, end);
  }

  function commit(i, end) {
    pending = null;
    var who = S.turn;
    var tile = removeAt(handOf(who), i);
    layTile(tile, end);
    S.lastPlaced = (end === "L") ? 0 : S.chain.length - 1;
    S.passStreak = 0; S.passBy = null;
    S.phase = "play";
    T.sfx("place");
    if (!handOf(who).length) { endRound(who); return; }
    S.turn = who === "me" ? "ai" : "me";
    if (friend()) {
      setMsg("");
      save(); render(); showGate();
      return;
    }
    save(); render();
    setMsg("الكمبيوتر بيلعب…");
    later(aiTurn, 620);
  }

  function humanPass() {
    if (!S || S.phase !== "play") return;
    if (S.turn !== "me" && !friend()) return;
    if (playableIn(handOf(S.turn)).length) { T.toast("عندك حجر راكب، مش مسموح باص"); return; }
    T.sfx("tap");
    pass(S.turn);
  }

  function pass(who) {
    S.passStreak++;
    S.passBy = who;
    if (S.passStreak >= 2) { endRound("blocked"); return; }
    S.turn = who === "me" ? "ai" : "me";
    save(); render();
    if (S.turn === "ai") {
      if (friend()) { setMsg(""); showGate(); }
      else { setMsg("الكمبيوتر بيلعب…"); later(aiTurn, 620); }
    } else if (friend()) {
      setMsg("");
      showGate();
    } else {
      var pl = playableIn(S.hand);
      if (!pl.length) setMsg("مفيش حجر راكب عندك، دوس باص.");
      else setMsg("دورك.");
    }
  }

  function endRound(how) {
    S.phase = "roundOver";
    var mine = pipSum(S.hand), theirs = pipSum(S.ai);
    var winner = null, pts = 0, note = "";
    if (how === "me") { winner = "me"; pts = theirs; note = friend() ? nameOf("me") + " خلّص أحجاره." : "خلّصت أحجارك."; }
    else if (how === "ai") { winner = "ai"; pts = mine; note = friend() ? nameOf("ai") + " خلّص أحجاره." : "الكمبيوتر خلّص أحجاره."; }
    else {
      if (mine < theirs) { winner = "me"; pts = theirs; note = "الجولة اتقفلت، ونقط أحجارك أقل."; }
      else if (theirs < mine) { winner = "ai"; pts = mine; note = "الجولة اتقفلت، ونقط أحجاره أقل."; }
      else { winner = null; pts = 0; note = "الجولة اتقفلت ونقطكم متساوي."; }
    }
    if (winner === "me") S.scoreMe += pts;
    if (winner === "ai") S.scoreAi += pts;

    var done = S.scoreMe >= target() || S.scoreAi >= target();
    if (done) S.phase = "matchOver";

    var rec = T.state.dom;
    if (done) {
      if (S.scoreMe >= target()) { rec.won++; T.sfx("win"); if (T.tierWin) T.tierWin("dom"); }
      else { rec.lost++; T.sfx("lose"); }
      if (pts > rec.best) rec.best = pts;
      rec.saved = null;
      T.save();
    } else {
      if (pts > rec.best) rec.best = pts;
      save();
    }
    render();
    T.renderMenu();

    var stats = [
      { k: friend() ? nameOf("me") : "نقطك", v: num(S.scoreMe) },
      { k: "نقط الجولة", v: num(pts) },
      { k: friend() ? nameOf("ai") : "الكمبيوتر", v: num(S.scoreAi) }
    ];
    if (how === "blocked") {
      note += " نقط أحجارك " + num(mine) + " ونقط أحجاره " + num(theirs) + ".";
    }

    if (done) {
      var won = S.scoreMe >= target();
      T.overlay({
        title: friend() ? (won ? nameOf("me") + " كسب الماتش" : nameOf("ai") + " كسب الماتش") : (won ? "كسبت الماتش" : "الكمبيوتر كسب الماتش"),
        sub: note + " النتيجة النهائية " + num(S.scoreMe) + " - " + num(S.scoreAi) + ".",
        stats: stats,
        actions: [
          { label: "ماتش جديد", cls: "btn-primary", fn: function () { newRound(null); } },
          { label: "الطاولة", cls: "btn-ghost", fn: T.goMenu }
        ]
      });
    } else {
      T.overlay({
        title: friend()
          ? (winner === "me" ? nameOf("me") + " كسب الجولة" : winner === "ai" ? nameOf("ai") + " كسب الجولة" : "تعادل في الجولة")
          : (winner === "me" ? "كسبت الجولة" : winner === "ai" ? "الكمبيوتر كسب الجولة" : "تعادل في الجولة"),
        sub: note,
        stats: stats,
        actions: [
          { label: "الجولة اللي بعدها", cls: "btn-primary", fn: function () { nextRound(); } },
          { label: "الطاولة", cls: "btn-ghost", fn: T.goMenu }
        ]
      });
    }
  }

  function nextRound() {
    var carry = { scoreMe: S.scoreMe, scoreAi: S.scoreAi, round: S.round + 1 };
    newRound(carry);
  }

  /* ---------------- computer ---------------- */
  function unseenTiles() {
    var all = fullSet();
    var used = {};
    function key(t) { return Math.min(t[0], t[1]) + "-" + Math.max(t[0], t[1]); }
    S.hand.forEach(function (t) { used[key(t)] = 1; });
    S.ai.forEach(function (t) { used[key(t)] = 1; });
    S.chain.forEach(function (t) { used[key([t.a, t.b])] = 1; });
    return all.filter(function (t) { return !used[key(t)]; });
  }

  function countValue(tiles, v) {
    var c = 0;
    for (var i = 0; i < tiles.length; i++) if (tiles[i][0] === v || tiles[i][1] === v) c++;
    return c;
  }

  function aiChoose() {
    var idx = playableIn(S.ai);
    if (!idx.length) return null;
    if (!S.chain.length) {
      for (var k = 0; k < S.ai.length; k++) {
        if (S.ai[k][0] === S.mustOpen[0] && S.ai[k][1] === S.mustOpen[1]) return { i: k, end: "C" };
      }
      return { i: idx[0], end: "C" };
    }
    var unseen = unseenTiles();
    var best = null;
    for (var n = 0; n < idx.length; n++) {
      var i = idx[n], tile = S.ai[i], ends = endsOf(tile);
      for (var e = 0; e < ends.length; e++) {
        var sc = scoreMove(tile, ends[e], i, unseen);
        if (!best || sc > best.sc) best = { i: i, end: ends[e], sc: sc };
      }
    }
    return best;
  }

  function scoreMove(tile, end, i, unseen) {
    var rest = S.ai.slice(0, i).concat(S.ai.slice(i + 1));
    if (!rest.length) return 1e9;                       // going out wins the round
    var sc = 0;
    var nl = S.left, nr = S.right;
    if (!S.chain.length) { nl = tile[0]; nr = tile[1]; }
    else if (end === "L") { nl = (tile[1] === S.left) ? tile[0] : tile[1]; }
    else { nr = (tile[0] === S.right) ? tile[1] : tile[0]; }

    // dumping heavy tiles early is the core domino habit
    var tilePips = tile[0] + tile[1];
    sc += tilePips * 0.9;
    // keep doubles moving while they are still playable
    if (isDouble(tile)) sc += 1.6;

    // flexibility for me after the move
    var myFlex = 0;
    for (var m = 0; m < rest.length; m++) {
      if (rest[m][0] === nl || rest[m][1] === nl) myFlex++;
      if (rest[m][0] === nr || rest[m][1] === nr) myFlex++;
    }
    sc += Math.min(myFlex, 6) * 2.1;

    // how likely the opponent is to answer on each open end
    var oppHand = 7;
    var oppFlex = 0;
    [nl, nr].forEach(function (v) {
      var c = countValue(unseen, v);
      if (S.knownMissing.indexOf(v) >= 0) c = 0;
      oppFlex += (c / Math.max(1, unseen.length)) * oppHand;
    });
    sc -= oppFlex * 2.4;

    // leaving an end nobody can answer is worth keeping
    [nl, nr].forEach(function (v) {
      if (S.knownMissing.indexOf(v) >= 0) sc += 3.4;
      else if (countValue(unseen, v) === 0) sc += 2.6;
    });

    // my own remaining pips matter if the round gets blocked
    sc -= pipSum(rest) * 0.06;
    sc += Math.random() * 0.9;
    return sc;
  }


  /* الدرجة الأولى والتانية: نفس اللاعب بس مش بيحسب كل حاجة —
     بيلعب حركة معقولة (تاني أو تالت أحسن اختيار) بدل الأحسن. */
  function aiRanked() {
    var idx = playableIn(S.ai);
    if (!idx.length) return [];
    if (!S.chain.length) {
      for (var k = 0; k < S.ai.length; k++) {
        if (S.ai[k][0] === S.mustOpen[0] && S.ai[k][1] === S.mustOpen[1]) return [{ i: k, end: "C", sc: 0 }];
      }
      return [{ i: idx[0], end: "C", sc: 0 }];
    }
    var unseen = unseenTiles(), out = [];
    for (var n = 0; n < idx.length; n++) {
      var i = idx[n], tile = S.ai[i], ends = endsOf(tile);
      for (var e = 0; e < ends.length; e++) out.push({ i: i, end: ends[e], sc: scoreMove(tile, ends[e], i, unseen) });
    }
    out.sort(function (a, b) { return b.sc - a.sc; });
    return out;
  }

  function aiPick() {
    var r = aiRanked();
    if (!r.length) return null;
    var t = (T.tier ? T.tier("dom") : 1);
    var soft = t <= 1 ? 0.55 : (t === 2 ? 0.35 : 0);
    if (soft && r.length > 1 && Math.random() < soft) {
      var k = 1 + Math.floor(Math.random() * Math.min(2, r.length - 1));
      return r[k];
    }
    return r[0];
  }

  function aiTurn() {
    if (friend()) return;
    if (!S || S.turn !== "ai" || (S.phase !== "play" && S.phase !== "start")) return;
    var mv = aiPick();
    if (!mv) {
      // remember the ends it could not answer, then pass
      if (S.chain.length) {
        if (S.knownMissing.indexOf(S.left) < 0) S.knownMissing.push(S.left);
        if (S.knownMissing.indexOf(S.right) < 0) S.knownMissing.push(S.right);
      }
      setMsg("الكمبيوتر عمل باص.");
      T.sfx("tick");
      later(function () { pass("ai"); }, 420);
      return;
    }
    var tile = removeAt(S.ai, mv.i);
    layTile(tile, mv.end === "C" ? "C" : mv.end);
    S.lastPlaced = (mv.end === "L") ? 0 : S.chain.length - 1;
    S.passStreak = 0; S.passBy = null;
    S.phase = "play";
    T.sfx("place");
    if (!S.ai.length) { endRound("ai"); return; }
    S.turn = "me";
    save(); render();
    var pl = playableIn(S.hand);
    setMsg(pl.length ? "دورك." : "مفيش حجر راكب عندك، دوس باص.");
  }

  /* ---------------- rendering ---------------- */
  function pipGrid(v) {
    var s = document.createElement("span");
    s.className = "pips";
    for (var i = 0; i < 9; i++) {
      var c = document.createElement("i");
      if (PIPS[v].indexOf(i) >= 0) c.className = "on";
      s.appendChild(c);
    }
    return s;
  }

  function tileEl(t, cls) {
    var el = document.createElement("span");
    el.className = "dtile" + (cls ? " " + cls : "") + (isDouble(t) ? " is-double" : "");
    var h1 = document.createElement("span");
    h1.className = "dtile-h";
    h1.appendChild(pipGrid(t[0]));
    var h2 = document.createElement("span");
    h2.className = "dtile-h";
    h2.appendChild(pipGrid(t[1]));
    el.appendChild(h1);
    el.appendChild(h2);
    return el;
  }

  function render() {
    if (!S) return;
    $("dScoreMe").textContent = num(S.scoreMe) + " / " + num(target());
    $("dScoreAi").textContent = num(S.scoreAi) + " / " + num(target());
    $("dRound").textContent = num(S.round);
    var kMe = $("dScoreMeK"), kAi = $("dScoreAiK");
    if (kMe) kMe.textContent = nameOf("me");
    if (kAi) kAi.textContent = nameOf("ai");
    var curHand = friend() ? handOf(S.turn) : S.hand;
    var other = friend() ? (S.turn === "me" ? S.ai : S.hand) : S.ai;
    $("dCount").textContent = num(curHand.length) + " " + (curHand.length === 1 ? "حجر" : "أحجار") + " في إيدك";
    $("dAiCount").textContent = nameOf(friend() ? (S.turn === "me" ? "ai" : "me") : "ai") + ": " + num(other.length);

    // ends
    var lp = $("dEndLP"), rp = $("dEndRP");
    lp.innerHTML = ""; rp.innerHTML = "";
    if (S.chain.length) {
      lp.appendChild(pipGrid(S.left));
      rp.appendChild(pipGrid(S.right));
    } else {
      lp.innerHTML = '<span class="dend-empty">—</span>';
      rp.innerHTML = '<span class="dend-empty">—</span>';
    }
    var eL = $("dEndL"), eR = $("dEndR");
    var canPick = !!(pending && S.turn === "me");
    eL.classList.toggle("is-target", canPick && pending.ends.indexOf("L") >= 0);
    eR.classList.toggle("is-target", canPick && pending.ends.indexOf("R") >= 0);
    eL.disabled = !canPick;
    eR.disabled = !canPick;
    eL.classList.toggle("is-live", S.chain.length > 0);
    eR.classList.toggle("is-live", S.chain.length > 0);

    // chain
    var ch = $("dChain");
    ch.innerHTML = "";
    S.chain.forEach(function (t, i) {
      var el = tileEl([t.a, t.b], "dtile--chain" + (i === S.lastPlaced ? " is-last" : ""));
      ch.appendChild(el);
    });
    if (!S.chain.length) {
      var ph = document.createElement("span");
      ph.className = "dchain-empty";
      ph.textContent = "الطاولة فاضية — أول حجر بينزل في النص";
      ch.appendChild(ph);
    }

    // hand
    var hd = $("dHand");
    hd.innerHTML = "";
    var live = S.phase === "play" || S.phase === "start";
    var myTurn = friend() ? live : (S.turn === "me" && live);
    var playable = myTurn ? playableIn(curHand) : [];
    if (gateOn) { hd.innerHTML = ""; }
    (gateOn ? [] : curHand).forEach(function (t, i) {
      var ok = playable.indexOf(i) >= 0;
      if (!S.chain.length && S.mustOpen) ok = (t[0] === S.mustOpen[0] && t[1] === S.mustOpen[1]);
      var el = tileEl(t, "dtile--hand" + (ok ? " is-play" : " is-dim") + (pending && pending.i === i ? " is-sel" : ""));
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", "حجر " + nameTile(t));
      el.addEventListener("click", function () { humanPlay(i); });
      el.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); humanPlay(i); } });
      hd.appendChild(el);
    });

    // pass button
    var pb = $("dPass");
    var needPass = myTurn && S.phase === "play" && playable.length === 0 && !gateOn;
    pb.hidden = !needPass;

    // turn chip
    var tc = $("dTurn");
    if (friend()) {
      tc.textContent = "دور " + nameOf(S.turn);
      tc.classList.remove("is-ai");
      $("dHint").textContent = S.msg || "";
    } else {
      tc.textContent = S.turn === "me" ? "دورك" : "الكمبيوتر";
      tc.classList.toggle("is-ai", S.turn === "ai");
      $("dHint").textContent = S.msg || (S.turn === "me" ? "دوس على حجر من إيدك." : "الكمبيوتر بيلعب…");
    }
  }

  /* ---------------- restore ---------------- */
  function restore() {
    var saved = T.state.dom.saved;
    if (!saved || !saved.hand) return false;
    if (saved.phase === "roundOver") {
      /* the page was closed while the round result was showing: the points are
         already banked, so carry them into the next round instead of leaving a
         dead table with no way forward. */
      newRound({ scoreMe: saved.scoreMe || 0, scoreAi: saved.scoreAi || 0, round: (saved.round || 1) + 1 });
      return true;
    }
    if (!saved.hand.length && !saved.ai.length) return false;
    S = saved;
    S.mode = S.mode === "friend" ? "friend" : "ai";
    S.knownMissing = S.knownMissing || [];
    pending = null;
    busy = false;
    render();
    if (S.turn === "ai" && (S.phase === "play" || S.phase === "start")) {
      if (S.mode === "friend") showGate();
      else later(aiTurn, 800);
    }
    return true;
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    $("dGateBtn").addEventListener("click", function () {
      T.sfx("tap");
      hideGate();
      if (!S) return;
      if (S.phase === "start" && !S.chain.length) setMsg(nameOf(S.turn) + " يبدأ. حط " + nameTile(S.mustOpen) + " في النص.");
      else if (S.phase === "start") setMsg(nameOf(S.turn) + " يبدأ. حط " + nameTile(S.mustOpen) + " في النص.");
      else if (!playableIn(handOf(S.turn)).length && S.phase === "play") setMsg("مفيش حجر راكب، دوس باص.");
      else setMsg("");
    });
    $("dPass").addEventListener("click", humanPass);
    $("dEndL").addEventListener("click", function () {
      if (!pending) return;
      if (pending.ends.indexOf("L") < 0) { T.sfx("bad"); return; }
      humanPlay(pending.i, "L");
    });
    $("dEndR").addEventListener("click", function () {
      if (!pending) return;
      if (pending.ends.indexOf("R") < 0) { T.sfx("bad"); return; }
      humanPlay(pending.i, "R");
    });
    $("dNew").addEventListener("click", function () {
      T.sfx("tap");
      T.overlay({
        title: "جولة جديدة؟",
        sub: "لو بدأت جولة جديدة، الجولة الحالية بتضيع ونقط الماتش بترجع من الأول.",
        actions: [
          { label: "ابدأ من الأول", cls: "btn-primary", fn: function () { newRound(null); } },
          { label: "لا، كمّل", cls: "btn-ghost" }
        ]
      });
    });
    $("dMenu").addEventListener("click", function () { T.sfx("tap"); T.goMenu(); });
  }

  var wired = false;

  T.register("dom", {
    open: function () {
      if (!wired) { wire(); wired = true; }
      clearTimers();
      if (!restore()) newRound(null);
      else { if (gateOn) { var g = $("dGate"); if (g) { g.hidden = false; g.classList.add("is-in"); } } save(); }
    },
    pause: function () { clearTimers(); if (S) save(); }
  });
})();
