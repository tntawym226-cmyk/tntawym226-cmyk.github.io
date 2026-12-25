#!/usr/bin/env python3
"""Stamp every page with the section it belongs to, and keep the asset stamps
honest after a stylesheet change.

Why this exists: the colour system lives in styles.css and is keyed on
<html data-sec="...">. The site is thousands of static pages, most of them
written by build.py and site-shell.py, so the attribute is added here in one
idempotent pass instead of in every generator.

Run from the repository root:
    python3 scripts/section-theme.py            # apply
    python3 scripts/section-theme.py --dry-run  # report only
"""
import os
import re
import sys

SKIP_DIRS = {".git", "node_modules", "images", "fonts", "brand", "og", "downloads"}

# Longest prefix first: a path is matched top to bottom.
RULES = [
    ("tools.html", "tools"), ("tools-", "tools"), ("tools/", "tools"),
    ("erp.html", "software"), ("software", "software"), ("room/", "software"), ("center/", "software"),
    ("clinic/", "software"), ("broiler/", "software"), ("pos/", "software"),
    ("invoice/", "software"), ("cv/", "software"), ("tantawe-erp/", "software"),
    ("work/", "software"),
    ("games.html", "games"), ("games/", "games"),
    ("books.html", "books"), ("books/", "books"),
    ("articles.html", "articles"), ("article-", "articles"), ("en/", "articles"),
    ("mahrab/", "mahrab"),
    ("index.html", "home"), ("about.html", "home"), ("privacy.html", "home"),
    ("search.html", "home"), ("404.html", "home"),
]

HTML_TAG = re.compile(r"<html\b([^>]*)>", re.I)


def section_of(path):
    rel = path.replace(os.sep, "/").lstrip("./")
    for prefix, sec in RULES:
        if rel == prefix or rel.startswith(prefix):
            return sec
    return "home"


def stamp_section(s, sec):
    m = HTML_TAG.search(s)
    if not m:
        return s, False
    attrs = m.group(1)
    if re.search(r'data-sec="[^"]*"', attrs):
        if 'data-sec="%s"' % sec in attrs:
            return s, False
        attrs2 = re.sub(r'data-sec="[^"]*"', 'data-sec="%s"' % sec, attrs)
    else:
        attrs2 = attrs + ' data-sec="%s"' % sec
    return s[:m.start()] + "<html" + attrs2 + ">" + s[m.end():], True


def hash_of(path):
    import hashlib
    try:
        with open(path, "rb") as f:
            return hashlib.sha1(f.read()).hexdigest()[:8]
    except OSError:
        return None

FELFEL_NOINDEX = '<meta name="robots" content="noindex">'


def keep_felfel_noindex():
    """felfel stays out of search engines even when a build rewrites its head."""
    import os
    p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "felfel.html")
    if not os.path.exists(p):
        return
    s = open(p, encoding="utf-8").read()
    if FELFEL_NOINDEX in s:
        return
    m = re.search(r'<link rel="canonical" href="[^"]*felfel[^"]*">', s)
    if m:
        s = s[:m.end()] + "\n" + FELFEL_NOINDEX + s[m.end():]
        open(p, "w", encoding="utf-8").write(s)
        print("felfel: noindex restored")


def main():
    dry = "--dry-run" in sys.argv
    keep_felfel_noindex()
    stamps = {}
    for asset in ("styles.css", "article.css", "app.js", "fonts.css"):
        h = hash_of(asset)
        if h:
            stamps[asset] = h
    changed_sec = changed_stamp = 0
    pages = 0
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".")]
        for name in sorted(files):
            if not name.endswith(".html"):
                continue
            path = os.path.join(root, name)
            rel = os.path.relpath(path, ".")
            with open(path, encoding="utf-8") as f:
                s = f.read()
            orig = s
            s, did_sec = stamp_section(s, section_of(rel))
            for asset, h in stamps.items():
                pat = re.compile(r'((?:href|src)="(?:/)?%s)(?:\?v=[^"]*)?(")' % re.escape(asset))
                s = pat.sub(lambda m, h=h: m.group(1) + "?v=" + h + m.group(2), s)
            if s != orig:
                pages += 1
                changed_sec += 1 if did_sec else 0
                if not dry:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(s)
    print("pages touched: %d (data-sec added/changed: %d)" % (pages, changed_sec))
    print("stamps:", stamps)


if __name__ == "__main__":
    main()
