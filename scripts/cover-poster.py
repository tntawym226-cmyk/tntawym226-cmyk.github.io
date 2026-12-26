"""Rebuild game cover posters: same art, text from data/studio.json.

The shipped covers carry the game's own artwork, but every word on them is baked
into the pixels: the old names ("حلاوة", "الدوري المصري") and counts that drift
away from the game. This script keeps the artwork (the existing cover is used as
the poster background, and games/<id>/logo.svg is the icon) and redraws the text
layer from data/studio.json, so the shelf and the poster can never disagree.

    python3 scripts/cover-poster.py            # all games
    python3 scripts/cover-poster.py candy word # just these

Writes games/<id>/cover.jpg (1200x630) and images/<id>-cover.jpg, then run
scripts/game-cover-variants.py to restamp the responsive WebP set.
"""
import base64
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
W, H = 1200, 630
CHROME = 'google-chrome'

# Cards whose game draws its own title where the poster name lands.
DEEP_SCRIM = {'taula', 'kanka', 'fakka'}

# Cards whose game prints live UI text across the whole right side, so the
# name column needs a near-solid panel behind it. Named, not a blanket rule.
BURY_SCRIM = {'mahatta', 'kanka', 'fakka'}

studio = json.loads((root / 'data' / 'studio.json').read_text(encoding='utf-8'))
games = {g['id']: g for g in studio['games']}


def font_b64(name):
    return base64.b64encode((root / 'fonts' / name).read_bytes()).decode()


FONTS = {n: font_b64(n) for n in ('alexandria-arabic.woff2', 'alexandria-latin.woff2',
                                  'plex-latin-600.woff2')}


def esc(s):
    return (s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'))


def lum(hexcolor):
    h = hexcolor.lstrip('#')
    r, g_, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g_) + 0.0722 * f(b)


def poster(gid, g):
    pal = g['palette']
    # A real screenshot of the game in play beats any drawn poster: the art is
    # the game itself, and nothing stale is baked into it. Fall back to the
    # shipped cover, then to the shared placeholder.
    art = root / 'images' / f'{gid}-play.jpg'
    if not art.exists():
        art = root / 'images' / f'{gid}-cover.jpg'
    if not art.exists():
        art = root / 'images' / 'game-cover.jpg'
    art_uri = art.resolve().as_uri()
    logo = root / 'games' / gid / 'logo.svg'
    if logo.exists():
        icon = f'<img class="logo" src="{logo.resolve().as_uri()}" alt="">'
    else:
        # No mark shipped for this game: draw the palette's own icon in the same frame.
        icon = (f'<svg class="logo" viewBox="0 0 100 100" fill="none">'
                f'<circle cx="50" cy="50" r="34" stroke="{pal["accent"]}" stroke-width="9"/>'
                f'<circle cx="50" cy="50" r="11" fill="{pal["accent2"]}"/>'
                f'<path d="M50 39V20M39 56 22 66M61 56 78 66" stroke="{pal["accent"]}" '
                f'stroke-width="8" stroke-linecap="round"/></svg>')
    chips = [c.strip() for c in g['stages']['ar'].split('·') if c.strip()]
    chip_html = ''.join(f'<span class="chip">{esc(c)}</span>' for c in chips)
    # Light-theme games (dark ink) get a light halo instead of a black one.
    bright = '.95' if lum(pal['ink']) > 0.3 else '1.02'
    # A few games draw their own title where the poster name lands, so their
    # scrim reaches further left to bury it. Named, not a blanket rule.
    if gid in BURY_SCRIM:
        SCRIM = ("linear-gradient(270deg,{bg}fa 0%,{bg}f7 46%,{bg}e6 58%,"
                 "{bg}b3 68%,{bg}4d 78%,{bg}00 88%)")
    elif gid in DEEP_SCRIM:
        SCRIM = "linear-gradient(270deg,{bg}e6 0%,{bg}cc 34%,{bg}80 52%,{bg}00 66%)"
    else:
        SCRIM = "linear-gradient(270deg,{bg}b8 0%,{bg}73 30%,{bg}1a 52%,{bg}00 64%)"

    scrim_css = SCRIM.format(bg=pal['bg'])
    # The card paints its "new" pill over the poster's top-right corner, so a
    # tall name there gets bitten. These three drop their text column a little.
    drop = 34 if gid in BURY_SCRIM else 0
    # Arabic marks ride above the line box; give the name room over its eyebrow.
    gap = 78 if gid in BURY_SCRIM else 10
    halo = '#00000099' if lum(pal['ink']) > 0.3 else '#ffffffb3'
    name = g['ar']
    size = 124 if len(name) <= 7 else 108 if len(name) <= 10 else 92
    return f"""<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<style>
@font-face{{font-family:AR;src:url(data:font/woff2;base64,{FONTS['alexandria-arabic.woff2']}) format('woff2');font-weight:400 700}}
@font-face{{font-family:LT;src:url(data:font/woff2;base64,{FONTS['alexandria-latin.woff2']}) format('woff2');font-weight:400 700}}
@font-face{{font-family:PL;src:url(data:font/woff2;base64,{FONTS['plex-latin-600.woff2']}) format('woff2');font-weight:600}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:{W}px;height:{H}px;overflow:hidden;background:{pal['bg']};position:relative}}
.art{{position:absolute;inset:0;background-size:cover;background-position:center;
  filter:saturate(1.06) brightness({bright});}}
.scrim{{position:absolute;inset:0;
  background:{scrim_css};}}
.glow{{position:absolute;left:-90px;top:50%;transform:translateY(-50%);width:620px;height:620px;
  border-radius:50%;background:radial-gradient(circle,{pal['accent']}2e 0%,transparent 68%);}}
.frame{{position:absolute;left:104px;top:50%;transform:translateY(-50%)}}
.frame{{width:216px;height:216px;border-radius:60px;display:grid;place-items:center;
  background:{pal['bg2']}cc;border:2px solid {pal['accent']}88;
  box-shadow:0 24px 60px -18px {pal['accent']}66, inset 0 1px 0 #ffffff1f}}
.logo{{width:184px;height:184px;display:block}}
.text{{position:absolute;right:104px;top:calc(50% + {drop}px);transform:translateY(-50%);width:700px;text-align:right;direction:rtl}}
.genre{{font-family:AR;font-weight:700;font-size:21px;color:{pal['accent']};letter-spacing:.04em;margin-bottom:{gap}px}}
.name{{font-family:AR;font-weight:700;font-size:{size}px;line-height:1.04;color:{pal['ink']};
  text-shadow:0 10px 34px {halo},0 1px 0 #ffffff26}}
.mark{{font-family:PL;font-weight:600;font-size:31px;letter-spacing:.22em;color:{pal['accent']};
  margin-top:14px;text-transform:uppercase}}
.tag{{font-family:AR;font-weight:400;font-size:25px;color:{pal['ink']}bd;margin-top:14px}}
.chips{{display:flex;gap:10px;justify-content:flex-start;margin-top:24px;flex-wrap:wrap;direction:rtl}}
.chip{{font-family:AR;font-weight:400;font-size:20px;color:{pal['ink']}d9;padding:8px 16px;border-radius:999px;
  border:1px solid {pal['accent']}4d;background:{pal['bg']}a6}}
.foot{{position:absolute;left:104px;bottom:30px;font-family:PL;font-size:15px;letter-spacing:.3em;
  color:{pal['ink']}59}}
</style></head><body>
<div class="art" style="background-image:url('{art_uri}')"></div>
<div class="scrim"></div><div class="glow"></div>
<div class="frame">{icon}</div>
<div class="text">
<div class="genre">{esc(g['genre_ar'])}</div>
<div class="name">{esc(name)}</div>
<div class="mark">{esc(g['en'])}</div>
<div class="tag">{esc(g['tag_ar'])}</div>
<div class="chips">{chip_html}</div>
</div>
<div class="foot">TANTAWE GAMES</div>
</body></html>"""


def render(gid, g):
    html = poster(gid, g)
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / 'poster.html'
        p.write_text(html, encoding='utf-8')
        shot = Path(td) / 'shot.png'
        subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--hide-scrollbars',
                        '--force-device-scale-factor=1', '--allow-file-access-from-files',
                        f'--user-data-dir={td}/prof', f'--window-size={W},{H}',
                        '--virtual-time-budget=4000', f'--screenshot={shot}',
                        p.resolve().as_uri()], check=True, capture_output=True)
        im = Image.open(shot).convert('RGB')
        if im.size != (W, H):
            im = im.resize((W, H), Image.LANCZOS)
        out = root / 'games' / gid / 'cover.jpg'
        if not out.parent.exists():
            out = root / 'images' / f'{gid}-cover.jpg'
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, 'JPEG', quality=88, optimize=True, progressive=True)
        shelf = root / 'images' / f'{gid}-cover.jpg'
        if shelf != out:
            im.save(shelf, 'JPEG', quality=88, optimize=True, progressive=True)
        print('wrote', out.relative_to(root), f'{out.stat().st_size:,}B', '| shelf', shelf.name)


if __name__ == '__main__':
    ids = sys.argv[1:] or list(games)
    for gid in ids:
        render(gid, games[gid])
