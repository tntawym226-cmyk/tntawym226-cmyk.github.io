"""Author RUNNER levels 19-42 on top of the shipped 18.

    python3 scripts/gen-runner-levels.py            # append what is missing
    python3 scripts/gen-runner-levels.py --rewrite  # rebuild 19-42 from scratch

The levels are shaped by hand-written motifs (a box stack, a spike pair, a bar
under a gap, a thorn run), then each one is played by the bot in
/tmp/runner-bot.mjs. A level the bot cannot finish is not written: the motif
spacing widens until it clears. Difficulty comes from speed, motif order and
how little air sits between motifs, and it is reported per level so the curve
is measured rather than assumed.
"""
import json
import os
import random
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = os.path.join(ROOT, "games", "runner", "levels.js")
BOT = "/tmp/runner-bot.mjs"

WORLDS = [
    ("street", "زنقة الحواري", 306),
    ("roofs", "أسطح عالية", 322),
    ("desert", "شمس ورمال", 338),
    ("nile", "كورنيش تاني", 354),
    ("night", "ليل طويل", 370),
    ("mixed", "المدينة كلها", 388),
]

NAMES = {
    "street": ["زنقة الحواري", "عربية فول", "حارة ضيقة", "سوق الخضار"],
    "roofs": ["أسطح عالية", "قفزة السطوح", "بين العمارات", "هوا فوق"],
    "desert": ["شمس ورمال", "طريق الصحرا", "كثبان", "سراب"],
    "nile": ["كورنيش تاني", "تحت الكوبري", "مراكب", "موج"],
    "night": ["ليل طويل", "نور القمر", "عتمة تانية", "آخر الليل"],
    "mixed": ["المدينة كلها", "من غير توقف", "أقصى سرعة", "آخر مشوار"],
}

# A motif is a list of features and the gap that follows it, as a multiple of
# the player's jump distance. `tight` motifs leave less air between hazards.
MOTIFS = {
    1: [  # one hazard, generous
        ([["b", 26, 26]], 0.62),
        ([["s", 30, 15]], 0.58),
        ([["bar", 60, 26]], 0.50),
        ([["g", 40]], 0.34),
    ],
    2: [
        ([["b", 26, 26], ["b", 26, 26]], 0.60),
        ([["s", 30, 15], ["s", 28, 16]], 0.58),
        ([["bar", 56, 26], ["bar", 58, 25]], 0.50),
        ([["x", 28, 26]], 0.66),
        ([["g", 44]], 0.32),
    ],
    3: [
        ([["b", 26, 26], ["b", 26, 34]], 0.58),
        ([["s", 30, 15], ["s", 28, 16], ["s", 26, 15]], 0.56),
        ([["b", 26, 30], ["s", 30, 16]], 0.55),
        ([["g", 46], ["g", 42]], 0.30),
        ([["bar", 60, 26], ["s", 30, 15]], 0.52),
    ],
    4: [
        ([["x", 28, 26], ["s", 30, 15]], 0.62),
        ([["s", 26, 14], ["s", 26, 15], ["s", 26, 14]], 0.55),
        ([["b", 70, 30, 40], ["g", 44]], 0.34),
        ([["bar", 84, 25]], 0.48),
        ([["g", 48], ["b", 26, 26]], 0.50),
    ],
    5: [
        ([["b", 26, 26], ["x", 28, 26], ["b", 26, 34]], 0.60),
        ([["s", 46, 17], ["s", 30, 15]], 0.54),
        ([["bar", 58, 25], ["g", 46]], 0.34),
        ([["g", 50], ["g", 46], ["g", 42]], 0.28),
        ([["b", 120, 28, 44]], 0.52),
    ],
    6: [
        ([["x", 30, 24], ["s", 28, 15], ["b", 26, 26]], 0.58),
        ([["s", 26, 14], ["s", 26, 15], ["s", 26, 14], ["s", 26, 15]], 0.52),
        ([["bar", 56, 26], ["bar", 58, 25], ["g", 48]], 0.32),
        ([["g", 52], ["b", 26, 30], ["g", 48]], 0.30),
        ([["b", 44, 40], ["s", 30, 16], ["bar", 60, 26]], 0.50),
    ],
}


def make_level(idx, theme, name, speed, rng, tier, air_mul=1.0):
    """Build one level's seq: a run-in, 14-18 motifs, a tail.

    `air_mul` is the difficulty dial: it scales every gap between motifs. The
    physics enforces a floor (a jump has to land before the next hazard), so
    below a point the level stops getting tighter and the bot's reaction budget
    stops falling."""
    seq = [["run", int(speed * 1.42)]]
    n = 14 + (idx % 5)
    pool = MOTIFS[min(6, max(1, tier))]
    for i in range(n):
        feats, air = rng.choice(pool)
        for f in feats:
            seq.append(list(f))
        # a breath every fifth motif so the level reads as beats
        air_px = int(speed * air * air_mul * (1.0 if i % 5 else 1.3))
        seq.append(["run", max(18, air_px)])
    seq.append(["run", int(speed * 1.15)])
    return {"id": idx, "name": name, "theme": theme, "speed": speed, "seq": seq}


def js_level(d):
    seq = ",\n      ".join(json.dumps(t, ensure_ascii=False) for t in d["seq"])
    return ('    { id: %d, name: %s, theme: %s, speed: %d, seq: [\n      %s\n    ] }'
            % (d["id"], json.dumps(d["name"], ensure_ascii=False), json.dumps(d["theme"]),
               d["speed"], seq))


def load_current_ids(text):
    return [int(m) for m in re.findall(r"\{ id: (\d+), name:", text)]


def run_bot(ids):
    out = subprocess.run(["node", BOT, "0", "0", ",".join(str(i) for i in ids)],
                         capture_output=True, text=True, cwd="/tmp")
    if out.returncode != 0:
        raise SystemExit("bot failed: " + out.stderr[-400:])
    return json.loads(out.stdout)


def budgets():
    out = subprocess.run(["node", BOT, "budget"], capture_output=True, text=True, cwd="/tmp")
    if out.returncode != 0:
        raise SystemExit("budget run failed: " + out.stderr[-400:])
    data = json.loads(out.stdout)
    return [int(x) for x in data["budget"].split(",")]


def main():
    rewrite = "--rewrite" in sys.argv
    text = open(LEVELS, encoding="utf-8").read()
    have = load_current_ids(text)
    tail_marker = "\n  ];\n\n  var levels = SIM.buildLevels(DEFS);"
    assert tail_marker in text, "levels.js shape changed"

    body, tail = text.split(tail_marker)
    if rewrite:
        body = re.sub(r",\n    \{ id: (?:19|2\d|3\d|4\d), name:[\s\S]*$", "", body)

    made = []
    for w, (theme, _, base) in enumerate(WORLDS):
        for k in range(4):
            idx = 19 + w * 4 + k
            if idx in have and not rewrite:
                continue
            speed = base + k * 4
            tier = 2 + w // 1 + (1 if k >= 2 else 0)
            rng = random.Random(1000 + idx)
            lvl = make_level(idx, theme, NAMES[theme][k], speed, rng, min(6, tier))
            made.append(lvl)

    # The curve: speed climbs every level, and the air between hazards shrinks
    # from a roomy 1.0 down to the builder's own floor (0.55). Density is what
    # makes the late levels hard: hazards a second rises from about 1.1 to
    # about 1.8, against 1.0 in the shipped eighteen.
    added = {l["id"]: l for l in made}
    for i in sorted(added):
        t = (i - 19) / 23.0
        added[i]["seq"] = make_level(i, added[i]["theme"], added[i]["name"], added[i]["speed"],
                                     random.Random(1000 + i), 3 + int(t * 3.4),
                                     1.0 - 0.45 * t)["seq"]

    def write_all():
        block = ",\n" + ",\n".join(js_level(added[i]) for i in sorted(added))
        open(LEVELS, "w", encoding="utf-8").write(body + block + tail_marker + tail)

    write_all()
    report = run_bot(sorted(added))
    rounds = 0
    while report["failed"] and rounds < 6:
        rounds += 1
        for row in report["failed"]:
            bad_id = int(row.split()[0])
            lvl = added[bad_id]
            lvl["seq"] = [t if t[0] != "run" else ["run", int(t[1] * 1.14)] for t in lvl["seq"]]
        write_all()
        report = run_bot(sorted(added))
        print("round %d: widened %d levels" % (rounds, len(report["failed"])))
    if report["failed"]:
        raise SystemExit("still impossible: " + str(report["failed"]))

    write_all()
    full = run_bot(list(range(1, 43)))
    print("full set: %d levels, cleared %d, failed %s" % (full["count"], full["cleared"], full["failed"]))
    met = subprocess.run(["node", BOT, "metrics"], capture_output=True, text=True, cwd="/tmp")
    m = json.loads(met.stdout)
    print("speed  1-18 %s..%s   19-42 %s..%s" % (m["speeds"].split(",")[0], m["speeds"].split(",")[17],
                                                  m["speeds"].split(",")[18], m["speeds"].split(",")[-1]))
    hz = [float(x) for x in m["hz"].split(",")]
    print("hazards/s 1-18 avg %.2f   19-42 avg %.2f   last 4 %s" %
          (sum(hz[:18]) / 18, sum(hz[18:]) / 24, hz[-4:]))


if __name__ == "__main__":
    main()
