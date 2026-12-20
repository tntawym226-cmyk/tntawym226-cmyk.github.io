#!/bin/sh
# stamp.sh — put one build id on every local script/style of a program, and
# write it into build.js so the program can show it.
#
#   sh stamp.sh center
#   sh stamp.sh center broiler      (same id for both — one release, one number)
#   sh stamp.sh --id 20261220025512 center broiler
#
# Run it right before the commit that deploys. By default the id is the current
# time, so two builds never share one: a screenshot, a URL and a report can be
# tied to the same number. Nothing else in the files changes.

set -e
ROOT=$(cd "$(dirname "$0")" && pwd)
BUILD=""
APPS=""
while [ $# -gt 0 ]; do
  case "$1" in
    --id) BUILD=$2; shift 2 ;;
    --id=*) BUILD=${1#--id=}; shift ;;
    -*) echo "unknown option: $1"; exit 2 ;;
    *) APPS="$APPS $1"; shift ;;
  esac
done
set -- $APPS
[ -n "$1" ] || { echo "usage: sh stamp.sh [--id YYYYmmddHHMMSS] center|broiler ..."; exit 2; }
[ -n "$BUILD" ] || BUILD=$(date +%Y%m%d%H%M%S)

for APP in "$@"; do
  cd "$ROOT/$APP" || { echo "no $APP dir"; exit 2; }
  [ -f index.html ] || { echo "no index.html in $APP"; exit 2; }

  # every local script and stylesheet gets the same id (external URLs untouched)
  python3 - "$BUILD" "$APP" <<'PY'
import re, sys
build, app = sys.argv[1], sys.argv[2]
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
if '/%s/build.js' % app not in s2:
    s2 = s2.replace('<script src="/%s/core.js' % app,
                    '<script src="/%s/build.js?v=%s"></script>\n<script src="/%s/core.js' % (app, build, app), 1)

open(p, 'w', encoding='utf-8').write(s2)
print('index.html stamped: %s %s' % (app, build))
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
  cd "$ROOT"
done
