/* ==========================================================================
   صورة المستندات — TANTAWE
   كل الشغل في المتصفح: الصورة بتتقري من الجهاز، بتتقص وبتتظبط على canvas،
   وبتنزل ملف على جهازك. مفيش رفع ومفيش سيرفر.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var html = doc.documentElement;
  var $ = function (id) { return doc.getElementById(id); };

  function L(ar, en) { return html.getAttribute('lang') === 'en' ? en : ar; }

  /* ---------------------------------------------------------------- المقاسات */
  /* كل رقم هنا متأكد من مصدره (الروابط في آخر الصفحة):
     - باسبور مصر: وزارة الخارجية، ٤×٦ سم وخلفية بيضا.
     - شنغن: ٣٥×٤٥ مم، الوش ٣٢–٣٦ مم (إرشادات ICAO المنشورة على موقع المفوضية).
     - أمريكا: ٢×٢ بوصة، الراس ٢٥–٣٥ مم (وزارة الخارجية الأمريكية).
     - ٢×٣ و٣×٤ و٤×٦: مقاسات طباعة شائعة، مش مقاس رسمي لمستند معيّن. */
  var PRESETS = [
    { id: 'eg', w: 40, h: 60, head: 42, headMin: 38, headMax: 46, top: 5, dpi: 300,
      ar: 'باسبور مصر', en: 'Egypt passport', tag_ar: '٤×٦ سم · خلفية بيضا', tag_en: '40×60 mm · white',
      off: 'mfa' },
    { id: 'schengen', w: 35, h: 45, head: 34, headMin: 32, headMax: 36, top: 4, dpi: 600,
      ar: 'شنغن / تأشيرة', en: 'Schengen visa', tag_ar: '٣٥×٤٥ مم · الوش ٣٢–٣٦', tag_en: '35×45 mm · head 32–36',
      off: 'eu' },
    { id: 'us', w: 51, h: 51, head: 30, headMin: 25, headMax: 35, top: 10, dpi: 300,
      ar: 'باسبور أمريكا', en: 'US passport', tag_ar: '٢×٢ بوصة · الراس ٢٥–٣٥', tag_en: '51×51 mm · head 25–35',
      off: 'us' },
    { id: 'p46', w: 40, h: 60, head: 42, headMin: 38, headMax: 46, top: 5, dpi: 300,
      ar: '٤×٦ سم', en: '40×60 mm', tag_ar: 'طباعة عامة', tag_en: 'general print' },
    { id: 'p34', w: 30, h: 40, head: 28, headMin: 25, headMax: 31, top: 3, dpi: 300,
      ar: '٣×٤ سم', en: '30×40 mm', tag_ar: 'طباعة عامة', tag_en: 'general print' },
    { id: 'p23', w: 20, h: 30, head: 21, headMin: 19, headMax: 23, top: 2, dpi: 600,
      ar: '٢×٣ سم', en: '20×30 mm', tag_ar: 'طباعة عامة', tag_en: 'general print' }
  ];

  var st = {
    img: null, work: null, mask: null, maskTol: -1,
    whiteOn: true, tol: 26,
    preset: PRESETS[0],
    ppm: 10, cx: 0, cy: 0,
    headTop: null, headBottom: null, headCx: null,
    dpi: 300, copies: 6,
    busy: false
  };

  /* ------------------------------------------------------------- الأدوات */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mmToPx(mm, dpi) { return Math.round(mm / 25.4 * dpi); }

  var stage, canvas, guides, gctx, ctx;

  function workCanvas(img, maxSide) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var s = Math.min(1, maxSide / Math.max(w, h));
    var c = doc.createElement('canvas');
    c.width = Math.max(1, Math.round(w * s));
    c.height = Math.max(1, Math.round(h * s));
    var x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  /* الخلفية البيضا: نبدأ من حواف الصورة ونمشي جوه على البكسلات اللي لونها
     قريب من لون الحواف. اللي يتوصل له يتحوّل أبيض، واللي مش متوصل (الوش،
     الهدوم، الشعر) بيفضل زي ما هو. */
  function buildMask() {
    if (!st.work) return null;
    var w = st.work.width, h = st.work.height;
    var src = st.work.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    var tol = st.tol;

    // لون الحواف: ميديان لكل قناة من إطار بعرض ٢٪
    var bw = Math.max(2, Math.round(Math.min(w, h) * 0.02));
    var rs = [], gs = [], bs = [];
    var step = Math.max(1, Math.round((w + h) / 400));
    for (var x = 0; x < w; x += step) {
      for (var e = 0; e < bw; e++) {
        [((e * w + x) << 2), (((h - 1 - e) * w + x) << 2)].forEach(function (p) {
          rs.push(src[p]); gs.push(src[p + 1]); bs.push(src[p + 2]);
        });
      }
    }
    for (var y = 0; y < h; y += step) {
      for (var e2 = 0; e2 < bw; e2++) {
        [((y * w + e2) << 2), ((y * w + (w - 1 - e2)) << 2)].forEach(function (p) {
          rs.push(src[p]); gs.push(src[p + 1]); bs.push(src[p + 2]);
        });
      }
    }
    function med(a) { a.sort(function (m, n) { return m - n; }); return a[a.length >> 1]; }
    var R = med(rs), G = med(gs), B = med(bs);

    // خلفية مش لون واحد؟ التبييض بيسيب بقع مقطوعة، فمنعملوش أحسن.
    function spread(arr, m) {
      var t = 0;
      for (var i = 0; i < arr.length; i += 3) { var d = arr[i] - m; t += d * d; }
      return Math.sqrt(t / (arr.length / 3));
    }
    var sd = Math.max(spread(rs, R), spread(gs, G), spread(bs, B));
    if (sd > 12) { st.maskSkip = true; return null; }
    st.maskSkip = false;

    var mask = new Uint8Array(w * h);        // 1 = خلفية
    var block = new Uint8Array(w * h);       // 1 = ممنوع يتمسح (الوش)
    // حماية الراس: لو عرفنا مكانه، مش بنلمسه مهما كان لونه قريب من الخلفية
    if (st.headTop != null && st.headBottom != null && st.headCx != null) {
      var hh = st.headBottom - st.headTop, hw = hh * 1.02;
      var y0 = Math.max(0, Math.floor(st.headTop - hh * 0.07));
      var y1 = Math.min(h, Math.ceil(st.headBottom + hh * 0.04));
      var x0 = Math.max(0, Math.floor(st.headCx - hw / 2));
      var x1 = Math.min(w, Math.ceil(st.headCx + hw / 2));
      for (var yy0 = y0; yy0 < y1; yy0++) {
        for (var xx0 = x0; xx0 < x1; xx0++) block[yy0 * w + xx0] = 1;
      }
    }

    var queue = new Int32Array(w * h);
    var qh = 0, qt = 0;
    var T = tol;

    function nearRef(i) {
      var p = i << 2;
      var dr = src[p] - R, dg = src[p + 1] - G, db = src[p + 2] - B;
      return (dr * dr + dg * dg + db * db) <= T * T;
    }
    function push(i) { if (!mask[i] && !block[i]) { mask[i] = 1; queue[qt++] = i; } }

    for (var xx = 0; xx < w; xx++) {
      if (nearRef(xx)) push(xx);
      var bi = (h - 1) * w + xx;
      if (nearRef(bi)) push(bi);
    }
    for (var yy = 0; yy < h; yy++) {
      if (nearRef(yy * w)) push(yy * w);
      if (nearRef(yy * w + w - 1)) push(yy * w + w - 1);
    }
    while (qh < qt) {
      var i = queue[qh++], ix = i % w, iy = (i / w) | 0;
      var nb = [iy > 0 ? i - w : -1, iy < h - 1 ? i + w : -1, ix > 0 ? i - 1 : -1, ix < w - 1 ? i + 1 : -1];
      for (var k = 0; k < 4; k++) {
        var j = nb[k];
        if (j < 0 || mask[j] || block[j]) continue;
        if (nearRef(j)) push(j);
      }
    }

    // تنضيف الحواف: قشر ثم تمديد ببكسل واحد، فالأصابع الرفيعة بتختفي
    function morph(srcArr, erode) {
      var tmp = new Uint8Array(w * h), out = new Uint8Array(w * h), x, y, k, v;
      for (y = 0; y < h; y++) {
        for (x = 0; x < w; x++) {
          v = erode ? 1 : 0;
          for (k = -1; k <= 1; k++) {
            var xx2 = x + k; if (xx2 < 0 || xx2 >= w) continue;
            var s0 = srcArr[y * w + xx2];
            if (erode) { if (!s0) { v = 0; break; } } else if (s0) { v = 1; break; }
          }
          tmp[y * w + x] = v;
        }
      }
      for (x = 0; x < w; x++) {
        for (y = 0; y < h; y++) {
          v = erode ? 1 : 0;
          for (k = -1; k <= 1; k++) {
            var yy2 = y + k; if (yy2 < 0 || yy2 >= h) continue;
            var s1 = tmp[yy2 * w + x];
            if (erode) { if (!s1) { v = 0; break; } } else if (s1) { v = 1; break; }
          }
          out[y * w + x] = v;
        }
      }
      return out;
    }
    mask = morph(morph(mask, true), false);

    // نقط جوه الخلفية ما اتقفلتش: نوصّل من بره ونقفل اللي مش متوصل
    var outside = new Uint8Array(w * h), oq = new Int32Array(w * h), oh = 0, ot = 0;
    function opush(i) { if (!mask[i] && !outside[i]) { outside[i] = 1; oq[ot++] = i; } }
    for (var ox = 0; ox < w; ox++) { opush(ox); opush((h - 1) * w + ox); }
    for (var oy = 0; oy < h; oy++) { opush(oy * w); opush(oy * w + w - 1); }
    while (oh < ot) {
      var oi = oq[oh++], oix = oi % w, oiy = (oi / w) | 0;
      var onb = [oiy > 0 ? oi - w : -1, oiy < h - 1 ? oi + w : -1, oix > 0 ? oi - 1 : -1, oix < w - 1 ? oi + 1 : -1];
      for (var ok = 0; ok < 4; ok++) { var oj = onb[ok]; if (oj >= 0 && !mask[oj] && !outside[oj]) opush(oj); }
    }
    for (var oi2 = 0; oi2 < mask.length; oi2++) if (!mask[oi2] && !outside[oi2]) mask[oi2] = 1;

    // لو الحساسية عالية لدرجة إنها مسحت أغلب الصورة، منلمسش حاجة
    var hit = 0;
    for (var m0 = 0; m0 < mask.length; m0++) hit += mask[m0];
    if (hit > mask.length * 0.9 || hit < mask.length * 0.05) { return null; }

    // تنعيم الحرف: بلور صندوقي مرتين على الخريطة
    var soft = new Float32Array(w * h);
    for (var q = 0; q < mask.length; q++) soft[q] = mask[q];
    for (var pass = 0; pass < 2; pass++) {
      var tmp = new Float32Array(soft);
      for (var y2 = 0; y2 < h; y2++) {
        for (var x2 = 0; x2 < w; x2++) {
          var idx = y2 * w + x2, sum = 0, cnt = 0;
          for (var dy = -1; dy <= 1; dy++) {
            var ny = y2 + dy; if (ny < 0 || ny >= h) continue;
            for (var dx = -1; dx <= 1; dx++) {
              var nx = x2 + dx; if (nx < 0 || nx >= w) continue;
              sum += tmp[ny * w + nx]; cnt++;
            }
          }
          soft[idx] = sum / cnt;
        }
      }
    }
    var alpha = new Uint8ClampedArray(w * h);
    for (var m = 0; m < alpha.length; m++) alpha[m] = Math.round(soft[m] * 255);
    return alpha;
  }

  /* الصورة بعد التبييض، بنفس مقاس العمل */
  var whiteCanvas = null;
  function composeWhite() {
    if (!st.work) return;
    if (!st.mask) { whiteCanvas = st.work; return; }
    var w = st.work.width, h = st.work.height;
    if (!whiteCanvas || whiteCanvas.width !== w || whiteCanvas.height !== h) {
      whiteCanvas = doc.createElement('canvas');
      whiteCanvas.width = w; whiteCanvas.height = h;
    }
    var x = whiteCanvas.getContext('2d');
    x.drawImage(st.work, 0, 0);
    var im = x.getImageData(0, 0, w, h);
    var d = im.data, a = st.mask;
    for (var i = 0, n = a.length; i < n; i++) {
      var al = a[i];
      if (!al) continue;
      var p = i << 2, inv = 1 - al / 255;
      d[p] = d[p] * inv + 255 * (al / 255);
      d[p + 1] = d[p + 1] * inv + 255 * (al / 255);
      d[p + 2] = d[p + 2] * inv + 255 * (al / 255);
      d[p + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  }

  function source() { return st.whiteOn && whiteCanvas ? whiteCanvas : st.work; }

  /* ------------------------------------------------------------ الاستيج */
  function cropSize() { return { w: st.ppm * st.preset.w, h: st.ppm * st.preset.h }; }

  function fitStage() {
    var box = stage.parentNode.getBoundingClientRect();
    var maxH = Math.max(240, Math.min(window.innerHeight * 0.62, 620));
    var maxW = box.width;
    var ar = st.preset.w / st.preset.h;
    var w = maxW, h = w / ar;
    if (h > maxH) { h = maxH; w = h * ar; }
    stage.style.width = Math.round(w) + 'px';
    stage.style.height = Math.round(h) + 'px';
    drawStage();
  }

  function drawStage() {
    if (!st.work) return;
    var rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = cropSize().w, ch = cropSize().h;
    var k = (rect.width * dpr) / cw;

    [canvas, guides].forEach(function (c) {
      c.width = Math.round(rect.width * dpr);
      c.height = Math.round(rect.height * dpr);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.drawImage(source(), st.cx - cw / 2, st.cy - ch / 2, cw, ch, 0, 0, cw, ch);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawGuides(rect.width * dpr, rect.height * dpr, cw);
  }

  /* خطوط الدليل: الراس في نص الصورة، وارتفاعها بالمقاس الرسمي */
  function drawGuides(W, H, cw) {
    var p = st.preset;
    var pxmm = W / p.w;                       // بكسل الشاشة لكل مم
    var headH = p.head * pxmm;
    var headW = headH * 0.74;
    var top = p.top * pxmm;
    var cx = W / 2, cy = top + headH / 2;

    gctx.setTransform(1, 0, 0, 1, 0, 0);
    gctx.clearRect(0, 0, W, H);

    function halo(fn) {
      gctx.strokeStyle = 'rgba(10,14,18,.55)';
      gctx.lineWidth = Math.max(3, W / 110);
      fn();
      gctx.strokeStyle = 'rgba(255,255,255,.95)';
      gctx.lineWidth = Math.max(1.4, W / 300);
      fn();
    }

    // ميدان الراس
    halo(function () {
      gctx.beginPath();
      gctx.ellipse(cx, cy, headW / 2, headH / 2, 0, 0, Math.PI * 2);
      gctx.stroke();
    });

    // خط النص
    gctx.setLineDash([6 * pxmm / 3, 6 * pxmm / 3]);
    halo(function () { gctx.beginPath(); gctx.moveTo(W / 2, 0); gctx.lineTo(W / 2, H); gctx.stroke(); });

    // خط العين (٤٥٪ من الراس من فوق)
    gctx.setLineDash([5 * pxmm / 3, 4 * pxmm / 3]);
    var eye = top + headH * 0.45;
    halo(function () { gctx.beginPath(); gctx.moveTo(W * .12, eye); gctx.lineTo(W * .88, eye); gctx.stroke(); });
    gctx.setLineDash([]);

    // خط الدقن
    var chin = top + headH;
    halo(function () { gctx.beginPath(); gctx.moveTo(W * .06, chin); gctx.lineTo(W * .94, chin); gctx.stroke(); });

    // شرايط الزوايا
    gctx.strokeStyle = 'rgba(255,255,255,.9)';
    gctx.lineWidth = Math.max(2, W / 220);
    var t = Math.min(W, H) * 0.06;
    [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(function (c) {
      gctx.beginPath();
      gctx.moveTo(c[0] + c[2] * t, c[1]);
      gctx.lineTo(c[0], c[1]);
      gctx.lineTo(c[0], c[1] + c[3] * t);
      gctx.stroke();
    });
  }

  /* --------------------------------------------------------- التظبيط */
  function clampCrop() {
    var c = cropSize(), W = st.work.width, H = st.work.height;
    if (c.w >= W) st.cx = W / 2; else st.cx = clamp(st.cx, c.w / 2, W - c.w / 2);
    if (c.h >= H) st.cy = H / 2; else st.cy = clamp(st.cy, c.h / 2, H - c.h / 2);
  }

  function autoFit() {
    var p = st.preset, W = st.work.width, H = st.work.height;
    var headPx = (st.headTop != null && st.headBottom != null) ? (st.headBottom - st.headTop) : 0;
    if (headPx > 8) {
      st.ppm = headPx / p.head;
      var ch = st.ppm * p.h;
      st.cx = st.headCx;
      // هامش أمان فوق الراس: الكشف بيقرب، والزيادة دي بتمنع قص أول الشعر
      st.cy = (st.headTop - (p.top + 1.5) * st.ppm) + ch / 2;
    } else {
      // مفيش كشف: نغطّي الصورة كلها ونرفعها لفوق شوية، والمستخدم يظبّط
      st.ppm = Math.max(W / p.w, H / p.h);
      st.cx = W / 2;
      st.cy = H * 0.45;
    }
    clampCrop();
    syncZoom();
    drawStage();
    updateReadout();
  }

  /* --------------------------------------------------------- القراءة */
  function updateReadout() {
    var el = $('dpReadout'), p = st.preset;
    if (!el) return;
    if (st.headTop == null || st.headBottom == null) {
      el.className = 'dp-readout is-hint';
      el.innerHTML = '<b>' + L('ظبّط الراس على الدايرة', 'Line the head up with the oval') + '</b>' +
        '<span>' + L('اسحب الصورة وظبّطها، أو كبّر وشوف الخطوط.', 'Drag the photo and zoom until the head fits the guides.') + '</span>';
      return;
    }
    var c = cropSize();
    var top = st.cy - c.h / 2;
    var headMM = (st.headBottom - st.headTop) / st.ppm;
    var topMM = (st.headTop - top) / st.ppm;
    var ok = headMM >= p.headMin && headMM <= p.headMax;
    var close = Math.abs(headMM - p.head) <= (p.headMax - p.headMin) / 2;
    el.className = 'dp-readout ' + (ok ? 'is-ok' : 'is-warn');
    el.innerHTML =
      '<b>' + L('ارتفاع الوش', 'Head height') + ': ' + headMM.toFixed(1) + ' ' + L('مم', 'mm') + '</b>' +
      '<span>' + L('المدى المطلوب', 'Required') + ': ' + p.headMin + '–' + p.headMax + ' ' + L('مم', 'mm') +
      ' · ' + L('من فوق', 'from top') + ': ' + topMM.toFixed(1) + ' ' + L('مم', 'mm') + '</span>' +
      '<i>' + (ok ? L('تمام', 'Good') : (headMM > p.headMax
        ? L('الراس كبيرة — صغّرها', 'head too big — zoom out')
        : L('الراس صغيرة — كبّرها', 'head too small — zoom in'))) + '</i>';
  }

  /* ---------------------------------------------------------- التحميل */
  function handleFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast(L('الملف ده مش صورة.', 'That file is not an image.')); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      setImage(img);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast(L('مش قادر أفتح الصورة دي. جرّب صورة تانية.', 'Could not open that image. Try another one.'));
    };
    img.src = url;
  }

  function setImage(img) {
    st.img = img;
    st.work = workCanvas(img, 1800);
    st.mask = null; st.maskTol = -1; st.maskSkip = false; st.headTop = st.headBottom = st.headCx = null;
    $('dpDrop').hidden = true;
    $('dpEditor').hidden = false;
    $('dpSizeName').textContent = st.preset.w + '×' + st.preset.h;
    rebuildMask();
    fitStage();
    autoFit();
    detectFace();
    updateButtons();
  }

  function rebuildMask() {
    if (!st.work) return;
    if (st.maskTol === st.tol && st.mask) return;
    st.maskSkip = false;
    st.mask = buildMask();
    st.maskTol = st.tol;
    composeWhite();
    var note = $('dpWhiteNote');
    if (note) {
      note.hidden = !(st.maskSkip && st.whiteOn);
      note.textContent = L('الخلفية في الصورة دي مش لون واحد، فالتبييض اتقفل — أحسن من بقع مقطوعة. اختار صورة بخلفية سادة.',
        'This background is not one colour, so whitening is off — better than cut-out patches. Use a photo with a plain background.');
    }
  }

  /* ------------------------------------------------------- كشف الوش */
  function detectFace() {
    if (!window.PhotoFace || !st.work) return;
    var note = $('dpDetect');
    if (note) { note.textContent = L('بيدوّر على الوش…', 'Looking for the face…'); note.hidden = false; }
    window.PhotoFace.load('/tools/photo/facefinder').then(function (cas) {
      var W = st.work.width, H = st.work.height;
      var s = Math.min(1, 560 / Math.max(W, H));
      var c = doc.createElement('canvas');
      c.width = Math.round(W * s); c.height = Math.round(H * s);
      var x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(st.work, 0, 0, c.width, c.height);
      var d = x.getImageData(0, 0, c.width, c.height).data;
      var gray = window.PhotoFace.toGray(d, c.width, c.height);
      var ms = Math.max(24, Math.min(c.width, c.height) * 0.12);
      var list = window.PhotoFace.detect(cas, gray, c.height, c.width, { minsize: ms });
      if (!list.length) {
        // محاولة تانية على صورة متساوية الإضاءة: بتنقذ الوشوش الغامقة أو الضلمة
        var eq = new Uint8Array(gray.length), hist = new Uint32Array(256), acc = 0;
        for (var g0 = 0; g0 < gray.length; g0++) hist[gray[g0]]++;
        for (var g1 = 0; g1 < 256; g1++) { acc += hist[g1]; hist[g1] = Math.round(acc * 255 / gray.length); }
        for (var g2 = 0; g2 < gray.length; g2++) eq[g2] = hist[gray[g2]];
        list = window.PhotoFace.detect(cas, eq, c.height, c.width, { minsize: ms, stridefactor: 0.06 });
      }
      var pick = list && list[0];
      // كشف ضعيف مش بنبني عليه قص: بنسيب الصورة كاملة والمستخدم يظبّط
      if (pick && pick.q < 2.5) pick = null;
      if (pick) {
        // من صندوق الوش لمكان الراس: قمة الراس فوق الصندوق شوية، والدقن على حافته
        var top = (pick.r - pick.s / 2 - 0.22 * pick.s) / s;
        var bottom = (pick.r + pick.s / 2) / s;
        st.headTop = top; st.headBottom = bottom; st.headCx = pick.c / s;
        autoFit();
        if (note) note.hidden = true;
      } else if (note) {
        note.textContent = L('مش لاقي الوش لوحده — اسحب الصورة وظبّط الراس على الدايرة.',
          'Could not find the face — drag the photo until the head fits the oval.');
      }
    }).catch(function () {
      if (note) note.textContent = L('مفيش كشف تلقائي دلوقتي — ظبّط الراس على الدايرة بنفسك.',
        'Auto-detect is unavailable — line the head up with the oval yourself.');
    });
  }

  /* --------------------------------------------------------- التصدير */
  function renderOutput(dpi) {
    var p = st.preset;
    var out = doc.createElement('canvas');
    out.width = mmToPx(p.w, dpi);
    out.height = mmToPx(p.h, dpi);
    var x = out.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, out.width, out.height);
    var c = cropSize();
    x.imageSmoothingQuality = 'high';
    x.drawImage(source(), st.cx - c.w / 2, st.cy - c.h / 2, c.w, c.h, 0, 0, out.width, out.height);
    return out;
  }

  function fileName(ext) {
    var p = st.preset;
    return 'tantawe-photo-' + p.w + 'x' + p.h + 'mm-' + st.dpi + 'dpi.' + ext;
  }

  function download(blob, name) {
    var a = doc.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    doc.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  function saveJpg() {
    var out = renderOutput(st.dpi);
    out.toBlob(function (b) { download(b, fileName('jpg')); }, 'image/jpeg', 0.94);
  }

  /* ورقة A4: أكبر عدد صور بنفس المقاس، مع خطوط قص */
  function sheetLayout() {
    var p = st.preset, gap = 3, margin = 10;
    var cols = Math.max(1, Math.floor((210 - 2 * margin + gap) / (p.w + gap)));
    var rows = Math.max(1, Math.floor((297 - 2 * margin + gap) / (p.h + gap)));
    var total = cols * rows;
    var blockW = cols * p.w + (cols - 1) * gap;
    var blockH = rows * p.h + (rows - 1) * gap;
    var x0 = (210 - blockW) / 2;
    var y0 = (297 - blockH) / 2;
    var pos = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        pos.push([x0 + c * (p.w + gap), y0 + r * (p.h + gap)]);
      }
    }
    return { cols: cols, rows: rows, total: total, pos: pos };
  }

  var PT = 72 / 25.4;   // مم → نقطة

  function buildPdf(jpeg, pxW, pxH) {
    var p = st.preset;
    var PW = 210 * PT, PH = 297 * PT;
    var lay = sheetLayout();
    var n = Math.min(st.copies, lay.total);
    var lines = ['0.3 w 0.65 G'];
    for (var i = 0; i < n; i++) {
      var mmx = lay.pos[i][0], mmy = lay.pos[i][1];
      var x = mmx * PT, y = PH - (mmy + p.h) * PT, w = p.w * PT, h = p.h * PT;
      lines.push('q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' cm /Im0 Do Q');
      var t = 2.5 * PT;
      lines.push('' + x.toFixed(2) + ' ' + (y - 1).toFixed(2) + ' m ' + (x - t).toFixed(2) + ' ' + (y - 1).toFixed(2) + ' l S');
      lines.push('' + (x - 1).toFixed(2) + ' ' + y.toFixed(2) + ' m ' + (x - 1).toFixed(2) + ' ' + (y - t).toFixed(2) + ' l S');
      lines.push('' + (x + w).toFixed(2) + ' ' + (y - 1).toFixed(2) + ' m ' + (x + w + t).toFixed(2) + ' ' + (y - 1).toFixed(2) + ' l S');
      lines.push('' + (x + w + 1).toFixed(2) + ' ' + y.toFixed(2) + ' m ' + (x + w + 1).toFixed(2) + ' ' + (y - t).toFixed(2) + ' l S');
      lines.push('' + x.toFixed(2) + ' ' + (y + h + 1).toFixed(2) + ' m ' + (x - t).toFixed(2) + ' ' + (y + h + 1).toFixed(2) + ' l S');
      lines.push('' + (x + w).toFixed(2) + ' ' + (y + h + 1).toFixed(2) + ' m ' + (x + w + t).toFixed(2) + ' ' + (y + h + 1).toFixed(2) + ' l S');
    }
    var content = lines.join('\n');

    var enc = new TextEncoder();
    var chunks = [], len = 0, off = {};
    function push(v) {
      var b = (typeof v === 'string') ? enc.encode(v) : v;
      chunks.push(b); len += b.length;
    }
    push('%PDF-1.4\n');
    push(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    function obj(num, dict, stream) {
      off[num] = len;
      push(num + ' 0 obj\n' + dict + '\n');
      if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
      push('endobj\n');
    }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW.toFixed(2) + ' ' + PH.toFixed(2) +
      '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width ' + pxW + ' /Height ' + pxH +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
    var cbytes = enc.encode(content);
    obj(5, '<< /Length ' + cbytes.length + ' >>', cbytes);

    var xref = len;
    push('xref\n0 6\n0000000000 65535 f \n');
    for (var o = 1; o <= 5; o++) {
      push(('0000000000' + off[o]).slice(-10) + ' 00000 n \n');
    }
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function savePdf() {
    var out = renderOutput(st.dpi);
    out.toBlob(function (b) {
      var fr = new FileReader();
      fr.onload = function () {
        var jpeg = new Uint8Array(fr.result);
        download(buildPdf(jpeg, out.width, out.height), 'tantawe-photo-a4-' + st.preset.w + 'x' + st.preset.h + '.pdf');
      };
      fr.readAsArrayBuffer(b);
    }, 'image/jpeg', 0.94);
  }

  function updateButtons() {
    var lay = sheetLayout();
    var el = $('dpSheetNote');
    if (el) el.textContent = L('الورقة تشيل ' + lay.cols + '×' + lay.rows + ' = ' + lay.total + ' صورة',
      'The sheet fits ' + lay.cols + '×' + lay.rows + ' = ' + lay.total + ' photos');
    var c = $('dpCopies');
    if (c) { c.max = lay.total; if (+c.value > lay.total) c.value = lay.total; st.copies = +c.value || 1; }
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('dpToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 4200);
  }

  /* --------------------------------------------------------- الواجهة */
  function buildSizes() {
    var box = $('dpSizes');
    box.innerHTML = '';
    PRESETS.forEach(function (p) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'dp-size' + (p === st.preset ? ' is-on' : '');
      b.setAttribute('data-id', p.id);
      b.innerHTML = '<b>' + L(p.ar, p.en) + '</b><span>' + L(p.tag_ar, p.tag_en) + '</span>' +
        (p.off ? '<i>' + L('رسمي', 'official') + '</i>' : '');
      b.addEventListener('click', function () {
        st.preset = p;
        st.dpi = p.dpi;
        var d = $('dpDpi'); if (d) d.value = String(p.dpi);
        Array.prototype.forEach.call(box.children, function (x) { x.classList.toggle('is-on', x === b); });
        if (st.work) { autoFit(); updateButtons(); updateReadout(); } 
        var nm = $('dpSizeName'); if (nm) nm.textContent = p.w + '×' + p.h;
      });
      box.appendChild(b);
    });
  }

  function bindStage() {
    var pointers = {}, last = null, pinchStart = 0, pinchPpm = 0;

    function pos(e) {
      var r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width };
    }
    stage.addEventListener('pointerdown', function (e) {
      if (!st.work) return;
      stage.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = pos(e);
      var ids = Object.keys(pointers);
      if (ids.length === 1) last = pointers[e.pointerId];
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
        pinchPpm = st.ppm;
      }
      stage.classList.add('is-drag');
    });
    stage.addEventListener('pointermove', function (e) {
      if (!st.work || !pointers[e.pointerId]) return;
      pointers[e.pointerId] = pos(e);
      var ids = Object.keys(pointers);
      if (ids.length >= 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchStart > 0) {
          st.ppm = clamp(pinchPpm * (pinchStart / d), minPpm(), maxPpm());
          clampCrop(); syncZoom(); drawStage(); updateReadout();
        }
        return;
      }
      var p = pointers[e.pointerId];
      if (!last) { last = p; return; }
      var dx = p.x - last.x, dy = p.y - last.y;
      var k = p.w / cropSize().w;       // بكسل شاشة لكل بكسل صورة
      st.cx -= dx / k; st.cy -= dy / k;
      last = p;
      clampCrop();
      drawStage(); updateReadout();
    });
    function up(e) {
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length < 2) pinchStart = 0;
      if (!Object.keys(pointers).length) { last = null; stage.classList.remove('is-drag'); }
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);

    stage.addEventListener('wheel', function (e) {
      if (!st.work) return;
      e.preventDefault();
      var f = e.deltaY > 0 ? 1.06 : 0.94;
      st.ppm = clamp(st.ppm * f, minPpm(), maxPpm());
      clampCrop(); syncZoom(); drawStage(); updateReadout();
    }, { passive: false });
  }

  /* ppm = بكسل من الصورة لكل مم في المطبوعة: كل ما يكبر، بياخد مساحة أكبر من
     الصورة، يعني الصورة بتبان أصغر جوه الإطار. الزرار معكوس عشان كلمة «تكبير»
     تبقى طبيعية للمستخدم. */
  function basePpm() { return Math.max(st.work.width / st.preset.w, st.work.height / st.preset.h); }
  function minPpm() { return basePpm() / 6; }
  function maxPpm() { return basePpm() * 3; }
  function ppmFromZoom(v) { return clamp(basePpm() * 100 / v, minPpm(), maxPpm()); }
  function zoomFromPpm() { return clamp(Math.round(basePpm() * 100 / st.ppm), 33, 300); }

  function syncZoom() {
    var z = $('dpZoom');
    if (z && st.work) z.value = String(zoomFromPpm());
  }

  function bindControls() {
    $('dpFile').addEventListener('change', function (e) { handleFile(e.target.files[0]); e.target.value = ''; });
    $('dpCam').addEventListener('change', function (e) { handleFile(e.target.files[0]); e.target.value = ''; });
    $('dpChange').addEventListener('click', function () { $('dpFile').click(); });
    $('dpCamBtn').addEventListener('click', function (e) { e.stopPropagation(); $('dpCam').click(); });
    $('dpPickBtn').addEventListener('click', function (e) { e.stopPropagation(); $('dpFile').click(); });

    $('dpZoom').addEventListener('input', function (e) {
      if (!st.work) return;
      st.ppm = ppmFromZoom(+e.target.value);
      clampCrop(); drawStage(); updateReadout();
    });

    $('dpWhite').addEventListener('change', function (e) {
      st.whiteOn = e.target.checked;
      composeWhite();
      drawStage();
    });
    var tol = $('dpTol');
    var tolTimer = null;
    tol.addEventListener('input', function (e) {
      st.tol = +e.target.value;
      clearTimeout(tolTimer);
      tolTimer = setTimeout(function () {
        rebuildMask();
        drawStage();
      }, 140);
    });

    $('dpDpi').addEventListener('change', function (e) { st.dpi = +e.target.value; });
    $('dpCopies').addEventListener('input', function (e) { st.copies = clamp(+e.target.value || 1, 1, 60); });
    $('dpSaveJpg').addEventListener('click', saveJpg);
    $('dpSavePdf').addEventListener('click', savePdf);
    $('dpReset').addEventListener('click', function () { autoFit(); });

    ['dragenter', 'dragover'].forEach(function (ev) {
      $('dpDrop').addEventListener(ev, function (e) { e.preventDefault(); $('dpDrop').classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      $('dpDrop').addEventListener(ev, function (e) { e.preventDefault(); $('dpDrop').classList.remove('is-over'); });
    });
    $('dpDrop').addEventListener('drop', function (e) {
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    // أي ضغطة على المنطقة الفاضية تفتح اختيار الصورة
    $('dpDrop').addEventListener('click', function (e) {
      if (e.target.closest('button')) return;
      $('dpFile').click();
    });

    window.addEventListener('resize', function () { if (st.work) fitStage(); });
    new MutationObserver(function () {
      if (st.work) { buildSizes(); updateReadout(); updateButtons(); }
      else buildSizes();
    }).observe(html, { attributes: true, attributeFilter: ['lang'] });
  }

  function boot() {
    stage = $('dpStage');
    if (!stage) return;
    canvas = $('dpCanvas'); guides = $('dpGuides');
    ctx = canvas.getContext('2d'); gctx = guides.getContext('2d');
    buildSizes();
    bindControls();
    bindStage();
    updateButtons();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
