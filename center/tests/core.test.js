/* MADAR — core arithmetic tests. Run: node center/tests/core.test.js
   Every expected number here is written by hand, not produced by the code. */
C = require('../core.js');
// Pin the clock so every expected number below is fixed, not relative to today.
C._now = '2026-12';

let fails = 0, passes = 0;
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
eq(C.fmtP(1250), '12.50', 'fmtP 1250');
eq(C.fmtP(60000), '600.00', 'fmtP 60000');
eq(C.fmtP(123456789), '1,234,567.89', 'fmtP thousands');
eq(C.fmtP(5), '0.05', 'fmtP 5');
eq(C.fmtP(-300), '-3.00', 'fmtP negative');
eq(C.fmtShort(60000), '600', 'fmtShort whole');
eq(C.fmtShort(60050), '600.50', 'fmtShort fraction');

/* ---------- months ---------- */
eq(C.mKey('2026-12-11'), '2026-12', 'mKey date');
eq(C.mAdd('2026-12', 1), '2027-01', 'mAdd year roll');
eq(C.mAdd('2026-01', -1), '2025-12', 'mAdd back');
eq(C.mAdd('2026-12', -12), '2025-12', 'mAdd -12');
eq(C.mDiff('2027-02', '2026-11'), 3, 'mDiff');
eq(C.mRange('2026-11', '2027-02').join(','), '2026-11,2026-12,2027-01,2027-02', 'mRange');
eq(C.mRange('2026-12', '2026-11').length, 0, 'mRange backwards');
eq(C.isMonth('2026-13'), false, 'isMonth 13');
eq(C.isMonth('2026-12'), true, 'isMonth ok');
eq(C.isDate('2026-02-30'), false, 'isDate feb 30');
eq(C.mLabel('2026-12'), 'ديسمبر 2026', 'mLabel');

/* ---------- fixture ----------
   A center with one group at 600/month. Student joins October 2026.
   Today is treated as 2026-12 for these tests via explicit horizons. */
function fixture() {
  const s = C.blankState();
  s.groups.push({ id: 'g1', name: 'مجموعة أ', priceP: 60000, sessions: [{ d: 0, f: '16:00', t: '18:00' }] });
  s.students.push({ id: 's1', name: 'أحمد', createdAt: '2026-10-03' });
  s.students.push({ id: 's2', name: 'منى', createdAt: '2026-10-03' });
  s.enrollments.push({ id: 'e1', studentId: 's1', groupId: 'g1', fromMonth: '2026-10', toMonth: null, priceP: 60000 });
  s.enrollments.push({ id: 'e2', studentId: 's2', groupId: 'g1', fromMonth: '2026-10', toMonth: null, priceP: 60000 });
  return s;
}

/* ---------- charges ---------- */
let st = fixture();
let ch = C.chargesFor(st, '2026-12');
eq(ch.length, 6, 'six charges oct-dec for two students');
eq(ch.filter(c => c.studentId === 's1').length, 3, 'three months for s1');
eq(ch.reduce((a, c) => a + c.amountP, 0), 360000, 'total charged 3600.00');

// a student who stopped in November owes nothing after November
st.enrollments[0].toMonth = '2026-11';
ch = C.chargesFor(st, '2026-12');
eq(ch.filter(c => c.studentId === 's1').length, 2, 'stopped student has 2 charges');
eq(ch.filter(c => c.studentId === 's1' && c.month === '2026-12').length, 0, 'no december charge after stop');

// price change from December
st = fixture();
st.enrollments[0].priceChanges = [{ fromMonth: '2026-12', priceP: 70000 }];
ch = C.chargesFor(st, '2026-12').filter(c => c.studentId === 's1');
eq(ch.map(c => c.amountP).join(','), '60000,60000,70000', 'price change applies from its month');

/* ---------- allocation ---------- */
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-11-05', amountP: 60000, method: 'cash' });
let al = C.allocate(st, '2026-12');
let b = al.byStudent.s1;
eq(b.charges[0].paidP, 60000, 'october paid by november payment');
eq(b.charges[1].paidP, 0, 'november unpaid');
eq(b.arrearsP, 120000, 's1 owes nov+dec');
eq(b.creditP, 0, 'no credit');

// one payment covering two months
st.payments.push({ id: 'p2', no: 2, studentId: 's1', date: '2026-12-03', amountP: 120000, method: 'cash' });
al = C.allocate(st, '2026-12');
b = al.byStudent.s1;
eq(b.charges[1].paidP, 60000, 'november paid by december payment');
eq(b.charges[2].paidP, 60000, 'december paid by december payment');
eq(b.arrearsP, 0, 's1 clear');
eq(b.creditP, 0, 'no credit after exact');
eq(al.partsByPayment.p2.length, 2, 'p2 split across two months');
eq(al.partsByPayment.p2.reduce((a, p) => a + p.amountP, 0), 120000, 'p2 parts sum');

// overpayment becomes credit, and later charges use it
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 200000, method: 'cash' });
al = C.allocate(st, '2026-12');
b = al.byStudent.s1;
eq(b.chargedP, 180000, 'oct-dec charged 1800');
eq(b.paidP, 180000, 'all three months paid');
eq(b.creditP, 20000, '200.00 left as credit');
eq(b.arrearsP, 0, 'nothing owed');

// prepayment before the month exists stays credit, then covers it
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 60000, method: 'cash' });
al = C.allocate(st, '2026-10');
eq(al.byStudent.s1.creditP, 0, 'october payment used on october');
eq(al.byStudent.s1.arrearsP, 0, 'october clear at horizon october');

// partial payment
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 40000, method: 'cash' });
al = C.allocate(st, '2026-10');
eq(al.byStudent.s1.charges[0].paidP, 40000, 'partial payment recorded');
eq(al.byStudent.s1.arrearsP, 20000, 'rest owed');

// voided payment is ignored, but keeps its receipt number
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 60000, method: 'cash', voided: true });
al = C.allocate(st, '2026-10');
eq(al.byStudent.s1.charges[0].paidP, 0, 'voided payment allocates nothing');
eq(al.byStudent.s1.arrearsP, 60000, 'voided payment leaves the month owed');

/* ---------- student account ---------- */
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 60000, method: 'cash' });
st.payments.push({ id: 'p2', no: 2, studentId: 's1', date: '2026-11-06', amountP: 100000, method: 'wallet' });
let acc = C.studentAccount(st, 's1', '2026-12');
eq(acc.rows.length, 3, 'three statement rows');
eq(acc.rows.map(r => r.chargedP).join(','), '60000,60000,60000', 'charged per month');
eq(acc.rows.map(r => r.paidP).join(','), '60000,60000,40000', 'paid per month: 1000 in nov covers nov 600 + dec 400');
eq(acc.rows.map(r => r.dueP).join(','), '0,0,20000', 'due per month');
eq(acc.arrearsP, 20000, 'arrears = 200 left on december');
eq(acc.creditP, 0, 'no credit left, the extra 400 went to december');
eq(acc.chargedP, 180000, 'charged to date');
eq(acc.paidP, 160000, 'paid to date');
eq(acc.balanceP, -20000, 'balance = paid - charged');
eq(acc.payments.length, 2, 'two payments');
eq(acc.payments[0].id, 'p2', 'payments newest first');
eq(acc.payments[0].parts.reduce((a, p) => a + p.amountP, 0), 100000, 'parts sum to payment');

/* ---------- moving a student from a 600 group to a 400 group on the 12th ----------
   The move closes the old subscription the month before and opens the new one in
   the moving month, so that month is billed once, at the new price. */
st = fixture();
st.groups.push({ id: 'g2', name: 'مجموعة ب', priceP: 40000, sessions: [{ d: 1, f: '18:00', t: '20:00' }] });
// s1 leaves g1 for g2 in december
st.enrollments[0].toMonth = '2026-11';
st.enrollments.push({ id: 'e3', studentId: 's1', groupId: 'g2', fromMonth: '2026-12', toMonth: null, priceP: 40000 });
ch = C.chargesFor(st, '2026-12').filter(c => c.studentId === 's1');
eq(ch.filter(c => c.month === '2026-12').length, 1, 'december is billed once after the move');
eq(ch.filter(c => c.month === '2026-12')[0].amountP, 40000, 'december is billed at the new 400 price');
eq(ch.filter(c => c.month === '2026-12')[0].groupId, 'g2', 'december belongs to the new group');
eq(ch.reduce((a, c) => a + c.amountP, 0), 160000, 'oct 600 + nov 600 + dec 400 = 1600, nothing lost');
// a student who had already paid the old 600 for december keeps the extra 200 as credit
st.payments.push({ id: 'po', no: 7, studentId: 's1', date: '2026-10-03', amountP: 60000, method: 'cash' });
st.payments.push({ id: 'pn', no: 8, studentId: 's1', date: '2026-11-03', amountP: 60000, method: 'cash' });
st.payments.push({ id: 'pm', no: 9, studentId: 's1', date: '2026-12-12', amountP: 60000, method: 'cash' });
let acc2 = C.studentAccount(st, 's1', '2026-12');
eq(acc2.arrearsP, 0, 'paid 600 against a 400 month: nothing owed');
eq(acc2.creditP, 20000, 'the extra 200 stays as credit, not lost');
eq(acc2.paidP, 160000, 'allocated = 1800 paid minus the 200 credit, so 1600');

/* ---------- arrears list ---------- */
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-12-01', amountP: 180000, method: 'cash' });
let ar = C.arrears(st, '2026-12');
eq(ar.count, 1, 'one student owes');
eq(ar.rows[0].studentId, 's2', 'it is s2');
eq(ar.totalP, 120000, 'on the 1st s2 owes 1200: december is due, not late');
eq(ar.rows[0].months.length, 2, 'two late months on the 1st');
C._today = '2026-12-06';
ar = C.arrears(st, '2026-12');
eq(ar.totalP, 180000, 'after the collection day (5th) the whole 1800 is late');
eq(ar.rows[0].months.length, 3, 'three late months once the 5th has passed');
C._today = null;
eq(ar.rows[0].oldestMonth, '2026-10', 'oldest month first');

/* ---------- month report ---------- */
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-11-05', amountP: 120000, method: 'cash' });
st.payments.push({ id: 'p2', no: 2, studentId: 's2', date: '2026-11-09', amountP: 60000, method: 'wallet' });
st.expenses.push({ id: 'x1', date: '2026-11-10', amountP: 25000, category: 'كهربا' });
let rep = C.monthReport(st, '2026-11');
eq(rep.chargedP, 120000, 'november charged 1200');
eq(rep.allocatedP, 60000, 'only s1 paid for november itself');
eq(rep.remainingP, 60000, 's2 still owes november');
eq(rep.collectedP, 180000, 'november cash 1800');
eq(rep.byMethod.cash, 120000, 'cash 1200');
eq(rep.byMethod.wallet, 60000, 'wallet 600');
eq(rep.expensesP, 25000, 'expenses 250');
eq(rep.netP, 155000, 'net 1550');
eq(rep.arrearsP, 60000, 'arrears at end of november: s2 november only');
eq(rep.arrearsStudents, 1, 'one student in arrears at end of november');
eq(rep.byGroup.length, 1, 'one group row');
eq(rep.byGroup[0].students, 2, 'two students in the group');
eq(rep.attendance.marked, 0, 'no attendance yet');

// october: nothing paid, so the whole month is owed
rep = C.monthReport(st, '2026-10');
eq(rep.chargedP, 120000, 'october charged');
eq(rep.collectedP, 0, 'october collected 0');
eq(rep.allocatedP, 120000, 'october was settled later, by money paid in november');
eq(rep.remainingP, 0, 'october nothing left');
eq(rep.arrearsP, 0, 'nothing owed at end of october');
eq(rep.arrearsStudents, 0, 'nobody in arrears at end of october');

/* ---------- attendance ---------- */
st = fixture();
st.attendance.push({ id: 'a1', groupId: 'g1', date: '2026-12-06', studentId: 's1', status: 'present' });
st.attendance.push({ id: 'a2', groupId: 'g1', date: '2026-12-06', studentId: 's2', status: 'absent' });
st.attendance.push({ id: 'a3', groupId: 'g1', date: '2026-12-13', studentId: 's1', status: 'late' });
let att = C.attendanceStats(st, '2026-12-01', '2026-12-31');
eq(att.sessions, 2, 'two sessions');
eq(att.present, 1, 'one present');
eq(att.absent, 1, 'one absent');
eq(att.late, 1, 'one late');
eq(att.ratePct, 66.7, 'attendance 66.7%');
eq(C.sessionsInMonth(st, 'g1', '2026-12').length, 4, 'sundays in december 2026: 6,13,20,27');
eq(C.sessionsInMonth(st, 'g1', '2026-11').length, 5, 'sundays in november 2026: 1,8,15,22,29');

/* ---------- audit ---------- */
st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 60000, method: 'cash' });
st.payments.push({ id: 'p2', no: 1, studentId: 's2', date: '2026-10-06', amountP: 60000, method: 'cash' });
let aud = C.audit(st);
ok(aud.errors > 0, 'audit catches duplicate receipt number');
ok(aud.issues.some(i => i.code === 'pay-no'), 'duplicate receipt flagged');

st = fixture();
st.payments.push({ id: 'p1', no: 1, studentId: 's1', date: '2026-10-05', amountP: 60000, method: 'cash' });
aud = C.audit(st);
eq(aud.errors, 0, 'clean books have no errors');
eq(aud.totals.cashP, 60000, 'audit cash total');

/* ---------- phone ---------- */
eq(C.waPhone('01012345678'), '201012345678', 'wa egypt local');
eq(C.waPhone('+20 101 234 5678'), '201012345678', 'wa international');
eq(C.waPhone('٠١٠١٢٣٤٥٦٧٨'), '201012345678', 'wa arabic digits');
eq(C.waPhone('123'), '', 'wa too short');

/* ---------- fuzz: invariants that must hold for any data ---------- */
function rnd(n) { return Math.floor(Math.random() * n); }
const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01'];
for (let t = 0; t < 400; t++) {
  const s = C.blankState();
  const gCount = 1 + rnd(3);
  for (let g = 0; g < gCount; g++) {
    s.groups.push({ id: 'g' + g, name: 'G' + g, priceP: (1 + rnd(1200)) * 100, sessions: [{ d: rnd(7), f: '10:00', t: '12:00' }] });
  }
  const sCount = 1 + rnd(6);
  for (let i = 0; i < sCount; i++) {
    s.students.push({ id: 's' + i, name: 'S' + i, createdAt: '2026-09-01' });
    const eCount = 1 + rnd(2);
    for (let e = 0; e < eCount; e++) {
      const from = MONTHS[rnd(MONTHS.length)];
      const to = rnd(2) === 0 ? null : C.mAdd(from, rnd(3));
      s.enrollments.push({
        id: 'e' + i + '_' + e, studentId: 's' + i, groupId: 'g' + rnd(gCount),
        fromMonth: from, toMonth: to, priceP: (1 + rnd(1200)) * 100,
        priceChanges: rnd(3) === 0 ? [{ fromMonth: C.mAdd(from, 1), priceP: (1 + rnd(1500)) * 100 }] : []
      });
    }
  }
  const pCount = rnd(8);
  for (let p = 0; p < pCount; p++) {
    s.payments.push({
      id: 'p' + p, no: p + 1, studentId: 's' + rnd(sCount),
      date: MONTHS[rnd(MONTHS.length)] + '-' + String(1 + rnd(27)).padStart(2, '0'),
      amountP: (1 + rnd(3000)) * 100, method: ['cash', 'wallet', 'bank'][rnd(3)]
    });
  }
  const horizon = '2027-01';
  const al = C.allocate(s, horizon);
  let cash = 0;
  s.payments.forEach(p => { if (!p.voided) cash += p.amountP; });
  let paid = 0, credit = 0;
  Object.keys(al.byStudent).forEach(sid => {
    const b = al.byStudent[sid];
    b.charges.forEach(c => {
      paid += c.paidP;
      if (c.paidP < 0 || c.paidP > c.amountP) { fails++; console.log('FUZZ: paid out of range'); }
      const sum = c.parts.reduce((a, x) => a + x.amountP, 0);
      if (sum !== c.paidP) { fails++; console.log('FUZZ: parts do not sum'); }
    });
    credit += b.creditP;
    if (b.creditP < 0) { fails++; console.log('FUZZ: negative credit'); }
  });
  if (paid + credit !== cash) { fails++; console.log('FUZZ: money not conserved ' + paid + '+' + credit + ' vs ' + cash); }
  const aud2 = C.audit(s);
  if (aud2.errors > 0) { fails++; console.log('FUZZ: audit errors on valid data: ' + JSON.stringify(aud2.issues.slice(0, 3))); }
  // every month's report must balance: allocated + remaining = charged
  MONTHS.forEach(m => {
    const r = C.monthReport(s, m);
    if (r.allocatedP + r.remainingP !== r.chargedP) { fails++; console.log('FUZZ: report does not balance'); }
    if (r.netP !== r.collectedP - r.expensesP) { fails++; console.log('FUZZ: net wrong'); }
  });
}

console.log((fails ? 'FAILED ' + fails : 'ALL PASS') + ' — ' + passes + ' checks passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
