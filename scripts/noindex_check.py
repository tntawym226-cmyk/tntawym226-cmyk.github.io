#!/usr/bin/env python3
"""Prove the book chapters are open to the index on the live site.

The chapters were noindexed for six hours on 2026-12-26 by one rule in _headers,
and taken back out the same night: the site's largest body of text belongs in
the index unless its owner says otherwise. The rule is gone, and this is the
check that keeps it gone. A header is invisible in the repo, so without this a
stray X-Robots-Tag could take 2,343 pages out of Google and nothing would say so.

    python3 scripts/noindex_check.py

Fails when a chapter page sends noindex, or when a book page or the shelf does.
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
    if "noindex" in chapter:
        bad.append("a chapter page is noindex again (X-Robots-Tag: %r) - "
                   "2,343 pages would leave the index" % chapter)
    if "noindex" in book:
        bad.append("a book page is noindex (%r) - the rule matches too much" % book)
    if "noindex" in shelf:
        bad.append("the shelf is noindex (%r) - the rule matches too much" % shelf)
    for b in bad:
        print("NOINDEX CHECK FAILED: " + b)
    if bad:
        return 1
    print("noindex check ok: chapters indexable, book pages and shelf clean")
    return 0


if __name__ == "__main__":
    sys.exit(main())
