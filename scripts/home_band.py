"""The homepage after the stage: what the site actually has, in sections.

A library homepage does not stop at a headline. Under the short hero this
writes, straight from data/: the newest articles as covers, then a row from
each section (tools, games, software) with a heading and a "see all" link.
Rendered between the band:start / band:end markers in index.html. Idempotent:
the same data writes the same bytes.
"""
import datetime
import html
import json
import os
import re
from site_config import SITE, HOST, LEGACY_SITES, rel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "index.html")
DATA = os.path.join(ROOT, "data", "articles.json")

COUNT = 6

# The homepage sections as tabs. Every section is still written into the HTML -
# a tab only decides what is shown, never what exists - so a crawler and a
# no-JS reader get the whole page.
TABS = [("articles", "المقالات"), ("tools", "الأدوات"), ("games", "الألعاب"),
        ("software", "البرامج"), ("books", "الكتب")]
START = "<!-- band:start -->"
END = "<!-- band:end -->"

MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
             "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
CATS = {"news": ("أخبار", "News"), "sport": ("رياضة", "Sport"),
        "world": ("عالم", "World"), "tools": ("أدوات", "Tools"),
        "books": ("كتب", "Books")}

TOOLS = [
    ("/cv/", "السيرة الذاتية", "CV builder", "CV"),
    ("/invoice/", "الفاتورة", "Invoice", "INV"),
    ("/room/", "صمّم أوضتك", "Design your room", "ROOM"),
    ("/tools/photo/", "قص صورة الباسبور", "Passport photo", "ID"),
    ("/center/", "مدار — سنتر تعليمي", "Tutoring centre", "MADAR"),
    ("/broiler/", "عنبر — دورة تسمين", "Broiler cycle", "ANBAR"),
]


def e(s):
    return html.escape(str(s), quote=True)


def bi(ar, en):
    return '<span data-l="ar">%s</span><span data-l="en">%s</span>' % (ar, en)


def date_ar(iso):
    d = datetime.date.fromisoformat(iso)
    return "%s %s %s" % (str(d.day).translate(AR_DIGITS), MONTHS_AR[d.month - 1],
                         str(d.year).translate(AR_DIGITS))


def date_en(iso):
    d = datetime.date.fromisoformat(iso)
    return "%s %s %s" % (d.day, ["January", "February", "March", "April", "May", "June",
                                 "July", "August", "September", "October", "November",
                                 "December"][d.month - 1], d.year)


def pick(articles, count=COUNT):
    dated = [a for a in articles if a.get("date") and a.get("title", {}).get("ar")]
    dated.sort(key=lambda a: (a["date"], a.get("id", "")), reverse=True)
    return dated[:count]


def strip(title_ar, title_en, href):
    return ('<div class="strip"><h2 class="strip-h">%s</h2>'
            '<a class="strip-a" href="%s">%s ←</a></div>'
            % (bi(title_ar, title_en), href, bi("شوف الكل", "See all")))


def article_card(a):
    """An article on the home grid: the text card, the way it was before the
    cover grid - category, date, then the title."""
    cat = a.get("category") or "world"
    cat_ar, cat_en = CATS.get(cat, (cat, cat))
    ta = a["title"]["ar"]
    te = a["title"].get("en") or ta
    return (
        '<a class="art" href="/article-%s">'
        '<span class="art-meta"><span class="art-cat">%s</span>'
        '<span class="art-sep" aria-hidden="true">·</span>'
        '<time datetime="%s">%s</time></span>'
        '<h3 class="art-title">%s</h3>'
        '</a>' % (a["id"], bi(cat_ar, cat_en), a["date"],
                  bi(date_ar(a["date"]), date_en(a["date"])),
                  bi(ta, te))
    )


def tile(href, title_ar, title_en, kicker_ar="", kicker_en="", image=None, mono=None):
    art = ('<img src="/%s" alt="" loading="lazy" width="300" height="400">' % image
           if image else
           '<span class="tile-monogram">%s</span>' % (mono or title_ar[:2]))
    kick = ('<span class="tile-k">%s</span>' % bi(kicker_ar, kicker_en)) if kicker_ar else ""
    return ('<a class="tile" href="%s"><span class="tile-art">%s</span>'
            '<h3 class="tile-t">%s</h3>%s</a>'
            % (href, art, bi(title_ar, title_en), kick))


def book_card(b):
    """A book on the shelf. The jacket is the section's own colour unless the
    books build gives us an image; the title and author sit under it like
    every other card on this page."""
    title = b.get("title") or ""
    if isinstance(title, dict):
        title_ar = title.get("ar") or ""
        title_en = title.get("en") or title_ar
    else:
        title_ar = title_en = str(title)
    author = b.get("author") or ""
    if isinstance(author, dict):
        author = author.get("ar") or author.get("en") or ""
    slug = b.get("slug") or b.get("id") or ""
    cover = b.get("cover")
    if cover:
        art = ('<span class="tile-art"><img src="/%s" alt="" loading="lazy" '
               'width="300" height="400"></span>' % cover.lstrip("/"))
    else:
        art = ('<span class="cover cover--books"><span class="cover-chip">%s</span>'
               '<span class="cover-f"><span>TANTAWE</span>%s</span></span>'
               % (bi("كتب", "Books"), bi(author, author)))
    # the jacket already carries the title and the author, so the line under it
    # says something new: how long the book is and what shelf it sits on
    chapters = b.get("chapters")
    cat = b.get("category_ar") or ""
    meta_ar = ("%s باب" % str(chapters).translate(AR_DIGITS)) if chapters else ""
    meta = " · ".join(x for x in (cat, meta_ar) if x)
    return ('<a class="art-card" href="/books/%s/">%s<h3 class="art-title">%s</h3>'
            '<span class="art-meta"><span class="art-mins">%s</span>'
            '<span class="art-by">%s</span></span></a>'
            % (slug, art, bi(title_ar, title_en), e(meta), bi(author, author)))


def load(name, key):
    path = os.path.join(ROOT, "data", name)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f).get(key, [])


def render(articles):
    out = [START, ""]
    out.append('<div class="wrap"><div class="tabs" role="tablist" aria-label="أقسام الموقع">'
               + "".join('<button class="tab" type="button" role="tab" data-tab-btn="%s" '
                         'aria-selected="%s">%s</button>' % (k, "true" if i == 0 else "false", label)
                         for i, (k, label) in enumerate(TABS))
               + '</div></div>')
    out.append('<section class="home-sec" data-tab="articles" aria-labelledby="home-latest">')
    out.append('<div class="wrap">')
    out.append(strip("أحدث المقالات", "Latest articles", "/articles"))
    out.append('<div class="home-grid art-list">')
    out.append("".join(article_card(a) for a in articles))
    out.append('</div></div></section>')

    out.append('<section class="home-sec" data-tab="tools" aria-labelledby="home-tools"><div class="wrap">')
    out.append(strip("أدوات", "Tools", "/tools"))
    out.append('<div class="home-grid">')
    out.append("".join(tile(h, ar, en, "أداة", "Tool", mono=m) for h, ar, en, m in TOOLS))
    out.append('</div></div></section>')

    # only games that really resolve: not marked draft, and either a folder we
    # publish or a live external app. A stale host in games.json must never
    # become a dead link on the homepage.
    games = []
    for g in load("games.json", "games"):
        if g.get("draft"):
            continue
        url = rel(g.get("url") or "")
        if url.startswith("http"):
            games.append(g)
        else:
            parts = url.strip("/").split("/")
            if len(parts) >= 2 and os.path.isdir(os.path.join(ROOT, parts[0], parts[1])):
                games.append(g)
    if games:
        out.append('<section class="home-sec" data-tab="games" aria-labelledby="home-games"><div class="wrap">')
        out.append(strip("ألعاب", "Games", "/games"))
        out.append('<div class="home-grid">')
        for g in games[:6]:
            out.append(tile(rel(g.get("url") or "/games/%s/" % g["id"]), g["title"]["ar"],
                            g["title"].get("en") or g["title"]["ar"],
                            "لعبة", "Game", image=g.get("image")))
        out.append('</div></div></section>')

    soft = load("software.json", "software")
    if soft:
        out.append('<section class="home-sec" data-tab="software" aria-labelledby="home-software"><div class="wrap">')
        out.append(strip("برامج", "Software", "/software"))
        out.append('<div class="home-grid">')
        for x in soft:
            out.append(tile(rel(x["url"]),
                            x["title"]["ar"], x["title"].get("en") or x["title"]["ar"],
                            x.get("kind", {}).get("ar", ""), x.get("kind", {}).get("en", ""),
                            image=x.get("image"), mono=x["title"]["ar"][:1]))
        out.append('</div></div></section>')

    books = load("books.json", "books")
    if books:
        out.append('<section class="home-sec" data-tab="books" aria-labelledby="home-books"><div class="wrap">')
        out.append(strip("كتب", "Books", "/books"))
        out.append('<div class="home-grid art-list">')
        out.append("".join(book_card(b) for b in books[:6]))
        out.append('</div></div></section>')

    out.append(END)
    return "\n".join(out)


def main():
    with open(DATA, encoding="utf-8") as f:
        articles = json.load(f)["articles"]
    block = render(pick(articles))
    with open(PAGE, encoding="utf-8") as f:
        html = f.read()
    if START not in html or END not in html:
        raise SystemExit("index.html is missing the band:start / band:end markers")
    html = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda m: block, html, flags=re.S)
    with open(PAGE, "w", encoding="utf-8") as f:
        f.write(html)
    print("home: %d sections" % block.count('class="home-sec"'))


if __name__ == "__main__":
    main()
