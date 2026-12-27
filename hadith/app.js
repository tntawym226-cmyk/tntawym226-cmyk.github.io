/* أحاديث — تطبيق الأربعين النووية */
(function () {
  'use strict';

  const DATA = window.HADITHS || [];
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toAr = (n) => String(n).split('').map(c => /\d/.test(c) ? AR[+c] : c).join('');

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('hadith.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('hadith.' + k, JSON.stringify(v)); } catch (e) {} }
  };

  let favorites = new Set(store.get('favs', []));
  let fontSize = store.get('size', 23);
  let theme = (/[?&]theme=dark/.test(location.search)) ? 'dark' : store.get('theme', 'light');
  let current = null;   // index in DATA
  let query = '';

  /* ---------- text helpers ---------- */
  function normalize(s) {
    return (s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const SUFFIXES = ['ات','ون','ين','ان','ها','هم','هن','كم','نا','ه','ي'];
  const PREPS = 'وفبكل';

  function stemKey(word, isQuery) {
    let w = normalize(word);
    if (!w) return '';
    if (isQuery) w = w.replace(/(.)\1{2,}/g, '$1');           // حروف مكررة = خطأ مطبعي
    if (w.length > 4 && PREPS.indexOf(w[0]) > -1 && w.slice(1, 3) === 'ال') w = w.slice(1);
    if (w.length > 4 && w.slice(0, 2) === 'ال') w = w.slice(2);
    let again = true;
    while (again) {
      again = false;
      for (let i = 0; i < SUFFIXES.length; i++) {
        const s = SUFFIXES[i];
        if (w.length - s.length >= 2 && w.slice(-s.length) === s) { w = w.slice(0, -s.length); again = true; break; }
      }
    }
    if (w.length >= 3 && 'اوي'.indexOf(w[w.length - 1]) > -1) w = w.slice(0, -1);
    return w;
  }

  // مترادفات: مسار ثالث فقط بعد فشل الحرفي والجذع
  const SYNONYMS = { 'صيام': 'صوم' };

  function keysOf(text) {
    const set = new Set();
    text.split(/[\s،.:؛؟«»"'()\[\]{}]+/).forEach(w => { const k = stemKey(w, false); if (k) set.add(k); });
    return set;
  }

  const KEYS = DATA.map(d => {
    const s = new Set();
    keysOf(d.text).forEach(k => s.add(k));
    keysOf(d.title).forEach(k => s.add(k));
    keysOf(d.sharh).forEach(k => s.add(k));
    return s;
  });

  const NORM = DATA.map(d => ({
    title: normalize(d.title),
    text: normalize(d.text),
    sharh: normalize(d.sharh)
  }));

  /* ---------- theme ---------- */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0c1512' : '#0e5c46');
  }
  $('#themeBtn').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    store.set('theme', theme); applyTheme();
  });
  applyTheme();

  /* ---------- list ---------- */
  const listEl = $('#list');
  const savedListEl = $('#savedList');

  function snippet(d) {
    let t = d.text;
    // نعرض المتن لا السند
    const q = t.indexOf('"');
    if (q > -1 && q < t.length - 40) t = t.slice(q + 1);
    else {
      const k = t.lastIndexOf('قَالَ رَسُولُ');
      if (k > 0) t = t.slice(k);
    }
    t = t.replace(/^[\s"'«]+/, '').trim();
    return t.length > 130 ? t.slice(0, 130) + '…' : t;
  }

  function makeItem(d, opts) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'item';
    btn.type = 'button';
    btn.setAttribute('data-n', d.n);

    const num = document.createElement('span');
    num.className = 'item-num';
    num.textContent = toAr(d.n);

    const body = document.createElement('span');
    body.className = 'item-body';
    const title = document.createElement('span');
    title.className = 'item-title';
    title.textContent = d.title;
    const snip = document.createElement('span');
    snip.className = 'item-snip';
    snip.innerHTML = opts && opts.html ? opts.html : escapeHtml(snippet(d));
    body.appendChild(title); body.appendChild(snip);

    const star = document.createElement('span');
    star.className = 'item-star' + (favorites.has(d.n) ? ' on' : '');
    star.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.2L5 21V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    star.addEventListener('click', (e) => { e.stopPropagation(); toggleFav(d.n); });

    btn.appendChild(num); btn.appendChild(body); btn.appendChild(star);
    btn.addEventListener('click', () => openReader(DATA.indexOf(d)));
    li.appendChild(btn);
    return li;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function highlight(text, q) {
    const nq = normalize(q);
    if (!nq) return escapeHtml(text);
    // نبحث بالكلمات ونُبرز ما وجدناه في النص الأصلي
    const words = nq.split(' ').filter(w => w.length > 2).slice(0, 3);
    let out = escapeHtml(text);
    words.forEach(w => {
      const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'g');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  function renderList() {
    listEl.innerHTML = '';
    const hint = $('#searchHint');
    let items = DATA;
    if (query.trim()) {
      const nq = normalize(query);
      const qKeys = [...new Set(query.split(/\s+/).map(w => stemKey(w, true)).filter(k => k.length >= 2))];
      items = DATA.filter((d, i) => {
        const x = NORM[i];
        return x.text.includes(nq) || x.title.includes(nq) || x.sharh.includes(nq);
      });
      if (!items.length && qKeys.length) {
        items = DATA.filter((d, i) => qKeys.every(k => KEYS[i].has(k)));
      }
      if (!items.length && qKeys.length) {
        const alt = query.split(/\s+/).map(w => {
          const k = stemKey(w, true);
          return SYNONYMS[k] || '';
        }).filter(Boolean);
        if (alt.length) {
          items = DATA.filter((d, i) => alt.every(w =>
            NORM[i].text.includes(w) || NORM[i].title.includes(w) || NORM[i].sharh.includes(w)));
        }
      }
      hint.hidden = false;
      hint.textContent = items.length ? toAr(items.length) + ' نتيجة' : 'لا نتيجة';
    } else {
      hint.hidden = true;
    }
    items.forEach(d => listEl.appendChild(makeItem(d)));
    if (!items.length && query.trim()) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.innerHTML = '<p>لا يوجد حديث فيه «' + escapeHtml(query) + '».</p>';
      listEl.appendChild(li);
    }
  }

  function renderSaved() {
    savedListEl.innerHTML = '';
    const items = DATA.filter(d => favorites.has(d.n));
    $('#savedCount').textContent = items.length ? toAr(items.length) + ' حديث محفوظ' : 'لا شيء محفوظ بعد';
    $('#savedEmpty').hidden = items.length > 0;
    items.forEach(d => savedListEl.appendChild(makeItem(d)));
  }

  function toggleFav(n) {
    if (favorites.has(n)) favorites.delete(n); else favorites.add(n);
    store.set('favs', Array.from(favorites));
    renderList(); renderSaved();
    if (current !== null) syncReaderFav();
    toast(favorites.has(n) ? 'حُفظ الحديث' : 'أُزيل من المحفوظة');
  }

  /* ---------- tabs ---------- */
  $$('.tab').forEach(t => t.addEventListener('click', () => {
    $$('.tab').forEach(x => x.classList.toggle('is-active', x === t));
    const v = t.getAttribute('data-view');
    $$('.view').forEach(s => s.classList.toggle('is-active', s.id === 'view-' + v));
    if (v === 'saved') renderSaved();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  /* ---------- search ---------- */
  const searchEl = $('#search');
  let tmr = null;
  searchEl.addEventListener('input', () => {
    query = searchEl.value;
    $('#clearSearch').hidden = !query;
    clearTimeout(tmr);
    tmr = setTimeout(renderList, 90);
  });
  $('#clearSearch').addEventListener('click', () => {
    searchEl.value = ''; query = ''; $('#clearSearch').hidden = true; renderList(); searchEl.focus();
  });

  /* ---------- reader ---------- */
  const reader = $('#reader');
  const scrollEl = $('#readerScroll');

  function openReader(i) {
    if (i < 0 || i >= DATA.length) return;
    current = i;
    const d = DATA[i];
    $('#readerIndex').textContent = 'الحديث ' + toAr(d.n);
    $('#sheetNum').textContent = toAr(d.n);
    $('#sheetTitle').textContent = d.title;
    $('#sheetText').textContent = d.text;
    $('#sheetTakhrij').textContent = d.takhrij;
    if (d.note) { $('#noteRow').hidden = false; $('#sheetNote').textContent = d.note; }
    else $('#noteRow').hidden = true;
    $('#sheetSharh').textContent = d.sharh;
    $('#sheetSource').textContent = d.source;
    $('#pagerCount').textContent = toAr(d.n) + ' / ' + toAr(DATA.length);
    $('#prevBtn').disabled = i === 0;
    $('#nextBtn').disabled = i === DATA.length - 1;
    $('#sheetText').style.fontSize = fontSize + 'px';
    syncReaderFav();
    reader.classList.add('open');
    reader.setAttribute('aria-hidden', 'false');
    scrollEl.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    store.set('last', d.n);
    history.replaceState(null, '', '#' + d.n);
  }

  function closeReader() {
    reader.classList.remove('open');
    reader.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname);
  }

  function syncReaderFav() {
    const d = DATA[current];
    const on = favorites.has(d.n);
    $('#favBtn').classList.toggle('on', on);
    $('#favBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  $('#closeReader').addEventListener('click', closeReader);
  $('#favBtn').addEventListener('click', () => { if (current !== null) toggleFav(DATA[current].n); });
  $('#prevBtn').addEventListener('click', () => openReader(current - 1));
  $('#nextBtn').addEventListener('click', () => openReader(current + 1));

  document.addEventListener('keydown', (e) => {
    if (!reader.classList.contains('open')) return;
    if (e.key === 'Escape') closeReader();
    if (e.key === 'ArrowLeft') openReader(current + 1);
    if (e.key === 'ArrowRight') openReader(current - 1);
  });

  /* swipe between hadiths */
  let touchX = null, touchY = null;
  scrollEl.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  scrollEl.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) {
      if (dx < 0) openReader(current + 1); else openReader(current - 1);
    }
    touchX = touchY = null;
  }, { passive: true });

  /* ---------- font size ---------- */
  function setFont(v) {
    fontSize = Math.max(18, Math.min(34, v));
    store.set('size', fontSize);
    $('#sheetText').style.fontSize = fontSize + 'px';
    toast('حجم الخط ' + toAr(fontSize));
  }
  $('#fontPlus').addEventListener('click', () => setFont(fontSize + 2));
  $('#fontMinus').addEventListener('click', () => setFont(fontSize - 2));

  /* ---------- share ---------- */
  const actions = $('#actions'), mask = $('#sheetMask');

  function openActions(){ actions.classList.add('open'); actions.setAttribute('aria-hidden','false'); mask.classList.add('open'); }
  function closeActions(){ actions.classList.remove('open'); actions.setAttribute('aria-hidden','true'); mask.classList.remove('open'); }
  actions.setAttribute('aria-hidden','true');

  $('#shareBtn').addEventListener('click', openActions);
  mask.addEventListener('click', closeActions);

  function hadithText(d) {
    return d.text + '\n\n' + d.title + ' — الأربعين النووية\n' + d.takhrij + '\n\n' + d.sharh + '\n\n(' + d.source + ')';
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove(); return true;
      } catch (e2) { return false; }
    }
  }

  $('#shareCopy').addEventListener('click', async () => {
    const ok = await copyText(hadithText(DATA[current]));
    closeActions(); toast(ok ? 'نُسخ الحديث' : 'تعذّر النسخ');
  });

  $('#shareText').addEventListener('click', async () => {
    const d = DATA[current];
    closeActions();
    if (navigator.share) {
      try { await navigator.share({ title: 'حديث ' + toAr(d.n) + ' — ' + d.title, text: hadithText(d) }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const ok = await copyText(hadithText(d));
    toast(ok ? 'نُسخ الحديث' : 'تعذّر النسخ');
  });

  /* ---------- صورة الحديث ---------- */
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawCard(d) {
    const W = 1080, H = 1500;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const isDark = theme === 'dark';
    const bg = isDark ? '#0c1512' : '#f6f1e7';
    const paper = isDark ? '#12211b' : '#fffdf7';
    const ink = isDark ? '#eae3d5' : '#16241e';
    const sub = isDark ? '#a9b8b0' : '#4a5a52';
    const gold = isDark ? '#d2ab63' : '#a8843c';
    const green = isDark ? '#79c7a5' : '#0e5c46';

    c.fillStyle = bg; c.fillRect(0, 0, W, H);

    // ورقة داخلية
    c.fillStyle = paper; roundRect(c, 54, 54, W - 108, H - 108, 42); c.fill();
    c.strokeStyle = isDark ? '#22322c' : '#e2d9c7'; c.lineWidth = 2; c.stroke();

    // قوس
    c.save();
    c.strokeStyle = gold; c.globalAlpha = .55; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(W / 2 - 150, 300);
    c.lineTo(W / 2 - 150, 210);
    c.bezierCurveTo(W / 2 - 150, 120, W / 2 + 150, 120, W / 2 + 150, 210);
    c.lineTo(W / 2 + 150, 300);
    c.stroke();
    c.restore();

    // رقم الحديث
    c.fillStyle = paper; c.beginPath(); c.arc(W / 2, 300, 46, 0, Math.PI * 2); c.fill();
    c.strokeStyle = gold; c.lineWidth = 2; c.stroke();
    c.fillStyle = gold; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '500 34px "Amiri","Noto Naskh Arabic",serif';
    c.fillText(toAr(d.n), W / 2, 302);

    // العنوان
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '700 40px "Segoe UI","Noto Kufi Arabic",system-ui,sans-serif';
    c.fillText(d.title, W / 2, 420);

    // المتن
    const maxW = W - 210;
    let size = 60, lines = [], lh;
    const words = d.text.split(/\s+/);
    function layout(sz) {
      c.font = sz + 'px "Amiri","Scheherazade New","Noto Naskh Arabic",serif';
      const out = []; let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (c.measureText(test).width > maxW && line) { out.push(line); line = w; }
        else line = test;
      }
      if (line) out.push(line);
      return out;
    }
    const topY = 470, bottomY = H - 230;
    while (size >= 26) {
      lines = layout(size); lh = Math.round(size * 1.95);
      if (topY + lines.length * lh < bottomY) break;
      size -= 2;
    }
    let shown = lines;
    if (topY + shown.length * lh >= bottomY) {
      const maxLines = Math.floor((bottomY - topY) / lh);
      shown = shown.slice(0, maxLines);
      shown[maxLines - 1] = shown[maxLines - 1].replace(/\s+\S*$/, '') + ' …';
    }
    c.fillStyle = ink; c.textAlign = 'right'; c.direction = 'rtl';
    c.font = size + 'px "Amiri","Scheherazade New","Noto Naskh Arabic",serif';
    const blockH = shown.length * lh;
    let y = topY + Math.max(0, (bottomY - topY - blockH) / 2) + Math.round(size * 0.82);
    shown.forEach(l => { c.fillText(l, W - 105, y); y += lh; });

    // خط فاصل
    c.strokeStyle = gold; c.globalAlpha = .5; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W / 2 - 40, H - 196); c.lineTo(W / 2 + 40, H - 196); c.stroke();
    c.globalAlpha = 1;

    // التذييل
    c.fillStyle = sub; c.textAlign = 'center';
    c.font = '500 26px "Segoe UI","Noto Kufi Arabic",system-ui,sans-serif';
    c.fillText(d.takhrij, W / 2, H - 146);
    c.fillStyle = green;
    c.font = '700 28px "Segoe UI","Noto Kufi Arabic",system-ui,sans-serif';
    c.fillText('أحاديث · الأربعين النووية', W / 2, H - 96);

    return cv;
  }

  function canvasToBlob(cv) {
    return new Promise(res => cv.toBlob(b => res(b), 'image/png'));
  }

  $('#shareImg').addEventListener('click', async () => {
    const d = DATA[current];
    closeActions();
    const cv = drawCard(d);
    const blob = await canvasToBlob(cv);
    if (!blob) { toast('تعذّر إنشاء الصورة'); return; }
    const file = new File([blob], 'hadith-' + d.n + '.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'حديث ' + toAr(d.n) }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'hadith-' + d.n + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('نُزّلت الصورة');
  });

  /* ---------- toast ---------- */
  let toastT = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 1800);
  }

  /* ---------- init ---------- */
  const qp = new URLSearchParams(location.search).get('q');
  if (qp) { searchEl.value = qp; query = qp; $('#clearSearch').hidden = false; }

  renderList();
  renderSaved();

  if (location.hash === '#saved' || location.hash === '#about') {
    const t = document.querySelector('.tab[data-view="' + location.hash.slice(1) + '"]');
    if (t) t.click();
  } else if (location.hash) {
    const n = parseInt(location.hash.slice(1), 10);
    const i = DATA.findIndex(d => d.n === n);
    if (i >= 0) openReader(i);
  }

  window.addEventListener('hashchange', () => {
    const h = location.hash;
    if (h === '#saved' || h === '#about') {
      const t = document.querySelector('.tab[data-view="' + h.slice(1) + '"]');
      if (t) t.click();
      return;
    }
    const n = parseInt(h.slice(1), 10);
    const i = DATA.findIndex(d => d.n === n);
    if (i >= 0 && !reader.classList.contains('open')) openReader(i);
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
