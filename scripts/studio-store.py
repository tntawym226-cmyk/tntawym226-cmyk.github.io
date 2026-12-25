"""Rebuild the games section as a studio storefront.

    python3 scripts/studio-store.py

Reads data/studio.json and writes:
  games.html   the shelf (hero, one featured game, the grid, the studio note)
  games/store.css
Everything else on games.html (rail, head, footer) is left as it is.
"""
import hashlib
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEATURED = "football"


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def load():
    with open(os.path.join(ROOT, "data", "studio.json"), encoding="utf-8") as f:
        return json.load(f)


def href(g):
    if g.get("external"):
        return g["external"]
    return "/games/%s/" % g["dir"].split("/")[-1]


def card(g):
    gid = g["id"]
    base = os.path.join(ROOT, "images", "%s-box" % gid)
    v420 = sha(base + "-420.webp") if os.path.exists(base + "-420.webp") else "1"
    v760 = sha(base + "-760.webp") if os.path.exists(base + "-760.webp") else "1"
    ext = ' target="_blank" rel="noopener noreferrer"' if g.get("external") else ""
    return (
        '<a class="gcard" href="%(href)s"%(ext)s>'
        '<span class="gcard-art">'
        '<picture>'
        '<source type="image/webp" srcset="/images/%(id)s-box-420.webp?v=%(v4)s 420w, /images/%(id)s-box-760.webp?v=%(v7)s 760w" '
        'sizes="(max-width: 559px) 46vw, (max-width: 899px) 30vw, 260px">'
        '<img src="/images/%(id)s-box.jpg" alt="%(ar)s" width="420" height="560" loading="lazy" decoding="async">'
        '</picture>'
        '</span>'
        '<span class="gcard-body">'
        '<span class="gcard-name"><span data-l="ar">%(ar)s</span><span data-l="en">%(en)s</span></span>'
        '<span class="gcard-meta"><span data-l="ar">%(genre)s</span><span data-l="en">%(genren)s</span>'
        '<i aria-hidden="true">·</i><b>%(stages)s</b></span>'
        '</span>'
        '</a>'
    ) % {
        "href": href(g), "ext": ext, "id": gid, "v4": v420, "v7": v760,
        "ar": esc(g["ar"]), "en": esc(g["en"]),
        "genre": esc(g["genre_ar"]), "genren": esc(g["genre_en"]),
        "stages": esc(g["stages"]["ar"]),
    }


def main():
    doc = load()
    games = doc["games"]
    feat = [g for g in games if g["id"] == FEATURED][0]
    rest = [g for g in games if g["id"] != FEATURED]
    count = len(games)
    ar_count = "".join(chr(0x660 + int(d)) for d in str(count))

    feat_ver = sha(os.path.join(ROOT, "games", FEATURED, "cover.jpg"))
    featured = (
        '<a class="gfeature" href="%s">'
        '<span class="gfeature-art"><img src="/games/%s/cover.jpg?v=%s" alt="%s" width="1200" height="630" fetchpriority="high"></span>'
        '<span class="gfeature-cta"><span data-l="ar">العب دلوقتي</span><span data-l="en">Play now</span><i aria-hidden="true">←</i></span>'
        '</a>'
    ) % (href(feat), FEATURED, feat_ver, esc(feat["ar"]))
    main = """
<section class="gstore-top">
  <div class="wrap">
    <p class="gstore-eyebrow"><span class="dot" aria-hidden="true"></span><span data-l="ar">استوديو طنطاوي</span><span data-l="en">TANTAWE GAMES</span></p>
    <h1 class="gstore-title"><span data-l="ar">ألعاب تفتح من المتصفح</span><span data-l="en">Games that open in the browser</span></h1>
    <p class="gstore-lede"><span data-l="ar">%s لعبة، كل واحدة بعالمها وألوانها واسمها. بتفتح على طول على الموبايل والكمبيوتر، وبتشتغل من غير نت بعد أول زيارة.</span><span data-l="en">%s games, each with its own world, palette and name. They open straight away on phone and desktop, and work offline after the first visit.</span></p>
    <div class="gstore-stats">
      <span><b>%s</b><span data-l="ar">لعبة</span><span data-l="en">games</span></span>
      <span><b>٦</b><span data-l="ar">أجناس</span><span data-l="en">genres</span></span>
      <span><b>٤٠٠+</b><span data-l="ar">مرحلة</span><span data-l="en">stages</span></span>
    </div>
  </div>
</section>

<section class="gstore-featured"><div class="wrap">%s</div></section>

<section class="gstore-shelf">
  <div class="wrap">
    <div class="gshelf-head">
      <h2><span data-l="ar">الرف</span><span data-l="en">The shelf</span></h2>
      <span class="gshelf-count"><span data-l="ar">%s لعبة</span><span data-l="en">%s games</span></span>
    </div>
    <div class="gshelf">
%s
    </div>
  </div>
</section>

<section class="gstore-note"><div class="wrap">
  <p><span data-l="ar">كل لعبة هنا بتتحفظ على جهازك، وبتشتغل من غير حساب. الأسماء والأغلفة والمراحل من استوديو طنطاوي.</span><span data-l="en">Every game saves on your device and works without an account. Names, covers and levels come from TANTAWE GAMES.</span></p>
</div></section>
""" % (ar_count, count, ar_count, featured, ar_count, count, "\n".join(card(g) for g in rest))

    path = os.path.join(ROOT, "games.html")
    s = read(path)
    start = s.index('<main id="main">')
    end = s.index("</main>") + len("</main>")
    s = s[:start] + '<main id="main">' + main + "</main>" + s[end:]
    # drop the stray markup that used to trail </html>
    tail = s.index("</html>") + len("</html>")
    s = s[:tail] + "\n"
    if "/games/store.css" not in s:
        s = s.replace("</head>", '<link rel="stylesheet" href="/games/store.css?v=1">\n</head>', 1)
    # the page's own share card follows the new storefront
    s = s.replace('<meta property="og:image" content="https://tantawe.pages.dev/og/games.jpg">',
                  '<meta property="og:image" content="https://tantawe.pages.dev/og/games-store.jpg">')
    s = s.replace('<meta name="twitter:image" content="https://tantawe.pages.dev/og/games.jpg">',
                  '<meta name="twitter:image" content="https://tantawe.pages.dev/og/games-store.jpg">')
    write(path, s)
    print("games.html rebuilt:", count, "games,", len(rest), "on the shelf")


if __name__ == "__main__":
    main()
