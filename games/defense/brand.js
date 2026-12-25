/* برج الدفاع (NILE DEFENSE) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.DEFENSE = (function () {
  var gold = "#E3A857";
  var goldLight = "#FFE0AE";
  var goldDark = "#A9711F";
  var bg = "#0A0A0B";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs><linearGradient id="dg" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE0AE"/><stop offset=".5" stop-color="#E3A857"/><stop offset="1" stop-color="#A9711F"/></linearGradient></defs><path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(10,10,11,.90)" stroke="url(#dg)" stroke-width="6.5" stroke-linejoin="round"/><path d="M52 168 L120 92 L188 168 Z" fill="none" stroke="url(#dg)" stroke-width="7" stroke-linejoin="round"/><path d="M80 168 L120 122 L160 168" fill="none" stroke="#F4F1EA" stroke-width="5.5" stroke-opacity=".45" stroke-linejoin="round"/><rect x="114" y="46" width="12" height="34" rx="3" fill="#E3A857"/><path d="M120 40 L128 52 H112 Z" fill="#FFE0AE"/><circle cx="120" cy="30" r="7" fill="none" stroke="#F4F1EA" stroke-width="5"/><circle cx="120" cy="30" r="2.2" fill="#E3A857"/></svg>';

  return {
    name: { ar: "برج الدفاع", en: "NILE DEFENSE" },
    sub: { ar: "حصن النيل", en: "Tower defense" },
    desc: {
      ar: "برج الدفاع — حط أبراج على طريق الأعداء، طوّرها، وامنع ٢٢ موجة توصل للمعبد. مسلة سريعة، هرم تقيل، وعين حورس بضرر مساحة.",
      en: "NILE DEFENSE — place towers on the enemy road, upgrade them, and stop 22 waves from reaching the temple."
    },
    colors: { bg: bg, gold: gold, goldLight: goldLight, goldDark: goldDark },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "حِصن", en: "HISN" };
  B.sub = { ar: "دفاع عن المعبد", en: "Hold the temple" };
  B.desc = { ar: "HISN — حِصن. دفاع عن المعبد. ٢٧ موجة · ٣ خرائط", en: "HISN — حِصن. دفاع عن المعبد. ٢٧ موجة · ٣ خرائط" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#3A260D\" stroke=\"#D9A55B\" stroke-width=\"2\"/><path d=\"M28 34 L50 18 L72 34 V88 H28 Z\" fill=\"#2C4C8A\"/><path d=\"M50 18 L64 29 V88 H50 Z\" fill=\"#1B1206\" opacity=\".55\"/><rect x=\"44\" y=\"56\" width=\"12\" height=\"20\" rx=\"6\" fill=\"#D9A55B\"/><path d=\"M18 88 H82\" stroke=\"#FFF3DE\" stroke-width=\"4\" stroke-linecap=\"round\"/><circle cx=\"74\" cy=\"30\" r=\"6\" fill=\"#B23A2E\"/></svg>";
  B.studio = {"bg": "#1B1206", "bg2": "#3A260D", "ink": "#FFF3DE", "accent": "#D9A55B", "accent2": "#2C4C8A", "accent3": "#B23A2E"};
})(window.DEFENSE);
