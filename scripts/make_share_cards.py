#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Render the light 1200x630 share cards in og/ for the pages that carry one.

The cards in og/ that are .jpg are this design: paper background, the TANTAWE
mark top right, the page's Arabic name, its category underneath, and the site
address along the bottom. This script writes them, so a new page gets a card
without a design tool:

    python3 scripts/make_share_cards.py room pos center clinic broiler

Needs google-chrome (headless) and Pillow for the JPEG step.
"""
import os
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OG = os.path.join(ROOT, "og")
FONTS = os.path.join(ROOT, "fonts")

ICONS = {
    "calendar": '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3.5v3M16 3.5v3"/>',
    "money": '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/>'
             '<path d="M6 12h.01M18 12h.01"/>',
    "receipt": '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8.5h6M9 12.5h6"/>',
    "users": '<circle cx="9.5" cy="9" r="3.2"/><path d="M3.8 19.5a5.7 5.7 0 0 1 11.4 0"/>'
             '<path d="M16.6 7.6a3 3 0 0 1 0 5.6M18.4 19.5a5.4 5.4 0 0 0-2.2-4.3"/>',
    "plus": '<path d="M12 5.5v13M5.5 12h13"/>',
    "chart": '<path d="M4 19.5h16"/><path d="M7.5 19.5v-6M12 19.5V8M16.5 19.5v-9"/>',
    "plan": '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9.4h17M9.4 3.5v17"/>',
    "book": '<path d="M4 5.4A2 2 0 0 1 6 3.4h5.4v16.4H6a2 2 0 0 1-2-2z"/>'
            '<path d="M20 5.4a2 2 0 0 0-2-2h-5.4v16.4H18a2 2 0 0 0 2-2z"/>',
    "plate": '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.4"/>'
             '<path d="M12 3.4v2M12 18.6v2"/>',
    "letters": '<rect x="2" y="8.6" width="5.4" height="5.4" rx="1.4" fill="currentColor" stroke="none"/>'
               '<rect x="9.3" y="8.6" width="5.4" height="5.4" rx="1.4"/>'
               '<rect x="16.6" y="8.6" width="5.4" height="5.4" rx="1.4"/>'
               '<rect x="9.3" y="15.6" width="5.4" height="5.4" rx="1.4" fill="currentColor" stroke="none"/>',
}

CARDS = {
    "mahrab": ("محراب — تطبيق الصلاة", "تطبيق", "calendar"),
    "tools-hijri": ("التاريخ الهجري والميلادي", "تقويم", "calendar"),
    "tools-duedate": ("موعد الولادة بالهجري", "حمل وولادة", "calendar"),
    "tools-salary": ("حاسبة الراتب والصافي", "فلوس ومرتب", "money"),
    "room": ("صمّم أوضتك", "تصميم أوض", "plan"),
    "pos": ("الكاشير", "نقطة بيع", "receipt"),
    "center": ("مدار", "إدارة سنتر", "users"),
    "clinic": ("نبض", "إدارة عيادة", "plus"),
    "broiler": ("عنبر", "إدارة دورة تسمين", "chart"),
    "word": ("كلمة اليوم", "لعبة كلمة عربية كل يوم", "letters"),
    "hakayat": ("حكايات", "قصص أطفال بلا إنترنت", "book"),
    "hadith": ("أحاديث", "الأربعون النووية", "book"),
    "ratel": ("رَتِّل", "قرآن للأطفال بالصوت", "book"),
    "genena": ("جنينة", "حروفي وأرقامي", "letters"),
    "asfour": ("عصفور", "إنجليزي بالصوت والصورة", "letters"),
    "sofra": ("سُفرة", "وصفات البيت المصري", "plate"),
}


def size_for(title):
    n = len(title)
    if n <= 8:
        return 96
    if n <= 14:
        return 84
    if n <= 22:
        return 68
    return 56


def html(title, kick, icon):
    return """<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
@font-face{font-family:Alex;src:url('file://%s/alexandria-arabic.woff2') format('woff2');font-weight:400 900}
@font-face{font-family:Cairo;src:url('file://%s/cairo-arabic.woff2') format('woff2');font-weight:400 900}
@font-face{font-family:Plex;src:url('file://%s/plex-latin-400.woff2') format('woff2');font-weight:400}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden;background:#FBF9F4;
  font-family:Alex,sans-serif;color:#101418}
.stage{position:absolute;inset:0;overflow:hidden}
.disc{position:absolute;left:-140px;bottom:-190px;width:640px;height:640px;border-radius:50%%;
  background:radial-gradient(circle at 60%% 40%%,#E2E6F3 0%%,#EDEFF7 45%%,rgba(251,249,244,0) 72%%)}
.brand{position:absolute;top:58px;right:66px;display:flex;align-items:center;gap:22px;direction:ltr}
.brand b{font-family:Plex,sans-serif;font-weight:400;font-size:27px;letter-spacing:.20em;color:#46521F}
.tile{width:70px;height:70px;border-radius:20px;background:#4A5724;display:flex;align-items:center;
  justify-content:center;color:#fff}
.tile svg{width:36px;height:36px}
.txt{position:absolute;top:50%%;right:66px;transform:translateY(-46%%);text-align:right;max-width:1050px}
.t{font-weight:800;font-size:%dpx;line-height:1.18;letter-spacing:-.01em}
.k{font-family:Cairo,sans-serif;font-weight:600;font-size:31px;color:#454C55;margin-top:14px}
.foot{position:absolute;left:66px;right:66px;bottom:64px;display:flex;align-items:center;gap:18px;direction:ltr}
.foot span{font-family:Plex,sans-serif;font-size:21px;letter-spacing:.06em;color:#454C55}
.foot i{flex:1 1 auto;height:1px;background:#D9D2C2;display:block}
.foot u{width:9px;height:9px;border-radius:50%%;background:#5C6B2E;display:block}
</style></head><body>
<div class="stage"><div class="disc"></div>
<div class="brand"><span class="tile"><svg viewBox="0 0 24 24" fill="none"
 stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">%s</svg></span><b>TANTAWE</b></div>
<div class="txt"><div class="t">%s</div><div class="k">%s</div></div>
<div class="foot"><span>tantawe.pages.dev</span><i></i><u></u></div></div>
</body></html>""" % (FONTS, FONTS, FONTS, size_for(title), ICONS[icon], title, kick)


def render(slug):
    title, kick, icon = CARDS[slug]
    with tempfile.TemporaryDirectory() as d:
        page = os.path.join(d, "card.html")
        shot = os.path.join(d, "card.png")
        with open(page, "w", encoding="utf-8") as f:
            f.write(html(title, kick, icon))
        subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--no-sandbox",
                        "--hide-scrollbars", "--force-device-scale-factor=1",
                        "--window-size=1200,630", "--screenshot=" + shot,
                        "--virtual-time-budget=2500", "file://" + page],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        im = Image.open(shot).convert("RGB")
    out = os.path.join(OG, slug + ".jpg")
    im.save(out, "JPEG", quality=86, optimize=True, progressive=True)
    print("wrote", os.path.relpath(out, ROOT), im.size, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    want = sys.argv[1:] or list(CARDS)
    for slug in want:
        if slug not in CARDS:
            raise SystemExit("no card recipe for " + slug)
        render(slug)
