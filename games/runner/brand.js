/* عدّاء (RUNNER) — هوية اللعبة: الاسم، الألوان، اللوجو. أي تغيير في الاسم بيتغير هنا وبس. */
window.RUNNER = (function () {
  var coral = "#FF6B4A";
  var coralLight = "#FFB27A";
  var teal = "#12C4B4";
  var ink = "#171227";

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="rg" x1="30" y1="20" x2="212" y2="222" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#FFD9A8"/><stop offset=".45" stop-color="#FF8A5B"/><stop offset="1" stop-color="#FF5A3C"/>' +
    '</linearGradient></defs>' +
    '<circle cx="120" cy="120" r="112" fill="#171227"/>' +
    '<circle cx="120" cy="120" r="112" fill="none" stroke="url(#rg)" stroke-width="7"/>' +
    '<circle cx="140" cy="78" r="26" fill="url(#rg)" opacity=".9"/>' +
    '<path d="M28 176h184" stroke="#12C4B4" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M44 168l26-16M64 172l34-20M92 174l30-18" stroke="#FF6B4A" stroke-width="6" stroke-linecap="round" opacity=".55"/>' +
    '<circle cx="112" cy="92" r="15" fill="#FFEFD6"/>' +
    '<path d="M96 138c0-16 7-26 18-26s18 9 18 24l-2 20h-30z" fill="#12C4B4"/>' +
    '<path d="M108 158l-6 20M126 156l10 22" stroke="#FFEFD6" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M100 122l-18 6" stroke="#FFEFD6" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M128 118c14-6 24-2 30 8" stroke="#FF6B4A" stroke-width="7" stroke-linecap="round"/>' +
    '</svg>';

  return {
    name: { ar: "عدّاء", en: "RUNNER" },
    sub: { ar: "جري في المدينة", en: "Street runner" },
    desc: {
      ar: "عدّاء — ١٨ مرحلة جري بإيد واحدة: دوس عشان تنط، اسحب لتحت عشان تتزحلق. شوارع وأسطح وصحرا وليل، والسرعة بتزيد مرحلة ورا مرحلة.",
      en: "RUNNER — 18 hand-built running levels, one thumb: tap to jump, swipe down to slide. Streets, rooftops, desert and night, faster every level."
    },
    colors: { ink: ink, coral: coral, coralLight: coralLight, teal: teal },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "فِرار", en: "FIRAR" };
  B.sub = { ar: "جري في شوارع المدينة", en: "Run the city" };
  B.desc = { ar: "FIRAR — فِرار. جري في شوارع المدينة. ٤٢ مرحلة · ٦ عوالم", en: "FIRAR — فِرار. جري في شوارع المدينة. ٤٢ مرحلة · ٦ عوالم" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#2C1F4A\" stroke=\"#FF6B4A\" stroke-width=\"2\"/><circle cx=\"58\" cy=\"26\" r=\"8\" fill=\"#FFEFD6\"/><path d=\"M58 36 L46 54 L58 64 L54 82\" fill=\"none\" stroke=\"#FF6B4A\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M50 44 L34 52 M56 56 L74 60\" fill=\"none\" stroke=\"#FFEFD6\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M62 70 L76 82\" fill=\"none\" stroke=\"#FFEFD6\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M20 34 H30 M16 46 H26\" stroke=\"#12C4B4\" stroke-width=\"3.5\" stroke-linecap=\"round\"/></svg>";
  B.studio = {"bg": "#171227", "bg2": "#2C1F4A", "ink": "#FFEFD6", "accent": "#FF6B4A", "accent2": "#12C4B4", "accent3": "#FFD9A8"};
})(window.RUNNER);
