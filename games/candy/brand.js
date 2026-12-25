/* SUGARFALL (حلاوة) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.HALWA = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFE0AE";
  var goldDark = "#A9711F";
  var bg = "#0A0A0B";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs><linearGradient id="tg" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE0AE"/><stop offset=".5" stop-color="#E3A857"/><stop offset="1" stop-color="#A9711F"/></linearGradient></defs><path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(10,10,11,.90)" stroke="url(#tg)" stroke-width="6.5" stroke-linejoin="round"/><polygon points="146,37 173,64 146,91 119,64" fill="#E3A857"/><polygon points="112,102 134,124 112,146 90,124" fill="none" stroke="#F4F1EA" stroke-width="7" stroke-linejoin="round"/><polygon points="86,163 103,180 86,197 69,180" fill="none" stroke="#F4F1EA" stroke-width="7" stroke-opacity=".55" stroke-linejoin="round"/></svg>';

  return {
    name: { ar: "حلاوة", en: "SUGARFALL" },
    sub: { ar: "لعبة الحلويات", en: "The sweets game" },
    desc: {
      ar: "حلاوة — لعبة مطابقة الحلويات: اسحب، طابق ٣ أو أكتر، واعمل قنابل ألوان. ١٥ مستوى.",
      en: "SUGARFALL — a match-3 sweets game: swipe, match 3 or more, and build colour bombs. 15 levels."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "سُكّرية", en: "SUKKARIYA" };
  B.sub = { ar: "مطابقة الحلويات", en: "Match the sweets" };
  B.desc = { ar: "SUKKARIYA — سُكّرية. مطابقة الحلويات. ٦٦ مستوى · ٦ أبواب", en: "SUKKARIYA — سُكّرية. مطابقة الحلويات. ٦٦ مستوى · ٦ أبواب" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#4E1236\" stroke=\"#FF5FA2\" stroke-width=\"2\"/><path d=\"M30 36 L14 50 L30 64 Z\" fill=\"#6BE7C4\"/><path d=\"M70 36 L86 50 L70 64 Z\" fill=\"#6BE7C4\"/><circle cx=\"50\" cy=\"50\" r=\"21\" fill=\"#FF5FA2\"/><path d=\"M38 40 A16 16 0 0 1 50 34\" fill=\"none\" stroke=\"#FFF3E6\" stroke-width=\"5\" stroke-linecap=\"round\" opacity=\".8\"/><circle cx=\"50\" cy=\"82\" r=\"3\" fill=\"#FFC24B\"/><circle cx=\"34\" cy=\"78\" r=\"2.4\" fill=\"#FFC24B\"/><circle cx=\"66\" cy=\"78\" r=\"2.4\" fill=\"#FFC24B\"/></svg>";
  B.studio = {"bg": "#2A0B1E", "bg2": "#4E1236", "ink": "#FFF3E6", "accent": "#FF5FA2", "accent2": "#FFC24B", "accent3": "#6BE7C4"};
})(window.HALWA);
