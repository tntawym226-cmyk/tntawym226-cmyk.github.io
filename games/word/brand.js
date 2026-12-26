/* كلمة اليوم — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then `name` / `short_name` in
   manifest.webmanifest and the <title> in index.html. */
window.KALIMA = (function () {
  var gold = "#B3402A";
  var goldLight = "#DDA99F";
  var bg = "#F5EFE0";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="kg" x1="30" y1="20" x2="210" y2="220" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#DDA99F"/><stop offset=".55" stop-color="#B3402A"/>' +
    '<stop offset="1" stop-color="#6F281A"/></linearGradient></defs>' +
    '<rect x="6" y="6" width="228" height="228" rx="54" fill="rgba(245, 239, 224,.92)" stroke="url(#kg)" stroke-width="6"/>' +
    '<rect x="24" y="100" width="34" height="34" rx="9" fill="#B3402A"/>' +
    '<rect x="66" y="100" width="34" height="34" rx="9" fill="#8C6A32"/>' +
    '<rect x="108" y="100" width="34" height="34" rx="9" fill="none" stroke="#14110E" stroke-width="4.5"/>' +
    '<rect x="150" y="100" width="34" height="34" rx="9" fill="#B3402A"/>' +
    '<rect x="192" y="100" width="34" height="34" rx="9" fill="none" stroke="#14110E" stroke-width="4.5" stroke-opacity=".6"/>' +
    '</svg>';

  return {
    name: { ar: "مِداد", en: "MIDAD" },
    sub: { ar: "لعبة الكلمة", en: "Word of the day" },
    colors: { bg: bg, gold: gold, goldLight: goldLight },
    logo: logo
  };
})();
