"""Drive headless Chrome over CDP to capture each game mid-play.

The menu-screen games need one click before the game is actually running, and a
plain `--screenshot` run cannot click. This launches Chrome with a debugging
port, clicks the game's start control through Runtime.evaluate, waits, and
captures a 960x504 frame per game.

    python3 scripts/play-shots-cdp.py candy quiz ...   (default: the menu games)
"""
import base64
import json
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

import websocket

W, H = 960, 504
OUT = Path('/tmp/play2')
BASE = 'https://tantawe.pages.dev/games'

START_JS = """
(() => {
  const W = 960, H = 504;
  const want = ['مستوى', 'المرحلة', 'المستوى', 'ابدأ', 'العب', 'بَلوت', 'بلوت', 'طاولة',
                'دومينو', 'التالي', 'موافق', 'يلا', 'تمام', '١', '٢'];
  const els = [...document.querySelectorAll('button,a,[role=button],.tile,.cell,[data-level]')];
  for (const w of want) {
    for (const el of els) {
      const txt = ((el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')).trim();
      if (!txt.includes(w)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.y < 0 || r.y > innerHeight) continue;
      return {label: txt.slice(0, 24), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2)};
    }
  }
  const pts = [[W/2, H*0.62], [W/2, H*0.75], [W/2, H*0.45], [W*0.3, H*0.6], [W*0.7, H*0.6]];
  for (const [px, py] of pts) {
    let el = document.elementFromPoint(px, py);
    while (el && el !== document.body) {
      const txt = ((el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')).trim();
      const clickable = el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button'
        || el.hasAttribute('onclick') || el.hasAttribute('data-level') || el.hasAttribute('tabindex');
      if (clickable && txt.length > 1 && txt.length < 60) {
        return {label: 'fb:' + txt.slice(0, 22), x: Math.round(px), y: Math.round(py)};
      }
      el = el.parentElement;
    }
  }
  return null;
})()
"""


class CDP:
    def __init__(self, port):
        for _ in range(40):
            try:
                tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json'))
                page = next(t for t in tabs if t['type'] == 'page')
                break
            except Exception:
                time.sleep(0.25)
        else:
            raise SystemExit('chrome did not come up')
        self.ws = websocket.create_connection(page['webSocketDebuggerUrl'], timeout=30)
        self.id = 0
        self.call('Page.enable')
        self.call('Runtime.enable')
        self.call('Emulation.setDeviceMetricsOverride', width=W, height=H,
                  deviceScaleFactor=2, mobile=False)

    def call(self, method, **params):
        self.id += 1
        self.ws.send(json.dumps({'id': self.id, 'method': method, 'params': params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get('id') == self.id:
                if 'error' in msg:
                    raise RuntimeError(f'{method}: {msg["error"]}')
                return msg.get('result', {})

    def goto(self, url, settle=3.0):
        self.call('Page.navigate', url=url)
        time.sleep(settle)

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=True)
        return r.get('result', {}).get('value')

    def click_at(self, x, y):
        for kind in ('mousePressed', 'mouseReleased'):
            self.call('Input.dispatchMouseEvent', type=kind, x=x, y=y,
                      button='left', clickCount=1, buttons=1)

    def shot(self, path):
        data = self.call('Page.captureScreenshot', format='png')['data']
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(base64.b64decode(data))


def main(ids):
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        proc = subprocess.Popen(['google-chrome', '--headless=new', '--no-sandbox', '--hide-scrollbars',
                                 f'--user-data-dir={td}/prof', '--remote-debugging-port=9222',
                                 '--window-size=960,504', 'about:blank'],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            cdp = CDP(9222)
            for gid in ids:
                cdp.goto(f'{BASE}/{gid}/?cb={int(time.time())}')
                target = cdp.js(START_JS)
                if target:
                    cdp.click_at(target['x'], target['y'])
                time.sleep(2.5)
                target2 = cdp.js(START_JS)
                if target2:
                    cdp.click_at(target2['x'], target2['y'])
                time.sleep(2.5)
                clicked, clicked2 = (target or {}).get('label'), (target2 or {}).get('label')
                out = OUT / f'{gid}.png'
                cdp.shot(out)
                print(gid, 'click:', clicked, clicked2, out.stat().st_size)
        finally:
            proc.terminate()


if __name__ == '__main__':
    main(sys.argv[1:] or ['candy', 'quiz', 'tuktuk', 'factory', 'mahafza', 'football', 'makalee',
                          'puzzle', 'tarneeb', 'taula', 'survival', 'koshk', 'shebin'])
