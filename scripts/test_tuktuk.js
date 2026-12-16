#!/usr/bin/env node
/* توك توك — the mission tests. node scripts/test_tuktuk.js (exit 1 on failure) */
'use strict';
const path = require('path');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/tuktuk/sim.js'));
const DATA = require(path.join(ROOT, 'games/tuktuk/data.js'));
const MISSIONS = require(path.join(ROOT, 'games/tuktuk/missions.js'));
SIM.configure(DATA);

let failures = 0;
function ok(name, cond, detail) {
  if (!cond) { failures++; console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
  return cond;
}
function rule(over) {
  const r = Object.assign({}, DATA.rules, over || {});
  return r;
}

console.log('\n1. mission shape');
ok('40 missions', MISSIONS.length === 40, 'got ' + MISSIONS.length);
ok('ids unique', new Set(MISSIONS.map(m => m.id)).size === MISSIONS.length);
const perCh = {};
MISSIONS.forEach(m => { perCh[m.ch] = (perCh[m.ch] || 0) + 1; });
ok('5 chapters of 8', Object.keys(perCh).length === 5 && Object.values(perCh).every(v => v === 8), JSON.stringify(perCh));
MISSIONS.forEach(m => {
  ok(m.id + ' has 3-5 orders', m.orders.length >= 3 && m.orders.length <= 5, String(m.orders.length));
  ok(m.id + ' has a goal', !!(m.goal && (m.goal.cash != null || m.goal.orders != null || m.goal.ontime != null || m.goal.all)));
  ok(m.id + ' has par', m.par > 0);
  ok(m.id + ' orders on different nodes', new Set(m.orders.map(o => o.node)).size === m.orders.length);
  ok(m.id + ' order nodes are on the map', m.orders.every(o => o.node < m.rows * m.cols));
});

console.log('\n2. every trip can be won, and doing nothing loses');
let plannerWins = 0, idleLosses = 0;
MISSIONS.forEach(m => {
  const bot = SIM.botPlay(m);
  const idle = SIM.idlePlay(m);
  if (ok(m.id + ' the planner wins', bot.over === 'win', JSON.stringify(SIM.summary(bot)))) plannerWins++;
  if (ok(m.id + ' idle loses', idle.over === 'lose', JSON.stringify(SIM.summary(idle)))) idleLosses++;
});
console.log('  planner wins ' + plannerWins + '/40, idle loses ' + idleLosses + '/40');

console.log('\n3. the order of the orders has to matter (nearest-first, the driver who does not think)');
let nearFails = 0, nearCash = 0, bestCash = 0;
const perChapter = {};
MISSIONS.forEach(m => {
  const near = SIM.nearestFirst(m);
  const best = SIM.botPlay(m);
  nearCash += near.cash; bestCash += best.cash;
  perChapter[m.ch] = perChapter[m.ch] || { fails: 0, n: 0, near: 0, best: 0 };
  perChapter[m.ch].n++;
  perChapter[m.ch].near += near.cash; perChapter[m.ch].best += best.cash;
  if (near.over !== 'win') { nearFails++; perChapter[m.ch].fails++; }
});
Object.keys(perChapter).forEach(ch => {
  const c = perChapter[ch];
  console.log('  chapter ' + ch + ': nearest-first fails the goal ' + c.fails + '/' + c.n +
              '  (£' + c.near + ' against £' + c.best + ' the planner made)');
});
console.log('  total: nearest-first ' + nearFails + '/40 fail, £' + nearCash + ' against £' + bestCash);
ok('nearest-first is not good enough for the whole game', nearFails >= 12, 'fails ' + nearFails);
ok('the planner beats nearest-first by real money', bestCash > nearCash * 1.12,
   '£' + bestCash + ' vs £' + nearCash);

console.log('\n4. no two trips are the same');
const sigs = MISSIONS.map(m => m.seed + '|' + m.rows + 'x' + m.cols + '|' +
  m.orders.map(o => o.node + ':' + o.fare + ':' + o.due).join(','));
ok('missions are distinct', new Set(sigs).size === sigs.length,
   (sigs.length - new Set(sigs).size) + ' duplicates');

console.log('\n5. the rules bite');
{
  // a leg longer than the tank is refused, and a refusal costs nothing
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  st.fuel = 0;
  const before = { cash: st.cash, clock: st.clock, fuel: st.fuel };
  const r = SIM.go(st, st.orders[0].id);
  ok('no fuel, no trip', !r.ok && r.why === 'fuel', JSON.stringify(r));
  ok('a refused trip charges nothing', st.cash === before.cash && st.clock === before.clock && st.fuel === before.fuel);
}
{
  // the box: an order bigger than the crate space is refused, and costs nothing
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  st.box = 1;
  st.orders[0].size = 2;
  const before = st.cash;
  const r = SIM.go(st, st.orders[0].id);
  ok('a crate that does not fit is refused', !r.ok && r.why === 'box', JSON.stringify(r));
  ok('the refusal charges nothing', st.cash === before);
}
{
  // a checkpoint: costs the minutes and the fine, once per crossing
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  const e = st.map.edges.filter(x => !x.dead)[0];
  st.pos = e.a;
  e.check = { from: 0 };
  const target = st.orders.find(o => o.node === e.b);
  const before = { cash: st.cash, clock: st.clock };
  if (target) {
    SIM.go(st, target.id);
    ok('the checkpoint costs minutes', st.clock > before.clock + 0.2, st.clock + ' vs ' + before.clock);
    ok('the checkpoint costs the fine', st.cash < before.cash + target.fare - 0.5 && st.fines > 0, 'fines ' + st.fines);
  } else {
    const d = SIM.drive(st, e.b);
    ok('the checkpoint costs the fine when driving', d.ok && st.fines > 0, 'fines ' + st.fines);
  }
}
{
  // the jam: the same street costs more once its minute comes
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  const e = st.map.edges.filter(x => !x.dead)[0];
  e.jam = { from: 3, factor: 2 };
  st.clock = 0;
  const clear = e.w / st.speed;
  st.clock = 4;
  ok('the jam slows the street', SIM.jamFactor(e, 4) === 2 && clear * 2 > clear);
}
{
  // late money: a late delivery pays less than the fare, and never under the floor
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  const o = st.orders[0];
  o.due = 0;
  st.clock = 2;
  const r = SIM.go(st, o.id);
  ok('a late delivery pays less than the fare', r.ok && r.paid < o.fare, r.paid + ' of ' + o.fare);
  const floor = Math.round(o.fare * st.rules.lateFloor);
  ok('the fare never drops under the floor', r.paid >= floor, r.paid + ' vs floor ' + floor);
}
{
  // the pump: costs money, fills the tank, and refuses when the money is short
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  st.pos = st.stations[0];
  st.fuel = 1;
  const cash = st.cash;
  const r = SIM.refuel(st);
  ok('refuelling fills the tank', r.ok && Math.abs(st.fuel - st.rules.tank) < 1e-9, String(st.fuel));
  ok('refuelling costs money', st.cash < cash, st.cash + ' from ' + cash);
  const st2 = SIM.newState(m);
  st2.pos = st2.stations[0]; st2.fuel = 0; st2.cash = 1;
  const r2 = SIM.refuel(st2);
  ok('no money, no petrol', !r2.ok && r2.why === 'cash' && st2.cash === 1, JSON.stringify(r2));
}
{
  // the clock: run out of minutes with the goal unmet and the trip is lost
  const m = MISSIONS[0];
  const st = SIM.newState(m);
  st.clock = st.minutes + 1;
  SIM.endTrip(st);
  ok('out of time with the goal unmet is a loss', st.over === 'lose', JSON.stringify(SIM.summary(st)));
}
{
  // the goal: a cash target is met by the money, not by finishing everything
  const m = Object.assign({}, MISSIONS[0], { goal: { cash: 1000 } });
  const st = SIM.newState(m);
  st.cash = 999;
  ok('a cash goal below the target is not met', !SIM.goalMet(st));
  st.cash = 1000;
  ok('a cash goal at the target is met', SIM.goalMet(st));
}

console.log('\n6. nothing crashes over a long random trip');
{
  let crashes = 0;
  for (let i = 0; i < 40; i++) {
    const m = MISSIONS[i % MISSIONS.length];
    try {
      const st = SIM.newState(m);
      const ids = st.orders.map(o => o.id);
      for (let k = 0; k < 12; k++) SIM.go(st, ids[k % ids.length]);
      SIM.refuel(st);
      SIM.endTrip(st);
    } catch (e) { crashes++; console.log('  crash on ' + m.id + ': ' + e.message); }
  }
  ok('no crashes', crashes === 0, crashes + ' crashes');
}

console.log(failures ? '\n' + failures + ' FAILED' : '\nall checks passed');
process.exit(failures ? 1 : 0);
