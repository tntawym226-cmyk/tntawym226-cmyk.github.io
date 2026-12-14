/* وجه — كاشف الوش (pico cascade, MIT, Nenad Markuš 2013) — نسخة جافاسكريبت
   بتشتغل محليًا في المتصفح: مفيش أي طلب شبكة غير تحميل ملف الكاسكيد مرة واحدة. */
(function (root) {
  'use strict';

  function parseCascade(buf) {
    var dv = new DataView(buf);
    var tdepth = dv.getInt32(8, true);
    var ntrees = dv.getInt32(12, true);
    var nodes = (1 << tdepth) - 1;
    var treeBytes = nodes * 4 + (1 << tdepth) * 4 + 4;
    var trees = new Array(ntrees);
    for (var i = 0; i < ntrees; i++) {
      var off = 16 + i * treeBytes;
      trees[i] = {
        codes: new Int8Array(buf, off, nodes * 4),
        lut: new Float32Array(buf, off + nodes * 4, 1 << tdepth),
        thr: dv.getFloat32(off + nodes * 4 + (1 << tdepth) * 4, true)
      };
    }
    return { tdepth: tdepth, ntrees: ntrees, trees: trees };
  }

  // كاسكيد واحد على مربع واحد: نفس حساب picornt.c بالظبط (تقريب صحيح)
  function runCascade(cas, gray, ldim, r, c, s) {
    var r256 = (r * 256) | 0, c256 = (c * 256) | 0, s256 = s | 0;
    var tdepth = cas.tdepth, trees = cas.trees, score = 0;
    for (var t = 0; t < cas.ntrees; t++) {
      var tree = trees[t], codes = tree.codes, lut = tree.lut;
      var idx = 1;
      for (var j = 0; j < tdepth; j++) {
        var b = 4 * idx - 4;
        var r1 = ((r256 + codes[b] * s256) / 256) | 0;
        var c1 = ((c256 + codes[b + 1] * s256) / 256) | 0;
        var r2 = ((r256 + codes[b + 2] * s256) / 256) | 0;
        var c2 = ((c256 + codes[b + 3] * s256) / 256) | 0;
        idx = 2 * idx + (gray[r1 * ldim + c1] <= gray[r2 * ldim + c2] ? 1 : 0);
      }
      score += lut[idx - (1 << tdepth)];
      if (score <= tree.thr) return -1;
    }
    return score - trees[cas.ntrees - 1].thr;
  }

  function overlap(a, b) {
    var overr = Math.max(0, Math.min(a.r + a.s / 2, b.r + b.s / 2) - Math.max(a.r - a.s / 2, b.r - b.s / 2));
    var overc = Math.max(0, Math.min(a.c + a.s / 2, b.c + b.s / 2) - Math.max(a.c - a.s / 2, b.c - b.s / 2));
    return overr * overc / (a.s * a.s + b.s * b.s - overr * overc);
  }

  // نجمّع الكشوفات المتقاربة في وش واحد: مركز ومقاس متوسط، وأعلى ثقة
  function cluster(dets) {
    var used = new Array(dets.length), out = [];
    for (var i = 0; i < dets.length; i++) {
      if (used[i]) continue;
      var group = [dets[i]];
      used[i] = true;
      for (var k = 0; k < group.length; k++) {
        for (var j = 0; j < dets.length; j++) {
          if (!used[j] && overlap(group[k], dets[j]) > 0.3) { used[j] = true; group.push(dets[j]); }
        }
      }
      var r = 0, c = 0, s = 0, q = 0;
      for (var m = 0; m < group.length; m++) {
        r += group[m].r; c += group[m].c; s += group[m].s;
        if (group[m].q > q) q = group[m].q;
      }
      out.push({ r: r / group.length, c: c / group.length, s: s / group.length, q: q, n: group.length });
    }
    return out;
  }

  function detect(cas, gray, nrows, ncols, opts) {
    opts = opts || {};
    var scalefactor = opts.scalefactor || 1.1;
    var stridefactor = opts.stridefactor || 0.1;
    var maxsize = Math.min(nrows, ncols);
    var minsize = opts.minsize || Math.max(24, maxsize * 0.18);
    var dets = [];
    for (var s = minsize; s <= maxsize; s = s * scalefactor) {
      var dr = Math.max(stridefactor * s, 1);
      var half = s / 2;
      for (var r = half + 1; r <= nrows - half - 1; r += dr) {
        for (var c = half + 1; c <= ncols - half - 1; c += dr) {
          var q = runCascade(cas, gray, ncols, r, c, s);
          if (q > 0) dets.push({ r: r, c: c, s: s, q: q });
        }
      }
    }
    if (!dets.length) return [];
    var cl = cluster(dets);
    cl.sort(function (a, b) { return (b.q * b.n) - (a.q * a.n); });
    return cl;
  }

  // RGBA → رمادي (0..255) بالمعادلة المعتادة
  function toGray(rgba, w, h) {
    var g = new Uint8Array(w * h);
    for (var i = 0, j = 0; i < g.length; i++, j += 4) {
      g[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000 | 0;
    }
    return g;
  }

  var cas = null, loading = null;

  function load(url) {
    if (cas) return Promise.resolve(cas);
    if (loading) return loading;
    loading = fetch(url, { credentials: 'same-origin' }).then(function (res) {
      if (!res.ok) throw new Error('cascade ' + res.status);
      return res.arrayBuffer();
    }).then(function (buf) {
      cas = parseCascade(buf);
      return cas;
    }).catch(function (err) { loading = null; throw err; });
    return loading;
  }

  root.PhotoFace = {
    load: load,
    ready: function () { return !!cas; },
    toGray: toGray,
    parseCascade: parseCascade,
    detect: detect,
    // أعلى وش: مستطيل بالبكسل في الصورة الأصلية
    best: function (list) { return list && list.length ? list[0] : null; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.PhotoFace;
})(typeof self !== 'undefined' ? self : this);
