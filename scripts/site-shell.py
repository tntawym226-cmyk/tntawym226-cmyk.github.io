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
import html
import json
import os
import re
import concurrent.futures
import io
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://tantawe.pages.dev"

# Cloudflare Web Analytics: one beacon, every page, right before </body>.
# The token is the site's own public beacon token (it ships in the page).
#
# The beacon is a third-party file on another host: fetching it in the document
# held the load event open for a whole extra connection, on every page, for a
# script that only reads numbers the page already has. It now loads after the
# load event instead, so it still records the same visit and the same timings
# but never delays the page. The metric it reports comes from the Performance
# API, not from when the beacon itself arrives.
CF_BEACON_TOKEN = "f78a8e7176c4497d8364e80ecf978dc9"
CF_BEACON = ("<!-- Cloudflare Web Analytics --><script>"
             "window.addEventListener('load',function(){"
             "var s=document.createElement('script');s.type='module';"
             "s.src='https://static.cloudflareinsights.com/beacon.min.js';"
             "s.setAttribute('data-cf-beacon','{\"token\": \"%s\"}');"
             "document.head.appendChild(s);});"
             "</script><!-- End Cloudflare Web Analytics -->\n" % CF_BEACON_TOKEN)

# The mark is one file: brand/tantawe-t.svg. Everything here reads it, so the
# header, the rail, the footer and the icon set cannot drift from each other.
BRAND_SVG = os.path.join(ROOT, "brand", "tantawe-t.svg")


def mark_svg(size, style=""):
    svg = io.open(BRAND_SVG, encoding="utf-8").read()
    inner = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1).strip()
    return ('<svg class="mark" width="%d" height="%d" viewBox="0 0 512 512" '
            'aria-hidden="true" focusable="false"%s>%s</svg>'
            % (size, size, (' style="%s"' % style) if style else "", inner))

CATS = [
    ("apps", "تطبيقات", "Apps"),
    ("money", "الفلوس والحساب", "Money and numbers"),
    ("study", "الدراسة والنصوص", "Study and text"),
    ("convert", "التحويلات", "Conversions"),
    ("photos", "الصور", "Photos"),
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
     "ar": "حاسبة القرض", "en": "Loan calculator",
     "d_ar": "إجمالي اللي هتدفعه وإجمالي الفايدة والنسبة فوق المبلغ، قبل ما توقّع أي عقد.",
     "d_en": "Total paid, total interest, and the interest share of the amount."},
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
    {"slug": "tools-gold", "cat": "money",
     "ar": "حاسبة الدهب", "en": "Gold calculator",
     "d_ar": "قيمة الدهب بأي عيار، والمصنعية، وسعر الاسترجاع، وسعر الجرام في كل عيار.",
     "d_en": "Gold value by karat, the making charge, the buy-back price and the gram price in every karat."},
    {"slug": "tools-instalment", "cat": "money",
     "ar": "كاش ولا تقسيط", "en": "Cash or instalments",
     "d_ar": "الفايدة الحقيقية اللي بتدفعها في التقسيط، مقارنة بسعر الكاش.",
     "d_en": "The real interest an instalment plan costs, next to the cash price."},
    {"slug": "tools-files", "cat": "convert", "path": "tools/files/",
     "ar": "أدوات الملفات: دمج وتقسيم وضغط PDF والصور", "en": "File tools: merge, split, compress PDFs and images",
     "d_ar": "ادمج ملفات PDF ورتّبها، قسّمها أو خد منها صفحات، اضغطها، حوّل الصور لـ PDF والعكس، وصغّر صورك. كل ده جوه المتصفح: مفيش رفع ولا حساب، وملفاتك مش بتطلع من جهازك.",
     "d_en": "Merge PDFs in the order you choose, split or extract pages, compress, turn photos into a PDF or a PDF into images, and shrink pictures. All in the browser: no upload, no account.", "new": True},
    {"slug": "tools-currency", "cat": "money",
     "ar": "محوّل العملات", "en": "Currency converter",
     "d_ar": "حوّل مبلغ لعملة تانية بسعر الصرف اللي تكتبه أنت، من غير سعر ثابت بيبقى غلط.",
     "d_en": "Convert with a rate you type in, not a stale fixed one."},
    {"slug": "tools-salary", "cat": "money",
     "ar": "حاسبة الراتب والصافي", "en": "Salary and net pay",
     "d_ar": "من الراتب الإجمالي للصافي: تأمينات الموظف، وضريبة المرتبات، وصافي السنة.",
     "d_en": "From gross salary to net: employee insurance, salary tax, and the yearly net.", "new": True},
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
     "d_ar": "عمرك بالسنين والشهور والأيام، وبالهجري على أم القرى، وفاضل لعيد ميلادك.",
     "d_en": "Your age in years, months and days, the Hijri date, and days to your birthday."},
    {"slug": "tools-hijri", "cat": "time",
     "ar": "التاريخ الهجري والميلادي", "en": "Hijri and Gregorian dates",
     "d_ar": "تحويل بين الهجري والميلادي في الاتجاهين، والتاريخ النهارده في التقويمين.",
     "d_en": "Convert between Hijri and Gregorian both ways, and see today in both calendars.", "new": True},
    {"slug": "tools-password", "cat": "time",
     "ar": "مولّد كلمة مرور", "en": "Password generator",
     "d_ar": "كلمة مرور قوية بتتولد في المتصفح ومش بتتبعت لأي مكان.",
     "d_en": "A strong password generated locally, never sent anywhere."},
    # ---- transport ---------------------------------------------------------
    {"slug": "tools-fuel", "cat": "transport",
     "ar": "حاسبة البنزين", "en": "Fuel cost",
     "d_ar": "استهلاك العربية وسعر اللتر: تكلفة المشوار والشهر، وكام قرش في الكيلومتر.",
     "d_en": "Your car's consumption and the price per litre: cost per trip, per month, per km.", "new": True},
    # ---- money -------------------------------------------------------------
    {"slug": "tools-electricity", "cat": "money",
     "ar": "حاسبة فاتورة الكهرباء", "en": "Electricity bill",
     "d_ar": "فاتورة البيت على شرائح تعريفة أبريل ٢٠٢٦: بالكيلووات أو بقراءة العدّاد، بتفصيل كل شريحة ورسم الخدمة.",
     "d_en": "A household bill on the April 2026 tariff, by kWh or meter reading, broken down slab by slab.", "new": True},
    {"slug": "tools-oldrent", "cat": "money",
     "ar": "حاسبة الإيجار القديم", "en": "Old-rent calculator",
     "d_ar": "إيجارك القديم هيزيد كام؟ زيادة الإيجار بعد قانون ١٦٤ لسنة ٢٠٢٥: ٢٠ مثل في المناطق المتميزة و١٠ في المتوسطة والاقتصادية و٥ لغير السكني، وزيادة ١٥٪ كل سنة، والعقد بينتهي إمتى.",
     "d_en": "How much will your old rent rise? The increase under law 164/2025: 20 times in prime areas, 10 in medium and economic, 5 for non-residential, 15% a year, and when the contract ends.", "new": True},
    {"slug": "tools-freelance", "cat": "money",
     "ar": "تأمين الفريلانسر",
     "en": "Freelancer insurance",
     "d_ar": "أنا فريلانسر أو بشتغل لحسابي: أدفع تأمينات كام؟ ٢١٪ من دخل اشتراك تختاره لو انت صاحب عمل أو مهنة حرة، أو ٩٪ من الحد الأدنى لو شغلك عمالة غير منتظمة — والفرق بين المسارين، وسن التقاعد ٦٥.",
     "d_en": "Working for yourself: what does social insurance cost? 21% of a contribution income you choose as a business owner or professional, or 9% of the minimum wage as irregular labour — the gap between the two, and the retirement age of 65.", "new": True},
    {"slug": "tools-pension", "cat": "money",
     "ar": "المعاش وسن التقاعد", "en": "Pension and retirement age",
     "d_ar": "معاشك الشهري من أجر التسوية وسنوات الاشتراك، وسن التقاعد، وشروط المعاش المبكر — قانون التأمينات ١٤٨ لسنة ٢٠١٩.",
     "d_en": "Your monthly pension from the settlement wage and years of contribution, the retirement age, and the early-pension conditions — Insurance Law 148/2019.", "new": True},
    {"slug": "tools-gratuity", "cat": "money",
     "ar": "مكافأة نهاية الخدمة", "en": "End-of-service pay",
     "d_ar": "لو الشغل خلص: تستحق مكافأة ولا لأ، وكام، وبنص المادة — م١٥٤ و٢٤١ و١٧٢ من قانون العمل ١٤ لسنة ٢٠٢٥.",
     "d_en": "When a job ends: is a gratuity owed, how much, and under which article — 154, 241 and 172 of the 2025 labour law.", "new": True},
    {"slug": "tools-overtime", "cat": "money",
     "ar": "حاسبة الأوفر تايم", "en": "Overtime pay",
     "d_ar": "الساعة الإضافية على قانون العمل ١٤ لسنة ٢٠٢٥: ٣٥٪ نهارًا و٧٠٪ ليلًا، والليل من الغروب للشروق، وتفصيل ساعاتك بينهم.",
     "d_en": "The extra hour under Labour Law 14/2025: 35% by day and 70% by night, with night running from sunset to sunrise.", "new": True},
    # ---- health ------------------------------------------------------------
    {"slug": "tools-bmi", "cat": "health",
     "ar": "حاسبة كتلة الجسم", "en": "BMI calculator",
     "d_ar": "كتلة الجسم والمدى الصحي لطولك، بالأرقام اللي بتتكتب في العيادة.",
     "d_en": "Body mass index and the healthy weight range for your height.", "new": True},
    {"slug": "tools-duedate", "cat": "health", "path": "tools-duedate/",
     "ar": "موعد الولادة بالهجري", "en": "Due date in Hijri and Gregorian",
     "d_ar": "من تاريخ آخر دورة: موعد الولادة المتوقع بالميلادي والهجري، وأسبوع الحمل النهارده.",
     "d_en": "From the first day of your last period: the due date in Gregorian and Hijri, and today's pregnancy week.", "new": True},
    # ---- photos ------------------------------------------------------------
    {"slug": "mahrab", "cat": "apps", "path": "mahrab/", "own_tint": True,
     "ar": "محراب — تطبيق الصلاة", "en": "Mihrab — prayer app",
     "d_ar": "مواقيت الصلاة والقبلة والشهر كله، تطبيق بيتثبّت على الموبايل ويشتغل من غير نت.",
     "d_en": "Prayer times, qibla and the whole month, installable on your phone and offline.", "new": True},
    {"slug": "tools-photo", "cat": "photos", "path": "tools/photo/",
     "ar": "صورة المستندات", "en": "Document photo",
     "d_ar": "صورة شخصية بمقاس رسمي: باسبور مصر ٤×٦، شنغن ٣٥×٤٥، أمريكا ٢×٢، و٢×٣ و٣×٤. قص وخلفية بيضا، وتنزيل صورة أو ورقة A4 جاهزة للطباعة — كله في متصفحك.",
     "d_en": "A portrait at an official size: Egypt passport 40×60, Schengen 35×45, US 2×2, and 20×30 / 30×40. Crop, white background, then a photo or a print-ready A4 sheet — all in your browser.", "new": True},
]


def _apps_from_json():
    """The shipped apps, read from data/apps.json.

    That file is the one place an app is declared: the APK builder reads it, and
    so does this shell. An app listed there but missing from TOOLS is a page
    nobody can reach — no card in the apps section of /tools, no line in
    sitemap.xml, nothing in the search index — so anything new in the file
    joins the apps section here.
    """
    try:
        with open(os.path.join(ROOT, "data", "apps.json"), encoding="utf-8") as fh:
            data = json.load(fh)
    except Exception:
        return []
    have = {t["slug"] for t in TOOLS}
    out = []
    for app in data.get("apps", []):
        slug = app.get("id")
        if not slug or slug in have:
            continue
        out.append({
            "slug": slug,
            "cat": "apps",
            "path": (app.get("dir") or slug) + "/",
            "own_tint": True,   # an app page keeps its own palette, like mahrab
            "ar": app["title"]["ar"], "en": app["title"]["en"],
            "d_ar": app["subtitle"]["ar"], "d_en": app["subtitle"]["en"],
            "new": True,
        })
        have.add(slug)
    return out


TOOLS.extend(_apps_from_json())


def _app_apks():
    """slug -> apk path, for the download line under the apps section."""
    try:
        with open(os.path.join(ROOT, "data", "apps.json"), encoding="utf-8") as fh:
            data = json.load(fh)
    except Exception:
        return {}
    return {a["id"]: a["apk"] for a in data.get("apps", []) if a.get("id") and a.get("apk")}


APP_APKS = _app_apks()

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



SHEBIN_URL = "https://tantawe.pages.dev/games/shebin/"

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
    "mahrab": ('<path d="M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5"/>'
               '<path d="M9.6 20.5v-5.6a2.4 2.4 0 0 1 4.8 0v5.6"/>'
               '<path d="M3.5 20.5h17"/>'),
    "about": '<circle cx="12" cy="8" r="3.4"/><path d="M5.2 20a6.8 6.8 0 0 1 13.6 0"/>',
    "search": '<circle cx="11" cy="11" r="6.2"/><path d="M15.6 15.6 20 20"/>',
    "books": ('<path d="M4 5.4A2 2 0 0 1 6 3.4h5.4v16.4H6a2 2 0 0 1-2-2z"/>'
              '<path d="M20 5.4a2 2 0 0 0-2-2h-5.4v16.4H18a2 2 0 0 0 2-2z"/>'),
    "privacy": ('<path d="M12 3.4 19 6v6.1c0 4.2-3 6.9-7 8.7-4-1.8-7-4.5-7-8.7V6z"/>'
                '<path d="M9.4 12.1l1.9 1.9 3.4-3.6"/>'),
    "compare": ('<path d="M12 4v16"/><path d="M6.5 8.5h11"/>'
                '<path d="M4.2 8.5 7 14.5h-5.6z"/><path d="M19.8 8.5 22.6 14.5H17z"/>'),
    "disclosure": ('<path d="M6 3.5h12v17H6z"/><path d="M9.4 8.2h5.2M9.4 12h5.2M9.4 15.8h3"/>'),
}


def ic(name):
    return ('<svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[name] + '</svg>')


SECTION = {
    "home": ("/index.html", "الرئيسية", "Home"),
    "games": ("/games.html", "الألعاب", "Games"),
    "tools": ("/tools.html", "الأدوات", "Tools"),
    "articles": ("/articles.html", "المقالات", "Articles"),
    "books": ("/books/", "الكتب", "Books"),
    "software": ("/software.html", "البرامج", "Software"),
    "mahrab": ("/mahrab/", "محراب", "Mihrab"),
    "about": ("/about.html", "عن الموقع", "About"),
    "search": ("/search.html", "بحث", "Search"),
    "compare": ("/compare.html", "مقارنات", "Comparisons"),
    "privacy": ("/privacy.html", "الخصوصية", "Privacy"),
}


def section_for(page):
    """Which section a page belongs to: one answer, used by the rail and the crumb."""
    if page == "index.html":
        return "home"
    if page == "books.html" or page.startswith("books/"):
        return "books"
    if page == "compare.html" or page.startswith("article-compare-"):
        return "compare"
    if page == "articles.html" or page.startswith("article-"):
        return "articles"
    if page == "tools.html" or page.startswith("tools-"):
        return "tools"
    if page == "games.html":
        return "games"
    if page.startswith("mahrab/"):
        return "mahrab"
    if page == "software.html":
        return "software"
    if page == "about.html":
        return "about"
    return ""


_GAMES = []


def games_catalog():
    """The games the site lists, read from data/games.json: one source for the
    games menu, the Games badge and the sitemap."""
    if not _GAMES:
        try:
            _GAMES.append(json.loads(read(os.path.join("data", "games.json")))["games"] or None)
        except Exception:
            _GAMES.append(None)
    return _GAMES[0]


def game_path(g):
    """A game's path on this site, even when the catalog stores a full URL."""
    url = g["url"]
    for host in ("https://tantawe.pages.dev", "https://tntawym226-cmyk.github.io"):
        if url.startswith(host):
            return url[len(host):] or "/"
    return url


def game_href(g):
    """A game's link: root-relative when this site serves it, absolute when it
    lives on another deployment."""
    return g["url"] if g.get("ext") else game_path(g)


def games_menu():
    """The games menu under الألعاب, built from the catalog."""
    out = []
    for g in (games_catalog() or []):
        label = g.get("nav") or g.get("subtitle") or g["title"]
        ext = ' class="nav-ext" target="_blank" rel="noopener noreferrer"' if g.get("ext") else ""
        out.append('<a href="%s"%s>%s</a>'
                   % (game_href(g), ext, _bi(label.get("ar") or g["title"]["ar"],
                                             label.get("en") or g["title"]["en"])))
    return '<div class="nav-sub">' + "".join(out) + '</div>' if out else ""


def games_badge():
    """The Games badge: the catalog's count, but only while the catalog still
    lists the same games the site shows on games.html. When the two disagree
    the catalog is behind the page, and the badge is dropped rather than
    printing a number that is wrong."""
    catalog = games_catalog()
    if not catalog:
        return None
    try:
        listed = len(re.findall(r'<h2 class="card-title"', read("games.html")))
    except Exception:
        return None
    return len(catalog) if len(catalog) == listed else None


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
    labels = [("news", "أخبار", "News"), ("sport", "رياضة", "Sport"), ("world", "عالمي", "World"), ("tools", "أدوات", "Tools")]
    art_links = "".join('<a href="/articles.html?cat=%s">%s <span class="cnt">%d</span></a>'
                        % (c, _bi(ar, en), counts.get(c, 0)) for c, ar, en in labels)
    total_articles = sum(counts.values()) if counts else 0
    software_sub = ('<div class="nav-sub">'
                    '<a href="/room/">%s</a>'
                    '<a href="/ratel/">%s</a>'
                    '<a href="/bulbul/">%s</a>'
                    '<a href="/sofra/">%s</a>'
                    '</div>' % (_bi("صمّم أوضتك", "Design your room"),
                               _bi("رَتِّل — قرآن للأطفال", "Ratel — Quran for children"),
                               _bi("بلبل", "Bulbul"),
                               _bi("سُفرة", "Sofra")))
    games_sub = games_menu()
    return ('<nav class="nav" id="site-nav" aria-label="أقسام الموقع / Sections">'
            '<p class="nav-sec">%s</p>' % _bi("الأقسام", "Sections")
            + item("/index.html", "home", "الرئيسية", "Home", "home")
            + item("/games.html", "games", "الألعاب", "Games", "games", games_badge())
            + games_sub
            + item("/tools.html", "tools", "الأدوات", "Tools", "tools", len(TOOLS))
            + '<div class="nav-sub">' + cats + '</div>'
            + item("/software.html", "software", "البرامج", "Software", "software")
            + software_sub
            + item("/mahrab/", "mahrab", "محراب", "Mihrab", "mahrab")
            + item("/articles.html", "articles", "المقالات", "Articles", "articles", total_articles or None)
            + '<div class="nav-sub">' + art_links + '</div>'
            + item("/compare.html", "compare", "مقارنات", "Comparisons", "compare")
            + '<p class="nav-sec nav-sec--discover">%s</p>' % _bi("اكتشف", "Discover")
            + item("/books/", "books", "الكتب", "Books", "books")
            + item("/search.html", "search", "بحث", "Search", "search")
            + item("/about.html", "about", "عن الموقع", "About", "about")
            + item("/privacy.html", "privacy", "الخصوصية", "Privacy", "privacy")
            + '</nav>')


LANG_TOGGLE = ('<div class="lang" role="group" aria-label="Language / اللغة">'
               '<button type="button" class="lang-btn is-on" data-lang="ar" aria-pressed="true">AR</button>'
               '<button type="button" class="lang-btn" data-lang="en" aria-pressed="false">EN</button></div>')


def rail_html(page, counts=None, titles=None):
    return ('<aside class="rail" id="rail">\n'
            '  <div class="rail-head">\n'
            '    <a class="brand" href="/index.html" aria-label="TANTAWE">' + mark_svg(28) +
            '<span class="brand-text"><span class="brand-name">TANTAWE</span></span></a>\n'
            '    <button class="rail-close" id="railClose" type="button" aria-label="اقفل القائمة / Close">&#215;</button>\n'
            '  </div>\n  ' + nav_for(page, counts, titles) + '\n'
            '  <div class="rail-foot">\n'
            '    ' + LANG_TOGGLE + '\n'
            '  </div>\n</aside>')


def crumb_html(page, titles=None):
    sec = section_for(page)
    if page == "index.html":
        return ""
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
            '    <a class="brand head-brand" href="/index.html" aria-label="TANTAWE">' + mark_svg(24) +
            '<span class="brand-name">TANTAWE</span></a>\n    ' + crumb_html(page, titles) +
            '<span class="head-sp"></span>\n'
            '    <a class="head-search" href="/search.html" aria-label="بحث / Search">'
            + ic("search") + '<span class="head-search-lb">' + _bi("بحث", "Search") + '</span></a>\n'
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
             ("/software.html", "البرامج", "Software"),
             ("/room/", "صمّم أوضتك", "Design your room"),
             ("/invoice/", "الفاتورة", "Invoice"), ("/cv/", "السيرة الذاتية", "CV"),
             ("/compare.html", "مقارنات", "Comparisons"),
             ("/search.html", "بحث", "Search"), ("/about.html", "عن الموقع", "About"),
             ("/disclosure.html", "الإفصاح", "Disclosure"),
             ("/privacy.html", "الخصوصية", "Privacy")]
    return ('<footer class="foot"><div class="wrap foot-inner">'
            '<span class="foot-name">' + mark_svg(20) + '<b>TANTAWE</b> · <span data-year>2026</span></span>'
            '<nav class="foot-links" aria-label="روابط الموقع / Site links">'
            + "".join('<a href="%s">%s</a>' % (h, _bi(ar, en)) for h, ar, en in links) +
            '</nav>'
            '</div></footer>')


def page_name(ident):
    """Same rule as scripts/build.py, so footer links match the generated files."""
    out = re.sub(r"[^\w\-]+", "-", str(ident)).strip("-")
    return "article-" + (out or "item") + ".html"


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def read(p):
    try:
        return io.open(os.path.join(ROOT, p), encoding="utf-8").read()
    except FileNotFoundError:
        raise FileNotFoundError("site-shell could not read %r (it was listed a moment ago)" % p)


def write(p, s):
    """Write the whole file or none of it.

    Several passes and several scripts write sitemap.xml in one build, and a
    reader - a check, an editor, another agent's grep - can land in the middle
    of a plain open(..., "w"). The file is written beside its destination and
    moved into place, so nobody ever sees a half a sitemap.
    """
    path = os.path.join(ROOT, p)
    d = os.path.dirname(path)
    if d:
        os.makedirs(d, exist_ok=True)
    tmp = os.path.join(d or ROOT, "." + os.path.basename(path) + ".tmp")
    io.open(tmp, "w", encoding="utf-8").write(s)
    os.replace(tmp, path)


def account_pass():
    """The account layer stays on every page the shell rewrites.

    Top-level pages only: /pos/, /center/, /clinic/, the games and /tools/files/
    keep exactly the account layer they were given, so a regen here can never
    restyle another agent's app.
    """
    done = 0
    for f in sorted(os.listdir(ROOT)):
        if not f.endswith(".html"):
            continue
        s = read(f)
        if 'http-equiv="refresh"' in s:
            continue  # a redirect stub does not need the layer
        t = add_account(s)
        if t != s:
            write(f, t)
            done += 1
    return done


# Pages whose own copy says nothing leaves the device, or that no server is
# involved, must not load the analytics beacon. The beacon sends a pageview to
# Cloudflare, so on those pages it would make the page lie.
CF_BEACON_SKIP = {
    "tools/files/index.html",   # "ملفاتك مش بتطلع من جهازك"
    "tools/photo/index.html",   # «الصورة مش بتطلع من جهازك»
    "tools-gpa.html",           # "مفيش حاجة بتتبعت لأي سيرفر"
    "invoice/index.html",       # "مفيش رفع ولا سيرفر"
    "broiler/index.html",       # برنامج العنبر: البيانات على الجهاز ومفيش سيرفر
    "hakayat/index.html",       # «تُقرأ بلا إنترنت» — التطبيق بيوعد إنه مش بيجمع حاجة
    "hadith/index.html",        # «لا يجمع شيئًا عنك» — نفس الوعد
    "genena/index.html",
}


def stamp_account_assets():
    """Keep ?v= on the account layer current on every page, even the ones the
    shell does not rewrite (account.html, the app pages). Only the version tag
    changes; nothing else in those files is touched."""
    pairs = [("account.css", _account_v("account.css")),
             ("account-config.js", _account_v("account-config.js")),
             ("account.js", _account_v("account.js"))]
    # rates.js carries the money figures every calculator reads. Its ?v= must be
    # the file's own hash, or a changed price keeps serving from a stale cache.
    rh = _asset_hash(os.path.join(ROOT, "rates.js"))
    if rh:
        pairs.append(("rates.js", rh))
    done = 0
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "build", "scripts", "node_modules")]
        for f in files:
            if not f.endswith(".html"):
                continue
            p = os.path.relpath(os.path.join(base, f), ROOT)
            s = read(p)
            t = s
            for name, h in pairs:
                t = re.sub(r'(%s\?v=)[a-f0-9]+' % re.escape(name), r'\g<1>' + h, t)
            if t != s:
                write(p, t)
                done += 1
    return done


def beacon_pass():
    """Put the Cloudflare beacon before </body> on every page. Idempotent.

    Pages in CF_BEACON_SKIP are cleaned instead: a beacon already there is
    removed, so the promise and the page agree.
    """
    done = 0
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "build", "scripts", "node_modules")]
        for f in files:
            if not f.endswith(".html"):
                continue
            p = os.path.relpath(os.path.join(base, f), ROOT)
            s = read(p)
            if p in CF_BEACON_SKIP:
                if CF_BEACON_TOKEN in s:
                    s = s.replace(CF_BEACON, "").replace("<!-- Cloudflare Web Analytics -->", "")
                    s = re.sub(r"<!-- Cloudflare Web Analytics -->.*?<!-- End Cloudflare Web Analytics -->\n?",
                               "", s, flags=re.S)
                    write(p, s)
                    done += 1
                continue
            if "</body>" not in s:
                continue
            # Replace whatever beacon an older build left (the blocking one or an
            # earlier version of this one) with the current snippet. Unchanged
            # pages are not written, so the pass stays idempotent.
            cleaned = re.sub(r"<!-- Cloudflare Web Analytics -->.*?<!-- End Cloudflare Web Analytics -->\n?",
                             "", s, flags=re.S)
            new = cleaned.replace("</body>", CF_BEACON + "</body>", 1)
            if new == s:
                continue
            write(p, new)
            done += 1
    return done


# ---------------------------------------------------------------- التحديث
# إشعار التحديث: سطر واحد في كل صفحة تطبيق، والمنطق كله في
# assets/updater.js — ملف واحد لكل الألعاب والأدوات ومحراب والبرنامج.
# صفحات الموقع نفسه بتاخده من app.js، ودي صفحات التطبيقات اللي ليها
# صفحاتها وملفاتها لوحدها.
UPDATER_TAG = '<script src="/assets/updater.js" defer></script>'
UPDATER_DIRS = ("games/", "mahrab/", "tantawe-erp/", "tools/")
UPDATER_OLD = re.compile(r'\n?<script src="/assets/updater\.js[^"]*" defer></script>')


def updater_pass():
    """Put the shared update notice on every app page. Idempotent.

    The page only carries one script tag; what it does lives in one file, so a
    change to how updates behave is one edit for every game and every app.
    """
    done = 0
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "build", "scripts", "node_modules", "books")]
        for f in files:
            if f != "index.html":
                continue
            p = os.path.relpath(os.path.join(base, f), ROOT).replace(os.sep, "/")
            if not p.startswith(UPDATER_DIRS):
                continue
            s = read(p)
            if "</body>" not in s:
                continue
            new = UPDATER_OLD.sub("", s).replace("</body>", UPDATER_TAG + "</body>", 1)
            if new != s:
                write(p, new)
                done += 1
    return done


def slot(kind):
    return ('<div class="ad-slot ad-slot--%s" data-ad="%s">'
            '<span data-l="ar">مساحة إعلان</span><span data-l="en">Ad space</span></div>'
            % (kind, kind))


def _font_preload(name):
    """Preload the same URL fonts.css asks for, stamp included, so the font is
    fetched once instead of once for the preload and once for the @font-face."""
    import hashlib
    try:
        with open(os.path.join(ROOT, "fonts", name), "rb") as f:
            stamp = "?v=" + hashlib.sha1(f.read()).hexdigest()[:8]
    except OSError:
        stamp = ""
    return ('<link rel="preload" href="/fonts/%s%s" as="font" type="font/woff2" crossorigin>\n'
            % (name, stamp))


# alexandria is declared unstamped by the game pages that use it, so its preload
# stays unstamped too; cairo is stamped by fonts.css and must match.
PRELOADS = ('<link rel="preload" href="/fonts/alexandria-arabic.woff2" as="font" type="font/woff2" crossorigin>\n'
            + _font_preload("cairo-arabic.woff2"))

ADS_SCRIPTS = '<script src="/site-config.js"></script>\n<script src="/ads.js" defer></script>\n'


def _account_v(fname):
    """The account layer's version tag: sha256 of the file, first 8 chars."""
    import hashlib
    try:
        with open(os.path.join(ROOT, fname), "rb") as f:
            return hashlib.sha256(f.read()).hexdigest()[:8]
    except OSError:
        return "1"


def add_account(s):
    """Every page carries the account layer: the styles and the two scripts."""
    if "/account.css" not in s and "</head>" in s:
        s = s.replace("</head>", '<link rel="stylesheet" href="/account.css?v=%s">\n</head>'
                      % _account_v("account.css"), 1)
    if "/account.js" not in s and "</body>" in s:
        s = s.replace("</body>", '<script src="/account-config.js?v=%s"></script>\n'
                      '<script src="/account.js?v=%s" defer></script>\n</body>'
                      % (_account_v("account-config.js"), _account_v("account.js")), 1)
    return s


def fix_head(s):
    """One dark theme, and font preloads that point at files that exist."""
    s = s.replace('<meta name="theme-color" content="#050b14">',
                  '<meta name="theme-color" content="#FBF9F4">')
    s = s.replace('<meta name="theme-color" content="#FAF8F3">',
                  '<meta name="theme-color" content="#FBF9F4">')
    s = s.replace('<meta name="theme-color" content="#0A0A0B">',
                  '<meta name="theme-color" content="#FBF9F4">')
    s = s.replace('<meta name="color-scheme" content="dark">',
                  '<meta name="color-scheme" content="light">')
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

# pages another agent owns end to end: the shell never rewrites them
SHELL_EXCLUDE = {"account.html"}

SHELL_SUBPAGES = [
    # (file, the nav entry it belongs to)
    ("tools/files/index.html", "tools.html"),
    ("room/index.html", "software.html"),
    ("tools/photo/index.html", "tools.html"),
]


# The four places a reader goes, within thumb reach, on a phone. The drawer is
# still there for everything else; this is the short path, not a second menu.
TABBAR = ('<nav class="tabbar" aria-label="\u062a\u0646\u0642\u0644 \u0633\u0631\u064a\u0639 / Quick navigation">'
          '<a class="tab-item" href="/index.html">' + ic("home") + '<span class="tab-lb">'
          + _bi("\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629", "Home") + '</span></a>'
          '<a class="tab-item" href="/articles.html">' + ic("articles") + '<span class="tab-lb">'
          + _bi("\u0627\u0644\u0645\u0642\u0627\u0644\u0627\u062a", "Articles") + '</span></a>'
          '<a class="tab-item" href="/search.html">' + ic("search") + '<span class="tab-lb">'
          + _bi("\u0627\u0644\u0628\u062d\u062b", "Search") + '</span></a>'
          '<button class="tab-item" type="button" data-open-menu>' + ic("about")
          + '<span class="tab-lb">' + _bi("\u0627\u0644\u0642\u0627\u0626\u0645\u0629", "Menu") + '</span></button>'
          '</nav>')


def _rewrite_one(target, counts, titles, articles):
    """One page of the shell pass. Returns its path when it changed."""
    p, page_id = target
    s = read(p)
    before = s
    s = re.sub(r'<body>.*?<main id="main"[^>]*>',
               lambda m: '<body>\n' + shell_open(page_id, counts, titles)
               + re.search(r'<main id="main"[^>]*>', m.group(0)).group(0),
               s, count=1, flags=re.S)
    if "</main>" in s:
        cut = s.index("</main>") + len("</main>")
        head, tail = s[:cut], s[cut:]
        # drop whatever the previous pass left behind (old footer, the shell's
        # closing divs) but keep the page's own scripts
        tail = re.sub(r'^\s*(?:<footer class="foot">.*?</footer>\s*'
                      r'|<nav class="tabbar".*?</nav>\s*'
                      r'|</main>\s*'
                      r'|</div>\s*)*',
                      '', tail, count=1, flags=re.S)
        s = (head + "\n" + footer_html(articles) + "\n" + TABBAR + "\n</div>\n</div>\n" + tail)
    s = fix_head(s)
    if "/site-config.js" not in s:
        s = s.replace("</body>", ADS_SCRIPTS + "</body>", 1)
    if s == before:
        return None
    write(p, s)
    return p


def rewrite_shell(articles):
    """Put every page inside the one shell: rail, top bar, footer.

    Each page is read, rewritten and written on its own and no page depends on
    another, so the walk runs on threads. The work is almost entirely waiting on
    the filesystem - about 35 ms per file - and doing one page at a time left
    the build idle for a minute and a half. BUILD_JOBS=1 runs it serially.
    """
    counts = {}
    for a in articles:
        if a.get("date") and a.get("category"):
            counts[a["category"]] = counts.get(a["category"], 0) + 1
    titles = {}
    for t in TOOLS:
        titles[t["slug"] + ".html"] = t["ar"]
    for a in articles:
        titles[page_name(a["id"])] = a["title"].get("ar") or a["title"].get("en") or ""
    pages = sorted(f for f in os.listdir(ROOT)
                   if f.endswith(".html") and f not in SHELL_EXCLUDE)
    # pages that live in a folder but carry the same shell; (path, nav id)
    targets = [(p, p) for p in pages] + SHELL_SUBPAGES
    jobs = int(os.environ.get("BUILD_JOBS") or 0) or min(16, (os.cpu_count() or 1) * 2)
    if jobs <= 1 or len(targets) < 32:
        results = [_rewrite_one(t, counts, titles, articles) for t in targets]
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=jobs) as pool:
            results = list(pool.map(lambda t: _rewrite_one(t, counts, titles, articles), targets))
    return [r for r in results if r]


# --------------------------------------------------------------------------- #
# section bars: every main heading sits inside its own olive capsule
# --------------------------------------------------------------------------- #
BAR_ICONS = {
    "wallet": '<path d="M3.5 8.5h13A2.5 2.5 0 0 1 19 11v5.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 3 16.5V8a2.5 2.5 0 0 1 2.5-2.5H16"/><path d="M15.5 12.6h3.2"/><circle cx="16.2" cy="13.9" r=".9" fill="currentColor" stroke="none"/>',
    "book": '<path d="M4 5.5A2 2 0 0 1 6 3.5h5.5v17H6a2 2 0 0 1-2-2z"/><path d="M20 5.5a2 2 0 0 0-2-2h-5.5v17H18a2 2 0 0 0 2-2z"/>',
    "arrows": '<path d="M4 8.5h13M14 5.5l3 3-3 3"/><path d="M20 15.5H7M10 12.5l-3 3 3 3"/>',
    "clock": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
    "shield": '<path d="M12 3.2 19 6v6.1c0 4.2-3 6.9-7 8.7-4-1.8-7-4.5-7-8.7V6z"/><path d="M9.2 12.2l2 2 3.6-3.8"/>',
    "fuel": '<path d="M4.5 20V6.5A2.5 2.5 0 0 1 7 4h4a2.5 2.5 0 0 1 2.5 2.5V20"/><path d="M3.5 20h11M6.8 9.5h4.4"/><path d="M13.5 8.5h2.2a2 2 0 0 1 2 2v6a1.7 1.7 0 0 0 3.4 0V10l-2.2-2.4"/>',
    "heart": '<path d="M12 20s-7.2-4.3-7.2-9.2A4.1 4.1 0 0 1 12 8.3a4.1 4.1 0 0 1 7.2 2.5C19.2 15.7 12 20 12 20z"/>',
    "controller": '<rect x="3" y="7.5" width="18" height="10.5" rx="4"/><path d="M7.4 12.7h2.4M8.6 11.5v2.4"/><circle cx="15.3" cy="12" r=".95" fill="currentColor" stroke="none"/><circle cx="17.3" cy="13.9" r=".95" fill="currentColor" stroke="none"/>',
    "window": '<rect x="3" y="4.5" width="18" height="13.5" rx="2.5"/><path d="M3 9h18M8 21h8"/>',
    "image": '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17.5l4.8-4.4 3.2 2.9 3-2.7 4 3.7"/>',
    "grid": '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    "star": '<path d="M12 4.2l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-3.9 5.6-.8z"/>',
    "gear": '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.9 5.9l1.7 1.7M16.4 16.4l1.7 1.7M18.1 5.9l-1.7 1.7M7.6 16.4l-1.7 1.7"/>',
}

BAR_KEYWORDS = [
    ("الفلوس", "wallet"), ("المال", "wallet"), ("الحساب", "wallet"),
    ("الدراسة", "book"), ("النصوص", "book"), ("مقال", "book"),
    ("التحويل", "arrows"), ("الوقت", "clock"), ("الأمان", "shield"),
    ("المواصلات", "fuel"), ("الصحة", "heart"), ("لعبة", "controller"),
    ("ألعاب", "controller"), ("برنامج", "window"), ("تطبيق", "window"),
    ("تحميل", "window"), ("صور", "image"), ("حاجات", "grid"),
    ("تانية", "grid"), ("مراج", "star"), ("تقييم", "star"),
]


def bar_icon(label_ar):
    for key, name in BAR_KEYWORDS:
        if key in label_ar:
            return name
    return "gear"


def bar_svg(name):
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" '
            'stroke-linecap="round" stroke-linejoin="round">%s</svg>' % BAR_ICONS.get(name, BAR_ICONS["gear"]))


BAR_KINDS = ["tools", "software", "games", "articles"]


def sec_bar(inner_html, label_ar, idx, num=None, tag="p", variant=None):
    """Four genuinely different bars, dealt out so no two neighbours match."""
    kind = variant if variant in BAR_KINDS else BAR_KINDS[idx % 4]
    num_html = ('<span class="sec-num" aria-hidden="true">%02d</span>' % num) if num else ""
    return ('<%s class="sec-label sec-bar sec-bar--%s"><span class="sec-ic" aria-hidden="true">%s</span>'
            '<span class="sec-t">%s</span>%s</%s>'
            % (tag, kind, bar_svg(bar_icon(label_ar)), inner_html, num_html, tag))


def bars_pass():
    """Put every remaining .sec-label heading into its own bar. Idempotent."""
    changed = 0
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "images", "brand")]
        for name in sorted(files):
            if not name.endswith(".html"):
                continue
            path = os.path.join(root, name)
            src = open(path, encoding="utf-8").read()
            if "sec-label" not in src:
                continue
            counter = [0]

            def repl(m):
                tag, inner = m.group(1), m.group(2)
                if "sec-bar" in m.group(0):
                    return m.group(0)
                ar = re.search(r'data-l="ar">(.*?)</span>', inner, re.S)
                label = re.sub(r"<[^>]+>", "", ar.group(1)) if ar else ""
                out = sec_bar(inner, label, counter[0], None, tag)
                counter[0] += 1
                return out

            new = re.sub(r'<(p|h2) class="sec-label"(?:\s[^>]*)?>(.*?)</\1>', repl, src, flags=re.S)
            if new != src:
                write(path, new)
                changed += 1
    return changed


# --------------------------------------------------------------------------- #
# one line icon per tool and per product, 24px, 1.5 stroke
# --------------------------------------------------------------------------- #
TOOL_ICON = {
    "tools-oldrent": ('<path d="M4 20.5h16"/><path d="M6.5 20.5V10.5L12 5.5l5.5 5v10"/><path d="M10 20.5v-5.2h4v5.2"/>'
                        '<path d="M8.6 12.6h1.6M13.8 12.6h1.6"/>'),
    "tools-freelance": ('<path d="M4.5 20.5V9.2l7.5-4.7 7.5 4.7v11.3"/>'
                        '<path d="M9.4 20.5v-5.6h5.2v5.6"/><path d="M12 4.5v3"/>'
                        '<circle cx="12" cy="3.1" r="1.2"/>'),
    "tools-pension": ('<path d="M4 20.5h16"/><path d="M6.5 20.5v-6.2h11v6.2"/><path d="M6.5 14.3c1.2 1.1 2.4 1.1 3.6 0s2.4-1.1 3.6 0 2.4 1.1 3.4.4"/>'
                       '<path d="M12 11.2V8.2M12 5v1.4"/>'),
    "tools-gratuity": ('<path d="M7 8.5h10M7 12h6"/><path d="M4.5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h8.5L19 8v12.5z"/>'
                        '<path d="M14 3.5V8h4.5"/><path d="M12 11.5v3.2l2 1.3"/>'),
    "tools-overtime": ('<circle cx="12" cy="12" r="4.1"/><path d="M12 2.4v2.1M12 19.5v2.1M2.4 12h2.1M19.5 12h2.1"/>'
                       '<path d="M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5"/>'),
    "tools-duedate": ('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/>'
                      '<path d="M3.5 10h17M8 3.5v3M16 3.5v3"/>'
                      '<path d="M12 17.4c-1.9-1.4-3-2.5-3-3.7a1.7 1.7 0 0 1 3-1.05 1.7 1.7 0 0 1 3 1.05c0 1.2-1.1 2.3-3 3.7z"/>'),
    "invoice": '<path d="M6 3.5h9L18.5 7v13.5H6z"/><path d="M14.5 3.5V7H18M9 11.5h6M9 15h6M9 18.5h3"/>',
    "cv": '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><circle cx="12" cy="10" r="2.3"/><path d="M8.4 17.2c.6-1.9 2-2.9 3.6-2.9s3 1 3.6 2.9"/>',
    "tools-loan": '<rect x="4" y="5" width="16" height="15.5" rx="2.5"/><path d="M4 9.5h16M8 3v4M16 3v4"/><path d="M8.5 13.5h2M13.5 13.5h2M8.5 17h2M13.5 17h2"/>',
    "tools-percent": '<path d="M6.5 17.5 17.5 6.5"/><circle cx="8.3" cy="8.3" r="2.2"/><circle cx="15.7" cy="15.7" r="2.2"/>',
    "tools-savings": '<path d="M4 18.5V5.5M4 18.5h16"/><path d="M7 15.2l4-4.4 2.8 2.4 4.6-5.4"/>',
    "tools-bill": '<path d="M6 3.5h12v17l-3-1.7-3 1.7-3-1.7-3 1.7z"/><path d="M9 9h6M9 12.5h6M9 16h3.5"/>',
    "tools-files": '<path d="M6 3.5h6l4.5 4.5v12.5H6z"/><path d="M12 3.5V8h4.5"/><path d="M9 13h6M9 16.5h4"/>',
    "tools-currency": '<circle cx="9.6" cy="12" r="5.8"/><circle cx="14.4" cy="12" r="5.8"/>',
    "tools-gpa": '<path d="M4 18.5h16M7 18.5v-4.5M11 18.5V9M15 18.5v-7M19 18.5V6"/>',
    "tools-count": '<path d="M5 7h14M5 12h9.5M5 17h11.5"/>',
    "tools-digits": '<rect x="3.8" y="4.8" width="6.6" height="6.6" rx="1.6"/><rect x="13.6" y="12.6" width="6.6" height="6.6" rx="1.6"/><path d="M10.4 8.1h3.2M13.6 8.1l-1.6-1.6M13.6 8.1l-1.6 1.6"/>',
    "tools-units": '<rect x="3" y="8.5" width="18" height="7" rx="1.8"/><path d="M7.5 8.5v3M11 8.5v2M14.5 8.5v3M18 8.5v2"/>',
    "tools-datediff": '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/><path d="M9.5 15h5M14.5 15l-1.5-1.5M14.5 15l-1.5 1.5"/>',
    "tools-age": '<path d="M4.5 20.5h15M6.5 20.5v-6.2h11v6.2"/><path d="M6.5 17.2c1.2 1.1 2.4 1.1 3.6 0s2.4-1.1 3.6 0 2.4 1.1 3.4.4"/><path d="M12 11.6V8.6M12 5.4v1.4"/>',
    "tools-password": '<circle cx="8.6" cy="12" r="3.6"/><path d="M12.2 12H20M17.4 12v3M19.8 12v2.4"/>',
    "tools-fuel": '<path d="M4.8 20V6.5A2.5 2.5 0 0 1 7.3 4h3.4a2.5 2.5 0 0 1 2.5 2.5V20"/><path d="M3.5 20h11.5M7 9.5h4"/><path d="M13.6 8.6h2.1a2 2 0 0 1 2 2v5.9a1.7 1.7 0 0 0 3.4 0v-6.1l-2.2-2.3"/>',
    "tools-bmi": '<path d="M4 17.6a8 8 0 1 1 16 0"/><path d="M12 17.6l3.6-5.4"/><circle cx="12" cy="17.6" r="1.1" fill="currentColor" stroke="none"/>',
    "tools-photo": '<rect x="3.6" y="4.4" width="16.8" height="15.2" rx="2.6"/><circle cx="12" cy="10.6" r="2.6"/><path d="M7.6 17.4c.8-2.2 2.4-3.3 4.4-3.3s3.6 1.1 4.4 3.3"/>',
}

PRODUCT_ICON = {
    "software-cashier": '<path d="M4 9.6h16v4.6H4z"/><path d="M6.4 9.6V6h11.2v3.6M8.2 14.2v6.3M15.8 14.2v6.3M4 20.5h16"/><path d="M9.8 12h4.4"/>',
    "software-center": '<rect x="3.4" y="5" width="17.2" height="11" rx="2.5"/><path d="M9 20h6M12 16v4"/><path d="M7.4 9.2h5M7.4 12.2h3"/>',
}


def icon_svg(name, cls="row-ic"):
    body = TOOL_ICON.get(name) or PRODUCT_ICON.get(name) or BAR_ICONS["gear"]
    return ('<span class="%s" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">%s</svg></span>' % (cls, body))


# --------------------------------------------------------------------------- #
# tools index
# --------------------------------------------------------------------------- #
def build_tools_index():
    blocks = []
    for i, (cid, ar, en) in enumerate(CATS):
        rows = [t for t in TOOLS if t["cat"] == cid]
        if not rows:
            continue
        items = "".join(
            '<a class="row reveal tool-row" href="%s" style="--t-h:%d">%s'
            '<span class="row-main"><span class="row-title"><span data-l="ar">%s</span>'
            '<span data-l="en">%s</span></span><span class="row-desc"><span data-l="ar">%s</span>'
            '<span data-l="en">%s</span></span></span><span class="row-go" aria-hidden="true">←</span></a>'
            % (tool_href(t), tool_hue(t), icon_svg(t["slug"]), t["ar"], t["en"], t["d_ar"], t["d_en"])
            for i, t in enumerate(rows))
        apk_line = ""
        if cid == "apps":
            # every app that ships an APK, on one line: a phone user who lands
            # here should not have to open each app to find the download.
            links = [t for t in rows if APP_APKS.get(t["slug"])]
            if links:
                apk_line = ('      <p class="src apk-line" style="margin:14px 2px 30px;'
                            'padding-top:12px;border-top:1px solid rgba(0,0,0,.09);'
                            'font-size:13px;line-height:2">'
                            '<span data-l="ar">تحميل نسخة أندرويد (APK):</span>'
                            '<span data-l="en">Android APK:</span> '
                            + " · ".join('<a href="/%s" download>%s</a>'
                                         % (APP_APKS[t["slug"]], t["ar"]) for t in links)
                            + '</p>\n')
        blocks.append(
            '      <div class="sec-head" id="%s">\n'
            '        %s\n'
            '      </div>\n      <div class="rows">%s</div>\n%s' % (cid, sec_bar('<span data-l="ar">%s</span><span data-l="en">%s</span>' % (ar, en), ar, i, i + 1, variant=BAR_KINDS[i % 4]), items, apk_line))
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


TOOL_BODIES["tools-overtime"] = {
    "style": """<style id="ot-style">
.ot-warn{margin:14px 0 0;padding:11px 13px;border-radius:12px;background:var(--accent-wash);border:1px solid var(--accent-line);font-size:13.5px;line-height:1.75}
.ot-warn b{color:var(--accent-ink)}
.brk{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:7px}
.brk li{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:15px;line-height:1.65;padding-bottom:8px;border-bottom:1px dashed var(--accent-line)}
.brk li:last-child{border:0;padding-bottom:0}
.brk li span{flex:1 1 auto;min-width:0}
.brk li b{flex:0 0 auto;font:inherit;font-size:16px;font-weight:700;line-height:1.5;color:var(--accent-2);letter-spacing:.5px}
.brk li.tot{border-top:1.5px solid var(--accent-line);border-bottom:0;padding-top:10px;font-size:15.5px;font-weight:600}
.brk li.tot b{font-size:17px}
.lawbox{margin-top:20px;border:1px solid var(--accent-line);border-radius:14px;background:var(--accent-wash);padding:0 15px}
.lawbox summary{cursor:pointer;padding:13px 0;font-weight:600;font-size:14.5px;line-height:1.6;list-style:none}
.lawbox summary::-webkit-details-marker{display:none}
.lawbox summary::before{content:"+";display:inline-block;width:18px;font-weight:700;color:var(--accent-2)}
.lawbox details[open] summary::before{content:"−"}
.lawtext{font-size:14px;line-height:1.95;padding-bottom:6px}
.lawtext p{margin:0 0 11px}
.lawtext b{color:var(--accent-ink)}
.src{margin:10px 0 15px;font-size:12.5px;line-height:1.8;color:var(--muted)}
.src a{color:var(--accent-2)}
.ot-check{grid-column:1/-1;display:flex;align-items:center;gap:10px;font-size:14.5px;line-height:1.5;padding:11px 13px;border:1px solid var(--accent-line);border-radius:12px;background:var(--accent-wash);cursor:pointer}
.ot-check input{width:18px;height:18px;accent-color:var(--accent);flex:0 0 auto}
@media(max-width:560px){.brk li{font-size:14.5px}}
</style>""",
    "fields": """
          <div class="field"><label for="wage"><span data-l="ar">أجرك الشهري الأساسي (ج.م)</span><span data-l="en">Your monthly basic wage (EGP)</span></label><input id="wage" type="number" inputmode="decimal" min="0" step="100" value="8000"></div>
          <div class="field"><label for="basis"><span data-l="ar">أجر الساعة بيتحسب على كام ساعة في الشهر؟</span><span data-l="en">Hourly rate based on how many hours a month?</span></label><select id="basis"><option value="240" data-ar="٣٠ يوم × ٨ ساعات = ٢٤٠ ساعة" data-en="30 days × 8 hours = 240">٣٠ يوم × ٨ ساعات = ٢٤٠ ساعة</option><option value="208" data-ar="٢٦ يوم × ٨ ساعات = ٢٠٨ ساعة" data-en="26 days × 8 hours = 208">٢٦ يوم × ٨ ساعات = ٢٠٨ ساعة</option><option value="176" data-ar="٢٢ يوم × ٨ ساعات = ١٧٦ ساعة" data-en="22 days × 8 hours = 176">٢٢ يوم × ٨ ساعات = ١٧٦ ساعة</option></select></div>
          <div class="field"><label for="city"><span data-l="ar">المحافظة (لغروب الشمس)</span><span data-l="en">Governorate (for sunset)</span></label><select id="city"></select></div>
          <div class="field"><label for="date"><span data-l="ar">يوم الشغل الإضافي</span><span data-l="en">The overtime day</span></label><input id="date" type="date"></div>
          <div class="field"><label for="start"><span data-l="ar">بدأت الساعات الإضافية الساعة</span><span data-l="en">Extra hours started at</span></label><input id="start" type="time" value="16:00"></div>
          <div class="field"><label for="hours"><span data-l="ar">عدد الساعات الإضافية</span><span data-l="en">Extra hours</span></label><input id="hours" type="number" inputmode="decimal" min="0" max="8" step="0.5" value="3"></div>
          <label class="ot-check" for="rest"><input id="rest" type="checkbox"> <span><span data-l="ar">الشغل وقع في يوم الراحة الأسبوعية</span><span data-l="en">The work fell on the weekly rest day</span></span></label>""",
    "out": '<span data-l="ar">الإضافي المستحق</span><span data-l="en">Overtime due</span> <strong id="total">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="hourly">—</b><span data-l="ar">أجر ساعتك الأصلية</span><span data-l="en">your normal hourly rate</span></div>\n'
           '            <div class="stat"><b id="dayRate">—</b><span data-l="ar">الساعة الإضافية نهارًا (+٣٥٪)</span><span data-l="en">extra hour by day (+35%)</span></div>\n'
           '            <div class="stat"><b id="nightRate">—</b><span data-l="ar">الساعة الإضافية ليلًا (+٧٠٪)</span><span data-l="en">extra hour by night (+70%)</span></div>\n'
           '          </div>\n'
           '          <ul class="brk" id="brk"></ul>',
    "note_ar": "الحساب على أجر ساعتك الأصلي: القانون بيقول «أجر ساعة عمله الأصلية»، يعني الأساسي اللي في العقد، مش البدلات — لو بتاخد بدلات الرقم الحقيقي أعلى. والقانون مابيحددش تقسيم الشهر على كام ساعة، فإنت اللي بتختار (٢٤٠ أو ٢٠٨ أو ١٧٦)، ولو شركتك بتحسب بطريقة تانية النتيجة تختلف. ولو الشغل وقع في يوم راحة، القانون بيديك يوم بديل خلال الأسبوع اللي بعده — والحاسبة بتحسب فلوس اليوم، مابتحوّلش اليوم البديل لفلوس. والغروب محسوب بدقة ±دقيقتين، والساعة اللي على الحد بتتقسم بالدقيقة.",
    "note_en": "The sum uses your original hourly wage: the law says the basic wage in the contract, not allowances, so if you get allowances the real figure is higher. The law does not say how to turn a monthly wage into an hourly one, so you pick the divisor (240, 208 or 176 hours); a company that does it differently gets a different number. Work on a rest day also earns a replacement day off within the following week; the sum here covers the money, not that day. Sunset is good to about ±2 minutes, and an hour that straddles it is split by the minute.",
    "prose_ar": "قانون العمل ١٢ لسنة ٢٠٠٣ اتلغى من ٣١ أغسطس ٢٠٢٥، واللي سارٍ من ١ سبتمبر ٢٠٢٥ هو القانون ١٤ لسنة ٢٠٢٥. المادة ١٢١ بتقول إن ساعة التشغيل الإضافي ماتقلش عن أجر ساعتك مضافًا إليه ٣٥٪ نهارًا و٧٠٪ ليلًا، وإن الشغل في يوم الراحة معناه مثل أجر اليوم زيادة، ويوم بديل خلال الأسبوع اللي بعده. والمادة ١ من نفس القانون بتعرّف الليل بأنه الفترة بين غروب الشمس وشروقها — مش ٧ مساءً زي ما كتير فاكرين — عشان كده الحاسبة بتحسب غروب الشمس في محافظتك يوم الشغل، وتقسم ساعاتك لوحدها.",
    "prose_en": "The 2003 labour law was repealed on 31 August 2025, and Law 14 of 2025 has applied since 1 September 2025. Article 121 says an extra hour may not be paid less than your normal hourly wage plus 35% by day and 70% by night, that work on the weekly rest day earns a further day's wage, and that a replacement day off follows within the next week. Article 1 of the same law defines night as the span between sunset and sunrise, not a fixed 7pm, so the calculator works out sunset in your governorate on the day you worked and splits your hours itself.",
    "after_note": """
      <div class="lawbox"><details>
        <summary><span data-l="ar">نص المواد اللي الحساب مبني عليها — م١٢١ و١١٧ وم١ بند ١٢</span><span data-l="en">The articles this is built on: 121, 117 and art 1 (12)</span></summary>
        <div class="lawtext">
          <p><b>م١٢١:</b> «يجوز لصاحب العمل عدم التقيد بالأحكام الواردة بالمواد (١١٧، ١١٨، ١١٩، ١٢٠) من هذا القانون، إذا كان التشغيل بقصد مواجهة ضرورات عمل غير عادية، أو ظروف استثنائية، ويشترط في هذه الحالات إبلاغ الجهة الإدارية المختصة في خلال سبعة أيام من وقوع ظروف العمل غير العادية أو الظروف الاستثنائية بمبررات التشغيل الإضافي والمدة اللازمة لإتمام العمل. وفى هذه الحالة يستحق العامل بالإضافة إلى أجره عن ساعات العمل الأصلية، أجرا عن ساعات التشغيل الإضافية حسبما يتم الاتفاق عليه فى عقد العمل الفردى أو الجماعى، بحيث لا يقل عن الأجر الذى يستحقه العامل مضافا إليه (٣٥٪) عن ساعة العمل النهارية، و(٧٠٪) عن ساعة العمل الليلية تحسب على أساس أجر ساعة عمله الأصلية، فإذا وقع التشغيل فى يوم الراحة استحق العامل مثل أجره تعويضا عن هذا اليوم، ويمنحه صاحب العمل يوما آخر عوضا عنه خلال الأسبوع التالي. وفى جميع الأحوال، لا يجوز أن تزيد ساعات وجود العامل بالمنشأة على اثنتى عشرة ساعة.»</p>
          <p><b>م١١٧:</b> «مع عدم الإخلال بأحكام القانون رقم ١٣٣ لسنة ١٩٦١ فى شأن تنظيم تشغيل العمال فى المنشآت الصناعية، لا يجوز تشغيل العامل تشغيلا فعليا أكثر من ثمانى ساعات فى اليوم، أو ثمان وأربعين ساعة فى الأسبوع، ولا تدخل فيها الفترات المخصصة لتناول الطعام والراحة.»</p>
          <p><b>م١، بند ١٢:</b> «الليل: الفترة ما بين غروب الشمس وشروقها.»</p>
        </div>
        <p class="src"><span data-l="ar">القانون رقم ١٤ لسنة ٢٠٢٥، منشور في الجريدة الرسمية العدد ١٨ (تابع) بتاريخ ٣ مايو ٢٠٢٥، وسارٍ من ١ سبتمبر ٢٠٢٥. النص فوق منقول حرفيًا من نص القانون المنشور على موقع الهيئة العامة للاستعلامات، والقانون نفسه مدرج في صفحة القوانين بموقع وزارة العمل. الضوابط الإجرائية (السجل والإخطار) في قرار وزير العمل ٢٩١ لسنة ٢٠٢٥، المنشور في الوقائع المصرية العدد ٢٩٥ تابع (د) بتاريخ ٣٠ ديسمبر ٢٠٢٥. راجع النص الرسمي قبل الاعتماد عليه في مطالبة.</span><span data-l="en">Law 14 of 2025, published in the Official Gazette No. 18 (supplement) on 3 May 2025 and in force from 1 September 2025. The text above is quoted from the law as published by the State Information Service, and the law is listed on the Ministry of Labour's legislation page. The procedural rules on the register and the notice are in Minister of Labour decree 291/2025, Official Gazette No. 295 supplement (d), 30 December 2025. Check the official text before relying on it in a claim.</span></p>
        <p class="src"><a href="https://hrightsstudies.sis.gov.eg/%D9%82%D9%88%D8%A7%D9%86%D9%8A%D9%86/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%B1%D9%82%D9%85-14-%D9%84%D8%B3%D9%86%D8%A9-2025-%D8%A7%D9%84%D8%AE%D8%A7%D8%B5-%D8%A8%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D8%B9%D9%85%D9%84/" target="_blank" rel="noopener">نص القانون ١٤ لسنة ٢٠٢٥ — الهيئة العامة للاستعلامات</a> · <a href="https://www.labour.gov.eg/ar/%D8%A7%D9%84%D9%82%D9%88%D8%A7%D9%86%D9%8A%D9%86-%D9%88%D8%A7%D9%84%D8%AA%D8%B4%D8%B1%D9%8A%D8%B9%D8%A7%D8%AA/" target="_blank" rel="noopener">القوانين والتشريعات — وزارة العمل</a> · <a href="https://lawhub.info/eg/?p=17302" target="_blank" rel="noopener">قرار ٢٩١ لسنة ٢٠٢٥</a></p>
      </details></div>
      <p class="src" id="reviewed"><span data-l="ar">آخر تحديث للأرقام: ١ سبتمبر ٢٠٢٥ (تاريخ سريان القانون) · روجعت الصفحة والمصادر: ٢٦ ديسمبر ٢٠٢٦ · النسب ثابتة في القانون، ولو اتعدلت الأداة هتتغير من rates.js بتاريخ السريان.</span><span data-l="en">Figures last updated: 1 September 2025 (when the law took effect) · page and sources reviewed: 26 December 2026 · the percentages are fixed in the law; if they change, this tool changes from rates.js with the effective date.</span></p>""",
    "js": """
(function(){
var RT=window.TANTAWE_RATES, OT=RT&&RT.overtime?RT.overtime():null;
var CITIES=[["القاهرة","Cairo",30.0444,31.2357],["الإسكندرية","Alexandria",31.2001,29.9187],["المنصورة","Mansoura",31.0409,31.3785],["طنطا","Tanta",30.7865,31.0004],["بورسعيد","Port Said",31.2653,32.3019],["الإسماعيلية","Ismailia",30.5965,32.2715],["أسيوط","Asyut",27.1809,31.1837],["سوهاج","Sohag",26.5591,31.6957],["أسوان","Aswan",24.0889,32.8998],["مرسى مطروح","Marsa Matruh",31.3543,27.2373]];
function el(id){return document.getElementById(id);}
function n(id){return parseFloat(el(id).value)||0;}
function isEN(){return document.documentElement.lang==="en";}
function N(v){return (Math.round(v*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function pad(v){return (v<10?"0":"")+v;}
function fillCities(){
  var s=el("city"), keep=s.value;
  s.innerHTML="";
  for(var i=0;i<CITIES.length;i++){
    var o=document.createElement("option");o.value=i;
    o.textContent=isEN()?CITIES[i][1]:CITIES[i][0];
    s.appendChild(o);
  }
  if(keep!==undefined&&keep!=="") s.value=keep;
}
function syncLang(){
  var opts=el("basis").options;
  for(var i=0;i<opts.length;i++){opts[i].textContent=isEN()?opts[i].getAttribute("data-en"):opts[i].getAttribute("data-ar");}
  fillCities();
}
function sunTimes(y,m,d,lat,lon){
  var doy=Math.floor((Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/86400000)+1;
  var g=2*Math.PI/365*(doy-1+0.5);
  var E=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  var dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  var la=lat*Math.PI/180;
  var c=(Math.cos(90.833*Math.PI/180)-Math.sin(la)*Math.sin(dec))/(Math.cos(la)*Math.cos(dec));
  if(c>1||c<-1) return null;
  var H=Math.acos(c)*180/Math.PI;
  var noon=720-4*lon-E;
  var base=Date.UTC(y,m-1,d,0,0,0);
  return {rise:new Date(base+(noon-4*H)*60000),set:new Date(base+(noon+4*H)*60000)};
}
function cairoHour(dt){
  var p={};
  new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hour12:false})
    .formatToParts(dt).forEach(function(x){p[x.type]=x.value;});
  var h=parseInt(p.hour,10)%24, mi=parseInt(p.minute,10);
  return {h:h+mi/60,t:pad(h)+":"+pad(mi)};
}
function todayValue(){
  var d=new Date();
  return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
}
function run(){
  var wage=n("wage"), basis=parseFloat(el("basis").value)||240, hours=n("hours");
  var dv=el("date").value, st=el("start").value, rest=el("rest").checked;
  var totEl=el("total"), hrEl=el("hourly"), drEl=el("dayRate"), nrEl=el("nightRate"), brk=el("brk");
  var en=isEN();
  if(!OT||!wage||!hours||!st||!dv){
    totEl.textContent="—";hrEl.textContent="—";drEl.textContent="—";nrEl.textContent="—";brk.innerHTML="";return;
  }
  var city=CITIES[parseInt(el("city").value,10)||0];
  var p=dv.split("-");
  var s=sunTimes(+p[0],+p[1],+p[2],city[2],city[3]);
  var hourly=wage/basis, dayRate=hourly*(1+OT.day), nightRate=hourly*(1+OT.night);
  var startH=parseInt(st.split(":")[0],10)+parseInt(st.split(":")[1],10)/60;
  var night=0, setH=0, riseH=0, setT="", riseT="";
  if(s){
    var ss=cairoHour(s.set), rr=cairoHour(s.rise);
    setH=ss.h; riseH=rr.h; setT=ss.t; riseT=rr.t;
    for(var t=0;t<hours-1e-9;t+=0.05){
      var h=(startH+t)%24;
      if(h>=setH||h<riseH) night+=Math.min(0.05,hours-t);
    }
  }
  night=Math.round(night*100)/100;
  var dayH=Math.round((hours-night)*100)/100;
  var extra=dayH*dayRate+night*nightRate;
  var restPay=rest?hourly*OT.dayHours:0;
  var total=extra+restPay;
  totEl.textContent=N(total)+" "+(en?"EGP":"ج.م");
  hrEl.textContent=N(hourly); drEl.textContent=N(dayRate); nrEl.textContent=N(nightRate);
  var rows=[];
  rows.push([(en?"Day hours: ":"ساعات نهارًا: ")+dayH+(en?" h":" ساعة")+" × "+N(dayRate)+(en?" EGP":" ج"),N(dayH*dayRate)]);
  rows.push([(en?"Night hours: ":"ساعات ليلًا: ")+night+(en?" h":" ساعة")+" × "+N(nightRate)+(en?" EGP":" ج"),N(night*nightRate)]);
  if(s) rows.push([(en?"Sunset ":"الغروب ")+setT+" · "+(en?"sunrise ":"الشروق ")+riseT+" — "+(en?"night runs between them":"الليل بينهم"),""]);
  if(rest) rows.push([(en?"Rest-day wage (art 121)":"أجر يوم الراحة (م١٢١)"),N(restPay)]);
  var html="";
  rows.forEach(function(r){html+='<li><span>'+r[0]+'</span>'+(r[1]!==""?'<b>'+r[1]+'</b>':'')+'</li>';});
  html+='<li class="tot"><span>'+(en?"Overtime due":"الإضافي المستحق")+'</span><b>'+N(total)+' '+(en?"EGP":"ج.م")+'</b></li>';
  brk.innerHTML=html;
  var presence=OT.dayHours+hours;
  var warn=document.getElementById("warnBox");
  if(!warn){
    warn=document.createElement("p");warn.id="warnBox";warn.className="ot-warn";
    document.querySelector(".tool-card").parentNode.insertBefore(warn,document.querySelector(".tool-card").nextSibling);
  }
  var msgs=[];
  if(presence>OT.maxPresence){
    msgs.push(en?"You would be at work about "+presence+" hours, over the 12-hour limit in article 121. That is outside what the law allows, whatever is paid.":"تواجدك في الشغل بالحساب ده حوالي "+presence+" ساعة، وده فوق حد ١٢ ساعة اللي في المادة ١٢١ — يعني الوضع نفسه مخالف للقانون مهما كان الأجر.");
  }
  if(rest){
    msgs.push(en?"Rest-day work also earns a replacement day off within the following week (art 121). That day is a right, not money.":"الشغل في يوم الراحة بيديك كمان يوم بديل خلال الأسبوع اللي بعده (م١٢١) — اليوم ده حق مش فلوس.");
  }
  msgs.push(en?"Overtime is not automatic: the law ties it to an unusual or exceptional need, a notice to the labour directorate within 7 days, and a written register (art 121 and decree 291/2025).":"الإضافي مش حق تلقائي: القانون بيربطه بظرف عمل غير عادي أو استثنائي، وإخطار مديرية العمل في ٧ أيام، وسجل مكتوب للساعات (م١٢١ وقرار ٢٩١ لسنة ٢٠٢٥).");
  warn.innerHTML=msgs.join("<br>");
}
fillCities();
if(!el("date").value) el("date").value=todayValue();
syncLang();setTimeout(function(){syncLang();run();},250);setTimeout(function(){syncLang();run();},900);
["wage","basis","city","date","start","hours","rest"].forEach(function(id){
  el(id).addEventListener("input",run);
  el(id).addEventListener("change",run);
});
document.addEventListener("click",function(e){ if(e.target.closest(".lang-btn")) setTimeout(function(){syncLang();run();},60); });
run();
})();
""",
}



TOOL_BODIES["tools-gratuity"] = {
    "style": """<style id="gr-style">
.gr-warn{margin:14px 0 0;padding:11px 13px;border-radius:12px;background:var(--accent-wash);border:1px solid var(--accent-line);font-size:13.5px;line-height:1.75}
.gr-warn b{color:var(--accent-ink)}
.brk{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:7px}
.brk li{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:15px;line-height:1.65;padding-bottom:8px;border-bottom:1px dashed var(--accent-line)}
.brk li:last-child{border:0;padding-bottom:0}
.brk li span{flex:1 1 auto;min-width:0}
.brk li b{flex:0 0 auto;font:inherit;font-size:16px;font-weight:700;line-height:1.5;color:var(--accent-2)}
.brk li.tot{border-top:1.5px solid var(--accent-line);border-bottom:0;padding-top:10px;font-size:15.5px;font-weight:600}
.lawbox{margin-top:20px;border:1px solid var(--accent-line);border-radius:14px;background:var(--accent-wash);padding:0 15px}
.lawbox summary{cursor:pointer;padding:13px 0;font-weight:600;font-size:14.5px;line-height:1.6;list-style:none}
.lawbox summary::-webkit-details-marker{display:none}
.lawbox summary::before{content:"+";display:inline-block;width:18px;font-weight:700;color:var(--accent-2)}
.lawbox details[open] summary::before{content:"−"}
.lawtext{font-size:14px;line-height:1.95;padding-bottom:6px}
.lawtext p{margin:0 0 11px}
.lawtext b{color:var(--accent-ink)}
.src{margin:10px 0 15px;font-size:12.5px;line-height:1.8;color:var(--muted)}
.src a{color:var(--accent-2)}
.reading{margin:12px 0 0;padding:11px 13px;border-radius:12px;border:1px solid var(--accent-line);background:#fff;font-size:13.5px;line-height:1.75}
.reading b{color:var(--accent-ink)}
@media(max-width:560px){.brk li{font-size:14.5px}}
</style>""",
    "fields": """
          <div class="field"><label for="wage"><span data-l="ar">آخر أجر شهري (ج.م)</span><span data-l="en">Last monthly wage (EGP)</span></label><input id="wage" type="number" inputmode="decimal" min="0" step="100" value="10000"></div>
          <div class="field"><label for="years"><span data-l="ar">سنوات الخدمة</span><span data-l="en">Years of service</span></label><input id="years" type="number" inputmode="decimal" min="0" max="60" step="0.5" value="7"></div>
          <div class="field" style="grid-column:1/-1"><label for="why"><span data-l="ar">إزاي انتهت الخدمة؟</span><span data-l="en">How did the job end?</span></label>
            <select id="why">
              <option value="fixed" data-ar="صاحب العمل أنهى عقد محدد المدة" data-en="The employer ended a fixed-term contract">صاحب العمل أنهى عقد محدد المدة</option>
              <option value="econ" data-ar="إغلاق أو تقليص لأسباب اقتصادية" data-en="Closure or downsizing for economic reasons">إغلاق أو تقليص لأسباب اقتصادية</option>
              <option value="old" data-ar="شغل بعد سن الستين ومن غير حقوق تأمينية" data-en="Worked past 60 with no insurance rights for it">شغل بعد سن الستين ومن غير حقوق تأمينية</option>
              <option value="none" data-ar="استقلت أو العقد انتهى بمدته" data-en="I resigned, or the contract simply ran out">استقلت أو العقد انتهى بمدته</option>
            </select>
          </div>""",
    "out": '<span data-l="ar">المكافأة</span><span data-l="en">Gratuity</span> <strong id="total">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="months">—</b><span data-l="ar">عدد أشهر الأجر المستحقة</span><span data-l="en">months of wage owed</span></div>\n'
           '            <div class="stat"><b id="article">—</b><span data-l="ar">المادة اللي بتحكم الحالة</span><span data-l="en">the article that governs</span></div>\n'
           '          </div>\n'
           '          <ul class="brk" id="brk"></ul>',
    "note_ar": "الحساب على آخر أجر شهري، والقانون بيقول «أجر شهر» من غير ما يحدد هل هو الأساسي بس ولا الأساسي والمتغير — فخد الرقم ده تقدير وراجع عقدك. كسر السنة (٦ شهور مثلًا) مش منظم في النصوص، والحاسبة بتحسبه بنسبة السنة. ولو عقدك أو لائحة شركتك فيها مكافأة أفضل، اللي في العقد هو اللي يمشي (م٦).",
    "note_en": "The sum uses your last monthly wage; the law says \"a month's wage\" without saying whether that is the basic wage alone or basic plus variable, so treat this as an estimate and check your contract. The articles do not say how to treat part of a year, and the calculator prorates it. If your contract or the company's rules give a better gratuity, the contract wins (article 6).",
    "prose_ar": "كتير فاكرين إن أي حد بيسيب شغل ليه مكافأة نهاية خدمة. القانون ١٤ لسنة ٢٠٢٥ مش بيقول كده: المكافأة مربوطة بحالات معينة — إنهاء صاحب العمل لعقد محدد المدة (م١٥٤)، والإنهاء لأسباب اقتصادية (م٢٤١)، والعمل بعد الستين من غير حقوق تأمينية عن المدة دي (م١٧٢). الاستقالة أو انتهاء العقد بمدته مش من الحالات دي، إلا لو العقد نفسه وعد بأكتر. اختار حالتك من فوق والحاسبة تقولك المادة والمبلغ.",
    "prose_en": "Many people assume anyone leaving a job is owed end-of-service pay. Law 14 of 2025 does not say that: the gratuity is tied to specific cases — the employer ending a fixed-term contract (art 154), termination for economic reasons (art 241), and work after 60 with no insurance rights covering that period (art 172). Resigning, or a contract simply running out, is not one of them, unless your own contract promises more. Pick your case above and the calculator names the article and the amount.",
    "after_note": """
      <div class="lawbox"><details>
        <summary><span data-l="ar">نص المواد الأربع اللي بتحكم المكافأة — م١٥٤ و٢٤١ و١٧٢ و٦</span><span data-l="en">The four articles that govern this: 154, 241, 172 and 6</span></summary>
        <div class="lawtext">
          <p><b>م١٥٤ (الفقرة الأخيرة):</b> «فإذا كان الإنهاء من جانب صاحب العمل استحق العامل مكافأة تعادل أجر شهر عن كل سنة من سنوات الخدمة.»</p>
          <p><b>م٢٤١ (الفقرة الأخيرة):</b> «وفى جميع الأحوال، يستحق العامل مكافأة تعادل أجر شهر عن كل سنة من السنوات الخمس الأولى من سنوات الخدمة وشهر ونصف الشهر عن كل سنة تجاوز ذلك.»</p>
          <p><b>م١٧٢ (الفقرة الأولى):</b> «يستحق العامل عن مدة عمله بعد سن الستين، مكافأة بواقع أجر نصف شهر عن كل سنة من السنوات الخمس الأولى من الخدمة، وأجر شهر عن كل سنة من السنوات التالية لها، وذلك إذا لم تكن له حقوق عن هذه المدة، وفقا لأحكام تأمين الشيخوخة، والعجز، والوفاة المنصوص عليها فى قانون التأمينات الاجتماعية والمعاشات المشار إليه.»</p>
          <p><b>م٦:</b> «ويستمر العمل بأية مزايا أو شروط أفضل تكون مقررة، أو تقرر فى عقود العمل الفردية، أو الجماعية أو الأنظمة الأساسية، أو غيرها من لوائح المنشأة، أو بمقتضى العرف.»</p>
        </div>
        <p class="reading"><b>فيه قراءتين، والاتنين معروضين:</b> م١٥٤ وردت بعد فقرتين عن عقد أُبرم أو جُدد لأكثر من خمس سنوات — فقراءة تحصرها في الحالة دي، وقراءة تمدها لكل عقد محدد المدة ينهيه صاحب العمل. وم٢٤١ وردت في باب الإنهاء لأسباب اقتصادية، وعبارة «في جميع الأحوال» فيها — فقراءة تحصرها في أسباب المادة نفسها، وقراءة تعمّمها على أي انتهاء خدمة. النصوص مابتحددش الحكم القضائي المستقر، فالأداة بتعرض المبلغ على كل قراءة ومابتختارش واحدة وتسكت.</p>
        <p class="reading"><b>Two readings, both shown:</b> art 154 follows two paragraphs about contracts made or renewed for more than five years — one reading confines it to that case, another extends it to every fixed-term contract the employer ends. art 241 sits in the economic-termination chapter, and its "in all cases" phrase is read both ways: confined to that chapter's reasons, or covering any end of service. No settled court ruling is published under the new law, so the tool shows the amount under each reading instead of picking one and going quiet.</p>
        <p class="src"><span data-l="ar">القانون رقم ١٤ لسنة ٢٠٢٥، الجريدة الرسمية العدد ١٨ (تابع) بتاريخ ٣ مايو ٢٠٢٥، سارٍ من ١ سبتمبر ٢٠٢٥. النص منقول حرفيًا من نص القانون المنشور على موقع الهيئة العامة للاستعلامات، والقانون مدرج في صفحة القوانين بموقع وزارة العمل. راجع النص الرسمي قبل الاعتماد عليه في مطالبة.</span><span data-l="en">Law 14 of 2025, Official Gazette No. 18 (supplement), 3 May 2025, in force 1 September 2025. Quoted from the law as published by the State Information Service; the law is listed on the Ministry of Labour's legislation page. Check the official text before relying on it in a claim.</span></p>
        <p class="src"><a href="https://hrightsstudies.sis.gov.eg/%D9%82%D9%88%D8%A7%D9%86%D9%8A%D9%86/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%B1%D9%82%D9%85-14-%D9%84%D8%B3%D9%86%D8%A9-2025-%D8%A7%D9%84%D8%AE%D8%A7%D8%B5-%D8%A8%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D8%B9%D9%85%D9%84/" target="_blank" rel="noopener">نص القانون ١٤ لسنة ٢٠٢٥ — الهيئة العامة للاستعلامات</a> · <a href="https://www.labour.gov.eg/ar/%D8%A7%D9%84%D9%82%D9%88%D8%A7%D9%86%D9%8A%D9%86-%D9%88%D8%A7%D9%84%D8%AA%D8%B4%D8%B1%D9%8A%D8%B9%D8%A7%D8%AA/" target="_blank" rel="noopener">وزارة العمل</a></p>
      </details></div>
      <p class="src"><span data-l="ar">آخر تحديث للأرقام: ١ سبتمبر ٢٠٢٥ (تاريخ سريان القانون) · روجعت الصفحة والمصادر: ٢٦ ديسمبر ٢٠٢٦ · المعدلات ثابتة في القانون، ولو اتعدلت الأداة بتتغير من rates.js بتاريخ السريان.</span><span data-l="en">Figures last updated: 1 September 2025 (when the law took effect) · page and sources reviewed: 26 December 2026 · the rates are fixed in the law; if they change, this tool changes from rates.js with the effective date.</span></p>""",
    "js": """
(function(){
var RT=window.TANTAWE_RATES, G=RT&&RT.gratuity?RT.gratuity():null;
function el(id){return document.getElementById(id);}
function n(id){return parseFloat(el(id).value)||0;}
function isEN(){return document.documentElement.lang==="en";}
function yrs(v){
  var k=Math.round(v*100)/100;
  if(k===1)return "سنة";
  if(k===2)return "سنتين";
  return (k<=10?k+" سنوات":k+" سنة");
}
function N(v){return (Math.round(v*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function run(){
  var wage=n("wage"), years=n("years"), why=el("why").value;
  var en=isEN();
  var totEl=el("total"), moEl=el("months"), artEl=el("article"), brk=el("brk");
  if(!G||!wage||!years){totEl.textContent="—";moEl.textContent="—";artEl.textContent="—";brk.innerHTML="";return;}
  var rows=[], months=0, art="", title="";
  if(why==="fixed"){
    months=years*G.rates.fixedTerm.monthsPerYear; art="م١٥٤";
    title=en?"One month's wage for every year of service":"أجر شهر عن كل سنة خدمة";
  }else if(why==="econ"){
    var a=Math.min(years,5), b=Math.max(years-5,0);
    months=a*G.rates.economic.first5+b*G.rates.economic.after; art="م٢٤١";
    rows.push([(en?"First 5 years: ":"أول ٥ سنين: ")+(en?a+" years × 1 month":" "+yrs(a)+" × شهر"),N(a*G.rates.economic.first5)+(en?" mo":" شهر")]);
    if(b>0) rows.push([(en?"After that: ":"بعد كده: ")+(en?b+" years × 1.5 months":" "+yrs(b)+" × شهر ونص"),N(b*G.rates.economic.after)+(en?" mo":" شهر")]);
    title=en?"One month a year for the first five, then a month and a half":"شهر لكل سنة في أول ٥ سنين، وشهر ونص بعدها";
  }else if(why==="old"){
    var c=Math.min(years,5), d=Math.max(years-5,0);
    months=c*G.rates.after60.first5+d*G.rates.after60.after; art="م١٧٢";
    rows.push([(en?"First 5 years: ":"أول ٥ سنين: ")+(en?c+" years × half a month":" "+yrs(c)+" × نص شهر"),N(c*G.rates.after60.first5)+(en?" mo":" شهر")]);
    if(d>0) rows.push([(en?"After that: ":"بعد كده: ")+(en?d+" years × 1 month":" "+yrs(d)+" × شهر"),N(d*G.rates.after60.after)+(en?" mo":" شهر")]);
    title=en?"Half a month a year for five years, then a month a year":"نص شهر لكل سنة في أول ٥ سنين، وشهر بعدها";
  }else{
    art=en?"no article":"مفيش مادة";
    title=en?"Resigning or a contract running out is not one of the cases in the law":"الاستقالة أو انتهاء المدة مش من الحالات اللي في القانون";
  }
  var total=months*wage;
  totEl.textContent=(months?N(total)+" "+(en?"EGP":"ج.م"):(en?"nothing owed":"مفيش مستحق"));
  moEl.textContent=N(months); artEl.textContent=art;
  var html="";
  rows.forEach(function(r){html+='<li><span>'+r[0]+'</span><b>'+r[1]+'</b></li>';});
  if(months){
    html+='<li><span>'+(en?"Last wage × months owed":"آخر أجر × عدد الأشهر")+'</span><b>'+N(wage)+' × '+N(months)+'</b></li>';
    html+='<li class="tot"><span>'+(en?"Gratuity":"المكافأة")+'</span><b>'+N(total)+' '+(en?"EGP":"ج.م")+'</b></li>';
  }
  brk.innerHTML=html;
  var warn=document.getElementById("warnBox");
  if(!warn){
    warn=document.createElement("p");warn.id="warnBox";warn.className="gr-warn";
    document.querySelector(".tool-card").parentNode.insertBefore(warn,document.querySelector(".tool-card").nextSibling);
  }
  var msgs=[];
  msgs.push(en?title:title);
  if(why==="fixed"){
    msgs.push(en?"Reading one confines article 154 to a contract made or renewed for more than five years; reading two extends it to any fixed-term contract the employer ends. Both are shown because no court ruling under this law settles it.":"فيه قراءتين لم١٥٤: واحدة بتحصرها في عقد أُبرم أو اتجدد لأكتر من ٥ سنين، والتانية بتمدها لأي عقد محدد المدة ينهيه صاحب العمل. الاتنين معروضين لأن مفيش حكم قضائي مستقر تحت القانون ده.");
  }else if(why==="econ"){
    msgs.push(en?"Article 241 sits in the economic-termination chapter; its \\"in all cases\\" phrase is read as confined to those reasons by one reading and as covering any end of service by another.":"م٢٤١ واردة في باب الإنهاء لأسباب اقتصادية، وعبارة «في جميع الأحوال» فيها قراءتين: واحدة بتحصرها في أسباب المادة، والتانية بتعمّمها على أي انتهاء خدمة.");
  }else if(why==="old"){
    msgs.push(en?"Article 172 only applies if you have no pension rights covering that period. If you were insured, this gratuity is not owed on top.":"م١٧٢ مشروطة: لو ليك حقوق تأمينية عن المدة دي، المكافأة دي مش مستحقة فوقها.");
  }else{
    msgs.push(en?"Article 6 keeps anything better in your contract or the company's rules, so check those before giving up.":"م٦ بتقول إن الأفضل في عقدك أو لائحة الشركة بيفضل شغال — راجعهم قبل ما تسيب حقك.");
  }
  warn.innerHTML=msgs.join("<br>");
}
el("why").addEventListener("change",run);
["wage","years"].forEach(function(id){el(id).addEventListener("input",run);});
document.addEventListener("click",function(e){ if(e.target.closest(".lang-btn")) setTimeout(run,60); });
run();
})();
""",
}



TOOL_BODIES["tools-pension"] = {
    "style": """<style id="pn-style">
.pn-warn{margin:14px 0 0;padding:11px 13px;border-radius:12px;background:var(--accent-wash);border:1px solid var(--accent-line);font-size:13.5px;line-height:1.75}
.pn-warn b{color:var(--accent-ink)}
.brk{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:7px}
.brk li{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:15px;line-height:1.65;padding-bottom:8px;border-bottom:1px dashed var(--accent-line)}
.brk li:last-child{border:0;padding-bottom:0}
.brk li span{flex:1 1 auto;min-width:0}
.brk li b{flex:0 0 auto;font:inherit;font-size:16px;font-weight:700;line-height:1.5;color:var(--accent-2)}
.brk li.tot{border-top:1.5px solid var(--accent-line);border-bottom:0;padding-top:10px;font-size:15.5px;font-weight:600}
.lawbox{margin-top:20px;border:1px solid var(--accent-line);border-radius:14px;background:var(--accent-wash);padding:0 15px}
.lawbox summary{cursor:pointer;padding:13px 0;font-weight:600;font-size:14.5px;line-height:1.6;list-style:none}
.lawbox summary::-webkit-details-marker{display:none}
.lawbox summary::before{content:"+";display:inline-block;width:18px;font-weight:700;color:var(--accent-2)}
.lawbox details[open] summary::before{content:"−"}
.lawtext{font-size:14px;line-height:1.95;padding-bottom:6px}
.lawtext p{margin:0 0 11px}
.lawtext b{color:var(--accent-ink)}
.src{margin:10px 0 15px;font-size:12.5px;line-height:1.8;color:var(--muted)}
.src a{color:var(--accent-2)}
@media(max-width:560px){.brk li{font-size:14.5px}}
</style>""",
    "fields": """
          <div class="field"><label for="wage"><span data-l="ar">متوسط أجر الاشتراك في الشهر (ج.م)</span><span data-l="en">Average contribution wage (EGP)</span></label><input id="wage" type="number" inputmode="decimal" min="0" step="100" value="8000"></div>
          <div class="field"><label for="years"><span data-l="ar">سنوات الاشتراك</span><span data-l="en">Years of contribution</span></label><input id="years" type="number" inputmode="decimal" min="0" max="50" step="1" value="30"></div>""",
    "out": '<span data-l="ar">المعاش الشهري</span><span data-l="en">Monthly pension</span> <strong id="total">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="pct">—</b><span data-l="ar">نسبة المعاش من أجر التسوية</span><span data-l="en">share of the settlement wage</span></div>\n'
           '            <div class="stat"><b id="factor">—</b><span data-l="ar">المعامل المستخدم</span><span data-l="en">factor used</span></div>\n'
           '          </div>\n'
           '          <ul class="brk" id="brk"></ul>',
    "note_ar": "الحساب على أجر التسوية اللي بتكتبه. القانون بيحسب أجر التسوية كمتوسط الأجور اللي اتدفعت عليها الاشتراكات، وبيزيده بمتوسط التضخم عن كل سنة (م٢٢) — فلو أجرك اتغير كتير، الرقم الحقيقي يختلف. والمعامل ٤٥ هو معامل سن الستين من الجدول رقم ٥؛ سن استحقاق تاني معناه معامل تاني، والأداة مابتحسبهوش.",
    "note_en": "The sum uses the settlement wage you type. The law works that wage out as the monthly average of the wages contributions were paid on, raised by average inflation for each year (art 22), so if your wage moved a lot the real figure differs. The factor of 45 is the age-60 factor from Table 5; any other entitlement age has a different factor, and this tool does not guess it.",
    "prose_ar": "المعاش مش نسبة ثابتة من آخر أجر: القانون ١٤٨ لسنة ٢٠١٩ بيحسبه بأجر التسوية × سنوات الاشتراك ÷ معامل السن، وبسقف ٨٠٪ من أجر التسوية، وبأرضية ٦٥٪ من الحد الأدنى لأجر الاشتراك (١٬٧٥٥ جنيه في ٢٠٢٦). والسن ٦٠ للعاملين لدى الغير و٦٥ لأصحاب الأعمال والعمالة غير المنتظمة، مع توحيد عند ٦٥ من ١ يوليو ٢٠٤٠ بقرار من رئيس الوزراء — والقرار ده لسه ماطلعش، فمفيش جدول مراحل منشور.",
    "prose_en": "A pension is not a fixed share of your last wage: law 148 of 2019 works it out as the settlement wage × years of contribution ÷ the age factor, capped at 80% of the settlement wage and floored at 65% of the minimum contribution wage (1,755 EGP in 2026). The age is 60 for employees and 65 for the self-employed and informal workers, with a move to 65 from 1 July 2040 by a prime ministerial decree — that decree has not been issued, so no published schedule exists.",
    "after_note": """
      <div class="lawbox"><details>
        <summary><span data-l="ar">نص المواد اللي الحساب مبني عليها — م٢١ و٢٤ وم٢٦ وم١ بند ١٠ وم٤١</span><span data-l="en">The articles behind this: 21, 24, 26, art 1(10) and art 41</span></summary>
        <div class="lawtext">
          <p><b>م٢١ بند ١:</b> «يستحق المعاش ... بلوغ سن الشيخوخة مع توافر مدة اشتراك في تأمين الشيخوخة والعجز والوفاة لا تقل عن ١٢٠ شهرا فعلية على الأقل، وتكون المدة ١٨٠ شهرا فعلية بعد خمس سنوات من تاريخ العمل بهذا القانون.»</p>
          <p><b>م٢٤:</b> «يسوى المعاش عن مدة الاشتراك ... بواقع جزء واحد من المعامل المناظر لسن المؤمن عليه المحدد بالجدول رقم (٥) المرافق لهذا القانون عن كل سنة، بحد أقصى مقداره (٨٠٪) من أجر أو دخل التسوية ... وفى جميع الأحوال، يتعين ألا يزيد إجمالي المعاش على (٨٠٪) من الحد الأقصى لأجر الاشتراك في تاريخ الاستحقاق. وفى حالات استحقاق المعاش وفقا للبنود (١،٢،٣،٤،٥) من المادة (٢١) ... يجب ألا يقل إجمالي المعاش المستحق عن (٦٥٪) من الحد الأدنى لأجر الاشتراك في تاريخ استحقاق المعاش.»</p>
          <p><b>م٢٦ (تعويض الدفعة الواحدة):</b> بيستحق لو المدة أقل من المطلوب، بواقع ١٥٪ من الأجر السنوي عن كل سنة اشتراك.</p>
          <p><b>م١ بند ١٠:</b> سن الشيخوخة «سن الستين بالنسبة للبندين أولاً وثالثاً من المادة (٢)، وسن الخامسة والستين بالنسبة للمؤمن عليهم المشار إليهم بالبندين ثانياً ورابعاً».</p>
          <p><b>م٤١:</b> «يصدر رئيس مجلس الوزراء بناءً على عرض الوزير المختص بالتأمينات قراراً بتوحيد سن الشيخوخة تدريجياً ليكون الخامسة والستين اعتباراً من أول يوليو ٢٠٤٠.»</p>
        </div>
        <p class="src"><span data-l="ar">قانون التأمينات الاجتماعية والمعاشات رقم ١٤٨ لسنة ٢٠١٩، منشور في الجريدة الرسمية ٢٠ أغسطس ٢٠١٩. النص منقول من نص القانون المنشور على موقع الهيئة القومية للتأمين الاجتماعي (nosi.gov.eg). المعامل ٤٥ عند سن الستين هو معامل الجدول رقم ٥، والحد الأدنى والأقصى لأجر الاشتراك لسنة ٢٠٢٦ من بيان الهيئة المنشور — نفس الأرقام اللي حاسبة الراتب بتقراها من rates.js.</span><span data-l="en">Social Insurance and Pensions Law 148 of 2019, published in the Official Gazette on 20 August 2019. Quoted from the law as published by the National Organization for Social Insurance (nosi.gov.eg). The factor of 45 at age 60 is Table 5's factor, and the 2026 minimum and maximum contribution wages come from NOSI's published statement — the same figures the salary calculator reads from rates.js.</span></p>
        <p class="src"><a href="https://fahmqanon.com/laws/148-2019/24" target="_blank" rel="noopener">م٢٤ — قانون ١٤٨ لسنة ٢٠١٩</a> · <a href="https://www.nosi.gov.eg/" target="_blank" rel="noopener">الهيئة القومية للتأمين الاجتماعي</a></p>
      </details></div>
      <p class="src"><span data-l="ar">آخر تحديث للأرقام: ١ يناير ٢٠٢٦ (أجر الاشتراك الأدنى والأقصى) · روجعت الصفحة والمصادر: ٢٦ ديسمبر ٢٠٢٦ · الأرقام بتتغير سنويًا في rates.js بتاريخ السريان.</span><span data-l="en">Figures last updated: 1 January 2026 (minimum and maximum contribution wage) · page and sources reviewed: 26 December 2026 · the yearly figures change in rates.js with their effective date.</span></p>""",
    "js": """
(function(){
var RT=window.TANTAWE_RATES;
function el(id){return document.getElementById(id);}
function n(id){return parseFloat(el(id).value)||0;}
function isEN(){return document.documentElement.lang==="en";}
function N(v){return (Math.round(v*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function run(){
  var wage=n("wage"), years=n("years"), en=isEN();
  var totEl=el("total"), pctEl=el("pct"), facEl=el("factor"), brk=el("brk");
  var S=RT?RT.salary():null;
  if(!S||!wage||!years){totEl.textContent="—";pctEl.textContent="—";facEl.textContent="—";brk.innerHTML="";return;}
  var factor=45, raw=wage*years/factor;
  var capWage=Math.min(wage*0.8, S.insurance.max*0.8);
  var floor=Math.round(S.insurance.min*0.65);
  var pension=Math.max(Math.min(raw,capWage),floor);
  var pct=pension/wage*100;
  totEl.textContent=N(pension)+" "+(en?"EGP":"ج.م");
  pctEl.textContent=(Math.round(pct*10)/10).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1})+"%";
  facEl.textContent=factor;
  var rows=[];
  rows.push([(en?"Settlement wage × years ÷ factor":"أجر التسوية × السنوات ÷ المعامل"),N(wage)+" × "+years+" ÷ "+factor]);
  rows.push([(en?"Before the limits":"قبل الحدود"),N(raw)+(en?" EGP":" ج.م")]);
  if(raw>capWage) rows.push([(en?"80% cap applies":"سقف ٨٠٪"),N(capWage)+(en?" EGP":" ج.م")]);
  if(raw<floor) rows.push([(en?"65% floor applies":"أرضية ٦٥٪ من أدنى أجر اشتراك"),N(floor)+(en?" EGP":" ج.م")]);
  rows.push([(en?"Months of contribution":"عدد شهور الاشتراك"),Math.round(years*12)+(en?" months":" شهر")]);
  var html="";
  rows.forEach(function(r){html+='<li><span>'+r[0]+'</span><b>'+r[1]+'</b></li>';});
  html+='<li class="tot"><span>'+(en?"Pension":"المعاش")+'</span><b>'+N(pension)+' '+(en?"EGP":"ج.م")+'</b></li>';
  brk.innerHTML=html;
  var warn=document.getElementById("warnBox");
  if(!warn){
    warn=document.createElement("p");warn.id="warnBox";warn.className="pn-warn";
    document.querySelector(".tool-card").parentNode.insertBefore(warn,document.querySelector(".tool-card").nextSibling);
  }
  var msgs=[];
  var months=Math.round(years*12);
  if(months<180){
    msgs.push(en?"Under 180 months of contribution the old-age pension is not due at 60; the law pays a lump sum of 15% of the yearly wage for each year of contribution (art 26). The figure above is only what the formula gives, not an entitlement."
                :"أقل من ١٨٠ شهر اشتراك معناها إن معاش الشيخوخة مش مستحق عند الستين — القانون بيدّي تعويض دفعة واحدة بواقع ١٥٪ من الأجر السنوي عن كل سنة اشتراك (م٢٦). الرقم اللي فوق نتيجة المعادلة، مش استحقاق.");
  }else{
    msgs.push(en?"You have the 180 months article 21 asks for since 1 January 2025."
                :"عندك الـ١٨٠ شهر اللي م٢١ بتشترطها من ١ يناير ٢٠٢٥.");
  }
  if(months>=300){
    msgs.push(en?"You also clear the 300 months the early pension asks for, provided the pension is at least 50% of the settlement wage (art 21/6).":"وصلت كمان ٣٠٠ شهر اللي المعاش المبكر بيشترطها، بشرط ألا يقل المعاش عن ٥٠٪ من أجر التسوية (م٢١ بند ٦).");
  }
  msgs.push(en?"Age is 60 for employees and 65 for the self-employed; the move to 65 from 1 July 2040 still needs a prime ministerial decree that has not been issued, so there is no published schedule of steps.":"السن ٦٠ للعاملين لدى الغير و٦٥ لأصحاب الأعمال، والتوحيد عند ٦٥ من ١ يوليو ٢٠٤٠ محتاج قرار من رئيس الوزراء ولسه ماطلعش — فمفيش جدول مراحل منشور.");
  warn.innerHTML=msgs.join("<br>");
}
["wage","years"].forEach(function(id){el(id).addEventListener("input",run);});
document.addEventListener("click",function(e){ if(e.target.closest(".lang-btn")) setTimeout(run,60); });
run();
})();
""",
}



TOOL_BODIES["tools-oldrent"] = {
    "style": """<style id="or-style">
.or-warn{margin:14px 0 0;padding:11px 13px;border-radius:12px;background:var(--accent-wash);border:1px solid var(--accent-line);font-size:13.5px;line-height:1.75}
.or-warn b{color:var(--accent-ink)}
.brk{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:7px}
.brk li{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:15px;line-height:1.65;padding-bottom:8px;border-bottom:1px dashed var(--accent-line)}
.brk li:last-child{border:0;padding-bottom:0}
.brk li span{flex:1 1 auto;min-width:0}
.brk li b{flex:0 0 auto;font:inherit;font-size:16px;font-weight:700;line-height:1.5;color:var(--accent-2)}
.brk li.tot{border-top:1.5px solid var(--accent-line);border-bottom:0;padding-top:10px;font-size:15.5px;font-weight:600}
.yrs{width:100%;border-collapse:collapse;margin-top:12px;font-size:14.5px}
.yrs th,.yrs td{padding:8px 6px;text-align:right;border-bottom:1px dashed var(--accent-line)}
.yrs th{font-weight:600;color:var(--accent-ink);font-size:13px}
.yrs td:last-child,.yrs th:last-child{text-align:left;font-variant-numeric:tabular-nums}
.lawbox{margin-top:20px;border:1px solid var(--accent-line);border-radius:14px;background:var(--accent-wash);padding:0 15px}
.lawbox summary{cursor:pointer;padding:13px 0;font-weight:600;font-size:14.5px;line-height:1.6;list-style:none}
.lawbox summary::-webkit-details-marker{display:none}
.lawbox summary::before{content:"+";display:inline-block;width:18px;font-weight:700;color:var(--accent-2)}
.lawbox details[open] summary::before{content:"−"}
.lawtext{font-size:14px;line-height:1.95;padding-bottom:6px}
.lawtext p{margin:0 0 11px}
.lawtext b{color:var(--accent-ink)}
.src{margin:10px 0 15px;font-size:12.5px;line-height:1.8;color:var(--muted)}
.src a{color:var(--accent-2)}
.legal{margin:18px 0 0;padding:11px 13px;border-radius:12px;border:1px dashed var(--accent-line);font-size:13px;line-height:1.75;color:var(--muted)}
@media(max-width:560px){.brk li,.yrs{font-size:14px}.yrs th,.yrs td{padding:7px 4px}}
</style>""",
    "fields": """
          <div class="field"><label for="kind"><span data-l="ar">نوع المكان</span><span data-l="en">What kind of place</span></label>
            <select id="kind">
              <option value="home" data-ar="سكني" data-en="Residential">سكني</option>
              <option value="biz" data-ar="غير سكني (شخص طبيعي)" data-en="Non-residential (a natural person)">غير سكني (شخص طبيعي)</option>
            </select>
          </div>
          <div class="field"><label for="rent"><span data-l="ar">الإيجار الشهري الحالي (ج.م)</span><span data-l="en">Current monthly rent (EGP)</span></label><input id="rent" type="number" inputmode="decimal" min="0" step="10" value="200"></div>
          <div class="field" id="zoneField" style="grid-column:1/-1"><label for="zone"><span data-l="ar">منطقتك اتقسمت على أنهي فئة؟</span><span data-l="en">Which class is your area?</span></label>
            <select id="zone">
              <option value="prime" data-ar="متميزة" data-en="Prime">متميزة</option>
              <option value="mid" data-ar="متوسطة" data-en="Medium">متوسطة</option>
              <option value="econ" data-ar="اقتصادية" data-en="Economic">اقتصادية</option>
              <option value="unknown" data-ar="لسه ماتقسمتش أو مش عارف" data-en="Not classified yet, or I don't know">لسه ماتقسمتش أو مش عارف</option>
            </select>
          </div>""",
    "out": '<span data-l="ar">الإيجار الجديد</span><span data-l="en">New rent</span> <strong id="total">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="mult">—</b><span data-l="ar">المضاعف المطبق</span><span data-l="en">multiplier applied</span></div>\n'
           '            <div class="stat"><b id="ends">—</b><span data-l="ar">العقد بينتهي</span><span data-l="en">contract ends</span></div>\n'
           '          </div>\n'
           '          <ul class="brk" id="brk"></ul>\n'
           '          <table class="yrs" id="yrs" hidden><thead><tr><th><span data-l="ar">بعد</span><span data-l="en">After</span></th><th><span data-l="ar">+١٥٪</span><span data-l="en">+15%</span></th><th><span data-l="ar">الإيجار</span><span data-l="en">Rent</span></th></tr></thead><tbody></tbody></table>',
    "note_ar": "الحساب على القيمة الإيجارية القانونية السارية عندك، مش على أي مبلغ بتدفعه برّه العقد. ولو منطقتك لسه ماتقسمتش، القانون بيلزمك مؤقتًا بـ٢٥٠ جنيه في الشهر، والفروق تتقسم على أقساط بعد ما قرار المحافظ ينشر — والحاسبة بتعرض الرقمين. ومتنساش: المكان المقفول أكتر من سنة بدون مبرر، أو لو المستأجر يملك وحدة صالحة لنفس الغرض، من أسباب الإخلاء في م٧.",
    "note_en": "The sum uses the legal rent in your contract, not anything you pay outside it. If your area has not been classified yet, the law has you pay 250 EGP a month in the meantime, with the difference settled in instalments once the governor's decision is published, and the tool shows both numbers. Two eviction grounds in article 7 are easy to miss: a place left closed for more than a year without excuse, and a tenant who owns a usable unit for the same purpose.",
    "prose_ar": "قانون ١٦٤ لسنة ٢٠٢٥ غيّر قواعد الإيجار القديم من أول يوم: العقود السكنية بتنتهي بعد ٧ سنين من العمل بالقانون (٥ أغسطس ٢٠٣٢)، وغير السكنية للأشخاص الطبيعية بعد ٥ سنين (٥ أغسطس ٢٠٣٠). والإيجار الجديد مش زيادة صغيرة: ٢٠ مثل في المناطق المتميزة، و١٠ أمثال في المتوسطة والاقتصادية، و٥ أمثال لغير السكني، وبعدها زيادة ١٥٪ كل سنة. اختار حالتك فوق، والحاسبة تقولك الرقم وتواريخه.",
    "prose_en": "Law 164 of 2025 changed the old-rent rules from day one: residential contracts end seven years after it took effect (5 August 2032), and non-residential ones held by natural persons after five (5 August 2030). The new rent is no small rise: 20 times in prime areas, 10 times in medium and economic ones, 5 times for non-residential, then 15% a year. Pick your case above and the calculator gives the figure and its dates.",
    "after_note": """
      <p class="or-warn"><b><span data-l="ar">مش أرقام — حالات بتغيّر الموقف كله (م٧):</span><span data-l="en">Not numbers — cases that change the whole position (art 7):</span></b><br><span data-l="ar">المكان مقفول أكتر من سنة بدون مبرر · المستأجر يملك وحدة صالحة لنفس الغرض · انتهاء المدة. أول اتنين بيدّوا للمالك حق يطلب الإخلاء حتى قبل ٢٠٣٢، ومش ليهم علاقة بالحساب اللي فوق.</span><span data-l="en">A place left closed for over a year without excuse · the tenant owning a usable unit for the same purpose · the term ending. The first two let the owner seek eviction before 2032, and they have nothing to do with the sum above.</span></p>
      <div class="lawbox"><details>
        <summary><span data-l="ar">نص المواد اللي الحساب مبني عليها — ٢ و٣ و٤ و٥ و٦ و٧ و١٠</span><span data-l="en">The articles behind this: 2, 3, 4, 5, 6, 7 and 10</span></summary>
        <div class="lawtext">
          <p><b>م٢:</b> «تنتهى عقود إيجار الأماكن الخاضعة لأحكام هذا القانون لغرض السكني بانتهاء مدة سبع سنوات من تاريخ العمل به، وتنتهى عقود إيجار الأماكن للأشخاص الطبيعية لغير غرض السكنى بانتهاء مدة خمس سنوات من تاريخ العمل به، وذلك كله ما لم يتم التراضي على الإنهاء قبل ذلك.»</p>
          <p><b>م٤:</b> «اعتبارًا من موعد استحقاق الأجرة الشهرية التالية لتاريخ العمل بهذا القانون تكون القيمة الإيجارية القانونية للأماكن المؤجرة لغرض السكني ... والكائنة فى المناطق المتميزة بواقع عشرين مثل القيمة الإيجارية القانونية السارية وبحد أدنى مبلغ مقداره ألف جنيه، وبواقع عشرة أمثال القيمة الإيجارية السارية للأماكن الكائنة بالمنطقتين المتوسطة والاقتصادية وبحد أدنى مبلغ مقداره أربعمائة جنيه للأماكن الكائنة في المناطق المتوسطة، ومائتان وخمسون جنيهًا للأماكن الكائنة فى المناطق الاقتصادية. ويلتزم المستأجر ... لحين انتهاء لجان الحصر ... بسداد الأجرة الشهرية التالية لتاريخ العمل بهذا القانون بواقع مائتين وخمسين جنيهًا شهريًا ...»</p>
          <p><b>م٥:</b> «اعتبارًا من موعد استحقاق الأجرة الشهرية التالية لتاريخ العمل بهذا القانون تكون القيمة الإيجارية القانونية للأماكن المؤجرة للأشخاص الطبيعية لغير غرض السكنى خمسة أمثال القيمة الإيجارية القانونية السارية.»</p>
          <p><b>م٦:</b> «تزاد القيمة الإيجارية المحددة وفقاً للمادتين (٤، ٥) من هذا القانون سنويًا بصفة دورية بنسبة (١٥٪).»</p>
          <p><b>م٧ (أسباب الإخلاء):</b> «... يلتزم المستأجر ... بإخلاء المكان المؤجر ورده إلى المالك ... في نهاية المدة المبينة في المادة (٢) ... أو حال تحقق أى من الحالتين الآتيتين: ١- إذا ثبت ترك المستأجر ... المكان المؤجر مغلقًا لمدة تزيد على سنة دون مبرر. ٢- إذا ثبت أن المستأجر ... يمتلك وحدة سكنية أو غير سكنية ... قابلة للاستخدام فى ذات الغرض المعد من أجله المكان المؤجر.»</p>
          <p><b>م١٠:</b> «ينشر هذا القانون فى الجريدة الرسمية، ويعمل به اعتبارًا من اليوم التالي لتاريخ نشره.»</p>
        </div>
        <p class="src"><span data-l="ar">القانون رقم ١٦٤ لسنة ٢٠٢٥ بشأن بعض الأحكام المتعلقة بقوانين إيجار الأماكن وإعادة تنظيم العلاقة بين المؤجر والمستأجر، منشور في الجريدة الرسمية العدد ٣١ (مكرر) بتاريخ ٤ أغسطس ٢٠٢٥، وسارٍ من ٥ أغسطس ٢٠٢٥. النص منقول حرفيًا من نسخة الجريدة الرسمية المنشورة على موقع محافظة الشرقية. تقسيم المناطق بيصدر بقرار من كل محافظ وينشر في الوقائع المصرية — القاهرة نشرت قرارها ٩٧٨ لسنة ٢٠٢٦ في عدد ٢١ تابع بتاريخ ٢٦ يناير ٢٠٢٦، ومحافظات تانية لسه.</span><span data-l="en">Law 164 of 2025 on tenancy laws and the landlord-tenant relationship, published in the Official Gazette No. 31 (supplement) on 4 August 2025 and in force from 5 August 2025. Quoted from the Gazette copy published on Sharkia governorate's site. Each governor issues the area classification in the Official Gazette; Cairo published its decision 978/2026 on 26 January 2026, other governorates have not all done so.</span></p>
        <p class="src"><a href="https://projects.sharkia.gov.eg/legislations/file/171" target="_blank" rel="noopener">نص القانون ١٦٤ لسنة ٢٠٢٥ — الجريدة الرسمية</a> · <a href="https://lawhub.info/eg/?p=16028" target="_blank" rel="noopener">قرار محافظ القاهرة ٩٧٨ لسنة ٢٠٢٦</a></p>
      </details></div>
      <p class="src"><span data-l="ar">آخر تحديث للأرقام: ٥ أغسطس ٢٠٢٥ (تاريخ العمل بالقانون) · روجعت الصفحة والمصادر: ٢٦ ديسمبر ٢٠٢٦ · المضاعفات والنسبة والحدود كلها في rates.js بتاريخ العمل، ولو اتعدلت الأداة بتتغير من هناك.</span><span data-l="en">Figures last updated: 5 August 2025 (when the law took effect) · page and sources reviewed: 26 December 2026 · the multipliers, the rate and the floors all live in rates.js with the effective date.</span></p>
      <p class="legal"><span data-l="ar">ده حساب مش رأي قانوني. القيمة الإيجارية وحالة المكان وتقسيم المنطقة بتختلف من عقد لعقد، ولو فيه نزاع راجع اتحاد الشاغلين أو محامي قبل أي إجراء.</span><span data-l="en">This is a calculation, not legal advice. The legal rent, the state of the place and its area class differ from contract to contract; for a dispute, ask the tenants' association or a lawyer before acting.</span></p>""",
    "js": """
(function(){
var RT=window.TANTAWE_RATES, OR=RT&&RT.oldrent?RT.oldrent():null;
function el(id){return document.getElementById(id);}
function n(id){return parseFloat(el(id).value)||0;}
function isEN(){return document.documentElement.lang==="en";}
function N(v){return (Math.round(v*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function dateText(iso,en){
  var AR=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  var EN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var p=iso.split("-"), d=parseInt(p[2],10), m=parseInt(p[1],10);
  return en ? (d+" "+EN[m-1]+" "+p[0]) : (d+" "+AR[m-1]+" "+p[0]);
}
function run(){
  var rent=n("rent"), kind=el("kind").value, zone=el("zone").value, en=isEN();
  var totEl=el("total"), multEl=el("mult"), endsEl=el("ends"), brk=el("brk"), tbl=el("yrs");
  if(!OR||!rent){totEl.textContent="—";multEl.textContent="—";endsEl.textContent="—";brk.innerHTML="";tbl.hidden=true;return;}
  var rows=[], mult=0, floor=0, newRent=0, ends="", base=0;
  if(kind==="biz"){
    mult=OR.commercial.multiplier; ends=OR.commercial.endsOn;
    newRent=rent*mult;
    rows.push([(en?"Article 5: five times the legal rent":"م٥: خمسة أمثال القيمة الإيجارية"),"×"+mult]);
  }else if(zone==="unknown"){
    ends=OR.residential.endsOn;
    newRent=Math.max(rent,OR.interim);
    rows.push([(en?"Article 4: 250 EGP a month until the area is classified":"م٤: ٢٥٠ ج في الشهر لحد ما المنطقة تتقسم"),N(OR.interim)+(en?" EGP":" ج.م")]);
  }else{
    mult=OR.residential.multiplier[zone]; floor=OR.residential.floor[zone]; ends=OR.residential.endsOn;
    base=rent*mult;
    newRent=Math.max(base,floor);
    rows.push([(en?"Article 4: multiplier":"م٤: المضاعف"),"×"+mult]);
    if(newRent>base) rows.push([(en?"Floor for this class":"الحد الأدنى للفئة"),N(floor)+(en?" EGP":" ج.م")]);
  }
  totEl.textContent=N(newRent)+" "+(en?"EGP":"ج.م");
  multEl.textContent=mult?("×"+mult):"—";
  endsEl.textContent=dateText(ends,en);
  rows.push([(en?"Ends seven years after 5 Aug 2025":"بينتهي بعد ٧ سنين من ٥ أغسطس ٢٠٢٥"),dateText(ends,en)]);
  var html="";
  rows.forEach(function(r){html+='<li><span>'+r[0]+'</span><b>'+r[1]+'</b></li>';});
  html+='<li class="tot"><span>'+(en?"New monthly rent":"الإيجار الشهري الجديد")+'</span><b>'+N(newRent)+' '+(en?"EGP":"ج.م")+'</b></li>';
  brk.innerHTML=html;
  var body=tbl.tBodies[0], y=0;
  body.innerHTML="";
  for(var i=1;i<=5;i++){
    var v=newRent*Math.pow(1+OR.annual,i);
    var tr=document.createElement("tr");
    tr.innerHTML="<td>"+(en?(i+(i===1?" year":" years")):(i+" سنة"))+"</td><td>"+(Math.round((Math.pow(1+OR.annual,i)-1)*1000)/10)+"%</td><td>"+N(v)+"</td>";
    body.appendChild(tr);
  }
  tbl.hidden=false;
  var warn=document.getElementById("warnBox");
  if(!warn){
    warn=document.createElement("p");warn.id="warnBox";warn.className="or-warn";
    document.querySelector(".tool-card").parentNode.insertBefore(warn,document.querySelector(".tool-card").nextSibling);
  }
  var msgs=[];
  if(kind==="biz"){
    msgs.push(en?"Non-residential lets by a natural person take five times the rent with no area classification and no 250 EGP step; the contract ends five years after 5 August 2025.":"غير السكني للأشخاص الطبيعية بياخد ٥ أمثال من غير تقسيم مناطق ومن غير مرحلة الـ٢٥٠ ج، والعقد بينتهي بعد ٥ سنين من ٥ أغسطس ٢٠٢٥.");
  }else if(zone==="unknown"){
    msgs.push(en?"Until your governor publishes the area classes, article 4 has you pay 250 EGP a month, then the differences in instalments over a period equal to the one they accrued for. The figure above is the interim payment, not the final rent.":"لحد ما محافظك ينشر تقسيم المناطق، م٤ بتحمّلك ٢٥٠ ج في الشهر، وبعدها الفروق على أقساط على مدة مساوية للمدة اللي استحقت عنها. الرقم فوق هو المؤقت، مش الإيجار النهائي.");
  }else{
    msgs.push(en?"The multiplier depends on the class your governor published for your street: prime 20 times, medium and economic 10 times, each with a floor. If the class changes, the rent changes with it.":"المضاعف بيتوقف على الفئة اللي محافظك نشرها لشارعك: متميزة ٢٠ مثل، متوسطة واقتصادية ١٠ أمثال، وكل فئة ليها حد أدنى. لو الفئة اتغيرت الرقم بيتغير معاها.");
  }
  msgs.push(en?"Article 6 raises the rent 15% every year, so the table shows what the same place costs after one to five years.":"م٦ بترفع الإيجار ١٥٪ كل سنة، والجدول بيوريك المكان نفسه بيكلف كام بعد سنة لخمس سنين.");
  warn.innerHTML=msgs.join("<br>");
}
el("kind").addEventListener("change",function(){
  var biz=el("kind").value==="biz";
  el("zoneField").style.display=biz?"none":"";
  run();
});
["rent","zone"].forEach(function(id){el(id).addEventListener("input",run);el(id).addEventListener("change",run);});
document.addEventListener("click",function(e){ if(e.target.closest(".lang-btn")) setTimeout(run,60); });
run();
})();
""",
}



def head_for(t):
    title_ar = t["ar"] + " — TANTAWE"
    title_en = t["en"] + " — TANTAWE"
    url = SITE + "/" + t["slug"]
    ld = {"@context": "https://schema.org", "@type": "WebApplication",
          "name": title_ar, "url": url, "description": t["d_ar"],
          "inLanguage": ["ar", "en"], "applicationCategory": "UtilitiesApplication",
          "operatingSystem": "Any browser", "isAccessibleForFree": True,
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EGP"}}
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
<meta name="author" content="TANTAWE">
{preload}<meta name="theme-color" content="#050b14">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TANTAWE">
<meta property="og:title" content="{ta}">
<meta property="og:description" content="{da}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{site}/og/{slug}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{ta}">
<meta name="twitter:description" content="{da}">
<meta name="twitter:image" content="{site}/og/{slug}.jpg">
<script type="application/ld+json">{ld}</script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-16.png" sizes="16x16" type="image/png">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/fonts.css">
<link rel="stylesheet" href="/styles.css">
<script>document.documentElement.classList.add("js");window.__mtFallback=setTimeout(function(){{document.documentElement.classList.add("reveal-all")}},2600);</script>
<noscript><style>.reveal{{opacity:1 !important;transform:none !important}}</style></noscript>
</head>
""".format(ta=title_ar, te=title_en, da=t["d_ar"], de=t["d_en"], url=url,
           site=SITE, preload=PRELOADS, ld=json.dumps(ld, ensure_ascii=False), slug=t["slug"])


TOOL_BODIES["tools-salary"] = {
    "fields": """
          <div class="field"><label for="gross"><span data-l="ar">الراتب الإجمالي في الشهر</span><span data-l="en">Gross salary per month</span></label><input id="gross" type="number" inputmode="decimal" value="10000"></div>""",
    "out": '<span data-l="ar">الصافي في الشهر</span><span data-l="en">Net per month</span> <strong id="net">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="ins">0</b><span data-l="ar">تأمينات الموظف</span><span data-l="en">employee insurance</span></div>\n'
           '            <div class="stat"><b id="tax">0</b><span data-l="ar">ضريبة المرتبات</span><span data-l="en">salary tax</span></div>\n'
           '            <div class="stat"><b id="mar">0</b><span data-l="ar">صندوق الشهداء</span><span data-l="en">martyrs fund</span></div>\n'
           '            <div class="stat"><b id="emg">0</b><span data-l="ar">صندوق الطوارئ (على صاحب العمل)</span><span data-l="en">emergency fund (employer pays)</span></div>\n'
           '            <div class="stat"><b id="ynet">0</b><span data-l="ar">الصافي في السنة</span><span data-l="en">net per year</span></div>\n'
           '          </div>',
    "note_ar": "الصافي بعد التأمينات وضريبة المرتبات ورسم الشهداء. الأرقام الرسمية بتتحدّث لوحدها بالتاريخ: أجر الاشتراك التأميني وحصة الموظف من الهيئة القومية للتأمين الاجتماعي، وشرائح الضريبة والإعفاء الشخصي من قانون ٧ لسنة ٢٠٢٤ — والحاسبة بتقرأ سنة الجهاز بتوقيت القاهرة. وقاعدة مهمة: فوق ٦٠٠ ألف جنيه صافي دخل سنوي، القانون ٧ لسنة ٢٠٢٤ بيسقط الشرائح الأقل — يعني مفيش شريحة ٠٪، والحساب بيبدأ من الشريحة اللي عمود دخلك بيحددها. والقانون فيه قفزة على الحدود: عند ٦٠٠ ألف بالظبط الضريبة السنوية ١٢٤٬٧٥٠ جنيه، وبجنيه واحد أكتر بتبقى ١٢٨٬٧٥٠ — ونفس الحكاية عند ١٬٢٠٠٬٠٠٠ (فرق ١٠ آلاف). ده شكل القانون نفسه، مش خطأ في الحساب.",
    "note_en": "Net is after insurance, salary tax and the martyrs fund. The official figures update by date on their own: the insurable wage and employee share from the National Organization for Social Insurance, and the tax bands and personal exemption from Law 7 of 2024 - the calculator reads the device year in Cairo time. One rule matters: above EGP 600,000 of annual net income, Law 7 of 2024 drops the lower bands - there is no 0% slice, and the calculation starts at the band your income column sets. The law also has a cliff at the boundaries: at exactly 600,000 the annual tax is 124,750 and one pound more makes it 128,750, and the same happens at 1,200,000 (a 10,000 jump). That is the shape of the law, not a calculation error.",
    "after_note": '      <p class="tool-note" id="funds-line"></p>\n      <p class="tool-note" id="rates-line"></p>\n',
    "body_html": """
<h2>قبل أي ضريبة: من المرتب الشهري للدخل السنوي</h2>
<p>ضريبة المرتبات في مصر مش نسبة واحدة تتخصم من الرقم اللي في العقد. القانون بيحوّل المرتب الشهري لدخل سنوي، بيخصم منه التأمينات الاجتماعية والإعفاء الشخصي، وبعدها بيطبّق جدول المادة ٨ من قانون الضريبة على الدخل ٩١ لسنة ٢٠٠٥ بالشكل اللي عدّله القانون ٧ لسنة ٢٠٢٤. الترتيب ده هو اللي بيحدد الرقم، ولما خطوة واحدة بتتغيّر النتيجة بتختلف بمئات الجنيهات.</p>
<p>الخطوات بالترتيب:</p>
<ul>
<li><b>الدخل السنوي</b> = المرتب الإجمالي × ١٢.</li>
<li><b>حصة التأمينات</b> = ١١٪ من أجر الاشتراك. وأجر الاشتراك مش بالضرورة مرتبك: ليه حد أدنى ٢٧٠٠ جنيه وحد أقصى ١٦٧٠٠ جنيه في ٢٠٢٦ حسب بيان الهيئة القومية للتأمين الاجتماعي. يعني أقصى حصة شهرية ١٨٣٧ جنيه، ومهما زاد المرتب فوق السقف الحصة بتفضل ثابتة.</li>
<li><b>الإعفاء الشخصي</b> = ٢٠٠٠٠ جنيه في السنة، بيتخصم من الدخل بعد التأمينات، مش من الضريبة نفسها.</li>
<li><b>الأساس الخاضع للضريبة</b> = (المرتب الإجمالي − التأمينات) × ١٢ − ٢٠٠٠٠.</li>
<li><b>رسم صندوق الشهداء</b> = ٠٫٠٥٪ من المرتب الإجمالي، بيتخصم من الصافي ومش بيدخل في الأساس الخاضع.</li>
</ul>
<p>مثال بمرتب ١٠٠٠٠ جنيه: التأمينات ١١٠٠ جنيه، لأن ١١٪ من ١٠٠٠٠ وهي تحت السقف. الأساس السنوي = (١٠٠٠٠ − ١١٠٠) × ١٢ − ٢٠٠٠٠ = ٨٦٨٠٠ جنيه. الضريبة على الرقم ده ٧١١٠ جنيه في السنة، يعني ٥٩٢٫٥٠ جنيه في الشهر. الصافي ٨٣٠٢٫٥٠ جنيه قبل أي خصومات تانية زي السلف أو التأمين الخاص.</p>
<p>الحاسبة فوق بتقرّب الأساس لأقرب ١٠ جنيه لتحت قبل ما تطبّق الشرائح، وده اللي بتعمله برامج المرتبات عادةً عشان الكسور ما تتراكمش على مدار السنة.</p>

<h2>الشرائح الست اللي بيتحسب عليها الأساس</h2>
<p>الأساس السنوي بيتقسم شرائح، وكل نسبة بتتطبق على الجزء اللي جوه شريحتها بس:</p>
<div class="art-table" role="region" tabindex="0" aria-label="شرائح ضريبة المرتبات في مصر بعد القانون ٧ لسنة ٢٠٢٤"><table><thead><tr><th scope="col">الشريحة السنوية</th><th scope="col">النسبة</th><th scope="col">الحد الأعلى للشريحة</th></tr></thead><tbody><tr><td>الأولى</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٠٪</td><td>٤٠٠٠٠ جنيه</td></tr><tr><td>التانية</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٠٪</td><td>٥٥٠٠٠ جنيه</td></tr><tr><td>التالتة</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٥٪</td><td>٧٠٠٠٠ جنيه</td></tr><tr><td>الرابعة</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٠٪</td><td>٢٠٠٠٠٠ جنيه</td></tr><tr><td>الخامسة</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٢٫٥٪</td><td>٤٠٠٠٠٠ جنيه</td></tr><tr><td>السادسة</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٥٪</td><td>١٢٠٠٠٠٠ جنيه</td></tr><tr><td>السابعة</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٧٫٥٪</td><td>ما زاد على ١٢٠٠٠٠٠</td></tr></tbody></table></div>
<p>مثال بمرتب ٣٠٠٠٠ جنيه: التأمينات ١٨٣٧ جنيه لأن المرتب فوق سقف أجر الاشتراك. الأساس = (٣٠٠٠٠ − ١٨٣٧) × ١٢ − ٢٠٠٠٠ = ٣١٧٩٥٠ جنيه. الحساب: ٤٠٠٠٠ × ٠٪ = ٠، و١٥٠٠٠ × ١٠٪ = ١٥٠٠، و١٥٠٠٠ × ١٥٪ = ٢٢٥٠، و١٣٠٠٠٠ × ٢٠٪ = ٢٦٠٠٠، و١١٧٩٥٠ × ٢٢٫٥٪ = ٢٦٥٣٨٫٧٥. الإجمالي ٥٦٢٨٨٫٧٥ جنيه في السنة، يعني ٤٦٩٠٫٧٣ جنيه في الشهر، والصافي ٢٣٤٥٧٫٢٧ جنيه.</p>

<h2>قاعدة العمود: فوق ٦٠٠ ألف جنيه الشرائح الأقل بتسقط</h2>
<p>هنا الجزء اللي أغلب الحاسبات بتفوته. المادة ٨ مش جدول شرائح واحد، دي <b>جدول بستة أعمدة</b>، والعمود اللي بيتطبق بيتحدد بصافي الدخل السنوي نفسه. وكل عمود أعلى بيسقط الشريحة اللي تحته خالص — مش بيقصّها، بيشيلها.</p>
<div class="art-table" role="region" tabindex="0" aria-label="أعمدة المادة ٨: العمود بيتحدد بصافي الدخل السنوي"><table><thead><tr><th scope="col">صافي الدخل السنوي</th><th scope="col">أول شريحة في العمود</th><th scope="col">نسبتها</th></tr></thead><tbody><tr><td>لحد ٦٠٠٠٠٠</td><td>١ – ٤٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٠٪</td></tr><tr><td>٦٠٠٠٠١ – ٧٠٠٠٠٠</td><td>١ – ٥٥٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٠٪</td></tr><tr><td>٧٠٠٠٠١ – ٨٠٠٠٠٠</td><td>١ – ٧٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٥٪</td></tr><tr><td>٨٠٠٠٠١ – ٩٠٠٠٠٠</td><td>١ – ٢٠٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٠٪</td></tr><tr><td>٩٠٠٠٠١ – ١٢٠٠٠٠٠</td><td>١ – ٤٠٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٢٫٥٪</td></tr><tr><td>أكثر من ١٢٠٠٠٠٠</td><td>١ – ١٢٠٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٥٪</td></tr></tbody></table></div>
<p>يعني اللي أساسه السنوي ٦٣٠٠٠٠ جنيه مش بيدفع ٠٪ على أول ٤٠٠٠٠. عموده «٦٠٠٠٠١ – ٧٠٠٠٠٠»، وأول شريحة فيه ١٠٪ لحد ٥٥٠٠٠. الحساب بيطلع: ٥٥٠٠٠ × ١٠٪ = ٥٥٠٠، و١٥٠٠٠ × ١٥٪ = ٢٢٥٠، و١٣٠٠٠٠ × ٢٠٪ = ٢٦٠٠٠، و٢٠٠٠٠٠ × ٢٢٫٥٪ = ٤٥٠٠٠، و٢٣٠٠٠٠ × ٢٥٪ = ٥٧٥٠٠. الإجمالي <b>١٣٦٢٥٠ جنيه</b>. لو حسبتها بالشرائح المتدرجة العادية تطلع ١٣٢٢٥٠ — <b>فرق ٤٠٠٠ جنيه في السنة</b>.</p>
<p>والمرتب الشهري بيدخل في القاعدة دي أسرع مما يتوقع الناس: مرتب ٦٠٠٠٠ جنيه شهريًا أساسه السنوي ٦٧٧٩٥٠، يعني داخل العمود التاني، وضريبته ١٤٨٢٣٧٫٥٠ جنيه في السنة، يعني ١٢٣٥٣٫١٣ جنيه في الشهر، والصافي ٤٥٧٧٩٫٨٨ جنيه.</p>

<h2>القفزة على الحدود: جنيه واحد بيفرق ٤٠٠٠ جنيه</h2>
<p>لأن العمود بيتغيّر عند رقم محدد، فيه قفزة عند كل حد من حدود الأعمدة:</p>
<ul>
<li>أساس سنوي ٦٠٠٠٠٠ بالظبط ← ضريبة سنوية <b>١٢٤٧٥٠</b> جنيه.</li>
<li>أساس ٦٠٠٠٠١، جنيه واحد أكتر ← <b>١٢٨٧٥٠٫٢٥</b> جنيه. الفرق ٤٠٠٠٫٢٥ جنيه.</li>
<li>أساس ١٢٠٠٠٠٠ بالظبط ← <b>٢٩٠٠٠٠</b> جنيه.</li>
<li>أساس ١٢٠٠٠٠١ ← <b>٣٠٠٠٠٠٫٢٨</b> جنيه. الفرق ١٠٠٠٠٫٢٨ جنيه.</li>
</ul>
<p>ده مش خطأ حسابي ولا مبالغة في الحاسبة: ده أثر مباشر لبنية الجدول نفسه. اللي بيخطط لمكافأة آخر السنة أو لزيادة قريبة من الحد محتاج يشوف الرقم ده قبل ما يقرر، لأن الزيادة اللي بتنقلك للعمود الأعلى بتغيّر حساب السنة كلها، مش الجزء الزيادة بس.</p>

<h2>أمثلة على مراتب مختلفة</h2>
<p>الأرقام دي محسوبة بنفس قواعد الحاسبة فوق، من غير أي خصومات تانية:</p>
<div class="art-table" role="region" tabindex="0" aria-label="أمثلة على الضريبة والصافي لمرتبات مختلفة"><table><thead><tr><th scope="col">المرتب الإجمالي</th><th scope="col">الضريبة في الشهر</th><th scope="col">الصافي في الشهر</th></tr></thead><tbody><tr><td>٦٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٣٤٫٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٥٣٠٣٫٠٠</td></tr><tr><td>١٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٥٩٢٫٥٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٨٣٠٢٫٥٠</td></tr><tr><td>١٥٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٤٨٢٫٥٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١١٨٦٠٫٠٠</td></tr><tr><td>٢٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٤٤٥٫٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٥٧٠٨٫٠٠</td></tr><tr><td>٣٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٤٦٩٠٫٧٣</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٣٤٥٧٫٢٧</td></tr><tr><td>٥٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٩٥١٩٫٧٩</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٣٨٦١٨٫٢١</td></tr><tr><td>٦٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">١٢٣٥٣٫١٣</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٤٥٧٧٩٫٨٨</td></tr><tr><td>١٠٠٠٠٠</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٢٣٢٩٠٫٦٣</td><td style="font-size:1.22em;font-weight:800;font-variant-numeric:tabular-nums">٧٤٨٢٢٫٣٨</td></tr></tbody></table></div>
<p>لاحظ إن القفزة بين ٥٠٠٠٠ و٦٠٠٠٠ مش خطية: الضريبة بتزيد ٢٨٣٣ جنيه في الشهر لما المرتب يزيد ١٠٠٠٠، لأن المرتب ده بينقل الأساس للعمود التاني.</p>

<h2>مين مش متأثر خالص</h2>
<p>الأغلبية تحت الحد الأول. أي أساس سنوي ٦٠٠٠٠٠ جنيه أو أقل بيقع في العمود الأول، والشرائح كاملة بتتطبق من ٠٪. بالمرتب الإجمالي الشهري، ده يعني لحد حوالي ٥٣٥٠٠ جنيه. اللي فوق الرقم ده هو اللي بيبدأ يحس بقاعدة العمود.</p>
<p>وفيه أخطاء شائعة بتغيّر النتيجة:
- حساب الضريبة على المرتب الإجمالي قبل خصم التأمينات.
- حساب ١١٪ على المرتب كله من غير سقف أجر الاشتراك ١٦٧٠٠.
- افتراض إن ٢٧٫٥٪ بتتطبق على الدخل كله بدل الجزء اللي فوق ١٢٠٠٠٠٠.
- افتراض إن الإعفاء الشخصي بيتخصم من الضريبة، وهو بيتخصم من الدخل.
- نسيان إن رسم صندوق الشهداء بيتخصم من الصافي، ومش جزء من الأساس الخاضع.</p>

<h2>أجر الاشتراك مش المرتب: السقف اللي بيوقف الـ١١٪</h2>
<p>الفرق بين «المرتب» و«أجر الاشتراك» هو أهم رقم في الحسبة ومحدش بياخد باله منه. الهيئة القومية للتأمين الاجتماعي بتحدد كل سنة حد أدنى وحد أقصى لأجر الاشتراك، والـ١١٪ بتتحسب على الرقم ده مش على مرتبك. في ٢٠٢٦ الحد الأدنى ٢٧٠٠ جنيه والحد الأقصى ١٦٧٠٠ جنيه.</p>
<p>يعني: مرتب ٢٠٠٠ جنيه شهريًا بيتحسب على ٢٧٠٠، مش على ٢٠٠٠، فحصة التأمينات ٢٩٧ جنيه مش ٢٢٠. ومرتب ٣٠٠٠٠ ومرتب ١٠٠٠٠٠ الاتنين بيتحسبوا على ١٦٧٠٠، فالاتنين بيدفعوا ١٨٣٧ جنيه بالظبط. اللي مرتبه ١٠٠ ألف مش بيدفع ١١٠٠٠ جنيه تأمينات زي ما الناس بتفتكر — بيدفع نفس حصة اللي مرتبه ١٦٧٠٠، والفرق بيظهر في الضريبة اللي بتزيد، مش في التأمينات.</p>
<p>الحصة نفسها ١١٪ في ٢٠٢٦، مقسومة على تأمين الشيخوخة والعجز والوفاة، ومكافأة نهاية الخدمة، والتأمين ضد المرض. وصاحب العمل بيدفع حصة تانية منفصلة (١٨٫٧٥٪) مش بتتخصم من مرتبك، وكمان ١٪ صندوق طوارئ على المنشأة مش على العامل — الرقم ده بيظهر في الحاسبة للعلم، ومش بيدخل في الصافي.</p>

<h2>ليه رقم كشف المرتب بيختلف عن الحاسبة</h2>
<p>الحاسبة بتطلع الصافي بعد التأمينات والضريبة ورسم الشهداء بس. كشف المرتب الحقيقي فيه بنود تانية بتخصم قبل الضريبة أو بعده، وأشهرها اشتراكات صناديق التأمين الخاصة وأقساط التأمين على الحياة: مصلحة الضرائب بتسمح بخصمها قبل حساب الضريبة بشرط ألا يزيد مجموعها على ١٥٪ من صافي الدخل أو ١٠٠٠٠ جنيه، أيهما أقل. يعني لو بتدفع قسط تأمين سنوي، الأساس الخاضع بيقل، والضريبة بتقل معاه.</p>
<p>وفيه فروق تانية مش ضريبية أصلًا: السلف، والجزاءات، وبدل الانتقال، والتأمين الطبي، وأي خصم إداري. الحاسبة مش بتعرفها، عشان كده رقمها «قبل أي خصومات تانية» — وده مكتوب فوقها. الفرق بين الرقمين مش خطأ في أي منهما، هو فرق في اللي اتحسب.</p>
<p>وفيه نقطة توقيت: القانون بيحسب الضريبة سنويًا، وبرامج المرتبات بتقسمها على ١٢ شهر. عشان كده مكافأة كبيرة في شهر واحد بتغيّر حساب الشهور اللي بعده، لأن الأساس السنوي التراكمي بيتغيّر — وده اللي بيفسّر مرتبات بتنقص في شهر المكافأة.</p>

<h2>المصادر</h2>
<ul>
<li><a href="https://www.eta.gov.eg/sites/default/files/2024-03/law_no.7-2024.pdf" target="_blank" rel="noopener">مصلحة الضرائب المصرية — قانون ٧ لسنة ٢٠٢٤ المعدّل لقانون الضريبة على الدخل</a></li>
<li><a href="https://gafiadmin.gafi.gov.eg/media/ek4pltzz/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D8%B6%D8%B1%D9%8A%D8%A8%D8%A9-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%AF%D8%AE%D9%84-%D8%B1%D9%82%D9%85-7-%D9%84%D8%B3%D9%86%D8%A9-2024.pdf" target="_blank" rel="noopener">نص القانون ٧ لسنة ٢٠٢٤ — الهيئة العامة للاستثمار</a></li>
<li><a href="https://taxsummaries.pwc.com/egypt/individual/taxes-on-personal-income" target="_blank" rel="noopener">PwC — Egypt: taxes on personal income</a></li>
<li><a href="https://www.deloitte.com/middle-east/en/services/tax/perspectives/amendment-to-tax-brackets-and-annual-personal-exemption.html" target="_blank" rel="noopener">Deloitte — تعديل شرائح الضريبة والإعفاء الشخصي السنوي</a></li>
<li><a href="https://www.nosi.gov.eg/ar/News/Pages/2025-11-30.aspx" target="_blank" rel="noopener">الهيئة القومية للتأمين الاجتماعي — رفع الحدين الأدنى والأقصى لأجر الاشتراك من يناير ٢٠٢٦</a></li>
</ul>
""",
    "prose_ar": "",
    "prose_en": "",
    "js": """
(function(){
var F=window.TANTAWE_RATES, S=F&&F.salary?F.salary():null;
if(!S){return;}
var INS=S.insurance, TAX=S.tax, MIN=INS.min, MAX=INS.max, RATE=INS.employee, EX=TAX.exemption, B=TAX.bands, MAR=TAX.martyrs, EMG=(S.emergency?S.emergency.rate:0.01);
var COLS=[[600000,0],[700000,1],[800000,2],[900000,3],[1200000,4],[1e15,5]];function tax(a){if(!(a>0))return 0;var s=0,i;for(i=0;i<COLS.length;i++){if(a<=COLS[i][0]){s=COLS[i][1];break;}}var t=0,p=0;for(i=s;i<B.length;i++){var cap=B[i][0],r=B[i][1];if(a>p){t+=(Math.min(a,cap)-p)*r;p=cap;}else break;}return t;}
function n2(v){return (Math.round(v*100)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
function run(){
 var g=parseFloat(document.getElementById('gross').value)||0;
 var ins=Math.min(Math.max(g,MIN),MAX)*RATE;
 var emg=Math.min(Math.max(g,MIN),MAX)*EMG;
 var mar=g*MAR;
 var ann=Math.floor(((g-ins)*12-EX)/10)*10;
 var yr=ann>0?tax(ann):0;
 var mt=yr/12;
 var net=g-ins-mar-mt;
 document.getElementById('net').textContent=n2(net);
 document.getElementById('ins').textContent=n2(ins);
 document.getElementById('tax').textContent=n2(mt);
 document.getElementById('mar').textContent=n2(mar);
 document.getElementById('emg').textContent=n2(emg);
 renderFunds(g);
 document.getElementById('ynet').textContent=n2(net*12);
}
document.getElementById('gross').addEventListener('input',run);
run();
function dg(s){return String(s).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];}).replace('.', '٫');}
function money(n,ar){var s=n.toLocaleString('en-US');return ar?dg(s).replace(/,/g,'٬'):s;}
function pct(r,ar){var s=Math.round(r*10000)/100;return ar?dg(String(s)):String(s);}
function arDate(iso){var p=iso.split('-'),M=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 return dg(+p[2])+' '+M[(+p[1])-1]+' '+dg(+p[0]);}
function enDate(iso){var p=iso.split('-'),M=['January','February','March','April','May','June','July','August','September','October','November','December'];
 return (+p[2])+' '+M[(+p[1])-1]+' '+p[0];}
var el=document.getElementById('rates-line');
if(el){
 var ef=S.effectiveFrom, src=S.source.url;
 var a,en;
 if(S.current){
  a='<b>أرقام '+dg(S.year)+'</b> · سارية من '+arDate(ef)+' — أجر الاشتراك من '+money(MIN,1)+' لـ'+money(MAX,1)+' جنيه · حصة الموظف '+pct(RATE,1)+'٪ ('+S.share.ar+') · رسم الشهداء '+pct(MAR,1)+'٪';
  en='<b>'+S.year+' figures</b>, effective '+enDate(ef)+' — insurable wage '+money(MIN,0)+' to '+money(MAX,0)+' EGP · employee share '+pct(RATE,0)+'% ('+S.share.en+') · martyrs fund '+pct(MAR,0)+'%';
 }else{
  a='الأرقام اللي فوق لسنة '+dg(S.year)+' — أرقام '+dg(F.year())+' لسه ماتحدّثتش. راجع الهيئة القومية للتأمين الاجتماعي قبل ما تعتمد الرقم.';
  en='These are the '+S.year+' figures — '+F.year()+' figures have not been added yet. Check the social insurance authority before relying on them.';
  el.style.cssText='background:#fff6e0;border:1px solid #e6c56b;color:#6b4d00;border-radius:12px;padding:10px 12px;line-height:1.8';
 }
 el.innerHTML='<span data-l="ar">'+a+' · <a href="'+src+'" target="_blank" rel="noopener noreferrer">المصدر</a></span>'+
              '<span data-l="en">'+en+' · <a href="'+src+'" target="_blank" rel="noopener noreferrer">source</a></span>';

function renderFunds(g){
var fl=document.getElementById('funds-line');
if(fl&&S.emergency){
 var es=S.emergencySource||{};
 var fa='<b>صندوق إعانات الطوارئ ١٪</b> على أجر الاشتراك بيتحمّله <b>صاحب العمل</b> مش الموظف — '+pct(EMG,1)+'٪ من أجر الاشتراك ('+money(Math.min(Math.max((g||0),MIN),MAX),1)+' جنيه في حالتك) وبتتضاف على تكلفة الشركة، مابتنقصش من الصافي. بعض حاسبات الرواتب بتخصمها من الموظف وده غلط: القانون بيحمّلها على المنشأة.';
 var fe='<b>Emergency fund 1%</b> of the insurable wage is paid by the <b>employer</b>, not deducted from the worker — '+pct(EMG,0)+'% ('+money(Math.min(Math.max((g||0),MIN),MAX),0)+' EGP on your salary) and it adds to the company cost, it does not reduce the net. Some payroll calculators deduct it from the worker; that is wrong.';
 if(es.url){fa+=' <a href="'+es.url+'" target="_blank" rel="noopener noreferrer">المصدر</a>';fe+=' <a href="'+es.url+'" target="_blank" rel="noopener noreferrer">source</a>';}
 fa+=' ولو أجرك الأساسي أقل من إجمالي راتبك، الخصم الحقيقي أقل من كده — الحاسبة بتاخد رقم واحد ومابتسألش عن الأساسي، فالحساب على الإجمالي تقدير مش حقيقة.';
 fe+=' If your basic wage is lower than your gross, the real figure is lower: the calculator takes one number and does not ask for the basic wage, so this is an estimate.';
 fl.innerHTML='<span data-l="ar">'+fa+'</span><span data-l="en">'+fe+'</span>';
}
}
renderFunds(parseFloat(document.getElementById('gross').value)||0);
}
})();
""",
}

TOOL_BODIES["tools-hijri"] = {
    "fields": """
          <div class="field" style="grid-column:1/-1"><label for="gd"><span data-l="ar">التاريخ الميلادي</span><span data-l="en">Gregorian date</span></label><input id="gd" type="date"></div>
          <div class="field"><label for="hd"><span data-l="ar">اليوم الهجري</span><span data-l="en">Hijri day</span></label><input id="hd" type="number" inputmode="numeric" min="1" max="30" value="1"></div>
          <div class="field"><label for="hm"><span data-l="ar">الشهر الهجري</span><span data-l="en">Hijri month</span></label><select id="hm">__MONTHS__</select></div>
          <div class="field"><label for="hy"><span data-l="ar">السنة الهجرية</span><span data-l="en">Hijri year</span></label><input id="hy" type="number" inputmode="numeric" min="1200" max="1600" value="1447"></div>""",
    "out": '<span data-l="ar">التاريخ الهجري</span><span data-l="en">Hijri date</span> <strong id="hout">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="gout">—</b><span data-l="ar">الميلادي</span><span data-l="en">Gregorian</span></div>\n'
           '            <div class="stat"><b id="dout">—</b><span data-l="ar">اليوم</span><span data-l="en">Weekday</span></div>\n'
           '          </div>',
    "note_ar": "التقويم الهجري بأم القرى.",
    "note_en": "Hijri dates follow Umm al-Qura.",
    "prose_ar": "",
    "prose_en": "",
    "js": """
(function(){
var MA=["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
var ME=["Muharram","Safar","Rabi I","Rabi II","Jumada I","Jumada II","Rajab","Sha'ban","Ramadan","Shawwal","Dhu al-Qi'dah","Dhu al-Hijjah"];
var HF=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});
function P(d){var o={};HF.formatToParts(d).forEach(function(p){if(p.type!=='literal')o[p.type]=p.value;});return {y:+o.year,m:+o.month,d:+o.day};}
function U(y,m,d){return new Date(Date.UTC(y,m-1,d,12));}
function en(){return document.documentElement.lang==='en';}
function pad(n){return n<10?'0'+n:''+n;}
function h2g(hy,hm,hd){
 var lo=U(1900,1,1).getTime(),hi=U(2170,1,1).getTime(),mid,p;
 while(hi-lo>86400000){
  mid=Math.floor((lo+hi)/2/86400000)*86400000;
  p=P(new Date(mid));
  if(p.y<hy||(p.y===hy&&(p.m<hm||(p.m===hm&&p.d<hd))))lo=mid+86400000;else hi=mid;
 }
 return new Date(hi);
}
function paint(g){
 var h=P(g);
 document.getElementById('hout').textContent=h.d+' '+(en()?ME[h.m-1]:MA[h.m-1])+' '+h.y+(en()?' AH':' هـ');
 document.getElementById('gout').textContent=g.toLocaleDateString(en()?'en-GB':'ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
 document.getElementById('dout').textContent=g.toLocaleDateString(en()?'en-GB':'ar-EG-u-nu-latn',{weekday:'long',timeZone:'UTC'});
 document.getElementById('hd').value=h.d;
 document.getElementById('hm').value=h.m;
 document.getElementById('hy').value=h.y;
 document.getElementById('gd').value=g.getUTCFullYear()+'-'+pad(g.getUTCMonth()+1)+'-'+pad(g.getUTCDate());
}
function fromGreg(){
 var v=document.getElementById('gd').value;
 if(!v){var t=new Date();v=t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate());document.getElementById('gd').value=v;}
 var a=v.split('-');
 paint(U(+a[0],+a[1],+a[2]));
}
function fromHijri(){
 var d=parseInt(document.getElementById('hd').value,10)||1;
 var m=parseInt(document.getElementById('hm').value,10)||1;
 var y=parseInt(document.getElementById('hy').value,10)||1447;
 paint(h2g(y,m,d));
}
function localizeMonths(){var e=en();Array.prototype.forEach.call(document.getElementById('hm').options,function(o){o.textContent=e?o.getAttribute('data-en'):o.getAttribute('data-ar');});}
document.getElementById('gd').addEventListener('input',fromGreg);
['hd','hm','hy'].forEach(function(id){document.getElementById(id).addEventListener('input',fromHijri);document.getElementById(id).addEventListener('change',fromHijri);});
Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'),function(b){b.addEventListener('click',function(){setTimeout(function(){localizeMonths();var v=document.getElementById('gd').value;if(v){var a=v.split('-');paint(U(+a[0],+a[1],+a[2]));}},30);});});
localizeMonths();fromGreg();})();
""",
}
_HM = "".join('<option value="%d" data-ar="%s" data-en="%s">%s</option>' % (i + 1, ar, en, ar)
              for i, (ar, en) in enumerate([
                  ("محرم", "Muharram"), ("صفر", "Safar"), ("ربيع الأول", "Rabi I"),
                  ("ربيع الآخر", "Rabi II"), ("جمادى الأولى", "Jumada I"),
                  ("جمادى الآخرة", "Jumada II"), ("رجب", "Rajab"), ("شعبان", "Sha'ban"),
                  ("رمضان", "Ramadan"), ("شوال", "Shawwal"), ("ذو القعدة", "Dhu al-Qi'dah"),
                  ("ذو الحجة", "Dhu al-Hijjah")]))
TOOL_BODIES["tools-hijri"]["fields"] = TOOL_BODIES["tools-hijri"]["fields"].replace("__MONTHS__", _HM)



def build_tool_pages():
    made = []
    for t in NEW_TOOLS:
        if t.get("path") or t["slug"] not in TOOL_BODIES:
            continue  # a page that lives in its own folder is written by hand
        b = TOOL_BODIES[t["slug"]]
        ic = icon_svg(t["slug"], cls="tool-ic")
        fields = b["fields"] + ("\n" + b["extra_field"] if b.get("extra_field") else "")
        prose = ""
        if b.get("body_html"):
            prose += ('      <div class="prose art-prose" style="margin-top:34px">\n'
                      + b["body_html"] + '      </div>\n')
        if b.get("prose_ar") or b.get("prose_en"):
            prose = ('      <div class="prose art-prose" style="margin-top:34px">\n'
                     '        <p><span data-l="ar">%s</span><span data-l="en">%s</span></p>\n'
                     '      </div>\n' % (b["prose_ar"], b["prose_en"]))
        part1 = ('<main id="main">\n'
                 '  <div class="page-head tool-page">\n    <div class="wrap">\n'
                 '      <div class="tool-head">\n'
                 '        <span class="tool-badge" aria-hidden="true">%s</span>\n'
                 '        <div>\n'
                 '          <p class="tool-kicker"><span data-l="ar">أداة</span><span data-l="en">Tool</span></p>\n'
                 '          <h1 class="tool-h1"><span data-l="ar">%s</span><span data-l="en">%s</span></h1>\n'
                 '          <p class="tool-sub"><span data-l="ar">%s</span><span data-l="en">%s</span></p>\n'
                 '        </div>\n      </div>\n'
                 '    </div>\n  </div>\n'
                 '  <section class="section">\n    <div class="wrap">\n'
                 '      <div class="tool-card reveal">\n'
                 '        <div class="tool-inputs">\n          <div class="tool-grid">%s\n          </div>\n        </div>\n'
                 '        <div class="tool-result">\n'
                 '          <p class="tool-out-lb"><span data-l="ar">النتيجة</span><span data-l="en">Result</span></p>\n'
                 '          <div class="tool-out">%s\n          </div>\n'
                 '        </div>\n'
                 '      </div>\n'
                 '      <p class="tool-note"><span data-l="ar">%s</span><span data-l="en">%s</span></p>\n'
                 '%s'
                 '      <div class="wrap">%s</div>\n'
                 % (ic, t["ar"], t["en"], t["d_ar"], t["d_en"], fields, b["out"],
                    b["note_ar"], b["note_en"], b.get("after_note", ""), slot("inarticle")))
        part2 = ('      <div class="share" data-share data-share-url="%s" data-share-title-ar="%s"'
                 ' data-share-title-en="%s"></div>\n'
                 '    </div>\n  </section>\n</main>\n'
                 % (html.escape(SITE + "/" + t["slug"] + ".html"),
                    html.escape(t["ar"]), html.escape(t["en"])))
        main = part1 + prose + part2
        head = head_for(t)
        if b.get("style"):
            head = head.replace("</head>", b["style"] + "</head>", 1)
        page = (head + "<body>\n" + main + "\n" + footer_html(load_articles()) +
                '<script src="/rates.js?v=0c2728b7"></script>\n' + '<script src="/app.js" defer></script>\n' + ADS_SCRIPTS +
                "<script>" + b["js"] + "</script>\n</body>\n</html>\n")
        write(t["slug"] + ".html", page)
        made.append(t["slug"] + ".html")
    return made


def load_articles():
    data = json.load(io.open(os.path.join(ROOT, "data", "articles.json"), encoding="utf-8"))
    return sorted([a for a in data["articles"] if a.get("date")],
                  key=lambda a: a["date"], reverse=True)


def clean_url(path):
    """The address a page is served at: no .html, index.html folded away.

    Cloudflare answers /tools-loan.html with a redirect to /tools-loan, so the
    sitemap has to name the final address or every entry costs a hop."""
    if path.endswith("/index.html"):
        return path[: -len("index.html")]
    if path.endswith(".html"):
        return path[: -len(".html")]
    return path


CONTENT_STORE = os.path.join(ROOT, ".build", "page-content.json")


def _body_hash(text):
    """What the page says, with the shared shell left out.

    site-shell rewrites the nav, the footer and the head of every page on every
    build, so the file bytes change even when the page itself has not. The part
    that belongs to the page is <main>, and that is what a lastmod has to follow.
    """
    import hashlib
    m = re.search(r"<main[^>]*>(.*?)</main>", text, re.S)
    body = m.group(1) if m else text
    return hashlib.sha1(body.encode("utf-8")).hexdigest()


def _git_body(path):
    import subprocess
    r = subprocess.run(["git", "show", "HEAD:" + path], cwd=ROOT,
                       capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def _commit_date(path):
    import subprocess
    r = subprocess.run(["git", "log", "-1", "--format=%cs", "--", path],
                       cwd=ROOT, capture_output=True, text=True)
    return (r.stdout or "").strip() or None


def _lastmod(path, store=None):
    """The date this page's own content last changed.

    A nav change, a footer change or a new article elsewhere must not restamp
    every page: Google reads a thousand pages "changed today" as churn and
    spends the crawl budget it should spend on the new pieces. The date moves
    only when the page's own <main> moves, and it is remembered in
    .build/page-content.json so the next build can tell.
    """
    import datetime
    if store is None:
        store = _load_store()
    full = os.path.join(ROOT, path)
    if not os.path.exists(full):
        return None
    try:
        text = open(full, encoding="utf-8", errors="replace").read()
    except Exception:
        return None
    h = _body_hash(text)
    entry = store.get(path)
    if entry and entry.get("h") == h:
        return entry.get("d")
    today = datetime.date.today().isoformat()
    head = _git_body(path)
    if head is not None and _body_hash(head) == h:
        d = _commit_date(path) or today
    else:
        d = today
    store[path] = {"h": h, "d": d}
    return d


def _load_store():
    try:
        return json.load(open(CONTENT_STORE, encoding="utf-8"))
    except Exception:
        return {}


def _save_store(store):
    try:
        os.makedirs(os.path.dirname(CONTENT_STORE), exist_ok=True)
        json.dump(store, open(CONTENT_STORE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    except Exception:
        pass


def build_sitemap(articles):
    urls = [("/", "index.html", "1.0"), ("/games.html", "games.html", "0.9"),
            ("/software.html", "software.html", "0.8"), ("/ratel/", "ratel/index.html", "0.7"),
            ("/downloads/ratel.apk", "downloads/ratel.apk", "0.5"),
            ("/articles.html", "articles.html", "0.8"),
            ("/tools.html", "tools.html", "0.9"),
            ("/compare.html", "compare.html", "0.8"),
            ]
    # /felfel carries <meta name="robots" content="noindex">, so it stays out of
    # the sitemap: a sitemap that asks a crawler to index a page that tells it
    # not to is two signals pulling against each other.
    # privacy and search are utility pages: they stay live and indexable, they
    # just do not need a line in a sitemap main wants kept near 60 URLs.
    for page, prio in (("/about.html", "0.5"),):
        if os.path.exists(os.path.join(ROOT, page.strip("/"))):
            urls.append((page, page.strip("/"), prio))
    # Only the games that have their own full page here; the rest of the
    # catalog is one more line each and /games already links every one of them.
    _KEEP_GAMES = {"/games/candy/", "/games/football/", "/games/koshk/",
                   "/games/mahafza/", "/games/factory/", "/games/tuktuk/"}
    for g in (games_catalog() or []):
        path = game_path(g)
        if g.get("ext"):
            # another deployment, on another host: a sitemap may only list URLs
            # on its own host, so this one stays out. The game has its own page
            # here (/game-shebin), and that is what the sitemap carries.
            pass
        elif path in _KEEP_GAMES:
            urls.append((path, path.strip("/") + "/index.html", "0.7"))
    # the four apps are open to visitors now: no noindex on their pages
    for app in ("/pos/", "/center/", "/clinic/", "/broiler/"):
        urls.append((app, app.strip("/") + "/index.html", "0.7"))
    for t in TOOLS:
        urls.append((tool_href(t), tool_href(t).lstrip("/"), "0.6"))
    for p in PRODUCTS:
        urls.append((product_href(p), product_href(p).lstrip("/"), "0.8"))
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    store = _load_store()
    for path, page, prio in urls:
        lm = _lastmod(page, store) if page else None
        body = "<loc>" + (path if path.startswith("http") else SITE + clean_url(path)) + "</loc>"
        if lm:
            body += "<lastmod>" + lm + "</lastmod>"
        out.append("  <url>" + body + "<priority>" + prio + "</priority></url>")
    # Main's order of 28 Dec: this file stays small. A new site with no
    # external link that lists thousands of weak URLs is a weak signal; the
    # tools are the strongest pages, so they all stay, and the articles are
    # limited to the newest few plus the deep pieces. Nothing is blocked: the
    # rest stay indexable through /articles and every internal link.
    DEEP_ARTICLES = {"salary-net-egypt", "pricing-product-egypt", "egypt-league-points-explainer"}
    _newest = sorted(articles, key=lambda a: a.get("date") or "", reverse=True)[:12]
    _keep = {a["id"] for a in _newest} | DEEP_ARTICLES
    for a in articles:
        if a["id"] not in _keep:
            continue
        lm = a.get("date")
        body = "<loc>" + SITE + clean_url("/" + page_name(a["id"])) + "</loc>"
        if lm:
            body += "<lastmod>" + lm + "</lastmod>"
        out.append("  <url>" + body + "<priority>0.7</priority></url>")
    # The English pages are real addresses on this host, so the sitemap names
    # them: the list, then one page per piece that has an English version. The
    # set is read from what the build actually wrote, so the sitemap can never
    # promise a page that does not exist.
    endir = os.path.join(ROOT, "en")
    if os.path.isdir(endir):
        out.append('  <url><loc>' + SITE + '/en/articles</loc><priority>0.7</priority></url>')
        by_page = {page_name(a["id"]): a.get("date") for a in articles}
        for name in sorted(os.listdir(endir)):
            if not name.endswith(".html") or name == "articles.html":
                continue
            if name[:-5] not in _keep:
                continue
            lm = by_page.get(name)
            body = "<loc>" + SITE + "/en/" + name[:-5] + "</loc>"
            if lm:
                body += "<lastmod>" + lm + "</lastmod>"
            out.append("  <url>" + body + "<priority>0.6</priority></url>")
    out.append("</urlset>")
    _save_store(store)
    write("sitemap.xml", "\n".join(out) + "\n")
    return len(urls)



# --------------------------------------------------------------------------- #
# one page per game and per program
# --------------------------------------------------------------------------- #
PRODUCTS = [
    {
        "slug": "game-football", "kind": "games", "cover": "images/game-football-cover.jpg",
        "title_ar": "الدوري المصري", "title_en": "Egyptian League",
        "kick_ar": "لعبة كورة", "kick_en": "Football",
        "tag_ar": "كورة بالدوري المصري: الأهلي والزمالك وبيراميدز، ماتش ١١ ضد ١١ أو ٧ ضد ٧، باللمس على الموبايل أو بالكيبورد.",
        "tag_en": "Egyptian league football: Al Ahly, Zamalek and Pyramids, 11-a-side or 7-a-side, touch on the phone or keyboard.",
        "shots": [("images/shot-football.jpg", "اختيار الفريق والخطة", "Team and formation"),
                  ("images/game-football-match.jpg", "الماتش", "The match"),
                  ("images/game-football-teams.jpg", "اختيار الفريق", "Team select")],
        "features": [("١٨ فريق من الدوري المصري", "18 Egyptian league teams"),
                     ("ماتش ١١ ضد ١١ أو ٧ ضد ٧", "11-a-side or 7-a-side"),
                     ("تحكم باللمس على الموبايل أو بالكيبورد", "Touch on the phone, keyboard on the desktop"),
                     ("بتشتغل في المتصفح من غير تثبيت", "Runs in the browser, nothing to install")],
        "details": [("المنصة", "Platform", "متصفح · موبايل وكمبيوتر", "Browser, phone and desktop"),
                    ("اللغة", "Language", "عربي", "Arabic"),
                    ("التحكم", "Controls", "لمس · كيبورد", "Touch, keyboard"),
                    ("التثبيت", "Install", "أندرويد APK · ٦٫٩ ميجا", "Android APK, 6.9 MB")],
        "app": "/games/football/", "app_ar": "العب دلوقتي", "app_en": "Play now",
        "dl": "downloads/el-dawry.apk",
    },
    {
        "slug": "game-candy", "kind": "games", "cover": "images/halwa-cover.jpg",
        "title_ar": "حلوى", "title_en": "Sugarfall",
        "kick_ar": "لعبة تجميع", "kick_en": "Match three",
        "tag_ar": "مطابقة الحلويات: اسحب حلوى وجمّع ٣ أو أكتر، مستويات بتزيد صعوبتها، وحركة واحدة بتفرق.",
        "tag_en": "Match the sweets: drag a piece, line up three or more, levels that get harder and one move that changes everything.",
        "shots": [("images/game-candy-map.jpg", "خريطة المراحل", "Level map"),
                  ("images/game-candy-help.jpg", "طريقة اللعب", "How to play"),
                  ("images/game-candy-play.jpg", "أثناء اللعب", "In play")],
        "features": [("مستويات متتالية بصعوبة بتزيد", "Levels that get harder"),
                     ("سحب وإفلات باللمس", "Drag and drop by touch"),
                     ("بتشتغل في المتصفح من غير تثبيت", "Runs in the browser, nothing to install")],
        "details": [("المنصة", "Platform", "متصفح · موبايل وكمبيوتر", "Browser, phone and desktop"),
                    ("اللغة", "Language", "عربي", "Arabic"),
                    ("التحكم", "Controls", "لمس · ماوس", "Touch, mouse"),
                    ("التثبيت", "Install", "أندرويد APK", "Android APK")],
        "app": "/games/candy/", "app_ar": "العب دلوقتي", "app_en": "Play now",
        "dl": "downloads/halwa.apk",
    },
    {
        "slug": "game-shebin", "kind": "games", "cover": "images/game-cover.jpg",
        "title_ar": "سواقة شبين الكوم", "title_en": "Shebin Drive",
        "kick_ar": "لعبة سواقة", "kick_en": "Driving",
        "tag_ar": "لعبة سواقة ثلاثية الأبعاد في شوارع شبين الكوم الحقيقية: كاميرا من جوه العربية، ١٣ عربية، ليل ومطر.",
        "tag_en": "A 3D driving game in the real streets of Shebin El Kom: cockpit camera, 13 vehicles, night and rain.",
        "shots": [("images/shebin-garage.jpg", "اختيار العربية", "Pick your car"),
                  ("images/shebin-trip.jpg", "جهّز الرحلة", "Set up the trip"),
                  ("images/shebin-drive.jpg", "أثناء السواقة", "On the road")],
        "features": [("شوارع شبين الكوم الحقيقية", "The real streets of Shebin El Kom"),
                     ("كاميرا من جوه العربية", "Cockpit camera"),
                     ("١٣ عربية وليل ومطر", "13 vehicles, night and rain")],
        "details": [("المنصة", "Platform", "متصفح · موبايل وكمبيوتر", "Browser, phone and desktop"),
                    ("اللغة", "Language", "عربي", "Arabic"),
                    ("التحكم", "Controls", "لمس · كيبورد", "Touch, keyboard")],
        "app": SHEBIN_URL, "app_ar": "العب دلوقتي", "app_en": "Play now",
        "ext": True,
    },
    {
        "slug": "software-cashier", "kind": "software", "cover": "images/shot-pos.jpg",
        "title_ar": "الكاشير", "title_en": "Cashier",
        "kick_ar": "نقطة بيع", "kick_en": "Point of sale",
        "tag_ar": "نقطة بيع للكافيه والمحل: أصناف وسلة ودفع وطباعة إيصال، وتقفيل وردية في دقيقة.",
        "tag_en": "A till for the cafe and the shop: items, cart, payment, printed receipt, and a shift closed in a minute.",
        "shots": [("images/shot-pos.jpg", "شاشة الدخول", "Sign-in screen")],
        "features": [("أصناف وسلة ودفع", "Items, cart, payment"),
                     ("طباعة إيصال", "Printed receipt"),
                     ("تقفيل وردية", "Shift close"),
                     ("البيانات على جهازك", "Data stays on your device")],
        "details": [("المنصة", "Platform", "متصفح · موبايل وكمبيوتر", "Browser, phone and desktop"),
                    ("اللغة", "Language", "عربي", "Arabic"),
                    ("الدخول", "Access", "بكود", "Code"),
                    ("التثبيت", "Install", "من غير تثبيت", "Nothing to install")],
        "app": "/pos/", "app_ar": "افتح الكاشير", "app_en": "Open the cashier",
    },
    {
        "slug": "software-center", "kind": "software", "cover": "images/shot-center.jpg",
        "title_ar": "مدار — إدارة سنتر تعليمي", "title_en": "Madar — learning centre",
        "kick_ar": "إدارة سنتر", "kick_en": "Learning centre",
        "tag_ar": "طلبة ومجموعات واشتراك شهري وحضور وإيصالات ومتأخرات وتقارير، في مكان واحد على جهازك.",
        "tag_en": "Students, groups, a monthly subscription, attendance, receipts, arrears and reports, in one place on your device.",
        "shots": [("images/shot-center.jpg", "أول تشغيل", "First run")],
        "features": [("طلبة ومجموعات", "Students and groups"),
                     ("اشتراك شهري وحضور", "Monthly subscription and attendance"),
                     ("إيصالات ومتأخرات", "Receipts and arrears"),
                     ("تقارير شهرية", "Monthly reports")],
        "details": [("المنصة", "Platform", "متصفح · موبايل وكمبيوتر", "Browser, phone and desktop"),
                    ("اللغة", "Language", "عربي", "Arabic"),
                    ("الدخول", "Access", "بكود", "Code"),
                    ("التثبيت", "Install", "من غير تثبيت", "Nothing to install")],
        "app": "/center/", "app_ar": "افتح مدار", "app_en": "Open Madar",
    },
]

PRODUCT_BY_SLUG = {p["slug"]: p for p in PRODUCTS}



# each tool keeps its own mark and its own shade, all inside one olive-green family
TOOL_GLYPH = {'invoice': 'INV', 'cv': 'CV', 'tools-loan': 'قسط', 'tools-percent': '٪', 'tools-savings': '↗', 'tools-bill': '÷', 'tools-files': 'PDF', 'tools-currency': '$', 'tools-gpa': 'GPA', 'tools-count': 'N', 'tools-digits': '١٢٣', 'tools-units': 'cm', 'tools-datediff': 'Δ', 'tools-age': 'ع', 'tools-password': '•••', 'tools-fuel': '⛽', 'tools-bmi': 'BMI'}


def tool_hue(t):
    """A shade per tool, spread right round the wheel and stable across builds.

    Golden-angle spacing, so no two neighbouring tools land on the same colour
    and the set never collapses into one green family the way the old 62..146
    band did. Saturation and lightness stay fixed, so every shade sits on the
    same paper and no one tool shouts louder than another.
    """
    i = [x["slug"] for x in TOOLS].index(t["slug"])
    return int(round((i * 137.508) % 360))


def tool_tint(t):
    h = tool_hue(t)
    return {"accent": "hsl({} 52% 33%)".format(h),
            "accent2": "hsl({} 54% 25%)".format(h),
            "ink": "hsl({} 56% 23%)".format(h),
            "wash": "hsl({} 52% 95%)".format(h),
            "line": "hsl({} 38% 84%)".format(h)}


def tint_style(t):
    """The tool's own shade, scoped to the page's content.

    #main carries it, not :root, so the tool page keeps the Tools section's
    colour in its header and drawer while the instrument itself is the tool's
    own colour. The id selector is deliberate: it has to win over the section
    palette in styles.css whatever order the two arrive in.
    """
    c = tool_tint(t)
    return ('<style id="tool-tint">#main{--accent:' + c["accent"] + ';--accent-2:' + c["accent2"] +
            ';--accent-ink:' + c["ink"] + ';--accent-wash:' + c["wash"] +
            ';--accent-line:' + c["line"] + ';--accent-dim:' + c["wash"] + '}</style>')


def tint_tool_pages():
    """Give every tool page its own shade, without touching its content."""
    done = 0
    for t in TOOLS:
        href = tool_href(t).lstrip("/")
        page = href if href.endswith(".html") else (href + "index.html")
        if not os.path.exists(page):
            continue
        s = read(page)
        s = re.sub(r'\n*<style id="tool-tint">.*?</style>', '', s, flags=re.S)
        s = re.sub(r'\n{3,}(</head>)', r'\n\1', s)
        if t.get("own_tint"):
            # a standalone app with its own palette: the page keeps its colours
            write(page, s)
            continue
        if "</head>" in s:
            tint = tint_style(t) + "\n"
            acct = '<link rel="stylesheet" href="/account.css'
            if acct in s:
                s = s.replace(acct, tint + acct, 1)
            else:
                s = s.replace("</head>", tint + "</head>", 1)
            write(page, s)
            done += 1
    return done

RATE_BLOCK = ('<div class="rate"><p class="rate-l">%s</p>'
              '<div class="rate-stars" role="group" aria-label="rating / 5"><button type="button" class="star" data-v="1" aria-label="1 / 5">&#9733;</button><button type="button" class="star" data-v="2" aria-label="2 / 5">&#9733;</button><button type="button" class="star" data-v="3" aria-label="3 / 5">&#9733;</button><button type="button" class="star" data-v="4" aria-label="4 / 5">&#9733;</button><button type="button" class="star" data-v="5" aria-label="5 / 5">&#9733;</button></div>'
              '<p class="rate-none">%s</p>'
              '<p class="rate-you" hidden>%s</p></div>')


def shots_label(kind):
    return (_bi("لقطات من اللعبة", "Screenshots") if kind == "games"
            else _bi("لقطات من البرنامج", "Screenshots"))


def more_label(kind):
    return (_bi("ألعاب أخرى", "More games") if kind == "games"
            else _bi("برامج أخرى", "More programs"))


def rate_block(kind):
    """Games get «قيّم اللعبة», programs get «قيّم البرنامج»."""
    label = (_bi('قيّم اللعبة', 'Rate the game') if kind == 'games'
             else _bi('قيّم البرنامج', 'Rate the program'))
    return RATE_BLOCK % (label,
                         _bi('لسه مفيش تقييمات', 'No ratings yet'),
                         _bi('تقييمك: <b class="rate-you-n">0</b> من ٥', 'Your rating: <b class="rate-you-n">0</b> of 5'))


def product_href(p):
    return "/" + p["slug"] + ".html"


def product_page(p):
    shots = ""
    if p["shots"]:
        figs = "".join(
            '<figure><img src="/%s" alt="" loading="lazy"><figcaption>%s</figcaption></figure>'
            % (src, _bi(cap_ar, cap_en)) for src, cap_ar, cap_en in p["shots"]
            if "game-town" not in src)
        shots = ('  <section class="section"><div class="wrap">\n'
                 '    <div class="sec-head"><h2 class="sec-label">%s</h2></div>\n'
                 '    <div class="feature-shots">%s</div>\n  </div></section>\n'
                 % (shots_label(p["kind"]), figs))
    feats = "".join('<li>%s</li>' % _bi(a, b) for a, b in p["features"])
    dets = "".join('<div class="det"><span>%s</span><b>%s</b></div>' % (_bi(ka, ke), _bi(va, ve))
                   for ka, ke, va, ve in p["details"])
    rel = [q for q in PRODUCTS if q["slug"] != p["slug"] and q["kind"] == p["kind"]][:3]
    rels = "".join(
        '<a class="card rel-card" href="%s"><span class="card-cover card-cover--img"><img src="/%s" alt="" loading="lazy"></span>'
        '<span class="card-body"><b class="card-title">%s</b><span class="card-sub">%s</span></span></a>'
        % (product_href(q), q["cover"], _bi(q["title_ar"], q["title_en"]), _bi(q["kick_ar"], q["kick_en"]))
        for q in rel)
    ext = ' target="_blank" rel="noopener noreferrer"' if p.get("ext") else ""
    dl = ""
    if p.get("dl"):
        dl = ('<a class="dl-link" href="/%s" download>%s</a>'
              % (p["dl"], _bi("نزّل نسخة أندرويد", "Android download")))
    return ('<main id="main">\n'
            '  <section class="hero">\n    <div class="wrap hero-grid">\n'
            '      <div class="hero-text">\n'
            '        <p class="eyebrow"><span class="dot" aria-hidden="true"></span>%s</p>\n'
            '        <h1 class="page-title">%s</h1>\n'
            '        <p class="lede">%s</p>\n'
            '        <div class="hero-cta"><a class="btn btn-solid" href="%s"%s>%s<span class="arrow" aria-hidden="true">←</span></a>%s</div>\n'
            '        <ul class="feature-list">%s</ul>\n'
            '      </div>\n'
            '      <div class="hero-art"><img src="/%s" alt="" loading="lazy"></div>\n'
            '    </div>\n  </section>\n'
            '%s'
            '  <section class="section rate-sec"><div class="wrap rate-wrap">%s</div></section>\n'
            '  <section class="section"><div class="wrap"><div class="share" data-share'
            ' data-share-url="%s" data-share-title-ar="%s" data-share-title-en="%s"></div></div></section>\n'
            '  <section class="section"><div class="wrap product-cols">\n'
            '    <div class="card details-card"><h3>%s</h3>%s</div>\n'
            '    <div><h2 class="rev-title">%s</h2>'
            '<div class="empty-state"><b>%s</b><a class="btn btn-solid" href="%s">%s</a></div></div>\n'
            '  </div></section>\n'
            '  <section class="section"><div class="wrap">\n'
            '    <div class="sec-head"><h2 class="sec-label">%s</h2></div>\n'
            '    <div class="cards">%s</div>\n  </div></section>\n'
            '</main>\n'
            % (_bi(p["kick_ar"], p["kick_en"]),
               _bi(p["title_ar"], p["title_en"]),
               _bi(p["tag_ar"], p["tag_en"]),
               p["app"], ext, _bi(p["app_ar"], p["app_en"]), dl,
               feats, p.get("hero") or p["cover"], shots, rate_block(p["kind"]),
               html.escape(SITE + clean_url(product_href(p))), html.escape(p["title_ar"]), html.escape(p["title_en"]),
               _bi("تفاصيل", "Details"), dets,
               _bi("التقييمات", "Ratings"),
               _bi("مفيش تقييمات لسه", "No ratings yet"),
               p["app"], _bi("أضف تقييمك", "Add your rating"),
               more_label(p["kind"]), rels))


def build_product_pages():
    made = []
    for p in PRODUCTS:
        name = p["slug"] + ".html"
        title_ar = p["title_ar"]
        title_en = p["title_en"]
        desc_ar = p["tag_ar"]
        desc_en = p["tag_en"]
        url = SITE + clean_url(product_href(p))
        if p["kind"] == "games":
            ld = {"@context": "https://schema.org", "@type": "VideoGame",
                  "name": title_en, "alternateName": title_ar, "url": url,
                  "gamePlatform": "Web browser", "inLanguage": ["ar", "en"],
                  "description": desc_ar}
        else:
            ld = {"@context": "https://schema.org", "@type": "SoftwareApplication",
                  "name": title_en, "alternateName": title_ar, "url": url,
                  "applicationCategory": "BusinessApplication",
                  "operatingSystem": "Web", "inLanguage": ["ar", "en"], "description": desc_ar}
        import re as _re
        title_tag = (title_ar + " — TANTAWE" if _re.search(r'[\u0600-\u06FF]', title_ar)
                     else title_ar + " — " + p["kick_ar"])
        head = ('<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n'
                '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
                '<title>%s</title>\n<meta name="description" content="%s">\n'
                '<link rel="canonical" href="%s">\n<meta name="theme-color" content="#FBF9F4">\n'
                '<meta name="color-scheme" content="light">\n'
                '<meta property="og:type" content="website">\n<meta property="og:title" content="%s">\n'
                '<meta property="og:description" content="%s">\n<meta property="og:url" content="%s">\n'
                '<meta property="og:image" content="%s/og/%s.jpg">\n'
                '<meta property="og:image:type" content="image/jpeg">\n'
                '<meta property="og:image:width" content="1200">\n'
                '<meta property="og:image:height" content="630">\n'
                '<meta name="twitter:card" content="summary_large_image">\n'
                '<meta name="twitter:image" content="%s/og/%s.jpg">\n'
                '<script type="application/ld+json">%s</script>\n'
                '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
                '<link rel="stylesheet" href="/fonts.css">\n<link rel="stylesheet" href="/styles.css">\n'
                '</head>\n<body>\n' % (title_tag, desc_ar, url, title_tag, desc_ar, url, SITE, p["slug"],
                                         SITE, p["slug"], json.dumps(ld, ensure_ascii=False)))
        page = head + product_page(p) + '\n<script src="/app.js" defer></script>\n</body>\n</html>\n'
        write(name, page)
        made.append(name)
    return made


AR_D = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def site_counts(articles):
    """Every count on the site, from the site: tools that have a page, games,
    programs and articles. Nothing typed by hand."""
    art = {}
    for a in articles:
        if a.get("date") and a.get("category"):
            art[a["category"]] = art.get(a["category"], 0) + 1
    return {
        "tools": len(TOOLS),
        "games": len([p for p in PRODUCTS if p["kind"] == "games"]),
        "software": len([p for p in PRODUCTS if p["kind"] == "software"]),
        "articles": sum(art.values()),
        "news": art.get("news", 0), "sport": art.get("sport", 0), "world": art.get("world", 0),
        "tools": art.get("tools", 0),
    }


def sync_counts(articles):
    """Write those counts into the pages that print them, in both digit sets."""
    c = site_counts(articles)
    s = read("index.html")
    for key in ("games", "tools", "articles", "software"):
        s = re.sub(r'(<(?:b|span) data-n="%s">)\d+(</(?:b|span)>)' % key,
                   lambda m, k=key: m.group(1) + str(c[k]) + m.group(2), s)
    write("index.html", s)
    return c


def sync_home_counts(articles):
    """The hero numbers are the counts the site actually has, not typed-in values."""
    counts = {}
    for a in articles:
        if a.get("date") and a.get("category"):
            counts[a["category"]] = counts.get(a["category"], 0) + 1
    total = sum(counts.values())
    games = len([p for p in PRODUCTS if p["kind"] == "games"])
    s = read("index.html")
    s = re.sub(r'(<b data-n="games">)\d+(</b>)', lambda m: m.group(1) + str(games) + m.group(2), s)
    s = re.sub(r'(<b data-n="tools">)\d+(</b>)', lambda m: m.group(1) + str(len(TOOLS)) + m.group(2), s)
    s = re.sub(r'(<b data-n="articles">)\d+(</b>)', lambda m: m.group(1) + str(total) + m.group(2), s)
    write("index.html", s)
    return games, len(TOOLS), total


# --------------------------------------------------------------------------- #
# asset versioning: the HTML and the CSS it loads always travel together
# --------------------------------------------------------------------------- #

def _asset_hash(path):
    import hashlib
    try:
        with open(path, "rb") as f:
            return hashlib.sha1(f.read()).hexdigest()[:8]
    except OSError:
        return None


def og_stamp_pass(only=None, dry=False):
    """Keep the share image reference honest: ?v=<hash> on og/twitter images.

    The game pages under games/ are hand-authored, so a rebuild never
    regenerates their <head>; without a content stamp a replaced
    og/<slug>.jpg keeps feeding every share cache the old picture. The stamp
    is derived from the file itself, so it cannot drift from the picture, and
    a page that already carries the right hash is left untouched. Idempotent.
    """
    import re as _re
    if only is None:
        pages = []
        for base, dirs, files in os.walk(os.path.join(ROOT, "games")):
            dirs[:] = [d for d in dirs if d not in (".git", "build", "node_modules")]
            for f in files:
                if f.endswith(".html"):
                    pages.append(os.path.relpath(os.path.join(base, f), ROOT))
    else:
        pages = list(only)
    pat = _re.compile(r'(<meta (?:property="og:image"|name="twitter:image") content="%s/(og/[^"?]+\.(?:jpg|jpeg|png)))(?:\?[^"]*)?(")'
                      % _re.escape(SITE))

    def fix(m):
        h = _asset_hash(os.path.join(ROOT, m.group(2)))
        return (m.group(1) + "?v=" + h + m.group(3)) if h else m.group(0)

    changed = []
    for page in pages:
        s = read(page)
        s2 = pat.sub(fix, s)
        if s2 != s:
            changed.append(page)
            if not dry:
                write(page, s2)
    return changed


def version_assets():
    changed = 0
    html_files = []
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("node_modules", "scripts", "images", "fonts", "brand")]
        for f in files:
            if f.endswith(".html"):
                html_files.append(os.path.join(root, f))
    for page in html_files:
        s = read(page)
        orig = s

        def stamp(m):
            attr, path = m.group(1), m.group(2)
            base = path.split("?")[0]
            fs = base.lstrip("/") if base.startswith("/") else os.path.join(os.path.dirname(page), base)
            h = _asset_hash(fs)
            return '%s="%s?v=%s"' % (attr, base, h) if h else m.group(0)

        s = re.sub(r'(href|src)="(/(?:styles\.css|fonts\.css|app\.js|site-config\.js|ads\.js))(\?[^"]*)?"', stamp, s)
        s = re.sub(r'(href|src)="(/?images/[^"?]+\.(?:jpg|jpeg|png|svg|webp|avif))(\?[^"]*)?"', stamp, s)
        if s != orig:
            write(page, s)
            changed += 1
    return changed


def main():
    articles = load_articles()
    made = build_tool_pages()
    prods = build_product_pages()
    n = build_tools_index()
    changed = rewrite_shell(articles)
    hc = sync_home_counts(articles)
    sc = sync_counts(articles)
    tinted = tint_tool_pages()
    bars = bars_pass()
    versioned = version_assets()
    ogstamped = og_stamp_pass()
    beacons = beacon_pass()
    updaters = updater_pass()
    accounts = account_pass()
    stamped = stamp_account_assets()
    total = build_sitemap(articles)
    print("tool pages written:", len(made), made)
    print("product pages written:", len(prods), prods)
    print("tools in the index:", n)
    print("pages rewritten:", len(changed))
    print("sitemap urls:", total)
    print("home counts (games, tools, articles):", hc)
    print("counts:", sc)
    print("tool pages tinted:", tinted)
    print("pages given section bars:", bars)
    print("pages with versioned assets:", versioned)
    print("pages with a share-image stamp:", len(ogstamped), ogstamped)
    print("pages given the analytics beacon:", beacons)
    print("pages given the update notice:", updaters)
    print("pages given the account layer:", accounts)
    print("pages with the account layer re-stamped:", stamped)


if __name__ == "__main__":
    if "--updater-only" in sys.argv:
        print("pages given the update notice:", updater_pass())
    else:
        main()

TOOL_BODIES["tools-freelance"] = {
    "style": """<style id="fl-style">
.fl-warn{margin:14px 0 0;padding:11px 13px;border-radius:12px;background:var(--accent-wash);border:1px solid var(--accent-line);font-size:13.5px;line-height:1.75}
.fl-warn b{color:var(--accent-ink)}
.brk{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:7px}
.brk li{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:15px;line-height:1.65;padding-bottom:8px;border-bottom:1px dashed var(--accent-line)}
.brk li:last-child{border:0;padding-bottom:0}
.brk li span{flex:1 1 auto;min-width:0}
.brk li b{flex:0 0 auto;font:inherit;font-size:16px;font-weight:700;line-height:1.5;color:var(--accent-2)}
.brk li.tot{border-top:1.5px solid var(--accent-line);border-bottom:0;padding-top:10px;font-size:15.5px;font-weight:600}
.lawbox{margin-top:20px;border:1px solid var(--accent-line);border-radius:14px;background:var(--accent-wash);padding:0 15px}
.lawbox summary{cursor:pointer;padding:13px 0;font-weight:600;font-size:14.5px;line-height:1.6;list-style:none}
.lawbox summary::-webkit-details-marker{display:none}
.lawbox summary::before{content:"+";display:inline-block;width:18px;font-weight:700;color:var(--accent-2)}
.lawbox details[open] summary::before{content:"−"}
.lawtext{font-size:14px;line-height:1.95;padding-bottom:6px}
.lawtext p{margin:0 0 11px}
.lawtext b{color:var(--accent-ink)}
.src{margin:10px 0 15px;font-size:12.5px;line-height:1.8;color:var(--muted)}
.src a{color:var(--accent-2)}
@media(max-width:560px){.brk li{font-size:14.5px}}
</style>""",
    "fields": """
          <div class="field"><label for="kind"><span data-l="ar">شغلك بيتصنف إيه؟</span><span data-l="en">How is your work classified?</span></label>
            <select id="kind">
              <option value="self" data-ar="بشتغل لحسابي — صاحب عمل أو مهنة حرة" data-en="I work for myself — a business owner or a profession">بشتغل لحسابي — صاحب عمل أو مهنة حرة</option>
              <option value="irregular" data-ar="شغل يومي أو موسمي — عمالة غير منتظمة" data-en="Daily or seasonal work — irregular labour">شغل يومي أو موسمي — عمالة غير منتظمة</option>
            </select>
          </div>
          <div class="field" id="incomeField"><label for="income"><span data-l="ar">دخل الاشتراك الشهري اللي تختاره (ج.م)</span><span data-l="en">The monthly contribution income you choose (EGP)</span></label><input id="income" type="number" inputmode="decimal" min="0" step="100" value="8000"></div>""",
    "out": '<span data-l="ar">اشتراكك في الشهر</span><span data-l="en">Your monthly contribution</span> <strong id="total">—</strong>\n'
           '          <div class="tool-stats">\n'
           '            <div class="stat"><b id="rate">—</b><span data-l="ar">النسبة المطبقة</span><span data-l="en">rate applied</span></div>\n'
           '            <div class="stat"><b id="year">—</b><span data-l="ar">في السنة</span><span data-l="en">a year</span></div>\n'
           '          </div>\n'
           '          <ul class="brk" id="brk"></ul>\n'
           '          <div class="fl-warn" id="warnBox" hidden></div>',
    "note_ar": "المعاش نفسه مش محسوب هنا: بيتحسب بأجر التسوية × سنوات الاشتراك ÷ معامل الجدول رقم ٥ لسن الاستحقاق (٦٥ للفئة دي)، والمعامل ده مش منشور على النت بشكل موثوق — راجع الهيئة. والحساب كله على دخل الاشتراك اللي بتكتبه، واللي بتختاره من جدول اللائحة التنفيذية (قرار رئيس الوزراء ٢٤٣٧ لسنة ٢٠٢١) — والجدول نفسه هو المرجع في الفئات المسموحة.",
    "note_en": "The pension itself is not computed here: it follows the settlement income × years ÷ the Table 5 factor for the entitlement age (65 for this category), and that factor is not published online in a form I can verify, so ask NOSI. The sum uses the contribution income you type, chosen from the table in the Executive Regulations (Prime Minister's decree 2437/2021), which is the authority on the allowed brackets.",
    "prose_ar": "لو بتشتغل لحسابك، القانون بيديك طريقين مش واحد: صاحب عمل أو مهنة حرة بيشترك بـ٢١٪ من دخل اشتراك بيختاره، والعمالة غير المنتظمة بتشترك بـ٩٪ من الحد الأدنى لأجر الاشتراك والتأمين بيدفع ١٢٪ كمان من الخزانة العامة. الاتنين بيدّوا معاش، بس الرقم اللي بتدفعه والرقم اللي بتاخده مختلفين تمامًا — والحاسبة دي بتوريك اللي بتدفعه في الحالتين عشان تشوف الفرق قبل ما تقرر.",
    "prose_en": "If you work for yourself, the law gives you two routes, not one: a business owner or a professional pays 21% of a contribution income they choose, while irregular labour pays 9% of the minimum contribution wage, with the treasury adding another 12%. Both lead to a pension, but the amount you pay and the amount you get are very different, and this calculator shows both so you can see the gap before deciding.",
    "after_note": """
      <div class="lawbox"><details>
        <summary><span data-l="ar">نص المادة اللي الحساب مبني عليها — م١٩ من قانون ١٤٨ لسنة ٢٠١٩</span><span data-l="en">The article behind this: art 19 of law 148/2019</span></summary>
        <div class="lawtext">
          <p><b>م١٩:</b> «تتحدد اشتراكات تأمين الشيخوخة والعجز والوفاة للفئات المشار إليها بالمادة (٢) من هذا القانون وفقا لما يأتي: ١- بالنسبة للفئات المشار إليها بالبند أولا: أ- الحصة التي يلتزم بها صاحب العمل بواقع (١٢٪) من أجور المؤمن عليهم العاملين لديه شهريا. ب- الحصة التي يلتزم بها المؤمن عليه بواقع (٩٪) من أجره شهريا. ٢- بالنسبة للفئات المشار إليها بالبندين ثانيا وثالثا: بواقع (٢١٪) من دخل الاشتراك الشهري الذي يختاره المؤمن عليه من الجدول المرفق باللائحة التنفيذية لهذا القانون. ٣- بالنسبة للفئات المشار إليها بالبند رابعا: أ. الحصة التي يلتزم بها المؤمن عليه بواقع (٩٪) من الحد الأدنى لأجر الاشتراك شهريا. ب. مساهمة الخزانة العامة بواقع (١٢٪) من الحد الأدنى لأجر الاشتراك شهريا. وتزاد نسبة الاشتراكات كل سبع سنوات اعتبارا من تاريخ العمل بهذا القانون بنسبة (١٪)، وتقسم مناصفة بين صاحب العمل والمؤمن عليه، على ألا تتجاوز إجمالي نسبة الاشتراكات (٢٦٪).»</p>
          <p><b>م١ بند ١٠ (سن الشيخوخة):</b> «سن الخامسة والستين بالنسبة للمؤمن عليهم المشار إليهم بالبندين ثانياً ورابعاً».</p>
        </div>
        <p class="src"><span data-l="ar">قانون التأمينات الاجتماعية والمعاشات ١٤٨ لسنة ٢٠١٩، الجريدة الرسمية عدد ٢٣ مكرر (أ) ١٩ أغسطس ٢٠١٩. النص منقول من نص القانون المنشور على موقع الهيئة القومية للتأمين الاجتماعي (nosi.gov.eg). الحد الأدنى والأقصى لأجر الاشتراك لسنة ٢٠٢٦ من بيان الهيئة — نفس الأرقام اللي في rates.js.</span><span data-l="en">Social Insurance and Pensions Law 148/2019, Official Gazette No. 23 supplement (a), 19 August 2019. Quoted from the law as published by NOSI. The 2026 minimum and maximum contribution wages come from NOSI's statement — the same figures in rates.js.</span></p>
        <p class="src"><a href="https://fahmqanon.com/laws/148-2019/19" target="_blank" rel="noopener">م١٩ — قانون ١٤٨ لسنة ٢٠١٩</a> · <a href="https://www.nosi.gov.eg/" target="_blank" rel="noopener">الهيئة القومية للتأمين الاجتماعي</a></p>
      </details></div>
      <p class="src"><span data-l="ar">آخر تحديث للأرقام: ١ يناير ٢٠٢٦ (الحد الأدنى والأقصى لأجر الاشتراك) · روجعت الصفحة والمصادر: ٢٦ ديسمبر ٢٠٢٦.</span><span data-l="en">Figures last updated: 1 January 2026 (minimum and maximum contribution wage) · page and sources reviewed: 26 December 2026.</span></p>""",
    "js": """
(function(){
var RT=window.TANTAWE_RATES, F=RT&&RT.freelance?RT.freelance():null;
function el(id){return document.getElementById(id);}
function n(id){return parseFloat(el(id).value)||0;}
function isEN(){return document.documentElement.lang==="en";}
function N(v){return (Math.round(v*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function run(){
  var kind=el("kind").value, en=isEN();
  var totEl=el("total"), rateEl=el("rate"), yearEl=el("year"), brk=el("brk");
  var S=RT?RT.salary():null;
  if(!F||!S){totEl.textContent="—";rateEl.textContent="—";yearEl.textContent="—";brk.innerHTML="";return;}
  var minWage=S.insurance.min, rows=[], monthly=0, rate="";
  if(kind==="irregular"){
    monthly=minWage*F.irregularShare; rate="٩٪";
    rows.push([(en?"Minimum contribution wage":"الحد الأدنى لأجر الاشتراك"),N(minWage)+(en?" EGP":" ج.م")]);
    rows.push([(en?"Your share, 9% (art 19/3)":"حصتك ٩٪ (م١٩/٣)"),N(monthly)+(en?" EGP":" ج.م")]);
    rows.push([(en?"The treasury adds 12%":"الخزانة العامة تضيف ١٢٪"),N(minWage*F.treasuryShare)+(en?" EGP":" ج.م")]);
  }else{
    var inc=n("income");
    if(!inc){totEl.textContent="—";rateEl.textContent="—";yearEl.textContent="—";brk.innerHTML="";return;}
    monthly=inc*F.employerShare; rate="٢١٪";
    rows.push([(en?"Contribution income you chose":"دخل الاشتراك اللي اخترته"),N(inc)+(en?" EGP":" ج.م")]);
    rows.push([(en?"Your share, 21% (art 19/2)":"حصتك ٢١٪ (م١٩/٢)"),N(monthly)+(en?" EGP":" ج.م")]);
    rows.push([(en?"If the 7-year rise is already due, 22%":"لو الزيادة السبع سنوية بقت واجبة، ٢٢٪"),N(inc*(F.employerShare+F.raisePoints))+(en?" EGP":" ج.م")]);
    if(inc<minWage) rows.push([(en?"Below the 2026 minimum":"أقل من الحد الأدنى ٢٠٢٦"),N(minWage)+(en?" EGP":" ج.م")]);
  }
  totEl.textContent=N(monthly)+" "+(en?"EGP":"ج.م");
  rateEl.textContent=rate;
  yearEl.textContent=N(monthly*12)+" "+(en?"EGP":"ج.م");
  var html="";
  rows.forEach(function(r){html+='<li><span>'+r[0]+'</span><b>'+r[1]+'</b></li>';});
  html+='<li class="tot"><span>'+(en?"A year of contributions":"اشتراك سنة كاملة")+'</span><b>'+N(monthly*12)+' '+(en?"EGP":"ج.م")+'</b></li>';
  brk.innerHTML=html;
  var warn=document.getElementById("warnBox");
  if(!warn)return;
  warn.hidden=false;
  var msgs=[];
  if(kind==="irregular"){
    msgs.push(en?"This route insures you on the minimum wage, so the pension it builds is the smallest one the law allows. It fits daily and seasonal work, not a trade you run yourself.":"المسار ده بيأمّنك على الحد الأدنى للأجر، فالمعاش اللي بيتبني هو أصغر معاش في القانون. ده يناسب الشغل اليومي والموسمي، مش نشاط بتديره لحسابك.");
  }else{
    msgs.push(en?"This route insures you on the income you choose, so the pension follows that income, and the retirement age is 65. It does not include the end-of-service gratuity, work-injury insurance or unemployment insurance.":"المسار ده بيأمّنك على الدخل اللي تختاره، فالمعاش بيتبع الدخل ده، وسن التقاعد ٦٥. ومابيشملش مكافأة نهاية الخدمة ولا تأمين إصابات العمل ولا تأمين البطالة.");
  }
  msgs.push(en?"Article 19 raises contribution rates 1% every seven years from 20 August 2019. The text does not say whether that applies to the flat 21% of this category, and reviewers read the first rise as landing on 1 January 2027 — so check with NOSI before budgeting the year.":"م١٩ بترفع النسب ١٪ كل سبع سنين من ٢٠ أغسطس ٢٠١٩. والنص مابيقولش هل ده يسري على الـ٢١٪ الثابتة بتاعة الفئة دي، وفيه قراءة إن أول زيادة بتقع في ١ يناير ٢٠٢٧ — راجع الهيئة قبل ما تحسب ميزانية السنة.");
  warn.innerHTML=msgs.join("<br>");
}
try{var q=new URLSearchParams(location.search);if(q.get("kind")==="irregular")el("kind").value="irregular";if(q.get("income"))el("income").value=q.get("income");el("incomeField").style.display=(el("kind").value==="irregular")?"none":"";}catch(e){}
el("kind").addEventListener("change",function(){
  el("incomeField").style.display=(el("kind").value==="irregular")?"none":"";
  run();
});
el("income").addEventListener("input",run);
document.addEventListener("click",function(e){ if(e.target.closest(".lang-btn")) setTimeout(run,60); });
run();
})();
""",
}
