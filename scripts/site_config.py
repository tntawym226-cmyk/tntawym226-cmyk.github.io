# -*- coding: utf-8 -*-
"""The one place the site's own address lives.

Every absolute URL the build writes - canonical, hreflang, og:url, og:image,
JSON-LD, the sitemap, the feeds, robots.txt, share cards - comes from SITE
here. A domain move is one value, not a search through the build:

    TANTAWE_SITE=https://example.com python3 scripts/build.py

The domain pass at the end of the build rewrites any file that still carries an
old host of this site, so nothing written before the move can keep pointing at
the old address.
"""
import os
import urllib.parse

DEFAULT_SITE = "https://tantawe.pages.dev"

# Hosts this site itself has been served from. The domain pass rewrites these
# to SITE in every generated file. The GitHub Pages mirror is deliberately NOT
# here: it also hosts apps that live outside this site (the Shebin Drive game),
# so rewriting it would break working external links.
LEGACY_SITES = (DEFAULT_SITE,)

# Hosts that may appear in data as a prefix for this site's own paths.
ALIAS_SITES = LEGACY_SITES + ("https://tntawym226-cmyk.github.io",)


def _clean(url):
    return (url or "").strip().rstrip("/")


SITE = _clean(os.environ.get("TANTAWE_SITE") or DEFAULT_SITE)
HOST = urllib.parse.urlsplit(SITE).netloc
IS_DEFAULT = SITE == DEFAULT_SITE


def url(path):
    """Absolute URL for a site path: url('/articles') -> https://host/articles."""
    if not path:
        return SITE
    if path.startswith("http://") or path.startswith("https://"):
        return path
    return SITE + ("" if path.startswith("/") else "/") + path


def rel(href):
    """Strip any host this site has used, leaving a site-relative path."""
    if not href:
        return href
    out = href
    for base in (SITE,) + ALIAS_SITES:
        if out.startswith(base):
            out = out[len(base):]
    return out or "/"
