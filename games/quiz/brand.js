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

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "فِطنة", en: "FETNA" };
  B.sub = { ar: "أسئلة مصرية كل يوم", en: "Egyptian questions, every day" };
  B.desc = { ar: "FETNA — فِطنة. أسئلة مصرية كل يوم. ٤٦٣ سؤال · ٨ أبواب", en: "FETNA — فِطنة. أسئلة مصرية كل يوم. ٤٦٣ سؤال · ٨ أبواب" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#1A2360\" stroke=\"#D9FF4B\" stroke-width=\"2\"/><path d=\"M16 54 Q50 24 84 54 Q50 84 16 54 Z\" fill=\"none\" stroke=\"#F4F2E9\" stroke-width=\"5.5\" stroke-linejoin=\"round\"/><circle cx=\"50\" cy=\"54\" r=\"13\" fill=\"#D9FF4B\"/><circle cx=\"50\" cy=\"54\" r=\"5\" fill=\"#0A0F2E\"/><circle cx=\"50\" cy=\"20\" r=\"4\" fill=\"#6C7BFF\"/><circle cx=\"34\" cy=\"86\" r=\"3.4\" fill=\"#6C7BFF\"/><circle cx=\"50\" cy=\"86\" r=\"3.4\" fill=\"#D9FF4B\"/><circle cx=\"66\" cy=\"86\" r=\"3.4\" fill=\"#FF6B9A\"/></svg>";
  B.studio = {"bg": "#0A0F2E", "bg2": "#1A2360", "ink": "#F4F2E9", "accent": "#D9FF4B", "accent2": "#6C7BFF", "accent3": "#FF6B9A"};
})(window.TAHADDY);
