#!/usr/bin/env python3
"""
swap-key.py — put a new licence public key into every place that carries it.

usage:
  python3 swap-key.py "<SPKI base64>"             ask, then change (with a backup)
  python3 swap-key.py "<SPKI base64>" --dry-run    show what would change, change nothing
  python3 swap-key.py "<SPKI base64>" --yes        no question (for scripted runs)

It rewrites, in the site working copy:
  center/license.js
  broiler/license.js
  tantawe-license/index.html        (the key shown on the read-only page)
  tantawe-license/lic-core.js       (the reference copy for other programs)
  tantawe-erp/js/lic-core.js        (the ERP verifier)
  tantawe-erp/js/license2.js        (thin wrapper; normally has no key -> reported and skipped)

It refuses to run unless the key looks like a P-256 SPKI (91 raw bytes -> 124
base64 chars, starting with MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE). It accepts the
key in any shape people send it in: standard or base64url, padded or not, with
line breaks. It writes the standard padded form.

Before it changes anything it copies every file it will touch into
  pre-swap-<YYYYmmdd-HHMMSS>/
next to itself, and prints the one command that puts them back.
"""
import base64
import datetime
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
PREFIX = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE'
KEY_RE = re.compile(r'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE[A-Za-z0-9+/=]{60,}')

TARGETS = [
    'center/license.js',
    'broiler/license.js',
    'tantawe-license/index.html',
    'tantawe-license/lic-core.js',
    'tantawe-erp/js/lic-core.js',
    'tantawe-erp/js/license2.js',
]

WARNING = """
==================  قبل ما تكمّل، اقرا ده  ==================
تبديل المفتاح بيلغي كل ترخيص مخزّن عند أي عميل، لأنه متوقّع بالمفتاح القديم.
البرنامج ما بيقفلش: بيرجع للتجربة لو فاضل فيها أيام، وللقراءة بس لو خلصت —
بس الترخيص نفسه بيقع، والعميل محتاج كود جديد بالطبع.

يعني: ممنوع تبديل المفتاح بعد أول عميل مدفوع إلا وأكواد كل العملاء
جاهزة في نفس اليوم.
============================================================
"""


def norm_key(k):
    """Accept the key in any of the shapes people send it in: standard or
    base64url, padded or not, with line breaks. Return standard padded base64."""
    k = ''.join(str(k).split())
    k = k.replace('-', '+').replace('_', '/')
    k += '=' * (-len(k) % 4)
    return k


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    yes = '--yes' in sys.argv
    if not args:
        print(__doc__)
        return 2
    key = norm_key(args[0])
    if not key.startswith(PREFIX):
        print('REFUSED: that is not a P-256 SPKI public key (expected it to start with %s)' % PREFIX)
        return 2
    try:
        raw = base64.b64decode(key, validate=True)
    except Exception as e:
        print('REFUSED: not valid base64: %s' % e)
        return 2
    if len(raw) != 91:
        print('REFUSED: a P-256 SPKI key is 91 bytes, this one is %d' % len(raw))
        return 2

    # pass 1: read only - work out what actually changes
    plan = []
    same = []
    missing = []
    for rel in TARGETS:
        p = ROOT / rel
        if not p.exists():
            missing.append(rel + ' (no such file)')
            continue
        text = p.read_text(encoding='utf-8')
        found = KEY_RE.findall(text)
        if not found:
            missing.append(rel + ' (no key found inside)')
            continue
        old = sorted(set(norm_key(f) for f in found))
        if old == [key]:
            same.append(rel)
            continue
        plan.append((rel, len(found)))

    for rel in same:
        print('same   %s' % rel)
    for m in missing:
        print('skip   %s' % m)

    if not plan:
        print('---')
        print('nothing to change: the key is already in place, or no file carries one.')
        return 0

    print(WARNING)
    print('هيتغيّر:')
    for rel, n in plan:
        print('  %-34s %d place%s' % (rel, n, '' if n == 1 else 's'))
    print('---')

    if dry:
        print('DRY RUN: %d file(s) would change. Nothing was written.' % len(plan))
        return 0

    if not yes:
        if not sys.stdin.isatty():
            print('REFUSED: no confirmation possible without a terminal. Re-run with --yes.')
            return 3
        ans = input('اكتب SWAP للتأكيد (أي حاجة تانية = إلغاء): ').strip()
        if ans.upper() != 'SWAP':
            print('cancelled. Nothing was written.')
            return 3

    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    backup = ROOT / ('pre-swap-' + stamp)
    for rel, _ in plan:
        dest = backup / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, dest)
    print('backup %s/  (%d file(s))' % (backup.name, len(plan)))

    changed = 0
    for rel, n in plan:
        p = ROOT / rel
        p.write_text(KEY_RE.sub(key, p.read_text(encoding='utf-8')), encoding='utf-8')
        print('change %s  (%d place%s)' % (rel, n, '' if n == 1 else 's'))
        changed += 1

    print('---')
    print('DONE: %d file(s) changed.' % changed)
    print('للرجوع:  cp -a %s/. .' % backup.name)
    print('وافتكر: الستامب والنشر بعد التبديل - index.html و build.js و license.js مع بعض.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
