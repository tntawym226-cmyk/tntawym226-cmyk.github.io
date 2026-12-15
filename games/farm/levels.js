/* مزرعة (MAZRAA) — the 20 levels. Pure data; game.js reads it.

   Each level:
     name    {ar, en}
     start   coins, plots (unlocked beds), well, scare, day (day 1 = first day of spring)
     days    how many days you get before the season closes and the level is judged
     par     {three, two} — days used that still earn 3 / 2 stars
     goal    kind: "harvest" (crop optional) | "crops" (two crops at once) | "coins"
             count / crop / crops / coins, plus noLoss: true when a single dead plant fails the stars
     pest    optional pest multiplier for the level (1 = normal)
     tip     one sentence shown on the level card
*/
window.FARM_LEVELS = [
  {
    n: 1,
    name: { ar: "أول غرسة", en: "First seed" },
    start: { coins: 26, plots: 4, well: 1, scare: 0, day: 1 },
    days: 6, par: { three: 4, two: 6 },
    goal: { kind: "harvest", crop: "tomato", count: 3 },
    tip: {
      ar: "اختار البذرة من الشريط تحت، وبعدين دوس على الأرض الفاضية.",
      en: "Pick a seed from the tray, then tap an empty bed."
    }
  },
  {
    n: 2,
    name: { ar: "قمح دهبي", en: "Golden wheat" },
    start: { coins: 22, plots: 4, well: 1, scare: 0, day: 1 },
    days: 7, par: { three: 5, two: 7 },
    goal: { kind: "harvest", crop: "wheat", count: 3 },
    tip: {
      ar: "القمح بياخد ٣ أيام وبيعطش أقل من الطماطم، بس سعره أحسن.",
      en: "Wheat takes 3 days, drinks less than tomatoes, and sells for more."
    }
  },
  {
    n: 3,
    name: { ar: "فلوس في الجيب", en: "Coins in the pocket" },
    start: { coins: 26, plots: 4, well: 1, scare: 0, day: 1 },
    days: 7, par: { three: 5, two: 7 },
    goal: { kind: "coins", coins: 70 },
    tip: {
      ar: "الهدف هنا فلوس من الحصاد، مش عدد. الفول بيرجع فلوسه بسرعة.",
      en: "This goal counts harvest money, not crops. Beans pay back fastest."
    }
  },
  {
    n: 4,
    name: { ar: "وسّع شوية", en: "A little more land" },
    start: { coins: 16, plots: 3, well: 1, scare: 0, day: 1 },
    days: 8, par: { three: 5, two: 8 },
    goal: { kind: "harvest", count: 6 },
    tip: {
      ar: "الأرض هنا ٣ بس. من الدكان تقدر تشتري حتة زيادة بالفلوس اللي كسبتها.",
      en: "You start with 3 beds here. The shop sells more, paid from what you earn."
    }
  },
  {
    n: 5,
    name: { ar: "مفيش ولا نبتة تموت", en: "Nothing dies" },
    start: { coins: 26, plots: 4, well: 1, scare: 0, day: 1 },
    days: 8, par: { three: 6, two: 8 },
    goal: { kind: "harvest", count: 5, noLoss: true },
    tip: {
      ar: "اسقي قبل ما المية تخلص. النبتة العطشانة بتبطّأ، ولو سبتها بتموت.",
      en: "Water before the bar empties. A thirsty plant slows down, then dies."
    }
  },
  {
    n: 6,
    name: { ar: "القرعة", en: "The pumpkin" },
    start: { coins: 40, plots: 4, well: 1, scare: 0, day: 1 },
    days: 11, par: { three: 8, two: 11 },
    goal: { kind: "harvest", crop: "pumpkin", count: 2 },
    tip: {
      ar: "القرع ٤ أيام وبيعطش كتير، بس بيتباع بـ٧٦. لازم تروح له أكتر من مرة.",
      en: "Pumpkins take 4 days and drink a lot, but sell for 76. They need repeat visits."
    }
  },
  {
    n: 7,
    name: { ar: "الحر", en: "The heat" },
    start: { coins: 30, plots: 5, well: 1, scare: 0, day: 7 },
    days: 9, par: { three: 6, two: 9 },
    goal: { kind: "harvest", count: 8 },
    tip: {
      ar: "الصيف بينمو أسرع بس المية بتنشف أسرع. اسقي أكتر.",
      en: "Summer grows faster but the soil dries faster. Water more."
    }
  },
  {
    n: 8,
    name: { ar: "مية وفلوس", en: "Water and money" },
    start: { coins: 30, plots: 5, well: 1, scare: 0, day: 1 },
    days: 9, par: { three: 6, two: 9 },
    goal: { kind: "coins", coins: 130 },
    tip: {
      ar: "البئر الأقوى بيسقي أكتر في كل رشة، وممكن تشتريه من الدكان.",
      en: "A better well gives more water per pour, and the shop sells it."
    }
  },
  {
    n: 9,
    name: { ar: "الفزاعة", en: "The scarecrow" },
    start: { coins: 34, plots: 5, well: 1, scare: 0, day: 1 },
    days: 10, par: { three: 7, two: 10 },
    pest: 1.6,
    goal: { kind: "harvest", count: 8, noLoss: true },
    tip: {
      ar: "الآفات بتيجي أكتر هنا. دوس على النبتة اللي عليها حشرة تقتلها.",
      en: "Pests come thick here. Tap a plant with a bug on it to clear it."
    }
  },
  {
    n: 10,
    name: { ar: "الخريف", en: "Autumn" },
    start: { coins: 30, plots: 5, well: 1, scare: 0, day: 13 },
    days: 10, par: { three: 7, two: 10 },
    goal: { kind: "coins", coins: 200 },
    tip: {
      ar: "الخريف بيسقي نفسه أكتر وبيبيع أغلى شوية. وقت الحصاد الكبير.",
      en: "Autumn needs less water and pays a bit more. Time for a big harvest."
    }
  },
  {
    n: 11,
    name: { ar: "كل الحقول", en: "Every bed" },
    start: { coins: 40, plots: 6, well: 1, scare: 0, day: 1 },
    days: 11, par: { three: 8, two: 11 },
    goal: { kind: "harvest", count: 12 },
    tip: {
      ar: "١٢ حبة في ١١ يوم. لو الأرض كتير، لازم تلف عليها كلها.",
      en: "12 crops in 11 days. With more beds you have to keep walking them."
    }
  },
  {
    n: 12,
    name: { ar: "عين مفتوحة", en: "Eyes open" },
    start: { coins: 40, plots: 5, well: 1, scare: 1, day: 1 },
    days: 11, par: { three: 8, two: 11 },
    goal: { kind: "harvest", count: 10, noLoss: true },
    tip: {
      ar: "الفزاعة بتقلل الحشرات بس مش بتمنعها. عينك على المية.",
      en: "The scarecrow cuts pests, it does not stop them. Watch the water."
    }
  },
  {
    n: 13,
    name: { ar: "الشتا", en: "Winter" },
    start: { coins: 40, plots: 6, well: 1, scare: 0, day: 19 },
    days: 12, par: { three: 9, two: 12 },
    goal: { kind: "harvest", count: 10 },
    tip: {
      ar: "الشتا بينمو بطيء والمية بتقعد كتير. خد وقتك.",
      en: "Winter grows slowly and the soil holds water. Take your time."
    }
  },
  {
    n: 14,
    name: { ar: "تجارة", en: "Trade" },
    start: { coins: 40, plots: 6, well: 1, scare: 0, day: 1 },
    days: 12, par: { three: 8, two: 12 },
    goal: { kind: "coins", coins: 300 },
    tip: {
      ar: "٣٠٠ عملة. القرع هو اللي يجيب الرقم ده، بس محتاج أرض واسعة.",
      en: "300 coins. Pumpkins get you there, but you need the land for them."
    }
  },
  {
    n: 15,
    name: { ar: "قرع وقمح", en: "Pumpkin and wheat" },
    start: { coins: 50, plots: 6, well: 1, scare: 0, day: 1 },
    days: 13, par: { three: 10, two: 13 },
    goal: { kind: "crops", crops: [{ crop: "pumpkin", count: 4 }, { crop: "wheat", count: 6 }] },
    tip: {
      ar: "هدفين في نفس الوقت. وزّع الأرض بينهم بدل ما تعمل واحدة ورا التانية.",
      en: "Two goals at once. Split the beds instead of doing one after the other."
    }
  },
  {
    n: 16,
    name: { ar: "عين على كل حتة", en: "A watch on every bed" },
    start: { coins: 50, plots: 7, well: 2, scare: 0, day: 1 },
    days: 12, par: { three: 9, two: 12 },
    pest: 2,
    goal: { kind: "harvest", count: 12, noLoss: true },
    tip: {
      ar: "آفات مضاعفة و٧ حتت. الفزاعة من الدكان بتوفر عليك لفة.",
      en: "Double pests and seven beds. The scarecrow saves you a round."
    }
  },
  {
    n: 17,
    name: { ar: "الصبر", en: "Patience" },
    start: { coins: 50, plots: 6, well: 2, scare: 1, day: 1 },
    days: 14, par: { three: 10, two: 14 },
    goal: { kind: "harvest", crop: "pumpkin", count: 6 },
    tip: {
      ar: "٦ قرع = ٢٤ يوم نمو. لازم الحتت تشتغل كلها في نفس الوقت.",
      en: "Six pumpkins is 24 bed-days of growing. Every bed has to work at once."
    }
  },
  {
    n: 18,
    name: { ar: "الأرض كلها", en: "All the land" },
    start: { coins: 60, plots: 8, well: 2, scare: 1, day: 1 },
    days: 14, par: { three: 10, two: 14 },
    goal: { kind: "harvest", count: 18 },
    tip: {
      ar: "١٨ حبة. الفول أسرع، والطماطم أحسن مكسب في الوقت ده.",
      en: "18 crops. Beans are fastest, tomatoes earn best per day."
    }
  },
  {
    n: 19,
    name: { ar: "مية من غير هدر", en: "No water wasted" },
    start: { coins: 60, plots: 7, well: 2, scare: 1, day: 1 },
    days: 13, par: { three: 9, two: 13 },
    goal: { kind: "coins", coins: 350, noLoss: true },
    tip: {
      ar: "٣٥٠ عملة ومن غير ولا نبتة تموت. البئر التالت بيساعد هنا.",
      en: "350 coins and nothing dead. The third well level helps here."
    }
  },
  {
    n: 20,
    name: { ar: "الحصاد الكبير", en: "The big harvest" },
    start: { coins: 70, plots: 9, well: 2, scare: 1, day: 1 },
    days: 16, par: { three: 11, two: 16 },
    goal: { kind: "coins", coins: 500 },
    tip: {
      ar: "٥٠٠ عملة في ١٦ يوم. الأرض كلها، بئر قوي، وفزاعة.",
      en: "500 coins in 16 days. Every bed, a strong well, a scarecrow."
    }
  }
];
