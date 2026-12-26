/* تحدي المعلومات — game engine.
   Daily: five questions, one from each of five sections, the same for everyone,
   picked by a fixed rotation from the date (Africa/Cairo) so nobody can reroll.
   Free: endless questions, three mistakes and you are out. */
(function () {
  "use strict";

  var TZ = "Africa/Cairo";
  var STORE = "tantawe.quiz.v1";
  var PER_DAY = 5;
  var LIVES = 3;
  var SITE = "https://tantawe.pages.dev/games/quiz/";

  var CATS = window.QUIZ_CATS || [];
  var BANK = window.QUIZ_BANK || {};
  var NC = CATS.length;

  /* ---------- tiny helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function shuffled(list, seed) {
    var rnd = mulberry32(seed), a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- Cairo calendar ---------- */
  var dayFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit"
  });
  var longFmt = new Intl.DateTimeFormat("ar-EG", {
    timeZone: TZ, weekday: "long", day: "numeric", month: "long"
  });
  function dayKey(d) { return dayFmt.format(d || new Date()); }
  function dayIndex(key) { return Math.floor(Date.parse(key + "T00:00:00Z") / 86400000); }
  var shortFmt = new Intl.DateTimeFormat("ar-EG", { timeZone: TZ, day: "numeric", month: "long" });
  function prettyDate(d) { return longFmt.format(d || new Date()).replace(/،/g, " ·"); }
  function shortDate(d) { return shortFmt.format(d || new Date()); }

  function cairoParts(d) {
    var o = {};
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  function nextMidnight() {
    var p = cairoParts(new Date());
    var guess = Date.UTC(+p.year, +p.month - 1, +p.day + 1, 0, 0, 0);
    var q = cairoParts(new Date(guess));
    var shown = Date.UTC(+q.year, +q.month - 1, +q.day, +q.hour, +q.minute, +q.second);
    return guess - (shown - guess);
  }

  /* ---------- question order ---------- */
  /* One fixed shuffle per section: the n-th time a section is used, the n-th
     question of its shuffle comes up. Nothing is drawn at random at play time,
     so two phones on the same day always get the same five. */
  var order = {};
  CATS.forEach(function (c) {
    var list = (BANK[c.id] || []).map(function (_, i) { return i; });
    order[c.id] = shuffled(list, hash("tahaddy|" + c.id));
  });

  /* In a seven-day cycle each section is used exactly five times, so a section's
     questions last len * 7 / 5 days before the first repeat. */
  function usesBefore(day) {
    var base = Math.floor(day / NC) * PER_DAY;
    var out = {}, i;
    for (i = 0; i < NC; i++) out[CATS[i].id] = base;
    for (var d = 0; d < day % NC; d++) {
      for (var k = 0; k < PER_DAY; k++) out[CATS[(PER_DAY * d + k) % NC].id]++;
    }
    return out;
  }

  function dailySet(day) {
    var used = usesBefore(day), set = [];
    for (var k = 0; k < PER_DAY; k++) {
      var cat = CATS[(PER_DAY * day + k) % NC];
      var list = order[cat.id];
      if (!list || !list.length) continue;
      var idx = list[used[cat.id] % list.length];
      set.push({ cat: cat, idx: idx, q: BANK[cat.id][idx] });
    }
    return set;
  }

  /* options are shown in a fixed per-question order, so the right answer is not
     always in the same slot, and the order is the same on every device */
  function optionOrder(item) {
    var seed = hash(item.cat.id + "|" + item.q.q);
    return shuffled([0, 1, 2, 3], seed);
  }

  /* ---------- saved state ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      var d = raw ? JSON.parse(raw) : null;
      if (d && d.v === 1) return d;
    } catch (e) {}
    return { v: 1, daily: null, streak: 0, lastDay: "", best: 0, plays: 0 };
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }
  var S = load();
  if (!S.ladder) S.ladder = 1;
  if (!S.tier) S.tier = 1;

  /* ---------- dom ---------- */
  var D = {
    card: $("card"), opts: $("opts"), q: $("qText"), cat: $("catName"), catChip: $("catChip"),
    catDot: document.querySelector("#catChip .cat-dot"),
    step: $("stepLabel"), pips: $("pips"), fb: $("fb"), verdict: $("fbVerdict"),
    note: $("fbNote"), next: $("nextBtn"),
    resScore: $("resScore"), resOf: $("resOf"), resLine: $("resLine"), resGrid: $("resGrid"),
    resKicker: $("resKicker"), review: $("review"), wa: $("waBtn"), copy: $("copyBtn"),
    copyLabel: $("copyLabel"), today: $("todayBox"), todayScore: $("todayScore"),
    todayGrid: $("todayGrid"), startDaily: $("startDaily"),
    startDailyLabel: $("startDailyLabel"), startDailySub: $("startDailySub"),
    ov: $("ov"), ovBody: $("ovBody"), ovTitle: $("ovTitle"), toast: $("toast")
  };

  /* ---------- run state ---------- */
  var run = null;      // { mode, set, at, score, answers, lives, streak }
  var locked = false;

  function screen(name) {
    document.body.setAttribute("data-screen", name);
    [].forEach.call(document.querySelectorAll(".screen"), function (s) {
      s.classList.toggle("on", s.getAttribute("data-s") === name);
    });
    window.scrollTo(0, 0);
  }

  function toast(msg) {
    D.toast.textContent = msg;
    D.toast.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { D.toast.classList.remove("on"); }, 1600);
  }

  /* ---------- start ---------- */
  function startDaily() {
    var key = dayKey();
    if (S.daily && S.daily.key === key) { showResult(S.daily); return; }
    var set = dailySet(dayIndex(key));
    if (!set.length) { toast("الأسئلة مش محمّلة"); return; }
    run = { mode: "daily", set: set, at: 0, score: 0, answers: [], lives: LIVES, streak: 0, key: key };
    renderQuestion();
    screen("play");
  }

  var freeQueue = [];
  function nextFree() {
    if (!freeQueue.length) {
      var all = [];
      CATS.forEach(function (c) {
        (BANK[c.id] || []).forEach(function (q, i) { all.push({ cat: c, idx: i, q: q }); });
      });
      freeQueue = shuffled(all, (Math.random() * 1e9) | 0);
      if (run && run.last && freeQueue.length > 1 && freeQueue[0].q.q === run.last) {
        freeQueue.push(freeQueue.shift());
      }
    }
    return freeQueue.pop();
  }

  /* ---------- المسيرة: خمس درجات في اللعب الحر ---------- */
  var LADDER = [
    { n: 6, lives: 3 },
    { n: 10, lives: 3 },
    { n: 14, lives: 2 },
    { n: 18, lives: 2 },
    { n: 22, lives: 1 }
  ];

  function startTier(t) {
    t = Math.min(5, Math.max(1, t | 0));
    if (t > (S.ladder || 1)) return false;
    var d = LADDER[t - 1];
    S.tier = t;
    save();
    run = { mode: "free", at: 0, score: 0, answers: [], lives: d.lives, streak: 0, cur: nextFree(), target: d.n, tier: t };
    renderQuestion();
    screen("play");
    return true;
  }

  function renderLadder() {
    var box = $("ladder");
    if (!box) return;
    var u = Math.min(5, Math.max(1, S.ladder || 1)), cur = Math.min(5, Math.max(1, S.tier || 1));
    var html = "";
    for (var i = 0; i < LADDER.length; i++) {
      var n = i + 1, cls = "tier";
      if (n > u) cls += " is-locked";
      if (n === cur) cls += " is-on";
      if (n < u) cls += " is-done";
      html += '<button class="' + cls + '" type="button" data-tier="' + n + '"' + (n > u ? ' disabled aria-disabled="true"' : '') +
        ' aria-label="الدرجة ' + ar(n) + '">' + ar(n) + '</button>';
    }
    box.innerHTML = html;
  }

  function startFree() {
    run = { mode: "free", at: 0, score: 0, answers: [], lives: LIVES, streak: 0, cur: nextFree() };
    renderQuestion();
    screen("play");
  }

  /* ---------- play ---------- */
  function current() { return run.mode === "daily" ? run.set[run.at] : run.cur; }

  function renderQuestion() {
    locked = false;
    var item = current();
    if (!item) { finish(); return; }
    var q = item.q;

    D.cat.textContent = item.cat.ar;
    D.catDot.style.background = item.cat.color || "var(--gold)";

    if (run.mode === "daily") {
      D.step.textContent = ar(run.at + 1) + " من " + ar(PER_DAY);
      D.pips.innerHTML = "";
      for (var i = 0; i < PER_DAY; i++) {
        var seg = document.createElement("i");
        if (i < run.answers.length) seg.className = run.answers[i].ok ? "ok" : "no";
        else if (i === run.at) seg.className = "on";
        D.pips.appendChild(seg);
      }
    } else {
      D.step.textContent = run.streak > 0 ? ar(run.streak) + " صح ورا بعض" : "لعب حر";
      D.pips.innerHTML = "";
      for (var j = 0; j < LIVES; j++) {
        var lv = document.createElement("i");
        if (j < run.lives) lv.className = "on";
        D.pips.appendChild(lv);
      }
    }

    D.q.textContent = q.q;
    D.fb.hidden = true;
    D.opts.innerHTML = "";

    var perm = optionOrder(item);
    perm.forEach(function (origIdx, shown) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.setAttribute("data-i", String(origIdx));
      b.innerHTML =
        '<span class="opt-key">' + "أبجد"[shown] + "</span>" +
        '<span class="opt-txt">' + esc(q.o[origIdx]) + "</span>";
      b.addEventListener("click", function () { answer(origIdx, b); });
      D.opts.appendChild(b);
    });
  }

  function answer(pick, btn) {
    if (locked) return;
    locked = true;
    var item = current();
    var q = item.q;
    var ok = pick === q.a;

    [].forEach.call(D.opts.children, function (b) {
      b.disabled = true;
      var i = +b.getAttribute("data-i");
      if (i === q.a) b.classList.add("ok");
      else if (i === pick) b.classList.add("no");
      else b.classList.add("dim");
    });

    if (ok) {
      run.score++;
      run.streak++;
    } else {
      run.streak = 0;
      if (run.mode === "free") run.lives--;
    }

    run.answers.push({
      cat: item.cat.id,
      i: item.idx,
      ok: ok,
      q: q.q,
      a: q.o[q.a],
      pick: q.o[pick]
    });

    D.verdict.textContent = ok ? "صح" : "غلط — الصح: " + q.o[q.a];
    D.verdict.className = "fb-verdict " + (ok ? "is-ok" : "is-no");
    D.note.textContent = q.n || "";
    D.fb.hidden = false;

    if (run.mode === "free") {
      run.last = q.q;
      if (run.lives <= 0) {
        D.next.textContent = "شوف نتيجتك";
      } else {
        D.next.textContent = "السؤال اللي بعده";
      }
    } else {
      D.next.textContent = run.at + 1 >= PER_DAY ? "شوف نتيجتك" : "السؤال اللي بعده";
    }
    D.next.focus({ preventScroll: true });
  }

  function advance() {
    if (!run) return;
    if (run.mode === "daily") {
      run.at++;
      if (run.at >= PER_DAY || run.at >= run.set.length) finish();
      else renderQuestion();
      return;
    }
    if (run.target && run.answers.length >= run.target) { finish(); return; }
    if (run.lives <= 0) { finish(); return; }
    run.cur = nextFree();
    renderQuestion();
  }

  /* ---------- end ---------- */
  function finish() {
    var answers = run.answers;
    var score = run.score;

    if (run.mode === "daily") {
      var key = run.key || dayKey();
      var prev = S.lastDay ? dayIndex(S.lastDay) : null;
      var today = dayIndex(key);
      if (S.lastDay !== key) {
        S.streak = (prev !== null && today - prev === 1) ? (S.streak || 0) + 1 : 1;
        S.lastDay = key;
      }
      S.daily = { key: key, score: score, of: PER_DAY, answers: answers };
      S.plays = (S.plays || 0) + 1;
      save();
      showResult(S.daily);
    } else {
      if (score > (S.best || 0)) S.best = score;
      S.plays = (S.plays || 0) + 1;
      save();
      var tierDone = !!(run.target && answers.length >= run.target && run.lives > 0);
      if (run.tier && tierDone && (S.ladder || 1) < Math.min(5, run.tier + 1)) {
        S.ladder = Math.min(5, run.tier + 1);
        save();
      }
      showResult({ key: "", score: score, of: answers.length, answers: answers, free: true, tier: run.tier, done: tierDone });
      renderLadder();
    }
    paintStats();
  }

  var PRAISE = [
    "خمسة من خمسة. مفيش حد يزود.",
    "أربعة من خمسة. قريب قوي.",
    "ثلاثة من خمسة. نص ونص.",
    "اتنين من خمسة. بكرة أحسن.",
    "واحد من خمسة. على الأقل حاولت.",
    "صفر. الأسئلة كانت تقيلة النهارده."
  ];

  function showResult(res) {
    var free = !!res.free;
    var of = res.of || PER_DAY;
    var score = res.score || 0;

    D.resKicker.textContent = res.tier
      ? ("الدرجة " + ar(res.tier) + (res.done ? " · خلصتها" : " · لسه"))
      : (free ? "لعب حر" : "نتيجة النهارده");
    D.resScore.textContent = ar(score);
    D.resOf.textContent = "/ " + ar(of);

    if (free) {
      D.resLine.textContent = score === 0
        ? "ولا سؤال صح. جرّب تاني، الأسئلة بتتغير كل مرة."
        : (score >= (S.best || 0) && score > 0 ? "أحسن نتيجة ليك في اللعب الحر." : "أحسن نتيجة ليك " + ar(S.best || 0) + ".");
    } else {
      var i = Math.min(PRAISE.length - 1, PER_DAY - score);
      D.resLine.textContent = PRAISE[i];
    }

    D.resGrid.innerHTML = "";
    D.resGrid.hidden = free;
    if (!free) {
      for (var k = 0; k < of; k++) {
        var sq = document.createElement("i");
        var a = res.answers[k];
        sq.className = a && a.ok ? "ok" : "no";
        D.resGrid.appendChild(sq);
      }
    }

    D.review.innerHTML = "";
    res.answers.forEach(function (a, n) {
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="rv-mark ' + (a.ok ? "ok" : "no") + '">' + (a.ok ? "✓" : "✕") + "</span>" +
        '<span class="rv-body"><span class="rv-q">' + ar(n + 1) + ". " + esc(a.q) + "</span>" +
        '<span class="rv-a">' + (a.ok ? "الصح: " + esc(a.a) : "الصح: " + esc(a.a) + " · إجابتك: " + esc(a.pick)) + "</span></span>";
      D.review.appendChild(li);
    });

    var text = shareText(res, free);
    D.wa.href = "https://wa.me/?text=" + encodeURIComponent(text);
    D.copyLabel.textContent = "انسخ النتيجة";
    D.copy.onclick = function () {
      copyText(text).then(function () {
        D.copyLabel.textContent = "اتنسخت";
        toast("النتيجة اتنسخت");
        setTimeout(function () { D.copyLabel.textContent = "انسخ النتيجة"; }, 1600);
      });
    };

    $("freeFromResultSub").textContent = free ? "جولة تانية من الأول" : "كمّل بأسئلة تانية";
    screen("result");
    paintHome();
  }

  function shareText(res, free) {
    var score = res.score || 0;
    if (free) {
      return "تحدي المعلومات — لعب حر\n" +
        "✅ " + ar(score) + " صح\n" + SITE;
    }
    var squares = res.answers.map(function (a) { return a.ok ? "🟩" : "🟥"; }).join("");
    var day = res.key ? new Date(res.key + "T12:00:00Z") : new Date();
    return "تحدي المعلومات · " + shortDate(day) + "\n" +
      squares + " " + ar(score) + "/" + ar(res.of || PER_DAY) + "\n" + SITE;
  }

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).catch(fallback);
    }
    return Promise.resolve(fallback());
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = t; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  /* ---------- home ---------- */
  function paintStats() {
    $("statStreak").textContent = ar(S.streak || 0);
    $("statBest").textContent = ar(S.best || 0);
  }

  function paintHome() {
    $("heroDate").textContent = prettyDate();
    var today = dayKey();
    var played = S.daily && S.daily.key === today;

    if (played) {
      D.today.hidden = false;
      D.todayScore.textContent = ar(S.daily.score) + "/" + ar(S.daily.of || PER_DAY);
      D.todayGrid.innerHTML = "";
      S.daily.answers.forEach(function (a) {
        var i = document.createElement("i");
        i.className = a.ok ? "ok" : "no";
        i.style.background = a.ok ? "linear-gradient(180deg,#3E9A68,#2F7D52)" : "linear-gradient(180deg,#A83B3B,#8C2F2F)";
        D.todayGrid.appendChild(i);
      });
      D.startDailyLabel.textContent = "نتيجة النهارده";
      D.startDailySub.textContent = "خلصت التحدي · التحدي الجاي بعد " + countdown();
    } else {
      D.today.hidden = true;
      D.startDailyLabel.textContent = "ابدأ تحدي النهارده";
      D.startDailySub.textContent = ar(PER_DAY) + " أسئلة · دقيقة واحدة";
    }

    if (!paintHome._cats) {
      D.homeCats = $("homeCats");
      D.homeCats.innerHTML = "";
      var dots = $("railDots");
      CATS.forEach(function (c) {
        var li = document.createElement("li");
        li.innerHTML = '<i style="background:' + (c.color || "#E3A857") + '"></i>' + esc(c.ar);
        D.homeCats.appendChild(li);
        var sp = document.createElement("span");
        sp.innerHTML = '<i style="background:' + (c.color || "#E3A857") + '"></i>' + esc(c.ar);
        dots.appendChild(sp);
      });
      paintHome._cats = true;
    }
    paintStats();
  }

  function countdown() {
    var ms = nextMidnight() - Date.now();
    if (ms < 0) ms = 0;
    var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    if (h > 0) return ar(h) + " س " + ar(m) + " د";
    return ar(m) + " د";
  }

  /* ---------- wiring ---------- */
  function boot() {
    $("brandLogo").innerHTML = window.TAHADDY.logo;
    $("heroLogo").innerHTML = window.TAHADDY.logo;
    var total = 0;
    CATS.forEach(function (c) { total += (BANK[c.id] || []).length; });
    $("footCount").textContent = ar(total) + " سؤال في " + ar(NC) + " أقسام";

    paintHome();

    D.startDaily.addEventListener("click", function () {
      if (S.daily && S.daily.key === dayKey()) showResult(S.daily);
      else startDaily();
    });
    $("againToday").addEventListener("click", function () { if (S.daily) showResult(S.daily); });
    $("startFree").addEventListener("click", startFree);
    var lad = $("ladder");
    if (lad) lad.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tier]") : null;
      if (!t) return;
      startTier(+t.getAttribute("data-tier"));
    });
    renderLadder();
    $("freeFromResult").addEventListener("click", startFree);
    $("homeFromResult").addEventListener("click", function () { paintHome(); screen("home"); });
    D.next.addEventListener("click", advance);

    $("shareBtn").addEventListener("click", function () {
      copyText(SITE).then(function () { toast("لينك اللعبة اتنسخ"); });
    });

    var help = '<p>كل يوم <b>خمس أسئلة</b>، سؤال من كل باب من أبواب سبعة: مترو ومواصلات، أمثال، أفلام ومسلسلات، أكل، كورة، أماكن، وتاريخ.</p>' +
      '<p>الأسئلة <b>واحدة لكل الناس</b> في نفس اليوم، وبتتغير الساعة ١٢ بالليل بتوقيت القاهرة. مفيش إعادة ولا تجربة تانية، فالإجابة خدها وقتك.</p>' +
      '<p>آخر الشوط بيطلعلك <b>نتيجة بالمربعات</b>: <span class="sq"><i class="g"></i><i class="g"></i><i class="r"></i><i class="g"></i><i class="g"></i></span> · ابعتها على واتساب من غير ما تحرق الإجابات.</p>' +
      '<p><b>لعب حر:</b> أسئلة من كل الأقسام من غير آخر، و٣ غلطات بس. ده اللي بيتلعب في أي وقت.</p>' +
      '<p>الأرقام: من <b>١</b> لـ <b>٤</b> على الكيبورد تختار، و<b>Enter</b> للسؤال اللي بعده.</p>';
    $("helpBtn").addEventListener("click", function () {
      D.ovBody.innerHTML = help;
      D.ov.hidden = false;
    });
    $("ovClose").addEventListener("click", function () { D.ov.hidden = true; });
    D.ov.addEventListener("click", function (e) { if (e.target === D.ov) D.ov.hidden = true; });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") D.ov.hidden = true;
      if (document.body.getAttribute("data-screen") !== "play") return;
      if (/^[1-4]$/.test(e.key)) {
        var b = D.opts.children[+e.key - 1];
        if (b && !b.disabled) b.click();
      }
      if (e.key === "Enter" && !D.fb.hidden) { e.preventDefault(); advance(); }
    });

    setInterval(function () {
      if (S.daily && S.daily.key === dayKey() && document.body.getAttribute("data-screen") === "home") {
        D.startDailySub.textContent = "خلصت التحدي · التحدي الجاي بعد " + countdown();
      }
    }, 30000);

    /* deep link: #free opens free play, #today opens today's result */
    var h = (location.hash || "").replace("#", "");
    if (h === "free") startFree();
    else if (h === "today" && S.daily && S.daily.key === dayKey()) showResult(S.daily);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
