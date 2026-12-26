/* محراب — منطق الإشعارات المشترك بين الصفحة والـservice worker.
   دالة نقية عشان تتختبر لوحدها. */
(function (g) {
  function pickDue(slots, shown, now, win) {
    if (!slots || !slots.length) return null;
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i], at = +s.at;
      if (at <= now && now - at < win && !shown[at]) return s;
    }
    return null;
  }
  function pruneShown(shown, now, keepMs) {
    var out = {};
    for (var k in shown) { if (+k > now - keepMs) out[k] = 1; }
    return out;
  }
  function label(kind) { return kind === "am" ? "وقت أذكار الصباح" : "وقت أذكار المساء"; }
  var api = { pickDue: pickDue, pruneShown: pruneShown, label: label };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  g.MahrabNotify = api;
})(typeof self !== "undefined" ? self : globalThis);
