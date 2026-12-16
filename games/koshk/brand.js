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
    tea: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="4" y="6" width="16" height="13" rx="2" fill="#8B5E3C"/><rect x="4" y="6" width="16" height="4" rx="1.6" fill="#6B4226"/><rect x="8" y="12" width="8" height="4" rx="1" fill="#F0DDB8"/><path d="M6 3c1.2 1 1.2 2 0 3M12 3c1.2 1 1.2 2 0 3M18 3c1.2 1 1.2 2 0 3" stroke="#A8896B" stroke-width="1.2" stroke-linecap="round"/></svg>',
    sugar: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><path d="M6 8h12l-1.4 11a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8z" fill="#F2EFE6"/><rect x="5.4" y="5" width="13.2" height="3.4" rx="1.4" fill="#CFC7B6"/><rect x="8.4" y="11" width="7.2" height="5.4" rx="1" fill="#7FA8C9"/><path d="M9.6 13.8h4.8" stroke="#FBF4E6" stroke-width="1.3"/></svg>',
    pasta: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="5" y="7" width="14" height="14" rx="2.2" fill="#3E6FA8"/><rect x="5" y="7" width="14" height="4" rx="1.6" fill="#2F5580"/><ellipse cx="12" cy="13.4" rx="4.4" ry="2.4" fill="#F2D08A"/><path d="M8.4 13.4c1.4-1.6 5.8-1.6 7.2 0" stroke="#D9A03C" stroke-width="1"/></svg>',
    tuna: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><ellipse cx="12" cy="12" rx="9" ry="6.4" fill="#C9CDD2"/><ellipse cx="12" cy="12" rx="6.4" ry="4.2" fill="#8FA6B8"/><ellipse cx="12" cy="12" rx="3.6" ry="2.4" fill="#F0DDB8"/><path d="M5 9.6c2 2.4 12 2.4 14 0" stroke="#9AA3AC" stroke-width="1"/></svg>',
    eggs: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none"><rect x="3" y="10" width="18" height="9" rx="2" fill="#C9A574"/><ellipse cx="8" cy="9" rx="3" ry="3.8" fill="#F4E9D6"/><ellipse cx="16" cy="9" rx="3" ry="3.8" fill="#F4EDDF"/><path d="M3 14h18" stroke="#B08E5F" stroke-width="1.2"/></svg>'
  };

  function icon(name) { return ICONS[name] || ICONS.bag; }

  /* customers. Five builds, so a queue does not look like five copies of one
     person: a woman with a headscarf, an older man in a galabeya, a kid, a
     young man in a shirt, a woman with a shopping bag. */
  function person(v) {
    var skin = ["#C98A5E", "#8D5A3B", "#E0B08A", "#B87A4E", "#9E6B45"][v % 5];
    var kind = v % 5;
    if (kind === 0) {
      return '<svg viewBox="0 0 40 96" fill="none">' +
        '<path d="M20 4c8 0 13 6 13 13 0 5-2 8-4 10H11c-2-2-4-5-4-10 0-7 5-13 13-13z" fill="#5B6FA8"/>' +
        '<circle cx="20" cy="18" r="9" fill="' + skin + '"/>' +
        '<path d="M20 27c9 0 14 6 14 14v25H6V41c0-8 5-14 14-14z" fill="#C4472F"/>' +
        '<rect x="12" y="66" width="7" height="28" rx="3.5" fill="#3B2E24"/>' +
        '<rect x="21" y="66" width="7" height="28" rx="3.5" fill="#3B2E24"/></svg>';
    }
    if (kind === 1) {
      return '<svg viewBox="0 0 40 96" fill="none">' +
        '<circle cx="20" cy="15" r="10" fill="' + skin + '"/>' +
        '<path d="M11 10c2-5 16-5 18 0" stroke="#E8E4DA" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M20 26c10 0 15 7 15 16v40H5V42c0-9 5-16 15-16z" fill="#E8E4DA"/>' +
        '<path d="M20 26c3 0 5 1 6 3H14c1-2 3-3 6-3z" fill="#CFC8B8"/></svg>';
    }
    if (kind === 2) {
      return '<svg viewBox="0 0 40 96" fill="none">' +
        '<circle cx="20" cy="22" r="10" fill="' + skin + '"/>' +
        '<path d="M20 32c8 0 12 5 12 12v22H8V44c0-7 4-12 12-12z" fill="#E0A73C"/>' +
        '<rect x="12" y="66" width="7" height="20" rx="3.5" fill="#3B2E24"/>' +
        '<rect x="21" y="66" width="7" height="20" rx="3.5" fill="#3B2E24"/></svg>';
    }
    if (kind === 3) {
      return '<svg viewBox="0 0 40 96" fill="none">' +
        '<circle cx="20" cy="14" r="10" fill="' + skin + '"/>' +
        '<path d="M9 9c4-6 18-6 22 0" fill="#2B2118"/>' +
        '<path d="M20 25c9 0 14 6 14 14v26H6V39c0-8 5-14 14-14z" fill="#4E9A91"/>' +
        '<rect x="12" y="65" width="7" height="29" rx="3.5" fill="#2B3550"/>' +
        '<rect x="21" y="65" width="7" height="29" rx="3.5" fill="#2B3550"/></svg>';
    }
    return '<svg viewBox="0 0 40 96" fill="none">' +
      '<circle cx="20" cy="15" r="10" fill="' + skin + '"/>' +
      '<path d="M8 12c0-8 24-8 24 0 0 3-2 5-2 5H10s-2-2-2-5z" fill="#6B4226"/>' +
      '<path d="M20 26c9 0 14 6 14 14v24H6V40c0-8 5-14 14-14z" fill="#6E7F4B"/>' +
      '<rect x="12" y="64" width="7" height="30" rx="3.5" fill="#3B2E24"/>' +
      '<rect x="21" y="64" width="7" height="30" rx="3.5" fill="#3B2E24"/>' +
      '<rect x="28" y="52" width="12" height="16" rx="2" fill="#D9A03C"/></svg>';
  }

  function sky(extra) {
    return '<defs>' +
      '<linearGradient id="kSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.sky + '"/><stop offset=".62" stop-color="' + C.skyLow + '"/><stop offset="1" stop-color="' + C.ground + '"/></linearGradient>' +
      '<linearGradient id="kWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.woodLight + '"/><stop offset="1" stop-color="' + C.wood + '"/></linearGradient>' +
      '<linearGradient id="kGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF3F0"/><stop offset="1" stop-color="#CFE0DC"/></linearGradient>' +
      '</defs>' +
      '<rect width="800" height="500" fill="url(#kSky)"/>' +
      '<circle cx="670" cy="86" r="46" fill="#F6DFA8" opacity=".9"/>' + (extra || "");
  }
  function buildings(y, seedScale) {
    var out = "", seeds = [0.9, 0.62, 0.78, 0.5, 0.86, 0.7];
    for (var b = 0; b < 6; b++) {
      var h = (120 + seeds[b] * 130) * (seedScale || 1);
      out += '<rect x="' + (b * 140 - 20) + '" y="' + (y - h) + '" width="120" height="' + h + '" rx="6" fill="#D6C6A6" opacity=".55"/>';
      for (var w = 0; w < 3; w++)
        out += '<rect x="' + (b * 140 + 8) + '" y="' + (y - h + 18 + w * 34) + '" width="26" height="20" rx="3" fill="#C2B08D" opacity=".7"/>';
    }
    return out;
  }
  function lamp(x, y) {
    return '<rect x="' + x + '" y="' + y + '" width="8" height="270" rx="4" fill="#6B5A47"/>' +
      '<circle cx="' + (x + 4) + '" cy="' + (y - 4) + '" r="18" fill="#F6DFA8" opacity=".95"/>';
  }
  function goods(items, x, y, cols, gapX, gapY) {
    var out = "";
    for (var i = 0; i < items.length; i++) {
      var col = i % cols, row = Math.floor(i / cols);
      var gx = x + col * gapX, gy = y + row * gapY;
      out += '<g transform="translate(' + gx + ',' + gy + ')">' +
        '<ellipse cx="0" cy="-1.5" rx="11" ry="3" fill="#2B2118" opacity=".12"/>' +
        '<g transform="translate(-12,-25)">' + icon(items[i]) + '</g></g>';
    }
    return out;
  }
  /* a person standing with their feet on y */
  function personAt(v, x, yFeet, h) {
    return person(v).replace("<svg ", '<svg x="' + Math.round(x - h * 20 / 96) + '" y="' + Math.round(yFeet - h) + '" width="' + Math.round(h * 40 / 96) + '" height="' + Math.round(h) + '" ');
  }

  function sign(x, y, w, h, name, lit) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="#FFFDF6" stroke="' + C.woodDark + '" stroke-width="4"/>' +
      (lit ? '<rect x="' + (x + 8) + '" y="' + (y + 8) + '" width="' + (w - 16) + '" height="' + (h - 16) + '" rx="7" fill="#F6DFA8" opacity=".55"/>' : "") +
      (function () {
        var fs = Math.min(h * 0.56, (w - 26) / Math.max(4, name.length * 0.56));
        fs = Math.max(15, Math.round(fs));
        return '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + fs * 0.36) + '" text-anchor="middle" font-family="Cairo, sans-serif" font-size="' + fs + '" font-weight="700" fill="' + C.ink + '">' + name + '</text>';
      })();
  }

  function kiosk(opts) {
    var items = opts.items || [], name = opts.name || "كشك";
    return '<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      sky() + buildings(300) +
      '<rect x="0" y="300" width="800" height="200" fill="' + C.ground + '"/>' +
      '<path d="M0 344h800v10H0z" fill="#D2BE99"/>' +
      '<rect x="0" y="430" width="800" height="70" fill="#D8C5A2"/>' +
      '<rect x="150" y="196" width="500" height="252" rx="14" fill="url(#kWood)"/>' +
      '<rect x="150" y="196" width="500" height="26" rx="8" fill="' + C.woodDark + '"/>' +
      '<rect x="186" y="240" width="360" height="170" rx="10" fill="#2B2118" opacity=".18"/>' +
      '<rect x="186" y="240" width="360" height="170" rx="10" fill="' + C.paper + '" opacity=".96"/>' +
      '<rect x="186" y="240" width="360" height="170" rx="10" fill="none" stroke="' + C.woodDark + '" stroke-width="6"/>' +
      '<rect x="196" y="330" width="340" height="7" rx="3.5" fill="' + C.woodLight + '"/>' +
      '<rect x="196" y="384" width="340" height="7" rx="3.5" fill="' + C.woodLight + '"/>' +
      '<circle cx="366" cy="262" r="7" fill="#F6DFA8"/><path d="M366 240v16" stroke="#8B7A62" stroke-width="2"/>' +
      personAt(1, 330, 388, 74) +
      goods(items.slice(0, 8), 232, 330, 4, 84, 54) +
      '<rect x="186" y="392" width="360" height="16" rx="6" fill="' + C.woodLight + '"/>' +
      personAt(3, 698, 462, 84) +
      '<rect x="572" y="286" width="58" height="162" rx="8" fill="' + C.woodDark + '"/>' +
      '<circle cx="616" cy="366" r="4" fill="' + C.gold + '"/>' +
      '<rect x="92" y="404" width="46" height="44" rx="5" fill="#B4552D"/>' +
      '<rect x="92" y="404" width="46" height="8" rx="3" fill="#8E3F20"/>' +
      '<rect x="100" y="386" width="9" height="18" rx="3" fill="#4E9A91"/>' +
      '<rect x="112" y="386" width="9" height="18" rx="3" fill="#4E9A91"/>' +
      '<rect x="124" y="386" width="9" height="18" rx="3" fill="#D9A03C"/>' +
      '<path d="M132 196 L668 196 L700 148 L100 148 Z" fill="' + C.awning + '"/>' +
      '<path d="M166 148 L200 148 L190 196 L152 196 Z M246 148 L280 148 L272 196 L234 196 Z M326 148 L360 148 L352 196 L314 196 Z M406 148 L440 148 L432 196 L394 196 Z M486 148 L520 148 L512 196 L474 196 Z M566 148 L600 148 L592 196 L554 196 Z" fill="' + C.awningCream + '" opacity=".92"/>' +
      '<path d="M100 148 L132 196 L668 196 L700 148" stroke="#8E2F1F" stroke-width="3" fill="none" opacity=".5"/>' +
      sign(286, 98, 228, 52, name) +
      lamp(726, 180) +
      '</svg>';
  }

  function grocery(opts) {
    var items = opts.items || [], name = opts.name || "بقالة";
    return '<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      sky() + buildings(300, 1.05) +
      '<rect x="0" y="300" width="800" height="200" fill="' + C.ground + '"/>' +
      '<path d="M0 348h800v10H0z" fill="#D2BE99"/>' +
      '<rect x="0" y="432" width="800" height="68" fill="#D8C5A2"/>' +
      '<rect x="96" y="150" width="608" height="298" rx="10" fill="#EFE6D2"/>' +
      '<rect x="96" y="150" width="608" height="34" rx="8" fill="' + C.teal + '"/>' +
      sign(238, 90, 324, 60, name, true) +
      '<rect x="128" y="206" width="330" height="196" rx="8" fill="url(#kGlass)" stroke="' + C.woodDark + '" stroke-width="5"/>' +
      '<rect x="140" y="252" width="306" height="6" rx="3" fill="' + C.woodLight + '"/>' +
      '<rect x="140" y="312" width="306" height="6" rx="3" fill="' + C.woodLight + '"/>' +
      '<rect x="140" y="372" width="306" height="6" rx="3" fill="' + C.woodLight + '"/>' +
      goods(items.slice(0, 12), 182, 252, 4, 82, 60) +
      personAt(2, 640, 432, 92) +
      personAt(0, 262, 470, 96) +
      '<rect x="486" y="206" width="120" height="242" rx="6" fill="#DCEBE7" stroke="' + C.woodDark + '" stroke-width="5"/>' +
      '<path d="M546 206v242" stroke="' + C.woodDark + '" stroke-width="4"/>' +
      '<circle cx="534" cy="330" r="5" fill="' + C.gold + '"/>' +
      '<rect x="620" y="216" width="66" height="232" rx="7" fill="#F4F1E8" stroke="#B9B3A4" stroke-width="3"/>' +
      '<rect x="628" y="228" width="50" height="150" rx="4" fill="#CFE3DE"/>' +
      '<rect x="628" y="252" width="50" height="5" rx="2.5" fill="#9FBDB6"/>' +
      '<rect x="628" y="300" width="50" height="5" rx="2.5" fill="#9FBDB6"/>' +
      '<circle cx="653" cy="400" r="4" fill="' + C.teal + '"/>' +
      '<rect x="66" y="392" width="58" height="46" rx="5" fill="#B4552D"/>' +
      '<rect x="66" y="392" width="58" height="9" rx="3" fill="#8E3F20"/>' +
      '<circle cx="82" cy="386" r="8" fill="#C4472F"/><circle cx="100" cy="384" r="8" fill="#D9A03C"/><circle cx="116" cy="386" r="7" fill="#C4472F"/>' +
      '<rect x="708" y="404" width="52" height="42" rx="5" fill="#B4552D"/>' +
      '<rect x="708" y="404" width="52" height="8" rx="3" fill="#8E3F20"/>' +
      '<rect x="716" y="386" width="10" height="20" rx="3" fill="#4E9A91"/><rect x="730" y="386" width="10" height="20" rx="3" fill="#4E9A91"/>' +
      '<rect x="96" y="440" width="608" height="10" rx="4" fill="#C9B694"/>' +
      lamp(766, 176) +
      '</svg>';
  }

  function hyper(opts) {
    var items = opts.items || [], name = opts.name || "سوبر ماركت";
    var aisles = "", shelfY = [274, 320, 366], k = 0, a, sh, g;
    for (a = 0; a < 3; a++) {
      var ax = 104 + a * 186;
      aisles += '<rect x="' + ax + '" y="248" width="112" height="160" rx="4" fill="#E8E2D2" opacity=".92"/>';
      for (sh = 0; sh < 3; sh++) {
        var sy = shelfY[sh];
        aisles += '<rect x="' + ax + '" y="' + sy + '" width="112" height="6" rx="3" fill="#C9B694"/>';
        for (g = 0; g < 2; g++) {
          var it = items[k++ % (items.length || 1)];
          if (!it) continue;
          aisles += '<g transform="translate(' + (ax + 36 + g * 42) + ',' + sy + ')">' +
            '<ellipse cx="0" cy="-1.5" rx="10" ry="2.8" fill="#2B2118" opacity=".10"/>' +
            '<g transform="translate(-11,-23)">' + icon(it) + '</g></g>';
        }
      }
    }
    return '<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      sky() + buildings(300, 1.1) +
      '<rect x="0" y="300" width="800" height="200" fill="' + C.ground + '"/>' +
      '<path d="M0 352h800v10H0z" fill="#D2BE99"/>' +
      '<rect x="0" y="438" width="800" height="62" fill="#D8C5A2"/>' +
      '<rect x="40" y="130" width="720" height="318" rx="8" fill="#F1EADA"/>' +
      '<rect x="40" y="130" width="720" height="42" rx="6" fill="' + C.teal + '"/>' +
      '<rect x="52" y="140" width="696" height="22" rx="4" fill="#4E9A91" opacity=".55"/>' +
      sign(240, 60, 320, 64, name, true) +
      '<rect x="72" y="192" width="656" height="234" rx="6" fill="url(#kGlass)" opacity=".92"/>' +
      aisles +
      personAt(4, 168, 420, 86) +
      personAt(0, 372, 424, 90) +
      personAt(2, 556, 420, 82) +
      '<rect x="628" y="250" width="84" height="176" rx="4" fill="#DCEBE7" stroke="#9FBDB6" stroke-width="4"/>' +
      '<path d="M670 250v176" stroke="#9FBDB6" stroke-width="4"/>' +
      '<circle cx="660" cy="340" r="4" fill="#7E8892"/>' +
      '<g stroke="#7E8892" stroke-width="3" fill="none">' +
      '<path d="M84 402h30l9-26h34l-7 26h16"/><circle cx="102" cy="412" r="6"/><circle cx="142" cy="412" r="6"/>' +
      '</g>' +
      '<rect x="40" y="432" width="720" height="12" rx="5" fill="#C9B694"/>' +
      lamp(770, 150) +
      '</svg>';
  }

  function scene(opts) {
    opts = opts || {};
    var tier = opts.tier || 1;
    if (tier >= 3) return hyper(opts);
    if (tier === 2) return grocery(opts);
    return kiosk(opts);
  }

  root.KOSHK_BRAND = { colors: C, logo: logo, icon: icon, person: person, scene: scene };
})(typeof globalThis !== "undefined" ? globalThis : this);
