/* كشك (KOSHK) — the catalogue, the street, the upgrades, the events.
   Pure data. No DOM, no logic. Loaded by sim.js in the browser and by the
   test harness in node. */
(function (root) {
  "use strict";

  var P = 100; // piasters in a pound

  /* Every item: comp is what the shop across the street sells it for,
     margin is the share of that price the wholesaler takes, life is days
     on the shelf, cold means it needs the fridge, staple means the street
     knows its price (overcharging it costs reputation). */
  /* Every item: comp is what the shop across the street sells it for, margin is
     the share of that price the wholesaler takes, life is days on the shelf,
     cold means it needs the fridge, staple means the street knows its price
     (overcharging it costs reputation), anchor means people come in for it even
     when they buy nothing else, peak is the part of the day it sells in. */
  function item(id, ar, comp, margin, elast, life, cold, pop, season, staple, icon, peak, anchor) {
    return {
      id: id, ar: ar, comp: comp, cost: Math.round(comp * margin / 100) * 100, margin: margin,
      elast: elast, life: life, cold: cold, pop: pop, season: season,
      staple: staple, icon: icon, peak: peak || "all", anchor: !!anchor
    };
  }

  var SKUS = [
    /* what people come in for, thin margin, no patience for a price rise */
    item("water",  "مياه",      500,0.850, 2.2, 60,  true,  34, "summer", true,  "bottle", "midday", true),
    item("bread",  "عيش",       200,0.750, 2.4, 1,   false, 24, null,     true,  "bread",  "morning", true),
    item("milk",   "لبن",      1300,0.730, 1.7, 3,   true,  14, null,     true,  "milk",   "morning", true),
    item("tea",    "شاي",      2500,0.670, 1.2, 300, false,  7, null,     true,  "gum",    "evening", true),
    item("sugar",  "سكر",      2000,0.790, 1.6, 300, false,  6, null,     true,  "biscuit", "morning", false),
    item("cola",   "بيبسي",    1000,0.790, 1.9, 120, true,  18, "summer", true,  "can",    "midday", false),
    item("eggs",   "بيض",      6000,0.830, 1.5, 14,  false,  4, null,     true,  "eggs",   "morning", false),
    item("cheese", "جبنة",     1500,0.670, 1.3, 4,   true,  11, null,     true,  "cheese", "morning", false),
    /* the fat margin shelf: nobody knows what a bag of chips should cost */
    item("chips",  "شيبسي",     700,0.670, 1.0, 45,  false, 20, null,     false, "bag",    "evening", false),
    item("biscuit","بسكوت",     600,0.670, 1.1, 60,  false, 12, null,     false, "biscuit", "morning", false),
    item("choc",   "شوكولاتة",  900,0.650, 1.0, 90,  false,  9, "winter", false, "choc",   "evening", false),
    item("gum",    "لبان",      300,0.610, 1.3, 200, false,  5, null,     false, "gum",    "all", false),
    item("ice",    "آيس كريم", 1000,0.630, 1.1, 90,  true,  12, "summer", false, "cone",   "evening", false),
    item("juice",  "عصير",     1200,0.710, 1.5, 5,   true,   7, "summer", false, "carton", "morning", false),
    item("pasta",  "مكرونة",    900,0.730, 1.4, 240, false,  8, null,     false, "bag",    "midday", false),
    item("tuna",   "تونة",     2500,0.650, 1.1, 400, false,  5, null,     false, "can",    "evening", false)
  ];

  /* things people buy together: carrying both makes each sell a little better */
  var PAIRS = [
    ["chips", "cola"], ["bread", "cheese"], ["tea", "sugar"], ["milk", "bread"], ["pasta", "tuna"]
  ];

  var TIERS = [
    { id: 1, ar: "كشك", footfall: 82, cap: 85, rent: 3000 * P, elec: 25 * P, slots: 8, cold: 3, hold: 100, deposit: 0, open: 5000 * P },
    { id: 2, ar: "بقالة", footfall: 190, cap: 230, rent: 9000 * P, elec: 45 * P, slots: 12, cold: 8, hold: 150, deposit: 30000 * P, open: 20000 * P },
    { id: 3, ar: "سوبر ماركت", footfall: 420, cap: 520, rent: 18000 * P, elec: 95 * P, slots: 12, cold: 12, hold: 260, deposit: 90000 * P, open: 60000 * P }
  ];

  var UPGRADES = {
    sign: { ar: "لافتة", desc: "الناس تشوف الكشك", cost: 1200 * P, footPct: 0.25 },
    shelf: { ar: "رف أعمق", desc: "تخزّن ضعف الكمية من كل صنف", cost: 1200 * P, hold: 100 },
    fridge: { ar: "تلاجة", desc: "4 أماكن باردة", cost: 1800 * P, cold: 4 },
    counter: { ar: "كونتر سريع", desc: "تخدم زباين أكتر", cost: 2500 * P, capPct: 0.25 }
  };

  var HOODS = [
    {
      id: "shubra", ar: "شبرا", note: "شارع مليان ناس",
      footMul: 1.12, rentMul: 1.0, priceTol: 1.0, stapleShift: 0.15, desc: "زباين كتير، وكل قرش محسوب"
    },
    {
      id: "maadi", ar: "المعادي", note: "شارع هادي",
      footMul: 0.86, rentMul: 1.25, priceTol: 1.10, stapleShift: -0.12, desc: "زباين أقل، بس بيدفعوا أكتر"
    },
    {
      id: "sayed", ar: "السيدة زينب", note: "شارع على المسجد",
      footMul: 1.0, rentMul: 1.0, priceTol: 1.0, stapleShift: 0, desc: "الحساب مظبوط: لا زيادة ولا نقصان"
    }
  ];

  /* Weekly events. One shows up every seventh day, before the door opens. */
  var EVENTS = [
    {
      id: "school", ar: "مدرسة جنبك", text: "مدرسة عايزة 30 مياه وعصير لماتش الطلبة، بس بسعر الجملة.",
      yes: "وافق", no: "اعتذر", kind: "order", sku: "water", qty: 30, off: 0.2
    },
    {
      id: "wedding", ar: "طلب فرح", text: "واحد بيعمل فرح عايز 40 بيبسي وآيس كريم، ومستعجل.",
      yes: "جهّز", no: "مش هينفع", kind: "order", sku: "cola", qty: 40, off: 0.15
    },
    {
      id: "cut", ar: "قطع كهربا", text: "الكهربا قطعت ساعتين. اللي في التلاجة في خطر.",
      yes: "غطّي بفلوس", no: "سيبها", kind: "power", cost: 400 * P, loss: 0.5
    },
    {
      id: "thief", ar: "حرامي", text: "واحد واخد حاجة وجري. تحب تحمي الكشك بكاميرا؟",
      yes: "اشترى كاميرا", no: "سيبها", kind: "theft", cost: 1200 * P, loss: 0.06
    },
    {
      id: "road", ar: "الشارع مقفول", text: "بيصلّحوا الشارع، والناس هتلف من حتة تانية.",
      yes: "استحمل", no: "استحمل", kind: "road", days: 3, drop: 0.3
    },
    {
      id: "war", ar: "حرب أسعار", text: "الكشك اللي قصادك نزّل سعر المياه. هتعمل إيه؟",
      yes: "نزّل معاه", no: "سيب سعرك", kind: "pricewar", sku: "water", drop: 0.15, days: 7
    },
    {
      id: "heat", ar: "موجة حر", text: "الجو مولّع. الناس عايزة حاجة ساقعة.",
      yes: "جهّز", no: "عادي", kind: "heat", days: 2, boost: 0.35
    },
    {
      id: "match", ar: "ماتش في الشارع", text: "ماتش كبير في الملعب اللي جنبك، والشارع هيبقى زحمة بعد شوية.",
      yes: "جهّز", no: "سيبه", kind: "rush", days: 1, boost: 0.5
    },
    {
      id: "dead", ar: "أسبوع ميّت", text: "الناس مسافرة والمدارس قافلة. الشارع فاضي.",
      yes: "استحمل", no: "استحمل", kind: "dead", days: 4, drop: 0.4
    },
    {
      id: "inspect", ar: "تفتيش", text: "جايين يفتشوا على الصلاحية. اللي بايظ في الرف هيبقى مشكلة.",
      yes: "اتصرف", no: "خليك زي ما إنت", kind: "inspect", cost: 600 * P, loss: 0.08
    },
    {
      id: "trip", ar: "رحلة مدرسة", text: "مدرسة طالبة 25 حاجة باردة للرحلة، بخصم بسيط.",
      yes: "وافق", no: "اعتذر", kind: "order", sku: "cola", qty: 25, off: 0.12
    }
  ];

  /* the people who come in every day: a name makes a lost customer a person */
  var PEOPLE = ["أم خالد", "عم صابر", "الأسطى رجب", "هانم", "أبو يوسف", "الست نوال",
    "محمد الميكانيكي", "سلمى", "عماد الجزار", "الحاجة فاطمة", "شريف", "أميرة",
    "العم سيد", "منى", "خالد الصغير", "أبو حمزة"];
  /* Who comes in. Each type wants different things, fills the basket
     differently, and has its own patience for a price: the man on his way to
     work does not argue, the woman doing the house shop knows every price on
     the street. pop is the share of the day's customers, tol multiplies what
     the street will accept, basket is the chance of a second item, and fav are
     the items this type reaches for first. */
  /* The reputation the game already keeps, given a name the player can hear on
     the street. Nothing here moves a number: the tiers only say out loud what
     the reputation is already doing, and how many people hang around the kiosk. */
  var REP_TIERS = [
    { min: 0,  ar: "مغمور",            talk: "لسه محدش يعرفك",           crowd: 0, gain: "لسه في أول الشارع" },
    { min: 25, ar: "معروف في الشارع",  talk: "الناس بتبدأ تسأل عليك",     crowd: 1, gain: "الناس بقت تقف تسلم عليك" },
    { min: 50, ar: "الكل بيجيبه",      talk: "الشارع كله عارف الكشك",     crowd: 2, gain: "بقى فيه ناس واقفين بره الكشك" },
    { min: 70, ar: "مشهور",            talk: "بيتلمّوا حوالين الكشك",     crowd: 4, gain: "بقى فيه طابور على الكشك" },
    { min: 85, ar: "أسطورة الشارع",    talk: "الشارع بيتكلم عنك",         crowd: 6, gain: "الشارع نفسه بقى بيتكلم عنك" }
  ];

  var CUSTOMERS = [
    { id: "house",  ar: "ست البيت",     pop: 26, tol: 1.070, basket: 0.62, fav: ["bread", "milk", "cheese", "eggs", "sugar", "tea"] },
    { id: "worker", ar: "الراجل المستعجل", pop: 24, tol: 1.180, basket: 0.30, fav: ["water", "cola", "chips", "biscuit", "juice"] },
    { id: "kid",    ar: "الطفل",        pop: 18, tol: 1.060, basket: 0.44, fav: ["chips", "choc", "biscuit", "gum", "ice", "cola"] },
    { id: "older",  ar: "العم الكبير",  pop: 18, tol: 1.120, basket: 0.38, fav: ["tea", "sugar", "bread", "tuna", "pasta"] },
    { id: "family", ar: "أبو العيلة",   pop: 14, tol: 1.090, basket: 0.74, fav: ["pasta", "tuna", "eggs", "cheese", "milk", "water"] }
  ];

  var NAMES = ["كشك الحاج سيد", "كشك النور", "كشك السلام", "كشك الأمانة", "كشك البركة"];

  root.KOSHK_DATA = {
    P: P, SKUS: SKUS, TIERS: TIERS, UPGRADES: UPGRADES, HOODS: HOODS, EVENTS: EVENTS, NAMES: NAMES, PAIRS: PAIRS, PEOPLE: PEOPLE, CUSTOMERS: CUSTOMERS, REP_TIERS: REP_TIERS
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
