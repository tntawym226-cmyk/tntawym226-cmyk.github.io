/* NABD — core arithmetic tests. Run: node clinic/tests/core.test.js
   Every expected number below is written by hand, not produced by the code. */
var C = require('../core.js');
// Pin the clock so every expected number is fixed, not relative to today.
C._now = '2026-12-13';

var fails = 0, passes = 0;
function ok(cond, msg) {
  if (cond) { passes++; } else { fails++; console.log('FAIL: ' + msg); }
}
function eq(actual, expected, msg) {
  ok(actual === expected, msg + ' — got ' + JSON.stringify(actual) + ', expected ' + JSON.stringify(expected));
}

/* ---------- money ---------- */
eq(C.toP('12.5'), 1250, 'toP 12.5');
eq(C.toP('12,50'), null, 'toP 12,50 is ambiguous and refused');
eq(C.toP('1,250'), 125000, 'toP 1,250 thousands');
eq(C.toP('1,234.50'), 123450, 'toP thousands with decimals');
eq(C.toP('١٢.٥'), 1250, 'toP arabic digits');
eq(C.toP(' 600 '), 60000, 'toP 600');
eq(C.toP('600 ج.م'), 60000, 'toP with currency');
eq(C.toP('0.005'), 1, 'toP rounds half up');
eq(C.toP(''), null, 'toP empty');
eq(C.toP('abc'), null, 'toP letters');
eq(C.toP('1.2.3'), null, 'toP two dots');
eq(C.toP('-5'), -500, 'toP negative');
eq(C.toP(12.5), 1250, 'toP number');
eq(C.fmtP(1250), '12.50', 'fmtP 1250');
eq(C.fmtP(60000), '600.00', 'fmtP 60000');
eq(C.fmtP(123456789), '1,234,567.89', 'fmtP thousands');
eq(C.fmtP(5), '0.05', 'fmtP 5');
eq(C.fmtP(-300), '-3.00', 'fmtP negative');
eq(C.fmtP(null), '0.00', 'fmtP null');
eq(C.fmtShort(60000), '600', 'fmtShort whole');
eq(C.fmtShort(60050), '600.50', 'fmtShort fraction');
eq(C.fmtShort(0), '0', 'fmtShort zero');

/* ---------- dates and times ---------- */
eq(C.dateKey('2026-12-13'), '2026-12-13', 'dateKey');
eq(C.isDate('2026-02-30'), false, 'isDate rejects 30 Feb');
eq(C.isDate('2026-02-28'), true, 'isDate accepts 28 Feb');
eq(C.isDate('2024-02-29'), true, 'isDate leap year');
eq(C.addDays('2026-12-31', 1), '2027-01-01', 'addDays year roll');
eq(C.addDays('2026-03-01', -1), '2026-02-28', 'addDays back over month');
eq(C.mKey('2026-12-13'), '2026-12', 'mKey');
eq(C.mAdd('2026-12', 1), '2027-01', 'mAdd forward');
eq(C.mAdd('2026-01', -1), '2025-12', 'mAdd back');
eq(C.mAdd('2026-12', -12), '2025-12', 'mAdd -12');
eq(C.mLabel('2026-12'), 'ديسمبر 2026', 'mLabel');
eq(C.dayName('2026-12-13'), 'الأحد', 'dayName 13 Dec 2026 is a Sunday');
eq(C.fmtDate('2026-12-13'), '13 ديسمبر 2026', 'fmtDate');
eq(C.minutes('09:30'), 570, 'minutes');
eq(C.minutes('9:30'), null, 'minutes needs two digits');
eq(C.minutes('24:00'), null, 'minutes rejects 24:00');
eq(C.fromMinutes(570), '09:30', 'fromMinutes');
eq(C.fromMinutes(1440), '00:00', 'fromMinutes wraps a day');
eq(C.timeLabel('16:05'), '4:05 م', 'timeLabel pm');
eq(C.timeLabel('09:00'), '9:00 ص', 'timeLabel am');
eq(C.timeLabel('12:00'), '12:00 م', 'timeLabel noon');
eq(C.timeLabel('00:30'), '12:30 ص', 'timeLabel midnight');
eq(C.slots('16:00', '18:00', 30).join(','), '16:00,16:30,17:00,17:30', 'slots 30 min');
eq(C.slots('22:00', '16:00', 30).length, 0, 'slots with the ends swapped is empty');
eq(C.slots('16:00', '16:00', 30).length, 0, 'slots of a zero-length day is empty');

/* ---------- the fixture ---------- */
function build() {
  var s = C.blankState();
  s.settings.receiptSeq = 0;
  s.patients = [
    { id: 'p1', code: 'م-001', name: 'أحمد سمير', phone: '01000000001', createdAt: '2026-12-01T10:00:00' },
    { id: 'p2', code: 'م-002', name: 'سارة فؤاد', phone: '01000000002', createdAt: '2026-12-10T10:00:00' },
    { id: 'p3', code: 'م-003', name: 'محمود علي', phone: '01000000003', createdAt: '2026-12-11T10:00:00' }
  ];
  s.visits = [
    { id: 'v1', patientId: 'p1', date: '2026-12-10', time: '16:00', queueNo: 1, type: 'كشف', status: 'done', feeP: 20000, rx: [] },
    { id: 'v2', patientId: 'p2', date: '2026-12-10', time: '16:15', queueNo: 2, type: 'استشارة', status: 'done', feeP: 35000, rx: [] },
    { id: 'v3', patientId: 'p1', date: '2026-12-13', time: '17:00', queueNo: 1, type: 'متابعة', status: 'done', feeP: 15000, rx: [] },
    { id: 'v4', patientId: 'p3', date: '2026-12-13', time: '17:30', queueNo: 2, type: 'كشف', status: 'waiting', feeP: 20000, rx: [] },
    { id: 'v5', patientId: 'p2', date: '2026-12-13', time: '18:00', queueNo: 3, type: 'كشف', status: 'cancelled', feeP: 20000, rx: [] },
    { id: 'v6', patientId: 'p3', date: '2026-12-12', time: '19:00', queueNo: 1, type: 'كشف', status: 'noshow', feeP: 10000, rx: [] }
  ];
  s.payments = [
    { id: 'y5', no: 5, patientId: 'p1', date: '2026-12-05', amountP: 5000, method: 'cash' },
    { id: 'y1', no: 1, patientId: 'p1', date: '2026-12-10', amountP: 20000, method: 'cash' },
    { id: 'y2', no: 2, patientId: 'p2', date: '2026-12-10', amountP: 30000, method: 'cash' },
    { id: 'y4', no: 4, patientId: 'p3', date: '2026-12-12', amountP: 5000, method: 'cash' },
    { id: 'y3', no: 3, patientId: 'p1', date: '2026-12-13', amountP: 20000, method: 'wallet' }
  ];
  return s;
}

/* ---------- counters ---------- */
var S = build();
eq(C.nextReceiptNo(S), 6, 'next receipt after 5');
eq(C.nextQueueNo(S, '2026-12-13'), 4, 'next queue keeps counting cancelled numbers');
eq(C.nextQueueNo(S, '2026-12-14'), 1, 'a new day starts the queue at 1');
eq(C.nextPatientCode(S), 'م-004', 'next patient code');
eq(C.nextPatientCode(C.blankState()), 'م-001', 'first patient code');

/* ---------- allocation ---------- */
var al = C.allocate(S);
// p1: 200.00 + 150.00 charged; paid 200 + 150 + the 50 that arrived early
// (credit) + 50 left over from the 200 wallet payment = 100.00 credit.
eq(al.byPatient.p1.chargedP, 35000, 'p1 charged');
eq(al.byPatient.p1.paidP, 35000, 'p1 paid');
eq(al.byPatient.p1.creditP, 10000, 'p1 credit carries forward');
eq(al.byPatient.p1.arrearsP, 0, 'p1 owes nothing');
// p2: 350.00 charged, 300.00 paid -> 50.00 due. The cancelled visit is not a charge.
eq(al.byPatient.p2.chargedP, 35000, 'p2 charged, cancelled visit excluded');
eq(al.byPatient.p2.paidP, 30000, 'p2 paid');
eq(al.byPatient.p2.arrearsP, 5000, 'p2 owes 50');
// p3: 200.00 waiting + 100.00 no-show, 50.00 paid on the 12th.
eq(al.byPatient.p3.chargedP, 30000, 'p3 charged, no-show is charged');
eq(al.byPatient.p3.paidP, 5000, 'p3 paid');
eq(al.byPatient.p3.arrearsP, 25000, 'p3 owes 250');

// Every piastre of every payment is accounted for: paid + credit = cash in.
var cash = S.payments.reduce(function (t, p) { return t + p.amountP; }, 0);
var paidAll = 0, creditAll = 0;
Object.keys(al.byPatient).forEach(function (k) {
  paidAll += al.byPatient[k].paidP;
  creditAll += al.byPatient[k].creditP;
});
eq(cash, 80000, 'cash in');
eq(paidAll + creditAll, cash, 'paid + credit equals cash in');

/* ---------- a payment cannot pay a visit that had not happened ---------- */
var early = al.charges.filter(function (c) { return c.visitId === 'v1'; })[0];
eq(early.paidP, 20000, 'v1 fully paid');
eq(al.partsByPayment.y5.length, 0, 'the 50 taken on the 5th settled no visit on that day');
eq(al.partsByPayment.y5.length + al.partsByPayment.y3.length >= 1, true, 'later money still settles visits');

/* ---------- one patient's account ---------- */
var acc = C.patientAccount(S, 'p1');
eq(acc.chargedP, 35000, 'account charged to date');
eq(acc.paidP, 35000, 'account paid to date');
eq(acc.arrearsP, 0, 'account arrears');
eq(acc.creditP, 10000, 'account credit');
eq(acc.balanceP, 10000, 'account balance is the credit');
eq(acc.rows.length, 2, 'account rows');
eq(acc.rows[0].visitId, 'v3', 'newest visit first');
eq(acc.rows[1].dueP, 0, 'v1 settled');

var acc3 = C.patientAccount(S, 'p3');
eq(acc3.arrearsP, 25000, 'p3 arrears on the file');
eq(acc3.rows.filter(function (r) { return r.late; }).length, 2, 'both p3 visits are late');
eq(acc3.rows[0].visitId, 'v4', 'p3 newest first');
eq(acc3.rows[0].dueP, 20000, 'p3 waiting visit still due');

/* ---------- arrears ---------- */
var ar = C.arrears(S, '2026-12-13');
eq(ar.count, 2, 'two patients owe');
eq(ar.totalP, 30000, 'arrears total 300.00');
eq(ar.rows[0].patientId, 'p3', 'biggest debt first');
eq(ar.rows[0].totalP, 25000, 'p3 debt');
eq(ar.rows[0].visits, 2, 'p3 owes on two visits');
eq(ar.rows[0].oldest, '2026-12-12', 'p3 oldest unpaid visit');
// Arrears as of the 11th must not include the 13th: only the 50.00 that the
// 10th's consultation was short by is late by then.
var ar11 = C.arrears(S, '2026-12-11');
eq(ar11.totalP, 5000, 'only the consultation shortfall was owed on the 11th');
eq(ar11.count, 1, 'one patient owed on the 11th');

/* ---------- the day ---------- */
var d13 = C.dayReport(S, '2026-12-13');
eq(d13.visits, 3, 'three appointments on the 13th');
eq(d13.count.done, 1, 'one done');
eq(d13.count.waiting, 1, 'one waiting');
eq(d13.count.cancelled, 1, 'one cancelled');
eq(d13.chargedP, 35000, 'day charged excludes the cancelled visit');
eq(d13.chargedVisits, 2, 'two charged visits');
eq(d13.collectedP, 20000, 'day collected');
eq(d13.byMethod.wallet, 20000, 'day wallet');
eq(d13.byMethod.cash, 0, 'day cash');
eq(d13.paymentsCount, 1, 'one receipt today');
eq(d13.avgFeeP, 17500, 'average fee today');
eq(d13.arrearsP, 30000, 'arrears at the end of the 13th');
eq(d13.noShowRate, 0, 'no no-shows today');

var d12 = C.dayReport(S, '2026-12-12');
eq(d12.visits, 1, 'one appointment on the 12th');
eq(d12.count.noshow, 1, 'it was a no-show');
eq(d12.chargedP, 10000, 'no-show is still charged');
eq(d12.collectedP, 5000, 'collected on the 12th');
eq(d12.noShowRate, 100, 'no-show rate 100%');

var d10 = C.dayReport(S, '2026-12-10');
eq(d10.visits, 2, 'two on the 10th');
eq(d10.chargedP, 55000, 'charged on the 10th');
eq(d10.collectedP, 50000, 'collected on the 10th');
eq(d10.byMethod.cash, 50000, 'all cash on the 10th');
eq(d10.newPatients, 1, 'one new patient on the 10th');

var dEmpty = C.dayReport(S, '2026-12-20');
eq(dEmpty.visits, 0, 'quiet day');
eq(dEmpty.collectedP, 0, 'nothing collected on a quiet day');
eq(dEmpty.avgFeeP, 0, 'no average on a quiet day');

/* ---------- the month ---------- */
var m = C.monthReport(S, '2026-12');
eq(m.visits, 6, 'six visits in December');
eq(m.count.done, 3, 'three done');
eq(m.count.noshow, 1, 'one no-show');
eq(m.count.cancelled, 1, 'one cancelled');
eq(m.chargedP, 100000, 'month charged');
eq(m.chargedVisits, 5, 'five charged visits');
eq(m.settledP, 70000, 'settled against December visits');
eq(m.unSettledP, 30000, 'still owed on December visits');
eq(m.collectedP, 80000, 'cash collected in December');
eq(m.byMethod.cash, 60000, 'month cash');
eq(m.byMethod.wallet, 20000, 'month wallet');
eq(m.paymentsCount, 5, 'five receipts in December');
eq(m.newPatients, 3, 'three new patients');
eq(m.activePatients, 3, 'three patients seen');
eq(m.avgFeeP, 20000, 'average fee 200.00');
eq(m.openDays, 3, 'three days with visits');
eq(m.avgPerDayP, 26667, 'average collection per open day');
eq(m.days.length, 31, 'December has 31 days');
eq(m.days[12].collectedP, 20000, 'the 13th in the series');
eq(m.byType.length, 3, 'three visit types');
eq(m.byType[0].type, 'كشف', 'biggest type first');
eq(m.byType[0].chargedP, 50000, 'first-visit revenue: 200 + 200 + 100');
eq(m.byType[1].type, 'استشارة', 'consultation second');
eq(m.byType[1].chargedP, 35000, 'consultation revenue');

var series = C.monthSeries(S, '2026-12', 3);
eq(series.length, 3, 'series length');
eq(series[2].month, '2026-12', 'series ends on the month asked for');
eq(series[0].collectedP, 0, 'October had nothing');
eq(series[2].collectedP, 80000, 'December in the series');

/* ---------- voiding a receipt ---------- */
var S2 = build();
S2.payments.forEach(function (p) {
  if (p.id === 'y2') { p.voided = true; p.voidReason = 'اتكتبت بالغلط'; }
});
var al2 = C.allocate(S2);
eq(al2.byPatient.p2.paidP, 0, 'a voided payment pays nothing');
eq(al2.byPatient.p2.arrearsP, 35000, 'the whole consultation is owed again');
var ar2 = C.arrears(S2, '2026-12-13');
eq(ar2.totalP, 60000, 'arrears after the void: 250 + 350');
eq(C.dayReport(S2, '2026-12-10').collectedP, 20000, 'voided money is out of the day');
eq(C.monthReport(S2, '2026-12').collectedP, 50000, 'voided money is out of the month');
eq(C.nextReceiptNo(S2), 6, 'a voided receipt number is never reused');

/* ---------- the data check ---------- */
var a = C.audit(S);
eq(a.errors, 0, 'clean fixture has no errors');
eq(a.warnings, 0, 'clean fixture has no warnings');
eq(a.totals.chargedP, 100000, 'audit charged');
eq(a.totals.paidP, 70000, 'audit paid');
eq(a.totals.creditP, 10000, 'audit credit');
eq(a.totals.cashP, 80000, 'audit cash');

var bad = build();
bad.payments.push({ id: 'dup', no: 1, patientId: 'p1', date: '2026-12-13', amountP: 1000, method: 'cash' });
ok(C.audit(bad).errors > 0, 'a duplicate receipt number is caught');
var bad2 = build();
bad2.visits.push({ id: 'x', patientId: 'nope', date: '2026-12-13', time: '17:00', queueNo: 9, type: 'كشف', status: 'done', feeP: 100 });
ok(C.audit(bad2).errors > 0, 'a visit with no patient is caught');
var bad3 = build();
bad3.visits.push({ id: 'q', patientId: 'p1', date: '2026-12-13', time: '17:10', queueNo: 1, type: 'كشف', status: 'waiting', feeP: 100 });
ok(C.audit(bad3).errors > 0, 'a duplicate queue number on one day is caught');
var bad4 = build();
bad4.visits.push({ id: 't', patientId: 'p1', date: '2026-12-13', time: '25:00', queueNo: 8, type: 'كشف', status: 'waiting', feeP: 100 });
ok(C.audit(bad4).errors > 0, 'a 25:00 appointment time is caught');
var bad5 = build();
bad5.payments.push({ id: 'z', no: 9, patientId: 'p1', date: '2026-12-13', amountP: 0, method: 'cash' });
ok(C.audit(bad5).errors > 0, 'a zero payment is caught');

/* ---------- a blank program ---------- */
var b = C.blankState();
eq(C.audit(b).errors, 0, 'a blank program has nothing wrong in it');
eq(C.arrears(b, '2026-12-13').totalP, 0, 'a blank program owes nothing');
eq(C.dayReport(b, '2026-12-13').visits, 0, 'a blank program has no visits');
eq(C.monthReport(b, '2026-12').collectedP, 0, 'a blank program collects nothing');

/* ---------- a zero-fee visit ---------- */
var S3 = build();
S3.visits.push({ id: 'v0', patientId: 'p1', date: '2026-12-13', time: '16:30', queueNo: 4, type: 'متابعة', status: 'done', feeP: 0, rx: [] });
var al3 = C.allocate(S3);
eq(al3.byPatient.p1.chargedP, 35000, 'a free visit adds no charge');
eq(C.dayReport(S3, '2026-12-13').chargedVisits, 2, 'a free visit is not counted as charged');
eq(C.dayReport(S3, '2026-12-13').visits, 4, 'but it is still a visit');
eq(C.audit(S3).errors, 0, 'a free visit keeps the books clean');

/* ---------- a big, honest number ---------- */
var S4 = C.blankState();
S4.patients = [{ id: 'p9', name: 'حالة كبيرة', code: 'م-900', createdAt: '2026-12-01T00:00:00' }];
S4.visits = [];
S4.payments = [];
for (var i = 0; i < 40; i++) {
  S4.visits.push({
    id: 'b' + i, patientId: 'p9', date: '2026-12-0' + (1 + (i % 9)),
    time: '1' + (i % 10) + ':00', queueNo: i + 1, type: 'كشف', status: 'done', feeP: 12550, rx: []
  });
}
S4.payments = [{ id: 'big', no: 1, patientId: 'p9', date: '2026-12-13', amountP: 250000, method: 'cash' }];
var al4 = C.allocate(S4);
eq(al4.byPatient.p9.chargedP, 502000, '40 visits at 125.50 = 5020.00');
eq(al4.byPatient.p9.paidP, 250000, 'paid 2500.00');
eq(al4.byPatient.p9.arrearsP, 252000, 'owed 2520.00');
eq(C.audit(S4).errors, 0, 'the big fixture balances');

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
