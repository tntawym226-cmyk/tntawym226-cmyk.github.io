/* مزرعة (MAZRAA) — controls: tabs, sheets, taps, boot. */
(function () {
  var F = window.Farm, UI = window.FarmUI, D = window.FARM_DATA, A = window.FARM_ART;
  var $ = UI.$, T = UI.T, N = UI.N;
  var S = function () { return F.state(); };
  var DEMO = /[?&]shot/.test(location.search);
  var sheetEl, sheetOpen = false, lastFocus = null;

  /* ---------------- sheet ---------------- */
  function openSheet(title, body, foot) {
    sheetEl = sheetEl || $("sheet");
    $("sheetTitle").textContent = title;
    $("sheetBody").innerHTML = body;
    $("sheetFoot").innerHTML = foot || "";
    lastFocus = document.activeElement;
    sheetEl.hidden = false;
    requestAnimationFrame(function () { sheetEl.classList.add("is-in"); });
    sheetOpen = true;
    var x = sheetEl.querySelector(".sheet-x");
    if (x) x.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheetEl || !sheetOpen) return;
    sheetOpen = false;
    sheetEl.classList.remove("is-in");
    setTimeout(function () {
      if (!sheetOpen) { sheetEl.hidden = true; $("sheetBody").innerHTML = ""; $("sheetFoot").innerHTML = ""; }
    }, 240);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function kv(k, v, cls) { return '<div class="kv"><span' + (cls ? ' class="' + cls + '"' : "") + ">" + k + "</span><b>" + v + "</b></div>"; }

  /* ---------------- seed sheet ---------------- */
  function openSeeds(i) {
    var s = S();
    var p = s.plots[i];
    var rows = D.CROPS.map(function (c) {
      var locked = c.lvl > s.level;
      var poor = s.coins < c.seed;
      var rev = c.yield * F.priceOf(c.id);
      var profit = rev - c.seed;
      return '<button class="seed-row' + (locked || poor ? " is-poor" : "") + '" type="button" data-plant="' + c.id + '" data-plot="' + i + '"' +
        (locked || poor ? " disabled" : "") + ">" +
        '<span class="seed-ic">' + A.itemArt(c.id) + "</span>" +
        '<span class="seed-txt"><span class="seed-n">' + (F.lang() === "en" ? c.en : c.ar) + "</span>" +
        '<span class="seed-d">' + F.fmt(c.grow * F.MIN) + " · " + T("revenue") + " " + N(rev) +
        ' · <span class="good">+' + N(profit) + "</span></span></span>" +
        (locked
          ? '<span class="seed-cost">' + A.icon("lock") + " " + T("unlockAt") + " " + N(c.lvl) + "</span>"
          : '<span class="seed-cost"><span class="coin-dot"></span>' + N(c.seed) + "</span>") +
        "</button>";
    }).join("");
    openSheet(T("pickSeed") + " · " + T("plotN") + " " + N(i + 1), rows,
      '<button class="btn btn-ghost" type="button" data-close="1">' + T("close") + "</button>");
  }

  /* ---------------- plot sheet ---------------- */
  function openPlot(i) {
    var s = S(), p = s.plots[i], c = F.cropOf(p);
    if (!p.u) {
      var cost = D.LAND_COST[i];
      var canL = F.canUnlockPlot(i);
      openSheet(T("addPlot") + " " + N(i + 1),
        kv(T("land"), T("statPlots") + " " + N(i + 1)) +
        kv(T("price"), N(cost) + " " + T("coins")) +
        (canL ? "" : kv(T("unlockAt"), T("level") + " " + N(D.LAND_LVL[i]))),
        canL
          ? '<button class="btn btn-green" type="button" data-buy-plot="' + i + '"' + (s.coins >= cost ? "" : " disabled") + ">" + T("buy") + " · " + N(cost) + "</button>"
          : '<button class="btn btn-ghost" type="button" data-close="1">' + T("close") + "</button>");
      return;
    }
    if (!c) { openSeeds(i); return; }
    if (F.isRipe(p)) {
      var perfect = p.dried === 0;
      var qty = F.harvestQty(p);
      openSheet((F.lang() === "en" ? c.en : c.ar),
        kv(T("ready"), N(qty) + " " + D.itemName(c.id, F.lang())) +
        kv(T("price"), N(F.priceOf(c.id)) + " " + T("coins")) +
        (perfect ? kv(T("perfect"), "+1") : ""),
        '<button class="btn btn-green" type="button" data-harvest="' + i + '">' + T("harvest") + "</button>");
      return;
    }
    if (p.dead) {
      openSheet(T("dead"),
        '<p class="sheet-lead">' + T("pullAsk") + "</p>",
        '<button class="btn btn-danger" type="button" data-pull="' + i + '">' + T("yes") + "</button>" +
        '<button class="btn btn-ghost" type="button" data-close="1">' + T("no") + "</button>");
      return;
    }
    var dry = F.isDry(p);
    openSheet((F.lang() === "en" ? c.en : c.ar),
      kv(T("growing"), N(Math.round(F.progress(p) * 100)) + "٪") +
      kv(T("clock"), F.fmt(F.timeLeft(p))) +
      kv(T("water"), dry ? T("thirsty") : N(Math.round((p.water / F.waterCap(p)) * 100)) + "٪"),
      '<button class="btn btn-main" type="button" data-water="' + i + '">' + T("water") + "</button>" +
      '<button class="btn btn-ghost" type="button" data-pull="' + i + '">' + T("pull") + "</button>");
  }

  /* ---------------- sell sheet ---------------- */
  function openSell(item) {
    var s = S();
    var have = s.barn[item] || 0;
    if (!have) return;
    var qty = 1;
    function body() {
      return '<div class="sheet-lead">' + D.itemName(item, F.lang()) + "</div>" +
        '<div class="qty"><button class="qty-btn" type="button" data-q="-1" aria-label="-">−</button>' +
        '<span class="qty-v" id="sellQty">' + N(qty) + "</span>" +
        '<button class="qty-btn" type="button" data-q="1" aria-label="+">+</button></div>' +
        kv(T("price"), N(F.priceOf(item)) + " " + T("coins")) +
        kv(T("total"), N(qty * F.priceOf(item)) + " " + T("coins")) +
        kv(T("inBarn"), N(have));
    }
    function paint() {
      $("sheetBody").innerHTML = body();
      $("sheetFoot").innerHTML =
        '<button class="btn btn-green" type="button" data-do-sell="' + item + '">' + T("sell") + " · " + N(qty * F.priceOf(item)) + "</button>" +
        (have > 1 ? '<button class="btn btn-ghost" type="button" data-do-sell-all="' + item + '">' + T("sellAll") + " · " + N(have * F.priceOf(item)) + "</button>" : "");
    }
    paint();
    openSheet(T("sell"), body(), "");
    paint();
    /* the qty buttons are delegated in the sheet click handler */
    sheetEl.dataset.qty = "1";
    sheetEl.dataset.item = item;
  }

  /* ---------------- order card ---------------- */
  function openOrder(orderId) {
    var s = S();
    var o = s.orders.filter(function (x) { return x.id === orderId; })[0];
    if (!o) return;
    var rows = o.wants.map(function (w) {
      var have = s.barn[w.item] || 0;
      var ok = have >= w.n;
      return '<div class="seed-row" style="cursor:default">' +
        '<span class="seed-ic">' + A.itemArt(w.item) + "</span>" +
        '<span class="seed-txt"><span class="seed-n">' + D.itemName(w.item, F.lang()) + "</span>" +
        '<span class="seed-d">' + T("have") + " " + N(Math.min(have, w.n)) + " " + T("of") + " " + N(w.n) +
        (ok ? ' · <span class="good">' + T("ready") + "</span>" : ' · <span class="short">' + T("shortOf") + " " + N(w.n - have) + "</span>") + "</span></span>" +
        "</div>";
    }).join("");
    var ready = F.orderReady(o);
    openSheet(T("orders"),
      rows +
      kv(T("reward"), N(o.coins) + " " + T("coins") + " · " + N(o.xp) + " " + T("xp"), "kv-head"),
      ready
        ? '<button class="btn btn-green" type="button" data-deliver="' + o.id + '">' + T("deliver") + " · " + N(o.coins) + "</button>"
        : '<button class="btn btn-ghost" type="button" data-close="1">' + T("close") + "</button>");
  }

  /* ---------------- welcome / intro / level / help ---------------- */
  function openWelcome(report) {
    var bits = [];
    if (report.ripened) bits.push(kv(T("grew"), N(report.ripened)));
    if (report.dried) bits.push(kv(T("dry"), N(report.dried)));
    if (report.died) bits.push(kv(T("died"), N(report.died)));
    if (report.products) bits.push(kv(T("products"), N(report.products)));
    if (!bits.length) return false;
    openSheet(T("welcome"), '<p class="sheet-lead">' + T("welcomeBody") + "</p>" + bits.join(""),
      '<button class="btn btn-main" type="button" data-close="1">' + T("ok") + "</button>");
    return true;
  }

  function openIntro() {
    var s = S();
    openSheet(T("introTitle"),
      '<ul class="help-list">' +
      "<li>" + T("intro1") + "</li>" +
      "<li>" + T("intro2") + "</li>" +
      "<li>" + T("intro3") + "</li>" +
      "<li>" + T("intro4") + "</li></ul>" +
      '<div class="stats">' +
      '<div class="stat"><b>' + N(s.coins) + "</b><span>" + T("coins") + "</span></div>" +
      '<div class="stat"><b>' + N(s.level) + "</b><span>" + T("level") + "</span></div>" +
      '<div class="stat"><b>' + N(F.barnCap()) + "</b><span>" + T("barn") + "</span></div>" +
      "</div>",
      '<button class="btn btn-main" type="button" data-close="1">' + T("next") + "</button>");
    s.seen.play = 1;
    F.save();
  }

  function openLevelUp(to) {
    var crops = D.CROPS.filter(function (c) { return c.lvl === to; });
    var animals = D.ANIMALS.filter(function (a) { return a.lvl === to; });
    var land = [];
    D.LAND_LVL.forEach(function (lv, i) { if (lv === to) land.push(i + 1); });
    var rows = [];
    if (crops.length) rows.push(kv(T("pickSeed"), crops.map(function (c) { return F.lang() === "en" ? c.en : c.ar; }).join(" · ")));
    if (animals.length) rows.push(kv(T("animalsUp"), animals.map(function (a) { return F.lang() === "en" ? a.en : a.ar; }).join(" · ")));
    if (land.length) rows.push(kv(T("land"), T("plotN") + " " + land.map(function (n) { return N(n); }).join(" · ")));
    openSheet(T("levelUp") + " " + N(to),
      '<div class="stats"><div class="stat"><b>' + N(to) + "</b><span>" + T("level") + "</span></div></div>" + rows.join(""),
      '<button class="btn btn-main" type="button" data-close="1">' + T("ok") + "</button>");
  }

  function openQuests() {
    openSheet(T("quests"), UI.questRows(),
      '<button class="btn btn-ghost" type="button" data-close="1">' + T("close") + "</button>");
  }

  function openHelp() {
    var s = S();
    openSheet(T("help"),
      '<ul class="help-list">' +
      "<li>" + T("intro1") + "</li>" +
      "<li>" + T("intro2") + "</li>" +
      "<li>" + T("intro3") + "</li>" +
      "<li>" + T("intro4") + "</li></ul>" +
      '<div class="stats">' +
      '<div class="stat"><b>' + N(s.stats.harvests) + "</b><span>" + T("statHarvest") + "</span></div>" +
      '<div class="stat"><b>' + N(s.stats.earned) + "</b><span>" + T("statEarned") + "</span></div>" +
      '<div class="stat"><b>' + N(s.plots.filter(function (p) { return p.u; }).length) + "</b><span>" + T("statPlots") + "</span></div>" +
      "</div>",
      '<button class="btn btn-ghost" type="button" data-reset="1">' + T("reset") + "</button>" +
      '<button class="btn btn-main" type="button" data-close="1">' + T("ok") + "</button>");
  }

  /* ---------------- tabs ---------------- */
  function showTab(name) {
    document.getElementById("app").dataset.tab = name;
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (b) {
      b.classList.toggle("is-on", b.dataset.tab === name);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".view"), function (v) {
      var on = v.dataset.view === name;
      v.classList.toggle("is-on", on);
      v.hidden = !on;
    });
    $("views").scrollTop = 0;
    if (name === "animals") UI.paintAnimals();
    if (name === "barn") UI.paintBarn();
    if (name === "market") UI.paintMarket();
    if (name === "shop") UI.paintShop();
    if (name === "field") UI.paintField(true);
  }

  /* ---------------- actions with feedback ---------------- */
  function doPlant(i, cropId) {
    var r = F.plant(i, cropId);
    if (!r.ok) {
      UI.SFX.bad();
      UI.toast(r.why === "coins" ? T("notEnough") : r.why === "level" ? T("needLevel") : T("barnFull"));
      return;
    }
    UI.SFX.plant();
    closeSheet();
    UI.renderAll(false);
    UI.floatAt(document.querySelector('.plot[data-i="' + i + '"]'), "−" + N(r.crop.seed), "is-bad");
  }

  function doWater(i) {
    var r = F.water(i);
    if (r.ok) {
      UI.SFX.water();
      closeSheet();
      UI.paintField(true);
      UI.floatAt(document.querySelector('.plot[data-i="' + i + '"]'), "+" + T("water"));
    }
  }

  function doHarvest(i) {
    var r = F.harvest(i);
    if (!r.ok) {
      UI.SFX.bad();
      UI.toast(r.why === "barn" ? T("barnFull") : T("growing"));
      return;
    }
    UI.SFX.harvest();
    closeSheet();
    UI.renderAll(false);
    var node = document.querySelector('.plot[data-i="' + i + '"]');
    UI.floatAt(node, "+" + N(r.qty), "");
    UI.floatAt(node, "+" + N(r.xp) + " " + T("xp"), "is-xp");
  }

  function doPull(i) {
    var r = F.pull(i);
    if (r.ok) {
      UI.SFX.tap();
      closeSheet();
      UI.renderAll(false);
      UI.toast(T("pull") + " · +" + N(r.back));
    }
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    $("tabs").addEventListener("click", function (e) {
      var b = e.target.closest(".tab");
      if (!b) return;
      UI.SFX.tap();
      showTab(b.dataset.tab);
    });

    $("field").addEventListener("click", function (e) {
      var b = e.target.closest(".plot");
      if (!b) return;
      var i = +b.dataset.i, p = S().plots[i];
      if (!p.u) { openPlot(i); return; }
      if (!p.crop) { openSeeds(i); return; }
      if (F.isRipe(p)) { doHarvest(i); return; }
      if (p.dead) { openPlot(i); return; }
      if (F.isDry(p)) { doWater(i); return; }
      openPlot(i);
    });

    $("orders").addEventListener("click", function (e) {
      var b = e.target.closest("[data-order]");
      if (!b) return;
      UI.SFX.tap();
      openOrder(b.dataset.order);
    });

    $("pens").addEventListener("click", function (e) {
      if (e.target.closest("[data-go-shop]")) { UI.SFX.tap(); showTab("shop"); return; }
      var b = e.target.closest("[data-animal]");
      if (!b) return;
      var id = b.dataset.animal;
      var a = S().animals.filter(function (x) { return x.id === id; })[0];
      if (!a) return;
      if (a.product > 0) {
        var r = F.collect(id);
        if (!r.ok) { UI.toast(r.why === "barn" ? T("barnFull") : T("empty")); return; }
        UI.SFX.harvest();
        UI.renderAll(false);
        var pen = document.querySelector('.pen[data-animal="' + id + '"]');
        UI.floatAt(pen, "+" + N(r.qty), "");
      } else if (a.hunger <= 0) {
        var f = F.feed(id);
        if (!f.ok) { UI.SFX.bad(); UI.toast(T("noFodder")); return; }
        UI.SFX.plant();
        UI.renderAll(false);
        UI.floatAt(document.querySelector('.pen[data-animal="' + id + '"]'), "+" + T("fed"), "is-xp");
      }
    });

    $("barn").addEventListener("click", function (e) {
      var b = e.target.closest("[data-item]");
      if (!b) return;
      openSell(b.dataset.item);
    });

    $("market").addEventListener("click", function (e) {
      var b = e.target.closest("[data-sell]");
      if (!b) return;
      openSell(b.dataset.sell);
    });

    $("shop").addEventListener("click", function (e) {
      var b = e.target.closest("[data-buy-animal],[data-buy-plot],[data-buy-barn]");
      if (!b || b.disabled) return;
      var r;
      if (b.dataset.buyAnimal) r = F.buyAnimal(b.dataset.buyAnimal);
      else if (b.dataset.buyPlot) r = F.buyPlot(+b.dataset.buyPlot);
      else r = F.buyBarn();
      if (!r.ok) {
        UI.SFX.bad();
        UI.toast(r.why === "coins" ? T("notEnough") : r.why === "level" ? T("needLevel") + " " + N(r.need) : T("bought"));
        return;
      }
      UI.SFX.coin();
      UI.renderAll(false);
      UI.toast(T("bought"));
    });

    $("questCard").addEventListener("click", function () { UI.SFX.tap(); openQuests(); });

    $("fieldActs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.dataset.act === "harvestAll") {
        var got = F.harvestAll();
        if (!got.length) { UI.SFX.bad(); UI.toast(T("barnFull")); return; }
        UI.SFX.harvest();
        UI.renderAll(false);
        var n = got.reduce(function (a, r) { return a + r.qty; }, 0);
        UI.toast(T("harvestAll") + " · +" + N(n));
      } else {
        var w = F.waterAll();
        if (!w) return;
        UI.SFX.water();
        UI.paintField(true);
        UI.toast(T("waterAll") + " · " + N(w));
      }
    });

    $("helpBtn").addEventListener("click", function () { UI.SFX.tap(); openHelp(); });
    $("langBtn").addEventListener("click", function () {
      F.setLang(F.lang() === "ar" ? "en" : "ar");
      UI.applyLang();
      UI.renderAll(false);
      showTab(document.getElementById("app").dataset.tab);
    });
    $("soundBtn").addEventListener("click", function () {
      S().muted = !S().muted;
      document.body.classList.toggle("is-muted", S().muted);
      $("soundBtn").setAttribute("aria-pressed", S().muted ? "false" : "true");
      F.save();
      if (!S().muted) UI.SFX.tap();
    });

    /* sheet delegation */
    $("sheet").addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest("[data-close]")) { UI.SFX.tap(); closeSheet(); return; }
      var plant = t.closest("[data-plant]");
      if (plant) { doPlant(+plant.dataset.plot, plant.dataset.plant); return; }
      var water = t.closest("[data-water]");
      if (water) { doWater(+water.dataset.water); return; }
      var harv = t.closest("[data-harvest]");
      if (harv) { doHarvest(+harv.dataset.harvest); return; }
      var pull = t.closest("[data-pull]");
      if (pull) { doPull(+pull.dataset.pull); return; }
      var bp = t.closest("[data-buy-plot]");
      if (bp) {
        var r = F.buyPlot(+bp.dataset.buyPlot);
        if (!r.ok) { UI.SFX.bad(); UI.toast(r.why === "coins" ? T("notEnough") : T("needLevel") + " " + N(r.need)); return; }
        UI.SFX.coin(); closeSheet(); UI.renderAll(false); UI.toast(T("bought")); return;
      }
      var del = t.closest("[data-deliver]");
      if (del) {
        var rd = F.deliver(del.dataset.deliver);
        if (!rd.ok) { UI.SFX.bad(); return; }
        UI.SFX.coin();
        closeSheet();
        UI.renderAll(false);
        UI.toast("+" + N(rd.coins) + " " + T("coins") + " · +" + N(rd.xp) + " " + T("xp"));
        return;
      }
      var reset = t.closest("[data-reset]");
      if (reset) {
        openSheet(T("reset"), '<p class="sheet-lead">' + T("resetAsk") + "</p>",
          '<button class="btn btn-danger" type="button" data-reset-yes="1">' + T("reset") + "</button>" +
          '<button class="btn btn-ghost" type="button" data-close="1">' + T("no") + "</button>");
        return;
      }
      var yes = t.closest("[data-reset-yes]");
      if (yes) {
        F.reset();
        closeSheet();
        UI.renderAll(true);
        showTab("field");
        return;
      }
      var q = t.closest("[data-q]");
      if (q) {
        var item = sheetEl.dataset.item;
        var have = S().barn[item] || 0;
        var qv = Math.max(1, Math.min(have, (+sheetEl.dataset.qty || 1) + (+q.dataset.q)));
        sheetEl.dataset.qty = qv;
        var v = $("sellQty");
        if (v) v.textContent = N(qv);
        var sellBtn = $("sheetFoot").querySelector("[data-do-sell]");
        if (sellBtn) sellBtn.textContent = T("sell") + " · " + N(qv * F.priceOf(item));
        var totalKv = $("sheetBody").querySelectorAll(".kv b");
        if (totalKv.length) totalKv[totalKv.length - 1].textContent = N(qv * F.priceOf(item)) + " " + T("coins");
        UI.SFX.tap();
        return;
      }
      var ds = t.closest("[data-do-sell]");
      if (ds) {
        var qty = +sheetEl.dataset.qty || 1;
        var rr = F.sell(ds.dataset.doSell, qty);
        if (rr.ok) {
          UI.SFX.coin();
          closeSheet();
          UI.renderAll(false);
          UI.toast("+" + N(rr.total) + " " + T("coins"));
        }
        return;
      }
      var dsa = t.closest("[data-do-sell-all]");
      if (dsa) {
        var ra = F.sellAll(dsa.dataset.do_sell_all || dsa.getAttribute("data-do-sell-all"));
        if (ra.ok) {
          UI.SFX.coin();
          closeSheet();
          UI.renderAll(false);
          UI.toast("+" + N(ra.total) + " " + T("coins"));
        }
        return;
      }
    });
    $("sheet").addEventListener("click", function (e) {
      if (e.target.classList.contains("sheet-bg")) closeSheet();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeSheet();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) F.save();
      else { var rep = F.advanceAll(); UI.renderAll(false); }
    });
    window.addEventListener("pagehide", function () { F.save(); });
    var rz = null;
    window.addEventListener("resize", function () {
      clearTimeout(rz);
      rz = setTimeout(function () { UI.paintScene(true); }, 180);
    });

    F.on(function (name, detail) {
      if (name === "level") { UI.SFX.level(); setTimeout(function () { openLevelUp(detail.to); }, 380); return; }
      if (name === "quest") {
        UI.SFX.quest();
        var sum = detail.done.reduce(function (a, d) { return { c: a.c + d.coins, x: a.x + d.xp }; }, { c: 0, x: 0 });
        UI.toast(T("questDone") + " · +" + N(sum.c) + " " + T("coins") + " · +" + N(sum.x) + " " + T("xp"));
        UI.paintQuest();
      }
    });
  }

  /* ---------------- demo state for screenshots ---------------- */
  function seedDemo() {
    var s = S(), now = F.now(), MIN = F.MIN;
    function put(i, crop, ratio, opts) {
      var p = s.plots[i], c = D.crop(crop), need = c.grow * MIN;
      p.u = true;
      p.crop = crop;
      p.plantedAt = now - need * ratio;
      p.lastAt = now - 1000;
      p.growth = need * ratio;
      p.water = (opts && opts.dry) ? 0 : F.waterCap(p) * (opts && opts.wet ? 1 : 0.5);
      p.drySince = (opts && opts.dry) ? now - (opts.wilt ? F.witherMs(p) * opts.wilt : 60000) : 0;
      p.dried = (opts && opts.dry) ? 1 : 0;
      p.dead = !!(opts && opts.dead);
      p.born = p.plantedAt;
    }
    s.coins = 1480;
    s.xp = 760;
    s.level = D.levelFor(s.xp);
    s.barnIdx = 1;
    for (var i = 0; i < s.plots.length; i++) s.plots[i].u = i < 12;
    put(0, "wheat", 1);
    put(1, "tomato", 0.62);
    put(2, "cucumber", 0.35, { dry: true, wilt: 0.78 });
    put(3, "pepper", 1);
    put(4, "berseem", 0.9);
    put(6, "potato", 0.5);
    put(7, "corn", 0.78);
    put(8, "strawberry", 1);
    put(10, "eggplant", 0.44);
    s.plots[5].crop = null;
    s.plots[9].crop = null;
    s.plots[11].crop = null;
    s.barn = { wheat: 12, tomato: 9, berseem: 7, egg: 5, milk: 2, corn: 4 };
    s.animals = [
      { id: "d1", type: "chicken", hunger: 12 * MIN, work: 0, product: 1, lastAt: now },
      { id: "d2", type: "chicken", hunger: 9 * MIN, work: 4 * MIN, product: 0, lastAt: now },
      { id: "d3", type: "cow", hunger: 0, work: 0, product: 0, lastAt: now },
      { id: "d4", type: "duck", hunger: 20 * MIN, work: 6 * MIN, product: 0, lastAt: now }
    ];
    s.orders = [
      D.makeOrder("shot1", F.marketDay(), s.level),
      D.makeOrder("shot2", F.marketDay(), s.level),
      D.makeOrder("shot3", F.marketDay(), s.level)
    ];
    s.stats.dayCrops = ["wheat"];
    s.stats.peakCoins = 1480;
    s.stats.handed = { egg: 3 };
    s.q = { i: 11, done: D.QUESTS.slice(0, 11).map(function (q) { return q.id; }) };
    s.seen.play = 1;
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var brand = window.MAZRAA;
    if (brand) {
      $("brandLogo").innerHTML = brand.logo;
      $("brandName").textContent = brand.name.ar;
    }
    $("icCoin").innerHTML = A.rawIcon("coin");
    $("icBarn").innerHTML = A.icon("barn");
    Array.prototype.forEach.call(document.querySelectorAll(".tab-ic"), function (el) {
      el.innerHTML = A.icon(el.dataset.ic);
    });
    var report = F.start();
    if (DEMO) { F.setReadOnly(true); seedDemo(); document.documentElement.dataset.shot = "1"; }
    document.body.classList.toggle("is-muted", S().muted);
    $("soundBtn").setAttribute("aria-pressed", S().muted ? "false" : "true");
    UI.applyLang();
    wire();
    UI.renderAll(true);
    showTab("field");
    requestAnimationFrame(function () { UI.paintScene(true); });
    if (DEMO) { setInterval(function () { UI.tick(); }, 1000); return; }
    if (report && report.quests && report.quests.length) {
      var qsum = report.quests.reduce(function (a, d) { return { c: a.c + d.coins, x: a.x + d.xp }; }, { c: 0, x: 0 });
      setTimeout(function () {
        UI.SFX.quest();
        UI.toast(N(report.quests.length) + " " + T("questsDone") + " · +" + N(qsum.c) + " " + T("coins") + " · +" + N(qsum.x) + " " + T("xp"));
      }, 1100);
    }
    if (!S().seen.play) setTimeout(openIntro, 300);
    else if (report && (report.ripened || report.dried || report.died || report.products)) {
      setTimeout(function () { openWelcome(report); }, 400);
    }
    setInterval(function () { UI.tick(); }, 1000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* test hooks */
  window.__farm = {
    tab: showTab, sheet: function (t, b, f) { openSheet(t, b, f); }, close: closeSheet,
    seeds: openSeeds, plot: openPlot, sell: openSell, help: openHelp, seedDemo: seedDemo, order: openOrder,
    quests: openQuests
  };
})();
