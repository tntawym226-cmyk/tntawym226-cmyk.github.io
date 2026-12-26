#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Guard: the overtime calculator's sunset must still be right.

The calculator splits an overtime shift into day and night using the moment the
sun sets, because article 1 of the 2025 labour law defines night as the span
between sunset and sunrise. That number decides money, so it is checked here
and not by eye.

A past break: the governorate list grew an English name and the page started
sending the city name where the latitude belongs. The text was fine, the test
was fine, the calculator printed a dash. So this check tests the data the page
actually reads, three governorates on two dates, against published times.

References are the sunrise/sunset tables for Cairo, Alexandria and Aswan on
21 June 2026 and 21 December 2026 from timeanddate.com, fetched 26 December
2026. Tolerance is three minutes: the page uses the standard sunset formula,
which is good to about two.
"""
import io
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "tools-overtime.html")

# city, year, month, day, published sunset (minutes after midnight, local Cairo time)
REF = [
    ("Cairo", 2026, 6, 21, 19 * 60 + 59),
    ("Alexandria", 2026, 6, 21, 20 * 60 + 7),
    ("Aswan", 2026, 6, 21, 19 * 60 + 39),
    ("Cairo", 2026, 12, 21, 16 * 60 + 59),
    ("Alexandria", 2026, 12, 21, 17 * 60 + 1),
    ("Aswan", 2026, 12, 21, 17 * 60 + 5),
]
TOLERANCE = 3.0  # minutes
EGYPT_LAT = (22.0, 32.0)
EGYPT_LON = (24.0, 36.0)


def fail(msg):
    print("overtime_check: FAIL - " + msg)
    sys.exit(1)


def read_page():
    try:
        return io.open(PAGE, encoding="utf-8").read()
    except OSError:
        fail("cannot read %s" % PAGE)


def parse_cities(page):
    m = re.search(r"var CITIES=\[(.*?)\];", page, re.S)
    if not m:
        fail("the governorate list is gone from the page")
    body = m.group(1)
    rows = re.findall(r"\[([^\[\]]+)\]", body)
    if not rows:
        fail("the governorate list is empty")
    cities = []
    for row in rows:
        parts = [p.strip() for p in row.split(",")]
        if len(parts) != 4:
            fail("a governorate entry has %d fields, expected 4: name, English name, latitude, longitude"
                 % len(parts))
        name_ar = parts[0].strip('"')
        name_en = parts[1].strip('"')
        try:
            lat = float(parts[2])
            lon = float(parts[3])
        except ValueError:
            fail("governorate %r has a coordinate that is not a number (%r, %r)"
                 % (name_en, parts[2], parts[3]))
        if not (EGYPT_LAT[0] <= lat <= EGYPT_LAT[1]):
            fail("governorate %r latitude %r is outside Egypt" % (name_en, lat))
        if not (EGYPT_LON[0] <= lon <= EGYPT_LON[1]):
            fail("governorate %r longitude %r is outside Egypt" % (name_en, lon))
        cities.append((name_ar, name_en, lat, lon))
    return cities


def check_call(page):
    """The sunset call has to read the coordinate fields the list actually has."""
    m = re.search(r"(?<!function )sunTimes\(([^)]*)\)", page)
    if not m:
        fail("the page no longer calls sunTimes()")
    args = [a.strip() for a in m.group(1).split(",")]
    if len(args) != 5:
        fail("sunTimes is called with %d arguments, expected 5" % len(args))
    if args[3] != "city[2]" or args[4] != "city[3]":
        fail("sunTimes is called with %r and %r; the governorate entry is "
             "(name, English name, latitude, longitude), so it must pass city[2] and city[3]"
             % (args[3], args[4]))


def js_sunset(page, city, y, mo, d):
    """Run the page's own sunTimes() in node, so the check follows the code, not a copy."""
    fn = re.search(r"function sunTimes\(.*?\n\}", page, re.S)
    if not fn:
        fail("the sunTimes function is gone from the page")
    script = fn.group(0) + """
function cairoHour(dt){
  var p={};
  new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hour12:false})
    .formatToParts(dt).forEach(function(x){p[x.type]=x.value;});
  var h=parseInt(p.hour,10)%24, mi=parseInt(p.minute,10);
  return h+mi/60;
}
var s=sunTimes(__Y__,__MO__,__D__,__LAT__,__LON__);
if(!s){console.log("none");}else{console.log(cairoHour(s.set));}
"""
    script = (script.replace("__Y__", str(y)).replace("__MO__", str(mo))
              .replace("__D__", str(d)).replace("__LAT__", repr(city[2]))
              .replace("__LON__", repr(city[3])))
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True)
    if out.returncode != 0:
        fail("node could not run the page's sunTimes: " + out.stderr.strip()[:200])
    value = out.stdout.strip()
    if value == "none":
        fail("sunTimes returned nothing for %r" % (city[1],))
    return float(value)


def py_sunset(city, y, mo, d):
    """The same formula in Python, for a build machine without node."""
    import datetime
    import math
    doy = (datetime.date(y, mo, d) - datetime.date(y, 1, 1)).days + 1
    g = 2 * math.pi / 365 * (doy - 1 + 0.5)
    E = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g)
                  - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    dec = (0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g)
           - 0.006758 * math.cos(2 * g) + 0.000907 * math.sin(2 * g)
           - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g))
    lat = math.radians(city[2])
    c = ((math.cos(math.radians(90.833)) - math.sin(lat) * math.sin(dec))
         / (math.cos(lat) * math.cos(dec)))
    if c > 1 or c < -1:
        fail("the sun does not set for %r on that date" % (city[1],))
    H = math.degrees(math.acos(c))
    noon_utc = 720 - 4 * city[3] - E
    set_utc_minutes = noon_utc + 4 * H
    # Egypt keeps EET (+2) in winter and EEST (+3) in summer; these dates are
    # outside the April-October window and inside it.
    offset = 3 if (mo > 4 and mo < 11) or (mo == 4 and d > 24) or (mo == 10 and d < 29) else 2
    local = set_utc_minutes / 60.0 + offset
    return local % 24


def main():
    page = read_page()
    cities = parse_cities(page)
    by_en = {c[1]: c for c in cities}
    check_call(page)
    use_node = shutil.which("node") is not None
    problems = []
    for name, y, mo, d, ref in REF:
        city = by_en.get(name)
        if not city:
            fail("governorate %r is missing from the page" % name)
        got = js_sunset(page, city, y, mo, d) if use_node else py_sunset(city, y, mo, d)
        got_min = got * 60
        diff = abs(got_min - ref)
        if diff > TOLERANCE:
            problems.append("%s %04d-%02d-%02d: page says %02d:%02d, published %02d:%02d (%.1f min off)"
                            % (name, y, mo, d, int(got), int(round(got_min % 60)),
                               ref // 60, ref % 60, diff))
    if problems:
        print("overtime_check: FAIL - sunset no longer matches published times")
        for p in problems:
            print("  " + p)
        sys.exit(1)
    print("overtime_check: ok - %d governorates, %d dates, sunset within %.0f minutes"
          % (len(cities), len(REF), TOLERANCE))
    return 0


if __name__ == "__main__":
    sys.exit(main())
