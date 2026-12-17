/* ============================================================
   عنبر — license.js
   التجربة والتفعيل. كل حاجة بتشتغل من غير إنترنت.

   القواعد:
   - ١٥ يوم تجربة من أول تشغيل، من غير تسجيل.
   - بعدها البرنامج بيفضل يفتح: كل البيانات بتتقرا وتتطبع وتتصدّر.
     بس الكتابة الجديدة بتتقفل. مفيش أي حالة بيتمسح فيها بيانات.
   - كود التفعيل مربوط بالجهاز: بصمة بسيطة + رقم عشوائي محفوظ.
     لو البصمة اتغيرت (الملف اتنقل لجهاز تاني) البرنامج بيرجع
     لقراءة بس، والبيانات زي ما هي.
   - السعر في مكان واحد تحت (PRICE_TEXT). فاضي = «السعر لسه ما اتحددش».
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});

  var PRICE_TEXT = '';        /* ← المكان الوحيد لسعر البرنامج */
  var TRIAL_DAYS = 15;
  var SECRET = 'ANBAR-2026-7f3c9d1b4a6e8c02';   /* سر توليد الأكواد — مش بيتغير */
  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var CODE_LEN = 20;

  var C = BR.calc;

  /* ---------- أدوات ---------- */
  function hexOf(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  function weak(s) {
    var h1 = 0x811c9dc5, h2 = 0x1000193, h3 = 0x9e3779b9;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charCodeAt(i);
      h1 = (h1 ^ ch) * 16777619 >>> 0;
      h2 = (h2 + ch * 31) >>> 0;
      h3 = ((h3 ^ ch) + (h3 << 5) + (h3 >> 2)) >>> 0;
    }
    return (h1.toString(16) + h2.toString(16) + h3.toString(16));
  }
  function digest(str) {
    if (root.crypto && root.crypto.subtle && root.crypto.subtle.digest) {
      return root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str))
        .then(hexOf).catch(function () { return weak(str); });
    }
    return Promise.resolve(weak(str));
  }
  function base32ish(hex, len) {
    var out = '';
    for (var i = 0; i < len; i++) {
      var pair = parseInt(hex.substr((i * 2) % (hex.length - 1), 2), 16);
      out += ALPHABET.charAt(pair % ALPHABET.length);
    }
    return out;
  }
  function fmtCode(raw) { return String(raw || '').replace(/(.{4})(?=.)/g, '$1-'); }
  function normCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  /* ---------- هوية الجهاز ----------
     بنعتمد على حاجات بتفضل ثابتة: رقم عشوائي محفوظ + نظام التشغيل
     واللغة والتوقيت. مش بنستخدم مقاس الشاشة ولا إصدار المتصفح،
     عشان تحديث المتصفح أو تغيير حجم النافذة ميكسرش الترخيص. */
  function fingerprint() {
    var n = root.navigator || {};
    var tz = '';
    try { tz = (root.Intl && Intl.DateTimeFormat().resolvedOptions().timeZone) || ''; } catch (e) { }
    return [n.platform || '', n.language || '', tz].join('|');
  }
  function deviceKey() {
    var S = BR.core.S;
    if (!S.lic || !S.lic.device) return '';
    return digest(S.lic.device + '#' + fingerprint())
      .then(function (h) { return h.slice(0, 16).toUpperCase(); });
  }
  /* الكود المتوقع للجهاز ده */
  function expectedFor(devKey) {
    return digest(SECRET + '|' + String(devKey || '').toUpperCase())
      .then(function (h) { return base32ish(h, CODE_LEN); });
  }
  function hashOfCode(code) {
    return digest('C|' + normCode(code)).then(function (h) { return h; });
  }

  /* ---------- الحالة ---------- */
  function ensure() {
    var S = BR.core.S;
    if (!S.lic) S.lic = {};
    if (!S.lic.install) S.lic.install = C.todayISO();
    if (!S.lic.device) {
      var a = new Uint8Array(12);
      if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a);
      else for (var i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256);
      S.lic.device = hexOf(a);
      BR.core.save();
    }
    return S.lic;
  }

  function trialInfo() {
    var S = BR.core.S;
    var start = (S.lic && S.lic.install) || C.todayISO();
    var used = C.dayIndex(start, C.todayISO());   /* 0 = أول يوم */
    if (used < 0) used = 0;
    var left = TRIAL_DAYS - used;
    return { start: start, used: used, left: Math.max(0, left), days: TRIAL_DAYS, expired: left <= 0 };
  }

  /* mode: 'trial' | 'licensed' | 'readonly' */
  function state() {
    var S = BR.core.S;
    ensure();
    var t = trialInfo();
    if (S.lic.codeHash) {
      /* الترخيص متخزن كـhash. لازم نتأكد إنه يخص الجهاز الحالي:
         لو البصمة اتغيرت، الكود المتوقع بيتغير وبالتالي مش هيتطابق. */
      if (S.lic.deviceKeyHash) {
        return deviceKey().then(function (dk) {
          return digest('K|' + dk).then(function (h) {
            if (h === S.lic.deviceKeyHash) {
              return { mode: 'licensed', trial: t, deviceKey: dk };
            }
            return { mode: 'readonly', trial: t, deviceKey: dk, reason: 'device' };
          });
        });
      }
      return { mode: 'readonly', trial: t, reason: 'device' };
    }
    return deviceKey().then(function (dk) {
      return { mode: t.expired ? 'readonly' : 'trial', trial: t, deviceKey: dk };
    });
  }

  var last = { mode: 'trial', trial: { left: TRIAL_DAYS, days: TRIAL_DAYS, expired: false }, deviceKey: '' };

  function refresh() {
    return state().then(function (s) {
      last = s;
      BR.core.saveSoon();
      return s;
    });
  }
  function canWrite() { return last.mode !== 'readonly'; }

  /* ---------- التفعيل ---------- */
  function activate(code) {
    var clean = normCode(code);
    if (clean.length < CODE_LEN) return Promise.resolve({ ok: false, why: 'short' });
    return deviceKey().then(function (dk) {
      return expectedFor(dk).then(function (exp) {
        return hashOfCode(clean).then(function (h) {
          return expectedFor(dk).then(function (e2) {
            return hashOfCode(exp).then(function (hexp) {
              if (h !== hexp) return { ok: false, why: 'wrong' };
              var S = BR.core.S;
              S.lic.codeHash = h;
              S.lic.deviceKeyHash = null;
              return digest('K|' + dk).then(function (k) {
                S.lic.deviceKeyHash = k;
                S.lic.activatedAt = new Date().toISOString();
                BR.core.save();
                last = { mode: 'licensed', trial: trialInfo(), deviceKey: dk };
                return { ok: true };
              });
            });
          });
        });
      });
    });
  }

  function priceLine() {
    return PRICE_TEXT ? String(PRICE_TEXT) : 'السعر لسه ما اتحددش';
  }

  BR.lic = {
    PRICE_TEXT: PRICE_TEXT,
    TRIAL_DAYS: TRIAL_DAYS,
    SECRET: SECRET,
    ALPHABET: ALPHABET,
    CODE_LEN: CODE_LEN,
    ensure: ensure, state: state, refresh: refresh,
    canWrite: canWrite,
    trial: trialInfo,
    deviceKey: deviceKey, expectedFor: expectedFor, hashOfCode: hashOfCode,
    fmtCode: fmtCode, normCode: normCode,
    activate: activate, priceLine: priceLine,
    last: function () { return last; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
