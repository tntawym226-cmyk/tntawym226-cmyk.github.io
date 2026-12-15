// POST /api/understand — read one Egyptian-Arabic sentence into a balanced entry.
//
// Request:  {"text":"...","accounts":[{"name":"...","type":"asset|liability|equity|revenue|expense"}],"today":"2026-12-15"}
// Success:  {"engine":"model","model":"...","items":[{"type":"proposal","proposal":{summary,confidence,lines:[{account,side,amount,debit,credit}]}}]}
// Question: {"engine":"model","items":[{"type":"question","kind":"...","partial":{}}]}
// Failure:  non-200 with {"error":"..."} — the client falls back to its local parser.
//
// One path only: the model returns the fields it understood and never journal
// lines. This function builds the entry from those fields and does every sum —
// discount, VAT on the net, totals, down payments and what is left. A model
// answer that carries its own lines is thrown away and answered with a question.

const MODELS = [
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/qwen/qwen2.5-coder-32b-instruct"
];

const QUESTION_KINDS = ["amount", "method", "account", "unclear", "direction", "balance", "party"];
const KINDS = ["sale", "purchase", "asset", "expense", "collection", "payment", "transfer",
  "return", "capital", "loan_in", "loan_repay", "advance", "draw", "depreciation", "stock_count"];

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
const money = (v) => Math.round(v * 100) / 100;

function buildEntry(p, tree, today) {
  const kind = KINDS.includes(p.kind) ? p.kind : null;
  if (!kind) return { ok: false, kind: "unclear", detail: "kind " + (p.kind || "") };

  const amount = Number(p.amount);
  if (!isFinite(amount) || amount <= 0) return { ok: false, kind: "amount", detail: "amount" };

  const method = p.method === "credit" ? "credit" : "cash";
  const party = typeof p.party === "string" ? p.party.trim() : "";
  const cat = typeof p.cat === "string" ? p.cat.trim() : "";

  // Discount and VAT: the model only says the rate, the sums happen here, and
  // VAT is charged on the net after the discount.
  const disc = p.discount && typeof p.discount === "object" ? p.discount : null;
  const dv = disc ? Number(disc.value) : 0;
  const discount = !disc || !isFinite(dv) || dv <= 0 ? 0 : (disc.type === "amount" ? dv : amount * dv / 100);
  const net = amount - discount;
  if (net <= 0) return { ok: false, kind: "amount", detail: "discount eats the amount" };
  const vatPct = Number(p.vat_percent) || 0;
  const vat = vatPct > 0 ? net * vatPct / 100 : 0;
  const total = net + vat;

  const paidGiven = p.paid != null && isFinite(Number(p.paid)) ? Number(p.paid) : null;
  const paid = paidGiven == null ? total : paidGiven;
  const remaining = Math.max(0, money(amount - (paidGiven == null ? amount : paidGiven)));

  const find = (n) => { const hit = tree.get(fold(n)); return hit ? hit.name : null; };
  const need = (candidates, what) => {
    for (const c of candidates) { const hit = find(c); if (hit) return hit; }
    return { missing: what || candidates[0] };
  };
  const partyAcct = (base) => {
    // A named party gets its own account when the tree has one; otherwise the
    // plain account is used (a supplier bill with no name still lands on موردين).
    if (!party) return need([base], base);
    return need([base + " · " + party, base], base + " · " + party);
  };

  const lines = [];
  const add = (acct, side, v) => {
    if (typeof acct !== "string") return acct;          // {missing}
    const a = money(v);
    if (!(a > 0)) return null;
    lines.push({ account: acct, side, amount: a, debit: side === "debit" ? a : 0, credit: side === "credit" ? a : 0 });
    return null;
  };

  let missing = null;
  const put = (acct, side, v) => { const m = add(acct, side, v); if (m) missing = m; };

  switch (kind) {
    case "sale": {
      const settle = method === "credit" ? partyAcct("عملاء") : need(["كاش"]);
      put(settle, "debit", total);
      if (discount > 0) put(need(["خصم مسموح"]), "debit", discount);
      put(need(["مبيعات"]), "credit", amount);
      if (vat > 0) put(need(["ضريبة قيمة مضافة مبيعات", "ضريبة القيمة المضافة مبيعات", "ض.ق.م مبيعات"]), "credit", vat);
      break;
    }
    case "purchase": {
      put(need(["مشتريات بضاعة", "مشتريات"]), "debit", net);
      if (vat > 0) put(need(["ضريبة قيمة مضافة مشتريات", "ض.ق.م مشتريات", "ضريبة قيمة مضافة"]), "debit", vat);
      const settle = method === "credit" ? partyAcct("موردين") : need(["كاش"]);
      put(settle, "credit", total);
      if (discount > 0) put(need(["خصم مكتسب"]), "credit", discount);
      break;
    }
    case "asset": {
      put(need(["أصول (معدات)", "أصول", "معدات"]), "debit", amount);
      put(need(["كاش"]), "credit", paid);
      if (remaining > 0) put(partyAcct("موردين"), "credit", remaining);
      break;
    }
    case "expense": {
      const exp = cat ? need([cat, cat + " ومرافق"], cat) : need(["مصروفات عمومية", "مصروفات"]);
      put(exp, "debit", net);
      const settle = method === "credit" ? partyAcct("موردين") : need(["كاش"]);
      put(settle, "credit", total);
      break;
    }
    case "collection": {
      // A partial collection: what actually came in is the entry, not the old debt.
      const amt = paidGiven != null && paidGiven > 0 ? paidGiven : amount;
      put(need(["كاش"]), "debit", amt);
      put(partyAcct("عملاء"), "credit", amt);
      break;
    }
    case "payment": {
      const amt = paidGiven != null && paidGiven > 0 ? paidGiven : amount;
      put(partyAcct("موردين"), "debit", amt);
      put(need(["كاش"]), "credit", amt);
      break;
    }
    case "transfer": {
      put(need([p.to_account, "بنك"]), "debit", amount);
      put(need([p.from_account, "كاش"]), "credit", amount);
      break;
    }
    case "return": {
      put(need(["مردودات مبيعات"]), "debit", amount);
      const settle = method === "credit" ? partyAcct("عملاء") : need(["كاش"]);
      put(settle, "credit", total);
      break;
    }
    case "capital": {
      put(need(["كاش"]), "debit", amount);
      put(need(["رأس المال"]), "credit", amount);
      break;
    }
    case "loan_in": {
      put(need(["كاش"]), "debit", amount);
      put(partyAcct("قروض"), "credit", amount);
      break;
    }
    case "loan_repay": {
      put(partyAcct("قروض"), "debit", amount);
      put(need(["كاش"]), "credit", amount);
      break;
    }
    case "advance": {
      put(partyAcct("سلف موظفين"), "debit", amount);
      put(need(["كاش"]), "credit", amount);
      break;
    }
    case "draw": {
      put(need(["مسحوبات المالك", "مسحوبات"]), "debit", amount);
      put(need(["كاش"]), "credit", amount);
      break;
    }
    case "depreciation": {
      put(need(["إهلاك"]), "debit", amount);
      put(need(["مجمع إهلاك", "مجمع الإهلاك"]), "credit", amount);
      break;
    }
    case "stock_count": {
      put(need(["بضاعة"]), "debit", amount);
      put(need(["مشتريات بضاعة"]), "credit", amount);
      break;
    }
    default:
      return { ok: false, kind: "unclear", detail: "kind " + kind };
  }

  if (missing) return { ok: false, kind: "account", detail: missing.missing };

  let dr = 0, cr = 0;
  for (const l of lines) { dr += l.debit; cr += l.credit; }
  if (Math.abs(dr - cr) > 0.02) return { ok: false, kind: "balance", detail: money(dr) + " != " + money(cr) };
  if (dr <= 0) return { ok: false, kind: "amount", detail: "zero entry" };

  return {
    ok: true,
    proposal: {
      summary: typeof p.summary === "string" ? p.summary.trim() : "",
      confidence: Math.max(0, Math.min(1, Number(p.confidence) || 0)),
      date: isDate(p.date) ? p.date : today,
      amount: money(dr),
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
    tree.set(fold(n), { name: n, type: a.type || a.kind || null });
    listed.push("- " + n);
  }
  if (!tree.size) return json(400, { error: "no_accounts" });

  const system = `أنت محاسب مصري بتقرا جملة واحدة وترجّع JSON بس، من غير أي كلام قبله أو بعده.
شجرة الحسابات:
${listed.join("\n")}

مهمتك إنك تفهم الجملة وترجّع الحقول بس. ممنوع تكتب سطور قيد أو مدين ودائن أو أي حساب — البرنامج هو اللي يكتب القيد ويحسب.
الشكل:
{"type":"proposal","proposal":{"kind":"sale|purchase|asset|expense|collection|payment|transfer|return|capital|loan_in|loan_repay|advance|draw|depreciation|stock_count","amount":0,"discount":{"type":"percent|amount","value":0},"vat_percent":0,"method":"cash|credit","party":"","cat":"","paid":0,"from_account":"","to_account":"","date":"YYYY-MM-DD","summary":"","confidence":0.0}}
أو
{"type":"question","kind":"amount|account|party|unclear","partial":{}}
قواعد:
- amount = المبلغ قبل الخصم والضريبة زي ما اتقال.
- discount = الخصم لو موجود (نسبة أو مبلغ). vat_percent = نسبة الضريبة لو اتقالت.
- method = credit لو آجل أو على الحساب أو هيتبقى فلوس. غير كده cash.
- paid = اللي اتدفع مقدم لو الجملة فيها مقدم.
- party = اسم الطرف (عميل/مورد/موظف/بنك) زي ما هو في الجملة.
- kind: sale بيع، purchase شراء بضاعة، asset شراء أصل أو مكنة، expense مصروف، collection تحصيل من عميل، payment سداد لمورد، transfer تحويل بين كاش وبنك، return مردود، capital رأس مال، loan_in قرض جديد، loan_repay سداد قرض، advance سلفة لموظف، draw مسحوبات مالك، depreciation إهلاك، stock_count جرد.
- لو مش قادر تحدد النوع أو المبلغ، ارجع سؤال. متخمنش.`;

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
        max_tokens: 400,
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
    const body2 = item.proposal || item;

    // One path only: a model that writes its own lines is not trusted at all.
    if (item.type === "proposal" && Array.isArray(body2.lines) && body2.lines.length) {
      return json(200, {
        engine: "model",
        model,
        items: [{ type: "question", kind: "unclear", partial: { reason: "model_wrote_lines" } }]
      });
    }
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
      const built = buildEntry(body2, tree, today);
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
  return json(502, { error: lastErr });
}

export async function onRequestGet() {
  return json(405, { error: "method_not_allowed" });
}
