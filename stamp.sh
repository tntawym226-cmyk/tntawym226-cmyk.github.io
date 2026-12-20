#!/bin/sh
# stamp.sh — put one build id on every local script/style of a program, and
# write it into build.js so the program can show it.
#
#   sh stamp.sh center
#   sh stamp.sh broiler
#
# Run it right before the commit that deploys. The id is the current time, so
# two builds never share one: a screenshot, a URL and a report can be tied to
# the same number. Nothing else in the files changes.

set -e
APP="$1"
[ -n "$APP" ] || { echo "usage: sh stamp.sh center|broiler"; exit 2; }
cd "$(dirname "$0")/$APP" || exit 2
[ -f index.html ] || { echo "no index.html in $APP"; exit 2; }

BUILD=$(date +%Y%m%d%H%M%S)

# every local script and stylesheet gets the same id (external URLs untouched)
python3 - "$BUILD" <<'PY'
import re, sys
build = sys.argv[1]
p = 'index.html'
s = open(p, encoding='utf-8').read()

def add_stamp(m):
    attr, url = m.group(1), m.group(2)
    if url.startswith('http') or url.startswith('//'):
        return m.group(0)
    url = re.sub(r'\?v=[^"\']*$', '', url)
    return '%s="%s?v=%s"' % (attr, url, build)

s2 = re.sub(r'(src|href)="([^"]+\.(?:js|css))(\?v=[^"]*)?"', add_stamp, s)

# build.js goes first so the id is known before anything draws
if '/build.js' not in s2:
    for app in ('center', 'broiler'):
        s2 = s2.replace('<script src="/%s/core.js' % app,
                        '<script src="/%s/build.js?v=%s"></script>\n<script src="/%s/core.js' % (app, build, app), 1)

open(p, 'w', encoding='utf-8').write(s2)
print('index.html stamped')
PY

cat > build.js <<JS
/* ============================================================
   BUILD ID — بيتكتب بـstamp.sh قبل كل نشر.
   الرقم ده هو اللي بيظهر في شريط الديمو وفي شاشة الترخيص،
   فالسكرين شوت والتقرير بيشاوروا على نفس البناء.
   ============================================================ */
window.BUILD = '$BUILD';
(function () {
  function put() {
    try {
      var d = document.getElementById('demoBar');
      if (d && !d.querySelector('.build-id')) {
        var s = document.createElement('span');
        s.className = 'build-id';
        s.style.cssText = 'font-size:.72rem;opacity:.75;direction:ltr;margin-inline-start:8px';
        s.textContent = 'build $BUILD';
        d.appendChild(s);
      }
      var n = document.getElementById('sideNote');
      if (n && !n.querySelector('.build-id')) {
        var b = document.createElement('span');
        b.className = 'build-id';
        b.style.cssText = 'display:block;font-size:.68rem;opacity:.6;direction:ltr';
        b.textContent = 'build $BUILD';
        n.appendChild(b);
      }
    } catch (e) { }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put);
  else put();
  setTimeout(put, 900);
})();
JS

echo "stamped $APP at $BUILD"
