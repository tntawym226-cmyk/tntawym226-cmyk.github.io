/* توك توك (TUKTUK) — the neighbourhood, the orders and the numbers. */
(function (root) {
  'use strict';

  /* How the trip is costed. Every mission can override any of these. */
  var RULES = {
    speed: 4,            // blocks a minute on a clear street
    fuelPerBlock: 0.1,   // litres a block
    fuelPrice: 8,        // pounds a litre at the pump
    latePenalty: 0.12,   // of the fare, per minute late
    lateFloor: 0.4,      // the fare never drops below this share
    checkPenalty: 3,     // minutes lost at a checkpoint
    checkFine: 25,       // pounds handed over at a checkpoint
    box: 3,              // crates the tuk-tuk carries
    tank: 4,             // litres
    minutes: 26          // the trip's clock
  };

  /* Street and alley names, drawn per map so a neighbourhood reads like one. */
  var STREETS = [
    { ar: 'شارع السوق', en: 'Market street' },
    { ar: 'شارع المدرسة', en: 'School street' },
    { ar: 'شارع الجامع', en: 'Mosque street' },
    { ar: 'شارع المستشفى', en: 'Hospital street' },
    { ar: 'شارع الترعة', en: 'Canal street' },
    { ar: 'شارع المصنع', en: 'Factory street' },
    { ar: 'شارع المحطة', en: 'Station street' },
    { ar: 'شارع النادي', en: 'Club street' }
  ];
  var ALLEYS = [
    { ar: 'حارة العراقة', en: 'Arraqa alley' },
    { ar: 'حارة الساقية', en: 'Saqiya alley' },
    { ar: 'حارة القصب', en: 'Qasab alley' },
    { ar: 'حارة الحمام', en: 'Hammam alley' },
    { ar: 'حارة الشيخ', en: 'Sheikh alley' },
    { ar: 'حارة البركة', en: 'Barka alley' }
  ];

  /* Where the orders go: a corner of the neighbourhood with a name on it. */
  var LANDMARKS = [
    { ar: 'بقالة النور', en: 'El-Nour grocery' },
    { ar: 'مخبز الصفا', en: 'El-Safa bakery' },
    { ar: 'قهوة البلد', en: 'Balad cafe' },
    { ar: 'صيدلية الشفا', en: 'Shefa pharmacy' },
    { ar: 'ورشة عم رجب', en: 'Ragab workshop' },
    { ar: 'كشك أبو حمزة', en: 'Abu Hamza kiosk' },
    { ar: 'بيت الحاج سيد', en: 'Hag Sayed house' },
    { ar: 'مدرسة الأمل', en: 'Amal school' },
    { ar: 'عطارة الحاج موسى', en: 'Mousa spices' },
    { ar: 'فرن أبو خالد', en: 'Abu Khaled oven' },
    { ar: 'حلاق الصبر', en: 'Sabr barber' },
    { ar: 'مغسلة الضحى', en: 'Duha laundry' },
    { ar: 'ميكانيكا عم صابر', en: 'Saber garage' },
    { ar: 'جزارة الحرمين', en: 'Haramain butcher' },
    { ar: 'مكتبة القلم', en: 'Qalam bookshop' },
    { ar: 'مطعم الشرق', en: 'Sharq restaurant' },
    { ar: 'ورشة نجارة', en: 'Carpentry shop' },
    { ar: 'بيت الدكتور منى', en: 'Dr Mona house' },
    { ar: 'سوبر ماركت الأمانة', en: 'Amana market' },
    { ar: 'محل موبايلات', en: 'Mobile shop' },
    { ar: 'عصير القصب', en: 'Sugarcane juice' },
    { ar: 'بيت أم فاطمة', en: 'Om Fatma house' },
    { ar: 'ورشة الألوميتال', en: 'Aluminium shop' },
    { ar: 'مستوصف النور', en: 'Nour clinic' },
    { ar: 'جمعية الحي', en: 'Neighbourhood co-op' },
    { ar: 'فرن الفطير', en: 'Feteer oven' },
    { ar: 'محل أدوات كهربا', en: 'Electrical supplies' },
    { ar: 'بيت عماد', en: 'Emad house' },
    { ar: 'مغسلة العربيات', en: 'Car wash' },
    { ar: 'سوق الخضار', en: 'Vegetable market' },
    { ar: 'كشك التليفون', en: 'Phone kiosk' },
    { ar: 'بيت الحاجة زينب', en: 'Hagga Zeinab house' },
    { ar: 'ورشة سمكرة', en: 'Body shop' },
    { ar: 'مكتب البريد', en: 'Post office' },
    { ar: 'محل حدايد', en: 'Hardware shop' },
    { ar: 'بيت الأسطى محمود', en: 'Osta Mahmoud house' },
    { ar: 'مركز صيانة', en: 'Repair centre' },
    { ar: 'بقالة الحاج فتحي', en: 'Fathy grocery' },
    { ar: 'مخبز الفجر', en: 'Fagr bakery' },
    { ar: 'قهوة النادي', en: 'Club cafe' }
  ];

  /* What you can buy between trips. Each chapter opens more of them. */
  var UPGRADES = [
    { id: 'engine', name: { ar: 'موتور أحسن', en: 'Better engine' }, cost: 240,
      desc: { ar: 'بلوك في الدقيقة زيادة.', en: 'One more block a minute.' } },
    { id: 'tank', name: { ar: 'تانك أكبر', en: 'Bigger tank' }, cost: 200,
      desc: { ar: 'لترين بنزين زيادة في التانك.', en: 'Two more litres in the tank.' } },
    { id: 'box', name: { ar: 'شنطة توصيل', en: 'Delivery box' }, cost: 260,
      desc: { ar: 'بتشيل كرتونة زيادة.', en: 'Carries one more crate.' } },
    { id: 'radio', name: { ar: 'راديو', en: 'Radio' }, cost: 180,
      desc: { ar: 'بتشوف أجرة كل طلب ووقته من الأول.', en: 'You see every fare and deadline up front.' } }
  ];

  var TIPS = [
    { ar: 'الطلب اللي في نفس الاتجاه أرخص في البنزين من طلب قريب في اتجاه تاني.', en: 'An order on the way costs less fuel than a nearer one in the other direction.' },
    { ar: 'الزحمة بتدخل بعد شوية دقايق. لو هتعدي من الشارع اللي بيزحم، عدّي بدري.', en: 'The jam builds up after a few minutes. If you are going through it, go early.' },
    { ar: 'الكمين بياخد وقت وفلوس. الحارة اللي فيها كمين مش دايمًا أسرع طريق.', en: 'A checkpoint costs time and money. The alley with one is not always the fast way.' },
    { ar: 'الأجرة بتنقص كل دقيقة تأخير. الطلب اللي وقته قرب يستاهل إنك تسيبه لبعدين؟', en: 'The fare drops every minute late. Is the order that is almost due worth taking last?' }
  ];

  var CHAPTERS = [
    { n: 1, title: { ar: 'حي صغير', en: 'A small neighbourhood' }, sub: { ar: 'شوارع قليلة وطلبات قريبة.', en: 'Few streets, near orders.' },
      rows: 4, cols: 4, holes: 1, orders: 3 },
    { n: 2, title: { ar: 'سوق وزحمة', en: 'Market and jam' }, sub: { ar: 'شارع بيزحم بعد شوية.', en: 'A street that jams up.' },
      rows: 4, cols: 5, holes: 2, orders: 4 },
    { n: 3, title: { ar: 'كمين', en: 'Checkpoint' }, sub: { ar: 'حارة فيها كمين، وحارة أطول من غير كمين.', en: 'One alley has a checkpoint, a longer one does not.' },
      rows: 5, cols: 5, holes: 3, orders: 4 },
    { n: 4, title: { ar: 'تانك فاضي', en: 'An empty tank' }, sub: { ar: 'البنزين مش كفاية لكل حاجة.', en: 'Not enough fuel for everything.' },
      rows: 5, cols: 6, holes: 4, orders: 5 },
    { n: 5, title: { ar: 'حي كامل', en: 'The whole neighbourhood' }, sub: { ar: 'كل حاجة مع بعض.', en: 'Everything at once.' },
      rows: 6, cols: 6, holes: 5, orders: 5 }
  ];

  var API = { rules: RULES, streets: STREETS, alleys: ALLEYS, landmarks: LANDMARKS, upgrades: UPGRADES,
              tips: TIPS, chapters: CHAPTERS };
  if (typeof module === 'object' && module.exports) module.exports = API;
  else root.TUKTUK_DATA = API;
})(typeof self !== 'undefined' ? self : this);
