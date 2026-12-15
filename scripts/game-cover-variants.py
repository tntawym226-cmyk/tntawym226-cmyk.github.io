"""Refresh /games responsive WebP card artwork from its existing JPEGs (requires Pillow).

Run with python3 scripts/game-cover-variants.py after replacing a game's JPEG.
JPEGs stay in place for the fallback, other pages and any shared links.
"""
from hashlib import sha1
from pathlib import Path
import re

from PIL import Image

root = Path(__file__).resolve().parents[1]
page = root / 'games.html'
hero_src = 'images/hero-games.jpg'  # Keep the original JPEG: the hero painted sooner in cold tests.
card_sizes = ('(max-width: 559px) calc(100vw - 2 * clamp(18px, 4vw, 32px)), '
              '(max-width: 899px) calc((100vw - 2 * clamp(18px, 4vw, 32px) - 16px) / 2), '
              '(max-width: 1199px) calc((100vw - 104px) / 3), 380px')
img_pattern = r'<img src="(images/[^"?]+\.jpg)(?:\?[^" ]*)?"[^>]+>'
pattern = re.compile(r'(?:<picture><source type="image/webp"[^>]*>)?(' + img_pattern + r')(?:</picture>)?')


def responsive(match):
    src = match.group(2)
    tag = match.group(1)
    if src == hero_src:
        return tag
    entries = []
    with Image.open(root / src) as original:
        for width in (420, 760, 1200):
            image = original.resize((width, round(original.height * width / original.width)),
                                    Image.Resampling.LANCZOS)
            dest = Path(src).with_name(f'{Path(src).stem}-{width}.webp')
            image.save(root / dest, 'WEBP', quality=88, method=6)
            stamp = sha1((root / dest).read_bytes()).hexdigest()[:8]
            entries.append(f'{dest.as_posix()}?v={stamp} {width}w')
    # Keep the img itself and its containing boxes untouched.
    options = f' srcset="{", ".join(entries)}" sizes="{card_sizes}"'
    return '<picture><source type="image/webp"' + options + '>' + tag + '</picture>'


html, count = pattern.subn(responsive, page.read_text(encoding='utf-8'))
assert count >= 2, 'Expected a hero and game cards'
page.write_text(html, encoding='utf-8')
