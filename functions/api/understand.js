// POST /api/understand — turn one Egyptian-Arabic sentence into a daftar entry.
//
// Request:  {"text":"...","accounts":[{"name":"..."}],"today":"2026-12-15"}
// Success:  {"engine":"model","items":[{"type":"proposal","proposal":{...}}]}
// Question: {"engine":"model","items":[{"type":"question","kind":"...","partial":{}}]}
// Failure:  non-200 with {"error":"..."} — the client falls back to its local parser.
//
// The model only proposes. Every account it names must already exist in the
// request, and the entry must balance before it is returned; otherwise this
// function answers with a question or an error and never with a broken entry.

const MODELS = [
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/qwen/qwen2.5-coder-32b-instruct"
];

const SYSTEM = `أنت محاسب مصري. بتقرا جملة واحدة بالمصري وترجّع JSON بس، من غير أي كلام قبله أو بعده.
القواعد:
- استخدم الحسابات اللي في القايمة بس، وبالاسم زي ما هو مكتوب بالحرف. لو محتاج حساب مش موجود، ارجع سؤال.
- القيد لازم يتوازن: مجموع المدين = مجموع الدائن.
- التاريخ بصيغة YYYY-MM-DD، ولو مش مذكور استخدم تاريخ النهاردة اللي في الطلب.
- الطريقة: cash أو bank أو wallet أو card.
- لو الجملة مش مفهومة أو ناقصة حاجة أساسية، ارجع سؤال مش قيد مخترع.
الشكل المطلوب:
{"type":"proposal","proposal":{"kind":"expense|income|transfer|loan","amount":0,"party":"","date":"YYYY-MM-DD","method":"cash","cat":"","confidence":0.0,"lines":[{"account":"","debit":0},{"account":"","credit":0}]}}
أو
{"type":"question","kind":"amount|method|account|unclear","partial":{}}`;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function firstJsonObject(text) {
  if (typeof text !== "string") return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(raw.slice(start, i + 1)); } catch { return null; }
      }
    }
  }
  return null;
}

function isDate(v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v); }

// Returns {ok:true, proposal} or {ok:false, kind, detail}
function checkProposal(p, allowed, today) {
  if (!p || typeof p !== "object") return { ok: false, kind: "unclear", detail: "no proposal" };
  const lines = Array.isArray(p.lines) ? p.lines : null;
  if (!lines || lines.length < 2) return { ok: false, kind: "account", detail: "no lines" };
  let debit = 0, credit = 0;
  for (const l of lines) {
    if (!l || typeof l.account !== "string" || !allowed.has(l.account.trim())) {
      return { ok: false, kind: "account", detail: String(l && l.account) };
    }
    const d = Number(l.debit || 0), c = Number(l.credit || 0);
    if (!isFinite(d) || !isFinite(c) || d < 0 || c < 0) {
      return { ok: false, kind: "amount", detail: "line not numeric" };
    }
    if (d > 0 && c > 0) return { ok: false, kind: "amount", detail: "line has both sides" };
    debit += d; credit += c;
  }
  if (Math.abs(debit - credit) > 0.01) {
    return { ok: false, kind: "amount", detail: "debit " + debit + " != credit " + credit };
  }
  if (debit <= 0) return { ok: false, kind: "amount", detail: "zero entry" };
  const amount = Number(p.amount);
  if (!isFinite(amount) || amount <= 0 || Math.abs(amount - debit) > 0.01) {
    return { ok: false, kind: "amount", detail: "amount mismatch" };
  }
  const out = {
    kind: ["expense", "income", "transfer", "loan"].includes(p.kind) ? p.kind : "expense",
    amount,
    party: typeof p.party === "string" ? p.party.trim() : "",
    date: isDate(p.date) ? p.date : today,
    method: ["cash", "bank", "wallet", "card"].includes(p.method) ? p.method : "cash",
    cat: typeof p.cat === "string" ? p.cat.trim() : "",
    confidence: Math.max(0, Math.min(1, Number(p.confidence) || 0)),
    lines: lines.map((l) => {
      const o = { account: l.account.trim() };
      if (Number(l.debit || 0) > 0) o.debit = Number(l.debit);
      if (Number(l.credit || 0) > 0) o.credit = Number(l.credit);
      return o;
    })
  };
  return { ok: true, proposal: out };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.AI || typeof env.AI.run !== "function") {
    return json(503, { error: "ai_binding_missing" });
  }
  let body;
  try { body = await request.json(); } catch { return json(400, { error: "bad_json" }); }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const accounts = Array.isArray(body.accounts) ? body.accounts : [];
  const today = isDate(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  if (!text) return json(400, { error: "no_text" });
  if (!accounts.length) return json(400, { error: "no_accounts" });

  const names = accounts.map((a) => (a && typeof a.name === "string" ? a.name.trim() : "")).filter(Boolean);
  if (!names.length) return json(400, { error: "no_accounts" });
  const allowed = new Set(names);

  const user = "الحسابات المتاحة:\n" + names.map((n) => "- " + n).join("\n") +
    "\nتاريخ النهاردة: " + today + "\nالجملة: " + text + "\nارجع JSON بس.";

  let lastErr = "model_error";
  const debug = [];
  for (const model of MODELS) {
    let out;
    try {
      out = await env.AI.run(model, {
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: user }
        ],
        max_tokens: 512,
        temperature: 0
      });
    } catch (e) {
      lastErr = "model_call_failed: " + (e && e.message ? e.message : "unknown");
      continue;
    }
    // Workers AI answers in OpenAI shape: choices[0].message.content.
    let raw = "";
    if (typeof out === "string") raw = out;
    else if (out) {
      const msg = out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content;
      if (typeof msg === "string") raw = msg;
      else if (typeof out.response === "string") raw = out.response;
      else if (out.response && typeof out.response === "object") raw = JSON.stringify(out.response);
      else if (typeof out.result === "string") raw = out.result;
    }
    const parsed = firstJsonObject(raw);
    if (!parsed) {
      lastErr = "model_output_not_json";
      debug.push({ model, keys: out && typeof out === "object" ? Object.keys(out) : typeof out, head: String(raw).slice(0, 400) });
      continue;
    }

    if (parsed.type === "question") {
      return json(200, {
        engine: "model",
        items: [{
          type: "question",
          kind: typeof parsed.kind === "string" ? parsed.kind : "unclear",
          partial: parsed.partial && typeof parsed.partial === "object" ? parsed.partial : {}
        }]
      });
    }
    if (parsed.type === "proposal") {
      const checked = checkProposal(parsed.proposal, allowed, today);
      if (checked.ok) {
        return json(200, { engine: "model", items: [{ type: "proposal", proposal: checked.proposal }] });
      }
      return json(200, {
        engine: "model",
        items: [{ type: "question", kind: checked.kind, partial: { reason: checked.detail } }]
      });
    }
    lastErr = "model_output_unknown_type";
  }
  return json(502, { error: lastErr, debug });
}

export async function onRequestGet() {
  return json(405, { error: "method_not_allowed" });
}
