# -*- coding: utf-8 -*-
"""A share card per book: 1200x630, the cover standing in the middle of its own
colour, so a link to a book shows the book and not the site's generic picture.
Rendered by headless Chrome (Arabic shaping and the site's own fonts), then
compressed to a JPEG under 100 KB.

  python3 scripts/gen-book-og.py            # all books
  python3 scripts/gen-book-og.py <slug>...  # only these
"""
import json, os, subprocess, sys, tempfile
from PIL import Image
from site_config import HOST, SITE

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "og", "books")
CHROME = "/usr/bin/google-chrome"

def palette():
    src = open(os.path.join(ROOT, "scripts", "build-books.py"), encoding="utf-8").read()
    start = src.index("PALETTE = {"); end = src.index("}", start) + 1
    ns = {}; exec(src[start:end], ns)
    return ns["PALETTE"]

def card_html(book, pal):
    dark, light, _ = pal.get(book["category"], pal["adab"])
    cover = open(os.path.join(ROOT, "books", "covers", book["slug"] + ".svg"), encoding="utf-8").read()
    cover = cover.replace("<svg ", '<svg class="cover" ', 1)
    fonts = os.path.join(ROOT, "fonts")
    return """<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
@font-face{font-family:'Alexandria';src:url('file://%(f)s/alexandria-arabic.woff2') format('woff2');font-weight:800}
@font-face{font-family:'Cairo';src:url('file://%(f)s/cairo-arabic.woff2') format('woff2');font-weight:400}
@font-face{font-family:'Cairo';src:url('file://%(f)s/cairo-arabic-700.woff2') format('woff2');font-weight:700}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px}
body{display:flex;align-items:center;justify-content:center;gap:56px;
  background:radial-gradient(120%% 120%% at 78%% 20%%, %(light)s 0%%, %(dark)s 58%%, #2A180C 100%%);
  font-family:'Cairo',system-ui,sans-serif;color:#fff;overflow:hidden}
.cover{height:530px;width:auto;border-radius:10px 4px 4px 10px;box-shadow:0 26px 60px -24px rgba(0,0,0,.65)}
.txt{max-width:520px}
.kicker{font-size:22px;font-weight:700;letter-spacing:.04em;opacity:.78}
h1{font-family:'Alexandria','Cairo',sans-serif;font-weight:800;font-size:56px;line-height:1.25;margin-top:14px}
p{font-size:24px;line-height:1.6;opacity:.86;margin-top:16px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.foot{margin-top:26px;font-size:20px;font-weight:700;letter-spacing:.14em;opacity:.66}
</style></head><body>
%(cover)s
<div class="txt"><div class="kicker">TANTAWE · الكتب · %(cat)s</div>
<h1>%(title)s</h1><p>%(blurb)s</p><div class="foot">%(host)s</div></div>
</body></html>""" % {"f": fonts, "dark": dark, "light": light, "cover": cover,
                     "cat": book.get("category_ar", ""), "title": book["title"],
                     "blurb": (book.get("blurb") or "")[:150], "host": HOST}

def render(html, png):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(html); path = f.name
    subprocess.run([CHROME, "--headless=new", "--no-sandbox", "--disable-gpu",
                    "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--virtual-time-budget=4000", "--window-size=1200,630",
                    "--screenshot=" + png, "file://" + path],
                   check=True, capture_output=True, timeout=90)
    os.unlink(path)

def main(argv):
    pal = palette()
    books = json.load(open(os.path.join(ROOT, "data", "books.json"), encoding="utf-8"))["books"]
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp()
    for b in books:
        if argv and b["slug"] not in argv: continue
        png = os.path.join(tmp, b["slug"] + ".png")
        render(card_html(b, pal), png)
        im = Image.open(png).convert("RGB")
        target = os.path.join(OUT, b["slug"] + ".jpg")
        for q in (86, 80, 74, 68, 60):
            im.save(target, "JPEG", quality=q, optimize=True, progressive=True)
            if os.path.getsize(target) < 100 * 1024: break
        print("%-24s %6d bytes q%d" % (b["slug"], os.path.getsize(target), q), flush=True)

if __name__ == "__main__":
    main(sys.argv[1:])
