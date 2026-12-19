/* ============================================================
   عنبر — demo mode (same code, one flag)
   ------------------------------------------------------------
   /broiler/?demo=1 opens the program on a full sample farm with no
   code. Same build as the real program: this file only seeds a state
   and keeps every write in memory, so a visitor can add, edit, delete,
   print and export without touching anybody's real data - and every
   visit starts again from the same sample.

   Isolation: while ?demo=1 is on, localStorage for the program's own
   keys ("tantawe_broiler_*") is served from a map in memory.
   ============================================================ */
(function (root) {
  'use strict';
  var DEMO = /[?&]demo=1/.test(root.location.search);
  if (!DEMO) return;

  root.BR_DEMO = true;
  var mem = {};
  var seeded = false;

  function seed() {
    var BR = root.BR, C = BR.calc;
    var std = C.stdDefaults();
    var today = C.todayISO();
    var n = 0;
    function nid(p) { n++; return p + '_dm' + n; }

    var st = {
      v: 1,
      farm: {
        name: 'مزرعة النور',
        owner: 'محمد طنطاوي',
        phone: '01001234567',
        place: 'شبين الكوم — المنوفية · عنبر ٢'
      },
      sec: { salt: 'demo', hash: 'demo' },
      std: std,
      cycles: [],
      cur: '',
      created: new Date().toISOString()
    };

    /* دورة كاملة جاهزة: بيع وفلوس وحساب مقفول */
    function buildCycle(o) {
      var cy = {
        id: nid('c'), name: o.name, house: o.house || '', start: o.start,
        chicks: o.chicks, chickPrice: o.chickPrice, targetDays: o.targetDays || std.saleAge,
        closed: !!o.closed, closeDay: o.closed ? o.days : 0,
        daily: [], weights: [], feeds: [], costs: [], sales: [],
        vaccinesDone: {}, notes: o.notes || '', created: new Date().toISOString()
      };
      var deadPlan = o.deadPlan;
      var live = o.chicks;
      var kgByPhase = { s: 0, g: 0, f: 0 };
      for (var d = 1; d <= o.days; d++) {
        var date = C.addDays(cy.start, d - 1);
        var dead = deadPlan[d] || 0;
        var ph = C.phaseOf(std, d);
        var perBird = C.stdRow(std, d).f / 1000;
        var feed = Math.round(perBird * live);
        kgByPhase[ph] += feed;
        cy.daily.push({
          id: nid('d'), date: date, dead: dead, cull: 0,
          feed: ph === 's' ? { s: feed, g: 0, f: 0 } : (ph === 'g' ? { s: 0, g: feed, f: 0 } : { s: 0, g: 0, f: feed }),
          water: Math.round(feed * 1.8),
          temp: d <= 3 ? 33 : (d <= 10 ? 30 : 27),
          note: d === 4 ? 'تاني يوم حر شديد — زوّدنا التهوية' : ''
        });
        live -= dead;
      }
      /* الأوزان على المعيار (أو أعلى شوية)، عشان الأرقام تبقى متسقة
         مع العلف المسجل بدل ما البرنامج يحذّر من حاجة في الديمو نفسه */
      [7, 14, 22, 28].forEach(function (d) {
        if (d > o.days) return;
        var w = C.stdRow(std, d).w / 1000 * (o.weightFactor || 1.02);
        cy.weights.push({
          id: nid('w'), date: C.addDays(cy.start, d - 1), birds: 50,
          totalKg: +(50 * w).toFixed(2), note: ''
        });
      });
      /* العلف المشترى = اللي اتاكل فعلاً في كل مرحلة */
      [['s', 0, 'علف بادي'], ['g', 9, 'علف نامي'], ['f', 19, 'علف ناهي']].forEach(function (x) {
        var kg = kgByPhase[x[0]];
        if (!kg || x[1] > o.days) return;
        cy.feeds.push({
          id: nid('f'), date: C.addDays(cy.start, x[1]), phase: x[0],
          bags: Math.round(kg / 50) + 2, kgPerBag: 50,
          pricePerTon: std.feedPrices[x[0]], note: x[2]
        });
      });
      cy.costs.push({ id: nid('k'), date: C.addDays(cy.start, 0), cat: 'med', amount: Math.round(o.chicks * 3.2), note: 'تحصينات وأدوية' });
      cy.costs.push({ id: nid('k'), date: C.addDays(cy.start, 0), cat: 'lab', amount: Math.round(o.chicks * 4), note: 'عامل العنبر' });
      cy.costs.push({ id: nid('k'), date: C.addDays(cy.start, 5), cat: 'util', amount: Math.round(o.chicks * 2.6), note: 'كهرباء وغاز' });
      cy.costs.push({ id: nid('k'), date: C.addDays(cy.start, 0), cat: 'litter', amount: Math.round(o.chicks * 1.5), note: 'نقدة' });
      cy.costs.push({ id: nid('k'), date: C.addDays(cy.start, 12), cat: 'trans', amount: Math.round(o.chicks * 1.1), note: 'نقل علف' });
      (o.sales || []).forEach(function (s) {
        cy.sales.push(s.kind === 'manure'
          ? { id: nid('m'), kind: 'manure', date: C.addDays(cy.start, s.day - 1), amount: s.amount, note: s.note || '' }
          : { id: nid('s'), date: C.addDays(cy.start, s.day - 1), birds: s.birds, totalKg: s.totalKg, price: s.price, note: s.note || '' });
      });
      (std.vaccines || []).forEach(function (v, i) {
        if (v.day <= o.days - 2) cy.vaccinesDone['v' + i] = C.addDays(cy.start, v.day - 1);
      });
      st.cycles.push(cy);
      return cy;
    }

    /* دورة شغالة دلوقتي — يوم ٢٢ */
    var a = buildCycle({
      name: 'دورة ديسمبر', house: 'عنبر ٢', start: C.addDays(today, -21), chicks: 1000,
      chickPrice: std.chickPrice, days: 22, closed: false,
      deadPlan: { 1: 5, 2: 3, 3: 2, 5: 1, 8: 2, 11: 1, 14: 2, 17: 1, 20: 1 },
      sales: [{ kind: 'manure', day: 15, amount: 1800, note: 'فرزة أولى' }],
      notes: 'الدورة ماشية كويس. متوسط الوزن أعلى من المعيار بـ٣٪.'
    });

    /* دورة قديمة مقفولة — عشان السجل والتقارير يبان فيهم تاريخ */
    var b = buildCycle({
      name: 'دورة أكتوبر', house: 'عنبر ١', start: C.addDays(today, -75), chicks: 800,
      chickPrice: std.chickPrice, days: 35, closed: true,
      deadPlan: { 1: 4, 2: 3, 3: 2, 4: 2, 6: 1, 9: 2, 12: 1, 15: 2, 18: 1, 22: 2, 26: 1, 30: 1 },
      sales: [
        { day: 34, birds: 720, totalKg: 1426, price: 68, note: 'بيع أول' },
        { day: 35, birds: 58, totalKg: 107, price: 66, note: 'بيع باقي' },
        { kind: 'manure', day: 36, amount: 1500, note: 'فرزة' }
      ],
      notes: 'قفلناها على ٣٥ يوم. نسبة النافق ٤.٤٪.'
    });

    st.cur = a.id;
    return st;
  }

  function ensure() {
    if (seeded) return;
    seeded = true;
    try { mem['tantawe_broiler_v1'] = JSON.stringify(seed()); }
    catch (e) { mem['tantawe_broiler_v1'] = '{}'; }
    mem['tantawe_broiler_tries'] = '{"n":0,"t":0}';
  }

  var proto = root.Storage && root.Storage.prototype;
  if (proto) {
    var realGet = proto.getItem, realSet = proto.setItem, realRemove = proto.removeItem;
    function mine(self, k) { return self === root.localStorage && String(k).indexOf('tantawe_broiler') === 0; }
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

  /* الديمو مش مقفول بكود، والبرنامج بيفتح على طول */
  document.addEventListener('DOMContentLoaded', function () {
    try { if (root.BR && root.BR.core) root.BR.core.unlocked = function () { return true; }; } catch (e) { }
    bar();
  });

  function bar() {
    if (document.getElementById('demoBar')) return;
    var d = document.createElement('div');
    d.id = 'demoBar';
    d.className = 'demo-bar';
    d.innerHTML =
      '<span class="demo-tx"><b>نسخة تجريبية</b> — مزرعة وهمية بدورتين كاملين. جرّب براحتك: ' +
      'أي حاجة تضيفها أو تعدّلها بتفضل في الجلسة دي بس، ومش بتتحفظ ومش بتلمس بياناتك الحقيقية.</span>' +
      '<span class="demo-acts">' +
      '<a class="demo-btn" href="https://wa.me/201028438896?text=' +
      encodeURIComponent('شفت ديمو عنبر وعايز نسخة لمزرعتنا') + '" target="_blank" rel="noopener">عايز نسخة لمزرعتنا</a>' +
      '<button type="button" id="demoReset">رجّع الديمو زي ما كان</button>' +
      '<a class="demo-btn demo-btn--ghost" href="/broiler/">ابدأ بمزرعتك الحقيقية</a>' +
      '</span>';
    document.body.appendChild(d);
    document.body.classList.add('has-demo-bar');
    document.getElementById('demoReset').addEventListener('click', function () { root.location.reload(); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
