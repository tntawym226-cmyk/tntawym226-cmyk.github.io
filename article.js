/* TANTAWE — article page behaviour.
   Three small things and nothing else: the reading-progress hairline, the
   share row, and the language button on an Arabic article pointing at its
   real English page instead of relabelling the same URL. */
(function () {
  "use strict";

  /* The language of this page is decided by its address, not by a preference
     stored for the rest of the site: an article at /article-x is Arabic even
     for a reader who switched the site to English, and /en/article-x is
     English. app.js is loaded after this file and would relabel the page from
     localStorage or ?lang=en, so the page's own language is captured here and
     restored once app.js has had its turn. */
  var PAGE_LANG = document.documentElement.getAttribute("lang") === "en" ? "en" : "ar";
  var AR = PAGE_LANG !== "en";

  if (PAGE_LANG === "ar" && /[?&]lang=en\b/.test(location.search)) {
    if (window.__ART_OTHER_LANG) {
      location.replace(window.__ART_OTHER_LANG);
      return;
    }
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.hash);
  }

  function pinLanguage() {
    var html = document.documentElement;
    if (html.getAttribute("lang") === PAGE_LANG) return;
    html.setAttribute("lang", PAGE_LANG);
    html.setAttribute("dir", PAGE_LANG === "en" ? "ltr" : "rtl");
    var t = html.getAttribute("data-title-" + PAGE_LANG);
    if (t) document.title = t;
    var d = html.getAttribute("data-desc-" + PAGE_LANG);
    var m = document.querySelector('meta[name="description"]');
    if (d && m) m.setAttribute("content", d);
  }
  document.addEventListener("DOMContentLoaded", pinLanguage);
  window.addEventListener("load", pinLanguage);
  var T = AR
    ? { share: "مشاركة", copy: "نسخ الرابط", copied: "اتنسخ", whats: "واتساب", face: "فيسبوك", tele: "تلجرام", x: "X", label: "شارك المقال" }
    : { share: "Share", copy: "Copy link", copied: "Copied", whats: "WhatsApp", face: "Facebook", tele: "Telegram", x: "X", label: "Share this article" };

  var ICON = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 13a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.4 6"/><path d="M14 11a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7L12.6 18"/></svg>',
    whats: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8.9c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.6-.7c.1-.2.1-.3 0-.5l-.7-1.7c-.1-.3-.3-.3-.5-.3h-.5c-.2 0-.5.1-.7.4-.3.3-.9 1-.9 2.2 0 1.3.9 2.5 1 2.7.1.2 1.7 2.7 4.2 3.7 2 .8 2.5.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z"/></svg>',
    face: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z"/></svg>',
    tele: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 4.3 2.9 11.5c-.9.3-.9 1.5 0 1.8l4.3 1.4 1.6 4.9c.2.6 1 .8 1.4.3l2.3-2.4 4.2 3.1c.6.4 1.4.1 1.6-.6l3.6-14.4c.2-.9-.6-1.6-1.4-1.3zM9.6 14.3l8-5-6.4 6.3-.2 2.4z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 3h3l-6.6 7.5L21.8 21h-5.9l-4.2-5.4L6.8 21H3.7l7-8L2.6 3h6l3.8 5 4.1-5zm-1.1 16h1.6L7.6 4.7H5.9z"/></svg>'
  };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------- share row ---------- */
  function buildShare(el) {
    var url = el.getAttribute("data-url") || location.href;
    var title = el.getAttribute("data-title") || document.title;
    var u = encodeURIComponent(url), t = encodeURIComponent(title);
    var btn = function (cls, href, icon, label, extra) {
      var a = href
        ? '<a class="art-share-btn' + cls + '" href="' + href + '" target="_blank" rel="noopener nofollow">'
        : '<button type="button" class="art-share-btn' + cls + '"' + (extra || "") + ">";
      return a + ICON[icon] + "<span>" + esc(label) + "</span>" + (href ? "</a>" : "</button>");
    };
    var html = '<p class="art-share-t">' + esc(T.label) + "</p><div class=\"art-share-row\">";
    if (navigator.share) {
      html += '<button type="button" class="art-share-btn is-main" data-art-share-native>' + ICON.share + "<span>" + esc(T.share) + "</span></button>";
    }
    html += btn("", "https://wa.me/?text=" + t + "%20" + u, "whats", T.whats)
      + btn("", "https://www.facebook.com/sharer/sharer.php?u=" + u, "face", T.face)
      + btn("", "https://t.me/share/url?url=" + u + "&text=" + t, "tele", T.tele)
      + btn("", "https://twitter.com/intent/tweet?url=" + u + "&text=" + t, "x", T.x)
      + '<button type="button" class="art-share-btn" data-art-copy>' + ICON.link + "<span>" + esc(T.copy) + "</span></button>"
      + "</div>";
    el.innerHTML = html;

    var native = el.querySelector("[data-art-share-native]");
    if (native) {
      native.addEventListener("click", function () {
        navigator.share({ title: title, url: url }).catch(function () {});
      });
    }
    var copy = el.querySelector("[data-art-copy]");
    if (copy) {
      copy.addEventListener("click", function () {
        var done = function () {
          var span = copy.querySelector("span");
          if (!span) return;
          var was = span.textContent;
          span.textContent = T.copied;
          copy.classList.add("is-main");
          setTimeout(function () { span.textContent = was; copy.classList.remove("is-main"); }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () {});
        } else {
          var ta = document.createElement("textarea");
          ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); done(); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-art-share]"), buildShare);

  /* ---------- reading progress ---------- */
  var bar = document.querySelector(".art-progress i");
  var barBox = document.querySelector(".art-progress");
  if (bar) {
    var ticking = false;
    /* The hairline hangs under the header band rather than at the very top:
       the header paints its own 3px accent line there, so a bar in the same
       place and colour could never be seen. Track the header's real height. */
    var place = function () {
      if (!barBox) return;
      var head = document.getElementById("head");
      if (!head) return;
      var h = Math.round(head.getBoundingClientRect().height);
      if (h > 0) barBox.style.top = h + "px";
    };
    var draw = function () {
      ticking = false;
      var h = document.documentElement;
      var total = (h.scrollHeight - h.clientHeight);
      var p = total > 40 ? Math.min(1, Math.max(0, (h.scrollTop || document.body.scrollTop) / total)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      place();
    };
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(draw);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    draw();
  }

  /* ---------- the language button goes to the other language's page ---------- */
  var other = window.__ART_OTHER_LANG;
  if (other) {
    document.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".lang-btn") : null;
      if (!b) return;
      var want = b.getAttribute("data-lang");
      var here = document.documentElement.lang === "en" ? "en" : "ar";
      if (want && want !== here) {
        e.preventDefault();
        e.stopPropagation();
        location.href = other;
      }
    }, true);
  }
})();
