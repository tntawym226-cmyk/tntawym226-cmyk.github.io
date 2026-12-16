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
  var LAND_COST = [0, 0, 0, 0, 0, 0, 220, 300, 400, 520, 660, 820, 1000, 1250, 1550, 1900, 2300, 2800, 3400, 4100];
  var LAND_LVL  = [1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8];

  /* Extra storage unlocks halfway through the main mission chain. */
  var SILO = { step: 400, base: 3500, growth: 1.55 };
  function siloCost(level) { return Math.round(SILO.base * Math.pow(SILO.growth, Math.max(0, level)) / 10) * 10; }
  function siloCap(level) { return Math.max(0, level) * SILO.step; }

  var BARN = [
    { cap: 60,  cost: 0 },
    { cap: 120, cost: 300 },
    { cap: 220, cost: 700 },
    { cap: 400, cost: 1500 },
    { cap: 700, cost: 3000 },
    { cap: 1100, cost: 3500 }
  ];

  /* ---------- levels ---------- */
  var XP_STEPS = [0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2450, 3250, 4250, 5500, 7000, 8800, 11000];

  /* ---------- economy tuning ---------- */
  var TUNE = {
    waterShare: 0.55,        // a full watering can covers this share of the grow time
    minWater: 1 * MIN,       // a floor, so a very short crop still gets a real drink
    minWither: 45 * MIN,     // a crop survives this long dry before it dies
    witherFactor: 2.2,       // or this many grow times, whichever is longer
    seedSell: 0.35,          // share of the seed price back when a growing crop is pulled
    orderCount: 3,
    awayMin: 20 * 1000,
    awayDryRate: 0.5,
    visitBase: 30,
    visitStep: 10,
    visitCap: 7,
    orderBonus: 1.55,        // order pays this share of base value, plus flat coins
    orderFlat: 25,
    marketSwing: 0.22,       // daily price moves within ±22%
    maxAnimals: 12,
    bigOrder: 120            // mission 29 asks for an order worth at least this
  };

  /* ---------- strings ---------- */
  var STR = {
    ar: {
      farmyard: "الحوش", pasture: "مرعى", farmField: "أرض الزرع", farmGate: "باب الحظيرة",
      resting: "بيرعى", walking: "بيتمشّى", headingHome: "راجع الحظيرة", slowing: "جعان شوية",
      daily: "يوميات المزرعة", visit: "حضور النهاردة", claim: "خد المكافأة", visitStreak: "التتابع",
      dailyHarvest: "احصد أرض", dailyWater: "اسقي أرض", dailySell: "بيع من المخزن",
      refreshIn: "تتجدد بعد", express: "سريع", orderExpired: "الطلب اتغيّر. شوف اللوحة الجديدة",
      awayTitle: "وانت غايب", awayTime: "مدة الغياب", awayQuiet: "مفيش محصول أو منتج جديد جهز.", newOrders: "طلبات جديدة",
      nowHungry: "حيوانات جعانة", actionUnavailable: "الحركة دي مش متاحة دلوقتي", maxed: "وصلت للحد الأقصى",

      tagline: "مزرعتك بتكبر",
      tabField: "الحقل", tabAnimals: "الحيوانات", tabBarn: "المخزن", tabMarket: "السوق", tabShop: "الدكان",
      coins: "جنيه", level: "مستوى", barn: "المخزن",
      day: "يوم", ready: "جاهز", empty: "فاضي", locked: "مقفول",
      plant: "ازرع", water: "اسقي", harvest: "احصد", pull: "اقتلع", feed: "علّف", collect: "اجمع",
      thirsty: "عطشان", ripe: "ناضج", dead: "مات", growing: "بينمو",
      pickSeed: "اختار بذرة", noCoins: "الفلوس مش كفاية",
      barnFull: "المخزن مليان", sell: "بيع", sellAll: "بيع الكل", price: "سعر النهاردة",
      buy: "اشتري", owned: "معاك", unlockAt: "بيفتح في مستوى", needLevel: "محتاج مستوى",
      land: "أرض", barnUp: "توسيع المخزن", silo: "الصومعة", siloNeed: "بتفتح لما تخلّص نص المهمات", animalsUp: "حيوانات",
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
      hunger: "جعان", producing: "بينتج", fed: "شبعان",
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
      have: "عندك", of: "من", shortOf: "ناقصك", egp: "ج",
      quests: "المهمات", questDone: "مهمة خلصت", questAllDone: "خلصت المهمات",
      done: "تم", dying: "هيموت", dyingHint: "محصول بيموت · اسقيه", rescue: "انقذته", questsDone: "مهام خلصت", rescueAct: "اسقي محصول بيموت", missionsN: "مهمة", winTitle: "خلصت المهمات", winBody: "كل المهمات خلصت. المزرعة بقت كبيرة.",
      settings: "الإعدادات", sound: "الصوت", language: "اللغة", clearData: "مسح التقدم", onWord: "شغال", offWord: "مقفول",
      backup: "كود النسخة", restore: "استرجاع نسخة", copy: "انسخ", copied: "اتنسخ", restoreNow: "استرجع", restoreBad: "الكود مش مقروء", restoreOk: "المزرعة رجعت", restoreHint: "الصق الكود هنا", backupHint: "الكود ده فيه مزرعتك كلها. احفظه في مكان آمن، ولو مسحت بيانات المتصفح ارجعه من هنا."
    },
    en: {
      farmyard: "Farmyard", pasture: "Pasture", farmField: "Crop field", farmGate: "Barn door",
      resting: "Grazing", walking: "Walking", headingHome: "Heading to the barn", slowing: "Getting hungry",
      daily: "Farm journal", visit: "Today's visit", claim: "Claim reward", visitStreak: "Streak",
      dailyHarvest: "Harvest plots", dailyWater: "Water plots", dailySell: "Sell from the barn",
      refreshIn: "Refreshes in", express: "Express", orderExpired: "This order changed. Check the new board",
      awayTitle: "While you were away", awayTime: "Time away", awayQuiet: "Nothing else is ready yet.", newOrders: "New orders",
      nowHungry: "Animals got hungry", actionUnavailable: "This action is not available now", maxed: "You reached the limit",

      tagline: "Your farm grows",
      tabField: "Field", tabAnimals: "Animals", tabBarn: "Barn", tabMarket: "Market", tabShop: "Shop",
      coins: "EGP", level: "Level", barn: "Barn",
      day: "Day", ready: "Ready", empty: "Empty", locked: "Locked",
      plant: "Plant", water: "Water", harvest: "Harvest", pull: "Pull", feed: "Feed", collect: "Collect",
      thirsty: "Thirsty", ripe: "Ripe", dead: "Dead", growing: "Growing",
      pickSeed: "Pick a seed", noCoins: "Not enough coins",
      barnFull: "Barn is full", sell: "Sell", sellAll: "Sell all", price: "Today's price",
      buy: "Buy", owned: "Owned", unlockAt: "Unlocks at level", needLevel: "Needs level",
      land: "Land", barnUp: "Bigger barn", silo: "The silo", siloNeed: "Unlocks halfway through the missions", animalsUp: "Animals",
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
      have: "you have", of: "of", shortOf: "short", egp: "E",
      quests: "Missions", questDone: "Mission done", questAllDone: "All missions done",
      done: "Done", dying: "Dying", dyingHint: "A crop is dying · water it", rescue: "Saved it", questsDone: "missions done", rescueAct: "Water the dying crop", missionsN: "missions", winTitle: "All missions done", winBody: "Every mission is done. The farm is big now.",
      settings: "Settings", sound: "Sound", language: "Language", clearData: "Clear progress", onWord: "On", offWord: "Off",
      backup: "Backup code", restore: "Restore a code", copy: "Copy", copied: "Copied", restoreNow: "Restore", restoreBad: "That code cannot be read", restoreOk: "The farm is back", restoreHint: "Paste the code here", backupHint: "This code holds the whole farm. Keep it somewhere safe; if browser data is ever cleared, restore it here."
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

  /* Each order fits one crop rotation. The express slot always stocks wheat. */
  function makeOrder(seed, day, farm, express, large) {
    var land = landOwned(farm);
    var wheat = crop("wheat");
    var pool = CROPS.filter(function (c) { return c.lvl <= farm.level && land > 0; });
    pool.sort(function (a, b) { return hash(seed + a.id + day) - hash(seed + b.id + day); });
    var wants = [], remaining = land;
    if (express) {
      wants.push({ item: wheat.id, n: Math.min(6, wheat.yield * land) });
    } else {
      if (large) {
        pool = pool.filter(function (c) { return c.grow <= 30; });
        pool.sort(function (a, b) { return b.yield * b.price - a.yield * a.price; });
      }
      pool.slice(0, Math.min(2, land)).forEach(function (c, i) {
        var plots = Math.min(remaining, Math.max(1, Math.floor(land / (large && !i ? 2 : 3))));
        if (!plots) return;
        remaining -= plots;
        var qty = large && !i ? Math.ceil((TUNE.bigOrder - TUNE.orderFlat) / (TUNE.orderBonus * c.price)) : Math.ceil(30 / c.price);
        wants.push({ item: c.id, n: Math.max(1, Math.min(c.yield * plots, qty)) });
      });
      if (!large) {
        var product = PRODUCTS.filter(function (p) {
          return farm.barn[p.id] > 0 && farm.animals.some(function (a) { return animalsById[a.type].item === p.id; });
        })[0];
        if (product && hash(seed + "product") > 0.65 && wants.length) wants[wants.length - 1] = { item: product.id, n: 1 };
      }
    }
    var value = wants.reduce(function (n, w) { return n + itemBase(w.item) * w.n; }, 0);
    return { id: seed, express: !!express, large: !!large, wants: wants,
      coins: Math.round(value * TUNE.orderBonus + TUNE.orderFlat), xp: Math.round(value * 0.35) + 8 };
  }

  var DAILY = [
    { key: "harvests", text: "dailyHarvest", goal: 3, coins: 22, xp: 12 },
    { key: "watered", text: "dailyWater", goal: 3, coins: 16, xp: 8 },
    { key: "sold", text: "dailySell", goal: 6, coins: 26, xp: 14 }
  ];

  /* ---------- missions ----------
     A mission only watches the farm: it never gates planting, selling or buying.
     prog() reads straight off the save, so anything the player already did before
     the mission unlocked closes at once instead of being asked for again. */
  function statOf(o, k) { return (o && +o[k]) || 0; }
  function landOwned(S) { var n = 0; (S.plots || []).forEach(function (p) { if (p && p.u) n++; }); return n; }
  function landPlanted(S) { var n = 0; (S.plots || []).forEach(function (p) { if (p && p.u && p.crop && !p.dead) n++; }); return n; }
  function hasAnimal(S, type) { return (S.animals || []).some(function (a) { return a && a.type === type; }); }
  function fedAnimal(S, type) {
    if (statOf(S.stats && S.stats.fed, type)) return 1;
    return (S.animals || []).some(function (a) { return a && a.type === type && a.hunger > 0; }) ? 1 : 0;
  }
  function harvested(S, item) { return statOf(S.stats && S.stats.harvestByCrop, item) + statOf(S.barn, item); }
  function handedOver(S, item) { return statOf(S.stats && S.stats.handed, item); }
  function animalCount(S) { return (S.animals || []).length; }
  function cropKinds(S) { return Object.keys((S.stats && S.stats.harvestByCrop) || {}).length; }
  function animalKinds(S) {
    var seen = {}, n = 0;
    (S.animals || []).forEach(function (a) { if (a && a.type && !seen[a.type]) { seen[a.type] = 1; n++; } });
    return n;
  }

  /* every mission carries the chapter it belongs to, so the list can be grouped */
  var GROUPS = [
    { id: "field", ar: "الحقل", en: "Field" },
    { id: "market", ar: "السوق", en: "Market" },
    { id: "animals", ar: "المخزن والحيوانات", en: "Barn and animals" },
    { id: "time", ar: "الوقت", en: "Time" }
  ];

  var QUESTS = [
    { id: "q01", group: "field", ar: "أول حصاد", en: "First harvest", goalAr: "ازرع قمح واحصده", goalEn: "Plant wheat and harvest it", coins: 15, xp: 12,
      prog: function (S) { return [Math.min(1, harvested(S, "wheat")), 1]; } },
    { id: "q02", group: "field", ar: "المية", en: "Water", goalAr: "اسقي محصول", goalEn: "Water a crop", coins: 10, xp: 10,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "watered")), 1]; } },
    { id: "q03", group: "market", ar: "السوق", en: "Market", goalAr: "بيع ٣ وحدات", goalEn: "Sell 3 units", coins: 15, xp: 14,
      prog: function (S) { return [Math.min(3, statOf(S.stats, "sold")), 3]; } },
    { id: "q04", group: "market", ar: "أول جنيه", en: "First pound", goalAr: "اكسب ٥٠ من البيع", goalEn: "Earn 50 from selling", coins: 20, xp: 16,
      prog: function (S) { return [Math.min(50, statOf(S.stats, "earned")), 50]; } },
    { id: "q05", group: "animals", ar: "حيوان", en: "Animals", goalAr: "هات دجاجة وعلّفها", goalEn: "Get a hen and feed it", coins: 25, xp: 20,
      prog: function (S) { return [(hasAnimal(S, "chicken") ? 1 : 0) + fedAnimal(S, "chicken"), 2]; } },
    { id: "q06", group: "market", ar: "الطلب", en: "Orders", goalAr: "سلّم طلب كامل", goalEn: "Deliver a full order", coins: 30, xp: 24,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "orders")), 1]; } },
    { id: "q07", group: "field", ar: "الأرض", en: "Land", goalAr: "افتح حقل جديد", goalEn: "Open a new plot", coins: 40, xp: 30,
      prog: function (S) { return [Math.min(1, Math.max(0, landOwned(S) - START_PLOTS)), 1]; } },
    { id: "q08", group: "animals", ar: "المخزن", en: "Barn", goalAr: "طوّر المخزن", goalEn: "Upgrade the barn", coins: 35, xp: 26,
      prog: function (S) { return [Math.min(1, statOf(S, "barnIdx")), 1]; } },
    { id: "q09", group: "field", ar: "نوعين", en: "Two kinds", goalAr: "حصادين في يوم", goalEn: "Two harvests in one day", coins: 30, xp: 28,
      prog: function (S) { return [Math.min(2, ((S.stats && S.stats.dayCrops) || []).length), 2]; } },
    { id: "q10", group: "market", ar: "وقت البيع", en: "Sell high", goalAr: "بيع في يوم غالي", goalEn: "Sell on a high day", coins: 35, xp: 30,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "soldHigh")), 1]; } },
    { id: "q11", group: "field", ar: "خمسة مع بعض", en: "Five at once", goalAr: "ازرع ٥ حقول", goalEn: "Five plots planted", coins: 40, xp: 34,
      prog: function (S) { return [Math.min(5, landPlanted(S)), 5]; } },
    { id: "q12", group: "animals", ar: "البقرة", en: "The cow", goalAr: "بقرة ولبن", goalEn: "Cow and milk", coins: 50, xp: 40,
      prog: function (S) { return [(hasAnimal(S, "cow") ? 1 : 0) + (handedOver(S, "milk") ? 1 : 0), 2]; } },
    { id: "q13", group: "field", ar: "الإنقاذ", en: "The rescue", goalAr: "اسقي محصول بيموت", goalEn: "Water a dying crop", coins: 40, xp: 36,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "rescued")), 1]; } },
    { id: "q14", group: "market", ar: "طلبين", en: "Two orders", goalAr: "طلبين في يوم", goalEn: "Two orders in one day", coins: 45, xp: 40,
      prog: function (S) { return [Math.min(2, Math.max(statOf(S.stats, "dayOrders"), statOf(S.stats, "bestDayOrders"))), 2]; } },
    { id: "q15", group: "market", ar: "ألف", en: "A thousand", goalAr: "اجمع ١٠٠٠ جنيه", goalEn: "Hold 1000 coins", coins: 60, xp: 50,
      prog: function (S) { return [Math.min(1000, Math.max(statOf(S.stats, "peakCoins"), statOf(S, "coins"))), 1000]; } },
    { id: "q16", group: "animals", ar: "البطة", en: "The duck", goalAr: "هات بطة", goalEn: "Get a duck", coins: 50, xp: 44,
      prog: function (S) { return [hasAnimal(S, "duck") ? 1 : 0, 1]; } },
    { id: "q17", group: "field", ar: "الطويل", en: "The long one", goalAr: "احصد محصول طويل", goalEn: "Harvest a long crop", coins: 55, xp: 50,
      prog: function (S) { var n = 0; CROPS.forEach(function (c) { if (c.grow >= 45 && harvested(S, c.id) > 0) n = 1; }); return [n, 1]; } },
    { id: "q18", group: "animals", ar: "الجاموسة", en: "The buffalo", goalAr: "جاموسة وقشطة", goalEn: "Buffalo and cream", coins: 65, xp: 56,
      prog: function (S) { return [(hasAnimal(S, "buffalo") ? 1 : 0) + (handedOver(S, "cream") ? 1 : 0), 2]; } },
    { id: "q19", group: "field", ar: "يوم نضيف", en: "A clean day", goalAr: "املا كل الأرض", goalEn: "Fill all your land", coins: 70, xp: 60,
      prog: function (S) { if (statOf(S.stats, "cleanDay")) return [1, 1]; var owned = landOwned(S); return [owned > 0 && landPlanted(S) === owned ? 1 : 0, 1]; } },
    { id: "q20", group: "field", ar: "المزرعة الكبيرة", en: "Big farm", goalAr: "كل الأرض و٤ حيوانات", goalEn: "All land and 4 animals", coins: 80, xp: 70,
      prog: function (S) { return [(landOwned(S) >= PLOTS ? 1 : 0) + (animalCount(S) >= 4 ? 1 : 0), 2]; } },
    { id: "q21", group: "field", ar: "محصول ممتاز", en: "Perfect crop", goalAr: "احصد محصول ممتاز", goalEn: "Harvest a perfect crop", coins: 60, xp: 45,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "perfect")), 1]; } },
    { id: "q22", group: "field", ar: "ستة أنواع", en: "Six kinds", goalAr: "احصد ٦ أنواع", goalEn: "Harvest six kinds", coins: 65, xp: 50,
      prog: function (S) { return [Math.min(6, cropKinds(S)), 6]; } },
    { id: "q23", group: "field", ar: "عشرين حصدة", en: "Twenty harvests", goalAr: "٢٠ حصدة", goalEn: "20 harvests", coins: 55, xp: 48,
      prog: function (S) { return [Math.min(20, statOf(S.stats, "harvests")), 20]; } },
    { id: "q24", group: "field", ar: "بلا خسارة", en: "No losses", goalAr: "١٠ حصدات من غير موت", goalEn: "10 harvests, no deaths", coins: 70, xp: 55,
      prog: function (S) { return [Math.min(10, statOf(S.stats, "streak")), 10]; } },
    { id: "q25", group: "field", ar: "اتناشر حقل", en: "Twelve plots", goalAr: "امتلك ١٢ حقل", goalEn: "Own 12 plots", coins: 65, xp: 52,
      prog: function (S) { return [Math.min(12, landOwned(S)), 12]; } },
    { id: "q26", group: "field", ar: "حقل كامل", en: "Full field", goalAr: "ازرع ١٠ حقول", goalEn: "Plant 10 plots at once", coins: 70, xp: 56,
      prog: function (S) { return [Math.min(10, landPlanted(S)), 10]; } },
    { id: "q27", group: "market", ar: "مية وحدة", en: "A hundred", goalAr: "بيع ١٠٠ وحدة", goalEn: "Sell 100 units", coins: 75, xp: 58,
      prog: function (S) { return [Math.min(100, statOf(S.stats, "sold")), 100]; } },
    { id: "q28", group: "market", ar: "سوق عالي", en: "High market", goalAr: "بيع ١٠ في يوم غالي", goalEn: "Sell 10 on a high day", coins: 60, xp: 50,
      prog: function (S) { return [Math.min(10, statOf(S.stats, "soldHighQty")), 10]; } },
    { id: "q29", group: "market", ar: "طلب غالي", en: "Big order", goalAr: "سلّم طلب بـ١٢٠", goalEn: "Deliver a 120 coin order", coins: 80, xp: 62,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "bigOrder")), 1]; } },
    { id: "q30", group: "market", ar: "ثلاثة طلبات", en: "Three orders", goalAr: "٣ طلبات في يوم", goalEn: "Three orders in one day", coins: 75, xp: 60,
      prog: function (S) { return [Math.min(3, Math.max(statOf(S.stats, "dayOrders"), statOf(S.stats, "bestDayOrders"))), 3]; } },
    { id: "q31", group: "market", ar: "خمس آلاف", en: "Five thousand", goalAr: "اجمع ٥٠٠٠ جنيه", goalEn: "Hold 5000 coins", coins: 90, xp: 70,
      prog: function (S) { return [Math.min(5000, Math.max(statOf(S.stats, "peakCoins"), statOf(S, "coins"))), 5000]; } },
    { id: "q32", group: "market", ar: "بيع الكل", en: "Sell it all", goalAr: "بيع ١٠ وحدات مرة واحدة", goalEn: "Sell 10 units at once", coins: 55, xp: 45,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "sellAllOnce")), 1]; } },
    { id: "q33", group: "animals", ar: "مخزن كبير", en: "Big barn", goalAr: "طوّر المخزن ٣ مرات", goalEn: "Upgrade the barn 3 times", coins: 70, xp: 55,
      prog: function (S) { return [Math.min(3, statOf(S, "barnIdx")), 3]; } },
    { id: "q34", group: "animals", ar: "مخزن مليان", en: "Full barn", goalAr: "املا المخزن من غير الصومعة", goalEn: "Fill the barn, not the silo", coins: 60, xp: 52,
      prog: function (S) {
        var cap = BARN[S.barnIdx].cap;
        var used = Object.keys(S.barn).reduce(function (n, k) { return n + S.barn[k]; }, 0);
        return [S.stats.barnFull ? cap : Math.min(cap, used), cap];
      } },
    { id: "q35", group: "animals", ar: "أربعة أنواع", en: "Four animals", goalAr: "امتلك الأربعة", goalEn: "Own all four animals", coins: 85, xp: 68,
      prog: function (S) { return [Math.min(4, animalKinds(S)), 4]; } },
    { id: "q36", group: "animals", ar: "ست حيوانات", en: "Six animals", goalAr: "٦ حيوانات", goalEn: "Six animals", coins: 75, xp: 60,
      prog: function (S) { return [Math.min(6, animalCount(S)), 6]; } },
    { id: "q37", group: "animals", ar: "عشرين بيضة", en: "Twenty eggs", goalAr: "اجمع ٢٠ بيضة", goalEn: "Collect 20 eggs", coins: 65, xp: 55,
      prog: function (S) { return [Math.min(20, statOf(S.stats && S.stats.collected, "egg")), 20]; } },
    { id: "q38", group: "animals", ar: "عشرة لبن", en: "Ten milk", goalAr: "اجمع ١٠ لبن", goalEn: "Collect 10 milk", coins: 70, xp: 58,
      prog: function (S) { return [Math.min(10, statOf(S.stats && S.stats.collected, "milk")), 10]; } },
    { id: "q39", group: "time", ar: "رجعت", en: "You are back", goalAr: "اقطف محصول كمل وانت بعيد", goalEn: "Harvest what grew while away", coins: 60, xp: 50,
      prog: function (S) { return [Math.min(1, statOf(S.stats, "awayHarvest")), 1]; } },
    { id: "q40", group: "time", ar: "خمسين حصدة", en: "Fifty harvests", goalAr: "٥٠ حصدة", goalEn: "50 harvests", coins: 100, xp: 85,
      prog: function (S) { return [Math.min(50, statOf(S.stats, "harvests")), 50]; } },
  ];

  return {
    MIN: MIN, QUESTS: QUESTS, GROUPS: GROUPS, DAILY: DAILY,
    CROPS: CROPS, ANIMALS: ANIMALS, PRODUCTS: PRODUCTS,
    PLOTS: PLOTS, START_PLOTS: START_PLOTS, LAND_COST: LAND_COST, LAND_LVL: LAND_LVL,
    BARN: BARN, SILO: SILO, siloCost: siloCost, siloCap: siloCap, XP_STEPS: XP_STEPS, TUNE: TUNE, STR: STR,
    crop: crop, itemName: itemName, itemBase: itemBase,
    levelFor: levelFor, xpFloor: xpFloor, xpCeil: xpCeil, maxLevel: maxLevel,
    hash: hash, priceOn: priceOn, makeOrder: makeOrder,
    animal: function (id) { return animalsById[id]; }
  };
})();
