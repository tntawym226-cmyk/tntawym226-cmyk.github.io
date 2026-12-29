#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Refuse a tree that a build did not finish.

The site is published from a commit, not from the working tree, so a build
killed half way cannot break the live site. What it does leave is a tree that is
part page-new and part page-old, and nothing stops an agent from running
`git add -A` on it.

So a build writes .build/last-build-ok twice: "running" when it takes the lock,
"ok" in its last line. A killed build leaves the note saying "running", and this
check is what stops that tree from being published.

A finished build stamps the hash of what it read (data/, scripts/, fonts/).
That is the question worth asking: a commit that only carries build output
leaves the inputs alone and must not fail the gate, while a source edit made
after the build must. Older notes carry only a commit; for those the commit
comparison stays, so the check never gets weaker than it was.
"""
import hashlib
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTE = os.path.join(ROOT, ".build", "last-build-ok")
SOURCE_DIRS = ("data", "scripts", "fonts")


def source_fingerprint():
    """Same walk and same order as scripts/build.py writes into the note."""
    h = hashlib.sha256()
    for d in SOURCE_DIRS:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base):
            continue
        for root, dirs, files in os.walk(base):
            dirs.sort()
            for name in sorted(files):
                path = os.path.join(root, name)
                rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
                h.update(rel.encode("utf-8"))
                h.update(b"\0")
                try:
                    with open(path, "rb") as f:
                        for chunk in iter(lambda: f.read(1 << 20), b""):
                            h.update(chunk)
                except OSError:
                    h.update(b"<unreadable>")
                h.update(b"\n")
    return h.hexdigest()


def main():
    try:
        head = subprocess.run(["git", "-C", ROOT, "rev-parse", "HEAD"],
                              capture_output=True, text=True).stdout.strip()
    except OSError:
        head = ""
    if not os.path.exists(NOTE):
        print("build note: none on this clone - treating the committed tree as built")
        return 0
    try:
        note = json.load(open(NOTE, encoding="utf-8"))
    except (OSError, ValueError):
        print("build note: unreadable - run a full build")
        return 1
    state = note.get("state")
    if state != "ok":
        print("build note: the last build did not finish (state=%r)" % state)
        print("build note: FAILED - a build was killed part way; run a full build before publishing")
        return 1
    if note.get("inputs"):
        now = source_fingerprint()
        if now != note["inputs"]:
            print("build note: the build read %s, the source is now %s"
                  % (note["inputs"][:8], now[:8]))
            print("build note: FAILED - a source file changed since the last finished build")
            return 1
        print("build note: ok - the last build finished on this source")
        return 0
    if head and note.get("commit") and note["commit"] != head:
        print("build note: built at %s, the tree is at %s"
              % (note["commit"][:8], head[:8]))
        print("build note: FAILED - the tree moved since the last finished build")
        return 1
    print("build note: ok - the last build finished at this commit")
    return 0


if __name__ == "__main__":
    sys.exit(main())
