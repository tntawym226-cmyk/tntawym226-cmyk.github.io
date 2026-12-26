/* أرقام عربية + مدى آمن — ملف واحد لكل أدوات الموقع */
(function(){
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function isEn(){ return document.documentElement.lang === "en"; }
  /* arNum(قيمة, خانات عشرية) => أرقام عربية */
  window.arNum = function(v, dec){
    if (v === null || v === undefined || v === "" || (typeof v === "number" && !isFinite(v))) return "—";
    var s = (typeof v === "number") ? v.toFixed(dec || 0) : String(v);
    return isEn() ? s : s.replace(/[0-9]/g, function(d){ return AR[+d]; });
  };
  /* arRange(من, إلى, خانات, وحدة) => «من ١٨٫٥ إلى ٢٤٫٩ كجم»
     كلمة «إلى» عربية فبتفرض اتجاهها؛ الشرطة بتتقلب في RTL فممنوعة هنا. */
  window.arRange = function(a, b, dec, unit){
    return "من " + arNum(a, dec) + " إلى " + arNum(b, dec) + (unit ? " " + unit : "");
  };
  window.arIn = function(el){ if (el) el.textContent = arNum(el.textContent); return el; };

  /* تحويل تلقائي لأي أرقام لاتينية في مناطق النتيجة، عشان كل صفحة تاخد
     السلوك من غير ما حد يفتكر يغلّف كل سطر بنفسه. */
  var SKIP = 'input,select,textarea,script,style,[data-l="en"]';
  function convert(root){
    if (isEn() || !root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n, hits = [];
    while ((n = walker.nextNode())) {
      if (!/[0-9]/.test(n.nodeValue)) continue;
      if (n.parentElement && n.parentElement.closest(SKIP)) continue;
      hits.push(n);
    }
    for (var i = 0; i < hits.length; i++) {
      hits[i].nodeValue = hits[i].nodeValue
        .replace(/[0-9]/g, function(d){ return AR[+d]; })
        .replace(/([٠-٩])\.(?=[٠-٩])/g, "$1٫")
        .replace(/([٠-٩]),(?=[٠-٩]{3})/g, "$1٬");
    }
  }
  window.arConvert = convert;
  function boot(){
    var zones = document.querySelectorAll(".tool-result, .tool-out, .tool-stats, .tool-steps");
    if (!zones.length) return;
    for (var i = 0; i < zones.length; i++) convert(zones[i]);
    var t = null;
    var mo = new MutationObserver(function(){
      if (t) return;
      t = setTimeout(function(){
        t = null;
        var z = document.querySelectorAll(".tool-result, .tool-out, .tool-stats, .tool-steps");
        for (var k = 0; k < z.length; k++) convert(z[k]);
      }, 50);
    });
    for (var j = 0; j < zones.length; j++) {
      mo.observe(zones[j], { childList: true, subtree: true, characterData: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
