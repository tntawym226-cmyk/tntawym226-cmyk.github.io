#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""TANTAWE site build.

Generates:
  og/*.png                1200x630 share cards (site, each game, each software item, each article)
  article-<id>.html       static, shareable, indexable page per article (real HTML body + OG + JSON-LD)
  sitemap.xml, robots.txt
  the SEO <head> block of every hand-written page
  the STATIC_ARTICLES map inside app.js

Run from anywhere:  python3 scripts/build.py
Needs python3 + google-chrome (headless, for the PNG cards). pngquant optional.
Safe to re-run: every output is regenerated from data/*.json.
"""
import datetime
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

import home_band
import clean_links
# The one place the site's own address is written. The sitemap, every
# canonical and every og:url are built from it, so a custom domain later is
# this line and nothing else.
SITE = "https://tantawe.pages.dev"
OG_DIR = os.path.join(ROOT, "og")


def font_stamp(name):
    """The ?v= stamp fonts.css carries for this font, so the preload asks for the
    same URL. Without it the browser fetches the font twice: once for the preload
    and once for the @font-face."""
    try:
        with open(os.path.join(ROOT, "fonts", name), "rb") as f:
            return hashlib.sha1(f.read()).hexdigest()[:8]
    except OSError:
        return None
TODAY = datetime.date.today().isoformat()

CATS = {
    "news": {"ar": "أخبار", "en": "News"},
    "sport": {"ar": "رياضة", "en": "Sport"},
    "world": {"ar": "عالمي", "en": "World"},
    "tools": {"ar": "أدوات", "en": "Tools"},
}
# --------------------------------------------------------------------------- #
# the one program a story points at
# --------------------------------------------------------------------------- #
# Only where the story is genuinely about that thing: a match report points at
# the football game, a rate story at the loan calculator, a breach at the
# password generator. An article with no honest match gets no link at all, so
# this is a hand-kept list of ids, never a rule by category.
ARTICLE_PROGRAM = {
    # football: match reports, transfers, the football business
    "erasmus-six-match-ban": "game-football",
    "kane-sports-personality": "game-football",
    "real-madrid-osasuna": "game-football",
    "bayern-first-defeat-hoffenhaim": "game-football",
    "chawinga-womens-footballer": "game-football",
    "barcelona-malaga-six": "game-football",
    "chelsea-london-city-lionesses": "game-football",
    "lloris-retires": "game-football",
    "england-womens-world-cup-draw": "game-football",
    "fox-netflix-world-cup-rights": "game-football",
    "celtic-europa-late-wins": "game-football",
    "eriksen-retires": "game-football",
    "real-madrid-arsenal-champions-league": "game-football",
    "rice-arsenal-contract": "game-football",
    "messi-year-by-year": "game-football",
    "liverpool-bezos-stake-approved": "game-football",
    "fa-cup-third-round-draw": "game-football",
    "real-madrid-athletic": "game-football",
    "man-city-ruling": "game-football",
    "arsenal-tottenham-derby": "game-football",
    "euro-2028-draw": "game-football",
    # motorsport: the driving game
    "vasseur-resigns-ferrari": "game-shebin",
    "mclaren-360-appeal": "game-shebin",
    "mclaren-norris-penalty-review": "game-shebin",
    "verstappen-abu-dhabi": "game-shebin",
    # a breach or an account warning: the password generator
    "india-banks-cyber-warning": "tools-password",
    "ryanair-jet2-apexx-breach": "tools-password",
    "ryanair-data-breach": "tools-password",
    "passport-data-exposure": "tools-password",
    "woolworths-cyber-attack": "tools-password",
    "openai-anthropic-encryption": "tools-password",
    # money: the thing the story is about, with the numbers in hand
    "trump-fed-rate-cut": "tools-loan",
    "nvidia-huang-pay-cut": "tools-salary",
    "euro-banknotes-redesign": "tools-currency",
    # a hard job market: the CV builder
    "china-graduate-job-search": "cv",
}


def _site_shell():
    """The tools and the programs are named and described in
    scripts/site-shell.py, which writes their pages. Reading that list here
    keeps one name and one description per program across the site."""
    import importlib.util
    path = os.path.join(ROOT, "scripts", "site-shell.py")
    spec = importlib.util.spec_from_file_location("tantawe_site_shell", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _programs():
    shell = _site_shell()
    out = {}
    for t in shell.TOOLS:
        out[t["slug"]] = {"href": shell.tool_href(t), "ar": t["ar"], "en": t["en"],
                          "d_ar": t["d_ar"], "d_en": t["d_en"],
                          "go_ar": "افتح الأداة", "go_en": "Open the tool"}
    for p in shell.PRODUCTS:
        game = p.get("kind") == "games"
        out[p["slug"]] = {"href": shell.product_href(p), "ar": p["title_ar"],
                          "en": p["title_en"], "d_ar": p["tag_ar"], "d_en": p["tag_en"],
                          "go_ar": "العب دلوقتي" if game else "افتح البرنامج",
                          "go_en": "Play now" if game else "Open it"}
    return out


PROGRAMS = _programs()

# The page a how-to story is about, linked in the last line of the text itself.
# Only for stories that walk through one of our own tools, hand-kept by id.
ARTICLE_TOOL_LINK = {
    "paint-quantity": ("/room/", "صمّم أوضتك واحسب الدهان في المتصفح",
                       "Design your room and work out the paint"),
    "tile-quantity": ("/room/", "صمّم أوضتك واحسب السيراميك في المتصفح",
                      "Design your room and work out the tiles"),
    "learning-centre-software": ("/center/", "مدار — إدارة سنتر تعليمي",
                                 "Madar: running a tutoring centre"),
    "broiler-cycle-cost": ("/broiler/", "عنبر — إدارة دورة التسمين",
                           "Anbar: running a broiler cycle"),
    "passport-photo-size": ("/tools/photo/", "قص صورة الباسبور على المقاس",
                            "Crop a passport photo to size"),
    "free-pos-system": ("/software-cashier", "الكاشير — نقطة بيع",
                        "The cashier: point of sale"),
}


def program_block(article_id):
    """The card that ends a story with the one program it belongs with."""
    p = PROGRAMS.get(ARTICLE_PROGRAM.get(article_id, ""))
    if not p:
        return ""
    return ('<section class="art-tool">'
            '<a class="art-tool-card" href="' + p["href"] + '">'
            '<span class="art-tool-kicker"><span data-l="ar">جرّب كمان</span>'
            '<span data-l="en">Try this too</span></span>'
            '<span class="art-tool-title"><span data-l="ar">' + e(p["ar"]) + '</span>'
            '<span data-l="en">' + e(p["en"]) + '</span></span>'
            '<span class="art-tool-desc"><span data-l="ar">' + e(p["d_ar"]) + '</span>'
            '<span data-l="en">' + e(p["d_en"]) + '</span></span>'
            '<span class="art-tool-go"><span data-l="ar">' + e(p["go_ar"]) + '</span>'
            '<span data-l="en">' + e(p["go_en"]) + '</span>'
            '<span class="arrow" aria-hidden="true">←</span></span>'
            '</a></section>\n')


MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
             "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
MONTHS_EN = ["January", "February", "March", "April", "May", "June",
             "July", "August", "September", "October", "November", "December"]
AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def e(s):
    return html.escape(str(s), quote=True)


def safe_id(ident):
    """File-name-safe form of an id, whatever characters it contains."""
    out = re.sub(r"[^\w\-]+", "-", str(ident)).strip("-")
    return out or "item"


def page_name(ident):
    return "article-" + safe_id(ident) + ".html"


def load(name):
    with open(os.path.join(ROOT, "data", name), encoding="utf-8") as f:
        return json.load(f)


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f:
        return f.read()


def write(name, text):
    path = os.path.join(ROOT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True) if os.path.dirname(name) else None
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", name)


def date_ar(iso):
    d = datetime.date.fromisoformat(iso)
    return "%s %s %s" % (str(d.day).translate(AR_DIGITS), MONTHS_AR[d.month - 1], str(d.year).translate(AR_DIGITS))


def date_en(iso):
    d = datetime.date.fromisoformat(iso)
    return "%s %s %s" % (d.day, MONTHS_EN[d.month - 1], d.year)


# --------------------------------------------------------------------------- #
# share cards
# --------------------------------------------------------------------------- #
MARK = ('<svg viewBox="0 0 240 240" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="2">'
        '<rect x="46" y="46" width="148" height="148"/>'
        '<rect x="46" y="46" width="148" height="148" transform="rotate(45 120 120)"/>'
        '<circle cx="120" cy="120" r="108"/>'
        '<rect x="76" y="76" width="88" height="88" transform="rotate(45 120 120)" opacity=".55"/></g>'
        '<path d="M120 110.5 L129.5 120 L120 129.5 L110.5 120 Z" fill="currentColor"/></svg>')

CARD_CSS = """
@font-face{font-family:'Alexandria';font-weight:700;src:url('fonts/alexandria-arabic.woff2') format('woff2')}
@font-face{font-family:'Cairo';font-weight:400;src:url('fonts/cairo-arabic.woff2') format('woff2')}
@font-face{font-family:'Cairo';font-weight:700;src:url('fonts/cairo-arabic.woff2') format('woff2')}
html,body{margin:0;padding:0;width:1200px;height:630px;overflow:hidden}
body{background:#050b14;color:#e9f0f9;font-family:'Cairo',system-ui,sans-serif;position:relative}
.bg{position:absolute;inset:0;overflow:hidden;z-index:0;
  background:
    radial-gradient(70% 60% at 90% -10%,rgba(77,155,255,.22),transparent 62%),
    radial-gradient(60% 55% at 4% 4%,rgba(56,201,240,.14),transparent 60%),
    linear-gradient(180deg,#061020,#050b14 55%,#04080f)}
.photo{position:absolute;left:0;top:0;width:680px;height:630px;background-position:center;
  background-size:cover;opacity:.34}
.scrim{position:absolute;inset:0;
  background:linear-gradient(to left,#050b14 34%,rgba(5,11,20,.90) 62%,rgba(5,11,20,.32) 100%)}
.glow{position:absolute;right:-180px;top:-220px;width:780px;height:780px;border-radius:50%;
  background:radial-gradient(circle,rgba(77,155,255,.22),rgba(77,155,255,0) 68%)}
.wm{position:absolute;left:-80px;bottom:-170px;width:580px;height:580px;color:rgba(77,155,255,.10)}
.wrap{position:absolute;inset:0;padding:54px 72px 48px;display:flex;flex-direction:column;
  justify-content:space-between;z-index:2}
.top{display:flex;align-items:center;gap:14px}
.top svg{width:32px;height:32px;color:#4d9bff;flex:none}
.brand{font:700 20px/1 'Alexandria';letter-spacing:.24em;color:#fff}
.sep{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.28)}
.host{font:400 17px/1 'Cairo';color:#7e8ea4;direction:ltr}
.kicker{font:700 19px/1.5 'Cairo';color:#4d9bff;letter-spacing:.02em}
.title{font:700 1px/1.34 'Alexandria';color:#fff;margin:14px 0 0;max-width:930px}
.desc{font:400 24px/1.7 'Cairo';color:#b6c4d6;margin:16px 0 0;max-width:880px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bot{display:flex;flex-direction:column;gap:16px}
.rule{height:2px;background:linear-gradient(to left,rgba(77,155,255,.85),rgba(77,155,255,0))}
.row{display:flex;justify-content:space-between;align-items:flex-end;gap:24px}
.foot-en{font:400 18px/1.5 'Cairo';color:#7e8ea4}
.foot-ar{font:700 18px/1.5 'Cairo';color:#b6c4d6}
"""


def title_size(text):
    n = len(text)
    if n <= 15:
        return 84
    if n <= 22:
        return 76
    if n <= 32:
        return 66
    if n <= 44:
        return 58
    if n <= 58:
        return 50
    return 44


def card_html(kicker, title, desc, foot_ar, foot_en, photo=None):
    photo_html = ('<div class="photo" style="background-image:url(\'%s\')"></div><div class="scrim"></div>' % photo) if photo else ""
    return ("<!doctype html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\"><style>"
            + CARD_CSS +
            "</style></head><body><div class=\"bg\">" + photo_html +
            '<div class="glow"></div><div class="wm">' + MARK + "</div></div>"
            '<div class="wrap">'
            '<div class="top">' + MARK + '<span class="brand">TANTAWE</span>'
            '<span class="sep"></span><span class="host">tantawe.pages.dev</span></div>'
            '<div><p class="kicker">' + e(kicker) + "</p>"
            '<p class="title" style="font-size:' + str(title_size(title)) + 'px">' + e(title) + "</p>"
            '<p class="desc">' + e(desc) + "</p></div>"
            '<div class="bot"><div class="rule"></div><div class="row">'
            '<span class="foot-ar">' + e(foot_ar) + "</span>"
            '<span class="foot-en">' + e(foot_en) + "</span>"
            "</div></div></div></body></html>")


def render_card(html_text, out_path):
    tmp = os.path.join(ROOT, "_card.tmp.html")
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(html_text)
    raw = out_path.replace(".png", ".raw.png")
    tail = ["--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1",
            "--window-size=1200,630", "--screenshot=" + raw, "--virtual-time-budget=3000",
            "file://" + tmp]
    ok = False
    for mode in ("--headless", "--headless=new", "--headless=old"):
        if os.path.exists(raw):
            os.remove(raw)
        subprocess.run(["google-chrome", mode] + tail,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if os.path.exists(raw) and os.path.getsize(raw) > 5000:
            ok = True
            break
    os.remove(tmp)
    if not ok:
        # Replacing a game's or an article's card with the site card would look
        # fine in a diff and ship a wrong share image, so this is an error
        # unless whoever runs the build asks for that on purpose.
        if os.environ.get("ALLOW_CARD_FALLBACK") == "1":
            fallback = os.path.join(OG_DIR, "site.png")
            if os.path.exists(fallback) and os.path.abspath(out_path) != os.path.abspath(fallback):
                shutil.copyfile(fallback, out_path)
                print("WARNING: no headless Chrome here; reused the site card for",
                      os.path.basename(out_path))
                return
        raise SystemExit("headless Chrome could not render " + os.path.basename(out_path)
                         + " - install google-chrome/chromium, or set ALLOW_CARD_FALLBACK=1 "
                           "to ship the site card instead")
    if subprocess.run(["sh", "-c", "command -v pngquant"], stdout=subprocess.DEVNULL).returncode == 0:
        subprocess.run(["pngquant", "--force", "--quality=65-92", "--speed", "1",
                        "--output", out_path, raw], check=False,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if not os.path.exists(out_path):
            os.replace(raw, out_path)
        else:
            os.remove(raw)
    else:
        os.replace(raw, out_path)
    print("card", os.path.relpath(out_path, ROOT), os.path.getsize(out_path) // 1024, "KB")


CARDS_MANIFEST = os.path.join(OG_DIR, ".cards.json")
REUSE_CARDS = os.environ.get("SKIP_EXISTING_CARDS", "1") != "0"


def card_digest(source):
    return hashlib.sha1(source.encode("utf-8")).hexdigest()[:16]


def read_card_manifest():
    try:
        with open(CARDS_MANIFEST, encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def write_card_manifest(manifest):
    with open(CARDS_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, sort_keys=True)
        f.write("\n")


def build_cards(games, software, articles):
    os.makedirs(OG_DIR, exist_ok=True)
    cards = {}
    for g in games:
        if g.get("card"):
            # the game already ships a share image; leave it alone
            continue
        cards["game-" + safe_id(g["id"])] = (
            "%s · %s" % (g["kind"]["ar"], g["status"]["ar"]) if g.get("status") else g["kind"]["ar"],
            g["title"]["ar"], g["summary"]["ar"],
            "العب من المتصفح", g["title"]["en"], g.get("image"))
    for s in software:
        cards["software-" + safe_id(s["id"])] = (s["kind"]["ar"], s["title"]["ar"], s["summary"]["ar"],
                                        "TANTAWE · البرامج", s["title"]["en"], None)
    for a in articles:
        cat = CATS.get(a.get("category"), {"ar": a.get("category") or "", "en": a.get("category") or ""})
        t_ar = a["title"].get("ar") or a["title"].get("en") or str(a["id"])
        cards["article-" + safe_id(a["id"])] = (
            "%s · %s" % (cat["ar"], date_ar(a["date"])), t_ar,
            a["summary"].get("ar") or a["summary"].get("en") or "",
            "TANTAWE · المقالات", a["title"].get("en") or t_ar, None)
    manifest = read_card_manifest()
    rendered = reused = 0
    for name, (kicker, title, desc, foot_ar, foot_en, photo) in cards.items():
        out = os.path.join(OG_DIR, name + ".png")
        source = card_html(kicker, title, desc, foot_ar, foot_en, photo)
        digest = card_digest(source)
        # Reuse a share card only when the PNG is really there and the copy it
        # was rendered from has not changed, so a retitled or re-slugged piece
        # still gets a fresh card. SKIP_EXISTING_CARDS=0 forces a full re-render.
        if (REUSE_CARDS and os.path.exists(out) and os.path.getsize(out) > 5000
                and manifest.get(name) == digest):
            reused += 1
            continue
        # SKIP_CARDS=1 keeps whatever is on disk without checking it; only use
        # it when you know the cards would come out identical.
        if os.environ.get("SKIP_CARDS") == "1" and os.path.exists(out):
            continue
        render_card(source, out)
        manifest[name] = digest
        write_card_manifest(manifest)
        rendered += 1
    write_card_manifest({k: v for k, v in manifest.items() if k in cards})
    print("cards: %d rendered, %d reused" % (rendered, reused))
    return {name: "%s/og/%s.png" % (SITE, name) for name in cards}


# --------------------------------------------------------------------------- #
# <head> block
# --------------------------------------------------------------------------- #
_CAIRO_STAMP = (lambda st: ("?v=" + st) if st else "") (font_stamp("cairo-arabic.woff2"))


def head_block(title, desc, path, image, og_type="website", jsonld=None, alt=None):
    url = SITE + clean_url(path)
    img_type = "image/png" if image.lower().endswith(".png") else "image/jpeg"
    ld = ""
    if jsonld:
        ld = ('\n<script type="application/ld+json">'
              + json.dumps(jsonld, ensure_ascii=False, separators=(",", ":")) + "</script>")
    return (
        '<title>' + e(title) + "</title>\n"
        '<meta name="description" content="' + e(desc) + '">\n'
        '<link rel="canonical" href="' + url + '">\n'
        '<link rel="alternate" hreflang="ar" href="' + url + '">\n'
        '<link rel="alternate" hreflang="en" href="' + url + '?lang=en">\n'
        '<link rel="alternate" hreflang="x-default" href="' + url + '">\n'
        '<link rel="alternate" type="application/rss+xml" title="TANTAWE — المقالات" href="' + SITE + '/feed.xml">\n'
        '<meta name="author" content="TANTAWE">\n'
        '<link rel="preload" href="/fonts/cairo-arabic.woff2' + _CAIRO_STAMP + '" as="font" type="font/woff2" crossorigin>\n'
        '<meta name="theme-color" content="#FBF9F4">\n'
        '<meta name="color-scheme" content="light">\n'
        '<meta property="og:type" content="' + og_type + '">\n'
        '<meta property="og:site_name" content="TANTAWE">\n'
        '<meta property="og:title" content="' + e(title) + '">\n'
        '<meta property="og:description" content="' + e(desc) + '">\n'
        '<meta property="og:url" content="' + url + '">\n'
        '<meta property="og:image" content="' + image + '">\n'
        '<meta property="og:image:type" content="' + img_type + '">\n'
        '<meta property="og:image:width" content="1200">\n'
        '<meta property="og:image:height" content="630">\n'
        '<meta property="og:image:alt" content="' + e(alt or title) + '">\n'
        '<meta property="og:locale" content="ar_EG">\n'
        '<meta property="og:locale:alternate" content="en_US">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        '<meta name="twitter:title" content="' + e(title) + '">\n'
        '<meta name="twitter:description" content="' + e(desc) + '">\n'
        '<meta name="twitter:image" content="' + image + '">' + ld)


def patch_head(page, title, desc, path, image, og_type="website", jsonld=None, alt=None):
    src = read(page)
    block = ("<!-- seo:start -->\n" + head_block(title, desc, path, image, og_type, jsonld, alt)
             + "\n<!-- seo:end -->")
    pat = (r"<!-- seo:start -->.*?<!-- seo:end -->" if "<!-- seo:start -->" in src
           else r"<title>.*?<meta property=\"og:locale\" content=\"ar_EG\">")
    new, n = re.subn(pat, lambda m: block, src, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("could not patch head of " + page)
    write(page, new)


def ar_read(n):
    """Arabic reading-time phrase: 1 -> قراءة دقيقة, 2 -> قراءة دقيقتين, 3-10 -> قراءة N دقايق."""
    if n <= 1:
        return "قراءة دقيقة"
    if n == 2:
        return "قراءة دقيقتين"
    if n <= 10:
        return "قراءة " + str(n).translate(AR_DIGITS) + " دقايق"
    return "قراءة " + str(n).translate(AR_DIGITS) + " دقيقة"


def reading_minutes(paragraphs):
    words = sum(len(re.findall(r"\S+", p)) for p in (paragraphs or []))
    return max(1, int(round(words / 180.0))) if words else 1


def rfc822(iso_date):
    d = datetime.date.fromisoformat(iso_date)
    dt = datetime.datetime(d.year, d.month, d.day, 9, 0,
                           tzinfo=datetime.timezone(datetime.timedelta(hours=2)))
    return dt.strftime("%a, %d %b %Y %H:%M:%S +0200")


NAV_COUNT = re.compile(
    r'(<a href="/articles\.html\?cat=(news|sport|world|tools)"[^>]*>'
    r'<span data-l="ar">)([^<]*)(</span><span data-l="en">)([^<]*)(</span></a>)')


CARD_COUNT = re.compile(
    r'(<a class="card[^"]*" href="/articles\.html\?cat=(news|sport|world|tools)">'
    r'.*?<p class="card-meta"><span data-l="ar">)([^<]*)(</span><span data-l="en">)([^<]*)(</span>)',
    re.S)


TOTAL_COUNT = re.compile(
    r'(<a class="card[^"]*" href="/articles\.html">'
    r'.*?<p class="card-meta"><span data-l="ar">)([^<]*)(</span><span data-l="en">)([^<]*)(</span>)',
    re.S)


SEC_COUNT = re.compile(
    r'(<span class="sec-count"><span data-l="ar">)([^<]*)(</span><span data-l="en">)([^<]*)(</span>)')


def sync_nav_counts(articles):
    """The header nav shows a count beside each category link. Derive those
    numbers from data/articles.json so they always match what the site lists
    and nobody has to bump them by hand."""
    counts = {}
    for a in articles:
        if a.get("date") and a["date"] <= TODAY and a.get("category"):
            counts[a["category"]] = counts.get(a["category"], 0) + 1
    changed = 0
    for name in sorted(os.listdir(ROOT)):
        if not name.endswith(".html"):
            continue
        path = os.path.join(ROOT, name)
        src = read(name)
        def repl(m):
            cat = m.group(2)
            n = str(counts.get(cat, 0))
            ar = CATS.get(cat, {}).get("ar", cat) + " (" + n + ")"
            en = CATS.get(cat, {}).get("en", cat) + " (" + n + ")"
            return m.group(1) + ar + m.group(4) + en + m.group(6)
        def repl_card(m):
            n = str(counts.get(m.group(2), 0))
            return m.group(1) + n + " مقال" + m.group(4) + n + " articles" + m.group(6)
        total = str(sum(counts.values()))
        sec = lambda m: m.group(1) + total + " مقال" + m.group(3) + total + " articles" + m.group(5)
        new = SEC_COUNT.sub(sec, TOTAL_COUNT.sub(lambda m: m.group(1) + total + " مقال" + m.group(3) + total + " articles" + m.group(5),
                              CARD_COUNT.sub(repl_card, NAV_COUNT.sub(repl, src))))
        if new != src:
            write(name, new)
            changed += 1
    print("nav counts:", ", ".join("%s %d" % (c, counts.get(c, 0)) for c in ("news", "sport", "world", "tools")),
          "| pages updated:", changed)

def build_feed(articles):
    items = []
    for a in articles[:30]:
        t_ar = a["title"].get("ar") or a["title"].get("en") or ""
        s_ar = a["summary"].get("ar") or a["summary"].get("en") or ""
        url = SITE + clean_url("/" + page_name(a["id"]))
        cat = CATS.get(a.get("category"), {"ar": a.get("category") or "", "en": ""})["ar"]
        items.append("    <item>\n"
                     "      <title>" + e(t_ar) + "</title>\n"
                     "      <link>" + url + "</link>\n"
                     '      <guid isPermaLink="true">' + url + "</guid>\n"
                     "      <pubDate>" + rfc822(a["date"]) + "</pubDate>\n"
                     "      <category>" + e(cat) + "</category>\n"
                     "      <description>" + e(s_ar) + "</description>\n"
                     "    </item>")
    last = rfc822(articles[0]["date"]) if articles else rfc822(TODAY)
    feed = ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
            "  <channel>\n"
            "    <title>TANTAWE — المقالات</title>\n"
            "    <link>" + SITE + "/articles.html</link>\n"
            '    <atom:link href="' + SITE + '/feed.xml" rel="self" type="application/rss+xml"/>\n'
            "    <description>أخبار ورياضة وعالمي — مقالات قصيرة ومباشرة.</description>\n"
            "    <language>ar</language>\n"
            "    <lastBuildDate>" + last + "</lastBuildDate>\n"
            + "\n".join(items) + "\n"
            "  </channel>\n</rss>\n")
    write("feed.xml", feed)
    print("feed.xml", len(items), "items")


# --------------------------------------------------------------------------- #
# static article pages
# --------------------------------------------------------------------------- #
def latest_cards(articles, n=6):
    """The home page's latest-articles list, written into the HTML at build time
    so the list is there before any script runs."""
    out = []
    for a in articles[:n]:
        cat = CATS.get(a.get("category"), {"ar": "", "en": ""})
        ta = a["title"].get("ar") or a["title"].get("en") or ""
        te = a["title"].get("en") or ta
        sa = a["summary"].get("ar") or ""
        se = a["summary"].get("en") or sa
        out.append('<a class="art reveal" href="' + page_name(a["id"]) + '">'
                   '<span class="art-meta"><span class="art-cat">'
                   '<span data-l="ar">' + e(cat["ar"]) + '</span><span data-l="en">' + e(cat["en"]) + '</span></span>'
                   '<span class="art-sep" aria-hidden="true">·</span>'
                   '<time datetime="' + a["date"] + '" data-l="ar">' + e(date_ar(a["date"])) + '</time>'
                   '<time datetime="' + a["date"] + '" data-l="en">' + e(date_en(a["date"])) + '</time>'
                   '<span class="art-sep" aria-hidden="true">·</span>'
                   '<span class="art-mins"><span data-l="ar">' + ar_read(reading_minutes((a.get("body") or {}).get("ar") or [])) + '</span>'
                   '<span data-l="en">' + str(reading_minutes((a.get("body") or {}).get("ar") or [])) + ' min read</span></span></span>'
                   '<h3 class="art-title"><span data-l="ar">' + e(ta) + '</span><span data-l="en">' + e(te) + '</span></h3>'
                   '<p class="art-sum"><span data-l="ar">' + e(sa) + '</span><span data-l="en">' + e(se) + '</span></p>'
                   '<span class="art-read"><span data-l="ar">اقرا المقال</span><span data-l="en">Read the article</span><i aria-hidden="true">←</i></span>'
                   '</a>')
    return "".join(out)


def article_list_cards(articles, today):
    """The /articles list, written into the HTML at build time so every article
    has a crawlable <a href> before any script runs. The markup is the same one
    app.js renders, so the page looks identical whether or not JS runs."""
    def mins(a):
        body = a.get("body") or {}
        ps = list(body.get("ar") or []) + list(body.get("en") or [])
        w = 0
        for para in ps:
            t = str(para).strip()
            if t:
                w += len(t.split())
        return max(1, int(w / 180.0 + 0.5))

    def label(m):
        if m <= 1:
            return ("قراءة دقيقة", "1 min read")
        if m == 2:
            return ("قراءة دقيقتين", "2 min read")
        if m <= 10:
            return ("قراءة " + str(m).translate(AR_DIGITS) + " دقايق", "%d min read" % m)
        return ("قراءة " + str(m).translate(AR_DIGITS) + " دقيقة", "%d min read" % m)

    vis = [a for a in articles if a.get("date") and a["date"] <= today]
    vis = sorted(vis, key=lambda a: a["date"], reverse=True)
    rows = []
    for a in vis:
        cat = CATS.get(a.get("category"), {"ar": a.get("category", ""), "en": a.get("category", "")})
        ta = a["title"].get("ar") or a["title"].get("en") or ""
        te = a["title"].get("en") or ta
        sa = a["summary"].get("ar") or ""
        se = a["summary"].get("en") or sa
        la, le = label(mins(a))
        rows.append('<a class="art reveal" data-cat="' + e(a.get("category", "")) + '"'
                    ' href="' + clean_url("/" + page_name(a["id"])) + '">'
                    '<span class="art-meta"><span class="art-cat">'
                    '<span data-l="ar">' + e(cat["ar"]) + '</span><span data-l="en">' + e(cat["en"]) + '</span></span>'
                    '<span class="art-sep" aria-hidden="true">·</span>'
                    '<time datetime="' + a["date"] + '" data-l="ar">' + e(date_ar(a["date"])) + '</time>'
                    '<time datetime="' + a["date"] + '" data-l="en">' + e(date_en(a["date"])) + '</time>'
                    '<span class="art-sep" aria-hidden="true">·</span>'
                    '<span class="art-mins"><span data-l="ar">' + e(la) + '</span>'
                    '<span data-l="en">' + e(le) + '</span></span></span>'
                    '<h3 class="art-title"><span data-l="ar">' + e(ta) + '</span><span data-l="en">' + e(te) + '</span></h3>'
                    '<p class="art-sum"><span data-l="ar">' + e(sa) + '</span><span data-l="en">' + e(se) + '</span></p>'
                    '<span class="art-read"><span data-l="ar">اقرا المقال</span><span data-l="en">Read the article</span><i aria-hidden="true">←</i></span>'
                    '</a>')
    return "".join(rows)


def patch_article_list(articles):
    page = read("articles.html")
    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=2))).date().isoformat()
    cards = article_list_cards(articles, today)
    if "<!-- list:start -->" in page:
        page = re.sub(r"<!-- list:start -->.*?<!-- list:end -->",
                      lambda m: "<!-- list:start -->" + cards + "<!-- list:end -->",
                      page, count=1, flags=re.S)
    else:
        page = page.replace('<div class="art-list" id="articles-list"></div>',
                            '<div class="art-list" id="articles-list"><!-- list:start -->'
                            + cards + '<!-- list:end --></div>', 1)
    write("articles.html", page)


def tools_count():
    """How many tools the site lists, read from the same list the tools index and
    the rail are built from, so the hero number cannot drift from them."""
    import importlib.util
    spec = importlib.util.spec_from_file_location(
        "site_shell", os.path.join(ROOT, "scripts", "site-shell.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return len(mod.TOOLS)


def patch_counts(page, counts):
    src = read(page)
    def sub(m):
        key = m.group(1)
        if key not in counts:
            return m.group(0)
        return 'data-n="%s">%d<' % (key, counts[key])
    new = re.sub(r'data-n="(\w+)">\d+<', sub, src)
    if new != src:
        write(page, new)


def article_page(template, a, cards, articles):
    cat = CATS.get(a.get("category"), {"ar": a.get("category") or "", "en": a.get("category") or ""})
    page = page_name(a["id"])
    url = SITE + clean_url("/" + page)
    image = cards["article-" + safe_id(a["id"])]
    t_ar = a["title"].get("ar") or a["title"].get("en") or str(a["id"])
    t_en = a["title"].get("en") or t_ar
    s_ar = a["summary"].get("ar") or a["summary"].get("en") or ""
    s_en = a["summary"].get("en") or s_ar
    body_ar_list = (a.get("body") or {}).get("ar") or []
    body_en_list = (a.get("body") or {}).get("en") or []
    title = t_ar + " — TANTAWE"
    desc = s_ar
    ld = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": t_ar,
        "alternativeHeadline": t_en,
        "description": desc,
        "inLanguage": ["ar", "en"],
        "datePublished": a["date"],
        "dateModified": a["date"],
        "image": [image],
        "url": url,
        "mainEntityOfPage": {"@type": "WebPage", "@id": url},
        "articleSection": cat["ar"],
        "author": {"@type": "Organization", "name": "TANTAWE"},
        "publisher": {"@type": "Organization", "name": "TANTAWE", "url": SITE + "/"},
    }
    breadcrumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "TANTAWE", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "المقالات", "item": SITE + "/articles.html"},
        {"@type": "ListItem", "position": 3, "name": t_ar, "item": url}]}
    ld = {"@context": "https://schema.org", "@graph": [ld, breadcrumb]}
    mins = reading_minutes(body_ar_list)

    def art_title(x):
        ta = x["title"].get("ar") or x["title"].get("en") or ""
        return ta, (x["title"].get("en") or ta)

    def pager_item(x, k_ar, k_en, cls):
        ta, te = art_title(x)
        return ('<a class="pager-link ' + cls + '" href="' + page_name(x["id"]) + '">'
                '<span class="pager-kicker"><span data-l="ar">' + k_ar + '</span>'
                '<span data-l="en">' + k_en + '</span></span>'
                '<span class="pager-title"><span data-l="ar">' + e(ta) + '</span>'
                '<span data-l="en">' + e(te) + '</span></span></a>')

    pos = next((i for i, x in enumerate(articles) if x["id"] == a["id"]), None)
    newer = articles[pos - 1] if pos not in (None, 0) else None
    older = articles[pos + 1] if pos is not None and pos + 1 < len(articles) else None
    pager = "".join([
        pager_item(newer, "أحدث مقال", "Newer article", "pager-newer") if newer else "",
        pager_item(older, "أقدم مقال", "Older article", "pager-older") if older else ""])
    pager_html = ('<nav class="art-pager" aria-label="مقالات تانية">' + pager + "</nav>\n") if pager else ""

    rel = [x for x in articles if x.get("category") == a.get("category") and x["id"] != a["id"]][:2]
    related_html = ""
    if rel:
        rows = []
        for x in rel:
            ta, te = art_title(x)
            c = CATS.get(x.get("category"), {"ar": x.get("category") or "", "en": ""})
            rows.append('<a class="rel-item" href="' + page_name(x["id"]) + '">'
                        '<span class="rel-cat"><span data-l="ar">' + e(c["ar"]) + '</span>'
                        '<span data-l="en">' + e(c["en"]) + '</span></span>'
                        '<span class="rel-title"><span data-l="ar">' + e(ta) + '</span>'
                        '<span data-l="en">' + e(te) + '</span></span>'
                        '<span class="rel-date"><span data-l="ar">' + e(date_ar(x["date"])) + '</span>'
                        '<span data-l="en">' + e(date_en(x["date"])) + '</span></span></a>')
        related_html = ('<section class="art-related"><h2 class="art-related-title">'
                        '<span data-l="ar">اقرا كمان</span><span data-l="en">Read next</span></h2>'
                        '<div class="rel-list">' + "".join(rows) + "</div></section>\n")
    foot = pager_html + related_html + program_block(a["id"])
    src = template
    src = re.sub(r'<html lang="ar" dir="rtl"[^>]*>',
                 '<html lang="ar" dir="rtl" data-title-ar="' + e(title) +
                 '" data-title-en="' + e(t_en + " — TANTAWE") +
                 '" data-desc-ar="' + e(desc) + '" data-desc-en="' + e(s_en) + '">',
                 src, count=1)
    pat = (r"<!-- seo:start -->.*?<!-- seo:end -->" if "<!-- seo:start -->" in src
           else r"<title>.*?<meta property=\"og:locale\" content=\"ar_EG\">")
    src = re.sub(pat,
                 lambda m: ("<!-- seo:start -->\n"
                            + head_block(title, desc, "/" + page, image,
                                         "article", ld, t_ar)
                            + "\n<!-- seo:end -->"), src, count=1, flags=re.S)
    body_ar = "".join("<p>" + e(p) + "</p>" for p in body_ar_list)
    body_en = "".join("<p>" + e(p) + "</p>" for p in body_en_list)
    tl = ARTICLE_TOOL_LINK.get(a["id"])
    if tl:
        more = ('<p class="art-more"><a href="' + tl[0] + '">'
                '<span data-l="ar">' + e(tl[1]) + '</span>'
                '<span data-l="en">' + e(tl[2]) + '</span>'
                '<span class="arrow" aria-hidden="true">←</span></a></p>')
        body_ar += more
        body_en += more
    main = (
        '<main id="main">\n'
        '  <div class="article-head">\n    <div class="wrap">\n'
        '      <p class="article-meta"><a class="back-link" href="articles.html">'
        '<span data-l="ar">كل المقالات</span><span data-l="en">All articles</span></a>'
        '<span class="art-sep" aria-hidden="true">·</span>'
        '<span class="art-cat"><span data-l="ar">' + e(cat["ar"]) + '</span>'
        '<span data-l="en">' + e(cat["en"]) + '</span></span>'
        '<span class="art-sep" aria-hidden="true">·</span>'
        '<time datetime="' + a["date"] + '" data-l="ar">' + e(date_ar(a["date"])) + '</time>'
        '<time datetime="' + a["date"] + '" data-l="en">' + e(date_en(a["date"])) + '</time>'
        '<span class="art-sep" aria-hidden="true">·</span>'
        '<span class="art-mins"><span data-l="ar">' + ar_read(mins) +
        '</span><span data-l="en">' + str(mins) + ' min read</span></span></p>\n'
        '      <h1 class="article-title"><span data-l="ar">' + e(t_ar) + '</span>'
        '<span data-l="en">' + e(t_en) + '</span></h1>\n'
        "    </div>\n  </div>\n  <div class=\"wrap\">\n"
        '    <div class="prose" data-l="ar">' + body_ar + "</div>\n"
        '    <div class="prose" data-l="en">' + body_en + "</div>\n"
        '    <div class="share" data-share data-share-url="' + url +
        '" data-share-title-ar="' + e(t_ar) +
        '" data-share-title-en="' + e(t_en) + '"></div>\n' + foot +
        '    <p class="back-line"><a class="back-link" href="articles.html">'
        '<span data-l="ar">ارجع لكل المقالات</span><span data-l="en">Back to all articles</span></a></p>\n'
        "  </div>\n</main>")
    main = main.replace('    <div class="prose" data-l="ar">',
                        '    <div class="ad-slot ad-slot--inarticle" data-ad="inarticle">'
                        '<span data-l="ar">مساحة إعلان</span><span data-l="en">Ad space</span></div>\n'
                        '    <div class="prose" data-l="ar">', 1)
    src = re.sub(r'<main id="main">.*?</main>', main, src, count=1, flags=re.S)
    write(page, src)


# --------------------------------------------------------------------------- #
# main
# --------------------------------------------------------------------------- #
def clean_url(path):
    """The address a page is actually served at: no .html, index.html folded away."""
    if path.endswith("/index.html"):
        return path[: -len("index.html")]
    if path.endswith(".html"):
        return path[: -len(".html")]
    return path


def page_url(rel):
    """The canonical URL for a file path inside the repo."""
    rel = rel.replace(os.sep, "/")
    if rel == "index.html":
        return SITE + "/"
    if rel.endswith("/index.html"):
        return SITE + "/" + clean_url(rel)
    return SITE + "/" + clean_url(rel)


def _page_paths(rel):
    """Every address this file is reachable at, so a self-reference is recognisable."""
    rel = rel.replace(os.sep, "/")
    if rel == "index.html":
        return {"/", "/index.html"}
    if rel.endswith("/index.html"):
        base = "/" + rel[: -len("index.html")]
        return {base, base + "index.html"}
    return {"/" + clean_url(rel), "/" + rel}


def canonical_pass():
    """Point every self-reference at the address the page is served at.

    Cloudflare serves /tools-loan.html as a redirect to /tools-loan, so a
    canonical naming the .html form named a second address for the same page,
    and nine tool pages still named the old GitHub Pages host in their
    canonical, their three hreflang links and their JSON-LD url.

    Only references to the page itself are rewritten: the canonical, the
    hreflang set, og:url, data-share-url, and any JSON-LD url/item/@id that
    names this page. A publisher url or a breadcrumb pointing at another page
    is left alone - an earlier version of this pass rewrote those too and
    turned every article's publisher into the article itself.
    Idempotent: a page already correct is not touched. The excel/ section is
    another agent's and is left alone: this pass does not walk into it.
    """
    import re as _re
    can = _re.compile(r'(<link rel="canonical" href=")([^"]*)(")')
    og = _re.compile(r'(<meta property="og:url" content=")([^"]*)(")')
    alt = _re.compile(r'(<link rel="alternate" hreflang=")([a-z-]+)(" href=")([^"]*)(")')
    share = _re.compile(r'(data-share-url=")([^"]*)(")')
    ld = _re.compile(r'("(?:url|item|@id)"\s*:\s*")([^"]*)(")')
    asset_host = _re.compile(r'https://tntawym226-cmyk\.github\.io/(og|images)/')
    changed = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules", "tmp", "https:", "excel", "tantawe-erp")]
        for name in filenames:
            if not name.endswith(".html"):
                continue
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, ROOT)
            want = page_url(rel)
            mine = _page_paths(rel)

            def self_ref(value):
                path = value.split("?")[0]
                if not path.startswith(SITE):
                    return False
                return (path[len(SITE):] or "/") in mine

            with open(full, encoding="utf-8") as f:
                html = f.read()
            out = can.sub(lambda m: m.group(1) + want + m.group(3), html)
            out = og.sub(lambda m: m.group(1) + want + m.group(3), out)
            out = share.sub(lambda m: m.group(1) + want + m.group(3), out)
            out = alt.sub(lambda m: (m.group(1) + m.group(2) + m.group(3)
                                     + (want + "?lang=en" if m.group(2).startswith("en") else want)
                                     + m.group(5)), out)
            def fix_ld(m):
                value = m.group(2)
                if self_ref(value):
                    return m.group(1) + want + m.group(3)
                if value.startswith(SITE) and value.split("?")[0].endswith(".html"):
                    # another page of ours: name the address it is served at
                    return m.group(1) + SITE + clean_url(value[len(SITE):]) + m.group(3)
                return m.group(0)
            out = ld.sub(fix_ld, out)
            out = asset_host.sub(lambda m: SITE + "/" + m.group(1) + "/", out)
            if out != html:
                with open(full, "w", encoding="utf-8") as f:
                    f.write(out)
                changed.append(rel)
    return changed


def stamp_images():
    """Put each image's own content hash on every images/ and og/ reference.

    Cards carry a srcset, and until now only the covers that
    game-cover-variants.py wrote got stamped, one hash per file. A card or a
    picture added by hand kept whatever stamp its author typed, or none, so a
    replaced image could keep feeding caches the old bytes. This walks every
    page and stamps each path with the hash of the file it names. Idempotent:
    a path already carrying the right hash is left byte for byte.
    """
    import re as _re
    attr = _re.compile(r'(src|srcset)="([^"]*)"')
    local = _re.compile(r'^((?:/)?(?:images|og)/[^?\s]+?)(?:\?[^?\s]*)?(\s+\d+[wx])?$')
    hashes = {}
    changed = 0

    def stamp(path):
        if path not in hashes:
            try:
                with open(os.path.join(ROOT, path.lstrip("/")), "rb") as f:
                    hashes[path] = hashlib.sha1(f.read()).hexdigest()[:8]
            except OSError:
                hashes[path] = None
        return hashes[path]

    def one(value, is_set):
        parts = []
        for piece in (value.split(",") if is_set else [value]):
            lead = piece[:len(piece) - len(piece.lstrip())]
            body = piece.strip()
            m = local.match(body)
            if not m:
                parts.append(piece)
                continue
            h = stamp(m.group(1))
            parts.append(lead + (m.group(1) if h is None else "%s?v=%s" % (m.group(1), h))
                         + (m.group(2) or ""))
        return ",".join(parts) if is_set else parts[0]

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules", "tmp", "https:", "excel", "tantawe-erp")]
        for name in filenames:
            if not name.endswith(".html"):
                continue
            full = os.path.join(dirpath, name)
            with open(full, encoding="utf-8") as f:
                html = f.read()
            def sub(m):
                new = one(m.group(2), m.group(1) == "srcset")
                return '%s="%s"' % (m.group(1), new)
            out = attr.sub(sub, html)
            if out != html:
                with open(full, "w", encoding="utf-8") as f:
                    f.write(out)
                changed += 1
    return changed


def main():
    games = load("games.json")["games"]
    software = load("software.json")["software"]
    articles = sorted([a for a in load("articles.json")["articles"] if a.get("date")],
                      key=lambda a: a["date"], reverse=True)
    cards = build_cards(games, software, articles)

    # The hand-written pages carry a card of their own in og/: 1200x630, under
    # 100 KB, and it ships as a file rather than being rendered here.
    page_cards = {"index.html": SITE + "/og/site.jpg",
                  "games.html": SITE + "/og/games.jpg",
                  "software.html": SITE + "/og/software.jpg",
                  "articles.html": SITE + "/og/site.jpg",
                  "404.html": SITE + "/og/site.jpg"}

    site_ld = {"@context": "https://schema.org", "@type": "WebSite", "name": "TANTAWE",
               "url": SITE + "/", "inLanguage": ["ar", "en"],
               "description": "أدوات وألعاب وبرامج بالعربي."}

    patch_head("index.html", "TANTAWE — أدوات وألعاب وبرامج بالعربي",
               "أدوات وألعاب وبرامج بالعربي، بتشتغل في المتصفح من غير تثبيت.",
               "/", page_cards["index.html"], "website", site_ld,
               "TANTAWE — بطاقة الموقع")

    # The homepage carries the newest articles under the stage, rendered from
    # data/articles.json so it stays current on its own.
    home_band.main()

    games_ld = {"@context": "https://schema.org", "@type": "CollectionPage",
                "name": "TANTAWE — الألعاب", "url": SITE + "/games.html",
                "inLanguage": ["ar", "en"], "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
                "mainEntity": {"@type": "ItemList", "itemListElement": [
                    {"@type": "ListItem", "position": i + 1, "item": {
                        "@type": "VideoGame", "name": g["title"]["ar"],
                        "alternateName": g.get("alternate") or (g.get("subtitle") or {}).get("ar") or g["title"]["en"],
                        "url": g["url"],
                        "description": g["summary"]["ar"], "inLanguage": ["ar", "en"],
                        "genre": g["tags"]["ar"], "applicationCategory": "Game",
                        "operatingSystem": ", ".join(g.get("platforms") or ["Web browser", "Android"]),
                        "author": {"@type": "Organization", "name": "TANTAWE"},
                        "image": (SITE + "/" + g["card"]) if g.get("card") else cards["game-" + safe_id(g["id"])]}}
                    for i, g in enumerate(games)]}}
    patch_head("games.html", "TANTAWE — الألعاب",
               "ألعاب عربية تتلعب من المتصفح على الموبايل والكمبيوتر، وبينزل منها نسخة أندرويد وويندوز.",
               "/games.html", page_cards["games.html"],
               "website", games_ld, "TANTAWE — الألعاب")

    soft_ld = {"@context": "https://schema.org", "@type": "CollectionPage",
               "name": "TANTAWE — البرامج", "url": SITE + "/software.html",
               "inLanguage": ["ar", "en"], "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
               "mainEntity": {"@type": "ItemList", "itemListElement": [
                   {"@type": "ListItem", "position": i + 1, "item": {
                       "@type": "SoftwareApplication", "name": s["title"]["ar"],
                       "alternateName": s["title"]["en"], "url": s["url"],
                       "description": s["summary"]["ar"], "inLanguage": ["ar", "en"],
                       "applicationCategory": s["kind"]["en"],
                       "operatingSystem": "Web browser",
                       "image": cards["software-" + safe_id(s["id"])]}}
                   for i, s in enumerate(software)]}}
    patch_head("software.html", "TANTAWE — البرامج",
               "برامج وأنظمة بالعربي شغالة على النت.",
               "/software.html", page_cards["software.html"], "website", soft_ld, "TANTAWE — البرامج")

    arts_ld = {"@context": "https://schema.org", "@type": "CollectionPage",
               "name": "TANTAWE — المقالات", "url": SITE + "/articles.html",
               "inLanguage": ["ar", "en"], "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
               "mainEntity": {"@type": "ItemList", "itemListElement": [
                   {"@type": "ListItem", "position": i + 1, "item": {
                       "@type": "Article",
                       "headline": a["title"].get("ar") or a["title"].get("en"),
                       "alternativeHeadline": a["title"].get("en") or a["title"].get("ar"),
                       "url": SITE + clean_url("/" + page_name(a["id"])),
                       "datePublished": a["date"], "inLanguage": ["ar", "en"],
                       "author": {"@type": "Organization", "name": "TANTAWE"},
                       "image": cards["article-" + safe_id(a["id"])]}}
                   for i, a in enumerate(articles)]}}
    patch_head("articles.html", "TANTAWE — المقالات",
               "أخبار ورياضة وعالمي — مقالات قصيرة ومباشرة، بتتنشر هنا أول بأول.",
               "/articles.html", page_cards["articles.html"], "website", arts_ld, "TANTAWE — المقالات")

    # home page: the latest articles, and the live counts in the hero and the
    # section links, so no number on the page is a hand-typed guess
    idx = read("index.html")
    idx = re.sub(r"<!-- latest:start -->.*?<!-- latest:end -->",
                 lambda m: ("<!-- latest:start -->\n        " + latest_cards(articles, 6)
                            + "\n        <!-- latest:end -->"), idx, count=1, flags=re.S)
    write("index.html", idx)
    cats = {}
    for a in articles:
        cats[a.get("category")] = cats.get(a.get("category"), 0) + 1
    patch_counts("index.html", {"games": len(games), "tools": tools_count(), "articles": len(articles)})
    patch_counts("articles.html", {"articles": len(articles), "news": cats.get("news", 0),
                                   "sport": cats.get("sport", 0), "world": cats.get("world", 0),
                                   "tools": cats.get("tools", 0)})
    patch_article_list(articles)

    patch_head("404.html", "مش لاقي الصفحة — TANTAWE",
               "الصفحة المطلوبة مش موجودة على موقع TANTAWE. دي روابط لأحسن حتت تبدأ منها.",
               "/404.html", page_cards["404.html"], "website", None, "TANTAWE — 404")
    nf = read("404.html")
    if '<meta name="robots" content="noindex">' not in nf:
        nf = nf.replace("<!-- seo:end -->",
                        '<!-- seo:end -->\n<meta name="robots" content="noindex">', 1)
        write("404.html", nf)

    template = read("scripts/article-template.html")
    for a in articles:
        article_page(template, a, cards, articles)

    build_feed(articles)

    # sitemap. A lastmod has to be the date the page really changed, not the
    # day the build ran: telling Google everything changed this morning, every
    # morning, is how a sitemap stops being believed. The shell's helper answers
    # from git (today when the file has uncommitted changes, the commit date
    # otherwise), and a page it cannot answer for goes in without a lastmod.
    shell = _site_shell()
    def _lm(path):
        try:
            return shell._lastmod(path)
        except Exception:
            return None
    urls = [("/", _lm("index.html"), "1.0"), ("/games.html", _lm("games.html"), "0.9"),
            ("/software.html", _lm("software.html"), "0.8"),
            ("/articles.html", _lm("articles.html"), "0.8"),
            ("/tools.html", _lm("tools.html"), "0.9")]
    # same host, separate repos/deployments: the games
    for extra in ("/games/candy/", "/games/football/", "/games/koshk/", "/games/mahafza/", "/games/factory/", "/games/tuktuk/", "/felfel.html"):
        page = extra.strip("/")
        page = page if page.endswith(".html") else page + "/index.html"
        urls.append((extra, _lm(page), "0.7"))
    urls += [("/" + page_name(a["id"]), a["date"], "0.7") for a in articles]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for path, lastmod, prio in urls:
        body = "<loc>" + SITE + clean_url(path) + "</loc>"
        if lastmod:
            body += "<lastmod>" + lastmod + "</lastmod>"
        sm.append("  <url>" + body + "<priority>" + prio + "</priority></url>")
    sm.append("</urlset>")
    write("sitemap.xml", "\n".join(sm) + "\n")
    write("robots.txt", "User-agent: *\nAllow: /\nDisallow: /tantawe-erp/\n\nSitemap: " + SITE + "/sitemap.xml\n")

    # app.js: which articles have a static page
    ids = {a["id"]: page_name(a["id"]) for a in articles}
    app = read("app.js")
    app2, n = re.subn(r"/\* @generated:start \*/.*?/\* @generated:end \*/",
                      "/* @generated:start */" + json.dumps(ids, ensure_ascii=False,
                                                             separators=(",", ":")) +
                      "/* @generated:end */", app, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("app.js: generated marker missing")
    write("app.js", app2)

    # The binaries below are built from the same game files, but they are not
    # pages: they run after the shell is written, so a machine that cannot build
    # them can never leave 47 article pages regenerated with no rail, header or
    # footer. Each one reports what it did; only the zips stop the build.

    sync_nav_counts(articles)
    # One shell for every page: nav, footer, light theme meta, ad slots, the tools
    # section and the sitemap. Runs last of the page work so nothing above can
    # undo it.
    subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "site-shell.py")], check=True)

    # desktop zips: keep downloads/*-desktop.zip in step with the game code, so a
    # game update never leaves a stale download behind. Set SKIP_DESKTOP_ZIPS=1 to skip.
    if os.environ.get("SKIP_DESKTOP_ZIPS") != "1":
        zip_build = os.path.join(ROOT, "scripts", "build_desktop_zips.py")
        proc = subprocess.run([sys.executable, zip_build], capture_output=True, text=True)
        sys.stdout.write(proc.stdout)
        if proc.returncode != 0:
            raise SystemExit("desktop zips failed - downloads/*-desktop.zip are stale:\n"
                             + (proc.stderr or proc.stdout or "")[-800:])

    # The Windows apps bundle the same game files, so a game change has to reach
    # them too. electron-builder needs wine and about 2 GB of RAM per build, so
    # this step is the slow one; SKIP_WINDOWS_APP=1 skips it on a machine that
    # cannot build Windows binaries. Like the APK check, it reports and carries
    # on: a stale exe must not hold back the pages or the shell.
    if os.environ.get("SKIP_WINDOWS_APP") != "1":
        win_build = os.path.join(ROOT, "scripts", "build_windows_apps.py")
        proc = subprocess.run([sys.executable, win_build], capture_output=True, text=True)
        sys.stdout.write(proc.stdout)
        if proc.returncode != 0:
            print("warning: the Windows app build exited %d - downloads/*-windows.exe are stale"
                  % proc.returncode)
            sys.stdout.write((proc.stderr or proc.stdout or "")[-1200:])

    # The APKs are Trusted Web Activity shells: they open the game's live URL, so
    # a game update reaches them with no rebuild. What must not drift is the
    # shell - the URL it opens, the path it claims, and the signing certificate
    # assetlinks.json lists. Fail the build when one of them stops matching, so a
    # renamed game or a moved URL cannot ship with an APK that points elsewhere.
    if os.environ.get("SKIP_APK_CHECK") != "1":
        apk_check = os.path.join(ROOT, "scripts", "check_apks.py")
        proc = subprocess.run([sys.executable, apk_check], capture_output=True, text=True)
        sys.stdout.write(proc.stdout)
        # The APKs are built and owned elsewhere. This step reports what it sees
        # and never stops the build: a stale APK must not hold back the pages,
        # the zips or the exes.
        if proc.returncode != 0:
            print("warning: the APK check exited %d - the build carries on" % proc.returncode)
            sys.stdout.write((proc.stderr or "")[-1200:])

    # Every page must carry the shared head block. A patch generated from an
    # older base used to be able to delete the JSON-LD, the share.css link or
    # the share.js script and still publish; the guard now stops the build.

    guard = os.path.join(ROOT, "scripts", "head_guard.py")
    # Pages are regenerated from templates that do not all carry the runtime
    # half of the block, so repair it first and then verify the whole thing.
    subprocess.run([sys.executable, guard, "--fix"], capture_output=True, text=True)
    proc = subprocess.run([sys.executable, guard, "--check"], capture_output=True, text=True)
    sys.stdout.write(proc.stdout)
    if proc.returncode != 0:
        sys.stdout.write((proc.stderr or "")[-800:])
        raise SystemExit("build stopped: a page is missing its shared head block")

    fixed = canonical_pass()
    if fixed:
        print("canonical/og:url unified on %d page(s)" % len(fixed))

    stamped = stamp_images()
    if stamped:
        print("image stamps refreshed on %d page(s)" % stamped)

    # Very last: every internal link in the clean form the site serves from, so
    # no click takes the .html -> clean 308 hop. Runs after every other pass so
    # nothing can put the .html form back.
    clean_links.main()

    print("done")


if __name__ == "__main__":
    main()
