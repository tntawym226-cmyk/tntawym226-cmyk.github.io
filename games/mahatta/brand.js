/* محطة (MAHATTA) — brand source of truth: name, colours, logo. */
window.MAHATTA = (function () {
  var teal = "#1F7A6B", tealLight = "#39A98F", tealDeep = "#0E3A36";
  var navy = "#0E2428", paper = "#EFE3CE", terra = "#C4703F";

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
      '<defs><linearGradient id="mhg" x1="40" y1="30" x2="200" y2="212" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="#4FC0A4"/><stop offset=".55" stop-color="#1F7A6B"/><stop offset="1" stop-color="#0E3A36"/></linearGradient></defs>' +
      '<rect x="6" y="6" width="228" height="228" rx="52" fill="#0E2428" stroke="url(#mhg)" stroke-width="7"/>' +
      '<path d="M64 174V104l56-36 56 36v70" stroke="url(#mhg)" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="M64 174h112" stroke="url(#mhg)" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M104 174v-42h32v42" stroke="#4FC0A4" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="120" cy="110" r="9" fill="#C4703F"/>' +
    '</svg>';

  return {
    name: { ar: "محطة", en: "MAHATTA" },
    sub: { ar: "ارسم · وصّل · عدّي", en: "Draw · Connect · Move" },
    desc: {
      ar: "محطة — ارسم خطوط المترو بإيدك، وصّل الركاب لمحطاتهم، وخلّي المحطة ماشية. ٥٠ وردية في خمسة خطوط.",
      en: "MAHATTA — draw metro lines with your finger, get passengers to their stations, keep the city moving."
    },
    colors: { navy: navy, teal: teal, tealLight: tealLight, tealDeep: tealDeep, paper: paper, terra: terra },
    logo: logo
  };
})();
