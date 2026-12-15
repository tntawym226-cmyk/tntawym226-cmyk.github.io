/* شطرنج — rules engine.
   Complete legal chess: castling, en passant, promotion, check, checkmate,
   stalemate, threefold repetition, fifty-move rule, insufficient material.
   Board is 0x88 (128 cells, off-board test is `s & 0x88`).
   Works in a page and in a worker (importScripts) alike. */
(function (root) {
  'use strict';

  var WHITE = 0, BLACK = 8;
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;

  var CASTLE_WK = 1, CASTLE_WQ = 2, CASTLE_BK = 4, CASTLE_BQ = 8;

  // move flags
  var F_CAP = 1, F_EP = 2, F_CASTLE = 4, F_DPP = 8;

  var KNIGHT_OFF = [-33, -31, -18, -14, 14, 18, 31, 33];
  var BISHOP_OFF = [-17, -15, 15, 17];
  var ROOK_OFF = [-16, -1, 1, 16];
  var KING_OFF = [-17, -16, -15, -1, 1, 15, 16, 17];

  function onBoard(s) { return (s & 0x88) === 0; }
  function fileOf(s) { return s & 15; }
  function rankOf(s) { return s >> 4; }
  function typeOf(p) { return p & 7; }
  function colorOf(p) { return p & 8; }
  function sq(file, rank) { return rank * 16 + file; }

  // ---------- zobrist ----------
  // Deterministic 32-bit PRNG so hashes are stable across loads.
  var rngState = 0x2f6e2b1;
  function rnd32() {
    rngState ^= rngState << 13; rngState |= 0;
    rngState ^= rngState >>> 17;
    rngState ^= rngState << 5; rngState |= 0;
    return rngState | 0;
  }
  var Z_PIECE = new Int32Array(16 * 128);
  var Z_PIECE2 = new Int32Array(16 * 128);
  var Z_SIDE = rnd32(), Z_SIDE2 = rnd32();
  var Z_CASTLE = new Int32Array(16), Z_CASTLE2 = new Int32Array(16);
  var Z_EP = new Int32Array(16), Z_EP2 = new Int32Array(16);
  (function seed() {
    for (var i = 0; i < 16 * 128; i++) { Z_PIECE[i] = rnd32(); Z_PIECE2[i] = rnd32(); }
    for (var c = 0; c < 16; c++) { Z_CASTLE[c] = rnd32(); Z_CASTLE2[c] = rnd32(); Z_EP[c] = rnd32(); Z_EP2[c] = rnd32(); }
  })();

  function hashKey(p) { return (p.h1 >>> 0) * 2097152 + (p.h2 & 0x1fffff); }

  // ---------- position ----------
  function create() {
    return {
      board: new Int8Array(128),
      turn: WHITE,
      castle: 0,
      ep: -1,
      half: 0,
      full: 1,
      kings: [-1, -1],       // index 0 white, 1 black
      h1: 0, h2: 0,
      stack: [],
      reps: []               // hash keys of positions already reached (for repetition)
    };
  }

  function clearBoard(p) {
    p.board.fill(0);
    p.turn = WHITE; p.castle = 0; p.ep = -1; p.half = 0; p.full = 1;
    p.kings[0] = -1; p.kings[1] = -1;
    p.h1 = 0; p.h2 = 0; p.stack.length = 0; p.reps.length = 0;
  }

  function put(p, s, piece) {
    p.board[s] = piece;
    if (typeOf(piece) === K) p.kings[colorOf(piece) >> 3] = s;
  }

  function recomputeHash(p) {
    var h1 = 0, h2 = 0, s, pc;
    for (s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      pc = p.board[s];
      if (pc) { h1 ^= Z_PIECE[pc * 128 + s]; h2 ^= Z_PIECE2[pc * 128 + s]; }
    }
    if (p.turn === BLACK) { h1 ^= Z_SIDE; h2 ^= Z_SIDE2; }
    h1 ^= Z_CASTLE[p.castle]; h2 ^= Z_CASTLE2[p.castle];
    if (p.ep >= 0) { h1 ^= Z_EP[fileOf(p.ep)]; h2 ^= Z_EP2[fileOf(p.ep)]; }
    p.h1 = h1; p.h2 = h2;
  }

  // ---------- FEN ----------
  var FEN_START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  var FROM_CHAR = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
  var TO_CHAR = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

  function loadFen(p, fen) {
    clearBoard(p);
    var parts = String(fen).trim().split(/\s+/);
    var rows = parts[0].split('/');
    for (var r = 0; r < 8; r++) {
      var row = rows[r], f = 0, rank = 7 - r;
      for (var i = 0; i < row.length; i++) {
        var ch = row[i];
        if (ch >= '1' && ch <= '8') { f += +ch; continue; }
        var lower = ch.toLowerCase();
        var t = FROM_CHAR[lower];
        if (!t) continue;
        put(p, sq(f, rank), t | (ch === lower ? BLACK : WHITE));
        f++;
      }
    }
    p.turn = (parts[1] === 'b') ? BLACK : WHITE;
    var cr = parts[2] || '-';
    p.castle = 0;
    if (cr.indexOf('K') >= 0) p.castle |= CASTLE_WK;
    if (cr.indexOf('Q') >= 0) p.castle |= CASTLE_WQ;
    if (cr.indexOf('k') >= 0) p.castle |= CASTLE_BK;
    if (cr.indexOf('q') >= 0) p.castle |= CASTLE_BQ;
    var epStr = parts[3] || '-';
    p.ep = (epStr.length === 2 && epStr[0] !== '-') ? sq(epStr.charCodeAt(0) - 97, +epStr[1] - 1) : -1;
    p.half = parts[4] ? +parts[4] : 0;
    p.full = parts[5] ? +parts[5] : 1;
    recomputeHash(p);
    p.reps = [hashKey(p)];
    return p;
  }

  function toFen(p) {
    var out = '';
    for (var r = 7; r >= 0; r--) {
      var empty = 0;
      for (var f = 0; f < 8; f++) {
        var pc = p.board[sq(f, r)];
        if (!pc) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        var ch = TO_CHAR[typeOf(pc)];
        out += colorOf(pc) === WHITE ? ch.toUpperCase() : ch;
      }
      if (empty) out += empty;
      if (r) out += '/';
    }
    out += ' ' + (p.turn === WHITE ? 'w' : 'b') + ' ';
    var cr = '';
    if (p.castle & CASTLE_WK) cr += 'K';
    if (p.castle & CASTLE_WQ) cr += 'Q';
    if (p.castle & CASTLE_BK) cr += 'k';
    if (p.castle & CASTLE_BQ) cr += 'q';
    out += (cr || '-');
    if (p.ep >= 0) out += ' ' + 'abcdefgh'[fileOf(p.ep)] + (rankOf(p.ep) + 1);
    else out += ' -';
    out += ' ' + p.half + ' ' + p.full;
    return out;
  }

  // ---------- attacks ----------
  function attacked(p, target, by) {
    var b = p.board, s, t, off, i;

    // pawns
    if (by === WHITE) {
      s = target - 17; if (onBoard(s) && b[s] === (WHITE | P)) return true;
      s = target - 15; if (onBoard(s) && b[s] === (WHITE | P)) return true;
    } else {
      s = target + 17; if (onBoard(s) && b[s] === (BLACK | P)) return true;
      s = target + 15; if (onBoard(s) && b[s] === (BLACK | P)) return true;
    }

    // knights
    for (i = 0; i < 8; i++) {
      t = target + KNIGHT_OFF[i];
      if (onBoard(t) && b[t] === (by | N)) return true;
    }

    // king
    for (i = 0; i < 8; i++) {
      t = target + KING_OFF[i];
      if (onBoard(t) && b[t] === (by | K)) return true;
    }

    // bishops / queens
    for (i = 0; i < 4; i++) {
      off = BISHOP_OFF[i]; t = target + off;
      while (onBoard(t)) {
        var pc = b[t];
        if (pc) {
          if (colorOf(pc) === by && (typeOf(pc) === B || typeOf(pc) === Q)) return true;
          break;
        }
        t += off;
      }
    }

    // rooks / queens
    for (i = 0; i < 4; i++) {
      off = ROOK_OFF[i]; t = target + off;
      while (onBoard(t)) {
        var pc2 = b[t];
        if (pc2) {
          if (colorOf(pc2) === by && (typeOf(pc2) === R || typeOf(pc2) === Q)) return true;
          break;
        }
        t += off;
      }
    }
    return false;
  }

  function inCheck(p, color) {
    var k = p.kings[color >> 3];
    if (k < 0) return false;
    return attacked(p, k, color ^ 8);
  }

  // ---------- move encoding ----------
  function mk(from, to, promo, flags, captured) {
    return from | (to << 7) | (promo << 14) | (flags << 17) | (captured << 21);
  }
  function mFrom(m) { return m & 127; }
  function mTo(m) { return (m >> 7) & 127; }
  function mPromo(m) { return (m >> 14) & 7; }
  function mFlags(m) { return (m >> 17) & 15; }
  function mCap(m) { return (m >> 21) & 15; }

  function moveStr(m) {
    var s = 'abcdefgh'[fileOf(mFrom(m))] + (rankOf(mFrom(m)) + 1) +
      'abcdefgh'[fileOf(mTo(m))] + (rankOf(mTo(m)) + 1);
    var pr = mPromo(m);
    if (pr) s += TO_CHAR[pr];
    return s;
  }

  // ---------- move generation ----------
  var PROMO_TYPES = [Q, R, B, N];

  function genMoves(p, out, capturesOnly) {
    var b = p.board, us = p.turn, them = us ^ 8, s, t, pc, i, off, tp;
    out.length = 0;

    for (s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      pc = b[s];
      if (!pc || colorOf(pc) !== us) continue;
      var type = typeOf(pc);

      if (type === P) {
        var fwd = us === WHITE ? 16 : -16;
        var startRank = us === WHITE ? 1 : 6;
        var promoRank = us === WHITE ? 7 : 0;
        var one = s + fwd;

        if (!capturesOnly && onBoard(one) && !b[one]) {
          if (rankOf(one) === promoRank) {
            for (i = 0; i < 4; i++) out.push(mk(s, one, PROMO_TYPES[i], 0, 0));
          } else {
            out.push(mk(s, one, 0, 0, 0));
            var two = one + fwd;
            if (rankOf(s) === startRank && !b[two]) out.push(mk(s, two, 0, F_DPP, 0));
          }
        }

        for (i = -1; i <= 1; i += 2) {
          t = s + fwd + i;
          if (!onBoard(t)) continue;
          tp = b[t];
          if (tp && colorOf(tp) === them) {
            if (rankOf(t) === promoRank) {
              for (var j = 0; j < 4; j++) out.push(mk(s, t, PROMO_TYPES[j], F_CAP, tp));
            } else {
              out.push(mk(s, t, 0, F_CAP, tp));
            }
          } else if (!tp && t === p.ep) {
            out.push(mk(s, t, 0, F_CAP | F_EP, them | P));
          }
        }
        continue;
      }

      if (type === N || type === K) {
        var offs = type === N ? KNIGHT_OFF : KING_OFF;
        for (i = 0; i < 8; i++) {
          t = s + offs[i];
          if (!onBoard(t)) continue;
          tp = b[t];
          if (tp) {
            if (colorOf(tp) === them) out.push(mk(s, t, 0, F_CAP, tp));
          } else if (!capturesOnly) {
            out.push(mk(s, t, 0, 0, 0));
          }
        }
        continue;
      }

      var dirs = type === B ? BISHOP_OFF : type === R ? ROOK_OFF : KING_OFF;
      for (i = 0; i < dirs.length; i++) {
        off = dirs[i]; t = s + off;
        while (onBoard(t)) {
          tp = b[t];
          if (tp) {
            if (colorOf(tp) === them) out.push(mk(s, t, 0, F_CAP, tp));
            break;
          }
          if (!capturesOnly) out.push(mk(s, t, 0, 0, 0));
          t += off;
        }
      }
    }

    if (!capturesOnly) {
      // castling
      if (us === WHITE) {
        if ((p.castle & CASTLE_WK) && !b[sq(5, 0)] && !b[sq(6, 0)] && b[sq(4, 0)] === (WHITE | K) &&
          !attacked(p, sq(4, 0), BLACK) && !attacked(p, sq(5, 0), BLACK) && !attacked(p, sq(6, 0), BLACK)) {
          out.push(mk(sq(4, 0), sq(6, 0), 0, F_CASTLE, 0));
        }
        if ((p.castle & CASTLE_WQ) && !b[sq(3, 0)] && !b[sq(2, 0)] && !b[sq(1, 0)] && b[sq(4, 0)] === (WHITE | K) &&
          !attacked(p, sq(4, 0), BLACK) && !attacked(p, sq(3, 0), BLACK) && !attacked(p, sq(2, 0), BLACK)) {
          out.push(mk(sq(4, 0), sq(2, 0), 0, F_CASTLE, 0));
        }
      } else {
        if ((p.castle & CASTLE_BK) && !b[sq(5, 7)] && !b[sq(6, 7)] && b[sq(4, 7)] === (BLACK | K) &&
          !attacked(p, sq(4, 7), WHITE) && !attacked(p, sq(5, 7), WHITE) && !attacked(p, sq(6, 7), WHITE)) {
          out.push(mk(sq(4, 7), sq(6, 7), 0, F_CASTLE, 0));
        }
        if ((p.castle & CASTLE_BQ) && !b[sq(3, 7)] && !b[sq(2, 7)] && !b[sq(1, 7)] && b[sq(4, 7)] === (BLACK | K) &&
          !attacked(p, sq(4, 7), WHITE) && !attacked(p, sq(3, 7), WHITE) && !attacked(p, sq(2, 7), WHITE)) {
          out.push(mk(sq(4, 7), sq(2, 7), 0, F_CASTLE, 0));
        }
      }
    }
    return out;
  }

  // ---------- make / unmake ----------
  function makeMove(p, m) {
    var b = p.board;
    var from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = (m >> 17) & 15;
    var piece = b[from];
    var us = p.turn, them = us ^ 8;
    var h1 = p.h1, h2 = p.h2;

    p.stack.push({
      m: m, castle: p.castle, ep: p.ep, half: p.half, full: p.full, h1: h1, h2: h2,
      wk: p.kings[0], bk: p.kings[1]
    });

    // clear ep hash
    if (p.ep >= 0) { h1 ^= Z_EP[fileOf(p.ep)]; h2 ^= Z_EP2[fileOf(p.ep)]; }

    var capSq = -1;
    if (flags & F_EP) {
      capSq = to + (us === WHITE ? -16 : 16);
      var epPawn = b[capSq];
      b[capSq] = 0;
      h1 ^= Z_PIECE[epPawn * 128 + capSq]; h2 ^= Z_PIECE2[epPawn * 128 + capSq];
    } else if (flags & F_CAP) {
      capSq = to;
      var capPiece = b[to];
      h1 ^= Z_PIECE[capPiece * 128 + to]; h2 ^= Z_PIECE2[capPiece * 128 + to];
    }

    // move the piece
    b[from] = 0;
    h1 ^= Z_PIECE[piece * 128 + from]; h2 ^= Z_PIECE2[piece * 128 + from];
    var placed = promo ? (us | promo) : piece;
    b[to] = placed;
    h1 ^= Z_PIECE[placed * 128 + to]; h2 ^= Z_PIECE2[placed * 128 + to];

    if (typeOf(piece) === K) p.kings[us >> 3] = to;

    // rook on castling
    if (flags & F_CASTLE) {
      var rf, rt;
      if (to === sq(6, 0)) { rf = sq(7, 0); rt = sq(5, 0); }
      else if (to === sq(2, 0)) { rf = sq(0, 0); rt = sq(3, 0); }
      else if (to === sq(6, 7)) { rf = sq(7, 7); rt = sq(5, 7); }
      else { rf = sq(0, 7); rt = sq(3, 7); }
      var rook = b[rf];
      b[rf] = 0; b[rt] = rook;
      h1 ^= Z_PIECE[rook * 128 + rf] ^ Z_PIECE[rook * 128 + rt];
      h2 ^= Z_PIECE2[rook * 128 + rf] ^ Z_PIECE2[rook * 128 + rt];
    }

    // castling rights
    var oldCastle = p.castle;
    if (p.castle) {
      if (from === sq(4, 0) || to === sq(0, 0)) p.castle &= ~CASTLE_WQ;
      if (from === sq(4, 0) || to === sq(7, 0)) p.castle &= ~CASTLE_WK;
      if (from === sq(0, 0)) p.castle &= ~CASTLE_WQ;
      if (from === sq(7, 0)) p.castle &= ~CASTLE_WK;
      if (from === sq(4, 7) || to === sq(0, 7)) p.castle &= ~CASTLE_BQ;
      if (from === sq(4, 7) || to === sq(7, 7)) p.castle &= ~CASTLE_BK;
      if (from === sq(0, 7)) p.castle &= ~CASTLE_BQ;
      if (from === sq(7, 7)) p.castle &= ~CASTLE_BK;
      if (p.castle !== oldCastle) {
        h1 ^= Z_CASTLE[oldCastle] ^ Z_CASTLE[p.castle];
        h2 ^= Z_CASTLE2[oldCastle] ^ Z_CASTLE2[p.castle];
      }
    }

    // ep square
    p.ep = (flags & F_DPP) ? (from + (us === WHITE ? 16 : -16)) : -1;
    if (p.ep >= 0) { h1 ^= Z_EP[fileOf(p.ep)]; h2 ^= Z_EP2[fileOf(p.ep)]; }

    // clocks
    if (typeOf(piece) === P || (flags & F_CAP)) p.half = 0; else p.half++;
    if (us === BLACK) p.full++;

    p.turn = them;
    h1 ^= Z_SIDE; h2 ^= Z_SIDE2;
    p.h1 = h1; p.h2 = h2;
    return p;
  }

  function unmakeMove(p) {
    var u = p.stack.pop();
    if (!u) return p;
    var b = p.board;
    var m = u.m;
    var from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = (m >> 17) & 15, cap = (m >> 21) & 15;
    var us = p.turn ^ 8; // side that made the move
    var piece = b[to];

    if (promo) { piece = us | P; }
    b[from] = piece;
    b[to] = 0;

    if (flags & F_EP) {
      b[to + (us === WHITE ? -16 : 16)] = us ^ 8 | P;
    } else if (flags & F_CAP) {
      b[to] = cap;
    }

    if (flags & F_CASTLE) {
      var rf, rt;
      if (to === sq(6, 0)) { rf = sq(7, 0); rt = sq(5, 0); }
      else if (to === sq(2, 0)) { rf = sq(0, 0); rt = sq(3, 0); }
      else if (to === sq(6, 7)) { rf = sq(7, 7); rt = sq(5, 7); }
      else { rf = sq(0, 7); rt = sq(3, 7); }
      b[rf] = b[rt]; b[rt] = 0;
    }

    p.castle = u.castle; p.ep = u.ep; p.half = u.half; p.full = u.full;
    p.h1 = u.h1; p.h2 = u.h2;
    p.kings[0] = u.wk; p.kings[1] = u.bk;
    p.turn = us;
    return p;
  }

  // ---------- legal moves ----------
  function legalMoves(p) {
    var pseudo = [], legal = [], i, m;
    genMoves(p, pseudo, false);
    var us = p.turn;
    for (i = 0; i < pseudo.length; i++) {
      m = pseudo[i];
      makeMove(p, m);
      if (!inCheck(p, us)) legal.push(m);
      unmakeMove(p);
    }
    return legal;
  }

  function legalMovesFrom(p, from) {
    var all = legalMoves(p), out = [], i;
    for (i = 0; i < all.length; i++) if (mFrom(all[i]) === from) out.push(all[i]);
    return out;
  }

  function perft(p, depth) {
    if (depth === 0) return 1;
    var moves = [], total = 0, i;
    genMoves(p, moves, false);
    var us = p.turn;
    for (i = 0; i < moves.length; i++) {
      makeMove(p, moves[i]);
      if (!inCheck(p, us)) {
        if (depth === 1) total++;
        else total += perft(p, depth - 1);
      }
      unmakeMove(p);
    }
    return total;
  }

  // ---------- game state ----------
  function insufficientMaterial(p) {
    var b = p.board, s, pc, counts = { 0: [], 8: [] }, bishops = { 0: [], 8: [] };
    for (s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      pc = b[s];
      if (!pc) continue;
      var t = typeOf(pc), c = colorOf(pc);
      if (t === K) continue;
      if (t === P || t === R || t === Q) return false;
      counts[c].push(t);
      if (t === B) bishops[c].push((fileOf(s) + rankOf(s)) & 1);
    }
    var w = counts[0], bl = counts[8];
    // K vs K
    if (w.length === 0 && bl.length === 0) return true;
    // K+B or K+N vs bare king
    if (w.length + bl.length === 1) return true;
    // K+B vs K+B same colour squares
    if (w.length === 1 && bl.length === 1 && w[0] === B && bl[0] === B && bishops[0][0] === bishops[8][0]) return true;
    // K+N+N vs bare king is not a forced mate but is not dead either: treat as draw-ish only for same side? keep playable.
    return false;
  }

  function repetitionCount(p) {
    var key = hashKey(p), n = 0, i;
    for (i = 0; i < p.reps.length; i++) if (p.reps[i] === key) n++;
    return n;
  }

  function status(p) {
    var moves = legalMoves(p);
    var check = inCheck(p, p.turn);
    if (moves.length === 0) {
      return { over: true, result: check ? (p.turn === WHITE ? 'black' : 'white') : 'draw', reason: check ? 'checkmate' : 'stalemate', check: check, moves: moves };
    }
    if (p.half >= 100) return { over: true, result: 'draw', reason: 'fifty', check: check, moves: moves };
    if (repetitionCount(p) >= 3) return { over: true, result: 'draw', reason: 'repetition', check: check, moves: moves };
    if (insufficientMaterial(p)) return { over: true, result: 'draw', reason: 'material', check: check, moves: moves };
    return { over: false, result: null, reason: null, check: check, moves: moves };
  }

  // Push a move with legality + repetition bookkeeping.
  function play(p, m) {
    var legal = legalMoves(p), i, found = false;
    for (i = 0; i < legal.length; i++) if (legal[i] === m) { found = true; break; }
    if (!found) return false;
    makeMove(p, m);
    p.reps.push(hashKey(p));
    return true;
  }

  // ---------- SAN ----------
  function toSan(p, m) {
    var from = mFrom(m), to = mTo(m), flags = mFlags(m), promo = mPromo(m);
    var piece = p.board[from];
    var type = typeOf(piece);
    var legal = legalMoves(p);
    var san = '';

    if (flags & F_CASTLE) {
      san = (fileOf(to) === 6) ? 'O-O' : 'O-O-O';
    } else if (type === P) {
      if (flags & F_CAP) san = 'abcdefgh'[fileOf(from)] + 'x';
      san += 'abcdefgh'[fileOf(to)] + (rankOf(to) + 1);
      if (promo) san += '=' + TO_CHAR[promo].toUpperCase();
    } else {
      san = TO_CHAR[type].toUpperCase();
      // disambiguation
      var sameFile = false, sameRank = false, ambiguous = false, i;
      for (i = 0; i < legal.length; i++) {
        var o = legal[i];
        if (o === m) continue;
        if (mTo(o) !== to) continue;
        var op = p.board[mFrom(o)];
        if (typeOf(op) !== type) continue;
        ambiguous = true;
        if (fileOf(mFrom(o)) === fileOf(from)) sameFile = true;
        if (rankOf(mFrom(o)) === rankOf(from)) sameRank = true;
      }
      if (ambiguous) {
        if (!sameFile) san += 'abcdefgh'[fileOf(from)];
        else if (!sameRank) san += (rankOf(from) + 1);
        else san += 'abcdefgh'[fileOf(from)] + (rankOf(from) + 1);
      }
      if (flags & F_CAP) san += 'x';
      san += 'abcdefgh'[fileOf(to)] + (rankOf(to) + 1);
    }

    makeMove(p, m);
    var st = status(p);
    if (st.over && st.reason === 'checkmate') san += '#';
    else if (st.check) san += '+';
    unmakeMove(p);
    return san;
  }

  root.CHESS = {
    WHITE: WHITE, BLACK: BLACK,
    P: P, N: N, B: B, R: R, Q: Q, K: K,
    F_CAP: F_CAP, F_EP: F_EP, F_CASTLE: F_CASTLE, F_DPP: F_DPP,
    sq: sq, onBoard: onBoard, fileOf: fileOf, rankOf: rankOf,
    typeOf: typeOf, colorOf: colorOf,
    create: create, loadFen: loadFen, toFen: toFen, FEN_START: FEN_START,
    attacked: attacked, inCheck: inCheck,
    mk: mk, mFrom: mFrom, mTo: mTo, mPromo: mPromo, mFlags: mFlags, mCap: mCap, moveStr: moveStr,
    genMoves: genMoves, makeMove: makeMove, unmakeMove: unmakeMove,
    legalMoves: legalMoves, legalMovesFrom: legalMovesFrom,
    perft: perft, status: status, play: play, toSan: toSan,
    hashKey: hashKey, insufficientMaterial: insufficientMaterial,
    Z_PIECE: Z_PIECE, Z_PIECE2: Z_PIECE2, Z_SIDE: Z_SIDE, Z_SIDE2: Z_SIDE2,
    Z_CASTLE: Z_CASTLE, Z_CASTLE2: Z_CASTLE2, Z_EP: Z_EP, Z_EP2: Z_EP2
  };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
