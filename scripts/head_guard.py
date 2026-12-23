#!/usr/bin/env python3
"""Keep the shared head block on every page, and fail the build when one drifts.

The block that every page carries (JSON-LD, canonical, og:image, share.css,
share.js, Cloudflare analytics) used to live only in each file by hand, so a
patch generated from an older base could delete it and nobody noticed until
the live page was checked. This script owns the mechanical half of it:

  --check   report every page missing a required marker, exit 1 if any
  --fix     insert the runtime half (share.css link, share.js script, the
            Cloudflare analytics snippet) wherever it is missing, then re-check

Page-specific data (JSON-LD, canonical, og:image) is never invented here: a
page missing those is a page whose author has to fill them in, so it fails.
"""
import argparse
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ANALYTICS = (
    '<!-- Cloudflare Web Analytics --><script>window.addEventListener(\'load\',function()'
    '{var s=document.createElement(\'script\');s.type=\'module\';'
    's.src=\'https://static.cloudflareinsights.com/beacon.min.js\';'
    's.setAttribute(\'data-cf-beacon\',\'{"token": "f78a8e7176c4497d8364e80ecf978dc9"}\');'
    'document.head.appendChild(s);});</script><!-- End Cloudflare Web Analytics -->'
)

MARKERS = {
    "jsonld": "application/ld+json",
    "canonical": 'rel="canonical"',
    "og": 'property="og:image"',
    "sharecss": "share.css",
    "sharejs": "share.js",
    "analytics": "cloudflareinsights",
}

# 404.html is a bare error page: no canonical, no social card, no JSON-LD.
EXEMPT = {"404.html"}


def pages():
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, "*.html"))):
        out.append((os.path.relpath(path, ROOT), "root"))
    for path in sorted(glob.glob(os.path.join(ROOT, "games", "*", "index.html"))):
        out.append((os.path.relpath(path, ROOT), "game"))
    # The English article pages are real pages with their own addresses, so they
    # are held to the same head block as the Arabic ones: a missing canonical on
    # one of them is exactly the mistake this guard exists to catch.
    for path in sorted(glob.glob(os.path.join(ROOT, "en", "*.html"))):
        out.append((os.path.relpath(path, ROOT), "root"))
    return out


def required(kind, rel):
    if rel in EXEMPT:
        return ["analytics"]
    if kind == "game":
        return ["jsonld", "canonical", "og", "sharecss", "sharejs", "analytics"]
    return ["jsonld", "canonical", "og", "analytics"]


def missing(rel, kind, text):
    return [m for m in required(kind, rel) if MARKERS[m] not in text]


def fix(rel, text, kind):
    """Insert only what is mechanical. Returns (text, changed-names)."""
    if rel in EXEMPT:
        changed = []
    else:
        changed = []
    if kind != "game" or rel in EXEMPT:
        pass
    depth = rel.count("/")  # games/<slug>/index.html -> 2
    share_css = "../" * (depth - 1) + "share.css?v=3"
    share_js = "../" * (depth - 1) + "share.js?v=13"

    if kind == "game" and "share.css" not in text:
        # sit right after the page's own stylesheet, before </head>
        links = list(re.finditer(r'([ \t]*)<link rel="stylesheet"[^>]*>\n', text))
        if links:
            indent = links[-1].group(1)
            at = links[-1].end()
            text = text[:at] + indent + '<link rel="stylesheet" href="%s">\n' % share_css + text[at:]
        else:
            at = text.index("</head>")
            text = text[:at] + '  <link rel="stylesheet" href="%s">\n' % share_css + text[at:]
        changed.append("sharecss")

    if "cloudflareinsights" not in text:
        at = text.index("</body>")
        text = text[:at] + ANALYTICS + "\n" + text[at:]
        changed.append("analytics")

    if kind == "game" and "share.js" not in text:
        at = text.index("</body>")
        text = text[:at] + '<script src="%s" defer></script>\n' % share_js + text[at:]
        changed.append("sharejs")

    return text, changed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="report only (default)")
    ap.add_argument("--fix", action="store_true", help="insert the mechanical parts")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    bad = []
    fixed = []
    for rel, kind in pages():
        path = os.path.join(ROOT, rel)
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
        if args.fix:
            new, changed = fix(rel, text, kind)
            if changed:
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(new)
                text = new
                fixed.append((rel, changed))
        gaps = missing(rel, kind, text)
        if gaps:
            bad.append((rel, gaps))

    for rel, changed in fixed:
        print("fixed  %-46s %s" % (rel, ",".join(changed)))
    for rel, gaps in bad:
        print("MISSING %-45s %s" % (rel, ",".join(gaps)))

    total = len(pages())
    if bad:
        print("\n%d of %d pages are missing a required marker" % (len(bad), total))
        return 1
    if not args.quiet:
        print("head block complete on all %d pages" % total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
