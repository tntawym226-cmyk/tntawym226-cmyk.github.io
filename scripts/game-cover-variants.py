"""Refresh /games responsive WebP card artwork from its existing JPEGs (requires Pillow).

Run with python3 scripts/game-cover-variants.py after replacing a game's JPEG.
JPEGs stay in place for the fallback, other pages and any shared links.

A variant that is already on disk is left alone: the published files were tuned
by the performance pass and are smaller than a fresh encode, so re-encoding them
silently makes the page heavier. Pass --force to rewrite them anyway.

Quality 82 is the setting that reproduces the published variants byte for byte:
word-cover-760.webp comes out at 9,504 bytes against 9,504 on the site, and
koshk-cover-760.webp at 11,794 against 11,794. Quality 84 lands 6.5% over those
files and 86 lands 15% over, which is why this is not 88 any more.
"""
import argparse
import sys
from hashlib import sha1
from pathlib import Path
import re

from PIL import Image

QUALITY = 82
WIDTHS = (420, 760, 1200)

root = Path(__file__).resolve().parents[1]
page = root / 'games.html'
hero_src = 'images/hero-games.jpg'
hero_widths = (800, 1200)
# The hero ships a WebP source too. A cold 390px run measured it at 2,140ms LCP
# against 2,344ms for the JPEG alone, so the old "the JPEG paints sooner" note
# no longer holds; the JPEG stays as the fallback and for shared links.
hero_sizes = '(max-width: 899px) 100vw, 50vw'
card_sizes = ('(max-width: 559px) calc(100vw - 2 * clamp(18px, 4vw, 32px)), '
              '(max-width: 899px) calc((100vw - 2 * clamp(18px, 4vw, 32px) - 16px) / 2), '
              '(max-width: 1199px) calc((100vw - 104px) / 3), 380px')
img_pattern = r'<img src="(images/[^"?]+\.jpg)(?:\?[^" ]*)?"[^>]+>'
pattern = re.compile(r'(?:<picture><source type="image/webp"[^>]*>)?(' + img_pattern + r')(?:</picture>)?')


def variants(src, force, widths=WIDTHS):
    """Write the missing WebP widths for one JPEG and return the srcset entries.

    An existing file is reused as-is, so a re-run never re-encodes the artwork
    that is already published. --force rewrites every width."""
    entries = []
    with Image.open(root / src) as original:
        for width in widths:
            dest = Path(src).with_name(f'{Path(src).stem}-{width}.webp')
            path = root / dest
            if path.exists() and not force:
                print(f'skipped   {dest}  ({path.stat().st_size:,} bytes on disk)')
            else:
                image = original.resize((width, round(original.height * width / original.width)),
                                        Image.Resampling.LANCZOS)
                image.save(path, 'WEBP', quality=QUALITY, method=6)
                print(f'wrote     {dest}  ({path.stat().st_size:,} bytes, q{QUALITY})')
            stamp = sha1(path.read_bytes()).hexdigest()[:8]
            entries.append(f'{dest.as_posix()}?v={stamp} {width}w')
    return entries


def responsive(match, force):
    src = match.group(2)
    tag = match.group(1)
    if src == hero_src:
        entries = variants(src, force, hero_widths)
        options = f' srcset="{", ".join(entries)}" sizes="{hero_sizes}"'
        return '<picture><source type="image/webp"' + options + '>' + tag + '</picture>'
    entries = variants(src, force)
    # Keep the img itself and its containing boxes untouched.
    options = f' srcset="{", ".join(entries)}" sizes="{card_sizes}"'
    return '<picture><source type="image/webp"' + options + '>' + tag + '</picture>'


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--force', action='store_true',
                        help='re-encode variants that are already on disk')
    args = parser.parse_args()
    html, count = pattern.subn(lambda m: responsive(m, args.force), page.read_text(encoding='utf-8'))
    if count < 2:
        sys.exit('Expected a hero and game cards in games.html')
    page.write_text(html, encoding='utf-8')
    print(f'games.html: {count} covers stamped')


if __name__ == '__main__':
    main()
