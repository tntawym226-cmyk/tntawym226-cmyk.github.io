/* مصنع (MASNA3) — brand: name, colours, logo. */
window.MASNA3 = (function () {
  var logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs><linearGradient id="fg" x1="34" y1="24" x2="206" y2="216" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFD9A0"/><stop offset=".55" stop-color="#FF6A13"/><stop offset="1" stop-color="#9E420C"/></linearGradient></defs><path d="M44 3 H196 L237 44 V196 L196 237 H44 L3 196 V44 Z" fill="rgba(11,16,22,.94)" stroke="url(#fg)" stroke-width="6.5" stroke-linejoin="round"/><circle cx="120" cy="104" r="30" fill="none" stroke="url(#fg)" stroke-width="7"/><circle cx="120" cy="104" r="9" fill="#FFD9A0"/><g stroke="#F4E7D3" stroke-width="7" stroke-linecap="round"><path d="M120 62v12M120 134v12M78 104h12M150 104h12M90 74l9 9M141 125l9 9M150 74l-9 9M99 125l-9 9"/></g><path d="M62 190h116" stroke="#FF6A13" stroke-width="6" stroke-linecap="round"/><path d="M78 168h84" stroke="rgba(244,231,211,.55)" stroke-width="5" stroke-linecap="round" stroke-dasharray="8 10"/></svg>';
  return {
    name: { ar: 'سَلسَلة', en: 'SALSALA' },
    sub: { ar: 'خط إنتاج', en: 'Production line' },
    desc: { ar: 'سَلسَلة — خط إنتاج: ماكينات على صف، طلبيات، وعاملين. أبطأ ماكينة هي اللي بتحدد سرعة السَلسَلة كله.', en: 'SALSALA — a production line: machines in a row, orders and a crew. The slowest machine sets the pace.' },
    colors: { bg: '#0B1016', gold: '#FF6A13', goldLight: '#FFD9A0', goldDark: '#9E420C' },
    logo: logo
  };
})();
