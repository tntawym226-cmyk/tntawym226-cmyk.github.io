/* TANTAWE — search.
   A JSON index of every article page is built with the site, and the matching
   happens here in the browser: no server, no query string that needs a backend,
   and the whole thing works from the static files. */
(function () {
  "use strict";

  var input = document.getElementById("q");
  var results = document.getElementById("results");
  var count = document.getElementById("count");
  var hint = document.getElementById("hint");
  if (!input || !results) return;

  var AR = document.documentElement.lang !== "en";
  var DATA = null;
  var MAX = 40;

  /* Arabic is written with letters that look the same and get typed
     interchangeably: أ إ آ ا, ى ي, ة ه. Tashkeel and tatweel are decoration.
     Without folding them, a search for "احصاء" finds nothing written "إحصاء". */
  function fold(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/\u0624/g, "\u0648")
      .replace(/\u0626/g, "\u064A")
      .replace(/[\u200E\u200F]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function words(q) {
    return fold(q).split(" ").filter(function (w) { return w.length > 0; });
  }

  function score(row, terms) {
    var t = fold(row.t), s = fold(row.s), c = fold(row.c);
    var total = 0;
    for (var i = 0; i < terms.length; i++) {
      var w = terms[i], hit = 0;
      if (t.indexOf(w) === 0) hit = 6;
      else if (t.indexOf(w) > -1) hit = 4;
      else if (c.indexOf(w) > -1) hit = 2;
      if (s.indexOf(w) > -1) hit += 1;
      if (!hit) return 0;          /* every word has to land somewhere */
      total += hit;
    }
    return total;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function render(list, terms) {
    if (!terms.length) {
      results.innerHTML = "";
      count.textContent = "";
      if (hint) hint.hidden = false;
      return;
    }
    if (hint) hint.hidden = true;
    if (!list.length) {
      results.innerHTML = '<p class="search-empty">' +
        (AR ? "مفيش نتيجة لـ«" + esc(input.value.trim()) + "». جرّب كلمة واحدة أقصر."
            : "Nothing for \u201c" + esc(input.value.trim()) + "\u201d. Try one shorter word.") + "</p>";
      count.textContent = AR ? "صفر نتيجة" : "no results";
      return;
    }
    var html = list.slice(0, MAX).map(function (r) {
      return '<a class="search-hit" href="' + r.u + '">' +
        '<span class="search-hit-meta"><span class="search-hit-cat">' + esc(r.c) + '</span>' +
        '<span class="search-hit-date">' + esc(r.d) + '</span>' +
        (r.l === "en" ? '<span class="search-hit-lang">EN</span>' : "") + '</span>' +
        '<span class="search-hit-title">' + esc(r.t) + '</span>' +
        '<span class="search-hit-sum">' + esc(r.s) + '</span></a>';
    }).join("");
    results.innerHTML = html;
    count.textContent = (AR ? list.length + " نتيجة" : list.length + " results") +
      (list.length > MAX ? (AR ? " — الأول " + MAX : " \u2014 first " + MAX) : "");
  }

  function run() {
    var q = input.value.trim();
    var terms = words(q);
    if (!DATA) return;
    if (!terms.length) { render([], []); return; }
    var scored = [];
    for (var i = 0; i < DATA.length; i++) {
      var s = score(DATA[i], terms);
      if (s > 0) scored.push([s, DATA[i]]);
    }
    scored.sort(function (a, b) { return b[0] - a[0] || (a[1].d < b[1].d ? 1 : -1); });
    render(scored.map(function (x) { return x[1]; }), terms);
  }

  var timer = null;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(run, 90);
  });

  /* ?q= so a search can be linked and shared */
  var params = new URLSearchParams(location.search);
  if (params.get("q")) input.value = params.get("q");

  fetch("/search.json").then(function (r) { return r.json(); }).then(function (data) {
    DATA = data;
    if (input.value) run();
    input.focus({ preventScroll: true });
  }).catch(function () {
    if (hint) hint.textContent = AR
      ? "مش قادر أحمّل فهرس البحث دلوقتي. جرّب تحدّث الصفحة."
      : "Could not load the search index. Try reloading the page.";
  });
})();
