#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Guard: the salary calculator still prints a number.

A past break: on 29 December `renderFunds` was defined inside an
`if(el){ ... }` block, so calling it from `run()` threw a ReferenceError, the
rest of `run()` never executed, and "الصافي في السنة" stayed at 0. The page
loaded fine, `node --check` passed, and only a person typing a salary would
have noticed.

So this check does what that person does: it loads the page's own script, types
12000 into the gross field, fires the input event, and reads what landed in the
result fields. The DOM is a small shim, so no browser is needed.

It fails when a result is empty, a dash, zero, or when the annual net is not
twelve times the monthly net.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

GROSS = 12000
MONEY = re.compile(r"^\d[\d,]*\.\d\d$")

HARNESS = r"""
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = process.argv[2];

const els = {};
function mk(id) {
  return {
    id: id,
    value: '',
    textContent: '',
    innerHTML: '',
    style: {},
    _handlers: {},
    addEventListener: function (type, fn) { this._handlers[type] = fn; },
    setAttribute: function () {},
    appendChild: function () {},
    classList: { add: function () {}, remove: function () {} }
  };
}
function el(id) { if (!els[id]) els[id] = mk(id); return els[id]; }

global.document = {
  getElementById: el,
  documentElement: { classList: { add: function () {} } },
  createElement: function () { return mk('tmp'); },
  head: { appendChild: function () {} },
  body: { appendChild: function () {} },
  addEventListener: function () {}
};
global.window = global;
global.navigator = { language: 'ar' };
global.setTimeout = function () { return 0; };
global.clearTimeout = function () {};
global.fetch = function () { return Promise.resolve({ ok: false, json: function () { return Promise.resolve({}); } }); };

const html = fs.readFileSync(path.join(root, 'tools-salary.html'), 'utf8');
const blocks = [];
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
let m;
while ((m = re.exec(html)) !== null) blocks.push(m[1]);
const calc = blocks.filter(function (b) { return b.indexOf('TANTAWE_RATES') !== -1 && b.indexOf('getElementById') !== -1; });
if (calc.length !== 1) {
  console.log(JSON.stringify({ error: 'expected exactly one calculator script block, found ' + calc.length }));
  process.exit(0);
}

try {
  vm.runInThisContext(fs.readFileSync(path.join(root, 'rates.js'), 'utf8'), { filename: 'rates.js' });
} catch (e) {
  console.log(JSON.stringify({ error: 'rates.js threw: ' + e.message }));
  process.exit(0);
}
if (!global.TANTAWE_RATES || typeof global.TANTAWE_RATES.salary !== 'function') {
  console.log(JSON.stringify({ error: 'rates.js did not expose TANTAWE_RATES.salary()' }));
  process.exit(0);
}

try {
  vm.runInThisContext(calc[0], { filename: 'tools-salary.html#inline' });
} catch (e) {
  console.log(JSON.stringify({ error: 'the page script threw on load: ' + e.message }));
  process.exit(0);
}

const gross = el('gross');
gross.value = String(process.argv[3] || '');
const handler = gross._handlers.input;
if (typeof handler !== 'function') {
  console.log(JSON.stringify({ error: 'the gross field has no input handler, so typing does nothing' }));
  process.exit(0);
}
try {
  handler({ target: gross });
} catch (e) {
  console.log(JSON.stringify({ error: 'the page script threw while calculating: ' + e.message }));
  process.exit(0);
}

const out = {};
['net', 'ins', 'tax', 'mar', 'ynet', 'funds-line'].forEach(function (id) {
  out[id] = els[id] ? String(els[id].textContent !== '' ? els[id].textContent : els[id].innerHTML) : null;
});
console.log(JSON.stringify(out));
"""


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    node = shutil.which("node")
    if not node:
        print("salary_check: FAIL — node is not installed, so the calculator could not be tested.")
        return 1

    fd, harness = tempfile.mkstemp(suffix=".js")
    os.close(fd)
    try:
        with open(harness, "w", encoding="utf-8") as fh:
            fh.write(HARNESS)
        proc = subprocess.run(
            [node, harness, root, str(GROSS)],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            cwd=root,
        )
    finally:
        os.unlink(harness)

    raw = proc.stdout.strip().splitlines()
    if not raw:
        print("salary_check: FAIL — the harness produced no output.")
        print(proc.stderr.strip()[:800])
        return 1
    try:
        out = json.loads(raw[-1])
    except ValueError:
        print("salary_check: FAIL — could not read the harness output.")
        print(raw[-1][:800])
        return 1

    if "error" in out:
        print("salary_check: FAIL — %s" % out["error"])
        return 1

    problems = []
    net, ynet = out.get("net") or "", out.get("ynet") or ""
    for name, value in (("net", net), ("ynet", ynet)):
        if value in ("", "-", "—", "0", "0.00"):
            problems.append("%s is %r, not a number" % (name, value))
        elif not MONEY.match(value):
            problems.append("%s is %r, which is not a money value" % (name, value))

    if not problems:
        net_v = float(net.replace(",", ""))
        ynet_v = float(ynet.replace(",", ""))
        if net_v <= 0:
            problems.append("net is %s, which is not a positive number" % net)
        elif abs(ynet_v - net_v * 12) > 0.02:
            problems.append("annual net %s is not 12 x monthly net %s" % (ynet, net))

    if problems:
        print("salary_check: FAIL — typing %d into /tools-salary:" % GROSS)
        for p in problems:
            print("  %s" % p)
        print("  fields: %s" % json.dumps(out, ensure_ascii=False))
        return 1

    print(
        "salary_check: ok — %d EGP gross -> net %s, insurance %s, tax/mo %s, annual %s"
        % (GROSS, net, out.get("ins"), out.get("tax"), ynet)
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
