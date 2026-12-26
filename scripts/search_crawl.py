"""Rows for the site search, taken from the pages themselves.

The index used to be built from hand-kept lists, which is why whole sections
went missing from search while the pages were live. Anything public that sits
in the games or article folders is picked up here, so a new game or article
turns up in search on its own.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SKIP_GAME_DIRS = {"studio"}          # the studio is a tool, not a game


def _text(src, attr):
    m = re.search(attr + r'="([^"]*)"', src)
    return m.group(1) if m else ""


def _clean_title(t):
    t = re.sub(r"\s*[|—]\s*TANTAWE\s*$", "", t or "").strip()
    return t


def _read(path):
    with open(path, encoding="utf-8", errors="ignore") as f:
        return f.read()


def game_rows():
    """One or two rows per game folder that has an index.html."""
    data = {}
    gj = os.path.join(ROOT, "data", "games.json")
    if os.path.exists(gj):
        try:
            for g in json.load(open(gj, encoding="utf-8")).get("games", []):
                data[g.get("id")] = g
                # the folder name is not always the entry id (halwa -> /games/candy/),
                # so key by the url path too or those games lose their English row
                slug = (g.get("url") or "").rstrip("/").rsplit("/", 1)[-1]
                if slug:
                    data.setdefault(slug, g)
        except Exception:
            pass

    rows = []
    gdir = os.path.join(ROOT, "games")
    for name in sorted(os.listdir(gdir)):
        if name in SKIP_GAME_DIRS:
            continue
        page = os.path.join(gdir, name, "index.html")
        if not os.path.exists(page):
            continue
        src = _read(page)
        url = "/games/%s/" % name
        g = data.get(name) or {}
        title = (g.get("title") or {})
        summary = (g.get("summary") or {})
        ar_t = title.get("ar") or _clean_title(_text(src, "data-title-ar")) or \
            _clean_title(re.search(r"<title>([^<]*)</title>", src).group(1)
                         if re.search(r"<title>([^<]*)</title>", src) else name)
        ar_s = summary.get("ar") or _text(src, "data-desc-ar") or _text(src, "description")
        en_t = title.get("en") or _clean_title(_text(src, "data-title-en"))
        en_s = summary.get("en") or _text(src, "data-desc-en")
        rows.append({"u": url, "l": "ar", "t": ar_t, "s": ar_s, "c": "ألعاب", "d": ""})
        if en_t or en_s:
            rows.append({"u": url, "l": "en", "t": en_t or ar_t, "s": en_s, "c": "Games", "d": ""})
    return rows


def article_rows():
    """One or two rows per article page at the root of the site."""
    rows = []
    for fn in sorted(os.listdir(ROOT)):
        # strict shape: scratch copies such as article-x.__audit.html are not pages
        if not re.match(r"^article-[a-z0-9-]+\.html$", fn):
            continue
        src = _read(os.path.join(ROOT, fn))
        url = "/" + fn[:-5]
        ar_t = _clean_title(_text(src, "data-title-ar"))
        ar_s = _text(src, "data-desc-ar") or _text(src, "description")
        en_t = _clean_title(_text(src, "data-title-en"))
        en_s = _text(src, "data-desc-en")
        if not ar_t:
            m = re.search(r"<title>([^<]*)</title>", src)
            ar_t = _clean_title(m.group(1)) if m else fn
        rows.append({"u": url, "l": "ar", "t": ar_t, "s": ar_s, "c": "مقالات", "d": ""})
        if en_t or en_s:
            rows.append({"u": url, "l": "en", "t": en_t or ar_t, "s": en_s, "c": "Articles", "d": ""})
    return rows


def merge(rows, extra):
    """Add rows the index does not already carry, keeping the existing order."""
    have = {(r.get("u"), r.get("l")) for r in rows}
    for r in extra:
        if (r["u"], r["l"]) not in have:
            rows.append(r)
            have.add((r["u"], r["l"]))
    return rows
