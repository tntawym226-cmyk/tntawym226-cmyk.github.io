/* TANTAWE — أدوات الملفات
   Everything in this file runs in the browser. No fetch, no upload, no beacon:
   a file that a person picks never leaves their device. The two PDF libraries
   are served from this same folder and loaded only when a tool first needs
   them, so the page itself stays light. */
(function () {
  "use strict";

  var LIB = "/tools/files/lib/";
  var MAX_FILE = 200 * 1024 * 1024;      // 200 MB, one file
  var MAX_PAGES_RASTER = 400;            // rasterising 400 pages at 200dpi is already minutes
  var MAX_PAGES_MERGE = 2000;

  /* ---------- tiny helpers ------------------------------------------------ */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function fmtBytes(n) {
    if (n < 1024) return n + " بايت";
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " كيلوبايت";
    return (n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + " ميجا";
  }
  function fmtBytesEn(n) {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
    return (n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + " MB";
  }

  function stem(name) {
    var base = String(name || "file").split(/[\\/]/).pop();
    var dot = base.lastIndexOf(".");
    if (dot > 0) base = base.slice(0, dot);
    base = base.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/\s+/g, "-").replace(/-+/g, "-");
    base = base.replace(/^-|-$/g, "");
    if (!base) base = "file";
    return base.length > 60 ? base.slice(0, 60) : base;
  }

  function stamp() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }

  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  var ERR = {
    BIG: { ar: "الملف أكبر من ٢٠٠ ميجا. المتصفح مش هيعرف يشتغل عليه من غير ما يعلّق، فمش هنبدأ.", en: "This file is over 200 MB. The browser cannot handle it without freezing, so nothing was started." },
    ENCRYPTED: { ar: "الملف محمي بكلمة سر. فك الحماية الأول من برنامج القارئ وبعدها ارجع هنا.", en: "This PDF is password protected. Remove the password in a reader first." },
    BADPDF: { ar: "الملف ده مش PDF سليم، أو إنه تالف. جرّب ملف تاني.", en: "This is not a valid PDF, or it is damaged." },
    MANYPAGES: { ar: "عدد الصفحات أكبر من اللي المتصفح يقدر يعالجه في وقت معقول. جرّب جزء منه الأول.", en: "Too many pages for the browser to process in reasonable time. Try part of it first." },
    NOFILE: { ar: "اختار ملف الأول.", en: "Pick a file first." },
    ONE: { ar: "اختار ملفين على الأقل، عشان الدمج يبقى له معنى.", en: "Pick at least two files: merging one file does nothing." },
    BADIMAGE: { ar: "الصورة دي مش مقروءة في المتصفح. جرّب صورة تانية.", en: "The browser cannot read this image. Try another one." },
    EMPTY: { ar: "مفيش نتيجة. جرّب تاني.", en: "No result. Try again." }
  };

  function fail(code, extra) {
    var e = new Error(code);
    e.code = code;
    e.extra = extra || "";
    return e;
  }

  function errText(e) {
    var lang = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "ar";
    var m = ERR[e && e.code];
    if (m) return (e.extra ? e.extra + " " : "") + m[lang];
    return lang === "en"
      ? "Something went wrong with this file. Nothing was uploaded; try another file."
      : "حصلت مشكلة مع الملف ده. مفيش حاجة اترفعت، جرّب ملف تاني.";
  }

  /* ---------- libraries, loaded on first use ------------------------------ */

  var libsPromise = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error("load:" + src)); };
      document.head.appendChild(s);
    });
  }
  function libs() {
    if (!libsPromise) {
      libsPromise = loadScript(LIB + "pdf-lib.min.js")
        .then(function () { return loadScript(LIB + "pdf.min.js"); })
        .then(function () {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIB + "pdf.worker.min.js";
          }
        });
    }
    return libsPromise;
  }

  function checkSize(file) {
    if (!file) throw fail("NOFILE");
    if (file.size > MAX_FILE) throw fail("BIG");
  }

  async function openPdf(file) {
    checkSize(file);
    var bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length < 5 || String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "%PDF") {
      throw fail("BADPDF");
    }
    try {
      return await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false, updateMetadata: false });
    } catch (e) {
      if (/encrypt/i.test(e && e.message)) throw fail("ENCRYPTED");
      throw fail("BADPDF");
    }
  }

  async function openPdfJs(file) {
    checkSize(file);
    var bytes = new Uint8Array(await file.arrayBuffer());
    try {
      return await window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, disableFontFace: false }).promise;
    } catch (e) {
      if (/password/i.test(e && e.message)) throw fail("ENCRYPTED");
      throw fail("BADPDF");
    }
  }

  /* ---------- page ranges -------------------------------------------------- */

  /* "1-3,7,10-" → [0,1,2,6,9,...]  (1-based in, 0-based out) */
  function parseRange(spec, total) {
    var out = [], seen = {};
    String(spec || "").split(/[,،]/).forEach(function (part) {
      part = part.trim();
      if (!part) return;
      var m = part.match(/^(\d+)\s*[-–]\s*(\d+)?$/);
      if (m) {
        var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : total;
        if (a > b) { var t = a; a = b; b = t; }
        for (var i = a; i <= Math.min(b, total); i++) { if (i >= 1 && !seen[i]) { seen[i] = 1; out.push(i - 1); } }
        return;
      }
      var n = parseInt(part, 10);
      if (n >= 1 && n <= total && !seen[n]) { seen[n] = 1; out.push(n - 1); }
    });
    return out;
  }

  /* ---------- zip (store only, no dependency) ------------------------------ */

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(entries) {
    var enc = new TextEncoder();
    var chunks = [], central = [], offset = 0;
    entries.forEach(function (e) {
      var name = enc.encode(e.name);
      var data = e.data instanceof Uint8Array ? e.data : new Uint8Array(e.data);
      var crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);       // UTF-8 names
      lh.setUint16(8, 0, true);            // stored
      lh.setUint16(10, 0, true);
      lh.setUint16(12, 0, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true);
      lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true);
      lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), name, data);

      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true);
      ch.setUint16(14, 0, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, data.length, true);
      ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true);
      ch.setUint16(30, 0, true);
      ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true);
      ch.setUint16(36, 0, true);
      ch.setUint32(38, 0, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);

      offset += 30 + name.length + data.length;
    });
    var centralSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    var all = chunks.concat(central, [new Uint8Array(end.buffer)]);
    return new Blob(all, { type: "application/zip" });
  }

  /* ---------- canvas ------------------------------------------------------- */

  function canvasBlob(canvas, type, quality) {
    return new Promise(function (res) { canvas.toBlob(res, type, quality); });
  }

  async function imageToCanvas(file, maxSide) {
    var bmp;
    try { bmp = await createImageBitmap(file); }
    catch (e) { throw fail("BADIMAGE"); }
    var w = bmp.width, h = bmp.height;
    if (maxSide && Math.max(w, h) > maxSide) {
      var k = maxSide / Math.max(w, h);
      w = Math.round(w * k); h = Math.round(h * k);
    }
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    return c;
  }

  /* ---------- the six operations ------------------------------------------- */
  /* Each returns { files: [{name, blob}], note: {ar,en}? } so the UI and the
     tests call exactly the same code. */

  async function mergePdfs(files, onProgress) {
    await libs();
    if (!files || !files.length) throw fail("NOFILE");
    if (files.length === 1) throw fail("ONE");
    var out = await window.PDFLib.PDFDocument.create();
    var total = 0;
    for (var i = 0; i < files.length; i++) {
      var src = await openPdf(files[i]);
      if (total + src.getPageCount() > MAX_PAGES_MERGE) throw fail("MANYPAGES");
      var pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach(function (p) { out.addPage(p); });
      total += pages.length;
      if (onProgress) onProgress((i + 1) / files.length, files[i].name);
      await tick();
    }
    var bytes = await out.save();
    return {
      files: [{ name: stem(files[0].name) + "-merged-" + total + "p.pdf", blob: new Blob([bytes], { type: "application/pdf" }) }],
      note: { ar: total + " صفحة من " + files.length + " ملف", en: total + " pages from " + files.length + " files" }
    };
  }

  async function splitPdf(file, opts, onProgress) {
    await libs();
    checkSize(file);
    var mode = (opts && opts.mode) || "range";
    var src = await openPdf(file);
    var count = src.getPageCount();
    if (count > MAX_PAGES_MERGE) throw fail("MANYPAGES");
    var base = stem(file.name);

    if (mode === "each") {
      var entries = [];
      for (var i = 0; i < count; i++) {
        var one = await window.PDFLib.PDFDocument.create();
        var copied = await one.copyPages(src, [i]);
        copied.forEach(function (p) { one.addPage(p); });
        var bytes = await one.save();
        entries.push({ name: base + "-p" + (i + 1) + ".pdf", data: bytes });
        if (onProgress) onProgress((i + 1) / count, (i + 1) + " / " + count);
        await tick();
      }
      return {
        files: [{ name: base + "-" + count + "-pages.zip", blob: makeZip(entries) }],
        note: { ar: count + " ملف، كل صفحة لوحدها", en: count + " files, one per page" }
      };
    }

    var idx = parseRange(opts && opts.range, count);
    if (!idx.length) throw fail("NOFILE");
    var out = await window.PDFLib.PDFDocument.create();
    var pages = await out.copyPages(src, idx);
    pages.forEach(function (p) { out.addPage(p); });
    var b = await out.save();
    var label = idx.length === 1 ? "p" + (idx[0] + 1) : "p" + (idx[0] + 1) + "-" + (idx[idx.length - 1] + 1);
    return {
      files: [{ name: base + "-" + label + ".pdf", blob: new Blob([b], { type: "application/pdf" }) }],
      note: { ar: idx.length + " صفحة من " + count, en: idx.length + " of " + count + " pages" }
    };
  }

  async function compressPdf(file, opts, onProgress) {
    await libs();
    checkSize(file);
    var dpi = Math.max(50, Math.min(300, (opts && opts.dpi) || 150));
    var quality = Math.max(0.3, Math.min(0.95, (opts && opts.quality) || 0.7));
    var doc = await openPdfJs(file);
    var count = doc.numPages;
    if (count > MAX_PAGES_RASTER) throw fail("MANYPAGES");

    var out = await window.PDFLib.PDFDocument.create();
    for (var i = 1; i <= count; i++) {
      var page = await doc.getPage(i);
      var base = page.getViewport({ scale: 1 });
      var vp = page.getViewport({ scale: dpi / 72 });
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      var jpg = await canvasBlob(canvas, "image/jpeg", quality);
      var img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      var p = out.addPage([base.width, base.height]);
      p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
      canvas.width = canvas.height = 0;
      page.cleanup();
      if (onProgress) onProgress(i / count, i + " / " + count);
      await tick();
    }
    var bytes = await out.save();
    var after = bytes.length;
    return {
      files: [{ name: stem(file.name) + "-compressed-" + dpi + "dpi.pdf", blob: new Blob([bytes], { type: "application/pdf" }) }],
      before: file.size,
      after: after,
      note: {
        ar: "الملف بقى صور بدقة " + dpi + " نقطة/بوصة بجودة " + Math.round(quality * 100) + "٪ — النص مش هيتحدد ولا هيتنسخ بعد كده.",
        en: "Pages became images at " + dpi + " dpi, quality " + Math.round(quality * 100) + "%. Text will no longer be selectable."
      }
    };
  }

  async function imagesToPdf(files, opts, onProgress) {
    await libs();
    if (!files || !files.length) throw fail("NOFILE");
    var size = (opts && opts.pageSize) || "a4";
    var orient = (opts && opts.orientation) || "auto";
    var quality = Math.max(0.4, Math.min(0.95, (opts && opts.quality) || 0.82));
    var out = await window.PDFLib.PDFDocument.create();

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      checkSize(f);
      var canvas = await imageToCanvas(f, 2400);
      var jpg = await canvasBlob(canvas, "image/jpeg", quality);
      var img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      var iw = canvas.width, ih = canvas.height;
      canvas.width = canvas.height = 0;

      var pw, ph;
      if (size === "fit") { pw = iw * 0.75; ph = ih * 0.75; }
      else {
        var dims = size === "letter" ? [612, 792] : [595.28, 841.89];
        var landscape = orient === "landscape" || (orient === "auto" && iw > ih);
        pw = landscape ? dims[1] : dims[0];
        ph = landscape ? dims[0] : dims[1];
      }
      var page = out.addPage([pw, ph]);
      var margin = size === "fit" ? 0 : 18;
      var k = Math.min((pw - margin * 2) / iw, (ph - margin * 2) / ih);
      var w = iw * k, h = ih * k;
      page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      if (onProgress) onProgress((i + 1) / files.length, f.name);
      await tick();
    }
    var bytes = await out.save();
    return {
      files: [{ name: stem(files[0].name) + (files.length > 1 ? "-and-" + (files.length - 1) + "-more" : "") + ".pdf", blob: new Blob([bytes], { type: "application/pdf" }) }],
      note: { ar: files.length + " صورة في ملف واحد", en: files.length + " images in one PDF" }
    };
  }

  async function pdfToImages(file, opts, onProgress) {
    await libs();
    checkSize(file);
    var dpi = Math.max(50, Math.min(300, (opts && opts.dpi) || 150));
    var format = (opts && opts.format) === "jpeg" ? "jpeg" : "png";
    var quality = 0.9;
    var doc = await openPdfJs(file);
    var count = doc.numPages;
    if (count > MAX_PAGES_RASTER) throw fail("MANYPAGES");
    var base = stem(file.name);
    var ext = format === "jpeg" ? "jpg" : "png";
    var mime = format === "jpeg" ? "image/jpeg" : "image/png";
    var entries = [];

    for (var i = 1; i <= count; i++) {
      var page = await doc.getPage(i);
      var vp = page.getViewport({ scale: dpi / 72 });
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      var blob = await canvasBlob(canvas, mime, quality);
      entries.push({ name: base + "-p" + i + "." + ext, data: new Uint8Array(await blob.arrayBuffer()) });
      canvas.width = canvas.height = 0;
      page.cleanup();
      if (onProgress) onProgress(i / count, i + " / " + count);
      await tick();
    }

    if (entries.length === 1) {
      return {
        files: [{ name: entries[0].name, blob: new Blob([entries[0].data], { type: mime }) }],
        note: { ar: "صفحة واحدة بدقة " + dpi + " نقطة/بوصة", en: "one page at " + dpi + " dpi" }
      };
    }
    return {
      files: [{ name: base + "-" + count + "-images.zip", blob: makeZip(entries) }],
      note: { ar: count + " صورة بدقة " + dpi + " نقطة/بوصة", en: count + " images at " + dpi + " dpi" }
    };
  }

  async function imageTool(files, opts, onProgress) {
    if (!files || !files.length) throw fail("NOFILE");
    var format = (opts && opts.format) || "jpeg";
    var quality = Math.max(0.3, Math.min(0.95, (opts && opts.quality) || 0.8));
    var maxW = opts && opts.width ? parseInt(opts.width, 10) : 0;
    var maxH = opts && opts.height ? parseInt(opts.height, 10) : 0;
    var mime = format === "png" ? "image/png" : format === "webp" ? "image/webp" : "image/jpeg";
    var ext = format === "png" ? "png" : format === "webp" ? "webp" : "jpg";
    var results = [];

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      checkSize(f);
      var canvas = await imageToCanvas(f, 0);
      var w = canvas.width, h = canvas.height;
      var k = 1;
      if (maxW && w > maxW) k = Math.min(k, maxW / w);
      if (maxH && h > maxH) k = Math.min(k, maxH / h);
      if (k < 1) {
        var c2 = document.createElement("canvas");
        c2.width = Math.max(1, Math.round(w * k));
        c2.height = Math.max(1, Math.round(h * k));
        var ctx2 = c2.getContext("2d");
        ctx2.imageSmoothingQuality = "high";
        ctx2.drawImage(canvas, 0, 0, c2.width, c2.height);
        canvas.width = canvas.height = 0;
        canvas = c2;
      }
      var blob = await canvasBlob(canvas, mime, quality);
      results.push({
        name: stem(f.name) + "-" + canvas.width + "x" + canvas.height + "." + ext,
        blob: blob,
        before: f.size,
        after: blob.size,
        w: canvas.width,
        h: canvas.height,
        ow: w,
        oh: h
      });
      canvas.width = canvas.height = 0;
      if (onProgress) onProgress((i + 1) / files.length, f.name);
      await tick();
    }

    if (results.length === 1) {
      return { files: [{ name: results[0].name, blob: results[0].blob }], items: results,
               before: results[0].before, after: results[0].after };
    }
    var entries = [];
    for (var j = 0; j < results.length; j++) {
      entries.push({ name: results[j].name, data: new Uint8Array(await results[j].blob.arrayBuffer()) });
    }
    return {
      files: [{ name: "tantawe-images-" + stamp() + ".zip", blob: makeZip(entries) }],
      items: results,
      note: { ar: results.length + " صورة، كل واحدة لوحدها في الفولدر", en: results.length + " images, one file each" }
    };
  }

  /* ---------- UI ----------------------------------------------------------- */

  var state = { merge: [], i2p: [], ie: [], split: null, comp: null, p2i: null };
  var lastUrls = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function lang() { return document.documentElement.lang === "en" ? "en" : "ar"; }
  function T(ar, en) { return lang() === "en" ? en : ar; }

  function dropzone(zone, input, onFiles, multiple) {
    if (!zone || !input) return;
    ["dragenter", "dragover"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add("is-over"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove("is-over"); });
    });
    zone.addEventListener("drop", function (e) {
      var files = Array.prototype.slice.call(e.dataTransfer.files || []);
      if (files.length) onFiles(multiple ? files : files.slice(0, 1));
    });
    input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (files.length) onFiles(files);
      input.value = "";
    });
    zone.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
    });
    zone.addEventListener("click", function (e) {
      if (e.target.closest("button")) return;
      input.click();
    });
  }

  function renderList(listEl, items, onChange, opts) {
    if (!listEl) return;
    listEl.innerHTML = "";
    opts = opts || {};
    items.forEach(function (f, i) {
      var row = el("li", "ft-item");
      var num = el("span", "ft-num", String(i + 1));
      var name = el("span", "ft-name", f.name);
      var size = el("span", "ft-size", fmtBytes(f.size) + (f._meta ? " · " + f._meta : ""));
      row.appendChild(num); row.appendChild(name); row.appendChild(size);

      if (opts.reorder !== false && items.length > 1) {
        var up = el("button", "ft-ord", "▲");
        up.type = "button";
        up.setAttribute("aria-label", T("طلّع", "Move up"));
        up.disabled = i === 0;
        up.addEventListener("click", function () { var t = items[i - 1]; items[i - 1] = items[i]; items[i] = t; onChange(); });
        var dn = el("button", "ft-ord", "▼");
        dn.type = "button";
        dn.setAttribute("aria-label", T("نزّل", "Move down"));
        dn.disabled = i === items.length - 1;
        dn.addEventListener("click", function () { var t = items[i + 1]; items[i + 1] = items[i]; items[i] = t; onChange(); });
        row.appendChild(up); row.appendChild(dn);
      }
      var rm = el("button", "ft-del", "✕");
      rm.type = "button";
      rm.setAttribute("aria-label", T("شيل", "Remove"));
      rm.addEventListener("click", function () { items.splice(i, 1); onChange(); });
      row.appendChild(rm);
      listEl.appendChild(row);
    });
  }

  function setStatus(node, text, kind) {
    if (!node) return;
    node.textContent = text || "";
    node.className = "ft-status" + (kind ? " is-" + kind : "");
    node.hidden = !text;
  }

  function clearOut(node) {
    if (!node) return;
    lastUrls.forEach(function (u) { URL.revokeObjectURL(u); });
    lastUrls = [];
    node.innerHTML = "";
    node.hidden = true;
  }

  function showResult(node, result, extraRows) {
    if (!node) return;
    clearOut(node);
    node.hidden = false;
    var head = el("div", "ft-out-head");
    head.appendChild(el("span", "ft-out-title", T("جاهز للتنزيل", "Ready to download")));
    if (result.before && result.after) {
      var delta = result.after - result.before;
      var pct = result.before ? Math.round((delta / result.before) * 100) : 0;
      var stat = el("span", "ft-stat" + (delta < 0 ? " is-good" : " is-bad"));
      var before = fmtBytes(result.before), after = fmtBytes(result.after);
      stat.textContent = T(
        "قبل " + before + " ← بعد " + after + " (" + (delta < 0 ? "أصغر بـ " : "أكبر بـ ") + Math.abs(pct) + "٪)",
        before + " → " + after + " (" + (delta < 0 ? "" : "+") + pct + "%)"
      );
      head.appendChild(stat);
    }
    node.appendChild(head);

    if (result.note) node.appendChild(el("p", "ft-note", T(result.note.ar, result.note.en)));
    if (extraRows) extraRows.forEach(function (r) { node.appendChild(r); });

    result.files.forEach(function (f) {
      var a = el("a", "ft-dl");
      var url = URL.createObjectURL(f.blob);
      lastUrls.push(url);
      a.href = url;
      a.download = f.name;
      a.appendChild(el("span", "ft-dl-name", f.name));
      a.appendChild(el("span", "ft-dl-size", fmtBytes(f.blob.size)));
      a.appendChild(el("span", "ft-dl-icon", "⤓"));
      node.appendChild(a);
    });

    if (result.after && result.before && result.after >= result.before) {
      var warn = el("p", "ft-warn");
      warn.textContent = T(
        "النتيجة مش أصغر من الأصل. الأصل أحسن، سيبك من النسخة المضغوطة أو جرّب دقة أقل.",
        "The result is not smaller than the original. Keep the original, or try a lower resolution."
      );
      node.appendChild(warn);
    }
  }

  function progressTo(node) {
    return function (frac, label) {
      if (!node) return;
      node.hidden = false;
      node.style.setProperty("--p", Math.max(2, Math.round(frac * 100)) + "%");
      node.querySelector(".ft-bar-label").textContent = label || "";
    };
  }

  function busy(btn, on) {
    if (!btn) return;
    btn.disabled = !!on;
    btn.classList.toggle("is-busy", !!on);
  }

  async function run(btn, status, out, prog, fn) {
    busy(btn, true);
    clearOut(out);
    setStatus(status, T("بنجهّز…", "Working…"), "work");
    var bar = progressTo(prog);
    try {
      var result = await fn(bar);
      setStatus(status, "", null);
      showResult(out, result, result.items && result.items.length > 1 ? result.items.map(function (r) {
        var d = el("div", "ft-rowstat");
        d.textContent = r.name + " · " + fmtBytes(r.before) + " ← " + fmtBytes(r.after);
        return d;
      }) : null);
      if (prog) prog.hidden = true;
    } catch (e) {
      setStatus(status, errText(e), "err");
      if (prog) prog.hidden = true;
    } finally {
      busy(btn, false);
    }
  }

  function initTabs() {
    var tabs = $$(".ft-tab");
    var panels = $$(".ft-panel");
    function go(id) {
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-panel") === id;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.classList.toggle("is-on", on);
      });
      panels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== id; });
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    }
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { go(t.getAttribute("data-panel")); });
    });
    var start = (location.hash || "").replace("#", "");
    go(panels.some(function (p) { return p.getAttribute("data-panel") === start; }) ? start : "merge");
  }

  function bindMerge() {
    var list = $("#merge-list");
    var redraw = function () { renderList(list, state.merge, redraw); $("#merge-btn").disabled = state.merge.length < 2; };
    dropzone($("#merge-drop"), $("#merge-input"), function (files) {
      files.forEach(function (f) { if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) state.merge.push(f); });
      redraw();
    }, true);
    redraw();
    $("#merge-btn").addEventListener("click", function () {
      run(this, $("#merge-status"), $("#merge-out"), $("#merge-prog"), function (p) { return mergePdfs(state.merge, p); });
    });
  }

  function bindSplit() {
    var drop = $("#split-drop"), input = $("#split-input");
    dropzone(drop, input, function (files) {
      state.split = files[0];
      $("#split-file").textContent = state.split.name + " · " + fmtBytes(state.split.size);
      $("#split-file").hidden = false;
      $("#split-btn").disabled = false;
    }, false);
    $$('input[name="split-mode"]').forEach(function (r) {
      r.addEventListener("change", function () {
        var each = $('input[name="split-mode"]:checked').value === "each";
        $("#split-range-wrap").hidden = each;
      });
    });
    $("#split-btn").addEventListener("click", function () {
      var mode = $('input[name="split-mode"]:checked').value;
      var range = $("#split-range").value;
      run(this, $("#split-status"), $("#split-out"), $("#split-prog"), function (p) {
        return splitPdf(state.split, { mode: mode, range: range }, p);
      });
    });
  }

  function bindCompress() {
    dropzone($("#comp-drop"), $("#comp-input"), function (files) {
      state.comp = files[0];
      $("#comp-file").textContent = state.comp.name + " · " + fmtBytes(state.comp.size);
      $("#comp-file").hidden = false;
      $("#comp-btn").disabled = false;
    }, false);
    var q = $("#comp-q");
    q.addEventListener("input", function () { $("#comp-qv").textContent = Math.round(q.value * 100) + "٪"; });
    $("#comp-btn").addEventListener("click", function () {
      run(this, $("#comp-status"), $("#comp-out"), $("#comp-prog"), function (p) {
        return compressPdf(state.comp, { dpi: parseInt($("#comp-dpi").value, 10), quality: parseFloat(q.value) }, p);
      });
    });
  }

  function bindImagesToPdf() {
    var list = $("#i2p-list");
    var redraw = function () { renderList(list, state.i2p, redraw); $("#i2p-btn").disabled = !state.i2p.length; };
    dropzone($("#i2p-drop"), $("#i2p-input"), function (files) {
      files.forEach(function (f) { if (/^image\//.test(f.type)) state.i2p.push(f); });
      redraw();
    }, true);
    redraw();
    $("#i2p-btn").addEventListener("click", function () {
      run(this, $("#i2p-status"), $("#i2p-out"), $("#i2p-prog"), function (p) {
        return imagesToPdf(state.i2p, {
          pageSize: $("#i2p-size").value,
          orientation: $("#i2p-orient").value
        }, p);
      });
    });
  }

  function bindPdfToImages() {
    dropzone($("#p2i-drop"), $("#p2i-input"), function (files) {
      state.p2i = files[0];
      $("#p2i-file").textContent = state.p2i.name + " · " + fmtBytes(state.p2i.size);
      $("#p2i-file").hidden = false;
      $("#p2i-btn").disabled = false;
    }, false);
    $("#p2i-btn").addEventListener("click", function () {
      run(this, $("#p2i-status"), $("#p2i-out"), $("#p2i-prog"), function (p) {
        return pdfToImages(state.p2i, { dpi: parseInt($("#p2i-dpi").value, 10), format: $("#p2i-fmt").value }, p);
      });
    });
  }

  function bindImageTool() {
    var list = $("#ie-list");
    var redraw = function () { renderList(list, state.ie, redraw); $("#ie-btn").disabled = !state.ie.length; };
    dropzone($("#ie-drop"), $("#ie-input"), function (files) {
      files.forEach(function (f) { if (/^image\//.test(f.type)) state.ie.push(f); });
      redraw();
    }, true);
    redraw();
    $("#ie-btn").addEventListener("click", function () {
      var out = $("#ie-out");
      run(this, $("#ie-status"), out, $("#ie-prog"), async function (p) {
        var res = await imageTool(state.ie, {
          width: $("#ie-w").value, height: $("#ie-h").value,
          format: $("#ie-fmt").value, quality: parseFloat($("#ie-q").value)
        }, p);
        return res;
      });
    });
  }

  function applyI18n() {
    $$("[data-ar][data-en]").forEach(function (n) {
      n.textContent = lang() === "en" ? n.getAttribute("data-en") : n.getAttribute("data-ar");
    });
  }

  function watchLang() {
    if (!window.MutationObserver) return;
    new MutationObserver(function () { applyI18n(); }).observe(document.documentElement, {
      attributes: true, attributeFilter: ["lang"]
    });
  }

  function boot() {
    applyI18n(); watchLang();
    initTabs();
    bindMerge(); bindSplit(); bindCompress(); bindImagesToPdf(); bindPdfToImages(); bindImageTool();
    document.addEventListener("langchange", function () { /* labels re-render on next action */ });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.FilesApp = {
    mergePdfs: mergePdfs, splitPdf: splitPdf, compressPdf: compressPdf,
    imagesToPdf: imagesToPdf, pdfToImages: pdfToImages, imageTool: imageTool,
    parseRange: parseRange, makeZip: makeZip, fmtBytes: fmtBytes, fmtBytesEn: fmtBytesEn, libs: libs
  };
})();
