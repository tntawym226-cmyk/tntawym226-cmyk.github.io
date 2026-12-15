// POST /api/understand — turn one Egyptian-Arabic sentence into a daftar entry.
//
// Request:  {"text":"...","accounts":[{"name":"..."}],"today":"2026-12-15"}
// Success:  {"engine":"model","model":"...","items":[{"type":"proposal","proposal":{...}}]}
// Question: {"engine":"model","items":[{"type":"question","kind":"...","partial":{}}]}
// Failure:  non-200 with {"error":"..."} — the client falls back to its local parser.
//
// The model never writes journal lines. It only reads the sentence into
// {kind, amount, party, method, cat, date, confidence}; the table below turns
// that into the debit/credit pair, so the direction of an entry (a loan, a
// payment) is decided by code and cannot come back reversed.

const MODELS = [
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/qwen/qwen2.5-coder-32b-instruct"
];

const SYSTEM = `أنت محاسب مصري. بتقرا جملة واحدة بالمصري وترجّع JSON بس، من غير أي كلام قبله أو بعده.
الشكل الوحيد المسموح:
{"type":"proposal","proposal":{"kind":"purchase|sale|expense|collection|payment|capital|loan_in|loan_repay|asset|stock_count","amount":0,"party":"","method":"cash|bank|wallet|card|credit","cat":"","date":"YYYY-MM-DD","confidence":0.0}}
أو
{"type":"question","kind":"amount|method|account|unclear","partial":{}}
قواعد:
- ممنوع تكتب سطور مدين أو دائن. اكتب النوع والمبلغ والطرف بس.
- kind: purchase = اشتريت بضاعة، sale = بعت، expense = مصروف زيه الكهربا والأجرة، collection = حصّلت من عميل، payment = دفعت لمورد، capital = رأس مال بدأ بيه، loan_in = خدت قرض، loan_repay = سددت قرض، asset = شريت أصل/معدة، stock_count = جرد بضاعة.
- method = credit لو الكلام فيه آجل أو على الحساب أو هيتدفع بعدين. غير كده: cash أو bank أو wallet أو card.
- date بصيغة YYYY-MM-DD، ولو مش مذكور استخدم تاريخ النهاردة اللي في الطلب.
- cat = اسم بند المصروف بالعربي زي ما هو في الجملة (للمصروف بس).
- لو الجملة مش مفهومة أو ناقصة، ارجع سؤال مش تخترع.`;

// kind -> method class -> [[account, side], ...]; {party} and {cat} are filled in.
const BUILD = {
  purchase:    { cash: [["مشتريات بضاعة", "debit"], ["كاش", "credit"]],
                 credit: [["مشتريات بضاعة", "debit"], ["موردين · {party}", "credit"]] },
  sale:        { cash: [["كاش", "debit"], ["مبيعات", "credit"]],
                 credit: [["عملاء · {party}", "debit"], ["مبيعات", "credit"]] },
  expense:     { cash: [["{cat}", "debit"], ["كاش", "credit"]],
                 credit: [["{cat}", "debit"], ["موردين · {party}", "credit"]] },
  collection:  { any: [["كاش", "debit"], ["عملاء · {party}", "credit"]] },
  payment:     { any: [["موردين · {party}", "debit"], ["كاش", "credit"]] },
  capital:     { any: [["كاش", "debit"], ["رأس المال", "credit"]] },
  loan_in:     { any: [["كاش", "debit"], ["قروض · {party}", "credit"]] },
  loan_repay:  { any: [["قروض · {party}", "debit"], ["كاش", "credit"]] },
  asset:       { any: [["أصول (معدات)", "debit"], ["كاش", "credit"]] },
  stock_count: { any: [["بضاعة", "debit"], ["مشتريات بضاعة", "credit"]] }
};

const METHODS = ["cash", "bank", "wallet", "card", "credit"];
const QUESTION_KINDS = ["amount", "method", "account", "unclear"];

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

// Fold the spelling differences that make two names of the same account look
// different: ة/ه، أ/إ/آ/ا، ى/ي، ؤ/و، ئ/ي، التشكيل، الكشيدة، والمسافات.
function fold(s) {
  return String(s == null ? "" : s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s*·\s*/g, " · ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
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

// A category the model read out of a sentence is often shorter than the chart's
// name for it ("كهربا" against "كهربا ومرافق"). Exact match first; then a prefix
// or containment match, but only when exactly one account answers to it.
function resolveLoose(want, allowed) {
  const key = fold(want);
  if (!key) return null;
  const exact = allowed.get(key);
  if (exact) return exact;
  const pref = [], part = [];
  for (const [k, real] of allowed) {
    if (k.startsWith(key + " ")) pref.push(real);
    else if (k.indexOf(key) >= 0) part.push(real);
  }
  if (pref.length === 1) return pref[0];
  if (!pref.length && part.length === 1) return part[0];
  return null;
}

function buildEntry(p, allowed, today) {
  const kind = BUILD[p.kind] ? p.kind : null;
  if (!kind) return { ok: false, kind: "unclear", detail: "unknown kind " + p.kind };
  const amount = Number(p.amount);
  if (!isFinite(amount) || amount <= 0) return { ok: false, kind: "amount", detail: "amount" };

  let method = METHODS.includes(p.method) ? p.method : "cash";
  const cls = BUILD[kind].any ? "any" : (method === "credit" ? "credit" : "cash");
  const party = typeof p.party === "string" ? p.party.trim() : "";
  const cat = typeof p.cat === "string" ? p.cat.trim() : "";

  if (cls !== "any" && cls === "credit" && !party) return { ok: false, kind: "party", detail: "credit needs a party" };
  if (kind === "expense" && !cat) return { ok: false, kind: "account", detail: "expense needs a category" };

  const lines = [];
  for (const [tpl, side] of BUILD[kind][cls]) {
    const loose = tpl.indexOf("{cat}") >= 0;
    const want = tpl.replace("{party}", party).replace("{cat}", cat).replace(/\s+/g, " ").trim();
    const real = loose ? resolveLoose(want, allowed) : allowed.get(fold(want));
    if (!real) return { ok: false, kind: "account", detail: want };
    lines.push(side === "debit" ? { account: real, debit: amount } : { account: real, credit: amount });
  }
  if (method === "credit") method = "credit";
  return {
    ok: true,
    proposal: {
      kind,
      amount,
      party,
      date: isDate(p.date) ? p.date : today,
      method,
      cat,
      confidence: Math.max(0, Math.min(1, Number(p.confidence) || 0)),
      lines
    }
  };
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

  const allowed = new Map();
  for (const a of accounts) {
    const n = a && typeof a.name === "string" ? a.name.trim() : "";
    if (n) allowed.set(fold(n), n);
  }
  if (!allowed.size) return json(400, { error: "no_accounts" });

  const user = "الحسابات المتاحة:\n" + [...allowed.values()].map((n) => "- " + n).join("\n") +
    "\nتاريخ النهاردة: " + today + "\nالجملة: " + text + "\nارجع JSON بس.";

  const debug = [];
  let lastErr = "model_error";
  for (const model of MODELS) {
    let out;
    try {
      out = await env.AI.run(model, {
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: user }
        ],
        max_tokens: 300,
        temperature: 0
      });
    } catch (e) {
      lastErr = "model_call_failed";
      debug.push({ model, error: String(e && e.message ? e.message : e).slice(0, 160) });
      continue;
    }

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
      debug.push({ model, head: String(raw).slice(0, 240) });
      continue;
    }
    if (parsed.type === "question") {
      return json(200, {
        engine: "model",
        model,
        items: [{
          type: "question",
          kind: QUESTION_KINDS.includes(parsed.kind) ? parsed.kind : "unclear",
          partial: parsed.partial && typeof parsed.partial === "object" ? parsed.partial : {}
        }]
      });
    }
    if (parsed.type === "proposal") {
      const built = buildEntry(parsed.proposal || parsed, allowed, today);
      if (built.ok) {
        return json(200, { engine: "model", model, items: [{ type: "proposal", proposal: built.proposal }] });
      }
      return json(200, {
        engine: "model",
        model,
        items: [{ type: "question", kind: built.kind, partial: { reason: built.detail } }]
      });
    }
    lastErr = "model_output_unknown_type";
  }
  return json(502, { error: lastErr, debug });
}

export async function onRequestGet() {
  return json(405, { error: "method_not_allowed" });
}
