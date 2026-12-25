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

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "نَرد", en: "NARD" };
  B.sub = { ar: "دومينو وطاولة", en: "Dominoes and backgammon" };
  B.desc = { ar: "NARD — نَرد. دومينو وطاولة. لعبتين · ٣ مستويات", en: "NARD — نَرد. دومينو وطاولة. لعبتين · ٣ مستويات" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#26224E\" stroke=\"#5FD3B4\" stroke-width=\"2\"/><rect x=\"20\" y=\"34\" width=\"34\" height=\"34\" rx=\"8\" fill=\"#F4EAD8\" transform=\"rotate(-10 37 51)\"/><rect x=\"48\" y=\"42\" width=\"34\" height=\"34\" rx=\"8\" fill=\"#5FD3B4\" transform=\"rotate(12 65 59)\"/><circle cx=\"31\" cy=\"46\" r=\"3.4\" fill=\"#14122B\"/><circle cx=\"43\" cy=\"58\" r=\"3.4\" fill=\"#14122B\"/><circle cx=\"31\" cy=\"58\" r=\"3.4\" fill=\"#14122B\"/><circle cx=\"43\" cy=\"46\" r=\"3.4\" fill=\"#14122B\"/><circle cx=\"60\" cy=\"54\" r=\"3.4\" fill=\"#14122B\"/><circle cx=\"72\" cy=\"66\" r=\"3.4\" fill=\"#14122B\"/><circle cx=\"66\" cy=\"60\" r=\"3.4\" fill=\"#14122B\"/><path d=\"M16 88 H84\" stroke=\"#F0605F\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".5\"/></svg>";
  B.studio = {"bg": "#14122B", "bg2": "#26224E", "ink": "#F4EAD8", "accent": "#5FD3B4", "accent2": "#F0605F", "accent3": "#F2B33D"};
})(window.TAULA_BRAND);
