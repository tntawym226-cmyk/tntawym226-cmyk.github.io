/* محافظة (MAHAFZA) — buildings, chapters, terrain.
   Every number the game plays with is here; the engine reads these defs and
   the mission tests measure the same ones. */
(function (root) {
  'use strict';

  var BUILDINGS = [
    { id: 'road', name: { ar: 'طريق', en: 'Road' }, shape: 'road',
      cost: 30, upkeep: 1, color: '#3B4657',
      desc: { ar: 'كل حاجة لازم تكون جانب طريق موصول بالبوابة.', en: 'Everything must sit beside a road joined to the gate.' } },
    { id: 'house', name: { ar: 'عمارة سكنية', en: 'Apartment block' }, shape: 'low',
      cost: 300, upkeep: 4, power: 2, water: 2, houses: 10, color: '#C98B5E',
      desc: { ar: '١٠ سكان، ومحتاجة كهربا ومية.', en: '10 residents, and it needs power and water.' } },
    { id: 'tower', name: { ar: 'برج سكني', en: 'Tower' }, shape: 'tower',
      cost: 900, upkeep: 10, power: 5, water: 5, houses: 30, color: '#B8734A',
      desc: { ar: '٣٠ ساكن في خلية واحدة.', en: '30 residents on one cell.' } },
    { id: 'shop', name: { ar: 'محل', en: 'Shop' }, shape: 'shop',
      cost: 600, upkeep: 6, power: 2, water: 1, jobs: 6, color: '#4E9A91',
      desc: { ar: '٦ وظايف وضرايب كل شهر.', en: '6 jobs and tax every month.' } },
    { id: 'mall', name: { ar: 'مول', en: 'Mall' }, shape: 'shop',
      cost: 1400, upkeep: 16, power: 7, water: 4, jobs: 22, color: '#3F8C86',
      desc: { ar: '٢٢ وظيفة في خلية واحدة.', en: '22 jobs on one cell.' } },
    { id: 'factory', name: { ar: 'مصنع', en: 'Factory' }, shape: 'factory',
      cost: 1400, upkeep: 22, power: 9, water: 7, jobs: 34, pollution: 6, color: '#8A6A46',
      desc: { ar: '٣٤ وظيفة، بس بينزّل الرضا.', en: '34 jobs, but it drags happiness down.' } },
    { id: 'power', name: { ar: 'محطة كهربا', en: 'Power plant' }, shape: 'plant',
      cost: 900, upkeep: 10, power: -45, color: '#D9A03C',
      desc: { ar: '٤٥ وحدة كهربا.', en: '45 units of power.' } },
    { id: 'water', name: { ar: 'محطة مية', en: 'Water station' }, shape: 'water',
      cost: 750, upkeep: 8, water: -40, color: '#5C9BD1',
      desc: { ar: '٤٠ وحدة مية.', en: '40 units of water.' } },
    { id: 'clinic', name: { ar: 'عيادة', en: 'Clinic' }, shape: 'clinic',
      cost: 820, upkeep: 14, power: 3, water: 2, healthR: 3, color: '#D9695F',
      desc: { ar: 'تغطي العمارات اللي حوالينها ٣ خلايا.', en: 'Covers the homes within 3 cells.' } },
    { id: 'hospital', name: { ar: 'مستشفى', en: 'Hospital' }, shape: 'clinic',
      cost: 2100, upkeep: 32, power: 7, water: 5, healthR: 5, color: '#C7503F',
      desc: { ar: 'تغطية صحية على ٥ خلايا.', en: 'Health cover out to 5 cells.' } },
    { id: 'school', name: { ar: 'مدرسة', en: 'School' }, shape: 'school',
      cost: 980, upkeep: 16, power: 3, water: 2, schoolR: 3, color: '#6E8F5E',
      desc: { ar: 'تغطية تعليمية على ٣ خلايا.', en: 'School cover out to 3 cells.' } },
    { id: 'college', name: { ar: 'جامعة', en: 'College' }, shape: 'school',
      cost: 2200, upkeep: 34, power: 8, water: 5, schoolR: 5, color: '#557A48',
      desc: { ar: 'تغطية تعليمية على ٥ خلايا.', en: 'School cover out to 5 cells.' } },
    { id: 'park', name: { ar: 'حديقة', en: 'Park' }, shape: 'park',
      cost: 240, upkeep: 4, water: 1, parkR: 2, color: '#4F8A5B',
      desc: { ar: 'بترفع الرضا، ورخيصة.', en: 'Cheap, and it lifts happiness.' } },
    { id: 'stadium', name: { ar: 'ملعب', en: 'Stadium' }, shape: 'park',
      cost: 1700, upkeep: 22, power: 5, water: 6, parkR: 4, color: '#4C7F45',
      desc: { ar: 'رضا على ٤ خلايا.', en: 'Happiness out to 4 cells.' } }
  ];

  var ALL = ['road', 'house', 'power', 'water', 'park', 'shop', 'clinic',
             'school', 'tower', 'factory', 'hospital', 'mall', 'college', 'stadium'];

  var CHAPTERS = [
    { n: 1, title: { ar: 'البداية', en: 'The start' },
      sub: { ar: 'أرض فاضية، طريق، وعمارة.', en: 'Empty land, a road, one block.' },
      unlocked: ['road', 'house', 'power', 'water', 'park'] },
    { n: 2, title: { ar: 'الشارع', en: 'The street' },
      sub: { ar: 'محلات وعيادة، والناس بتحب المكان.', en: 'Shops and a clinic, and people like it here.' },
      unlocked: ['road', 'house', 'power', 'water', 'park', 'shop', 'clinic'] },
    { n: 3, title: { ar: 'التعليم', en: 'Schools' },
      sub: { ar: 'مدارس وأبراج، والمدينة بتطول.', en: 'Schools and towers, and the city grows up.' },
      unlocked: ['road', 'house', 'power', 'water', 'park', 'shop', 'clinic', 'school', 'tower'] },
    { n: 4, title: { ar: 'الصناعة', en: 'Industry' },
      sub: { ar: 'مصانع ووظايف، ومستشفى للأمان.', en: 'Factories and jobs, a hospital for safety.' },
      unlocked: ['road', 'house', 'power', 'water', 'park', 'shop', 'clinic', 'school', 'tower', 'factory', 'hospital'] },
    { n: 5, title: { ar: 'المدينة', en: 'The city' },
      sub: { ar: 'مول وجامعة، وحي كامل.', en: 'A mall and a college, a whole district.' },
      unlocked: ['road', 'house', 'power', 'water', 'park', 'shop', 'clinic', 'school', 'tower', 'factory', 'hospital', 'mall', 'college'] },
    { n: 6, title: { ar: 'المحافظة', en: 'The governorate' },
      sub: { ar: 'كل حاجة، وأصعب أهداف.', en: 'Everything, and the hardest targets.' },
      unlocked: 'all' }
  ];

  /* ---- terrain: blocked cells that make each board look and play differently */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function terrain(pattern, n, seed, gate) {
    var out = [], r = rng(seed), i, x, y;
    var gRow = (gate / n) | 0;
    function put(idx, k) {
      if (idx === gate) return;
      for (var j = 0; j < out.length; j++) if (out[j].i === idx) return;
      out.push({ i: idx, k: k });
    }
    if (pattern === 'river') {
      var col = 1 + Math.floor(r() * Math.max(1, n - 3));
      for (y = 0; y < n; y++) {
        if (y === gRow) continue;                       // the bridge row stays open
        if (y === gRow - 1 && r() < 0.5) continue;
        put(y * n + col, 'water');
        if (r() < 0.45 && col + 1 < n) put(y * n + col + 1, 'water');
      }
    } else if (pattern === 'lake') {
      var cx = 1 + Math.floor(r() * (n - 3)), cy = 1 + Math.floor(r() * (n - 3));
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        var dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= 2.6 && !(y === gRow)) put(y * n + x, 'water');
      }
    } else if (pattern === 'canal') {
      var row = 1 + Math.floor(r() * Math.max(1, n - 3));
      var gap = Math.floor(r() * n);
      for (x = 0; x < n; x++) {
        if (x === gap || x === gap + 1) continue;
        put(row * n + x, 'water');
      }
    } else if (pattern === 'coast') {
      var w = 1 + (r() < 0.4 ? 1 : 0);
      for (y = 0; y < n; y++) for (x = n - w; x < n; x++) put(y * n + x, 'water');
    } else if (pattern === 'rocks') {
      var want = 4 + Math.floor(r() * 5);
      for (i = 0; i < want; i++) {
        var idx = Math.floor(r() * n * n);
        var rr = (idx / n) | 0;
        if (rr === gRow) continue;
        put(idx, 'rock');
        if (r() < 0.3) put(idx + (idx % n < n - 1 ? 1 : -1), 'rock');
      }
    } else if (pattern === 'farms') {
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        if (y === gRow) continue;
        if ((x + y) % 4 === 0 && r() < 0.5) put(y * n + x, 'farm');
      }
    }
    return out;
  }

  var TIPS = [
    { ar: 'كل عمارة لازم تكون جانب طريق موصول بالبوابة. اللي مش موصول بياخد فلوس ومش بيسكن.', en: 'Every block must touch a road joined to the gate. Unconnected ones still cost money and house nobody.' },
    { ar: 'الكهربا والمية بتتقسم على المدينة كلها. لو النسبة أقل من ١، السكن بيقل.', en: 'Power and water are shared city-wide. Below 100% and housing drops.' },
    { ar: 'عيادة واحدة بتغطي دايرة حواليها. العمارة اللي بره الدايرة مش محسوبة.', en: 'One clinic covers a radius. Blocks outside it do not count.' },
    { ar: 'الرضا من ٦ حاجات: صحة، تعليم، حدائق، كهربا، مية، ووظايف. والتلوث بينقصه.', en: 'Happiness comes from six things: health, schools, parks, power, water, jobs. Pollution cuts it.' }
  ];

  var API = {
    buildings: BUILDINGS, order: ALL, chapters: CHAPTERS,
    terrain: terrain, rng: rng, tips: TIPS
  };
  root.MAHAFZA_DATA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
