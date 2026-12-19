/* ============================================================
   مدار — demo mode (same code, one flag)
   ------------------------------------------------------------
   /center/?demo=1 opens the program with a full sample centre and
   no code. The demo is the same build as the real program: this file
   only seeds a state and keeps every write in memory, so a visitor
   can add, edit, delete, print and export without touching anybody's
   real data - and every visit starts again from the same sample.

   How the isolation works: while ?demo=1 is on, this file intercepts
   localStorage for the program's own keys ("madar.*") and serves them
   from a map in memory. Nothing is written to the browser, and the
   real centre's data is never read.
   ============================================================ */
(function (root) {
  'use strict';
  var DEMO = /[?&]demo=1/.test(root.location.search);
  if (!DEMO) return;

  root.MADAR_DEMO = true;

  var mem = {};
  var seeded = false;

  /* ---------- the sample centre ---------- */
  function seed() {
    var C = root.MADAR;
    var st = C.blankState();
    var now = C.mNow();
    var M = function (n) { return C.mAdd(now, n); };
    var day = function (n) {
      var d = new Date();
      d.setDate(d.getDate() - n);
      return C.dateKey(d);
    };
    var id = 0;
    function nid(p) { id++; return p + '_d' + id; }

    st.settings.centerName = 'سنتر النور';
    st.settings.phone = '01001234567';
    st.settings.address = 'شبين الكوم — شارع الجيش، فوق مكتبة النور';
    st.settings.codeHash = 'demo';
    st.settings.codeSalt = 'demo';
    st.settings.receiptPrefix = 'إيصال';
    st.settings.receiptSeq = 214;
    st.settings.dueDay = 5;
    st.settings.theme = 'light';

    var t1 = { id: nid('tc'), name: 'أ. منى عبد الله', phone: '01123456789' };
    var t2 = { id: nid('tc'), name: 'أ. أحمد سامي', phone: '01234567890' };
    var t3 = { id: nid('tc'), name: 'أ. هبة فؤاد', phone: '01555667788' };
    st.teachers = [t1, t2, t3];

    var g = function (name, teacherId, subject, priceP, capacity, room, sessions) {
      var x = {
        id: nid('gr'), name: name, teacherId: teacherId, subject: subject, priceP: priceP,
        capacity: capacity, room: room, sessions: sessions, active: true,
        createdAt: new Date().toISOString()
      };
      st.groups.push(x);
      return x;
    };
    var g1 = g('ثالثة إعدادي — رياضة', t2.id, 'رياضيات', 35000, 20, 'قاعة ١', [{ d: 6, f: '16:00', t: '18:00' }, { d: 2, f: '16:00', t: '18:00' }]);
    var g2 = g('ثانية ثانوي — عربي', t1.id, 'لغة عربية', 40000, 18, 'قاعة ٢', [{ d: 0, f: '17:00', t: '19:00' }, { d: 3, f: '17:00', t: '19:00' }]);
    var g3 = g('ابتدائي — إنجليزي', t3.id, 'إنجليزي', 25000, 15, 'قاعة ٣', [{ d: 1, f: '15:00', t: '16:30' }]);
    var g4 = g('أولى ثانوي — علوم', t2.id, 'علوم', 30000, 16, 'قاعة ١', [{ d: 4, f: '18:00', t: '20:00' }]);
    var g5 = g('مراجعة نهائية — رياضة', t2.id, 'رياضيات', 20000, 25, 'القاعة الكبيرة', [{ d: 5, f: '10:00', t: '13:00' }]);

    var names = [
      'يوسف محمد طنطاوي', 'مريم أحمد شعبان', 'عبد الرحمن سيد', 'حبيبة مصطفى', 'كريم إبراهيم',
      'نور الدين عادل', 'سلمى حسن', 'محمود عبد العاطي', 'فاطمة الزهراء', 'أحمد ياسر',
      'ملك طارق', 'زياد شريف', 'رقية سالم', 'عمر خالد', 'جنى وليد',
      'مصطفى فتحي', 'هنا محمود', 'علياء سامي', 'إسلام رأفت', 'دينا أشرف'
    ];
    var grades = ['ثالثة إعدادي', 'ثانية ثانوي', 'خامسة ابتدائي', 'أولى ثانوي', 'ثانية ثانوي'];
    var schools = ['مدرسة الشهيد', 'مدرسة النيل', 'مدرسة الجهاد', 'مدرسة السلام', 'مدرسة المستقبل'];

    var students = [];
    names.forEach(function (name, i) {
      var s = {
        id: nid('st'), name: name,
        grade: grades[i % grades.length],
        school: schools[i % schools.length],
        phone: i % 3 === 0 ? '01098765' + (100 + i) : '',
        guardian: i % 2 === 0 ? 'والد ' + name.split(' ')[0] : 'والدة ' + name.split(' ')[0],
        guardianPhone: '0111' + (2000000 + i * 137),
        note: i === 4 ? 'بيتأخر أحيانًا — الأهل طلبوا متابعة' : '',
        active: true,
        createdAt: new Date().toISOString()
      };
      st.students.push(s);
      students.push(s);
    });

    /* اشتراكات: كل طالب في مجموعة، والبداية من ٣ شهور لبعضهم */
    function enroll(s, grp, fromMonth, price) {
      st.enrollments.push({
        id: nid('en'), studentId: s.id, groupId: grp.id,
        fromMonth: fromMonth, toMonth: null, priceP: price || grp.priceP, priceChanges: []
      });
    }
    students.forEach(function (s, i) {
      var first = [g1, g2, g3, g4, g5][i % 5];
      enroll(s, first, M(-3));
      /* طالب من كل أربعة بياخد مجموعة تانية كمان، مش نفس المجموعة */
      if (i % 4 === 0) {
        var second = [g5, g1, g4, g2][i % 4];
        if (second.id !== first.id) enroll(s, second, M(-1));
      }
    });

    /* مدفوعات: الأغلبية دفعت الشهر الحالي، وفيه متأخرات حقيقية */
    var receipt = 180;
    function pay(s, amountP, date, method, note) {
      receipt++;
      st.payments.push({
        id: nid('pm'), no: receipt, studentId: s.id, date: date, amountP: amountP,
        method: method || 'كاش', note: note || '', voided: false, createdAt: new Date().toISOString()
      });
    }
    students.forEach(function (s, i) {
      /* بندفع سعر المجموعة نفسه، فالحساب بيطلع مظبوط ومفيش فروق وهمية */
      var mine = st.enrollments.filter(function (e) { return e.studentId === s.id; });
      var fee = mine.length ? mine[0].priceP : 35000;
      [M(-3), M(-2), M(-1)].forEach(function (m, k) {
        if (i % 7 === 3 && k === 0) return;            /* متأخر شهر */
        pay(s, fee, m + '-0' + ((i % 8) + 2), i % 2 ? 'كاش' : 'فودافون كاش');
      });
      if (i % 5 === 1) return;                          /* لسه ما دفعش الشهر الحالي */
      pay(s, fee, day(i % 18), i % 3 === 0 ? 'إنستاباي' : 'كاش', i % 3 === 0 ? 'دفع الشهر' : '');
    });

    /* حضور آخر أربع حصص لكل مجموعة */
    [g1, g2, g3, g4, g5].forEach(function (grp, gi) {
      for (var k = 0; k < 4; k++) {
        var date = day(k * 7 + gi);
        C.studentsOfGroup(st, grp.id, C.mKey(date)).forEach(function (s, si) {
          var status = (si + k + gi) % 9 === 0 ? 'absent' : ((si + k) % 13 === 0 ? 'late' : 'present');
          st.attendance.push({ id: nid('at'), groupId: grp.id, date: date, studentId: s.id, status: status });
        });
      }
    });

    /* مصروفات الشهر */
    var ex = function (date, category, amountP, note) {
      st.expenses.push({ id: nid('ex'), date: date, category: category, amountP: amountP, note: note || '' });
    };
    ex(M(-1) + '-01', 'إيجار', 400000, 'إيجار القاعات');
    ex(M(-1) + '-03', 'مرتبات', 900000, 'مرتبات المدرسين');
    ex(M(-1) + '-08', 'كهرباء ومياه', 78000, '');
    ex(day(12), 'نظافة وصيانة', 45000, 'تنظيف القاعات');
    ex(day(6), 'طباعة', 32000, 'ملازم المراجعة');
    ex(day(2), 'إنترنت', 21000, '');

    return st;
  }

  function ensure() {
    if (seeded) return;
    seeded = true;
    try {
      mem['madar.center.v1'] = JSON.stringify(seed());
    } catch (e) {
      mem['madar.center.v1'] = '{}';
    }
    mem['madar.theme'] = 'light';
  }

  /* ---------- keep every write in memory ---------- */
  var proto = root.Storage && root.Storage.prototype;
  if (proto) {
    var realGet = proto.getItem, realSet = proto.setItem, realRemove = proto.removeItem;
    function mine(self, k) { return self === root.localStorage && String(k).indexOf('madar.') === 0; }
    proto.getItem = function (k) {
      if (mine(this, k)) { ensure(); return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }
      return realGet.call(this, k);
    };
    proto.setItem = function (k, v) {
      if (mine(this, k)) { ensure(); mem[k] = String(v); return; }
      return realSet.call(this, k, v);
    };
    proto.removeItem = function (k) {
      if (mine(this, k)) { ensure(); delete mem[k]; return; }
      return realRemove.call(this, k);
    };
  }
  /* the code gate is a door for the owner's data; the demo has none */
  try { root.sessionStorage.setItem('madar.unlocked', '1'); } catch (e) { }

  /* ---------- the demo bar ---------- */
  function bar() {
    if (document.getElementById('demoBar')) return;
    var d = document.createElement('div');
    d.id = 'demoBar';
    d.className = 'demo-bar';
    d.innerHTML =
      '<span class="demo-tx"><b>نسخة تجريبية</b> — بيانات وهمية لسنتر خيالي. جرّب براحتك: ' +
      'أي حاجة تضيفها أو تعدّلها بتفضل في الجلسة دي بس، ومش بتتحفظ ومش بتلمس بياناتك الحقيقية.</span>' +
      '<span class="demo-acts">' +
      '<a class="demo-btn" href="https://wa.me/201028438896?text=' +
      encodeURIComponent('شفت ديمو مدار وعايز نسخة لسنترنا') + '" target="_blank" rel="noopener">عايز نسخة لسنترنا</a>' +
      '<button type="button" id="demoReset">رجّع الديمو زي ما كان</button>' +
      '<a class="demo-btn demo-btn--ghost" href="/center/">ابدأ بسنترك الحقيقي</a>' +
      '</span>';
    document.body.appendChild(d);
    document.body.classList.add('has-demo-bar');
    document.getElementById('demoReset').addEventListener('click', function () { root.location.reload(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar);
  else bar();
})(typeof window !== 'undefined' ? window : globalThis);
