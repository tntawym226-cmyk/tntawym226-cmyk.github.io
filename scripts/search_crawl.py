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
    t = (t or "").strip()
    t = re.sub(r"\s*[|—]\s*TANTAWE\s*$", "", t).strip()   # "الأدوات — TANTAWE"
    t = re.sub(r"^TANTAWE\s*[|—]\s*", "", t).strip()       # "TANTAWE — الأدوات"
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


# Pages that must never be searchable even when something links to them:
# error pages, review copies, the account and licence machinery, the ERP's own
# screens, and anything behind a login.
NEVER = (
    "/404", "/account", "/tantawe-license", "/tantawe-erp", "/work", "/stats",
    "/x/", "/_", "/api/", "/downloads/apps/",
)


def _resolve(href):
    """The file a site path points at, or None."""
    p = href.strip("/")
    if not p:
        return os.path.join(ROOT, "index.html")
    for cand in (p + ".html", os.path.join(p, "index.html")):
        full = os.path.join(ROOT, cand)
        if os.path.isfile(full):
            return full
    return None


def _clean_url(href):
    h = "/" + href.strip("/")
    return h if h == "/" else h.rstrip("/") + ("/" if href.endswith("/") else "")


NAV_PAGES = {
    "/", "/about", "/articles", "/games", "/tools", "/privacy", "/search",
    "/software", "/books/", "/mahrab/",
}

# pages that belong to the running app or the account machinery, never content
APP_PREFIXES = (
    "/account", "/broiler", "/center", "/clinic", "/pos", "/tantawe-erp",
    "/tantawe-license", "/games/shebin/app", "/games/studio", "/stats",
    "/felfel", "/404", "/game-",
)

CONTENT_PREFIXES = ("/software-", "/article-", "/en/article-", "/tools-", "/books/", "/games/")


def _is_content(url):
    """Content and product pages go in the index; navigation and app pages do not."""
    if url in NAV_PAGES:
        return False
    for p in APP_PREFIXES:
        if url.startswith(p):
            return False
    if url in ("/room/", "/invoice/", "/cv/", "/work", "/work/", "/en/articles"):
        return True
    return url.startswith(CONTENT_PREFIXES)


def discover_rows(rows):
    """Every public page on the site, classified.

    Content and product pages are added. Navigation, app and protected pages are
    left out. Anything the classifier cannot place is returned so the build can
    print it and a person can decide.
    """
    have = {r.get("u") for r in rows}
    seen, new, unknown = set(), [], []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules", "scripts", "tests", "x")]
        for fn in filenames:
            if not fn.endswith(".html") or ".__" in fn:
                continue
            rel = os.path.relpath(os.path.join(dirpath, fn), ROOT).replace(os.sep, "/")
            if rel.endswith("/index.html"):
                url = "/" + rel[: -len("index.html")]
            elif rel == "index.html":
                url = "/"
            else:
                url = "/" + rel[:-5]
                if rel.endswith("/index.html"):
                    url += "/"
            if url in seen:
                continue
            seen.add(url)
            if url in have:
                continue
            if not _is_content(url):
                continue
            path = os.path.join(dirpath, fn)
            src = _read(path)
            ar_t = _clean_title(_text(src, "data-title-ar"))
            ar_s = _text(src, "data-desc-ar") or _text(src, "description")
            en_t = _clean_title(_text(src, "data-title-en"))
            en_s = _text(src, "data-desc-en")
            # English pages carry only <title>/description, with no data-title-*
            if 'lang="en"' in src[:400]:
                m = re.search(r"<title>([^<]*)</title>", src)
                en_t = en_t or _clean_title(m.group(1) if m else "")
                en_s = en_s or _text(src, "description")
            if not ar_t:
                m = re.search(r"<title>([^<]*)</title>", src)
                ar_t = _clean_title(m.group(1)) if m else url
            added = False
            if ar_t or ar_s:
                new.append({"u": url, "l": "ar", "t": ar_t or url, "s": ar_s, "c": "الموقع", "d": ""})
                added = True
            if en_t or en_s:
                new.append({"u": url, "l": "en", "t": en_t or ar_t or url, "s": en_s, "c": "Site", "d": ""})
                added = True
            if not added:
                unknown.append(url)
    return new, sorted(unknown)


if __name__ == "__main__":
    # python3 scripts/search_crawl.py --check
    # Lists public pages that are not in search.json, so a page that was added
    # without running the build can be spotted before it ships.
    import sys
    if "--check" in sys.argv:
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        rows = json.load(open(os.path.join(here, "search.json"), encoding="utf-8"))
        have = {r.get("u") for r in rows}
        new, unknown = discover_rows(rows)
        missing = sorted({r["u"] for r in new})
        print("search.json: %d pages, %d public pages not indexed" % (len(have), len(missing)))
        for u in missing[:40]:
            print("  missing:", u)
        for u in unknown[:40]:
            print("  unclassifiable:", u)
