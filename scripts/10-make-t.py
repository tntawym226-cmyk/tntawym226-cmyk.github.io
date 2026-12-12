#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""TANTAWE mark: the letter T, drawn.

One geometry, one source of truth. Writes:
  brand/tantawe-t.svg     the mark, blue on transparent (source of truth)
  favicon.svg             same mark, for the browser tab
  favicon-16.png          blue on transparent
  favicon-32.png          blue on transparent
  apple-touch-icon.png    180x180, dark ground (iOS wants an opaque tile)
  icon-192.png            192x192, dark ground
  icon-512.png            512x512, dark ground
  icon-maskable-512.png   512x512, dark ground, mark inside the 80% safe circle

The T is 340 wide and 290 tall, crossbar 88 thick, stem 92 wide, outer
corners rounded 20 at the top and 10 at the foot. Nothing else.
Run from the repo root:  python3 scripts/make-t.py
"""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLUE = "#4d9bff"
GROUND = "#050b14"

# --- the one path --------------------------------------------------------- #
T_PATH = (
    "M 106 111 H 406 A 20 20 0 0 1 426 131 V 199 H 302 V 391 "
    "A 10 10 0 0 1 292 401 H 220 A 10 10 0 0 1 210 391 V 199 H 86 V 131 "
    "A 20 20 0 0 1 106 111 Z"
)


def svg(path=T_PATH, color=BLUE, ground=None, scale=1.0):
    body = ('<g transform="translate(256,256) scale(%.4f) translate(-256,-256)">'
            '<path fill="%s" d="%s"/></g>' % (scale, color, path))
    bg = ''
    if ground:
        bg = '<rect width="512" height="512" fill="%s"/>' % ground
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" '
            'width="512" height="512">%s%s</svg>\n' % (bg, body))


def write(name, text):
    p = os.path.join(ROOT, name)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", name, len(text), "bytes")


def png(name, text, size, bg):
    tmp = "/tmp/_t.svg"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    out = os.path.join(ROOT, name)
    subprocess.run(["magick", "-background", bg, "-density", "600", tmp,
                    "-resize", "%dx%d" % (size, size), "-gravity", "center",
                    "-extent", "%dx%d" % (size, size), out], check=True)
    subprocess.run(["pngquant", "--force", "--quality", "70-98", "--speed", "1",
                    "--output", out, out], check=False)
    print("wrote", name, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    # the mark itself
    write("brand/tantawe-t.svg", svg())
    write("favicon.svg", svg())

    # tab icons: blue on transparent, so they sit on the browser's own chrome
    png("favicon-16.png", svg(), 16, "none")
    png("favicon-32.png", svg(), 32, "none")

    # app icons: the site's dark ground, mark a little smaller than the frame
    png("apple-touch-icon.png", svg(ground=GROUND, scale=0.62), 180, GROUND)
    png("icon-192.png", svg(ground=GROUND, scale=0.62), 192, GROUND)
    png("icon-512.png", svg(ground=GROUND, scale=0.62), 512, GROUND)
    png("icon-maskable-512.png", svg(ground=GROUND, scale=0.46), 512, GROUND)
