#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Prove sitemap.xml is whole, and that it lists what the build meant to list.

The sitemap is written three times in one build - site-shell.py, build-books.py
and the percent-encoding pass in build.py - so it has three ways to end up half
written or with a section missing. On 2026-12-27 it sat at 315 entries for three
and a half hours while the commit that changed the switch said 3,242: the file
was well formed, complete, and missing every book chapter.

This is the check that fails a build instead of shipping that. It answers three
questions:

  1. Is the file well formed? It ends with </urlset>, every <url> carries a
     <loc>, and no URL is listed twice.
  2. Does it carry every book chapter the catalog says the tree has, when
     build-books.py says chapters belong in the index? Chapters are counted
     from sitemap.xml and sitemap-books.xml together: the books build writes
     the second file, and robots.txt announces both.
  3. Are the site's own front pages still there? A pass that overwrote the
     sitemap instead of extending it loses those first.

    python3 scripts/sitemap_check.py        # exit 1 and say what is missing

Exit code 0 means the sitemap is publishable.
"""
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITEMAP = os.path.join(ROOT, "sitemap.xml")
BOOKS_SITEMAP = os.path.join(ROOT, "sitemap-books.xml")
if len(sys.argv) > 1:          # check a copy: the live file, or another tree
    SITEMAP = os.path.abspath(sys.argv[1])


def read(path):
    return io.open(path, encoding="utf-8").read()


def chapters_in_catalog():
    """How many chapter pages the catalog says exist, without stat-ing 2,928 dirs."""
    try:
        books = json.loads(read(os.path.join(ROOT, "data", "books.json")))["books"]
    except (OSError, ValueError, KeyError):
        return None
    return sum(int(b.get("chapters") or 0) for b in books)


def chapters_indexed():
    """What build-books.py says should be true, read from the script itself."""
    try:
        src = read(os.path.join(ROOT, "scripts", "build-books.py"))
    except OSError:
        return None
    m = re.search(r"^INDEX_BOOK_CHAPTERS\s*=\s*(True|False)", src, re.M)
    return (m.group(1) == "True") if m else None


def main():
    if not os.path.exists(SITEMAP):
        print("SITEMAP CHECK FAILED: there is no sitemap.xml")
        return 1
    src = read(SITEMAP)
    bad = []

    if not src.rstrip().endswith("</urlset>"):
        bad.append("the file does not end with </urlset> - it was cut short")

    urls = re.findall(r"<url>(.*?)</url>", src, re.S)
    locs = re.findall(r"<loc>([^<]+)</loc>", src, re.S)
    if len(urls) != len(locs):
        bad.append("%d <url> entries but %d <loc> - an entry is missing its address"
                   % (len(urls), len(locs)))
    seen = set()
    dupes = [u for u in locs if u in seen or seen.add(u)]
    if dupes:
        bad.append("%d URL(s) listed more than once, first is %s" % (len(dupes), dupes[0]))

    # The chapters live in their own file since the split: sitemap.xml stays
    # near 60 URLs and build-books.py writes sitemap-books.xml, which robots.txt
    # announces next to the main one. A chapter counts as listed when either
    # file carries it, so this check follows the split instead of failing on it.
    listed = [u for u in locs if re.search(r"/books/[^/]+/[^/]+/?$", u)]
    if os.path.exists(BOOKS_SITEMAP):
        for u in re.findall(r"<loc>([^<]+)</loc>", read(BOOKS_SITEMAP), re.S):
            if re.search(r"/books/[^/]+/[^/]+/?$", u) and u not in listed:
                listed.append(u)
    expected = chapters_in_catalog()
    indexed = chapters_indexed()
    if indexed is True and expected is not None:
        if len(listed) < expected:
            bad.append("INDEX_BOOK_CHAPTERS is True and the catalog has %d chapters, "
                       "but the sitemap lists %d - %d missing"
                       % (expected, len(listed), expected - len(listed)))
    elif indexed is False and listed:
        bad.append("INDEX_BOOK_CHAPTERS is False but %d chapter URL(s) are in the sitemap"
                   % len(listed))

    # the site's own front pages. clean_links serves these without .html.
    for required in ("/tools", "/games", "/articles", "/tools-gratuity"):
        if not any(u.endswith(required) or u.endswith(required + "/") for u in locs):
            bad.append("%s is missing from the sitemap" % required)

    for b in bad:
        print("SITEMAP CHECK FAILED: " + b)
    if bad:
        return 1
    print("sitemap check ok: %d urls, %d chapters listed, %s in the catalog, "
          "chapters in index: %s" % (len(locs), len(listed), expected, indexed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
