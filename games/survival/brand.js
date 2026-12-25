/* صمود (SUMUD) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.SUMUD = (function () {
  var mint = "#35E0B0";
  var lime = "#C8FF4D";
  var ink = "#F4FBFF";
  var bg = "#070D19";

  /* a hex plate holding one standing figure and one ring: hold the circle alone */
  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="sg" x1="40" y1="26" x2="200" y2="214" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#EAFFFA"/><stop offset=".48" stop-color="#35E0B0"/><stop offset="1" stop-color="#127F66"/></linearGradient></defs>' +
    '<path d="M120 6 214 60v120L120 234 26 180V60Z" fill="rgba(7,13,25,.92)" stroke="url(#sg)" stroke-width="6.5" stroke-linejoin="round"/>' +
    '<circle cx="120" cy="120" r="54" fill="none" stroke="#C8FF4D" stroke-width="3" stroke-dasharray="9 13" opacity=".8"/>' +
    '<circle cx="120" cy="120" r="40" fill="none" stroke="url(#sg)" stroke-width="5" opacity=".55"/>' +
    '<path d="M120 88a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z" fill="#F4FBFF"/>' +
    '<path d="M108 116h24l-3 34h-5l-4-22-4 22h-5Z" fill="#35E0B0"/>' +
    '<path d="M96 154h48" stroke="#C8FF4D" stroke-width="5" stroke-linecap="round"/>' +
    '</svg>';

  return {
    name: { ar: "صمود", en: "SUMUD" },
    sub: { ar: "آخر واحد واقف", en: "Arena survival" },
    desc: {
      ar: "صمود — لعبة بقاء في ساحة: ١٤ موجة وخمس أنواع وحوش، أربع أسلحة، وترقية بين كل موجة بتغيّر طريقة لعبك.",
      en: "SUMUD — an arena survival game: 12 waves, five enemy kinds, four weapons, and one upgrade between waves that changes how you play."
    },
    colors: { bg: bg, mint: mint, lime: lime, ink: ink },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "سَاحة", en: "SAHA" };
  B.sub = { ar: "آخر واحد واقف", en: "Last one standing" };
  B.desc = { ar: "SAHA — سَاحة. آخر واحد واقف. ٢١ موجة · ٧ مراحل", en: "SAHA — سَاحة. آخر واحد واقف. ٢١ موجة · ٧ مراحل" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#0D1A2B\" stroke=\"#C8FF4D\" stroke-width=\"2\"/><ellipse cx=\"50\" cy=\"62\" rx=\"32\" ry=\"14\" fill=\"none\" stroke=\"#35E0B0\" stroke-width=\"3.5\"/><path d=\"M50 28 L64 44 L58 70 H42 L36 44 Z\" fill=\"#C8FF4D\"/><path d=\"M50 28 V70\" stroke=\"#050A12\" stroke-width=\"2.5\" opacity=\".5\"/><path d=\"M20 34 L26 40 M80 34 L74 40 M50 16 V22\" stroke=\"#FF5D5D\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><circle cx=\"18\" cy=\"66\" r=\"3.4\" fill=\"#FF5D5D\"/><circle cx=\"82\" cy=\"66\" r=\"3.4\" fill=\"#FF5D5D\"/></svg>";
  B.studio = {"bg": "#050A12", "bg2": "#0D1A2B", "ink": "#EAFFFA", "accent": "#C8FF4D", "accent2": "#35E0B0", "accent3": "#FF5D5D"};
})(window.SUMUD);
