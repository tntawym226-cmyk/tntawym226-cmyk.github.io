/* مزرعة (MAZRAA) — drawing the farm. No game rules live here. */
window.FarmUI = (function () {
  var A = window.FARM_ART;
  var F = window.Farm;
  var D = window.FARM_DATA;

  var $ = function (id) { return document.getElementById(id); };
  var state = function () { return F.state(); };
  var T = function (k) { return F.t(k); };
  var N = function (n) { return F.num(n); };

  var plotNodes = [];
  var plotSig = [];
  var animalSig = [];

  /* ---------------- sound ---------------- */
  var actx = null;
  function beep(freq, dur, type, vol) {
    if (state().muted) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      if (!actx) actx = new C();
      if (actx.state === "suspended") actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.value = vol || 0.05;
      o.connect(g); g.connect(actx.destination);
      var t0 = actx.currentTime;
      g.gain.setValueAtTime(g.gain.value, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  var SFX = {
    tap: function () { beep(440, 0.05, "sine", 0.03); },
    plant: function () { beep(300, 0.11, "triangle", 0.055); },
    water: function () { beep(560, 0.12, "sine", 0.045); setTimeout(function () { beep(700, 0.1, "sine", 0.035); }, 60); },
    harvest: function () { beep(620, 0.1, "triangle", 0.06); setTimeout(function () { beep(880, 0.14, "triangle", 0.05); }, 70); },
    coin: function () { beep(880, 0.07, "square", 0.035); setTimeout(function () { beep(1180, 0.1, "square", 0.03); }, 60); },
    bad: function () { beep(150, 0.22, "sawtooth", 0.045); },
    level: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.18, "triangle", 0.055); }, i * 100); }); },
    quest: function () { [740, 988].forEach(function (f, i) { setTimeout(function () { beep(f, 0.13, "triangle", 0.05); }, i * 90); }); }
  };

  /* ---------------- toast + floats ---------------- */
  var toastEl, toastT = null;
  function toast(msg) {
    toastEl = toastEl || $("toast");
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 1900);
  }
  function floatAt(node, text, cls) {
    if (!node) return;
    var r = node.getBoundingClientRect();
    var el = document.createElement("span");
    el.className = "float " + (cls || "");
    el.textContent = text;
    el.style.left = (r.left + r.width / 2) + "px";
    el.style.top = (r.top + r.height * 0.42) + "px";
    $("floats").appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1200);
  }

  /* ---------------- i18n ---------------- */
  function applyLang() {
    var l = F.lang();
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
      var k = el.getAttribute("data-i18n");
      el.textContent = T(k);
    });
    $("langBtn").querySelector("span").textContent = l === "ar" ? "EN" : "ع";
    $("farmYard").setAttribute("aria-label", T("farmyard"));
    $("field").setAttribute("aria-label", T("farmField"));
    var help = $("helpBtn");
    if (help) help.setAttribute("aria-label", T("help"));
  }

  /* ---------------- scene ---------------- */
  function paintScene(force) {
    var scene = $("scene");
    var h = new Date().getHours() + new Date().getMinutes() / 60;
    var part = "day";
    if (h < 5 || h >= 20) part = "night";
    else if (h < 7.5) part = "dawn";
    else if (h >= 17) part = "dusk";
    if (document.documentElement.dataset.shot) { part = "day"; h = 10.4; }
    if (scene.className !== "scene time-" + part) scene.className = "scene time-" + part;
    if (document.getElementById("app").dataset.tab === "field") return;
    var w = Math.round(scene.clientWidth), hh = Math.round(scene.clientHeight);
    var key = w + "x" + hh + "|" + Math.round(h * 4) + "|" + part;
    if (force || scene.dataset.key !== key) {
      scene.dataset.key = key;
      /* counted for the ?fps=1 readout: every rebuild throws away the whole scene markup */
      window.__farmSceneBuilds = (window.__farmSceneBuilds || 0) + 1;
      $("sceneArt").innerHTML = A.scene(h, w || 400, hh || 170);
    }
  }

  /* ---------------- hud ---------------- */
  function paintHud() {
    var s = state();
    $("hudCoins").textContent = N(s.coins);
    $("hudLevel").textContent = N(s.level);
    var floor = D.xpFloor(s.level), ceil = D.xpCeil(s.level);
    var pct = Math.max(0, Math.min(1, (s.xp - floor) / Math.max(1, ceil - floor)));
    $("hudXpBar").style.width = (pct * 100).toFixed(1) + "%";
    var used = F.barnUsed(), cap = F.barnCap();
    $("hudBarn").textContent = T("barn") + " " + N(used) + " " + T("of") + " " + N(cap);
    $("hudBarnPill").classList.toggle("is-full", used >= cap);
    $("hudBarnPill").title = T("barn");
  }

  /* ---------------- field ---------------- */
  function stageOf(p) {
    if (!p.crop) return 0;
    var pr = F.progress(p);
    if (F.isRipe(p)) return 2;
    return pr < 0.42 ? 0 : 1;
  }

  function buildField() {
    var field = $("field");
    var s = state();
    field.innerHTML = "";
    plotNodes = [];
    plotSig = [];
    for (var i = 0; i < s.plots.length; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "plot";
      b.setAttribute("data-i", i);
      b.setAttribute("aria-label", T("plotN") + " " + N(i + 1));
      b.innerHTML =
        '<span class="plot-art"></span>' +
        '<span class="plot-top"><span class="plot-tag"></span></span>' +
        '<span class="plot-bar"><i></i></span>' +
        '<span class="plot-badge-wet">' + A.icon("drop") + "</span>" +
        '<span class="plot-lock">' + A.icon("lock") + '<span class="plot-price"><span class="coin-dot"></span><b></b></span></span>';
      field.appendChild(b);
      plotNodes.push(b);
      plotSig.push("");
    }
    paintField(true);
  }

  function paintPlot(i, force) {
    var p = state().plots[i], node = plotNodes[i];
    if (!node) return;
    var c = F.cropOf(p);
    var stage = stageOf(p);
    var dead = !!p.dead;
    var ripe = F.isRipe(p);
    var dry = F.isDry(p);
    var wilt = F.isWilting(p);
    var sig = (p.u ? "u" : "l") + "|" + (p.crop || "") + "|" + stage + "|" + (dead ? 1 : 0) + "|" + (ripe ? 1 : 0) + "|" + (dry ? 1 : 0) + "|" + (wilt ? 1 : 0);
    if (force || sig !== plotSig[i]) {
      plotSig[i] = sig;
      var art = node.querySelector(".plot-art");
      var tag = node.querySelector(".plot-tag");
      var lock = node.querySelector(".plot-lock");
      var bar = node.querySelector(".plot-bar");

      node.classList.toggle("is-locked", !p.u);
      node.classList.toggle("is-ripe", ripe);
      node.classList.toggle("is-dry", dry);
      node.classList.toggle("is-wilting", wilt);
      node.classList.toggle("is-dead", dead);
      node.classList.toggle("is-wet", !!p.crop && !dead && !ripe && p.water > 0.5);
      node.classList.toggle("is-empty", p.u && !p.crop);
      node.classList.toggle("is-cant", !p.u && !F.canUnlockPlot(i));

      if (!p.u) {
        art.innerHTML = "";
        tag.textContent = "";
        bar.style.display = "none";
        lock.style.display = "";
        var cost = D.LAND_COST[i];
        lock.querySelector("b").textContent = F.canUnlockPlot(i) ? N(cost) : T("needLevel") + " " + N(D.LAND_LVL[i]);
      } else {
        lock.style.display = "none";
        bar.style.display = "";
        if (!c) {
          art.innerHTML = "";
          tag.textContent = "";
        } else {
          art.innerHTML = A.cropArt(c.art, dead ? 1 : (wilt ? 2 : stage));
          if (dead) { tag.textContent = T("dead"); tag.className = "plot-tag t-dead"; }
          else if (ripe) { tag.textContent = T("ready"); tag.className = "plot-tag t-ripe"; }
          else if (wilt) { tag.textContent = T("dying") + " · " + F.fmt(F.witherLeft(p)); tag.className = "plot-tag t-dying"; }
          else if (dry) { tag.textContent = T("thirsty"); tag.className = "plot-tag t-dry"; }
          else { tag.textContent = F.fmt(F.timeLeft(p)); tag.className = "plot-tag"; }
        }
      }
      if (dead) { node.querySelector(".plot-art").style.opacity = ""; }
    }
    /* cheap every-second updates */
    if (p.u && c && !dead && !ripe) {
      var pr = F.progress(p);
      var wiltNow = F.isWilting(p);
      var bar2 = node.querySelector(".plot-bar");
      bar2.firstChild.style.width = (pr * 100).toFixed(1) + "%";
      bar2.classList.toggle("is-dry", dry || wiltNow);
      if (wiltNow !== wilt) { plotSig[i] = ""; node.classList.toggle("is-wilting", wiltNow); }
      var tagNow = node.querySelector(".plot-tag");
      tagNow.textContent = wiltNow ? T("dying") + " · " + F.fmt(F.witherLeft(p)) : dry ? T("thirsty") : F.fmt(F.timeLeft(p));
      tagNow.className = "plot-tag" + (wiltNow ? " t-dying" : dry ? " t-dry" : "");
    } else if (p.u && ripe) {
      var b3 = node.querySelector(".plot-bar");
      b3.firstChild.style.width = "100%";
      b3.classList.add("is-ripe");
    }
  }

  function paintField(force) {
    var s = state();
    for (var i = 0; i < s.plots.length; i++) paintPlot(i, force);
    var ripe = 0, dry = 0, empty = 0, dying = 0;
    s.plots.forEach(function (p) {
      if (!p.u) return;
      if (F.isRipe(p)) ripe++;
      else if (F.isWilting(p)) dying++;
      else if (F.isDry(p)) dry++;
      else if (!p.crop) empty++;
    });
    var hint = $("fieldHint");
    if (dying) hint.textContent = T("dyingHint");
    else if (ripe) hint.textContent = T("tapRipe");
    else if (dry) hint.textContent = T("water") + " · " + T("thirsty");
    else if (empty) hint.textContent = T("plotEmpty");
    else hint.textContent = T("tagline");
    paintActs(ripe, dry + dying, dying);
  }

  /* bulk taps only show up when there is more than one of them */
  function paintActs(ripe, dry, dying) {
    var box = $("fieldActs");
    if (!box) return;
    var h = $("actHarvest"), w = $("actWater"), d = $("actSave");
    if (d) { d.hidden = !dying; if (!d.hidden) d.querySelector("b").textContent = T("rescueAct"); }
    if (h) { h.hidden = ripe < 2; if (!h.hidden) h.querySelector("b").textContent = T("harvestAll") + " · " + N(ripe); }
    if (w) { w.hidden = dry < 2; if (!w.hidden) w.querySelector("b").textContent = T("waterAll") + " · " + N(dry); }
    box.hidden = (!h || h.hidden) && (!w || w.hidden) && (!d || d.hidden);
  }

  /* ---------------- orders ---------------- */
  function paintOrders() {
    var s = state(), box = $("orders");
    paintOrderClock();
    if (!s.orders.length) {
      box.innerHTML = '<span class="hint" style="margin:0">' + T("noOrders") + "</span>";
      return;
    }
    box.innerHTML = s.orders.map(function (o) {
      var ready = F.orderReady(o);
      var short = o.wants.some(function (w) { return (s.barn[w.item] || 0) < w.n; });
      var wants = o.wants.map(function (w) {
        return '<span class="ochip-want"><i>' + A.itemArt(w.item) + "</i><b>" + N(w.n) + "</b></span>";
      }).join("");
      return '<button class="ochip' + (ready ? " is-ready" : "") + (short ? " is-short" : "") + '" type="button" data-order="' + o.id + '">' +
        (o.express ? '<span class="order-express" title="' + T("express") + '">⚡</span>' : "") + wants +
        '<span class="ochip-reward"><span class="coin-dot"></span>' + N(o.coins) + " " + T("egp") + "</span>" +
        (ready ? '<span class="ochip-tick">' + A.icon("check") + "</span>" : "") +
        "</button>";
    }).join("");
  }

  function paintOrderClock() {
    var node = $("orderClock"), text = T("refreshIn") + " " + F.fmt(F.ordersLeft());
    if (node.textContent !== text) node.textContent = text;
  }
  function paintJournal() {
    var d = F.dailyStatus(), ready = d.tasks.filter(function (q) { return !q.done && q.progress >= q.goal; }).length + (d.visit ? 1 : 0);
    var complete = d.tasks.filter(function (q) { return q.done; }).length;
    var html = '<span class="journal-icon">' + A.icon("check") + '</span><b>' + T("daily") + '</b>' +
      '<span class="journal-progress">' + N(complete) + " " + T("of") + " " + N(d.tasks.length) + '</span>' +
      (ready ? '<span class="journal-count" aria-label="' + T("reward") + '">' + N(ready) + '</span>' : '') + '<span aria-hidden="true">‹</span>';
    var btn = $("journalBtn");
    if (btn.innerHTML !== html) btn.innerHTML = html;
  }
  function orderSignature() {
    return state().orders.map(function (o) { return o.id + ":" + F.orderReady(o); }).join("|");
  }

  /* ---------------- animals ---------------- */
  function paintAnimals() {
    var s = state(), box = $("pens");
    $("animalsCount").textContent = N(s.animals.length) + " / " + N(D.TUNE.maxAnimals);
    if (!s.animals.length) {
      box.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' + T("noAnimals") + "</div>" +
        '<button class="pen pen-add" type="button" data-go-shop="1" style="grid-column:1/-1">' + A.icon("plus") + "<span>" + T("addAnimal") + "</span></button>";
      return;
    }
    var html = "";
    s.animals.forEach(function (a, idx) {
      var type = D.animal(a.type);
      var ready = a.product > 0;
      var hungry = a.hunger <= 0;
      var label, btnCls, btnTxt, disabled = false;
      if (ready) { label = T("ready") + " · " + N(a.product); btnTxt = T("collect"); btnCls = "is-go"; }
      else if (hungry) { label = T("hunger"); btnTxt = T("feed"); btnCls = "is-warn"; }
      else {
        var left = Math.max(0, (type.cycle * F.MIN) - a.work);
        label = T("producing") + " · " + F.fmt(left);
        btnTxt = T("producing"); btnCls = ""; disabled = true;
      }
      html += '<div class="pen" data-animal="' + a.id + '">' +
        (ready ? '<span class="pen-dot"></span>' : hungry ? '<span class="pen-dot is-hungry"></span>' : "") +
        '<div class="pen-art">' + A.animalArt(a.type, ready ? "ready" : "") + "</div>" +
        '<div class="pen-name">' + (F.lang() === "en" ? type.en : type.ar) + "</div>" +
        '<div class="pen-state">' + label + "</div>" +
        '<button class="pen-btn ' + btnCls + '" type="button" data-animal="' + a.id + '"' + (disabled ? " disabled" : "") + ">" + btnTxt + "</button>" +
        "</div>";
    });
    if (s.animals.length < D.TUNE.maxAnimals) {
      html += '<button class="pen pen-add" type="button" data-go-shop="1">' + A.icon("plus") + "<span>" + T("addAnimal") + "</span></button>";
    }
    box.innerHTML = html;
  }

  /* ---------------- barn ---------------- */
  function paintBarn() {
    var s = state(), box = $("barn");
    var used = F.barnUsed(), cap = F.barnCap();
    $("barnCount").textContent = N(used) + " / " + N(cap);
    var bar = $("capBar");
    bar.style.width = Math.min(100, (used / cap) * 100).toFixed(1) + "%";
    bar.classList.toggle("is-full", used >= cap);
    var keys = Object.keys(s.barn).filter(function (k) { return s.barn[k] > 0; });
    if (!keys.length) {
      box.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' + T("barnEmpty") + "</div>";
      return;
    }
    keys.sort(function (a, b) { return s.barn[b] - s.barn[a]; });
    box.innerHTML = keys.map(function (k) {
      return '<button class="item" type="button" data-item="' + k + '">' +
        '<span class="item-q">' + N(s.barn[k]) + "</span>" +
        '<span class="item-ic">' + A.itemArt(k) + "</span>" +
        '<span class="item-n">' + D.itemName(k, F.lang()) + "</span></button>";
    }).join("") + '<p class="view-note" style="grid-column:1/-1">' + T("barnTap") + "</p>";
  }

  /* ---------------- market ---------------- */
  function paintMarket() {
    var s = state(), box = $("market");
    var day = Math.floor((F.now() - (s.epoch || F.now())) / 86400000) + 1;
    $("marketDay").textContent = T("day") + " " + N(day);
    var keys = Object.keys(s.barn).filter(function (k) { return s.barn[k] > 0; });
    if (!keys.length) {
      box.innerHTML = '<div class="empty-state">' + T("barnEmpty") + "</div>";
      return;
    }
    keys.sort(function (a, b) { return D.itemBase(b) - D.itemBase(a); });
    var total = 0;
    keys.forEach(function (k) { total += F.priceOf(k) * s.barn[k]; });
    box.innerHTML = '<div class="market-total"><span class="coin-dot"></span>' + T("barnWorth") + " <b>" + N(total) + "</b> " + T("coins") + "</div>" +
      keys.map(function (k) {
      var tr = F.marketTrend(k);
      var arrow = tr === "up" ? A.icon("arrowUp") : tr === "down" ? A.icon("arrowDown") : "";
      var word = tr === "flat" ? T("flat") : tr === "up" ? T("up") : T("down");
      return '<div class="mrow">' +
        '<span class="mrow-ic">' + A.itemArt(k) + "</span>" +
        '<span class="mrow-txt"><b class="mrow-n">' + D.itemName(k, F.lang()) + "</b>" +
        '<span class="mrow-q">' + N(s.barn[k]) + " " + T("inBarn") + "</span></span>" +
        '<span class="mrow-price"><b class="mrow-p">' + N(F.priceOf(k)) + "</b>" +
        '<span class="trend ' + tr + '">' + arrow + word + "</span></span>" +
        '<button class="mrow-sell" type="button" data-sell="' + k + '">' + T("sell") + "</button>" +
        "</div>";
    }).join("");
  }

  /* ---------------- shop ---------------- */
  function paintShop() {
    var s = state(), box = $("shop");
    var html = "";

    html += '<div class="shop-sec"><h3>' + T("animalsUp") + "</h3><div class=\"shop-grid\">";
    D.ANIMALS.forEach(function (a) {
      var locked = a.lvl > s.level;
      var owned = s.animals.filter(function (x) { return x.type === a.id; }).length;
      var afford = s.coins >= a.cost;
      html += '<div class="srow' + (locked ? " is-locked" : "") + '">' +
        '<span class="srow-ic">' + A.animalArt(a.id, "") + "</span>" +
        '<span class="srow-txt"><span class="srow-n">' + (F.lang() === "en" ? a.en : a.ar) +
        (owned ? ' <span style="color:var(--muted);font-weight:400">· ' + T("owned") + " " + N(owned) + "</span>" : "") + "</span>" +
        '<span class="srow-d">' + D.itemName(a.item, F.lang()) + " · " + N(D.itemBase(a.item)) + " " + T("coins") + " · " + T("every") + " " + F.fmt(a.cycle * F.MIN) + "</span></span>" +
        (locked
          ? '<span class="srow-lock">' + A.icon("lock") + N(a.lvl) + "</span>"
          : '<button class="srow-buy" type="button" data-buy-animal="' + a.id + '"' + (afford ? "" : " disabled") + '><span class="coin-dot"></span>' + N(a.cost) + "</button>") +
        "</div>";
    });
    html += "</div></div>";

    html += '<div class="shop-sec"><h3>' + T("land") + "</h3><div class=\"shop-grid\">";
    var nextPlot = -1;
    for (var i = 0; i < s.plots.length; i++) { if (!s.plots[i].u) { nextPlot = i; break; } }
    if (nextPlot < 0) {
      html += '<div class="srow"><span class="srow-txt"><span class="srow-n">' + T("land") + "</span><span class=\"srow-d\">" + T("owned") + " " + N(s.plots.length) + "</span></span></div>";
    } else {
      var canL = F.canUnlockPlot(nextPlot);
      var cost = D.LAND_COST[nextPlot];
      html += '<div class="srow' + (canL ? "" : " is-locked") + '">' +
        '<span class="srow-ic" style="color:var(--olive)">' + A.icon("sprout") + "</span>" +
        '<span class="srow-txt"><span class="srow-n">' + T("addPlot") + " " + N(nextPlot + 1) + "</span>" +
        '<span class="srow-d">' + N(s.plots.filter(function (p) { return p.u; }).length) + " / " + N(s.plots.length) + " " + T("statPlots") + " · " + N(cost) + " " + T("coins") + "</span></span>" +
        (canL
          ? '<button class="srow-buy" type="button" data-buy-plot="' + nextPlot + '"' + (s.coins >= cost ? "" : " disabled") + '><span class="coin-dot"></span>' + N(cost) + "</button>"
          : '<span class="srow-lock">' + A.icon("lock") + T("needLevel") + " " + N(D.LAND_LVL[nextPlot]) + "</span>") +
        "</div>";
    }
    html += "</div></div>";

    html += '<div class="shop-sec"><h3>' + T("barn") + "</h3><div class=\"shop-grid\">";
    if (s.barnIdx >= D.BARN.length - 1) {
      html += '<div class="srow"><span class="srow-txt"><span class="srow-n">' + T("barnUp") + '</span><span class="srow-d">' + N(F.barnCap()) + "</span></span></div>";
    } else {
      var nx = D.BARN[s.barnIdx + 1];
      html += '<div class="srow">' +
        '<span class="srow-ic" style="color:var(--clay-dark)">' + A.icon("barn") + "</span>" +
        '<span class="srow-txt"><span class="srow-n">' + T("barnUp") + "</span>" +
        '<span class="srow-d">' + N(F.barnCap()) + " → " + N(nx.cap + D.siloCap(s.silo)) + "</span></span>" +
        '<button class="srow-buy" type="button" data-buy-barn="1"' + (s.coins >= nx.cost ? "" : " disabled") + '><span class="coin-dot"></span>' + N(nx.cost) + "</button>" +
        "</div>";
    }
    html += "</div></div>";

    /* the silo: the last thing coins are for */
    html += '<div class="shop-sec"><h3>' + T("silo") + "</h3><div class=\"shop-grid\">";
    if (!F.canBuySilo()) {
      html += '<div class="srow is-locked"><span class="srow-ic" style="color:var(--olive)">' + A.icon("silo") + "</span>" +
        '<span class="srow-txt"><span class="srow-n">' + T("silo") + '</span><span class="srow-d">' + T("siloNeed") + "</span></span>" +
        '<span class="srow-lock">' + A.icon("lock") + "</span></div>";
    } else {
      var ns = D.siloCost(s.silo);
      html += '<div class="srow">' +
        '<span class="srow-ic" style="color:var(--olive)">' + A.icon("silo") + "</span>" +
        '<span class="srow-txt"><span class="srow-n">' + T("silo") + "</span>" +
        '<span class="srow-d">' + N(F.barnCap()) + " → " + N(F.barnCap() + D.SILO.step) + "</span></span>" +
        '<button class="srow-buy" type="button" data-buy-silo="1"' + (s.coins >= ns ? "" : " disabled") + '><span class="coin-dot"></span>' + N(ns) + "</button>" +
        "</div>";
    }
    html += "</div></div>";

    html += '<div class="shop-sec"><h3>' + T("pickSeed") + "</h3><div class=\"shop-grid\">";
    D.CROPS.forEach(function (c) {
      var locked = c.lvl > s.level;
      var rev = c.yield * F.priceOf(c.id);
      html += '<div class="srow' + (locked ? " is-locked" : "") + '">' +
        '<span class="srow-ic">' + A.itemArt(c.id) + "</span>" +
        '<span class="srow-txt"><span class="srow-n">' + (F.lang() === "en" ? c.en : c.ar) + "</span>" +
        '<span class="srow-d">' + F.fmt(c.grow * F.MIN) + " · " + T("seedPrice") + " " + N(c.seed) + " · " + T("revenue") + " " + N(rev) + "</span></span>" +
        (locked ? '<span class="srow-lock">' + A.icon("lock") + N(c.lvl) + "</span>" : '<span class="srow-lock" style="color:var(--olive)">' + A.icon("check") + "</span>") +
        "</div>";
    });
    html += "</div></div>";

    box.innerHTML = html;
  }

  /* ---------------- missions ---------------- */
  function paintQuest() {
    var s = state(), list = D.QUESTS || [], card = $("questCard");
    if (!card || !list.length) return;
    var i = s.q.i, all = i >= list.length;
    card.classList.toggle("is-all", all);
    $("qNum").textContent = N(Math.min(i + 1, list.length));
    if (all) {
      $("qTitle").textContent = T("questAllDone");
      $("qGoal").textContent = N(list.length) + " " + T("missionsN");
      $("qProg").textContent = N(list.length) + " " + T("of") + " " + N(list.length);
      $("qBar").style.width = "100%";
      $("qReward").innerHTML = "";
      return;
    }
    var m = list[i];
    var pr = m.prog(s);
    var pct = Math.max(0, Math.min(1, pr[0] / Math.max(1, pr[1])));
    var en = F.lang() === "en";
    $("qTitle").textContent = en ? m.en : m.ar;
    $("qGoal").textContent = en ? m.goalEn : m.goalAr;
    $("qProg").textContent = N(Math.min(pr[0], pr[1])) + " " + T("of") + " " + N(pr[1]);
    $("qBar").style.width = (pct * 100).toFixed(1) + "%";
    $("qReward").innerHTML =
      '<span class="qrw"><span class="coin-dot"></span>' + N(m.coins) + " " + T("egp") + "</span>" +
      '<span class="qrw qrw-xp">' + N(m.xp) + " " + T("xp") + "</span>";
  }

  function questRows() {
    var s = state(), list = D.QUESTS || [], en = F.lang() === "en";
    var groups = D.GROUPS || [{ id: list[0] && list[0].group, ar: "", en: "" }];
    var out = [];
    groups.forEach(function (g) {
      var rows = [];
      list.forEach(function (m, i) {
        if (m.group !== g.id) return;
        var done = i < s.q.i, now = i === s.q.i;
        var pr = m.prog(s);
        var pct = Math.max(0, Math.min(1, pr[0] / Math.max(1, pr[1])));
        var right = done
          ? '<span class="qrow-done">' + A.icon("check") + T("done") + "</span>"
          : '<span class="qrow-prog">' + N(Math.min(pr[0], pr[1])) + " " + T("of") + " " + N(pr[1]) + "</span>" +
            '<span class="qrow-bar"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></span>';
        rows.push('<div class="qrow' + (done ? " is-done" : now ? " is-now" : "") + '">' +
          '<span class="qrow-n">' + N(i + 1) + "</span>" +
          '<span class="qrow-t"><b>' + (en ? m.en : m.ar) + "</b><span>" + (en ? m.goalEn : m.goalAr) + "</span></span>" +
          '<span class="qrow-r">' + right +
          '<span class="qrow-rw"><span class="coin-dot"></span>' + N(m.coins) + " " + T("egp") + " · " + N(m.xp) + " " + T("xp") + "</span></span>" +
          "</div>");
      });
      if (!rows.length) return;
      var head = en ? g.en : g.ar;
      if (head) out.push('<div class="qgroup">' + head + "</div>");
      out.push(rows.join(""));
    });
    return out.join("");
  }

  /* ---------------- dots ---------------- */
  function paintDots() {
    var s = state();
    var ripe = 0, dry = 0;
    s.plots.forEach(function (p) { if (F.isRipe(p)) ripe++; else if (F.isDry(p)) dry++; });
    var animalsReady = s.animals.filter(function (a) { return a.product > 0; }).length;
    setDot("dotField", ripe + dry);
    setDot("dotAnimals", animalsReady);
    setDot("dotBarn", 0);
  }
  function setDot(id, n) {
    var el = $(id);
    if (!el) return;
    el.hidden = !n;
  }

  /* ---------------- all ---------------- */
  function renderAll(rebuildField) {
    if (rebuildField) buildField();
    paintScene();
    window.FarmYard.render();
    paintJournal();
    paintHud();
    paintField(true);
    paintOrders();
    paintAnimals();
    paintBarn();
    paintMarket();
    paintShop();
    paintQuest();
    paintDots();
    orderSig = orderSignature();
  }

  var orderSig = "";
  function tick() {
    var report = F.advanceAll();
    window.FarmYard.render();
    paintJournal();
    paintOrderClock();
    paintHud();
    paintField(false);
    paintAnimals();
    paintQuest();
    paintDots();
    var sig = orderSignature();
    if (sig !== orderSig) { orderSig = sig; paintOrders(); }
    return report;
  }

  return {
    $: $, N: N, T: T, toast: toast, floatAt: floatAt, SFX: SFX,
    applyLang: applyLang, renderAll: renderAll, tick: tick,
    paintHud: paintHud, paintField: paintField, paintOrders: paintOrders,
    paintAnimals: paintAnimals, paintBarn: paintBarn, paintMarket: paintMarket,
    paintShop: paintShop, paintScene: paintScene, paintDots: paintDots,
    paintJournal: paintJournal, paintQuest: paintQuest, questRows: questRows, paintActs: paintActs,
    buildField: buildField, stageOf: stageOf
  };
})();
