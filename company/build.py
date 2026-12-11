#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""الشركة — one phone screen: who is working on what, what each one finished last,
and who is waiting on the owner.

data.json is the source of truth. This script reads it and writes index.html.
Run:  python3 company/build.py
"""
import json
import os
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data.json")
OUT = os.path.join(HERE, "index.html")

CAIRO = timezone(timedelta(hours=2))
MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
          "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]

STATUS = {
    "working": "شغال",
    "done": "خلص",
    "waiting": "مستني ردك",
    "quiet": "مفيش حركة",
    "idle": "واقف",
}

WORDS = {0: "مفيش", 1: "واحد", 2: "اتنين", 3: "تلاتة", 4: "أربعة", 5: "خمسة",
         6: "ستة", 7: "سبعة", 8: "تمانية", 9: "تسعة", 10: "عشرة"}


def summary_line(roles):
    """One line under the refresh time: what the counts mean in his terms.

    Every state is counted on its own, because they mean different things. A
    page that shows nobody working without saying why reads as a company that
    stopped, so the zero case explains itself.
    """
    n = {k: sum(1 for r in roles if r["status"] == k)
         for k in ("working", "done", "waiting", "quiet", "idle")}
    w, d, k, q, b = n["working"], n["done"], n["waiting"], n["quiet"], n["idle"]

    phrases = []
    if w:
        phrases.append("%s شغال" % WORDS.get(w, w))
    if d:
        phrases.append("%s خلّصوا اللي عليهم" % WORDS.get(d, d))
    if q:
        phrases.append("واحد مفيش حركة عليه" if q == 1
                       else "%s مفيش حركة عليهم" % WORDS.get(q, q))
    if k:
        phrases.append("واحد مستنيك" if k == 1
                       else "%s مستنيينك" % WORDS.get(k, k))
    if b:
        phrases.append("واحد واقف على حاجة ماسكة" if b == 1
                       else "%s واقفين على حاجة ماسكة" % WORDS.get(b, b))

    if not phrases:
        return "مفيش أدوار على الصفحة."
    body = "، و".join(phrases) + "."
    if w == 0:
        head = "مفيش حاجة شغالة دلوقتي"
        if q == 0:
            head += "، وكل اللي كان شغال خلّص اللي عليه ومستني الشغل الجاي"
        return head + ". " + body
    return "دلوقتي: " + body


def when(iso, now):
    """4:03 م / أمس 5:39 م / 10 ديسمبر 5:39 م"""
    dt = datetime.fromisoformat(iso).astimezone(CAIRO)
    h = dt.hour % 12 or 12
    clock = "%d:%02d %s" % (h, dt.minute, "ص" if dt.hour < 12 else "م")
    today = now.date()
    if dt.date() == today:
        return clock
    if dt.date() == today - timedelta(days=1):
        return "أمس " + clock
    return "%d %s %s" % (dt.day, MONTHS[dt.month - 1], clock)


STALE_HOURS = 24


def settle(roles, now):
    """A card that has not moved for a whole day cannot keep saying شغال.

    The times are read by the owner, so a morning timestamp on a card that
    claims to be working is a small lie. A role silent for a day is not
    finished either - a film can take two days - so it gets its own state,
    «مفيش حركة», with a line saying when it last moved.
    """
    for r in roles:
        dt = datetime.fromisoformat(r["updated"]).astimezone(CAIRO)
        r["_age_hours"] = (now - dt).total_seconds() / 3600.0
        r["_stale"] = r["_age_hours"] >= STALE_HOURS
        if r["_stale"] and r["status"] == "working":
            r["status"] = "quiet"
    return roles


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


PRINT_CSS = """
/* 100 x 210 mm, the size his ERP guide was built at: readable at phone width */
@page { size: 100mm 210mm; margin: 8mm 7mm; }
*{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { background: #fff !important; }
body { padding: 0 !important; }
.wrap { max-width: none !important; padding: 0 !important; }
.top { padding: 0 0 8px; break-after: avoid; page-break-after: avoid; }
h1 { font-size: 19pt; }
.sub { font-size: 9pt; }
.live { font-size: 8.5pt; }
.summary { font-size: 9pt; margin-top: 6px; }
.asks { break-inside: avoid; page-break-inside: avoid; margin: 4px 0 12px; }
.ask { break-inside: avoid; page-break-inside: avoid; }
.ask-title { font-size: 11.5pt; }
.ask-why { font-size: 8.5pt; }
.ask-who { font-size: 8pt; }
.team-h { font-size: 9pt; margin: 0 0 6px; break-after: avoid; page-break-after: avoid; }
.roster { gap: 6px; }
.card { break-inside: avoid; page-break-inside: avoid; padding: 9px 11px; }
.card h3 { font-size: 12.5pt; }
.scope { font-size: 8.5pt; }
.doing { font-size: 10pt; margin-top: 4px; }
.stamp, .stale { font-size: 8pt; }
.pill { font-size: 8pt; padding: 2px 8px; }
.done { font-size: 8pt; margin-top: 5px; padding-top: 5px; }
.done li { margin-bottom: 2px; }
.legend { font-size: 8pt; margin-top: 12px; break-inside: avoid; }
.foot { font-size: 8pt; margin-top: 8px; }
"""


def build(board_out=None, private_data=None, print_mode=False):
    """Public page by default; the owner's full board only when asked.

    The public page carries the work, never his own queue: a card whose
    blocker is something only he can do is dropped here, so forgetting to
    move it cannot leak his to-dos onto the open web.
    """
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    now = datetime.now(CAIRO)
    board = board_out is not None

    roles = settle(data["roles"], now)
    if board:
        if not private_data or not os.path.exists(private_data):
            raise SystemExit("board build needs --private-data pointing at the owner file")
        with open(private_data, encoding="utf-8") as f:
            priv = json.load(f)
        roles = settle(roles + priv["roles"], now)
        roles.sort(key=lambda r: r.get("order", 99))
        asks_data = priv.get("asks", [])
        updated = when(priv.get("updated", data["updated"]), now)
    else:
        roles = [r for r in roles if r["status"] != "waiting"]
        asks_data = []
        updated = when(data["updated"], now)

    waiting = [r for r in roles if r["status"] == "waiting"]

    asks = ""
    for a in asks_data:
        asks += (
            '<li class="ask">'
            '<p class="ask-who">%s</p>'
            '<p class="ask-title">%s</p>'
            '<p class="ask-why">%s</p>'
            '</li>' % (esc(a["role"]), esc(a["title"]), esc(a["why"]))
        )

    cards = ""
    for r in roles:
        st = r["status"]
        items = []
        for x in r.get("finished", [])[:3]:
            # Every line phrased as done must carry its proof in the data.
            # A plain string has nowhere to put one, so it is refused here
            # rather than published on trust.
            if not isinstance(x, dict) or not x.get("text"):
                raise SystemExit("company/data.json: %s has a finished line with no text/proof: %r"
                                 % (r["key"], x))
            if not x.get("proof"):
                raise SystemExit("company/data.json: %s finished line has no proof: %r"
                                 % (r["key"], x.get("text")))
            t = esc(x["text"])
            if x.get("url"):
                t = '<a href="%s" rel="noopener">%s</a>' % (esc(x["url"]), t)
            items.append("<li>%s</li>" % t)
        done = "".join(items)
        done_block = '<ul class="done">%s</ul>' % done if done else ""
        stale_note = ""
        if r.get("_stale") and st in ("quiet", "waiting"):
            stale_note = ('<p class="stale">مفيش حركة على الدور ده من %s</p>'
                          % when(r["updated"], now))
        cards += (
            '<li class="card st-%s" id="%s">'
            '<div class="head">'
            '<h3>%s</h3>'
            '<span class="pill">%s</span>'
            '</div>'
            '<p class="scope">%s</p>'
            '<p class="doing">%s</p>'
            '<p class="stamp">آخر تحديث %s</p>'
            '%s%s'
            '</li>'
        ) % (st, r["key"], esc(r["name"]), STATUS[st], esc(r["scope"]),
             esc(r["doing"]), when(r["updated"], now), stale_note, done_block)

    summary = summary_line(roles)
    if board:
        legend = ('<b>شغال</b> بيشتغل دلوقتي · <b>خلص</b> خلّص اللي عليه · '
                  '<b>مستني ردك</b> واقف على حاجة منك · '
                  '<b>مفيش حركة</b> عليه من فترة ولسه ما خلصش · '
                  '<b>واقف</b> الشغل واقف على حاجة ماسكة')
        sub = "مين شغال على إيه، وآخر حاجة خلّصها، ومين مستني منك"
    else:
        legend = ('<b>شغال</b> بيشتغل دلوقتي · <b>خلص</b> خلّص اللي عليه · '
                  '<b>مفيش حركة</b> عليه من فترة ولسه ما خلصش · '
                  '<b>واقف</b> الشغل واقف دلوقتي')
    sub = "مين شغال على إيه، وآخر حاجة خلّصها"
    asks_count = len(asks_data)  # count the asks themselves, not the waiting roles
    asks_block = ""
    if asks:
        asks_block = (
            '<section class="asks" aria-labelledby="asks-h">'
            '<h2 id="asks-h">مستني منك<span class="count">%d</span></h2>'
            '<ul>%s</ul>'
            '</section>'
        ) % (asks_count, asks)

    html = """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>الشركة — مين شغال على إيه | TANTAWE</title>
<meta name="description" content="شاشة واحدة: مين شغال على إيه، وآخر حاجة خلّصها كل دور.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#FAF8F3">
<meta name="color-scheme" content="light">
<meta name="author" content="Mohamed Tantawe">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/fonts.css">
<style>
:root{
  --bg:#FAF8F3; --card:#FFFFFF; --ink:#0F1115; --ink-soft:#3A362E; --muted:#6F6A5F;
  --accent:#1D4ED8; --accent-2:#1E40AF; --accent-wash:rgba(29,78,216,.07);
  --line:rgba(15,17,21,.10); --line-strong:rgba(15,17,21,.16);
  --ok:#0F1115;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{
  margin:0; background:var(--bg); color:var(--ink);
  font-family:'IBM Plex Sans Arabic',system-ui,-apple-system,'Segoe UI',sans-serif;
  font-size:16px; line-height:1.6;
  padding:0 0 calc(28px + env(safe-area-inset-bottom));
}
.wrap{max-width:520px; margin:0 auto; padding:0 16px}

/* ---------- header ---------- */
.top{padding:22px 0 14px; display:flex; align-items:flex-start; gap:12px}
.mark{width:30px;height:30px;color:var(--accent);flex:0 0 auto;margin-top:4px}
.titles{flex:1 1 auto;min-width:0}
h1{
  font-family:'Almarai','IBM Plex Sans Arabic',sans-serif; font-weight:700;
  font-size:27px; line-height:1.2; margin:0; letter-spacing:-.2px;
}
.sub{margin:4px 0 0; font-size:13.5px; color:var(--muted); line-height:1.5}
.live{
  display:inline-flex; align-items:center; gap:7px; margin-top:10px;
  font-size:12.5px; color:var(--ink-soft); font-weight:500;
  background:#fff; border:1px solid var(--line); border-radius:999px;
  padding:5px 11px;
}
.dot{width:7px;height:7px;border-radius:50%;background:var(--accent);flex:0 0 auto}

/* ---------- what the counts mean ---------- */
.summary{
  margin:9px 0 0; font-size:13px; line-height:1.65; color:var(--ink-soft);
  padding-inline-start:10px; border-inline-start:2px solid var(--accent);
}

/* ---------- waiting on him ---------- */
.asks{margin:6px 0 22px; background:var(--accent); color:#fff; border-radius:16px;
  padding:14px 16px 6px; box-shadow:0 12px 30px -18px rgba(29,78,216,.75)}
.asks h2{
  margin:0 0 4px; font-family:'Almarai',sans-serif; font-weight:700;
  font-size:16px; display:flex; align-items:center; gap:8px;
}
.asks .count{
  font-family:'IBM Plex Sans Arabic',sans-serif; font-size:12px; font-weight:500;
  background:rgba(255,255,255,.22); border-radius:999px; padding:1px 8px;
}
.asks ul{list-style:none;margin:0;padding:0}
.ask{padding:11px 0 12px; border-top:1px solid rgba(255,255,255,.22)}
.ask:first-child{border-top:0}
.ask p{margin:0}
.ask-who{font-size:11.5px; opacity:.82; letter-spacing:.2px}
.ask-title{font-family:'Almarai',sans-serif; font-weight:700; font-size:16px; margin-top:1px !important}
.ask-why{font-size:12.5px; opacity:.88; margin-top:2px !important; line-height:1.5}

/* ---------- roster ---------- */
.team-h{
  font-family:'Almarai',sans-serif; font-size:13px; font-weight:700; color:var(--muted);
  margin:0 0 10px; letter-spacing:.2px;
}
.roster{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.card{
  background:var(--card); border:1px solid var(--line); border-radius:14px;
  padding:13px 15px 12px; position:relative; overflow:hidden;
}
.card .head{display:flex; align-items:center; gap:10px}
.card h3{
  font-family:'Almarai',sans-serif; font-weight:700; font-size:17px; margin:0;
  flex:1 1 auto; min-width:0;
}
.pill{
  flex:0 0 auto; font-size:11.5px; font-weight:500; border-radius:999px;
  padding:3px 10px; line-height:1.5; white-space:nowrap;
}
.st-working .pill{background:var(--accent-wash); color:var(--accent-2); border:1px solid rgba(29,78,216,.22)}
.st-done .pill{background:#F1EFE9; color:var(--ink-soft); border:1px solid var(--line)}
.st-quiet .pill{background:transparent; color:var(--muted); border:1px dashed var(--line-strong)}
.st-idle .pill{background:#F1EFE9; color:var(--muted); border:1px solid var(--line)}
.st-waiting .pill{background:var(--accent); color:#fff; border:1px solid var(--accent)}
.st-waiting{border-color:rgba(29,78,216,.35); background:#FBFCFF}
.st-waiting::before{
  content:""; position:absolute; inset-inline-start:0; top:0; bottom:0; width:3px;
  background:var(--accent);
}
.scope{margin:2px 0 0; font-size:12px; color:var(--muted)}
.doing{margin:8px 0 0; font-size:15px; color:var(--ink); line-height:1.62}
.stamp{margin:7px 0 0; font-size:11.5px; color:var(--muted)}
.stale{margin:5px 0 0; font-size:12px; color:var(--accent); line-height:1.5}
.done{
  list-style:none; margin:9px 0 0; padding:9px 0 0; border-top:1px solid var(--line);
  font-size:12.5px; color:var(--ink-soft); line-height:1.6;
}
.done li{position:relative; padding-inline-start:13px; margin:0 0 4px}
.done li:last-child{margin-bottom:0}
.done a{color:inherit;text-decoration:underline;text-decoration-thickness:1px;
  text-underline-offset:3px;text-decoration-color:currentColor}
.done a:hover{color:var(--accent)}
.done li::before{
  content:""; position:absolute; inset-inline-start:2px; top:9px;
  width:4px; height:4px; border-radius:50%; background:var(--muted); opacity:.6;
}

/* ---------- footer ---------- */
.legend{
  margin:22px 0 0; padding:12px 14px; border:1px dashed var(--line-strong);
  border-radius:12px; font-size:12px; color:var(--muted); line-height:1.75;
}
.legend b{color:var(--ink-soft); font-weight:500}
.foot{
  margin:16px 0 0; display:flex; align-items:center; justify-content:space-between;
  gap:12px; font-size:12.5px; color:var(--muted);
}
.foot a{color:var(--accent); text-decoration:none; font-weight:500}
</style>
</head>
<body>
<main class="wrap">

  <header class="top">
    <svg class="mark" viewBox="0 0 240 240" fill="none" aria-hidden="true" focusable="false">
      <g stroke="currentColor" stroke-width="6" vector-effect="non-scaling-stroke">
        <rect x="46" y="46" width="148" height="148"/>
        <rect x="46" y="46" width="148" height="148" transform="rotate(45 120 120)"/>
        <circle cx="120" cy="120" r="108"/>
      </g>
      <path d="M120 110.5 L129.5 120 L120 129.5 L110.5 120 Z" fill="currentColor"/>
    </svg>
    <div class="titles">
      <h1>الشركة</h1>
      <p class="sub">__SUB__</p>
      <span class="live"><span class="dot" aria-hidden="true"></span>آخر تحديث __UPDATED__</span>
      <p class="summary">__SUMMARY__</p>
    </div>
  </header>

  __ASKS__

  <h2 class="team-h">الفريق</h2>
  <ul class="roster">
__CARDS__
  </ul>

  <p class="legend">__LEGEND__</p>

  <div class="foot">
    <span>الصفحة بتتحدث كل ساعة</span>
    <a href="/index.html">الموقع</a>
  </div>

</main>
</body>
</html>
""".replace("__UPDATED__", updated).replace("__ASKS__", asks_block).replace("__CARDS__", cards).replace("__SUMMARY__", summary)

    html = (html.replace("__LEGEND__", legend).replace("__SUB__", sub))
    if board:
        html = html.replace('href="/fonts.css"', 'href="fonts.css"')
    if print_mode:
        html = html.replace("</style>", PRINT_CSS + "</style>", 1)
    target = board_out if board else OUT
    with open(target, "w", encoding="utf-8") as f:
        f.write(html)
    print("wrote", target, len(html), "bytes ·", len(roles), "roles ·", len(waiting), "waiting")


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--board-out", help="write the owner's full board here (never inside the site)")
    ap.add_argument("--private-data", help="the owner-only file holding asks and blocked cards")
    ap.add_argument("--print", dest="print_mode", action="store_true",
                    help="add the 100x210mm page rules for the board PDF")
    a = ap.parse_args()
    build(board_out=a.board_out, private_data=a.private_data, print_mode=a.print_mode)
