/* مشغّل كروم صغير عبر CDP: تنقّل، تقييم، نقر، كتابة، وصور. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

export async function launch(opts = {}) {
  const port = opts.port || 9333;
  const userDataDir = fs.mkdtempSync('/tmp/chrome-anbar-');
  const args = [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + userDataDir,
    '--window-size=' + (opts.width || 1440) + ',' + (opts.height || 900),
    '--font-render-hinting=none',
    '--lang=ar'
  ];
  if (opts.mobile) args.push('--force-device-scale-factor=1');
  const proc = spawn('/usr/bin/google-chrome', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stderr.on('data', () => { });
  let info = null;
  for (let i = 0; i < 80; i++) {
    await new Promise(r => setTimeout(r, 120));
    try {
      const res = await fetch('http://127.0.0.1:' + port + '/json/version');
      info = await res.json();
      if (info.webSocketDebuggerUrl) break;
    } catch (e) { }
  }
  if (!info) throw new Error('chrome did not start');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  let page = targets.find(t => t.type === 'page');
  if (!page) {
    const r = await fetch('http://127.0.0.1:' + port + '/json/new?about:blank', { method: 'PUT' });
    page = await r.json();
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  const logs = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(JSON.stringify(msg.error)));
      else res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      const txt = (msg.params.args || []).map(a => a.value ?? a.description ?? '').join(' ');
      logs.push(msg.params.type + ': ' + txt);
      if (msg.params.type === 'error') errors.push(txt);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const mid = ++id;
    pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
    setTimeout(() => {
      if (pending.has(mid)) { pending.delete(mid); rej(new Error('timeout ' + method)); }
    }, 30000);
  });

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: opts.width || 1440, height: opts.height || 900,
    deviceScaleFactor: opts.dsf || 1, mobile: !!opts.mobile
  });

  const api = {
    send, errors, logs,
    async goto(url, wait = 700) {
      await send('Page.navigate', { url });
      await new Promise(r => setTimeout(r, wait));
    },
    async evalJS(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval error');
      return r.result.value;
    },
    async click(sel) {
      const ok = await api.evalJS(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.click(); return true;})()`);
      if (!ok) throw new Error('not found: ' + sel);
      await new Promise(r => setTimeout(r, 260));
    },
    async fill(sel, val) {
      const ok = await api.evalJS(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false;
        e.focus(); e.value=${JSON.stringify(String(val))};
        e.dispatchEvent(new Event('input',{bubbles:true}));
        e.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);
      if (!ok) throw new Error('not found: ' + sel);
    },
    async submit(sel) {
      const ok = await api.evalJS(`(()=>{const f=document.querySelector(${JSON.stringify(sel)}); if(!f) return false;
        f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); return true;})()`);
      if (!ok) throw new Error('no form: ' + sel);
      await new Promise(r => setTimeout(r, 450));
    },
    async shot(path, full = false) {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
      fs.writeFileSync(path, Buffer.from(r.data, 'base64'));
      return path;
    },
    async viewport(width, height, mobile) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: !!mobile });
      await new Promise(r => setTimeout(r, 320));
    },
    async text(sel) {
      return api.evalJS(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);
    },
    async close() {
      try { ws.close(); } catch (e) { }
      proc.kill('SIGKILL');
    }
  };
  return api;
}
