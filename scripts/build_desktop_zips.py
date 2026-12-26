#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild the offline desktop zips in downloads/ from the current game code.

For every game in data/games.json that carries a "desktop" path, this writes
downloads/<name>.zip holding one folder:

    index.html          the game, opened straight from disk (no server)
    ...                 the game's own files, plus the site fonts
    README-AR.txt       how to run it: unzip, open index.html or START.bat
    START.bat           opens index.html in the default browser

The result runs from file:// with the network off: no installer, no admin rights.

Where the code comes from
  - a game served from this repo (https://.../games/<dir>/) is copied from games/<dir>/
  - SHEBIN DRIVE lives in its own repo (tntawym226-cmyk/shebin-game). Its page is an ES
    module that fetches map.json at runtime, and Chrome blocks both on file://, so it is
    bundled into one classic script with esbuild and the map is inlined.

Run from anywhere:   python3 scripts/build_desktop_zips.py
                     python3 scripts/build_desktop_zips.py --only shebin-game
Needs: python3; node/npx (esbuild) and network only for the shebin-game zip.
The zips are deterministic: rebuilding unchanged code produces identical bytes, so a
no-op build leaves git clean. A failure exits non-zero, so a stale download cannot
sit there unnoticed.
"""
import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS = os.path.join(ROOT, "downloads")
REPO_USER = "tntawym226-cmyk"
ESBUILD_VERSION = "0.28.2"
ZIP_DATE = (2020, 1, 1, 0, 0, 0)

# files never shipped in a desktop zip
SKIP = {"sw.js", "manifest.webmanifest", "site.webmanifest"}


def log(msg):
    print("desktop:", msg)


def readme_ar(name_ar, name_en):
    title = name_en if name_ar.strip() == name_en.strip() else "{ar} — {en}".format(
        ar=name_ar, en=name_en)
    return """لعبة {title}
نسخة الكمبيوتر

إزاي تشغّل اللعبة:
1) فك ضغط الملف ده في أي فولدر عندك.
2) دوس دبل كليك على index.html، أو على START.bat.
   لو ويندوز سألك تختار برنامج، اختار أي متصفح (كروم أو إيدج أو فايرفوكس).

اللعبة بتشتغل من غير إنترنت، ومن غير تسطيب، ومش محتاجة صلاحيات أدمن.
كل حاجة جوه الفولدر ده: لو نقلت الفولدر لمكان تاني، اللعبة تفضل شغالة.

لو الصفحة فتحت وطلعت فاضية: اعمل ريفريش (F5) مرة.
""".format(title=title)


def start_bat(name_en):
    # ASCII only: a .bat runs in the console codepage, Arabic there would garble
    title = re.sub(r"[^A-Za-z0-9 ._-]+", " ", name_en).strip() or "Game"
    return '@echo off\r\ntitle {t}\r\nstart "" "%~dp0index.html"\r\n'.format(t=title)


def folder_name(title_en, ident):
    name = re.sub(r"[^A-Za-z0-9]+", "-", (title_en or "").upper()).strip("-")
    return name or re.sub(r"[^A-Za-z0-9]+", "-", ident.upper()).strip("-") or "GAME"


def games_with_desktop():
    with open(os.path.join(ROOT, "data", "games.json"), encoding="utf-8") as f:
        games = json.load(f)["games"]
    return [g for g in games if g.get("desktop")]


def source_dir(game):
    """Local games/<dir> for a path under /games/, else None (separate repo)."""
    if game.get("dir"):
        local = os.path.join(ROOT, game["dir"])
        if not os.path.isdir(local):
            raise SystemExit("missing app folder: " + local)
        return local, None
    path = re.sub(r"^https?://[^/]+", "", game["url"]).strip("/")
    if path.startswith("games/"):
        local = os.path.join(ROOT, "games", path.split("/")[1])
        if not os.path.isdir(local):
            raise SystemExit("missing game folder: " + local)
        return local, None
    # a game in its own repo: <user>/<repo>/
    return None, path.split("/")[0]


def fetch_repo_tarball(repo, dest):
    url = "https://codeload.github.com/%s/%s/tar.gz/refs/heads/main" % (REPO_USER, repo)
    log("fetching " + url)
    with urllib.request.urlopen(url, timeout=60) as resp:
        data = resp.read()
    tar_path = os.path.join(dest, repo + ".tar.gz")
    with open(tar_path, "wb") as f:
        f.write(data)
    with tarfile.open(tar_path) as tf:
        tf.extractall(dest)
    for entry in sorted(os.listdir(dest)):
        full = os.path.join(dest, entry)
        if os.path.isdir(full) and entry != repo:
            return full
    raise SystemExit("unexpected tarball layout for " + repo)


def esbuild_prefix():
    exe = shutil.which("esbuild")
    if exe:
        return [exe]
    npx = shutil.which("npx")
    if npx:
        return [npx, "--yes", "esbuild@" + ESBUILD_VERSION]
    raise SystemExit("esbuild not found: install node (npx) or put esbuild on PATH")


def bundle_shebin(src, out_dir):
    """A game shipped as an ES module -> one classic script (file:// blocks modules)."""
    map_path = os.path.join(src, "map.json")
    has_map = os.path.exists(map_path)
    if has_map:
        with open(map_path, encoding="utf-8") as f:
            map_data = json.load(f)
        with open(os.path.join(out_dir, "map-inline.js"), "w", encoding="utf-8") as f:
            f.write("window.__SHEBIN_MAP__=" + json.dumps(map_data, separators=(",", ":")) + ";")

    bundle = os.path.join(out_dir, "app.bundle.js")
    cmd = esbuild_prefix() + [os.path.join(src, "app.js"), "--bundle", "--format=iife",
                              "--target=es2020", "--outfile=" + bundle]
    log("bundling app.js -> app.bundle.js")
    proc = subprocess.run(cmd, cwd=src, capture_output=True, text=True)
    if proc.returncode != 0 or not os.path.exists(bundle):
        raise SystemExit("esbuild failed:\n" + (proc.stderr or proc.stdout)[-800:])

    if has_map:
        with open(bundle, encoding="utf-8") as f:
            code = f.read()
        code, n = re.subn(r"await\s+fetch\(\s*[\"']\./map\.json[\"']\s*\)",
                          "({ json: async () => window.__SHEBIN_MAP__ })", code)
        if n != 1:
            raise SystemExit("app.js no longer fetches ./map.json the expected way (%d hits); "
                             "the offline build needs updating" % n)
        with open(bundle, "w", encoding="utf-8") as f:
            f.write(code)
    return has_map


def prepare_page(out_dir, needs_fonts, has_map):
    page = os.path.join(out_dir, "index.html")
    with open(page, encoding="utf-8") as f:
        html = f.read()
    html = re.sub(r"\n?<link[^>]+rel=[\"']manifest[\"'][^>]*>", "", html)
    if needs_fonts:
        html = html.replace('href="../../fonts.css"', 'href="fonts.css"')
    module_tag = '<script type="module" src="./app.js"></script>'
    if module_tag in html:
        inline = '<script src="map-inline.js"></script>\n' if has_map else ""
        html = html.replace(module_tag, inline + '<script src="app.bundle.js"></script>')
    with open(page, "w", encoding="utf-8") as f:
        f.write(html)


def copy_tree(src, dst):
    for base, dirs, files in os.walk(src):
        rel = os.path.relpath(base, src)
        target = dst if rel == "." else os.path.join(dst, rel)
        os.makedirs(target, exist_ok=True)
        for name in files:
            if name in SKIP or name.endswith(".zip") or name.endswith(".aab"):
                continue
            shutil.copy2(os.path.join(base, name), os.path.join(target, name))


def write_zip(src_dir, out_zip, folder):
    tmp = out_zip + ".tmp"
    entries = []
    for base, _dirs, files in os.walk(src_dir):
        for name in files:
            full = os.path.join(base, name)
            rel = os.path.relpath(full, src_dir).replace(os.sep, "/")
            entries.append((folder + "/" + rel, full))
    entries.sort()
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for arcname, full in entries:
            info = zipfile.ZipInfo(arcname, date_time=ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(full, "rb") as fh:
                zf.writestr(info, fh.read())
    os.replace(tmp, out_zip)
    return len(entries)


def build_one(game, workdir):
    ident = game["id"]
    title = game.get("title") or {}
    name_en = (title.get("en") or ident).strip()
    name_ar = (title.get("ar") or name_en).strip()
    folder = folder_name(name_en, ident)
    out_zip = os.path.join(ROOT, game["desktop"])
    os.makedirs(os.path.dirname(out_zip), exist_ok=True)

    local, repo = source_dir(game)
    stage = os.path.join(workdir, ident)
    os.makedirs(stage, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        src = local
        if src is None:
            src = fetch_repo_tarball(repo, tmp)
        copy_tree(src, stage)
        with open(os.path.join(src, "index.html"), encoding="utf-8") as f:
            page_html = f.read()
        needs_fonts = 'href="../../fonts.css"' in page_html
        has_map = False
        if '<script type="module"' in page_html:
            has_map = bundle_shebin(src, stage)
            # the bundle already contains these; shipping them again doubles the zip
            for dead in ("app.js", "cars.js", "world.js", "map.json", "three.module.min.js"):
                path = os.path.join(stage, dead)
                if os.path.exists(path):
                    os.remove(path)
        if needs_fonts:
            shutil.copy2(os.path.join(ROOT, "fonts.css"), os.path.join(stage, "fonts.css"))
            shutil.copytree(os.path.join(ROOT, "fonts"), os.path.join(stage, "fonts"),
                            dirs_exist_ok=True)
        prepare_page(stage, needs_fonts, has_map)

    with open(os.path.join(stage, "README-AR.txt"), "w", encoding="utf-8") as f:
        f.write(readme_ar(name_ar, name_en))
    with open(os.path.join(stage, "START.bat"), "w", encoding="utf-8", newline="") as f:
        f.write(start_bat(name_en))

    n = write_zip(stage, out_zip, folder)
    log("%-14s %-18s %6.0f KB  (%d files)"
        % (ident, folder + "/", os.path.getsize(out_zip) / 1024, n))


def build_all(only=None):
    games = games_with_desktop()
    if only:
        games = [g for g in games if g["id"] in only]
    if not games:
        print("desktop zips: no game carries a desktop download right now, nothing to build")
        return []
    with tempfile.TemporaryDirectory() as workdir:
        for game in games:
            build_one(game, workdir)
    return [g["desktop"] for g in games]


# --------------------------------------------------------------- whole site
# The whole-site zip (downloads/tantawe-site-desktop.zip) used to be built
# here. Nothing on the site links to it any more, so it is not built: a build
# step nobody can reach is only a way for the deploy to break later. The three
# per-game zips above are what the pages actually offer.


def build_shebin_into(src, out_dir):
    """Copy one game folder, bundling it when it is an ES module page."""
    os.makedirs(out_dir, exist_ok=True)
    copy_tree(src, out_dir)
    with open(os.path.join(src, "index.html"), encoding="utf-8") as f:
        page_html = f.read()
    has_map = False
    if '<script type="module"' in page_html:
        has_map = bundle_shebin(src, out_dir)
        for dead in ("app.js", "cars.js", "world.js", "map.json", "three.module.min.js"):
            path = os.path.join(out_dir, dead)
            if os.path.exists(path):
                os.remove(path)
    prepare_page(out_dir, needs_fonts=False, has_map=has_map)
    page = os.path.join(out_dir, "index.html")
    with open(page, encoding="utf-8") as f:
        html = f.read()
    html = html.replace('href="../../fonts.css"', 'href="../fonts.css"')
    with open(page, "w", encoding="utf-8") as f:
        f.write(html)


def main():
    ap = argparse.ArgumentParser(description="Rebuild the offline desktop zips.")
    ap.add_argument("--only", action="append", help="game id to rebuild (repeatable)")
    args = ap.parse_args()
    build_all(only=set(args.only) if args.only else None)
    log("done")
    return 0


if __name__ == "__main__":
    sys.exit(main())
