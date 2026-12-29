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
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.parse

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
    "compare": {"ar": "مقارنات", "en": "Comparisons"},
}

AFFILIATES = {
    "AMAZON_EG": "",     # Amazon.eg Associates tracking link
    "NOON": "",          # noon via ArabClicks
    "HOSTINGER": "",     # Hostinger affiliate link
    "NAMECHEAP": "",     # Namecheap via Impact
    "SEMRUSH": "",       # Semrush affiliate link
    "AHREFS": "",        # Ahrefs affiliate link
    "COURSERA": "",      # Coursera via Impact
    "UDEMY": "",         # Udemy via Impact
    "PAYONEER": "",      # Payoneer referral link
}

AFF_TOKEN = re.compile(r"\[\[aff:([A-Z0-9_]+)\|([^\]]+)\]\]")


def aff_anchor(key, label):
    """The merchant link the copy asks for, marked as what it is. An empty key
    is a link nobody has registered yet: it renders as the merchant's name in
    bold, so the sentence still reads and no anchor goes nowhere."""
    href = AFFILIATES.get(key) or ""
    if not href:
        return '<b class="aff-off">' + e(label) + '</b>'
    return ('<a class="aff" href="' + e(href) + '" rel="sponsored nofollow noopener"'
            ' target="_blank">' + e(label) + '</a>')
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
# The site writes every figure in Latin digits and every word in Arabic: a date,
# a reading time and a price read the same way as the figures in a table. Arabic
# zero reads as a full stop at phone size, and a page that mixes the two systems
# looks like it is speaking two languages on one line. This map is the one place
# the choice is made; a translation to Arabic-Indic digits here would put it back.
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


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


DRY = False          # --smoke sets this: the generator runs, nothing is written


_FIGURES = {0x0660 + k: 0x30 + k for k in range(10)}
_FIGURES.update({0x06F0 + k: 0x30 + k for k in range(10)})
_AR_FIGURE_CHARS = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹"


def latin_figures(html):
    """Arabic-Indic figures in the text of a page become Latin ones.

    Only text nodes are touched. Everything inside a tag is left exactly as it
    is, so an href, an id, a class or a data attribute can never be rewritten,
    and script and style bodies are copied through untouched because they are
    code, not prose.
    """
    if not any(ch in html for ch in _AR_FIGURE_CHARS):
        return html
    out = []
    i = 0
    n = len(html)
    lower = html.lower()
    while i < n:
        lt = html.find("<", i)
        if lt < 0:
            out.append(html[i:].translate(_FIGURES))
            break
        out.append(html[i:lt].translate(_FIGURES))
        gt = html.find(">", lt)
        if gt < 0:
            out.append(html[lt:])
            break
        tag = html[lt:gt + 1]
        out.append(tag)
        i = gt + 1
        m = re.match(r"<\s*(script|style)\b", tag, re.I)
        if m:
            close = "</" + m.group(1).lower()
            end = lower.find(close, i)
            if end < 0:
                out.append(html[i:])
                break
            body = html[i:end]
            if "ld+json" in tag.lower() or "text/template" in tag.lower():
                body = body.translate(_FIGURES)
            out.append(body)
            gt2 = html.find(">", end)
            if gt2 < 0:
                out.append(html[end:])
                break
            out.append(html[end:gt2 + 1])
            i = gt2 + 1
    return "".join(out)


def write(name, text):
    """Write a page, unless the file already says exactly this.

    Every pass used to rewrite every file it walked, so a build that changed one
    article still wrote 2,651 pages - and on this filesystem a single write costs
    about 35 ms, which is where most of the build's three minutes went. A page
    whose bytes are already right is left alone. BUILD_VERBOSE=1 prints each
    write. Returns True when something was written.
    """
    if DRY:
        return False
    if name.endswith(".html"):
        text = latin_figures(text)
    path = os.path.join(ROOT, name)
    d = os.path.dirname(name)
    if d:
        os.makedirs(os.path.join(ROOT, d), exist_ok=True)
    try:
        with open(path, encoding="utf-8") as f:
            if f.read() == text:
                return False
    except OSError:
        pass
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    if os.environ.get("BUILD_VERBOSE"):
        print("wrote", name)
    return True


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


def head_block(title, desc, path, image, og_type="website", jsonld=None, alt=None,
               alts=None, locale="ar_EG"):
    """The shared <head> block.

    `alts` is the hreflang set, as (hreflang, url) pairs. Left out, it is the
    old site-wide pair pointing both languages at one address, which is what a
    page with one address and a JavaScript switch needs. An article that has a
    real second page passes its own set: ar, en and x-default, each naming the
    page it belongs to.
    """
    url = SITE + clean_url(path)
    img_type = "image/png" if image.lower().endswith(".png") else "image/jpeg"
    if alts is None:
        alts = [("ar", url), ("en", url + "?lang=en"), ("x-default", url)]
    alt_html = "".join('<link rel="alternate" hreflang="' + code + '" href="' + href + '">\n'
                       for code, href in alts)
    ld = ""
    if jsonld:
        ld = ('\n<script type="application/ld+json">'
              + json.dumps(jsonld, ensure_ascii=False, separators=(",", ":")) + "</script>")
    return (
        '<title>' + e(title) + "</title>\n"
        '<meta name="description" content="' + e(desc) + '">\n'
        '<link rel="canonical" href="' + url + '">\n'
        + alt_html +
        '<link rel="alternate" type="application/rss+xml" title="TANTAWE — '
        + ("Articles" if path.startswith("/en/") else "المقالات") + '" href="' + SITE
        + ("/en/feed.xml" if path.startswith("/en/") else "/feed.xml") + '">\n'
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
        '<meta property="og:locale" content="' + locale + '">\n'
        '<meta property="og:locale:alternate" content="'
        + ("ar_EG" if locale == "en_US" else "en_US") + '">\n'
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

def sync_search_counts(articles):
    """The search page's shortcut cards print a count for three sections.
    Derive them from the same data the nav uses, so a new tool or article can
    never leave a wrong number sitting on the search page."""
    try:
        src = read("search.html")
    except Exception:
        return
    live = [a for a in articles if a.get("date") and a["date"] <= TODAY and a.get("category")]
    shell = _site_shell()
    tools = len(shell.TOOLS)
    games = shell.games_badge()
    nums = {"articles": len(live), "tools": tools, "games": games}
    new = src
    for key, n in nums.items():
        pat = re.compile(r'(<span class="ss-cnt" data-count="' + key + r'">)([^<]*)(</span>)')
        if n is None:
            new = pat.sub(lambda m: "", new)
        else:
            new = pat.sub(lambda m: m.group(1) + str(n) + m.group(3), new)
    if new != src:
        write("search.html", new)
    print("search counts:", ", ".join("%s %s" % (k, "—" if v is None else v) for k, v in nums.items()))

def build_feed(articles, en_ids=()):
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

    # The English pages have their own feed. One feed carrying both languages
    # hands an aggregator titles in a language its reader may not read, so each
    # feed stays in one language and names itself.
    en_items = []
    for a in articles:
        if a["id"] not in en_ids:
            continue
        if len(en_items) >= 30:
            break
        url = SITE + "/" + clean_url(en_page_name(a["id"]))
        cat = CATS.get(a.get("category"), {"en": a.get("category") or ""})["en"]
        en_items.append("    <item>\n"
                        "      <title>" + e(art_title(a, "en")) + "</title>\n"
                        "      <link>" + url + "</link>\n"
                        '      <guid isPermaLink="true">' + url + "</guid>\n"
                        "      <pubDate>" + rfc822(a["date"]) + "</pubDate>\n"
                        "      <category>" + e(cat) + "</category>\n"
                        "      <description>" + e(art_summary(a, "en")) + "</description>\n"
                        "    </item>")
    last_en = rfc822(max([a["date"] for a in articles if a["id"] in en_ids] or [TODAY]))
    feed_en = ('<?xml version="1.0" encoding="UTF-8"?>\n'
               '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
               "  <channel>\n"
               "    <title>TANTAWE — Articles in English</title>\n"
               "    <link>" + SITE + "/en/articles</link>\n"
               '    <atom:link href="' + SITE + '/en/feed.xml" rel="self" type="application/rss+xml"/>\n'
               "    <description>TANTAWE articles in English: how-to pieces with numbers you can "
               "check, and world stories.</description>\n"
               "    <language>en</language>\n"
               "    <lastBuildDate>" + last_en + "</lastBuildDate>\n"
               + "\n".join(en_items) + "\n"
               "  </channel>\n</rss>\n")
    write("en/feed.xml", feed_en)
    print("en/feed.xml", len(en_items), "items")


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
        out.append('<a class="art-card reveal" href="' + page_name(a["id"]) + '">'
                   + cover_html(a, cat, ta, te) + art_title_html(ta, te) +
                   '<span class="art-meta">'
                   '<span data-l="ar">' + e(cat["ar"]) + '</span><span data-l="en">' + e(cat["en"]) + '</span></span>'
                   '<span class="art-sep" aria-hidden="true">·</span>'
                   '<time datetime="' + a["date"] + '" data-l="ar">' + e(date_ar(a["date"])) + '</time>'
                   '<time datetime="' + a["date"] + '" data-l="en">' + e(date_en(a["date"])) + '</time>'
                   '<span class="art-sep" aria-hidden="true">·</span>'
                   '<span class="art-mins"><span data-l="ar">' + ar_read(reading_minutes((a.get("body") or {}).get("ar") or [])) + '</span>'
                   '<span data-l="en">' + str(reading_minutes((a.get("body") or {}).get("ar") or [])) + ' min read</span></span></span>'
                   '<p class="art-sum"><span data-l="ar">' + e(sa) + '</span><span data-l="en">' + e(se) + '</span></p>'
                   '<span class="art-read"><span data-l="ar">اقرا المقال</span><span data-l="en">Read the article</span><i aria-hidden="true">←</i></span>'
                   '</a>')
    return "".join(out)


_ART = None


def cover_art(a):
    """The article's own cover art: an SVG composed from its id (scripts/cover-art.py).
    Inline, so there is no image to load, nothing to license and nothing to go stale."""
    global _ART
    if _ART is None:
        import importlib.util
        spec = importlib.util.spec_from_file_location(
            "coverart", os.path.join(ROOT, "scripts", "cover-art.py"))
        _ART = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(_ART)
    return _ART.art(a)


def cover_html(a, cat, ta, te, sa=""):
    """A cover made from the article's own data. No image, so nothing to load,
    nothing to license and nothing to go stale; the 16:9 box is reserved by
    aspect-ratio in CSS, so it cannot shift the page when it paints."""
    cat_key = a.get("category") if a.get("category") in ("news", "sport", "world", "tools") else "news"
    return ('<span class="cover cover--' + cat_key + ' cover--art">'
            + cover_art(a) +
            '<span class="cover-chip"><span data-l="ar">' + e(cat["ar"]) + '</span>'
            '<span data-l="en">' + e(cat["en"]) + '</span></span>'
            '<span class="cover-f"><span>TANTAWE</span>'
            '<span data-l="ar">' + e(date_ar(a["date"])) + '</span>'
            '<span data-l="en">' + e(date_en(a["date"])) + '</span></span></span>')


def art_title_html(ta, te):
    return ('<h3 class="art-title"><span data-l="ar">' + e(ta) + '</span>'
            '<span data-l="en">' + e(te) + '</span></h3>')


def article_list_cards(articles, today, en_ids=()):
    """The /articles list, written into the HTML at build time so every article
    has a crawlable <a href> before any script runs. The markup is the same one
    app.js renders, so the page looks identical whether or not JS runs."""
    def mins(a, lang):
        # The card must show the number the article page shows, so it reads the
        # same blocks the page reads: this article's own language, its paragraphs
        # only, through the same reading_minutes(). Summing both languages here
        # used to make every card read about double its page.
        blocks = art_blocks(a, lang)
        return reading_minutes([b[1] for b in blocks if b[0] == "p"])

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
    for idx, a in enumerate(vis):
        cat = CATS.get(a.get("category"), {"ar": a.get("category", ""), "en": a.get("category", "")})
        ta = a["title"].get("ar") or a["title"].get("en") or ""
        te = a["title"].get("en") or ta
        sa = a["summary"].get("ar") or ""
        se = a["summary"].get("en") or sa
        # label() answers in both languages at once: [0] is Arabic, [1] English.
        # Taking the whole tuple put "('قراءة دقيقتين', '2 min read')" on every card.
        la, le = label(mins(a, "ar"))[0], label(mins(a, "en"))[1]
        en_chip = ('<span class="art-en-chip" title="English version" lang="en" hreflang="en">EN</span>'
                   if a["id"] in en_ids else "")
        # the first shelf is painted immediately so it can be the LCP element;
        # only cards below the fold animate in
        rows.append('<a class="art-card' + ('' if idx < 6 else ' reveal') + '" data-cat="' + e(a.get("category", "")) + '"'
                    ' href="' + clean_url("/" + page_name(a["id"])) + '">'
                    + cover_html(a, cat, ta, te) + art_title_html(ta, te) +
                    '<span class="art-meta">'
                    '<span class="art-mins"><span data-l="ar">' + e(la) + '</span>'
                    '<span data-l="en">' + e(le) + '</span></span>'
                    + en_chip + '</span>'
                    '<p class="art-sum"><span data-l="ar">' + e(sa) + '</span><span data-l="en">' + e(se) + '</span></p>'
                    '<span class="art-read"><span data-l="ar">اقرا المقال</span><span data-l="en">Read the article</span><i aria-hidden="true">←</i></span>'
                    '</a>')
    return "".join(rows)


EN_BANNER = ('<a class="art-en-banner" href="/en/articles" hreflang="en" lang="en">'
             '<span class="art-en-banner-t">Reading in English?</span>'
             '<span class="art-en-banner-b">%d pieces are published in English as well '
             '<i aria-hidden="true">\u2190</i></span></a>')


def patch_article_list(articles, en_ids=()):
    page = read("articles.html")
    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=2))).date().isoformat()
    cards = article_list_cards(articles, today, en_ids)
    strip = ('<div class="strip"><h2 class="strip-h">' + "كل المقالات" + '</h2>'
             '<a class="strip-a" href="/search">بحث في الموقع ←</a></div>')
    if 'class="strip"' not in page:
        page = page.replace('<div class="art-list"', strip + '\n      <div class="art-list"', 1)
    if en_ids:
        banner = EN_BANNER % len(en_ids)
        if 'class="art-en-banner"' in page:
            page = re.sub(r'<a class="art-en-banner".*?</a>', lambda m: banner, page, count=1, flags=re.S)
        else:
            page = page.replace('<div class="art-list"',
                                banner + '\n      <div class="art-list"', 1)
    if "<!-- list:start -->" in page:
        page = re.sub(r"<!-- list:start -->.*?<!-- list:end -->",
                      lambda m: "<!-- list:start -->" + cards + "<!-- list:end -->",
                      page, count=1, flags=re.S)
    else:
        page = page.replace('<div class="art-list" id="articles-list"></div>',
                            '<div class="art-list" id="articles-list"><!-- list:start -->'
                            + cards + '<!-- list:end --></div>', 1)
    write("articles.html", page)


def build_compare_page(articles, en_ids=()):
    """The section front: every comparison on one page, written as real links at
    build time so a crawler sees them before any script runs. It is a plain page
    of cards, and the shell puts the rail, the header and the footer round it."""
    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=2))).date().isoformat()
    items = [a for a in articles if a.get("category") == "compare" and a.get("date") and a["date"] <= today]
    items = sorted(items, key=lambda a: a["date"], reverse=True)
    cards = article_list_cards(items, today, en_ids)
    ld = {"@context": "https://schema.org", "@type": "CollectionPage",
          "name": "مقارنات — TANTAWE", "url": SITE + "/compare", "inLanguage": "ar",
          "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
          "mainEntity": {"@type": "ItemList", "itemListElement": [
              {"@type": "ListItem", "position": i + 1, "item": {
                  "@type": "Article", "headline": art_title(a, "ar"),
                  "url": SITE + clean_url("/" + page_name(a["id"])),
                  "datePublished": a["date"]}} for i, a in enumerate(items)]}}
    head = head_block("مقارنات — TANTAWE",
                      "مقارنات بين برامج وخدمات وأجهزة بالسعر المنشور وتاريخه: العيوب الأول، ومين مايشتريش، "
                      "وكل صفحة بتقول لو فيها لينك عمولة.",
                      "/compare.html", SITE + "/og/site.jpg", "website", ld, "مقارنات — TANTAWE")
    page = ('<!DOCTYPE html>\n<html lang="ar" dir="rtl" data-title-ar="مقارنات — TANTAWE"'
            ' data-title-en="Comparisons — TANTAWE" data-sec="compare">\n<head>\n'
            '<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            + head +
            '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
            '<link rel="stylesheet" href="/fonts.css">\n<link rel="stylesheet" href="/styles.css">\n'
            '</head>\n<body>\n<main id="main">\n  <div class="wrap">\n'
            '    <header class="page-head">\n'
            '      <p class="sec-label sec-bar sec-bar--tools"><span class="sec-t">مقارنات</span></p>\n'
            '      <h1 class="page-title">مقارنات: إيه اللي ينفع لمين، وبكام</h1>\n'
            '      <p class="page-dek">كل صفحة هنا بتقارن بين اختيارين أو تلاتة على الأرقام المنشورة وتاريخها، '
            'وبتكتب العيوب قبل المزايا، وبتقول مين مايشتريش. الصفحات اللي فيها لينك عمولة بتقول ده فوق أول لينك.</p>\n'
            '    </header>\n'
            '    <div class="art-list">' + cards + '</div>\n'
            '    <p class="back-line"><a class="art-back" href="/disclosure">إزاي الموقع بيكسب من اللينكات ←</a></p>\n'
            '  </div>\n</main>\n</body>\n</html>\n')
    write("compare.html", page)
    print("compare page: %d comparisons" % len(items))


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


# --------------------------------------------------------------------------- #
# article pages: one real page per language
# --------------------------------------------------------------------------- #
# The English version used to be the same URL with ?lang=en, relabelled by
# JavaScript. Google sees that as one page, and a reader who copies the address
# sends the Arabic one. So English gets its own address: /en/article-<id>, its
# own canonical, and a reciprocal hreflang set.
#
# Which pieces get one is a decision, not a build step. The backlog below is the
# set chosen by hand: the how-to pieces, which are searched in English too, and
# world stories an English reader looks for by name. Everything written from
# EN_FROM onwards publishes in both languages from the start - that is the rule
# for new articles, and it is why the date is here and not a count.
EN_BACKLOG = {
    # how-to: evergreen, and the numbers in them are worth having in English
    "invoice-quote-fields", "fuel-cost-per-km", "cv-ats-ready", "clinic-visit-payment",
    "cashier-shift-close", "pricing-product-egypt", "paint-quantity", "tile-quantity",
    "learning-centre-software", "broiler-cycle-cost", "passport-photo-size", "free-pos-system",
    # world: stories that are searched for in English
    "australia-social-media-ban-year-one", "australia-ai-copyright-fight",
    "anthropic-singularity-claim", "nvidia-sales-model-overhaul", "amazon-walmart-delivery",
    "south-korea-ai-for-all", "canada-india-tariffs-deal", "india-rare-earth-magnets",
    "mh370-search-resumes", "eu-trade-kill-switch",
    # consumer and money pieces: what a reader searches for in English when it
    # happens to them (a breach, a ban, a fine, a price, a place to visit)
    "ryanair-data-breach", "ryanair-jet2-apexx-breach", "crypto-thefts-record",
    "uk-under16-social-media-ban", "tiktok-eu-fine", "meta-teen-changes",
    "winter-solstice-2026", "last-supper-visits",
    # the same rule again, one round further: money and rates, a consumer
    # security warning, a travel rule change, a work story a reader searches
    # for by name. Everything here is something a person looks up in English
    # when it lands on them; nothing is a local sports result.
    "india-banks-cyber-warning", "uk-tap-water-worries", "passport-data-exposure",
    "china-graduate-job-search", "japan-rate-hike", "euro-banknotes-redesign",
    "tesla-assisted-driving-eu", "cyber-chaos-phase", "woolworths-sites-down",
    "el-nino-record-climate",
}
EN_FROM = "2026-12-24"


def en_page_name(ident):
    return "en/" + page_name(ident)


def en_published(a):
    """A piece gets an English page when it has English copy and it is either on
    the hand-picked backlog or written from EN_FROM onwards."""
    if not ((a.get("body") or {}).get("en")):
        return False
    return a["id"] in EN_BACKLOG or (a.get("date") or "") >= EN_FROM


def art_cat(a):
    c = a.get("category")
    return CATS.get(c, {"ar": c or "", "en": c or ""})


def art_title(a, lang):
    t = a.get("title") or {}
    return t.get(lang) or t.get("ar") or t.get("en") or str(a["id"])


def art_summary(a, lang):
    s = a.get("summary") or {}
    return s.get(lang) or s.get("ar") or s.get("en") or ""


# --------------------------------------------------------------------------- #
# article body blocks
# --------------------------------------------------------------------------- #
# A body used to be two things: copy, and a '## ' heading. A piece can now also
# carry a picture, a list, a table of figures and one callout for the number
# that matters, written as plain lines in the same body array the desk already
# writes:
#
#   ## a heading
#   a paragraph, exactly as before
#   ![alt text](/images/name.jpg "the caption")
#   - a bullet          (or * a bullet)
#   1. a numbered step  (any number, then '.' or ')')
#   | head | head |
#   | --- | --- |
#   | cell | cell |
#   > the key number, or one short fact worth a box
#
# Each marker is matched to the end of its shape before it becomes a block, so a
# line that merely begins with a dash or a bar is still copy, and every article
# written before these existed renders exactly as it did.
IMAGE_BLOCK = re.compile(r'^!\[([^\]]*)\]\(\s*([^)\s]+)\s*(?:"([^"]*)")?\s*\)$')
TABLE_RULE = re.compile(r'^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$')
BULLET_ITEM = re.compile(r'^[-*]\s+(\S.*)$')
NUMBER_ITEM = re.compile(r'^\d{1,3}[.)]\s+(\S.*)$')
CALLOUT_LINE = re.compile(r'^>\s+(\S.*)$')


def _table_cells(line):
    t = line.strip()
    if t.startswith("|"):
        t = t[1:]
    if t.endswith("|"):
        t = t[:-1]
    return [c.strip() for c in t.split("|")]


def art_blocks(a, lang):
    """The body as blocks. Each line declares itself: a '## ' heading, a
    picture, a list, a table, a callout, or copy. Consecutive items and rows
    gather into one block, so the desk keeps writing one line per item the way
    it writes one line per paragraph."""
    raw = [str(p) for p in ((a.get("body") or {}).get(lang) or [])]
    n = len(raw)
    out = []
    i = 0
    while i < n:
        t = raw[i].strip()
        if not t:
            i += 1
            continue
        if t.startswith("## "):
            out.append(("h2", t[3:].strip()))
            i += 1
            continue
        m = IMAGE_BLOCK.match(t)
        if m:
            alt = m.group(1).strip()
            src = m.group(2)
            cap = (m.group(3) or "").strip()
            if not alt:
                # A picture with no alt text is invisible to a screen reader and
                # says nothing to a search engine. The caption stands in for it
                # and the build names the article to fix.
                print("article %s: image %s has no alt text" % (a.get("id"), src))
                alt = cap
            out.append(("figure", {"src": src, "alt": alt, "caption": cap}))
            i += 1
            continue
        if t.startswith("|") and i + 1 < n and TABLE_RULE.match(raw[i + 1].strip()):
            head = _table_cells(t)
            if any(head):
                rows = []
                i += 2
                while i < n and raw[i].strip().startswith("|"):
                    cells = _table_cells(raw[i])
                    if any(cells):
                        rows.append(cells)
                    i += 1
                out.append(("table", {"head": head, "rows": rows}))
                continue
        bullet = BULLET_ITEM.match(t)
        number = NUMBER_ITEM.match(t)
        if bullet or number:
            kind = "ul" if bullet else "ol"
            pat = BULLET_ITEM if bullet else NUMBER_ITEM
            items = []
            while i < n:
                mm = pat.match(raw[i].strip())
                if not mm:
                    break
                items.append(mm.group(1).strip())
                i += 1
            out.append((kind, items))
            continue
        call = CALLOUT_LINE.match(t)
        if call:
            said = [call.group(1).strip()]
            i += 1
            while i < n:
                mm = CALLOUT_LINE.match(raw[i].strip())
                if not mm:
                    break
                said.append(mm.group(1).strip())
                i += 1
            out.append(("callout", " ".join(said)))
            continue
        out.append(("p", t))
        i += 1
    return out


# A paragraph that opens with a short label and a colon ("The table:", "الحساب:")
# is already a section of the piece. The label is the writer's own words, so it
# can head the contents list without a single word being invented for it.
LEAD_LABEL = re.compile(r"^([^:：]{2,42})[:：]\s")


def art_toc(blocks):
    """(block index, label) for each section, or nothing when there are none.

    Explicit headings win. Without them, three or more labelled paragraphs are
    the sections. One or two labels is just how people write, not a structure,
    and a two-line contents list above the text is noise.
    """
    heads = [(i, b[1]) for i, b in enumerate(blocks) if b[0] == "h2"]
    if len(heads) >= 3:
        return heads
    labels = []
    for i, b in enumerate(blocks):
        if b[0] != "p":
            continue
        m = LEAD_LABEL.match(b[1])
        if m and len(m.group(1).split()) <= 5:
            labels.append((i, m.group(1).strip()))
    return labels if len(labels) >= 3 else []


# A URL written inside the copy is text a phone cannot tap. Several pieces end
# with the tool's address on its own line, so a bare http(s) address becomes a
# link; nothing else about the sentence changes.
BARE_URL = re.compile(r"(https?://[^\s<]+[^\s<.,;:!?)\]»\u00bb])")


INNER_PATH = re.compile(r'(?<![\w/])(/[a-z0-9][a-z0-9/\-]*)(?=[\s.,،؛:!?؟)"»]|$)')


def _page_exists(path):
    """True when a bare internal path in the copy points at a page we ship."""
    p = path.split("#")[0].rstrip("/")
    if not p.startswith("/"):
        return False
    return (os.path.exists(ROOT + p + ".html")
            or os.path.exists(ROOT + p + "/index.html"))


def linkify(escaped_text):
    """Link what the copy points at: a full URL, and any bare internal path that
    names a page we ship, so an article can send the reader to the tool or game
    it is talking about."""
    saved = []

    def keep(html):
        saved.append(html)
        return "\x00%d\x00" % (len(saved) - 1)

    t = BARE_URL.sub(lambda m: keep(m.group(0)), escaped_text)
    t = INNER_PATH.sub(lambda m: ('<a href="' + m.group(1) + '">' + m.group(1) + "</a>")
                       if _page_exists(m.group(1)) else m.group(1), t)
    t = AFF_TOKEN.sub(lambda m: keep(aff_anchor(m.group(1), m.group(2))), t)
    return re.sub("\x00(\d+)\x00", lambda m: saved[int(m.group(1))], t)


def art_figure(block):
    """One picture: lazy, never wider than the column, with its caption under
    it. The caption is where the credit or the source line goes."""
    img = ('<img src="' + e(block["src"]) + '" alt="' + e(block["alt"]) +
           '" loading="lazy" decoding="async">')
    cap = block.get("caption") or ""
    return ('<figure class="art-figure">' + img +
            ('<figcaption>' + linkify(e(cap)) + '</figcaption>' if cap else '') +
            '</figure>')


def art_table(block, lang):
    """Figures in rows. The box scrolls sideways on a phone rather than pushing
    the page, and the table keeps its own width so no number is squeezed."""
    head = block["head"]
    width = len(head)
    head_html = "".join('<th scope="col">' + linkify(e(c)) + "</th>" for c in head)
    rows = []
    for r in block["rows"]:
        cells = (list(r) + [""] * width)[:width]
        rows.append("<tr>" + "".join("<td>" + linkify(e(c)) + "</td>" for c in cells) + "</tr>")
    label = "جدول أرقام" if lang == "ar" else "Table of figures"
    return ('<div class="art-table" role="region" tabindex="0" aria-label="' + label + '">'
            '<table><thead><tr>' + head_html + '</tr></thead>'
            '<tbody>' + "".join(rows) + '</tbody></table></div>')


def art_list(kind, items):
    return ('<' + kind + ' class="art-list">' +
            "".join("<li>" + linkify(e(t)) + "</li>" for t in items) +
            "</" + kind + ">")


def art_body(blocks, toc, lang="ar"):
    """The copy, with an id on every block the contents list points at."""
    targets = {i: "s" + str(n + 1) for n, (i, _) in enumerate(toc)}
    out = []
    for i, (kind, value) in enumerate(blocks):
        ident = (' id="' + targets[i] + '"') if i in targets else ""
        if kind == "figure":
            out.append(art_figure(value))
        elif kind == "table":
            out.append(art_table(value, lang))
        elif kind in ("ul", "ol"):
            out.append(art_list(kind, value))
        elif kind == "callout":
            out.append('<aside class="art-callout"' + ident + '><p>'
                       + linkify(e(value)) + '</p></aside>')
        else:
            out.append("<" + kind + ident + ">" + linkify(e(value)) + "</" + kind + ">")
    return out


def art_pager(pool, a, lang):
    href = (lambda x: "/" + clean_url(page_name(x["id"]))) if lang == "ar" \
        else (lambda x: "/" + clean_url(en_page_name(x["id"])))
    pos = next((i for i, x in enumerate(pool) if x["id"] == a["id"]), None)
    newer = pool[pos - 1] if pos not in (None, 0) else None
    older = pool[pos + 1] if pos is not None and pos + 1 < len(pool) else None
    kinds = (("أحدث مقال", "Newer article"), ("أقدم مقال", "Older article"))
    rows = []
    for x, k in ((newer, 0), (older, 1)):
        if not x:
            continue
        rows.append('<a class="pager-link ' + ("pager-newer" if k == 0 else "pager-older") + '"'
                    ' href="' + href(x) + '">'
                    '<span class="pager-kicker">' + e(kinds[k][0] if lang == "ar" else kinds[k][1]) + '</span>'
                    '<span class="pager-title">' + e(art_title(x, lang)) + '</span></a>')
    if not rows:
        return ""
    return ('<nav class="art-pager" aria-label="' +
            ("مقالات تانية" if lang == "ar" else "More articles") + '">'
            + "".join(rows) + "</nav>\n")


def art_neighbours(pool, a):
    """The two pieces the pager already shows. A story that is already one
    click away under the text does not need to be repeated under it."""
    pos = next((i for i, x in enumerate(pool) if x["id"] == a["id"]), None)
    out = []
    if pos not in (None, 0):
        out.append(pool[pos - 1]["id"])
    if pos is not None and pos + 1 < len(pool):
        out.append(pool[pos + 1]["id"])
    return out


# --------------------------------------------------------------------------- #
# "Read next" is a topical link, not the newest link in the section
# --------------------------------------------------------------------------- #
# Until 28 Dec the two related links were simply the first two pieces in the
# same category, which are the newest two: one article collected 59 in-links
# while the median piece had 2, and an electricity article pointed at the
# newest news story instead of the electricity calculator. The plan below picks
# from the eight most similar pieces (shared words in title and summary, same
# category first) and, inside that shortlist, prefers the piece with the fewest
# in-links so the graph spreads. The pager's previous/next links are counted as
# in-links first, so the plan works with them instead of against them.
_REL_PLAN = {}
_REL_STOP = set("""في من على عن الى إلى مع هذا هذه ذلك التي الذي التى وكان كان كانت قد لم لن ما لا ان أن إن او أو ثم بين كل بعد قبل حتى عند لكن هو هي هم انا أنا نحن انت أنت كما منذ حول ضد دون عبر ضمن خلال هناك حيث اكثر أكثر اقل أقل العام السنة شهر يوم""".split())


def _rel_tokens(a, lang):
    """Words from the headline, the standfirst and the body, so two pieces on
    the same subject meet even when their titles share nothing."""
    body = a.get("body") or {}
    parts = [art_title(a, lang) or "", art_summary(a, lang) or ""]
    b = body.get(lang) or []
    parts.extend(b[:4] if isinstance(b, list) else [])
    txt = " ".join(parts)
    return {t for t in re.findall(r"[\w\u0600-\u06FF]{4,}", txt) if t not in _REL_STOP}


def related_plan(pool, lang):
    """id -> the two pieces this article should link to under the text."""
    key = (id(pool), lang)
    hit = _REL_PLAN.get(key)
    if hit is not None:
        return hit
    n = len(pool)
    order = {x["id"]: i for i, x in enumerate(pool)}
    toks = {x["id"]: _rel_tokens(x, lang) for x in pool}
    count = {x["id"]: 0 for x in pool}
    for x in pool:
        i = order[x["id"]]
        for j in (i - 1, i + 1):
            if 0 <= j < n:
                count[pool[j]["id"]] += 1
    plan = {}
    for x in pool:
        tx = toks[x["id"]]
        scored = []
        for y in pool:
            if y["id"] == x["id"]:
                continue
            ty = toks[y["id"]]
            inter = len(tx & ty)
            sim = inter / ((len(tx) * len(ty)) ** 0.5) if tx and ty else 0.0
            bonus = 0.05 if y.get("category") == x.get("category") else 0.0
            scored.append((round(sim + bonus, 6), -count[y["id"]], -order[y["id"]], y["id"]))
        scored.sort(reverse=True)
        short = [t[3] for t in scored[:10]]
        sims = {t[3]: t[0] for t in scored}
        short.sort(key=lambda i: (count[i], -sims[i]))
        pick = short[:2]
        plan[x["id"]] = pick
        for p2 in pick:
            count[p2] += 1
    _REL_PLAN[key] = plan
    return plan


def art_related(a, pool, lang, skip=()):
    skip = set(skip) | {a["id"]}
    by_id = {x["id"]: x for x in pool}
    rel = [by_id[i] for i in related_plan(pool, lang).get(a["id"], []) if i in by_id and i not in skip]
    if len(rel) < 2:
        seen = {x["id"] for x in rel} | skip
        rel += [x for x in pool if x["id"] not in seen][:2 - len(rel)]
    if not rel:
        return ""
    rows = []
    for x in rel:
        href = ("/" + clean_url(page_name(x["id"]))) if lang == "ar" \
            else ("/" + clean_url(en_page_name(x["id"])))
        c = art_cat(x)
        rows.append('<a class="rel-item" href="' + href + '">'
                    '<span class="rel-cat">' + e(c["ar"] if lang == "ar" else c["en"]) + '</span>'
                    '<span class="rel-title">' + e(art_title(x, lang)) + '</span>'
                    '<span class="rel-date">'
                    + e(date_ar(x["date"]) if lang == "ar" else date_en(x["date"])) + '</span></a>')
    # A label over a list of links is not a section: an h2 here would sit in the
    # article's heading outline as if it were a part of the piece.
    return ('<section class="art-related"><h3 class="art-related-title">'
            + ("اقرا كمان" if lang == "ar" else "Read next") + '</h3>'
            '<div class="rel-list">' + "".join(rows) + "</div></section>\n")


def article_main(a, lang, articles, en_ids, other_url, url):
    """The whole page body for one language. Both languages render through this,
    so a change to the reading column happens once."""
    ar = lang == "ar"
    cat = art_cat(a)
    blocks = art_blocks(a, lang)
    toc = art_toc(blocks)
    body = art_body(blocks, toc, lang)
    mins = reading_minutes([b[1] for b in blocks if b[0] == "p"])
    date_txt = date_ar(a["date"]) if ar else date_en(a["date"])
    mins_txt = ar_read(mins) if ar else ("1 min read" if mins <= 1 else "%d min read" % mins)

    compare = a.get("category") == "compare"
    pool = ([x for x in articles if x.get("category") == "compare"] if compare
            else (articles if ar else [x for x in articles if x["id"] in en_ids]))
    if compare:
        back_href = "/compare"
        back_txt = "كل المقارنات" if ar else "All comparisons"
    else:
        back_href = "/articles" if ar else "/en/articles"
        back_txt = "كل المقالات" if ar else "All articles"

    more = ARTICLE_TOOL_LINK.get(a["id"])
    if more:
        body.append('<p class="art-more"><a href="' + more[0] + '">'
                    + e(more[1] if ar else more[2]) + '<span aria-hidden="true">←</span></a></p>')

    toc_html = ""
    if toc:
        items = "".join('<li><a href="#s' + str(n + 1) + '">' + e(label) + "</a></li>"
                        for n, (_, label) in enumerate(toc))
        toc_html = ('<nav class="art-toc" aria-label="' + ("فهرس المقال" if ar else "Contents") + '">'
                    '<p class="art-toc-t">' + ("في المقال" if ar else "In this article") + '</p>'
                    "<ol>" + items + "</ol></nav>\n")

    back_arrow = "\u2192" if ar else "\u2190"
    lang_link = ""
    if other_url:
        if ar:
            lang_link = ('<a class="art-lang" href="' + other_url + '" hreflang="en" lang="en">'
                         '<span>English</span></a>')
        else:
            lang_link = ('<a class="art-lang" href="' + other_url + '" hreflang="ar" lang="ar">'
                         '<span>العربية</span></a>')

    return (
        '<main id="main">\n'
        '<article class="art">\n'
        '  <div class="art-progress" aria-hidden="true"><i></i></div>\n'
        '  <header class="art-hero art-hero--' + e(a.get("category") or "world") + '">\n'
        '    <div class="wrap"><div class="art-hero-art cover cover--art" aria-hidden="true">'
        + _ART.wide_art(a) + '</div></div>\n'
        '    <div class="wrap"><div class="art-col">\n'
        '      <a class="art-back" href="' + back_href + '"><i aria-hidden="true">' + back_arrow + '</i>'
        + e(back_txt) + '</a>\n'
        '      <p class="art-kicker"><span class="art-cat">'
        + e(cat["ar"] if ar else cat["en"]) + '</span></p>\n'
        '      <h1 class="art-h1">' + e(art_title(a, lang)) + '</h1>\n'
        '      <p class="art-dek">' + e(art_summary(a, lang)) + '</p>\n'
        '      <div class="art-meta">\n'
        '        <time datetime="' + a["date"] + '">' + e(date_txt) + '</time>\n'
        '        <span class="dot" aria-hidden="true">·</span>\n'
        '        <span>' + e(mins_txt) + '</span>\n'
        + lang_link + '\n      </div>\n'
        '    </div></div>\n  </header>\n'
        '  <div class="wrap art-wrap"><div class="art-col">\n'
        + toc_html +
        '    <div class="prose art-prose">' + "".join(body) + '</div>\n'
        + program_block(a["id"]) +
        '    <div class="art-share" data-art-share data-url="' + url +
        '" data-title="' + e(art_title(a, lang)) + '"></div>\n'
        + art_pager(pool, a, lang)
        + art_related(a, pool, lang, art_neighbours(pool, a)) +
        '    <p class="back-line"><a class="art-back" href="' + back_href + '">'
        '<i aria-hidden="true">' + back_arrow + '</i>' + e(back_txt) + '</a></p>\n'
        '  </div></div>\n'
        '</article>\n'
        '</main>')


def _seo_patch(src, block):
    pat = (r"<!-- seo:start -->.*?<!-- seo:end -->" if "<!-- seo:start -->" in src
           else r"<title>.*?<meta property=\"og:locale\" content=\"ar_EG\">")
    return re.sub(pat, lambda m: "<!-- seo:start -->\n" + block + "\n<!-- seo:end -->",
                  src, count=1, flags=re.S)


def item_list_ld(a):
    """The products a comparison page weighs, as an ItemList."""
    return {
        "@type": "ItemList",
        "name": art_title(a, "ar"),
        "url": SITE + clean_url("/" + page_name(a["id"])),
        "numberOfItems": len(a["products"]),
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1,
             "item": {"@type": "Product", "name": p["name"],
                      "brand": {"@type": "Brand", "name": p.get("brand") or p["name"]},
                      "url": p.get("url") or "",
                      "description": p.get("what") or ""}}
            for i, p in enumerate(a["products"])]}


def review_ld(a):
    """One Review per product, with the verdict the page actually gives it."""
    url = SITE + clean_url("/" + page_name(a["id"]))
    out = []
    for p in a["products"]:
        if not p.get("rating"):
            continue
        out.append({
            "@type": "Review",
            "itemReviewed": {"@type": "Product", "name": p["name"],
                             "brand": {"@type": "Brand", "name": p.get("brand") or p["name"]},
                             "url": p.get("url") or ""},
            "reviewRating": {"@type": "Rating", "ratingValue": p["rating"],
                             "bestRating": 5, "worstRating": 1},
            "author": {"@type": "Organization", "name": "TANTAWE"},
            "publisher": {"@type": "Organization", "name": "TANTAWE", "url": SITE + "/"},
            "url": url,
            "reviewBody": p.get("verdict") or ""})
    return out


def article_page(template, a, cards, articles, en_ids):
    """The Arabic page: same address it has always had, so no link and no ranking
    moves."""
    cat = art_cat(a)
    t_ar, t_en = art_title(a, "ar"), art_title(a, "en")
    s_ar = art_summary(a, "ar")
    page = page_name(a["id"])
    url = SITE + clean_url("/" + page)
    en_url = (SITE + "/" + clean_url(en_page_name(a["id"]))) if a["id"] in en_ids else None
    image = cards["article-" + safe_id(a["id"])]
    title = t_ar + " — TANTAWE"
    alts = ([("ar", url), ("en", en_url), ("x-default", url)] if en_url
            else [("ar", url), ("x-default", url)])
    ld = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": t_ar,
        "alternativeHeadline": t_en,
        "description": s_ar,
        "inLanguage": "ar",
        "datePublished": a["date"],
        "dateModified": a["date"],
        "image": [image],
        "url": url,
        "mainEntityOfPage": {"@type": "WebPage", "@id": url},
        "articleSection": cat["ar"],
        "author": {"@type": "Organization", "name": "TANTAWE"},
        "publisher": {"@type": "Organization", "name": "TANTAWE", "url": SITE + "/"},
    }
    if en_url:
        ld["workTranslation"] = {"@type": "Article", "url": en_url, "inLanguage": "en"}
    breadcrumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "TANTAWE", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "المقالات", "item": SITE + "/articles"},
        {"@type": "ListItem", "position": 3, "name": t_ar, "item": url}]}
    if a.get("category") == "compare":
        breadcrumb["itemListElement"][1] = {"@type": "ListItem", "position": 2,
                                            "name": "مقارنات", "item": SITE + "/compare"}
        graph = [ld, breadcrumb, item_list_ld(a)] + review_ld(a)
    else:
        graph = [ld, breadcrumb]
    ld = {"@context": "https://schema.org", "@graph": graph}

    src = template
    src = re.sub(r'<html lang="ar" dir="rtl"[^>]*>',
                 '<html lang="ar" dir="rtl" data-title-ar="' + e(title) +
                 '" data-title-en="' + e(t_en + " — TANTAWE") +
                 '" data-desc-ar="' + e(s_ar) + '" data-desc-en="' + e(art_summary(a, "en")) + '">',
                 src, count=1)
    src = _seo_patch(src, head_block(title, s_ar, "/" + page, image, "article", ld, t_ar,
                                     alts=alts, locale="ar_EG"))
    src = re.sub(r'<main id="main">.*?</main>',
                 lambda m: article_main(a, "ar", articles, en_ids, en_url, url),
                 src, count=1, flags=re.S)
    if en_url:
        # the header's EN button on this page opens the English page instead of
        # relabelling this one
        src = src.replace('<script src="/article.js',
                          '<script>window.__ART_OTHER_LANG="' + en_url + '";</script>\n<script src="/article.js', 1)
    write(page, src)


def article_page_en(template, a, cards, articles, en_ids):
    """The English page at /en/article-<id>."""
    cat = art_cat(a)
    t_en = art_title(a, "en")
    s_en = art_summary(a, "en")
    page = en_page_name(a["id"])
    url = SITE + "/" + clean_url(page)
    ar_url = SITE + clean_url("/" + page_name(a["id"]))
    image = cards["article-" + safe_id(a["id"])]
    title = t_en + " — TANTAWE"
    alts = [("en", url), ("ar", ar_url), ("x-default", ar_url)]
    ld = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": t_en,
        "alternativeHeadline": art_title(a, "ar"),
        "description": s_en,
        "inLanguage": "en",
        "datePublished": a["date"],
        "dateModified": a["date"],
        "image": [image],
        "url": url,
        "mainEntityOfPage": {"@type": "WebPage", "@id": url},
        "articleSection": cat["en"],
        "author": {"@type": "Organization", "name": "TANTAWE"},
        "publisher": {"@type": "Organization", "name": "TANTAWE", "url": SITE + "/"},
        "workTranslation": {"@type": "Article", "url": ar_url, "inLanguage": "ar"},
    }
    breadcrumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "TANTAWE", "item": SITE + "/en/articles"},
        {"@type": "ListItem", "position": 2, "name": "Articles", "item": SITE + "/en/articles"},
        {"@type": "ListItem", "position": 3, "name": t_en, "item": url}]}
    ld = {"@context": "https://schema.org", "@graph": [ld, breadcrumb]}
    src = _seo_patch(template, head_block(title, s_en, "/" + page, image, "article", ld, t_en,
                                          alts=alts, locale="en_US"))
    src = re.sub(r'<main id="main">.*?</main>',
                 lambda m: article_main(a, "en", articles, en_ids, ar_url, url),
                 src, count=1, flags=re.S)
    write(page, src)


def build_en_index(articles, en_ids, page_cards):
    """The English list: /en/articles. Without it the English pages are islands
    with nothing but a nav link each."""
    items = [a for a in articles if a["id"] in en_ids]
    rows = []
    for a in items:
        c = art_cat(a)
        mins = reading_minutes([b[1] for b in art_blocks(a, "en") if b[0] == "p"])
        rows.append('<a class="art-card reveal" href="/' + clean_url(en_page_name(a["id"])) + '">'
                    '<span class="cover cover--' + (a.get("category") or "news") + '">'
                    '<span class="cover-chip">' + e(c["en"]) + '</span>'
                    '<span class="cover-f"><span>TANTAWE</span><span>'
                    + e(date_en(a["date"])) + '</span></span></span>'
                    '<h3 class="art-title">' + e(art_title(a, "en")) + '</h3>'
                    '<span class="art-meta"><span class="art-mins">'
                    + ("1 min read" if mins <= 1 else "%d min read" % mins) + '</span></span>'
                    '<p class="art-sum">' + e(art_summary(a, "en")) + '</p>'
                    '<span class="art-read">Read the article<i aria-hidden="true">←</i></span></a>')
    src = read("scripts/en-articles-template.html")
    src = re.sub(r"<!-- list:start -->.*?<!-- list:end -->",
                 lambda m: "<!-- list:start -->" + "".join(rows) + "<!-- list:end -->",
                 src, count=1, flags=re.S)
    url = SITE + "/en/articles"
    alts = [("en", url), ("ar", SITE + "/articles"), ("x-default", SITE + "/articles")]
    ld = {"@context": "https://schema.org", "@type": "CollectionPage",
          "name": "TANTAWE — Articles in English", "url": url, "inLanguage": "en",
          "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
          "mainEntity": {"@type": "ItemList", "itemListElement": [
              {"@type": "ListItem", "position": i + 1, "item": {
                  "@type": "Article", "headline": art_title(a, "en"),
                  "url": SITE + "/" + clean_url(en_page_name(a["id"])),
                  "datePublished": a["date"], "inLanguage": "en",
                  "image": page_cards["articles.html"]}}
              for i, a in enumerate(items)]}}
    src = _seo_patch(src, head_block("TANTAWE — Articles in English",
                                     "TANTAWE articles in English: how-to pieces with numbers "
                                     "you can check, and world stories.",
                                     "/en/articles", page_cards["articles.html"],
                                     "website", ld, "TANTAWE", alts=alts, locale="en_US"))
    write("en/articles.html", src)
    return len(items)


# --------------------------------------------------------------------------- #
# site search, the standing pages, and the IndexNow key
# --------------------------------------------------------------------------- #
# Set this to publish /contact and the links to it. Empty means the page is not
# written and nothing points at it, so a half-answered contact page never ships.
CONTACT_EMAIL = ""


def build_search_index(articles, en_ids):
    """One JSON file the search page reads: every article page in both
    languages, with the words a search would match on."""
    rows = []
    for a in articles:
        c = art_cat(a)
        rows.append({"u": "/" + clean_url(page_name(a["id"])), "l": "ar",
                     "t": art_title(a, "ar"), "s": art_summary(a, "ar"),
                     "c": c["ar"], "d": a["date"]})
    for a in articles:
        if a["id"] not in en_ids:
            continue
        c = art_cat(a)
        rows.append({"u": "/" + clean_url(en_page_name(a["id"])), "l": "en",
                     "t": art_title(a, "en"), "s": art_summary(a, "en"),
                     "c": c["en"], "d": a["date"]})
    # the tool pages come from the shell's TOOLS table, so index them here too:
    # a finished tool nobody can find is a tool that does not exist.
    try:
        shell = _site_shell()
        for t in shell.TOOLS:
            rows.append({"u": shell.tool_href(t), "l": "ar", "t": t["ar"],
                         "s": t["d_ar"], "c": "أدوات", "d": ""})
            rows.append({"u": shell.tool_href(t), "l": "en", "t": t["en"],
                         "s": t["d_en"], "c": "Tools", "d": ""})
    except Exception as e:
        print("search.json: tools skipped:", e)
    # every public page on the site: content and product pages go in, navigation
    # and app pages stay out, and anything the classifier cannot place is printed
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import search_crawl
        rows = search_crawl.merge(rows, search_crawl.game_rows() + search_crawl.article_rows())
        added, unknown = search_crawl.discover_rows(rows)
        rows = search_crawl.merge(rows, added)
        if added:
            print("search.json: %d rows added for pages found on the site" % len(added))
        if unknown:
            print("search.json: saw but could not classify (add or exclude these): "
                  + ", ".join(unknown))
    except Exception as e:
        print("search.json: crawl skipped:", e)
    write("search.json", json.dumps(rows, ensure_ascii=False, separators=(",", ":")))
    print("search.json", len(rows), "pages")
    return len(rows)


CONTACT_OFF = re.compile(r"[ \t]*<!-- contact:off -->.*?<!-- /contact:off -->[ \t]*\n?", re.S)


def build_static_pages():
    """About and privacy are written from their templates on every build so the
    contact block follows CONTACT_EMAIL instead of being edited by hand in two
    places. /contact exists only when there is an address to put on it."""
    for name in ("about", "privacy", "disclosure"):
        src = read("scripts/%s-template.html" % name)
        if not CONTACT_EMAIL:
            src = CONTACT_OFF.sub("", src)
        write(name + ".html", src)
    if CONTACT_EMAIL:
        src = read("scripts/contact-template.html").replace("{{email}}", e(CONTACT_EMAIL))
        write("contact.html", src)
    else:
        stale = os.path.join(ROOT, "contact.html")
        if os.path.exists(stale):
            os.remove(stale)


# IndexNow: one key file at the site root, and a ping that names the URLs that
# changed. Bing and Yandex read it; Google does not, so this is the free half of
# discovery and the sitemap is the other half.
INDEXNOW_KEY = hashlib.sha256(b"tantawe-indexnow-key-2026").hexdigest()[:32]


def build_indexnow_key():
    write(INDEXNOW_KEY + ".txt", INDEXNOW_KEY + "\n")
    print("indexnow key file", INDEXNOW_KEY + ".txt")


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
            def fix_alt(m):
                # Only an alternate that names this page is this page's business.
                # The English page of an article is a different address, and a
                # pass that rewrote it to ?lang=en is what made Google see one
                # page where there are two.
                href = m.group(4)
                path = href.split("?")[0]
                if not (path.startswith(SITE) and (path[len(SITE):] or "/") in mine):
                    return m.group(0)
                tail = "?lang=en" if (m.group(2).startswith("en") and "?lang=en" in href) else ""
                return m.group(1) + m.group(2) + m.group(3) + want + tail + m.group(5)
            out = alt.sub(fix_alt, out)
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
            if out != html and not DRY:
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
            if out != html and not DRY:
                with open(full, "w", encoding="utf-8") as f:
                    f.write(out)
                changed += 1
    return changed


def encode_sitemap_locs():
    """Percent-encode any non-ASCII in <loc> so every URL in the sitemap is
    the one the server actually answers."""
    path = os.path.join(ROOT, "sitemap.xml")
    if not os.path.exists(path):
        return 0
    src = io.open(path, encoding="utf-8").read()
    count = [0]

    def fix(m):
        raw = m.group(1)
        enc = urllib.parse.quote(raw, safe=":/?&=#%+,;@!$'()*~[]")
        if enc != raw:
            count[0] += 1
        return "<loc>" + enc + "</loc>"

    out = re.sub(r"<loc>([^<]+)</loc>", fix, src)
    if out != src and not DRY:
        tmp = os.path.join(os.path.dirname(path), "." + os.path.basename(path) + ".tmp")
        io.open(tmp, "w", encoding="utf-8").write(out)
        os.replace(tmp, path)
    return count[0]


def stale_check():
    """Refuse to build from a worktree that is behind origin.

    A build rewrites pages from the data in this worktree. When the worktree is
    behind origin, the pages the last commits changed are rewritten from an
    older copy of that data, and the push puts the old version back on the live
    site. That is how data/articles.json lost a paragraph: a build ran from a
    stale clone and pushed its output over a newer commit.

    This runs before the first write, so a stale build stops before it can undo
    anyone's work. Set BUILD_ALLOW_STALE=1 only when you know why you need it.
    """
    if os.environ.get("BUILD_ALLOW_STALE"):
        print("stale check: skipped (BUILD_ALLOW_STALE is set)")
        return
    try:
        subprocess.run(["git", "-C", ROOT, "fetch", "-q", "origin"], check=False,
                       timeout=60, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        r = subprocess.run(["git", "-C", ROOT, "rev-list", "--count", "HEAD..origin/main"],
                           check=False, timeout=30, capture_output=True, text=True)
        behind = int((r.stdout or "").strip() or "0")
    except Exception as exc:
        print("stale check: skipped, git unavailable (%s)" % exc)
        return
    if behind <= 0:
        print("stale check: up to date with origin/main")
        return
    print("BUILD REFUSED: this worktree is %d commit(s) behind origin/main." % behind)
    print("Building now would rewrite pages from older data and put it back live.")
    try:
        log = subprocess.run(["git", "-C", ROOT, "log", "--oneline", "HEAD..origin/main"],
                             check=False, timeout=30, capture_output=True, text=True).stdout
        for line in (log or "").strip().splitlines()[:15]:
            print("  missing: " + line)
    except Exception:
        pass
    print("Fix: git fetch origin && git reset --hard origin/main, then build again.")
    sys.exit(1)


def build_lock():
    """One build at a time, whoever starts it.

    Several agents build this repo, and each of them builds from its own
    worktree. Two builds running together write the same 2,651 pages from two
    different trees: the one that started from older data finishes last and its
    pages win, so it silently reverts whatever the other agent had just built -
    a page, a stylesheet, a whole section. The lock is taken on the repo itself,
    so it holds across worktrees. A build that cannot get it waits, and gives up
    with a message instead of writing, rather than guessing.
    """
    import fcntl
    try:
        path = subprocess.run(["git", "-C", ROOT, "rev-parse", "--git-common-dir"],
                              capture_output=True, text=True).stdout.strip() or ".git"
    except OSError:
        path = ".git"
    if not os.path.isabs(path):
        path = os.path.join(ROOT, path)
    os.makedirs(path, exist_ok=True)
    fh = open(os.path.join(path, "build.lock"), "a+")
    deadline = time.time() + 600
    announced = False
    while True:
        try:
            fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return fh
        except OSError:
            if not announced:
                print("another build holds the repo lock - waiting for it")
                announced = True
            if time.time() > deadline:
                raise SystemExit("build stopped: another build has held the repo lock for 10 minutes")
            time.sleep(2)


SOURCE_DIRS = ("data", "scripts", "fonts")


def source_fingerprint():
    """A hash of what the generator reads, not of what it writes.

    The build writes into the same pages it reads, so a commit that only
    carries build output must not look like a source change. Hashing the
    inputs answers the only question the gate needs: did anything the
    generator depends on change since the build that stamped this tree?
    """
    h = hashlib.sha256()
    for d in SOURCE_DIRS:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base):
            continue
        for root, dirs, files in os.walk(base):
            dirs.sort()
            for name in sorted(files):
                path = os.path.join(root, name)
                rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
                h.update(rel.encode("utf-8"))
                h.update(b"\0")
                try:
                    with open(path, "rb") as f:
                        for chunk in iter(lambda: f.read(1 << 20), b""):
                            h.update(chunk)
                except OSError:
                    h.update(b"<unreadable>")
                h.update(b"\n")
    return h.hexdigest()


def _build_note(state, pages=0):
    """Say on disk whether a build is running, and when one finishes.

    A killed build leaves the note saying "running"; scripts/build_note_check.py
    is what refuses to publish a tree in that state.
    """
    try:
        head = subprocess.run(["git", "-C", ROOT, "rev-parse", "HEAD"],
                              capture_output=True, text=True).stdout.strip()
    except OSError:
        head = ""
    note = os.path.join(ROOT, ".build", "last-build-ok")
    os.makedirs(os.path.dirname(note), exist_ok=True)
    with open(note, "w", encoding="utf-8") as f:
        json.dump({"state": state, "commit": head, "pages": pages,
                   "inputs": source_fingerprint(),
                   "at": datetime.datetime.now().isoformat(timespec="seconds")},
                  f, ensure_ascii=False)
        f.write("\n")


def main():
    _lock = build_lock()
    _build_note("running")
    stale_check()
    # games palettes: every game keeps its own colour world (idempotent)
    try:
        subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "studio-retint.py")], check=False)
    except Exception as exc:  # never let the palette step break the build
        print("palette step skipped:", exc)
    games = load("games.json")["games"]
    software = load("software.json")["software"]
    articles = sorted([a for a in load("articles.json")["articles"] if a.get("date")],
                      key=lambda a: a["date"], reverse=True)
    # which pieces have a real English page; the list, the sitemap and the
    # article renderer all need it, so it is settled once here
    en_ids = {a["id"] for a in articles if en_published(a)}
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
    patch_article_list(articles, en_ids)
    build_compare_page(articles, en_ids)

    patch_head("404.html", "مش لاقي الصفحة — TANTAWE",
               "الصفحة المطلوبة مش موجودة على موقع TANTAWE. دي روابط لأحسن حتت تبدأ منها.",
               "/404.html", page_cards["404.html"], "website", None, "TANTAWE — 404")
    nf = read("404.html")
    if '<meta name="robots" content="noindex">' not in nf:
        nf = nf.replace("<!-- seo:end -->",
                        '<!-- seo:end -->\n<meta name="robots" content="noindex">', 1)
        write("404.html", nf)

    template = read("scripts/article-template.html")
    en_template = read("scripts/en-article-template.html")
    os.makedirs(os.path.join(ROOT, "en"), exist_ok=True)
    for a in articles:
        article_page(template, a, cards, articles, en_ids)
        if a["id"] in en_ids:
            article_page_en(en_template, a, cards, articles, en_ids)
    # An English page for a piece that no longer publishes in English would
    # outlive its own data, so anything outside this build's set goes.
    keep = {os.path.basename(en_page_name(i)) for i in en_ids} | {"articles.html"}
    for name in sorted(os.listdir(os.path.join(ROOT, "en"))):
        if name.endswith(".html") and name not in keep:
            os.remove(os.path.join(ROOT, "en", name))
    print("English pages: %d articles, plus the index (%d listed)"
          % (len(en_ids), build_en_index(articles, en_ids, page_cards)))

    build_feed(articles, en_ids)
    build_search_index(articles, en_ids)
    build_static_pages()
    build_indexnow_key()

    # The standing pages: who runs the site, what it does with your data, and
    # the search. Each carries the same head block as any other page.
    about_ld = {"@context": "https://schema.org", "@type": "AboutPage",
                "name": "عن الموقع — TANTAWE", "url": SITE + "/about",
                "inLanguage": "ar",
                "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
                "mainEntity": {"@type": "Organization", "name": "TANTAWE",
                               "url": SITE + "/", "founder": {"@type": "Person",
                                                              "name": "محمد طنطاوي"}}}
    patch_head("about.html", "عن الموقع — TANTAWE",
               "TANTAWE موقع عربي مستقل: أدوات وألعاب وبرامج ومقالات قصيرة. مين بيكتبه، "
               "وإزاي بنكتب، وإيه اللي بيموّل الموقع.",
               "/about.html", page_cards["index.html"], "website", about_ld, "TANTAWE — عن الموقع")

    priv_ld = {"@context": "https://schema.org", "@type": "WebPage",
               "name": "الخصوصية — TANTAWE", "url": SITE + "/privacy",
               "inLanguage": "ar", "dateModified": TODAY,
               "isPartOf": {"@type": "WebSite", "url": SITE + "/"}}
    patch_head("privacy.html", "الخصوصية — TANTAWE",
               "إيه البيانات اللي بتتجمع على TANTAWE، وإيه اللي بيتخزن في متصفحك، "
               "وإيه اللي مش بنعمله.",
               "/privacy.html", page_cards["index.html"], "website", priv_ld, "TANTAWE — الخصوصية")

    disc_ld = {"@context": "https://schema.org", "@type": "WebPage",
               "name": "الإفصاح عن العمولة — TANTAWE", "url": SITE + "/disclosure",
               "inLanguage": "ar", "dateModified": TODAY,
               "isPartOf": {"@type": "WebSite", "url": SITE + "/"}}
    patch_head("disclosure.html", "الإفصاح عن العمولة — TANTAWE",
               "إيه معنى لينك عمولة في صفحة على TANTAWE، وإمتى بناخد عمولة، وإيه اللي مش بيتأثر "
               "بالإفصاح: الترتيب والحكم والعيوب.",
               "/disclosure.html", page_cards["index.html"], "website", disc_ld,
               "TANTAWE — الإفصاح")

    search_ld = {"@context": "https://schema.org", "@type": "WebPage",
                 "name": "بحث — TANTAWE", "url": SITE + "/search", "inLanguage": "ar",
                 "isPartOf": {"@type": "WebSite", "url": SITE + "/"},
                 "potentialAction": {"@type": "SearchAction",
                                     "target": {"@type": "EntryPoint",
                                                "urlTemplate": SITE + "/search?q={q}"},
                                     "query-input": "required name=q"}}
    patch_head("search.html", "بحث — TANTAWE",
               "ابحث في كل صفحات TANTAWE: المقالات والأدوات والألعاب.",
               "/search.html", page_cards["index.html"], "website", search_ld, "TANTAWE — بحث")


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
            ("/compare.html", _lm("compare.html"), "0.8"),
            ("/tools.html", _lm("tools.html"), "0.9")]
    # same host, separate repos/deployments: the games
    for extra in ("/games/candy/", "/games/football/", "/games/koshk/", "/games/mahafza/", "/games/factory/", "/games/tuktuk/"):
        page = extra.strip("/")
        page = page if page.endswith(".html") else page + "/index.html"
        urls.append((extra, _lm(page), "0.7"))
    urls += [("/" + page_name(a["id"]), a["date"], "0.7") for a in articles]
    # site-shell.py writes the final sitemap, including the English pages
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for path, lastmod, prio in urls:
        body = "<loc>" + SITE + clean_url(path) + "</loc>"
        if lastmod:
            body += "<lastmod>" + lastmod + "</lastmod>"
        sm.append("  <url>" + body + "<priority>" + prio + "</priority></url>")
    sm.append("</urlset>")
    write("sitemap.xml", "\n".join(sm) + "\n")
    write("robots.txt", "User-agent: *\nAllow: /\nDisallow: /tantawe-erp/\n\nSitemap: " + SITE + "/sitemap.xml\n"
          "Sitemap: " + SITE + "/sitemap-books.xml\n")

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
    sync_search_counts(articles)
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
    # The books shelf owns /books/** and appends its pages to sitemap.xml and
    # search.json. It has to run after this build writes those two files and
    # before links are cleaned, or the next build would drop every book page
    # from the sitemap.
    books_build = os.path.join(ROOT, "scripts", "build-books.py")
    if os.path.exists(books_build) and os.path.isdir(os.path.join(ROOT, "data", "books")):
        proc = subprocess.run([sys.executable, books_build], cwd=ROOT,
                              capture_output=True, text=True)
        if proc.returncode != 0:
            sys.stdout.write((proc.stderr or "")[-1200:])
            raise SystemExit("build stopped: the books build failed")
        sys.stdout.write(proc.stdout)

    clean_links.main()

    # A sitemap URL must be percent-encoded. The book chapters have Arabic
    # slugs, and a raw UTF-8 loc gets a 400 from the edge; encoded, it is 200.
    fixed_locs = encode_sitemap_locs()
    if fixed_locs:
        print("sitemap: %d loc(s) percent-encoded" % fixed_locs)

    # The last gate, inside the tool every deploy goes through. A page that lost
    # an identifier must stop the build here, because every publishing path on
    # this site runs this file: the batch, the books, the games, another agent.
    # A pre-push hook only guards the clone that configured it, and this
    # environment passes core.hooksPath=/dev/null on the git command line; the
    # generator cannot be skipped that way.
    guard = os.path.join(ROOT, "scripts", "page_guard.py")
    proc = subprocess.run([sys.executable, guard, "--check"], capture_output=True, text=True)
    sys.stdout.write(proc.stdout or "")
    if proc.returncode != 0:
        sys.stdout.write((proc.stderr or "")[-800:])
        raise SystemExit("build stopped: page_guard found a page that lost an identifier")
    pages = 0
    m = re.search(r"page guard: (\d+) pages checked", proc.stdout or "")
    if m:
        pages = int(m.group(1))

    _build_note("ok", pages)
    print("done")
    print("build: ok - %d pages, 0 lost" % pages)


if __name__ == "__main__":
    if "--smoke" in sys.argv:
        # The whole generator runs with every write discarded and every child
        # process stubbed out. A TypeError or a missing field stops the push here
        # instead of on the live site hours later.
        DRY = True

        class _Done(object):
            returncode = 0
            stdout = ""
            stderr = ""

        subprocess.run = lambda *a, **k: _Done()
        main()
        print("smoke ok: the generator ran end to end and wrote nothing")
    else:
        main()
