// POST /api/understand — read one Egyptian-Arabic sentence into a balanced entry.
//
// Request:  {"text":"...","accounts":[{"name":"...","type":"asset|liability|equity|revenue|expense"}],"today":"2026-12-15"}
// Success:  {"engine":"model","model":"...","items":[{"type":"proposal","proposal":{summary,confidence,lines:[{account,debit|credit}]}}]}
// Question: {"engine":"model","items":[{"type":"question","kind":"...","partial":{}}]}
// Failure:  non-200 with {"error":"..."} — the client falls back to its local parser.
//
// The model writes the lines. This function is the gate: every account must be
// in the tree the client sent, the entry must balance, and each line must sit on
// the normal side of its account type unless the model marks it contra. A line
// that fails any of those never reaches the app.

const MODELS = [
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/qwen/qwen2.5-coder-32b-instruct"
];

const QUESTION_KINDS = ["amount", "method", "account", "unclear", "direction", "balance"];

// Which side increases each kind of account. Anything else is a contra line and
// has to say so.
const NORMAL_SIDE = {
  asset: "debit", expense: "debit",
  liability: "credit", equity: "credit", revenue: "credit"
};

const TYPE_ALIASES = {
  asset: ["asset", "assets", "أصول", "أصل", "اصول"],
  liability: ["liability", "liabilities", "التزام", "التزامات", "خصوم", "التزامات متداولة"],
  equity: ["equity", "حقوق ملكية", "حقوق الملكية", "ملكية", "رأس المال"],
  revenue: ["revenue", "revenues", "إيراد", "إيرادات", "ايراد", "ايرادات", "دخل"],
  expense: ["expense", "expenses", "مصروف", "مصروفات", "تكلفة", "تكاليف"]
};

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

function normType(t) {
  const k = fold(t);
  if (!k) return null;
  for (const [type, list] of Object.entries(TYPE_ALIASES)) {
    if (list.some((a) => fold(a) === k)) return type;
  }
  return null;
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

function checkLines(proposal, tree, today) {
  const raw = Array.isArray(proposal.lines) ? proposal.lines : null;
  if (!raw || raw.length < 2) return { ok: false, kind: "account", detail: "no lines" };

  const lines = [];
  let debit = 0, credit = 0;
  for (const l of raw) {
    if (!l || typeof l !== "object") return { ok: false, kind: "account", detail: "bad line" };
    const name = l.account || l.name || l.account_name;
    const hit = tree.get(fold(name));
    if (!hit) return { ok: false, kind: "account", detail: String(name) };

    let side = typeof l.side === "string" ? fold(l.side) : "";
    if (side === "مدين") side = "debit";
    if (side === "دائن") side = "credit";
    let amount = Number(l.amount);
    if (!isFinite(amount) || amount <= 0) {
      const d = Number(l.debit || 0), c = Number(l.credit || 0);
      if (d > 0 && c > 0) return { ok: false, kind: "amount", detail: name + " both sides" };
      amount = d > 0 ? d : c;
      side = d > 0 ? "debit" : "credit";
    }
    if (!isFinite(amount) || amount <= 0) return { ok: false, kind: "amount", detail: String(name) };
    if (side !== "debit" && side !== "credit") return { ok: false, kind: "amount", detail: "no side" };

    const normal = NORMAL_SIDE[hit.type];
    if (normal && normal !== side && l.contra !== true) {
      return { ok: false, kind: "direction", detail: hit.name + " (" + hit.type + ") on " + side };
    }

    if (side === "debit") debit += amount; else credit += amount;
    // Both shapes in one line: side/amount for the new client, debit/credit for
    // the one already in the wild.
    lines.push({
      account: hit.name,
      side,
      amount,
      debit: side === "debit" ? amount : 0,
      credit: side === "credit" ? amount : 0
    });
  }

  if (Math.abs(debit - credit) > 0.01) {
    return { ok: false, kind: "balance", detail: debit + " != " + credit };
  }
  if (debit <= 0) return { ok: false, kind: "amount", detail: "zero entry" };

  return {
    ok: true,
    proposal: {
      summary: typeof proposal.summary === "string" ? proposal.summary.trim() : "",
      confidence: Math.max(0, Math.min(1, Number(proposal.confidence) || 0)),
      date: isDate(proposal.date) ? proposal.date : today,
      amount: debit,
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

  const tree = new Map();
  const listed = [];
  for (const a of accounts) {
    const n = a && typeof a.name === "string" ? a.name.trim() : "";
    if (!n) continue;
    const t = normType(a.type || a.kind || "");
    tree.set(fold(n), { name: n, type: t });
    listed.push("- " + n + (t ? "  [" + t + "]" : ""));
  }
  if (!tree.size) return json(400, { error: "no_accounts" });

  const system = `أنت محاسب مصري بتكتب قيود اليومية. بتقرا جملة واحدة وترجّع JSON بس، من غير أي كلام قبله أو بعده.
شجرة الحسابات بأنواعها:
${listed.join("\n")}

قواعد القيد المزدوج:
- كل سطر: حساب من الشجرة بالحرف + side (debit أو credit) + amount.
- الأصول والمصروفات بتزيد بالمدين. الالتزامات وحقوق الملكية والإيرادات بتزيد بالدائن.
- أي سطر بيقلل رصيد الحساب (كاش خارج، سداد، مردودات، خصم مسموح، إهلاك مجمع) لازم "contra":true، وإلا السطر هيترفض.
- مجموع المدين = مجموع الدائن بالظبط، وقيد واحد لكل جملة.
- الغطّي: خصم، ضريبة قيمة مضافة، بيع وشراء آجل، تحصيل أو سداد جزئي، مردودات، إهلاك، سلف، إيداع وسحب مالك، قروض، تحويل بين كاش وبنك، مصروف مقدم، جرد.
- ممنوع تخترع حساب مش في الشجرة. لو محتاج حساب مش موجود، ارجع سؤال.

الشكل:
{"type":"proposal","proposal":{"summary":"سطر واحد يوصف العملية","confidence":0.0,"date":"YYYY-MM-DD","lines":[{"account":"","side":"debit","amount":0}]}}
أو
{"type":"question","kind":"amount|account|unclear|direction","partial":{}}`;

  const user = "تاريخ النهاردة: " + today + "\nالجملة: " + text + "\nارجع JSON بس.";

  let lastErr = "model_error";
  for (const model of MODELS) {
    let out;
    try {
      out = await env.AI.run(model, {
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ],
        max_tokens: 700,
        temperature: 0
      });
    } catch (e) {
      lastErr = "model_call_failed";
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
    if (!parsed) { lastErr = "model_output_not_json"; continue; }

    const item = parsed.items && parsed.items[0] ? parsed.items[0] : parsed;
    if (item.type === "question") {
      return json(200, {
        engine: "model",
        model,
        items: [{
          type: "question",
          kind: QUESTION_KINDS.includes(item.kind) ? item.kind : "unclear",
          partial: item.partial && typeof item.partial === "object" ? item.partial : {}
        }]
      });
    }
    if (item.type === "proposal") {
      const checked = checkLines(item.proposal || item, tree, today);
      if (checked.ok) {
        return json(200, { engine: "model", model, items: [{ type: "proposal", proposal: checked.proposal }] });
      }
      return json(200, {
        engine: "model",
        model,
        items: [{ type: "question", kind: checked.kind, partial: { reason: checked.detail } }]
      });
    }
    lastErr = "model_output_unknown_type";
  }
  return json(502, { error: lastErr });
}

export async function onRequestGet() {
  return json(405, { error: "method_not_allowed" });
}
