/* ============================================================
   TANTAWE — license core
   Same file in every program. The only thing that changes is the
   CFG block at the top.

   Activation is a signed code: the seller signs (product, customer,
   type, expiry, device) with a private key that never leaves his
   machine. The program carries only the public key and checks the
   signature locally with WebCrypto. No server call at activation or
   at run time, and the customer's data never leaves his device.

   The 15-day trial is kept in IndexedDB (primary) and localStorage
   (second copy); the earliest start wins. A clock moved backwards is
   detected. This is a bar against casual tampering, not against
   someone with the device and devtools open - offline has no better
   answer, and that is deliberate: no punishing honest customers.
   ============================================================ */
(function (root) {
  'use strict';

  var LIC = {};
  var CFG = {
    product: 'BROILER',
    productName: 'عنبر',
    store: 'tantawe-license-broiler',
    trialDays: 15,
    priceMonth: 5,
    priceLife: 150,
    wa: '201028438896'
  };
  /* Public key only. The private key stays with the seller. */
  var PUB_SPKI = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEpsPVTU6eGagiDyhRvbehMbfYymQQE+HRIoHTRf7VvGeg30kFpyPwOV5Z4aLh8o09yMt21p61Ac+RL+HM8HvLMA==';

  var PREFIX = 'TW1', SEP = '.';
  var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  /* ---------- helpers ---------- */
  function bytesOf(s) { return new TextEncoder().encode(String(s)); }
  function hexOf(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  function b64uToBytes(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function subtle() { return (root.crypto && root.crypto.subtle) || null; }
  function weak(str) {
    var h1 = 0x811c9dc5, h2 = 0x1000193, h3 = 0x9e3779b9;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = (h1 ^ ch) * 16777619 >>> 0;
      h2 = (h2 + ch * 31) >>> 0;
      h3 = ((h3 ^ ch) + (h3 << 5) + (h3 >> 2)) >>> 0;
    }
    return (h1.toString(16) + h2.toString(16) + h3.toString(16) + '00000000').slice(0, 32);
  }
  function digest(str) {
    var s = subtle();
    if (s && s.digest) {
      return s.digest('SHA-256', bytesOf(str)).then(hexOf).catch(function () { return weak(str); });
    }
    return Promise.resolve(weak(str));
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /* يوم واحد بعد تاريخ: للحراسة بتاعة قفزة الساعة لقدام */
  function addDaysISO(s, n) {
    var t = Date.parse(String(s) + 'T00:00:00');
    if (isNaN(t)) return s;
    var d = new Date(t + n * 86400000);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function dayIndex(a, b) {
    var x = Date.parse(a + 'T00:00:00'), y = Date.parse(b + 'T00:00:00');
    if (isNaN(x) || isNaN(y)) return 0;
    return Math.round((y - x) / 86400000);
  }
  function randHex(n) {
    var a = new Uint8Array(n);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return hexOf(a);
  }

  /* ---------- device id ----------
     Built from things that stay put on one machine: platform, language,
     timezone, screen size, core count. Not the browser version and not a
     random number in storage, so a browser update or clearing site data
     does not break a paying customer's licence. Another device = another id. */
  var cachedDevice = null;
  LIC.deviceId = function () {
    if (cachedDevice) return Promise.resolve(cachedDevice);
    var n = root.navigator || {}, sc = root.screen || {};
    var tz = '';
    try { tz = (root.Intl && Intl.DateTimeFormat().resolvedOptions().timeZone) || ''; } catch (e) { }
    var parts = [
      n.platform || '', n.language || '', (n.languages || []).slice(0, 3).join(','), tz,
      (sc.width || 0) + 'x' + (sc.height || 0) + '@' + (root.devicePixelRatio || 1),
      n.hardwareConcurrency || 0, n.deviceMemory || 0, n.maxTouchPoints || 0,
      (n.userAgent || '').indexOf('Mobile') >= 0 ? 'm' : 'd'
    ].join('|');
    return digest('DEV|' + CFG.product + '|' + parts).then(function (h) {
      var out = '';
      for (var i = 0; i < 8; i++) out += ALPHA.charAt(parseInt(h.substr(i * 2, 2), 16) % ALPHA.length);
      cachedDevice = out;
      return out;
    });
  };
  LIC.fmtDevice = function (id) { return String(id || '').replace(/(.{4})(?=.)/g, '$1-'); };

  /* ---------- the code ----------
     payload: 1|PRODUCT|customer|type|expiry|device|issued|serial
     signed bytes = the payload string itself, UTF-8. */
  function splitCode(code) {
    var raw = String(code || '').replace(/\s+/g, '');
    if (!raw) return null;
    var bits = raw.split(SEP);
    if (bits.length !== 3) return null;
    if (String(bits[0]).toUpperCase() !== PREFIX) return null;
    return { payload: bits[1], sig: bits[2] };
  }
  LIC.parse = function (code) {
    var p = splitCode(code);
    if (!p) return null;
    var txt;
    try { txt = new TextDecoder().decode(b64uToBytes(p.payload)); } catch (e) { return null; }
    var f = txt.split('|');
    if (f.length < 8) return null;
    return {
      v: f[0], product: f[1], customer: f[2], type: f[3],
      expiry: f[4], device: f[5], issued: f[6], serial: f[7],
      text: txt, payload: p.payload, sig: p.sig
    };
  };

  function importPub() {
    var s = subtle();
    if (!s) return Promise.reject(new Error('no-subtle'));
    if (LIC._pub) return Promise.resolve(LIC._pub);
    return s.importKey('spki', b64uToBytes(PUB_SPKI), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      .then(function (k) { LIC._pub = k; return k; });
  }

  /* signature first, then product, then device, then the date */
  LIC.verify = function (code) {
    var lic = LIC.parse(code);
    if (!lic) return Promise.resolve({ ok: false, why: 'format' });
    if (String(lic.product).toUpperCase() !== CFG.product) {
      return Promise.resolve({ ok: false, why: 'product', lic: lic });
    }
    var data = bytesOf(lic.text), sig;
    try { sig = b64uToBytes(lic.sig); } catch (e) { return Promise.resolve({ ok: false, why: 'format' }); }
    var s = subtle();
    if (!s) return Promise.resolve({ ok: false, why: 'nobrowser', lic: lic });
    return importPub().then(function (key) {
      return s.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sig, data);
    }).then(function (good) {
      if (!good) return { ok: false, why: 'signature', lic: lic };
      return LIC.deviceId().then(function (dev) {
        if (lic.device && lic.device !== '*' && String(lic.device).toUpperCase() !== String(dev).toUpperCase()) {
          return { ok: false, why: 'device', lic: lic, device: dev };
        }
        if (lic.type !== 'l' && lic.expiry && dayIndex(todayISO(), lic.expiry) < 0) {
          return { ok: false, why: 'expired', lic: lic };
        }
        return { ok: true, lic: lic, device: dev };
      });
    }).catch(function () { return { ok: false, why: 'browser', lic: lic }; });
  };

  /* ---------- storage: IndexedDB primary, localStorage a copy ---------- */
  function lsKey() { return CFG.store + '.state'; }
  function lsGet() {
    try { return JSON.parse(localStorage.getItem(lsKey()) || 'null'); } catch (e) { return null; }
  }
  function lsSet(v) {
    try { localStorage.setItem(lsKey(), JSON.stringify(v)); } catch (e) { }
  }
  function idbOpen() {
    return new Promise(function (res) {
      var idb = root.indexedDB;
      if (!idb) return res(null);
      var req;
      try { req = idb.open(CFG.store, 1); } catch (e) { return res(null); }
      req.onupgradeneeded = function () {
        try { req.result.createObjectStore('kv'); } catch (e) { }
      };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { res(null); };
      setTimeout(function () { res(null); }, 1500);
    });
  }
  function idbGet(key) {
    return idbOpen().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        try {
          var t = db.transaction('kv', 'readonly').objectStore('kv').get(key);
          t.onsuccess = function () { res(t.result === undefined ? null : t.result); };
          t.onerror = function () { res(null); };
        } catch (e) { res(null); }
      });
    });
  }
  function idbSet(key, val) {
    return idbOpen().then(function (db) {
      if (!db) return false;
      return new Promise(function (res) {
        try {
          var t = db.transaction('kv', 'readwrite').objectStore('kv').put(val, key);
          t.onsuccess = function () { res(true); };
          t.onerror = function () { res(false); };
        } catch (e) { res(false); }
      });
    });
  }

  function stamp(rec, secret) {
    return digest('R|' + secret + '|' + rec.start + '|' + rec.last + '|' + (rec.lic || '')).then(function (h) {
      return h.slice(0, 24);
    });
  }
  function readState() {
    return Promise.all([idbGet('secret'), idbGet('rec')]).then(function (r) {
      var secret = r[0], rec = r[1], local = lsGet();
      if (!secret) { secret = randHex(16); idbSet('secret', secret); }
      if (!rec && local) rec = local;
      if (!rec) return { secret: secret, rec: null };
      return stamp(rec, secret).then(function (h) {
        return { secret: secret, rec: rec, tampered: !!rec.sig && rec.sig !== h };
      });
    });
  }
  function writeState(secret, rec) {
    return stamp(rec, secret).then(function (h) {
      var copy = { start: rec.start, last: rec.last, lic: rec.lic || '', sig: h };
      lsSet(copy);
      return idbSet('rec', copy).then(function () { return copy; });
    });
  }

  /* ---------- state ---------- */
  LIC._last = { mode: 'trial', daysLeft: CFG.trialDays, expired: false };
  LIC.last = function () { return LIC._last; };

  LIC.state = function () {
    return LIC.deviceId().then(function (dev) {
      return readState().then(function (st) {
        var rec = st.rec || { start: todayISO(), last: todayISO(), lic: '' };
        var today = todayISO();
        /* clock moved back: keep the last day seen, so no days come back */
        var gap = dayIndex(rec.last || today, today);
        var rolled = gap < 0;
        /* آخر يوم مسجّل = الأبعد بين اللي شفناه والنهارده (max)، فأي قفزة
           بتتسجل مرة واحدة ومابتتكررش مع كل تشغيل في نفس اليوم.
           وقفزة أكبر من يوم بتتحسب يوم واحد بس: بنزحزح بداية التجربة
           بنفس الفرق الزيادة، فالمحصّل يزيد يوم واحد. */
        var last = rolled ? (rec.last || today) : today;
        var shift = (!rolled && gap > 1) ? gap - 1 : 0;
        if (shift > 0 && rec.start) rec.start = addDaysISO(rec.start, shift);
        if (!rec.start) rec.start = today;
        /* الساعة كانت مقدّمة وقت أول تشغيل (لسه مفيش يوم اتسجل): التجربة تبدأ من النهارده.
           لو التجربة بدأت فعلًا (start < last) ويوم النهارده قبل start، دي ساعة رجعت
           لورا — بتعالجها حراسة الرجوع فوق، ومفيش إعادة ضبط. */
        else if (dayIndex(today, rec.start) > 0 && rec.start === (rec.last || rec.start)) {
          rec.start = today;
          rec.last = today;
          last = today;
          rolled = false;
        }

        function finish(mode, extra) {
          var used = Math.max(0, dayIndex(rec.start, last));
          var left = Math.max(0, CFG.trialDays - used);
          var out = {
            mode: mode, device: dev, trialStart: rec.start, trialLast: last,
            used: used, daysLeft: left, expired: left <= 0,
            rolled: rolled, tampered: !!st.tampered,
            priceMonth: CFG.priceMonth, priceLife: CFG.priceLife,
            product: CFG.product, productName: CFG.productName
          };
          if (extra) for (var k in extra) out[k] = extra[k];
          return out;
        }

        var base = { start: rec.start, last: last, lic: rec.lic || '' };
        if (rec.lic) {
          return LIC.verify(rec.lic).then(function (v) {
            if (v.ok) {
              return writeState(st.secret, base).then(function () {
                var s = finish('licensed', { lic: v.lic });
                LIC._last = s;
                return s;
              });
            }
            /* a stored licence that stopped being valid: expired or moved device */
            if (v.why !== 'expired' && v.why !== 'device') base.lic = '';
            return writeState(st.secret, base).then(function () {
              var s = finish(v.why === 'device' ? 'device' : (v.why === 'expired' ? 'expired' : 'readonly'),
                { lic: v.lic, why: v.why });
              LIC._last = s;
              return s;
            });
          });
        }
        return writeState(st.secret, base).then(function () {
          var s = finish((CFG.trialDays - Math.max(0, dayIndex(rec.start, last))) > 0 ? 'trial' : 'readonly');
          LIC._last = s;
          return s;
        });
      });
    });
  };

  LIC.activate = function (code) {
    return LIC.verify(code).then(function (v) {
      if (!v.ok) return { ok: false, why: v.why, device: v.device, lic: v.lic };
      return readState().then(function (st) {
        var rec = st.rec || { start: todayISO(), last: todayISO() };
        rec.lic = String(code).replace(/\s+/g, '');
        rec.last = todayISO();
        return writeState(st.secret, rec).then(function () {
          return LIC.state();
        }).then(function (s) {
          return { ok: true, state: s, lic: v.lic };
        });
      });
    });
  };

  LIC.deactivate = function () {
    return readState().then(function (st) {
      var rec = st.rec || { start: todayISO(), last: todayISO() };
      rec.lic = '';
      return writeState(st.secret, rec).then(function () { return LIC.state(); });
    });
  };

  /* ---------- words ---------- */
  LIC.whyText = function (why) {
    var ar = {
      empty: 'اكتب كود التفعيل الأول.',
      format: 'الكود مش مكتوب صح. انسخه كامل من الرسالة.',
      signature: 'الكود مش صحيح — التوقيع مش مطابق. راجع الكود أو اطلب كود جديد.',
      product: 'الكود ده لبرنامج تاني، مش للبرنامج ده.',
      expired: 'الكود ده انتهى. جدد الاشتراك وهنبعتلك كود جديد.',
      device: 'الكود ده متسجل لجهاز تاني. ابعتلنا كود الجهاز اللي تحت وهنبعتلك كود إعادة تفعيل.',
      nobrowser: 'المتصفح ده مش بيدعم التحقق من التوقيع. حدّثه أو افتح البرنامج في كروم أو إيدج أو سفاري.',
      browser: 'المتصفح مش قادر يتحقق من الكود. جرّب تحديث الصفحة.'
    };
    return ar[why] || 'الكود مش صالح.';
  };
  LIC.typeText = function (t) {
    return ({ m: 'شهري', y: 'سنوي', l: 'دائم' })[t] || 'ترخيص';
  };
  LIC.priceLine = function () {
    if (!CFG.priceMonth && !CFG.priceLife) return 'السعر لسه ما اتحددش';
    var p = [];
    if (CFG.priceMonth) p.push(CFG.priceMonth + ' دولار في الشهر');
    if (CFG.priceLife) p.push(CFG.priceLife + ' دولار دائم');
    return p.join(' · ');
  };
  LIC.buyLink = function (type) {
    var txt = 'عايز أشتري ' + CFG.productName + ' — ترخيص ' + (type === 'l' ? 'دائم' : 'شهري');
    return 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(txt);
  };

  LIC.CFG = CFG;
  root.TANTAWE_LIC = LIC;
})(typeof window !== 'undefined' ? window : globalThis);

/* ============================================================
   عنبر — ربط الترخيص بالبرنامج
   نفس نواة الترخيص بالظبط اللي في السنتر والـERP؛ اللي بيتغيّر
   هنا هو اسم المنتج والسعر وشكل الشاشة.
   ============================================================ */
(function (root) {
  'use strict';
  var LIC = root.TANTAWE_LIC;
  if (!LIC) return;
  var DEMO = !!root.BR_DEMO;
  var BR = root.BR;
  var TRIAL = LIC.CFG.trialDays;
  var view = { mode: 'trial', trial: { left: TRIAL, days: TRIAL, expired: false }, deviceKey: '', why: '', lic: null };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  function map(s) {
    view = {
      mode: s.mode === 'licensed' ? 'licensed' : (s.mode === 'trial' ? 'trial' : 'readonly'),
      trial: { left: s.daysLeft, days: TRIAL, expired: s.expired },
      deviceKey: s.device || '',
      why: s.why || '',
      lic: s.lic || null,
      raw: s
    };
    return view;
  }

  /* ---------- الشكل اللي البرنامج بيتوقعه ---------- */
  var API = {
    TRIAL_DAYS: TRIAL,
    CODE_LEN: 12,
    priceLine: function () { return LIC.priceLine(); },
    fmtCode: function (d) { return LIC.fmtDevice(d); },
    normCode: function (s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); },
    last: function () { return view; },
    ensure: function () { },
    refresh: function () {
      return LIC.state().then(function (s) { map(s); return view; });
    },
    state: function () { return API.refresh(); },
    canWrite: function () {
      if (DEMO) return true;
      return view.mode !== 'readonly';
    },
    activate: function (code) {
      return LIC.activate(code).then(function (r) {
        if (r.ok) map(r.state);
        return { ok: r.ok, why: r.why, device: r.device, lic: r.lic };
      });
    },
    deviceKey: function () { return LIC.deviceId(); },
    expectedFor: function () { return Promise.resolve(''); },
    hashOfCode: function () { return Promise.resolve(''); }
  };
  root.BR = BR || {};
  BR.lic = API;

  /* لينك واتساب جاهز فيه كود الجهاز واسم البرنامج */
  function waDevice() {
    var txt = 'كود الجهاز بتاع ' + LIC.CFG.productName + ': ' + LIC.fmtDevice(view.deviceKey) + ' — عايز كود تفعيل';
    return 'https://wa.me/' + LIC.CFG.wa + '?text=' + encodeURIComponent(txt);
  }

  /* ---------- شاشة التفعيل ----------
     بتحل محل الشاشة القديمة: نفس المكان، بس رسالة واضحة لكل حالة
     (كود غلط / منتهي / لبرنامج تاني / لجهاز تاني) + السعر وزرار شراء. */
  function sheet() {
    var U = BR.ui;
    if (!U) return;
    var s = view.raw || {};
    var dev = LIC.fmtDevice(view.deviceKey);
    var status = view.mode === 'licensed'
      ? 'مفعّل' + (view.lic && view.lic.customer ? ' — ' + esc(view.lic.customer) : '') +
        (view.lic && view.lic.type === 'l' ? ' · دائم' : (view.lic && view.lic.expiry ? ' · لحد ' + esc(view.lic.expiry) : ''))
      : (view.mode === 'trial' ? 'تجربة — فاضل ' + view.trial.left + ' يوم من ' + TRIAL : 'التجربة خلصت — وضع القراءة');
    var html = '<form data-f="lic" autocomplete="off">' +
      '<div class="lic-row"><span>الحالة</span><b>' + status + '</b></div>' +
      '<div class="lic-row"><span>كود الجهاز</span><b dir="ltr" class="lic-key">' + esc(dev) + '</b></div>' +
      '<div class="lic-row"><span>السعر</span><b>' + esc(LIC.priceLine()) + '</b></div>' +
      '<div class="lic-row"><span>البناء</span><b dir="ltr">' + esc(root.BUILD || '—') + '</b></div>' +
      (view.mode === 'licensed'
        ? '<p class="sheet-p">البرنامج مفعّل على الجهاز ده. لو غيّرت الجهاز ابعتلنا كود الجهاز اللي فوق وهنبعتلك كود إعادة تفعيل.</p>'
        : '<p class="sheet-p">اكتب كود التفعيل اللي وصلك. الكود ده بيخص الجهاز ده، وبيشتغل من غير إنترنت.</p>' +
          U.field({ label: 'كود التفعيل', name: 'code', type: 'text', placeholder: 'TW1....', autofocus: true }) +
          '<div class="form-err" hidden></div>' +
          '<p class="sheet-p" style="margin-top:10px"><a href="' + LIC.buyLink('l') + '" target="_blank" rel="noopener">اشتري ترخيص — ' + esc(LIC.priceLine()) + '</a></p>' +
          '<p class="sheet-p"><a href="' + waDevice() + '" target="_blank" rel="noopener">كلّم صاحب النظام على واتساب</a></p>') +
      '</form>';
    U.sheet({
      title: 'الترخيص والتفعيل',
      html: html,
      ok: view.mode === 'licensed' ? 'تمام' : 'فعّل',
      onOk: function (wrap, close) {
        if (view.mode === 'licensed') return true;
        var form = wrap.querySelector('[data-f="lic"]');
        var err = wrap.querySelector('.form-err');
        var input = form.querySelector('[name="code"]');
        var code = (input && input.value || '').trim();
        if (!code) { err.textContent = LIC.whyText('empty'); err.hidden = false; return false; }
        API.activate(code).then(function (r) {
          if (!r.ok) {
            err.textContent = LIC.whyText(r.why) + (r.why === 'device' && r.device ? ' كود الجهاز ده: ' + LIC.fmtDevice(r.device) : '');
            err.hidden = false;
            return;
          }
          close();
          BR.app.render();
          U.toast('تم التفعيل، البرنامج رجع للتسجيل', 'ok');
        });
        return false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (BR && BR.act) BR.act.activate = sheet;
    API.refresh();
  });

  BR.lic.sheet = sheet;
})(typeof window !== 'undefined' ? window : globalThis);
