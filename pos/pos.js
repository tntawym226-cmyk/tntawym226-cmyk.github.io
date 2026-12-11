/* ============================================================
   TANTAWE POS — core.
   Money is kept in piastres (integer). No floating point ever
   touches a total. The data on the device is stored encrypted
   with AES-GCM under a key derived from the owner's code, so
   the file on disk is unreadable without that code.
   ============================================================ */
(function (root, factory) {
  var POS = factory();
  if (typeof module === 'object' && module.exports) module.exports = POS;
  else root.POS = POS;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------------- money ---------------- */

  // "12.5" | "12,50" | 12.5 -> 1250 piastres. Bad input -> null.
  function toP(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).trim().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/,/g, '.').replace(/\s|ج\.م|EGP/gi, '');
    if (s === '') return null;
    if (!/^-?\d*(\.\d*)?$/.test(s)) return null;
    var n = Math.round(parseFloat(s) * 100);
    return isFinite(n) ? n : null;
  }

  // 1250 -> "12.50"  (always two decimals, western digits, thousands separator)
  function fmt(p) {
    var neg = p < 0; p = Math.abs(Math.round(p || 0));
    var g = Math.floor(p / 100), c = p % 100;
    var gs = String(g).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + gs + '.' + (c < 10 ? '0' + c : c);
  }

  function fmtQty(q) {
    if (q === Math.floor(q)) return String(q);
    return String(Math.round(q * 1000) / 1000);
  }

  function clamp(n, lo, hi) { return n < lo ? lo : n > hi ? hi : n; }

  /* ---------------- sale math ----------------
     lines: [{price, qty, lineDisc, taxable}]  (all integers, piastres)
     orderDisc: integer piastres taken off after line discounts.
     Prices are shelf prices and include VAT; the tax is taken out of the
     total, line by line, so the receipt's tax line always adds up to the
     tax actually inside what the customer paid. */

  function allocate(total, weights) {
    var W = weights.reduce(function (a, b) { return a + b; }, 0);
    if (W <= 0 || total <= 0) return weights.map(function () { return 0; });
    var exact = weights.map(function (w) { return (total * w) / W; });
    var base = exact.map(function (e) { return Math.floor(e); });
    var used = base.reduce(function (a, b) { return a + b; }, 0);
    var rem = total - used;
    var order = exact.map(function (e, i) { return { i: i, f: e - Math.floor(e) }; })
      .sort(function (a, b) { return b.f - a.f || a.i - b.i; });
    for (var k = 0; k < rem; k++) base[order[k % order.length].i]++;
    return base;
  }

  function computeSale(lines, orderDisc, taxRate) {
    var r = (taxRate || 0) / 100;
    var L = lines.map(function (l) {
      var gross = Math.round(l.price) * l.qty;
      var d = clamp(Math.round(l.lineDisc || 0), 0, gross);
      return {
        price: Math.round(l.price), qty: l.qty, taxable: l.taxable !== false,
        gross: gross, lineDisc: d, net: gross - d
      };
    });
    var G = L.reduce(function (a, l) { return a + l.net; }, 0);
    var D = clamp(Math.round(orderDisc || 0), 0, G);
    var alloc = allocate(D, L.map(function (l) { return l.net; }));
    var total = 0, tax = 0, gross = 0, lineDiscTotal = 0;
    L.forEach(function (l, i) {
      l.orderAlloc = alloc[i];
      l.final = l.net - l.orderAlloc;
      l.tax = l.taxable ? Math.round(l.final * r / (1 + r)) : 0;
      total += l.final; tax += l.tax;
      gross += l.gross; lineDiscTotal += l.lineDisc;
    });
    return {
      lines: L,
      gross: gross,
      lineDiscTotal: lineDiscTotal,
      orderDisc: D,
      discounts: lineDiscTotal + D,
      total: total,
      tax: tax,
      netSales: total - tax
    };
  }

  /* Refund for returning some of a sale's units.
     Cumulative rounding: returning everything gives back exactly the total,
     never a piastre more or less. */
  function computeRefund(sale, qtys, taxRate) {
    var total = 0, tax = 0, out = [];
    sale.lines.forEach(function (l, i) {
      var want = Math.floor(qtys[i] || 0);
      var already = Math.floor((sale.returned && sale.returned[i]) || 0);
      var q = clamp(want, 0, l.qty - already);
      if (q <= 0) return;
      var share = function (v) {
        return Math.round(v * (already + q) / l.qty) - Math.round(v * already / l.qty);
      };
      var amount = share(l.final);
      var tx = share(l.tax);
      out.push({ i: i, pid: l.pid, name: l.name, price: l.price, qty: q, amount: amount, tax: tx });
      total += amount; tax += tx;
    });
    return { lines: out, total: total, tax: tax, netSales: total - tax };
  }

  /* ---------------- dates ---------------- */

  function dayKey(d) {
    var x = d ? new Date(d) : new Date();
    var m = x.getMonth() + 1, dd = x.getDate();
    return x.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (dd < 10 ? '0' + dd : dd);
  }
  function stamp(d) {
    var x = new Date(d);
    var hh = x.getHours(), mm = x.getMinutes();
    return dayKey(x) + ' ' + (hh < 10 ? '0' + hh : hh) + ':' + (mm < 10 ? '0' + mm : mm);
  }
  function clock(d) {
    var x = new Date(d);
    var hh = x.getHours(), mm = x.getMinutes();
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + (mm < 10 ? '0' + mm : mm) + (hh < 12 ? ' ص' : ' م');
  }

  /* ---------------- state ---------------- */

  var V = 1;
  function blankState() {
    return {
      v: V,
      settings: {
        shop: '', phone: '', address: '', vatNo: '', cashier: '',
        taxRate: 14, footer: 'شكرًا لزيارتكم',
        lockMinutes: 10
      },
      products: [],
      sales: [],
      returns: [],
      shifts: [],
      counters: { sale: 0, ret: 0, shift: 0 }
    };
  }

  var S = null;            // decrypted state
  var key = null;          // CryptoKey in memory only
  var DEMO = (typeof location !== 'undefined' && /[?&]demo=1/.test(location.search || ''));
  var storeKey = 'tantawe_pos_v1' + (DEMO ? '_demo' : '');
  var cfgKey = 'tantawe_pos_cfg_v1' + (DEMO ? '_demo' : '');
  var unlocked = false;
  var saveTimer = null;
  var dirty = false;
  var listeners = [];

  function hasCrypto() {
    return typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.importKey === 'function';
  }

  function b64(buf) {
    var bytes = new Uint8Array(buf), s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  function unb64(str) {
    var s = atob(str), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function derive(pin, saltB64) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin), { name: 'PBKDF2' }, false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: unb64(saltB64), iterations: 250000, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
  }

  function encryptWith(k, text) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(text))
      .then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; });
  }
  function decryptWith(k, blob) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, k, unb64(blob.ct))
      .then(function (buf) { return new TextDecoder().decode(buf); });
  }

  function readCfg() {
    try { return JSON.parse(localStorage.getItem(cfgKey) || 'null'); } catch (e) { return null; }
  }
  function writeCfg(c) { localStorage.setItem(cfgKey, JSON.stringify(c)); }

  function randomSalt() {
    return b64(crypto.getRandomValues(new Uint8Array(16)));
  }

  function isSetup() { return !readCfg(); }

  /* First run: the owner picks the code. Everything after that is locked. */
  function setup(pin) {
    if (pin.length < 4) return Promise.reject(new Error('pin-short'));
    var salt = randomSalt();
    return derive(pin, salt).then(function (k) {
      return encryptWith(k, 'tantawe-pos').then(function (check) {
        key = k;
        writeCfg({ v: 1, salt: salt, check: check, tries: 0, until: 0 });
        S = blankState();
        unlocked = true;
        return flushNow();
      });
    });
  }

  function lockoutLeft() {
    var c = readCfg();
    if (!c) return 0;
    return Math.max(0, Math.ceil(((c.until || 0) - Date.now()) / 1000));
  }

  function unlock(pin) {
    var c = readCfg();
    if (!c) return Promise.reject(new Error('no-setup'));
    if (lockoutLeft() > 0) return Promise.reject(new Error('locked'));
    return derive(pin, c.salt).then(function (k) {
      return decryptWith(k, c.check).then(function () {
        key = k;
        var raw = localStorage.getItem(storeKey);
        if (!raw) { S = blankState(); unlocked = true; return flushNow(); }
        return decryptWith(k, JSON.parse(raw)).then(function (txt) {
          S = migrate(JSON.parse(txt));
          unlocked = true;
          c.tries = 0; c.until = 0; writeCfg(c);
          emit();
        });
      }).catch(function () {
        c.tries = (c.tries || 0) + 1;
        var wait = 0;
        if (c.tries >= 10) wait = 300;
        else if (c.tries >= 5) wait = 30;
        if (wait) c.until = Date.now() + wait * 1000;
        writeCfg(c);
        throw new Error(c.tries >= 5 ? 'wrong-locked' : 'wrong');
      });
    });
  }

  function migrate(st) {
    var b = blankState();
    Object.keys(b).forEach(function (k) { if (st[k] === undefined) st[k] = b[k]; });
    Object.keys(b.settings).forEach(function (k) { if (st.settings[k] === undefined) st.settings[k] = b.settings[k]; });
    if (!st.counters) st.counters = b.counters;
    return st;
  }

  function lock() {
    unlocked = false;
    key = null;
    S = null;
  }

  function emit() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
  function on(fn) { listeners.push(fn); }
  function state() { return S; }
  function isUnlocked() { return unlocked; }

  function save() {
    dirty = true;
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = null; flushNow().catch(function () {}); }, 250);
  }
  function flushNow() {
    if (!unlocked || !key) return Promise.resolve(false);
    dirty = false;
    var txt = JSON.stringify(S);
    return encryptWith(key, txt).then(function (blob) {
      localStorage.setItem(storeKey, JSON.stringify(blob));
      return true;
    });
  }

  function changePin(oldPin, newPin) {
    var c = readCfg();
    return derive(oldPin, c.salt).then(function (k) {
      return decryptWith(k, c.check).then(function () {
        var salt = randomSalt();
        return derive(newPin, salt).then(function (k2) {
          return encryptWith(k2, 'tantawe-pos').then(function (check) {
            key = k2;
            writeCfg({ v: 1, salt: salt, check: check, tries: 0, until: 0 });
            dirty = true;
            return flushNow();
          });
        });
      });
    });
  }

  function wipe() {
    localStorage.removeItem(storeKey);
    localStorage.removeItem(cfgKey);
    S = null; key = null; unlocked = false;
  }

  function exportBackup() {
    return JSON.stringify({
      kind: 'tantawe-pos-backup', at: new Date().toISOString(),
      cfg: readCfg(), data: JSON.parse(localStorage.getItem(storeKey) || 'null')
    });
  }

  function importBackup(text) {
    var j = JSON.parse(text);
    if (!j || j.kind !== 'tantawe-pos-backup' || !j.cfg || !j.data) throw new Error('bad-backup');
    writeCfg(j.cfg);
    localStorage.setItem(storeKey, JSON.stringify(j.data));
    S = null; key = null; unlocked = false;
    return true;
  }

  /* ---------------- domain ---------------- */

  function findProductByBarcode(code) {
    code = String(code || '').trim();
    if (!code) return null;
    return S.products.filter(function (p) { return p.barcode === code; })[0] || null;
  }
  function findProduct(id) {
    return S.products.filter(function (p) { return p.id === id; })[0] || null;
  }
  function nextNo(type) {
    S.counters[type] = (S.counters[type] || 0) + 1;
    return S.counters[type];
  }
  function uid(prefix) {
    return (prefix || 'x') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function openShift(o) {
    if (currentShift()) throw new Error('shift-open');
    var no = nextNo('shift');
    var sh = {
      id: uid('sh'), no: no, openedAt: new Date().toISOString(),
      cashier: o.cashier || S.settings.cashier || '',
      float: Math.round(o.float || 0), closedAt: null, counted: null,
      expected: null, diff: null, note: '', totals: null
    };
    S.shifts.push(sh);
    save();
    return sh;
  }

  function currentShift() {
    var open = S.shifts.filter(function (s) { return !s.closedAt; });
    return open.length ? open[open.length - 1] : null;
  }

  function shiftTotals(shiftId) {
    var t = {
      salesCount: 0, salesTotal: 0, cashSales: 0, cardSales: 0, discounts: 0, tax: 0,
      returnsCount: 0, returnsTotal: 0, cashRefunds: 0, cardRefunds: 0,
      float: 0, expectedCash: 0
    };
    S.sales.forEach(function (s) {
      if (s.shiftId !== shiftId) return;
      t.salesCount++;
      t.salesTotal += s.total;
      t.cashSales += s.payCash || 0;
      t.cardSales += s.payCard || 0;
      t.discounts += s.discounts || 0;
      t.tax += s.tax || 0;
    });
    S.returns.forEach(function (r) {
      if (r.shiftId !== shiftId) return;
      t.returnsCount++;
      t.returnsTotal += r.total;
      if (r.method === 'cash') t.cashRefunds += r.total; else t.cardRefunds += r.total;
    });
    var sh = S.shifts.filter(function (s) { return s.id === shiftId; })[0];
    t.float = sh ? sh.float : 0;
    t.expectedCash = t.float + t.cashSales - t.cashRefunds;
    return t;
  }

  function closeShift(o) {
    var sh = currentShift();
    if (!sh) throw new Error('no-shift');
    var t = shiftTotals(sh.id);
    sh.closedAt = new Date().toISOString();
    sh.counted = Math.round(o.counted || 0);
    sh.expected = t.expectedCash;
    sh.diff = sh.counted - t.expectedCash;
    sh.note = o.note || '';
    sh.totals = t;
    save();
    return sh;
  }

  /* cart: [{pid, name, price, qty, lineDisc, taxable, stock}] */
  function cartTotals(cart, orderDisc) {
    return computeSale(cart.map(function (l) {
      return { price: l.price, qty: l.qty, lineDisc: l.lineDisc || 0, taxable: l.taxable };
    }), orderDisc || 0, S.settings.taxRate);
  }

  function commitSale(o) {
    var sh = currentShift();
    if (!sh) throw new Error('no-shift');
    var cart = o.cart || [];
    if (!cart.length) throw new Error('empty');
    var t = cartTotals(cart, o.orderDisc || 0);
    var cash = Math.round(o.cash || 0), card = Math.round(o.card || 0);
    if (cash + card < t.total) throw new Error('short');
    var change = cash + card - t.total;
    var no = nextNo('sale');
    var sale = {
      id: uid('s'), no: no, ts: new Date().toISOString(), shiftId: sh.id,
      lines: cart.map(function (l, i) {
        var c = t.lines[i];
        return {
          pid: l.pid, name: l.name, price: l.price, qty: l.qty, taxable: c.taxable,
          lineDisc: c.lineDisc, final: c.final, tax: c.tax
        };
      }),
      gross: t.gross, discounts: t.discounts, orderDisc: t.orderDisc, lineDiscTotal: t.lineDiscTotal,
      total: t.total, tax: t.tax, netSales: t.netSales,
      cashTendered: cash, cardAmount: card,
      payCash: cash - change, payCard: card, change: change,
      returned: cart.map(function () { return 0; }),
      refunded: 0,
      customer: o.customer || '', note: o.note || ''
    };
    sale.lines.forEach(function (l) {
      var p = findProduct(l.pid);
      if (p) p.stock = Math.round(((p.stock || 0) - l.qty) * 1000) / 1000;
    });
    S.sales.push(sale);
    save();
    return sale;
  }

  function findSale(noOrId) {
    var k = String(noOrId).trim();
    return S.sales.filter(function (s) {
      return String(s.no) === k || s.id === k;
    })[0] || null;
  }

  function commitReturn(o) {
    var sh = currentShift();
    if (!sh) throw new Error('no-shift');
    var sale = findSale(o.saleNo);
    if (!sale) throw new Error('no-sale');
    var rf = computeRefund(sale, o.qtys, S.settings.taxRate);
    if (!rf.lines.length) throw new Error('nothing');
    var no = nextNo('ret');
    var ret = {
      id: uid('r'), no: no, ts: new Date().toISOString(), shiftId: sh.id,
      saleId: sale.id, saleNo: sale.no,
      lines: rf.lines, total: rf.total, tax: rf.tax, netSales: rf.netSales,
      method: o.method === 'card' ? 'card' : 'cash',
      reason: o.reason || ''
    };
    rf.lines.forEach(function (l) {
      sale.returned[l.i] = (sale.returned[l.i] || 0) + l.qty;
      var p = findProduct(l.pid);
      if (p) p.stock = Math.round(((p.stock || 0) + l.qty) * 1000) / 1000;
    });
    sale.refunded = (sale.refunded || 0) + rf.total;
    S.returns.push(ret);
    save();
    return ret;
  }

  function productReturnedQty(sale, i) { return (sale.returned && sale.returned[i]) || 0; }

  function saveProduct(p) {
    var cur = p.id ? findProduct(p.id) : null;
    if (cur) {
      Object.keys(p).forEach(function (k) { cur[k] = p[k]; });
    } else {
      p.id = uid('p');
      if (!p.stock) p.stock = 0;
      S.products.push(p);
    }
    save();
    return p;
  }
  function deleteProduct(id) {
    var used = S.sales.some(function (s) { return s.lines.some(function (l) { return l.pid === id; }); });
    if (used) { var p = findProduct(id); if (p) p.archived = true; save(); return 'archived'; }
    S.products = S.products.filter(function (p) { return p.id !== id; });
    save();
    return 'deleted';
  }
  function adjustStock(id, delta) {
    var p = findProduct(id);
    if (!p) throw new Error('no-product');
    p.stock = Math.round(((p.stock || 0) + delta) * 1000) / 1000;
    save();
    return p;
  }

  function dayTotals(day) {
    var d = day || dayKey();
    var t = {
      day: d, salesCount: 0, salesTotal: 0, discounts: 0, tax: 0, netSales: 0,
      cash: 0, card: 0, returnsCount: 0, returnsTotal: 0, cashRefunds: 0, cardRefunds: 0,
      items: 0, byProduct: {}, shifts: 0
    };
    S.sales.forEach(function (s) {
      if (dayKey(s.ts) !== d) return;
      t.salesCount++; t.salesTotal += s.total; t.discounts += s.discounts || 0;
      t.tax += s.tax || 0; t.netSales += s.netSales || 0;
      t.cash += s.payCash || 0; t.card += s.payCard || 0;
      s.lines.forEach(function (l) {
        t.items += l.qty;
        var k = l.name;
        if (!t.byProduct[k]) t.byProduct[k] = { name: k, qty: 0, amount: 0 };
        t.byProduct[k].qty += l.qty;
        t.byProduct[k].amount += l.final;
      });
    });
    S.returns.forEach(function (r) {
      if (dayKey(r.ts) !== d) return;
      t.returnsCount++; t.returnsTotal += r.total;
      if (r.method === 'cash') t.cashRefunds += r.total; else t.cardRefunds += r.total;
    });
    t.shifts = S.shifts.filter(function (s) { return dayKey(s.openedAt) === d; }).length;
    return t;
  }

  function salesOfDay(day) {
    var d = day || dayKey();
    return S.sales.filter(function (s) { return dayKey(s.ts) === d; })
      .sort(function (a, b) { return b.ts.localeCompare(a.ts); });
  }

  function demoSeed() {
    var names = [
      ['أرز مصري ١ كجم', '6221031001015', 3200, 2600, 40, 'بقالة'],
      ['سكر ١ كجم', '6221031001022', 3500, 2900, 32, 'بقالة'],
      ['زيت عافية ٧٠٠ مل', '6221031001039', 7800, 6500, 18, 'بقالة'],
      ['شاي العروسة ٢٥٠ جم', '6221031001046', 4400, 3700, 24, 'مشروبات'],
      ['نسكافيه ٢٠٠ جم', '6221031001053', 13500, 11800, 12, 'مشروبات'],
      ['مياه معدنية ١.٥ لتر', '6221031001060', 700, 500, 60, 'مشروبات'],
      ['بيبسي ١ لتر', '6221031001077', 1800, 1400, 48, 'مشروبات'],
      ['عصير جهينة برتقال ١ لتر', '6221031001084', 2200, 1750, 30, 'مشروبات'],
      ['جبنة بيضاء ٥٠٠ جم', '6221031001091', 6500, 5400, 14, 'ألبان'],
      ['لبن جهينة ١ لتر', '6221031001107', 3100, 2500, 22, 'ألبان'],
      ['زبادي ١٠٥ جم', '6221031001114', 900, 650, 36, 'ألبان'],
      ['بيض ٣٠ بيضة', '6221031001121', 14500, 12800, 10, 'ألبان'],
      ['مكرونة ٤٠٠ جم', '6221031001138', 1600, 1200, 45, 'بقالة'],
      ['صلصة طماطم ٣٢٠ جم', '6221031001145', 2400, 1900, 26, 'بقالة'],
      ['دقيق ١ كجم', '6221031001152', 2800, 2200, 28, 'بقالة'],
      ['مسحوق غسيل ٢.٥ كجم', '6221031001169', 22000, 19000, 8, 'منظفات'],
      ['صابون سائل ١ لتر', '6221031001176', 5400, 4500, 16, 'منظفات'],
      ['مناديل ورق ٢٠٠', '6221031001183', 2600, 2100, 20, 'منظفات'],
      ['شيبسي كبير', '6221031001190', 1000, 750, 55, 'سناكس'],
      ['بسكويت شاي', '6221031001206', 1200, 900, 42, 'سناكس'],
      ['شوكولاتة جالاكسي', '6221031001213', 3500, 2800, 25, 'سناكس'],
      ['سجائر مارلبورو', '6221031001220', 7500, 7100, 30, 'أخرى'],
      ['بطارية AA', '6221031001237', 1500, 1000, 12, 'أخرى'],
      ['كيس بلاستيك', '6221031001244', 100, 50, 200, 'أخرى']
    ];
    S.products = names.map(function (n, i) {
      return {
        id: 'p-demo-' + (i + 1), name: n[0], barcode: n[1], price: n[2], cost: n[3],
        stock: n[4], category: n[5], taxable: true, unit: 'قطعة'
      };
    });
    S.settings.shop = 'سوبر ماركت النور';
    S.settings.phone = '0100 000 0000';
    S.settings.address = 'شارع الجمهورية، القاهرة';
    S.settings.vatNo = '';
    S.settings.cashier = 'محمد';
    save();
  }

  return {
    toP: toP, fmt: fmt, fmtQty: fmtQty, clamp: clamp,
    computeSale: computeSale, computeRefund: computeRefund, allocate: allocate,
    dayKey: dayKey, stamp: stamp, clock: clock,
    isSetup: isSetup, setup: setup, unlock: unlock, lock: lock, isUnlocked: isUnlocked,
    lockoutLeft: lockoutLeft, state: state, on: on, save: save, saveNow: function () { dirty = true; return flushNow(); },
    changePin: changePin, wipe: wipe, exportBackup: exportBackup, importBackup: importBackup,
    hasCrypto: hasCrypto,
    findProduct: findProduct, findProductByBarcode: findProductByBarcode, saveProduct: saveProduct,
    deleteProduct: deleteProduct, adjustStock: adjustStock,
    openShift: openShift, currentShift: currentShift, closeShift: closeShift, shiftTotals: shiftTotals,
    cartTotals: cartTotals, commitSale: commitSale, commitReturn: commitReturn, findSale: findSale,
    dayTotals: dayTotals, salesOfDay: salesOfDay, demoSeed: demoSeed,
    productReturnedQty: productReturnedQty,
    _storeKey: storeKey, DEMO: DEMO
  };
});
