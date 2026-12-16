#!/usr/bin/env python3
"""Keep every place that states a level count in step with the level table.

The level table in games/candy/game.js is the only source of truth: this script
counts its entries and rewrites the numbers that appear in the game's meta tags,
its JSON-LD block and the games card in data/games.json. Run it after touching
the table, and never type a level count by hand.

    python3 scripts/sync_game_levels.py            # rewrite in place
    python3 scripts/sync_game_levels.py --check    # exit 1 if something is stale
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAME_JS = ROOT / "games/candy/game.js"
GAME_HTML = ROOT / "games/candy/index.html"
GAMES_JSON = ROOT / "data/games.json"

AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def level_count():
    src = GAME_JS.read_text(encoding="utf-8")
    m = re.search(r"var LEVELS = \[(.*?)\n  \];", src, re.S)
    if not m:
        raise SystemExit("sync_game_levels: could not find the LEVELS table")
    return len(re.findall(r"^\s{4}\{ moves:", m.group(1), re.M))


def patch_arabic(text, n):
    # "١٥ مستوى" / "15 مستوى" anywhere in a sentence
    return re.sub(r"[0-9\u0660-\u0669]+\s*مستوى", "%s مستوى" % str(n).translate(AR_DIGITS), text)


def patch_english(text, n):
    return re.sub(r"\b[0-9]+\s+levels\b", "%d levels" % n, text)


def main():
    n = level_count()
    check = "--check" in sys.argv
    stale = []

    html = GAME_HTML.read_text(encoding="utf-8")
    new_html = patch_arabic(html, n)
    if new_html != html:
        stale.append("games/candy/index.html")
        if not check:
            GAME_HTML.write_text(new_html, encoding="utf-8")

    raw = GAMES_JSON.read_text(encoding="utf-8")
    data = json.loads(raw)
    items = data if isinstance(data, list) else data.get("games", data)
    changed = False
    for g in items:
        if g.get("id") != "halwa":
            continue
        for key in ("summary", "description"):
            block = g.get(key)
            if isinstance(block, dict):
                for lang, text in list(block.items()):
                    if not isinstance(text, str):
                        continue
                    fixed = patch_english(patch_arabic(text, n), n)
                    if fixed != text:
                        block[lang] = fixed
                        changed = True
    if changed:
        stale.append("data/games.json")
        if not check:
            indent = 2 if "\n  " in raw[:200] else None
            GAMES_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8")

    if check and stale:
        print("stale level counts in: %s (levels=%d)" % (", ".join(stale), n))
        return 1
    print("levels=%d, %s" % (n, "updated " + ", ".join(stale) if stale else "already in step"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
