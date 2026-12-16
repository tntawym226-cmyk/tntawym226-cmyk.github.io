/* مزرعة (MAZRAA) — art. Flat vector, drawn to the same palette as the shell.
   Every crop is a stem + leaves + fruit so the field reads at 60px wide. */
window.FARM_ART = (function () {

  var G1 = "#4E7A2C", G2 = "#6E9A38", G3 = "#87B24A", G4 = "#3C6322";
  var GOLD = "#DFAE4A", GOLD2 = "#C48F2C", GOLD3 = "#F0CC77";

  function svg(inner, vb, cls) {
    return '<svg viewBox="' + (vb || "0 0 100 100") + '" preserveAspectRatio="xMidYMax meet" aria-hidden="true"' +
      (cls ? ' class="' + cls + '"' : "") + ">" + inner + "</svg>";
  }
  function ico(inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  }

  function leaf(cx, cy, len, rot, col) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + len + '" ry="' + (len * 0.44).toFixed(1) +
      '" fill="' + col + '" transform="rotate(' + rot + " " + cx + " " + cy + ')"/>';
  }
  function stem(x, y0, y1, w, col) {
    return '<path d="M' + x + " " + y0 + " L" + x + " " + y1 + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  }
  function shadow(rx) {
    return '<ellipse cx="50" cy="95" rx="' + (rx || 26) + '" ry="4.5" fill="#2E1B10" opacity=".28"/>';
  }
  function bush(cx, cy, r, col, col2) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col + '"/>' +
      '<circle cx="' + (cx - r * 0.45) + '" cy="' + (cy - r * 0.3) + '" r="' + (r * 0.72) + '" fill="' + col2 + '"/>';
  }

  /* ---------------- crops ---------------- */
  var CROP = {};

  CROP.wheat = function (s) {
    if (s === 0) {
      return shadow(16) + stem(50, 94, 84, 3, G1) + leaf(44, 84, 7, -28, G2) + leaf(56, 82, 7, 28, G2);
    }
    var ripe = s === 2;
    var out = shadow(24), n = ripe ? 6 : 5;
    var stalk = ripe ? "#C9A24A" : "#8FA046";
    var ear = ripe ? "#E5B657" : "#A5B45A";
    var ear2 = ripe ? "#C9922F" : "#8E9E45";
    for (var i = 0; i < n; i++) {
      var x = 50 + (i - (n - 1) / 2) * 9;
      var tip = 94 - (ripe ? 62 : 44) - (i % 3 === 0 ? 5 : 0);
      var bend = (x - 50) * 0.35;
      out += '<path d="M' + x + " 94 Q" + (x + bend) + " " + ((94 + tip) / 2) + " " + (x + bend * 1.6) + " " + tip +
        '" stroke="' + stalk + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
      out += '<path d="M' + x + " 88 q" + (x < 50 ? -9 : 9) + ' -5 ' + (x < 50 ? -13 : 13) + ' -11" stroke="' + (ripe ? "#A98B3C" : G2) + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
      var ex = x + bend * 1.6, ey = tip + 3;
      out += '<ellipse cx="' + ex + '" cy="' + ey + '" rx="3.4" ry="' + (ripe ? 9 : 6.5) + '" fill="' + ear + '"/>';
      out += '<path d="M' + ex + " " + (ey - (ripe ? 6 : 4)) + " l0 -" + (ripe ? 7 : 4) + " M" + (ex - 2.6) + " " + (ey - (ripe ? 5 : 3)) + " l-1 -" + (ripe ? 6 : 3) + " M" + (ex + 2.6) + " " + (ey - (ripe ? 5 : 3)) + ' l1 -' + (ripe ? 6 : 3) +
        '" stroke="' + ear2 + '" stroke-width="1.3" stroke-linecap="round"/>';
      if (ripe) {
        out += '<path d="M' + ex + " " + (ey - 2) + ' v7 M' + ex + " " + (ey + 3) + ' v6" stroke="' + ear2 + '" stroke-width="1" opacity=".5"/>';
      }
    }
    return out;
  };

  CROP.berseem = function (s) {
    if (s === 0) {
      return shadow(15) + leaf(46, 86, 8, -30, G2) + leaf(54, 85, 8, 30, G2) + leaf(50, 81, 8, 0, G3);
    }
    var out = shadow(26), k = s === 1 ? 0.7 : 1, clumps = s === 1 ? 2 : 3;
    for (var c = 0; c < clumps; c++) {
      var cx = 50 + (c - (clumps - 1) / 2) * 24;
      var cy = 94 - 30 * k;
      out += stem(cx, 94, cy + 8, 2.4, G4);
      for (var i = 0; i < 7; i++) {
        var a = -70 + i * 24;
        out += '<ellipse cx="' + (cx + Math.sin(a * Math.PI / 180) * 10) + '" cy="' + (cy + 6 - Math.cos(a * Math.PI / 180) * 12) +
          '" rx="5.6" ry="4" fill="' + (i % 3 === 0 ? G3 : (i % 3 === 1 ? G2 : G1)) + '" transform="rotate(' + a + " " + cx + " " + (cy + 6) + ')"/>';
      }
    }
    return out;
  };

  CROP.tomato = function (s) {
    if (s === 0) return shadow(15) + stem(50, 94, 83, 3, G1) + leaf(43, 84, 8, -26, G2) + leaf(57, 82, 8, 26, G2);
    var out = shadow(26), k = s === 1 ? 0.66 : 1;
    out += stem(50, 94, 94 - 54 * k, 4, G4);
    out += bush(50, 94 - 40 * k, 22 * k, G1, G2);
    out += bush(36, 94 - 26 * k, 14 * k, G1, G3);
    out += bush(64, 94 - 24 * k, 13 * k, G1, G2);
    if (s === 2) {
      var fruit = [[38, 66], [58, 60], [48, 74], [66, 72]];
      fruit.forEach(function (f) {
        out += '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="7.2" fill="#CF3B2A"/>' +
          '<circle cx="' + (f[0] - 2) + '" cy="' + (f[1] - 2.4) + '" r="2.2" fill="#F07A5F" opacity=".85"/>' +
          '<path d="M' + (f[0] - 4) + " " + (f[1] - 6) + " l4 3 l4 -3\" stroke=\"" + G3 + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
      });
    }
    return out;
  };

  CROP.cucumber = function (s) {
    if (s === 0) return shadow(14) + leaf(47, 86, 8, -32, G2) + leaf(53, 84, 8, 32, G3);
    var out = shadow(26), k = s === 1 ? 0.74 : 1;
    out += '<path d="M50 94 Q44 ' + (94 - 34 * k) + " 50 " + (94 - 52 * k) + '" stroke="' + G1 + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    out += leaf(43, 86, 12, -30, G2) + leaf(58, 84, 11, 30, G3) + leaf(45, 74, 11, -40, G2) + leaf(56, 70, 10, 38, G3);
    out += '<circle cx="50" cy="' + (94 - 54 * k) + '" r="5" fill="#F2C94C"/><circle cx="50" cy="' + (94 - 54 * k) + '" r="2.2" fill="#E09B2D"/>';
    if (s === 2) {
      out += '<g transform="rotate(-12 37 78)">' +
        '<rect x="31" y="64" width="12" height="28" rx="6" fill="#4F8B34"/>' +
        '<rect x="34" y="68" width="3" height="19" rx="1.5" fill="#74AE4C" opacity=".85"/>' +
        '<path d="M31 64 q6 -4 12 0" stroke="' + G3 + '" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>' +
        '<g transform="rotate(14 64 74)">' +
        '<rect x="58" y="58" width="12" height="29" rx="6" fill="#437C2C"/>' +
        '<rect x="61" y="62" width="3" height="20" rx="1.5" fill="#69A845" opacity=".85"/>' +
        '<path d="M58 58 q6 -4 12 0" stroke="' + G3 + '" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';
    }
    return out;
  };

  CROP.onion = function (s) {
    if (s === 0) return shadow(14) + stem(50, 94, 86, 2.6, G2) + stem(46, 94, 88, 2.2, G3) + stem(54, 94, 88, 2.2, G3);
    var out = shadow(24), k = s === 1 ? 0.74 : 1;
    var bulbs = s === 1 ? [[50, 90]] : [[36, 90], [50, 87], [64, 90]];
    bulbs.forEach(function (b, i) {
      var r = (s === 1 ? 8 : 9.4);
      out += '<ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="' + r + '" ry="' + (r * 0.92) + '" fill="' + (i % 2 ? "#E4D4B4" : "#F0E4CA") + '"/>';
      out += '<path d="M' + (b[0] - r * 0.6) + " " + b[1] + ' q' + (r * 0.6) + " 5 " + (r * 1.2) + ' 0" stroke="#D6C3A0" stroke-width="1.2" fill="none" opacity=".8"/>';
      out += '<path d="M' + b[0] + " " + (b[1] - r * 0.8) + ' q-2 5 0 8" stroke="#CBB894" stroke-width="1.4" fill="none"/>';
      for (var j = -1; j <= 1; j++) {
        out += '<path d="M' + b[0] + " " + (b[1] - r * 0.7) + ' q' + (j * 9) + " " + (-22 * k) + " " + (j * 13) + " " + (-30 * k) + '" stroke="' + (j === 0 ? G2 : G1) + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
      }
    });
    return out;
  };

  CROP.potato = function (s) {
    if (s === 0) return shadow(14) + leaf(46, 87, 8, -24, G1) + leaf(54, 85, 8, 24, G2);
    var out = shadow(26), k = s === 1 ? 0.68 : 1;
    out += bush(50, 94 - 26 * k, 19 * k, G1, G2) + bush(34, 94 - 18 * k, 13 * k, G1, G3) + bush(66, 94 - 17 * k, 12 * k, G1, G2);
    out += stem(50, 94, 94 - 34 * k, 3, G4);
    if (s === 2) {
      out += '<circle cx="40" cy="64" r="3.6" fill="#F3EAD3"/><circle cx="40" cy="64" r="1.6" fill="#E0B24A"/>' +
        '<circle cx="60" cy="68" r="3.6" fill="#F3EAD3"/><circle cx="60" cy="68" r="1.6" fill="#E0B24A"/>' +
        '<circle cx="50" cy="58" r="3.2" fill="#F3EAD3"/><circle cx="50" cy="58" r="1.4" fill="#E0B24A"/>';
    }
    return out;
  };

  CROP.pepper = function (s) {
    if (s === 0) return shadow(14) + stem(50, 94, 84, 3, G1) + leaf(43, 84, 7, -26, G2) + leaf(57, 82, 7, 26, G2);
    var out = shadow(25), k = s === 1 ? 0.66 : 1;
    out += stem(50, 94, 94 - 48 * k, 3.4, G4);
    out += bush(50, 94 - 34 * k, 18 * k, G1, G2) + bush(34, 94 - 22 * k, 12 * k, G1, G3) + bush(65, 94 - 21 * k, 11 * k, G1, G2);
    if (s === 2) {
      out += '<path d="M38 66 q-4 14 3 16 q7 2 7 -12 q0 -6 -3 -6" fill="#CF3B2A"/>' +
        '<path d="M60 62 q-4 15 3 17 q7 2 7 -13 q0 -6 -3 -6" fill="#C0392B"/>' +
        '<path d="M36 64 l6 -2" stroke="' + G3 + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M58 60 l6 -2" stroke="' + G3 + '" stroke-width="2.4" stroke-linecap="round"/>';
    }
    return out;
  };

  CROP.eggplant = function (s) {
    if (s === 0) return shadow(14) + stem(50, 94, 84, 3, G1) + leaf(43, 83, 8, -28, G2) + leaf(57, 81, 8, 28, G2);
    var out = shadow(25), k = s === 1 ? 0.66 : 1;
    out += stem(50, 94, 94 - 46 * k, 3.6, G4);
    out += bush(50, 94 - 30 * k, 19 * k, G1, G2) + bush(33, 94 - 20 * k, 12 * k, G1, G3) + bush(67, 94 - 19 * k, 12 * k, G1, G2);
    if (s === 2) {
      out += '<ellipse cx="40" cy="70" rx="7" ry="10" fill="#5B3A78" transform="rotate(-12 40 70)"/>' +
        '<ellipse cx="62" cy="66" rx="7" ry="10" fill="#4C2F66" transform="rotate(10 62 66)"/>' +
        '<ellipse cx="37.5" cy="67" rx="2" ry="3" fill="#7B5798" opacity=".8"/>' +
        '<path d="M34 62 q6 -3 12 0" stroke="' + G3 + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M56 58 q6 -3 12 0" stroke="' + G3 + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    }
    return out;
  };

  CROP.corn = function (s) {
    if (s === 0) return shadow(14) + stem(50, 94, 82, 3, G1) + leaf(44, 84, 9, -34, G2) + leaf(56, 82, 9, 34, G3);
    var out = shadow(24), k = s === 1 ? 0.76 : 1, top = 94 - 76 * k;
    out += stem(50, 94, top, 4, G4);
    out += '<path d="M50 ' + (94 - 16 * k) + ' q-30 -2 -38 -22 q26 0 38 14" fill="' + G2 + '"/>' +
      '<path d="M50 ' + (94 - 32 * k) + ' q30 -4 38 -26 q-26 2 -38 16" fill="' + G3 + '"/>' +
      '<path d="M50 ' + (94 - 50 * k) + ' q-24 -2 -30 -20 q22 -2 30 10" fill="' + G1 + '"/>' +
      '<path d="M50 ' + (top + 4) + ' q-10 -2 -12 -12 q10 0 12 8" fill="' + G2 + '"/>';
    if (s === 2) {
      out += '<ellipse cx="50" cy="' + (top + 30) + '" rx="10" ry="19" fill="#EFC24F"/>';
      for (var i = 0; i < 6; i++) {
        out += '<path d="M' + (42 + i * 3.2) + " " + (top + 15) + ' v28" stroke="#D9A62F" stroke-width="1.2" opacity=".55"/>';
      }
      out += '<path d="M50 ' + (top + 9) + ' q-11 4 -13 20 q-2 14 6 21" stroke="' + G2 + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M50 ' + (top + 9) + ' q11 4 13 20 q2 14 -6 21" stroke="' + G1 + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M50 ' + (top + 10) + ' q-2 -8 2 -12" stroke="#C9A24A" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    return out;
  };

  CROP.strawberry = function (s) {
    if (s === 0) return shadow(13) + leaf(46, 88, 7, -30, G2) + leaf(54, 87, 7, 30, G2);
    var out = shadow(25), k = s === 1 ? 0.66 : 1;
    out += bush(50, 94 - 20 * k, 20 * k, G1, G2) + bush(33, 94 - 14 * k, 12 * k, G1, G3) + bush(67, 94 - 13 * k, 12 * k, G1, G2);
    if (s === 2) {
      [[38, 76], [54, 72], [63, 80]].forEach(function (f) {
        out += '<path d="M' + f[0] + " " + (f[1] - 5) + ' q7 3 7 8 q0 7 -7 7 q-7 0 -7 -7 q0 -5 7 -8" fill="#CF3B2A"/>' +
          '<path d="M' + (f[0] - 5) + " " + (f[1] - 4) + ' l10 0" stroke="' + G3 + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="' + (f[0] - 2) + '" cy="' + (f[1] + 2) + '" r=".9" fill="#F6E7C8"/><circle cx="' + (f[0] + 3) + '" cy="' + (f[1] + 4) + '" r=".9" fill="#F6E7C8"/>';
      });
    }
    return out;
  };

  CROP.cotton = function (s) {
    if (s === 0) return shadow(13) + stem(50, 94, 84, 3, G1) + leaf(43, 84, 8, -26, G2) + leaf(57, 82, 8, 26, G2);
    var out = shadow(24), k = s === 1 ? 0.68 : 1;
    out += stem(50, 94, 94 - 44 * k, 3.2, G4);
    out += bush(50, 94 - 28 * k, 17 * k, G1, G2) + bush(34, 94 - 18 * k, 11 * k, G1, G3) + bush(66, 94 - 17 * k, 11 * k, G1, G2);
    if (s === 2) {
      [[38, 66], [56, 60], [64, 74], [46, 76]].forEach(function (f) {
        out += '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="6" fill="#FBF7EC"/>' +
          '<circle cx="' + (f[0] - 2) + '" cy="' + (f[1] - 2) + '" r="3.2" fill="#FFFDF7"/>' +
          '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="6" fill="none" stroke="#E4DCC6" stroke-width="1"/>';
      });
    }
    return out;
  };

  CROP.melon = function (s) {
    if (s === 0) return shadow(14) + leaf(46, 87, 8, -30, G2) + leaf(54, 86, 8, 30, G3);
    var out = shadow(28), k = s === 1 ? 0.68 : 1;
    out += leaf(32, 88, 13, -22, G2) + leaf(68, 86, 12, 22, G3) + leaf(50, 92, 11, 0, G1);
    out += '<path d="M28 92 q22 -14 44 0" stroke="' + G4 + '" stroke-width="2.4" fill="none"/>';
    if (s === 2) {
      out += '<ellipse cx="52" cy="80" rx="20" ry="14" fill="#3F7A34"/>' +
        '<path d="M36 74 q16 10 32 2" stroke="#7FB45A" stroke-width="2.4" fill="none" opacity=".85"/>' +
        '<path d="M34 82 q18 8 36 -2" stroke="#7FB45A" stroke-width="2.4" fill="none" opacity=".7"/>' +
        '<ellipse cx="44" cy="74" rx="6" ry="3" fill="#8FC16A" opacity=".55"/>';
    } else {
      out += '<ellipse cx="52" cy="88" rx="10" ry="6" fill="#5E9A46"/>';
    }
    return out;
  };

  function cropArt(art, stage) {
    var fn = CROP[art] || CROP.wheat;
    return svg(fn(stage));
  }

  /* ---------------- items ---------------- */
  function itemArt(id) {
    var map = {
      wheat: function () { return svg(CROP.wheat(2), "20 18 60 80"); },
      berseem: function () { return svg(CROP.berseem(2), "20 18 60 80"); },
      tomato: function () { return svg(CROP.tomato(2), "18 40 64 58"); },
      cucumber: function () { return svg(CROP.cucumber(2), "18 40 64 58"); },
      onion: function () { return svg(CROP.onion(2), "18 40 64 58"); },
      potato: function () { return svg(CROP.potato(2), "18 40 64 58"); },
      pepper: function () { return svg(CROP.pepper(2), "18 40 64 58"); },
      eggplant: function () { return svg(CROP.eggplant(2), "18 40 64 58"); },
      corn: function () { return svg(CROP.corn(2), "18 22 64 76"); },
      strawberry: function () { return svg(CROP.strawberry(2), "18 50 64 48"); },
      cotton: function () { return svg(CROP.cotton(2), "18 40 64 58"); },
      melon: function () { return svg(CROP.melon(2), "24 56 56 44"); },
      egg: function () {
        return svg('<ellipse cx="50" cy="56" rx="24" ry="30" fill="#FBF3E2"/><ellipse cx="42" cy="44" rx="8" ry="10" fill="#FFFDF6" opacity=".9"/>' +
          '<ellipse cx="50" cy="56" rx="24" ry="30" fill="none" stroke="#E2D3B4" stroke-width="2"/>', "20 20 60 62");
      },
      degg: function () {
        return svg('<ellipse cx="50" cy="56" rx="23" ry="29" fill="#EFE4CC"/><ellipse cx="42" cy="44" rx="7" ry="9" fill="#FBF6EA" opacity=".9"/>' +
          '<circle cx="58" cy="66" r="3" fill="#C9B48B" opacity=".7"/><circle cx="46" cy="70" r="2.4" fill="#C9B48B" opacity=".6"/>' +
          '<ellipse cx="50" cy="56" rx="23" ry="29" fill="none" stroke="#DCCBAA" stroke-width="2"/>', "20 20 60 62");
      },
      milk: function () {
        return svg('<path d="M38 34 h24 v8 l5 8 v40 a4 4 0 0 1 -4 4 h-26 a4 4 0 0 1 -4 -4 v-40 l5 -8z" fill="#F7F4EA"/>' +
          '<path d="M34 58 h32 v28 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4z" fill="#EDE7D6"/>' +
          '<rect x="36" y="26" width="28" height="9" rx="4" fill="#9EC6D8"/>' +
          '<circle cx="50" cy="74" r="7" fill="#9EC6D8" opacity=".55"/>' +
          '<path d="M38 34 h24 v8 l5 8" fill="none" stroke="#D9D2BE" stroke-width="2"/>', "24 20 52 66");
      },
      cream: function () {
        return svg('<path d="M36 40 h28 l-3 44 a5 5 0 0 1 -5 4 h-12 a5 5 0 0 1 -5 -4z" fill="#FBF4E2"/>' +
          '<rect x="33" y="30" width="34" height="12" rx="5" fill="#E8C98C"/>' +
          '<path d="M38 60 h24" stroke="#E8D9B8" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="50" cy="72" r="6" fill="#F2E3C4"/>', "26 24 48 62")
      }
    };
    var f = map[id] || map.wheat;
    return f();
  }

  /* ---------------- animals ---------------- */
  var ANIMAL = {};

  ANIMAL.chicken = function (mood) {
    var body = "#F6ECD8", shade = "#E7D8BA", comb = "#C6402F", beak = "#E0A63A";
    return svg(shadow(20) +
      '<path d="M58 92 l-2 -8 M68 92 l2 -8" stroke="#C48F2C" stroke-width="2.8" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="64" rx="24" ry="19" fill="' + body + '"/>' +
      '<path d="M66 56 q12 -4 14 6 q-9 6 -14 -6" fill="' + shade + '"/>' +
      '<path d="M64 52 q8 -10 14 -5 q-3 9 -14 5" fill="' + body + '"/>' +
      '<circle cx="31" cy="46" r="13" fill="' + body + '"/>' +
      '<path d="M22 35 q2 -9 7 -3 q3 -8 8 0 q4 -7 6 4" fill="' + comb + '"/>' +
      '<path d="M19 46 l-8 4 l8 4z" fill="' + beak + '"/>' +
      '<circle cx="27" cy="44" r="2" fill="#3A2417"/>' +
      '<path d="M27 56 q7 7 16 4" stroke="' + shade + '" stroke-width="1.8" fill="none"/>' +
      (mood === "ready" ? '<circle cx="34" cy="26" r="4.4" fill="#F0CC77" stroke="#D9A62F" stroke-width="1.2"/>' : ""));
  };

  ANIMAL.duck = function () {
    return svg(shadow(20) +
      '<path d="M58 92 l-2 -7 M67 92 l2 -7" stroke="#D9A62F" stroke-width="2.8" stroke-linecap="round"/>' +
      '<ellipse cx="51" cy="67" rx="25" ry="17" fill="#F8F4E8"/>' +
      '<path d="M68 60 q11 0 13 8 q-9 5 -13 -8" fill="#EAE3CE"/>' +
      '<circle cx="31" cy="48" r="12" fill="#4E7A2C"/>' +
      '<path d="M20 48 l-9 4 l9 4z" fill="#E0A63A"/>' +
      '<circle cx="28" cy="45" r="2" fill="#2A1A10"/>' +
      '<path d="M40 60 q9 6 17 2" stroke="#DED6BE" stroke-width="1.8" fill="none"/>');
  };

  ANIMAL.cow = function () {
    return svg(shadow(34) +
      '<path d="M30 94 l-1 -10 M42 94 l0 -10 M60 94 l0 -10 M72 94 l1 -10" stroke="#5A4636" stroke-width="3.4" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="62" rx="34" ry="23" fill="#FBF7EC"/>' +
      '<ellipse cx="42" cy="57" rx="11" ry="8" fill="#3A3028"/>' +
      '<ellipse cx="64" cy="69" rx="8" ry="7" fill="#3A3028"/>' +
      '<ellipse cx="58" cy="50" rx="5" ry="4" fill="#3A3028"/>' +
      '<path d="M82 56 q9 3 9 12 q-10 3 -9 -12" fill="#FBF7EC"/>' +
      '<circle cx="21" cy="52" r="16" fill="#FBF7EC"/>' +
      '<ellipse cx="15" cy="60" rx="10" ry="8" fill="#F3D6C4"/>' +
      '<circle cx="12" cy="58" r="1.8" fill="#3A3028"/><circle cx="19" cy="63" r="1.8" fill="#3A3028"/>' +
      '<circle cx="19" cy="47" r="2.2" fill="#3A2417"/>' +
      '<path d="M9 36 q-5 -9 4 -7 q5 1 5 7" fill="#E4D6BE"/><path d="M33 36 q5 -9 -4 -7 q-5 1 -5 7" fill="#E4D6BE"/>' +
      '<path d="M42 76 q10 7 19 0" stroke="#E4D6BE" stroke-width="2.2" fill="none"/>');
  };

  ANIMAL.buffalo = function () {
    return svg(shadow(36) +
      '<path d="M30 94 l-1 -10 M42 94 l0 -10 M60 94 l0 -10 M72 94 l1 -10" stroke="#3A3028" stroke-width="3.8" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="62" rx="35" ry="23" fill="#4A423A"/>' +
      '<ellipse cx="42" cy="57" rx="10" ry="7" fill="#2E2822"/>' +
      '<circle cx="21" cy="52" r="16" fill="#4A423A"/>' +
      '<ellipse cx="14" cy="60" rx="10" ry="8" fill="#6B5F52"/>' +
      '<circle cx="19" cy="47" r="2.2" fill="#1E1A16"/>' +
      '<path d="M7 38 q-12 -4 -10 -14 q12 0 14 12" fill="#D9CBB2"/><path d="M35 38 q12 -4 10 -14 q-12 0 -14 12" fill="#D9CBB2"/>' +
      '<path d="M44 76 q10 7 18 0" stroke="#6B5F52" stroke-width="2.2" fill="none"/>');
  };

  function animalArt(type, mood) {
    var fn = ANIMAL[type] || ANIMAL.chicken;
    return fn(mood);
  }

  /* ---------------- scene ---------------- */
  function scene(hour, w, h) {
    w = w || 400; h = h || 170;
    var horizon = h * 0.74;
    var t = Math.max(0, Math.min(1, (hour - 5.5) / 14.5));
    var sunX = w * (0.1 + t * 0.8);
    var sunY = h * 0.44 - Math.sin(t * Math.PI) * h * 0.22;
    var sunR = Math.max(8, h * 0.085);
    var bs = Math.min(w * 0.22, h * 0.98) / 100;
    var barnX = w * 0.62, barnY = horizon - 92 * bs + 8;
    var ps = Math.max(0.55, Math.min(h / 170, w / 420)) * 1.05;
    var out = '<svg class="scene-svg" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FB05A"/><stop offset="1" stop-color="#6E9440"/></linearGradient>' +
      '<linearGradient id="hillB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7BA24C"/><stop offset="1" stop-color="#567A31"/></linearGradient>' +
      '<radialGradient id="sunG" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#FFF3C4"/><stop offset="1" stop-color="#F0B93F"/></radialGradient>' +
      '</defs>' +
      '<g class="stars" fill="#FFF8E4">' +
      '<circle cx="' + w * 0.12 + '" cy="' + h * 0.14 + '" r="1.4"/><circle cx="' + w * 0.24 + '" cy="' + h * 0.3 + '" r="1"/>' +
      '<circle cx="' + w * 0.38 + '" cy="' + h * 0.12 + '" r="1.2"/><circle cx="' + w * 0.5 + '" cy="' + h * 0.26 + '" r="1"/>' +
      '<circle cx="' + w * 0.62 + '" cy="' + h * 0.1 + '" r="1.3"/><circle cx="' + w * 0.78 + '" cy="' + h * 0.24 + '" r="1"/>' +
      '<circle cx="' + w * 0.88 + '" cy="' + h * 0.14 + '" r="1.2"/><circle cx="' + w * 0.44 + '" cy="' + h * 0.38 + '" r=".9"/>' +
      '</g>' +
      '<circle class="sun" cx="' + sunX.toFixed(1) + '" cy="' + sunY.toFixed(1) + '" r="' + sunR.toFixed(1) + '" fill="url(#sunG)"/>' +
      '<circle class="moon" cx="' + (w * 0.78) + '" cy="' + (h * 0.24) + '" r="' + (sunR * 0.72) + '" fill="#F4EEDC"/>' +
      '<g class="cloud c1" opacity=".92">' +
      '<ellipse cx="' + w * 0.2 + '" cy="' + h * 0.22 + '" rx="' + (h * 0.16) + '" ry="' + (h * 0.075) + '" fill="#FFFDF6"/>' +
      '<ellipse cx="' + w * 0.26 + '" cy="' + h * 0.19 + '" rx="' + (h * 0.11) + '" ry="' + (h * 0.06) + '" fill="#FFFDF6"/>' +
      '</g>' +
      '<g class="cloud c2" opacity=".8">' +
      '<ellipse cx="' + w * 0.58 + '" cy="' + h * 0.15 + '" rx="' + (h * 0.12) + '" ry="' + (h * 0.055) + '" fill="#FFFDF6"/>' +
      '<ellipse cx="' + w * 0.63 + '" cy="' + h * 0.13 + '" rx="' + (h * 0.08) + '" ry="' + (h * 0.045) + '" fill="#FFFDF6"/>' +
      '</g>' +
      '<path d="M0 ' + (horizon - 12) + " Q" + (w * 0.18) + " " + (horizon - 44) + " " + (w * 0.44) + " " + (horizon - 10) +
      " T" + (w * 0.78) + " " + (horizon - 18) + " Q" + (w * 0.9) + " " + (horizon - 30) + " " + w + " " + (horizon - 14) +
      " L" + w + " " + h + " L0 " + h + 'Z" fill="url(#hillA)"/>' +
      '<path d="M0 ' + (horizon + 12) + " Q" + (w * 0.24) + " " + (horizon - 16) + " " + (w * 0.54) + " " + (horizon + 6) +
      " T" + w + " " + (horizon - 2) + " L" + w + " " + h + " L0 " + h + 'Z" fill="url(#hillB)"/>' +
      '<g class="barn" transform="translate(' + barnX.toFixed(1) + "," + barnY.toFixed(1) + ") scale(" + bs.toFixed(4) + ')">' +
      '<rect x="0" y="34" width="100" height="58" fill="#A6432A"/>' +
      '<path d="M-7 36 L50 -6 L107 36Z" fill="#7A2E1C"/>' +
      '<rect x="34" y="54" width="32" height="38" fill="#F3E3C8"/>' +
      '<path d="M34 54 L66 92 M66 54 L34 92" stroke="#A6432A" stroke-width="4"/>' +
      '<rect x="8" y="46" width="14" height="14" rx="2" fill="#F3E3C8" opacity=".92"/>' +
      '<rect x="78" y="46" width="14" height="14" rx="2" fill="#F3E3C8" opacity=".92"/>' +
      '<rect x="45" y="-14" width="10" height="16" fill="#7A2E1C"/>' +
      '</g>' +
      '<g class="silo" transform="translate(' + (barnX + 92 * bs).toFixed(1) + "," + (horizon - 58 * bs).toFixed(1) + ") scale(" + bs.toFixed(4) + ')">' +
      '<rect x="0" y="0" width="30" height="66" fill="#C9B79A"/>' +
      '<path d="M-3 0 q18 -20 36 0z" fill="#8E7A5C"/>' +
      '<path d="M8 6 v56 M22 6 v56" stroke="#B7A488" stroke-width="1.4"/>' +
      '</g>' +
      '<g class="palm p1" transform="translate(' + (w * 0.05).toFixed(1) + "," + (horizon + 8).toFixed(1) + ") scale(" + ps.toFixed(3) + ')">' +
      '<path d="M0 0 q-5 -26 3 -46" stroke="#7A5A34" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M3 -46 q-20 -6 -25 5 q16 2 25 2 M3 -46 q20 -8 26 2 q-17 4 -26 2 M3 -46 q-9 -18 -20 -18 q7 13 18 20 M3 -46 q11 -18 22 -16 q-7 13 -20 18" fill="#4E7A2C"/>' +
      '<circle cx="1" cy="-42" r="3" fill="#8A5A33"/>' +
      '</g>' +
      '<g class="palm p2" transform="translate(' + (w * 0.36).toFixed(1) + "," + (horizon + 12).toFixed(1) + ") scale(" + (ps * 0.8).toFixed(3) + ')">' +
      '<path d="M0 0 q-5 -26 3 -46" stroke="#7A5A34" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M3 -46 q-20 -6 -25 5 q16 2 25 2 M3 -46 q20 -8 26 2 q-17 4 -26 2 M3 -46 q-9 -18 -20 -18 q7 13 18 20 M3 -46 q11 -18 22 -16 q-7 13 -20 18" fill="#547F31"/>' +
      '</g>' +
      '<g class="fence" stroke="#8A5A33" stroke-width="3" stroke-linecap="round" opacity=".92">' +
      '<path d="M' + (w * 0.02) + " " + (h - 20) + " h" + Math.min(w * 0.26, 150) + " M" + (w * 0.02) + " " + (h - 28) + " h" + Math.min(w * 0.26, 150) + '"/>' +
      '<path d="M' + (w * 0.04) + " " + (h - 14) + " v-22 M" + (w * 0.1) + " " + (h - 14) + " v-22 M" + (w * 0.16) + " " + (h - 14) + " v-22 M" + (w * 0.22) + " " + (h - 14) + ' v-22"/>' +
      '</g>' +
      "</svg>";
    return out;
  }

  /* ---------------- icons ---------------- */
  var ICON = {
    coin: '<circle cx="12" cy="12" r="9" fill="#E0B24A"/><circle cx="12" cy="12" r="9" fill="none" stroke="#B98527" stroke-width="1.6"/><path d="M12 7.4v9.2M9.6 9.6h3.6a1.9 1.9 0 0 1 0 3.8H9.6" stroke="#8A6114" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
    star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.8l5.9-.8z" fill="#E0B24A" stroke="#B98527" stroke-width="1.2" stroke-linejoin="round"/>',
    silo: '<path d="M7 19V10.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M17 19V10.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 10.2a5 4.3 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 13.6h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 19h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    barn: '<path d="M3.6 10.4 12 4l8.4 6.4V20H3.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 20v-5.6h4.8V20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    drop: '<path d="M12 3.4s6 6.2 6 10a6 6 0 0 1-12 0c0-3.8 6-10 6-10z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.4V12l3.2 1.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    lock: '<rect x="5" y="10.4" width="14" height="9.6" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    cart: '<path d="M3.4 5h2.2l2.4 9.6h9.4l2-7H6.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="18.4" r="1.5" fill="currentColor"/><circle cx="16.6" cy="18.4" r="1.5" fill="currentColor"/>',
    bag: '<path d="M6 8.4h12l-1.2 11.2H7.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.2 8.4V7a2.8 2.8 0 0 1 5.6 0v1.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    house: '<path d="M4 11.2 12 4.6l8 6.6V20H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    seed: '<path d="M12 20c4.4 0 8-3.2 8-7.2C20 8 12 3 12 3S4 8 4 12.8C4 16.8 7.6 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 20V9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    paw: '<circle cx="8" cy="8" r="2.2" fill="currentColor"/><circle cx="16" cy="8" r="2.2" fill="currentColor"/><circle cx="5" cy="13" r="1.9" fill="currentColor"/><circle cx="19" cy="13" r="1.9" fill="currentColor"/><path d="M12 11c3 0 5.4 2.4 5.4 5.2 0 2.6-2.4 3.8-5.4 3.8s-5.4-1.2-5.4-3.8C6.6 13.4 9 11 12 11z" fill="currentColor"/>',
    chart: '<path d="M4 20V6M4 20h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7.6 16V12M12 16V8.6M16.4 16v-5.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    plus: '<path d="M12 5.4v13.2M5.4 12h13.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    arrowUp: '<path d="M12 19V5M6.4 10.6 12 5l5.6 5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowDown: '<path d="M12 5v14M6.4 13.4 12 19l5.6-5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="M5 12.6 9.6 17 19 7.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    water: '<path d="M4 13h11l-1.4 7H5.4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M15 13l4-6M19 7h2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8 4.4c1.6 2 2.4 3 2.4 3.9a2.4 2.4 0 0 1-4.8 0c0-.9.8-1.9 2.4-3.9z" fill="currentColor" opacity=".8"/>',
    ticket: '<path d="M4 8.4h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9.6v6.4" stroke="currentColor" stroke-width="1.7" stroke-dasharray="2 2"/>',
    sprout: '<path d="M12 20.6v-7.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 13.6C12 9.8 9.2 7.4 5.4 7.4c0 3.9 2.8 6.2 6.6 6.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 12.4c0-3.4 2.6-5.6 6-5.6 0 3.5-2.6 5.6-6 5.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
  };

  return {
    cropArt: cropArt, itemArt: itemArt, animalArt: animalArt, scene: scene,
    icon: function (n) { return ico(ICON[n] || ICON.star); },
    rawIcon: function (n) { return ICON[n] || ICON.star; },
    svg: svg
  };
})();
