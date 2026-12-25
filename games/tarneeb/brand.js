/* طرنيب (TARNEEB) — brand: name, colours, logo. One place to rename. */
window.TARNEEB = (function () {
  var felt = "#0B3B33";
  var feltDeep = "#06231E";
  var brass = "#C9A227";
  var brassLight = "#F2DA9B";
  var brassDark = "#8A6B14";
  var ivory = "#F6F1E4";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="tb" x1="40" y1="30" x2="200" y2="212" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#F2DA9B"/><stop offset=".55" stop-color="#C9A227"/><stop offset="1" stop-color="#8A6B14"/>' +
    '</linearGradient></defs>' +
    '<rect x="6" y="6" width="228" height="228" rx="46" fill="#06231E" stroke="url(#tb)" stroke-width="6"/>' +
    '<rect x="30" y="52" width="104" height="140" rx="12" transform="rotate(-11 82 122)" fill="#F6F1E4" stroke="#8A6B14" stroke-width="3"/>' +
    '<rect x="106" y="48" width="104" height="140" rx="12" transform="rotate(9 158 118)" fill="#F6F1E4" stroke="#8A6B14" stroke-width="3"/>' +
    '<path d="M158 92c-9-9-24-6-24 6 0 11 13 17 24 27 11-10 24-16 24-27 0-12-15-15-24-6z" fill="#B3242B"/>' +
    '<path d="M82 104c-7-7-18-4-18 5 0 8 10 13 18 20 8-7 18-12 18-20 0-9-11-12-18-5z" fill="#0B3B33" opacity=".8"/>' +
    '</svg>';

  return {
    name: { ar: "طرنيب", en: "TARNEEB" },
    sub: { ar: "أربعة على الطاولة", en: "Four at the table" },
    desc: {
      ar: "طرنيب — أربعة لاعبين، شريكك قدامك، ومزايدة على اللمّات. اختار الطرنيب والعب صح، أول فريق يوصل الهدف يكسب.",
      en: "TARNEEB — four players, your partner across the table, a bid on tricks. Name the trump, play it right, first team to the target wins."
    },
    colors: { felt: felt, feltDeep: feltDeep, brass: brass, brassLight: brassLight, brassDark: brassDark, ivory: ivory },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "سَهرة", en: "SAHRA" };
  B.sub = { ar: "طرنيب بالفرق", en: "Partnership tarneeb" };
  B.desc = { ar: "SAHRA — سَهرة. طرنيب بالفرق. ١٠ ماتشات · ٤ مستويات", en: "SAHRA — سَهرة. طرنيب بالفرق. ١٠ ماتشات · ٤ مستويات" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#0E4B40\" stroke=\"#C9A227\" stroke-width=\"2\"/><rect x=\"26\" y=\"26\" width=\"34\" height=\"48\" rx=\"5\" fill=\"#F6F1E4\" transform=\"rotate(-14 43 50)\"/><rect x=\"40\" y=\"24\" width=\"34\" height=\"48\" rx=\"5\" fill=\"#C9A227\" transform=\"rotate(2 57 48)\"/><rect x=\"54\" y=\"26\" width=\"34\" height=\"48\" rx=\"5\" fill=\"#E36A4B\" transform=\"rotate(16 71 50)\"/><path d=\"M71 46 L78 53 L71 60 L64 53 Z\" fill=\"#08322B\"/><path d=\"M26 84 H74\" stroke=\"#7FD1B9\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".6\"/></svg>";
  B.studio = {"bg": "#08322B", "bg2": "#0E4B40", "ink": "#F6F1E4", "accent": "#C9A227", "accent2": "#E36A4B", "accent3": "#7FD1B9"};
})(window.TARNEEB);
