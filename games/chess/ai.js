/* شطرنج — evaluation and search.
   Iterative deepening alpha-beta with a transposition table, quiescence on
   captures, null-move pruning, late-move reductions, killers and history.
   Scores are centipawns from White's point of view; the search negates. */
(function (root) {
  'use strict';

  var C = root.CHESS;
  var WHITE = C.WHITE, BLACK = C.BLACK;
  var P = C.P, N = C.N, B = C.B, R = C.R, Q = C.Q, K = C.K;
  var typeOf = C.typeOf, colorOf = C.colorOf, fileOf = C.fileOf, rankOf = C.rankOf;

  var MATE = 30000;
  var INF = 1000000;

  // ---------- piece values ----------
  var VAL_MG = [0, 100, 325, 335, 500, 975, 0];
  var VAL_EG = [0, 120, 305, 330, 525, 990, 0];

  function tbl(rows) { return Int16Array.from(rows); }

  // Tables are written from White's side, first row = rank 1.
  var PST_MG = {};
  var PST_EG = {};

  PST_MG[P] = tbl([
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, -18, -18, 10, 10, 5,
    4, -6, -10, 0, 0, -10, -6, 4,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, 5, 10, 26, 26, 10, 5, 5,
    12, 12, 22, 32, 32, 22, 12, 12,
    52, 52, 52, 52, 52, 52, 52, 52,
    0, 0, 0, 0, 0, 0, 0, 0
  ]);
  PST_EG[P] = tbl([
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    4, 4, 4, 4, 4, 4, 4, 4,
    10, 10, 10, 12, 12, 10, 10, 10,
    22, 22, 24, 26, 26, 24, 22, 22,
    44, 44, 46, 50, 50, 46, 44, 44,
    90, 92, 94, 96, 96, 94, 92, 90,
    0, 0, 0, 0, 0, 0, 0, 0
  ]);

  PST_MG[N] = tbl([
    -52, -42, -30, -30, -30, -30, -42, -52,
    -42, -20, 0, 5, 5, 0, -20, -42,
    -30, 5, 16, 22, 22, 16, 5, -30,
    -30, 2, 20, 26, 26, 20, 2, -30,
    -30, 5, 18, 24, 24, 18, 5, -30,
    -30, 0, 14, 20, 20, 14, 0, -30,
    -42, -20, 0, 2, 2, 0, -20, -42,
    -52, -42, -30, -30, -30, -30, -42, -52
  ]);
  PST_EG[N] = PST_MG[N];

  PST_MG[B] = tbl([
    -22, -10, -10, -10, -10, -10, -10, -22,
    -10, 4, 0, 0, 0, 0, 4, -10,
    -10, 10, 12, 12, 12, 12, 10, -10,
    -10, 0, 12, 16, 16, 12, 0, -10,
    -10, 4, 6, 16, 16, 6, 4, -10,
    -10, 0, 12, 10, 10, 12, 0, -10,
    -10, 2, 0, 0, 0, 0, 2, -10,
    -22, -10, -10, -10, -10, -10, -10, -22
  ]);
  PST_EG[B] = tbl([
    -16, -8, -8, -8, -8, -8, -8, -16,
    -8, 0, 0, 0, 0, 0, 0, -8,
    -8, 0, 4, 6, 6, 4, 0, -8,
    -8, 2, 6, 10, 10, 6, 2, -8,
    -8, 2, 6, 10, 10, 6, 2, -8,
    -8, 0, 4, 6, 6, 4, 0, -8,
    -8, 0, 0, 0, 0, 0, 0, -8,
    -16, -8, -8, -8, -8, -8, -8, -16
  ]);

  PST_MG[R] = tbl([
    0, 0, 0, 4, 4, 0, 0, 0,
    10, 15, 15, 15, 15, 15, 15, 10,
    -6, 0, 0, 0, 0, 0, 0, -6,
    -6, 0, 0, 0, 0, 0, 0, -6,
    -6, 0, 0, 0, 0, 0, 0, -6,
    -6, 0, 0, 0, 0, 0, 0, -6,
    -6, 0, 0, 0, 0, 0, 0, -6,
    -2, 0, 0, 2, 2, 0, 0, -2
  ]);
  PST_EG[R] = tbl([
    0, 0, 0, 0, 0, 0, 0, 0,
    12, 14, 14, 14, 14, 14, 14, 12,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0
  ]);

  PST_MG[Q] = tbl([
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 4, 0, 0, 0, 0, -10,
    -10, 4, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 6, 6, 5, 0, -5,
    0, 0, 5, 6, 6, 5, 0, -5,
    -10, 4, 5, 5, 5, 5, 0, -10,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20
  ]);
  PST_EG[Q] = tbl([
    -16, -8, -6, -4, -4, -6, -8, -16,
    -8, 0, 2, 4, 4, 2, 0, -8,
    -6, 2, 6, 8, 8, 6, 2, -6,
    -4, 4, 8, 10, 10, 8, 4, -4,
    -4, 4, 8, 10, 10, 8, 4, -4,
    -6, 2, 6, 8, 8, 6, 2, -6,
    -8, 0, 2, 4, 4, 2, 0, -8,
    -16, -8, -6, -4, -4, -6, -8, -16
  ]);

  PST_MG[K] = tbl([
    -30, -40, -42, -50, -50, -42, -40, -30,
    -30, -40, -42, -50, -50, -42, -40, -30,
    -30, -40, -42, -50, -50, -42, -40, -30,
    -30, -40, -42, -50, -50, -42, -40, -30,
    -20, -30, -32, -42, -42, -32, -30, -20,
    -12, -20, -22, -22, -22, -22, -20, -12,
    18, 18, -4, -8, -8, -4, 18, 18,
    20, 32, 10, -4, -4, 10, 32, 20
  ]);
  PST_EG[K] = tbl([
    -52, -42, -32, -24, -24, -32, -42, -52,
    -32, -22, -12, 0, 0, -12, -22, -32,
    -32, -12, 22, 30, 30, 22, -12, -32,
    -32, -10, 30, 40, 40, 30, -10, -32,
    -32, -10, 30, 40, 40, 30, -10, -32,
    -32, -12, 22, 30, 30, 22, -12, -32,
    -32, -32, -12, -4, -4, -12, -32, -32,
    -52, -36, -32, -28, -28, -32, -36, -52
  ]);

  var PASSED_BONUS = [0, 10, 18, 32, 58, 95, 145, 0];
  var PHASE_W = [0, 0, 1, 1, 2, 4, 0];

  // PST index for a 0x88 square, mirrored for Black.
  var PST_IDX = new Int8Array(128);
  for (var s = 0; s < 128; s++) {
    if (s & 0x88) { PST_IDX[s] = 0; continue; }
    PST_IDX[s] = rankOf(s) * 8 + fileOf(s);
  }

  function evaluate(p) {
    var b = p.board;
    var mg = 0, eg = 0, phase = 0;
    var sq, pc, t, c, idx, r, f;
    var pawnFiles = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
    var pawnRanks = [[], []];      // per colour: list of {file, rank}
    var bishops = [0, 0];
    var kingSq = [p.kings[0], p.kings[1]];

    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      pc = b[sq];
      if (!pc) continue;
      t = typeOf(pc); c = colorOf(pc);
      var ci = c >> 3;
      idx = PST_IDX[sq];
      if (c === BLACK) idx = PST_IDX[sq ^ 0x70]; // mirror ranks for Black
      var sign = c === WHITE ? 1 : -1;

      mg += sign * (VAL_MG[t] + PST_MG[t][idx]);
      eg += sign * (VAL_EG[t] + PST_EG[t][idx]);
      phase += PHASE_W[t];

      if (t === P) {
        f = fileOf(sq); r = rankOf(sq);
        pawnFiles[ci][f]++;
        pawnRanks[ci].push(sq);
      } else if (t === B) bishops[ci]++;
    }

    // pawn structure
    for (c = 0; c < 2; c++) {
      var sign2 = c === 0 ? 1 : -1;
      var list = pawnRanks[c];
      for (var i = 0; i < list.length; i++) {
        var psq = list[i], pf = fileOf(psq), pr = rankOf(psq);
        var doubled = pawnFiles[c][pf] > 1;
        var isolated = (pf === 0 || pawnFiles[c][pf - 1] === 0) && (pf === 7 || pawnFiles[c][pf + 1] === 0);
        var passed = true;
        var opp = pawnRanks[c ^ 1];
        for (var j = 0; j < opp.length; j++) {
          var of = fileOf(opp[j]), orank = rankOf(opp[j]);
          if (Math.abs(of - pf) <= 1) {
            if (c === 0 ? orank > pr : orank < pr) { passed = false; break; }
          }
        }
        if (doubled) { mg -= sign2 * 10; eg -= sign2 * 16; }
        if (isolated) { mg -= sign2 * 12; eg -= sign2 * 14; }
        if (passed) {
          var rel = c === 0 ? pr : 7 - pr;
          mg += sign2 * (PASSED_BONUS[rel] * 0.6 | 0);
          eg += sign2 * PASSED_BONUS[rel];
        }
      }
    }

    // bishop pair
    if (bishops[0] >= 2) { mg += 26; eg += 40; }
    if (bishops[1] >= 2) { mg -= 26; eg -= 40; }

    // rook files
    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      pc = b[sq];
      if (!pc || typeOf(pc) !== R) continue;
      c = colorOf(pc) >> 3;
      f = fileOf(sq);
      var own = pawnFiles[c][f], other = pawnFiles[c ^ 1][f];
      var sgn = c === 0 ? 1 : -1;
      if (!own && !other) { mg += sgn * 18; eg += sgn * 10; }
      else if (!own) { mg += sgn * 9; eg += sgn * 6; }
      if ((c === 0 && rankOf(sq) === 6) || (c === 1 && rankOf(sq) === 1)) { mg += sgn * 18; eg += sgn * 12; }
    }

    // king pawn shield (midgame only)
    for (c = 0; c < 2; c++) {
      var ks = kingSq[c];
      if (ks < 0) continue;
      var sgn2 = c === 0 ? 1 : -1;
      var shield = 0;
      var kf = fileOf(ks), kr = rankOf(ks);
      var dir = c === 0 ? 1 : -1;
      for (var df = -1; df <= 1; df++) {
        var ff = kf + df;
        if (ff < 0 || ff > 7) continue;
        var rr = kr + dir;
        if (rr < 0 || rr > 7) continue;
        if (b[C.sq(ff, rr)] === (c === 0 ? WHITE | P : BLACK | P)) shield += 12;
        else if (rr + dir >= 0 && rr + dir <= 7 && b[C.sq(ff, rr + dir)] === (c === 0 ? WHITE | P : BLACK | P)) shield += 6;
      }
      mg += sgn2 * (shield - 18);
    }

    if (phase > 24) phase = 24;
    var score = ((mg * phase) + (eg * (24 - phase))) / 24;
    // small tempo bonus
    score += p.turn === WHITE ? 8 : -8;
    return score | 0;
  }

  // ---------- search ----------
  var TT = new Map();
  var TT_MAX = 300000;
  var KILLER = [];       // [ply][2]
  var HISTORY = new Int32Array(16 * 128);

  var nodes = 0, stopTime = 0, aborted = false;

  function now() { return Date.now(); }

  function clearTables() {
    TT.clear();
    KILLER.length = 0;
    HISTORY.fill(0);
  }

  function scoreMove(p, m, ttMove, ply) {
    if (m === ttMove) return 1000000;
    var flags = C.mFlags(m);
    if (flags & C.F_CAP) {
      var victim = C.mCap(m) & 7;
      var attacker = typeOf(p.board[C.mFrom(m)]);
      return 100000 + VAL_MG[victim] * 8 - VAL_MG[attacker];
    }
    if (C.mPromo(m)) return 90000 + VAL_MG[C.mPromo(m)];
    var k = KILLER[ply];
    if (k) {
      if (m === k[0]) return 80000;
      if (m === k[1]) return 79000;
    }
    return HISTORY[p.board[C.mFrom(m)] * 128 + C.mTo(m)];
  }

  function orderMoves(p, moves, ttMove, ply) {
    var n = moves.length, i, j, scores = new Array(n);
    for (i = 0; i < n; i++) scores[i] = scoreMove(p, moves[i], ttMove, ply);
    // insertion sort: move lists are small
    for (i = 1; i < n; i++) {
      var mv = moves[i], sc = scores[i];
      j = i - 1;
      while (j >= 0 && scores[j] < sc) { moves[j + 1] = moves[j]; scores[j + 1] = scores[j]; j--; }
      moves[j + 1] = mv; scores[j + 1] = sc;
    }
  }

  function isRepetition(p, repKeys) {
    if (!repKeys) return false;
    var key = C.hashKey(p), n = 0;
    for (var i = repKeys.length - 1; i >= 0; i--) {
      if (repKeys[i] === key) { n++; if (n >= 2) return true; }
    }
    return false;
  }

  function quiesce(p, alpha, beta, ply, ctx) {
    nodes++;
    if ((nodes & 2047) === 0 && now() > stopTime) { aborted = true; return alpha; }

    var stand = p.turn === WHITE ? evaluate(p) : -evaluate(p);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 40) return alpha;

    var moves = [];
    C.genMoves(p, moves, true);
    orderMoves(p, moves, 0, ply);
    var us = p.turn, i, m;
    for (i = 0; i < moves.length; i++) {
      m = moves[i];
      var victim = C.mCap(m) & 7;
      // delta pruning
      if (stand + VAL_MG[victim] + 200 < alpha && !C.mPromo(m)) continue;
      C.makeMove(p, m);
      if (C.inCheck(p, us)) { C.unmakeMove(p); continue; }
      var score = -quiesce(p, -beta, -alpha, ply + 1, ctx);
      C.unmakeMove(p);
      if (aborted) return alpha;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(p, depth, alpha, beta, ply, ctx) {
    if ((nodes & 1023) === 0 && now() > stopTime) { aborted = true; return alpha; }
    nodes++;

    var repHit = isRepetition(p, ctx.reps);
    if (repHit) return 0;
    if (p.half >= 100) return 0;
    if (ply > 0 && C.insufficientMaterial(p)) return 0;

    var inCheck = C.inCheck(p, p.turn);
    if (inCheck && ply < 30) depth++;   // check extension
    if (depth <= 0) return quiesce(p, alpha, beta, ply, ctx);

    var key = C.hashKey(p);
    var tt = TT.get(key);
    var ttMove = 0;
    if (tt) {
      ttMove = tt.move;
      if (tt.depth >= depth && ply > 0) {
        if (tt.flag === 0) return tt.score;
        if (tt.flag === 1 && tt.score <= alpha) return tt.score;
        if (tt.flag === 2 && tt.score >= beta) return tt.score;
      }
    }

    // null move pruning
    if (!inCheck && depth >= 3 && ply > 0 && !ctx.noNull && hasBigPiece(p)) {
      var epSave = p.ep, h1 = p.h1, h2 = p.h2, turn = p.turn;
      p.turn ^= 8; p.ep = -1;
      p.h1 ^= C.Z_SIDE; p.h2 ^= C.Z_SIDE2;
      var nullScore = -negamax(p, depth - 3, -beta, -beta + 1, ply + 1, ctx);
      p.turn = turn; p.ep = epSave; p.h1 = h1; p.h2 = h2;
      if (aborted) return alpha;
      if (nullScore >= beta) return beta;
    }

    var moves = [];
    C.genMoves(p, moves, false);
    orderMoves(p, moves, ttMove, ply);
    var us = p.turn, best = -INF, bestMove = 0, legalCount = 0, i, m, score;
    var alphaOrig = alpha;

    for (i = 0; i < moves.length; i++) {
      m = moves[i];
      C.makeMove(p, m);
      if (C.inCheck(p, us)) { C.unmakeMove(p); continue; }
      legalCount++;
      var isQuiet = !(C.mFlags(m) & C.F_CAP) && !C.mPromo(m);

      var reduction = 0;
      if (depth >= 3 && legalCount > 3 && isQuiet && !inCheck) {
        reduction = 1;
        if (legalCount > 6 && depth >= 5) reduction = 2;
      }

      if (legalCount === 1) {
        score = -negamax(p, depth - 1, -beta, -alpha, ply + 1, ctx);
      } else {
        score = -negamax(p, depth - 1 - reduction, -alpha - 1, -alpha, ply + 1, ctx);
        if (!aborted && score > alpha && (reduction > 0 || score < beta)) {
          score = -negamax(p, depth - 1, -beta, -alpha, ply + 1, ctx);
        }
      }
      C.unmakeMove(p);
      if (aborted) return alpha;

      if (score > best) { best = score; bestMove = m; }
      if (score > alpha) {
        alpha = score;
        if (isQuiet) HISTORY[p.board[C.mFrom(m)] * 128 + C.mTo(m)] += depth * depth;
      }
      if (alpha >= beta) {
        if (isQuiet) {
          var k = KILLER[ply] || (KILLER[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
        }
        break;
      }
    }

    if (legalCount === 0) {
      return inCheck ? -MATE + ply : 0;
    }

    var flag = best <= alphaOrig ? 1 : (best >= beta ? 2 : 0);
    if (!aborted) {
      if (TT.size > TT_MAX) TT.clear();
      TT.set(key, { depth: depth, score: best, flag: flag, move: bestMove });
    }
    return best;
  }

  function hasBigPiece(p) {
    var b = p.board, s, pc;
    for (s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      pc = b[s];
      if (!pc || colorOf(pc) !== p.turn) continue;
      var t = typeOf(pc);
      if (t === Q || t === R || t === B || t === N) return true;
    }
    return false;
  }

  // Root search: iterative deepening over legal moves.
  function think(p, opts) {
    opts = opts || {};
    var onDepth = opts.onDepth || null;
    var budget = opts.time || 1000;
    var maxDepth = opts.depth || 64;
    var noise = opts.noise || 0;
    var repKeys = opts.reps || null;

    clearTables();
    nodes = 0; aborted = false;
    stopTime = now() + budget;

    var legal = C.legalMoves(p);
    if (!legal.length) return { move: 0, score: 0, depth: 0, nodes: 0 };

    var ctx = { reps: repKeys };
    var bestMove = legal[0], bestScore = 0, reachedDepth = 0;
    var rootScores = null;

    for (var depth = 1; depth <= maxDepth; depth++) {
      var alpha = -INF, beta = INF;
      var localBest = 0, localScore = -INF;
      var scores = new Array(legal.length);
      var ordered = legal.slice();
      // order by previous iteration scores
      if (rootScores) {
        var pairs = ordered.map(function (mv, i) { return { m: mv, s: rootScores[i] }; });
        pairs.sort(function (a, b) { return b.s - a.s; });
        ordered = pairs.map(function (o) { return o.m; });
      }

      for (var i = 0; i < ordered.length; i++) {
        var m = ordered[i];
        C.makeMove(p, m);
        var sc;
        if (i === 0) sc = -negamax(p, depth - 1, -beta, -alpha, 1, ctx);
        else {
          sc = -negamax(p, depth - 1, -alpha - 1, -alpha, 1, ctx);
          if (!aborted && sc > alpha) sc = -negamax(p, depth - 1, -beta, -alpha, 1, ctx);
        }
        C.unmakeMove(p);
        if (aborted) break;
        scores[i] = sc;
        if (sc > localScore) { localScore = sc; localBest = m; }
        if (sc > alpha) alpha = sc;
      }

      if (aborted) {
        if (depth === 1) {
          // nothing completed: fall back to a legal move
          break;
        }
        break;
      }

      reachedDepth = depth;
      bestScore = localScore;
      bestMove = localBest;
      rootScores = scores;
      if (onDepth) onDepth(depth, bestScore, bestMove);

      if (Math.abs(bestScore) > MATE - 100) break;
      if (now() > stopTime - budget * 0.25) break; // not enough time for another ply
    }

    if (!bestMove) bestMove = legal[0];

    // Pick among near-equal moves so games differ, and weaker levels wobble.
    if (noise > 0 && rootScores && legal.length > 1) {
      var cand = [];
      for (var j = 0; j < legal.length; j++) {
        if (rootScores[j] !== undefined && rootScores[j] >= bestScore - noise) cand.push(legal[j]);
      }
      if (cand.length > 1) bestMove = cand[Math.floor(Math.random() * cand.length)];
    }

    return { move: bestMove, score: bestScore, depth: reachedDepth, nodes: nodes, best: bestMove };
  }

  // ---------- difficulty ----------
  /* الترتيب مقاس مش مظبوط بالإيد: كل مستوى لعب اللي بعده ماتشات متساوية
     (٣٠ ماتش للحاجات الخفيفة، ١٠ للأتقل)، والحكم بالمادة والتقييم لو النقلات خلصت.
     النتيجة: الإعداد القديم «سهل» (عمق ٢) طلع أضعف من «مبتدئ» (عمق ١)، فاتقدّم للأول.
     المستوى القديم «قوي» اتشال لأنه ما اتقاسش. */
  /* ترتيب ١ و٢ زي ما القياس القديم سابه (٣٠ ماتش): عمق ٢ مع ضوضاء قليلة طلع
     أضعف من عمق ١ مع ضوضاء أكتر، فالعمق ٢ فضل على «مبتدئ».
     اللي اتغير: كان فيه فجوة بين ٢ و٣ - بوت بياخد القطع السايبة بيكسب ١ و٢
     ويخسر قدام ٣ صفر من ٤، يعني مفيش درجة في النص. اتضافت درجة ٣ بتغلط
     أقل من ٢ وبتحسب أعمق منها، و«خبير» بقى ٤. */
  var LEVELS = [
    { id: 1, name: 'مبتدئ', depth: 2, time: 180,  noise: 80,  blunder: 0.10 },
    { id: 2, name: 'سهل',   depth: 1, time: 60,   noise: 130, blunder: 0.22 },
    { id: 3, name: 'متوسط', depth: 3, time: 700,  noise: 60,  blunder: 0.06 },
    { id: 4, name: 'خبير',  depth: 8, time: 1100, noise: 0,   blunder: 0 }
  ];

  /* غلطة بني آدم، مش حركة عشوائية: بنختار من الحركات اللي بتخسر بين ٨٠ و٤٥٠
     سنت (بتسيب قطعة أو بتفوت خطة)، وبنسيب الحركات الكارثية (تسريب وزير)
     بره الاختيار. المستويات الضعيفة بتفوت فرص، مش بتهدي قطع. */
  function wobble(p, legal) {
    var best = -INF, scored = [], i;
    var us = p.turn;
    for (i = 0; i < legal.length; i++) {
      C.makeMove(p, legal[i]);
      /* evaluate بترجع من ناحية الأبيض دايمًا، فبنقلبها لناحية اللي بيلعب */
      var sc = (us === WHITE ? 1 : -1) * evaluate(p);
      C.unmakeMove(p);
      scored.push({ m: legal[i], sc: sc });
      if (sc > best) best = sc;
    }
    var band = [];
    for (i = 0; i < scored.length; i++) {
      var loss = best - scored[i].sc;
      if (loss >= 80 && loss <= 450) band.push(scored[i].m);
    }
    if (!band.length) return 0;
    return band[Math.floor(Math.random() * band.length)];
  }

  function bookMove(p) {
    var B = root.CHESS_BOOK;
    if (!B) return 0;
    var f = C.toFen(p).split(' ');
    var list = B[f.slice(0, 4).join(' ')];
    if (!list || !list.length) return 0;
    var uci = list[Math.floor(Math.random() * list.length)];
    var legal = C.legalMoves(p), i;
    for (i = 0; i < legal.length; i++) if (C.moveStr(legal[i]) === uci) return legal[i];
    return 0;
  }

  function chooseMove(p, level, repKeys, onDepth) {
    var cfg = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, (level | 0) - 1))];
    var legal = C.legalMoves(p);
    if (!legal.length) return { move: 0, info: null };
    if (legal.length === 1) return { move: legal[0], info: { depth: 0, nodes: 0, score: 0 } };

    var bm = bookMove(p);
    if (bm) return { move: bm, info: { depth: 0, nodes: 0, score: 0, book: true } };

    if (cfg.blunder > 0 && Math.random() < cfg.blunder) {
      var pick = wobble(p, legal);
      if (pick) return { move: pick, info: { depth: 0, nodes: 0, score: 0, blunder: true } };
    }

    var res = think(p, { depth: cfg.depth, time: cfg.time, noise: cfg.noise, reps: repKeys, onDepth: onDepth });
    return { move: res.move, info: res };
  }

  root.CHESS_AI = {
    evaluate: evaluate,
    think: think,
    chooseMove: chooseMove,
    LEVELS: LEVELS,
    MATE: MATE,
    clearTables: clearTables
  };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
