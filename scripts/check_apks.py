#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Check that every APK in downloads/ still matches the site it belongs to.

A Trusted Web Activity APK is a shell: it opens the game's live URL in Chrome, so
a game update reaches the APK with no rebuild. What can drift is the shell itself:

  - the URL the app opens (data/games.json "url")
  - the host and path the app claims, so it never hijacks the rest of the site
  - the signing certificate, which .well-known/assetlinks.json must list, or
    Android will not treat the app as the owner of that site

This script reads each APK's binary manifest, its string resources and its
signing certificate, and exits non-zero when one of them no longer matches the
repo. build.py runs it, so a game whose name or URL changed cannot ship with an
APK that still points somewhere else.

Run:   python3 scripts/check_apks.py
Needs: python3; keytool (ships with a JDK) for the certificate fingerprint.
"""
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

TYPE_STRING_POOL = 0x0001
TYPE_TABLE = 0x0002
TYPE_XML = 0x0003
TYPE_START_ELEMENT = 0x0102


def _string_pool(data, off):
    """Decode the string pool chunk at off -> list of strings."""
    _t, _h, size = struct.unpack_from("<HHI", data, off)
    count, _styles, flags, strings_start, _sstart = struct.unpack_from("<IIIII", data, off + 8)
    utf8 = bool(flags & 0x100)
    offsets = [struct.unpack_from("<I", data, off + 28 + 4 * i)[0] for i in range(count)]
    base = off + strings_start
    out = []
    for o in offsets:
        p = base + o
        if utf8:
            n = data[p]
            p += 1
            if n & 0x80:
                p += 1
            n2 = data[p]
            p += 1
            if n2 & 0x80:
                n2 = ((n2 & 0x7F) << 8) | data[p]
                p += 1
            out.append(data[p:p + n2].decode("utf-8", "replace"))
        else:
            n = struct.unpack_from("<H", data, p)[0]
            p += 2
            if n & 0x8000:
                n2 = struct.unpack_from("<H", data, p)[0]
                p += 2
                n = ((n & 0x7FFF) << 16) | n2
            out.append(data[p:p + 2 * n].decode("utf-16-le", "replace"))
    return out, size


def xml_strings(blob):
    """Every string in a binary XML file."""
    off = 8
    while off + 8 <= len(blob):
        t, _h, size = struct.unpack_from("<HHI", blob, off)
        if size <= 0:
            break
        if t == TYPE_STRING_POOL:
            return _string_pool(blob, off)[0]
        off += size
    return []


def arsc_strings(blob):
    """Every string in a compiled resource table."""
    out = []
    off = 12  # skip the RES_TABLE header
    while off + 8 <= len(blob):
        t, _h, size = struct.unpack_from("<HHI", blob, off)
        if size <= 0:
            break
        if t == TYPE_STRING_POOL:
            out.extend(_string_pool(blob, off)[0])
        elif t == TYPE_TABLE:
            pass
        off += size
    return out


def xml_elements(blob):
    """Walk a binary XML file -> (depth, tag, {attribute: value}) in document order.

    Values are the raw strings when the attribute stores one; a reference
    (@string/...) comes back as the integer resource id, which callers treat as
    'not known here'.
    """
    pool = xml_strings(blob)
    off = 8
    depth = 0
    out = []
    while off + 8 <= len(blob):
        t, _h, size = struct.unpack_from("<HHI", blob, off)
        if size <= 0:
            break
        if t == TYPE_START_ELEMENT:
            # chunk header is 16 bytes (type, header size, size, line, comment)
            _ns, name, attr_start, attr_size, attr_count = struct.unpack_from("<IIHHH", blob, off + 16)
            attrs = {}
            for i in range(attr_count):
                a = off + 16 + attr_start + i * attr_size
                _ans, aname, araw, _av, _adt, _r0, adata = struct.unpack_from("<IIIHBBi", blob, a)
                key = pool[aname] if aname < len(pool) else "?"
                if araw != 0xFFFFFFFF and araw < len(pool):
                    attrs[key] = pool[araw]
                else:
                    attrs[key] = adata
            out.append((depth, pool[name] if name < len(pool) else "?", attrs))
            depth += 1
        elif t == 0x0103:  # end element
            depth = max(0, depth - 1)
        off += size
    return out


def apk_facts(path):
    """Read the shell facts out of one APK."""
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        manifest = z.read("AndroidManifest.xml")
        resources = z.read("resources.arsc") if "resources.arsc" in names else b""

    elements = xml_elements(manifest)
    facts = {"package": None, "version_name": None, "version_code": None,
             "label": None, "default_url": None, "data": []}
    for depth, tag, attrs in elements:
        if tag == "manifest":
            facts["package"] = attrs.get("package")
            facts["version_name"] = attrs.get("versionName")
            facts["version_code"] = attrs.get("versionCode")
        elif tag == "data":
            facts["data"].append(dict(attrs))
        elif tag == "meta-data" and attrs.get("name") == "android.support.customtabs.trusted.DEFAULT_URL":
            facts["default_url"] = attrs.get("value")

    # A value that is a resource reference is not in the manifest; the strings
    # it points at live in the resource table, so take the URL from there.
    urls = [s for s in arsc_strings(resources) if s.startswith("http")]
    if not isinstance(facts["default_url"], str):
        mine = [u for u in urls if u.rstrip("/").endswith(("shebin-game", "football", "candy"))]
        facts["default_url"] = mine[0] if len(mine) == 1 else None
    facts["urls_in_apk"] = urls
    facts["strings"] = xml_strings(manifest) + arsc_strings(resources)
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


def main():
    with open(os.path.join(ROOT, "data", "games.json"), encoding="utf-8") as f:
        games = [g for g in json.load(f)["games"] if g.get("apk")]
    if not games:
        print("apk check: no game carries an APK")
        return 0

    links = load_assetlinks()
    known = {}
    for entry in links:
        target = entry.get("target") or {}
        known[target.get("package_name")] = [f.upper() for f in target.get("sha256_cert_fingerprints") or []]

    problems = []
    for game in games:
        rel = game["apk"]
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            problems.append("%s: file is missing" % rel)
            continue
        facts = apk_facts(path)
        want_url = game["url"]
        want_path = "/" + want_url.split(SITE_HOST, 1)[1].lstrip("/") if SITE_HOST in want_url else "/"

        if facts["package"] not in known:
            problems.append("%s: package %r is not listed in .well-known/assetlinks.json"
                            % (rel, facts["package"]))

        if want_url.rstrip("/") not in [u.rstrip("/") for u in facts["urls_in_apk"]]:
            problems.append("%s: the app does not open %s (it carries: %s)"
                            % (rel, want_url, ", ".join(facts["urls_in_apk"]) or "no URL"))

        # The app must claim its own path only, never the whole site: a filter
        # with a scheme but no host or no path would swallow every link on the
        # domain. Values may be resource references, so presence is what is
        # checked; a plain string is checked against the site too.
        scoped = False
        for d in facts["data"]:
            if d.get("scheme") != "https":
                continue
            prefix_key = next((k for k in ("pathPrefix", "path", "pathPattern") if k in d), None)
            if "host" not in d or prefix_key is None:
                continue
            host = d.get("host")
            prefix = d.get(prefix_key)
            if isinstance(host, str) and host != SITE_HOST:
                continue
            if isinstance(prefix, str) and not want_path.startswith(prefix):
                continue
            scoped = True
        if not scoped:
            problems.append("%s: no intent filter claims %s on %s with both a host and a path"
                            % (rel, want_path, SITE_HOST))

        # The name on the phone comes from the APK, not from the site, so it can
        # fall behind when a game is renamed. Cosmetic, so it warns instead of
        # failing the build - but it is exactly the kind of drift that makes a
        # download look forgotten, so it is said out loud every time.
        names = [str(game.get("title", {}).get(k) or "") for k in ("ar", "en")]
        names = [n for n in names if n]
        haystack = " ".join(str(x) for x in facts["strings"]).upper()
        if names and not any(n.upper() in haystack for n in names):
            print("apk check: WARNING %s: the app is not named %s any more - rebuild the APK "
                  "to carry the new name" % (rel, " / ".join(names)))

        fp = signing_fingerprint(path)
        if fp is None:
            print("apk check: %s: keytool could not read the certificate, fingerprint not checked" % rel)
        elif facts["package"] in known and fp.upper() not in known[facts["package"]]:
            problems.append("%s: signing certificate %s is not the fingerprint in assetlinks.json for %s"
                            % (rel, fp, facts["package"]))

        print("apk check: %-24s %-28s v%s  opens %s  %s"
              % (rel, facts["package"], facts["version_name"], facts["default_url"], fp or "-"))

    for p in problems:
        print("apk check: FAIL " + p, file=sys.stderr)
    if problems:
        return 1
    print("apk check: %d APK(s) match data/games.json and assetlinks.json" % len(games))
    return 0


if __name__ == "__main__":
    sys.exit(main())
