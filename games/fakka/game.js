/* فَكّة — درج الكشك
   اللعبة كلها هنا: الاقتصاد، الزباين، التفكيك، الحساب، الحفظ، والصوت.
   المبدأ: الدرج محدود. كل قطعة بتطلع للزبون مش هترجع، والفئات الكبيرة لازم تتفكّ. */
(function () {
  "use strict";

  var BRAND = window.FAKKA || {};

  /* ---------- الفئات (كل الحساب بالقروش، أعداد صحيحة، مفيش كسور عشرية) ---------- */
  var DEN = [25, 50, 100, 500, 1000, 2000, 5000, 10000, 20000];
  var COIN = { 25: 1, 50: 1, 100: 1 };
  var LABEL = { 25: "25", 50: "50", 100: "1", 500: "5", 1000: "10", 2000: "20", 5000: "50", 10000: "100", 20000: "200" };
  var UNIT = { 25: "ق", 50: "ق", 100: "ج", 500: "ج", 1000: "ج", 2000: "ج", 5000: "ج", 10000: "ج", 20000: "ج" };
  function denomText(d) { return LABEL[d] + " " + UNIT[d]; }
  /* الفكّ: الورقة بتتفكّ لفئات أصغر منها مباشرة */
  var NEXT = {
    50: [25, 25],
    100: [50, 50],
    500: [100, 100, 100, 100, 50, 50],   /* 5 ج ← 4×1 ج + 2×50 ق: الفكّ بيجيب قروش على طول */
    1000: [500, 500],
    2000: [1000, 1000],
    5000: [1000, 1000, 1000, 1000, 1000],
    10000: [5000, 5000],
    20000: [10000, 10000]
  };
  var SMALL = [25, 50, 100, 500];

  /* ---------- أدوات ---------- */
  var AR = "0123456789";
  /* الأرقام لاتينية في اللعبة كلها: 0 في عدّاد صغير بيتقري نقطة. النص عربي
     زي ما هو، الأرقام بس. */
  function toAr(s) { return String(s); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  /* 2750 -> 27٫50 · 2500 -> 25 · 75 -> 0٫75 */
  function fmt(p) {
    p = Math.round(p);
    var w = Math.floor(p / 100), f = p % 100;
    if (f === 0) return toAr(w);
    return toAr(w) + "." + toAr(pad2(f));
  }
  function money(p) {
    if (p < 100) return toAr(Math.round(p)) + " ق";
    return fmt(p) + " ج.م";
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }

  /* ---------- الصوت: كله متولّد، مفيش ملفات ---------- */
  var AC = null, master = null, muted = false;
  function audio() {
    if (muted) return null;
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
      master = AC.createGain();
      master.gain.value = 0.22;
      master.connect(AC.destination);
    }
    if (AC.state === "suspended") AC.resume();
    return AC;
  }
  function blip(freq, dur, type, vol, when) {
    var ac = audio(); if (!ac) return;
    var t0 = ac.currentTime + (when || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, hz) {
    var ac = audio(); if (!ac) return;
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = hz || 1800; f.Q.value = 0.9;
    var g = ac.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }
  var SND = {
    coin: function () { blip(1180, 0.07, "square", 0.28); blip(1560, 0.05, "triangle", 0.16, 0.02); },
    note: function () { noise(0.12, 0.22, 2600); },
    back: function () { blip(620, 0.05, "sine", 0.18); },
    drawer: function () { noise(0.1, 0.3, 700); blip(150, 0.1, "sine", 0.3); },
    ok: function () { blip(880, 0.09, "triangle", 0.3); blip(1320, 0.12, "triangle", 0.26, 0.07); },
    err: function () { blip(190, 0.18, "sawtooth", 0.24); blip(140, 0.2, "sawtooth", 0.2, 0.06); },
    brk: function () { noise(0.16, 0.26, 1400); blip(300, 0.06, "square", 0.16); },
    brkDone: function () { noise(0.09, 0.2, 2400); blip(700, 0.07, "triangle", 0.2); },
    star: function (i) { blip(660 + i * 220, 0.14, "triangle", 0.3); },
    leave: function () { blip(320, 0.12, "sine", 0.22); blip(220, 0.16, "sine", 0.18, 0.08); }
  };

  /* ---------- الحفظ ---------- */
  var KEY = "fakka.v1";
  var store = { stars: [], mute: false };
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && typeof o === "object") {
        store.stars = Array.isArray(o.stars) ? o.stars : [];
        store.mute = !!o.mute;
      }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  }
  /* أول شيفت مش مفتوح في المكان الحالي */
  function unlocked(vi) {
    if (vi == null) vi = S.venueIdx || 0;
    var base = vi * 8, i = 0;
    while (i < 8 && (store.stars[base + i] || 0) > 0) i++;
    return base + Math.min(i, 7);
  }
  function venueStars(vi) {
    var t = 0;
    for (var i = 0; i < 8; i++) t += store.stars[vi * 8 + i] || 0;
    return t;
  }

  /* ---------- الأماكن الخمسة ---------- */
  function drawer(a, b, c, d, e, f, g, h, i) {
    return { 25: a, 50: b, 100: c, 500: d, 1000: e, 2000: f, 5000: g, 10000: h, 20000: i };
  }

  var VENUES = [
    {
      id: "kiosk", name: "الكشك", en: "KIOSK", accent: "#C98A4B",
      items: [
        ["عيش", 500], ["لبن", 1800], ["مياه", 750], ["شاي", 2500], ["سكر", 3200],
        ["بسكوت", 1250], ["شيبسي", 1000], ["بيض", 4500], ["جبنة", 6750], ["مشروب", 2000],
        ["بطارية", 1500], ["مناديل", 750], ["حمص", 1250], ["شوكولاتة", 1750], ["قهوة", 4000],
        ["مكرونة", 1500], ["تونة", 3750], ["ملح", 300], ["عصير", 950], ["سكر صغير", 1050]
      ],
      names: ["عم صابر", "أم خالد", "محمد", "هدى", "أستاذ سمير", "الحاجة زينب", "الطفل", "أمينة", "سواق الميكروباص", "الشاب"],
      lines: ["لو سمحت", "معلش، عندك فكة؟", "أنا مستعجل", "خد", "السلام عليكم", "بسرعة يا معلم", "عايز الباقي فكة"],
      shifts: [
        { name: "أول شيفت", goal: 5, clock: 200, patience: 38, maxItems: 1, pay: "small", teach: true,
          drawer: drawer(10, 10, 12, 8, 6, 4, 2, 1, 0) },
        { name: "بندين", goal: 7, clock: 210, patience: 32, maxItems: 2, pay: "small",
          drawer: drawer(8, 8, 10, 6, 5, 3, 2, 1, 1) },
        { name: "الورقة الكبيرة", goal: 7, clock: 200, patience: 28, maxItems: 2, pay: "big",
          drawer: drawer(5, 8, 8, 3, 3, 2, 2, 1, 1) },
        { name: "الصف", goal: 9, clock: 220, patience: 24, maxItems: 3, pay: "mixed",
          drawer: drawer(5, 6, 6, 4, 4, 3, 2, 1, 1) },
        { name: "الفكة خلصت", goal: 9, clock: 210, patience: 22, maxItems: 2, pay: "mixed",
          drawer: drawer(8, 12, 12, 4, 3, 2, 2, 2, 1) },
        { name: "خليها", goal: 10, clock: 220, patience: 21, maxItems: 3, pay: "mixed", tip: 0.18,
          drawer: drawer(4, 6, 6, 4, 4, 3, 2, 1, 1) },
        { name: "مية وميتين", goal: 10, clock: 200, patience: 19, maxItems: 3, pay: "big",
          drawer: drawer(6, 10, 10, 3, 2, 2, 2, 2, 1) },
        { name: "آخر الشيفت", goal: 12, clock: 210, patience: 17, maxItems: 3, pay: "mixed",
          drawer: drawer(5, 8, 8, 3, 2, 2, 1, 1, 1) }
      ]
    },
    {
      id: "foul", name: "عربية الفول", en: "FOUL CART", accent: "#C2613A",
      items: [
        ["فول", 1500], ["طعمية", 750], ["بيض", 1250], ["عيش", 500], ["شاي", 500],
        ["بطاطس", 1000], ["جبنة", 1750], ["مخلل", 500], ["سلطة", 1000], ["مياه", 750],
        ["ساندوتش فول", 2000], ["ساندوتش طعمية", 1500], ["بيض مسلوق", 750], ["حلاوة", 1000],
        ["شكشوكة", 2500], ["كوب شاي", 750]
      ],
      names: ["عم رجب", "أبو أحمد", "الشيف", "أم عادل", "سواق التوك توك", "الطالب", "الحاجة فاطمة", "الكمسري", "حد من الورشة", "الست أميرة"],
      lines: ["فول وطعمية", "زي الفل", "معلش استعجلني", "خد", "السلام عليكم", "بدون شطة", "عايز شاي كمان"],
      shifts: [
        { name: "أول طلب", goal: 6, clock: 200, patience: 34, maxItems: 1, pay: "small",
          drawer: drawer(10, 10, 12, 8, 6, 4, 2, 1, 0) },
        { name: "الزحمة", goal: 8, clock: 210, patience: 28, maxItems: 2, pay: "small",
          drawer: drawer(8, 8, 10, 6, 5, 3, 2, 1, 1) },
        { name: "عيش سخن", goal: 8, clock: 200, patience: 26, maxItems: 2, pay: "mixed",
          drawer: drawer(6, 8, 8, 4, 4, 2, 2, 1, 1) },
        { name: "الصف", goal: 10, clock: 220, patience: 22, maxItems: 3, pay: "mixed",
          drawer: drawer(5, 7, 7, 4, 3, 3, 2, 1, 1) },
        { name: "فكة الصبح", goal: 10, clock: 210, patience: 20, maxItems: 2, pay: "mixed",
          drawer: drawer(4, 8, 8, 3, 3, 2, 2, 2, 1) },
        { name: "خليها", goal: 11, clock: 220, patience: 19, maxItems: 3, pay: "mixed", tip: 0.2,
          drawer: drawer(5, 7, 7, 3, 3, 2, 2, 1, 1) },
        { name: "الخمسين", goal: 11, clock: 200, patience: 18, maxItems: 3, pay: "big",
          drawer: drawer(5, 8, 8, 3, 2, 2, 2, 1, 1) },
        { name: "آخر الليل", goal: 13, clock: 210, patience: 16, maxItems: 3, pay: "mixed",
          drawer: drawer(6, 10, 10, 4, 3, 2, 2, 2, 1) }
      ]
    },
    {
      id: "pharmacy", name: "الصيدلية", en: "PHARMACY", accent: "#3E9E74",
      items: [
        ["كمامات", 2500], ["بنادول", 3500], ["فيتامين", 12000], ["شراب كحة", 4500], ["مرهم", 6500],
        ["ترمومتر", 18000], ["لاصق جروح", 1500], ["مطهر", 3000], ["قطرة عين", 5500], ["حفاضات", 22000],
        ["لبن أطفال", 25000], ["شاش", 2000], ["سرنجة", 500], ["كحول", 4000], ["ماسك", 1200], ["مقوي شعر", 9000]
      ],
      names: ["أستاذ نبيل", "أم يوسف", "الدكتور", "الست سعاد", "شاب", "الحاجة منى", "المهندس", "الطفل وأمه", "سواق", "أستاذة هالة"],
      lines: ["عندك الروشتة دي؟", "معلش، بديل أرخص؟", "أنا مستعجل", "خد", "السلام عليكم", "فيه خصم؟", "عايز فاتورة"],
      shifts: [
        { name: "أول روشتة", goal: 5, clock: 200, patience: 36, maxItems: 1, pay: "small",
          drawer: drawer(10, 10, 12, 8, 6, 4, 2, 2, 1) },
        { name: "الروشتة الطويلة", goal: 7, clock: 210, patience: 30, maxItems: 2, pay: "mixed",
          drawer: drawer(8, 8, 10, 6, 5, 3, 2, 2, 1) },
        { name: "العلبة الغالية", goal: 7, clock: 200, patience: 27, maxItems: 2, pay: "big",
          drawer: drawer(5, 8, 8, 3, 3, 2, 2, 2, 1) },
        { name: "الطابور", goal: 9, clock: 220, patience: 23, maxItems: 3, pay: "mixed",
          drawer: drawer(5, 7, 7, 4, 4, 3, 2, 2, 1) },
        { name: "الفكة", goal: 9, clock: 210, patience: 21, maxItems: 2, pay: "mixed",
          drawer: drawer(4, 8, 8, 3, 3, 2, 2, 2, 1) },
        { name: "التأمين", goal: 10, clock: 220, patience: 20, maxItems: 3, pay: "mixed", tip: 0.15,
          drawer: drawer(5, 7, 7, 3, 3, 2, 2, 2, 1) },
        { name: "الميتين", goal: 10, clock: 200, patience: 18, maxItems: 3, pay: "big",
          drawer: drawer(5, 8, 8, 3, 2, 2, 2, 2, 1) },
        { name: "آخر الوردية", goal: 12, clock: 210, patience: 16, maxItems: 3, pay: "mixed",
          drawer: drawer(4, 7, 7, 3, 2, 2, 1, 1, 1) }
      ]
    },
    {
      id: "microbus", name: "الميكروباص", en: "MICROBUS", accent: "#4E86A8",
      items: [
        ["تذكرة", 1000], ["مشوار", 1500], ["شنطة", 500], ["تذكرة طالب", 750], ["مشوار طويل", 2500],
        ["توصيلة", 3000], ["شنطة كبيرة", 1000], ["تذكرة طفل", 500], ["مشوارين", 3000], ["وقفة", 1500]
      ],
      names: ["الراكب", "الست", "الطالب", "الكبير", "أم الشنطة", "الشاب المستعجل", "الموظف", "الجدة", "الطفل", "راكب آخر"],
      lines: ["على طول", "معلش نزّلني عند الإشارة", "أنا مستعجل", "خد", "السلام عليكم", "فيه مكان؟", "الباقي كام؟"],
      shifts: [
        { name: "أول مشوار", goal: 7, clock: 170, patience: 26, maxItems: 1, pay: "small",
          drawer: drawer(10, 12, 12, 8, 6, 4, 2, 1, 0) },
        { name: "الوقفة", goal: 9, clock: 175, patience: 22, maxItems: 2, pay: "small",
          drawer: drawer(8, 10, 10, 6, 5, 3, 2, 1, 1) },
        { name: "تلاتة ورا", goal: 9, clock: 170, patience: 20, maxItems: 2, pay: "mixed",
          drawer: drawer(6, 9, 9, 4, 4, 2, 2, 1, 1) },
        { name: "الزحمة", goal: 11, clock: 180, patience: 17, maxItems: 3, pay: "mixed",
          drawer: drawer(5, 8, 8, 4, 3, 3, 2, 1, 1) },
        { name: "فكة السواق", goal: 11, clock: 175, patience: 16, maxItems: 2, pay: "mixed",
          drawer: drawer(4, 9, 9, 3, 3, 2, 2, 2, 1) },
        { name: "الشنطة", goal: 12, clock: 180, patience: 15, maxItems: 3, pay: "mixed", tip: 0.12,
          drawer: drawer(5, 8, 8, 3, 3, 2, 2, 1, 1) },
        { name: "المية", goal: 12, clock: 175, patience: 14, maxItems: 3, pay: "big",
          drawer: drawer(5, 9, 9, 3, 2, 2, 2, 1, 1) },
        { name: "آخر الخط", goal: 14, clock: 185, patience: 13, maxItems: 3, pay: "mixed",
          drawer: drawer(4, 8, 8, 3, 2, 2, 1, 1, 1) }
      ]
    },
    {
      id: "market", name: "السوبر ماركت", en: "SUPERMARKET", accent: "#8A6E9E",
      items: [
        ["أرز", 3500], ["زيت", 8000], ["سكر", 3200], ["مكرونة", 1500], ["شاي", 2500],
        ["جبنة", 6750], ["لبن", 1800], ["بيض", 4500], ["دقيق", 4000], ["صابون", 3000],
        ["مياه", 750], ["عصير", 950], ["بسكويت", 550], ["تونة", 3750], ["صلصة", 1250], ["مسحوق", 12000]
      ],
      names: ["الست", "أم الأولاد", "الطالب", "المهندس", "الحاجة", "الشاب", "الأسرة", "السواق", "المدرّسة", "الجار"],
      lines: ["الحساب كام؟", "معلش، في كيس؟", "أنا مستعجل", "خد", "السلام عليكم", "في عرض؟", "عايز فاتورة"],
      shifts: [
        { name: "أول كارتونة", goal: 5, clock: 200, patience: 36, maxItems: 2, pay: "mixed",
          drawer: drawer(10, 10, 12, 8, 6, 5, 3, 2, 1) },
        { name: "الترولة", goal: 7, clock: 210, patience: 30, maxItems: 3, pay: "mixed",
          drawer: drawer(8, 8, 10, 6, 5, 4, 3, 2, 1) },
        { name: "العرض", goal: 7, clock: 200, patience: 27, maxItems: 3, pay: "big",
          drawer: drawer(5, 8, 8, 4, 4, 3, 2, 2, 1) },
        { name: "الصف الطويل", goal: 9, clock: 220, patience: 23, maxItems: 4, pay: "mixed",
          drawer: drawer(5, 7, 8, 4, 4, 3, 2, 2, 1) },
        { name: "الفاتورة", goal: 9, clock: 210, patience: 21, maxItems: 3, pay: "mixed",
          drawer: drawer(6, 10, 10, 4, 4, 3, 3, 2, 2) },
        { name: "الخصم", goal: 10, clock: 220, patience: 20, maxItems: 4, pay: "mixed", tip: 0.15,
          drawer: drawer(6, 10, 10, 4, 4, 3, 3, 2, 2) },
        { name: "الميتين", goal: 10, clock: 200, patience: 18, maxItems: 4, pay: "big",
          drawer: drawer(6, 10, 10, 4, 3, 3, 3, 2, 2) },
        { name: "آخر الوردية", goal: 12, clock: 210, patience: 16, maxItems: 3, pay: "mixed",
          drawer: drawer(6, 10, 10, 4, 3, 3, 3, 2, 2) }
      ]
    }
  ];

  var FACES = [
    '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#1B3A2C"/><circle cx="20" cy="17" r="7.6" fill="#D9A273"/><path d="M12.4 16a7.6 7.6 0 0 1 15.2 0z" fill="#2C2C2C"/><path d="M6 40c0-7.6 6.2-12 14-12s14 4.4 14 12z" fill="#3E9E74"/></svg>',
    '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#183327"/><circle cx="20" cy="18" r="7.4" fill="#C98A5E"/><path d="M11 17c0-6 4-9 9-9s9 3 9 9c0 2-1 3-1 3H12s-1-1-1-3z" fill="#8A5A2B"/><path d="M5 40c0-7 6.6-11.6 15-11.6S35 33 35 40z" fill="#B4674F"/></svg>',
    '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#12261E"/><circle cx="20" cy="17" r="7.6" fill="#E3B48C"/><path d="M12 16.6a8 8 0 0 1 16 0v1H12z" fill="#1F1F1F"/><circle cx="20" cy="9.6" r="3.4" fill="#1F1F1F"/><path d="M6 40c0-7.6 6.2-12 14-12s14 4.4 14 12z" fill="#4E86A8"/></svg>',
    '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#1B3A2C"/><circle cx="20" cy="18" r="7.2" fill="#CFA07A"/><path d="M9.6 20c0-8 4.8-11.6 10.4-11.6S30.4 12 30.4 20c0 1-.4 1.6-.4 1.6l-2-1.2H12l-2 1.2s-.4-.6-.4-1.6z" fill="#3A2A20"/><path d="M6 40c0-7.4 6.2-11.8 14-11.8S34 32.6 34 40z" fill="#8A6E9E"/></svg>',
    '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#183327"/><circle cx="20" cy="17.4" r="7.4" fill="#D9A273"/><path d="M12 15.4c1.4-4.6 4.4-6.4 8-6.4s6.6 1.8 8 6.4z" fill="#EFEFEF"/><path d="M6 40c0-7.6 6.2-12 14-12s14 4.4 14 12z" fill="#C98A4B"/></svg>',
    '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="#12261E"/><circle cx="20" cy="18" r="7.4" fill="#B98A64"/><path d="M11.6 15c2-3.6 5-5 8.4-5s6.4 1.4 8.4 5c-1.8.8-3.4-.4-5.4-.4h-6c-2 0-3.6 1.2-5.4.4z" fill="#4A4A4A"/><path d="M6 40c0-7.6 6.2-12 14-12s14 4.4 14 12z" fill="#3E9E74"/></svg>'
  ];

  /* الشيفتات بتتفرد في قايمة واحدة: 5 أماكن × 10 = 50. الجدول المتولّد في
     shifts.js هو الأصل؛ اللي مكتوب في VENUES تحت بيفضل كخطة بديلة لو الملف
     مالنزلش. */
  /* ترتيب التبويبات بالأسهل: الكشك، عربية الفول، السوبر ماركت، الميكروباص،
     الصيدلية - يعني حسب أول هدف في كل مكان (١٨ · ٢٨ · ٣٣ · ٣٤ · ٣٥). الجدول
     المتولّد لسه بأرقام الأماكن الأصلية، فبنترجمها هنا بدل ما نعيد التوليد. */
  var VENUE_ORDER = [0, 1, 4, 3, 2];
  var OLD_TO_NEW = {};
  VENUE_ORDER.forEach(function (old, pos) { OLD_TO_NEW[old] = pos; });
  VENUES = VENUE_ORDER.map(function (old) { return VENUES[old]; });

  var PER_VENUE = 10;
  var SHIFTS = [];
  var GEN = (typeof window !== 'undefined' && window.FAKKA_SHIFTS) || [];
  if (GEN.length) {
    GEN.forEach(function (sh, i) {
      var o = {};
      for (var k in sh) o[k] = sh[k];
      o.venue = OLD_TO_NEW[sh.venue];
      o.vname = (VENUES[sh.venue] || VENUES[0]).name;
      o.vi = sh.venue;
      o.si = i % PER_VENUE;
      o.idx = i;
      SHIFTS.push(o);
    });
    /* the list is read in blocks of ten per tab, so it has to follow the new
       venue order, not the order the shifts were generated in */
    SHIFTS.sort(function (a, b) { return a.venue - b.venue || a.n - b.n; });
    SHIFTS.forEach(function (o, i) { o.idx = i; });
  } else VENUES.forEach(function (v, vi) {
    v.shifts.forEach(function (sh, si) {
      var o = {};
      for (var k in sh) o[k] = sh[k];
      o.venue = vi;
      o.vname = v.name;
      o.vi = vi;
      o.si = si;
      o.idx = vi * PER_VENUE + si;
      SHIFTS.push(o);
    });
  });

  /* ---------- الحالة ---------- */
  var S = {
    running: false, idx: 0, shift: null, clock: 0, served: 0, goal: 0,
    mistakes: 0, left: 0, drawer: {}, startValue: 0,
    payTotal: 0, dueTotal: 0, givenTotal: 0, giftTotal: 0,
    queue: [], breaking: null, spawnIn: 0, score: 0, teachLeft: 0,
    lastTs: 0, raf: 0, ended: false
  };

  function $(id) { return document.getElementById(id); }
  var el = {};
  function grab() {
    ["startScreen", "shiftScreen", "settleScreen", "shiftList", "venueTabs", "openBtn", "resetBtn", "startNote",
      "backBtn", "soundBtn", "brandLogo", "startLogo", "hudShiftName", "clockBar", "clockVal",
      "servedVal", "goalVal", "missVal", "queueRow", "custFace", "custName", "custLine",
      "patienceBar", "orderList", "payVal", "changeVal", "tipTag", "trayTotal", "trayDiff",
      "trayChips", "handBtn", "breakBtn", "roundBtn", "drawerGrid", "drawerVal",
      "settleTitle", "settleName", "settleStars", "settleLine", "ledger", "nextBtn", "retryBtn",
      "homeBtn", "shareWa", "shareTg", "shareCopy", "toast"].forEach(function (id) { el[id] = $(id); });
  }

  function clone(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  function drawerValue() {
    var v = 0;
    for (var d in S.drawer) v += (+d) * (S.drawer[d] || 0);
    return v;
  }
  function smallCount() {
    var n = 0;
    SMALL.forEach(function (d) { n += S.drawer[d] || 0; });
    return n;
  }
  function traySum() {
    var t = 0;
    S.tray.forEach(function (d) { t += d; });
    return t;
  }

  /* أقل عدد قطع ممكن لتحقيق مبلغ من الدرج */
  function combo(counts, amount) {
    if (amount === 0) return [];
    var memo = {};
    function go(i, rem) {
      if (rem === 0) return [];
      if (i < 0) return null;
      var key = i + ":" + rem;
      if (key in memo) return memo[key];
      var d = DEN[i], have = counts[d] || 0;
      var max = Math.min(have, Math.floor(rem / d));
      for (var k = max; k >= 0; k--) {
        var r = go(i - 1, rem - k * d);
        if (r) {
          var out = r.slice();
          for (var j = 0; j < k; j++) out.push(d);
          memo[key] = out;
          return out;
        }
      }
      memo[key] = null;
      return null;
    }
    return go(DEN.length - 1, Math.round(amount));
  }

  /* ---------- رسم ---------- */
  function showScreen(which) {
    el.startScreen.hidden = which !== "start";
    el.shiftScreen.hidden = which !== "shift";
    el.settleScreen.hidden = which !== "settle";
  }

  function starsHTML(n) {
    var h = "";
    for (var i = 0; i < 3; i++) h += '<i class="' + (i < n ? "on" : "") + '">★</i>';
    return h;
  }

  function renderShifts() {
    var vi = S.venueIdx || 0, un = unlocked(vi), h = "";
    /* تبويبات الأماكن */
    var tabs = VENUES.map(function (v, i) {
      return '<button class="venue" type="button" role="tab" data-v="' + i + '" aria-selected="' + (i === vi) + '">' +
        v.name + '<span class="venue-st">' + toAr(venueStars(i)) + '/30</span></button>';
    }).join("");
    if (el.venueTabs) el.venueTabs.innerHTML = tabs;

    var base = vi * PER_VENUE;
    for (var i = 0; i < PER_VENUE; i++) {
      var gi = base + i, st = store.stars[gi] || 0;
      h += '<button class="shift" type="button" data-i="' + gi + '"' + (gi > un ? " disabled" : "") + ' role="listitem">' +
        '<span class="shift-n">شيفت ' + toAr(i + 1) + '</span>' +
        '<span class="shift-name">' + SHIFTS[gi].name + '</span>' +
        '<span class="shift-stars">' + starsHTML(st) + '</span></button>';
    }
    el.shiftList.innerHTML = h;
    var total = store.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    el.startNote.textContent = VENUES[vi].name + " · " + toAr(venueStars(vi)) + " من 30 نجمة · المجموع " + toAr(total) + " من 150";
    document.documentElement.style.setProperty("--venue", VENUES[vi].accent);
  }

  function renderHud() {
    var sh = S.shift;
    el.hudShiftName.textContent = sh.vname + " · شيفت " + toAr(sh.si + 1) + " · " + sh.name;
    el.servedVal.textContent = toAr(S.served);
    el.goalVal.textContent = toAr(S.goal);
    el.missVal.textContent = toAr(S.mistakes);
    el.missVal.classList.toggle("bad", S.mistakes > 0);
    el.drawerVal.textContent = fmt(drawerValue()) + " ج.م";
  }

  function renderQueue() {
    var h = "";
    for (var i = 0; i < S.queue.length; i++) {
      var c = S.queue[i];
      var p = clamp(Math.round(c.patience / c.max * 100), 0, 100);
      h += '<span class="q-face ' + (i === 0 ? "front" : "waiting") + '" style="--p:' + (100 - p) + '%">' + FACES[c.face] + '</span>';
    }
    if (S.queue.length > 1) h += '<span class="q-more">' + toAr(S.queue.length - 1) + (S.queue.length - 1 === 1 ? ' مستني' : ' مستنيين') + '</span>';
    el.queueRow.innerHTML = h;
  }

  function renderCustomer() {
    var c = S.queue[0];
    if (!c) {
      el.custName.textContent = "مستني زبون";
      el.custLine.textContent = "";
      el.custFace.innerHTML = FACES[0];
      el.orderList.innerHTML = "";
      el.payVal.textContent = "—";
      el.changeVal.textContent = "—";
      el.tipTag.hidden = true;
      return;
    }
    el.custFace.innerHTML = FACES[c.face];
    el.custName.textContent = c.name;
    el.custLine.textContent = c.line;
    var h = "";
    c.items.forEach(function (it) {
      h += '<div class="ord-line"><span>' + it.name + '</span><span>' + fmt(it.price) + '</span></div>';
    });
    h += '<div class="ord-total"><span>الإجمالي</span><b>' + fmt(c.total) + ' ج.م</b></div>';
    el.orderList.innerHTML = h;
    el.payVal.textContent = fmt(c.pay);
    el.changeVal.textContent = c.change === 0 ? "بالظبط" : fmt(c.change);
    el.tipTag.hidden = !c.tip;
    el.roundBtn.hidden = !(c.change > 0 && !combo(S.drawer, c.change));
  }

  function renderTray() {
    var t = traySum(), c = S.queue[0];
    el.trayTotal.textContent = fmt(t);
    if (!c) {
      el.trayDiff.textContent = "";
      el.trayDiff.className = "tray-diff";
    } else if (c.change === 0) {
      el.trayDiff.textContent = "بالظبط";
      el.trayDiff.className = "tray-diff ok";
    } else if (t === c.change) {
      el.trayDiff.textContent = "مظبوط";
      el.trayDiff.className = "tray-diff ok";
    } else if (t > c.change) {
      el.trayDiff.textContent = "زيادة " + fmt(t - c.change);
      el.trayDiff.className = "tray-diff over";
    } else {
      el.trayDiff.textContent = "ناقص " + fmt(c.change - t);
      el.trayDiff.className = "tray-diff";
    }
    if (!S.tray.length) {
      var teach = (S.idx === 0 && S.served === 0);
      el.trayChips.innerHTML = teach ? '<span class="tray-empty">اضغط على الفئات اللي تحت</span>' : '';
    } else {
      el.trayChips.innerHTML = S.tray.map(function (d, i) {
        return '<button class="chip" type="button" data-chip="' + i + '">' + denomText(d) + '</button>';
      }).join("");
    }
    var ready = c && ((c.change === 0 && S.tray.length === 0) || (c.change > 0 && t === c.change));
    el.handBtn.classList.toggle("ready", !!ready);
  }

  function renderDrawer() {
    var hintSet = {};
    if (S.teachLeft > 0 && S.queue[0] && S.queue[0].change > 0) {
      var need = combo(S.drawer, S.queue[0].change);
      if (need) need.forEach(function (d) { hintSet[d] = 1; });
    }
    var h = "";
    DEN.slice().reverse().forEach(function (d) {
      var n = S.drawer[d] || 0;
      var cls = "den";
      if (!n) cls += " is-empty";
      if (S.breaking && S.breaking.d === d) cls += " is-breaking";
      else if (S.breakMode && NEXT[d] && n) cls += " is-breakable";
      if (hintSet[d] && !S.breaking) cls += " is-hint";
      var prog = (S.breaking && S.breaking.d === d) ? Math.round(S.breaking.t / S.breaking.dur * 100) : 0;
      h += '<button class="' + cls + '" type="button" data-d="' + d + '" data-coin="' + (COIN[d] ? 1 : 0) + '"' +
        ' data-empty="' + (n ? 0 : 1) + '" style="--p:' + prog + '%" aria-label="' + money(d) + '، عندك ' + toAr(n) + '">' +
        '<span class="den-val">' + LABEL[d] + '<span class="den-unit">' + UNIT[d] + '</span></span>' +
        '<span class="den-count">' + toAr(n) + '</span></button>';
    });
    el.drawerGrid.innerHTML = h;
    el.breakBtn.setAttribute("aria-pressed", S.breaking ? "true" : "false");
    el.breakBtn.textContent = S.breaking ? "بيفكّ…" : "فكّ";
    el.drawerVal.textContent = fmt(drawerValue()) + " ج.م";
  }

  function toast(msg, ms) {
    /* فوق الدرج بالظبط: الارتفاع بيتحسب من مكان الدرج، مش رقم ثابت،
       عشان ما يقعش على صف الكروت على أي عرض */
    var dw = document.querySelector(".drawer");
    if (dw) {
      var top = dw.getBoundingClientRect().top;
      el.toast.style.bottom = Math.max(24, window.innerHeight - top + 10) + "px";
    }
    el.toast.textContent = msg;
    el.toast.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove("on"); }, ms || 1700);
  }

  /* ---------- الزباين ---------- */
  function decompose(amount) {
    var out = [], rem = Math.round(amount);
    for (var i = DEN.length - 1; i >= 0; i--) {
      while (rem >= DEN[i]) { out.push(DEN[i]); rem -= DEN[i]; }
    }
    return out;
  }

  function choosePay(total, sh) {
    var cands = DEN.filter(function (d) { return d >= total; });
    if (!cands.length) return total;
    if (cands.indexOf(total) >= 0 && Math.random() < 0.12) return total;
    /* مش بنقبل ورقة ميتين على حساب 30 جنيه: الدفع قريب من الحساب، وده اللي بيخلّي
       الفكّ قرار مش كارثة. */
    cands = cands.slice(0, sh.pay === "big" ? 3 : 2);
    var weights = cands.map(function (d, i) {
      if (sh.pay === "big") return 0.6 + i * 1.1;
      if (sh.pay === "small") return Math.max(0.5, 3 - i * 0.8);
      return 0.8 + (i % 3) * 0.5;
    });
    /* مش بنختار الدفع اللي الدرج يقدر عليه دلوقتي: الدرج بيتفرّغ، والفكّ هو الحل.
       بس بنمنع الدفع اللي يخلي الباقي أصغر من أصغر فئة (مستحيل حتى بعد الفكّ). */
    var order = cands.map(function (d, i) { return { d: d, k: Math.random() / weights[i] }; })
      .sort(function (a, b) { return a.k - b.k; })
      .map(function (o) { return o.d; });
    for (var k = 0; k < order.length; k++) {
      if ((order[k] - total) % 25 === 0) return order[k];
    }
    return total;
  }

  function makeCustomer() {
    var sh = S.shift;
    var v = VENUES[sh.venue] || VENUES[0];
    var n = 1 + rnd(sh.maxItems);
    var items = [], total = 0;
    for (var i = 0; i < n; i++) {
      var it = pick(v.items);
      items.push({ name: it[0], price: it[1] });
      total += it[1];
    }
    /* واحد من كل خمسة بيدفع «بالحتة» — بيدخّل فكة في الدرج بدل ما يطلّعها */
    var exact = Math.random() < 0.25;
    var pieces = exact ? decompose(total) : [choosePay(total, sh)];
    var pay = pieces.reduce(function (a, b) { return a + b; }, 0);
    var due = pay - total;
    var tip = !exact && !!sh.tip && Math.random() < sh.tip && due > 0;
    return {
      items: items, total: total, pay: pay, pieces: pieces, due: due,
      change: (tip || due === 0) ? 0 : due, tip: tip,
      patience: sh.patience, max: sh.patience,
      name: pick(v.names), face: rnd(FACES.length),
      line: tip ? "خليها" : pick(v.lines)
    };
  }

  function spawn() {
    var c = makeCustomer();
    /* الزبون حطّ الفلوس على الكاونتر — قطعة قطعة */
    c.pieces.forEach(function (d) { S.drawer[d] = (S.drawer[d] || 0) + 1; });
    S.payTotal += c.pay;
    S.queue.push(c);
    S.spawnIn = 0.9 + Math.random() * 0.7;
    renderQueue(); renderCustomer(); renderTray(); renderDrawer(); renderHud();
    if (c.tip) {
      toast("«" + c.line + "» — الباقي للدرج");
      setTimeout(function () { if (S.running && S.queue[0] === c) serve(true); }, 900);
    } else if (c.change === 0) {
      setTimeout(function () { if (S.running && S.queue[0] === c) serve(true); }, 700);
    }
  }

  /* ---------- التقديم ---------- */
  function serve(auto) {
    var c = S.queue[0];
    if (!c || S.ended) return;
    var pieces = S.tray.length;
    var t = traySum();
    if (c.change > 0 && t !== c.change) return wrong();

    var minPieces = (combo(drawerAfterPay(c), c.change) || []).length;
    var speed = clamp(c.patience / c.max, 0, 1);
    var perfect = (c.change > 0 && pieces === minPieces);
    S.score += 10 + Math.round(speed * 8) + (perfect ? 5 : 0);
    S.served++;
    S.givenTotal += c.change;
    S.dueTotal += c.due;
    S.tray = [];
    S.breakMode = false;
    S.teachLeft = Math.max(0, S.teachLeft - 1);
    S.queue.shift();
    SND.ok();
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (auto && c.tip) toast("زبون سايب الباقي · الدرج زاد");
    else if (perfect) toast("مظبوط · أقل عدد قطع");
    else if (auto) toast("بالظبط · مفيش باقي");
    renderAll();
    if (S.served >= S.goal) { S.ended = true; setTimeout(function () { endShift("done"); }, 650); return; }
    if (S.queue.length < 2) S.spawnIn = 0.5;
  }

  /* الدرج قبل ما اللاعب يلمس حاجة = اللي فاضل + اللي في إيده */
  function drawerAfterPay(c) {
    var d = clone(S.drawer);
    S.tray.forEach(function (x) { d[x] = (d[x] || 0) + 1; });
    return d;
  }

  function wrong() {
    var c = S.queue[0];
    S.mistakes++;
    SND.err();
    if (navigator.vibrate) try { navigator.vibrate([18, 40, 18]); } catch (e) {}
    /* الفلوس بترجع للدرج، والزبون بيصبر أقل */
    S.tray.forEach(function (d) { S.drawer[d] = (S.drawer[d] || 0) + 1; });
    S.tray = [];
    S.breakMode = false;
    if (c) c.patience = Math.max(0.8, c.patience - c.max * 0.22);
    toast("الباقي مش مظبوط — الفلوس رجعت للدرج");
    renderAll();
  }

  function leave(i) {
    var c = S.queue[i];
    if (!c) return;
    /* بياخد فلوسه ويمشي */
    (c.pieces || [c.pay]).forEach(function (d) { S.drawer[d] = Math.max(0, (S.drawer[d] || 0) - 1); });
    S.payTotal -= c.pay;
    S.queue.splice(i, 1);
    S.left++;
    SND.leave();
    toast("زبون مشي من غير ما ياخد");
    renderAll();
  }

  /* ---------- الدرج ---------- */
  function tapDen(d) {
    if (!S.running || S.ended || S.breaking) return;
    var n = S.drawer[d] || 0;
    if (S.breakMode) {
      if (!NEXT[d]) { toast("دي أصغر فئة — مفيش أغر منها"); SND.err(); return; }
      if (!n) { toast("مفيش " + money(d) + " في الدرج"); SND.err(); return; }
      S.breakMode = false;
      startBreak(d);
      return;
    }
    if (!n) { SND.err(); toast("مفيش " + money(d) + " في الدرج — فكّ ورقة"); return; }
    if (d >= 100) SND.note(); else SND.coin();
    S.drawer[d] = n - 1;
    S.tray.push(d);
    renderDrawer(); renderTray();
  }

  function tapChip(i) {
    if (!S.running || S.ended) return;
    var d = S.tray[i];
    if (d == null) return;
    S.tray.splice(i, 1);
    S.drawer[d] = (S.drawer[d] || 0) + 1;
    SND.back();
    renderDrawer(); renderTray();
  }

  function startBreak(d) {
    var pieces = NEXT[d];
    S.breaking = { d: d, t: 0, dur: 0.85 + 0.13 * pieces.length };
    SND.brk();
    renderDrawer();
    toast("بتفكّ " + money(d) + "… والصف مستني", 1200);
  }

  function completeBreak() {
    var b = S.breaking;
    S.breaking = null;
    if (!b) return;
    if ((S.drawer[b.d] || 0) > 0) {
      S.drawer[b.d]--;
      NEXT[b.d].forEach(function (p) { S.drawer[p] = (S.drawer[p] || 0) + 1; });
      SND.brkDone();
    }
    renderDrawer(); renderTray(); renderCustomer();
  }

  /* قرّب للزبون: الباقي بيتقرّب لأقرب فئة ممكنة، والفرق من الدرج */
  function roundUp() {
    var c = S.queue[0];
    if (!c || !S.running || S.ended) return;
    if (c.change <= 0) return;
    var target = null, pieces = null;
    for (var t = c.change + 25; t <= c.change + 200; t += 25) {
      var cmb = combo(S.drawer, t);
      if (cmb) { target = t; pieces = cmb; break; }
    }
    if (!pieces) { toast("الدرج مفيهوش أي فكة · فكّ ورقة كبيرة الأول"); return; }
    pieces.forEach(function (d) { S.drawer[d] = (S.drawer[d] || 0) - 1; });
    var gift = target - c.change;
    S.giftTotal += gift;
    S.givenTotal += target;
    S.dueTotal += c.due;
    S.served++;
    S.queue.shift();
    SND.ok();
    toast("قرّبت " + fmt(gift) + " ج.م للزبون · الدرج ناقص");
    renderAll();
    if (S.served >= S.goal) { S.ended = true; setTimeout(function () { endShift("done"); }, 650); }
  }

  function renderAll() {
    renderHud(); renderQueue(); renderCustomer(); renderTray(); renderDrawer();
  }

  /* ---------- الشيفت ---------- */
  function startShift(i) {
    var sh = SHIFTS[i];
    S.idx = i; S.shift = sh;
    S.clock = sh.clock; S.served = 0; S.goal = sh.goal;
    S.mistakes = 0; S.left = 0; S.score = 0;
    S.drawer = clone(sh.drawer);
    S.startValue = drawerValue();
    S.payTotal = 0; S.dueTotal = 0; S.givenTotal = 0; S.giftTotal = 0;
    S.queue = []; S.tray = []; S.breaking = null; S.breakMode = false; S.ended = false;
    S.venueIdx = sh.venue;
    S.spawnIn = 0.15; S.teachLeft = sh.teach ? 1 : 0;
    S.running = true; S.lastTs = 0;
    showScreen("shift");
    renderAll();
    if (!S.raf) S.raf = requestAnimationFrame(loop);
    SND.drawer();
  }

  function step(dt) {
    if (!S.running || S.ended) return;
    S.clock -= dt;
    if (S.clock <= 0) { S.clock = 0; endShift("clock"); return; }

    var rate = S.breaking ? 1.6 : 1;
    for (var i = S.queue.length - 1; i >= 0; i--) {
      var c = S.queue[i];
      c.patience -= dt * (i === 0 ? rate : 0.55);
      if (c.patience <= 0) leave(i);
    }
    if (S.breaking) {
      S.breaking.t += dt;
      if (S.breaking.t >= S.breaking.dur) completeBreak();
      else {
        var node = el.drawerGrid.querySelector('.den[data-d="' + S.breaking.d + '"]');
        if (node) node.style.setProperty("--p", Math.round(S.breaking.t / S.breaking.dur * 100) + "%");
      }
    }
    if (S.spawnIn > 0) S.spawnIn -= dt;
    if (S.spawnIn <= 0 && S.queue.length < 2 && !S.ended) spawn();

    /* الزبون اللي الدرج مش قادر يطلّع باقيه مابيقفش يستهلك صبره: بنقوله «معلش،
       مش معايا فكة» وبيمشي في ٣.٥ ثانية. وقفة واحدة طويلة كانت بتاكل نص الشيفت
       وتخلّي سقف الشيفت يعتمد على الحظ. */
    var head = S.queue[0];
    if (head && head.change > 0) {
      head.chk = (head.chk || 0) - dt;
      if (head.chk <= 0) {
        head.chk = 0.3;
        var can = !!combo(S.drawer, head.change);
        if (!can) {
          for (var tt = head.change + 25; tt <= head.change + 200; tt += 25) {
            if (combo(S.drawer, tt)) { can = true; break; }
          }
        }
        head.canServe = can;
      }
      if (head.canServe === false) {
        head.stuck = (head.stuck || 0) + dt;
        if (head.stuck >= 3.5) {
          toast("«معلش، مش معايا فكة» — الزبون مشي");
          leave(0);
        }
      } else head.stuck = 0;
    }

    var c0 = S.queue[0];
    if (c0) {
      var p = clamp(c0.patience / c0.max, 0, 1);
      el.patienceBar.style.width = (p * 100).toFixed(1) + "%";
      el.patienceBar.className = p < 0.28 ? "low" : (p < 0.55 ? "warn" : "");
      var qf = el.queueRow.querySelector(".q-face.waiting");
      if (qf) qf.style.setProperty("--p", (100 - p * 100).toFixed(0) + "%");
    }
    var frac = clamp(S.clock / S.shift.clock, 0, 1);
    el.clockBar.style.width = (frac * 100).toFixed(1) + "%";
    var m = Math.floor(S.clock / 60), s = Math.floor(S.clock % 60);
    el.clockVal.textContent = toAr(m) + ":" + toAr(pad2(s));
  }

  function loop(ts) {
    try {
      if (!S.lastTs) S.lastTs = ts;
      var dt = Math.min(0.06, (ts - S.lastTs) / 1000);
      S.lastTs = ts;
      step(dt);
    } catch (err) {
      document.title = "ERR " + err.message + " | " + (err.stack || "").split("\n")[1];
      S.running = false;
    }
    if (S.running) S.raf = requestAnimationFrame(loop);
    else S.raf = 0;
  }

  /* ---------- آخر الشيفت ---------- */
  function endShift(reason) {
    S.running = false; S.ended = true;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }

    var expected = S.startValue + S.payTotal - S.dueTotal;
    var actual = drawerValue();
    var diff = actual - expected;
    var small = smallCount();

    var stars = 0;
    if (S.served >= Math.ceil(S.goal * 0.5)) stars = 1;
    if (S.served >= S.goal) stars = 2;
    if (S.served >= S.goal && S.mistakes <= 1 && diff >= -100 && small >= 6) stars = 3;

    store.stars[S.idx] = Math.max(store.stars[S.idx] || 0, stars);
    save();

    el.settleTitle.textContent = reason === "clock" ? "خلص وقت الشيفت" : "آخر الشيفت";
    el.settleName.textContent = "شيفت " + toAr(S.idx + 1) + " · " + S.shift.name;
    el.settleStars.innerHTML = starsHTML(stars);

    var line;
    if (stars === 3) line = "درج مظبوط، صف راضي، وفكة بكرة موجودة. شيفت نضيف.";
    else if (stars === 2) line = "الشيفت خلص، بس فيه حاجة صغيرة ناقصة.";
    else if (stars === 1) line = "خلصت، بس الدرج أو الصف زعلانين. جرّبه تاني.";
    else line = "الشيفت ده محتاج إعادة من الأول.";
    el.settleLine.textContent = line;

    var rows = [
      ["خدمت", toAr(S.served) + " من " + toAr(S.goal), ""],
      ["غلطات", toAr(S.mistakes), S.mistakes > 1 ? "short" : ""],
      ["زباين مشيوا", toAr(S.left), S.left > 0 ? "short" : ""],
      ["المتوقع في الدرج", money(expected), ""],
      ["اللي في الدرج", money(actual), ""],
      ["الفرق", (diff > 0 ? "زيادة " : diff < 0 ? "نقص " : "مظبوط ") + (diff === 0 ? "" : money(Math.abs(diff))),
        diff < -100 ? "short" : (diff > 0 ? "extra" : "")],
      ["فكة بكرة", toAr(small) + " قطعة", small < 6 ? "short" : ""]
    ];
    el.ledger.innerHTML = rows.map(function (r) {
      return '<div class="led-row ' + r[2] + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join("");

    var isLast = S.idx >= SHIFTS.length - 1;
    el.nextBtn.hidden = isLast;
    el.nextBtn.textContent = "الشيفت اللي بعده";
    el.settleTitle.textContent = reason === "clock" ? "خلص وقت الشيفت" : (isLast && stars === 3 ? "خلّصت الكشك" : "آخر الشيفت");

    var txt = "فَكّة · الكشك · شيفت " + (S.idx + 1) + ": " +
      "★".repeat(stars) + "☆".repeat(3 - stars) +
      " — خدمت " + S.served + "/" + S.goal + " · غلطات " + S.mistakes +
      " · الدرج " + (diff === 0 ? "مظبوط" : (diff > 0 ? "زيادة" : "نقص")) + ".";
    var url = "https://tantawe.pages.dev/games/fakka/";
    el.shareWa.href = "https://wa.me/?text=" + encodeURIComponent(txt + "\n" + url);
    el.shareTg.href = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(txt);
    el.shareCopy.onclick = function () {
      var b = el.shareCopy;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt + "\n" + url);
        else {
          var ta = document.createElement("textarea");
          ta.value = txt + "\n" + url; document.body.appendChild(ta); ta.select();
          document.execCommand("copy"); document.body.removeChild(ta);
        }
        b.textContent = "اتنسخ";
      } catch (e) { b.textContent = "مش متاح"; }
      setTimeout(function () { b.textContent = "انسخ نتيجتك"; }, 1500);
    };

    showScreen("settle");
    for (var i = 0; i < stars; i++) setTimeout(function (k) { SND.star(k); }, 260 + k * 180, i);
    renderShifts();
  }

  function goHome() {
    S.running = false;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    showScreen("start");
    renderShifts();
  }

  /* ---------- ربط الأزرار ---------- */
  function setSound(on) {
    muted = !on;
    store.mute = muted;
    save();
    el.soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function bind() {
    el.brandLogo.innerHTML = BRAND.logo || "";
    el.startLogo.innerHTML = BRAND.logo || "";

    el.openBtn.addEventListener("click", function () { startShift(unlocked(S.venueIdx || 0)); });
    el.shiftList.addEventListener("click", function (e) {
      var b = e.target.closest(".shift");
      if (!b || b.disabled) return;
      startShift(+b.dataset.i);
    });
    if (el.venueTabs) el.venueTabs.addEventListener("click", function (e) {
      var b = e.target.closest(".venue");
      if (!b) return;
      S.venueIdx = +b.dataset.v;
      renderShifts();
    });
    el.backBtn.addEventListener("click", goHome);
    el.homeBtn.addEventListener("click", goHome);
    el.retryBtn.addEventListener("click", function () { startShift(S.idx); });
    el.nextBtn.addEventListener("click", function () { startShift(Math.min(S.idx + 1, (S.shift.venue + 1) * 8 - 1)); });

    el.soundBtn.addEventListener("click", function () {
      setSound(el.soundBtn.getAttribute("aria-pressed") !== "true");
      if (!muted) SND.coin();
    });

    el.resetBtn.addEventListener("click", function () {
      if (!window.confirm("تمسح النجوم كلها؟")) return;
      store.stars = []; save(); renderShifts();
    });

    el.handBtn.addEventListener("click", function () { serve(false); });
    el.breakBtn.addEventListener("click", function () {
      if (!S.running || S.ended) return;
      S.breakMode = !S.breakMode;
      renderDrawer();
      if (S.breakMode) toast("دوس على الورقة اللي عايز تفكّها", 1400);
    });
    el.roundBtn.addEventListener("click", roundUp);

    el.drawerGrid.addEventListener("click", function (e) {
      var b = e.target.closest(".den");
      if (b) tapDen(+b.dataset.d);
    });
    el.trayChips.addEventListener("click", function (e) {
      var b = e.target.closest(".chip");
      if (b) tapChip(+b.dataset.chip);
    });

    document.addEventListener("keydown", function (e) {
      if (!S.running) return;
      if (e.key === "Enter") { e.preventDefault(); serve(false); }
      if (e.key === "f" || e.key === "F") el.breakBtn.click();
    });
  }

  /* ---------- البداية ---------- */
  function init() {
    grab(); load(); bind();
    setSound(!store.mute);
    renderShifts();
    showScreen("start");

    /* خطافات للتصوير والتجربة: ?shift=3 يبدأ الشيفت، ?settle=3 يعرض شاشة آخر الشيفت */
    try {
      var q = new URLSearchParams(location.search);
      if (q.has("mute")) setSound(false);
      if (q.has("settle")) {
        S.idx = clamp((+q.get("settle") || 1) - 1, 0, SHIFTS.length - 1);
        S.shift = SHIFTS[S.idx]; S.goal = S.shift.goal; S.served = S.goal;
        S.startValue = 40000; S.payTotal = 15250; S.dueTotal = 7850;
        S.drawer = { 25: 4, 50: 6, 100: 9, 500: 5, 1000: 4, 2000: 3, 5000: 2, 10000: 1, 20000: 0 };
        endShift("done");
      } else if (q.has("shift")) {
        startShift(clamp((+q.get("shift") || 1) - 1, 0, SHIFTS.length - 1));
      }
      if (q.has("dev")) {
        window.__fk = {
          S: S, step: step, serve: serve, startShift: startShift, renderAll: renderAll,
          combo: combo, money: money, drawerValue: drawerValue, denomText: denomText,
          sumCheck: function () { var t = 0; for (var d in S.drawer) t += (+d) * (S.drawer[d] || 0); return t; }, SHIFTS: SHIFTS, tapDen: tapDen, NEXT: NEXT, DEN: DEN
        };
      }
    } catch (e) { document.title = "INIT ERR: " + e.message; }
    window.__fk = window.__fk || { S: S, step: step, serve: serve, startShift: startShift,
      renderAll: renderAll, combo: combo, money: money, drawerValue: drawerValue, SHIFTS: SHIFTS,
      tapDen: tapDen, NEXT: NEXT, DEN: DEN, denomText: denomText, VENUES: VENUES,
      sumCheck: function () { var t = 0; for (var d in S.drawer) t += (+d) * (S.drawer[d] || 0); return t; } };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
