"""آخر ما نزل — the strip of newest articles under the homepage stage.

The homepage was a signpost: a headline and four doors, with nothing on it
that came from the site itself. This fills the space under the doors with the
newest real articles, read from data/articles.json, so the page shows what the
site actually published and links straight into it.

Rendered between the band:start / band:end markers in index.html. Idempotent:
running it twice with the same data writes the same bytes.
"""
import datetime
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "index.html")
DATA = os.path.join(ROOT, "data", "articles.json")

COUNT = 6
START = "<!-- band:start -->"
END = "<!-- band:end -->"

MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
             "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
MONTHS_EN = ["January", "February", "March", "April", "May", "June",
             "July", "August", "September", "October", "November", "December"]
AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
CATS = {"news": ("أخبار", "News"), "sport": ("رياضة", "Sport"), "world": ("عالمي", "World")}


def date_pair(iso):
    d = datetime.date.fromisoformat(iso)
    ar = "%s %s %s" % (str(d.day).translate(AR_DIGITS), MONTHS_AR[d.month - 1],
                       str(d.year).translate(AR_DIGITS))
    en = "%s %s %s" % (d.day, MONTHS_EN[d.month - 1], d.year)
    return ar, en


def pick(articles, count=COUNT):
    dated = [a for a in articles if a.get("date") and a.get("title", {}).get("ar")]
    dated.sort(key=lambda a: (a["date"], a.get("id", "")), reverse=True)
    return dated[:count]


def render(articles):
    rows = []
    for a in articles:
        ar, en = date_pair(a["date"])
        cat_ar, cat_en = CATS.get(a.get("category"), ("", ""))
        title_ar = a["title"]["ar"]
        title_en = a["title"].get("en") or title_ar
        rows.append(
            '      <li class="band-item">\n'
            '        <a href="/article-%s">\n'
            '          <span class="band-date"><span class="band-cat" data-l="ar">%s</span><span class="band-cat" data-l="en">%s</span><span data-l="ar">%s</span><span data-l="en">%s</span></span>\n'
            '          <span class="band-ttl"><span data-l="ar">%s</span><span data-l="en">%s</span></span>\n'
            '        </a>\n'
            '      </li>' % (a["id"], cat_ar, cat_en, ar, en, title_ar, title_en)
        )
    return (
        START + "\n"
        '<section class="band" aria-labelledby="band-title">\n'
        '  <div class="wrap band-in">\n'
        '    <div class="band-head">\n'
        '      <h2 class="band-title" id="band-title"><span data-l="ar">آخر ما نزل</span><span data-l="en">Latest</span></h2>\n'
        '      <a class="band-more" href="/articles.html"><span data-l="ar">كل المقالات</span><span data-l="en">All articles</span><span class="band-arrow" aria-hidden="true">←</span></a>\n'
        '    </div>\n'
        '    <ul class="band-list">\n'
        + "\n".join(rows) + "\n"
        '    </ul>\n'
        '  </div>\n'
        '</section>\n'
        + END
    )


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
    print("home band: %d article(s)" % block.count('class="band-item"'))


if __name__ == "__main__":
    main()
