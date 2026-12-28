/* جنينة — تطبيق الحروف والأرقام وجدول الضرب
   أوفلاين بالكامل: كل الصور والأصوات جوّه التطبيق. */
(function () {
  'use strict';

  var GN = window.GN;
  var L = GN.letters, NUM = GN.numbers;
  var IMG = 'img/', AUD = 'audio/';
  var LS = 'genena.v1';
  var BOX_DAYS = [0, 1, 3, 7, 16, 35];
  var view = document.getElementById('view');
  var top = document.getElementById('top');
  var topTitle = document.getElementById('toptitle');
  var SPK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/></svg> ';
  var CHEV_R = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M9 5l7 7-7 7"/></svg>';
  var CHEV_L = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M15 5l-7 7 7 7"/></svg>';
  function plain(t) { return String(t).replace(/[\u064B-\u065F\u0670]/g, ''); }
  var PEOPLE = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><circle cx="9.5" cy="8" r="3"/><path d="M3.5 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9.2" r="2.3"/><path d="M16.2 14.4c.4-.1.9-.1 1.3-.1 2.6 0 4.7 2.1 4.7 4.7"/></svg> ';

  /* ---------------- تخزين التقدم ---------------- */
  var Store = {
    d: { items: {}, secs: 0, days: {}, tests: 0, fav: {}, set: { font: 1, night: 0, digits: 'ar' }, onboarded: 0 },
    load: function () {
      try {
        var raw = localStorage.getItem(LS);
        if (raw) {
          var p = JSON.parse(raw);
          if (p && p.items) {
            this.d.items = p.items;
            this.d.secs = p.secs || 0;
            this.d.days = p.days || {};
            this.d.tests = p.tests || 0;
            this.d.fav = p.fav || {};
            this.d.set = p.set || { font: 1, night: 0 };
            this.d.onboarded = p.onboarded || 0;
          }
        }
      } catch (e) {}
    },
    save: function () {
      try { localStorage.setItem(LS, JSON.stringify(this.d)); } catch (e) {}
    },
    item: function (id) {
      var it = this.d.items[id];
      if (!it) { it = this.d.items[id] = { box: 0, r: 0, w: 0, due: 0, seen: 0 }; }
      return it;
    },
    answer: function (id, ok) {
      var it = this.item(id);
      it.seen++;
      if (ok) {
        it.r++;
        it.box = Math.min(BOX_DAYS.length - 1, it.box + 1);
      } else {
        it.w++;
        it.box = Math.max(0, it.box - 1);
        it.box = 0;
      }
      it.due = Date.now() + BOX_DAYS[it.box] * 864e5;
      this.markDay();
      this.save();
    },
    markDay: function () {
      var k = dayKey(new Date());
      if (!this.d.days[k]) { this.d.days[k] = 1; this.save(); }
    },
    streak: function () {
      var n = 0, d = new Date();
      if (!this.d.days[dayKey(d)]) d.setDate(d.getDate() - 1);
      while (this.d.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    reset: function () {
      this.d = { items: {}, secs: 0, days: {}, tests: 0, fav: {}, set: this.d.set, onboarded: 1 };
      this.save();
    }
  };

  function dayKey(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  /* ---------------- الأصوات ---------------- */
  var Sound = {
    on: true,
    cache: {},
    ctx: null,
    play: function (src) {
      if (!this.on || !src) return;
      try {
        var a = this.cache[src];
        if (!a) { a = this.cache[src] = new Audio(src); a.preload = 'auto'; }
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    },
    /* لو الملف مش موجود: نطق من المتصفح لو متاح، وإلا نسكت — من غير أي رسالة */
    speak: function (text) {
      if (!this.on || !text) return;
      try {
        var s = window.speechSynthesis;
        if (!s || typeof SpeechSynthesisUtterance === 'undefined') return;
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar-EG';
        u.rate = 0.85;
        u.pitch = 1.05;
        var vs = s.getVoices() || [];
        for (var i = 0; i < vs.length; i++) {
          if ((vs[i].lang || '').toLowerCase().indexOf('ar') === 0) { u.voice = vs[i]; break; }
        }
        s.cancel();
        s.speak(u);
      } catch (e) {}
    },
    tone: function (kind) {
      if (!this.on) return;
      try {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        if (!this.ctx) this.ctx = new C();
        var c = this.ctx, t = c.currentTime;
        var notes = kind === 'ok' ? [660, 880] : [300, 220];
        for (var i = 0; i < notes.length; i++) {
          var o = c.createOscillator(), g = c.createGain();
          o.type = 'sine';
          o.frequency.value = notes[i];
          g.gain.setValueAtTime(0.0001, t + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.14, t + i * 0.09 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.22);
          o.connect(g); g.connect(c.destination);
          o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.26);
        }
      } catch (e) {}
    }
  };

  /* ---------------- أدوات ---------------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function letterName(i) { return L[i].name; }

  function setTop(title, showBack) {
    if (title === null) { top.hidden = true; topTitle.textContent = ''; return; }
    top.hidden = false;
    topTitle.textContent = title || '';
    document.getElementById('back').style.visibility = showBack === false ? 'hidden' : 'visible';
  }

  function go(hash) {
    if (('#' + hash) === location.hash) route();
    else location.hash = hash;
  }

  /* ---------------- محرّك التكرار الذكي ---------------- */
  function keyL(i) { return 'L' + i; }
  function keyN(n) { return 'N' + n; }
  function keyM(a, b) { return 'M' + a + 'x' + b; }

  function boxOf(id) {
    var it = Store.d.items[id];
    return it ? it.box : -1;
  }
  /* يرتّب: اللي مستحق مراجعة الأول، وبعده اللي لسه ما اتشافش، وبعده الضعيف */
  function orderIds(ids) {
    var now = Date.now();
    return ids.map(function (id) {
      var it = Store.d.items[id];
      var score;
      if (!it || !it.seen) score = 1000 + rnd(200);
      else if (it.due <= now) score = -2000 + (it.w * 40) - (it.r * 5) + rnd(120);
      else score = 2000 + (it.box * -10) + rnd(300);
      return { id: id, s: score };
    }).sort(function (a, b) { return a.s - b.s; }).map(function (o) { return o.id; });
  }

  function allLetterIds() { var a = []; for (var i = 0; i < L.length; i++) a.push(keyL(i)); return a; }
  function allNumberIds() { var a = []; for (var i = 0; i < NUM.length; i++) a.push(keyN(NUM[i].n)); return a; }
  function allMulIds() {
    var a = [];
    for (var x = 1; x <= 12; x++) for (var y = 1; y <= 12; y++) a.push(keyM(x, y));
    return a;
  }

  function mastery(ids) {
    var m = 0, p = 0;
    for (var i = 0; i < ids.length; i++) {
      var b = boxOf(ids[i]);
      if (b >= 3) m++;
      if (b >= 1) p++;
    }
    return { m: m, p: p, total: ids.length };
  }

  /* ---------------- الصفحة الرئيسية ---------------- */
  function viewHome() {
    setTop('جنينة', false);
    var lm = mastery(allLetterIds()), nm = mastery(allNumberIds()), tm = mastery(allMulIds());
    var secs = [
      { id: 'letters', m: lm },
      { id: 'numbers', m: nm },
      { id: 'tables', m: tm }
    ];
    var h = '' +
      '<section class="hero">' +
      '<img src="' + IMG + 'hero.webp" alt="">' +
      '<div class="ov"></div>' +
      '<div class="ht"><h1>جنينة</h1><p>حروفي وأرقامي</p></div>' +
      '</section>' +
      '<div class="searchbox"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="دوّر على حرف أو كلمة أو رقم" aria-label="بحث">' +
      '</div>' +
      '<div id="results"></div>' +
      '<div class="sec">';
    secs.forEach(function (s) {
      var meta = GN.ui.sections[s.id];
      var pct = Math.round(100 * s.m.m / s.m.total);
      h += '<button class="seccard" data-go="/' + s.id + '">' +
        '<span class="art"><img src="' + IMG + meta.img + '.webp" alt=""></span>' +
        '<span class="tx"><b>' + meta.name + '</b><span>' + meta.sub + '</span></span>' +
        '<span class="go"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></span>' +
        '<span class="bar"><i style="width:' + pct + '%"></i></span>' +
        '</button>';
    });
    h += '</div>' +
      '<div class="foot">' +
      '<button class="ghostbtn" data-go="/report">' + PEOPLE + 'تقرير الأهل</button>' +
      '<button class="ghostbtn" data-go="/fav">★ المفضلة' + (favCount() ? ' (' + favCount() + ')' : '') + '</button>' +
      '<button class="ghostbtn" data-go="/settings">⚙ إعدادات</button>' +
      '</div>' +
      '<div class="tiny">بلا إنترنت · بلا إعلانات · بلا حساب</div>';
    view.innerHTML = h;
    var q = document.getElementById('q');
    if (q) {
      q.addEventListener('input', function () {
        var res = document.getElementById('results');
        var sec = view.querySelector('.sec');
        var val = q.value;
        if (!val.trim()) { res.innerHTML = ''; if (sec) sec.style.display = ''; return; }
        if (sec) sec.style.display = 'none';
        var found = search(val);
        if (!found.length) { res.innerHTML = '<div class="empty small"><p>مفيش حاجة بالاسم ده. جرّب حرف أو كلمة تانية.</p></div>'; return; }
        var rh = '<div class="rlist">';
        found.forEach(function (f) {
          rh += '<button class="rrow" data-go="' + f.go + '"><span class="rmain"><b>' + f.label + '</b><span>' + esc(f.sub) + '</span></span><span class="go"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></span></button>';
        });
        rh += '</div>';
        res.innerHTML = rh;
      });
    }
  }

  /* ---------------- القسم ---------------- */
  function viewSection(sec) {
    var meta = GN.ui.sections[sec];
    setTop('', true);
    var ids = sec === 'letters' ? allLetterIds() : sec === 'numbers' ? allNumberIds() : allMulIds();
    var m = mastery(ids);
    var h = '<div class="sechead">' +
      '<span class="art"><img src="' + IMG + meta.img + '.webp" alt=""></span>' +
      '<div><h2>' + meta.name + '</h2><p>' + meta.sub + '</p></div>' +
      '</div><div class="modes">' +
      '<button class="mode learn" data-go="/' + sec + '/learn"><span class="mico">١</span><span><b>اتعلم</b><span>بيشرح وبيسمّع</span></span><span class="arw"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></span></button>' +
      '<button class="mode play" data-go="/' + sec + '/play"><span class="mico">٢</span><span><b>العب</b><span>لعبة صغيرة</span></span><span class="arw"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></span></button>' +
      '<button class="mode test" data-go="/' + sec + '/test"><span class="mico">٣</span><span><b>اختبر</b><span>٨ أسئلة ونتيجة</span></span><span class="arw"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></span></button>' +
      '</div>' +
      '<div class="pstrip"><span>اتقن ' + arNum(m.m) + ' من ' + arNum(m.total) + '</span><span class="track"><i style="width:' + Math.round(100 * m.m / m.total) + '%"></i></span></div>';
    view.innerHTML = h;
  }

  /* ---------------- اتعلم: الحروف ---------------- */
  function viewLettersLearn() {
    setTop('الحروف');
    var h = '<div class="chips">';
    for (var i = 0; i < L.length; i++) {
      var b = boxOf(keyL(i));
      h += '<button class="chip ' + (b >= 3 ? 'master' : b >= 1 ? 'seen' : '') + '" data-go="/letters/learn/' + i + '">' + esc(L[i].ch) + '<span class="dot"></span></button>';
    }
    h += '</div>';
    view.innerHTML = h;
  }

  function viewLetter(i) {
    i = ((i % L.length) + L.length) % L.length;
    var d = L[i];
    setTop('الحروف');
    var h = '<div class="letter2col"><div>' +
      '<div class="bigcard">' +
      '<button class="snd" data-play="' + AUD + 'L' + i + 'n.mp3" data-say="' + esc(d.name) + '" aria-label="اسمع الحرف">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/></svg></button>' +
      '<div class="glyph">' + esc(d.ch) + '</div>' +
      '<div class="nm">' + esc(d.name) + '</div>' +
      '<button class="fstar ' + (isFav(keyL(i)) ? 'on' : '') + '" data-fav="' + keyL(i) + '" aria-label="المفضلة">★</button>' +
      '</div>' +
      '<div class="forms">' +
      '<div class="form"><div class="g">' + esc(d.forms[0]) + '</div><div class="l">أول الكلمة</div></div>' +
      '<div class="form"><div class="g">' + esc(d.forms[1]) + '</div><div class="l">وسط الكلمة</div></div>' +
      '<div class="form"><div class="g">' + esc(d.forms[2]) + '</div><div class="l">آخر الكلمة</div></div>' +
      '</div>' +
      (d.joins ? '' : '<div class="note">الحرف ده ما بيتوصلش بالحرف اللي بعده</div>') +
      '</div><div>' +
      '<div class="wordcard">' +
      '<span class="pic"><img src="' + IMG + d.img + '.webp" alt="' + esc(d.show) + '"></span>' +
      '<span class="wt"><b>' + esc(d.show) + '</b><span>يبدأ بحرف ' + esc(d.ch) + '</span>' +
      '<button class="speak" data-play="' + AUD + 'L' + i + 'w.mp3" data-say="' + esc(d.word) + '">' + SPK + 'اسمع الكلمة</button>' +
      '</span></div>' +
      '</div></div>' +
      '<div class="pager">' +
      '<button data-go="/letters/learn/' + (i - 1) + '">' + CHEV_R + ' السابق</button>' +
      '<button class="prim" data-play="' + AUD + 'L' + i + 'n.mp3" data-say="' + esc(d.name) + '">' + SPK + 'اسمع الحرف</button>' +
      '<button data-go="/letters/learn/' + (i + 1) + '">التالي ' + CHEV_L + '</button>' +
      '</div>';
    view.innerHTML = h;
    Store.item(keyL(i));
  }

  /* ---------------- اتعلم: الأرقام ---------------- */
  function viewNumbersLearn() {
    setTop('الأرقام');
    var h = '<div class="chips">';
    for (var i = 0; i < NUM.length; i++) {
      var b = boxOf(keyN(NUM[i].n));
      h += '<button class="chip ' + (b >= 3 ? 'master' : b >= 1 ? 'seen' : '') + '" data-go="/numbers/learn/' + NUM[i].n + '">' + NUM[i].n + '<span class="dot"></span></button>';
    }
    h += '</div>';
    view.innerHTML = h;
  }

  function oranges(n, size) {
    size = size || 15;
    var h = '';
    for (var i = 0; i < n; i++) h += '<i style="display:block;width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:url(' + IMG + 'orange.webp) center/cover no-repeat"></i>';
    return h;
  }

  function viewNumber(n) {
    n = Math.max(0, Math.min(10, n));
    var d = NUM[n];
    setTop('الأرقام');
    var h = '<div class="letter2col"><div>' +
      '<div class="bigcard">' +
      '<button class="snd" data-play="' + AUD + 'n' + n + '.mp3" data-say="' + esc(d.name) + '" aria-label="اسمع الرقم">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/></svg></button>' +
      '<div class="glyph" style="font-size:120px">' + n + '</div>' +
      '<div class="nm">' + esc(plain(d.name)) + ' · ' + arNum(n) + '</div>' +
      '<button class="fstar ' + (isFav(keyN(n)) ? 'on' : '') + '" data-fav="' + keyN(n) + '" aria-label="المفضلة">★</button>' +
      '</div>' +
      '<div class="countbox">' + (n === 0 ? '<span class="zero">مفيش حاجة — صفر</span>' : '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:290px">' + oranges(n, 44) + '</div>') + '</div>' +
      '</div><div>' +
      '<div class="trace"><canvas id="tc" width="600" height="340"></canvas>' +
      '<div class="tracerow"><button id="clr">امسح واكتب تاني</button>' +
      '<button data-play="' + AUD + 'n' + n + '.mp3" data-say="' + esc(d.name) + '">' + SPK + 'اسمع الرقم</button></div></div>' +
      '</div></div>' +
      '<div class="pager">' +
      '<button data-go="/numbers/learn/' + (n - 1) + '">' + CHEV_R + ' السابق</button>' +
      '<button class="prim" data-play="' + AUD + 'n' + n + '.mp3" data-say="' + esc(d.name) + '">' + SPK + 'اسمع الرقم</button>' +
      '<button data-go="/numbers/learn/' + (n + 1) + '">التالي ' + CHEV_L + '</button>' +
      '</div>';
    view.innerHTML = h;
    Store.item(keyN(n));
    initTrace(n);
  }

  function initTrace(n) {
    var cv = document.getElementById('tc');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    function guide() {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.strokeStyle = 'rgba(184,134,59,.5)';
      ctx.lineWidth = 4;
      if (ctx.setLineDash) ctx.setLineDash([13, 15]);
      ctx.font = '700 260px Naskh, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'ltr';
      ctx.strokeText(num(n), W / 2, H / 2 + 6);
      ctx.restore();
    }
    guide();
    if (document.fonts) { try { document.fonts.load('700 100px Naskh').then(guide); } catch (e) {} }
    var drawing = false, last = null;
    function pos(e) {
      var r = cv.getBoundingClientRect();
      var t = e.touches ? e.touches[0] : e;
      return { x: (t.clientX - r.left) * (W / r.width), y: (t.clientY - r.top) * (H / r.height) };
    }
    function start(e) {
      e.preventDefault(); drawing = true;
      last = pos(e);
      ctx.beginPath();
      ctx.strokeStyle = '#B8863B';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(last.x, last.y);
    }
    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      var p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    }
    function end() { drawing = false; }
    cv.addEventListener('touchstart', start, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    cv.addEventListener('touchend', end);
    cv.addEventListener('mousedown', start);
    cv.addEventListener('mousemove', move);
    cv.addEventListener('mouseup', end);
    cv.addEventListener('mouseleave', end);
    var clr = document.getElementById('clr');
    if (clr) clr.addEventListener('click', guide);
  }

  /* ---------------- اتعلم: جدول الضرب ---------------- */
  var Tables = { cur: 1 };

  function viewTablesLearn() {
    setTop('جدول الضرب');
    var t = Tables.cur;
    var h = '<div class="tblpick">';
    for (var k = 1; k <= 12; k++) {
      h += '<button class="tchip' + (k === t ? ' on' : '') + '" data-tbl="' + k + '">' + k + '</button>';
    }
    h += '</div><div id="mdetail"></div><div class="tlist">';
    for (var b = 1; b <= 12; b++) {
      var bx = boxOf(keyM(t, b));
      h += '<button class="trow ' + (bx >= 3 ? 'master' : bx >= 1 ? 'seen' : '') + '" data-mul="' + t + ',' + b + '">' +
        '<b><span class="eqx">' + t + ' × ' + b + '</span></b><span><span class="eqx">= ' + (t * b) + '</span></span></button>';
    }
    h += '</div>';
    view.innerHTML = h;
    var det = document.getElementById('mdetail');
    det.innerHTML = '<div class="eq" style="font-size:18px;color:#8A7156;font-weight:400">اختار الجدول فوق، وبعدين دوس على أي سطر تشوفه بالصور</div>';
    view.querySelectorAll('[data-tbl]').forEach(function (el) {
      el.addEventListener('click', function () {
        Tables.cur = parseInt(el.getAttribute('data-tbl'), 10);
        viewTablesLearn();
      });
    });
    view.querySelectorAll('[data-mul]').forEach(function (el) {
      el.addEventListener('click', function () {
        view.querySelectorAll('.trow').forEach(function (r) { r.classList.remove('sel'); });
        el.classList.add('sel');
        var pr = el.getAttribute('data-mul').split(',');
        showMul(parseInt(pr[0], 10), parseInt(pr[1], 10), det);
      });
    });
  }

  function mulGrid(a, b) {
    var cols = Math.max(a, b), rows = Math.min(a, b);
    var size = Math.max(11, Math.min(19, Math.floor(272 / cols)));
    var h = '<div class="groups" style="gap:8px">';
    h += '<div style="display:grid;grid-template-columns:repeat(' + cols + ',' + size + 'px);gap:4px;padding:8px;border-radius:14px;background:var(--surf);box-shadow:inset 0 0 0 1px rgba(184,134,59,.24)">';
    for (var i = 0; i < a * b; i++) h += oranges(1, size);
    h += '</div></div>';
    return h;
  }

  function showMul(a, b, box) {
    var p = a * b;
    box.innerHTML = '<div class="eq"><span class="eqx">' + a + ' × ' + b + ' = ' + p + '</span><small>' + arNum(a) + ' صف فيهم ' + arNum(b) + ' = ' + arNum(p) + '</small></div>' +
      mulGrid(a, b) +
      '<div class="pager"><button class="prim" data-say="' + a + ' في ' + b + ' يساوي ' + p + '" data-seq="' + [AUD + 'n' + a + '.mp3', AUD + 'p-times.mp3', AUD + 'n' + b + '.mp3', AUD + 'p-equals.mp3', AUD + 'n' + p + '.mp3'].join('|') + '">' + SPK + 'اسمعها</button></div>';
    playSeq([AUD + 'n' + a + '.mp3', AUD + 'p-times.mp3', AUD + 'n' + b + '.mp3', AUD + 'p-equals.mp3', AUD + 'n' + p + '.mp3']);
    Store.item(keyM(a, b));
  }

  /* ---------------- الأسئلة ---------------- */
  function qSoundLetter(i) {
    var opts = shuffle([i].concat(distractLetters(i, 3)));
    return {
      id: keyL(i), type: 'letter-sound',
      ask: 'اسمع الحرف واختار شكله',
      audio: AUD + 'L' + i + 'n.mp3', say: L[i].name,
      listen: true,
      choices: opts.map(function (k) { return { label: L[k].ch, ok: k === i }; })
    };
  }
  function qWordPic(i) {
    var opts = shuffle([i].concat(distractLetters(i, 3)));
    return {
      id: keyL(i), type: 'letter-pic',
      ask: 'اختار الصورة اللي تبدأ بحرف ' + L[i].ch,
      big: L[i].ch,
      choices: opts.map(function (k) {
        return { img: IMG + L[k].img + '.webp', ok: k === i, label: L[k].show };
      })
    };
  }
  function qPicLetter(i) {
    var opts = shuffle([i].concat(distractLetters(i, 3)));
    return {
      id: keyL(i), type: 'pic-letter',
      ask: 'الكلمة دي تبدأ بإيه؟',
      img: IMG + L[i].img + '.webp',
      say: L[i].word, audio: AUD + 'L' + i + 'w.mp3',
      choices: opts.map(function (k) { return { label: L[k].ch, ok: k === i }; })
    };
  }
  function distractLetters(i, n) {
    var pool = [];
    for (var k = 0; k < L.length; k++) if (k !== i) pool.push(k);
    /* يفضّل الحروف اللي الطفل بيتلخبط فيها */
    pool.sort(function (a, b) { return (boxOf(keyL(a))) - (boxOf(keyL(b))); });
    var near = pool.slice(0, 8);
    var out = shuffle(near).slice(0, n);
    while (out.length < n) {
      var c = pick(pool);
      if (out.indexOf(c) < 0) out.push(c);
    }
    return out;
  }

  function qCount(n) {
    var opts = shuffle([n].concat(distractNums(n, 3)));
    return {
      id: keyN(n), type: 'count',
      ask: 'كام برتقانة؟',
      count: n,
      say: String(n),
      audio: AUD + 'n' + n + '.mp3',
      choices: opts.map(function (k) { return { label: String(k), ok: k === n }; })
    };
  }
  function qAdd(a, b) {
    var p = a + b;
    var opts = shuffle([p].concat(distractNums(p, 3, 0, 20)));
    return {
      id: keyN(p), type: 'add',
      ask: 'اجمع: كام برتقانة كلهم؟',
      add: [a, b],
      say: a + ' زائد ' + b + ' يساوي ' + p,
      seq: [AUD + 'n' + a + '.mp3', AUD + 'p-plus.mp3', AUD + 'n' + b + '.mp3', AUD + 'p-equals.mp3', AUD + 'n' + p + '.mp3'],
      choices: opts.map(function (k) { return { label: String(k), ok: k === p }; })
    };
  }
  function qSub(a, b) {
    var p = a - b;
    var opts = shuffle([p].concat(distractNums(p, 3, 0, 10)));
    return {
      id: keyN(p), type: 'sub',
      ask: 'ناقص: كام واحد فاضل؟',
      sub: [a, b],
      say: a + ' ناقص ' + b + ' يساوي ' + p,
      seq: [AUD + 'n' + a + '.mp3', AUD + 'p-minus.mp3', AUD + 'n' + b + '.mp3', AUD + 'p-equals.mp3', AUD + 'n' + p + '.mp3'],
      choices: opts.map(function (k) { return { label: String(k), ok: k === p }; })
    };
  }
  function distractNums(n, count, lo, hi) {
    lo = typeof lo === 'number' ? lo : 0;
    hi = typeof hi === 'number' ? hi : 10;
    var pool = [];
    for (var k = lo; k <= hi; k++) if (k !== n) pool.push(k);
    var near = pool.filter(function (v) { return Math.abs(v - n) <= 4; });
    var out = shuffle(near).slice(0, count);
    while (out.length < count) {
      var c = pick(pool);
      if (out.indexOf(c) < 0) out.push(c);
    }
    return out;
  }
  function qMul(a, b) {
    var p = a * b;
    var opts = shuffle([p].concat(distractMul(p, a, b, 3)));
    return {
      id: keyM(a, b), type: 'mul',
      ask: 'كام يساوي؟',
      mul: [a, b],
      say: a + ' في ' + b + ' يساوي ' + p,
      seq: [AUD + 'n' + a + '.mp3', AUD + 'p-times.mp3', AUD + 'n' + b + '.mp3', AUD + 'p-equals.mp3', AUD + 'n' + p + '.mp3'],
      choices: opts.map(function (k) { return { label: String(k), ok: k === p }; })
    };
  }
  function distractMul(p, a, b, count) {
    var pool = [];
    [p + a, p - a, p + b, p - b, p + 1, p - 1, p + 2, a + b, p + 10, p - 10].forEach(function (v) {
      if (v > 0 && v !== p && pool.indexOf(v) < 0) pool.push(v);
    });
    return shuffle(pool).slice(0, count);
  }

  /* ---------------- شاشة السؤال ---------------- */
  function qHtml(q, idx, total, marks) {
    var dots = '';
    if (total) {
      dots = '<div class="qdots">';
      for (var i = 0; i < total; i++) {
        var c = marks && marks[i] === true ? 'ok' : marks && marks[i] === false ? 'no' : (i === idx ? 'on' : '');
        dots += '<i class="' + c + '"></i>';
      }
      dots += '</div>';
    }
    var body = '';
    if (q.big) body += '<div class="qbig">' + esc(q.big) + '</div>';
    if (q.img) body += '<div class="qpic"><img src="' + q.img + '" alt=""></div>';
    if (q.count !== undefined) {
      body += '<div class="countbox" style="margin-top:10px">' + (q.count === 0 ? '<span class="zero">مفيش حاجة</span>' : '<div style="display:flex;flex-wrap:wrap;gap:7px;justify-content:center;max-width:300px">' + oranges(q.count, 34) + '</div>') + '</div>';
    }
    if (q.add) {
      body += '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px">' +
        '<div class="countbox" style="margin:0;padding:8px;min-height:auto"><div style="display:flex;gap:5px">' + oranges(q.add[0], 24) + '</div></div>' +
        '<span style="font-size:26px;color:#8A7156">+</span>' +
        '<div class="countbox" style="margin:0;padding:8px;min-height:auto"><div style="display:flex;gap:5px">' + oranges(q.add[1], 24) + '</div></div>' +
        '</div>';
    }
    if (q.sub) {
      body += '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px">' +
        '<div class="countbox" style="margin:0;padding:8px;min-height:auto"><div style="display:flex;gap:5px">' + oranges(q.sub[0], 22) + '</div></div>' +
        '<span style="font-size:26px;color:#8A7156">−</span>' +
        '<div class="countbox" style="margin:0;padding:8px;min-height:auto"><div style="display:flex;gap:5px;flex-wrap:wrap;max-width:140px">' + oranges(q.sub[1], 22) + '</div></div>' +
        '</div>';
    }
    if (q.mul) {
      body += '<div class="qbig"><span class="eqx">' + q.mul[0] + ' × ' + q.mul[1] + '</span></div>' + mulGrid(q.mul[0], q.mul[1]);
    }
    var listen = (q.listen || q.audio || q.seq) ?
      '<button class="listen" data-play="' + (q.audio || '') + '" data-say="' + esc(q.say || '') + '"' +
      (q.seq ? ' data-seq="' + q.seq.join('|') + '"' : '') + '>' + SPK + 'اسمع</button>' : '';
    var ch = '<div class="choices' + (q.choices[0].img ? ' pics' : '') + '">';
    q.choices.forEach(function (c, k) {
      if (c.img) ch += '<button class="choice pic" data-k="' + k + '"><img src="' + c.img + '" alt="' + esc(c.label || '') + '"></button>';
      else ch += '<button class="choice" data-k="' + k + '">' + esc(c.label) + '</button>';
    });
    ch += '</div>';
    return '<div class="qwrap">' + dots +
      '<div class="qcard"><div class="ask">' + esc(q.ask) + '</div>' + body + listen + '</div>' +
      ch + '<div class="fb" id="fb"></div></div>';
  }

  /* ---------------- العب ---------------- */
  var Play = { sec: 'letters', q: null, busy: false };

  function nextPlayQ() {
    var sec = Play.sec;
    if (sec === 'letters') {
      var ids = orderIds(allLetterIds());
      var i = parseInt(pick(ids.slice(0, 8)).slice(1), 10);
      var t = rnd(3);
      return t === 0 ? qSoundLetter(i) : t === 1 ? qWordPic(i) : qPicLetter(i);
    }
    if (sec === 'numbers') {
      var t2 = rnd(3);
      if (t2 === 0) return qCount(rnd(11));
      if (t2 === 1) { var a = 1 + rnd(5), b = 1 + rnd(5); return qAdd(a, b); }
      var x = 3 + rnd(7), y = 1 + rnd(x - 1); return qSub(x, y);
    }
    var ids2 = orderIds(allMulIds());
    var m = pick(ids2.slice(0, 12)).slice(1).split('x');
    return qMul(parseInt(m[0], 10), parseInt(m[1], 10));
  }

  function viewPlay(sec) {
    Play.sec = sec;
    setTop('العب — ' + GN.ui.sections[sec].name);
    showPlayQ();
  }

  function showPlayQ() {
    Play.q = nextPlayQ();
    view.innerHTML = qHtml(Play.q, 0, 0, null);
    wireChoices(Play.q, function (ok) {
      var fb = document.getElementById('fb');
      if (ok) { fb.className = 'fb'; fb.textContent = 'أحسنت!'; }
      else { fb.className = 'fb bad'; fb.textContent = 'الإجابة الصح: ' + rightLabel(Play.q); }
      Sound.tone(ok ? 'ok' : 'no');
      if (ok) Sound.play(AUD + 'p-yes.mp3');
      setTimeout(function () {
        if (document.getElementById('fb')) showPlayQ();
      }, ok ? 780 : 1350);
    });
    rebind();
    if (Play.q.listen) {
      if (Play.q.seq) playSeq(Play.q.seq, Play.q.say);
      else playOrSay(Play.q.audio, Play.q.say || '');
    }
  }

  function rightLabel(q) {
    for (var i = 0; i < q.choices.length; i++) if (q.choices[i].ok) return q.choices[i].label || '';
    return '';
  }

  function wireChoices(q, onDone) {
    var btns = view.querySelectorAll('.choice');
    var locked = false;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (locked) return;
        locked = true;
        var k = parseInt(b.getAttribute('data-k'), 10);
        var ok = !!q.choices[k].ok;
        btns.forEach(function (x, j) {
          if (q.choices[j].ok) x.classList.add('right');
          else if (x === b) x.classList.add('wrong');
          else x.classList.add('dim');
        });
        Store.answer(q.id, ok);
        onDone(ok);
      });
    });
  }

  function rebind() {
    view.querySelectorAll('[data-play],[data-seq]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        playAny(b);
      });
    });
  }

  function playOrSay(src, say) {
    if (!Sound.on) return;
    var a = new Audio(src);
    a.preload = 'auto';
    var done = false;
    a.addEventListener('error', function () { if (!done) { done = true; Sound.speak(say); } });
    var p = a.play();
    if (p && p.catch) p.catch(function () { if (!done) { done = true; Sound.speak(say); } });
  }

  /* جملة متقطعة: "٣" "في" "٤" "يساوي" "١٢" — من غير ملفات كبيرة */
  function playSeq(list, say) {
    if (!Sound.on) return;
    var i = 0;
    function next() {
      if (i >= list.length) return;
      var a = new Audio(list[i++]);
      var advanced = false;
      function fwd() { if (!advanced) { advanced = true; next(); } }
      a.addEventListener('ended', fwd);
      a.addEventListener('error', fwd);
      var p = a.play();
      if (p && p.catch) p.catch(fwd);
    }
    next();
  }

  function playAny(el) {
    var seq = el.getAttribute('data-seq');
    var say = el.getAttribute('data-say') || '';
    if (seq) playSeq(seq.split('|'), say);
    else playOrSay(el.getAttribute('data-play'), say);
  }

  /* ---------------- اختبر ---------------- */
  var Test = { sec: 'letters', qs: [], i: 0, marks: [], wrong: [] };

  function buildTest(sec) {
    var qs = [];
    if (sec === 'letters') {
      var ids = orderIds(allLetterIds()).slice(0, 8).map(function (s) { return parseInt(s.slice(1), 10); });
      ids.forEach(function (i, k) {
        qs.push(k % 3 === 0 ? qSoundLetter(i) : k % 3 === 1 ? qWordPic(i) : qPicLetter(i));
      });
    } else if (sec === 'numbers') {
      var order = ['count', 'add', 'sub', 'count', 'add', 'sub', 'count', 'add'];
      order.forEach(function (t) {
        if (t === 'count') qs.push(qCount(rnd(11)));
        else if (t === 'add') qs.push(qAdd(1 + rnd(5), 1 + rnd(5)));
        else { var x = 4 + rnd(7), y = 1 + rnd(x - 1); qs.push(qSub(x, y)); }
      });
    } else {
      orderIds(allMulIds()).slice(0, 8).forEach(function (s) {
        var m = s.slice(1).split('x');
        qs.push(qMul(parseInt(m[0], 10), parseInt(m[1], 10)));
      });
    }
    return qs;
  }

  function viewTest(sec) {
    Test.sec = sec;
    Test.qs = buildTest(sec);
    Test.i = 0;
    Test.marks = [];
    Test.wrong = [];
    setTop('اختبر — ' + GN.ui.sections[sec].name);
    showTestQ();
  }

  function showTestQ() {
    var q = Test.qs[Test.i];
    view.innerHTML = qHtml(q, Test.i, Test.qs.length, Test.marks);
    wireChoices(q, function (ok) {
      Test.marks[Test.i] = ok;
      if (!ok) Test.wrong.push(q);
      Sound.tone(ok ? 'ok' : 'no');
      var fb = document.getElementById('fb');
      if (fb) {
        fb.className = 'fb' + (ok ? '' : ' bad');
        fb.textContent = ok ? 'صح!' : 'الإجابة الصح: ' + rightLabel(q);
      }
      setTimeout(function () {
        Test.i++;
        if (Test.i < Test.qs.length) showTestQ();
        else showResult();
      }, ok ? 650 : 1250);
    });
    rebind();
    var q0 = Test.qs[Test.i];
    if (q0.listen) {
      if (q0.seq) playSeq(q0.seq, q0.say);
      else playOrSay(q0.audio, q0.say || '');
    }
  }

  function showResult() {
    var ok = 0;
    Test.marks.forEach(function (m) { if (m) ok++; });
    var total = Test.qs.length;
    var stars = ok >= total - 1 ? 3 : ok >= total - 3 ? 2 : 1;
    Store.d.tests++;
    Store.save();
    var st = '';
    for (var i = 0; i < 3; i++) st += i < stars ? '★' : '☆';
    var msg = ok === total ? 'كلهم صح! بطل.' : ok >= total - 2 ? 'حلو أوي، فاضل شوية.' : 'خلينا نراجع الحاجات دي تاني.';
    var rev = '';
    if (Test.wrong.length) {
      rev = '<div class="review"><h3>الحاجات اللي محتاجة مراجعة</h3><ul>';
      Test.wrong.slice(0, 6).forEach(function (q) {
        rev += '<li><span class="rv">' + esc(q.ask) + (q.big ? ' — ' + esc(q.big) : '') + '</span><span class="rbadge">' + esc(rightLabel(q)) + '</span></li>';
      });
      rev += '</ul></div>';
    }
    view.innerHTML = '<div class="result"><div class="stars">' + st + '</div>' +
      '<h2>' + arNum(ok) + ' من ' + arNum(total) + '</h2><p>' + msg + '</p>' + rev +
      '<div class="btns">' +
      '<button class="btn" data-go="/' + Test.sec + '/test">جرّب تاني</button>' +
      '<button class="btn alt" data-go="/' + Test.sec + '/learn">نراجع الحاجات دي</button>' +
      '<button class="btn alt" data-go="/' + Test.sec + '">رجوع للقسم</button>' +
      '</div></div>';
    Sound.play(AUD + 'p-great.mp3');
  }

  /* ---------------- تقرير الأهل ---------------- */
  function viewReport() {
    setTop('تقرير الأهل');
    var lm = mastery(allLetterIds()), nm = mastery(allNumberIds()), tm = mastery(allMulIds());
    var weakL = [], weakN = [], weakM = [];
    allLetterIds().forEach(function (id) {
      var it = Store.d.items[id];
      if (it && it.w > 0) weakL.push({ id: id, score: it.w * 2 - it.r, label: L[parseInt(id.slice(1), 10)].ch });
    });
    allNumberIds().forEach(function (id) {
      var it = Store.d.items[id];
      if (it && it.w > 0) weakN.push({ id: id, score: it.w * 2 - it.r, label: id.slice(1) });
    });
    allMulIds().forEach(function (id) {
      var it = Store.d.items[id];
      if (it && it.w > 0) weakM.push({ id: id, score: it.w * 2 - it.r, label: '<span class="eqx">' + id.slice(1).replace('x', ' × ') + '</span>' });
    });
    function top3(a) { return a.filter(function (x) { return x.score > 0; }).sort(function (x, y) { return y.score - x.score; }).slice(0, 8); }
    var mins = Math.round(Store.d.secs / 60);
    function block(title, m, weak, unit) {
      var pct = Math.round(100 * m.m / m.total);
      var h = '<div class="repblock"><h3>' + title + '<span>اتقن ' + arNum(m.m) + ' من ' + arNum(m.total) + '</span></h3>' +
        '<div class="repbar"><i class="' + (pct >= 60 ? 't' : '') + '" style="width:' + pct + '%"></i></div>' +
        '<p>جرّب ' + arNum(m.p) + ' من ' + arNum(m.total) + '. لسه محتاج مراجعة: ' + arNum(m.total - m.m) + '.</p>';
      if (weak.length) {
        h += '<div class="weaklist">';
        weak.forEach(function (w) { h += '<b>' + w.label + '</b>'; });
        h += '</div>';
      }
      h += '</div>';
      return h;
    }
    view.innerHTML = '<div class="rep">' +
      '<div class="sub">كل حاجة بتتحفظ على الجهاز بس — مفيش حساب ومفيش إنترنت. الأرقام دي بتتحدّث مع كل إجابة.</div>' +
      '<div class="statrow">' +
      '<div class="stat"><b>' + mins + '</b><span>دقيقة تعلّم</span></div>' +
      '<div class="stat"><b>' + Store.streak() + '</b><span>يوم ورا يوم</span></div>' +
      '<div class="stat"><b>' + Store.d.tests + '</b><span>اختبار</span></div>' +
      '</div>' +
      block('الحروف', lm, top3(weakL), 'حرف') +
      block('الأرقام', nm, top3(weakN), 'رقم') +
      block('جدول الضرب', tm, top3(weakM), 'خانة') +
      '<div class="btns"><button class="btn alt" id="reset">امسح التقدم وابدأ من الأول</button></div>' +
      '<div class="tiny">الطفل اللي بيرجع للحرف اللي غلط فيه بيثبت أكتر — عشان كده «العب» و«اختبر» بيرجعوا له الحاجات دي لوحدها.</div>' +
      '</div>';
    var r = document.getElementById('reset');
    if (r) r.addEventListener('click', function () {
      if (confirm('هتمسح كل التقدم. متأكد؟')) { Store.reset(); viewReport(); }
    });
  }


  /* ---------------- بحث + مفضلة + إعدادات ---------------- */
  function norm(t) {
    t = String(t).toLowerCase();
    t = t.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    t = t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    t = t.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
    return t.replace(/\s+/g, ' ').trim();
  }

  var INDEX = null;
  function buildIndex() {
    if (INDEX) return INDEX;
    var a = [];
    for (var i = 0; i < L.length; i++) {
      var d = L[i];
      a.push({
        id: keyL(i), label: d.ch + ' — ' + d.show, sub: 'حرف · ' + plain(d.name) + ' · ' + d.show,
        go: '/letters/learn/' + i, k: norm(d.ch + ' ' + d.name + ' ' + d.word + ' ' + d.show + ' حرف')
      });
    }
    for (var j = 0; j < NUM.length; j++) {
      var n = NUM[j].n;
      a.push({
        id: keyN(n), label: n + ' — ' + plain(NUM[j].name), sub: 'رقم',
        go: '/numbers/learn/' + n, k: norm(n + ' ' + NUM[j].name + ' ' + arNum(n) + ' رقم عدد')
      });
    }
    for (var x = 1; x <= 12; x++) for (var y = 1; y <= 12; y++) {
      a.push({
        id: keyM(x, y), label: '<span class="eqx">' + x + ' × ' + y + ' = ' + (x * y) + '</span>', sub: 'جدول الضرب',
        go: '/tables/learn', k: norm(x + 'x' + y + ' ' + x + 'في' + y + ' ' + (x * y) + ' ضرب جدول')
      });
    }
    INDEX = a;
    return a;
  }

  function search(q) {
    var n = norm(q);
    if (!n) return [];
    var out = [], all = buildIndex();
    for (var i = 0; i < all.length; i++) {
      if (all[i].k.indexOf(n) >= 0) out.push(all[i]);
      if (out.length >= 24) break;
    }
    return out;
  }

  function isFav(id) { return !!Store.d.fav[id]; }
  function favToggle(id) {
    if (Store.d.fav[id]) { delete Store.d.fav[id]; toast('اتشال من المفضلة'); }
    else { Store.d.fav[id] = 1; toast('اتضاف للمفضلة ★'); }
    Store.save();
  }
  function favCount() { var c = 0; for (var k in Store.d.fav) if (Store.d.fav[k]) c++; return c; }

  function favLabel(id) {
    if (id.charAt(0) === 'L') { var d = L[parseInt(id.slice(1), 10)]; return d ? { label: d.ch + ' — ' + d.show, go: '/letters/learn/' + id.slice(1), sub: 'حرف' } : null; }
    if (id.charAt(0) === 'N') { var n = parseInt(id.slice(1), 10); return { label: n + ' — ' + plain(NUM[n].name), go: '/numbers/learn/' + n, sub: 'رقم' }; }
    var m = id.slice(1).split('x');
    return { label: '<span class="eqx">' + m[0] + ' × ' + m[1] + ' = ' + (parseInt(m[0], 10) * parseInt(m[1], 10)) + '</span>', go: '/tables/learn', sub: 'جدول الضرب' };
  }

  function viewFavorites() {
    setTop('المفضلة');
    var keys = [];
    for (var k in Store.d.fav) if (Store.d.fav[k]) keys.push(k);
    if (!keys.length) {
      view.innerHTML = '<div class="empty"><div class="big">★</div><p>لسه مفيش حاجة في المفضلة.<br>افتح أي حرف أو رقم ودوس على النجمة.</p>' +
        '<div class="btns"><button class="btn" data-go="/letters/learn">نروح للحروف</button></div></div>';
      return;
    }
    var h = '<div class="rlist">';
    keys.forEach(function (id) {
      var f = favLabel(id);
      if (!f) return;
      h += '<div class="rrow"><button class="rmain" data-go="' + f.go + '"><b>' + f.label + '</b><span>' + esc(f.sub) + '</span></button>' +
        '<button class="rstar" data-fav="' + id + '" aria-label="شيل من المفضلة">★</button></div>';
    });
    h += '</div>';
    view.innerHTML = h;
    view.querySelectorAll('[data-fav]').forEach(function (b) {
      b.addEventListener('click', function () { favToggle(b.getAttribute('data-fav')); viewFavorites(); });
    });
  }

  function viewSettings() {
    setTop('إعدادات');
    var f = Store.d.set.font, night = Store.d.set.night;
    var h = '<div class="setwrap">' +
      '<div class="setrow"><div><b>حجم الخط</b><span>كبير للطفل الصغير</span></div>' +
      '<div class="seg"><button data-font="0" class="' + (f === 0 ? 'on' : '') + '">صغير</button>' +
      '<button data-font="1" class="' + (f === 1 ? 'on' : '') + '">عادي</button>' +
      '<button data-font="2" class="' + (f === 2 ? 'on' : '') + '">كبير</button></div></div>' +
      '<div class="setrow"><div><b>الوضع الليلي</b><span>ألوان هادية في الضلمة</span></div>' +
      '<button class="toggle ' + (night ? 'on' : '') + '" data-night="1"><i></i></button></div>' +
      '<div class="setrow"><div><b>الصوت</b><span>نطق الحروف والكلمات</span></div>' +
      '<button class="toggle ' + (Sound.on ? 'on' : '') + '" data-sound="1"><i></i></button></div>' +
      '<div class="setrow"><div><b>الأرقام</b><span>طريقة كتابة الأرقام في التطبيق</span></div>' +
      '<div class="seg"><button data-digits="ar" class="' + (digitMode() === 'ar' ? 'on' : '') + '">عربية</button>' +
      '<button data-digits="latin" class="' + (digitMode() === 'latin' ? 'on' : '') + '">لاتينية</button></div></div>' +
      '<div class="setrow" id="apkRow" hidden><div><b>نسخة أندرويد</b><span>ملف APK للتثبيت</span></div>' +
      '<a class="ghostbtn small" href="/downloads/genena.apk" download>تحميل</a></div>' +
      '<div class="setrow"><div><b>شارك التطبيق</b><span>ابعت اللينك لحد</span></div>' +
      '<button class="ghostbtn small" data-share="1">شارك</button></div>' +
      '<div class="setrow"><div><b>التقدم</b><span>' + Store.d.tests + ' اختبار — ' + Math.round(Store.d.secs / 60) + ' دقيقة</span></div>' +
      '<button class="ghostbtn small danger" data-reset="1">امسح</button></div>' +
      '</div>' +
      '<div class="tiny">جنينة نسخة <span class="eqx" style="font-size:15px;font-weight:700;letter-spacing:.06em;color:#7A5A2E">' + versionStr() + '</span><br>كل حاجة على جهازك، مفيش نت ومفيش حساب.<br>الصوت: CLArTTS (CC BY 4.0)</div>';
    view.innerHTML = h;
    // the APK row is for a phone browser only: an iPhone cannot install it, and
    // inside the app itself the download has already happened.
    var apkRow = view.querySelector('#apkRow');
    if (apkRow && /Android/i.test(navigator.userAgent) && !/;\s*wv\)/i.test(navigator.userAgent)) {
      apkRow.hidden = false;
    }
    view.querySelectorAll('[data-font]').forEach(function (b) {
      b.addEventListener('click', function () { Store.d.set.font = parseInt(b.getAttribute('data-font'), 10); Store.save(); applySettings(); viewSettings(); });
    });
    view.querySelectorAll('[data-digits]').forEach(function (b) {
      b.addEventListener('click', function () {
        Store.d.set.digits = b.getAttribute('data-digits');
        digitsChanged();
        viewSettings();
      });
    });
    var nb = view.querySelector('[data-night]');
    if (nb) nb.addEventListener('click', function () { Store.d.set.night = Store.d.set.night ? 0 : 1; Store.save(); applySettings(); viewSettings(); });
    var sb = view.querySelector('[data-sound]');
    if (sb) sb.addEventListener('click', function () {
      Sound.on = !Sound.on;
      document.body.classList.toggle('mute', !Sound.on);
      try { localStorage.setItem(LS + '.mute', Sound.on ? '0' : '1'); } catch (e) {}
      viewSettings();
    });
    var sh = view.querySelector('[data-share]');
    if (sh) sh.addEventListener('click', shareApp);
    var rs = view.querySelector('[data-reset]');
    if (rs) rs.addEventListener('click', function () {
      if (confirm('هتمسح كل التقدم. متأكد؟')) { Store.reset(); applySettings(); viewSettings(); }
    });
  }


  /* ---------------- الأرقام: عربية / لاتينية ---------------- */
  var AR_D = '٠١٢٣٤٥٦٧٨٩';
  function digitMode() { return (Store.d.set && Store.d.set.digits === 'latin') ? 'latin' : 'ar'; }
  function num(n) {
    var t = String(n);
    return digitMode() === 'latin' ? t : t.replace(/[0-9]/g, function (c) { return AR_D.charAt(+c); });
  }
  function convertDigits(t) {
    var toLatin = digitMode() === 'latin';
    return t.replace(/[0-9\u0660-\u0669]/g, function (c) {
      var i = '0123456789'.indexOf(c);
      if (i < 0) i = AR_D.indexOf(c);
      return toLatin ? String(i) : AR_D.charAt(i);
    });
  }
  function digitize(root) {
    if (!root || !window.NodeFilter) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, guard = 0;
    while ((n = walker.nextNode()) && guard++ < 4000) {
      var t = n.nodeValue;
      if (!t || !/[0-9\u0660-\u0669]/.test(t)) continue;
      var out = convertDigits(t);
      if (out !== t) n.nodeValue = out;
    }
  }
  var dObs = null;
  function watchDigits() {
    if (dObs || !window.MutationObserver) return;
    dObs = new MutationObserver(function () { digitize(view); });
    dObs.observe(view, { childList: true, subtree: true, characterData: true });
  }
  function digitsChanged() {
    Store.save();
    digitize(document.body);
    watchDigits();
  }

  function versionStr() {
    var sep = digitMode() === 'latin' ? '.' : '\u066B';
    return num(1) + sep + num(0) + sep + num(1) + num(0);
  }
  function applySettings() {
    var st = Store.d.set || { font: 1, night: 0 };
    document.body.classList.toggle('night', !!st.night);
    document.body.classList.remove('fs-0', 'fs-1', 'fs-2');
    document.body.classList.add('fs-' + (st.font === 0 ? 0 : st.font === 2 ? 2 : 1));
  }

  var toastT = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.innerHTML = '<b></b>';
      document.body.appendChild(el);
    }
    el.firstChild.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  function shareApp() {
    var url = 'https://tantawe.pages.dev/genena/';
    var data = { title: 'جنينة — حروفي وأرقامي', text: 'تطبيق تعليمي للأطفال: حروف عربية وأرقام وجدول ضرب، بالصوت وبلا إنترنت.', url: url };
    try {
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast('اللينك اتنسخ'); }, function () { toast(url); });
        return;
      }
    } catch (e) {}
    toast(url);
  }

  /* ---------------- أول مرة ---------------- */
  function onboarding() {
    if (Store.d.onboarded) return;
    var steps = [
      { t: 'أهلاً في جنينة', d: 'جنينة صغيرة فيها حروف وأرقام وجدول ضرب. كل حاجة بالصوت، وكل حاجة تلمسها بإيدك.', a: '<img class="onbimg" src="icons/icon-192.png" alt="">' },
      { t: 'تلات أبواب', d: 'الحروف: ٢٨ حرف وأشكالهم وكلمة لكل حرف. الأرقام: عدّ وكتابة وجمع وطرح. الضرب: من ١×١ لـ ١٢×١٢.', a: '<div class="onb3"><b>الحروف</b><b>الأرقام</b><b>الضرب</b></div>' },
      { t: 'اتعلم · العب · اختبر', d: 'كل باب فيه تلات أوضاع. والتطبيق بيفتكر اللي الطفل غلط فيه ويرجّعهوله، وفيه تقرير للأهل.', a: '<div class="onbstar">★</div>' }
    ];
    var i = 0;
    var el = document.createElement('div');
    el.className = 'onb';
    function draw() {
      el.innerHTML = '<div class="onbcard">' +
        '<div class="onbart">' + steps[i].a + '</div>' +
        '<h2>' + steps[i].t + '</h2><p>' + steps[i].d + '</p>' +
        '<div class="onbdots">' + steps.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        '<button class="btn" id="onbnext">' + (i === steps.length - 1 ? 'يلا نبدأ' : 'التالي') + '</button>' +
        '<button class="onbskip" id="onbskip">تخطي</button>' +
        '</div>';
      el.querySelector('#onbnext').addEventListener('click', function () {
        if (i < steps.length - 1) { i++; draw(); } else { done(); }
      });
      el.querySelector('#onbskip').addEventListener('click', done);
    }
    function done() {
      Store.d.onboarded = 1; Store.save();
      el.classList.add('gone');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
    }
    draw();
    document.body.appendChild(el);
  }

  function showError(msg) {
    try {
      view.innerHTML = '<div class="empty"><div class="big">!</div><p>حصلت مشكلة صغيرة في الشاشة دي.</p>' +
        '<div class="btns"><button class="btn" id="errhome">نرجع للبيت</button>' +
        '<button class="btn alt" id="errreload">نفتح تاني</button></div></div>';
      var h = document.getElementById('errhome');
      if (h) h.addEventListener('click', function () { go('/'); });
      var r = document.getElementById('errreload');
      if (r) r.addEventListener('click', function () { location.reload(); });
    } catch (e) {}
  }

  /* ---------------- التوجيه ---------------- */
  function route() {
    try { routeInner(); digitize(view); digitize(document.querySelector('.top')); watchDigits(); } catch (e) { showError(e && e.message); }
  }

  function routeInner() {
    var h = location.hash.replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    window.scrollTo(0, 0);
    if (!p.length) return viewHome();
    var sec = p[0];
    if (sec === 'report') return viewReport();
    if (sec === 'fav') return viewFavorites();
    if (sec === 'settings') return viewSettings();
    if (!GN.ui.sections[sec]) return viewHome();
    if (p.length === 1) return viewSection(sec);
    if (p[1] === 'learn') {
      if (sec === 'letters') return p[2] !== undefined ? viewLetter(parseInt(p[2], 10) || 0) : viewLettersLearn();
      if (sec === 'numbers') return p[2] !== undefined ? viewNumber(parseInt(p[2], 10) || 0) : viewNumbersLearn();
      return viewTablesLearn();
    }
    if (p[1] === 'play') return viewPlay(sec);
    if (p[1] === 'test') return viewTest(sec);
    return viewSection(sec);
  }

  /* ---------------- التهيئة ---------------- */
  function boot() {
    if (location.search.indexOf('nosplash') >= 0) { var sp0 = document.getElementById('splash'); if (sp0) sp0.remove(); }
    Store.load();
    applySettings();
    window.addEventListener('error', function () { /* ما نسيبش الشاشة تبقى بيضا */ });
    window.addEventListener('unhandledrejection', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    if (localStorage.getItem(LS + '.mute') === '1') { Sound.on = false; document.body.classList.add('mute'); }
    document.getElementById('back').addEventListener('click', function () {
      if (history.length > 1) history.back(); else go('/');
    });
    document.getElementById('snd').addEventListener('click', function () {
      Sound.on = !Sound.on;
      document.body.classList.toggle('mute', !Sound.on);
      try { localStorage.setItem(LS + '.mute', Sound.on ? '0' : '1'); } catch (e) {}
      if (Sound.on) Sound.tone('ok');
    });
    view.addEventListener('click', function (e) {
      var fv = e.target.closest('[data-fav]');
      if (fv) {
        e.stopPropagation();
        favToggle(fv.getAttribute('data-fav'));
        fv.classList.toggle('on', isFav(fv.getAttribute('data-fav')));
        return;
      }
      var g = e.target.closest('[data-go]');
      if (g) { go(g.getAttribute('data-go')); return; }
      var pl = e.target.closest('[data-play],[data-seq]');
      if (pl) {
        e.stopPropagation();
        playAny(pl);
      }
    });
    window.addEventListener('hashchange', route);
    /* وقت التعلّم */
    var t0 = Date.now();
    function flush() {
      var dt = Math.round((Date.now() - t0) / 1000);
      t0 = Date.now();
      if (dt > 0 && dt < 3600) { Store.d.secs += dt; Store.save(); }
    }
    setInterval(flush, 20000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);

    route();
    digitize(document.body);
    watchDigits();
    onboarding();
    setTimeout(function () {
      var sp = document.getElementById('splash');
      if (sp) sp.classList.add('gone');
    }, 260);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
