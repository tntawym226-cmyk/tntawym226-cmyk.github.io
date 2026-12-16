/* كشك (KOSHK) — الشارع: the shops around you, drawn and priced.
   Presentation only. Every price here comes from sim.js (competitorPrice), so
   what the street shows is exactly what the customer compares you against.
   No money is computed in this file. */
(function (root) {
  "use strict";

  var B = root.KOSHK_BRAND, C = B.colors;

  /* The street. Each shop sells a slice of the catalogue; between them they
     cover every item, so every price the player sees on the shelf has a face
     and a shopfront behind it. The names avoid the customers' names (data.js
     PEOPLE) and the name suggestions, so the street never reads as the
     player's own shop. */
  var SHOPS = [
    {
      id: "metwally", ar: "كشك الحاج متوّلي", kind: "kiosk",
      where: "قصادك على الناصية", tag: "جارك",
      note: "الساقع والآيس كريم، وبيسهر لآخر الليل.",
      sells: ["water", "cola", "juice", "ice"]
    },
    {
      id: "sharkawy", ar: "بقالة الشرقاوي", kind: "grocery",
      where: "على نفس الرصيف", tag: "",
      note: "العيش واللبن والجبنة كل يوم بدري.",
      sells: ["bread", "milk", "cheese", "eggs", "sugar", "tea", "pasta", "tuna"]
    },
    {
      id: "fardous", ar: "سوبر ماركت الفردوس", kind: "hyper",
      where: "آخر الشارع", tag: "",
      note: "المقرمشات والحلويات، وبيبيع بالعلبة.",
      sells: ["chips", "biscuit", "choc", "gum"]
    }
  ];

  /* ------------------------------------------------------------ shopfronts */
  function sign(x, y, w, h, name) {
    var fs = Math.min(h * 0.62, (w - 20) / Math.max(4, name.length * 0.55));
    fs = Math.max(9, Math.round(fs));
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="#FFFDF6" stroke="' + C.woodDark + '" stroke-width="2.2"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + fs * 0.36) + '" text-anchor="middle" font-family="Cairo, sans-serif" font-size="' + fs + '" font-weight="700" fill="' + C.ink + '">' + name + '</text>';
  }
  function goods(icons, x, y, gapX, scale) {
    var out = "";
    for (var i = 0; i < icons.length; i++) {
      out += '<g transform="translate(' + (x + i * gapX) + ',' + y + ') scale(' + scale + ')">' + B.icon(icons[i]) + "</g>";
    }
    return out;
  }
  function ground() {
    return '<rect y="86" width="320" height="24" fill="' + C.ground + '"/>' +
      '<path d="M0 86h320v3H0z" fill="#D2BE99"/>';
  }

  function front(shop) {
    var S = root.KOSHK_SIM;
    var icons = shop.sells.map(function (id) { var s = S.skuById(id); return s ? s.icon : "bag"; });
    var head = '<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + shop.ar + '">' +
      '<rect width="320" height="110" fill="#EFE3CB"/>' + ground();
    var out;
    if (shop.kind === "kiosk") {
      out =
        '<rect x="66" y="40" width="188" height="46" rx="4" fill="' + C.wood + '"/>' +
        '<rect x="66" y="40" width="188" height="7" rx="3" fill="' + C.woodDark + '"/>' +
        '<rect x="78" y="50" width="164" height="30" rx="3" fill="' + C.paper + '" stroke="' + C.woodDark + '" stroke-width="2.5"/>' +
        goods(icons.slice(0, 4), 88, 55, 38, 0.78) +
        '<path d="M58 40 L262 40 L272 28 L48 28 Z" fill="' + C.awning + '"/>' +
        '<path d="M80 28 L98 28 L92 40 L74 40 Z M120 28 L138 28 L132 40 L114 40 Z M160 28 L178 28 L172 40 L154 40 Z M200 28 L218 28 L212 40 L194 40 Z" fill="' + C.awningCream + '" opacity=".9"/>' +
        '<rect x="88" y="86" width="26" height="16" rx="2.5" fill="#B4552D"/>' +
        '<rect x="120" y="90" width="22" height="12" rx="2.5" fill="#9A6238"/>' +
        sign(92, 3, 136, 22, shop.ar);
    } else if (shop.kind === "grocery") {
      out =
        '<rect x="30" y="38" width="260" height="48" rx="3" fill="#EFE6D2"/>' +
        '<rect x="30" y="38" width="260" height="8" rx="2.5" fill="' + C.teal + '"/>' +
        '<rect x="44" y="50" width="140" height="36" rx="2" fill="#D7E7E2" stroke="' + C.woodDark + '" stroke-width="2.5"/>' +
        '<rect x="50" y="68" width="128" height="2.6" rx="1.3" fill="' + C.woodLight + '"/>' +
        goods(icons.slice(0, 4), 54, 53, 34, 0.62) +
        goods(icons.slice(4, 8), 54, 71, 34, 0.62) +
        '<rect x="200" y="52" width="52" height="34" rx="2" fill="#DCEBE7" stroke="' + C.woodDark + '" stroke-width="2.5"/>' +
        '<path d="M226 52v34" stroke="' + C.woodDark + '" stroke-width="2"/>' +
        '<circle cx="219" cy="69" r="2.2" fill="' + C.gold + '"/>' +
        sign(76, 2, 168, 22, shop.ar);
    } else {
      out =
        '<rect x="22" y="36" width="276" height="50" rx="3" fill="#F1EADA"/>' +
        '<rect x="22" y="36" width="276" height="8" rx="2.5" fill="' + C.teal + '"/>' +
        '<rect x="34" y="50" width="122" height="34" rx="2" fill="#CFE3DE" stroke="#9FBDB6" stroke-width="2"/>' +
        '<rect x="168" y="50" width="122" height="34" rx="2" fill="#CFE3DE" stroke="#9FBDB6" stroke-width="2"/>' +
        '<rect x="40" y="70" width="110" height="2.6" rx="1.3" fill="#9FBDB6"/>' +
        '<rect x="174" y="70" width="110" height="2.6" rx="1.3" fill="#9FBDB6"/>' +
        goods(icons.slice(0, 4), 46, 52, 29, 0.72) +
        goods(icons.slice(1, 3), 184, 52, 34, 0.72) +
        '<g stroke="#7E8892" stroke-width="2" fill="none" transform="translate(268,74)">' +
        '<path d="M0 0h13l4-11h15l-3 11h7"/><circle cx="8" cy="7" r="2.6"/><circle cx="26" cy="7" r="2.6"/></g>' +
        '<rect x="22" y="86" width="276" height="4" rx="2" fill="#C9B694"/>' +
        sign(88, 2, 144, 22, shop.ar);
    }
    return head + out + "</svg>";
  }

  /* ---------------------------------------------------------------- render */
  function render(st, opts) {
    var S = root.KOSHK_SIM, egp = opts.egp;
    var carried = {}, c;
    for (c = 0; c < st.carried.length; c++) carried[st.carried[c]] = true;

    var cards = SHOPS.map(function (shop) {
      var dearer = [], cheaper = [];
      var rows = shop.sells.map(function (skuId) {
        var sku = S.skuById(skuId);
        if (!sku) return "";
        var theirs = S.competitorPrice(st, sku);
        var mine = carried[skuId] ? st.prices[skuId] : null;
        var mineTxt, mineCls;
        if (mine == null) {
          mineTxt = "مش عندك";
          mineCls = "off";
        } else if (mine > theirs) {
          mineTxt = "عندك " + egp(mine) + " ج";
          mineCls = "up";
          dearer.push(sku.ar);
        } else if (mine < theirs) {
          mineTxt = "عندك " + egp(mine) + " ج";
          mineCls = "down";
          cheaper.push(sku.ar);
        } else {
          mineTxt = "زي سعرك";
          mineCls = "same";
        }
        return '<div class="st-item">' +
          '<span class="st-ic">' + B.icon(sku.icon) + "</span>" +
          '<span class="st-name">' + sku.ar + "</span>" +
          '<span class="st-price"><b>' + egp(theirs) + ' ج</b><i class="' + mineCls + '">' + mineTxt + "</i></span>" +
          "</div>";
      }).join("");

      var verdict = "";
      if (dearer.length) verdict = '<p class="st-verdict warn">عندهم أرخص منك في ' + dearer.slice(0, 3).join(" و") + "</p>";
      else if (cheaper.length) verdict = '<p class="st-verdict">عندك أرخص منهم في ' + cheaper.slice(0, 3).join(" و") + "</p>";

      return '<article class="st-shop">' +
        '<div class="st-front">' + front(shop) + "</div>" +
        '<div class="st-head"><b>' + shop.ar + "</b>" +
        (shop.tag ? '<i class="st-tag">' + shop.tag + "</i>" : "") + "</div>" +
        '<p class="st-where">' + shop.where + " · " + shop.note + "</p>" +
        '<div class="st-items">' + rows + "</div>" +
        verdict +
        "</article>";
    }).join("");

    return '<div class="st-grid">' + cards + "</div>";
  }

  root.KOSHK_STREET = { SHOPS: SHOPS, render: render, front: front };
})(typeof globalThis !== "undefined" ? globalThis : this);
