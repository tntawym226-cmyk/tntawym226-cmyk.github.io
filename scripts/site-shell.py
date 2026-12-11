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
SITE = "https://tntawym226-cmyk.github.io"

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
def nav_html(counts=None):
    counts = counts or {}
    cats = "".join(
        '<a href="/tools.html#%s"><span data-l="ar">%s</span><span data-l="en">%s</span></a>'
        % (cid, ar, en) for cid, ar, en in CATS)
    tools_panel = ('<div class="nav-panel"><a href="/tools.html">'
                   '<span data-l="ar">كل الأدوات</span><span data-l="en">All tools</span></a>'
                   + cats + '</div>')
    labels = [("news", "أخبار", "News"), ("sport", "رياضة", "Sport"), ("world", "عالمي", "World")]
    art_links = "".join(
        '<a href="/articles.html?cat=%s"><span data-l="ar">%s (%d)</span>'
        '<span data-l="en">%s (%d)</span></a>' % (c, ar, counts.get(c, 0), en, counts.get(c, 0))
        for c, ar, en in labels)
    art_panel = ('<div class="nav-panel"><a href="/articles.html">'
                 '<span data-l="ar">كل المقالات</span><span data-l="en">All articles</span></a>'
                 + art_links + '</div>')
    return ('<nav class="nav" id="site-nav" aria-label="التنقل / Sections">'
            '<a href="/index.html"><span data-l="ar">الرئيسية</span><span data-l="en">Home</span></a>'
            '<a href="/company/"><span data-l="ar">الشركة</span><span data-l="en">Company</span></a>'
            '<div class="nav-group"><a href="/games.html"><span data-l="ar">الألعاب</span><span data-l="en">Games</span></a>'
            '<span class="nav-caret" aria-hidden="true"></span><div class="nav-panel">'
            '<a href="/games.html"><span data-l="ar">كل الألعاب</span><span data-l="en">All games</span></a>'
            '<a href="/games/football/"><span data-l="ar">الدوري المصري</span><span data-l="en">Egyptian League</span></a>'
            '<a href="/games/candy/"><span data-l="ar">حلوى</span><span data-l="en">Sugarfall</span></a>'
            '<a href="https://tntawym226-cmyk.github.io/shebin-game/" target="_blank" rel="noopener">'
            '<span data-l="ar">سواقة شبين الكوم</span><span data-l="en">Shebin Drive</span></a></div></div>'
            '<div class="nav-group"><a href="/tools.html"><span data-l="ar">أدوات</span><span data-l="en">Tools</span></a>'
            '<span class="nav-caret" aria-hidden="true"></span>' + tools_panel + '</div>'
            '<div class="nav-group"><a href="/articles.html"><span data-l="ar">المقالات</span><span data-l="en">Articles</span></a>'
            '<span class="nav-caret" aria-hidden="true"></span>' + art_panel + '</div>'
            '<a href="/downloads.html"><span data-l="ar">تحميل</span><span data-l="en">Download</span></a>'
            '<a href="/about.html"><span data-l="ar">عني</span><span data-l="en">About</span></a>'
            '<a href="/contact.html"><span data-l="ar">تواصل</span><span data-l="en">Contact</span></a>'
            '</nav>')


def footer_html(articles):
    site_col = ('<div class="foot-col"><h4><span data-l="ar">الموقع</span><span data-l="en">Site</span></h4>'
                '<a href="/index.html"><span data-l="ar">الرئيسية</span><span data-l="en">Home</span></a>'
                '<a href="/games.html"><span data-l="ar">الألعاب</span><span data-l="en">Games</span></a>'
                '<a href="/software.html"><span data-l="ar">البرامج</span><span data-l="en">Software</span></a>'
                '<a href="/tools.html"><span data-l="ar">أدوات</span><span data-l="en">Tools</span></a>'
                '<a href="/articles.html"><span data-l="ar">المقالات</span><span data-l="en">Articles</span></a>'
                '<a href="/downloads.html"><span data-l="ar">تحميل</span><span data-l="en">Download</span></a>'
                '<a href="/about.html"><span data-l="ar">عني</span><span data-l="en">About</span></a>'
                '<a href="/contact.html"><span data-l="ar">تواصل</span><span data-l="en">Contact</span></a></div>')
    tools_col = ('<div class="foot-col"><h4><span data-l="ar">الأدوات</span><span data-l="en">Tools</span></h4>'
                 + "".join('<a href="%s"><span data-l="ar">%s</span><span data-l="en">%s</span></a>'
                           % (tool_href(t), t["ar"], t["en"]) for t in TOOLS) + '</div>')
    games_col = ('<div class="foot-col"><h4><span data-l="ar">الألعاب والتحميل</span><span data-l="en">Games &amp; apps</span></h4>'
                 '<a href="/games/football/"><span data-l="ar">الدوري المصري</span><span data-l="en">Egyptian League</span></a>'
                 '<a href="/games/candy/"><span data-l="ar">حلوى</span><span data-l="en">Sugarfall</span></a>'
                 '<a href="https://tntawym226-cmyk.github.io/shebin-game/"><span data-l="ar">سواقة شبين الكوم</span><span data-l="en">Shebin Drive</span></a>'
                 '<a href="/downloads.html"><span data-l="ar">كل التطبيقات</span><span data-l="en">All apps</span></a>'
                 '<a href="/downloads/shebin-game.apk"><span data-l="ar">سواقة شبين — APK</span><span data-l="en">Shebin Drive — APK</span></a>'
                 '<a href="/downloads/el-dawry.apk"><span data-l="ar">الدوري — APK</span><span data-l="en">League — APK</span></a></div>')
    latest = articles[:9]
    art_col = ('<div class="foot-col"><h4><span data-l="ar">أحدث المقالات</span><span data-l="en">Latest articles</span></h4>'
               + "".join('<a href="/%s"><span data-l="ar">%s</span><span data-l="en">%s</span></a>'
                         % (page_name(a["id"]), a["title"].get("ar", ""), a["title"].get("en", "")) for a in latest)
               + '<a class="foot-more" href="/articles.html"><span data-l="ar">كل المقالات (%d)</span>'
                 '<span data-l="en">All %d articles</span></a></div>' % (len(articles), len(articles)))
    return ('<footer class="foot"><div class="wrap"><div class="foot-sitemap">'
            + site_col + tools_col + games_col + art_col +
            '</div><div class="foot-inner"><span class="foot-name">TANTAWE · '
            '<span data-l="ar">محمد طنطاوي</span><span data-l="en">Mohamed Tantawe</span> · '
            '<span data-year>2026</span></span>'
            '<span class="foot-note"><span data-l="ar">الموقع ده من غير تتبع ولا إعلانات.</span>'
            '<span data-l="en">No trackers, no ads.</span></span>'
            '<span class="foot-links"><a href="https://github.com/tntawym226-cmyk" target="_blank" rel="noopener noreferrer">GitHub</a>'
            '<a href="https://www.youtube.com/@ComedyToonsEG" target="_blank" rel="noopener noreferrer">YouTube</a></span>'
            '</div></div></footer>')


def page_name(ident):
    """Same rule as scripts/build.py, so footer links match the generated files."""
    out = re.sub(r"[^\w\-]+", "-", str(ident)).strip("-")
    return "article-" + (out or "item") + ".html"


NAV_CURRENT = {
    "index.html": "/index.html",
    "tools.html": "/tools.html",
    "articles.html": "/articles.html",
    "article.html": "/articles.html",
    "games.html": "/games.html",
    "software.html": "/software.html",
    "downloads.html": "/downloads.html",
    "about.html": "/about.html",
    "contact.html": "/contact.html",
}


def nav_for(page, counts=None):
    """The nav with aria-current on the section this page belongs to."""
    nav = nav_html(counts)
    if page.startswith("tools-"):
        cur = "/tools.html"
    elif page.startswith("article-"):
        cur = "/articles.html"
    else:
        cur = NAV_CURRENT.get(page)
    if cur:
        nav = nav.replace('<a href="%s">' % cur, '<a href="%s" aria-current="page">' % cur, 1)
    return nav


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


PRELOADS = ('<link rel="preload" href="/fonts/almarai-700-arabic.woff2" as="font" type="font/woff2" crossorigin>\n'
            '<link rel="preload" href="/fonts/ibm-plex-sans-arabic-400-arabic.woff2" as="font" type="font/woff2" crossorigin>\n')

ADS_SCRIPTS = '<script src="/site-config.js"></script>\n<script src="/ads.js" defer></script>\n'


def fix_head(s):
    """Light theme meta, and font preloads that point at files that exist."""
    s = s.replace('<meta name="theme-color" content="#0A0A0B">',
                  '<meta name="theme-color" content="#FAF8F3">')
    s = s.replace('<meta name="color-scheme" content="dark">',
                  '<meta name="color-scheme" content="light">')
    # drop the dead Alexandria preload (the font is gone; it 404'd on every page)
    s = re.sub(r'<link rel="preload" href="/fonts/alexandria[^"]*"[^>]*>\n?', '', s)
    if 'rel="preload" href="/fonts/almarai-700-arabic.woff2"' not in s:
        s = s.replace('<meta name="theme-color" content="#FAF8F3">',
                      PRELOADS + '<meta name="theme-color" content="#FAF8F3">', 1)
    # one preload per font file, never two of the same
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
def rewrite_shell(articles):
    counts = {}
    for a in articles:
        if a.get("date") and a.get("category"):
            counts[a["category"]] = counts.get(a["category"], 0) + 1
    foot = footer_html(articles)
    pages = sorted(f for f in os.listdir(ROOT) if f.endswith(".html"))
    changed = []
    for p in pages:
        s = read(p)
        before = s
        nav = nav_for(p, counts)
        s = re.sub(r'<nav class="nav" id="site-nav".*?</nav>', lambda m: nav, s, count=1, flags=re.S)
        s = re.sub(r'<footer class="foot">.*?</footer>', lambda m: foot, s, count=1, flags=re.S)
        s = fix_head(s)
        if p == "index.html":
            s = add_ads(s, mode="after_hero")
        elif p in ("tools.html", "games.html", "software.html"):
            s = add_ads(s, mode="before_section")
        elif p.startswith("article-"):
            s = add_ads(s, mode="in_prose")
        elif p.startswith("tools-"):
            if 'class="ad-slot' not in s:
                if '<div class="prose"' in s:
                    s = s.replace('<div class="prose"', '<div class="wrap">' + slot("inarticle") + '</div>\n      <div class="prose"', 1)
                else:
                    # a tool page with no prose block: put it before the last
                    # section close inside <main>, so it sits under the tool
                    end = s.find("</main>")
                    cut = s.rfind("</section>", 0, end if end > 0 else len(s))
                    if cut > 0:
                        s = s[:cut] + '  <div class="wrap">' + slot("inarticle") + '</div>\n' + s[cut:]
            if "/ads.js" not in s:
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
{preload}<meta name="theme-color" content="#FAF8F3">
<meta name="color-scheme" content="light">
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
    src = read("tools-percent.html")
    header = re.search(r"<body>\n(.*?)<main id=\"main\">", src, re.S).group(1)
    header = re.sub(r'<nav class="nav" id="site-nav".*?</nav>',
                    lambda m: nav_for("tools-x", {}), header, count=1, flags=re.S)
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
        page = (head_for(t) + "<body>\n" + header + main + "\n" + footer_html(load_articles()) +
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
            ("/about.html", today, "0.6"), ("/contact.html", today, "0.5")]
    for extra in ("/games/candy/", "/games/football/", "/shebin-game/", "/tantawe-erp/"):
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
