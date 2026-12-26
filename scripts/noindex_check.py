#!/usr/bin/env python3
"""Prove the book chapters still say noindex on the live site.

The rule lives in _headers, not in the pages: Cloudflare answers a chapter page
with an X-Robots-Tag header, so no HTML changes. That is cheap, and it is also
invisible - if the rule is dropped, or a placeholder stops matching, nothing in
the repo shows it. This is the check that notices.

    python3 scripts/noindex_check.py

Fails when a chapter page stops sending noindex, or when a book page or the
shelf starts sending it (which would take the 25 book pages out of the index
along with the chapters).
"""
import sys
import urllib.request

SITE = "https://tantawe.pages.dev"
CHAPTER = SITE + "/books/tawq-al-hamama/02-%D8%AA%D9%82%D8%B3%D9%8A%D9%85-%D8%A7%D9%84%D8%B1%D8%B3%D8%A7%D9%84%D8%A9/"
BOOK = SITE + "/books/tawq-al-hamama/"
SHELF = SITE + "/books/"


UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


def robots(url):
    # Cloudflare answers a bare Python user agent with 403, so ask as a browser.
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return (r.headers.get("X-Robots-Tag") or "").strip().lower()


def main():
    bad = []
    try:
        chapter = robots(CHAPTER)
        book = robots(BOOK)
        shelf = robots(SHELF)
    except Exception as exc:
        print("NOINDEX CHECK FAILED: could not reach the site (%s)" % exc)
        return 1
    if "noindex" not in chapter:
        bad.append("a chapter page is not noindex (X-Robots-Tag: %r)" % chapter)
    if "noindex" in book:
        bad.append("a book page is noindex (%r) - the rule matches too much" % book)
    if "noindex" in shelf:
        bad.append("the shelf is noindex (%r) - the rule matches too much" % shelf)
    for b in bad:
        print("NOINDEX CHECK FAILED: " + b)
    if bad:
        return 1
    print("noindex check ok: chapters noindex, book pages and shelf clean")
    return 0


if __name__ == "__main__":
    sys.exit(main())
