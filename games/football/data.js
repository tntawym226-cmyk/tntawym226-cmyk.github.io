/* EGYPTIAN LEAGUE · الدوري المصري · data: brand, clubs, squads, formations, strings.
   RENAME IN ONE PLACE: change BRAND below (and name/short_name in
   manifest.webmanifest, which is a static file). */
(function () {
  'use strict';
  var FB = (window.FB = window.FB || {});

  FB.BRAND = {
    ar: 'الدوري المصري',
    en: 'EGYPTIAN LEAGUE',
    sub: { ar: 'كورة الدوري المصري', en: 'Egyptian league football' },
    by: 'TANTAWE'
  };

  /* ---------------------------------------------------------------
     Clubs. Real names, original kit colours (no crests, no logos).
     str = 1..10, used by the AI and by simulated league results.
     --------------------------------------------------------------- */
  FB.TEAMS = [
    { id: 'ahly',     ar: 'الأهلي',      en: 'Al Ahly',      sAr: 'الأهلي',    sEn: 'AHL', c1: '#C8102E', c2: '#FFFFFF', c3: '#7C0A1C', ink: '#FFFFFF', str: 10, form: '4-3-3' },
    { id: 'zamalek',  ar: 'الزمالك',     en: 'Zamalek',      sAr: 'الزمالك',   sEn: 'ZAM', c1: '#F2F0EA', c2: '#C8102E', c3: '#CFCCC3', ink: '#1A1A1A', str: 9,  form: '4-2-3-1' },
    { id: 'pyramids', ar: 'بيراميدز',    en: 'Pyramids FC',  sAr: 'بيراميدز',  sEn: 'PYR', c1: '#1E7FC2', c2: '#0B2E4F', c3: '#0B2E4F', ink: '#FFFFFF', str: 9,  form: '4-3-3' },
    { id: 'ismaily',  ar: 'الإسماعيلي',  en: 'Ismaily',      sAr: 'الإسماعيلي',sEn: 'ISM', c1: '#F2C300', c2: '#141414', c3: '#B08C00', ink: '#1A1A1A', str: 7,  form: '4-4-2' },
    { id: 'masry',    ar: 'المصري',      en: 'Al Masry',     sAr: 'المصري',    sEn: 'MAS', c1: '#0E7A4B', c2: '#FFFFFF', c3: '#095235', ink: '#FFFFFF', str: 7,  form: '4-4-2' },
    { id: 'enppi',    ar: 'إنبي',        en: 'ENPPI',        sAr: 'إنبي',      sEn: 'ENP', c1: '#16365F', c2: '#E3A857', c3: '#0C1F38', ink: '#FFFFFF', str: 6,  form: '4-2-3-1' },
    { id: 'ceramica', ar: 'سيراميكا',    en: 'Ceramica',     sAr: 'سيراميكا',  sEn: 'CER', c1: '#12B4C4', c2: '#FFFFFF', c3: '#0A7A86', ink: '#062A2E', str: 6,  form: '4-3-3' },
    { id: 'ittihad',  ar: 'الاتحاد',     en: 'Al Ittihad',   sAr: 'الاتحاد',   sEn: 'ITT', c1: '#8CC63F', c2: '#1B2A1B', c3: '#5E8C24', ink: '#12200F', str: 5,  form: '3-5-2' },
    { id: 'farco',    ar: 'فاركو',       en: 'Farco',        sAr: 'فاركو',     sEn: 'FAR', c1: '#F7941D', c2: '#141414', c3: '#B86A0C', ink: '#1A1206', str: 5,  form: '4-4-2' },
    { id: 'bank',     ar: 'البنك الأهلي',en: 'National Bank',sAr: 'البنك',     sEn: 'NBE', c1: '#E4572E', c2: '#12263A', c3: '#A33A18', ink: '#FFFFFF', str: 5,  form: '4-4-2' }
  ];

  /* ---------------------------------------------------------------
     Squads: invented Egyptian names, stable per club.
     --------------------------------------------------------------- */
  var FIRST = ['محمد', 'أحمد', 'محمود', 'كريم', 'عمر', 'يوسف', 'مصطفى', 'حسين', 'إسلام', 'شادي',
    'طارق', 'زياد', 'مروان', 'أيمن', 'رامي', 'سيف', 'أدهم', 'بلال', 'حمزة', 'عمرو',
    'وليد', 'هاني', 'معاذ', 'فادي', 'نادر', 'خالد', 'إبراهيم', 'عبدالله', 'يحيى', 'سامح'];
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

  FB.squad = function (teamIndex, count) {
    var rnd = seeded(97 + teamIndex * 613);
    var used = {}, out = [];
    for (var i = 0; i < count; i++) {
      var a, b, key, guard = 0;
      do {
        a = Math.floor(rnd() * FIRST.length);
        b = Math.floor(rnd() * LAST.length);
        key = a + ':' + b;
        guard++;
      } while (used[key] && guard < 200);
      used[key] = 1;
      out.push({
        ar: FIRST[a] + ' ' + LAST[b],
        en: FIRST_EN[a] + ' ' + LAST_EN[b]
      });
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
      kShoot: 'تسديد (امسك للقوة وسيب)',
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
      hLow: 'نفَسك قِصر: سيب الجري شوية',
      hintTitle: 'التحكم',
      hintTouch: 'على الموبايل: الجويستيك للحركة، وزرار التمرير والتسديد (امسك الزرار للتسديدة القوية)، والجري، والالتحام.',
      hintKeys: 'على الكمبيوتر: الأسهم للحركة، X للتمرير، A للتسديد (امسك للقوة)، S للالتحام، Z للجري.',
      fineprint: 'أسماء الفرق حقيقية، والأطقم والقمصان من تصميمنا. اللعبة شغالة وبتتحسن.',
      btnPass: 'تمرير',
      btnShoot: 'تسديد',
      btnSprint: 'جري',
      btnTackle: 'التحام',
      paused: 'اللعبة واقفة',
      resume: 'كمّل',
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
      win: 'كسبت',
      draw: 'تعادلت',
      loss: 'خسرت',
      statShots: 'تسديدات',
      statOnTarget: 'على المرمى',
      statPossession: 'استحواذ',
      statTackles: 'التحامات',
      statSaves: 'تصديات الحارس',
      statCorners: 'الركنيات',
      statFouls: 'الأخطاء',
      tickCorner: 'ركنية لصالح',
      tickFoul: 'خطأ لصالح',
      tickSave: 'تصدّي رائع من الحارس!',
      tickStoppage: 'وقت بدل ضائع',
      tickBlock: 'الدفاع يتصدّى للكرة!',
      htStatsTitle: 'إحصائيات الشوط الأول',
      htContinue: 'متابعة الشوط الثاني',
      statPasses: 'تمريرات',
      scorers: 'الأهداف',
      noGoals: 'مفيش أهداف',
      lineups: 'التشكيل',
      ownGoal: 'في مرماه',
      setPieceHint: 'حرّك الجويستيك للتصويب، وامسك زرار التسديد للقوة',
      penHint: 'ضربة جزاء: وجّه بالجويستيك، وامسك التسديد للقوة وسيب',
      penaltyKick: 'ضربة جزاء',
      kThrough: 'التحام — وانت معاك الكورة: كورة بينية',
      kSwitch: 'تمرير — ومن غير كورة: تبديل اللاعب',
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
      hLow: 'Out of breath: ease off the sprint',
      hintTitle: 'Controls',
      hintTouch: 'On phone: joystick to move, pass, shoot (hold for power), sprint, slide tackle.',
      hintKeys: 'On desktop: arrows to move, X pass, A shoot (hold for power), S slide, Z sprint.',
      fineprint: 'Club names are real. Kits and badges are our own design. The game is live and getting better.',
      btnPass: 'Pass',
      btnShoot: 'Shoot',
      btnSprint: 'Sprint',
      btnTackle: 'Slide',
      paused: 'Paused',
      resume: 'Resume',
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
      statShots: 'Shots',
      statOnTarget: 'On target',
      statPossession: 'Possession',
      statTackles: 'Tackles',
      statSaves: 'Saves',
      statCorners: 'Corners',
      statFouls: 'Fouls',
      tickCorner: 'Corner for',
      tickFoul: 'Free kick for',
      tickSave: 'Fine save by the keeper!',
      tickStoppage: 'Stoppage time',
      tickBlock: 'Blocked by the defence!',
      htStatsTitle: 'Half-time stats',
      htContinue: 'Start the second half',
      statPasses: 'Passes',
      scorers: 'Goals',
      noGoals: 'No goals',
      lineups: 'Line-ups',
      ownGoal: 'own goal',
      setPieceHint: 'Aim with the stick, hold shoot for power',
      penHint: 'Penalty: aim with the stick, hold shoot for power, release',
      penaltyKick: 'Penalty',
      kThrough: 'Slide - with the ball: through ball',
      kSwitch: 'Pass - without the ball: switch player',
      hThrough: 'On the ball with a runner ahead: the slide button plays a through ball',
      hSwitch: 'They have the ball: the pass button switches the player you control',
      goals: 'Goals',
      kickerHome: 'At home',
      kickerAway: 'Away',
      tapToStart: 'Tap to start',
      rateNote: 'This game keeps growing. Tell me what to add.'
    }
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
