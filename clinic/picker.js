/* ============================================================
   نبض — picker.js
   A date and a month chosen in Arabic. The browser's own date field
   prints its value in the machine's language (12/13/2026, December),
   which cuts through an Arabic screen, so the calendar is ours: Arabic
   month names, Arabic-Indic digits, week starting on Sunday.
   ============================================================ */
window.PICKER = (function () {
  'use strict';
  var C = window.NABD, UI = window.UI, esc = UI.esc, icon = UI.icon;

  // The calendar gets its own overlay, so opening it from inside another
  // sheet (a booking, say) never throws that sheet away.
  function open(html) {
    var host = document.getElementById('pickerHost');
    host.innerHTML = '<div class="backdrop pk-back"><div class="modal-card pk-card" role="dialog" aria-modal="true">' +
      '<div class="modal-body">' + html + '</div></div></div>';
    var back = host.querySelector('.backdrop');
    function shut() { host.innerHTML = ''; document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') shut(); }
    back.addEventListener('click', function (e) { if (e.target === back) shut(); });
    document.addEventListener('keydown', onKey);
    return shut;
  }

  function day(opts) {
    var value = C.isDate(opts.value) ? opts.value : C.today();
    var view = C.mKey(value);
    var shut = null;

    function grid() {
      var first = C.parseDate(view + '-01');
      var lead = first.getDay();          // 0 = Sunday, the first column
      var daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      var cells = [];
      for (var i = 0; i < lead; i++) cells.push(null);
      for (var d = 1; d <= daysInMonth; d++) {
        cells.push(C.dateKey(new Date(first.getFullYear(), first.getMonth(), d)));
      }
      while (cells.length % 7) cells.push(null);

      var rows = [];
      for (var r = 0; r < cells.length / 7; r++) {
        rows.push(cells.slice(r * 7, r * 7 + 7));
      }

      return rows.map(function (row) {
        return '<div class="pk-row">' + row.map(function (key) {
          if (!key) return '<span class="pk-day out"></span>';
          var cls = 'pk-day';
          if (key === value) cls += ' on';
          else if (key === C.today()) cls += ' today';
          return '<button class="' + cls + '" type="button" data-pk="day" data-key="' + key + '">' +
            C.arDigits(+key.slice(8)) + '</button>';
        }).join('') + '</div>';
      }).join('');
    }

    function body() {
      return '<div class="pk">' +
        '<div class="pk-head">' +
          '<button class="btn ghost icon sm" type="button" data-pk="prev" aria-label="الشهر السابق">' + icon('prev') + '</button>' +
          '<b>' + esc(C.mLabelAr(view)) + '</b>' +
          '<button class="btn ghost icon sm" type="button" data-pk="next" aria-label="الشهر التالي">' + icon('next') + '</button>' +
        '</div>' +
        '<div class="pk-dow">' + C.DAYS_AR_SHORT.map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('') + '</div>' +
        '<div class="pk-grid">' + grid() + '</div>' +
        '</div>';
    }

    var foot = '<div class="modal-foot" style="padding:10px 0 0;border:0;background:transparent">' +
      '<button class="btn" type="button" data-pk="today">النهاردة</button>' +
      '<button class="btn" type="button" data-pk="close">إلغاء</button></div>';
    var host = document.getElementById('pickerHost');
    shut = open(body() + foot);
    host.addEventListener('click', function (e) {
      var el = e.target.closest('[data-pk]');
      if (!el) return;
      var act = el.getAttribute('data-pk');
      if (act === 'close') { shut(); return; }
      if (act === 'today') { shut(); opts.onPick(C.today()); return; }
      if (act === 'prev') { view = C.mAdd(view, -1); redraw(); return; }
      if (act === 'next') { view = C.mAdd(view, 1); redraw(); return; }
      if (act === 'day') { shut(); opts.onPick(el.getAttribute('data-key')); return; }
    });

    function redraw() {
      var b = host.querySelector('.modal-body');
      if (b) b.innerHTML = body() + foot;
    }
  }

  function month(opts) {
    var value = C.isMonth(opts.value) ? opts.value : C.mNow();
    var year = +value.slice(0, 4);

    function body() {
      return '<div class="pk">' +
        '<div class="pk-head">' +
          '<button class="btn ghost icon sm" type="button" data-pk="prevyear" aria-label="السنة السابقة">' + icon('prev') + '</button>' +
          '<b>' + C.arDigits(year) + '</b>' +
          '<button class="btn ghost icon sm" type="button" data-pk="nextyear" aria-label="السنة التالية">' + icon('next') + '</button>' +
        '</div>' +
        '<div class="pk-months">' + C.MONTHS_AR.map(function (m, i) {
          var key = year + '-' + (i < 9 ? '0' + (i + 1) : (i + 1));
          var cls = 'pk-month' + (key === value ? ' on' : '') + (key === C.mNow() ? ' today' : '');
          return '<button class="' + cls + '" type="button" data-pk="month" data-key="' + key + '">' + esc(m) + '</button>';
        }).join('') + '</div>' +
        '</div>';
    }

    var footM = '<div class="modal-foot" style="padding:10px 0 0;border:0;background:transparent">' +
      '<button class="btn" type="button" data-pk="close">إلغاء</button></div>';
    var host = document.getElementById('pickerHost');
    var shut = open(body() + footM);
    host.addEventListener('click', function (e) {
      var el = e.target.closest('[data-pk]');
      if (!el) return;
      var act = el.getAttribute('data-pk');
      if (act === 'close') { shut(); return; }
      if (act === 'prevyear') { year -= 1; redraw(); return; }
      if (act === 'nextyear') { year += 1; redraw(); return; }
      if (act === 'month') { shut(); opts.onPick(el.getAttribute('data-key')); return; }
    });

    function redraw() {
      var b = host.querySelector('.modal-body');
      if (b) b.innerHTML = body() + footM;
    }
  }

  return { day: day, month: month };
})();
