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
        raise SystemExit("no games in data/games.json carry a desktop download")
    with tempfile.TemporaryDirectory() as workdir:
        for game in games:
            build_one(game, workdir)
    return [g["desktop"] for g in games]


# --------------------------------------------------------------- whole site
# One zip with the site itself: the home page at index.html, every page, and
# the three games, all opening from a folder on disk with no server.
SITE = "https://tntawym226-cmyk.github.io"
SITE_ZIP = os.path.join(DOWNLOADS, "tantawe-site-desktop.zip")
SITE_FOLDER = "TANTAWE-SITE"
SITE_FILES = ["app.js", "styles.css", "fonts.css", "favicon.svg", "favicon-32.png",
              "icon-192.png", "icon-512.png", "apple-touch-icon.png", "site.webmanifest"]
SITE_DIRS = ["fonts", "images", "data"]
SITE_GAMES = ["games/football", "games/candy"]
SITE_DATA = ["games.json", "articles.json", "software.json"]

SITE_README = """موقع TANTAWE — نسخة الكمبيوتر

إزاي تفتح الموقع:
1) فك ضغط الملف ده في أي فولدر عندك.
2) دوس دبل كليك على index.html، أو على START.bat.
   لو ويندوز سألك تختار برنامج، اختار أي متصفح (كروم أو إيدج أو فايرفوكس).

الموقع كله جوه الفولدر ده: الصفحة الرئيسية، المقالات، البرامج، والتلات ألعاب.
كل حاجة بتشتغل من غير إنترنت، ومن غير تسطيب، ومش محتاجة صلاحيات أدمن.
لو نقلت الفولدر لمكان تاني، الموقع يفضل شغال.

ملحوظات:
- لينكات يوتيوب وجيتهاب وتحميل تطبيقات الأندرويد (APK) بتفتح على النت.
- حفظ اللعبة بيتم في المتصفح اللي بتفتح بيه الملف.
- لو صفحة طلعت فاضية: اعمل ريفريش (F5) مرة.
- الصفحة الرئيسية هي index.html اللي في أول فولدر. الألعاب جواها فولدرات، وكل لعبة بتفتح من start.html جوه فولدرها.
- لو فتحت لعبة وعايز ترجع، فيه زرار «الموقع» جواها.
"""


def site_target(url, stage):
    """Where a link into the site points inside the zip; None leaves it alone."""
    rest = url[len(SITE):] if url.startswith(SITE) else url
    if not rest.startswith("/"):
        rest = "/" + rest
    m = re.match(r"^([^?#]*)([?#].*)?$", rest)
    path, suffix = m.group(1), (m.group(2) or "")
    if path.startswith("/downloads/"):
        return None                      # installers stay on the live site
    if path in ("", "/"):
        target = "index.html"
    elif path.endswith("/"):
        target = path.strip("/") + "/index.html"
    else:
        target = path.lstrip("/")
    if not os.path.exists(os.path.join(stage, target)):
        # a game folder ships its entry as start.html, so index.html is the only
        # one in the zip and the home page cannot be missed by double-clicking
        alt = target[:-len("index.html")] + "start.html" if target.endswith("index.html") else None
        if alt and os.path.exists(os.path.join(stage, alt)):
            target = alt
        else:
            return None                  # not shipped here: keep the live link
    return target + suffix


def rel_link(target, page):
    clean = re.split(r"[?#]", target)[0]
    base = os.path.dirname(page) or "."
    return os.path.relpath(clean, base).replace(os.sep, "/") + target[len(clean):]


def rewrite_links(html, page, stage):
    """Same-site links -> relative files; downloads/ -> the live site."""
    def sub(m):
        url = m.group(3)
        if url.startswith(SITE):
            target = site_target(url, stage)
            return m.group(0) if target is None else \
                m.group(1) + m.group(2) + rel_link(target, page) + m.group(2)
        low = url.lower()
        if low.startswith(("http:", "https:", "//", "#", "mailto:", "tel:",
                           "data:", "javascript:", "/")) or not url:
            return m.group(0)
        clean = url.split("?")[0].split("#")[0]
        joined = os.path.normpath(os.path.join(os.path.dirname(page), clean)).replace(os.sep, "/")
        if joined.startswith("downloads/"):
            return m.group(1) + m.group(2) + SITE + "/" + joined + m.group(2)
        return m.group(0)

    return re.sub(r"(\b(?:href|src)=)([\"'])([^\"']*)\2", sub, html)


def write_data_inline(stage):
    """file:// blocks fetch(), so the list pages get their JSON inlined."""
    data = {}
    for name in SITE_DATA:
        path = os.path.join(ROOT, "data", name)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            payload = json.load(f)
        data["data/" + name] = payload
    for game in data.get("data/games.json", {}).get("games", []):
        for field in ("desktop", "apk"):
            if game.get(field):
                game[field] = SITE + "/" + game[field]
        url = game.get("url") or ""
        if url.startswith(SITE):
            target = site_target(url, stage)
            if target:
                game["url"] = target
    with open(os.path.join(stage, "data-inline.js"), "w", encoding="utf-8") as f:
        f.write("window.__MT_DATA=" +
                json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";")


def inline_fonts(root):
    """file:// blocks cross-origin @font-face loads, so the woff2 files ride in the CSS."""
    path = os.path.join(root, "fonts.css")
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as f:
        css = f.read()

    def sub(m):
        full = os.path.join(root, m.group(1))
        if not os.path.exists(full):
            return m.group(0)
        with open(full, "rb") as fh:
            data = base64.b64encode(fh.read()).decode("ascii")
        return "url(data:font/woff2;base64," + data + ")"

    with open(path, "w", encoding="utf-8") as f:
        f.write(re.sub(r"url\((fonts/[^)]+)\)", sub, css))
    shutil.rmtree(os.path.join(root, "fonts"), ignore_errors=True)


def patch_app_js(stage):
    path = os.path.join(stage, "app.js")
    with open(path, encoding="utf-8") as f:
        code = f.read()
    anchor = "function loadJSON(path) {\n    return fetch(path"
    if anchor not in code:
        raise SystemExit("app.js loadJSON changed shape; the offline site build needs updating")
    code = code.replace(
        anchor,
        "function loadJSON(path) {\n"
        "    if (window.__MT_DATA && window.__MT_DATA[path]) {\n"
        "      return Promise.resolve(window.__MT_DATA[path]);\n"
        "    }\n"
        "    return fetch(path", 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(code)


def build_site():
    stage = tempfile.mkdtemp(prefix="site-")
    root = os.path.join(stage, SITE_FOLDER)
    os.makedirs(root)
    try:
        for name in sorted(os.listdir(ROOT)):
            full = os.path.join(ROOT, name)
            if os.path.isfile(full) and (name.endswith(".html") or name in SITE_FILES):
                shutil.copy2(full, os.path.join(root, name))
        for name in SITE_DIRS:
            src = os.path.join(ROOT, name)
            if os.path.isdir(src):
                shutil.copytree(src, os.path.join(root, name),
                                ignore=shutil.ignore_patterns("*.zip", "*.aab", "__pycache__"))
        for name in SITE_GAMES:
            src = os.path.join(ROOT, name)
            if os.path.isdir(src):
                shutil.copytree(src, os.path.join(root, name),
                                ignore=shutil.ignore_patterns("*.zip", "*.aab"))

        # SHEBIN DRIVE: own repo, ES module + runtime map fetch -> bundle it
        shb_src = None
        for game in games_with_desktop():
            if game.get("id") == "shebin-game":
                local, repo = source_dir(game)
                shb_src = local
                if shb_src is None:
                    with tempfile.TemporaryDirectory() as tmp:
                        shb_src = fetch_repo_tarball(repo, tmp)
                        build_shebin_into(shb_src, os.path.join(root, "shebin-game"))
                    shb_src = None
                else:
                    build_shebin_into(shb_src, os.path.join(root, "shebin-game"))
                break

        # One index.html only, at the root. A game opens from its own folder as
        # start.html, so opening the wrong file inside the zip is not possible.
        for game_dir in SITE_GAMES + ["shebin-game"]:
            entry = os.path.join(root, game_dir, "index.html")
            if os.path.exists(entry):
                os.replace(entry, os.path.join(root, game_dir, "start.html"))
                log("entry           %s/start.html" % game_dir)

        write_data_inline(root)
        patch_app_js(root)

        for base, _dirs, files in os.walk(root):
            for name in files:
                if not name.endswith(".html"):
                    continue
                full = os.path.join(base, name)
                page = os.path.relpath(full, root).replace(os.sep, "/")
                with open(full, encoding="utf-8") as f:
                    html = f.read()
                html = html.replace('<script src="app.js" defer></script>',
                                    '<script src="data-inline.js"></script>\n'
                                    '<script src="app.js" defer></script>')
                html = re.sub(r"\n?<link[^>]+rel=[\"']manifest[\"'][^>]*>", "", html)
                html = re.sub(r"\n?<link[^>]+rel=[\"']preload[\"'][^>]*as=[\"']font[\"'][^>]*>", "", html)
                html = rewrite_links(html, page, root)
                with open(full, "w", encoding="utf-8") as f:
                    f.write(html)

        inline_fonts(root)
        with open(os.path.join(root, "README-AR.txt"), "w", encoding="utf-8") as f:
            f.write(SITE_README)
        with open(os.path.join(root, "START.bat"), "w", encoding="utf-8", newline="") as f:
            f.write(start_bat("TANTAWE site"))

        n = write_zip(root, SITE_ZIP, SITE_FOLDER)
        log("%-14s %-18s %6.0f KB  (%d files)"
            % ("site", SITE_FOLDER + "/", os.path.getsize(SITE_ZIP) / 1024, n))
    finally:
        shutil.rmtree(stage, ignore_errors=True)
    return SITE_ZIP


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
    ap.add_argument("--site", action="store_true", help="only the whole-site zip")
    args = ap.parse_args()
    if args.site:
        build_site()
        log("done")
        return 0
    build_all(only=set(args.only) if args.only else None)
    if not args.only:
        build_site()
    log("done")
    return 0


if __name__ == "__main__":
    sys.exit(main())
