/* شطرنج (CHESS) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.BRAND = (function () {
  var bg = "#0B1017";
  var ink = "#EEF3F8";
  var accent = "#7E9BFF";
  var accentLight = "#C6D3FF";
  var accentDark = "#3E55A8";
  var jade = "#58E0BE";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="cg" x1="40" y1="28" x2="200" y2="212" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="' + accentLight + '"/><stop offset=".55" stop-color="' + accent + '"/><stop offset="1" stop-color="' + accentDark + '"/></linearGradient></defs>' +
    '<path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(11,16,23,.92)" stroke="url(#cg)" stroke-width="6.5" stroke-linejoin="round"/>' +
    '<path d="M60 176 h120" stroke="url(#cg)" stroke-width="6" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M96 176 v-16 c0-24 7-42 25-55 9-7 14-15 14-22 0-4-3-6-6-6-4 0-8 3-11 7l-5 6-5-18c-2-8-9-11-16-9l-14 6 4 19-17 15c-13 12-19 28-19 43 v30 z" fill="url(#cg)"/>' +
    '<circle cx="147" cy="66" r="4.5" fill="' + jade + '"/>' +
    '</svg>';

  return {
    name: { ar: "شطرنج", en: "CHESS" },
    sub: { ar: "لعبة الملوك", en: "The royal game" },
    desc: {
      ar: "شطرنج كامل القواعد ضد الكمبيوتر: تبييت، أخذ بالتجاوز، ترقية، كش مات، وتعادل. خمس مستويات من المبتدئ للقوي.",
      en: "Full-rules chess against the computer: castling, en passant, promotion, checkmate and draws. Five levels from beginner to strong."
    },
    colors: { bg: bg, ink: ink, accent: accent, accentLight: accentLight, accentDark: accentDark, jade: jade },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "تاج", en: "TAJ" };
  B.sub = { ar: "شطرنج الملوك", en: "The royal game" };
  B.desc = { ar: "TAJ — تاج. شطرنج الملوك. شطرنج كامل · ٤ مستويات", en: "TAJ — تاج. شطرنج الملوك. شطرنج كامل · ٤ مستويات" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#18223F\" stroke=\"#D8B25A\" stroke-width=\"2\"/><path d=\"M24 66 L20 34 L38 48 L50 26 L62 48 L80 34 L76 66 Z\" fill=\"#D8B25A\"/><rect x=\"24\" y=\"70\" width=\"52\" height=\"10\" rx=\"4\" fill=\"#8FA6D9\"/><circle cx=\"50\" cy=\"42\" r=\"3.4\" fill=\"#B4485E\"/><circle cx=\"34\" cy=\"40\" r=\"2.6\" fill=\"#B4485E\"/><circle cx=\"66\" cy=\"40\" r=\"2.6\" fill=\"#B4485E\"/></svg>";
  B.studio = {"bg": "#0A0F1E", "bg2": "#18223F", "ink": "#F2EFE6", "accent": "#D8B25A", "accent2": "#8FA6D9", "accent3": "#B4485E"};
})(window.BRAND);
