/* HALWA — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.HALWA = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFE0AE";
  var goldDark = "#A9711F";
  var bg = "#0A0A0B";

  var logo = [
    '<svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">',
    '<defs><linearGradient id="hlwG" x1="34" y1="30" x2="206" y2="212" gradientUnits="userSpaceOnUse">',
    '<stop offset="0" stop-color="' + goldLight + '"/><stop offset=".45" stop-color="' + gold + '"/><stop offset="1" stop-color="' + goldDark + '"/>',
    '</linearGradient></defs>',
    '<circle cx="120" cy="120" r="104" stroke="url(#hlwG)" stroke-width="3"/>',
    '<rect x="52" y="52" width="136" height="136" transform="rotate(45 120 120)" stroke="url(#hlwG)" stroke-width="1.4" opacity=".5"/>',
    '<path d="M76 120 L52 101 L52 139 Z" fill="url(#hlwG)"/>',
    '<path d="M164 120 L188 101 L188 139 Z" fill="url(#hlwG)"/>',
    '<circle cx="120" cy="120" r="46" fill="url(#hlwG)"/>',
    '<ellipse cx="106" cy="103" rx="16" ry="8.5" fill="#fff" opacity=".45" transform="rotate(-24 106 103)"/>',
    '<path d="M120 88 L124 116 L152 120 L124 124 L120 152 L116 124 L88 120 L116 116 Z" fill="' + bg + '" opacity=".3"/>',
    '</svg>'
  ].join("");

  return {
    name: { ar: "حلاوة", en: "HALWA" },
    sub: { ar: "لعبة الحلويات", en: "The sweets game" },
    desc: {
      ar: "حلاوة — لعبة مطابقة الحلويات: اسحب، طابق ٣ أو أكتر، واعمل قنابل ألوان. ١٥ مستوى.",
      en: "HALWA — a match-3 sweets game: swipe, match 3 or more, and build colour bombs. 15 levels."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();
