/* طاولة (TAULA) — brand: name, colours, logo. One place to rename. */
window.TAULA_BRAND = (function () {
  var night = "#14122B";
  var night2 = "#1E1B3E";
  var night3 = "#2A2555";
  var ivory = "#F4EAD8";
  var mint = "#5FD3B4";
  var coral = "#F0605F";
  var saffron = "#F2B33D";

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<rect x="6" y="6" width="228" height="228" rx="54" fill="#14122B" stroke="#5FD3B4" stroke-opacity=".55" stroke-width="4"/>' +
    '<rect x="42" y="34" width="72" height="172" rx="14" fill="#F4EAD8"/>' +
    '<path d="M42 120h72" stroke="#14122B" stroke-opacity=".28" stroke-width="4"/>' +
    '<g fill="#F0605F"><circle cx="64" cy="62" r="8"/><circle cx="92" cy="62" r="8"/><circle cx="78" cy="90" r="8"/></g>' +
    '<g fill="#14122B"><circle cx="64" cy="150" r="8"/><circle cx="92" cy="150" r="8"/><circle cx="64" cy="178" r="8"/><circle cx="92" cy="178" r="8"/></g>' +
    '<path d="M132 206h84L174 62z" fill="#5FD3B4" fill-opacity=".22"/>' +
    '<circle cx="174" cy="128" r="24" fill="#5FD3B4"/>' +
    '<circle cx="174" cy="128" r="24" stroke="#14122B" stroke-opacity=".22" stroke-width="4"/>' +
    '<circle cx="174" cy="176" r="24" fill="#F2B33D"/>' +
    '<circle cx="174" cy="176" r="24" stroke="#14122B" stroke-opacity=".22" stroke-width="4"/>' +
    '</svg>';

  return {
    name: { ar: "طاولة", en: "TAULA" },
    sub: { ar: "دومينو وزهر", en: "Dominoes & backgammon" },
    desc: {
      ar: "طاولة — دومينو بقواعد مصرية وطاولة زهر كاملة، الاتنين ضد الكمبيوتر على نفس الصفحة. كل لعبة ليها سجلها ولعبتها المحفوظة لوحدها.",
      en: "TAULA — Egyptian dominoes and full backgammon, both against the computer on one page. Each game keeps its own record and its own saved position."
    },
    colors: { night: night, night2: night2, night3: night3, ivory: ivory, mint: mint, coral: coral, saffron: saffron },
    logo: logo
  };
})();
