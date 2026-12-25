/* كلمة اليوم — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then `name` / `short_name` in
   manifest.webmanifest and the <title> in index.html. */
window.KALIMA = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFE0AE";
  var bg = "#0A0A0B";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="kg" x1="30" y1="20" x2="210" y2="220" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#FFE0AE"/><stop offset=".55" stop-color="#E3A857"/>' +
    '<stop offset="1" stop-color="#A9711F"/></linearGradient></defs>' +
    '<rect x="6" y="6" width="228" height="228" rx="54" fill="rgba(10,10,11,.92)" stroke="url(#kg)" stroke-width="6"/>' +
    '<rect x="24" y="100" width="34" height="34" rx="9" fill="#E3A857"/>' +
    '<rect x="66" y="100" width="34" height="34" rx="9" fill="#8C6A32"/>' +
    '<rect x="108" y="100" width="34" height="34" rx="9" fill="none" stroke="#F4F1EA" stroke-width="4.5"/>' +
    '<rect x="150" y="100" width="34" height="34" rx="9" fill="#E3A857"/>' +
    '<rect x="192" y="100" width="34" height="34" rx="9" fill="none" stroke="#F4F1EA" stroke-width="4.5" stroke-opacity=".6"/>' +
    '</svg>';

  return {
    name: { ar: "كلمة اليوم", en: "KALIMA" },
    sub: { ar: "لعبة الكلمة", en: "Word of the day" },
    colors: { bg: bg, gold: gold, goldLight: goldLight },
    logo: logo
  };
})();
