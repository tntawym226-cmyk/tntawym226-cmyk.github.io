/* مقاليع (MAKALEE) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then `name` / `short_name` in
   manifest.webmanifest. Nothing else hard-codes the name. */
window.MAKALEE = (function () {
  var gold = "#C4633A";
  var goldLight = "#E4B9A6";
  var goldDark = "#7A3D24";
  var bg = "#2B1B4D";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="mk" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#E4B9A6"/><stop offset=".5" stop-color="#C4633A"/><stop offset="1" stop-color="#7A3D24"/>' +
    '</linearGradient></defs>' +
    '<path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(43, 27, 77,.90)" stroke="url(#mk)" stroke-width="6.5" stroke-linejoin="round"/>' +
    '<path d="M120 198 V152" stroke="url(#mk)" stroke-width="12" stroke-linecap="round"/>' +
    '<path d="M120 156 L94 112 M120 156 L146 112" stroke="url(#mk)" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M94 112 Q120 98 146 112" stroke="#FFF0DC" stroke-width="6" stroke-linecap="round" fill="none" stroke-opacity=".85"/>' +
    '<circle cx="120" cy="86" r="15" fill="#FFF0DC"/>' +
    '<circle cx="114.5" cy="80.5" r="4.4" fill="#E4B9A6"/>' +
    '</svg>';

  return {
    name: { ar: "قُلّة", en: "QULLA" },
    sub: { ar: "لعبة القُلّة", en: "The slingshot game" },
    desc: {
      ar: "مقاليع — شد المقالاع وفلت: مسار حقيقي بجاذبية وارتداد، اكسر القُلَل على ضفة النيل. ٦٠ مرحلة، ٣ نجوم لكل مرحلة.",
      en: "MAKALEE — pull the sling, let go, and follow a real gravity arc to break the jars on the Nile bank. 60 levels, three stars each."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();
