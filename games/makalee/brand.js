/* مقاليع (MAKALEE) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then `name` / `short_name` in
   manifest.webmanifest. Nothing else hard-codes the name. */
window.MAKALEE = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFE0AE";
  var goldDark = "#A9711F";
  var bg = "#0A0A0B";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="mk" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#FFE0AE"/><stop offset=".5" stop-color="#E3A857"/><stop offset="1" stop-color="#A9711F"/>' +
    '</linearGradient></defs>' +
    '<path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(10,10,11,.90)" stroke="url(#mk)" stroke-width="6.5" stroke-linejoin="round"/>' +
    '<path d="M120 198 V152" stroke="url(#mk)" stroke-width="12" stroke-linecap="round"/>' +
    '<path d="M120 156 L94 112 M120 156 L146 112" stroke="url(#mk)" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M94 112 Q120 98 146 112" stroke="#F4F1EA" stroke-width="6" stroke-linecap="round" fill="none" stroke-opacity=".85"/>' +
    '<circle cx="120" cy="86" r="15" fill="#F4F1EA"/>' +
    '<circle cx="114.5" cy="80.5" r="4.4" fill="#FFE0AE"/>' +
    '</svg>';

  return {
    name: { ar: "مقاليع", en: "MAKALEE" },
    sub: { ar: "لعبة المقاليع", en: "The slingshot game" },
    desc: {
      ar: "مقاليع — شد المقالاع وفلت: مسار حقيقي بجاذبية وارتداد، اكسر القُلَل على ضفة النيل. ٤٥ مرحلة، ٣ نجوم لكل مرحلة.",
      en: "MAKALEE — pull the sling, let go, and follow a real gravity arc to break the jars on the Nile bank. 45 levels, three stars each."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "قُلّة", en: "QULLA" };
  B.sub = { ar: "تصويب المقالاع", en: "Slingshot" };
  B.desc = { ar: "QULLA — قُلّة. تصويب المقالاع. ٤٥ مرحلة · ٥ أبواب", en: "QULLA — قُلّة. تصويب المقالاع. ٤٥ مرحلة · ٥ أبواب" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#43296B\" stroke=\"#C4633A\" stroke-width=\"2\"/><path d=\"M42 24 h16 v10 c10 4 14 12 14 22 0 14-8 24-22 24s-22-10-22-24c0-10 4-18 14-22z\" fill=\"#C4633A\"/><path d=\"M36 62 h28\" stroke=\"#FFF0DC\" stroke-width=\"3.5\" opacity=\".55\"/><path d=\"M34 52 h32\" stroke=\"#FFF0DC\" stroke-width=\"3.5\" opacity=\".35\"/><circle cx=\"76\" cy=\"30\" r=\"8\" fill=\"none\" stroke=\"#FFC857\" stroke-width=\"3\"/><path d=\"M20 86 H80\" stroke=\"#7BD389\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg>";
  B.studio = {"bg": "#2B1B4D", "bg2": "#43296B", "ink": "#FFF0DC", "accent": "#C4633A", "accent2": "#FFC857", "accent3": "#7BD389"};
})(window.MAKALEE);
