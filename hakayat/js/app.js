(function(){
  'use strict';
  const $ = s => document.querySelector(s);
  const home = $('#home'), reader = $('#reader'), shelf = $('#shelf');
  const base = $('#base'), turn = $('#turn'), book = $('#book'), stage = $('#stage');
  const rTitle = $('#rTitle'), rNum = $('#rNum'), railFill = $('#railFill'), hint = $('#hint');
  const btnNext = $('#btnNext'), btnPrev = $('#btnPrev');

  const KEY = 'hk.pos.v1';
  const store = {
    all(){ try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ return {}; } },
    set(id, page){ const s = this.all(); s[id] = page; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e){} }
  };
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const clamp = (v,a,b) => v < a ? a : v > b ? b : v;

  /* ---------------- home ---------------- */
  function renderShelf(){
    shelf.innerHTML = '';
    const pos = store.all();
    STORIES.forEach(st => {
      const p = pos[st.id] || 0;
      const b = document.createElement('button');
      b.className = 'card';
      b.type = 'button';
      b.innerHTML =
        '<span class="cover">' +
          '<img src="' + st.cover + '" alt="">' +
          '<span class="cgrad"></span>' +
          '<span class="ctxt"><span class="ct">' + st.title + '</span>' +
          '<span class="cs">' + st.sub + '</span></span>' +
        '</span>' +
        '<span class="cmeta' + (p > 0 ? ' done' : '') + '">' +
          (p >= st.pages.length ? 'خلصتها ✓' : p > 0 ? 'كمّلت صفحة ' + AR(p) : AR(st.pages.length) + ' صفحة') +
        '</span>';
      b.addEventListener('click', () => open(st.id, p > 0 ? p - 1 : 0));
      shelf.appendChild(b);
    });
  }

  /* ---------------- reader ---------------- */
  let cur = null, idx = 0, turning = false, drag = null, hinted = false;

  const endEl = document.createElement('div');
  endEl.className = 'end';
  endEl.hidden = true;
  endEl.innerHTML = '<h3>خلصت الحكاية</h3><p id="endTxt"></p>' +
    '<button class="btn" id="againBtn" type="button">اقرأها تاني</button>';
  book.appendChild(endEl);
  endEl.querySelector('#againBtn').addEventListener('click', () => {
    idx = 0; endEl.hidden = true; fill(base, cur, idx); paint();
  });

  function fill(el, st, i){
    const p = st.pages[i];
    el.innerHTML = '<img src="' + p.img + '" alt="">' +
      '<div class="ptext">' + p.text + '</div>' +
      '<div class="folio">' + AR(i + 1) + '</div>' +
      '<div class="shade"></div>';
    el.dataset.i = i;
    el.style.transform = '';
    el.style.zIndex = 1;
    el.style.opacity = 1;
    el.querySelector('.shade').style.opacity = 0;
  }
  function paint(){
    rNum.textContent = 'صفحة ' + AR(idx + 1) + ' من ' + AR(cur.pages.length);
    railFill.style.width = ((idx + 1) / cur.pages.length * 100) + '%';
    store.set(cur.id, idx + 1);
    if (btnNext) btnNext.classList.toggle('dim', idx >= cur.pages.length - 1);
    if (btnPrev) btnPrev.classList.toggle('dim', idx <= 0);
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
    }, 340);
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

  renderShelf();

  /* ---------- install ---------- */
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

  /* ---------- splash ---------- */
  (function(){
    const sp = $('#splash');
    if (!sp) return;
    if (new URLSearchParams(location.search).get('ns') === '1'){ sp.hidden = true; return; }
    let done = false;
    const kill = () => {
      if (done) return; done = true;
      sp.classList.add('out');
      setTimeout(() => { sp.hidden = true; }, 520);
    };
    if (document.readyState === 'complete') setTimeout(kill, 700);
    else window.addEventListener('load', () => setTimeout(kill, 620));
    setTimeout(kill, 2400);
  })();

  /* service worker */
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0){
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* visual demo hooks */
  const q = new URLSearchParams(location.search);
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
})();
