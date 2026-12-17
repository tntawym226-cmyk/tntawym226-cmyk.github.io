/* ============================================================
   عنبر — calc.js
   كل الحسابات في ملف واحد، دوال صافية (مفيش DOM، مفيش تخزين).
   أي رقم في الشاشة بيخرج من هنا، عشان الاختبار يتأكد منه لوحده.
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});

  var MS = 86400000;

  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }
  function r2(v) { return Math.round(v * 100) / 100; }
  function r1(v) { return Math.round(v * 10) / 10; }

  function parseISO(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  }
  function toISO(ms) {
    var d = new Date(ms);
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
  }
  function todayISO() {
    var d = new Date();
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function addDays(iso, n) {
    var t = parseISO(iso);
    if (t === null) return iso;
    return toISO(t + n * MS);
  }
  /* فرق الأيام بين تاريخين (b - a) */
  function dayIndex(aISO, bISO) {
    var a = parseISO(aISO), b = parseISO(bISO);
    if (a === null || b === null) return 0;
    return Math.round((b - a) / MS);
  }
  /* رقم اليوم في الدورة: يوم الاستقبال = ١ */
  function dayNo(startISO, dateISO) { return dayIndex(startISO, dateISO) + 1; }

  function fmtInt(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var n = Math.round(v);
    var s = String(Math.abs(n)), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out;
      if (++c % 3 === 0 && i > 0) out = ',' + out;
    }
    /* LRM قبل السالب: من غيرها علامة السالب بتقفز لناحية الشمال في النص العربي */
    return (n < 0 ? '\u200e-' : '') + out;
  }
  function fmtNum(v, dp) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var d = dp === undefined ? 2 : dp;
    var f = Math.abs(v).toFixed(d);
    var parts = f.split('.');
    var s = fmtInt(+parts[0]);
    if (d > 0 && parts[1]) s += '.' + parts[1];
    return (v < 0 && +f !== 0 ? '\u200e-' : '') + s;
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : String(iso || '');
  }
  function fmtMoney(v) { return fmtNum(v, 0); }

  /* ---------- المعايير ----------
     المنحنى: الوزن بالجرام، علف اليوم بالجرام، العلف التراكمي بالجرام.
     الأيام ١–٢٨ من جدول منشور لمربي الدواجن (أهداف Ross 308 وCobb 500).
     الأيام ٢٩–٣٥ موصولة بين رقم اليوم ٢٨ وهدف اليوم ٣٥ (≈2521 جم و≈3485 جم)
     اللي في نفس المصدر، لأن جدول الأسبوع الخامس ما كانش كامل.
     الأيام ٣٦–٤٢ امتداد حسابي لمن بيسوق بعد ٣٥ يوم، ومسجّل كامتداد.
  */
  var CURVE = [
    { d: 1, w: 55, f: 14, c: 14 },
    { d: 2, w: 72, f: 16, c: 30 },
    { d: 3, w: 91, f: 19, c: 49 },
    { d: 4, w: 113, f: 22, c: 71 },
    { d: 5, w: 140, f: 27, c: 98 },
    { d: 6, w: 170, f: 30, c: 128 },
    { d: 7, w: 204, f: 34, c: 162 },
    { d: 8, w: 242, f: 38, c: 200 },
    { d: 9, w: 286, f: 44, c: 244 },
    { d: 10, w: 330, f: 48, c: 292 },
    { d: 11, w: 382, f: 55, c: 347 },
    { d: 12, w: 440, f: 61, c: 408 },
    { d: 13, w: 503, f: 68, c: 476 },
    { d: 14, w: 570, f: 74, c: 550 },
    { d: 15, w: 639, f: 76, c: 626 },
    { d: 16, w: 711, f: 81, c: 707 },
    { d: 17, w: 786, f: 87, c: 794 },
    { d: 18, w: 864, f: 91, c: 885 },
    { d: 19, w: 945, f: 96, c: 981 },
    { d: 20, w: 1029, f: 101, c: 1082 },
    { d: 21, w: 1116, f: 106, c: 1188 },
    { d: 22, w: 1205, f: 110, c: 1298 },
    { d: 23, w: 1296, f: 114, c: 1412 },
    { d: 24, w: 1390, f: 118, c: 1530 },
    { d: 25, w: 1486, f: 122, c: 1652 },
    { d: 26, w: 1583, f: 125, c: 1777 },
    { d: 27, w: 1682, f: 129, c: 1906 },
    { d: 28, w: 1783, f: 133, c: 2039 },
    { d: 29, w: 1888, f: 195, c: 2234 },
    { d: 30, w: 1993, f: 200, c: 2434 },
    { d: 31, w: 2099, f: 203, c: 2637 },
    { d: 32, w: 2205, f: 207, c: 2844 },
    { d: 33, w: 2310, f: 210, c: 3054 },
    { d: 34, w: 2415, f: 213, c: 3267 },
    { d: 35, w: 2521, f: 215, c: 3482 },
    { d: 36, w: 2627, f: 220, c: 3702 },
    { d: 37, w: 2733, f: 222, c: 3924 },
    { d: 38, w: 2839, f: 224, c: 4148 },
    { d: 39, w: 2945, f: 226, c: 4374 },
    { d: 40, w: 3051, f: 228, c: 4602 },
    { d: 41, w: 3157, f: 230, c: 4832 },
    { d: 42, w: 3263, f: 232, c: 5064 }
  ];

  var DEFAULTS = {
    phaseEnd: { starter: 11, grower: 24 },
    mortTarget: [{ d: 7, p: 0.7 }, { d: 14, p: 1.6 }, { d: 21, p: 2.6 }, { d: 28, p: 3.6 }, { d: 35, p: 4.6 }],
    feedPrices: { s: 25500, g: 25300, f: 25200 },   /* جنيه للطن */
    chickPrice: 18,        /* جنيه للكتكوت */
    salePrice: 60,         /* جنيه لكيلو قائم */
    saleAge: 35,
    saleWeight: 2.2,
    dailyMortWarn: 0.15,   /* % من عدد الكتاكيت في اليوم */
    feedWarnDays: 3,       /* تنبيه لو المخزون أقل من استهلاك كام يوم */
    eefBands: { good: 400, ok: 350, fair: 300 },
    vaccines: [
      { day: 1, name: 'ماء وسكر أو محلول جفاف', note: 'وتأخير العلف ٦ ساعات عشان امتصاص كيس المح', kind: 'care' },
      { day: 1, name: 'ماريك', note: 'بيتعمل في المفقس قبل الاستلام', kind: 'care' },
      { day: 3, name: 'مضاد حيوي وقائي + فيتامينات', note: 'معوي وتنفسي مع فيتامينات AD3E', kind: 'med' },
      { day: 7, name: 'هيتشنر + IB', note: 'تقطير في العين أو ماء الشرب بعد تعطيش ٢–٣ ساعات', kind: 'vac' },
      { day: 9, name: 'نيوكاسل ميت + إنفلونزا', note: 'حقن تحت الجلد', kind: 'vac' },
      { day: 10, name: 'فيتامينات ومنشط مناعة', note: '٢٤ ساعة بعد الحقن', kind: 'care' },
      { day: 14, name: 'جمبورو', note: 'عترة متوسطة، ماء الشرب', kind: 'vac' },
      { day: 15, name: 'فيتامين AD3E + سيلينيوم', note: '١٢ ساعة بعد التحصين', kind: 'care' },
      { day: 18, name: 'نيوكاسل لاسوتا أو كلون', note: 'ماء الشرب', kind: 'vac' },
      { day: 21, name: 'كلون IB أو نيوكاسل', note: 'ماء الشرب', kind: 'vac' },
      { day: 24, name: 'جمبورو جرعة تانية', note: 'لو العنبر فيه ضغط مرض', kind: 'vac' },
      { day: 28, name: 'سحب الأدوية', note: 'وقف المضادات قبل البيع بالفترة المسموحة', kind: 'care' }
    ]
  };

  function stdDefaults() {
    return JSON.parse(JSON.stringify({ curve: CURVE, phaseEnd: DEFAULTS.phaseEnd, mortTarget: DEFAULTS.mortTarget, feedPrices: DEFAULTS.feedPrices, chickPrice: DEFAULTS.chickPrice, salePrice: DEFAULTS.salePrice, saleAge: DEFAULTS.saleAge, saleWeight: DEFAULTS.saleWeight, dailyMortWarn: DEFAULTS.dailyMortWarn, feedWarnDays: DEFAULTS.feedWarnDays, eefBands: DEFAULTS.eefBands, vaccines: DEFAULTS.vaccines }));
  }

  function stdRow(std, day) {
    var c = (std && std.curve && std.curve.length) ? std.curve : CURVE;
    var n = Math.max(1, Math.round(day || 1));
    if (n <= c[0].d) return c[0];
    var last = c[c.length - 1];
    if (n >= last.d) return last;
    for (var i = 0; i < c.length; i++) if (c[i].d === n) return c[i];
    for (var j = 1; j < c.length; j++) {
      if (c[j].d > n) {
        var a = c[j - 1], b = c[j], t = (n - a.d) / (b.d - a.d);
        return {
          d: n,
          w: a.w + (b.w - a.w) * t,
          f: a.f + (b.f - a.f) * t,
          c: a.c + (b.c - a.c) * t,
          interp: true
        };
      }
    }
    return last;
  }

  function phaseOf(std, day) {
    var pe = (std && std.phaseEnd) || DEFAULTS.phaseEnd;
    if (day <= pe.starter) return 's';
    if (day <= pe.grower) return 'g';
    return 'f';
  }

  function phaseName(p) { return p === 's' ? 'بادي' : (p === 'g' ? 'نامي' : 'ناهي'); }

  /* نسبة النفوق المسموحة لحد يوم معين، موصولة بين نقاط المعيار */
  function mortTarget(std, day) {
    var pts = (std && std.mortTarget && std.mortTarget.length) ? std.mortTarget : DEFAULTS.mortTarget;
    if (day <= pts[0].d) return pts[0].p * (Math.max(1, day) / pts[0].d);
    for (var i = 1; i < pts.length; i++) {
      if (day <= pts[i].d) {
        var a = pts[i - 1], b = pts[i], t = (day - a.d) / (b.d - a.d);
        return a.p + (b.p - a.p) * t;
      }
    }
    return pts[pts.length - 1].p;
  }

  /* ---------- حساب الدورة ---------- */
  function computeCycle(cy, std, todayIso) {
    std = std || stdDefaults();
    var today = todayIso || todayISO();
    var rawDay = dayNo(cy.start, today);
    var day = cy.closed ? num(cy.closeDay) || rawDay : rawDay;
    if (day < 1) day = 1;

    var chicks = num(cy.chicks);
    var dead = 0, cull = 0, fs = 0, fg = 0, ff = 0, water = 0, entries = 0;
    var perDay = {}, lastEntryDate = null;
    var daily = (cy.daily || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });

    daily.forEach(function (e) {
      var d = dayNo(cy.start, e.date);
      if (d < 1 || d > day) return;
      entries++;
      dead += num(e.dead);
      cull += num(e.cull);
      var f = e.feed || {};
      fs += num(f.s); fg += num(f.g); ff += num(f.f);
      water += num(e.water);
      if (!lastEntryDate || e.date > lastEntryDate) lastEntryDate = e.date;
      perDay[d] = e;
    });

    var feedTotal = fs + fg + ff;
    var feedByPhase = { s: fs, g: fg, f: ff };

    /* الأوزان */
    var weights = (cy.weights || []).slice().filter(function (w) {
      var d = dayNo(cy.start, w.date);
      return d >= 1 && d <= day && num(w.birds) > 0 && num(w.totalKg) > 0;
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var lastW = weights.length ? weights[weights.length - 1] : null;
    var liveAvgW = lastW ? num(lastW.totalKg) / num(lastW.birds) : null;
    var lastWDay = lastW ? dayNo(cy.start, lastW.date) : null;

    /* البيع */
    var soldBirds = 0, soldKg = 0, revBirds = 0, manure = 0;
    (cy.sales || []).forEach(function (s) {
      if (s.kind === 'manure') { manure += num(s.amount); return; }
      var d = dayNo(cy.start, s.date);
      if (d < 1 || d > day) return;
      soldBirds += num(s.birds);
      soldKg += num(s.totalKg);
      revBirds += num(s.totalKg) * num(s.price);
    });
    var saleAvgW = soldBirds > 0 ? soldKg / soldBirds : null;

    var liveBirds = Math.max(0, chicks - dead - cull - soldBirds);
    var mortPct = chicks > 0 ? (dead + cull) / chicks * 100 : 0;
    var livability = 100 - mortPct;

    var stdNow = stdRow(std, day);
    var avgWeight = liveAvgW;
    var weightSource = liveAvgW ? 'weigh' : 'std';
    if (!avgWeight) avgWeight = stdNow.w / 1000;

    var liveWeightKg = liveBirds * avgWeight;
    var producedKg = soldKg + liveWeightKg;
    var gainKg = producedKg;  /* الكتكوت بادئ من ~٤٠ جرام، فالمكتسب ≈ الوزن المنتج */

    var fcr = (feedTotal > 0 && gainKg > 0) ? feedTotal / gainKg : null;
    /* لو العلف المسجل أقل من ٦٠٪ من معيار العمر، FCR والكفاءة بيبقوا أرقام مضللة.
       بنعرضهم "—" مع تنبيه، بدل رقم غلط بيتاخد على إنه حقيقة. */
    var fpEarly = chicks > 0 ? feedTotal / chicks : 0;
    var feedComplete = day <= 3 || (fpEarly > 0 && fpEarly >= (stdNow.c / 1000) * 0.6);
    if (!feedComplete) fcr = null;
    var eefWeight = (cy.closed && saleAvgW) ? saleAvgW : avgWeight;
    var eefAge = (cy.closed && cy.closeDay) ? num(cy.closeDay) : day;
    var eef = (fcr && fcr > 0 && eefAge > 0) ? (livability * eefWeight) / (eefAge * fcr) * 100 : null;

    var stdFcr = stdNow.c > 0 && stdNow.w > 0 ? stdNow.c / stdNow.w : null;

    /* العلف: مشترى ومستهلك ومخزون */
    var bought = { s: 0, g: 0, f: 0 }, boughtCost = { s: 0, g: 0, f: 0 };
    (cy.feeds || []).forEach(function (fd) {
      var p = fd.phase === 'g' ? 'g' : (fd.phase === 'f' ? 'f' : 's');
      var kg = num(fd.bags) * (num(fd.kgPerBag) || 50);
      var cost = kg / 1000 * num(fd.pricePerTon);
      bought[p] += kg;
      boughtCost[p] += cost;
    });
    var pricePerKg = { s: 0, g: 0, f: 0 };
    ['s', 'g', 'f'].forEach(function (p) {
      var ref = num((std.feedPrices || {})[p]) || 0;
      pricePerKg[p] = bought[p] > 0 ? boughtCost[p] / bought[p] : ref / 1000;
    });
    var feedCost = 0;
    var feedCostByPhase = { s: 0, g: 0, f: 0 };
    ['s', 'g', 'f'].forEach(function (p) {
      feedCostByPhase[p] = feedByPhase[p] * pricePerKg[p];
      feedCost += feedCostByPhase[p];
    });
    var stock = { s: bought.s - fs, g: bought.g - fg, f: bought.f - ff };
    var stockTotal = stock.s + stock.g + stock.f;
    var boughtKg = bought.s + bought.g + bought.f;
    var boughtCostTotal = boughtCost.s + boughtCost.g + boughtCost.f;

    var chickCost = chicks * num(cy.chickPrice);
    var otherCost = 0;
    var costByCat = {};
    (cy.costs || []).forEach(function (c) {
      var a = num(c.amount);
      otherCost += a;
      costByCat[c.cat || 'other'] = (costByCat[c.cat || 'other'] || 0) + a;
    });
    var totalCost = chickCost + feedCost + otherCost;

    var revenue = revBirds + manure;
    var profit = revenue - totalCost;
    var margin = revenue > 0 ? profit / revenue * 100 : null;
    var costPerKg = producedKg > 0 ? totalCost / producedKg : null;
    var profitPerBird = soldBirds > 0 ? profit / soldBirds : null;
    var feedPerBird = chicks > 0 ? feedTotal / chicks : null;
    var waterPerBird = chicks > 0 ? water / chicks : null;

    /* الحالة مقابل المعيار */
    var wVsStd = lastW && stdNow.w > 0 ? (liveAvgW * 1000 / stdNow.w - 1) * 100 : null;
    var fcrVsStd = (fcr && stdFcr) ? (fcr / stdFcr - 1) * 100 : null;
    var mortVsTarget = mortPct - mortTarget(std, day);

    /* توقع البيع — هدف الدورة اللي المستخدم كتبه هو اللي بيمشي، مش الافتراضي */
    var target = num(cy.targetDays) || num(std.saleAge) || 35;
    var proj = null;
    if (!cy.closed && chicks > 0 && day >= 1) {
      var end = stdRow(std, target);
      var wRatio = lastW && stdNow.w > 0 ? liveAvgW / (stdNow.w / 1000) : 1;
      var projWeight = (end.w / 1000) * wRatio;
      var fpNow = feedPerBird || 0;
      var fpStdNow = stdNow.c / 1000;
      var fpRatio = fpStdNow > 0 && fpNow > 0 ? fpNow / fpStdNow : 1;
      var projFeedPerBird = end.c / 1000 * fpRatio;
      var projFeed = projFeedPerBird * chicks;
      var addFeed = Math.max(0, projFeed - feedTotal);
      var addFeedCost = addFeed * pricePerKg.f;
      var projRevenue = revBirds + manure + liveBirds * projWeight * num(std.salePrice);
      var projCost = totalCost + addFeedCost;
      proj = {
        day: target,
        daysLeft: Math.max(0, target - day),
        weight: projWeight,
        feedPerBird: projFeedPerBird,
        addFeedKg: addFeed,
        addFeedCost: addFeedCost,
        revenue: projRevenue,
        cost: projCost,
        profit: projRevenue - projCost,
        birds: liveBirds
      };
    }

    /* سلسلة يومية للرسم */
    var series = [];
    var cumDead = 0, cumFeed = 0;
    for (var d1 = 1; d1 <= day; d1++) {
      var e1 = perDay[d1];
      if (e1) {
        cumDead += num(e1.dead) + num(e1.cull);
        var f1 = e1.feed || {};
        cumFeed += num(f1.s) + num(f1.g) + num(f1.f);
      }
      series.push({
        d: d1,
        dead: e1 ? num(e1.dead) + num(e1.cull) : 0,
        cumDead: cumDead,
        mortPct: chicks > 0 ? cumDead / chicks * 100 : 0,
        cumFeed: cumFeed
      });
    }

    var result = {
      day: day, rawDay: rawDay, closed: !!cy.closed, target: target,
      chicks: chicks,
      dead: dead, cull: cull, deadTotal: dead + cull,
      soldBirds: soldBirds, liveBirds: liveBirds,
      mortPct: mortPct, livability: livability,
      entries: entries, lastEntryDate: lastEntryDate,
      feed: { s: fs, g: fg, f: ff, total: feedTotal },
      feedPerBird: feedPerBird,
      water: water, waterPerBird: waterPerBird,
      avgWeight: avgWeight, liveAvgWeight: liveAvgW, lastWeighDay: lastWDay, weightSource: weightSource,
      saleAvgWeight: saleAvgW, soldKg: soldKg,
      liveWeightKg: liveWeightKg, producedKg: producedKg,
      fcr: fcr, stdFcr: stdFcr, fcrVsStd: fcrVsStd, feedComplete: feedComplete,
      eef: eef, eefWeight: eefWeight, eefAge: eefAge,
      stdWeight: stdNow.w / 1000, stdCumFeed: stdNow.c / 1000,
      wVsStd: wVsStd,
      mortTarget: mortTarget(std, day), mortVsTarget: mortVsTarget,
      bought: bought, boughtKg: boughtKg, boughtCost: boughtCostTotal,
      pricePerKg: pricePerKg, stock: stock, stockTotal: stockTotal,
      chickCost: chickCost, feedCost: feedCost, feedCostByPhase: feedCostByPhase,
      otherCost: otherCost, costByCat: costByCat, totalCost: totalCost,
      revBirds: revBirds, manure: manure, revenue: revenue,
      profit: profit, margin: margin, costPerKg: costPerKg, profitPerBird: profitPerBird,
      proj: proj, series: series
    };
    result.alerts = alerts(result, cy, std);
    return result;
  }

  /* ---------- التنبيهات ---------- */
  function alerts(c, cy, std) {
    var out = [];
    var bands = std.eefBands || DEFAULTS.eefBands;

    if (c.closed) {
      out.push({ k: 'closed', level: 'info', title: 'الدورة مقفولة', body: 'كل الأرقام مثبتة على يوم الإقفال.' });
      return out;
    }

    /* إدخال النهارده */
    var t = todayISO();
    var hasToday = (cy.daily || []).some(function (e) { return e.date === t; });
    if (!hasToday && c.day >= 1) {
      out.push({ k: 'noEntry', level: 'info', title: 'لسه مسجلتش النهارده', body: 'يوم ' + c.day + ' من غير نافق ولا علف مسجل.' });
    }

    /* النفوق اليومي */
    var last = (cy.daily || []).filter(function (e) { return e.date <= t; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).pop();
    if (last && c.chicks > 0) {
      var dd = num(last.dead) + num(last.cull);
      var dp = dd / c.chicks * 100;
      if (dp > num(std.dailyMortWarn) * 2) {
        out.push({ k: 'mortDay', level: 'danger', title: 'نفوق يوم عالي', body: fmtNum(dp, 2) + '% في يوم واحد (' + fmtInt(dd) + ' طير). الطبيعي تحت ' + fmtNum(std.dailyMortWarn, 2) + '%.' });
      } else if (dp > num(std.dailyMortWarn)) {
        out.push({ k: 'mortDay', level: 'warn', title: 'نفوق فوق الطبيعي', body: fmtNum(dp, 2) + '% في يوم واحد (' + fmtInt(dd) + ' طير).' });
      }
    }

    /* النفوق التراكمي */
    if (c.mortVsTarget > 1) {
      out.push({ k: 'mortCum', level: 'danger', title: 'النفوق التراكمي فوق المسموح', body: fmtNum(c.mortPct, 2) + '% مقابل ' + fmtNum(c.mortTarget, 2) + '% لليوم ' + c.day + '.' });
    } else if (c.mortVsTarget > 0) {
      out.push({ k: 'mortCum', level: 'warn', title: 'النفوق قرب الحد', body: fmtNum(c.mortPct, 2) + '% مقابل ' + fmtNum(c.mortTarget, 2) + '% لليوم ' + c.day + '.' });
    }

    /* التحويل */
    if (c.fcrVsStd !== null && c.fcrVsStd > 6) {
      out.push({ k: 'fcr', level: 'warn', title: 'التحويل بيسوء', body: 'FCR ' + fmtNum(c.fcr, 3) + ' مقابل ' + fmtNum(c.stdFcr, 3) + ' للمعيار (+' + fmtNum(c.fcrVsStd, 1) + '%).' });
    }

    /* الوزن أعلى من المعيار بكتير: غالباً الوزنة اتكتبت غلط (وزن الطير مكان الوزن الكلي) */
    if (c.wVsStd !== null && c.wVsStd > 25) {
      out.push({ k: 'weightHigh', level: 'warn', title: 'الوزن أعلى من المعيار بكتير', body: fmtNum(c.liveAvgWeight, 3) + ' كجم مقابل ' + fmtNum(c.stdWeight, 3) + ' للمعيار (+' + fmtNum(c.wVsStd, 0) + '%). راجع عدد الطيور الموزونة والوزن الكلي.' });
    }

    /* الوزن */
    if (c.wVsStd !== null && c.wVsStd < -7) {
      out.push({ k: 'weight', level: 'warn', title: 'الوزن تحت المعيار', body: fmtNum(c.liveAvgWeight, 3) + ' كجم مقابل ' + fmtNum(c.stdWeight, 3) + ' كجم في اليوم ' + c.day + '.' });
    }

    /* بيانات العلف ناقصة */
    if (c.day > 3 && !c.feedComplete) {
      out.push({ k: 'feedData', level: 'info', title: 'بيانات العلف ناقصة', body: 'المسجل ' + fmtNum(c.feedPerBird, 2) + ' كجم للطير والمعيار ' + fmtNum(c.stdCumFeed, 2) + ' كجم. FCR والكفاءة مخفيين لحد ما تسجل العلف كله.' });
    }

    /* التحصينات: تنبيه واحد مجمّع بدل سطر لكل تحصين */
    var done = cy.vaccinesDone || {};
    var lateV = [], dueV = [];
    (std.vaccines || []).forEach(function (v, i) {
      var key = 'v' + i;
      if (done[key]) return;
      var late = c.day - v.day;
      if (late > 2) lateV.push(v.name + ' (يوم ' + v.day + ')');
      else if (late >= 0) dueV.push(v.name + ' (يوم ' + v.day + ')');
    });
    function brief(list) {
      return list.slice(0, 3).join('، ') + (list.length > 3 ? ' و' + (list.length - 3) + ' تاني' : '');
    }
    if (lateV.length) {
      out.push({
        k: 'vacLate', level: lateV.length > 2 ? 'danger' : 'warn',
        title: lateV.length === 1 ? 'تحصين متأخر' : lateV.length + ' تحصينات متأخرة',
        body: brief(lateV) + '. علّمهم من صفحة التحصينات.'
      });
    }
    if (dueV.length) {
      out.push({ k: 'vacDue', level: 'info', title: dueV.length === 1 ? 'تحصين مستحق النهارده' : 'تحصينات مستحقة النهارده', body: brief(dueV) + '.' });
    }

    /* البيع */
    var saleAge = c.target || num(std.saleAge) || 35;
    if (c.day >= saleAge) {
      out.push({ k: 'sale', level: 'warn', title: 'العمر وصل للبيع', body: 'يوم ' + c.day + ' والهدف ' + saleAge + ' يوم. الوزن ' + fmtNum(c.avgWeight, 3) + ' كجم.' });
    } else if (c.liveAvgWeight && c.liveAvgWeight >= num(std.saleWeight)) {
      out.push({ k: 'sale', level: 'warn', title: 'الوزن وصل للبيع', body: fmtNum(c.liveAvgWeight, 3) + ' كجم والهدف ' + fmtNum(std.saleWeight, 2) + ' كجم.' });
    }

    /* مخزون العلف */
    if (c.boughtKg > 0 && c.day > 0) {
      var perDay = c.feed.total / Math.max(1, c.day);
      var days = perDay > 0 ? c.stockTotal / perDay : 0;
      if (days < num(std.feedWarnDays)) {
        out.push({ k: 'stock', level: 'warn', title: 'مخزون العلف قليل', body: 'فاضل ' + fmtInt(c.stockTotal) + ' كجم، يكفي ' + fmtNum(days, 1) + ' يوم بمعدل الاستهلاك.' });
      }
    } else if (c.day > 3 && c.boughtKg === 0) {
      out.push({ k: 'stock', level: 'info', title: 'مفيش توريد علف مسجل', body: 'سجل شكاير العلف عشان المخزون والتكلفة يبقوا صح.' });
    }

    /* حرارة */
    var t2 = (cy.daily || []).filter(function (e) { return e.date <= t && num(e.temp) > 0; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).pop();
    if (t2) {
      var temp = num(t2.temp);
      if (temp > 34 || temp < 18) {
        out.push({ k: 'temp', level: 'warn', title: 'حرارة العنبر برة النطاق', body: fmtNum(temp, 1) + '° في آخر تسجيل.' });
      }
    }

    /* أرقام مش منطقية */
    if (c.liveBirds <= 0 && !c.closed && c.chicks > 0) {
      out.push({ k: 'logic', level: 'danger', title: 'الطيور الحية صفر', body: 'النافق والمباع أكبر من عدد الكتاكيت. راجع الأرقام.' });
    }
    if (c.saleAvgWeight) {
      var stdAtSale = stdRow(std, Math.max(1, c.day));
      if (stdAtSale.w > 0 && c.saleAvgWeight > stdAtSale.w / 1000 * 1.5) {
        out.push({ k: 'saleW', level: 'warn', title: 'متوسط وزن البيع مش منطقي', body: fmtNum(c.saleAvgWeight, 3) + ' كجم والطبيعي في اليوم ' + c.day + ' حوالي ' + fmtNum(stdAtSale.w / 1000, 3) + ' كجم. راجع الوزن المسجل.' });
      }
    }

    /* مياه مقابل علف */
    if (c.water > 0 && c.feed.total > 0) {
      var ratio = c.water / c.feed.total;
      if (ratio < 1.5 || ratio > 2.4) {
        out.push({ k: 'water', level: 'info', title: 'نسبة المياه للعلف غريبة', body: fmtNum(ratio, 2) + ' لتر لكل كيلو علف. المعتاد ١٫٦–٢٫٢.' });
      }
    }

    return out;
  }

  BR.calc = {
    CURVE: CURVE, DEFAULTS: DEFAULTS, stdDefaults: stdDefaults,
    num: num, r2: r2, r1: r1,
    parseISO: parseISO, toISO: toISO, todayISO: todayISO, addDays: addDays,
    dayIndex: dayIndex, dayNo: dayNo,
    stdRow: stdRow, phaseOf: phaseOf, phaseName: phaseName, mortTarget: mortTarget,
    computeCycle: computeCycle,
    fmtInt: fmtInt, fmtNum: fmtNum, fmtMoney: fmtMoney, fmtDate: fmtDate
  };
})(typeof window !== 'undefined' ? window : globalThis);
