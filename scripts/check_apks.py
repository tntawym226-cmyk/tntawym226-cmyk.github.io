#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Report how every APK in downloads/ compares with the site it belongs to.

An APK is built and owned by the packaging agent, not by this build. This check
never blocks a site build: it prints what it sees and exits 0, so a stale APK
can never stop the exes, the zips and the pages from shipping. Pass --strict
when you do want a non-zero exit, for a CI job that watches the APKs themselves.

What it looks at:

  - the URL the app opens            (data/games.json "url")        -> DRIFT
  - the path the app claims, so it never hijacks the rest of the site -> DRIFT
  - the signing certificate that .well-known/assetlinks.json lists  -> DRIFT
  - the orientation the game's own web manifest declares           -> DRIFT
    when it disagrees with the APK: the app and the page must want the
    same screen, or one of them rotates and the other does not
  - a screen the app or the web manifest pins, and the name it shows -> WARNING

An offline build (the game itself under assets/www, no launch URL) has no shell
to compare, so the launch-URL, assetlinks and certificate checks are skipped for
it and the script says why. Its name and version are still read and reported.

Run:   python3 scripts/check_apks.py [--strict]
Needs: python3; keytool (ships with a JDK) for the certificate fingerprint.
"""
import argparse
import json
import os
import re
import struct
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_HOST = "tntawym226-cmyk.github.io"
ASSETLINKS = os.path.join(ROOT, ".well-known", "assetlinks.json")

CHUNK_STRING_POOL = 0x0001
CHUNK_TABLE = 0x0002
CHUNK_PACKAGE = 0x0200
CHUNK_TYPE = 0x0201
CHUNK_START_ELEMENT = 0x0102
CHUNK_END_ELEMENT = 0x0103

META_URL = "android.support.customtabs.trusted.DEFAULT_URL"
META_ORIENTATION = "android.support.customtabs.trusted.SCREEN_ORIENTATION"


# --------------------------------------------------------------------------- #
# binary Android resources
# --------------------------------------------------------------------------- #
def _string_pool(blob, off):
    _t, _h, _size = struct.unpack_from("<HHI", blob, off)
    count, _styles, flags, strings_start, _s = struct.unpack_from("<IIIII", blob, off + 8)
    utf8 = bool(flags & 0x100)
    offsets = [struct.unpack_from("<I", blob, off + 28 + 4 * i)[0] for i in range(count)]
    base = off + strings_start
    out = []
    for o in offsets:
        p = base + o
        if utf8:
            n = blob[p]
            p += 1
            if n & 0x80:
                p += 1
            n2 = blob[p]
            p += 1
            if n2 & 0x80:
                n2 = ((n2 & 0x7F) << 8) | blob[p]
                p += 1
            out.append(blob[p:p + n2].decode("utf-8", "replace"))
        else:
            n = struct.unpack_from("<H", blob, p)[0]
            p += 2
            if n & 0x8000:
                n2 = struct.unpack_from("<H", blob, p)[0]
                p += 2
                n = ((n & 0x7FFF) << 16) | n2
            out.append(blob[p:p + 2 * n].decode("utf-16-le", "replace"))
    return out


def _pool_at(blob, off):
    """Strings of the pool chunk that starts at off."""
    return _string_pool(blob, off)


def xml_strings(blob):
    off = 8
    while off + 8 <= len(blob):
        t, _h, size = struct.unpack_from("<HHI", blob, off)
        if size <= 0:
            break
        if t == CHUNK_STRING_POOL:
            return _pool_at(blob, off)
        off += size
    return []


def arsc_strings(blob):
    out = []
    off = 12
    while off + 8 <= len(blob):
        t, _h, size = struct.unpack_from("<HHI", blob, off)
        if size <= 0:
            break
        if t == CHUNK_STRING_POOL:
            out.extend(_pool_at(blob, off))
        off += size
    return out


def resolve_resource(arsc, resid):
    """The default-configuration value of a compiled resource id, or None."""
    want_pkg = (resid >> 24) & 0xFF
    want_type = (resid >> 16) & 0xFF
    want_entry = resid & 0xFFFF

    off = 12
    t, _h, size = struct.unpack_from("<HHI", arsc, off)
    if t != CHUNK_STRING_POOL:
        return None
    strings = _pool_at(arsc, off)
    off += size

    while off + 8 <= len(arsc):
        t, header, size = struct.unpack_from("<HHI", arsc, off)
        if size <= 0:
            break
        if t == CHUNK_PACKAGE and struct.unpack_from("<I", arsc, off + 8)[0] == want_pkg:
            inner = off + header
            while inner < off + size:
                it, ihdr, isz = struct.unpack_from("<HHI", arsc, inner)
                if isz <= 0:
                    break
                if it == CHUNK_TYPE and arsc[inner + 8] == want_type:
                    config_size = struct.unpack_from("<I", arsc, inner + 20)[0]
                    config = arsc[inner + 20:inner + 20 + config_size]
                    if any(config[4:]):  # a locale/DPI variant, not the default
                        inner += isz
                        continue
                    entry_offset = struct.unpack_from("<I", arsc, inner + ihdr + 4 * want_entry)[0]
                    if entry_offset == 0xFFFFFFFF:
                        inner += isz
                        continue
                    entries_start = struct.unpack_from("<I", arsc, inner + 16)[0]
                    entry = inner + entries_start + entry_offset
                    entry_size, flags, _key = struct.unpack_from("<HHI", arsc, entry)
                    if flags & 0x0001:  # a bag, not a single value
                        inner += isz
                        continue
                    _vsize, _res0, dtype, data = struct.unpack_from("<HBBI", arsc, entry + entry_size)
                    if dtype == 0x03 and data < len(strings):
                        return strings[data]
                    return data
                inner += isz
        off += size
    return None


def xml_elements(blob):
    """Walk a binary XML file -> [(depth, tag, {attribute: raw string or resource id})]."""
    pool = xml_strings(blob)
    off = 8
    depth = 0
    out = []
    while off + 8 <= len(blob):
        t, _h, size = struct.unpack_from("<HHI", blob, off)
        if size <= 0:
            break
        if t == CHUNK_START_ELEMENT:
            # chunk header is 16 bytes: type, header size, size, line, comment
            _ns, name, attr_start, attr_size, attr_count = struct.unpack_from("<IIHHH", blob, off + 16)
            attrs = {}
            for i in range(attr_count):
                a = off + 16 + attr_start + i * attr_size
                _ans, aname, araw, _av, _adt, _r0, adata = struct.unpack_from("<IIIHBBi", blob, a)
                key = pool[aname] if aname < len(pool) else "?"
                attrs[key] = pool[araw] if araw != 0xFFFFFFFF and araw < len(pool) else adata
            out.append((depth, pool[name] if name < len(pool) else "?", attrs))
            depth += 1
        elif t == CHUNK_END_ELEMENT:
            depth = max(0, depth - 1)
        off += size
    return out


# --------------------------------------------------------------------------- #
# one APK
# --------------------------------------------------------------------------- #
def apk_facts(path):
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        manifest = z.read("AndroidManifest.xml")
        resources = z.read("resources.arsc") if "resources.arsc" in names else b""

    facts = {"package": None, "version_name": None, "version_code": None,
             "label": None, "default_url": None, "orientation": None, "data": []}

    def value(raw):
        """A manifest value: the string itself, or what a resource id points at."""
        if isinstance(raw, str):
            return raw
        return resolve_resource(resources, raw) if raw is not None else None

    for _depth, tag, attrs in xml_elements(manifest):
        if tag == "manifest":
            facts["package"] = attrs.get("package")
            facts["version_name"] = attrs.get("versionName")
            facts["version_code"] = attrs.get("versionCode")
        elif tag == "application":
            facts["label"] = value(attrs.get("label"))
        elif tag == "data":
            facts["data"].append(dict(attrs))
        elif tag == "meta-data":
            if attrs.get("name") == META_URL:
                facts["default_url"] = value(attrs.get("value"))
            elif attrs.get("name") == META_ORIENTATION:
                facts["orientation"] = value(attrs.get("value"))

    facts["asset_files"] = sum(1 for n in names if n.startswith("assets/www/"))
    facts["urls_in_apk"] = [s for s in arsc_strings(resources) if s.startswith("http")]
    facts["strings"] = xml_strings(manifest) + facts["urls_in_apk"]
    return facts


def signing_fingerprint(path):
    """SHA-256 of the signing certificate, or None when keytool cannot read it."""
    try:
        proc = subprocess.run(["keytool", "-printcert", "-jarfile", path],
                              capture_output=True, text=True)
    except FileNotFoundError:
        return None
    if proc.returncode != 0:
        return None
    m = re.search(r"SHA256:\s*([0-9A-F:]{95})", proc.stdout)
    return m.group(1).strip() if m else None


def load_assetlinks():
    if not os.path.exists(ASSETLINKS):
        return []
    with open(ASSETLINKS, encoding="utf-8") as f:
        return json.load(f)


def web_manifest(game):
    """Find the game's own web manifest, and the orientation it declares.

    Returns (orientation or None, path or None). A game served from its own
    repository (SHEBIN DRIVE) has no copy in this tree, so a clone that sits
    next to this one is checked as well; when no file is found the orientation
    comparison is skipped and said so, never silently passed.
    """
    url = game.get("url") or ""
    candidates = []
    if SITE_HOST in url:
        rel = url.split(SITE_HOST, 1)[1].strip("/")
        if rel:
            candidates.append(os.path.join(ROOT, rel, "manifest.webmanifest"))
    candidates.append(os.path.join(os.path.dirname(ROOT), "shebin-game",
                                   "manifest.webmanifest"))
    shebin_src = os.environ.get("SHEBIN_GAME_DIR")
    if shebin_src:
        candidates.append(os.path.join(shebin_src, "manifest.webmanifest"))
    for path in candidates:
        if not os.path.exists(path):
            continue
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
        except (OSError, ValueError) as err:
            print("apk check: %s: the web manifest could not be read (%s)"
                  % (os.path.relpath(path, ROOT), err))
            return None, path
        return data.get("orientation"), path
    return None, None


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--strict", action="store_true",
                        help="exit 1 when an APK has drifted, for a job that watches the APKs")
    args = parser.parse_args()
    with open(os.path.join(ROOT, "data", "games.json"), encoding="utf-8") as f:
        games = [g for g in json.load(f)["games"] if g.get("apk")]
    if not games:
        print("apk check: no game carries an APK")
        return 0

    known = {}
    for entry in load_assetlinks():
        target = entry.get("target") or {}
        known[target.get("package_name")] = [f.upper() for f in target.get("sha256_cert_fingerprints") or []]

    problems = []
    warnings = []
    for game in games:
        rel = game["apk"]
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            problems.append("%s: the file is missing" % rel)
            continue
        facts = apk_facts(path)
        want_url = game["url"]
        want_path = "/" + want_url.split(SITE_HOST, 1)[1].lstrip("/") if SITE_HOST in want_url else "/"

        # Two kinds of APK ship here. A trusted-web-activity shell opens the live
        # site, so its launch URL, its claimed path and its signing certificate
        # matter. An offline build carries the game itself under assets/www and
        # never opens a URL; comparing it with the site's address would report
        # drift that does not exist, so those checks are skipped for it and the
        # reason is printed.
        offline = bool(facts["asset_files"]) and not facts["default_url"] and not any(
            d.get("scheme") == "https" for d in facts["data"])
        if offline:
            print("apk check: %s: offline build (%d files under assets/www, no launch URL), "
                  "so the launch-URL, assetlinks and certificate checks do not apply"
                  % (rel, facts["asset_files"]))

        if not offline and facts["package"] not in known:
            problems.append("%s: package %r is not listed in .well-known/assetlinks.json"
                            % (rel, facts["package"]))

        if not offline and (facts["default_url"] or "").rstrip("/") != want_url.rstrip("/"):
            problems.append("%s: the app opens %s, but the site says %s"
                            % (rel, facts["default_url"], want_url))

        # The app must claim its own path only, never the whole site: a filter
        # with a scheme but no host or no path would swallow every link on the
        # domain. Values may be resource references, so presence is what is
        # checked, and a plain string is compared with the site.
        scoped = False
        for d in facts["data"]:
            if d.get("scheme") != "https":
                continue
            prefix_key = next((k for k in ("pathPrefix", "path", "pathPattern") if k in d), None)
            if "host" not in d or prefix_key is None:
                continue
            host, prefix = d.get("host"), d.get(prefix_key)
            if isinstance(host, str) and host != SITE_HOST:
                continue
            if isinstance(prefix, str) and not want_path.startswith(prefix):
                continue
            scoped = True
        if not offline and not scoped:
            problems.append("%s: no intent filter claims %s on %s with both a host and a path"
                            % (rel, want_path, SITE_HOST))

        if not offline:
            fp = signing_fingerprint(path)
            if fp is None:
                print("apk check: %s: keytool could not read the certificate, "
                      "fingerprint not checked" % rel)
            elif facts["package"] in known and fp.upper() not in known[facts["package"]]:
                problems.append("%s: signing certificate %s is not the one assetlinks.json "
                                "lists for %s" % (rel, fp, facts["package"]))

        # The app and the page must ask for the same screen. When they disagree
        # one of them rotates and the other stays put, so that fails.
        web_orientation, web_path = web_manifest(game)
        free = (None, "", "any", "unspecified")
        apk_pin = None if facts["orientation"] in free else facts["orientation"]
        web_pin = None if (web_orientation or "").lower() in free else web_orientation
        if offline:
            # An offline build sets the screen on its own activity, not in the
            # shell's meta-data this check reads, so there is nothing to compare.
            pass
        elif web_path is None:
            print("apk check: %s: no web manifest found in this tree, the orientation "
                  "was not compared" % rel)
        elif apk_pin and web_pin and apk_pin.lower() != web_pin.lower():
            problems.append("%s: the app pins the screen to %s but the game's web manifest "
                            "says %s - the page and the app must want the same screen"
                            % (rel, apk_pin, web_pin))

        # These only look stale until the APK is rebuilt, so they warn.
        if apk_pin and not web_pin:
            warnings.append("%s: the app pins the screen to %s while the game now adapts to both "
                            "- rebuild the APK to let it rotate" % (rel, apk_pin))
        if web_pin:
            warnings.append("%s: the game's web manifest pins the screen to %s, so the page "
                            "installs as a %s-only app - change it to any once the page lays "
                            "out in both" % (rel, web_pin, web_pin))

        names = [str(game.get("title", {}).get(k) or "") for k in ("ar", "en")]
        names = [n for n in names if n]
        shown = (facts["label"] or "").upper()
        if names and shown and not any(n.upper() in shown for n in names):
            warnings.append("%s: the app calls itself %r, the site calls it %s - rebuild the APK "
                            "to carry the new name" % (rel, facts["label"], " / ".join(names)))

        print("apk check: %-24s %-26s v%s  opens %s  screen apk=%s web=%s  name %r"
              % (rel, facts["package"], facts["version_name"],
                 "(offline build)" if offline else facts["default_url"],
                 facts["orientation"], web_orientation or "(no manifest)", facts["label"]))

    for w in warnings:
        print("apk check: WARNING " + w)
    for p in problems:
        print("apk check: DRIFT " + p)
    if problems:
        print("apk check: %d APK problem(s) belong to the APK owner - the site build "
              "carries on" % len(problems))
        if args.strict:
            return 1
        return 0
    print("apk check: %d APK(s) checked, nothing to report" % len(games))
    return 0


if __name__ == "__main__":
    sys.exit(main())
