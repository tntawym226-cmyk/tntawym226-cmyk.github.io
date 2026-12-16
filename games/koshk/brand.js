/* كشك (KOSHK) — the mark, the goods, and the street.
   Everything visual that is drawn rather than laid out lives here. */
(function (root) {
  "use strict";

  var C = {
    sky: "#CFE3DE", skyLow: "#EFE4CB", ground: "#E3D3B4",
    wall: "#EADFC6", wallDark: "#D9C9A8",
    wood: "#7A4A2B", woodDark: "#57331D", woodLight: "#9A6238",
    awning: "#C4472F", awningCream: "#F0DDB8",
    teal: "#2E6E68", gold: "#D9A03C", ink: "#2B2118", paper: "#FBF4E6"
  };

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<rect x="10" y="10" width="220" height="220" rx="52" fill="#F3E7D3"/>' +
    '<path d="M40 92h160v104a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z" fill="' + C.wood + '"/>' +
    '<path d="M40 92h160v26H40z" fill="' + C.woodDark + '"/>' +
    '<path d="M34 66h172l10 26H24z" fill="' + C.awning + '"/>' +
    '<path d="M52 66h26l-6 26H40zM104 66h26l-6 26H92zM156 66h26l-6 26H144z" fill="' + C.awningCream + '"/>' +
    '<rect x="60" y="132" width="120" height="44" rx="6" fill="' + C.paper + '"/>' +
    '<rect x="60" y="132" width="120" height="44" rx="6" stroke="' + C.woodDark + '" stroke-width="4"/>' +
    '<rect x="72" y="142" width="14" height="24" rx="3" fill="' + C.teal + '"/>' +
    '<rect x="92" y="142" width="14" height="24" rx="3" fill="' + C.gold + '"/>' +
    '<rect x="112" y="142" width="14" height="24" rx="3" fill="' + C.awning + '"/>' +
    '<rect x="132" y="142" width="14" height="24" rx="3" fill="' + C.teal + '"/>' +
    '<rect x="152" y="142" width="14" height="24" rx="3" fill="' + C.gold + '"/>' +
    '<rect x="48" y="186" width="144" height="12" rx="6" fill="' + C.woodLight + '"/>' +
    '</svg>';

  /* one glyph per item, 24x24, drawn flat so it reads at 16px */
  var ICONS = {
    bottle: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="9" y="2" width="6" height="4" rx="1.4" fill="#8FBFC9"/><path d="M9.4 6h5.2c.6 2.4 2.4 3.2 2.4 6.2V20a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-7.8c0-3 1.8-3.8 2.4-6.2z" fill="#BFE0E8"/><path d="M7 13.5h10V20a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="#6FB3C4"/><rect x="9.5" y="15" width="5" height="3" rx="1" fill="#FBF4E6"/></svg>',
    can: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="7" y="4" width="10" height="17" rx="3" fill="#C4472F"/><rect x="7" y="4" width="10" height="3.6" rx="1.8" fill="#A83A25"/><rect x="9" y="10" width="6" height="1.8" rx=".9" fill="#FBF4E6"/><rect x="9" y="13.6" width="4" height="1.6" rx=".8" fill="#F0DDB8"/></svg>',
    carton: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M8 6h8v14a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" fill="#E9A33C"/><path d="M8 6l4-4 4 4z" fill="#D9862C"/><rect x="9.5" y="11" width="5" height="5" rx="1.2" fill="#FBF4E6"/><path d="M10.6 13.6l1.2 1.6 2-2.4" stroke="#3F7A44" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cone: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M8 10h8l-3 11a1 1 0 0 1-2 0z" fill="#D9A03C"/><circle cx="9.2" cy="8" r="3" fill="#F2B7C6"/><circle cx="13.4" cy="6.6" r="3.2" fill="#F7D2A0"/><circle cx="15" cy="9.2" r="2.6" fill="#EADFC6"/></svg>',
    bag: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M6 8h12l1.4 11.4a2 2 0 0 1-2 2.2H6.6a2 2 0 0 1-2-2.2z" fill="#E4B23C"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#B98A22" stroke-width="1.6"/><path d="M6.6 12.4h10.8" stroke="#FBF4E6" stroke-width="2"/><circle cx="12" cy="16.6" r="1.8" fill="#C4472F"/></svg>',
    biscuit: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><circle cx="12" cy="12" r="9" fill="#DCA968"/><circle cx="9" cy="9.4" r="1.5" fill="#8B5A2B"/><circle cx="14.6" cy="10.6" r="1.4" fill="#8B5A2B"/><circle cx="10.4" cy="15" r="1.4" fill="#8B5A2B"/><circle cx="15.2" cy="15.4" r="1.2" fill="#8B5A2B"/></svg>',
    choc: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="5" y="6" width="14" height="13" rx="2" fill="#6B4226"/><path d="M5 6l2.4-3h9.2L19 6z" fill="#7E5030"/><path d="M9.6 6v13M14.4 6v13M5 11.6h14M5 16h14" stroke="#4A2C17" stroke-width="1.1"/><rect x="10.2" y="12" width="3.6" height="3.6" rx=".8" fill="#E9A33C"/></svg>',
    gum: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="4" y="7" width="16" height="11" rx="2.4" fill="#4E9A91"/><rect x="4" y="7" width="16" height="3.4" rx="1.6" fill="#3B7C75"/><circle cx="9" cy="14.4" r="1.6" fill="#FBF4E6"/><circle cx="14.4" cy="14.4" r="1.6" fill="#F0DDB8"/></svg>',
    bread: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M4 14c0-4.4 3.6-7.4 8-7.4s8 3 8 7.4c0 2.2-1.6 3.6-4 3.6H8c-2.4 0-4-1.4-4-3.6z" fill="#DFB571"/><path d="M8 9.6c1.2 1 1.2 2.6 0 3.6M12 8.6c1.2 1.2 1.2 3 0 4.2M16 9.6c1.2 1 1.2 2.6 0 3.6" stroke="#B98A4A" stroke-width="1.2" stroke-linecap="round"/></svg>',
    cheese: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M3 15l9-8 9 8-9 5z" fill="#EFCB5E"/><path d="M3 15l9 5 9-5" stroke="#D2A93C" stroke-width="1.4"/><circle cx="9.6" cy="14.4" r="1.5" fill="#D2A93C"/><circle cx="14.4" cy="15.6" r="1.2" fill="#D2A93C"/><circle cx="12.4" cy="11.8" r="1" fill="#D2A93C"/></svg>',
    milk: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M8.6 3h6.8l1.6 4v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7z" fill="#F4F1E8"/><path d="M7 7h10v4H7z" fill="#5FA9C9"/><path d="M8.6 3h6.8l.6 1.6H8z" fill="#D8D3C4"/><circle cx="12" cy="16" r="2.4" fill="#5FA9C9" opacity=".35"/></svg>',
    eggs: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="3" y="10" width="18" height="9" rx="2" fill="#C9A574"/><ellipse cx="8" cy="9" rx="3" ry="3.8" fill="#F4E9D6"/><ellipse cx="16" cy="9" rx="3" ry="3.8" fill="#F4EDDF"/><path d="M3 14h18" stroke="#B08E5F" stroke-width="1.2"/></svg>'
  };

  function icon(name) { return ICONS[name] || ICONS.bag; }

  /* a customer: three silhouettes so the street does not look like clones */
  function person(v) {
    var skin = ["#C98A5E", "#8D5A3B", "#E0B08A"][v % 3];
    var shirt = ["#4E9A91", "#C4472F", "#5B6FA8", "#D9A03C", "#6E7F4B"][v % 5];
    return '<svg viewBox="0 0 40 96" fill="none">' +
      '<circle cx="20" cy="14" r="11" fill="' + skin + '"/>' +
      '<path d="M20 26c9 0 14 6 14 14v26H6V40c0-8 5-14 14-14z" fill="' + shirt + '"/>' +
      '<rect x="12" y="66" width="7" height="28" rx="3.5" fill="#3B2E24"/>' +
      '<rect x="21" y="66" width="7" height="28" rx="3.5" fill="#3B2E24"/>' +
      '</svg>';
  }

  /* the shop front. shelfItems: [{icon}] actually on the shelf */
  function scene(opts) {
    opts = opts || {};
    var items = opts.items || [];
    var name = opts.name || "كشك";
    var lit = opts.lit !== false;
    var shelf = "";
    for (var i = 0; i < Math.min(items.length, 8); i++) {
      var col = i % 4, row = Math.floor(i / 4);
      shelf += '<g transform="translate(' + (236 + col * 42) + ',' + (286 + row * 44) + ') scale(.92)">' +
        '<rect x="-14" y="-16" width="28" height="32" rx="4" fill="#FFFDF6" opacity=".85"/>' +
        '<g transform="translate(-12,-12)">' + icon(items[i]) + '</g></g>';
    }
    var bld = "";
    var seeds = [0.9, 0.62, 0.78, 0.5, 0.86, 0.7];
    for (var b = 0; b < 6; b++) {
      var h = 120 + seeds[b] * 130;
      bld += '<rect x="' + (b * 140 - 20) + '" y="' + (300 - h) + '" width="120" height="' + h + '" rx="6" fill="#D6C6A6" opacity=".55"/>';
      for (var w = 0; w < 3; w++)
        bld += '<rect x="' + (b * 140 + 8) + '" y="' + (300 - h + 18 + w * 34) + '" width="26" height="20" rx="3" fill="#C2B08D" opacity=".7"/>';
    }
    return '<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
      '<linearGradient id="kSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.sky + '"/><stop offset=".62" stop-color="' + C.skyLow + '"/><stop offset="1" stop-color="' + C.ground + '"/></linearGradient>' +
      '<linearGradient id="kWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.woodLight + '"/><stop offset="1" stop-color="' + C.wood + '"/></linearGradient>' +
      '</defs>' +
      '<rect width="800" height="500" fill="url(#kSky)"/>' +
      '<circle cx="670" cy="86" r="46" fill="#F6DFA8" opacity=".9"/>' +
      bld +
      '<rect x="0" y="300" width="800" height="200" fill="' + C.ground + '"/>' +
      '<path d="M0 344h800v10H0z" fill="#D2BE99"/>' +
      '<rect x="0" y="430" width="800" height="70" fill="#D8C5A2"/>' +
      /* kiosk body */
      '<rect x="150" y="196" width="500" height="252" rx="14" fill="url(#kWood)"/>' +
      '<rect x="150" y="196" width="500" height="26" rx="8" fill="' + C.woodDark + '"/>' +
      /* window */
      '<rect x="186" y="240" width="360" height="170" rx="10" fill="#2B2118" opacity=".18"/>' +
      '<rect x="186" y="240" width="360" height="170" rx="10" fill="' + C.paper + '" opacity="' + (lit ? ".96" : ".82") + '"/>' +
      '<rect x="186" y="240" width="360" height="170" rx="10" fill="none" stroke="' + C.woodDark + '" stroke-width="6"/>' +
      '<rect x="196" y="336" width="340" height="7" rx="3.5" fill="' + C.woodLight + '"/>' +
      '<rect x="196" y="390" width="340" height="7" rx="3.5" fill="' + C.woodLight + '"/>' +
      '<circle cx="366" cy="262" r="7" fill="#F6DFA8"/>' +
      '<path d="M366 240v16" stroke="#8B7A62" stroke-width="2"/>' +
      '<rect x="196" y="336" width="340" height="7" rx="3.5" fill="' + C.woodLight + '"/>' +
      '<rect x="196" y="390" width="340" height="7" rx="3.5" fill="' + C.woodLight + '"/>' +
      '<circle cx="366" cy="262" r="7" fill="#F6DFA8"/>' +
      '<path d="M366 240v16" stroke="#8B7A62" stroke-width="2"/>' +
      shelf +
      /* counter */
      '<rect x="186" y="392" width="360" height="16" rx="6" fill="' + C.woodLight + '"/>' +
      /* side door + crates */
      '<rect x="572" y="286" width="58" height="162" rx="8" fill="' + C.woodDark + '"/>' +
      '<circle cx="616" cy="366" r="4" fill="' + C.gold + '"/>' +
      '<rect x="92" y="404" width="46" height="44" rx="5" fill="#B4552D"/>' +
      '<rect x="92" y="404" width="46" height="8" rx="3" fill="#8E3F20"/>' +
      '<rect x="100" y="386" width="9" height="18" rx="3" fill="#4E9A91"/>' +
      '<rect x="112" y="386" width="9" height="18" rx="3" fill="#4E9A91"/>' +
      '<rect x="124" y="386" width="9" height="18" rx="3" fill="#D9A03C"/>' +
      /* awning */
      '<path d="M132 196 L668 196 L700 148 L100 148 Z" fill="' + C.awning + '"/>' +
      '<path d="M166 148 L200 148 L190 196 L152 196 Z M246 148 L280 148 L272 196 L234 196 Z M326 148 L360 148 L352 196 L314 196 Z M406 148 L440 148 L432 196 L394 196 Z M486 148 L520 148 L512 196 L474 196 Z M566 148 L600 148 L592 196 L554 196 Z" fill="' + C.awningCream + '" opacity=".92"/>' +
      '<path d="M100 148 L132 196 L668 196 L700 148" stroke="#8E2F1F" stroke-width="3" fill="none" opacity=".5"/>' +
      /* sign */
      '<rect x="286" y="98" width="228" height="52" rx="12" fill="#FFFDF6" stroke="' + C.woodDark + '" stroke-width="4"/>' +
      '<text x="400" y="133" text-anchor="middle" font-family="Cairo, sans-serif" font-size="30" font-weight="700" fill="' + C.ink + '">' + name + '</text>' +
      /* lamp */
      '<rect x="726" y="180" width="8" height="270" rx="4" fill="#6B5A47"/>' +
      '<circle cx="730" cy="176" r="18" fill="#F6DFA8" opacity=".95"/>' +
      '</svg>';
  }

  root.KOSHK_BRAND = { colors: C, logo: logo, icon: icon, person: person, scene: scene };
})(typeof globalThis !== "undefined" ? globalThis : this);
