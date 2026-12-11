/* ============================================================
   TANTAWE — /cv/ · Arabic/English CV builder
   One page, its own code. No account, no upload, no library:
   the PDF is the browser's own print path, so Arabic shaping,
   bidi and RTL wrapping are the browser's, not a shim's.
   ============================================================ */
(function () {
  "use strict";

  var html = document.documentElement;
  var body = document.body;
  var KEY = "tantawe.cv.v1";

  /* ------------------------------------------------------------------ */
  /* strings                                                             */
  /* ------------------------------------------------------------------ */
  var L = {
    ar: {
      appName: "السيرة الذاتية",
      barHint: "بتتحفظ في المتصفح بتاعك · من غير حساب",
      savePdf: "حفظ PDF",
      wordBtn: "تحميل Word",
      wordDock: "Word",
      wordToast: "نزّلنا الـ Word: عمود واحد ونص حقيقي، بيتقرا صح في أنظمة التقديم.",
      wordFail: "المتصفح منع التنزيل. جرّب تاني، أو نزّل PDF.",
      sampleLeftNote: "فيه لسه بيانات من النموذج في الأقسام — امسحها قبل ما تنزّل السيرة.",
      sampleLeftBtn: "امسح بيانات النموذج",
      sampleCleared: "اتمسحت بيانات النموذج. الباقي بياناتك.",
      tabEdit: "تعديل",
      tabView: "معاينة",
      fit: "ملاءمة",
      printHint: "في نافذة الطباعة اختار «حفظ كـ PDF». على الآيفون: مشاركة ← طباعة.",
      page: "صفحة",
      pages: "صفحات",
      over: "السي في بقى {n} صفحات. صفحتين أقوى من تلاتة — جرّب «مضغوط» أو اختصر النبذة.",
      sampleNote: "دي بيانات نموذج عشان تشوف الشكل. اكتب بياناتك فوق، أو امسحها وابدأ من الأول.",
      sampleBtn: "امسح وابدأ من الأول",
      confirmReset: "هتمسح كل البيانات اللي كتبتها؟ مفيش رجوع.",
      resetDone: "اتمسحت. ابدأ من الأول.",
      sampleBack: "رجّع بيانات النموذج",
      sections: {
        personal: "البيانات الشخصية",
        summary: "نبذة",
        experience: "الخبرة",
        education: "التعليم",
        skills: "المهارات",
        languages: "اللغات",
        courses: "الدورات والشهادات",
        projects: "المشاريع"
      },
      hints: {
        personal: "الاسم والوظيفة والتواصل",
        summary: "ثلاث أسطر: مين أنت وأقوى حاجة عملتها",
        experience: "من الأحدث للأقدم",
        education: "أعلى شهادة الأول",
        skills: "مجموعات قصيرة، مش قايمة طويلة",
        languages: "اللغة والمستوى",
        courses: "اللي ليها علاقة بالشغل بس",
        projects: "اللي بيبان فيه شغلك"
      },
      f: {
        name: "الاسم", jobTitle: "المسمى الوظيفي", email: "الإيميل", phone: "الموبايل",
        city: "المدينة", links: "الروابط", linkLabel: "الاسم الظاهر", linkUrl: "الرابط",
        addLink: "ضيف رابط", summaryText: "النبذة", role: "المسمى", org: "الشركة",
        from: "من", to: "إلى", current: "شغال فيها دلوقتي", bullets: "أهم الإنجازات",
        degree: "الشهادة", school: "الجامعة أو المعهد", grade: "التقدير أو الملاحظات",
        skillGroup: "اسم المجموعة", skillItems: "المهارات (بينهم فاصلة)",
        langName: "اللغة", langLevel: "المستوى", courseName: "اسم الدورة أو الشهادة",
        courseIssuer: "الجهة", courseYear: "السنة", projName: "اسم المشروع",
        projLink: "الرابط", projDesc: "وصف قصير"
      },
      ph: {
        name: "محمد أحمد", jobTitle: "مهندس برمجيات", email: "name@example.com",
        phone: "+20 100 000 0000", city: "القاهرة، مصر", summaryText: "اكتب ٣ أسطر: تخصصك، سنين خبرتك، وأقوى إنجاز.",
        role: "مهندس برمجيات أول", org: "اسم الشركة", degree: "بكالوريوس هندسة حاسبات",
        school: "جامعة القاهرة", grade: "تقدير جيد جداً", skillGroup: "لغات البرمجة",
        skillItems: "JavaScript، TypeScript، Python", langName: "الإنجليزية", langLevel: "متقدم",
        courseName: "AWS Certified Solutions Architect", courseIssuer: "Amazon Web Services",
        courseYear: "2024", projName: "اسم المشروع", projLink: "github.com/…",
        projDesc: "المشروع بيعمل إيه في سطرين.", bullets: "كل سطر نقطة… مثال: قلّلت زمن الاستجابة ٤٠٪ بإعادة بناء خدمة الدفع.",
        linkLabel: "LinkedIn", linkUrl: "linkedin.com/in/…"
      },
      add: "ضيف", addEntry: "ضيف عنصر", up: "فوق", down: "تحت", del: "احذف",
      hide: "اخفي القسم", show: "إظهر القسم",
      hiddenNote: "القسم مخفي، مش هيظهر في الـ PDF.",
      template: "القالب",
      tpl: { khatt: ["خط", "عمود واحد بخطوط"], amoud: ["عمود", "عمودين بجانب"], sharit: ["شريط", "شريط علوي"] },
      design: "الشكل",
      photo: "الصورة", photoOn: "ظاهرة", photoOff: "مخفية", photoPick: "اختار صورة", photoRemove: "شيلها",
      photoNote: "اختيارية. لو مش عايزها سيبتها مقفولة.",
      editLang: "لغة الكتابة", both: "الاتنين",
      density: "الكثافة", dens: ["مريح", "مضغوط", "ضيق"],
      now: "الآن", empty: "لسه مفيش حاجة هنا.", page1: "صفحة واحدة", pages2: "صفحتان", fitted: "اتظبطت تلقائيًا",
      levels: ["اللغة الأم", "متقدم", "جيد جداً", "متوسط", "مبتدئ"]
    },
    en: {
      appName: "CV builder",
      barHint: "Saved in your browser · no account",
      savePdf: "Save PDF",
      wordBtn: "Download Word",
      wordDock: "Word",
      wordToast: "Word file saved: one column, real text, it reads cleanly in application systems.",
      wordFail: "The browser blocked the download. Try again, or save a PDF.",
      sampleLeftNote: "The sample is still in some sections. Clear it before you download.",
      sampleLeftBtn: "Clear the sample data",
      sampleCleared: "Sample data cleared. The rest is yours.",
      tabEdit: "Edit",
      tabView: "Preview",
      fit: "Fit",
      printHint: "In the print window choose “Save as PDF”. On iPhone: Share → Print.",
      page: "page",
      pages: "pages",
      over: "That is {n} pages. Two reads stronger than three — try Compact, or trim the summary.",
      sampleNote: "This is sample data so you can see the layout. Type over it, or clear it and start fresh.",
      sampleBtn: "Clear and start fresh",
      confirmReset: "Delete everything you typed? There is no undo.",
      resetDone: "Cleared. Start fresh.",
      sampleBack: "Bring the sample back",
      sections: {
        personal: "Personal details",
        summary: "Summary",
        experience: "Experience",
        education: "Education",
        skills: "Skills",
        languages: "Languages",
        courses: "Courses & certificates",
        projects: "Projects"
      },
      hints: {
        personal: "Name, title and contact",
        summary: "Three lines: who you are and your strongest work",
        experience: "Newest first",
        education: "Highest qualification first",
        skills: "Short groups, not a long list",
        languages: "Language and level",
        courses: "Only what is relevant to the work",
        projects: "Where your work shows"
      },
      f: {
        name: "Name", jobTitle: "Job title", email: "Email", phone: "Phone",
        city: "Location", links: "Links", linkLabel: "Label", linkUrl: "URL",
        addLink: "Add link", summaryText: "Summary", role: "Role", org: "Company",
        from: "From", to: "To", current: "Current role", bullets: "Key achievements",
        degree: "Degree", school: "Institution", grade: "Grade or notes",
        skillGroup: "Group", skillItems: "Skills (comma separated)",
        langName: "Language", langLevel: "Level", courseName: "Course or certificate",
        courseIssuer: "Issuer", courseYear: "Year", projName: "Project",
        projLink: "Link", projDesc: "Short description"
      },
      ph: {
        name: "Mohamed Ahmed", jobTitle: "Software Engineer", email: "name@example.com",
        phone: "+20 100 000 0000", city: "Cairo, Egypt", summaryText: "Three lines: your field, your years of experience, your strongest result.",
        role: "Senior Software Engineer", org: "Company name", degree: "BSc Computer Engineering",
        school: "Cairo University", grade: "Very good", skillGroup: "Languages",
        skillItems: "JavaScript, TypeScript, Python", langName: "English", langLevel: "Advanced",
        courseName: "AWS Certified Solutions Architect", courseIssuer: "Amazon Web Services",
        courseYear: "2024", projName: "Project name", projLink: "github.com/…",
        projDesc: "What the project does, in two lines.", bullets: "One line per bullet… e.g. Cut checkout latency 40% by rebuilding the payment service.",
        linkLabel: "LinkedIn", linkUrl: "linkedin.com/in/…"
      },
      add: "Add", addEntry: "Add entry", up: "Move up", down: "Move down", del: "Delete",
      hide: "Hide section", show: "Show section",
      hiddenNote: "Section hidden. It will not appear in the PDF.",
      template: "Template",
      tpl: { khatt: ["Khatt", "One column, ruled"], amoud: ["Amoud", "Two columns"], sharit: ["Sharit", "Top band"] },
      design: "Design",
      photo: "Photo", photoOn: "Shown", photoOff: "Hidden", photoPick: "Choose photo", photoRemove: "Remove",
      photoNote: "Optional. Leave it off if you prefer.",
      editLang: "Writing language", both: "Both",
      density: "Density", dens: ["Comfortable", "Compact", "Tight"],
      now: "Present", empty: "Nothing here yet.", page1: "One page", pages2: "Two pages", fitted: "fitted automatically",
      levels: ["Native", "Advanced", "Very good", "Intermediate", "Beginner"]
    }
  };

  var ui = { lang: "ar", edit: "ar", tab: "view", tpl: "khatt", dens: 0, zoom: 0 };
  function t(k) { var d = L[ui.lang] || L.ar; return d[k] !== undefined ? d[k] : (L.ar[k] || k); }
  function tf(k) { return (L[ui.lang] || L.ar).f[k] || k; }
  function tph(k) { return (L[ui.lang] || L.ar).ph[k] || ""; }
  function secName(s) { return (L[ui.lang] || L.ar).sections[s] || s; }
  function secHint(s) { return (L[ui.lang] || L.ar).hints[s] || ""; }

  /* ------------------------------------------------------------------ */
  /* data                                                               */
  /* ------------------------------------------------------------------ */
  var uid = 0;
  function nid() { uid += 1; return "i" + Date.now().toString(36) + uid; }
  function bi(ar, en) { return { ar: ar, en: en }; }

  function sample() {
    var out = {
      personal: {
        name: bi("أحمد سامي عبد الرحمن", "Ahmed Samy Abdelrahman"),
        title: bi("مهندس برمجيات أول — باك إند", "Senior Backend Engineer"),
        email: "ahmed.samy.dev@gmail.com",
        phone: "+20 100 274 8815",
        city: bi("القاهرة، مصر", "Cairo, Egypt"),
        links: [
          { id: nid(), label: bi("LinkedIn", "LinkedIn"), url: "linkedin.com/in/ahmedsamy" },
          { id: nid(), label: bi("GitHub", "GitHub"), url: "github.com/ahmedsamy" }
        ]
      },
      summary: bi(
        "مهندس برمجيات بخبرة 5 سنين في بناء خدمات دفع ومعاملات بتحمّل أحمال عالية. مسؤول عن تصميم أنظمة ميكروسيرفس وإدارة فريق من 4 مهندسين، وقلّلت زمن الاستجابة في خدمة الدفع الأساسية بنسبة 40٪. مهتم بالأنظمة الموزّعة وجودة الكود.",
        "Backend engineer with five years building payment and transaction services under heavy load. I lead a team of four engineers and cut p95 latency on the core payment service by 40%."
      ),
      experience: [
        {
          id: nid(),
          role: bi("مهندس برمجيات أول", "Senior Software Engineer"),
          org: bi("شركة مِداد للتقنية المالية", "Midad Financial Technology"),
          city: bi("القاهرة", "Cairo"),
          from: "2023", to: "", current: true,
          bullets: bi(
            "أعدت بناء خدمة الدفع على Node.js وPostgreSQL، فنزل زمن الاستجابة من 480 إلى 290 مللي ثانية.\nصمّمت طبقة idempotency للمعاملات، فانخفضت حالات الخصم المكرر من 3% لأقل من 0.1%.\nقدت فريق من 4 مهندسين، ووضعت مراجعة كود أسبوعية وتغطية اختبارات 85%.\nربطت بوابة الدفع بمحفظتين إلكترونيتين، وده زوّد معدّل نجاح العمليات 12%.",
            "Rebuilt the payment service on Node.js and PostgreSQL, bringing p95 latency from 480 ms down to 290 ms.\nDesigned an idempotency layer for transactions, cutting duplicate charges from 3% to under 0.1%.\nLed a team of four engineers, with weekly code review and 85% test coverage.\nConnected the payment gateway to two wallets, lifting the success rate of transactions by 12%."
          )
        },
        {
          id: nid(),
          role: bi("مهندس برمجيات", "Software Engineer"),
          org: bi("منصة سوق", "Souq Platform"),
          city: bi("القاهرة", "Cairo"),
          from: "2021", to: "2023", current: false,
          bullets: bi(
            "بنيت واجهات برمجية للتجار بتخدم 200 ألف طلب في الشهر.\nحوّلت التقارير اليومية لمعالجة غير متزامنة، ووقت التوليد نزل من 25 دقيقة لـ 90 ثانية.",
            "Built merchant APIs serving 200k orders a month.\nMoved daily reporting to asynchronous processing, from 25 minutes to 90 seconds.")
        },
      ],
      education: [
        {
          id: nid(),
          degree: bi("بكالوريوس هندسة الحاسبات", "BSc Computer Engineering"),
          school: bi("جامعة القاهرة", "Cairo University"),
          city: bi("الجيزة، مصر", "Giza, Egypt"),
          from: "2016", to: "2021", current: false,
          grade: bi("تقدير جيد جداً — مشروع تخرج بدرجة امتياز", "Very good — graduation project with distinction")
        }
      ],
      skills: [
        { id: nid(), group: bi("لغات البرمجة", "Languages"), items: bi("JavaScript، TypeScript، Python، Go", "JavaScript, TypeScript, Python, Go") },
        { id: nid(), group: bi("قواعد البيانات", "Databases"), items: bi("PostgreSQL، Redis، MongoDB", "PostgreSQL, Redis, MongoDB") },
        { id: nid(), group: bi("الأدوات والبنية", "Tools & infrastructure"), items: bi("Docker، Kubernetes، GitHub Actions، AWS", "Docker, Kubernetes, GitHub Actions, AWS") }

      ],
      languages: [
        { id: nid(), name: bi("العربية", "Arabic"), level: bi("اللغة الأم", "Native") },
        { id: nid(), name: bi("الإنجليزية", "English"), level: bi("متقدم — C1", "Advanced — C1") },
        { id: nid(), name: bi("الفرنسية", "French"), level: bi("مبتدئ — A2", "Beginner — A2") }
      ],
      courses: [
        { id: nid(), name: bi("AWS Certified Solutions Architect — Associate", "AWS Certified Solutions Architect — Associate"), issuer: bi("Amazon Web Services", "Amazon Web Services"), year: "2024" }

      ],
      projects: [
        {
          id: nid(),
          name: bi("منصة دفع الفواتير", "Bills Payment Platform"),
          link: "github.com/ahmedsamy/bills",
          desc: bi(
            "خدمة بتجمّع فواتير الكهرباء والغاز والمياه في مكان واحد وتدفعها بمحفظة واحدة. مستخدمة من 12 ألف مستخدم شهرياً.",
            "A service that collects electricity, gas and water bills in one place and pays them from a single wallet. Used by 12,000 people a month.")
        }
      ],
      photo: { on: false, data: "" },
      sections: {
        order: ["personal", "summary", "experience", "education", "skills", "languages", "courses", "projects"],
        hidden: {}
      },
      sample: true
    };
    var s = out;
    s.sampleIds = [].concat(s.experience, s.education, s.skills, s.languages, s.courses, s.projects,
      s.personal.links).map(function (x) { return x.id; });
    s.sampleMeta = { name: s.personal.name, title: s.personal.title, email: s.personal.email,
      phone: s.personal.phone, city: s.personal.city, summary: s.summary };
    return s;
  }

  var state = null;

  function blank() {
    var s = sample();
    s.sample = false;
    s.personal.name = bi("", "");
    s.personal.title = bi("", "");
    s.personal.email = "";
    s.personal.phone = "";
    s.personal.city = bi("", "");
    s.personal.links = [];
    s.summary = bi("", "");
    s.experience = [];
    s.education = [];
    s.skills = [];
    s.languages = [];
    s.courses = [];
    s.projects = [];
    s.photo = { on: false, data: "" };
    return s;
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return sample();
    try {
      var d = JSON.parse(raw);
      if (!d || !d.personal) return sample();
      if (d.ui) { ui.tpl = d.ui.tpl || "khatt"; ui.dens = d.ui.dens || 0; ui.lang = d.ui.lang === "en" ? "en" : "ar"; }
      d.sample = !!d.sample;
      return d;
    } catch (e) { return sample(); }
  }

  var saveT = 0;
  function save(now) {
    clearTimeout(saveT);
    var go = function () {
      state.ui = { tpl: ui.tpl, dens: ui.dens, lang: ui.lang };
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    };
    if (now) go(); else saveT = setTimeout(go, 450);
  }

  /* path helpers: "experience.0.role.ar" */
  function get(p) {
    var parts = p.split("."), o = state;
    for (var i = 0; i < parts.length; i++) {
      if (o == null) return "";
      o = o[parts[i]];
    }
    return o == null ? "" : o;
  }
  function set(p, v) {
    var parts = p.split("."), o = state;
    for (var i = 0; i < parts.length - 1; i++) {
      if (o[parts[i]] == null) o[parts[i]] = {};
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = v;
  }

  /* pick a value in the CV language, falling back to the other one */
  function v(obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    var a = (obj[ui.lang] || "").trim();
    if (a) return a;
    var other = ui.lang === "en" ? obj.ar : obj.en;
    return (other || "").trim();
  }
  function has(obj) { return !!(v(obj) || "").length; }
  /* when a field has no text in the CV language and we fall back to the other
     one, the block has to carry that language's direction or bidi mangles it */
  function vd(obj) {
    if (obj == null || typeof obj === "string") return "";
    if ((obj[ui.lang] || "").trim()) return "";
    var other = ui.lang === "en" ? obj.ar : obj.en;
    if (!(other || "").trim()) return "";
    return ui.lang === "en" ? "rtl" : "ltr";
  }
  function dirTo(node, obj) {
    var d = vd(obj);
    if (d) node.setAttribute("dir", d);
    return node;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;";
    });
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  /* exposed to the rest of the file */
  var APP = {
    L: L, ui: ui, t: t, tf: tf, tph: tph, secName: secName, secHint: secHint,
    state: function () { return state; }, setState: function (s) { state = s; },
    get: get, set: set, v: v, has: has, esc: esc, nid: nid, bi: bi,
    sample: sample, blank: blank, load: load, save: save, el: el, $
  };
  var A = APP;
  /* ------------------------------------------------------------------ */
  /* icons                                                              */
  /* ------------------------------------------------------------------ */
  var S = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  var ICON = {
    user: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="8" r="3.4"/><path d="M5.2 20a6.8 6.8 0 0 1 13.6 0"/></svg>',
    spark: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 7h16M4 12h11M4 17h7"/></svg>',
    work: '<svg viewBox="0 0 24 24" ' + S + '><rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M9 7.5V5.5h6v2"/><path d="M3 12.5h18"/></svg>',
    cap: '<svg viewBox="0 0 24 24" ' + S + '><path d="M2.5 8.5 12 4l9.5 4.5L12 13z"/><path d="M6.5 10.8V16c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-5.2"/></svg>',
    skill: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 3.5 14.6 9l6 .9-4.3 4.2 1 6-5.3-2.8L6.7 20l1-6L3.4 9.9 9.4 9z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="8.5"/><path d="M3.6 12h16.8M12 3.5c2.4 2.4 3.6 5.3 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.3-3.6-8.5S9.6 5.9 12 3.5z"/></svg>',
    cert: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="9.5" r="5"/><path d="M8.6 13.6 7 21l5-2.4 5 2.4-1.6-7.4"/></svg>',
    code: '<svg viewBox="0 0 24 24" ' + S + '><path d="M9 8.5 5 12l4 3.5M15 8.5 19 12l-4 3.5"/></svg>',
    eye: '<svg viewBox="0 0 24 24" ' + S + '><path d="M2.6 12S6 6.5 12 6.5 21.4 12 21.4 12 18 17.5 12 17.5 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    eyeoff: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 4l16 16"/><path d="M9.4 5.2A9.8 9.8 0 0 1 12 5c6 0 9.4 7 9.4 7a17 17 0 0 1-3 3.8"/><path d="M6.4 6.6A16 16 0 0 0 2.6 12S6 19 12 19c1 0 1.9-.2 2.8-.5"/></svg>',
    up: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 5v14"/><path d="M18 13l-6 6-6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24" ' + S + '><path d="M6 6l12 12M18 6 6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 5v14M5 12h14"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" ' + S + '><path d="M6 9.5 12 15.5 18 9.5"/></svg>',
    img: '<svg viewBox="0 0 24 24" ' + S + '><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17.5 9.6 12l4 4.2 2.6-2.4 3.3 3.2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    mail: '<svg viewBox="0 0 24 24" ' + S + '><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
    tel: '<svg viewBox="0 0 24 24" ' + S + '><path d="M7 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 5 5.7 2 2 0 0 1 7 3.5z"/></svg>',
    link: '<svg viewBox="0 0 24 24" ' + S + '><path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.5 6"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.3-1.3"/></svg>'
  };

  var SEC_ICON = {
    personal: ICON.user, summary: ICON.spark, experience: ICON.work, education: ICON.cap,
    skills: ICON.skill, languages: ICON.globe, courses: ICON.cert, projects: ICON.code
  };

  var open = { personal: 1, experience: 1 };

  /* ------------------------------------------------------------------ */
  /* form pieces                                                        */
  /* ------------------------------------------------------------------ */
  function phFor(lang, key) { return (L[lang] || L.ar).ph[key] || ""; }

  function field(o) {
    var f = el("label", "f");
    if (o.side) f.setAttribute("data-side", o.side);
    var lab = el("span", "f-l", o.label);
    if (o.side) lab.appendChild(el("b", null, o.side === "en" ? "EN" : "AR"));
    f.appendChild(lab);
    var inp;
    if (o.type === "area") { inp = el("textarea"); inp.rows = o.rows || 4; }
    else { inp = el("input"); inp.type = o.type || "text"; }
    inp.setAttribute("data-p", o.path);
    inp.value = get(o.path);
    if (o.ph) inp.placeholder = o.ph;
    if (o.dir) inp.setAttribute("dir", o.dir);
    if (o.autocap === false) inp.setAttribute("autocapitalize", "off");
    if (o.spell === false) inp.spellcheck = false;
    f.appendChild(inp);
    return f;
  }

  function pair(base, labelKey, phKey, o) {
    o = o || {};
    var wrap = el("div", "pair");
    wrap.appendChild(field({
      path: base + ".ar", side: "ar", label: tf(labelKey),
      ph: o.phAr != null ? o.phAr : phFor("ar", phKey), type: o.type, rows: o.rows
    }));
    wrap.appendChild(field({
      path: base + ".en", side: "en", label: tf(labelKey),
      ph: o.phEn != null ? o.phEn : phFor("en", phKey), type: o.type, rows: o.rows
    }));
    return wrap;
  }

  function icoBtn(act, icon, label, pressed, disabled) {
    var b = el("button", "ico-btn");
    b.type = "button";
    b.setAttribute("data-act", act);
    b.setAttribute("aria-label", label);
    b.title = label;
    b.innerHTML = icon;
    if (pressed != null) b.setAttribute("aria-pressed", pressed ? "true" : "false");
    if (disabled) b.disabled = true;
    return b;
  }

  /* ------------------------------------------------------------------ */
  /* the sample                                                        */
  /* ------------------------------------------------------------------ */
  var LISTS = ["experience", "education", "skills", "languages", "courses", "projects"];

  /* how many entries still come from the sample, so nobody ships a CV
     carrying somebody else's jobs */
  function sampleLeft() {
    var ids = state.sampleIds || [], n = 0;
    if (!ids.length) return 0;
    LISTS.forEach(function (k) {
      (state[k] || []).forEach(function (it) { if (ids.indexOf(it.id) >= 0) n++; });
    });
    return n;
  }

  function dropSampleLeft() {
    var ids = state.sampleIds || [], m = state.sampleMeta || {};
    LISTS.forEach(function (k) {
      if (!state[k]) return;
      state[k] = state[k].filter(function (it) { return ids.indexOf(it.id) < 0; });
    });
    if (state.personal && state.personal.links) {
      state.personal.links = state.personal.links.filter(function (l) { return ids.indexOf(l.id) < 0; });
    }
    if (m.summary && state.summary && state.summary.ar === m.summary.ar && state.summary.en === m.summary.en) {
      state.summary = bi("", "");
    }
    state.sampleIds = [];
    state.sample = false;
    redraw();
    toast(t("sampleCleared"));
  }

  /* ------------------------------------------------------------------ */
  /* editor                                                             */
  /* ------------------------------------------------------------------ */
  function renderForm() {
    var root = $("#edIn");
    if (!root) return;
    root.className = "ed-in mode-" + ui.edit;
    root.innerHTML = "";

    var left = sampleLeft();
    if (state.sample || left) {
      var note = el("div", "warn");
      note.style.display = "flex";
      note.style.gap = "10px";
      note.style.alignItems = "center";
      note.style.flexWrap = "wrap";
      note.style.margin = "0";
      note.appendChild(el("span", null, state.sample ? t("sampleNote") : t("sampleLeftNote")));
      var b = el("button", "linkbtn", state.sample ? t("sampleBtn") : t("sampleLeftBtn"));
      b.type = "button";
      b.setAttribute("data-act", state.sample ? "reset" : "drop-sample");
      b.style.marginInlineStart = "auto";
      note.appendChild(b);
      root.appendChild(note);
    }

    root.appendChild(tplCard());
    root.appendChild(designCard());

    state.sections.order.forEach(function (key, i) {
      root.appendChild(secCard(key, i));
    });
  }

  function tplCard() {
    var card = el("section", "card is-open");
    var h = el("header", "card-h");
    h.setAttribute("data-act", "toggle-tpl");
    h.appendChild(el("span", "card-ico", "")).innerHTML = ICON.spark;
    var tt = el("div", "card-t");
    tt.appendChild(el("h2", null, t("template")));
    tt.appendChild(el("span", null, (L[ui.lang] || L.ar).tpl[ui.tpl][1]));
    h.appendChild(tt);
    h.appendChild(el("span", "card-acts")).appendChild(icoBtn("toggle-tpl", ICON.chev, t("template")));
    card.appendChild(h);

    var b = el("div", "card-b");
    var grid = el("div", "tpls");
    ["khatt", "amoud", "sharit"].forEach(function (k) {
      var btn = el("button", "tpl" + (ui.tpl === k ? " is-on" : ""));
      btn.type = "button";
      btn.setAttribute("data-act", "tpl");
      btn.setAttribute("data-v", k);
      btn.setAttribute("aria-pressed", ui.tpl === k ? "true" : "false");
      var th = el("div", "thumb t-" + k);
      if (k === "amoud") {
        var c1 = el("div", "col side");
        for (var i = 0; i < 5; i++) c1.appendChild(el("span"));
        var c2 = el("div", "col");
        c2.appendChild(el("span", "h"));
        for (var j = 0; j < 6; j++) c2.appendChild(el("span"));
        th.appendChild(c1); th.appendChild(c2);
      } else {
        th.appendChild(el("span", "h"));
        for (var m = 0; m < (k === "sharit" ? 4 : 5); m++) th.appendChild(el("span"));
      }
      btn.appendChild(th);
      btn.appendChild(el("b", null, (L[ui.lang] || L.ar).tpl[k][0]));
      btn.appendChild(el("i", null, (L[ui.lang] || L.ar).tpl[k][1]));
      grid.appendChild(btn);
    });
    b.appendChild(grid);
    card.appendChild(b);
    return card;
  }

  function designCard() {
    var card = el("section", "card is-open");
    var h = el("header", "card-h");
    h.setAttribute("data-act", "toggle-design");
    h.appendChild(el("span", "card-ico")).innerHTML = ICON.img;
    var tt = el("div", "card-t");
    tt.appendChild(el("h2", null, t("design")));
    tt.appendChild(el("span", null, t("photo") + " · " + t("density") + " · " + t("editLang")));
    h.appendChild(tt);
    h.appendChild(el("span", "card-acts")).appendChild(icoBtn("toggle-design", ICON.chev, t("design")));
    card.appendChild(h);

    var b = el("div", "card-b");

    /* photo */
    var row = el("div", "ph-row");
    var box = el("div", "ph-box");
    if (state.photo.data) {
      var im = el("img");
      im.src = state.photo.data;
      im.alt = "";
      box.appendChild(im);
    } else {
      box.innerHTML = ICON.img;
    }
    row.appendChild(box);
    var txt = el("div", "ph-txt");
    txt.appendChild(el("b", null, t("photo") + " — " + (state.photo.on ? t("photoOn") : t("photoOff"))));
    txt.appendChild(el("i", null, t("photoNote")));
    var acts = el("div", "ph-acts");
    var pick = el("button", "linkbtn", state.photo.data ? t("photoPick") : t("photoPick"));
    pick.type = "button";
    pick.setAttribute("data-act", "photo-pick");
    acts.appendChild(pick);
    if (state.photo.data) {
      var rm = el("button", "linkbtn danger", t("photoRemove"));
      rm.type = "button";
      rm.setAttribute("data-act", "photo-remove");
      acts.appendChild(rm);
    }
    txt.appendChild(acts);
    row.appendChild(txt);
    b.appendChild(row);

    var file = el("input");
    file.type = "file";
    file.accept = "image/*";
    file.id = "photoFile";
    file.hidden = true;
    b.appendChild(file);

    var chk = el("label", "chk");
    var cb = el("input");
    cb.type = "checkbox";
    cb.checked = !!state.photo.on;
    cb.setAttribute("data-act", "photo-on");
    chk.appendChild(cb);
    chk.appendChild(document.createTextNode(ui.lang === "en" ? "Show the photo in the PDF" : "إظهار الصورة في الـ PDF"));
    b.appendChild(chk);

    /* writing language */
    var lw = el("div", "seg");
    lw.style.marginTop = "14px";
    [["ar", "العربي"], ["en", "English"], ["both", t("both")]].forEach(function (o) {
      var btn = el("button", ui.edit === o[0] ? "is-on" : "", o[1]);
      btn.type = "button";
      btn.setAttribute("data-act", "edit-lang");
      btn.setAttribute("data-v", o[0]);
      lw.appendChild(btn);
    });
    var lwL = el("div", "f-l", t("editLang"));
    lwL.style.marginTop = "14px";
    b.appendChild(lwL);
    b.appendChild(lw);

    /* density */
    var dl = el("div", "f-l", t("density"));
    dl.style.marginTop = "12px";
    b.appendChild(dl);
    var dg = el("div", "seg");
    (L[ui.lang] || L.ar).dens.forEach(function (d, i) {
      var btn = el("button", ui.dens === i ? "is-on" : "", d);
      btn.type = "button";
      btn.setAttribute("data-act", "density");
      btn.setAttribute("data-v", String(i));
      dg.appendChild(btn);
    });
    b.appendChild(dg);

    card.appendChild(b);
    return card;
  }

  function secCard(key, idx) {
    var hidden = !!state.sections.hidden[key];
    var isOpen = !!open[key];
    var card = el("section", "card" + (hidden ? " is-off" : "") + (isOpen ? " is-open" : ""));
    card.setAttribute("data-sec", key);

    var h = el("header", "card-h");
    h.setAttribute("data-act", "toggle-sec");
    var ic = el("span", "card-ico");
    ic.innerHTML = SEC_ICON[key] || ICON.spark;
    h.appendChild(ic);

    var tt = el("div", "card-t");
    tt.appendChild(el("h2", null, secName(key)));
    tt.appendChild(el("span", null, hidden ? t("hiddenNote") : secHint(key)));
    h.appendChild(tt);

    var n = repeatable(key) ? (state[key] || []).length : 0;
    if (repeatable(key) && n) h.appendChild(el("span", "card-n", String(n)));

    var acts = el("span", "card-acts");
    acts.appendChild(icoBtn("sec-up", ICON.up, t("up"), null, idx === 0));
    acts.appendChild(icoBtn("sec-down", ICON.down, t("down"), null, idx === state.sections.order.length - 1));
    acts.appendChild(icoBtn("sec-hide", hidden ? ICON.eyeoff : ICON.eye, hidden ? t("show") : t("hide"), !hidden));
    h.appendChild(acts);
    h.appendChild(icoBtn("toggle-sec", ICON.chev, secName(key)));
    card.appendChild(h);

    var b = el("div", "card-b");
    if (key === "personal") b.appendChild(personalBody());
    else if (key === "summary") {
      var fs = el("div", "fields");
      fs.appendChild(pair("summary", "summaryText", "summaryText", { type: "area", rows: 5 }));
      b.appendChild(fs);
    } else if (repeatable(key)) {
      b.appendChild(entriesBody(key));
    }
    card.appendChild(b);
    return card;
  }

  function repeatable(k) {
    return ["experience", "education", "skills", "languages", "courses", "projects"].indexOf(k) > -1;
  }

  function personalBody() {
    var fs = el("div", "fields");
    fs.appendChild(pair("personal.name", "name", "name"));
    fs.appendChild(pair("personal.title", "jobTitle", "jobTitle"));
    fs.appendChild(field({ path: "personal.email", label: tf("email"), ph: tph("email"), type: "email", dir: "ltr", autocap: false, spell: false }));
    fs.appendChild(field({ path: "personal.phone", label: tf("phone"), ph: tph("phone"), type: "tel", dir: "ltr" }));
    fs.appendChild(pair("personal.city", "city", "city"));

    /* links */
    var lab = el("div", "f-l", tf("links"));
    lab.style.marginTop = "4px";
    fs.appendChild(lab);
    (state.personal.links || []).forEach(function (l, i) {
      var ent = el("div", "ent");
      var eh = el("div", "ent-h");
      eh.appendChild(el("span", "ent-n", String(i + 1)));
      var ea = el("span", "ent-acts");
      ea.appendChild(icoBtn("link-del", ICON.x, t("del")));
      eh.appendChild(ea);
      ent.appendChild(eh);
      var inner = el("div", "fields");
      var pp = el("div", "pair");
      pp.appendChild(field({ path: "personal.links." + i + ".label.ar", side: "ar", label: tf("linkLabel") }));
      pp.appendChild(field({ path: "personal.links." + i + ".label.en", side: "en", label: tf("linkLabel") }));
      inner.appendChild(pp);
      inner.appendChild(field({ path: "personal.links." + i + ".url", label: tf("linkUrl"), ph: tph("linkUrl"), dir: "ltr", autocap: false, spell: false }));
      ent.appendChild(inner);
      ent.setAttribute("data-i", String(i));
      ent.setAttribute("data-kind", "link");
      fs.appendChild(ent);
    });
    var addL = el("button", "add", "");
    addL.type = "button";
    addL.setAttribute("data-act", "link-add");
    addL.innerHTML = ICON.plus + "<span>" + tf("addLink") + "</span>";
    fs.appendChild(addL);
    return fs;
  }

  function entriesBody(key) {
    var wrap = el("div", "fields");
    var list = state[key] || [];
    list.forEach(function (item, i) {
      wrap.appendChild(entryCard(key, item, i));
    });
    var add = el("button", "add", "");
    add.type = "button";
    add.setAttribute("data-act", "add-entry");
    add.innerHTML = ICON.plus + "<span>" + t("addEntry") + "</span>";
    wrap.appendChild(add);
    return wrap;
  }

  function entryTitle(key, item) {
    if (key === "experience") return v(item.role) || v(item.org) || t("empty");
    if (key === "education") return v(item.degree) || v(item.school) || t("empty");
    if (key === "skills") return v(item.group) || v(item.items) || t("empty");
    if (key === "languages") return v(item.name) || t("empty");
    if (key === "courses") return v(item.name) || t("empty");
    if (key === "projects") return v(item.name) || t("empty");
    return t("empty");
  }

  function entryCard(key, item, i) {
    var ent = el("div", "ent");
    ent.setAttribute("data-i", String(i));
    var eh = el("div", "ent-h");
    eh.appendChild(el("span", "ent-n", String(i + 1)));
    eh.appendChild(el("span", "ent-t", entryTitle(key, item)));
    var acts = el("span", "ent-acts");
    acts.appendChild(icoBtn("ent-up", ICON.up, t("up"), null, i === 0));
    acts.appendChild(icoBtn("ent-down", ICON.down, t("down"), null, i === (state[key] || []).length - 1));
    acts.appendChild(icoBtn("ent-del", ICON.x, t("del")));
    eh.appendChild(acts);
    ent.appendChild(eh);

    var fs = el("div", "fields");
    var base = key + "." + i;

    if (key === "experience") {
      fs.appendChild(pair(base + ".role", "role", "role"));
      fs.appendChild(pair(base + ".org", "org", "org"));
      fs.appendChild(pair(base + ".city", "city", "city"));
      var r2 = el("div", "row2");
      r2.appendChild(field({ path: base + ".from", label: tf("from"), ph: "2023", dir: "ltr" }));
      r2.appendChild(field({ path: base + ".to", label: tf("to"), ph: ui.lang === "en" ? "2026" : "2026", dir: "ltr" }));
      fs.appendChild(r2);
      fs.appendChild(chkRow(base + ".current", t("current")));
      fs.appendChild(pair(base + ".bullets", "bullets", "bullets", { type: "area", rows: 5 }));
      var hint = el("p", "hint", ui.lang === "en"
        ? "One bullet per line. Start with a verb and a number where you can."
        : "كل سطر نقطة. ابدأ بفعل وحط رقم لو تقدر.");
      fs.appendChild(hint);
    } else if (key === "education") {
      fs.appendChild(pair(base + ".degree", "degree", "degree"));
      fs.appendChild(pair(base + ".school", "school", "school"));
      fs.appendChild(pair(base + ".city", "city", "city"));
      var r3 = el("div", "row2");
      r3.appendChild(field({ path: base + ".from", label: tf("from"), ph: "2016", dir: "ltr" }));
      r3.appendChild(field({ path: base + ".to", label: tf("to"), ph: "2021", dir: "ltr" }));
      fs.appendChild(r3);
      fs.appendChild(pair(base + ".grade", "grade", "grade"));
    } else if (key === "skills") {
      fs.appendChild(pair(base + ".group", "skillGroup", "skillGroup"));
      fs.appendChild(pair(base + ".items", "skillItems", "skillItems"));
    } else if (key === "languages") {
      fs.appendChild(pair(base + ".name", "langName", "langName"));
      fs.appendChild(pair(base + ".level", "langLevel", "langLevel"));
    } else if (key === "courses") {
      fs.appendChild(pair(base + ".name", "courseName", "courseName"));
      fs.appendChild(pair(base + ".issuer", "courseIssuer", "courseIssuer"));
      fs.appendChild(field({ path: base + ".year", label: tf("courseYear"), ph: tph("courseYear"), dir: "ltr" }));
    } else if (key === "projects") {
      fs.appendChild(pair(base + ".name", "projName", "projName"));
      fs.appendChild(field({ path: base + ".link", label: tf("projLink"), ph: tph("projLink"), dir: "ltr", autocap: false, spell: false }));
      fs.appendChild(pair(base + ".desc", "projDesc", "projDesc", { type: "area", rows: 3 }));
    }
    ent.appendChild(fs);
    return ent;
  }

  function chkRow(path, label) {
    var l = el("label", "chk");
    var c = el("input");
    c.type = "checkbox";
    c.checked = !!get(path);
    c.setAttribute("data-chk", path);
    l.appendChild(c);
    l.appendChild(document.createTextNode(label));
    return l;
  }
  /* ------------------------------------------------------------------ */
  /* the paper: same DOM on screen and in the PDF                       */
  /* ------------------------------------------------------------------ */
  function dates(from, to, current) {
    var a = (from || "").trim();
    var b = current ? t("now") : (to || "").trim();
    if (!a && !b) return "";
    if (!a) return b;
    if (!b) return a;
    return a + " – " + b;
  }

  function contactItems() {
    var p = state.personal, out = [];
    if (p.email) out.push({ icon: ICON.mail, text: p.email, nw: true });
    if (p.phone) out.push({ icon: ICON.tel, text: p.phone, nw: true });
    if (has(p.city)) out.push({ icon: ICON.pin, text: v(p.city) });
    (p.links || []).forEach(function (l) {
      if (l.url) out.push({ icon: ICON.link, text: l.url.replace(/^https?:\/\//, "").replace(/\/$/, ""), nw: true });
    });
    return out;
  }

  function contactNode() {
    var box = el("div", "p-contact");
    contactItems().forEach(function (c) {
      var s = el("span", c.nw ? "nw" : "");
      s.innerHTML = c.icon;
      s.appendChild(document.createTextNode(c.text));
      box.appendChild(s);
    });
    return box;
  }

  function photoNode() {
    if (!state.photo.on || !state.photo.data) return null;
    var im = el("img", "p-photo");
    im.src = state.photo.data;
    im.alt = "";
    return im;
  }

  function headerNode(tpl) {
    var head = el("div", "p-head");
    var id = el("div", "p-id");
    var nm = dirTo(el("div", "p-name", v(state.personal.name) || " "), state.personal.name);
    var rl = has(state.personal.title) ? dirTo(el("div", "p-role", v(state.personal.title)), state.personal.title) : null;
    id.appendChild(nm);
    if (rl) id.appendChild(rl);
    if (tpl !== "amoud") id.appendChild(contactNode());
    head.appendChild(id);
    var ph = photoNode();
    if (ph) head.appendChild(ph);
    return head;
  }

  function secTitle(key) {
    var box = el("div", "p-sec");
    var h = el("div", "p-h");
    h.appendChild(el("span", "bar"));
    h.appendChild(el("h2", null, secName(key)));
    h.appendChild(el("span", "rule"));
    box.appendChild(h);
    return box;
  }

  function entryHead(role, sub, right, sub2) {
    var e = el("div", "p-entry");
    var eh = el("div", "p-eh");
    var l = el("div", "l");
    l.appendChild(el("div", "p-et", role));
    if (sub) {
      var o = el("div", "p-eo");
      o.innerHTML = sub;
      l.appendChild(o);
    }
    if (sub2) l.appendChild(el("div", "p-sub", sub2));
    eh.appendChild(l);
    if (right) eh.appendChild(el("div", "r", right));
    e.appendChild(eh);
    return e;
  }

  function bulletsOf(item) {
    var raw = v(item.bullets) || "";
    return raw.split(/\r?\n/).map(function (s) { return s.replace(/^[-•·*]\s*/, "").trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  /* items for one section: [{node, keep, kind, entry}] */
  function sectionItems(key, side) {
    var items = [];
    var list = state[key] || [];
    if (key === "summary") {
      if (!has(state.summary)) return items;
      items.push({ node: secTitle("summary"), keep: true });
      var p = dirTo(el("div", "p-txt"), state.summary);
      p.textContent = v(state.summary);
      items.push({ node: p });
      return items;
    }

    var real = list.filter(function (it) {
      if (key === "experience") return has(it.role) || has(it.org) || has(it.bullets);
      if (key === "education") return has(it.degree) || has(it.school);
      if (key === "skills") return has(it.group) || has(it.items);
      if (key === "languages") return has(it.name);
      if (key === "courses") return has(it.name);
      if (key === "projects") return has(it.name) || has(it.desc);
      return true;
    });
    if (!real.length) return items;

    items.push({ node: secTitle(key), keep: true });

    if (key === "experience") {
      real.forEach(function (it) {
        var sub = [];
        if (has(it.org)) sub.push("<b>" + esc(v(it.org)) + "</b>");
        if (has(it.city)) sub.push(esc(v(it.city)));
        var head = entryHead(v(it.role) || v(it.org), sub.join(" · "), dates(it.from, it.to, it.current));
        items.push({ node: head, keep: true, kind: "entry" });
        var bd = vd(it.bullets);
        bulletsOf(it).forEach(function (b) {
          var n = bulletNode(b, null);
          if (bd) n.firstChild.setAttribute("dir", bd);
          items.push({ node: n, kind: "bullet", group: it.id });
        });
      });
    } else if (key === "education") {
      real.forEach(function (it) {
        var sub = [];
        if (has(it.school)) sub.push(esc(v(it.school)));
        if (has(it.city)) sub.push(esc(v(it.city)));
        items.push({
          node: entryHead(v(it.degree) || v(it.school), sub.join(" · "),
            dates(it.from, it.to, it.current), has(it.grade) ? v(it.grade) : ""),
          keep: true, kind: "entry"
        });
      });
    } else if (key === "skills") {
      real.forEach(function (it) {
        var line = el("div", "p-line" + (side ? " stacked" : ""));
        if (has(it.group)) {
          var b = el("b", null, v(it.group) + (side ? "" : ":"));
          line.appendChild(b);
        }
        var l = el("span", "l", v(it.items));
        line.appendChild(l);
        items.push({ node: line, kind: "line" });
      });
    } else if (key === "languages") {
      real.forEach(function (it) {
        var line = el("div", "p-line");
        var ll = el("span", "l");
        ll.appendChild(el("b", null, v(it.name)));
        if (has(it.level)) ll.appendChild(document.createTextNode(" — " + v(it.level)));
        line.appendChild(ll);
        items.push({ node: line, kind: "line" });
      });
    } else if (key === "courses") {
      real.forEach(function (it) {
        var line = el("div", "p-line spread");
        var l = el("span", "l");
        l.appendChild(el("b", null, v(it.name)));
        if (has(it.issuer)) l.appendChild(document.createTextNode(" — " + v(it.issuer)));
        line.appendChild(l);
        if (it.year) line.appendChild(el("span", "r", it.year));
        items.push({ node: line, kind: "line" });
      });
    } else if (key === "projects") {
      real.forEach(function (it) {
        var head = el("div", "p-entry");
        var eh = el("div", "p-eh");
        var l = el("div", "l");
        l.appendChild(el("div", "p-et", v(it.name)));
        eh.appendChild(l);
        if (it.link) {
          var a = el("a", "p-link r nw", it.link.replace(/^https?:\/\//, ""));
          a.href = /^https?:/.test(it.link) ? it.link : "https://" + it.link;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          eh.appendChild(a);
        }
        head.appendChild(eh);
        items.push({ node: head, keep: true, kind: "entry" });
        if (has(it.desc)) {
          var d = dirTo(el("div", "p-txt"), it.desc);
          d.style.paddingTop = "1.2mm";
          d.textContent = v(it.desc);
          items.push({ node: d });
        }
      });
    }
    return items;
  }

  function bulletNode(text, obj) {
    var ul = el("ul", "p-b");
    var li = dirTo(el("li", null, text), obj);
    ul.appendChild(li);
    return ul;
  }

  /* ------------------------------------------------------------------ */
  /* measurement + pagination                                           */
  /* ------------------------------------------------------------------ */
  var PROBE = { pw: 0, cw: 0, ch: 0, side: 0, gap: 0 };

  function probe() {
    if (PROBE.pw) return PROBE;
    var pg = el("div", "page");
    pg.style.cssText = "position:absolute;top:-9999px;left:-9999px;visibility:hidden;zoom:1";
    var inner = el("div");
    inner.style.cssText = "width:100%;height:100%";
    pg.appendChild(inner);
    document.body.appendChild(pg);
    var cs = getComputedStyle(pg);
    var padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
    var padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight);
    PROBE.pw = pg.getBoundingClientRect().width;
    PROBE.cw = PROBE.pw - padL - padR;
    PROBE.ch = pg.getBoundingClientRect().height - padT - padB;
    pg.parentNode.removeChild(pg);
    PROBE.side = 56 * 3.7795275591;
    PROBE.gap = 7 * 3.7795275591;
    return PROBE;
  }

  /* The measuring box is the printed page: same 210mm, same 14mm padding, same
     paper classes, and for amoud the same two-column grid. Anything the page
     does to a block (the sharit band pulls itself out to the paper edge, for
     one) happens here too, so the numbers are the page's numbers. */
  function measure(items, widthPx, tpl, dens, fit) {
    var pg = el("div", "page");
    pg.style.cssText = "position:absolute;top:-99999px;left:-99999px;visibility:hidden;height:auto;min-height:0;overflow:visible";
    var paper = el("div", "paper tpl-" + tpl + " d-c" + dens + (fit ? " " + fit : ""));
    paper.style.cssText = "height:auto;width:100%";
    var holder = paper;
    if (tpl === "amoud") {
      var grid = el("div", "p-page");
      grid.style.height = "auto";
      grid.appendChild(el("aside", "p-side"));
      var main = el("div", "p-main");
      grid.appendChild(main);
      paper.appendChild(grid);
      holder = main;
    }
    pg.appendChild(paper);
    document.body.appendChild(pg);
    items.forEach(function (it) { holder.appendChild(it.node); });
    var hs = [], prev = holder.getBoundingClientRect().top;
    items.forEach(function (it) {
      var r = it.node.getBoundingClientRect();
      hs.push(Math.max(0, r.bottom - prev));
      prev = r.bottom;
    });
    pg.parentNode.removeChild(pg);
    return hs;
  }

  function setHeights(flow, hs) {
    flow.forEach(function (it, i) { it.h = hs[i]; });
  }

  function greedy(flow, budget) {
    var pages = [], cur = [], used = 0;
    function push() { pages.push(cur); cur = []; used = 0; }
    for (var i = 0; i < flow.length; i++) {
      var it = flow[i];
      var need = it.h;
      if (it.keep && flow[i + 1]) {
        need += flow[i + 1].h;
        if (flow[i + 1].keep && flow[i + 2]) need += flow[i + 2].h;
      }
      if (used > 0 && used + need > budget) { push(); need = it.h; }
      cur.push(it);
      used += it.h;
    }
    if (cur.length) pages.push(cur);
    if (!pages.length) pages.push([]);
    return pages;
  }

  function fillOf(page) {
    var used = 0;
    page.forEach(function (it) { used += it.h; });
    return used;
  }

  /* Page one fills, and a document that spills a few lines onto a second page
     would leave a stub that reads as unfinished. When the last page is thin we
     tighten leading and section spacing in three small steps and keep the first
     step that collapses the spill. Type size only moves in the last step. */
  var FIT = ["pf-a", "pf-b", "pf-c", "pf-d"];

  function paginate(flow, widthPx, tpl, dens) {
    var P = probe();
    var budget = P.ch - 6;
    setHeights(flow, measure(flow, widthPx, tpl, dens, ""));
    var pages = greedy(flow, budget);
    if (pages.length > 1 && fillOf(pages[pages.length - 1]) < budget * 0.5) {
      for (var i = 0; i < FIT.length; i++) {
        setHeights(flow, measure(flow, widthPx, tpl, dens, FIT[i]));
        var alt = greedy(flow, budget);
        if (alt.length < pages.length) return { pages: alt, fit: FIT[i] };
      }
      setHeights(flow, measure(flow, widthPx, tpl, dens, ""));
    }
    return { pages: pages, fit: "" };
  }

  /* ------------------------------------------------------------------ */
  /* render                                                             */
  /* ------------------------------------------------------------------ */
  function buildFlow(tpl) {
    var P = probe();
    var flow = [];
    var hidden = state.sections.hidden;
    var order = state.sections.order;

    flow.push({ node: headerNode(tpl), keep: true, kind: "head" });

    if (tpl === "amoud") {
      /* side column lives on page 1 only; main column flows */
      var sideKeys = order.filter(function (k) {
        return (k === "skills" || k === "languages" || k === "courses") && !hidden[k];
      });
      var sideNodes = [];
      var cn = contactNode();
      if (contactItems().length) {
        var cw = el("div", "p-sec");
        sideNodes.push(cw);
        cw.appendChild(cn);
      }
      sideKeys.forEach(function (k) {
        var its = sectionItems(k, true);
        its.forEach(function (it) { sideNodes.push(it.node); });
      });
      flow.sideNodes = sideNodes;
      order.filter(function (k) { return k !== "personal" && sideKeys.indexOf(k) < 0 && !hidden[k]; })
        .forEach(function (k) {
          sectionItems(k, false).forEach(function (it) { flow.push(it); });
        });
    } else {
      order.filter(function (k) { return k !== "personal" && !hidden[k]; })
        .forEach(function (k) {
          sectionItems(k, false).forEach(function (it) { flow.push(it); });
        });
    }
    return flow;
  }

  var lastCount = 0;
  var lastFit = "";

  function renderPaper() {
    var wrap = $("#wrap");
    if (!wrap) return;
    var tpl = ui.tpl, dens = ui.dens;
    var P = probe();
    var singleW = P.cw;
    var mainW = P.cw - P.side - P.gap;
    var flow = buildFlow(tpl);
    var width = (tpl === "amoud") ? mainW : singleW;
    var res = paginate(flow, width, tpl, dens);
    var pages = res.pages;
    lastFit = res.fit;

    wrap.innerHTML = "";
    wrap.className = "paper-wrap tpl-" + tpl;

    pages.forEach(function (items, pi) {
      var pg = el("div", "page");
      var paper = el("div", "paper tpl-" + tpl + " d-c" + dens + (res.fit ? " " + res.fit : ""));
      paper.style.height = "100%";
      var holder;
      if (tpl === "amoud") {
        var grid = el("div", "p-page");
        var aside = el("aside", "p-side");
        var main = el("div", "p-main");
        if (pi === 0 && flow.sideNodes) {
          flow.sideNodes.forEach(function (n) { aside.appendChild(n); });
        }
        grid.appendChild(aside);
        grid.appendChild(main);
        paper.appendChild(grid);
        holder = main;
      } else {
        holder = paper;
      }

      /* move nodes into this page */
      var curUl = null, curGroup = null;
      items.forEach(function (it) {
        if (it.kind === "bullet") {
          var li = it.node.firstChild;
          if (curUl && curGroup === it.group) {
            curUl.appendChild(li);
          } else {
            var ul = it.node;
            curUl = ul;
            curGroup = it.group;
            holder.appendChild(ul);
          }
        } else {
          curUl = null; curGroup = null;
          holder.appendChild(it.node);
        }
      });

      pg.appendChild(paper);
      wrap.appendChild(pg);
    });

    lastCount = pages.length;
    updatePages();
    applyZoom();
    body.classList.toggle("paper-ready", true);
  }

  function updatePages() {
    var info = $("#pagesInfo");
    if (!info) return;
    var n = lastCount || 1;
    var txt = n === 1 ? t("page1") : (n === 2 ? t("pages2") : (n + " " + t("pages")));
    info.innerHTML = "";
    var b = el("b", null, txt);
    info.appendChild(b);
    if (lastFit) {
      var ft = el("span", null, " · " + t("fitted"));
      ft.style.color = "var(--muted)";
      info.appendChild(ft);
    }
    if (n > 2) {
      var w = el("span", null, " · " + t("over").replace("{n}", String(n)));
      w.style.color = "var(--warn)";
      info.appendChild(w);
    }
  }

  /* ------------------------------------------------------------------ */
  /* zoom                                                               */
  /* ------------------------------------------------------------------ */
  function applyZoom() {
    var wrap = $("#wrap"), stage = $("#stage"), box = $("#fit");
    if (!wrap || !stage || !box) return;
    var P = probe();
    var avail = stage.clientWidth - 28;
    var fit = Math.min(1, avail / P.pw);
    var z = ui.zoom ? ui.zoom : fit;
    z = Math.max(0.25, Math.min(1.6, z));
    var h = wrap.scrollHeight || 0;
    wrap.style.transform = "scale(" + z + ")";
    wrap.style.transformOrigin = (ui.lang === "en" ? "top left" : "top right");
    box.style.width = Math.round(P.pw * z) + "px";
    box.style.height = Math.round(h * z) + "px";
    var fb = $("#zoomFit");
    if (fb) fb.classList.toggle("is-on", !ui.zoom);
  }

  /* ------------------------------------------------------------------ */
  /* shell text                                                         */
  /* ------------------------------------------------------------------ */
  function applyShell() {
    var d = L[ui.lang] || L.ar;
    html.setAttribute("lang", ui.lang);
    html.setAttribute("dir", ui.lang === "en" ? "ltr" : "rtl");
    document.title = ui.lang === "en"
      ? "CV builder — Arabic & English PDF | TANTAWE"
      : "سيرة ذاتية PDF بالعربي والإنجليزي — TANTAWE";
    var lb = $("#langBtn");
    if (lb) lb.textContent = ui.lang === "en" ? "عربي" : "EN";
    Array.prototype.forEach.call(document.querySelectorAll("[data-t]"), function (n) {
      var k = n.getAttribute("data-t");
      if (d[k] != null) n.textContent = d[k];
    });
  }
  /* ------------------------------------------------------------------ */
  /* mutation                                                           */
  /* ------------------------------------------------------------------ */
  function blankEntry(key) {
    var b = A.bi;
    if (key === "experience") return { id: nid(), role: b("", ""), org: b("", ""), city: b("", ""), from: "", to: "", current: false, bullets: b("", "") };
    if (key === "education") return { id: nid(), degree: b("", ""), school: b("", ""), city: b("", ""), from: "", to: "", current: false, grade: b("", "") };
    if (key === "skills") return { id: nid(), group: b("", ""), items: b("", "") };
    if (key === "languages") return { id: nid(), name: b("", ""), level: b("", "") };
    if (key === "courses") return { id: nid(), name: b("", ""), issuer: b("", ""), year: "" };
    if (key === "projects") return { id: nid(), name: b("", ""), link: "", desc: b("", "") };
    return { id: nid() };
  }

  function move(arr, from, to) {
    if (to < 0 || to >= arr.length) return false;
    var x = arr.splice(from, 1)[0];
    arr.splice(to, 0, x);
    return true;
  }

  function redraw() {
    renderForm();
    renderPaper();
    save();
  }

  /* ------------------------------------------------------------------ */
  /* events                                                             */
  /* ------------------------------------------------------------------ */
  function closest(node, sel) {
    while (node && node.nodeType === 1) {
      if (node.matches(sel)) return node;
      node = node.parentNode;
    }
    return null;
  }

  function toast(msg) {
    var el0 = $("#toast");
    if (!el0) return;
    el0.textContent = msg;
    el0.classList.add("is-on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el0.classList.remove("is-on"); }, 4200);
  }

  function onClick(e) {
    var btn = closest(e.target, "[data-do]");
    if (btn) {
      var d = btn.getAttribute("data-do");
      if (d === "print") { doPrint(); return; }
      if (d === "word") { downloadDocx(); return; }
      if (d === "lang") {
        ui.lang = ui.lang === "en" ? "ar" : "en";
        ui.edit = ui.lang;
        applyShell();
        redraw();
        return;
      }
      if (d === "tab-edit" || d === "tab-view") {
        ui.tab = d === "tab-edit" ? "edit" : "view";
        body.classList.toggle("tab-edit", ui.tab === "edit");
        body.classList.toggle("tab-view", ui.tab === "view");
        document.querySelectorAll(".vtab").forEach(function (n) {
          var on = n.getAttribute("data-do") === d;
          n.classList.toggle("is-on", on);
          n.setAttribute("aria-selected", on ? "true" : "false");
        });
        document.querySelectorAll(".dock-tab").forEach(function (n) {
          n.classList.toggle("is-on", n.getAttribute("data-do") === d);
        });
        if (ui.tab === "view") setTimeout(applyZoom, 30);
        return;
      }
      if (d === "zoom-in" || d === "zoom-out") {
        var P = probe(), stage = $("#stage");
        var fit = Math.min(1, (stage.clientWidth - 28) / P.pw);
        var cur = ui.zoom || fit;
        ui.zoom = Math.max(0.3, Math.min(1.6, cur + (d === "zoom-in" ? 0.1 : -0.1)));
        applyZoom();
        return;
      }
      if (d === "zoom-fit") { ui.zoom = 0; applyZoom(); return; }
    }

    var b = closest(e.target, "[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act");
    var card = closest(b, "[data-sec]");
    var secKey = card ? card.getAttribute("data-sec") : null;
    var ent = closest(b, ".ent");

    if (act === "toggle-sec") {
      open[secKey] = open[secKey] ? 0 : 1;
      card.classList.toggle("is-open", !!open[secKey]);
      return;
    }
    if (act === "toggle-tpl" || act === "toggle-design") {
      var c = b.closest(".card");
      if (c) c.classList.toggle("is-open");
      return;
    }
    if (act === "sec-up" || act === "sec-down") {
      var i = state.sections.order.indexOf(secKey);
      if (move(state.sections.order, i, i + (act === "sec-up" ? -1 : 1))) redraw();
      return;
    }
    if (act === "sec-hide") {
      if (state.sections.hidden[secKey]) delete state.sections.hidden[secKey];
      else state.sections.hidden[secKey] = true;
      redraw();
      return;
    }
    if (act === "add-entry") {
      state[secKey].push(blankEntry(secKey));
      open[secKey] = 1;
      redraw();
      return;
    }
    if (act === "ent-up" || act === "ent-down" || act === "ent-del") {
      var idx = parseInt(ent.getAttribute("data-i"), 10);
      if (act === "ent-del") {
        state[secKey].splice(idx, 1);
      } else if (!move(state[secKey], idx, idx + (act === "ent-up" ? -1 : 1))) {
        return;
      }
      redraw();
      return;
    }
    if (act === "link-add") {
      state.personal.links.push({ id: nid(), label: bi("", ""), url: "" });
      redraw();
      return;
    }
    if (act === "link-del") {
      var li = parseInt(ent.getAttribute("data-i"), 10);
      state.personal.links.splice(li, 1);
      redraw();
      return;
    }
    if (act === "tpl") {
      ui.tpl = b.getAttribute("data-v");
      redraw();
      return;
    }
    if (act === "density") {
      ui.dens = parseInt(b.getAttribute("data-v"), 10) || 0;
      redraw();
      return;
    }
    if (act === "edit-lang") {
      ui.edit = b.getAttribute("data-v");
      redraw();
      return;
    }
    if (act === "photo-pick") {
      var f = $("#photoFile");
      if (f) f.click();
      return;
    }
    if (act === "photo-remove") {
      state.photo.data = "";
      state.photo.on = false;
      redraw();
      return;
    }
    if (act === "drop-sample") { dropSampleLeft(); return; }
    if (act === "reset") {
      if (!window.confirm(t("confirmReset"))) return;
      state = blank();
      open = { personal: 1, experience: 1 };
      redraw();
      toast(t("resetDone"));
      return;
    }
  }

  var rafT = 0;
  function onInput(e) {
    var inp = e.target;
    var p = inp.getAttribute && inp.getAttribute("data-p");
    if (!p) return;
    set(p, inp.value);
    if (state.sample) {
      state.sample = false;
      var w = $("#edIn .warn");
      if (w) {
        var sp = w.querySelector("span"), bt = w.querySelector("[data-act]");
        if (sp) sp.textContent = t("sampleLeftNote");
        if (bt) { bt.textContent = t("sampleLeftBtn"); bt.setAttribute("data-act", "drop-sample"); }
      }
    }
    /* keep the entry header in step without rebuilding the form (focus) */
    if (entTitleField(p)) {
      var ent = closest(inp, ".ent");
      var card = closest(inp, "[data-sec]");
      if (ent && card) {
        var key = card.getAttribute("data-sec");
        var i = parseInt(ent.getAttribute("data-i"), 10);
        var tt = ent.querySelector(".ent-t");
        if (tt && state[key] && state[key][i]) tt.textContent = entryTitle(key, state[key][i]);
      }
    }
    save();
    clearTimeout(rafT);
    rafT = setTimeout(function () { renderPaper(); }, 40);
  }

  function entTitleField(p) {
    return /\.(role|org|degree|school|group|items|name)\.(ar|en)$/.test(p) || /^(experience|education|skills|languages|courses|projects)\.\d+\.name$/.test(p);
  }

  function onChange(e) {
    var inp = e.target;
    if (inp.id === "photoFile") {
      var file = inp.files && inp.files[0];
      if (file) readPhoto(file);
      inp.value = "";
      return;
    }
    var p = inp.getAttribute && inp.getAttribute("data-chk");
    if (p) {
      set(p, !!inp.checked);
      save();
      renderPaper();
      return;
    }
    if (inp.getAttribute && inp.getAttribute("data-act") === "photo-on") {
      state.photo.on = !!inp.checked;
      redraw();
    }
  }

  function readPhoto(file) {
    if (!/^image\//.test(file.type)) return;
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 520;
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * s));
        c.height = Math.max(1, Math.round(img.height * s));
        var g = c.getContext("2d");
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        try {
          state.photo.data = c.toDataURL("image/jpeg", 0.86);
          state.photo.on = true;
        } catch (err) { state.photo.data = ""; }
        save(true);
        redraw();
      };
      img.onerror = function () { toast(ui.lang === "en" ? "That image could not be read." : "الصورة دي مش مقروءة."); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ------------------------------------------------------------------ */
  /* Word export                                                        */
  /* one column, real text, the same data the PDF uses                  */
  /* ------------------------------------------------------------------ */
  function docModel() {
    var S = state, out = {
      lang: ui.lang, name: v(S.personal.name), title: v(S.personal.title),
      contact: [], links: [], photo: (S.photo.on && S.photo.data) ? S.photo.data : null, sections: []
    };
    if (S.personal.email) out.contact.push(S.personal.email);
    if (S.personal.phone) out.contact.push(S.personal.phone);
    if (has(S.personal.city)) out.contact.push(v(S.personal.city));
    (S.personal.links || []).forEach(function (l) {
      if (l.url) out.links.push(String(l.url).replace(/^https?:\/\//, "").replace(/\/+$/, ""));
    });

    var hidden = S.sections.hidden || {};
    S.sections.order.forEach(function (key) {
      if (key === "personal" || hidden[key]) return;
      var items = [], d, meta;
      if (key === "summary") {
        if (has(S.summary)) items.push({ t: "p", runs: [{ x: v(S.summary) }] });
      } else if (key === "experience") {
        (S.experience || []).forEach(function (it) {
          if (!has(it.role) && !has(it.org) && !has(it.bullets)) return;
          meta = [];
          if (has(it.org)) meta.push(v(it.org));
          if (has(it.city)) meta.push(v(it.city));
          d = dates(it.from, it.to, it.current);
          if (d) meta.push(d);
          items.push({ t: "entry", title: v(it.role) || v(it.org), meta: meta });
          bulletsOf(it).forEach(function (b) { items.push({ t: "b", runs: [{ x: b }] }); });
        });
      } else if (key === "education") {
        (S.education || []).forEach(function (it) {
          if (!has(it.degree) && !has(it.school)) return;
          meta = [];
          if (has(it.school)) meta.push(v(it.school));
          if (has(it.city)) meta.push(v(it.city));
          d = dates(it.from, it.to, it.current);
          if (d) meta.push(d);
          items.push({ t: "entry", title: v(it.degree) || v(it.school), meta: meta });
          if (has(it.grade)) items.push({ t: "p", runs: [{ x: v(it.grade) }] });
        });
      } else if (key === "skills") {
        (S.skills || []).forEach(function (it) {
          if (!has(it.group) && !has(it.items)) return;
          var runs = [];
          if (has(it.group)) runs.push({ x: v(it.group) + ": ", b: true });
          if (has(it.items)) runs.push({ x: v(it.items) });
          items.push({ t: "p", runs: runs });
        });
      } else if (key === "languages") {
        (S.languages || []).forEach(function (it) {
          if (!has(it.name)) return;
          var runs = [{ x: v(it.name), b: true }];
          if (has(it.level)) runs.push({ x: " — " + v(it.level) });
          items.push({ t: "p", runs: runs });
        });
      } else if (key === "courses") {
        (S.courses || []).forEach(function (it) {
          if (!has(it.name)) return;
          var runs = [{ x: v(it.name), b: true }];
          if (has(it.issuer)) runs.push({ x: " — " + v(it.issuer) });
          if (it.year) runs.push({ x: " · " + it.year });
          items.push({ t: "p", runs: runs });
        });
      } else if (key === "projects") {
        (S.projects || []).forEach(function (it) {
          if (!has(it.name) && !has(it.desc)) return;
          items.push({
            t: "entry", title: v(it.name),
            meta: it.link ? [String(it.link).replace(/^https?:\/\//, "").replace(/\/+$/, "")] : null
          });
          if (has(it.desc)) items.push({ t: "p", runs: [{ x: v(it.desc) }] });
        });
      }
      if (items.length) out.sections.push({ title: secName(key), items: items });
    });
    return out;
  }

  function fileBase() {
    var n = state.personal.name || {};
    var pick = (n.en || "").trim() || (n.ar || "").trim();
    var s = pick.replace(/[^\w\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "");
    return (s || "CV") + "-CV";
  }

  function downloadDocx() {
    if (!window.TANTAWE_CV_DOCX) { toast(t("wordFail")); return; }
    var bytes, blob, url, a, name;
    try {
      bytes = window.TANTAWE_CV_DOCX.build(docModel());
      blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    } catch (e) { toast(t("wordFail")); return; }
    name = fileBase() + ".docx";
    if (window.navigator && window.navigator.msSaveOrOpenBlob) {
      window.navigator.msSaveOrOpenBlob(blob, name);
      toast(t("wordToast"));
      return;
    }
    url = URL.createObjectURL(blob);
    a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 4000);
    toast(t("wordToast"));
  }

  function doPrint() {
    renderPaper();
    toast(t("printHint"));
    setTimeout(function () {
      try { window.print(); } catch (e) {}
    }, 80);
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                               */
  /* ------------------------------------------------------------------ */
  var rt = 0;
  function onResize() {
    clearTimeout(rt);
    rt = setTimeout(function () {
      renderPaper();
      applyZoom();
    }, 220);
  }

  function boot() {
    var fresh = false;
    try { fresh = !localStorage.getItem(KEY); } catch (e) { fresh = false; }
    state = load();
    var q = (location.search || "").match(/[?&]lang=(ar|en)/);
    if (q) { ui.lang = q[1]; ui.edit = q[1]; }
    var qt = (location.search || "").match(/[?&]tab=(edit|view)/);
    if (qt) ui.tab = qt[1];
    var qq = (location.search || "").match(/[?&]tpl=(khatt|amoud|sharit)/);
    if (qq) ui.tpl = qq[1];
    var qd = (location.search || "").match(/[?&]dens=([012])/);
    if (qd) ui.dens = parseInt(qd[1], 10);
    ui.edit = ui.edit || ui.lang;
    if (fresh && !qt) ui.tab = "edit";
    body.classList.add("tab-" + ui.tab);
    applyShell();
    renderForm();
    renderPaper();
    document.addEventListener("click", onClick);
    document.addEventListener("input", onInput);
    document.addEventListener("change", onChange);
    window.addEventListener("resize", onResize);
    window.addEventListener("beforeprint", function () { renderPaper(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { renderPaper(); applyZoom(); });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
