/* SUGARFALL (حلاوة) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.HALWA = (function () {
  var gold = "#FF5FA2";
  var goldLight = "#FFB7D5";
  var goldDark = "#9E3B64";
  var bg = "#2A0B1E";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs><linearGradient id="tg" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFB7D5"/><stop offset=".5" stop-color="#FF5FA2"/><stop offset="1" stop-color="#9E3B64"/></linearGradient></defs><path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(42, 11, 30,.90)" stroke="url(#tg)" stroke-width="6.5" stroke-linejoin="round"/><polygon points="146,37 173,64 146,91 119,64" fill="#FF5FA2"/><polygon points="112,102 134,124 112,146 90,124" fill="none" stroke="#FFF3E6" stroke-width="7" stroke-linejoin="round"/><polygon points="86,163 103,180 86,197 69,180" fill="none" stroke="#FFF3E6" stroke-width="7" stroke-opacity=".55" stroke-linejoin="round"/></svg>';

  return {
    name: { ar: "سُكّرية", en: "SUKKARIYA" },
    sub: { ar: "لعبة الحلويات", en: "The sweets game" },
    desc: {
      ar: "حلاوة — لعبة مطابقة الحلويات: اسحب، طابق ٣ أو أكتر، واعمل قنابل ألوان. ١٥ مستوى.",
      en: "SUGARFALL — a match-3 sweets game: swipe, match 3 or more, and build colour bombs. 15 levels."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();
