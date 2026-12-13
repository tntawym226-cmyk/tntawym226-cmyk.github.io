/* ============================================================
   NABD — نبض · إدارة عيادة
   core.js — every number in this program is computed here, in one
   place, with no DOM and no storage, so the arithmetic can be tested
   on its own.

   Money rule: every amount is an integer number of piastres.
   Nothing here divides or multiplies money into a fraction, and the
   only rounding is input parsing ("12.345" -> 1235, half up).
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NABD = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var C = {};

  /* ============================================================
     1. money
     ============================================================ */

  var AR_DIGITS = /[٠-٩]/g;

  // "12.5" | "1,250" | " ١٢٫٥ " | 12.5 -> piastres. Anything ambiguous -> null.
  C.toP = function (v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') {
      if (!isFinite(v)) return null;
      return Math.round(v * 100);
    }
    var s = String(v).trim()
      .replace(AR_DIGITS, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[٬]/g, ',')
      .replace(/٫/g, '.')
      .replace(/\s/g, '')
      .replace(/ج\.?\s*م|EGP/gi, '');
    if (s === '' || s === '-' || s === '.') return null;
    // A comma is only ever a thousands separator here: "1,250" is 1250.
    // "12,50" could mean twelve and a half, so it is refused rather than guessed.
    if (s.indexOf(',') >= 0) {
      if (s.indexOf('.') >= 0) s = s.replace(/,/g, '');
      else if (/^-?\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
      else return null;
    }
    if (!/^-?\d*(\.\d*)?$/.test(s)) return null;
    var n = parseFloat(s);
    if (!isFinite(n)) return null;
    return Math.round(n * 100);
  };

  // 123456789 -> "1,234,567.89"  (western digits, always two decimals)
  C.fmtP = function (p) {
    if (p === null || p === undefined || isNaN(p)) return '0.00';
    var neg = p < 0;
    var n = Math.abs(Math.round(p));
    var whole = Math.floor(n / 100);
    var frac = n % 100;
    var s = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s + '.' + (frac < 10 ? '0' + frac : frac);
  };

  // "1,234" when the piastres are zero, so tables stay readable.
  C.fmtShort = function (p) {
    if (p === null || p === undefined || isNaN(p)) return '0';
    if (Math.round(p) % 100 === 0) {
      var v = Math.round(p / 100);
      return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return C.fmtP(p);
  };

  /* ============================================================
     2. dates and times  ("YYYY-MM-DD", "HH:MM", local time only)
     ============================================================ */

  var MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var DAYS_AR_SHORT = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  C.MONTHS_AR = MONTHS_AR;
  C.DAYS_AR = DAYS_AR;
  C.DAYS_AR_SHORT = DAYS_AR_SHORT;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  C.parseDate = function (d) {
    if (d instanceof Date) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var s = String(d || '').trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = /^(\d{4})-(\d{2})$/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, 1);
    return new Date(NaN);
  };

  C.dateKey = function (d) {
    var dt = C.parseDate(d);
    if (isNaN(dt.getTime())) return null;
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  };

  C.mKey = function (d) {
    var dt = C.parseDate(d);
    if (isNaN(dt.getTime())) return null;
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1);
  };

  // The clock the app runs on. Tests pin it; the app never does.
  C._now = null;
  C.today = function () { return C._now || C.dateKey(new Date()); };
  C.mNow = function () { return C.mKey(C.today()); };
  C.nowTime = function () {
    if (C._now) return '09:00';
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  };

  C.isDate = function (s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    return C.dateKey(s) === s;
  };
  C.isMonth = function (s) { return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s); };
  C.isTime = function (s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); };

  C.addDays = function (key, n) {
    var d = C.parseDate(key);
    if (isNaN(d.getTime())) return null;
    return C.dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + (n || 0)));
  };

  C.mAdd = function (key, n) {
    var y = +key.slice(0, 4), m = +key.slice(5, 7) - 1 + (n || 0);
    var t = y * 12 + m;
    return String(Math.floor(t / 12)) + '-' + pad2((t % 12) + 1);
  };

  C.mDiff = function (a, b) {
    return (+a.slice(0, 4) * 12 + (+a.slice(5, 7) - 1)) - (+b.slice(0, 4) * 12 + (+b.slice(5, 7) - 1));
  };

  C.mLabel = function (key) {
    if (!C.isMonth(key)) return '';
    return MONTHS_AR[+key.slice(5, 7) - 1] + ' ' + key.slice(0, 4);
  };
  C.mName = function (key) { return MONTHS_AR[+key.slice(5, 7) - 1]; };

  C.fmtDate = function (s) {
    var dt = C.parseDate(s);
    if (isNaN(dt.getTime())) return '';
    return dt.getDate() + ' ' + MONTHS_AR[dt.getMonth()] + ' ' + dt.getFullYear();
  };
  C.fmtDateShort = function (s) {
    var dt = C.parseDate(s);
    if (isNaN(dt.getTime())) return '';
    return dt.getDate() + ' ' + MONTHS_AR[dt.getMonth()];
  };
  // Arabic-Indic digits, so a date never breaks the line of Arabic text.
  var WEST = '0123456789';
  var ARAB = '٠١٢٣٤٥٦٧٨٩';
  C.arDigits = function (v) {
    return String(v === null || v === undefined ? '' : v).replace(/[0-9]/g, function (d) {
      return ARAB.charAt(WEST.indexOf(d));
    });
  };

  // «١٣ ديسمبر ٢٠٢٦» — the date the way it is read, never 12/13/2026.
  C.fmtDateAr = function (s) { return C.arDigits(C.fmtDate(s)); };
  C.fmtDateShortAr = function (s) { return C.arDigits(C.fmtDateShort(s)); };
  // «١٣/١٢/٢٠٢٦»
  C.fmtNumDateAr = function (s) {
    var dt = C.parseDate(s);
    if (isNaN(dt.getTime())) return '';
    return C.arDigits(pad2(dt.getDate()) + '/' + pad2(dt.getMonth() + 1) + '/' + dt.getFullYear());
  };
  C.mLabelAr = function (key) { return C.arDigits(C.mLabel(key)); };
  C.timeLabelAr = function (t) {
    var l = C.timeLabel(t);
    return C.arDigits(l);
  };

  C.dayName = function (s) {
    var dt = C.parseDate(s);
    return isNaN(dt.getTime()) ? '' : DAYS_AR[dt.getDay()];
  };
  C.longDate = function (s) {
    var dt = C.parseDate(s);
    if (isNaN(dt.getTime())) return '';
    return DAYS_AR[dt.getDay()] + ' ' + C.fmtDate(s);
  };

  // "09:30" -> 570. Minutes since midnight, the only time unit used in sums.
  C.minutes = function (t) {
    if (!C.isTime(t)) return null;
    return (+t.slice(0, 2)) * 60 + (+t.slice(3, 5));
  };
  C.fromMinutes = function (m) {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  };
  // Arabic day-part label: "٩:٣٠ ص" reads faster than "09:30" on a phone.
  C.timeLabel = function (t) {
    if (!C.isTime(t)) return '';
    var h = +t.slice(0, 2), mi = t.slice(3, 5);
    var part = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + mi + ' ' + part;
  };

  // The times a clinic can offer between two clock times, every `step` minutes.
  C.slots = function (from, to, step) {
    var a = C.minutes(from), b = C.minutes(to);
    if (a === null || b === null || !(step > 0) || b <= a) return [];
    var out = [];
    for (var m = a; m <= b - step + 0; m += step) out.push(C.fromMinutes(m));
    return out;
  };

  /* ============================================================
     3. ids and counters
     ============================================================ */

  var SEQ = 0;
  C.uid = function (prefix) {
    SEQ = (SEQ + 1) % 1000;
    return (prefix || 'id') + '_' + Date.now().toString(36) + SEQ.toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  };

  // Receipt numbers come from the highest number ever used, so a lost
  // counter can never hand the same number out twice.
  C.nextReceiptNo = function (state) {
    var max = 0;
    (state.payments || []).forEach(function (p) { if ((p.no || 0) > max) max = p.no || 0; });
    var seq = (state.settings && state.settings.receiptSeq) || 0;
    return (seq > max ? seq : max) + 1;
  };

  // Queue numbers are per day and only ever move forward, for the same reason.
  C.nextQueueNo = function (state, date) {
    var max = 0;
    (state.visits || []).forEach(function (v) {
      if (v.date === date && (v.queueNo || 0) > max) max = v.queueNo || 0;
    });
    return max + 1;
  };

  C.nextPatientCode = function (state) {
    var max = 0;
    (state.patients || []).forEach(function (p) {
      var n = parseInt(String(p.code || '').replace(/\D/g, ''), 10);
      if (n > max) max = n;
    });
    return 'م-' + ('000' + (max + 1)).slice(-3);
  };

  /* ============================================================
     4. visits and the charges they create

     A visit is the appointment and the record of the visit in one
     row. It becomes a charge the moment it is booked and is not
     cancelled: a no-show still costs the clinic a slot, and the
     doctor can always set the fee to zero.
     ============================================================ */

  var OPEN = { waiting: 1, in: 1 };
  var CLOSED = { done: 1, noshow: 1, cancelled: 1 };

  C.STATUS = {
    waiting: 'منتظر',
    in: 'داخل',
    done: 'خلص',
    noshow: 'مجاش',
    cancelled: 'ملغي'
  };
  C.TYPES = ['كشف', 'استشارة', 'متابعة', 'إجراء'];

  C.isOpen = function (v) { return !!(v && OPEN[v.status]); };
  C.chargesFee = function (v) { return !!v && v.status !== 'cancelled' && (v.feeP || 0) > 0; };

  // Charges in the order money must be applied: oldest day first, then the
  // time, then the queue number, so a patient's first visit is paid first.
  C.chargeList = function (state) {
    var out = [];
    (state.visits || []).forEach(function (v) {
      if (!C.chargesFee(v)) return;
      out.push({
        key: v.id,
        visitId: v.id,
        patientId: v.patientId,
        date: v.date,
        time: v.time || '00:00',
        queueNo: v.queueNo || 0,
        type: v.type || 'كشف',
        amountP: v.feeP,
        paidP: 0,
        parts: []
      });
    });
    out.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.time !== b.time) return a.time < b.time ? -1 : 1;
      return a.queueNo - b.queueNo;
    });
    return out;
  };

  /* ============================================================
     5. allocation — the heart of the money

     Every payment is applied, oldest unpaid visit first, to the
     charges that existed when it was paid. Whatever is left is the
     patient's credit, and credit then pays charges that appear
     later. Every piastre of every payment lands somewhere named.
     ============================================================ */

  C.allocate = function (state) {
    var charges = C.chargeList(state);
    var byPatient = {};
    var partsByPayment = {};

    function bucket(pid) {
      if (!byPatient[pid]) {
        byPatient[pid] = { charges: [], payments: [], creditP: 0, chargedP: 0, paidP: 0, arrearsP: 0 };
      }
      return byPatient[pid];
    }

    (state.payments || []).forEach(function (p) {
      if (p.voided) return;
      bucket(p.patientId);
    });

    charges.forEach(function (c) {
      var b = bucket(c.patientId);
      b.charges.push(c);
      b.chargedP += c.amountP;
    });

    (state.payments || []).forEach(function (p) {
      if (p.voided) return;
      var b = byPatient[p.patientId];
      if (!b) return;
      b.payments.push(p);
      partsByPayment[p.id] = [];
    });

    Object.keys(byPatient).forEach(function (pid) {
      var b = byPatient[pid];
      b.payments.sort(function (x, y) {
        if (x.date !== y.date) return x.date < y.date ? -1 : 1;
        return (x.no || 0) - (y.no || 0);
      });

      var credits = [];
      b.payments.forEach(function (p) {
        var left = p.amountP;
        for (var i = 0; i < b.charges.length && left > 0; i++) {
          var c = b.charges[i];
          if (c.date > p.date) break;
          var due = c.amountP - c.paidP;
          if (due <= 0) continue;
          var take = left < due ? left : due;
          c.paidP += take;
          c.parts.push({ paymentId: p.id, amountP: take });
          partsByPayment[p.id].push({ date: c.date, amountP: take, credit: false, visitId: c.visitId });
          left -= take;
        }
        if (left > 0) credits.push({ paymentId: p.id, leftP: left });
      });

      credits.forEach(function (cr) {
        if (cr.leftP <= 0) return;
        for (var i = 0; i < b.charges.length && cr.leftP > 0; i++) {
          var c = b.charges[i];
          var due = c.amountP - c.paidP;
          if (due <= 0) continue;
          var take = cr.leftP < due ? cr.leftP : due;
          c.paidP += take;
          cr.leftP -= take;
          c.parts.push({ paymentId: cr.paymentId, amountP: take, credit: true });
          partsByPayment[cr.paymentId].push({ date: c.date, amountP: take, credit: true, visitId: c.visitId });
        }
      });

      b.creditP = credits.reduce(function (s, cr) { return s + cr.leftP; }, 0);
      b.charges.forEach(function (c) { b.paidP += c.paidP; });
      b.arrearsP = b.charges.reduce(function (s, c) { return s + (c.amountP - c.paidP); }, 0);
    });

    return { charges: charges, byPatient: byPatient, partsByPayment: partsByPayment };
  };

  /* ============================================================
     6. one patient's account
     ============================================================ */

  C.patientAccount = function (state, patientId) {
    var al = C.allocate(state);
    var b = al.byPatient[patientId] || { charges: [], payments: [], creditP: 0, chargedP: 0, paidP: 0, arrearsP: 0 };
    var today = C.today();

    var rows = b.charges.map(function (c) {
      return {
        visitId: c.visitId, date: c.date, time: c.time, type: c.type,
        chargedP: c.amountP, paidP: c.paidP, dueP: c.amountP - c.paidP,
        late: c.date <= today && c.amountP - c.paidP > 0
      };
    }).sort(function (x, y) {
      if (x.date !== y.date) return x.date > y.date ? -1 : 1;
      return x.time > y.time ? -1 : 1;
    });

    var arrearsP = 0, chargedToDateP = 0, paidToDateP = 0;
    rows.forEach(function (r) {
      if (r.date <= today) {
        chargedToDateP += r.chargedP;
        paidToDateP += r.paidP;
        if (r.dueP > 0) arrearsP += r.dueP;
      }
    });

    var payments = b.payments.slice().sort(function (x, y) {
      if (x.date !== y.date) return x.date > y.date ? -1 : 1;
      return (y.no || 0) - (x.no || 0);
    }).map(function (p) {
      return {
        id: p.id, no: p.no, date: p.date, amountP: p.amountP, method: p.method,
        note: p.note, voided: !!p.voided, voidReason: p.voidReason,
        parts: al.partsByPayment[p.id] || []
      };
    });

    var voided = (state.payments || []).filter(function (p) {
      return p.patientId === patientId && p.voided;
    });

    return {
      patientId: patientId,
      rows: rows,
      payments: payments,
      voidedPayments: voided,
      chargedP: chargedToDateP,
      paidP: paidToDateP,
      arrearsP: arrearsP,
      creditP: b.creditP,
      balanceP: paidToDateP - chargedToDateP + b.creditP
    };
  };

  /* ============================================================
     7. who owes what
     ============================================================ */

  C.arrears = function (state, upTo) {
    var today = upTo || C.today();
    var al = C.allocate(state);
    var rows = [];
    var totalP = 0;

    Object.keys(al.byPatient).forEach(function (pid) {
      var b = al.byPatient[pid];
      var due = 0, oldest = null, visits = 0;
      b.charges.forEach(function (c) {
        if (c.date > today) return;
        var d = c.amountP - c.paidP;
        if (d <= 0) return;
        due += d;
        visits++;
        if (!oldest || c.date < oldest) oldest = c.date;
      });
      if (due > 0) {
        var p = (state.patients || []).filter(function (x) { return x.id === pid; })[0];
        rows.push({
          patientId: pid,
          name: p ? p.name : '—',
          phone: p ? (p.phone || '') : '',
          code: p ? (p.code || '') : '',
          visits: visits,
          oldest: oldest,
          totalP: due,
          creditP: b.creditP
        });
        totalP += due;
      }
    });

    rows.sort(function (a, b) { return b.totalP - a.totalP; });
    return { rows: rows, totalP: totalP, count: rows.length, upTo: today };
  };

  /* ============================================================
     8. the day
     ============================================================ */

  C.visitsOn = function (state, date) {
    return (state.visits || []).filter(function (v) { return v.date === date; })
      .sort(function (a, b) {
        if (a.time !== b.time) return a.time < b.time ? -1 : 1;
        return (a.queueNo || 0) - (b.queueNo || 0);
      });
  };

  C.dayReport = function (state, date) {
    date = date || C.today();
    var al = C.allocate(state);
    var visits = C.visitsOn(state, date);

    var count = { waiting: 0, in: 0, done: 0, noshow: 0, cancelled: 0 };
    var chargedP = 0, chargedVisits = 0;
    var byType = {};
    visits.forEach(function (v) {
      if (count[v.status] !== undefined) count[v.status]++;
      if (v.status === 'cancelled') return;
      if ((v.feeP || 0) > 0) {
        chargedP += v.feeP;
        chargedVisits++;
        byType[v.type || 'كشف'] = (byType[v.type || 'كشف'] || 0) + v.feeP;
      }
    });

    // Collections are cash-basis: money taken at the desk on this day,
    // whichever visit it settles.
    var collectedP = 0, paymentsCount = 0;
    var byMethod = { cash: 0, wallet: 0 };
    (state.payments || []).forEach(function (p) {
      if (p.voided || p.date !== date) return;
      collectedP += p.amountP;
      paymentsCount++;
      var k = p.method === 'wallet' ? 'wallet' : 'cash';
      byMethod[k] += p.amountP;
    });

    var newPatients = (state.patients || []).filter(function (p) {
      return String(p.createdAt || '').slice(0, 10) === date;
    }).length;

    var ar = C.arrears(state, date);

    return {
      date: date,
      visits: visits.length,
      count: count,
      chargedP: chargedP,
      chargedVisits: chargedVisits,
      collectedP: collectedP,
      paymentsCount: paymentsCount,
      byMethod: byMethod,
      newPatients: newPatients,
      arrearsP: ar.totalP,
      arrearsCount: ar.count,
      byType: byType,
      avgFeeP: chargedVisits ? Math.round(chargedP / chargedVisits) : 0,
      noShowRate: visits.length ? Math.round((count.noshow / visits.length) * 1000) / 10 : 0
    };
  };

  /* ============================================================
     9. the month
     ============================================================ */

  C.monthReport = function (state, month) {
    month = month || C.mNow();
    var al = C.allocate(state);

    var chargedP = 0, chargedVisits = 0, visits = 0;
    var count = { waiting: 0, in: 0, done: 0, noshow: 0, cancelled: 0 };
    var byType = {};
    (state.visits || []).forEach(function (v) {
      if (C.mKey(v.date) !== month) return;
      visits++;
      if (count[v.status] !== undefined) count[v.status]++;
      if (v.status === 'cancelled' || !((v.feeP || 0) > 0)) return;
      chargedP += v.feeP;
      chargedVisits++;
      var t = v.type || 'كشف';
      if (!byType[t]) byType[t] = { type: t, visits: 0, chargedP: 0 };
      byType[t].visits++;
      byType[t].chargedP += v.feeP;
    });

    var collectedP = 0, paymentsCount = 0;
    var byMethod = { cash: 0, wallet: 0 };
    (state.payments || []).forEach(function (p) {
      if (p.voided || C.mKey(p.date) !== month) return;
      collectedP += p.amountP;
      paymentsCount++;
      var k = p.method === 'wallet' ? 'wallet' : 'cash';
      byMethod[k] += p.amountP;
    });

    // What the visits of this month have been paid so far, from the same
    // allocation the patient files show, so the two can never disagree.
    var settledP = 0;
    al.charges.forEach(function (c) {
      if (C.mKey(c.date) === month) settledP += c.paidP;
    });

    var newPatients = (state.patients || []).filter(function (p) {
      return C.mKey(String(p.createdAt || '').slice(0, 10)) === month;
    }).length;

    var activePatients = {};
    (state.visits || []).forEach(function (v) {
      if (C.mKey(v.date) === month && v.status !== 'cancelled') activePatients[v.patientId] = 1;
    });

    // A day-by-day series for the chart, and the days the clinic was open.
    var days = [];
    var d = C.parseDate(month + '-01');
    var openDays = 0;
    while (C.mKey(d) === month) {
      var key = C.dateKey(d);
      var r = C.dayReport(state, key);
      days.push({ date: key, visits: r.visits, collectedP: r.collectedP, chargedP: r.chargedP });
      if (r.visits > 0) openDays++;
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    }

    var ar = C.arrears(state, C.today() > month + '-31' ? C.today() : (C.mNow() === month ? C.today() : month + '-31'));

    var typeRows = Object.keys(byType).map(function (k) { return byType[k]; })
      .sort(function (a, b) { return b.chargedP - a.chargedP; });

    return {
      month: month,
      visits: visits,
      count: count,
      chargedP: chargedP,
      chargedVisits: chargedVisits,
      settledP: settledP,
      unSettledP: chargedP - settledP,
      collectedP: collectedP,
      paymentsCount: paymentsCount,
      byMethod: byMethod,
      newPatients: newPatients,
      activePatients: Object.keys(activePatients).length,
      arrearsP: ar.totalP,
      arrearsCount: ar.count,
      avgFeeP: chargedVisits ? Math.round(chargedP / chargedVisits) : 0,
      avgPerDayP: openDays ? Math.round(collectedP / openDays) : 0,
      openDays: openDays,
      days: days,
      byType: typeRows
    };
  };

  C.monthSeries = function (state, month, n) {
    n = n || 6;
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var m = C.mAdd(month, -i);
      var r = C.monthReport(state, m);
      out.push({ month: m, collectedP: r.collectedP, chargedP: r.chargedP, visits: r.visits });
    }
    return out;
  };

  /* ============================================================
     10. the data check — proves the books add up
     ============================================================ */

  C.audit = function (state) {
    var issues = [];
    function push(level, code, message) { issues.push({ level: level, code: code, message: message }); }

    var patientIds = {}, visitIds = {}, payIds = {}, nos = {}, queueKeys = {}, patientCodes = {};

    (state.patients || []).forEach(function (p) {
      if (patientIds[p.id]) push('error', 'dup-patient', 'مريض مكرر بنفس المعرّف: ' + p.name);
      patientIds[p.id] = p;
      if (!String(p.name || '').trim()) push('error', 'patient-name', 'مريض من غير اسم.');
      if (p.code) {
        if (patientCodes[p.code]) push('error', 'dup-code', 'كود مريض مكرر: ' + p.code);
        patientCodes[p.code] = 1;
      }
    });

    (state.visits || []).forEach(function (v) {
      if (visitIds[v.id]) push('error', 'dup-visit', 'زيارة مكررة بنفس المعرّف.');
      visitIds[v.id] = 1;
      if (!patientIds[v.patientId]) push('error', 'visit-patient', 'زيارة مربوطة بمريض غير موجود.');
      if (!C.isDate(v.date)) push('error', 'visit-date', 'تاريخ زيارة غير صالح.');
      if (!C.isTime(v.time)) push('error', 'visit-time', 'وقت زيارة غير صالح.');
      if (C.STATUS[v.status] === undefined) push('error', 'visit-status', 'حالة زيارة غير معروفة.');
      if (!(v.feeP >= 0)) push('error', 'visit-fee', 'قيمة كشف غير صالحة.');
      var qk = v.date + '#' + (v.queueNo || 0);
      if (v.queueNo) {
        if (queueKeys[qk]) push('error', 'dup-queue', 'رقم دور مكرر في نفس اليوم: ' + v.queueNo);
        queueKeys[qk] = 1;
      }
      (v.rx || []).forEach(function (r) {
        if (!String(r.drug || '').trim()) push('warn', 'rx-empty', 'سطر روشتة من غير اسم دواء.');
      });
    });

    (state.payments || []).forEach(function (p) {
      if (payIds[p.id]) push('error', 'dup-payment', 'دفعة مكررة بنفس المعرّف.');
      payIds[p.id] = 1;
      if (!patientIds[p.patientId]) push('error', 'pay-patient', 'دفعة مربوطة بمريض غير موجود.');
      if (!C.isDate(p.date)) push('error', 'pay-date', 'تاريخ دفعة غير صالح.');
      if (!(p.amountP > 0)) push('error', 'pay-amount', 'قيمة دفعة لازم تكون أكبر من صفر.');
      if (['cash', 'wallet'].indexOf(p.method) < 0) push('error', 'pay-method', 'طريقة دفع غير معروفة.');
      if (!p.voided) {
        if (!(p.no > 0)) push('error', 'pay-no', 'إيصال من غير رقم.');
        if (nos[p.no]) push('error', 'pay-no-dup', 'رقم إيصال مكرر: ' + p.no);
        nos[p.no] = 1;
      }
      if (p.voided && !String(p.voidReason || '').trim()) {
        push('warn', 'void-reason', 'إيصال ملغي من غير سبب: ' + p.no);
      }
    });

    // The books themselves: every charge paid or owed, nothing invented.
    var al = C.allocate(state);
    var totalCharged = 0, totalPaid = 0, totalCredit = 0;
    Object.keys(al.byPatient).forEach(function (pid) {
      var b = al.byPatient[pid];
      b.charges.forEach(function (c) {
        totalCharged += c.amountP;
        totalPaid += c.paidP;
        var partSum = c.parts.reduce(function (s, p) { return s + p.amountP; }, 0);
        if (partSum !== c.paidP) push('error', 'alloc-sum', 'توزيع الدفعات لا يساوي المدفوع في زيارة ' + c.date);
        if (c.paidP < 0 || c.paidP > c.amountP) push('error', 'alloc-range', 'مبلغ مدفوع خارج الحدود في زيارة ' + c.date);
      });
      totalCredit += b.creditP;
    });
    var cashIn = (state.payments || []).reduce(function (s, p) { return s + (p.voided ? 0 : p.amountP); }, 0);
    if (totalPaid + totalCredit !== cashIn) {
      push('error', 'cash-mismatch', 'المدفوع + الرصيد لا يساوي مجموع الدفعات.');
    }
    if (totalPaid > totalCharged) push('error', 'overpaid', 'المدفوع أكبر من المستحق.');

    return {
      issues: issues,
      errors: issues.filter(function (i) { return i.level === 'error'; }).length,
      warnings: issues.filter(function (i) { return i.level === 'warn'; }).length,
      totals: { chargedP: totalCharged, paidP: totalPaid, creditP: totalCredit, cashP: cashIn }
    };
  };

  /* ============================================================
     11. a clean starting state
     ============================================================ */

  C.blankState = function () {
    return {
      v: 1,
      settings: {
        clinicName: '',
        doctorName: '',
        specialty: '',
        phone: '',
        address: '',
        codeHash: '',
        codeSalt: '',
        receiptSeq: 0,
        defaultFeeP: 20000,
        openTime: '16:00',
        closeTime: '22:00',
        slotMin: 15,
        theme: 'light',
        lockMin: 20,
        createdAt: new Date().toISOString()
      },
      patients: [],
      visits: [],
      payments: []
    };
  };

  return C;
});
