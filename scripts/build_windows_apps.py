#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Windows desktop app for every game.

Each game ships as one portable .exe: its own window, its own icon, the game's
own files bundled inside, no browser and no launcher file. The shell is shared
(scripts/windows_app/main.js); only the page it opens, the window title, the
product name and the icon change per game.

The game files come from the same folders the web pages and the desktop zips are
built from, so a game change reaches the web, the APK and the app from one edit.

Run:   python3 scripts/build_windows_apps.py [--only eldawry] [--keep]
Needs: node + `npm install` once in scripts/windows_app/, wine on PATH, and
       roughly 2 GB of free RAM per build.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHELL = os.path.join(ROOT, "scripts", "windows_app")
STAGE_ROOT = os.path.join(ROOT, "build", "windows")

# One row per game. "source" is the folder the web page is built from; it is
# None for a game served out of its own repository, whose clone is found through
# SHEBIN_GAME_DIR (or a sibling checkout).
GAMES = [
    {
        "id": "eldawry",
        "source": os.path.join(ROOT, "games", "football"),
        "entry": "games/football/index.html",
        "title": "EGYPTIAN LEAGUE",
        "app_id": "com.tantawe.eldawry",
        "artifact": "EL-DAWRY-Windows",
        "icon": os.path.join(ROOT, "games", "football", "icon-512.png"),
        "out": "downloads/el-dawry-windows.exe",
    },
    {
        "id": "halwa",
        "source": os.path.join(ROOT, "games", "candy"),
        "entry": "games/candy/index.html",
        "title": "SUGARFALL",
        "app_id": "com.tantawe.halwa",
        "artifact": "SUGARFALL-Windows",
        "icon": os.path.join(ROOT, "games", "candy", "icon-512.png"),
        "out": "downloads/halwa-windows.exe",
    },
    {
        "id": "shebin-game",
        "source": None,
        "entry": "games/shebin-game/index.html",
        "title": "SHEBIN DRIVE",
        "app_id": "com.tantawe.shebingame",
        "artifact": "SHEBIN-DRIVE-Windows",
        "icon": None,
        "out": "downloads/shebin-game-windows.exe",
    },
]

FONTS = ("fonts.css", "fonts")


def log(msg):
    print("windows app: " + msg, flush=True)


def copy_tree(src, dst):
    os.makedirs(dst, exist_ok=True)
    for name in os.listdir(src):
        if name in (".git", "node_modules"):
            continue
        s, d = os.path.join(src, name), os.path.join(dst, name)
        if os.path.isdir(s):
            shutil.copytree(s, d, dirs_exist_ok=True)
        else:
            shutil.copy2(s, d)


def shebin_source():
    """SHEBIN DRIVE lives in its own repository; find the checkout to build from."""
    candidates = []
    if os.environ.get("SHEBIN_GAME_DIR"):
        candidates.append(os.environ["SHEBIN_GAME_DIR"])
    candidates.append(os.path.join(os.path.dirname(ROOT), "shebin-game"))
    for path in candidates:
        if os.path.isdir(path) and os.path.exists(os.path.join(path, "index.html")):
            return path
    return None


def stage_game(game, stage):
    """Put the game's own files under <stage>/game, at the depth its page expects."""
    game_root = os.path.join(stage, "game")
    if game["id"] == "shebin-game":
        src = shebin_source()
        if src is None:
            raise SystemExit("shebin-game: no source checkout found - set SHEBIN_GAME_DIR")
        sys.path.insert(0, os.path.join(ROOT, "scripts"))
        import build_desktop_zips as zips  # noqa: E402
        zips.build_shebin_into(src, os.path.join(game_root, "games", "shebin-game"))
        for name in FONTS:
            s = os.path.join(ROOT, name)
            if os.path.isdir(s):
                shutil.copytree(s, os.path.join(game_root, "games", name), dirs_exist_ok=True)
            elif os.path.exists(s):
                shutil.copy2(s, os.path.join(game_root, "games", name))
        for rel in ("icons/icon-512.png", "icon-512.png", "icon-512x512.png"):
            icon = os.path.join(src, rel)
            if os.path.exists(icon):
                return icon
        return os.path.join(src, "icons", "icon-512.png")

    rel = os.path.dirname(game["entry"])          # e.g. "games/candy"
    copy_tree(game["source"], os.path.join(game_root, rel))
    for name in FONTS:
        s = os.path.join(ROOT, name)
        if os.path.isdir(s):
            shutil.copytree(s, os.path.join(game_root, name), dirs_exist_ok=True)
        elif os.path.exists(s):
            shutil.copy2(s, os.path.join(game_root, name))
    return game["icon"]


def write_project(game, stage, icon):
    manifest = json.load(open(os.path.join(SHELL, "package.json"), encoding="utf-8"))
    package = {
        "name": game["id"],
        "productName": game["title"],
        "version": "1.1.0",
        "description": game["title"] + " desktop app",
        "author": "TANTAWE",
        "main": "main.js",
        "devDependencies": manifest["devDependencies"],
        "build": {
            "appId": game["app_id"],
            "productName": game["title"],
            "copyright": "TANTAWE",
            "directories": {"output": "dist"},
            "files": ["main.js", "config.json", "icon.png", "game/**/*"],
            "asar": True,
            "compression": "normal",
            # 55 locale packs add 41 MB to every app; one is enough here.
            "electronLanguages": ["en-US"],
            "win": {
                "target": [{"target": "portable", "arch": ["x64"]}],
                "icon": "icon.png",
                "artifactName": game["artifact"] + "-${version}.exe",
            },
            "portable": {"artifactName": game["artifact"] + "-${version}.exe"},
        },
    }
    with open(os.path.join(stage, "package.json"), "w", encoding="utf-8") as f:
        json.dump(package, f, indent=2)
    with open(os.path.join(stage, "config.json"), "w", encoding="utf-8") as f:
        json.dump({"entry": game["entry"], "title": game["title"]}, f, indent=2)
    shutil.copy2(os.path.join(SHELL, "main.js"), os.path.join(stage, "main.js"))
    if icon and os.path.exists(icon):
        shutil.copy2(icon, os.path.join(stage, "icon.png"))
    else:
        raise SystemExit("%s: no icon found at %r" % (game["id"], icon))
    # The toolchain may live outside the repository (TANTAWE_WINDOWS_MODULES),
    # which keeps a 500 MB node_modules - or a symlink to it - out of the tree
    # that Pages publishes.
    modules = os.environ.get("TANTAWE_WINDOWS_MODULES") or os.path.join(SHELL, "node_modules")
    if not os.path.isdir(modules):
        raise SystemExit("no electron toolchain: run `npm install` in scripts/windows_app "
                         "or point TANTAWE_WINDOWS_MODULES at an installed node_modules")
    link = os.path.join(stage, "node_modules")
    if os.path.islink(link) or os.path.exists(link):
        os.remove(link) if os.path.islink(link) else shutil.rmtree(link)
    os.symlink(modules, link)


def build(game):
    stage = os.path.join(STAGE_ROOT, game["id"])
    shutil.rmtree(stage, ignore_errors=True)
    os.makedirs(stage, exist_ok=True)
    icon = stage_game(game, stage)
    write_project(game, stage, icon)
    env = dict(os.environ)
    env.setdefault("WINEPREFIX", os.path.expanduser("~/.wine-tantawe"))
    env.setdefault("WINEDLLOVERRIDES", "mscoree,mshtml=")
    env.setdefault("ELECTRON_CACHE", "/tmp/electron-cache")
    builder = os.path.join(stage, "node_modules", ".bin", "electron-builder")
    log("%s: packaging %s" % (game["id"], game["title"]))
    proc = subprocess.run([builder, "--win", "portable", "--x64"], cwd=stage,
                          env=env, capture_output=True, text=True)
    if proc.returncode != 0:
        tail = (proc.stderr or proc.stdout or "")[-1200:]
        raise SystemExit("%s: electron-builder failed:\n%s" % (game["id"], tail))
    built = [f for f in os.listdir(os.path.join(stage, "dist")) if f.endswith(".exe")]
    if not built:
        raise SystemExit("%s: no .exe produced" % game["id"])
    src = os.path.join(stage, "dist", built[0])
    out = os.path.join(ROOT, game["out"])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    shutil.copy2(src, out)
    log("%-12s %-18s %6.1f MB  %s"
        % (game["id"], os.path.basename(out), os.path.getsize(out) / (1024 * 1024), game["out"]))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", action="append", default=None, help="game id, repeatable")
    ap.add_argument("--keep", action="store_true", help="keep the staging folders")
    args = ap.parse_args()
    games = [g for g in GAMES if not args.only or g["id"] in args.only]
    if not games:
        raise SystemExit("no game matched --only")
    for game in games:
        build(game)
    if not args.keep:
        shutil.rmtree(STAGE_ROOT, ignore_errors=True)
    print("windows apps: %d built" % len(games))


if __name__ == "__main__":
    main()
