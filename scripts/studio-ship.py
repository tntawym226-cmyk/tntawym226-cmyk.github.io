"""Put the studio line-up on the site.

    python3 scripts/studio-ship.py

Reads data/studio.json (the single source of names, palettes, marks and
chapters) and applies it everywhere a game's name shows up:

  data/games.json          titles, nav labels, genre, cover path
  games/<id>/index.html    <title>, description, og/twitter, JSON-LD, apple title
  games/<id>/brand.js      name, tagline, description, mark (appended override)
  games/<id>/manifest...   name, short_name
  every *.html             the games sub-nav in the rail
  index.html               the game tiles
  search.json              the search entries

It is safe to run twice: every edit is written from the source, not added to.
"""
import hashlib
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

# data/games.json uses older ids for four games
GAMES_JSON_ID = {"football": "eldawry", "candy": "halwa", "word": "kalima", "shebin": "shebin-game"}

# brand.js global, and the level-screen container the studio strip sits above
BRAND_GLOBAL = {
    "candy": "HALWA", "chess": "BRAND", "defense": "DEFENSE", "farm": "MAZRAA",
    "mahafza": "MAHAFZA", "makalee": "MAKALEE", "puzzle": "PUZZLE", "quiz": "TAHADDY",
    "runner": "RUNNER", "survival": "SUMUD", "tarneeb": "TARNEEB", "taula": "TAULA_BRAND",
    "tuktuk": "TUKTUK_BRAND", "word": "KALIMA",
}
# The strip is off: every game that has chapters already names them on its own
# level screen, and a second band above them read as noise. Kept here so the
# hook is documented if a game ever needs it.
LEVELS_SELECTOR = {}

TIP = {
    "quiz": "٥ أسئلة كل يوم، وبتتغير ١٢ بالليل بتوقيت القاهرة.",
    "tuktuk": "الترتيب هو اللعبة: نفس الطلبات بترتيب تاني بتجيب فلوس أقل.",
    "factory": "أبطأ ماكينة هي اللي بتحدد سرعة المصنع كله.",
    "mahafza": "المية والكهربا قبل العمارات، وإلا الناس تمشي.",
    "football": "الماتش بيتكسب في النص، مش في الهجوم بس.",
    "candy": "التبديل اللي بيعمل ٤ بيبني قنبلة.",
    "word": "ست محاولات وخمس حروف، والحرف الغلط في مكانه بيتلوّن.",
    "makalee": "الجاذبية بترجّع الكورة — استغل الزاوية مش القوة.",
    "defense": "برج على المنحنى بيضرب أطول من برج على طريق مستقيم.",
    "tarneeb": "المزايدة على قد إيدك، مش على قد اللي نفسك فيه.",
    "farm": "السعر بيتغير مع الموسم — ابيع وإنت عارف السوق.",
    "puzzle": "كل حاجة بتتحرك: اقطع الحبل في التوقيت، مش في المكان.",
    "chess": "القطعة اللي مش بتعمل حاجة هي اللي بتخسر الماتش.",
    "taula": "البلاطة اللي بتفتح اللعبة مش دايمًا أعلى رقم.",
    "survival": "كل موجة بتديك ترقية — اختار اللي يكمّل سلاحك.",
    "runner": "النطة بتخلص على الأرض: استغل الإيقاع تزود سرعتك.",
    "basra": "الجاك بياخد الطاولة، والبصرة بـ١٠. عدّ اللي على الأرض.",
    "koshk": "السمعة هي رأس المال: سعر عادل بيجيب زباين الشهر الجاي.",
    "shebin": "الشوارع حقيقية — خد بالك من الإشارات.",
}


def load(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


def save(name, obj):
    with open(os.path.join(DATA, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")


def sha1_file(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def js(s):
    return json.dumps(s, ensure_ascii=False)


# ------------------------------------------------------------------ 1. data
def update_games_json(games):
    doc = load("games.json")
    by_id = {GAMES_JSON_ID.get(g["id"], g["id"]): g for g in games}
    for entry in doc["games"]:
        g = by_id.get(entry["id"])
        if not g:
            continue
        entry["title"] = {"ar": g["ar"], "en": g["en"]}
        entry["nav"] = {"ar": g["ar"], "en": g["en"]}
        entry["subtitle"] = {"ar": g["tag_ar"], "en": g["tag_en"]}
        entry["kind"] = {"ar": g["genre_ar"], "en": g["genre_en"]}
        entry["image"] = "images/%s-box.jpg" % g["id"]
        entry["logo"] = "games/%s/logo.svg" % g["dir"].split("/")[-1]
        entry["stages"] = g["stages"]
    save("games.json", doc)
    return {e["id"]: e for e in doc["games"]}


# ------------------------------------------------------------------ 2. nav
NAV_RE = None


def update_nav(games, gj):
    """The rail's games sub-nav, on every page of the site."""
    pairs = []
    for g in games:
        entry = gj.get(GAMES_JSON_ID.get(g["id"], g["id"]))
        if not entry:
            continue
        href = entry["url"]
        href = href.replace("https://tantawe.pages.dev", "")
        pairs.append((href, g["ar"], g["en"]))
    changed = 0
    files = 0
    for base, dirs, names in os.walk(ROOT):
        if "/.git" in base or "/games/" in base:
            continue
        for name in names:
            if not name.endswith(".html"):
                continue
            path = os.path.join(base, name)
            text = read(path)
            orig = text
            for href, ar, en in pairs:
                pattern = re.compile(
                    r'(<a href="%s"[^>]*>)<span data-l="ar">[^<]*</span><span data-l="en">[^<]*</span>(</a>)'
                    % re.escape(href))
                text = pattern.sub(lambda m: m.group(1) + '<span data-l="ar">%s</span><span data-l="en">%s</span>' % (esc(ar), esc(en)) + m.group(2), text)
            if text != orig:
                write(path, text)
                changed += 1
            files += 1
    print("nav: %d files rewritten of %d" % (changed, files))


# ------------------------------------------------------------------ 3. pages
def desc_for(g):
    return "%s — %s. %s. %s" % (g["en"], g["ar"], g["tag_ar"], g["stages"]["ar"])


def update_game_page(g):
    d = os.path.join(ROOT, g["dir"])
    page = os.path.join(d, "index.html")
    if not os.path.exists(page):
        return
    cover = os.path.join(d, "cover.jpg")
    ver = sha1_file(cover) if os.path.exists(cover) else "1"
    img = "https://tantawe.pages.dev/games/%s/cover.jpg?v=%s" % (g["dir"].split("/")[-1], ver)
    title = "%s — %s" % (g["ar"], g["en"])
    desc = desc_for(g)
    s = read(page)
    s = re.sub(r"<title>.*?</title>", "<title>%s</title>" % esc(title), s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">',
               '<meta name="description" content="%s">' % esc(desc), s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*(">)', lambda m: m.group(1) + esc(title) + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*(">)', lambda m: m.group(1) + esc(desc) + m.group(2), s, count=1)
    s = re.sub(r'(<meta name="twitter:title" content=")[^"]*(">)', lambda m: m.group(1) + esc(title) + m.group(2), s, count=1)
    s = re.sub(r'(<meta name="twitter:description" content=")[^"]*(">)', lambda m: m.group(1) + esc(desc) + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:image" content=")[^"]*(">)', lambda m: m.group(1) + img + m.group(2), s, count=1)
    s = re.sub(r'(<meta name="twitter:image" content=")[^"]*(">)', lambda m: m.group(1) + img + m.group(2), s, count=1)
    s = re.sub(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*(">)',
               lambda m: m.group(1) + esc(g["en"]) + m.group(2), s, count=1)
    # the JSON-LD block: name and description only
    def fix_ld(m):
        block = m.group(0)
        block = re.sub(r'"name": "[^"]*"', '"name": %s' % json.dumps(g["ar"] + " " + g["en"], ensure_ascii=False), block, count=1)
        block = re.sub(r'"description": "[^"]*"', '"description": %s' % json.dumps(desc, ensure_ascii=False), block, count=1)
        block = re.sub(r'"image": "[^"]*"', '"image": %s' % json.dumps(img, ensure_ascii=False), block, count=1)
        return block
    s = re.sub(r'<script type="application/ld\+json">.*?</script>', fix_ld, s, count=1)
    # studio assets (replace whatever an earlier run wrote, so the config is
    # always the one in data/studio.json)
    s = re.sub(r'<script>window\.GAME_STUDIO=.*?</script>\n?', '', s, flags=re.S)
    s = re.sub(r'<script src="/games/studio/studio\.js[^"]*" defer></script>\n?', '', s)
    if "studio/studio.css" not in s:
        s = s.replace("</head>", '<link rel="stylesheet" href="/games/studio/studio.css?v=1">\n</head>', 1)
    if True:
        cfg = {
            "id": g["id"], "ar": g["ar"], "en": g["en"],
            "mark": "/games/%s/logo.svg" % g["dir"].split("/")[-1],
            "cover": "/games/%s/cover.jpg" % g["dir"].split("/")[-1],
            "box": "/images/%s-box.jpg" % g["id"],
            "tag": g["tag_ar"], "stages": g["stages"]["ar"],
            "palette": g["palette"], "tip": TIP.get(g["id"], ""),
            "chapters": [c[0] for c in g["chapters"]],
        }
        if g["id"] in LEVELS_SELECTOR:
            cfg["levels"] = LEVELS_SELECTOR[g["id"]]
        block = ('<script>window.GAME_STUDIO=%s;</script>\n'
                 '<script src="/games/studio/studio.js?v=1" defer></script>\n' % json.dumps(cfg, ensure_ascii=False))
        s = s.replace("</body>", block + "</body>", 1)
    write(page, s)

    # brand.js override
    var = BRAND_GLOBAL.get(g["id"])
    brand = os.path.join(d, "brand.js")
    if var and os.path.exists(brand):
        s = read(brand)
        marker = "/* TANTAWE GAMES line-up"
        if marker in s:
            s = s[:s.index(marker)].rstrip() + "\n"
        logo = read(os.path.join(d, "logo.svg")).strip()
        s += ('\n%s: name, tagline, description and mark come from data/studio.json */\n'
              '(function (B) {\n  if (!B) return;\n'
              '  B.name = { ar: %s, en: %s };\n'
              '  B.sub = { ar: %s, en: %s };\n'
              '  B.desc = { ar: %s, en: %s };\n'
              '  B.logo = %s;\n'
              '  B.studio = %s;\n'
              '})(window.%s);\n') % (
            marker, js(g["ar"]), js(g["en"]), js(g["tag_ar"]), js(g["tag_en"]),
            js(desc), js(desc), js(logo), json.dumps(g["palette"], ensure_ascii=False), var)
        write(brand, s)

    # manifest
    man = os.path.join(d, "manifest.webmanifest")
    if os.path.exists(man):
        try:
            m = json.loads(read(man))
        except ValueError:
            m = None
        if isinstance(m, dict):
            m["name"] = "%s — %s" % (g["ar"], g["en"])
            m["short_name"] = g["en"]
            m["description"] = desc_for(g)
            write(man, json.dumps(m, ensure_ascii=False, indent=1) + "\n")


# ------------------------------------------------------------------ 4. home
def update_home(games):
    path = os.path.join(ROOT, "index.html")
    s = read(path)
    for g in games:
        gid = g["id"]
        entry_id = GAMES_JSON_ID.get(gid, gid)
        href = "/games/%s/" % g["dir"].split("/")[-1]
        if g.get("external"):
            href = g["external"]
        pattern = re.compile(
            r'<a class="tile" href="%s"><span class="tile-art"><img src="[^"]*"([^>]*)></span>'
            r'<h3 class="tile-t"><span data-l="ar">[^<]*</span><span data-l="en">[^<]*</span></h3>'
            r'<span class="tile-k"><span data-l="ar">[^<]*</span><span data-l="en">[^<]*</span></span></a>'
            % re.escape(href))
        def rep(m):
            return ('<a class="tile" href="%s"><span class="tile-art"><img src="/images/%s-box.jpg"%s></span>'
                    '<h3 class="tile-t"><span data-l="ar">%s</span><span data-l="en">%s</span></h3>'
                    '<span class="tile-k"><span data-l="ar">%s</span><span data-l="en">%s</span></span></a>'
                    % (href, gid, m.group(1), esc(g["ar"]), esc(g["en"]),
                       esc(g["genre_ar"]), esc(g["genre_en"])))
        s = pattern.sub(rep, s)
    write(path, s)


# ------------------------------------------------------------------ 5. search
def update_search(games, gj):
    path = os.path.join(ROOT, "search.json")
    doc = json.loads(read(path))
    by_url = {}
    for g in games:
        by_url["/games/%s/" % g["dir"].split("/")[-1]] = g
    n = 0
    for item in doc:
        g = by_url.get(item.get("u"))
        if not g:
            continue
        item["t"] = "%s — %s" % (g["ar"], g["en"])
        item["s"] = "%s. %s" % (g["tag_ar"], g["stages"]["ar"])
        n += 1
    write(path, json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n")
    print("search: %d game rows" % n)


def main():
    studio = load("studio.json")
    games = studio["games"]
    gj = update_games_json(games)
    for g in games:
        if not g.get("external"):
            update_game_page(g)
    update_home(games)
    update_nav(games, gj)
    update_search(games, gj)
    print("done")


if __name__ == "__main__":
    main()
