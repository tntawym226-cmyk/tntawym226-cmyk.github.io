/* «صمّم أوضتك» — الحسابات.
 *
 * ملف لوحده، من غير أي اعتماد على الشاشة، عشان نفس الأرقام اللي بتظهر
 * في البرنامج تتحسب هنا وتتقارن بحساب تاني مكتوب من الصفر برة البرنامج.
 *
 * كل المقاسات الداخلة بالسنتيمتر، وكل الناتج بالمتر أو باللتر أو بالجنيه.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RoomCalc = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var WALLS = ["n", "s", "e", "w"];

  function n(v, d) {
    v = Number(v);
    return isFinite(v) ? v : d;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  /* طول الحيطة بالسنتيمتر: الشمال والجنوب بعرض الأوضة، والشرق والغرب بطولها. */
  function wallLength(state, wall) {
    return wall === "n" || wall === "s" ? n(state.room.w, 0) : n(state.room.l, 0);
  }

  /* مستطيل الفتحة في إحداثيات الأوضة (سنتيمتر، من الركن الشمال غرب). */
  function openingRect(state, o) {
    var w = n(o.w, 0), off = n(o.off, 0);
    if (o.wall === "n") return { x: off, y: 0, w: w, h: 0 };
    if (o.wall === "s") return { x: off, y: n(state.room.l, 0), w: w, h: 0 };
    if (o.wall === "w") return { x: 0, y: off, w: 0, h: w };
    return { x: n(state.room.w, 0), y: off, w: 0, h: w };
  }

  /* مقاس القطعة بعد اللف: اللف بالربع بيبدّل العرض بالعمق. */
  function itemExtent(it) {
    var quarter = Math.round(n(it.rot, 0) / 90) % 2 !== 0;
    return quarter
      ? { w: n(it.d, 0), d: n(it.w, 0) }
      : { w: n(it.w, 0), d: n(it.d, 0) };
  }

  function validate(state) {
    var out = [];
    var rw = n(state.room.w, 0), rl = n(state.room.l, 0), rh = n(state.room.h, 0);
    if (rw < 100 || rl < 100) out.push({ k: "small", text: "أقل مقاس للأوضة ١ متر في ١ متر." });
    if (rh < 200) out.push({ k: "low", text: "ارتفاع السقف أقل من ٢ متر — راجع الرقم." });
    (state.openings || []).forEach(function (o) {
      var len = wallLength(state, o.wall);
      var off = n(o.off, 0), w = n(o.w, 0);
      if (off < 0 || off + w > len + 0.001) {
        out.push({
          k: "open-out",
          text: "فتحة (" + (o.type === "door" ? "باب" : "شباك") + ") طالعة بره الحيطة — ظبط مكانها أو عرضها."
        });
      }
      if (n(o.h, 0) > rh) {
        out.push({ k: "open-high", text: "ارتفاع فتحة أكبر من ارتفاع السقف." });
      }
    });
    (state.items || []).forEach(function (it) {
      var e = itemExtent(it);
      var halfW = e.w / 2, halfD = e.d / 2;
      if (
        n(it.x, 0) - halfW < -0.5 ||
        n(it.x, 0) + halfW > rw + 0.5 ||
        n(it.y, 0) - halfD < -0.5 ||
        n(it.y, 0) + halfD > rl + 0.5
      ) {
        out.push({ k: "item-out", text: "قطعة أثاث طالعة بره الأوضة — حرّكها لجوه." });
      }
    });
    // أخطاء مكرّرة من نفس النوع بتتقال مرة واحدة
    var seen = {};
    return out.filter(function (w) {
      if (seen[w.k]) return false;
      seen[w.k] = 1;
      return true;
    });
  }

  function compute(state) {
    var opt = state.opt || {};
    var prices = state.prices || {};
    var rw = n(state.room.w, 0), rl = n(state.room.l, 0), rh = n(state.room.h, 0);

    var W = rw / 100, L = rl / 100, H = rh / 100;
    var floorM2 = W * L;
    var perimeterM = 2 * (W + L);
    var wallGrossM2 = perimeterM * H;

    var openingsM2 = 0;
    (state.openings || []).forEach(function (o) {
      openingsM2 += (n(o.w, 0) * n(o.h, 0)) / 10000;
    });
    var wallNetM2 = Math.max(0, wallGrossM2 - openingsM2);
    var ceilingM2 = floorM2;

    // ---------- الأرضية ----------
    var waste = clamp(n(opt.waste, 10), 0, 60);
    var floorBuyM2 = floorM2 * (1 + waste / 100);
    var tileW = Math.max(5, n(opt.tileW, 60)), tileH = Math.max(5, n(opt.tileH, 60));
    var tilePieceM2 = (tileW * tileH) / 10000;
    var tilePieces = tilePieceM2 > 0 ? Math.ceil(floorBuyM2 / tilePieceM2 - 1e-9) : 0;

    // ---------- الدهان ----------
    var coats = Math.max(1, Math.round(n(opt.coats, 2)));
    var coverage = Math.max(1, n(opt.coverage, 10));
    var paintWallL = (wallNetM2 * coats) / coverage;
    var paintCeilL = (ceilingM2 * coats) / coverage;
    var paintLiters = Math.ceil(paintWallL + paintCeilL - 1e-9);

    // ---------- الستارة ----------
    var fullness = Math.max(1, n(opt.fullness, 2));
    var fabricW = Math.max(30, n(opt.fabricW, 280)) / 100; // متر
    var extra = Math.max(0, n(opt.extra, 30)) / 100; // متر فوق وتحت الشباك
    var panels = 0, curtainM = 0, rodM = 0, windows = 0;
    (state.openings || []).forEach(function (o) {
      if (o.type !== "window") return;
      windows++;
      var need = (n(o.w, 0) / 100) * fullness;
      var p = Math.max(1, Math.ceil(need / fabricW - 1e-9));
      var h = n(o.h, 0) / 100 + extra;
      panels += p;
      curtainM += p * h;
      rodM += n(o.w, 0) / 100 + 0.2;
    });

    // ---------- الفلوس ----------
    var pTile = Math.max(0, n(prices.tile, 0));
    var pParquet = Math.max(0, n(prices.parquet, 0));
    var pPaint = Math.max(0, n(prices.paint, 0));
    var pCurtain = Math.max(0, n(prices.curtain, 0));

    var tileCost = floorBuyM2 * pTile;
    var parquetCost = floorBuyM2 * pParquet;
    var paintCost = paintLiters * pPaint;
    var curtainCost = curtainM * pCurtain;

    var floorKind = opt.floor === "parquet" ? "parquet" : "tile";
    var floorCost = floorKind === "parquet" ? parquetCost : tileCost;
    var total = floorCost + paintCost + curtainCost;
    var totalOther = (floorKind === "parquet" ? tileCost : parquetCost) + paintCost + curtainCost;

    // ---------- الأثاث ----------
    var furnM2 = 0;
    (state.items || []).forEach(function (it) {
      var e = itemExtent(it);
      furnM2 += (e.w * e.d) / 10000;
    });

    return {
      room: { wM: W, lM: L, hM: H },
      floorM2: floorM2,
      perimeterM: perimeterM,
      wallGrossM2: wallGrossM2,
      openingsM2: openingsM2,
      wallNetM2: wallNetM2,
      ceilingM2: ceilingM2,
      floor: {
        waste: waste,
        buyM2: floorBuyM2,
        tilePieceM2: tilePieceM2,
        pieces: tilePieces,
        kind: floorKind,
        tileCost: tileCost,
        parquetCost: parquetCost,
        cost: floorCost
      },
      paint: {
        coats: coats,
        coverage: coverage,
        wallL: paintWallL,
        ceilL: paintCeilL,
        liters: paintLiters,
        cost: paintCost
      },
      curtain: {
        windows: windows,
        panels: panels,
        meters: curtainM,
        rodM: rodM,
        fullness: fullness,
        fabricW: fabricW * 100,
        extra: extra * 100,
        cost: curtainCost
      },
      furn: { count: (state.items || []).length, m2: furnM2 },
      money: {
        tile: tileCost,
        parquet: parquetCost,
        paint: paintCost,
        curtain: curtainCost,
        floor: floorCost,
        total: total,
        totalOther: totalOther
      },
      warnings: validate(state)
    };
  }

  return {
    WALLS: WALLS,
    compute: compute,
    validate: validate,
    wallLength: wallLength,
    openingRect: openingRect,
    itemExtent: itemExtent
  };
});
