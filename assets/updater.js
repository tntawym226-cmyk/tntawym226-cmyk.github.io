/* TANTAWE — إشعار تحديث واحد لكل تطبيق على الموقع.
 *
 * ليه ملف واحد؟ لأن السلوك لازم يبقى واحد في كل حاجة: كل لعبة، كل أداة، محراب،
 * والبرنامج. مفيش نسخة لكل تطبيق، ومفيش تطبيق بيتنسى.
 *
 * إزاي بيعرف إن فيه نسخة جديدة؟
 *   BUILD اللي تحت ده نسخة الملف اللي المتصفح شغّله دلوقتي — بيتغيّر مع كل نشر
 *   (scripts/bump_version.py بيكتبه). و/version.json فيه نسخة السيرفر دلوقتي.
 *   لو الرقمين مختلفين، يعني الصفحة اللي قدامك جاية من نشر قديم، فنقول للمستخدم.
 *   المقارنة دي مش بتعتمد على الكاش ولا على الـservice worker، فبتشتغل حتى لو
 *   التطبيق فاتح من يومين، وحتى لو الـworker لسه ما لقاش التحديث.
 *
 * ولو التطبيق عنده service worker مستني (waiting)، دي إشارة أسرع: الملفات
 * الجديدة نزلت خلاص، فنقول على طول.
 *
 * الزر بيعمل إيه؟ بيقفل الـworker القديم، بيمسح الكاش، وبيفتح التطبيق تاني —
 * من غير ما يعمل حاجة لوحده من غير ما المستخدم يدوس (ممكن يكون في نص شغل).
 */
(function () {
  "use strict";

  /* ↑↑ بيتكتب أوتوماتيك بواسطة scripts/bump_version.py — متعدّلهوش بإيدك. */
  var BUILD = "20261225172326";
  var ENDPOINT = "/version.json";
  var ASKED = "tantawe:update-asked:";    /* نسخة قلنا عليها «بعدين» في الجلسة دي */
  var APPLIED = "tantawe:update-applied"; /* النسخة اللي عملنا عليها reload */
  var RECHECK_MS = 20 * 60 * 1000;        /* كل قد إيه نسأل السيرفر لو التطبيق فاتح */
  var MIN_GAP_MS = 5 * 60 * 1000;         /* أقل مسافة بين سؤالين */
  var FORCE = /[?&]tantawe-update=1\b/.test(location.search);

  var reduced = false;
  try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  var T = {
    ar: {
      title: "فيه نسخة جديدة جاهزة",
      body: "اضغط تحديث عشان تبقى على آخر نسخة. التطبيق هيعيد فتحه لوحده.",
      go: "تحديث",
      later: "بعدين",
      done: "تمام، إنت على آخر نسخة",
      fail: "التحديث ما كملش. اقفل التطبيق وافتحه تاني.",
      retry: "حاول تاني"
    },
    en: {
      title: "A new version is ready",
      body: "Tap update to get the latest. The app reopens on its own.",
      go: "Update",
      later: "Later",
      done: "You are on the latest version",
      fail: "The update did not finish. Close the app and open it again.",
      retry: "Try again"
    }
  };
  function strings() {
    var lang = (document.documentElement.getAttribute("lang") || "ar").toLowerCase();
    return lang.indexOf("en") === 0 ? T.en : T.ar;
  }

  /* ---------- الشكل ---------- */
  var CSS =
    ".twu{position:fixed;inset-inline:0;bottom:calc(env(safe-area-inset-bottom,0px) + var(--twu-gap,16px));" +
    "margin-inline:auto;width:calc(100% - 24px);max-width:430px;z-index:2147483000;" +
    "display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:16px;" +
    "background:#101418;color:#F4F1EA;border:1px solid rgba(255,255,255,.10);" +
    "box-shadow:0 18px 44px -16px rgba(0,0,0,.6),0 2px 6px rgba(0,0,0,.28);" +
    "font-family:'Cairo','IBM Plex Sans Arabic',system-ui,-apple-system,'Segoe UI',sans-serif;" +
    "direction:rtl;text-align:right;line-height:1.45;box-sizing:border-box}" +
    ".twu *{box-sizing:border-box}" +
    ".twu-ic{flex:0 0 auto;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;" +
    "background:rgba(140,163,74,.18);color:#C6D98A}" +
    ".twu-tx{flex:1 1 auto;min-width:0}" +
    ".twu-b{display:block;font-size:13.5px;font-weight:700;letter-spacing:.01em}" +
    ".twu-s{display:block;font-size:12px;font-weight:400;color:#B9C0C7;margin-top:1px}" +
    ".twu-go{flex:0 0 auto;border:0;cursor:pointer;border-radius:999px;padding:9px 16px;" +
    "background:#5C6B2E;color:#fff;font:700 13px/1 'Cairo',system-ui,sans-serif}" +
    ".twu-go:active{transform:translateY(1px)}" +
    ".twu-x{flex:0 0 auto;border:0;cursor:pointer;background:transparent;color:#8F979F;" +
    "font:600 12px/1 'Cairo',system-ui,sans-serif;padding:8px 4px}" +
    ".twu-ok .twu-ic{background:rgba(31,157,99,.2);color:#7BE0AE}" +
    ".twu-ok .twu-go,.twu-ok .twu-x{display:none}" +
    ".twu-in{animation:twu-in .24s cubic-bezier(.22,.7,.3,1) both}" +
    "@keyframes twu-in{from{transform:translateY(14px)}to{transform:none}}" +
    "@media (prefers-reduced-motion:reduce){.twu-in{animation:none}}";

  function ensureCss() {
    if (document.getElementById("twu-css")) return;
    var s = document.createElement("style");
    s.id = "twu-css";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  var ICON_UPDATE =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/></svg>';
  var ICON_OK =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m5 12.5 4.5 4.5L19 7"/></svg>';

  var panel = null;

  function close() {
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
    panel = null;
  }

  function place() {
    /* على صفحات الموقع فيه شريط تنقل ثابت تحت على الموبايل — منقعدش فوقه */
    if (!panel) return;
    var tabbar = document.querySelector(".tabbar");
    var gap = 16;
    try {
      if (tabbar) {
        var r = tabbar.getBoundingClientRect();
        if (r.height && r.top > window.innerHeight - 140) gap = Math.round(window.innerHeight - r.top) + 10;
      }
    } catch (e) {}
    panel.style.setProperty("--twu-gap", gap + "px");
  }

  function show(kind, build) {
    if (!document.body) return;
    var s = strings();
    ensureCss();
    if (panel) close();
    var el = document.createElement("div");
    el.className = "twu twu-in" + (kind === "done" ? " twu-ok" : "");
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.setAttribute("dir", "rtl");

    var ic = document.createElement("span");
    ic.className = "twu-ic";
    ic.innerHTML = kind === "done" ? ICON_OK : ICON_UPDATE;

    var tx = document.createElement("span");
    tx.className = "twu-tx";
    var b = document.createElement("b");
    b.className = "twu-b";
    b.textContent = kind === "done" ? s.done : (kind === "failed" ? s.fail : s.title);
    var sub = document.createElement("span");
    sub.className = "twu-s";
    sub.textContent = kind === "done" ? "" : (kind === "failed" ? "" : s.body);
    tx.appendChild(b);
    if (sub.textContent) tx.appendChild(sub);

    el.appendChild(ic);
    el.appendChild(tx);

    if (kind !== "done") {
      var go = document.createElement("button");
      go.type = "button";
      go.className = "twu-go";
      go.textContent = kind === "failed" ? s.retry : s.go;
      go.onclick = function () { apply(build); };
      el.appendChild(go);

      if (kind !== "failed") {
        var x = document.createElement("button");
        x.type = "button";
        x.className = "twu-x";
        x.textContent = s.later;
        x.onclick = function () { sset(ASKED + BUILD, build || "1"); close(); };
        el.appendChild(x);
      }
    }

    document.body.appendChild(el);
    panel = el;
    place();
    window.addEventListener("resize", place, { passive: true });

    if (kind === "done") {
      window.setTimeout(close, 4200);
    }
  }

  /* ---------- التحديث نفسه ---------- */
  function apply(build) {
    /* المستخدم داس بنفسه: مفيش reload من غير دوسة */
    sset(APPLIED, build || "1");
    window.__swAsked = 1;

    function done() { location.reload(); }

    function dropCaches() {
      try {
        if (!window.caches || !caches.keys) return Promise.resolve();
        return caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k).catch(function () {}); }));
        }).catch(function () {});
      } catch (e) { return Promise.resolve(); }
    }

    function unregister() {
      try {
        if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistrations) return Promise.resolve();
        return navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) {
            try { if (r.waiting) r.waiting.postMessage("SKIP_WAITING"); } catch (e) {}
            return r.unregister().catch(function () {});
          }));
        }).catch(function () {});
      } catch (e) { return Promise.resolve(); }
    }

    try {
      if (panel) {
        var go = panel.querySelector(".twu-go");
        if (go) { go.disabled = true; go.textContent = "…"; }
      }
    } catch (e) {}

    dropCaches().then(unregister).then(function () {
      /* الـworker القديم بيفضل ماسك الصفحة لحد الـreload، فبنستنى شوية صغيرة */
      window.setTimeout(done, 120);
    });
  }

  /* ---------- السؤال ---------- */
  var lastCheck = 0;
  var checking = false;

  function ask() {
    if (checking) return Promise.resolve(null);
    checking = true;
    lastCheck = Date.now();
    return fetch(ENDPOINT + "?t=" + Date.now(), { cache: "no-store", credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { checking = false; return j && typeof j.build === "string" ? j.build : null; })
      .catch(function () { checking = false; return null; });
  }

  function check() {
    if (!document.body) return;
    ask().then(function (server) {
      if (!server) return;
      var applied = sget(APPLIED);
      if (server === BUILD) {
        /* إحنا على آخر نسخة */
        if (applied) {
          sset(APPLIED, "");
          if (document.visibilityState !== "hidden") show("done", server);
        }
        return;
      }
      if (applied === server) {
        /* داس تحديث والنسخة لسه قديمة — منقولش «تم» كذب */
        if (sget(ASKED + BUILD) !== server) show("failed", server);
        return;
      }
      if (sget(ASKED + BUILD) === server) return; /* قال «بعدين» في الجلسة دي */
      show("update", server);
    });
  }

  function softCheck() {
    if (Date.now() - lastCheck < MIN_GAP_MS) return;
    check();
  }

  /* worker مستني = الملفات الجديدة نزلت خلاص: إشارة أسرع من السؤال */
  function watchWorker() {
    try {
      if (!navigator.serviceWorker) return;
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg) return;
        if (reg.waiting && navigator.serviceWorker.controller) show("update", null);
        reg.addEventListener("updatefound", function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener("statechange", function () {
            if (w.state === "installed" && navigator.serviceWorker.controller) show("update", null);
          });
        });
      }).catch(function () {});
    } catch (e) {}
  }

  function start() {
    if (FORCE) { show("update", BUILD); }
    watchWorker();
    window.setTimeout(check, 2200);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") softCheck();
    });
    window.setInterval(function () {
      if (document.visibilityState !== "hidden") check();
    }, RECHECK_MS);
  }

  /* أداة صغيرة للتشخيص وللتست */
  window.TantaweUpdate = {
    build: BUILD,
    check: function () { lastCheck = 0; check(); },
    apply: apply
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
