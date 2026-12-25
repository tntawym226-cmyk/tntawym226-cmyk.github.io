#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""رقم نسخة واحد لكل الموقع.

كل نشر لازم يعدّي من هنا:

    python3 scripts/bump_version.py

السكربت بيكتب نفس الرقم في مكانين:

  version.json       اللي كل تطبيق بيقراه من السيرفر
  assets/updater.js  الرقم اللي جوه الملف اللي المتصفح شغّله

لو الرقمين اتساووا، يبقى اللي قدام المستخدم هو آخر نسخة. لو اختلفوا،
assets/updater.js بيطلّع إشعار «فيه نسخة جديدة» وزر «تحديث» — وده اللي بيخلي
التحديث يوصل لأي حد منزّل اللعبة أو البرنامج، من غير ما يعيد تثبيت أي حاجة.

من غير ما تشغّله، النشر بيمشي عادي، بس الإشعار ما بيظهرش لحد.

    python3 scripts/bump_version.py            # رقم جديد بالوقت الحالي
    python3 scripts/bump_version.py --check    # كود 1 لو الملفين مختلفين
    python3 scripts/bump_version.py --stamp 20261225190000
"""
import datetime
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPDATER = os.path.join(ROOT, "assets", "updater.js")
VERSION = os.path.join(ROOT, "version.json")
SITE = "https://tantawe.pages.dev"

# الرقم ١٤ خانة زي اللي البرنامج بيستخدمه: YYYYMMDDHHMMSS
STAMP_RE = re.compile(r'var BUILD = "(\d{14})";')


def now_stamp():
    try:
        from zoneinfo import ZoneInfo
        now = datetime.datetime.now(ZoneInfo("Africa/Cairo"))
    except Exception:                       # مشكلة في tzdata: القاهرة +2 شتاء
        now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=2)))
    return now


def read(path):
    return io.open(path, encoding="utf-8").read()


def write(path, s):
    io.open(path, "w", encoding="utf-8", newline="\n").write(s)


def updater_stamp():
    m = STAMP_RE.search(read(UPDATER))
    if not m:
        raise SystemExit("مش لاقي سطر BUILD في assets/updater.js")
    return m.group(1)


def json_stamp():
    try:
        return json.loads(read(VERSION)).get("build", "")
    except FileNotFoundError:
        return ""


def bump(stamp=None):
    now = now_stamp()
    stamp = stamp or now.strftime("%Y%m%d%H%M%S")

    src = read(UPDATER)
    if not STAMP_RE.search(src):
        raise SystemExit("مش لاقي سطر BUILD في assets/updater.js")
    write(UPDATER, STAMP_RE.sub('var BUILD = "%s";' % stamp, src, count=1))

    meta = {
        "build": stamp,
        "built": now.isoformat(timespec="seconds"),
        "site": SITE,
    }
    write(VERSION, json.dumps(meta, ensure_ascii=False) + "\n")
    return stamp


def check():
    a, b = updater_stamp(), json_stamp()
    if not b:
        print("مفيش version.json — شغّل: python3 scripts/bump_version.py")
        return 1
    if a != b:
        print("مختلفين: assets/updater.js = %s · version.json = %s" % (a, b))
        return 1
    print("متطابقين: %s" % a)
    return 0


def main(argv):
    if "--check" in argv:
        return check()
    stamp = None
    if "--stamp" in argv:
        i = argv.index("--stamp")
        stamp = argv[i + 1] if len(argv) > i + 1 else None
        if stamp and not re.fullmatch(r"\d{14}", stamp):
            raise SystemExit("الرقم لازم يكون ١٤ خانة: YYYYMMDDHHMMSS")
    s = bump(stamp)
    print("نسخة الموقع بقت %s" % s)
    print("  assets/updater.js و version.json اتكتبوا")
    print("  ارفع الاتنين مع بعض في نفس الكوميت")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
