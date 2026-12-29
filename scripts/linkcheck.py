"""Link check for tantawe.pages.dev.

Every internal link on every page, checked for two things:
  1. it answers 200 (following Cloudflare's .html -> clean-URL redirects), and
  2. the page it lands on is the page it says it is, not the site's 404 page
     served with a 200. A 404 template that answers 200 is the failure mode
     that hides from a status-code-only check.

Pages come from the sitemap, plus the site's own 404 so its links are checked
too. Links are read from the served HTML, which is where the nav, the footer
and the cards live; the article and tool lists are rendered by app.js from
data/*.json, so those files are read as well and their links checked.

  python3 scripts/linkcheck.py            # check the live site
  python3 scripts/linkcheck.py --local    # check the built tree before a push

Exit code 1 when anything is broken, so it can gate a publish.
"""
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://tantawe.pages.dev"
UA = {"User-Agent": "Mozilla/5.0 (compatible; TANTAWE link check)"}


class Redirect308(urllib.request.HTTPRedirectHandler):
    """Cloudflare answers .html with a 308 to the clean URL. Python 3.10's
    redirect handler only knows 301/302/303/307, so without this every clean-URL
    redirect reads as an error instead of the 200 behind it."""

    http_error_308 = urllib.request.HTTPRedirectHandler.http_error_302

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # 308 means "same request, new URL": treat it as a 301 so urllib keeps
        # the method and body rules it already applies to a permanent redirect.
        return super().redirect_request(req, fp, 301, msg, headers, newurl)


OPENER = urllib.request.build_opener(Redirect308)
# The 404 page's own words. A 200 that carries them is a soft 404.
NOT_FOUND_MARKERS = ("مش لاقي الصفحة", "الصفحة غير موجودة", "Page not found")
SKIP_PREFIX = ("mailto:", "tel:", "javascript:", "data:", "sms:", "whatsapp:")
# Hosts the site links to on purpose and that answer on their own.
EXTERNAL_OK = ("tntawym226-cmyk.github.io", "github.com", "static.cloudflareinsights.com")


def bust(url):
    """A unique query so the edge cache cannot answer for the deployment.

    Cloudflare keeps serving a cached page after the file behind it is gone: a
    path can answer 200 with cf-cache-status: HIT and age in the days while the
    same URL with a fresh query is a 404. Checking without this would call a
    removed page healthy."""
    if any(url.startswith(p) for p in SKIP_PREFIX) or not url.startswith(SITE):
        return url
    sep = "&" if "?" in url else "?"
    return url + sep + "lc=" + str(int(time.time() * 1000))


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with OPENER.open(req, timeout=timeout) as r:
        return r.status, r.read().decode("utf-8", "replace")


def sitemap_pages():
    _, xml = get(SITE + "/sitemap.xml")
    return [u for u in re.findall(r"<loc>([^<]+)</loc>", xml)]


def hrefs(html, base):
    out = []
    # Script and style bodies are not markup the visitor can click: the salary
    # tool builds its source links with '<a href="' + url + '"' inside a
    # <script>, and reading that as a link reported two dead ends that no
    # browser ever offers. Strip those blocks first, and keep <noscript>:
    # whatever it holds is markup the page really renders.
    html = re.sub(r'<(script|style)\b[^>]*>.*?</\1\s*>', '', html, flags=re.I | re.S)
    for m in re.finditer(r'<a\b[^>]*?href="([^"]+)"', html, re.I):
        out.append(urllib.parse.urljoin(base, m.group(1)))
    for m in re.finditer(r'<link\b[^>]*?href="([^"]+)"', html, re.I):
        # stylesheets and icons are fetched by the browser too, but a missing one
        # is a rendering bug rather than a dead end for the visitor; still checked
        out.append(urllib.parse.urljoin(base, m.group(1)))
    return out


def data_links():
    """Links that app.js renders from data/*.json."""
    out = []
    for name, key in (("articles.json", "articles"), ("games.json", "games"), ("software.json", "software")):
        path = os.path.join(ROOT, "data", name)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            items = json.load(f).get(key) or []
        for it in items:
            if isinstance(it, dict) and it.get("url"):
                out.append(urllib.parse.urljoin(SITE + "/", it["url"]))
    return out


def local_pages():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        # scripts/ holds the page templates, not pages: about-template.html and
        # article-template.html are sources the build fills in, so a link inside
        # one of them is not a link a visitor can follow.
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules", "tmp", "https:",
                                                        "build", "excel", "tantawe-erp", "scripts")]
        for fn in filenames:
            if fn.endswith(".html"):
                rel = os.path.relpath(os.path.join(dirpath, fn), ROOT).replace(os.sep, "/")
                out.append(SITE + "/" + (rel[:-5] if rel.endswith("index.html") and rel != "index.html" else rel))
    return out


def local_target(url):
    """The file a URL would be served from, for the pre-push check."""
    p = urllib.parse.urlparse(url).path
    if p in ("", "/"):
        return os.path.join(ROOT, "index.html")
    rel = p.lstrip("/").rstrip("/")
    for cand in (rel, rel + ".html", os.path.join(rel, "index.html")):
        full = os.path.join(ROOT, cand)
        if os.path.isfile(full):
            return full
    return None


def main():
    local = "--local" in sys.argv
    if local:
        pages = local_pages()
    else:
        pages = sitemap_pages() + [SITE + "/definitely-missing-page-xyz"]

    seen = {}
    rows = []
    page_errors = []

    def collect(page):
        try:
            if local:
                path = local_target(page)
                if not path:
                    return page, []
                with open(path, encoding="utf-8") as f:
                    html = f.read()
            else:
                _, html = get(page)
        except Exception as e:
            page_errors.append((page, str(e)[:60]))
            return page, []
        found = []
        for u in hrefs(html, page):
            if u.startswith(SKIP_PREFIX):
                continue
            u = u.split("#")[0]
            if not u.startswith(SITE):
                if any(h in u for h in EXTERNAL_OK):
                    continue
                continue
            found.append(u)
        return page, found

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        for page, found in ex.map(collect, pages):
            for u in found:
                seen.setdefault(u, []).append(page)
    for u in data_links():
        if local and not u.startswith(SITE):
            continue
        seen.setdefault(u, []).append("data/*.json")

    def check(url):
        if local:
            path = local_target(url)
            if not path:
                return url, "MISSING", "no file for this path"
            with open(path, encoding="utf-8", errors="replace") as f:
                body = f.read()
            # the 404 page is supposed to carry its own words
            if not urllib.parse.urlparse(url).path.startswith("/404"):
                for m in NOT_FOUND_MARKERS:
                    if m in body:
                        return url, "SOFT404", m
            return url, "200", ""
        try:
            status, body = get(bust(url))
        except urllib.error.HTTPError as e:
            return url, str(e.code), "http error"
        except Exception as e:
            return url, "ERR", str(e)[:60]
        if not urllib.parse.urlparse(url).path.startswith("/404"):
            for m in NOT_FOUND_MARKERS:
                if m in body:
                    return url, "SOFT404", m
        return url, str(status), ""

    all_rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        for url, status, note in ex.map(check, sorted(seen)):
            all_rows.append((url, status, note, seen[url][0]))
            if status != "200":
                rows.append((url, status, note, seen[url][0]))

    if "--csv" in sys.argv:
        path = sys.argv[sys.argv.index("--csv") + 1]
        with open(path, "w", encoding="utf-8") as f:
            f.write("page,status,note,url\n")
            for url, status, note, page in all_rows:
                f.write('"%s","%s","%s","%s"\n' % (page, status, note, url))
        print("wrote %s (%d rows)" % (path, len(all_rows)))

    print("pages checked: %d" % len(pages))
    for page, err in page_errors:
        print("page failed to load: %s (%s)" % (page, err))
    print("internal links checked: %d" % len(seen))
    if not rows and not page_errors:
        print("result: every internal link answers 200 and lands on a real page")
        return 0
    print("broken: %d" % len(rows))
    print("%-64s %-8s %-10s %s" % ("URL", "STATUS", "NOTE", "FOUND ON"))
    for url, status, note, page in rows:
        print("%-64s %-8s %-10s %s" % (url[:64], status, note[:10], page))
    return 1


if __name__ == "__main__":
    sys.exit(main())
