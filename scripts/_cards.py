#!/usr/bin/env python3
"""Render the og/ share cards in batches, so a slow Chrome never times out one run.

    python3 scripts/_cards.py 14      # render up to 14 cards that are out of date
"""
import os, sys, importlib.util, glob

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location("b", os.path.join(HERE, "build.py"))
b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)

games = b.load("games.json")["games"]
software = b.load("software.json")["software"]
articles = sorted([a for a in b.load("articles.json")["articles"] if a.get("date")],
                  key=lambda a: a["date"], reverse=True)

stamp = os.path.join(HERE, ".cards-stamp")
if not os.path.exists(stamp):
    open(stamp, "w").write("1")
st = os.path.getmtime(stamp)

cards = {"site": ("برمجيات · ألعاب · مقالات", "محمد طنطاوي",
                  "ببني برامج وألعاب بالعربي، وبكتب أخبار ورياضة ومقالات.",
                  "محمد طنطاوي · TANTAWE", "Software, games and writing", None)}
for g in games:
    cards["game-" + b.safe_id(g["id"])] = (
        "%s · %s" % (g["kind"]["ar"], g["status"]["ar"]) if g.get("status") else g["kind"]["ar"],
        g["title"]["ar"], g["summary"]["ar"], "العب من المتصفح", g["title"]["en"], g.get("image"))
for s in software:
    cards["software-" + b.safe_id(s["id"])] = (s["kind"]["ar"], s["title"]["ar"], s["summary"]["ar"],
                                               "TANTAWE · البرامج", s["title"]["en"], None)
for a in articles:
    cat = b.CATS.get(a.get("category"), {"ar": a.get("category") or "", "en": ""})
    t_ar = a["title"].get("ar") or a["title"].get("en") or str(a["id"])
    cards["article-" + b.safe_id(a["id"])] = (
        "%s · %s" % (cat["ar"], b.date_ar(a["date"])), t_ar,
        a["summary"].get("ar") or a["summary"].get("en") or "",
        "TANTAWE · المقالات", a["title"].get("en") or t_ar, None)

limit = int(sys.argv[1]) if len(sys.argv) > 1 else 12
done = 0
for name, (kicker, title, desc, fa, fe, photo) in cards.items():
    out = os.path.join(b.OG_DIR, name + ".png")
    if os.path.exists(out) and os.path.getmtime(out) >= st:
        continue
    b.render_card(b.card_html(kicker, title, desc, fa, fe, photo), out)
    done += 1
    if done >= limit:
        break
left = sum(1 for n in cards if not (os.path.exists(os.path.join(b.OG_DIR, n + ".png"))
                                    and os.path.getmtime(os.path.join(b.OG_DIR, n + ".png")) >= st))
print("rendered", done, "left", left)
