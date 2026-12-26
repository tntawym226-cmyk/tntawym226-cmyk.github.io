"""تلوين كوفرات الألعاب من الباليتة — نفس الفن، لون اللعبة.

بياخد فن الكوفر زي ما هو (نفس التكوين ونفس العناصر) وبيحرّك صبغة
الدهبي/النحاسي فيه ناحية أكسنت اللعبة من data/studio.json.

    python3 scripts/recolor-covers.py           # كل الألعاب
    python3 scripts/recolor-covers.py tarneeb   # لعبة واحدة
"""
import colorsys, json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
games = json.loads((ROOT / 'data/studio.json').read_text(encoding='utf-8'))['games']

GOLD_LO, GOLD_HI = 0.055, 0.19
SAT_MIN, VAL_MIN = 0.22, 0.16


def hue_of(hexstr):
    r, g, b = (int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return colorsys.rgb_to_hsv(r, g, b)[0]


def shift(im, target):
    im = im.convert('RGB')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if GOLD_LO <= hh <= GOLD_HI and ss >= SAT_MIN and vv >= VAL_MIN:
                nr, ng, nb = colorsys.hsv_to_rgb(target, ss, vv)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255))
    return im


def main():
    want = sys.argv[1:]
    done = []
    for g in games:
        if want and g['id'] not in want:
            continue
        for path in (ROOT / 'games' / g['id'] / 'cover.jpg', ROOT / 'images' / ('%s-cover.jpg' % g['id'])):
            if not path.exists():
                continue
            im = Image.open(path)
            out = shift(im, hue_of(g['palette']['accent']))
            out.save(path, quality=88, optimize=True, progressive=True)
        done.append(g['id'])
    print('covers recoloured:', len(done), done)


if __name__ == '__main__':
    main()
