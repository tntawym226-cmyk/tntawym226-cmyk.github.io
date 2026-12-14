/* اختبار الحسابات — شغّله بـ:  node room/tests/calc.test.js
 *
 * الأرقام اللي تحت محسوبة بالورقة والقلم من المعادلات (مساحة، محيط، خصم
 * الفتحات، هالك، تغطية دهان، كسر ستارة)، ومش متاخدة من البرنامج نفسه.
 */
const assert = require("assert");
const C = require("../calc.js");

const state = {
  room: { w: 400, l: 500, h: 300 },          // 4 × 5 م، سقف 3 م
  openings: [
    { type: "door", wall: "s", off: 155, w: 90, h: 210 },
    { type: "window", wall: "n", off: 120, w: 160, h: 140 }
  ],
  items: [
    { t: "bed2", x: 120, y: 130, rot: 0, w: 160, d: 200 },
    { t: "wardrobe", x: 340, y: 300, rot: 90, w: 120, d: 60 }
  ],
  opt: { floor: "tile", waste: 10, tileW: 60, tileH: 60, coats: 2, coverage: 10, fullness: 2, fabricW: 280, extra: 30 },
  prices: { tile: 250, parquet: 320, paint: 90, curtain: 220 }
};

const c = C.compute(state);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, msg + ": " + a + " != " + b);

// المساحات
near(c.floorM2, 20, "مساحة الأرضية");
near(c.perimeterM, 18, "المحيط");
near(c.wallGrossM2, 54, "الحوائط قبل الخصم");
near(c.openingsM2, 4.13, "الفتحات: 0.9×2.1 + 1.6×1.4");
near(c.wallNetM2, 49.87, "الحوائط بعد الخصم");
near(c.ceilingM2, 20, "السقف");

// الأرضية: 20 × 1.1 = 22 م²، والبلاطة 0.36 م² → 61.1 → 62 بلاطة
near(c.floor.buyM2, 22, "المساحة بعد الهالك");
assert.strictEqual(c.floor.pieces, 62, "عدد البلاطات");
near(c.money.tile, 5500, "تكلفة السيراميك");
near(c.money.parquet, 7040, "تكلفة الباركيه");

// الدهان: (49.87 + 20) × 2 ÷ 10 = 13.974 → 14 لتر
near(c.paint.wallL, 9.974, "لتر الحوائط");
near(c.paint.ceilL, 4, "لتر السقف");
assert.strictEqual(c.paint.liters, 14, "لتر الدهان بعد التقريب");
near(c.money.paint, 1260, "تكلفة الدهان");

// الستارة: شباك 1.6 × 2 = 3.2 م عرض قماش ÷ 2.8 = لوحين، طول اللوح 1.4 + 0.3 = 1.7
assert.strictEqual(c.curtain.panels, 2, "عدد ألواح الستارة");
near(c.curtain.meters, 3.4, "أمتار الستارة");
near(c.curtain.rodM, 1.8, "طول القصبة");
near(c.money.curtain, 748, "تكلفة الستارة");

// الإجمالي
near(c.money.total, 7508, "الإجمالي بسيراميك");
near(c.money.totalOther, 9048, "الإجمالي بباركيه");
near(c.furn.m2, 3.92, "مجموع مساحات الأثاث");
assert.strictEqual(c.warnings.length, 0, "مفيش تحذيرات في الحالة السليمة");

// ---------- حالات حدّية ----------
const noWindow = JSON.parse(JSON.stringify(state));
noWindow.openings = [state.openings[0]];
const c2 = C.compute(noWindow);
assert.strictEqual(c2.curtain.meters, 0, "من غير شبابيك مفيش ستارة");
assert.strictEqual(c2.money.curtain, 0, "من غير شبابيك مفيش تكلفة ستارة");
near(c2.wallNetM2, 54 - 1.89, "الخصم بفتحة واحدة بس");

const out = JSON.parse(JSON.stringify(state));
out.items = [{ t: "sofa", x: 20, y: 20, rot: 0, w: 200, d: 90 }];
assert.ok(C.compute(out).warnings.some(w => w.k === "item-out"), "قطعة بره الأوضة بتتحذّر");

const bigDoor = JSON.parse(JSON.stringify(state));
bigDoor.openings = [{ type: "door", wall: "n", off: 0, w: 500, h: 210 }];
assert.ok(C.compute(bigDoor).warnings.some(w => w.k === "open-out"), "فتحة أوسع من الحيطة بتتحذّر");

// التقريب لفوق دايمًا: 20 م² ببلاطة 80×80 (0.64) = 31.25 → 32
const big = JSON.parse(JSON.stringify(state));
big.opt.tileW = 80; big.opt.tileH = 80; big.opt.waste = 0;
assert.strictEqual(C.compute(big).floor.pieces, 32, "التقريب لفوق");

console.log("كل الأرقام مظبوطة ✓");
