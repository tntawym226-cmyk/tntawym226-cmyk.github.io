/* TANTAWE — زرار شير موحّد لكل الألعاب: أيقونة في البار + صف بعد نهاية الجولة.
   ملف واحد بيتحمّل في كل لعبة، مفيش اعتماد على أي مكتبة. */
(function () {
  "use strict";
  var parts = location.pathname.split("/").filter(Boolean);
  var slug = parts[parts.length - 1] === "index.html" ? parts[parts.length - 2] : parts[parts.length - 1];
  /* كل لعبة بتتضاف هنا بعد ما أتأكد بعيني إن الصف بيقع تحت زر الجولة الجديدة */
  var END = {
    chess: { c: "#overOverlay .ov-card" },
    koshk: { c: "#endScreen .end-card" },
    /* رانر: صف الشير كان جوه كارت الموت، فبياخد آخر شريط من الكارت اللي
       اللاعب بيدوس عليه عشان يبدأ تاني — دوسة على الصف بتفتح شير بدل ما
       تبدأ جولة. الصف بقى تحت الكارت، والكارت رجع مساحته كاملة للدوس. */
    runner: { c: "#deathCard", after: "#deathCard" },
    /* الشروط النصية: بعض الألعاب بتستخدم نفس الكارت للشرح والتأكيد، فالصف بيظهر بس
       لما الكارت يبقى كارت نهاية جولة فعلاً */
    /* «كلمة» فيها زرار كبير «انسخ نتيجتك» جوه الكارت، فزرار نسخ الرابط في الصف بيتشال
       عشان ميبقاش فيه زرارين نسخ جنب بعض بيعملوا حاجتين */
    word: { c: "#overlay .ov-card", a: /كلمة جديدة/, noCopy: true },
    basra: { c: "#overlay .ov-card", a: /الجولة اللي بعدها|ماتش جديد/ },
    taula: { c: "#overlay .ov-card", a: /الجولة اللي بعدها|ماتش جديد|جولة جديدة/ },
    /* صمود بيستخدم نفس الكارت للترقيات بين الموجات وللنهاية — الصف على كارت النهاية بس */
    survival: { c: "#ovCard", k: "ov-end" },
    candy: { c: "#overlay .ov-card", a: /المستوى اللي بعده|حاول تاني/ },
    puzzle: { c: "#overlay .ov-card", a: /المرحلة الجاية|جرّبها تاني/ },
    makalee: { c: "#overlay .ov-card", a: /الأحجار خلصت|من الأول/ },
    defense: { c: "#overlay .ov-card", a: /الأرواح خلصت|من الأول/ },
    tarneeb: { c: "#overlay .ov-card", a: /الجولة اللي بعدها|الماتش|جولة/ },
    /* المزرعة مالهاش نهاية جولة — الميلستون الحقيقي هو «مستوى جديد» */
    farm: { c: "#sheet .sheet-card", a: /مستوى جديد/ },
    /* كورة: الصف تحت شاشة النتيجة بس، ومفيش أيقونة في البار */
    football: { c: "#s-result", k: "is-on", after: "#resHub", noIcon: true }
  };
  var url = "https://tantawe.pages.dev/games/" + slug + "/";
  var title = (document.title || "").split("—")[0].trim() || slug;

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "-1000px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  function row() {
    var d = document.createElement("div");
    d.className = "gshare";
    d.innerHTML =
      '<a class="gshare-btn" href="https://wa.me/?text=' + encodeURIComponent(title + "\n" + url) + '" target="_blank" rel="noopener noreferrer">واتساب</a>' +
      '<a class="gshare-btn" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener noreferrer">فيسبوك</a>' +
      '<a class="gshare-btn" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title) + '" target="_blank" rel="noopener noreferrer">تيليجرام</a>' +
      (cfg && cfg.noCopy ? "" : '<button type="button" class="gshare-btn gshare-copy">نسخ الرابط</button>');
    var cp = d.querySelector(".gshare-copy");
    if (cp) cp.addEventListener("click", function () {
      var b = this; copy(url).then(function () {
        b.textContent = "اتنسخ"; setTimeout(function () { b.textContent = "نسخ الرابط"; }, 1400);
      });
    });
    return d;
  }

  function addIcon() {
    var tools = document.querySelector(".bar-tools");
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "bar-btn"; btn.setAttribute("aria-label", "شارك اللعبة");
    btn.title = "شارك اللعبة";
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.4" r="2.9"/><circle cx="6" cy="12" r="2.9"/><circle cx="18" cy="18.6" r="2.9"/><path d="M8.6 10.6 15.4 6.9"/><path d="m8.6 13.4 6.8 3.7"/></svg>';
    btn.addEventListener("click", function () { copy(url); });
    if (tools) { tools.appendChild(btn); return; }
    var top = document.querySelector("header .top, header");
    if (!top) return;
    btn.className = "ic";
    var snd = document.getElementById("soundBtn");
    if (snd && snd.parentNode === top) top.insertBefore(btn, snd);
    else top.appendChild(btn);
  }

  var cfg = END[slug] || null;
  function put() {
    if (!cfg) return;
    var card = document.querySelector(cfg.c);
    if (!card) return;
    /* الكارت ممكن يبقى موجود من الأول ومحتواه بيتكتب بعدين، أو بيتعاد كتابته كل جولة،
       فبنستنى النص الصح بدل ما نضيف الصف على كارت فاضي */
    if (cfg.k && !card.classList.contains(cfg.k)) return;
    if (cfg.a && !cfg.a.test(card.textContent || "")) return;
    if (cfg.after) {
      var anchor = card.querySelector(cfg.after) || document.querySelector(cfg.after);
      if (!anchor || !anchor.parentNode) return;
      var nxt = anchor.nextElementSibling;
      if (nxt && nxt.classList && nxt.classList.contains("gshare")) return;
      anchor.parentNode.insertBefore(row(), anchor.nextSibling);
      return;
    }
    if (card.querySelector(".gshare")) return;
    card.appendChild(row());
  }
  var pending = 0;
  function addRow() {
    if (!cfg) return;
    if (pending) return;
    pending = setTimeout(function () { pending = 0; put(); }, 90);
    put();
  }

  function boot() {
    if (!cfg || !cfg.noIcon) addIcon();
    addRow();
    if (window.MutationObserver && cfg) {
      new MutationObserver(addRow).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("click", function () { setTimeout(addRow, 60); }, true);
})();
