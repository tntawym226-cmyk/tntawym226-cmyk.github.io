/* كلمة اليوم — one Arabic word a day, six guesses, five letters.
   No server, no account: the day's word comes from the date in Cairo time. */
(function () {
  "use strict";

  var WORDS = window.KALIMA_WORDS || { answers: [], allowed: "" };
  var ANSWERS = WORDS.answers || [];
  var ALLOWED = Object.create(null);
  (WORDS.allowed || "").split(" ").forEach(function (w) { if (w) ALLOWED[w] = 1; });
  ANSWERS.forEach(function (w) { ALLOWED[norm(w)] = 1; });

  var ROWS = 6, LEN = 5;
  var STORE = "tantawe.kalima.v1";
  var SHARE_URL = "https://tantawe.pages.dev/games/word/";
  var TZ = "Africa/Cairo";

  var GOLD = "\uD83D\uDFE9", AMBER = "\uD83D\uDFE8", BLANK = "\u2B1C";

  var el = {
    board: document.getElementById("board"),
    say: document.getElementById("say"),
    kb: document.getElementById("kb"),
    overlay: document.getElementById("overlay"),
    ovTitle: document.getElementById("ovTitle"),
    ovSub: document.getElementById("ovSub"),
    ovStats: document.getElementById("ovStats"),
    ovGrid: document.getElementById("ovGrid"),
    ovNext: document.getElementById("ovNext"),
    ovActions: document.getElementById("ovActions"),
    ovClose: document.getElementById("ovClose"),
    toast: document.getElementById("toast"),
    hintBtn: document.getElementById("hintBtn"),
    keyLine: document.getElementById("keyLine")
  };

  /* ---------------- Arabic letter handling ---------------- */
  var DIAC = /[\u064B-\u0652\u0670\u0640\u200C\u200D\u06D6-\u06ED]/g;

  function norm(s) {
    s = String(s || "").replace(DIAC, "");
    s = s.replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627"); // أ إ آ ٱ -> ا
    s = s.replace(/\u0649/g, "\u064A");                     // ى -> ي
    s = s.replace(/\u0629/g, "\u0647");                     // ة -> ه
    s = s.replace(/\u0624/g, "\u0648");                     // ؤ -> و
    s = s.replace(/\u0626/g, "\u064A");                     // ئ -> ي
    return s;
  }

  var ARABIC_LETTER = /^[\u0621-\u064A\u0671]$/;

  /* ---------------- the day, in Cairo ---------------- */
  function dayKey(d) {
    d = d || new Date();
    try {
      var p = {};
      new Intl.DateTimeFormat("en-US", {
        timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      if (p.year && p.month && p.day) return p.year + "-" + p.month + "-" + p.day;
    } catch (e) {}
    var t = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return t.toISOString().slice(0, 10);
  }

  function dayNumber(key) {
    var p = key.split("-");
    return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
  }

  function keyFor(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }

  function wordFor(key) {
    if (!ANSWERS.length) return "";
    return ANSWERS[dayNumber(key) % ANSWERS.length];
  }

  function cairoOffset(ms) {
    var d = new Date(ms);
    try {
      var p = {};
      new Intl.DateTimeFormat("en-US", {
        timeZone: TZ, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit"
      }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
      return asUTC - Math.floor(ms / 1000) * 1000;
    } catch (e) {
      return -d.getTimezoneOffset() * 60000;
    }
  }

  function msToNextWord() {
    var now = Date.now();
    var key = dayKey(new Date(now));
    var p = key.split("-");
    var target = Date.UTC(+p[0], +p[1] - 1, +p[2] + 1, 0, 0, 0) - cairoOffset(now);
    for (var i = 0; i < 3; i++) {
      var fixed = Date.UTC(+p[0], +p[1] - 1, +p[2] + 1, 0, 0, 0) - cairoOffset(target);
      if (Math.abs(fixed - target) < 1000) { target = fixed; break; }
      target = fixed;
    }
    return Math.max(0, target - now);
  }

  /* ---------------- storage ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || typeof d !== "object") return null;
      d.stats = d.stats || {};
      d.games = d.games || {};
      return d;
    } catch (e) { return null; }
  }

  function blankStats() {
    return { played: 0, wins: 0, streak: 0, best: 0, lastWin: null, dist: [0, 0, 0, 0, 0, 0] };
  }

  var data = load() || { stats: blankStats(), games: {} };
  if (!data.stats) data.stats = blankStats();
  if (!data.games) data.games = {};

  function save() {
    var keys = Object.keys(data.games).sort();
    while (keys.length > 60) { delete data.games[keys.shift()]; }
    try { localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) {}
  }

  /* ---------------- state ---------------- */
  var today = dayKey();
  var answer = wordFor(today);
  var answerN = norm(answer);
  var guesses = [];      // submitted guesses, as typed
  var marks = [];        // marks[i] = array of 'correct' | 'present' | 'absent'
  var cur = "";          // letters typed in the open row
  var status = "playing"; // playing | won | lost
  var HINT_AFTER = 3;     // التلميح بيفتح بعد ٣ محاولات
  var hintP = -1, hintC = "";
  var keyState = Object.create(null);
  var busy = false;

  function restore() {
    var g = data.games[today];
    if (!g || !g.guesses || !g.guesses.length) return;
    g.guesses.forEach(function (w) {
      if (guesses.length >= ROWS) return;
      guesses.push(w);
      marks.push(evaluate(w));
    });
    if (g.hint && typeof g.hint.p === "number" && g.hint.p >= 0) { hintP = g.hint.p; hintC = String(g.hint.c || answer.charAt(hintP)); }
    if (g.hintSeen) hintSeen = true;
    if (g.won === true) status = "won";
    else if (guesses.length >= ROWS) status = "lost";
    guesses.forEach(function (w, i) { paintKeys(w, marks[i]); });
  }

  /* ---------------- scoring ---------------- */
  function evaluate(guess) {
    var g = norm(guess).split("");
    var a = answerN.split("");
    var res = new Array(LEN).fill("absent");
    var used = new Array(LEN).fill(false);
    var i, j;
    for (i = 0; i < LEN; i++) {
      if (g[i] === a[i]) { res[i] = "correct"; used[i] = true; }
    }
    for (i = 0; i < LEN; i++) {
      if (res[i] === "correct") continue;
      for (j = 0; j < LEN; j++) {
        if (!used[j] && a[j] === g[i]) { res[i] = "present"; used[j] = true; break; }
      }
    }
    return res;
  }

  var RANK = { absent: 0, present: 1, correct: 2 };

  function paintKeys(guess, res) {
    var g = norm(guess).split("");
    for (var i = 0; i < LEN; i++) {
      var ch = g[i], now = res[i];
      if (!(ch in keyState) || RANK[now] > RANK[keyState[ch]]) keyState[ch] = now;
    }
    refreshKeys();
  }

  /* ---------------- rendering ---------------- */
  var tiles = [];
  function buildBoard() {
    el.board.innerHTML = "";
    tiles = [];
    for (var i = 0; i < ROWS * LEN; i++) {
      var t = document.createElement("div");
      t.className = "tile";
      t.setAttribute("role", "gridcell");
      t.setAttribute("aria-label", "");
      el.board.appendChild(t);
      tiles.push(t);
    }
  }

  function paintBoard() {
    for (var r = 0; r < ROWS; r++) {
      var word = guesses[r] || (r === guesses.length && status === "playing" ? cur : "");
      for (var c = 0; c < LEN; c++) {
        var t = tiles[r * LEN + c];
        var ch = word.charAt(c);
        t.textContent = ch;
        var cls = "tile";
        if (ch) cls += " filled";
        if (marks[r] && marks[r][c]) cls += " t-" + marks[r][c];
        t.className = cls;
        t.setAttribute("aria-label", ch || "فاضي");
      }
    }
  }

  var KEYS = [
    "\u0636 \u0635 \u062B \u0642 \u0641 \u063A \u0639 \u0647 \u062E \u062D \u062C",
    "\u0634 \u0633 \u064A \u0628 \u0644 \u0627 \u062A \u0646 \u0645 \u0643",
    "\u0638 \u0637 \u0630 \u062F \u0632 \u0631 \u0648 \u0629 \u0649 \u0621",
    "\u0623 \u0625 \u0622 \u0624 \u0626"
  ];
  var keyEls = Object.create(null);

  function buildKeyboard() {
    el.kb.innerHTML = "";
    KEYS.forEach(function (row, idx) {
      var r = document.createElement("div");
      r.className = "kb-row";
      if (idx === KEYS.length - 1) {
        var enter = document.createElement("button");
        enter.type = "button";
        enter.className = "kb-key k-wide";
        enter.textContent = "تحقّق";
        enter.setAttribute("aria-label", "تحقّق");
        enter.addEventListener("click", submit);
        r.appendChild(enter);
      }
      row.split(" ").forEach(function (ch) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "kb-key";
        b.textContent = ch;
        b.dataset.k = norm(ch);
        b.setAttribute("aria-label", ch);
        b.addEventListener("click", function () { type(ch); });
        r.appendChild(b);
        var kk = norm(ch);
        (keyEls[kk] = keyEls[kk] || []).push(b);
      });
      if (idx === KEYS.length - 1) {
        var back = document.createElement("button");
        back.type = "button";
        back.className = "kb-key k-wide";
        back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.5h11a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L2.5 12z"/><path d="m11.5 9.5 5 5m0-5-5 5"/></svg>';
        back.setAttribute("aria-label", "امسح حرف");
        back.addEventListener("click", backspace);
        r.appendChild(back);
      }
      el.kb.appendChild(r);
    });
  }

  function refreshKeys() {
    Object.keys(keyEls).forEach(function (k) {
      var st = keyState[k] ? " k-" + keyState[k] : "";
      keyEls[k].forEach(function (b) { b.className = "kb-key" + st; });
    });
  }

  var sayTimer = null;
  function say(msg) {
    el.say.textContent = msg;
    el.say.classList.add("on");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () { el.say.classList.remove("on"); }, 1500);
  }

  var toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove("on"); }, 1800);
  }

  function shake() {
    el.board.classList.remove("shake");
    void el.board.offsetWidth;
    el.board.classList.add("shake");
    setTimeout(function () { el.board.classList.remove("shake"); }, 400);
  }

  /* ---------------- typing ---------------- */
  function type(ch) {
    if (busy || status !== "playing" || cur.length >= LEN) return;
    cur += ch;
    var t = tiles[guesses.length * LEN + cur.length - 1];
    if (t) { t.classList.add("pop"); setTimeout(function () { t.classList.remove("pop"); }, 180); }
    paintBoard();
  }

  function backspace() {
    if (busy || status !== "playing" || !cur.length) return;
    cur = cur.slice(0, -1);
    paintBoard();
  }

  /* ---------------- التلميح ----------------
     واحد بس في اليوم، وبيفتح بعد ٣ محاولات. بيكشف حرف واحد في مكانه،
     والكسب بعد كده بيتحسب "بتلميح" في النتيجة والإحصائيات. */
  var POS = ["الأول", "التاني", "التالت", "الرابع", "الخامس"];

  function hintOpen() { return status === "playing" && hintP < 0 && guesses.length >= HINT_AFTER; }

  function paintHintBtn() {
    var b = el.hintBtn;
    if (!b) return;
    var used = hintP >= 0;
    var open = !used && hintOpen();
    b.disabled = used || !open;
    b.classList.toggle("is-on", open);
    b.classList.toggle("is-used", used);
    if (open) announceHint();
    else b.classList.remove("is-new");
    b.setAttribute("title", used ? "استخدمت التلميح النهاردة"
      : hintOpen() ? "تلميح — حرف واحد في مكانه" : "التلميح بيفتح بعد " + arNum(HINT_AFTER) + " محاولات");
  }

  var hintSeen = false, hintPulse = null;

  function announceHint() {
    if (hintSeen) return;
    hintSeen = true;
    var g = data.games[today] || (data.games[today] = {});
    g.hintSeen = true;
    save();
    var b = el.hintBtn;
    if (b) {
      b.classList.remove("is-new");
      void b.offsetWidth;
      b.classList.add("is-new");
      clearTimeout(hintPulse);
      hintPulse = setTimeout(function () { b.classList.remove("is-new"); }, 2000);
    }
    toast("التلميح بقى متاح — دوس على اللمبة");
  }

  function paintHint() {
    if (!el.keyLine) return;
    if (hintP < 0) { el.keyLine.hidden = true; el.keyLine.innerHTML = ""; return; }
    el.keyLine.hidden = false;
    el.keyLine.innerHTML = '<span class="kl-tag">تلميح</span>' +
      '<span class="kl-txt">الحرف ' + POS[hintP] + " في الكلمة</span>" +
      '<b class="kl-ch">' + hintC + "</b>";
  }

  function useHint() {
    if (hintP >= 0) { toast("استخدمت التلميح النهاردة"); return; }
    if (status !== "playing") { toast("الكلمة خلصت"); return; }
    if (guesses.length < HINT_AFTER) {
      toast("التلميح بيفتح بعد " + arNum(HINT_AFTER) + " محاولات — فاضل " + arNum(HINT_AFTER - guesses.length));
      return;
    }
    var solved = Object.create(null);
    marks.forEach(function (r) { r.forEach(function (m, i) { if (m === "correct") solved[i] = 1; }); });
    var p = -1;
    for (var i = 0; i < LEN; i++) { if (!solved[i]) { p = i; break; } }
    if (p < 0) { toast("كله صح"); return; }
    hintP = p;
    hintC = answer.charAt(p);
    var g = data.games[today] || (data.games[today] = {});
    g.hint = { p: hintP, c: hintC };
    save();
    paintHint();
    paintHintBtn();
    measureKb();
    toast("الحرف " + POS[hintP] + " اتحسب — الكسب بقى بتلميح");
  }

  function submit() {
    if (busy || status !== "playing") return;
    if (cur.length < LEN) { say("الكلمة خمس حروف"); shake(); return; }
    if (!ALLOWED[norm(cur)]) { say("مش في القاموس"); shake(); return; }

    var row = guesses.length;
    var res = evaluate(cur);
    guesses.push(cur);
    marks.push(res);
    cur = "";
    busy = true;

    for (var i = 0; i < LEN; i++) {
      (function (i) {
        var t = tiles[row * LEN + i];
        setTimeout(function () {
          t.classList.add("flip");
          setTimeout(function () {
            t.className = "tile filled t-" + res[i] + " flip";
          }, 210);
        }, i * 70);
      })(i);
    }

    paintKeys(guesses[row], res);
    saveProgress();
    setTimeout(function () {
      busy = false;
      paintBoard();
      finishRow(row);
    }, LEN * 70 + 520);
  }

  function finishRow(row) {
    var won = marks[row].every(function (m) { return m === "correct"; });
    if (won) {
      status = "won";
      record(true);
      setTimeout(function () { openResult(true); }, 900);
      return;
    }
    if (guesses.length >= ROWS) {
      status = "lost";
      record(false);
      setTimeout(function () { openResult(false); }, 700);
    }
  }

  function saveProgress() {
    paintHintBtn();
    var g = data.games[today] || {};
    g.guesses = guesses.slice();
    if (status === "won") g.won = true;
    else if (status === "lost") g.won = false;
    data.games[today] = g;
    save();
  }

  function record(won) {
    var g = data.games[today] || {};
    if (g.counted) { saveProgress(); return; } // already counted today
    g.counted = true;
    var s = data.stats;
    s.played++;
    if (won) {
      s.wins++;
      if (hintP >= 0) s.helped = (s.helped || 0) + 1;
      s.dist[Math.max(0, Math.min(5, guesses.length - 1))]++;
      var yKey = keyFor(dayNumber(today) - 1);
      s.streak = (s.lastWin === yKey) ? (s.streak || 0) + 1 : 1;
      s.lastWin = today;
      if (s.streak > (s.best || 0)) s.best = s.streak;
    } else {
      s.streak = 0;
    }
    saveProgress();
  }

  /* ---------------- share ---------------- */
  var ORD = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة"];

  function arNum(n) {
    return String(n).replace(/\d/g, function (d) { return "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".charAt(+d); });
  }

  function gridRows(rows) {
    return rows.map(function (r) {
      return r.map(function (m) {
        return m === "correct" ? GOLD : m === "present" ? AMBER : BLANK;
      }).join("");
    }).join("\n");
  }

  function shareText() {
    var rows = marks.length ? marks : [];
    var p = today.split("-");
    var date = arNum(+p[2]) + "/" + arNum(+p[1]) + "/" + arNum(+p[0]);
    var head = "كلمة اليوم — " + date;
    var score;
    if (status === "won") score = arNum(guesses.length) + "/" + arNum(ROWS) + (hintP >= 0 ? " \uD83D\uDD11" : "");
    else if (status === "lost") score = "\u2717/" + arNum(ROWS);
    else score = "…/" + arNum(ROWS);
    return head + "\n" + score + "\n" + gridRows(rows) + "\n" + SHARE_URL;
  }

  function copyShare() {
    var text = shareText();
    function done() { toast("اتنقلت — ابعتها لأصحابك"); }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        done();
      } catch (e) { toast("مقدرتش أنسخ، جرّب تاني"); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  function shareNative() {
    if (navigator.share) {
      navigator.share({ text: shareText() }).catch(function () {});
    } else copyShare();
  }

  /* ---------------- overlay ---------------- */
  function overlayOpen() { el.overlay.classList.add("on"); el.overlay.setAttribute("aria-hidden", "false"); }
  function overlayClose() { el.overlay.classList.remove("on"); el.overlay.setAttribute("aria-hidden", "true"); }

  function statsBlock() {
    var s = data.stats;
    var pct = s.played ? Math.round((s.wins / s.played) * 100) : 0;
    return '<div class="ov-stat"><b>' + arNum(s.played) + '</b><span>لعبت</span></div>' +
           '<div class="ov-stat"><b>' + arNum(pct) + '%</b><span>نسبة الفوز</span></div>' +
           '<div class="ov-stat"><b>' + arNum(s.streak || 0) + '</b><span>سلسلة</span></div>' +
           '<div class="ov-stat"><b>' + arNum(s.best || 0) + '</b><span>أحسن سلسلة</span></div>';
  }

  var tick = null;
  function startCountdown() {
    clearInterval(tick);
    function paint() {
      var ms = msToNextWord();
      var s = Math.floor(ms / 1000);
      var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      function two(n) { return (n < 10 ? "0" : "") + n; }
      if (el.ovNext) el.ovNext.innerHTML = "الكلمة الجديدة بعد <b>" + two(h) + ":" + two(m) + ":" + two(sec) + "</b>";
    }
    paint();
    tick = setInterval(paint, 1000);
  }

  function openResult(won) {
    if (won) {
      el.ovTitle.textContent = "أحسنت";
      el.ovSub.innerHTML = (guesses.length === 1
        ? "طلعت من أول محاولة"
        : "طلعت في المحاولة " + ORD[Math.min(guesses.length, ROWS) - 1]) +
        (hintP >= 0 ? " · بتلميح" : "");
    } else {
      el.ovTitle.textContent = "الكلمة كانت";
      el.ovSub.innerHTML = "<b>" + answer + "</b>، وبكرة كلمة جديدة";
    }
    el.ovStats.innerHTML = statsBlock();
    el.ovGrid.innerHTML = marks.map(function (r) {
      return "<div>" + r.map(function (m) {
        return m === "correct" ? GOLD : m === "present" ? AMBER : BLANK;
      }).join("") + "</div>";
    }).join("");
    el.ovActions.innerHTML = "";
    var share = document.createElement("button");
    share.type = "button";
    share.className = "btn-main";
    share.textContent = "انسخ نتيجتك";
    share.addEventListener("click", copyShare);
    el.ovActions.appendChild(share);
    if (navigator.share) {
      var nat = document.createElement("button");
      nat.type = "button";
      nat.className = "btn-ghost";
      nat.textContent = "شارك";
      nat.addEventListener("click", shareNative);
      el.ovActions.appendChild(nat);
    }
    startCountdown();
    overlayOpen();
  }

  function openStats() {
    el.ovTitle.textContent = "إحصائياتي";
    var s = data.stats;
    var clean = Math.max(0, (s.wins || 0) - (s.helped || 0));
    el.ovSub.innerHTML = s.played
      ? "خلصت " + arNum(s.played) + " كلمة، وكسبت " + arNum(s.wins) + (s.helped ? "، منهم " + arNum(clean) + " من غير تلميح." : ".")
      : "لسه ما خلصتش ولا كلمة. النهاردة فرصتك.";
    el.ovStats.innerHTML = statsBlock();
    el.ovGrid.innerHTML = "";
    el.ovActions.innerHTML = "";
    if (status === "won" || status === "lost") {
      var share = document.createElement("button");
      share.type = "button";
      share.className = "btn-main";
      share.textContent = "انسخ نتيجتك";
      share.addEventListener("click", copyShare);
      el.ovActions.appendChild(share);
      startCountdown();
    } else {
      el.ovNext.innerHTML = "";
      var go = document.createElement("button");
      go.type = "button";
      go.className = "btn-main";
      go.textContent = "كمّل";
      go.addEventListener("click", overlayClose);
      el.ovActions.appendChild(go);
    }
    overlayOpen();
  }

  function openHelp() {
    el.ovTitle.textContent = "طريقة اللعب";
    el.ovSub.innerHTML = "";
    el.ovStats.innerHTML = "";
    el.ovGrid.innerHTML = "";
    el.ovNext.innerHTML = "";
    el.ovActions.innerHTML =
      '<ul class="rules">' +
        '<li><span class="ex"><i class="t-correct">م</i><i class="t-correct">د</i><i class="t-absent">ر</i><i class="t-absent">س</i><i class="t-absent">ة</i></span>' +
          '<span><b>م</b> و<b>د</b> في مكانهم الصح.</span></li>' +
        '<li><span class="ex"><i class="t-absent">ك</i><i class="t-present">ت</i><i class="t-absent">ا</i><i class="t-absent">ب</i><i class="t-absent">ي</i></span>' +
          '<span><b>ت</b> في الكلمة بس في مكان تاني.</span></li>' +
        '<li><span class="ex"><i class="t-absent">ق</i><i class="t-absent">ل</i><i class="t-absent">م</i><i class="t-absent">ي</i><i class="t-absent">ن</i></span>' +
          '<span>الحرف الغامق مش في الكلمة خالص.</span></li>' +
        '<li><span>ست محاولات، وخمس حروف في كل محاولة. الحروف اللي زي بعض بتتحسب زي بعض: أ إ آ = ا، وى = ي، وة = ه.</span></li>' +
        '<li><span>كلمة واحدة جديدة كل يوم الساعة ١٢ بالليل بتوقيت القاهرة، ونفس الكلمة لكل الناس.</span></li>' +
        '<li><span><b>التلميح:</b> زرار اللمبة في الشريط بيكشف حرف واحد في مكانه — واحد بس في اليوم، وبيفتح بعد ٣ محاولات. الكسب اللي بعده بيتحسب <b>بتلميح</b> في النتيجة والإحصائيات.</span></li>' +
      '</ul>' +
      '<div class="ov-actions" style="margin-top:16px"><button type="button" class="btn-main" id="helpOk">تمام</button></div>';
    document.getElementById("helpOk").addEventListener("click", overlayClose);
    overlayOpen();
  }

  /* ---------------- input ---------------- */
  var CODE_MAP = {
    KeyQ: "\u0636", KeyW: "\u0635", KeyE: "\u062B", KeyR: "\u0642", KeyT: "\u0641",
    KeyY: "\u063A", KeyU: "\u0639", KeyI: "\u0647", KeyO: "\u062E", KeyP: "\u062D",
    KeyA: "\u0634", KeyS: "\u0633", KeyD: "\u064A", KeyF: "\u0628", KeyG: "\u0644",
    KeyH: "\u0627", KeyJ: "\u062A", KeyK: "\u0646", KeyL: "\u0645",
    KeyZ: "\u0626", KeyX: "\u0621", KeyC: "\u0624", KeyV: "\u0631",
    KeyN: "\u0649", KeyM: "\u0629", Comma: "\u0648", Period: "\u0632", Slash: "\u0638",
    Semicolon: "\u0643", BracketLeft: "\u062C"
  };

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { overlayClose(); return; }
    if (el.overlay.classList.contains("on")) return;
    if (e.key === "Enter") { e.preventDefault(); submit(); return; }
    if (e.key === "Backspace") { e.preventDefault(); backspace(); return; }
    var k = e.key;
    if (k && k.length === 1 && ARABIC_LETTER.test(k)) { e.preventDefault(); type(k); return; }
    // an English keyboard layout: use the physical key's Arabic position
    var mapped = CODE_MAP[e.code];
    if (mapped && k && k.length === 1 && !ARABIC_LETTER.test(k)) { e.preventDefault(); type(mapped); }
  });

  if (el.hintBtn) el.hintBtn.addEventListener("click", useHint);
  document.getElementById("helpBtn").addEventListener("click", openHelp);
  document.getElementById("statsBtn").addEventListener("click", openStats);
  document.getElementById("shareBtn").addEventListener("click", function () {
    if (status === "playing") { toast("خلّص كلمة النهاردة الأول"); return; }
    copyShare();
  });
  el.ovClose.addEventListener("click", overlayClose);
  el.overlay.addEventListener("click", function (e) { if (e.target === el.overlay) overlayClose(); });

  /* ---------------- toast above the keyboard ---------------- */
  function measureKb() {
    var kb = el.kb;
    if (!kb) return;
    var r = kb.getBoundingClientRect();
    var h = Math.max(0, Math.round(window.innerHeight - r.top));
    document.documentElement.style.setProperty("--kbh", h + "px");
  }
  window.addEventListener("resize", measureKb);
  window.addEventListener("orientationchange", function () { setTimeout(measureKb, 120); });

  /* ---------------- boot ---------------- */
  function newDay() {
    today = dayKey();
    answer = wordFor(today);
    answerN = norm(answer);
    guesses = []; marks = []; cur = ""; status = "playing"; busy = false;
    hintP = -1; hintC = ""; hintSeen = false;
    keyState = Object.create(null);
    var g = data.games[today];
    if (g && g.guesses && g.guesses.length) restore();
    paintBoard();
    refreshKeys();
  }

  function boot() {
    var logo = document.getElementById("brandLogo");
    if (logo && window.KALIMA && window.KALIMA.logo) logo.innerHTML = window.KALIMA.logo;
    buildBoard();
    buildKeyboard();
    restore();
    paintBoard();
    refreshKeys();
    paintHint();
    paintHintBtn();
    measureKb();
    setInterval(function () {
      if (dayKey() !== today) { newDay(); toast("كلمة جديدة نزلت"); }
    }, 20000);
  }

  boot();
})();
