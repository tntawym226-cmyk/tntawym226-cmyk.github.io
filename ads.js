(function () {
  function render() {
    var cfg = window.TANTAWE_ADS || {};
    if (!cfg.publisherId) {
      /* no ad account yet: hide the reserved boxes instead of showing empty ones */
      document.documentElement.classList.add("no-ads");
      return;
    }
    if (!window.__adsScriptAdded) {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(cfg.publisherId);
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
      window.__adsScriptAdded = true;
    }
    var units = document.querySelectorAll(".ad-slot[data-ad]:not([data-filled])");
    Array.prototype.forEach.call(units, function (el) {
      var id = (cfg.slots || {})[el.getAttribute("data-ad")];
      if (!id) return;
      el.setAttribute("data-filled", "1");
      el.innerHTML = "";
      var ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.setAttribute("data-ad-client", cfg.publisherId);
      ins.setAttribute("data-ad-slot", id);
      ins.setAttribute("data-ad-format", "auto");
      ins.setAttribute("data-full-width-responsive", "true");
      el.appendChild(ins);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
  }
  window.TANTAWE_ADS_RENDER = render;
  render();
})();
