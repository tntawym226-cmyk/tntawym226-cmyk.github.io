/* ألغاز فيزيائية (PHYSICS PUZZLES) — مصدر الاسم والألوان والشعار.
   تغيير الاسم: عدّل name / sub هنا، وبعدين name / short_name في manifest.webmanifest. */
window.PUZZLE = (function () {
  var copper = "#D89A4E";
  var copperLight = "#F8D6A2";
  var mint = "#63D8C6";
  var bg = "#0B0E1E";

  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs><linearGradient id="pg" x1="30" y1="20" x2="210" y2="222" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F8D6A2"/><stop offset=".5" stop-color="#D89A4E"/><stop offset="1" stop-color="#8A5520"/></linearGradient><linearGradient id="pgb" x1="40" y1="40" x2="200" y2="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#16204A"/><stop offset="1" stop-color="#0A0D1C"/></linearGradient></defs><path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="url(#pgb)" stroke="url(#pg)" stroke-width="6.5" stroke-linejoin="round"/><path d="M120 34 C150 62 150 88 120 108" stroke="#E8DCC6" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/><path d="M120 40 V104" stroke="#E8DCC6" stroke-width="4.5" stroke-linecap="round"/><circle cx="120" cy="126" r="26" fill="url(#pg)"/><ellipse cx="112" cy="117" rx="6" ry="8" fill="#FFF6E6" opacity=".65" transform="rotate(-18 112 117)"/><path d="M120 100 v-10" stroke="#6E4A1E" stroke-width="5" stroke-linecap="round"/><circle cx="70" cy="88" r="20" fill="#63D8C6" fill-opacity=".16" stroke="#63D8C6" stroke-width="3.5"/><path d="M62 80 a9 9 0 0 1 6-6" stroke="#BFF3EA" stroke-width="3.5" stroke-linecap="round"/><path d="M78 176 h84 l-12 34 H90 z" fill="#4A3A1C" stroke="#C9A15E" stroke-width="4.5" stroke-linejoin="round"/><path d="M74 176 h92" stroke="#C9A15E" stroke-width="5" stroke-linecap="round"/><path d="M96 190 h48" stroke="#C9A15E" stroke-width="2.5" opacity=".6"/><path d="M96 202 h48" stroke="#C9A15E" stroke-width="2.5" opacity=".45"/></svg>';

  return {
    name: { ar: "ألغاز فيزيائية", en: "PHYSICS PUZZLES" },
    sub: { ar: "بلحة في الهوا", en: "Cut, drop, land" },
    desc: {
      ar: "ألغاز فيزيائية: ٤٠ مرحلة. اقطع الحبل، سيب الجاذبية تشتغل، واستغل الفقاعات والمراوح والتيارات والمغناطيس والبوابات عشان توصّل البلحة للسبت.",
      en: "PHYSICS PUZZLES: 40 levels. Cut the rope, use bubbles, spinners, wind, magnets and portals to land the date in the basket."
    },
    colors: { bg: bg, copper: copper, copperLight: copperLight, mint: mint },
    logo: logo
  };
})();
