/* ============================================================
   عنبر — ui.js
   الشكل: الأيقونات، التنبيهات، الشيت (النافذة اللي بتطلع من تحت)،
   والرسوم. مفيش أي حساب هنا.
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});
  var C = BR.calc;
  var esc = function (s) { return BR.core.esc(s); };

  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }

  function toast(msg, tone) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast toast--' + (tone || 'ok');
    el.innerHTML = '<span>' + esc(msg) + '</span>';
    box.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3100);
  }

  /* ---------- الشيت ---------- */
  var openCount = 0;
  function sheet(opt) {
    var host = document.getElementById('sheet-host');
    var scrim = document.getElementById('scrim');
    var wrap = document.createElement('div');
    wrap.className = 'sheet' + (opt.wide ? ' sheet--wide' : '');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', opt.title || '');
    wrap.innerHTML =
      '<div class="sheet-head">' +
      '<h2 class="sheet-title">' + esc(opt.title || '') + '</h2>' +
      '<button class="icon-btn" type="button" data-x="1" aria-label="اقفل">' + icon('x') + '</button>' +
      '</div>' +
      (opt.sub ? '<p class="sheet-sub">' + esc(opt.sub) + '</p>' : '') +
      '<div class="sheet-body">' + (opt.html || '') + '</div>' +
      (opt.footer === null ? '' :
        '<div class="sheet-foot">' +
        '<button class="btn btn--ghost" type="button" data-x="1">' + esc(opt.cancel || 'إلغاء') + '</button>' +
        '<button class="btn ' + (opt.danger ? 'btn--danger' : 'btn--primary') + '" type="button" data-ok="1">' + esc(opt.ok || 'حفظ') + '</button>' +
        '</div>');
    host.appendChild(wrap);
    scrim.classList.add('on');
    document.body.classList.add('no-scroll');
    openCount++;

    function close() {
      wrap.classList.add('out');
      openCount--;
      if (openCount <= 0) {
        openCount = 0;
        scrim.classList.remove('on');
        document.body.classList.remove('no-scroll');
      }
      setTimeout(function () { wrap.remove(); }, 200);
      document.removeEventListener('keydown', onKey);
      if (opt.onClose) opt.onClose();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) {
      var t = e.target.closest('[data-x]');
      if (t) { close(); return; }
      var ok = e.target.closest('[data-ok]');
      if (ok) {
        if (!opt.onOk) { close(); return; }
        var r = opt.onOk(wrap, close);
        if (r !== false) close();
      }
    });
    scrim.onclick = function () { if (openCount === 1) close(); };
    var first = wrap.querySelector('input,select,textarea,button[data-ok]');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) { } }, 60);
    return { el: wrap, close: close };
  }

  function confirmBox(title, body, okLabel, onOk, danger) {
    return sheet({
      title: title, html: '<p class="sheet-p">' + esc(body) + '</p>',
      ok: okLabel || 'أيوه', cancel: 'لأ', danger: !!danger, onOk: onOk
    });
  }

  /* ---------- حقول ---------- */
  function field(o) {
    var id = o.id || ('f' + Math.random().toString(36).slice(2, 8));
    var type = o.type || 'text';
    var attrs = ' id="' + id + '" name="' + esc(o.name || id) + '"';
    if (o.step) attrs += ' step="' + o.step + '"';
    if (o.min !== undefined) attrs += ' min="' + o.min + '"';
    if (o.max !== undefined) attrs += ' max="' + o.max + '"';
    if (o.inputmode) attrs += ' inputmode="' + o.inputmode + '"';
    if (o.placeholder) attrs += ' placeholder="' + esc(o.placeholder) + '"';
    if (o.value !== undefined && o.value !== null) attrs += ' value="' + esc(o.value) + '"';
    if (o.required) attrs += ' required';
    if (o.autofocus) attrs += ' autofocus';
    var input;
    if (type === 'textarea') {
      input = '<textarea class="input" rows="' + (o.rows || 2) + '"' + attrs + '>' + esc(o.value || '') + '</textarea>';
    } else if (type === 'select') {
      input = '<select class="input"' + attrs + '>' + (o.options || []).map(function (op) {
        return '<option value="' + esc(op.v) + '"' + (String(op.v) === String(o.value) ? ' selected' : '') + '>' + esc(op.t) + '</option>';
      }).join('') + '</select>';
    } else {
      input = '<input class="input" type="' + type + '"' + attrs + '>';
    }
    return '<label class="field' + (o.half ? ' field--half' : '') + '">' +
      '<span class="field-l">' + esc(o.label) + (o.hint ? '<i class="field-h">' + esc(o.hint) + '</i>' : '') + '</span>' +
      input + '</label>';
  }

  function row(html, cls) { return '<div class="frow ' + (cls || '') + '">' + html + '</div>'; }

  /* ---------- بطاقات ---------- */
  function kpi(o) {
    return '<div class="kpi kpi--' + (o.tone || 'plain') + '">' +
      '<span class="kpi-l">' + esc(o.label) + '</span>' +
      '<b class="kpi-v">' + (o.html || esc(o.value)) + '</b>' +
      (o.sub ? '<span class="kpi-s">' + esc(o.sub) + '</span>' : '') +
      '</div>';
  }

  function alertCard(a) {
    var ic = a.level === 'danger' ? 'alert' : (a.level === 'warn' ? 'alert' : 'info');
    return '<div class="alert alert--' + a.level + '">' +
      '<span class="alert-ic">' + icon(ic) + '</span>' +
      '<span class="alert-tx"><b>' + esc(a.title) + '</b>' + (a.body ? '<i>' + esc(a.body) + '</i>' : '') + '</span>' +
      '</div>';
  }

  function empty(title, body, btnLabel, href) {
    return '<div class="empty">' +
      '<div class="empty-art">' + icon('chick') + '</div>' +
      '<h3>' + esc(title) + '</h3>' +
      (body ? '<p>' + esc(body) + '</p>' : '') +
      (btnLabel ? '<a class="btn btn--primary" href="' + href + '">' + esc(btnLabel) + '</a>' : '') +
      '</div>';
  }

  /* ---------- رسوم SVG ---------- */
  function lineChart(opt) {
    var W = 640, H = opt.height || 220, pad = { t: 14, r: 16, b: 26, l: 44 };
    var series = opt.series.filter(function (s) { return s.points && s.points.length; });
    if (!series.length) return '<div class="chart-empty">مفيش بيانات كفاية للرسم لسه</div>';
    var xs = [], ys = [0];
    series.forEach(function (s) {
      s.points.forEach(function (p) { xs.push(p.x); ys.push(p.y); });
    });
    var xMin = opt.xMin !== undefined ? opt.xMin : Math.min.apply(null, xs);
    var xMax = opt.xMax !== undefined ? opt.xMax : Math.max.apply(null, xs);
    if (xMax === xMin) xMax = xMin + 1;
    var yMax = opt.yMax !== undefined ? opt.yMax : Math.max.apply(null, ys) * 1.12;
    if (yMax <= 0) yMax = 1;
    var iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    function X(v) { return pad.l + (v - xMin) / (xMax - xMin) * iw; }
    function Y(v) { return pad.t + ih - (v / yMax) * ih; }

    var grid = '';
    for (var g = 0; g <= 4; g++) {
      var val = yMax * g / 4, y = Y(val);
      grid += '<line x1="' + pad.l + '" y1="' + y.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + y.toFixed(1) + '" class="grid"/>' +
        '<text x="' + (pad.l - 8) + '" y="' + (y + 4).toFixed(1) + '" class="axis" text-anchor="end">' + C.fmtNum(val, opt.dec || 0) + '</text>';
    }
    var xTicks = '';
    var steps = Math.min(7, Math.max(2, Math.round(xMax - xMin) + 1));
    for (var i = 0; i <= steps; i++) {
      var xv = xMin + (xMax - xMin) * i / steps;
      xTicks += '<text x="' + X(xv).toFixed(1) + '" y="' + (H - 8) + '" class="axis" text-anchor="middle">' + C.fmtNum(xv, 0) + '</text>';
    }
    var paths = series.map(function (s) {
      var d = s.points.map(function (p, idx) {
        return (idx ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1);
      }).join(' ');
      var area = s.fill ? '<path d="' + d + ' L' + X(s.points[s.points.length - 1].x).toFixed(1) + ' ' + Y(0) + ' L' + X(s.points[0].x).toFixed(1) + ' ' + Y(0) + ' Z" class="area" style="fill:' + s.color + '"/>' : '';
      var dots = s.points.map(function (p) {
        return '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="2.6" style="fill:' + s.color + '"/>';
      }).join('');
      return area + '<path d="' + d + '" class="line" style="stroke:' + s.color + '"/>' + (s.dots === false ? '' : dots);
    }).join('');
    var legend = series.map(function (s) {
      return '<span class="lg"><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>';
    }).join('');
    return '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opt.label || 'رسم') + '">' +
      grid + xTicks + paths + '</svg><div class="legend">' + legend + '</div></div>';
  }

  function barChart(items, opt) {
    opt = opt || {};
    if (!items.length) return '<div class="chart-empty">مفيش بيانات</div>';
    var max = Math.max.apply(null, items.map(function (i) { return i.value; })) || 1;
    return '<div class="bars">' + items.map(function (i) {
      var w = Math.max(2, Math.round(i.value / max * 100));
      return '<div class="bar"><span class="bar-l">' + esc(i.label) + '</span>' +
        '<span class="bar-track"><i style="width:' + w + '%;background:' + (i.color || 'var(--accent)') + '"></i></span>' +
        '<b class="bar-v">' + esc(i.text !== undefined ? i.text : C.fmtNum(i.value, opt.dec || 0)) + '</b></div>';
    }).join('') + '</div>';
  }

  function gauge(pct, label, tone) {
    var p = Math.max(0, Math.min(100, pct || 0));
    return '<div class="gauge gauge--' + (tone || 'ok') + '"><div class="gauge-fill" style="width:' + p.toFixed(1) + '%"></div>' +
      (label ? '<span>' + esc(label) + '</span>' : '') + '</div>';
  }

  BR.ui = {
    icon: icon, toast: toast, sheet: sheet, confirm: confirmBox,
    field: field, row: row, kpi: kpi, alertCard: alertCard, empty: empty,
    lineChart: lineChart, barChart: barChart, gauge: gauge
  };
})(typeof window !== 'undefined' ? window : globalThis);
