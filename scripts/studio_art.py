"""TANTAWE GAMES — studio art.

One place that draws the line-up: the mark of each game (a 100x100 pictogram,
used as the app icon, the brand-bar logo and the hero of the cover), the world
behind it, and the cover page itself (HTML + inline SVG, rendered by Chrome so
the Arabic display font is the same one the games ship with).

Read data/studio.json for the names and palettes. Nothing here hard-codes a
colour: every shape takes its colour from the game's own palette.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_studio():
    with open(os.path.join(ROOT, "data", "studio.json"), encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------- marks
# Each function draws inside a 100x100 box. `p` is the game's palette.

def _tile(p, rx=26, fill=None, stroke=None):
    return ('<rect x="3" y="3" width="94" height="94" rx="%d" fill="%s" stroke="%s" stroke-width="2"/>'
            % (rx, fill or p["bg2"], stroke or p["accent"]))


def mark_fetna(p):
    return (
        _tile(p) +
        '<path d="M16 54 Q50 24 84 54 Q50 84 16 54 Z" fill="none" stroke="%s" stroke-width="5.5" stroke-linejoin="round"/>' % p["ink"] +
        '<circle cx="50" cy="54" r="13" fill="%s"/>' % p["accent"] +
        '<circle cx="50" cy="54" r="5" fill="%s"/>' % p["bg"] +
        '<circle cx="50" cy="20" r="4" fill="%s"/>' % p["accent2"] +
        '<circle cx="34" cy="86" r="3.4" fill="%s"/><circle cx="50" cy="86" r="3.4" fill="%s"/><circle cx="66" cy="86" r="3.4" fill="%s"/>' % (p["accent2"], p["accent"], p["accent3"])
    )


def mark_shimal(p):
    return (
        _tile(p) +
        '<path d="M24 60 Q24 30 50 30 Q76 30 76 60" fill="%s"/>' % p["accent"] +
        '<path d="M50 30 V16" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent"] +
        '<rect x="22" y="56" width="56" height="17" rx="7" fill="%s"/>' % p["accent2"] +
        '<rect x="34" y="60" width="32" height="9" rx="4" fill="%s" opacity=".85"/>' % p["bg"] +
        '<circle cx="34" cy="78" r="8" fill="%s" stroke="%s" stroke-width="3"/>' % (p["bg"], p["ink"]) +
        '<circle cx="66" cy="78" r="8" fill="%s" stroke="%s" stroke-width="3"/>' % (p["bg"], p["ink"]) +
        '<path d="M20 90 H44 M30 84 L20 90 L30 96" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' % p["accent3"]
    )


def mark_salsala(p):
    return (
        _tile(p) +
        '<rect x="26" y="42" width="34" height="17" rx="8.5" fill="none" stroke="%s" stroke-width="6"/>' % p["accent"] +
        '<rect x="42" y="30" width="34" height="17" rx="8.5" fill="none" stroke="%s" stroke-width="6" transform="rotate(45 59 38)"/>' % p["accent2"] +
        '<rect x="42" y="54" width="34" height="17" rx="8.5" fill="none" stroke="%s" stroke-width="6" transform="rotate(-45 59 62)"/>' % p["accent3"] +
        '<circle cx="30" cy="82" r="4" fill="%s"/>' % p["accent"]
    )


def mark_omran(p):
    return (
        _tile(p) +
        '<circle cx="70" cy="34" r="11" fill="%s"/>' % p["accent"] +
        '<rect x="18" y="58" width="18" height="30" rx="3" fill="%s"/>' % p["accent2"] +
        '<rect x="40" y="44" width="18" height="44" rx="3" fill="%s"/>' % p["ink"] +
        '<rect x="62" y="66" width="20" height="22" rx="3" fill="%s"/>' % p["accent3"] +
        '<path d="M28 58 V40 H56" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % p["ink"] +
        '<path d="M52 40 h10" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % p["ink"] +
        '<path d="M14 90 H88" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".55"/>' % p["accent2"]
    )


def mark_derby(p):
    return (
        _tile(p) +
        '<path d="M14 30 V74 M86 30 V74 M14 30 H86" fill="none" stroke="%s" stroke-width="3" opacity=".5"/>' % p["ink"] +
        '<circle cx="50" cy="56" r="24" fill="%s"/>' % p["ink"] +
        '<path d="M50 38 L64 48 L58 64 H42 L36 48 Z" fill="%s"/>' % p["bg"] +
        '<path d="M50 38 V32 M64 48 L72 44 M58 64 L62 74 M42 64 L38 74 M36 48 L28 44" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["bg"] +
        '<path d="M20 84 H80" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent"]
    )


def mark_sukkariya(p):
    return (
        _tile(p) +
        '<path d="M30 36 L14 50 L30 64 Z" fill="%s"/>' % p["accent3"] +
        '<path d="M70 36 L86 50 L70 64 Z" fill="%s"/>' % p["accent3"] +
        '<circle cx="50" cy="50" r="21" fill="%s"/>' % p["accent"] +
        '<path d="M38 40 A16 16 0 0 1 50 34" fill="none" stroke="%s" stroke-width="5" stroke-linecap="round" opacity=".8"/>' % p["ink"] +
        '<circle cx="50" cy="82" r="3" fill="%s"/><circle cx="34" cy="78" r="2.4" fill="%s"/><circle cx="66" cy="78" r="2.4" fill="%s"/>' % (p["accent2"], p["accent2"], p["accent2"])
    )


def mark_midad(p):
    return (
        '<rect x="3" y="3" width="94" height="94" rx="26" fill="%s" stroke="%s" stroke-width="2"/>' % (p["bg2"], p["accent2"]) +
        '<path d="M50 16 C60 34 70 44 70 56 A20 20 0 0 1 30 56 C30 44 40 34 50 16 Z" fill="%s"/>' % p["accent"] +
        '<path d="M50 44 V70" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".5"/>' % p["ink"] +
        '<path d="M30 82 H70" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent2"]
    )


def mark_qulla(p):
    return (
        _tile(p) +
        '<path d="M42 24 h16 v10 c10 4 14 12 14 22 0 14-8 24-22 24s-22-10-22-24c0-10 4-18 14-22z" fill="%s"/>' % p["accent"] +
        '<path d="M36 62 h28" stroke="%s" stroke-width="3.5" opacity=".55"/>' % p["ink"] +
        '<path d="M34 52 h32" stroke="%s" stroke-width="3.5" opacity=".35"/>' % p["ink"] +
        '<circle cx="76" cy="30" r="8" fill="none" stroke="%s" stroke-width="3"/>' % p["accent2"] +
        '<path d="M20 86 H80" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % p["accent3"]
    )


def mark_hisn(p):
    return (
        _tile(p) +
        '<path d="M28 34 L50 18 L72 34 V88 H28 Z" fill="%s"/>' % p["accent2"] +
        '<path d="M50 18 L64 29 V88 H50 Z" fill="%s" opacity=".55"/>' % p["bg"] +
        '<rect x="44" y="56" width="12" height="20" rx="6" fill="%s"/>' % p["accent"] +
        '<path d="M18 88 H82" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["ink"] +
        '<circle cx="74" cy="30" r="6" fill="%s"/>' % p["accent3"]
    )


def mark_sahra(p):
    return (
        _tile(p) +
        '<rect x="26" y="26" width="34" height="48" rx="5" fill="%s" transform="rotate(-14 43 50)"/>' % p["ink"] +
        '<rect x="40" y="24" width="34" height="48" rx="5" fill="%s" transform="rotate(2 57 48)"/>' % p["accent"] +
        '<rect x="54" y="26" width="34" height="48" rx="5" fill="%s" transform="rotate(16 71 50)"/>' % p["accent2"] +
        '<path d="M71 46 L78 53 L71 60 L64 53 Z" fill="%s"/>' % p["bg"] +
        '<path d="M26 84 H74" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".6"/>' % p["accent3"]
    )


def mark_gheit(p):
    return (
        _tile(p) +
        '<circle cx="50" cy="30" r="10" fill="%s"/>' % p["accent"] +
        '<path d="M50 44 V88" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent2"] +
        '<path d="M50 56 C40 52 34 44 34 36 M50 56 C60 52 66 44 66 36 M50 68 C40 64 34 56 34 48 M50 68 C60 64 66 56 66 48 M50 80 C40 76 34 68 34 60 M50 80 C60 76 66 68 66 60" fill="none" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>' % p["accent"] +
        '<path d="M18 90 H82" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".5"/>' % p["accent2"]
    )


def mark_mizan(p):
    return (
        _tile(p) +
        '<path d="M50 20 V78" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent"] +
        '<path d="M26 34 H74" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent"] +
        '<path d="M26 34 L18 52 A11 11 0 0 0 34 52 Z" fill="%s"/>' % p["accent2"] +
        '<path d="M74 34 L66 52 A11 11 0 0 0 82 52 Z" fill="%s"/>' % p["accent3"] +
        '<circle cx="50" cy="22" r="4" fill="%s"/>' % p["ink"] +
        '<path d="M36 82 H64" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent"]
    )


def mark_taj(p):
    return (
        _tile(p) +
        '<path d="M24 66 L20 34 L38 48 L50 26 L62 48 L80 34 L76 66 Z" fill="%s"/>' % p["accent"] +
        '<rect x="24" y="70" width="52" height="10" rx="4" fill="%s"/>' % p["accent2"] +
        '<circle cx="50" cy="42" r="3.4" fill="%s"/>' % p["accent3"] +
        '<circle cx="34" cy="40" r="2.6" fill="%s"/><circle cx="66" cy="40" r="2.6" fill="%s"/>' % (p["accent3"], p["accent3"])
    )


def mark_nard(p):
    return (
        _tile(p) +
        '<rect x="20" y="34" width="34" height="34" rx="8" fill="%s" transform="rotate(-10 37 51)"/>' % p["ink"] +
        '<rect x="48" y="42" width="34" height="34" rx="8" fill="%s" transform="rotate(12 65 59)"/>' % p["accent"] +
        '<circle cx="31" cy="46" r="3.4" fill="%s"/><circle cx="43" cy="58" r="3.4" fill="%s"/><circle cx="31" cy="58" r="3.4" fill="%s"/><circle cx="43" cy="46" r="3.4" fill="%s"/>' % (p["bg"], p["bg"], p["bg"], p["bg"]) +
        '<circle cx="60" cy="54" r="3.4" fill="%s"/><circle cx="72" cy="66" r="3.4" fill="%s"/><circle cx="66" cy="60" r="3.4" fill="%s"/>' % (p["bg"], p["bg"], p["bg"]) +
        '<path d="M16 88 H84" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".5"/>' % p["accent2"]
    )


def mark_saha(p):
    return (
        _tile(p) +
        '<ellipse cx="50" cy="62" rx="32" ry="14" fill="none" stroke="%s" stroke-width="3.5"/>' % p["accent2"] +
        '<path d="M50 28 L64 44 L58 70 H42 L36 44 Z" fill="%s"/>' % p["accent"] +
        '<path d="M50 28 V70" stroke="%s" stroke-width="2.5" opacity=".5"/>' % p["bg"] +
        '<path d="M20 34 L26 40 M80 34 L74 40 M50 16 V22" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>' % p["accent3"] +
        '<circle cx="18" cy="66" r="3.4" fill="%s"/><circle cx="82" cy="66" r="3.4" fill="%s"/>' % (p["accent3"], p["accent3"])
    )


def mark_firar(p):
    return (
        _tile(p) +
        '<circle cx="58" cy="26" r="8" fill="%s"/>' % p["ink"] +
        '<path d="M58 36 L46 54 L58 64 L54 82" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' % p["accent"] +
        '<path d="M50 44 L34 52 M56 56 L74 60" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % p["ink"] +
        '<path d="M62 70 L76 82" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % p["ink"] +
        '<path d="M20 34 H30 M16 46 H26" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>' % p["accent2"]
    )


def mark_shatt(p):
    return (
        _tile(p) +
        '<rect x="46" y="26" width="34" height="46" rx="5" fill="%s" transform="rotate(12 63 49)"/>' % p["ink"] +
        '<path d="M70 40 L78 50 L70 60 L62 50 Z" fill="%s"/>' % p["accent"] +
        '<path d="M14 76 Q26 68 38 76 T62 76 T86 76" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % p["accent2"] +
        '<path d="M14 86 Q26 78 38 86 T62 86 T86 86" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".6"/>' % p["accent2"] +
        '<circle cx="30" cy="36" r="9" fill="%s"/>' % p["accent3"]
    )


def mark_dukkan(p):
    return (
        '<rect x="3" y="3" width="94" height="94" rx="26" fill="%s" stroke="%s" stroke-width="2"/>' % (p["bg2"], p["accent"]) +
        '<path d="M16 40 L22 22 H78 L84 40 Z" fill="%s"/>' % p["accent"] +
        '<path d="M28 22 L24 40 M44 22 L42 40 M60 22 L60 40 M72 22 L76 40" stroke="%s" stroke-width="3" opacity=".8"/>' % p["bg"] +
        '<rect x="22" y="44" width="56" height="40" rx="4" fill="%s"/>' % p["ink"] +
        '<rect x="30" y="54" width="16" height="30" rx="2" fill="%s"/>' % p["accent2"] +
        '<rect x="54" y="62" width="16" height="22" rx="2" fill="%s"/>' % p["accent3"]
    )


def mark_shebin(p):
    return (
        _tile(p) +
        '<path d="M16 62 L28 44 H64 L78 62 Z" fill="%s"/>' % p["accent"] +
        '<rect x="16" y="60" width="62" height="12" rx="5" fill="%s"/>' % p["accent2"] +
        '<circle cx="30" cy="76" r="7" fill="%s" stroke="%s" stroke-width="3"/>' % (p["bg"], p["ink"]) +
        '<circle cx="66" cy="76" r="7" fill="%s" stroke="%s" stroke-width="3"/>' % (p["bg"], p["ink"]) +
        '<path d="M42 48 H58 L64 58 H36 Z" fill="%s" opacity=".75"/>' % p["bg"] +
        '<path d="M12 88 H88" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % p["accent3"]
    )


MARKS = {
    "fetna": mark_fetna, "shimal": mark_shimal, "salsala": mark_salsala, "omran": mark_omran,
    "derby": mark_derby, "sukkariya": mark_sukkariya, "midad": mark_midad, "qulla": mark_qulla,
    "hisn": mark_hisn, "sahra": mark_sahra, "gheit": mark_gheit, "mizan": mark_mizan,
    "taj": mark_taj, "nard": mark_nard, "saha": mark_saha, "firar": mark_firar,
    "shatt": mark_shatt, "dukkan": mark_dukkan, "shebin": mark_shebin,
}


def mark_svg(game, size=240, tile=True):
    """The game's mark as a standalone SVG (app icon, brand bar, favicon)."""
    p = game["palette"]
    body = MARKS[game["mark"]](p)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="%d" height="%d" fill="none">%s</svg>'
            % (size, size, body))


# ---------------------------------------------------------------- worlds
# The backdrop behind the mark on a cover: one recognisable place per game.

def world_quiz(p):
    return ('<g opacity=".5">'
            + "".join('<circle cx="600" cy="330" r="%d" fill="none" stroke="%s" stroke-width="1.5" opacity="%s"/>'
                      % (r, p["accent2"], op) for r, op in ((150, ".55"), (260, ".4"), (380, ".28"), (520, ".16")))
            + '</g>'
            + "".join('<rect x="%d" y="%d" width="54" height="54" rx="14" fill="%s" opacity="%s" transform="rotate(%d %d %d)"/>'
                      % (x, y, p["ink"], o, r, x + 27, y + 27)
                      for x, y, o, r in ((140, 120, ".08", -12), (1010, 180, ".07", 14), (860, 470, ".09", -8), (250, 430, ".06", 18)))
            )


def world_tuktuk(p):
    return ('<g opacity=".55">'
            + "".join('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (x, y, w, 630 - y, p["bg"])
                      for x, y, w in ((0, 300, 90), (95, 250, 70), (170, 330, 80), (255, 285, 60), (900, 265, 80), (985, 320, 70), (1060, 275, 90)))
            + "".join('<rect x="%d" y="%d" width="10" height="12" fill="%s" opacity=".5"/>' % (x, y, p["accent"])
                      for x, y in ((20, 330), (45, 330), (110, 280), (135, 280), (190, 360), (215, 360), (270, 315), (920, 295), (945, 295), (1000, 350), (1025, 350), (1080, 305)))
            + '</g>'
            + '<path d="M0 470 H1200 V630 H0 Z" fill="%s" opacity=".85"/>' % p["bg2"]
            + '<path d="M0 470 H1200" stroke="%s" stroke-width="3" opacity=".5"/>' % p["accent2"]
            + "".join('<rect x="%d" y="500" width="70" height="8" rx="4" fill="%s" opacity=".45"/>' % (x, p["accent"]) for x in range(40, 1200, 150)))


def world_factory(p):
    return ('<g opacity=".35">'
            + "".join('<path d="M%d 630 V%d H%d V630" fill="%s"/>' % (x, y, x + 70, p["bg"])
                      for x, y in ((60, 380), (150, 300), (240, 420), (900, 340), (990, 400), (1080, 310)))
            + '</g>'
            + '<g opacity=".6">'
            + "".join('<rect x="%d" y="%d" width="%d" height="26" rx="6" fill="%s" transform="rotate(-6 %d %d)"/>'
                      % (x, y, w, p["accent3"], x, y) for x, y, w in ((80, 470, 90), (200, 520, 110), (330, 480, 80), (860, 500, 100), (980, 460, 90)))
            + '</g>')


def world_mahafza(p):
    return ('<g opacity=".22" stroke="%s" stroke-width="1.5">' % p["accent2"]
            + "".join('<path d="M%d 0 V630"/>' % x for x in range(0, 1200, 60))
            + "".join('<path d="M0 %d H1200"/>' % y for y in range(0, 630, 60))
            + '</g>'
            + "".join('<rect x="%d" y="%d" width="%d" height="%d" rx="6" fill="%s" opacity="%s"/>'
                      % (x, y, w, 630 - y, p["bg"], o)
                      for x, y, w, o in ((90, 330, 70, ".9"), (175, 260, 55, ".8"), (245, 380, 80, ".85"), (920, 300, 60, ".85"), (995, 370, 75, ".9"), (1085, 320, 55, ".8"))))


def world_derby(p):
    return ('<g opacity=".45">'
            + "".join('<path d="M0 %d Q600 %d 1200 %d" fill="none" stroke="%s" stroke-width="2"/>' % (y, y - 60, y, p["accent2"])
                      for y in (170, 300, 430))
            + '</g>'
            + '<path d="M120 630 V210 H330 V630" fill="none" stroke="%s" stroke-width="6" opacity=".6"/>' % p["ink"]
            + "".join('<path d="M120 %d H330" stroke="%s" stroke-width="1.5" opacity=".3"/>' % (y, p["ink"]) for y in range(240, 630, 40))
            + "".join('<circle cx="%d" cy="%d" r="4" fill="%s" opacity=".35"/>' % (x, y, p["accent2"]) for x, y in ((60, 90), (110, 70), (200, 95), (260, 60), (340, 85), (420, 65), (500, 90))))


def world_candy(p):
    return "".join(
        '<rect x="%d" y="%d" width="%d" height="%d" rx="16" fill="%s" opacity="%s" transform="rotate(%d %d %d)"/>'
        % (x, y, s, s, c, o, r, x + s // 2, y + s // 2)
        for x, y, s, c, o, r in (
            (110, 110, 64, p["accent"], ".5", -14), (230, 60, 40, p["accent2"], ".4", 18),
            (60, 300, 48, p["accent3"], ".35", 8), (200, 420, 56, p["accent"], ".3", -22),
            (990, 130, 58, p["accent2"], ".45", 12), (1090, 330, 44, p["accent3"], ".4", -16),
            (930, 430, 62, p["accent"], ".3", 20)))


def world_word(p):
    return ('<g opacity=".5">'
            + "".join('<rect x="%d" y="%d" width="52" height="52" rx="8" fill="none" stroke="%s" stroke-width="2"/>' % (x, y, p["accent2"])
                      for x, y in ((90, 120), (152, 120), (214, 120), (90, 182), (152, 182), (214, 182), (930, 380), (992, 380), (1054, 380), (930, 442), (992, 442), (1054, 442)))
            + '</g>'
            + '<rect x="152" y="182" width="52" height="52" rx="8" fill="%s"/>' % p["accent"]
            + '<rect x="992" y="442" width="52" height="52" rx="8" fill="%s" opacity=".8"/>' % p["accent3"])


def world_makalee(p):
    return ('<circle cx="230" cy="150" r="86" fill="%s" opacity=".28"/>' % p["accent2"]
            + '<path d="M0 470 Q300 430 620 470 T1200 460 V630 H0 Z" fill="%s" opacity=".55"/>' % p["bg"]
            + '<path d="M0 470 Q300 430 620 470 T1200 460" fill="none" stroke="%s" stroke-width="3" opacity=".35"/>' % p["accent"]
            + "".join('<circle cx="%d" cy="%d" r="%d" fill="%s" opacity=".18"/>' % (x, y, r, p["accent3"]) for x, y, r in ((980, 130, 46), (1070, 210, 26), (900, 240, 18))))


def world_hisn(p):
    return ('<g opacity=".8">'
            + '<path d="M60 630 L250 330 L440 630 Z" fill="%s" opacity=".5"/>' % p["bg"]
            + '<path d="M780 630 L980 300 L1180 630 Z" fill="%s" opacity=".45"/>' % p["bg"]
            + '<path d="M980 300 L1040 400 L920 400 Z" fill="%s" opacity=".25"/>' % p["accent"]
            + '</g>'
            + "".join('<circle cx="%d" cy="%d" r="2.5" fill="%s" opacity=".55"/>' % (x, y, p["ink"]) for x, y in ((120, 90), (260, 60), (420, 110), (560, 50), (700, 100), (840, 60), (1000, 110), (1120, 70)))
            + '<circle cx="640" cy="120" r="44" fill="%s" opacity=".35"/>' % p["accent3"])


def world_tarneeb(p):
    return ('<g opacity=".18">'
            + "".join('<path d="M%d 0 L%d 630" stroke="%s" stroke-width="1.5"/>' % (x, x + 200, p["accent2"]) for x in range(-400, 1200, 90))
            + '</g>'
            + '<circle cx="600" cy="315" r="230" fill="none" stroke="%s" stroke-width="2" opacity=".35"/>' % p["accent"]
            + '<circle cx="600" cy="315" r="290" fill="none" stroke="%s" stroke-width="1.5" opacity=".2"/>' % p["accent"])


def world_gheit(p):
    return ('<circle cx="1010" cy="120" r="70" fill="%s" opacity=".35"/>' % p["accent"]
            + "".join('<path d="M0 %d Q600 %d 1200 %d" fill="none" stroke="%s" stroke-width="2" opacity=".3"/>' % (y, y - 40, y, p["accent2"]) for y in (430, 500, 570))
            + "".join('<path d="M%d 630 V%d" stroke="%s" stroke-width="5" opacity=".4"/>' % (x, y, p["accent"]) for x, y in ((120, 380), (200, 420), (980, 400), (1060, 430)))
            + '<path d="M0 620 Q300 560 600 600 T1200 580 V630 H0 Z" fill="%s" opacity=".6"/>' % p["bg"])


def world_puzzle(p):
    return ('<g opacity=".5">'
            + "".join('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="2"/>' % (x, y, r, p["accent2"])
                      for x, y, r in ((980, 140, 40), (1060, 240, 22), (140, 460, 30), (230, 120, 16)))
            + '</g>'
            + '<path d="M300 0 Q420 120 340 240 T420 420" fill="none" stroke="%s" stroke-width="3" stroke-dasharray="2 12" opacity=".5"/>' % p["ink"]
            + '<circle cx="340" cy="240" r="26" fill="%s" opacity=".55"/>' % p["accent"]
            + '<circle cx="420" cy="420" r="16" fill="%s" opacity=".35"/>' % p["accent3"])


def world_chess(p):
    return ('<g opacity=".18" stroke="%s" stroke-width="1.4">' % p["accent2"]
            + "".join('<path d="M%d 0 V630"/>' % x for x in range(0, 1200, 90))
            + "".join('<path d="M0 %d H1200"/>' % y for y in range(0, 630, 90))
            + '</g>'
            + "".join('<rect x="%d" y="%d" width="45" height="45" fill="%s" opacity=".07"/>' % (x, y, p["ink"])
                      for x in range(0, 1200, 90) for y in range(0, 630, 90) if (x // 90 + y // 90) % 2 == 0)
            + '<g opacity=".4">'
            + "".join('<path d="M%d 630 V%d h44 v%d" fill="none" stroke="%s" stroke-width="4"/>' % (x, y, 630 - y, p["accent2"]) for x, y in ((70, 380), (1010, 330)))
            + '</g>')


def world_taula(p):
    return ('<g opacity=".35">'
            + "".join('<path d="M%d 400 L%d 520 L%d 400 Z" fill="%s"/>' % (x, x + 50, x + 100, p["accent"] if i % 2 == 0 else p["accent2"])
                      for i, x in enumerate(range(0, 1200, 100)))
            + '</g>'
            + '<path d="M0 400 H1200" stroke="%s" stroke-width="3" opacity=".5"/>' % p["ink"]
            + "".join('<circle cx="%d" cy="%d" r="%d" fill="%s" opacity=".2"/>' % (x, y, r, p["accent3"]) for x, y, r in ((140, 130, 30), (1060, 160, 24))))


def world_survival(p):
    return ('<ellipse cx="600" cy="360" rx="360" ry="150" fill="none" stroke="%s" stroke-width="3" opacity=".45"/>' % p["accent2"]
            + '<ellipse cx="600" cy="360" rx="270" ry="110" fill="none" stroke="%s" stroke-width="2" opacity=".25"/>' % p["accent"]
            + "".join('<circle cx="%d" cy="%d" r="6" fill="%s" opacity="%s"/>' % (x, y, p["accent3"], o)
                      for x, y, o in ((140, 200, ".5"), (240, 480, ".4"), (980, 220, ".45"), (1060, 470, ".35"), (860, 110, ".4"), (300, 120, ".3")))
            + '<path d="M600 360 L820 250" stroke="%s" stroke-width="4" stroke-linecap="round" opacity=".6"/>' % p["accent"])


def world_runner(p):
    return ('<path d="M0 470 H1200 V630 H0 Z" fill="%s" opacity=".9"/>' % p["bg"]
            + '<path d="M0 470 H1200" stroke="%s" stroke-width="4" opacity=".55"/>' % p["accent"]
            + "".join('<rect x="%d" y="%d" width="%d" height="%d" fill="%s" opacity=".8"/>' % (x, y, w, 470 - y, p["bg"])
                      for x, y, w, o in ((0, 330, 80, ".95"), (80, 380, 60, ".9"), (140, 300, 70, ".95"), (1000, 350, 70, ".95"), (1070, 290, 80, ".95")))
            + "".join('<path d="M%d 300 H%d" stroke="%s" stroke-width="3" opacity=".4"/>' % (x, x + 40, p["accent3"]) for x in (200, 380, 760, 900))
            + '<circle cx="980" cy="120" r="54" fill="%s" opacity=".35"/>' % p["accent3"])


def world_basra(p):
    return ('<g opacity=".5">'
            + "".join('<path d="M0 %d Q150 %d 300 %d T600 %d T900 %d T1200 %d" fill="none" stroke="%s" stroke-width="2.5"/>'
                      % (y, y - 26, y, y, y, y - 26, p["accent2"]) for y in (440, 500, 560))
            + '</g>'
            + '<circle cx="200" cy="140" r="64" fill="%s" opacity=".3"/>' % p["accent3"]
            + "".join('<circle cx="%d" cy="%d" r="3" fill="%s" opacity=".45"/>' % (x, y, p["ink"]) for x, y in ((340, 90), (480, 60), (620, 100), (760, 70), (900, 110)) ))


def world_dukkan(p):
    return ('<g opacity=".7">'
            + "".join('<rect x="%d" y="0" width="46" height="150" fill="%s" opacity=".9"/>' % (x, p["accent"])
                      for x in range(0, 1200, 92))
            + '</g>'
            + '<rect x="0" y="150" width="1200" height="12" fill="%s"/>' % p["accent2"]
            + "".join('<rect x="%d" y="%d" width="46" height="70" rx="8" fill="%s" opacity=".55"/>' % (x, y, p["accent2"])
                      for x, y in ((120, 470), (180, 450), (240, 480), (900, 460), (960, 480), (1020, 450))))


def world_shebin(p):
    return ('<path d="M0 470 H1200 V630 H0 Z" fill="%s" opacity=".9"/>' % p["bg"]
            + "".join('<rect x="%d" y="%d" width="%d" height="%d" fill="%s" opacity=".7"/>' % (x, y, w, 470 - y, p["bg2"])
                      for x, y, w in ((0, 300, 90), (100, 250, 70), (180, 330, 80), (950, 280, 80), (1040, 330, 70)))
            + '<path d="M0 470 H1200" stroke="%s" stroke-width="4" opacity=".6"/>' % p["accent"]
            + "".join('<rect x="%d" y="500" width="80" height="8" rx="4" fill="%s" opacity=".5"/>' % (x, p["accent3"]) for x in range(60, 1200, 160)))


WORLDS = {
    "quiz": world_quiz, "tuktuk": world_tuktuk, "factory": world_factory, "mahafza": world_mahafza,
    "football": world_derby, "candy": world_candy, "word": world_word, "makalee": world_makalee,
    "defense": world_hisn, "tarneeb": world_tarneeb, "farm": world_gheit, "puzzle": world_puzzle,
    "chess": world_chess, "taula": world_taula, "survival": world_survival, "runner": world_runner,
    "basra": world_basra, "koshk": world_dukkan, "shebin": world_shebin,
}


# ---------------------------------------------------------------- covers
# A cover is one HTML page: the world + the mark drawn as SVG, the name set in
# the same Cairo display face the site ships, and a studio line. Chrome renders
# it at an exact pixel size, so the file that ships is the file that was seen.

COVER_CSS = """
* { margin:0; padding:0; box-sizing:border-box; }
html, body { width:100%; height:100%; overflow:hidden; }
body { font-family:'IBM Plex Sans Arabic','Cairo',sans-serif; -webkit-font-smoothing:antialiased; }
.cover { position:relative; width:100%; height:100%; overflow:hidden; background:{{bg}}; }
.art { position:absolute; inset:0; }
.art svg { width:100%; height:100%; display:block; }
.frame { position:absolute; inset:18px; border:1px solid {{accent}}33; border-radius:6px; pointer-events:none; }
.studio { position:absolute; top:34px; right:40px; display:flex; align-items:center; gap:10px;
          font-size:15px; letter-spacing:.24em; color:{{ink}}; opacity:.82; text-transform:uppercase; }
.studio b { font-weight:700; letter-spacing:.2em; }
.studio i { display:block; width:26px; height:1px; background:{{accent}}; }
.text { position:absolute; display:flex; flex-direction:column; }
.kicker { font-size:15px; letter-spacing:.18em; text-transform:uppercase; color:{{accent}}; font-weight:600; }
.name { font-family:'Cairo',sans-serif; font-weight:700; color:{{ink}}; line-height:1.06;
        width:100%; white-space:normal; overflow-wrap:break-word; }
.name span { color:{{accent}}; }
.en { font-family:'Cairo',sans-serif; font-weight:700; letter-spacing:.30em; color:{{ink}}; opacity:.72; }
.tag { color:{{ink}}; opacity:.82; }
.rule { width:74px; height:4px; border-radius:2px; background:{{accent}}; }
.chips { display:flex; gap:10px; flex-wrap:wrap; }
.chip { font-size:15px; font-weight:600; padding:7px 14px; border-radius:999px;
        border:1px solid {{accent}}55; color:{{ink}}; background:{{accent}}1a; }
.chip--solid { background:{{accent}}; color:{{bg}}; border-color:{{accent}}; }
.scrim-w { position:absolute; inset:0;
           background:linear-gradient(270deg, {{bg}} 0%, {{bg}} 34%, {{bg}}e6 48%, {{bg}}00 72%); }
.scrim-p { position:absolute; inset:0;
           background:linear-gradient(180deg, {{bg}}00 40%, {{bg}}cc 66%, {{bg}} 78%); }
"""


def _fill(tmpl, values):
    out = tmpl
    for k, v in values.items():
        out = out.replace("{{" + k + "}}", str(v))
    return out


def _defs(p, uid):
    return (
        '<defs>'
        '<linearGradient id="bg%(u)s" x1="0" y1="0" x2="0.4" y2="1">'
        '<stop offset="0" stop-color="%(bg2)s"/><stop offset="1" stop-color="%(bg)s"/></linearGradient>'
        '<radialGradient id="glow%(u)s" cx="0.5" cy="0.5" r="0.5">'
        '<stop offset="0" stop-color="%(accent)s" stop-opacity="0.34"/>'
        '<stop offset="1" stop-color="%(accent)s" stop-opacity="0"/></radialGradient>'
        '<radialGradient id="glow2%(u)s" cx="0.5" cy="0.5" r="0.5">'
        '<stop offset="0" stop-color="%(accent2)s" stop-opacity="0.26"/>'
        '<stop offset="1" stop-color="%(accent2)s" stop-opacity="0"/></radialGradient>'
        '<linearGradient id="fade%(u)s" x1="0" y1="0" x2="0" y2="1">'
        '<stop offset="0" stop-color="%(bg)s" stop-opacity="0"/>'
        '<stop offset="1" stop-color="%(bg)s" stop-opacity="0.9"/></linearGradient>'
        '</defs>'
    ) % dict(p, u=uid)


def cover_art(game, w, h, uid="a", portrait=False):
    """The full-bleed art layer for a cover (SVG markup, no wrapper)."""
    p = game["palette"]
    world = WORLDS[game["id"]](p)
    mark = MARKS[game["mark"]](p)
    if portrait:
        # the world keeps its 1200x630 frame and is cropped to the middle, so the
        # hero sits on the centre line of the box instead of running off an edge
        mx, my, ms = 600.0, 92.0, 300.0
    else:
        mx, my, ms = w * 0.235, h * 0.20, h * 0.60
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" preserveAspectRatio="xMidYMid slice" fill="none">'
        + _defs(p, uid) +
        '<rect width="1200" height="630" fill="url(#bg%(u)s)"/>' % {"u": uid} +
        '<circle cx="%(x)d" cy="%(y)d" r="%(r)d" fill="url(#glow%(u)s)"/>' % {"x": int(mx), "y": int(my + ms / 2), "r": int(h * 0.85), "u": uid} +
        '<circle cx="%(x)d" cy="%(y)d" r="%(r)d" fill="url(#glow2%(u)s)"/>' % {"x": int(w * 0.88), "y": int(h * 0.12), "r": int(h * 0.62), "u": uid} +
        world +
        '<g transform="translate(%f %f) scale(%f)">%s</g>' % (mx - ms / 2, my, ms / 100.0, mark) +
        '<rect width="1200" height="630" fill="url(#fade%(u)s)" opacity="0.22"/>' % {"u": uid} +
        '</svg>'
    )


def _name_size(name, box_w, cap):
    """Fit the Arabic title: Cairo 700 runs about 0.58em a glyph. The title may
    break at a space, so the widest word is what has to fit."""
    widest = max([len(w) for w in name.split()] or [len(name)])
    return int(min(cap, (box_w * 0.96) / (widest * 0.58)))


def cover_html(game, w, h, mode="wide"):
    p = game["palette"]
    portrait = mode != "wide"
    art = cover_art(game, w, h, portrait=portrait)
    stages, genre = game["stages"]["ar"], game["genre_ar"]
    if not portrait:
        art_h = "100%"
        panel_style = ("right:0; top:0; bottom:0; width:54%%;"
                       "background:linear-gradient(270deg,%s 0%%,%s 84%%,%s00 100%%);"
                       % (p["bg"], p["bg"], p["bg"]))
        text_style = "right:64px; top:86px; bottom:112px; width:44%; justify-content:center;"
        studio_style = "top:auto; bottom:34px; right:64px;"
        name_size = _name_size(game["ar"], w * 0.44, h * 0.185)
        en_size, tag_size, kicker_size = int(h * 0.050), int(h * 0.042), int(h * 0.029)
        gap = int(h * 0.028)
        scrim = "scrim-w"
    else:
        art_h = "56%"
        panel_style = ("left:0; right:0; bottom:0; height:44%%; background:%s;"
                       "border-top:2px solid %s;" % (p["bg"], p["accent"]))
        text_style = "right:48px; left:48px; bottom:40px;"
        studio_style = "top:26px; right:40px;"
        name_size = _name_size(game["ar"], w - 96, w * 0.135)
        en_size, tag_size, kicker_size = int(w * 0.046), int(w * 0.038), int(w * 0.027)
        gap = int(w * 0.016)
        scrim = "scrim-p"
    TMPL = """<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>@font-face{font-family:'Cairo';src:url('file://{{root}}/fonts/cairo-arabic.woff2') format('woff2');font-weight:700;font-display:block;}
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://{{root}}/fonts/plex-arabic-600.woff2') format('woff2');font-weight:600;font-display:block;}
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://{{root}}/fonts/plex-arabic-400.woff2') format('woff2');font-weight:400;font-display:block;}
{{css}}</style></head><body>
<div class="cover">
  <div class="art" style="height:{{art_h}}">{{art}}</div>
  <div class="{{scrim}}"></div>
  <div class="panel" style="{{panel_style}}"></div>
  <div class="studio" style="{{studio_style}}"><i></i><span>TANTAWE GAMES</span></div>
  <div class="text" style="{{text_style}}">
    <p class="kicker" style="font-size:{{kicker_size}}px;margin-bottom:{{gap}}px">{{genre}}</p>
    <h1 class="name" style="font-size:{{name_size}}px">{{name}}</h1>
    <p class="en" style="font-size:{{en_size}}px;margin-top:{{gap2}}px">{{en}}</p>
    <p class="tag" style="font-size:{{tag_size}}px;margin-top:{{gap}}px">{{tag}}</p>
    <div class="rule" style="margin:{{gap}}px 0"></div>
    <div class="chips"><span class="chip chip--solid">{{stages}}</span><span class="chip">{{genre2}}</span></div>
  </div>
</div></body></html>"""
    return _fill(TMPL, {
        "root": ROOT, "css": _fill(COVER_CSS, p), "art": art, "scrim": scrim, "art_h": art_h,
        "panel_style": panel_style, "text_style": text_style, "studio_style": studio_style,
        "gap": gap, "gap2": int(gap * 0.4),
        "name_size": name_size, "en_size": en_size, "tag_size": tag_size, "kicker_size": kicker_size,
        "name": game["ar"], "en": game["en"], "tag": game["tag_ar"],
        "stages": stages, "genre": genre, "genre2": game["en"],
    })
