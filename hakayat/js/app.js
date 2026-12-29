(function(){
  'use strict';
  const $ = s => document.querySelector(s);
  const home = $('#home'), reader = $('#reader'), shelf = $('#shelf');
  const base = $('#base'), turn = $('#turn'), book = $('#book'), stage = $('#stage');
  const rTitle = $('#rTitle'), rNum = $('#rNum'), railFill = $('#railFill'), hint = $('#hint');
  const btnNext = $('#btnNext'), btnPrev = $('#btnPrev');
  const emptyMsg = $('#emptyMsg'), qEl = $('#q'), qClear = $('#qClear');
  const btnFavFilter = $('#btnFavFilter'), btnSettings = $('#btnSettings');
  const sheetWrap = $('#sheetWrap'), favCount = $('#favCount'), nightBtn = $('#nightBtn');
  const intro = $('#intro'), toastEl = $('#toast');

  /* ---------------- storage ---------------- */
  const LS = {
    get(k, d){ try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch(e){ return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  };
  const K_PROG = 'hk.pos.v1', K_FAV = 'hk.fav.v1', K_SET = 'hk.set.v1', K_INTRO = 'hk.intro.v1', K_LAST = 'hk.last.v1';

  let prog = LS.get(K_PROG, {}) || {};
  let favs = LS.get(K_FAV, []) || [];
  const set = Object.assign({ fs: '2', night: false }, LS.get(K_SET, {}) || {});

  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const clamp = (v,a,b) => v < a ? a : v > b ? b : v;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* ---------------- settings ---------------- */
  function applySettings(){
    document.documentElement.dataset.fs = set.fs;
    document.documentElement.classList.toggle('night', !!set.night);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', set.night ? '#171009' : '#F6EDDC');
    document.querySelectorAll('#fsSeg button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.fs === set.fs ? 'true' : 'false');
    });
    if (nightBtn) nightBtn.setAttribute('aria-checked', set.night ? 'true' : 'false');
  }
  function saveSettings(){ LS.set(K_SET, set); applySettings(); }

  /* ---------------- text search ---------------- */
  function norm(t){
    return String(t)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064Aa-z0-9\s]/gi, ' ')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  let index = null;
  function buildIndex(){
    index = STORIES.map(st => ({
      id: st.id,
      t: norm(st.title + ' ' + st.sub),
      p: st.pages.map(p => norm(p.text))
    }));
  }
  function hitPage(stId, needle){
    if (!index) buildIndex();
    const row = index.find(r => r.id === stId);
    if (!row) return -1;
    const st = STORIES.find(s => s.id === stId);
    for (let i = 0; i < row.p.length; i++){
      if (row.p[i].indexOf(needle) >= 0) return i;
    }
    return -1;
  }

  /* ---------------- shelf ---------------- */
  let query = '', favMode = false;

  function matches(st, nq){
    if (!nq) return { ok: true, page: -1 };
    if (!index) buildIndex();
    const row = index.find(r => r.id === st.id);
    if (!row) return { ok: false, page: -1 };
    if (row.t.indexOf(nq) >= 0) return { ok: true, page: -1 };
    const p = hitPage(st.id, nq);
    return p >= 0 ? { ok: true, page: p } : { ok: false, page: -1 };
  }

  function renderShelf(){
    shelf.innerHTML = '';
    const nq = norm(query);
    let shown = 0;
    STORIES.forEach(st => {
      const m = matches(st, nq);
      if (!m.ok) return;
      const isFav = favs.indexOf(st.id) >= 0;
      if (favMode && !isFav) return;
      shown++;

      const p = prog[st.id] || 0;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML =
        '<button class="coverbtn" type="button" aria-label="افتح ' + esc(st.title) + '">' +
          '<span class="cover">' +
            '<img src="' + st.cover + '" alt="">' +
            '<span class="cgrad"></span>' +
            '<span class="ctxt"><span class="ct">' + esc(st.title) + '</span>' +
            '<span class="cs">' + esc(st.sub) + '</span></span>' +
          '</span>' +
        '</button>' +
        '<button class="fav" type="button" aria-pressed="' + (isFav ? 'true' : 'false') + '" aria-label="' +
          (isFav ? 'شيل من المفضلة' : 'أضف للمفضلة') + '">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="' + (isFav ? 'currentColor' : 'none') +
          '" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.6 12 20 12 20z"/></svg>' +
        '</button>' +
        '<span class="cmeta' + (p > 0 ? ' done' : '') + '">' +
          (m.page >= 0 && p === 0 ? 'في الصفحة ' + AR(m.page + 1)
            : p > 0 ? 'كمّلت صفحة ' + AR(p) : AR(st.pages.length) + ' صفحة') +
        '</span>';

      card.querySelector('.coverbtn').addEventListener('click', () => {
        const start = m.page >= 0 ? m.page : (p > 0 ? p - 1 : 0);
        open(st.id, start);
      });
      card.querySelector('.fav').addEventListener('click', e => { e.stopPropagation(); toggleFav(st.id); });
      shelf.appendChild(card);
    });

    if (!shown){
      emptyMsg.hidden = false;
      emptyMsg.textContent = favMode && !nq
        ? 'لسه مفيش حكايات في المفضلة — دوس القلب على أي حكاية.'
        : 'مفيش حكاية فيها «' + query.trim() + '». جرّب كلمة تانية.';
    } else {
      emptyMsg.hidden = true;
    }
    if (btnFavFilter) btnFavFilter.setAttribute('aria-pressed', favMode ? 'true' : 'false');
    if (favCount) favCount.textContent = AR(favs.length) + ' حكاية';
    qClear.hidden = !query;
  }

  function toggleFav(id){
    const i = favs.indexOf(id);
    if (i >= 0){ favs.splice(i, 1); toast('اتشالت من المفضلة'); }
    else { favs.push(id); toast('اتحفظت في المفضلة'); }
    LS.set(K_FAV, favs);
    renderShelf();
    if (!reader.hidden && cur && cur.id === id) paintFav();
  }
  function paintFav(){
    const on = cur && favs.indexOf(cur.id) >= 0;
    const b = $('#btnFav');
    if (!b) return;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'شيل من المفضلة' : 'أضف للمفضلة');
    const svg = b.querySelector('svg');
    if (svg) svg.setAttribute('fill', on ? 'currentColor' : 'none');
  }

  /* ---------------- toast ---------------- */
  let toastT = null;
  function toast(msg){
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastEl.hidden = true; }, 260);
    }, 1900);
  }

  /* ---------------- reader ---------------- */
  let cur = null, idx = 0, turning = false, drag = null, hinted = false;

  const endEl = document.createElement('div');
  endEl.className = 'end';
  endEl.hidden = true;
  endEl.innerHTML = '<h3>خلصت الحكاية</h3><p id="endTxt"></p>' +
    '<button class="btn" id="againBtn" type="button">اقرأها تاني</button>' +
    '<button class="btn ghost" id="endFavBtn" type="button">أضف للمفضلة</button>';
  book.appendChild(endEl);
  endEl.querySelector('#againBtn').addEventListener('click', () => {
    idx = 0; endEl.hidden = true; fill(base, cur, idx); paint();
  });
  endEl.querySelector('#endFavBtn').addEventListener('click', () => { if (cur) toggleFav(cur.id); });

  const warmed = new Set();
  function warm(st, i){
    if (!st || i < 0 || i >= st.pages.length) return;
    const src = st.pages[i].img;
    if (warmed.has(src)) return;
    warmed.add(src);
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    if (im.decode) im.decode().catch(() => {});
  }
  function fill(el, st, i){
    const p = st.pages[i];
    let img = el.querySelector('img');
    if (!img){
      el.innerHTML = '<img alt=""><div class="ptext"></div><div class="folio"></div><div class="shade"></div>';
      img = el.querySelector('img');
    }
    if (img.getAttribute('src') !== p.img) img.setAttribute('src', p.img);
    el.querySelector('.ptext').textContent = p.text;
    el.querySelector('.folio').textContent = AR(i + 1);
    el.dataset.i = i;
    el.style.transform = '';
    el.style.zIndex = 1;
    el.style.opacity = 1;
    el.querySelector('.shade').style.opacity = 0;
  }
  function paint(){
    rNum.textContent = 'صفحة ' + AR(idx + 1) + ' من ' + AR(cur.pages.length);
    railFill.style.width = ((idx + 1) / cur.pages.length * 100) + '%';
    prog[cur.id] = idx + 1;
    LS.set(K_PROG, prog);
    LS.set(K_LAST, { id: cur.id, p: idx + 1 });
    if (btnNext) btnNext.classList.toggle('dim', idx >= cur.pages.length - 1);
    if (btnPrev) btnPrev.classList.toggle('dim', idx <= 0);
    warm(cur, idx + 1); warm(cur, idx - 1);
    if (!endEl.hidden){
      const b = endEl.querySelector('#endFavBtn');
      if (b) b.textContent = favs.indexOf(cur.id) >= 0 ? 'شيلها من المفضلة' : 'أضف للمفضلة';
    }
  }
  function open(id, start){
    cur = STORIES.find(s => s.id === id);
    if (!cur) return;
    idx = clamp(start || 0, 0, cur.pages.length - 1);
    home.hidden = true;
    reader.hidden = false;
    endEl.hidden = true;
    turn.hidden = true;
    rTitle.textContent = cur.title;
    fill(base, cur, idx);
    paint();
    paintFav();
    if (!hinted){ hint.classList.add('show'); hinted = true;
      setTimeout(() => hint.classList.remove('show'), 3200); }
    window.scrollTo(0, 0);
    if (!history.state || !history.state.reader) history.pushState({ reader: 1 }, '');
  }
  function close(){
    reader.hidden = true;
    home.hidden = false;
    renderShelf();
    window.scrollTo(0, 0);
  }
  $('#btnBack').addEventListener('click', () => {
    if (history.state && history.state.reader) history.back(); else close();
  });
  window.addEventListener('popstate', () => { if (!reader.hidden) close(); });

  function shadeOf(el){ return el.querySelector('.shade'); }

  function beginTurn(dir){
    if (!cur) return false;
    if (dir > 0){
      if (idx >= cur.pages.length - 1) return false;
      fill(turn, cur, idx);
      turn.hidden = false;
      turn.style.zIndex = 3;
      fill(base, cur, idx + 1);
      const bs = shadeOf(base);
      bs.style.background = 'linear-gradient(to right, rgba(24,14,4,.55), rgba(24,14,4,.10) 52%, rgba(24,14,4,0))';
      bs.style.opacity = 0;
    } else {
      if (idx <= 0) return false;
      fill(turn, cur, idx - 1);
      turn.hidden = false;
      turn.style.zIndex = 3;
      turn.style.transform = 'rotateY(100deg)';
      shadeOf(turn).style.opacity = .9;
    }
    turning = true;
    return true;
  }
  function applyTurn(dx){
    const W = book.clientWidth || 1;
    if (drag.dir > 0){
      const t = clamp(dx / W, 0, 1);
      turn.style.transform = 'rotateY(' + (t * 100) + 'deg)';
      shadeOf(turn).style.opacity = t * .9;
      const bs = shadeOf(base); if (bs) bs.style.opacity = t * .55;
    } else {
      const t = clamp(-dx / W, 0, 1);
      turn.style.transform = 'rotateY(' + (100 - t * 100) + 'deg)';
      shadeOf(turn).style.opacity = (1 - t) * .9;
    }
  }
  function animateTurn(el, transform, shade, done){
    el.classList.add('anim');
    const sh = shadeOf(el);
    if (sh) sh.classList.add('animshade');
    requestAnimationFrame(() => {
      el.style.transform = transform;
      if (sh) sh.style.opacity = shade;
    });
    setTimeout(() => {
      el.classList.remove('anim');
      if (sh) sh.classList.remove('animshade');
      done && done();
    }, 280);
  }
  function commitForward(){
    const bs = shadeOf(base); if (bs) bs.style.opacity = .6;
    animateTurn(turn, 'rotateY(105deg)', 1, () => {
      idx = Math.min(idx + 1, cur.pages.length - 1);
      fill(base, cur, idx);
      turn.hidden = true;
      paint();
      turning = false;
    });
  }
  function cancelForward(){
    const bs = shadeOf(base); if (bs) bs.style.opacity = 0;
    animateTurn(turn, 'rotateY(0deg)', 0, () => {
      turn.hidden = true;
      fill(base, cur, idx);
      paint();
      turning = false;
    });
  }
  function commitBack(){
    animateTurn(turn, 'rotateY(0deg)', 0, () => {
      idx = Math.max(idx - 1, 0);
      fill(base, cur, idx);
      turn.hidden = true;
      paint();
      turning = false;
    });
  }
  function cancelBack(){
    animateTurn(turn, 'rotateY(100deg)', .9, () => {
      turn.hidden = true;
      fill(base, cur, idx);
      turning = false;
    });
  }

  function next(){ if (turning || !cur) return;
    if (idx >= cur.pages.length - 1){ showEnd(); return; }
    beginTurn(1); commitForward();
  }
  function prev(){ if (turning || !cur) return;
    if (!endEl.hidden){ endEl.hidden = true; return; }
    if (idx <= 0) return;
    beginTurn(-1); commitBack();
  }
  function showEnd(){
    endEl.querySelector('#endTxt').textContent = '«' + cur.title + '» — ' + AR(cur.pages.length) + ' صفحة.';
    const b = endEl.querySelector('#endFavBtn');
    if (b) b.textContent = favs.indexOf(cur.id) >= 0 ? 'شيلها من المفضلة' : 'أضف للمفضلة';
    endEl.hidden = false;
    railFill.style.width = '100%';
  }

  /* pointer / touch */
  stage.addEventListener('pointerdown', e => {
    if (turning || !cur || !endEl.hidden) return;
    if (e.target.closest && e.target.closest('.navbtn')) return;
    drag = { x0: e.clientX, y0: e.clientY, dx: 0, dir: 0, mode: null, t: Date.now() };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.mode){
      if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.2){ drag.mode = 'v'; return; }
      drag.dir = dx > 0 ? 1 : -1;
      if (!beginTurn(drag.dir)){ drag.mode = 'v'; return; }
      drag.mode = 'h';
    }
    if (drag.mode !== 'h') return;
    drag.dx = dx;
    applyTurn(dx);
  });
  stage.addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.mode === 'h'){
      const W = book.clientWidth || 1;
      const far = Math.abs(d.dx) / W > .26 || (Math.abs(d.dx) > 60 && Date.now() - d.t < 320);
      if (d.dir > 0) far ? commitForward() : cancelForward();
      else far ? commitBack() : cancelBack();
      return;
    }
    if (d.mode) return;
    if (Date.now() - d.t > 700) return;
    const r = stage.getBoundingClientRect();
    const x = (e.clientX || d.x0) - r.left;
    if (x < r.width * .35) next();
    else if (x > r.width * .65) prev();
  });
  stage.addEventListener('pointercancel', () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.mode === 'h'){ d.dir > 0 ? cancelForward() : cancelBack(); }
  });
  document.addEventListener('keydown', e => {
    if (reader.hidden) return;
    if (e.key === 'ArrowLeft') next();
    if (e.key === 'ArrowRight') prev();
    if (e.key === 'Escape') close();
  });

  if (btnNext) btnNext.addEventListener('click', e => { e.stopPropagation(); next(); });
  if (btnPrev) btnPrev.addEventListener('click', e => { e.stopPropagation(); prev(); });

  /* ---------------- share ---------------- */
  function shareLink(){
    if (!cur) return;
    const url = location.origin + location.pathname + '?s=' + encodeURIComponent(cur.id) + '&p=' + (idx + 1);
    const data = { title: 'حكايات — ' + cur.title, text: 'اقرأ «' + cur.title + '» من تطبيق حكايات', url: url };
    if (navigator.share){
      navigator.share(data).catch(err => {
        if (err && err.name === 'AbortError') return;
        copyText(url);
      });
      return;
    }
    copyText(url);
  }
  function copyText(text){
    const done = () => toast('اتنقل اللينك');
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(() => legacyCopy(text, done));
    } else legacyCopy(text, done);
  }
  function legacyCopy(text, done){
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      document.execCommand('copy'); document.body.removeChild(ta); done();
    } catch(e){ toast(text); }
  }
  const btnShare = $('#btnShare');
  if (btnShare) btnShare.addEventListener('click', shareLink);
  const btnFav = $('#btnFav');
  if (btnFav) btnFav.addEventListener('click', () => { if (cur) toggleFav(cur.id); });

  /* ---------------- search + filters ---------------- */
  let qT = null;
  if (qEl) qEl.addEventListener('input', () => {
    clearTimeout(qT);
    qT = setTimeout(() => { query = qEl.value; renderShelf(); }, 110);
  });
  if (qClear) qClear.addEventListener('click', () => {
    qEl.value = ''; query = ''; renderShelf(); qEl.focus();
  });
  if (btnFavFilter) btnFavFilter.addEventListener('click', () => {
    favMode = !favMode; renderShelf();
    if (favMode && !favs.length) toast('لسه مفيش حكايات في المفضلة');
  });

  /* ---------------- settings sheet ---------------- */
  function openSheet(){
    if (!sheetWrap) return;
    if (favCount) favCount.textContent = AR(favs.length) + ' حكاية';
    sheetWrap.hidden = false;
    requestAnimationFrame(() => sheetWrap.classList.add('show'));
  }
  function closeSheet(){
    if (!sheetWrap) return;
    sheetWrap.classList.remove('show');
    setTimeout(() => { sheetWrap.hidden = true; }, 220);
  }
  if (btnSettings) btnSettings.addEventListener('click', openSheet);
  const sheetBack = $('#sheetBack'), btnCloseSheet = $('#btnCloseSheet');
  if (sheetBack) sheetBack.addEventListener('click', closeSheet);
  if (btnCloseSheet) btnCloseSheet.addEventListener('click', closeSheet);
  document.querySelectorAll('#fsSeg button').forEach(b => {
    b.addEventListener('click', () => { set.fs = b.dataset.fs; saveSettings(); });
  });
  if (nightBtn) nightBtn.addEventListener('click', () => { set.night = !set.night; saveSettings(); });

  /* ---------------- intro ---------------- */
  function showIntro(){
    if (!intro) return;
    intro.hidden = false;
    requestAnimationFrame(() => intro.classList.add('show'));
  }
  function hideIntro(){
    if (!intro) return;
    intro.classList.remove('show');
    setTimeout(() => { intro.hidden = true; }, 240);
    LS.set(K_INTRO, true);
  }
  const btnStart = $('#btnStart');
  if (btnStart) btnStart.addEventListener('click', hideIntro);

  /* ---------------- image failure guard ---------------- */
  document.addEventListener('error', e => {
    const t = e.target;
    if (t && t.tagName === 'IMG'){
      t.style.visibility = 'hidden';
      const p = t.parentElement;
      if (p) p.classList.add('imgfail');
    }
  }, true);
  window.addEventListener('error', () => {});
  window.addEventListener('unhandledrejection', e => { e.preventDefault && e.preventDefault(); });

  /* ---------------- install ---------------- */
  const btnInstall = $('#btnInstall');
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    if (btnInstall) btnInstall.hidden = false;
  });
  if (btnInstall) btnInstall.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (err) {}
    deferred = null;
    btnInstall.hidden = true;
  });
  window.addEventListener('appinstalled', () => { if (btnInstall) btnInstall.hidden = true; });

  /* iOS: no install button, one-time footer line */
  (function(){
    const iosHint = $('#iosHint');
    if (!iosHint) return;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (!isIOS || standalone) return;
    try {
      if (!localStorage.getItem('hk.ioshint.v1')) { iosHint.hidden = false; localStorage.setItem('hk.ioshint.v1', '1'); }
    } catch (e) { iosHint.hidden = false; }
  })();

  /* ---------------- boot ---------------- */
  const q = new URLSearchParams(location.search);
  applySettings();
  buildIndex();

  const about = $('#aboutLine');
  if (about) about.textContent = AR(STORIES.length) + ' حكاية · ' +
    AR(STORIES.reduce((n, s) => n + s.pages.length, 0)) + ' صفحة · تُقرأ بلا إنترنت';

  renderShelf();

  const wantIntro = !LS.get(K_INTRO, false) && !q.get('demo') && !q.get('s');
  if (wantIntro){ showIntro(); } else { const sp = $('#splash'); if (sp) sp.hidden = true; }

  /* ---------- splash ---------- */
  (function(){
    const sp = $('#splash');
    if (!sp) return;
    if (!wantIntro || q.get('ns') === '1'){ sp.hidden = true; return; }
    let done = false;
    const kill = () => {
      if (done) return; done = true;
      sp.classList.add('out');
      setTimeout(() => { sp.hidden = true; }, 520);
    };
    if (document.readyState === 'complete') setTimeout(kill, 620);
    else window.addEventListener('load', () => setTimeout(kill, 560));
    setTimeout(kill, 2000);
  })();

  /* service worker */
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0){
    const hadSW = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadSW || reloaded) return;
      reloaded = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* ---------- deep link ---------- */
  if (q.get('swupd') && !q.get('s')){
    const last = LS.get(K_LAST, null);
    if (last && last.id && STORIES.some(st => st.id === last.id)) open(last.id, (last.p || 1) - 1);
  }
  if (q.get('s')){
    const st = STORIES.find(s => s.id === q.get('s'));
    if (st) open(st.id, (parseInt(q.get('p'), 10) || 1) - 1);
  }

  /* ---------- visual demo hooks ---------- */
  if (q.get('demo') === 'read'){ open(q.get('s') || 's1', (parseInt(q.get('p'),10) || 1) - 1); }
  if (q.get('demo') === 'end'){ open('s1', 11); showEnd(); }
  if (q.get('demo') === 'turn'){
    open('s1', 0);
    setTimeout(() => {
      if (beginTurn(1)){
        turning = false;
        turn.style.transform = 'rotateY(46deg)';
        shadeOf(turn).style.opacity = .45;
      }
    }, 60);
  }
  if (q.get('demo') === 'search'){
    const s = q.get('q') || 'فانوس';
    if (qEl){ qEl.value = s; query = s; renderShelf(); }
  }
  if (q.get('demo') === 'fav'){
    if (!favs.length){ favs = ['s1', 's9', 's3']; LS.set(K_FAV, favs); }
    favMode = true; renderShelf();
  }
  if (q.get('demo') === 'sheet'){ openSheet(); }
  if (q.get('demo') === 'night'){ set.night = true; saveSettings(); open('s9', 6); }
  if (q.get('demo') === 'intro'){ showIntro(); }

  if (q.get('demo') === 'swcheck'){
    (async () => {
      const out = [];
      try {
        await navigator.serviceWorker.register('sw.js');
        await navigator.serviceWorker.ready;
        const keys = await caches.keys();
        out.push('caches: ' + keys.join(','));
        const name = keys.filter(k => k.indexOf('hk-') === 0)[0] || keys[0];
        const c = await caches.open(name);
        const reqs = await c.keys();
        out.push('cached files: ' + reqs.length);
        out.push('s9 cover cached: ' + !!(await c.match('img/s9/00.webp')));
        out.push('css cached: ' + !!(await c.match('css/style.css')));
        out.push('data.js cached: ' + !!(await c.match('js/data.js')));
        out.push('controller: ' + !!navigator.serviceWorker.controller);
      } catch(e){ out.push('ERR ' + e.message); }
      const pre = document.createElement('pre'); pre.id = 'testout';
      pre.textContent = out.join('\n'); document.body.appendChild(pre);
    })();
  }
  if (q.get('demo') === 'selftest'){
    const out = [];
    const ok = (n, c) => out.push((c ? 'PASS ' : 'FAIL ') + n);
    const step = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      try {
        await step(60);
        ok('shelf renders ' + STORIES.length, document.querySelectorAll('.card').length === STORIES.length);
        await step(700);
        const imgs = Array.from(document.querySelectorAll('#shelf img'));
        const badImgs = imgs.filter(i => !(i.complete && i.naturalWidth > 0));
        ok('shelf images decoded ' + (imgs.length - badImgs.length) + '/' + imgs.length, badImgs.length === 0);
        document.querySelector('.card .coverbtn').click();
        await step(80);
        ok('reader opens', !reader.hidden && rTitle.textContent.length > 2);
        ok('progress saved', Object.keys(prog).length > 0);
        const fid = cur.id, was = favs.indexOf(fid) >= 0;
        $('#btnFav').click();
        await step(50);
        ok('fav toggles on', (favs.indexOf(fid) >= 0) !== was);
        $('#btnFav').click();
        await step(50);
        ok('fav toggles off', (favs.indexOf(fid) >= 0) === was);
        $('#btnBack').click();
        await step(200);
        ok('back to shelf', !home.hidden && reader.hidden);
        const total = document.querySelectorAll('.card').length;
        qEl.value = 'فانوس'; qEl.dispatchEvent(new Event('input'));
        await step(250);
        const found = document.querySelectorAll('.card').length;
        ok('search narrows ' + total + '->' + found, found > 0 && found < total);
        qEl.value = 'زرافة'; qEl.dispatchEvent(new Event('input'));
        await step(250);
        ok('empty state shows', !emptyMsg.hidden && document.querySelectorAll('.card').length === 0);
        qEl.value = ''; qEl.dispatchEvent(new Event('input'));
        await step(250);
        ok('search cleared ' + document.querySelectorAll('.card').length, document.querySelectorAll('.card').length === total);
        favs = ['s1', 's9']; LS.set(K_FAV, favs);
        btnFavFilter.click(); await step(80);
        ok('fav filter shows 2', document.querySelectorAll('.card').length === 2);
        btnFavFilter.click(); await step(80);
        ok('fav filter off', document.querySelectorAll('.card').length === total);
        openSheet(); await step(120);
        ok('sheet opens', !sheetWrap.hidden);
        document.querySelector('#fsSeg button[data-fs="3"]').click(); await step(40);
        ok('font size 3 applied', document.documentElement.dataset.fs === '3');
        nightBtn.click(); await step(40);
        ok('night on', document.documentElement.classList.contains('night'));
        nightBtn.click(); await step(40);
        ok('night off', !document.documentElement.classList.contains('night'));
        closeSheet(); await step(350);
        ok('sheet closes', sheetWrap.hidden);
        const savedSet = JSON.parse(localStorage.getItem(K_SET) || '{}');
        ok('settings persisted', savedSet.fs === '3');
        open('s1', 0); await step(80);
        try { $('#btnShare').click(); ok('share runs', true); } catch(e){ ok('share runs', false); }
        await step(150);
        const bad = document.createElement('img');
        bad.src = 'img/nope.webp';
        document.body.appendChild(bad);
        await step(300);
        ok('img fail guard', bad.style.visibility === 'hidden' || (bad.parentElement && bad.parentElement.classList.contains('imgfail')));
        const pre = document.createElement('pre');
        pre.id = 'testout';
        pre.textContent = out.join('\n');
        document.body.appendChild(pre);
      } catch(err){
        const pre = document.createElement('pre');
        pre.id = 'testout';
        pre.textContent = out.join('\n') + '\nFAIL exception: ' + err.message;
        document.body.appendChild(pre);
      }
    })();
  }
})();
