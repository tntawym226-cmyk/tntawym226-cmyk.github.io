/* «صمّم أوضتك» — الرسم والتحريك.
 *
 * المخطط بيتـرسم على canvas بمقياس واحد للاتجاهين: نفس عدد البكسلات لكل
 * سنتيمتر أفقي ورأسي، فاللي على الشاشة بيمثل الأوضة بنسبها الحقيقية.
 * المسطرة تحت بتقول المقياس، ومربعات الشبكة بتقول المسافة.
 */
(function () {
  "use strict";

  var INK = "#16324f";
  var INK_SOFT = "rgba(22,50,79,.55)";
  var WALL = "#2c4661";
  var ACCENT = "#0e7c86";
  var PAPER = "#fdfcf8";
  var LINE = "rgba(22,50,79,.10)";
  var LINE_2 = "rgba(22,50,79,.18)";
  var BAD = "#c0392b";

  var GLYPH = {
    bed: "bed",
    bed2: "bed",
    wardrobe: "wardrobe",
    sofa: "sofa",
    table: "table",
    desk: "desk",
    dresser: "dresser",
    rug: "rug",
    chair: "chair",
    tv: "tv"
  };

  var FILL = {
    bed: "rgba(14,124,134,.10)",
    bed2: "rgba(14,124,134,.10)",
    wardrobe: "rgba(93,74,44,.10)",
    sofa: "rgba(150,80,40,.10)",
    table: "rgba(93,74,44,.10)",
    desk: "rgba(93,74,44,.08)",
    dresser: "rgba(93,74,44,.10)",
    rug: "rgba(14,124,134,.07)",
    chair: "rgba(93,74,44,.08)",
    tv: "rgba(22,50,79,.08)"
  };

  function fmt(cm) {
    var m = cm / 100;
    var s = m >= 10 ? m.toFixed(1) : m.toFixed(2);
    return s.replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");
  }

  function Plan(canvas, opts) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.getState = opts.getState;
    this.onSelect = opts.onSelect || function () {};
    this.onChange = opts.onChange || function () {};
    this.sel = null;
    this.drag = null;
    this.cw = 0;
    this.ch = 0;
    this.view = { px: 1, ox: 0, oy: 0 };
    window.__plan = this;
    this._bind();
  }

  Plan.prototype._bind = function () {
    var self = this;
    var cv = this.cv;

    cv.addEventListener("pointerdown", function (e) {
      var st = self.getState();
      var p = self.toCm(e.clientX, e.clientY);
      var hit = self.hitTest(p.x, p.y);
      if (hit) {
        self.select(hit.id);
        var it = hit;
        self.drag = {
          id: it.id,
          dx: p.x - it.x,
          dy: p.y - it.y,
          moved: false,
          pointer: e.pointerId
        };
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        cv.classList.add("is-dragging");
      } else {
        self.select(null);
      }
      e.preventDefault();
    });

    cv.addEventListener("pointermove", function (e) {
      if (!self.drag) return;
      var st = self.getState();
      var p = self.toCm(e.clientX, e.clientY);
      var it = null;
      for (var i = 0; i < st.items.length; i++) {
        if (st.items[i].id === self.drag.id) it = st.items[i];
      }
      if (!it) return;
      var snap = st.opt.snap || 5;
      var ext = RoomCalc.itemExtent(it);
      var nx = p.x - self.drag.dx;
      var ny = p.y - self.drag.dy;
      if (st.opt.snapOn) {
        nx = Math.round(nx / snap) * snap;
        ny = Math.round(ny / snap) * snap;
      }
      nx = Math.min(st.room.w - ext.w / 2, Math.max(ext.w / 2, nx));
      ny = Math.min(st.room.l - ext.d / 2, Math.max(ext.d / 2, ny));
      if (nx !== it.x || ny !== it.y) {
        it.x = Math.round(nx * 10) / 10;
        it.y = Math.round(ny * 10) / 10;
        self.drag.moved = true;
        self.draw();
        self.onChange(true);
      }
      e.preventDefault();
    });

    function end(e) {
      if (!self.drag) return;
      var moved = self.drag.moved;
      self.drag = null;
      cv.classList.remove("is-dragging");
      try { cv.releasePointerCapture(e.pointerId); } catch (err) {}
      if (moved) self.onChange(false);
    }
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);

    // لوحة المفاتيح: الأسهم بتحرّك القطعة المختارة ٥ سم، R بيلفها
    document.addEventListener("keydown", function (e) {
      if (!self.sel) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
      var st = self.getState();
      var it = null;
      for (var i = 0; i < st.items.length; i++) if (st.items[i].id === self.sel) it = st.items[i];
      if (!it) return;
      var step = e.shiftKey ? 25 : 5;
      var ext = RoomCalc.itemExtent(it);
      var moved = true;
      if (e.key === "ArrowLeft") it.x = Math.max(ext.w / 2, it.x - step);
      else if (e.key === "ArrowRight") it.x = Math.min(st.room.w - ext.w / 2, it.x + step);
      else if (e.key === "ArrowUp") it.y = Math.max(ext.d / 2, it.y - step);
      else if (e.key === "ArrowDown") it.y = Math.min(st.room.l - ext.d / 2, it.y + step);
      else if (e.key === "r" || e.key === "R") it.rot = (it.rot + 90) % 360;
      else moved = false;
      if (!moved) return;
      e.preventDefault();
      self.draw();
      self.onChange(false);
    });

    if (typeof ResizeObserver !== "undefined") {
      var ro = new ResizeObserver(function () { self.resize(); });
      ro.observe(this.cv.parentNode);
    } else {
      window.addEventListener("resize", function () { self.resize(); });
    }
  };

  Plan.prototype.resize = function () {
    var box = this.cv.parentNode.getBoundingClientRect();
    var dpr = Math.min(2.5, window.devicePixelRatio || 1);
    var w = Math.max(200, Math.round(box.width));
    var h = Math.max(220, Math.round(box.height));
    this.cw = w;
    this.ch = h;
    this.cv.width = Math.round(w * dpr);
    this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + "px";
    this.cv.style.height = h + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  };

  Plan.prototype.toCm = function (clientX, clientY) {
    var r = this.cv.getBoundingClientRect();
    return {
      x: (clientX - r.left - this.view.ox) / this.view.px,
      y: (clientY - r.top - this.view.oy) / this.view.px
    };
  };

  Plan.prototype.hitTest = function (x, y) {
    var st = this.getState();
    for (var i = st.items.length - 1; i >= 0; i--) {
      var it = st.items[i];
      var e = RoomCalc.itemExtent(it);
      if (
        x >= it.x - e.w / 2 && x <= it.x + e.w / 2 &&
        y >= it.y - e.d / 2 && y <= it.y + e.d / 2
      ) return it;
    }
    return null;
  };

  Plan.prototype.select = function (id) {
    this.sel = id;
    this.draw();
    this.onSelect(id);
  };

  Plan.prototype.draw = function () {
    var st = this.getState();
    var ctx = this.ctx;
    var cw = this.cw, ch = this.ch;
    if (!cw || !ch) return;

    var rw = Math.max(50, st.room.w), rl = Math.max(50, st.room.l);
    var padX = cw < 520 ? 34 : 58;
    var padTop = 56, padBottom = 64;
    var px = Math.min((cw - padX * 2) / rw, (ch - padTop - padBottom) / rl);
    px = Math.max(0.02, px);
    var ox = (cw - rw * px) / 2;
    var oy = padTop + (ch - padTop - padBottom - rl * px) / 2;
    this.view = { px: px, ox: ox, oy: oy };

    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, cw, ch);

    // أرضية الأوضة، وبعدين الشبكة عليها، وبعدين الحيطة فوق الكل
    ctx.save();
    ctx.translate(ox, oy);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, rw * px, rl * px);
    ctx.strokeStyle = "rgba(22,50,79,.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, rw * px - 1, rl * px - 1);

    this._grid(ctx, cw, ch, px, 0, 0, rw, rl, st);

    this._walls(ctx, st, rw, rl, px);
    this._openings(ctx, st, rw, rl, px);
    this._dims(ctx, st, rw, rl, px);

    // الأثاث
    var self = this;
    st.items.forEach(function (it) {
      self._item(ctx, it, px, it.id === self.sel);
    });

    ctx.restore();

    this._scalebar(ctx, cw, ch, px);
  };

  Plan.prototype._grid = function (ctx, cw, ch, px, ox, oy, rw, rl, st) {
    if (!st.opt.grid) return;
    var steps = [10, 20, 25, 50, 100, 200, 500];
    var step = 100;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] * px >= 9) { step = steps[i]; break; }
    }
    var major = step * 5;
    ctx.save();
    ctx.lineWidth = 1;
    var x, y;
    for (x = 0; x <= rw + 0.01; x += step) {
      var isMajor = Math.abs((x / major) - Math.round(x / major)) < 1e-6;
      ctx.strokeStyle = isMajor ? LINE_2 : LINE;
      ctx.beginPath();
      ctx.moveTo(Math.round(ox + x * px) + 0.5, oy);
      ctx.lineTo(Math.round(ox + x * px) + 0.5, oy + rl * px);
      ctx.stroke();
    }
    for (y = 0; y <= rl + 0.01; y += step) {
      var isMajorY = Math.abs((y / major) - Math.round(y / major)) < 1e-6;
      ctx.strokeStyle = isMajorY ? LINE_2 : LINE;
      ctx.beginPath();
      ctx.moveTo(ox, Math.round(oy + y * px) + 0.5);
      ctx.lineTo(ox + rw * px, Math.round(oy + y * px) + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  };

  /* الحيطة بتترسم برّه الأوضة، فالمساحة اللي جوه هي مساحة الأوضة بالظبط. */
  Plan.prototype._walls = function (ctx, st, rw, rl, px) {
    var t = Math.max(4, Math.min(14, 10 * px));
    var W = rw * px, H = rl * px;
    ctx.save();
    ctx.fillStyle = WALL;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(-t, -t, W + t * 2, t);        // شمال
    ctx.fillRect(-t, H, W + t * 2, t);         // جنوب
    ctx.fillRect(-t, 0, t, H);                 // غرب
    ctx.fillRect(W, 0, t, H);                  // شرق
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#16324f";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-t, -t + 0.7); ctx.lineTo(W + t, -t + 0.7);
    ctx.moveTo(-t, H + t - 0.7); ctx.lineTo(W + t, H + t - 0.7);
    ctx.moveTo(-t + 0.7, -t); ctx.lineTo(-t + 0.7, H + t);
    ctx.moveTo(W + t - 0.7, -t); ctx.lineTo(W + t - 0.7, H + t);
    ctx.stroke();
    ctx.restore();
  };

  Plan.prototype._openings = function (ctx, st, rw, rl, px) {
    var t = Math.max(4, Math.min(14, 10 * px));
    var W = rw * px, H = rl * px;
    var self = this;
    ctx.save();
    (st.openings || []).forEach(function (o) {
      var len = o.wall === "n" || o.wall === "s" ? rw : rl;
      var off = Math.max(0, Math.min(len, o.off));
      var w = Math.min(o.w, len - off);
      if (w <= 0) return;
      var a = off * px, b = w * px;

      if (o.type === "door") {
        // الباب: فتحة في الحيطة + قوس الفتح
        ctx.fillStyle = PAPER;
        if (o.wall === "n") ctx.fillRect(a, -t - 1, b, t + 2);
        if (o.wall === "s") ctx.fillRect(a, H - 1, b, t + 2);
        if (o.wall === "w") ctx.fillRect(-t - 1, a, t + 2, b);
        if (o.wall === "e") ctx.fillRect(W - 1, a, t + 2, b);
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (o.wall === "n") {
          ctx.moveTo(a, 0); ctx.lineTo(a, b); ctx.arc(a, 0, b, Math.PI / 2, 0, true);
        } else if (o.wall === "s") {
          ctx.moveTo(a, H); ctx.lineTo(a, H - b); ctx.arc(a, H, b, -Math.PI / 2, 0, false);
        } else if (o.wall === "w") {
          ctx.moveTo(0, a); ctx.lineTo(b, a); ctx.arc(0, a, b, 0, Math.PI / 2, false);
        } else {
          ctx.moveTo(W, a); ctx.lineTo(W - b, a); ctx.arc(W, a, b, Math.PI, Math.PI / 2, true);
        }
        ctx.stroke();
      } else {
        // الشباك: الفتحة + خطين رقيقين
        ctx.fillStyle = "#ffffff";
        if (o.wall === "n") ctx.fillRect(a, -t - 1, b, t + 2);
        if (o.wall === "s") ctx.fillRect(a, H - 1, b, t + 2);
        if (o.wall === "w") ctx.fillRect(-t - 1, a, t + 2, b);
        if (o.wall === "e") ctx.fillRect(W - 1, a, t + 2, b);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        var mid = t / 2;
        ctx.beginPath();
        if (o.wall === "n") { ctx.moveTo(a, -mid); ctx.lineTo(a + b, -mid); }
        if (o.wall === "s") { ctx.moveTo(a, H + mid); ctx.lineTo(a + b, H + mid); }
        if (o.wall === "w") { ctx.moveTo(-mid, a); ctx.lineTo(-mid, a + b); }
        if (o.wall === "e") { ctx.moveTo(W + mid, a); ctx.lineTo(W + mid, a + b); }
        ctx.stroke();
      }
    });
    ctx.restore();
  };

  Plan.prototype._dims = function (ctx, st, rw, rl, px) {
    var W = rw * px, H = rl * px;
    var gap = 26;
    ctx.save();
    ctx.strokeStyle = INK_SOFT;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1;
    ctx.font = "600 12px Cairo, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // الطول (فوق)
    var y1 = -gap;
    ctx.beginPath();
    ctx.moveTo(0, y1); ctx.lineTo(W, y1);
    ctx.moveTo(0, y1 - 4); ctx.lineTo(0, y1 + 4);
    ctx.moveTo(W, y1 - 4); ctx.lineTo(W, y1 + 4);
    ctx.stroke();
    var lt = fmt(st.room.w) + " م";
    ctx.fillStyle = PAPER;
    var lw = ctx.measureText(lt).width + 12;
    ctx.fillRect(W / 2 - lw / 2, y1 - 9, lw, 18);
    ctx.fillStyle = INK;
    ctx.fillText(lt, W / 2, y1);

    // العرض (على الشمال)
    var x1 = -gap;
    ctx.strokeStyle = INK_SOFT;
    ctx.beginPath();
    ctx.moveTo(x1, 0); ctx.lineTo(x1, H);
    ctx.moveTo(x1 - 4, 0); ctx.lineTo(x1 + 4, 0);
    ctx.moveTo(x1 - 4, H); ctx.lineTo(x1 + 4, H);
    ctx.stroke();
    ctx.save();
    ctx.translate(x1, H / 2);
    ctx.rotate(-Math.PI / 2);
    var wt = fmt(st.room.l) + " م";
    ctx.fillStyle = PAPER;
    var ww = ctx.measureText(wt).width + 12;
    ctx.fillRect(-ww / 2, -9, ww, 18);
    ctx.fillStyle = INK;
    ctx.fillText(wt, 0, 0);
    ctx.restore();
    ctx.restore();
  };

  Plan.prototype._scalebar = function (ctx, cw, ch, px) {
    var m = 100 * px;
    var len = m;
    var label = "١ متر";
    if (m < 60) { len = m * 2; label = "٢ متر"; }
    if (m > 220) { len = m / 2; label = "٥٠ سم"; }
    var x = 18, y = ch - 16;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + len, y);
    ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
    ctx.moveTo(x + len, y - 5); ctx.lineTo(x + len, y + 5);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "600 11px Cairo, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(label, x, y - 8);
    ctx.restore();
  };

  Plan.prototype._item = function (ctx, it, px, selected) {
    var e = RoomCalc.itemExtent(it);
    var W = e.w * px, D = e.d * px;
    var w = it.w * px, d = it.d * px;
    var cx = it.x * px, cy = it.y * px;
    var g = GLYPH[it.t] || "table";
    var r = Math.min(6, w / 6, d / 6);
    var rot = ((it.rot || 0) % 360) * Math.PI / 180;

    // القطعة بتترسم في إحداثياتها هي، وبعدين تتلف — فالرسمة بتلف معاها
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    var x = -w / 2, y = -d / 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, d, r);
    else ctx.rect(x, y, w, d);
    ctx.fillStyle = FILL[it.t] || "rgba(22,50,79,.06)";
    ctx.fill();
    ctx.lineWidth = selected ? 2 : 1.3;
    ctx.strokeStyle = selected ? ACCENT : "rgba(22,50,79,.55)";
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, d);
    ctx.clip();
    ctx.strokeStyle = "rgba(22,50,79,.30)";
    ctx.lineWidth = 1;
    var pad = Math.min(w, d) * 0.16;
    if (g === "bed") {
      var pw = Math.min(w * 0.72, d * 0.34);
      ctx.beginPath();
      ctx.rect(x + (w - pw) / 2, y + pad * 0.6, pw, d * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + pad, y + d * 0.34);
      ctx.lineTo(x + w - pad, y + d * 0.34);
      ctx.stroke();
    } else if (g === "wardrobe") {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, y + pad * 0.5);
      ctx.lineTo(x + w * 0.5, y + d - pad * 0.5);
      ctx.stroke();
      for (var i = 1; i < 4; i++) {
        var xx = x + (w * i) / 4;
        ctx.beginPath();
        ctx.moveTo(xx, y + pad * 0.9);
        ctx.lineTo(xx, y + d * 0.42);
        ctx.stroke();
      }
    } else if (g === "sofa") {
      ctx.beginPath();
      ctx.moveTo(x + pad, y + d * 0.3);
      ctx.lineTo(x + w - pad, y + d * 0.3);
      ctx.moveTo(x + w / 2, y + d * 0.3);
      ctx.lineTo(x + w / 2, y + d - pad * 0.5);
      ctx.stroke();
    } else if (g === "table") {
      ctx.beginPath();
      ctx.rect(x + pad, y + pad, w - pad * 2, d - pad * 2);
      ctx.stroke();
    } else if (g === "desk") {
      ctx.beginPath();
      ctx.moveTo(x + pad, y + d * 0.62);
      ctx.lineTo(x + w - pad, y + d * 0.62);
      ctx.stroke();
    } else if (g === "dresser") {
      ctx.beginPath();
      ctx.moveTo(x + pad, y + d / 2);
      ctx.lineTo(x + w - pad, y + d / 2);
      ctx.stroke();
    } else if (g === "rug") {
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.rect(x + pad * 0.7, y + pad * 0.7, w - pad * 1.4, d - pad * 1.4);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (g === "chair") {
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, d) * 0.3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (g === "tv") {
      ctx.beginPath();
      ctx.moveTo(x + pad, y + d * 0.4);
      ctx.lineTo(x + w - pad, y + d * 0.4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // الاسم أفقي دايمًا، في نص القطعة، وبخلفية فاتحة تخلّيه مقروء
    var label = it.name || "";
    if (label && W > 46 && D > 22) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var size = Math.min(12, Math.max(9, D * 0.15));
      var maxW = W - 8;
      ctx.font = "600 " + size + "px Cairo, system-ui, sans-serif";
      if (ctx.measureText(label).width > maxW) {
        // خط أصغر، ولو لسه مش داخل، الاسم بيتشال بدل ما يتقص
        size = 8;
        ctx.font = "600 " + size + "px Cairo, system-ui, sans-serif";
        if (ctx.measureText(label).width > maxW) {
          ctx.restore();
          return;
        }
      }
      var txt = label;
      var ty = cy + Math.min(D / 2 - 10, Math.max(-D / 2 + 10, 0));
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(255,255,255,.92)";
      ctx.strokeText(txt, cx, ty);
      ctx.fillStyle = "rgba(22,50,79,.78)";
      ctx.fillText(txt, cx, ty);
      ctx.restore();
    }
  };

  /* صورة المخطط كـ PNG — للتنزيل أو للمشاركة. */
  Plan.prototype.toPNG = function () {
    return this.cv.toDataURL("image/png");
  };

  window.Plan = Plan;
})();
