import * as THREE from './three.module.min.js';
import { CARS, COLORS, buildCar, setCarColor, disposeCar } from './cars.js';
import { World } from './world.js';

/* Test mode is deterministic. Traffic and the loose props are placed with Math.random(), so two
   runs of the same build put the cars in different places - which makes "before" and "after" draw
   call counts incomparable. With ?test or ?debug=1 in the URL, Math.random becomes a fixed-seed
   generator: same town, same cars, same numbers every run. A player never sees this. */
(function seedTestMode() {
  try {
    if (!/[?&](test|debug)(=|&|$)/.test(location.search)) return;
    let s = 0x9e3779b9;
    Math.random = function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  } catch (e) {}
})();
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const BUILD = '2026-12-18 00:22 v51';
const Q = { dpr: Math.min(devicePixelRatio || 1, isTouch ? 1.35 : 2), shadow: isTouch ? 768 : 2048, aa: !isTouch };

/* ------------------------------------------------------------------ save */
const SAVE_KEY = 'shebin_save_v2';
const save = { tokens: 600, owned: ['family'], sel: 'family', colors: {}, odo: 0, champ: { race: 0, pts: 0 } };
const hash = (e) => { let t = 7; for (let n = 0; n < e.length; n++) t = (t * 31 + e.charCodeAt(n)) >>> 0; return (t % 46656).toString(36); };
const carIdx = (id) => CARS.findIndex((c) => c.id === id);
function saveCode() {
  const e = [Math.floor(save.tokens), save.owned.map(carIdx).join('.'), carIdx(save.sel), Math.round(save.odo), SHOP_PARTS.map((x) => partLvl(x.id)).join('')].join('_');
  return 'SHB-' + e + '-' + hash(e);
}
function loadCode(str) {
  try {
    const m = /^SHB-(.+)-([0-9a-z]+)$/.exec(String(str).trim());
    if (!m || hash(m[1]) !== m[2]) return false;
    const [n, o, r, l, pp] = m[1].split('_');
    const own = o.split('.').map((u) => CARS[+u] && CARS[+u].id).filter(Boolean);
    if (!own.length) return false;
    save.tokens = +n; save.owned = own; save.sel = CARS[+r] ? CARS[+r].id : own[0]; save.odo = +l || 0;
    if (pp && pp.length === SHOP_PARTS.length) SHOP_PARTS.forEach((x, i) => { save.parts[x.id] = Math.max(0, Math.min(3, +pp[i] || 0)); });
    persist(); return true;
  } catch (e) { return false; }
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.owned && s.owned.length) Object.assign(save, s); } catch (e) {}
const carDef = (id) => CARS.find((c) => c.id === id) || CARS[0];
const colorOf = (id) => save.colors[id] || carDef(id).color;

/* ------------------------------------------------------- parts & the shop */
// four bolt-on parts, three levels each. They ride on every car he owns, they are
// saved with the rest of the profile, and they change the physics the game runs.
const SHOP_PARTS = [
  { id: 'engine', name: 'محرك', note: 'سرعة قصوى وتسارع أعلى', prices: [240, 700, 1600], fx: (l) => `السرعة +${4 * l}% · التسارع +${8 * l}%` },
  { id: 'tires', name: 'إطارات', note: 'تمسك أحسن في اللف', prices: [200, 600, 1400], fx: (l) => `التحكم +${6 * l}%` },
  { id: 'brakes', name: 'فرامل', note: 'بتوقف أسرع بكتير', prices: [180, 520, 1200], fx: (l) => `قوة الفرملة +${15 * l}%` },
  { id: 'nitro', name: 'نايترو', note: 'دفعة أقوى وبتخلص أبطأ', prices: [220, 650, 1500], fx: (l) => `مدة النايترو +${25 * l}% · القوة +${5 * l}%` },
];
if (!save.parts || typeof save.parts !== 'object') save.parts = {};
const partLvl = (id) => Math.max(0, Math.min(3, save.parts[id] | 0));
function defWithParts(id) {
  const d = Object.assign({}, carDef(id));
  const e = partLvl('engine'), t = partLvl('tires'), b = partLvl('brakes'), n = partLvl('nitro');
  d.top = d.top * (1 + 0.04 * e);
  d.accel = d.accel * (1 + 0.08 * e);
  d.grip = d.grip * (1 + 0.06 * t);
  d.brakeK = 1 + 0.15 * b;
  d.nitroK = 1 + 0.25 * n;
  d.nitroBoost = 1.22 + 0.05 * n;
  return d;
}

/* -------------------------------------------------------------- renderer */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const pmrem = new THREE.PMREMGenerator(renderer);

function envFrom(draw) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; draw(c.getContext('2d'), 512, 256);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const rt = pmrem.fromEquirectangular(t); t.dispose(); return rt.texture;
}
const envStudio = envFrom((x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a3042'); g.addColorStop(0.5, '#0d1018'); g.addColorStop(1, '#050608'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.fillRect(60, 40, 120, 40); x.fillRect(300, 30, 140, 46);
  x.fillStyle = '#ffd9a0'; x.fillRect(230, 100, 30, 80); x.fillStyle = '#9ab8ff'; x.fillRect(440, 90, 26, 90); x.fillRect(10, 100, 24, 70);
});
const envOut = {
  day: envFrom((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b9be0'); g.addColorStop(0.5, '#e8f1fa'); g.addColorStop(0.52, '#8b8880'); g.addColorStop(1, '#3b3a36'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(160, 60, 22, 0, 7); x.fill(); }),
  evening: envFrom((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a4f8f'); g.addColorStop(0.5, '#ffb070'); g.addColorStop(0.52, '#5a4438'); g.addColorStop(1, '#241a16'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd090'; x.beginPath(); x.arc(150, 112, 26, 0, 7); x.fill(); }),
  night: envFrom((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060c20'); g.addColorStop(0.5, '#1c2a4a'); g.addColorStop(0.52, '#0c0e14'); g.addColorStop(1, '#050608'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#dfe8ff'; x.beginPath(); x.arc(380, 50, 12, 0, 7); x.fill(); x.fillStyle = '#ffcf8a'; for (let i = 0; i < 24; i++) x.fillRect(i * 22 + 4, 126, 6, 4); }),
};

/* ------------------------------------------------------------- showroom */
const show = new THREE.Scene();
show.background = new THREE.Color(0x07090f); show.environment = envStudio; show.fog = new THREE.Fog(0x07090f, 18, 40);
const showCam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
{
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.18, metalness: 0.75, envMapIntensity: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; show.add(floor);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.55, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.25, metalness: 0.8 })); plat.position.y = 0.06; plat.receiveShadow = true; show.add(plat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.03, 8, 96), new THREE.MeshStandardMaterial({ color: 0xe2bd6b, emissive: 0xe2bd6b, emissiveIntensity: 1.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; show.add(ring);
  const ring2 = ring.clone(); ring2.scale.setScalar(1.35); ring2.material = new THREE.MeshStandardMaterial({ color: 0xe2bd6b, emissive: 0xe2bd6b, emissiveIntensity: 0.5 }); show.add(ring2);
  show.add(new THREE.HemisphereLight(0x9fb0d8, 0x101018, 0.5));
  const key = new THREE.SpotLight(0xffffff, 420, 40, 0.6, 0.7, 1.4); key.position.set(4, 9, 6); key.target.position.set(0, 0.6, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); show.add(key, key.target);
  const rim1 = new THREE.SpotLight(0xe2bd6b, 380, 40, 0.7, 0.8, 1.4); rim1.position.set(-7, 4, -6); rim1.target.position.set(0, 0.8, 0); show.add(rim1, rim1.target);
  const rim2 = new THREE.SpotLight(0x6f9bff, 300, 40, 0.7, 0.8, 1.4); rim2.position.set(7, 3.5, -5); rim2.target.position.set(0, 0.8, 0); show.add(rim2, rim2.target);
}
let showCar = null, showRot = 0.6, showDrag = false, showLastX = 0, showViewX = 0, showViewY = 0;
let browse = Math.max(0, carIdx(save.sel));
function setShowCar() {
  if (showCar) show.remove(showCar);
  const d = CARS[browse]; showCar = buildCar(d, colorOf(d.id)); showCar.position.y = 0.12; show.add(showCar);
  showCar.rotation.y = showRot; showCam.userData.dist = d.len * 2.15 + 3.4;
}
canvas.addEventListener('pointerdown', (e) => { if (state === 'menu') { showDrag = true; showLastX = e.clientX; } });
addEventListener('pointerup', () => (showDrag = false));
addEventListener('pointermove', (e) => { if (showDrag) { showRot += (e.clientX - showLastX) * 0.012; showLastX = e.clientX; } });

/* --------------------------------------------------------------- state  */
let state = 'loading';
const opt = { mode: 'free', time: 'auto', weather: 'clear', cam: 'chase', tilt: '0' };
let world = null, worldReady = false;
let scene = null, camera = null;
const keys = {};
const inp = { l: false, r: false, gas: false, brake: false, rev: false, nitro: false, hand: false, horn: false, tilt: 0 };

/* ---------------------------------------------------------------- audio */
let AC = null, eng = null, radio = { st: 0, timer: null };
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
    const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start();
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const wind = AC.createBufferSource(); wind.buffer = nb; wind.loop = true; const wf = AC.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; const wg = AC.createGain(); wg.gain.value = 0;
    wind.connect(wf); wf.connect(wg); wg.connect(master); wind.start();
    const rg = AC.createGain(); rg.gain.value = 0.22; rg.connect(master);
    eng = { master, o1, o2, f, g, wg, wf, nb, rg };
  } catch (e) { AC = null; }
}
function blip(freq, dur, type, vol, dest) {
  if (!AC) return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest || eng.master); o.start(t); o.stop(t + dur + 0.02);
}
function thump(vol) { if (!AC) return; const t = AC.currentTime; const s = AC.createBufferSource(); s.buffer = eng.nb; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); s.connect(f); f.connect(g); g.connect(eng.master); s.start(t, Math.random()); s.stop(t + 0.45); }
let hornOsc = null;
function hornOn(on) {
  if (!AC) return;
  if (on && !hornOsc) { const g = AC.createGain(); g.gain.value = 0.18; g.connect(eng.master); const a = AC.createOscillator(), b = AC.createOscillator(); a.type = b.type = 'square'; a.frequency.value = 392; b.frequency.value = 494; a.connect(g); b.connect(g); a.start(); b.start(); hornOsc = { a, b, g }; }
  if (!on && hornOsc) { hornOsc.a.stop(); hornOsc.b.stop(); hornOsc.g.disconnect(); hornOsc = null; }
}
const HIJAZ = [0, 1, 4, 5, 7, 8, 11];
const RADIO_NAMES = ['راديو شبين (سلطنة)', 'راديو شبين (هادي)', 'راديو شبين (إيقاع)'];
function radioSet(n) {
  radio.st = n; clearInterval(radio.timer); if (!AC) return; if (!n) return;
  let step = 0, deg = 3; const base = [146.83, 130.81, 164.81][n - 1];
  radio.timer = setInterval(() => {
    if (state !== 'drive') return; step++;
    const hz = (d) => base * 2 * Math.pow(2, (HIJAZ[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);
    if (n === 1) { if (step % 2 === 0) { deg = clamp(deg + Math.floor(Math.random() * 5) - 2, -2, 9); blip(hz(deg), 0.5, 'triangle', 0.5, eng.rg); } if (step % 4 === 0) blip(hz(0) / 2, 0.9, 'sine', 0.6, eng.rg); if (step % 4 === 2 || step % 8 === 3) thump(0.25); }
    else if (n === 2) { if (step % 8 === 0) { for (const d of [0, 2, 4]) blip(hz(d + (Math.random() < 0.3 ? 2 : 0)) / 2, 2.4, 'sine', 0.35, eng.rg); } if (step % 4 === 1) blip(hz(Math.floor(Math.random() * 7) + 4), 1.0, 'triangle', 0.3, eng.rg); }
    else { deg = (deg + 1 + (Math.random() < 0.3 ? 1 : 0)) % 9; blip(hz(deg + (step % 16 < 8 ? 0 : 2)), 0.18, 'square', 0.12, eng.rg); if (step % 2 === 0) thump(0.28); if (step % 4 === 0) blip(hz(0) / 4, 0.3, 'sine', 0.7, eng.rg); }
  }, n === 3 ? 170 : 260);
}

/* ------------------------------------------------------------------ UI  */
const els = { tok: $('tok'), cName: $('cName'), cNote: $('cNote'), cPrice: $('cPrice'), cStats: $('cStats'), cSw: $('cSw'), cList: $('cList'), cBtn: $('cBtn') };
const STAT_DEFS = [['السرعة', (c) => (c.top - 40) / 230], ['التسارع', (c) => (c.accel - 2) / 9], ['التحكم', (c) => (c.grip - 6) / 7], ['البنزين', (c) => c.tank / 85]];
els.cStats.innerHTML = STAT_DEFS.map(([n]) => `<div class="st"><span>${n}</span><i><b></b></i></div>`).join('');
const statBars = [...els.cStats.querySelectorAll('b')];
els.cSw.innerHTML = COLORS.map((c) => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="لون"></button>`).join('');
const thumbs = {};
function buildCarousel() {
  els.cList.innerHTML = CARS.map((c, i) => `<button class="chip-car" data-i="${i}"><img alt="" data-t="${c.id}" src="${thumbs[c.id] || ''}"><small>${c.name}</small><em>${save.owned.includes(c.id) ? 'عربيتك' : c.price + ' توكن'}</em></button>`).join('');
}
function refreshGarage(scroll) {
  const c = CARS[browse]; const owned = save.owned.includes(c.id);
  els.tok.textContent = Math.floor(save.tokens);
  els.cName.textContent = c.name; els.cNote.textContent = c.note;
  els.cPrice.textContent = owned ? (save.sel === c.id ? 'مستخدمة دلوقتي' : 'ملكك') : c.price + ' توكن'; els.cPrice.className = 'price' + (owned ? ' own' : '');
  const cUp = owned ? defWithParts(c.id) : c;
  STAT_DEFS.forEach(([, f], i) => (statBars[i].style.width = Math.round(clamp(f(cUp), 0.08, 1) * 100) + '%'));
  els.cSw.style.visibility = owned ? 'visible' : 'hidden';
  els.cSw.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b.dataset.c.toLowerCase() === colorOf(c.id).toLowerCase()));
  /* الزرار الكبير = اركب. مش بيخصم توكنز أبدًا، حتى لو واقف على عربية مقفولة. */
  const buyBtn = $('cBuy');
  if (owned) {
    els.cBtn.disabled = false; els.cBtn.textContent = 'اركب العربية دي';
    buyBtn.hidden = true;
  } else {
    els.cBtn.disabled = true; els.cBtn.textContent = 'العربية دي مش ملكك';
    buyBtn.hidden = false;
    buyBtn.disabled = save.tokens < c.price;
    buyBtn.textContent = save.tokens >= c.price
      ? 'اشتري بـ ' + c.price + ' توكن'
      : 'ناقصك ' + Math.ceil(c.price - save.tokens) + ' توكن';
  }
  [...els.cList.children].forEach((b, i) => {
    const own = save.owned.includes(CARS[i].id); b.classList.toggle('on', i === browse); b.classList.toggle('lock', !own);
    b.querySelector('em').textContent = own ? 'عربيتك' : CARS[i].price + ' توكن';
    if (scroll && i === browse) { const cw = els.cList.clientWidth, bw = b.offsetWidth; els.cList.scrollTo({ left: b.offsetLeft - (cw - bw) / 2, behavior: 'smooth' }); }
  });
}
function pickCar(i, scroll = true) { browse = (i + CARS.length) % CARS.length; setShowCar(); refreshGarage(scroll); }
els.cList.addEventListener('click', (e) => { const b = e.target.closest('.chip-car'); if (b) pickCar(+b.dataset.i, true); });
$('prevCar').onclick = () => pickCar(browse - 1); $('nextCar').onclick = () => pickCar(browse + 1);
els.cSw.addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (!b) return; const id = CARS[browse].id; save.colors[id] = b.dataset.c; setCarColor(showCar, b.dataset.c); persist(); refreshGarage(); });
els.cBtn.onclick = () => {
  const c = CARS[browse]; initAudio();
  if (!save.owned.includes(c.id)) return;   /* الكبير مش بيشتري — الشراء زراره تحت */
  save.sel = c.id; persist(); $('garage').classList.add('hidden'); $('setup').classList.remove('hidden');
};
/* الشراء: زرار منفصل + تأكيد بالمبلغ قبل أي خصم */
/* الشراء: زرار منفصل + تأكيد جوه الصفحة قبل أي خصم.
   confirm() مش موجود جوه الـiframe، فبنستخدم طبقة من عندنا. */
$('cBuy').onclick = () => {
  const c = CARS[browse];
  if (save.owned.includes(c.id) || save.tokens < c.price) return;
  $('cConfirmMsg').textContent = 'هتخصم ' + c.price + ' توكن من ' + save.tokens + '. متأكد؟';
  $('cConfirm').classList.remove('hidden');
};
$('cNo').onclick = () => $('cConfirm').classList.add('hidden');
$('cYes').onclick = () => {
  $('cConfirm').classList.add('hidden');
  const c = CARS[browse];
  if (save.owned.includes(c.id) || save.tokens < c.price) return;
  save.tokens -= c.price; save.owned.push(c.id); save.sel = c.id; persist();
  buildCarousel(); refreshGarage(true);
  blip(880, 0.25, 'triangle', 0.4); blip(1320, 0.35, 'triangle', 0.3);
};
$('setupBack').onclick = () => { $('setup').classList.add('hidden'); $('garage').classList.remove('hidden'); refreshGarage(true); };
document.querySelectorAll('.seg').forEach((seg) => seg.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); opt[seg.dataset.k] = b.dataset.v;
}));
$('codeBtn').onclick = () => { $('codeIn').value = saveCode(); $('codeBox').classList.remove('hidden'); guardPush(); };
$('codeClose').onclick = () => $('codeBox').classList.add('hidden');
$('codeLoad').onclick = () => { if (loadCode($('codeIn').value)) { buildCarousel(); loadThumbs(); browse = carIdx(save.sel); setShowCar(); refreshGarage(true); $('codeBox').classList.add('hidden'); } else { $('codeIn').style.borderColor = '#f55'; } };
$('codeCopy').onclick = () => { try { navigator.clipboard.writeText($('codeIn').value); } catch (e) { $('codeIn').select(); } };

/* thumbnails of every car, rendered once into little PNGs */
function loadThumbs() {
  const rt = new THREE.WebGLRenderTarget(300, 170, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.environment = envStudio; sc.add(new THREE.HemisphereLight(0xffffff, 0x222233, 1.2));
  const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(3, 5, 4); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(28, 300 / 170, 0.1, 60);
  const buf = new Uint8Array(300 * 170 * 4); const cv = document.createElement('canvas'); cv.width = 300; cv.height = 170; const cx = cv.getContext('2d');
  const prevTone = renderer.toneMapping;
  for (const d of CARS) {
    const car = buildCar(d, colorOf(d.id)); car.rotation.y = 0.75; sc.add(car);
    const dist = d.len * 2.35 + 2; cam.position.set(dist * 0.62, d.len * 0.26 + 0.9, dist * 0.78); cam.lookAt(0, 0.65, 0);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, 300, 170, buf); renderer.setRenderTarget(null);
    const img = cx.createImageData(300, 170); for (let y = 0; y < 170; y++) img.data.set(buf.subarray((169 - y) * 1200, (170 - y) * 1200), y * 1200);
    cx.putImageData(img, 0, 0); thumbs[d.id] = cv.toDataURL('image/png'); sc.remove(car); disposeCar(car);
    const im = els.cList.querySelector(`img[data-t="${d.id}"]`); if (im) im.src = thumbs[d.id];
  }
  rt.dispose(); renderer.setClearColor(0x000000, 1); renderer.toneMapping = prevTone;
}

/* ------------------------------------------------- driving: game objects */
let car = null, cdef = null;
const P = { x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, fuel: 0, nitro: 1, pitch: 0, roll: 0, yawRate: 0, spin: 0, shake: 0, odoAcc: 0, vf: 0, vl: 0, bump: 0, brakeOn: false, hp: 100, dead: false, repairT: 0, driftT: 0, energy: 100, boostT: 0, boostName: '' };
const traffic = [];
let race = null, skid = null, skidI = 0, rain = null, hlL = null, hlR = null, camH = 0, camMode = 'chase', timeNow = 0;
const mapCache = {};
const loadingStep = (txt, p) => { $('ldtext').textContent = txt; $('ldfill').style.width = p + '%'; };

async function ensureWorld() {
  if (worldReady) return;
  const res = await fetch('./map.json'); const map = await res.json();
  scene = new THREE.Scene(); scene.background = null; scene.fog = new THREE.Fog(0xc6dcee, 120, 1400);
  camera = new THREE.PerspectiveCamera(62, 1, 0.5, 3200);
  world = new World(scene, map, Q);
  scene.traverse((o) => { const m = o.material; if (m && m.isMeshStandardMaterial && m.envMapIntensity !== undefined) m.envMapIntensity = 0.28; });
  world.polys.forEach((p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.xz.length; i += 2) { a = Math.min(a, p.xz[i]); c = Math.max(c, p.xz[i]); b = Math.min(b, p.xz[i + 1]); d = Math.max(d, p.xz[i + 1]); } p.bb = [a, b, c, d]; });
  // skid marks
  const sg = new THREE.PlaneGeometry(0.22, 0.8); sg.rotateX(-Math.PI / 2);
  skid = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), 700);
  skid.frustumCulled = false; const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 700; i++) skid.setMatrixAt(i, zero); scene.add(skid);
  // rain
  const n = 2600, pos = new Float32Array(n * 6), seed = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 40, z = (Math.random() - 0.5) * 60; pos.set([x, y, z, x, y - 0.9, z], i * 6); seed[i * 2] = seed[i * 2 + 1] = Math.random(); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, w: { value: new THREE.Vector3() } },
    vertexShader: 'attribute float aSeed; uniform float t; uniform vec3 c; uniform vec3 w; void main(){ vec3 p=position; p.y=mod(p.y-t*(28.+aSeed*8.),40.); p.x=mod(p.x-c.x+30.,60.)-30.+c.x+p.y*w.x*0.02; p.z=mod(p.z-c.z+30.,60.)-30.+c.z+p.y*w.z*0.02; gl_Position=projectionMatrix*viewMatrix*vec4(p+vec3(0.,c.y-6.,0.),1.); }',
    fragmentShader: 'void main(){ gl_FragColor=vec4(0.75,0.8,0.9,0.28); }',
  }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  worldReady = true;
  // the level has to be applied again now that the world (and its shadow map) exists;
  // without this the saved level only took effect at the first governor change
  try { qApply(); } catch (e) {}
}

// Pick a stretch of road near the centre of town that is actually clear to drive:
// the midpoint must be on the carriageway and the next 40 m must be free of buildings.
function spawnPoint() { return world.spawnPoint(); }
function placeOnRoad(x, z) {
  const ri = world.roadAt(x, z); if (!ri.seg) return { x, z, h: 0 };
  const s = ri.seg; const dx = s.x1 - s.x0, dz = s.z1 - s.z0; const l2 = dx * dx + dz * dz || 1; const t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / l2, 0, 1);
  const px = s.x0 + dx * t, pz = s.z0 + dz * t; const L = Math.sqrt(l2);
  return { x: px + (dz / L) * s.w * 0.2, z: pz - (dx / L) * s.w * 0.2, h: Math.atan2(dx, dz) };
}

function buildTraffic() {
  traffic.forEach((t) => scene.remove(t.m)); traffic.length = 0;
  const defs = [CARS[0], CARS[1], CARS[2], CARS[3], CARS[4], CARS[6]]; const pal = ['#d9d4c7', '#3f4a5c', '#8d2a22', '#cfd3d8', '#2a5f3e', '#b88a2a', '#1e1f22', '#e8e4da'];
  const _cq = parseInt((new URLSearchParams(location.search).get('cars') || ''), 10);
  const N = _cq > 0 ? _cq : (isTouch ? 20 : 26);
  for (let i = 0; i < N; i++) {
    const d = defs[i % defs.length]; const m = buildCar(d, d.taxi ? '#f4f4f1' : pal[(i * 3) % pal.length], true); m.userData.def = d; scene.add(m);
    traffic.push({ m, p: null, d: 0, dir: 1, v: 0, vt: 7 + Math.random() * 7, wait: 0, def: d });
    respawnTraffic(traffic[i], true);
  }
}
function polyLen(p) { if (p.cum) return p.cum; const a = p.xz, c = [0]; for (let i = 0; i < a.length / 2 - 1; i++) c.push(c[i] + Math.hypot(a[i * 2 + 2] - a[i * 2], a[i * 2 + 3] - a[i * 2 + 1])); p.cum = c; return c; }
/* Is this point inside what the player can see right now? A car that appears inside the
   camera frustum pops into existence in front of him, which is what makes the traffic read
   as broken. Respawned cars must land outside it, not merely "far". */
const _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fs = new THREE.Sphere();
let SPAWN_GUARD = true, SPAWN_OLD = false;
const spawnStats = { n: 0, inView: 0, nearView: 0, why: { road: 0, view: 0, poly: 0, blocked: 0 } };
function pointInView(x, z, r) {
  if (!camera) return false;
  camera.updateMatrixWorld();
  // matrixWorldInverse is only refreshed by the renderer, so build it here: a stale inverse
  // puts the frustum somewhere else and the guard rejects every candidate point
  _fm.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix);
  _fr.setFromProjectionMatrix(_fm);
  _fs.center.set(x, 1.4, z); _fs.radius = r || 9;
  return _fr.intersectsSphere(_fs);
}
const _cf = new THREE.Vector3();
/* the direction the camera looks, turned around: where a car can be placed without the
   player seeing it appear. Spread over +-63 degrees so cars do not all line up on one lane. */
function behindAngle() {
  camera.getWorldDirection(_cf);
  return Math.atan2(_cf.x, _cf.z) + Math.PI + (Math.random() - 0.5) * 2.2;
}
function respawnTraffic(t, initial) {
  for (let tries = 0; tries < 30; tries++) {
    // respawn BEHIND the camera, not on a full ring around the player: a ring puts half its
    // points in front of him, which is how cars used to appear out of nothing
    // Respawn far out, never near: a car may appear ahead of the player only beyond the range
    // where a car is a couple of pixels, and never inside the frustum close to him.
    const ang = Math.random() * 6.28, r = SPAWN_OLD ? (initial ? 50 : 160) + Math.random() * 200 : (initial ? 50 : 260) + Math.random() * 260;
    const x = P.x + Math.cos(ang) * r, z = P.z + Math.sin(ang) * r;
    const ri = world.roadAt(x, z); if (!ri.seg || ri.d > 40 || ri.seg.cls > 2) { spawnStats.why.road++; continue; }
    const dist0 = Math.hypot(x - P.x, z - P.z), vis0 = pointInView(x, z);
    if (vis0) { spawnStats.inView++; if (dist0 < 250) spawnStats.nearView++; }
    if (SPAWN_GUARD && vis0 && dist0 < 320) { spawnStats.why.view++; continue; }
    const poly = world.polys[ri.seg.p]; const c = polyLen(poly); if (c[c.length - 1] < 25) { spawnStats.why.poly++; continue; }
    { let blocked = false; for (const o of traffic) { if (o === t || !o.p || !o.m.visible) continue; if (Math.hypot(o.m.position.x - x, o.m.position.z - z) < 8) { blocked = true; break; } } if (blocked) { spawnStats.why.blocked++; continue; } }
    const s = ri.seg; const k = poly.xz.length; let idx = 0; for (let i = 0; i < c.length - 1; i++) { const a = poly.xz[i * 2], b = poly.xz[i * 2 + 1]; if (a === s.x0 && b === s.z0) { idx = i; break; } }
    spawnStats.n++;
    t.p = poly; t.d = c[idx] + Math.random() * (c[idx + 1] - c[idx]); t.dir = Math.random() < 0.5 ? 1 : -1; t.v = 0; t.vt = (poly.cls === 0 ? 11 : 7) + Math.random() * 5; t.wait = 0; return;
  }
  t.p = null; t.m.visible = false;
}
function trafficPose(t) {
  const c = polyLen(t.p), a = t.p.xz; let i = 0; while (i < c.length - 2 && c[i + 1] < t.d) i++;
  const f = (t.d - c[i]) / ((c[i + 1] - c[i]) || 1); const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
  const dx = (x1 - x0) * t.dir, dz = (z1 - z0) * t.dir; const L = Math.hypot(dx, dz) || 1; const w = ROADW(t.p.cls);
  // keep right, the way traffic actually runs here. The offset used to be (+dz,-dx), which is
  // the LEFT of the direction of travel: every AI car sat in the oncoming lane, so the player
  // met head-on traffic in his own lane. Right of travel is (-dz,+dx).
  const off = Math.min(w * 0.25, 1.95);          // kerbside lane centre, never straddling the line
  return { x: lerp(x0, x1, f) - (dz / L) * off, z: lerp(z0, z1, f) + (dx / L) * off, h: Math.atan2(dx, dz) };
}
const ROADW = (c) => [14, 10, 8, 5.6][c];
function updateTraffic(dt) {
  for (let ti = 0; ti < traffic.length; ti++) { const t = traffic[ti];
    if (!t.p) { if (Math.random() < 0.05) respawnTraffic(t, false); continue; }
    const pose0 = trafficPose(t); const dxp = P.x - pose0.x, dzp = P.z - pose0.z; const dist = Math.hypot(dxp, dzp);
    if (dist > 420) { respawnTraffic(t, false); continue; }
    // never let a traffic car sit inside the player: stop it and back it off
    if (dist < 6.5) { t.v = Math.min(t.v, 0); t.wait = Math.max(t.wait || 0, 0.4); if (dist < 4.4) t.d -= t.dir * (4.4 - dist); }
    let target = t.vt; const fx = Math.sin(pose0.h), fz = Math.cos(pose0.h);
    const ahead = (ox, oz) => { const rx = ox - pose0.x, rz = oz - pose0.z; const f = rx * fx + rz * fz, s = Math.abs(rx * fz - rz * fx); return f > 0 && f < 11 + t.v * 0.8 && s < 2.4; };
    if (ahead(P.x, P.z)) target = 0; else for (const o of traffic) if (o !== t && o.p && o.m.visible) { if (ahead(o.m.position.x, o.m.position.z)) { target = 0; break; } }
    t.v += clamp(target - t.v, -14 * dt, 3.5 * dt);
    t.d += t.dir * t.v * dt; const c = polyLen(t.p), tot = c[c.length - 1];
    if (t.d < 0 || t.d > tot) { t.dir *= -1; t.d = clamp(t.d, 0, tot); }
    const pose = trafficPose(t); t.m.visible = true; t.m.position.set(pose.x, 0, pose.z);
    let dh = pose.h - t.m.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); t.m.rotation.y += dh * Math.min(1, dt * 6);
    t.m.userData.wheels.forEach((w) => (w.spin.rotation.x += (t.v * dt) / t.m.userData.wheelR));
    // traffic must not overlap traffic: brake and back off from any car too close
    for (let oi = ti + 1; oi < traffic.length; oi++) {
      const o = traffic[oi]; if (!o.p || !o.m.visible) continue;
      const gap = Math.hypot(o.m.position.x - t.m.position.x, o.m.position.z - t.m.position.z);
      if (gap < 5.4) { const push = (5.4 - gap) * 0.55; t.d -= t.dir * push; o.d -= o.dir * push; t.v = Math.min(t.v, 2); o.v = Math.min(o.v, 2); }
    }
  }
}

function buildPlayer() {
  if (car) scene.remove(car);
  cdef = defWithParts(save.sel); car = buildCar(cdef, colorOf(cdef.id)); car.rotation.order = 'YXZ'; scene.add(car);
  hlL = new THREE.SpotLight(0xfff0d0, 0, 120, 0.55, 0.6, 1.2); hlR = hlL.clone();
  for (const [l, sx] of [[hlL, -1], [hlR, 1]]) { l.position.set(sx * cdef.wid * 0.3, 0.75, cdef.len / 2 - 0.2); const tg = new THREE.Object3D(); tg.position.set(sx * cdef.wid * 0.3, 0.2, cdef.len / 2 + 30); car.add(l, tg); l.target = tg; }
  // light bloom: soft additive glows so the head and tail lights read at distance
  const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g2 = cv.getContext('2d'); const rg = g2.createRadialGradient(32, 32, 1, 32, 32, 31); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.3, 'rgba(255,255,255,.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const glows = [];
  for (const [sx, zz, col] of [[-1, 1, 0xfff2d0], [1, 1, 0xfff2d0], [-1, -1, 0xff2a2a], [1, -1, 0xff2a2a]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    sp.position.set(sx * cdef.wid * 0.36, 0.6, zz * (cdef.len / 2 - 0.02)); sp.scale.setScalar(1.2); sp.userData.front = zz > 0;
    car.add(sp); glows.push(sp);
  }
  car.userData.glows = glows;
  // crumple panels: they show up as the body takes damage
  const dents = [];
  const spots = [[-0.40, 0.62, 0.455, 0.22, 0.30], [0.40, 0.54, 0.45, -0.18, -0.34], [0.02, 0.78, 0.43, 0.06, 0.12]];
  for (const [fx, fy, fz, rz, ry] of spots) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(cdef.wid * 0.34, 0.30, 0.14), car.userData.paint);
    b.position.set(fx * cdef.wid, fy, fz * cdef.len); b.rotation.set(0.05, ry, rz); b.visible = false;
    b.castShadow = false; car.userData.body.add(b); dents.push(b);
  }
  car.userData.dents = dents;
  P.hp = 100; P.dead = false; P.repairT = 0; P.energy = 100; P.boostT = 0; P.boostName = '';
  updateDmgVisual();
}

function resetCar(onRoadOnly) {
  if (!onRoadOnly) { const sp = spawnPoint(); P.x = sp[0]; P.z = sp[1]; P.h = Math.atan2(sp[2] - sp[0], sp[3] - sp[1]); }
  else {
    const ri = world.roadAt(P.x, P.z);
    if (ri.seg) { const sg = ri.seg; const dx = sg.x1 - sg.x0, dz = sg.z1 - sg.z0; const l2 = dx * dx + dz * dz || 1; const t = clamp(((P.x - sg.x0) * dx + (P.z - sg.z0) * dz) / l2, 0, 1); P.x = sg.x0 + dx * t; P.z = sg.z0 + dz * t; P.h = Math.atan2(dx, dz); }
  }
  P.vx = P.vz = 0; P.steer = 0; P.pitch = P.roll = 0; camH = P.h;
}

/* -------------------------------------------------------------- modes  */
function setupRace() {
  race = { pts: [], i: 0, t0: 0, done: false, time: 0, meshes: [], go: false };
  const cands = []; for (const p of world.polys) { if (p.cls > 2 || p.xz.length < 6) continue; const k = (Math.floor(p.xz.length / 4)) * 2; const x = p.xz[k], z = p.xz[k + 1]; if (Math.hypot(x - P.x, z - P.z) > 300 && Math.hypot(x - P.x, z - P.z) < 2300) cands.push([x, z]); }
  let cx = P.x, cz = P.z;
  for (let n = 0; n < 8 && cands.length; n++) {
    cands.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
    const pick = cands.splice(Math.floor(Math.random() * Math.min(10, cands.length)) + 2 > cands.length ? 0 : Math.floor(Math.random() * Math.min(6, cands.length)), 1)[0];
    race.pts.push(pick); cx = pick[0]; cz = pick[1];
  }
  const mat = new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  race.pts.forEach(([x, z], i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 90, 24, 1, true), mat); m.position.set(x, 45, z); scene.add(m); const r = new THREE.Mesh(new THREE.TorusGeometry(6, 0.3, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffe08a })); r.rotation.x = Math.PI / 2; r.position.set(x, 0.6, z); scene.add(r); race.meshes.push(m, r); });
  race.meshes.forEach((m, i) => (m.visible = Math.floor(i / 2) === 0));

  /* ---------- المنافسين: تلات عربيات بتمشي نفس المسار ----------
     مسار السباق بيتحسب مرة واحدة: من مكانك لكل نقطة، متقطّع كل ١٢ متر
     ومتثبّت على أقرب شارع، فالمنافس بيمشي في الشارع ومابيعديش من عمارة. */
  const route = [];
  let rx = P.x, rz = P.z;
  for (const [tx, tz] of race.pts) {
    const n = Math.max(2, Math.round(Math.hypot(tx - rx, tz - rz) / 12));
    for (let k = 1; k <= n; k++) {
      let px = rx + (tx - rx) * k / n, pz = rz + (tz - rz) * k / n;
      const ri = world.roadAt(px, pz);
      if (ri.seg && ri.d < 6) {
        const sg = ri.seg, dx = sg.x1 - sg.x0, dz = sg.z1 - sg.z0, l2 = dx * dx + dz * dz || 1;
        let t = ((px - sg.x0) * dx + (pz - sg.z0) * dz) / l2; t = Math.max(0, Math.min(1, t));
        px = sg.x0 + dx * t; pz = sg.z0 + dz * t;
      }
      route.push([px, pz]);
    }
    rx = tx; rz = tz;
  }
  race.route = route;

  const base = clamp(cdef.top / 3.6 * 0.40, 8, 23);
  const RV = [
    { id: 'hatch', color: '#2f7fd9', name: 'هاتشباك' },
    { id: 'sport', color: '#f2b705', name: 'سبورت' },
    { id: 'suv', color: '#27323f', name: 'جيب' }
  ];
  race.rivalMeshes = [];
  /* شبكة البداية: كل منافس على مسافة من اللي قبله وبإزاحة جانبية،
     بدل ما الأربعة يقفوا على نفس النقطة (كانوا بيدخلوا فيك من أول متر). */
  const segLen = [];
  for (let i = 1; i < route.length; i++) segLen.push(Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
  const posAt = (d, side) => {
    let acc = 0;
    for (let i = 1; i < route.length; i++) {
      const L = segLen[i - 1];
      if (acc + L >= d || i === route.length - 1) {
        const t = L > 0 ? clamp((d - acc) / L, 0, 1) : 0;
        const x0 = route[i - 1][0], z0 = route[i - 1][1], x1 = route[i][0], z1 = route[i][1];
        const dx = x1 - x0, dz = z1 - z0, ll = Math.hypot(dx, dz) || 1;
        return { x: x0 + dx * t + (-dz / ll) * side, z: z0 + dz * t + (dx / ll) * side, wp: i };
      }
      acc += L;
    }
    return { x: route[0][0], z: route[0][1], wp: 0 };
  };
  race.rivals = RV.map((rv, k) => {
    const g = posAt(9 + k * 7.5, (k % 2 ? 1.25 : -1.25));
    const mesh = buildCar(defWithParts(rv.id), rv.color);
    mesh.rotation.order = 'YXZ';
    mesh.position.set(g.x, 0, g.z);
    scene.add(mesh);
    race.rivalMeshes.push(mesh);
    return { mesh, wp: g.wp, x: g.x, z: g.z, sp: base * (0.92 + k * 0.07) * (0.92 + Math.random() * 0.16), done: false, t: 0, name: rv.name, color: rv.color };
  });
}

/* تقدّم كل متسابق من ٠ لـ١ — الأساس اللي بنديه المركز عليه */
function raceProgress() {
  if (!race) return [];
  const list = race.rivals.map((r) => ({ me: false, name: r.name, p: r.done ? 1 : r.wp / Math.max(1, race.route.length) }));
  const p = race.done ? 1 : (race.i + (1 - Math.min(1, Math.hypot(P.x - race.pts[Math.min(race.i, race.pts.length - 1)][0], P.z - race.pts[Math.min(race.i, race.pts.length - 1)][1]) / 400))) / race.pts.length;
  list.push({ me: true, name: 'إنت', p });
  list.sort((a, b) => b.p - a.p);
  return list;
}

function updateRivals(dt) {
  if (!race || !race.rivals || race.done) return;
  /* المنافسين مابيتحركوش غير لما تتحرك: البداية عادلة، والوقت مايبدأش قبل كده. */
  if (!race.go) {
    if (Math.hypot(P.vx, P.vz) > 1.5) { race.go = true; race.t0 = performance.now(); toast('يلا! السباق بدأ', 1800); }
    else return;
  }
  for (const r of race.rivals) {
    if (r.done) continue;
    let step = r.sp * dt;
    while (step > 0 && r.wp < race.route.length) {
      const [tx, tz] = race.route[r.wp];
      const d = Math.hypot(tx - r.x, tz - r.z);
      if (d <= step) { r.x = tx; r.z = tz; r.wp++; step -= d; }
      else { r.x += (tx - r.x) / d * step; r.z += (tz - r.z) / d * step; step = 0; }
    }
    if (r.wp >= race.route.length) { r.done = true; r.t = race.time; }
    const wp = race.route[Math.min(r.wp, race.route.length - 1)];
    r.mesh.position.set(r.x, 0, r.z);
    if (Math.hypot(wp[0] - r.x, wp[1] - r.z) > 0.01) r.mesh.rotation.y = Math.atan2(wp[0] - r.x, wp[1] - r.z);
  }
}
function clearRace() {
  if (race) {
    race.meshes.forEach((m) => scene.remove(m));
    (race.rivalMeshes || []).forEach((m) => scene.remove(m));
  }
  race = null;
}

let toastT = 0;
/* ---------------- سطح اختبار آلي ----------------
   بيقرا حالة السباق بس، وبيحوّل العربية لنقطة عشان الهارنس يقدر يمشي السباق
   للآخر من غير شاشة. مفيش أي حاجة بتتنفّذ منه في اللعب العادي. */
if (new URLSearchParams(location.search).has('test') || /_test\.html$/.test(location.pathname)) window.SD_TEST = {
  state: () => ({
    race: race ? { i: race.i, n: race.pts.length, done: race.done, time: race.time, go: race.go,
      place: race.rivals ? raceProgress().findIndex((x) => x.me) + 1 : 0, rivals: race.rivals ? race.rivals.length : 0 } : null,
    tokens: Math.round(save.tokens), champ: save.champ ? { race: save.champ.race, pts: save.champ.pts } : null,
    best: save.bestRace || 0, ex: exhaustN, gas: !!inp.gas, fuel: Math.round(P.fuel * 10) / 10, vf: Math.round(P.vf * 100) / 100, st: state
  }),
  warp: (k) => { if (!race) return false; const t = race.pts[k]; if (!t) return false; P.x = t[0]; P.z = t[1]; P.vx = 0; P.vz = 0; return true; },
  dbg: () => ({ state, hidden: document.hidden, vis: document.visibilityState, x: Math.round(P.x), z: Math.round(P.z), pts: race ? race.pts.map((p) => [Math.round(p[0]), Math.round(p[1])]) : null }),
  resume: () => { state = 'drive'; },
  tick: (n) => { for (let i = 0; i < (n || 1); i++) updateHud(0.2); },
  puffs: () => { if (!PARTS.smoke) return { n: 0, fwd: 0, side: 0 };
    const a = PARTS.smoke.pos, life = PARTS.smoke.life, n = PARTS.smoke.n;
    const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = Math.cos(P.h), rz = -Math.sin(P.h);
    let c = 0, sf = 0, ss = 0;
    for (let i = 0; i < n; i++) { if (life[i] <= 0) continue; const dx = a[i * 3] - P.x, dz = a[i * 3 + 2] - P.z; sf += dx * fx + dz * fz; ss += dx * rx + dz * rz; c++; }
    return { n: c, fwd: c ? Math.round(sf / c * 100) / 100 : 0, side: c ? Math.round(ss / c * 100) / 100 : 0 }; },
  aim: () => { if (!race || !race.pts) return 0; const t = race.pts[Math.min(race.i, race.pts.length - 1)]; if (!t) return 0;
    const want = Math.atan2(t[0] - P.x, t[1] - P.z); let e = want - P.h;
    while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; return e; },
  setInp: (k, v) => { inp[k] = !!v; },
  hide: (name) => { if (!car) return 0; let n = 0; car.traverse((o) => { if (o.name === name) { o.visible = false; n++; } }); return n; },
  q: (n) => { qLevel = Math.max(0, Math.min(Q_TOP, n | 0)); qApply(); return { qLevel, pr: Math.round(renderer.getPixelRatio() * 100) / 100, shadows: renderer.shadowMap.enabled, ring: qRing, parts: !!Q_PART[qLevel], smap: world && world.sun ? world.sun.shadow.mapSize.x : 0 }; },
  qinfo: () => ({ q: qNameOf(qLevel), qLevel, med: Math.round(qMedian() * 10) / 10, max: Q_TOP, pr: Math.round(renderer.getPixelRatio() * 100) / 100, base: Math.round(Q.dpr * 100) / 100, fps: Math.round(qFps * 10) / 10, shadows: renderer.shadowMap.enabled, smap: world && world.sun ? world.sun.shadow.mapSize.x : 0, ring: qRing, parts: !!Q_PART[qLevel] }),
  qbench: (n) => { const out = []; const N = n || 10; for (let lv = 0; lv < Q_PR.length; lv++) { qLevel = lv; qApply();
    renderer.render(scene, camera); const t0 = performance.now();
    for (let i = 0; i < N; i++) renderer.render(scene, camera);
    out.push({ q: lv, pr: Math.round(renderer.getPixelRatio() * 100) / 100, ms: Math.round((performance.now() - t0) / N * 100) / 100, shadows: renderer.shadowMap.enabled }); }
    qLevel = 0; qApply(); return out; },
  tprobe: () => { const out=[]; for(let i=0;i<20;i++){ const ang=behindAngle(), r=160+Math.random()*200;
      const x=P.x+Math.cos(ang)*r, z=P.z+Math.sin(ang)*r; const ri=world.roadAt(x,z);
      out.push({d: Math.round(ri.d), seg: !!ri.seg, cls: ri.seg?ri.seg.cls:-1, view: pointInView(x,z)}); }
    return out; },
  tset: (old, guard) => { SPAWN_OLD = !!old; SPAWN_GUARD = !!guard; spawnStats.n = 0; spawnStats.inView = 0; spawnStats.nearView = 0; spawnStats.why = { road: 0, view: 0, poly: 0, blocked: 0 }; return { old: SPAWN_OLD, guard: SPAWN_GUARD }; },
  trun: (sec) => { const dt = 1 / 60, N = Math.round((sec || 60) / dt); const n0 = spawnStats.n, v0 = spawnStats.inView, w0 = spawnStats.nearView;
    inp.gas = true; for (let i = 0; i < N; i++) { stepCar(dt); updateTraffic(dt); updateCamera(dt); } inp.gas = false;
    return { spawns: spawnStats.n - n0, inView: spawnStats.inView - v0, nearView: spawnStats.nearView - w0, why: Object.assign({}, spawnStats.why), seconds: sec || 60 }; },
  step: (n, dt) => { const d = dt || 1 / 60; for (let i = 0; i < (n || 1); i++) { stepCar(d); updateRivals(d); updateSmoke(d); updateExhaust(d); updateParts(d); } return true; },
  hud: () => { const e = $('raceLine'); return e ? e.textContent : ''; },
  toastText: () => { const e = $('toast'); return e ? e.textContent : ''; }
};

function toast(t, ms = 2200) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

/* ---------------------------------------------------------------- warm-up */
/* The crash effects and the wide top view each paid a 400-900 ms stall the first time they were
   used, because that is when their particle systems, geometry uploads and shaders are built. Pay
   it here, behind the loading screen, instead of in the middle of a drive. */
function warmUp() {
  try {
    initParts();
    const pts = [PARTS.sparks, PARTS.deb, PARTS.smoke].map((p) => p && p.pts).filter(Boolean);
    const was = pts.map((p) => p.visible);
    pts.forEach((p) => { p.visible = true; });
    renderer.compile(scene, camera);
    pts.forEach((p, i) => { p.visible = was[i]; });
  } catch (e) { /* a warm-up that fails must never stop the game */ }
}

/* ---------------------------------------------------------- start / stop */
function phaseNow() { if (opt.time !== 'auto') return opt.time; const h = new Date().getHours(); return h >= 7 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'evening' : 'night'; }
async function startGame() {
  initAudio(); $('startBtn').disabled = true; $('startBtn').textContent = 'بنجهّز الشوارع...';
  const slowWarn = setTimeout(() => { if (state !== 'drive') loadingStep('الجهاز بطيء شوية... لسه بنجهّز المدينة', 40); }, 15000);
  try { if (!worldReady) { $('loading').classList.remove('off'); $('loading').classList.add('busy'); loadingStep('بنبني شوارع شبين الكوم من خريطة حقيقية...', 40); await new Promise((r) => setTimeout(r, 40)); await ensureWorld(); } } catch (e) { console.error(e); toast('حصلت مشكلة في تحميل الخريطة'); $('startBtn').disabled = false; $('startBtn').textContent = 'يلا نسوق'; $('loading').classList.remove('busy'); $('loading').classList.add('off'); return; }
  buildPlayer(); const ph = phaseNow(); const PH = world.setTime(ph);
  scene.environment = envOut[ph]; scene.fog.color.set(PH.fog); scene.fog.near = ph === 'day' ? 95 : 55; scene.fog.far = opt.weather === 'rain' ? 440 : (ph === 'day' ? 1300 : 980); renderer.toneMappingExposure = PH.exp;
  if (car) { car.userData.paint.envMapIntensity = ph === 'night' ? 1.45 : 0.8; car.userData.paint.needsUpdate = true; }
  world.setWet(opt.weather === 'rain'); rain.visible = opt.weather === 'rain'; if (rain.visible) scene.fog.color.lerp(new THREE.Color(0x707a86), 0.55);
  resetCar(false); P.fuel = cdef.tank; P.nitro = 1; P.odoAcc = 0; P.hp = 100; P.dead = false; P.driftT = 0; lastTok = save.tokens; updateDmgVisual(); camMode = opt.cam; applyCamMode();
  clearRace(); if (opt.mode === 'race') setupRace(); buildTraffic();
  if (!roadGraph) { try { $('loading').classList.add('busy'); loadingStep('بنحسب شوارع المدينة والوصلات...', 96);
  // let the browser actually paint the moving stripe before the long synchronous
  // build takes the thread: otherwise the class is set and never drawn.
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 120)));
  buildRoadGraph(); } catch (e) { roadGraph = null; } finally { $('loading').classList.remove('busy'); } }
  warmUp();
  hlL.intensity = hlR.intensity = ph === 'night' ? 520 : ph === 'evening' ? 120 : 0;
  car.userData.head.emissiveIntensity = ph === 'night' ? 2.2 : 0.4;
  $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); if (isTouch) $('touch').classList.remove('hidden');
  qLevel = qStartLevel(); qGraceT = performance.now(); qSlowRun = 0; qMsN = 0; qMsI = 0;
  clearTimeout(slowWarn); $('loading').classList.remove('busy'); $('loading').classList.add('off'); state = 'drive'; document.body.classList.add('driving'); qApply(); resize(); setPhoto(false); guardPush();
  $('tiltBtn').textContent = 'إمالة الموبايل: ' + (opt.tilt === '1' ? 'شغالة' : 'مقفولة'); setTilt(opt.tilt === '1');
  toast(opt.mode === 'race' ? 'سباق النقاط: روح لكل علامة دهبية بالترتيب' : 'جولة حرة في شبين الكوم', 2600);
  $('startBtn').disabled = false; $('startBtn').textContent = 'يلا نسوق'; radioSet(radio.st);
}
function toMenu() {
  state = 'menu'; document.body.classList.remove('driving'); setPhoto(false); document.body.classList.remove('cock'); persist(); renderDaily(); hornOn(false); if (eng) { eng.g.gain.value = 0; eng.wg.gain.value = 0; }
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); $('pause').classList.add('hidden'); $('menu').classList.remove('hidden');
  $('setup').classList.add('hidden'); $('garage').classList.remove('hidden'); browse = carIdx(save.sel); setShowCar(); refreshGarage(true); resize();
}
/* ---------------------------------------------------------- back button */
// Android back / browser back must close what is open, not throw the player
// out of the game. One history guard entry is pushed per drive session and per
// overlay; popstate consumes it and closes the topmost thing instead.
function guardPush() { try { history.pushState({ sg: 1 }, ''); } catch (e) {} }
function isVis(id) { const e = $(id); return !!e && !e.classList.contains('hidden'); }
addEventListener('popstate', () => {
  if (isVis('photo')) { $('photoExit').click(); guardPush(); return; }
  if (isVis('pause')) { $('resume').click(); guardPush(); return; }
  if (isVis('radioBox')) { $('radioClose').click(); guardPush(); return; }
  if (isVis('codeBox')) { $('codeClose').click(); guardPush(); return; }
  if (isVis('setup')) { $('setupBack').click(); guardPush(); return; }
  if (state === 'drive') { $('pauseBtn').click(); guardPush(); return; }
  // in the menu there is nothing to close: let the back go through
});
$('startBtn').onclick = startGame;
let radioPaused = 0;
$('pauseBtn').onclick = () => { if (state === 'drive') { setPhoto(false); document.body.classList.remove('cock'); state = 'pause'; $('pause').classList.remove('hidden'); hornOn(false); if (radio.st) { radioPaused = radio.st; radioSet(0); } if (eng) { eng.g.gain.value = 0; eng.wg.gain.value = 0; } } };
$('resume').onclick = () => { state = 'drive'; $('pause').classList.add('hidden'); if (radioPaused) { radioSet(radioPaused); radioPaused = 0; } };
$('reset').onclick = () => { resetCar(true); $('resume').click(); };
$('toMenu').onclick = toMenu;
let tiltOn = false;
async function setTilt(on) {
  tiltOn = on; if (!on) { inp.tilt = 0; return; }
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { tiltOn = false; return; } } } catch (e) {}
}
$('tiltBtn').onclick = () => { setTilt(!tiltOn).then(() => ($('tiltBtn').textContent = 'إمالة الموبايل: ' + (tiltOn ? 'شغالة' : 'مقفولة'))); };
addEventListener('deviceorientation', (e) => {
  if (!tiltOn) return; const a = (screen.orientation && screen.orientation.angle) || window.orientation || 0; let t = 0;
  if (a === 0) t = e.gamma; else if (a === 180) t = -e.gamma; else if (a === 90 || a === -270) t = -e.beta; else t = e.beta;
  inp.tilt = clamp((t || 0) / 28, -1, 1); if (Math.abs(inp.tilt) < 0.06) inp.tilt = 0;
});
function applyCamMode() {
  const cock = camMode === 'cockpit';
  document.body.classList.toggle('cock', cock && state === 'drive');
  if (car) { car.userData.body.visible = !cock; car.userData.interior.visible = false; car.userData.wheels.forEach((w) => (w.piv.visible = !cock)); }
  camera.near = cock ? 0.12 : 0.5; camera.updateProjectionMatrix();
}
$('camBtn').onclick = () => { camMode = camMode === 'chase' ? 'cockpit' : camMode === 'cockpit' ? 'top' : 'chase'; applyCamMode(); toast({ chase: 'كاميرا من ورا', cockpit: 'كاميرا جوه العربية', top: 'كاميرا من فوق' }[camMode], 1200); };
function setPhoto(on) {
  const want = !!on && state === 'drive';
  document.body.classList.toggle('photo', want);
  return want;
}
$('photoBtn').onclick = () => {
  if (state !== 'drive') return;
  const on = setPhoto(!document.body.classList.contains('photo'));
  toast(on ? 'وضع التصوير: رتّب الكادر وبعدين احفظ' : 'رجعت للعب', 1600);
};
$('photoSave').onclick = () => {
  try {
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a'); a.href = url; a.download = 'shebin-' + Date.now() + '.png'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    toast('الصورة اتحفظت في جهازك', 1800);
  } catch (e) { toast('مش قادر أحفظ الصورة', 1600); }
};
$('photoExit').onclick = () => { setPhoto(false); };
$('radioBtn').onclick = () => { initAudio(); renderRadio(); $('radioBox').classList.remove('hidden'); guardPush(); };
$('radioClose').onclick = () => $('radioBox').classList.add('hidden');
function renderRadio() {
  const names = ['الراديو مقفول', ...RADIO_NAMES];
  $('radioList').innerHTML = names.map((n, i) => `<button class="r-item${radio.st === i ? ' on' : ''}" data-i="${i}"><b>${i ? 'FM ' + (88 + i) : '—'}</b><span>${n}</span></button>`).join('');
  $('radioList').querySelectorAll('.r-item').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; radioSet(i); renderRadio(); toast(i ? '📻 ' + RADIO_NAMES[i - 1] : 'الراديو اتقفل', 1400); }));
}

/* controls */
const keymap = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'rev', KeyS: 'rev', KeyR: 'rev', Space: 'hand', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyH: 'horn', KeyB: 'brake' };
addEventListener('keydown', (e) => { const k = keymap[e.code]; if (k) { inp[k] = true; e.preventDefault(); } if (e.code === 'KeyC' && state === 'drive') $('camBtn').click(); if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'drive') $('pauseBtn').click(); else if (state === 'pause') $('resume').click(); } if (e.code === 'KeyM' && state === 'drive') $('radioBtn').click(); if (e.code === 'Backspace' && state === 'drive') resetCar(true); });
addEventListener('keyup', (e) => { const k = keymap[e.code]; if (k) inp[k] = false; });
const holdMap = { bL: 'l', bR: 'r', bGas: 'gas', bBrake: 'brake', bRev: 'rev', bN: 'nitro', bH: 'hand', bHorn: 'horn' };
for (const [id, k] of Object.entries(holdMap)) {
  const b = $(id); const held = new Set();
  const on = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} held.add(e.pointerId); inp[k] = true; b.classList.add('on'); if (navigator.vibrate && k !== 'l' && k !== 'r') navigator.vibrate(8); };
  const off = (e) => { held.delete(e.pointerId); if (held.size) return; inp[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { try { persist(); } catch (e) {} if (state === 'drive') $('pauseBtn').click(); } });
addEventListener('pagehide', () => { try { persist(); } catch (e) {} });
addEventListener('beforeunload', () => { try { persist(); } catch (e) {} });

/* -------------------------------------------------------------- damage */
const PARTS = { sparks: null, smoke: null, deb: null };
let smokeAcc = 0, lastTok = null;
function initParts() {
  if (PARTS.sparks) return;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cc = cv.getContext('2d'); const rg = cc.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.30, 'rgba(255,255,255,.9)'); rg.addColorStop(0.65, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  cc.fillStyle = rg; cc.fillRect(0, 0, 64, 64);
  const TEX = new THREE.CanvasTexture(cv); TEX.needsUpdate = true;
  const mk = (n, color, size, blend, opacity, map) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3));
    const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, blending: blend, sizeAttenuation: true, map: map || null, alphaTest: map ? 0.02 : 0 });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    return { pts, pos: g.attributes.position.array, vel: new Float32Array(n * 3), life: new Float32Array(n), n, i: 0 };
  };
  PARTS.sparks = mk(170, 0xffc247, 0.13, THREE.AdditiveBlending, 1, TEX);
  PARTS.deb = mk(70, 0x2e3238, 0.13, THREE.NormalBlending, 1, null);
  PARTS.smoke = mk(110, 0x7b7f86, 1.25, THREE.NormalBlending, 0.5, TEX);
}
function emit(sys, x, y, z, vx, vy, vz, life) {
  if (!sys) return; const i = sys.i; sys.i = (sys.i + 1) % sys.n; const k = i * 3;
  sys.pos[k] = x; sys.pos[k + 1] = y; sys.pos[k + 2] = z;
  sys.vel[k] = vx; sys.vel[k + 1] = vy; sys.vel[k + 2] = vz; sys.life[i] = life;
}
function updateParts(dt) {
  for (const key of ['sparks', 'deb', 'smoke']) {
    const s = PARTS[key]; if (!s) continue; let any = false;
    const drag = key === 'smoke' ? 0.7 : 0.25, grav = key === 'smoke' ? -0.8 : 9.8, bounce = key === 'smoke' ? 0 : 0.34;
    for (let i = 0; i < s.n; i++) {
      if (s.life[i] <= 0) continue; any = true;
      const k = i * 3; s.life[i] -= dt;
      s.vel[k + 1] -= grav * dt;
      const f = Math.exp(-drag * dt); s.vel[k] *= f; s.vel[k + 2] *= f;
      s.pos[k] += s.vel[k] * dt; s.pos[k + 1] += s.vel[k + 1] * dt; s.pos[k + 2] += s.vel[k + 2] * dt;
      if (bounce && s.pos[k + 1] < 0.06) { s.pos[k + 1] = 0.06; s.vel[k + 1] *= -bounce; s.vel[k] *= 0.6; s.vel[k + 2] *= 0.6; }
      if (s.life[i] <= 0) s.pos[k + 1] = -9999;
    }
    if (any) s.pts.geometry.attributes.position.needsUpdate = true;
  }
}
function impactFX(imp) {
  initParts();
  const nfx = Math.sin(P.h), nfz = Math.cos(P.h);
  const bx = P.x + nfx * cdef.len * 0.44, bz = P.z + nfz * cdef.len * 0.44;
  const k = clamp(imp / 5, 0.5, 2.4);
  const n1 = Math.round(22 * k);
  for (let i = 0; i < n1; i++) emit(PARTS.sparks, bx + (Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.55, bz + (Math.random() - 0.5) * 0.6,
    (Math.random() - 0.5) * 7 * k - nfx * imp * 0.22, 1 + Math.random() * 5 * k, (Math.random() - 0.5) * 7 * k - nfz * imp * 0.22, 0.3 + Math.random() * 0.55);
  if (imp > 6) { const n2 = Math.round(clamp(imp * 0.9, 3, 14)); for (let i = 0; i < n2; i++) emit(PARTS.deb, bx, 0.55 + Math.random() * 0.5, bz, (Math.random() - 0.5) * 5 * k, 1.6 + Math.random() * 4 * k, (Math.random() - 0.5) * 5 * k, 0.8 + Math.random() * 0.7); }
  for (let i = 0; i < 6; i++) emit(PARTS.smoke, bx, 0.7, bz, (Math.random() - 0.5) * 2, 1.2 + Math.random(), (Math.random() - 0.5) * 2, 0.9 + Math.random() * 0.6);
}
function updateDmgVisual() {
  if (!car || !car.userData.dents) return;
  const th = [70, 45, 22];
  car.userData.dents.forEach((d, i) => (d.visible = P.hp < th[i]));
}
function applyDamage(imp) {
  // Shebin's streets are narrow: at 2.4 per m/s one solid hit took half the car's health and
  // three bumps ended the run. 1.2 per m/s above a 14 km/h floor leaves room to clip a kerb or
  // a wall and keep driving, while a real crash at speed still hurts.
  if (imp < 4) return;
  const dmg = clamp((imp - 4) * 1.2, 0, 40);
  P.hp = Math.max(0, P.hp - dmg);
  impactFX(imp);
  updateDmgVisual();
  if (P.hp <= 0 && !P.dead) { P.dead = true; P.repairT = 5; toast('العربية باظت! هتتصلح لوحدها بعد لحظات', 3200); }
}
function repairCar() {
  P.hp = 100; P.dead = false; P.repairT = 0; updateDmgVisual();
  toast('العربية اتصلحت · يلا كمّل', 2200);
}
function updateSmoke(dt) {
  if (!car || !PARTS.smoke) return;
  const bad = P.hp < 55 || P.dead;
  if (!bad) { smokeAcc = 0; return; }
  smokeAcc += dt; const rate = P.hp < 25 || P.dead ? 0.06 : 0.14;
  if (smokeAcc < rate) return; smokeAcc = 0;
  const nfx = Math.sin(P.h), nfz = Math.cos(P.h);
  emit(PARTS.smoke, P.x + nfx * cdef.len * 0.42 + (Math.random() - 0.5) * 0.5, 0.85, P.z + nfz * cdef.len * 0.42 + (Math.random() - 0.5) * 0.5,
    (Math.random() - 0.5) * 0.7 + P.vx * 0.12, 1.1 + Math.random() * 0.9, (Math.random() - 0.5) * 0.7 + P.vz * 0.12, 1.2 + Math.random() * 0.9);
}

/* عادم: دخان خفيف من الشكمان عند الانطلاق والنيترو — بصري بس */
let exhaustN = 0, exhaustAcc = 0;
function updateExhaust(dt) {
  if (!car || !race || race.done || !race.go) return;
  initParts();
  if (Math.hypot(P.vx, P.vz) < 0.8) { exhaustAcc = 0; return; }
  const thr = (inp.gas ? 1 : 0) + (inp.nitro && P.nitro > 0.02 ? 1.6 : 0);
  if (thr <= 0) { exhaustAcc = 0; return; }
  exhaustAcc += dt * thr;
  if (exhaustAcc < 0.22) return;
  exhaustAcc = 0;
  const bx = -Math.sin(P.h), bz = -Math.cos(P.h);
  const rx = Math.cos(P.h), rz = -Math.sin(P.h);
  const side = (Math.random() < 0.5 ? -1 : 1) * cdef.wid * 0.26;
  emit(PARTS.smoke,
    P.x + bx * (cdef.len * 0.5 - 0.15) + rx * side, 0.3,
    P.z + bz * (cdef.len * 0.5 - 0.15) + rz * side,
    bx * (1.1 + Math.random()) + (Math.random() - 0.5) * 0.5,
    0.5 + Math.random() * 0.4,
    bz * (1.1 + Math.random()) + (Math.random() - 0.5) * 0.5,
    0.55 + Math.random() * 0.35);
  exhaustN++;
}

/* --------------------------------------------------------- daily task */
const DAILY_DEFS = [
  { k: 'dist', goal: 3, reward: 250, txt: 'امشي 3 كم النهاردة', fmt: (v) => v.toFixed(2) + ' / 3 كم' },
  { k: 'drift', goal: 6, reward: 250, txt: 'اعمل 6 دقتات دريفت', fmt: (v) => Math.min(6, Math.floor(v)) + ' / 6 دريفت' },
  { k: 'tok', goal: 200, reward: 200, txt: 'اجمع 200 توكن النهاردة', fmt: (v) => Math.min(200, Math.floor(v)) + ' / 200 توكن' },
];
function dayKey() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function dailyNow() {
  const dk = dayKey();
  if (!save.daily || save.daily.day !== dk) { save.daily = { day: dk, v: 0, done: false, def: dk % DAILY_DEFS.length }; persist(); }
  return { def: DAILY_DEFS[save.daily.def % DAILY_DEFS.length], st: save.daily };
}
function dailyAdd(k, amt) {
  if (!(amt > 0)) return;
  const { def, st } = dailyNow();
  if (st.done || def.k !== k) return;
  st.v += amt;
  if (st.v >= def.goal) {
    st.done = true; save.tokens += def.reward; persist();
    blip(1180, 0.22, 'triangle', 0.45); setTimeout(() => blip(1560, 0.3, 'triangle', 0.35), 160);
    toast('تحدي النهاردة خلص! +' + def.reward + ' توكن', 3400);
  }
  renderDaily();
}
function renderDaily() {
  const e = $('daily'); if (!e) return;
  const { def, st } = dailyNow();
  const pc = clamp(st.v / def.goal, 0, 1) * 100;
  e.className = 'daily' + (st.done ? ' done' : '');
  e.innerHTML = '<small>تحدي النهاردة</small><div class="d-row"><b>' + def.txt + '</b><span>' + (st.done ? 'خلص ✓' : '+' + def.reward + ' توكن') + '</span></div><div class="d-bar"><i style="width:' + pc.toFixed(1) + '%"></i></div><em>' + (st.done ? 'برافو، شوفك بكرة' : def.fmt(st.v)) + '</em>';
}

/* ------------------------------------------------------- cockpit view */
const ckEl = () => $('cock');
function shade(hex, f) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  if (!isFinite(n)) return '#3a3f47';
  return 'rgb(' + Math.round(((n >> 16) & 255) * f) + ',' + Math.round(((n >> 8) & 255) * f) + ',' + Math.round((n & 255) * f) + ')';
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function dial(c, x, y, r, frac, num, label, col) {
  const g = c.createRadialGradient(x, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#171b22'); g.addColorStop(1, '#05070a');
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(226,189,107,.5)'; c.lineWidth = Math.max(1.5, r * 0.045); c.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * (i / 10), big = i % 2 === 0;
    c.strokeStyle = (i / 10) <= frac + 0.001 ? col : 'rgba(255,255,255,.26)';
    c.lineWidth = big ? r * 0.075 : r * 0.035;
    c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.79, y + Math.sin(a) * r * 0.79); c.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); c.stroke();
  }
  const a = a0 + (a1 - a0) * clamp(frac, 0, 1);
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col;
  c.beginPath(); c.moveTo(-r * 0.14, -r * 0.04); c.lineTo(r * 0.80, -r * 0.014); c.lineTo(r * 0.80, r * 0.014); c.lineTo(-r * 0.14, r * 0.04); c.fill(); c.restore();
  c.beginPath(); c.arc(x, y, r * 0.085, 0, 7); c.fillStyle = '#e2bd6b'; c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (num !== null) { c.fillStyle = '#f6f7fb'; c.font = '800 ' + Math.round(r * 0.60) + 'px sans-serif'; c.fillText(num, x, y + r * 0.18); }
  c.fillStyle = '#a9adb8'; c.font = '600 ' + Math.round(r * 0.28) + 'px sans-serif'; c.fillText(label, x, y + r * 0.60);
}
function drawCockpit() {
  const cv = ckEl(); if (!cv) return;
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const top = H * 0.585, gold = '#e2bd6b', paintCol = colorOf(cdef.id) || '#7a828c';

  // roof header + rear-view mirror
  c.fillStyle = '#14171d';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H * 0.040); c.quadraticCurveTo(W * 0.5, H * 0.068, 0, H * 0.040); c.closePath(); c.fill();
  c.fillStyle = '#1b1f26'; c.fillRect(W * 0.489, H * 0.036, W * 0.022, H * 0.040);
  rr(c, W * 0.362, H * 0.070, W * 0.276, H * 0.056, 7); c.fillStyle = '#0d1015'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; c.stroke();
  const mg = c.createLinearGradient(0, H * 0.074, 0, H * 0.122); mg.addColorStop(0, '#3a4d61'); mg.addColorStop(1, '#141c25');
  rr(c, W * 0.371, H * 0.075, W * 0.258, H * 0.046, 5); c.fillStyle = mg; c.fill();

  // A-pillars
  for (const sd of [0, 1]) {
    c.save(); if (sd) { c.translate(W, 0); c.scale(-1, 1); }
    const gp = c.createLinearGradient(0, 0, W * 0.10, 0); gp.addColorStop(0, '#20252d'); gp.addColorStop(1, '#101318');
    c.fillStyle = gp;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W * 0.112, 0); c.bezierCurveTo(W * 0.078, top * 0.40, W * 0.058, top * 0.80, W * 0.066, top + 6); c.lineTo(0, top + 6); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(W * 0.112, 0); c.bezierCurveTo(W * 0.078, top * 0.40, W * 0.058, top * 0.80, W * 0.066, top + 6); c.stroke();
    c.restore();
  }
  // door cards + side mirrors
  for (const sd of [0, 1]) {
    c.save(); if (sd) { c.translate(W, 0); c.scale(-1, 1); }
    const dg = c.createLinearGradient(0, top, W * 0.13, top); dg.addColorStop(0, '#191d24'); dg.addColorStop(1, 'rgba(20,24,30,0)');
    c.fillStyle = dg; c.beginPath(); c.moveTo(0, top - H * 0.02); c.lineTo(W * 0.055, top + H * 0.01); c.lineTo(W * 0.13, H); c.lineTo(0, H); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(226,189,107,.20)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W * 0.012, top + H * 0.03); c.lineTo(W * 0.10, H); c.stroke();
    rr(c, -W * 0.028, top - H * 0.070, W * 0.098, H * 0.044, 8); c.fillStyle = shade(paintCol, 0.42); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.2; c.stroke();
    rr(c, -W * 0.014, top - H * 0.063, W * 0.070, H * 0.031, 5);
    const sg2 = c.createLinearGradient(0, top - H * 0.063, 0, top - H * 0.032); sg2.addColorStop(0, '#8ea6bb'); sg2.addColorStop(1, '#4a6076');
    c.fillStyle = sg2; c.fill();
    c.restore();
  }

  // bonnet edge seen through the glass
  c.fillStyle = shade(paintCol, 0.58);
  c.beginPath(); c.moveTo(W * 0.05, top + 3); c.quadraticCurveTo(W * 0.5, top - H * 0.050, W * 0.95, top + 3); c.lineTo(W * 0.95, top + 8); c.lineTo(W * 0.05, top + 8); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(W * 0.06, top + 2); c.quadraticCurveTo(W * 0.5, top - H * 0.048, W * 0.94, top + 2); c.stroke();

  // dash
  const gd = c.createLinearGradient(0, top, 0, H);
  gd.addColorStop(0, '#39404a'); gd.addColorStop(0.22, '#242930'); gd.addColorStop(1, '#0d1015');
  c.fillStyle = gd;
  c.beginPath(); c.moveTo(0, top + 12); c.quadraticCurveTo(W * 0.5, top - 4, W, top + 12); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(226,189,107,.18)'; c.lineWidth = 1; c.setLineDash([7, 7]);
  c.beginPath(); c.moveTo(0, top + 34); c.quadraticCurveTo(W * 0.5, top + 18, W, top + 34); c.stroke(); c.setLineDash([]);

  // binnacle hood + twin dials
  const by = top + H * 0.080, bw = W * 0.82, bh = H * 0.128, r = Math.min(W * 0.108, bh * 0.41);
  const gh = c.createLinearGradient(0, by - bh / 2, 0, by + bh / 2); gh.addColorStop(0, '#0a0d12'); gh.addColorStop(1, '#04060a');
  rr(c, W * 0.5 - bw / 2, by - bh / 2, bw, bh, 18); c.fillStyle = gh; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 1.2; c.stroke();
  const spd = Math.hypot(P.vx, P.vz) * 3.6, maxK = Math.ceil((cdef.top * 1.12) / 40) * 40;
  const gearF = clamp(Math.abs(P.vf) / (cdef.top / 3.6), 0, 1);
  dial(c, W * 0.5 - r * 1.22, by, r, spd / maxK, Math.round(spd), 'كم/س', gold);
  dial(c, W * 0.5 + r * 1.22, by, r, 0.10 + 0.90 * gearF, null, 'RPM', '#8fb8ff');

  // vents between binnacle and wheel
  const vy = by + bh / 2 + H * 0.016, vh = H * 0.030;
  for (const sd of [-1, 1]) {
    rr(c, W * 0.5 + sd * W * 0.20 - W * 0.085, vy, W * 0.17, vh, 6); c.fillStyle = '#0e1116'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1; c.stroke();
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(W * 0.5 + sd * W * 0.20 - W * 0.078, vy + (vh * i) / 4); c.lineTo(W * 0.5 + sd * W * 0.20 + W * 0.078, vy + (vh * i) / 4); c.stroke(); }
  }
  const gear = P.dead ? 'P' : (inp.rev && P.vf < 0.5) || P.vf < -0.5 ? 'R' : Math.abs(P.vf) < 0.5 && !inp.gas ? 'N' : 'D';
  c.fillStyle = gear === 'R' ? '#ff7a7a' : gold; c.font = '800 ' + Math.round(H * 0.020) + 'px sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(gear, W * 0.5, vy + vh / 2);

  // steering wheel: rim, spokes, hub, column
  const wcx = W * 0.5, wcy = H * 0.90, wr = W * 0.365, ang = -P.steer * 1.9;
  c.save(); c.translate(wcx, wcy);
  c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(0, 0, wr * 0.40, wr * 0.26, 0, 0, 7); c.fill();
  c.rotate(ang); c.scale(1, 0.62);
  c.strokeStyle = '#232932'; c.lineWidth = wr * 0.16; c.lineCap = 'round';
  for (const a of [Math.PI * 0.5, Math.PI * 1.17, Math.PI * 1.83]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * wr * 0.84, Math.sin(a) * wr * 0.84); c.stroke(); }
  c.lineWidth = wr * 0.21; c.strokeStyle = '#0e1116'; c.beginPath(); c.arc(0, 0, wr, 0, 7); c.stroke();
  c.lineWidth = wr * 0.135; c.strokeStyle = '#3a424e'; c.beginPath(); c.arc(0, 0, wr, 0, 7); c.stroke();
  c.lineWidth = wr * 0.05; c.strokeStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.arc(0, 0, wr * 1.03, Math.PI * 0.08, Math.PI * 0.92); c.stroke();
  c.lineWidth = wr * 0.03; c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(0, 0, wr * 0.915, 0, 7); c.stroke();
  c.restore();
  c.save(); c.translate(wcx, wcy); c.scale(1, 0.62);
  c.beginPath(); c.arc(0, 0, wr * 0.235, 0, 7); c.fillStyle = '#0b0e12'; c.fill();
  c.strokeStyle = 'rgba(226,189,107,.7)'; c.lineWidth = wr * 0.026; c.stroke();
  c.fillStyle = 'rgba(226,189,107,.9)'; c.font = '800 ' + Math.round(wr * 0.105) + 'px sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('شبين', 0, 0);
  c.restore();
}

/* ------------------------------------------------------------- physics */
function stepCar(dt) {
  if (P.boostT > 0) { P.boostT = Math.max(0, P.boostT - dt); if (P.boostT === 0) P.boostName = ''; }
  if (Math.hypot(P.vx, P.vz) > 8) P.energy = Math.max(0, P.energy - dt / 12);
  const boostOn = P.boostT > 0, lowE = P.energy < 20;
  const steerMul = (boostOn ? 1.14 : 1) * (lowE ? 0.82 : 1);
  const gripMul = (boostOn ? 1.10 : 1) * (lowE ? 0.95 : 1);
  const topMS = (cdef.top / 3.6) * (inp.nitro && P.nitro > 0.02 ? (cdef.nitroBoost || 1.22) : 1);
  const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = Math.cos(P.h), rz = -Math.sin(P.h);
  let vf = P.vx * fx + P.vz * fz, vl = P.vx * rx + P.vz * rz;
  const hasFuel = P.fuel > 0;
  const ri = world.roadAt(P.x, P.z); const off = ri.d > 1.3;
  const gas = inp.gas && hasFuel, nit = inp.nitro && P.nitro > 0.02 && gas && vf > 2;
  let a = 0;
  // a car pulls hardest in first and second: below ~40 km/h the engine gives half again as
  // much, fading to nothing by ~60 km/h, so a launch feels like a launch instead of a crawl.
  // 0-50 km/h on the family sedan: 4.0 s -> 3.0 s.
  const launch = 1 + 0.55 * clamp(1 - Math.max(0, vf) / 16.5, 0, 1);
  // the engine curve targets a virtual top 35% above the car's real one: with the fade ending
  // exactly at cdef.top the engine was at zero while drag was still 1.05 m/s^2 there, so no car
  // could reach its stated top speed. Now it pulls all the way to the cap.
  if (gas) a += cdef.accel * launch * (nit ? 1.9 : 1) * clamp(1 - Math.max(0, vf) / (topMS * 1.35), 0, 1) * (vf < 0 ? 1.8 : 1);
  if (inp.rev && hasFuel) { if (vf > 1.2) a -= 30 * (cdef.grip / 9); else a -= 5.5 * clamp(1 - (-vf) / 11, 0, 1); }
  // 32 m/s^2 is 3.2 g: from 100 km/h the car stopped in 0.86 s and 11.7 m, which reads as
  // hitting a wall, not braking. 9.5 gives 2.2 s and 31.6 m, close to a real car's 35-40 m
  // and still firm enough to be fun.
  if (inp.brake) { if (Math.abs(vf) > 0.3) a -= Math.sign(vf) * 9.5 * (cdef.grip / 9) * (cdef.brakeK || 1); }
  // the quadratic drag was strong enough that a car topped out around 114 km/h whatever its
  // spec said: the engine term fades to zero at cdef.top while drag is still 1.9 m/s^2 there.
  // 0.0004 lets the car actually reach its stated top speed.
  const drag = 0.35 + 0.0004 * vf * vf + (off ? 3.2 : 0); a -= Math.sign(vf) * drag;
  const vf0 = vf; vf += a * dt; if (vf > topMS) vf = topMS; if ((vf0 > 0 && vf < 0 && !inp.rev && !gas) || (vf0 < 0 && vf > 0 && !gas)) vf = 0;
  if (!gas && !inp.rev && !inp.brake && Math.abs(vf) < 0.4) vf = 0;
  if (off) { const cap = topMS * 0.55; if (vf > cap) vf -= (vf - cap) * Math.min(1, dt * 1.4); }
  // nitro bar
  if (nit) P.nitro = Math.max(0, P.nitro - dt * 0.28 / (cdef.nitroK || 1)); else P.nitro = Math.min(1, P.nitro + dt * (inp.nitro ? 0 : 0.06));
  // steering
  const sIn = clamp((inp.l ? -1 : 0) + (inp.r ? 1 : 0) + inp.tilt, -1, 1) * -1; // left = positive yaw
  const sp = Math.abs(vf), maxS = lerp(0.62, 0.15, clamp(sp / ((cdef.top / 3.6) * 0.9), 0, 1)) * (cdef.steer / 2.5) * steerMul;
  const tgt = sIn * maxS; P.steer = lerp(P.steer, tgt, 1 - Math.exp(-(Math.abs(tgt) > Math.abs(P.steer) ? 9 : 12) * dt));
  const wb = cdef.len * 0.62; let om = (vf / wb) * Math.tan(P.steer) * 1.05;
  if (inp.hand) om *= 1.35; om = clamp(om, -2.6, 2.6);
  P.h += om * dt; P.yawRate = om;
  // grip
  const gk = cdef.grip * (inp.hand ? 0.28 : 1.05) * (off ? 0.7 : 1) * (opt.weather === 'rain' ? 0.72 : 1) * gripMul;
  vl *= Math.exp(-gk * dt);
  if (inp.hand) vf *= Math.exp(-0.5 * dt);
  const nfx = Math.sin(P.h), nfz = Math.cos(P.h), nrx = Math.cos(P.h), nrz = -Math.sin(P.h);
  P.vx = nfx * vf + nrx * vl; P.vz = nfz * vf + nrz * vl;
  P.x += P.vx * dt; P.z += P.vz * dt;
  // collisions: buildings (3 circles)
  const rad = cdef.wid * 0.5 * 0.95; let hit = false;
  for (const off2 of [-cdef.len * 0.3, 0, cdef.len * 0.3]) {
    const cx = P.x + nfx * off2, cz = P.z + nfz * off2; const push = world.collideCircle(cx, cz, rad);
    if (push) { P.x += push.x; P.z += push.z; const pl = Math.hypot(push.x, push.z) || 1; const nx = push.x / pl, nz = push.z / pl; const vn = P.vx * nx + P.vz * nz; if (vn < 0) { const imp = -vn; P.vx -= 1.3 * vn * nx; P.vz -= 1.3 * vn * nz; P.vx *= 0.92; P.vz *= 0.92; if (imp > 3 && !hit) { hit = true; P.shake = Math.min(1, imp / 18); thump(Math.min(1, imp / 12)); applyDamage(imp); } } }
  }
  if (!isFinite(P.x) || !isFinite(P.z) || !isFinite(P.vx) || !isFinite(P.vz)) { P.x = 0; P.z = 0; P.vx = 0; P.vz = 0; P.vf = 0; P.h = 0; }
  // collisions: lamp posts and sign poles are solid
  if (world.lampGrid) {
    const lgx = Math.floor(P.x / 24), lgz = Math.floor(P.z / 24);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = world.lampGrid.get((lgx + i) * 100003 + (lgz + j)); if (!l) continue;
      for (const k of l) {
        const it = world.lampItems[k]; const dx = P.x - it.x, dz = P.z - it.z; const d = Math.hypot(dx, dz);
        const rr = rad + 0.3;
        if (d < rr && d > 1e-4) {
          const nx2 = dx / d, nz2 = dz / d; P.x += nx2 * (rr - d); P.z += nz2 * (rr - d);
          const vn = P.vx * nx2 + P.vz * nz2;
          if (vn < 0) { const imp = -vn; P.vx -= 1.5 * vn * nx2; P.vz -= 1.5 * vn * nz2; P.vx *= 0.86; P.vz *= 0.86; if (imp > 2.5) { P.shake = Math.min(1, imp / 16); thump(Math.min(1, imp / 10)); applyDamage(imp); } }
        }
      }
    }
  }
  for (const t of traffic) {
    if (!t.p || !t.m.visible) continue; const dx = P.x - t.m.position.x, dz = P.z - t.m.position.z; const dd = Math.hypot(dx, dz); const lim = cdef.len * 0.5 + t.def.len * 0.5 + 0.3; if (dd > lim + 1) continue;
    // approximate each as capsule via 3 circles
    const tfx = Math.sin(t.m.rotation.y), tfz = Math.cos(t.m.rotation.y);
    for (const o1 of [-cdef.len * 0.3, 0, cdef.len * 0.3]) for (const o2 of [-t.def.len * 0.3, 0, t.def.len * 0.3]) {
      const ax = P.x + nfx * o1, az = P.z + nfz * o1, bx = t.m.position.x + tfx * o2, bz = t.m.position.z + tfz * o2; const ddx = ax - bx, ddz = az - bz; const d = Math.hypot(ddx, ddz); const rr = rad + t.def.wid * 0.47;
      if (d < rr && d > 1e-4) { const pen = rr - d, nx = ddx / d, nz = ddz / d; P.x += nx * pen * 0.7; P.z += nz * pen * 0.7; t.d += 0; const rv = P.vx * nx + P.vz * nz - t.v * (tfx * nx + tfz * nz); if (rv < 0) { P.vx -= 1.1 * rv * nx; P.vz -= 1.1 * rv * nz; if (-rv > 3) { P.shake = Math.min(1, -rv / 16); thump(Math.min(1, -rv / 10)); applyDamage(-rv * 0.8); } } t.v = Math.max(0, t.v - 4); }
    }
  }
  // fuel + tokens + odometer
  const spd = Math.hypot(P.vx, P.vz);
  P.fuel = Math.max(0, P.fuel - dt * cdef.burn * (0.012 + (gas ? 0.03 : 0) + spd * 0.0009)); if (nit) P.fuel = Math.max(0, P.fuel - dt * 0.05);
  P.odoAcc += spd * dt; if (P.odoAcc > 50) { const n = Math.floor(P.odoAcc / 50); P.odoAcc -= n * 50; save.tokens += n; save.odo += 0.05 * n; persist(); }
  P.vf = vf; P.vl = vl;
  // damage: drift counting + repair timer
  if (Math.abs(vl) > 3.2 && spd > 8) { P.driftT = (P.driftT || 0) + dt; if (P.driftT > 0.55) { P.driftT = -1.2; dailyAdd('drift', 1); } } else if ((P.driftT || 0) > 0) { P.driftT = Math.max(0, P.driftT - dt * 2); }
  if (P.dead) { P.repairT -= dt; if (P.repairT <= 0) repairCar(); }
  dailyAdd('dist', spd * dt / 1000);
  // visual body motion
  const longA = (vf - vf0) / dt; P.pitch = lerp(P.pitch, clamp(-longA * 0.0035, -0.05, 0.05), 1 - Math.exp(-6 * dt));
  const rollLim = cdef.lean ? 0.42 : 0.09; P.roll = lerp(P.roll, clamp((-(om * vf) * 0.0042 - vl * 0.004) * (cdef.lean ? 3.4 : 1), -rollLim, rollLim), 1 - Math.exp(-6 * dt));
  P.bump = (off ? 0.02 : 0.004) * Math.sin(timeNow * 40) * Math.min(1, spd / 10);
  // skid
  if (skid && (Math.abs(vl) > 3.2 || (inp.hand && spd > 6) || (inp.brake && spd > 14) || (inp.rev && vf > 10))) {
    skidT += dt; if (skidT > 0.04) { skidT = 0; const m = new THREE.Matrix4(); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(P.vx, P.vz)); for (const s of [-1, 1]) { const px = P.x + nfx * -cdef.len * 0.31 + nrx * s * (cdef.wid * 0.5 - 0.15), pz = P.z + nfz * -cdef.len * 0.31 + nrz * s * (cdef.wid * 0.5 - 0.15); m.compose(new THREE.Vector3(px, 0.13, pz), q, new THREE.Vector3(1, 1, 1)); skid.setMatrixAt(skidI, m); skidI = (skidI + 1) % 700; } skid.instanceMatrix.needsUpdate = true; }
  }
}
let skidT = 0;

function updateCarVisual(dt) {
  car.position.set(P.x, P.bump, P.z); car.rotation.set(P.pitch, P.h, P.roll, 'YXZ');
  const ud = car.userData;
  for (const w of ud.wheels) { w.spin.rotation.x += (P.vf * dt) / ud.wheelR; if (w.front) w.piv.rotation.y = -P.steer * 0.95; }
  ud.steerWheel.rotation.z = -P.steer * 3.2;
  if (ud.needles) {
    const kmh2 = Math.hypot(P.vx, P.vz) * 3.6, f1 = clamp(kmh2 / (cdef.top * 1.1), 0, 1);
    const gearF = clamp(Math.abs(P.vf) / (cdef.top / 3.6), 0, 1);
    ud.needles[0].rotation.z = (-135 + 270 * f1) * Math.PI / 180;
    ud.needles[1].rotation.z = (-135 + 270 * (0.12 + 0.88 * gearF)) * Math.PI / 180;
  }
  const braking = inp.brake || (inp.rev && P.vf > 1.2); ud.tail.emissiveIntensity = braking ? 3.2 : (world.P.night > 0.3 ? 1.1 : 0.5); ud.rev.emissiveIntensity = (inp.rev && P.vf < 0.5) ? 2.5 : 0;
  if (ud.glows) { const night = (world.P && world.P.night) || 0; for (const sp of ud.glows) { const front = sp.userData.front; sp.material.opacity = front ? 0.18 + 0.62 * night : (braking ? 0.85 : 0.22 + 0.5 * night); sp.scale.setScalar(front ? 1.3 + night * 0.9 : (braking ? 1.7 : 1.1)); } }
}

/* --------------------------------------------------------------- camera */
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
function updateCamera(dt) {
  const spdF = clamp(Math.hypot(P.vx, P.vz) / (cdef.top / 3.6), 0, 1.2); const nit = inp.nitro && P.nitro > 0.02 && inp.gas;
  const fov = 62 + spdF * 15 + (nit ? 8 : 0); camera.fov = lerp(camera.fov, camMode === 'top' ? 55 : camMode === 'cockpit' ? 66 : fov, 1 - Math.exp(-5 * dt)); camera.updateProjectionMatrix();
  const shake = P.shake * (Math.random() - 0.5) * 0.5; P.shake = Math.max(0, P.shake - dt * 2.2);
  if (camMode === 'free') { return; }
  if (camMode === 'cockpit') {
    tmpV.set(0, (car.userData.roofY || 1.4) - 0.28, cdef.len * 0.02); car.localToWorld(tmpV); camera.position.copy(tmpV); camera.quaternion.copy(car.quaternion); camera.rotateX(0.205 + shake * 0.2); camera.rotateY(Math.PI + (-P.steer * 0.22)); camera.up.set(0, 1, 0);
    // camera looks down -z in its own frame; car faces +z, so we turned by PI above
  } else if (camMode === 'top') {
    const fx = Math.sin(camH), fz = Math.cos(camH); let dh = P.h - camH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); camH += dh * (1 - Math.exp(-3 * dt));
    camera.up.set(fx, 0, fz); camera.position.set(P.x - fx * 6, 48 + spdF * 22, P.z - fz * 6); camera.lookAt(P.x + fx * 4, 0, P.z + fz * 4);
  } else {
    let dh = P.h - camH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); camH += dh * (1 - Math.exp(-(3.6 + spdF * 2) * dt));
    let dist = (cdef.len * 0.5 + 6.4 + spdF * 2.2) * (camera.aspect < 0.8 ? 1.06 : 1); const hgt = 1.95 + car.userData.roofY * 0.34;
    const fx = Math.sin(camH), fz = Math.cos(camH);
    // rear three-quarter: offset sideways so the car's side and wheels read, not just its back panel
    const side = 0.20 * dist, ox = -fz * side, oz = fx * side;
    if (world) { for (const f of [1, 0.82, 0.64, 0.48, 0.34]) { if (!world.collideCircle(P.x - fx * dist * f + ox, P.z - fz * dist * f + oz, 1.1)) { dist *= f; break; } } }
    camera.up.set(0, 1, 0); camera.position.set(P.x - fx * dist + ox + shake, hgt + shake * 0.6, P.z - fz * dist + oz);
    const sx = Math.sin(P.h), sz = Math.cos(P.h); camera.lookAt(P.x + sx * 5.5, 1.15 + car.userData.roofY * 0.16, P.z + sz * 5.5);
  }
}

/* ------------------------------------------------------------- HUD draw */
const gctx = $('gauge').getContext('2d'), mctx = $('mini').getContext('2d');
function drawSpeedChip() {
  const c = gctx; c.clearRect(0, 0, 320, 320);
  const kmh = Math.hypot(P.vx, P.vz) * 3.6;
  const gear = (inp.rev && P.vf < 0.5) || P.vf < -0.5 ? 'R' : Math.abs(P.vf) < 0.5 && !inp.gas ? 'N' : 'D';
  const x = 46, y = 238, w = 228, h = 72;
  c.fillStyle = 'rgba(6,9,15,.72)'; c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, 18); else c.rect(x, y, w, h);
  c.fill(); c.strokeStyle = 'rgba(226,189,107,.55)'; c.lineWidth = 2; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.font = '800 38px sans-serif'; c.fillText(Math.round(kmh), 128, y + 28);
  c.fillStyle = '#a9adb8'; c.font = '600 13px sans-serif'; c.fillText('كم/س', 128, y + 52);
  c.fillStyle = gear === 'R' ? '#ff7a7a' : '#ffe08a'; c.font = '800 28px sans-serif'; c.fillText(gear, 218, y + 34);
  const bar = (bx, by, bw, v, col) => { c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(bx, by, bw, 5); c.fillStyle = col; c.fillRect(bx, by, bw * clamp(v, 0, 1), 5); };
  const fr = P.fuel / cdef.tank;
  bar(62, y + 60, 120, fr, fr < 0.15 ? '#ff5a4a' : '#6ee7a0'); bar(192, y + 60, 60, P.nitro, '#5fb2ff');
}
function drawGauge() {
  if (camMode !== 'cockpit') { drawSpeedChip(); return; }
  const c = gctx, W = 320, cx = 160, cy = 160; c.clearRect(0, 0, W, W);
  const kmh = Math.hypot(P.vx, P.vz) * 3.6, maxK = Math.ceil((cdef.top * 1.12) / 40) * 40;
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  const g = c.createRadialGradient(cx, cy, 30, cx, cy, 150); g.addColorStop(0, 'rgba(10,13,22,.88)'); g.addColorStop(1, 'rgba(4,6,10,.92)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 150, 0, 7); c.fill();
  c.lineWidth = 4; c.strokeStyle = '#e2bd6b'; c.beginPath(); c.arc(cx, cy, 147, 0, 7); c.stroke();
  c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(cx, cy, 124, a0, a1); c.stroke();
  const f = clamp(kmh / maxK, 0, 1); const grad = c.createLinearGradient(0, 300, 320, 0); grad.addColorStop(0, '#c99a3c'); grad.addColorStop(1, '#fff0c0');
  c.strokeStyle = (inp.nitro && P.nitro > 0.02 && inp.gas) ? '#5fb2ff' : grad; c.beginPath(); c.arc(cx, cy, 124, a0, a0 + (a1 - a0) * f); c.stroke();
  c.fillStyle = '#d6d9e0'; c.font = '600 17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let v = 0; v <= maxK; v += 20) { const a = a0 + (a1 - a0) * (v / maxK); const major = v % 40 === 0; c.strokeStyle = major ? '#e2bd6b' : 'rgba(255,255,255,.35)'; c.lineWidth = major ? 3 : 1.5; c.beginPath(); c.moveTo(cx + Math.cos(a) * (major ? 106 : 112), cy + Math.sin(a) * (major ? 106 : 112)); c.lineTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118); c.stroke(); if (v % 80 === 0) c.fillText(v, cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); }
  const na = a0 + (a1 - a0) * f; c.save(); c.translate(cx, cy); c.rotate(na); c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(-14, -2.5); c.lineTo(112, -1); c.lineTo(112, 1); c.lineTo(-14, 2.5); c.fill(); c.restore();
  c.fillStyle = '#10131c'; c.beginPath(); c.arc(cx, cy, 52, 0, 7); c.fill(); c.strokeStyle = '#e2bd6b'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#fff'; c.font = '800 44px sans-serif'; c.fillText(Math.round(kmh), cx, cy - 6); c.font = '600 13px sans-serif'; c.fillStyle = '#a9adb8'; c.fillText('كم/س', cx, cy + 22);
  const gear = (inp.rev && P.vf < 0.5) || P.vf < -0.5 ? 'R' : Math.abs(P.vf) < 0.5 && !inp.gas ? 'N' : 'D'; c.font = '800 22px sans-serif'; c.fillStyle = gear === 'R' ? '#ff7a7a' : '#ffe08a'; c.fillText(gear, cx, cy + 48);
  // fuel & nitro bars
  const bar = (x, y, w, h, v, col) => { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(v, 0, 1), h); };
  const fr = P.fuel / cdef.tank; bar(100, 262, 120, 7, fr, fr < 0.15 ? '#ff5a4a' : '#6ee7a0'); bar(100, 276, 120, 7, P.nitro, '#5fb2ff');
  const er = P.energy / 100; if (er < 0.35) bar(100, 290, 120, 7, er, er < 0.15 ? '#ff5a4a' : '#ffd166');
  if (P.boostT > 0) { c.textAlign = 'center'; c.font = '800 12px sans-serif'; c.fillStyle = '#ffd166'; c.fillText((P.boostName || 'نشاط') + ' ' + Math.ceil(P.boostT) + 'ث', cx, cy - 64); }
  c.font = '600 11px sans-serif'; c.fillStyle = '#a9adb8'; c.textAlign = 'right'; c.fillText('بنزين', 94, 266); c.fillText('نيترو', 94, 280); c.textAlign = 'center';
}
let miniByCls = null, miniByClsWorld = null;
function drawMini() {
  // the roads do not change between frames, so bucket them by class once: the loop below used to
  // scan every poly four times (once per pass) and skip 3/4 of them each time.
  if (miniByClsWorld !== world) { miniByClsWorld = world; miniByCls = [[], [], [], []]; for (const p of world.polys) { if (p.cls >= 0 && p.cls < 4) miniByCls[p.cls].push(p); } }
  const c = mctx, W = 220, cx = 110, cy = 110, R = 110, sc = 0.42; c.clearRect(0, 0, W, W);
  c.save(); c.beginPath(); c.arc(cx, cy, R - 1, 0, 7); c.clip(); c.fillStyle = 'rgba(12,16,24,.92)'; c.fillRect(0, 0, W, W);
  const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = Math.cos(P.h), rz = -Math.sin(P.h); const lim = R / sc + 30;
  const tp = (x, z) => { const dx = x - P.x, dz = z - P.z; return [cx + (dx * rx + dz * rz) * sc, cy - (dx * fx + dz * fz) * sc]; };
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const pass of [3, 2, 1, 0]) {
    c.strokeStyle = ['#e8d9a8', '#cfc6a8', '#8b909c', '#5d6270'][pass]; c.lineWidth = [5, 3.6, 2.4, 1.6][pass]; c.beginPath();
    for (const p of miniByCls[pass]) {
      const b = p.bb; if (b[0] > P.x + lim || b[2] < P.x - lim || b[1] > P.z + lim || b[3] < P.z - lim) continue;
      for (let i = 0; i < p.xz.length; i += 2) { const [sx, sy] = tp(p.xz[i], p.xz[i + 1]); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }
    } c.stroke();
  }
  // the open run: one clear kilometre of road, drawn in gold so it can be found on the map
  if (world.openRun) {
    const r = world.openRun;
    const a2 = tp(r.x0, r.z0), b2 = tp(r.x1, r.z1);
    c.save(); c.strokeStyle = 'rgba(255,210,58,.95)'; c.lineWidth = 3.6; c.setLineDash([6, 4]); c.lineCap = 'butt';
    c.beginPath(); c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.stroke(); c.restore();
  }
  const nsM = nearestStation(); const lowM = P.fuel / cdef.tank < 0.3;
  for (const st of world.stations) {
    let [sx, sy] = tp(st.x, st.z); const dx0 = sx - cx, dy0 = sy - cy, dd0 = Math.hypot(dx0, dy0), inside = dd0 < R - 11;
    if (!inside) { if (dd0 < 1e-4) continue; sx = cx + (dx0 / dd0) * (R - 11); sy = cy + (dy0 / dd0) * (R - 11); }
    c.beginPath(); c.arc(sx, sy, inside ? 6 : 4.4, 0, 7); c.fillStyle = inside ? '#ffd23a' : 'rgba(255,210,58,.5)'; c.fill();
    c.lineWidth = inside ? 2 : 1.2; c.strokeStyle = '#241a06'; c.stroke();
    if (inside) { c.fillStyle = '#241a06'; c.fillRect(sx - 1.2, sy - 3.4, 2.4, 4.2); c.fillRect(sx - 3.2, sy - 1.2, 6.4, 1.6); }
  }
  if (lowM && nsM.s) { const [ax, ay] = tp(nsM.s.x, nsM.s.z); c.save(); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(255,210,58,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); const ddx = ax - cx, ddy = ay - cy, dl = Math.hypot(ddx, ddy) || 1, cl = Math.min(dl, R - 11); c.lineTo(cx + ddx / dl * cl, cy + ddy / dl * cl); c.stroke(); c.restore(); }
  if (waypoint && routePath && routePath.length > 1) { c.beginPath(); for (let i = 0; i < routePath.length; i++) { const [qx, qy] = tp(routePath[i].x, routePath[i].z); i ? c.lineTo(qx, qy) : c.moveTo(qx, qy); } c.strokeStyle = 'rgba(95,178,255,.85)'; c.lineWidth = 2.6; c.stroke(); }
  else if (waypoint) { let [wx3, wy3] = tp(waypoint.x, waypoint.z); const dx3 = wx3 - cx, dy3 = wy3 - cy, d3 = Math.hypot(dx3, dy3) || 1; const cl3 = Math.min(d3, R - 11); c.save(); c.setLineDash([4, 4]); c.strokeStyle = 'rgba(95,178,255,.8)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + dx3 / d3 * cl3, cy + dy3 / d3 * cl3); c.stroke(); c.restore(); }
  if (waypoint) { let [wx2, wy2] = tp(waypoint.x, waypoint.z); const dxw = wx2 - cx, dyw = wy2 - cy, dw = Math.hypot(dxw, dyw); if (dw > R - 12) { wx2 = cx + (dxw / dw) * (R - 12); wy2 = cy + (dyw / dw) * (R - 12); } c.fillStyle = '#ff5a4a'; c.beginPath(); c.moveTo(wx2, wy2 - 6); c.lineTo(wx2 + 5, wy2 + 4); c.lineTo(wx2 - 5, wy2 + 4); c.closePath(); c.fill(); }
  if (race && !race.done) { const t = race.pts[race.i]; let [sx, sy] = tp(t[0], t[1]); const dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy); if (d > R - 12) { sx = cx + (dx / d) * (R - 12); sy = cy + (dy / d) * (R - 12); } c.fillStyle = '#ffc83a'; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill(); }
  if (race && race.rivals) for (const r of race.rivals) { if (r.done) continue; let [sx, sy] = tp(r.x, r.z); const dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy); if (d > R - 10) { sx = cx + (dx / d) * (R - 10); sy = cy + (dy / d) * (R - 10); } c.fillStyle = r.color || '#7ad0ff'; c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 1.4; c.beginPath(); c.arc(sx, sy, 5, 0, 7); c.fill(); c.stroke(); }
  for (const t of traffic) { if (!t.p) continue; const [sx, sy] = tp(t.m.position.x, t.m.position.z); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(sx - 1.5, sy - 1.5, 3, 3); }
  c.restore(); c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(cx, cy - 9); c.lineTo(cx + 6, cy + 7); c.lineTo(cx, cy + 3); c.lineTo(cx - 6, cy + 7); c.closePath(); c.fill();
}

let streetT = 0, lastStreet = '';
function updateHud(dt) {
  streetT -= dt; if (streetT <= 0) {
    streetT = 0.3; const ri = world.roadAt(P.x, P.z); let nm = 'خارج الطريق'; if (ri.seg && ri.d < 12) { nm = world.names[ri.seg.nm] || ['طريق رئيسي', 'شارع', 'شارع فرعي', 'حارة'][ri.seg.cls]; }
    if (nm !== lastStreet) { lastStreet = nm; $('street').textContent = nm; }
    $('tokHud').textContent = Math.floor(save.tokens);
    if (lastTok !== null && save.tokens > lastTok) dailyAdd('tok', save.tokens - lastTok); lastTok = save.tokens;
    const hpf = $('hpFill'); if (hpf) { hpf.style.width = clamp(P.hp, 0, 100) + '%'; hpf.className = P.hp > 60 ? '' : P.hp > 30 ? 'warn' : 'bad'; }
    // fuel station
    for (const s of world.stations) { if (Math.hypot(P.x - s.x, P.z - s.z) < 11 && Math.hypot(P.vx, P.vz) < 4) { if (P.fuel < cdef.tank - 1) { const need = cdef.tank - P.fuel; const cost = Math.ceil(need * 0.5); if (save.tokens >= cost) { save.tokens -= cost; P.fuel = cdef.tank; persist(); toast('اتملّى البنزين · ' + cost + ' توكن'); } else if (P.fuel < 1) { P.fuel = 8; toast('محطة: بنزين طوارئ ببلاش'); } } } }
    if (P.fuel <= 0 && Math.hypot(P.vx, P.vz) < 1) { if (!(P._warned > 0)) { toast('البنزين خلص! ارجع للقائمة وابدأ من جديد، والتانك يتملّي لوحده', 4200); P._warned = 8; } } P._warned = Math.max(0, (P._warned || 0) - 0.3);
  }
  if (race) {
    if (!race.done) {
      race.time = (performance.now() - race.t0) / 1000; const tg = race.pts[race.i]; const d = Math.hypot(P.x - tg[0], P.z - tg[1]);
      const rank = raceProgress();
      const myPlace = rank.findIndex((x) => x.me) + 1;
      const rl = $('raceLine');
      if (rl) { rl.classList.remove('hidden'); const ch = save.champ || { race: 0, pts: 0 };
        rl.textContent = `المركز ${myPlace}/${rank.length} · ${race.i + 1}/${race.pts.length} · ${Math.floor(race.time / 60)}:${String(Math.floor(race.time % 60)).padStart(2, '0')} · ${Math.round(d)}م` + (ch.race || ch.pts ? ` · البطولة ${ch.race + 1}/3 · ${ch.pts}ن` : ''); }
      $('info').textContent = '';
      if (d < 14) { race.i++; save.tokens += 40; blip(1040, 0.2, 'triangle', 0.4); if (race.i >= race.pts.length) { race.done = true; const myPlace = raceProgress().findIndex((x) => x.me) + 1;
        /* ---------- البطولة: ٣ سباقات بنقاط ---------- */
        if (!save.champ || typeof save.champ.race !== 'number') save.champ = { race: 0, pts: 0 };
        const CH_RACES = 3, CH_PTS = [0, 5, 3, 2, 1];
        const ptsWord = (n) => n === 1 ? 'نقطة' : n === 2 ? 'نقطتان' : n <= 10 ? 'نقاط' : 'نقطة';
        save.champ.race += 1;
        save.champ.pts += CH_PTS[Math.min(myPlace, CH_PTS.length - 1)] || 0;
        if (save.champ.race >= CH_RACES) {
          const bonus = save.champ.pts >= 12 ? 800 : save.champ.pts >= 8 ? 400 : 150;
          save.tokens += bonus;
          toast(`خلصت البطولة · ${save.champ.pts} ${ptsWord(save.champ.pts)} · مكافأة ${bonus} توكن`, 4200);
          save.champ = { race: 0, pts: 0 };
        } else {
          toast(`البطولة: سباق ${save.champ.race}/${CH_RACES} · ${save.champ.pts} ${ptsWord(save.champ.pts)}`, 3400);
        }
        persist(); const prize = myPlace === 1 ? 300 : myPlace === 2 ? 160 : 80; save.tokens += prize; toast(myPlace === 1 ? 'جيت الأول! 🥇' : myPlace === 2 ? 'التاني — قريب أوي' : 'المركز ' + myPlace, 3200);
        const bt = race.time, prevBest = save.bestRace || 0;
        if (!prevBest || bt < prevBest) { save.bestRace = bt; persist(); toast('أسرع لفة لحد دلوقتي!', 2600); }
        else { toast('أفضل وقت عندك ' + Math.floor(prevBest / 60) + ':' + String(Math.floor(prevBest % 60)).padStart(2, '0'), 2600); } toast(`خلصت السباق في ${Math.floor(race.time / 60)}:${String(Math.floor(race.time % 60)).padStart(2, '0')} · +${40 * race.pts.length + prize} توكن`, 4000); $('info').textContent = 'خلصت السباق!'; race.meshes.forEach((m) => (m.visible = false)); $('arrow').classList.add('hidden'); } else { race.meshes.forEach((m, i) => (m.visible = Math.floor(i / 2) === race.i)); toast('تمام! +40 توكن'); } }
      if (!race.done) { const dx = tg[0] - P.x, dz = tg[1] - P.z; const ang = Math.atan2(dx, dz) - P.h; const ar = $('arrow'); ar.classList.remove('hidden'); ar.textContent = '▲'; ar.style.transform = `rotate(${(-ang * 180) / Math.PI}deg)`; }
    }
  } else { $('info').textContent = ''; $('arrow').classList.add('hidden'); const rl0 = $('raceLine'); if (rl0) rl0.classList.add('hidden'); }
}

/* ------------------------------------------------------------ audio loop */
function updateAudio() {
  if (!AC || !eng) return; const spd = Math.hypot(P.vx, P.vz); const gearRatio = [0, 9, 15, 23, 34, 48, 64, 90]; let g = 1; while (g < 7 && spd > gearRatio[g + 1] * (cdef.top / 150) * 0.55) g++;
  const lo = gearRatio[g] * (cdef.top / 150) * 0.55, hi = gearRatio[g + 1] * (cdef.top / 150) * 0.55; const rpm = clamp((spd - lo) / ((hi - lo) || 1), 0, 1);
  const base = 48 + rpm * 70 + (inp.gas ? 22 : 0) + (g - 1) * 3; const t = AC.currentTime;
  eng.o1.frequency.setTargetAtTime(base, t, 0.06); eng.o2.frequency.setTargetAtTime(base * 0.5, t, 0.06); eng.f.frequency.setTargetAtTime(300 + rpm * 700 + (inp.gas ? 500 : 0), t, 0.08);
  eng.g.gain.setTargetAtTime(P.fuel > 0 ? 0.07 + (inp.gas ? 0.07 : 0) + rpm * 0.03 : 0, t, 0.08); eng.wg.gain.setTargetAtTime(clamp(spd / cdef.top, 0, 1) * 0.28, t, 0.1); eng.wf.frequency.setTargetAtTime(500 + spd * 18, t, 0.1);
}

/* ------------------------------------------------------------ main loop */
let gaugeT = 0, last = performance.now(), hudT = 0, miniT = 0, saveT = 0, frames = 0, fps = 0, fpsT = 0, autoQ = 0;
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); showCam.aspect = w / h;
  const land = w > h; showViewX = land ? w * 0.2 : 0; showViewY = land ? 0 : h * 0.17;
  showCam.setViewOffset(w, h, showViewX, showViewY, w, h); showCam.updateProjectionMatrix();
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
/* --------------------------------------------------- adaptive quality */
// Frame rate is measured against the wall clock. The dt cap stays at 0.05 s so a
// slow device gets fewer, larger steps only down to 20 fps - never a step big
// enough to push the car through geometry. Quality is what moves instead.
// the crowd is one instanced draw call with no shadow pass, so it is never cut: an
// empty pavement is exactly what made the town feel dead on a weak phone
// Sacrifice order, cheapest loss first. This ordering is the whole point: the thing the
// player judges the graphics by is the LAST knob, not the first.
//   1. particles (smoke, sparks, debris)  - nobody misses them mid-race
//   2. far building ring 1300 -> 850      - not visible from the driving camera
//   3. shadow map 2048 -> 1024            - half the shadow cost for half the crispness
//   4. shadows off entirely               - changes the look, but far less than blur does
//   5. pixel ratio 1.0 -> 0.9             - only after all of the above, and never lower
// Pixel ratio used to drop to 0.6 (36% of the pixels, 2.78x less detail everywhere at
// once) and that is exactly what made the game read as "old" on a mid-range phone.
const Q_PR = [1.0, 1.0, 1.0, 1.0, 1.0, 0.9],
  // Q_PEDS is deliberately 9999 at every level: the crowd is one instanced draw call and
  // an empty pavement is what made the town feel dead, so the count is never cut. This
  // knob does nothing today - keep it that way, or wire a real reduction before trusting it.
  Q_PEDS = [9999, 9999, 9999, 9999, 9999, 9999],
  Q_RING = [1e9, 1e9, 850, 850, 850, 850],
  Q_PART = [1, 0, 0, 0, 0, 0],
  Q_SMAP = [1, 1, 1, 0, 0, 0],
  Q_SHADOW = [1, 1, 1, 1, 0, 0];
const Q_TOP = Q_PR.length - 1;   // the pixel-ratio step, the emergency floor
/* absolute pixel ratios per level, not a fraction of the base: a phone capped at 1.35 was
   still too heavy, so "med" has to mean 1.0 on a phone, not 1.35 x something. A relative
   scale made high and med identical and low only 10% lighter, which fixes nothing. */
const Q_DPR_MOBILE = [1.35, 1.35, 1.0, 1.0, 0.85, 0.75];
const Q_DPR_DESK = [2, 2, 1.5, 1.5, 1.25, 1];
/* quality governor: three named levels, and the phone picks its own.
   high = everything on, med = the sacrifices nobody notices mid-race, low = the rest off.
   The decision is made on the MEDIAN frame time of the last 120 frames, not the average:
   one garbage collection or one texture upload must not knock the game down a level. */
const Q_LEVELS = { high: 0, med: 2, low: Q_TOP };
const Q_KEY = 'shebin_q';
const qNameOf = (n) => (n <= 1 ? 'high' : (n >= Q_TOP ? 'low' : 'med'));
function qInitial() {
  let want = null;
  try { want = new URLSearchParams(location.search).get('q'); } catch (e) {}
  if (want && Q_LEVELS[want] !== undefined) return Q_LEVELS[want];   // ?q=low|med|high overrides everything
  try { const s = parseInt(localStorage.getItem(Q_KEY), 10); if (s >= 0 && s <= Q_TOP) return s; } catch (e) {}
  // a phone never starts on high: the first frames of a heavy scene are exactly where it dies
  return isTouch ? Q_LEVELS.med : Q_LEVELS.high;
}
/* the first 25 seconds of a drive are the ones that decide whether anyone keeps playing, so
   every drive starts on high and the governor has to earn its way down. A device that is really
   drowning still drops at once: three frames over 60 ms in a row. */
const Q_GRACE_MS = 25000, Q_BAD_FRAME = 60, Q_BAD_RUN = 3;
let qGraceT = 0, qSlowRun = 0;
function qStartLevel() {
  let want = null;
  try { want = new URLSearchParams(location.search).get('q'); } catch (e) {}
  if (want && Q_LEVELS[want] !== undefined) return Q_LEVELS[want];   // ?q= still wins
  // a saved level from an earlier session must not hand a player the worst-looking version
  // from the first second: the grace window below lets the governor earn that level again
  return Q_LEVELS.high;
}
let qLevel = qInitial(), qFps = 0, qFrames = 0, qT = 0, qLast = performance.now(), qRing = 1e9;
const qMs = new Float32Array(120); let qMsN = 0, qMsI = 0, qGoodSince = 0, qLastUp = 0;
function qPush(ms) { qMs[qMsI] = ms; qMsI = (qMsI + 1) % qMs.length; if (qMsN < qMs.length) qMsN++; }
function qMedian() {
  if (!qMsN) return 0;
  const a = Array.prototype.slice.call(qMs, 0, qMsN).sort((x, y) => x - y);
  return a[a.length >> 1];
}
function qApply() {
  // 1. particles off: the cheapest visual loss in the game
  const wantParts = !!Q_PART[qLevel];
  for (const k of ['sparks', 'deb', 'smoke']) { const ps = PARTS[k]; if (ps && ps.pts) ps.pts.visible = wantParts; }
  // 2. far building ring
  qRing = Q_RING[qLevel];
  if (qRing > 1e8 && world && world.chunkMeshes) for (const m of world.chunkMeshes) m.visible = true;
  // 3. shadow map resolution - only has any effect while shadows are still on
  if (world && world.sun && world.sun.shadow) {
    const sm = world.sun.shadow, want = Math.round((Q.shadow || 2048) * (Q_SMAP[qLevel] ? 1 : 0.5));
    if (sm.mapSize.x !== want) { sm.mapSize.set(want, want); if (sm.map) { sm.map.dispose(); sm.map = null; } }
  }
  // 4. shadows off - a whole extra pass every frame
  const wantShadows = !!Q_SHADOW[qLevel];
  if (renderer.shadowMap.enabled !== wantShadows) {
    renderer.shadowMap.enabled = wantShadows;
    if (world && world.sun) world.sun.castShadow = wantShadows;
    if (scene) scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) m.needsUpdate = true; } });
  }
  // 5. pixel ratio, last and never below 0.9
  const base = (Q && Q.dpr) || 1;
  const wantDpr = (isTouch ? Q_DPR_MOBILE : Q_DPR_DESK)[qLevel] || base;
  renderer.setPixelRatio(Math.max(0.6, Math.min(base, wantDpr)));
  // pedestrians are five instanced meshes now (body, head, hair, legs, arms); the limb meshes
  // carry two instances per person, so their cap is twice the body's
  for (const pm of (world && world.pedMeshes) || []) {
    if (!pm) continue;
    if (pm.userData.n0 === undefined) pm.userData.n0 = pm.count;
    const per = pm === world.peopleMesh || pm === world.headMesh || pm === world.hairMesh ? 1 : 2;
    pm.count = Math.min(pm.userData.n0, Q_PEDS[qLevel] * per);
  }
  resize();
  // remember the level: the next session starts where this one settled
  try { localStorage.setItem(Q_KEY, String(qLevel)); } catch (e) {}
}
function governor() {
  if (state !== 'drive' || !qMsN) return;
  const med = qMedian(), now = performance.now();
  if (now - qGraceT < Q_GRACE_MS) return;   // hold the starting quality for the first 25 s
  // under 22 fps there is nothing to lose by jumping straight to the floor
  if (med > 45) { if (qLevel < Q_TOP) { qLevel = Q_TOP; qGoodSince = 0; qApply(); } return; }
  if (med > 28) { if (qLevel < Q_TOP) { qLevel++; qGoodSince = 0; qApply(); } return; }
  if (med < 18) {
    if (!qGoodSince) qGoodSince = now;
    // ten straight seconds of headroom, and never two promotions inside fifteen seconds,
    // so a scene that sits right on the line cannot bounce up and down
    if (now - qGoodSince > 10000 && now - qLastUp > 15000 && qLevel > 0) {
      qLevel--; qLastUp = now; qGoodSince = 0; qApply();
    }
  } else qGoodSince = 0;
}
// far building rings are dropped on the low levels; the near ring always stays
function qCullChunks(camPos) {
  if (!world) return;
  if (qRing < 1e8 && world.chunkMeshes) {
    const r2 = qRing * qRing;
    for (const m of world.chunkMeshes) {
      if (!m.geometry || !m.geometry.boundingSphere) continue;
      const c = m.geometry.boundingSphere.center;
      const dx = c.x - camPos.x, dz = c.z - camPos.z;
      m.visible = dx * dx + dz * dz < r2;
    }
  }
  // shopfronts are a 3.5 m ground-floor panel: past ~300 m they are under a pixel, and the
  // building facade behind them is a separate mesh, so dropping the far cells leaves no hole
  if (world.shopMeshes) {
    for (const m of world.shopMeshes) {
      const bs = m.geometry && m.geometry.boundingSphere; if (!bs) continue;
      const dx = bs.center.x - camPos.x, dz = bs.center.z - camPos.z;
      m.visible = Math.sqrt(dx * dx + dz * dz) - bs.radius < 300;
    }
  }
  // street furniture is instanced per 500 m cell: a cell past ~700 m is two pixels of lamp,
  // and each one is its own draw call, so the far cells are dropped from the frame
  if (world.propMeshes) {
    const pr2 = 700 * 700;
    for (const m of world.propMeshes) {
      const bs = m.boundingSphere; if (!bs || bs.radius > 1400) continue;
      const dx = bs.center.x - camPos.x, dz = bs.center.z - camPos.z;
      m.visible = dx * dx + dz * dz < pr2;
    }
  }
  // the lamp light pools are additive planes with opacity 0 by day: no point submitting them
  if (world.glowMeshes) {
    const night = !!(world.P && world.P.night > 0.02);
    for (const m of world.glowMeshes) m.visible = night;
  }
}
/* --------------------------------------------------- city map + districts */
const mapWrapEl = document.getElementById('mapWrap'), mapCv = document.getElementById('mapCanvas'), mapCtx = mapCv.getContext('2d');
const wayNavEl = document.getElementById('wayNav'), wayDistEl = document.getElementById('wayDist'), wayArEl = document.querySelector('#wayNav .fn-ar');
let waypoint = null, mapOpen = false, mapZoom = 0.62, districts = null;
const DIST_FALLBACK = ['وسط البلد', 'حي الجامعة', 'حي المساكن', 'حي السوق', 'حي المحطة', 'حي المستشفى', 'حي الغزل', 'حي الزراعة'];
function buildDistricts() {
  if (!world || !world.polys) return;
  const C = 2400, N = 4, cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) cells.push({ x0: -C + i * 2 * C / N, x1: -C + (i + 1) * 2 * C / N, z0: -C + j * 2 * C / N, z1: -C + (j + 1) * 2 * C / N, m: new Map() });
  for (const p of world.polys) {
    if (p.nm == null || p.cls > 1 || !p.bb) continue;
    const mx = (p.bb[0] + p.bb[2]) / 2, mz = (p.bb[1] + p.bb[3]) / 2;
    for (const c of cells) if (mx >= c.x0 && mx < c.x1 && mz >= c.z0 && mz < c.z1) { const nm = world.names[p.nm]; if (nm) c.m.set(nm, (c.m.get(nm) || 0) + 1); break; }
  }
  cells.forEach((c, k) => { let best = null, bn = 0; for (const [nm, v] of c.m) if (v > bn) { bn = v; best = nm; } c.name = best ? best.replace(/^(شارع|طريق|حارة)\s+/, '') : DIST_FALLBACK[k % DIST_FALLBACK.length]; });
  districts = cells;
}
function districtAt(x, z) {
  if (!districts) buildDistricts();
  if (districts) for (const c of districts) if (x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1) return 'حي ' + c.name;
  return 'شبين الكوم';
}
function mapGeom() {
  const W = mapWrapEl.clientWidth || 390, H = mapWrapEl.clientHeight || 700;
  return { W, H, sc: mapZoom, cx: W / 2, cy: H / 2, tp: (x, z) => [W / 2 + (x - P.x) * mapZoom, H / 2 + (z - P.z) * mapZoom] };
}
function drawMap() {
  if (!world) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const g = mapGeom(), W = g.W, H = g.H, c = mapCtx;
  if (mapCv.width !== Math.round(W * dpr) || mapCv.height !== Math.round(H * dpr)) { mapCv.width = Math.round(W * dpr); mapCv.height = Math.round(H * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#0b0f16'; c.fillRect(0, 0, W, H);
  const tp = g.tp, pad = 60, x0 = P.x - (W / 2 + pad) / g.sc, x1 = P.x + (W / 2 + pad) / g.sc, z0 = P.z - (H / 2 + pad) / g.sc, z1 = P.z + (H / 2 + pad) / g.sc;
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const pass of [3, 2, 1, 0]) {
    c.strokeStyle = ['#8a6f3a', '#4a5461', '#39424e', '#2c343f'][pass];
    c.lineWidth = [7, 4.6, 3, 2][pass];
    c.beginPath();
    for (const p of world.polys) {
      if (p.cls !== pass || !p.bb) continue; const b = p.bb;
      if (b[0] > x1 || b[2] < x0 || b[1] > z1 || b[3] < z0) continue;
      for (let i = 0; i < p.xz.length; i += 2) { const q = tp(p.xz[i], p.xz[i + 1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
    }
    c.stroke();
  }
  // street names on the bigger roads
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let labels = 0;
  for (const p of world.polys) {
    if (labels > 16 || p.cls > 1 || p.nm == null || !p.bb) continue;
    const nm = world.names[p.nm]; if (!nm) continue;
    const b = p.bb; if (b[0] > x1 || b[2] < x0 || b[1] > z1 || b[3] < z0) continue;
    const a = tp(p.xz[0], p.xz[1]), z = tp(p.xz[p.xz.length - 2], p.xz[p.xz.length - 1]);
    const len = Math.hypot(z[0] - a[0], z[1] - a[1]); if (len < 62) continue;
    let ang = Math.atan2(z[1] - a[1], z[0] - a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    const mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2;
    if (mx < 30 || mx > W - 30 || my < 30 || my > H - 30) continue;
    c.save(); c.translate(mx, my); c.rotate(ang); c.font = '700 9.5px system-ui,sans-serif';
    c.lineWidth = 3.2; c.strokeStyle = 'rgba(6,9,14,.92)'; c.strokeText(nm, 0, 0);
    c.fillStyle = '#e6dcc4'; c.fillText(nm, 0, 0); c.restore(); labels++;
  }
  // landmarks near the view
  c.font = '600 9px system-ui,sans-serif';
  let lms = 0;
  for (const l of world.landmarks) {
    if (lms > 12) break; const q = tp(l.x, l.z);
    if (q[0] < 12 || q[0] > W - 12 || q[1] < 12 || q[1] > H - 12) continue;
    if (Math.hypot(l.x - P.x, l.z - P.z) > (W / g.sc) * 0.7) continue;
    c.fillStyle = 'rgba(150,200,255,.9)'; c.beginPath(); c.arc(q[0], q[1], 2.6, 0, 7); c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(6,9,14,.9)'; c.strokeText(l.n, q[0], q[1] - 8);
    c.fillStyle = '#bcd6f5'; c.fillText(l.n, q[0], q[1] - 8); lms++;
  }
  // stations: where you refuel, service and shop
  for (const st of world.stations) {
    const q = tp(st.x, st.z); if (q[0] < -20 || q[0] > W + 20 || q[1] < -20 || q[1] > H + 20) continue;
    c.beginPath(); c.arc(q[0], q[1], 8, 0, 7); c.fillStyle = '#ffd23a'; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#241a06'; c.stroke();
    c.fillStyle = '#241a06'; c.fillRect(q[0] - 1.6, q[1] - 4.4, 3.2, 5.4); c.fillRect(q[0] - 4.2, q[1] - 1.6, 8.4, 2.2);
  }
  // route to the marker
  if (waypoint) {
    refreshRoute();
    if (routePath && routePath.length > 1) {
      c.beginPath();
      for (let i = 0; i < routePath.length; i++) { const q = tp(routePath[i].x, routePath[i].z); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
      c.strokeStyle = 'rgba(10,14,20,.9)'; c.lineWidth = 9; c.stroke();
      c.strokeStyle = '#5fb2ff'; c.lineWidth = 5; c.stroke();
    } else {
      const a0 = tp(P.x, P.z), b0 = tp(waypoint.x, waypoint.z);
      c.save(); c.setLineDash([9, 7]); c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]);
      c.strokeStyle = 'rgba(10,14,20,.85)'; c.lineWidth = 8; c.stroke();
      c.strokeStyle = '#5fb2ff'; c.lineWidth = 4; c.stroke(); c.restore();
    }
  }
  // waypoint
  if (waypoint) {
    const q = tp(waypoint.x, waypoint.z);
    c.beginPath(); c.arc(q[0], q[1], 7, 0, 7); c.fillStyle = '#ff5a4a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
    c.beginPath(); c.moveTo(q[0], q[1] - 7); c.lineTo(q[0], q[1] - 20); c.lineWidth = 2.4; c.strokeStyle = '#ff5a4a'; c.stroke();
  }
  // the car
  c.save(); c.translate(g.cx, g.cy); c.rotate(Math.PI - P.h);
  c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 7); c.lineTo(0, 3.5); c.lineTo(-6.5, 7); c.closePath();
  c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#0a0e15'; c.stroke(); c.restore();
  const dEl = document.getElementById('mapDistrict'); if (dEl) dEl.textContent = districtAt(P.x, P.z);
}
function updateWayNav() {
  if (!waypoint && save && save.wp) waypoint = save.wp;
  const on = !!(waypoint && state === 'drive');
  wayNavEl.classList.toggle('hidden', !on);
  if (!on) return;
  const dx = waypoint.x - P.x, dz = waypoint.z - P.z, d = Math.hypot(dx, dz);
  wayArEl.style.transform = 'rotate(' + ((Math.atan2(dx, dz) - P.h) * 180 / Math.PI).toFixed(0) + 'deg)';
  wayDistEl.textContent = d < 12 ? 'وصلت' : Math.max(10, Math.round(d / 10) * 10) + ' م';
}
let roadGraph = null, routePath = null, routeAt = 0, routeFrom = null;
function buildRoadGraph() {
  const t0 = performance.now();
  // The junction passes below are the only synchronous work long enough to freeze
  // the loading screen. They are an improvement to routing, not a requirement:
  // once the budget is spent we keep the plain road graph and start the game.
  const BUDGET = 2200;
  let budgetHit = false, ops = 0;
  const nodes = new Map(), segs = [], ends = [];
  const kOf = (x, z) => Math.round(x / 2) * 100003 + Math.round(z / 2);
  const node = (x, z) => { const k = kOf(x, z); let n = nodes.get(k); if (!n) { n = { x, z, adj: [] }; nodes.set(k, n); } return n; };
  const link = (a, b, w) => { if (!a || !b || a === b || !(w > 0.2)) return; a.adj.push([b, w]); b.adj.push([a, w]); };
  for (const p of world.polys) {
    const a = p.xz, mult = [1, 1, 1.12, 1.4][p.cls] || 1.4;
    let prev = null;
    for (let i = 0; i < a.length; i += 2) {
      const n = node(a[i], a[i + 1]);
      if (prev && prev !== n) { const w = Math.hypot(n.x - prev.x, n.z - prev.z) * mult; if (w < 400) { link(prev, n, w); segs.push({ a: prev, b: n, poly: p.i, id: segs.length }); } }
      prev = n;
    }
    if (a.length >= 4) { ends.push([a[0], a[1], p.i]); ends.push([a[a.length - 2], a[a.length - 1], p.i]); }
  }
  // bucket every segment into the grid cells its bounding box touches
  const CS = 60, grid = new Map();
  const cellK = (i, j) => i * 100003 + j;
  for (const sg of segs) {
    const i0 = Math.round(Math.min(sg.a.x, sg.b.x) / CS), i1 = Math.round(Math.max(sg.a.x, sg.b.x) / CS);
    const j0 = Math.round(Math.min(sg.a.z, sg.b.z) / CS), j1 = Math.round(Math.max(sg.a.z, sg.b.z) / CS);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = cellK(i, j); let l = grid.get(k); if (!l) { l = []; grid.set(k, l); } l.push(sg); }
  }
  // real junctions: where two roads of different polylines actually cross, put a node on both
  const segX = (A, B) => {
    const x1 = A.a.x, z1 = A.a.z, x2 = A.b.x, z2 = A.b.z, x3 = B.a.x, z3 = B.a.z, x4 = B.b.x, z4 = B.b.z;
    const d = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3);
    if (Math.abs(d) < 1e-6) return null;
    const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / d;
    const u = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / d;
    if (t < -0.001 || t > 1.001 || u < -0.001 || u > 1.001) return null;
    return { x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t };
  };
  const done = new Set();
  outer: for (const list of grid.values()) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i], B = list[j]; if (A.poly === B.poly) continue;
      if (((++ops) & 1023) === 0 && performance.now() - t0 > BUDGET) { budgetHit = true; break outer; }
      const pk = A.id < B.id ? A.id * 100003 + B.id : B.id * 100003 + A.id;
      if (done.has(pk)) continue; done.add(pk);
      const ix = segX(A, B); if (!ix) continue;
      const m = node(ix.x, ix.z);
      link(m, A.a, Math.hypot(A.a.x - m.x, A.a.z - m.z)); link(m, A.b, Math.hypot(A.b.x - m.x, A.b.z - m.z));
      link(m, B.a, Math.hypot(B.a.x - m.x, B.a.z - m.z)); link(m, B.b, Math.hypot(B.b.x - m.x, B.b.z - m.z));
    }
  }
  // T junctions: a road that ends just short of another road's centreline joins it
  if (!budgetHit) for (const e of ends) {
    if (budgetHit) break;
    const en = node(e[0], e[1]); const gx = Math.round(e[0] / CS), gz = Math.round(e[1] / CS);
    let best = null, bd = 15;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = grid.get(cellK(gx + i, gz + j)); if (!l) continue;
      for (const sg of l) {
        if (((++ops) & 255) === 0 && performance.now() - t0 > BUDGET) { budgetHit = true; break; }
        if (sg.poly === e[2]) continue;
        const ax = sg.a.x, az = sg.a.z, bx = sg.b.x, bz = sg.b.z;
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        let t = ((e[0] - ax) * dx + (e[1] - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - e[0], pz - e[1]);
        if (d > 0.5 && d < bd) { bd = d; best = { sg, px, pz }; }
      }
    }
    if (best) {
      const m = node(best.px, best.pz);
      link(en, m, bd + 0.4);
      link(m, best.sg.a, Math.hypot(best.sg.a.x - m.x, best.sg.a.z - m.z));
      link(m, best.sg.b, Math.hypot(best.sg.b.x - m.x, best.sg.b.z - m.z));
    }
  }
  // roads that stop just short of each other still join
  const eGrid = new Map();
  for (const e of ends) { const k = cellK(Math.round(e[0] / CS), Math.round(e[1] / CS)); let l = eGrid.get(k); if (!l) { l = []; eGrid.set(k, l); } l.push(e); }
  if (!budgetHit) for (const e of ends) {
    if (budgetHit) break;
    const en = node(e[0], e[1]); const gx = Math.round(e[0] / CS), gz = Math.round(e[1] / CS);
    let made = 0;
    for (let i = -1; i <= 1 && made < 2; i++) for (let j = -1; j <= 1 && made < 2; j++) {
      const l = eGrid.get(cellK(gx + i, gz + j)); if (!l) continue;
      for (const o of l) {
        if (made >= 2) break; if (o[2] === e[2]) continue;
        const d = Math.hypot(o[0] - e[0], o[1] - e[1]);
        if (d > 0.5 && d < 14) { link(en, node(o[0], o[1]), d * 1.1); made++; }
      }
    }
  }
  roadGraph = { list: [...nodes.values()], ms: Math.round(performance.now() - t0), partial: budgetHit };
  if (budgetHit) console.info('road graph: junction pass stopped at its time budget after ' + roadGraph.ms + ' ms; plain road graph kept');
  return roadGraph;
}
function nearestNode(x, z) { if (!roadGraph) buildRoadGraph(); let b = null, bd = 1e18; for (const n of roadGraph.list) { const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
function findRoute(sx, sz, tx, tz) {
  const A = nearestNode(sx, sz), B = nearestNode(tx, tz); if (!A || !B) return null;
  const h = (n) => Math.hypot(n.x - B.x, n.z - B.z);
  const gs = new Map(), came = new Map(), heap = [];
  const push = (f, n) => { heap.push([f, n]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m; } } return top; };
  gs.set(A, 0); push(h(A), A);
  let pops = 0, found = false; const closed = new Set();
  while (heap.length && pops++ < 200000) {
    const n = pop()[1]; if (closed.has(n)) continue; closed.add(n); if (n === B) { found = true; break; }
    const gn = gs.get(n) || 0;
    for (const e of n.adj) { const m = e[0], ng = gn + e[1]; if (ng < (gs.get(m) === undefined ? 1e18 : gs.get(m))) { gs.set(m, ng); came.set(m, n); push(ng + h(m), m); } }
  }
  if (!found) return null;
  const path = []; let c = B, guard = 0;
  while (c && guard++ < 20000) { path.push({ x: c.x, z: c.z }); if (c === A) break; c = came.get(c); }
  path.reverse();
  if (path.length < 2) return null;
  return path;
}
function refreshRoute() {
  if (!waypoint || !world) { routePath = null; return; }
  if (routePath && routeFrom && Math.hypot(P.x - routeFrom.x, P.z - routeFrom.z) < 70) return;
  routeFrom = { x: P.x, z: P.z };
  try {
    const r = findRoute(P.x, P.z, waypoint.x, waypoint.z);
    let L = 0;
    if (r) for (let i = 1; i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z);
    const straight = Math.hypot(waypoint.x - P.x, waypoint.z - P.z);
    routePath = (r && L < Math.max(straight * 1.6, straight + 120)) ? r : null;
  } catch (e) { routePath = null; }
  routeAt = performance.now();
}
function openMap() {
  if (state !== 'drive') return;
  state = 'map'; mapOpen = true; document.body.classList.add('map-open'); mapWrapEl.classList.remove('hidden'); drawMap();
}
function closeMap() { if (!mapOpen) return; mapOpen = false; document.body.classList.remove('map-open'); mapWrapEl.classList.add('hidden'); state = 'drive'; updateWayNav(); }
document.getElementById('mapBtn').onclick = openMap;
document.getElementById('mapClose').onclick = closeMap;
document.getElementById('mapClear').onclick = () => { waypoint = null; routePath = null; routeFrom = null; if (save) { delete save.wp; persist(); } drawMap(); updateWayNav(); toast('اتشالت العلامة', 1500); };
document.getElementById('mapZoom').onclick = (ev) => { mapZoom = mapZoom > 0.3 ? 0.16 : 0.62; ev.currentTarget.textContent = mapZoom > 0.3 ? 'بعيد' : 'تكبير'; drawMap(); };
mapCv.onclick = (ev) => {
  const r = mapCv.getBoundingClientRect(); const g = mapGeom();
  const sx = ev.clientX - r.left, sy = ev.clientY - r.top;
  waypoint = { x: P.x + (sx - g.W / 2) / g.sc, z: P.z + (sy - g.H / 2) / g.sc }; routePath = null; routeFrom = null;
  if (save) { save.wp = waypoint; persist(); }
  drawMap(); toast('اتحددت علامة · ' + Math.round(Math.hypot(waypoint.x - P.x, waypoint.z - P.z)) + ' م', 2200);
};
wayNavEl.onclick = openMap;

/* ------------------------------------------------------------ debug readout */
// ?debug=1 puts a live frame readout on the page: frame time, worst frame, draw calls,
// triangles, shadow state and pixel ratio. The football game has the same switch, so both
// games can be measured the same way on the same phone.
/* debug mode only: a player never sees a counter on the screen */
const DBG = new URLSearchParams(location.search).get('debug') === '1';
let dbgEl = null, dbgPrev = 0, dbgAcc = 0, dbgN = 0, dbgWorst = 0, dbgLastMs = 0;
function dbgFrame(now) {
  if (!dbgEl) return;
  if (dbgPrev) { const d = now - dbgPrev; dbgLastMs = d; dbgAcc += d; dbgN++; if (d > dbgWorst) dbgWorst = d; }
  dbgPrev = now;
}
function dbgStart() {
  if (!DBG) return;
  dbgEl = document.createElement('div');
  dbgEl.id = 'fpsBox'; dbgEl.setAttribute('dir', 'ltr');
  dbgEl.style.cssText = 'position:fixed;left:8px;top:132px;z-index:99999;background:rgba(0,0,0,.62);color:#fff;padding:6px 10px 7px;border-radius:8px;pointer-events:none;text-align:left;text-shadow:0 1px 3px #000;min-width:104px';
  dbgEl.innerHTML = '<div id="fpsBig" style="font:800 26px/1.05 ui-monospace,monospace;color:#fff">-</div>'
    + '<div id="fpsDet" style="font:600 11px/1.35 ui-monospace,monospace;color:#d8d8d8;white-space:pre"></div>';
  document.body.appendChild(dbgEl);
  const big = dbgEl.querySelector('#fpsBig'), det = dbgEl.querySelector('#fpsDet');
  setInterval(() => {
    // the fps is the number someone reads off a phone at arm's length, so it gets its own big line
    const avg = dbgN ? dbgAcc / dbgN : 0, last = dbgLastMs || 0, i = renderer.info.render;
    big.textContent = (last > 0 ? (1000 / last).toFixed(0) : '-') + ' fps';
    det.textContent = last.toFixed(1) + ' ms   avg ' + (avg ? avg.toFixed(1) : '-') + '   worst ' + (dbgN ? dbgWorst.toFixed(0) : '-')
      + '\n' + i.calls + ' calls   ' + Math.round(i.triangles / 1000) + 'k tris'
      + '\nq ' + qNameOf(qLevel) + ' (' + qLevel + ')   shadow ' + (renderer.shadowMap.enabled ? 'on ' + (world && world.sun && world.sun.shadow.map ? world.sun.shadow.map.width : '-') : 'off')
      + '   dpr ' + renderer.getPixelRatio();
    dbgAcc = 0; dbgN = 0; dbgWorst = 0;
  }, 500);
}

function frame(now) {
  dbgFrame(now);
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; timeNow = now / 1000;
  frames++; fpsT += dt; if (fpsT > 0.5) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  // real frames per second (wall clock, not the dt-capped simulation rate)
  qFrames++; const rdt = Math.min(1, (now - qLast) / 1000); qLast = now; qT += rdt; qPush(rdt * 1000);
  // a frame that bad is not a measurement to average, it is a device asking for help: drop on
  // the third one in a row, even inside the grace window
  if (state === 'drive' && rdt * 1000 > Q_BAD_FRAME) {
    if (++qSlowRun >= Q_BAD_RUN && qLevel < Q_TOP) { qLevel++; qGoodSince = 0; qSlowRun = 0; qApply(); }
  } else qSlowRun = 0;
  if (qT >= 1) { qFps = qFrames / qT; qFrames = 0; qT = 0; governor(); }
  if (state === 'menu') {
    if (!showDrag) showRot += dt * 0.35; if (showCar) { showCar.rotation.y = showRot; const d = showCam.userData.dist || 12; showCam.position.set(Math.sin(0.62) * d, d * 0.30 + 0.5, Math.cos(0.62) * d); showCam.lookAt(0, 0.78, 0); showCar.userData.wheels.forEach((w) => (w.spin.rotation.x += dt * 2)); }
    renderer.render(show, showCam); return;
  }
  if (state === 'loading') { renderer.render(show, showCam); return; }
  if (state === 'pause' || state === 'shop') { renderer.render(scene, camera); return; }
  if (state !== 'drive') return;
  if (race && race.t0 === 0 && race.go) race.t0 = performance.now();
  let rem = dt; while (rem > 0) { const s = Math.min(rem, 1 / 90); stepCar(s); rem -= s; }
  updateTraffic(dt); updateRivals(dt); updateExhaust(dt); updateCarVisual(dt);
  if (car && car.userData.police) { const bl = Math.sin(timeNow * 9) > 0 ? 1 : 0; car.userData.police[0].emissiveIntensity = bl ? 2.4 : 0.25; car.userData.police[1].emissiveIntensity = bl ? 0.25 : 2.4; } updateCamera(dt); world.follow(camera.position, dt, car.position); world.tickPeople(dt, camera.position, car.position); world.tickSea(dt, camera.position); world.tickWater(dt, Math.hypot(P.vx, P.vz)); if ((++cullTick & 1) === 0) qCullChunks(camera.position); world.updateShadowCasters(camera.position); updateParts(dt); updateSmoke(dt);
  if (race) race.meshes.forEach((m, i) => { if (i % 2 === 1) m.rotation.z += dt * 2; });
  if (hornTick(inp.horn)) { }
  if (rain.visible) { const u = rain.material.uniforms; u.t.value = timeNow; u.c.value.copy(camera.position); u.w.value.set(-P.vx, 0, -P.vz); }
  nearT -= dt; if (nearT <= 0) { nearT = 0.25; const nearStation = world && world.stations && world.stations.some((st) => Math.hypot(P.x - st.x, P.z - st.z) < 13); shopNearBtn.classList.toggle('hidden', !nearStation || state !== 'drive'); updateFuelGuide(); updateWayNav(); }
  hudT -= dt; if (hudT <= 0) { hudT = 0.2; updateHud(0.2); updateAudio(); } miniT -= dt; if (miniT <= 0) { miniT = 0.07; drawMini(); } gaugeT -= dt; if (gaugeT <= 0) { gaugeT = 0.05; drawGauge(); if (camMode === 'cockpit') drawCockpit(); }
  saveT += dt; if (saveT > 6) { saveT = 0; persist(); }
  renderer.render(scene, camera);
}
let nearT = 0, cullTick = 0;
const fuelNavEl = document.getElementById('fuelNav'), fnDistEl = document.getElementById('fnDist'), fnArEl = document.querySelector('#fuelNav .fn-ar'), towBtnEl = document.getElementById('towBtn');
let fuelWarnLvl = 0, towArmed = false, towAt = 0;
function nearestStation() { let best = null, bd = 1e9; if (world && world.stations) for (const st of world.stations) { const d = Math.hypot(P.x - st.x, P.z - st.z); if (d < bd) { bd = d; best = st; } } return { s: best, d: bd }; }
function updateFuelGuide() {
  const ns = nearestStation(); const fr = P.fuel / cdef.tank; const low = fr < 0.3;
  fuelNavEl.classList.toggle('hidden', !(low && ns.s && state === 'drive'));
  if (low && ns.s) {
    const rel = Math.atan2(ns.s.x - P.x, ns.s.z - P.z) - P.h;
    fnArEl.style.transform = 'rotate(' + (rel * 180 / Math.PI).toFixed(0) + 'deg)';
    fnDistEl.textContent = Math.max(10, Math.round(ns.d / 10) * 10) + ' م';
    fuelNavEl.classList.toggle('bad', fr < 0.12);
  }
  const lvl = fr < 0.12 ? 2 : (fr < 0.3 ? 1 : 0);
  if (lvl > fuelWarnLvl) { fuelWarnLvl = lvl; toast((lvl === 2 ? 'البنزين على الآخر · أقرب محطة ' : 'البنزين بقل · أقرب محطة ') + Math.round(ns.d) + ' م', 2600); try { blip(lvl === 2 ? 430 : 560, 0.2, 'square', 0.35); } catch (e) {} }
  else if (fr > 0.6) fuelWarnLvl = 0;
  const stranded = P.fuel <= 0.4 && Math.hypot(P.vx, P.vz) < 0.6;
  if (stranded && !towArmed) { towArmed = true; towAt = performance.now(); } else if (!stranded) towArmed = false;
  towBtnEl.classList.toggle('hidden', !(towArmed && performance.now() - towAt > 1200 && state === 'drive'));
}
function towFuel() {
  const ns = nearestStation(); if (!ns.s) return;
  P.fuel = Math.max(P.fuel, Math.min(cdef.tank, 8)); P.vx = P.vz = 0;
  towArmed = false; towBtnEl.classList.add('hidden');
  try { blip(620, 0.2, 'triangle', 0.4); } catch (e) {}
  toast('الونش جابلك ٨ لتر · المحطة على ' + Math.round(ns.d) + ' م', 3000);
  persist(); try { updateHud(0.2); } catch (e) {} try { drawMini(); } catch (e) {}
}
towBtnEl.onclick = towFuel;
let hornState = false;
function hornTick(on) { if (on !== hornState) { hornState = on; hornOn(on); } return on; }

/* ---------------------------------------------------------------- boot */
async function boot() {
  resize(); buildCarousel(); setShowCar(); refreshGarage(false); dbgStart(); qApply();
  state = 'loading'; renderer.render(show, showCam);
  loadingStep('بنجهّز المعرض...', 50);
  await new Promise((r) => setTimeout(r, 30));
  try { loadThumbs(); } catch (e) { console.warn('thumbs failed', e); }
  state = 'menu'; setPhoto(false); $('menu').classList.remove('hidden'); $('loading').classList.add('off'); refreshGarage(true); renderDaily();
  setTimeout(() => ensureWorld().catch((e) => console.error(e)), 400);
  requestAnimationFrame(frame);
}
/* ------------------------------------------------------------ shop screen */
let shopOpen = false, shopBackTo = 'menu';
const shopEl = document.createElement('div');
shopEl.id = 'shop'; shopEl.className = 'hidden';
document.body.appendChild(shopEl);
const shopStyle = document.createElement('style');
shopStyle.textContent = `
#shop{position:fixed;inset:0;z-index:40;background:linear-gradient(180deg,#0b0f16,#131a24 40%,#0b0f16);
  color:#f2efe7;font-family:inherit;display:flex;flex-direction:column;overflow:hidden;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px calc(env(safe-area-inset-bottom,0px) + 12px)}
#shop.hidden{display:none}
#shop .sh-top{display:flex;align-items:center;gap:10px;margin-bottom:6px}
#shop .sh-back{background:#1d2733;color:#f2efe7;border:1px solid #33414f;border-radius:12px;padding:8px 14px;font:inherit;font-size:14px}
#shop .sh-t{flex:1;text-align:center;font-weight:700;font-size:17px;color:#ffd479}
#shop .sh-tok{font-size:15px;font-weight:700;background:#1d2733;border:1px solid #3a4a3a;border-radius:12px;padding:6px 10px;color:#8ce39a}
#shop .sh-note{font-size:12px;line-height:1.7;color:#9fb0c0;margin:0 2px 10px;text-align:center}
#shop .sh-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:10px;padding-bottom:8px}
#shop .part{background:#161f29;border:1px solid #26333f;border-radius:16px;padding:12px 14px;transition:border-color .2s,background .2s}
#shop .part.bought{border-color:#5ac47a;background:#16281d}
#shop .part-top{display:flex;justify-content:space-between;align-items:baseline;font-size:16px}
#shop .part-top b{color:#fff}
#shop .part-top span{font-size:12px;color:#ffd479}
#shop .pips{display:flex;gap:6px;margin:8px 0 6px}
#shop .pips i{width:26px;height:6px;border-radius:4px;background:#2a3743}
#shop .pips i.on{background:linear-gradient(90deg,#ffd479,#ff9d3d)}
#shop .part-note{font-size:12.5px;color:#9fb0c0}
#shop .mk-hd{font-size:13px;font-weight:800;color:#ffd479;letter-spacing:.4px;margin:6px 2px -2px;padding-top:4px}
#shop .mk{display:flex;align-items:center;gap:10px;width:100%;text-align:right;background:#161f29;border:1px solid #26333f;border-radius:14px;padding:9px 12px;font:inherit;color:#fff;transition:border-color .15s,background .15s}
#shop .mk.bought{border-color:#5ac47a;background:#16281d}
#shop .mk .ico{font-size:19px;width:24px;text-align:center}
#shop .mk .nm{flex:1;display:flex;flex-direction:column;gap:2px}
#shop .mk .nm b{font-size:14.5px;font-weight:700}
#shop .mk .nm i{font-size:11.5px;font-style:normal;color:#9fb0c0}
#shop .mk .pr{font-size:13px;font-weight:700;color:#8ce39a;white-space:nowrap}
#hud .fuel-nav{position:absolute;top:calc(160px + var(--safe-t));inset-inline-start:calc(10px + var(--safe-l));display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;background:rgba(10,13,20,.72);border:1px solid rgba(255,210,58,.55);font-size:11px;color:#ffe08a;white-space:nowrap}
#hud .fuel-nav.hidden{display:none}
#hud .fuel-nav .fn-ar{display:inline-block;font-size:12px;line-height:1;color:#ffd23a;transition:transform .2s linear}
#hud .fuel-nav b{font-size:12px;color:#fff}
#hud .fuel-nav em{font-style:normal;color:#a9adb8}
#hud .fuel-nav.bad{border-color:#ff5a4a;background:rgba(48,10,8,.8)}
#hud .fuel-nav.bad .fn-ar,#hud .fuel-nav.bad b{color:#ff7a6a}
#hud .tow{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(318px + var(--safe-b));padding:11px 18px;border-radius:14px;border:1px solid rgba(255,210,58,.7);background:rgba(18,22,30,.92);color:#ffe08a;font:800 14px system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.5)}
#hud .tow.hidden{display:none}
@media (max-height:520px){#hud .tow{bottom:calc(120px + var(--safe-b))}#hud .fuel-nav{top:calc(152px + var(--safe-t))}}
#hud .map-wrap{position:fixed;inset:0;z-index:34;background:#0a0e15;display:flex;flex-direction:column;padding:calc(8px + var(--safe-t)) 10px calc(8px + var(--safe-b))}
#hud .map-wrap.hidden{display:none}
#hud .map-top{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-bottom:6px}
#hud .map-top b{font-size:14px;color:#ffd479}
#hud .map-btns{display:flex;gap:6px}
#hud .map-btns button{font:700 11px system-ui,sans-serif;padding:6px 9px;border-radius:9px;border:1px solid #33414f;background:#1a232e;color:#e9eef5}
#mapCanvas{flex:1 1 0;min-height:0;width:100%;border-radius:14px;border:1px solid #26333f;background:#0b0f16;display:block;touch-action:manipulation}
#hud .map-hint{font-size:11px;color:#9fb0c0;text-align:center;margin-top:6px}
#hud .map-legend{display:flex;gap:12px;justify-content:center;font-size:11px;color:#cfd6e0;margin-top:4px}
body.map-open #touch{display:none!important}
body.map-open #gauge,body.map-open #mini,body.map-open .fuel-nav,body.map-open .hp,body.map-open .tow{opacity:0;pointer-events:none}
#shop .part-fx{font-size:12px;color:#7fe0a1;margin-top:4px;min-height:16px}
#shop .buy{margin-top:10px;width:100%;padding:11px;border-radius:12px;border:0;font:inherit;font-size:14.5px;font-weight:700;
  background:linear-gradient(180deg,#ffd479,#f0a52c);color:#20180a}
#shop .buy:disabled{background:#22303c;color:#6b7d8c}
#shopNear{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:30;border:0;border-radius:14px;padding:12px 16px;
  font:inherit;font-size:14px;font-weight:700;background:linear-gradient(180deg,#ffd479,#f0a52c);color:#20180a;box-shadow:0 6px 18px #0009}
#shopNear.hidden{display:none}
#garageShop{position:absolute;top:10px;left:10px;z-index:6;border:1px solid #3a4a3a;background:#16281dcc;color:#8ce39a;
  border-radius:12px;padding:8px 12px;font:inherit;font-size:13px;font-weight:700}
`;
document.head.appendChild(shopStyle);

function shopRender() {
  shopEl.innerHTML = `<div class="sh-top"><button class="sh-back">رجوع</button><div class="sh-t">سوبر ماركت المحطة</div><div class="sh-tok">🪙 <b>0</b></div></div>
    <div class="sh-note">أكل وشرب وحاجات للطريق، والقطع بتركب على كل عربياتك.</div>
    <div class="sh-list">${marketHtml()}<div class="mk-hd">قطع غيار العربية</div>${SHOP_PARTS.map((p) => `<div class="part" data-id="${p.id}">
      <div class="part-top"><b>${p.name}</b><span class="lvl"></span></div>
      <div class="pips"><i></i><i></i><i></i></div>
      <div class="part-note">${p.note}</div>
      <div class="part-fx"></div>
      <button class="buy"></button></div>`).join('')}</div>`;
  shopEl.querySelector('.sh-back').onclick = closeShop;
  shopEl.querySelectorAll('.part').forEach((el) => {
    const p = SHOP_PARTS.find((x) => x.id === el.dataset.id);
    el.querySelector('.buy').onclick = () => buyPart(p, el);
  });
  shopEl.querySelectorAll('.mk').forEach((el) => { el.onclick = () => buyItem(el.dataset.id, el); });
}

/* --------------------------------------------------- station mini-market */
const MKT_CATS = [
  { id: 'drink', name: 'مشروبات' },
  { id: 'food', name: 'أكل وسندوتشات' },
  { id: 'snack', name: 'حلويات وسناكس' },
  { id: 'car', name: 'حاجات العربية' },
];
const MKT_ITEMS = [
  { id: 'turkey', cat: 'drink', ico: '☕', name: 'قهوة تركي', price: 25, note: '+35 طاقة · نشاط ٩٠ ث', e: { energy: 35, boost: 90, bname: 'نشاط' } },
  { id: 'nescafe', cat: 'drink', ico: '🥤', name: 'نسكافيه بارد', price: 20, note: '+25 طاقة · نشاط ٦٠ ث', e: { energy: 25, boost: 60, bname: 'نشاط' } },
  { id: 'tea', cat: 'drink', ico: '🍵', name: 'شاي', price: 15, note: '+20 طاقة', e: { energy: 20 } },
  { id: 'redbull', cat: 'drink', ico: '⚡', name: 'مشروب طاقة', price: 45, note: '+60 طاقة · نشاط ١٥٠ ث', e: { energy: 60, boost: 150, bname: 'نشاط' } },
  { id: 'water', cat: 'drink', ico: '💧', name: 'مياه معدنية', price: 10, note: '+15 طاقة', e: { energy: 15 } },
  { id: 'mango', cat: 'drink', ico: '🧃', name: 'عصير مانجو', price: 20, note: '+25 طاقة', e: { energy: 25 } },
  { id: 'soda', cat: 'drink', ico: '🥫', name: 'مشروب غازي', price: 15, note: '+18 طاقة', e: { energy: 18 } },
  { id: 'foul', cat: 'food', ico: '🥙', name: 'ساندوتش فول', price: 25, note: '+35 طاقة', e: { energy: 35 } },
  { id: 'cheese', cat: 'food', ico: '🧀', name: 'ساندوتش جبنة', price: 25, note: '+32 طاقة', e: { energy: 32 } },
  { id: 'croissant', cat: 'food', ico: '🥐', name: 'كرواسون', price: 20, note: '+22 طاقة', e: { energy: 22 } },
  { id: 'biscuit', cat: 'snack', ico: '🍪', name: 'بسكويت', price: 12, note: '+12 طاقة', e: { energy: 12 } },
  { id: 'chips', cat: 'snack', ico: '🥔', name: 'شيبسي', price: 12, note: '+10 طاقة', e: { energy: 10 } },
  { id: 'choco', cat: 'snack', ico: '🍫', name: 'شوكولاتة', price: 15, note: '+15 طاقة', e: { energy: 15 } },
  { id: 'dates', cat: 'snack', ico: '🌴', name: 'تمر', price: 10, note: '+12 طاقة', e: { energy: 12 } },
  { id: 'jerry', cat: 'car', ico: '🛢️', name: 'جركن بنزين ١٥ لتر', price: 25, note: 'بيملا التانك على طول', e: { fuel: 15 } },
  { id: 'repair', cat: 'car', ico: '🔧', name: 'طقم إصلاح', price: 120, note: '+40 حالة للعربية', e: { hp: 40 } },
  { id: 'inflate', cat: 'car', ico: '🛞', name: 'منفاخ كاوتش', price: 60, note: 'تحكم أحسن ١٢٠ ث', e: { boost: 120, bname: 'تحكم' } },
];
function mktItem(id) { return MKT_ITEMS.find((x) => x.id === id); }
function marketHtml() {
  return MKT_CATS.map((c) => `<div class="mk-hd">${c.name}</div>` + MKT_ITEMS.filter((i) => i.cat === c.id).map((i) => `<button class="mk" data-id="${i.id}"><span class="ico">${i.ico}</span><span class="nm"><b>${i.name}</b><i>${i.note}</i></span><span class="pr">🪙 ${i.price}</span></button>`).join('')).join('');
}
function buyItem(id, el) {
  const it = mktItem(id); if (!it) return false;
  if (save.tokens < it.price) { toast('محتاج ' + Math.ceil(it.price - save.tokens) + ' توكن كمان', 1800); return false; }
  save.tokens -= it.price; persist();
  const e = it.e;
  if (e.energy) P.energy = Math.min(100, P.energy + e.energy);
  if (e.boost) { P.boostT = Math.max(P.boostT, e.boost); P.boostName = e.bname || 'نشاط'; }
  if (e.fuel) { try { P.fuel = Math.min(cdef.tank, P.fuel + e.fuel); } catch (err) { P.fuel += e.fuel; } }
  if (e.hp) { P.hp = Math.min(100, P.hp + e.hp); if (P.hp > 0) P.dead = false; try { updateDmgVisual(); } catch (err) {} }
  blip(760, 0.16, 'triangle', 0.4); blip(1040, 0.2, 'triangle', 0.3);
  if (el) { el.classList.add('bought'); setTimeout(() => el.classList.remove('bought'), 500); }
  shopRefresh(); try { updateHud(0.2); } catch (err) {}
  toast(it.name + ' · ' + it.note, 1900);
  return true;
}
function shopRefresh() {
  const tokEl = shopEl.querySelector('.sh-tok b'); if (tokEl) tokEl.textContent = Math.floor(save.tokens);
  shopEl.querySelectorAll('.part').forEach((el) => {
    const p = SHOP_PARTS.find((x) => x.id === el.dataset.id); const lv = partLvl(p.id);
    el.querySelector('.lvl').textContent = lv >= 3 ? 'أعلى مستوى' : `مستوى ${lv} من 3`;
    el.querySelectorAll('.pips i').forEach((i, k) => { i.className = k < lv ? 'on' : ''; });
    el.querySelector('.part-fx').textContent = lv ? p.fx(lv) : 'لسه مش مركّبة';
    const b = el.querySelector('.buy');
    if (lv >= 3) { b.textContent = 'خلصت التطوير'; b.disabled = true; }
    else { const pr = p.prices[lv]; b.textContent = save.tokens >= pr ? `اشتري بـ ${pr} توكن` : `ناقصك ${Math.ceil(pr - save.tokens)} توكن`; b.disabled = save.tokens < pr; }
  });
}
function buyPart(p, el) {
  const lv = partLvl(p.id); if (lv >= 3) return;
  const pr = p.prices[lv]; if (save.tokens < pr) return;
  save.tokens -= pr; save.parts[p.id] = lv + 1; persist();
  try { cdef = defWithParts(save.sel); if (P.fuel > cdef.tank) P.fuel = cdef.tank; } catch (e) {}
  blip(880, 0.18, 'triangle', 0.4); blip(1180, 0.22, 'triangle', 0.32);
  if (el) { el.classList.add('bought'); setTimeout(() => el.classList.remove('bought'), 600); }
  shopRefresh();
  try { refreshGarage(); } catch (e) {}
  try { updateHud(0.2); } catch (e) {}
  toast(`${p.name} مستوى ${lv + 1}`, 1800);
  return true;
}
function openShop() {
  shopBackTo = state === 'drive' ? 'drive' : 'menu';
  if (state === 'drive') state = 'shop';
  shopOpen = true; shopRender(); shopRefresh(); shopEl.classList.remove('hidden');
}
function closeShop() {
  shopOpen = false; shopEl.classList.add('hidden');
  if (shopBackTo === 'drive' && state === 'shop') state = 'drive';
}
const shopNearBtn = document.createElement('button');
shopNearBtn.id = 'shopNear'; shopNearBtn.className = 'hidden'; shopNearBtn.textContent = '🔧 الورشة';
document.body.appendChild(shopNearBtn);
shopNearBtn.onclick = () => openShop();
// a shop button on the garage screen too, so the menu is not a dead end
const garageEl = $('garage');
if (garageEl) {
  const gs = document.createElement('button');
  gs.id = 'garageShop'; gs.textContent = '🔧 قطع الغيار';
  gs.onclick = () => { initAudio(); openShop(); };
  garageEl.appendChild(gs);
}

window.__game = { P, opt, save, updateFuelGuide, nearestStation, openMap, closeMap, drawMap, findRoute, refreshRoute, get route() { return routePath; }, get graph() { return roadGraph; }, get waypoint() { return waypoint; }, setWaypoint(x, z) { waypoint = { x, z }; if (save) { save.wp = waypoint; persist(); } }, districtAt, get districts() { return districts; }, build: BUILD, get parts() { return save.parts; }, get partLvl() { return partLvl; }, openShop, closeShop, buyPartById(id) { const p = SHOP_PARTS.find((x) => x.id === id); return buyPart(p); }, defWithParts, get hp() { return P.hp; }, damage(v) { applyDamage(v); }, get car() { return car; }, get daily() { return dailyNow(); }, renderer, simulate(sec){ let r=sec; while(r>0){ const st=Math.min(r,1/90); stepCar(st); r-=st; } return { vf:P.vf, kmh:Math.hypot(P.vx,P.vz)*3.6 }; }, get world() { return world; }, get traffic() { return traffic; }, startGame, toMenu, setShowCar, pickCar, inp, get state() { return state; }, set state(v) { state = v; }, get camMode() { return camMode; }, setCam(m) { camMode = m; applyCamMode(); }, get fps() { return fps; }, get simT() { return timeNow; }, get cam() { return camera; }, get ren() { return renderer; } };
boot();
