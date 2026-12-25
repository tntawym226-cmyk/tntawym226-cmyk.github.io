/* مزرعة (MAZRAA) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then `name` / `short_name` in
   manifest.webmanifest. Nothing else hard-codes the name. */
window.MAZRAA = (function () {
  var clay = "#B4552D";
  var clayLight = "#E07A45";
  var clayDark = "#7A331A";
  var soil = "#3A2417";
  var cream = "#F7EEDC";
  var olive = "#6E8038";
  var wheat = "#E0B24A";
  var sky = "#CBE3E2";

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs>' +
    '<linearGradient id="mzSoil" x1="40" y1="150" x2="200" y2="220" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#6B4028"/><stop offset="1" stop-color="#3A2417"/>' +
    '</linearGradient>' +
    '<linearGradient id="mzLeaf" x1="96" y1="40" x2="150" y2="150" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#93A845"/><stop offset="1" stop-color="#5A6C2A"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect x="8" y="8" width="224" height="224" rx="52" fill="#F7EEDC"/>' +
    '<circle cx="168" cy="66" r="26" fill="#E0B24A"/>' +
    '<path d="M40 168 Q120 138 200 168 V196 Q120 172 40 196 Z" fill="url(#mzSoil)"/>' +
    '<path d="M52 186 Q120 162 188 186" stroke="#2A1A10" stroke-width="5" stroke-linecap="round" stroke-opacity=".55" fill="none"/>' +
    '<path d="M120 168 V96" stroke="#5A6C2A" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M120 128 Q88 126 78 96 Q110 90 120 118 Z" fill="url(#mzLeaf)"/>' +
    '<path d="M120 112 Q152 108 162 78 Q130 74 120 102 Z" fill="url(#mzLeaf)"/>' +
    '<path d="M120 96 Q112 68 126 48" stroke="#6E8038" stroke-width="8" stroke-linecap="round"/>' +
    '<circle cx="128" cy="44" r="9" fill="#C6402F"/>' +
    '</svg>';

  return {
    name: { ar: "مزرعة", en: "MAZRAA" },
    sub: { ar: "أرض وحصاد", en: "Field & harvest" },
    desc: {
      ar: "مزرعة — ازرع واسقي واحصد: محاصيل بأوقات وأسعار مختلفة، مواسم بتتغير، آفات وعطش لو سبتهم، و٢٠ مرحلة بأهداف بتتغير.",
      en: "MAZRAA — plant, water, harvest: crops with their own times and prices, changing seasons, pests and drought if you look away, and 20 levels with goals that keep changing."
    },
    colors: {
      clay: clay, clayLight: clayLight, clayDark: clayDark, soil: soil,
      cream: cream, olive: olive, wheat: wheat, sky: sky
    },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "غِيط", en: "GHEIT" };
  B.sub = { ar: "زرع وحصاد ومواسم", en: "Sow, harvest, seasons" };
  B.desc = { ar: "GHEIT — غِيط. زرع وحصاد ومواسم. مواسم متتابعة", en: "GHEIT — غِيط. زرع وحصاد ومواسم. مواسم متتابعة" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#26451B\" stroke=\"#E8C468\" stroke-width=\"2\"/><circle cx=\"50\" cy=\"30\" r=\"10\" fill=\"#E8C468\"/><path d=\"M50 44 V88\" stroke=\"#7FB069\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M50 56 C40 52 34 44 34 36 M50 56 C60 52 66 44 66 36 M50 68 C40 64 34 56 34 48 M50 68 C60 64 66 56 66 48 M50 80 C40 76 34 68 34 60 M50 80 C60 76 66 68 66 60\" fill=\"none\" stroke=\"#E8C468\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><path d=\"M18 90 H82\" stroke=\"#7FB069\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".5\"/></svg>";
  B.studio = {"bg": "#14260F", "bg2": "#26451B", "ink": "#F7F3E3", "accent": "#E8C468", "accent2": "#7FB069", "accent3": "#A9713F"};
})(window.MAZRAA);
