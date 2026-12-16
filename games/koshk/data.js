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
  function item(id, ar, comp, margin, elast, life, cold, pop, season, staple, icon) {
    return {
      id: id, ar: ar, comp: comp, cost: Math.round(comp * margin / 100) * 100, margin: margin,
      elast: elast, life: life, cold: cold, pop: pop, season: season,
      staple: staple, icon: icon
    };
  }

  var SKUS = [
    item("water", "مياه", 500, 0.76, 2.2, 60, true, 40, "summer", true, "bottle"),
    item("cola", "بيبسي", 1000, 0.74, 1.9, 120, true, 20, "summer", true, "can"),
    item("juice", "عصير", 1200, 0.70, 1.5, 5, true, 8, "summer", false, "carton"),
    item("ice", "آيس كريم", 1000, 0.62, 1.1, 90, true, 12, "summer", false, "cone"),
    item("chips", "شيبسي", 700, 0.66, 1.0, 45, false, 25, null, false, "bag"),
    item("biscuit", "بسكوت", 600, 0.66, 1.1, 60, false, 15, null, false, "biscuit"),
    item("choc", "شوكولاتة", 900, 0.66, 1.0, 90, false, 10, "winter", false, "choc"),
    item("gum", "لبان", 300, 0.60, 1.3, 200, false, 6, null, false, "gum"),
    item("bread", "عيش", 200, 0.78, 2.4, 1, false, 20, null, true, "bread"),
    item("cheese", "جبنة", 1500, 0.72, 1.3, 4, true, 8, null, true, "cheese"),
    item("milk", "لبن", 1300, 0.74, 1.7, 3, true, 10, null, true, "milk"),
    item("eggs", "بيض", 6000, 0.78, 1.5, 14, false, 4, null, true, "eggs")
  ];

  var TIERS = [
    { id: 1, ar: "كشك", footfall: 82, cap: 85, rent: 3000 * P, elec: 25 * P, slots: 8, cold: 3, hold: 100, deposit: 0, open: 5000 * P },
    { id: 2, ar: "بقالة", footfall: 190, cap: 230, rent: 9000 * P, elec: 45 * P, slots: 12, cold: 8, hold: 150, deposit: 30000 * P, open: 20000 * P },
    { id: 3, ar: "سوبر ماركت", footfall: 420, cap: 520, rent: 18000 * P, elec: 95 * P, slots: 12, cold: 12, hold: 260, deposit: 90000 * P, open: 60000 * P }
  ];

  var UPGRADES = {
    sign: { ar: "لافتة", desc: "الناس تشوف الكشك", cost: 1200 * P, footPct: 0.25 },
    shelf: { ar: "رف أعمق", desc: "تخزّن ضعف الكمية من كل صنف", cost: 1200 * P, hold: 100 },
    fridge: { ar: "تلاجة", desc: "٤ أماكن باردة", cost: 1800 * P, cold: 4 },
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
      id: "school", ar: "مدرسة جنبك", text: "مدرسة عايزة ٣٠ مياه وعصير لماتش الطلبة، بس بسعر الجملة.",
      yes: "وافق", no: "اعتذر", kind: "order", sku: "water", qty: 30, off: 0.2
    },
    {
      id: "wedding", ar: "طلب فرح", text: "واحد بيعمل فرح عايز ٤٠ بيبسي وآيس كريم، ومستعجل.",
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
    }
  ];

  var NAMES = ["كشك الحاج سيد", "كشك النور", "كشك السلام", "كشك الأمانة", "كشك البركة"];

  root.KOSHK_DATA = {
    P: P, SKUS: SKUS, TIERS: TIERS, UPGRADES: UPGRADES, HOODS: HOODS, EVENTS: EVENTS, NAMES: NAMES
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
