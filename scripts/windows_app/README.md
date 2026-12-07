# Windows app shell

One Electron shell, reused by every game. `main.js` opens one window, loads the
game's own bundled files, and sends any link that leaves the game to the normal
browser. The per-game pieces (which page to open, the window title, the icon,
the product name) are written into `config.json` and `package.json` at build
time by `scripts/build_windows_apps.py`; nothing here is game-specific.

Install the toolchain once:

    cd scripts/windows_app && npm install

Building Windows binaries from Linux also needs wine on PATH (electron-builder
uses it to stamp the icon and version into the .exe). Building the portable
target needs roughly 2 GB of free RAM; maximum NSIS compression has been seen
to run out of memory, which is why the build uses normal compression.
