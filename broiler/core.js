/* ============================================================
   عنبر — core.js
   التخزين، الكود، التنقل، وأدوات صغيرة. مفيش حسابات هنا (calc.js).
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});
  var C = BR.calc;

  var KEY = 'tantawe_broiler_v1';
  var SESSION = 'tantawe_broiler_open';
  var TRIES = 'tantawe_broiler_tries';

  var S = null;

  function uid(p) {
    return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function emptyState() {
    return {
      v: 1,
      farm: { name: '', owner: '', phone: '', place: '' },
      sec: { salt: '', hash: '' },
      std: C.stdDefaults(),
      cycles: [],
      cur: '',
      created: new Date().toISOString()
    };
  }

  function migrate(s) {
    if (!s || typeof s !== 'object') return emptyState();
    var base = emptyState();
    s.v = s.v || 1;
    s.farm = Object.assign(base.farm, s.farm || {});
    s.sec = Object.assign(base.sec, s.sec || {});
    s.cycles = Array.isArray(s.cycles) ? s.cycles : [];
    /* معايير ناقصة من نسخة أقدم تتكمل بالافتراضي، واللي المستخدم عدله بيفضل */
    var d = C.stdDefaults();
    s.std = s.std || d;
    if (!Array.isArray(s.std.curve) || !s.std.curve.length) s.std.curve = d.curve;
    if (!s.std.phaseEnd) s.std.phaseEnd = d.phaseEnd;
    if (!Array.isArray(s.std.mortTarget)) s.std.mortTarget = d.mortTarget;
    if (!s.std.feedPrices) s.std.feedPrices = d.feedPrices;
    if (!Array.isArray(s.std.vaccines)) s.std.vaccines = d.vaccines;
    if (!s.std.eefBands) s.std.eefBands = d.eefBands;
    ['chickPrice', 'salePrice', 'saleAge', 'saleWeight', 'dailyMortWarn', 'feedWarnDays'].forEach(function (k) {
      if (typeof s.std[k] !== 'number') s.std[k] = d[k];
    });
    s.cycles.forEach(function (cy) {
      cy.daily = Array.isArray(cy.daily) ? cy.daily : [];
      cy.weights = Array.isArray(cy.weights) ? cy.weights : [];
      cy.feeds = Array.isArray(cy.feeds) ? cy.feeds : [];
      cy.costs = Array.isArray(cy.costs) ? cy.costs : [];
      cy.sales = Array.isArray(cy.sales) ? cy.sales : [];
      cy.vaccinesDone = cy.vaccinesDone || {};
      cy.chicks = C.num(cy.chicks);
      cy.chickPrice = C.num(cy.chickPrice);
    });
    if (!s.cur && s.cycles.length) s.cur = s.cycles[s.cycles.length - 1].id;
    return s;
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) { S = emptyState(); return S; }
    try { S = migrate(JSON.parse(raw)); } catch (e) { S = emptyState(); }
    return S;
  }

  var saveTimer = null;
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      BR.ui && BR.ui.toast('مقدرتش أحفظ على الجهاز. المساحة ممكن تكون مليانة.', 'bad');
    }
  }
  function saveSoon() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; save(); }, 120);
  }

  /* ---------- الكود ---------- */
  function toHex(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  function randSalt() {
    var a = new Uint8Array(16);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a);
    else for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256);
    return toHex(a);
  }
  function weakHash(code, salt) {
    var s = salt + '|' + code + '|' + salt, h1 = 0x811c9dc5, h2 = 0x1000193;
    for (var i = 0; i < s.length; i++) {
      h1 = (h1 ^ s.charCodeAt(i)) * 16777619 >>> 0;
      h2 = (h2 + s.charCodeAt(i) * 31) >>> 0;
    }
    return 'w' + h1.toString(16) + h2.toString(16);
  }
  function hashCode(code, salt) {
    if (!root.crypto || !root.crypto.subtle || !root.crypto.subtle.importKey) {
      return Promise.resolve(weakHash(code, salt));
    }
    var enc = new TextEncoder();
    var saltBytes = new Uint8Array(salt.length / 2);
    for (var i = 0; i < saltBytes.length; i++) saltBytes[i] = parseInt(salt.substr(i * 2, 2), 16);
    return root.crypto.subtle.importKey('raw', enc.encode(String(code)), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return root.crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: saltBytes, iterations: 200000, hash: 'SHA-256' }, key, 256);
      })
      .then(toHex)
      .catch(function () { return weakHash(code, salt); });
  }
  /* ---------- كود الاسترجاع ----------
     كود طويل بيتعرض مرة واحدة وقت أول تشغيل. وظيفته الوحيدة إنه يسمح
     بتعيين كود جديد لو الكود اتنسي. مش بيفتح البيانات بنفسه،
     ومحتفظين بالهاش بتاعه بس — النص نفسه مش بيتخزن في أي مكان. */
  var REC_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; /* من غير 0/O و1/I */
  var REC_LEN = 20;

  function randomRecovery() {
    var a = new Uint8Array(REC_LEN);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a);
    else for (var i = 0; i < REC_LEN; i++) a[i] = Math.floor(Math.random() * 256);
    var s = '';
    for (var j = 0; j < REC_LEN; j++) s += REC_ALPHABET.charAt(a[j] % REC_ALPHABET.length);
    return s;
  }
  /* K7M2-QP9X-3RTF-WD8N */
  function fmtRecovery(raw) {
    return String(raw || '').replace(/(.{4})(?=.)/g, '$1-');
  }
  /* المستخدم بيكتب حروف صغيرة أو شرطات أو مسافات — كلها بتتظبط */
  function normRecovery(v) {
    return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }
  function setRecovery(raw) {
    var salt = randSalt();
    return hashCode(normRecovery(raw), salt).then(function (h) {
      S.sec.recSalt = salt;
      S.sec.recHash = h;
      S.sec.recAt = new Date().toISOString();
      save();
      return true;
    });
  }
  function hasRecovery() { return !!(S.sec && S.sec.recHash); }
  function verifyRecovery(raw) {
    if (!hasRecovery()) return Promise.resolve(false);
    var code = normRecovery(raw);
    if (code.length < 12) return Promise.resolve(false);
    return hashCode(code, S.sec.recSalt).then(function (h) { return h === S.sec.recHash; });
  }

  function setCode(code) {
    var salt = randSalt();
    return hashCode(code, salt).then(function (h) {
      /* الكود بيتغير من غير ما نلمس كود الاسترجاع */
      S.sec.salt = salt;
      S.sec.hash = h;
      save();
      return true;
    });
  }
  function verifyCode(code) {
    if (!S.sec || !S.sec.hash) return Promise.resolve(false);
    return hashCode(code, S.sec.salt).then(function (h) { return h === S.sec.hash; });
  }
  function unlocked() {
    try { return sessionStorage.getItem(SESSION) === '1'; } catch (e) { return false; }
  }
  function unlock() {
    try { sessionStorage.setItem(SESSION, '1'); } catch (e) { }
    try { localStorage.removeItem(TRIES); } catch (e) { }
  }
  function lock() {
    try { sessionStorage.removeItem(SESSION); } catch (e) { }
  }
  function tries() {
    try { return JSON.parse(localStorage.getItem(TRIES) || '{"n":0,"t":0}'); } catch (e) { return { n: 0, t: 0 }; }
  }
  function noteTry(ok) {
    var t = tries();
    if (ok) { t = { n: 0, t: 0 }; }
    else { t.n = (t.n || 0) + 1; t.t = Date.now(); }
    try { localStorage.setItem(TRIES, JSON.stringify(t)); } catch (e) { }
    return t;
  }
  function waitLeft() {
    var t = tries();
    if (!t || t.n < 5) return 0;
    var wait = Math.min(300, 15 * Math.pow(2, t.n - 5)) * 1000;
    var left = (t.t + wait) - Date.now();
    return left > 0 ? left : 0;
  }

  /* ---------- الدورات ---------- */
  function cycles() { return S.cycles || []; }
  function curCycle() {
    if (!S.cur && S.cycles.length) S.cur = S.cycles[S.cycles.length - 1].id;
    for (var i = 0; i < S.cycles.length; i++) if (S.cycles[i].id === S.cur) return S.cycles[i];
    return null;
  }
  function cycleById(id) {
    for (var i = 0; i < S.cycles.length; i++) if (S.cycles[i].id === id) return S.cycles[i];
    return null;
  }
  function newCycle(o) {
    var cy = {
      id: uid('c'),
      name: o.name || ('دورة ' + (S.cycles.length + 1)),
      house: o.house || '',
      start: o.start || C.todayISO(),
      chicks: C.num(o.chicks),
      chickPrice: C.num(o.chickPrice),
      targetDays: C.num(o.targetDays) || 35,
      closed: false,
      closeDay: 0,
      daily: [], weights: [], feeds: [], costs: [], sales: [], vaccinesDone: {},
      notes: '',
      created: new Date().toISOString()
    };
    S.cycles.push(cy);
    S.cur = cy.id;
    save();
    return cy;
  }
  function compute(cy) {
    return C.computeCycle(cy || curCycle() || { start: C.todayISO(), chicks: 0 }, S.std, C.todayISO());
  }
  function activeCycles() { return cycles().filter(function (c) { return !c.closed; }); }

  /* ---------- أدوات ---------- */
  function route() {
    var h = String(location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    return { name: parts[0] || 'home', arg: parts[1] || '', raw: h };
  }
  function go(hash) {
    if (location.hash === hash) { BR.app && BR.app.render(); return; }
    location.hash = hash;
  }
  function download(name, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
  }

  BR.core = {
    KEY: KEY,
    get S() { return S; },
    set S(v) { S = v; },
    uid: uid, esc: esc,
    emptyState: emptyState, load: load, save: save, saveSoon: saveSoon, migrate: migrate,
    setCode: setCode, verifyCode: verifyCode, unlocked: unlocked, unlock: unlock, lock: lock,
    randomRecovery: randomRecovery, fmtRecovery: fmtRecovery, normRecovery: normRecovery,
    setRecovery: setRecovery, verifyRecovery: verifyRecovery, hasRecovery: hasRecovery,
    tries: tries, noteTry: noteTry, waitLeft: waitLeft,
    cycles: cycles, curCycle: curCycle, cycleById: cycleById, newCycle: newCycle, compute: compute,
    activeCycles: activeCycles,
    route: route, go: go, download: download
  };
})(typeof window !== 'undefined' ? window : globalThis);
