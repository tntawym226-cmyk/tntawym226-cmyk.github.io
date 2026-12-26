"""سكربت الرف: يحط لون كل لعبة على كارتّها في games.html.

بيقرا الباليتة من data/studio.json، ويحسب لون مقروء على ورق فاتح
(لو الأكسنت فاتح جدًا بيغمّقه لحد ما يبان)، وبيحطه في --card-accent
على <article> عشان التاجز ولينك «العب في المتصفح» ياخدوا لون اللعبة.
"""
import json, re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
games = {g['id']: g for g in json.loads((root / 'data/studio.json').read_text(encoding='utf-8'))['games']}
alias = {'/game-football': 'football', '/game-candy': 'candy', '/game-shebin': 'shebin'}


def lum(hexstr):
    r, g, b = (int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def readable(hexstr, ceiling=0.26):
    if lum(hexstr) <= ceiling:
        return hexstr.upper()
    r, g, b = (int(hexstr[i:i + 2], 16) for i in (1, 3, 5))
    for t in range(1, 21):
        k = 1 - t * 0.04
        cand = '#%02X%02X%02X' % (int(r * k), int(g * k), int(b * k))
        if lum(cand) <= ceiling:
            return cand
    return '#000000'


page = root / 'games.html'
src = page.read_text(encoding='utf-8')
out, pos, changed = [], 0, 0
for m in re.finditer(r'<article class="card reveal"[^>]*>.*?</article>', src, re.S):
    art = m.group(0)
    href = re.search(r'card-main" href="([^"]+)"', art)
    href = href.group(1) if href else ''
    gid = alias.get(href) or (href.strip('/').split('/')[-1] if href.startswith('/games/') else None)
    g = games.get(gid)
    if not g:
        continue
    colour = readable(g['palette']['accent'])
    tag = re.match(r'<article class="card reveal"[^>]*>', art).group(0)
    new = art.replace(tag, '<article class="card reveal" style="--card-accent:%s">' % colour, 1)
    if new != art:
        changed += 1
    out.append(src[pos:m.start()] + new)
    pos = m.end()
out.append(src[pos:])
page.write_text(''.join(out), encoding='utf-8')
print('cards accented:', changed)
