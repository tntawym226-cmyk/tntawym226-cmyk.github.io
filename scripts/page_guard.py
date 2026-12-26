"""A fingerprint for every page, so a build cannot quietly delete work.

Three times in two days a page lost content that was live before: four articles
dropped from data/articles.json, the /articles grid flattened by a late CSS
block, and mahrab/index.html rebuilt from an older copy that was missing 161
lines of work. Each one shipped because nothing compared the page before and
after.

    python3 scripts/page_guard.py --save     record the current pages
    python3 scripts/page_guard.py --check    fail if any page lost content

Growth is always fine: a page that gets longer is a page someone improved. Only
shrinkage and disappearance stop a push.
"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE = os.path.join(ROOT, ".build", "page-fingerprints.json")

SKIP_DIRS = {".git", "node_modules", "build", "x", "scripts", "tests", ".build"}
SKIP_PATH = re.compile(r"(^|/)(tantawe-erp)/")      # the ERP builder owns its folder
ALLOW_SHRINK = 10                                   # lines of slack for small edits
ALLOW_RATIO = 0.02                                  # or 2% of the page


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
    with open(full, "rb") as f:
        data = f.read()
    return {
        "lines": data.count(b"\n") + (0 if data.endswith(b"\n") else 1),
        "bytes": len(data),
        "sha": hashlib.sha256(data).hexdigest()[:16],
    }


def save():
    store = {rel: fingerprint(full) for rel, full in pages()}
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    with open(STORE, "w", encoding="utf-8") as f:
        json.dump(store, f, ensure_ascii=False, indent=0, sort_keys=True)
    print("page guard: %d pages fingerprinted" % len(store))


def check():
    if not os.path.exists(STORE):
        print("page guard: no fingerprint file yet, recording one")
        save()
        return 0
    with open(STORE, encoding="utf-8") as f:
        store = json.load(f)
    problems = []
    for rel, full in pages():
        old = store.get(rel)
        if not old:
            continue                                  # a new page is fine
        if not os.path.exists(full):
            problems.append("%s disappeared" % rel)
            continue
        now = fingerprint(full)
        if now["lines"] == old["lines"] and now["sha"] == old["sha"]:
            continue
        slack = max(ALLOW_SHRINK, int(old["lines"] * ALLOW_RATIO))
        if now["lines"] < old["lines"] - slack:
            problems.append("%s lost %d lines (%d -> %d)"
                            % (rel, old["lines"] - now["lines"], old["lines"], now["lines"]))
    print("page guard: %d pages, %d lost content" % (len(store), len(problems)))
    for p in problems[:20]:
        print("  lost:", p)
    if problems:
        print("page guard FAILED: a build removed work from a page that already shipped")
        return 1
    print("page guard ok: no page lost content")
    return 0


if __name__ == "__main__":
    if "--save" in sys.argv:
        save()
    elif "--check" in sys.argv:
        sys.exit(check())
    else:
        print(__doc__)
