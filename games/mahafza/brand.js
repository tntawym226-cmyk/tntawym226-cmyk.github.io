/* محافظة (MAHAFZA) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name` fields in
   manifest.webmanifest and the <title> of index.html. */
window.MAHAFZA = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFD9A0";
  var goldDark = "#A9711F";
  var bg = "#0B1016";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">'
    + '<defs><linearGradient id="mg" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse">'
    + '<stop offset="0" stop-color="#FFD9A0"/><stop offset=".55" stop-color="#E3A857"/><stop offset="1" stop-color="#A9711F"/>'
    + '</linearGradient></defs>'
    + '<path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(11,16,22,.94)" stroke="url(#mg)" stroke-width="6.5" stroke-linejoin="round"/>'
    + '<path d="M62 176 V120 h26 v56" fill="none" stroke="#F4E7D3" stroke-width="7" stroke-linejoin="round"/>'
    + '<path d="M104 176 V86 h34 v90" fill="none" stroke="url(#mg)" stroke-width="7" stroke-linejoin="round"/>'
    + '<path d="M154 176 V136 h26 v40" fill="none" stroke="#F4E7D3" stroke-width="7" stroke-linejoin="round"/>'
    + '<path d="M52 186 h136" stroke="#E3A857" stroke-width="6" stroke-linecap="round"/>'
    + '<circle cx="121" cy="66" r="7" fill="#FFD9A0"/>'
    + '</svg>';

  return {
    name: { ar: "محافظة", en: "MAHAFZA" },
    sub: { ar: "ابني محافظتك", en: "Build your city" },
    desc: {
      ar: "محافظة — تبني مدينة مصرية من أرض فاضية: طرق وعمارات وكهربا ومية وصحة وتعليم، سكان ورضا وضرايب. ٦٠ مرحلة في ست أبواب.",
      en: "MAHAFZA — build an Egyptian city from empty land: roads, blocks, power, water, health and schools, people and taxes. 60 levels in six chapters."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();
