/* تحدي المعلومات — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then `name` / `short_name` in
   manifest.webmanifest and the <title> in index.html. */
window.TAHADDY = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFE0AE";
  var bg = "#0A0A0B";

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none" role="img" aria-label="تحدي المعلومات">' +
    '<defs>' +
    '<linearGradient id="tg" x1="40" y1="18" x2="200" y2="224" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#FFE0AE"/><stop offset=".55" stop-color="#E3A857"/><stop offset="1" stop-color="#A9711F"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect x="6" y="6" width="228" height="228" rx="56" fill="#0E0E10" stroke="url(#tg)" stroke-width="5"/>' +
    '<g transform="translate(240,0) scale(-1,1)">' +
    '<path d="M88 100c0-27 23-42 52-42 32 0 52 20 52 47 0 28-52 33-52 63" ' +
    'stroke="url(#tg)" stroke-width="21" stroke-linecap="round" fill="none"/>' +
    '</g>' +
    '<circle cx="120" cy="196" r="12" fill="#E3A857"/>' +
    '</svg>';

  return {
    name: { ar: "تحدي المعلومات", en: "TAHADDY" },
    sub: { ar: "أسئلة مصرية", en: "Egyptian quiz" },
    colors: { bg: bg, gold: gold, goldLight: goldLight },
    logo: logo
  };
})();
