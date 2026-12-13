/* ============================================================
   نبض — print.js
   Three sheets: the receipt (80mm thermal and A4), the prescription
   (A4), and the report (A4). Each one is plain HTML with its own
   inline styles, so it prints the same whatever the screen looks like.
   ============================================================ */
window.PRINT = (function () {
  'use strict';
  var C = window.NABD, UI = window.UI, esc = UI.esc;

  function head(state, big) {
    var s = state.settings || {};
    var name = s.clinicName || 'العيادة';
    var doc = [s.doctorName, s.specialty].filter(Boolean).join(' — ');
    return '<div style="text-align:center;border-bottom:1.5px solid #000;padding-bottom:6px;margin-bottom:8px">' +
      '<div style="font-size:' + (big ? '17px' : '15px') + ';font-weight:700;letter-spacing:0">' + esc(name) + '</div>' +
      (doc ? '<div style="font-size:11px;margin-top:1px">' + esc(doc) + '</div>' : '') +
      (s.phone ? '<div style="font-size:11px;direction:ltr">' + esc(s.phone) + '</div>' : '') +
      (s.address ? '<div style="font-size:10px;color:#333">' + esc(s.address) + '</div>' : '') +
      '</div>';
  }

  function foot() {
    return '<div style="margin-top:10px;padding-top:6px;border-top:1px dashed #999;' +
      'text-align:center;font-size:9.5px;color:#444">شكراً لزيارتكم · البيانات محفوظة على جهاز العيادة</div>';
  }

  function money(p) { return C.fmtP(p) + ' ج.م'; }

  /* ---------- receipt ---------- */
  // One payment, printed at 80mm. It names the visits the money settled, so
  // the patient can see exactly which day it went against.
  function receipt(state, payment, patient) {
    var al = C.allocate(state);
    var parts = (al.partsByPayment[payment.id] || []).slice();
    var acc = C.patientAccount(state, payment.patientId);
    var rows = parts.map(function (p) {
      return '<tr><td style="padding:3px 0">' + esc(C.fmtDate(p.date)) +
        (p.credit ? ' <span style="font-size:9px">(رصيد)</span>' : '') + '</td>' +
        '<td style="padding:3px 0;text-align:left;direction:ltr">' + C.fmtP(p.amountP) + '</td></tr>';
    }).join('');

    return '<div class="sheet" style="width:80mm;max-width:100%;margin:0 auto;font-size:11.5px;color:#000;' +
      'font-family:var(--body);line-height:1.5">' +
      head(state) +
      '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:6px">' +
        '<span>إيصال رقم <b style="direction:ltr;display:inline-block">#' + esc(payment.no) + '</b></span>' +
        '<span>' + esc(C.fmtDate(payment.date)) + '</span>' +
      '</div>' +
      '<div style="border-top:1px solid #000;border-bottom:1px solid #000;padding:5px 0;margin-bottom:6px">' +
        '<div>المريض: <b>' + esc(patient ? patient.name : '—') + '</b></div>' +
        (patient && patient.code ? '<div style="font-size:10.5px">كود: ' + esc(patient.code) + '</div>' : '') +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:11px">' +
        '<thead><tr><th style="text-align:right;font-size:10px;color:#333;border-bottom:1px solid #ccc;padding-bottom:2px">عن زيارة</th>' +
        '<th style="text-align:left;font-size:10px;color:#333;border-bottom:1px solid #ccc;padding-bottom:2px">المبلغ</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="2" style="padding:4px 0;color:#555">دفعة على الحساب</td></tr>') + '</tbody>' +
      '</table>' +
      '<div style="display:flex;justify-content:space-between;border-top:1.5px solid #000;margin-top:5px;padding-top:5px;' +
        'font-size:14px;font-weight:700">' +
        '<span>المدفوع</span><span style="direction:ltr">' + C.fmtP(payment.amountP) + ' ج.م</span>' +
      '</div>' +
      '<div style="font-size:10.5px;margin-top:3px">طريقة الدفع: ' +
        (payment.method === 'wallet' ? 'محفظة إلكترونية' : 'كاش') + '</div>' +
      '<div style="font-size:10.5px;margin-top:4px;border-top:1px dashed #999;padding-top:4px">' +
        'إجمالي المستحق عليه: <b style="direction:ltr;display:inline-block">' + C.fmtP(acc.chargedP) + '</b> ج.م<br>' +
        'إجمالي المدفوع: <b style="direction:ltr;display:inline-block">' + C.fmtP(acc.paidP) + '</b> ج.م<br>' +
        'المتبقي: <b style="direction:ltr;display:inline-block">' + C.fmtP(acc.arrearsP) + '</b> ج.م' +
        (acc.creditP > 0 ? '<br>رصيد له: <b style="direction:ltr;display:inline-block">' + C.fmtP(acc.creditP) + '</b> ج.م' : '') +
      '</div>' +
      (payment.note ? '<div style="font-size:10px;margin-top:4px">ملاحظة: ' + esc(payment.note) + '</div>' : '') +
      foot() +
      '</div>';
  }

  /* ---------- prescription ---------- */
  function rx(state, visit, patient) {
    var lines = (visit.rx || []).filter(function (r) { return String(r.drug || '').trim(); });
    var rows = lines.map(function (r, i) {
      return '<tr>' +
        '<td style="padding:7px 6px;border-bottom:1px solid #ddd;width:22px;color:#555;font-size:11px">' + (i + 1) + '</td>' +
        '<td style="padding:7px 6px;border-bottom:1px solid #ddd">' +
          '<div style="font-weight:600;font-size:13.5px">' + esc(r.drug) + '</div>' +
          (r.dose ? '<div style="font-size:11.5px;color:#222">' + esc(r.dose) + '</div>' : '') +
          (r.note ? '<div style="font-size:10.5px;color:#555">' + esc(r.note) + '</div>' : '') +
        '</td>' +
        '<td style="padding:7px 6px;border-bottom:1px solid #ddd;text-align:left;font-size:11.5px;white-space:nowrap">' +
          (r.days ? esc(r.days) + ' يوم' : '') + '</td>' +
      '</tr>';
    }).join('');

    var ageTxt = patient && patient.ageYears ? patient.ageYears + ' سنة' : '';

    return '<div class="sheet" style="width:100%;max-width:190mm;margin:0 auto;font-size:12px;color:#000;' +
      'font-family:var(--body);line-height:1.6">' +
      head(state, true) +
      '<div style="display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #000;' +
        'padding-bottom:6px;margin-bottom:12px;font-size:11.5px">' +
        '<span>المريض: <b>' + esc(patient ? patient.name : '—') + '</b>' +
          (ageTxt ? ' · ' + esc(ageTxt) : '') + '</span>' +
        '<span>' + esc(C.longDate(visit.date)) + '</span>' +
      '</div>' +
      '<div style="display:inline-block;font-size:22px;font-weight:700;margin-bottom:6px;color:#0a7d74">Rx</div>' +
      (visit.dx ? '<div style="font-size:11.5px;margin-bottom:8px"><span style="color:#555">التشخيص: </span>' +
        esc(visit.dx) + '</div>' : '') +
      (rows
        ? '<table style="width:100%;border-collapse:collapse">' + rows + '</table>'
        : '<div style="border:1px dashed #bbb;border-radius:6px;padding:22px;text-align:center;color:#666;font-size:12px">' +
          'مفيش أدوية متسجلة في الزيارة دي.</div>') +
      (visit.notes ? '<div style="margin-top:12px;font-size:11.5px"><span style="color:#555">تعليمات: </span>' +
        esc(visit.notes) + '</div>' : '') +
      '<div style="margin-top:34px;display:flex;justify-content:space-between;align-items:flex-end;font-size:11px;color:#333">' +
        '<div style="border-top:1px solid #000;padding-top:4px;min-width:120px;text-align:center">توقيع الطبيب</div>' +
        '<div>' + esc(state.settings.doctorName || '') + '</div>' +
      '</div>' +
      '</div>';
  }

  /* ---------- report ---------- */
  function line(label, value, strong) {
    return '<tr' + (strong ? ' style="font-weight:700;background:#f2f2f2"' : '') + '>' +
      '<td style="padding:5px 8px;border-bottom:1px solid #e2e2e2">' + esc(label) + '</td>' +
      '<td style="padding:5px 8px;border-bottom:1px solid #e2e2e2;text-align:left;direction:ltr">' + esc(value) + '</td></tr>';
  }

  function report(state, kind, key) {
    var title, rows, sub;
    if (kind === 'day') {
      var d = C.dayReport(state, key);
      title = 'تقرير يوم ' + C.longDate(key);
      sub = d.visits + ' موعد';
      rows =
        line('عدد المواعيد', String(d.visits)) +
        line('خلصوا', String(d.count.done)) +
        line('منتظرين', String(d.count.waiting)) +
        line('مجوش', String(d.count.noshow)) +
        line('ملغيين', String(d.count.cancelled)) +
        line('مستحق على زيارات اليوم', C.fmtP(d.chargedP) + ' ج.م') +
        line('محصّل اليوم', C.fmtP(d.collectedP) + ' ج.م', true) +
        line('كاش', C.fmtP(d.byMethod.cash) + ' ج.م') +
        line('محفظة', C.fmtP(d.byMethod.wallet) + ' ج.م') +
        line('متوسط الكشف', C.fmtP(d.avgFeeP) + ' ج.م') +
        line('مرضى جدد', String(d.newPatients)) +
        line('إجمالي المتأخرات', C.fmtP(d.arrearsP) + ' ج.م', true);
    } else {
      var m = C.monthReport(state, key);
      title = 'تقرير شهر ' + C.mLabel(key);
      sub = m.visits + ' موعد في ' + m.openDays + ' يوم عمل';
      rows =
        line('عدد المواعيد', String(m.visits)) +
        line('خلصوا', String(m.count.done)) +
        line('مجوش', String(m.count.noshow)) +
        line('ملغيين', String(m.count.cancelled)) +
        line('مستحق على زيارات الشهر', C.fmtP(m.chargedP) + ' ج.م') +
        line('محصّل من زيارات الشهر', C.fmtP(m.settledP) + ' ج.م') +
        line('إجمالي المحصّل في الشهر', C.fmtP(m.collectedP) + ' ج.م', true) +
        line('كاش', C.fmtP(m.byMethod.cash) + ' ج.م') +
        line('محفظة', C.fmtP(m.byMethod.wallet) + ' ج.م') +
        line('متوسط الكشف', C.fmtP(m.avgFeeP) + ' ج.م') +
        line('متوسط التحصيل في يوم العمل', C.fmtP(m.avgPerDayP) + ' ج.م') +
        line('مرضى جدد', String(m.newPatients)) +
        line('مرضى اتشافوا', String(m.activePatients)) +
        line('إجمالي المتأخرات', C.fmtP(m.arrearsP) + ' ج.م', true);
    }

    return '<div class="sheet" style="width:100%;max-width:190mm;margin:0 auto;font-size:12px;color:#000;' +
      'font-family:var(--body);line-height:1.6">' +
      head(state, true) +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">' +
        '<div style="font-size:15px;font-weight:700">' + esc(title) + '</div>' +
        '<div style="font-size:10.5px;color:#555">' + esc(sub) + '</div>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12px">' + rows + '</table>' +
      '<div style="margin-top:12px;font-size:9.5px;color:#666;border-top:1px dashed #999;padding-top:6px">' +
        'طُبع في ' + esc(C.fmtDate(C.today())) + ' — كل رقم هنا محسوب من الزيارات والإيصالات المسجلة على الجهاز.' +
      '</div>' +
      '</div>';
  }

  return { receipt: receipt, rx: rx, report: report, money: money };
})();
