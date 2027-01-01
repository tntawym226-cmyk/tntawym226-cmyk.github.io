/* EGYPTIAN LEAGUE · الدوري المصري · renderer: canvas pitch, players, ball, radar. */
(function () {
  'use strict';
  var FB = window.FB;
  var TAU = Math.PI * 2;
  var clamp = FB.clamp;

  var cv = null, g = null, rd = null, rg = null;
  var W = 0, H = 0, dpr = 1, scale = 10, viewW = 36;
  /* the quality governor sets these: the pixel-ratio cap and whether the crowd is drawn.
     Both are re-applied through setQuality(), which just re-runs resize(). */
  var qCap = 2, qCrowd = true;
  var cam = { x: 0, y: 0 };
  /* The camera used to be a plan view: one metre up and one metre down cost the same pixels,
     so the depth of the picture was H/scale - 21 metres at the phone framing - and the goal
     48 metres away could never be in it. A ground seen from a gantry does not work that way:
     depth compresses with distance. This is that compression, as one number: the pitch is
     drawn VSK times as tall as it is wide, and every man is drawn back up to full size, so
     the pitch recedes while the players stay readable. */
  var VSK = 0.34;
  var syS = 10;          // vertical pixels per metre, = scale * VSK
  var spriteY = 1;       // what a sprite is scaled by to cancel the squash
  var sprF = 0;          // per-sprite size, set by the caller from the man's depth
  var prCur = null;      // the live projector, when open play is drawn through the lens
  var labelReserved = null, labelReservedFrame = -1;
  var pitchTex = null, pitchKey = '';
  /* a stand seen from a phone camera is a dark mass with faint heads in it, not a
     confetti of colours: three muted tones, low alpha, so it reads as background */
  var crowdColors = ['#4A3A34', '#3C3A44', '#52413A'];

  function mkCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  /* ---------------- pitch + stadium texture ---------------- */
  /* A stadium is not one picture. Every ground has its own light, its own cut of the grass,
     its own boards and its own seats, and all of that is data, not geometry: the pitch is the
     same size and the same lines everywhere, because a football pitch is. What changes is what
     the eye reads before the ball moves. */
  var VENUES = {
    day:   { g1: '#1E7A44', g2: '#19693B', sky: 'rgba(255,255,255,.08)', shade: 'rgba(0,0,0,.12)',
             flood: 0,   board: ['#16304A', '#5E1A24', '#1B3B2A'], step: '#20261F', line: 'rgba(242,255,248,.66)' },
    night: { g1: '#0F4A28', g2: '#0B3D21', sky: 'rgba(170,210,255,.06)', shade: 'rgba(0,0,0,.46)',
             flood: 1,   board: ['#0B1826', '#2E0B12', '#101A16'], step: '#12160F', line: 'rgba(226,240,255,.80)' },
    dusk:  { g1: '#2A6B39', g2: '#215A2F', sky: 'rgba(255,150,70,.20)', shade: 'rgba(30,0,20,.34)',
             flood: 0.5, board: ['#2A2140', '#4A1A22', '#242E3A'], step: '#231E19', line: 'rgba(255,244,226,.72)' },
    rain:  { g1: '#1A5B3A', g2: '#154D31', sky: 'rgba(200,225,255,.18)', shade: 'rgba(0,10,20,.34)',
             flood: 0.35, board: ['#182B3C', '#421620', '#1C2A26'], step: '#1A1F1D', line: 'rgba(236,248,255,.74)' }
  };
  /* Six grounds, not one pitch under six filters. Each is a place: its own name, its own light,
     its own cut of the grass, its own boards and its own seats. A club plays at its own ground,
     so the ground changes when the fixture changes, and it is the same ground every time that
     club is at home. */
  var STADIUMS = [
    { id: 'cairo',  ar: 'استاد القاهرة الدولي',  en: 'Cairo International Stadium',
      kind: 'day',   mow: 'bands',    g1: '#22884B', g2: '#1B7440', tint: '#C8102E',
      step: '#242A22', board: ['#123A5A', '#8C1D2E', '#1D4B2E', '#7A5A12'], cap: 1.0 },
    { id: 'borg',   ar: 'استاد برج العرب',       en: 'Borg El Arab Stadium',
      kind: 'dusk',  mow: 'checks',   g1: '#2C7A3F', g2: '#236B36', tint: '#E0B33A',
      step: '#2A241C', board: ['#1E3A4C', '#6A5A18', '#2A2140', '#4A3A12'], cap: 1.15 },
    { id: 'ismail', ar: 'استاد الإسماعيلية',     en: 'Ismailia Stadium',
      kind: 'day',   mow: 'length',   g1: '#2A8A4E', g2: '#1F7541', tint: '#1E7A44',
      step: '#1F2A20', board: ['#1D4B2E', '#14432A', '#25603A', '#0F3A24'], cap: 0.85 },
    { id: 'suez',   ar: 'استاد السويس',          en: 'Suez Stadium',
      kind: 'night', mow: 'bands',    g1: '#12603A', g2: '#0E5231', tint: '#E8E4DA',
      step: '#161C18', board: ['#0B1826', '#1B3A5A', '#12263A', '#2E0B12'], cap: 0.8 },
    { id: 'airdef', ar: 'استاد الدفاع الجوي',    en: 'Air Defence Stadium',
      kind: 'night', mow: 'none',     g1: '#17673E', g2: '#15603A', tint: '#B3202C',
      step: '#14180F', board: ['#2E0B12', '#0B1826', '#3A2C6B', '#101A16'], cap: 0.7 },
    { id: 'aswan',  ar: 'استاد أسوان',           en: 'Aswan Stadium',
      kind: 'dusk',  mow: 'diagonal', g1: '#3A7A42', g2: '#2E6B38', tint: '#D9722A',
      step: '#2A2419', board: ['#7A5A12', '#4A3A12', '#2A2140', '#1D4B2E'], cap: 0.65 },
    /* the next six are the same kind of data: a ground is a name, a light, a cut of grass, a
       board palette, a seat colour and a size. Adding one costs six lines, which is why the
       league can have twelve grounds instead of six. */
    { id: 'alex',   ar: 'استاد الإسكندرية',      en: 'Alexandria Stadium',
      kind: 'day',   mow: 'bands',    g1: '#1F7F48', g2: '#186B3C', tint: '#1B5FA8',
      step: '#20281F', board: ['#123A5A', '#1D4B2E', '#8C1D2E', '#3A2C6B'], cap: 0.9 },
    { id: 'portsaid', ar: 'استاد بورسعيد',       en: 'Port Said Stadium',
      kind: 'dusk',  mow: 'checks',   g1: '#2F7440', g2: '#256237', tint: '#E63946',
      step: '#282218', board: ['#4A3A12', '#2E0B12', '#1E3A4C', '#25603A'], cap: 0.8 },
    { id: 'mansoura', ar: 'استاد المنصورة',      en: 'Mansoura Stadium',
      kind: 'day',   mow: 'length',   g1: '#2B8B50', g2: '#217544', tint: '#1E7A44',
      step: '#1D2A21', board: ['#1D4B2E', '#25603A', '#14432A', '#0F3A24'], cap: 0.72 },
    { id: 'tanta',  ar: 'استاد طنطا',            en: 'Tanta Stadium',
      kind: 'night', mow: 'bands',    g1: '#13613C', g2: '#0F5332', tint: '#E4572E',
      step: '#181D16', board: ['#2E0B12', '#101A16', '#0B1826', '#421620'], cap: 0.75 },
    { id: 'luxor',  ar: 'استاد الأقصر',          en: 'Luxor Stadium',
      kind: 'dusk',  mow: 'diagonal', g1: '#38713F', g2: '#2C6035', tint: '#B8873A',
      step: '#2A2318', board: ['#7A5A12', '#1D4B2E', '#2A2140', '#4A3A12'], cap: 0.62 },
    { id: 'gouna',  ar: 'استاد الجونة',          en: 'El Gouna Stadium',
      kind: 'rain',  mow: 'none',     g1: '#1C6B44', g2: '#175C3A', tint: '#2E8B57',
      step: '#18221E', board: ['#1B3B2A', '#123A5A', '#3A2C6B', '#101A16'], cap: 0.6 }
  ];
  function hashStr(t) { var h = 2166136261, i; for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
  /* which ground this is: the home club decides, and it decides the same way every time, so
     Al Ahly at home is always the same night under the same lights. */
  function venueOf(m) {
    var club = m && m.teams && m.teams[0] ? m.teams[0].club : null;
    var id = (club && club.id) || 'neutral';
    var h = hashStr(id);
    /* the club's place in the league decides its ground, so the six grounds are spread across
       the twenty clubs instead of piling on the two most common hashes */
    var idx = 0, i;
    if (FB.TEAMS) for (i = 0; i < FB.TEAMS.length; i++) if (FB.TEAMS[i].id === id) { idx = i; break; }
    /* Every match is played somewhere else. The ground, the light, the cut of the grass and
       the colour of the seats are drawn once per match from a seed kept on the match itself:
       the same match never changes its ground halfway through, and the next match is never
       the same ground as this one. */
    if (m && m.venueSeed == null) m.venueSeed = (Math.random() * 1e9) | 0;
    var sd = (m && m.venueSeed) || h;
    var st = STADIUMS[sd % STADIUMS.length];
    var KINDS = ['day', 'night', 'dusk', 'rain'];
    var MOWS = ['bands', 'length', 'checks', 'diagonal', 'none'];
    var kind = KINDS[(sd >>> 4) % KINDS.length];
    var mow = MOWS[(sd >>> 9) % MOWS.length];
    /* How big the ground is belongs to the club too: a club that fills a stadium plays in
       front of a taller stand than a club that does not. The rows are the size, and the size
       is what you see from the pitch. */
    var str = (club && club.str) || 8;
    var rows = Math.max(9, Math.round((str >= 9 ? 18 : (str >= 7 ? 14 : 11)) * st.cap));
    var base = VENUES[kind];
    /* the ground's own grass and boards replace the generic ones for its light */
    var def = { g1: st.g1, g2: st.g2, sky: base.sky, shade: base.shade, flood: base.flood,
                board: st.board, step: st.step, line: base.line };
    var kindAr = { day: 'نهار', night: 'ليل', dusk: 'غروب', rain: 'مطر' };
    var kindEn = { day: 'day', night: 'night', dusk: 'dusk', rain: 'rain' };
    var name = FB.lang === 'en' ? (st.en + ' · ' + kindEn[kind]) : (st.ar + ' · ' + kindAr[kind]);
    return { kind: kind, id: st.id, name: name, en: st.en, ar: st.ar, mow: mow, def: def,
             tint: (club && club.c1) ? mixHex(st.tint, club.c1, 0.45) : st.tint, rows: rows };
  }
  /* what ground this match is played on: the caption and the start screen name it */
  FB.stadiumOf = function (m) {
    if (!m || !m.pitch) return null;
    var V = venueOf(m);
    return { id: V.id, name: V.name, ar: V.ar, en: V.en, kind: V.kind, rows: V.rows };
  };
  function mixHex(a, b, t) {
    function px(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
    var A = px(a), B = px(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }

  function buildPitch(m) {
    var i, row, d, along;
    var V = venueOf(m), D = V.def;
    var P = m.pitch, S = 10, pad = 26;
    var wm = P.w + pad * 2, lm = P.l + pad * 2;
    var c = mkCanvas(Math.round(wm * S), Math.round(lm * S));
    var x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.scale(S, S);

    // apron / stands
    x.fillStyle = '#1A241F';
    x.fillRect(-wm / 2, -lm / 2, wm, lm);
    // running track around the pitch, with lane lines, so the ground does not stop at the line
    x.fillStyle = '#4A3A31';
    x.fillRect(-P.w / 2 - 4.6, -P.l / 2 - 4.6, P.w + 9.2, P.l + 9.2);
    x.strokeStyle = 'rgba(255,255,255,.14)';
    x.lineWidth = 0.18;
    for (var ln = 1; ln <= 3; ln++) {
      var off = 4.6 - ln * 1.2;
      x.strokeRect(-P.w / 2 - off, -P.l / 2 - off, P.w + off * 2, P.l + off * 2);
    }
    // ad boards hugging the touchline and the goal lines
    var boardCols = D.board;
    var bd = 0;
    for (var bx = -P.w / 2 - 6; bx < P.w / 2 + 6; bx += 4) {
      x.fillStyle = boardCols[(bd++) % boardCols.length];
      x.fillRect(bx, -P.l / 2 - 2.6, 3.7, 1.5);
      x.fillRect(bx, P.l / 2 + 1.1, 3.7, 1.5);
    }
    for (var by2 = -P.l / 2 - 6; by2 < P.l / 2 + 6; by2 += 4) {
      x.fillStyle = boardCols[(bd++) % boardCols.length];
      x.fillRect(-P.w / 2 - 2.6, by2, 1.5, 3.7);
      x.fillRect(P.w / 2 + 1.1, by2, 1.5, 3.7);
    }

    /* stands. The tiers are structure and go into the texture; the people on them are drawn
       live every frame, because a crowd that cannot move is a texture and reads as one. */
    var seats = [];
    var ROWS = V.rows || 14, D0 = 5.4, ROWD = 1.25, SEAT = 1.2;
    /* how far each row climbs. A stand whose rows stay on the ground is a painted strip: the
       crowd on it is a thin band at the horizon. At 0.34 m a row the back of an 18-row stand
       is 6.1 m up, which is the height that makes it read as a stand from the pitch. */
    var RAKE = 0.34;
    var CROWD_HOME = 0.55, CROWD_AWAY = 0.22;
    for (var side = 0; side < 4; side++) {
      var vertical = side >= 2;
      var runHalf = (vertical ? P.l : P.w) / 2 + 6;
      // the block the seats stand on
      var bx0, by0, bw, bh;
      var sgn = (side % 2 === 0) ? -1 : 1;
      if (!vertical) { bx0 = -P.w / 2 - 6; bw = P.w + 12; by0 = sgn < 0 ? -P.l / 2 - D0 : P.l / 2 + D0 - ROWD; bh = ROWS * ROWD; }
      else { by0 = -P.l / 2 - 6; bh = P.l + 12; bx0 = sgn < 0 ? -P.w / 2 - D0 : P.w / 2 + D0 - ROWD; bw = ROWS * ROWD; }
      if (by0 + bh < -P.l / 2 - D0) by0 = -P.l / 2 - D0;
      x.fillStyle = mixHex(D.step, V.tint, 0.16);
      x.fillRect(bx0, by0, bw, bh);
      // the steps between the rows
      x.strokeStyle = 'rgba(0,0,0,.38)';
      x.lineWidth = 0.12;
      for (var st = 1; st < ROWS; st++) {
        x.beginPath();
        if (!vertical) { var yy2 = by0 + st * ROWD; x.moveTo(bx0, yy2); x.lineTo(bx0 + bw, yy2); }
        else { var xx2 = bx0 + st * ROWD; x.moveTo(xx2, by0); x.lineTo(xx2, by0 + bh); }
        x.stroke();
      }
      // the back wall, so the stand has a top edge instead of fading into the apron
      x.fillStyle = 'rgba(0,0,0,.45)';
      if (!vertical) x.fillRect(bx0, sgn < 0 ? by0 : by0 + bh - 0.5, bw, 0.5);
      else x.fillRect(sgn < 0 ? bx0 : bx0 + bw - 0.5, by0, 0.5, bh);
      /* A stand is not a carpet of dots: it is blocks of seats with a concrete aisle between
         them. Seats at 0.8 m packed 2160 people into the frame, each under a pixel wide, and
         the result was confetti. At 1.2 m, with a 2 m aisle every 10 seats, the same stand
         holds about a third as many people, each of them three or four pixels wide, and the
         gaps are what the eye reads as a stand. */
      var SEC = 10 * SEAT, AIS = 2.0, PITCH = SEC + AIS;
      for (row = 0; row < ROWS; row++) {
        d = D0 + row * ROWD + ROWD * 0.5;
        for (along = -runHalf; along < runHalf; along += SEAT) {
          var rel = along + runHalf, secI = Math.floor(rel / PITCH);
          if (rel - secI * PITCH > SEC) continue;      // the aisle: bare concrete, no seats
          var wx = vertical ? (sgn < 0 ? -P.w / 2 - d : P.w / 2 + d) : along;
          var wy = vertical ? along : (sgn < 0 ? -P.l / 2 - d : P.l / 2 + d);
          seats.push({ x: wx + (Math.random() - 0.5) * 0.3, y: wy + (Math.random() - 0.5) * 0.34,
                       z: row * RAKE, row: row, sec: secI * 4 + side,
                       ph: Math.random() * 6.283, c: null, k: Math.random(),
                       s: 0.34 + Math.random() * 0.1 });
        }
      }
    }
    x.globalAlpha = 1;

    /* the cut of the grass. A ground is recognised from the air by its mowing, and a pitch
       that is banded the same way at every ground is the reason every match looked alike. */
    var stripes = 14;
    if (V.mow === 'length') {
      var cols = 16;
      for (i = 0; i < cols; i++) {
        x.fillStyle = i % 2 ? D.g1 : D.g2;
        x.fillRect(-P.w / 2 + i * (P.w / cols), -P.l / 2, P.w / cols + 0.02, P.l);
      }
    } else if (V.mow === 'none') {
      x.fillStyle = D.g1;
      x.fillRect(-P.w / 2, -P.l / 2, P.w, P.l);
    } else if (V.mow === 'diagonal') {
      /* cut on the diagonal: wide bands running corner to corner, the way a groundskeeper
         who wants to be noticed cuts it */
      x.save();
      x.beginPath(); x.rect(-P.w / 2, -P.l / 2, P.w, P.l); x.clip();
      for (i = -18; i < 18; i++) {
        x.fillStyle = i % 2 ? D.g1 : D.g2;
        x.beginPath();
        x.moveTo(-P.w / 2 + i * 5, -P.l / 2);
        x.lineTo(-P.w / 2 + i * 5 + 5, -P.l / 2);
        x.lineTo(-P.w / 2 + i * 5 + 5 + P.l, P.l / 2);
        x.lineTo(-P.w / 2 + i * 5 + P.l, P.l / 2);
        x.closePath(); x.fill();
      }
      x.restore();
    } else if (V.mow === 'checks') {
      var nx2 = 10, ny2 = 12;
      for (i = 0; i < nx2; i++) for (var j2 = 0; j2 < ny2; j2++) {
        x.fillStyle = (i + j2) % 2 ? D.g1 : D.g2;
        x.fillRect(-P.w / 2 + i * (P.w / nx2), -P.l / 2 + j2 * (P.l / ny2), P.w / nx2 + 0.02, P.l / ny2 + 0.02);
      }
    } else {
      for (i = 0; i < stripes; i++) {
        x.fillStyle = i % 2 ? D.g1 : D.g2;
        x.fillRect(-P.w / 2, -P.l / 2 + i * (P.l / stripes), P.w, P.l / stripes + 0.02);
      }
    }
    var grd = x.createLinearGradient(0, -P.l / 2, 0, P.l / 2);
    grd.addColorStop(0, D.sky);
    grd.addColorStop(0.45, 'rgba(255,255,255,0)');
    grd.addColorStop(1, D.shade);
    x.fillStyle = grd;
    x.fillRect(-P.w / 2, -P.l / 2, P.w, P.l);
    /* under lights the pitch is not evenly lit: four pools, one per corner, and the middle
       of the ground is the brightest place on it. */
    if (D.flood > 0) {
      var pools = [[-P.w * 0.42, -P.l * 0.32], [P.w * 0.42, -P.l * 0.32], [-P.w * 0.42, P.l * 0.32], [P.w * 0.42, P.l * 0.32]];
      for (i = 0; i < pools.length; i++) {
        var pg = x.createRadialGradient(pools[i][0], pools[i][1], 2, pools[i][0], pools[i][1], P.l * 0.52);
        pg.addColorStop(0, 'rgba(226,238,255,' + (0.14 * D.flood).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(226,238,255,0)');
        x.fillStyle = pg;
        x.fillRect(-P.w / 2, -P.l / 2, P.w, P.l);
      }
    }

    // markings
    x.strokeStyle = 'rgba(242, 255, 248,.66)';
    x.lineWidth = 0.15;
    x.lineJoin = 'round';
    function line(x1, y1, x2, y2) { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); }
    function rect(cx, cy, rw, rh) { x.beginPath(); x.rect(cx - rw / 2, cy - rh / 2, rw, rh); x.stroke(); }

    rect(0, 0, P.w, P.l);
    line(-P.w / 2, 0, P.w / 2, 0);
    x.beginPath(); x.arc(0, 0, P.r, 0, TAU); x.stroke();
    x.beginPath(); x.arc(0, 0, 0.22, 0, TAU); x.fillStyle = 'rgba(242, 255, 248,.66)'; x.fill();

    // boxes, spots, arcs, corners (both ends)
    [-1, 1].forEach(function (sgn) {
      var gl = sgn * P.l / 2;
      rect(0, gl - sgn * P.boxD / 2, P.boxW, P.boxD);
      rect(0, gl - sgn * P.sixD / 2, P.sixW, P.sixD);
      x.beginPath(); x.arc(0, gl - sgn * P.spot, 0.22, 0, TAU); x.fill();
      x.beginPath();
      x.arc(0, gl - sgn * P.spot, P.r, sgn > 0 ? Math.PI : 0, sgn > 0 ? TAU : Math.PI);
      x.stroke();
      x.beginPath(); x.arc(-P.w / 2, gl, 1, 0, TAU); x.stroke();
      x.beginPath(); x.arc(P.w / 2, gl, 1, 0, TAU); x.stroke();
    });

    // goals
    [-1, 1].forEach(function (sgn) {
      var gl = sgn * P.l / 2;
      var depth = P.goalD;
      x.fillStyle = 'rgba(8,14,12,.55)';
      x.fillRect(-P.goalW / 2, sgn > 0 ? gl : gl - depth, P.goalW, depth);
      x.strokeStyle = 'rgba(242, 255, 248,.34)';
      x.lineWidth = 0.06;
      for (var k = 1; k < 6; k++) {
        var nx = -P.goalW / 2 + (P.goalW / 6) * k;
        line(nx, gl, nx, gl + sgn * depth);
      }
      for (var k2 = 1; k2 < 3; k2++) {
        var ny = gl + sgn * (depth / 3) * k2;
        line(-P.goalW / 2, ny, P.goalW / 2, ny);
      }
      x.strokeStyle = 'rgba(242, 255, 248,.9)';
      x.lineWidth = 0.14;
      line(-P.goalW / 2, gl, -P.goalW / 2, gl + sgn * depth);
      line(P.goalW / 2, gl, P.goalW / 2, gl + sgn * depth);
      line(-P.goalW / 2, gl + sgn * depth, P.goalW / 2, gl + sgn * depth);
    });

    return { canvas: c, wm: wm, lm: lm, seats: seats };
  }

  /* ---------------- setup ---------------- */
  function init(canvas, radarCanvas) {
    cv = canvas; g = cv.getContext('2d');
    rd = radarCanvas; rg = rd.getContext('2d');
    /* ?debug=1: count the draw calls the pitch context makes so the readout can show them.
       A counter per call, no timing per call - timing here would cost more than the draw. */
    try {
      if (new URLSearchParams(location.search).get('debug') === '1') {
        ['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage', 'fillText', 'strokeText', 'clearRect'].forEach(function (n) {
          var o = g[n];
          if (typeof o !== 'function') return;
          g[n] = function () { window.__fbOps = (window.__fbOps || 0) + 1; return o.apply(this, arguments); };
        });
      }
    } catch (e) {}
    resize();
  }

  function resize() {
    if (!cv) return;
    var r = cv.getBoundingClientRect();
    dpr = Math.min(qCap, window.devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }

  function ensureTex(m) {
    var V = venueOf(m);
    var key = m.fmt + ':' + m.pitch.w + 'x' + m.pitch.l + ':' + V.id + ':' + V.kind + ':' + V.mow + ':' + V.tint + ':' + V.rows + ':' + (m.venueSeed || 0);
    if (pitchKey !== key || !pitchTex) {
      pitchTex = buildPitch(m);
      pitchKey = key;
    }
  }

  var vhCur = 0;
  function P0w(m) { return m.pitch ? m.pitch.w : 74; }
  /* The camera is a setting, not a constant: the three controls are type, height and zoom.
     DLS publishes no mapping from those numbers to metres, so the mapping below is ours,
     anchored so the default (TV, height 75, zoom 35) is exactly the framing this build
     shipped before, and the other values move away from it. */
  function camSettings() {
    var c = FB.cam || {};
    var type = c.type === 'tele' ? 'tele' : 'tv';
    var hgt = clamp(typeof c.height === 'number' ? c.height : 75, 70, 80);
    var zoom = clamp(typeof c.zoom === 'number' ? c.zoom : 35, 30, 40);
    /* the default framing is a phone game's, not a broadcast wide shot: 46 metres
       across is close enough that a shirt number reads at 720p, and the zoom
       setting still moves 13 metres either side of it */
    var baseW = type === 'tele' ? 40 : 46;
    var perZoom = type === 'tele' ? 1.2 : 1.6;
    return { type: type, hgt: hgt, zoom: zoom, width: baseW - (zoom - 35) * perZoom,
             lead: 4.5 + (75 - hgt) * 0.2 };
  }
  FB.camSettings = camSettings;

  function updateCamera(m, dt) {
    var aspect = W / H;
    var base = m.fmt === 11 ? 22 : 20;
    var sp0 = m.state === 'setpiece' ? m.setPiece : null;
    var atCorner = !!(sp0 && (sp0.type === 'corner' || sp0.type === 'freeKick'));
    var cs = camSettings();
    // a goal is its own shot: cut in on the scorer instead of drifting with the ball
    var rep6 = m.state === 'replay';
    var cut = !!(m.state === 'goal' && m.lastScorer);
    var podiumShot = m.state === 'ceremony';
    var cutK = rep6 ? 1.6 : (cut ? 1.32 : 1);
    if (aspect > 1) {
      // landscape: the setting decides how many metres of pitch you see across
      var visW = cs.width * (P0w(m) / 74) / (podiumShot ? 2.1 : cutK);
      var fitW = W / visW;
      var vhT = (visW / aspect) * (atCorner ? 1.4 : 1);
      if (!vhCur) vhCur = vhT;
      vhCur += (vhT - vhCur) * Math.min(1, dt * 3.5);
      scale = Math.min(H / vhCur, fitW); viewW = W / scale;
    } else { viewW = base * (62 / cs.width); scale = W / viewW; }
    var P = m.pitch;
    syS = scale * (podiumShot ? 1 : VSK);
    spriteY = podiumShot ? 1 : (1 / VSK);
    var viewH = H / syS;
    var b = m.ball;
    var tx = b.x + b.vx * 0.14;
    /* the camera sits ahead of the ball, on the side it is attacking, because that is where
       the picture has to be: the man is at the bottom of the frame and the goal he is shooting
       at is in it. A camera centred on the ball can never show a goal 48 metres away. */
    var atkLead = m.human ? (m.teams[m.userTeam].attackY * viewH * 0.42) : 0;
    var ty = b.y + b.vy * 0.14 + atkLead + (m.human ? -cs.lead : 0);
    if (podiumShot) { tx = 0; ty = 2.0; }
    if (cut) { tx = m.lastScorer.x; ty = m.lastScorer.y; }
    if (atCorner) {
      // at a set piece the ball is at the flag: pull the view towards the box so you can see the runners
      var atk0 = m.teams[sp0.team].attackY, gy0 = atk0 * (P.l / 2);
      tx = b.x * 0.40;
      ty = b.y * 0.45 + (gy0 - atk0 * 9) * 0.55;
    }
    var limX = Math.max(0, P.w / 2 + 14 - viewW / 2);
    var limY = Math.max(0, P.l / 2 + 14 - viewH / 2);
    tx = clamp(tx, -limX, limX);
    ty = clamp(ty, -limY, limY);
    if (!m._camInit) { cam.x = tx; cam.y = ty; m._camInit = true; }
    // a cut is a cut: it lands on the new shot in one frame, everything else drifts
    /* a kickoff is a cut: the restart is from the centre spot and the camera lands on it */
    var koCut = m.state === 'kickoff' && !m._koCut;
    m._koCut = m.state === 'kickoff';
    var k = (cut && !m._camCut) || koCut ? 1 : Math.min(1, dt * 4.2);
    m._camCut = cut;
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  FB.localDigits = localDigits;
  FB.Renderer = { init: init, resize: resize, view: function () { return { scale: scale, width: W / scale, height: H / scale, w: W, h: H, camX: cam.x, camY: cam.y }; } };

  function minuteOf(m) {
    // item 15: extra time reads 90-105 and 105-120, not 135
    if (m.half >= 3) {
      var base = m.half === 3 ? 90 : 105;
      return Math.min(120, base + Math.max(1, Math.floor((m.clock / m.halfLen) * 15) + 1));
    }
    var played = ((m.half - 1) * 45) + (m.clock / m.halfLen) * 45;
    return Math.min(m.half === 1 ? 45 : 90, Math.max(1, Math.floor(played) + 1));
  }
  /* every number on the match screens is western, in both languages. The Arabic-Indic
     zero in the display face is a dot, so a stats table read "· · ٣ ·" and the half-time
     scoreline read "· - ١": a number nobody can read is a bug, not a style. */
  function localDigits(s) { return String(s); }
  function clockText(m) {
    // the clock is part of the Arabic screen: Arabic digits and an Arabic half label
    var ar = FB.lang === 'ar';
    var half = ar ? (m.half === 1 ? 'ش١' : 'ش٢') : (m.half === 1 ? '1H' : '2H');
    var txt = m.extra
      ? (m.half === 1 ? 45 : 90) + '+' + (m.addedMin[m.half - 1] || 1)
      : String(minuteOf(m));
    return localDigits(txt) + "'  " + half;
  }

  var SKINS = ['#D9A47A', '#C58B62', '#B8794F', '#E2B28C', '#A8693F'];
  var HAIRS = ['#1B1512', '#2A1A10', '#3B2A1B', '#120E0C', '#241A14'];
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function limb(g, x1, y1, x2, y2, w, col) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }

  /* an upright figure seen from a high three-quarter angle: feet at (p.x, p.y).
     The proportions are a footballer's, not a mascot's: 1 unit is about 0.62 m, so the head
     is a seventh of the body instead of a quarter, the shoulders are 0.72 units wide and the
     legs are nearly half the height. Every man on the pitch is built from the same skeleton
     but not from the same body: height, build, skin, hair, boots and sleeve length all vary
     by his index, so a squad does not look like eleven copies. */
  var SKINS = ['#E8B98F', '#DCA97E', '#C9926A', '#B57A4F', '#8F5A34', '#6E4526'];
  var HAIRS = ['#15100D', '#241A12', '#3A2416', '#4C3220'];
  var BOOTS = ['#141414', '#EFEFEF', '#E63946', '#1E7FC2', '#F2C300'];
  function hsh(n, m) { return Math.abs((n * 2654435761) >>> 0) % m; }

  function drawPlayer(g, p, m) {
    /* The look used to be the squad index plus one, so the left-back of every club in the
       league was the same man: same height, same hair, same boots. A man's body belongs to
       the man, not to the shirt number he happens to wear, so the seed is his name. */
    var seed = p.seed || (p.seed = (function () {
      var nm = (p.name && (p.name.ar || p.name.en)) || ('p' + (p.i || 0));
      var h = 2166136261, i2;
      for (i2 = 0; i2 < nm.length; i2++) { h ^= nm.charCodeAt(i2); h = (h * 16777619) >>> 0; }
      return (h % 100003) + 1;
    })());
    var skin = SKINS[hsh(seed + 3, SKINS.length)];
    var hairCol = HAIRS[hsh(seed + 11, HAIRS.length)];
    var hairStyle = hsh(seed + 7, 5);          // 0 buzz, 1 short, 2 curly, 3 bald, 4 afro
    var bootCol = BOOTS[hsh(seed + 19, BOOTS.length)];
    var longSleeve = hsh(seed + 23, 7) === 0;
    var H = 0.94 + hsh(seed + 29, 13) * 0.01;  // 0.94 .. 1.06 of the drawn height
    var BW = 0.93 + hsh(seed + 31, 15) * 0.01; // 0.93 .. 1.07 of the drawn build
    var sp = Math.hypot(p.vx, p.vy);
    var cd = Math.cos(p.dir), sd = Math.sin(p.dir);
    var sockCol = p.c1;
    var shorts = p.isGK ? '#101010' : p.c2;

    g.save();
    g.translate(p.x, p.y);
    /* under the squashed camera a man is drawn at the size the depth says he should be:
       near the bottom of the frame he is a full figure, far up the pitch he is smaller, and
       that size difference is the depth cue the flattened pitch cannot give by itself. */
    if (sprF > 0) g.scale(sprF, sprF / VSK);
    /* your side carries a mark at his feet. Which shirt is yours is answered before the eye
       has read a colour at all, and it answers at phone size where a kit is eight pixels of
       shirt. The opponent never gets one. */
    if (m && p.team === m.userTeam && m.state !== 'ceremony') {
      g.beginPath();
      g.moveTo(0, 0.74); g.lineTo(-0.4, 0.24); g.lineTo(0.4, 0.24); g.closePath();
      g.fillStyle = 'rgba(43,227,196,.96)'; g.fill();
      g.lineWidth = 0.1; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke();
    }
    // contact shadow, so the player stands on the grass instead of floating over it
    g.beginPath();
    g.ellipse(0, 0.07, 0.62, 0.27, 0, 0, TAU);
    g.fillStyle = 'rgba(0,0,0,.26)';
    g.fill();
    // the man on the ball carries a ring at his feet, so two players in a heap still read as two
    if (m && m.ball && m.ball.owner === p) {
      g.beginPath(); g.ellipse(0, 0.09, 0.9, 0.4, 0, 0, TAU);
      g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 0.13; g.stroke();
    }
    if (p.hopH) g.translate(0, -p.hopH);

    /* a sliding man, a keeper going down, a celebration slide: the body is horizontal and
       none of the standing geometry applies */
    var celSlide = p.celeb && p.celeb.type === 'slide';
    if (p.slide > 0 || celSlide || (p.isGK && p.dive > 0)) {
      var ang = celSlide ? p.dir : (p.slide > 0 ? p.dir : (p.diveX >= p.x ? 0 : Math.PI));
      g.rotate(ang);
      limb(g, -0.85, -0.14, 0.16, -0.14, 0.32, skin);
      limb(g, -0.85, 0.14, 0.2, 0.14, 0.32, skin);
      rr(g, -0.5, -0.4, 1.0, 0.8, 0.28); g.fillStyle = p.c1; g.fill();
      g.lineWidth = 0.07; g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke();
      rr(g, -0.5, -0.4, 0.5, 0.8, 0.24); g.fillStyle = shorts; g.fill();
      g.beginPath(); g.arc(0.72, 0, 0.24, 0, TAU); g.fillStyle = skin; g.fill();
      g.beginPath(); g.arc(0.62, 0, 0.25, Math.PI * 0.55, Math.PI * 1.45); g.fillStyle = hairCol; g.fill();
      if (p.isGK) { g.beginPath(); g.arc(1.05, -0.38, 0.18, 0, TAU); g.arc(1.05, 0.38, 0.18, 0, TAU); g.fillStyle = '#F2C300'; g.fill(); }
      g.restore();
      return;
    }

    var k = 1.12;
    g.scale(k * H, k * H);
    var ph = p.run || 0;
    var amp = Math.min(1, sp / 4.2);
    var lean = Math.min(0.09, sp * 0.014) * (cd >= 0 ? 1 : -1);
    g.rotate(lean * 0.5);
    var idle = Math.sin((m.clock || 0) * 2.6 + (p.i || 0)) * 0.02 * (1 - amp);
    g.translate(0, -Math.abs(Math.sin(ph)) * 0.05 * amp - idle);

    var celJump = p.celeb && p.celeb.type === 'jump';
    var celArms = p.celeb && p.celeb.type === 'arms';
    if (celJump) g.translate(0, -Math.abs(Math.sin((m.clock || 0) * 7)) * 0.3);

    // skeleton: feet at 0, hip at -1.42, shoulder at -2.28, head centre at -2.58
    var HIP = -1.42, KNEE = -0.74, ANKLE = -0.1, WAIST = -1.56, SHO = -2.28, HEADC = -2.58, HR = 0.185;
    var shoX = 0.38 * BW, waistX = 0.25 * BW, hipX = 0.2 * BW;

    var sw = Math.sin(ph) * 0.40 * amp;
    var lift = Math.max(0, Math.sin(ph)) * 0.2 * amp, lift2 = Math.max(0, -Math.sin(ph)) * 0.2 * amp;

    // ---- legs: thigh in skin, sock from the knee, boot at the foot
    for (var s = -1; s <= 1; s += 2) {
      var swing = s > 0 ? sw : -sw;
      var hx = s * hipX, hy = HIP;
      var fx = hx + cd * swing * 1.5, fy = ANKLE - (s > 0 ? lift : lift2);
      var kx = (hx + fx) * 0.5 + cd * 0.04, ky = (hy + fy) * 0.5;
      limb(g, hx, hy, kx, ky, 0.225, skin);
      limb(g, kx, ky, fx, fy, 0.195, sockCol);
      limb(g, kx, ky + 0.02, kx, ky + 0.1, 0.19, p.c2);       // sock band
      g.fillStyle = bootCol;
      g.beginPath(); g.ellipse(fx + cd * 0.05, fy, 0.135, 0.085, 0, 0, TAU); g.fill();
    }

    // ---- shorts
    g.fillStyle = shorts;
    rr(g, -0.24 * BW, WAIST - 0.02, 0.48 * BW, 0.42, 0.1); g.fill();
    g.lineWidth = 0.05; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
    g.fillStyle = shorts;
    g.fillRect(-0.02, WAIST + 0.22, 0.04, 0.2);

    // ---- torso: tapered from the shoulders to the waist, with a soft shoulder line
    g.beginPath();
    g.moveTo(-shoX, SHO + 0.06);
    g.quadraticCurveTo(0, SHO - 0.06, shoX, SHO + 0.06);
    g.quadraticCurveTo(shoX * 0.85, WAIST - 0.3, waistX, WAIST);
    g.quadraticCurveTo(0, WAIST + 0.04, -waistX, WAIST);
    g.quadraticCurveTo(-shoX * 0.85, WAIST - 0.3, -shoX, SHO + 0.06);
    g.closePath();
    g.fillStyle = p.c1; g.fill();
    g.save(); g.clip();
    var sh = g.createLinearGradient(-shoX, SHO, shoX, WAIST);
    sh.addColorStop(0, 'rgba(255,255,255,.16)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(0,0,0,.24)');
    g.fillStyle = sh; g.fillRect(-shoX, SHO - 0.1, shoX * 2, WAIST - SHO + 0.2);
    // the trim colour runs down one side, the way most of these shirts are made
    g.fillStyle = p.c2; g.globalAlpha = p.isGK ? 0 : 0.9;
    g.fillRect(shoX * 0.55, SHO - 0.1, shoX * 0.45, WAIST - SHO + 0.2);
    g.globalAlpha = 1;
    g.restore();
    g.lineWidth = 0.055; g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke();

    // ---- collar
    g.beginPath(); g.arc(0, SHO + 0.04, 0.13, 0, TAU);
    g.fillStyle = p.c2; g.fill();

    // ---- arms: short sleeve on the shoulder, skin below, hands swinging opposite the legs
    for (var a = -1; a <= 1; a += 2) {
      var ax = a * (shoX - 0.04), ay = SHO + 0.1;
      var asw = -sw * a;
      var hx2, hy2;
      if (celArms) { hx2 = a * 0.52 + Math.sin((m.clock || 0) * 8) * 0.08; hy2 = SHO - 0.66; }
      else { hx2 = ax + a * 0.07 + cd * asw * 1.05; hy2 = ay + 0.78 - Math.abs(asw) * 0.18; }
      limb(g, ax, ay, hx2, hy2, 0.14, skin);
      if (!longSleeve) {
        var sx2 = ax + (hx2 - ax) * 0.34, sy2 = ay + (hy2 - ay) * 0.34;
        limb(g, ax, ay, sx2, sy2, 0.155, p.c1);
      } else {
        var sx3 = ax + (hx2 - ax) * 0.86, sy3 = ay + (hy2 - ay) * 0.86;
        limb(g, ax, ay, sx3, sy3, 0.135, p.c1);
      }
      g.beginPath(); g.arc(hx2, hy2, 0.072, 0, TAU);
      g.fillStyle = p.isGK ? '#F2C300' : skin; g.fill();
    }

    // ---- neck and head
    limb(g, 0, SHO - 0.02, 0, HEADC + HR * 0.6, 0.17, skin);
    var hdx = cd * 0.035, hdy = HEADC;
    g.beginPath(); g.arc(hdx, hdy, HR, 0, TAU);
    g.fillStyle = skin; g.fill();
    g.lineWidth = 0.03; g.strokeStyle = 'rgba(0,0,0,.28)'; g.stroke();
    // ears
    g.fillStyle = skin;
    g.beginPath(); g.arc(hdx - HR * 0.96, hdy + 0.02, 0.052, 0, TAU); g.fill();
    g.beginPath(); g.arc(hdx + HR * 0.96, hdy + 0.02, 0.052, 0, TAU); g.fill();

    /* hair: five styles, and a man facing away is all hair because that is what you see */
    if (hairStyle !== 3) {
      g.fillStyle = hairCol;
      var back = sd < -0.15;
      g.beginPath();
      if (back) {
        g.arc(hdx, hdy + 0.005, HR * 1.02, 0, TAU);
      } else if (hairStyle === 4) {
        g.arc(hdx, hdy - 0.02, HR * 1.12, Math.PI * 1.02, Math.PI * 1.98);
        g.closePath();
      } else if (hairStyle === 2) {
        g.arc(hdx, hdy - 0.01, HR * 1.06, Math.PI * 1.0, Math.PI * 2.0);
        g.closePath();
      } else if (hairStyle === 0) {
        g.arc(hdx, hdy + 0.02, HR * 0.98, Math.PI * 1.15, Math.PI * 1.85);
        g.closePath();
      } else {
        g.arc(hdx, hdy - 0.005, HR * 1.02, Math.PI * 1.05, Math.PI * 1.95);
        g.closePath();
      }
      g.fill();
      if (hairStyle === 2 && !back) {
        for (var cu = -1; cu <= 1; cu++) {
          g.beginPath(); g.arc(hdx + cu * HR * 0.55, hdy - HR * 0.72, HR * 0.42, 0, TAU); g.fill();
        }
      }
      g.beginPath(); g.arc(hdx, hdy - HR * 0.2, HR * 0.9, Math.PI * 1.15, Math.PI * 1.75);
      g.lineWidth = 0.045; g.strokeStyle = 'rgba(255,255,255,.13)'; g.stroke();
    }

    /* the face, only when the head is big enough on screen to hold it: at gameplay zoom a
       head is seven pixels and eyes would be a smudge, in a close-up it is a face */
    if (sd > 0.15 && HR * k * H * scale > 4.2) {
      g.fillStyle = '#20160F';
      g.beginPath(); g.arc(hdx - HR * 0.36, hdy - HR * 0.06, 0.022, 0, TAU); g.fill();
      g.beginPath(); g.arc(hdx + HR * 0.36, hdy - HR * 0.06, 0.022, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(40,26,16,.75)'; g.lineWidth = 0.018; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hdx - HR * 0.5, hdy - HR * 0.36); g.lineTo(hdx - HR * 0.2, hdy - HR * 0.4); g.stroke();
      g.beginPath(); g.moveTo(hdx + HR * 0.2, hdy - HR * 0.4); g.lineTo(hdx + HR * 0.5, hdy - HR * 0.36); g.stroke();
      g.beginPath(); g.moveTo(hdx, hdy + HR * 0.1); g.lineTo(hdx + HR * 0.06, hdy + HR * 0.34); g.stroke();
      g.beginPath(); g.moveTo(hdx - HR * 0.24, hdy + HR * 0.52); g.quadraticCurveTo(hdx, hdy + HR * 0.66, hdx + HR * 0.24, hdy + HR * 0.52); g.stroke();
    }
    g.restore();

    // the referee's card, held up beside his head
    if (p.cardShow) {
      g.save();
      g.translate(0.95, -3.5);
      g.rotate(0.22);
      g.fillStyle = 'rgba(0,0,0,.28)';
      rr(g, -0.46, -0.68, 0.95, 1.42, 0.09); g.fill();
      g.fillStyle = p.cardShow.color === 'red' ? '#E23A2E' : '#F5CE1B';
      g.strokeStyle = '#fff'; g.lineWidth = 0.09;
      rr(g, -0.42, -0.62, 0.84, 1.26, 0.08); g.fill(); g.stroke();
      g.restore();
    }
  }

  function drawSetPiece(g, m) {
    var sp = m.setPiece;
    if (!sp || m.state !== 'setpiece') return;
    var b = m.ball, aim = sp.aim || b;
    if (sp.type === 'corner' && sp.target) aim = { x: sp.target.x, y: sp.target.y };
    var power = Math.max(0.18, sp.charge || 0.35);
    // item 16: the guide stays inside the phone's viewport. On a free kick from 30 metres the
    // target was off the top of the screen, so you aimed at nothing. The marker is pulled to the
    // edge of what you can see and an arrow points on to the real target; the kick itself still
    // goes where the aim says.
    var halfW2 = viewW / 2, halfH2 = (H / scale) / 2;
    var markR = 1.1 + power * 0.9 + 0.5;
    // the caption band (scoreboard, commentary pill, ticker) is reserved: the marker goes
    // below it, and the line is simply shorter if that leaves less room
    var capPx = 46, ce = document.getElementById('comm'), te = document.getElementById('ticker');
    if (ce && !ce.hidden) { var cr2 = ce.getBoundingClientRect(); if (cr2.height) capPx = Math.max(capPx, cr2.bottom + 6); }
    if (te && !te.hidden) { var tr2 = te.getBoundingClientRect(); if (tr2.height) capPx = Math.max(capPx, tr2.bottom + 6); }
    var hx0 = cam.x - halfW2 + markR, hx1 = cam.x + halfW2 - markR;
    var hy0 = cam.y - halfH2 + capPx / scale + markR, hy1 = cam.y + halfH2 - 10 / scale - markR;
    if (hy0 > hy1) { hy0 = hy1 = (hy0 + hy1) / 2; }
    var ax2 = clamp(aim.x, hx0, hx1), ay2 = clamp(aim.y, hy0, hy1);
    var offView = Math.abs(ax2 - aim.x) > 0.001 || Math.abs(ay2 - aim.y) > 0.001;
    g.save();
    g.setLineDash([0.9, 0.7]);
    g.lineWidth = 0.22;
    g.strokeStyle = 'rgba(230, 57, 70,' + (0.55 + power * 0.4).toFixed(2) + ')';
    g.beginPath();
    g.moveTo(b.x, b.y);
    g.lineTo(ax2, ay2);
    g.stroke();
    g.setLineDash([]);
    g.beginPath();
    g.arc(ax2, ay2, 1.1 + power * 0.9, 0, TAU);
    g.stroke();
    g.beginPath();
    g.arc(ax2, ay2, 0.32, 0, TAU);
    g.fillStyle = 'rgba(230, 57, 70,.95)';
    g.fill();
    if (offView) {
      var ux2 = aim.x - ax2, uy2 = aim.y - ay2, ul = Math.hypot(ux2, uy2) || 1;
      ux2 /= ul; uy2 /= ul;
      g.beginPath();
      g.moveTo(ax2 + ux2 * 1.35, ay2 + uy2 * 1.35);
      g.lineTo(ax2 + ux2 * 0.55 - uy2 * 0.55, ay2 + uy2 * 0.55 + ux2 * 0.55);
      g.lineTo(ax2 + ux2 * 0.55 + uy2 * 0.55, ay2 + uy2 * 0.55 - ux2 * 0.55);
      g.closePath();
      g.fillStyle = 'rgba(230, 57, 70,.95)';
      g.fill();
    }
    /* item 13: the bracket on the side the ball will bend toward */
    if (sp.curl) {
      g.beginPath();
      g.arc(ax2 + sp.curl * 2.2, ay2, 1.1 + power * 0.9, -0.85, 0.85);
      g.strokeStyle = 'rgba(255,255,255,.6)';
      g.lineWidth = 0.18;
      g.stroke();
    }
    if (sp.type === 'corner' && sp.target) {
      g.beginPath(); g.arc(ax2, ay2, 1.5, 0, TAU);
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.16; g.stroke();
    }
    /* item 14: the flight the ball is about to take, so you can see it lift before you kick */
    if (sp.preview && sp.preview.length > 1) {
      g.save();
      g.setLineDash([0.5, 0.55]);
      g.lineWidth = 0.17;
      for (var pi = 1; pi < sp.preview.length; pi++) {
        var q0 = sp.preview[pi - 1], q1 = sp.preview[pi];
        var al = Math.min(0.6, 0.12 + ((q0.z + q1.z) / 2) * 0.07);
        g.strokeStyle = 'rgba(246,243,236,' + al.toFixed(2) + ')';
        g.beginPath();
        g.moveTo(q0.x, q0.y - q0.z * 0.4);
        g.lineTo(q1.x, q1.y - q1.z * 0.4);
        g.stroke();
      }
      g.restore();
    }
    g.restore();
  }

  /* The same set-piece marker, drawn through the lens. A straight line on the ground is a
     straight line on the screen, so the guide is still two projected points; only the circles
     need the local scale k, because a metre near the camera is worth more pixels than a metre
     at the far end. */
  function drawSetPiece3D(g, m, pr) {
    var sp = m.setPiece;
    if (!sp) return;
    var b = m.ball, aim = sp.aim || b;
    if (sp.type === 'corner' && sp.target) aim = { x: sp.target.x, y: sp.target.y };
    var power = Math.max(0.18, sp.charge || 0.35);
    var a1 = pr.pj(b.x, b.y, 0);
    var a2 = pr.pj(aim.x, aim.y, 0);
    if (!a2) return;
    var sx2 = a2.x, sy2 = a2.y, offView = false;
    var pad = 18;
    if (sx2 < pad) { sx2 = pad; offView = true; }
    if (sx2 > W - pad) { sx2 = W - pad; offView = true; }
    if (sy2 < 96) { sy2 = 96; offView = true; }
    if (sy2 > H - 54) { sy2 = H - 54; offView = true; }
    g.save();
    if (a1) {
      g.setLineDash([6, 5]);
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(230, 57, 70,' + (0.55 + power * 0.4).toFixed(2) + ')';
      g.beginPath(); g.moveTo(a1.x, a1.y); g.lineTo(sx2, sy2); g.stroke();
      g.setLineDash([]);
    }
    var kk = a2.k;
    g.strokeStyle = 'rgba(230, 57, 70,.95)';
    g.lineWidth = 2;
    g.beginPath(); g.arc(sx2, sy2, Math.max(6, (1.1 + power * 0.9) * kk), 0, TAU); g.stroke();
    g.beginPath(); g.arc(sx2, sy2, Math.max(2, 0.32 * kk), 0, TAU);
    g.fillStyle = 'rgba(230, 57, 70,.95)'; g.fill();
    if (offView) {
      var ux2 = aim.x - b.x, uy2 = aim.y - b.y, ul = Math.hypot(ux2, uy2) || 1;
      ux2 /= ul; uy2 /= ul;
      var ang = Math.atan2(uy2, ux2);
      g.save(); g.translate(sx2, sy2); g.rotate(ang);
      g.beginPath(); g.moveTo(14, 0); g.lineTo(2, -7); g.lineTo(2, 7); g.closePath();
      g.fillStyle = 'rgba(230, 57, 70,.95)'; g.fill(); g.restore();
    }
    if (sp.preview && sp.preview.length > 1) {
      g.setLineDash([4, 4]);
      g.lineWidth = 1.6;
      g.strokeStyle = 'rgba(246,243,236,.45)';
      g.beginPath();
      for (var pi = 0; pi < sp.preview.length; pi++) {
        var q = pr.pj(sp.preview[pi].x, sp.preview[pi].y, sp.preview[pi].z || 0);
        if (!q) continue;
        if (pi === 0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y);
      }
      g.stroke(); g.setLineDash([]);
    }
    g.restore();
  }

  /* item 15: the shootout needs its own scoreboard, because the match score does not
     move during it. Drawn on the canvas so it sits above the pitch, under the HUD. */
  function drawShootout(g, m) {
    var so = m.shootout;
    if (!so || !so.active || so.done) return;
    var T = FB.t || function (k) { return k; };
    var view = FB.Renderer.view();
    var cx = view.width / 2, cy = view.height * 0.16;
    var line = T('pensTally') + '  ' + T('pensYou') + ' ' + localDigits(String(so.me)) +
               ' - ' + localDigits(String(so.opp)) + ' ' + T('pensOpp');
    var sub = so.turn === 0 ? T('pensKick') : T('pensKickOpp');
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 2.1px system-ui, -apple-system, sans-serif';
    var w = Math.max(g.measureText(line).width, g.measureText(sub).width) + 2.4;
    g.fillStyle = 'rgba(8,10,9,.72)';
    rr(g, cx - w / 2, cy - 1.9, w, 3.6, 0.9); g.fill();
    g.strokeStyle = 'rgba(230, 57, 70,.55)'; g.lineWidth = 0.08; g.stroke();
    g.fillStyle = '#F7C877';
    g.fillText(line, cx, cy - 0.6);
    g.font = '500 1.6px system-ui, -apple-system, sans-serif';
    g.fillStyle = 'rgba(246,243,236,.82)';
    g.fillText(sub, cx, cy + 1.1);
    g.restore();
  }

  function drawPenalty(g, m) {
    var pen = m.pen;
    if (!pen || m.state !== 'penalty') return;
    var P = m.pitch, b = m.ball;
    var human = m.human && pen.team === m.userTeam;
    var aim = human ? pen.aim : (pen.aiAim || 0);
    var gx = aim * P.goalW * 0.46;
    var power = Math.max(0.15, pen.charge || 0);
    g.save();
    g.setLineDash([0.8, 0.6]);
    g.lineWidth = 0.16;
    g.strokeStyle = 'rgba(230, 57, 70,' + (0.45 + power * 0.45).toFixed(2) + ')';
    g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(gx, pen.goalY); g.stroke();
    g.setLineDash([]);
    g.beginPath(); g.arc(gx, pen.goalY, 0.7 + power * 0.6, 0, TAU);
    g.stroke();
    g.beginPath(); g.arc(gx, pen.goalY, 0.24, 0, TAU);
    g.fillStyle = 'rgba(230, 57, 70,.95)'; g.fill();
    if (pen.taker) {
      g.beginPath();
      g.arc(pen.taker.x, pen.taker.y - 0.6, 1.0, -Math.PI / 2, -Math.PI / 2 + TAU * power);
      g.strokeStyle = 'rgba(230, 57, 70,.95)'; g.lineWidth = 0.18; g.stroke();
    }
    g.restore();
  }

  function drawEntities(g, m) {
    var i, p, b = m.ball;
    // the contact shadow belongs to drawPlayer only: drawing it here as well made every player
    // sit on a double, offset shadow
    var z = b.z;
    g.fillStyle = 'rgba(0,0,0,.32)';
    g.beginPath();
    g.ellipse(b.x + 0.1, b.y + 0.24 + z * 0.10, 0.34 * (1 + z * 0.05), 0.22 * (1 + z * 0.05), 0, 0, TAU);
    g.fill();

    if (m.ctrl && m.state !== 'ceremony') {
      g.beginPath(); g.ellipse(m.ctrl.x, m.ctrl.y, 1.15, 0.52, 0, 0, TAU);
      g.strokeStyle = 'rgba(230, 57, 70,.98)'; g.lineWidth = 0.14; g.stroke();
      g.beginPath(); g.ellipse(m.ctrl.x, m.ctrl.y, 1.45, 0.68, 0, 0, TAU);
      g.strokeStyle = 'rgba(230, 57, 70,.25)'; g.lineWidth = 0.2; g.stroke();
    }
    var order = (m.ref ? m.players.concat([m.ref]) : m.players.slice()).sort(function (a, c) { return a.y - c.y; });
    var ballDrawn = false;
    for (i = 0; i < order.length; i++) {
      if (!FB.shown(order[i])) continue;
      if (VSK !== 1) {
        var ty2 = (order[i].y - cam.y) * syS + H / 2;
        var t2 = clamp(ty2 / H, 0, 1);
        sprF = (19 + 15 * t2) / (2.0 * scale);
      } else sprF = 0;
      drawPlayer(g, order[i], m);
    }
    sprF = 0;
    if (m.ctrl && m.state !== 'ceremony') {
      var cc = m.ctrl;
      g.beginPath(); g.moveTo(cc.x - 0.5, cc.y - 3.55); g.lineTo(cc.x + 0.5, cc.y - 3.55); g.lineTo(cc.x, cc.y - 2.95); g.closePath();
      g.fillStyle = 'rgba(230, 57, 70,.98)'; g.fill();
    }

    // names: only the men a viewer needs, not all 22. Your man and the man on the ball
    // always; then anyone close enough to the ball to matter, your team before theirs,
    // capped. Placements are worked out first and drawn after, so two labels can never
    // land on top of each other and none can be cut by the frame.
    var fs = Math.max(0.7, Math.min(1.6, 9.5 / (scale || 10)));
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 ' + fs.toFixed(2) + 'px system-ui, -apple-system, Segoe UI, sans-serif';
    var LABEL_MAX = (window.__labelMax || 6), LABEL_R = (window.__labelR || 14), topBand = 62, padX = 6, padY = 6;
    var cands = [];
    if (m.state === 'ceremony') return;
    for (i = 0; i < m.players.length; i++) {
      p = m.players[i];
      if (!FB.onPitch(p)) continue;   // a sent-off man keeps no name over a body that is not there
      var nm = p.name && p.name[FB.lang] ? p.name[FB.lang] : (p.name && p.name.ar) || '';
      if (!nm) continue;
      // a man who is not on the screen gets no label: a name floating at the edge with no
      // body under it is worse than no name at all
      var sxP = (p.x - cam.x) * scale + W / 2, syP = (p.y - cam.y) * syS + H / 2;
      if (sxP < -24 || sxP > W + 24 || syP < topBand - 4 || syP > H - 2) continue;
      var isMine = (p === m.ctrl), onBall = (m.ball.owner === p);
      var dd = Math.hypot(p.x - m.ball.x, p.y - m.ball.y);
      if (!isMine && !onBall && dd > LABEL_R) continue;
      cands.push({ p: p, t: nm, must: isMine || onBall, mine: isMine,
                   pr: isMine ? 0 : (onBall ? 1 : (p.team === m.userTeam ? 2 : 3)), d: dd });
    }
    cands.sort(function (a2, b2) { return (a2.pr - b2.pr) || (a2.d - b2.d); });
    var viewHalf = W / (2 * scale);
    // every man's sprite box, so a name is never laid across another player's body
    var bodies = [];
    for (i = 0; i < m.players.length; i++) {
      var bp = m.players[i];
      if (!FB.shown(bp)) continue;
      bodies.push([(bp.x - 0.85 - cam.x) * scale + W / 2, (bp.y - 2.95 - cam.y) * syS + H / 2,
                   (bp.x + 0.85 - cam.x) * scale + W / 2, (bp.y + 0.25 - cam.y) * syS + H / 2, bp.i]);
    }
    var onBodies = 0;
    // the world heights between which a label's box stays fully inside the frame

    var draws = [], clashN = 0, edgeN = 0, ctrlDrawn = false;
    function overlaps(a2, b2) { return a2[0] < b2[2] + 2 && a2[2] + 2 > b2[0] && a2[1] < b2[3] && a2[3] > b2[1]; }
    for (i = 0; i < cands.length; i++) {
      if (draws.length >= LABEL_MAX && !cands[i].must) continue;
      var it = cands[i];
      // the real glyph box, measured, so a label is never cut and never guessed at
      var mm = g.measureText(it.t);
      var w = mm.width;
      var asc = (mm.actualBoundingBoxAscent || fs * 0.85) + 0.06;
      var desc = (mm.actualBoundingBoxDescent || fs * 0.25) + 0.06;
      var loW = cam.y + (topBand - H / 2) / scale + asc;
      var hiW = cam.y + (H - padY - H / 2) / scale - desc;
      var halfWorld = w / 2 + 0.2;
      var edgePad = padX / scale;
      var minX = cam.x - viewHalf + halfWorld + edgePad;
      var maxX = cam.x + viewHalf - halfWorld - edgePad;
      if (minX > maxX) { edgeN++; continue; }   // the name is wider than the pitch view
      var tx = clamp(it.p.x, minX, maxX);
      // head first; a man who must be named gets his feet, a second line, and a step to either
      // side before he is allowed to lose the name
      var tries = [{ dy: -4.05, dx: 0 }];
      if (it.must) {
        // a man who must be named: up a line at a time, then down, then a step to either side
        for (var up = 1; up <= 5; up++) tries.push({ dy: -4.05 - fs * 2.4 * up, dx: 0 });
        tries.push({ dy: 4.4, dx: 0 });
        for (var dn = 1; dn <= 2; dn++) tries.push({ dy: 4.4 + fs * 2.4 * dn, dx: 0 });
        for (var sd = 1; sd <= 2; sd++) {
          tries.push({ dy: -4.05, dx: 1.6 * sd }, { dy: -4.05, dx: -1.6 * sd });
        }
      }
      var placed = false;
      for (var ti = 0; ti < tries.length && !placed; ti++) {
        var ly = it.p.y + tries[ti].dy;
        var txT = clamp(it.p.x + tries[ti].dx, minX, maxX);
        var sy = (ly - cam.y) * syS + H / 2;
        var sy0 = (ly - asc - cam.y) * syS + H / 2;
        var sy1 = (ly + desc - cam.y) * syS + H / 2;
        if (sy < topBand + fs || sy0 < topBand || sy1 > H - padY) { edgeN++; continue; }
        var box = [(txT - w / 2 - cam.x) * scale + W / 2, sy0, (txT + w / 2 - cam.x) * scale + W / 2, sy1];
        var hit = -1;
        for (var bi = 0; bi < draws.length; bi++) if (overlaps(box, draws[bi].box)) { hit = bi; break; }
        if (hit >= 0) { clashN++; continue; }
        var onBody = false;
        for (var bd = 0; bd < bodies.length; bd++) {
          if (bodies[bd][4] === it.p.i) continue;      // his own body is his to sit on
          if (overlaps(box, bodies[bd])) { onBody = true; break; }
        }
        if (onBody) { onBodies++; continue; }
        draws.push({ t: it.t, tx: txT, ly: ly, mine: it.mine, team: it.p.team, box: box, i: it.p.i });
        placed = true;
      }
      if (!placed && it.must && hiW > loW) {
        // last resort: the nearest legal height, and if another label is in the way that one
        // gives way, because the man you are controlling is never the one left nameless
        var ly3 = clamp(it.p.y - 4.05, loW, hiW);
        var bx3 = [Math.max(0, (tx - w / 2 - cam.x) * scale + W / 2),
                   Math.max(0, (ly3 - fs * 0.72 - cam.y) * syS + H / 2),
                   Math.min(W, (tx + w / 2 - cam.x) * scale + W / 2),
                   Math.min(H, (ly3 + fs * 0.72 - cam.y) * syS + H / 2)];
        var blocked = false;
        for (var bd2 = 0; bd2 < bodies.length; bd2++) {
          if (bodies[bd2][4] === it.p.i) continue;
          if (overlaps(bx3, bodies[bd2])) { blocked = true; break; }
        }
        if (!blocked) {
          for (var ci = draws.length - 1; ci >= 0; ci--) {
            if (overlaps(bx3, draws[ci].box)) { draws.splice(ci, 1); break; }
          }
          draws.push({ t: it.t, tx: tx, ly: ly3, mine: it.mine, team: it.p.team, box: bx3, i: it.p.i });
          if (it.mine) ctrlDrawn = true;
        } else onBodies++;
      }
    }
    for (i = 0; i < draws.length; i++) {
      var dr = draws[i];
      g.lineWidth = fs * 0.5;
      g.strokeStyle = 'rgba(6,8,7,.88)';
      g.strokeText(dr.t, dr.tx, dr.ly);
      g.fillStyle = dr.mine ? '#F7C877' : (dr.team === m.userTeam ? 'rgba(246,243,236,.96)' : 'rgba(214,222,232,.72)');
      g.fillText(dr.t, dr.tx, dr.ly);
      if (dr.mine) ctrlDrawn = true;
    }
    if (FB.Renderer) {
      FB.Renderer.labelBoxes = draws.map(function (x2) { return x2.box.concat([x2.i]); });
      FB.Renderer.labelStats = { candidates: cands.length, drawn: draws.length,
        clashes: clashN, edge: edgeN, onBodies: onBodies, ctrlDrawn: ctrlDrawn };
    }

    var by = b.y - z * 0.4;   // height reads: a lob looks high, a throw sits in his hands
    /* item 14: a ball in the air carries a riser up from its shadow, and the shadow
       shrinks as it climbs, so height reads at a glance on a phone held at arm's length */
    if (z > 0.55) {
      g.beginPath();
      g.moveTo(b.x, b.y); g.lineTo(b.x, by);
      g.strokeStyle = 'rgba(246,243,236,' + Math.min(0.34, 0.05 + z * 0.04).toFixed(2) + ')';
      g.lineWidth = 0.07;
      g.stroke();
    }
    var shrink = 1 - Math.min(0.45, z * 0.03);
    // shadow on the grass under it, so height reads and it never vanishes into a shirt
    g.beginPath();
    g.ellipse(b.x, b.y, 0.34 * shrink, 0.2 * shrink, 0, 0, TAU);
    g.fillStyle = 'rgba(0,0,0,' + (0.28 - Math.min(0.18, z * 0.05)).toFixed(2) + ')';
    g.fill();
    var brad = 0.37 * (1 + Math.min(0.30, z * 0.024));
    g.beginPath(); g.arc(b.x, by, brad, 0, TAU);
    g.fillStyle = '#FFFFFF'; g.fill();
    g.strokeStyle = 'rgba(10,12,10,.85)'; g.lineWidth = 0.12; g.stroke();
    g.fillStyle = 'rgba(22,22,24,.78)';
    for (var k = 0; k < 3; k++) {
      var a = b.spin * 0.7 + k * TAU / 3;
      g.beginPath(); g.arc(b.x + Math.cos(a) * 0.16, by + Math.sin(a) * 0.16, 0.075, 0, TAU); g.fill();
    }

    if (m.human && m.ctrl && b.owner === m.ctrl && m.state === 'play' && FB.bestTarget) {
      var tg = FB.bestTarget(m, m.ctrl, FB.input.x, FB.input.y);
      if (tg) {
        g.beginPath(); g.ellipse(tg.x, tg.y, 1.3, 0.6, 0, 0, TAU);
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.12;
        g.setLineDash([0.35, 0.3]); g.stroke(); g.setLineDash([]);
      }
    }
    if (m.human && m.ctrl && m.state === 'play') {
      var cp = m.ctrl, st = cp.stamina;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(cp.x - 0.9, cp.y - 2.95 - 0.9, 1.8, 0.26);
      g.fillStyle = st > 0.3 ? 'rgba(230, 57, 70,.95)' : 'rgba(220,90,70,.95)';
      g.fillRect(cp.x - 0.9, cp.y - 2.95 - 0.9, 1.8 * st, 0.26);
    }
    if (m.charge > 0.02 && m.ctrl) {
      var c = m.ctrl;
      g.beginPath();
      g.ellipse(c.x, c.y, 1.6, 0.78, 0, -Math.PI / 2, -Math.PI / 2 + TAU * m.charge);
      g.strokeStyle = 'rgba(230, 57, 70,.95)'; g.lineWidth = 0.22; g.stroke();
    }
  }

  /* ---------------- the crowd ----------------
     The people are drawn every frame, not baked into the pitch, because a crowd that cannot
     move is a texture and reads as one. Only the seats inside the camera are touched, so the
     cost is a few hundred rectangles at the edge of the frame and nothing in the middle. */
  var crowdT = 0, crowdScore = -1, crowdWave = 0, crowdSkin = ['#C99B72', '#8C5A38', '#E0B48C', '#5E3A22'];
  /* ---------------- the trophy ceremony ----------------
     A podium at the centre circle, the cup in the captain's hands, confetti, and the ground on
     its feet. Drawn in world space like everything else on the pitch. */
  function drawCeremony(g, m, dt) {
    var c = m.ceremony;
    if (!c) return;
    c.t = (c.t || 0) + (dt || 0.016);
    var t = c.t;
    // the podium: three steps, the middle one raised
    var podY = 4.6;
    // three steps, seen from the same high angle as the pitch: each tier sits further back
    g.fillStyle = '#241B14';
    g.fillRect(-3.6, podY, 7.2, 1.9);
    g.fillStyle = '#2E2318';
    g.fillRect(-2.7, podY - 1.15, 5.4, 1.15);
    g.fillStyle = '#3A2C1D';
    g.fillRect(-1.8, podY - 2.2, 3.6, 1.05);
    g.strokeStyle = 'rgba(242,195,0,.6)'; g.lineWidth = 0.1;
    g.strokeRect(-3.6, podY, 7.2, 1.9);
    g.strokeRect(-2.7, podY - 1.15, 5.4, 1.15);
    g.strokeRect(-1.8, podY - 2.2, 3.6, 1.05);
    // confetti, falling and turning
    for (var i = 0; i < c.confetti.length; i++) {
      var f = c.confetti[i];
      var yy = f.y + ((t * f.v * 2.4) % 36);
      if (yy > 14) yy -= 36;
      g.save();
      g.translate(f.x, yy);
      g.rotate(t * 3 + f.ph);
      g.fillStyle = f.c;
      g.globalAlpha = 0.85;
      g.fillRect(-0.18, -0.1, 0.36, 0.2);
      g.restore();
    }
    g.globalAlpha = 1;
    // the cup, held up by the captain once he has it
    var cap = m.captain;
    if (cap) {
      var lift = Math.min(1, t / 1.6);
      var cx = cap.x, cy = cap.y - 3.35 - lift * 0.55;
      g.save();
      g.translate(cx, cy);
      g.scale(1.35, 1.35);
      g.fillStyle = '#F2C300';
      g.beginPath();
      g.moveTo(-0.5, -0.35); g.lineTo(0.5, -0.35); g.lineTo(0.34, 0.5);
      g.lineTo(-0.34, 0.5); g.closePath(); g.fill();
      g.fillRect(-0.1, 0.5, 0.2, 0.42);
      g.fillRect(-0.34, 0.9, 0.68, 0.16);
      g.strokeStyle = '#F2C300'; g.lineWidth = 0.13;
      g.beginPath(); g.arc(-0.5, -0.02, 0.24, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
      g.beginPath(); g.arc(0.5, -0.02, 0.24, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
      g.restore();
    }
  }

  function drawCrowd(g, m, dt) {
    if (!pitchTex || !pitchTex.seats) return;
    crowdT += (dt || 0.016);
    var sc = (m.score ? m.score[0] + m.score[1] : 0);
    if (crowdScore < 0) crowdScore = sc;
    else if (sc !== crowdScore) { crowdScore = sc; crowdWave = 1; }
    if (crowdWave > 0) crowdWave = Math.max(0, crowdWave - (dt || 0.016) * 0.11);
    var hw = W / (2 * scale) + 2, hh = H / (2 * scale) + 2;
    var x0 = cam.x - hw, x1 = cam.x + hw, y0 = cam.y - hh, y1 = cam.y + hh;
    var home = (m.teams && m.teams[0] && m.teams[0].kit) ? m.teams[0].kit.c1 : '#C8102E';
    var away = (m.teams && m.teams[1] && m.teams[1].kit) ? m.teams[1].kit.c1 : '#F2F0EA';
    var seats = pitchTex.seats, n = 0;
    for (var i = 0; i < seats.length; i++) {
      var st = seats[i];
      if (st.x < x0 || st.x > x1 || st.y < y0 || st.y > y1) continue;
      if (!st.c) {
        var k = st.k;
        st.c = k < 0.26 ? home
             : k < 0.34 ? away
             : k < 0.52 ? '#22262C'
             : k < 0.66 ? '#2E3238'
             : k < 0.76 ? '#3A2E28'
             : k < 0.86 ? '#4A4F57'
             : k < 0.94 ? '#DCD8CE'
             : '#6B4A2E';
        st.sk = crowdSkin[(st.ph * 7 | 0) % crowdSkin.length];
      }
      var bob = Math.sin(crowdT * 2.3 + st.ph) * 0.09;
      var wave = 0;
      if (crowdWave > 0) {
        // the wave runs round the ground rather than lifting the whole stand at once
        /* one wave takes about three seconds to pass a point, and it runs round the ground
           rather than shaking the whole stand at once */
        wave = Math.max(0, Math.sin(crowdT * 2.1 - (st.x + st.y) * 0.028)) * crowdWave * 0.42;
      }
      /* the stand recedes: a row further from the pitch is a smaller man in deeper shade,
         which is what stops the block of seats reading as wallpaper */
      var depth = 1 - st.row * 0.032;
      var yy = st.y - bob - wave;
      var hw2 = (st.s || 0.4) * 0.5 * depth, hh2 = (st.s || 0.4) * 0.62 * depth;
      g.fillStyle = 'rgba(0,0,0,.34)';
      g.fillRect(st.x - hw2, st.y + 0.1, hw2 * 2, 0.12);
      g.fillStyle = st.c;
      g.fillRect(st.x - hw2, yy - hh2, hw2 * 2, hh2);
      g.fillStyle = st.sk;
      g.fillRect(st.x - hw2 * 0.44, yy - hh2 - 0.15 * depth, hw2 * 0.88, 0.16 * depth);
      if (st.row > 2) {
        g.fillStyle = 'rgba(6,10,8,' + Math.min(0.42, (st.row - 2) * 0.035).toFixed(3) + ')';
        g.fillRect(st.x - hw2 - 0.02, yy - hh2 - 0.18, hw2 * 2 + 0.04, hh2 + 0.3);
      }
      n++;
    }
    window.__crowdDrawn = n;
  }

  function drawFx(g, m) {
    for (var i = 0; i < m.fx.length; i++) {
      var f = m.fx[i];
      var a = Math.max(0, f.life / f.max);
      g.fillStyle = (f.c || 'rgba(226,239,206,') + (a * 0.45) + ')';
      g.beginPath(); g.arc(f.x, f.y, 0.12 + (1 - a) * 0.22, 0, TAU); g.fill();
    }
  }

  function drawNumbers(m) {
    if (scale < 7) return;
    var fs = Math.round(clamp(scale * 0.55, 8, 12));
    g.font = '600 ' + fs + 'px "IBM Plex Sans Arabic", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (!FB.onPitch(p)) continue;   // item 7: no number over a man who is not there, card or no card
      var sx = (p.x - cam.x) * scale + W / 2;
      var sy = (p.y - cam.y) * syS + H / 2 - (p.slide > 0 ? 0 : 1.98 * 0.88 * syS * (1 / VSK));
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.fillText(p.num, sx + 1, sy + 1);
      g.fillStyle = p.ink;
      g.fillText(p.num, sx, sy);
    }
  }

  function drawRadar(m) {
    if (!rg) return;
    var w = rd.width, h = rd.height, P = m.pitch;
    rg.clearRect(0, 0, w, h);
    var s = Math.min((w - 10) / P.w, (h - 8) / P.l);
    rg.save();
    rg.translate(w / 2, h / 2);
    rg.scale(s, s);
    rg.fillStyle = 'rgba(8,26,16,.94)';
    rg.fillRect(-P.w / 2, -P.l / 2, P.w, P.l);
    rg.strokeStyle = 'rgba(242, 255, 248,.5)';
    rg.lineWidth = 1.2 / s;
    rg.strokeRect(-P.w / 2, -P.l / 2, P.w, P.l);
    rg.beginPath(); rg.moveTo(-P.w / 2, 0); rg.lineTo(P.w / 2, 0); rg.stroke();
    // both boxes, so the radar says where on the pitch the danger is
    rg.strokeStyle = 'rgba(242, 255, 248,.34)';
    rg.strokeRect(-P.boxW / 2, -P.l / 2, P.boxW, P.boxD);
    rg.strokeRect(-P.boxW / 2, P.l / 2 - P.boxD, P.boxW, P.boxD);
    rg.beginPath(); rg.arc(0, 0, 9.15, 0, TAU); rg.stroke();
    for (var i = 0; i < m.players.length; i++) {
      var p = m.players[i];
      if (!FB.onPitch(p)) continue;
      // a dark rim under every dot keeps it readable on the dark pitch
      rg.fillStyle = 'rgba(0,0,0,.85)';
      rg.beginPath(); rg.arc(p.x, p.y, 3.6 / s, 0, TAU); rg.fill();
      rg.fillStyle = p.team === 0 ? '#F2B457' : '#DCE6F2';
      rg.beginPath(); rg.arc(p.x, p.y, 2.7 / s, 0, TAU); rg.fill();
    }
    rg.fillStyle = 'rgba(0,0,0,.9)';
    rg.beginPath(); rg.arc(m.ball.x, m.ball.y, 5.0 / s, 0, TAU); rg.fill();
    rg.fillStyle = '#FFFFFF';
    rg.beginPath(); rg.arc(m.ball.x, m.ball.y, 3.8 / s, 0, TAU); rg.fill();
    rg.restore();
  }

  var hudCache = { score: '', clock: '' };
  var hudHide = null;
  function updateHud(m) {
    /* DLS clears the score and the clock for the replay; the buttons stay usable */
    if (!hudHide) hudHide = document.querySelectorAll('#s-match .hud-team, #s-match .hud-mid');
    var off = m.state === 'replay';
    if (hudHide && hudHide._off !== off) {
      hudHide._off = off;
      for (var hi = 0; hi < hudHide.length; hi++) hudHide[hi].style.visibility = off ? 'hidden' : '';
    }
    var score = m.score[0] + '/' + m.score[1];
    if (score !== hudCache.score) {
      hudCache.score = score;
      var hh = document.getElementById('hudHomeGoals');
      var ha = document.getElementById('hudAwayGoals');
      /* western numerals on the scoreboard: an Arabic-Indic zero is a dot, so 0-0 read as empty */
      if (hh) hh.textContent = String(m.score[0]);
      if (ha) ha.textContent = String(m.score[1]);
    }
    var clk = clockText(m);
    if (clk !== hudCache.clock) {
      hudCache.clock = clk;
      var el2 = document.getElementById('hudClock');
      if (el2) el2.textContent = clk;
    }
    /* item 7: a side that is a man down carries the card on the scoreboard, next to its goals */
    var men = [0, 0];
    for (var mi = 0; mi < m.players.length; mi++) {
      var mp = m.players[mi];
      if (FB.onPitch(mp)) men[mp.team]++;
    }
    var menKey = men[0] + '/' + men[1];
    if (menKey !== hudCache.men) {
      hudCache.men = menKey;
      var hc0 = document.getElementById('hudHomeCard'), hc1 = document.getElementById('hudAwayCard');
      if (hc0) hc0.hidden = men[0] >= 11;
      if (hc1) hc1.hidden = men[1] >= 11;
    }
  }

  function frame(m, dt) {
    if (!g || !m) return;
    ensureTex(m);
    updateCamera(m, dt);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#060807';
    g.fillRect(0, 0, W, H);

    var shake = m.shake || 0;
    var sx = shake ? (Math.random() - 0.5) * shake * 7 : 0;
    var sy = shake ? (Math.random() - 0.5) * shake * 7 : 0;

    /* Set pieces stay on the flat camera for now. The pitch is drawn in strips along the pitch
       axis, and a dead ball at a corner needs the lens off that axis; the strips then tile the
       ground wrongly and the frame comes out empty. Doing it properly means drawing the pitch
       as a warped quad, which is a piece of work of its own, not a number to turn. */
    var prLive = (m.state === 'play' || m.state === 'kickoff' || m.state === 'restart') ? liveProjector(m) : null;
    prCur = prLive;
    if (m.state === 'replay' && m.replay) {
      drawReplayScene(g, m);
    } else if (prLive) {
      /* open play, through the lens */
      g.fillStyle = '#0d1a12';
      g.fillRect(0, 0, W, H);
      drawScene3D(g, m, prLive);
      drawNames3D(g, m, prLive);
    } else {
      g.save();
      g.translate(W / 2 + sx, H / 2 + sy);
      g.scale(scale, syS);
      g.translate(-cam.x, -cam.y);
      g.drawImage(pitchTex.canvas, -pitchTex.wm / 2, -pitchTex.lm / 2, pitchTex.wm, pitchTex.lm);
      drawCrowd(g, m, dt);
      drawFx(g, m);
      if (m.state === 'ceremony') drawCeremony(g, m, dt);
      drawSetPiece(g, m);
      drawPenalty(g, m);
      drawShootout(g, m);
      drawEntities(g, m);
      g.restore();
      if (m.state !== 'ceremony') drawNumbers(m);
    }
    if (m.flash > 0) {
      g.fillStyle = 'rgba(230, 57, 70,' + (m.flash * 0.16).toFixed(3) + ')';
      g.fillRect(0, 0, W, H);
    }
    if (m.state === 'ceremony' && m.ceremony) {
      g.save();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.textAlign = 'center';
      g.direction = 'rtl';
      g.fillStyle = 'rgba(6,12,9,.72)';
      var bw2 = Math.min(W - 40, 420), bh2 = 62, top2 = 14;
      g.fillRect((W - bw2) / 2, top2, bw2, bh2);
      g.fillStyle = '#F2C300';
      g.font = '700 22px "IBM Plex Sans Arabic", system-ui, sans-serif';
      g.fillText(m.ceremony.team || '', W / 2, top2 + 27);
      g.fillStyle = '#eef2ee';
      g.font = '600 15px "IBM Plex Sans Arabic", system-ui, sans-serif';
      g.fillText(m.ceremony.comp || '', W / 2, top2 + 50);
      g.direction = 'inherit';
      g.restore();
    }
    if (m.state !== 'ceremony') { drawRadar(m); drawReplayChip(m, scale, cam); updateHud(m); }
  }

  /* item 6: the replay gets its own camera. It stands behind the goal that was attacked,
     tilted down, and the pitch recedes away from it: every strip of grass and every man is
     scaled by his depth, so the view is a different one, not the TV view zoomed in. */
  /* One projector, used by the replay and by open play. A camera stands `behind` metres
     behind a point on the pitch, `hgt` metres up, tilted down by `tilt`, and looks along the
     attacking direction: the ground plane is divided by the distance to the lens, so the far
     half of the pitch compresses and a goal 48 metres away still lands inside the frame.
     This is the same geometry the replay has always used; only the numbers differ. */
  function makeProjector(m, spec) {
    var gs = spec.gs, behind = spec.behind, hgt = spec.hgt, tilt = spec.tilt;
    var f = spec.f;
    var camX = spec.camX, camY = spec.camY;
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    /* The lens does not have to look straight up the pitch. At a corner the ball is at the
       flag and the goal is diagonally behind it: a camera on the pitch axis looks off the
       ground and paints the stand. So the view direction is a unit vector, and a point is
       projected onto it (depth) and across it (lateral). */
    var vx = (spec.dirx == null ? 0 : spec.dirx), vy = (spec.diry == null ? gs : spec.diry);
    var vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
    function pj(x, y, z) {
      var ox = x - camX, oy = y - camY;
      var d = ox * vx + oy * vy;
      if (d < 0.4) return null;
      var lat = ox * (-vy) + oy * vx;
      var D = d * ct + hgt * st;
      var below = (hgt * ct - d * st) - (z || 0);
      return { x: W / 2 + (lat * f) / D, y: H / 2 + (below * f) / D, k: f / D, d: d };
    }
    return { pj: pj, gs: gs, camX: camX, camY: camY, hgt: hgt, tilt: tilt, f: f, vx: vx, vy: vy };
  }

  function replayProjector(m) {
    var team = m.lastGoalTeam === 0 ? 0 : 1;
    var gs = team === 0 ? -1 : 1;
    var goalY = gs * (m.pitch.l / 2);
    return makeProjector(m, {
      gs: gs, behind: 17, hgt: 14, tilt: 0.50, f: 0.86 * W,
      camX: (m.ball.x || 0) * 0.35, camY: goalY + gs * 17
    });
  }

  /* Open play: the camera sits behind the ball on the side it is attacking, so the man on the
     ball is low in the frame and the goal he is shooting at is in it. The numbers were solved,
     not guessed: 24 m behind, 18 m up, 25 degrees of tilt puts the ball at y=337 of 390 and
     the far goal at y=102 - below the commentary band, which sits over the top 80 pixels -
     when the ball is on the halfway line, which is the hardest case. A man on the ball is 40
     pixels tall and a man beside the far goal is 19: that difference is the distance, not a
     number I painted on. */
  var LIVE_CAM = { behind: 34, hgt: 20, tilt: 20 * Math.PI / 180, fk: 1.0, side: 0.62 };
  /* A dead ball is watched from closer and from higher: the camera is outside the touchline
     at a corner, and the open-play numbers put the ground in a thin band across the frame. */
  var SET_CAM = { behind: 22, hgt: 20, tilt: 22 * Math.PI / 180, fk: 1.0, side: 0.45 };
  function liveProjector(m) {
    var gy = m.teams && m.teams[m.userTeam] ? m.teams[m.userTeam].attackY : 1;
    var b = m.ball, P = m.pitch;
    /* The camera looks at the goal being attacked, not up the pitch: from the corner flag
       those are different directions, and the pitch axis pointed at the stand. */
    /* The view stays up the pitch: the pitch texture is drawn in strips along that axis, and a
       camera that turns away from it tiles the ground wrongly. What a corner needs is not a
       turn but an offset: the lens moves towards the middle so the box and the goal are in the
       frame while the ball stays at the near edge. */
    var C = (m.state === 'setpiece') ? SET_CAM : LIVE_CAM;
    return makeProjector(m, {
      gs: gy, behind: C.behind, hgt: C.hgt, tilt: C.tilt,
      f: C.fk * W, dirx: 0, diry: gy,
      camX: b.x * C.side, camY: b.y - gy * C.behind
    });
  }

  var replayBoxes = [], lastBall = null;
  function drawScene3D(g, m, pr) {
    var gs = pr.gs;
    replayBoxes = [];
    lastBall = null;
    var L = m.pitch.l, PW = m.pitch.w, tex = pitchTex;
    g.fillStyle = '#0d1a12';
    g.fillRect(0, 0, W, H);
    /* the texture carries 22 m of surround on every side, so the strips run over that too:
       the pitch keeps its own markings and the surround lands outside the lines, where the
       stand behind the goal belongs */
    var texL = L + 44, texW = PW + 44, S = tex.canvas.height / texL;
    var N = 132, i;
    for (i = 0; i < N; i++) {
      var y0 = -texL / 2 + (texL * i) / N, y1 = -texL / 2 + (texL * (i + 1)) / N;
      var a = pr.pj(0, y0, 0), b = pr.pj(0, y1, 0);
      if (!a || !b) continue;
      var w = Math.max(a.k, b.k) * texW * 1.02;
      var top = Math.min(a.y, b.y), bot = Math.max(a.y, b.y);
      if (bot < -20 || top > H + 20) continue;
      var s0 = (y0 + texL / 2) * S, s1 = (y1 + texL / 2) * S;
      var sh = Math.max(1, Math.abs(s1 - s0));
      /* strips overlap by half a pixel top and bottom: butted together, the boundary between
         two of them lands on a whole pixel per strip and the far touchline comes out as a
         staircase. The texture is continuous across the seam, so the overlap costs nothing. */
      g.drawImage(tex.canvas, 0, Math.min(s0, s1), tex.canvas.width, sh,
                  W / 2 - w / 2, top - 0.6, w, Math.max(1.2, bot - top + 1.2));
    }
    /* the ad boards: flat colour in the texture, so here they are drawn as standing panels
       on the goal line, with a frame and a light strip where a logo would be */
    var boardCols = ['#123A5A', '#8C1D2E', '#1D4B2E', '#3A2C6B', '#7A5A12'];
    var bY = gs * (L / 2 + 2.6), bd = 0;
    for (var bx = -PW / 2 - 6; bx < PW / 2 + 6; bx += 4) {
      var c0 = pr.pj(bx, bY, 0), c1 = pr.pj(bx + 3.7, bY, 0);
      var c2 = pr.pj(bx + 3.7, bY, 0.95), c3 = pr.pj(bx, bY, 0.95);
      if (!c0 || !c1 || !c2 || !c3) { bd++; continue; }
      g.beginPath();
      g.moveTo(c0.x, c0.y); g.lineTo(c1.x, c1.y); g.lineTo(c2.x, c2.y); g.lineTo(c3.x, c3.y);
      g.closePath();
      g.fillStyle = boardCols[bd % boardCols.length]; g.fill();
      g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
      var ly = (c0.y + c3.y) / 2, lh = Math.max(1.5, Math.abs(c0.y - c3.y) * 0.28);
      g.fillStyle = 'rgba(240,244,238,.55)';
      g.fillRect(Math.min(c0.x, c1.x) + Math.abs(c1.x - c0.x) * 0.22, ly - lh / 2,
                 Math.abs(c1.x - c0.x) * 0.56, lh);
      bd++;
    }
    /* the stand behind the goal is NOT drawn here, and that is deliberate: this camera sits
       17 m behind the goal line, 14 m up, tilted 0.50 rad, so the nearest ground the lens
       catches is 14.7 m out, i.e. 2.3 m beyond the goal line. The stand starts 7.5 m beyond
       the line, 5 m of ground below the bottom edge of the frame. Drawing it there paints
       off-screen. To put seats in this shot the camera has to look down harder or sit
       further back, and both change the angle that was signed off. */
    drawStands3D(g, m, pr);
    if (qCrowd && m.state !== 'replay') drawCrowd3D(g, m, lastDt || 0.016, pr);
    // the men, far ones first so a near man stands in front of a far one
    var list = [];
    var ent = m.ref ? m.players.concat([m.ref]) : m.players;
    for (i = 0; i < ent.length; i++) {
      var p = ent[i];
      if (!FB.shown(p)) continue;
      var q = pr.pj(p.x, p.y, 0);
      if (!q) continue;
      list.push({ p: p, q: q });
      replayBoxes.push([q.x - 0.85 * q.k, q.y - 2.95 * q.k, q.x + 0.85 * q.k, q.y + 0.25 * q.k]);
    }
    list.sort(function (a2, b2) { return a2.q.y - b2.q.y; });
    for (i = 0; i < list.length; i++) {
      var it = list[i], pp = it.p, qq = it.q;
      if (qq.x < -80 || qq.x > W + 80) continue;
      if (qq.k > 62) continue;   // a man this close to the lens is a wall of pixels, not a player
      g.save();
      g.translate(qq.x, qq.y);
      g.scale(qq.k, qq.k);
      sprF = 0;
      var ox = pp.x, oy = pp.y;
      pp.x = 0; pp.y = 0;
      drawPlayer(g, pp, m);
      pp.x = ox; pp.y = oy;
      g.restore();
    }
    /* the ball is the subject of a replay: if it runs past the near threshold it keeps
       the last clear spot rather than vanishing under the camera */
    var bq = pr.pj(m.ball.x, m.ball.y, m.ball.z || 0);
    if (bq && bq.k < 95 && bq.x > -30 && bq.x < W + 30 && bq.y > -30 && bq.y < H + 30) lastBall = bq;
    if (!lastBall) { var bq2 = pr.pj(0, gs * (L / 2 - 1), 0.2); if (bq2) lastBall = bq2; }
    if (lastBall) {
      var br = Math.max(3, 0.34 * lastBall.k);
      g.beginPath();
      g.arc(lastBall.x, lastBall.y, br, 0, TAU);
      g.fillStyle = '#f4f6f2'; g.fill();
      g.lineWidth = Math.max(1, br * 0.16);
      g.strokeStyle = 'rgba(20,26,22,.75)'; g.stroke();
    }
    drawGoalNet(g, m, pr, gs, L);
  }

  function drawReplayScene(g, m) { drawScene3D(g, m, replayProjector(m)); }

  /* ---------------- the stands, as steps ----------------
     The stand used to live only in the pitch texture, flat on the ground: from behind the ball
     that is a band 39 pixels tall at the top of the frame, and the people on it read as a
     smear. A real stand climbs, so each row here is a tread at its own height and the block
     behind the goal rises toward the horizon the way it does from a real touchline. */
  function clipRect(poly) {
    var edges = [[0, 0, 1], [0, W, -1], [1, 0, 1], [1, H, -1]];
    for (var e = 0; e < edges.length; e++) {
      if (!poly.length) return poly;
      var ax = edges[e][0], val = edges[e][1], keep = edges[e][2], out = [];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length];
        var va = (a[ax] - val) * keep, vb = (b[ax] - val) * keep;
        if (va >= 0) out.push(a);
        if ((va >= 0) !== (vb >= 0)) {
          var t = va / (va - vb);
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      poly = out;
    }
    return poly;
  }
  function polyArea(p) {
    var s = 0;
    for (var i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(s) / 2;
  }
  function rowQuad(pr, P, vertical, sgn, d0, d1, z0, z1, a0, a1, wHalf, lHalf) {
    var p0, p1, p2, p3;
    if (!vertical) {
      var ya = sgn * (P.l / 2 + d0), yb = sgn * (P.l / 2 + d1);
      p0 = pr.pj(a0, ya, z0); p1 = pr.pj(a1, ya, z0);
      p2 = pr.pj(a1, yb, z1); p3 = pr.pj(a0, yb, z1);
    } else {
      var xa = sgn * (P.w / 2 + d0), xb = sgn * (P.w / 2 + d1);
      p0 = pr.pj(xa, a0, z0); p1 = pr.pj(xa, a1, z0);
      p2 = pr.pj(xb, a1, z1); p3 = pr.pj(xb, a0, z1);
    }
    if (!p0 || !p1 || !p2 || !p3) return null;
    return [p0, p1, p2, p3];
  }
  var standPx = 0, standQuads = 0;
  function drawStands3D(g, m, pr) {
    var P = m.pitch, V = venueOf(m), D = V.def;
    var ROWS = V.rows || 14, D0 = 5.4, ROWD = 1.25, RAKE = 0.34, CH = 9;
    var wHalf = P.w / 2 + 6, lHalf = P.l / 2 + 6;
    var vis = 0, n = 0;
    for (var side = 0; side < 4; side++) {
      var vertical = side >= 2, sgn = (side % 2 === 0) ? -1 : 1;
      var runHalf = vertical ? lHalf : wHalf;
      for (var row = 0; row < ROWS; row++) {
        var d0 = D0 + row * ROWD, d1 = d0 + ROWD;
        var z0 = row * RAKE, z1 = (row + 1) * RAKE;
        var tone = mixHex(D.step, V.tint, 0.10 + (row / ROWS) * 0.18);
        /* one quad for the whole row when the row is in front of the lens; the row is only cut
           into 9 m pieces when part of it runs past the camera, where a corner projects to
           nothing. Cutting every row always cost more than the people standing on it. */
        var whole = rowQuad(pr, P, vertical, sgn, d0, d1, z0, z1, -runHalf, runHalf, wHalf, lHalf);
        var spans = whole ? [[-runHalf, runHalf]] : null;
        for (var a0 = -runHalf; spans === null && a0 < runHalf - 0.01; a0 += CH) {
          var a1 = Math.min(runHalf, a0 + CH);
          var p0, p1, p2, p3;
          if (!vertical) {
            var ya = sgn * (P.l / 2 + d0), yb = sgn * (P.l / 2 + d1);
            p0 = pr.pj(a0, ya, z0); p1 = pr.pj(a1, ya, z0);
            p2 = pr.pj(a1, yb, z1); p3 = pr.pj(a0, yb, z1);
          } else {
            var xa = sgn * (P.w / 2 + d0), xb = sgn * (P.w / 2 + d1);
            p0 = pr.pj(xa, a0, z0); p1 = pr.pj(xa, a1, z0);
            p2 = pr.pj(xb, a1, z1); p3 = pr.pj(xb, a0, z1);
          }
          if (!p0 || !p1 || !p2 || !p3) continue;
          var poly = [[p0.x, p0.y], [p1.x, p1.y], [p2.x, p2.y], [p3.x, p3.y]];
          var cl = clipRect(poly);
          if (cl.length >= 3) vis += polyArea(cl);
          n++;
          g.beginPath();
          g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.lineTo(p3.x, p3.y);
          g.closePath();
          g.fillStyle = tone; g.fill();
        }
        if (whole) {
          var wp = [[whole[0].x, whole[0].y], [whole[1].x, whole[1].y],
                    [whole[2].x, whole[2].y], [whole[3].x, whole[3].y]];
          var wc = clipRect(wp);
          if (wc.length >= 3) vis += polyArea(wc);
          n++;
          g.beginPath();
          g.moveTo(wp[0][0], wp[0][1]); g.lineTo(wp[1][0], wp[1][1]);
          g.lineTo(wp[2][0], wp[2][1]); g.lineTo(wp[3][0], wp[3][1]);
          g.closePath();
          g.fillStyle = tone; g.fill();
        }
      }
    }
    /* the fence along the back of the stand: without it the crowd stops in mid air */
    for (var fs = 0; fs < 4; fs++) {
      var fvert = fs >= 2, fsgn = (fs % 2 === 0) ? -1 : 1;
      var fz = ROWS * RAKE + 0.55, fd = D0 + ROWS * ROWD;
      var f0, f1;
      if (!fvert) { f0 = pr.pj(-wHalf, fsgn * (P.l / 2 + fd), fz); f1 = pr.pj(wHalf, fsgn * (P.l / 2 + fd), fz); }
      else { f0 = pr.pj(fsgn * (P.w / 2 + fd), -lHalf, fz); f1 = pr.pj(fsgn * (P.w / 2 + fd), lHalf, fz); }
      if (!f0 || !f1) continue;
      g.strokeStyle = 'rgba(198,204,196,.55)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(f0.x, f0.y); g.lineTo(f1.x, f1.y); g.stroke();
    }
    standPx = vis; standQuads = n;
    window.__standPx = Math.round(vis);
    window.__standShare = vis / (W * H);
  }

  /* The crowd, through the lens. Every seat is a person at a place in the stand, so it is
     projected like anything else: a seat near the camera is a head, a seat at the far end is a
     dot, and the rows that are too small to read are skipped instead of drawn. The movement is
     the same wave the flat camera used - a slow swell, and a standing ovation on a goal. */
  var crowdT2 = 0, crowdScore2 = -1, crowdWave2 = 0;
  var crowdSkin2 = ['#8A5A3C', '#6E4630', '#C79A76', '#4E3324', '#A9764F'];
  function drawCrowd3D(g, m, dt, pr) {
    if (!pitchTex || !pitchTex.seats) return;
    crowdT2 += dt;
    var sc = (m.score ? m.score[0] + m.score[1] : 0);
    if (crowdScore2 < 0) crowdScore2 = sc;
    else if (sc !== crowdScore2) { crowdScore2 = sc; crowdWave2 = 1; }
    if (crowdWave2 > 0) crowdWave2 = Math.max(0, crowdWave2 - dt * 0.11);
    var home = (m.teams && m.teams[0] && m.teams[0].kit) ? m.teams[0].kit.c1 : '#C8102E';
    var away = (m.teams && m.teams[1] && m.teams[1].kit) ? m.teams[1].kit.c1 : '#F2F0EA';
    var seats = pitchTex.seats, drawn = 0;
    var dayLight = venueOf(m).kind === 'day';
    /* one path per colour instead of two canvas calls per man. The same rectangles come out;
       what disappears is the per-call overhead, which is most of the cost at this size. */
    var skinRects = {}, shirtRects = {};
    for (var i = 0; i < seats.length; i++) {
      var st = seats[i];
      if (!st.c) {
        /* colour belongs to the block, not to the seat: a real stand is a section of one
           shirt colour next to a section of another, and a random shirt per seat is what
           made the crowd look like static. Four blocks in five are one club's colour. */
        var hb = ((st.sec || 0) * 2654435761) % 1000 / 1000;
        var base = hb < 0.50 ? home
                 : hb < 0.66 ? away
                 : hb < 0.80 ? '#22262C'
                 : hb < 0.90 ? '#DCD8CE'
                 : '#4A4F57';
        st.c = st.k < 0.84 ? base : (base === home ? away : home);
        /* a stand in daylight is pale: shirts catch the sun, and a crowd that is the same
           dark mass at noon as it is at midnight is the reason the day grounds looked wrong */
        if (dayLight) st.c = mixHex(st.c, '#FFFFFF', 0.38);
        st.sk = crowdSkin2[(st.ph * 7 | 0) % crowdSkin2.length];
      }
      var jump = 0;
      if (crowdWave2 > 0) jump = crowdWave2 * 0.30 * Math.max(0, Math.sin(crowdT2 * 5.2 + st.ph));
      else jump = 0.05 * Math.sin(crowdT2 * 1.5 + st.ph * 3);
      var q = pr.pj(st.x, st.y, (st.z || 0) + 0.35 + jump);
      if (!q) continue;
      if (q.x < -6 || q.x > W + 6 || q.y < -8 || q.y > H + 6) continue;
      var r = Math.max(1.5, 0.20 * q.k);  // never under three pixels: a dot reads, a speck does not
      if (q.k < 2.2) continue;            // a man this far away is inside the stand's own colour
      g.fillStyle = st.sk;
      /* a head two pixels wide is a dot, so it is drawn as one: an arc costs three times what
         a rect costs and at this size nobody can tell them apart */
      (skinRects[st.sk] || (skinRects[st.sk] = [])).push(q.x - r, q.y - r, r * 2, r * 2);
      (shirtRects[st.c] || (shirtRects[st.c] = [])).push(q.x - r * 0.85, q.y + r * 0.15, r * 1.7, r * 1.35);
      drawn++;
    }
    var flushRects = function (groups) {
      for (var key in groups) {
        var a = groups[key];
        g.fillStyle = key; g.beginPath();
        for (var j = 0; j < a.length; j += 4) g.rect(a[j], a[j + 1], a[j + 2], a[j + 3]);
        g.fill();
      }
    };
    flushRects(skinRects); flushRects(shirtRects);
    window.__crowdDrawn = drawn;
  }

  /* Names, over a projected scene. The label sits above the head, which is a point in the air,
     so it is projected at the man's height rather than on the ground: a name pinned to the
     grass slides away from the body as the body gets nearer the lens. */
  var frameStamp = 0;
  var lastDt = 0.016;
  function drawNames3D(g, m, pr) {
    frameStamp++;
    var i, p, q, nm, isMine, onBall, dd;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = 'rtl';
    /* a phone is 390 px wide: eight names at 12 px there is a screen of names, not a match.
       On a small screen only the man you control and the man on the ball are named, and
       those two get a size that can be read without leaning in. */
    /* a phone in landscape is 844 x 390 CSS pixels, the same numbers as a small window on a
       desk, so width alone cannot tell them apart. A coarse pointer can: a touch screen gets
       two names at 13 px, a mouse gets eight at 12. */
    var small = W < 480 || navigator.maxTouchPoints > 0 ||
                (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    g.font = '600 ' + (small ? 13 : 12) + 'px "IBM Plex Sans Arabic", system-ui, sans-serif';
    var cands = [];
    for (i = 0; i < m.players.length; i++) {
      p = m.players[i];
      if (!FB.onPitch(p)) continue;
      nm = p.name && p.name[FB.lang] ? p.name[FB.lang] : (p.name && p.name.ar) || '';
      if (!nm) continue;
      isMine = (p === m.ctrl);
      onBall = (m.ball.owner === p);
      dd = Math.hypot(p.x - m.ball.x, p.y - m.ball.y);
      if (!isMine && !onBall && (small || dd > 26)) continue;
      q = pr.pj(p.x, p.y, 2.15);
      if (!q) continue;
      if (q.x < -40 || q.x > W + 40 || q.y < 92 || q.y > H - 54) continue;
      var fq = pr.pj(p.x, p.y, 0);
      if (!fq) continue;
      cands.push({ q: q, f: fq, t: nm, pr: isMine ? 0 : (onBall ? 1 : 2), d: dd,
                   tc: (m.teams && m.teams[p.team] && m.teams[p.team].kit) ? m.teams[p.team].kit.c1 : null });
    }
    cands.sort(function (a, b) { return a.pr - b.pr || a.d - b.d; });
    cands = cands.slice(0, 8);
    /* Two men standing near each other used to get two labels in the same place, and the
       result was a smear that named nobody. A label is placed only if its box is free: the
       man you control always gets his, and after that the nearer a man is to the ball the
       earlier he is served, so the label that survives is the one that matters. */
    /* The buttons are part of the screen, so they are part of the collision test: a name that
       lands under the shoot button is a name nobody reads. Their boxes are read from the DOM
       once a frame, and every placed label is given a 6 px margin so two names never sit
       shoulder to shoulder. */
    if (!labelReserved || labelReservedFrame !== frameStamp) {
      labelReserved = [];
      /* every control on the pitch, not just the two big clusters: the substitute button is
         its own element beside the stick, and a name landed on it because it was not on this
         list. Circles are reserved one by one, so the empty gaps between them stay usable. */
      ['#s-match .abtn', '#s-match .stick', '#s-match .btns', '#s-match .rail',
       '#s-match .radar-wrap', '#comm', '#s-match .coach', '#s-match .hud'].forEach(function (sel) {
        var els = document.querySelectorAll(sel);
        for (var e2 = 0; e2 < els.length; e2++) {
          var el = els[e2];
          if (el.offsetParent === null) continue;
          var r2 = el.getBoundingClientRect();
          if (r2.width > 0 && r2.height > 0) labelReserved.push([r2.left, r2.top, r2.width, r2.height]);
        }
      });
      labelReservedFrame = frameStamp;
    }
    /* Every man on the pitch is an obstacle. The last version only kept labels off each
       other and off the buttons, so a name sat on the head of the man in front of it: the
       measure said 29 px of clearance and the screen showed a name over a shirt. A label now
       goes above his head with a gap, then under his feet, then stepped aside, and if all
       three are taken it is dropped rather than printed on a body. */
    var bodies = [];
    for (i = 0; i < m.players.length; i++) {
      var bp = m.players[i];
      if (!FB.onPitch(bp)) continue;
      var bq2 = pr.pj(bp.x, bp.y, 0);
      if (!bq2) continue;
      bodies.push([bq2.x - 0.85 * bq2.k, bq2.y - 2.95 * bq2.k, 1.7 * bq2.k, 3.2 * bq2.k]);
    }
    var placed = [];
    var GAP = 6, PAD = 2;
    function hits(a, b, gap) {
      return a[0] < b[0] + b[2] + gap && a[0] + a[2] + gap > b[0] &&
             a[1] < b[1] + b[3] + gap && a[1] + a[3] + gap > b[1];
    }
    function free(bx, by, bw2, bh2) {
      var box = [bx, by, bw2, bh2], z;
      for (z = 0; z < labelReserved.length; z++) if (hits(box, labelReserved[z], 0)) return false;
      for (z = 0; z < bodies.length; z++) if (hits(box, bodies[z], PAD)) return false;
      for (z = 0; z < placed.length; z++) if (hits(box, placed[z], GAP)) return false;
      return true;
    }
    var drawn = 0, cap = small ? 2 : 8;
    for (i = 0; i < cands.length && drawn < cap; i++) {
      var c = cands[i], tw = g.measureText(c.t).width;
      var bw = tw + 11, bh = 18;
      var top = c.f.y - 2.95 * c.f.k;
      var opts = [
        [c.q.x - bw / 2, top - bh - 3],
        [c.q.x - bw / 2, c.f.y + 0.3 * c.f.k + 2],
        [c.q.x - bw / 2 - 0.95 * c.f.k, top - bh - 3],
        [c.q.x - bw / 2 + 0.95 * c.f.k, top - bh - 3]
      ];
      var spot = null;
      for (var oi = 0; oi < opts.length; oi++) if (free(opts[oi][0], opts[oi][1], bw, bh)) { spot = opts[oi]; break; }
      if (spot) {
        /* a name that runs off the side of the screen is half a name: the box is pulled back
           inside the frame, and if it no longer fits cleanly it is dropped like any other */
        var cx0 = Math.max(4, Math.min(W - bw - 4, spot[0]));
        if (cx0 !== spot[0]) {
          spot = [cx0, spot[1]];
          if (c.pr !== 0 && !free(spot[0], spot[1], bw, bh)) continue;
        }
      }
      if (!spot) {
        if (c.pr !== 0) continue;
        /* the man you control always gets a name; if every spot is taken, take the one that
           covers the least of somebody */
        var bestA = 1e9;
        for (var oi2 = 0; oi2 < opts.length; oi2++) {
          var cov = 0;
          for (var bj = 0; bj < bodies.length; bj++) {
            var bx3 = Math.max(0, Math.min(opts[oi2][0] + bw, bodies[bj][0] + bodies[bj][2]) -
                                  Math.max(opts[oi2][0], bodies[bj][0]));
            var by3 = Math.max(0, Math.min(opts[oi2][1] + bh, bodies[bj][1] + bodies[bj][3]) -
                                  Math.max(opts[oi2][1], bodies[bj][1]));
            cov += bx3 * by3;
          }
          if (cov < bestA) { bestA = cov; spot = opts[oi2]; }
        }
      }
      placed.push([spot[0], spot[1], bw, bh]);
      g.fillStyle = 'rgba(6,12,9,.82)';
      g.fillRect(spot[0], spot[1], bw, bh);
      g.lineWidth = 1;
      g.strokeStyle = c.pr === 0 ? 'rgba(247,200,119,.95)' : (c.tc || 'rgba(246,243,236,.4)');
      g.strokeRect(spot[0] + 0.5, spot[1] + 0.5, bw - 1, bh - 1);
      g.fillStyle = c.pr === 0 ? '#FFD79A' : 'rgba(247,244,238,.96)';
      g.fillText(c.t, spot[0] + bw / 2, spot[1] + bh / 2 + 0.5);
      drawn++;
    }
    var bodyHits = 0;
    for (i = 0; i < placed.length; i++) {
      for (var bi = 0; bi < bodies.length; bi++) if (hits(placed[i], bodies[bi], 0)) bodyHits++;
    }
    window.__labelBodyHits = bodyHits;   // playtest hook: labels printed on a man
    window.__labelBodyList = bodies;     // playtest hook: where the men are
    window.__labelReserved = labelReserved;  // playtest hook: where the controls are
    window.__labelN = placed.length;
    window.__labelBoxes = placed;   // playtest hook: lets a test measure the gaps it claims
    g.restore();
  }

  /* the goal, drawn last because from this side we look through the net at the pitch */
  function drawGoalNet(g, m, pr, gs, L) {
    var halfW = m.pitch.goalW / 2, gh = 2.44, netD = 2.0;
    var gy = gs * (L / 2), netY = gy + gs * netD, i;
    g.save();
    g.lineWidth = 1.1;
    g.strokeStyle = 'rgba(255,255,255,.62)';
    for (i = 0; i <= 12; i++) {
      var xx = -halfW + (2 * halfW * i) / 12;
      var a1 = pr.pj(xx, netY, 0), a2 = pr.pj(xx, netY, gh);
      if (a1 && a2) { g.beginPath(); g.moveTo(a1.x, a1.y); g.lineTo(a2.x, a2.y); g.stroke(); }
    }
    for (i = 0; i <= 5; i++) {
      var zz = (gh * i) / 5;
      var b1 = pr.pj(-halfW, netY, zz), b2 = pr.pj(halfW, netY, zz);
      if (b1 && b2) { g.beginPath(); g.moveTo(b1.x, b1.y); g.lineTo(b2.x, b2.y); g.stroke(); }
    }
    for (var side = -1; side <= 1; side += 2) {
      for (i = 0; i <= 3; i++) {
        var yy = gy + gs * (netD * i / 3);
        var c1 = pr.pj(side * halfW, yy, 0), c2 = pr.pj(side * halfW, yy, gh);
        if (c1 && c2) { g.beginPath(); g.moveTo(c1.x, c1.y); g.lineTo(c2.x, c2.y); g.stroke(); }
      }
      for (i = 0; i <= 5; i++) {
        var z2 = (gh * i) / 5;
        var d1 = pr.pj(side * halfW, gy, z2), d2 = pr.pj(side * halfW, netY, z2);
        if (d1 && d2) { g.beginPath(); g.moveTo(d1.x, d1.y); g.lineTo(d2.x, d2.y); g.stroke(); }
      }
    }
    g.strokeStyle = 'rgba(248,250,246,.96)'; g.lineWidth = 3.6; g.lineCap = 'round';
    var p1 = pr.pj(-halfW, gy, 0), p2 = pr.pj(-halfW, gy, gh);
    var p3 = pr.pj(halfW, gy, gh), p4 = pr.pj(halfW, gy, 0);
    if (p1 && p2 && p3 && p4) {
      g.beginPath();
      g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.lineTo(p3.x, p3.y); g.lineTo(p4.x, p4.y);
      g.stroke();
    }
    g.restore();
  }

  /* the replay reads as its own shot: no HUD furniture, a badge and the numbers DLS shows */
  function drawReplayChip(m, sc, cm) {
    if (m.state !== 'replay' || !m.replay) return;
    var rp = m.replay, ar = FB.lang === 'ar';
    var label = ar ? 'إعادة' : 'REPLAY';
    var num = ar ? (localDigits(String(Math.round(rp.dist))) + ' م، ' + localDigits(String(Math.round(rp.speed))) + ' كم/س')
                 : (Math.round(rp.dist) + ' m  ·  ' + Math.round(rp.speed) + ' km/h');
    var bw = ar ? 172 : 178, bh = 44;
    /* the badge obeys the same rule as the names: it goes where nothing is drawn under it */
    function bodyBox(p) {
      var sx = (p.x - cm.x) * sc + W / 2, sy = (p.y - cm.y) * sc + H / 2;
      return [sx - 0.85 * sc, sy - 2.95 * sc, sx + 0.85 * sc, sy + 0.25 * sc];
    }
    function clearAt(x, y) {
      if (replayBoxes.length) {
        for (var j = 0; j < replayBoxes.length; j++) {
          var rb = replayBoxes[j];
          if (x < rb[2] && x + bw > rb[0] && y < rb[3] && y + bh > rb[1]) return false;
        }
        return true;
      }
      for (var i = 0; i < m.players.length; i++) {
        var p = m.players[i];
        if (!FB.shown(p)) continue;
        var bb = bodyBox(p);
        if (x < bb[2] && x + bw > bb[0] && y < bb[3] && y + bh > bb[1]) return false;
      }
      return true;
    }
    var spots = [], k, row;
    for (row = 0; row < 3; row++) {
      var yy = 8 + row * (bh + 6);
      spots.push([W / 2 - bw / 2, yy], [12, yy], [W - bw - 12, yy]);
    }
    var put = spots[0], found = false;
    for (k = 0; k < spots.length; k++) { if (clearAt(spots[k][0], spots[k][1])) { put = spots[k]; found = true; break; } }
    var st = FB.Renderer.chipStats || (FB.Renderer.chipStats = { frames: 0, noClear: 0 });
    st.frames++;
    if (!found) st.noClear++;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(10,18,14,.80)';
    g.fillRect(put[0], put[1], bw, bh);
    g.fillStyle = '#E63946'; g.font = '700 15px system-ui, sans-serif';
    g.fillText(label, put[0] + bw / 2, put[1] + 14);
    g.fillStyle = '#eef2ee'; g.font = '600 12px system-ui, sans-serif';
    g.direction = ar ? 'rtl' : 'ltr';
    g.fillText(num, put[0] + bw / 2, put[1] + 32);
    g.direction = 'inherit';
    g.restore();
  }

  FB.Renderer.frame = frame;
  FB.Renderer.camera = cam;
  FB.Renderer.metrics = function () { return { scale: scale, w: W, h: H, viewW: viewW }; };
  /* what the crowd actually costs the frame: seats inside the camera, and the pixels they
     cover. Used to state the change as a number instead of "it looks better now". */
  /* the quality governor: cap the pixel ratio and decide whether the stands are drawn.
     A phone at 3x device pixels was rendering 9x the pixels of a 1x screen for the same
     picture, and that is the first thing worth giving up on a weak GPU. */
  FB.Renderer.setQuality = function (cap, crowd) {
    qCap = cap; qCrowd = !!crowd;
    resize();
    return { cap: qCap, crowd: qCrowd, dpr: dpr };
  };
  FB.Renderer.quality = function () { return { cap: qCap, crowd: qCrowd, dpr: dpr, w: W, h: H }; };

  FB.Renderer.crowdStats = function () {
    if (!pitchTex || !pitchTex.seats) return null;
    var hw = W / (2 * scale) + 2, hh = H / (2 * scale) + 2;
    var x0 = cam.x - hw, x1 = cam.x + hw, y0 = cam.y - hh, y1 = cam.y + hh, n = 0;
    for (var i = 0; i < pitchTex.seats.length; i++) {
      var st = pitchTex.seats[i];
      if (st.x >= x0 && st.x <= x1 && st.y >= y0 && st.y <= y1) n++;
    }
    var body = (0.5 * scale) * (0.42 * scale), head = (0.22 * scale) * (0.2 * scale);
    var area = n * (body + head);
    return { seats: pitchTex.seats.length, drawn: n, areaPx: Math.round(area),
             share: +(area / (W * H) * 100).toFixed(2), w: W, h: H, scale: +scale.toFixed(2) };
  };
})();
