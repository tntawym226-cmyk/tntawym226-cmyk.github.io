/* محافظة — the weekly board.
   Three tasks a week, drawn from a fixed pool, tracked from what the engine
   already measures. Pure: give it a week id and a progress record and it says
   what the tasks are and how far along they are. Node can require it, so the
   tests check the draw the same way the page does. */
(function (root) {
  'use strict';

  /* Every task reads a counter the game already keeps:
     built / houses / levels / months are counts, the rest are single-run bests. */
  var POOL = [
    { id: 'build12', kind: 'built', target: 12, ar: 'ابني ١٢ مبنى', en: 'Build 12 buildings' },
    { id: 'houses6', kind: 'houses', target: 6, ar: 'ابني ٦ عمارات سكنية', en: 'Build 6 apartment blocks' },
    { id: 'pop150', kind: 'pop', target: 150, ar: 'وصّل سكان مرحلة لـ١٥٠', en: 'Reach 150 people in a level' },
    { id: 'pop300', kind: 'pop', target: 300, ar: 'وصّل سكان مرحلة لـ٣٠٠', en: 'Reach 300 people in a level' },
    { id: 'happy70', kind: 'happy', target: 70, ar: 'خلّي الرضا يوصل ٧٠', en: 'Get happiness to 70' },
    { id: 'happy85', kind: 'happy', target: 85, ar: 'خلّي الرضا يوصل ٨٥', en: 'Get happiness to 85' },
    { id: 'health80', kind: 'health', target: 80, ar: 'غطّي ٨٠٪ صحة', en: 'Cover 80% with health' },
    { id: 'school80', kind: 'school', target: 80, ar: 'غطّي ٨٠٪ تعليم', en: 'Cover 80% with schools' },
    { id: 'levels2', kind: 'levels', target: 2, ar: 'اكسب مرحلتين', en: 'Win two levels' },
    { id: 'levels4', kind: 'levels', target: 4, ar: 'اكسب ٤ مراحل', en: 'Win four levels' },
    { id: 'jobs80', kind: 'jobs', target: 80, ar: 'وفّر ٨٠ وظيفة في مرحلة', en: 'Have 80 jobs in a level' },
    { id: 'months10', kind: 'months', target: 10, ar: 'عدّي ١٠ شهور', en: 'Play ten months' }
  ];

  function weekId(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    return d.getUTCFullYear() + '-W' + (week < 10 ? '0' + week : week);
  }

  function hash(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  /* Three different kinds, same three every time the id is the same. */
  function draw(id) {
    var seed = hash(id), out = [], usedKind = {}, i = 0, guard = 0;
    while (out.length < 3 && guard++ < 200) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      var t = POOL[(seed >>> 8) % POOL.length];
      if (usedKind[t.kind]) { i++; continue; }
      usedKind[t.kind] = 1;
      out.push(t);
    }
    return out;
  }

  /* counts: {built, houses, levels, months, pop, happy, health, school, jobs}
     Counts only go up; single-run bests only replace when bigger. */
  function bump(counts, kind, value) {
    if (value == null) return counts;
    if (kind === 'built' || kind === 'houses' || kind === 'levels' || kind === 'months') {
      counts[kind] = (counts[kind] || 0) + value;
    } else {
      counts[kind] = Math.max(counts[kind] || 0, value);
    }
    return counts;
  }

  function progress(task, counts) {
    var have = (counts && counts[task.kind]) || 0;
    return { task: task, have: have, target: task.target, done: have >= task.target,
             pct: Math.min(1, task.target ? have / task.target : 1) };
  }

  var API = { POOL: POOL, weekId: weekId, draw: draw, bump: bump, progress: progress };
  root.MAHAFZA_WEEKLY = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
