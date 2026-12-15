/* عدّاء — مولّد المراحل.
   بيطبع بلوك DEFS اللي بيتحط في levels.js. المكتبة بتوصف "جمل" عوائق (كل واحدة إيقاع كامل)،
   وكل مرحلة ليها خطة مكتوبة بإيد: جملة ورا جملة، و«_» مسافة تنفّس، و«__» مسافة أطول.
   البار والمسافات بتتحسب بالنسبة للسرعة.
   الاستخدام: node gen-levels.js [--golds golds.json] > defs.txt */
const fs = require('fs');
const path = require('path');
const SIM = require(path.join(__dirname, '..', 'sim.js'));

const J = s => s * 0.488;

/* كل جملة: (s) => مصفوفة توكنز. المسافات اللي مش مكتوبة بتسيبها تمريرة التباعد في sim.js. */
const PAT = {
  b1:  s => [["b", 26, 26]],
  b1r: s => [["b", 26, 26], ["b", 26, 34]],
  b2:  s => [["b", 26, 26], ["b", 26, 26]],
  b2h: s => [["b", 30, 32], ["b", 26, 26]],
  s1:  s => [["s", 30, 15]],
  s2:  s => [["s", 30, 15], ["s", 28, 16]],
  sw:  s => [["s", 46, 17]],
  s3:  s => [["s", 26, 14], ["s", 26, 15], ["s", 26, 14]],
  bar1: s => [["bar", 60, 26]],
  bar2: s => [["bar", 56, 26], ["bar", 58, 25]],
  barw: s => [["bar", 84, 25]],
  th:  s => [["x", 28, 26]],
  th2: s => [["x", 30, 24], ["s", 28, 15]],
  pl:  s => [["b", 70, 30, 40], ["b", 52, 46, 52]],
  lpl: s => [["b", 120, 28, 44]],
  wall:s => [["b", 44, 40]],
  g1:  s => [["g", Math.round(J(s) * 0.40)]],
  g2:  s => [["g", Math.round(J(s) * 0.38)], ["g", Math.round(J(s) * 0.34)]],
  g3:  s => [["g", Math.round(J(s) * 0.42)], ["g", Math.round(J(s) * 0.40)]],
  gs:  s => [["g", Math.round(J(s) * 0.40)], ["s", 30, 15]],
  gb:  s => [["g", Math.round(J(s) * 0.38)], ["b", 26, 30]],
  bg:  s => [["b", 28, 30], ["g", Math.round(J(s) * 0.40)]],
  bs:  s => [["b", 26, 28], ["s", 30, 16]],
  sb:  s => [["s", 30, 15], ["b", 28, 32]],
  bsbar: s => [["bar", 58, 26], ["s", 30, 16]],
  barsb: s => [["bar", 56, 25], ["b", 26, 30]],
  barg: s => [["bar", 58, 25], ["g", Math.round(J(s) * 0.38)]],
  xb:  s => [["x", 28, 24], ["b", 28, 34]],
  pb:  s => [["b", 64, 32, 40], ["s", 32, 16]],
  gb2: s => [["g", Math.round(J(s) * 0.36)], ["b", 28, 34], ["s", 30, 15]],
  swb: s => [["s", 40, 16], ["b", 26, 30], ["s", 30, 15]],
  sthr:s => [["s", 30, 15], ["x", 28, 24]],
  barth:s => [["bar", 58, 26], ["x", 28, 24]]
};

const BREATH = { "_": 0.42, "__": 0.85 };

const STAGES = [
  { id: 1, name: "البداية", theme: "street", speed: 200, gold: 26, plan:
    "b1 s1 bar1 _ b2 _ g1 _ s2 _ bar1 b1 __ bs _ bar2 _ gb _ s1 b1 __ b2 g1 _ bsbar _ b1 _ th _ bar1 b2 _ s2 _ g2 _ b1 __ sb _ bar1 g1 _ b2" },
  { id: 2, name: "زنقة ضيقة", theme: "street", speed: 206, gold: 26, plan:
    "b1 b1 _ s1 s2 _ bar1 b2 _ g1 sb _ bar2 _ th _ b2 gs _ bar1 b1 __ s2 _ b1r _ g2 _ bs b1 _ bar2 _ gb _ s3 _ barg _ b1 b2 __ sb _ bar1 _ g1 b1 _ bsbar b2" },
  { id: 3, name: "طلعة السطوح", theme: "roofs", speed: 212, gold: 27, plan:
    "b1 _ pl _ g1 _ lpl _ bar1 gb _ b2 _ bg _ s2 _ bar2 _ pb _ g2 _ b1r _ bar1 b1 __ g1 b2 _ wall _ bar2 _ gs _ b2 sb _ bar1 _ g3 _ bs _ lpl _ bar2 b1 __ s2 b1 _ barg _ b2" },
  { id: 4, name: "شمس الصحرا", theme: "desert", speed: 218, gold: 27, plan:
    "s1 _ sw _ b1 _ g1 s2 _ bar1 _ b2 sb _ th _ gs _ bar2 _ b1r g1 _ bs _ bar1 b1 __ g2 _ swb _ b2 _ barg _ s3 _ bar2 b1 _ gb2 _ bsbar _ b1 _ g3 _ sw _ bar1 b2" },
  { id: 5, name: "قهوة البلد", theme: "night", speed: 224, gold: 28, plan:
    "b1 bar1 b2 _ s2 _ g1 _ bar2 _ th2 _ b1 gb _ s3 _ barg _ b2 _ bar1 sb _ g2 _ bs b1 __ lpl _ bar1 _ b1r _ gs _ th _ bar2 b2 _ barg _ s2 _ g1 b1 _ bsbar _ b2 __ g3 _ bar1 b1" },
  { id: 6, name: "ليل المدينة", theme: "night", speed: 230, gold: 28, plan:
    "b2 _ g1 b1 _ bar1 _ s2 sw _ bar2 b1 _ gb _ th _ bsbar _ b1r _ g2 _ bar1 b2 _ s1 gs _ barw _ b2 g1 __ sthr _ bar1 b1 _ g3 _ bs _ bar2 b2 _ barg _ s2 _ g1 b1 __ bsbar _ b2" },
  { id: 7, name: "الأسطح العالية", theme: "roofs", speed: 236, gold: 29, plan:
    "pl _ g1 _ b1 _ lpl _ bar1 gb _ b2 _ bar2 _ pb _ g2 _ b1r _ barg _ th _ b2 __ bs _ bar1 b1 _ g3 __ wall _ bar2 _ gs _ b1r _ bar1 b2 _ barg _ s2 _ g2 b1 _ lpl _ bar1 b1 __ bs _ b2" },
  { id: 8, name: "كورنيش النيل", theme: "nile", speed: 242, gold: 29, plan:
    "g1 b1 _ bar1 s2 _ g2 _ b2 _ bar2 _ gb _ th2 _ b1 gs _ bar1 b1 _ sw _ barg _ b2 __ s2 _ bsbar _ g1 b2 _ bar2 _ g3 _ b1r _ barth _ g2 _ bs _ bar1 b1 __ s3 _ barg _ b2 g1" },
  { id: 9, name: "عتمة", theme: "night", speed: 248, gold: 30, plan:
    "bar1 b1 _ s2 _ g1 _ bar2 _ b1r _ gs _ th _ b2 sb _ bar1 b2 _ g2 _ bs _ barg _ swb _ b1 __ s3 _ bar1 g1 __ th2 _ b2 _ barw _ gb2 _ bsbar _ b1 _ g3 _ s2 _ bar1 b2" },
  { id: 10, name: "رمال سخنة", theme: "desert", speed: 254, gold: 30, plan:
    "sw s1 _ g1 _ b2 _ bar1 _ gb _ b1r _ bar2 _ g2 b1 _ th2 _ bsbar _ b1 gs _ barw _ s2 _ barg _ b2 __ g3 _ b1 _ bar1 s2 _ gb2 _ bar2 _ b1r _ barg _ s3 _ b2 g1 _ bar1" },
  { id: 11, name: "سوق الفلاحين", theme: "street", speed: 260, gold: 31, plan:
    "b1 b2 _ bar1 _ s2 _ g1 sb _ bar2 b1 _ th _ gb2 _ bar1 _ b1r _ g2 _ bs b2 _ bar1 b1 __ s3 _ barg _ g1 b2 _ bar2 _ gs _ b1r _ barw _ b2 g1 _ bsbar _ b1 __ s2 b2 _ bar1" },
  { id: 12, name: "سرعة", theme: "night", speed: 266, gold: 31, plan:
    "bar1 bar2 _ b2 _ g1 _ barw _ s2 _ gb _ b1r _ barg _ th2 _ b1 gs _ bar1 b2 _ g3 _ bs _ bar2 b1 _ swb _ g1 b2 __ bar1 _ s3 _ g2 _ bsbar _ b1r _ barg _ b2 _ g1 b1 _ bar2" },
  { id: 13, name: "برج القاهرة", theme: "roofs", speed: 272, gold: 32, plan:
    "pl b1 _ g1 _ lpl _ bar1 _ b2 gb _ bar2 _ pb _ g2 _ b1r _ barg _ th _ bs _ bar1 b1 __ g3 _ b2 sb _ bar2 b1 _ wall _ g1 _ lpl _ bar1 b2 _ barg _ s2 _ g2 b1 __ bs _ bar2 b2" },
  { id: 14, name: "صحرا الغروب", theme: "desert", speed: 278, gold: 32, plan:
    "sw _ g1 _ b2 s2 _ bar1 _ gb2 _ b1r _ barg _ th2 _ bar2 b1 _ g2 _ bsbar _ b2 g1 _ barw _ s3 _ barg _ b1 b2 __ g3 _ sw _ bar1 b1 _ gb _ bs _ bar2 b2 _ barg _ s2 b1 _ g1 b2" },
  { id: 15, name: "فوق السحاب", theme: "roofs", speed: 284, gold: 33, plan:
    "pl _ g1 b1 _ lpl _ bar1 _ gb _ b1r _ bar2 b2 _ g2 _ pb _ barg _ th _ bs _ bar1 b1 _ g3 b2 __ barw _ s2 b1 _ barg _ g1 _ lpl _ bar2 _ b1r _ bsbar _ g2 b1 _ bar1 b2" },
  { id: 16, name: "النيل بالليل", theme: "nile", speed: 290, gold: 33, plan:
    "g1 b1 _ bar1 s2 _ g2 _ b2 _ barg _ th2 _ b1 gs _ bar1 b1 _ g3 _ swb _ bar2 b2 _ gb2 _ bs _ barg _ b1 b2 __ s3 _ barw _ g1 _ b1r _ barg _ g2 _ bsbar _ b2 _ bar1 s2 _ g1 b1" },
  { id: 17, name: "آخر لفة", theme: "street", speed: 296, gold: 34, plan:
    "b1 bar1 b2 _ s2 _ g1 _ bar2 _ b1r _ gs _ th _ b2 sb _ barg _ g2 _ bsbar _ b1 __ s3 _ bar1 g1 _ swb _ b2 __ th2 _ bar2 _ gb2 _ barg _ b1r _ g3 _ bs _ bar1 b2 _ g1 b1" },
  { id: 18, name: "الطريق الصحراوي", theme: "desert", speed: 302, gold: 35, plan:
    "sw s1 _ g1 _ b2 _ bar1 _ gb2 _ b1r _ barg _ th2 _ bar2 b1 _ g2 _ bsbar _ b2 gs _ barw _ s3 _ barg _ b1 b2 _ g3 _ b1 b2 __ sw _ bar1 _ gb _ b1r _ barg _ g2 _ bsbar _ b2 _ bar1 s2 _ g1 b1 _ bar2" }
];

function expandPrefix(st, k) {
  const s = st.speed;
  const seq = [["run", Math.round(s * 1.45)]];
  const tokens = st.plan.trim().split(/\s+/).slice(0, k);
  for (const tk of tokens) {
    if (BREATH[tk] != null) { seq.push(["run", Math.round(s * BREATH[tk])]); continue; }
    const pat = PAT[tk];
    if (!pat) throw new Error("unknown pattern " + tk + " in stage " + st.id);
    for (const t of pat(s)) seq.push(t);
  }
  seq.push(["run", Math.round(s * 1.1)]);
  return seq;
}

/* الطول المستهدف: زمن البار ÷ 1.08 (الحل المرجعي أسرع من البار بـ٨٪) × سرعة متوسطة ١٫٢٨ × سرعة المرحلة */
function targetLen(st) {
  return Math.round((st.gold / 1.08) * st.speed * 1.28);
}

const goldsArg = process.argv.indexOf('--golds');
const golds = goldsArg > 0 ? JSON.parse(fs.readFileSync(process.argv[goldsArg + 1], 'utf8')) : null;

let out = "  var DEFS = [\n";
STAGES.forEach((st, i) => {
  const toks = st.plan.trim().split(/\s+/);
  const target = targetLen(st);
  let seq = null, used = 0;
  for (let k = toks.length; k >= 4; k--) {
    const cand = expandPrefix(st, k);
    const built = SIM.buildLevel({ id: st.id, name: st.name, theme: st.theme, speed: st.speed, gold: st.gold, seq: cand });
    if (built.finish <= target || k === 4) { seq = cand; used = k; break; }
  }
  if (used < toks.length) {
    const lastTok = toks[used - 1];
    if (BREATH[lastTok] != null) { seq = expandPrefix(st, used - 1); used--; }
  }
  const gold = golds && golds[st.id] ? golds[st.id] : st.gold;
  const lines = [];
  let line = "      ";
  for (const t of seq) {
    const frag = "[" + t.map(v => typeof v === "string" ? JSON.stringify(v) : v).join(", ") + "], ";
    if (line.length + frag.length > 110) { lines.push(line.replace(/\s+$/, "")); line = "      "; }
    line += frag;
  }
  lines.push(line.replace(/,\s+$/, ""));
  out += "    { id: " + st.id + ", name: " + JSON.stringify(st.name) + ", theme: " + JSON.stringify(st.theme) +
         ", speed: " + st.speed + ", gold: " + gold + ", seq: [\n" + lines.join("\n") + "\n    ]}" + (i < STAGES.length - 1 ? "," : "") + "\n";
});
out += "  ];\n";
process.stdout.write(out);
