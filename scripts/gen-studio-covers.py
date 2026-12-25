"""Render every game's cover art.

    python3 scripts/gen-studio-covers.py            # all games, wide + portrait
    python3 scripts/gen-studio-covers.py quiz candy # only these

Writes:
  games/<id>/cover.jpg          1200x630  share cards, game pages, og:image
  images/<id>-box.jpg            900x1200 the store card (portrait box art)
  images/<id>-box-420.webp       420 wide
  images/<id>-box-760.webp       760 wide
  games/<id>/logo.svg            the mark, as the app icon and brand-bar logo

Chrome renders the HTML at an exact pixel size, so what ships is what was seen.
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import studio_art  # noqa: E402

ROOT = studio_art.ROOT
SHOTS = "/tmp/covers"
WIDE = (1200, 630)
BOX = (900, 1200)


def render(html_text, out_png, w, h):
    os.makedirs(SHOTS, exist_ok=True)
    tmp = os.path.join(SHOTS, "_render.html")
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(html_text)
    if os.path.exists(out_png):
        os.remove(out_png)
    tail = ["--disable-gpu", "--no-sandbox", "--hide-scrollbars",
            "--force-device-scale-factor=1",
            "--window-size=%d,%d" % (w, h),
            "--screenshot=" + out_png, "--virtual-time-budget=4000",
            "file://" + tmp]
    for mode in ("--headless=new", "--headless"):
        subprocess.run(["google-chrome", mode] + tail,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if os.path.exists(out_png) and os.path.getsize(out_png) > 5000:
            return True
    raise SystemExit("chrome could not render " + out_png)


def to_jpg(png, jpg, quality=90):
    from PIL import Image
    with Image.open(png) as im:
        im.convert("RGB").save(jpg, "JPEG", quality=quality, optimize=True, progressive=True)


def webp_variants(jpg, stem, widths=(420, 760), quality=82):
    from PIL import Image
    out = []
    with Image.open(jpg) as original:
        for width in widths:
            dest = "%s-%d.webp" % (stem, width)
            image = original.resize((width, round(original.height * width / original.width)),
                                    Image.Resampling.LANCZOS)
            image.save(dest, "WEBP", quality=quality, method=6)
            out.append(dest)
    return out


def main():
    games = studio_art.load_studio()["games"]
    want = set(sys.argv[1:])
    if want:
        games = [g for g in games if g["id"] in want]
    for g in games:
        gid = g["id"]
        wide_png = os.path.join(SHOTS, gid + "-wide.png")
        box_png = os.path.join(SHOTS, gid + "-box.png")
        render(studio_art.cover_html(g, *WIDE, mode="wide"), wide_png, *WIDE)
        render(studio_art.cover_html(g, *BOX, mode="portrait"), box_png, *BOX)
        cover_jpg = os.path.join(ROOT, "games", gid, "cover.jpg")
        if os.path.isdir(os.path.dirname(cover_jpg)):
            to_jpg(wide_png, cover_jpg, 90)
        box_jpg = os.path.join(ROOT, "images", gid + "-box.jpg")
        to_jpg(box_png, box_jpg, 88)
        webp_variants(box_jpg, os.path.join(ROOT, "images", gid + "-box"))
        logo = os.path.join(ROOT, "games", gid, "logo.svg")
        if os.path.isdir(os.path.dirname(logo)):
            with open(logo, "w", encoding="utf-8") as f:
                f.write(studio_art.mark_svg(g, 240) + "\n")
        print("cover", gid, g["ar"], os.path.getsize(box_jpg) // 1024, "kB box")


if __name__ == "__main__":
    main()
