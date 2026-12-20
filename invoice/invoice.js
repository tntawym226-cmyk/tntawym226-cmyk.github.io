/* ==========================================================================
   TANTAWE · فاتورة وعرض سعر — standalone, browser-only
   Nothing here talks to a network. State lives in localStorage on the device.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'tantawe.invoice.v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- i18n ---------------- */
  var L = {
    ar: {
      pageTitle: 'فاتورة وعرض سعر PDF بالعربي — TANTAWE',
      navTools: 'أدوات', navSite: 'الموقع', lang: 'EN',
      h1: 'فاتورة أو عرض سعر، جاهزين للطباعة في دقيقتين',
      heroSub: 'تكتب بياناتك مرة واحدة، تختار القالب، وتنزّل PDF نضيف بالعربي أو بالإنجليزي. كل حاجة بتحصل جوه المتصفح بتاعك.',
      chip1: 'من غير حساب ولا تسجيل', chip2: 'مفيش رفع ولا سيرفر', chip3: 'PDF بجودة طباعة A4', chip4: 'بيشتغل على الموبايل',
      demoLead: 'دي فاتورة نموذج',
      demoText: 'عدّل فيها براحتك، أو ابدأ فاتورتك من الصفر.',
      demoBtn: 'ابدأ فاتورتي', demoHide: 'سيب النموذج',
      tabEdit: 'تعديل', tabView: 'معاينة',
      s1: 'بيانات شركتك', s1h: 'بتتحفظ على جهازك',
      fName: 'اسم الشركة', fNameP: 'مثال: مؤسسة النيل للتوريدات',
      fLegal: 'النشاط أو الاسم القانوني', fLegalP: 'اختياري',
      fAddr: 'العنوان', fAddrP: 'الشارع، المدينة، المحافظة',
      fPhone: 'الهاتف', fEmail: 'البريد الإلكتروني', fTax: 'الرقم الضريبي',
      fLogo: 'الشعار', logoPick: 'ارفع شعار', logoRemove: 'شيل الشعار', logoHint: 'من جهازك، وبيفضل في المتصفح',
      s2: 'العميل', cPick: 'عميل محفوظ', cPickNone: 'عميل جديد',
      cName: 'اسم العميل', cAddr: 'العنوان', cPhone: 'الهاتف', cTax: 'الرقم الضريبي',
      cSave: 'احفظ العميل', cSaved: 'اتحفظ', cDel: 'امسح العميل',
      s3: 'المستند', dType: 'نوع المستند', typeInvoice: 'فاتورة', typeQuote: 'عرض سعر',
      dNo: 'رقم المستند', dDate: 'التاريخ', dDue: 'تاريخ الاستحقاق', dValid: 'صلاحية العرض حتى',
      dCurrency: 'العملة', dRef: 'المرجع / أمر الشراء', dRefP: 'اختياري',
      s4: 'السطور', s4h: 'الوصف، الكمية، السعر، الخصم، الضريبة',
      lDesc: 'الوصف', lDescP: 'اسم الصنف أو الخدمة', lQty: 'الكمية', lPrice: 'سعر الوحدة', lDisc: 'خصم %', lTax: 'ضريبة %',
      addLine: 'أضف سطر', up: 'فوق', down: 'تحت', del: 'احذف',
      s5: 'الإجماليات والملاحظات', sub: 'الإجمالي قبل الضريبة', disc: 'الخصم', tax: 'الضريبة', total: 'الإجمالي',
      dNotes: 'ملاحظات', dNotesP: 'أي تفاصيل تحب تظهر تحت الفاتورة', dTerms: 'الشروط والأحكام',
      tplLabel: 'القالب', accLabel: 'اللون', zoomFit: 'ملء العرض', zoomFull: 'الحجم الكامل',
      printBtn: 'طباعة / حفظ PDF', printHint: 'هتفتح نافذة الطباعة: اختار «حفظ كـ PDF». على الآيفون: مشاركة ← طباعة.',
      newBtn: 'فاتورة جديدة', newConfirm: 'تبدأ فاتورة جديدة؟ اللي مكتوب هيتشال.',
      docInvoice: 'فاتورة', docQuote: 'عرض سعر',
      billTo: 'فاتورة إلى', quoteTo: 'مقدمة إلى',
      lblDate: 'التاريخ', lblDue: 'تاريخ الاستحقاق', lblValid: 'صالحة حتى', lblCurrency: 'العملة', lblRef: 'المرجع',
      thNo: '#', thDesc: 'الوصف', thQty: 'الكمية', thPrice: 'سعر الوحدة', thDisc: 'خصم', thTax: 'ضريبة', thTotal: 'الإجمالي',
      lblNotes: 'ملاحظات', lblTerms: 'الشروط والأحكام',
      wordsPrefix: 'فقط', wordsSuffix: 'لا غير',
      signSeller: 'توقيع البائع', signClient: 'توقيع العميل', signStamp: 'الختم',
      taxNoL: 'الرقم الضريبي', phoneL: 'هاتف', thanks: 'شكراً لتعاملكم معنا.',
      erpK: 'النظام الكامل', erpTitle: 'فاتورة واحدة سهلة. شهر كامل محتاج نظام.',
      erpBody: 'TANTAWE ERP: فواتير ومخازن وحسابات وموارد بشرية في نظام واحد، بضريبة وسطور وطباعة زي دي بالظبط.',
      erpGo: 'شوف النظام', footNote: 'أداة من TANTAWE · بتشتغل بالكامل في المتصفح.',
      storageWarn: 'المتصفح مش بيسمح بالتخزين هنا، فالشغل مش هيتحفظ بعد الريفريش.',
      savedOk: 'اتحفظ', clientSaved: 'العميل اتحفظ', clientDel: 'العميل اتمسح', logoBig: 'الصورة كبيرة، جرّب صورة أصغر',
      emptyClient: 'اكتب اسم العميل الأول', pdfTip: 'لو ظهرت نافذة الطباعة، اختار «حفظ كـ PDF».'
    },
    en: {
      pageTitle: 'Arabic invoice & quotation PDF maker — TANTAWE',
      navTools: 'Tools', navSite: 'Site', lang: 'ع',
      h1: 'An invoice or a quotation, print-ready in two minutes',
      heroSub: 'Type your details once, pick a template, download a clean PDF in Arabic or English. Everything runs inside your browser.',
      chip1: 'No account, no sign-up', chip2: 'No upload, no server', chip3: 'A4 print quality PDF', chip4: 'Built for phones',
      demoLead: 'This is a sample invoice',
      demoText: 'Edit it freely, or start your own from scratch.',
      demoBtn: 'Start my invoice', demoHide: 'Keep the sample',
      tabEdit: 'Edit', tabView: 'Preview',
      s1: 'Your company', s1h: 'Saved on this device',
      fName: 'Company name', fNameP: 'e.g. Nile Supplies',
      fLegal: 'Trade name or legal name', fLegalP: 'optional',
      fAddr: 'Address', fAddrP: 'Street, city, governorate',
      fPhone: 'Phone', fEmail: 'Email', fTax: 'Tax registration no.',
      fLogo: 'Logo', logoPick: 'Upload logo', logoRemove: 'Remove', logoHint: 'From your device, kept in the browser',
      s2: 'Client', cPick: 'Saved client', cPickNone: 'New client',
      cName: 'Client name', cAddr: 'Address', cPhone: 'Phone', cTax: 'Tax no.',
      cSave: 'Save client', cSaved: 'Saved', cDel: 'Delete client',
      s3: 'Document', dType: 'Document type', typeInvoice: 'Invoice', typeQuote: 'Quotation',
      dNo: 'Number', dDate: 'Date', dDue: 'Due date', dValid: 'Valid until',
      dCurrency: 'Currency', dRef: 'Reference / PO', dRefP: 'optional',
      s4: 'Lines', s4h: 'Description, quantity, price, discount, tax',
      lDesc: 'Description', lDescP: 'Item or service', lQty: 'Qty', lPrice: 'Unit price', lDisc: 'Disc %', lTax: 'Tax %',
      addLine: 'Add line', up: 'Move up', down: 'Move down', del: 'Delete',
      s5: 'Totals and notes', sub: 'Subtotal', disc: 'Discount', tax: 'Tax', total: 'Total',
      dNotes: 'Notes', dNotesP: 'Anything that should show under the invoice', dTerms: 'Terms and conditions',
      tplLabel: 'Template', accLabel: 'Accent', zoomFit: 'Fit width', zoomFull: 'Full size',
      printBtn: 'Print / Save PDF', printHint: 'The print window opens: choose “Save as PDF”. On iPhone: Share → Print.',
      newBtn: 'New invoice', newConfirm: 'Start a new invoice? What you typed will be cleared.',
      docInvoice: 'INVOICE', docQuote: 'QUOTATION',
      billTo: 'Bill to', quoteTo: 'Prepared for',
      lblDate: 'Date', lblDue: 'Due date', lblValid: 'Valid until', lblCurrency: 'Currency', lblRef: 'Reference',
      thNo: '#', thDesc: 'Description', thQty: 'Qty', thPrice: 'Unit price', thDisc: 'Disc.', thTax: 'Tax', thTotal: 'Amount',
      lblNotes: 'Notes', lblTerms: 'Terms and conditions',
      wordsPrefix: 'Only', wordsSuffix: 'only',
      signSeller: 'Authorised signature', signClient: 'Client signature', signStamp: 'Stamp',
      taxNoL: 'Tax no.', phoneL: 'Tel', thanks: 'Thank you for your business.',
      erpK: 'The full system', erpTitle: 'One invoice is easy. A whole month needs a system.',
      erpBody: 'TANTAWE ERP: invoicing, inventory, accounting and HR in one system, with the same tax, lines and print quality.',
      erpGo: 'See the system', footNote: 'A TANTAWE tool · runs entirely in your browser.',
      storageWarn: 'This browser blocks local storage, so your work will not survive a refresh.',
      savedOk: 'Saved', clientSaved: 'Client saved', clientDel: 'Client deleted', logoBig: 'That image is too large, try a smaller one',
      emptyClient: 'Type the client name first', pdfTip: 'In the print window, choose “Save as PDF”.'
    }
  };
  function T(k) { return (L[S.ui.lang] && L[S.ui.lang][k]) || L.ar[k] || k; }

  /* ---------------- money words ---------------- */
  var AR_ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  var AR_TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var AR_HUND = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];

  function arGroup(v, idafa) {
    var out = [], h = Math.floor(v / 100), r = v % 100;
    if (h) out.push(h === 2 && idafa && r === 0 ? 'مئتا' : AR_HUND[h]);
    if (r) {
      if (r < 10) out.push(AR_ONES[r]);
      else if (r < 20) out.push(AR_TEENS[r - 10]);
      else {
        var t = Math.floor(r / 10), o = r % 10;
        out.push(o ? AR_ONES[o] + ' و' + AR_TENS[t] : AR_TENS[t]);
      }
    }
    return out.join(' و');
  }
  var SCALES = [
    { div: 1e9, one: 'مليار', two: 'ملياران', few: 'مليارات', many: 'ملياراً', id: 'مليار' },
    { div: 1e6, one: 'مليون', two: 'مليونان', few: 'ملايين', many: 'مليوناً', id: 'مليون' },
    { div: 1e3, one: 'ألف', two: 'ألفان', few: 'آلاف', many: 'ألفاً', id: 'ألف' }
  ];
  function arWords(n) {
    n = Math.floor(Math.abs(n));
    if (!n) return 'صفر';
    var parts = [];
    for (var i = 0; i < SCALES.length; i++) {
      var s = SCALES[i], v = Math.floor(n / s.div);
      if (!v) continue;
      n = n % s.div;
      if (v === 1) parts.push(s.one);
      else if (v === 2) parts.push(s.two);
      else if (v <= 10) parts.push(arGroup(v) + ' ' + s.few);
      else if (v % 100 === 0) parts.push(arGroup(v, true) + ' ' + s.id);
      else parts.push(arGroup(v) + ' ' + s.many);
    }
    if (n) parts.push(arGroup(n));
    return parts.join(' و');
  }
  var EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function enGroup(v) {
    var out = [], h = Math.floor(v / 100), r = v % 100;
    if (h) out.push(EN_ONES[h] + ' hundred' + (r ? ' and' : ''));
    if (r) {
      if (r < 20) out.push(EN_ONES[r]);
      else {
        var t = Math.floor(r / 10), o = r % 10;
        out.push(EN_TENS[t] + (o ? '-' + EN_ONES[o] : ''));
      }
    }
    return out.join(' ');
  }
  function enWords(n) {
    n = Math.floor(Math.abs(n));
    if (!n) return 'zero';
    var sc = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']], parts = [];
    sc.forEach(function (p) {
      var v = Math.floor(n / p[0]);
      if (v) { parts.push(enGroup(v) + ' ' + p[1]); n = n % p[0]; }
    });
    if (n) parts.push(enGroup(n));
    return parts.join(' ');
  }

  /* currencies: Arabic needs four forms + a plain form for exact hundreds */
  var CUR = {
    EGP: { sym: 'ج.م', symEn: 'EGP', ar: { one: 'جنيه مصري', dual: 'جنيهان مصريان', few: 'جنيهات مصرية', many: 'جنيهاً مصرياً', plain: 'جنيه مصري' }, sub: { one: 'قرش', dual: 'قرشان', few: 'قروش', many: 'قرشاً', plain: 'قرش' }, en: { one: 'Egyptian pound', many: 'Egyptian pounds', sub: 'piastre', subs: 'piastres' }, arName: 'جنيه مصري', enName: 'EGP — Egyptian pound' },
    SAR: { sym: 'ر.س', symEn: 'SAR', ar: { one: 'ريال سعودي', dual: 'ريالان سعوديان', few: 'ريالات سعودية', many: 'ريالاً سعودياً', plain: 'ريال سعودي' }, sub: { one: 'هللة', dual: 'هللتان', few: 'هللات', many: 'هللة', plain: 'هللة' }, en: { one: 'Saudi riyal', many: 'Saudi riyals', sub: 'halala', subs: 'halalas' }, arName: 'ريال سعودي', enName: 'SAR — Saudi riyal' },
    AED: { sym: 'د.إ', symEn: 'AED', ar: { one: 'درهم إماراتي', dual: 'درهمان إماراتيان', few: 'دراهم إماراتية', many: 'درهماً إماراتياً', plain: 'درهم إماراتي' }, sub: { one: 'فلس', dual: 'فلسان', few: 'فلوس', many: 'فلساً', plain: 'فلس' }, en: { one: 'UAE dirham', many: 'UAE dirhams', sub: 'fils', subs: 'fils' }, arName: 'درهم إماراتي', enName: 'AED — UAE dirham' },
    KWD: { sym: 'د.ك', symEn: 'KWD', ar: { one: 'دينار كويتي', dual: 'ديناران كويتيان', few: 'دنانير كويتية', many: 'ديناراً كويتياً', plain: 'دينار كويتي' }, sub: { one: 'فلس', dual: 'فلسان', few: 'فلوس', many: 'فلساً', plain: 'فلس' }, en: { one: 'Kuwaiti dinar', many: 'Kuwaiti dinars', sub: 'fils', subs: 'fils' }, arName: 'دينار كويتي', enName: 'KWD — Kuwaiti dinar' },
    QAR: { sym: 'ر.ق', symEn: 'QAR', ar: { one: 'ريال قطري', dual: 'ريالان قطريان', few: 'ريالات قطرية', many: 'ريالاً قطرياً', plain: 'ريال قطري' }, sub: { one: 'درهم', dual: 'درهمان', few: 'دراهم', many: 'درهماً', plain: 'درهم' }, en: { one: 'Qatari riyal', many: 'Qatari riyals', sub: 'dirham', subs: 'dirhams' }, arName: 'ريال قطري', enName: 'QAR — Qatari riyal' },
    JOD: { sym: 'د.أ', symEn: 'JOD', ar: { one: 'دينار أردني', dual: 'ديناران أردنيان', few: 'دنانير أردنية', many: 'ديناراً أردنياً', plain: 'دينار أردني' }, sub: { one: 'قرش', dual: 'قرشان', few: 'قروش', many: 'قرشاً', plain: 'قرش' }, en: { one: 'Jordanian dinar', many: 'Jordanian dinars', sub: 'piastre', subs: 'piastres' }, arName: 'دينار أردني', enName: 'JOD — Jordanian dinar' },
    MAD: { sym: 'د.م', symEn: 'MAD', ar: { one: 'درهم مغربي', dual: 'درهمان مغربيان', few: 'دراهم مغربية', many: 'درهماً مغربياً', plain: 'درهم مغربي' }, sub: { one: 'سنتيم', dual: 'سنتيمان', few: 'سنتيمات', many: 'سنتيماً', plain: 'سنتيم' }, en: { one: 'Moroccan dirham', many: 'Moroccan dirhams', sub: 'centime', subs: 'centimes' }, arName: 'درهم مغربي', enName: 'MAD — Moroccan dirham' },
    USD: { sym: '$', symEn: '$', ar: { one: 'دولار أمريكي', dual: 'دولاران أمريكيان', few: 'دولارات أمريكية', many: 'دولاراً أمريكياً', plain: 'دولار أمريكي' }, sub: { one: 'سنت', dual: 'سنتان', few: 'سنتات', many: 'سنتاً', plain: 'سنت' }, en: { one: 'US dollar', many: 'US dollars', sub: 'cent', subs: 'cents' }, arName: 'دولار أمريكي', enName: 'USD — US dollar' },
    EUR: { sym: '€', symEn: '€', ar: { one: 'يورو', dual: 'يوروان', few: 'يوروهات', many: 'يورو', plain: 'يورو' }, sub: { one: 'سنت', dual: 'سنتان', few: 'سنتات', many: 'سنتاً', plain: 'سنت' }, en: { one: 'euro', many: 'euros', sub: 'cent', subs: 'cents' }, arName: 'يورو', enName: 'EUR — euro' },
    GBP: { sym: '£', symEn: '£', ar: { one: 'جنيه إسترليني', dual: 'جنيهان إسترلينيان', few: 'جنيهات إسترلينية', many: 'جنيهاً إسترلينياً', plain: 'جنيه إسترليني' }, sub: { one: 'بنس', dual: 'بنسان', few: 'بنسات', many: 'بنساً', plain: 'بنس' }, en: { one: 'pound sterling', many: 'pounds sterling', sub: 'penny', subs: 'pence' }, arName: 'جنيه إسترليني', enName: 'GBP — pound sterling' }
  };
  var SUB_DIGITS = { EGP: 2, SAR: 2, AED: 2, KWD: 3, QAR: 2, JOD: 3, MAD: 2, USD: 2, EUR: 2, GBP: 2 };

  /* ---------------- state ---------------- */
  var S = null, saveTimer = null, storageOK = true;

  function todayISO() {
    var d = new Date(), m = ('0' + (d.getMonth() + 1)).slice(-2), day = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function addDays(iso, n) {
    var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function nextNo(type, seq) {
    var y = new Date().getFullYear();
    return (type === 'quote' ? 'QT-' : 'INV-') + y + '-' + ('000' + (seq || 1)).slice(-4);
  }
  function blankState() {
    return {
      ui: { lang: 'ar', tpl: 'khatt', acc: 'blue', zoom: false, view: 'edit', demo: false },
      seq: 1,
      company: { name: '', legal: '', addr: '', phone: '', email: '', tax: '', logo: '' },
      client: { name: '', addr: '', phone: '', tax: '' },
      doc: { type: 'invoice', no: nextNo('invoice', 1), date: todayISO(), due: addDays(todayISO(), 15), currency: 'EGP', ref: '', notes: '', terms: '' },
      lines: [{ d: '', q: '1', p: '', dp: '', tp: '14' }],
      clients: []
    };
  }
  function sampleState(lang) {
    var s = blankState();
    s.ui.demo = true;
    if (lang === 'en') {
      s.company = {
        name: 'Nile Supplies Co.',
        legal: 'Printing, signage and advertising services',
        addr: '15 El Galaa St, Downtown, Cairo',
        phone: '0100 123 4567',
        email: 'hello@nile-supplies.com',
        tax: '300-123-456-789',
        logo: ''
      };
      s.client = {
        name: 'Horizon Engineering Consultants',
        addr: '22 Mostafa El Nahas St, Nasr City, Cairo',
        phone: '0122 987 6543',
        tax: '300-987-654-321'
      };
      s.doc.date = todayISO();
      s.doc.due = addDays(todayISO(), 15);
      s.doc.no = nextNo('invoice', 42);
      s.doc.notes = 'Prices exclude any government fees or licensing charges.';
      s.doc.terms = 'Payment within 15 days of the invoice date.\nBank transfer to the company account at Banque Misr, Downtown branch.';
      s.lines = [
        { d: 'Full brand identity (logo, colour system, usage guide)', q: '1', p: '12000', dp: '', tp: '14' },
        { d: 'Social media campaign management, per month', q: '3', p: '4500', dp: '10', tp: '14' },
        { d: 'Studio product photography, per image', q: '20', p: '150', dp: '', tp: '14' },
        { d: 'Website support and maintenance', q: '1', p: '2500', dp: '', tp: '14' }
      ];
      s.clients = [{ name: s.client.name, addr: s.client.addr, phone: s.client.phone, tax: s.client.tax }];
      return s;
    }
    s.company = {
      name: 'مؤسسة النيل للتوريدات',
      legal: 'توريدات وأعمال دعاية وإعلان',
      addr: '15 شارع الجلاء، وسط البلد، القاهرة',
      phone: '0100 123 4567',
      email: 'hello@nile-supplies.com',
      tax: '300-123-456-789',
      logo: ''
    };
    s.client = {
      name: 'شركة الأفق للاستشارات الهندسية',
      addr: '22 شارع مصطفى النحاس، مدينة نصر، القاهرة',
      phone: '0122 987 6543',
      tax: '300-987-654-321'
    };
    s.doc.date = todayISO();
    s.doc.due = addDays(todayISO(), 15);
    s.doc.no = nextNo('invoice', 42);
    s.doc.notes = 'الأسعار لا تشمل أي مصاريف حكومية أو رسوم ترخيص.';
    s.doc.terms = 'السداد خلال 15 يوم من تاريخ الفاتورة.\nالتحويل على حساب الشركة لدى بنك مصر — فرع وسط البلد.';
    s.lines = [
      { d: 'تصميم هوية بصرية كاملة (شعار، ألوان، دليل استخدام)', q: '1', p: '12000', dp: '', tp: '14' },
      { d: 'إدارة حملة إعلانية على السوشيال ميديا — شهرياً', q: '3', p: '4500', dp: '10', tp: '14' },
      { d: 'تصوير منتجات داخل الاستوديو (للصورة)', q: '20', p: '150', dp: '', tp: '14' },
      { d: 'دعم فني وصيانة الموقع', q: '1', p: '2500', dp: '', tp: '14' }
    ];
    s.clients = [{ name: s.client.name, addr: s.client.addr, phone: s.client.phone, tax: s.client.tax }];
    return s;
  }
  function longSample() {
    var s = sampleState();
    var items = ['أعمال توريد وتركيب لوحات إعلانية خارجية', 'تصميم وإخراج مطبوعات (بروشور 16 صفحة)', 'إدارة حسابات السوشيال ميديا شهرياً',
      'تصوير فيديو تعريفي للشركة', 'استضافة سنوية وسيرفر بريد', 'صيانة دورية لأجهزة الحاسب', 'تدريب فريق المبيعات (يوم كامل)',
      'كتابة محتوى تسويقي (مقالة)', 'تحسين محركات البحث SEO — باقة شهرية', 'تركيب شبكة داخلية وكاميرات مراقبة'];
    var out = [];
    for (var i = 0; i < 40; i++) {
      out.push({
        d: items[i % items.length] + ' — دفعة ' + (Math.floor(i / items.length) + 1) + ' (' + (i + 1) + ')',
        q: String(1 + (i % 4)), p: String(750 + (i % 9) * 430), dp: i % 7 === 3 ? '5' : '', tp: '14'
      });
    }
    s.lines = out;
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.doc || !o.company) return null;
      var base = blankState();
      base.ui = Object.assign(base.ui, o.ui || {});
      base.company = Object.assign(base.company, o.company || {});
      base.client = Object.assign(base.client, o.client || {});
      base.doc = Object.assign(base.doc, o.doc || {});
      base.lines = (o.lines && o.lines.length) ? o.lines : base.lines;
      base.clients = o.clients || [];
      base.seq = o.seq || 1;
      return base;
    } catch (e) { return null; }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(S)); }
      catch (e) {
        storageOK = false;
        var w = $('#storeWarn'); if (w) w.hidden = false;
      }
    }, 220);
  }
  function setPath(path, val) {
    var parts = path.split('.'), o = S;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = val;
  }
  function getPath(path) {
    var parts = path.split('.'), o = S;
    for (var i = 0; i < parts.length; i++) { if (o == null) return ''; o = o[parts[i]]; }
    return o == null ? '' : o;
  }

  /* ---------------- numbers ---------------- */
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function factor() { return Math.pow(10, SUB_DIGITS[S.doc.currency] || 2); }
  function fmtMoney(minor) {
    var f = factor(), v = minor / f, d = SUB_DIGITS[S.doc.currency] || 2;
    var neg = v < 0, s = Math.abs(v).toFixed(d), p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + p.join('.');
  }
  function fmtQty(q) {
    var n = num(q);
    return (Math.abs(n - Math.round(n)) < 1e-9) ? String(Math.round(n)) : String(+(n.toFixed(3)));
  }
  function calc() {
    var f = factor(), subtotal = 0, disc = 0, tax = 0, total = 0, gross = 0;
    var rows = S.lines.map(function (l) {
      var g = Math.round(num(l.q) * num(l.p) * f);
      var dp = Math.min(100, Math.max(0, num(l.dp)));
      var dd = Math.round(g * dp / 100);
      var net = g - dd;
      var tp = Math.min(100, Math.max(0, num(l.tp)));
      var tx = Math.round(net * tp / 100);
      gross += g; subtotal += net; disc += dd; tax += tx; total += net + tx;
      return { g: g, dd: dd, net: net, tx: tx, tot: net + tx, dp: dp, tp: tp };
    });
    return { rows: rows, gross: gross, subtotal: subtotal, disc: disc, tax: tax, total: total };
  }
  function arMoneyWords(n, forms) {
    if (n === 1) return forms.one + ' واحد';
    if (n === 2) return forms.dual;
    var t = n % 100, w = arWords(n);
    if (t >= 3 && t <= 10) return w + ' ' + forms.few;
    if (t === 0 || t === 1 || t === 2) return w + ' ' + forms.plain;
    return w + ' ' + forms.many;
  }
  function wordsFor(minor) {
    var cur = CUR[S.doc.currency] || CUR.EGP, f = factor();
    var whole = Math.floor(minor / f), sub = minor - whole * f;
    if (S.ui.lang === 'en') {
      var s = enWords(whole) + ' ' + (whole === 1 ? cur.en.one : cur.en.many);
      if (sub) s += ' and ' + enWords(sub) + ' ' + (sub === 1 ? cur.en.sub : cur.en.subs);
      return s.charAt(0).toUpperCase() + s.slice(1) + ' only';
    }
    var out = arMoneyWords(whole, cur.ar);
    if (sub) out += ' و' + arMoneyWords(sub, cur.sub);
    return 'فقط ' + out + ' لا غير';
  }
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fmtDate(iso) {
    if (!iso) return '—';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    var y = +p[0], m = +p[1] - 1, d = +p[2];
    return S.ui.lang === 'ar' ? (d + ' ' + AR_MONTHS[m] + ' ' + y) : (d + ' ' + EN_MONTHS[m] + ' ' + y);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ---------------- sheet ---------------- */
  var SVG = {
    up: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12V4M4.5 7.5L8 4l3.5 3.5"/></svg>',
    down: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4v8M4.5 8.5L8 12l3.5-3.5"/></svg>',
    del: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8h5.8l.6-8"/></svg>'
  };
  function sheetHTML() {
    var d = S.doc, co = S.company, cl = S.client, t = calc();
    var cur = CUR[d.currency] || CUR.EGP;
    var typeLbl = d.type === 'quote' ? T('docQuote') : T('docInvoice');
    var partyLbl = d.type === 'quote' ? T('quoteTo') : T('billTo');
    var dueLbl = d.type === 'quote' ? T('lblValid') : T('lblDue');
    var due = d.type === 'quote' ? (d.due || '') : (d.due || '');

    var logo = co.logo ? '<img class="d-logo" src="' + co.logo + '" alt="">' : '';
    var meta = [];
    if (co.addr) meta.push('<span>' + esc(co.addr) + '</span>');
    if (co.phone) meta.push('<span class="mono" dir="ltr">' + esc(co.phone) + '</span>');
    if (co.email) meta.push('<span class="mono" dir="ltr">' + esc(co.email) + '</span>');
    var taxL = co.tax ? '<div class="co-meta"><span>' + T('taxNoL') + ': <span class="mono" dir="ltr">' + esc(co.tax) + '</span></span></div>' : '';

    var rows = '', n = 0;
    S.lines.forEach(function (l, i) {
      if (!String(l.d).trim() && !num(l.p)) return;
      var r = t.rows[i]; n++;
      rows += '<tr>' +
        '<td class="c-num"><span class="n">' + n + '</span></td>' +
        '<td class="d-desc">' + esc(l.d).replace(/\n/g, '<br>') + '</td>' +
        '<td class="c-num"><span class="n">' + fmtQty(l.q) + '</span></td>' +
        '<td class="c-num"><span class="n">' + fmtMoney(Math.round(num(l.p) * factor())) + '</span></td>' +
        '<td class="c-num"><span class="n">' + (r.dp > 0 ? fmtQty(r.dp) + '%' : '—') + '</span></td>' +
        '<td class="c-num"><span class="n">' + (r.tp > 0 ? fmtQty(r.tp) + '%' : '—') + '</span></td>' +
        '<td class="c-num"><span class="n"><b>' + fmtMoney(r.tot) + '</b></span></td>' +
        '</tr>';
    });
    if (!rows) {
      rows = '<tr><td class="c-num"><span class="n">1</span></td><td class="d-desc" style="color:#B9B3A4">' +
        esc(T('lDescP')) + '</td><td class="c-num">—</td><td class="c-num">—</td><td class="c-num">—</td>' +
        '<td class="c-num">—</td><td class="c-num">—</td></tr>';
    }

    var totals =
      '<div class="r"><span>' + T('sub') + '</span><b class="n">' + fmtMoney(t.subtotal) + '</b></div>' +
      (t.disc ? '<div class="r"><span>' + T('disc') + '</span><b class="n">− ' + fmtMoney(t.disc) + '</b></div>' : '') +
      '<div class="r"><span>' + T('tax') + '</span><b class="n">' + fmtMoney(t.tax) + '</b></div>' +
      '<div class="r big"><span>' + T('total') + '</span><b class="n">' + fmtMoney(t.total) + ' ' + esc(S.ui.lang === 'en' ? cur.symEn : cur.sym) + '</b></div>';

    var party = '<div class="party">' +
      '<span class="lab">' + partyLbl + '</span>' +
      '<div class="party-name">' + (esc(cl.name) || '<span style="color:#B9B3A4">' + esc(T('cName')) + '</span>') + '</div>' +
      (cl.addr ? '<div class="party-line">' + esc(cl.addr) + '</div>' : '') +
      (cl.phone ? '<div class="party-line"><span class="mono" dir="ltr">' + esc(cl.phone) + '</span></div>' : '') +
      (cl.tax ? '<div class="party-line">' + T('taxNoL') + ': <span class="mono" dir="ltr">' + esc(cl.tax) + '</span></div>' : '') +
      '</div>';

    var dates = '<div class="d-dates">' +
      '<div class="kv"><span>' + T('lblDate') + '</span><b>' + fmtDate(d.date) + '</b></div>' +
      '<div class="kv"><span>' + dueLbl + '</span><b>' + fmtDate(due) + '</b></div>' +
      '<div class="kv"><span>' + T('lblCurrency') + '</span><b>' + esc(S.ui.lang === 'ar' ? cur.arName : cur.en.one.charAt(0).toUpperCase() + cur.en.one.slice(1)) + '</b></div>' +
      (d.ref ? '<div class="kv"><span>' + T('lblRef') + '</span><b class="mono" dir="ltr">' + esc(d.ref) + '</b></div>' : '') +
      '</div>';

    var notes = d.notes ? '<div class="d-note"><b>' + T('lblNotes') + '</b>' + esc(d.notes).replace(/\n/g, '<br>') + '</div>' : '';
    var terms = d.terms ? '<div class="d-note"><b>' + T('lblTerms') + '</b>' + esc(d.terms).replace(/\n/g, '<br>') + '</div>' : '';

    return '' +
      '<div class="d-head">' +
        '<div class="d-co">' + logo +
          '<div>' +
            '<div class="co-name">' + (esc(co.name) || '<span style="color:#B9B3A4">' + esc(T('fName')) + '</span>') + '</div>' +
            (co.legal ? '<div class="co-legal">' + esc(co.legal) + '</div>' : '') +
            (meta.length ? '<div class="co-meta">' + meta.join(' · ') + '</div>' : '') +
            taxL +
          '</div>' +
        '</div>' +
        '<div class="d-id">' +
          '<div class="d-type">' + typeLbl + '</div>' +
          '<div class="d-no"><span class="n">' + esc(d.no) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="d-tick"></div>' +
      '<div class="d-parties">' + party + dates + '</div>' +
      '<table class="d-table">' +
        '<colgroup><col style="width:7%"><col style="width:33%"><col style="width:10%"><col style="width:15%"><col style="width:10%"><col style="width:10%"><col style="width:15%"></colgroup>' +
        '<thead><tr>' +
          '<th class="c-num">' + T('thNo') + '</th><th>' + T('thDesc') + '</th>' +
          '<th class="c-num">' + T('thQty') + '</th><th class="c-num">' + T('thPrice') + '</th>' +
          '<th class="c-num">' + T('thDisc') + '</th><th class="c-num">' + T('thTax') + '</th>' +
          '<th class="c-num">' + T('thTotal') + '</th>' +
        '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>' +
      '<div class="d-bottom">' +
        '<div>' +
          '<div class="d-words">' + esc(wordsFor(t.total)) + '</div>' +
          notes + terms +
        '</div>' +
        '<div class="d-tot">' + totals + '</div>' +
      '</div>' +
      '<div class="d-foot">' +
        '<div class="d-sign"><div>' + T('signSeller') + '</div><div>' + T('signClient') + '</div><div>' + T('signStamp') + '</div></div>' +
        '<div class="d-thanks">' + T('thanks') + '</div>' +
      '</div>';
  }

  var MM = 3.7795275591;
  function updateGuides() {
    var sheet = $('#sheet'), holder = $('#holder');
    if (!sheet) return;
    $$('.guide', sheet).forEach(function (g) { g.remove(); });
    var first = 14 * MM, pageH = 269 * MM;
    var h = sheet.scrollHeight;
    var pages = Math.max(1, Math.ceil((h - 2 * 14 * MM) / pageH));
    for (var i = 1; i < pages; i++) {
      var g = document.createElement('div');
      g.className = 'guide';
      g.style.top = (first + i * pageH) + 'px';
      g.innerHTML = '<span>' + (S.ui.lang === 'ar' ? 'صفحة ' : 'page ') + (i + 1) + '</span>';
      sheet.appendChild(g);
    }
    sheet.classList.toggle('guides-on', pages > 1);
  }
  function fitStage() {
    var stage = $('#stage'), holder = $('#holder'), sheet = $('#sheet');
    if (!stage || !sheet) return;
    var cs = getComputedStyle(stage);
    var ph = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var pv = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var w = sheet.offsetWidth || 794;
    var avail = Math.max(160, stage.clientWidth - ph);
    var zoom = !!S.ui.zoom;
    var scale = zoom ? 1 : Math.min(1, avail / w);
    holder.style.transform = 'scale(' + scale + ')';
    stage.classList.toggle('zoom', zoom);
    if (zoom) stage.style.height = '';
    else stage.style.height = Math.round(sheet.offsetHeight * scale + pv) + 'px';
  }
  function renderSheet() {
    var sheet = $('#sheet');
    sheet.className = 'sheet tpl-' + S.ui.tpl + ' acc-' + S.ui.acc;
    sheet.setAttribute('dir', S.ui.lang === 'ar' ? 'rtl' : 'ltr');
    sheet.setAttribute('lang', S.ui.lang);
    sheet.innerHTML = sheetHTML();
    updateGuides();
    fitStage();
  }

  /* ---------------- editor ---------------- */
  function lineField(key, label, val, i, step) {
    return '<label class="f"><label for="lf-' + key + '-' + i + '">' + label + '</label>' +
      '<input id="lf-' + key + '-' + i + '" type="number" inputmode="decimal" step="' + (step || 'any') + '"' +
      ' data-lf="' + key + '" data-i="' + i + '" value="' + esc(val) + '"></label>';
  }
  function renderLines() {
    var box = $('#lines'), t = calc();
    box.innerHTML = S.lines.map(function (l, i) {
      return '<div class="line" data-i="' + i + '">' +
        '<div class="line-top">' +
          '<span class="line-no">' + (i + 1) + '</span>' +
          '<input class="desc" type="text" data-lf="d" data-i="' + i + '" placeholder="' + esc(T('lDescP')) + '" value="' + esc(l.d) + '">' +
          '<div class="line-acts">' +
            '<button class="icon-btn" data-act="up" data-i="' + i + '" title="' + T('up') + '" aria-label="' + T('up') + '"' + (i === 0 ? ' disabled' : '') + '>' + SVG.up + '</button>' +
            '<button class="icon-btn" data-act="down" data-i="' + i + '" title="' + T('down') + '" aria-label="' + T('down') + '"' + (i === S.lines.length - 1 ? ' disabled' : '') + '>' + SVG.down + '</button>' +
            '<button class="icon-btn" data-act="del" data-i="' + i + '" title="' + T('del') + '" aria-label="' + T('del') + '">' + SVG.del + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="line-grid">' +
          lineField('q', T('lQty'), l.q, i, 'any') +
          lineField('p', T('lPrice'), l.p, i, 'any') +
          lineField('dp', T('lDisc'), l.dp, i, 'any') +
          lineField('tp', T('lTax'), l.tp, i, 'any') +
          '<div class="line-sum" id="lsum-' + i + '">' + T('thTotal') + ' <b class="n">' + fmtMoney(t.rows[i].tot) + '</b></div>' +
        '</div>' +
        '</div>';
    }).join('');
  }
  function renderSummary() {
    var t = calc();
    $('#sumSub').textContent = fmtMoney(t.subtotal);
    $('#sumDisc').textContent = (t.disc ? '− ' : '') + fmtMoney(t.disc);
    $('#sumTax').textContent = fmtMoney(t.tax);
    var c0 = CUR[S.doc.currency] || CUR.EGP;
    $('#sumTotal').textContent = fmtMoney(t.total) + ' ' + (S.ui.lang === 'en' ? c0.symEn : c0.sym);
    $('#sumWords').textContent = wordsFor(t.total);
    $('#sumDiscRow').hidden = !t.disc;
  }
  function renderClients() {
    var sel = $('#clientPick');
    sel.innerHTML = '<option value="">' + T('cPickNone') + '</option>' +
      S.clients.map(function (c, i) { return '<option value="' + i + '">' + esc(c.name) + '</option>'; }).join('');
    sel.value = '';
    var cur = S.clients.findIndex(function (c) { return c.name === S.client.name; });
    if (cur >= 0) sel.value = String(cur);
  }
  function renderCurrency() {
    var sel = $('#dCurrency');
    sel.innerHTML = Object.keys(CUR).map(function (k) {
      var c = CUR[k];
      return '<option value="' + k + '">' + esc(S.ui.lang === 'ar' ? c.arName : c.enName) + '</option>';
    }).join('');
    sel.value = S.doc.currency;
  }
  function syncFields() {
    $$('[data-f]').forEach(function (el) {
      var v = getPath(el.getAttribute('data-f'));
      el.value = v == null ? '' : v;
    });
    var lg = $('#logoPrev');
    lg.innerHTML = S.company.logo ? '<img src="' + S.company.logo + '" alt="">' : '<span>' + T('fLogo') + '</span>';
    $('#logoRemove').hidden = !S.company.logo;
    $('#docType').value = S.doc.type;
    $('#dueLabel').textContent = S.doc.type === 'quote' ? T('dValid') : T('dDue');
    $('#noteDemo').hidden = !S.ui.demo;
    $('#stage').classList.toggle('zoom', !!S.ui.zoom);
    $$('.tpl-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tpl') === S.ui.tpl ? 'true' : 'false'); });
    $$('.acc-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-acc') === S.ui.acc ? 'true' : 'false'); });
    $('#zoomBtn').textContent = S.ui.zoom ? T('zoomFit') : T('zoomFull');
    var w = $('#storeWarn'); if (w) w.hidden = storageOK;
  }
  function applyLang() {
    var lang = S.ui.lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = T('pageTitle');
    $$('[data-t]').forEach(function (el) { el.textContent = T(el.getAttribute('data-t')); });
    $$('[data-tp]').forEach(function (el) { el.setAttribute('placeholder', T(el.getAttribute('data-tp'))); });
    $('#langBtn').textContent = T('lang');
    renderCurrency();
    renderClients();
    renderLines();
  }
  function renderAll() {
    applyLang();
    syncFields();
    renderSheet();
    renderSummary();
  }

  /* ---------------- toast ---------------- */
  var toastT = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('on'); }, 2400);
  }

  /* ---------------- actions ---------------- */
  function addLine() {
    var lastTax = S.lines.length ? S.lines[S.lines.length - 1].tp : '14';
    S.lines.push({ d: '', q: '1', p: '', dp: '', tp: lastTax });
    renderLines();
    renderSheet();
    save();
    var inputs = $$('#lines .line .desc');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }
  function moveLine(i, dir) {
    var j = i + dir;
    if (j < 0 || j >= S.lines.length) return;
    var a = S.lines[i];
    S.lines[i] = S.lines[j];
    S.lines[j] = a;
    renderLines(); renderSheet(); renderSummary(); save();
  }
  function delLine(i) {
    if (S.lines.length === 1) {
      S.lines[0] = { d: '', q: '1', p: '', dp: '', tp: S.lines[0].tp || '14' };
    } else {
      S.lines.splice(i, 1);
    }
    renderLines(); renderSheet(); renderSummary(); save();
  }
  function startFresh() {
    var ui = S.ui, cur = S.doc.currency;
    S = blankState();
    S.ui = ui; S.ui.demo = false;
    S.doc.currency = cur;
    S.seq = (S.seq || 1);
    renderAll(); save();
  }
  function newDoc() {
    if (!window.confirm(T('newConfirm'))) return;
    var seq = (S.seq || 1) + 1;
    S.seq = seq;
    S.doc = {
      type: S.doc.type, no: nextNo(S.doc.type, seq), date: todayISO(),
      due: addDays(todayISO(), S.doc.type === 'quote' ? 30 : 15),
      currency: S.doc.currency, ref: '', notes: S.doc.notes, terms: S.doc.terms
    };
    S.client = { name: '', addr: '', phone: '', tax: '' };
    S.lines = [{ d: '', q: '1', p: '', dp: '', tp: '14' }];
    S.ui.demo = false;
    renderAll(); save();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function saveClient() {
    var name = String(S.client.name || '').trim();
    if (!name) { toast(T('emptyClient')); return; }
    var rec = { name: name, addr: S.client.addr, phone: S.client.phone, tax: S.client.tax };
    var i = S.clients.findIndex(function (c) { return c.name === name; });
    if (i >= 0) S.clients[i] = rec; else S.clients.push(rec);
    renderClients();
    $('#clientPick').value = String(S.clients.findIndex(function (c) { return c.name === name; }));
    save();
    toast(T('clientSaved'));
  }
  function delClient() {
    var name = String(S.client.name || '').trim();
    var i = S.clients.findIndex(function (c) { return c.name === name; });
    if (i >= 0) { S.clients.splice(i, 1); renderClients(); save(); toast(T('clientDel')); }
  }
  function onLogo(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast(T('logoBig')); return; }
    var r = new FileReader();
    r.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var maxW = 560, maxH = 280;
        var sc = Math.min(1, maxW / img.width, maxH / img.height);
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * sc));
        c.height = Math.max(1, Math.round(img.height * sc));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var url;
        try { url = c.toDataURL('image/png'); } catch (err) { toast(T('logoBig')); return; }
        if (url.length > 900000) { toast(T('logoBig')); return; }
        S.company.logo = url;
        syncFields(); renderSheet(); save();
      };
      img.src = e.target.result;
    };
    r.readAsDataURL(file);
  }

  /* ---------------- events ---------------- */
  function bind() {
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t.hasAttribute && t.hasAttribute('data-f')) {
        setPath(t.getAttribute('data-f'), t.value);
        S.ui.edited = true;
        if (S.ui.demo) { S.ui.demo = false; var dn = $('#noteDemo'); if (dn) dn.hidden = true; }
        if (t.getAttribute('data-f') === 'doc.type') { }
        save(); renderSheet();
        return;
      }
      if (t.hasAttribute && t.hasAttribute('data-lf')) {
        var i = +t.getAttribute('data-i'), k = t.getAttribute('data-lf');
        S.lines[i][k] = t.value;
        S.ui.edited = true;
        if (S.ui.demo) { S.ui.demo = false; var dn2 = $('#noteDemo'); if (dn2) dn2.hidden = true; }
        var tt = calc();
        var el = $('#lsum-' + i);
        if (el) el.innerHTML = T('thTotal') + ' <b class="n">' + fmtMoney(tt.rows[i].tot) + '</b>';
        renderSummary(); renderSheet(); save();
      }
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'docType') {
        S.doc.type = t.value;
        $('#dueLabel').textContent = t.value === 'quote' ? T('dValid') : T('dDue');
        save(); renderSheet();
      } else if (t.id === 'dCurrency') {
        S.doc.currency = t.value;
        renderLines(); save(); renderSheet(); renderSummary();
      } else if (t.id === 'clientPick') {
        if (t.value === '') return;
        var c = S.clients[+t.value];
        if (c) {
          S.client = { name: c.name, addr: c.addr || '', phone: c.phone || '', tax: c.tax || '' };
          syncFields(); save(); renderSheet();
        }
      } else if (t.id === 'logoFile') {
        onLogo(t.files && t.files[0]);
        t.value = '';
      }
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (b) {
        var i = +b.getAttribute('data-i'), act = b.getAttribute('data-act');
        if (act === 'up') moveLine(i, -1);
        else if (act === 'down') moveLine(i, 1);
        else if (act === 'del') delLine(i);
        return;
      }
      var el = e.target.closest ? e.target.closest('[data-do]') : null;
      if (el) {
        var what = el.getAttribute('data-do');
        if (what === 'add') addLine();
        else if (what === 'print') window.print();
        else if (what === 'new') newDoc();
        else if (what === 'fresh') startFresh();
        else if (what === 'demo-hide') { S.ui.demo = false; $('#noteDemo').hidden = true; save(); }
        else if (what === 'save-client') saveClient();
        else if (what === 'del-client') delClient();
        else if (what === 'logo-remove') { S.company.logo = ''; syncFields(); renderSheet(); save(); }
        else if (what === 'logo-pick') $('#logoFile').click();
        else if (what === 'lang') {
          var next = S.ui.lang === 'ar' ? 'en' : 'ar';
          if (S.ui.demo && !S.ui.edited) {
            var keepUi = S.ui;
            S = sampleState(next);
            S.ui = keepUi;
          }
          S.ui.lang = next;
          renderAll(); save();
        }
        else if (what === 'zoom') { S.ui.zoom = !S.ui.zoom; syncFields(); fitStage(); save(); }
        else if (what === 'view') {
          S.ui.view = what; document.querySelector('.work').classList.remove('mode-edit', 'mode-view');
          document.querySelector('.work').classList.add('mode-' + el.getAttribute('data-view'));
          $$('.tabs button').forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-view') === el.getAttribute('data-view') ? 'true' : 'false'); });
          if (el.getAttribute('data-view') === 'view') { fitStage(); }
        }
        return;
      }
      var tpl = e.target.closest ? e.target.closest('[data-tpl]') : null;
      if (tpl) { S.ui.tpl = tpl.getAttribute('data-tpl'); syncFields(); renderSheet(); save(); return; }
      var acc = e.target.closest ? e.target.closest('[data-acc]') : null;
      if (acc) { S.ui.acc = acc.getAttribute('data-acc'); syncFields(); renderSheet(); save(); return; }
    });
    window.addEventListener('resize', function () { fitStage(); });
    window.addEventListener('beforeprint', function () { fitStage(); });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var q = new URLSearchParams(location.search);
    var saved = load();
    var wantLang = q.get('lang') === 'en' ? 'en' : 'ar';
    if (q.get('demo') === 'long') S = longSample();
    else if (q.get('demo') === '1') S = sampleState(wantLang);
    else S = saved || sampleState(wantLang);
    if (q.get('lang')) S.ui.lang = wantLang;
    if (q.get('tpl')) S.ui.tpl = q.get('tpl');
    if (q.get('acc')) S.ui.acc = q.get('acc');
    if (q.get('view')) S.ui.view = q.get('view') === 'view' ? 'view' : 'edit';
    try { localStorage.setItem('tantawe.invoice.probe', '1'); localStorage.removeItem('tantawe.invoice.probe'); }
    catch (e) { storageOK = false; }
    bind();
    renderAll();
    var wk = document.querySelector('.work');
    wk.classList.remove('mode-edit', 'mode-view');
    wk.classList.add('mode-' + (S.ui.view || 'edit'));
    $$('.tabs button').forEach(function (x) {
      x.setAttribute('aria-selected', x.getAttribute('data-view') === (S.ui.view || 'edit') ? 'true' : 'false');
    });
    setTimeout(fitStage, 60);
    setTimeout(fitStage, 400);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderSheet(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
