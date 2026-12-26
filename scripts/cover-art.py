#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cover art: one composition per article, seeded by its id.

Designed, not noisy: one dominant mass, one structural family per category,
one hairline system rule, one accent mark. The seed only moves the mass, the
scale, the count and the hue a little, so a category stays a family while no
two articles repeat.
"""
import hashlib
import random

PAL = {
    "news":  ("#A8442A", "#7E2F1A", "#F2C4B2"),
    "sport": ("#1B6B62", "#12453F", "#B4DED7"),
    "world": ("#2A4570", "#1A2B48", "#B9CCEA"),
    "tools": ("#94520F", "#6C3B0A", "#F1CFA3"),
}

W, H = 300, 400


def _shift(hexc, deg):
    hexc = hexc.lstrip("#")
    r, g, b = (int(hexc[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    mx, mn = max(r, g, b), min(r, g, b)
    l = (mx + mn) / 2
    d = mx - mn
    s = 0 if d == 0 else d / (1 - abs(2 * l - 1))
    h = 0.0
    if d:
        if mx == r:
            h = ((g - b) / d) % 6
        elif mx == g:
            h = (b - r) / d + 2
        else:
            h = (r - g) / d + 4
    h = (h * 60 + deg) % 360
    c = (1 - abs(2 * l - 1)) * s
    x = c * (1 - abs((h / 60) % 2 - 1))
    m = l - c / 2
    r1, g1, b1 = [(c, x, 0), (x, c, 0), (0, c, x), (0, x, c), (x, 0, c), (c, 0, x)][int(h // 60) % 6]
    return "#%02X%02X%02X" % (round((r1 + m) * 255), round((g1 + m) * 255), round((b1 + m) * 255))



# One mark per section, drawn in the same 24-unit box as the site's icons so a
# cover and its card speak the same language. No text on a cover: the mark and
# the colour say the section, the title underneath says the story.
GLYPHS = {
    "news": ('<path d="M6 3.5h8L18 7v13.5H6z"/>'
             '<path d="M9.5 9h6M9.5 12.6h6M9.5 16.2h4"/>'),
    "sport": ('<circle cx="12" cy="12" r="8.4"/>'
              '<path d="M12 6.4l4.7 3.4-1.8 5.5H9.1L7.3 9.8z"/>'
              '<path d="M12 3.6v2.8M3.9 9.5l3.4 2.5M20.1 9.5l-3.4 2.5"/>'),
    "world": ('<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8"/>'
              '<ellipse cx="12" cy="12" rx="3.9" ry="8.4"/>'),
    "tools": ('<rect x="4.6" y="3" width="14.8" height="18" rx="2.8"/>'
              '<path d="M8.4 7.4h7.2"/>'
              '<path d="M8.7 12h2.1M13.2 12h2.1M8.7 16.2h2.1M13.2 16.2h2.1"/>'),
}


def _glyph(cat, cx, cy, size, ink):
    """The section mark, sized in the cover's own units, on a quiet disc."""
    k = size / 24.0
    tx, ty = cx - size / 2.0, cy - size / 2.0
    disc = ('<circle cx="{0:.1f}" cy="{1:.1f}" r="{2:.1f}" fill="#000" fill-opacity=".13"/>'
            '<circle cx="{0:.1f}" cy="{1:.1f}" r="{2:.1f}" fill="none" stroke="{3}" '
            'stroke-opacity=".34" stroke-width="1.2"/>'
            .format(cx, cy, size * 0.78, ink))
    mark = ('<g transform="translate({0:.1f},{1:.1f}) scale({2:.4f})" fill="none" stroke="{3}" '
            'stroke-opacity=".92" stroke-width="{4:.2f}" stroke-linecap="round" '
            'stroke-linejoin="round">{5}</g>'
            .format(tx, ty, k, ink, 1.45, GLYPHS[cat]))
    return disc + mark

def art(a):
    """The <svg> for one article. Deterministic: same id, same art."""
    cat = a.get("category") if a.get("category") in PAL else "news"
    a1, a2, ink = PAL[cat]
    seed = int(hashlib.sha1(str(a["id"]).encode("utf-8")).hexdigest()[:12], 16)
    rnd = random.Random(seed)
    uid = "%08x" % (seed & 0xFFFFFFFF)

    a1 = _shift(a1, rnd.uniform(-9, 9))
    a2 = _shift(a2, rnd.uniform(-9, 9))
    corner = rnd.choice(["tl", "tr", "bl", "br"])
    cx, cy = {"tl": (0, 0), "tr": (W, 0), "bl": (0, H), "br": (W, H)}[corner]
    scale = rnd.uniform(0.82, 1.22)
    n = rnd.randint(3, 5)
    soft = rnd.uniform(0.13, 0.21)
    crisp = rnd.uniform(0.55, 0.80)
    sw = 1.4

    g = []
    g.append(
        '<defs>'
        '<linearGradient id="g{uid}" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="{a1}"/><stop offset="1" stop-color="{a2}"/>'
        '</linearGradient>'
        '<linearGradient id="v{uid}" x1="0" y1="0" x2="0" y2="1">'
        '<stop offset="0" stop-color="#000" stop-opacity=".20"/>'
        '<stop offset=".34" stop-color="#000" stop-opacity="0"/>'
        '<stop offset=".74" stop-color="#000" stop-opacity="0"/>'
        '<stop offset="1" stop-color="#000" stop-opacity=".34"/>'
        '</linearGradient>'
        '</defs>'.format(uid=uid, a1=a1, a2=a2))
    g.append('<rect width="{0}" height="{1}" fill="url(#g{2})"/>'.format(W, H, uid))

    # 1. the dominant mass: a big disc pushed off the chosen corner
    r = (210 if cat in ("news", "world") else 250) * scale
    g.append('<circle cx="{0}" cy="{1}" r="{2:.1f}" fill="{3}" fill-opacity="{4:.3f}"/>'
             .format(cx, cy, r, ink, soft))

    # 2. the structural family
    if cat == "news":
        y0 = H - 54
        for i in range(n):
            w = (150 - i * 22) * scale
            x = 22 if corner in ("tl", "bl") else W - 22 - w
            y = y0 - i * 15
            g.append('<rect x="{0:.1f}" y="{1}" width="{2:.1f}" height="2" fill="{3}" fill-opacity="{4:.3f}"/>'
                     .format(x, y, w, ink, crisp))
    elif cat == "sport":
        for i in range(n + 3):
            rr = (30 + i * 18) * scale
            g.append('<circle cx="{0}" cy="{1}" r="{2:.1f}" fill="none" stroke="{3}" stroke-opacity="{4:.3f}" stroke-width="{5}"/>'
                     .format(cx, cy, rr, ink, crisp * (1 - i * 0.12), sw))
    elif cat == "world":
        step = 44 * scale
        for i in range(4):
            for j in range(4):
                x = 30 + i * step
                y = 44 + j * step
                solid = rnd.random() < 0.22
                g.append('<path d="M{0:.1f} {1} L{2:.1f} {3:.1f} L{0:.1f} {4} L{5:.1f} {3:.1f} Z" '
                         'fill="{6}" fill-opacity="{7:.3f}" stroke="{6}" stroke-opacity="{8:.3f}" stroke-width="1"/>'
                         .format(x, y - 13, x + 13, y, y + 13, x - 13, ink,
                                 crisp * 0.35 if solid else 0.0, crisp * 0.7))
    else:  # tools
        cell = 30 * scale
        for i in range(4):
            for j in range(3):
                x = 26 + i * (cell + 8)
                y = 236 + j * (cell + 8)
                filled = (i, j) == (n % 4, (n + 1) % 3)
                g.append('<rect x="{0:.1f}" y="{1:.1f}" width="{2:.1f}" height="{2:.1f}" rx="3" '
                         'fill="{3}" fill-opacity="{4:.3f}" stroke="{3}" stroke-opacity="{5:.3f}" stroke-width="1.2"/>'
                         .format(x, y, cell, ink, crisp if filled else 0.0, crisp * 0.55))

    # 1b. the section mark: the one thing that separates two covers at a glance
    g.append(_glyph(cat, W / 2.0, H * 0.40, 122, ink))

    # 2b. the shared system line: one hairline across the field
    g.append('<rect x="0" y="{0}" width="{1}" height="1" fill="{2}" fill-opacity="{3:.3f}"/>'
             .format(int(H * 0.62), W, ink, crisp * 0.45))

    # 3. one fixed mark in every cover: a corner bracket, bottom-left
    g.append('<rect x="22" y="{0}" width="1" height="16" fill="{1}" fill-opacity="{2:.3f}"/>'
             .format(H - 52, ink, crisp * 0.8))
    g.append('<rect x="22" y="{0}" width="16" height="1" fill="{1}" fill-opacity="{2:.3f}"/>'
             .format(H - 37, ink, crisp * 0.8))

    # 4. vignette so the chip and the footer always sit on a quiet field
    g.append('<rect width="{0}" height="{1}" fill="url(#v{2})"/>'.format(W, H, uid))

    return ('<svg class="cover-art" viewBox="0 0 {0} {1}" preserveAspectRatio="xMidYMid slice" '
            'aria-hidden="true" focusable="false">{2}</svg>'.format(W, H, "".join(g)))


def wide_art(a, W=1600, H=900):
    """The same article's art composed for a wide band (the article hero).

    Same seed, so the corner, the scale and the count match the card; only the
    frame changes, so the composition is laid out for 16:9 instead of being a
    crop of the portrait card."""
    cat = a.get("category") if a.get("category") in PAL else "news"
    a1, a2, ink = PAL[cat]
    seed = int(hashlib.sha1(str(a["id"]).encode("utf-8")).hexdigest()[:12], 16)
    rnd = random.Random(seed)
    uid = "w%08x" % (seed & 0xFFFFFFFF)

    a1 = _shift(a1, rnd.uniform(-9, 9))
    a2 = _shift(a2, rnd.uniform(-9, 9))
    corner = rnd.choice(["tl", "tr", "bl", "br"])
    cx, cy = {"tl": (0, 0), "tr": (W, 0), "bl": (0, H), "br": (W, H)}[corner]
    scale = rnd.uniform(0.82, 1.22)
    n = rnd.randint(3, 5)
    soft = rnd.uniform(0.13, 0.21)
    crisp = rnd.uniform(0.55, 0.80)

    g = []
    g.append(
        '<defs>'
        '<linearGradient id="g{uid}" x1="0" y1="0" x2="1" y2="0.6">'
        '<stop offset="0" stop-color="{a1}"/><stop offset="1" stop-color="{a2}"/>'
        '</linearGradient></defs>'.format(uid=uid, a1=a1, a2=a2))
    g.append('<rect width="{0}" height="{1}" fill="url(#g{2})"/>'.format(W, H, uid))

    r = H * (1.05 if cat in ("news", "world") else 1.25) * scale
    g.append('<circle cx="{0}" cy="{1}" r="{2:.1f}" fill="{3}" fill-opacity="{4:.3f}"/>'
             .format(cx, cy, r, ink, soft))

    if cat == "news":
        y0 = H - int(H * 0.16)
        for i in range(n):
            w = H * (0.95 - i * 0.15) * scale
            x = int(W * 0.06) if corner in ("tl", "bl") else W - int(W * 0.06) - w
            g.append('<rect x="{0:.1f}" y="{1}" width="{2:.1f}" height="2" fill="{3}" fill-opacity="{4:.3f}"/>'
                     .format(x, y0 - i * int(H * 0.052), w, ink, crisp))
    elif cat == "sport":
        for i in range(n + 3):
            rr = H * (0.10 + i * 0.058) * scale
            g.append('<circle cx="{0}" cy="{1}" r="{2:.1f}" fill="none" stroke="{3}" stroke-opacity="{4:.3f}" stroke-width="1.4"/>'
                     .format(cx, cy, rr, ink, crisp * (1 - i * 0.09)))
    elif cat == "world":
        step = H * 0.115 * scale
        cols = int(W / step) + 1
        rows = int(H / step) + 1
        for i in range(cols):
            for j in range(rows):
                x = int(W * 0.05) + i * step
                y = int(H * 0.08) + j * step
                if x > W - 20 or y > H - 20:
                    continue
                solid = rnd.random() < 0.22
                g.append('<path d="M{0:.1f} {1:.1f} L{2:.1f} {3:.1f} L{0:.1f} {4:.1f} L{5:.1f} {3:.1f} Z" '
                         'fill="{6}" fill-opacity="{7:.3f}" stroke="{6}" stroke-opacity="{8:.3f}" stroke-width="1"/>'
                         .format(x, y - 13, x + 13, y, y + 13, x - 13, ink,
                                 crisp * 0.35 if solid else 0.0, crisp * 0.7))
    else:
        cell = H * 0.10 * scale
        for i in range(4):
            for j in range(3):
                x = int(W * 0.06) + i * (cell + 10)
                y = int(H * 0.52) + j * (cell + 10)
                filled = (i, j) == (n % 4, (n + 1) % 3)
                g.append('<rect x="{0:.1f}" y="{1:.1f}" width="{2:.1f}" height="{2:.1f}" rx="3" '
                         'fill="{3}" fill-opacity="{4:.3f}" stroke="{3}" stroke-opacity="{5:.3f}" stroke-width="1.2"/>'
                         .format(x, y, cell, ink, crisp if filled else 0.0, crisp * 0.55))

    g.append(_glyph(cat, W / 2.0, H * 0.42, int(H * 0.30), ink))

    g.append('<rect x="0" y="{0}" width="{1}" height="1" fill="{2}" fill-opacity="{3:.3f}"/>'
             .format(int(H * 0.62), W, ink, crisp * 0.45))
    g.append('<rect x="{0}" y="{1}" width="1" height="22" fill="{2}" fill-opacity="{3:.3f}"/>'
             .format(int(W * 0.045), int(H * 0.78), ink, crisp * 0.8))
    g.append('<rect x="{0}" y="{1}" width="22" height="1" fill="{2}" fill-opacity="{3:.3f}"/>'
             .format(int(W * 0.045), int(H * 0.78) + 21, ink, crisp * 0.8))

    return ('<svg class="cover-art" viewBox="0 0 {0} {1}" preserveAspectRatio="xMidYMid slice" '
            'aria-hidden="true" focusable="false">{2}</svg>'.format(W, H, "".join(g)))
