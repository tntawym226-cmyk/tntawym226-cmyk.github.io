/* عصفور — offline English for kids. Vanilla JS, no build step. */
(function () {
  'use strict';
  var D = window.ASFOUR;
  var app = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');
  var KEY = 'asfour.v1';

  /* ---------------- storage ---------------- */
  var P = {};
  try { P = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { P = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
  function rec(id) { return P[id] || (P[id] = { r: 0, w: 0 }); }
  function mark(id, ok) { var it = rec(id); if (ok) { it.r++; } else { it.w++; } save(); }
  function starred(id) { return !!(P[id] && P[id].s); }
  function toggleStar(id) { var it = rec(id); it.s = !it.s; save(); }

  /* ---------------- settings ---------------- */
  var SET = { theme: 'day', fs: 'm', snd: true, onb: false };
  try { var rawSet = localStorage.getItem('asfour.set'); if (rawSet) { var o = JSON.parse(rawSet); for (var k in o) { if (o.hasOwnProperty(k)) { SET[k] = o[k]; } } } } catch (e) {}
  function saveSet() { try { localStorage.setItem('asfour.set', JSON.stringify(SET)); } catch (e) {} applySet(); }
  function applySet() {
    try {
      document.documentElement.setAttribute('data-theme', SET.theme === 'night' ? 'night' : 'day');
      document.documentElement.setAttribute('data-fs', SET.fs || 'm');
    } catch (e) {}
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 1900);
  }
  function share(text) {
    try {
      if (navigator.share) { navigator.share({ title: 'عصفور', text: text }).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast('اتنسخ — الصقه في أي مكان'); }).catch(function () { toast(text); });
        return;
      }
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('اتنسخ — الصقه في أي مكان'); } catch (e2) { toast(text); }
      ta.remove();
    } catch (e) {}
  }

  /* ---------------- audio ---------------- */
  var cur = null;
  function speakFallback(text) {
    try {
      if (!text || !('speechSynthesis' in window)) { return; }
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = 0.82; u.pitch = 1.05;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function say(src, text) {
    if (SET.snd === false) { return; }
    if (!src) { speakFallback(text); return; }
    try {
      if (cur) { try { cur.pause(); } catch (e) {} }
      var a = new Audio(src);
      a.onerror = function () { speakFallback(text); };
      cur = a;
      var p = a.play();
      if (p && p.catch) { p.catch(function () { speakFallback(text); }); }
    } catch (e) { speakFallback(text); }
  }
  function stopAudio() { try { if (cur) { cur.pause(); } } catch (e) {} try { if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); } } catch (e) {} }

  /* ---------------- data indexes ---------------- */
  var bySlug = {}, items = [];
  function addItem(it) { bySlug[it.i] = it; items.push(it); }
  D.words.forEach(function (w) { addItem({ id: 'w:' + w.i, kind: 'w', en: w.en, ar: w.ar, i: w.i, cat: w.c }); });
  D.extra.forEach(function (w) { if (!bySlug[w.i]) { addItem({ id: 'w:' + w.i, kind: 'w', en: w.en, ar: w.ar, i: w.i, cat: 'sounds' }); } });
  D.nums.forEach(function (n) { addItem({ id: 'n:' + n.n, kind: 'n', en: n.en, ar: n.ar, i: '', cat: 'numbers', num: n.n }); });
  var letterItems = D.letters.map(function (L) { return { id: 'l:' + L.c, kind: 'l', en: L.c, low: L.l, ar: L.ar, i: L.i, snd: L.snd }; });
  var wordsOnly = items.filter(function (x) { return x.kind === 'w'; });
  var HAS = {}; (D.img || []).forEach(function (s) { HAS[s] = 1; });
  var wordsImg = wordsOnly.filter(function (w) { return HAS[w.i]; });
  var gameWords = wordsImg.length >= 8 ? wordsImg : wordsOnly;

  function imgOf(it) { return it.i ? 'img/' + it.i + '.webp' : ''; }
  function auOf(it) {
    if (it.kind === 'l') { return 'au/l-' + it.en + '.mp3'; }
    if (it.kind === 'n') { return 'au/n-' + it.num + '.mp3'; }
    return 'au/w-' + it.i + '.mp3';
  }
  function textOf(it) { return it.en; }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pick(arr, n, not) {
    var pool = arr.filter(function (x) { return x.id !== not; });
    return shuffle(pool.slice()).slice(0, n);
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = html; } return e; }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  var ICON_SPK = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 2.2v2.1a7.8 7.8 0 0 1 0 15.4v2.1a9.9 9.9 0 0 0 0-19.6z"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';

  function header(title, backTo) {
    var h = el('div', 'hdr');
    var b = el('button', 'back', ICON_BACK);
    b.type = 'button';
    b.setAttribute('aria-label', 'رجوع');
    b.addEventListener('click', function () { go(backTo || '#/home'); });
    h.appendChild(b);
    var t = el('h2', null, esc(title));
    h.appendChild(t);
    h.appendChild(el('div', 'spacer'));
    return h;
  }

  /* ---------------- routes ---------------- */
  var route = '#/home';
  function go(r) {
    if (location.hash === r) { render(); } else { location.hash = r; }
  }
  window.addEventListener('hashchange', function () { route = location.hash || '#/home'; render(); });

  function setTabs(on, active) {
    tabbar.hidden = !on;
    Array.prototype.forEach.call(tabbar.querySelectorAll('.tab'), function (t) {
      t.classList.toggle('on', t.getAttribute('data-tab') === active);
    });
  }
  tabbar.addEventListener('click', function (e) {
    var t = e.target.closest('.tab'); if (!t) { return; }
    var k = t.getAttribute('data-tab');
    go(k === 'home' ? '#/home' : k === 'play' ? '#/play' : '#/report');
  });

  /* ---------------- home ---------------- */
  function viewHome() {
    var frag = document.createDocumentFragment();
    var hd = el('div', 'home-hdr');
    hd.innerHTML = '<svg class="arch" viewBox="0 0 120 74" aria-hidden="true">' +
      '<path d="M60 7 C60 7 89 24 89 48 L89 68 L31 68 L31 48 C31 24 60 7 60 7 Z" fill="none" stroke="#B8863B" stroke-width="1.5"/>' +
      '<circle cx="60" cy="44" r="2" fill="#B8863B"/>' +
      '<path d="M31 58 L89 58" stroke="#B8863B" stroke-width="1" opacity=".5"/></svg>' +
      '<h1>عصفور</h1><p class="sub">إنجليزي بالصوت والصورة</p>';
    frag.appendChild(hd);

    var hero = el('a', 'hero');
    hero.href = '#/letters';
    hero.innerHTML = '<img class="hero-img" src="img/cover.webp" alt="عصفور" data-ar="عصفور"><div class="cap"><b>ابدأ من الحروف</b><span class="en">A · B · C</span></div>';
    frag.appendChild(hero);

    var tiles = [
      { go: '#/letters', mark: 'Aa', t: 'الحروف', s: '٢٦ حرف · شكل وصوت وكلمة' },
      { go: '#/cats', mark: 'cat', t: 'الكلمات', s: arNum(D.words.length) + ' كلمة في ' + arNum(D.cats.length) + ' مجموعات' },
      { go: '#/nums', mark: '123', t: 'الأرقام', s: '١ – ٢٠ بالإنجليزي' },
      { go: '#/sents', mark: 'Hi!', t: 'الجمل', s: arNum(D.sent.length) + ' جملة قصيرة' },
      { go: '#/sounds', mark: 'P B', t: 'الأصوات', s: 'اللي بيتلخبط: P · V · TH' }
    ];
    var box = el('div', 'tiles');
    tiles.forEach(function (t, i) {
      var b = el('button', 'tile');
      b.type = 'button';
      b.style.setProperty('--i', i);
      b.innerHTML = '<span class="ti mark en">' + esc(t.mark) + '</span><span class="tx"><b>' + esc(t.t) + '</b><span>' + esc(t.s) + '</span></span><span class="go">‹</span>';
      b.addEventListener('click', function () { go(t.go); });
      box.appendChild(b);
    });
    frag.appendChild(box);
    var chips = el('div', 'chips');
    var c1 = el('button', 'chip', '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg><span>دوّر</span>');
    c1.type = 'button'; c1.addEventListener('click', function () { go('#/search'); });
    var c2 = el('button', 'chip', '<svg viewBox="0 0 24 24"><path d="M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6-5-2.8-5 2.8 1-5.6-4-3.9 5.5-.8z"/></svg><span>مفضلتي</span>');
    c2.type = 'button'; c2.addEventListener('click', function () { go('#/fav'); });
    var c3 = el('button', 'chip', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/></svg><span>إعدادات</span>');
    c3.type = 'button'; c3.addEventListener('click', function () { go('#/settings'); });
    chips.appendChild(c1); chips.appendChild(c2); chips.appendChild(c3);
    frag.appendChild(chips);
    var n = el('p', 'note', 'التطبيق شغال بلا إنترنت. كل حاجة بصوت وصورة.');
    frag.appendChild(n);
    return frag;
  }

  /* ---------------- letters ---------------- */
  function viewLetters() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('الحروف', '#/home'));
    var g = el('div', 'alpha');
    D.letters.forEach(function (L, i) {
      var c = el('button', 'cell');
      c.type = 'button';
      c.style.setProperty('--i', i);
      c.innerHTML = '<div class="ph"><div><b>' + L.c + '</b><i>' + L.l + '</i></div></div><span class="lab"><span class="en">' + esc(L.w) + '</span></span>';
      c.addEventListener('click', function () { go('#/letter/' + L.c); });
      g.appendChild(c);
    });
    frag.appendChild(g);
    return frag;
  }

  function viewLetter(ch) {
    var L = null;
    D.letters.forEach(function (x) { if (x.c === ch) { L = x; } });
    if (!L) { return viewLetters(); }
    var it = bySlug[L.i] || { en: L.w, ar: L.ar, i: L.i };
    var frag = document.createDocumentFragment();
    frag.appendChild(header(L.c + ' ' + L.l, '#/letters'));

    var hero = el('div', 'let-hero');
    var b1 = el('button', null, '<b>' + L.c + '</b>');
    b1.type = 'button'; b1.setAttribute('aria-label', 'اسم الحرف');
    b1.addEventListener('click', function () { say('au/l-' + L.c + '.mp3', L.c); });
    var b2 = el('button', null, '<i>' + L.l + '</i>');
    b2.type = 'button'; b2.setAttribute('aria-label', 'صوت الحرف');
    b2.addEventListener('click', function () { say('au/s-' + L.c + '.mp3', L.c); });
    hero.appendChild(b1); hero.appendChild(b2);
    frag.appendChild(hero);

    var pr = el('div', 'pill-row');
    var p1 = el('button', 'pill', '🔊 اسمع الحرف <small>' + L.c + '</small>');
    p1.type = 'button';
    p1.addEventListener('click', function () { say('au/l-' + L.c + '.mp3', L.c); });
    var p2 = el('button', 'pill', '🔉 صوت الحرف <small>' + esc(L.snd) + '</small>');
    p2.type = 'button';
    p2.addEventListener('click', function () { say('au/s-' + L.c + '.mp3', L.c); });
    pr.appendChild(p1); pr.appendChild(p2);
    frag.appendChild(pr);

    var card = el('div', 'vcard');
    card.style.marginTop = '14px';
    card.innerHTML = '<img class="vimg" src="img/' + it.i + '.webp" alt="" data-ar="' + esc(it.ar || L.ar) + '"><div class="vword en">' + esc(it.en) + '</div><div class="var">' + esc(it.ar || L.ar) + '</div>';
    var bt = el('div', 'vbtns');
    var sp = el('button', 'speak', ICON_SPK + '<span>اسمع الكلمة</span>');
    sp.type = 'button';
    sp.addEventListener('click', function () { say('au/w-' + it.i + '.mp3', it.en); });
    bt.appendChild(sp);
    card.appendChild(bt);
    frag.appendChild(card);

    var nx = el('div', 'nav2');
    var idx = D.letters.map(function (x) { return x.c; }).indexOf(L.c);
    var prev = el('button', null, '‹ السابق'); prev.type = 'button';
    prev.addEventListener('click', function () { go('#/letter/' + D.letters[(idx + D.letters.length - 1) % D.letters.length].c); });
    var next = el('button', null, 'التالي ›'); next.type = 'button';
    next.addEventListener('click', function () { go('#/letter/' + D.letters[(idx + 1) % D.letters.length].c); });
    nx.appendChild(prev); nx.appendChild(next);
    frag.appendChild(nx);
    setTimeout(function () { say('au/l-' + L.c + '.mp3', L.c); }, 350);
    return frag;
  }

  /* ---------------- word categories ---------------- */
  function viewCats() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('الكلمات', '#/home'));
    var g = el('div', 'grid');
    D.cats.forEach(function (c, i) {
      var n = D.words.filter(function (w) { return w.c === c.id; }).length;
      var b = el('button', 'cell');
      b.type = 'button'; b.style.setProperty('--i', i);
      b.innerHTML = '<div class="ph"><img src="img/' + c.img + '.webp" alt=""></div>' +
        '<span class="lab"><span class="en">' + esc(c.ar) + '</span><span class="ar">' + arNum(n) + ' كلمة</span></span>';
      b.addEventListener('click', function () { go('#/cat/' + c.id); });
      g.appendChild(b);
    });
    frag.appendChild(g);
    return frag;
  }

  function viewCat(id) {
    var cat = null;
    D.cats.forEach(function (c) { if (c.id === id) { cat = c; } });
    if (!cat) { return viewCats(); }
    var list = D.words.filter(function (w) { return w.c === id; });
    var frag = document.createDocumentFragment();
    frag.appendChild(header(cat.ar, '#/cats'));
    var g = el('div', 'grid');
    list.forEach(function (w, i) {
      var b = el('button', 'cell');
      b.type = 'button'; b.style.setProperty('--i', i % 8);
      b.innerHTML = '<div class="ph"><img src="img/' + w.i + '.webp" alt="" data-ar="' + esc(w.ar) + '">' +
        (starred('w:' + w.i) ? '<span class="starred">★</span>' : '') + '</div>' +
        '<span class="lab"><span class="en">' + esc(w.en) + '</span><span class="ar">' + esc(w.ar) + '</span></span>';
      b.addEventListener('click', function () { go('#/word/' + w.i + '/' + id); });
      g.appendChild(b);
    });
    frag.appendChild(g);
    return frag;
  }

  function viewWord(slug, catId) {
    var it = bySlug[slug];
    if (!it) { return viewCats(); }
    var list = catId ? D.words.filter(function (w) { return w.c === catId; }).map(function (w) { return w.i; }) : [slug];
    var pos = list.indexOf(slug);
    var frag = document.createDocumentFragment();
    frag.appendChild(header(D.catnames[catId] || 'الكلمات', catId ? '#/cat/' + catId : '#/cats'));
    var card = el('div', 'vcard view');
    card.innerHTML = '<img class="vimg" src="img/' + it.i + '.webp" alt="" data-ar="' + esc(it.ar) + '">' +
      '<div class="vword en">' + esc(it.en) + '</div><div class="var">' + esc(it.ar) + '</div>';
    var bt = el('div', 'vbtns');
    var sp = el('button', 'speak', ICON_SPK + '<span>اسمع</span>');
    sp.type = 'button';
    sp.addEventListener('click', function () { say(auOf(it), it.en); });
    var st = el('button', 'iconbtn' + (starred(it.id) ? ' on' : ''), '★');
    st.type = 'button';
    st.setAttribute('aria-label', 'اتعلمتها');
    st.addEventListener('click', function () {
      toggleStar(it.id);
      st.classList.toggle('on');
      toast(starred(it.id) ? 'اتضافت للمفضلة' : 'اتشالت من المفضلة');
    });
    var sh = el('button', 'iconbtn', '↗');
    sh.type = 'button';
    sh.setAttribute('aria-label', 'شارك');
    sh.addEventListener('click', function () { share(it.en + ' — ' + it.ar + '\nمن تطبيق عصفور: إنجليزي بالصوت والصورة'); });
    bt.appendChild(sp); bt.appendChild(st); bt.appendChild(sh);
    card.appendChild(bt);
    frag.appendChild(card);

    if (list.length > 1 && pos >= 0) {
      var nx = el('div', 'nav2');
      var prev = el('button', null, '‹ السابق'); prev.type = 'button';
      prev.addEventListener('click', function () { go('#/word/' + list[(pos + list.length - 1) % list.length] + '/' + catId); });
      var next = el('button', null, 'التالي ›'); next.type = 'button';
      next.addEventListener('click', function () { go('#/word/' + list[(pos + 1) % list.length] + '/' + catId); });
      nx.appendChild(prev); nx.appendChild(next);
      frag.appendChild(nx);
    }
    setTimeout(function () { say(auOf(it), it.en); }, 320);
    return frag;
  }

  /* ---------------- numbers ---------------- */
  function viewNums() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('الأرقام', '#/home'));
    var g = el('div', 'numgrid');
    D.nums.forEach(function (n, i) {
      var c = el('button', 'cell');
      c.type = 'button'; c.style.setProperty('--i', i % 8);
      c.innerHTML = '<div class="ph"><b>' + n.n + '</b></div>';
      c.addEventListener('click', function () { go('#/num/' + n.n); });
      g.appendChild(c);
    });
    frag.appendChild(g);
    return frag;
  }

  function viewNum(n) {
    var it = null;
    D.nums.forEach(function (x) { if (x.n === n) { it = { kind: 'n', num: x.n, en: x.en, ar: x.ar }; } });
    if (!it) { return viewNums(); }
    var frag = document.createDocumentFragment();
    frag.appendChild(header('الأرقام', '#/nums'));
    var card = el('div', 'vcard view');
    card.innerHTML = '<div class="num-hero"><div class="big">' + it.num + '</div><div class="word">' + esc(it.en) + '</div><div class="var">' + esc(it.ar) + '</div></div>';
    var dots = el('div', 'dots');
    for (var i = 0; i < it.num; i++) { var d = el('i', 'dot'); d.style.setProperty('--i', i); dots.appendChild(d); }
    card.appendChild(dots);
    var bt = el('div', 'vbtns');
    var sp = el('button', 'speak', ICON_SPK + '<span>اسمع</span>');
    sp.type = 'button';
    sp.addEventListener('click', function () { say(auOf(it), it.en); });
    bt.appendChild(sp);
    card.appendChild(bt);
    frag.appendChild(card);
    var nx = el('div', 'nav2');
    var prev = el('button', null, '‹ السابق'); prev.type = 'button';
    prev.addEventListener('click', function () { go('#/num/' + ((it.num + 18) % 20 + 1)); });
    var next = el('button', null, 'التالي ›'); next.type = 'button';
    next.addEventListener('click', function () { go('#/num/' + (it.num % 20 + 1)); });
    nx.appendChild(prev); nx.appendChild(next);
    frag.appendChild(nx);
    setTimeout(function () { say(auOf(it), it.en); }, 320);
    return frag;
  }

  /* ---------------- sentences ---------------- */
  function viewSents() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('الجمل', '#/home'));
    D.sent.forEach(function (s, i) {
      var b = el('button', 'sent');
      b.type = 'button'; b.style.setProperty('--i', i % 10);
      b.innerHTML = '<img src="img/' + s.i + '.webp" alt=""><span class="st"><b>' + esc(s.en) + '</b><span>' + esc(s.ar) + '</span></span>';
      b.addEventListener('click', function () { go('#/sent/' + i); });
      frag.appendChild(b);
    });
    return frag;
  }

  function viewSent(i) {
    var s = D.sent[i];
    if (!s) { return viewSents(); }
    var frag = document.createDocumentFragment();
    frag.appendChild(header('جملة', '#/sents'));
    var card = el('div', 'vcard view');
    card.innerHTML = '<img class="vimg" src="img/' + s.i + '.webp" alt="" data-ar="">' +
      '<div class="vword en" style="font-size:26px;line-height:1.35;padding:0 6px">' + esc(s.en) + '</div>' +
      '<div class="var">' + esc(s.ar) + '</div>';
    var bt = el('div', 'vbtns');
    var sp = el('button', 'speak', ICON_SPK + '<span>اسمع</span>');
    sp.type = 'button';
    sp.addEventListener('click', function () { say('au/x-' + i + '.mp3', s.en); });
    var sh = el('button', 'iconbtn', '↗');
    sh.type = 'button';
    sh.setAttribute('aria-label', 'شارك');
    sh.addEventListener('click', function () { share(s.en + ' — ' + s.ar + '\nمن تطبيق عصفور'); });
    bt.appendChild(sp); bt.appendChild(sh);
    card.appendChild(bt);
    frag.appendChild(card);
    var nx = el('div', 'nav2');
    var prev = el('button', null, '‹ السابق'); prev.type = 'button';
    prev.addEventListener('click', function () { go('#/sent/' + ((i + D.sent.length - 1) % D.sent.length)); });
    var next = el('button', null, 'التالي ›'); next.type = 'button';
    next.addEventListener('click', function () { go('#/sent/' + ((i + 1) % D.sent.length)); });
    nx.appendChild(prev); nx.appendChild(next);
    frag.appendChild(nx);
    setTimeout(function () { say('au/x-' + i + '.mp3', s.en); }, 320);
    return frag;
  }

  /* ---------------- sounds ---------------- */
  function viewSounds() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('الأصوات', '#/home'));
    var intro = el('p', 'note', 'الأصوات دي هي اللي بتخلي الطفل المصري ينطق غلط. اسمع الفرق، وبعدها اختار.');
    intro.style.margin = '0 2px 12px';
    frag.appendChild(intro);
    D.sounds.forEach(function (s, i) {
      var b = el('button', 'sndrow');
      b.type = 'button'; b.style.setProperty('--i', i);
      b.innerHTML = '<span class="sb">' + esc(s.en) + '</span><span class="st"><b>' + esc(s.ar) + '</b><span>' + esc(s.tip) + '</span></span><span class="go">‹</span>';
      b.addEventListener('click', function () { go('#/sound/' + s.id); });
      frag.appendChild(b);
    });
    return frag;
  }

  var S = null;
  function viewSound(id) {
    var hub = null;
    D.sounds.forEach(function (s) { if (s.id === id) { hub = s; } });
    if (!hub) { return viewSounds(); }
    S = { hub: hub, idx: 0, target: Math.random() < 0.5 ? 0 : 1, locked: false };
    var frag = document.createDocumentFragment();
    frag.appendChild(header(hub.ar + ' · ' + hub.en, '#/sounds'));
    var tip = el('p', 'note', hub.tip);
    tip.style.margin = '0 2px 10px';
    frag.appendChild(tip);
    var stage = el('div');
    stage.id = 'stage';
    frag.appendChild(stage);
    setTimeout(function () { soundRound(); }, 60);
    return frag;
  }

  function soundRound() {
    var stage = document.getElementById('stage');
    if (!stage || !S) { return; }
    var pair = S.hub.pairs[S.idx] || [];
    var words = pair.map(function (slug) { return bySlug[slug]; }).filter(Boolean);
    stage.innerHTML = '';
    if (words.length === 1) {
      var w = words[0];
      var one = el('div', 'pair');
      var c = el('button', 'pcard', '<img src="img/' + w.i + '.webp" alt=""><b>' + esc(w.en) + '</b>');
      c.type = 'button';
      c.addEventListener('click', function () { say(auOf(w), w.en); });
      one.appendChild(c);
      stage.appendChild(one);
      var ask = el('p', 'qask', 'اسمع، وبعدها قولها لوحدك.');
      stage.appendChild(ask);
      setTimeout(function () { say(auOf(w), w.en); }, 300);
      var nb = el('button', 'btn', S.idx < S.hub.pairs.length - 1 ? 'اللي بعده ›' : 'خلصت');
      nb.type = 'button';
      nb.addEventListener('click', function () {
        if (S.idx < S.hub.pairs.length - 1) { S.idx++; soundRound(); }
        else { go('#/sounds'); }
      });
      stage.appendChild(nb);
      return;
    }
    var bar = el('div', 'qbar', '<i style="width:' + Math.round((S.idx + 1) / S.hub.pairs.length * 100) + '%"></i>');
    stage.appendChild(bar);
    var ask2 = el('p', 'qask', 'فين <span class="en">' + esc(words[S.target].en) + '</span>؟');
    ask2.id = 'ask';
    stage.appendChild(ask2);
    var grid = el('div', 'pair');
    words.forEach(function (w, k) {
      var c = el('button', 'pcard', '<img src="img/' + w.i + '.webp" alt=""><b>' + esc(w.en) + '</b>');
      c.type = 'button';
      c.setAttribute('data-k', k);
      c.addEventListener('click', function () {
        if (S.locked) { return; }
        if (k === S.target) {
          S.locked = true;
          c.classList.add('ok');
          mark('w:' + w.i, true);
          say(auOf(w), w.en);
          setTimeout(function () {
            S.locked = false;
            if (S.idx < S.hub.pairs.length - 1) { S.idx++; S.target = Math.random() < 0.5 ? 0 : 1; soundRound(); }
            else { finishHub(); }
          }, 1000);
        } else {
          c.classList.add('no');
          mark('w:' + w.i, false);
          setTimeout(function () { c.classList.remove('no'); }, 500);
        }
      });
      grid.appendChild(c);
    });
    stage.appendChild(grid);
    var listen = el('div', 'vbtns');
    var l1 = el('button', 'pill', '🔊 اسمع التاني');
    l1.type = 'button';
    l1.addEventListener('click', function () {
      var other = words[1 - S.target];
      say(auOf(other), other.en);
    });
    listen.appendChild(l1);
    stage.appendChild(listen);
    setTimeout(function () {
      say(auOf(words[0]), words[0].en);
      setTimeout(function () { say(auOf(words[1]), words[1].en); }, 900);
    }, 260);
  }

  function finishHub() {
    var stage = document.getElementById('stage');
    if (!stage) { return; }
    stage.innerHTML = '';
    var r = el('div', 'result');
    r.innerHTML = '<div class="bigstars">★★★</div><h3>خلصت الأصوات</h3><p>جرّب تاني، أو روح لصوت تاني.</p>';
    var b = el('button', 'btn', 'تاني');
    b.type = 'button';
    b.addEventListener('click', function () { S.idx = 0; S.target = Math.random() < 0.5 ? 0 : 1; soundRound(); });
    r.appendChild(b);
    stage.appendChild(r);
  }

  /* ---------------- play / games ---------------- */
  function viewPlay() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('العب', '#/home'));
    var g = el('div', 'tiles');
    var games = [
      { go: '#/game/pickimg', img: 'cat', t: 'اختار الصورة', s: 'تسمع الكلمة وتختار صورتها' },
      { go: '#/game/pickword', img: 'eye', t: 'اسمع واختار', s: 'تسمع بس، وتختار الكلمة' },
      { go: '#/game/pickletter', img: 'ball', t: 'حرف إيه ده؟', s: 'تسمع صوت الحرف وتختار' },
      { go: '#/game/match', img: 'apple', t: 'وصّل', s: 'وصّل الكلمة بصورتها' },
      { go: '#/test', img: 'star', t: 'اختبر', s: '٨ أسئلة ونتيجة' }
    ];
    games.forEach(function (t, i) {
      var b = el('button', 'tile');
      b.type = 'button'; b.style.setProperty('--i', i);
      var im = t.img === 'star' ? 'img/gold.webp' : 'img/' + t.img + '.webp';
      b.innerHTML = '<img class="ti" src="' + im + '" alt="" data-ar="' + esc(t.t) + '"><span class="tx"><b>' + esc(t.t) + '</b><span>' + esc(t.s) + '</span></span><span class="go">‹</span>';
      b.addEventListener('click', function () { go(t.go); });
      g.appendChild(b);
    });
    frag.appendChild(g);
    return frag;
  }

  var G = null;
  function weakFirst(pool) {
    var weak = [], rest = [];
    pool.forEach(function (it) {
      var r = P[it.id];
      if (r && r.w > 0 && r.r < 3) { weak.push(it); } else { rest.push(it); }
    });
    return shuffle(weak).concat(shuffle(rest));
  }

  function startGame(mode, n) {
    var pool;
    if (mode === 'pickletter') { pool = letterItems.slice(); }
    else { pool = gameWords.slice(); }
    G = { mode: mode, n: n, i: 0, ok: 0, bad: 0, queue: weakFirst(pool).slice(0, Math.max(n, 1)), locked: false };
    if (mode === 'match') { G.i = 0; }
    renderGame();
  }

  function renderGame() {
    if (!G) { return; }
    app.innerHTML = '';
    app.appendChild(header(G.mode === 'match' ? 'وصّل' : 'العب', '#/play'));
    var wrap = el('div', 'view');
    wrap.id = 'game';
    app.appendChild(wrap);
    if (G.mode === 'match') { matchRound(); return; }
    if (G.i >= G.n) { gameResult(); return; }
    var it = G.queue[G.i];
    if (!it) { gameResult(); return; }

    var bar = el('div', 'qbar', '<i style="width:' + Math.round(G.i / G.n * 100) + '%"></i>');
    wrap.appendChild(bar);

    if (G.mode === 'pickimg') {
      var ask = el('p', 'qask', 'فين <span class="en">' + esc(it.en) + '</span>؟');
      wrap.appendChild(ask);
      var opts = [it].concat(pick(gameWords, 3, it.id));
      var og = el('div', 'opts');
      shuffle(opts).forEach(function (o) {
        var b = el('button', 'opt', '<img src="img/' + o.i + '.webp" alt="" data-ar="' + esc(o.ar || '') + '">');
        b.type = 'button';
        b.addEventListener('click', function () { answer(b, o.id === it.id, it, function () { nextQ(); }); });
        og.appendChild(b);
      });
      wrap.appendChild(og);
      setTimeout(function () { say(auOf(it), it.en); }, 260);
      var bt = el('div', 'vbtns');
      var sp = el('button', 'speak', ICON_SPK + '<span>اسمع تاني</span>');
      sp.type = 'button';
      sp.addEventListener('click', function () { say(auOf(it), it.en); });
      bt.appendChild(sp);
      wrap.appendChild(bt);
    } else if (G.mode === 'pickword') {
      var ask2 = el('p', 'qask', 'اسمع، وبعدين اختار الكلمة');
      wrap.appendChild(ask2);
      var spk = el('button', 'speak', ICON_SPK + '<span>اسمع</span>');
      spk.type = 'button';
      spk.addEventListener('click', function () { say(auOf(it), it.en); });
      wrap.appendChild(spk);
      var og2 = el('div', 'opts');
      var opts2 = [it].concat(pick(gameWords, 3, it.id));
      shuffle(opts2).forEach(function (o) {
        var b = el('button', 'opt', '<b style="padding:20px 6px;display:block">' + esc(o.en) + '</b>');
        b.type = 'button';
        b.querySelector('b').classList.add('en');
        b.addEventListener('click', function () { answer(b, o.id === it.id, it, function () { nextQ(); }); });
        og2.appendChild(b);
      });
      wrap.appendChild(og2);
      setTimeout(function () { say(auOf(it), it.en); }, 300);
    } else {
      var ask3 = el('p', 'qask', 'اسمع صوت الحرف، وبعدين اختار');
      wrap.appendChild(ask3);
      var spk2 = el('button', 'speak', ICON_SPK + '<span>اسمع</span>');
      spk2.type = 'button';
      spk2.addEventListener('click', function () { say('au/s-' + it.en + '.mp3', it.en); });
      wrap.appendChild(spk2);
      var og3 = el('div', 'opts');
      var opts3 = [it].concat(pick(letterItems, 3, it.id));
      shuffle(opts3).forEach(function (o) {
        var b = el('button', 'opt', '<b style="padding:26px 6px;display:block;font-family:Baloo,sans-serif">' + o.en + ' ' + o.low + '</b>');
        b.type = 'button';
        b.addEventListener('click', function () { answer(b, o.id === it.id, it, function () { nextQ(); }); });
        og3.appendChild(b);
      });
      wrap.appendChild(og3);
      setTimeout(function () { say('au/s-' + it.en + '.mp3', it.en); }, 300);
    }
  }

  function answer(btn, right, it, next) {
    if (G.locked) { return; }
    G.locked = true;
    if (right) {
      G.ok++;
      btn.classList.add('ok');
      burst(btn);
      mark(it.id, true);
      say(auOf(it), it.en);
      setTimeout(function () { G.locked = false; next(); }, 780);
    } else {
      G.bad++;
      btn.classList.add('no');
      mark(it.id, false);
      setTimeout(function () { btn.classList.remove('no'); }, 500);
      say(auOf(it), it.en);
      setTimeout(function () {
        G.locked = false;
        G.queue.push(it);
        G.n = Math.max(G.n, G.i + 2);
        next();
      }, 1100);
    }
  }

  function nextQ() { G.i++; renderGame(); }

  function burst(node) {
    var b = el('span', 'burst');
    for (var i = 0; i < 8; i++) {
      var s = el('i');
      var a = (Math.PI * 2 / 8) * i;
      s.style.setProperty('--dx', Math.cos(a) * 52 + 'px');
      s.style.setProperty('--dy', Math.sin(a) * 52 + 'px');
      b.appendChild(s);
    }
    node.style.position = 'relative';
    node.appendChild(b);
    setTimeout(function () { b.remove(); }, 700);
  }

  function matchRound() {
    var wrap = document.getElementById('game');
    if (!wrap) { return; }
    wrap.innerHTML = '';
    var bar = el('div', 'qbar', '<i style="width:' + Math.round(G.i / 4 * 100) + '%"></i>');
    wrap.appendChild(bar);
    var four = pick(gameWords, 4);
    var left = el('div', 'match');
    var right = el('div', 'match');
    var sel = null, done = 0;
    shuffle(four.slice()).forEach(function (w) {
      var b = el('button', 'mbtn', '<span class="en">' + esc(w.en) + '</span>');
      b.type = 'button';
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(left.children, function (c) { c.classList.remove('sel'); });
        b.classList.add('sel');
        sel = w;
        say(auOf(w), w.en);
      });
      left.appendChild(b);
    });
    shuffle(four.slice()).forEach(function (w) {
      var b = el('button', 'mbtn', '<img src="img/' + w.i + '.webp" alt="" data-ar="' + esc(w.ar || '') + '">');
      b.type = 'button';
      b.addEventListener('click', function () {
        if (!sel) { say(auOf(w), w.en); return; }
        if (sel.id === w.id) {
          b.classList.add('done');
          mark(w.id, true);
          Array.prototype.forEach.call(left.children, function (c) {
            if (c.classList.contains('sel')) { c.classList.add('done'); }
          });
          burst(b);
          sel = null; done++;
          if (done === 4) { G.i = 4; setTimeout(function () { gameResult(); }, 700); }
        } else {
          b.classList.add('no');
          mark(w.id, false);
          setTimeout(function () { b.classList.remove('no'); }, 480);
        }
      });
      right.appendChild(b);
    });
    var cols = el('div', 'match');
    var c1 = el('div'); c1.appendChild(left);
    var c2 = el('div'); c2.appendChild(right);
    cols.appendChild(c1); cols.appendChild(c2);
    wrap.appendChild(cols);
  }

  function gameResult() {
    app.innerHTML = '';
    app.appendChild(header('النتيجة', '#/play'));
    var r = el('div', 'result');
    var stars = G.bad === 0 ? '★★★' : (G.ok >= G.n - 1 ? '★★☆' : (G.ok > 0 ? '★☆☆' : '☆☆☆'));
    r.innerHTML = '<div class="bigstars">' + stars + '</div><h3>' + (G.bad === 0 ? 'تمام! كلهم صح' : 'شغل حلو') + '</h3>' +
      '<p>صح: ' + G.ok + ' · غلط: ' + G.bad + '</p>';
    var b1 = el('button', 'btn', 'العب تاني');
    b1.type = 'button';
    b1.addEventListener('click', function () { startGame(G.mode, G.mode === 'match' ? 4 : 8); });
    var b2 = el('button', 'btn', 'البيت');
    b2.type = 'button';
    b2.style.marginRight = '8px';
    b2.addEventListener('click', function () { go('#/home'); });
    r.appendChild(b1); r.appendChild(b2);
    app.appendChild(r);
  }

  function viewTest() {
    startGame('pickimg', 4);
    G.mode = 'test';
    G.queue = weakFirst(gameWords).slice(0, 6).concat(weakFirst(letterItems).slice(0, 2));
    G.n = G.queue.length;
    G.i = 0; G.ok = 0; G.bad = 0;
    app.innerHTML = '';
    app.appendChild(header('اختبر', '#/play'));
    var wrap = el('div', 'view');
    wrap.id = 'game';
    app.appendChild(wrap);
    testQ();
  }

  function testQ() {
    var wrap = document.getElementById('game');
    if (!wrap) { return; }
    if (G.i >= G.n) {
      wrap.innerHTML = '';
      var r = el('div', 'result');
      var pct = G.ok / Math.max(1, G.ok + G.bad);
      var stars = pct >= 0.99 ? '★★★' : pct >= 0.7 ? '★★☆' : pct >= 0.4 ? '★☆☆' : '☆☆☆';
      r.innerHTML = '<div class="bigstars">' + stars + '</div><h3>' + (pct >= 0.7 ? 'تمام!' : 'محاولة كويسة') + '</h3>' +
        '<p>جاوبت ' + G.ok + ' صح من ' + (G.ok + G.bad) + '.</p>';
      var b = el('button', 'btn', 'البيت');
      b.type = 'button';
      b.addEventListener('click', function () { go('#/home'); });
      r.appendChild(b);
      wrap.appendChild(r);
      return;
    }
    wrap.innerHTML = '';
    var it = G.queue[G.i];
    var bar = el('div', 'qbar', '<i style="width:' + Math.round(G.i / G.n * 100) + '%"></i>');
    wrap.appendChild(bar);
    var isLetter = it.kind === 'l';
    var ask = el('p', 'qask', isLetter ? 'اسمع صوت الحرف، وبعدين اختار' : 'فين <span class="en">' + esc(it.en) + '</span>؟');
    wrap.appendChild(ask);
    var sp = el('button', 'speak', ICON_SPK + '<span>اسمع</span>');
    sp.type = 'button';
    sp.addEventListener('click', function () { say(isLetter ? 'au/s-' + it.en + '.mp3' : auOf(it), it.en); });
    wrap.appendChild(sp);
    var og = el('div', 'opts');
    var opts = [it].concat(pick(isLetter ? letterItems : gameWords, 3, it.id));
    shuffle(opts).forEach(function (o) {
      var inner = isLetter
        ? '<b class="en" style="padding:24px 6px;display:block">' + o.en + ' ' + o.low + '</b>'
        : '<img src="img/' + o.i + '.webp" alt="" data-ar="' + esc(o.ar || '') + '">';
      var b = el('button', 'opt', inner);
      b.type = 'button';
      b.addEventListener('click', function () {
        if (G.locked) { return; }
        G.locked = true;
        var right = o.id === it.id;
        if (right) { G.ok++; b.classList.add('ok'); burst(b); } else { G.bad++; b.classList.add('no'); }
        mark(it.id, right);
        say(isLetter ? 'au/l-' + it.en + '.mp3' : auOf(it), it.en);
        setTimeout(function () {
          G.locked = false;
          if (!right) { G.queue.push(it); G.n = Math.max(G.n, G.i + 2); }
          G.i++;
          testQ();
        }, right ? 760 : 1100);
      });
      og.appendChild(b);
    });
    wrap.appendChild(og);
    setTimeout(function () { say(isLetter ? 'au/s-' + it.en + '.mp3' : auOf(it), it.en); }, 300);
  }

  /* ---------------- report ---------------- */
  function viewReport() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('تقرير', '#/home'));
    var known = 0, weak = [], stars = 0, total = 0;
    wordsOnly.forEach(function (it) {
      var r = P[it.id];
      if (r) { total += r.r + r.w; if (r.r >= 2) { known++; } if (r.w > 0 && r.r < 3) { weak.push(it); } if (r.s) { stars++; } }
    });
    var st = el('div', 'stat');
    st.innerHTML = '<div><b>' + known + '</b><span>كلمة اتقنها</span></div>' +
      '<div><b>' + weak.length + '</b><span>محتاجة مراجعة</span></div>' +
      '<div><b>' + stars + '</b><span>نجوم</span></div>';
    frag.appendChild(st);
    if (!weak.length) {
      frag.appendChild(el('div', 'empty', 'لسه مفيش كلمات محتاجة مراجعة.<br>العب أو اختبر، والتقرير هيتكتب لوحده.'));
    } else {
      var t = el('p', 'qask', 'الكلمات اللي بيتلخبط فيها');
      frag.appendChild(t);
      weak.slice(0, 24).forEach(function (it) {
        var r = rec(it.id);
        var row = el('div', 'rrow');
        row.innerHTML = '<img src="img/' + it.i + '.webp" alt=""><span class="n"><b class="en">' + esc(it.en) + '</b><span>' + esc(it.ar) + '</span></span>' +
          '<span class="badge">' + r.w + ' غلط</span>';
        frag.appendChild(row);
      });
      var all = el('button', 'btn', 'العبلها كلها');
      all.type = 'button';
      all.addEventListener('click', function () { startGame('pickimg', 8); });
      frag.appendChild(all);
    }
    var reset = el('button', 'btn', 'امسح التقدم');
    reset.type = 'button';
    reset.style.marginTop = '18px';
    reset.style.opacity = '.75';
    reset.addEventListener('click', function () {
      if (confirm('تمسح كل التقدم؟')) { P = {}; save(); render(); }
    });
    frag.appendChild(reset);
    frag.appendChild(el('p', 'note', 'التقرير بيتحفظ على الجهاز بس. مفيش حساب ومفيش إنترنت.'));
    return frag;
  }

  /* ---------------- search ---------------- */
  function doSearch(q, out) {
    q = (q || '').trim();
    var ql = q.toLowerCase();
    var pool = wordsOnly.concat(items.filter(function (x) { return x.kind === 'n'; }));
    var words = [], sents = [];
    if (!q) {
      words = pool.slice(0, 12);
    } else {
      pool.forEach(function (it) {
        if (it.en.toLowerCase().indexOf(ql) >= 0 || (it.ar || '').indexOf(q) >= 0 || (D.catnames[it.cat] || '').indexOf(q) >= 0) { words.push(it); }
      });
      D.sent.forEach(function (s, i) {
        if (s.en.toLowerCase().indexOf(ql) >= 0 || s.ar.indexOf(q) >= 0) { sents.push({ s: s, i: i }); }
      });
    }
    out.innerHTML = '';
    if (q && !words.length && !sents.length) { out.appendChild(el('div', 'empty', 'مفيش نتايج للكلمة دي. جرّب كلمة تانية.')); return; }
    if (words.length) {
      out.appendChild(el('p', 'rescat', q ? 'كلمات (' + words.length + ')' : 'كلمات مقترحة'));
      var g = el('div', 'grid');
      words.slice(0, 40).forEach(function (w, i) {
        var b = el('button', 'cell');
        b.type = 'button'; b.style.setProperty('--i', i % 8);
        var ar = w.ar || '';
        b.innerHTML = '<div class="ph"><img src="' + (w.i ? 'img/' + w.i + '.webp' : '') + '" alt="" data-ar="' + esc(ar) + '">' +
          (starred(w.id) ? '<span class="starred">★</span>' : '') + '</div>' +
          '<span class="lab"><span class="en">' + esc(w.en) + '</span><span class="ar">' + esc(ar) + '</span></span>';
        b.addEventListener('click', function () {
          if (w.kind === 'n') { go('#/num/' + w.num); } else { go('#/word/' + w.i + '/' + w.cat); }
        });
        g.appendChild(b);
      });
      out.appendChild(g);
    }
    if (sents.length) {
      out.appendChild(el('p', 'rescat', 'جمل (' + sents.length + ')'));
      sents.slice(0, 20).forEach(function (x, i) {
        var b = el('button', 'sent');
        b.type = 'button'; b.style.setProperty('--i', i % 8);
        b.innerHTML = '<img src="img/' + x.s.i + '.webp" alt="" data-ar=""><span class="st"><b>' + esc(x.s.en) + '</b><span>' + esc(x.s.ar) + '</span></span>';
        b.addEventListener('click', function () { go('#/sent/' + x.i); });
        out.appendChild(b);
      });
    }
  }

  function viewSearch() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('دوّر', '#/home'));
    var box = el('div', 'searchbox', '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg><input id="q" type="search" inputmode="search" placeholder="اكتب كلمة بالعربي أو بالإنجليزي" autocomplete="off">');
    frag.appendChild(box);
    var out = el('div');
    frag.appendChild(out);
    setTimeout(function () {
      var q = document.getElementById('q');
      if (q) {
        q.addEventListener('input', function () { doSearch(q.value, out); });
      }
      doSearch('', out);
    }, 40);
    return frag;
  }

  /* ---------------- favourites ---------------- */
  function viewFav() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('مفضلتي', '#/home'));
    var list = wordsOnly.filter(function (w) { return starred(w.id); });
    if (!list.length) {
      frag.appendChild(el('div', 'empty', 'لسه مفيش كلمات في المفضلة.<br>افتح أي كلمة ودوس على النجمة ★ وهتلاقيها هنا.'));
      return frag;
    }
    var g = el('div', 'grid');
    list.forEach(function (w, i) {
      var b = el('button', 'cell');
      b.type = 'button'; b.style.setProperty('--i', i % 8);
      b.innerHTML = '<div class="ph"><img src="img/' + w.i + '.webp" alt="" data-ar="' + esc(w.ar) + '"><span class="starred">★</span></div>' +
        '<span class="lab"><span class="en">' + esc(w.en) + '</span><span class="ar">' + esc(w.ar) + '</span></span>';
      b.addEventListener('click', function () { go('#/word/' + w.i + '/' + w.cat); });
      g.appendChild(b);
    });
    frag.appendChild(g);
    return frag;
  }

  /* ---------------- settings ---------------- */
  function viewSettings() {
    var frag = document.createDocumentFragment();
    frag.appendChild(header('إعدادات', '#/home'));

    var cover = el('img', 'about-cover');
    cover.src = 'cover.jpg';
    cover.alt = 'عصفور';
    cover.width = 800;
    cover.height = 420;
    frag.appendChild(cover);

    var apk = el('a', 'setrow');
    apk.href = '/downloads/asfour.apk';
    apk.setAttribute('download', '');
    apk.innerHTML = '<span class="sl"><b>نزّل نسخة أندرويد (APK)</b><span>ملف تثبيت للأندرويد</span></span><span class="apkchev">›</span>';
    frag.appendChild(apk);

    var r1 = el('div', 'setrow');
    r1.innerHTML = '<span class="sl"><b>وضع الليل</b><span>خلفية غامقة مريحة للعين</span></span>';
    var sw = el('button', 'sw' + (SET.theme === 'night' ? ' on' : ''), '<i></i>');
    sw.type = 'button';
    sw.addEventListener('click', function () {
      SET.theme = SET.theme === 'night' ? 'day' : 'night';
      sw.classList.toggle('on', SET.theme === 'night');
      saveSet();
    });
    r1.appendChild(sw);
    frag.appendChild(r1);

    var r2 = el('div', 'setrow');
    r2.innerHTML = '<span class="sl"><b>حجم الخط</b><span>كل حاجة تكبر مع بعض</span></span>';
    var seg = el('div', 'seg');
    [['s', 'صغير'], ['m', 'عادي'], ['l', 'كبير']].forEach(function (o) {
      var b = el('button', SET.fs === o[0] ? 'on' : '', o[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        SET.fs = o[0];
        Array.prototype.forEach.call(seg.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on');
        saveSet();
      });
      seg.appendChild(b);
    });
    r2.appendChild(seg);
    frag.appendChild(r2);

    var r3 = el('div', 'setrow');
    r3.innerHTML = '<span class="sl"><b>الصوت</b><span>نطق الكلمات والحروف</span></span>';
    var sw2 = el('button', 'sw' + (SET.snd !== false ? ' on' : ''), '<i></i>');
    sw2.type = 'button';
    sw2.addEventListener('click', function () {
      SET.snd = SET.snd === false;
      sw2.classList.toggle('on', SET.snd !== false);
      saveSet();
      if (SET.snd !== false) { say('au/w-cat.mp3', 'cat'); }
    });
    r3.appendChild(sw2);
    frag.appendChild(r3);

    var r4 = el('div', 'setrow');
    r4.innerHTML = '<span class="sl"><b>شاشة التعريف</b><span>شوفها تاني من الأول</span></span>';
    var b4 = el('button', 'pill', 'شوف');
    b4.type = 'button';
    b4.addEventListener('click', function () { SET.onb = false; saveSet(); showOnb(); });
    r4.appendChild(b4);
    frag.appendChild(r4);

    var r5 = el('div', 'setrow');
    r5.innerHTML = '<span class="sl"><b>التقدم</b><span>النجوم والإجابات على الجهاز</span></span>';
    var b5 = el('button', 'pill', 'امسح');
    b5.type = 'button';
    b5.addEventListener('click', function () {
      if (confirm('تمسح كل التقدم والنجوم؟')) { P = {}; save(); toast('اتمسح'); }
    });
    r5.appendChild(b5);
    frag.appendChild(r5);

    frag.appendChild(el('p', 'note', 'نسخة ' + esc(D.ver || '1.0.0') + ' · بيشتغل بلا إنترنت ومفيش حساب.'));
    return frag;
  }

  /* ---------------- onboarding ---------------- */
  function showOnb() {
    var old = document.getElementById('onb');
    if (old) { old.remove(); }
    var steps = [
      { img: 'img/cover.webp', t: 'عصفور', p: 'إنجليزي للأطفال بالصوت والصورة. حروف وكلمات وأرقام وجمل — بلا إنترنت.' },
      { img: 'img/cat.webp', t: 'كل كلمة بصورة وصوت', p: 'دوس على الصورة تسمع الكلمة. الحرف الكبير تسمع اسمه، والصغير تسمع صوته.' },
      { img: 'img/three.webp', t: 'أصوات مصرية', p: 'قسم «الأصوات» بيعلّم الفرق بين P و B و V و TH — الأصوات اللي بتخلي الطفل يقول «بيرد» بدل bird.' }
    ];
    var i = 0;
    var box = el('div');
    box.id = 'onb';
    function draw() {
      var s = steps[i];
      box.innerHTML = '<img class="ob-art" src="' + s.img + '" alt="" data-ar="">' +
        '<h2>' + esc(s.t) + '</h2><p>' + esc(s.p) + '</p>' +
        '<div class="dots2">' + steps.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        '<button class="go" type="button">' + (i === steps.length - 1 ? 'يلا نبدأ' : 'التالي') + '</button>' +
        (i < steps.length - 1 ? '<button class="skip" type="button">تخطّي</button>' : '');
      box.querySelector('.go').addEventListener('click', function () {
        if (i < steps.length - 1) { i++; draw(); } else { close(); }
      });
      var sk = box.querySelector('.skip');
      if (sk) { sk.addEventListener('click', close); }
      fixImages(box);
    }
    function close() { SET.onb = true; saveSet(); box.remove(); }
    document.body.appendChild(box);
    draw();
  }

  /* ---------------- robustness ---------------- */
  function fixImages(root) {
    if (!root) { return; }
    Array.prototype.forEach.call(root.querySelectorAll('img'), function (im) {
      if (im.dataset.bound) { return; }
      im.dataset.bound = '1';
      im.addEventListener('error', function () {
        var d = document.createElement('div');
        d.className = 'phfb ' + (im.className || '');
        if (im.parentNode) { im.parentNode.replaceChild(d, im); }
      });
    });
  }
  function showCrash() {
    try {
      app.innerHTML = '';
      var d = el('div', 'result');
      d.innerHTML = '<h3>حصلت مشكلة صغيرة</h3><p>اقفل التطبيق وافتحه تاني، وكل حاجة هترجع زي ما هي.</p>';
      var b = el('button', 'btn', 'من الأول');
      b.type = 'button';
      b.addEventListener('click', function () { location.hash = '#/home'; location.reload(); });
      d.appendChild(b);
      app.appendChild(d);
      setTabs(false, 'home');
    } catch (e) {}
  }

  /* ---------------- render ---------------- */
  function render() {
    stopAudio();
    try {
      renderInner();
    } catch (e) {
      showCrash();
    }
    fixImages(app);
  }

  function renderInner() {
    var r = route || '#/home';
    var parts = r.replace(/^#\//, '').split('/');
    var frag, tabs = true, active = 'home';

    if (parts[0] === 'home' || !parts[0]) { frag = viewHome(); }
    else if (parts[0] === 'letters') { frag = viewLetters(); }
    else if (parts[0] === 'letter') { frag = viewLetter(decodeURIComponent(parts[1] || 'A').toUpperCase()); tabs = false; }
    else if (parts[0] === 'cats') { frag = viewCats(); }
    else if (parts[0] === 'cat') { frag = viewCat(parts[1]); }
    else if (parts[0] === 'word') { frag = viewWord(parts[1], parts[2]); tabs = false; }
    else if (parts[0] === 'nums') { frag = viewNums(); }
    else if (parts[0] === 'num') { frag = viewNum(parseInt(parts[1], 10)); tabs = false; }
    else if (parts[0] === 'sents') { frag = viewSents(); }
    else if (parts[0] === 'sent') { frag = viewSent(parseInt(parts[1], 10)); tabs = false; }
    else if (parts[0] === 'sounds') { frag = viewSounds(); }
    else if (parts[0] === 'sound') { frag = viewSound(parts[1]); tabs = false; }
    else if (parts[0] === 'play') { frag = viewPlay(); active = 'play'; }
    else if (parts[0] === 'game') { startGame(parts[1], parts[1] === 'match' ? 4 : 8); return; }
    else if (parts[0] === 'test') { viewTest(); return; }
    else if (parts[0] === 'report') { frag = viewReport(); active = 'report'; }
    else if (parts[0] === 'search') { frag = viewSearch(); }
    else if (parts[0] === 'fav') { frag = viewFav(); }
    else if (parts[0] === 'settings') { frag = viewSettings(); }
    else { frag = viewHome(); }

    app.innerHTML = '';
    app.appendChild(frag);
    setTabs(tabs, active);
    window.scrollTo(0, 0);
  }

  /* ---------------- boot ---------------- */
  try { if (location.search.indexOf('noob=1') >= 0) { SET.onb = true; } if (location.search.indexOf('night=1') >= 0) { SET.theme = 'night'; } } catch (e) {}
  applySet();
  window.addEventListener('error', function () { try { showCrash(); } catch (e) {} });
  try {
    new MutationObserver(function () { fixImages(app); }).observe(app, { childList: true, subtree: true });
  } catch (e) {}
  route = location.hash || '#/home';
  render();
  if (!SET.onb) { setTimeout(showOnb, 700); }
  setTimeout(function () {
    var sp = document.getElementById('splash');
    if (sp) { sp.classList.add('gone'); setTimeout(function () { sp.remove(); }, 600); }
  }, 520);

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
