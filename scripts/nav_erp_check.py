#!/usr/bin/env python3
"""The ERP stays out of the main menu until the user says it is ready.

On 2026-12-19 he said, in his own words: take it off the site now, and when its
development reaches its highest point we add it. It was put back into the rail
by mistake on 2026-12-26 and taken out again the same day. The page itself is
not hidden: /software links to it.

    python3 scripts/nav_erp_check.py

Fails when the rail grows an ERP item again, or when the page stops answering,
or when /software stops linking to it (which would make the page unreachable
rather than just unlisted).
"""
import re
import sys
import urllib.request

SITE = "https://tantawe.pages.dev"
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
NAV_ITEM = re.compile(r'class="nav-item[^"]*"\s+href="([^"]*)"')


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status, r.read().decode("utf-8", "ignore")


def main():
    bad = []
    try:
        _, home = get(SITE + "/")
        status_erp, _ = get(SITE + "/erp")
        _, software = get(SITE + "/software")
    except Exception as exc:
        print("ERP NAV CHECK FAILED: could not reach the site (%s)" % exc)
        return 1

    rail = NAV_ITEM.findall(home)
    if any(h.rstrip("/") in ("/erp", "/erp.html") for h in rail):
        bad.append("the rail lists the ERP again (%d items) - he asked for it to stay off" % len(rail))
    if status_erp != 200:
        bad.append("/erp answered %s - the page must stay reachable" % status_erp)
    if not re.search(r'href="[^"]*/erp/?[^"]*"', software):
        bad.append("/software no longer links to the ERP - the page would be unreachable")

    for b in bad:
        print("ERP NAV CHECK FAILED: " + b)
    if bad:
        return 1
    print("erp nav check ok: rail has %d items and no ERP, /erp answers 200, /software links it" % len(rail))
    return 0


if __name__ == "__main__":
    sys.exit(main())
