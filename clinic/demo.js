/* ============================================================
   نبض — demo.js
   ?demo=1 بيفتح عيادة تجريبية مليانة، للعرض بس:
   - البيانات بتتبني في الذاكرة، ومفيش أي كتابة على الجهاز أو السيرفر
   - أي تعديل في الديمو مابيتحفظش (app.js بيقفل الحفظ في وضع الديمو)
   - الوضع العادي (?demo مش موجود) مابيتغيّرش خالص
   ============================================================ */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  if (q.get('demo') !== '1') return;

  window.NABD_DEMO = true;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function daysAgo(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }
  function at(n, hh, mm) { var d = daysAgo(n); d.setHours(hh, mm, 0, 0); return d; }
  var TODAY = iso(daysAgo(0));

  var NAMES = [
    ['محمد عبد الرحمن', 54, 'm', '01001234567'], ['فاطمة السيد', 41, 'f', '01112345678'],
    ['حسن عليوة', 62, 'm', '01223456789'], ['سعاد مصطفى', 35, 'f', '01034567890'],
    ['كريم الشاذلي', 28, 'm', '01145678901'], ['نادية فهمي', 47, 'f', '01256789012'],
    ['عمرو حسين', 58, 'm', '01067890123'], ['هدى رمضان', 33, 'f', '01178901234'],
    ['طارق منصور', 66, 'm', '01289012345'], ['ياسمين عادل', 24, 'f', '01090123456'],
    ['سيد إبراهيم', 51, 'm', '01101234560'], ['منى صابر', 39, 'f', '01212345670']
  ];

  var patients = NAMES.map(function (n, i) {
    return {
      id: 'pt-demo-' + (i + 1),
      code: 'م-' + ('000' + (i + 1)).slice(-3),
      name: n[0], phone: n[3], ageYears: n[1], gender: n[2],
      address: ['المعادي', 'مدينة نصر', 'الدقي', 'شبرا', 'الهرم', 'مصر الجديدة'][i % 6],
      allergies: i === 3 ? 'بنسلين' : '',
      chronic: i === 0 ? 'ضغط' : (i === 2 ? 'سكر' : ''),
      notes: '', createdAt: daysAgo(90 - i * 5).toISOString()
    };
  });

  var visits = [], payments = [], receiptNo = 1001;

  function addVisit(pid, d, hh, mm, type, status, fee, queueNo, rx, dx, notes) {
    var v = {
      id: 'v-demo-' + (visits.length + 1),
      patientId: pid, date: iso(d), time: pad(hh) + ':' + pad(mm),
      queueNo: queueNo || 0, type: type, status: status, feeP: fee,
      notes: notes || '', dx: dx || '', rx: rx || [],
      createdAt: d.toISOString()
    };
    visits.push(v);
    return v;
  }
  function addPay(pid, d, amountP, method, note) {
    var p = {
      id: 'pay-demo-' + (payments.length + 1),
      no: receiptNo++, patientId: pid, date: iso(d),
      amountP: amountP, method: method || 'cash', note: note || '', voided: false
    };
    payments.push(p);
    return p;
  }

  /* ---- تاريخ: زيارتين لكل مريض من الستة الأوائل، مدفوعة ---- */
  var histDays = [52, 24];
  for (var i = 0; i < 6; i++) {
    histDays.forEach(function (ago, k) {
      var d = at(ago - i, 17 + (k % 3), (i * 10) % 60);
      addVisit(patients[i].id, d, d.getHours(), d.getMinutes(),
        k === 0 ? 'كشف' : 'متابعة', 'done', 20000 + (i % 3) * 5000, i + 1 + k,
        k === 0 && i === 0 ? [{ drug: 'كونكور ٥ مجم', dose: 'قرص صباحًا', days: '30' }] : [],
        i === 0 ? 'ضغط مرتفع' : '', '');
      addPay(patients[i].id, d, 20000 + (i % 3) * 5000, i % 2 ? 'wallet' : 'cash', 'كشف');
    });
  }

  /* ---- الشهر ده: ٣ زيارات مدفوعة قبل النهارده ---- */
  var monthDays = [10, 6, 3];
  var monthFees = [15000, 25000, 60000];
  monthDays.forEach(function (ago, i) {
    var d = at(ago, 18, i * 15);
    addVisit(patients[6 + i].id, d, 18, i * 15, i === 2 ? 'إجراء' : 'كشف', 'done', monthFees[i], 1, [], '', '');
    addPay(patients[6 + i].id, d, monthFees[i], i === 1 ? 'wallet' : 'cash', 'كشف');
  });

  /* ---- النهارده: ٨ مواعيد، حالات مختلفة، وطابور ٣ مستنيين ---- */
  var todayRows = [
    [0, 16, 0, 'كشف', 'done', 25000, 'ضغط مرتفع — متابعة'],
    [1, 16, 30, 'متابعة', 'done', 20000, ''],
    [3, 17, 0, 'كشف', 'done', 30000, 'حساسية موسمية'],
    [4, 17, 30, 'كشف', 'in', 25000, ''],
    [5, 18, 0, 'كشف', 'waiting', 25000, ''],
    [8, 18, 30, 'استشارة', 'waiting', 40000, ''],
    [9, 19, 0, 'متابعة', 'waiting', 20000, ''],
    [10, 19, 30, 'كشف', 'noshow', 25000, '']
  ];
  todayRows.forEach(function (r, idx) {
    var d = at(0, r[1], r[2]);
    addVisit(patients[r[0]].id, d, r[1], r[2], r[3], r[4], r[5], idx + 1,
      idx === 1 ? [{ drug: 'أوجمنتين ١ جم', dose: 'قرص كل ١٢ ساعة', days: '7' },
                   { drug: 'بانادول', dose: 'قرص عند اللزوم', days: '5' }] : [],
      idx === 0 ? 'ضغط مرتفع' : (idx === 2 ? 'حساسية' : ''),
      r[6]);
  });
  /* ٣ من زيارات النهارده اللي خلصت اتدفعوا — كده إيصالات الشهر ٦ بالظبط */
  [15000, 20000, 30000].forEach(function (amt, i) {
    addPay(patients[todayRows[i][0]].id, at(0, todayRows[i][1], todayRows[i][2]), amt, 'cash', 'كشف');
  });

  window.NABD_DEMO_STATE = {
    v: 1,
    settings: {
      clinicName: 'عيادة النبض', doctorName: 'د. أحمد سليم', specialty: 'باطنة',
      phone: '0223456789', address: '٧ شارع ٩ - المعادي - القاهرة',
      codeHash: 'demo', codeSalt: 'demo', receiptSeq: receiptNo - 1,
      defaultFeeP: 25000, openTime: '16:00', closeTime: '22:00', slotMin: 15,
      theme: 'light', lockMin: 20, createdAt: daysAgo(90).toISOString()
    },
    patients: patients,
    visits: visits,
    payments: payments
  };

  /* شريط واضح إن ده عرض، وإن أي تعديل مش بيتحفظ */
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.setAttribute('data-demo-bar', '1');
    bar.style.cssText = 'position:fixed;inset-inline:0;bottom:0;z-index:9999;background:#0f2b23;color:#eaf3ee;' +
      'font:600 12.5px/1.6 system-ui,"Segoe UI",sans-serif;text-align:center;padding:7px 12px;direction:rtl';
    bar.textContent = 'وضع تجريبي — عيادة نموذجية للعرض. أي تعديل هنا مش بيتحفظ ومش بيتبعت لأي مكان.';
    document.body.appendChild(bar);
    document.body.style.paddingBottom = '38px';
  });
})();
