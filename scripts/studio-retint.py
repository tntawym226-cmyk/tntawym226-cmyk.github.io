#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Games palette: give every game its own colour world, from data/studio.json.

Each game's styles.css shipped with one shared gold palette (--gold, --gold-light,
--gold-deep, --bg, --ink). This rewrites those tokens, plus any literal use of the
same hexes in the game's css/js/html, to that game's palette in data/studio.json.

Idempotent: run it as often as you like. build.py calls it, so a rebuild cannot
lose the colours again.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

GOLD = {
    "#E3A857": "accent",
    "#FFE0AE": "accent_light",
    "#A9711F": "accent_deep",
    "#0A0A0B": "bg",
    "#F4F1EA": "ink",
    "#CFCBC2": "ink_soft",
    "#948F86": "muted",
    # the felt/brass family (طرنيب) and the ivory ink that came with it
    "#C9A227": "accent",
    "#F2DA9B": "accent_light",
    "#8A6B14": "accent_deep",
    "#0B3B33": "bg",
    "#06231E": "bg",
    "#12564A": "bg2",
    "#F6F1E4": "ink",
}


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#%02X%02X%02X" % tuple(max(0, min(255, int(round(v)))) for v in rgb)


def mix(a, b, t):
    """t=0 -> a, t=1 -> b"""
    ra, rb = hex_to_rgb(a), hex_to_rgb(b)
    return rgb_to_hex(tuple(ra[i] + (rb[i] - ra[i]) * t for i in range(3)))


def palette_for(p):
    acc = p.get("accent", "#E3A857")
    bg = p.get("bg", "#0A0A0B")
    ink = p.get("ink", "#F4F1EA")
    return {
        "accent": acc,
        "accent_light": mix(acc, "#FFFFFF", 0.55),
        "accent_deep": mix(acc, "#000000", 0.38),
        "bg": bg,
        "ink": ink,
        "ink_soft": mix(ink, bg, 0.28),
        # A palette can pin muted itself, for a game whose ink is dark (the runner
        # title and HUD sit on a cream panel): mixing a dark ink with a dark bg
        # would make every secondary line vanish.
        "muted": p.get("muted") or mix(ink, bg, 0.55),
        "bg2": p.get("bg2", mix(bg, ink, 0.08)),
    }


def retint_game(game):
    gid = game["id"]
    d = os.path.join(ROOT, game["dir"].replace("games/", "games/"))
    if not os.path.isdir(d):
        return None
    cols = palette_for(game.get("palette", {}))
    changed = []
    for name in os.listdir(d):
        if not name.endswith((".css", ".js", ".html")):
            continue
        path = os.path.join(d, name)
        with open(path, encoding="utf-8") as f:
            src = f.read()
        out = src
        # token definitions and uses
        for token, key in (("--gold", "accent"), ("--gold-light", "accent_light"),
                           ("--gold-deep", "accent_deep"), ("--bg", "bg"),
                           ("--ink", "ink"), ("--ink-soft", "ink_soft"), ("--muted", "muted"),
                           ("--brass", "accent"), ("--brass-light", "accent_light"),
                           ("--brass-dark", "accent_deep"), ("--felt", "bg"),
                           ("--felt-deep", "bg"), ("--felt-light", "bg2"), ("--ivory", "ink")):
            out = re.sub(re.escape(token) + r"\s*:\s*#[0-9A-Fa-f]{6}", "%s: %s" % (token, cols[key]), out)
        # literal hexes anywhere in the file
        for hexv, key in GOLD.items():
            out = re.sub(hexv, cols[key], out, flags=re.IGNORECASE)
        # rgba() forms of the same colours (borders, washes, shadows)
        for hexv, key in GOLD.items():
            r0, g0, b0 = hex_to_rgb(hexv)
            nr, ng, nb = hex_to_rgb(cols[key])
            pat = r"rgba\(\s*%d\s*,\s*%d\s*,\s*%d\s*," % (r0, g0, b0)
            out = re.sub(pat, "rgba(%d, %d, %d," % (nr, ng, nb), out)
        if out != src:
            with open(path, "w", encoding="utf-8") as f:
                f.write(out)
            changed.append(name)
    return changed


def main():
    with open(os.path.join(ROOT, "data", "studio.json"), encoding="utf-8") as f:
        studio = json.load(f)
    games = studio.get("games", studio)
    total = 0
    for g in games:
        if g.get("external"):
            continue
        changed = retint_game(g)
        if changed:
            total += 1
            print("%-9s %s" % (g["id"], ", ".join(changed)))
    print("palettes applied to %d games" % total)


if __name__ == "__main__":
    main()
