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
