/* ============================================================
   MADAR — إدارة سنتر تعليمي
   core.js — every number in this program is computed here, in one
   place, with no DOM and no storage. app.js only draws what these
   functions return, so the arithmetic can be tested on its own.

   Money rule: every amount is an integer number of piastres.
   Nothing in this file multiplies or divides money by anything
   that can produce a fraction, and nothing rounds except input
   parsing ("12.345" -> 1235 piastres, half up).
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MADAR = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var C = {};

  /* ============================================================
     1. money
     ============================================================ */

  var AR_DIGITS = /[٠-٩]/g;

  // "12.5" | "12,50" | " ١٢٫٥ " | 12.5 -> 1250 piastres. Anything else -> null.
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

  // 123456789 -> "1,234,567.89"   (western digits, always two decimals)
  C.fmtP = function (p) {
    if (p === null || p === undefined || isNaN(p)) return '0.00';
    var neg = p < 0;
    var n = Math.abs(Math.round(p));
    var whole = Math.floor(n / 100);
    var frac = n % 100;
    var s = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s + '.' + (frac < 10 ? '0' + frac : frac);
  };

  C.money = function (p) { return C.fmtP(p) + ' ج.م'; };

  // A short form for tight table cells: "1,234" when the piastres are zero.
  C.fmtShort = function (p) {
    if (p % 100 === 0) return String(Math.round(p / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return C.fmtP(p);
  };

  /* ============================================================
     2. months and dates  ("YYYY-MM", "YYYY-MM-DD", local time only)
     ============================================================ */

  var MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var DAYS_AR_SHORT = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  C.MONTHS_AR = MONTHS_AR;
  C.DAYS_AR = DAYS_AR;
  C.DAYS_AR_SHORT = DAYS_AR_SHORT;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  // Accepts a Date, "YYYY-MM-DD", or "YYYY-MM" and always answers local time.
  C.parseDate = function (d) {
    if (d instanceof Date) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var s = String(d || '').trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = /^(\d{4})-(\d{2})$/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, 1);
    return new Date(NaN);
  };

  C.mKey = function (d) {
    var dt = C.parseDate(d);
    if (isNaN(dt.getTime())) return null;
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1);
  };

  C.dateKey = function (d) {
    var dt = C.parseDate(d);
    if (isNaN(dt.getTime())) return null;
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  };

  // The current month. The tests pin it; the app never does.
  C._now = null;
  C.mNow = function () { return C._now || C.mKey(new Date()); };
  C.today = function () { return C._today || (C._now ? C._now + '-01' : C.dateKey(new Date())); };

  C.isMonth = function (s) { return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s); };
  C.isDate = function (s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    return C.dateKey(s) === s;
  };

  C.mAdd = function (key, n) {
    var y = +key.slice(0, 4), m = +key.slice(5, 7) - 1 + (n || 0);
    var t = y * 12 + m;
    return String(Math.floor(t / 12)) + '-' + pad2((t % 12) + 1);
  };

  // a - b in whole months.
  C.mDiff = function (a, b) {
    return (+a.slice(0, 4) * 12 + (+a.slice(5, 7) - 1)) - (+b.slice(0, 4) * 12 + (+b.slice(5, 7) - 1));
  };

  // Inclusive list of months.
  C.mRange = function (from, to) {
    var out = [];
    if (!C.isMonth(from) || !C.isMonth(to)) return out;
    var n = C.mDiff(to, from);
    if (n < 0) return out;
    for (var i = 0; i <= n; i++) out.push(C.mAdd(from, i));
    return out;
  };

  C.mLabel = function (key) {
    if (!C.isMonth(key)) return '';
    return MONTHS_AR[+key.slice(5, 7) - 1] + ' ' + key.slice(0, 4);
  };

  // "ديسمبر" alone, for charts.
  C.mName = function (key) { return MONTHS_AR[+key.slice(5, 7) - 1]; };

  C.mLabelShort = function (key) {
    if (!C.isMonth(key)) return '';
    return MONTHS_AR[+key.slice(5, 7) - 1] + ' ' + key.slice(2, 4);
  };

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

  C.dayOf = function (s) { var dt = C.parseDate(s); return isNaN(dt.getTime()) ? null : dt.getDay(); };
  C.dayName = function (i) { return DAYS_AR[i] || ''; };
  C.dayNameShort = function (i) { return DAYS_AR_SHORT[i] || ''; };

  // Is this date one the group meets on?
  C.groupMeetsOn = function (group, dateStr) {
    var d = C.dayOf(dateStr);
    if (d === null || !group || !group.sessions) return false;
    return group.sessions.some(function (s) { return +s.d === d; });
  };

  C.groupTimeLabel = function (group) {
    if (!group || !group.sessions || !group.sessions.length) return '';
    var first = group.sessions[0];
    return first.f + ' – ' + first.t;
  };

  C.groupDaysLabel = function (group) {
    if (!group || !group.sessions || !group.sessions.length) return '';
    return group.sessions
      .slice()
      .sort(function (a, b) { return a.d - b.d; })
      .map(function (s) { return DAYS_AR_SHORT[+s.d]; })
      .join(' · ');
  };

  /* ============================================================
     3. ids
     ============================================================ */

  var SEQ = 0;
  C.uid = function (prefix) {
    SEQ = (SEQ + 1) % 1000;
    return (prefix || 'id') + '_' + Date.now().toString(36) + SEQ.toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  };

  /* ============================================================
     4. enrollments and charges
     ============================================================ */

  // The agreed monthly price of one enrollment in one month.
  // priceP is the price it started on; priceChanges are later agreements,
  // each taking effect from its own month onward.
  C.priceFor = function (enr, month) {
    if (!enr) return 0;
    var price = enr.priceP || 0;
    var changes = (enr.priceChanges || []).slice().sort(function (a, b) {
      return a.fromMonth < b.fromMonth ? -1 : a.fromMonth > b.fromMonth ? 1 : 0;
    });
    for (var i = 0; i < changes.length; i++) {
      if (changes[i].fromMonth <= month) price = changes[i].priceP;
      else break;
    }
    return price;
  };

  C.enrollmentCovers = function (enr, month) {
    if (!enr) return false;
    if (enr.fromMonth > month) return false;
    if (enr.toMonth && month > enr.toMonth) return false;
    return true;
  };

  C.enrollmentsOf = function (state, studentId) {
    return (state.enrollments || []).filter(function (e) { return e.studentId === studentId; });
  };

  C.studentsOfGroup = function (state, groupId, month) {
    month = month || C.mNow();
    var seen = {}, out = [];
    (state.enrollments || []).forEach(function (e) {
      if (e.groupId !== groupId || seen[e.studentId]) return;
      if (!C.enrollmentCovers(e, month)) return;
      var st = (state.students || []).filter(function (s) { return s.id === e.studentId; })[0];
      if (!st) return;
      seen[e.studentId] = 1;
      out.push(st);
    });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
  };

  // How far ahead charges exist: the current month, or later if a payment
  // was recorded for a later month. Payments never create charges.
  C.horizon = function (state) {
    var h = C.mNow();
    (state.payments || []).forEach(function (p) {
      if (p.voided) return;
      var m = C.mKey(p.date);
      if (m && m > h) h = m;
    });
    return h;
  };

  // Every monthly charge that exists up to and including `horizon`.
  // A charge is one student in one group in one month.
  C.chargesFor = function (state, horizon) {
    horizon = horizon || C.horizon(state);
    var out = [];
    (state.enrollments || []).forEach(function (enr) {
      if (!enr.fromMonth || !C.isMonth(enr.fromMonth)) return;
      var last = enr.toMonth && enr.toMonth < horizon ? enr.toMonth : horizon;
      if (last < enr.fromMonth) return;
      var months = C.mRange(enr.fromMonth, last);
      for (var i = 0; i < months.length; i++) {
        var amountP = C.priceFor(enr, months[i]);
        if (amountP <= 0) continue;
        out.push({
          key: enr.id + '|' + months[i],
          enrollmentId: enr.id,
          studentId: enr.studentId,
          groupId: enr.groupId,
          month: months[i],
          amountP: amountP,
          paidP: 0
        });
      }
    });
    out.sort(function (a, b) {
      if (a.month !== b.month) return a.month < b.month ? -1 : 1;
      return a.key < b.key ? -1 : 1;
    });
    return out;
  };

  /* ============================================================
     5. allocation — the heart of the money

     Each payment is applied, oldest unpaid month first, to the
     charges that already existed when it was paid. Whatever is left
     over becomes a credit for that student, and the credit is then
     applied to charges that appear later. Nothing is ever guessed:
     every piastre of every payment lands on a named month, and the
     remainder is shown as credit.

     Result:
       byStudent[sid] = { charges:[...paidP, parts], payments:[...],
                          creditP, arrearsP, paidP, chargedP }
       partsByPayment[paymentId] = [{month, amountP, credit}]
     ============================================================ */

  C.allocate = function (state, horizon) {
    horizon = horizon || C.horizon(state);
    var charges = C.chargesFor(state, horizon);
    var byStudent = {};
    var partsByPayment = {};

    function bucket(sid) {
      if (!byStudent[sid]) byStudent[sid] = { charges: [], payments: [], creditP: 0, chargedP: 0, paidP: 0, arrearsP: 0 };
      return byStudent[sid];
    }

    // Every student who owes or who paid gets a bucket, so money taken from a
    // student who has no charge yet (a payment before his first month) is
    // still on the books as credit instead of vanishing.
    (state.payments || []).forEach(function (p) {
      if (p.voided) return;
      bucket(p.studentId);
    });

    charges.forEach(function (c) {
      var b = bucket(c.studentId);
      c.parts = [];
      b.charges.push(c);
      b.chargedP += c.amountP;
    });

    (state.payments || []).forEach(function (p) {
      if (p.voided) return;
      var b = byStudent[p.studentId];
      if (!b) return;
      b.payments.push(p);
      partsByPayment[p.id] = [];
    });

    Object.keys(byStudent).forEach(function (sid) {
      var b = byStudent[sid];
      b.charges.sort(function (x, y) {
        if (x.month !== y.month) return x.month < y.month ? -1 : 1;
        return x.key < y.key ? -1 : 1;
      });
      b.payments.sort(function (x, y) {
        if (x.date !== y.date) return x.date < y.date ? -1 : 1;
        return (x.no || 0) - (y.no || 0);
      });

      var credits = [];

      b.payments.forEach(function (p) {
        var left = p.amountP;
        var paidMonth = C.mKey(p.date);
        for (var i = 0; i < b.charges.length && left > 0; i++) {
          var c = b.charges[i];
          if (c.month > paidMonth) break;
          var due = c.amountP - c.paidP;
          if (due <= 0) continue;
          var take = left < due ? left : due;
          c.paidP += take;
          c.parts.push({ paymentId: p.id, amountP: take });
          partsByPayment[p.id].push({ month: c.month, amountP: take, credit: false, chargeKey: c.key });
          left -= take;
        }
        if (left > 0) credits.push({ paymentId: p.id, leftP: left });
      });

      // Credit pays whatever appeared after the payment was made.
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
          partsByPayment[cr.paymentId].push({ month: c.month, amountP: take, credit: true, chargeKey: c.key });
        }
      });

      b.creditP = credits.reduce(function (s, cr) { return s + cr.leftP; }, 0);
      b.charges.forEach(function (c) { b.paidP += c.paidP; });
      b.arrearsP = b.charges.reduce(function (s, c) { return s + (c.amountP - c.paidP); }, 0);
    });

    return { horizon: horizon, charges: charges, byStudent: byStudent, partsByPayment: partsByPayment };
  };

  function emptyBucket() {
    return { charges: [], payments: [], creditP: 0, chargedP: 0, paidP: 0, arrearsP: 0 };
  }

  /* ============================================================
     6. one student's account, month by month
     ============================================================ */

  C.studentAccount = function (state, studentId, upToMonth) {
    var month = upToMonth || C.mNow();
    var horizon = C.horizon(state);
    if (month > horizon) horizon = month;
    var al = C.allocate(state, horizon);
    var b = al.byStudent[studentId] || emptyBucket();

    var rows = [];
    var byMonth = {};
    b.charges.forEach(function (c) {
      if (!byMonth[c.month]) {
        byMonth[c.month] = { month: c.month, chargedP: 0, paidP: 0, groups: [] };
      }
      byMonth[c.month].chargedP += c.amountP;
      byMonth[c.month].paidP += c.paidP;
      byMonth[c.month].groups.push({
        groupId: c.groupId,
        amountP: c.amountP,
        paidP: c.paidP
      });
    });
    Object.keys(byMonth).sort().forEach(function (m) {
      var r = byMonth[m];
      r.dueP = r.chargedP - r.paidP;
      r.future = m > C.mNow();
      rows.push(r);
    });

    var arrearsP = 0, chargedToDateP = 0, paidToDateP = 0;
    rows.forEach(function (r) {
      if (r.month <= C.mNow()) {
        chargedToDateP += r.chargedP;
        paidToDateP += r.paidP;
        if (r.dueP > 0) arrearsP += r.dueP;
      }
    });

    var payments = b.payments.slice().sort(function (x, y) {
      if (x.date !== y.date) return x.date < y.date ? 1 : -1;
      return (y.no || 0) - (x.no || 0);
    }).map(function (p) {
      return {
        id: p.id, no: p.no, date: p.date, amountP: p.amountP, method: p.method,
        note: p.note, voided: !!p.voided, voidReason: p.voidReason,
        parts: al.partsByPayment[p.id] || []
      };
    });

    var voided = (state.payments || []).filter(function (p) {
      return p.studentId === studentId && p.voided;
    });

    return {
      studentId: studentId,
      rows: rows,
      payments: payments,
      voidedPayments: voided,
      chargedP: chargedToDateP,
      paidP: paidToDateP,
      arrearsP: arrearsP,
      creditP: b.creditP,
      balanceP: paidToDateP - chargedToDateP + b.creditP,
      currentMonth: C.mNow()
    };
  };

  /* ============================================================
     7. who owes what
     ============================================================ */

  /* ---- when a month's charge stops being "due" and starts being "late" ----
     A centre collects through the month: on the 3rd, this month's fee is owed
     but it is not late. It only becomes arrears after the collection day set
     in Settings (default the 5th). Every arrears figure in the program goes
     through isOverdue(), so no screen can disagree with another. */
  C.dueDay = function (state) {
    var d = state && state.settings ? parseInt(state.settings.dueDay, 10) : NaN;
    return (d >= 1 && d <= 28) ? d : 5;
  };
  C.dueDate = function (month, dueDay) {
    var d = dueDay || 5;
    return month + '-' + (d < 10 ? '0' + d : String(d));
  };
  C.isOverdue = function (month, state, today) {
    return (today || C.today()) > C.dueDate(month, C.dueDay(state));
  };

  C.arrears = function (state, month) {
    month = month || C.mNow();
    var horizon = C.horizon(state);
    if (month > horizon) horizon = month;
    var al = C.allocate(state, horizon);
    var rows = [];
    var totalP = 0;

    Object.keys(al.byStudent).forEach(function (sid) {
      var b = al.byStudent[sid];
      var byMonth = {};
      var sum = 0;
      b.charges.forEach(function (c) {
        if (c.month > month) return;
        if (!C.isOverdue(c.month, state)) return;
        var due = c.amountP - c.paidP;
        if (due <= 0) return;
        // one row per month, even when the student is in two groups
        if (!byMonth[c.month]) byMonth[c.month] = { month: c.month, dueP: 0, groups: 0 };
        byMonth[c.month].dueP += due;
        byMonth[c.month].groups += 1;
        sum += due;
      });
      var months = Object.keys(byMonth).sort().map(function (m) { return byMonth[m]; });
      if (sum > 0) {
        var st = (state.students || []).filter(function (s) { return s.id === sid; })[0];
        rows.push({
          studentId: sid,
          name: st ? st.name : '—',
          phone: st ? (st.guardianPhone || st.phone || '') : '',
          months: months,
          monthsCount: months.length,
          totalP: sum,
          creditP: b.creditP,
          oldestMonth: months.length ? months[0].month : null
        });
        totalP += sum;
      }
    });

    rows.sort(function (a, b) { return b.totalP - a.totalP; });
    return { rows: rows, totalP: totalP, count: rows.length, month: month };
  };

  /* ============================================================
     8. the month report
     ============================================================ */

  C.monthReport = function (state, month) {
    month = month || C.mNow();
    var horizon = C.horizon(state);
    if (month > horizon) horizon = month;
    var al = C.allocate(state, horizon);

    var chargedP = 0, allocatedP = 0;
    var byGroup = {};
    var groupsById = {};
    (state.groups || []).forEach(function (g) { groupsById[g.id] = g; });

    al.charges.forEach(function (c) {
      if (c.month !== month) return;
      chargedP += c.amountP;
      allocatedP += c.paidP;
      if (!byGroup[c.groupId]) {
        byGroup[c.groupId] = {
          groupId: c.groupId,
          name: groupsById[c.groupId] ? groupsById[c.groupId].name : '—',
          chargedP: 0, allocatedP: 0, students: {}
        };
      }
      byGroup[c.groupId].chargedP += c.amountP;
      byGroup[c.groupId].allocatedP += c.paidP;
      byGroup[c.groupId].students[c.studentId] = 1;
    });

    var collectedP = 0, paymentsCount = 0;
    var byMethod = { cash: 0, wallet: 0, bank: 0 };
    (state.payments || []).forEach(function (p) {
      if (p.voided) return;
      if (C.mKey(p.date) !== month) return;
      collectedP += p.amountP;
      paymentsCount++;
      var k = byMethod[p.method] === undefined ? 'other' : p.method;
      byMethod[k] = (byMethod[k] || 0) + p.amountP;
    });

    var arrearsP = 0, arrearsStudents = 0;
    // Arrears are what is late today, never a projection: looking at a future
    // month must not turn that month's charges into money already overdue.
    var arrearsUpTo = month < C.mNow() ? month : C.mNow();
    Object.keys(al.byStudent).forEach(function (sid) {
      var sum = 0;
      al.byStudent[sid].charges.forEach(function (c) {
        if (c.month > arrearsUpTo) return;
        if (!C.isOverdue(c.month, state)) return;
        sum += c.amountP - c.paidP;
      });
      if (sum > 0) { arrearsP += sum; arrearsStudents++; }
    });

    var expensesP = 0;
    var byCategory = {};
    (state.expenses || []).forEach(function (e) {
      if (C.mKey(e.date) !== month) return;
      expensesP += e.amountP;
      byCategory[e.category || 'أخرى'] = (byCategory[e.category || 'أخرى'] || 0) + e.amountP;
    });

    var att = C.attendanceStats(state, month + '-01', month + '-31');

    var newStudents = (state.students || []).filter(function (s) {
      return C.mKey(s.createdAt || '') === month;
    }).length;

    var activeStudents = 0;
    (state.students || []).forEach(function (s) {
      var covers = (state.enrollments || []).some(function (e) {
        return e.studentId === s.id && C.enrollmentCovers(e, month);
      });
      if (covers) activeStudents++;
    });

    var groupRows = Object.keys(byGroup).map(function (k) {
      var g = byGroup[k];
      return {
        groupId: g.groupId, name: g.name, chargedP: g.chargedP,
        allocatedP: g.allocatedP, remainingP: g.chargedP - g.allocatedP,
        students: Object.keys(g.students).length
      };
    }).sort(function (a, b) { return b.chargedP - a.chargedP; });

    return {
      month: month,
      chargedP: chargedP,
      allocatedP: allocatedP,
      remainingP: chargedP - allocatedP,
      collectedP: collectedP,
      paymentsCount: paymentsCount,
      byMethod: byMethod,
      arrearsP: arrearsP,
      arrearsStudents: arrearsStudents,
      expensesP: expensesP,
      byCategory: byCategory,
      netP: collectedP - expensesP,
      byGroup: groupRows,
      attendance: att,
      newStudents: newStudents,
      activeStudents: activeStudents
    };
  };

  // A twelve-month cash series ending at `month`, for the report chart.
  C.monthSeries = function (state, month, count) {
    count = count || 12;
    var out = [];
    for (var i = count - 1; i >= 0; i--) {
      var m = C.mAdd(month, -i);
      var r = C.monthReport(state, m);
      out.push({ month: m, collectedP: r.collectedP, chargedP: r.chargedP, expensesP: r.expensesP });
    }
    return out;
  };

  /* ============================================================
     9. attendance
     ============================================================ */

  C.attendanceOf = function (state, groupId, date) {
    var map = {};
    (state.attendance || []).forEach(function (a) {
      if (a.groupId === groupId && a.date === date) map[a.studentId] = a;
    });
    return map;
  };

  C.attendanceStats = function (state, fromDate, toDate, groupId) {
    var from = fromDate, to = toDate;
    var sessions = {}, counts = { present: 0, absent: 0, late: 0, excused: 0 };
    var perStudent = {};
    (state.attendance || []).forEach(function (a) {
      if (a.date < from || a.date > to) return;
      if (groupId && a.groupId !== groupId) return;
      sessions[a.groupId + '|' + a.date] = 1;
      if (counts[a.status] !== undefined) counts[a.status]++;
      if (!perStudent[a.studentId]) perStudent[a.studentId] = { present: 0, absent: 0, late: 0, excused: 0 };
      if (perStudent[a.studentId][a.status] !== undefined) perStudent[a.studentId][a.status]++;
    });
    var marked = counts.present + counts.absent + counts.late + counts.excused;
    var attended = counts.present + counts.late;
    return {
      sessions: Object.keys(sessions).length,
      present: counts.present, absent: counts.absent,
      late: counts.late, excused: counts.excused,
      marked: marked,
      ratePct: marked ? Math.round((attended / marked) * 1000) / 10 : null,
      perStudent: perStudent
    };
  };

  // Sessions of one group in a month, whether or not they were marked.
  C.sessionsInMonth = function (state, groupId, month) {
    var g = (state.groups || []).filter(function (x) { return x.id === groupId; })[0];
    if (!g) return [];
    var days = (g.sessions || []).map(function (s) { return +s.d; });
    var out = [];
    var dt = C.parseDate(month + '-01');
    while (C.mKey(dt) === month) {
      if (days.indexOf(dt.getDay()) >= 0) out.push(C.dateKey(dt));
      dt = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 1);
    }
    return out;
  };

  /* ============================================================
     10. the data check — proves the books add up
     ============================================================ */

  C.audit = function (state) {
    var issues = [];
    var push = function (level, code, message) { issues.push({ level: level, code: code, message: message }); };

    var studentIds = {}, groupIds = {}, nos = {}, payIds = {}, attKeys = {};

    (state.students || []).forEach(function (s) {
      if (studentIds[s.id]) push('error', 'dup-student', 'طالب مكرر بنفس المعرّف: ' + s.name);
      studentIds[s.id] = s;
      if (!s.name || !String(s.name).trim()) push('error', 'student-name', 'طالب من غير اسم.');
    });

    (state.groups || []).forEach(function (g) {
      if (groupIds[g.id]) push('error', 'dup-group', 'مجموعة مكررة بنفس المعرّف: ' + g.name);
      groupIds[g.id] = g;
      if (!g.name || !String(g.name).trim()) push('error', 'group-name', 'مجموعة من غير اسم.');
      if (!(g.priceP >= 0)) push('error', 'group-price', 'سعر اشتراك غير صالح في: ' + g.name);
    });

    (state.enrollments || []).forEach(function (e) {
      if (!studentIds[e.studentId]) push('error', 'enr-student', 'اشتراك مربوط بطالب غير موجود.');
      if (!groupIds[e.groupId]) push('error', 'enr-group', 'اشتراك مربوط بمجموعة غير موجودة.');
      if (!C.isMonth(e.fromMonth)) push('error', 'enr-from', 'شهر بداية غير صالح في اشتراك.');
      if (e.toMonth && !C.isMonth(e.toMonth)) push('error', 'enr-to', 'شهر نهاية غير صالح في اشتراك.');
      if (e.toMonth && e.toMonth < e.fromMonth) push('error', 'enr-order', 'شهر النهاية قبل شهر البداية في اشتراك.');
      if (!(e.priceP >= 0)) push('error', 'enr-price', 'سعر اشتراك غير صالح.');
      (e.priceChanges || []).forEach(function (ch) {
        if (!C.isMonth(ch.fromMonth)) push('error', 'enr-change', 'شهر تغيير سعر غير صالح.');
      });
    });

    (state.payments || []).forEach(function (p) {
      if (payIds[p.id]) push('error', 'dup-payment', 'دفعة مكررة بنفس المعرّف.');
      payIds[p.id] = 1;
      if (!studentIds[p.studentId]) push('error', 'pay-student', 'دفعة مربوطة بطالب غير موجود.');
      if (!C.isDate(p.date)) push('error', 'pay-date', 'تاريخ دفعة غير صالح.');
      if (!(p.amountP > 0)) push('error', 'pay-amount', 'قيمة دفعة لازم تكون أكبر من صفر.');
      if (!p.voided) {
        if (nos[p.no]) push('error', 'pay-no', 'رقم إيصال مكرر: ' + p.no);
        nos[p.no] = 1;
      }
      if (p.voided && !p.voidReason) push('warn', 'void-reason', 'إيصال ملغي من غير سبب: ' + p.no);
    });

    (state.attendance || []).forEach(function (a) {
      var k = a.groupId + '|' + a.date + '|' + a.studentId;
      if (attKeys[k]) push('error', 'dup-att', 'تحضير مكرر لنفس الطالب في نفس اليوم.');
      attKeys[k] = 1;
      if (!groupIds[a.groupId]) push('error', 'att-group', 'تحضير لمجموعة غير موجودة.');
      if (!studentIds[a.studentId]) push('error', 'att-student', 'تحضير لطالب غير موجود.');
      if (!C.isDate(a.date)) push('error', 'att-date', 'تاريخ تحضير غير صالح.');
      if (['present', 'absent', 'late', 'excused'].indexOf(a.status) < 0) {
        push('error', 'att-status', 'حالة تحضير غير معروفة.');
      }
    });

    (state.expenses || []).forEach(function (x) {
      if (!C.isDate(x.date)) push('error', 'exp-date', 'تاريخ مصروف غير صالح.');
      if (!(x.amountP > 0)) push('error', 'exp-amount', 'قيمة مصروف لازم تكون أكبر من صفر.');
    });

    // The books themselves: every charge either paid or owed, nothing lost.
    var al = C.allocate(state);
    var totalCharged = 0, totalPaid = 0, totalCredit = 0;
    Object.keys(al.byStudent).forEach(function (sid) {
      var b = al.byStudent[sid];
      b.charges.forEach(function (c) {
        totalCharged += c.amountP;
        totalPaid += c.paidP;
        var partSum = c.parts.reduce(function (s, p) { return s + p.amountP; }, 0);
        if (partSum !== c.paidP) push('error', 'alloc-sum', 'توزيع دفعة لا يساوي المدفوع في شهر ' + c.month);
        if (c.paidP < 0 || c.paidP > c.amountP) push('error', 'alloc-range', 'مبلغ مدفوع خارج الحدود في شهر ' + c.month);
      });
      totalCredit += b.creditP;
    });
    var cashIn = (state.payments || []).reduce(function (s, p) {
      return s + (p.voided ? 0 : p.amountP);
    }, 0);
    if (totalPaid + totalCredit !== cashIn) {
      push('error', 'cash-mismatch', 'المدفوع + الرصيد لا يساوي مجموع الدفعات.');
    }
    if (totalCharged < totalPaid) push('error', 'overpaid', 'المدفوع أكبر من المستحق.');

    return {
      issues: issues,
      errors: issues.filter(function (i) { return i.level === 'error'; }).length,
      warnings: issues.filter(function (i) { return i.level === 'warn'; }).length,
      totals: { chargedP: totalCharged, paidP: totalPaid, creditP: totalCredit, cashP: cashIn }
    };
  };

  /* ============================================================
     11. phone numbers, for the reminder link
     ============================================================ */

  C.waPhone = function (raw) {
    var s = String(raw || '').replace(AR_DIGITS, function (d) {
      return String(d.charCodeAt(0) - 0x0660);
    }).replace(/[^\d+]/g, '');
    if (!s) return '';
    if (s.indexOf('+') === 0) s = s.slice(1);
    if (s.indexOf('00') === 0) s = s.slice(2);
    if (s.indexOf('0') === 0) s = '20' + s.slice(1);
    if (s.length < 10) return '';
    return s;
  };

  C.waLink = function (phone, text) {
    var p = C.waPhone(phone);
    if (!p) return '';
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text || '');
  };

  /* ============================================================
     12. a clean starting state
     ============================================================ */

  // Receipt numbers are derived from the highest number ever used, so a lost
  // counter can never hand out a number twice.
  C.nextReceiptNo = function (state) {
    var max = 0;
    (state.payments || []).forEach(function (p) { if ((p.no || 0) > max) max = p.no || 0; });
    var seq = (state.settings && state.settings.receiptSeq) || 0;
    return (seq > max ? seq : max) + 1;
  };

  C.blankState = function () {
    return {
      v: 1,
      settings: {
        centerName: '',
        phone: '',
        address: '',
        codeHash: '',
        codeSalt: '',
        receiptSeq: 0,
        receiptPrefix: 'إيصال',
        dueDay: 5,
        theme: 'light',
        lockMin: 30,
        createdAt: new Date().toISOString()
      },
      teachers: [],
      groups: [],
      students: [],
      enrollments: [],
      payments: [],
      attendance: [],
      expenses: []
    };
  };

  return C;
});
