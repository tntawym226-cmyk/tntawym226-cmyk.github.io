/* الكنكة — حضّر · اقلب · اقرا
   الحكاية: قهوة على الرملة، فنجان مقلوب، ورموز بتقراها لزبون.
   القاعدة اللي بتحكم كل حاجة: القراءة عن حاله دلوقتي، مش عن المستقبل. */
(function () {
  "use strict";

  var BRAND = window.KANKA || {};

  /* ---------- أدوات ---------- */
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function toAr(s) { return String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- الرموز (٢٩) ---------- */
  var G = {
    bird: '<path d="M4 15c4 0 6-2 7-5 1 3 3 5 7 5"/><path d="M11 10V6"/><circle cx="11" cy="4" r="1.4"/>',
    snake: '<path d="M4 17c3 0 4-3 7-3s4 3 7 3"/><circle cx="19" cy="16" r="1.3"/>',
    road: '<path d="M8 21 11 3"/><path d="M16 21 13 3"/><path d="M12 8v2M12 13v2M12 18v2"/>',
    door: '<path d="M6 21V4h12v17"/><circle cx="15" cy="12" r="1.1"/>',
    tree: '<path d="M12 21v-6"/><path d="M12 15c-4 0-6-3-6-6a6 6 0 0 1 12 0c0 3-2 6-6 6z"/>',
    key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2"/>',
    eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
    heart: '<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>',
    sea: '<path d="M2 9c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 15c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/>',
    mount: '<path d="M2 19l6-11 4 6 3-4 7 9z"/>',
    scale: '<path d="M12 4v16M6 20h12"/><path d="M4 9h6l-3 4zM14 9h6l-3 4z"/>',
    ladder: '<path d="M8 21 8 3M16 21 16 3"/><path d="M8 7h8M8 12h8M8 17h8"/>',
    shoe: '<path d="M3 17h12a5 5 0 0 0 5-4l-7-1-3-4H4v5z"/>',
    car: '<path d="M3 16v-3l3-4h12l3 4v3"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    fish: '<path d="M3 12c4-5 10-5 14 0-4 5-10 5-14 0z"/><path d="M17 12l4-3v6z"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8z"/>',
    moon: '<path d="M15 3a8 8 0 1 0 6 13 9 9 0 0 1-6-13z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    cloud: '<path d="M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1-1 7z"/>',
    rain: '<path d="M7 15a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1-1 7z"/><path d="M8 18v3M12 18v3M16 18v3"/>',
    rose: '<path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M12 12v9M12 16c-2 0-3-1-3-2M12 19c2 0 3-1 3-2"/>',
    thorn: '<path d="M4 20 20 4"/><path d="M8 12l-3-1M12 8l-1-3M15 15l3 1"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    thread: '<path d="M3 8c6 0 6 8 12 8s6-8 6-8"/><circle cx="3" cy="8" r="1.4"/>',
    hand: '<path d="M8 21v-5l-3-3 1.5-1.5L9 13V5a1.6 1.6 0 0 1 3.2 0v6M12.2 11V4.4a1.6 1.6 0 0 1 3.2 0V12M15.4 12V6.6a1.6 1.6 0 0 1 3.2 0V16a5 5 0 0 1-5 5z"/>',
    nest: '<path d="M3 14c0 4 4 6 9 6s9-2 9-6"/><path d="M5 14c2-3 5-4 7-4s5 1 7 4"/><circle cx="12" cy="7" r="2"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h5v16H6a2 2 0 0 0-2 2z"/><path d="M20 5a2 2 0 0 0-2-2h-5v16h5a2 2 0 0 1 2 2z"/>',
    boat: '<path d="M4 15h16l-3 5H7z"/><path d="M12 15V4l6 6h-6"/>',
    bridge: '<path d="M3 17c0-7 4-11 9-11s9 4 9 11"/><path d="M3 17h18M8 17V9M16 17V9"/>'
  };

  var SYM = {
    bird: { n: "الطير", m: "شوق وانتظار", p: "حافة" },
    snake: { n: "الحية", m: "حد بيلف حواليك", p: "جدار" },
    road: { n: "الطريق", m: "قرار قدامك", p: "وسط" },
    door: { n: "الباب", m: "فرصة بتتقفل أو بتفتح", p: "حافة" },
    tree: { n: "الشجرة", m: "أصل وعيلة", p: "قاع" },
    key: { n: "المفتاح", m: "حل قريب", p: "وسط" },
    eye: { n: "العين", m: "خوف من حكم الناس", p: "جدار" },
    heart: { n: "القلب", m: "جرح قديم أو حب", p: "قاع" },
    sea: { n: "البحر", m: "مشاعر مكتومة", p: "قاع" },
    mount: { n: "الجبل", m: "مسؤولية تقيلة", p: "وسط" },
    scale: { n: "الميزان", m: "عدل أو ظلم", p: "وسط" },
    ladder: { n: "السلم", m: "تعب بيوصل لحاجة", p: "وسط" },
    shoe: { n: "الحذاء", m: "مشوار أو سفر", p: "حافة" },
    car: { n: "العربية", m: "تغيير جاي", p: "حافة" },
    fish: { n: "السمكة", m: "رزق", p: "قاع" },
    star: { n: "النجمة", m: "أمنية", p: "حافة" },
    moon: { n: "القمر", m: "حاجة مش واضحة", p: "وسط" },
    sun: { n: "الشمس", m: "وضوح وراحة", p: "حافة" },
    cloud: { n: "السحابة", m: "قلق مؤقت", p: "وسط" },
    rain: { n: "المطر", m: "راحة بعد تعب", p: "حافة" },
    rose: { n: "الوردة", m: "مشاعر جديدة", p: "وسط" },
    thorn: { n: "الشوكة", m: "خوف أو جرح", p: "جدار" },
    lock: { n: "القفل", m: "سر بيداري عليه", p: "جدار" },
    thread: { n: "الخيط", m: "ارتباط حد بحد", p: "وسط" },
    hand: { n: "الكف", m: "سند وعطاء", p: "قاع" },
    nest: { n: "العش", m: "بيت واستقرار", p: "قاع" },
    book: { n: "الكتاب", m: "قرار محتاج تفكير أو دراسة", p: "وسط" },
    boat: { n: "المركب", m: "انتقال ومسافة", p: "حافة" },
    bridge: { n: "الكوبري", m: "حد بيوصّل بينك وبين حد", p: "وسط" }
  };
  var SYM_IDS = Object.keys(SYM);

  var POS = ["قاع", "وسط", "حافة", "جدار"];
  var TONES = [
    { id: "طمأنة", hint: "طبّت عليه" },
    { id: "مواجهة", hint: "قول له الحقيقة بهدوء" },
    { id: "صبر", hint: "استنى شوية" },
    { id: "تحذير", hint: "خد بالك من حاجة" }
  ];

  /* ---------- الورديات: ٥ أبواب × ٨ ---------- */
  var CHAPTERS = [
    { name: "قهوة على الرملة", en: "SAND STOVE" },
    { name: "كشك الشاي", en: "TEA KIOSK" },
    { name: "المقهى البلدي", en: "BALADI CAFE" },
    { name: "القهوة التركية", en: "TURKISH" },
    { name: "القهوة السادة", en: "PLAIN" }
  ];

  /* ---------- الزباين والمشاهد (٤٠) ----------
     كل مشهد: طلب · سؤال · حالة · رموزه المفتاحية · التوجّه الصح · جملته · ردّه لو قريت صح.
     القراءة دايمًا عن حاله دلوقتي، مفيش جملة عن المستقبل. */
  function S(c, o, q, st, k, t, l, g) { return { c: c, o: o, q: q, st: st, k: k, t: t, l: l, g: g }; }

  var SCENES = [
    /* ===== الباب ١: قهوة على الرملة ===== */
    S("أم خيري", "سادة", "ابني سايب المدرسة وبقى قاعد في البيت", "قلق",
      ["nest", "tree", "hand"], "طمأنة",
      "معلش، أنا مش عارفة أبدأ منين.", "حسّيت إنك فهمتني… أنا خايفة يبقى بعيد عني، مش خايفة على درجاته."),
    S("عم رجب", "مظبوط", "الشغل وقف من شهر، أعمل إيه؟", "قلق",
      ["road", "fish", "key"], "صبر",
      "الشارع فاضي، والتاكسي واقف.", "أه، أنا مستعجل على حاجة مش في إيدي. شكرًا إنك قلت لي أستنى."),
    S("سلمى", "زيادة", "أكمل في الكلية دي ولا لأ؟", "متردد",
      ["door", "book", "road"], "مواجهة",
      "أنا دخلت الكلية عشان حد تاني، مش عشاني.", "أول مرة حد يقول لي الكلام ده بصراحة."),
    S("يوسف", "مظبوط", "البنت اللي في بالي، أنا في دماغها؟", "متحمس",
      ["heart", "rose", "bird"], "تحذير",
      "أنا مش قادر أفكر في حاجة تانية.", "معاك حق… أنا بجري وهي لسه بتتعرف عليّ."),
    S("هدير", "مظبوط", "صاحبتي بقت بعيدة ليه؟", "زعلان",
      ["thread", "heart", "bridge"], "مواجهة",
      "كنا بنتكلم كل يوم، ودلوقتي مفيش.", "أنا اللي سكت الأول. حسّيت إنك شفتها."),
    S("آدم", "زيادة", "أمي هتجبلي حاجة؟", "فرحان",
      ["star", "rose", "sun"], "طمأنة",
      "أنا شاطر النهاردة في المدرسة!", "يعني هجيب حاجة؟ طيب أنا هستنى!"),
    S("نهى", "زيادة", "أسيب الشغل وأسافر؟", "خايف",
      ["shoe", "boat", "cloud"], "طمأنة",
      "أنا بفكر في السفر بقالي سنة، ومخافة.", "أه، الخوف ده مش من السفر… من إني أكون لوحدي."),
    S("الأستاذ فتحي", "سادة", "أنا ظلمت حد؟", "نادم",
      ["scale", "eye", "hand"], "مواجهة",
      "أنا مش عارف أنام من مدة.", "أنا عارف مين، ومستني حد يقولي إنه شافني."),

    /* ===== الباب ٢: كشك الشاي ===== */
    S("الحاجة زينب", "سادة", "ولادي هيفضلوا جنبي؟", "وحدة",
      ["nest", "tree", "moon"], "طمأنة",
      "كلهم سافروا، وأنا بقيت لوحدي.", "أنا عارفة إنهم بيحبوني، بس البيت بقى ساكت."),
    S("الحاج عبد الله", "سادة", "الشراكة دي تبقى صح؟", "بيداري",
      ["scale", "snake", "lock"], "مواجهة",
      "الشريك ده صاحبي من زمان…", "في حاجة أنا مش قايلها، وإنت حسّيت بيها."),
    S("أم خيري", "سادة", "ابني رجع يتكلم معايا تاني", "مرتاح",
      ["nest", "hand", "sun"], "طمأنة",
      "امبارح قعد جنبي على السفرة.", "أه، ده اللي كنت محتاجة أسمعه — إنه رجع."),
    S("عم رجب", "مظبوط", "لقيت مشوارين، أخدهم؟", "قلق",
      ["road", "car", "key"], "صبر",
      "المشوارين بعيد عن بعض خالص.", "أه، الطمع هيخليني أخسر الاتنين."),
    S("سلمى", "زيادة", "أنا خايفة أقول لأهلي إني عايزة أغيّر", "خايف",
      ["book", "door", "eye"], "مواجهة",
      "هيزعلوا مني أوي.", "أنا محتاجة أقولها، وإنت قلت لي إن ده مش عيب."),
    S("يوسف", "مظبوط", "أنا بفكر فيها أكتر من شغلي", "متحمس",
      ["heart", "cloud", "mount"], "تحذير",
      "أنا نسيت مواعيد الشغل بسبها.", "صح… أنا مخلّي كل حاجة تتبخر."),
    S("هدير", "مظبوط", "أكلمها تاني ولا أسيبها؟", "زعلان",
      ["bridge", "thread", "hand"], "مواجهة",
      "أنا اللي زعلت الأول.", "أنا محتاجة أمد إيدي، مش أستنى هي."),
    S("آدم", "زيادة", "صحابي في المدرسة مش بيلعبوا معايا", "زعلان",
      ["star", "cloud", "hand"], "طمأنة",
      "أنا قعدت لوحدي في الفسحة.", "يعني أنا مش وحش؟ طيب أنا هجرب تاني بكرة."),

    /* ===== الباب ٣: المقهى البلدي ===== */
    S("نهى", "زيادة", "أهلي مش موافقين على السفر", "خايف",
      ["boat", "eye", "lock"], "مواجهة",
      "أنا مش عارفة أقولهم إيه.", "أنا خايفة من كلامهم أكتر من السفر نفسه."),
    S("الأستاذ فتحي", "سادة", "الشخص اللي ظلمته مش بيرد عليّ", "نادم",
      ["scale", "eye", "bridge"], "مواجهة",
      "أنا بعت له مرتين، ومردش.", "مش كل حد لازم يسامحني… بس أنا لازم أكمل."),
    S("الحاجة زينب", "سادة", "أنا بقيت أتكلم مع نفسي", "وحدة",
      ["nest", "sea", "sun"], "طمأنة",
      "الصوت في البيت بقى صوت التليفزيون بس.", "أنا محتاجة أطلع، مش أستنى حد ييجي."),
    S("الحاج عبد الله", "سادة", "أنا مش متأكد من الشريك", "بيداري",
      ["lock", "snake", "scale"], "مواجهة",
      "أنا مش عايز أظلمه بكلامي.", "أنا شفت حاجة في الورق ومش عايز أقولها."),
    S("أم خيري", "سادة", "ابني عايز يسيب البيت", "قلق",
      ["nest", "road", "hand"], "صبر",
      "أنا خايفة يروح وميرجعش.", "أنا لازم أسيبه يجرب، وأنا اللي أكون سنده."),
    S("عم رجب", "مظبوط", "أنا كبرت على السواقة", "تعبان",
      ["mount", "ladder", "sea"], "طمأنة",
      "ظهرى بقى بيوجعني كل يوم.", "أنا محتاج أرتاح، مش أستحمل أكتر."),
    S("سلمى", "زيادة", "أنا مش شاطرة زي ما هما فاكرين", "خايف",
      ["book", "eye", "cloud"], "طمأنة",
      "أنا بذاكر وبنسى، وبخاف أقول.", "أنا كنت فاكرة إني لوحدي في الإحساس ده."),
    S("يوسف", "مظبوط", "أنا مش عارف هي بتحبني ولا بتسلى", "قلق",
      ["heart", "moon", "thread"], "صبر",
      "أنا بسألها وأنا خايف من الإجابة.", "أنا محتاج أشوفها على حقيقتها، مش زي ما أنا عايز."),

    /* ===== الباب ٤: القهوة التركية ===== */
    S("هدير", "مظبوط", "أنا هقدر أسامح؟", "نادم",
      ["heart", "thread", "hand"], "طمأنة",
      "أنا زعلت أوي، ومش قادرة أنسى.", "المسامحة مش ضعف… ده اللي كنت محتاجة أفهمه."),
    S("آدم", "زيادة", "أنا عايز أبقى زي بابا", "فرحان",
      ["star", "sun", "mount"], "طمأنة",
      "بابا بيشتغل كتير.", "يعني أنا كمان هشتغل كتير عشان أبقى زيه؟ طيب!"),
    S("نهى", "زيادة", "أنا قررت أسافر", "متحمس",
      ["boat", "shoe", "sun"], "صبر",
      "أنا خدت القرار خلاص.", "أه، أنا محتاجة أجهز بالراحة مش أستعجل."),
    S("الأستاذ فتحي", "سادة", "أنا بقيت إنسان تاني", "مرتاح",
      ["scale", "rain", "hand"], "طمأنة",
      "بقيت أقدر أبص لنفسي في المراية.", "ده مش حظ… ده تعب سنين."),
    S("الحاجة زينب", "سادة", "أنا اتعلمت أكون لوحدي", "مرتاح",
      ["nest", "sun", "hand"], "طمأنة",
      "بقيت أطبخ لنفسي وأنا مبسوطة.", "أنا مش محتاجة حد يملّي البيت، أنا مليّته."),
    S("الحاج عبد الله", "سادة", "أنا قلت للشريك الحقيقة", "مرتاح",
      ["scale", "bridge", "sun"], "طمأنة",
      "كلامي معاه كان صعب، بس ارتحت.", "أنا كنت خايف أخسره، لقيتني كسبت نفسي."),
    S("أم خيري", "سادة", "ابني رجع البيت بعد شهر", "مرتاح",
      ["nest", "tree", "rain"], "طمأنة",
      "دقّ الباب في نص الليل.", "أنا كنت مستنية اليوم ده، وإنت شفتني وأنا مستنية."),
    S("عم رجب", "مظبوط", "أنا بعت التاكسي واشتريت عربية أكل", "مرتاح",
      ["car", "road", "key"], "طمأنة",
      "أول مرة أشتغل حاجة بحبي.", "أه، أنا مش هشتغل لغيري تاني."),

    /* ===== الباب ٥: القهوة السادة ===== */
    S("سلمى", "زيادة", "أنا غيّرت الكلية", "مرتاح",
      ["book", "door", "sun"], "طمأنة",
      "أنا دلوقتي بدرس حاجة بحبها.", "أنا كنت محتاجة حد يقولي إن ده مش جنان."),
    S("الحاج عبد الله", "سادة", "أنا بقيت بشتغل لوحدي", "مرتاح",
      ["scale", "lock", "sun"], "طمأنة",
      "الشراكة انتهت بالخير.", "أنا اتعلمت إن الصراحة أرخص من الندم."),
    S("يوسف", "مظبوط", "أنا وهي بقينا صحاب", "مرتاح",
      ["heart", "thread", "bridge"], "طمأنة",
      "مش اللي كنت فاكره، بس أحسن.", "أنا كنت عايز حب، لقيت صاحب."),
    S("نهى", "زيادة", "أنا في البلد الجديد", "قلق",
      ["boat", "cloud", "nest"], "طمأنة",
      "كل حاجة غريبة، وأنا لوحدي.", "أه، الوحدة دي أول أسبوع مش أكتر."),
    S("الأستاذ فتحي", "سادة", "الشخص اللي ظلمته رد عليّ", "مرتاح",
      ["bridge", "rain", "hand"], "طمأنة",
      "كلمني وقال لي إنه فاهمني.", "أنا كنت مستني الكلمة دي سنين."),
    S("هدير", "مظبوط", "أنا وهي رجعنا نتكلم", "مرتاح",
      ["thread", "heart", "sun"], "طمأنة",
      "قعدنا نتكلم لحد الفجر.", "أنا اللي كنت خايفة أبدأ، وإنت شفتها."),
    S("آدم", "زيادة", "أنا بقيت بلعب مع صحابي", "فرحان",
      ["star", "sun", "hand"], "طمأنة",
      "النهاردة لعبت كورة!", "أنا قلت لك إنهم هيحبوني!"),
    S("الحاجة زينب", "سادة", "أنا بقيت أخرج كل يوم", "مرتاح",
      ["nest", "road", "sun"], "طمأنة",
      "بقيت أنزل أقعد مع الجيران.", "أنا كنت فاكرة البيت هو الأمان، طلع الشارع كمان."),
  ];

  var STATE_LINES = {
    "قلق": "كلامك حلو… بس أنا لسه مش مرتاح.",
    "متردد": "مش عارف، محتاج أفكر.",
    "متحمس": "أنا مش قادر أستنى، بس كلامك خلاني أفكر.",
    "زعلان": "معلش، أنا مش في مزاج أسمع كتير.",
    "خايف": "أنا خايف أوي، ومش قادر أقول أكتر.",
    "نادم": "أنا مش عارف أقول إيه تاني.",
    "بيداري": "أنا مش بحب أتكلم في ده.",
    "وحدة": "أنا تعبانة، ومش عايزة أزعج حد.",
    "فرحان": "طيب… ميرسي.",
    "مرتاح": "الحمد لله، الدنيا ماشية.",
    "تعبان": "أنا مش قادر أركز."
  };
  var BAD_LINES = ["خلاص، شكرًا.", "معلش، أنا مش قادر أكمّل.", "مش ده اللي أنا فيه."];

  /* ---------- الصوت ---------- */
  var AC = null, master = null, muted = false;
  function audio() {
    if (muted) return null;
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C(); master = AC.createGain(); master.gain.value = 0.2; master.connect(AC.destination);
    }
    if (AC.state === "suspended") AC.resume();
    return AC;
  }
  function blip(f, d, t, v, w) {
    var ac = audio(); if (!ac) return;
    var t0 = ac.currentTime + (w || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = t || "triangle"; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v || 0.4, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.02);
  }
  function noise(d, v, hz) {
    var ac = audio(); if (!ac) return;
    var len = Math.max(1, Math.floor(ac.sampleRate * d));
    var buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = hz || 1600; f.Q.value = 0.8;
    var g = ac.createGain(); g.gain.value = v || 0.25;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }
  var SND = {
    pour: function () { noise(0.5, 0.18, 900); },
    sip: function () { noise(0.25, 0.12, 2200); },
    flip: function () { blip(420, 0.08, "square", 0.2); blip(300, 0.1, "square", 0.16, 0.08); },
    tick: function () { blip(1400, 0.03, "square", 0.1); },
    ok: function () { blip(760, 0.1, "triangle", 0.3); blip(1140, 0.12, "triangle", 0.24, 0.08); },
    err: function () { blip(180, 0.2, "sawtooth", 0.22); },
    boil: function () { noise(0.6, 0.3, 700); blip(150, 0.4, "sawtooth", 0.18); },
    star: function (i) { blip(640 + i * 200, 0.14, "triangle", 0.3); }
  };

  /* ---------- الحفظ ---------- */
  var KEY = "kanka.v1";
  var store = { stars: [], seen: [], mute: false };
  function load() {
    try {
      var raw = localStorage.getItem(KEY); if (!raw) return;
      var o = JSON.parse(raw);
      if (o) {
        store.stars = Array.isArray(o.stars) ? o.stars : [];
        store.seen = Array.isArray(o.seen) ? o.seen : [];
        store.mute = !!o.mute;
      }
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  var S = {
    running: false, idx: 0, scene: null, chapter: 0,
    phase: "brew", foam: 0, pos: 0.5, raises: 0, inBand: false,
    quality: -1, boiled: false, cup: [], picked: [], tone: "", score: 0,
    posBonus: 0, keyHits: 0, raf: 0, lastTs: 0, flipT: 0, chapterIdx: 0
  };

  function $(id) { return document.getElementById(id); }
  var el = {};
  function grab() {
    ["startScreen", "shiftScreen", "settleScreen", "startLogo", "brandLogo", "chapterTabs", "openBtn",
      "shiftList", "startNote", "resetBtn", "backBtn", "soundBtn", "dictBtn", "hudScene", "hudWho",
      "hudQuality", "hudDict", "brewStage", "sand", "kanaka", "foamFill", "foamBand", "foamVal",
      "pourBtn", "brewHint", "brewLine", "cupStage", "cup", "flipBtn", "cupHint", "readStage",
      "readAsk", "cupMap", "pickedRow", "toneRow", "readBtn", "reactStage", "reactLine",
      "reactScore", "reactSaid", "reactBar", "reactTot", "reactStars", "doneBtn", "settleTitle", "settleName", "settleStars",
      "settleLine", "ledger", "nextBtn", "retryBtn", "homeBtn", "shareWa", "shareTg", "shareCopy",
      "dictSheet", "dictClose", "dictList", "dictSub", "toast"].forEach(function (id) { el[id] = $(id); });
  }

  function starsHTML(n) {
    var h = "";
    for (var i = 0; i < 3; i++) h += '<i class="' + (i < n ? "on" : "") + '">★</i>';
    return h;
  }
  /* الباب بيتفتح لما اللي قبله يبقى فيه ٨ نجوم على الأقل (نجمة لكل وردية) */
  function chapterOpen(ci) { return ci === 0 || chapterStars(ci - 1) >= 8; }
  function unlocked(ci) {
    if (ci == null) ci = S.chapterIdx || 0;
    var base = ci * 8, i = 0;
    while (i < 8 && (store.stars[base + i] || 0) > 0) i++;
    return base + Math.min(i, 7);
  }
  function chapterStars(ci) {
    var t = 0; for (var i = 0; i < 8; i++) t += store.stars[ci * 8 + i] || 0; return t;
  }

  function showScreen(which) {
    el.startScreen.hidden = which !== "start";
    el.shiftScreen.hidden = which !== "shift";
    el.settleScreen.hidden = which !== "settle";
  }
  function showStage(p) {
    S.phase = p;
    el.brewStage.hidden = p !== "brew";
    el.cupStage.hidden = p !== "cup";
    el.readStage.hidden = p !== "read";
    el.reactStage.hidden = p !== "react";
  }
  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove("on"); }, ms || 1600);
  }

  function renderStart() {
    var ci = S.chapterIdx || 0, un = unlocked(ci);
    el.chapterTabs.innerHTML = CHAPTERS.map(function (c, i) {
      var open = chapterOpen(i);
      return '<button class="chapter" type="button" role="tab" data-c="' + i + '" aria-selected="' + (i === ci) + '"' +
        (open ? "" : ' disabled title="اقفل الباب اللي قبله الأول"') + '>' +
        (open ? c.name : c.name) + '<span class="chapter-st">' + toAr(chapterStars(i)) + '/٢٤</span></button>';
    }).join("");
    var base = ci * 8, h = "";
    for (var i = 0; i < 8; i++) {
      var gi = base + i;
      h += '<button class="shift" type="button" data-i="' + gi + '"' + (gi > un ? " disabled" : "") + ' role="listitem">' +
        '<span class="shift-n">وردية ' + toAr(i + 1) + '</span>' +
        '<span class="shift-name">' + SCENES[gi].c + '</span>' +
        '<span class="shift-stars">' + starsHTML(store.stars[gi] || 0) + '</span></button>';
    }
    el.shiftList.innerHTML = h;
    var total = store.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    el.startNote.textContent = CHAPTERS[ci].name + " — " + toAr(total) + " من ١٢٠ نجمة";
  }

  function renderHud() {
    var sc = S.scene;
    el.hudScene.textContent = "وردية " + toAr(S.idx + 1) + (sc ? " · " + sc.o : "");
    el.hudWho.textContent = sc ? sc.c : "";
    el.hudQuality.textContent = S.quality < 0 ? "—" : toAr(S.quality) + "/٣";
    el.hudDict.textContent = toAr(store.seen.length) + "/" + toAr(SYM_IDS.length);
  }

  /* ---------- الوردية ---------- */
  function startShift(i) {
    S.idx = i; S.scene = SCENES[i]; S.chapterIdx = Math.floor(i / 8); S.chapter = S.chapterIdx;
    S.foam = 0; S.pos = 0.5; S.raises = 0; S.inBand = false; S.quality = -1; S.boiled = false;
    S.cup = []; S.picked = []; S.tone = ""; S.score = 0; S.posBonus = 0; S.keyHits = 0;
    S.flipT = 0; S.running = true; S.lastTs = 0;
    showScreen("shift"); showStage("brew");
    el.kanaka.style.insetInlineStart = (S.pos * 100) + "%";
    el.pourBtn.hidden = true;
    el.brewLine.textContent = "«" + S.scene.l + "»";
    el.brewHint.textContent = "اسحب الكنكة على الرملة. طلّع الرغوة، ونزّلها قبل ما تفور — مرتين.";
    el.foamBand.style.insetInlineStart = "70%";
    el.foamBand.style.width = "18%";
    renderHud();
    if (!S.raf) S.raf = requestAnimationFrame(loop);
    SND.tick();
  }

  function heatAt(p) { return p < 0.33 ? 0 : (p < 0.66 ? 0.55 : 1.35); }

  function step(dt) {
    if (!S.running || S.phase !== "brew") return;
    var h = heatAt(S.pos);
    S.foam += (h * 34 - 7) * dt;
    S.foam = clamp(S.foam, 0, 108);
    if (S.foam >= 100 && !S.boiled) {
      S.boiled = true; S.quality = 0; SND.boil();
      toast("فاتت وفارت — القهوة اتحرقت", 1800);
      setTimeout(function () { if (S.boiled) toCup(); }, 900);
      return;
    }
    var inB = S.foam >= 70 && S.foam <= 88;
    if (inB && !S.inBand) { S.inBand = true; SND.tick(); }
    if (S.inBand && S.foam < 55) { S.inBand = false; S.raises++; SND.tick(); }
    el.foamFill.style.width = clamp(S.foam, 0, 100).toFixed(0) + "%";
    el.foamFill.className = inB ? "band" : (S.foam > 88 ? "hot" : "");
    el.foamVal.textContent = toAr(Math.round(S.foam)) + "٪";
    if (S.raises >= 2) {
      el.pourBtn.hidden = false;
      el.brewHint.textContent = "تمام — الرغوة طلعت مرتين. اسكب وإنت في النطاق الذهبي.";
    } else if (S.raises === 1) {
      el.brewHint.textContent = "مرة خلصت. نزّلها تاني وطلّعها مرة كمان.";
    }
  }

  function loop(ts) {
    if (!S.lastTs) S.lastTs = ts;
    var dt = Math.min(0.05, (ts - S.lastTs) / 1000);
    S.lastTs = ts;
    try { step(dt); } catch (e) { S.running = false; }
    if (S.running) S.raf = requestAnimationFrame(loop); else S.raf = 0;
  }

  function pour() {
    if (S.quality >= 0) return;
    var f = S.foam;
    S.quality = (f >= 70 && f <= 88) ? 3 : ((f >= 55 && f <= 96) ? 2 : 1);
    if (S.boiled) S.quality = 0;
    SND.pour();
    renderHud();
    toCup();
  }

  function toCup() {
    S.running = false;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    if (S.quality < 0) S.quality = 0;
    showStage("cup");
    el.flipBtn.hidden = false;
    el.cup.classList.remove("flipped", "open");
    el.cupHint.textContent = "اشرب الأول… بعدين اقلب الفنجان.";
    renderHud();
    setTimeout(function () { if (S.phase === "cup") el.cupHint.textContent = "اقلب الفنجان واتركه شوية…"; }, 700);
  }

  function flip() {
    if (S.phase !== "cup") return;
    el.flipBtn.hidden = true;
    el.cup.classList.add("flipped");
    SND.flip();
    el.cupHint.textContent = "…";
    setTimeout(function () {
      el.cup.classList.add("open");
      SND.sip();
      el.cupHint.textContent = "اتفتح. بص على الرموز.";
      setTimeout(buildCup, 500);
    }, 1300);
  }

  /* الفنجان: ٤ رموز في البابين الأولين، ٥ في التالت والرابع، ٦ في الخامس.
     رموز المشهد المفتاحية بتظهر دايمًا — وإلا القراءة تبقى يانصيب. */
  function buildCup() {
    var sc = S.scene;
    var n = S.chapterIdx <= 1 ? 4 : (S.chapterIdx <= 3 ? 5 : 6);
    var ids = sc.k.slice(0, 3);
    var pool = shuffle(SYM_IDS.filter(function (x) { return ids.indexOf(x) < 0; }));
    while (ids.length < n) ids.push(pool.pop());
    var used = { "قاع": 0, "وسط": 0, "حافة": 0, "جدار": 0 };
    var cap = window.innerWidth >= 560 ? 3 : 2;
    S.cup = ids.map(function (id, i) {
      var pos = SYM[id].p;
      /* المفتاحية بتقعد في موضعها الطبيعي، والباقي بيتوزع — وبحد أقصى اتنين في الصف */
      if (i >= 3 || Math.random() < 0.55) pos = pick(POS);
      if (used[pos] >= cap) {
        var alt = POS.filter(function (p) { return used[p] < cap && p !== pos; });
        if (alt.length) pos = alt[rnd(alt.length)];
      }
      used[pos] = (used[pos] || 0) + 1;
      return { id: id, pos: pos };
    });
    ids.forEach(function (id) {
      if (store.seen.indexOf(id) < 0) store.seen.push(id);
    });
    save();
    renderHud();
    showStage("read");
    renderRead();
  }

  function renderRead() {
    var sc = S.scene;
    el.readAsk.textContent = "«" + sc.q + "»";
    var rows = { "حافة": [], "جدار": [], "وسط": [], "قاع": [] };
    S.cup.forEach(function (s, i) {
      var on = S.picked.indexOf(i) >= 0;
      rows[s.pos].push('<button class="sym' + (on ? " on" : "") + '" type="button" data-i="' + i + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + G[s.id] + '</svg>' +
        '<span class="sym-n">' + SYM[s.id].n + '</span>' +
        '<span class="sym-p">' + s.pos + '</span></button>');
    });
    el.cupMap.innerHTML =
      '<div class="cup-row cup-row--top">' + rows["حافة"].concat(rows["جدار"]).join("") + '</div>' +
      '<div class="cup-row">' + rows["وسط"].join("") + '</div>' +
      '<div class="cup-row cup-row--bottom">' + rows["قاع"].join("") + '</div>';
    el.pickedRow.innerHTML = S.picked.map(function (i) {
      var s = S.cup[i];
      return '<span class="pick">' + SYM[s.id].n + ' · ' + s.pos + '</span>';
    }).join("") || '<span class="pick-empty">اختار ٣ رموز من الفنجان</span>';
    el.toneRow.innerHTML = TONES.map(function (t) {
      return '<button class="tone' + (S.tone === t.id ? " on" : "") + '" type="button" data-t="' + t.id + '">' +
        '<b>' + t.id + '</b><span>' + t.hint + '</span></button>';
    }).join("");
    el.readBtn.disabled = !(S.picked.length === 3 && S.tone);
  }

  function tapSym(i) {
    var at = S.picked.indexOf(i);
    if (at >= 0) S.picked.splice(at, 1);
    else if (S.picked.length < 3) S.picked.push(i);
    else { toast("تلات رموز وبس — شيل واحد الأول"); SND.err(); return; }
    SND.tick();
    renderRead();
  }

  function judge() {
    var sc = S.scene, keys = 0, posB = 0;
    S.picked.forEach(function (i) {
      var s = S.cup[i];
      if (sc.k.indexOf(s.id) >= 0) keys++;
      if (SYM[s.id].p === s.pos) posB++;
    });
    posB = Math.min(posB, 2);
    var toneOk = S.tone === sc.t;
    var score = keys * 2 + (toneOk ? 3 : 0) + posB + (S.quality >= 2 ? 1 : 0);
    S.keyHits = keys; S.posBonus = posB; S.score = score;
    var stars = 0;
    if (score >= 4) stars = 1;
    if (score >= 8) stars = 2;
    if (score >= 8 && S.quality >= 2 && posB >= 1) stars = 3;

    S.stars = stars;
    store.stars[S.idx] = Math.max(store.stars[S.idx] || 0, stars);
    save();

    var line;
    if (score >= 8) line = sc.g;
    else if (score >= 4) line = STATE_LINES[sc.st] || "كلامك حلو… بس أنا لسه مش مرتاح.";
    else line = pick(BAD_LINES);

    el.reactLine.textContent = "«" + line + "»";
    el.reactScore.innerHTML =
      '<span>رموز: ' + toAr(keys) + '/٣</span>' +
      '<span>توجّه: ' + (toneOk ? "صح" : "مش ده") + '</span>' +
      '<span>موضع: ' + toAr(posB) + '</span>' +
      '<span>قهوة: ' + toAr(Math.max(0, S.quality)) + '/٣</span>' +
      '<span class="pts">' + toAr(score) + ' نقطة</span>';
    el.reactSaid.innerHTML = "قراءتك: <b>" + S.picked.map(function (i) { return SYM[S.cup[i].id].n; }).join(" · ") +
      "</b> — " + S.tone;
    var tot = store.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    el.reactBar.style.width = (tot / 120 * 100) + "%";
    el.reactTot.textContent = toAr(tot) + "/١٢٠";
    el.reactStars.innerHTML = starsHTML(stars);
    showStage("react");
    for (var i = 0; i < stars; i++) setTimeout(function (k) { SND.star(k); }, 200 + i * 160, i);
    if (stars >= 2) SND.ok();
  }

  function settle() {
    var sc = S.scene, st = S.stars || 0;
    el.settleTitle.textContent = "آخر الوردية";
    el.settleName.textContent = "وردية " + toAr(S.idx + 1) + " · " + CHAPTERS[S.chapterIdx].name + " · " + sc.c;
    el.settleStars.innerHTML = starsHTML(st);
    el.settleLine.textContent = st === 3 ? "قهوة مظبوطة وقراءة وقعت في مكانها."
      : st === 2 ? "قعد معاك للآخر، وحسّ إنك فهمته."
      : st === 1 ? "قعد، بس لسه مش مقتنع."
      : "قام قبل ما تكمّل. جرّبها تاني.";
    el.ledger.innerHTML = [
      ["القهوة", toAr(Math.max(0, S.quality)) + " من ٣", S.quality < 2 ? "short" : ""],
      ["رموز مفتاحية", toAr(S.keyHits) + " من ٣", S.keyHits < 2 ? "short" : ""],
      ["التوجّه", S.tone === sc.t ? "صح" : "مش ده", S.tone === sc.t ? "extra" : "short"],
      ["الموضع", toAr(S.posBonus), ""],
      ["النقاط", toAr(S.score), ""],
      ["الرموز المعروفة", toAr(store.seen.length) + " من " + toAr(SYM_IDS.length), ""]
    ].map(function (r) {
      return '<div class="led-row ' + r[2] + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join("");
    var isLast = S.idx >= SCENES.length - 1;
    el.nextBtn.hidden = isLast;
    var txt = "الكنكة · " + CHAPTERS[S.chapterIdx].name + " · وردية " + (S.idx + 1) + ": " +
      "★".repeat(st) + "☆".repeat(3 - st) + " — " + sc.c + " · " + S.score + " نقطة.";
    var url = "https://tantawe.pages.dev/games/kanka/";
    el.shareWa.href = "https://wa.me/?text=" + encodeURIComponent(txt + "\n" + url);
    el.shareTg.href = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(txt);
    el.shareCopy.onclick = function () {
      var b = el.shareCopy;
      try {
        if (navigator.clipboard) navigator.clipboard.writeText(txt + "\n" + url);
        else { var ta = document.createElement("textarea"); ta.value = txt + "\n" + url; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); }
        b.textContent = "اتنسخ";
      } catch (e) { b.textContent = "مش متاح"; }
      setTimeout(function () { b.textContent = "انسخ نتيجتك"; }, 1500);
    };
    showScreen("settle");
    renderStart();
  }

  /* ---------- القاموس ---------- */
  function renderDict() {
    var seen = store.seen;
    el.dictSub.textContent = toAr(seen.length) + " من " + toAr(SYM_IDS.length) + " رمز اتقابلتهم. الباقي بيتفتح مع الأبواب.";
    el.dictList.innerHTML = SYM_IDS.map(function (id) {
      var s = SYM[id], got = seen.indexOf(id) >= 0;
      return '<div class="dict-row' + (got ? "" : " locked") + '">' +
        '<span class="dict-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
        (got ? G[id] : '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>') + '</svg></span>' +
        '<span class="dict-t"><b>' + (got ? s.n : "؟؟؟") + '</b><span>' + (got ? s.m : "لسه ما قابلتوش") + '</span></span>' +
        (got ? '<span class="dict-p">' + s.p + '</span>' : '') + '</div>';
    }).join("");
  }
  function openDict() { renderDict(); el.dictSheet.hidden = false; }
  function closeDict() { el.dictSheet.hidden = true; }

  /* ---------- السحب على الرملة ---------- */
  function moveTo(clientX) {
    var r = el.sand.getBoundingClientRect();
    if (!r.width) return;
    /* RTL: الباردة على اليمين */
    var p = (r.right - clientX) / r.width;
    S.pos = clamp(p, 0, 1);
    el.kanaka.style.insetInlineStart = (S.pos * 100) + "%";
  }
  function bindSand() {
    var down = false;
    el.sand.addEventListener("pointerdown", function (e) {
      if (S.phase !== "brew") return;
      down = true; el.sand.setPointerCapture(e.pointerId); moveTo(e.clientX);
      var dh = document.getElementById("dragHint"); if (dh) dh.style.display = "none";
    });
    el.sand.addEventListener("pointermove", function (e) { if (down) moveTo(e.clientX); });
    el.sand.addEventListener("pointerup", function () { down = false; });
    el.sand.addEventListener("pointercancel", function () { down = false; });
  }

  function setSound(on) {
    muted = !on; store.mute = muted; save();
    el.soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function goHome() {
    S.running = false;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    showScreen("start"); renderStart();
  }

  function bind() {
    el.brandLogo.innerHTML = BRAND.logo || "";
    el.startLogo.innerHTML = BRAND.logo || "";
    el.openBtn.addEventListener("click", function () { startShift(unlocked(S.chapterIdx || 0)); });
    el.chapterTabs.addEventListener("click", function (e) {
      var b = e.target.closest(".chapter");
      if (!b || b.disabled) return;
      S.chapterIdx = +b.dataset.c; renderStart();
    });
    el.shiftList.addEventListener("click", function (e) {
      var b = e.target.closest(".shift");
      if (!b || b.disabled) return;
      startShift(+b.dataset.i);
    });
    el.backBtn.addEventListener("click", goHome);
    el.homeBtn.addEventListener("click", goHome);
    el.retryBtn.addEventListener("click", function () { startShift(S.idx); });
    el.nextBtn.addEventListener("click", function () { startShift(Math.min(S.idx + 1, SCENES.length - 1)); });
    el.soundBtn.addEventListener("click", function () {
      setSound(el.soundBtn.getAttribute("aria-pressed") !== "true");
      if (!muted) SND.tick();
    });
    el.dictBtn.addEventListener("click", openDict);
    el.dictClose.addEventListener("click", closeDict);
    el.dictSheet.addEventListener("click", function (e) { if (e.target === el.dictSheet) closeDict(); });
    el.resetBtn.addEventListener("click", function () {
      if (!window.confirm("تمسح النجوم والرموز؟")) return;
      store.stars = []; store.seen = []; save(); renderStart();
    });
    el.pourBtn.addEventListener("click", pour);
    el.flipBtn.addEventListener("click", flip);
    el.readBtn.addEventListener("click", judge);
    el.doneBtn.addEventListener("click", settle);
    el.cupMap.addEventListener("click", function (e) {
      var b = e.target.closest(".sym");
      if (b) tapSym(+b.dataset.i);
    });
    el.toneRow.addEventListener("click", function (e) {
      var b = e.target.closest(".tone");
      if (!b) return;
      S.tone = b.dataset.t; SND.tick(); renderRead();
    });
    bindSand();
  }

  function init() {
    grab(); load(); bind();
    setSound(!store.mute);
    renderStart();
    showScreen("start");
    try {
      var q = new URLSearchParams(location.search);
      if (q.has("mute")) setSound(false);
      if (q.has("shift")) startShift(clamp((+q.get("shift") || 1) - 1, 0, SCENES.length - 1));
    } catch (e) {}
    window.__kn = {
      S: S, SCENES: SCENES, SYM: SYM, SYM_IDS: SYM_IDS, store: store,
      startShift: startShift, step: step, pour: pour, buildCup: buildCup,
      tapSym: tapSym, judge: judge, settle: settle, renderRead: renderRead,
      setTone: function (t) { S.tone = t; renderRead(); },
      fastCup: function () { S.quality = S.quality < 0 ? 2 : S.quality; buildCup(); },
      setFoam: function (v) { S.foam = v; },
      unlocked: unlocked, chapterStars: chapterStars
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
