"""Click through a game's menus until something that looks like play is on screen.

Some games need two or three steps before the board appears (mode -> level ->
board, or a modal menu). This keeps clicking the largest un-clicked control,
skipping nav/back/lang/download links, and stops as soon as a canvas or a
score-like HUD element is visible.

    python3 scripts/play-shots-advance.py koshk taula ...
"""
import importlib.util
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('shots', HERE / 'play-shots-cdp.py')
shots = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shots)

PICK = """
(() => {
  const bad = /كل الألعاب|العربية|Engl|الصوت|شارك|رجوع|APK|تحميل|PWA|الخصوصية|شروط|الرئيسية|المتصفح/;
  const seen = new Set(window.__clicked || []);
  const els = [...document.querySelectorAll('button,a,[role=button],[tabindex],.btn,.level,.mode-btn,li,div')];
  const cands = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 20 || r.y < 70 || r.y > innerHeight - 4) continue;
    const t = (el.textContent || '').trim();
    if (!t || t.length > 70 || bad.test(t)) continue;
    const cs = getComputedStyle(el);
    if (cs.pointerEvents === 'none' || cs.visibility === 'hidden' || cs.display === 'none') continue;
    cands.push({a: r.width * r.height, el, t: t.slice(0, 26)});
  }
  cands.sort((x, y) => y.a - x.a);
  const pick = cands.find(c => !seen.has(c.t));
  if (!pick) return null;
  window.__clicked = [...seen, pick.t];
  pick.el.click();
  return pick.t;
})()
"""

PLAYING = """
(() => {
  const cv = [...document.querySelectorAll('canvas')].filter(c => c.offsetWidth > 120 && c.offsetHeight > 120);
  const hud = [...document.querySelectorAll('[class*=score],[class*=hud],[id*=score],[class*=timer]')]
    .filter(e => e.offsetHeight > 0 && (e.textContent || '').trim().length < 24);
  return cv.length > 0 || hud.length >= 2;
})()
"""


def main(ids):
    out_dir = Path('/tmp/play2')
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        proc = subprocess.Popen(['google-chrome', '--headless=new', '--no-sandbox', '--hide-scrollbars',
                                 f'--user-data-dir={td}/prof', '--remote-debugging-port=9231',
                                 '--window-size=960,504', 'about:blank'],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            cdp = shots.CDP(9231)
            for gid in ids:
                cdp.goto(f'{shots.BASE}/{gid}/?cb={int(time.time())}')
                cdp.js("window.__clicked = []")
                labels = []
                for _ in range(6):
                    label = cdp.js(PICK)
                    if not label:
                        break
                    labels.append(label)
                    time.sleep(1.6)
                    if cdp.js(PLAYING):
                        labels.append('=play=')
                        break
                out = out_dir / f'{gid}.png'
                cdp.shot(out)
                print(gid, ' | '.join(labels), out.stat().st_size)
        finally:
            proc.terminate()


if __name__ == '__main__':
    main(sys.argv[1:])
