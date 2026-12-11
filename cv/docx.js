/* ============================================================
   TANTAWE — /cv/ · Word (.docx) export
   Builds a real WordprocessingML document from the same data the
   page already holds: one column, real text, A4, no tables in the
   body. Written by hand so the page keeps its rule of loading no
   library and no network request.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- zip (stored, no compression) ---------- */
  var CRC = (function () {
    var t = new Int32Array(256), c, n, k;
    for (n = 0; n < 256; n++) {
      c = n;
      for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })();

  function crc32(b) {
    var c = -1;
    for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }

  function enc(s) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s);
    var out = [], i, ch;
    for (i = 0; i < s.length; i++) {
      ch = s.charCodeAt(i);
      if (ch < 0x80) out.push(ch);
      else if (ch < 0x800) out.push(0xC0 | (ch >> 6), 0x80 | (ch & 63));
      else out.push(0xE0 | (ch >> 12), 0x80 | ((ch >> 6) & 63), 0x80 | (ch & 63));
    }
    return new Uint8Array(out);
  }

  function num(n, bytes) {
    var a = new Uint8Array(bytes);
    for (var i = 0; i < bytes; i++) a[i] = (n >>> (8 * i)) & 0xFF;
    return a;
  }

  function zip(files) {
    var chunks = [], central = [], offset = 0, i;
    var DOSDATE = ((2026 - 1980) << 9) | (12 << 5) | 11, DOSTIME = (12 << 11);

    for (i = 0; i < files.length; i++) {
      var name = enc(files[i].name), data = files[i].data, crc = crc32(data);
      var head = [num(0x04034b50, 4), num(20, 2), num(0x0800, 2), num(0, 2),
        num(DOSTIME, 2), num(DOSDATE, 2), num(crc, 4), num(data.length, 4),
        num(data.length, 4), num(name.length, 2), num(0, 2)];
      var local = cat(head.concat([name, data]));
      chunks.push(local);
      central.push(cat([num(0x02014b50, 4), num(20, 2), num(20, 2), num(0x0800, 2), num(0, 2),
        num(DOSTIME, 2), num(DOSDATE, 2), num(crc, 4), num(data.length, 4), num(data.length, 4),
        num(name.length, 2), num(0, 2), num(0, 2), num(0, 2), num(0, 2), num(0, 4), num(offset, 4),
        name]));
      offset += local.length;
    }
    var cd = cat(central);
    var end = cat([num(0x06054b50, 4), num(0, 2), num(0, 2), num(files.length, 2),
      num(files.length, 2), num(cd.length, 4), num(offset, 4), num(0, 2)]);
    return cat(chunks.concat([cd, end]));
  }

  function cat(list) {
    var n = 0, i, at = 0, out;
    for (i = 0; i < list.length; i++) n += list[i].length;
    out = new Uint8Array(n);
    for (i = 0; i < list.length; i++) { out.set(list[i], at); at += list[i].length; }
    return out;
  }

  function xml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;"
        : c === '"' ? "&quot;" : "&apos;";
    });
  }

  /* ---------- wordprocessingml ---------- */
  var RTL = true;

  var AR = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

  function rPr(o, rtlRun) {
    var s = '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>';
    if (o.b) s += '<w:b/><w:bCs/>';
    if (o.color) s += '<w:color w:val="' + o.color + '"/>';
    if (o.sz) s += '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>';
    if (RTL && rtlRun) s += '<w:rtl/>';
    return s + '</w:rPr>';
  }

  function pPr(o) {
    o = o || {};
    var s = '<w:pPr>';
    if (o.keep) s += '<w:keepNext/>';
    if (o.rule) s += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="C9D2DE"/></w:pBdr>';
    if (RTL) s += '<w:bidi/>';
    s += '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 0) +
      '" w:line="' + (o.line || 240) + '" w:lineRule="auto"/>';
    if (o.indent) {
      s += '<w:ind w:' + (RTL ? 'right' : 'left') + '="' + o.indent + '"' +
        (o.hang ? ' w:hanging="' + o.hang + '"' : '') + '/>';
    }
    s += '<w:jc w:val="' + (o.align || (RTL ? 'right' : 'left')) + '"/>';
    return s + '</w:pPr>';
  }

  function run(text, o) {
    if (!text) return "";
    return '<w:r>' + rPr(o || {}, AR.test(text)) + '<w:t xml:space="preserve">' + xml(text) + '</w:t></w:r>';
  }

  function para(o, runs) { return '<w:p>' + pPr(o) + runs + '</w:p>'; }

  function paraText(o, text) { return para(o, run(text, o)); }

  /* a line built from pieces: [{x:"text", b:true}] */
  function runsOf(pieces, base) {
    var s = "";
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      s += run(p.x, { b: !!p.b, sz: p.sz || base.sz, color: p.color || base.color });
    }
    return s;
  }

  function sep() { return RTL ? " ·\u200F " : " · "; }

  /* a piece that is only digits, a number or a phone number keeps its own
     left-to-right order inside an Arabic line, or bidi flips it */
  function L(t, on) { return on && RTL && /^[+\d]/.test(t) ? "\u200E" + t + "\u200E" : t; }

  /* pieces joined with a separator that carries an RTL mark, so each piece
     stays whole instead of merging into one left-to-right run */
  function pieces(list, o, nums) {
    var out = "", i;
    if (typeof list === "string") list = [list];
    for (i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      if (out) out += run(sep(), o);
      out += run(L(list[i], nums), o);
    }
    return out;
  }

  function headerXml(m) {
    var S = STYLE, out = "";
    var body = paraText({ sz: S.name, b: true, color: S.ink, after: 20, keep: true }, m.name || " ");
    if (m.title) body += paraText({ sz: S.title, color: S.soft, after: 60, keep: true }, m.title);
    if (m.contact && m.contact.length) {
      body += para({ sz: S.small, color: S.soft, after: m.links && m.links.length ? 0 : 40, line: 260 },
        pieces(m.contact, { sz: S.small, color: S.soft }, true));
    }
    if (m.links && m.links.length) {
      body += para({ sz: S.small, color: S.soft, after: 40, line: 260 },
        pieces(m.links, { sz: S.small, color: S.soft }, true));
    }
    if (!m.photo) return body;

    /* a photo sits in a borderless two-cell row so the name keeps its own
       column; bidiVisual puts that row in the page's reading order */
    var TEXTW = 8340, PICW = 1864;
    return '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="' + (TEXTW + PICW) + '" w:type="dxa"/>' +
      '<w:tblLayout w:type="fixed"/><w:tblBorders>' +
      '<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>' +
      '<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>' +
      '<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>' +
      '</w:tblBorders><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar>' +
      '</w:tblPr><w:tblGrid><w:gridCol w:w="' + TEXTW + '"/><w:gridCol w:w="' + PICW + '"/></w:tblGrid>' +
      '<w:tr><w:tc><w:tcPr><w:tcW w:w="' + TEXTW + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' +
      body + '</w:tc>' +
      '<w:tc><w:tcPr><w:tcW w:w="' + PICW + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' +
      para({ align: "center", after: 0 }, imgRun(m.photo)) + '</w:tc></w:tr></w:tbl>' +
      para({ after: 0, line: 120 }, "");
  }

  function sectionXml(sec) {
    var S = STYLE, out = "";
    out += paraText({ sz: S.head, b: true, color: S.ink, before: 200, after: 80, rule: true, keep: true },
      sec.title);
    for (var i = 0; i < sec.items.length; i++) {
      var it = sec.items[i];
      if (it.t === "entry") {
        out += para({ sz: S.entry, after: 0, before: i ? 100 : 40, keep: true }, run(it.title, { b: true, sz: S.entry, color: S.ink }));
        if (it.meta) out += para({ sz: S.small, color: S.soft, after: 20, line: 240 },
          pieces(it.meta, { sz: S.small, color: S.soft }));
      } else if (it.t === "b") {
        out += para({ sz: S.body, after: 0, line: 250, indent: 284, hang: 284 },
          run(RTL ? "•\u00A0" : "•\u00A0", { sz: S.body, color: S.body2 }) + runsOf(it.runs, { sz: S.body, color: S.body2 }));
      } else {
        out += para({ sz: S.body, after: 20, line: 250 }, runsOf(it.runs, { sz: S.body, color: S.body2 }));
      }
    }
    return out;
  }

  function imgRun(dataUrl) {
    var m = /^data:image\/(jpeg|jpg|png);base64,(.+)$/i.exec(dataUrl || "");
    if (!m) return "";
    var bin = atob(m[2]), bytes = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    IMG.bytes = bytes;
    IMG.ext = m[1].toLowerCase() === "png" ? "png" : "jpeg";
    var cx = Math.round(24 * 36000), cy = Math.round(24 * 36000);
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
      '<wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/>' +
      '<wp:docPr id="1" name="Photo"/><wp:cNvGraphicFramePr>' +
      '<a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>' +
      '</wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
      '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic ' +
      'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="0" name="photo.' + IMG.ext + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="rId9"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>' +
      '</wp:inline></w:drawing></w:r>';
  }

  /* ---------- look ---------- */
  var STYLE = {
    ink: "0E1626", soft: "52627A", body2: "1B2534",
    name: 40, title: 23, small: 18, head: 20, entry: 20, body: 19
  };
  var IMG = { bytes: null, ext: "jpeg" };

  /* ---------- package ---------- */
  function contentTypes() {
    var s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>';
    if (IMG.bytes) s += '<Default Extension="' + IMG.ext + '" ContentType="image/' + IMG.ext + '"/>';
    s += '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '</Types>';
    return enc(s);
  }

  function rootRels() {
    return enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '</Relationships>');
  }

  function docRels() {
    var s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    if (IMG.bytes) {
      s += '<Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.' + IMG.ext + '"/>';
    }
    return enc(s + '</Relationships>');
  }

  function coreXml(m) {
    var now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    return enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
      'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + xml((m.name || "") + (m.title ? " — " + m.title : "")) + '</dc:title>' +
      '<dc:creator>' + xml(m.name || "") + '</dc:creator>' +
      '<cp:lastModifiedBy>' + xml(m.name || "") + '</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created>' +
      '<dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified>' +
      '</cp:coreProperties>');
  }

  function stylesXml() {
    return enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr>' +
      '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>' +
      '<w:sz w:val="19"/><w:szCs w:val="19"/>' +
      '<w:lang w:val="en-US" w:bidi="ar-EG"/>' +
      '</w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault>' +
      '</w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>' +
      '<w:qFormat/></w:style></w:styles>');
  }

  function documentXml(m) {
    var body = headerXml(m), i;
    for (i = 0; i < m.sections.length; i++) body += sectionXml(m.sections[i]);
    return enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">' +
      '<w:body>' + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="737" w:right="851" w:bottom="737" w:left="851" w:header="0" w:footer="0" w:gutter="0"/>' +
      '<w:cols w:space="708"/><w:docGrid w:linePitch="360"/>' +
      (RTL ? '<w:bidi/><w:rtlGutter/>' : '') +
      '</w:sectPr></w:body></w:document>');
  }

  /* model: {lang:"ar"|"en", name, title, contact:[], photo:dataUrl|null,
             sections:[{title, items:[{t:"entry",title,meta}|{t:"b"|"p",runs:[{x,b}]}]}]} */
  function build(m) {
    RTL = m.lang !== "en";
    IMG = { bytes: null, ext: "jpeg" };
    var files = [
      { name: "[Content_Types].xml", data: null },
      { name: "_rels/.rels", data: rootRels() },
      { name: "docProps/core.xml", data: coreXml(m) },
      { name: "word/document.xml", data: documentXml(m) },
      { name: "word/styles.xml", data: stylesXml() },
      { name: "word/_rels/document.xml.rels", data: null }
    ];
    files[0].data = contentTypes();
    files[5].data = docRels();
    if (IMG.bytes) files.push({ name: "word/media/image1." + IMG.ext, data: IMG.bytes });
    return zip(files);
  }

  var api = { build: build };
  if (typeof window !== "undefined") window.TANTAWE_CV_DOCX = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
