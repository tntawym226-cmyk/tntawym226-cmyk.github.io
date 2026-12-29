/* فَكّة (FAKKA) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.FAKKA = (function () {
  var copper = "#C98A4B";
  var copperLight = "#E7B87C";
  var copperDark = "#8A5A2B";
  var green = "#1F6B4E";
  var greenLight = "#3E9E74";
  var bg = "#0B1A15";

  /* الدرج مفتوح، وفوقه تلات قطع فكة. الرسم نفسه هو الهوية: نحاس على أخضر غامق. */
  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
      '<defs>' +
        '<linearGradient id="fk" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0" stop-color="#E7B87C"/><stop offset=".55" stop-color="#C98A4B"/><stop offset="1" stop-color="#8A5A2B"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="6" y="6" width="228" height="228" rx="52" fill="rgba(11,26,21,.92)" stroke="url(#fk)" stroke-width="7"/>' +
      /* القطع */
      '<circle cx="80" cy="82" r="18" fill="none" stroke="url(#fk)" stroke-width="8"/>' +
      '<circle cx="120" cy="66" r="18" fill="none" stroke="#E7B87C" stroke-width="8"/>' +
      '<circle cx="160" cy="82" r="18" fill="none" stroke="url(#fk)" stroke-width="8"/>' +
      /* الدرج */
      '<path d="M42 138h156v46a12 12 0 0 1-12 12H54a12 12 0 0 1-12-12z" fill="url(#fk)" fill-opacity=".18" stroke="url(#fk)" stroke-width="8" stroke-linejoin="round"/>' +
      '<path d="M96 158h48" stroke="#E7B87C" stroke-width="10" stroke-linecap="round"/>' +
    '</svg>';

  return {
    name: { ar: "فَكّة", en: "FAKKA" },
    sub: { ar: "درج الكشك", en: "The kiosk drawer" },
    desc: {
      ar: "فَكّة — إنت على درج الكشك: رجّع الباقي من الفكة اللي في الدرج، والفكة بتخلص. ١٠ شيفتات في كل مكان، وخمسة أماكن.",
      en: "FAKKA — you are on the kiosk drawer: hand back change from the coins you have, and the coins run out. 10 shifts at each of five places."
    },
    colors: {
      bg: bg, copper: copper, copperLight: copperLight, copperDark: copperDark,
      green: green, greenLight: greenLight
    },
    logo: logo
  };
})();
