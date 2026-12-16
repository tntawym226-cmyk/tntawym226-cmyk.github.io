#!/usr/bin/env node
/* مصنع — the mission tests. node scripts/test_factory.js (exit 1 on failure) */
'use strict';
const path = require('path');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/factory/sim.js'));
const DATA = require(path.join(ROOT, 'games/factory/data.js'));
const MISSIONS = require(path.join(ROOT, 'games/factory/missions.js'));
SIM.configure(DATA.machines, DATA.products);

let failures = 0;
function ok(name, cond, detail) {
  if (!cond) { failures++; console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
  return cond;
}

console.log('\n1. mission shape');
ok('40 missions', MISSIONS.length === 40, 'got ' + MISSIONS.length);
ok('ids unique', new Set(MISSIONS.map(m => m.id)).size === MISSIONS.length);
const perCh = {};
MISSIONS.forEach(m => { perCh[m.ch] = (perCh[m.ch] || 0) + 1; });
ok('5 chapters of 8', Object.keys(perCh).length === 5 && Object.values(perCh).every(v => v === 8), JSON.stringify(perCh));
MISSIONS.forEach(m => {
  ok(m.id + ' deadline', m.days >= 6 && m.days <= 34, String(m.days));
  ok(m.id + ' par inside deadline', m.par >= 1 && m.par < m.days, String(m.par));
  ok(m.id + ' slots fit every order', m.orders.every(o => DATA.products.find(p => p.id === o.product).recipe.length <= m.slots));
  ok(m.id + ' orders are buildable with this chapter\'s machines',
     m.orders.every(o => m.unlocked === 'all' ||
       DATA.products.find(p => p.id === o.product).recipe.every(step => m.unlocked.indexOf(step) >= 0)));
});

console.log('\n2. every mission is winnable (the foreman bot plays the real rules)');
let slack = 0, tightest = { id: '', s: 99 };
MISSIONS.forEach(m => {
  const st = SIM.botPlay(m);
  ok(m.id + ' won', st.over === 'win', st.over + '/' + st.reason + ' day ' + st.day);
  if (st.over === 'win') {
    ok(m.id + ' inside the deadline', st.wonAt <= m.days - 1, st.wonAt + ' of ' + m.days);
    slack += m.days - st.wonAt;
    if (m.days - st.wonAt < tightest.s) tightest = { id: m.id, s: m.days - st.wonAt };
  }
});
console.log('   average slack: ' + (slack / MISSIONS.length).toFixed(1) + ' days, tightest ' + tightest.id + ' with ' + tightest.s);

console.log('\n3. no mission is won by doing nothing');
MISSIONS.forEach(m => ok(m.id + ' idle loses', SIM.idlePlay(m).over === 'lose'));

console.log('\n4. no two missions are the same');
const sigs = new Map();
MISSIONS.forEach(m => {
  const k = [m.slots, m.cash, m.days, m.power, JSON.stringify(m.goal), m.orders.map(o => o.product + o.qty).join('+')].join('|');
  ok(m.id + ' unique', !sigs.has(k), 'same as ' + sigs.get(k));
  sigs.set(k, m.id);
});

console.log('\n5. the rules themselves');
(function () {
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  const before = st.cash;
  ok('a refused machine takes no money', !SIM.place(st, 0, 'stove').ok && st.cash === before);
  ok('a locked machine is refused', !SIM.place(st, 0, 'assembly').ok || m.unlocked === 'all');
  const ord = st.orders[0];
  const recipe = DATA.products.find(p => p.id === ord.product).recipe;
  SIM.takeOrder(st, ord.id);
  const cs = SIM.compute(st);
  ok('a line with a hole makes nothing', cs.rate === 0, 'rate ' + cs.rate);
  recipe.forEach(function (step, i) { if (st.slots[i] && st.slots[i].type !== step) SIM.clear(st, i); });
  recipe.forEach(function (step, i) { if (!st.slots[i]) SIM.place(st, i, step); });
  st.workers = 0;
  SIM.hire(st, 6);
  SIM.staff(st);
  const cs2 = SIM.compute(st);
  ok('a complete line has a rate', cs2.rate > 0, 'rate ' + cs2.rate);
  ok('the slowest machine sets the pace',
     Math.abs(cs2.rate - Math.min.apply(null, cs2.cap.slice(0, recipe.length))) < 0.01, JSON.stringify(cs2.cap));
  const crewless = SIM.newState(m);
  crewless.slots.forEach(function (s, i) { if (s) s.staff = 0; });
  ok('no crew, no speed', SIM.compute(crewless).rate === 0);
})();

console.log('\n6. taking an order brings money in, shipping brings the rest');
(function () {
  const m = MISSIONS.find(x => x.orders.length > 0);
  const st = SIM.newState(m);
  const cash0 = st.cash;
  SIM.takeOrder(st, st.orders[0].id);
  const dep = Math.round(m.orders.find(o => o.id === st.taken.id).price * 0.25);
  ok('the advance lands on the day you accept', st.cash === cash0 + dep, 'cash ' + st.cash + ' vs ' + (cash0 + dep));
})();

console.log('\n7. nothing crashes over a long random game');
(function () {
  const rnd = DATA.rng(77);
  let bad = 0;
  ['f01', 'f19', 'f33'].forEach(id => {
    const m = MISSIONS.find(x => x.id === id);
    const st = SIM.newState(m);
    for (let t = 0; t < 120 && !st.over; t++) {
      for (let a = 0; a < 2; a++) {
        const slot = Math.floor(rnd() * st.slots.length);
        const list = DATA.machines.filter(x => m.unlocked === 'all' || m.unlocked.indexOf(x.id) >= 0);
        SIM.place(st, slot, list[Math.floor(rnd() * list.length)].id);
      }
      SIM.staff(st);
      SIM.advance(st);
      const cs = SIM.compute(st);
      if ([st.cash, cs.rate, st.shipped, st.earned].some(n => typeof n !== 'number' || !isFinite(n))) bad++;
    }
  });
  ok('random play stays finite', bad === 0, bad + ' bad states');
})();

console.log('\n' + (failures ? failures + ' FAILURE(S)' : 'all checks passed'));
process.exit(failures ? 1 : 0);
