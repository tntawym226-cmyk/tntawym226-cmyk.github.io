/* مصنع (MASNA3) — machines, products, chapters. */
(function (root) {
  'use strict';

  var MACHINES = [
    { id: 'cut', name: { ar: 'منشار', en: 'Saw' }, cost: 400, upkeep: 8, cap: 6, capUp: 2, power: 3, crew: 1, setup: 0,
      desc: { ar: 'أول خطوة في كل حاجة تقريبًا. سريع ورخيص.', en: 'The first step in almost everything. Fast and cheap.' } },
    { id: 'weld', name: { ar: 'لحام', en: 'Welder' }, cost: 620, upkeep: 10, cap: 5, capUp: 1.6, power: 4, crew: 1, setup: 1,
      desc: { ar: 'بيلحم القطع ببعض.', en: 'Joins the parts.' } },
    { id: 'press', name: { ar: 'مكبس', en: 'Press' }, cost: 700, upkeep: 9, cap: 7, capUp: 2, power: 5, crew: 1, setup: 1,
      desc: { ar: 'بيصب الألواح والمعدن.', en: 'Forms sheets and metal.' } },
    { id: 'paint', name: { ar: 'دهان', en: 'Paint booth' }, cost: 760, upkeep: 11, cap: 4, capUp: 1.4, power: 5, crew: 1, setup: 1,
      desc: { ar: 'بطيء، وغالبًا هو اللي بيحدد سرعة الخط.', en: 'Slow — usually the one setting the pace.' } },
    { id: 'assembly', name: { ar: 'تجميع', en: 'Assembly' }, cost: 940, upkeep: 13, cap: 3.5, capUp: 1.2, power: 6, crew: 2, setup: 1,
      desc: { ar: 'محتاج عاملين، وبياكل كهربا.', en: 'Wants two workers, and it drinks power.' } },
    { id: 'polish', name: { ar: 'تلميع', en: 'Polisher' }, cost: 640, upkeep: 8, cap: 6, capUp: 1.8, power: 3, crew: 1, setup: 1,
      desc: { ar: 'اللمسة الأخيرة قبل التغليف.', en: 'The last touch before packing.' } },
    { id: 'pack', name: { ar: 'تغليف', en: 'Packing' }, cost: 520, upkeep: 7, cap: 8, capUp: 2.5, power: 2, crew: 1, setup: 0,
      desc: { ar: 'بيغلّف ويجهّز للشحن.', en: 'Wraps it and gets it out the door.' } }
  ];

  var PRODUCTS = [
    { id: 'table', name: { ar: 'ترابيزة', en: 'Table' }, recipe: ['cut', 'weld', 'paint'], price: 190, setup: 0 },
    { id: 'chair', name: { ar: 'كرسي', en: 'Chair' }, recipe: ['cut', 'weld', 'paint', 'pack'], price: 250, setup: 0 },
    { id: 'desk', name: { ar: 'مكتب', en: 'Desk' }, recipe: ['cut', 'assembly', 'polish', 'pack'], price: 390, setup: 1 },
    { id: 'cabinet', name: { ar: 'دولاب', en: 'Cabinet' }, recipe: ['cut', 'press', 'paint', 'pack'], price: 340, setup: 1 },
    { id: 'bed', name: { ar: 'سرير', en: 'Bed' }, recipe: ['cut', 'weld', 'assembly', 'pack'], price: 430, setup: 1 },
    { id: 'stove', name: { ar: 'بوتاجاز', en: 'Stove' }, recipe: ['press', 'weld', 'assembly', 'paint', 'pack'], price: 720, setup: 2 }
  ];

  var CHAPTERS = [
    { n: 1, title: { ar: 'ورشة صغيرة', en: 'Small workshop' }, sub: { ar: 'ماكينة ورا ماكينة.', en: 'One machine after another.' },
      unlocked: ['cut', 'weld', 'paint', 'pack'] },
    { n: 2, title: { ar: 'خط كامل', en: 'A full line' }, sub: { ar: 'كل خطوة في مكانها.', en: 'Every step in its place.' },
      unlocked: ['cut', 'weld', 'press', 'paint', 'pack'] },
    { n: 3, title: { ar: 'تجميع', en: 'Assembly' }, sub: { ar: 'منتج أكبر، وخط أطول.', en: 'Bigger product, longer line.' },
      unlocked: ['cut', 'weld', 'press', 'paint', 'assembly', 'pack'] },
    { n: 4, title: { ar: 'تلميع', en: 'Finishing' }, sub: { ar: 'اللمسة اللي بتفرق في السعر.', en: 'The touch that changes the price.' },
      unlocked: 'all' },
    { n: 5, title: { ar: 'مصنع', en: 'The factory' }, sub: { ar: 'طلبيات أكبر ووقت أقل.', en: 'Bigger orders, less time.' },
      unlocked: 'all' }
  ];

  var TIPS = [
    { ar: 'أبطأ ماكينة في الخط هي اللي بتحدد سرعة المصنع كله. زوّدها الأول.', en: 'The slowest machine on the line sets the pace for all of it. Fix that one first.' },
    { ar: 'كل ماكينة بتاكل كهربا. لو عدّيت المتاح، السرعة بتقل بنسبة النقص.', en: 'Every machine draws power. Go over the supply and the whole line slows by the shortfall.' },
    { ar: 'تغيير المنتج بيوقف الخط شوية (وقت تجهيز). خلّي الطلبية تستاهل.', en: 'Changing the product stops the line for a bit (setup). Make the order worth it.' },
    { ar: 'كل ماكينة محتاجة عاملين حسب نوعها. من غير طاقم، السرعة صفر.', en: 'Each machine needs its crew. With nobody on it, the speed is zero.' }
  ];

  var API = { machines: MACHINES, products: PRODUCTS, chapters: CHAPTERS, tips: TIPS,
    rng: function (seed) {
      var s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    } };
  root.MASNA3_DATA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
