// World: roads, buildings, props, sky, lighting. Map data is real OpenStreetMap geometry (metres, x east / y north).
import * as THREE from './three.module.min.js';


function shopTex() {
  // real-looking Egyptian shop names, grouped by type, so signs read properly on the street
  const variants = [
    { awn: '#c8102e', sign: '#f7d34a', txt: '#1a1a1a', glass: '#20160e', name: 'بقالة الحاج سيد' },
    { awn: '#c8102e', sign: '#fdf6df', txt: '#3a1010', glass: '#1c1408', name: 'بقالة النور' },
    { awn: '#b8860b', sign: '#fff3c4', txt: '#2e2200', glass: '#171204', name: 'سوبر ماركت المدينة' },
    { awn: '#b8860b', sign: '#fffaf0', txt: '#33260a', glass: '#171204', name: 'سوبر ماركت الأمانة' },
    { awn: '#1f6fb2', sign: '#ffffff', txt: '#0b2f6b', glass: '#101820', name: 'صيدلية النور' },
    { awn: '#1f6fb2', sign: '#eaf4ff', txt: '#0b2f6b', glass: '#101820', name: 'صيدلية الشفاء' },
    { awn: '#1f6fb2', sign: '#f4fbff', txt: '#123a6b', glass: '#101820', name: 'صيدلية العزبي' },
    { awn: '#2f9d57', sign: '#f2f2f2', txt: '#124a2a', glass: '#1a1408', name: 'كافيه الأصيل' },
    { awn: '#2f9d57', sign: '#f7fff7', txt: '#0f4023', glass: '#1a1408', name: 'كافيه النخيل' },
    { awn: '#0f7d7d', sign: '#e6fffb', txt: '#04302e', glass: '#0c1616', name: 'مطعم البركة' },
    { awn: '#0f7d7d', sign: '#eefcfa', txt: '#04302e', glass: '#0c1616', name: 'مطعم الشرق' },
    { awn: '#e07b00', sign: '#fdf3d8', txt: '#3a2200', glass: '#1c1206', name: 'فرن التوفيق' },
    { awn: '#e07b00', sign: '#fff6e3', txt: '#3a2200', glass: '#1c1206', name: 'فرن الحرمين' },
    { awn: '#e07b00', sign: '#fff8e8', txt: '#3a2200', glass: '#1c1206', name: 'مخبز الصفا' },
    { awn: '#7b2fd9', sign: '#f6e9ff', txt: '#2c0b52', glass: '#141018', name: 'حلاق النخبة' },
    { awn: '#7b2fd9', sign: '#f8f0ff', txt: '#2c0b52', glass: '#141018', name: 'حلاق الأمل' },
    { awn: '#8a8f98', sign: '#d9dde3', txt: '#20242b', glass: '#0f1216', name: 'ورشة الأمانة' },
    { awn: '#8a8f98', sign: '#e4e8ee', txt: '#20242b', glass: '#0f1216', name: 'ورشة النصر' },
    { awn: '#8a8f98', sign: '#dfe4ea', txt: '#20242b', glass: '#0f1216', name: 'خراطة المحمدي' },
    { awn: '#00897b', sign: '#e9fffb', txt: '#053430', glass: '#0a1614', name: 'مكتبة الرسالة' },
    { awn: '#00897b', sign: '#eefcfa', txt: '#053430', glass: '#0a1614', name: 'مكتبة النهضة' },
    { awn: '#b71c1c', sign: '#ffe9e9', txt: '#4a0808', glass: '#1a0a0a', name: 'جزارة البركة' },
    { awn: '#b71c1c', sign: '#fff0f0', txt: '#4a0808', glass: '#1a0a0a', name: 'جزارة الحاج رجب' },
    { awn: '#6d4c41', sign: '#fff6e6', txt: '#33200f', glass: '#150f08', name: 'عطارة الشفاء' },
    { awn: '#6d4c41', sign: '#fff8ec', txt: '#33200f', glass: '#150f08', name: 'عطارة ابن سينا' },
    { awn: '#5e35b1', sign: '#f3ecff', txt: '#20084a', glass: '#120e18', name: 'كوافير ليلى' },
    { awn: '#5e35b1', sign: '#f6f0ff', txt: '#20084a', glass: '#120e18', name: 'كوافير سارة' },
    { awn: '#1565c0', sign: '#e8f2ff', txt: '#062a52', glass: '#0c1018', name: 'موبايلات السلام' },
    { awn: '#1565c0', sign: '#eef6ff', txt: '#062a52', glass: '#0c1018', name: 'موبايلات الفتح' },
    { awn: '#ef6c00', sign: '#fff4e3', txt: '#3d1c00', glass: '#181006', name: 'أجهزة كهربائية المصطفى' },
    { awn: '#ef6c00', sign: '#fff6e8', txt: '#3d1c00', glass: '#181006', name: 'أجهزة كهربائية النور' },
    { awn: '#455a64', sign: '#eef3f6', txt: '#1a252b', glass: '#0d1214', name: 'بطاريات النور' },
    { awn: '#455a64', sign: '#f0f5f8', txt: '#1a252b', glass: '#0d1214', name: 'بطاريات الشرق' },
    { awn: '#c2185b', sign: '#fff0f6', txt: '#4a0a22', glass: '#170c10', name: 'ملابس الأمل' },
    { awn: '#c2185b', sign: '#fff4f8', txt: '#4a0a22', glass: '#170c10', name: 'ملابس البنات' },
    { awn: '#c2185b', sign: '#fff0f6', txt: '#4a0a22', glass: '#170c10', name: 'أزياء سارة' },
    { awn: '#00695c', sign: '#e8fffb', txt: '#04302e', glass: '#0a1614', name: 'أسماك البحيرة' },
    { awn: '#00695c', sign: '#eefcfa', txt: '#04302e', glass: '#0a1614', name: 'فواكه وخضار النور' },
    { awn: '#2e7d32', sign: '#f1fff1', txt: '#123d12', glass: '#0c160c', name: 'خضار الأمانة' },
    { awn: '#2e7d32', sign: '#f4fff4', txt: '#123d12', glass: '#0c160c', name: 'فاكهة الصفا' },
    { awn: '#8d6e63', sign: '#fff7ee', txt: '#33220f', glass: '#150f08', name: 'أدوات منزلية المدينة' },
    { awn: '#8d6e63', sign: '#fffaf2', txt: '#33220f', glass: '#150f08', name: 'أواني الشعب' },
    { awn: '#546e7a', sign: '#eef5f8', txt: '#1a252b', glass: '#0d1214', name: 'حداد الأمانة' },
    { awn: '#546e7a', sign: '#f0f6f9', txt: '#1a252b', glass: '#0d1214', name: 'نجارة النصر' },
    { awn: '#0277bd', sign: '#e9f5ff', txt: '#062a52', glass: '#0c1018', name: 'كمبيوتر النهضة' },
    { awn: '#0277bd', sign: '#eef8ff', txt: '#062a52', glass: '#0c1018', name: 'خدمات نت المدينة' },
    { awn: '#ad1457', sign: '#fff1f7', txt: '#4a0a22', glass: '#170c10', name: 'حلويات الأصيل' },
    { awn: '#ad1457', sign: '#fff4f9', txt: '#4a0a22', glass: '#170c10', name: 'حلويات الشرق' },
    { awn: '#f9a825', sign: '#3a2a00', txt: '#fffbe8', glass: '#171204', name: 'عصائر البركة' },
    { awn: '#f9a825', sign: '#3a2a00', txt: '#fffbe8', glass: '#171204', name: 'عصير الشفاء' },
    { awn: '#37474f', sign: '#eceff1', txt: '#1a252b', glass: '#0d1214', name: 'قطع غيار السيد' },
    { awn: '#37474f', sign: '#eff2f4', txt: '#1a252b', glass: '#0d1214', name: 'إطارات السلام' },
    { awn: '#00695c', sign: '#e8fffb', txt: '#04302e', glass: '#0a1614', name: 'مطعم السمك' },
    { awn: '#558b2f', sign: '#f6ffe8', txt: '#243d0c', glass: '#0c160c', name: 'بقالة الأمانة' },
    { awn: '#6a1b9a', sign: '#f6ecff', txt: '#2c0b52', glass: '#141018', name: 'تجميل رنا' },
    { awn: '#283593', sign: '#eaefff', txt: '#0b1a52', glass: '#0c1018', name: 'صرافة النور' },
    { awn: '#00838f', sign: '#e6fbff', txt: '#04303a', glass: '#0a1614', name: 'مكتبة الأمل' },
    { awn: '#bf360c', sign: '#fff0e8', txt: '#3d1400', glass: '#180a06', name: 'مشويات الشرق' },
    { awn: '#bf360c', sign: '#fff3ec', txt: '#3d1400', glass: '#180a06', name: 'كشري التوفيق' },
    { awn: '#4527a0', sign: '#f2eeff', txt: '#20084a', glass: '#120e18', name: 'تعليم قيادة المدينة' },
    { awn: '#1b5e20', sign: '#eeffef', txt: '#0d3a12', glass: '#0c160c', name: 'بذور ومبيدات الصفا' },
    { awn: '#4e342e', sign: '#fff8f0', txt: '#2a1a12', glass: '#150f08', name: 'مفاتيح وشماريخ' },
    { awn: '#1565c0', sign: '#eaf3ff', txt: '#062a52', glass: '#0c1018', name: 'أكسسوارات موبايل الأمل' },
  ];
  const CW = 256, CH = 256, COLS = 8, ROWS = 8;
  const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  variants.forEach((v, i) => {
    const ox = (i % COLS) * CW, oy = Math.floor(i / COLS) * CH;
    x.save(); x.translate(ox, oy);
    x.fillStyle = '#2a2620'; x.fillRect(0, 0, CW, CH);
    x.fillStyle = v.sign; x.fillRect(0, 0, CW, 74);
    // name sized to fit the band
    let fs = 42; const nm = v.name;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    do { x.font = 'bold ' + fs + 'px "Noto Naskh Arabic", Tahoma, sans-serif'; fs -= 2; } while (x.measureText(nm).width > CW - 18 && fs > 18);
    x.fillStyle = v.txt; x.fillText(nm, CW / 2, 38);
    x.fillStyle = v.awn; x.fillRect(0, 74, CW, 16);
    for (let q = 0; q < 8; q++) { x.fillStyle = q % 2 ? v.awn : '#f4f1e6'; x.fillRect(q * 32, 90, 32, 18); }
    const g = x.createLinearGradient(0, 108, 0, CH); g.addColorStop(0, v.glass); g.addColorStop(0.55, '#241a10'); g.addColorStop(1, '#0d0b08');
    x.fillStyle = g; x.fillRect(10, 108, CW - 20, CH - 120);
    x.fillStyle = 'rgba(255,214,150,0.5)';
    x.fillRect(26, 132, 60, 44); x.fillRect(CW - 96, 132, 62, 44);
    x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(10, 108, CW - 20, 6);
    for (let m = 0; m < 3; m++) { x.fillStyle = '#3b3730'; x.fillRect(10 + m * ((CW - 20) / 3), 108, 5, CH - 120); }
    x.fillStyle = '#3b3730'; x.fillRect(0, CH - 12, CW, 12);
    x.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, cols: COLS, rows: ROWS, count: variants.length, awn: variants.map((v) => v.awn) };
}

export const ROAD_W = [14, 10, 8, 5.6];
const CELL = 40;

function rng(seed) { let n = seed >>> 0; return () => { n = (n + 0x6d2b79f5) >>> 0; let t = n; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

function asphaltTex(marked) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = marked ? '#3a3c41' : '#424347'; x.fillRect(0, 0, w, h);
    const r = rng(marked ? 7 : 9);
    // aggregate
    for (let i = 0; i < 6000; i++) { const v = 44 + r() * 46; x.fillStyle = `rgba(${v},${v},${v + 5},${0.22 + r() * 0.3})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    // repaved patches with a tar seam round the edge
    for (let i = 0; i < 6; i++) {
      const px = r() * w, py = r() * h, pw = 34 + r() * 78, ph = 24 + r() * 62;
      x.fillStyle = `rgba(${44 + r() * 12},${45 + r() * 12},${49 + r() * 12},0.38)`; x.fillRect(px, py, pw, ph);
      x.strokeStyle = 'rgba(14,14,16,0.45)'; x.lineWidth = 2; x.strokeRect(px, py, pw, ph);
      x.strokeStyle = 'rgba(96,96,100,0.22)'; x.lineWidth = 1; x.strokeRect(px + 3, py + 3, pw - 6, ph - 6);
      for (let q = 0; q < 26; q++) { x.fillStyle = `rgba(${70 + r() * 40},${70 + r() * 40},${74 + r() * 40},0.16)`; x.fillRect(px + r() * pw, py + r() * ph, 2, 2); }
    }
    // long meandering cracks
    for (let i = 0; i < 10; i++) {
      x.strokeStyle = `rgba(16,16,18,${0.4 + r() * 0.3})`; x.lineWidth = 1 + r() * 1.4; x.beginPath();
      let cx2 = r() * w, cy2 = r() * h; x.moveTo(cx2, cy2);
      for (let q = 0; q < 7; q++) { cx2 += (r() - 0.5) * 34; cy2 += (r() - 0.5) * 34; x.lineTo(cx2, cy2); }
      x.stroke();
    }
    // potholes: dark bowl with a pale broken rim
    for (let i = 0; i < 5; i++) {
      const ox = r() * w, oy = r() * h, rad = 5 + r() * 11;
      const g2 = x.createRadialGradient(ox, oy, 0, ox, oy, rad);
      g2.addColorStop(0, 'rgba(8,8,10,0.85)'); g2.addColorStop(0.7, 'rgba(18,18,20,0.6)'); g2.addColorStop(1, 'rgba(120,116,108,0.22)');
      x.fillStyle = g2; x.beginPath(); x.arc(ox, oy, rad, 0, 7); x.fill();
    }
    // wheel paths: two darker polished bands
    const band = (u0, u1, a) => { const g3 = x.createLinearGradient(w * u0, 0, w * u1, 0); g3.addColorStop(0, 'rgba(20,20,22,0)'); g3.addColorStop(0.5, `rgba(20,20,22,${a})`); g3.addColorStop(1, 'rgba(20,20,22,0)'); x.fillStyle = g3; x.fillRect(w * u0, 0, w * (u1 - u0), h); };
    band(0.20, 0.42, 0.20); band(0.58, 0.80, 0.20);
    // oil drips down the centre
    for (let i = 0; i < 7; i++) { const ox = w * (0.46 + r() * 0.08), oy = r() * h, rad = 3 + r() * 7; const g2 = x.createRadialGradient(ox, oy, 0, ox, oy, rad); g2.addColorStop(0, 'rgba(10,10,12,0.55)'); g2.addColorStop(1, 'rgba(10,10,12,0)'); x.fillStyle = g2; x.beginPath(); x.arc(ox, oy, rad, 0, 7); x.fill(); }
    // NO painted lane markings in the asphalt any more: a texture that tiles along the way
    // carries its centre line straight through every junction. The lines are real geometry now
    // (buildLaneLines) so they can stop where a junction starts.
    x.fillStyle = 'rgba(180,170,150,0.16)'; x.fillRect(0, 0, 6, h); x.fillRect(w - 6, 0, 6, h);
  }, true);
}

// big, soft, low-frequency wear laid over the whole carriageway: long oil trails,
// tyre polish and patch ghosting that reads at driving distance
function wearTex() {
  return canvasTex(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const r = rng(19);
    const band = (u0, u1, a) => { const g = x.createLinearGradient(w * u0, 0, w * u1, 0); g.addColorStop(0, 'rgba(16,16,18,0)'); g.addColorStop(0.5, `rgba(16,16,18,${a})`); g.addColorStop(1, 'rgba(16,16,18,0)'); x.fillStyle = g; x.fillRect(w * u0, 0, w * (u1 - u0), h); };
    band(0.16, 0.40, 0.17); band(0.60, 0.84, 0.17);
    band(0.44, 0.56, 0.09);
    // Patch ghosting, soft-edged. u spans the road width and v spans 46 m of its length, so a
    // 230x130 px rectangle was a 4 x 12 m slab with a hard outline, repeated every 46 m: the
    // driver read it as a stray light band lying across the carriageway. A radial falloff has
    // no edge to read, and the repeat stops announcing itself.
    for (let i = 0; i < 10; i++) {
      const px = r() * w, py = r() * h, pw = 60 + r() * 170, ph = 40 + r() * 130;
      const a = 0.10 + r() * 0.10, cx2 = px + pw / 2, cy2 = py + ph / 2;
      const g2 = x.createRadialGradient(cx2, cy2, 2, cx2, cy2, Math.max(pw, ph) / 2);
      g2.addColorStop(0, `rgba(26,27,31,${a})`); g2.addColorStop(0.55, `rgba(28,29,33,${a * 0.5})`); g2.addColorStop(1, 'rgba(28,29,33,0)');
      x.fillStyle = g2; x.beginPath(); x.ellipse(cx2, cy2, pw / 2, ph / 2, 0, 0, 7); x.fill();
    }
    // small, hard-edged oil drips instead of 26 big soft discs: a soft dark disc on the asphalt
    // reads as a blob shadow with nothing above it casting one
    for (let i = 0; i < 14; i++) {
      const ox = r() * w, oy = r() * h, rad = 3 + r() * 7;
      x.fillStyle = `rgba(12,11,13,${0.22 + r() * 0.2})`; x.beginPath(); x.ellipse(ox, oy, rad, rad * (0.5 + r() * 0.6), r() * 3, 0, 7); x.fill();
      x.fillStyle = 'rgba(120,112,100,0.10)'; x.beginPath(); x.ellipse(ox, oy, rad + 2, rad * 0.9, 0, 0, 7); x.fill();
    }
    // dust blown onto the edges - kept faint: at 0.30 these read as grey smudges lying on the
    // road with nothing making them, the same complaint as the old soft shadow blobs
    for (const u of [0, 1]) { const g = x.createLinearGradient(w * u, 0, w * (u ? 0.88 : 0.12), 0); g.addColorStop(0, 'rgba(198,184,158,0.13)'); g.addColorStop(1, 'rgba(198,184,158,0)'); x.fillStyle = g; x.fillRect(u ? w * 0.88 : 0, 0, w * 0.12, h); }
  }, true);
}

const PAVE_Y = 0.24;   // top of the raised pavement ribbon
function groundTex() {
  return canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#8d877c'; x.fillRect(0, 0, w, h);
    const r = rng(3);
    // broad dirt / dust patches
    for (let i = 0; i < 260; i++) {
      const cx = r() * w, cy = r() * h, rad = 8 + r() * 44;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const tone = r();
      const col = tone < 0.4 ? '158,152,140' : tone < 0.7 ? '126,120,110' : '184,178,166';
      g.addColorStop(0, `rgba(${col},${0.10 + r() * 0.22})`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill();
    }
    // gravel and grit
    for (let i = 0; i < 14000; i++) { const v = 120 + r() * 90; x.fillStyle = `rgba(${v},${v - 8},${v - 26},${0.16 + r() * 0.34})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    // sparse dry grass clumps
    for (let i = 0; i < 420; i++) { const g2 = r(); if (g2 > 0.45) continue; x.fillStyle = `rgba(${96 + r() * 26},${100 + r() * 24},${64 + r() * 20},${0.14 + r() * 0.2})`; const px = r() * w, py = r() * h; x.fillRect(px, py, 2 + r() * 6, 2 + r() * 5); }
    // cracked concrete / plaster debris
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${200 + r() * 40},${196 + r() * 40},${186 + r() * 40},${0.12 + r() * 0.2})`; x.fillRect(r() * w, r() * h, 3 + r() * 12, 2 + r() * 7); }
  }, true);
}
function facadeTex() {
  const draw = (lit) => (x, w, h) => {
    x.fillStyle = lit ? '#000' : '#fff'; x.fillRect(0, 0, w, h);
    const r = rng(lit ? 11 : 5);
    // 4x4 cells on a 512 atlas: one tile now covers 24 m of facade and 4 floors, so the same
    // four windows no longer repeat twice across a 12 m wall - the repeat line the player could
    // see down the middle of the building. Sixteen different windows per tile instead of eight.
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 8; cx++) {
      const px = cx * 64 + 14, py = cy * 128 + 30;
      if (lit) {
        const on = r();
        if (on < 0.45) {
          x.fillStyle = on < 0.30 ? '#ffd890' : on < 0.40 ? '#ffe9c0' : '#bfe0ff';
          x.fillRect(px, py, 36, 56);
          // curtain / blind shadow inside lit window
          x.fillStyle = 'rgba(90,60,20,0.35)'; x.fillRect(px, py, 36, 6 + r() * 14);
          x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(px + 2, py + 2, 14, 20);
        }
      } else {
        // light plaster surround around dark glass. This texture is multiplied by the wall tint,
        // so a dark frame turned every window on the brick and terracotta facades into one more
        // dark blob and the whole building read as a blank rectangle from the chase camera.
        x.fillStyle = '#a49b8c'; x.fillRect(px - 7, py - 7, 50, 70);
        x.fillStyle = '#f2eee2'; x.fillRect(px - 5, py - 5, 46, 66);
        x.fillStyle = '#39424b'; x.fillRect(px, py, 36, 56);
        x.fillStyle = '#a8bccc'; x.fillRect(px + 2, py + 2, 32, 21);
        x.fillStyle = '#6c7a86'; x.fillRect(px + 2, py + 25, 32, 29);
        x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(px + 4, py + 3, 12, 19);
        x.fillStyle = '#3f474f'; x.fillRect(px + 16, py, 3, 56);
        // a 12 cm recess, painted: shadow under the lintel, a lit sill, jambs falling off toward
        // the glass. The opening used to be flat paint on a flat wall, which is what made a near
        // facade read as cardboard. This costs no vertices at all.
        x.fillStyle = 'rgba(26,24,20,0.62)'; x.fillRect(px, py, 36, 7);
        x.fillStyle = 'rgba(255,252,238,0.34)'; x.fillRect(px, py + 50, 36, 6);
        x.fillStyle = 'rgba(38,36,32,0.38)'; x.fillRect(px, py, 3, 56); x.fillRect(px + 33, py, 3, 56);
        x.fillStyle = 'rgba(18,16,14,0.5)'; x.fillRect(px + 3, py + 7, 30, 3);
        x.fillStyle = '#d3d6d9'; x.fillRect(px - 6, py + 55, 48, 5);
        x.fillStyle = 'rgba(60,55,45,0.16)'; x.fillRect(px - 4, py + 60, 44, 10 + r() * 18);
        // occasional closed shutter / mashrabiya screen
        if (r() < 0.16) { x.fillStyle = '#8b8f7e'; x.fillRect(px, py, 36, 56); x.fillStyle = 'rgba(40,44,36,0.45)'; for (let q = 0; q < 12; q++) x.fillRect(px, py + q * 4.6, 36, 2); }
        // AC unit beside the window
        if (r() < 0.4) { const ay = py + 24 + r() * 20; x.fillStyle = '#cfd2cc'; x.fillRect(px + 38, ay, 18, 12); x.fillStyle = '#9aa09a'; x.fillRect(px + 39, ay + 2, 16, 8); x.fillStyle = 'rgba(70,70,66,0.5)'; x.fillRect(px + 38, ay + 12, 18, 2); }
        // laundry line under the window
        if (r() < 0.22) { x.strokeStyle = 'rgba(90,80,70,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px - 2, py + 70); x.lineTo(px + 38, py + 68); x.stroke(); for (let q = 0; q < 3; q++) { x.fillStyle = ['#dfe6ee', '#d96a5a', '#7f9fc0'][Math.floor(r() * 3)]; x.fillRect(px + 4 + q * 11, py + 69, 6, 9); } }
      }
    }
    if (!lit) {
      x.fillStyle = 'rgba(0,0,0,0.07)'; for (let i = 0; i < 700; i++) x.fillRect(r() * w, r() * h, 2, 2 + r() * 8);
      // plaster patches and grime streaks running down the wall
      for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${150 + r() * 60},${144 + r() * 56},${130 + r() * 50},${0.10 + r() * 0.16})`; x.fillRect(r() * w, r() * h, 6 + r() * 40, 6 + r() * 30); }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(70,64,54,${0.05 + r() * 0.09})`; x.fillRect(r() * w, r() * h, 2 + r() * 5, 20 + r() * 70); }
    }
  };
  // 512x512 = 8 windows across 24 m and 4 floors of them: the tile repeats every 24 m, not
  // every 12 m, and every one of the 32 windows in it is drawn with its own AC, laundry,
  // shutter and glass tint. Two facades side by side no longer look like the same stamp.
  return [canvasTex(512, 512, draw(false), true), canvasTex(512, 512, draw(true), true)];
}

export class World {
  constructor(scene, map, quality) {
    this.scene = scene; this.q = quality; this.map = map;
    this.segs = new Map(); this.bGrid = new Map(); this.buildings = [];
    this.lampMeshes = []; this.glowMeshes = [];
    // the open run: 1 km of the east road, no buildings within 26 m of the centreline
    this.openRun = { x0: 3400, z0: -911, x1: 2400, z1: -1020, half: 26 };
    this.shop = shopTex();
    this.polys = map.roads.map(([cls, nm, br, det, pts], i) => ({ i, cls, nm, br, det, pts }));
    // map data uses y = north; the world uses z = south, so flip the sign on everything
    this.landmarks = (map.landmarks || []).map((l) => ({ n: l.n, t: l.t, x: l.x, z: -l.z }));
    this.towns = (map.towns || []).map((t) => ({ n: t.n, x: t.x, z: -t.z }));
    this.names = map.names;
    // convert to three coordinates: z = -y
    for (const p of this.polys) { const a = new Float32Array(p.pts.length); for (let i = 0; i < a.length; i += 2) { a[i] = p.pts[i]; a[i + 1] = -p.pts[i + 1]; } p.xz = a; }
    // canal segments, so nothing is built on top of the water
    this.waterSegs = [];
    for (const poly of (map.water || [])) {
      for (let i = 0; i + 3 < poly.length; i += 2) {
        this.waterSegs.push([poly[i], -poly[i + 1], poly[i + 2], -poly[i + 3]]);
      }
    }
    // world build timing, stage by stage: a load time is a player-facing number, so it is
    // measured rather than guessed. Read it as world.timings.
    const _t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const _tm = [];
    const mark = (nm) => _tm.push([nm, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - _t0)]);
    this.indexRoads(); mark('roads-indexed');
    this.buildGround(); mark('ground');
    this.buildRoads(); mark('roads');
    this.buildLaneLines(); mark('lanes');
    this.buildWater(map.water || []);
    this.buildSea(); mark('water');
    this.buildBuildings(); mark('buildings');
    this.buildProps(); mark('props');
    const qs = (typeof location !== 'undefined' ? location.search : '');
    if (!qs.includes('nopeople')) this.buildPeople(); mark('people');
    this.buildSky();
    this.buildLights();
    this.buildStations();
    this.buildLandmarks(); this.buildOpenRunSign(); mark('end');
    this.timings = _tm;
  }

  /* Canals, from the same OSM extract as the roads: real geometry, not a decorative strip.
     A ribbon of water between two concrete banks, drawn just below road level so a road that
     crosses it reads as a bridge. */
  buildWater(list) {
    if (!list || !list.length) return;
    // Water sits a few centimetres above the ground plane (there is no terrain mesh to dig
    // into) but below pavement height, so from a car it reads as a channel between kerbs.
    const W = 6.5, BANK = 1.3, Y = 0.09, BY = 0.32, TOP = 0.32;
    // Small tileable ripple normal map, generated once: it breaks the sky reflection into
    // moving glints, which is what makes a flat strip read as water from the driver's seat.
    const ripple = (() => {
      const S = 64, d = new Uint8Array(S * S * 4);
      // smooth value noise, not a sine grid: a periodic pattern reads as paving tiles
      const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
      const vnoise = (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
      };
      const H = (x, y) => vnoise(x * 0.35, y * 0.35) * 0.6 + vnoise(x * 0.8, y * 0.8) * 0.3 + vnoise(x * 1.7, y * 1.7) * 0.1;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const e = 0.5, dx = (H(x + e, y) - H(x - e, y)) / (2 * e), dy = (H(x, y + e) - H(x, y - e)) / (2 * e);
        let nx = -dx * 0.4, ny = -dy * 0.4, nz = 1; const L = Math.hypot(nx, ny, nz);
        const i = (y * S + x) * 4;
        d[i] = Math.round((nx / L * 0.5 + 0.5) * 255); d[i + 1] = Math.round((ny / L * 0.5 + 0.5) * 255);
        d[i + 2] = Math.round((nz / L * 0.5 + 0.5) * 255); d[i + 3] = 255;
      }
      const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
    })();
    // Canal water at street level. The level is not what makes water read as water from a
    // car: the reflection is. A Fresnel term turns the surface into a mirror at grazing
    // angles (which is every angle you see a canal at from a driver's seat) and into dark
    // green when you look straight down. Sun glitter rides the ripples, and the ripples move
    // with the car: stopped means still water.
    this.waterMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 }, uSpeed: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.45, 0.75, 0.3) },
        uSkyTop: { value: new THREE.Color(0x3d7fd4) }, uSkyHor: { value: new THREE.Color(0xbfdcf5) },
        uFogColor: { value: new THREE.Color(0xc6dcee) }, uFogNear: { value: 95 }, uFogFar: { value: 1300 },
        uDeep: { value: new THREE.Color(0x0a2b2c) }, uShallow: { value: new THREE.Color(0x2c7d74) },
      },
      vertexShader: `
        varying vec3 vW;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec3 vW;
        uniform float uTime, uSpeed, uFogNear, uFogFar;
        uniform vec3 uSunDir, uSkyTop, uSkyHor, uFogColor, uDeep, uShallow;
        float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        vec2 slope(vec2 p) {
          float e = 0.35;
          vec2 o1 = vec2(0.0, uTime * 0.85), o2 = vec2(uTime * 0.55, 0.0);
          float a = (n2(p * 1.7 + vec2(e, 0.0) + o1) - n2(p * 1.7 + o1)) / e;
          float b = (n2(p * 1.7 + vec2(0.0, e) + o1) - n2(p * 1.7 + o1)) / e;
          float c = (n2(p * 3.4 + vec2(e, 0.0) - o2) - n2(p * 3.4 - o2)) / e;
          float d = (n2(p * 3.4 + vec2(0.0, e) - o2) - n2(p * 3.4 - o2)) / e;
          return vec2(a + c, b + d) * 0.5;
        }
        void main() {
          vec3 V = normalize(cameraPosition - vW);
          float chop = 0.12 + 0.88 * clamp(uSpeed / 14.0, 0.0, 1.0);
          vec2 sl = slope(vW.xz * 0.9) * chop;
          vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
          float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
          fres = clamp(0.04 + fres * 1.05, 0.0, 1.0);
          vec3 R = reflect(-V, N);
          vec3 sky = mix(uSkyHor, uSkyTop, clamp(R.y, 0.0, 1.0));
          vec3 water = mix(uDeep, uShallow, clamp(0.30 + 0.55 * N.y, 0.0, 1.0));
          vec3 col = mix(water, sky, fres);
          float sp = pow(max(dot(R, normalize(uSunDir)), 0.0), 200.0);
          col += vec3(1.0, 0.95, 0.84) * sp * (0.45 + 0.55 * clamp(uSpeed / 12.0, 0.0, 1.0));
          float d = length(cameraPosition - vW);
          col = mix(col, uFogColor, clamp((d - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.bankMat = new THREE.MeshStandardMaterial({ color: 0x8a877c, roughness: 0.95, metalness: 0.04, side: THREE.DoubleSide });
    // the inside of a culvert: near-black, so the mouth reads as a hole and not a wall
    this.culvertMat = new THREE.MeshStandardMaterial({ color: 0x17170f, roughness: 1, metalness: 0, side: THREE.DoubleSide });
    const wpos = [], wuv = [], widx = [], bpos = [], bidx = [], dpos = [], didx = [];
    const strip = (pos, idx, pts, inner, outer, y) => {
      const base = pos.length / 3;
      const yAt = typeof y === 'function' ? y : () => y;
      for (const [x, z, nx, nz] of pts) {
        const yy = yAt(x, z);
        pos.push(x + nx * inner, yy, z + nz * inner, x + nx * outer, yy, z + nz * outer);
      }
      for (let i = 0; i < pts.length - 1; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    };
    let skippedPts = 0;
    for (const poly of list) {
      const n = poly.length / 2;
      if (n < 2) continue;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const x = poly[i * 2], z = -poly[i * 2 + 1];
        const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
        let tx = poly[i1 * 2] - poly[i0 * 2], tz = -(poly[i1 * 2 + 1] - poly[i0 * 2 + 1]);
        const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        pts.push([x, z, -tz, tx]);
      }
      // The canal never crosses a road. OSM polylines do cross roads (221 of them on this
      // extract), and drawing water and asphalt at one level put a water sheet on top of the
      // traffic lanes. Wherever the ribbon would run over asphalt it stops, so at every
      // crossing the road wins and the water goes under it.
      // The canal does not stop at a road and it does not run over one: it dives. Near a
      // crossing the water surface ramps down to 2.5 m below street level and passes under
      // the asphalt, so the road stays clean and the canal reads as a culvert mouth.
      const DROP = -2.5, LEVEL = Y;
      // Dip by distance ALONG the canal from a crossing, not by distance to the nearest
      // road: a canal that runs beside a street is 3 m from asphalt all day long and would
      // have been dragged 1.7 m underground if the road distance drove the ramp.
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const onRoad = pts.map(([x, z]) => this.roadAt(x, z).d <= 0.6);
      const yByPt = pts.map((_, i) => {
        let best = 1e9;
        for (let j = 0; j < pts.length; j++) if (onRoad[j]) { const d = Math.abs(cum[j] - cum[i]); if (d < best) best = d; }
        if (best === 1e9) return LEVEL;
        if (best <= 0.5) return DROP;
        if (best >= 5) return LEVEL;
        const t = (best - 0.5) / 4.5;
        return DROP + (LEVEL - DROP) * (t * t * (3 - 2 * t));
      });
      const yMap = new Map();
      pts.forEach((q, i) => yMap.set(q[0].toFixed(2) + ',' + q[1].toFixed(2), yByPt[i]));
      const yAt = (x, z) => { const v = yMap.get(x.toFixed(2) + ',' + z.toFixed(2)); return v === undefined ? LEVEL : v; };
      this._canalYAt = yAt;
      const runs = [pts];
      let skippedPts = 0;
      for (const rp of runs) {
        const m = rp.length;
        const wb = wpos.length / 3;
        let dist = 0;
        for (let i = 0; i < m; i++) {
          const [x, z, nx, nz] = rp[i];
          if (i) dist += Math.hypot(x - rp[i - 1][0], z - rp[i - 1][1]);
          const v = dist / 1.5;
          const yy = yAt(x, z);
          wpos.push(x + nx * W / 2, yy, z + nz * W / 2, x - nx * W / 2, yy, z - nz * W / 2);
          wuv.push(0, v, 3.5, v);
        }
        for (let i = 0; i < m - 1; i++) { const a = wb + i * 2; widx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        // The concrete rim is capped 10 cm under the asphalt: where the canal dives the rim
        // would otherwise climb back above the road and draw a light-grey band across the
        // traffic lanes. Under the asphalt it is invisible and the road always wins.
        const bankTop = (x, z) => Math.min(yAt(x, z) + 0.23, -0.10);
        strip(bpos, bidx, rp, W / 2, W / 2 + BANK, bankTop);
        strip(bpos, bidx, rp, -W / 2, -(W / 2 + BANK), bankTop);
        // the kerb face: a vertical step from the bank top down to the water line
        for (const sgn of [1, -1]) {
          const base = bpos.length / 3;
          for (const [x, z, nx, nz] of rp) {
            const ex = x + nx * sgn * W / 2, ez = z + nz * sgn * W / 2;
            const yy = yAt(x, z);
            bpos.push(ex, bankTop(x, z), ez, ex, yy, ez);
          }
          for (let i = 0; i < m - 1; i++) { const a2 = base + i * 2; bidx.push(a2, a2 + 1, a2 + 2, a2 + 1, a2 + 3, a2 + 2); }
        }
      }
      // Culvert mouths: the water does not just fade out under the asphalt. At each end of a
      // dip the trench is closed by a concrete headwall with a dark opening at the waterline,
      // so the canal visibly runs into a hole and the road above reads as a bridge slab.
      const dipEnds = [];
      for (let i = 1; i < pts.length; i++) {
        const a = yByPt[i - 1] <= DROP + 0.06, b2 = yByPt[i] <= DROP + 0.06;
        if (b2 && !a) dipEnds.push([i, -1]);
        if (a && !b2) dipEnds.push([i - 1, 1]);
      }
      for (const [i, sgn] of dipEnds) {
        const [x, z, nx, nz] = pts[i];
        const top = -0.06, bottom = -3.6, open = Math.min(yByPt[i] + 0.45, top - 0.2);
        const face = (arr, idxArr, u0, u1, y0, y1) => {
          const base2 = arr.length / 3;
          const P = (u, yy) => [x + nx * u, yy, z + nz * u];
          arr.push(...P(u0, y1), ...P(u1, y1), ...P(u1, y0), ...P(u0, y0));
          idxArr.push(base2, base2 + 1, base2 + 2, base2, base2 + 2, base2 + 3);
        };
        face(bpos, bidx, -(W / 2 + BANK), -W / 2, bottom, top);   // left jamb
        face(bpos, bidx, W / 2, W / 2 + BANK, bottom, top);       // right jamb
        face(bpos, bidx, -W / 2, W / 2, open, top);               // lintel above the opening
        face(dpos, didx, -W / 2, W / 2, bottom, open);            // the dark hole itself
        this.culvertCount = (this.culvertCount || 0) + 1;
        (this.culvertMouths = this.culvertMouths || []).push([x, z, nz * sgn, -nx * sgn]);
      }
    }
    // Flat horizontal ribbons: normals are forced straight up so the surface never goes
    // dark or invisible because of the direction the source polyline happens to run.
    const mk = (pos, idx, mat, uv) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      const nrm = new Float32Array(pos.length);
      for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
    };
    this.waterTris = widx.length / 3;
    this.waterPoints = wpos.length / 6;      // canal points actually drawn
    this.waterSkipped = skippedPts;          // points dropped because a road runs there
    this.scene.add(mk(wpos, widx, this.waterMat, wuv));
    this.scene.add(mk(bpos, bidx, this.bankMat));
    if (dpos.length) this.scene.add(mk(dpos, didx, this.culvertMat));
  }

  /* drift the ripple field so the reflections on the water keep moving */
  /* the canal surface: the ripples drift faster the faster the car moves, and the sky
     colours follow the time of day, so the reflection never disagrees with the sky */
  tickWater(dt, speed) {
    const m = this.waterMat;
    if (!m || !m.uniforms) return;
    const u = m.uniforms;
    const v = Math.max(0, Math.min(40, speed || 0));
    u.uSpeed.value += (v - u.uSpeed.value) * Math.min(1, dt * 2.5);
    u.uTime.value += dt * (0.45 + u.uSpeed.value * 0.06);
    const sky = this.skyMat && this.skyMat.uniforms;
    if (sky && sky.top) { u.uSkyTop.value.copy(sky.top.value); u.uSkyHor.value.copy(sky.hor.value); }
    const fog = this.scene.fog;
    if (fog) { u.uFogColor.value.copy(fog.color); u.uFogNear.value = fog.near; u.uFogFar.value = fog.far; }
    if (sky && sky.sunDir) u.uSunDir.value.copy(sky.sunDir.value);
  }

  /* A sea on the horizon. There is no coastline in a 36 km inland town, so this is a horizon
     band that follows the camera: it is drawn over the ground plane and behind every building,
     and it fades into the sky at the top and into the haze at the bottom. */
  /* The sea, placed honestly. Shebin El Kom sits in the middle of the Delta and the nearest
     coast is ~60 km away, so a wide band on the horizon is a lie: it reads as an island.
     What is here is a flat sheet at exactly ground level, 15-18 km out, past the 26 km
     ground plane. With fog far at 1.3 km and the camera far plane at 3.2 km it never
     reaches the eye, which is the point: better no sea than a wrong one. */
  buildSea() {
    const geo = new THREE.RingGeometry(15000, 18000, 64, 1);
    this.seaMat = new THREE.MeshBasicMaterial({ color: 0x8fb6cf, fog: true, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, this.seaMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0;            // ground level: no wall above the horizon, so no band
    mesh.frustumCulled = false;
    mesh.renderOrder = -20;
    this.scene.add(mesh); this.sea = mesh;
  }

  tickSea() { /* static: a flat sheet at ground level has nothing to animate */ }

  /* distance from a point to the nearest canal centre line.
     This was the single biggest cost in the whole world build: 2.85 s of 8.0 s, because it walked
     every canal segment for every building candidate and allocated an array iterator each time.
     The segments are bucketed into 100 m cells once, so a query touches a handful of them. */
  _waterIndex() {
    if (this._wIdx) return this._wIdx;
    const idx = new Map();
    for (const w of this.waterSegs) {
      const x0 = w[0], z0 = w[1], x1 = w[2], z1 = w[3];
      const minx = Math.min(x0, x1), maxx = Math.max(x0, x1), minz = Math.min(z0, z1), maxz = Math.max(z0, z1);
      const rec = [x0, z0, x1, z1, minx, minz, maxx, maxz];
      for (let cx = Math.floor(minx / 100); cx <= Math.floor(maxx / 100); cx++) for (let cz = Math.floor(minz / 100); cz <= Math.floor(maxz / 100); cz++) {
        const k = cx * 100003 + cz; let l = idx.get(k); if (!l) idx.set(k, l = []); l.push(rec);
      }
    }
    this._wIdx = idx; return idx;
  }

  distToWater(x, z) {
    if (!this.waterSegs.length) return 1e9;
    const idx = this._waterIndex();
    const cx = Math.floor(x / 100), cz = Math.floor(z / 100);
    let best = 1e9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = idx.get((cx + i) * 100003 + (cz + j)); if (!l) continue;
      for (const r of l) {
        if (x < r[4] - best || x > r[6] + best || z < r[5] - best || z > r[7] + best) continue;
        const dx = r[2] - r[0], dz = r[3] - r[1], L2 = dx * dx + dz * dz;
        const t = L2 ? Math.max(0, Math.min(1, ((x - r[0]) * dx + (z - r[1]) * dz) / L2)) : 0;
        const ddx = x - (r[0] + t * dx), ddz = z - (r[1] + t * dz);
        const d = Math.sqrt(ddx * ddx + ddz * ddz);
        if (d < best) best = d;
      }
    }
    return best;
  }

  indexRoads() {
    for (const p of this.polys) {
      const a = p.xz; const w = ROAD_W[p.cls];
      for (let k = 0; k < a.length / 2 - 1; k++) {
        const x0 = a[k * 2], z0 = a[k * 2 + 1], x1 = a[k * 2 + 2], z1 = a[k * 2 + 3];
        const seg = { x0, z0, x1, z1, w, cls: p.cls, nm: p.nm, p: p.i, det: p.det };
        const minx = Math.min(x0, x1) - w, maxx = Math.max(x0, x1) + w, minz = Math.min(z0, z1) - w, maxz = Math.max(z0, z1) + w;
        for (let cx = Math.floor(minx / CELL); cx <= Math.floor(maxx / CELL); cx++) for (let cz = Math.floor(minz / CELL); cz <= Math.floor(maxz / CELL); cz++) {
          const key = cx * 100003 + cz; let l = this.segs.get(key); if (!l) this.segs.set(key, l = []); l.push(seg);
        }
      }
    }
  }
  // nearest road info at world x,z
  roadAt(x, z) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    let best = null, bd = 1e9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = this.segs.get((cx + i) * 100003 + (cz + j)); if (!l) continue;
      for (const s of l) {
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0; const len2 = dx * dx + dz * dz || 1;
        let t = ((x - s.x0) * dx + (z - s.z0) * dz) / len2; t = Math.max(0, Math.min(1, t));
        const px = s.x0 + dx * t, pz = s.z0 + dz * t;
        // squared compare first: the clearance is (distance - halfWidth), so a candidate can only
        // win when dist2 < (best + halfWidth)^2. The sqrt then runs only on the few that win,
        // not on all ~28 segments in the cell.
        const qx = x - px, qz = z - pz, q2 = qx * qx + qz * qz, lim = bd + s.w / 2;
        if (lim > 0 && q2 < lim * lim) { const d = Math.sqrt(q2) - s.w / 2; if (d < bd) { bd = d; best = s; } }
      }
    }
    return best ? { d: bd, seg: best } : { d: 1e9, seg: null };
  }

  buildGround() {
    const tex = groundTex(); tex.repeat.set(260, 260);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 8, polygonOffsetUnits: 8 }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.renderOrder = -30; this.scene.add(m); this.ground = m;
  }

  buildRoads() {
    const layers = [[], [], [], []];
    this.roadMats = [];
    const curbs = [];
    const mk = (list, wExtra, y, uvScale) => {
      const pos = [], uv = [], idx = [];
      for (const p of list) {
        const a = p.xz, n = a.length / 2; if (n < 2) continue;
        const w = ROAD_W[p.cls] + wExtra; let dist = 0; const base = pos.length / 3;
        for (let i = 0; i < n; i++) {
          let tx, tz;
          const px = a[i * 2], pz = a[i * 2 + 1];
          const t0x = i > 0 ? px - a[i * 2 - 2] : 0, t0z = i > 0 ? pz - a[i * 2 - 1] : 0;
          const t1x = i < n - 1 ? a[i * 2 + 2] - px : 0, t1z = i < n - 1 ? a[i * 2 + 3] - pz : 0;
          const l0 = Math.hypot(t0x, t0z) || 1, l1 = Math.hypot(t1x, t1z) || 1;
          const a0x = i > 0 ? t0x / l0 : t1x / l1, a0z = i > 0 ? t0z / l0 : t1z / l1;
          const a1x = i < n - 1 ? t1x / l1 : a0x, a1z = i < n - 1 ? t1z / l1 : a0z;
          tx = a0x + a1x; tz = a0z + a1z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          const nx = -tz, nz = tx;
          const dotn = Math.max(0.55, nx * (-a0z) + nz * a0x);
          const o = (w / 2) / dotn;
          if (i > 0) dist += l0;
          pos.push(px + nx * o, y, pz + nz * o, px - nx * o, y, pz - nz * o);
          uv.push(0, dist / uvScale, 1, dist / uvScale);
        }
        for (let i = 0; i < n - 1; i++) { const b = base + i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setY(i, 1);
      return g;
    };
    for (const p of this.polys) layers[p.cls].push(p);
    const plain = asphaltTex(false);
    const curbTex = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#9d9788'; x.fillRect(0, 0, w, h); const r = rng(2); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(80,76,66,${r() * 0.3})`; x.fillRect(r() * w, r() * h, 2, 2); } }, true);
    const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const corePolys = [...layers[0], ...layers[1], ...layers[2]].filter((p) => p.det === 0);
    const cg = mk(corePolys, 2.6, 0.02, 3);
    const cm = new THREE.Mesh(cg, curbMat); cm.receiveShadow = true; this.scene.add(cm);
    // raised kerb + pavement: a top ribbon offset out from the carriageway edge, and the
    // vertical kerb face down to the road
    const edgeGeom = (list, inner, outer, yTop, yBot, uvS, clip) => {
      const pos = [], uv = [], idx = [];
      for (const p of list) {
        const a = p.xz, n = a.length / 2; if (n < 2) continue;
        const w = ROAD_W[p.cls]; let dist = 0; const pts = [];
        for (let i = 0; i < n; i++) {
          const px = a[i * 2], pz = a[i * 2 + 1];
          const t0x = i > 0 ? px - a[i * 2 - 2] : 0, t0z = i > 0 ? pz - a[i * 2 - 1] : 0;
          const t1x = i < n - 1 ? a[i * 2 + 2] - px : 0, t1z = i < n - 1 ? a[i * 2 + 3] - pz : 0;
          const l0 = Math.hypot(t0x, t0z) || 1, l1 = Math.hypot(t1x, t1z) || 1;
          const a0x = i > 0 ? t0x / l0 : t1x / l1, a0z = i > 0 ? t0z / l0 : t1z / l1;
          const a1x = i < n - 1 ? t1x / l1 : a0x, a1z = i < n - 1 ? t1z / l1 : a0z;
          let tx = a0x + a1x, tz = a0z + a1z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          const nx = -tz, nz = tx;
          const dotn = Math.max(0.55, nx * (-a0z) + nz * a0x);
          if (i > 0) dist += l0;
          pts.push({ px, pz, nx, nz, o: (w / 2) / dotn, dist });
        }
        for (const sd of [1, -1]) {
          for (let i = 0; i < n - 1; i++) {
            const A = pts[i], B = pts[i + 1];
            const ax1 = A.px + sd * A.nx * (A.o + inner), az1 = A.pz + sd * A.nz * (A.o + inner);
            const ax2 = A.px + sd * A.nx * (A.o + outer), az2 = A.pz + sd * A.nz * (A.o + outer);
            const bx1 = B.px + sd * B.nx * (B.o + inner), bz1 = B.pz + sd * B.nz * (B.o + inner);
            const bx2 = B.px + sd * B.nx * (B.o + outer), bz2 = B.pz + sd * B.nz * (B.o + outer);
            if (clip) {
              // neighbouring ways overlap here, so a naive ribbon lands on someone else's
              // carriageway: sample the band and drop the quad when it is over asphalt
              const mx = (ax1 + bx1 + bx2 + ax2) / 4, mz = (az1 + bz1 + bz2 + az2) / 4;
              const ox = (ax2 + bx2) / 2, oz = (az2 + bz2) / 2;
              const ix = (ax1 + bx1) / 2, iz = (az1 + bz1) / 2;
              if (this.roadAt(mx, mz).d < 0.35 || this.roadAt(ox, oz).d < 0.2 || this.roadAt(ix, iz).d < -0.6) continue;
            }
            let b0 = pos.length / 3;
            pos.push(ax1, yTop, az1, bx1, yTop, bz1, bx2, yTop, bz2, ax2, yTop, az2);
            const vv = (outer - inner) / uvS;   // square slabs: across the band the same scale as along it
            uv.push(A.dist / uvS, 0, B.dist / uvS, 0, B.dist / uvS, vv, A.dist / uvS, vv);
            idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
            b0 = pos.length / 3;
            pos.push(ax1, yBot, az1, bx1, yBot, bz1, bx1, yTop, bz1, ax1, yTop, az1);
            uv.push(A.dist / uvS, 0, B.dist / uvS, 0, B.dist / uvS, 1, A.dist / uvS, 1);
            idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const walkTex = canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = '#8f887a'; x.fillRect(0, 0, w, h); const rr2 = rng(31);
      // paving slabs. The per-tile brightness spread used to be +/-50, which at a grazing angle
      // mips down into big soft grey clouds lying on the pavement - the same "smudge with nothing
      // making it" the road had. A narrow spread plus a real grout line reads as slabs instead.
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = rr2(); x.fillStyle = `rgba(${140 + v * 14},${134 + v * 14},${120 + v * 14},0.92)`; x.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); }
      x.strokeStyle = 'rgba(62,58,50,0.75)'; x.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
      for (let i = 0; i < 800; i++) { x.fillStyle = `rgba(${70 + rr2() * 50},${66 + rr2() * 50},${58 + rr2() * 50},${0.06 + rr2() * 0.14})`; x.fillRect(rr2() * w, rr2() * h, 2, 2); }
    }, true);
    const walkMat = new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    // raised pavement: a 3.2 m paving-tile ribbon from the kerb outward, clipped wherever it
    // would land on another carriageway (this OSM data has overlapping ways)
    this.walkGeom = edgeGeom(corePolys, 0.0, 7.0, PAVE_Y, 0.02, 1.4, true);
    this.walkMat = walkMat;
    const wm = new THREE.Mesh(this.walkGeom, walkMat);
    wm.receiveShadow = true; wm.frustumCulled = false; this.scene.add(wm);
    this.walkMesh = wm;
    const ys = [0.07, 0.06, 0.05, 0.04];
    for (let c = 0; c < 4; c++) {
      const tex = plain;
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2 - (3 - c), polygonOffsetUnits: -2 - (3 - c) });
      this.roadMats.push(mat);
      const g = mk(layers[c], 0, ys[c], c < 2 ? 12 : 9);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.scene.add(m);
    }
    // wide soft wear laid over the carriageway: tyre polish, oil trails, patch ghosting
    const wear = wearTex();
    const wearMat = new THREE.MeshStandardMaterial({ map: wear, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 });
    // 140 m of road per texture repeat instead of 46: at 46 the same patch ghosting came back
    // three times in every stretch of street the driver could see, which is what turned wear
    // into a visible repeating band.
    for (let c = 0; c < 4; c++) { const g2 = mk(layers[c], 0, ys[c] + 0.009, 140); const m2 = new THREE.Mesh(g2, wearMat); m2.renderOrder = 1; this.scene.add(m2); }
  }

  // lane markings as geometry, so they can STOP at a junction. Painted into the asphalt texture
  // they tiled along the way and ran straight through every crossing.
  buildLaneLines() {
    const nodeUse = new Map();
    const nk = (x, z) => Math.round(x / 2) * 100003 + Math.round(z / 2);
    for (const p of this.polys) { const a = p.xz; for (let i = 0; i < a.length / 2; i++) { const k = nk(a[i * 2], a[i * 2 + 1]); nodeUse.set(k, (nodeUse.get(k) || 0) + 1); } }
    const isJ = (x, z) => (nodeUse.get(nk(x, z)) || 0) > 1;
    const yel = { pos: [], idx: [] }, wht = { pos: [], idx: [] };
    /* Painted lines used to be one mesh for the whole town with frustumCulled=false: ~71,000
       dashes, 142,298 triangles, every frame, including the ones a kilometre behind the car.
       They are bucketed into 700 m tiles instead, so the camera only pays for the tiles it can
       see. A quad is never split: it goes whole into the tile its midpoint falls in, so a tile
       edge cannot cut a dash in half. */
    const CHUNK = 700;
    const buckets = new Map();
    const bucketFor = (x, z) => {
      const k = Math.floor(x / CHUNK) * 100003 + Math.floor(z / CHUNK);
      let b = buckets.get(k);
      if (!b) buckets.set(k, b = { yel: { pos: [], idx: [] }, wht: { pos: [], idx: [] } });
      return b;
    };
    const quad = (which, ax, az, bx, bz, wd, y) => {
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const nx = (-dz / L) * wd / 2, nz = (dx / L) * wd / 2;
      const buf = bucketFor((ax + bx) / 2, (az + bz) / 2)[which === yel ? 'yel' : 'wht'];
      const b = buf.pos.length / 3;
      buf.pos.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz);
      buf.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    let dashes = 0, edges = 0, edgeClipped = 0;
    // Exact test: is this point inside the asphalt of a DIFFERENT way? roadAt() only returns the
    // nearest way, and at a junction where a narrow street crosses a wide one the wide one still
    // wins, so the narrow street's edge line survived the nearest-way test.
    const onOther = (x, z, pi) => {
      const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const l = this.segs.get((cx + i) * 100003 + (cz + j)); if (!l) continue;
        for (const sg of l) {
          if (sg.p === pi) continue;
          const dx = sg.x1 - sg.x0, dz = sg.z1 - sg.z0, L2 = dx * dx + dz * dz || 1;
          let t = ((x - sg.x0) * dx + (z - sg.z0) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const px = sg.x0 + dx * t, pz = sg.z0 + dz * t;
          if (Math.hypot(x - px, z - pz) < sg.w / 2 - 0.05) return true;
        }
      }
      return false;
    };
    for (const p of this.polys) {
      if (p.cls > 2) continue;
      const a = p.xz, w = ROAD_W[p.cls];
      const jc = [7.5, 6, 4.5, 3][p.cls];
      for (let i = 0; i < a.length / 2 - 1; i++) {
        const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 4) continue;
        const tx = (x1 - x0) / L, tz = (z1 - z0) / L, nx = -tz, nz = tx;
        const s0 = isJ(x0, z0) ? Math.min(L * 0.45, jc) : 0.5;
        const s1 = L - (isJ(x1, z1) ? Math.min(L * 0.45, jc) : 0.5);
        if (s1 - s0 < 3) continue;
        for (let s = s0; s < s1 - 3.2; s += 9) { quad(yel, x0 + tx * s, z0 + tz * s, x0 + tx * (s + 3.4), z0 + tz * (s + 3.4), 0.15, 0.092); dashes++; }
        if (p.cls <= 1) for (const sd of [1, -1]) {
          const o = w / 2 - 0.42;
          // The edge line is drawn in 6 m pieces and each piece is dropped where it lies on
          // somebody else's asphalt. Two ways that CROSS without sharing a node (the common
          // case in this OSM data) are not junctions to isJ(), so their edge lines used to run
          // straight through each other and paint a white X on the carriageway.
          // Sample every 6 m and draw one quad per unbroken run, so a segment with no crossing
          // still costs a single quad - the geometry only multiplies where a junction actually
          // cuts the line.
          const total = s1 - s0;
          const np = Math.max(1, Math.ceil(total / 6));
          const ax = x0 + nx * o * sd, az = z0 + nz * o * sd;
          let runStart = -1;
          for (let k = 0; k <= np; k++) {
            const u0 = s0 + (total * k) / np, u1 = s0 + (total * (k + 1)) / np;
            let free = false;
            if (k < np) free = !onOther(ax + tx * (u0 + u1) / 2, az + tz * (u0 + u1) / 2, p.i);
            if (free) { if (runStart < 0) runStart = u0; continue; }
            if (runStart >= 0) { quad(wht, ax + tx * runStart, az + tz * runStart, ax + tx * u0, az + tz * u0, 0.13, 0.09); edges++; runStart = -1; }
            if (k < np) edgeClipped++;
          }
        }
      }
    }
    const mk2 = (buf, col, f) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
      g.setIndex(buf.idx); g.computeVertexNormals();
      const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { n.setXYZ(i, 0, 1, 0); }
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.62, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f }));
      m.receiveShadow = true; this.scene.add(m); return m;
    };
    this.laneMeshes = [];
    for (const b of buckets.values()) {
      if (b.yel.pos.length) this.laneMeshes.push(mk2(b.yel, 0xe8c53c, -11));
      if (b.wht.pos.length) this.laneMeshes.push(mk2(b.wht, 0xe4e2d6, -11));
    }
    this.laneStats = { dashes, edges, edgeClipped, chunks: this.laneMeshes.length };
  }

  buildBuildings() {
    const AWNINGS = true;
    const r = rng(42);
    const [dayTex, litTex] = facadeTex();
    const palette = [0xd9c9a3, 0xcdb78f, 0xe2d6bd, 0xb9a98a, 0xc7a77a, 0xe8dcc6, 0xb48a6a, 0xa8a699, 0xd8b48a, 0xc9d1c4, 0xe5c9b0, 0x9fb0b8, 0xeae4d6, 0xa9a49a, 0x8f4b39, 0x9c5540, 0xb06a4c, 0xd6cfc0];
    this.bMat = new THREE.MeshStandardMaterial({ map: dayTex, emissiveMap: litTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.92, vertexColors: true });
    const chunks = new Map();
    // shopfronts are the heaviest geometry in the city, so they are bucketed into the same
    // 400 m cells as the buildings: one mesh per cell means the far ones are frustum-culled
    // instead of every shopfront in Shebin riding in a single always-drawn mesh
    const shopChunks = new Map();
    const shopBuf = (cx, cz) => {
      const key = Math.floor(cx / 900) * 1000 + Math.floor(cz / 900);
      let s = shopChunks.get(key);
      if (!s) shopChunks.set(key, s = { pos: [], uv: [], nrm: [], idx: [] });
      return s;
    };
    let shopQuads = 0, shopMirrored = 0;
    // balcony railings: one quad per balcony with the bars painted on it. A real baluster every
    // 11 cm is 20 boxes a balcony, and every box is 10 vertices: this is the whole railing for
    // four vertices. Its own small atlas, so it cannot borrow the facade or shop material.
    const railTex = canvasTex(64, 64, (x, w, h) => {
      x.fillStyle = '#20211f'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e6e3da';
      for (let i = 0; i < 8; i++) x.fillRect(i * 8 + 2, 6, 3, h - 8);   // a bar every 11 cm
      x.fillRect(0, 0, w, 7);                                            // top rail
      x.fillRect(0, h - 20, w, 20);                                      // 30 cm solid panel under the bars
    }, true);
    this.railMat = new THREE.MeshStandardMaterial({ map: railTex, roughness: 0.78, metalness: 0.15, side: THREE.DoubleSide, vertexColors: true });
    const railChunks = new Map();
    const railBuf = (cx, cz) => {
      const key = Math.floor(cx / 900) * 1000 + Math.floor(cz / 900);
      let s2 = railChunks.get(key);
      if (!s2) railChunks.set(key, s2 = { pos: [], uv: [], nrm: [], col: [], idx: [] });
      return s2;
    };
    let railQuads = 0;
    // six facade archetypes. Two neighbours on the same street never get the same one, which is
    // what a Shebin street actually looks like: a 5-storey shop block, a bare brick shell with
    // rebar on the roof, a low villa, a new tower.
    const BT = [
      { nm: 'shopBlock', balc: 0.62, parapet: 0.35, shop: 1.00, tall: 1.00, wide: 1.00 },
      { nm: 'tower',     balc: 0.20, parapet: 0.80, shop: 0.85, tall: 1.45, wide: 1.15 },
      { nm: 'villa',     balc: 0.55, parapet: 0.90, shop: 0.25, tall: 0.55, wide: 1.00 },
      { nm: 'unfinished',balc: 0.30, parapet: 0.15, shop: 0.60, tall: 0.90, wide: 0.90 },
      { nm: 'newBuild',  balc: 0.50, parapet: 0.60, shop: 0.70, tall: 1.15, wide: 1.05 },
      { nm: 'oldTown',   balc: 0.72, parapet: 0.20, shop: 0.95, tall: 0.80, wide: 0.85 },
    ];
    this.bTypes = BT;
    const place = (cx, cz, ang, w, d, h, col, simple, bt) => {
      // the open run stays empty: this is the only stretch of Shebin with no buildings beside it
      if (this.inOpenRun(cx, cz)) return;
      bt = bt || BT[0];
      this.buildings.push({ x: cx, z: cz, a: ang, hw: w / 2, hd: d / 2, h });
      const bi = this.buildings.length - 1;
      const gx = Math.floor(cx / 60), gz = Math.floor(cz / 60); const k = gx * 100003 + gz; let l = this.bGrid.get(k); if (!l) this.bGrid.set(k, l = []); l.push(bi);
      const key = Math.floor(cx / 900) * 1000 + Math.floor(cz / 900);
      let ch = chunks.get(key); if (!ch) chunks.set(key, ch = { pos: [], uv: [], col: [], idx: [], nrm: [] });
      const floors = Math.max(1, Math.round(h / 3.2));
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const hw = w / 2, hd = d / 2;
      const c = new THREE.Color(col);
      const dwnB = Math.hypot(cx, cz);
      const unfinished = r() < (dwnB < 2600 ? 0.22 : 0.12);
      if (unfinished) { c.setHex([0x8f4b39, 0x9c5540, 0xa8614a, 0x7d4234][Math.floor(r() * 4)]); }
      const detail = !simple && dwnB < 900;
      const plinth = detail && dwnB < 2400 && r() < 0.6;
      // quads go straight into the chunk buffer: same material, culled with the chunk
      const dq = (p0, p1, p2, p3, cc) => {
        const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
        const vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
        let nx2 = uy * vz - uz * vy, ny2 = uz * vx - ux * vz, nz2 = ux * vy - uy * vx;
        const l2 = Math.hypot(nx2, ny2, nz2) || 1; nx2 /= l2; ny2 /= l2; nz2 /= l2;
        const b2 = ch.pos.length / 3;
        for (const q of [p0, p1, p2, p3]) { ch.pos.push(q[0], q[1], q[2]); ch.nrm.push(nx2, ny2, nz2); ch.uv.push(0.015, 0.015); ch.col.push(cc[0], cc[1], cc[2]); }
        ch.idx.push(b2, b2 + 1, b2 + 2, b2, b2 + 2, b2 + 3);
      };
      const dbox = (ax2, az2, bx2, bz2, nx2, nz2, y0, y1, d0, d1, cc) => {
        const A0 = [ax2 + nx2 * d0, az2 + nz2 * d0], B0 = [bx2 + nx2 * d0, bz2 + nz2 * d0];
        const A1 = [ax2 + nx2 * d1, az2 + nz2 * d1], B1 = [bx2 + nx2 * d1, bz2 + nz2 * d1];
        dq([A0[0], y1, A0[1]], [B0[0], y1, B0[1]], [B1[0], y1, B1[1]], [A1[0], y1, A1[1]], cc);
        dq([A1[0], y0, A1[1]], [B1[0], y0, B1[1]], [B0[0], y0, B0[1]], [A0[0], y0, A0[1]], cc);
        dq([A1[0], y0, A1[1]], [B1[0], y0, B1[1]], [B1[0], y1, B1[1]], [A1[0], y1, A1[1]], cc);
        dq([A0[0], y0, A0[1]], [A1[0], y0, A1[1]], [A1[0], y1, A1[1]], [A0[0], y1, A0[1]], cc);
        dq([B1[0], y0, B1[1]], [B0[0], y0, B0[1]], [B0[0], y1, B0[1]], [B1[0], y1, B1[1]], cc);
      };
      // 4 side faces + roof
      const corner = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
      const wp = corner.map(([x, z]) => [cx + x * cs - z * sn, cz + x * sn + z * cs]);
      let shopFaces = 0, balcFace = 0;
      for (let f = 0; f < 4; f++) {
        const a = wp[f], b = wp[(f + 1) % 4];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
        // Point the face normal AWAY from the building centre, always, and remember whether the
        // corner order had to be reversed. Half the facades came out wound the other way, so
        // their wall quads were back-facing: invisible from the street, invisible to a raycast,
        // and every balcony on them looked detached. The wall is emitted in the order that
        // makes its front face point outward.
        let flipW = false;
        { const fcx0 = (a[0] + b[0]) / 2 - cx, fcz0 = (a[1] + b[1]) / 2 - cz;
          if (nx * fcx0 + nz * fcz0 < 0) { nx = -nx; nz = -nz; flipW = true; } }
        // ground-floor shopfront if this side faces a road
        const mx = (a[0] + b[0]) / 2 + nx * 3.2, mz = (a[1] + b[1]) / 2 + nz * 3.2;
        const ri = this.roadAt(mx, mz);
        if (ri.d < 22 && h > 3.4 && len > 3.2 && shopFaces < 2 && r() < bt.shop) {
          shopFaces++;
          const fcx = (a[0] + b[0]) / 2 - cx, fcz = (a[1] + b[1]) / 2 - cz; const fl = Math.hypot(fcx, fcz) || 1;
          const gh = 3.5, ox = (fcx / fl) * 0.06, oz = (fcz / fl) * 0.06;
          const sh = shopBuf(cx, cz);
          const base2 = sh.pos.length / 3;
          sh.pos.push(a[0] + ox, 0.02, a[1] + oz, b[0] + ox, 0.02, b[1] + oz, b[0] + ox, gh, b[1] + oz, a[0] + ox, gh, a[1] + oz);
          const cell = Math.floor(r() * this.shop.count);
          const cu = (cell % this.shop.cols) / this.shop.cols, cv = Math.floor(cell / this.shop.cols) / this.shop.rows;
          const su = 1 / this.shop.cols, sv = 1 / this.shop.rows, rep = Math.max(1, Math.round(len / 7));
          // U runs along the face direction, which is already left-to-right as seen from outside:
          // with nx=dz/len, nz=-dx/len the right-hand axis is always +d, so the old winding test
          // (always -len) flipped every sign and mirrored every shop name. No flip.
          const fdot = (b[0] - a[0]) * nz - (b[1] - a[1]) * nx;   // a->b against the outside right axis
          const u0 = fdot < 0 ? cu + su * rep : cu, u1s = fdot < 0 ? cu : cu + su * rep;
          if (fdot < 0) shopMirrored++;
          sh.uv.push(u0, 1 - cv - sv, u1s, 1 - cv - sv, u1s, 1 - cv, u0, 1 - cv);
          for (let q = 0; q < 4; q++) sh.nrm.push(fcx / fl, 0, fcz / fl);
          sh.idx.push(base2, base2 + 1, base2 + 2, base2, base2 + 2, base2 + 3);
          shopQuads++;

          const awR = r();
          if (AWNINGS && awR < 0.85) {
            // a real awning: a sloped cloth surface off the shopfront plus the valance hanging
            // from its edge. Two quads, and from the driver's seat it is what says "shop"
            // before the sign is readable.
            const ac = new THREE.Color(this.shop.awn[cell % this.shop.awn.length]);
            // one shop's width of cloth, not one sheet across a 15 m facade: a single awning
            // the length of the building reads as a red marquee from above
            const aw = Math.min(len, 3.6 + r() * 0.9);
            const span = aw / len;
            const tc0 = Math.max(0.02, Math.min(0.98 - span, 0.5 - span / 2 + (r() - 0.5) * (1 - span) * 0.7));
            const t0 = tc0, t1 = tc0 + span, dep = 0.85 + r() * 0.3, drop = 0.28 + r() * 0.12;
            const yTop = gh + 0.45;
            const Ax = a[0] + (b[0] - a[0]) * t0, Az = a[1] + (b[1] - a[1]) * t0;
            const Bx = a[0] + (b[0] - a[0]) * t1, Bz = a[1] + (b[1] - a[1]) * t1;
            const cc = [ac.r, ac.g, ac.b], cd = [ac.r * 0.78, ac.g * 0.78, ac.b * 0.78];
            dq([Ax, yTop, Az], [Bx, yTop, Bz], [Bx + nx * dep, yTop - drop, Bz + nz * dep], [Ax + nx * dep, yTop - drop, Az + nz * dep], cc);
            dq([Ax + nx * dep, yTop - drop, Az + nz * dep], [Bx + nx * dep, yTop - drop, Bz + nz * dep], [Bx + nx * dep, yTop - drop - 0.30, Bz + nz * dep], [Ax + nx * dep, yTop - drop - 0.30, Az + nz * dep], cd);
          }

          // One balcony per WINDOW, not one shelf across the whole facade. The facade texture
          // puts a window every 3 m, so the bays are 3 m apart and a balcony sits on the bay
          // centre at 1.5-2.5 m wide, 60-80 cm deep, 1.05 m of railing on top of it.
          if (detail && floors >= 3 && balcFace < 1 && r() < bt.balc) {
            balcFace++;
            const bc = [c.r * 0.98, c.g * 0.97, c.b * 0.94];
            // wall colour, dark iron, or a painted blue/green - never the dark red the first pass used
            const rq = r();
            const rc = rq < 0.5 ? [c.r * 0.92, c.g * 0.92, c.b * 0.92]
              : rq < 0.78 ? [0.16, 0.16, 0.17]
              : rq < 0.9 ? [0.20, 0.30, 0.40] : [0.22, 0.34, 0.28];
            const bays = Math.max(1, Math.floor(len / 3));
            const floorSkip = 0.18 + r() * 0.34;
            const rb = railBuf(cx, cz);
            for (let f = 1; f <= floors - 1; f++) {
              // not every floor carries them: a building with a balcony on every floor is the
              // thing that reads as machine-made
              if (r() < floorSkip) continue;
              const y = 3.2 * f;
              for (let bq = 0; bq < bays; bq++) {
                if (r() < 0.55) continue;
                const c0 = (bq * 3 + 1.5) / len;
                const bw2 = Math.min(2.5, 1.5 + r() * 1.0);
                const t0 = Math.max(0.03, c0 - bw2 / 2 / len), t1 = Math.min(0.97, c0 + bw2 / 2 / len);
                if ((t1 - t0) * len < 1.2) continue;
                const Ax = a[0] + (b[0] - a[0]) * t0, Az = a[1] + (b[1] - a[1]) * t0;
                const Bx = a[0] + (b[0] - a[0]) * t1, Bz = a[1] + (b[1] - a[1]) * t1;
                const proj = 0.60 + r() * 0.20;
                dbox(Ax, Az, Bx, Bz, nx, nz, y - 0.14, y + 0.02, 0, proj, bc);            // slab
                (this.propPts = this.propPts || []).push([(Ax + Bx) / 2 + nx * proj * 0.5, y + 0.02, (Az + Bz) / 2 + nz * proj * 0.5, nx, nz, bi]);
                const q0x = Ax + nx * (proj - 0.02), q0z = Az + nz * (proj - 0.02);
                const q1x = Bx + nx * (proj - 0.02), q1z = Bz + nz * (proj - 0.02);
                const base3 = rb.pos.length / 3;
                rb.pos.push(q0x, y + 0.02, q0z, q1x, y + 0.02, q1z, q1x, y + 1.07, q1z, q0x, y + 1.07, q0z);
                const ru = ((t1 - t0) * len) / 0.9;
                rb.uv.push(0, 0, ru, 0, ru, 1, 0, 1);
                for (let qq = 0; qq < 4; qq++) { rb.nrm.push(nx, 0, nz); rb.col.push(rc[0], rc[1], rc[2]); }
                rb.idx.push(base3, base3 + 1, base3 + 2, base3, base3 + 2, base3 + 3);
                railQuads++;
              }
            }
          }
        }
        // the wall quad's index base has to be taken HERE, not at the top of the face loop:
        // the balcony boxes above append vertices to this same chunk buffer, so a base read
        // before them pointed at the balcony's vertices and the whole wall was indexed into
        // garbage. That is why buildings with balconies had a roof and a balcony and no walls.
        const wbase = ch.pos.length / 3;
        if (flipW) ch.pos.push(b[0], 0, b[1], a[0], 0, a[1], a[0], h, a[1], b[0], h, b[1]);
        else ch.pos.push(a[0], 0, a[1], b[0], 0, b[1], b[0], h, b[1], a[0], h, a[1]);
        const u1 = len / 24, v1 = floors / 4;
        ch.uv.push(0, 0, u1, 0, u1, v1, 0, v1);
        for (let q = 0; q < 4; q++) { ch.nrm.push(nx, 0, nz); ch.col.push(c.r, c.g, c.b); }
        ch.idx.push(wbase, wbase + 1, wbase + 2, wbase, wbase + 2, wbase + 3);
      }
      const base = ch.pos.length / 3;
      for (const q of wp) { ch.pos.push(q[0], h, q[1]); ch.nrm.push(0, 1, 0); ch.uv.push(0.02, 0.02); ch.col.push(c.r * 0.55, c.g * 0.55, c.b * 0.55); }
      ch.idx.push(base, base + 3, base + 2, base, base + 2, base + 1);
      // parapet: an 82-100 cm wall standing on the roof edge. It closes the silhouette from the
      // street, and it is the thing the rebar and the washing line were missing - without it they
      // read as posts and rails floating over a flat roof.
      if (detail && bt.parapet > 0 && r() < bt.parapet) {   // near buildings only: 4 quads x 87k buildings is 700k tris nobody sees from the road
        const ph = 0.82 + r() * 0.18, pc2 = [c.r * 1.06, c.g * 1.04, c.b * 1.0];
        for (let f = 0; f < 4; f++) {
          const a2 = wp[f], b2 = wp[(f + 1) % 4];
          const fcx2 = (a2[0] + b2[0]) / 2 - cx, fcz2 = (a2[1] + b2[1]) / 2 - cz; const fl2 = Math.hypot(fcx2, fcz2) || 1;
          const ox2 = (fcx2 / fl2) * 0.12, oz2 = (fcz2 / fl2) * 0.12;
          dq([a2[0] + ox2, h, a2[1] + oz2], [b2[0] + ox2, h, b2[1] + oz2], [b2[0] + ox2, h + ph, b2[1] + oz2], [a2[0] + ox2, h + ph, a2[1] + oz2], pc2);
        }
      }
      if (plinth) {
        const tc2 = [c.r * 0.42, c.g * 0.40, c.b * 0.40];
        for (let f = 0; f < 4; f++) {
          const a2 = wp[f], b2 = wp[(f + 1) % 4];
          const fcx2 = (a2[0] + b2[0]) / 2 - cx, fcz2 = (a2[1] + b2[1]) / 2 - cz; const fl2 = Math.hypot(fcx2, fcz2) || 1;
          const ox2 = (fcx2 / fl2) * 0.05, oz2 = (fcz2 / fl2) * 0.05;
          dq([a2[0] + ox2, 0, a2[1] + oz2], [b2[0] + ox2, 0, b2[1] + oz2], [b2[0] + ox2, 1.05, b2[1] + oz2], [a2[0] + ox2, 1.05, a2[1] + oz2], tc2);
        }
      }
      if (unfinished) {
        const rc = [0.30, 0.19, 0.12];
        for (let f = 0; f < 4; f++) {
          const q2 = wp[f];
          const hgt2 = 0.34 + r() * 0.3, wd = 0.07;
          dq([q2[0] - wd, h, q2[1]], [q2[0] + wd, h, q2[1]], [q2[0] + wd, h + hgt2, q2[1]], [q2[0] - wd, h + hgt2, q2[1]], rc);
          dq([q2[0], h, q2[1] - wd], [q2[0], h, q2[1] + wd], [q2[0], h + hgt2, q2[1] + wd], [q2[0], h + hgt2, q2[1] - wd], rc);
        }
      }
      // rooftop water tank: plastic cylinder on the roof, rotated with the building
      if (detail && r() < 0.5) {
        const rad = 0.5 + r() * 0.22;
        const inset = Math.max(0, Math.min(w, d) / 2 - rad - 0.7);
        const lx = (r() - 0.5) * 2 * inset, lz = (r() - 0.5) * 2 * inset;
        const tx = cx + lx * cs - lz * sn, tz = cz + lx * sn + lz * cs;
        const y0 = h + 0.12, y1 = h + 1.0 + r() * 0.3;
        (this.propPts = this.propPts || []).push([tx, y0, tz, bi]);
        const tc = r() < 0.45 ? [0.86, 0.86, 0.84] : r() < 0.7 ? [0.22, 0.30, 0.44] : [0.14, 0.14, 0.15];
        const sides = 8;
        const pt = (k) => { const an = (k / sides) * Math.PI * 2; const px2 = Math.cos(an) * rad, pz2 = Math.sin(an) * rad; return [tx + px2 * cs - pz2 * sn, tz + px2 * sn + pz2 * cs]; };
        for (let f = 0; f < sides; f++) { const A = pt(f), B = pt(f + 1); dq([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], tc); }
        for (let f = 0; f < sides; f++) { const A = pt(f), B = pt(f + 1); dq([tx, y1, tz], [A[0], y1, A[1]], [B[0], y1, B[1]], [tx, y1, tz], tc); }
      }
      // the rest of a roof in this town: stair box, dish, washing on a line. Flat quads in the
      // same chunk as the building, so they cost nothing and they are what a driver sees above
      // the shopfronts. Every one of them is positioned in the building's own local frame.
      if (detail && dwnB < 1500) {
        const roofLocal = (lx, lz) => [cx + lx * cs - lz * sn, cz + lx * sn + lz * cs];
        // a stair box on a narrow roof hangs off the edge: the roof has to be big enough to
        // hold the box, and the box is clamped to what the roof can actually take
        const roofWide = w >= 4.6 && d >= 4.6;
        if (roofWide && r() < 0.6) {
          const sw2 = Math.min(1.7 + r() * 0.8, w - 2.4), sd2 = Math.min(1.9 + r() * 0.9, d - 2.4), sh2 = 2.1 + r() * 0.5;
          const sx = (r() - 0.5) * Math.max(0.4, w - 2.4 - sw2), sz = (r() - 0.5) * Math.max(0.4, d - 2.4 - sd2);
          const c0 = roofLocal(sx - sw2 / 2, sz - sd2 / 2), c1 = roofLocal(sx + sw2 / 2, sz - sd2 / 2);
          const c2 = roofLocal(sx + sw2 / 2, sz + sd2 / 2), c3 = roofLocal(sx - sw2 / 2, sz + sd2 / 2);
          const wc = [c.r * 1.04, c.g * 1.02, c.b * 0.98];
          (this.propPts = this.propPts || []).push([c0[0], h, c0[1], bi]);
          for (const [p0, p1] of [[c0, c1], [c1, c2], [c2, c3], [c3, c0]]) dq([p0[0], h, p0[1]], [p1[0], h, p1[1]], [p1[0], h + sh2, p1[1]], [p0[0], h + sh2, p0[1]], wc);
          dq([c0[0], h + sh2, c0[1]], [c1[0], h + sh2, c1[1]], [c2[0], h + sh2, c2[1]], [c3[0], h + sh2, c3[1]], [wc[0] * 0.8, wc[1] * 0.8, wc[2] * 0.8]);
        }
        if (w >= 3.4 && d >= 3.4 && r() < 0.7) {
          const dx2 = (r() - 0.5) * Math.max(0.4, w - 2.6), dz2 = (r() - 0.5) * Math.max(0.4, d - 2.6);
          const [px3, pz3] = roofLocal(dx2, dz2), yb = h + 0.9 + r() * 0.4, rr2 = 0.34;
          const A = [px3 - rr2, yb + rr2 * 0.5, pz3 - rr2 * 0.2], B = [px3 + rr2, yb - rr2 * 0.2, pz3 + rr2 * 0.2];
          (this.propPts = this.propPts || []).push([px3, yb, pz3, bi]);
          dq([A[0], yb - rr2, A[2]], [A[0], yb + rr2, A[2]], [B[0], yb + rr2 * 0.6, B[2]], [B[0], yb - rr2 * 0.6, B[2]], [0.86, 0.86, 0.84]);
          dq([px3, h, pz3], [px3 + 0.06, h, pz3], [px3 + 0.06, yb, pz3], [px3, yb, pz3], [0.30, 0.30, 0.32]);
        }
        if (r() < 0.5) {
          const lx0 = (r() - 0.5) * Math.max(1, w - 4), lz0 = (r() - 0.5) * Math.max(1, d - 3);
          const a0 = roofLocal(lx0, lz0), a1 = roofLocal(lx0 + 2.2, lz0 + 0.6);
          const cols = [[0.92, 0.92, 0.90], [0.85, 0.72, 0.70], [0.70, 0.78, 0.86], [0.90, 0.86, 0.70]];
          for (let k = 0; k < 4; k++) {
            const t = 0.15 + k * 0.22;
            const bx2 = a0[0] + (a1[0] - a0[0]) * t, bz2 = a0[1] + (a1[1] - a0[1]) * t;
            const cw = 0.34, ch2 = 0.55;
            dq([bx2 - cw / 2, h + 0.62, bz2], [bx2 + cw / 2, h + 0.62, bz2], [bx2 + cw / 2, h + 0.62 - ch2, bz2], [bx2 - cw / 2, h + 0.62 - ch2, bz2], cols[k]);
          }
          dq([a0[0], h + 0.65, a0[1]], [a1[0], h + 0.65, a1[1]], [a1[0], h + 0.62, a1[1]], [a0[0], h + 0.62, a0[1]], [0.6, 0.6, 0.6]);
        }
      }
    };
    const tooClose = (x, z, rad) => {
      const ri = this.roadAt(x, z); if (ri.d < rad) return true;
      const gx = Math.floor(x / 60), gz = Math.floor(z / 60);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const l = this.bGrid.get((gx + i) * 100003 + (gz + j)); if (!l) continue;
        for (const bi of l) {
          const b = this.buildings[bi];
          const bx = b.x - x, bz = b.z - z;
          const lim = b.hw + b.hd * 0.0 + rad * 0.6 + Math.max(b.hw, b.hd) * 0.6;
          if (bx * bx + bz * bz < lim * lim) return true;
        }
      }
      return false;
    };
    // A building whose CENTRE is off the asphalt can still hang its footprint over the
    // carriageway - that is what put boxes in the traffic lanes. Sample the rotated rectangle
    // (corners, edge midpoints, centre) and require every one of them to be off the asphalt.
    const footClear = (cx, cz, ang, bw, bd, margin, coarse) => {
      // One road lookup at the centre decides most of them: the footprint is a rectangle, so
      // every point of it is inside halfDiagonal of the centre. If the centre is already clear
      // by halfDiagonal + margin, no corner can reach the asphalt and the 5-9 point walk is
      // wasted work. Uses the full diagonal, not a radius: a circle test would let corners
      // through and put boxes on the carriageway.
      const rc = this.roadAt(cx, cz);
      const halfDiag = Math.sqrt(bw * bw + bd * bd) / 2;
      if (!(rc.seg && rc.d < halfDiag + margin)) return true;
      const cs2 = Math.cos(ang), sn2 = Math.sin(ang);
      // far from the player the four corners and the centre are enough: the nine-point grid is
      // for buildings the driver can walk up to. This is 4 fewer roadAt calls on every one of
      // the ~80k buildings that are never seen close.
      const grid = coarse ? [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]] : [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
      for (const [i, j] of grid) {
        const lx = (i * bw) / 2, lz = (j * bd) / 2;
        const px = cx + lx * cs2 - lz * sn2, pz = cz + lx * sn2 + lz * cs2;
        const ri2 = this.roadAt(px, pz);
        if (ri2.seg && ri2.d < margin) return false;
      }
      return true;
    };
    const skipBuild = (typeof location !== 'undefined' ? location.search : '').includes('nobuild');
    const lastType = new Map();
    for (const p of this.polys) {
      if (skipBuild) break;
      if (p.det !== 0) continue;
      if (p.cls === 0 && p.xz.length < 8) continue;
      const a = p.xz; const w = ROAD_W[p.cls];
      let carry = r() * 10;
      for (let i = 0; i < a.length / 2 - 1; i++) {
        const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue;
        const tx = (x1 - x0) / L, tz = (z1 - z0) / L; const ang = Math.atan2(tz, tx);
        const far = Math.hypot(p.xz[0], p.xz[1]) > 3200;
        for (let s = carry; s < L; s += (far ? 24 : 10) + r() * (far ? 16 : 6)) {
          if (far && r() < 0.12) continue;
          for (const side of [-1, 1]) {
            // no random holes on the street line: a gap in the frontage is what made the town
            // read as scattered blocks instead of a street
            if (r() < 0.005) continue;
            let bw = 7 + r() * 8, bd = 9 + r() * 7;
            let off = w / 2 + 3.5 + bd / 2 + r() * 2;
            let cx = x0 + tx * s + (-tz) * off * side, cz = z0 + tz * s + tx * off * side;
            let ok = !tooClose(cx, cz, Math.max(bw, bd) * 0.62 + 1);
            if (!ok) {                       // tight block: try a smaller footprint closer to the kerb
              bw *= 0.62; bd *= 0.62; off = w / 2 + 2.2 + bd / 2;
              cx = x0 + tx * s + (-tz) * off * side; cz = z0 + tz * s + tx * off * side;
              ok = !tooClose(cx, cz, Math.max(bw, bd) * 0.62 + 0.6);
            }
            if (!ok) {                       // old town centre: small plot squeezed between narrow lanes
              bw *= 0.62; bd *= 0.62; off = w / 2 + 1.3 + bd / 2;
              cx = x0 + tx * s + (-tz) * off * side; cz = z0 + tz * s + tx * off * side;
              ok = !tooClose(cx, cz, Math.max(bw, bd) * 0.45);
            }
            if (!ok) continue;
            // the footprint itself must clear the asphalt, not just its centre
            const coarse = Math.hypot(cx, cz) > 900;
            if (!footClear(cx, cz, ang, bw, bd, 0.35, coarse)) {
              bw *= 0.8; bd *= 0.8;
              if (!footClear(cx, cz, ang, bw, bd, 0.35, coarse)) continue;
            }
            // never build over the canal: the water is real geometry and a building on it buries it
            if (this.waterSegs.length && this.distToWater(cx, cz) < Math.max(bw, bd) * 0.55 + 7) continue;
            const dwn = Math.hypot(cx, cz);
            const tall = dwn < 1800 ? 1 : dwn < 3500 ? 0.7 : 0.45;
            const sideKey = p.i + ':' + side;
            let ti = Math.floor(r() * BT.length);
            if (lastType.get(sideKey) === ti) ti = (ti + 1 + Math.floor(r() * (BT.length - 1))) % BT.length;
            lastType.set(sideKey, ti);
            const bt = BT[ti];
            const floors = Math.max(2, Math.round((2 + Math.floor(r() * 6 * tall + (r() < 0.12 ? 5 * tall : 0))) * bt.tall));
            place(cx, cz, ang, bw * bt.wide, bd * bt.wide, floors * 3.2, palette[Math.floor(r() * palette.length)], false, bt);
            // back row: fills the middle of the block so streets do not read as a single wall
            const qs2 = (typeof location !== 'undefined' ? location.search : '');
            if (!qs2.includes('norow') && dwn < 2200 && r() < 0.78) {
              const boff = off + bd + 1.4 + r() * 3.4;
              const bx = x0 + tx * s + (-tz) * boff * side, bz = z0 + tz * s + tx * boff * side;
              const bw2 = 6 + r() * 7, bd2 = 7 + r() * 6;
              if (!tooClose(bx, bz, Math.max(bw2, bd2) * 0.55 + 0.4) && footClear(bx, bz, ang, bw2, bd2, 0.35, Math.hypot(bx, bz) > 900) && (!this.waterSegs.length || this.distToWater(bx, bz) > Math.max(bw2, bd2) * 0.55 + 7)) {
                const fl2 = 2 + Math.floor(r() * 5 * tall);
                place(bx, bz, ang + (r() - 0.5) * 0.25, bw2, bd2, fl2 * 3.2, palette[Math.floor(r() * palette.length)], true, bt);
              }
            }
          }
        }
        carry = (carry + L) % 10;
      }
    }
    let _v = 0, _q = 0;
    for (const ch of chunks.values()) { _v += ch.pos.length / 3; _q += ch.idx.length / 3; }
    let _rv = 0, _rq = 0;
    for (const ch of railChunks.values()) { _rv += ch.pos.length / 3; _rq += ch.idx.length / 3; }
    this.stats = { buildings: this.buildings.length, verts: Math.round(_v), tris: Math.round(_q), chunks: chunks.size, shops: shopQuads, shopChunks: shopChunks.size, shopMirrored, balconies: railQuads, railTris: Math.round(_rq) };
    this.chunkMeshes = [];
    this.shopMeshes = [];
    if (shopQuads) {
      this.shopMat = new THREE.MeshStandardMaterial({ map: this.shop.tex, emissiveMap: this.shop.tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide });
      for (const s of shopChunks.values()) {
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
        sg.setAttribute('normal', new THREE.Float32BufferAttribute(s.nrm, 3));
        sg.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
        sg.setIndex(s.idx); sg.computeBoundingSphere();
        const sm = new THREE.Mesh(sg, this.shopMat); sm.receiveShadow = true; this.scene.add(sm);
        this.shopMeshes.push(sm); this.chunkMeshes.push(sm);
      }
      this.shopMesh = this.shopMeshes[0] || null;
    }
    this.railMeshes = [];
    for (const ch of railChunks.values()) {
      if (!ch.idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ch.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(ch.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(ch.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(ch.col, 3));
      g.setIndex(ch.idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, this.railMat); m.castShadow = false; m.receiveShadow = true;
      this.scene.add(m); this.railMeshes.push(m); this.chunkMeshes.push(m);
    }
    for (const ch of chunks.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ch.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(ch.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(ch.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(ch.col, 3));
      g.setIndex(ch.idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, this.bMat); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); this.chunkMeshes.push(m);
    }
  }

  // circle vs buildings; returns push-out vector or null
  collideCircle(x, z, rad) {
    const gx = Math.floor(x / 60), gz = Math.floor(z / 60); let px = 0, pz = 0, hit = false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = this.bGrid.get((gx + i) * 100003 + (gz + j)); if (!l) continue;
      for (const bi of l) {
        const b = this.buildings[bi]; const dx = x - b.x, dz = z - b.z;
        if (dx * dx + dz * dz > 400) continue;
        const cs = Math.cos(b.a), sn = Math.sin(b.a);
        const lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs;
        const cx = Math.max(-b.hw, Math.min(b.hw, lx)), cz = Math.max(-b.hd, Math.min(b.hd, lz));
        let ddx = lx - cx, ddz = lz - cz; const d2 = ddx * ddx + ddz * ddz;
        if (d2 < rad * rad) {
          let d = Math.sqrt(d2), nx, nz;
          if (d < 1e-4) { // centre inside box
            const ox = b.hw - Math.abs(lx), oz = b.hd - Math.abs(lz);
            if (ox < oz) { nx = Math.sign(lx) || 1; nz = 0; d = -ox; } else { nx = 0; nz = Math.sign(lz) || 1; d = -oz; }
          } else { nx = ddx / d; nz = ddz / d; }
          const pen = rad - d; const wx = nx * cs - nz * sn, wz = nx * sn + nz * cs;
          px += wx * pen; pz += wz * pen; hit = true;
        }
      }
    }
    return hit ? { x: px, z: pz } : null;
  }

  // pedestrians on the pavements: one instanced mesh, paced along the kerb, respawned
  // near the camera so the street is never empty in view
  buildPeople() {
    const r = rng(4242);
    const parts = [];
    // A person built from the parts that actually carry a silhouette at 10-20 m: hips, a
    // waist narrower than the chest, shoulders, a neck, a head with hair, and limbs that are
    // separate instances so they can swing. Boxes are still boxes, but the proportions and the
    // swing are what make it read as a walking person instead of a post.
    const bx = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    // rounded parts where the box silhouette was the giveaway: head, shoulders and limbs
    const cyl = (rt, rb, h, x, y, z, seg) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg || 5); g.translate(x, y, z); return g; };
    const sph = (rad, x, y, z, ws, hs) => { const g = new THREE.SphereGeometry(rad, ws || 8, hs || 6); g.translate(x, y, z); return g; };
    // One proportion table, taken off the total height, so nothing drifts: head 13%,
    // neck 3%, trapezius 4%, hip-to-shoulder 31%, legs 48%, shoulders 23% of height wide,
    // hips 16%, arm 44%. Measured on the old model the head was 18% and the legs 40%,
    // which is what made adults read as children or robots.
    const H = 1.75;
    const HIP_Y = 0.48 * H;            // 0.840  hip joint
    const SHO_Y = 0.79 * H;            // 1.383  shoulder line
    const geo = mergeGeos([
      cyl(0.140, 0.128, 0.26, 0, HIP_Y + 0.07, 0),   // pelvis, overlaps the torso above it
      cyl(0.150, 0.140, 0.34, 0, HIP_Y + 0.30, 0),   // lower torso
      cyl(0.185, 0.150, 0.14, 0, HIP_Y + 0.50, 0),   // chest
      cyl(0.200, 0.185, 0.07, 0, SHO_Y - 0.02, 0),   // shoulder line, 23% of height wide
      cyl(0.070, 0.200, 0.07, 0, SHO_Y + 0.035, 0),  // trapezius: shoulders up to the neck
      cyl(0.047, 0.055, 0.06, 0, SHO_Y + 0.10, 0),   // neck, 3% of height
    ]);
    /* 1,120 triangles per pedestrian was 40% of the whole frame for figures that are a few
       pixels tall at 30 m. The head is 8x6 and the hair 8x4: at any distance the player sees
       them from, the silhouette is identical. */
    const headGeo = (() => { const g = new THREE.SphereGeometry(0.100, 8, 6); g.scale(0.90, 1.14, 0.98); g.translate(0, SHO_Y + 0.244, 0); return g; })();
    const hairGeo = (() => { const g = new THREE.SphereGeometry(0.102, 8, 4); g.scale(0.94, 0.90, 1.01); g.translate(0, SHO_Y + 0.283, -0.004); return g; })();
    // limbs are built with their origin at the joint, so a rotation about local X swings them
    const bent = (rt, rb, h, x, y, z, tilt) => { const g = new THREE.CylinderGeometry(rt, rb, h, 5); g.rotateX(tilt); g.translate(x, y, z); return g; };
    const legGeo = mergeGeos([
      cyl(0.076, 0.056, 0.42, 0, -0.21, 0),            // thigh
      sph(0.054, 0, -0.42, 0.006, 6, 4),               // knee joint, hides the seam
      bent(0.054, 0.040, 0.38, 0, -0.605, 0.026, -0.12), // shin, knee bent forward
      bx(0.100, 0.056, 0.20, 0, -0.815, 0.070),        // foot, under the bent ankle
    ]);
    const armGeo = mergeGeos([
      cyl(0.048, 0.040, 0.35, 0, -0.175, 0), // upper arm
      cyl(0.038, 0.032, 0.31, 0, -0.505, 0), // forearm
      sph(0.043, 0, -0.68, 0, 6, 4),         // hand: 0.77 m total, 44% of height
    ]);
    const spots = [];
    for (const p of this.polys) {
      if (p.cls > 2 || p.det !== 0) continue;
      const a = p.xz, w = ROAD_W[p.cls];
      for (let i = 0; i < a.length / 2 - 1; i++) {
        const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 6) continue;
        const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
        for (let s2 = r() * 10; s2 < L; s2 += 12 + r() * 12) {
          const sd = r() < 0.5 ? 1 : -1;
          const nx = -tz * sd, nz = tx * sd;
          let off = w / 2 + 1.7 + r() * 1.7, px = 0, pz = 0, ok = false;
          for (let k = 0; k < 10; k++) {          // step out until the pavement is really pavement
            px = x0 + tx * s2 + nx * off; pz = z0 + tz * s2 + nz * off;
            if (this.roadAt(px, pz).d > 1.2 && !this.collideCircle(px, pz, 0.5)) { ok = true; break; }
            off += 0.7;
          }
          if (ok) spots.push({ x: px, z: pz, tx, tz, nx, nz });
        }
      }
    }
    if (!spots.length) return;
    const N = this.q && this.q.low ? 190 : 260;
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
    const mk = (g, n, m) => {
      const im = new THREE.InstancedMesh(g, m, n);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false;
      return im;
    };
    const im = mk(geo, N, mat);
    const hm = mk(headGeo, N, mat.clone());
    const hairM = mk(hairGeo, N, new THREE.MeshStandardMaterial({ color: 0x1d1a17, roughness: 0.95, metalness: 0 }));
    const legM = mk(legGeo, N * 2, mat.clone());
    const armM = mk(armGeo, N * 2, mat.clone());
    this.pedMeshes = [im, hm, hairM, legM, armM];
    const skin = [0xb08356, 0x8d5f3c, 0xd8b08a, 0x6f4a2f];
    const cloth = [0x2b3a55, 0x6d2f2f, 0x394b3a, 0x8a8f96, 0x1f2226, 0xc9c2b2, 0x4a3f6b, 0x8b6b3a];
    const col = new THREE.Color();
    this.people = [];
    for (let i = 0; i < N; i++) {
      const sp = spots[Math.floor(r() * spots.length)];
      const pc = new THREE.Color(cloth[Math.floor(r() * cloth.length)]);
      col.setHex(skin[Math.floor(r() * skin.length)]);
      const sc = skin[Math.floor(r() * skin.length)];
      im.setColorAt(i, pc);
      hm.setColorAt(i, col.clone().setHex(sc));
      const trouser = [0x4a5262, 0x3a404b, 0x5b637a, 0x6d6352, 0x4e5c52, 0x9a8f7e][Math.floor(r() * 6)];
      legM.setColorAt(i * 2, col.clone().setHex(trouser)); legM.setColorAt(i * 2 + 1, col.clone().setHex(trouser));
      armM.setColorAt(i * 2, pc); armM.setColorAt(i * 2 + 1, pc);
      this.people.push({ x: sp.x, z: sp.z, tx: sp.tx, tz: sp.tz, nx: sp.nx, nz: sp.nz, dir: r() < 0.5 ? 1 : -1, trav: 0, ph: r() * 6.28, spd: 0.85 + r() * 0.6, sc: 0.92 + r() * 0.16, pc, cross: 0, wait: 0, gait: 1, push: 0, crossRun: 0 });
    }
    this.peopleMesh = im; this.headMesh = hm; this.legMesh = legM; this.armMesh = armM; this.hairMesh = hairM;
    this.peopleSpots = spots;
    for (const m of this.pedMeshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    this.spotGrid = new Map(); this._cand = [];
    for (const sp of spots) {
      const k = Math.floor(sp.x / 128) * 100003 + Math.floor(sp.z / 128);
      let l = this.spotGrid.get(k); if (!l) this.spotGrid.set(k, l = []); l.push(sp);
    }
    // every limb mesh has to be in the scene or the walk has no legs and no arms: the body
    // and head were added, the limbs were built, animated every frame and never drawn. That
    // is why a pedestrian read as a bowling pin - it literally had no arms and no legs.
    for (const m of this.pedMeshes) this.scene.add(m);
    this.tmpM = new THREE.Matrix4(); this.tmpQ = new THREE.Quaternion(); this.tmpV3 = new THREE.Vector3(); this.tmpS = new THREE.Vector3(); this.tmpUp = new THREE.Vector3(0, 1, 0);
    this.peopleT = 0;
  }
  placePerson(p, camPos, maxD) {
    const spots = this.peopleSpots;
    const far = maxD || 125;
    if (!camPos) { const sp = spots[(Math.random() * spots.length) | 0]; if (sp) { p.x = sp.x; p.z = sp.z; p.tx = sp.tx; p.tz = sp.tz; p.nx = sp.nx; p.nz = sp.nz; } p.trav = 0; p.chk = 0; return; }
    const cand = this._cand; cand.length = 0;
    const cx = Math.floor(camPos.x / 128), cz = Math.floor(camPos.z / 128);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const l = this.spotGrid.get((cx + i) * 100003 + (cz + j)); if (!l) continue;
      for (const s of l) { const d = Math.hypot(s.x - camPos.x, s.z - camPos.z); if (d > 15 && d < far) cand.push(s); }
    }
    if (!cand.length) { p.trav = 0; p.chk = 0; return; }
    for (let t = 0; t < 8; t++) {
      const sp = cand[(Math.random() * cand.length) | 0];
      const jit = (Math.random() - 0.5) * 12;
      const nx = sp.x + sp.tx * jit, nz = sp.z + sp.tz * jit;
      if (this.roadAt(nx, nz).d > 0.9) { p.x = nx; p.z = nz; }
      else { p.x = sp.x; p.z = sp.z; }
      p.tx = sp.tx; p.tz = sp.tz; p.nx = sp.nx; p.nz = sp.nz;
      p.dir = Math.random() < 0.5 ? 1 : -1; p.trav = 0; p.chk = 0;
      return;
    }
  }


  tickPeople(dt, camPos, carPos) {
    if (!this.people || !this.peopleMesh) return;
    if (!this._pedTmp) {
      this._pedTmp = { Qs: new THREE.Quaternion(), Qs2: new THREE.Quaternion(), V2: new THREE.Vector3(), OFF: new THREE.Vector3() };
      this._pedTmp.XAX = new THREE.Vector3(1, 0, 0); this._pedTmp.ZAX = new THREE.Vector3(0, 0, 1);
    }
    const { Qs, Qs2, V2, OFF } = this._pedTmp, XAX = this._pedTmp.XAX, ZAX = this._pedTmp.ZAX;
    this.peopleT += dt;
    const M = this.tmpM, Q = this.tmpQ, V = this.tmpV3, S = this.tmpS, up = this.tmpUp;
    const HIP_Y = 0.84, SHO_Y = 1.3825;
    const shown = this.peopleMesh.count || this.people.length;
    let budget = 10;   // cap the reshuffles per frame so a fast drive never spikes
    let nearCount = 0, crossing = 0;
    if (this._crossingNow === undefined) this._crossingNow = 0;
    this._crossTime = (this._crossTime || 0) + dt;
    if (this._crossingNow && this._crossTime > 20) { this._crossingNow = 0; this._crossTime = 0; }   // stuck crosser safety valve
    // every pedestrian keeps walking even when the quality level only draws some of them,
    // so nobody is left frozen in the road when the count comes back up
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      const cdx = camPos ? p.x - camPos.x : 0, cdz = camPos ? p.z - camPos.z : 0;
      if (cdx * cdx + cdz * cdz < 3600) nearCount++;
      if (p.cross > 0) crossing++;
      const adx = carPos ? p.x - carPos.x : 1e9, adz = carPos ? p.z - carPos.z : 1e9;
      const carD2 = adx * adx + adz * adz;

      /* ---- behaviour: walk, wait at the kerb, step across, give way to the car ---- */
      if (p.wait > 0) {
        // standing at the kerb before stepping off: legs still, no drift
        p.wait -= dt; p.gait = 0;
        if (p.wait <= 0) { p.cross = 1; p.crossRun = 0; p.gait = 1; }
      } else if (p.cross > 0) {
        const step = 1.35 * dt;
        // a car coming down the road freezes the walk mid-stride: the cheapest way to read as
        // "he saw me" without any physics
        if (carD2 < 30) { p.gait = 0; }
        else {
          p.gait = 1;
          p.x -= p.nx * step; p.z -= p.nz * step;
          p.crossRun += step; p.trav += step; p.ph += step * 3.6;
        }
        // crossed far enough that the far pavement is under him: carry on that side
        if (p.crossRun > 6 && this.roadAt(p.x, p.z).d > 0.9) { p.cross = 0; p.nx = -p.nx; p.nz = -p.nz; p.dir = -p.dir; this._crossingNow = 0; }
        else if (p.crossRun > 26) { p.cross = 0; this._crossingNow = 0; }   // never walk off into nothing
      } else {
        const step = p.spd * p.dir * dt * (p.gait === 0 ? 0 : 1);
        p.x += p.tx * step; p.z += p.tz * step; p.trav += Math.abs(step);
        p.ph += Math.abs(step) * 3.6;
        p.chk = (p.chk || 0) + Math.abs(step);
        // one crossing at a time, and only somewhere the player can see it
        if (!this._crossingNow && carPos && carD2 > 400 && carD2 < 2500 && Math.random() < dt * 0.6) {
          p.wait = 0.7 + Math.random() * 1.6; p.gait = 0; p._willCross = 1; this._crossingNow = 1;
        }
        // turn back at the end of a stretch instead of teleporting: a walker who reverses
        // reads as a person, a walker who vanishes and reappears 30 m away reads as a bug
        if (p.trav > 60) { p.trav = 0; p.dir = -p.dir; }
        else if (p.chk > 0.8) {
          p.chk = 0;
          // a bend in the road leaves the walker in the gutter. Step him back onto the
          // pavement instead of teleporting him: same cost, no pop.
          if (this.roadAt(p.x, p.z).d < 0.8) {
            let fixed = false;
            for (let k = 1; k <= 6 && !fixed; k++) {
              const sx = p.x + p.nx * 0.6 * k, sz = p.z + p.nz * 0.6 * k;
              if (this.roadAt(sx, sz).d > 1.2) { p.x = sx; p.z = sz; fixed = true; }
            }
            // still nowhere to stand: walk back the way he came rather than pop out of sight
            if (!fixed) { p.dir = -p.dir; p.trav = 0; }
          }
        }
        else if (camPos && cdx * cdx + cdz * cdz > 125 * 125 && budget > 0) { budget--; this.placePerson(p, camPos); }
      }
      // step aside when the car is on top of him: a lateral shove that eases back out
      const wantPush = carD2 < 36 ? 0.9 : 0;
      p.push = (p.push || 0) + Math.max(-2 * dt, Math.min(2 * dt, wantPush - (p.push || 0)));
      if (i >= shown) continue;
      // a walk with weight: the body rises on the passing leg, the shoulders roll, and the
      // arms swing against the legs instead of with them
      const gait = p.gait === 0 ? 0 : 1;
      const s1 = Math.sin(p.ph) * gait, s2 = Math.sin(p.ph * 2) * gait;
      const bob = Math.abs(s1) * 0.045;
      const sway = Math.sin(p.ph * 0.5) * 0.045 * gait;
      const yaw = p.cross > 0 ? Math.atan2(-p.nx, -p.nz) : Math.atan2(p.tx * p.dir, p.tz * p.dir);
      Q.setFromAxisAngle(up, yaw);
      V.set(p.x + p.nx * (sway + (p.push || 0)), PAVE_Y + bob, p.z + p.nz * (sway + (p.push || 0))); S.set(p.sc, p.sc, p.sc);
      M.compose(V, Q, S);
      this.peopleMesh.setMatrixAt(i, M);
      this.headMesh.setMatrixAt(i, M);
      this.hairMesh.setMatrixAt(i, M);
      // limbs: each one is its own instance so it can rotate about its joint
      const lean = 0.06 + s2 * 0.02;
      for (let k = 0; k < 2; k++) {
        const sgn = k ? 1 : -1;
        const swing = s1 * 0.40 * sgn;
        // leg
        Qs.setFromAxisAngle(XAX, swing).premultiply(Q);
        OFF.set(0.105 * sgn * p.sc, HIP_Y * p.sc, 0).applyQuaternion(Q);
        V2.copy(V).add(OFF);
        M.compose(V2, Qs, S);
        this.legMesh.setMatrixAt(i * 2 + k, M);
        // arm, opposite phase, plus a little outward flare
        Qs.setFromAxisAngle(XAX, -swing * 0.8 - lean).premultiply(Q);
        Qs2.setFromAxisAngle(ZAX, 0.05 * sgn).premultiply(Qs);
        OFF.set(0.155 * sgn * p.sc, (SHO_Y - 0.03) * p.sc, 0).applyQuaternion(Q);
        V2.copy(V).add(OFF);
        M.compose(V2, Qs2, S);
        this.armMesh.setMatrixAt(i * 2 + k, M);
      }
    }
    /* the street has to have people in it where the player is. Scattered over a 36 km town,
       260 walkers left the pavement around the car empty - which reads as a dead street even
       though everyone is walking. Pull distant walkers into a 15-45 m band, off in the
       distance where the move cannot be seen. */
    let topUp = 3;
    if (camPos && nearCount < 12) {
      for (let i = 0; i < this.people.length && topUp > 0; i++) {
        const p = this.people[i];
        if (p.cross > 0 || p.wait > 0) continue;
        const dx = p.x - camPos.x, dz = p.z - camPos.z;
        if (dx * dx + dz * dz > 90 * 90) { topUp--; this.placePerson(p, camPos, 45); }
      }
    }
    for (const m of this.pedMeshes) m.instanceMatrix.needsUpdate = true;
  }

  buildProps() {
    const r = rng(77);
    // street lamps (merged) + trees (merged), chunked
    const lampPos = [], treePos = [], palmPos = [];
    for (const p of this.polys) {
      if (p.cls > 1 || p.det !== 0) continue;
      const a = p.xz; const w = ROAD_W[p.cls]; let acc = 0;
      for (let i = 0; i < a.length / 2 - 1; i++) {
        const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue; const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
        for (let s = (35 - acc % 35) % 35; s < L; s += 35) {
          const side = Math.floor((acc + s) / 35) % 2 ? 1 : -1;
          const off = w / 2 + 2.4;
          const lx2 = x0 + tx * s + (-tz) * off * side, lz2 = z0 + tz * s + tx * off * side;
          if (this.roadAt(lx2, lz2).d < 1.1) continue;   // never on any carriageway, junctions included
          lampPos.push([lx2, lz2, Math.atan2(-tz * side, -tx * side)]);
        }
        acc += L;
      }
    }
    // A tree goes on the pavement, never in the roadway: its centre must be further from the
    // centreline than half the carriageway + the 2.6 m pavement + 1 m clear. Its base sits on
    // whatever it stands on - the pavement ribbon is 7 m wide and 24 cm high - and never inside
    // a building footprint or in the canal. Every tree is recorded so the two counts can be run.
    this.treePts = [];
    let treeOnRoad = 0, treeInBld = 0;
    for (const p of this.polys) {
      if (p.cls > 2 || p.det !== 0) continue; const a = p.xz; const w = ROAD_W[p.cls];
      for (let i = 0; i < a.length / 2 - 1; i++) {
        const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue; const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
        for (let s = r() * 14; s < L; s += 16 + r() * 22) {
          const side = r() < 0.5 ? 1 : -1; const off = w / 2 + 3.7 + r() * 1.5;
          const x = x0 + tx * s + (-tz) * off * side, z = z0 + tz * s + tx * off * side;
          const ri2 = this.roadAt(x, z);
          if (ri2.d < 3.6) { treeOnRoad++; continue; }
          if (this.collideCircle(x, z, 1.9)) { treeInBld++; continue; }
          if (this.waterSegs.length && this.distToWater(x, z) < 5) continue;
          const gy = ri2.d < 7.0 ? PAVE_Y : 0;
          const sp = r() < 0.28 ? 3 : Math.floor(r() * 3);
          if (r() < 0.22) palmPos.push([x, z, r()]); else treePos.push([x, z, r(), sp, gy]);
          this.treePts.push([x, z, gy, sp]);
        }
      }
    }
    this.treeStats = { trees: treePos.length, palms: palmPos.length, onRoad: treeOnRoad, inBuilding: treeInBld };
    // lamps: pole + arm + head
    const lampGeos = [];
    // a pole thinner than a pixel at 100 m leaves the head floating in the sky, which reads as a
    // water tank hanging over the street: keep the mast chunky and pull the head in close
    const poleG = new THREE.CylinderGeometry(0.13, 0.17, 7.5, 6); poleG.translate(0, 3.75, 0);
    const armG = new THREE.BoxGeometry(0.14, 0.14, 1.5); armG.translate(0, 7.42, 0.75);
    const headG = new THREE.BoxGeometry(0.34, 0.13, 0.72); headG.translate(0, 7.34, 1.4);
    const merge = (geos, mats) => geos;
    const chunkBy = (arr, size) => { const mp = new Map(); for (const a of arr) { const k = Math.floor(a[0] / size) * 1000 + Math.floor(a[1] / size); let l = mp.get(k); if (!l) mp.set(k, l = []); l.push(a); } return [...mp.values()]; };
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4a4e55, roughness: 0.6, metalness: 0.6 });
    this.lampHeadMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, emissive: 0xffd9a0, emissiveIntensity: 0 });
    this.lampItems = []; this.lampHidden = new Set(); this.lampGrid = new Map();
    // street furniture is instanced per 500 m cell, which is thousands of tiny draw calls: the
    // far cells are kept here so the frame loop can drop the ones past the point of being a pixel
    this.propMeshes = []; this.glowMeshes = [];
    const paG = mergeGeos([poleG, armG]);   // pole and arm share a material: one mesh, not two
    for (const grp of chunkBy(lampPos, 500)) {
      const mp = new THREE.InstancedMesh(paG, poleMat, grp.length), ma = null, mh = new THREE.InstancedMesh(headG, this.lampHeadMat, grp.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
      grp.forEach(([x, z, ang], i) => {
        q.setFromAxisAngle(up, Math.PI / 2 - ang); ps.set(x, 0, z); m4.compose(ps, q, sc);
        const base = m4.clone(); mp.setMatrixAt(i, base); mh.setMatrixAt(i, base);
        const k = this.lampItems.length;
        this.lampItems.push({ x, z, meshes: [mp, mh], i, base });
        const gkey = Math.floor(x / 24) * 100003 + Math.floor(z / 24);
        let lg = this.lampGrid.get(gkey); if (!lg) this.lampGrid.set(gkey, lg = []); lg.push(k);
      });
      for (const m of [mp, mh]) { m.castShadow = false; m.computeBoundingSphere(); this.scene.add(m); this.propMeshes.push(m); }
    }
    // ground light pools (night only)
    const glowTex = canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,214,150,0.55)'); g.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    this.glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const glowG = new THREE.PlaneGeometry(14, 14); glowG.rotateX(-Math.PI / 2);
    for (const grp of chunkBy(lampPos, 500)) {
      const mg = new THREE.InstancedMesh(glowG, this.glowMat, grp.length); const m4 = new THREE.Matrix4();
      grp.forEach(([x, z, ang], i) => { m4.makeTranslation(x + Math.cos(ang) * 1.6, 0.12, z - Math.sin(ang) * 1.6); mg.setMatrixAt(i, m4); });
      mg.computeBoundingSphere(); this.scene.add(mg); this.glowMeshes.push(mg);
    }
    // trees: four species, each one a trunk with branches and a crown of 3-4 clumps, 4-7 m tall.
    // A single cylinder with one ball on top is what made the streets read as lollipops.
    const mergeCol = (parts) => {
      const pos = [], nrm = [], col = [], idx = []; let off = 0;
      for (const pt of parts) {
        const gg = pt.g; const pp = gg.attributes.position, nn = gg.attributes.normal;
        for (let i = 0; i < pp.count; i++) { pos.push(pp.getX(i), pp.getY(i), pp.getZ(i)); nrm.push(nn.getX(i), nn.getY(i), nn.getZ(i)); col.push(pt.c[0], pt.c[1], pt.c[2]); }
        if (gg.index) for (let i = 0; i < gg.index.count; i++) idx.push(gg.index.getX(i) + off); else for (let i = 0; i < pp.count; i++) idx.push(i + off);
        off += pp.count;
      }
      const m = new THREE.BufferGeometry();
      m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      m.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      m.setIndex(idx); return m;
    };
    const BARK = [0.30, 0.22, 0.16], BARK2 = [0.25, 0.18, 0.13];
    const hue = (h2, l2) => new THREE.Color().setHSL(h2, 0.34, l2).toArray();
    const treeGeo = (kind) => {
      const parts = [];
      if (kind === 1) {           // casuarina: tall and narrow
        const t = new THREE.CylinderGeometry(0.13, 0.24, 4.4, 6); t.translate(0, 2.2, 0); parts.push({ g: t, c: BARK });
        for (let i = 0; i < 2; i++) { const br = new THREE.CylinderGeometry(0.05, 0.09, 1.2, 5); br.rotateZ(0.5); br.rotateY(i * 3.1); br.translate(Math.cos(i * 3.1) * 0.35, 4.1, Math.sin(i * 3.1) * 0.35); parts.push({ g: br, c: BARK2 }); }
        for (const [x, y, z, r2] of [[0, 5.1, 0, 1.05], [0.55, 4.4, 0.3, 0.8], [-0.5, 4.5, -0.35, 0.75]]) { const c = new THREE.IcosahedronGeometry(r2, 1); c.scale(1, 1.25, 1); c.translate(x, y, z); parts.push({ g: c, c: hue(0.28, 0.24) }); }
      } else if (kind === 2) {    // jacaranda: wide, low, a violet flush in the crown
        const t = new THREE.CylinderGeometry(0.17, 0.28, 2.3, 6); t.translate(0, 1.15, 0); parts.push({ g: t, c: BARK });
        for (let i = 0; i < 3; i++) { const br = new THREE.CylinderGeometry(0.06, 0.11, 1.4, 5); br.rotateZ(0.85); br.rotateY(i * 2.09); br.translate(Math.cos(i * 2.09) * 0.5, 2.7, Math.sin(i * 2.09) * 0.5); parts.push({ g: br, c: BARK2 }); }
        for (const [x, y, z, r2] of [[0, 3.6, 0, 1.35], [1.1, 3.3, 0.4, 0.95], [-1.0, 3.35, -0.45, 0.9], [0.15, 4.1, -0.5, 0.8]]) { const c = new THREE.IcosahedronGeometry(r2, 1); c.scale(1.15, 0.8, 1.15); c.translate(x, y, z); parts.push({ g: c, c: hue(0.72, 0.30) }); }
      } else {                    // ficus: the big round street tree
        const t = new THREE.CylinderGeometry(0.19, 0.32, 2.6, 6); t.translate(0, 1.3, 0); parts.push({ g: t, c: BARK });
        for (let i = 0; i < 3; i++) { const br = new THREE.CylinderGeometry(0.07, 0.13, 1.6, 5); br.rotateZ(0.62); br.rotateY(i * 2.09); br.translate(Math.cos(i * 2.09) * 0.5, 3.0, Math.sin(i * 2.09) * 0.5); parts.push({ g: br, c: BARK2 }); }
        for (const [x, y, z, r2] of [[0, 3.95, 0, 1.5], [1.0, 3.55, 0.35, 1.1], [-0.9, 3.6, -0.5, 1.15], [0.2, 4.4, -0.7, 0.95]]) { const c = new THREE.IcosahedronGeometry(r2, 1); c.scale(1, 0.85, 1); c.translate(x, y, z); parts.push({ g: c, c: hue(0.27, 0.25) }); }
      }
      return mergeCol(parts);
    };
    const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
    const treeGeos = [treeGeo(0), treeGeo(1), treeGeo(2)];
    for (let sp = 0; sp < 3; sp++) {
      const list = treePos.filter((t) => t[3] === sp);
      if (!list.length) continue;
      for (const grp of chunkBy(list, 500)) {
        const im = new THREE.InstancedMesh(treeGeos[sp], treeMat, grp.length);
        const m4 = new THREE.Matrix4(), col = new THREE.Color();
        grp.forEach(([x, z, k, s3, gy], i) => { const sc = 0.82 + k * 0.38; m4.makeScale(sc, sc, sc); m4.setPosition(x, gy, z); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHSL(0.5 + k * 0.02, 0.05, 0.92 + k * 0.08)); });
        im.castShadow = true; im.computeBoundingSphere(); this.scene.add(im); this.propMeshes.push(im);
      }
    }
    // palms share the tree bark material
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 1 });
    // palms
    const ptrunk = new THREE.CylinderGeometry(0.26, 0.40, 7, 6); ptrunk.translate(0, 3.5, 0);
    const frond = new THREE.ConeGeometry(0.35, 3.2, 4); frond.rotateZ(Math.PI / 2); frond.translate(1.6, 0, 0);
    const palmCrown = []; for (let i = 0; i < 8; i++) { const g = frond.clone(); g.rotateZ(-0.35); g.rotateY((i / 8) * Math.PI * 2); g.translate(0, 7, 0); palmCrown.push(g); }
    const pcG = mergeGeos(palmCrown);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
    for (const grp of chunkBy(palmPos, 500)) {
      const a = new THREE.InstancedMesh(ptrunk, trunkMat, grp.length), b = new THREE.InstancedMesh(pcG, frondMat, grp.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), ps = new THREE.Vector3();
      grp.forEach(([x, z, k], i) => { const s = 0.8 + k * 0.5; q.setFromAxisAngle(up, k * 6.28); sc.set(s, s, s); ps.set(x, this.roadAt(x, z).d < 7.0 && this.roadAt(x, z).d > 0.2 ? PAVE_Y : 0, z); m4.compose(ps, q, sc); a.setMatrixAt(i, m4); b.setMatrixAt(i, m4); });
      for (const m of [a, b]) { m.castShadow = true; m.computeBoundingSphere(); this.scene.add(m); this.propMeshes.push(m); }
    }
    // ---- kiosks (كبازي): a lit box on the pavement, awning, goods hanging off the front ----
    this.kioskPts = [];
    const kioskPos = [];
    let kioskOnRoad = 0, kioskInBld = 0;
    for (const p of this.polys) {
      if (p.cls > 1 || p.det !== 0) continue;
      const a = p.xz, w = ROAD_W[p.cls];
      for (let i = 0; i < a.length / 2 - 1; i++) {
        const x0 = a[i * 2], z0 = a[i * 2 + 1], x1 = a[i * 2 + 2], z1 = a[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 40) continue;
        const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
        for (let s2 = 18 + r() * 40; s2 < L - 12; s2 += 70 + r() * 60) {
          if (r() < 0.35) continue;
          const side = r() < 0.5 ? 1 : -1;
          const off = w / 2 + 3.4 + r() * 1.0;
          const x = x0 + tx * s2 + (-tz) * off * side, z = z0 + tz * s2 + tx * off * side;
          const ri3 = this.roadAt(x, z);
          if (ri3.d < 2.9) { kioskOnRoad++; continue; }
          if (this.collideCircle(x, z, 2.0)) { kioskInBld++; continue; }
          if (this.waterSegs.length && this.distToWater(x, z) < 5) continue;
          // the front faces the road
          kioskPos.push([x, z, Math.atan2(-(-tz) * side, -(-tx) * side), ri3.d < 7.0 ? PAVE_Y : 0]);
          this.kioskPts.push([x, z]);
        }
      }
    }
    this.kioskStats = { kiosks: kioskPos.length, onRoad: kioskOnRoad, inBuilding: kioskInBld };
    const kp = [];
    const kb = new THREE.BoxGeometry(1.9, 2.1, 1.7); kb.translate(0, 1.05, 0); kp.push({ g: kb, c: [0.88, 0.88, 0.85] });
    const kr = new THREE.BoxGeometry(2.35, 0.12, 2.05); kr.translate(0, 2.16, 0.06); kp.push({ g: kr, c: [0.16, 0.30, 0.46] });
    const kg = new THREE.BoxGeometry(1.5, 0.8, 0.06); kg.translate(0, 1.5, 0.87); kp.push({ g: kg, c: [0.26, 0.33, 0.38] });
    const kc = new THREE.BoxGeometry(1.7, 0.1, 0.4); kc.translate(0, 1.02, 0.98); kp.push({ g: kc, c: [0.52, 0.40, 0.28] });
    const ks = new THREE.BoxGeometry(2.2, 0.40, 0.09); ks.translate(0, 2.44, 0.82); kp.push({ g: ks, c: [0.93, 0.90, 0.82] });
    for (let i = 0; i < 3; i++) {
      const g = new THREE.BoxGeometry(0.30, 0.52, 0.04); g.translate(-0.62 + i * 0.62, 1.95, 1.04);
      kp.push({ g, c: [[0.76, 0.19, 0.15], [0.90, 0.70, 0.16], [0.18, 0.48, 0.30]][i] });
    }
    const kioskG = mergeCol(kp);
    const kioskMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 });
    for (const grp of chunkBy(kioskPos, 500)) {
      const im = new THREE.InstancedMesh(kioskG, kioskMat, grp.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
      grp.forEach(([x, z, ang, gy], i) => { q.setFromAxisAngle(up, ang); ps.set(x, gy, z); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); });
      im.castShadow = true; im.computeBoundingSphere(); this.scene.add(im); this.propMeshes.push(im);
    }
  }

  /* A marker at the mouth of the open run: two poles and a gold board, so a player who never
     opens the map still sees where the clear kilometre starts. */
  buildOpenRunSign() {
    const r = this.openRun; if (!r) return;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf1f1ea, roughness: 0.6 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.45, emissive: 0x6b4a00, emissiveIntensity: 0.5 });
    const dx = r.x1 - r.x0, dz = r.z1 - r.z0, L = Math.hypot(dx, dz) || 1;
    const sx = -dz / L, sz = dx / L;   // sideways from the run
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 4.4, 8), poleMat);
      pole.position.y = 2.2; pole.castShadow = true; g.add(pole);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 0.14), boardMat);
      board.position.y = 3.6; board.castShadow = true; g.add(board);
      g.position.set(r.x0 + sx * 6.5 * side, 0, r.z0 + sz * 6.5 * side);
      g.rotation.y = Math.atan2(dx, dz);
      this.scene.add(g);
    }
  }

  /* One kilometre of the east road out of town, kept clear of buildings. The city streets are
     narrow by design, and a car that tops out at 150 km/h never gets to use its top half: this is
     the stretch where it does. World coordinates, so z is the map's y with the sign flipped. */
  inOpenRun(x, z) {
    const r = this.openRun; if (!r) return false;
    const dx = r.x1 - r.x0, dz = r.z1 - r.z0, L2 = dx * dx + dz * dz || 1;
    let t = ((x - r.x0) * dx + (z - r.z0) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const px = r.x0 + dx * t, pz = r.z0 + dz * t;
    return Math.hypot(x - px, z - pz) < r.half;
  }

  /* Only what the player can actually see should cast a shadow. The city is merged into 900 m
     chunks and the props into 500 m ones, so this is a per-chunk switch, refreshed four times a
     second: the chunk the car is in plus its neighbours keep casting, everything else stops.
     Before this, every one of the 2,600 building and prop meshes was drawn a second time into the
     shadow map on every frame. */
  updateShadowCasters(cam) {
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (this._scT && t - this._scT < 250) return;
    this._scT = t;
    let on = 0;
    // the sun's shadow camera is only 168 m across, so a chunk only has to cast if its sphere
    // comes within that range of the car. Using the sphere radius keeps a chunk that contains the
    // car (a 900 m chunk's centre can be 640 m away) and drops everything that cannot reach it.
    const RANGE = 168;
    const sweep = (list, pad) => {
      for (const m of list) {
        if (!m.geometry) continue;
        // an InstancedMesh shares one small geometry between every instance, so the geometry's
        // sphere sits at the origin: the instance-level sphere is the one that says where the
        // trees actually are.
        let bs;
        if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); bs = m.boundingSphere; }
        else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); bs = m.geometry.boundingSphere; }
        if (!bs) continue;
        const dx = bs.center.x - cam.x, dz = bs.center.z - cam.z;
        const r = RANGE + (bs.radius || 0) + pad;
        const want = dx * dx + dz * dz < r * r;
        if (m.castShadow !== want) m.castShadow = want;
        if (want) on++;
      }
    };
    sweep(this.chunkMeshes, 0);
    sweep(this.propMeshes, 20);
    this.shadowCasters = on;
  }

  spawnPoint() {
    if (this._spawn) return this._spawn;
    let best = null, bestScore = -1e9;
    for (const p of this.polys) {
      if (p.cls > 1 || p.xz.length < 6) continue;
      for (let i = 0; i < p.xz.length / 2 - 1; i++) {
        const x0 = p.xz[i * 2], z0 = p.xz[i * 2 + 1], x1 = p.xz[i * 2 + 2], z1 = p.xz[i * 2 + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 30) continue;
        const d0 = Math.hypot(x0, z0); if (d0 > 2500) continue;
        const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        const ri = this.roadAt(mx, mz); if (!ri.seg || ri.d > 1.5) continue;
        let clear = true;
        for (let t = -8; t <= 45; t += 6) {
          const px = mx + tx * t, pz = mz + tz * t;
          if (this.collideCircle(px, pz, 3.2)) { clear = false; break; }
          const r2 = this.roadAt(px, pz); if (r2.d > 3) { clear = false; break; }
        }
        if (!clear) continue;
        const score = Math.min(L, 220) - d0 * 0.05 + (p.cls === 0 ? 60 : 0);
        if (score > bestScore) { bestScore = score; best = [mx, mz, mx + tx * 10, mz + tz * 10]; }
      }
    }
    if (!best) {
      for (const p of this.polys) { if (p.cls > 1) continue; for (let i = 0; i < p.xz.length / 2 - 1; i++) { const d = Math.hypot(p.xz[i * 2], p.xz[i * 2 + 1]); if (d < 2000) { this._spawn = [p.xz[i * 2], p.xz[i * 2 + 1], p.xz[i * 2 + 2], p.xz[i * 2 + 3]]; return this._spawn; } } }
    }
    this._spawn = best; return best;
  }

  stationSpot(x, z, wd, tx, tz) {
    // a pull-in beside the road: canopy centre 5-11 m clear of the asphalt edge, clear of buildings
    let best = null, bestScore = -1e9;
    for (const side of [1, -1]) for (let along = -60; along <= 60; along += 4) for (let extra = 0; extra <= 18; extra += 2) {
      const off = wd / 2 + 9 + extra;
      const sx = x + tx * along + (-tz) * off * side;
      const sz = z + tz * along + tx * off * side;
      const ri = this.roadAt(sx, sz); const dd = ri.d;
      if (!ri.seg || ri.seg.det !== 0) continue;
      if (dd < 5 || dd > 11) continue;
      if (this.collideCircle(sx, sz, 4.5)) continue;
      const score = -Math.abs(dd - 7) - Math.abs(along) * 0.05 - extra * 0.05;
      if (score > bestScore) { bestScore = score; best = [sx, sz]; }
    }
    return best;
  }

  buildStations() {
    // fuel stations: deterministic spots beside major roads
    const cand = [];
    for (const p of this.polys) { if (p.cls > 1 || p.det !== 0) continue; const a = p.xz; if (a.length < 12) continue; const k = Math.floor(a.length / 4) * 2; cand.push([a[k], a[k + 1], p]); }
    const r = rng(5); cand.sort((a, b) => a[0] * 0.37 + a[1] * 0.11 - (b[0] * 0.37 + b[1] * 0.11));
    this.stations = [];
    const chosen = []; for (const c of cand) { if (chosen.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) > 700) && chosen.length < 7) chosen.push(c); }
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xe33b2e, roughness: 0.5 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 });
    const stationGroups = [];
    const signMat = new THREE.MeshStandardMaterial({ color: 0xe33b2e, emissive: 0x7e1a12, emissiveIntensity: 0.6, roughness: 0.45 });
    const stripMat = new THREE.MeshStandardMaterial({ color: 0x2f9e57, emissive: 0x1d6b3a, emissiveIntensity: 0.35 });
    const makeStation = (sx, sz, ang) => {
      const g = new THREE.Group(); g.position.set(sx, 0, sz); g.rotation.y = ang;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 9), canopyMat); roof.position.y = 5.2; roof.castShadow = true; g.add(roof);
      const under = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.1, 8.4), lightMat); under.position.y = 4.92; g.add(under);
      for (const [px, pz] of [[-6, -3.5], [6, -3.5], [-6, 3.5], [6, 3.5]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 5, 8), whiteMat); c.position.set(px, 2.5, pz); c.castShadow = true; g.add(c); }
      for (const px of [-3, 3]) { const pump = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.5), canopyMat); pump.position.set(px, 0.75, 0); pump.castShadow = true; g.add(pump); const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 0.45), whiteMat); top.position.set(px, 1.45, 0); g.add(top); }
      // tall pylon sign so the station is findable from a block away
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 9.4, 10), whiteMat); pole.position.set(6.4, 4.7, -5.6); pole.castShadow = true; g.add(pole);
      // shared, not per station: a new material per station is a new draw call after merging
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.8, 3.6), signMat); board.position.set(6.4, 9.9, -5.6); g.add(board);
      const glyph = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.9), whiteMat); glyph.position.set(6.4, 9.9, -5.6); g.add(glyph);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 8.6), stripMat);
      strip.position.y = 0.12; g.add(strip);
      stationGroups.push(g); this.stations.push({ x: sx, z: sz });
    };
    for (const [x, z, p] of chosen) {
      // pull up beside the road, never over the asphalt: search a small patch around the
      // candidate for a spot whose canopy centre clears the carriageway and any building
      const ri0 = this.roadAt(x, z), s0 = ri0.seg;
      let tx, tz, wd;
      if (s0) { const dx0 = s0.x1 - s0.x0, dz0 = s0.z1 - s0.z0, L0 = Math.hypot(dx0, dz0) || 1; tx = dx0 / L0; tz = dz0 / L0; wd = s0.w || ROAD_W[p.cls] || 12; }
      else { const a = p.xz; const k = Math.floor(a.length / 4) * 2; const dx0 = a[k + 2] - a[k], dz0 = a[k + 3] - a[k + 1], L0 = Math.hypot(dx0, dz0) || 1; tx = dx0 / L0; tz = dz0 / L0; wd = ROAD_W[p.cls]; }
      let best = this.stationSpot(x, z, wd, tx, tz);
      if (!best) best = [x + (-tz) * (wd / 2 + 9), z + tx * (wd / 2 + 9)];
      makeStation(best[0], best[1], -Math.atan2(tz, tx));
    }
    // one more just off the road near the spawn, so a new player can always reach fuel
    const sp = this.spawnPoint();
    if (sp) {
      let bestS = null, bestD = 1e9;
      for (let dx = -320; dx <= 320; dx += 12) for (let dz = -320; dz <= 320; dz += 12) {
        const dd = Math.hypot(dx, dz); if (dd < 50 || dd > 300 || dd >= bestD) continue;
        const x = sp[0] + dx, z = sp[1] + dz;
        const ri = this.roadAt(x, z); if (!ri.seg || ri.d < 4 || ri.d > 10) continue;
        if (this.collideCircle(x, z, 4.5)) continue;
        const s = ri.seg; const ddx = s.x1 - s.x0, ddz = s.z1 - s.z0; const l2 = ddx * ddx + ddz * ddz || 1;
        let t = ((x - s.x0) * ddx + (z - s.z0) * ddz) / l2; t = Math.max(0, Math.min(1, t));
        const rx = s.x0 + ddx * t, rz = s.z0 + ddz * t;
        let clear = true;
        for (let k = 1; k < 6; k++) { const px = rx + (x - rx) * (k / 6), pz = rz + (z - rz) * (k / 6); if (this.collideCircle(px, pz, 2.4)) { clear = false; break; } }
        if (!clear) continue;
        const sl = Math.hypot(ddx, ddz) || 1;
        bestS = { x, z, tx: ddx / sl, tz: ddz / sl }; bestD = dd;
      }
      if (bestS) makeStation(bestS.x, bestS.z, -Math.atan2(bestS.tz, bestS.tx));
    }

    // fill the map so no point on a main road is far from fuel
    const samples = [];
    for (const p of this.polys) {
      if (p.cls > 1 || p.det !== 0) continue; const a = p.xz;
      for (let i = 0; i + 3 < a.length; i += 2) {
        const x0 = a[i], z0 = a[i + 1], x1 = a[i + 2], z1 = a[i + 3];
        const L = Math.hypot(x1 - x0, z1 - z0); const n = Math.max(1, Math.round(L / 400));
        for (let k = 0; k < n; k++) samples.push([x0 + (x1 - x0) * (k / n), z0 + (z1 - z0) * (k / n)]);
      }
    }
    const COVER = 5600;
    const nearD = (x, z) => { let m = 1e9; for (const s of this.stations) { const d = Math.hypot(s.x - x, s.z - z); if (d < m) m = d; } return m; };
    for (let guard = 0; guard < 40; guard++) {
      let far = null, farD = COVER, farI = -1;
      for (let i = 0; i < samples.length; i++) { const d = nearD(samples[i][0], samples[i][1]); if (d > farD) { farD = d; far = samples[i]; farI = i; } }
      if (!far) break;
      const ri = this.roadAt(far[0], far[1]); const s = ri.seg;
      let tx, tz, wd;
      if (s) { const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L = Math.hypot(dx, dz) || 1; tx = dx / L; tz = dz / L; wd = s.w || 12; }
      else { tx = 1; tz = 0; wd = 12; }
      let spot = this.stationSpot(far[0], far[1], wd, tx, tz);
      if (!spot) {
        for (const along of [40, -40, 80, -80, 140, -140, 220, -220]) {
          spot = this.stationSpot(far[0] + tx * along, far[1] + tz * along, wd, tx, tz);
          if (spot) break;
        }
      }
      if (!spot) { samples.splice(farI, 1); continue; }
      makeStation(spot[0], spot[1], -Math.atan2(tz, tx));
    }
    /* thirteen little meshes per station is thirteen draw calls per station for something that
       never moves. Bake them into one geometry per material: five calls for the whole town
       instead of ninety-odd. Nothing here animates, so nothing is lost. */
    const byMat = new Map();
    for (const g of stationGroups) {
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const geo = o.geometry.clone();
        geo.applyMatrix4(o.matrixWorld);
        let l = byMat.get(o.material);
        if (!l) byMat.set(o.material, l = []);
        l.push(geo);
      });
    }
    this.stationMeshes = [];
    for (const [mat, geos] of byMat) {
      const m = new THREE.Mesh(mergeGeos(geos), mat);
      m.castShadow = true; m.receiveShadow = true;
      this.scene.add(m); this.stationMeshes.push(m);
    }
  }

  buildLandmarks() {
    const ICON = { mosque: 'جامع', university: 'جامعة', college: 'كلية', school: 'مدرسة', hospital: 'مستشفى',
      clinic: 'عيادة', pharmacy: 'صيدلية', mall: 'مول', supermarket: 'سوبر ماركت', fuel: 'محطة بنزين',
      restaurant: 'مطعم', cafe: 'كافيه', bank: 'بنك', park: 'حديقة', hotel: 'فندق', place_of_worship: 'جامع',
      pitch: 'ملعب', stadium: 'استاد', post_office: 'بريد', police: 'قسم شرطة', government: 'مصلحة',
      bakery: 'فرن', marketplace: 'سوق', cinema: 'سينما', school_: 'مدرسة', kindergarten: 'حضانة' };
    const group = new THREE.Group();
    let made = 0;
    for (const l of this.landmarks) {
      if (Math.hypot(l.x, l.z) > 9000) continue;
      if (this.roadAt(l.x, l.z).d < 1.4) continue;   // no sign pole in the roadway
      const ic = ICON[l.t] || '';
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = 'rgba(8,11,18,0.82)'; x.fillRect(0, 0, 512, 128);
      x.strokeStyle = 'rgba(226,189,107,0.9)'; x.lineWidth = 4; x.strokeRect(3, 3, 506, 122);
      x.fillStyle = '#ffe6a8'; x.font = 'bold 54px "Noto Naskh Arabic", Tahoma, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      let nm = l.n; if (nm.length > 22) nm = nm.slice(0, 21) + '…';
      x.fillText(ic ? nm + ' · ' + ic : nm, 256, 68);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), mat);
      plane.position.set(l.x, 5.4, l.z);
      plane.renderOrder = 4;
      group.add(plane);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 5.4, 6), new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.7, metalness: 0.5 }));
      pole.position.set(l.x, 2.7, l.z); pole.castShadow = false; group.add(pole);
      this.landmarkPairs = this.landmarkPairs || []; this.landmarkPairs.push({ plane, pole, x: l.x, z: l.z });
      made++;
    }
    this.landmarkGroup = group; this.scene.add(group);
    this.landmarkPlanes = group.children.filter((o) => o.isMesh && o.geometry.type === 'PlaneGeometry');
  }

  buildSky() {
    const mat = this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x3d7fd4) }, hor: { value: new THREE.Color(0xbfdcf5) }, sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, sunCol: { value: new THREE.Color(0xfff0c0) }, dust: { value: new THREE.Color(0xd8c9a8) }, haze: { value: 0.35 }, stars: { value: 0 }, cover: { value: 0.55 }, tm: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; uniform vec3 top,hor,sunDir,sunCol,dust; uniform float stars,tm,haze,cover;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=0.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(3.1,7.7); a*=0.5; } return s; }
      void main(){ vec3 d=normalize(vP); float t=pow(clamp(d.y,0.,1.),0.55); vec3 c=mix(hor,top,t);
        vec3 sd=normalize(sunDir); float s=max(dot(d,sd),0.);
        c+=sunCol*(pow(s,600.)*3.+pow(s,24.)*0.35+pow(s,4.)*0.12);
        if(d.y>0.0){
          // clouds: a warped fbm field, lit from the sun side and darker underneath, so they
          // read as volumes rather than a flat noise wash. cover comes from the time of day.
          vec2 q=d.xz/(d.y+0.18)*1.55+vec2(tm*0.0035,tm*0.0013);
          q+=vec2(fbm(q*0.65),fbm(q*0.65+13.7))*1.25;
          float cl=fbm(q*1.3);
          float dens=smoothstep(0.54-cover*0.20,0.88,cl);
          float lit=clamp(dot(normalize(vec3(d.x,0.30,d.z)),sd)*0.5+0.5,0.,1.);
          vec3 body=mix(mix(hor,vec3(0.66,0.70,0.76),0.5),sunCol*1.1,pow(s,3.)*0.75);
          body=mix(body*0.70,body,lit);
          float fade=smoothstep(0.0,0.16,d.y)*(1.0-smoothstep(0.70,1.0,d.y)*0.45);
          c=mix(c,body,dens*fade*(0.70+0.30*cover));
        }
        float band=smoothstep(0.34,0.0,d.y); c=mix(c,dust,band*haze);
        if(stars>0.0 && d.y>0.05){ vec2 q=d.xz/(d.y+0.35)*260.; vec2 g=floor(q); vec2 f=fract(q)-0.5;
          float st=step(0.9965,h(g))*smoothstep(0.42,0.02,length(f)); c+=vec3(st)*stars*(0.55+0.45*h(g+7.)); }
        gl_FragColor=vec4(c,1.); }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 16), mat); this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.scene.add(this.sky);
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x7a6a50, 0.7); this.scene.add(this.hemi);
    this.fill = new THREE.DirectionalLight(0x9fb6e0, 0); this.scene.add(this.fill); this.scene.add(this.fill.target);
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.4);
    this.sun.castShadow = true; const ss = this.q.shadow; this.sun.shadow.mapSize.set(ss, ss);
    const sc = this.sun.shadow.camera; sc.left = -84; sc.right = 84; sc.top = 84; sc.bottom = -84; sc.near = 1; sc.far = 400; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
  }

  // phase: 'day' | 'evening' | 'night'
  setTime(phase) {
    const P = {
      day: { top: 0x2f6ec6, hor: 0xd7dfe4, fog: 0xccd6d8, sun: [0.58, 0.46, 0.36], sunCol: 0xfff0cf, sunI: 2.25, hemi: 0.82, hemiSky: 0xa9c8f2, hemiGr: 0x8a7a5a, exp: 1.02, night: 0, stars: 0, dust: 0xd9cbac, haze: 0.38, cover: 0.66 },
      evening: { top: 0x2b3a70, hor: 0xffa560, fog: 0xe0a070, sun: [0.85, 0.22, 0.3], sunCol: 0xffa050, sunI: 2.2, hemi: 0.55, hemiSky: 0xffc9a0, hemiGr: 0x5a4a45, exp: 0.95, night: 0.35, stars: 0.0, dust: 0xe0a878, haze: 0.30, cover: 0.72 },
      night: { top: 0x040a1e, hor: 0x121c34, fog: 0x0b1226, sun: [-0.3, 0.55, -0.4], sunCol: 0x8fa8ff, sunI: 0.35, hemi: 0.22, hemiSky: 0x45609a, hemiGr: 0x12121c, exp: 0.9, night: 1, stars: 1, dust: 0x1b2438, haze: 0.22, cover: 0.30 },
    }[phase];
    this.phase = phase; this.P = P;
    const u = this.sky.material.uniforms; u.top.value.set(P.top); u.hor.value.set(P.hor); u.sunDir.value.set(...P.sun); u.sunCol.value.set(P.sunCol); u.stars.value = P.stars; u.cover.value = P.cover;
    if (u.dust) { u.dust.value.set(P.dust); u.haze.value = P.haze; }
    this.sun.color.set(P.sunCol); this.sun.intensity = P.sunI; this.hemi.color.set(P.hemiSky); this.hemi.groundColor.set(P.hemiGr); this.hemi.intensity = P.hemi;
    this.fill.intensity = P.night * 0.85;
    this.bMat.emissiveIntensity = P.night * 0.9; if (this.shopMat) this.shopMat.emissiveIntensity = P.night * 1.15; this.lampHeadMat.emissiveIntensity = P.night * 2.2; this.glowMat.opacity = P.night;
    return P;
  }
  // thin poles passing through the camera read as black bars across the screen: drop them near the camera
  hideNearLamps(pos) {
    if (!this.lampGrid) return;
    const R = 16, cx = Math.floor(pos.x / 24), cz = Math.floor(pos.z / 24);
    const seen = new Set();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = this.lampGrid.get((cx + i) * 100003 + (cz + j)); if (!l) continue;
      for (const k of l) {
        const it = this.lampItems[k];
        if (Math.hypot(it.x - pos.x, it.z - pos.z) > R) continue;
        seen.add(k);
        if (!this.lampHidden.has(k)) {
          this.lampHidden.add(k);
          const z0 = new THREE.Matrix4().makeScale(1e-4, 1e-4, 1e-4);
          for (const m of it.meshes) { m.setMatrixAt(it.i, z0); m.instanceMatrix.needsUpdate = true; }
        }
      }
    }
    for (const k of [...this.lampHidden]) {
      if (seen.has(k)) continue;
      this.lampHidden.delete(k);
      const it = this.lampItems[k];
      for (const m of it.meshes) { m.setMatrixAt(it.i, it.base); m.instanceMatrix.needsUpdate = true; }
    }
  }

  setWet(on) { for (const m of this.roadMats) { m.roughness = on ? 0.25 : 0.82; m.metalness = on ? 0.35 : 0.05; m.needsUpdate = true; } }

  follow(pos, dt, carPos) {
    if (carPos) { this.fill.position.set(carPos.x + 6, carPos.y + 9, carPos.z + 6); this.fill.target.position.copy(carPos); }
    this.sky.position.copy(pos);
    const sd = this.sky.material.uniforms.sunDir.value; const d = new THREE.Vector3(sd.x, sd.y, sd.z).normalize();
    this.sun.position.set(pos.x + d.x * 150, pos.y + d.y * 150, pos.z + d.z * 150); this.sun.target.position.set(pos.x, 0, pos.z);
    this.sky.material.uniforms.tm.value += dt;
    if (this.landmarkPairs) {
      for (const pr of this.landmarkPairs) {
        const d = Math.hypot(pr.x - pos.x, pr.z - pos.z);
        const op = d < 120 ? 1 : d > 185 ? 0 : 1 - (d - 120) / 65;
        pr.plane.visible = op > 0.03; pr.pole.visible = d < 260;
        pr.plane.material.opacity = op * 0.95;
        if (pr.plane.visible) pr.plane.lookAt(pos.x, 5.4, pos.z);
      }
    }
    this.hideNearLamps(pos);
    this.ground.position.set(Math.round(pos.x / 100) * 100, 0, Math.round(pos.z / 100) * 100);
  }
}

function mergeGeos(list) {
  let pos = [], idx = [], off = 0;
  for (const g of list) {
    const gi = g.index ? g : g.toNonIndexed(); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals(); return m;
}
