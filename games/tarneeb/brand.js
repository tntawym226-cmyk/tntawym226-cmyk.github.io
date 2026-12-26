/* طرنيب (TARNEEB) — brand: name, colours, logo. One place to rename. */
window.TARNEEB = (function () {
  var felt = "#10231A";
  var feltDeep = "#10231A";
  var brass = "#A8B54A";
  var brassLight = "#D8DEAE";
  var brassDark = "#68702E";
  var ivory = "#F6F1E4";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="tb" x1="40" y1="30" x2="200" y2="212" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#D8DEAE"/><stop offset=".55" stop-color="#A8B54A"/><stop offset="1" stop-color="#68702E"/>' +
    '</linearGradient></defs>' +
    '<rect x="6" y="6" width="228" height="228" rx="46" fill="#10231A" stroke="url(#tb)" stroke-width="6"/>' +
    '<rect x="30" y="52" width="104" height="140" rx="12" transform="rotate(-11 82 122)" fill="#F6F1E4" stroke="#68702E" stroke-width="3"/>' +
    '<rect x="106" y="48" width="104" height="140" rx="12" transform="rotate(9 158 118)" fill="#F6F1E4" stroke="#68702E" stroke-width="3"/>' +
    '<path d="M158 92c-9-9-24-6-24 6 0 11 13 17 24 27 11-10 24-16 24-27 0-12-15-15-24-6z" fill="#B3242B"/>' +
    '<path d="M82 104c-7-7-18-4-18 5 0 8 10 13 18 20 8-7 18-12 18-20 0-9-11-12-18-5z" fill="#10231A" opacity=".8"/>' +
    '</svg>';

  return {
    name: { ar: "سَهرة", en: "SAHRA" },
    sub: { ar: "أربعة على الطاولة", en: "Four at the table" },
    desc: {
      ar: "طرنيب — أربعة لاعبين، شريكك قدامك، ومزايدة على اللمّات. اختار الطرنيب والعب صح، أول فريق يوصل الهدف يكسب.",
      en: "TARNEEB — four players, your partner across the table, a bid on tricks. Name the trump, play it right, first team to the target wins."
    },
    colors: { felt: felt, feltDeep: feltDeep, brass: brass, brassLight: brassLight, brassDark: brassDark, ivory: ivory },
    logo: logo
  };
})();
