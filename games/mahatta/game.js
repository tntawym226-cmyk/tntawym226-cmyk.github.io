/* محطة (MAHATTA) — a metro-line game you draw with your finger. */
(function () {
'use strict';

/* ---------------- helpers ---------------- */
var AR = '٠١٢٣٤٥٦٧٨٩';
function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
function of(x, y) { return '<bdi>' + ar(x) + ' من ' + ar(y) + '</bdi>'; }
function pad2(n) { return (n < 10 ? '٠' : ar(Math.floor(n / 10))) + AR[n % 10]; }
function mmss(s) { s = Math.max(0, Math.ceil(s)); return ar(Math.floor(s / 60)) + ':' + pad2(s % 60); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function $(id) { return document.getElementById(id); }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------------- brand ---------------- */
var B = window.MAHATTA || {};

/* ---------------- storage ---------------- */
var KEY = 'mahatta.v1';
var store = { stars: {}, sound: true, seen: false };
try {
  var raw = localStorage.getItem(KEY);
  if (raw) {
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') {
      if (o.stars && typeof o.stars === 'object') store.stars = o.stars;
      if (typeof o.sound === 'boolean') store.sound = o.sound;
      if (typeof o.seen === 'boolean') store.seen = o.seen;
    }
  }
} catch (e) {}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
}
function starsOf(n) { var v = +store.stars[n]; return v >= 0 && v <= 3 ? v : 0; }
function setStars(n, v) { if (v > starsOf(n)) { store.stars[n] = v; save(); } }

/* ---------------- audio ---------------- */
var actx = null;
function ac() {
  if (!store.sound) return null;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    return actx;
  } catch (e) { return null; }
}
function tone(freq, dur, type, vol, when) {
  var c = ac(); if (!c) return;
  var t0 = c.currentTime + (when || 0);
  var o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
var SFX = {
  board: function () { tone(520, 0.07, 'triangle', 0.09); },
  drop: function () { tone(760, 0.09, 'sine', 0.12); tone(1140, 0.1, 'sine', 0.07, 0.05); },
  draw: function () { tone(340, 0.06, 'square', 0.05); },
  bad: function () { tone(150, 0.16, 'sawtooth', 0.08); },
  win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.1, i * 0.09); }); },
  lose: function () { tone(300, 0.2, 'sine', 0.1); tone(210, 0.32, 'sine', 0.1, 0.14); },
  crowd: function () { tone(190, 0.12, 'square', 0.06); }
};

/* ---------------- station types ---------------- */
var TYPES = [
  { id: 'souk', ar: 'السوق', col: '#39A98F',
    ic: '<path d="M4.4 10.2h15.2L12 4.4z"/><path d="M6.2 10.2v9.4h11.6v-9.4"/><path d="M10.2 19.6v-5h3.6v5"/>' },
  { id: 'gamaa', ar: 'الجامع', col: '#E2CFAE',
    ic: '<path d="M5 19.4v-7.2a7 7 0 0 1 14 0v7.2"/><path d="M12 5.2v1.8"/><path d="M9.2 19.4v-4h5.6v4"/>' },
  { id: 'madrasa', ar: 'المدرسة', col: '#2F7FC1',
    ic: '<path d="M4.6 5.4h6v13.2h-6z"/><path d="M13.4 5.4h6v13.2h-6z"/><path d="M10.6 5.4v13.2"/>' },
  { id: 'mostashfa', ar: 'المستشفى', col: '#C4703F',
    ic: '<path d="M9.4 4.8h5.2v4.6h4.6v5.2h-4.6v4.6H9.4v-4.6H4.8V9.4h4.6z"/>' },
  { id: 'ahwa', ar: 'القهوة', col: '#8A6FB0',
    ic: '<path d="M5.6 8.2h9.2v4.6a4.2 4.2 0 0 1-4.2 4.2h-.8a4.2 4.2 0 0 1-4.2-4.2z"/><path d="M14.8 9.4h2.2a2.1 2.1 0 0 1 0 4.2h-2.2"/><path d="M5 19.8h12"/>' },
  { id: 'tahweel', ar: 'التحويل', col: '#1F7A6B',
    ic: '<path d="M4.6 6.2h6.4v11.6H4.6z"/><path d="M13 6.2h6.4v11.6H13z"/><path d="M7.8 9.6v.1M16.2 9.6v.1"/>' }
];
var TYPE_BY = {}; TYPES.forEach(function (t) { TYPE_BY[t.id] = t; });

var LINES = [
  { id: 0, ar: 'الأزرق', col: '#2F7FC1' },
  { id: 1, ar: 'الأحمر', col: '#C0503F' },
  { id: 2, ar: 'الأخضر', col: '#3E9E6B' },
  { id: 3, ar: 'البرتقالي', col: '#C4703F' },
  { id: 4, ar: 'البنفسجي', col: '#8A6FB0' }
];
var UNLOCK = [0, 0, 0, 12, 30];      /* stars needed to open each line */
var PER_LINE = 10;                   /* shifts per line */
var TOTAL_SHIFTS = (window.MAHATTA_SHIFTS || []).length;
var MAX_STATIONS_PER_LINE = 9;
var CAP = 6;                         /* train capacity */
var CROWD = 8;                       /* waiting passengers that count as crowding */
var DWELL = 0.5;                     /* seconds at a station */
var TRAVERSE = 6.5;                  /* seconds for a train to cross its line */

/* ---------------- shift definition ---------------- */
function lineOf(n) { return Math.floor((n - 1) / PER_LINE); }
function shiftOfLine(line) { return line * PER_LINE + 1; }

function shiftConfig(n) {
  /* the generated table wins: its target is a number the planner reached in
     sim.js, not a formula. The formula below stays as the fallback. */
  var gen = (window.MAHATTA_SHIFTS || [])[n - 1];
  if (gen && gen.stations && gen.stations.length) {
    return { n: n, line: lineOf(n), stations: gen.stations, target: gen.target,
             limit: gen.limit, spawn: gen.spawn, openLines: gen.openLines || 3 };
  }
  var rnd = mulberry32(90210 + n * 7919);
  var count = Math.min(10, 6 + Math.floor((n - 1) / 7));
  var typeCount = Math.min(6, 5 + Math.floor((n - 1) / 12));
  var types = TYPES.slice(0, typeCount);
  /* station types: round robin, so every type shows up */
  var stTypes = [];
  for (var i = 0; i < count; i++) stTypes.push(types[i % typeCount].id);
  /* positions on a loose grid, rows spread evenly */
  var cols = count <= 6 ? 2 : 3;
  var rows = Math.ceil(count / cols);
  var perRow = [], left = count;
  for (var r0 = 0; r0 < rows; r0++) {
    var take = Math.ceil(left / (rows - r0));
    perRow.push(take); left -= take;
  }
  var pos = [], k0 = 0;
  for (var r = 0; r < rows; r++) {
    var cnt = perRow[r];
    for (var c = 0; c < cnt; c++) {
      var cx = cnt === 1 ? 0.5 : (0.5 + (c - (cnt - 1) / 2) * (0.66 / (cnt - 1)));
      var x = cx + (r % 2 ? 0.03 : -0.02) + (rnd() - 0.5) * 0.06;
      var y = rows === 1 ? 0.5 : 0.14 + r * (0.72 / (rows - 1)) + (rnd() - 0.5) * 0.05;
      pos.push([clamp(x, 0.13, 0.87), clamp(y, 0.1, 0.9)]);
      k0++;
    }
  }
  return {
    n: n,
    line: lineOf(n),
    stations: stTypes.map(function (t, i) { return { type: t, x: pos[i][0], y: pos[i][1] }; }),
    target: Math.round(10 + n * 1.4),
    limit: 76 + Math.min(n, 40),
    spawn: Math.max(0.62, 1.25 - n * 0.014),
    openLines: 3
  };
}

/* ---------------- state ---------------- */
var G = null;
var SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  var e = document.createElementNS(SVGNS, tag);
  if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
function iconG(tid, size, stroke, sw) {
  var g = svgEl('g');
  g.innerHTML = TYPE_BY[tid].ic;
  g.setAttribute('stroke', stroke);
  g.setAttribute('fill', 'none');
  g.setAttribute('stroke-width', sw || 1.8);
  g.setAttribute('stroke-linecap', 'round');
  g.setAttribute('stroke-linejoin', 'round');
  g.setAttribute('transform', 'translate(' + (-size / 2).toFixed(2) + ',' + (-size / 2).toFixed(2) + ') scale(' + (size / 24).toFixed(4) + ')');
  return g;
}
function unlockedLines() {
  var total = totalStars();
  var c = 0;
  for (var i = 0; i < LINES.length; i++) if (total >= UNLOCK[i]) c = i + 1;
  return c;
}
function totalStars() {
  var s = 0;
  for (var k in store.stars) { var v = +store.stars[k]; if (v > 0 && v <= 3) s += v; }
  return s;
}

function startShift(n) {
  var cfg = shiftConfig(n);
  G = {
    cfg: cfg, n: n,
    left: cfg.limit, limit: cfg.limit,
    delivered: 0, crowded: false, over: false, paused: false,
    stations: cfg.stations.map(function (s, i) {
      return { i: i, type: s.type, nx: s.x, ny: s.y, x: 0, y: 0, queue: [], g: null, qg: null };
    }),
    lines: LINES.map(function (l, i) {
      return { i: i, col: l.col, st: [], train: null, g: null, casing: null };
    }),
    open: Math.max(3, unlockedLines()),
    sel: Math.min(cfg.line, Math.max(3, unlockedLines()) - 1),
    spawnT: 0.7, drag: null, w: 0, h: 0, box: 46, raf: 0, last: 0
  };
  showScreen('play');
  buildBoard();
  renderDock();
  updateHud();
  var hint = $('boardHint');
  hint.classList.remove('gone');
  setTimeout(function () { hint.classList.add('gone'); }, 4200);
  G.last = 0;
  G.raf = requestAnimationFrame(loop);
}

/* ---------------- board geometry ---------------- */
function buildBoard() {
  var board = $('board'), svg = $('svg');
  var r = board.getBoundingClientRect();
  var w = Math.max(240, Math.round(r.width)), h = Math.max(300, Math.round(r.height));
  G.w = w; G.h = h;
  G.box = clamp(Math.round(w / 8.4), 40, 54);
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.innerHTML = '';
  var pad = G.box * 0.62 + 6;
  G.stations.forEach(function (s) {
    s.x = pad + s.nx * (w - pad * 2);
    s.y = pad + s.ny * (h - pad * 2);
  });
  G.gLines = svgEl('g'); G.gStations = svgEl('g'); G.gTrains = svgEl('g'); G.gPreview = svgEl('g');
  svg.appendChild(G.gLines); svg.appendChild(G.gTrains); svg.appendChild(G.gStations); svg.appendChild(G.gPreview);
  /* station nodes */
  G.stations.forEach(function (s) {
    var g = svgEl('g', { 'class': 'st', transform: 'translate(' + s.x + ',' + s.y + ')' });
    var b = G.box, half = b / 2, hub = s.type === 'tahweel';
    var rect = svgEl('rect', {
      x: -half, y: -half, width: b, height: b, rx: Math.round(b * 0.29),
      'class': 'st-box' + (hub ? ' hub' : '')
    });
    var ic = iconG(s.type, b * 0.6, TYPE_BY[s.type].col, 1.75);
    var lbl = svgEl('text', { x: 0, y: half + 19, 'text-anchor': 'middle', 'class': 'st-lbl' });
    lbl.style.fontSize = Math.round(clamp(b * 0.23, 9.5, 13)) + 'px';
    lbl.textContent = TYPE_BY[s.type].ar;
    var hit = svgEl('circle', { cx: 0, cy: 0, r: Math.max(26, b * 0.66), 'class': 'st-hit', 'data-st': s.i });
    g.appendChild(rect); g.appendChild(ic); g.appendChild(lbl); g.appendChild(hit);
    s.g = g; s.qg = svgEl('g'); s.qg.setAttribute('transform', 'translate(' + s.x + ',' + s.y + ')');
    G.gStations.appendChild(g);
    G.gStations.appendChild(s.qg);
  });
  /* line nodes */
  G.lines.forEach(function (L) {
    L.g = svgEl('g'); L.casing = svgEl('path', { 'class': 'ln-path casing' });
    L.path = svgEl('path', { 'class': 'ln-path' });
    L.path.style.stroke = L.col;
    L.g.appendChild(L.casing); L.g.appendChild(L.path);
    G.gLines.appendChild(L.g);
  });
  G.lines.forEach(function (L) { if (L.st.length > 1) refreshLine(L); });
  renderAllQueues();
  G.lines.forEach(function (L) { if (L.train) { L.train.el.remove(); L.train.el = null; makeTrain(L); } });
  drawPreview();
}

/* ---------------- line geometry ---------------- */
function ptsOf(L) {
  return L.st.map(function (id) {
    var s = G.stations[id];
    return { x: s.x, y: s.y };
  });
}
function pathD(pts, r) {
  if (pts.length < 2) return '';
  var d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
  for (var i = 1; i < pts.length - 1; i++) {
    var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
    var v1x = p1.x - p0.x, v1y = p1.y - p0.y, v2x = p2.x - p1.x, v2y = p2.y - p1.y;
    var l1 = Math.hypot(v1x, v1y) || 1, l2 = Math.hypot(v2x, v2y) || 1;
    var rr = Math.min(r, l1 / 2, l2 / 2);
    var ax = p1.x - v1x / l1 * rr, ay = p1.y - v1y / l1 * rr;
    var bx = p1.x + v2x / l2 * rr, by = p1.y + v2y / l2 * rr;
    d += ' L' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ' Q' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1);
  }
  var last = pts[pts.length - 1];
  d += ' L' + last.x.toFixed(1) + ' ' + last.y.toFixed(1);
  return d;
}
function metrics(pts) {
  var seg = [], total = 0;
  for (var i = 1; i < pts.length; i++) {
    var d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    seg.push(d); total += d;
  }
  var cum = [0];
  for (var j = 0; j < seg.length; j++) cum.push(cum[j] + seg[j]);
  return { seg: seg, cum: cum, total: total || 1 };
}
function refreshLine(L) {
  var pts = ptsOf(L);
  var d = pathD(pts, Math.min(18, G.box * 0.34));
  var wid = Math.round(clamp(G.box * 0.2, 8, 11));
  var dim = L.i === G.sel ? '' : ' dim';
  L.path.setAttribute('d', d);
  L.path.setAttribute('stroke-width', wid);
  L.path.setAttribute('class', 'ln-path' + dim);
  L.casing.setAttribute('d', d);
  L.casing.setAttribute('stroke-width', wid + 5);
  L.met = metrics(pts);
}

/* ---------------- trains ---------------- */
function makeTrain(L) {
  var g = svgEl('g', { 'class': 'train' });
  var body = svgEl('rect', { x: -17, y: -9, width: 34, height: 18, rx: 5, 'class': 'train-body' });
  var w1 = svgEl('rect', { x: -12, y: -4, width: 8, height: 8, rx: 2, 'class': 'train-win' });
  var w2 = svgEl('rect', { x: 1, y: -4, width: 8, height: 8, rx: 2, 'class': 'train-win' });
  g.appendChild(body); g.appendChild(w1); g.appendChild(w2);
  G.gTrains.appendChild(g);
  L.train.el = g;
  if (L.train.u == null) { L.train.u = 0; L.train.target = Math.min(1, L.st.length - 1); L.train.dir = 1; }
}
function trainPos(L) {
  var pts = ptsOf(L), m = L.met || metrics(pts);
  var d = clamp(L.train.u, 0, 1) * m.total;
  var i = 0;
  while (i < m.seg.length - 1 && m.cum[i + 1] < d) i++;
  var segLen = m.seg[i] || 1;
  var f = clamp((d - m.cum[i]) / segLen, 0, 1);
  var a = pts[i], b = pts[i + 1] || pts[i];
  var x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
  var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  return { x: x, y: y, ang: ang };
}
function drawTrains() {
  G.lines.forEach(function (L) {
    if (!L.train || !L.train.el) return;
    var p = trainPos(L);
    L.train.el.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ') rotate(' + p.ang.toFixed(1) + ')');
  });
}

/* ---------------- passengers ---------------- */
function renderQueue(s) {
  if (!s.qg) return;
  s.qg.innerHTML = '';
  var n = s.queue.length, half = G.box / 2, r = clamp(G.box * 0.168, 7, 9.6);
  for (var k = 0; k < n; k++) {
    var row = Math.floor(k / 4), col = k % 4;
    var inRow = Math.min(4, n - row * 4);
    var x = (col - (inRow - 1) / 2) * (r * 2 + 2.4);
    var y = -half - 11 - row * (r * 2 + 2);
    var t = TYPE_BY[s.queue[k]];
    var c = svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r, 'class': 'pax' });
    c.style.fill = t.col;
    s.qg.appendChild(c);
    var ic = iconG(s.queue[k], r * 1.3, '#06211C', 2.7);
    ic.setAttribute('transform', 'translate(' + (x - r * 0.65).toFixed(1) + ',' + (y - r * 0.65).toFixed(1) + ') scale(' + (r * 1.3 / 24) + ')');
    s.qg.appendChild(ic);
  }
}
function renderAllQueues() { G.stations.forEach(renderQueue); }

/* ---------------- HUD / dock ---------------- */
function updateHud() {
  $('hudShift').innerHTML = of(G.n, TOTAL_SHIFTS);
  $('hudPax').innerHTML = of(G.delivered, G.cfg.target);
  $('hudTime').textContent = mmss(G.left);
  $('hudTime').style.color = G.left <= 10 ? '#F0A07A' : '';
  $('boardTag').textContent = 'الخط ' + LINES[G.sel].ar;
}
function renderDock() {
  var box = $('dockLines');
  box.innerHTML = '';
  LINES.forEach(function (l, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'dl';
    b.setAttribute('aria-pressed', i === G.sel ? 'true' : 'false');
    b.disabled = i >= G.open;
    b.innerHTML = '<i style="background:' + l.col + '"></i>';
    b.setAttribute('aria-label', 'الخط ' + l.ar);
    b.onclick = function () { G.sel = i; renderDock(); G.lines.forEach(refreshLine); drawPreview(); };
    box.appendChild(b);
  });
  $('boardTag').textContent = 'الخط ' + LINES[G.sel].ar;
}

/* ---------------- drawing preview ---------------- */
function drawPreview() {
  if (!G.gPreview) return;
  G.gPreview.innerHTML = '';
  if (!G.drag) return;
  var L = G.lines[G.sel], a = G.drag.from;
  var d = 'M' + a.x + ' ' + a.y + ' L' + G.drag.x.toFixed(1) + ' ' + G.drag.y.toFixed(1);
  var p = svgEl('path', { d: d, 'class': 'preview' });
  p.style.stroke = L.col;
  G.gPreview.appendChild(p);
}

/* ---------------- input ---------------- */
function loc(e) {
  var r = $('svg').getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function stationAt(x, y) {
  var best = null, bd = 1e9;
  G.stations.forEach(function (s) {
    var d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) { bd = d; best = s; }
  });
  return bd <= Math.max(32, G.box * 0.85) ? best : null;
}
function onDown(e) {
  if (!G || G.over || G.paused) return;
  var p = loc(e), s = stationAt(p.x, p.y);
  if (!s) return;
  var L = G.lines[G.sel];
  if (L.st.length && L.st[0] !== s.i && L.st[L.st.length - 1] !== s.i) {
    toast('ابدأ من طرف الخط'); SFX.bad(); return;
  }
  G.drag = { from: s, x: p.x, y: p.y };
  drawPreview();
  if (e.pointerId != null && e.target.setPointerCapture) { try { e.target.setPointerCapture(e.pointerId); } catch (err) {} }
  e.preventDefault();
}
function onMove(e) {
  if (!G || !G.drag) return;
  var p = loc(e);
  G.drag.x = p.x; G.drag.y = p.y;
  drawPreview();
  e.preventDefault();
}
function onUp(e) {
  if (!G || !G.drag) return;
  var p = loc(e), from = G.drag.from;
  G.drag = null; drawPreview();
  var to = stationAt(p.x, p.y);
  if (to && to !== from) addStation(G.lines[G.sel], from, to);
}
function addStation(L, a, b) {
  if (L.st.indexOf(b.i) >= 0) { toast('المحطة دي على الخط'); SFX.bad(); return; }
  if (L.st.length >= MAX_STATIONS_PER_LINE) { toast('الخط ده طويل خلاص'); SFX.bad(); return; }
  if (!L.st.length) L.st.push(a.i, b.i);
  else if (L.st[0] === a.i) L.st.unshift(b.i);
  else L.st.push(b.i);
  refreshLine(L);
  if (!L.train) {
    L.train = { u: 0, dir: 1, dwell: 0, pax: [] };
    makeTrain(L);
  }
  SFX.draw();
  drawTrains();
}

/* ---------------- simulation ---------------- */
function stationFractions(L) {
  var m = L.met || metrics(ptsOf(L));
  return m.cum.map(function (c) { return c / m.total; });
}
function stepTrain(L, dt) {
  var t = L.train;
  if (!t) return;
  if (t.dwell > 0) { t.dwell -= dt; return; }
  var fs = stationFractions(L);
  if (fs.length < 2) return;
  var du = dt / TRAVERSE, nu = t.u + t.dir * du, hit = -1, i;
  if (t.dir > 0) {
    for (i = 0; i < fs.length; i++) if (fs[i] > t.u + 1e-6 && fs[i] <= nu + 1e-6) { hit = i; break; }
  } else {
    for (i = fs.length - 1; i >= 0; i--) if (fs[i] < t.u - 1e-6 && fs[i] >= nu - 1e-6) { hit = i; break; }
  }
  if (hit >= 0) {
    t.u = fs[hit];
    exchange(L, hit);
    t.dwell = DWELL;
    if (t.u >= 1 - 1e-6) t.dir = -1;
    else if (t.u <= 1e-6) t.dir = 1;
  } else {
    t.u = nu;
    if (t.u > 1) { t.u = 1; t.dir = -1; }
    if (t.u < 0) { t.u = 0; t.dir = 1; }
  }
}
function exchange(L, idx) {
  var st = G.stations[L.st[idx]], t = L.train, i;
  for (i = t.pax.length - 1; i >= 0; i--) {
    if (t.pax[i] === st.type) {
      t.pax.splice(i, 1);
      if (G.delivered < G.cfg.target) G.delivered++;
      SFX.drop();
    }
  }
  var onLine = {};
  L.st.forEach(function (id) { onLine[G.stations[id].type] = true; });
  for (i = 0; i < st.queue.length && t.pax.length < CAP;) {
    var dest = st.queue[i];
    if (dest !== st.type && onLine[dest]) { t.pax.push(dest); st.queue.splice(i, 1); SFX.board(); }
    else i++;
  }
  renderQueue(st);
  updateHud();
}
function spawn() {
  var st = G.stations;
  var pool = st.filter(function (s) { return s.queue.length < 9; });
  if (!pool.length) pool = st;
  var s = pool[Math.floor(Math.random() * pool.length)];
  var others = st.filter(function (o) { return o.i !== s.i && o.type !== s.type; });
  if (!others.length) return;
  s.queue.push(others[Math.floor(Math.random() * others.length)].type);
  renderQueue(s);
  if (s.queue.length >= CROWD && !G.crowded) {
    G.crowded = true;
    $('hudPax').style.color = '#F0A07A';
    SFX.crowd();
    toast('زحمة في ' + TYPE_BY[s.type].ar);
  }
}
function loop(ts) {
  if (!G || G.over) return;
  G.raf = requestAnimationFrame(loop);
  if (G.paused) { G.last = ts; return; }
  var dt = G.last ? Math.min(0.06, (ts - G.last) / 1000) : 0;
  G.last = ts;
  G.left -= dt;
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    spawn();
    G.spawnT = G.cfg.spawn * (0.8 + Math.random() * 0.4);
  }
  G.lines.forEach(function (L) { if (L.train) stepTrain(L, dt); });
  drawTrains();
  updateHud();
  if (G.delivered >= G.cfg.target) { endShift(true); return; }
  if (G.left <= 0) { G.left = 0; updateHud(); endShift(false); }
}
function endShift(won) {
  if (!G || G.over) return;
  G.over = true;
  cancelAnimationFrame(G.raf);
  var stars = won ? (1 + (G.crowded ? 0 : 1) + (G.left > G.limit / 2 ? 1 : 0)) : 0;
  if (won) { setStars(G.n, stars); SFX.win(); } else SFX.lose();
  showEnd(won, stars);
}

/* ---------------- screens ---------------- */
var UI = { sel: 0 };
var STAR_D = 'M12 2.7l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.5l6.5-.9z';
function starSvg(on) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_D + '" fill="' + (on ? '#E8C07A' : 'none') +
    '" stroke="' + (on ? '#C4703F' : '#4E7A72') + '" stroke-width="1.6" stroke-linejoin="round"/></svg>';
}
function showScreen(name) {
  $('startScreen').hidden = name !== 'start';
  $('playScreen').hidden = name !== 'play';
  $('endScreen').hidden = name !== 'end';
  if (name !== 'play' && G && G.raf) { cancelAnimationFrame(G.raf); G.raf = 0; }
}
function lineStars(line) {
  var s = 0;
  for (var n = shiftOfLine(line); n < shiftOfLine(line) + PER_LINE; n++) s += starsOf(n);
  return s;
}
function nextShift(line) {
  for (var n = shiftOfLine(line); n < shiftOfLine(line) + PER_LINE; n++) if (!starsOf(n)) return n;
  return shiftOfLine(line) + PER_LINE - 1;
}
function renderStart() {
  $('startShiftCount').textContent = ar(TOTAL_SHIFTS);
  var open = unlockedLines();
  if (UI.sel >= open) UI.sel = open - 1;
  var box = $('lineChips');
  box.innerHTML = '';
  LINES.forEach(function (l, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ln'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', i === UI.sel ? 'true' : 'false');
    b.disabled = i >= open;
    var tail = i >= open ? 'مقفول · ' + ar(UNLOCK[i]) + ' نجمة' : of(lineStars(i), PER_LINE * 3);
    b.innerHTML = '<i style="background:' + l.col + '"></i><span>' + l.ar + '</span><small>' + tail + '</small>';
    b.onclick = function () { UI.sel = i; renderStart(); };
    box.appendChild(b);
  });
  var line = UI.sel, ls = lineStars(line), total = totalStars(), max = PER_LINE * 3;
  $('cardName').textContent = 'الخط ' + LINES[line].ar;
  $('cardMeta').innerHTML = ar(PER_LINE) + ' ورديات · ' + of(ls, max) + ' نجمة';
  var dots = $('cardDots');
  dots.innerHTML = '';
  for (var k = 0; k < PER_LINE; k++) {
    var v = starsOf(shiftOfLine(line) + k);
    var sp = document.createElement('span');
    sp.className = v ? 's' + v : '';
    sp.textContent = ar(shiftOfLine(line) + k);
    sp.title = 'الوردية ' + ar(shiftOfLine(line) + k);
    dots.appendChild(sp);
  }
  $('lineNote').innerHTML = 'الخط ' + LINES[line].ar + ': ' + of(ls, max) + ' نجمة';
  $('totalNote').innerHTML = 'المجموع: ' + of(total, max * LINES.length);
  $('totalBar').style.width = Math.round(total / (max * LINES.length) * 100) + '%';
  var n = nextShift(line);
  $('startBtn').textContent = (starsOf(n) ? 'أعد الوردية ' : 'ابدأ الوردية ') + ar(n);
  $('startBtn').dataset.n = n;
}
function showEnd(won, stars) {
  var line = lineOf(G.n);
  var last = G.n >= TOTAL_SHIFTS;
  $('endKicker').textContent = last ? ('آخر وردية · الخط ' + LINES[line].ar)
    : ('الوردية ' + ar(G.n) + ' · الخط ' + LINES[line].ar);
  $('endTitle').textContent = won ? (last ? 'الخمسين خلصوا' : 'المحطة ماشية') : 'الوقت خلص';
  var s = '';
  for (var i = 0; i < 3; i++) s += starSvg(i < stars);
  $('endStars').innerHTML = s;
  var used = Math.max(0, G.limit - G.left);
  var rows = [
    ['ركاب وصلوا', ar(G.delivered) + ' من ' + ar(G.cfg.target)],
    ['وقت', '<bdi>' + mmss(used) + '</bdi> من <bdi>' + mmss(G.limit) + '</bdi>'],
    ['زحمة', G.crowded ? 'حصلت' : 'ماحصلتش'],
    ['نجوم الوردية', ar(stars) + ' من ٣']
  ];
  $('endLedger').innerHTML = rows.map(function (r) {
    return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
  }).join('');
  var msg;
  if (won && last) msg = 'ده آخر وردية في الخمس خطوط. مجموع نجومك ' + ar(totalStars()) + ' من ' + ar(TOTAL_SHIFTS * 3) + '.';
  else if (!won) msg = 'وصّلت ' + ar(G.delivered) + ' من ' + ar(G.cfg.target) + '. جرّب توزّع الخطوط على المحطات اللي فيها ركاب مستنيين.';
  else if (stars === 3) msg = 'وصّلت العدد، من غير زحمة، وفي أقل من نص الوقت. تمام.';
  else if (stars === 2) msg = G.crowded ? 'وصّلت العدد. النجمة التالتة محتاجة تخلص في أقل من نص الوقت.' : 'وصّلت العدد من غير زحمة.';
  else msg = 'وصّلت العدد، بس محطة زحمت. الطريق الأقصر للنجمة التانية: خط تاني يخفّف المحطة اللي بتتكدّس.';
  $('endLine').textContent = msg;
  var nb = $('nextBtn'), rb = $('retryBtn');
  var hasNext = G.n < TOTAL_SHIFTS;
  nb.hidden = !won || !hasNext;
  nb.textContent = 'الوردية ' + ar(Math.min(TOTAL_SHIFTS, G.n + 1));
  nb.dataset.n = Math.min(TOTAL_SHIFTS, G.n + 1);
  rb.textContent = won ? 'جرّبها تاني' : 'جرّبها تاني';
  showScreen('end');
}

/* ---------------- toast ---------------- */
var toastT = 0;
function toast(msg) {
  var el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(function () { el.classList.remove('on'); }, 1700);
}

/* ---------------- wiring ---------------- */
function setSound(on) {
  store.sound = !!on; save();
  $('soundBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
}
function boot() {
  if (B.logo) { $('brandLogo').innerHTML = B.logo; $('startLogo').innerHTML = B.logo; }
  setSound(store.sound);

  var svg = $('svg');
  svg.addEventListener('pointerdown', onDown, { passive: false });
  svg.addEventListener('pointermove', onMove, { passive: false });
  svg.addEventListener('pointerup', onUp);
  svg.addEventListener('pointercancel', function () { if (G) { G.drag = null; drawPreview(); } });

  $('startBtn').onclick = function () { ac(); startShift(+this.dataset.n || 1); };
  $('nextBtn').onclick = function () { startShift(+this.dataset.n || 1); };
  $('retryBtn').onclick = function () { startShift(G.n); };
  $('homeBtn').onclick = function () { showScreen('start'); renderStart(); };
  $('soundBtn').onclick = function () { setSound(!store.sound); if (store.sound) SFX.draw(); };
  $('helpBtn').onclick = function () { $('helpSheet').hidden = false; };
  $('helpClose').onclick = function () { $('helpSheet').hidden = true; };
  $('helpSheet').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
  $('pauseBtn').onclick = function () { if (!G || G.over) return; G.paused = true; $('pauseSheet').hidden = false; };
  $('resumeBtn').onclick = function () { G.paused = false; G.last = 0; $('pauseSheet').hidden = true; };
  $('restartBtn').onclick = function () { $('pauseSheet').hidden = true; startShift(G.n); };
  $('quitBtn').onclick = function () { $('pauseSheet').hidden = true; if (G) G.over = true; showScreen('start'); renderStart(); };
  $('undoBtn').onclick = function () {
    if (!G || G.over) return;
    var L = G.lines[G.sel];
    if (!L.st.length) { toast('الخط فاضي'); return; }
    L.st.pop();
    if (L.st.length < 2 && L.train) { L.train.el.remove(); L.train = null; }
    refreshLine(L);
    G.lines.forEach(refreshLine);
    drawTrains();
  };

  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (G && !G.over && !$('playScreen').hidden) { var w = G.w; buildBoard(); if (w) updateHud(); }
    }, 160);
  });

  UI.sel = lineOf(nextShiftGlobal());
  renderStart();
  showScreen('start');

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
}
function nextShiftGlobal() {
  for (var n = 1; n <= TOTAL_SHIFTS; n++) if (!starsOf(n)) return n;
  return TOTAL_SHIFTS;
}
document.addEventListener('DOMContentLoaded', boot);
})();
