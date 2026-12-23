/* TANTAWE — the reader. Three small things: a comfortable text size, a place
   kept per book, and a table of contents that slides instead of jumping.
   Everything is stored in this browser only; nothing is sent anywhere. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var KEY = "tw:books";

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function write(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  function store() { var o = read(); if (!o.v) o.v = {}; return o; }

  /* ---------- text size, remembered across pages ---------- */
  var sizes = ["fs-s", "", "fs-l"];
  var reader = doc.querySelector(".bk-reader");
  var st = store();
  var size = typeof st.size === "number" ? st.size : 1;
  function applySize() {
    if (!reader) return;
    reader.classList.remove("fs-s", "fs-l");
    if (sizes[size]) reader.classList.add(sizes[size]);
    var b = doc.querySelectorAll("[data-fs]");
    for (var i = 0; i < b.length; i++) b[i].setAttribute("aria-pressed", String(i === size));
  }
  doc.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-fs]");
    if (!b) return;
    size = parseInt(b.getAttribute("data-fs"), 10) || 0;
    var o = store(); o.size = size; write(o);
    applySize();
  });
  applySize();

  /* ---------- where the reader stopped, per book ---------- */
  var book = root.getAttribute("data-book");
  var chapter = parseInt(root.getAttribute("data-chapter") || "0", 10);
  var body = doc.querySelector(".bk-text");
  if (book && body && chapter) {
    var o = store();
    if (!o.p) o.p = {};
    var saved = o.p[book] || {};
    if (saved.c === chapter && saved.y) {
      requestAnimationFrame(function () { window.scrollTo(0, saved.y); });
    }
    var t = 0;
    window.addEventListener("scroll", function () {
      if (t) return;
      t = setTimeout(function () {
        t = 0;
        var o2 = store();
        if (!o2.p) o2.p = {};
        o2.p[book] = { c: chapter, y: window.scrollY, t: Date.now() };
        write(o2);
        progress();
      }, 400);
    }, { passive: true });
  }

  /* ---------- how far into the chapter ---------- */
  var bar = doc.querySelector(".bk-prog i");
  function progress() {
    if (!bar) return;
    var h = doc.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.width = (p * 100).toFixed(1) + "%";
  }
  if (bar) { progress(); window.addEventListener("scroll", progress, { passive: true }); window.addEventListener("resize", progress); }

  /* ---------- the table of contents ---------- */
  var drawer = doc.querySelector(".bk-toc-drawer");
  doc.addEventListener("click", function (ev) {
    var open = ev.target.closest && ev.target.closest("[data-toc-open]");
    var close = ev.target.closest && ev.target.closest("[data-toc-close]");
    if (open && drawer) { drawer.classList.add("is-open"); doc.body.style.overflow = "hidden"; }
    if (close && drawer) { drawer.classList.remove("is-open"); doc.body.style.overflow = ""; }
  });
  doc.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && drawer && drawer.classList.contains("is-open")) {
      drawer.classList.remove("is-open"); doc.body.style.overflow = "";
    }
  });

  /* ---------- the shelf: filter and search, all in the page ---------- */
  var grid = doc.querySelector(".bk-grid[data-filterable]");
  if (grid) {
    var cards = [].slice.call(grid.children);
    var input = doc.querySelector("[data-bk-search]");
    var chips = [].slice.call(doc.querySelectorAll("[data-bk-cat]"));
    var cat = "";
    function fold(s) {
      return String(s || "").toLowerCase()
        .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
        .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
        .replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647")
        .replace(/[\u200E\u200F]/g, "").trim();
    }
    function apply() {
      var q = fold(input ? input.value : "");
      var shown = 0;
      cards.forEach(function (c) {
        var okCat = !cat || c.getAttribute("data-cat") === cat;
        var okQ = !q || fold(c.getAttribute("data-t")).indexOf(q) > -1 || fold(c.getAttribute("data-a")).indexOf(q) > -1;
        var on = okCat && okQ;
        c.style.display = on ? "" : "none";
        if (on) shown++;
      });
      var out = doc.querySelector("[data-bk-count]");
      if (out) out.textContent = shown;
    }
    if (input) input.addEventListener("input", apply);
    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        cat = b.getAttribute("data-bk-cat");
        chips.forEach(function (x) { x.classList.toggle("is-on", x === b); });
        apply();
      });
    });
  }
})();
