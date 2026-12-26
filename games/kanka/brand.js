/* الكنكة (ALKANKA) — brand source of truth: name, colours, logo. */
window.KANKA = (function () {
  var copper = "#C08A4E", copperLight = "#E6BC86", copperDark = "#7A5330";
  var sand = "#B9A489", ink = "#17110C";

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
      '<defs><linearGradient id="kk" x1="40" y1="30" x2="200" y2="210" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="#E6BC86"/><stop offset=".55" stop-color="#C08A4E"/><stop offset="1" stop-color="#7A5330"/></linearGradient></defs>' +
      '<rect x="6" y="6" width="228" height="228" rx="52" fill="rgba(23,17,12,.92)" stroke="url(#kk)" stroke-width="7"/>' +
      /* الكنكة */
      '<path d="M92 74h44l-6 46a16 16 0 0 1-32 0z" fill="url(#kk)" fill-opacity=".22" stroke="url(#kk)" stroke-width="7" stroke-linejoin="round"/>' +
      '<path d="M136 84c16 4 22 14 18 26" stroke="#E6BC86" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M86 78h56" stroke="#E6BC86" stroke-width="8" stroke-linecap="round"/>' +
      /* الفنجان */
      '<path d="M74 150h64v18a32 32 0 0 1-64 0z" fill="none" stroke="url(#kk)" stroke-width="7" stroke-linejoin="round"/>' +
      '<path d="M138 156c14 0 18 18 4 24" stroke="#E6BC86" stroke-width="7" stroke-linecap="round"/>' +
    '</svg>';

  return {
    name: { ar: "الكنكة", en: "ALKANKA" },
    sub: { ar: "حضّر · اقلب · اقرا", en: "Brew · Flip · Read" },
    desc: { ar: "الكنكة — حضّر القهوة على الرملة، اقلب الفنجان، واقرا الرموز للزبون. حكاية عن حاله، مش معرفة للغيب.", en: "ALKANKA — brew on the sand, flip the cup, and read the symbols for your guest." },
    colors: { ink: ink, copper: copper, copperLight: copperLight, copperDark: copperDark, sand: sand },
    logo: logo
  };
})();
