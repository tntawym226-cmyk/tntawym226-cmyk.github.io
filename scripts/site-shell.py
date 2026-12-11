#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One shell for every page of the TANTAWE site.

What it owns, in one place:
  * the nav (grouped, with the tools by category)
  * the footer sitemap
  * the light theme meta (theme-color / color-scheme) and the font preloads
  * the ad placeholders and the ads loader include
  * the tools index (tools.html), grouped by category
  * the tool pages themselves, from the TOOLS table below
  * sitemap.xml

Idempotent: every output is regenerated from this file plus data/articles.json,
so adding a tool is one entry in TOOLS and one re-run.

Run:  python3 scripts/site-shell.py
"""
import json
import os
import re
import io

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://tantawe.pages.dev"

CATS = [
    ("money", "الفلوس والحساب", "Money and numbers"),
    ("study", "الدراسة والنصوص", "Study and text"),
    ("convert", "التحويلات", "Conversions"),
    ("time", "الوقت والأمان", "Time and security"),
    ("transport", "المواصلات", "Transport"),
    ("health", "الصحة", "Health"),
]

# slug, category, Arabic title, English title, Arabic one-liner, English one-liner
TOOLS = [
    # ---- money -------------------------------------------------------------
    {"slug": "invoice", "cat": "money", "path": "invoice/",
     "ar": "فاتورة وعرض سعر PDF", "en": "Invoice & quote PDF",
     "d_ar": "فاتورة أو عرض سعر بالعربي أو الإنجليزي، بثلاثة قوالب وضريبة ومبلغ بالحروف، وتنزيل PDF جاهز للطباعة.",
     "d_en": "An invoice or quotation in Arabic or English, three templates, tax and amount in words, print-ready PDF."},
    {"slug": "cv", "cat": "money", "path": "cv/",
     "ar": "سيرة ذاتية PDF", "en": "CV builder",
     "d_ar": "سيرة ذاتية بالعربي أو بالإنجليزي من نفس البيانات، ثلاثة قوالب، ومعاينة مطابقة للورقة المطبوعة، وPDF من غير علامة مائية.",
     "d_en": "One CV in Arabic and one in English from the same data, three templates, a preview that matches the printed page, no watermark."},
    {"slug": "tools-loan", "cat": "money",
     "ar": "حاسبة الأقساط والقروض", "en": "Instalments & loan",
     "d_ar": "القسط الشهري وإجمالي الفوايد، بالفايدة المتناقصة أو الثابتة، قبل ما توقّع أي عقد.",
     "d_en": "Monthly payment and total interest on reducing or flat interest."},
    {"slug": "tools-percent", "cat": "money",
     "ar": "النسبة والخصم والضريبة", "en": "Percentage, discount & VAT",
     "d_ar": "نسبة من رقم، سعر بعد الخصم، وضريبة على أي مبلغ في نفس الصفحة.",
     "d_en": "A percentage of a number, a discounted price, and VAT."},
    {"slug": "tools-savings", "cat": "money",
     "ar": "حاسبة الادخار والفايدة المركبة", "en": "Savings & compound interest",
     "d_ar": "لو حوشت مبلغ كل شهر، تعرف بعد كام سنة هيبقى معاك كام، وكام منهم فايدة.",
     "d_en": "What a monthly amount grows to over the years, and how much of it is interest.", "new": True},
    {"slug": "tools-bill", "cat": "money",
     "ar": "تقسيم الفاتورة", "en": "Split the bill",
     "d_ar": "فاتورة مطعم أو مشوار مشترك: الخدمة والضريبة، والنصيب بالظبط لكل واحد.",
     "d_en": "A shared bill with service and tax, split exactly between the people at the table.", "new": True},
    {"slug": "tools-currency", "cat": "money",
     "ar": "محوّل العملات", "en": "Currency converter",
     "d_ar": "حوّل مبلغ لعملة تانية بسعر الصرف اللي تكتبه أنت، من غير سعر ثابت بيبقى غلط.",
     "d_en": "Convert with a rate you type in, not a stale fixed one."},
    # ---- study -------------------------------------------------------------
    {"slug": "tools-gpa", "cat": "study",
     "ar": "حاسبة المعدل التراكمي", "en": "GPA calculator",
     "d_ar": "معدلك بالساعات المعتمدة ونظام الـ4 نقاط، بيتحسب وأنت بتكتب.",
     "d_en": "Your GPA from credit hours, updating as you type."},
    {"slug": "tools-count", "cat": "study",
     "ar": "عدّاد الكلمات والحروف", "en": "Word & character counter",
     "d_ar": "كلمات وحروف وأسطر ووقت قراءة لأي نص عربي، لو عندك حد أقصى في الكتابة.",
     "d_en": "Words, characters, lines and reading time for any Arabic text."},
    {"slug": "tools-digits", "cat": "study",
     "ar": "تحويل الأرقام عربي وإنجليزي", "en": "Arabic and Latin digits",
     "d_ar": "حوّل ١٢٣ إلى 123 والعكس في أي نص، من غير ما تصلّح كل رقم بإيدك.",
     "d_en": "Turn ١٢٣ into 123 and back, across a whole text at once.", "new": True},
    # ---- convert -----------------------------------------------------------
    {"slug": "tools-units", "cat": "convert",
     "ar": "محوّل الوحدات", "en": "Unit converter",
     "d_ar": "طول ووزن وحرارة بمعاملات مظبوطة، في نفس الصفحة.",
     "d_en": "Length, weight and temperature with exact factors."},
    # ---- time --------------------------------------------------------------
    {"slug": "tools-datediff", "cat": "time",
     "ar": "حاسبة الفرق بين تاريخين", "en": "Date difference",
     "d_ar": "الفرق بين أي تاريخين بالأيام والشهور والسنين، وكام يوم شغل فيهم.",
     "d_en": "The exact difference between two dates, plus weekdays."},
    {"slug": "tools-age", "cat": "time",
     "ar": "حاسبة العمر", "en": "Age calculator",
     "d_ar": "عمرك بالسنة والشهر واليوم، وفاضل قد إيه لعيد ميلادك.",
     "d_en": "Your age in years, months and days, plus days to your birthday."},
    {"slug": "tools-password", "cat": "time",
     "ar": "مولّد كلمة مرور", "en": "Password generator",
     "d_ar": "كلمة مرور قوية بتتولد في المتصفح ومش بتتبعت لأي مكان.",
     "d_en": "A strong password generated locally, never sent anywhere."},
    # ---- transport ---------------------------------------------------------
    {"slug": "tools-fuel", "cat": "transport",
     "ar": "حاسبة البنزين", "en": "Fuel cost",
     "d_ar": "استهلاك العربية وسعر اللتر: تكلفة المشوار والشهر، وكام قرش في الكيلومتر.",
     "d_en": "Your car's consumption and the price per litre: cost per trip, per month, per km.", "new": True},
    # ---- health ------------------------------------------------------------
    {"slug": "tools-bmi", "cat": "health",
     "ar": "حاسبة كتلة الجسم", "en": "BMI calculator",
     "d_ar": "كتلة الجسم والمدى الصحي لطولك، بالأرقام اللي بتتكتب في العيادة.",
     "d_en": "Body mass index and the healthy weight range for your height.", "new": True},
]

def tool_href(t):
    """Where a tool lives: /<slug>.html by default, or its own path when it is
    a standalone page that this script does not generate."""
    return "/" + t.get("path", t["slug"] + ".html")


NEW_TOOLS = [t for t in TOOLS if t.get("new")]

# --------------------------------------------------------------------------- #
# nav + footer
# --------------------------------------------------------------------------- #
def _bi(ar, en):
    return '<span data-l="ar">%s</span><span data-l="en">%s</span>' % (ar, en)


MARK_SM = ('<svg class="mark mark-sm" viewBox="0 0 240 240" fill="none" aria-hidden="true" focusable="false">'
           '<g stroke="currentColor" stroke-width="1.6">'
           '<rect x="46" y="46" width="148" height="148"/>'
           '<rect x="46" y="46" width="148" height="148" transform="rotate(45 120 120)"/>'
           '<circle cx="120" cy="120" r="108"/></g>'
           '<path d="M120 110.5 L129.5 120 L120 129.5 L110.5 120 Z" fill="currentColor"/></svg>')

BRAND_TILE = '<span class="brand-tile">' + MARK_SM + '</span>'

ERP_URL = "https://tntawym226-cmyk.github.io/tantawe-erp/?demo=1&v=20261211"
SHEBIN_URL = "https://tntawym226-cmyk.github.io/shebin-game/"

IC = {
    "home": '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10.5V20h11v-9.5"/>',
    "games": ('<rect x="3" y="7.5" width="18" height="10.5" rx="4"/>'
              '<path d="M7.4 12.7h2.4M8.6 11.5v2.4"/>'
              '<circle cx="15.3" cy="12" r=".95" fill="currentColor" stroke="none"/>'
              '<circle cx="17.3" cy="13.9" r=".95" fill="currentColor" stroke="none"/>'),
    "tools": ('<rect x="4.5" y="3.5" width="15" height="17" rx="3"/>'
              '<path d="M8 8h8M8 12h3.4M8 16h3.4"/>'
              '<rect x="13.6" y="11.6" width="4" height="5.4" rx="1"/>'),
    "articles": ('<path d="M6.5 3.5h8L18 7v13.5H6.5z"/><path d="M9.5 9h6M9.5 12.6h6M9.5 16.2h4"/>'),
    "software": '<rect x="3" y="4.5" width="18" height="13" rx="2.5"/><path d="M8 20.5h8M12 17.5v3"/>',
    "erp": '<path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9.5 20v-6h5v6"/>',
    "invoice": '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8.5h6M9 12.5h6"/>',
    "cv": ('<path d="M6 3.5h12v17H6z"/><circle cx="12" cy="9.2" r="2.2"/>'
           '<path d="M8.6 16.6a3.6 3.6 0 0 1 6.8 0"/>'),
    "company": ('<circle cx="9.5" cy="9" r="3.2"/><path d="M3.8 19.5a5.7 5.7 0 0 1 11.4 0"/>'
                '<path d="M16.6 7.6a3 3 0 0 1 0 5.6M18.4 19.5a5.4 5.4 0 0 0-2.2-4.3"/>'),
    "about": '<circle cx="12" cy="8" r="3.4"/><path d="M5.2 20a6.8 6.8 0 0 1 13.6 0"/>',
}


def ic(name):
    return ('<svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[name] + '</svg>')


COMPANY = "company/index.html"

SECTION = {
    "home": ("/index.html", "الرئيسية", "Home"),
    "company": ("/company/", "الشركة", "Company"),
    "games": ("/games.html", "الألعاب", "Games"),
    "tools": ("/tools.html", "الأدوات", "Tools"),
    "articles": ("/articles.html", "المقالات", "Articles"),
    "software": ("/software.html", "البرامج", "Software"),
    "about": ("/about.html", "عني", "About"),
}


def section_for(page):
    """Which section a page belongs to: one answer, used by the rail and the crumb."""
    if page == "index.html":
        return "home"
    if page == "articles.html" or page.startswith("article-"):
        return "articles"
    if page == "tools.html" or page.startswith("tools-"):
        return "tools"
    if page == "games.html":
        return "games"
    if page == "software.html":
        return "software"
    if page == "about.html":
        return "about"
    if page == COMPANY:
        return "company"
    return ""


def nav_for(page, counts=None, titles=None):
    """The rail navigation, with aria-current on the section this page belongs to."""
    counts = counts or {}
    cur = section_for(page)

    def item(href, key, ar, en, icon, count=None, ext=False):
        attrs = ""
        if key and cur == key:
            attrs += ' aria-current="page"'
        if ext:
            attrs += ' target="_blank" rel="noopener noreferrer"'
        cnt = '<span class="cnt">%d</span>' % count if count else ""
        return ('<a class="nav-item%s" href="%s"%s>%s<span class="lb">%s</span>%s</a>'
                % (" nav-ext" if ext else "", href, attrs, ic(icon), _bi(ar, en), cnt))

    cats = "".join('<a href="/tools.html#%s">%s</a>' % (cid, _bi(ar, en))
                   for cid, ar, en in CATS)
    labels = [("news", "أخبار", "News"), ("sport", "رياضة", "Sport"), ("world", "عالمي", "World")]
    art_links = "".join('<a href="/articles.html?cat=%s">%s <span class="cnt">%d</span></a>'
                        % (c, _bi(ar, en), counts.get(c, 0)) for c, ar, en in labels)
    total_articles = sum(counts.values()) if counts else 0
    games_sub = ('<div class="nav-sub">'
                 '<a href="/games/football/">%s</a>'
                 '<a href="/games/candy/">%s</a>'
                 '<a class="nav-ext" href="%s" target="_blank" rel="noopener noreferrer">%s</a>'
                 '</div>' % (_bi("الدوري المصري", "Egyptian League"), _bi("حلوى", "Sugarfall"),
                             SHEBIN_URL, _bi("سواقة شبين الكوم", "Shebin Drive")))
    return ('<nav class="nav" id="site-nav" aria-label="أقسام الموقع / Sections">'
            '<p class="nav-sec">%s</p>' % _bi("الأقسام", "Sections")
            + item("/index.html", "home", "الرئيسية", "Home", "home")
            + item("/games.html", "games", "الألعاب", "Games", "games", 3)
            + games_sub
            + item("/tools.html", "tools", "الأدوات", "Tools", "tools", len(TOOLS))
            + '<div class="nav-sub">' + cats + '</div>'
            + item("/articles.html", "articles", "المقالات", "Articles", "articles", total_articles or None)
            + '<div class="nav-sub">' + art_links + '</div>'
            + '<p class="nav-sec">%s</p>' % _bi("البرامج", "Software")
            + item("/software.html", "software", "البرامج", "Software", "software")
            + item(ERP_URL, None, "TANTAWE ERP", "TANTAWE ERP", "erp", ext=True)
            + item("/invoice/", None, "الفاتورة", "Invoice", "invoice")
            + item("/cv/", None, "السيرة الذاتية", "CV", "cv")
            + item("/company/", "company", "الشركة", "Company", "company")
            + '<p class="nav-sec">%s</p>' % _bi("الموقع", "Site")
            + item("/about.html", "about", "عني", "About", "about")
            + '</nav>')


LANG_TOGGLE = ('<div class="lang" role="group" aria-label="Language / اللغة">'
               '<button type="button" class="lang-btn is-on" data-lang="ar" aria-pressed="true">AR</button>'
               '<button type="button" class="lang-btn" data-lang="en" aria-pressed="false">EN</button></div>')


def rail_html(page, counts=None, titles=None):
    return ('<aside class="rail" id="rail">\n'
            '  <div class="rail-head">\n'
            '    <a class="brand" href="/index.html" aria-label="TANTAWE">' + BRAND_TILE +
            '<span class="brand-text"><span class="brand-name">TANTAWE</span>'
            '<span class="brand-role">' + _bi("محمد طنطاوي", "Mohamed Tantawe") + '</span></span></a>\n'
            '    <button class="rail-close" id="railClose" type="button" aria-label="اقفل القائمة / Close">&#215;</button>\n'
            '  </div>\n  ' + nav_for(page, counts, titles) + '\n'
            '  <div class="rail-foot">\n'
            '    ' + LANG_TOGGLE + '\n'
            '    <a class="rf" href="https://github.com/tntawym226-cmyk" target="_blank" rel="noopener noreferrer" aria-label="GitHub">GH</a>\n'
            '    <a class="rf" href="https://www.youtube.com/@mmmkf" target="_blank" rel="noopener noreferrer" aria-label="YouTube">YT</a>\n'
            '  </div>\n</aside>')


def crumb_html(page, titles=None):
    sec = section_for(page)
    if page == "index.html":
        return ('<nav class="crumb" aria-label="المسار / Breadcrumb">'
                '<span class="here">%s</span></nav>\n    ' % _bi("الرئيسية", "Home"))
    if not sec:
        return ""
    href, ar, en = SECTION[sec]
    here = (titles or {}).get(page) or ""
    out = ('<nav class="crumb" aria-label="المسار / Breadcrumb">'
           '<a href="/index.html">%s</a><span class="sep">/</span>' % _bi("الرئيسية", "Home"))
    if here:
        out += ('<a href="%s">%s</a><span class="sep">/</span><span class="here">%s</span>'
                % (href, _bi(ar, en), here))
    else:
        out += '<span class="here">%s</span>' % _bi(ar, en)
    return out + '</nav>\n    '


def header_html(page, titles=None):
    return ('<header class="head" id="head">\n  <div class="head-inner">\n'
            '    <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" '
            'aria-controls="site-nav" aria-label="القائمة / Menu"><span></span><span></span><span></span></button>\n'
            '    <a class="brand head-brand" href="/index.html" aria-label="TANTAWE">' + BRAND_TILE +
            '<span class="brand-name">TANTAWE</span></a>\n    ' + crumb_html(page, titles) +
            '<span class="head-sp"></span>\n'
            '    ' + LANG_TOGGLE.replace('class="lang"', 'class="lang lang-top"') + '\n'
            '  </div>\n</header>')


def shell_open(page, counts=None, titles=None):
    return ('<div class="grain" aria-hidden="true"></div>\n'
            '<a class="skip" href="#main">' + _bi("تخطَّ إلى المحتوى", "Skip to content") + '</a>\n'
            '<div class="shell">\n' + rail_html(page, counts, titles) + '\n<div class="work">\n'
            + header_html(page, titles) + '\n')


def footer_html(articles=None):
    links = [("/index.html", "الرئيسية", "Home"), ("/games.html", "الألعاب", "Games"),
             ("/tools.html", "الأدوات", "Tools"), ("/articles.html", "المقالات", "Articles"),
             ("/felfel.html", "فلفل", "Felfel"),
             ("/software.html", "البرامج", "Software"), ("/about.html", "عني", "About")]
    return ('<footer class="foot"><div class="wrap foot-inner">'
            '<span class="foot-name"><b>TANTAWE</b> · ' + _bi("محمد طنطاوي", "Mohamed Tantawe") +
            ' · <span data-year>2026</span></span>'
            '<nav class="foot-links" aria-label="روابط الموقع / Site links">'
            + "".join('<a href="%s">%s</a>' % (h, _bi(ar, en)) for h, ar, en in links) +
            '</nav>'
            '<span class="foot-note">' + _bi("بدون تتبع", "No trackers") + '</span>'
            '<span class="foot-links">'
            '<a href="https://github.com/tntawym226-cmyk" target="_blank" rel="noopener noreferrer">GitHub</a>'
            '<a href="https://www.youtube.com/@mmmkf" target="_blank" rel="noopener noreferrer">YouTube</a>'
            '</span></div></footer>')


def page_name(ident):
    """Same rule as scripts/build.py, so footer links match the generated files."""
    out = re.sub(r"[^\w\-]+", "-", str(ident)).strip("-")
    return "article-" + (out or "item") + ".html"


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def read(p):
    return io.open(os.path.join(ROOT, p), encoding="utf-8").read()


def write(p, s):
    io.open(os.path.join(ROOT, p), "w", encoding="utf-8").write(s)


def slot(kind):
    return ('<div class="ad-slot ad-slot--%s" data-ad="%s">'
            '<span data-l="ar">مساحة إعلان</span><span data-l="en">Ad space</span></div>'
            % (kind, kind))


PRELOADS = ('<link rel="preload" href="/fonts/alexandria-arabic.woff2" as="font" type="font/woff2" crossorigin>\n'
            '<link rel="preload" href="/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>\n')

ADS_SCRIPTS = '<script src="/site-config.js"></script>\n<script src="/ads.js" defer></script>\n'


def fix_head(s):
    """One dark theme, and font preloads that point at files that exist."""
    s = s.replace('<meta name="theme-color" content="#FAF8F3">',
                  '<meta name="theme-color" content="#050b14">')
    s = s.replace('<meta name="theme-color" content="#0A0A0B">',
                  '<meta name="theme-color" content="#050b14">')
    s = s.replace('<meta name="color-scheme" content="light">',
                  '<meta name="color-scheme" content="dark">')
    s = re.sub(r'<link rel="preload" href="/fonts/(almarai|ibm-plex|alexandria)[^"]*"[^>]*>\n?', '', s)
    if 'rel="preload" href="/fonts/alexandria-arabic.woff2"' not in s:
        s = s.replace('<meta name="theme-color" content="#050b14">',
                      PRELOADS + '<meta name="theme-color" content="#050b14">', 1)
    if 'document.documentElement.classList.add("js")' not in s:
        s = s.replace("</head>",
                      '<script>document.documentElement.classList.add("js");'
                      'window.__mtFallback=setTimeout(function(){document.documentElement.classList.add("reveal-all")},2600);'
                      '</script>\n</head>', 1)
    seen = set()
    lines = []
    for line in s.split("\n"):
        m = re.search(r'rel="preload" href="(/fonts/[^"]+)"', line)
        if m:
            if m.group(1) in seen:
                continue
            seen.add(m.group(1))
        lines.append(line)
    return "\n".join(lines)


def add_ads(s, mode=None):
    """Place one ad placeholder, only where the page has room for it."""
    if 'class="ad-slot' not in s and mode:
        if mode == "in_prose":
            i = s.find('<div class="prose"')
            if i > 0:
                head, tail = s[:i], s[i:]
                cut = 0
                for _ in range(3):
                    j = tail.find("</p>", cut)
                    if j < 0:
                        break
                    cut = j + 4
                if cut:
                    tail = tail[:cut] + "\n      " + slot("inarticle") + tail[cut:]
                    s = head + tail
        elif mode == "after_hero":
            pat = "  </section>\n\n  <section class=\"section\">"
            if pat in s:
                s = s.replace(pat, "  </section>\n\n  <div class=\"wrap\">" + slot("leaderboard") +
                              "</div>\n\n  <section class=\"section\">", 1)
        elif mode == "before_section":
            pat = '<section class="section">'
            if pat in s:
                s = s.replace(pat, '<div class="wrap">' + slot("leaderboard") + '</div>\n  ' + pat, 1)
    if 'class="ad-slot' in s and "/ads.js" not in s:
        s = s.replace("</body>", ADS_SCRIPTS + "</body>", 1)
    return s


# --------------------------------------------------------------------------- #
# the shell, applied to every page
# --------------------------------------------------------------------------- #
COMPANY_SKIN = """
<!-- company-skin -->
<link rel="stylesheet" href="/styles.css">
<style>
/* the company screen keeps its own layout and its own data; these are the
   site's colours and type on top of it, so the page belongs to the site
   instead of sitting next to it. */
:root{--card:rgba(255,255,255,.055);--accent-2:#2f7fe0;--accent-wash:rgba(77,155,255,.10);--ok:#4ddb9a}
body{font-family:var(--body);font-size:var(--fs-base);padding:0 0 var(--s-5)}
body .wrap{max-width:620px;margin-inline:auto;padding-inline:var(--gutter)}
body .asks{background:linear-gradient(180deg,rgba(77,155,255,.16),rgba(77,155,255,.06));
  border:1px solid rgba(77,155,255,.30);color:var(--ink);box-shadow:none}
body .asks h2{color:#fff}
body .asks .count{background:rgba(255,255,255,.14);color:#fff}
body .ask{border-top-color:rgba(255,255,255,.10)}
body .ask-who{opacity:1;color:var(--muted)}
body .ask-why{opacity:1;color:var(--ink-soft)}
body .live{background:rgba(255,255,255,.06);color:var(--ink-soft);border-color:var(--line)}
body .st-done .pill,body .st-idle .pill{background:rgba(255,255,255,.07);color:var(--ink-soft);border-color:var(--line)}
body .st-waiting{background:rgba(77,155,255,.08);border-color:rgba(77,155,255,.35)}
body .st-waiting .pill{background:var(--accent);color:#04182e;border-color:var(--accent)}
body .st-working .pill{background:rgba(77,155,255,.16);color:#cfe4ff;border-color:rgba(77,155,255,.32)}
body .card .head{background:none;border:0;height:auto;position:static}
body .legend{color:var(--muted)}
body .legend b{color:var(--ink-soft)}
body .foot{border-top:1px solid var(--line);margin-top:var(--s-4);padding-top:var(--s-3);
  display:flex;justify-content:space-between;gap:12px;font-size:var(--fs-xs);color:var(--muted);background:none}
body .foot a{color:var(--accent);font-weight:700}
</style>
<!-- /company-skin -->
"""


def prep_company():
    """company/index.html is written by company/build.py from company/data.json.
    This runs after it: the page keeps its own markup and data, and gets the
    site's stylesheet, colours and fonts, then the shell is wrapped around it
    by the same code that wraps every other page."""
    path = os.path.join(ROOT, COMPANY)
    if not os.path.exists(path):
        return False
    s = read(COMPANY)
    before = s
    if '<main id="main"' not in s:
        s = s.replace("<main class=\"wrap\">", '<main id="main" class="wrap">', 1)
    if "<!-- company-skin -->" in s:
        s = re.sub(r'<!-- company-skin -->.*?<!-- /company-skin -->', '', s, count=1, flags=re.S)
    # the stylesheet link lives inside the block above, so it is replaced with it.
    # Older runs appended it on its own; drop every copy before adding one back,
    # so the page carries exactly one however many times this has run.
    s = s.replace('<link rel="stylesheet" href="/styles.css">\n', "")
    s = s.replace('<link rel="stylesheet" href="/styles.css">', "")
    s = s.replace("</head>", COMPANY_SKIN + "</head>", 1)
    if "/app.js" not in s:
        s = s.replace("</body>", '<script src="/app.js" defer></script>\n</body>', 1)
    if s != before:
        write(COMPANY, s)
    return True


def rewrite_shell(articles):
    """Put every page inside the one shell: rail, top bar, footer."""
    counts = {}
    for a in articles:
        if a.get("date") and a.get("category"):
            counts[a["category"]] = counts.get(a["category"], 0) + 1
    titles = {}
    for t in TOOLS:
        titles[t["slug"] + ".html"] = t["ar"]
    for a in articles:
        titles[page_name(a["id"])] = a["title"].get("ar") or a["title"].get("en") or ""
    pages = sorted(f for f in os.listdir(ROOT) if f.endswith(".html"))
    if prep_company():
        pages.append(COMPANY)
    changed = []
    for p in pages:
        s = read(p)
        before = s
        s = re.sub(r'<body>.*?<main id="main"[^>]*>',
                   lambda m: '<body>\n' + shell_open(p, counts, titles)
                   + re.search(r'<main id="main"[^>]*>', m.group(0)).group(0),
                   s, count=1, flags=re.S)
        if "</main>" in s:
            cut = s.index("</main>") + len("</main>")
            head, tail = s[:cut], s[cut:]
            # drop whatever the previous pass left behind (old footer, the
            # shell's closing divs) but keep the page's own scripts
            tail = re.sub(r'^\s*<footer class="foot">.*?</footer>\s*(?:</div>\s*</div>\s*)*',
                          '', tail, count=1, flags=re.S)
            s = (head + "\n" + footer_html(articles) + "\n</div>\n</div>\n" + tail)
        s = fix_head(s)
        if "/site-config.js" not in s:
            s = s.replace("</body>", ADS_SCRIPTS + "</body>", 1)
        if s != before:
            write(p, s)
            changed.append(p)
    return changed


# --------------------------------------------------------------------------- #
# tools index
# --------------------------------------------------------------------------- #
def build_tools_index():
    blocks = []
    for cid, ar, en in CATS:
        rows = [t for t in TOOLS if t["cat"] == cid]
        if not rows:
            continue
        items = "".join(
            '<a class="row reveal" href="%s"><span class="row-idx" aria-hidden="true">%02d</span>'
            '<span class="row-main"><span class="row-title"><span data-l="ar">%s</span>'
            '<span data-l="en">%s</span></span><span class="row-desc"><span data-l="ar">%s</span>'
            '<span data-l="en">%s</span></span></span><span class="row-go" aria-hidden="true">←</span></a>'
            % (tool_href(t), i + 1, t["ar"], t["en"], t["d_ar"], t["d_en"])
            for i, t in enumerate(rows))
        blocks.append(
            '      <div class="sec-head" id="%s" style="margin-top:44px">\n'
            '        <p class="sec-label"><span data-l="ar">%s</span><span data-l="en">%s</span></p>\n'
            '      </div>\n      <div class="rows">%s</div>\n' % (cid, ar, en, items))
    body = "".join(blocks)
    s = read("tools.html")
    pat = r'(<section class="section">\s*<div class="wrap">).*?(      <div class="prose")'
    if not re.search(pat, s, re.S):
        raise SystemExit("tools index: could not find the section body")
    new = re.sub(pat, lambda m: m.group(1) + "\n" + body + m.group(2), s, count=1, flags=re.S)
    write("tools.html", new)
    return len(TOOLS)


# --------------------------------------------------------------------------- #
# tool pages
# --------------------------------------------------------------------------- #
TOOL_BODIES = {}

TOOL_BODIES["tools-savings"] = {
    "fields": """
          <div class="field"><label for="start"><span data-l="ar">المبلغ اللي معاك دلوقتي</span><span data-l="en">Starting amount</span></label><input id="start" type="number" inputmode="decimal" value="0"></div>
          <div class="field"><label for="month"><span data-l="ar">اللي بتحوشه كل شهر</span><span data-l="en">Saved each month</span></label><input id="month" type="number" inputmode="decimal" value="2000"></div>
          <div class="field"><label for="rate"><span data-l="ar">الفايدة السنوية ٪</span><span data-l="en">Annual rate %</span></label><input id="rate" type="number" inputmode="decimal" value="18"></div>
          <div class="field"><label for="yrs"><span data-l="ar">عدد السنين</span><span data-l="en">Years</span></label><input id="yrs" type="number" inputmode="numeric" value="5"></div>""",
    "out": '<span data-l="ar">هيبقى معاك</span><span data-l="en">You will have</span> <strong id="fv">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="paid">0</b><span data-l="ar">إجمالي اللي حوشته</span><span data-l="en">total saved</span></div>\n'
           '            <div class="stat"><b id="gain">0</b><span data-l="ar">الفايدة</span><span data-l="en">interest</span></div>\n'
           '          </div>',
    "note_ar": "الحساب بيفترض إن الفايدة بتتحسب كل شهر على الرصيد، وإن السعر ثابت طول المدة. لو البنك بيحسبها سنوي أو بيغيّر السعر، الرقم بيختلف.",
    "note_en": "This assumes the rate is credited monthly on the balance and stays fixed for the whole period. A bank that credits yearly or changes the rate will land somewhere else.",
    "prose_ar": "الفايدة المركبة بتشتغل على الفايدة نفسها: كل شهر الفايدة بتتضاف للرصيد، والشهر اللي بعده بتحسب على الرصيد الجديد. عشان كده الفرق بين ١٨٪ بفايدة بسيطة و١٨٪ بفايدة مركبة بيكبر كل سنة، والفلوس اللي بتحوشها بانتظام بتفرق أكتر من مبلغ كبير مرة واحدة.",
    "prose_en": "Compound interest earns interest on the interest: each month's gain is added to the balance and the next month is charged on the bigger number. That is why the gap between simple and compound growth widens every year, and why a regular monthly amount beats one big lump sum.",
    "js": """
function n(id){return parseFloat(document.getElementById(id).value)||0;}
function f(x){return x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function run(){
  var P=n("start"), M=n("month"), r=n("rate")/100/12, yrs=n("yrs");
  var months=Math.max(0, Math.round(yrs*12));
  var fv, paid = P + M*months;
  if(r>0){ var g=Math.pow(1+r,months); fv = P*g + M*(g-1)/r; }
  else { fv = paid; }
  document.getElementById("fv").textContent = fv? f(fv) : "—";
  document.getElementById("paid").textContent = f(paid);
  document.getElementById("gain").textContent = f(Math.max(0, fv-paid));
}
["start","month","rate","yrs"].forEach(function(id){document.getElementById(id).addEventListener("input",run);});
run();
""",
}

TOOL_BODIES["tools-bill"] = {
    "fields": """
          <div class="field"><label for="total"><span data-l="ar">إجمالي الفاتورة</span><span data-l="en">Bill total</span></label><input id="total" type="number" inputmode="decimal" value="600"></div>
          <div class="field"><label for="svc"><span data-l="ar">الخدمة أو البقشيش ٪</span><span data-l="en">Service or tip %</span></label><input id="svc" type="number" inputmode="decimal" value="12"></div>
          <div class="field"><label for="ppl"><span data-l="ar">عدد الأشخاص</span><span data-l="en">People</span></label><input id="ppl" type="number" inputmode="numeric" value="4"></div>""",
    "out": '<span data-l="ar">نصيب كل واحد</span><span data-l="en">Each person pays</span> <strong id="each">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="withsvc">0</b><span data-l="ar">الإجمالي بالخدمة</span><span data-l="en">total with service</span></div>\n'
           '            <div class="stat"><b id="svcval">0</b><span data-l="ar">قيمة الخدمة</span><span data-l="en">service amount</span></div>\n'
           '          </div>',
    "note_ar": "لو الفاتورة أصلًا فيها خدمة أو ضريبة مضافة، اكتب المبلغ قبلهم في الخانة الأولى وسيب نسبة الخدمة صفر.",
    "note_en": "If the bill already includes service or tax, put the pre-service amount in the first field and set the service rate to zero.",
    "prose_ar": "أسهل طريقة إنك متخسرش فلوس في فاتورة مشتركة إنك تحسب الخدمة على الإجمالي الأول، وبعدين تقسم على عدد الأشخاص، مش إنك تقسم وبعدين تضيف الخدمة. الفرق بيبان أكتر لما العدد كبير والخدمة عالية.",
    "prose_en": "The way to avoid losing money on a shared bill is to add the service to the total first and divide after, not the other way round. The difference grows with the number of people and the service rate.",
    "js": """
function n(id){return parseFloat(document.getElementById(id).value)||0;}
function f(x){return x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function run(){
  var t=n("total"), s=n("svc")/100, p=Math.round(n("ppl"));
  var svc=t*s, tot=t+svc;
  document.getElementById("svcval").textContent=f(svc);
  document.getElementById("withsvc").textContent=f(tot);
  document.getElementById("each").textContent = (p>0 && tot>0)? f(tot/p) : "—";
}
["total","svc","ppl"].forEach(function(id){document.getElementById(id).addEventListener("input",run);});
run();
""",
}

TOOL_BODIES["tools-digits"] = {
    "fields": """
          <div class="field"><label for="dir"><span data-l="ar">الاتجاه</span><span data-l="en">Direction</span></label><select id="dir"><option value="a2l">عربي ← إنجليزي</option><option value="l2a">إنجليزي ← عربي</option></select></div>""",
    "out": '<span data-l="ar">الناتج</span><span data-l="en">Result</span>\n'
           '          <textarea id="out" rows="6" readonly style="width:100%;margin-top:10px;font:inherit;padding:12px;border:1px solid var(--line-strong);border-radius:6px;background:var(--bg-soft);color:var(--ink)"></textarea>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="n1">0</b><span data-l="ar">أرقام اتحولت</span><span data-l="en">digits converted</span></div>\n'
           '            <div class="stat"><b id="n2">0</b><span data-l="ar">حروف زي ما هي</span><span data-l="en">characters untouched</span></div>\n'
           '          </div>',
    "extra_field": '<div class="field"><label for="src"><span data-l="ar">النص</span><span data-l="en">Text</span></label><textarea id="src" rows="6" style="width:100%;font:inherit;padding:12px;border:1px solid var(--line-strong);border-radius:6px;background:#fff;color:var(--ink)">١٢٣٤٥ — ٦٧٨٩٠</textarea></div>',
    "note_ar": "التحويل بيشتغل على الأرقام بس: ٠١٢٣٤٥٦٧٨٩ بتتحول لـ 0123456789، والفاصلة العربية ٫ بتتحول لنقطة. أي حرف تاني بيفضل زي ما هو.",
    "note_en": "Only the digits change: ٠١٢٣٤٥٦٧٨٩ become 0123456789, and the Arabic decimal separator becomes a dot. Every other character is left alone.",
    "prose_ar": "أرقام كتير بتيجي من الواتساب أو من برامج المحاسبة بالأرقام العربية، والموقع أو الإكسل مش بيفهمها. بدل ما تصلّح رقم رقم، الزق النص كله هنا واخده جاهز.",
    "prose_en": "Numbers pasted from WhatsApp or an Arabic accounting program often arrive in Arabic-Indic digits, which forms and spreadsheets do not read. Paste the whole text here instead of fixing it digit by digit.",
    "js": """
var A="٠١٢٣٤٥٦٧٨٩", L="0123456789";
function run(){
  var s=document.getElementById("src").value, dir=document.getElementById("dir").value;
  var out="", n=0, keep=0;
  for(var i=0;i<s.length;i++){
    var c=s.charAt(i), j;
    if(dir==="a2l"){ j=A.indexOf(c); if(j>=0){ out+=L.charAt(j); n++; continue; } if(c==="٫"){ out+="."; n++; continue; } }
    else { j=L.indexOf(c); if(j>=0){ out+=A.charAt(j); n++; continue; } if(c==="."){ out+="٫"; n++; continue; } }
    out+=c; keep++;
  }
  document.getElementById("out").value=out;
  document.getElementById("out").dir = dir==="a2l" ? "ltr" : "rtl";
  document.getElementById("n1").textContent=n.toLocaleString("en-US");
  document.getElementById("n2").textContent=keep.toLocaleString("en-US");
}
["src","dir"].forEach(function(id){document.getElementById(id).addEventListener("input",run);});
document.getElementById("dir").addEventListener("change",run);
run();
""",
}

TOOL_BODIES["tools-fuel"] = {
    "fields": """
          <div class="field"><label for="dist"><span data-l="ar">المسافة في الاتجاه الواحد (كم)</span><span data-l="en">Distance one way (km)</span></label><input id="dist" type="number" inputmode="decimal" value="18"></div>
          <div class="field"><label for="trips"><span data-l="ar">مشاوير في الشهر</span><span data-l="en">Trips per month</span></label><input id="trips" type="number" inputmode="numeric" value="22"></div>
          <div class="field"><label for="cons"><span data-l="ar">استهلاك العربية (لتر لكل ١٠٠ كم)</span><span data-l="en">Consumption (L per 100 km)</span></label><input id="cons" type="number" inputmode="decimal" value="7.5"></div>
          <div class="field"><label for="price"><span data-l="ar">سعر اللتر</span><span data-l="en">Price per litre</span></label><input id="price" type="number" inputmode="decimal" value="17.75"></div>""",
    "out": '<span data-l="ar">تكلفة الشهر</span><span data-l="en">Cost per month</span> <strong id="mon">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="trip">0</b><span data-l="ar">تكلفة المشوار رايح جاي</span><span data-l="en">cost per round trip</span></div>\n'
           '            <div class="stat"><b id="km">0</b><span data-l="ar">تكلفة الكيلومتر</span><span data-l="en">cost per km</span></div>\n'
           '          </div>',
    "note_ar": "الحساب بيفترض إن المشوار رايح جاي بنفس المسافة، وإن الاستهلاك ثابت في الزحمة والطريق المفتوح. سعر اللتر اللي بتكتبه هو اللي بيمشي، مش سعر من عندنا.",
    "note_en": "This assumes the trip is the same distance both ways and that consumption is the same in traffic and on the open road. The litre price you type is the one used; we do not carry a price of our own.",
    "prose_ar": "معظم الناس بتحسب البنزين بالتفويلة، والتفويلة مش بتقولك المشوار بيكلف كام. لما تحسب تكلفة الكيلومتر، بتعرف على طول هل المشوار اليومي يستاهل، وتقدر تقارن بين عربية واستهلاكها وعربية تانية بنفس الطريق.",
    "prose_en": "Most people count fuel by the tank, and a tank does not tell you what a trip costs. Cost per kilometre does, and it lets you compare two cars on the same road.",
    "js": """
function n(id){return parseFloat(document.getElementById(id).value)||0;}
function f(x,d){d=d===undefined?2:d;return (Math.round(x*Math.pow(10,d))/Math.pow(10,d)).toLocaleString("en-US",{maximumFractionDigits:d});}
function run(){
  var d=n("dist"), trips=n("trips"), cons=n("cons"), price=n("price");
  var perKm = cons/100*price;
  var trip = perKm*d*2;
  var mon = trip*trips;
  document.getElementById("mon").textContent = mon? f(mon) : "—";
  document.getElementById("trip").textContent = f(trip);
  document.getElementById("km").textContent = f(perKm,2);
}
["dist","trips","cons","price"].forEach(function(id){document.getElementById(id).addEventListener("input",run);});
run();
""",
}

TOOL_BODIES["tools-bmi"] = {
    "fields": """
          <div class="field"><label for="w"><span data-l="ar">الوزن (كجم)</span><span data-l="en">Weight (kg)</span></label><input id="w" type="number" inputmode="decimal" value="80"></div>
          <div class="field"><label for="h"><span data-l="ar">الطول (سم)</span><span data-l="en">Height (cm)</span></label><input id="h" type="number" inputmode="decimal" value="175"></div>""",
    "out": '<span data-l="ar">كتلة الجسم</span><span data-l="en">Body mass index</span> <strong id="bmi">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="band">—</b><span data-l="ar">التصنيف</span><span data-l="en">band</span></div>\n'
           '            <div class="stat"><b id="range">—</b><span data-l="ar">الوزن الصحي لطولك</span><span data-l="en">healthy weight for your height</span></div>\n'
           '          </div>',
    "note_ar": "كتلة الجسم مقياس تقريبي، ومش بتفرق بين العضل والدهون، ومش بتصلح للأطفال ولا للحوامل ولا للي بيلعبوا حديد. الرقم اللي بيحسبه الدكتور هو اللي يمشي.",
    "note_en": "BMI is a rough measure: it does not separate muscle from fat, and it is not meant for children, pregnancy or people who train with weights. Your doctor's measurement is the one that counts.",
    "prose_ar": "المعادلة بسيطة: الوزن بالكيلو مقسوم على مربع الطول بالمتر. المدى الصحي العالمي من ١٨٫٥ لـ ٢٤٫٩، والمدى اللي بنحسبه ليك بيقولك الوزن اللي يخليك جوه الحدود دي بنفس طولك.",
    "prose_en": "The formula is weight in kilograms divided by height in metres squared. The usual healthy band runs from 18.5 to 24.9, and the range shown is the weight that keeps you inside it at your height.",
    "js": """
function n(id){return parseFloat(document.getElementById(id).value)||0;}
var AR=["نقص وزن","وزن طبيعي","زيادة وزن","سمنة"];
var EN=["underweight","healthy weight","overweight","obese"];
function run(){
  var w=n("w"), h=n("h")/100;
  var el=document.getElementById("bmi"), band=document.getElementById("band"), rg=document.getElementById("range");
  if(!w||!h){ el.textContent="—"; band.textContent="—"; rg.textContent="—"; return; }
  var b=w/(h*h);
  var ar=document.documentElement.lang!=="en";
  el.textContent=(Math.round(b*10)/10).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1});
  var i = b<18.5?0 : b<25?1 : b<30?2 : 3;
  band.textContent = ar? AR[i] : EN[i];
  var lo=18.5*h*h, hi=24.9*h*h;
  rg.textContent=(Math.round(lo)).toLocaleString("en-US")+" - "+(Math.round(hi)).toLocaleString("en-US")+" "+(ar?"كجم":"kg");
}
["w","h"].forEach(function(id){document.getElementById(id).addEventListener("input",run);});
document.addEventListener("click",function(e){ if(e.target.closest(".lang-btn")) setTimeout(run,60); });
run();
""",
}


def head_for(t):
    title_ar = t["ar"] + " — TANTAWE"
    title_en = t["en"] + " — TANTAWE"
    url = SITE + "/" + t["slug"] + ".html"
    ld = {"@context": "https://schema.org", "@type": "WebApplication",
          "name": title_ar, "url": url, "description": t["d_ar"],
          "inLanguage": ["ar", "en"], "applicationCategory": "UtilitiesApplication",
          "operatingSystem": "Any browser", "isAccessibleForFree": True,
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EGP"},
          "author": {"@type": "Person", "name": "Mohamed Tantawe"}}
    return """<!DOCTYPE html>
<html lang="ar" dir="rtl" data-title-ar="{ta}" data-title-en="{te}" data-desc-ar="{da}" data-desc-en="{de}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{ta}</title>
<meta name="description" content="{da}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="ar" href="{url}">
<link rel="alternate" hreflang="en" href="{url}?lang=en">
<link rel="alternate" hreflang="x-default" href="{url}">
<meta name="author" content="Mohamed Tantawe">
{preload}<meta name="theme-color" content="#050b14">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TANTAWE">
<meta property="og:title" content="{ta}">
<meta property="og:description" content="{da}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{site}/og/site.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{ta}">
<meta name="twitter:description" content="{da}">
<meta name="twitter:image" content="{site}/og/site.png">
<script type="application/ld+json">{ld}</script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/fonts.css">
<link rel="stylesheet" href="/styles.css">
<script>document.documentElement.classList.add("js");window.__mtFallback=setTimeout(function(){{document.documentElement.classList.add("reveal-all")}},2600);</script>
<noscript><style>.reveal{{opacity:1 !important;transform:none !important}}</style></noscript>
</head>
""".format(ta=title_ar, te=title_en, da=t["d_ar"], de=t["d_en"], url=url,
           site=SITE, preload=PRELOADS, ld=json.dumps(ld, ensure_ascii=False))


def build_tool_pages():
    made = []
    for t in NEW_TOOLS:
        b = TOOL_BODIES[t["slug"]]
        main = ('<main id="main">\n'
                '  <div class="page-head">\n    <div class="wrap">\n'
                '      <p class="eyebrow"><span class="dot" aria-hidden="true"></span>'
                '<span data-l="ar">أدوات</span><span data-l="en">Tools</span></p>\n'
                '      <h1 class="page-title"><span data-l="ar">%s</span><span data-l="en">%s</span></h1>\n'
                '      <p class="page-sub"><span data-l="ar">%s</span><span data-l="en">%s</span></p>\n'
                '    </div>\n  </div>\n'
                '  <section class="section">\n    <div class="wrap">\n'
                '      <div class="tool reveal">\n        <div class="tool-grid">%s\n        </div>\n'
                '        <div class="tool-out">%s\n        </div>\n'
                '        <p class="page-sub" style="margin-top:16px"><span data-l="ar">%s</span>'
                '<span data-l="en">%s</span></p>\n      </div>\n'
                '      <div class="wrap">%s</div>\n'
                '      <div class="prose" style="margin-top:34px">\n'
                '        <p><span data-l="ar">%s</span><span data-l="en">%s</span></p>\n'
                '      </div>\n    </div>\n  </section>\n</main>\n'
                % (t["ar"], t["en"], t["d_ar"], t["d_en"], b["fields"], b["out"],
                   b["note_ar"], b["note_en"], slot("inarticle"),
                   b["prose_ar"], b["prose_en"]))
        if b.get("extra_field"):
            main = main.replace('</div>\n        <div class="tool-out">',
                                b["extra_field"] + '\n        </div>\n        <div class="tool-out">', 1)
        page = (head_for(t) + "<body>\n" + main + "\n" + footer_html(load_articles()) +
                '<script src="/app.js" defer></script>\n' + ADS_SCRIPTS +
                "<script>" + b["js"] + "</script>\n</body>\n</html>\n")
        write(t["slug"] + ".html", page)
        made.append(t["slug"] + ".html")
    return made


def load_articles():
    data = json.load(io.open(os.path.join(ROOT, "data", "articles.json"), encoding="utf-8"))
    return sorted([a for a in data["articles"] if a.get("date")],
                  key=lambda a: a["date"], reverse=True)


def build_sitemap(articles):
    import datetime
    today = datetime.date.today().isoformat()
    urls = [("/", today, "1.0"), ("/games.html", today, "0.9"), ("/software.html", today, "0.8"),
            ("/articles.html", today, "0.8"), ("/tools.html", today, "0.9"),
            ("/about.html", today, "0.6")]
    for extra in ("/games/candy/", "/games/football/", "/shebin-game/", "/tantawe-erp/", "/felfel.html"):
        urls.append((extra, today, "0.7"))
    for t in TOOLS:
        urls.append((tool_href(t), today, "0.6"))
    urls += [("/" + page_name(a["id"]), a["date"], "0.7") for a in articles]
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for path, lastmod, prio in urls:
        out.append("  <url><loc>" + SITE + path + "</loc><lastmod>" + lastmod +
                   "</lastmod><priority>" + prio + "</priority></url>")
    out.append("</urlset>")
    write("sitemap.xml", "\n".join(out) + "\n")
    return len(urls)


def main():
    articles = load_articles()
    made = build_tool_pages()
    n = build_tools_index()
    changed = rewrite_shell(articles)
    total = build_sitemap(articles)
    print("tool pages written:", len(made), made)
    print("tools in the index:", n)
    print("pages rewritten:", len(changed))
    print("sitemap urls:", total)


if __name__ == "__main__":
    main()
