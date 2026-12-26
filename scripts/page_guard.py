"""The identifiers a page carries, so a rebuild cannot drop a feature quietly.

Counting lines was not enough: mahrab/index.html lost the adhkar reminder, the
calendar file and the offline adhan voice, and the page kept roughly the same
length because other text was still there. What actually disappears is the
identifier — the element id, the handler, the function the feature hangs off.

    python3 scripts/page_guard.py --save     record every page's identifiers
    python3 scripts/page_guard.py --check    fail if an identifier vanished

Growth is always fine. Only a missing identifier stops a push.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE = os.path.join(ROOT, ".build", "page-ids.json")
LINES = os.path.join(ROOT, ".build", "page-lines.json")

SKIP_DIRS = {".git", "node_modules", "build", "x", "scripts", "tests", ".build"}
SKIP_PATH = re.compile(r"(^|/)(tantawe-erp)/")      # the ERP builder owns its folder

ID_ATTR = re.compile(r'\bid="([A-Za-z][-\w:.]{1,60})"')
GET_ID = re.compile(r"getElementById\(\s*['\"]([A-Za-z][-\w:.]{1,60})['\"]")
FUNC = re.compile(r"function\s+([A-Za-z_$][\w$]{2,40})\s*\(")
DATA_ATTR = re.compile(r"\bdata-([a-z][-a-z]{2,30})=")

# Article section ids (s1, s2, s3 ...) are numbered from the article's own
# headings at build time, so the numbers move whenever a heading is added or
# removed. Nothing hangs off them and no reader ever sees them, so a renumbered
# section is not a feature that disappeared. This is the only exception, and it
# is limited to article pages: every other id on those pages is still guarded,
# and every id on every other page is guarded as before.
SECTION_ID = re.compile(r"^s\d+$")
ARTICLE_PAGE = re.compile(r"(^|/)article-[^/]+\.html$")


def renumbered(rel, ident):
    return bool(ARTICLE_PAGE.search(rel) and SECTION_ID.match(ident))


def pages():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fn in filenames:
            if not fn.endswith(".html"):
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
            if SKIP_PATH.search(rel) or ".__" in fn:
                continue
            yield rel, full


def fingerprint(full):
    with open(full, encoding="utf-8", errors="ignore") as f:
        s = f.read()
    ids = set(ID_ATTR.findall(s))
    ids |= {"getElementById:" + x for x in GET_ID.findall(s)}
    ids |= {"function:" + x for x in FUNC.findall(s)}
    return sorted(ids)


def save():
    ids, lines = {}, {}
    for rel, full in pages():
        ids[rel] = fingerprint(full)
        with open(full, "rb") as f:
            lines[rel] = f.read().count(b"\n") + 1
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    json.dump(ids, open(STORE, "w", encoding="utf-8"), ensure_ascii=False, sort_keys=True)
    json.dump(lines, open(LINES, "w", encoding="utf-8"), sort_keys=True)
    print("page guard: %d pages, %d identifiers" % (len(ids), sum(len(v) for v in ids.values())))


def check():
    if not os.path.exists(STORE):
        print("page guard: no identifier file yet, recording one")
        save()
        return 0
    old = json.load(open(STORE, encoding="utf-8"))
    old_lines = json.load(open(LINES, encoding="utf-8")) if os.path.exists(LINES) else {}
    problems, warnings = [], []
    for rel, full in pages():
        if rel not in old:
            continue                                   # a new page is fine
        if not os.path.exists(full):
            problems.append("%s disappeared" % rel)
            continue
        now = set(fingerprint(full))
        gone = [x for x in old[rel] if x not in now and not renumbered(rel, x)]
        if gone:
            problems.append("%s lost %d identifier(s): %s"
                            % (rel, len(gone), ", ".join(gone[:6])))
        if rel in old_lines:
            with open(full, "rb") as f:
                n = f.read().count(b"\n") + 1
            if n < old_lines[rel] - max(10, int(old_lines[rel] * 0.02)):
                warnings.append("%s is %d lines shorter (%d -> %d)"
                                % (rel, old_lines[rel] - n, old_lines[rel], n))
    print("page guard: %d pages checked, %d lost identifiers" % (len(old), len(problems)))
    for p in problems[:20]:
        print("  LOST:", p)
    for w in warnings[:10]:
        print("  shorter:", w)
    if problems:
        print("page guard FAILED: a page lost something it used to carry")
        return 1
    print("page guard ok: every page still carries its identifiers")
    return 0


if __name__ == "__main__":
    if "--save" in sys.argv:
        save()
    elif "--check" in sys.argv:
        sys.exit(check())
    else:
        print(__doc__)
