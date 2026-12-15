/* طرنيب — the ten matches.
   tier: how well the three computer players bid and play (1 careless …
   4 ruthless). target: points needed to win the match.
   star3 / star2: the opponents' final score that earns three and two stars.
   The numbers come from simulated matches at each setting: three stars is a
   clean win, two is a normal win, one is a scrap. A longer target makes the
   better team win more often, so the difficulty comes from `tier`. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TB_LEVELS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return [
    { n: 1, target: 21, tier: 1, star3: 4, star2: 9, title: { ar: "أول ماتش", en: "First match" } },
    { n: 2, target: 31, tier: 1, star3: 6, star2: 17, title: { ar: "الطاولة بتسخن", en: "The table warms up" } },
    { n: 3, target: 21, tier: 2, star3: 5, star2: 12, title: { ar: "شريكك بيلعب", en: "Your partner plays" } },
    { n: 4, target: 31, tier: 2, star3: 12, star2: 19, title: { ar: "مزايدة أطول", en: "Longer bidding" } },
    { n: 5, target: 41, tier: 2, star3: 14, star2: 24, title: { ar: "أربعين نقطة", en: "Forty points" } },
    { n: 6, target: 21, tier: 3, star3: 5, star2: 12, title: { ar: "الخصوم بيعدّوا", en: "They count cards" } },
    { n: 7, target: 31, tier: 3, star3: 12, star2: 20, title: { ar: "ضغط", en: "Pressure" } },
    { n: 8, target: 41, tier: 3, star3: 15, star2: 25, title: { ar: "محترفين", en: "Professionals" } },
    { n: 9, target: 51, tier: 3, star3: 18, star2: 30, title: { ar: "ماراثون", en: "Marathon" } },
    { n: 10, target: 61, tier: 4, star3: 33, star2: 46, title: { ar: "الطاولة الكبيرة", en: "The big table" } }
  ];
});
