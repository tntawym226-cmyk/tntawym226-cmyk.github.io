/* ============================================================
   TANTAWE — الحساب والمزامنة السحابية
   ------------------------------------------------------------
   الملف ده هو كل حاجة الحساب: تسجيل الدخول، حساب جديد، نسيت كلمة السر،
   وزرار «تسجيل الدخول» اللي بيظهر في البار وفي الدرج.

   المزامنة: اللي التطبيقات بتحفظه في المتصفح (localStorage) بيتنسخ على
   حساب الزائر، فلما يدخل من جهاز تاني يلاقي شغله زي ما هو. ولو مش داخل
   بحساب، كل حاجة بتشتغل زي الأول بالظبط — المزامنة بتبدأ بس لما يدخل.

   مفيش أي مكتبة خارجية: الاتصال بـ Supabase على REST مباشرة، والمفتاح
   اللي هنا عام (anon) ومحمي بصلاحيات الصفوف (RLS) في قاعدة البيانات.
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.TANTAWE_ACCOUNT || {};
  var URL_BASE = (CFG.url || "").replace(/\/+$/, "");
  var KEY = CFG.anonKey || "";
  var READY = !!(URL_BASE && KEY);

  var SESSION_KEY = "tantawe.auth.v1";        /* الجلسة نفسها */
  var META_KEY = "tantawe.sync.meta.v1";      /* آخر وقت اتزامن فيه كل مفتاح */
  var PULL_GAP = 3 * 60 * 1000;               /* مفيش سحب تاني قبل ٣ دقايق */

  /* اللي بيتزامن: بيانات الشغل بس. إعدادات الشكل واللغة بتفضل على الجهاز. */
  var SYNC = {
    "madar.center.v1":   { ar: "نظام إدارة الأعمال", en: "Business system" },
    "nabd.clinic.v1":    { ar: "برنامج العيادة", en: "Clinic" },
    "tantawe_pos_v1":    { ar: "الكاشير", en: "Cashier" },
    "tantawe_pos_cfg_v1":{ ar: "إعدادات الكاشير", en: "Cashier settings" },
    "tantawe.invoice.v1":{ ar: "الفاتورة", en: "Invoice" },
    "tantawe.cv.v1":     { ar: "السيرة الذاتية", en: "CV" },
    "halwa-save-v1":     { ar: "لعبة حلوى", en: "Sugarfall game" },
    "fbd-state-v1":      { ar: "الدوري المصري — الموسم", en: "Egyptian League season" },
    "fbd-league-v1":     { ar: "الدوري المصري — الدوريات", en: "Egyptian League tables" }
  };

  var state = {
    session: null,
    user: null,
    status: "signed-out",     /* signed-out | syncing | synced | error */
    lastSync: 0,
    error: "",
    listeners: []
  };

  /* ---------------- لغة ---------------- */
  function isEn() {
    return (document.documentElement.getAttribute("lang") || "ar") === "en";
  }
  function t(ar, en) { return isEn() ? en : ar; }

  /* ---------------- أدوات صغيرة ---------------- */
  function now() { return Date.now(); }
  function on(obj, ev, fn) { if (obj) obj.addEventListener(ev, fn); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function emit() {
    for (var i = 0; i < state.listeners.length; i++) {
      try { state.listeners[i](state); } catch (e) {}
    }
    try { renderNav(); } catch (e) {}
  }
  function readJSON(k) {
    try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; }
  }
  function writeJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  /* ---------------- الجلسة ---------------- */
  function saveSession(s) {
    state.session = s || null;
    state.user = s && s.user ? s.user : null;
    if (s) writeJSON(SESSION_KEY, s);
    else { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }
    emit();
  }
  function sessionFromToken(j) {
    if (!j || !j.access_token) return null;
    var exp = j.expires_at || (j.expires_in ? Math.floor(now() / 1000) + j.expires_in : 0);
    return {
      access_token: j.access_token,
      refresh_token: j.refresh_token || "",
      expires_at: exp,
      user: j.user || (state.session && state.session.user) || null
    };
  }

  /* ---------------- HTTP ---------------- */
  function api(path) { return URL_BASE + path; }

  function http(path, opts) {
    opts = opts || {};
    var headers = {
      "apikey": KEY,
      "Content-Type": "application/json",
      "Accept": "application/json"
    };
    var tok = opts.token != null ? opts.token : (state.session && state.session.access_token);
    if (tok) headers["Authorization"] = "Bearer " + tok;
    var extra = opts.headers || {};
    for (var h in extra) if (extra.hasOwnProperty(h)) headers[h] = extra[h];

    return fetch(api(path), {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store"
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        if (txt) { try { data = JSON.parse(txt); } catch (e) { data = txt; } }
        return { ok: res.ok, status: res.status, data: data };
      });
    }, function () {
      return { ok: false, status: 0, data: null, offline: true };
    });
  }

  /* ---------------- رسايل الخطأ بالعربي، من غير أي كلام تقني ---------------- */
  function errText(r) {
    if (r && r.offline) {
      return t("النت مش واصل. اتأكد من الاتصال وجرّب تاني.",
               "No connection. Check your internet and try again.");
    }
    var d = (r && r.data) || {};
    var code = String(d.error_code || d.code || "");
    var msg = String(d.msg || d.message || d.error_description || d.error || "");
    var all = (code + " " + msg).toLowerCase();

    if (r && r.status === 429 || all.indexOf("rate_limit") >= 0 || all.indexOf("too many") >= 0) {
      return t("محاولات كتير في وقت قصير. استنى شوية وجرّب تاني.",
               "Too many tries in a short time. Wait a bit and try again.");
    }
    if (all.indexOf("invalid_credentials") >= 0 || all.indexOf("invalid_grant") >= 0 ||
        all.indexOf("invalid login") >= 0) {
      return t("الإيميل أو كلمة السر مش مظبوطين.",
               "The email or password is not right.");
    }
    if (all.indexOf("user_already_exists") >= 0 || all.indexOf("email_exists") >= 0 ||
        all.indexOf("already registered") >= 0) {
      return t("الإيميل ده عليه حساب بالفعل. جرّب تدخل بيه.",
               "That email already has an account. Try signing in.");
    }
    if (all.indexOf("weak_password") >= 0) {
      return t("كلمة السر قصيرة. لازم ٨ حروف على الأقل.",
               "That password is too short. Use at least 8 characters.");
    }
    if (all.indexOf("email_address_invalid") >= 0 || all.indexOf("invalid_email") >= 0 ||
        all.indexOf("unable to validate email") >= 0) {
      return t("الإيميل ده مش شكله صح. اتأكد منه وجرّب تاني.",
               "That email does not look right. Check it and try again.");
    }
    if (all.indexOf("email_not_confirmed") >= 0) {
      return t("لازم تأكد الإيميل الأول من اللينك اللي وصلك.",
               "Confirm your email from the link we sent first.");
    }
    if (all.indexOf("same_password") >= 0) {
      return t("كلمة السر الجديدة لازم تكون مختلفة عن القديمة.",
               "The new password has to be different from the old one.");
    }
    if (all.indexOf("signup") >= 0 && all.indexOf("disabled") >= 0) {
      return t("التسجيل مقفول دلوقتي. جرّب بعدين.",
               "Sign-ups are closed right now. Try later.");
    }
    return t("حصلت مشكلة مش متوقعة. جرّب تاني بعد شوية.",
             "Something unexpected went wrong. Try again in a moment.");
  }

  /* ---------------- التوكن: جدده لو قرب يخلص ---------------- */
  function freshToken() {
    var s = state.session;
    if (!s) return Promise.resolve("");
    if (!s.refresh_token) return Promise.resolve(s.access_token);
    var expSoon = !s.expires_at || (s.expires_at - 90) * 1000 < now();
    if (!expSoon) return Promise.resolve(s.access_token);
    return http("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      token: "",
      body: { refresh_token: s.refresh_token }
    }).then(function (r) {
      if (r.ok) {
        var ns = sessionFromToken(r.data);
        if (ns) { ns.user = ns.user || s.user; saveSession(ns); return ns.access_token; }
      }
      if (r.status === 400 || r.status === 401) { saveSession(null); }
      return "";
    });
  }

  /* ============================================================
     المزامنة
     ============================================================ */

  function meta() { return readJSON(META_KEY) || {}; }
  function setMeta(m) { writeJSON(META_KEY, m); }

  var applying = false;      /* لما بنكتب من السيرفر مش عايزين نعلّم إنه متغير */
  var pending = {};          /* مفاتيح اتغيرت ومستنية تطلع */
  var timer = null;

  function localKeys() {
    var out = [];
    for (var k in SYNC) {
      if (!SYNC.hasOwnProperty(k)) continue;
      var v = null;
      try { v = localStorage.getItem(k); } catch (e) {}
      if (v != null) out.push(k);
    }
    return out;
  }

  function hashOf(str) {
    var h = 5381, i = 0;
    for (; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return h;
  }

  /* شوفنا أي مفتاح اتغير من غير ما نمسك الكتابة (تاب تاني، أو التطبيق كتب قبلنا) */
  function scanChanged() {
    if (!state.session) return;
    var m = meta();
    for (var k in SYNC) {
      if (!SYNC.hasOwnProperty(k)) continue;
      var v = null;
      try { v = localStorage.getItem(k); } catch (e) {}
      if (v == null) { if (m["#" + k] != null) pending[k] = 1; continue; }
      if (m["#" + k] !== hashOf(v)) pending[k] = 1;
    }
  }

  function markDirty(k) {
    if (applying || !SYNC[k]) return;
    if (!state.session) return;
    pending[k] = 1;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { flush(); }, 1400);
  }

  /* نمسك أي كتابة في المتصفح عشان نعرف إيه اللي اتغير */
  try {
    var rawSet = Storage.prototype.setItem;
    var rawRemove = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (k, v) {
      rawSet.call(this, k, v);
      if (this === window.localStorage) markDirty(String(k));
    };
    Storage.prototype.removeItem = function (k) {
      rawRemove.call(this, k);
      if (this === window.localStorage) markDirty(String(k));
    };
  } catch (e) {}

  function flush() {
    if (timer) { clearTimeout(timer); timer = null; }
    var keys = [];
    for (var k in pending) if (pending.hasOwnProperty(k)) keys.push(k);
    if (!keys.length || !state.session) return Promise.resolve();
    pending = {};
    return pushKeys(keys);
  }

  function pushKeys(keys) {
    var uid = state.session.user && state.session.user.id;
    if (!uid) return Promise.resolve();
    var rows = [];
    var dels = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var v = null;
      try { v = localStorage.getItem(k); } catch (e) {}
      if (v == null) dels.push(k);
      else rows.push({ user_id: uid, key: k, value: v });
    }
    var jobs = [];
    if (rows.length) {
      jobs.push(http("/rest/v1/app_state?on_conflict=user_id,key&select=key,updated_at", {
        method: "POST",
        body: rows,
        headers: { "Prefer": "resolution=merge-duplicates,return=representation" }
      }));
    }
    if (dels.length) {
      var q = dels.map(function (k) { return '"' + k.replace(/"/g, "") + '"'; }).join(",");
      jobs.push(http("/rest/v1/app_state?user_id=eq." + uid + "&key=in.(" + encodeURIComponent(q) + ")", {
        method: "DELETE", headers: { "Prefer": "return=minimal" }
      }));
    }
    if (!jobs.length) return Promise.resolve();
    state.status = "syncing"; emit();
    return Promise.all(jobs).then(function (res) {
      var bad = null, m = meta(), stamp = now();
      for (var j = 0; j < res.length; j++) if (!res[j].ok && res[j].status !== 404) bad = res[j];
      if (bad) {
        state.status = "error"; state.error = errText(bad); emit();
        for (var k2 in keys) if (keys.hasOwnProperty(k2)) pending[keys[k2]] = 1;
        return;
      }
      if (res[0] && res[0].ok && res[0].data && res[0].data.length) {
        for (var r = 0; r < res[0].data.length; r++) {
          var row = res[0].data[r];
          m[row.key] = Date.parse(row.updated_at) || stamp;
          var v0 = null;
          try { v0 = localStorage.getItem(row.key); } catch (e) {}
          if (v0 != null) m["#" + row.key] = hashOf(v0);
        }
      } else {
        for (var q2 = 0; q2 < keys.length; q2++) {
          m[keys[q2]] = stamp;
          var v1 = null;
          try { v1 = localStorage.getItem(keys[q2]); } catch (e) {}
          if (v1 != null) m["#" + keys[q2]] = hashOf(v1);
        }
      }
      for (var d = 0; d < dels.length; d++) delete m[dels[d]];
      setMeta(m);
      state.status = "synced"; state.error = ""; state.lastSync = stamp; emit();
    });
  }

  function pullAll() {
    var uid = state.session && state.session.user && state.session.user.id;
    if (!uid) return Promise.resolve(false);
    state.status = "syncing"; emit();
    return http("/rest/v1/app_state?select=key,value,updated_at").then(function (r) {
      if (!r.ok) { state.status = "error"; state.error = errText(r); emit(); return false; }
      var rows = r.data || [];
      var m = meta();
      var local = {};
      var keys = localKeys();
      for (var i = 0; i < keys.length; i++) local[keys[i]] = true;

      applying = true;
      try {
        for (var j = 0; j < rows.length; j++) {
          var row = rows[j];
          if (!SYNC[row.key]) continue;
          var ts = Date.parse(row.updated_at) || 0;
          var mine = m[row.key] || 0;
          var has = false;
          try { has = localStorage.getItem(row.key) != null; } catch (e) {}
          if (!has || mine < ts) {
            try { localStorage.setItem(row.key, row.value); } catch (e) {}
            m[row.key] = ts;
            m["#" + row.key] = hashOf(row.value);
          }
        }
      } finally { applying = false; }

      setMeta(m);
      state.lastSync = now();
      state.status = "synced"; state.error = ""; emit();
      return true;
    });
  }

  /* مزامنة كاملة: ننزّل اللي على السيرفر، وبعدها نطلع اللي عندنا */
  function syncNow(force) {
    if (!state.session) return Promise.resolve(false);
    var m = meta();
    var doPull = force || (now() - (m.__pulled || 0) > PULL_GAP);
    var touched = false;
    var chain = doPull ? pullAll() : Promise.resolve(null);
    return chain.then(function (pulled) {
      /* مفيش سحب ناجح = مفيش وقت مزامنة جديد، ومش بنقول للزائر إنه اتزامن */
      if (doPull && pulled) {
        var m2 = meta(); m2.__pulled = now(); setMeta(m2); touched = true;
      }
      var dirty = [], keys = localKeys(), m3 = meta();
      for (var i = 0; i < keys.length; i++) {
        if (!(m3[keys[i]] || 0)) dirty.push(keys[i]);
      }
      if (!dirty.length) return null;
      touched = true;
      return pushKeys(dirty);
    }).then(function () {
      if (state.status === "error") { emit(); return false; }
      if (touched) { state.status = "synced"; state.lastSync = now(); }
      emit();
      return true;
    });
  }

  /* ============================================================
     الحساب
     ============================================================ */

  function profileUpsert(name, email, consent) {
    var uid = state.session && state.session.user && state.session.user.id;
    if (!uid) return Promise.resolve();
    var row = {
      id: uid,
      email: email || (state.session.user && state.session.user.email) || "",
      marketing_opt_in: !!consent
    };
    if (name) row.full_name = name;
    if (consent) row.consent_at = new Date().toISOString();
    return http("/rest/v1/profiles?on_conflict=id", {
      method: "POST",
      body: row,
      headers: { "Prefer": "resolution=merge-duplicates,return=minimal" }
    });
  }

  function signUp(info) {
    var body = {
      email: info.email,
      password: info.password,
      data: {
        full_name: info.name || "",
        marketing_opt_in: !!info.consent
      }
    };
    return http("/auth/v1/signup", { method: "POST", token: "", body: body }).then(function (r) {
      if (!r.ok) return { ok: false, message: errText(r) };
      var s = sessionFromToken(r.data);
      if (!s) {
        /* الحساب اتعمل بس محتاج تأكيد إيميل */
        return { ok: false, message: t("الحساب اتعمل. بص على إيميلك وأكد الحساب وبعدها ادخل.",
                                       "Account created. Check your email, confirm it, then sign in.") };
      }
      saveSession(s);
      return profileUpsert(info.name, info.email, info.consent).then(function () {
        return syncNow(true).then(function () { return { ok: true }; });
      });
    });
  }

  function signIn(email, password) {
    return http("/auth/v1/token?grant_type=password", {
      method: "POST", token: "",
      body: { email: email, password: password }
    }).then(function (r) {
      if (!r.ok) return { ok: false, message: errText(r) };
      var s = sessionFromToken(r.data);
      if (!s) return { ok: false, message: t("مش عارفين ندخلك دلوقتي. جرّب تاني.",
                                             "We could not sign you in. Try again.") };
      saveSession(s);
      return profileUpsert("", email, false).then(function () {
        return syncNow(true).then(function () { return { ok: true }; });
      });
    });
  }

  function signOut() {
    var s = state.session;
    var done = function () {
      saveSession(null);
      state.status = "signed-out"; state.lastSync = 0; state.error = ""; emit();
    };
    if (!s) { done(); return Promise.resolve(); }
    return http("/auth/v1/logout", { method: "POST", body: {} }).then(done, done);
  }

  function recover(email) {
    return http("/auth/v1/recover", { method: "POST", token: "", body: { email: email } })
      .then(function (r) {
        if (r.ok) {
          return { ok: true, message: t("لو الإيميل ده متسجل عندنا، هيوصلك لينك تعمل بيه كلمة سر جديدة.",
                                         "If that email has an account, a link to set a new password is on its way.") };
        }
        return { ok: false, message: errText(r) };
      });
  }

  function setPassword(password) {
    return freshToken().then(function (tok) {
      if (!tok) return { ok: false, message: t("اللينك انتهت صلاحيته. اطلب لينك جديد.", "That link has expired. Ask for a new one.") };
      return http("/auth/v1/user", { method: "PUT", body: { password: password } }).then(function (r) {
        if (!r.ok) return { ok: false, message: errText(r) };
        return { ok: true, message: t("كلمة السر اتغيرت. تقدر تدخل بيها دلوقتي.",
                                       "Password changed. You can sign in with it now.") };
      });
    });
  }

  /* رابط إعادة التعيين بيرجع بالتوكن في العنوان */
  function takeRecoveryFromHash() {
    var h = window.location.hash || "";
    if (h.indexOf("access_token=") < 0) return false;
    var q = {};
    h.replace(/^#/, "").split("&").forEach(function (pair) {
      var p = pair.split("=");
      q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    });
    var isRecovery = q.type === "recovery";
    var s = sessionFromToken({
      access_token: q.access_token,
      refresh_token: q.refresh_token,
      expires_in: parseInt(q.expires_in || "3600", 10)
    });
    if (s) saveSession(s);
    try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) {}
    return isRecovery;
  }

  /* ============================================================
     الواجهة: الزرار اللي في البار وفي الدرج
     ============================================================ */

  var ICON = '<svg class="acct-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.6 20c.6-3.6 3.7-5.6 7.4-5.6s6.8 2 7.4 5.6"/></svg>';
  var ICON_NAV = '<svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.6 20c.6-3.6 3.7-5.6 7.4-5.6s6.8 2 7.4 5.6"/></svg>';

  function firstName() {
    var m = (state.user && state.user.user_metadata) || {};
    return String(m.full_name || "").trim().split(/\s+/)[0] || "";
  }

  function labelFor(kind) {
    if (state.user) return firstName() || t("حسابي", "My account");
    return kind === "short" ? t("دخول", "Sign in") : t("تسجيل الدخول", "Sign in");
  }

  function paint(node) {
    var kind = node.getAttribute("data-acct-btn");
    var signed = !!state.user;
    if (kind === "nav") {
      node.className = "nav-item nav-item--acct" + (signed ? " is-in" : "");
      node.innerHTML = ICON_NAV + '<span class="lb"></span>' +
        (signed ? '<span class="acct-dot" aria-hidden="true"></span>' : "");
    } else {
      node.className = "acct-btn" + (signed ? " is-in" : "");
      node.innerHTML = (signed ? '<span class="acct-dot" aria-hidden="true"></span>' : ICON) +
        '<span class="acct-lb"></span>';
    }
    var lb = node.querySelector(".lb, .acct-lb");
    if (lb) lb.textContent = labelFor(kind === "head" ? "short" : "full");
    node.setAttribute("aria-label", signed
      ? t("حسابي على TANTAWE", "My TANTAWE account")
      : t("تسجيل الدخول", "Sign in"));
    if (signed) node.title = t("حسابي والمزامنة", "My account and sync");
    else node.removeAttribute("title");
    /* سطر الدرج بيتشاف على الموبايل بس؛ البار بيعرض الزرار في الديسكتوب */
    if (kind === "nav") {
      node.style.display = window.matchMedia("(max-width: 899px)").matches ? "flex" : "none";
    }
  }

  function renderNav() {
    var nodes = document.querySelectorAll("[data-acct-btn]");
    for (var i = 0; i < nodes.length; i++) paint(nodes[i]);
  }

  function injectNav() {
    if (document.querySelector("[data-acct-btn]")) { renderNav(); return; }
    var nav = document.querySelector("#site-nav");
    var foot = document.querySelector(".rail-foot");
    var head = document.querySelector("#head .head-inner");
    var langTop = head ? head.querySelector(".lang-top") : null;
    var made = [];

    if (nav) {
      var a = el("a", "nav-item nav-item--acct");
      a.href = "/account.html";
      a.setAttribute("data-acct-btn", "nav");
      nav.insertBefore(a, nav.firstChild);
      made.push(a);
    }
    if (foot) {
      var b = el("a", "acct-btn");
      b.href = "/account.html";
      b.setAttribute("data-acct-btn", "full");
      foot.insertBefore(b, foot.firstChild);
      made.push(b);
    }
    if (head) {
      var c = el("a", "acct-btn");
      c.href = "/account.html";
      c.setAttribute("data-acct-btn", "head");
      if (langTop) head.insertBefore(c, langTop); else head.appendChild(c);
      made.push(c);
    }
    for (var i = 0; i < made.length; i++) paint(made[i]);
  }

  /* ============================================================
     صفحة الحساب
     ============================================================ */

  var page = null;

  function msg(kind, text) {
    if (!page || !page.msg) return;
    page.msg.className = "acct-msg" + (text ? " is-on" : "") + (kind ? " is-" + kind : "");
    page.msg.textContent = text || "";
  }

  function setMode(mode) {
    if (!page) return;
    page.mode = mode;
    var up = mode === "up";
    var rec = mode === "recover";
    var showPass = mode !== "recover";
    page.tabIn.setAttribute("aria-selected", mode === "in" ? "true" : "false");
    page.tabUp.setAttribute("aria-selected", up ? "true" : "false");
    if (page.name) page.name.hidden = !up;
    if (page.pass) page.pass.hidden = !showPass;
    if (page.consent) page.consent.hidden = !up;
    if (page.forgot) page.forgot.hidden = mode !== "in";
    page.tabsWrap.hidden = rec;
    var sAr = page.submit.querySelector(".acct-submit-t [data-l=ar]");
    var sEn = page.submit.querySelector(".acct-submit-t [data-l=en]");
    var ar = rec ? "ابعتلي لينك" : up ? "اعمل حساب" : "دخول";
    var en = rec ? "Send me a link" : up ? "Create account" : "Sign in";
    if (sAr) sAr.textContent = ar;
    if (sEn) sEn.textContent = en;
    if (page.passInput) page.passInput.setAttribute("autocomplete", up ? "new-password" : "current-password");
    if (page.nameInput) page.nameInput.value = page.nameInput.value || "";
    msg("", "");
  }

  function showSignedIn() {
    if (!page) return;
    page.out.hidden = true;
    page.newpass.hidden = true;
    page.in.hidden = false;
    var meta = state.user && state.user.user_metadata || {};
    var name = (meta.full_name || "").trim();
    var email = (state.user && state.user.email) || "";
    page.whoName.textContent = name || t("حسابك", "Your account");
    page.whoMail.textContent = email;
    page.avatar.textContent = (name ? name.trim().charAt(0) : (email.charAt(0) || "؟")).toUpperCase();
    renderSync();
  }

  function showSignedOut() {
    if (!page) return;
    page.in.hidden = true;
    page.newpass.hidden = true;
    page.out.hidden = false;
    if (page.passInput) page.passInput.value = "";
    setMode(page.mode === "up" ? "up" : "in");
  }

  function renderSync() {
    if (!page) return;
    var box = page.syncBox;
    box.className = "acct-sync" +
      (state.status === "error" ? " is-bad" : state.status === "syncing" ? " is-busy" :
       state.status === "synced" ? " is-ok" : "");
    var line;
    if (state.status === "syncing") {
      line = t("بنجهّز بياناتك…", "Syncing your work…");
    } else if (state.status === "error") {
      line = state.error || t("المزامنة وقعت. جرّب تاني.", "Sync failed. Try again.");
    } else if (state.lastSync) {
      line = t("شغلك محفوظ على حسابك. آخر مزامنة: ", "Your work is saved to your account. Last sync: ") + timeAgo(state.lastSync);
    } else {
      line = t("شغلك محفوظ على حسابك.", "Your work is saved to your account.");
    }
    page.syncText.textContent = line;

    /* قايمة اللي بيتزامن */
    var keys = localKeys();
    var frag = document.createDocumentFragment();
    for (var k in SYNC) {
      if (!SYNC.hasOwnProperty(k)) continue;
      var has = keys.indexOf(k) >= 0;
      var item = el("div", "acct-item");
      var nm = el("span", "acct-item-n");
      nm.textContent = SYNC[k][isEn() ? "en" : "ar"];
      var st = el("span", "acct-item-s" + (has ? " is-ok" : ""));
      st.textContent = has ? t("متزامن", "Synced") : t("فاضي", "Empty");
      item.appendChild(nm); item.appendChild(st);
      frag.appendChild(item);
    }
    page.list.innerHTML = "";
    page.list.appendChild(frag);
  }

  function timeAgo(ts) {
    var s = Math.max(1, Math.round((now() - ts) / 1000));
    if (s < 60) return t("دلوقتي", "just now");
    var m = Math.round(s / 60);
    if (m < 60) return t("من " + m + " دقيقة", m + " min ago");
    var h = Math.round(m / 60);
    if (h < 24) return t("من " + h + " ساعة", h + " h ago");
    var d = Math.round(h / 24);
    return t("من " + d + " يوم", d + " d ago");
  }

  function busy(on) {
    if (!page) return;
    page.submit.disabled = !!on;
    page.submit.setAttribute("aria-busy", on ? "true" : "false");
  }

  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  function initPage() {
    var root = document.querySelector("[data-account-page]");
    if (!root) return;
    page = { root: root, mode: "in" };
    page.out = document.getElementById("acctOut");
    page.in = document.getElementById("acctIn");
    page.newpass = document.getElementById("acctNewPassWrap");
    page.form = document.getElementById("acctForm");
    page.msg = document.getElementById("acctMsg");
    page.tabsWrap = document.getElementById("acctTabs");
    page.tabIn = document.getElementById("acctTabIn");
    page.tabUp = document.getElementById("acctTabUp");
    page.name = document.getElementById("acctFieldName");
    page.pass = document.getElementById("acctFieldPass");
    page.consent = document.getElementById("acctFieldConsent");
    page.forgot = document.getElementById("acctForgot");
    page.submit = document.getElementById("acctSubmit");
    page.nameInput = document.getElementById("acctName");
    page.emailInput = document.getElementById("acctEmail");
    page.passInput = document.getElementById("acctPass");
    page.consentInput = document.getElementById("acctConsent");
    page.list = document.getElementById("acctList");
    page.syncBox = document.getElementById("acctSyncBox");
    page.syncText = document.getElementById("acctSyncText");
    page.whoName = document.getElementById("acctWhoName");
    page.whoMail = document.getElementById("acctWhoMail");
    page.avatar = document.getElementById("acctAvatar");
    page.newpassForm = document.getElementById("acctNewPassForm");
    page.newpassInput = document.getElementById("acctNewPass");
    page.newpassMsg = document.getElementById("acctNewPassMsg");

    on(page.tabIn, "click", function () { setMode("in"); });
    on(page.tabUp, "click", function () { setMode("up"); });
    on(page.forgot, "click", function (e) { e.preventDefault(); setMode("recover"); });

    on(page.form, "submit", function (e) {
      e.preventDefault();
      var email = (page.emailInput.value || "").trim();
      var pass = page.passInput.value || "";
      var name = (page.nameInput.value || "").trim();

      if (!validEmail(email)) {
        page.emailInput.setAttribute("aria-invalid", "true");
        return msg("bad", t("اكتب إيميل صح.", "Enter a valid email."));
      }
      page.emailInput.removeAttribute("aria-invalid");

      if (page.mode === "recover") {
        busy(true);
        recover(email).then(function (r) {
          busy(false); msg(r.ok ? "ok" : "bad", r.message);
        });
        return;
      }
      if (pass.length < 8) {
        page.passInput.setAttribute("aria-invalid", "true");
        return msg("bad", t("كلمة السر لازم ٨ حروف على الأقل.", "Password must be at least 8 characters."));
      }
      page.passInput.removeAttribute("aria-invalid");

      if (page.mode === "up") {
        if (!name) {
          page.nameInput.setAttribute("aria-invalid", "true");
          return msg("bad", t("اكتب اسمك.", "Enter your name."));
        }
        page.nameInput.removeAttribute("aria-invalid");
        if (!page.consentInput.checked) {
          return msg("bad", t("لازم توافق على استلام الإيميلات عشان نعمل الحساب.",
                              "Tick the email consent box to create the account."));
        }
        busy(true); msg("", "");
        signUp({ name: name, email: email, password: pass, consent: true }).then(function (r) {
          busy(false);
          if (!r.ok) return msg("bad", r.message);
          showSignedIn();
        });
        return;
      }

      busy(true); msg("", "");
      signIn(email, pass).then(function (r) {
        busy(false);
        if (!r.ok) return msg("bad", r.message);
        showSignedIn();
      });
    });

    on(document.getElementById("acctOutBtn"), "click", function () {
      signOut();
    });
    on(document.getElementById("acctSyncBtn"), "click", function () {
      syncNow(true);
    });

    on(page.newpassForm, "submit", function (e) {
      e.preventDefault();
      var p = page.newpassInput.value || "";
      if (p.length < 8) {
        page.newpassMsg.className = "acct-msg is-on is-bad";
        page.newpassMsg.textContent = t("كلمة السر لازم ٨ حروف على الأقل.", "Password must be at least 8 characters.");
        return;
      }
      setPassword(p).then(function (r) {
        page.newpassMsg.className = "acct-msg is-on " + (r.ok ? "is-ok" : "is-bad");
        page.newpassMsg.textContent = r.message;
        if (r.ok) setTimeout(function () { showSignedIn(); }, 1200);
      });
    });

    state.listeners.push(function (st) {
      if (!page) return;
      if (!page.newpass.hidden) return;          /* شاشة كلمة السر الجديدة */
      if (st.session) {
        if (page.in.hidden) showSignedIn(); else renderSync();
      } else if (page.out.hidden) {
        page.mode = "in";
        showSignedOut();
      }
    });

    /* حالة أولية */
    if (state.session) showSignedIn(); else showSignedOut();
  }

  /* ============================================================
     التشغيل
     ============================================================ */

  function refreshUser() {
    if (!state.session) return Promise.resolve();
    return freshToken().then(function (tok) {
      if (!tok) return;
      return http("/auth/v1/user").then(function (r) {
        if (r.ok && r.data && r.data.id) {
          var s = state.session;
          s.user = r.data;
          saveSession(s);
        } else if (r.status === 401) {
          saveSession(null);
        }
      });
    });
  }

  function boot() {
    if (!READY) return;
    var stored = readJSON(SESSION_KEY);
    if (stored && stored.access_token) { state.session = stored; state.user = stored.user || null; }
    state.lastSync = (readJSON(META_KEY) || {}).__pulled || 0;

    var wasRecovery = takeRecoveryFromHash();

    injectNav();
    initPage();

    if (wasRecovery && page) {
      page.out.hidden = true; page.in.hidden = true; page.newpass.hidden = false;
    } else if (page) {
      if (state.session) showSignedIn(); else showSignedOut();
    }

    if (state.session) {
      state.status = "syncing"; emit();
      refreshUser().then(function () {
        if (!state.session) { if (page) showSignedOut(); return; }
        return syncNow(false);
      }).then(function () {
        if (page) { if (state.session) showSignedIn(); }
        renderNav();
      });
    } else {
      state.status = "signed-out"; emit();
    }

    /* تغيير اللغة بيعيد رسم النصوص اللي جاية من الكود */
    var html = document.documentElement;
    if (window.MutationObserver) {
      new MutationObserver(function () {
        renderNav();
        if (page) { if (state.session) { showSignedIn(); } }
      }).observe(html, { attributes: true, attributeFilter: ["lang", "dir"] });
    }

    /* لو اتغيرت الجلسة في تاب تاني */
    on(window, "storage", function (e) {
      if (!e.key || e.key === SESSION_KEY) {
        var s = readJSON(SESSION_KEY);
        state.session = s && s.access_token ? s : null;
        state.user = state.session ? state.session.user : null;
        renderNav();
        if (page) { if (state.session) showSignedIn(); else showSignedOut(); }
      }
    });

    /* التطبيقات بتحفظ من غير ما تعرف عننا — بنطلع التغييرات بعد شوية */
    on(window, "resize", function () { renderNav(); });
    on(window, "beforeunload", function () { flush(); });
    setInterval(function () {
      if (!state.session) return;
      scanChanged();
      flush();
    }, 8000);
  }

  window.TANTAWE_ACCOUNT_API = {
    get ready() { return READY; },
    state: function () { return state; },
    onChange: function (fn) { if (typeof fn === "function") state.listeners.push(fn); },
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    recover: recover,
    setPassword: setPassword,
    syncNow: syncNow,
    isSyncKey: function (k) { return !!SYNC[k]; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
