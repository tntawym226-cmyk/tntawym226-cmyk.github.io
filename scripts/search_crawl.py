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


def canonical(url):
    """One address per page: no .html, folders end in a slash."""
    u = str(url or "").strip()
    if not u.startswith("/"):
        return u
    if u.endswith("/index.html"):
        u = u[: -len("index.html")]
    elif u.endswith(".html"):
        u = u[:-5]
    if u.endswith("/") and u != "/":
        u = u[:-1] + "/"
    return u


def lang_of(url):
    """The language of a page comes from its address: /en/ is English, the rest is
    Arabic. A source that files an /en/ page as Arabic makes the page show up
    twice in English results, so the address decides."""
    return "en" if str(url).startswith("/en/") else "ar"


def prefer_english_address(rows):
    """When a page has its own English address (/en/...), English results point
    there and the bilingual original keeps only its Arabic row. When it has no
    English address, the original keeps its English row so nothing is lost."""
    have = {canonical(r.get("u", "")) for r in rows}
    out = []
    for r in rows:
        u = canonical(r.get("u", ""))
        if r.get("l") == "en" and not u.startswith("/en/") and ("/en" + u) in have:
            continue
        out.append(r)
    return out


def dedupe(rows):
    """Every (page, language) appears once. The richest description wins."""
    best = {}
    order = []
    for r in rows:
        u = canonical(r.get("u", ""))
        if not u:
            continue
        r = dict(r, u=u)
        if u.startswith("/en/"):
            r["l"] = "en"
        key = (u, r.get("l"))
        if key not in best:
            best[key] = r
            order.append(key)
        elif len(r.get("s") or "") > len(best[key].get("s") or ""):
            best[key] = r
    return [best[k] for k in order]


def merge(rows, extra):
    """Add rows the index does not already carry, keeping the existing order."""
    rows = prefer_english_address(dedupe(rows))
    have = {(r.get("u"), r.get("l")) for r in rows}
    for r in extra:
        u = canonical(r["u"])
        if (u, r["l"]) not in have:
            rows.append(dict(r, u=u))
            have.add((u, r["l"]))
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
    "/account", "/broiler", "/center", "/clinic", "/pos", "/tantawe-erp", "/erp",
    "/tantawe-license", "/games/shebin/app", "/games/studio", "/stats", "/build/",
    "/felfel", "/404", "/game-",
)

CONTENT_PREFIXES = ("/software-", "/article-", "/en/article-", "/tools-", "/tools/", "/books/", "/games/")


def _classify(url):
    """in: content or product, index it. out: navigation or app, never.
    unknown: nobody has said, so the build prints it and the push stops."""
    if url in NAV_PAGES:
        return "out"
    for p in APP_PREFIXES:
        if url.startswith(p):
            return "out"
    if url in ("/room/", "/invoice/", "/cv/", "/work", "/work/", "/en/articles"):
        return "in"
    if url.startswith(CONTENT_PREFIXES):
        return "in"
    return "unknown"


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
            kind = _classify(url)
            if kind == "out":
                continue
            if kind == "unknown":
                unknown.append(url)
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
            # an English address is English only: /en/ pages never get an Arabic
            # row, or the same page shows up twice in Arabic results
            if (ar_t or ar_s) and not url.startswith("/en/"):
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
        problems = []

        # 1. every public page is in the index
        rows = json.load(open(os.path.join(here, "search.json"), encoding="utf-8"))
        have = {r.get("u") for r in rows}
        new, unknown = discover_rows(rows)
        missing = sorted({r["u"] for r in new})
        print("search.json: %d pages, %d public pages not indexed" % (len(have), len(missing)))
        for u in missing[:40]:
            print("  missing:", u)
        for u in unknown[:40]:
            print("  unclassifiable:", u)
        if missing:
            problems.append("%d public pages are not in search.json" % len(missing))
        if unknown:
            problems.append("%d pages could not be classified" % len(unknown))

        # 2. the nav and the tool cards agree with the tools table
        import importlib.util
        spec = importlib.util.spec_from_file_location("shell", os.path.join(here, "scripts", "site-shell.py"))
        shell = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(shell)
        tools_n = len(shell.TOOLS)

        page = _read(os.path.join(here, "tools.html"))
        m = re.search(r'<a class="nav-item[^"]*" href="/tools"[^>]*>(.*?)</a>', page, re.S)
        badge = None
        if m:
            c = re.search(r'<span class="cnt">(\d+)</span>', m.group(1))
            badge = int(c.group(1)) if c else None
        cards = len(re.findall(r"tool-row", page))
        print("tools: table %d · nav badge %s · cards %d" % (tools_n, badge, cards))
        if badge != tools_n:
            problems.append("the nav badge says %s but the tools table has %d" % (badge, tools_n))
        if cards != tools_n:
            problems.append("/tools shows %d cards but the tools table has %d" % (cards, tools_n))

        # 3. a page under /en/ is English, never Arabic
        wrong = [r.get("u") for r in rows if str(r.get("u", "")).startswith("/en/") and r.get("l") != "en"]
        print("language: %d rows under /en/, %d filed wrong" % (
            sum(1 for r in rows if str(r.get("u", "")).startswith("/en/")), len(wrong)))
        for u in wrong[:10]:
            print("  wrong language:", u)
        if wrong:
            problems.append("%d pages under /en/ are filed as another language" % len(wrong))

        # 4. an English address wins over the bilingual original
        en_have = {r.get("u") for r in rows if str(r.get("u", "")).startswith("/en/")}
        shadow = [r.get("u") for r in rows
                  if r.get("l") == "en" and not str(r.get("u", "")).startswith("/en/")
                  and ("/en" + str(r.get("u", ""))) in en_have]
        print("english addresses: %d, %d originals still carry an English row" % (len(en_have), len(shadow)))
        for u in shadow[:10]:
            print("  duplicate english address:", u)
        if shadow:
            problems.append("%d pages are indexed in English twice" % len(shadow))

        # 5. the ERP stays out of the rail until he says otherwise
        home = _read(os.path.join(here, "index.html"))
        rail = home.split('<aside class="rail"')[1].split("</aside>")[0] if '<aside class="rail"' in home else ""
        if 'href="/erp"' in rail:
            problems.append("the rail links /erp again; he asked for it to stay out")
            print("  rail: /erp is back")

        # 6. no article may disappear from the data file
        try:
            data_n = len(json.load(open(os.path.join(here, "data", "articles.json"), encoding="utf-8"))["articles"])
            pages_n = len([f for f in os.listdir(here) if re.match(r"^article-[a-z0-9-]+\.html$", f)])
            print("articles: %d in data, %d pages" % (data_n, pages_n))
            if data_n < pages_n:
                problems.append("data/articles.json has %d articles but %d pages exist" % (data_n, pages_n))
        except Exception as e:
            problems.append("could not read data/articles.json: %s" % e)

        # 7. no page appears twice
        import collections
        dup = [k for k, v in collections.Counter((r.get("u"), r.get("l")) for r in rows).items() if v > 1]
        print("duplicates: %d" % len(dup))
        for k in dup[:10]:
            print("  duplicate:", k[0], k[1])
        if dup:
            problems.append("%d rows appear more than once" % len(dup))

        if problems:
            print("CHECK FAILED:")
            for p in problems:
                print("  -", p)
            raise SystemExit(1)
        print("check ok: search, nav badge and tool cards all agree")
