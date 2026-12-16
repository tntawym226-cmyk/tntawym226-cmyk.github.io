/* ============================================================
   دفتر — محرّك المحاسبة (قيود مزدوجة حقيقية) + فهم الجملة المصرية
   مفيش أي اعتماد على حاجة برّه الملف ده.
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------- 1) شجرة الحسابات ---------- */
  // type: asset | liability | equity | revenue | expense
  // normal: اتجاه الزيادة الطبيعي للحساب (debit = مدين، credit = دائن)
  var ACCOUNTS = [
    // الأصول
    { code: '1000', name: 'كاش',                  type: 'asset',     normal: 'debit',  role: 'cash' },
    { code: '1010', name: 'بنك',                  type: 'asset',     normal: 'debit',  role: 'bank' },
    { code: '1020', name: 'عهد موظفين',           type: 'asset',     normal: 'debit',  role: 'custody' },
    { code: '1030', name: 'سلف موظفين',           type: 'asset',     normal: 'debit',  role: 'emp_loan' },
    { code: '1100', name: 'عملاء',                type: 'asset',     normal: 'debit',  role: 'receivable' },
    { code: '1110', name: 'مخزون',                type: 'asset',     normal: 'debit',  role: 'inventory' },
    { code: '1120', name: 'مصروفات مدفوعة مقدماً', type: 'asset',    normal: 'debit',  role: 'prepaid' },
    { code: '1130', name: 'شيكات برسم التحصيل',    type: 'asset',     normal: 'debit',  role: 'chq_in' },
    { code: '1200', name: 'أصول ثابتة',           type: 'asset',     normal: 'debit',  role: 'fixed' },
    { code: '1210', name: 'مجمع إهلاك',           type: 'asset',     normal: 'credit', role: 'acc_dep' },
    // الالتزامات
    { code: '2000', name: 'موردين',               type: 'liability', normal: 'credit', role: 'payable' },
    { code: '2010', name: 'دائنون متنوعون',       type: 'liability', normal: 'credit', role: 'other_payable' },
    { code: '2040', name: 'شيكات صادرة',          type: 'liability', normal: 'credit', role: 'chq_out' },
    { code: '2100', name: 'قروض',                 type: 'liability', normal: 'credit', role: 'loan' },
    { code: '2200', name: 'ضريبة قيمة مضافة مبيعات', type: 'liability', normal: 'credit', role: 'vat' },
    { code: '2210', name: 'ضريبة قيمة مضافة مشتريات', type: 'liability', normal: 'debit', role: 'vat_in' },
    { code: '2220', name: 'مرتبات مستحقة',        type: 'liability', normal: 'credit', role: 'sal_accrued' },
    { code: '2230', name: 'تأمينات مستحقة',       type: 'liability', normal: 'credit', role: 'ins_accrued' },
    // حقوق الملكية
    { code: '3000', name: 'رأس المال',            type: 'equity',    normal: 'credit', role: 'capital' },
    { code: '3010', name: 'مسحوبات المالك',       type: 'equity',    normal: 'debit',  role: 'drawings' },
    { code: '3020', name: 'أرباح محتجزة',         type: 'equity',    normal: 'credit', role: 'retained' },
    { code: '3030', name: 'أرصدة افتتاحية',       type: 'equity',    normal: 'credit', role: 'opening' },
    // الإيرادات
    { code: '4000', name: 'مبيعات',               type: 'revenue',   normal: 'credit', role: 'revenue' },
    { code: '4010', name: 'مردودات مبيعات',       type: 'revenue',   normal: 'debit',  role: 'sales_return' },
    { code: '4020', name: 'خصم مسموح به',         type: 'revenue',   normal: 'debit',  role: 'discount' },
    { code: '4030', name: 'إيرادات أخرى',         type: 'revenue',   normal: 'credit', role: 'other_income' },
    // التكاليف والمصروفات
    { code: '5000', name: 'تكلفة مبيعات',         type: 'expense',   normal: 'debit',  role: 'cogs' },
    { code: '5010', name: 'مشتريات',              type: 'expense',   normal: 'debit',  role: 'purchases' },
    { code: '5020', name: 'مردودات مشتريات',      type: 'expense',   normal: 'credit', role: 'purch_return' },
    { code: '5030', name: 'خصم مكتسب',            type: 'expense',   normal: 'credit', role: 'disc_received' },
    { code: '5100', name: 'إيجار',                type: 'expense',   normal: 'debit',  role: 'exp_rent' },
    { code: '5110', name: 'كهرباء ومياه',         type: 'expense',   normal: 'debit',  role: 'exp_utilities' },
    { code: '5120', name: 'مرتبات',               type: 'expense',   normal: 'debit',  role: 'exp_salaries' },
    { code: '5130', name: 'تأمينات',              type: 'expense',   normal: 'debit',  role: 'exp_insurance' },
    { code: '5140', name: 'بنزين',                type: 'expense',   normal: 'debit',  role: 'exp_fuel' },
    { code: '5150', name: 'نقل وشحن',             type: 'expense',   normal: 'debit',  role: 'exp_transport' },
    { code: '5160', name: 'صيانة وإصلاحات',       type: 'expense',   normal: 'debit',  role: 'exp_maint' },
    { code: '5170', name: 'إعلانات',              type: 'expense',   normal: 'debit',  role: 'exp_ads' },
    { code: '5180', name: 'إنترنت وتليفون',       type: 'expense',   normal: 'debit',  role: 'exp_phone' },
    { code: '5190', name: 'أدوات مكتبية',         type: 'expense',   normal: 'debit',  role: 'exp_office' },
    { code: '5200', name: 'ضيافة',                type: 'expense',   normal: 'debit',  role: 'exp_hospitality' },
    { code: '5210', name: 'مصروفات بنكية',        type: 'expense',   normal: 'debit',  role: 'exp_bank' },
    { code: '5220', name: 'إهلاك',                type: 'expense',   normal: 'debit',  role: 'exp_dep' },
    { code: '5230', name: 'نظافة',                type: 'expense',   normal: 'debit',  role: 'exp_clean' },
    { code: '5240', name: 'حراسة',                type: 'expense',   normal: 'debit',  role: 'exp_guard' },
    { code: '5250', name: 'بوفيه',                type: 'expense',   normal: 'debit',  role: 'exp_buffet' },
    { code: '5260', name: 'عمولات',               type: 'expense',   normal: 'debit',  role: 'exp_commission' },
    { code: '5270', name: 'ضرايب ورسوم',          type: 'expense',   normal: 'debit',  role: 'exp_tax' },
    { code: '5290', name: 'مصروفات أخرى',         type: 'expense',   normal: 'debit',  role: 'exp_other' }
  ];
  var BY_ROLE = {}, BY_CODE = {}, BY_NAME = {};
  function indexAccounts() {
    BY_ROLE = {}; BY_CODE = {}; BY_NAME = {};
    ACCOUNTS.forEach(function (a) {
      BY_ROLE[a.role] = a; BY_CODE[a.code] = a; BY_NAME[norm(a.name)] = a;
    });
  }
  function acc(role) { return BY_ROLE[role]; }
  indexAccounts();

  // إضافة حساب جديد وقت الاستخدام (بيتخزن في المتصفح)
  function addAccount(name, type, code) {
    var clean = String(name || '').trim();
    if (!clean) return null;
    var existing = BY_NAME[norm(clean)];
    if (existing) return existing;                       // مفيش تكرار بالاسم
    var t = ['asset', 'liability', 'equity', 'revenue', 'expense'].indexOf(type) >= 0 ? type : 'expense';
    var normal = (t === 'asset' || t === 'expense') ? 'debit' : 'credit';
    var role = 'custom_' + norm(clean).replace(/\s+/g, '_');
    var c = code || ('9' + String(1000 + ACCOUNTS.length));
    var a = { code: c, name: clean, type: t, normal: normal, role: role, custom: true };
    ACCOUNTS.push(a);
    indexAccounts();
    return a;
  }

  /* ---------- 2) تطبيع النص ---------- */
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function norm(s) {
    if (!s) return '';
    s = String(s);
    // أرقام عربية-هندية وفارسية
    s = s.replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); })
         .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 1776); });
    // تشكيل وعلامات
    s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    // توحيد الحروف
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    // علامات ترقيم لاتينية/عربية → مسافة مع حفظ الفواصل كحدود
    s = s.replace(/[٫]/g, '،');
    s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
    s = s.replace(/,/g, '،');
    s = s.replace(/(\d)\.(\d)/g, '$1\u0001$2');
    s = s.replace(/\./g, '،');
    s = s.replace(/\u0001/g, '.');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }
  // هل الرقم ده شهر/يوم/سنة في الجملة؟ (بيفرق مع الموديل)
  function isPeriodNumber(text, value) {
    var t = norm(text || '');
    var v = Number(value);
    if (!v) return false;
    var re = /(?:شهر|الشهر|يوم|اليوم|سنه|السنه|سنة|السنة)\s+(\d{1,2})(?!\d)/g;
    var m;
    while ((m = re.exec(t)) !== null) { if (parseFloat(m[1]) === v) return true; }
    return false;
  }

  function dePunct(s) { return s.replace(/[؟?!…:;"'«»()\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ---------- 3) الأرقام: أرقام وحروف ---------- */
  var ONES = {
    'صفر': 0, 'زيرو': 0, 'واحد': 1, 'واحده': 1, 'اتنين': 2, 'اثنين': 2, 'تنين': 2, 'تلاته': 3, 'ثلاثه': 3,
    'اربعه': 4, 'أربعة': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تسعه': 9, 'عشره': 10,
    'حداشر': 11, 'احداشر': 11, 'اتناشر': 12, 'اثناشر': 12, 'تلتاشر': 13, 'تلاتاشر': 13, 'اربعتاشر': 14,
    'خمستاشر': 15, 'ستاشر': 16, 'سبعتاشر': 17, 'تمنتاشر': 18, 'تسعتاشر': 19, 'عشرين': 20,
    'تلاتين': 30, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'سبعين': 70, 'تمانين': 80, 'تسعين': 90,
    'ميه': 100, 'ميت': 100, 'مايه': 100, 'ميتين': 200, 'ميتان': 200, 'تلتميه': 300, 'تلتميت': 300,
    'ربعميه': 400, 'ربعميت': 400, 'خمسميه': 500, 'خمسميت': 500, 'ستميه': 600, 'ستميت': 600,
    'سبعميه': 700, 'سبعميت': 700, 'تمنميه': 800, 'تمنميت': 800, 'تسعميه': 900, 'تسعميت': 900,
    'الف': 1000, 'ألف': 1000, 'الاف': 1000, 'آلاف': 1000, 'ألاف': 1000, 'بألف': 1000,
    'الفين': 2000, 'ألفين': 2000, 'مليون': 1000000, 'مليونين': 2000000
  };
  var FRACTIONS = { 'نص': 0.5, 'نصف': 0.5, 'ربع': 0.25, 'تلت': 0.3333, 'ثلث': 0.3333 };

  function wordsToNumber(tokens) {
    // tokens: array of normalized words. Returns number or null.
    var total = 0, current = 0, seen = false, frac = 0;
    for (var i = 0; i < tokens.length; i++) {
      var w = tokens[i];
      if (w === 'و' || w === '') continue;
      if (FRACTIONS[w] != null && !seen) { frac = FRACTIONS[w]; seen = true; continue; }
      if (ONES[w] != null) {
        var v = ONES[w];
        if (v === 1000 || v === 1000000 || w.indexOf('الفين') === 0 || w === 'مليونين') {
          var mult = (w === 'الفين' || w === 'مليونين') ? v : v;
          if (current === 0) current = 1;
          if (w === 'الفين') { total += 2000; current = 0; }
          else if (w === 'مليونين') { total += 2000000; current = 0; }
          else { total += current * v; current = 0; }
          seen = true;
        } else if (v >= 100) {
          current += v; seen = true;
        } else {
          current += v; seen = true;
        }
      } else if (w === 'ونص' || w === 'ونصف') {
        frac = 0.5;
      } else {
        return null;
      }
    }
    if (!seen && !frac) return null;
    var n = total + current + frac;
    return n;
  }

  function findAmount(text) {
    var t = ' ' + text + ' ';
    // أ) أرقام مكتوبة — لو فيه أكتر من رقم، نختار اللي قبله «بـ» أو اللي بعده «جنيه»
    var re = /(^|[^\d])(\d{1,3}(?:[ ,]\d{3})+(?!\d)|\d+)(?:\.(\d{1,2}))?(?:\s*(جنيه|جنية|الف|ألف|آلاف|الاف|ك|مليون|k)(?![\u0600-\u06FF\w]))?/g;
    var best = null, m;
    while ((m = re.exec(t)) !== null) {
      var raw = m[2].replace(/[ ,]/g, '');
      var num = parseFloat(raw + (m[3] ? '.' + m[3] : ''));
      var suf = (m[4] || '').trim();
      if (suf === 'الف' || suf === 'ألف' || suf === 'آلاف' || suf === 'الاف' || suf === 'ك' || suf === 'k') num *= 1000;
      if (suf === 'مليون') num *= 1000000;
      if (isNaN(num)) { if (re.lastIndex === m.index) re.lastIndex++; continue; }
      var before = t.slice(Math.max(0, m.index + m[1].length - 8), m.index + m[1].length);
      // «شهر 11» أو «فاتورة شهر 10» — الرقم ده شهر، مش مبلغ
      var pre = t.slice(Math.max(0, m.index + m[1].length - 14), m.index + m[1].length);
      if (/(?:شهر|الشهر|يوم|اليوم|سنه|السنه|سنة|السنة)\s*$/.test(pre) && num <= 31 && !suf) {
        if (re.lastIndex === m.index) re.lastIndex++;
        continue;
      }
      var after = t.slice(m.index + m[0].length, m.index + m[0].length + 12);
      if (num <= 31 && !suf && /^\s*(?:شهور|شهر|يوم|ايام|سنين|سنه)/.test(after)) {
        if (re.lastIndex === m.index) re.lastIndex++;
        continue;
      }
      var score = 0;
      if (/(^|\s)(ب|بقيمه|بسعر|بمبلغ|بـ)\s*$/.test(before)) score += 3;
      if (suf) score += 2;
      if (!best || score > best.score) {
        best = { value: num, index: m.index, raw: m[0].trim(), score: score };
      }
      if (re.lastIndex === m.index) re.lastIndex++;
    }
    if (best) return best;
    // ب) حروف
    var words = dePunct(text).split(' ');
    for (var i = 0; i < words.length; i++) {
      for (var j = Math.min(i + 6, words.length); j > i; j--) {
        var slice = words.slice(i, j);
        // نظّف الواو الملتصقة (وخمسميه)
        var cleaned = slice.map(function (w) {
          if (ONES[w] != null || FRACTIONS[w] != null) return w;
          var t = w;
          if (t.length > 2 && (t[0] === 'و' || t[0] === 'ب') && (ONES[t.slice(1)] != null || FRACTIONS[t.slice(1)] != null)) t = t.slice(1);
          return t;
        });
        var val = wordsToNumber(cleaned);
        if (val != null && val > 0) return { value: val, index: i, raw: slice.join(' ') };
      }
    }
    return null;
  }

  /* ---------- 4) كلمات المعنى ---------- */
  var KW = {
    purchase: ['اشتريت', 'اشتري', 'شريت', 'اشترينا', 'شترينا', 'جبت بضاعه', 'بضاعه', 'مشتريات', 'شراء', 'وارد بضاعه'],
    sale: ['بعت', 'بعتنا', 'بيعنا', 'مبيعات', 'اتبيع', 'كاشير', 'ايراد', 'دخل', 'بيعه', 'بيعة', 'بيع'],
    pay: ['دفعت', 'صرفت', 'دفعنا', 'صرفنا', 'اتدفع', 'مدفوع'],
    collect: ['حصلت', 'استلمت', 'قبضت', 'خدت من', 'وصلني', 'تحصيل', 'اتحصل', 'رجعلي', 'رجع لي', 'رد لي', 'رجعوا لي',
      'حصلنا', 'قبضنا', 'استلمنا', 'دفعلي', 'سددلي'],
    settle: ['سددت', 'سداد', 'سددنا', 'دفعت ل', 'دفعتل', 'قفلت حساب'],
    capital: ['راس المال', 'راس مال', 'حطيت في الشركه', 'بدات', 'افتتحت', 'بدايه المشروع', 'حطيت', 'حطينا'],
    draw: ['سحبت', 'خدت لنفسي', 'مصروفي', 'سحب شخصي', 'سحبت لنفسي', 'خدت من الشركه', 'مسحوبات', 'سحبنا'],
    loanIn: ['قرض', 'استلفت', 'سلفه', 'اخدت تمويل', 'تمويل'],
    stock: ['عندي بضاعه', 'بضاعه اخر المده', 'بضاعه في المخزن', 'جرد', 'بضاعه المخزن', 'باقي بضاعه', 'المخزون', 'مخزون'],
    loanPay: ['قسط', 'سددت قرض', 'سداد قرض', 'سددت القرض'],
    transfer: ['حولت', 'حولنا', 'تحويل', 'نقلت من الكاش', 'وديت', 'ودعنا'],
    empLoan: ['سلفه لموظف', 'سلفة لموظف', 'سلفه لعامل', 'سلفت', 'سلفه ل', 'سلفة ل', 'سلفنا', 'سلفه عامل', 'سلفة عامل', 'سلفه موظف'],
    prepaid: ['عربون', 'مقدم', 'دفعه مقدمه', 'دفعة مقدمة'],
    salesReturn: ['رجعت بضاعه', 'رجعت بضاعة', 'مردودات بيع', 'مردود بيع', 'رجعت البضاعه'],
    purchReturn: ['رجعت للمورد', 'مردودات شراء', 'مردود شراء']
  };
  var EXP_CATS = [
    { role: 'exp_rent',      words: ['ايجار', 'اجار', 'ايجار المحل', 'ايجار المخزن', 'ايجار المكان'] },
    { role: 'exp_utilities', words: ['كهربا', 'كهرباء', 'مياه', 'ميه', 'غاز', 'فاتوره', 'فاتورة'] },
    { role: 'exp_phone',     words: ['انترنت', 'نت', 'تليفون', 'موبايل', 'خط ارضي', 'باقه'] },
    { role: 'exp_salaries',  words: ['مرتب', 'مرتبات', 'رواتب', 'اجر', 'اجور', 'عمال', 'عامل', 'موظف', 'موظفين'] },
    { role: 'exp_fuel',      words: ['بنزين', 'سولار', 'ديزل', 'وقود', 'غاز عربيه'] },
    { role: 'exp_transport', words: ['نقل', 'شحن', 'توصيل', 'مواصلات', 'تاكسي', 'اوبر', 'كريم', 'سواق'] },
    { role: 'exp_maint',     words: ['صيانه', 'تصليح', 'قطع غيار', 'اصلاح'] },
    { role: 'exp_bank',      words: ['فوايد', 'فايده', 'مصاريف بنك', 'مصاريف البنك', 'مصاريف تحويل'] },
    { role: 'exp_commission', words: ['عموله', 'عمولة', 'كوميشن', 'سمسار', 'سمسره'] },
    { role: 'exp_ads',       words: ['اعلان', 'اعلانات', 'دعايه', 'دعاية', 'تسويق', 'بوست'] },
    { role: 'exp_office',    words: ['ورق', 'ادوات مكتبيه', 'اقلام', 'حبر', 'دباسه'] },
    { role: 'exp_hospitality', words: ['شاي', 'قهوه', 'ضيافه', 'عصير'] },
    { role: 'exp_tax',       words: ['ضريبه', 'ضرايب', 'رسوم', 'دمغه', 'تامينات', 'تامين'] },
    { role: 'exp_other',     words: ['مصاريف متنوعه', 'حاجات', 'متنوعه', 'مصاريف'] }
  ];
  var CASH_W = ['كاش', 'نقدي', 'نقدا', 'في ايدي', 'من الدرج', 'كاشه', 'كاشي'];
  var BANK_W = ['بنك', 'البنك', 'فيزا', 'تحويل بنكي', 'انستاباي', 'انستا باي', 'محفظه', 'فودافون كاش', 'ماستر', 'كريدت'];
  var CREDIT_W = ['علي الحساب', 'على الحساب', 'علي حساب', 'اجل', 'بالاجل', 'لسه مدفعتش', 'مدفعتش', 'دين', 'علي المورد', 'بالتقسيط', 'علي الحساب'];
  var STOP_W = ['كاش', 'نقدي', 'جنيه', 'جنية', 'بـ', 'ب', 'في', 'علي', 'على', 'النهارده', 'النهارده', 'امبارح', 'امس', 'من', 'ل', 'و', 'مع', 'بسعر', 'بقيمه', 'بمبلغ', 'علي الحساب', 'اجل', 'دلوقتي', 'الشهر', 'ده'];

  var ASSET_W = ['مكنه', 'ماكينه', 'معدات', 'جهاز', 'اثاث', 'كمبيوتر', 'لابتوب', 'لاب توب', 'عربيه',
    'موتوسيكل', 'تليفون', 'تلاجه', 'فرن', 'دولاب', 'رفوف', 'كاميرا', 'طابعه', 'كاشير', 'تكييف',
    'تلفزيون', 'شاشه', 'مولد', 'سيرفر', 'راوتر', 'مكتب', 'كراسي', 'كرسي', 'كنبه', 'ميكروويف',
    'مكواه', 'غلايه', 'ميزان', 'فريزر', 'ديب فريزر', 'دراجه', 'سكوتر', 'ماكينه تصوير', 'كمبروسر',
    'فرن كهربا', 'سخان', 'مضخه', 'طلمبه', 'تليفزيون', 'شاشه عرض', 'مكنه تصوير', 'رف', 'سرير',
    'انتيكه', 'فترينه', 'ثلاجه عرض', 'مكيف', 'مروحه', 'دفايه', 'منشار', 'حفار', 'تراكتور', 'توك توك'];

  // مفتاح مطابقة واسع: تطبيع الحروف + شيل ال/و/ل/ب + توحيد ث/ت و ة/ه و ى/ي والهمزات
  function assetKey(w) {
    var x = norm(w || '');
    x = x.replace(/ث/g, 'ت').replace(/ذ/g, 'د');
    x = stripAffixes(x);
    return x;
  }
  var ASSET_KEYS = null;
  function assetKeys() {
    if (!ASSET_KEYS) {
      ASSET_KEYS = ASSET_W.map(function (w) { return w.split(' ').map(assetKey).join(' '); });
    }
    return ASSET_KEYS;
  }
  function isAssetBuy(text) {
    var t = norm(text || '');
    if (!t) return null;
    var toks = t.split(' ').filter(Boolean).map(assetKey);
    var joined = ' ' + toks.join(' ') + ' ';
    var keys = assetKeys();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] && joined.indexOf(' ' + keys[i] + ' ') >= 0) return ASSET_W[i];
    }
    return null;
  }

  function isReturnText(t) {
    if (/رجعلي|رجع لي|رجعوا لي|رد لي/.test(t)) return false;
    return /(رجعت|رجع|مرتجع|مردود|مردودات)/.test(t) && /(بضاعه|بضاعة|مشتريات|مبيعات|صنف|اصناف)/.test(t);
  }
  function hasAny(text, list) {
    for (var i = 0; i < list.length; i++) if (text.indexOf(list[i]) >= 0) return list[i];
    return null;
  }
  // تطبيع الكلمة: نشيل «و/ل/ب/ال/وال/بال/لل» من أولها عشان «للعمال» = «عمال»
  function stripAffixes(w) {
    var pre = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ل', 'ب'];
    var changed = true, guard = 0;
    while (changed && guard < 4) {
      changed = false; guard++;
      for (var i = 0; i < pre.length; i++) {
        var p = pre[i];
        if (w.length > p.length + 1 && w.indexOf(p) === 0) { w = w.slice(p.length); changed = true; break; }
      }
    }
    return w;
  }
  function hasWord(text, list) {
    var toks = String(text || '').split(/\s+/).filter(Boolean).map(stripAffixes);
    if (!toks.length) return null;
    var joined = ' ' + toks.join(' ') + ' ';
    for (var i = 0; i < list.length; i++) {
      var parts = String(list[i]).split(/\s+/).map(stripAffixes);
      if (parts.length === 1) {
        if (toks.indexOf(parts[0]) >= 0) return list[i];
      } else if (joined.indexOf(' ' + parts.join(' ') + ' ') >= 0) {
        return list[i];
      }
    }
    return null;
  }

  function expRole(text) {
    for (var i = 0; i < EXP_CATS.length; i++) {
      if (hasWord(text, EXP_CATS[i].words) || hasAny(text, EXP_CATS[i].words.filter(function (w) { return w.length > 6; }))) {
        var r = EXP_CATS[i].role;
        var a = BY_ROLE[r];
        if (a && a.off) continue;
        return r;
      }
    }
    return null;
  }

  /* ---------- 5) استخراج الأسماء ---------- */
  var NAME_STOP = ['كاش', 'نقدي', 'جنيه', 'جنية', 'في', 'النهارده', 'النهاردة', 'امبارح', 'امس',
    'بسعر', 'بقيمه', 'بمبلغ', 'الحساب', 'حساب', 'اجل', 'دلوقتي', 'الشهر', 'ده', 'اللي', 'يوم',
    'عند', 'من', 'ل', 'و', 'مع', 'بس', 'عشان', 'الشركه', 'المحل', 'المخزن', 'البيت', 'كمان',
    'ب', 'بـ', 'ج', 'جنيه', 'ك', 'كاش', 'او', 'أو', 'بعد', 'قبل',
    'خصم', 'ضريبه', 'ضريبة', 'قيمه', 'مضافه', 'من اصل', 'اصل', 'عليه', 'ليا'];
  var EXP_EXACT = {}, KW_EXACT = {}, MONEY_EXACT = {};
  EXP_CATS.forEach(function (c) { c.words.forEach(function (w) { EXP_EXACT[w] = 1; }); });
  ['purchase', 'sale', 'pay', 'collect', 'settle', 'capital', 'draw', 'loanIn', 'loanPay', 'transfer']
    .forEach(function (k) { KW[k].forEach(function (w) { if (w.indexOf(' ') < 0) KW_EXACT[w] = 1; }); });
  CASH_W.concat(BANK_W, CREDIT_W).forEach(function (w) { if (w.indexOf(' ') < 0) MONEY_EXACT[w] = 1; });
  ['علي', 'على', 'في', 'من', 'ل', 'الي', 'حساب', 'الحساب', 'دين', 'ال'].forEach(function (x) { delete MONEY_EXACT[x]; });

  var PARTY_STOP_VERBS = ['دفع', 'دفعت', 'دفعنا', 'حصلت', 'حصلنا', 'استلمت', 'سددت', 'قبضت', 'وديت', 'ديت', 'خدت',
    'بعت', 'بعنا', 'اشتريت', 'شريت', 'جبت', 'حولت', 'صرفت', 'حطيت', 'رجع', 'رجعت', 'رجعلي', 'وخصم', 'خصم'];
  function isNameWord(w) {
    if (!w) return false;
    if (PARTY_STOP_VERBS.indexOf(w) >= 0) return false;
    if (/\d/.test(w)) return false;
    if (ONES[w] != null || FRACTIONS[w] != null) return false;
    if (MONEY_EXACT[w]) return false;
    if (NAME_STOP.indexOf(w) >= 0) return false;
    if (KW_EXACT[w] || EXP_EXACT[w]) return false;
    if (w[0] === 'و' && (NAME_STOP.indexOf(w.slice(1)) >= 0 || KW_EXACT[w.slice(1)])) return false;
    return true;
  }
  function stripLam(w) {
    var r = w.slice(1);
    while (r[0] === 'ل' && r.length > 2) r = r.slice(1);
    if (r.slice(0, 2) === 'ال') r = r.slice(2);
    return r;
  }
  // كلمات بتقطع اسم الطرف: أفعال وأدوات ربط وأي كلام محاسبي
  var PARTY_CUT = ['بس', 'ثم', 'كمان', 'عشان', 'علشان', 'لسه', 'لسة', 'مدفعتش', 'مدفوع',
    'الحساب', 'حساب', 'في', 'من', 'الي', 'عند', 'مع', 'ضريبه', 'ضريبة', 'خصم', 'وخصم', 'ايجار',
    'دفعت', 'دفعنا', 'اديت', 'اديته', 'اديتها', 'واديت', 'واديته', 'واديتها', 'بعت', 'بعتنا',
    'اشتريت', 'شريت', 'جبت', 'حصلت', 'استلمت', 'سددت', 'حولت', 'سحبت', 'اخدت', 'خدت', 'صرفت',
    'جاب', 'رجع', 'حطيت', 'استلفت', 'وقبضت', 'وسددت', 'ودفعت', 'وحولت'];
  var PARTY_VERB = {};
  PARTY_CUT.forEach(function (w) { PARTY_VERB[w] = 1; });

  function cleanParty(name) {
    if (!name) return null;
    var toks = String(name).replace(/[.,،؛:!؟?"'«»()]/g, ' ').split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i];
      if (PARTY_VERB[w]) break;
      if (i > 0 && w[0] === 'و' && PARTY_VERB[w.slice(1)]) break;      // «واديته» / «ودفعت»
      if (/خصم|ضريب/.test(w)) break;
      out.push(w);
      if (out.length >= 3) break;
    }
    var s2 = out.join(' ').trim();
    if (!s2) return null;
    return s2;
  }

  function extractParty(text, orig) {
    var toks = dePunct(text).split(' ').filter(Boolean);
    var otoks = dePunct(String(orig == null ? text : orig)).split(' ').filter(Boolean);
    var same = otoks.length === toks.length;
    function disp(i, fallback) { return (same && otoks[i]) ? otoks[i] : fallback; }
    for (var q = 0; q < toks.length - 1; q++) {
      if (toks[q] === 'اسمه' || toks[q] === 'اسمها' || toks[q] === 'باسم') {
        var nm = [];
        for (var q2 = q + 1; q2 < toks.length && nm.length < 3; q2++) {
          if (!isNameWord(toks[q2])) break;
          nm.push(disp(q2, toks[q2]));
        }
        if (nm.length) return nm.join(' ');
      }
    }
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i], startAt = -1;
      if (w === 'من' || w === 'عند' || w === 'الي' || w === 'ل') startAt = i + 1;
      else if (w === 'علي' || w === 'على') { if (toks[i + 1] === 'حساب') startAt = i + 2; else continue; }
      else if (w.length > 2 && w[0] === 'ل') {
        if (ASSET_W.indexOf(w) >= 0 || EXP_EXACT[w] || KW_EXACT[w] || ONES[w] != null) continue;
        var rest = stripLam(w);
        if (!isNameWord(rest)) continue;
        var name1 = stripLam(disp(i, w));
        for (var k = i + 1; k < toks.length && k <= i + 2; k++) {
          if (!isNameWord(toks[k])) break;
          name1 += ' ' + disp(k, toks[k]);
        }
        return name1;
      }
      if (startAt < 0) continue;
      var out = [];
      for (var j = startAt; j < toks.length && out.length < 3; j++) {
        if (!isNameWord(toks[j])) break;
        out.push(disp(j, toks[j]));
      }
      var name = out.join(' ').trim();
      if (name.length >= 2) return name;
    }
    return null;
  }

  /* ---------- 6) تقسيم الجملة الواحدة لأكتر من قيد ---------- */
  var REVENUE_W = ['ايراد', 'ايرادات', 'دخل', 'وارد ايراد'];
  var VERBS = ['دفعت', 'اشتريت', 'شريت', 'بعت', 'جبت', 'حصلت', 'استلمت', 'سددت', 'حولت', 'سحبت', 'اخدت', 'خدت', 'صرفت',
    'حطيت', 'وديت', 'رجعت', 'سلفت', 'قبضت', 'واخد', 'ضفت'];
  function splitClauses(text) {
    var t = norm(text);
    // فاصل صريح
    var parts = t.split(/[،؛\n]+|\s+ثم\s+|\s+وبعدين\s+|\s+وكمان\s+/);
    var out = [];
    parts.forEach(function (p) {
      // اقسم عند "و" الملتصقة بفعل جديد
      var SPLIT_EXTRA = ['ايجار', 'كهربا', 'كهرباء', 'مرتبات', 'مرتب', 'بنزين', 'نقل', 'صيانه', 'ضرايب', 'فوايد', 'انترنت'];
    var re = new RegExp('\\s+و\\s*(?=(?:' + VERBS.concat(SPLIT_EXTRA).join('|') + ')(?:\\s|$))', 'g');
      p.split(re).forEach(function (q) { if (q && q.trim()) out.push(q.trim()); });
    });
    return out.filter(function (s) { return s.length > 1; });
  }

  /* ---------- الدفع الجزئي ---------- */
  var PAY_VERB = /(?:و?دفعت|و?دفعنا|و?دفع|و?حصلت|و?حصلنا|و?استلمت|و?سددت|و?قبضت|و?وديت|و?ديت|و?خدت)/;
  function findPartialPay(text) {
    var t = norm(text);
    var m = t.match(PAY_VERB);
    if (!m || m.index === 0) return null;              // «دفعت إيجار» مش دفع جزئي
    var rest = t.slice(m.index);
    if (/(?:و?دفعت|و?حصلت|و?استلمت|و?سددت|و?قبضت)\s*(?:النص|نصف)/.test(rest)) return { fraction: 0.5 };
    if (/(?:و?دفعت|و?حصلت|و?استلمت|و?سددت|و?قبضت)\s*(?:التلت|الثلث)/.test(rest)) return { fraction: 1 / 3 };
    var f = findAmount(rest);
    if (!f) return null;
    var method = /بنك|تحويل|فيزا|انستاباي|محفظه/.test(rest) ? 'bank' : 'cash';
    return { amount: f.value, method: method };
  }

  /* ---------- 7) فهم جملة واحدة ---------- */
  var vatRate = 14;                      // النسبة الافتراضية، وتتغير من الإعدادات
  function setVatRate(r) { vatRate = (r == null || isNaN(r)) ? 0 : Math.max(0, Math.min(100, Number(r))); }
  function getVatRate() { return vatRate; }

  function findDiscount(text) {
    var t = ' ' + text + ' ';
    var m = t.match(/خصم[^\d]{0,12}(\d{1,3}(?:\.\d+)?)\s*(?:%|٪|في الميه|في المايه|بالميه|ف الميه)/);
    if (m) return { pct: parseFloat(m[1]) };
    m = t.match(/خصم[^\d]{0,12}(\d{1,3}(?:[ ,]\d{3})*(?:\.\d+)?)/);
    if (m) return { amount: parseFloat(String(m[1]).replace(/[ ,]/g, '')) };
    return null;
  }
  function findVat(text) {
    if (!/ضريب/.test(text)) return null;
    var m = text.match(/ضريب[^\d]{0,24}(\d{1,2}(?:\.\d+)?)\s*(?:%|٪|في الميه|بالميه)?/);
    if (m) return parseFloat(m[1]);
    return vatRate;                        // اتكلم عن الضريبة من غير نسبة → النسبة الافتراضية
  }

  function parseOne(raw) {
    var text = norm(raw);
    var clean = dePunct(text);
    var amt = findAmount(clean);
    var method = null;
    if (hasAny(clean, BANK_W)) method = 'bank';
    else if (hasAny(clean, CASH_W)) method = 'cash';
    else if (hasAny(clean, CREDIT_W)) method = 'credit';

    var rawParty = extractParty(clean, String(raw));
    var party = cleanParty(rawParty);
    var partyBad = !!(rawParty && !party);        // اسم مليان كلام مش نضيف
    if (party && /^(الشركه|المحل|المخزن|البيت|الدرج|الحساب|البنك|الكاش)$/.test(party)) party = null;
    // «احمد دفع 800» / «محمد سدد 500» = تحصيل من عميل، مش دفع لمورد
    var partyFirst = clean.match(/^([\u0600-\u06FF]{3,})\s+(?:دفع|سدد|حول)\s/);
    var partyFirstKind = !!(partyFirst && !/^(دفعت|دفعنا|سددت|سددنا|حولت|حولنا)$/.test(partyFirst[1]));

    var cat = expRole(clean);
    // لو الجملة فيها اسم حساب مصروف موجود في الشجرة، الاسم ده بيكسب على التصنيف العام
    var gRole = guessRole(clean);
    if (gRole) { var gAcc = BY_ROLE[gRole]; if (gAcc && gAcc.type === 'expense') cat = gRole; }

    var kind = 'unknown';
    // رصيد افتتاحي: بيقفل على حساب «أرصدة افتتاحية» في حقوق الملكية
    var openHit = /(افتتاحي|افتتاحيه)/.test(clean) || /(بدات السنه|بدايه السنه|بدايه العام|بدايه المده)/.test(clean);
    var openRole = null;
    if (openHit && amt) {
      var oRole = guessRole(clean);
      if (!oRole) {
        if (/كاش|خزنه|خزنة|نقديه/.test(clean)) oRole = 'cash';
        else if (/بنك/.test(clean)) oRole = 'bank';
        else if (/مخزون|بضاعه|بضاعة/.test(clean)) oRole = 'inventory';
        else if (/موردين|مورد/.test(clean)) oRole = 'payable';
        else if (/عملاء|عميل/.test(clean)) oRole = 'receivable';
        else if (/اصول ثابته|اصل ثابت|معدات|ماكينه/.test(clean)) oRole = 'fixed';
        else if (party) oRole = /(علينا|مستحق له|بناخد منه)/.test(clean) ? 'payable' : 'receivable';
      }
      if (oRole && BY_ROLE[oRole] && oRole !== 'opening') {
        kind = 'opening'; openRole = oRole;
      }
    }
    // «عن فاتورة 101»: دفع على فاتورة، مش مصروف
    var invPayM = clean.match(/فاتوره\s*(?:رقم\s*)?(\d{1,6})/);
    var payVerbM = /(دفع|سدد|حول|حصل|قبض|استلم)/.test(clean);
    var partyForPay = party;
    if (!partyForPay && partyFirst && !/^(دفعت|دفعنا|سددت|سددنا|حولت|حولنا)$/.test(partyFirst[1])) partyForPay = partyFirst[1];
    if (kind === 'unknown' && invPayM && payVerbM && partyForPay && !hasAny(clean, KW.purchase) && !hasAny(clean, KW.sale)) {
      kind = /^(دفعت|سددت|حولت|دفعنا|سددنا)/.test(clean) ? 'settle' : 'collect';
      party = cleanParty(partyForPay) || partyForPay;
    }
    if (kind !== 'unknown') { /* النوع محسوم فوق */ }
    else if (/اهلاك|إهلاك/.test(clean)) kind = 'depreciation';
    else if (/(تلفت|تلف|بايت|هالك)/.test(clean) && /بضاعه|بضاعة/.test(clean)) kind = 'shrinkage';
    else if (/(خدت|اخدت|سحبت)/.test(clean) && /بضاعه|بضاعة/.test(clean) && /(لنفسي|للبيت|شخصي)/.test(clean)) kind = 'drawGoods';
    else if (/قرض/.test(clean) && /(سددت|دفعت|قسط|من القرض)/.test(clean)) kind = 'loanPay';
    else if (/(سحبت|حولت|وديت|نقلت)/.test(clean) && /بنك/.test(clean) && /(خزنه|كاش)/.test(clean)) kind = 'transfer';
    else if (/(لنفسي|شخصي)/.test(clean) && /(خدت|اخدت|سحبت)/.test(clean)) kind = 'draw';
    else if (/راس مال/.test(clean) && /بضاعه|بضاعة/.test(clean)) kind = 'capitalGoods';
    else if (cat && /(مقدما|مقدم|سلفا)/.test(clean) && !hasAny(clean, KW.purchase) && !hasAny(clean, KW.sale)) kind = 'prepaidExpense';
    else if (cat && !/قرض|سلفه|سلفت/.test(clean) && !isReturnText(clean) && !hasAny(clean, KW.purchase) && !hasAny(clean, KW.sale)) kind = 'expense';
    else if (hasAny(clean, KW.loanPay)) kind = 'loanPay';
    else if (hasAny(clean, KW.stock) && amt) kind = 'stock';
    else if (hasAny(clean, KW.transfer) && (clean.indexOf('بنك') >= 0 || clean.indexOf('البنك') >= 0)) kind = 'transfer';
    else if (hasAny(clean, KW.capital)) kind = 'capital';
    else if (hasAny(clean, KW.draw)) kind = 'draw';
    else if (/^(بعت|بعتنا|بيعنا|بعنا|بيعة)/.test(clean) && hasAny(clean, KW.sale)) kind = 'sale';
    else if (/^(اشتريت|شريت|جبت|اشترينا|شترينا)/.test(clean) && hasAny(clean, KW.purchase)) kind = 'purchase';
    else if (hasAny(clean, REVENUE_W) && !party) { kind = 'income'; if (!method) method = 'cash'; }
    else if (isReturnText(clean)) {
      if (/مبيعات|عميل/.test(clean)) kind = 'salesReturn';
      else if (/مشتريات|مورد/.test(clean)) kind = 'purchReturn';
      else if (party && /(^|\s)من\s/.test(clean)) kind = 'salesReturn';
      else if (party && /(^|\s)ل/.test(clean)) kind = 'purchReturn';
      else kind = 'salesReturn';
    }
    else if (cat && /(مقدما|مقدم|سلفا)/.test(clean) && !hasAny(clean, KW.purchase) && !hasAny(clean, KW.sale)) kind = 'prepaidExpense';
    else if (hasAny(clean, KW.empLoan)) kind = 'empLoan';
    else if (hasAny(clean, KW.prepaid) && !hasAny(clean, KW.purchase)) kind = 'prepaid';
    else if (hasAny(clean, KW.salesReturn)) kind = 'salesReturn';
    else if (hasAny(clean, KW.purchReturn)) kind = 'purchReturn';
    else if (partyFirstKind) { kind = 'collect'; if (!party) party = partyFirst[1]; }
    else if (hasAny(clean, KW.collect)) kind = 'collect';
    else if (hasAny(clean, KW.purchase) && hasAny(clean, KW.sale)) {
      var ip = clean.indexOf(hasAny(clean, KW.purchase)), is2 = clean.indexOf(hasAny(clean, KW.sale));
      kind = is2 < ip ? 'sale' : 'purchase';
    }
    else if (hasAny(clean, KW.sale)) kind = 'sale';
    else if (hasAny(clean, KW.purchase)) kind = 'purchase';
    else if (hasAny(clean, KW.loanIn)) kind = 'loanIn';
    else if (cat) kind = 'expense';
    else if (hasAny(clean, KW.settle)) kind = 'settle';
    else if (party && hasAny(clean, KW.pay)) kind = 'settle';
    else if (isAssetBuy(clean) && hasAny(clean, ['جبت', 'اشتريت', 'شريت', 'اخدت'])) kind = 'purchase';
    else if (hasAny(clean, KW.pay)) kind = 'expense';
    else if (party && /^(دفعت|سددت)/.test(clean)) kind = 'settle';

    if (!amt && kind !== 'unknown' && !hasAny(clean, VERBS)) kind = 'unknown';
    var isAsset = isAssetBuy(clean);
    if (['draw', 'capital', 'transfer', 'loanIn', 'loanPay', 'expense'].indexOf(kind) >= 0) party = null;
    var res_partial = null;
    if ((kind === 'purchase' || kind === 'sale') && amt) {
      var pp = findPartialPay(raw);
      if (pp) res_partial = pp;
    }
    var res = { kind: kind, amount: amt ? amt.value : null, method: method, party: party, cat: cat, asset: isAsset, text: raw, missing: null };
    if (openRole) res.openRole = openRole;
    var invM = clean.match(/فاتوره\s*(?:رقم\s*)?(\d{1,6})/) || clean.match(/invoice\s*(\d{1,6})/i);
    if (invM && ['sale', 'purchase', 'collect', 'settle'].indexOf(kind) >= 0) res.invNo = parseInt(invM[1], 10);
    if (typeof res_partial !== 'undefined' && res_partial) { res.partial_pay = res_partial; res.method = res_partial.method || 'cash'; }
    // خصم وضريبة (بيع أو شراء)
    if (kind === 'sale' || kind === 'purchase') {
      var disc = findDiscount(clean);
      var vat = findVat(clean);
      if (disc) {
        res.disc = disc;
        res.discBase = /(بعد الخصم|صافي)/.test(clean) ? 'after' : 'before';
      }
      if (vat != null) res.vatRate = vat;
    }

    if (!amt && kind !== 'unknown') res.missing = 'amount';
    if (kind === 'unknown') res.missing = amt ? 'what' : 'what';

    // أسئلة محددة: المبلغ الأول، وبعده طريقة الدفع
    if (!amt && kind !== 'unknown') res.missing = 'amount';
    if ((kind === 'purchase' || kind === 'sale') && !res.method && !party) res.method = 'cash';
    if (!res.missing && (kind === 'purchase' || kind === 'sale')) {
      if (!res.method && !party) res.missing = 'method';
    }
    if (!res.missing && kind === 'expense' && !cat) res.missing = 'category';
    if (!res.missing && kind === 'collect' && !party) res.missing = 'party_collect';
    if (!res.missing && kind === 'settle' && !party) res.missing = 'settle_ask';
    if (partyBad) res.missing = 'party_clean';
    if (res.partial_pay && res.amount) {
      var paid = res.partial_pay.fraction ? round2(res.amount * res.partial_pay.fraction) : round2(res.partial_pay.amount);
      if (paid > res.amount) res.missing = 'paid_big';
    }
    if (res.missing === 'disc_base' && !amt) res.missing = 'amount';

    res.lines = res.missing ? [] : buildLines(res);
    return res;
  }

  // فاتورة فيها خصم و/أو ضريبة: مدين الطرف بالإجمالي المستحق
  function taxLines(p) {
    var gross = round2(p.amount);
    var disc = 0;
    if (p.disc) disc = round2(p.disc.pct ? gross * p.disc.pct / 100 : p.disc.amount);
    var net = round2(gross - disc);
    if (!(gross > 0) || net <= 0) return [];
    var vat = p.vatRate ? round2(net * p.vatRate / 100) : 0;
    var due = round2(net + vat);
    var lines = [];
    var onCredit = p.method === 'credit' || (!p.method && p.party);
    var cashRole = (p.partial_pay && p.partial_pay.method === 'bank') || p.method === 'bank' ? 'bank' : 'cash';
    var paid = partialPaid(p);
    if (paid != null && paid > 0) {
      if (paid > due) paid = due;
      var rest = round2(due - paid);
      if (p.kind === 'sale') {
        if (paid) lines.push({ role: cashRole, party: null, debit: paid });
        if (rest) lines.push({ role: 'receivable', party: p.party || null, debit: rest });
        if (disc) lines.push({ role: 'discount', party: null, debit: disc });
        lines.push({ role: 'revenue', party: null, credit: gross });
        if (vat) lines.push({ role: 'vat', party: null, credit: vat });
      } else {
        lines.push({ role: p.asset ? 'fixed' : 'purchases', party: null, debit: gross });
        if (disc) lines.push({ role: 'disc_received', party: null, credit: disc });
        if (vat) lines.push({ role: 'vat_in', party: null, debit: vat });
        if (paid) lines.push({ role: cashRole, party: null, credit: paid });
        if (rest) lines.push({ role: 'payable', party: p.party || null, credit: rest });
      }
      p.calc = { gross: gross, disc: disc, net: net, vat: vat, due: due, paid: paid, rest: rest };
      return lines;
    }
    if (p.kind === 'sale') {
      lines.push({ role: onCredit ? 'receivable' : (p.method === 'bank' ? 'bank' : 'cash'), party: onCredit ? p.party : null, debit: due });
      if (disc) lines.push({ role: 'discount', party: null, debit: disc });
      lines.push({ role: 'revenue', party: null, credit: gross });
    } else {
      lines.push({ role: p.asset ? 'fixed' : 'purchases', party: null, debit: gross });
      if (disc) lines.push({ role: 'disc_received', party: null, credit: disc });
      if (vat) lines.push({ role: 'vat_in', party: null, debit: vat });
      lines.push({ role: onCredit ? 'payable' : (p.method === 'bank' ? 'bank' : 'cash'), party: onCredit ? p.party : null, credit: due });
    }
    if (p.kind === 'sale' && vat) lines.push({ role: 'vat', party: null, credit: vat });
    p.calc = { gross: gross, disc: disc, net: net, vat: vat, due: due };
    return lines;
  }

  function partialPaid(p) {
    if (!p.partial_pay) return null;
    var a = p.amount;
    var paid = p.partial_pay.fraction ? round2(a * p.partial_pay.fraction) : round2(p.partial_pay.amount);
    return paid;
  }

  function buildLines(p) {
    var a = p.amount, lines = [];
    function dr(role, party) { lines.push({ role: role, party: party || null, debit: a }); }
    function cr(role, party) { lines.push({ role: role, party: party || null, credit: a }); }
    var cashLike = p.method === 'bank' ? 'bank' : 'cash';
    if ((p.kind === 'sale' || p.kind === 'purchase') && (p.disc || p.vatRate != null)) {
      return taxLines(p);
    }
    switch (p.kind) {
      case 'opening': {
        var oAcc = BY_ROLE[p.openRole] || BY_ROLE[p.cat] || null;
        if (!oAcc) { dr('cash'); cr('opening'); break; }
        if (oAcc.normal === 'debit') { lines.push({ role: oAcc.role, party: p.party || null, debit: a }); cr('opening'); }
        else { dr('opening'); lines.push({ role: oAcc.role, party: p.party || null, credit: a }); }
        break;
      }
      case 'purchase': {
        var paidP = partialPaid(p);
        if (paidP == null) {
          if (p.asset) dr('fixed'); else dr('purchases');
          if (p.method === 'credit' || (!p.method && p.party)) cr('payable', p.party);
          else cr(cashLike);
        } else {
          if (p.asset) dr('fixed'); else dr('purchases');
          if (paidP > 0) lines.push({ role: p.partial_pay && p.partial_pay.method === 'bank' ? 'bank' : 'cash', party: null, credit: paidP });
          var restP = round2(a - paidP);
          if (restP > 0) lines.push({ role: 'payable', party: p.party, credit: restP });
        }
        break;
      }
      case 'sale': {
        var paidS = partialPaid(p);
        if (paidS == null) {
          if (p.method === 'credit' || (!p.method && p.party)) dr('receivable', p.party);
          else dr(cashLike);
          cr(p.asset ? 'fixed' : 'revenue');
        } else {
          if (paidS > 0) lines.push({ role: p.partial_pay && p.partial_pay.method === 'bank' ? 'bank' : 'cash', party: null, debit: paidS });
          var restS = round2(a - paidS);
          if (restS > 0) lines.push({ role: 'receivable', party: p.party, debit: restS });
          cr(p.asset ? 'fixed' : 'revenue');
        }
        break;
      }
      case 'expense':
        dr(p.cat || 'exp_other');
        cr(cashLike);
        break;
      case 'income':
        dr(cashLike);
        cr('revenue');
        break;
      case 'empLoan':
        dr('emp_loan');
        cr(cashLike);
        break;
      case 'prepaid':
      case 'prepaidExpense':
        dr('prepaid');
        cr(cashLike);
        break;
      case 'depreciation':
        dr('exp_dep');
        cr('acc_dep');
        break;
      case 'shrinkage':
        dr('exp_other');
        cr('inventory');
        break;
      case 'drawGoods':
        dr('drawings');
        cr('inventory');
        break;
      case 'capitalGoods':
        dr('inventory');
        cr('capital');
        break;
      case 'salesReturn':
        dr('sales_return');
        if (p.party) cr('receivable', p.party); else cr(cashLike);
        break;
      case 'purchReturn':
        if (p.party) dr('payable', p.party); else dr(cashLike);
        cr('purch_return');
        break;
      case 'collect':
        dr(cashLike);
        cr('receivable', p.party);
        break;
      case 'settle':
        dr('payable', p.party);
        cr(cashLike);
        break;
      case 'capital':
        dr(cashLike);
        cr('capital');
        break;
      case 'draw':
        dr('drawings');
        cr(cashLike);
        break;
      case 'loanIn':
        dr(p.method === 'bank' ? 'bank' : 'cash');
        cr('loan');
        break;
      case 'loanPay':
        dr('loan');
        cr(cashLike);
        break;
      case 'transfer':
        if (/(من البنك|للخزنه|للخزنة)/.test(norm(p.text || ''))) { dr('cash'); cr('bank'); }
        else { dr('bank'); cr('cash'); }
        break;
      case 'stock':
        dr('inventory');
        cr('purchases');
        break;
    }
    return lines;
  }

  /* ---------- 8) الواجهة العامة للفهم ---------- */
  function parse(text) {
    var clauses = splitClauses(text);
    if (!clauses.length) return { items: [{ type: 'question', kind: 'what' }] };
    var items = [], seenQuestion = false;
    clauses.forEach(function (c) {
      var p = parseOne(c);
      if (p.missing && !seenQuestion) {
        items.push({ type: 'question', kind: p.missing, partial: p });
        seenQuestion = true;
      } else if (!p.missing && p.lines.length) {
        items.push({ type: 'proposal', proposal: p });
      }
    });
    if (!items.length) items.push({ type: 'question', kind: 'what' });
    return { items: items };
  }

  /* ---------- 9) الكلام البشري ---------- */
  function money(n) {
    var neg = n < 0; n = Math.abs(Math.round(n * 100) / 100);
    var s = (Math.round(n * 100) % 100 === 0)
      ? n.toLocaleString('en-US', { maximumFractionDigits: 0 })
      : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (neg ? '-' : '') + s;
  }
  function accName(role, party) {
    var a = BY_ROLE[role];
    var n = a ? a.name : role;
    if (party && (role === 'payable' || role === 'receivable')) n = n + ' · ' + party;
    return n;
  }
  function proposalText(lines) {
    // «مشتريات بضاعة ٥٠٠٠ / دائن أحمد ٥٠٠٠»
    var drs = [], crs = [];
    lines.forEach(function (l) {
      if (l.debit) drs.push(accName(l.role, l.party) + ' ' + money(l.debit));
      if (l.credit) crs.push('دائن ' + accName(l.role, l.party) + ' ' + money(l.credit));
    });
    return drs.join(' + ') + '  /  ' + crs.join(' + ');
  }

  /* ---------- 10) الدفتر: قيود مزدوجة ---------- */
  function uid() {
    return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function round2(n) { return Math.round(n * 100) / 100; }

  function makeEntry(lines, memo, date, extra) {
    var dr = 0, cr = 0;
    var clean = lines.filter(function (l) { return (l.debit || 0) !== 0 || (l.credit || 0) !== 0; })
      .map(function (l) {
        var d = round2(l.debit || 0), c = round2(l.credit || 0);
        dr += d; cr += c;
        return { role: l.role, party: l.party || null, debit: d, credit: c };
      });
    if (!clean.length) throw new Error('قيد فاضي');
    if (round2(dr) !== round2(cr)) throw new Error('القيد مش متوازن: ' + dr + ' ≠ ' + cr);
    var e = {
      id: (extra && extra.id) || uid(),
      date: date || new Date().toISOString().slice(0, 10),
      memo: memo || '',
      lines: clean,
      kind: (extra && extra.kind) || 'chat',
      raw: (extra && extra.raw) || '',
      ts: (extra && extra.ts) || Date.now()
    };
    return e;
  }


  /* ---------- التحقق من القيد قبل الترحيل ---------- */
  function validateEntry(lines, opts) {
    var errs = [];
    if (!lines || !lines.length) return { ok: false, errors: ['قيد فاضي'] };
    var dr = 0, cr = 0;
    lines.forEach(function (l) {
      var a = BY_ROLE[l.role];
      if (!a) { errs.push('حساب مش موجود: ' + l.role); return; }
      var d = round2(l.debit || 0), c = round2(l.credit || 0);
      if (d <= 0 && c <= 0) { errs.push('سطر مبلغه صفر: ' + a.name); return; }
      if (d > 0 && c > 0) { errs.push('سطر فيه مدين ودائن مع بعض: ' + a.name); return; }
      // الإيرادات والمصروفات: الاتجاه لازم يطابق طبيعتها إلا لو قيد عكسي معلن
      var reversing = opts && opts.reversing;
      if (!reversing && (a.type === 'revenue' || a.type === 'expense')) {
        if (d > 0 && a.normal === 'credit' && a.type === 'revenue') errs.push('مدين على حساب إيراد: ' + a.name);
        if (c > 0 && a.normal === 'debit' && a.type === 'expense') errs.push('دائن على حساب مصروف: ' + a.name);
      }
      dr = round2(dr + d); cr = round2(cr + c);
    });
    if (round2(dr - cr) !== 0) errs.push('القيد مش متوازن: ' + dr + ' ≠ ' + cr);
    return { ok: errs.length === 0, errors: errs };
  }

  function accountTotals(entries) {
    var t = {};
    ACCOUNTS.forEach(function (a) { t[a.code] = { dr: 0, cr: 0 }; });
    entries.forEach(function (e) {
      e.lines.forEach(function (l) {
        var a = BY_ROLE[l.role]; if (!a) return;
        t[a.code].dr = round2(t[a.code].dr + (l.debit || 0));
        t[a.code].cr = round2(t[a.code].cr + (l.credit || 0));
      });
    });
    return t;
  }
  function bal(t, role) {
    var a = BY_ROLE[role]; if (!a) return 0;
    var row = t[a.code] || { dr: 0, cr: 0 };
    return a.normal === 'debit' ? round2(row.dr - row.cr) : round2(row.cr - row.dr);
  }
  // رصيد الحساب زي ما بيظهر في الميزان (مدين أو دائن)
  function signedBal(t, role) {
    var a = BY_ROLE[role]; if (!a) return 0;
    var row = t[a.code] || { dr: 0, cr: 0 };
    return round2(row.dr - row.cr);
  }

  function trialBalance(entries) {
    var t = accountTotals(entries), rows = [], totalDr = 0, totalCr = 0;
    ACCOUNTS.forEach(function (a) {
      var r = t[a.code];
      if (!r || (r.dr === 0 && r.cr === 0)) return;
      var debit = round2(r.dr - r.cr);
      rows.push({ code: a.code, name: a.name, debit: debit > 0 ? debit : 0, credit: debit < 0 ? -debit : 0 });
      totalDr = round2(totalDr + (debit > 0 ? debit : 0));
      totalCr = round2(totalCr + (debit < 0 ? -debit : 0));
    });
    return { rows: rows, totalDr: totalDr, totalCr: totalCr, balanced: round2(totalDr - totalCr) === 0, diff: round2(totalDr - totalCr) };
  }

  function incomeStatement(entries) {
    var t = accountTotals(entries);
    var rev = [], exp = [], totalRev = 0, totalExp = 0;
    ACCOUNTS.forEach(function (a) {
      if (a.type !== 'revenue' && a.type !== 'expense') return;
      var v = bal(t, a.role);
      if (!v) return;
      var typeSide2 = (a.type === 'revenue') ? 'credit' : 'debit';
      var sign = (a.normal === typeSide2) ? 1 : -1;
      if (a.type === 'revenue') { rev.push({ name: a.name, amount: round2(sign * v) }); totalRev = round2(totalRev + sign * v); }
      else { exp.push({ name: a.name, amount: round2(sign * v) }); totalExp = round2(totalExp + sign * v); }
    });
    return { revenue: rev, expenses: exp, totalRevenue: totalRev, totalExpenses: totalExp, net: round2(totalRev - totalExp) };
  }

  function balanceSheet(entries) {
    var t = accountTotals(entries);
    var assets = [], liabs = [], equity = [], totalAssets = 0, totalLiabs = 0, totalEquity = 0;
    ACCOUNTS.forEach(function (a) {
      var typeSide = (a.type === 'asset' || a.type === 'expense') ? 'debit' : 'credit';
      var sgn = (a.normal === typeSide) ? 1 : -1;   // الحسابات العكسية بتقلل
      if (a.type === 'asset') { var v = round2(sgn * bal(t, a.role)); if (v) { assets.push({ name: a.name, amount: v }); totalAssets = round2(totalAssets + v); } }
      if (a.type === 'liability') { var v2 = round2(sgn * bal(t, a.role)); if (v2) { liabs.push({ name: a.name, amount: v2 }); totalLiabs = round2(totalLiabs + v2); } }
      if (a.type === 'equity') {
        var v3 = round2(sgn * bal(t, a.role));
        if (v3) { equity.push({ name: a.name, amount: v3 }); totalEquity = round2(totalEquity + v3); }
      }
    });
    var is = incomeStatement(entries);
    equity.push({ name: 'أرباح (خساير) متجمعة', amount: is.net });
    totalEquity = round2(totalEquity + is.net);
    return {
      assets: assets, liabilities: liabs, equity: equity,
      totalAssets: totalAssets, totalLiabilities: totalLiabs, totalEquity: totalEquity,
      totalLiabsEquity: round2(totalLiabs + totalEquity),
      balanced: round2(totalAssets - (totalLiabs + totalEquity)) === 0,
      diff: round2(totalAssets - (totalLiabs + totalEquity)),
      net: is.net
    };
  }

  function partyBalances(entries) {
    var rec = {}, pay = {};
    entries.forEach(function (e) {
      e.lines.forEach(function (l) {
        if (l.role === 'receivable' && l.party) {
          rec[l.party] = round2((rec[l.party] || 0) + (l.debit || 0) - (l.credit || 0));
        }
        if (l.role === 'payable' && l.party) {
          pay[l.party] = round2((pay[l.party] || 0) + (l.credit || 0) - (l.debit || 0));
        }
      });
    });
    function list(o) {
      return Object.keys(o).map(function (k) { return { party: k, amount: o[k] }; })
        .filter(function (x) { return Math.abs(x.amount) > 0.001; })
        .sort(function (a, b) { return b.amount - a.amount; });
    }
    return { receivables: list(rec), payables: list(pay) };
  }

  /* ---------- 11) «إيه اللي اتغير» ---------- */
  var FEM = { receivable: 1, inventory: 1, payable: 1, loan: 1, drawings: 1, revenue: 1, purchases: 1,
    exp_utilities: 1, exp_salaries: 1, exp_maint: 1, exp_other: 1, exp_bank: 1, exp_tax: 1 };
  function changesText(before, after) {
    var t1 = accountTotals(before), t2 = accountTotals(after), out = [];
    var order = ['revenue', 'purchases', 'exp_rent', 'exp_utilities', 'exp_salaries', 'exp_fuel',
      'exp_transport', 'exp_maint', 'exp_bank', 'exp_tax', 'exp_other',
      'cash', 'bank', 'receivable', 'inventory', 'payable', 'loan', 'capital', 'drawings'];
    order.forEach(function (role) {
      var a = BY_ROLE[role]; if (!a) return;
      var b1 = bal(t1, role), b2 = bal(t2, role), d = round2(b2 - b1);
      if (!d) return;
      var word = d > 0 ? (FEM[role] ? 'زادت' : 'زاد') : (FEM[role] ? 'قلت' : 'قل');
      out.push(a.name + ' ' + word + ' ' + money(Math.abs(d)));
    });
    return out.join('، ');
  }

  /* ============================================================
     12) البوابة الوحيدة للفهم: understand(text)
     كل التطبيق بيتكلم مع الفهم من هنا وبس. دلوقتي المحلل المكتوب
     بالإيد. لما يبقى فيه موديل على السيرفر، بيتوصل من setRemoteEngine
     ولو فشل أو النت قطع، بيرجع للمحلل المكتوب بالإيد لوحده.
     مفيش أي نداء شبكة في الملف ده.
     ============================================================ */
  var remoteEngine = null;
  function setRemoteEngine(fn) { remoteEngine = fn; }

  function isoDate(d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function extractDate(text) {
    var t = norm(text), d = new Date();
    if (/اول امبارح/.test(t)) { d.setDate(d.getDate() - 2); return isoDate(d); }
    if (/امبارح|امس/.test(t)) { d.setDate(d.getDate() - 1); return isoDate(d); }
    if (/النهارده|النهاردة|دلوقتي|النهار/.test(t)) return isoDate(d);
    var m = t.match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{2,4}))?/);
    if (m) {
      var dd = +m[1], mm = +m[2], yy = m[3] ? +m[3] : d.getFullYear();
      if (yy < 100) yy += 2000;
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) return isoDate(new Date(yy, mm - 1, dd));
    }
    return isoDate(d);
  }

  function understandLocal(text) {
    var clauses = splitClauses(text);
    if (!clauses.length) clauses = [String(text || '')];
    // جملة فيها شراء/بيع + دفع جزئي تتحسب قيد واحد بثلاث سطور، مش قيدين
    if (clauses.length > 1 && /(اشتريت|شريت|بعت|جبت|بيعة|مبيعات)/.test(norm(text))) {
      var pp0 = findPartialPay(text);
      var am0 = findAmount(norm(text));
      if (pp0 && pp0.amount && am0 && pp0.amount < am0.value) clauses = [String(text)];
      else if (pp0 && pp0.fraction) clauses = [String(text)];
    }
    var items = [], asked = false, lastParty = null;
    clauses.forEach(function (c) {
      var p = parseOne(c);
      p.date = extractDate(c);
      if ((p.kind === 'settle' || p.kind === 'collect') && !p.party && lastParty) {
        p.party = lastParty;
        p.missing = null;
        p.lines = buildLines(p);
      }
      if (p.party) lastParty = p.party;
      p.confidence = p.missing ? 0 : (p.party ? 0.85 : 0.95);
      if (p.missing && !asked) { asked = true; items.push({ type: 'question', kind: p.missing, partial: p }); }
      else if (!p.missing && p.lines.length) items.push({ type: 'proposal', proposal: p });
    });
    if (!items.length) items.push({ type: 'question', kind: 'what' });
    return { engine: 'local', items: items };
  }

  function normalizeResult(r) {
    if (!r || !r.items || !r.items.length) return null;
    r.items.forEach(function (it) {
      if (it.type === 'proposal' && it.proposal && (!it.proposal.lines || !it.proposal.lines.length)) {
        it.proposal.lines = buildLines(it.proposal);
      }
    });
    return r;
  }

  function understand(text) {
    if (remoteEngine) {
      return Promise.resolve()
        .then(function () { return remoteEngine(text); })
        .then(function (r) { return normalizeResult(r) || understandLocal(text); })
        .catch(function () { return understandLocal(text); });
    }
    return Promise.resolve(understandLocal(text));
  }

  // إجابة سؤال واحد محدد: نكمّل على نفس الجملة باللي المستخدم اختاره
  function resolveAnswer(partial, answer) {
    var p = {};
    for (var k in partial) if (Object.prototype.hasOwnProperty.call(partial, k)) p[k] = partial[k];
    if (answer.method) p.method = answer.method;
    if (answer.cat) p.cat = answer.cat;
    if (answer.amount != null) p.amount = answer.amount;
    if (answer.party) p.party = answer.party;
    if (answer.kind) p.kind = answer.kind;
    if (answer.discBase && p.disc && p.disc.pct) {
      if (answer.discBase === 'after') {
        var net = p.amount;
        var gross = round2(net / (1 - p.disc.pct / 100));
        p.amount = gross;
        p.disc = { amount: round2(gross - net) };
      } else {
        p.discBase = 'before';
      }
    }
    p.missing = null;
    if (!p.amount) p.missing = 'amount';
    if (p.kind === 'purchase' || p.kind === 'sale') { if (!p.method && !p.party) p.missing = 'method'; }
    if (p.kind === 'expense' && !p.cat) p.missing = 'category';
    if (p.kind === 'collect' && !p.party) p.missing = 'party_collect';
    if ((p.kind === 'sale' || p.kind === 'purchase') && p.method === 'credit' && !p.party) p.missing = 'party_ask';
    if (!p.missing && p.disc && p.disc.pct && !p.discBase) p.discBase = 'before';
    p.lines = p.missing ? [] : buildLines(p);
    p.confidence = p.missing ? 0 : 0.95;
    return p;
  }


  /* ============================================================
     13) التقارير — كلها بتتحسب من القيود نفسها
     ============================================================ */
  function inRange(e, from, to) {
    if (from && e.date < from) return false;
    if (to && e.date > to) return false;
    return true;
  }
  function filtered(entries, from, to) {
    return entries.filter(function (e) { return inRange(e, from, to); });
  }

  function journal(entries, from, to) {
    var list = filtered(entries, from, to).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var rows = list.map(function (e) {
      return {
        date: e.date, memo: e.memo || '', id: e.id,
        lines: e.lines.map(function (l) { return { name: accName(l.role, l.party), debit: l.debit || 0, credit: l.credit || 0 }; }),
        total: e.lines.reduce(function (a, l) { return a + (l.debit || 0); }, 0)
      };
    });
    return { title: 'دفتر اليومية', rows: rows, count: rows.length };
  }

  function ledger(entries, role, from, to, party) {
    var a = BY_ROLE[role];
    var sign = (a && a.normal === 'credit') ? -1 : 1;   // الرصيد على طبيعة الحساب: الإيراد والمورد بالموجب
    var rows = [], run = 0;
    filtered(entries, from, to).slice().sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (e) {
      e.lines.forEach(function (l) {
        if (l.role !== role) return;
        if (party && l.party !== party) return;
        run = round2(run + sign * ((l.debit || 0) - (l.credit || 0)));
        rows.push({ date: e.date, memo: e.memo || '', debit: l.debit || 0, credit: l.credit || 0, balance: run });
      });
    });
    return { title: 'أستاذ ' + (a ? a.name : role), rows: rows, count: rows.length, closing: run };
  }

  function statement(entries, party, from, to) {
    var rows = [], run = 0;
    filtered(entries, from, to).slice().sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (e) {
      e.lines.forEach(function (l) {
        if (!l.party || norm(l.party) !== norm(party)) return;
        if (l.role !== 'receivable' && l.role !== 'payable') return;
        var d = l.debit || 0;
        var c = l.credit || 0;
        run = round2(run + d - c);
        rows.push({ date: e.date, memo: e.memo || '', debit: d, credit: c, balance: run });
      });
    });
    return { title: 'كشف حساب ' + party, party: party, rows: rows, count: rows.length, closing: run };
  }

  function aging(entries, kind) {
    // تخصيص FIFO: أقدم فاتورة تتقفل الأول
    var role = kind === 'payable' ? 'payable' : 'receivable';
    var byParty = {};
    entries.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (e) {
      e.lines.forEach(function (l) {
        if (l.role !== role || !l.party) return;
        var k = l.party;
        if (!byParty[k]) byParty[k] = { party: k, open: [], paid: 0 };
        var due = role === 'receivable' ? (l.debit || 0) : (l.credit || 0);
        var pay = role === 'receivable' ? (l.credit || 0) : (l.debit || 0);
        var box = byParty[k];
        if (due > 0) box.open.push({ date: e.date, amount: due });
        if (pay) {
          var left = pay;
          while (left > 0 && box.open.length) {
            var first = box.open[0];
            var take = Math.min(first.amount, left);
            first.amount = round2(first.amount - take);
            left = round2(left - take);
            if (first.amount <= 0.005) box.open.shift();
          }
        }
      });
    });
    var today = new Date().toISOString().slice(0, 10);
    var rows = [];
    Object.keys(byParty).forEach(function (k) {
      var box = byParty[k], b = { p0_30: 0, p31_60: 0, p61_90: 0, p90: 0, total: 0 };
      box.open.forEach(function (o) {
        var days = Math.floor((new Date(today) - new Date(o.date)) / 86400000);
        if (days <= 30) b.p0_30 += o.amount;
        else if (days <= 60) b.p31_60 += o.amount;
        else if (days <= 90) b.p61_90 += o.amount;
        else b.p90 += o.amount;
        b.total += o.amount;
      });
      if (b.total > 0.005) rows.push({ party: k, b0: round2(b.p0_30), b31: round2(b.p31_60), b61: round2(b.p61_90), b90: round2(b.p90), total: round2(b.total) });
    });
    rows.sort(function (x, y) { return y.total - x.total; });
    return { title: kind === 'payable' ? 'أعمار ديون الموردين' : 'أعمار ديون العملاء', rows: rows, count: rows.length };
  }

  // أعمار بالتفصيل: كل فاتورة/حركة مفتوحة لوحدها لكل طرف، والدفعات بتتخصم من الأقدم
  function agingItems(entries, kind, asOf) {
    var role = kind === 'payable' ? 'payable' : 'receivable';
    var byParty = {};
    entries.filter(function (e) { return !e.closing; })
      .slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; })
      .forEach(function (e) {
        (e.lines || []).forEach(function (l) {
          if (l.role !== role || !l.party) return;
          var k = l.party;
          if (!byParty[k]) byParty[k] = { party: k, open: [] };
          var box = byParty[k];
          var due = role === 'receivable' ? (l.debit || 0) : (l.credit || 0);
          var pay = role === 'receivable' ? (l.credit || 0) : (l.debit || 0);
          if (due > 0) {
            box.open.push({ date: e.date, amount: due, memo: e.memo || '',
              no: (e.invoice && e.invoice.no) || null, kind: e.kind || null });
          }
          if (pay > 0) {
            var left = pay;
            while (left > 0.005 && box.open.length) {
              var first = box.open[0];
              var take = Math.min(first.amount, left);
              first.amount = round2(first.amount - take);
              left = round2(left - take);
              if (first.amount <= 0.005) box.open.shift();
            }
          }
        });
      });
    var today = asOf || new Date().toISOString().slice(0, 10);
    var parties = [];
    Object.keys(byParty).forEach(function (k) {
      var box = byParty[k];
      var items = [], b = { b0: 0, b31: 0, b61: 0, b90: 0, total: 0 };
      box.open.forEach(function (o) {
        if (o.amount <= 0.005) return;
        var days = Math.max(0, Math.floor((new Date(today) - new Date(o.date)) / 86400000));
        var bucket = days <= 30 ? 'b0' : days <= 60 ? 'b31' : days <= 90 ? 'b61' : 'b90';
        items.push({ date: o.date, memo: o.memo, no: o.no, amount: round2(o.amount), days: days,
          bucket: days <= 30 ? '0-30' : days <= 60 ? '31-60' : days <= 90 ? '61-90' : '+90' });
        b[bucket] = round2(b[bucket] + o.amount);
        b.total = round2(b.total + o.amount);
      });
      if (b.total > 0.005) parties.push({ party: k, items: items, b0: b.b0, b31: b.b31, b61: b.b61, b90: b.b90, total: b.total, count: items.length });
    });
    parties.sort(function (x, y) { return y.total - x.total; });
    return { title: role === 'payable' ? 'أعمار ديون الموردين بالتفصيل' : 'أعمار ديون العملاء بالتفصيل',
      parties: parties, total: round2(parties.reduce(function (a, x) { return a + x.total; }, 0)) };
  }

  function vatReport(entries, from, to) {
    var t = accountTotals(filtered(entries, from, to));
    var out = round2(t[BY_ROLE.vat.code].cr - t[BY_ROLE.vat.code].dr);
    var inn = round2(t[BY_ROLE.vat_in.code].dr - t[BY_ROLE.vat_in.code].cr);
    return { title: 'تقرير ضريبة القيمة المضافة', salesVat: out, purchaseVat: inn, net: round2(out - inn) };
  }

  // إقرار الضريبة: الوعاء والضريبة على المبيعات والمشتريات، والصافي
  function vatReturn(entries, from, to) {
    var es = filtered(entries, from, to).filter(function (e) { return !e.closing; });
    var t = accountTotals(es);
    var outVat = round2((t[BY_ROLE.vat.code].cr || 0) - (t[BY_ROLE.vat.code].dr || 0));
    var inVat = round2((t[BY_ROLE.vat_in.code].dr || 0) - (t[BY_ROLE.vat_in.code].cr || 0));
    var salesBase = 0;
    ACCOUNTS.forEach(function (a) {
      if (a.type !== 'revenue') return;
      var row = t[a.code] || { dr: 0, cr: 0 };
      salesBase += (row.cr || 0) - (row.dr || 0);
    });
    salesBase = round2(salesBase);
    var purchBase = 0, withInput = 0, salesInvoices = 0;
    es.forEach(function (e) {
      var hasIn = false, hasOut = false;
      (e.lines || []).forEach(function (l) {
        if (l.role === 'vat_in' && (l.debit || 0) > 0) hasIn = true;
        if (l.role === 'vat' && (l.credit || 0) > 0) hasOut = true;
      });
      if (hasOut) salesInvoices++;
      if (!hasIn) return;
      withInput++;
      (e.lines || []).forEach(function (l) {
        var a = BY_ROLE[l.role]; if (!a) return;
        if (a.type !== 'expense' && l.role !== 'inventory') return;
        purchBase += (l.debit || 0) - (l.credit || 0);
      });
    });
    purchBase = round2(purchBase);
    var net = round2(outVat - inVat);
    return { salesBase: salesBase, outVat: outVat, purchBase: purchBase, inVat: inVat,
      net: net, count: es.length, salesInvoices: salesInvoices, purchaseEntries: withInput,
      salesVat: outVat, purchaseVat: inVat };
  }

  function byAccountTotals(entries, from, to, type) {
    var t = accountTotals(filtered(entries, from, to));
    var rows = [];
    ACCOUNTS.forEach(function (a) {
      if (a.type !== type) return;
      var v = round2(signedBal(t, a.role));
      if (!v) return;
      rows.push({ name: a.name, amount: v });
    });
    return rows;
  }

  function movement(entries, role, from, to) {
    var t = accountTotals(filtered(entries, from, to));
    var a = BY_ROLE[role];
    var row = t[a.code] || { dr: 0, cr: 0 };
    return { title: 'حركة ' + a.name, inn: row.dr, out: row.cr, net: round2(row.dr - row.cr) };
  }

  /* ---------- 13ب) تعديل الشجرة: تسمية، إيقاف، استخدام ---------- */
  function renameAccount(role, name) {
    var a = BY_ROLE[role];
    var clean = String(name || '').trim();
    if (!a || !clean) return null;
    a.name = clean;
    indexAccounts();
    return a;
  }
  function deactivateAccount(role) {
    var a = BY_ROLE[role];
    if (!a) return null;
    a.off = true;
    return a;
  }
  function activateAccount(role) {
    var a = BY_ROLE[role];
    if (!a) return null;
    a.off = false;
    return a;
  }
  function accountUsage(entries, role) {
    var lines = 0, dr = 0, cr = 0;
    (entries || []).forEach(function (e) {
      (e.lines || []).forEach(function (l) {
        if (l.role !== role) return;
        lines++;
        dr += (l.debit || 0);
        cr += (l.credit || 0);
      });
    });
    return { lines: lines, balance: round2(dr - cr) };
  }
  function isOff(role) { var a = BY_ROLE[role]; return !!(a && a.off); }

  /* ---------- 14) مطابقة أي كلام على شجرة الحسابات ---------- */
  function guessRole(text) {
    var t = norm(text || '');
    var clean = dePunct(t);
    if (!clean) return null;
    var i, a;
    // الأولوية لاسم الحساب اللي جه كلمة كاملة في الجملة، والأطول لو أكتر من واحد طابق
    var best = null, bestLen = 0;
    for (i = 0; i < ACCOUNTS.length; i++) {
      a = ACCOUNTS[i];
      if (a.off) continue;
      var nm = norm(a.name);
      if (!nm) continue;
      var esc = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      var re = new RegExp('(^|\\s)' + esc + '(\\s|$)');
      if (re.test(clean) && nm.length > bestLen) { best = a.role; bestLen = nm.length; }
    }
    if (best) return best;
    for (i = 0; i < ACCOUNTS.length; i++) {
      a = ACCOUNTS[i];
      if (a.off) continue;
      var nm2 = norm(a.name);
      if (nm2 && clean.indexOf(nm2) >= 0) return a.role;
    }
    var cat = expRole(clean);
    if (cat && !isOff(cat)) return cat;
    if (hasAny(clean, ['ايراد', 'ايرادات', 'دخل', 'مبيعات'])) return 'revenue';
    if (hasAny(clean, ['مشتريات', 'بضاعه'])) return 'purchases';
    if (hasAny(clean, ['راس مال'])) return 'capital';
    if (hasAny(clean, ['سلفه', 'قرض', 'تمويل'])) return 'loan';
    if (hasAny(clean, ['مسحوبات', 'سحب شخصي'])) return 'drawings';
    if (hasAny(clean, ['عربيه', 'معدات', 'مكنه', 'ماكينه', 'اجهزه', 'اثاث'])) return 'fixed';
    if (hasAny(clean, ['مخزون', 'جرد'])) return 'inventory';
    return null;
  }

  // فواتير مفتوحة: كل فاتورة متخزنة على قيد البيع/الشراء
  function invoices(entries, party, side) {
    var out = [];
    (entries || []).forEach(function (e) {
      if (!e || !e.invoice) return;
      if (party && norm(e.invoice.party || '') !== norm(party)) return;
      if (side && e.invoice.side !== side) return;
      var total = round2(e.invoice.total || 0);
      var paid = round2(e.invoice.paid || 0);
      out.push({ no: e.invoice.no, party: e.invoice.party || '', side: e.invoice.side,
        date: e.date, entryId: e.id, total: total, paid: paid, due: round2(total - paid) });
    });
    out.sort(function (a, b) { return (a.no || 0) - (b.no || 0); });
    return out;
  }

  function openInvoices(entries, party, side) {
    return invoices(entries, party, side).filter(function (x) { return x.due > 0.004; });
  }

  // إقفال سنة: تصفية الإيرادات والمصروفات على «أرباح محتجزة»
  function closeYear(entries, year) {
    var y = parseInt(year, 10);
    if (!y) return null;
    var from = y + '-01-01', to = y + '-12-31';
    var scope = filtered(entries, from, to).filter(function (e) { return !e.closing; });
    var t = accountTotals(scope);
    var lines = [], net = 0;
    ACCOUNTS.forEach(function (a) {
      if (a.type !== 'revenue' && a.type !== 'expense') return;
      var v = signedBal(t, a.role);          // dr - cr
      if (!v) return;
      if (a.type === 'revenue') net = round2(net + (-v));
      else net = round2(net - v);
      if (v > 0) lines.push({ role: a.role, party: null, debit: 0, credit: v });
      else lines.push({ role: a.role, party: null, debit: -v, credit: 0 });
    });
    if (!lines.length) return null;
    if (net >= 0) lines.push({ role: 'retained', party: null, debit: 0, credit: net });
    else lines.push({ role: 'retained', party: null, debit: -net, credit: 0 });
    return { year: y, date: to, lines: lines, net: net };
  }

  function entryForRole(role, amount, method) {
    var a = BY_ROLE[role];
    if (!a || !amount) return [];
    if (role === 'cash' || role === 'bank') return [];
    if (role === 'receivable' || role === 'payable') return [];
    var cashLike = method === 'bank' ? 'bank' : 'cash';
    if (a.normal === 'debit') return [{ role: role, debit: amount }, { role: cashLike, credit: amount }];
    return [{ role: cashLike, debit: amount }, { role: role, credit: amount }];
  }

  var api = {
    ACCOUNTS: ACCOUNTS, acc: acc, norm: norm, findAmount: findAmount, parseOne: parseOne, parse: parse,
    splitClauses: splitClauses, proposalText: proposalText, accName: accName, money: money,
    makeEntry: makeEntry, accountTotals: accountTotals, trialBalance: trialBalance,
    incomeStatement: incomeStatement, balanceSheet: balanceSheet, partyBalances: partyBalances,
    changesText: changesText, bal: bal, round2: round2, plan: buildLines,
    understand: understand, understandLocal: understandLocal, resolveAnswer: resolveAnswer,
    setRemoteEngine: setRemoteEngine, extractDate: extractDate, extractParty: extractParty,
    findDiscount: findDiscount, findVat: findVat, setVatRate: setVatRate, getVatRate: getVatRate,
    cleanParty: cleanParty, addAccount: addAccount, validateEntry: validateEntry, signedBal: signedBal,
    journal: journal, ledger: ledger, statement: statement, aging: aging, agingItems: agingItems, vatReport: vatReport, vatReturn: vatReturn,
    byAccountTotals: byAccountTotals, movement: movement, inRange: inRange, filtered: filtered,
    guessRole: guessRole, entryForRole: entryForRole, isPeriodNumber: isPeriodNumber,
    renameAccount: renameAccount, deactivateAccount: deactivateAccount, activateAccount: activateAccount,
    accountUsage: accountUsage, isOff: isOff, closeYear: closeYear,
    invoices: invoices, openInvoices: openInvoices
  };
  root.DAFTAR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
