/* ============================================================
   MADAR — app.js
   Storage, the code gate, the router, and the shell around the
   views. Everything the program knows lives in one JSON object in
   this browser; nothing is sent anywhere.
   ============================================================ */
(function () {
  'use strict';
  var C = window.MADAR, UI = window.UI, esc = UI.esc;
  var KEY = 'madar.center.v1';
  var UNLOCK = 'madar.unlocked';
  var THEME_KEY = 'madar.theme';

  var App = { S: null, ui: { filter: 'all', term: '' }, route: null };
  window.App = App;

  /* ============================================================
     storage
     ============================================================ */
  function normalise(s) {
    var blank = C.blankState();
    if (!s || typeof s !== 'object') return blank;
    ['teachers', 'groups', 'students', 'enrollments', 'payments', 'attendance', 'expenses'].forEach(function (k) {
      if (!Array.isArray(s[k])) s[k] = [];
    });
    s.settings = Object.assign({}, blank.settings, s.settings || {});
    s.v = s.v || 1;
    // an enrollment written before price history existed still works
    s.enrollments.forEach(function (e) {
      if (!Array.isArray(e.priceChanges)) e.priceChanges = [];
      if (typeof e.priceP !== 'number') e.priceP = 0;
    });
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return C.blankState();
      return normalise(JSON.parse(raw));
    } catch (e) {
      return C.blankState();
    }
  }

  function save() {
    /* الترخيص: بعد التجربة البرنامج بيفتح وبيتصدّر، بس الحفظ الجديد بيقف */
    if (window.MADAR_LIC && !window.MADAR_LIC.canWrite()) {
      if (window.MADAR_LIC.sheet) window.MADAR_LIC.sheet();
      return false;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(App.S));
      return true;
    } catch (e) {
      UI.toast('مش قادر يحفظ على الجهاز. المساحة ممكن تكون امتلت.', { kind: 'bad', ms: 6000 });
      return false;
    }
  }

  App.save = save;

  App.commit = function (msg, after, undo) {
    /* لو الحفظ مقفول (التجربة خلصت والترخيص مش مفعّل): بنرجّع الذاكرة
       للي متخزن فعلًا، وبنفتح شاشة الترخيص — ومفيش أي رسالة نجاح كاذبة */
    if (window.MADAR_LIC && !window.MADAR_LIC.canWrite()) {
      App.S = load();
      render();
      if (window.MADAR_LIC.sheet) window.MADAR_LIC.sheet();
      return;
    }
    save();
    render();
    if (msg) {
      UI.toast(msg, undo ? { kind: 'ok', action: { label: 'تراجع', fn: undo } } : { kind: 'ok' });
    }
    if (after) after();
  };

  App.replace = function (data) {
    App.S = normalise(data);
    save();
    render();
  };

  App.wipe = function () {
    var code = App.S.settings.codeHash, salt = App.S.settings.codeSalt;
    App.S = C.blankState();
    App.S.settings.codeHash = code;
    App.S.settings.codeSalt = salt;
    save();
    go('#/');
  };

  /* ============================================================
     the code
     ============================================================ */
  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function randHex(n) {
    var a = new Uint8Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return toHex(a.buffer);
  }
  // Fallback for browsers where the page is not a secure context: a plain
  // iterated string hash. The code is a door, not encryption of the books.
  function weakHash(code, salt) {
    var s = salt + '|' + code + '|' + salt, h1 = 0x811c9dc5, h2 = 0x1000193;
    for (var i = 0; i < s.length; i++) {
      h1 = (h1 ^ s.charCodeAt(i)) * 16777619 >>> 0;
      h2 = (h2 + s.charCodeAt(i) * (i + 7)) >>> 0;
      h2 = ((h2 << 5) | (h2 >>> 27)) >>> 0;
    }
    return 'w' + h1.toString(16) + h2.toString(16);
  }

  function hashCode(code, salt) {
    if (!(window.crypto && crypto.subtle && crypto.subtle.importKey)) {
      return Promise.resolve(weakHash(code, salt));
    }
    var enc = new TextEncoder();
    var saltBytes = new Uint8Array((salt.match(/.{2}/g) || []).map(function (h) { return parseInt(h, 16); }));
    return crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: saltBytes, iterations: 150000, hash: 'SHA-256' }, key, 256);
      })
      .then(toHex)
      .catch(function () { return weakHash(code, salt); });
  }

  App.verifyCode = function (code) {
    var s = App.S.settings;
    if (!s.codeHash) return Promise.resolve(false);
    return hashCode(code, s.codeSalt).then(function (h) { return h === s.codeHash; });
  };

  App.setCode = function (code) {
    var salt = randHex(16);
    return hashCode(code, salt).then(function (h) {
      App.S.settings.codeHash = h;
      App.S.settings.codeSalt = salt;
      save();
    });
  };

  /* ============================================================
     the recovery phrase
     Twelve words, shown once at setup. They are not a password for
     the program: they are the only way back in if the code is lost.
     ============================================================ */
  var WORDS = ('بيت باب شمس قمر نجم بحر جبل شجر ورد عسل لبن خبز ملح سكر شاي قلم ' +
    'كتاب ورق حبر مكتب كرسي طاولة شباك سلم مفتاح ساعة مرايا سرير بطانية وسادة سجادة ستارة ' +
    'حصان قطة كلب عصفور سمكة نحلة فراشة نملة جمل بطة ديك خروف بقرة أسد فيل غزال ' +
    'تفاح موز عنب تين رمان برتقال ليمون فراولة بطيخ خيار طماطم بصل ثوم جزر بامية ملوخية ' +
    'قمح أرز شوفان عدس فول زيت سمن جبن بيض لحم دجاج سمك فلفل كمون قرفة زعتر ' +
    'مدرسة مدرس طالب درس واجب امتحان درجة فصل سبورة حصة ملعب كورة هدف ميدان جري سباق ' +
    'طريق شارع عربية أتوبيس قطر طيارة سفينة دراجة محطة تذكرة شنطة صندوق زجاجة كوب طبق ملعقة ' +
    'مطر شمسية سحاب ريح ثلج نار ماء تراب رمل حجر حديد خشب ذهب فضة قزاز قماش').split(/\s+/);

  function randInt(n) {
    var a = new Uint32Array(1);
    if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(a); return a[0] % n; }
    return Math.floor(Math.random() * n);
  }

  /* ١٢ كلمة مختلفة مضمونة: بنخلط الفهارس وناخد أول ١٢، مش بنسحب بالتكرار.
     السحب بالتكرار كان بيطلع كلمة مكررة في ~٤٠٪ من المجموعات، والعميل بيتسأل
     «الكلمة رقم ٣» و«رقم ٧» فيفتكره غلط في الورقة. نفس القايمة ونفس الشكل. */
  function makePhrase() {
    var idx = [], i, j, k, t;
    for (i = 0; i < WORDS.length; i++) idx.push(i);
    for (j = idx.length - 1; j > 0; j--) {
      k = randInt(j + 1);
      t = idx[j]; idx[j] = idx[k]; idx[k] = t;
    }
    var out = [];
    for (i = 0; i < 12; i++) out.push(WORDS[idx[i]]);
    return out;
  }

  // people type what they wrote: fix the small differences that do not change the word
  function normWord(w) {
    return String(w || '')
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\u0640/g, '')
      .replace(/[^\u0621-\u064A]/g, '')
      .trim();
  }
  function normPhrase(txt) {
    return String(txt || '').split(/[\s,،]+/).map(normWord).filter(Boolean).join(' ');
  }

  App.makePhrase = makePhrase;
  App.normPhrase = normPhrase;

  App.setRecovery = function (words) {
    var salt = randHex(16);
    return hashCode(normPhrase(words.join(' ')), salt).then(function (h) {
      App.S.settings.recoveryHash = h;
      App.S.settings.recoverySalt = salt;
      save();
    });
  };

  App.checkRecovery = function (text) {
    var s = App.S.settings;
    if (!s.recoveryHash) return Promise.resolve(false);
    var n = normPhrase(text);
    if (n.split(' ').length !== 12) return Promise.resolve(false);
    return hashCode(n, s.recoverySalt).then(function (h) { return h === s.recoveryHash; });
  };

  function unlock() {
    try { sessionStorage.setItem(UNLOCK, '1'); } catch (e) { /* private mode */ }
  }
  function isUnlocked() {
    try { return sessionStorage.getItem(UNLOCK) === '1'; } catch (e) { return false; }
  }

  /* ============================================================
     theme
     ============================================================ */
  function applyTheme() {
    var t = App.S.settings.theme || 'light';
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0f1116' : '#f4f1ea');
  }
  window.ACT = window.ACT || {};
  window.ACT.theme = function () {
    App.S.settings.theme = (App.S.settings.theme === 'dark') ? 'light' : 'dark';
    applyTheme();
    save();
    render();
    UI.toast(App.S.settings.theme === 'dark' ? 'الوضع الليلي' : 'الوضع النهاري', { ms: 1400 });
  };
  window.ACT.lock = function () {
    try { sessionStorage.removeItem(UNLOCK); } catch (e) { }
    document.getElementById('app').hidden = true;
    showGate();
  };

  /* ============================================================
     the gate and the first run
     ============================================================ */
  function showGate() {
    var boot = document.getElementById('boot');
    if (boot) boot.hidden = true;
    var form = gateCard(gateInner());
    form.dataset.mode = 'gate';
    var inp = document.getElementById('gateCode');
    if (inp) setTimeout(function () { inp.focus(); }, 80);
  }

  function gateInner() {
    return '<div class="gate-mark"><svg><use href="#i-lock"/></svg></div>' +
      '<h1>' + esc(App.S.settings.centerName || 'مدار') + '</h1>' +
      '<p>أدخل كود الدخول</p>' +
      '<label class="field"><input class="input code-in" id="gateCode" type="password" inputmode="numeric" ' +
        'autocomplete="off" maxlength="12" placeholder="••••" aria-label="كود الدخول"></label>' +
      '<button class="btn primary block" type="submit">دخول</button>' +
      '<div class="gate-err" id="gateErr" role="alert"></div>' +
      '<div class="gate-foot">الكود ده باب، مش تشفير: البيانات على الجهاز ده زي ما هي. ' +
        '<a href="#" data-act="gate-recover">نسيت الكود؟</a></div>';
  }

  var pending = { words: null, ask: [] };

  /* كل شاشة في البوابة بتتبني من الأول جوه #gate، فمفيش أي عنصر قديم
     بيفضل متشاور عليه بعد ما المحتوى يتغيّر (ده اللي كان بيكسر زرار «قفل»). */
  function gateCard(inner) {
    var gate = document.getElementById('gate');
    gate.hidden = false;
    gate.innerHTML = '<form class="gate-card" id="gateForm" data-form="gate" autocomplete="off">' + inner + '</form>';
    return document.getElementById('gateForm');
  }

  function showSetup() {
    document.getElementById('boot').hidden = true;
    var gate = document.getElementById('gate');
    gate.hidden = false;
    var form = gateCard(
      '<div class="gate-mark"><svg><use href="#i-spark"/></svg></div>' +
      '<h1>أهلاً بيك في مدار</h1>' +
      '<p>ثلاث خطوات ونبدأ: اسم السنتر، كود يفتح البرنامج، وكود استرجاع.</p>' +
      '<div class="field" style="text-align:right"><label for="suName">اسم السنتر</label>' +
        '<input class="input" id="suName" placeholder="مثال: سنتر النور" maxlength="60" required></div>' +
      '<div class="field" style="text-align:right"><label for="suPhone">تليفون السنتر (اختياري)</label>' +
        '<input class="input num" id="suPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
      '<div class="form-2">' +
        '<div class="field" style="text-align:right"><label for="suCode">كود الدخول</label>' +
          '<input class="input code-in" id="suCode" type="password" inputmode="numeric" maxlength="12" placeholder="••••" required></div>' +
        '<div class="field" style="text-align:right"><label for="suCode2">تأكيد الكود</label>' +
          '<input class="input code-in" id="suCode2" type="password" inputmode="numeric" maxlength="12" placeholder="••••" required></div>' +
      '</div>' +
      '<button class="btn primary block" type="submit" style="height:48px">ابدأ</button>' +
      '<div class="gate-err" id="gateErr" role="alert"></div>' +
      '<div class="gate-foot">الكود من 4 لـ 12 رقم. وهو باب للبرنامج، مش تشفير: البيانات بتتخزن على الجهاز ده زي ما هي، واللي يقعد على الجهاز ويعرف يفتح أدوات المتصفح يقدر يقراها. النسخة الاحتياطية هي اللي بتحميك من ضياع الشغل.</div>');
    form.dataset.mode = 'setup';
    setTimeout(function () {
      var i = document.getElementById('suName');
      if (i) i.focus();
    }, 80);
  }

  function showPhraseStep() {
    if (!pending || !pending.words) { showGate(); return; }
    var words = pending.words;
    var form = gateCard(
      '<div class="gate-mark"><svg><use href="#i-lock"/></svg></div>' +
      '<h1>كود الاسترجاع</h1>' +
      '<p>دول ١٢ كلمة، وهي مفتاح دائم للبرنامج — مش كود بيتصرف: أي حد يعرفهم يقدر يفتح البرنامج ويعمل كود دخول جديد، في أي وقت، لحد ما تعمل غيرهم. اكتبهم على ورق دلوقتي، وهيبانوا لك مرة واحدة بس.</p>' +
      '<div class="phrase">' + words.map(function (w, i) {
        return '<span><i>' + (i + 1) + '</i>' + esc(w) + '</span>';
      }).join('') + '</div>' +
      '<label class="check" style="justify-content:center;margin:14px 0 6px">' +
        '<input type="checkbox" id="phWrote"><span>كتبتهم على ورق في مكان أمين، مش صورة على التليفون</span></label>' +
      '<button class="btn primary block" type="button" data-act="phrase-next" style="height:48px">التالي</button>' +
      '<div class="gate-err" id="gateErr" role="alert"></div>' +
      '<div class="gate-foot">لو نسيت كود الدخول، الكلمات دي هي الطريقة الوحيدة ترجع لبياناتك. متحفظهمش في صورة ولا تبعتهم لحد — أي حد يشوفهم يقدر يفتح البرنامج. ولو حسيت إن حد شافهم، اعمل كود استرجاع جديد من الإعدادات: أي كلمات قديمة بتبطل على طول.</div>');
    form.dataset.mode = 'phrase';
  }

  function showPhraseCheck() {
    if (!pending || !pending.words) { showGate(); return; }
    var words = pending.words;
    var form = gateCard(
      '<div class="gate-mark"><svg><use href="#i-check2"/></svg></div>' +
      '<h1>نتأكد إنك كتبتهم</h1>' +
      '<p>اكتب الكلمات اللي طلبناها من الورقة.</p>' +
      pending.ask.map(function (pos) {
        return '<div class="field" style="text-align:right"><label for="ph' + pos + '">الكلمة رقم ' + (pos + 1) + '</label>' +
          '<input class="input" id="ph' + pos + '" data-pos="' + pos + '" autocomplete="off" spellcheck="false"></div>';
      }).join('') +
      '<button class="btn primary block" type="submit" style="height:48px">تأكيد وابدأ</button>' +
      '<div class="gate-err" id="gateErr" role="alert"></div>' +
      '<div class="gate-foot">لو مش عارف الكلمة، ارجع للورقة. مفيش طريقة تخطي الخطوة دي.</div>');
    form.dataset.mode = 'phrase-check';
    setTimeout(function () {
      var i = document.querySelector('[data-pos]');
      if (i) i.focus();
    }, 80);
  }

  function showRecover() {
    var gate = document.getElementById('gate');
    gate.hidden = false;
    var form = gateCard(
      '<div class="gate-mark"><svg><use href="#i-lock"/></svg></div>' +
      '<h1>استرجاع</h1>' +
      '<p>اكتب الـ١٢ كلمة اللي كتبتهم وقت التأسيس، وبعدها تحط كود جديد.</p>' +
      '<label class="field" style="text-align:right"><span>الكلمات الـ١٢</span>' +
        '<textarea class="input" id="rcWords" rows="3" placeholder="الكلمات بالترتيب، بينهم مسافة" style="height:auto;min-height:76px"></textarea></label>' +
      '<div class="form-2">' +
        '<div class="field" style="text-align:right"><label for="rcCode">كود جديد</label>' +
          '<input class="input code-in" id="rcCode" type="password" inputmode="numeric" maxlength="12" placeholder="••••"></div>' +
        '<div class="field" style="text-align:right"><label for="rcCode2">تأكيد الكود</label>' +
          '<input class="input code-in" id="rcCode2" type="password" inputmode="numeric" maxlength="12" placeholder="••••"></div>' +
      '</div>' +
      '<button class="btn primary block" type="submit" style="height:48px">استرجع وادخل</button>' +
      '<div class="gate-err" id="gateErr" role="alert"></div>' +
      '<div class="gate-foot"><a href="#" data-act="gate-back">رجوع للكود</a></div>');
    form.dataset.mode = 'recover';
    setTimeout(function () {
      var i = document.getElementById('rcWords');
      if (i) i.focus();
    }, 80);
  }

  window.ACT['gate-back'] = function (e) { showGate(); };
  window.ACT['gate-recover'] = function () { showRecover(); };
  window.ACT['phrase-next'] = function () {
    var box = document.getElementById('phWrote');
    var err = document.getElementById('gateErr');
    if (!box || !box.checked) { err.textContent = 'علّم إنك كتبتهم الأول'; return; }
    pending.ask = [];
    var pool = [];
    for (var i = 0; i < 12; i++) pool.push(i);
    while (pending.ask.length < 4) {
      var k = randInt(pool.length);
      pending.ask.push(pool.splice(k, 1)[0]);
    }
    pending.ask.sort(function (a, b) { return a - b; });
    showPhraseCheck();
  };

  /* one handler for both states of the gate form: first run, then unlock */
  window.ACT['form:gate'] = function (form) {
    var err = document.getElementById('gateErr');
    var mode = form.dataset.mode || 'gate';
    if (err) err.textContent = '';
    if ((mode === 'phrase' || mode === 'phrase-check') && (!pending || !pending.words)) { showGate(); return; }

    if (mode === 'setup') {
      var name = (document.getElementById('suName').value || '').trim();
      var phone = (document.getElementById('suPhone').value || '').trim();
      var c1 = (document.getElementById('suCode').value || '').trim();
      var c2 = (document.getElementById('suCode2').value || '').trim();
      if (!name) { err.textContent = 'اكتب اسم السنتر'; return; }
      if (!/^\d{4,12}$/.test(c1)) { err.textContent = 'الكود من 4 لـ 12 رقم'; return; }
      if (c1 !== c2) { err.textContent = 'الكود والتأكيد مش زي بعض'; return; }
      App.S.settings.centerName = name;
      App.S.settings.phone = phone;
      App.setCode(c1).then(function () {
        pending.words = makePhrase();
        save();
        showPhraseStep();
      });
      return;
    }

    if (mode === 'phrase-check') {
      var bad = false;
      pending.ask.forEach(function (pos) {
        var el = document.querySelector('[data-pos="' + pos + '"]');
        if (!el || normWord(el.value) !== normWord(pending.words[pos])) bad = true;
      });
      if (bad) { err.textContent = 'كلمة أو أكتر مش مطابقة. راجع الورقة.'; return; }
      App.setRecovery(pending.words).then(function () {
        pending.words = null;
        unlock();
        startApp();
        setTimeout(function () {
          UI.toast('تمام. كود الاسترجاع متسجل — لو نسيت الكود هتحتاجه.', { kind: 'ok', ms: 7000 });
        }, 300);
      });
      return;
    }

    if (mode === 'recover') {
      var words = (document.getElementById('rcWords').value || '').trim();
      var n1 = (document.getElementById('rcCode').value || '').trim();
      var n2 = (document.getElementById('rcCode2').value || '').trim();
      if (normPhrase(words).split(' ').length !== 12) { err.textContent = 'لازم ١٢ كلمة بالترتيب'; return; }
      if (!/^\d{4,12}$/.test(n1)) { err.textContent = 'الكود الجديد من 4 لـ 12 رقم'; return; }
      if (n1 !== n2) { err.textContent = 'الكود والتأكيد مش زي بعض'; return; }
      App.checkRecovery(words).then(function (okv) {
        if (!okv) { err.textContent = 'الكلمات مش مطابقة. جرّب تاني بالترتيب الصح.'; return; }
        return App.setCode(n1).then(function () {
          unlock();
          startApp();
          UI.toast('اتغير الكود ودخلت. غيّر النسخة الاحتياطية لو مش متأكد منها.', { kind: 'ok', ms: 7000 });
        });
      });
      return;
    }

    var code = (document.getElementById('gateCode').value || '').trim();
    if (!code) { err.textContent = 'اكتب الكود'; return; }
    App.verifyCode(code).then(function (okv) {
      if (okv) { unlock(); startApp(); return; }
      err.textContent = 'الكود غلط. جرّب تاني.';
      var g = document.getElementById('gate');
      g.classList.add('shake');
      setTimeout(function () { g.classList.remove('shake'); }, 400);
      var inp = document.getElementById('gateCode');
      if (inp) { inp.value = ''; inp.focus(); }
    });
  };

  /* ============================================================
     router
     ============================================================ */
  function parseHash() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var qs = '';
    var qi = h.indexOf('?');
    if (qi >= 0) { qs = h.slice(qi + 1); h = h.slice(0, qi); }
    var parts = h.split('/').filter(function (x) { return x !== ''; });
    var name = parts[0] || 'home';
    var id = parts[1] ? decodeURIComponent(parts[1]) : '';
    var q = {};
    qs.split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('=');
      q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    return { name: name, id: id, q: q };
  }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }
  App.go = go;

  var NAV = [
    { sec: 'اليوم' },
    { k: 'home', t: 'الرئيسية', i: 'home' },
    { k: 'attendance', t: 'التحضير', i: 'check' },
    { k: 'pay', t: 'دفعة جديدة', i: 'wallet' },
    { sec: 'الإدارة' },
    { k: 'students', t: 'الطلاب', i: 'users' },
    { k: 'groups', t: 'المجموعات', i: 'groups' },
    { k: 'payments', t: 'الدفعات', i: 'cash' },
    { k: 'arrears', t: 'المتأخرات', i: 'alert', count: 'arrears' },
    { sec: 'المال' },
    { k: 'reports', t: 'التقارير', i: 'chart' },
    { k: 'settings', t: 'الإعدادات', i: 'settings' }
  ];

  function renderNav(active) {
    var st = App.S;
    var owing = C.arrears(st, C.mNow()).count;
    var nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(function (n) {
      if (n.sec) return '<p class="nav-sec">' + esc(n.sec) + '</p>';
      var count = n.count === 'arrears' && owing ? '<span class="nav-count">' + owing + '</span>' : '';
      return '<a class="nav-item' + (active === n.k ? ' active' : '') + '" href="#/' + n.k + '">' +
        UI.icon(n.i, 'nav-ico') + '<span class="nav-label">' + esc(n.t) + '</span>' + count + '</a>';
    }).join('');

    var tabs = [
      { k: 'home', t: 'الرئيسية', i: 'home' },
      { k: 'students', t: 'الطلاب', i: 'users' },
      { k: 'pay', t: 'دفعة', i: 'plus' },
      { k: 'attendance', t: 'التحضير', i: 'check' },
      { k: 'reports', t: 'التقارير', i: 'chart' }
    ];
    document.getElementById('tabbar').innerHTML = tabs.map(function (t) {
      return '<button class="tab' + (t.k === 'pay' ? ' pay-tab' : '') + (active === t.k ? ' active' : '') + '" type="button" data-act="goto" data-go="#/' + t.k + '">' +
        UI.icon(t.i) + '<span>' + esc(t.t) + '</span></button>';
    }).join('');

    document.getElementById('sideCenter').textContent = st.settings.centerName || 'سنتر تعليمي';
    var rep = C.monthReport(st, C.mNow());
    document.getElementById('sideNote').innerHTML =
      '<b>' + esc(C.mLabel(C.mNow())) + '</b>' +
      'محصّل: ' + C.fmtP(rep.collectedP) + ' ج.م<br>' +
      'متأخرات: ' + C.fmtP(rep.arrearsP) + ' ج.م';
  }

  function render() {
    var r = parseHash();
    var view = window.VIEWS[r.name] || window.VIEWS.home;
    var out;
    try {
      out = view({ id: r.id, q: r.q });
    } catch (err) {
      out = {
        title: 'حصلت مشكلة', sub: '',
        body: '<div class="card pad"><b>الصفحة مش راضية تفتح.</b><p class="card-sub" style="margin-top:6px">جرّب ترجع للرئيسية. لو المشكلة فضلت، نزّل نسخة احتياطية من الإعدادات قبل أي حاجة.</p>' +
          '<div class="btn-row" style="margin-top:12px"><button class="btn primary" data-act="goto" data-go="#/">الرئيسية</button></div>' +
          '<pre style="margin-top:12px;font-size:11px;color:var(--muted);white-space:pre-wrap">' + esc(err && err.message) + '</pre></div>'
      };
    }
    var routeChanged = !App.route || App.route.name !== r.name || App.route.id !== r.id;
    App.route = r;
    document.getElementById('pageTitle').textContent = out.title || '';
    document.getElementById('pageSub').innerHTML = out.sub || '';
    document.getElementById('headAct').innerHTML = (out.actions || '') +
      '<button class="btn ghost icon" type="button" data-act="goto" data-go="#/settings" aria-label="الإعدادات">' + UI.icon('settings') + '</button>';
    var viewEl = document.getElementById('view');
    viewEl.innerHTML = out.body;
    renderNav(r.name === 'student' ? 'students' : r.name);
    if (routeChanged) window.scrollTo(0, 0);
  }
  App.render = render;

  /* ============================================================
     global actions
     ============================================================ */
  window.ACT = window.ACT || {};
  window.ACT.goto = function (btn) {
    var h = btn.dataset.go || '#/';
    if (btn.dataset.act === 'goto' && btn.tagName === 'A') return;
    go(h);
  };
  window.ACT['pay-new'] = function (btn) {
    go('#/pay' + (btn && btn.dataset && btn.dataset.id ? '?id=' + btn.dataset.id : ''));
  };

  /* click delegation */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var name = b.dataset.act;
    var fn = window.ACT[name];
    if (!fn) return;
    e.preventDefault();
    fn(b, e);
  });

  /* submit delegation */
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    var formName = f.dataset.form;
    /* البوابة والترخيص بيفضلوا شغالين؛ أي فورم بيكتب بيانات بيتقفل
       لما الحفظ يكون مقفول، وشاشة الترخيص هي اللي بتفتح */
    if (window.MADAR_LIC && !window.MADAR_LIC.canWrite() &&
      formName !== 'gate' && formName !== 'lic') {
      UI.closeModal();
      if (window.MADAR_LIC.sheet) window.MADAR_LIC.sheet();
      return;
    }
    var fn = window.ACT['form:' + formName];
    if (fn) fn(f, e);
  });

  /* route change */
  window.addEventListener('hashchange', function () {
    /* أي بحث بيتمسح لما تسيب شاشته: الرجوع بيبدأ من قايمة كاملة */
    var r = parseHash();
    if (r.name !== 'students') App.ui.term = '';
    if (!(r.name === 'pay' && !r.q.id)) App.ui.payTerm = '';
    if (App.S && !document.getElementById('app').hidden) render();
  });

  /* live search on the students page */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'stuSearch') {
      App.ui.term = t.value;
      var pos = t.selectionStart;
      render();
      var again = document.getElementById('stuSearch');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    }
    if (t.name === 'date' && t.form && t.form.dataset && t.form.dataset.form === 'payment') {
      var txt = document.getElementById('payDateText');
      if (txt) txt.innerHTML = 'التاريخ: <b>' + esc(UI.longDate(t.value)) + '</b>';
    }
    if (t.id === 'paySearch') {
      App.ui.payTerm = t.value;
      var p2 = t.selectionStart;
      render();
      var ag = document.getElementById('paySearch');
      if (ag) { ag.focus(); ag.setSelectionRange(p2, p2); }
    }
  });

  /* auto-lock after a stretch of no use */
  var idleTimer = null, lastAct = Date.now();
  function bumpActivity() { lastAct = Date.now(); }
  ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, bumpActivity, { passive: true });
  });
  setInterval(function () {
    var min = App.S && App.S.settings.lockMin;
    if (!min || !isUnlocked()) return;
    if (Date.now() - lastAct > min * 60000) {
      window.ACT.lock();
    }
  }, 20000);

  /* ============================================================
     start
     ============================================================ */
  function startApp() {
    document.getElementById('gate').hidden = true;
    document.getElementById('boot').hidden = true;
    document.getElementById('app').hidden = false;
    applyTheme();
    if (!location.hash) location.hash = '#/';
    render();
  }

  function boot() {
    App.S = load();
    applyTheme();
    if (!App.S.settings.codeHash) { showSetup(); return; }
    if (isUnlocked()) { startApp(); return; }
    showGate();
  }

  App.boot = boot;
  boot();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      /* بعنوان متغير: نفس الـsw بيفضل يتسجل تاني بنفس النطاق كل بناء،
         والنسخة بتتحكم من madar-v* جوه الملف نفسه */
      navigator.serviceWorker.register('/center/sw.js?v=madar-v11', { scope: '/center/' }).catch(function () { });
    });
  }
})();
