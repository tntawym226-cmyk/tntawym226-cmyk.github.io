/* صمود (SUMUD) — brand source of truth: name, colours, logo.
   Rename: change `name` / `sub` here, then the `name` / `short_name`
   fields in manifest.webmanifest. Nothing else hard-codes the name. */
window.SUMUD = (function () {
  var mint = "#35E0B0";
  var lime = "#C8FF4D";
  var ink = "#F4FBFF";
  var bg = "#070D19";

  /* a hex plate holding one standing figure and one ring: hold the circle alone */
  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none">' +
    '<defs><linearGradient id="sg" x1="40" y1="26" x2="200" y2="214" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#EAFFFA"/><stop offset=".48" stop-color="#35E0B0"/><stop offset="1" stop-color="#127F66"/></linearGradient></defs>' +
    '<path d="M120 6 214 60v120L120 234 26 180V60Z" fill="rgba(7,13,25,.92)" stroke="url(#sg)" stroke-width="6.5" stroke-linejoin="round"/>' +
    '<circle cx="120" cy="120" r="54" fill="none" stroke="#C8FF4D" stroke-width="3" stroke-dasharray="9 13" opacity=".8"/>' +
    '<circle cx="120" cy="120" r="40" fill="none" stroke="url(#sg)" stroke-width="5" opacity=".55"/>' +
    '<path d="M120 88a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z" fill="#F4FBFF"/>' +
    '<path d="M108 116h24l-3 34h-5l-4-22-4 22h-5Z" fill="#35E0B0"/>' +
    '<path d="M96 154h48" stroke="#C8FF4D" stroke-width="5" stroke-linecap="round"/>' +
    '</svg>';

  return {
    name: { ar: "سَاحة", en: "SAHA" },
    sub: { ar: "آخر واحد واقف", en: "Arena survival" },
    desc: {
      ar: "صمود — لعبة بقاء في ساحة: ١٤ موجة وخمس أنواع وحوش، أربع أسلحة، وترقية بين كل موجة بتغيّر طريقة لعبك.",
      en: "SUMUD — an arena survival game: 12 waves, five enemy kinds, four weapons, and one upgrade between waves that changes how you play."
    },
    colors: { bg: bg, mint: mint, lime: lime, ink: ink },
    logo: logo
  };
})();
