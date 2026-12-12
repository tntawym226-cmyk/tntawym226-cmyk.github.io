#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""TANTAWE icons: one mark, exported.

The mark lives in exactly one file, brand/tantawe-t.svg. This script only
exports it. Nothing here draws or edits the shape, so the icons cannot drift
from the mark.

Writes:
  favicon.svg            a byte copy of brand/tantawe-t.svg
  favicon-16.png         the mark on transparent, for the tab
  favicon-32.png         the mark on transparent, for the tab
  apple-touch-icon.png   180x180 on the site ground (iOS wants an opaque tile)
  icon-192.png           192x192 on the site ground
  icon-512.png           512x512 on the site ground
  icon-maskable-512.png  512x512 on the site ground, mark inside the safe circle
  site.webmanifest       points at the four above

Run from the repo root:  python3 scripts/make-icons.py
Needs google-chrome (headless, to rasterise the SVG once) and Pillow.
"""
import io
import json
import os
import re
import shutil
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "brand", "tantawe-t.svg")
GROUND = "#0A0A0B"
MASTER = 1024


def rasterise_master():
    """Render the SVG once, big, on transparent, then everything scales from it."""
    svg = io.open(SRC, encoding="utf-8").read()
    inner = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1)
    page = (
        '<!doctype html><meta charset="utf-8">'
        '<style>html,body{margin:0;padding:0;background:transparent}'
        'svg{display:block;width:%dpx;height:%dpx}</style>'
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" '
        'width="%d" height="%d">%s</svg>' % (MASTER, MASTER, MASTER, MASTER, inner)
    )
    tmp = tempfile.mkdtemp()
    page_path = os.path.join(tmp, "icon.html")
    out_path = os.path.join(tmp, "master.png")
    io.open(page_path, "w", encoding="utf-8").write(page)
    subprocess.run(
        ["google-chrome", "--headless=new", "--hide-scrollbars",
         "--default-background-color=00000000",
         "--window-size=%d,%d" % (MASTER, MASTER),
         "--screenshot=" + out_path, "file://" + page_path],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    im = Image.open(out_path).convert("RGBA")
    box = im.getbbox()
    if not box:
        raise SystemExit("the mark rendered empty: check brand/tantawe-t.svg")
    return im.crop(box)


def on_transparent(master, size, fill=0.94):
    w = max(1, int(round(size * fill)))
    h = max(1, int(round(w * master.size[1] / master.size[0])))
    art = master.resize((w, h), Image.LANCZOS)
    tile = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    tile.paste(art, ((size - w) // 2, (size - h) // 2), art)
    return tile


def on_ground(master, size, fill):
    w = max(1, int(round(size * fill)))
    h = max(1, int(round(w * master.size[1] / master.size[0])))
    art = master.resize((w, h), Image.LANCZOS)
    tile = Image.new("RGB", (size, size), GROUND)
    tile.paste(art, ((size - w) // 2, (size - h) // 2), art)
    return tile


def main():
    master = rasterise_master()
    shutil.copyfile(SRC, os.path.join(ROOT, "favicon.svg"))

    on_transparent(master, 16, 0.94).save(os.path.join(ROOT, "favicon-16.png"))
    on_transparent(master, 32, 0.94).save(os.path.join(ROOT, "favicon-32.png"))
    on_ground(master, 180, 0.78).save(os.path.join(ROOT, "apple-touch-icon.png"))
    on_ground(master, 192, 0.82).save(os.path.join(ROOT, "icon-192.png"))
    on_ground(master, 512, 0.82).save(os.path.join(ROOT, "icon-512.png"))
    on_ground(master, 512, 0.58).save(os.path.join(ROOT, "icon-maskable-512.png"))

    manifest = {
        "name": "TANTAWE — محمد طنطاوي",
        "short_name": "TANTAWE",
        "description": "محمد طنطاوي — ببني برامج بالعربي وبعمل فيديوهات.",
        "lang": "ar",
        "dir": "rtl",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "background_color": GROUND,
        "theme_color": GROUND,
        "icons": [
            {"src": "favicon-32.png", "sizes": "32x32", "type": "image/png", "purpose": "any"},
            {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    io.open(os.path.join(ROOT, "site.webmanifest"), "w", encoding="utf-8").write(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    )

    for name in ("favicon-16.png", "favicon-32.png", "apple-touch-icon.png",
                 "icon-192.png", "icon-512.png", "icon-maskable-512.png"):
        p = os.path.join(ROOT, name)
        print("%-24s %s" % (name, Image.open(p).size))


if __name__ == "__main__":
    main()
