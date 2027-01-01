/* EGYPTIAN LEAGUE · الدوري المصري · data: brand, clubs, squads, formations, strings.
   RENAME IN ONE PLACE: change BRAND below (and name/short_name in
   manifest.webmanifest, which is a static file). */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});

  FB.BRAND = {
    ar: 'دِيربي',
    en: 'DERBY',
    sub: { ar: 'كورة الدوري المصري', en: 'Egyptian league football' },
    by: 'TANTAWE'
  };

  /* ---------------------------------------------------------------
     Clubs. Real names, original kit colours (no crests, no logos).
     str = 1..10, used by the AI and by simulated league results.
     --------------------------------------------------------------- */
  FB.TEAMS = [
    { id: 'ahly',     ar: 'الأهلي',      en: 'Al Ahly',      sAr: 'الأهلي',    sEn: 'AHL', c1: '#C8102E', c2: '#FFFFFF', c3: '#7C0A1C', ink: '#FFFFFF', str: 10, form: '4-3-3' , div: 0 },
    { id: 'zamalek',  ar: 'الزمالك',     en: 'Zamalek',      sAr: 'الزمالك',   sEn: 'ZAM', c1: '#F2F0EA', c2: '#C8102E', c3: '#CFCCC3', ink: '#1A1A1A', str: 9,  form: '4-2-3-1' , div: 0 },
    { id: 'pyramids', ar: 'بيراميدز',    en: 'Pyramids FC',  sAr: 'بيراميدز',  sEn: 'PYR', c1: '#1E7FC2', c2: '#0B2E4F', c3: '#0B2E4F', ink: '#FFFFFF', str: 9,  form: '4-3-3' , div: 0 },
    { id: 'ismaily',  ar: 'الإسماعيلي',  en: 'Ismaily',      sAr: 'الإسماعيلي',sEn: 'ISM', c1: '#F2C300', c2: '#141414', c3: '#B08C00', ink: '#1A1A1A', str: 7,  form: '4-4-2' , div: 0 },
    { id: 'masry',    ar: 'المصري',      en: 'Al Masry',     sAr: 'المصري',    sEn: 'MAS', c1: '#0E7A4B', c2: '#FFFFFF', c3: '#095235', ink: '#FFFFFF', str: 7,  form: '4-4-2' , div: 0 },
    { id: 'enppi',    ar: 'إنبي',        en: 'ENPPI',        sAr: 'إنبي',      sEn: 'ENP', c1: '#16365F', c2: '#E63946', c3: '#0C1F38', ink: '#FFFFFF', str: 6,  form: '4-2-3-1' , div: 0 },
    { id: 'ceramica', ar: 'سيراميكا',    en: 'Ceramica',     sAr: 'سيراميكا',  sEn: 'CER', c1: '#12B4C4', c2: '#FFFFFF', c3: '#0A7A86', ink: '#062A2E', str: 6,  form: '4-3-3' , div: 0 },
    { id: 'ittihad',  ar: 'الاتحاد',     en: 'Al Ittihad',   sAr: 'الاتحاد',   sEn: 'ITT', c1: '#8CC63F', c2: '#1B2A1B', c3: '#5E8C24', ink: '#12200F', str: 5,  form: '3-5-2' , div: 0 },
    { id: 'farco',    ar: 'فاركو',       en: 'Farco',        sAr: 'فاركو',     sEn: 'FAR', c1: '#F7941D', c2: '#141414', c3: '#B86A0C', ink: '#1A1206', str: 5,  form: '4-4-2' , div: 0 },
    { id: 'bank',     ar: 'البنك الأهلي',en: 'National Bank',sAr: 'البنك',     sEn: 'NBE', c1: '#E4572E', c2: '#12263A', c3: '#A33A18', ink: '#FFFFFF', str: 5,  form: '4-4-2' , div: 0 },
    { id: 'mokawloon', ar: 'المقاولون العرب', en: 'Al Mokawloon', sAr: 'المقاولون العرب', sEn: 'MOK', c1: '#F2C300', c2: '#141414', c3: '#B08C00', ink: '#1A1A1A', str: 6, form: '4-4-2' , div: 1 },
    { id: 'asyut', ar: 'بترول أسيوط', en: 'Asyut Petroleum', sAr: 'بترول أسيوط', sEn: 'ASY', c1: '#1B5E20', c2: '#FFFFFF', c3: '#0E3A12', ink: '#FFFFFF', str: 4, form: '4-4-2' , div: 1 },
    { id: 'gouna', ar: 'الجونة', en: 'El Gouna', sAr: 'الجونة', sEn: 'GOU', c1: '#0E4C92', c2: '#F2F0EA', c3: '#08305E', ink: '#FFFFFF', str: 5, form: '4-3-3' , div: 1 },
    { id: 'mahalla', ar: 'غزل المحلة', en: 'Ghazl El Mahalla', sAr: 'غزل المحلة', sEn: 'MAH', c1: '#1E88A8', c2: '#FFFFFF', c3: '#12606F', ink: '#06232A', str: 4, form: '4-4-2' , div: 1 },
    { id: 'modern', ar: 'مودرن سبورت', en: 'Modern Sport', sAr: 'مودرن سبورت', sEn: 'MOD', c1: '#7B1FA2', c2: '#FFFFFF', c3: '#4A1263', ink: '#FFFFFF', str: 5, form: '4-2-3-1' , div: 1 },
    { id: 'degla', ar: 'وادي دجلة', en: 'Wadi Degla', sAr: 'وادي دجلة', sEn: 'DEG', c1: '#F9A825', c2: '#141414', c3: '#B87A12', ink: '#1A1206', str: 4, form: '4-3-3' , div: 1 },
    { id: 'qanah', ar: 'القناة', en: 'El Qanah', sAr: 'القناة', sEn: 'QAN', c1: '#C62828', c2: '#FFFFFF', c3: '#8E1B1B', ink: '#FFFFFF', str: 4, form: '4-4-2' , div: 1 },
    { id: 'abouqir', ar: 'أبو قير للأسمدة', en: 'Abou Qir', sAr: 'أبو قير للأسمدة', sEn: 'ABQ', c1: '#2E7D32', c2: '#FFFFFF', c3: '#1B4E1F', ink: '#FFFFFF', str: 3, form: '4-4-2' , div: 1 },
    { id: 'geish', ar: 'طلائع الجيش', en: 'Tala\'ea El Gaish', sAr: 'طلائع الجيش', sEn: 'GAI', c1: '#455A64', c2: '#FFFFFF', c3: '#2B3A42', ink: '#FFFFFF', str: 5, form: '4-2-3-1' , div: 1 },
    { id: 'smouha', ar: 'سموحة', en: 'Smouha', sAr: 'سموحة', sEn: 'SMO', c1: '#1565C0', c2: '#FFFFFF', c3: '#0D3F7A', ink: '#FFFFFF', str: 6, form: '4-3-3' , div: 1 },
  ];


  /* ---------------------------------------------------------------
     Club badges: drawn by us, never traced or copied. Each one keeps the
     club's own colours, the same shape family and the same kind of central
     symbol, but the drawing is original and there is no wordmark.
     --------------------------------------------------------------- */
  FB.BADGE = {
    ahly:     { shape: 'shield',  sym: 'eagle' },
    zamalek:  { shape: 'shield',  sym: 'star' },
    pyramids: { shape: 'circle',  sym: 'pyramid' },
    ismaily:  { shape: 'shield',  sym: 'palm' },
    masry:    { shape: 'circle',  sym: 'anchor' },
    enppi:    { shape: 'hexagon', sym: 'wheel' },
    ceramica: { shape: 'oval',    sym: 'diamond' },
    ittihad:  { shape: 'shield',  sym: 'crescent' },
    farco:    { shape: 'pennant', sym: 'wave' },
    bank:     { shape: 'shield',  sym: 'tower' }
  };
  var BADGE_SHAPES = ['shield', 'circle', 'oval', 'pennant', 'hexagon'];
  var BADGE_SYMS = ['star', 'eagle', 'pyramid', 'palm', 'anchor', 'wheel', 'diamond', 'crescent', 'wave', 'tower'];

  FB.badgeOf = function (t) {
    if (!t) return { shape: 'shield', sym: 'star' };
    if (FB.BADGE[t.id]) return FB.BADGE[t.id];
    // any club without a hand-set badge gets a stable one from its name, so it never changes between visits
    var h = 0, s = String(t.id || t.ar || t.en || 'x');
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return { shape: BADGE_SHAPES[h % BADGE_SHAPES.length], sym: BADGE_SYMS[(h >> 3) % BADGE_SYMS.length] };
  };

  function badgeShapePath(shape) {
    if (shape === 'circle') return '<circle cx="18" cy="18" r="15"/>';
    if (shape === 'oval') return '<ellipse cx="18" cy="18" rx="13.5" ry="16"/>';
    if (shape === 'pennant') return '<path d="M6 3h24v21l-12 9-12-9z"/>';
    if (shape === 'hexagon') return '<path d="M18 2.5l13.5 7.8v15.4L18 33.5 4.5 25.7V10.3z"/>';
    return '<path d="M6 3.5h24v12.5c0 7.5-6 11.5-12 13.5C12 27.5 6 23.5 6 16z"/>';
  }

  function badgeSymbol(sym, ink, cut) {
    switch (sym) {
      case 'star':
        return '<polygon fill="' + ink + '" points="18,7.5 20.7,13.9 27.6,14.4 22.3,18.9 23.9,25.7 18,22.1 12.1,25.7 13.7,18.9 8.4,14.4 15.3,13.9"/>';
      case 'eagle':
        return '<path fill="' + ink + '" d="M18 8.5c1.2 0 2 .9 2 2 0 .7-.3 1.2-.8 1.6 2.6.3 5 1.6 6.6 3.6-1.9-.5-3.4-.3-4.4.5 1.4.7 2.4 1.9 2.9 3.4-1.5-.7-2.8-.7-3.9-.1.4 1.1.3 2.2-.2 3.2-.6-.9-1.3-1.4-2.2-1.5v4.3h-1.6v-4.3c-.9.1-1.6.6-2.2 1.5-.5-1-.6-2.1-.2-3.2-1.1-.6-2.4-.6-3.9.1.5-1.5 1.5-2.7 2.9-3.4-1-.8-2.5-1-4.4-.5 1.6-2 4-3.3 6.6-3.6-.5-.4-.8-.9-.8-1.6 0-1.1.8-2 1.9-2z"/>';
      case 'pyramid':
        return '<path fill="' + ink + '" d="M18 8l10 17H8z"/><path fill="' + cut + '" opacity=".35" d="M18 8l3.4 17h-6.8z"/>';
      case 'palm':
        return '<rect x="17" y="16" width="2" height="10" fill="' + ink + '"/><path fill="' + ink + '" d="M18 15c-3.5 0-6.5-2-8-4 3 .4 5.6 1.6 7 3.2-.4-2.6-2-4.6-3.6-5.6 2.8.3 5 2 6 4.4 1-2.4 3.2-4.1 6-4.4-1.6 1-3.2 3-3.6 5.6 1.4-1.6 4-2.8 7-3.2-1.5 2-4.5 4-8 4z"/>';
      case 'anchor':
        return '<circle cx="18" cy="9.5" r="2.4" fill="none" stroke="' + ink + '" stroke-width="1.6"/><rect x="17.2" y="12" width="1.6" height="13" fill="' + ink + '"/><rect x="14" y="14.4" width="8" height="1.6" fill="' + ink + '"/><path fill="none" stroke="' + ink + '" stroke-width="1.8" d="M10.5 19c0 4.6 3.4 7.6 7.5 7.6s7.5-3 7.5-7.6"/>';
      case 'wheel':
        return '<circle cx="18" cy="18" r="7.5" fill="none" stroke="' + ink + '" stroke-width="1.8"/><circle cx="18" cy="18" r="2" fill="' + ink + '"/>' +
          [0, 60, 120, 180, 240, 300].map(function (a) {
            var r = a * Math.PI / 180;
            return '<line x1="' + (18 + Math.cos(r) * 2).toFixed(1) + '" y1="' + (18 + Math.sin(r) * 2).toFixed(1) +
              '" x2="' + (18 + Math.cos(r) * 7).toFixed(1) + '" y2="' + (18 + Math.sin(r) * 7).toFixed(1) + '" stroke="' + ink + '" stroke-width="1.2"/>';
          }).join('');
      case 'diamond':
        return '<polygon fill="' + ink + '" points="18,7.5 26.5,17 18,26.5 9.5,17"/>';
      case 'crescent':
        return '<circle cx="18" cy="17" r="7.6" fill="' + ink + '"/><circle cx="21.4" cy="14.6" r="6.6" fill="' + cut + '"/>';
      case 'wave':
        return '<path fill="none" stroke="' + ink + '" stroke-width="2" stroke-linecap="round" d="M8 15c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0 5-2.4 7 0"/><path fill="none" stroke="' + ink + '" stroke-width="2" stroke-linecap="round" d="M8 21c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0 5-2.4 7 0"/>';
      case 'tower':
        return '<path fill="' + ink + '" d="M11 27V13h2v-2h2v2h2v-2h2v2h2v-2h2v2h2v14z"/><rect x="16.6" y="19" width="2.8" height="8" fill="' + cut + '" opacity=".5"/>';
      default:
        return '<circle cx="18" cy="17" r="7" fill="' + ink + '"/>';
    }
  }

  /* an inline SVG badge for a club, sized in CSS pixels */
  FB.badgeSVG = function (t, size) {
    var b = FB.badgeOf(t), s = size || 28;
    var c1 = (t && t.c1) || '#E63946', c2 = (t && t.c2) || '#FFFFFF', ink = (t && t.ink) || '#FFFFFF';
    return '<svg class="badge" viewBox="0 0 36 36" width="' + s + '" height="' + s + '" aria-hidden="true" focusable="false">' +
      '<g>' + badgeShapePath(b.shape).replace('/>', ' fill="' + c1 + '" stroke="' + c2 + '" stroke-width="1.4"/>') + '</g>' +
      badgeSymbol(b.sym, ink, c1) + '</svg>';
  };

  /* ---------------------------------------------------------------
     Squads: real current squads, taken from each club's Wikipedia
     "Current squad" table (sources in SQUAD_SRC below). One list per
     club in formation slot order: GK, defenders, midfielders, forwards.
     A null entry (or a missing slot) falls back to the generator below.
     --------------------------------------------------------------- */
  var SQUADS = {
    ahly: [
      { no: 1, ar: 'محمد الشناوي', en: 'Mohamed El Shenawy', pos: 'GK', bd: '1988-12-18' },
      { no: 30, ar: 'محمد هاني', en: 'Mohamed Hany', pos: 'DF', bd: '1996-02-02' },
      { no: 6, ar: 'ياسر إبراهيم', en: 'Yasser Ibrahim', pos: 'DF', bd: '1993-02-10' },
      { no: 3, ar: 'أشرف داري', en: 'Achraf Dari', pos: 'DF', bd: '1999-05-06' },
      { no: 11, ar: 'كريم الدبيس', en: 'Karim El Debes', pos: 'DF', bd: '2003-06-03' },
      { no: 13, ar: 'مروان عطية', en: 'Marwan Attia', pos: 'MF', bd: '1998-08-01' },
      { no: 22, ar: 'إمام عاشور', en: 'Emam Ashour', pos: 'MF', bd: '1998-02-20' },
      { no: 8, ar: 'أحمد رضا', en: 'Ahmed Reda Hashem', pos: 'MF', bd: '2000-02-19' },
      { no: 14, ar: 'حسين الشحات', en: 'Hussein El Shahat', pos: 'FW', bd: '1992-06-21' },
      { no: 10, ar: 'منصف بقرار', en: 'Monsef Bakrar', pos: 'FW', bd: '2001-01-13' },
      { no: 25, ar: 'زيزو', en: 'Zizo', pos: 'FW', bd: '1996-01-10' },    ],
    zamalek: [
      { no: 16, ar: 'محمد صبحي', en: 'Mohamed Sobhy', pos: 'GK', bd: '1999-07-15' },
      { no: 4, ar: 'عمر جابر', en: 'Omar Gaber', pos: 'DF', bd: '1992-01-30' },
      { no: 28, ar: 'محمود حمدي', en: 'Mahmoud Hamdy', pos: 'DF', bd: '1995-06-01' },
      { no: 24, ar: 'محمد إسماعيل', en: 'Mohamed Ismail', pos: 'DF', bd: '1999-08-01' },
      { no: 13, ar: 'أحمد أبو الفتوح', en: 'Ahmed Abou El Fotouh', pos: 'DF' },
      { no: 6, ar: 'محمود جهاد', en: 'Mahmoud Gehad', pos: 'MF' },
      { no: 12, ar: 'أحمد ربيع', en: 'Ahmed Rabie', pos: 'MF' },
      { no: 19, ar: 'عبد الله السعيد', en: 'Abdallah El Said', pos: 'MF', bd: '1985-07-13' },
      { no: 17, ar: 'محمد شحاتة', en: 'Mohamed Shehata', pos: 'MF', bd: '2001-02-08' },
      { no: 14, ar: 'سيف جعفر', en: 'Seif Gaafar', pos: 'MF', bd: '1999-12-05' },
      { no: 9, ar: 'ناصر منسي', en: 'Nasser Mansi', pos: 'FW', bd: '1997-11-16' },    ],
    pyramids: [
      { no: 1, ar: 'أحمد الشناوي', en: 'Ahmed El Shenawy', pos: 'GK', bd: '1991-05-14' },
      { no: 15, ar: 'محمد الشيبي', en: 'Mohamed Chibi', pos: 'DF', bd: '1993-01-21' },
      { no: 5, ar: 'علي جبر', en: 'Ali Gabr', pos: 'DF', bd: '1989-01-10' },
      { no: 4, ar: 'أحمد سامي', en: 'Ahmed Samy', pos: 'DF', bd: '1992-04-01' },
      { no: 29, ar: 'كريم حافظ', en: 'Karim Hafez', pos: 'DF', bd: '1996-03-12' },
      { no: 14, ar: 'مهند لاشين', en: 'Mohanad Lasheen', pos: 'MF', bd: '1996-05-29' },
      { no: 18, ar: 'وليد الكرتي', en: 'Walid El Karti', pos: 'MF', bd: '1994-07-23' },
      { no: 8, ar: 'محمود صابر', en: 'Mahmoud Saber', pos: 'MF', bd: '2001-07-30' },
      { no: 11, ar: 'مصطفى فتحي', en: 'Mostafa Fathi', pos: 'FW', bd: '1994-05-12' },
      { no: 13, ar: 'نذير بن بوعلي', en: 'Nadhir Benbouali', pos: 'FW', bd: '2000-04-17' },
      { no: 7, ar: 'يوسف أوباما', en: 'Youssef Obama', pos: 'MF', bd: '1995-12-02' },    ],
    ismaily: [
      { no: 1, ar: 'أحمد عادل عبد المنعم', en: 'Ahmed Adel Abdel Moneam', pos: 'GK', bd: '1987-04-10' },
      { no: 2, ar: 'محمد نصر', en: 'Mohamed Nasr', pos: 'DF' },
      { no: 4, ar: 'محمد عمار', en: 'Mohamed Ammar', pos: 'DF' },
      { no: 5, ar: 'عبد الله محمد', en: 'Abdallah Mohamed', pos: 'DF' },
      { no: 3, ar: 'حاتم سكر', en: 'Hatem Sukar', pos: 'DF' },
      { no: 6, ar: 'محمد حسن', en: 'Mohamed Hassan', pos: 'MF', bd: '1993-10-03' },
      { no: 8, ar: 'إيريك تراوري', en: 'Eric Traoré', pos: 'MF', bd: '1996-05-21' },
      { no: 15, ar: 'نادر فرج', en: 'Nader Farag', pos: 'MF' },
      { no: 17, ar: 'محمد وجدي', en: 'Mohamed Wagdi', pos: 'MF' },
      { no: 9, ar: 'مروان حمدي', en: 'Marwan Hamdi', pos: 'FW' },
      { no: 10, ar: 'محمد عبد السميع', en: 'Mohamed Abdelsamia', pos: 'FW' },    ],
    masry: [
      { no: 16, ar: 'محمود حمدي', en: 'Mahmoud Hamdy', pos: 'GK' },
      { no: 2, ar: 'باهر المحمدي', en: 'Baher El Mohamady', pos: 'DF', bd: '1996-12-26' },
      { no: 5, ar: 'خالد صبحي', en: 'Khaled Sobhi', pos: 'DF', bd: '1995-05-03' },
      { no: 29, ar: 'محمد هاشم', en: 'Mohamed Hashem', pos: 'DF' },
      { no: 33, ar: 'مصطفى العش', en: 'Mostafa El Aash', pos: 'DF', bd: '2000-10-11' },
      { no: 4, ar: 'ياسين الملاح', en: 'Yassin El Mallah', pos: 'MF' },
      { no: 6, ar: 'محمد مخلوف', en: 'Mohamed Makhlouf', pos: 'MF' },
      { no: 12, ar: 'مصطفى أبو الخير', en: 'Mostafa Aboul-Kheir', pos: 'MF' },
      { no: 15, ar: 'أحمد العرموطي', en: 'Ahmed El Armouty', pos: 'MF' },
      { no: 11, ar: 'محمد الشامي', en: 'Mohammed Al Shamy', pos: 'FW' },
      { no: 21, ar: 'علي سليمان', en: 'Ali Sulieman', pos: 'FW', bd: '2000-09-12' },
      { no: 9, ar: 'صلاح محسن', en: 'Salah Mohsen', pos: 'FW' },
      { no: 10, ar: 'كريم بامبو', en: 'Karim Bambo', pos: 'FW' },
      { no: 14, ar: 'محمود حمادة', en: 'Mahmoud Hamada', pos: 'MF' },
      { no: 8, ar: 'حسن علي', en: 'Hassan Ali', pos: 'MF' },
      { no: 20, ar: 'خير الدين طوال', en: 'Kheireddine Toual', pos: 'MF' },
    ],
    farco: [
      { no: 1, ar: 'فارس السيد', en: 'Fares El Sayed', pos: 'GK' },
      { no: 33, ar: 'باباكر نداي', en: 'Babacar Ndiaye', pos: 'DF' },
      { no: 31, ar: 'معاذ أحمد', en: 'Moaz Ahmed', pos: 'DF' },
      { no: 28, ar: 'إسلام المزين', en: 'Islam El Mizzayn', pos: 'DF' },
      { no: 2, ar: 'أحمد رفاعي', en: 'Ahmed Refai', pos: 'DF' },
      { no: 4, ar: 'محمد فخري', en: 'Mohamed Fakhri', pos: 'MF' },
      { no: 22, ar: 'محمد عز', en: 'Mohamed Ezz', pos: 'MF' },
      { no: 8, ar: 'حسين حسني', en: 'Hussein Hosny', pos: 'MF' },
      { no: 19, ar: 'أحمد شعبان', en: 'Ahmed Shaaban', pos: 'MF' },
      { no: 7, ar: 'كريم الطيب', en: 'Karim El Tayeb', pos: 'FW' },
      { no: 9, ar: 'محمود فرحات', en: 'Mahmoud Farhat', pos: 'FW' },
      { no: 25, ar: 'محمد شيكا', en: 'Mohamed Shika', pos: 'GK' },
      { no: 24, ar: 'أحمد البحراوي', en: 'Ahmed El Bahrawi', pos: 'MF' },
      { no: 10, ar: 'مهاب ياسر', en: 'Mohab Yasser', pos: 'FW' },
      { no: 44, ar: 'عبدالرحمن رشدان', en: 'Abdelrahman Rashdan', pos: 'DF' },
      { no: 20, ar: 'حليمو', en: 'Halimo', pos: 'MF' },
    ],
    enppi: [
      { no: 1, ar: 'عبد الرحمن سمير', en: 'Abdelrahman Samir', pos: 'GK' },
      { no: 3, ar: 'مروان داود', en: 'Marwan Dawoud', pos: 'DF', bd: '1997-08-27' },
      { no: 4, ar: 'أحمد كلوشة', en: 'Ahmed Kalosha', pos: 'DF' },
      { no: 5, ar: 'أحمد صبيحة', en: 'Ahmed Sabeha', pos: 'DF' },
      { no: 15, ar: 'مهاب سامي', en: 'Mohab Samy', pos: 'DF' },
      { no: 12, ar: 'علي محمود', en: 'Ali Mahmoud', pos: 'MF' },
      { no: 14, ar: 'عماد ميهوب', en: 'Emad Mayhoub', pos: 'MF' },
      { no: 13, ar: 'أحمد كوفتا', en: 'Ahmed Kofta', pos: 'MF' },
      { no: 17, ar: 'مودي ناصر', en: 'Mody Naser', pos: 'MF' },
      { no: 22, ar: 'أحمد العجوز', en: 'Ahmed El Agouz', pos: 'MF' },
      { no: 10, ar: 'كهربا', en: 'Kahraba', pos: 'FW', bd: '1994-04-13' },    ],
    ceramica: [
      { no: 18, ar: 'محمد بسام', en: 'Mohamed Bassam', pos: 'GK', bd: '1990-12-25' },
      { no: 2, ar: 'أحمد هاني', en: 'Ahmed Hany', pos: 'DF' },
      { no: 6, ar: 'سعد سمير', en: 'Saad Samir', pos: 'DF', bd: '1989-04-01' },
      { no: 5, ar: 'رجب نبيل', en: 'Ragab Nabil', pos: 'DF' },
      { no: 27, ar: 'حسين السيد', en: 'Hussein El Sayed', pos: 'DF', bd: '1991-09-18' },
      { no: 17, ar: 'عمرو السولية', en: 'Amr El Solia', pos: 'MF', bd: '1990-04-02' },
      { no: 4, ar: 'كريم نيدفيد', en: 'Karim Nedved', pos: 'MF' },
      { no: 20, ar: 'محمد صادق', en: 'Mohamed Sadek', pos: 'MF', bd: '1997-07-06' },
      { no: 7, ar: 'إسلام عيسى', en: 'Islam Issa', pos: 'FW', bd: '1996-02-01' },
      { no: 10, ar: 'أحمد بلحاجي', en: 'Ahmed Belhadji', pos: 'MF', bd: '1997-11-16' },
      { no: 19, ar: 'أيمن مكة', en: 'Ayman Mukka', pos: 'FW' },    ],
    ittihad: [
      { no: 1, ar: 'صبحي سليمان', en: 'Sobhi Soliman', pos: 'GK' },
      { no: 4, ar: 'إسلام عبد الله', en: 'Islam Abdellah', pos: 'DF' },
      { no: 5, ar: 'مصطفى إبراهيم', en: 'Mostafa Ibrahim', pos: 'DF' },
      { no: 24, ar: 'مؤمن عوض', en: 'Momen Awad', pos: 'DF' },
      { no: 8, ar: 'محمد توني', en: 'Mohamed Tony', pos: 'MF' },
      { no: 14, ar: 'محمد فخري', en: 'Mohamed Fakhri', pos: 'MF', bd: '1999-03-04' },
      { no: 19, ar: 'أحمد السيد', en: 'Ahmed El Sayed', pos: 'MF' },
      { no: 21, ar: 'أحمد حمدي', en: 'Ahmed Hamdi', pos: 'MF', bd: '1998-02-10' },
      { no: 25, ar: 'محمود عماد', en: 'Mahmoud Emad', pos: 'MF' },
      { no: 10, ar: 'حسام حسن', en: 'Hossam Hassan', pos: 'FW', bd: '1993-09-02' },
      { no: 18, ar: 'جون إيبوكا', en: 'John Ebuka', pos: 'FW' },    ],
    bank: [
      { no: 1, ar: 'أحمد صبحي', en: 'Ahmed Sobhi', pos: 'GK' },
      { no: 2, ar: 'محمد نصر', en: 'Mohamed Nasr', pos: 'DF' },
      { no: 6, ar: 'محمود الجزار', en: 'Mahmoud El-Gazzar', pos: 'DF' },
      { no: 7, ar: 'هشام صلاح', en: 'Hesham Salah', pos: 'DF' },
      { no: 12, ar: 'أحمد متعب', en: 'Ahmed Meteb', pos: 'DF' },
      { no: 8, ar: 'رشاد المتولي', en: 'Rashad El Metwaly', pos: 'MF' },
      { no: 14, ar: 'علي حمدي', en: 'Ali Hamdi', pos: 'MF' },
      { no: 15, ar: 'صلاح بوشامة', en: 'Salah Bouchama', pos: 'MF' },
      { no: 17, ar: 'مودي ناصر', en: 'Mody Naser', pos: 'MF' },
      { no: 9, ar: 'أسامة فيصل', en: 'Osama Faisal', pos: 'FW', bd: '2001-01-01' },
      { no: 29, ar: 'أحمد ياسر ريان', en: 'Ahmed Yasser Rayyan', pos: 'FW', bd: '1998-01-24' },    ],
    mokawloon: [
      { no: 1, ar: 'محمود أبو السعود', en: 'محمود أبو السعود', pos: 'GK' },
      { no: 2, ar: 'أمير عابد', en: 'أمير عابد', pos: 'DF' },
      { no: 5, ar: 'لؤي وائل', en: 'لؤي وائل', pos: 'DF' },
      { no: 6, ar: 'عبد الله محمود', en: 'عبد الله محمود', pos: 'DF' },
      { no: 8, ar: 'فادي نجاح', en: 'فادي نجاح', pos: 'DF' },
      { no: 4, ar: 'أحمد الشيمي', en: 'أحمد الشيمي', pos: 'MF' },
      { no: 7, ar: 'يوسف الجوهري', en: 'يوسف الجوهري', pos: 'MF' },
      { no: 8, ar: 'محمد رزق', en: 'محمد رزق', pos: 'MF' },
      { no: 9, ar: 'محمد سالم', en: 'محمد سالم', pos: 'FW' },
      { no: 17, ar: 'فادي فريد', en: 'فادي فريد', pos: 'FW' },
      { no: 27, ar: 'مامادو نديوكو نياس', en: 'مامادو نديوكو نياس', pos: 'FW' },
    ],
    asyut: [
      { no: 1, ar: 'Amgad Youssef', en: 'Amgad Youssef', pos: 'GK' },
      { no: 2, ar: 'Moamen Eid', en: 'Moamen Eid', pos: 'DF' },
      { no: 4, ar: 'Ali Mahran', en: 'Ali Mahran', pos: 'DF' },
      { no: 5, ar: 'محمود علاء', en: 'Mahmoud Alaa', pos: 'DF' },
      { no: 6, ar: 'أحمد مجدي (توضيح)', en: 'Ahmed Magdy', pos: 'DF' },
      { no: 8, ar: 'Fathy Gamal', en: 'Fathy Gamal', pos: 'MF' },
      { no: 17, ar: 'Ahmed Hamzawi', en: 'Ahmed Hamzawi', pos: 'MF' },
      { no: 18, ar: 'Abdo Keshkesh', en: 'Abdo Keshkesh', pos: 'MF' },
      { no: 7, ar: 'Ahmed Younes', en: 'Ahmed Younes', pos: 'FW' },
      { no: 9, ar: 'محمد عيد', en: 'Mohamed Eid', pos: 'FW' },
      { no: 11, ar: 'Mostafa Sadafa', en: 'Mostafa Sadafa', pos: 'FW' },
    ],
    gouna: [
      { no: 1, ar: 'محمود الغرباوي', en: 'محمود الغرباوي', pos: 'GK' },
      { no: 3, ar: 'عمرو طارق', en: 'عمرو طارق', pos: 'DF' },
      { no: 4, ar: 'محمود الجزار', en: 'محمود الجزار', pos: 'DF' },
      { no: 5, ar: 'لؤي وائل', en: 'لؤي وائل', pos: 'DF' },
      { no: 23, ar: 'محمد نجيب', en: 'محمد نجيب', pos: 'DF' },
      { no: 6, ar: 'محمد رزق لطفي', en: 'محمد رزق لطفي', pos: 'MF' },
      { no: 7, ar: 'محمود الشبراوي', en: 'محمود الشبراوي', pos: 'MF' },
      { no: 8, ar: 'عمرو عبد الفتاح', en: 'عمرو عبد الفتاح', pos: 'MF' },
      { no: 9, ar: 'خالد قمر', en: 'خالد قمر', pos: 'FW' },
      { no: 31, ar: 'حسام غانم', en: 'حسام غانم', pos: 'FW' },
      { no: 2, ar: 'إسلام طارق', en: 'إسلام طارق', pos: 'GK' },
    ],
    mahalla: [
      { no: 13, ar: 'عمرو شعبان', en: 'عمرو شعبان', pos: 'GK' },
      { no: 2, ar: 'محمد فتح الله كماتشو', en: 'محمد فتح الله كماتشو', pos: 'DF' },
      { no: 5, ar: 'خالد سامي', en: 'خالد سامي', pos: 'DF' },
      { no: 5, ar: 'محمود علاء القطامي', en: 'محمود علاء القطامي', pos: 'DF' },
      { no: 6, ar: 'هاني عادل', en: 'هاني عادل', pos: 'DF' },
      { no: 7, ar: 'هشام عادل نبوي', en: 'هشام عادل نبوي', pos: 'MF' },
      { no: 8, ar: 'أشرف السيد', en: 'أشرف السيد', pos: 'MF' },
      { no: 10, ar: 'أحمد الشيخ', en: 'أحمد الشيخ', pos: 'MF' },
      { no: 9, ar: 'مالك توريه', en: 'مالك توريه', pos: 'FW' },
      { no: 22, ar: 'أحمد غنيم', en: 'أحمد غنيم', pos: 'FW' },
      { no: 34, ar: 'عبد الرحمن عاطف', en: 'عبد الرحمن عاطف', pos: 'FW' },
    ],
    modern: [
      { no: 1, ar: 'محمود حمدي (حارس مرمى ، مواليد 1993)', en: 'محمود حمدي (حارس مرمى ، مواليد 1993)', pos: 'GK' },
      { no: 2, ar: 'باسم علي', en: 'باسم علي', pos: 'DF' },
      { no: 5, ar: 'محمود مرعى', en: 'محمود مرعى', pos: 'DF' },
      { no: 8, ar: 'هشام بلحة', en: 'هشام بلحة', pos: 'DF' },
      { no: 11, ar: 'طارق طه', en: 'طارق طه', pos: 'DF' },
      { no: 4, ar: 'محمود رزق', en: 'محمود رزق', pos: 'MF' },
      { no: 6, ar: 'على الفيل', en: 'على الفيل', pos: 'MF' },
      { no: 7, ar: 'محمد فاروق (لاعب كرة القدم، مواليد 1989)', en: 'محمد فاروق (لاعب كرة القدم، مواليد 1989)', pos: 'MF' },
      { no: 3, ar: 'حاجي باري', en: 'حاجي باري', pos: 'FW' },
      { no: 9, ar: 'مروان محسن', en: 'مروان محسن', pos: 'FW' },
      { no: 17, ar: 'كريم نيدفيد', en: 'كريم نيدفيد', pos: 'FW' },
    ],
    degla: [
      { no: 1, ar: 'محمد عبد المنصف', en: 'محمد عبد المنصف', pos: 'GK' },
      { no: 4, ar: 'خالد رضا', en: 'خالد رضا', pos: 'DF' },
      { no: 4, ar: 'عبد الله محمود', en: 'عبد الله محمود', pos: 'DF' },
      { no: 6, ar: 'محمود مرعي عبد الفضيل', en: 'محمود مرعي عبد الفضيل', pos: 'DF' },
      { no: 15, ar: 'بسام وليد', en: 'بسام وليد', pos: 'DF' },
      { no: 3, ar: 'رجب عمران', en: 'رجب عمران', pos: 'MF' },
      { no: 7, ar: 'عبد الرحمن رمضان', en: 'عبد الرحمن رمضان', pos: 'MF' },
      { no: 8, ar: 'أحمد سعيد محمد', en: 'أحمد سعيد محمد', pos: 'MF' },
      { no: 9, ar: 'مروان حمدي', en: 'مروان حمدي', pos: 'FW' },
      { no: 10, ar: 'محمد هلال', en: 'محمد هلال', pos: 'FW' },
      { no: 13, ar: 'إيزهاكو يعقوبو', en: 'إيزهاكو يعقوبو', pos: 'FW' },
    ],
    qanah: [
      { no: 1, ar: 'Mostafa Mahmoud', en: 'Mostafa Mahmoud', pos: 'GK' },
      { no: 2, ar: 'Momen Mahdy', en: 'Momen Mahdy', pos: 'DF' },
      { no: 3, ar: 'Ali Elfil', en: 'Ali Elfil', pos: 'DF' },
      { no: 4, ar: 'محمود أحمد رزق', en: 'Mahmoud Rizk', pos: 'DF' },
      { no: 5, ar: 'Ibrahim Samy', en: 'Ibrahim Samy', pos: 'DF' },
      { no: 6, ar: 'Momen Rady', en: 'Momen Rady', pos: 'MF' },
      { no: 7, ar: 'Hossam Greisha', en: 'Hossam Greisha', pos: 'MF' },
      { no: 8, ar: 'Mahmoud Hersha', en: 'Mahmoud Hersha', pos: 'MF' },
      { no: 9, ar: 'Hazem Abosena', en: 'Hazem Abosena', pos: 'FW' },
      { no: 10, ar: 'Mody Shalata', en: 'Mody Shalata', pos: 'FW' },
      { no: 11, ar: 'Mohamed Hamdi', en: 'Mohamed Hamdi', pos: 'FW' },
    ],
    abouqir: [
      { no: 1, ar: 'Mohamed El-Saify', en: 'Mohamed El-Saify', pos: 'GK' },
      { no: 2, ar: 'محمد كمال (سياسي)', en: 'Mohamed Kamal', pos: 'DF' },
      { no: 3, ar: 'Mohamed Ali', en: 'Mohamed Ali', pos: 'DF' },
      { no: 4, ar: 'Rida Mohsen', en: 'Rida Mohsen', pos: 'DF' },
      { no: 5, ar: 'Tamer Samir', en: 'Tamer Samir', pos: 'DF' },
      { no: 6, ar: 'Tamer Abd El-Gwad', en: 'Tamer Abd El-Gwad', pos: 'MF' },
      { no: 7, ar: 'Mohamed Mahran', en: 'Mohamed Mahran', pos: 'MF' },
      { no: 8, ar: 'Islam Ali', en: 'Islam Ali', pos: 'MF' },
      { no: 11, ar: 'Mohamad Ramadan', en: 'Mohamad Ramadan', pos: 'FW' },
      { no: 12, ar: 'Mohamad Atia', en: 'Mohamad Atia', pos: 'GK' },
      { no: 13, ar: 'Hassen Mohamad', en: 'Hassen Mohamad', pos: 'DF' },
    ],
    geish: [
      { no: 1, ar: 'عمر رضوان', en: 'عمر رضوان', pos: 'GK' },
      { no: 3, ar: 'أحمد أيمن منصور', en: 'أحمد أيمن منصور', pos: 'DF' },
      { no: 4, ar: 'محمد فتح الله', en: 'محمد فتح الله', pos: 'DF' },
      { no: 6, ar: 'خالد سطوحي', en: 'خالد سطوحي', pos: 'DF' },
      { no: 14, ar: 'محمود وحيد', en: 'محمود وحيد', pos: 'DF' },
      { no: 8, ar: 'أحمد عبد الرحمن زولا', en: 'أحمد عبد الرحمن زولا', pos: 'MF' },
      { no: 10, ar: 'أشرف مجدي', en: 'أشرف مجدي', pos: 'MF' },
      { no: 12, ar: 'إسلام محارب', en: 'إسلام محارب', pos: 'MF' },
      { no: 9, ar: 'خالد قمر', en: 'خالد قمر', pos: 'FW' },
      { no: 11, ar: 'كريم طارق', en: 'كريم طارق', pos: 'FW' },
      { no: 17, ar: 'علي الزاهدي', en: 'علي الزاهدي', pos: 'FW' },
    ],
    smouha: [
      { no: 1, ar: 'الهاني سليمان', en: 'الهاني سليمان', pos: 'GK' },
      { no: 2, ar: 'خالد عبد الفتاح', en: 'خالد عبد الفتاح', pos: 'DF' },
      { no: 5, ar: 'أحمد حكم', en: 'أحمد حكم', pos: 'DF' },
      { no: 6, ar: 'محمود شبانة', en: 'محمود شبانة', pos: 'DF' },
      { no: 13, ar: 'أحمد عبد العزيز', en: 'أحمد عبد العزيز', pos: 'DF' },
      { no: 3, ar: 'محمد باسم رشيد', en: 'محمد باسم رشيد', pos: 'MF' },
      { no: 8, ar: 'صديق أويجولا', en: 'صديق أويجولا', pos: 'MF' },
      { no: 17, ar: 'محمود عبد الحليم', en: 'محمود عبد الحليم', pos: 'MF' },
      { no: 7, ar: 'أليا سيلا', en: 'أليا سيلا', pos: 'FW' },
      { no: 10, ar: 'محمد نادي', en: 'محمد نادي', pos: 'FW' },
      { no: 11, ar: 'شريف رضا', en: 'شريف رضا', pos: 'FW' },
    ]
  };


  /* Where each squad came from ("Current squad" table, English Wikipedia). */
  FB.SQUAD_SRC = {
    ahly:     'https://en.wikipedia.org/wiki/Al_Ahly_SC',
    zamalek:  'https://en.wikipedia.org/wiki/Zamalek_SC',
    pyramids: 'https://en.wikipedia.org/wiki/Pyramids_FC',
    ismaily:  'https://en.wikipedia.org/wiki/Ismaily_SC',
    masry:    'https://en.wikipedia.org/wiki/Al_Masry_SC',
    enppi:    'https://en.wikipedia.org/wiki/ENPPI_SC',
    ceramica: 'https://en.wikipedia.org/wiki/Ceramica_Cleopatra_FC',
    ittihad:  'https://en.wikipedia.org/wiki/Al_Ittihad_Alexandria_Club',
    bank:     'https://en.wikipedia.org/wiki/National_Bank_of_Egypt_SC',
    farco:    'https://pharcofc.com/player-category/players/'
  };

  /* Fallback names, used only for slots a real squad does not cover. */
  var FIRST = ['محمد', 'أحمد', 'محمود', 'كريم', 'عمر', 'يوسف', 'مصطفى', 'حسين', 'إسلام', 'شادي',
    'طارق', 'زياد', 'مروان', 'أيمن', 'رامي', 'سيف', 'أدهم', 'بلال', 'حمزة', 'عمرو',
    'وليد', 'هاني', 'معاذ', 'فادي', 'نادر', 'خالد', 'إبراهيم', 'عبد الله', 'يحيى', 'سامح'];
  var LAST = ['عبد الرحمن', 'الشناوي', 'فتحي', 'السعيد', 'حمدي', 'مرسي', 'جابر', 'عادل', 'شعبان', 'صبحي',
    'حسن', 'علي', 'سالم', 'زكي', 'رشدي', 'لطفي', 'سعيد', 'منصور', 'غالي', 'توفيق',
    'بدوي', 'الدسوقي', 'العشري', 'الشامي', 'نجيب', 'فهمي', 'حجازي', 'سليمان', 'عوض', 'بركات'];
  var FIRST_EN = ['Mohamed', 'Ahmed', 'Mahmoud', 'Karim', 'Omar', 'Youssef', 'Mostafa', 'Hussein', 'Islam', 'Shady',
    'Tarek', 'Ziad', 'Marwan', 'Ayman', 'Ramy', 'Seif', 'Adham', 'Belal', 'Hamza', 'Amr',
    'Walid', 'Hany', 'Moaz', 'Fady', 'Nader', 'Khaled', 'Ibrahim', 'Abdullah', 'Yahia', 'Sameh'];
  var LAST_EN = ['Abdelrahman', 'El Shenawy', 'Fathy', 'El Said', 'Hamdy', 'Morsi', 'Gaber', 'Adel', 'Shaban', 'Sobhy',
    'Hassan', 'Ali', 'Salem', 'Zaki', 'Roshdy', 'Lotfy', 'Said', 'Mansour', 'Ghali', 'Tawfik',
    'Badawy', 'El Desouky', 'El Ashry', 'El Shamy', 'Naguib', 'Fahmy', 'Hegazy', 'Soliman', 'Awad', 'Barakat'];

  function seeded(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  FB.seeded = seeded;

  /* every number the game prints is western, in both languages: the Arabic-Indic zero
     in the display face is a dot, and mixing the two systems on one screen is what
     made a result card read "0 : 1" next to a clock in Arabic-Indic digits */
  FB.dig = function (v) { return String(v); };

  FB.squad = function (teamIndex, count) {
    var club = FB.TEAMS[teamIndex] || {};
    var real = SQUADS[club.id] || [];
    var rnd = seeded(97 + teamIndex * 613);
    var used = {}, out = [];
    for (var i = 0; i < count; i++) {
      if (real[i]) {
        out.push({ ar: real[i].ar, en: real[i].en, no: real[i].no || 0, pos: real[i].pos || '', bd: real[i].bd || '', real: true });
        continue;
      }
      /* the source names the eleven; the places past it are filled by a man with
         his position and no name, never by an invented name - a made-up player in
         a real club's squad is the one thing a follower of this league will catch */
      var fillPos = ['MF', 'FW', 'DF', 'GK', 'MF'];
      out.push({
        ar: '', en: '', no: 0,
        pos: fillPos[(i - real.length) % fillPos.length],
        real: false, blank: true
      });
    }
    return out;
  };

  /* A club the league tables do not hold (the African sides): the game invents
     its players, from the club's own name, so the squad never changes between
     visits and nothing is claimed about a real player. */
  FB.squadClub = function (club, count) {
    var id = String((club && (club.id || club.en || club.ar)) || 'club');
    var seed = 0;
    for (var i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
    var rnd = seeded((seed % 2147483640) + 7);
    var used = {}, out = [];
    for (var k = 0; k < count; k++) {
      var a, b, key, guard = 0;
      do {
        a = Math.floor(rnd() * FIRST.length);
        b = Math.floor(rnd() * LAST.length);
        key = a + ':' + b;
        guard++;
      } while (used[key] && guard < 200);
      used[key] = 1;
      out.push({ ar: FIRST[a] + ' ' + LAST[b], en: FIRST_EN[a] + ' ' + LAST_EN[b], real: false });
    }
    return out;
  };

  /* ---------------------------------------------------------------
     Formations. x: -1 (left) .. 1 (right). y: -1 own goal .. 1 opponent goal.
     --------------------------------------------------------------- */
  FB.FORMATIONS = {
    11: {
      '4-3-3': [
        { r: 'GK', x: 0, y: -0.96 },
        { r: 'RB', x: 0.72, y: -0.56 }, { r: 'CB', x: 0.26, y: -0.74 }, { r: 'CB', x: -0.26, y: -0.74 }, { r: 'LB', x: -0.72, y: -0.56 },
        { r: 'DM', x: 0, y: -0.34 }, { r: 'CM', x: 0.42, y: -0.10 }, { r: 'CM', x: -0.42, y: -0.10 },
        { r: 'RW', x: 0.78, y: 0.42 }, { r: 'ST', x: 0, y: 0.60 }, { r: 'LW', x: -0.78, y: 0.42 }
      ],
      '4-4-2': [
        { r: 'GK', x: 0, y: -0.96 },
        { r: 'RB', x: 0.72, y: -0.56 }, { r: 'CB', x: 0.26, y: -0.74 }, { r: 'CB', x: -0.26, y: -0.74 }, { r: 'LB', x: -0.72, y: -0.56 },
        { r: 'RM', x: 0.74, y: -0.04 }, { r: 'CM', x: 0.25, y: -0.16 }, { r: 'CM', x: -0.25, y: -0.16 }, { r: 'LM', x: -0.74, y: -0.04 },
        { r: 'ST', x: 0.20, y: 0.56 }, { r: 'ST', x: -0.20, y: 0.56 }
      ],
      '4-2-3-1': [
        { r: 'GK', x: 0, y: -0.96 },
        { r: 'RB', x: 0.72, y: -0.56 }, { r: 'CB', x: 0.26, y: -0.74 }, { r: 'CB', x: -0.26, y: -0.74 }, { r: 'LB', x: -0.72, y: -0.56 },
        { r: 'DM', x: 0.20, y: -0.36 }, { r: 'DM', x: -0.20, y: -0.36 },
        { r: 'RW', x: 0.70, y: 0.16 }, { r: 'AM', x: 0, y: 0.14 }, { r: 'LW', x: -0.70, y: 0.16 },
        { r: 'ST', x: 0, y: 0.60 }
      ],
      '3-5-2': [
        { r: 'GK', x: 0, y: -0.96 },
        { r: 'CB', x: 0.50, y: -0.72 }, { r: 'CB', x: 0, y: -0.78 }, { r: 'CB', x: -0.50, y: -0.72 },
        { r: 'RM', x: 0.84, y: -0.10 }, { r: 'CM', x: 0.38, y: -0.16 }, { r: 'DM', x: 0, y: -0.30 }, { r: 'CM', x: -0.38, y: -0.16 }, { r: 'LM', x: -0.84, y: -0.10 },
        { r: 'ST', x: 0.20, y: 0.56 }, { r: 'ST', x: -0.20, y: 0.56 }
      ]
    },
    7: {
      '3-2-1': [
        { r: 'GK', x: 0, y: -0.94 },
        { r: 'CB', x: 0.50, y: -0.64 }, { r: 'CB', x: 0, y: -0.74 }, { r: 'CB', x: -0.50, y: -0.64 },
        { r: 'CM', x: 0.42, y: -0.08 }, { r: 'CM', x: -0.42, y: -0.08 },
        { r: 'ST', x: 0, y: 0.52 }
      ],
      '2-3-1': [
        { r: 'GK', x: 0, y: -0.94 },
        { r: 'CB', x: 0.30, y: -0.72 }, { r: 'CB', x: -0.30, y: -0.72 },
        { r: 'RM', x: 0.78, y: -0.06 }, { r: 'CM', x: 0, y: -0.16 }, { r: 'LM', x: -0.78, y: -0.06 },
        { r: 'ST', x: 0, y: 0.52 }
      ]
    }
  };

  /* ---------------------------------------------------------------
     Strings
     --------------------------------------------------------------- */
  /* ---------------------------------------------------------------
     Match objectives and the coin wallet
     Three per match: win it, keep a clean sheet, score twice.
     --------------------------------------------------------------- */
  FB.GOALS = {
    coins: { win: 12, draw: 5, cleanSheet: 8, twoGoals: 6, loss: 0 },
    evaluate: function (score, userHome) {
      var mine = userHome ? score[0] : score[1];
      var theirs = userHome ? score[1] : score[0];
      var out = [
        { key: 'goalWin', done: mine > theirs, coins: FB.GOALS.coins.win },
        { key: 'goalCleanSheet', done: theirs === 0, coins: FB.GOALS.coins.cleanSheet },
        { key: 'goalTwoGoals', done: mine >= 2, coins: FB.GOALS.coins.twoGoals }
      ];
      var total = 0;
      out.forEach(function (g) { if (g.done) total += g.coins; });
      if (mine === theirs) total += FB.GOALS.coins.draw;
      return { goals: out, coins: total, mine: mine, theirs: theirs };
    }
  };

  FB.I18N = {
    ar: {
      brandSub: 'كورة الدوري المصري',
      eyebrow: 'ماتش كورة',
      heroSub: 'اختار فريقك وانزل الملعب: مرر، سدد، واجري من غير ما تقف. ماتش كامل في دقايق — باللمس على الموبايل أو بالكيبورد.',
      modeQuick: 'ماتش سريع',
      modeLeague: 'الدوري',
      pickTeam: 'اختار فريقك',
      pickOpp: 'الخصم',
      leagueTitle: 'الدوري',
      viewTable: 'شوف الترتيب',
      format: 'نظام الماتش',
      format11: '١١ ضد ١١',
      format7: '٧ ضد ٧',
      difficulty: 'الصعوبة',
      diffEasy: 'سهل',
      diffNormal: 'متوسط',
      diffHard: 'صعب',
      diffPro: 'محترف',
      halfLen: 'مدة الشوط',
      half2: 'دقيقتين',
      half3: '٣ دقايق',
      half5: '٥ دقايق',
      sound: 'الصوت',
      kickOff: 'ابدأ الماتش',
      continueLeague: 'كمّل الدوري',
      controlsBtn: 'إزاي تلعب؟ (التحكم)',
      controlsTitle: 'التحكم',
      tabKeys: 'كمبيوتر',
      tabTouch: 'موبايل',
      cpGo: 'تمام، يلا',
      cpSkipAll: 'تخطي الإرشادات',
      cpIntro: 'هتظهرلك نصايح قصيرة في الماتش، كل واحدة مرة واحدة بس.',
      coachSkip: 'تخطي',
      kMove: 'حرّك اللاعب',
      kPass: 'تمرير',
      kPress: 'ضغط · استعادة الكورة', kPassLift: 'تمرير · امسك ترفعها',
      kShoot: 'تسديد · امسك للقوة وسيب',
      kTackle: 'التحام',
      kSprint: 'جري',
      kPause: 'إيقاف',
      kHold: 'امسك',
      kStick: 'الجويستيك',
      kArrows: 'الأسهم',
      hMove: 'حرّك اللاعب',
      hSprint: 'اجري أسرع',
      hPass: 'مرّر لزميلك',
      hShoot: 'قرّبت من المرمى: امسك التسديد وسيب',
      hTackle: 'الخصم معاه الكورة: اقترب والتحم',
      hSet: 'ركلة ثابتة: وجّه بالأسهم أو الجويستيك، وامسك التسديد وسيب',
      hFeint: 'واقف والمدافع جاي؟ المراوغة = فينت',
      hLow: 'نفَسك قِصر: سيب الجري شوية',
      hintTitle: 'التحكم',
      hintTouch: 'على الموبايل: الجويستيك للحركة، وزرار التمرير والتسديد (امسك الزرار للتسديدة القوية)، والعرضية، والجري، والالتحام.',
      hintKeys: 'على الكمبيوتر: الأسهم للحركة، A للتسديد (امسك للقوة)، S للتمرير (امسك لترفعها)، D للعرضية (دوسة منخفضة، امسك عالية)، X لاستعادة الكورة، E للجري. وأزرار اللمس تقدر تغيّرها من شاشة التحكم.',
      fineprint: 'أسماء الفرق حقيقية، والأطقم والقمصان من تصميمنا. اللعبة شغالة وبتتحسن.',
      btnPass: 'تمرير',
      btnSwitch: 'تبديل',
      hubTitle: 'بين المباريات', hubOthers: 'بقية الجولة', hubPos: 'مركزك', hubNext: 'الجولة الجاية', hubNoNext: 'مفيش مباريات فاضلة', hubSeasonDone: 'الموسم خلص',
      subsTitle: 'التبديلات',
      subsNone: 'مفيش حد محتاج تبديل دلوقتي. الفريق لسه فيه نفس.',
      subsLeftLbl: 'فاضل', subsUsed: 'التغييرات الثلاثة خلصت', subsBench: 'البدلاء', subsFresh: 'جاهز',
      subsPick: 'مين يخرج مكانه؟', subsBack: 'رجوع', subDoneHdr: 'التبديلات اللي عملتها', tickSub: 'تبديل',
      subSay: 'تبديل: دخل {in} مكان {out}',
      subNoNum: 'رقم', subOut: 'خرج', subIn: 'دخل', subWhy1: 'خلصان خالص، مبقى يجري', subWhy2: 'تعبان، سرعته قلت',
      posGK: 'حراسة', posDF: 'دفاع', posMF: 'وسط', posFW: 'هجوم',
      subsDo: 'نفّذ',
      subsLeftLbl: 'فاضل',
      startSeason: 'ابدأ موسم',
      noSeasonYet: 'لسه مفيش موسم. ابدأ واحد والترتيب هيتعمر لوحده.',
      btnShoot: 'تسديد',
      btnTrick: 'مراوغة',
      btnSprint: 'جري',
      btnTackle: 'التحام', btnPress: 'ضغط',
      btnCross: 'عرضية',
      actPress: 'ضغط',
      actLift: 'رفع الكرة',
      keysTitle: 'التحكم',
      keysNote: 'الأزرار',
      keysOpen: 'غيّر الأزرار',
      keysHint: 'اختار الزر وبعدين الحركة اللي عايزها عليه. لو الحركة موجودة على زر تاني، الزرين هيتبادلوا.',
      keysReset: 'رجّع الأزرار الافتراضية',
      keysPick: 'اختار الحركة',
      slot_shoot: 'الزرار الكبير تحت يمين', slot_pass: 'جنبه، تحت يمين', slot_cross: 'شمال التسديد',
      slot_sprint: 'فوق التسديد', slot_tackle: 'فوق التمرير', slot_switch: 'تحت شمال',
      rotateTitle: 'لف الموبايل بالعرض',
      rotateSub: 'اللعبة مصممة على الشاشة العريضة عشان تشوف الملعب كله.',
      rotateGo: 'كمّل بالعرض',
      rotateQuit: 'خروج من الماتش',
      fsOff: 'خروج من ملء الشاشة',
      autoSwitch: 'التبديل التلقائي',
      autoFull: 'كامل',
      autoSemi: 'نصفي',
      autoOff: 'مقفول',
      switchSens: 'حساسية التبديل',
      sensLow: 'قليلة',
      sensMid: 'متوسطة',
      sensHigh: 'عالية',
      goals: 'أهداف',
      motm: 'رجل الماتش',
      rating: 'التقييم',
      soundTitle: 'الصوت',
      volCrowd: 'الجمهور',
      volSfx: 'المؤثرات',
      volComm: 'التعليق',
      commFormation: '{a} بيلعب {f0}، و{b} بيلعب {f1}.',
      commentKickoff1: 'يلا بينا! الكورة بقت في الملعب والجمهور واقف على رجليه!',
      commentKickoff2: 'بداية الماتش! الجو مولّع والفريقين عايزين يكسبوا!',
      commentGoal1: 'جووووول! جوووول يا ولاد! الكورة في الشبكة والملعب انفجر!',
      commentGoal2: 'هدف! هدف ولا أروع! شوف الجمهور عمل إيه!',
      commentGoal3: 'جول! دخلت! مفيش أحلى من كده في الكورة!',
      commentSave1: 'تصدي رهيب! الحارس طار وطلع الكورة من على الخط!',
      commentSave2: 'إيه الحلاوة دي! الحارس أنقذ فريقه من هدف محقق!',
      commentCorner1: 'الكورة خرجت... ركنية! الكل طالع في المنطقة دلوقتي!',
      commentOff1: 'تسلل! الراية اترفعت واللعب اتوقف، كان متقدم على المدافعين!',
      commentOff2: 'تسلل واضح! الحكم وقف اللعب قبل ما الكورة توصل!',
      tickOff: 'تسلل على',
      offsideMsg: 'تسلل',
      commentFoul1: 'خطأ! الحكم وقف اللعب، والخصم مش مبسوط خالص!',
      commentPen1: 'بنالتي! الموقف كله على رجل اللي واقف ورا الكورة!',
      commentHalf1: 'صافرة نص الوقت! الماتش لسه مفتوح على الآخر!',
      commentBlock1: 'صدها بجسمه! المدافع رمى نفسه في الكورة ومنع الخطر!',
      commentKickoff3: 'يلا بينا يا جماعة، الكورة بتدور والملعب كله كلام!',
      commentPoss1: 'سيطرة تامة! الفريق بيلف بالكورة والخصم بيجري وراها!',
      commentPoss2: 'الكورة ماسكة في رجلهم، بيمرّروا وبيلعبوا كأنهم في تدريب!',
      commentPoss3: 'شوف الاستحواذ ده! كل تمريرة في رجل صاحبها!',
      commentOwn1: 'الكورة ورا! طلّعها باللعب يا عم.',
      commentOwn2: 'هدوء في الخلف... استنى الفرصة.',
      commentOwn3: 'ضغط! ضغط! مش وقت الكلام.',
      commentOwn4: 'شيلها من هنا بسرعة!',
      commentOwn5: 'الكورة معانا... بس مفيش مساحات.',
      commentMid1: 'تبادل في النص... نظافة.',
      commentMid2: 'معركة في الوسط! كل كورة عليها.',
      commentMid3: 'يمين... شمال... بيدور على فتحة.',
      commentMid4: 'تمرير قصير... صبر يا ولاد.',
      commentMid5: 'الوسط زحمة! مفيش نفس.',
      commentMid6: 'استنى الغلطة... وأطلع بسرعة.',
      commentAtt1: 'هجمة! كلهم طالعين.',
      commentAtt2: 'التالت الأخير! يلا بينا.',
      commentAtt3: 'على الجناح! اجري يا عم.',
      commentAtt4: 'الكورة في الجنب... مستنية الدعم.',
      commentAtt5: 'استحواذ! والفرصة قربت.',
      commentAtt6: 'بينية!! والدفاع قطعها... للأسف.',
      commentBox1: 'جوّه المنطقة!! لحظة خطيرة!',
      commentBox2: 'ضغط! ضغط! والدفاع بيشيل.',
      commentBox3: 'عرضية جاية! المنطقة مليانة!',
      commentBox4: 'في الـ18! الجمهور واقف!',
      commentTense1: 'خطر!! الكورة في منطقتنا!',
      commentTense2: 'شيلوها! شيلوها من هنا!',
      commentTense3: 'قلبي واقف... ركزوا!',
      commentThrow1: 'تماس... والكورة رجعت.',
      commentThrow2: 'تماس سريع! نلحق المساحة.',
      commentGoalKick1: 'خروج من المرمى... والكورة لقدام.',
      commentGoalKick2: 'الحارس بيبدأ من ورا.',
      commentTackle1: 'تدخل! واخدها منه!',
      commentTackle2: 'قطعها! الكورة لينا.',
      commentTackle3: 'دفاع صلب! مفيش كلام.',
      commentPass1: 'تمريرة تقطع نص الملعب! إيه الشغل ده!',
      commentPass2: 'تمريرة في العمق! المدافعين اتلخبطوا خلاص!',
      commentPass3: 'كورة ساقطة في الفراغ، واللاعب طلع بيها لوحده!',
      commentRun1: 'عدّى المدافع وكأنه مش موجود! جري في المساحة!',
      commentRun2: 'انطلاقة سريعة! محدش قادر يلحقه!',
      commentMiss1: 'سدد! والكورة عدت جانب القائم بشبر!',
      commentMiss2: 'يا سلام لو دخلت! الكورة فوق العارضة بشبر!',
      commentMiss3: 'ضربها بقوة... وخارج! الجمهور بيزفّر!',
      commentPost1: 'في القائم! يا حظه العاثر، الكورة رجعت من الخشب!',
      commentPost2: 'العارضة! الكورة رجعت والملعب كله شهق!',
      commentCorner2: 'ركنية تانية! المنطقة بقت زحمة والكل مستني!',
      commentFoul2: 'دخل عليه متأخر! الحكم شافها على طول!',
      commentYellow1: 'كارت أصفر! الحكم حذّره واللعيب مش مقتنع!',
      commentYellow2: 'إنذار! المرة الجاية هيطلع من الملعب!',
      commentRed1: 'كارت أحمر! طرده! الفريق هيكمل بعشرة!',
      commentHalf2: 'خلص الشوط الأول! الفرقتين داخلين الاستراحة والنتيجة لسه مفتوحة!',
      commentFull1: 'صافرة النهاية! الماتش خلص والنتيجة على لوحة النتايج!',
      commentFull2: 'انتهى الوقت! تصفيق من الجمهور، وماتش يستاهل!',
      commentLate1: 'دخلنا في الدقايق الأخيرة! الوقت بيجري والكل مستعجل!',
      commentLate2: 'آخر كام دقيقة! أي كورة هنا ممكن تحسم الماتش!',
      commentSave3: 'تصدي بكتفه! الحارس مش سايب حاجة تعدي النهاردة!',
      paused: 'اللعبة واقفة',
      resume: 'كمّل',
      close: 'قفل',
      restart: 'من الأول',
      quit: 'اخرج للقائمة',
      fullTime: 'نهاية الماتش',
      halfTime: 'نهاية الشوط الأول',
      secondHalf: 'الشوط التاني',
      goal: 'هدف!',
      kickoffMsg: 'بداية الماتش',
      throwIn: 'رمية تماس',
      corner: 'كورنر',
      goalKick: 'ضربة مرمى',
      freeKick: 'ضربة حرة',
      penalty: 'بلنتي',
      playAgain: 'ماتش تاني',
      backMenu: 'القائمة',
      thTeam: 'الفريق',
      thP: 'لعب',
      thW: 'فاز',
      thD: 'تعادل',
      thL: 'خسر',
      thGF: 'له',
      thGA: 'عليه',
      thPts: 'نقاط',
      yourTeam: 'فريقك',
      matchday: 'الجولة',
      nextUp: 'الجاية',
      noFixtures: 'مبارياتك في الدوري خلصت',
      champion: 'بطل الدوري',
      seasonOver: 'الموسم خلص',
      newSeason: 'موسم جديد',
      tableNote: 'الترتيب بيتحفظ على جهازك.',
      teamNote: 'اضغط على فريق',
      leagueNote: 'موسم كامل، ٩ جولات، والترتيب بيتحفظ',
      win: 'كسب',
      draw: 'تعادلت',
      loss: 'خسرت',
      pensWin: 'كسبت بالترجيح',
      pensLoss: 'خرجت بالترجيح',
      afterEt: 'بعد وقت إضافي',
      extraTime: 'وقت إضافي',
      pensStart: 'ركلات الترجيح',
      pensScored: 'جول!',
      pensSaved: 'مش جول',
      pensTally: 'الترجيح',
      pensYou: 'أنت',
      pensOpp: 'الخصم',
      pensKick: 'تسديدتك',
      pensKickOpp: 'تسديد الخصم',
      statShots: 'تسديدات',
      statOnTarget: 'على المرمى',
      statPossession: 'استحواذ',
      statTackles: 'التحامات',
      statSaves: 'تصديات الحارس',
      railTitle: 'الماتش دلوقتي',
      goalsTitle: 'أهداف الماتش',
      goalWin: 'اكسب الماتش',
      goalCleanSheet: 'شبكة نضيفة',
      goalTwoGoals: 'سجل هدفين',
      coinsEarned: 'كسبت',
      coinsShort: 'عملة',
      coinsTotal: 'رصيدك',
      drawCoins: 'التعادل بيديك',
      promoted: 'صعدت للقسم الأول',
      relegated: 'هبطت للقسم الثاني',
      seasonDone: 'الموسم خلص',
      kickoffAgain: 'ضربة البداية',
      quickMatch: 'ماتش سريع',
      trickDone: 'عدّى الراجل بقرار!',
      trickLost: 'كان قريب أوي — خدها منه',
      trickEmpty: 'مفيش حد قدامك تعّدي',
      htTitleFirst: 'إحصائيات الشوط الأول',
      htTitleSecond: 'إحصائيات الشوط التاني',
      htTitleEt: 'إحصائيات الوقت الإضافي',
      railHint: 'الكيبورد: الأسهم للحركة، مسافة تمرير، K تسديد، Shift جري، L التحام.',
      statCorners: 'الركنيات',
      statFouls: 'الأخطاء',
      tickCorner: 'ركنية لصالح',
      tickMiss: 'خارج',
      tickPost: 'في الخشب',
      tickFoul: 'خطأ لصالح',
      tickSave: 'تصدّي رائع من الحارس!',
      tickStoppage: 'وقت بدل ضائع',
      tickBlock: 'الدفاع يتصدّى للكرة!',
      htStatsTitle: 'إحصائيات الشوط الأول',
      htContinue: 'يلا الشوط التاني',
      statPasses: 'تمريرات',
      scorers: 'الأهداف',
      playerFallback: 'لاعب',
      noGoals: 'مفيش أهداف',
      compsTitle: 'البطولات',
      compPlay: 'العب',
      compNext: 'مباراتك ضد',
      compWon: 'بطل!',
      compOut: 'خرجت',
      compSoon: 'لم تبدأ',
      compWinnerIs: 'البطل:',
      trophyWon: 'بطل',
      mktTitle: 'سوق الانتقالات', mktBudget: 'الميزانية', mktWindow: 'النافذة',
      mktOpen: 'مفتوحة', mktClosed: 'مقفولة', mktBuy: 'السوق', mktSquadTab: 'فريقي',
      camTitle: 'الكاميرا', autoReplay: 'الإعادة التلقائية', camType: 'نوع الكاميرا', camHeight: 'ارتفاع الكاميرا', camZoom: 'تقريب الكاميرا', camDefault: 'الافتراضي',
      mktOffersTab: 'العروض', mktValue: 'القيمة', mktWage: 'الأجر', mktOvr: 'التقييم',
      mktOfferBtn: 'قدّم عرض', mktListBtn: 'للبيع', mktUnlistBtn: 'شيله',
      mktAccept: 'قبول', mktReject: 'رفض', mktCancel: 'إلغاء', mktRejected: 'العرض اترفض',
      mktAccepted: 'تم الاتفاق', mktCounter: 'طلبوا', mktBought: 'انضم لفريقك',
      mktNoOffers: 'مفيش عروض دلوقتي. العروض بتوصل بين جولات الدوري.',
      mktNoMoney: 'الميزانية مش كفاية', mktFull: 'قايمة الفريق مليانة',
      mktBidLbl: 'عرض', mktValueLbl: 'قيمة', mktWages: 'أجور/جولة', mktNews: 'أخبار السوق', mktRound: 'جولة', mktContract: 'عقد', mktYears: 'سنين',
      mktClosesIn: 'تقفل بعد', mktOpensIn: 'تفتح بعد', mktWindowOpenMsg: 'السوق مفتوح',
      mktWindowShutMsg: 'السوق مقفول', mktShut: 'السوق مقفول، استنى النافذة الجاية',
      mktWinOpenNews: 'فتحت نافذة الانتقالات', mktWinShutNews: 'قفلت نافذة الانتقالات', mktMillion: 'مليون', mktThousand: 'ألف', mktWeek: 'أسبوع', mktYear: 'سنة',
      mktAll: 'كل الأندية', mktAllPos: 'كل المراكز', mktSearch: 'دور على لاعب', mktNoHit: 'مفيش لاعب بالاسم ده', mktCloseWindow: 'اقفل النافذة', mktMarketBtn: 'السوق',
      mktPosGK: 'حراسة', mktPosDF: 'دفاع', mktPosMF: 'وسط', mktPosFW: 'هجوم',

      lineups: 'التشكيل',
      squadTitle: 'قائمة الفريق', squadOpen: 'شوف القائمة', capPick: 'خليه كابتن', capMark: 'الكابتن', squadOwn: 'الأسماء دي من اللعبة، مفيش مصدر خارجي',
      squadSource: 'المصدر', squadFrom: 'من', squadReal: 'لاعب بمصدر', squadMade: 'من اللعبة',
      ownGoal: 'في مرماه',
      setPieceHint: 'حرّك الجويستيك للتصويب، وامسك التسديد للقوة، وامسك العرضية ترفعها فوق الحيطة',
      penHint: 'ضربة جزاء: وجّه بالجويستيك، وامسك التسديد للقوة وسيب',
      penaltyKick: 'ضربة جزاء',
      kCross: 'عرضية · دوسة منخفضة، امساك عالية للمنطقة',
      kThrough: 'التحام · مع الكورة: بينية',
      kSwitch: 'تبديل اللاعب',
      hThrough: 'معاك كورة وفيه زميل متقدم: زر الالتحام = كورة بينية',
      hSwitch: 'الخصم معاه الكورة: زر التمرير بيبدّل اللاعب اللي بتتحكم فيه',
      goals: 'أهداف',
      kickerHome: 'على أرضك',
      kickerAway: 'بره أرضك',
      tapToStart: 'اضغط للبداية',
      rateNote: 'اللعبة دي لسه بتكبر. لو عايز حاجة معينة فيها، قولها وأنا أضيفها.'
    },
    en: {
      brandSub: 'Egyptian league football',
      eyebrow: 'Football',
      heroSub: 'Play with the Egyptian league clubs: pass, power shots, and sprints that never stop. Touch on your phone, keyboard on desktop.',
      modeQuick: 'Quick match',
      modeLeague: 'League',
      pickTeam: 'Pick your club',
      pickOpp: 'Opponent',
      leagueTitle: 'League',
      viewTable: 'View table',
      format: 'Match',
      format11: '11 v 11',
      format7: '7 v 7',
      difficulty: 'Difficulty',
      diffEasy: 'Easy',
      diffNormal: 'Medium',
      diffHard: 'Hard',
      diffPro: 'Pro',
      halfLen: 'Half length',
      half2: '2 min',
      half3: '3 min',
      half5: '5 min',
      sound: 'Sound',
      kickOff: 'Kick off',
      continueLeague: 'Continue league',
      controlsBtn: 'How to play (controls)',
      controlsTitle: 'Controls',
      tabKeys: 'Keyboard',
      tabTouch: 'Touch',
      cpGo: 'Got it, play',
      cpSkipAll: 'Skip the tips',
      cpIntro: 'Short tips appear during the match, each one only once.',
      coachSkip: 'Skip',
      kMove: 'Move the player',
      kPass: 'Pass',
      kPress: 'Press - win the ball back', kPassLift: 'Pass - hold to lift it',
      kShoot: 'Shoot (hold for power, release)',
      kTackle: 'Slide tackle',
      kSprint: 'Sprint',
      kPause: 'Pause',
      kHold: 'Hold',
      kStick: 'Joystick',
      kArrows: 'Arrow keys',
      hMove: 'Move your player',
      hSprint: 'Sprint to go faster',
      hPass: 'Pass to a teammate',
      hShoot: 'Close to goal: hold shoot, then release',
      hTackle: 'They have the ball: get close and slide',
      hSet: 'Set piece: aim with the arrows or stick, hold shoot, release',
      hFeint: 'Standing still with him closing? Skill = feint',
      hLow: 'Out of breath: ease off the sprint',
      hintTitle: 'Controls',
      hintTouch: 'On phone: joystick to move, pass, shoot (hold for power), sprint, slide tackle.',
      hintKeys: 'On desktop: arrows to move, A shoot (hold for power), S pass (hold to lift it), D cross (tap low, hold high), X win the ball back, E sprint. You can change the touch buttons from the controls screen.',
      fineprint: 'Club names are real. Kits and badges are our own design. The game is live and getting better.',
      btnPass: 'Pass',
      btnSwitch: 'Switch',
      hubTitle: 'Between matches', hubOthers: 'The rest of the matchday', hubPos: 'Your position', hubNext: 'Next up', hubNoNext: 'No fixtures left', hubSeasonDone: 'Season over',
      subsTitle: 'Substitutions',
      subsNone: 'Nobody needs to come off yet.',
      subsLeftLbl: 'left', subsUsed: 'All three changes are used', subsBench: 'The bench', subsFresh: 'fresh',
      subsPick: 'Who comes off for him?', subsBack: 'Back', subDoneHdr: 'Your changes', tickSub: 'Sub',
      subSay: 'Substitution: {in} on for {out}',
      subNoNum: 'No.', subOut: 'Off', subIn: 'On', subWhy1: 'Running on empty', subWhy2: 'Tiring, his legs have gone',
      posGK: 'GK', posDF: 'DEF', posMF: 'MID', posFW: 'FWD',
      subsDo: 'Make it',
      subsLeftLbl: 'left',
      startSeason: 'Start a season',
      noSeasonYet: 'No season yet. Start one and this table fills up.',
      btnShoot: 'Shoot',
      btnTrick: 'Skill',
      btnSprint: 'Sprint',
      btnTackle: 'Slide', btnPress: 'Press',
      btnCross: 'Cross',
      actPress: 'Press',
      actLift: 'Lift',
      keysTitle: 'Controls',
      keysNote: 'Buttons',
      keysOpen: 'Change buttons',
      keysHint: 'Pick a button, then pick the action you want on it. An action already on another button swaps with it.',
      keysReset: 'Reset to default buttons',
      keysPick: 'Pick the action',
      slot_shoot: 'the big one, bottom right', slot_pass: 'beside it, bottom right', slot_cross: 'left of shoot',
      slot_sprint: 'above shoot', slot_tackle: 'above pass', slot_switch: 'bottom left',
      rotateTitle: 'Turn your phone sideways',
      rotateSub: 'The game is built for a wide screen so you can see the whole pitch.',
      rotateGo: 'Keep going in landscape',
      rotateQuit: 'Leave the match',
      fsOff: 'Exit full screen',
      autoSwitch: 'Auto switch',
      autoFull: 'Full',
      autoSemi: 'Semi',
      autoOff: 'Off',
      switchSens: 'Switch sensitivity',
      sensLow: 'Low',
      sensMid: 'Medium',
      sensHigh: 'High',
      goals: 'Goals',
      motm: 'Man of the match',
      rating: 'Rating',
      soundTitle: 'Sound',
      volCrowd: 'Crowd',
      volSfx: 'Effects',
      volComm: 'Commentary',
      commFormation: '{a} line up {f0}, and {b} line up {f1}.',
      commentKickoff1: 'Away we go! The ball is rolling and the crowd is on its feet!',
      commentKickoff2: 'Kick off! Both sides want this one badly!',
      commentGoal1: 'Goooal! It is in the net and the place has gone up!',
      commentGoal2: 'What a goal! Look at that celebration!',
      commentGoal3: 'Goal! Nothing better than that in football!',
      commentSave1: 'What a save! The keeper flew across and clawed it off the line!',
      commentSave2: 'Superb stop! He rescued his side from a certain goal!',
      commentCorner1: 'Out for a corner! Everybody into the box now!',
      commentOff1: 'Offside! The flag is up and the whistle has gone.',
      commentOff2: 'Offside! He was past the last defender when the ball was played.',
      tickOff: 'Offside on',
      offsideMsg: 'Offside',
      commentFoul1: 'Foul! The whistle goes and the other bench is furious!',
      commentPen1: 'Penalty! The whole ground holds its breath!',
      commentHalf1: 'Half time! And this one is still wide open!',
      commentFull1: 'Full time! That is that, and the scoreline is in the book!',
      commentBlock1: 'Blocked! He threw his body in the way and snuffed it out!',
      commentKickoff3: 'Away we go, the ball is rolling and the ground is buzzing!',
      commentPoss1: 'Total control, they are knocking it about and the other lot are chasing shadows!',
      commentPoss2: 'It is stuck to their feet, pass after pass like a training drill!',
      commentPoss3: 'Look at this possession, every pass finds its man!',
      commentOwn1: 'Ball is back there! Play it out.',
      commentOwn2: 'Calm at the back... wait for it.',
      commentOwn3: 'Pressure! No time to think.',
      commentOwn4: 'Get it out of there!',
      commentOwn5: 'We have it... but there is no space.',
      commentMid1: 'Quick exchange in midfield... clean.',
      commentMid2: 'A battle in the middle! Every ball contested.',
      commentMid3: 'Right... left... looking for a gap.',
      commentMid4: 'Short passes... patience.',
      commentMid5: 'The middle is crowded! No room to breathe.',
      commentMid6: 'Wait for the mistake... then go.',
      commentAtt1: 'Attack! Everyone is up.',
      commentAtt2: 'Final third! Let us go.',
      commentAtt3: 'Down the wing! Run.',
      commentAtt4: 'Out wide... waiting for support.',
      commentAtt5: 'Possession! The chance is coming.',
      commentAtt6: 'The through ball! Cut out... unlucky.',
      commentBox1: 'Inside the box! Dangerous moment!',
      commentBox2: 'Pressure! The defence is hanging on.',
      commentBox3: 'Cross coming! The box is full!',
      commentBox4: 'Inside the eighteen! The crowd is up!',
      commentTense1: 'Danger! The ball is in our box!',
      commentTense2: 'Clear it! Get it out!',
      commentTense3: 'My heart stopped... concentrate!',
      commentThrow1: 'Throw in... we are back under way.',
      commentThrow2: 'Quick throw! Take the space.',
      commentGoalKick1: 'Goal kick... long ball.',
      commentGoalKick2: 'The keeper starts it from the back.',
      commentTackle1: 'The tackle! Taken off him!',
      commentTackle2: 'Cut out! That is ours.',
      commentTackle3: 'Solid defending! Nothing given away.',
      commentPass1: 'That pass cut the pitch in half!',
      commentPass2: 'Threaded through the middle, the defenders are all over the place!',
      commentPass3: 'Dropped into space and he is away on his own!',
      commentRun1: 'Went past his man like he was not there!',
      commentRun2: 'What a burst of pace, nobody is catching him!',
      commentMiss1: 'He has hit it and it is inches wide of the post!',
      commentMiss2: 'Oh that was close, a foot over the bar!',
      commentMiss3: 'He leathered it and it is wide, the crowd groans!',
      commentPost1: 'Off the post! Nothing lucky about that for the striker!',
      commentPost2: 'The crossbar! It bounced out and the whole ground gasped!',
      commentCorner2: 'Another corner, the box is packed and everyone is waiting!',
      commentFoul2: 'Late challenge, and the referee saw it straight away!',
      commentYellow1: 'Yellow card! The referee has had a word and he is not happy!',
      commentYellow2: 'Booked! One more of those and he is off!',
      commentRed1: 'Red card! He is off and they finish with ten!',
      commentHalf2: 'That is the half, both sides go in and it is still wide open!',
      commentFull1: 'The final whistle, it is over and the scoreboard says it all!',
      commentFull2: 'Time up, applause from the crowd and this one deserved it!',
      commentLate1: 'We are into the last few minutes, the clock is running and everyone is rushing!',
      commentLate2: 'Final minutes now, any ball here could settle it!',
      commentSave3: 'Superb stop with the shoulder, the keeper is not letting anything past today!',
      paused: 'Paused',
      resume: 'Resume',
      close: 'Close',
      restart: 'Restart',
      quit: 'Quit to menu',
      fullTime: 'Full time',
      halfTime: 'Half time',
      secondHalf: 'Second half',
      goal: 'GOAL!',
      kickoffMsg: 'Kick off',
      throwIn: 'Throw-in',
      corner: 'Corner',
      goalKick: 'Goal kick',
      freeKick: 'Free kick',
      penalty: 'Penalty',
      playAgain: 'Play again',
      backMenu: 'Menu',
      thTeam: 'Club',
      thP: 'P',
      thW: 'W',
      thD: 'D',
      thL: 'L',
      thGF: 'GF',
      thGA: 'GA',
      thPts: 'Pts',
      yourTeam: 'Your club',
      matchday: 'Matchday',
      nextUp: 'Next',
      noFixtures: 'No fixtures left',
      champion: 'Champions',
      seasonOver: 'Season over',
      newSeason: 'New season',
      tableNote: 'The table is saved on this device.',
      teamNote: 'Tap a club',
      leagueNote: 'A full season, 9 matchdays',
      win: 'You won',
      draw: 'Draw',
      loss: 'You lost',
      pensWin: 'Won on penalties',
      pensLoss: 'Out on penalties',
      afterEt: 'after extra time',
      extraTime: 'Extra time',
      pensStart: 'Penalties',
      pensScored: 'Scored',
      pensSaved: 'Missed',
      pensTally: 'Penalties',
      pensYou: 'You',
      pensOpp: 'Them',
      pensKick: 'Your kick',
      pensKickOpp: 'Their kick',
      statShots: 'Shots',
      statOnTarget: 'On target',
      statPossession: 'Possession',
      statTackles: 'Tackles',
      statSaves: 'Saves',
      railTitle: 'Live match',
      goalsTitle: 'Match objectives',
      goalWin: 'Win the match',
      goalCleanSheet: 'Clean sheet',
      goalTwoGoals: 'Score two',
      coinsEarned: 'Earned',
      coinsShort: 'coins',
      coinsTotal: 'Balance',
      drawCoins: 'A draw pays',
      promoted: 'Promoted to the first division',
      relegated: 'Relegated to the second division',
      seasonDone: 'Season over',
      kickoffAgain: 'Kick-off',
      quickMatch: 'Quick match',
      trickDone: 'Beaten him with a decision',
      trickLost: 'Too close - he took it',
      trickEmpty: 'Nobody in front of you',
      htTitleFirst: 'First half stats',
      htTitleSecond: 'Second half stats',
      htTitleEt: 'Extra time stats',
      railHint: 'Keyboard: arrows to move, Space to pass, K to shoot, Shift to sprint, L to tackle.',
      statCorners: 'Corners',
      statFouls: 'Fouls',
      tickCorner: 'Corner for',
      tickMiss: 'Wide',
      tickPost: 'Off the woodwork',
      tickFoul: 'Free kick for',
      tickSave: 'Fine save by the keeper!',
      tickStoppage: 'Stoppage time',
      tickBlock: 'Blocked by the defence!',
      htStatsTitle: 'Half-time stats',
      htContinue: 'Start the second half',
      statPasses: 'Passes',
      scorers: 'Goals',
      playerFallback: 'Player',
      noGoals: 'No goals',
      compsTitle: 'Competitions',
      compPlay: 'Play',
      compNext: 'Your tie against',
      compWon: 'Champions',
      compOut: 'Knocked out',
      compSoon: 'Not started',
      compWinnerIs: 'Won by',
      trophyWon: 'Champions',
      mktTitle: 'Transfer market', mktBudget: 'Budget', mktWindow: 'Window',
      mktOpen: 'open', mktClosed: 'closed', mktBuy: 'Market', mktSquadTab: 'My squad',
      camTitle: 'Camera', autoReplay: 'Auto Replay', camType: 'Camera type', camHeight: 'Camera height', camZoom: 'Camera zoom', camDefault: 'Default',
      mktOffersTab: 'Offers', mktValue: 'Value', mktWage: 'Wage', mktOvr: 'Rating',
      mktOfferBtn: 'Make an offer', mktListBtn: 'List', mktUnlistBtn: 'Unlist',
      mktAccept: 'Accept', mktReject: 'Reject', mktCancel: 'Cancel', mktRejected: 'Offer rejected',
      mktAccepted: 'Agreed', mktCounter: 'They want', mktBought: 'joins your squad',
      mktNoOffers: 'No offers right now. Offers arrive between league rounds.',
      mktNoMoney: 'Not enough budget', mktFull: 'Squad is full',
      mktBidLbl: 'bid', mktValueLbl: 'value', mktWages: 'Wages/round', mktNews: 'Market news', mktRound: 'rounds', mktContract: 'Contract', mktYears: 'yrs',
      mktClosesIn: 'closes in', mktOpensIn: 'opens in', mktWindowOpenMsg: 'The window is open',
      mktWindowShutMsg: 'The window is shut', mktShut: 'The window is shut, wait for the next one',
      mktWinOpenNews: 'The transfer window opened', mktWinShutNews: 'The transfer window shut', mktMillion: 'M', mktThousand: 'k', mktWeek: 'week', mktYear: 'y',
      mktAll: 'All clubs', mktAllPos: 'All positions', mktSearch: 'Search a player', mktNoHit: 'No player by that name', mktCloseWindow: 'Close window', mktMarketBtn: 'Market',
      mktPosGK: 'GK', mktPosDF: 'DF', mktPosMF: 'MF', mktPosFW: 'FW',

      lineups: 'Line-ups',
      squadTitle: 'Squad', squadOpen: 'View squad', capPick: 'Make captain', capMark: 'Captain', squadOwn: 'These names are the game\'s own, not from a source',
      squadSource: 'Source', squadFrom: 'from', squadReal: 'sourced players', squadMade: 'the game\'s own',
      ownGoal: 'own goal',
      setPieceHint: 'Aim with the stick, hold shoot for power, hold cross to lift it over the wall',
      penHint: 'Penalty: aim with the stick, hold shoot for power, release',
      penaltyKick: 'Penalty',
      kCross: 'Cross - tap for a low driven one, hold for a floated one',
      kThrough: 'Slide - with the ball: through ball',
      kSwitch: 'Switch player',
      hThrough: 'On the ball with a runner ahead: the slide button plays a through ball',
      hSwitch: 'They have the ball: the pass button switches the player you control',
      goals: 'Goals',
      kickerHome: 'At home',
      kickerAway: 'Away',
      tapToStart: 'Tap to start',
      rateNote: 'This game keeps growing. Tell me what to add.'
    }
  };

  /* ---------------------------------------------------------------
     The African clubs the Egyptian sides actually meet in CAF competition.
     Names are public; the ratings and the colours are the game's own, set for
     balance, and the badges are original - no real crest is reproduced.
     str is 1..10 the same scale the Egyptian clubs use.
     --------------------------------------------------------------- */
  FB.AFRICA = [
    { id: 'sundowns', ar: 'ماميلودي صنداونز', en: 'Mamelodi Sundowns', str: 9, c1: '#F7D417', c2: '#0B3D2E', ink: '#0B3D2E' },
    { id: 'stellenbosch', ar: 'ستيلينبوش', en: 'Stellenbosch', str: 7, c1: '#8E1B2B', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'hilal', ar: 'الهلال السوداني', en: 'Al Hilal Omdurman', str: 7, c1: '#1B4FA0', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'merrikh', ar: 'المريخ', en: 'Al Merrikh', str: 6, c1: '#C8102E', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'mazembe', ar: 'تي بي مازيمبي', en: 'TP Mazembe', str: 8, c1: '#111111', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'maniema', ar: 'مانييما يونيون', en: 'Maniema Union', str: 6, c1: '#0E7A4A', c2: '#F7D417', ink: '#F2FFF8' },
    { id: 'raja', ar: 'الرجاء البيضاوي', en: 'Raja Casablanca', str: 8, c1: '#0E7A4A', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'wydad', ar: 'الوداد البيضاوي', en: 'Wydad', str: 8, c1: '#C8102E', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'far', ar: 'الجيش الملكي', en: 'FAR Rabat', str: 7, c1: '#1B4FA0', c2: '#F7D417', ink: '#F2FFF8' },
    { id: 'esperance', ar: 'الترجي التونسي', en: 'Esperance de Tunis', str: 9, c1: '#C8102E', c2: '#F7D417', ink: '#F2FFF8' },
    { id: 'clubafricain', ar: 'النادي الإفريقي', en: 'Club Africain', str: 7, c1: '#C8102E', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'etoile', ar: 'نجم الساحل', en: 'Etoile du Sahel', str: 7, c1: '#F7D417', c2: '#111111', ink: '#111111' },
    { id: 'belouizdad', ar: 'شباب بلوزداد', en: 'CR Belouizdad', str: 7, c1: '#F2FFF8', c2: '#C8102E', ink: '#C8102E' },
    { id: 'mcalger', ar: 'مولودية الجزائر', en: 'MC Alger', str: 7, c1: '#0E7A4A', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'jsk', ar: 'شبيبة القبائل', en: 'JS Kabylie', str: 6, c1: '#F7D417', c2: '#0E7A4A', ink: '#111111' },
    { id: 'simba', ar: 'سيمبا', en: 'Simba', str: 7, c1: '#C8102E', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'yanga', ar: 'يانغ أفريكانز', en: 'Young Africans', str: 7, c1: '#F7D417', c2: '#0E7A4A', ink: '#111111' },
    { id: 'petro', ar: 'بترو أتلتيكو', en: 'Petro de Luanda', str: 7, c1: '#1B4FA0', c2: '#F7D417', ink: '#F2FFF8' },
    { id: 'sagrada', ar: 'ساجرادا إسبيرانسا', en: 'Sagrada Esperanca', str: 6, c1: '#0E7A4A', c2: '#F7D417', ink: '#F2FFF8' },
    { id: 'asec', ar: 'أسيك ميموزا', en: 'ASEC Mimosas', str: 7, c1: '#F7D417', c2: '#111111', ink: '#111111' },
    { id: 'enyimba', ar: 'إنييمبا', en: 'Enyimba', str: 6, c1: '#1B4FA0', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'rivers', ar: 'ريفرز يونايتد', en: 'Rivers United', str: 6, c1: '#F2FFF8', c2: '#1B4FA0', ink: '#1B4FA0' },
    { id: 'coton', ar: 'كوتون سبور', en: 'Coton Sport', str: 6, c1: '#0E7A4A', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'zesco', ar: 'زيسكو يونايتد', en: 'Zesco United', str: 6, c1: '#F7D417', c2: '#1B4FA0', ink: '#111111' },
    { id: 'redarrows', ar: 'ريد أروز', en: 'Red Arrows', str: 5, c1: '#C8102E', c2: '#F2FFF8', ink: '#F2FFF8' },
    { id: 'djoliba', ar: 'جوليبا', en: 'Djoliba', str: 6, c1: '#0E7A4A', c2: '#C8102E', ink: '#F2FFF8' },
    { id: 'stademalien', ar: 'ستاد ماليان', en: 'Stade Malien', str: 6, c1: '#F2FFF8', c2: '#0E7A4A', ink: '#0E7A4A' },
    { id: 'asko', ar: 'أسكو دي كارا', en: 'ASKO de Kara', str: 5, c1: '#F7D417', c2: '#0E7A4A', ink: '#111111' }
  ];

  /* ---------------------------------------------------------------
     One season, six competitions. Knockout competitions are built as rounds;
     the user's own tie in each round is left open for him to play, everything
     else is settled by club strength with a seed so a season is reproducible.
     --------------------------------------------------------------- */
  FB.buildSeason = function (teamId, seed) {
    var st = seed || 1;
    function rnd() { st = (st * 1103515245 + 12345) & 0x7fffffff; return st / 0x7fffffff; }
    function str(id) {
      var e = FB.TEAMS.filter(function (t) { return t.id === id; })[0];
      if (e) return e.str || 5;
      var f = FB.AFRICA.filter(function (t) { return t.id === id; })[0];
      return f ? f.str : 5;
    }
    function sim(a, b) { return (str(a) + rnd() * 2.2) >= (str(b) + rnd() * 2.2) ? a : b; }

    // a knockout the user is in: his tie waits for him, the others are settled.
    // the bracket is padded to a power of two with byes for the strongest clubs,
    // so ten clubs make two play-in ties and a clean eight in the next round
    function rname(n) { return n >= 16 ? 'round16' : (n === 8 ? 'quarter' : (n === 4 ? 'semi' : (n === 2 ? 'final' : 'round1'))); }
    function knockout(ids, userIn) {
      var list = ids.slice(), rounds = [];
      var size = 1; while (size < list.length) size *= 2;
      var byes = size - list.length;
      var current = list.slice(byes);          // the weakest clubs play the first round
      var carried = list.slice(0, byes);       // the strongest sit it out
      var guard = 0;
      while ((current.length > 1 || carried.length) && guard++ < 8) {
        var n = current.length + carried.length;
        var pairs = [], winners = [], userTie = null, i, a, b;
        for (i = 0; i + 1 < current.length; i += 2) {
          a = current[i]; b = current[i + 1];
          pairs.push([a, b]);
          if (userIn && (a === userIn || b === userIn)) {
            userTie = { me: userIn, opp: a === userIn ? b : a, pair: pairs.length - 1 };
            winners.push(null);
          } else winners.push(sim(a, b));
        }
        if (i < current.length) winners.push(current[i]);
        rounds.push({ name: rname(n), pairs: pairs, winners: winners, userTie: userTie, open: !!userTie, carried: carried.slice() });
        if (userTie) return { rounds: rounds, winner: null, team: teamId };
        var w = winners.concat(carried);
        carried = [];
        if (w.length === 1) return { rounds: rounds, winner: w[0], team: teamId };
        current = w;
      }
      var lastR = rounds[rounds.length - 1];
      return { rounds: rounds, winner: lastR && lastR.winners.length === 1 ? lastR.winners[0] : null, team: teamId };
    }

    var egypt = FB.TEAMS.map(function (t) { return t.id; });
    var afr = FB.AFRICA.map(function (c) { return c.id; });
    var top = egypt.slice().sort(function (x, y) { return str(y) - str(x); });
    // season one seeds the African places on strength; later seasons use the qualification
    var cl = [top[0], top[1]].concat(afr.slice(0, 14));
    var cf = [top[2], top[3]].concat(afr.slice(14, 28));
    var s = {
      seed: seed || 1,
      team: teamId,
      cup: knockout(egypt.slice().sort(function () { return rnd() - 0.5; }), teamId),
      cafCl: knockout(cl.sort(function () { return rnd() - 0.5; }), cl.indexOf(teamId) >= 0 ? teamId : null),
      cafConfed: knockout(cf.sort(function () { return rnd() - 0.5; }), cf.indexOf(teamId) >= 0 ? teamId : null),
      egyptSuper: { pairs: [[top[0], top[1]]], winner: null, open: false },
      cafSuper: { pairs: [], winner: null, open: false }
    };
    return s;
  };

  /* he played his tie: record it and carry the competition on, settling every
     round that does not involve him until his next tie opens or it is decided */
  FB.playUserTie = function (comp, userWon) {
    if (!comp || !comp.rounds) return comp;
    function rname(n) { return n === 2 ? 'final' : (n === 4 ? 'semi' : (n === 8 ? 'quarter' : (n === 16 ? 'round16' : 'round1'))); }
    function str(id) {
      var e = FB.TEAMS.filter(function (t) { return t.id === id; })[0];
      if (e) return e.str || 5;
      var f = FB.AFRICA.filter(function (t) { return t.id === id; })[0];
      return f ? f.str : 5;
    }
    var st = comp.seed || 1;
    function rnd() { st = (st * 1103515245 + 12345) & 0x7fffffff; return st / 0x7fffffff; }
    function sim(a, b) { return (str(a) + rnd() * 2.2) >= (str(b) + rnd() * 2.2) ? a : b; }

    var guard = 0;
    while (guard++ < 8) {
      var last = comp.rounds[comp.rounds.length - 1];
      if (!last || !last.open || !last.userTie) break;
      var t = last.userTie;
      last.winners[t.pair] = userWon ? t.me : t.opp;
      last.open = false;
      var winners = last.winners.slice();
      var list = winners.concat(last.carried || []);
      if (list.length === 1) { comp.winner = list[0]; return comp; }
      var pairs = [], w2 = [], userTie = null, i;
      for (i = 0; i + 1 < list.length; i += 2) {
        var a = list[i], b = list[i + 1];
        pairs.push([a, b]);
        if (a === comp.team || b === comp.team) { userTie = { me: comp.team, opp: a === comp.team ? b : a, pair: pairs.length - 1 }; w2.push(null); }
        else w2.push(sim(a, b));
      }
      if (i < list.length) w2.push(list[i]);
      comp.rounds.push({ name: rname(list.length), pairs: pairs, winners: w2, userTie: userTie, open: !!userTie, carried: [] });
      if (userTie) return comp;
      if (w2.length === 1) { comp.winner = w2[0]; return comp; }
      // nobody of ours left in it: settle the rest in one go
      var rest = w2;
      while (rest.length > 1) {
        var p2 = [], w3 = [], j;
        for (j = 0; j + 1 < rest.length; j += 2) { p2.push([rest[j], rest[j + 1]]); w3.push(sim(rest[j], rest[j + 1])); }
        if (j < rest.length) w3.push(rest[j]);
        comp.rounds.push({ name: rname(rest.length), pairs: p2, winners: w3, userTie: null, open: false });
        rest = w3;
      }
      comp.winner = rest[0];
      return comp;
    }
    return comp;
  };

  /* A competition the user's club is not even in has to reach an end of its own, or the
     row sits on "not started" for a whole season and reads as a broken competition.
     This plays the rest of it out on club strength and names a winner. */
  FB.settleComp = function (comp) {
    if (!comp || comp.winner) return comp;
    if (!comp.rounds) {
      // a one-match competition: ninety minutes, decided on strength with a coin
      if (comp.pairs && comp.pairs.length) {
        var st1 = comp.seed || 7;
        function rnd1() { st1 = (st1 * 1103515245 + 12345) & 0x7fffffff; return st1 / 0x7fffffff; }
        function str1(id) {
          var e1 = FB.TEAMS.filter(function (t) { return t.id === id; })[0];
          if (e1) return e1.str || 5;
          var f1 = FB.AFRICA.filter(function (t) { return t.id === id; })[0];
          return f1 ? f1.str : 5;
        }
        var pr1 = comp.pairs[0];
        comp.winner = (str1(pr1[0]) + rnd1() * 2.2) >= (str1(pr1[1]) + rnd1() * 2.2) ? pr1[0] : pr1[1];
      }
      return comp;
    }
    if (!comp.rounds.length) return comp;
    var st = comp.seed || 7;
    function rnd() { st = (st * 1103515245 + 12345) & 0x7fffffff; return st / 0x7fffffff; }
    function str(id) {
      var e = FB.TEAMS.filter(function (t) { return t.id === id; })[0];
      if (e) return e.str || 5;
      var f = FB.AFRICA.filter(function (t) { return t.id === id; })[0];
      return f ? f.str : 5;
    }
    function sim(a, b) { return (str(a) + rnd() * 2.2) >= (str(b) + rnd() * 2.2) ? a : b; }
    var guard = 0;
    while (guard++ < 12) {
      var last = comp.rounds[comp.rounds.length - 1];
      if (!last) return comp;
      var list = [], i;
      for (i = 0; i < (last.pairs || []).length; i++) {
        list.push(last.winners[i] || sim(last.pairs[i][0], last.pairs[i][1]));
      }
      if (last.carried) list = list.concat(last.carried);
      if (!list.length) return comp;
      if (list.length === 1) { comp.winner = list[0]; return comp; }
      var pairs = [], winners = [];
      for (i = 0; i + 1 < list.length; i += 2) {
        pairs.push([list[i], list[i + 1]]);
        winners.push(sim(list[i], list[i + 1]));
      }
      var carried = i < list.length ? [list[i]] : [];
      comp.rounds.push({ name: 'final', pairs: pairs, winners: winners, userTie: null, open: false, carried: carried });
      if (winners.length === 1 && !carried.length) { comp.winner = winners[0]; return comp; }
    }
    return comp;
  };

  /* the six competitions of one season */
  FB.COMPS = [
    { id: 'league', ar: 'الدوري المصري', en: 'Egyptian League', kind: 'league' },
    { id: 'cup', ar: 'كأس مصر', en: 'Egypt Cup', kind: 'cup' },
    { id: 'egyptSuper', ar: 'السوبر المصري', en: 'Egyptian Super Cup', kind: 'super' },
    { id: 'cafCl', ar: 'دوري أبطال أفريقيا', en: 'CAF Champions League', kind: 'africa' },
    { id: 'cafConfed', ar: 'كأس الكونفدرالية', en: 'CAF Confederation Cup', kind: 'africa' },
    { id: 'cafSuper', ar: 'السوبر الأفريقي', en: 'African Super Cup', kind: 'super' }
  ];

  /* ---------------------------------------------------------------
     Season qualification. One season feeds the next: where a club finishes
     decides which African competition it walks into. Pure data in, pure data out,
     so it can be checked without playing a ball.
     rows: league table rows in order, best first: [{ id, pts, gf, ga }]
     cupWinner: club id of the Egypt Cup winner, or null if the cup was not played
     --------------------------------------------------------------- */
  /* Egypt Cup: a knockout that fits ten clubs. Two play-in ties make eight, then
     quarter finals, semis and the final. A tie is decided by club strength with a
     seeded coin so the same season always plays out the same way. */
  FB.cupRun = function (ids, strengthOf, seed) {
    var st = seed || 1;
    function rnd() { st = (st * 1103515245 + 12345) & 0x7fffffff; return st / 0x7fffffff; }
    function tie(a, b) {
      var sa = strengthOf(a) + rnd() * 2.5, sb = strengthOf(b) + rnd() * 2.5;
      return sa >= sb ? a : b;
    }
    var list = (ids || []).slice(), rounds = [];
    // ten clubs: the bottom four play two ties in the first round and the top six
    // go straight through, which leaves a clean eight for the quarter finals
    if (list.length === 10) {
      var p1 = [list[6], list[7]], p2 = [list[8], list[9]];
      var w1 = tie(p1[0], p1[1]), w2 = tie(p2[0], p2[1]);
      rounds.push({ name: 'round1', pairs: [p1, p2], winners: [w1, w2] });
      list = list.slice(0, 6).concat([w1, w2]);
    }
    while (list.length > 1) {
      var pairs = [], winners = [], i;
      for (i = 0; i + 1 < list.length; i += 2) { pairs.push([list[i], list[i + 1]]); winners.push(tie(list[i], list[i + 1])); }
      if (i < list.length) winners.push(list[i]);
      rounds.push({ name: list.length === 2 ? 'final' : (list.length === 4 ? 'semi' : 'quarter'), pairs: pairs, winners: winners });
      list = winners;
    }
    return { rounds: rounds, winner: list[0] || null };
  };

  FB.qualify = function (rows, cupWinner) {
    var order = (rows || []).slice().sort(function (a, b) {
      if (b.pts !== a.pts) return b.pts - a.pts;
      var dg = (b.gf - b.ga) - (a.gf - a.ga);
      if (dg) return dg;
      return (b.gf || 0) - (a.gf || 0);
    });
    var ids = order.map(function (r) { return r.id; });
    var out = {
      champions: [],        // CAF Champions League
      confederation: [],    // CAF Confederation Cup
      egyptSuper: [],       // Egyptian Super Cup: league champion against cup winner
      cafSuper: []          // African Super Cup: filled in by the two African finals
    };
    out.champions = ids.slice(0, 2);
    out.confederation = ids.slice(2, 4);
    // the cup winner takes a Champions League place if he is not already in it,
    // and pushes the last Confederation place down one
    if (cupWinner) {
      if (out.champions.indexOf(cupWinner) < 0) {
        // he won the cup without a league place: he takes a Champions League spot
        out.champions.push(cupWinner);
        if (out.confederation.indexOf(cupWinner) >= 0) {
          out.confederation = out.confederation.filter(function (x) { return x !== cupWinner; });
        }
      } else {
        // already in Africa through the league, so the cup's extra place goes to the
        // next club in the table, on what he achieved
        if (out.confederation.indexOf(cupWinner) >= 0) out.confederation = ids.slice(3, 5);
        else if (out.confederation.indexOf(ids[4]) < 0) out.confederation.push(ids[4]);
      }
      out.egyptSuper = [ids[0], cupWinner === ids[0] ? ids[1] : cupWinner];
    } else {
      out.egyptSuper = [ids[0], ids[1]];
    }
    return out;
  };

  FB.lang = 'ar';
  FB.t = function (key) {
    var d = FB.I18N[FB.lang] || FB.I18N.ar;
    return (d[key] != null ? d[key] : (FB.I18N.ar[key] != null ? FB.I18N.ar[key] : key));
  };
  FB.name = function (team) { return FB.lang === 'en' ? team.en : team.ar; };
  FB.shortName = function (team) { return FB.lang === 'en' ? team.sEn : team.sAr; };
  FB.brand = function () { return FB.BRAND[FB.lang] || FB.BRAND.ar; };
})();
