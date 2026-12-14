/* «صمّم أوضتك» — الشاشة والحفظ.
 *
 * الحالة كلها بتتحفظ على الجهاز (localStorage)، مفيش سيرفر ومفيش حساب.
 * أي تغيير بيعيد الحساب من calc.js ويرسم المخطط من جديد.
 */
(function () {
  "use strict";

  var KEY = "tantawe.room.v1";
  var $ = function (id) { return document.getElementById(id); };
  var lang = function () { return document.documentElement.lang === "en" ? "en" : "ar"; };

  var S = {
    ar: {
      area: "مساحة الأرضية", perim: "محيط الحوائط", walls: "الحوائط بعد خصم الفتحات",
      ceil: "السقف", gross: "الحوائط قبل الخصم", open: "الفتحات",
      floorRow: "الأرضية", tile: "سيراميك", parquet: "باركيه",
      paintRow: "الدهان", curtainRow: "الستارة", total: "الإجمالي",
      other: "لو الأرضية", meters: "م", m2: "م²", liter: "لتر", piece: "بلاطة", panel: "لوح",
      waste: "هالك", coats: "أوجه", perCoat: "لكل وجه", from: "من",
      furnSum: "مجموع مساحات الأثاث", pieces: "قطعة",
      noFurn: "لسه مفيش أثاث. من تبويب «الأثاث» اختار قطعة، وبعدين اسحبها على المخطط.",
      addDoor: "باب", addWin: "شباك", wallN: "شمال", wallS: "جنوب", wallE: "شرق", wallW: "غرب",
      place: "المكان", width: "العرض", height: "الارتفاع", wall: "الحيطة",
      selNone: "اختار قطعة من المخطط أو من القايمة تحت.",
      selTitle: "القطعة المختارة", depth: "العمق", rotate: "لف ٩٠°", dup: "نسخة", del: "امسح",
      savedNow: "اتحفظ على جهازك", reset: "ابدأ من جديد",
      resetAsk: "هيتمسح اللي رسمته وترجع لأوضة ٤ × ٥ متر. متأكد؟",
      png: "نزّل المخطط", gridOn: "الشبكة", snapOn: "محاذاة",
      empty: "مفيش أثاث لسه — اسحب قطعة على المخطط",
      outRoom: "قطعة طالعة بره الأوضة",
      priceHint: "الأسعار بالسوق المصري تقريبًا — عدّلها على أسعار منطقتك.",
      tileSize: "مقاس البلاطة", warnHead: "راجع الأرقام دي"
    },
    en: {
      area: "Floor area", perim: "Wall perimeter", walls: "Walls after openings",
      ceil: "Ceiling", gross: "Walls before openings", open: "Openings",
      floorRow: "Floor", tile: "Tiles", parquet: "Parquet",
      paintRow: "Paint", curtainRow: "Curtain", total: "Total",
      other: "If the floor were", meters: "m", m2: "m²", liter: "L", piece: "tiles", panel: "panels",
      waste: "waste", coats: "coats", perCoat: "per coat", from: "from",
      furnSum: "Furniture footprint", pieces: "items",
      noFurn: "No furniture yet. Pick a piece from the Furniture tab, then drag it onto the plan.",
      addDoor: "Door", addWin: "Window", wallN: "North", wallS: "South", wallE: "East", wallW: "West",
      place: "Position", width: "Width", height: "Height", wall: "Wall",
      selNone: "Pick a piece on the plan, or from the list below.",
      selTitle: "Selected piece", depth: "Depth", rotate: "Rotate 90°", dup: "Duplicate", del: "Delete",
      savedNow: "Saved on your device", reset: "Start over",
      resetAsk: "This clears what you drew and starts from a 4 × 5 m room. Sure?",
      png: "Download plan", gridOn: "Grid", snapOn: "Snap",
      empty: "Nothing in the room yet — drag a piece onto the plan",
      outRoom: "A piece is outside the room",
      priceHint: "Prices are rough Egyptian market numbers — change them to your area.",
      tileSize: "Tile size", warnHead: "Check these"
    }
  };
  var t = function (k) { return (S[lang()] || S.ar)[k] || S.ar[k] || k; };

  var CATALOG = [
    { t: "bed", ar: "سرير مفرد", en: "Single bed", w: 90, d: 200 },
    { t: "bed2", ar: "سرير مزدوج", en: "Double bed", w: 160, d: 200 },
    { t: "wardrobe", ar: "دولاب", en: "Wardrobe", w: 120, d: 60 },
    { t: "sofa", ar: "كنبة", en: "Sofa", w: 200, d: 90 },
    { t: "table", ar: "تربيزة سفرة", en: "Dining table", w: 120, d: 80 },
    { t: "desk", ar: "مكتب", en: "Desk", w: 120, d: 60 },
    { t: "dresser", ar: "تسريحة", en: "Dresser", w: 100, d: 45 },
    { t: "chair", ar: "كرسي", en: "Chair", w: 45, d: 45 },
    { t: "rug", ar: "سجادة", en: "Rug", w: 200, d: 300 },
    { t: "tv", ar: "وحدة تليفزيون", en: "TV unit", w: 120, d: 40 }
  ];
  var byType = {};
  CATALOG.forEach(function (c) { byType[c.t] = c; });

  function catName(ty) {
    var c = byType[ty];
    return c ? (lang() === "en" ? c.en : c.ar) : ty;
  }

  function defaults() {
    return {
      v: 1,
      room: { w: 400, l: 500, h: 300 },
      openings: [
        { id: "o1", type: "door", wall: "s", off: 155, w: 90, h: 210 },
        { id: "o2", type: "window", wall: "n", off: 120, w: 160, h: 140 }
      ],
      items: [],
      opt: {
        grid: true, snapOn: true, snap: 5, floor: "tile", waste: 10,
        tileW: 60, tileH: 60, coats: 2, coverage: 10,
        fullness: 2, fabricW: 280, extra: 30
      },
      prices: { tile: 250, parquet: 320, paint: 90, curtain: 220 }
    };
  }

  var state = null;
  var plan = null;
  var saveTimer = null;

  /* ---------------- الحفظ ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      var s = JSON.parse(raw);
      var d = defaults();
      // دمج مع الافتراضي عشان أي مفتاح جديد ما يكسرش ملف قديم
      s.room = Object.assign(d.room, s.room || {});
      s.opt = Object.assign(d.opt, s.opt || {});
      s.prices = Object.assign(d.prices, s.prices || {});
      s.openings = Array.isArray(s.openings) ? s.openings : d.openings;
      s.items = Array.isArray(s.items) ? s.items : [];
      return s;
    } catch (e) {
      return defaults();
    }
  }

  function flush() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      flashSaved();
    } catch (e) {}
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
  }

  function flashSaved() {
    var el = $("saved");
    if (!el) return;
    el.classList.add("is-on");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("is-on"); }, 1400);
  }

  /* ---------------- الأرقام ---------------- */
  function nf(v, d) {
    if (!isFinite(v)) v = 0;
    return v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function money(v) {
    return nf(v, 2) + " " + (lang() === "en" ? "EGP" : "ج.م");
  }

  /* ---------------- الأثاث ---------------- */
  function hits(x, y, w, d) {
    return state.items.some(function (it) {
      var e = RoomCalc.itemExtent(it);
      return Math.abs(x - it.x) < (w + e.w) / 2 - 0.01 &&
             Math.abs(y - it.y) < (d + e.d) / 2 - 0.01;
    });
  }

  /* أول مكان فاضي في الأوضة، عشان القطع ما تنزلش فوق بعضها. */
  function freeSpot(w, d) {
    var W = state.room.w, L = state.room.l;
    var step = 10;
    for (var y = d / 2; y <= L - d / 2 + 0.01; y += step) {
      for (var x = w / 2; x <= W - w / 2 + 0.01; x += step) {
        if (!hits(x, y, w, d)) return { x: x, y: y };
      }
    }
    return { x: W / 2, y: L / 2 };
  }

  function addItem(ty) {
    var c = byType[ty];
    if (!c) return;
    var w = Math.min(c.w, Math.max(20, state.room.w - 10));
    var d = Math.min(c.d, Math.max(20, state.room.l - 10));
    var spot = freeSpot(w, d);
    var it = {
      id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      t: ty, x: spot.x, y: spot.y, rot: 0, w: w, d: d
    };
    state.items.push(it);
    plan.select(it.id);
    save();
    refresh();
  }

  function selected() {
    if (!plan || !plan.sel) return null;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === plan.sel) return state.items[i];
    return null;
  }

  function removeSelected() {
    var it = selected();
    if (!it) return;
    state.items = state.items.filter(function (x) { return x.id !== it.id; });
    plan.select(null);
    save();
    refresh();
  }

  function rotateSelected() {
    var it = selected();
    if (!it) return;
    it.rot = (it.rot + 90) % 360;
    // خليها جوه الأوضة بعد اللف
    var e = RoomCalc.itemExtent(it);
    it.x = Math.min(state.room.w - e.w / 2, Math.max(e.w / 2, it.x));
    it.y = Math.min(state.room.l - e.d / 2, Math.max(e.d / 2, it.y));
    save();
    refresh();
  }

  function dupSelected() {
    var it = selected();
    if (!it) return;
    var copy = JSON.parse(JSON.stringify(it));
    copy.id = "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    copy.x = Math.min(state.room.w - it.w / 2, it.x + 20);
    state.items.push(copy);
    plan.select(copy.id);
    save();
    refresh();
  }

  /* ---------------- تبويبات ---------------- */
  function tab(name) {
    Array.prototype.forEach.call(document.querySelectorAll(".rm-tab"), function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".rm-pane"), function (p) {
      var on = p.getAttribute("data-pane") === name;
      p.classList.toggle("is-on", on);
      p.hidden = !on;
    });
  }

  /* ---------------- رسم القوايم ---------------- */
  function renderLib() {
    var host = $("lib");
    if (!host) return;
    host.innerHTML = "";
    CATALOG.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "rm-lib-item";
      b.setAttribute("data-type", c.t);
      b.innerHTML =
        '<span class="rm-lib-ic" aria-hidden="true">' + iconFor(c.t) + "</span>" +
        '<span class="rm-lib-t">' + esc(lang() === "en" ? c.en : c.ar) + "</span>" +
        '<span class="rm-lib-s">' + c.w + "×" + c.d + "</span>";
      b.addEventListener("click", function () { addItem(c.t); });
      host.appendChild(b);
    });
  }

  function iconFor(ty) {
    var r = '<rect x="3" y="4" width="18" height="16" rx="2.5"/>';
    switch (ty) {
      case "bed": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' + r + '<path d="M6 9h5v3H6z"/><path d="M6 15h12"/></svg>';
      case "bed2": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' + r + '<path d="M6 9h4v3H6zM14 9h4v3h-4z"/><path d="M6 15h12"/></svg>';
      case "wardrobe": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' + r + '<path d="M12 4v16M7 8v4M17 8v4"/></svg>';
      case "sofa": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="18" height="10" rx="3"/><path d="M7 7V5h10v2M12 9v6"/></svg>';
      case "table": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="5" width="16" height="14" rx="2"/><rect x="7" y="8" width="10" height="8" rx="1"/></svg>';
      case "desk": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h6"/></svg>';
      case "dresser": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 12h18"/></svg>';
      case "chair": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="7"/><path d="M12 5v14"/></svg>';
      case "rug": return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="7" y="8" width="10" height="8" rx="1"/></svg>';
      default: return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M8 8v8"/></svg>';
    }
  }

  function renderOpenings() {
    var host = $("openList");
    if (!host) return;
    host.innerHTML = "";
    state.openings.forEach(function (o) {
      var row = document.createElement("div");
      row.className = "rm-orow";
      row.setAttribute("data-id", o.id);
      var wallOpts = ["n", "s", "e", "w"].map(function (w) {
        var lab = t("wall" + w.toUpperCase());
        return '<option value="' + w + '"' + (o.wall === w ? " selected" : "") + ">" + lab + "</option>";
      }).join("");
      row.innerHTML =
        '<div class="rm-otype"><span class="rm-od"></span>' +
        (o.type === "door" ? t("addDoor") : t("addWin")) + "</div>" +
        '<label class="rm-of"><span>' + t("wall") + "</span><select data-k=\"wall\">" + wallOpts + "</select></label>" +
        '<label class="rm-of"><span>' + t("place") + "</span><input data-k=\"off\" type=\"number\" step=\"5\" min=\"0\" value=\"" + o.off + "\"></label>" +
        '<label class="rm-of"><span>' + t("width") + "</span><input data-k=\"w\" type=\"number\" step=\"5\" min=\"20\" value=\"" + o.w + "\"></label>" +
        '<label class="rm-of"><span>' + t("height") + "</span><input data-k=\"h\" type=\"number\" step=\"5\" min=\"20\" value=\"" + o.h + "\"></label>" +
        '<button class="rm-x" type="button" aria-label="' + t("del") + '">×</button>';
      row.querySelector(".rm-x").addEventListener("click", function () {
        state.openings = state.openings.filter(function (x) { return x.id !== o.id; });
        save();
        renderOpenings();
        refresh();
      });
      Array.prototype.forEach.call(row.querySelectorAll("[data-k]"), function (el) {
        el.addEventListener("change", function () {
          var k = el.getAttribute("data-k");
          if (k === "wall") o.wall = el.value;
          else o[k] = Math.max(0, Number(el.value) || 0);
          // مكان الفتحة ما يعديش طول الحيطة
          var len = RoomCalc.wallLength(state, o.wall);
          if (o.off + o.w > len) o.off = Math.max(0, len - o.w);
          save();
          refresh();
        });
      });
      host.appendChild(row);
    });
    if (!state.openings.length) {
      var p = document.createElement("p");
      p.className = "rm-note";
      p.textContent = lang() === "en" ? "No doors or windows yet." : "مفيش أبواب ولا شبابيك لسه.";
      host.appendChild(p);
    }
  }

  function renderFurn() {
    var host = $("furnList");
    if (!host) return;
    host.innerHTML = "";
    if (!state.items.length) {
      var p = document.createElement("p");
      p.className = "rm-note";
      p.textContent = t("selNone");
      host.appendChild(p);
      return;
    }
    state.items.forEach(function (it) {
      var e = RoomCalc.itemExtent(it);
      var row = document.createElement("div");
      row.className = "rm-frow" + (plan.sel === it.id ? " is-on" : "");
      row.innerHTML =
        '<span class="rm-fname">' + esc(catName(it.t)) + "</span>" +
        '<span class="rm-fdim">' + nf(e.w, 0) + "×" + nf(e.d, 0) + "</span>" +
        '<button class="rm-x" type="button" aria-label="' + t("del") + '">×</button>';
      row.addEventListener("click", function (ev) {
        if (ev.target.closest(".rm-x")) return;
        plan.select(it.id);
      });
      row.querySelector(".rm-x").addEventListener("click", function () {
        state.items = state.items.filter(function (x) { return x.id !== it.id; });
        if (plan.sel === it.id) plan.select(null);
        save();
        refresh();
      });
      host.appendChild(row);
    });
  }

  function renderSel() {
    var bar = $("sel");
    var it = selected();
    var card = $("selCard");
    if (!it) {
      bar.hidden = true;
      if (card) card.hidden = true;
      return;
    }
    var e = RoomCalc.itemExtent(it);
    bar.hidden = false;
    $("selName").textContent = catName(it.t);
    $("selDim").textContent = nf(e.w, 0) + " × " + nf(e.d, 0) + " " + (lang() === "en" ? "cm" : "سم");
    $("selRot").setAttribute("title", t("rotate"));
    $("selDup").setAttribute("title", t("dup"));
    $("selDel").setAttribute("title", t("del"));

    if (card) {
      card.hidden = false;
      $("selCardName").textContent = catName(it.t);
      $("selW").value = Math.round(it.w);
      $("selD").value = Math.round(it.d);
    }
  }

  /* ---------------- الفاتورة ---------------- */
  function renderBill(c) {
    var host = $("bill");
    if (!host) return;
    var en = lang() === "en";
    var row = function (label, value, cost, sub) {
      return '<div class="rm-brow">' +
        '<div class="rm-bmain"><span class="rm-bk">' + label + "</span>" +
        (sub ? '<span class="rm-bs">' + sub + "</span>" : "") +
        '<span class="rm-bv">' + value + "</span></div>" +
        '<span class="rm-bc">' + (cost == null ? "" : money(cost)) + "</span></div>";
    };

    var floorLabel = c.floor.kind === "parquet" ? t("parquet") : t("tile");
    var floorSub = nf(c.floor.buyM2, 2) + " " + t("m2") + " (" + t("waste") + " " + nf(c.floor.waste, 0) + "%)";
    if (c.floor.kind === "tile") floorSub += " · " + nf(c.floor.pieces, 0) + " " + t("piece");

    var html = "";
    html += row(t("floorRow") + " — " + floorLabel, floorSub, c.floor.cost);
    html += row(t("paintRow"), nf(c.paint.liters, 0) + " " + t("liter") + " (" + nf(c.paint.coats, 0) + " " + t("coats") + ")", c.paint.cost,
      nf(c.paint.wallL, 1) + " " + t("liter") + " " + (en ? "walls" : "حوائط") + " · " +
      nf(c.paint.ceilL, 1) + " " + t("liter") + " " + (en ? "ceiling" : "سقف"));
    html += row(t("curtainRow"),
      c.curtain.windows
        ? nf(c.curtain.meters, 2) + " " + t("meters") + " · " + nf(c.curtain.panels, 0) + " " + t("panel")
        : (en ? "no windows" : "مفيش شبابيك"),
      c.curtain.cost);
    html += '<div class="rm-brow is-total"><div class="rm-bmain"><span class="rm-bk">' + t("total") +
      '</span><span class="rm-bv">' + (c.floor.kind === "parquet" ? t("parquet") : t("tile")) +
      " + " + t("paintRow") + " + " + t("curtainRow") + "</span></div>" +
      '<span class="rm-bc">' + money(c.money.total) + "</span></div>";

    var otherKind = c.floor.kind === "parquet" ? t("tile") : t("parquet");
    html += '<p class="rm-other">' + t("other") + " " + otherKind + ": <b>" + money(c.money.totalOther) + "</b></p>";
    host.innerHTML = html;
  }

  function renderStats(c) {
    $("chipArea").textContent = nf(c.floorM2, 2) + " " + t("m2");
    var st = $("roomStats");
    if (!st) return;
    var cells = [
      [t("area"), nf(c.floorM2, 2) + " " + t("m2")],
      [t("perim"), nf(c.perimeterM, 2) + " " + t("meters")],
      [t("gross"), nf(c.wallGrossM2, 2) + " " + t("m2")],
      [t("open"), "−" + nf(c.openingsM2, 2) + " " + t("m2")],
      [t("walls"), nf(c.wallNetM2, 2) + " " + t("m2")],
      [t("ceil"), nf(c.ceilingM2, 2) + " " + t("m2")]
    ];
    st.innerHTML = cells.map(function (r) {
      return '<div class="rm-st"><span>' + r[0] + "</span><b>" + r[1] + "</b></div>";
    }).join("");
  }

  function renderWarn(c) {
    var host = $("warn");
    if (!host) return;
    if (!c.warnings.length) {
      host.hidden = true;
      host.innerHTML = "";
      return;
    }
    host.hidden = false;
    host.innerHTML = '<p class="rm-warn-h">' + t("warnHead") + "</p><ul>" +
      c.warnings.map(function (w) { return "<li>" + esc(w.text) + "</li>"; }).join("") + "</ul>";
  }

  /* ---------------- إعادة الرسم ---------------- */
  function refresh() {
    state.items.forEach(function (it) { it.name = catName(it.t); });
    var c = RoomCalc.compute(state);
    window.__roomCalc = c;
    renderStats(c);
    renderBill(c);
    renderWarn(c);
    renderFurn();
    renderSel();
    $("hint").hidden = state.items.length > 0;
    if (plan) plan.draw();
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------------- التشغيل ---------------- */
  function boot() {
    state = load();

    plan = new Plan($("cv"), {
      getState: function () { return state; },
      onSelect: function () { renderSel(); renderFurn(); },
      onChange: function (live) {
        save();
        if (!live) refresh();
        else {
          var c = RoomCalc.compute(state);
          renderStats(c);
        }
      }
    });

    // مدخلات الغرفة
    var roomFields = [["inW", "w"], ["inL", "l"], ["inH", "h"]];
    roomFields.forEach(function (pair) {
      var el = $(pair[0]);
      el.value = state.room[pair[1]];
      el.addEventListener("change", function () {
        var v = Number(el.value);
        if (!isFinite(v)) v = state.room[pair[1]];
        v = Math.max(pair[1] === "h" ? 200 : 100, Math.min(2000, Math.round(v)));
        state.room[pair[1]] = v;
        el.value = v;
        state.items.forEach(function (it) {
          var e = RoomCalc.itemExtent(it);
          it.x = Math.min(state.room.w - e.w / 2, Math.max(e.w / 2, it.x));
          it.y = Math.min(state.room.l - e.d / 2, Math.max(e.d / 2, it.y));
        });
        save();
        renderOpenings();
        refresh();
      });
    });

    // خيارات وأسعار
    var optFields = [
      ["inWaste", "opt", "waste"], ["inTileW", "opt", "tileW"], ["inTileH", "opt", "tileH"],
      ["inCoats", "opt", "coats"], ["inCov", "opt", "coverage"], ["inFull", "opt", "fullness"],
      ["inFabric", "opt", "fabricW"], ["inExtra", "opt", "extra"],
      ["pTile", "prices", "tile"], ["pParquet", "prices", "parquet"],
      ["pPaint", "prices", "paint"], ["pCurtain", "prices", "curtain"]
    ];
    optFields.forEach(function (f) {
      var el = $(f[0]);
      if (!el) return;
      el.value = state[f[1]][f[2]];
      el.addEventListener("change", function () {
        var v = Number(el.value);
        if (!isFinite(v) || v < 0) v = state[f[1]][f[2]];
        state[f[1]][f[2]] = v;
        el.value = v;
        save();
        refresh();
      });
    });

    // الأرضية: سيراميك ولا باركيه
    Array.prototype.forEach.call(document.querySelectorAll("[data-floor]"), function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-floor") === state.opt.floor);
      b.addEventListener("click", function () {
        state.opt.floor = b.getAttribute("data-floor");
        Array.prototype.forEach.call(document.querySelectorAll("[data-floor]"), function (x) {
          x.classList.toggle("is-on", x.getAttribute("data-floor") === state.opt.floor);
        });
        save();
        refresh();
      });
    });

    // التبويبات
    Array.prototype.forEach.call(document.querySelectorAll(".rm-tab"), function (b) {
      b.addEventListener("click", function () { tab(b.getAttribute("data-tab")); });
    });

    // أزرار الشريط
    $("btnGrid").addEventListener("click", function () {
      state.opt.grid = !state.opt.grid;
      this.setAttribute("aria-pressed", state.opt.grid ? "true" : "false");
      this.classList.toggle("is-on", state.opt.grid);
      save();
      refresh();
    });
    $("btnSnap").addEventListener("click", function () {
      state.opt.snapOn = !state.opt.snapOn;
      this.setAttribute("aria-pressed", state.opt.snapOn ? "true" : "false");
      this.classList.toggle("is-on", state.opt.snapOn);
      save();
    });
    $("btnGrid").classList.toggle("is-on", state.opt.grid);
    $("btnGrid").setAttribute("aria-pressed", state.opt.grid ? "true" : "false");
    $("btnSnap").classList.toggle("is-on", state.opt.snapOn);
    $("btnSnap").setAttribute("aria-pressed", state.opt.snapOn ? "true" : "false");

    $("btnPng").addEventListener("click", function () {
      var a = document.createElement("a");
      a.href = plan.toPNG();
      a.download = "room-plan.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    $("btnReset").addEventListener("click", function () {
      if (!window.confirm(t("resetAsk"))) return;
      state = defaults();
      try { localStorage.removeItem(KEY); } catch (e) {}
      $("inW").value = state.room.w;
      $("inL").value = state.room.l;
      $("inH").value = state.room.h;
      optFields.forEach(function (f) {
        var el = $(f[0]);
        if (el) el.value = state[f[1]][f[2]];
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-floor]"), function (x) {
        x.classList.toggle("is-on", x.getAttribute("data-floor") === state.opt.floor);
      });
      plan.select(null);
      renderOpenings();
      refresh();
    });

    // إضافة باب/شباك
    $("addDoor").addEventListener("click", function () {
      var len = state.room.w;
      state.openings.push({
        id: "o" + Date.now().toString(36),
        type: "door", wall: "n",
        off: Math.max(0, Math.round(len / 2 - 45)), w: 90, h: 210
      });
      save();
      renderOpenings();
      refresh();
    });
    $("addWin").addEventListener("click", function () {
      var len = state.room.w;
      state.openings.push({
        id: "o" + Date.now().toString(36),
        type: "window", wall: "n",
        off: Math.max(0, Math.round(len / 2 - 80)), w: 160, h: 140
      });
      save();
      renderOpenings();
      refresh();
    });

    // شريط القطعة المختارة
    $("selRot").addEventListener("click", rotateSelected);
    $("selDup").addEventListener("click", dupSelected);
    $("selDel").addEventListener("click", removeSelected);
    if ($("selRotBtn")) $("selRotBtn").addEventListener("click", rotateSelected);
    if ($("selDelBtn")) $("selDelBtn").addEventListener("click", removeSelected);

    var sw = $("selW"), sd = $("selD");
    if (sw && sd) {
      var applySize = function () {
        var it = selected();
        if (!it) return;
        var w = Math.max(20, Math.min(400, Number(sw.value) || it.w));
        var d = Math.max(20, Math.min(400, Number(sd.value) || it.d));
        it.w = w;
        it.d = d;
        var e = RoomCalc.itemExtent(it);
        it.x = Math.min(state.room.w - e.w / 2, Math.max(e.w / 2, it.x));
        it.y = Math.min(state.room.l - e.d / 2, Math.max(e.d / 2, it.y));
        save();
        refresh();
      };
      sw.addEventListener("change", applySize);
      sd.addEventListener("change", applySize);
    }

    // تغيير اللغة بيعيد كتابة النصوص المحسوبة
    var mo = new MutationObserver(function () {
      renderLib();
      renderOpenings();
      refresh();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    // لو القفل اتقفل أو الصفحة اتقفلت قبل ما الحفظ يتأخر، بنحفظ على طول
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flush();
    });

    renderLib();
    renderOpenings();
    plan.resize();
    refresh();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
