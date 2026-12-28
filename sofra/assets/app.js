/* سُفرة — منطق التطبيق */

const AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const toAr = (s) => String(s).replace(/\d/g, (d) => AR_DIGITS[+d]);
const fromAr = (s) => String(s).replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));

/* ---------- تنسيق الأرقام ---------- */
function frac(v, step) {
  const r = Math.round(v / step) * step;
  const whole = Math.floor(r + 1e-9);
  const rem = Math.round((r - whole) * 4) / 4;
  if (rem >= 1) return toAr(whole + 1);
  const fr = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[rem] || '';
  if (!whole && fr) return fr;
  return fr ? toAr(whole) + fr : toAr(whole);
}

function grams(v) {
  let r;
  if (v < 10) r = Math.round(v);
  else if (v < 100) r = Math.round(v / 5) * 5;
  else if (v < 500) r = Math.round(v / 10) * 10;
  else r = Math.round(v / 25) * 25;
  return toAr(r);
}

function timeText(min) {
  min = Math.max(0, Math.round(min || 0));
  if (min < 60) return toAr(min) + ' د';
  const h = Math.floor(min / 60), m = min % 60;
  return m ? toAr(h) + ' س ' + toAr(m) + ' د' : toAr(h) + ' س';
}

function totalTime(r) { return (r.prep || 0) + (r.rest || 0) + (r.cook || 0); }

function qtyText(ing, f) {
  const u = ing.u || '';
  if (u === 'حسب الطعم' || u === 'حسب الرغبة') return u;
  const v = ing.a * f;
  if (u === 'جم' || u === 'مل') return grams(v) + ' ' + u;
  if (u.indexOf('كيلو') > -1) {
    if (v >= 1 && Math.abs(v * 4 - Math.round(v * 4)) < 1e-6) return frac(v, 0.25) + ' ' + u;
    return grams(v * 1000) + ' جم';
  }
  if (v > 0 && v < 0.25) return v >= 0.125 ? '⅛ ' + u : 'رشة';
  return frac(v, 0.25) + ' ' + u;
}

/* ---------- تخزين محلي ---------- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  json(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
};

/* ---------- الحالة ---------- */
const state = {
  tab: 'all',
  q: '',
  recipe: null,
  servings: +(store.get('servings') || 4),
  favs: store.json('favs', []),
  mine: store.json('mine', []),
  homeScroll: 0,
  editingId: null,
  pendingImg: null,
  onbStep: 0
};

const TABS = CATS.concat([{ id: 'fav', name: 'المفضلة' }, { id: 'mine', name: 'وصفاتي' }]);

const allRecipes = () => RECIPES.concat(state.mine);
const getRecipe = (id) => allRecipes().find((r) => r.id === id);
const isFav = (id) => state.favs.indexOf(id) > -1;
const saveFavs = () => store.set('favs', JSON.stringify(state.favs));
const saveMine = () => store.set('mine', JSON.stringify(state.mine));

/* ---------- أيقونات ---------- */
const ICON_HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.3s-7.6-4.6-7.6-9.4A4.4 4.4 0 0 1 12 7.8a4.4 4.4 0 0 1 7.6 3.1c0 4.8-7.6 9.4-7.6 9.4z"/></svg>';
const ICON_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.6V12l3 1.8"/></svg>';
const ICON_POT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13.6h18"/><path d="M4.7 13.6a7.3 7.3 0 0 0 14.6 0"/><path d="M8.2 9.6c0-1.5 1.5-1.9 1.5-3.3"/><path d="M12 9.6c0-1.5 1.5-1.9 1.5-3.3"/><path d="M15.8 9.6c0-1.5 1.5-1.9 1.5-3.3"/></svg>';
const ICON_HEART_BIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.3s-7.6-4.6-7.6-9.4A4.4 4.4 0 0 1 12 7.8a4.4 4.4 0 0 1 7.6 3.1c0 4.8-7.6 9.4-7.6 9.4z"/></svg>';
const ICON_PEN_BIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10a2.5 2.5 0 0 0-3.5-3.5L4.5 16.5 4 20z"/><path d="M13.5 7 17 10.5"/></svg>';
const ICON_SEARCH_BIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
const ICON_POT_BIG = ICON_POT;

const $ = (id) => document.getElementById(id);

/* ---------- توست ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- الشاشة الرئيسية ---------- */
const gridEl = $('grid');
const catsEl = $('cats');
const searchEl = $('search');

function renderCats() {
  catsEl.innerHTML = TABS.map((c) =>
    `<button class="chip${state.tab === c.id ? ' on' : ''}" data-tab="${c.id}">${c.name}</button>`).join('');
}

function baseList() {
  if (state.tab === 'fav') return allRecipes().filter((r) => isFav(r.id));
  if (state.tab === 'mine') return state.mine.slice().reverse();
  if (state.tab === 'all') return RECIPES;
  return RECIPES.filter((r) => r.cats.includes(state.tab));
}

function matches(r) {
  const q = state.q.trim();
  if (!q) return true;
  const hay = [r.name, r.desc || '', ...(r.ing || []).map((i) => i.n)].join(' ');
  return hay.indexOf(q) > -1;
}

function cardHTML(r) {
  const img = r.img
    ? `<img src="${r.img}" alt="${r.name}" loading="lazy" onerror="this.dataset.broken='1'">`
    : `<div class="card-ph">${ICON_POT}</div>`;
  return `
    <button class="card" data-id="${r.id}">
      <div class="card-img">
        ${img}
        <span class="card-fav${isFav(r.id) ? ' on' : ''}" role="button" tabindex="0" data-fav="${r.id}" aria-label="مفضلة">${ICON_HEART}</span>
      </div>
      <div class="card-body">
        <h3>${r.name}</h3>
        <div class="card-meta">${ICON_CLOCK}<span>${timeText(totalTime(r))}</span><span class="dot"></span><span>${r.diff}</span></div>
      </div>
    </button>`;
}

function renderGrid() {
  const list = baseList().filter(matches);
  let html = '';

  if (state.tab === 'mine' && list.length) {
    html += `<button class="add-card" id="add-recipe"><span class="plus">+</span>أضف وصفة</button>`;
  }

  if (!list.length) {
    if (state.tab === 'fav') {
      html += `<div class="empty"><span class="big">${ICON_HEART_BIG}</span>لسه مفيش وصفات في المفضلة.<br>دوس على القلب في أي وصفة وهتلاقيها هنا.</div>`;
    } else if (state.tab === 'mine') {
      html += `<div class="empty"><span class="big">${ICON_PEN_BIG}</span>لسه مضفتش وصفة.<br>اكتب وصفة البيت بتاعتك وتفضل معاك على طول.<br><button id="add-recipe">أضف وصفة</button></div>`;
    } else if (state.q.trim()) {
      html += `<div class="empty"><span class="big">${ICON_SEARCH_BIG}</span>مفيش وصفة بالاسم ده.<br>جرّب كلمة تانية زي «بامية» أو «طماطم».</div>`;
    } else {
      html += `<div class="empty"><span class="big">${ICON_POT_BIG}</span>مفيش وصفات في التصنيف ده.</div>`;
    }
  } else {
    html += list.map(cardHTML).join('');
  }

  gridEl.innerHTML = html;
}

/* ---------- شاشة الوصفة ---------- */
function renderSeg() {
  $('seg').innerHTML = [1, 2, 4, 6].map((n) =>
    `<button data-n="${n}" class="${state.servings === n ? 'on' : ''}">${toAr(n)}</button>`).join('');
}

function renderIngs() {
  const r = state.recipe;
  const f = state.servings / (r.base || 4);
  $('d-ing').innerHTML = (r.ing || []).map((ing) => {
    let main = qtyText(ing, f);
    let g = '';
    if (ing.g && ing.u !== 'جم' && ing.u !== 'مل' && ing.u !== 'حسب الطعم' && ing.u !== 'حسب الرغبة') {
      g = `<span class="g"> · ${grams(ing.g * f)} جم</span>`;
    }
    return `<div class="ing"><span class="n">${ing.n}</span><span class="q">${main}${g}</span></div>`;
  }).join('');
}

function renderFavBtn() {
  const on = state.recipe && isFav(state.recipe.id);
  $('d-fav').classList.toggle('fav-on', !!on);
  $('d-fav-lbl').textContent = on ? 'في المفضلة' : 'مفضلة';
}

function showView(name) {
  ['home', 'detail', 'editor', 'settings'].forEach((v) => $(v).classList.toggle('on', v === name));
}

function openRecipe(id, push) {
  const r = getRecipe(id);
  if (!r) return;
  if (push !== false) state.homeScroll = window.scrollY;
  state.recipe = r;

  const hero = $('d-img'), ph = $('d-ph');
  if (r.img) {
    hero.src = r.img; hero.alt = r.name; hero.style.display = '';
    ph.classList.remove('show');
  } else {
    hero.removeAttribute('src'); hero.style.display = 'none';
    ph.classList.add('show');
  }

  $('d-name').textContent = r.name;
  const desc = $('d-desc');
  desc.textContent = r.desc || '';
  desc.style.display = r.desc ? '' : 'none';

  $('d-prep').textContent = timeText(r.prep);
  $('d-cook').textContent = timeText(r.cook);
  $('d-diff').textContent = r.diff;
  $('d-total').textContent = timeText(totalTime(r));
  const restEl = $('d-rest');
  if (restEl) {
    restEl.textContent = r.rest ? 'منهم ' + timeText(r.rest) + ' تتبيل أو نقع' : '';
    restEl.classList.toggle('hide', !r.rest);
  }

  const tipBox = $('d-tip-box');
  $('d-tip').textContent = r.tip || '';
  tipBox.classList.toggle('hide', !r.tip);

  $('d-steps').innerHTML = (r.steps || []).map((s, i) =>
    `<li><span class="num">${toAr(i + 1)}</span><span class="txt">${s}</span></li>`).join('');

  $('d-mine').classList.toggle('show', !!r.mine);

  renderSeg();
  renderIngs();
  renderFavBtn();

  showView('detail');
  window.scrollTo(0, 0);
  if (push !== false && (!history.state || history.state.view !== 'detail')) {
    try { history.pushState({ view: 'detail', id }, '', '#r/' + id); } catch (e) {}
  }
}

function closeRecipe() {
  showView('home');
  state.recipe = null;
  window.scrollTo(0, state.homeScroll || 0);
}

/* ---------- المفضلة ---------- */
function toggleFav(id) {
  const i = state.favs.indexOf(id);
  if (i > -1) state.favs.splice(i, 1); else state.favs.push(id);
  saveFavs();
  renderGrid();
  if (state.recipe && state.recipe.id === id) renderFavBtn();
}

/* ---------- إضافة / تعديل وصفة ---------- */
function parseIngs(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const p = line.split('|').map((x) => x.trim());
    const n = p[0] || 'مكوّن';
    const qRaw = fromAr(p[1] || '').replace(/[^\d.]/g, '');
    const q = qRaw ? parseFloat(qRaw) : NaN;
    let u = (p[2] || '').trim();
    if (isNaN(q) || !q) return { n, a: 0, u: u || 'حسب الطعم' };
    if (!u) u = q >= 30 ? 'جم' : 'حبة';
    return { n, a: q, u };
  });
}

function compressImage(file, cb) {
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const W = 800, H = 600;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      const s = Math.max(W / img.width, H / img.height);
      const w = img.width * s, h = img.height * s;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      let out = null;
      try { out = c.toDataURL('image/jpeg', 0.72); } catch (e) { out = null; }
      cb(out);
    };
    img.onerror = () => cb(null);
    img.src = fr.result;
  };
  fr.onerror = () => cb(null);
  fr.readAsDataURL(file);
}

function fillCatSelect() {
  $('f-cat').innerHTML = CATS.filter((c) => c.id !== 'all')
    .map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
}

function openEditor(rec) {
  fillCatSelect();
  state.pendingImg = null;
  state.editingId = rec ? rec.id : null;
  $('ed-title').textContent = rec ? 'تعديل الوصفة' : 'وصفة جديدة';
  $('f-err').textContent = '';
  $('f-preview').innerHTML = '';

  if (rec) {
    $('f-name').value = rec.name || '';
    $('f-cat').value = (rec.cats && rec.cats[0]) || 'ghada';
    $('f-diff').value = rec.diff || 'سهل';
    $('f-base').value = String(rec.base || 4);
    $('f-prep').value = rec.prep || 0;
    $('f-cook').value = rec.cook || 0;
    $('f-ing').value = (rec.ing || []).map((i) =>
      (i.u === 'حسب الطعم' || i.u === 'حسب الرغبة') ? `${i.n} | | ${i.u}` : `${i.n} | ${i.a} | ${i.u}`).join('\n');
    $('f-steps').value = (rec.steps || []).join('\n');
    $('f-tip').value = rec.tip || '';
    if (rec.img) { state.pendingImg = rec.img; $('f-preview').innerHTML = `<img src="${rec.img}" alt="">`; }
    $('ed-delete').style.display = 'block';
  } else {
    $('ed-form').reset();
    $('f-base').value = '4';
    $('f-prep').value = 10;
    $('f-cook').value = 20;
    $('ed-delete').style.display = 'none';
  }
  showView('editor');
  window.scrollTo(0, 0);
}

function saveEditor(e) {
  e.preventDefault();
  const name = $('f-name').value.trim();
  const ingText = $('f-ing').value.trim();
  const stepsText = $('f-steps').value.trim();

  if (!name) { $('f-err').textContent = 'اكتب اسم الوصفة الأول.'; return; }
  if (!ingText) { $('f-err').textContent = 'اكتب المقادير، سطر لكل مكوّن.'; return; }
  if (!stepsText) { $('f-err').textContent = 'اكتب الخطوات، سطر لكل خطوة.'; return; }

  const ing = parseIngs(ingText);
  if (!ing.length) { $('f-err').textContent = 'المقادير مش مفهومة، راجع السطور.'; return; }
  const steps = stepsText.split('\n').map((s) => s.trim()).filter(Boolean);

  const rec = {
    id: state.editingId || ('mine-' + Date.now()),
    name,
    desc: '',
    cats: [$('f-cat').value],
    img: state.pendingImg || '',
    prep: +$('f-prep').value || 0,
    cook: +$('f-cook').value || 0,
    diff: $('f-diff').value,
    base: +$('f-base').value || 4,
    ing,
    steps,
    tip: $('f-tip').value.trim(),
    mine: true
  };

  const backup = state.mine.slice();
  if (state.editingId) {
    const i = state.mine.findIndex((r) => r.id === state.editingId);
    if (i > -1) state.mine[i] = rec;
  } else {
    state.mine.push(rec);
  }

  if (!saveMine()) {
    state.mine = backup;
    $('f-err').textContent = 'مساحة التخزين على التليفون امتلت. امسح وصفة قديمة أو صورة وجرّب تاني.';
    return;
  }

  state.editingId = null;
  renderGrid();
  openRecipe(rec.id, false);
  toast('الوصفة اتحفظت');
}

function deleteRecipe(id) {
  const i = state.mine.findIndex((r) => r.id === id);
  if (i < 0) return;
  if (!confirm('تحذف الوصفة دي خالص؟')) return;
  state.mine.splice(i, 1);
  saveMine();
  const fi = state.favs.indexOf(id);
  if (fi > -1) { state.favs.splice(fi, 1); saveFavs(); }
  state.tab = 'mine';
  state.recipe = null;
  renderCats();
  renderGrid();
  showView('home');
  window.scrollTo(0, 0);
  toast('الوصفة اتمسحت');
}

/* ---------- الإعدادات ---------- */
function applyFont(size) {
  const map = { small: 0.94, normal: 1, large: 1.13 };
  const v = map[size] || 1;
  document.documentElement.style.setProperty('--txt', v);
  document.querySelectorAll('#set-font button').forEach((b) => b.classList.toggle('on', b.dataset.font === size));
  store.set('font', size);
}

function applyDark(on) {
  document.body.classList.toggle('dark', on);
  $('set-dark').classList.toggle('on', on);
  $('set-dark').setAttribute('aria-checked', on ? 'true' : 'false');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', on ? '#14100A' : '#FDF6E7');
  store.set('dark', on ? '1' : '0');
}

function renderSettings() {
  $('set-about').textContent = 'سُفرة · النسخة ١ · ' + toAr(RECIPES.length) + ' وصفة مصرية\nشغالة أوفلاين بالكامل، مفيش أي نت مطلوب.';
}

/* ---------- المشاركة ---------- */
function recipeText(r) {
  const f = state.servings / (r.base || 4);
  const lines = [];
  lines.push(r.name);
  lines.push('⏱ ' + timeText(totalTime(r)) + ' · ' + r.diff + ' · ' + toAr(state.servings) + ' أفراد');
  lines.push('');
  lines.push('المقادير:');
  (r.ing || []).forEach((i) => {
    const g = (i.g && i.u !== 'جم' && i.u !== 'مل') ? ` · ${grams(i.g * f)} جم` : '';
    lines.push('• ' + i.n + ': ' + qtyText(i, f) + g);
  });
  lines.push('');
  lines.push('الخطوات:');
  (r.steps || []).forEach((s, i) => lines.push(toAr(i + 1) + '. ' + s));
  if (r.tip) { lines.push(''); lines.push('نصيحة: ' + r.tip); }
  lines.push('');
  lines.push('من تطبيق سُفرة');
  return lines.join('\n');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

function drawPoster(r, withPhoto, cb) {
  const W = 900, H = 1200;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const dark = document.body.classList.contains('dark');
  const bg = dark ? '#14100A' : '#FDF6E7';
  const ink = dark ? '#F4E9D6' : '#3A2A17';
  const soft = dark ? '#B6A183' : '#7C6749';
  const gold = dark ? '#D9A94E' : '#B8862B';
  const X = W - 64;
  const LEFT = 64;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  let y;
  if (withPhoto) {
    try { ctx.drawImage(posterImg, 0, 0, W, 520); } catch (e) {}
    const grad = ctx.createLinearGradient(0, 380, 0, 520);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 380, W, 140);
    y = 566;
  } else {
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, W, 168);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF9EC';
    ctx.font = '900 46px Cairo, sans-serif';
    ctx.fillText('سُفرة', W / 2, 82);
    ctx.font = '600 21px Cairo, sans-serif';
    ctx.fillText('وصفات البيت المصري', W / 2, 122);
    y = 250;
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';

  ctx.fillStyle = ink;
  ctx.font = '900 54px Cairo, sans-serif';
  ctx.fillText(r.name, X, y);
  y += 44;

  ctx.fillStyle = gold;
  ctx.font = '700 26px Cairo, sans-serif';
  ctx.fillText(timeText(totalTime(r)) + '  ·  ' + r.diff + '  ·  ' + toAr(state.servings) + ' أفراد', X, y);
  y += 26;

  ctx.strokeStyle = dark ? 'rgba(244,233,214,0.16)' : 'rgba(58,42,23,0.13)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(LEFT, y); ctx.lineTo(X, y); ctx.stroke();
  y += 48;

  ctx.fillStyle = ink;
  ctx.font = '800 30px Cairo, sans-serif';
  ctx.fillText('المقادير', X, y);
  y += 10;

  const f = state.servings / (r.base || 4);
  const bottom = H - 92;
  const steps = r.steps || [];
  const reserve = steps.length ? 210 : 0;
  const ings = r.ing || [];
  let shown = 0;
  ings.forEach((i) => {
    if (y + 44 > bottom - reserve) return;
    y += 40;
    shown++;
    const q = qtyText(i, f) + ((i.g && i.u !== 'جم' && i.u !== 'مل') ? ` · ${grams(i.g * f)} جم` : '');
    ctx.fillStyle = soft;
    ctx.font = '600 23px Cairo, sans-serif';
    ctx.fillText(q, X, y);
    ctx.fillStyle = ink;
    ctx.font = '600 24px Cairo, sans-serif';
    ctx.fillText(i.n, X - ctx.measureText(q).width - 16, y);
  });
  if (shown < ings.length) {
    y += 32;
    ctx.fillStyle = soft;
    ctx.font = '600 21px Cairo, sans-serif';
    ctx.fillText('و' + toAr(ings.length - shown) + ' مكوّنات كمان', X, y);
  }

  if (steps.length && y < bottom - 110) {
    y += 46;
    ctx.fillStyle = ink;
    ctx.font = '800 30px Cairo, sans-serif';
    ctx.fillText('الخطوات', X, y);
    y += 12;
    ctx.font = '600 23px Cairo, sans-serif';
    for (let i = 0; i < steps.length; i++) {
      const lines = wrapLines(ctx, toAr(i + 1) + '. ' + steps[i], W - 132);
      if (y + 32 * lines.length > bottom) break;
      lines.forEach((ln) => {
        y += 32;
        ctx.fillStyle = ink;
        ctx.fillText(ln, X, y);
      });
      y += 4;
    }
  }

  if (r.tip && y < bottom - 90) {
    ctx.font = '600 22px Cairo, sans-serif';
    const tl = wrapLines(ctx, r.tip, W - 200);
    const boxH = 40 + 34 + tl.length * 30 + 20;
    const by = Math.min(y + 50, H - 150 - boxH);
    ctx.fillStyle = dark ? 'rgba(217,169,78,0.13)' : 'rgba(184,134,43,0.10)';
    roundRect(ctx, LEFT, by, W - 128, boxH, 18);
    ctx.fill();
    ctx.fillStyle = gold;
    ctx.font = '800 22px Cairo, sans-serif';
    ctx.fillText('نصيحة', X - 26, by + 40);
    ctx.fillStyle = ink;
    ctx.font = '600 22px Cairo, sans-serif';
    let ty = by + 40 + 34;
    tl.forEach((ln) => { ctx.fillText(ln, X - 26, ty); ty += 30; });
    y = by + boxH;
  }

  const footY = H - 52;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(LEFT, footY - 44); ctx.lineTo(X, footY - 44); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = '800 25px Cairo, sans-serif';
  ctx.fillText('سُفرة · وصفات البيت المصري', W / 2, footY);
  ctx.textAlign = 'left';

  let out = null;
  try { out = c.toDataURL('image/png'); } catch (e) { out = null; }
  cb(out);
}

let posterImg = null;
function makePoster(r, cb) {
  if (!r.img) { drawPoster(r, false, cb); return; }
  const img = new Image();
  let done = false;
  const finish = (ok) => {
    if (done) return; done = true;
    drawPoster(r, ok, (out) => {
      if (out) { cb(out); return; }
      if (ok) drawPoster(r, false, cb); else cb(null);
    });
  };
  img.onload = () => { posterImg = img; finish(true); };
  img.onerror = () => finish(false);
  img.src = r.img;
  setTimeout(() => { if (!done) finish(false); }, 2500);
}

function sharePoster() {
  const r = state.recipe;
  if (!r) return;
  toast('بنجهّز الصورة…');
  const go = () => makePoster(r, (dataUrl) => {
    if (!dataUrl) { toast('الصورة مش اتجهزت، جرّب «نسخ الوصفة كنص»'); return; }
    const name = r.name.replace(/[\\/:*?"<>|]/g, '') + '.png';
    try {
      const bin = atob(dataUrl.split(',')[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const file = new File([arr], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: r.name, text: 'وصفة ' + r.name + ' من سُفرة' })
          .catch(() => {});
        return;
      }
    } catch (e) { /* نكمّل بالتحميل */ }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('الصورة نزلت في التنزيلات');
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
}

function copyRecipe() {
  const r = state.recipe;
  if (!r) return;
  const txt = recipeText(r);
  const done = () => toast('الوصفة اتنسخت');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
  } else {
    fallbackCopy(txt, done);
  }
}

function fallbackCopy(txt, done) {
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  if (ok) done(); else toast('مش عارف أنسخ، حدد النص بإيدك');
}

/* ---------- التعريف ---------- */
const ONB = [
  { img: 'images/cover.webp', title: 'أهلاً في سُفرة', text: 'وصفات البيت المصري بمقادير مظبوطة وخطوات واضحة، وكلها شغالة من غير نت.' },
  { img: 'images/koshari.webp', title: 'المقادير بتتغيّر لوحدها', text: 'اختار ١ أو ٢ أو ٤ أو ٦ أفراد، والمقادير كلها بتتحوّل بالكوب والجرام في لحظة.' },
  { img: 'images/molokhia.webp', title: 'وضع المطبخ', text: 'زرار واحد بيكبّر الخط عشان تقرا وإيدك مشغولة، والشاشة تفضل مولّعة لو حبيت.' }
];

function renderOnb() {
  const s = ONB[state.onbStep];
  $('onb-img').src = s.img;
  $('onb-title').textContent = s.title;
  $('onb-text').textContent = s.text;
  $('onb-dots').innerHTML = ONB.map((_, i) => `<span class="${i === state.onbStep ? 'on' : ''}"></span>`).join('');
  $('onb-next').textContent = state.onbStep === ONB.length - 1 ? 'يلا نبدأ' : 'التالي';
}

function openOnb() {
  state.onbStep = 0;
  renderOnb();
  $('onb').classList.add('show');
}

function closeOnb() {
  $('onb').classList.remove('show');
  store.set('onboarded', '1');
}

/* ---------- وضع المطبخ ---------- */
let wakeLock = null;

async function setWake(on) {
  const sw = $('wake-switch');
  sw.classList.toggle('on', on);
  sw.setAttribute('aria-checked', on ? 'true' : 'false');
  try {
    if (on && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch (e) { /* بعض المتصفحات بترفض */ }
}

function kitchenOn() {
  document.body.classList.add('kitchen');
  $('kitchen-bar').classList.add('show');
}
function kitchenOff() {
  document.body.classList.remove('kitchen');
  $('kitchen-bar').classList.remove('show');
  setWake(false);
}

/* ---------- معالجة الأخطاء ---------- */
let crashed = false;
function showCrash() {
  if (crashed) return;
  crashed = true;
  const el = $('crash');
  if (el) el.classList.add('show');
}
window.addEventListener('error', (e) => { if (e && e.error) showCrash(); });
window.addEventListener('unhandledrejection', (e) => { if (e && e.reason) showCrash(); });
$('crash-retry').addEventListener('click', () => location.reload());

/* ---------- الأحداث ---------- */
catsEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  state.tab = b.dataset.tab;
  renderCats();
  renderGrid();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

searchEl.addEventListener('input', (e) => {
  state.q = e.target.value;
  renderGrid();
});

gridEl.addEventListener('click', (e) => {
  const fav = e.target.closest('[data-fav]');
  if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
  if (e.target.closest('#add-recipe')) { openEditor(null); return; }
  const c = e.target.closest('.card');
  if (c) openRecipe(c.dataset.id);
});

gridEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const fav = e.target.closest('[data-fav]');
  if (fav) { e.preventDefault(); toggleFav(fav.dataset.fav); }
});

$('back').addEventListener('click', () => {
  const canBack = history.state && history.state.view === 'detail';
  if (canBack) { try { history.back(); return; } catch (e) {} }
  closeRecipe();
});

$('seg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-n]');
  if (!b) return;
  state.servings = +b.dataset.n;
  store.set('servings', state.servings);
  renderSeg();
  renderIngs();
});

$('d-fav').addEventListener('click', () => { if (state.recipe) toggleFav(state.recipe.id); });
$('d-edit').addEventListener('click', () => { if (state.recipe) openEditor(state.recipe); });
$('d-del').addEventListener('click', () => { if (state.recipe) deleteRecipe(state.recipe.id); });

$('d-share').addEventListener('click', () => $('share-wrap').classList.add('show'));
$('share-cancel').addEventListener('click', () => $('share-wrap').classList.remove('show'));
$('share-wrap').addEventListener('click', (e) => { if (e.target === $('share-wrap')) $('share-wrap').classList.remove('show'); });
$('share-img').addEventListener('click', () => { $('share-wrap').classList.remove('show'); sharePoster(); });
$('share-text').addEventListener('click', () => { $('share-wrap').classList.remove('show'); copyRecipe(); });

$('gear').addEventListener('click', () => {
  renderSettings();
  showView('settings');
  window.scrollTo(0, 0);
});
$('set-back').addEventListener('click', () => { showView('home'); window.scrollTo(0, state.homeScroll || 0); });
$('set-font').addEventListener('click', (e) => {
  const b = e.target.closest('[data-font]');
  if (b) applyFont(b.dataset.font);
});
$('set-dark').addEventListener('click', () => applyDark(!document.body.classList.contains('dark')));
$('set-tour').addEventListener('click', openOnb);
$('set-clear-fav').addEventListener('click', () => {
  if (!state.favs.length) { toast('المفضلة فاضية أصلًا'); return; }
  if (!confirm('تمسح كل وصفات المفضلة؟')) return;
  state.favs = [];
  saveFavs();
  renderGrid();
  toast('المفضلة اتمسحت');
});

$('kitchen-btn').addEventListener('click', kitchenOn);
$('kitchen-exit').addEventListener('click', kitchenOff);
$('wake-switch').addEventListener('click', () => setWake(!$('wake-switch').classList.contains('on')));

$('ed-back').addEventListener('click', () => {
  if (state.recipe) openRecipe(state.recipe.id, false); else { showView('home'); }
});
$('ed-form').addEventListener('submit', saveEditor);
$('ed-delete').addEventListener('click', () => { if (state.editingId) deleteRecipe(state.editingId); });
$('f-img').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  compressImage(f, (data) => {
    if (!data) { $('f-err').textContent = 'الصورة مش اتقريت، جرّب صورة تانية.'; return; }
    state.pendingImg = data;
    $('f-preview').innerHTML = `<img src="${data}" alt="">`;
  });
});

$('onb-next').addEventListener('click', () => {
  if (state.onbStep < ONB.length - 1) { state.onbStep++; renderOnb(); }
  else closeOnb();
});
$('onb-skip').addEventListener('click', closeOnb);

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && $('wake-switch').classList.contains('on') && !wakeLock) {
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
});

window.addEventListener('popstate', () => {
  if ($('detail').classList.contains('on')) closeRecipe();
  else if ($('settings').classList.contains('on') || $('editor').classList.contains('on')) showView('home');
});


/* ---------- صورة مكسورة ---------- */
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG') return;
  if (img.id === 'd-img') {
    img.removeAttribute('src');
    img.style.display = 'none';
    img.classList.add('hide');
    const ph = $('d-ph');
    if (ph) ph.classList.add('show');
    return;
  }
  if (img.dataset.done) return;
  img.dataset.done = '1';
  const d = document.createElement('div');
  d.className = 'card-ph';
  d.innerHTML = ICON_POT;
  img.replaceWith(d);
}, true);

/* ---------- بدء ---------- */
try {
  applyFont(store.get('font') || 'normal');
  applyDark(store.get('dark') === '1');
  renderCats();
  renderGrid();
  renderSettings();

  const foot = $('foot-note');
  if (foot) foot.textContent = toAr(RECIPES.length) + ' وصفة مصرية، شغالة أوفلاين من غير نت';

  const deep = (location.hash || '').replace('#r/', '');
  try { history.replaceState({ view: 'home' }, '', '#'); } catch (e) {}
  if (deep && getRecipe(deep)) openRecipe(deep, false);

  if (!store.get('onboarded')) openOnb();
} catch (err) {
  showCrash();
}

