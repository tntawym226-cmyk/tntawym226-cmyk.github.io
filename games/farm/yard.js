/* Pasture map: the layer below the animals and the field share one path. */
window.FarmYard = (function () {
  var F = window.Farm, D = window.FARM_DATA, A = window.FARM_ART;
  var layer, add, nodes = new Map(), frame = 0, last = 0;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var points = [[113,92],[146,76],[178,86],[216,80],[269,98],[307,83],
    [304,124],[263,132],[225,116],[192,138],[147,124],[108,138]];

  function landscape() {
    var s = `<svg viewBox="0 0 360 162" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pastureInk" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#9ebd65"/><stop offset="1" stop-color="#618840"/></linearGradient>
        <linearGradient id="skyInk" x2="0" y2="1"><stop stop-color="#bde1db"/><stop offset="1" stop-color="#fcdfa0"/></linearGradient>
        <linearGradient id="roofInk" x2="0" y2="1"><stop stop-color="#dc865b"/><stop offset="1" stop-color="#9a4536"/></linearGradient>
        <g id="yardGrass" fill="none" stroke="#e1ed9d" stroke-opacity=".32" stroke-width="1.1" stroke-linecap="round"><path d="M-3 1l-2-3m5 2v-4m2 4 3-4"/></g>
        <g id="yardTree"><ellipse cy="9" rx="12" ry="4" fill="#395d32" opacity=".24"/><path d="M-1 10 0-13l3 23" fill="#74502e"/><circle cy="-14" r="10" fill="#3e6940"/><circle cx="-6" cy="-20" r="7" fill="#69904d"/><circle cx="3" cy="-23" r="8" fill="#81a859"/><circle cx="7" cy="-14" r="7" fill="#557f45"/></g>
        <g id="stake"><path d="M-2 6v-11L0-8l2 3V6" fill="#9a693f"/><path d="M-1 5v-10" stroke="#dfb67c" stroke-width="1"/></g>
      </defs>
      <rect width="360" height="162" fill="url(#skyInk)"/>
      <circle cx="277" cy="29" r="19" fill="#ffebae"/>
      <path d="M0 53Q66 15 142 55Q234 27 360 51V89H0Z" fill="#b5c587"/>
      <path d="M0 59Q62 41 113 61T220 58Q280 43 360 61V92H0Z" fill="#89a862"/>
      <path d="M0 63Q72 56 151 67T266 62Q315 53 360 62V162H0Z" fill="url(#pastureInk)"/>
      <path d="M0 108Q77 70 168 104T360 88M0 140Q91 110 170 133T360 120" fill="none" stroke="#e5ec9c" stroke-width="14" opacity=".13"/>
      <path d="M53 104Q54 132 49 162" fill="none" stroke="#547141" stroke-width="26"/>
      <path d="M53 104Q54 132 49 162" fill="none" stroke="#b58e59" stroke-width="21"/>
      <path d="M53 101Q54 135 49 162" fill="none" stroke="#e1bd82" stroke-width="16"/>
      <path d="M48 111l3-3m4 15 2-2m-8 14 4 1m-7 14 3-1m5 8h3" fill="none" stroke="#aa8152" stroke-width="1.2" stroke-linecap="round" opacity=".75"/>
      <path d="M86 65Q208 61 343 66V143H82M86 72Q209 68 337 73V137H82" fill="none" stroke="#987449" stroke-width="2.7" opacity=".8"/>
      <path d="M85 64Q205 60 343 65V142H82M84 71Q206 67 337 72V136H82" fill="none" stroke="#eed0a0" stroke-width="2.1"/>
      <path d="M320 105q-14-7-6-14t27-7q17 10 2 21-10 4-23 0Z" fill="#4b7349"/><path d="M320 102q-14-7-5-13t25-4q15 8 2 16-10 5-22 1Z" fill="#73a6a1"/><path d="M322 91h11m-10 6h7m7-4h6" stroke="#bad4bd" stroke-width=".9" stroke-linecap="round"/>
      <use href="#yardTree" x="12" y="108"/><use href="#yardTree" x="81" y="64"/><use href="#yardTree" x="351" y="77"/><use href="#yardTree" x="8" y="152"/><use href="#yardTree" x="353" y="155"/>
      <path d="M9 139h12m4-10h9m286 22h8m-309 6h4m268-6h9" stroke="#dbe4a3" stroke-width="1" stroke-linecap="round" opacity=".6"/>
      <ellipse cx="48" cy="108" rx="40" ry="9" fill="#3b5030" opacity=".36"/>
      <path d="M16 67 51 56 86 68V104L17 107Z" fill="#ddad78" stroke="#765032" stroke-width="1.3"/>
      <path d="M51 57 86 68v36l-34 2Z" fill="#bb814f"/>
      <path d="M17 72 43 48l25-2 26 22-7 7-24-15-39 17Z" fill="url(#roofInk)" stroke="#753e32" stroke-width="1.7"/>
      <path d="M18 72 43 48l25-2M27 70l33-18m-22 18 26-14m12 1 13 12" fill="none" stroke="#f4ae73" stroke-width="1.4" opacity=".75"/>
      <path d="M20 83h65M20 89h65M20 95h65M20 101h65" stroke="#aa784e" stroke-width="1" opacity=".58"/>
      <path d="M42 105V89l11-7 11 7v15Z" fill="#674328" stroke="#f7c888" stroke-width="1.5"/>
      <path d="M50 92v12m7-12v11" stroke="#9b6840" stroke-width="1"/><rect x="25" y="84" width="9" height="9" rx="1" fill="#ffe6a1" stroke="#8c5f3c"/><path d="M29 84v9m-4-4h9" stroke="#a06e46"/>
      <path d="M72 82h8v10h-8Z" fill="#f4cf83" stroke="#8c5f3c"/>
      <path d="M67 112h20v6H67Z" fill="#a07541"/><path d="M69 108h16l3 7H67Z" fill="#ead086"/><path d="M71 112h13m-9-3v5m5-5v5" stroke="#b99551" stroke-width=".9"/>
    `;
    for (var i = 0; i < 49; i++) {
      var x = 10 + (i * 67) % 339, y = 80 + (i * 17) % 78;
      if ((x > 42 && x < 64) || (x < 95 && y < 115)) continue;
      s += '<use href="#yardGrass" x="' + x + '" y="' + y + '"/>';
    }
    for (var j = 0; j < 13; j++) {
      var sx = 86 + j * 21, sy = Math.round(66 - Math.sin(j / 12 * Math.PI) * 4);
      s += '<use href="#stake" x="' + sx + '" y="' + sy + '"/>';
      s += '<use href="#stake" x="' + sx + '" y="139"/>';
    }
    s += '<use href="#stake" x="341" y="92"/><use href="#stake" x="341" y="117"/></svg>';
    return s;
  }

  function position(m) {
    m.el.style.left = (m.x / 3.6).toFixed(2) + '%';
    m.el.style.top = (m.y / 1.62).toFixed(2) + '%';
    m.el.style.zIndex = Math.round(m.y);
    m.el.style.setProperty('--face', m.face);
  }
  function setMode(m, mode) {
    if (m.mode !== mode) { m.mode = mode; m.el.dataset.mode = mode; }
    var a = m.animal, type = D.animal(a.type);
    var key = a.product ? 'collect' : !a.hunger ? 'feed' : mode;
    var state = F.t(key), name = F.lang() === 'en' ? type.en : type.ar;
    var label = name + ' · ' + state;
    if (m.label !== label) { m.label = label; m.el.setAttribute('aria-label', label); m.el.title = label; }
  }
  function init() {
    var root = document.getElementById('farmYard');
    if (!root) return false;
    layer = document.getElementById('yardAnimals');
    add = document.getElementById('yardAdd');
    root.querySelector('.farm-landscape').innerHTML = landscape();
    return true;
  }
  function render() {
    if (!layer && !init()) return;
    var wanted = new Set();
    var animals = F.state().animals;
    add.hidden = animals.length > 0;
    animals.forEach(function (a, i) {
      var k = a.id, type = D.animal(a.type), m = nodes.get(k);
      wanted.add(k);
      if (!m) {
        var start = (i * 5) % points.length, p = points[start], el = document.createElement('button');
        el.type = 'button'; el.className = 'world-animal animal-' + a.type;
        el.dataset.animal = a.id;
        el.innerHTML = '<span class="world-sprite" aria-hidden="true">' + A.animalArt(a.type) + '</span><span class="animal-signal" aria-hidden="true"></span>';
        layer.appendChild(el);
        m = { el: el, x: p[0], y: p[1], index: i, start: start, next: start, face: 1, hold: i * 120, label: '', signal: '' };
        nodes.set(k, m);
        position(m);
      }
      m.animal = a;
      var signal = a.product > 0 ? type.item : a.hunger <= 0 ? type.fodder : '';
      var kind = a.product > 0 ? 'ready' : !a.hunger ? 'hungry' : '';
      var signature = signal + kind + F.lang();
      if (m.signal !== signature) {
        m.signal = signature;
        m.el.dataset.signal = kind;
        m.el.querySelector('.animal-signal').innerHTML = signal ? A.itemArt(signal) + '<b>' + F.t(kind === 'hungry' ? 'hunger' : 'collect') + '</b>' : '';
      }
      setMode(m, a.hunger <= 0 ? 'hunger' : (m.mode || 'resting'));
    });
    nodes.forEach(function (m, k) { if (!wanted.has(k)) { m.el.remove(); nodes.delete(k); } });
    if (!frame && nodes.size) frame = requestAnimationFrame(move);
  }
  function move(time) {
    frame = 0;
    if (!nodes.size) return;
    var dt = last > 0 ? Math.min(.05, (time - last) / 1000) : 0;
    last = time;
    if (!document.hidden && document.getElementById('app').dataset.tab === 'field') {
      nodes.forEach(function (m) {
        var a = m.animal, type = D.animal(a.type);
        if (!a.hunger) { setMode(m, 'hunger'); return; }
        var ratio = a.hunger / (type.hunger * F.MIN);
        var speed = (a.type === 'cow' || a.type === 'buffalo' ? 13 : 19) * (ratio < .25 ? .37 : 1);
        var goal, mode;
        if (a.product) {
          goal = [93 + (m.index % 4) * 11, 93 + Math.floor(m.index / 4) * 17];
          mode = 'headingHome';
        } else {
          if (m.hold > time) { setMode(m, 'resting'); return; }
          if (m.mode === 'hunger') m.next = m.start + 1;
          else if (m.mode === 'headingHome' || m.mode === 'ready') m.next = m.start;
          goal = points[m.next % points.length];
          mode = ratio < .25 ? 'slowing' : 'walking';
        }
        if (motion.matches) { if (a.product) { m.x = goal[0]; m.y = goal[1]; position(m); } setMode(m, a.product ? 'ready' : 'resting'); return; }
        var dx = goal[0] - m.x, dy = goal[1] - m.y, dist = Math.hypot(dx, dy);
        if (dist < 1) {
          if (!a.product) { m.next += m.index % 2 ? 1 : 5; m.hold = time + 950 + (m.index % 3) * 340; }
          setMode(m, a.product ? 'ready' : 'resting'); return;
        }
        if (Math.abs(dx) > 1) m.face = dx < 0 ? 1 : -1;
        var step = Math.min(dist, speed * dt);
        m.x += dx / dist * step; m.y += dy / dist * step;
        setMode(m, mode); position(m);
      });
    }
    frame = requestAnimationFrame(move);
  }
  return { render: render };
})();
