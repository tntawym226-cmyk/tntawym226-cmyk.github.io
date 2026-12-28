/* جنينة — محتوى التطبيق
   الحروف والأرقام وجدول الضرب. كل كلمة لها صورة مرسومة ومقطع صوتي. */
window.GN = window.GN || {};

GN.letters = [
  { ch: 'أ', name: 'أَلِف', word: 'أَسَد',     show: 'أسد',     img: 'lion',        forms: ['أ', 'ـأ', 'ـأ'],  joins: false },
  { ch: 'ب', name: 'بَاء',  word: 'بَطَّة',    show: 'بطة',     img: 'duck',        forms: ['بـ', 'ـبـ', 'ـب'], joins: true  },
  { ch: 'ت', name: 'تَاء',  word: 'تُفَّاحَة', show: 'تفاحة',   img: 'apple',       forms: ['تـ', 'ـتـ', 'ـت'], joins: true  },
  { ch: 'ث', name: 'ثَاء',  word: 'ثَعْلَب',   show: 'ثعلب',    img: 'fox',         forms: ['ثـ', 'ـثـ', 'ـث'], joins: true  },
  { ch: 'ج', name: 'جِيم',  word: 'جَمَل',     show: 'جمل',     img: 'camel',       forms: ['جـ', 'ـجـ', 'ـج'], joins: true  },
  { ch: 'ح', name: 'حَاء',  word: 'حِصَان',    show: 'حصان',    img: 'horse',       forms: ['حـ', 'ـحـ', 'ـح'], joins: true  },
  { ch: 'خ', name: 'خَاء',  word: 'خَرُوف',    show: 'خروف',    img: 'sheep',       forms: ['خـ', 'ـخـ', 'ـخ'], joins: true  },
  { ch: 'د', name: 'دَال',  word: 'دُبّ',      show: 'دب',      img: 'bear',        forms: ['د', 'ـد', 'ـد'],  joins: false },
  { ch: 'ذ', name: 'ذَال',  word: 'ذِئْب',     show: 'ذئب',     img: 'wolf',        forms: ['ذ', 'ـذ', 'ـذ'],  joins: false },
  { ch: 'ر', name: 'رَاء',  word: 'رُمَّان',   show: 'رمان',    img: 'pomegranate', forms: ['ر', 'ـر', 'ـر'],  joins: false },
  { ch: 'ز', name: 'زَاي',  word: 'زَرَافَة',  show: 'زرافة',   img: 'giraffe',     forms: ['ز', 'ـز', 'ـز'],  joins: false },
  { ch: 'س', name: 'سِين',  word: 'سَمَكَة',   show: 'سمكة',    img: 'fish',        forms: ['سـ', 'ـسـ', 'ـس'], joins: true  },
  { ch: 'ش', name: 'شِين',  word: 'شَمْس',     show: 'شمس',     img: 'sun',         forms: ['شـ', 'ـشـ', 'ـش'], joins: true  },
  { ch: 'ص', name: 'صَاد',  word: 'صَقْر',     show: 'صقر',     img: 'falcon',      forms: ['صـ', 'ـصـ', 'ـص'], joins: true  },
  { ch: 'ض', name: 'ضَاد',  word: 'ضِفْدَع',   show: 'ضفدع',    img: 'frog',        forms: ['ضـ', 'ـضـ', 'ـض'], joins: true  },
  { ch: 'ط', name: 'طَاء',  word: 'طَائِرَة',  show: 'طائرة',   img: 'airplane',    forms: ['طـ', 'ـطـ', 'ـط'], joins: true  },
  { ch: 'ظ', name: 'ظَاء',  word: 'ظَبْي',     show: 'ظبي',     img: 'gazelle',     forms: ['ظـ', 'ـظـ', 'ـظ'], joins: true  },
  { ch: 'ع', name: 'عَيْن', word: 'عُصْفُور',  show: 'عصفور',   img: 'sparrow',     forms: ['عـ', 'ـعـ', 'ـع'], joins: true  },
  { ch: 'غ', name: 'غَيْن', word: 'غُرَاب',    show: 'غراب',    img: 'crow',        forms: ['غـ', 'ـغـ', 'ـغ'], joins: true  },
  { ch: 'ف', name: 'فَاء',  word: 'فِيل',      show: 'فيل',     img: 'elephant',    forms: ['فـ', 'ـفـ', 'ـف'], joins: true  },
  { ch: 'ق', name: 'قَاف',  word: 'قَمَر',     show: 'قمر',     img: 'moon',        forms: ['قـ', 'ـقـ', 'ـق'], joins: true  },
  { ch: 'ك', name: 'كَاف',  word: 'كِتَاب',    show: 'كتاب',    img: 'book',        forms: ['كـ', 'ـكـ', 'ـك'], joins: true  },
  { ch: 'ل', name: 'لَام',  word: 'لَيْمُون',  show: 'ليمون',   img: 'lemon',       forms: ['لـ', 'ـلـ', 'ـل'], joins: true  },
  { ch: 'م', name: 'مِيم',  word: 'مَوْز',     show: 'موز',     img: 'banana',      forms: ['مـ', 'ـمـ', 'ـم'], joins: true  },
  { ch: 'ن', name: 'نُون',  word: 'نَحْلَة',   show: 'نحلة',    img: 'bee',         forms: ['نـ', 'ـنـ', 'ـن'], joins: true  },
  { ch: 'ه', name: 'هَاء',  word: 'هُدْهُد',   show: 'هدهد',    img: 'hoopoe',      forms: ['هـ', 'ـهـ', 'ـه'], joins: true  },
  { ch: 'و', name: 'وَاو',  word: 'وَرْدَة',   show: 'وردة',    img: 'rose',        forms: ['و', 'ـو', 'ـو'],  joins: false },
  { ch: 'ي', name: 'يَاء',  word: 'يَد',       show: 'يد',      img: 'hand',        forms: ['يـ', 'ـيـ', 'ـي'], joins: true  }
];

GN.numbers = [
  { n: 0, name: 'صِفْر' },
  { n: 1, name: 'وَاحِد' },
  { n: 2, name: 'اِثْنَان' },
  { n: 3, name: 'ثَلَاثَة' },
  { n: 4, name: 'أَرْبَعَة' },
  { n: 5, name: 'خَمْسَة' },
  { n: 6, name: 'سِتَّة' },
  { n: 7, name: 'سَبْعَة' },
  { n: 8, name: 'ثَمَانِيَة' },
  { n: 9, name: 'تِسْعَة' },
  { n: 10, name: 'عَشَرَة' }
];

/* كلمات الواجهة — مصرية بسيطة */
GN.ui = {
  title: 'جنينة',
  sub: 'حروفي وأرقامي',
  sections: {
    letters: { name: 'الحروف', sub: '٢٨ حرف', img: 'book' },
    numbers: { name: 'الأرقام', sub: 'من ٠ لـ ١٠', img: 'abacus' },
    tables:  { name: 'جدول الضرب', sub: 'من ١×١ لـ ١٢×١٢', img: 'tables' }
  },
  modes: {
    learn: { name: 'اتعلم', sub: 'بيشرح وبيسمّع' },
    play:  { name: 'العب',  sub: 'لعبة صغيرة' },
    test:  { name: 'اختبر', sub: '٨ أسئلة ونتيجة' }
  }
};
