"""Point every internal link at the URL it actually serves from.

Every page on the site writes its links as `.html`, and Cloudflare answers each
one with a 308 to the clean URL. The hop is wasted work on every click, and it
opens a window where the redirect target is briefly missing during a deploy: the
visitor lands on the site's 404 page from a link that is perfectly correct.

This rewrites the href attributes in the built pages (and the article links
app.js generates) to the final form:

    /index.html          -> /
    /games/puzzle/index.html -> /games/puzzle/
    /games.html          -> /games
    articles.html?cat=x  -> articles?cat=x

Links to other hosts, mailto:, tel: and pure fragments are left alone. excel/
and tantawe-erp/ are other agents' folders and are never opened.

  python3 scripts/clean_links.py --dry     # count what would change
  python3 scripts/clean_links.py           # rewrite
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = (".git", "node_modules", "tmp", "https:", "excel", "tantawe-erp")
HREF = re.compile(r'href="([^"]*)"')


def clean(value):
    """The clean form of one href, or None when it should stay as it is."""
    if not value or value.startswith(("#", "mailto:", "tel:", "javascript:", "data:", "sms:", "http:", "https:", "//")):
        return None
    path, sep, tail = value.partition("#")
    path2, qsep, query = path.partition("?")
    if not path2.endswith(".html"):
        return None
    if path2.endswith("/index.html"):
        new = path2[: -len("index.html")]
    elif path2 == "index.html":
        new = "./"
    elif path2 == "/index.html":
        new = "/"
    else:
        new = path2[: -len(".html")]
        if new == "":
            new = "./"
    return new + qsep + query + sep + tail


def rewrite_html(path):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    changed = [0]

    def sub(m):
        new = clean(m.group(1))
        if new is None or new == m.group(1):
            return m.group(0)
        changed[0] += 1
        return 'href="%s"' % new

    out = HREF.sub(sub, src)
    return out, changed[0]


def rewrite_appjs(path):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    n = 0
    # the generated map of article id -> file name
    def sub_map(m):
        nonlocal n
        n += 1
        return '"%s"' % m.group(1)[: -len(".html")]
    out = re.sub(r'"(article-[a-z0-9-]+\.html)"', sub_map, src)
    # the fallback for an article that has no generated page yet
    if '"article.html?id="' in out:
        out = out.replace('"article.html?id="', '"/article?id="')
        n += 1
    return out, n


def main():
    dry = "--dry" in sys.argv
    total = 0
    files = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fn in filenames:
            if not fn.endswith(".html"):
                continue
            path = os.path.join(dirpath, fn)
            out, n = rewrite_html(path)
            if n:
                files += 1
                total += n
                if not dry:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(out)
    app = os.path.join(ROOT, "app.js")
    if os.path.exists(app):
        out, n = rewrite_appjs(app)
        if n:
            total += n
            files += 1
            if not dry:
                with open(app, "w", encoding="utf-8") as f:
                    f.write(out)
    print("%s: %d link(s) in %d file(s)" % ("would rewrite" if dry else "rewrote", total, files))
    return 0


if __name__ == "__main__":
    sys.exit(main())
