# -*- coding: utf-8 -*-
"""Write the books section into the site: the shelf, one page per book, and one
page per chapter so a phone never downloads a whole book to read a page.

Run from the site root:  python3 scripts/build-books.py
It reads data/books/*.json (the fetched, cleaned text) and writes only files it
owns: /books/**, /books.css, /books.js. Nothing else in the site is touched.
"""
import json
import os, re, json, html, importlib.util, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SITE = "https://tantawe.pages.dev"
DATA = os.path.join(ROOT, "data", "books")
PART_LIMIT = 24000          # characters of text on one page

# Book chapter pages are the largest thing this site owns by page count: 2343
# pages of Arabic text. They were taken out of the index on 2026-12-26 on a
# crawl-budget argument nobody had measured, and put back the same night: the
# default when nobody asked for a change is to leave the site as it was, and on
# a 2651-page site the crawl budget is not the constraint it is on a site with
# millions of URLs. On: every chapter is listed in sitemap.xml again.
#
# The noindex is not written into the pages. It used to be one rule in _headers
# (/books/:book/:chapter/), which Cloudflare served as an X-Robots-Tag; that
# rule is gone with this switch, because a sitemap entry and a noindex header
# for the same URL are two signals pulling against each other and the crawler
# believes the header. scripts/noindex_check.py now proves the header is absent.
INDEX_BOOK_CHAPTERS = True

def e(s):
    return html.escape(str(s), quote=True)

def clean_url(path):
    if path.endswith("/index.html"): return path[: -len("index.html")]
    if path.endswith(".html"): return path[: -len(".html")]
    return path

def load_shell():
    path = os.path.join(ROOT, "scripts", "site-shell.py")
    spec = importlib.util.spec_from_file_location("tw_shell", path)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    return mod

SHELL = load_shell()

def load_art():
    import importlib.util
    path = os.path.join(HERE, "book-art.py")
    spec = importlib.util.spec_from_file_location("tw_book_art", path)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    return mod.ART

ART = load_art()
# Latin digits, like every other figure on the site (see AR_DIGITS in build.py).
AR_DIGITS = str.maketrans("0123456789", "0123456789")
def ar(n): return str(n).translate(AR_DIGITS)

def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f: return f.read()

def write(name, text):
    """Write the whole file or none of it: see the same function in site-shell."""
    p = os.path.join(ROOT, name)
    d = os.path.dirname(p)
    if d: os.makedirs(d, exist_ok=True)
    tmp = os.path.join(d or ROOT, "." + os.path.basename(p) + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f: f.write(text)
    os.replace(tmp, p)

def head(title, desc, path, jsonld=None, og="website", image=None, robots=""):
    url = SITE + clean_url(path)
    ld = ""
    if jsonld:
        ld = ('\n<script type="application/ld+json">'
              + json.dumps(jsonld, ensure_ascii=False, separators=(",", ":")) + "</script>")
    img = image or (SITE + "/og/site.jpg")
    return (
        '<title>' + e(title) + '</title>\n'
        '<meta name="description" content="' + e(desc) + '">\n'
        '<link rel="canonical" href="' + url + '">\n'
        '<meta name="author" content="TANTAWE">\n'
        '<meta name="theme-color" content="#FBF9F4">\n'
        '<meta name="color-scheme" content="light">\n'
        '<meta property="og:type" content="' + og + '">\n'
        '<meta property="og:site_name" content="TANTAWE">\n'
        '<meta property="og:title" content="' + e(title) + '">\n'
        '<meta property="og:description" content="' + e(desc) + '">\n'
        '<meta property="og:url" content="' + url + '">\n'
        '<meta property="og:image" content="' + e(img) + '">\n'
        '<meta property="og:image:type" content="image/jpeg">\n'
        '<meta property="og:image:width" content="1200">\n'
        '<meta property="og:image:height" content="630">\n'
        '<meta property="og:image:alt" content="' + e(title) + '">\n'
        '<meta property="og:locale" content="ar_EG">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        '<meta name="twitter:title" content="' + e(title) + '">\n'
        '<meta name="twitter:description" content="' + e(desc) + '">\n'
        '<meta name="twitter:image" content="' + e(img) + '">' + ld
        + (robots + '\n' if robots else ''))

def page_open(title, desc, path, jsonld=None, extra_class="", book_attrs="", image=None, robots=""):
    return ('<!DOCTYPE html>\n<html lang="ar" dir="rtl" data-title-ar="' + e(title)
            + '" data-title-en="' + e(title) + '" ' + book_attrs + '>\n<head>\n'
            '<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            + head(title, desc, path, jsonld, image=image, robots=robots) + '\n'
            '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
            '<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">\n'
            '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
            '<link rel="manifest" href="/site.webmanifest">\n'
            '<link rel="stylesheet" href="/fonts.css">\n'
            '<link rel="stylesheet" href="/styles.css">\n'
            '<link rel="stylesheet" href="/books.css?v=1">\n'
            '<script>document.documentElement.classList.add("js")</script>\n'
            '</head>\n<body>\n')

def page_close(scripts=""):
    return ('<script src="/app.js" defer></script>\n' + scripts + '</body>\n</html>\n')

def wrap(page_id, body_html, title, desc, path, jsonld=None, scripts="", book_attrs="", extra_class="", image=None, robots=""):
    s = page_open(title, desc, path, jsonld, extra_class, book_attrs, image, robots)
    s += SHELL.shell_open(page_id) + "\n" + body_html + "\n" + SHELL.footer_html() + "\n" + SHELL.TABBAR
    s += "\n</div>\n</div>\n" + page_close(scripts)
    return SHELL.fix_head(s)

def blocks_html(blocks, skip_title=None):
    out = []
    if skip_title and blocks and blocks[0]["t"] == "h" and blocks[0]["x"].strip() == skip_title.strip():
        blocks = blocks[1:]
    for b in blocks:
        t = b["t"]
        if t == "h":
            lvl = min(int(b.get("l", 2)), 3)
            out.append("<h%d>%s</h%d>" % (lvl, e(b["x"]), lvl))
        elif t == "q":
            out.append("<blockquote>%s</blockquote>" % e(b["x"]))
        elif t == "li":
            out.append("<li>%s</li>" % e(b["x"]))
        else:
            out.append("<p>%s</p>" % e(b["x"]))
    return "\n".join(out)

def chars(blocks): return sum(len(b["x"]) for b in blocks)

def split_parts(blocks, limit=PART_LIMIT):
    """One chapter can be a whole volume. Cut it at its own headings first, then
    at paragraph breaks, so a page stays a reading session, not a download."""
    if chars(blocks) <= limit: return [blocks]
    parts, cur, size = [], [], 0
    for b in blocks:
        n = len(b["x"])
        if size + n > limit and cur:
            parts.append(cur); cur, size = [], 0
        cur.append(b); size += n
    if cur: parts.append(cur)
    return parts

# --------------------------------------------------------------------------- #
# covers — copper, two shades, a field that changes with the kind of book
# --------------------------------------------------------------------------- #
PALETTE = {
 "adab":   ("#6B3F24", "#8A5433", "arch"),
 "tarikh": ("#5E3A22", "#7A4A2B", "square"),
 "rihla":  ("#70452A", "#8E5A36", "compass"),
 "ulum":   ("#633E24", "#83512F", "orbit"),
 "din":    ("#57351F", "#75482A", "mihrab"),
}
SUBCATS = {"adab": "أدب", "tarikh": "تاريخ", "rihla": "رحلات", "ulum": "علوم", "din": "دين"}
MOTIFS = {
 "arch": "<g fill='none' stroke='%23fff' stroke-width='1.6'><path d='M20 92V44a30 30 0 0 1 60 0v48'/><path d='M34 92V48a16 16 0 0 1 32 0v44'/><path d='M8 92V40a42 42 0 0 1 84 0v52'/></g>",
 "square": "<g fill='none' stroke='%23fff' stroke-width='1.6'><rect x='18' y='18' width='64' height='64'/><rect x='30' y='30' width='40' height='40'/><rect x='42' y='42' width='16' height='16'/></g>",
 "compass": "<g fill='none' stroke='%23fff' stroke-width='1.6'><circle cx='50' cy='50' r='40'/><circle cx='50' cy='50' r='26'/><path d='M50 6v88M6 50h88'/><path d='M50 26l10 24-10 24-10-24z'/></g>",
 "orbit": "<g fill='none' stroke='%23fff' stroke-width='1.6'><circle cx='50' cy='50' r='16'/><ellipse cx='50' cy='50' rx='42' ry='20'/><ellipse cx='50' cy='50' rx='20' ry='42'/><circle cx='50' cy='50' r='38'/></g>",
 "mihrab": "<g fill='none' stroke='%23fff' stroke-width='1.6'><path d='M24 94V46a26 26 0 0 1 52 0v48'/><path d='M34 94V48a16 16 0 0 1 32 0v46'/><path d='M44 94V52a6 6 0 0 1 12 0v42'/><path d='M12 94V42a38 38 0 0 1 76 0v52'/></g>",
}

def cover(b, cls=""):
    """The book's own cover: a drawing made for this book, then the type.
    The box is 2:3 and reserved by CSS, so a shelf cannot shift when it paints."""
    art = ART.get(b["slug"])
    if art:
        light, dark, ink = art["pal"]; body = art["art"]; layout = art["layout"]
    else:
        light, dark, ink, body, layout = "#8A5433", "#6B3F24", "#FFFFFF", "", "bottom"
    # A cover printed on paper carries dark ink over a light scrim; every other
    # one carries cream ink over a dark scrim, whatever its own palette says.
    ink = art["pal"][2] if (art and layout == "paper") else "#FBF3DE"
    return ('<span class="bk-cover bk-cover--%s %s" style="--cv-a:%s;--cv-b:%s;--cv-ink:%s">'
            '<svg class="bk-art" viewBox="0 0 200 300" preserveAspectRatio="%s slice" aria-hidden="true">%s</svg>'
            '<span class="bk-cov-chip">%s</span>'
            '<span class="bk-cov-t">%s</span>'
            '<span class="bk-cov-a">%s</span>'
            '<span class="bk-cov-f">TANTAWE</span>'
            '</span>' % (layout, cls, light, dark, ink,
                         "xMidYMax" if layout == "top" else "xMidYMin", body,
                         e(SUBCATS.get(b["cat"], "")), e(b["ws"]), e(b["author"])))

def wrap_lines(text, per_line=13, max_lines=4):
    words, lines, cur = text.split(), [], ""
    for w in words:
        cand = (cur + " " + w).strip()
        if len(cand) <= per_line or not cur: cur = cand
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]; lines[-1] = lines[-1][:per_line - 1] + "…"
    return lines

def cover_svg(b):
    """The same cover as a standalone file: the shelf, a share card, or anything
    else on the site that wants a book without knowing this CSS."""
    art = ART.get(b["slug"])
    light, dark, _ink = art["pal"] if art else ("#8A5433", "#6B3F24", "#ffffff")
    fresh = bool(art) and art["layout"] in ("plate", "paper")
    paper = bool(art) and art["layout"] == "paper"
    ink = art["pal"][2] if paper else "#FBF3DE"
    scrim = "#E2CEA8" if paper else "#060402"
    s_op = (".98", ".55", "0") if paper else (".80", ".30", "0")
    body = art["art"] if art else ""
    # A cover drawn in this pass puts its chip on the right, where the shelf puts
    # it, on a backdrop solid enough to read over anything. Older covers keep the
    # chip they shipped with: their files are not ours to restyle.
    if fresh:
        chip = ('<g transform="translate(288 34)"><rect width="86" height="26" rx="13" fill="%s" '
                'fill-opacity="%s" stroke="%s" stroke-opacity=".55"/>'
                '<text x="43" y="18" font-size="14" font-weight="800" fill="%s" text-anchor="middle" '
                'direction="rtl" font-family="Cairo, system-ui, sans-serif">%s</text></g>'
                % ("#EFE0BE" if paper else "#0B0805", "1" if paper else ".62",
                   "#EFE0BE" if paper else "#0B0805", "#2B1B10" if paper else "#FFFFFF",
                   e(SUBCATS.get(b["cat"], ""))))
    else:
        chip = ('<g transform="translate(26 34)"><rect width="86" height="26" rx="13" fill="#fff" '
                'fill-opacity=".18" stroke="#fff" stroke-opacity=".34"/>'
                '<text x="43" y="18" font-size="14" font-weight="800" fill="#fff" text-anchor="middle" '
                'direction="rtl" font-family="Cairo, system-ui, sans-serif">%s</text></g>'
                % e(SUBCATS.get(b["cat"], "")))
    lines = wrap_lines(b["ws"], 13, 4)
    fs = 40 if len(lines) <= 2 else (34 if len(lines) == 3 else 29)
    top = 452 - (len(lines) - 1) * fs * 0.62
    title = "".join('<text x="200" y="%.0f" font-size="%d" font-weight="800" fill="%s" '
                    'text-anchor="middle" direction="rtl" font-family="Alexandria, Cairo, system-ui, sans-serif">%s</text>'
                    % (top + i * fs * 1.24, fs, ink, e(l)) for i, l in enumerate(lines))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" role="img" aria-label="%s">'
            '<defs><linearGradient id="g" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="%s"/>'
            '<stop offset=".72" stop-color="%s"/><stop offset="1" stop-color="#120A04"/></linearGradient>'
            '<linearGradient id="s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="%s" stop-opacity="%s"/>'
            '<stop offset=".42" stop-color="%s" stop-opacity="%s"/><stop offset=".68" stop-color="%s" stop-opacity="%s"/></linearGradient></defs>'
            '<rect width="400" height="600" fill="url(#g)"/>'
            '<g transform="scale(2)">%s</g>'
            '<rect width="400" height="600" fill="url(#s)"/>'
            '<rect x="0" y="0" width="16" height="600" fill="#000" opacity=".26"/>'
            '%s'
            '%s'
            '<text x="200" y="524" font-size="20" font-weight="700" fill="%s" fill-opacity=".9" text-anchor="middle" direction="rtl" font-family="Cairo, system-ui, sans-serif">%s</text>'
            '<text x="200" y="562" font-size="13" font-weight="700" letter-spacing="2" fill="%s" fill-opacity=".6" text-anchor="middle" font-family="Inter, system-ui, sans-serif">TANTAWE</text>'
            '</svg>' % (e(b["ws"] + " — " + b["author"]), light, dark,
                        scrim, s_op[0], scrim, s_op[1], scrim, s_op[2],
                        body, chip, title, ink, e(b["author"]), ink))

def slugify(t):
    t = re.sub(r"[^\w\u0600-\u06FF]+", "-", t).strip("-")
    return t[:48] or "bab"

# --------------------------------------------------------------------------- #
# the pages
# --------------------------------------------------------------------------- #
PAGE_TITLE = re.compile(r"^(الصفحة|الصفحه)\s")

def real_title(ch):
    """Some scans were split page by page, so the subpage is called «الصفحة
    الأولى». The first short line of the text is the real heading, so that is
    what the reader shows."""
    t, blocks = ch["title"], ch["blocks"]
    if PAGE_TITLE.match(t) and blocks:
        first = blocks[0]
        if first["t"] in ("p", "h") and len(first["x"]) <= 80:
            return first["x"].strip(), blocks[1:]
    return t, blocks

def plan(book):
    """Every reading unit in order: the chapter list the site and the reader share."""
    units, n = [], 0
    for ci, ch in enumerate(book["chapters"]):
        title0, body0 = real_title(ch)
        parts = split_parts(body0)
        for pi, blocks in enumerate(parts):
            n += 1
            title = title0
            if len(parts) > 1:
                title = "%s — %s" % (title, ar(pi + 1))
            units.append({"n": n, "title": title, "blocks": blocks, "chars": chars(blocks),
                          "slug": "%02d-%s" % (n, slugify(ch["title"]))})
    return units

def license_html(b):
    lic = b.get("license") or {}
    died = b.get("died")
    who = ("توفي سنة %s م" % ar(died)) if died else "مؤلف مجهول"
    src = "https://ar.wikisource.org/wiki/" + b["ws"].replace(" ", "_")
    return ('<div class="bk-lic"><b>الترخيص:</b> النص في <b>الملك العام</b> — '
            'المؤلف %s، %s (أكثر من ٧٠ سنة على الوفاة).<br>'
            'النسخة الإلكترونية من <a href="%s" rel="noopener" target="_blank">ويكي مصدر العربية</a>، '
            'منشورة برخصة المشاع الإبداعي نَسب المُصنَّف — المشاركة على قدم المساواة ٤.٠ (CC BY-SA 4.0).<br>'
            'TANTAWE نقلت النص كما هو، وأعادت تنسيقه للقراءة على الموبايل فقط.'
            '</div>' % (e(b["author"]), who, e(src)))

def book_page(b, units):
    path = "/books/%s/" % b["slug"]
    url = SITE + path
    desc = b.get("blurb") or ""
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Book", "name": b["ws"], "author": {"@type": "Person", "name": b["author"]},
         "inLanguage": "ar", "url": url, "description": desc,
         "license": "https://creativecommons.org/licenses/by-sa/4.0/",
         "isAccessibleForFree": True, "numberOfPages": len(units),
         "publisher": {"@type": "Organization", "name": "TANTAWE", "url": SITE + "/"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "TANTAWE", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "الكتب", "item": SITE + "/books/"},
            {"@type": "ListItem", "position": 3, "name": b["ws"], "item": url}]}]}
    toc = "".join('<li><a href="/books/%s/%s/"><span class="n">%s</span><span>%s</span></a></li>'
                  % (b["slug"], u["slug"], ar(u["n"]), e(u["title"])) for u in units)
    body = ('<main id="main"><div class="bk-wrap">'
            '<div class="bk-top">' + cover(b) +
            '<div><h1 class="bk-h1">' + e(b["ws"]) + '</h1>'
            '<p class="bk-by">' + e(b["author"]) + (" · توفي %s م" % ar(b["died"]) if b.get("died") else "") + '</p>'
            '<p class="bk-lead">' + e(b.get("long") or desc) + '</p>'
            '<div class="bk-meta"><span>' + e(SUBCATS.get(b["cat"], "")) + '</span>'
            '<span>' + ar(len(units)) + ' باب</span>'
            '<span>' + ar(max(1, round(b.get("chars", 0) / 1000))) + ' ألف حرف</span>'
            '<span>ملك عام</span></div>'
            '<div class="bk-cta"><a class="bk-btn" href="/books/' + b["slug"] + '/' + units[0]["slug"] + '/">ابدا القراءة</a>'
            '<a class="bk-btn bk-btn--ghost" href="/books/">كل الكتب</a></div>'
            + license_html(b) + '</div></div>'
            '<section class="bk-toc"><h2>الفهرس</h2><ol>' + toc + '</ol></section>'
            '</div></main>')
    return wrap("books.html", body, b["ws"] + " — " + b["author"] + " | TANTAWE",
                desc, path, ld, scripts='<script src="/books.js?v=1" defer></script>\n',
                image=SITE + "/og/books/%s.jpg" % b["slug"])

def chapter_page(b, units, i):
    u = units[i]
    path = "/books/%s/%s/" % (b["slug"], u["slug"])
    url = SITE + path
    prev_u = units[i - 1] if i > 0 else None
    next_u = units[i + 1] if i + 1 < len(units) else None
    desc = "%s — %s من كتاب %s لـ%s، نص كامل في الملك العام." % (u["title"], u["title"], b["ws"], b["author"])
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Chapter", "name": u["title"], "inLanguage": "ar", "url": url,
         "isPartOf": {"@type": "Book", "name": b["ws"], "url": SITE + "/books/%s/" % b["slug"]},
         "author": {"@type": "Person", "name": b["author"]},
         "license": "https://creativecommons.org/licenses/by-sa/4.0/", "isAccessibleForFree": True},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "TANTAWE", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "الكتب", "item": SITE + "/books/"},
            {"@type": "ListItem", "position": 3, "name": b["ws"], "item": SITE + "/books/%s/" % b["slug"]},
            {"@type": "ListItem", "position": 4, "name": u["title"], "item": url}]}]}
    drawer = "".join('<li><a href="/books/%s/%s/">%s</a></li>' % (b["slug"], x["slug"], e(x["title"])) for x in units)
    nav = ('<div class="bk-nav">'
           + ('<a href="/books/%s/%s/"><span>السابق</span>%s</a>' % (b["slug"], prev_u["slug"], e(prev_u["title"])) if prev_u else '<a href="/books/%s/"><span>السابق</span>الفهرس</a>' % b["slug"])
           + ('<a href="/books/%s/%s/"><span>التالي</span>%s</a>' % (b["slug"], next_u["slug"], e(next_u["title"])) if next_u else '<a href="/books/%s/"><span>التالي</span>الفهرس</a>' % b["slug"])
           + '</div>')
    body = ('<main id="main"><div class="bk-reader" data-book="' + e(b["slug"]) + '" data-chapter="' + str(u["n"]) + '">'
            '<div class="bk-bar"><div class="bk-bar-in">'
            '<a href="/books/' + b["slug"] + '/" aria-label="فهرس الكتاب">☰</a>'
            '<span class="bk-bar-t">' + e(b["ws"]) + ' · ' + e(u["title"]) + '</span>'
            '<button type="button" data-toc-open="1" aria-label="الفهرس">فهرس</button>'
            '<button type="button" data-fs="0" aria-pressed="false" aria-label="خط أصغر">أ−</button>'
            '<button type="button" data-fs="1" aria-pressed="true" aria-label="خط عادي">أ</button>'
            '<button type="button" data-fs="2" aria-pressed="false" aria-label="خط أكبر">أ+</button>'
            '</div><div class="bk-prog"><i></i></div></div>'
            '<article class="bk-text"><h1>' + e(u["title"]) + '</h1>'
            + blocks_html(u["blocks"], u["title"].split(" — ")[0]) + '</article>' + nav +
            '<div class="bk-toc-drawer" role="dialog" aria-label="فهرس الكتاب">'
            '<div class="scrim" data-toc-close="1"></div><div class="panel">'
            '<h2>' + e(b["ws"]) + '</h2><ol>' + drawer + '</ol></div></div>'
            '</div></main>')
    return wrap("books.html", body, u["title"] + " — " + b["ws"] + " | TANTAWE", desc, path, ld,
                scripts='<script src="/books.js?v=1" defer></script>\n',
                book_attrs='data-book="%s" data-chapter="%d"' % (e(b["slug"]), u["n"]),
                image=SITE + "/og/books/%s.jpg" % b["slug"])

def index_page(books, units_by_slug):
    path = "/books/"
    url = SITE + path
    desc = "مكتبة TANTAWE: %d كتاب عربي كامل في الملك العام — أدب وتاريخ ورحلات وعلوم ودين — بقراءة مريحة على الموبايل." % len(books)
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "الكتب — TANTAWE", "url": url, "inLanguage": "ar",
         "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
         "mainEntity": {"@type": "ItemList", "itemListElement": [
             {"@type": "ListItem", "position": i + 1, "item": {
                 "@type": "Book", "name": b["ws"], "author": {"@type": "Person", "name": b["author"]},
                 "url": SITE + "/books/%s/" % b["slug"], "inLanguage": "ar",
                 "description": b.get("blurb") or ""}}
             for i, b in enumerate(books)]}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "TANTAWE", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "الكتب", "item": url}]}]}
    cats = [("", "الكل")] + [(k, v) for k, v in SUBCATS.items() if any(b["cat"] == k for b in books)]
    chips = "".join('<button type="button" class="%s" data-bk-cat="%s" aria-pressed="%s">%s</button>'
                    % ("is-on" if k == "" else "", k, "true" if k == "" else "false", e(v)) for k, v in cats)
    cards = []
    for b in books:
        n = len(units_by_slug[b["slug"]])
        cards.append('<a class="bk-card" href="/books/%s/" data-cat="%s" data-t="%s" data-a="%s">%s'
                     '<span class="bk-card-t">%s</span><span class="bk-card-a">%s · %s باب</span></a>'
                     % (b["slug"], e(b["cat"]), e(b["ws"]), e(b["author"]), cover(b),
                        e(b["ws"]), e(b["author"]), ar(n)))
    body = ('<main id="main"><div class="bk-wrap">'
            '<div class="bk-hero"><h1>الكتب</h1>'
            '<p>نصوص عربية كاملة في الملك العام: أدب وتاريخ ورحلات وعلوم ودين. '
            'كل كتاب مقسوم على أبوابه، وقراءته من الموبايل بخط مريح، والموضع بيتحفظ في متصفحك.</p>'
            '<label class="sr" for="bkq">ابحث في الكتب</label>'
            '<input id="bkq" class="search-input" type="search" placeholder="ابحث باسم الكتاب أو المؤلف" data-bk-search autocomplete="off" style="margin-block:var(--s-3)">'
            '<div class="bk-filters">' + chips + '</div>'
            '<p class="bk-card-a"><span data-bk-count>' + ar(len(books)) + '</span> كتاب</p>'
            '</div>'
            '<div class="bk-grid" data-filterable="1">' + "".join(cards) + '</div>'
            '</div></main>')
    return wrap("books.html", body, "الكتب — مكتبة عربية في الملك العام | TANTAWE", desc, path, ld,
                scripts='<script src="/books.js?v=1" defer></script>\n')

BOOK_CONTENT_STORE = os.path.join(ROOT, ".build", "books-content.json")


def _book_content_store():
    try:
        return json.load(open(BOOK_CONTENT_STORE, encoding="utf-8"))
    except Exception:
        return {}


def _save_book_content_store(store):
    try:
        os.makedirs(os.path.dirname(BOOK_CONTENT_STORE), exist_ok=True)
        json.dump(store, open(BOOK_CONTENT_STORE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    except Exception:
        pass


_BOOK_SRC_DATE = {}


def _book_source_date(slug):
    """The date the book's own text last changed.

    A chapter page is generated from data/books/<slug>.json, so that file is the
    page's content. Its commit date is the truthful lastmod: a rebuild that only
    touches the shell, or a new cover on the shelf, must not restamp 2,369 pages.
    """
    import subprocess
    if slug in _BOOK_SRC_DATE:
        return _BOOK_SRC_DATE[slug]
    d = None
    try:
        r = subprocess.run(["git", "log", "-1", "--format=%cs", "--",
                            os.path.join("data", "books", slug + ".json")],
                           cwd=ROOT, capture_output=True, text=True)
        d = (r.stdout or "").strip() or None
    except Exception:
        d = None
    _BOOK_SRC_DATE[slug] = d
    return d


def _book_lastmod(url, store, today):
    """The date this book page's own content last changed."""
    import hashlib
    import subprocess
    import re as _re
    rel = url.split("tantawe.pages.dev/", 1)[-1]
    parts = [x for x in rel.split("/") if x]
    if len(parts) >= 2 and parts[0] == "books":
        d = _book_source_date(parts[1])
        if d:
            return d
    if not rel.endswith("/"):
        return today
    path = rel + "index.html"
    full = os.path.join(ROOT, path)
    if not os.path.exists(full):
        return today
    try:
        text = open(full, encoding="utf-8", errors="replace").read()
    except Exception:
        return today
    m = _re.search(r"<main[^>]*>(.*?)</main>", text, _re.S)
    h = hashlib.sha1((m.group(1) if m else text).encode("utf-8")).hexdigest()
    entry = store.get(path)
    if entry and entry.get("h") == h:
        return entry.get("d")
    try:
        head = subprocess.run(["git", "show", "HEAD:" + path], cwd=ROOT,
                              capture_output=True, text=True)
        if head.returncode == 0 and head.stdout:
            mh = _re.search(r"<main[^>]*>(.*?)</main>", head.stdout, _re.S)
            if hashlib.sha1((mh.group(1) if mh else head.stdout).encode("utf-8")).hexdigest() == h:
                cd = subprocess.run(["git", "log", "-1", "--format=%cs", "--", path],
                                    cwd=ROOT, capture_output=True, text=True).stdout.strip()
                d = cd or today
                store[path] = {"h": h, "d": d}
                return d
    except Exception:
        pass
    store[path] = {"h": h, "d": today}
    return today


def patch_sitemap(urls):
    """The book shelf writes its own sitemap, sitemap-books.xml.

    Main's order of 28 Dec: the main sitemap stays small (the pages worth
    crawling) and the ~3,000 chapter URLs move to their own file, listed in
    robots.txt as a second Sitemap line. Nothing is blocked or de-indexed -
    a sitemap is a hint, and a new site that hands a crawler 3,000 weak URLs
    in one file is sending a weak signal instead of a strong one.
    """
    import urllib.parse
    today = datetime.date.today().isoformat()
    store = _book_content_store()
    block = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, pri in urls:
        loc = urllib.parse.quote(u, safe=":/?&=#%+,;@!$'()*~[]")
        block.append("  <url><loc>%s</loc><lastmod>%s</lastmod><changefreq>monthly</changefreq><priority>%.1f</priority></url>"
                     % (loc, _book_lastmod(u, store, today), pri))
    _save_book_content_store(store)
    block.append("</urlset>")
    write("sitemap-books.xml", "\n".join(block) + "\n")
    return len(urls)

def patch_search(entries, only=None):
    """Replace the book rows in the site search.

    A partial build (one or a few books) must not wipe the rows of the books it
    did not build: that is exactly how five books ended up live on /books/ but
    invisible to search. Only a full build replaces every book row."""
    try: rows = json.load(open(os.path.join(ROOT, "search.json"), encoding="utf-8"))
    except Exception: rows = []

    def built(url):
        parts = str(url).split("/")
        return len(parts) >= 3 and parts[1] == "books" and (only is None or parts[2] in only)

    rows = [r for r in rows if not (str(r.get("u", "")).startswith("/books") and built(r.get("u", "")))]
    rows.extend(entries)
    write("search.json", json.dumps(rows, ensure_ascii=False, separators=(",", ":")))

def main(only=None):
    books = []
    for f in sorted(os.listdir(DATA)):
        if not f.endswith(".json"): continue
        b = json.load(open(os.path.join(DATA, f), encoding="utf-8"))
        if not b.get("chapters"): continue
        books.append(b)
    order = {"adab": 0, "tarikh": 1, "rihla": 2, "ulum": 3, "din": 4}
    books.sort(key=lambda b: (order.get(b["cat"], 9), -b.get("chars", 0)))
    units_by_slug, urls, search = {}, [], []
    for b in books:
        units = plan(b)
        units_by_slug[b["slug"]] = units
        if only and b["slug"] not in only:
            urls.append((SITE + "/books/%s/" % b["slug"], 0.8)); continue
        write("books/%s/index.html" % b["slug"], book_page(b, units))
        write("books/covers/%s.svg" % b["slug"], cover_svg(b))
        urls.append((SITE + "/books/%s/" % b["slug"], 0.8))
        search.append({"u": "/books/%s/" % b["slug"], "l": "ar", "t": b["ws"] + " — " + b["author"],
                       "s": (b.get("blurb") or "")[:160]})
        for i in range(len(units)):
            if only and b["slug"] not in only:
                if INDEX_BOOK_CHAPTERS:
                    urls.append((SITE + "/books/%s/%s/" % (b["slug"], units[i]["slug"]), 0.6))
                continue
            write("books/%s/%s/index.html" % (b["slug"], units[i]["slug"]), chapter_page(b, units, i))
            if INDEX_BOOK_CHAPTERS:
                urls.append((SITE + "/books/%s/%s/" % (b["slug"], units[i]["slug"]), 0.6))
            search.append({"u": "/books/%s/%s/" % (b["slug"], units[i]["slug"]), "l": "ar",
                           "t": units[i]["title"] + " — " + b["ws"], "s": b["ws"] + " · " + b["author"]})
    write("books/index.html", index_page(books, units_by_slug))
    urls.insert(0, (SITE + "/books/", 0.9))
    search.append({"u": "/books/", "l": "ar", "t": "الكتب — مكتبة عربية في الملك العام",
                   "s": "كتب عربية كاملة في الملك العام: أدب وتاريخ ورحلات وعلوم."})
    for asset in ("books.css", "books.js"):
        src = os.path.join(HERE, asset)
        if os.path.exists(src):
            write(asset, open(src, encoding="utf-8").read())
    write("data/books.json", json.dumps({"books": [
        {"slug": b["slug"], "title": b["ws"], "author": b["author"], "category": b["cat"],
         "category_ar": SUBCATS.get(b["cat"], ""), "chapters": len(units_by_slug[b["slug"]]),
         "chars": b.get("chars", 0), "died": b.get("died"), "blurb": b.get("blurb") or "",
         "url": "/books/%s/" % b["slug"], "cover": "/books/covers/%s.svg" % b["slug"]}
        for b in books]}, ensure_ascii=False, indent=1))
    n = patch_sitemap(urls)
    patch_search(search, only)
    total_ch = sum(len(u["blocks"]) and sum(len(x["x"]) for x in u["blocks"]) for b in books for u in units_by_slug[b["slug"]])
    print("books=%d pages=%d sitemap=%d chars=%d" % (len(books), len(urls), n, total_ch))

if __name__ == "__main__":
    import sys
    main(set(sys.argv[1:]) or None)
