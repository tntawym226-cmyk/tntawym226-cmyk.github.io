#!/usr/bin/env python3
"""Compare two screenshots of the same page and answer what the markup cannot.

Every guard on this site reads files: page_guard counts identifiers, head_guard
counts markers, noindex_check reads headers. All of them passed on 2026-12-26
while the article progress bar was invisible - it existed, had CSS and JS, and
was painted in the same colour in the same 3px as the header's own accent line.
Nothing that reads HTML could have seen that. This reads pixels.

Give it the page at two scroll positions and it asks:

  * tab bar: does the band at the bottom change between the two shots? If it
    does, page text is showing through the bar - the bar must be opaque.
  * --article: does the 3px band under the header change? If it does not, the
    progress hairline is not visible to the reader.

    python3 visual_check.py top.png scrolled.png
    python3 visual_check.py --article top.png scrolled.png

Exit 1 when a check fails. Needs Pillow only.
"""
import sys

from PIL import Image

W = 390
TABBAR_BAND = (788, 838)      # the bar's own face at a 844px viewport
HAIRLINE_BAND = (57, 60)      # just under the 56px header


def diff_band(a, b, y0, y1):
    total, n = 0, 0
    for y in range(y0, y1, 2):
        for x in range(6, W - 6, 6):
            pa, pb = a.getpixel((x, y)), b.getpixel((x, y))
            total += sum(abs(i - j) for i, j in zip(pa, pb))
            n += 1
    return total / max(1, n)


def main(argv):
    args = argv[1:]
    article = "--article" in args
    files = [a for a in args if not a.startswith("--")]
    if len(files) != 2:
        print(__doc__)
        return 2
    a = Image.open(files[0]).convert("RGB")
    b = Image.open(files[1]).convert("RGB")
    if a.size[0] != W:
        print("note: expected a %dpx-wide shot, got %dx%d" % (W, a.size[0], a.size[1]))
    bleed = diff_band(a, b, *TABBAR_BAND)
    hair = diff_band(a, b, *HAIRLINE_BAND)
    bad = []
    if bleed > 2:
        bad.append("page text shows through the tab bar (band changed by %.1f)" % bleed)
    if article and hair < 2:
        bad.append("the progress hairline did not move between the two shots (%.1f)" % hair)
    for x in bad:
        print("VISUAL FAIL: " + x)
    if bad:
        return 1
    print("visual ok: tab bar clean (%.1f)%s" % (bleed, (", hairline moved (%.1f)" % hair) if article else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
