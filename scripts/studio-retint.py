"""Give each game its own colour world inside the game, not only on the cover.

    python3 scripts/studio-retint.py [--dry]

Eight games shipped on the same gold-on-black template. This maps that
template onto the palette in data/studio.json: the background, the gold, its
light tint and its dark shade become the game's own bg, accent, light and
shade. Only the chrome (CSS + the few JS colour constants used for frames and
text) changes; the artwork a game draws keeps its own colours.
"""
import colorsys
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE_GAMES = ["quiz", "candy", "defense", "factory", "mahafza", "makalee", "tuktuk", "word"]

OLD = {
    "bg": ["#0A0A0B", "#0B1016", "#0B1017", "#0A0A0C"],
    "gold": ["#E3A857"],
    "light": ["#FFE0AE", "#FFD9A0"],
    "dark": ["#A9711F", "#8A5520", "#8C6A32"],
}


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#%02X%02X%02X" % tuple(max(0, min(255, int(round(c)))) for c in rgb)


def mix(a, b, t):
    ra, rb = hex_to_rgb(a), hex_to_rgb(b)
    return rgb_to_hex(tuple(ra[i] + (rb[i] - ra[i]) * t for i in range(3)))


def lighten(h, t=0.62):
    return mix(h, "#FFFFFF", t)


def darken(h, t=0.34):
    return mix(h, "#000000", t)


def swap(text, mapping):
    for old, new in mapping.items():
        text = re.sub(re.escape(old), new, text, flags=re.I)
    return text


def main():
    dry = "--dry" in sys.argv
    studio = json.load(open(os.path.join(ROOT, "data", "studio.json"), encoding="utf-8"))["games"]
    by_id = {g["id"]: g for g in studio}
    for gid in TEMPLATE_GAMES:
        g = by_id[gid]
        p = g["palette"]
        mapping = {}
        for old in OLD["bg"]:
            mapping[old] = p["bg"]
        for old in OLD["gold"]:
            mapping[old] = p["accent"]
        for old in OLD["light"]:
            mapping[old] = lighten(p["accent"], 0.66)
        for old in OLD["dark"]:
            mapping[old] = darken(p["accent"], 0.36)
        d = os.path.join(ROOT, g["dir"])
        changed = []
        for name in sorted(os.listdir(d)):
            if not (name.endswith(".css") or name.endswith(".js") or name.endswith(".html")):
                continue
            if name == "brand.js":
                continue
            path = os.path.join(d, name)
            s = open(path, encoding="utf-8").read()
            t = swap(s, mapping)
            if t != s:
                changed.append(name)
                if not dry:
                    open(path, "w", encoding="utf-8").write(t)
        print("%-9s %-14s %s" % (gid, p["accent"], " ".join(changed)))


if __name__ == "__main__":
    main()
