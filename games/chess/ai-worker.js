/* شطرنج — the opponent runs off the main thread so the board never freezes.
   The worker owns a copy of the position; the page re-checks legality. */
importScripts('engine.js', 'book.js', 'ai.js');

self.onmessage = function (e) {
  var d = e.data || {};
  if (!d.fen) return;
  var p = self.CHESS.create();
  self.CHESS.loadFen(p, d.fen);
  p.reps = d.reps || [];
  var res = self.CHESS_AI.chooseMove(p, d.level, d.reps || [], function (depth, score) {
    self.postMessage({ type: 'progress', depth: depth, score: score });
  });
  self.postMessage({ id: d.id, move: res.move, info: res.info || {} });
};
