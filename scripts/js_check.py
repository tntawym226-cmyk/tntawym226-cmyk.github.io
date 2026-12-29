#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Guard: every .js file in the repo must parse.

Why this exists: on 27 December a single missing `}` in `rates.js` shipped,
and because `rates.js` is loaded by every calculator page, seven calculators
printed zeros or a dash for two days. Nothing failed. The file was not run in
a test, nobody opened every page, and the browser simply reported a syntax
error to the console that no one reads.

`node --check` parses a file without running it, so it catches exactly that
class of break: a brace, a stray quote, a truncated file. It costs a few
milliseconds per file.

A failure is a refusal, not a warning: the deploy build runs this, so a file
that does not parse cannot be published.

Files are checked as classic scripts. A file that only fails because it uses
`import`/`export` is re-checked as an ES module, so a module file is not a
false alarm.
"""
import os
import shutil
import subprocess
import sys
import tempfile

SKIP_DIRS = {".git", "node_modules", "__pycache__", ".build"}
MODULE_HINTS = (
    "Cannot use import statement outside a module",
    "Unexpected token 'export'",
    "Unexpected token 'import'",
)


def js_files(root):
    found = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for name in sorted(filenames):
            if name.endswith(".js") or name.endswith(".mjs"):
                found.append(os.path.join(dirpath, name))
    return found


def check(path, node, as_module=False):
    """Return (ok, detail). detail is the first line node complained about."""
    target = path
    tmp = None
    try:
        if as_module:
            fd, tmp = tempfile.mkstemp(suffix=".mjs")
            os.close(fd)
            shutil.copyfile(path, tmp)
            target = tmp
        proc = subprocess.run(
            [node, "--check", target],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        if proc.returncode == 0:
            return True, ""
        detail = ""
        for line in proc.stderr.splitlines():
            line = line.strip()
            if not line:
                continue
            if line.startswith("at ") or line.startswith("Node.js"):
                continue
            if line.startswith("node:") or "/node:" in line:
                continue
            if not detail:
                detail = line
        return False, detail or proc.stderr.strip().splitlines()[0]
    finally:
        if tmp and os.path.exists(tmp):
            os.unlink(tmp)


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    node = shutil.which("node")
    if not node:
        print("js_check: FAIL — node is not installed, so no .js file could be checked.")
        print("js_check: the build refuses rather than publish unchecked JavaScript.")
        return 1

    files = js_files(root)
    if not files:
        print("js_check: FAIL — no .js files found under %s" % root)
        return 1

    failed = []
    for path in files:
        ok, detail = check(path, node)
        if ok:
            continue
        if any(hint in detail for hint in MODULE_HINTS):
            ok, detail = check(path, node, as_module=True)
            if ok:
                continue
        failed.append((os.path.relpath(path, root), detail))

    if failed:
        print("js_check: FAIL — %d of %d files do not parse:" % (len(failed), len(files)))
        for rel, detail in failed:
            print("  %s" % rel)
            print("      %s" % detail)
        print("js_check: fix the file above; the build will not publish it.")
        return 1

    print("js_check: ok — %d files parse" % len(files))
    return 0


if __name__ == "__main__":
    sys.exit(main())
