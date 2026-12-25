/* ============================================================
   TANTAWE GAMES — the studio layer.
   One boot screen, one chapter strip, one result stamp, for every
   game in the line-up. Each game sets window.GAME_STUDIO before this
   file loads; nothing here reaches into a game's own logic.
   ------------------------------------------------------------
   The boot screen sits above the game for a beat, then fades and is
   removed from the DOM, so it can never eat a tap or block a frame.
   If a game already shows something at load, the boot screen is
   skipped on the second visit in the same session.
   ============================================================ */
(function () {
  "use strict";
  var C = window.GAME_STUDIO;
  if (!C || !C.ar) return;
  var P = C.palette || {};
  var KEY = "tg-boot-" + (C.id || C.ar);

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function seen() {
    try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem(KEY, "1"); } catch (e) { }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var wrap = el("div", "tg-boot");
    wrap.setAttribute("role", "status");
    wrap.setAttribute("aria-label", C.ar);
    wrap.style.setProperty("--tg-bg", P.bg || "#0b0b0c");
    wrap.style.setProperty("--tg-bg2", P.bg2 || "#16161a");
    wrap.style.setProperty("--tg-ink", P.ink || "#f5f2ea");
    wrap.style.setProperty("--tg-accent", P.accent || "#e3a857");
    wrap.style.setProperty("--tg-accent2", P.accent2 || "#ffffff");
    wrap.innerHTML =
      '<div class="tg-boot-art"><img alt="" src="' + (C.box || C.cover || "") + '"></div>' +
      '<div class="tg-boot-panel">' +
        '<div class="tg-boot-studio"><i></i><span>TANTAWE GAMES</span></div>' +
        '<div class="tg-boot-mark"><img alt="" src="' + (C.mark || "") + '"></div>' +
        '<h1 class="tg-boot-name">' + C.ar + '</h1>' +
        '<p class="tg-boot-en">' + (C.en || "") + '</p>' +
        '<p class="tg-boot-tag">' + (C.tag || "") + '</p>' +
        '<div class="tg-boot-bar"><i></i></div>' +
        '<p class="tg-boot-tip">' + (C.tip || "") + '</p>' +
        '<p class="tg-boot-stages">' + (C.stages || "") + '</p>' +
      '</div>';
    document.body.appendChild(wrap);
    var bar = wrap.querySelector(".tg-boot-bar i");
    requestAnimationFrame(function () {
      if (bar) bar.style.width = "78%";
    });
    var done = false;
    function out() {
      if (done) return;
      done = true;
      if (bar) bar.style.width = "100%";
      wrap.classList.add("is-out");
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 420);
      markSeen();
    }
    var started = Date.now();
    function ready() {
      var wait = Math.max(0, 900 - (Date.now() - started));
      setTimeout(out, wait);
    }
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready);
    setTimeout(out, 3200);          /* never hold a game hostage */
    wrap.addEventListener("click", out);
  }

  /* ---------------- chapter strip on the level screen ----------------
     A thin band that names the game and the size of the campaign, added
     to the level screen the game already draws. It is decoration: if the
     host element is missing, nothing happens. */
  function strip() {
    if (!C.levels || !C.chapters || !C.chapters.length) return;
    if (document.querySelector(".tg-strip")) return;
    var host = document.querySelector(C.levels);
    if (!host) return;
    var box = el("div", "tg-strip");
    box.innerHTML = '<span class="tg-strip-name">' + C.ar + '</span>' +
      '<span class="tg-strip-chapters">' + C.chapters.join(" · ") + '</span>';
    host.parentNode.insertBefore(box, host);
  }

  /* ---------------- result stamp ----------------
     The win/lose card every game already shows gets one studio line, so a
     finished stage looks like it belongs to a game and not a demo. */
  function stamp(node) {
    if (!node || node.querySelector(".tg-stamp")) return;
    var s = el("p", "tg-stamp", "TANTAWE GAMES · " + C.ar);
    node.appendChild(s);
  }

  function watchDialogs() {
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var t = list[i].target;
        if (t.nodeType !== 1 || !t.matches || !t.matches('[role="dialog"], .ov-card, .result-card')) continue;
        if (t.getAttribute("aria-hidden") === "true") continue;
        if (t.offsetParent === null && getComputedStyle(t).position !== "fixed") continue;
        stamp(t);
      }
    });
    mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class", "hidden", "aria-hidden", "style"] });
    var cards = document.querySelectorAll('[role="dialog"]');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].offsetParent !== null) stamp(cards[i]);
    }
  }

  function start() {
    if (!seen()) boot();
    strip();
    watchDialogs();
    /* the level screen can be drawn after the first paint */
    setTimeout(strip, 600);
    setTimeout(strip, 1800);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
