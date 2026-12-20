#!/usr/bin/env python3
"""
swap-key.py — put a new licence public key into every place that carries it.

usage:
  python3 swap-key.py "<SPKI base64>"
  python3 swap-key.py "<SPKI base64>" --dry-run

It rewrites, in the site working copy:
  center/license.js
  broiler/license.js
  tantawe-license/index.html        (the text shown on the read-only page)
  tantawe-erp/js/license2.js        (only if it exists and carries a key)
  tantawe-license/lic-core.js       (the reference copy for other programs)

It refuses to run unless the key looks like a P-256 SPKI (44 raw bytes -> 124
base64 chars, starting with MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE), and it prints
how many places it changed so a silent no-op is impossible.
"""
import base64
import pathlib
import re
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

    changed = 0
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
            print('same   %s' % rel)
            continue
        new_text = KEY_RE.sub(key, text)
        if not dry:
            p.write_text(new_text, encoding='utf-8')
        print('change %s  (%d place%s)' % (rel, len(found), '' if len(found) == 1 else 's'))
        changed += 1

    for m in missing:
        print('skip   %s' % m)
    print('---')
    print('%s: %d file(s) %s' % ('DRY RUN' if dry else 'DONE', changed, 'would change' if dry else 'changed'))
    if changed == 0 and not dry:
        print('NOTE: nothing changed - either the key is already in place or no file carries a key.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
