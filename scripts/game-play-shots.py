"""Capture a real gameplay screenshot per game and use it as the cover backdrop.

Posters drawn from scratch read as flat art; the shipped covers bake in the old
names. A screenshot of the game itself is neither: it is the real game, and the
only text on it is the live UI. Each shot is saved as images/<id>-play.jpg at
1200x630, and scripts/cover-poster.py uses it as the poster background.

    python3 scripts/game-play-shots.py            # all games
    python3 scripts/game-play-shots.py chess word # just these

Needs the site live (it screenshots https://tantawe.pages.dev/games/<id>/).
Games that open on a menu are captured on their menu, which is still the game's
own art; games that start straight into play are captured mid-play.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
BASE = 'https://tantawe.pages.dev/games'
W, H = 1200, 630
WIN = '960,504'
CHROME = 'google-chrome'

games = {g['id']: g for g in json.loads((root / 'data' / 'studio.json').read_text(encoding='utf-8'))['games']}


def shoot(gid):
    with tempfile.TemporaryDirectory() as td:
        shot = Path(td) / 's.png'
        subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--hide-scrollbars',
                        f'--user-data-dir={td}/prof', '--force-device-scale-factor=1',
                        f'--window-size={WIN}', '--virtual-time-budget=11000',
                        f'--screenshot={shot}', f'{BASE}/{gid}/'],
                       check=True, capture_output=True)
        im = Image.open(shot).convert('RGB')
    scale = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    left, top = (im.width - W) // 2, (im.height - H) // 2
    out = root / 'images' / f'{gid}-play.jpg'
    im.crop((left, top, left + W, top + H)).save(
        out, 'JPEG', quality=86, optimize=True, progressive=True)
    print('shot', gid, f'{out.stat().st_size:,}B')


if __name__ == '__main__':
    for gid in (sys.argv[1:] or list(games)):
        shoot(gid)
