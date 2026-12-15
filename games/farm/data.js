/* مزرعة (MAZRAA) — data: crops, animals, unlocks, market, strings.
   Every number the game balances on lives here. Times are minutes. */
window.FARM_DATA = (function () {

  var MIN = 60000;

  /* ---------- crops ---------- */
  /* grow: minutes to ripe · seed: coins · yield: units per harvest ·
     price: base sell price per unit · xp: experience per harvest · lvl: unlock */
  var CROPS = [
    { id: "wheat",     ar: "قمح",      en: "Wheat",     grow: 2,   seed: 8,   yield: 3, price: 6,  xp: 6,  lvl: 1, art: "wheat" },
    { id: "berseem",   ar: "برسيم",    en: "Clover",    grow: 3,   seed: 10,  yield: 4, price: 7,  xp: 7,  lvl: 1, art: "berseem" },
    { id: "tomato",    ar: "طماطم",    en: "Tomato",    grow: 6,   seed: 18,  yield: 4, price: 12, xp: 12, lvl: 2, art: "tomato" },
    { id: "cucumber",  ar: "خيار",     en: "Cucumber",  grow: 9,   seed: 24,  yield: 5, price: 10, xp: 14, lvl: 2, art: "cucumber" },
    { id: "onion",     ar: "بصل",      en: "Onion",     grow: 14,  seed: 30,  yield: 5, price: 14, xp: 18, lvl: 3, art: "onion" },
    { id: "potato",    ar: "بطاطس",    en: "Potato",    grow: 20,  seed: 40,  yield: 6, price: 15, xp: 22, lvl: 3, art: "potato" },
    { id: "pepper",    ar: "فلفل",     en: "Pepper",    grow: 30,  seed: 55,  yield: 6, price: 20, xp: 28, lvl: 4, art: "pepper" },
    { id: "eggplant",  ar: "باذنجان",  en: "Eggplant",  grow: 45,  seed: 70,  yield: 6, price: 26, xp: 34, lvl: 5, art: "eggplant" },
    { id: "corn",      ar: "ذرة",      en: "Corn",      grow: 60,  seed: 85,  yield: 6, price: 30, xp: 40, lvl: 5, art: "corn" },
    { id: "strawberry",ar: "فراولة",   en: "Strawberry",grow: 90,  seed: 110, yield: 7, price: 38, xp: 48, lvl: 6, art: "strawberry" },
    { id: "cotton",    ar: "قطن",      en: "Cotton",    grow: 150, seed: 150, yield: 8, price: 46, xp: 60, lvl: 7, art: "cotton" },
    { id: "melon",     ar: "بطيخ",     en: "Watermelon",grow: 240, seed: 200, yield: 8, price: 62, xp: 75, lvl: 8, art: "melon" }
  ];

  /* ---------- animals ---------- */
  /* cycle: minutes per product · hunger: minutes a feed lasts ·
     fodder: crop id · qty: units per feed · item/price: what it makes */
  var ANIMALS = [
    { id: "chicken", ar: "دجاجة",  en: "Hen",   cost: 180, lvl: 1, cycle: 8,  hunger: 26, fodder: "wheat",   qty: 1, item: "egg",   price: 20, xp: 9 },
    { id: "cow",     ar: "بقرة",   en: "Cow",   cost: 750, lvl: 3, cycle: 25, hunger: 75, fodder: "berseem", qty: 3, item: "milk",  price: 62, xp: 22 },
    { id: "duck",    ar: "بطة",    en: "Duck",  cost: 420, lvl: 5, cycle: 14, hunger: 45, fodder: "corn",    qty: 2, item: "degg",  price: 34, xp: 15 },
    { id: "buffalo", ar: "جاموسة", en: "Buffalo",cost: 1400, lvl: 7, cycle: 35, hunger: 100, fodder: "berseem", qty: 4, item: "cream", price: 96, xp: 34 }
  ];

  /* animal products behave like crops in the barn and the market */
  var PRODUCTS = [
    { id: "egg",   ar: "بيض",        en: "Eggs",       price: 20,  art: "egg" },
    { id: "milk",  ar: "لبن",        en: "Milk",       price: 62,  art: "milk" },
    { id: "degg",  ar: "بيض بلدي",   en: "Duck eggs",  price: 34,  art: "degg" },
    { id: "cream", ar: "قشطة",       en: "Cream",      price: 96,  art: "cream" }
  ];

  /* ---------- land & barn ---------- */
  var PLOTS = 20;
  var START_PLOTS = 6;
  /* cost of opening plot index i (0-based); first six are free */
  var LAND_COST = [0, 0, 0, 0, 0, 0, 260, 380, 520, 700, 900, 1150, 1450, 1800, 2200, 2700, 3300, 4000, 4800, 5700];
  var LAND_LVL  = [1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8];

  var BARN = [
    { cap: 60,  cost: 0 },
    { cap: 120, cost: 300 },
    { cap: 220, cost: 700 },
    { cap: 400, cost: 1500 },
    { cap: 700, cost: 3000 },
    { cap: 1100, cost: 5200 }
  ];

  /* ---------- levels ---------- */
  var XP_STEPS = [0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2450, 3250, 4250, 5500, 7000, 8800, 11000];

  /* ---------- economy tuning ---------- */
  var TUNE = {
    waterShare: 0.55,        // a full watering can covers this share of the grow time
    minWater: 3 * MIN,       // never less than three minutes of moisture
    minWither: 45 * MIN,     // a crop survives this long dry before it dies
    witherFactor: 2.2,       // or this many grow times, whichever is longer
    seedSell: 0.35,          // share of the seed price back when a growing crop is pulled
    orderCount: 3,
    orderBonus: 1.55,        // order pays this share of base value, plus flat coins
    orderFlat: 25,
    marketSwing: 0.22,       // daily price moves within ±22%
    maxAnimals: 12
  };

  /* ---------- strings ---------- */
  var STR = {
    ar: {
      tagline: "مزرعتك بتكبر",
      tabField: "الحقل", tabAnimals: "الحيوانات", tabBarn: "المخزن", tabMarket: "السوق", tabShop: "الدكان",
      coins: "جنيه", level: "مستوى", barn: "المخزن",
      day: "يوم", ready: "جاهز", empty: "فاضي", locked: "مقفول",
      plant: "ازرع", water: "اسقي", harvest: "احصد", pull: "اقتلع", feed: "علّف", collect: "اجمع",
      thirsty: "عطشان", ripe: "ناضج", dead: "مات", growing: "بينمو",
      pickSeed: "اختار بذرة", noCoins: "الفلوس مش كفاية",
      barnFull: "المخزن مليان", sell: "بيع", sellAll: "بيع الكل", price: "سعر النهاردة",
      buy: "اشتري", owned: "معاك", unlockAt: "بيفتح في مستوى", needLevel: "محتاج مستوى",
      land: "أرض", barnUp: "توسيع المخزن", animalsUp: "حيوانات",
      orders: "طلبات السوق", deliver: "سلّم", noOrders: "مفيش طلبات دلوقتي",
      welcome: "رجعت!", welcomeBody: "المزرعة كانت شغالة وانت بعيد.",
      grew: "محاصيل نضجت", dry: "محتاجة سقي", died: "محاصيل ماتت", products: "منتجات جاهزة",
      ok: "تمام", reset: "ابدأ من الأول", resetAsk: "ده هيمسح المزرعة كلها. متأكد؟",
      help: "طريقة اللعب", close: "قفل", next: "يلا بينا",
      bought: "تم", notEnough: "الفلوس مش كفاية", noFodder: "محتاج علف في المخزن",
      sold: "اتباع", earned: "كسبت", xp: "خبرة", levelUp: "مستوى جديد!",
      plotEmpty: "دوس على أرض فاضية عشان تزرع", tapRipe: "دوس على المحصول عشان تحصده",
      introTitle: "مزرعتك", intro1: "ازرع بذرة، اسقيها، واستنى المحصول ينضج.",
      intro2: "المحاصيل بتعطش. لو سيبتها ناشفة كتير بتموت.",
      intro3: "احصد، خزّن، وبيع في السوق. الحيوانات بتاكل من محصولك وبتديك بيض ولبن.",
      intro4: "فلوسك وخبرتك بيفتحوا محاصيل وحيوانات وأرض أكتر.",
      marketToday: "أسعار النهاردة", up: "غالي", down: "رخاص", flat: "ثابت",
      hunger: "جوعان", producing: "بينتج", fed: "شبعان",
      noAnimals: "مفيش حيوانات لسه. هات أول دجاجة من الدكان.",
      statPlots: "أرض", statHarvest: "حصاد", statEarned: "مكسب",
      backToField: "الحقل", hours: "س", minutes: "د", seconds: "ث",
      autoSave: "بيتحفظ لوحده", offline: "وانت بعيد", barnEmpty: "المخزن فاضي",
      pullAsk: "هتخسر البذرة. تقتلع؟", yes: "اقتلع", no: "سيبها",
      waterAll: "اسقي الكل", harvestAll: "احصد الكل", collected: "لمّيت",
      plotN: "أرض", addPlot: "أرض جديدة", expand: "وسّع",
      inBarn: "في المخزن", seedPrice: "البذرة", revenue: "بيرجّع", perfect: "محصول ممتاز",
      clock: "باقي", total: "الإجمالي", item: "",
      every: "كل", addAnimal: "حيوان جديد", reward: "المكافأة", short: "ناقص", barnWorth: "قيمة المخزن", barnTap: "دوس على أي حاجة عشان تبيعها",
      have: "عندك", of: "من", shortOf: "ناقصك", egp: "ج"
    },
    en: {
      tagline: "Your farm grows",
      tabField: "Field", tabAnimals: "Animals", tabBarn: "Barn", tabMarket: "Market", tabShop: "Shop",
      coins: "EGP", level: "Level", barn: "Barn",
      day: "Day", ready: "Ready", empty: "Empty", locked: "Locked",
      plant: "Plant", water: "Water", harvest: "Harvest", pull: "Pull", feed: "Feed", collect: "Collect",
      thirsty: "Thirsty", ripe: "Ripe", dead: "Dead", growing: "Growing",
      pickSeed: "Pick a seed", noCoins: "Not enough coins",
      barnFull: "Barn is full", sell: "Sell", sellAll: "Sell all", price: "Today's price",
      buy: "Buy", owned: "Owned", unlockAt: "Unlocks at level", needLevel: "Needs level",
      land: "Land", barnUp: "Bigger barn", animalsUp: "Animals",
      orders: "Market orders", deliver: "Deliver", noOrders: "No orders right now",
      welcome: "Welcome back", welcomeBody: "The farm kept running while you were away.",
      grew: "crops ripened", dry: "need water", died: "crops died", products: "products ready",
      ok: "OK", reset: "Start over", resetAsk: "This clears the whole farm. Sure?",
      help: "How to play", close: "Close", next: "Let's go",
      bought: "Done", notEnough: "Not enough coins", noFodder: "No fodder in the barn",
      sold: "Sold", earned: "Earned", xp: "XP", levelUp: "New level!",
      plotEmpty: "Tap empty soil to plant", tapRipe: "Tap a ripe crop to harvest",
      introTitle: "Your farm", intro1: "Plant a seed, water it, wait for it to ripen.",
      intro2: "Crops get thirsty. Leave them dry too long and they die.",
      intro3: "Harvest, store, and sell at the market. Animals eat your crops and give eggs and milk.",
      intro4: "Coins and XP unlock more crops, animals and land.",
      marketToday: "Today's prices", up: "High", down: "Low", flat: "Steady",
      hunger: "Hungry", producing: "Working", fed: "Fed",
      noAnimals: "No animals yet. Get your first hen in the shop.",
      statPlots: "Land", statHarvest: "Harvests", statEarned: "Earned",
      backToField: "Field", hours: "h", minutes: "m", seconds: "s",
      autoSave: "Saves itself", offline: "away", barnEmpty: "Barn is empty",
      pullAsk: "You lose the seed. Pull it?", yes: "Pull it", no: "Keep it",
      waterAll: "Water all", harvestAll: "Harvest all", collected: "Collected",
      plotN: "Plot", addPlot: "New plot", expand: "Expand",
      inBarn: "in barn", seedPrice: "Seed", revenue: "Returns", perfect: "Perfect crop",
      clock: "Left", total: "Total", item: "",
      every: "every", addAnimal: "New animal", reward: "Reward", short: "short", barnWorth: "Barn value", barnTap: "Tap anything to sell it",
      have: "you have", of: "of", shortOf: "short", egp: "E"
    }
  };

  /* ---------- helpers over the tables ---------- */
  var byId = {};
  CROPS.forEach(function (c) { byId[c.id] = c; });
  PRODUCTS.forEach(function (p) { byId[p.id] = p; });
  var animalsById = {};
  ANIMALS.forEach(function (a) { animalsById[a.id] = a; });

  function itemName(id, lang) {
    var it = byId[id];
    return it ? (it[lang] || it.ar) : id;
  }
  function itemBase(id) {
    var it = byId[id];
    return it ? it.price : 0;
  }
  function crop(id) { return byId[id]; }

  function levelFor(xp) {
    var lvl = 1;
    for (var i = 0; i < XP_STEPS.length; i++) if (xp >= XP_STEPS[i]) lvl = i + 1;
    return lvl;
  }
  function xpFloor(lvl) { return XP_STEPS[Math.min(lvl - 1, XP_STEPS.length - 1)] || 0; }
  function xpCeil(lvl) { return XP_STEPS[Math.min(lvl, XP_STEPS.length - 1)] || xpFloor(lvl) + 1; }
  function maxLevel() { return XP_STEPS.length; }

  /* stable hash so the market and the orders look the same after a reload */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h / 4294967295;
  }

  function marketFactor(itemId, day) {
    var r = hash(itemId + "|" + day);
    return 1 + (r * 2 - 1) * TUNE.marketSwing;
  }
  function priceOn(itemId, day) {
    var base = itemBase(itemId);
    var p = base * marketFactor(itemId, day);
    return Math.max(1, Math.round(p));
  }

  /* an order asks for two or three things the player can actually make */
  function makeOrder(seed, day, level) {
    var pool = CROPS.filter(function (c) { return c.lvl <= level; }).map(function (c) { return c.id; });
    PRODUCTS.forEach(function (p) {
      var owner = ANIMALS.filter(function (a) { return a.item === p.id; })[0];
      if (owner && owner.lvl <= level) pool.push(p.id);
    });
    var rnd = function (n) { return Math.floor(hash(seed + "|" + n) * 1000) / 1000; };
    var wantN = 2 + (rnd(1) > 0.55 ? 1 : 0);
    var wants = [], used = {};
    for (var i = 0; i < wantN; i++) {
      var k = Math.floor(rnd(10 + i) * pool.length) % pool.length;
      var id = pool[k];
      if (used[id]) { continue; }
      used[id] = 1;
      var base = itemBase(id);
      var n = Math.max(1, Math.round((30 + rnd(20 + i) * 40) / base));
      wants.push({ item: id, n: n });
    }
    if (!wants.length) wants.push({ item: "wheat", n: 4 });
    var value = 0;
    wants.forEach(function (w) { value += itemBase(w.item) * w.n; });
    return {
      id: seed,
      wants: wants,
      coins: Math.round(value * TUNE.orderBonus + TUNE.orderFlat),
      xp: Math.round(value * 0.35) + 8
    };
  }

  return {
    MIN: MIN,
    CROPS: CROPS, ANIMALS: ANIMALS, PRODUCTS: PRODUCTS,
    PLOTS: PLOTS, START_PLOTS: START_PLOTS, LAND_COST: LAND_COST, LAND_LVL: LAND_LVL,
    BARN: BARN, XP_STEPS: XP_STEPS, TUNE: TUNE, STR: STR,
    crop: crop, itemName: itemName, itemBase: itemBase,
    levelFor: levelFor, xpFloor: xpFloor, xpCeil: xpCeil, maxLevel: maxLevel,
    hash: hash, priceOn: priceOn, makeOrder: makeOrder,
    animal: function (id) { return animalsById[id]; }
  };
})();
