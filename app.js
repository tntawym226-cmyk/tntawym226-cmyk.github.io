document.documentElement.classList.add("js");
/* محمد طنطاوي — site behaviour: language, nav, reveal, and the data-driven
   games / software / articles lists. No dependencies, no tracking. */
(function () {
  "use strict";

  var html = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (window.__mtFallback) clearTimeout(window.__mtFallback);

  /* entrance: two frames so the first paint is not animated mid-layout */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { html.classList.add("is-ready"); });
  });

  /* ---------------- language ---------------- */
  var TITLES = {
    ar: html.getAttribute("data-title-ar") || "محمد طنطاوي",
    en: html.getAttribute("data-title-en") || "Mohamed Tantawe"
  };
  var DESCS = {
    ar: html.getAttribute("data-desc-ar") || "",
    en: html.getAttribute("data-desc-en") || ""
  };

  function setMeta(sel, attr, value) {
    var el = document.querySelector(sel);
    if (el) el.setAttribute(attr, value);
  }

  function applyLang(lang) {
    var isEn = lang === "en";
    html.setAttribute("lang", isEn ? "en" : "ar");
    html.setAttribute("dir", isEn ? "ltr" : "rtl");
    document.title = TITLES[isEn ? "en" : "ar"];
    setMeta('meta[name="description"]', "content", DESCS[isEn ? "en" : "ar"]);
    setMeta('meta[property="og:title"]', "content", TITLES[isEn ? "en" : "ar"]);
    setMeta('meta[property="og:description"]', "content", DESCS[isEn ? "en" : "ar"]);
    setMeta('meta[property="og:locale"]', "content", isEn ? "en_US" : "ar_EG");
    Array.prototype.forEach.call(document.querySelectorAll(".lang-btn"), function (btn) {
      var on = btn.getAttribute("data-lang") === (isEn ? "en" : "ar");
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    try { localStorage.setItem("mt-lang", isEn ? "en" : "ar"); } catch (e) {}
  }

  var params = new URLSearchParams(window.location.search);
  var fromUrl = params.get("lang");
  var stored = null;
  try { stored = localStorage.getItem("mt-lang"); } catch (e) {}
  applyLang(fromUrl === "en" || fromUrl === "ar" ? fromUrl : (stored === "en" ? "en" : "ar"));

  Array.prototype.forEach.call(document.querySelectorAll(".lang-btn"), function (btn) {
    btn.addEventListener("click", function () {
      var lang = btn.getAttribute("data-lang");
      if (html.getAttribute("lang") !== lang) applyLang(lang);
    });
  });

  /* ---------------- mobile nav ---------------- */
  var menuBtn = document.getElementById("menuBtn");
  var nav = document.getElementById("site-nav");
  var navAnimated = false;
  function closeNav() {
    body.classList.remove("nav-open");
    body.classList.remove("is-locked");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      if (!navAnimated) { body.classList.add("nav-anim"); navAnimated = true; }
      var open = body.classList.toggle("nav-open");
      body.classList.toggle("is-locked", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
      a.addEventListener("click", closeNav);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 900) closeNav();
    });
  }

  /* ---------------- page transitions ---------------- */
  if (!reduceMotion) {
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest("a") : null;
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href || a.target === "_blank" || a.hasAttribute("download")) return;
      if (href.charAt(0) === "#" || href.indexOf("mailto:") === 0 || href.indexOf("http") === 0) return;
      if (a.origin && a.origin !== window.location.origin) return;
      e.preventDefault();
      var url = a.href;
      body.classList.add("is-leaving");
      setTimeout(function () { window.location.href = url; }, 190);
    });
  }

  /* ---------------- hero depth ---------------- */
  var heroMark = document.querySelector(".hero-mark");
  if (heroMark && !reduceMotion) {
    var mx = 0, my = 0, sy = 0, queued = false;
    var paint = function () {
      heroMark.style.transform = "translate3d(" + mx.toFixed(1) + "px," + (my + sy).toFixed(1) + "px,0)";
      queued = false;
    };
    var queue = function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    };
    window.addEventListener("scroll", function () {
      sy = Math.min(window.scrollY * 0.05, 44);
      queue();
    }, { passive: true });
    if (window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("pointermove", function (e) {
        mx = (e.clientX / window.innerWidth - 0.5) * 16;
        my = (e.clientY / window.innerHeight - 0.5) * 10;
        queue();
      }, { passive: true });
    }
  }

  /* ---------------- header state ---------------- */
  var head = document.getElementById("head");
  var ticking = false;
  function onScroll() {
    if (ticking || !head) return;
    ticking = true;
    requestAnimationFrame(function () {
      head.classList.toggle("is-stuck", window.scrollY > 8);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- reveal ---------------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = null;
  if (!reduce && "IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
  }
  function watchReveals() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".reveal:not(.is-in)"));
    els.forEach(function (el, i) {
      if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", Math.min(i * 45, 220) + "ms");
      if (io) io.observe(el); else el.classList.add("is-in");
    });
  }
  watchReveals();

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function bi(ar, en, tag, cls) {
    tag = tag || "span";
    var c = cls ? ' class="' + cls + '"' : "";
    return "<" + tag + c + ' data-l="ar">' + esc(ar) + "</" + tag + ">" +
           "<" + tag + c + ' data-l="en">' + esc(en) + "</" + tag + ">";
  }
  function todayISO() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function dateSpans(iso) {
    var d = new Date(iso + "T12:00:00");
    var ar, en;
    try {
      ar = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" }).format(d);
      en = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch (e) {
      ar = iso; en = iso;
    }
    return '<time datetime="' + esc(iso) + '" data-l="ar">' + esc(ar) + "</time>" +
           '<time datetime="' + esc(iso) + '" data-l="en">' + esc(en) + "</time>";
  }
  var CATS = {
    news: { ar: "أخبار", en: "News" },
    sport: { ar: "رياضة", en: "Sport" },
    world: { ar: "عالمي", en: "World" },
    tools: { ar: "أدوات", en: "Tools" }
  };

  /* ---------------- share ---------------- */
  /* articles that also have a static, shareable page — written by scripts/build.py */
  var STATIC_ARTICLES = /* @generated:start */{"pension-egypt":"article-pension-egypt","gold-price-egypt":"article-gold-price-egypt","dollar-rate-egypt":"article-dollar-rate-egypt","end-of-service-gratuity":"article-end-of-service-gratuity","how-inflation-is-measured":"article-how-inflation-is-measured","compare-hosting":"article-compare-hosting","compare-amazon-eg":"article-compare-amazon-eg","compare-seo":"article-compare-seo","compare-courses":"article-compare-courses","compare-payouts":"article-compare-payouts","egypt-league-points-explainer":"article-egypt-league-points-explainer","egypt-inflation-november-2026":"article-egypt-inflation-november-2026","tv-prices-deflation":"article-tv-prices-deflation","units-converter":"article-units-converter","china-chip-law":"article-china-chip-law","richarlison-trabzonspor":"article-richarlison-trabzonspor","vat-discount-percent":"article-vat-discount-percent","split-bill-service":"article-split-bill-service","canada-cash-demand":"article-canada-cash-demand","cameron-mayer-dubai":"article-cameron-mayer-dubai","salary-net-egypt":"article-salary-net-egypt","monthly-savings-compound":"article-monthly-savings-compound","us-china-trade-truce":"article-us-china-trade-truce","ronaldo-992-goals":"article-ronaldo-992-goals","instalment-vs-bank-loan":"article-instalment-vs-bank-loan","room-materials-cost":"article-room-materials-cost","egypt-afcon2027-march":"article-egypt-afcon2027-march","invoice-quote-fields":"article-invoice-quote-fields","fuel-cost-per-km":"article-fuel-cost-per-km","dollar-egypt-22-dec":"article-dollar-egypt-22-dec","man-city-appeal-january":"article-man-city-appeal-january","cv-ats-ready":"article-cv-ats-ready","clinic-visit-payment":"article-clinic-visit-payment","gold-egypt-5800":"article-gold-egypt-5800","man-utd-bottom-1936":"article-man-utd-bottom-1936","cashier-shift-close":"article-cashier-shift-close","pricing-product-egypt":"article-pricing-product-egypt","liverpool-tottenham-gakpo":"article-liverpool-tottenham-gakpo","cacace-ball-wba-title":"article-cacace-ball-wba-title","darts-kumar-asia-record":"article-darts-kumar-asia-record","king-christmas-highgrove":"article-king-christmas-highgrove","winter-solstice-2026":"article-winter-solstice-2026","los-bronces-copper-spill":"article-los-bronces-copper-spill","earthshot-sydney-2027":"article-earthshot-sydney-2027","kenya-hiking-boom":"article-kenya-hiking-boom","paint-quantity":"article-paint-quantity","tile-quantity":"article-tile-quantity","learning-centre-software":"article-learning-centre-software","broiler-cycle-cost":"article-broiler-cycle-cost","passport-photo-size":"article-passport-photo-size","free-pos-system":"article-free-pos-system","cma-construction-cartel":"article-cma-construction-cartel","gta6-retail-sales":"article-gta6-retail-sales","japan-rate-hike":"article-japan-rate-hike","fiji-drought-disaster":"article-fiji-drought-disaster","bond-game-sequel":"article-bond-game-sequel","bayern-beat-bremen":"article-bayern-beat-bremen","lazio-six-frosinone":"article-lazio-six-frosinone","van-gerwen-second-round":"article-van-gerwen-second-round","tiktok-eu-fine":"article-tiktok-eu-fine","crypto-thefts-record":"article-crypto-thefts-record","netflix-world-cup-rights-us":"article-netflix-world-cup-rights-us","cyber-chaos-phase":"article-cyber-chaos-phase","amazon-walmart-delivery":"article-amazon-walmart-delivery","everton-fleetwood-semi":"article-everton-fleetwood-semi","price-out-worlds":"article-price-out-worlds","real-madrid-avila-copa":"article-real-madrid-avila-copa","google-ftc-ai-children":"article-google-ftc-ai-children","woolworths-sites-down":"article-woolworths-sites-down","meta-teen-changes":"article-meta-teen-changes","south-korea-ai-for-all":"article-south-korea-ai-for-all","uk-tap-water-worries":"article-uk-tap-water-worries","liverpool-bournemouth-cup":"article-liverpool-bournemouth-cup","arsenal-inter-womens-champions-league":"article-arsenal-inter-womens-champions-league","ipl-auction-baker-pathirana":"article-ipl-auction-baker-pathirana","tesla-assisted-driving-eu":"article-tesla-assisted-driving-eu","lemme-brand-sale":"article-lemme-brand-sale","last-supper-visits":"article-last-supper-visits","india-rare-earth-magnets":"article-india-rare-earth-magnets","anthropic-singularity-claim":"article-anthropic-singularity-claim","barcelona-zaragoza-copa":"article-barcelona-zaragoza-copa","fury-joshua-viewing-figures":"article-fury-joshua-viewing-figures","cummins-misses-second-test":"article-cummins-misses-second-test","euro-banknotes-redesign":"article-euro-banknotes-redesign","buffett-will-employees":"article-buffett-will-employees","meta-outage-resolved":"article-meta-outage-resolved","openai-computer-voice":"article-openai-computer-voice","vasseur-resigns-ferrari":"article-vasseur-resigns-ferrari","erasmus-six-match-ban":"article-erasmus-six-match-ban","cruz-hewitt-wildcard":"article-cruz-hewitt-wildcard","smith-cross-worlds":"article-smith-cross-worlds","kane-sports-personality":"article-kane-sports-personality","real-madrid-osasuna":"article-real-madrid-osasuna","bayern-first-defeat-hoffenhaim":"article-bayern-first-defeat-hoffenhaim","chawinga-womens-footballer":"article-chawinga-womens-footballer","bp-exits-north-sea":"article-bp-exits-north-sea","amodei-ai-models":"article-amodei-ai-models","esa-mars-module-stranded":"article-esa-mars-module-stranded","india-banks-cyber-warning":"article-india-banks-cyber-warning","bivol-beats-smith":"article-bivol-beats-smith","greaves-beats-wade":"article-greaves-beats-wade","barcelona-malaga-six":"article-barcelona-malaga-six","chelsea-london-city-lionesses":"article-chelsea-london-city-lionesses","australia-new-zealand-first-test":"article-australia-new-zealand-first-test","ryanair-jet2-apexx-breach":"article-ryanair-jet2-apexx-breach","canada-india-tariffs-deal":"article-canada-india-tariffs-deal","china-graduate-job-search":"article-china-graduate-job-search","joshua-fury-result":"article-joshua-fury-result","littler-kist-worlds":"article-littler-kist-worlds","lloris-retires":"article-lloris-retires","england-womens-world-cup-draw":"article-england-womens-world-cup-draw","ryanair-data-breach":"article-ryanair-data-breach","punch-monkey-dies":"article-punch-monkey-dies","fox-netflix-world-cup-rights":"article-fox-netflix-world-cup-rights","passport-data-exposure":"article-passport-data-exposure","don-mclean-dies":"article-don-mclean-dies","cyclone-kaani-maldives":"article-cyclone-kaani-maldives","chatgpt-stroke-warning":"article-chatgpt-stroke-warning","australia-ai-copyright-fight":"article-australia-ai-copyright-fight","nvidia-sales-model-overhaul":"article-nvidia-sales-model-overhaul","fury-joshua-weigh-in":"article-fury-joshua-weigh-in","mclaren-360-appeal":"article-mclaren-360-appeal","celtic-europa-late-wins":"article-celtic-europa-late-wins","el-nino-record-climate":"article-el-nino-record-climate","japan-flights-amadeus-outage":"article-japan-flights-amadeus-outage","diana-revenge-dress-auction":"article-diana-revenge-dress-auction","australia-social-media-ban-year-one":"article-australia-social-media-ban-year-one","nvidia-huang-pay-cut":"article-nvidia-huang-pay-cut","eriksen-retires":"article-eriksen-retires","real-madrid-arsenal-champions-league":"article-real-madrid-arsenal-champions-league","bai-yulu-shoot-out-history":"article-bai-yulu-shoot-out-history","nvidia-megaspeed-indictment":"article-nvidia-megaspeed-indictment","anthropic-ai-safeguards":"article-anthropic-ai-safeguards","frank-miller-dies":"article-frank-miller-dies","eu-trade-kill-switch":"article-eu-trade-kill-switch","woolworths-cyber-attack":"article-woolworths-cyber-attack","rice-arsenal-contract":"article-rice-arsenal-contract","mclaren-norris-penalty-review":"article-mclaren-norris-penalty-review","messi-year-by-year":"article-messi-year-by-year","roman-telescope-first-images":"article-roman-telescope-first-images","uk-under16-social-media-ban":"article-uk-under16-social-media-ban","tesla-spacex-merger-called-off":"article-tesla-spacex-merger-called-off","australia-spy-arrest-china":"article-australia-spy-arrest-china","brazil-largest-marine-forest":"article-brazil-largest-marine-forest","liverpool-bezos-stake-approved":"article-liverpool-bezos-stake-approved","fa-cup-third-round-draw":"article-fa-cup-third-round-draw","fury-joshua-fight-week":"article-fury-joshua-fight-week","mh370-search-resumes":"article-mh370-search-resumes","brazil-court-bolsonaro-law":"article-brazil-court-bolsonaro-law","trump-fed-rate-cut":"article-trump-fed-rate-cut","openai-anthropic-encryption":"article-openai-anthropic-encryption","trump-uk-championship":"article-trump-uk-championship","woods-hero-return":"article-woods-hero-return","real-madrid-athletic":"article-real-madrid-athletic","gambia-barrow-third-term":"article-gambia-barrow-third-term","ecuador-floods":"article-ecuador-floods","schumer-retirement":"article-schumer-retirement","wall-street-all-night":"article-wall-street-all-night","man-city-ruling":"article-man-city-ruling","verstappen-abu-dhabi":"article-verstappen-abu-dhabi","arsenal-tottenham-derby":"article-arsenal-tottenham-derby","euro-2028-draw":"article-euro-2028-draw"}/* @generated:end */;
  function artHref(a) {
    return STATIC_ARTICLES[a.id] || ("/article?id=" + encodeURIComponent(a.id));
  }
  function shareRow(url, titleAr, titleEn) {
    var nets = [
      ["whatsapp", "واتساب", "WhatsApp", "https://wa.me/?text=" + encodeURIComponent(titleAr + "\n" + url)],
      ["facebook", "فيسبوك", "Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url)],
      ["telegram", "تيليجرام", "Telegram", "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(titleAr)]
    ];
    var out = '<span class="share-label">' + bi("شارك", "Share", "span") + "</span>";
    nets.forEach(function (n) {
      out += '<a class="share-btn" data-net="' + n[0] + '" href="' + esc(n[3]) +
        '" target="_blank" rel="noopener noreferrer">' + bi(n[1], n[2], "span") + "</a>";
    });
    out += '<button type="button" class="share-btn share-copy" data-url="' + esc(url) +
      '">' + bi("نسخ الرابط", "Copy link", "span") + "</button>";
    return out;
  }
  function legacyCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (err) {}
    document.body.removeChild(ta);
  }
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(".share-copy") : null;
    if (!btn) return;
    e.preventDefault();
    var url = btn.getAttribute("data-url") || window.location.href;
    var ar = btn.querySelector('[data-l="ar"]');
    var en = btn.querySelector('[data-l="en"]');
    var oldAr = ar ? ar.textContent : "";
    var oldEn = en ? en.textContent : "";
    var done = function () {
      btn.classList.add("is-done");
      if (ar) ar.textContent = "اتنسخ";
      if (en) en.textContent = "Copied";
      setTimeout(function () {
        btn.classList.remove("is-done");
        if (ar) ar.textContent = oldAr;
        if (en) en.textContent = oldEn;
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { legacyCopy(url, done); });
    } else {
      legacyCopy(url, done);
    }
  });
  /* share rows written straight into the HTML by the build */
  Array.prototype.forEach.call(document.querySelectorAll("[data-share]"), function (el) {
    el.innerHTML = shareRow(el.getAttribute("data-share-url") || window.location.href,
      el.getAttribute("data-share-title-ar") || document.title,
      el.getAttribute("data-share-title-en") || document.title);
  });
  function loadJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function failNotice(el, ar, en) {
    if (!el) return;
    el.innerHTML = '<div class="notice">' + bi(ar, en, "span") + "</div>";
  }

  var GAME_MARK = '<span class="card-mark" aria-hidden="true"><svg viewBox="0 0 240 240" fill="none">' +
    '<g stroke="currentColor" stroke-width="3"><rect x="46" y="46" width="148" height="148"/>' +
    '<rect x="46" y="46" width="148" height="148" transform="rotate(45 120 120)"/>' +
    '<circle cx="120" cy="120" r="108"/></g>' +
    '<path d="M120 110 L130 120 L120 130 L110 120 Z" fill="currentColor"/></svg></span>';

  /* ---------------- games ---------------- */
  var gamesEl = document.getElementById("games-list");
  if (gamesEl) {
    loadJSON("data/games.json").then(function (data) {
      var games = data.games || [];
      if (!games.length) { failNotice(gamesEl, "مفيش ألعاب مضافة لسه.", "No games added yet."); return; }
      var first = games[0];
      var alt = first.title.ar + " / " + first.title.en;

      if (games.length === 1 && first.phone) {
        var hl = ((first.highlights && first.highlights.ar) || []).map(function (t, i) {
          return "<li>" + bi(t, (first.highlights.en || [])[i] || t) + "</li>";
        }).join("");
        var shots = (first.screens || []).map(function (s) {
          var src = typeof s === "string" ? s : s.src;
          var cap = (s && s.caption) || { ar: "من جوه اللعبة", en: "In the game" };
          return '<figure><img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy">' +
                 "<figcaption>" + bi(cap.ar, cap.en) + "</figcaption></figure>";
        }).join("");
        gamesEl.className = "feature-wrap";
        gamesEl.innerHTML =
          '<div class="feature reveal">' +
            '<div class="feature-media">' +
              (first.status ? '<span class="card-status">' + bi(first.status.ar, first.status.en) + "</span>" : "") +
              '<span class="phone"><img src="' + esc(first.phone) + '" alt="' + esc(alt) + '"></span>' +
            "</div>" +
            '<div class="feature-body">' +
              '<p class="feature-kicker">' + bi(first.kind.ar, first.kind.en) + "</p>" +
              '<h2 class="feature-title">' + bi(first.title.ar, first.title.en) + "</h2>" +
              '<p class="feature-desc">' + bi(first.summary.ar, first.summary.en) + "</p>" +
              (hl ? '<ul class="feature-list">' + hl + "</ul>" : "") +
              '<div class="feature-cta">' +
                '<a class="btn btn-solid" href="' + esc(first.url) + '" target="_blank" rel="noopener noreferrer">' +
                  bi("العب دلوقتي", "Play now") + '<span class="arrow" aria-hidden="true">←</span></a>' +
                (first.apk ? '<a class="btn btn-ghost btn-apk" href="' + esc(first.apk) + '" download>' +
                  bi("نزّل التطبيق APK", "Download the APK") + '<span class="arrow" aria-hidden="true">↓</span></a>' : "") +
                (first.desktop ? '<a class="btn btn-ghost btn-apk" href="' + esc(first.desktop) + '" download>' +
                  bi("نسخة الكمبيوتر ZIP", "Desktop ZIP") + '<span class="arrow" aria-hidden="true">↓</span></a>' : "") +
                '<span class="feature-note">' + (first.apk
                  ? bi("تطبيق أندرويد: ثبّته مرة واحدة، وبعد كده بيتحدّث لوحده من غير ما تنزّله تاني", "Android app: install it once, then it updates itself without reinstalling")
                  : bi("بتفتح على طول في المتصفح", "Opens straight in the browser")) + "</span>" +
              "</div>" +
              '<div class="share">' + shareRow(first.url, first.title.ar, first.title.en) + "</div>" +
            "</div>" +
          "</div>" +
          (shots ? '<div class="feature-shots reveal">' + shots + "</div>" : "");
        watchReveals();
        return;
      }

      gamesEl.className = "cards";
      gamesEl.innerHTML = games.map(function (g) {
        var tags = (g.tags.ar || []).map(function (t, i) {
          return bi(t, (g.tags.en || [])[i] || t, "span");
        }).join("");
        var galt = g.title.en + " — " + ((g.subtitle && g.subtitle.ar) || g.title.ar);
        var mark = g.logo
          ? '<span class="card-logo" aria-hidden="true"><img src="' + esc(g.logo) + '" alt=""></span>'
          : GAME_MARK;
        var cover = '<span class="card-cover' + (g.image ? " card-cover--img" : "") + '">' +
            (g.image ? '<img src="' + esc(g.image) + '" alt="' + esc(galt) + '" loading="lazy">' : "") +
            mark +
            (g.status ? '<span class="card-status">' + bi(g.status.ar, g.status.en) + "</span>" : "") + "</span>";
        var dl = "";
        if (g.apk) dl += '<a class="btn btn-ghost btn-apk card-apk" href="' + esc(g.apk) + '" download>' +
              bi("نزّل التطبيق APK", "Download the APK") + '<i class="arrow" aria-hidden="true">↓</i></a>';
        if (g.desktop) dl += '<a class="btn btn-ghost btn-apk card-apk" href="' + esc(g.desktop) + '" download>' +
              bi("نسخة الكمبيوتر ZIP", "Desktop ZIP") + '<i class="arrow" aria-hidden="true">↓</i></a>';
        dl = dl ? '<div class="card-dls">' + dl + '</div>' : "";
        return '<div class="card reveal">' +
            '<a class="card-main" href="' + esc(g.url) + '" target="_blank" rel="noopener noreferrer">' +
              cover +
              '<span class="card-body">' +
                '<h3 class="card-title">' + bi(g.title.ar, g.title.en) + "</h3>" +
                (g.subtitle ? '<p class="card-sub">' + esc(g.subtitle.ar) + "</p>" : "") +
                '<p class="card-desc">' + bi(g.summary.ar, g.summary.en) + "</p>" +
                '<span class="card-tags">' + tags + "</span>" +
                '<span class="card-go">' + bi("افتح اللعبة", "Open the game") + '<i aria-hidden="true">←</i></span>' +
              "</span>" +
            "</a>" + dl +
          "</div>";
      }).join("");
      if (games.length > 1) {
        gamesEl.innerHTML += '<div class="share-strip">' + games.map(function (g) {
          return '<div class="share share-line">' + bi(g.title.ar, g.title.en, "span") +
            shareRow(g.url, g.title.ar, g.title.en) + "</div>";
        }).join("") + "</div>";
      }
      watchReveals();
    }).catch(function () {
      failNotice(gamesEl, "تعذر تحميل الألعاب. جرّب تحديث الصفحة.", "Could not load the games. Try reloading the page.");
    });
  }

  /* ---------------- software ---------------- */
  var softEl = document.getElementById("software-list");
  if (softEl) {
    loadJSON("data/software.json").then(function (data) {
      var items = data.software || [];
      if (!items.length) { failNotice(softEl, "مفيش برامج مضافة لسه.", "Nothing added yet."); return; }
      softEl.innerHTML = items.map(function (s, i) {
        var tags = (s.tags.ar || []).map(function (t, k) {
          return bi(t, (s.tags.en || [])[k] || t, "span");
        }).join("");
        return '<a class="row reveal" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="row-idx" aria-hidden="true">' + String(i + 1).padStart(2, "0") + "</span>" +
            '<span class="row-main">' +
              '<span class="row-kicker">' + bi(s.kind.ar, s.kind.en, "span") + "</span>" +
              '<span class="row-title">' + bi(s.title.ar, s.title.en, "span") + "</span>" +
              '<span class="row-desc">' + bi(s.summary.ar, s.summary.en, "span") + "</span>" +
              '<span class="row-tags">' + tags + "</span>" +
            "</span>" +
            '<span class="row-go" aria-hidden="true">↗</span>' +
          "</a>";
      }).join("");
      watchReveals();
    }).catch(function () {
      failNotice(softEl, "تعذر تحميل البرامج. جرّب تحديث الصفحة.", "Could not load the software list. Try reloading the page.");
    });
  }

  /* ---------------- articles ---------------- */
  /* One reading time for the whole site: this article's own language, divided
     by the same 180 words a minute the build uses, rounded up. */
  var READ_WPM = 180;
  function readMins(a, lang) {
    var body = a.body || {};
    var ps = body[lang] || body.ar || body.en || [];
    var w = 0;
    for (var i = 0; i < ps.length; i++) {
      var t = String(ps[i]).trim();
      if (t) w += t.split(/\s+/).length;
    }
    return w ? Math.max(1, Math.ceil(w / READ_WPM)) : 1;
  }
function arNum(n) {
  return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
}
function readLabel(a, lang) {
  var m = readMins(a, lang || "ar");
  if (m <= 1) return { ar: "قراءة دقيقة", en: "1 min read" };
  if (m === 2) return { ar: "قراءة دقيقتين", en: "2 min read" };
  if (m <= 10) return { ar: "قراءة " + arNum(m) + " دقايق", en: m + " min read" };
  return { ar: "قراءة " + arNum(m) + " دقيقة", en: m + " min read" };
}
function visibleArticles(list) {
    var today = todayISO();
    return (list || [])
      .filter(function (a) { return a && a.date && a.date <= today; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }

  var articlesEl = document.getElementById("articles-list");
  if (articlesEl) {
    /* The cards are written into the HTML at build time so search engines and
       no-JS readers see them. This only filters them; it never builds them. */
    var qs = (location.search.match(/[?&]cat=([a-z]+)/) || [])[1];
    var current = qs || "all";
    var cards = Array.prototype.slice.call(articlesEl.querySelectorAll(".art-card[data-cat], .art[data-cat]"));
    var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
    var notice = null;
    function apply() {
      var shown = 0;
      cards.forEach(function (card) {
        var ok = current === "all" || card.getAttribute("data-cat") === current;
        card.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", c.getAttribute("data-cat") === current ? "true" : "false");
      });
      if (notice) { notice.parentNode.removeChild(notice); notice = null; }
      if (!shown) {
        notice = document.createElement("div");
        notice.className = "notice";
        notice.innerHTML = bi("مفيش مقالات في القسم ده لسه.", "No articles in this section yet.");
        articlesEl.parentNode.insertBefore(notice, articlesEl);
      }
      if (window.TANTAWE_ADS_RENDER) window.TANTAWE_ADS_RENDER();
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        current = chip.getAttribute("data-cat");
        apply();
      });
    });
    apply();
  }


  /* ---------------- homepage tabs ----------------
     The sections are all in the HTML. A tab only chooses which one is shown,
     so a crawler, a no-JS reader and a search engine see the whole page. */
  var tabBar = document.querySelector(".tabs");
  if (tabBar) {
    var tabBtns = Array.prototype.slice.call(tabBar.querySelectorAll("[data-tab-btn]"));
    var tabSecs = Array.prototype.slice.call(document.querySelectorAll(".home-sec[data-tab]"));
    var showTab = function (key) {
      tabSecs.forEach(function (sec) {
        var on = sec.getAttribute("data-tab") === key;
        if (on) sec.removeAttribute("hidden"); else sec.setAttribute("hidden", "");
      });
      tabBtns.forEach(function (b) {
        var on = b.getAttribute("data-tab-btn") === key;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.classList.toggle("is-on", on);
      });
      try { history.replaceState(null, "", "#" + key); } catch (e) {}
    };
    tabBtns.forEach(function (b) {
      b.addEventListener("click", function () { showTab(b.getAttribute("data-tab-btn")); });
    });
    var start = (location.hash || "").replace("#", "");
    showTab(tabBtns.some(function (b) { return b.getAttribute("data-tab-btn") === start; }) ? start : "articles");
  }

  /* ---------------- single article ---------------- */
  var articleEl = document.getElementById("article-body");
  if (articleEl) {
    var id = params.get("id");
    loadJSON("data/articles.json").then(function (data) {
      var visible = visibleArticles(data.articles);
      var a = visible.filter(function (x) { return x.id === id; })[0];
      if (!a) {
        articleEl.innerHTML = '<div class="notice">' +
          bi("المقال ده مش موجود، أو لسه مش منشور.", "This article does not exist, or is not published yet.") +
          "</div>";
        return;
      }
      var cat = CATS[a.category] || { ar: a.category, en: a.category };
      document.getElementById("article-title").innerHTML = bi(a.title.ar, a.title.en, "span");
      document.getElementById("article-meta").innerHTML =
        '<span class="art-cat">' + bi(cat.ar, cat.en, "span") + "</span>" +
        '<span class="art-sep" aria-hidden="true">·</span>' + dateSpans(a.date);
      var arBody = (a.body.ar || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      var enBody = (a.body.en || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      articleEl.innerHTML = '<div class="prose" data-l="ar">' + arBody + "</div>" +
                            '<div class="prose" data-l="en">' + enBody + "</div>";
      TITLES.en = (a.title.en || a.title.ar) + " — TANTAWE";
      TITLES.ar = (a.title.ar || a.title.en) + " — TANTAWE";
      DESCS.en = a.summary.en || "";
      DESCS.ar = a.summary.ar || "";
      applyLang(html.getAttribute("lang") === "en" ? "en" : "ar");
      var shareEl = document.getElementById("article-share");
      if (shareEl) {
        shareEl.innerHTML = shareRow(STATIC_ARTICLES[a.id]
          ? location.origin + location.pathname.replace(/[^\/]*$/, STATIC_ARTICLES[a.id])
          : window.location.href, TITLES.ar, TITLES.en);
      }
    }).catch(function () {
      articleEl.innerHTML = '<div class="notice">' +
        bi("تعذر تحميل المقال. جرّب تحديث الصفحة.", "Could not load the article. Try reloading the page.") + "</div>";
    });
  }

  /* ---------------- installable ---------------- */
  /* A worker is what turns "add to home screen" into a real app icon for the
     site: Android then opens site.webmanifest's start_url (the home page) every
     time, instead of a shortcut to whichever page was open when it was added.
     Pages inside a game folder belong to that game's own worker, so this only
     runs on the site's own pages, and only over https (the offline zip is not). */
  if ("serviceWorker" in navigator && location.protocol === "https:" &&
      !/^\/(games|shebin-game)\//.test(location.pathname)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }

  /* ---------------- the one update notice ----------------
     كل تطبيق على الموقع بيحمّل نفس الملف: /assets/updater.js. الصفحات اللي
     ليها ملفاتها لوحدها (الألعاب، محراب، البرنامج) بتحمّله بنفسها من سكربت
     البناء. هنا بنحمّله على صفحات الموقع نفسها. */
  if (location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var upd = document.createElement("script");
    upd.src = "/assets/updater.js";
    upd.defer = true;
    document.head.appendChild(upd);
  }

  /* ---------------- year ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-year]"), function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();

/* section entrance: soft, 280ms, skipped when motion is reduced or IO is missing */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  var els = Array.prototype.slice.call(document.querySelectorAll("main .section, main .sec-head"));
  if (!els.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("js-rev-in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  els.forEach(function (el) { el.classList.add("js-rev"); io.observe(el); });
  window.setTimeout(function () {
    els.forEach(function (el) { el.classList.add("js-rev-in"); });
  }, 2600);
})();

/* the numbers count up once, when they first come into view */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nums = Array.prototype.slice.call(document.querySelectorAll("[data-n]"));
  if (reduce || !nums.length || !("IntersectionObserver" in window)) return;
  function run(el) {
    var target = parseInt(el.getAttribute("data-n") || el.textContent, 10);
    if (!target || isNaN(target)) return;
    var start = null, from = 0;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / 700, 1);
      el.textContent = String(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  nums.forEach(function (el) { io.observe(el); });
})();

/* the drifting orbs: 10 per hero, 6 per section, 4 on small screens */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  var spots = [
    [8, 14, 26, 0.13], [78, 10, 18, 0.10], [90, 46, 34, 0.11], [4, 62, 16, 0.09],
    [62, 76, 22, 0.12], [34, 88, 30, 0.08], [46, 8, 12, 0.07], [84, 82, 26, 0.10],
    [16, 40, 38, 0.06], [70, 54, 14, 0.09]
  ];
  function layer(host, n, seed, base) {
    var box = document.createElement("div");
    box.className = "blob-layer";
    box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < n; i++) {
      var s = spots[(i + seed) % spots.length];
      var b = document.createElement("span");
      b.className = "blob";
      var size = 12 + ((i * 9 + seed * 7) % 45);
      b.style.width = size + "px";
      b.style.height = size + "px";
      b.style.left = s[0] + "%";
      b.style.top = s[1] + "%";
      b.style.setProperty("--o", (base + (i % 3) * 0.02).toFixed(2));
      b.style.setProperty("--d", (12 + ((i * 5 + seed * 3) % 9)) + "s");
      b.style.setProperty("--delay", "-" + ((i * 3 + seed) % 17) + "s");
      b.style.setProperty("--dx", ((i % 2 ? 1 : -1) * (10 + (i * 4) % 26)) + "px");
      b.style.setProperty("--dy", (-1 * (14 + (i * 6) % 30)) + "px");
      box.appendChild(b);
    }
    host.insertBefore(box, host.firstChild);
  }
  var hero = document.querySelector(".hero");
  if (hero) layer(hero, 14, 0, 0.26);
  var secs = document.querySelectorAll("main .section");
  Array.prototype.forEach.call(secs, function (sec, i) { layer(sec, 8, i + 1, 0.19); });
})();

/* section bars: rise in once, then stay put */
(function () {
  var bars = document.querySelectorAll(".sec-bar");
  if (!bars.length) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(bars, function (b) { b.classList.add("is-in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.25 });
  Array.prototype.forEach.call(bars, function (b) { io.observe(b); });
})();

/* the five stars: the visitor's own rating is kept on their device, nothing is invented */
(function () {
  var groups = document.querySelectorAll(".rate-stars");
  if (!groups.length) return;
  var key = "tantawe-rate:" + location.pathname;
  Array.prototype.forEach.call(groups, function (group) {
    var stars = Array.prototype.slice.call(group.querySelectorAll(".star"));
    var box = group.parentNode;
    var out = box.querySelector(".rate-you");
    var num = box.querySelector(".rate-you-n");
    function paint(v) {
      stars.forEach(function (s, i) { s.classList.toggle("is-on", i < v); });
    }
    var saved = parseInt(localStorage.getItem(key) || "0", 10);
    if (saved > 0) { paint(saved); if (out) { out.hidden = false; if (num) num.textContent = saved; } }
    stars.forEach(function (s) {
      var v = parseInt(s.getAttribute("data-v"), 10);
      s.addEventListener("mouseenter", function () { paint(v); });
      s.addEventListener("focus", function () { paint(v); });
      s.addEventListener("click", function () {
        localStorage.setItem(key, String(v));
        paint(v);
        if (out) { out.hidden = false; if (num) num.textContent = v; }
      });
    });
    group.addEventListener("mouseleave", function () {
      paint(parseInt(localStorage.getItem(key) || "0", 10));
    });
  });
})();

/* gallery images open large */
(function () {
  var imgs = document.querySelectorAll(".feature-shots img");
  if (!imgs.length) return;
  var box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.innerHTML = '<button type="button" class="lightbox-x" aria-label="close">&times;</button><img alt="">';
  document.body.appendChild(box);
  var pic = box.querySelector("img");
  function close() { box.classList.remove("is-open"); document.body.style.overflow = ""; }
  function open(src, alt) {
    pic.src = src; pic.alt = alt || "";
    box.classList.add("is-open"); document.body.style.overflow = "hidden";
    box.querySelector(".lightbox-x").focus();
  }
  Array.prototype.forEach.call(imgs, function (img) {
    img.addEventListener("click", function () { open(img.currentSrc || img.src, img.alt); });
    img.setAttribute("tabindex", "0");
    img.setAttribute("role", "button");
    img.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img.currentSrc || img.src, img.alt); }
    });
  });
  box.addEventListener("click", function (e) { if (e.target !== pic) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();

/* ---------- the bottom bar's menu button opens the same drawer ---------- */
document.addEventListener("click", function (e) {
  var b = e.target.closest ? e.target.closest("[data-open-menu]") : null;
  if (!b) return;
  var m = document.getElementById("menuBtn");
  if (m) m.click();
});

/* ---------- drawer: collapse groups that list children, open only the one you are in ---------- */
(function () {
  var nav = document.getElementById("site-nav");
  if (!nav) return;
  var pairs = [];
  Array.prototype.forEach.call(nav.querySelectorAll(".nav-sub"), function (sub) {
    var item = sub.previousElementSibling;
    if (!item || !item.classList || !item.classList.contains("nav-item")) return;
    item.classList.add("has-sub");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-sub-toggle";
    btn.setAttribute("aria-expanded", "false");
    var ar = item.querySelector('[data-l="ar"]');
    btn.setAttribute("aria-label", "اعرض أو اخفِ " + (ar ? ar.textContent : "العناصر"));
    btn.innerHTML = '<span class="chev" aria-hidden="true"></span>';

    var here = sub.querySelector('[aria-current="page"]') ||
               (item.getAttribute("aria-current") === "page" ? item : null);
    var href = (item.getAttribute("href") || "").replace(/\/$/, "");
    var inside = href && href !== "" && href !== "/" && location.pathname.indexOf(href) === 0;
    if (here || inside) {
      sub.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    }

    btn.addEventListener("click", function () {
      var open = sub.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      place();
    });

    nav.appendChild(btn);
    pairs.push({ item: item, btn: btn });
  });

  function place() {
    if (window.innerWidth >= 900) return;
    pairs.forEach(function (p) {
      p.btn.style.top = (p.item.offsetTop + (p.item.offsetHeight - 34) / 2) + "px";
    });
  }

  place();
  window.addEventListener("resize", place);
  if (window.ResizeObserver) { new ResizeObserver(place).observe(nav); }
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-open-menu], #menuBtn")) { setTimeout(place, 60); }
  });
})();
