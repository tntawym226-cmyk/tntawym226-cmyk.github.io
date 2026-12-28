/* شطرنج — the board, the game loop and the tutorial.
   All rules live in engine.js, the opponent in ai.js (in a worker). */
(function () {
  'use strict';

  var C = window.CHESS;
  var AI = window.CHESS_AI;
  var B = window.BRAND;

  var SAVE_KEY = 'tantawe.chess.v1';

  // ---------- arabic numerals + notation ----------
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }
  var FILE_AR = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];
  function sqName(s) { return FILE_AR[C.fileOf(s)] + ar(C.rankOf(s) + 1); }
  function num(n) { return ar(n); }

  // ---------- piece art ----------
  var SHAPES = {
    1: '<circle cx="50" cy="26" r="13"/>' +
       '<path d="M50 38c-7 0-12 4-12 10l-3 20h30l-3-20c0-6-5-10-12-10z"/>' +
       '<rect x="25" y="68" width="50" height="16" rx="6"/>',
    2: '<path d="M52 8l6 14c8 5 14 13 18 21l5 6-16 4c-4 3-5 7-2 13l5 10v12H30V58c0-13 6-26 16-37z"/>' +
       '<path d="M64 48l-9 2" class="ln"/>' +
       '<rect x="24" y="80" width="52" height="11" rx="5"/>' +
       '<circle cx="60" cy="36" r="3.4" class="eye"/>',
    3: '<path d="M50 9c11 9 19 20 19 30 0 8-5 14-11 17l-8 8-8-8c-6-3-11-9-11-17 0-10 8-21 19-30z"/>' +
       '<path d="M42 24l14 14" class="ln"/>' +
       '<rect x="35" y="62" width="30" height="10" rx="4"/>' +
       '<rect x="25" y="74" width="50" height="15" rx="6"/>',
    4: '<path d="M27 16h11v10h9V16h6v10h9V16h11v26H27z"/>' +
       '<path d="M34 42h32l-3 30H37z"/>' +
       '<rect x="23" y="72" width="54" height="16" rx="6"/>',
    5: '<path d="M22 26l9 34h38l9-34-14 14-9-21-9 21z"/>' +
       '<rect x="32" y="60" width="36" height="11" rx="4"/>' +
       '<rect x="25" y="73" width="50" height="15" rx="6"/>',
    6: '<path d="M50 8v22M41 17h18" class="ln"/>' +
       '<path d="M50 27c12 0 21 9 21 21 0 7-4 13-10 16l3 8H36l3-8c-6-3-10-9-10-16 0-12 9-21 21-21z"/>' +
       '<rect x="25" y="72" width="50" height="16" rx="6"/>'
  };

  function pieceSvg(type, color, cls) {
    return '<svg class="pc ' + (color === C.WHITE ? 'w' : 'b') + (cls ? ' ' + cls : '') +
      '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + SHAPES[type] + '</svg>';
  }

  var TYPE_NAME = { 1: 'بيدق', 2: 'حصان', 3: 'فيل', 4: 'رخ', 5: 'وزير', 6: 'ملك' };
  var TYPE_NAME_PLURAL = { 1: 'بيادق', 2: 'خيول', 3: 'فيَلة', 4: 'رخاخ', 5: 'وزراء', 6: 'ملوك' };
  var VAL = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0 };

  // ---------- dom ----------
  function $(id) { return document.getElementById(id); }
  var boardEl = $('board'), boardWrap = $('boardWrap'), statusEl = $('status');
  var evalBar = $('evalBar'), evalFill = $('evalFill'), evalTxt = $('evalTxt');
  var movesEl = $('moves'), panelLevel = $('panelLevel');
  var oppRow = $('oppRow'), meRow = $('meRow'), oppMeta = $('oppMeta'), meMeta = $('meMeta');
  var oppTaken = $('oppTaken'), meTaken = $('meTaken');
  var loading = $('boardLoading'), toastEl = $('toast');
  var undoBtn = $('undoBtn'), flipBtn = $('flipBtn'), newBtn = $('newBtn'), learnBtn = $('learnBtn');

  // ---------- state ----------
  var pos = C.create();
  var game = {
    level: 2,
    mode: 'ai',          // 'ai' | 'friend'
    playerColor: C.WHITE,
    flipped: false,
    selected: -1,
    legal: [],          // legal moves from the selected square
    lastMove: null,
    over: false,
    thinking: false,
    startFen: C.FEN_START,
    lastMoveAt: 0,
    moves: [],          // {uci, san, type, color, to, capType}
    snapshots: [],      // for undo
    evals: [],
    depth: 0
  };

  // ---------- sound ----------
  var actx = null, muted = false;
  function audio() {
    if (actx) return actx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { actx = new AC(); } catch (e) { actx = null; }
    return actx;
  }
  function tone(freq, dur, type, gain, delay) {
    if (muted) return;
    var ac = audio();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain || .08, t0 + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + .02);
  }
  var sfx = {
    move: function () { tone(320, .07, 'triangle', .05); },
    cap: function () { tone(180, .12, 'sawtooth', .045); tone(120, .16, 'triangle', .05, .01); },
    check: function () { tone(660, .1, 'square', .035); tone(880, .12, 'square', .03, .08); },
    end: function () { tone(392, .18, 'sine', .06); tone(523, .22, 'sine', .05, .1); tone(659, .3, 'sine', .04, .2); },
    bad: function () { tone(150, .1, 'square', .04); }
  };

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('on'); }, 1900);
  }

  // ---------- sizing ----------
  function fitBoard() {
    var screenEl = document.querySelector('.screen');
    var wrapW = boardWrap.clientWidth;
    var avail;
    if (window.innerWidth >= 960) {
      /* على الشاشة العريضة: البورد بياخد الطول اللي فاضل بعد صفوف اللاعبين والميزان والأزرار */
      var rowsH = 0, kidsD = screenEl.children;
      for (var d = 0; d < kidsD.length; d++) {
        if (kidsD[d] === boardWrap || kidsD[d].id === 'panel') continue;
        rowsH += kidsD[d].getBoundingClientRect().height;
      }
      avail = screenEl.clientHeight - rowsH - 8 * 5 - 24;
    } else {
      var others = 0, kids = screenEl.children;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] !== boardWrap) others += kids[i].getBoundingClientRect().height;
      }
      avail = screenEl.clientHeight - others - 6 * (kids.length - 1) - 2;
    }
    var size = Math.max(120, Math.floor(Math.min(wrapW, avail)));
    boardEl.style.width = size + 'px';
    boardEl.style.height = size + 'px';
    boardWrap.style.height = size + 'px';
    screenEl.style.setProperty('--board-h', size + 'px');
  }
  window.addEventListener('resize', fitBoard);
  window.addEventListener('orientationchange', function () { setTimeout(fitBoard, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitBoard(); });

  // ---------- board render ----------
  function squareOrder() {
    // returns 64 squares in display order: top-left first, LTR
    var out = [];
    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var rank = game.flipped ? r : 7 - r;
        var file = game.flipped ? 7 - f : f;
        out.push(C.sq(file, rank));
      }
    }
    return out;
  }

  function renderBoard() {
    var order = squareOrder();
    var checkSq = -1;
    if (!game.over && C.inCheck(pos, pos.turn)) checkSq = pos.kings[pos.turn >> 3];
    var hints = {};
    for (var i = 0; i < game.legal.length; i++) hints[C.mTo(game.legal[i])] = true;

    var html = '';
    for (var k = 0; k < 64; k++) {
      var s = order[k];
      var dark = ((C.fileOf(s) + C.rankOf(s)) & 1) === 0;
      var cls = 'sq' + (dark ? ' dark' : '');
      if (game.lastMove && (s === game.lastMove.from || s === game.lastMove.to)) cls += ' last';
      if (s === game.selected) cls += ' sel';
      if (s === checkSq) cls += ' check';
      if (hints[s]) cls += ' hint' + (pos.board[s] ? ' cap' : '');
      var pc = pos.board[s];
      html += '<button type="button" class="' + cls + '" data-sq="' + s + '" role="gridcell" ' +
        'aria-label="' + sqName(s) + (pc ? ' ' + TYPE_NAME[C.typeOf(pc)] : '') + '">' +
        (pc ? pieceSvg(C.typeOf(pc), C.colorOf(pc)) : '') + '</button>';
    }
    boardEl.innerHTML = html;
    renderCoords(order);
  }

  function renderCoords(order) {
    var host = boardEl;
    var old = host.querySelector('.coords');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.className = 'coords';
    wrap.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var f = 0; f < 8; f++) {
      var s = order[56 + f];               // bottom row
      var dark = ((C.fileOf(s) + C.rankOf(s)) & 1) === 0;
      html += '<span class="cf' + (dark ? ' on-dark' : '') + '" style="left:' + (f * 12.5) + '%">' +
        FILE_AR[C.fileOf(s)] + '</span>';
    }
    for (var r = 0; r < 8; r++) {
      var sq = order[r * 8 + 7];           // العمود اللي الرقم بيتحط عليه (يمين)
      var dark2 = ((C.fileOf(sq) + C.rankOf(sq)) & 1) === 0;
      html += '<span class="cr' + (dark2 ? ' on-dark' : '') + '" style="top:' + (r * 12.5) + '%">' +
        ar(C.rankOf(sq) + 1) + '</span>';
    }
    wrap.innerHTML = html;
    boardEl.appendChild(wrap);
  }

  // ---------- side panels ----------
  function capturedCounts(color) {
    var want = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 };
    var have = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (var s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      var p = pos.board[s];
      if (!p || C.colorOf(p) !== color) continue;
      var t = C.typeOf(p);
      if (t !== 6) have[t] = (have[t] || 0) + 1;
    }
    var out = [];
    [5, 4, 3, 2, 1].forEach(function (t) {
      var n = Math.max(0, want[t] - have[t]);
      for (var i = 0; i < n; i++) out.push(t);
    });
    return out;
  }

  function materialOf(color) {
    var total = 0;
    for (var s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      var p = pos.board[s];
      if (!p || C.colorOf(p) !== color) continue;
      total += VAL[C.typeOf(p)];
    }
    return total;
  }

  function renderPlayers() {
    var view = isFriend() ? pos.turn : game.playerColor;
    var oppColor = view ^ 8;
    var mine = capturedCounts(oppColor);   // pieces I took
    var theirs = capturedCounts(view);
    var myMat = materialOf(view), opMat = materialOf(oppColor);

    function takenHtml(list, adv) {
      var h = '';
      for (var i = 0; i < list.length; i++) h += pieceSvg(list[i], view ^ 8, 'tk');
      if (adv > 0) h += '<span class="adv">+' + num(adv) + '</span>';
      return h;
    }
    // my row shows what I captured (opponent pieces)
    meTaken.innerHTML = takenHtml(mine, myMat - opMat);
    oppTaken.innerHTML = takenHtml(theirs, opMat - myMat);

    if (isFriend()) {
      oppAva.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:18px;height:18px"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-3.8 3.4-6 7.5-6s7.5 2.2 7.5 6"/></svg>';
      meName.textContent = sideName(pos.turn);
      oppName.textContent = sideName(oppColor);
      meMeta.textContent = '';
      oppMeta.textContent = '';
      panelLevel.textContent = 'مع صديق';
    } else {
      var lv = AI.LEVELS[game.level - 1];
      meName.textContent = 'انت';
      oppName.textContent = 'الكمبيوتر';
      oppMeta.textContent = 'مستوى ' + num(game.level) + ' · ' + lv.name;
      meMeta.textContent = game.playerColor === C.WHITE ? 'النهار (تبدأ)' : 'الليل';
      panelLevel.textContent = 'مستوى ' + num(game.level) + ' · ' + lv.name;
    }
    oppRow.classList.toggle('is-turn', !game.over && (isFriend() ? false : pos.turn !== game.playerColor));
    meRow.classList.toggle('is-turn', !game.over && (isFriend() ? true : pos.turn === game.playerColor));
  }

  function renderMoves() {
    if (!game.moves.length) { movesEl.innerHTML = ''; return; }
    var html = '', i;
    for (i = 0; i < game.moves.length; i += 2) {
      var n = i / 2 + 1;
      var w = game.moves[i], b = game.moves[i + 1];
      html += '<li class="mv' + (i >= game.moves.length - 2 ? ' is-last' : '') + '">' +
        '<span class="mv-n">' + num(n) + '.</span>' +
        cell(w) + (b ? cell(b) : '') + '</li>';
    }
    movesEl.innerHTML = html;
    movesEl.scrollLeft = movesEl.scrollWidth;
    function cell(m) {
      if (!m) return '';
      return pieceSvg(m.type, m.color) + '<span>' + sqName(m.to) + (m.san.indexOf('#') >= 0 ? '#' : (m.san.indexOf('+') >= 0 ? '+' : '')) + '</span>';
    }
  }

  /* الميزان: تقييم ساكن من محرك اللعبة نفسه، من ناحية اللاعب */
  function evalMine() {
    try { return AI.evaluate(pos) / 100; } catch (e) { return 0; }
  }
  function renderEval() {
    if (!evalBar || !pos) return;
    if (isFriend()) { evalBar.style.display = 'none'; return; }
    evalBar.style.display = '';
    var mine = game.playerColor === C.WHITE ? evalMine() : -evalMine();
    var cl = Math.max(-6, Math.min(6, mine));
    var pct = 50 + (cl / 6) * 46;
    evalFill.style.width = pct.toFixed(1) + "%";
    var cls = mine > 0.6 ? "is-good" : mine < -0.6 ? "is-bad" : "";
    if (evalBar.className !== "eval " + cls) evalBar.className = "eval " + cls;
    /* كلمة بدل رقم: الشريط بيقول الحجم، والكلمة بتقول المعنى. الرقم كان بيسأل
       «ليه ٠٫٩؟» ومحتاج عزل اتجاه كل مرة. */
    var t = Math.abs(mine) < 0.6 ? "متكافئ" : (mine > 0 ? "متقدّم شوية" : "متأخر شوية");
    if (evalTxt.textContent !== t) evalTxt.textContent = t;
  }

  function isFriend() { return game.mode === 'friend'; }
  function sideName(c) { return c === C.WHITE ? 'النهار' : 'الليل'; }

  function renderStatus() {
    if (game.over) { statusEl.textContent = ''; return; }
    var html;
    if (isFriend()) {
      var who = sideName(pos.turn);
      html = C.inCheck(pos, pos.turn)
        ? '<b>كش على ' + who + '</b>'
        : '<b>دور ' + who + '</b>';
      statusEl.innerHTML = html;
      undoBtn.disabled = game.snapshots.length === 0;
      return;
    }
    if (game.thinking) {
      html = '<span class="thk">الكمبيوتر بيفكر' + (game.depth > 1 ? '… عمق ' + num(game.depth) : '…') + '</span>';
    } else if (pos.turn !== game.playerColor) {
      html = '<span class="thk">دور الكمبيوتر…</span>';
    } else if (C.inCheck(pos, pos.turn)) {
      html = '<span class="chk">كش على ملكك!</span> لازم تحمي الملك.';
    } else {
      html = '<b>دورك</b> — دوس على قطعة تشوف حركاتها';
    }
    statusEl.innerHTML = html;
    undoBtn.disabled = game.snapshots.length === 0 || game.thinking;
  }

  function render() {
    renderBoard();
    renderPlayers();
    renderMoves();
    renderStatus();
    renderEval();
    fitBoard();
  }

  // ---------- game flow ----------
  function newPosition() {
    C.loadFen(pos, game.startFen || C.FEN_START);
    game.moves = [];
    game.snapshots = [];
    game.evals = [];
    game.lastMove = null;
    game.selected = -1;
    game.legal = [];
    game.over = false;
    game.thinking = false;
    game.depth = 0;
    hideOverlay('overOverlay');
    render();
    save();
    if (isFriend()) { game.flipped = pos.turn === C.BLACK; render(); return; }
    if (pos.turn !== game.playerColor) scheduleAI(320);
  }

  function snapshot() {
    return { fen: C.toFen(pos), reps: pos.reps.slice(), last: game.lastMove, movesLen: game.moves.length };
  }

  function applyMove(move, byAI) {
    var san = C.toSan(pos, move);
    var from = C.mFrom(move), to = C.mTo(move);
    var type = C.typeOf(pos.board[from]);
    var flags = C.mFlags(move);
    var capType = flags & C.F_CAP ? (C.typeOf(C.mCap(move)) || 1) : 0;

    game.snapshots.push(snapshot());
    if (!C.play(pos, move)) return false;

    game.moves.push({ uci: C.moveStr(move), san: san, type: type, color: pos.turn ^ 8, to: to, cap: capType });
    game.evals.push({ ply: game.moves.length, mine: game.playerColor === C.WHITE ? evalMine() : -evalMine() });
    game.lastMoveAt = Date.now();
    game.lastMove = { from: from, to: to };
    game.selected = -1;
    game.legal = [];

    if (capType) sfx.cap(); else sfx.move();
    if (san.indexOf('#') >= 0) sfx.end();
    else if (san.indexOf('+') >= 0) sfx.check();

    render();
    save();
    afterMove();
    return true;
  }

  function afterMove() {
    var st = C.status(pos);
    if (st.over) {
      game.over = true;
      game.thinking = false;
      renderStatus();
      showResult(st);
      return;
    }
    if (isFriend()) {
      game.flipped = pos.turn === C.BLACK;
      render();
      return;
    }
    if (pos.turn !== game.playerColor) scheduleAI(240);
    else renderStatus();
  }

  function showResult(st) {
    var iWin = st.result === 'white' ? game.playerColor === C.WHITE : (st.result === 'black' ? game.playerColor === C.BLACK : false);
    var title, sub, icon;
    if (st.reason === 'checkmate') {
      if (isFriend()) {
        title = 'كش مات — ' + (st.result === 'white' ? 'النهار' : 'الليل') + ' كسب';
        sub = 'الملك محاصر ومفيش حركة تنجيه.';
        icon = st.result === 'white' ? '♚' : '♔';
      } else {
        title = iWin ? 'كش مات — كسبت' : 'كش مات — خسرت';
        sub = iWin ? 'الملك محاصر ومفيش حركة تنجيه.' : 'الملك محاصر. جرّب مستوى أقل أو استخدم تراجع.';
      }
      icon = iWin ? '♚' : '♔';
    } else if (st.reason === 'stalemate') {
      title = 'تعادل — ملك مسدود';
      sub = 'الخصم مش في كش ومفيش عنده حركة قانونية.';
    } else if (st.reason === 'repetition') {
      title = 'تعادل — تكرار الحركة';
      sub = 'نفس الوضع اتكرر تلات مرات.';
    } else if (st.reason === 'fifty') {
      title = 'تعادل — ٥٠ حركة';
      sub = '٥٠ حركة من غير أخذ قطعة ولا حركة بيدق.';
    } else {
      title = 'تعادل — قطع مش كفاية';
      sub = 'مفيش قطع كفاية عشان حد يعمل كش مات.';
    }
    $('overTitle').textContent = title;
    $('overSub').textContent = sub;
    $('overIcon').innerHTML = icon ? '<span style="font-size:40px;line-height:1">' + icon + '</span>' : '';
    $('overStats').innerHTML = '<span><b>' + num(Math.ceil(game.moves.length / 2)) + '</b>نقلة</span>' +
      '<span><b>' + num(game.level) + '</b>مستوى</span>';
    var swing = biggestSwing();
    if (swing) {
      $('overSub').textContent = sub + " أكبر انقلاب كان في النقلة " + num(swing.ply) +
        ": الميزان مال من " + fmtEval(swing.from) + " لـ " + fmtEval(swing.to) + ". دوس تراجع ترجع قبلها.";
    }
    showOverlay('overOverlay');
    sfx.end();
  }

  /* أرقام عربية، والإشارة قبل الرقم في اتجاه واحد: من غير العزل، «+٠٫٥» في
     سطر عربي بتتقلب «٠٫٥+» والعلامة تبان في الآخر. */
  function arDigits(str) {
    return String(str).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }).replace(".", "٫");
  }
  function fmtEval(v) { return "\u2066" + (v >= 0 ? "+" : "−") + arDigits(Math.abs(v).toFixed(1)) + "\u2069"; }
  /* أكبر خسارة في الميزان بين حركتين بتاعتك: هي النقطة اللي اللعبة اتكسرت فيها */
  function biggestSwing() {
    var ev = game.evals || [], worst = null;
    for (var i = 1; i < ev.length; i++) {
      if (ev[i].ply % 2 === 0) continue;                 /* your moves land on odd plies */
      var d = ev[i - 1].mine - ev[i].mine;
      if (d > 1.2 && (!worst || d > worst.d)) worst = { d: d, ply: (ev[i].ply + 1) / 2, from: ev[i - 1].mine, to: ev[i].mine };
    }
    return worst;
  }

  function restore(snap) {
    C.loadFen(pos, snap.fen);
    pos.reps = snap.reps.slice();
    game.lastMove = snap.last;
    game.moves.length = snap.movesLen;
    game.selected = -1;
    game.legal = [];
    game.over = false;
    game.thinking = false;
  }

  function undo() {
    if (game.thinking || !game.snapshots.length) return;
    restore(game.snapshots.pop());
    if (pos.turn !== game.playerColor && game.snapshots.length) restore(game.snapshots.pop());
    hideOverlay('overOverlay');
    render();
    save();
    toast('رجعت حركة');
  }

  function flip() {
    game.flipped = !game.flipped;
    render();
    save();
  }

  // ---------- input ----------
  boardEl.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.sq') : null;
    if (!btn) return;
    onSquare(+btn.getAttribute('data-sq'));
  });

  function findMoveTo(from, to) {
    var out = [];
    for (var i = 0; i < game.legal.length; i++) {
      if (C.mTo(game.legal[i]) === to) out.push(game.legal[i]);
    }
    return out;
  }

  function onSquare(s) {
    if (game.over || game.thinking) return;
    var mine = isFriend() ? pos.turn : game.playerColor;
    if (pos.turn !== mine) return;
    // a stray second tap right after a move should not re-select a piece
    if (game.lastMoveAt && Date.now() - game.lastMoveAt < 200) return;

    var piece = pos.board[s];
    if (game.selected >= 0) {
      var cands = findMoveTo(game.selected, s);
      if (cands.length === 1) { playHuman(cands[0]); return; }
      if (cands.length > 1) { askPromotion(cands); return; }
      if (piece && C.colorOf(piece) === mine) { select(s); return; }
      game.selected = -1; game.legal = []; renderBoard(); renderStatus(); return;
    }
    if (piece && C.colorOf(piece) === mine) select(s);
    else if (piece) toast(isFriend() ? 'دي قطعة الخصم' : 'دي قطعة الخصم');
  }

  function select(s) {
    game.selected = s;
    game.legal = C.legalMovesFrom(pos, s);
    renderBoard();
    var t = C.typeOf(pos.board[s]);
    if (!game.legal.length) {
      statusEl.innerHTML = '<b>' + TYPE_NAME[t] + '</b> — مفيش حركة قانونية للقطعة دي';
    } else {
      statusEl.innerHTML = '<b>' + TYPE_NAME[t] + '</b> — ' + num(game.legal.length) +
        ' حركة متاحة. دوس على مربع مضيء.';
    }
  }

  function playHuman(move) {
    applyMove(move, false);
  }

  // ---------- promotion ----------
  var promoPending = null;
  function askPromotion(cands) {
    promoPending = cands;
    var row = $('promoRow');
    var html = '';
    var order = [5, 4, 3, 2];
    for (var i = 0; i < order.length; i++) {
      var t = order[i];
      html += '<button type="button" class="promo-btn" data-promo="' + t + '" aria-label="' + TYPE_NAME[t] + '">' +
        pieceSvg(t, game.playerColor) + '</button>';
    }
    row.innerHTML = html;
    showOverlay('promoOverlay');
  }
  $('promoRow').addEventListener('click', function (e) {
    var b = e.target.closest('.promo-btn');
    if (!b) return;
    var t = +b.getAttribute('data-promo');
    hideOverlay('promoOverlay');
    if (!promoPending) return;
    for (var i = 0; i < promoPending.length; i++) {
      if (C.mPromo(promoPending[i]) === t) { var m = promoPending[i]; promoPending = null; playHuman(m); return; }
    }
    promoPending = null;
  });
  $('cancelPromo').addEventListener('click', function () {
    promoPending = null;
    hideOverlay('promoOverlay');
    game.selected = -1; game.legal = []; renderBoard(); renderStatus();
  });

  // ---------- computer ----------
  var worker = null, workerBusy = false, reqId = 0, pendingReq = 0, aiTimer = null;

  function getWorker() {
    if (worker || worker === false) return worker;
    try {
      worker = new Worker('ai-worker.js');
      worker.onmessage = onWorkerMessage;
      worker.onerror = function () {
        worker = false;
        if (workerBusy) { workerBusy = false; thinkLocally(); }
      };
    } catch (e) {
      worker = false;
    }
    return worker;
  }

  function scheduleAI(delay) {
    clearTimeout(aiTimer);
    game.thinking = true;
    game.depth = 0;
    renderStatus();
    aiTimer = setTimeout(startAI, delay || 200);
  }

  function startAI() {
    if (game.over) return;
    var legal = C.legalMoves(pos);
    if (!legal.length) { afterMove(); return; }
    var w = getWorker();
    if (w) {
      workerBusy = true;
      pendingReq = ++reqId;
      w.postMessage({
        id: pendingReq,
        fen: C.toFen(pos),
        level: game.level,
        reps: pos.reps.slice()
      });
    } else {
      thinkLocally();
    }
  }

  function thinkLocally() {
    // Fallback when workers are blocked: run the same search on the main thread.
    setTimeout(function () {
      if (game.over) return;
      var legal = C.legalMoves(pos);
      if (!legal.length) { afterMove(); return; }
      var copy = C.create();
      C.loadFen(copy, C.toFen(pos));
      copy.reps = pos.reps.slice();
      var res = AI.chooseMove(copy, game.level, pos.reps.slice());
      finishAI(res.move, res.info);
    }, 30);
  }

  function onWorkerMessage(e) {
    var d = e.data || {};
    if (d.type === 'progress') {
      if (workerBusy) {
        game.depth = d.depth;
        if (game.thinking) renderStatus();
      }
      return;
    }
    if (d.id !== pendingReq) return;
    workerBusy = false;
    finishAI(d.move, d.info);
  }

  function finishAI(move, info) {
    game.thinking = false;
    game.depth = 0;
    if (game.over) { renderStatus(); return; }
    var legal = C.legalMoves(pos), ok = false;
    for (var i = 0; i < legal.length; i++) if (legal[i] === move) { ok = true; break; }
    if (!ok) move = legal[Math.floor(Math.random() * legal.length)];
    if (!move) { renderStatus(); return; }
    applyMove(move, true);
  }

  // ---------- overlays ----------
  function showOverlay(id) {
    var el = $(id);
    el.classList.add('on');
    el.setAttribute('aria-hidden', 'false');
  }
  function hideOverlay(id) {
    var el = $(id);
    el.classList.remove('on');
    el.setAttribute('aria-hidden', 'true');
  }

  // ---------- new game ----------
  var LEVEL_NOTES = {
    1: 'أضعف مستوى — بيشوف حركة واحدة قدام ويسيب قطع كتير',
    2: 'بياخد القطع السايبة، بس بيفوّت خطط — أول مستوى بيتغلب',
    3: 'بيحسب أعمق وباغلط أقل — متوازن',
    4: 'صعب تغلبه — بيحسب كويس'
  };
  var pendingLevel = 2, pendingSide = C.WHITE, pendingMode = 'ai';

  function renderLevels() {
    var html = '';
    for (var i = 0; i < AI.LEVELS.length; i++) {
      var lv = AI.LEVELS[i];
      var dots = '';
      for (var d = 0; d < AI.LEVELS.length; d++) dots += '<i class="' + (d < lv.id ? 'on' : '') + '"></i>';
      html += '<button type="button" class="lv-btn' + (lv.id === pendingLevel ? ' is-on' : '') + '" data-lv="' + lv.id + '">' +
        '<span><span class="lv-name">' + lv.name + '</span>' +
        '<span class="lv-note">' + LEVEL_NOTES[lv.id] + '</span></span>' +
        '<span class="lv-dots">' + dots + '</span></button>';
    }
    $('levels').innerHTML = html;
  }

  $('levels').addEventListener('click', function (e) {
    var b = e.target.closest('.lv-btn');
    if (!b) return;
    pendingLevel = +b.getAttribute('data-lv');
    renderLevels();
  });
  $('sides').addEventListener('click', function (e) {
    var b = e.target.closest('.side-btn');
    if (!b) return;
    pendingSide = b.getAttribute('data-side') === 'b' ? C.BLACK : C.WHITE;
    Array.prototype.forEach.call($('sides').children, function (c) {
      c.classList.toggle('is-on', c === b);
    });
  });

  function renderMode() {
    Array.prototype.forEach.call($('modes').children, function (c) {
      c.classList.toggle('is-on', c.getAttribute('data-mode') === pendingMode);
    });
    $('aiOpts').style.display = pendingMode === 'friend' ? 'none' : '';
  }
  $('modes').addEventListener('click', function (e) {
    var b = e.target.closest('.mode-btn');
    if (!b) return;
    pendingMode = b.getAttribute('data-mode');
    renderMode();
  });

  function openNew() {
    pendingLevel = game.level;
    pendingSide = game.playerColor;
    pendingMode = game.mode;
    renderMode();
    renderLevels();
    Array.prototype.forEach.call($('sides').children, function (c) {
      c.classList.toggle('is-on', (c.getAttribute('data-side') === 'b' ? C.BLACK : C.WHITE) === pendingSide);
    });
    showOverlay('newOverlay');
  }

  $('startBtn').addEventListener('click', function () {
    game.level = pendingLevel;
    game.mode = pendingMode;
    game.playerColor = pendingSide;
    game.flipped = pendingMode === 'friend' ? false : pendingSide === C.BLACK;
    hideOverlay('newOverlay');
    newPosition();
  });
  $('cancelNew').addEventListener('click', function () { hideOverlay('newOverlay'); });
  newBtn.addEventListener('click', openNew);
  $('againBtn').addEventListener('click', openNew);
  $('overUndo').addEventListener('click', function () { hideOverlay('overOverlay'); undo(); });
  undoBtn.addEventListener('click', undo);
  flipBtn.addEventListener('click', flip);

  // ---------- sound toggle ----------
  var soundBtn = $('soundBtn');
  soundBtn.addEventListener('click', function () {
    muted = !muted;
    document.body.classList.toggle('is-muted', muted);
    soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    try { localStorage.setItem(SAVE_KEY + '.muted', muted ? '1' : '0'); } catch (e) {}
    if (!muted) sfx.move();
  });

  // ---------- tutorial ----------
  var TUT = [
    {
      title: 'الهدف من اللعبة',
      body: '<p class="tut-text">كل لاعب عنده <b>ملك</b>. الهدف إنك تحاصر ملك الخصم بحيث يبقى في كش ومفيش أي حركة تنجيه — ده اسمه <b>كش مات</b> وبه تكسب. لو الملك مش في كش لكن مفيش عنده حركة قانونية، دي <b>تعادل</b> (ملك مسدود).</p>',
      fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',
      mark: null
    },
    {
      title: 'البيدق',
      piece: 1,
      body: '<p class="tut-text">البيدق بيتقدم <b>مربع واحد</b> للأمام، وأول حركة ليه ممكن مربعين. بياخد <b>بالميل</b> مش للأمام. لو وصل لآخر صف بيترقّى لأي قطعة تختارها (غير الملك).</p>',
      fen: '7k/8/8/3p1p2/4P3/8/8/K7 w - - 0 1',
      from: 'e4'
    },
    {
      title: 'الحصان',
      piece: 2,
      body: '<p class="tut-text">الحصان بيتحرك على شكل <b>حرف L</b>: مربعين في اتجاه ومربع عمودي عليه. وهو الوحيد اللي <b>بينط فوق القطع</b>.</p>',
      fen: '7k/8/8/8/4N3/8/8/K7 w - - 0 1',
      from: 'e4'
    },
    {
      title: 'الفيل',
      piece: 3,
      body: '<p class="tut-text">الفيل بيمشي <b>بالقطر</b> أي عدد من المربعات، وبيقف لما يلاقي قطعة. كل فيل بيفضل على لون مربعاته طول اللعبة.</p>',
      fen: '7k/8/8/8/4B3/8/8/K7 w - - 0 1',
      from: 'e4'
    },
    {
      title: 'الرخ',
      piece: 4,
      body: '<p class="tut-text">الرخ بيمشي <b>بالطول أو بالعرض</b> أي عدد من المربعات. قوي في الصفوف المفتوحة وفي آخر اللعبة.</p>',
      fen: '7k/8/8/8/4R3/8/8/K7 w - - 0 1',
      from: 'e4'
    },
    {
      title: 'الوزير',
      piece: 5,
      body: '<p class="tut-text">الوزير أقوى قطعة: بيمشي <b>بالطول والعرض والقطر</b>. متحركش الوزير بدري قوي عشان الخصم مايشتريهوش بقطعة صغيرة.</p>',
      fen: '7k/8/8/8/4Q3/8/8/K7 w - - 0 1',
      from: 'e4'
    },
    {
      title: 'الملك',
      piece: 6,
      body: '<p class="tut-text">الملك بيتحرك <b>مربع واحد</b> في أي اتجاه، وعمره ما يقدر يقف في مربع مهاجم من الخصم. في آخر اللعبة الملك بيطلع وسط الرقعة يبقى قوي.</p>',
      fen: '7k/8/8/8/4K3/8/8/8 w - - 0 1',
      from: 'e4'
    },
    {
      title: 'التبييت',
      body: '<p class="tut-text">لو الملك والرخ لسه مامشوش، ومفيش قطع بينهم، والملك مش في كش ومش بيعدي على مربع مهاجم — تقدر تعمل <b>تبييت</b>: الملك يروح مربعين ناحية الرخ والرخ ينط على الجنب التاني. مرة واحدة بس لكل ناحية، وده بيحمي الملك.</p>',
      fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
      from: 'e1'
    },
    {
      title: 'الأخذ بالتجاوز',
      body: '<p class="tut-text">لو بيدق الخصم عدّى جنب بيدقك حركتين، تقدر تاكله <b>كأنه عدّى مربع واحد بس</b> — بشرط تعمل الحركة دي في الدور اللي بعدها على طول.</p>',
      fen: '7k/8/8/3pP3/8/8/8/K7 w - d6 0 1',
      from: 'e5'
    },
    {
      title: 'الترقية والتعادل',
      body: '<p class="tut-text">البيدق اللي يوصل لآخر صف بيترقّى: <b>وزير، رخ، فيل، أو حصان</b> — الوزير غالبًا أحسن اختيار. والتعادل بيحصل بـ<b>تكرار نفس الوضع ٣ مرات</b>، أو <b>٥٠ حركة</b> من غير أخذ ولا حركة بيدق، أو لو القطع الباقية مش كفاية لكش مات.</p>',
      fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1',
      from: 'a7'
    }
  ];

  var tutIndex = 0;

  function miniBoard(fen, fromSq, markAll) {
    var p = C.create();
    C.loadFen(p, fen);
    var marks = {};
    var from = fromSq ? C.sq('abcdefgh'.indexOf(fromSq[0]), +fromSq[1] - 1) : -1;
    if (from >= 0) {
      var moves = C.legalMovesFrom(p, from);
      for (var i = 0; i < moves.length; i++) {
        var to = C.mTo(moves[i]);
        marks[to] = p.board[to] ? 'cap' : 'dot';
      }
    } else if (markAll) {
      // highlight the kings of a mate/stalemate picture
      marks[p.kings[1]] = 'cap';
    }
    var html = '';
    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var s = C.sq(f, 7 - r);
        var dark = ((f + (7 - r)) & 1) === 0;
        var cls = (dark ? 'dark' : '');
        if (marks[s]) cls += ' ' + (marks[s] === 'cap' ? 'dot cap' : 'dot');
        if (s === from) cls += ' from';
        var pc = p.board[s];
        html += '<i class="' + cls + '">' + (pc ? pieceSvg(C.typeOf(pc), C.colorOf(pc)) : '') + '</i>';
      }
    }
    return '<div class="mini">' + html + '</div>';
  }

  function renderTut() {
    var t = TUT[tutIndex];
    var html = '';
    if (t.piece) {
      html += '<div class="tut-piece">' + pieceSvg(t.piece, C.WHITE) +
        '<div><h3>' + TYPE_NAME[t.piece] + '</h3><p>' + (t.piece === 6 ? 'أهم قطعة على الرقعة' : 'قطعة ' + TYPE_NAME[t.piece]) + '</p></div></div>';
    }
    html += t.body;
    html += miniBoard(t.fen, t.from, !t.from);
    $('tutBody').innerHTML = html;
    $('tutCount').textContent = num(tutIndex + 1) + ' / ' + num(TUT.length);
    $('tutPrev').disabled = tutIndex === 0;
    $('tutNext').textContent = tutIndex === TUT.length - 1 ? 'تمام' : 'التالي';
  }

  function openTut() {
    tutIndex = 0;
    renderTut();
    showOverlay('tutOverlay');
  }
  learnBtn.addEventListener('click', openTut);
  $('tutorialBtn').addEventListener('click', openTut);
  $('tutClose').addEventListener('click', function () { hideOverlay('tutOverlay'); });
  $('tutPrev').addEventListener('click', function () {
    if (tutIndex > 0) { tutIndex--; renderTut(); }
  });
  $('tutNext').addEventListener('click', function () {
    if (tutIndex < TUT.length - 1) { tutIndex++; renderTut(); }
    else hideOverlay('tutOverlay');
  });

  // ---------- save / restore ----------
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        fen: game.startFen,
        moves: game.moves.map(function (m) { return m.uci; }),
        level: game.level,
        mode: game.mode,
        color: game.playerColor,
        flipped: game.flipped
      }));
    } catch (e) {}
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
    if (raw) {
      try {
        var d = JSON.parse(raw);
        if (d && d.moves && (d.moves.length || d.fen)) {
          game.level = Math.min(AI.LEVELS.length, Math.max(1, d.level || 3));
          game.mode = d.mode === 'friend' ? 'friend' : 'ai';
          game.playerColor = d.color === C.BLACK ? C.BLACK : C.WHITE;
          game.flipped = !!d.flipped;
          game.startFen = d.fen || C.FEN_START;
          C.loadFen(pos, game.startFen);
          var ok = true;
          for (var i = 0; i < d.moves.length; i++) {
            var legal = C.legalMoves(pos), found = 0;
            for (var j = 0; j < legal.length; j++) {
              if (C.moveStr(legal[j]) === d.moves[i]) { found = legal[j]; break; }
            }
            if (!found) { ok = false; break; }
            var san = C.toSan(pos, found);
            var from = C.mFrom(found), to = C.mTo(found);
            var type = C.typeOf(pos.board[from]);
            game.snapshots.push(snapshot());
            C.play(pos, found);
            game.moves.push({ uci: d.moves[i], san: san, type: type, color: pos.turn ^ 8, to: to, cap: 0 });
            game.lastMove = { from: from, to: to };
          }
          if (!ok) { game.startFen = C.FEN_START; C.loadFen(pos, C.FEN_START); game.moves = []; game.snapshots = []; game.evals = []; game.lastMove = null; }
          return;
        }
      } catch (e) {}
    }
    game.level = 2;
    game.mode = 'ai';
    game.playerColor = C.WHITE;
    game.flipped = false;
    game.startFen = C.FEN_START;
    C.loadFen(pos, C.FEN_START);
  }

  // ---------- boot ----------
  function boot() {
    // brand
    $('brandLogo').innerHTML = B.logo;
    $('oppAva').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + SHAPES[2] + '</svg>';
    $('meAva').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:18px;height:18px"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-3.8 3.4-6 7.5-6s7.5 2.2 7.5 6"/></svg>';
    document.documentElement.style.setProperty('--brand', B.colors.accent);

    try {
      muted = localStorage.getItem(SAVE_KEY + '.muted') === '1';
    } catch (e) {}
    document.body.classList.toggle('is-muted', muted);
    soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');

    load();
    render();
    afterBoot();
    setTimeout(fitBoard, 60);
    setTimeout(fitBoard, 400);
  }

  function afterBoot() {
    var st = C.status(pos);
    if (st.over) { game.over = true; renderStatus(); showResult(st); return; }
    if (isFriend()) { game.flipped = pos.turn === C.BLACK; render(); return; }
    if (pos.turn !== game.playerColor) scheduleAI(500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // offline shell, same as the other games
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
