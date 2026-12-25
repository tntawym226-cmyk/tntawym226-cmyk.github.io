/* توك توك (TUKTUK) — brand: name, colours, logo. */
window.TUKTUK_BRAND = (function () {
  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs><linearGradient id="fg" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFD9A0"/><stop offset=".55" stop-color="#E3A857"/><stop offset="1" stop-color="#A9711F"/></linearGradient></defs><path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="#0B1016" stroke="url(#fg)" stroke-width="6.5" stroke-linejoin="round"/><path d="M74 96h92a12 12 0 0 1 12 12v10H62v-10a12 12 0 0 1 12-12z" fill="none" stroke="url(#fg)" stroke-width="6.5" stroke-linejoin="round"/><path d="M62 118h116v34a10 10 0 0 1-10 10H72a10 10 0 0 1-10-10z" fill="none" stroke="url(#fg)" stroke-width="6.5" stroke-linejoin="round"/><path d="M100 96h40v22h-40z" fill="rgba(255,217,160,.22)" stroke="#F4E7D3" stroke-width="4" stroke-linejoin="round"/><circle cx="88" cy="164" r="15" fill="#0B1016" stroke="#F4E7D3" stroke-width="5"/><circle cx="152" cy="164" r="15" fill="#0B1016" stroke="#F4E7D3" stroke-width="5"/><path d="M120 62v18M108 70h24" stroke="#E3A857" stroke-width="5" stroke-linecap="round"/><path d="M66 138h20" stroke="rgba(244,231,211,.5)" stroke-width="5" stroke-linecap="round"/></svg>';
  return {
    name: { ar: 'توك توك', en: 'TUKTUK' },
    sub: { ar: 'مشوار', en: 'The trip' },
    desc: { ar: 'توك توك — مشوار: خطّط ترتيب ٣–٥ طلبات على خريطة حي شعبي، ببنزين وساعة وزحمة وكمين. ٤٠ مشوار.', en: 'TUKTUK — plan the order of 3 to 5 deliveries on a neighbourhood map, with fuel, a clock, jams and a checkpoint. 40 trips.' },
    colors: { bg: '#0B1016', gold: '#E3A857', goldLight: '#FFD9A0', goldDark: '#A9711F' },
    logo: logo
  };
})();

/* TANTAWE GAMES line-up: name, tagline, description and mark come from data/studio.json */
(function (B) {
  if (!B) return;
  B.name = { ar: "شِمال يا معلّم", en: "SHIMAL" };
  B.sub = { ar: "خطّط مشوارك في الحي", en: "Plan the trip" };
  B.desc = { ar: "SHIMAL — شِمال يا معلّم. خطّط مشوارك في الحي. ٤٠ مشوار · ٥ أبواب", en: "SHIMAL — شِمال يا معلّم. خطّط مشوارك في الحي. ٤٠ مشوار · ٥ أبواب" };
  B.logo = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" width=\"240\" height=\"240\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"94\" height=\"94\" rx=\"26\" fill=\"#3E1624\" stroke=\"#FFB020\" stroke-width=\"2\"/><path d=\"M24 60 Q24 30 50 30 Q76 30 76 60\" fill=\"#FFB020\"/><path d=\"M50 30 V16\" stroke=\"#FFB020\" stroke-width=\"4\" stroke-linecap=\"round\"/><rect x=\"22\" y=\"56\" width=\"56\" height=\"17\" rx=\"7\" fill=\"#FF4D6D\"/><rect x=\"34\" y=\"60\" width=\"32\" height=\"9\" rx=\"4\" fill=\"#1A0E14\" opacity=\".85\"/><circle cx=\"34\" cy=\"78\" r=\"8\" fill=\"#1A0E14\" stroke=\"#FFF1E0\" stroke-width=\"3\"/><circle cx=\"66\" cy=\"78\" r=\"8\" fill=\"#1A0E14\" stroke=\"#FFF1E0\" stroke-width=\"3\"/><path d=\"M20 90 H44 M30 84 L20 90 L30 96\" fill=\"none\" stroke=\"#28C2B0\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>";
  B.studio = {"bg": "#1A0E14", "bg2": "#3E1624", "ink": "#FFF1E0", "accent": "#FFB020", "accent2": "#FF4D6D", "accent3": "#28C2B0"};
})(window.TUKTUK_BRAND);
