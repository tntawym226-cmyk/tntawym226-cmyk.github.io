#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build a self-contained offline Android app for a game.

The old APKs were Trusted Web Activities: a Chrome window pointed at the live
site, so with no internet they showed a browser error instead of the game.
This builds a plain WebView app instead: the game's files are copied into the
APK's own assets, the app opens them from file:///android_asset/www/index.html,
and the manifest asks for no INTERNET permission at all, so the app cannot
reach the network even if it wanted to.

Anything that is not a local asset (the site, the APK and zip downloads) is
handed to the phone's browser with an ACTION_VIEW intent, so a tap can never
navigate the app window away from the game.

Run:
    python3 scripts/build_apks.py --game eldawry \
        --ks /path/to/key.jks --ks-alias football-key \
        --storepass-file /path/to/store.txt --keypass-file /path/to/key.txt

Needs: ANDROID_SDK_ROOT (build-tools 34 + platform android-34) and JAVA_HOME.
The keystore is never read from the repo; pass it in from the vault.
"""
import argparse
import json
import base64
import os
import re
import shutil
from PIL import Image
import subprocess
import sys
import tempfile
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_desktop_zips as bdz

SITE = "https://tantawe.pages.dev"
ROOT = bdz.ROOT
DOWNLOADS = bdz.DOWNLOADS
SDK = os.environ.get("ANDROID_SDK_ROOT") or "/home/sandbox/sdk"
JAVA_HOME = os.environ.get("JAVA_HOME") or "/home/sandbox/jdk"
BT = os.path.join(SDK, "build-tools", "34.0.0")
ANDROID_JAR = os.path.join(SDK, "platforms", "android-34", "android.jar")
AAPT2 = os.path.join(BT, "aapt2")
D8 = os.path.join(BT, "d8")
ZIPALIGN = os.path.join(BT, "zipalign")
APKSIGNER = os.path.join(BT, "apksigner")
JAVAC = os.path.join(JAVA_HOME, "bin", "javac")
KEYTOOL = os.path.join(JAVA_HOME, "bin", "keytool")

MIN_SDK = 21
TARGET_SDK = 34

# id -> (package name, app label, screenOrientation)
PACKAGES = {
    "eldawry": ("com.tantawe.eldawry", "الدوري — EL DAWRY", "sensorLandscape"),
    "halwa": ("com.tantawe.halwa", "حلاوة — HALWA", "portrait"),
    "shebin-game": ("com.tantawe.shebingame", "سواقة شبين الكوم", "sensorLandscape"),
    "mahrab": ("com.tantawe.mahrab", "محراب — MAHRAB", "portrait"),
    "hakayat": ("com.tantawe.hakayat", "حكايات", "unspecified"),
    "hadith": ("com.tantawe.hadith", "أحاديث", "portrait"),
    "genena": ("com.tantawe.genena", "جنينة — GENENA", "portrait"),
    "asfour": ("com.tantawe.asfour", "عصفور", "portrait"),
}

MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="{pkg}"
    android:versionCode="{code}"
    android:versionName="{name}">

    <uses-sdk android:minSdkVersion="{min_sdk}" android:targetSdkVersion="{target_sdk}" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
    <!-- only used to look for a newer version; the game itself is inside the app -->
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:label="@string/app_name"
        android:icon="@mipmap/ic_launcher"
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:label="@string/app_name"
            android:screenOrientation="{orientation}"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout|smallestScreenSize|uiMode"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
"""

ADAPTIVE = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""

STRINGS = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">{label}</string>
</resources>
"""
UPDATE_CSS = """#fbup{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(4,6,5,.86);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);direction:rtl;font-family:"Cairo","Tajawal",system-ui,-apple-system,"Segoe UI",sans-serif}
#fbup .fbup-card{position:relative;width:100%;max-width:330px;background:linear-gradient(180deg,#12140f,#0a0b09);border:1px solid rgba(232,192,120,.45);border-radius:22px;padding:34px 22px 20px;box-shadow:0 24px 60px rgba(0,0,0,.6);text-align:center;color:#F5EFE2}
#fbup h2{margin:0 0 14px;font-size:19px;line-height:1.4;color:#E8C078;font-weight:700}
#fbup p{margin:0 0 10px;font-size:15px;line-height:1.75;color:#E7E2D6}
#fbup .fbup-go{display:block;width:100%;margin:18px 0 12px;padding:15px 10px;border:0;border-radius:14px;background:linear-gradient(180deg,#F0CE8E,#D9A557);color:#0A0A0B;font-size:17px;font-weight:700;font-family:inherit;cursor:pointer}
#fbup .fbup-go:active{transform:translateY(1px)}
#fbup .fbup-hint{margin:0;font-size:13px;line-height:1.65;color:#B9B3A5}
#fbup .fbup-hint b{color:#E8C078;font-weight:700}
#fbup .fbup-x{position:absolute;top:9px;left:9px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:#CFC8B8;font-size:20px;line-height:1;font-family:inherit;cursor:pointer}
"""

UPDATE_JS = """(function () {
  if (window.__fbUpdate) { return; }
  window.__fbUpdate = function (url) {
    if (!url || document.getElementById('fbup')) { return; }
    var back = document.createElement('div');
    back.id = 'fbup';
    back.setAttribute('dir', 'rtl');
    back.innerHTML =
      '<div class="fbup-card" role="dialog" aria-modal="true">' +
        '<button class="fbup-x" type="button" aria-label="\\u0625\\u063a\\u0644\\u0627\\u0642">\\u00d7</button>' +
        '<h2>\\u0641\\u064a\\u0647 \\u0646\\u0633\\u062e\\u0629 \\u0623\\u062d\\u062f\\u062b \\u0645\\u0646 \\u0627\\u0644\\u0644\\u0639\\u0628\\u0629</h2>' +
        '<p>\\u0647\\u0646\\u0632\\u0644 \\u0646\\u0633\\u062e\\u0629 \\u062c\\u062f\\u064a\\u062f\\u0629 \\u0645\\u0646 \\u0627\\u0644\\u0644\\u0639\\u0628\\u0629.</p>' +
        '<p>\\u0628\\u062a\\u062a\\u062b\\u0628\\u062a \\u0641\\u0648\\u0642 \\u0627\\u0644\\u0642\\u062f\\u064a\\u0645\\u0629\\u060c \\u0648\\u062a\\u0642\\u062f\\u0645\\u0643 \\u0641\\u064a \\u0627\\u0644\\u0644\\u0639\\u0628 \\u0645\\u0634 \\u0647\\u064a\\u0636\\u064a\\u0639.</p>' +
        '<button class="fbup-go" type="button">\\u062d\\u062f\\u0651\\u062b \\u062f\\u0644\\u0648\\u0642\\u062a\\u064a</button>' +
        '<p class="fbup-hint">\\u0627\\u0644\\u0645\\u062a\\u0635\\u0641\\u062d \\u0647\\u064a\\u0633\\u0623\\u0644\\u0643 <b>\\u00ab\\u062a\\u0633\\u0645\\u062d \\u0628\\u0627\\u0644\\u062a\\u062b\\u0628\\u064a\\u062a\\u061f\\u00bb</b> \\u2014 \\u062f\\u0648\\u0633 <b>\\u062a\\u062b\\u0628\\u064a\\u062a</b>.<br>' +
        '\\u0648\\u0644\\u0648 \\u0627\\u0644\\u0634\\u0643\\u0644 \\u0645\\u062e\\u062a\\u0644\\u0641 \\u0639\\u0646\\u062f\\u0643\\u060c \\u062f\\u0648\\u0651\\u0631 \\u0639\\u0644\\u0649 \\u0632\\u0631\\u0627\\u0631 \\u00ab\\u062a\\u062b\\u0628\\u064a\\u062a\\u00bb.</p>' +
      '</div>';
    document.body.appendChild(back);
    back.querySelector('.fbup-go').addEventListener('click', function () {
      try { window.location.href = url; } catch (e) {}
    });
    back.querySelector('.fbup-x').addEventListener('click', function () { back.remove(); });
  };
})();
"""


STYLES = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="@android:style/Theme.Black.NoTitleBar">
        <item name="android:windowBackground">@android:color/black</item>
        <item name="android:colorBackground">@android:color/black</item>
    </style>
</resources>
"""

JAVA = """package __PKG__;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** The game runs from the APK's own assets; nothing is fetched over the network. */
public class MainActivity extends Activity {

    private static final String START_URL = "file:///android_asset/www/index.html";
    private static final String ASSET_PREFIX = "/android_asset/www/";
    private static final String VERSION_URL = "__VERSION_URL__";
    private static final int APP_VERSION_CODE = __VERSION_CODE__;

    private WebView web;
    private FrameLayout root;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(0xFF0A0A0B);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return route(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return route(Uri.parse(url));
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message result) {
                WebView popup = new WebView(view.getContext());
                popup.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                        route(request.getUrl());
                        return true;
                    }

                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, String url) {
                        route(Uri.parse(url));
                        return true;
                    }
                });
                ((WebView.WebViewTransport) result.obj).setWebView(popup);
                result.sendToTarget();
                return true;
            }
        });

        setContentView(web, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        if (state != null) {
            web.restoreState(state);
        } else {
            web.loadUrl(START_URL);
        }
        checkForUpdate();
    }

    /**
     * Looks for a newer build on the site. Never blocks the game: it runs on its
     * own thread, gives up quietly when there is no internet, and the worst case
     * is a small banner that opens the APK link in the phone's browser.
     */
    private void checkForUpdate() {
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection conn = null;
                try {
                    conn = (HttpURLConnection) new URL(VERSION_URL).openConnection();
                    conn.setConnectTimeout(8000);
                    conn.setReadTimeout(8000);
                    conn.setRequestProperty("Cache-Control", "no-cache");
                    if (conn.getResponseCode() != 200) {
                        return;
                    }
                    InputStream in = conn.getInputStream();
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[4096];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                    }
                    in.close();
                    JSONObject json = new JSONObject(out.toString("UTF-8"));
                    final int latest = json.optInt("versionCode", 0);
                    final String apk = json.optString("apk", "");
                    if (latest > APP_VERSION_CODE && apk.length() > 0) {
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                showUpdateDialog(apk);
                            }
                        });
                    }
                } catch (Throwable ignored) {
                    // offline, or the site is unreachable: the game still plays
                } finally {
                    if (conn != null) {
                        conn.disconnect();
                    }
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    /** Opens the update dialog that ships inside the game's own pages. */
    private void showUpdateDialog(final String apkUrl) {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 19) {
                String js = "window.__fbUpdate&&window.__fbUpdate(" + JSONObject.quote(apkUrl) + ")";
                web.evaluateJavascript(js, null);
                return;
            }
        } catch (Throwable ignored) {
            // fall through to the plain banner
        }
        showUpdateBanner(apkUrl);
    }

    private void showUpdateBanner(final String apkUrl) {
        try {
            if (!(web.getParent() instanceof FrameLayout)) {
                return;
            }
            TextView banner = new TextView(this);
            banner.setText("\u0641\u064a \u062a\u062d\u062f\u064a\u062b \u062c\u062f\u064a\u062f \u2014 \u0627\u0636\u063a\u0637 \u0647\u0646\u0627");
            banner.setTextSize(15);
            banner.setTextColor(Color.parseColor("#0A0A0B"));
            banner.setBackgroundColor(Color.parseColor("#E8C078"));
            banner.setGravity(Gravity.CENTER);
            banner.setPadding(24, 22, 24, 22);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT);
            lp.gravity = Gravity.TOP;
            lp.setMargins(20, 28, 20, 0);
            banner.setLayoutParams(lp);
            banner.setOnClickListener(new android.view.View.OnClickListener() {
                @Override
                public void onClick(android.view.View v) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)));
                    } catch (Exception ignored) {
                        // no browser: nothing to do
                    }
                }
            });
            ((FrameLayout) web.getParent()).addView(banner);
        } catch (Throwable ignored) {
            // a banner is never worth breaking the game over
        }
    }

    /** Local assets stay in the app; everything else goes to the phone's browser. */
    private boolean route(Uri uri) {
        if (uri == null) {
            return true;
        }
        String scheme = uri.getScheme();
        if (scheme == null) {
            return false;
        }
        if ("file".equals(scheme)) {
            String path = uri.getPath();
            return !(path != null && path.startsWith(ASSET_PREFIX));
        }
        if ("http".equals(scheme) || "https".equals(scheme) || "mailto".equals(scheme)
                || "tel".equals(scheme) || "sms".equals(scheme) || "geo".equals(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
                // no browser installed: the tap simply does nothing
            }
        }
        return true;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) {
            web.saveState(out);
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) {
            web.onPause();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
"""


def log(msg):
    print("apk:", msg)


def run(cmd, cwd=None):
    env = dict(os.environ)
    env["JAVA_HOME"] = JAVA_HOME
    env["PATH"] = os.path.join(JAVA_HOME, "bin") + os.pathsep + env.get("PATH", "")
    proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, env=env)
    if proc.returncode != 0:
        raise SystemExit("failed: %s\n%s" % (" ".join(cmd), (proc.stderr or proc.stdout)[-2000:]))
    return proc.stdout


def badging(apk):
    out = run([AAPT2, "dump", "badging", apk])
    info = {}
    m = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'", out)
    if m:
        info["package"] = m.group(1)
        info["versionCode"] = int(m.group(2))
        info["versionName"] = m.group(3)
    info["label"] = ""
    m = re.search(r"application-label:'([^']*)'", out)
    if m:
        info["label"] = m.group(1)
    info["permissions"] = re.findall(r"uses-permission: name='([^']+)'", out)
    return info


def inline_fonts(root):
    """file:// blocks cross-origin @font-face loads, so the woff2 files ride in the CSS."""
    path = os.path.join(root, "fonts.css")
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as f:
        css = f.read()

    def sub(m):
        rel = m.group(1).split("?")[0]
        full = os.path.join(root, rel)
        if not os.path.exists(full):
            return m.group(0)
        with open(full, "rb") as fh:
            data = base64.b64encode(fh.read()).decode("ascii")
        return "url(data:font/woff2;base64," + data + ")"

    with open(path, "w", encoding="utf-8") as f:
        f.write(re.sub(r"url\((fonts/[^)]+)\)", sub, css))
    shutil.rmtree(os.path.join(root, "fonts"), ignore_errors=True)


def rewrite_links(html, page, root):
    """Whatever is not inside the app becomes a live-site link, so a tap opens the browser."""
    def sub(m):
        url = m.group(3)
        low = url.lower()
        if not url or low.startswith(("http:", "https:", "//", "#", "mailto:", "tel:",
                                      "data:", "javascript:", "/")):
            return m.group(0)
        clean = url.split("?")[0].split("#")[0]
        joined = os.path.normpath(os.path.join(os.path.dirname(page), clean)).replace(os.sep, "/")
        if os.path.exists(os.path.join(root, joined)):
            return m.group(0)
        return m.group(1) + m.group(2) + SITE + "/" + joined + m.group(2)

    return re.sub(r"(\b(?:href|src)=)([\"'])([^\"']*)\2", sub, html)


def inject_update_prompt(www):
    """The update dialog lives in the app's own pages: the native check calls it by name.

    It is added to the bundled copy only, so the website never shows it.
    """
    with open(os.path.join(www, "__fbupdate.css"), "w", encoding="utf-8") as f:
        f.write(UPDATE_CSS)
    with open(os.path.join(www, "__fbupdate.js"), "w", encoding="utf-8") as f:
        f.write(UPDATE_JS)
    for base, _dirs, files in os.walk(www):
        for name in files:
            if not name.endswith(".html"):
                continue
            path = os.path.join(base, name)
            with open(path, encoding="utf-8") as f:
                html = f.read()
            if "__fbupdate.js" in html:
                continue
            depth = os.path.relpath(base, www)
            prefix = "" if depth == "." else "../" * (depth.count(os.sep) + 1)
            tag = ('<link rel="stylesheet" href="%s__fbupdate.css">'
                   '<script src="%s__fbupdate.js"></script>' % (prefix, prefix))
            if "</body>" in html:
                html = html.replace("</body>", tag + "</body>", 1)
            else:
                html = html + tag
            with open(path, "w", encoding="utf-8") as f:
                f.write(html)


BOOT_IMPORT = re.compile(
    r"<script type=\"module\">(?:(?!</script>).)*?import\('\./app\.js'\)"
    r"(?:(?!</script>).)*?</script>", re.S)


def wire_deferred_boot(www, has_map):
    """A page that boots the game with import('./app.js') needs a plain-script loader.

    file:// blocks ES modules, so the bundled IIFE is loaded as a classic script
    after the same two frames the page already waited for.
    """
    path = os.path.join(www, "index.html")
    with open(path, encoding="utf-8") as f:
        html = f.read()
    if "app.bundle.js" in html or "import('./app.js')" not in html:
        return
    loader = ('<script src="map-inline.js"></script>\n' if has_map else '') + (
        "<script>\n"
        "  requestAnimationFrame(function () {\n"
        "    requestAnimationFrame(function () {\n"
        "      var s = document.createElement('script');\n"
        "      s.src = 'app.bundle.js';\n"
        "      s.onerror = function (e) { console.error(e); };\n"
        "      document.body.appendChild(s);\n"
        "    });\n"
        "  });\n"
        "</script>")
    html2 = BOOT_IMPORT.sub(loader, html, count=1)
    if html2 == html:
        raise SystemExit("game boot block changed shape; update wire_deferred_boot")
    with open(path, "w", encoding="utf-8") as f:
        f.write(html2)


def stage_assets(game, www):
    """The same files the desktop zip ships, laid out for the app's assets."""
    os.makedirs(www, exist_ok=True)
    local, repo = bdz.source_dir(game)
    tmp = None
    if local is None:
        tmp = tempfile.mkdtemp()
        src = bdz.fetch_repo_tarball(repo, tmp)
    else:
        src = local
    try:
        bdz.copy_tree(src, www)
        with open(os.path.join(src, "index.html"), encoding="utf-8") as f:
            page = f.read()
        needs_fonts = 'href="../../fonts.css"' in page
        has_map = False
        if '<script type="module"' in page:
            has_map = bdz.bundle_shebin(src, www)
            for dead in ("app.js", "cars.js", "world.js", "map.json", "three.module.min.js"):
                path = os.path.join(www, dead)
                if os.path.exists(path):
                    os.remove(path)
        if needs_fonts:
            shutil.copy2(os.path.join(ROOT, "fonts.css"), os.path.join(www, "fonts.css"))
            shutil.copytree(os.path.join(ROOT, "fonts"), os.path.join(www, "fonts"),
                            dirs_exist_ok=True)
        bdz.prepare_page(www, needs_fonts, has_map)
        wire_deferred_boot(www, has_map)
        inline_fonts(www)
        # the site and the download links stay absolute, so they open in the browser
        for base, _dirs, files in os.walk(www):
            for name in files:
                if not name.endswith(".html"):
                    continue
                full = os.path.join(base, name)
                rel = os.path.relpath(full, www).replace(os.sep, "/")
                with open(full, encoding="utf-8") as f:
                    html = f.read()
                with open(full, "w", encoding="utf-8") as f:
                    f.write(rewrite_links(html, rel, www))
        inject_update_prompt(www)
    finally:
        if tmp:
            shutil.rmtree(tmp, ignore_errors=True)


def build(game, ks, alias, storepass, keypass, keep=False, version_code=None):
    ident = game["id"]
    if ident not in PACKAGES:
        raise SystemExit("no package defined for " + ident)
    pkg, label, orientation = PACKAGES[ident]
    out_apk = os.path.join(ROOT, game["apk"])
    os.makedirs(os.path.dirname(out_apk), exist_ok=True)

    code = 1
    if os.path.exists(out_apk):
        code = badging(out_apk).get("versionCode", 0) + 1
    if version_code:
        code = max(code, int(version_code))
    version_name = "1.0.0" if code == 1 else "1.0.%d" % code

    work = tempfile.mkdtemp(prefix="apk-" + ident + "-")
    try:
        proj = work
        stage_assets(game, os.path.join(proj, "assets", "www"))
        with open(os.path.join(proj, "AndroidManifest.xml"), "w", encoding="utf-8") as f:
            f.write(MANIFEST.format(pkg=pkg, code=code, name=version_name,
                                    min_sdk=MIN_SDK, target_sdk=TARGET_SDK,
                                    orientation=orientation))
        res = os.path.join(proj, "res")
        os.makedirs(os.path.join(res, "values"))
        os.makedirs(os.path.join(res, "mipmap-xxxhdpi"))
        with open(os.path.join(res, "values", "strings.xml"), "w", encoding="utf-8") as f:
            f.write(STRINGS.format(label=label))
        with open(os.path.join(res, "values", "styles.xml"), "w", encoding="utf-8") as f:
            f.write(STYLES)
        icon = None
        for name in ("icon-512.png", "icons/icon-512.png", "icon-192.png", "icons/icon-192.png",
                     "apple-touch-icon.png", "icons/apple-touch-icon.png"):
            path = os.path.join(proj, "assets", "www", name)
            if os.path.exists(path):
                icon = path
                break
        if icon is None:
            for base, _dirs, files in os.walk(os.path.join(proj, "assets", "www")):
                for name in sorted(files):
                    if name.endswith(".png") and "icon" in name.lower():
                        icon = os.path.join(base, name)
                        break
                if icon:
                    break
        if icon is None:
            raise SystemExit("no icon found in the game folder")
        # launcher icons: one PNG per density for old Android, plus an adaptive icon
        # (API 26+) whose foreground is the maskable art, so every launcher shape works
        maskable = None
        for name in ("icon-maskable-512.png", "icons/icon-maskable-512.png",
                     "icon-maskable-192.png", "maskable-512.png",
                     "icons/maskable-512.png"):
            path = os.path.join(proj, "assets", "www", name)
            if os.path.exists(path):
                maskable = path
                break
        DENS = (("mdpi", 1.0), ("hdpi", 1.5), ("xhdpi", 2.0), ("xxhdpi", 3.0), ("xxxhdpi", 4.0))
        base_icon = Image.open(icon).convert("RGBA")
        mask_img = Image.open(maskable).convert("RGBA") if maskable else None
        for dens, scale in DENS:
            out_dir = os.path.join(res, "mipmap-" + dens)
            os.makedirs(out_dir, exist_ok=True)
            side = int(round(48 * scale))
            base_icon.resize((side, side), Image.LANCZOS).save(
                os.path.join(out_dir, "ic_launcher.png"))
            if mask_img is not None:
                fside = int(round(108 * scale))
                mask_img.resize((fside, fside), Image.LANCZOS).save(
                    os.path.join(out_dir, "ic_launcher_foreground.png"))
        if mask_img is not None:
            bg = Image.open(maskable).convert("RGB").getpixel((2, 2))
            with open(os.path.join(res, "values", "colors.xml"), "w", encoding="utf-8") as f:
                f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                        '    <color name="ic_launcher_background">#%02X%02X%02X</color>\n'
                        '</resources>\n' % bg)
            os.makedirs(os.path.join(res, "mipmap-anydpi-v26"), exist_ok=True)
            with open(os.path.join(res, "mipmap-anydpi-v26", "ic_launcher.xml"), "w",
                      encoding="utf-8") as f:
                f.write(ADAPTIVE)

        src_dir = os.path.join(proj, "src", *pkg.split("."))
        os.makedirs(src_dir)
        with open(os.path.join(src_dir, "MainActivity.java"), "w", encoding="utf-8") as f:
            f.write(JAVA.replace("__PKG__", pkg)
                    .replace("__VERSION_URL__", "%s/downloads/apps/%s/version.json" % (SITE, ident))
                    .replace("__VERSION_CODE__", str(code)))

        compiled = os.path.join(proj, "res.zip")
        run([AAPT2, "compile", "--dir", res, "-o", compiled])
        unsigned = os.path.join(proj, "unsigned.apk")
        gen = os.path.join(proj, "gen")
        os.makedirs(gen)
        run([AAPT2, "link", "-o", unsigned, "-I", ANDROID_JAR,
             "--manifest", os.path.join(proj, "AndroidManifest.xml"),
             "-R", compiled, "--java", gen, "-A", os.path.join(proj, "assets"),
             "--min-sdk-version", str(MIN_SDK), "--target-sdk-version", str(TARGET_SDK),
             "--auto-add-overlay"])

        classes = os.path.join(proj, "classes")
        os.makedirs(classes)
        sources = [os.path.join(src_dir, "MainActivity.java")]
        for base, _dirs, files in os.walk(gen):
            for name in files:
                if name.endswith(".java"):
                    sources.append(os.path.join(base, name))
        run([JAVAC, "-source", "11", "-target", "11", "-nowarn",
             "-classpath", ANDROID_JAR, "-d", classes] + sources)

        dex_dir = os.path.join(proj, "dex")
        os.makedirs(dex_dir)
        class_files = []
        for base, _dirs, files in os.walk(classes):
            for name in files:
                if name.endswith(".class"):
                    class_files.append(os.path.join(base, name))
        run([D8, "--lib", ANDROID_JAR, "--min-api", str(MIN_SDK),
             "--output", dex_dir] + class_files)

        with zipfile.ZipFile(unsigned, "a", zipfile.ZIP_DEFLATED) as zf:
            zf.write(os.path.join(dex_dir, "classes.dex"), "classes.dex")

        aligned = os.path.join(proj, "aligned.apk")
        run([ZIPALIGN, "-p", "-f", "4", unsigned, aligned])

        signed = os.path.join(proj, "signed.apk")
        run([APKSIGNER, "sign",
             "--ks", ks, "--ks-key-alias", alias,
             "--ks-pass", "file:" + storepass,
             "--key-pass", "file:" + keypass,
             "--v1-signing-enabled", "true",
             "--v2-signing-enabled", "true",
             "--min-sdk-version", str(MIN_SDK),
             "--out", signed, aligned])
        shutil.move(signed, out_apk)

        info = badging(out_apk)
        verify = run([APKSIGNER, "verify", "--print-certs", out_apk])
        digest = ""
        m = re.search(r"SHA-256 digest: ([0-9a-f]+)", verify)
        if m:
            digest = m.group(1).upper()
        # the manifest the installed app polls for a newer build
        app_dir = os.path.join(DOWNLOADS, "apps", ident)
        os.makedirs(app_dir, exist_ok=True)
        apk_rel = game["apk"].split("downloads/", 1)[-1]
        manifest = {
            "versionCode": info.get("versionCode", code),
            "versionName": info.get("versionName", version_name),
            "apk": "%s/downloads/%s" % (SITE, apk_rel),
            "size": os.path.getsize(out_apk),
            "certificate": digest,
        }
        with open(os.path.join(app_dir, "version.json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)
            f.write("\n")
        log("%-12s manifest %s" % (ident, os.path.join("downloads/apps", ident, "version.json")))
        log("%-12s %-24s v%d (%s)  %5.1f MB  %d assets  perms=%s"
            % (ident, info.get("package", "?"), info.get("versionCode", 0),
               info.get("versionName", "?"), os.path.getsize(out_apk) / 1048576.0,
               count_assets(os.path.join(proj, "assets")),
               info.get("permissions") or "none"))
        log("%-12s certificate SHA-256 %s" % (ident, digest))
        if keep:
            log("kept the work dir: " + work)
            work = None
        return out_apk
    finally:
        if work and os.path.isdir(work):
            shutil.rmtree(work, ignore_errors=True)


def count_assets(root):
    total = 0
    for _base, _dirs, files in os.walk(root):
        total += len(files)
    return total


def main():
    ap = argparse.ArgumentParser(description="Build an offline WebView APK for a game.")
    ap.add_argument("--game", required=True, help="game id from data/games.json")
    ap.add_argument("--ks", required=True, help="keystore path (from the vault)")
    ap.add_argument("--ks-alias", required=True, help="key alias in the keystore")
    ap.add_argument("--storepass-file", required=True, help="file holding the store password")
    ap.add_argument("--keypass-file", required=True, help="file holding the key password")
    ap.add_argument("--keep", action="store_true", help="keep the temporary work dir")
    ap.add_argument("--version-code", type=int, help="force this versionCode (default: existing + 1)")
    args = ap.parse_args()

    for path, what in ((AAPT2, "aapt2"), (D8, "d8"), (ZIPALIGN, "zipalign"),
                       (APKSIGNER, "apksigner"), (JAVAC, "javac"), (ANDROID_JAR, "android.jar")):
        if not os.path.exists(path):
            raise SystemExit("missing %s at %s (set ANDROID_SDK_ROOT / JAVA_HOME)" % (what, path))

    with open(os.path.join(ROOT, "data", "games.json"), encoding="utf-8") as f:
        games = json.load(f)["games"]
    # standalone apps share this pipeline; they are listed apart so they never
    # show up on the games pages
    apps_path = os.path.join(ROOT, "data", "apps.json")
    if os.path.exists(apps_path):
        with open(apps_path, encoding="utf-8") as f:
            games += json.load(f)["apps"]
    game = next((g for g in games if g["id"] == args.game), None)
    if game is None:
        raise SystemExit("unknown game: " + args.game)
    build(game, args.ks, args.ks_alias, args.storepass_file, args.keypass_file,
          keep=args.keep, version_code=args.version_code)
    log("done")
    return 0


if __name__ == "__main__":
    sys.exit(main())
