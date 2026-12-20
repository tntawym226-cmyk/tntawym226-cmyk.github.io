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
   ------------------------------------------------------------
   الشارة بتتحط في أول حاوية موجودة من القايمة. القايمة فيها
   عناصر موجودة في السنتر والدواجن، فمش محتاجة تعديل لو اتضافت
   شاشة تانية. الشارة absolute جوّه الحاوية، فمابتحرّكش ولا سطر
   ومابتغيّرش مقاس أي حاجة — نص صغير في الركن.
   ============================================================ */
window.BUILD = '$BUILD';
(function () {
  var HOSTS = ['#sideNote', '#demoBar', 'header.top', '.top', 'nav.tabbar'];
  function host() {
    for (var i = 0; i < HOSTS.length; i++) {
      var e = document.querySelector(HOSTS[i]);
      if (e) return e;
    }
    return null;
  }
  function put() {
    try {
      var h = host();
      if (!h) return;
      /* شارة واحدة بس: أي شارة قديمة في حاوية تانية بتتشال الأول */
      var old = document.querySelectorAll('.build-id');
      for (var i = 0; i < old.length; i++) {
        if (old[i].parentElement !== h) old[i].parentNode.removeChild(old[i]);
      }
      if (h.querySelector('.build-id')) return;
      if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
      var s = document.createElement('span');
      s.className = 'build-id';
      s.style.cssText = 'position:absolute;bottom:2px;inset-inline-end:6px;' +
        'font-size:.64rem;line-height:1;opacity:.5;direction:ltr;pointer-events:none';
      s.textContent = 'build ' + window.BUILD;
      h.appendChild(s);
    } catch (e) { }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put);
  else put();
  setTimeout(put, 900);
  /* السبلاش بيعيد رسم الرأس، فبنعيد المحاولة بعد أول رسم */
  setTimeout(put, 2500);
  /* الدواجن بتعيد رسم الهيدر مع كل تنقّل، فالشارة بتتمسح:
     بنراقب ونرجّعها. شرط «مفيش .build-id» بيمنع التكرار واللف. */
  var t = null;
  function schedule() {
    if (t) return;
    t = setTimeout(function () { t = null; put(); }, 120);
  }
  if (window.MutationObserver && document.body) {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
})();
JS

  echo "stamped $APP at $BUILD"
  cd "$ROOT"
done
