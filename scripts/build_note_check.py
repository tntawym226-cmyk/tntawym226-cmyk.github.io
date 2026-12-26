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
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTE = os.path.join(ROOT, ".build", "last-build-ok")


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
    if head and note.get("commit") and note["commit"] != head:
        print("build note: built at %s, the tree is at %s"
              % (note["commit"][:8], head[:8]))
        print("build note: FAILED - the tree moved since the last finished build")
        return 1
    print("build note: ok - the last build finished at this commit")
    return 0


if __name__ == "__main__":
    sys.exit(main())
