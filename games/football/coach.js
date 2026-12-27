/* EGYPTIAN LEAGUE · coach: controls panel, first-match tips, one-time in-match hints. */
(function () {
  'use strict';
  var FB = window.FB;
  var $ = function (id) { return document.getElementById(id); };
  var getMatch = function () { return null; };
  var relang = function () {};
  var KEY = 'fbd-coach-v1';
  var st = { seen: {}, off: false, intro: false };
  var current = null, shownAt = 0, cool = 0, lastMoveT = 0, moveAcc = 0;

  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY)); if (o) st = { seen: o.seen || {}, off: !!o.off, intro: !!o.intro }; } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  function inputType() {
    if (FB.inputType) return FB.inputType;
    try { return window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; } catch (e) { return 'keys'; }
  }

  /* ---- drawn controls ---- */
  function cap(txt, cls) { return '<kbd class="keycap' + (cls ? ' ' + cls : '') + '">' + txt + '</kbd>'; }
  function row(left, label) { return '<div class="cp-row"><div class="cp-l">' + left + '</div><div class="cp-r">' + label + '</div></div>'; }
  function tbtn(label, cls) { return '<span class="tbtn ' + cls + '">' + label + '</span>'; }

  function buildKeys() {
    var t = FB.t;
    var arrows = '<span class="arrowpad">' + cap('↑', 'a-up') + cap('←', 'a-left') + cap('↓', 'a-down') + cap('→', 'a-right') + '</span>';
    $('cpKeys').innerHTML =
      row(arrows, t('kMove')) +
      row(cap('A') + '<span class="cp-hold">' + t('kHold') + '</span>', t('kShoot')) +
      row(cap('S') + '<span class="cp-hold">' + t('kHold') + '</span>', t('kPassLift')) +
      row(cap('D'), t('kCross')) +
      row(cap('X'), t('kPress')) +
      row(cap('E'), t('kSprint')) +
      row(cap('Q'), t('kSwitch'));
  }
  function buildTouch() {
    var t = FB.t;
    $('cpTouch').innerHTML =
      '<div class="cp-touch-art" dir="ltr">' +
      '<div class="ta-stick"><i></i></div>' +
      '<div class="ta-btns">' + tbtn(t('btnSprint'), 'ta-sprint') + tbtn(t('btnPress'), 'ta-tackle') + tbtn(t('btnCross'), 'ta-cross') + tbtn(t('btnPass'), 'ta-pass') + tbtn(t('btnShoot'), 'ta-shoot') + '</div>' +
      '</div>' +
      row('<span class="ta-mini ta-mini-stick"><i></i></span>', t('kMove')) +
      row(tbtn(t('btnPass'), 'sm'), t('kPassLift')) +
      row(tbtn(t('btnShoot'), 'sm gold'), t('kShoot')) +
      row(tbtn(t('btnPress'), 'sm'), t('kPress')) +
      row(tbtn(t('btnCross'), 'sm'), t('kCross')) +
      row(tbtn(t('btnSprint'), 'sm'), t('kSprint'));
  }
  function tab(which) {
    var tabs = document.querySelectorAll('.cp-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('is-on', tabs[i].getAttribute('data-cp') === which);
    $('cpKeys').hidden = which !== 'keys';
    $('cpTouch').hidden = which !== 'touch';
  }

  var pausedByPanel = false, onClose = null;
  function openPanel(intro) {
    buildKeys(); buildTouch();
    tab(inputType());
    $('cpIntro').hidden = !intro;
    $('cpSkipAll').hidden = !intro;
    $('cpGo').textContent = FB.t('cpGo');
    $('cp').hidden = false;
    var m = getMatch();
    pausedByPanel = false;
    if (m && !m.done && !m.paused) { m.paused = true; pausedByPanel = true; }
  }
  function closePanel() {
    $('cp').hidden = true;
    var m = getMatch();
    if (m && pausedByPanel) { m.paused = false; }
    pausedByPanel = false;
    if (onClose) { var f = onClose; onClose = null; f(); }
  }

  /* ---- tips ---- */
  function keysHtml(id) {
    if (inputType() === 'touch') {
      var map = { pass: 'btnPass', shoot: 'btnShoot', tackle: 'btnTackle', sprint: 'btnSprint', trick: 'btnTrick' };
      return map[id] ? tbtn(FB.t(map[id]), 'sm' + (id === 'shoot' ? ' gold' : '')) : '';
    }
    var k = { pass: 'X', shoot: 'A', tackle: 'D', sprint: 'E', trick: 'F' }[id];
    if (id === 'move') return '<span class="arrowpad sm">' + cap('↑') + cap('←') + cap('↓') + cap('→') + '</span>';
    return k ? cap(k) : '';
  }
  function pulse(id) {
    var all = document.querySelectorAll('.abtn');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('hint-pulse', !!id && all[i].getAttribute('data-act') === id && inputType() === 'touch');
  }

  var HINTS = [
    { id: 'move', key: 'move', text: 'hMove', when: function (m) { return m.state === 'play'; }, done: function () { return moveAcc > 1.4; } },
    { id: 'pass', key: 'pass', text: 'hPass', when: function (m) { return m.state === 'play' && m.ball.owner && m.ball.owner.team === 0 && !m.ball.owner.isGK; }, done: function (m) { return m.stats.passes[0] > (m._p0 || 0); } },
    { id: 'sprint', key: 'sprint', text: 'hSprint', when: function (m) { return m.state === 'play' && m.ctrl && m.ctrl.stamina > 0.8 && moveAcc > 4; }, done: function () { return FB.input.sprint; } },
    { id: 'shoot', key: 'shoot', text: 'hShoot', when: function (m) {
        var o = m.ball.owner; if (!o || o.team !== 0 || o.isGK || m.state !== 'play') return false;
        return Math.hypot(o.x, o.attackY * m.pitch.l / 2 - o.y) < (m.fmt === 11 ? 32 : 22); },
      done: function (m) { return m.stats.shots[0] > (m._s0 || 0); } },
    { id: 'switch', key: 'pass', text: 'hSwitch', when: function (m) {
        var o = m.ball.owner; return m.state === 'play' && o && o.team === 1 && m.ctrl && Math.hypot(o.x - m.ctrl.x, o.y - m.ctrl.y) > 9; },
      done: function (m) { return (m.ctrlLock || 0) > 0.9; } },
    { id: 'tackle', key: 'tackle', text: 'hTackle', when: function (m) {
        var o = m.ball.owner; if (!o || o.team !== 1 || !m.ctrl || m.state !== 'play') return false;
        return Math.hypot(o.x - m.ctrl.x, o.y - m.ctrl.y) < 7; },
      done: function (m) { return m.stats.tackles[0] > (m._t0 || 0); } },
    { id: 'through', key: 'tackle', text: 'hThrough', when: function (m) {
        var o = m.ball.owner; if (!o || o.team !== 0 || o.isGK || m.state !== 'play') return false;
        for (var i = 0; i < m.players.length; i++) {
          var q = m.players[i];
          if (q.team === 0 && !q.isGK && q !== o && (q.y * q.attackY) > (o.y * o.attackY) + 5) return true;
        }
        return false; },
      done: function (m) { return m.stats.passes[0] > (m._p0 || 0); } },
    /* The feint is the same button as the take-on and the difference is speed, which makes it
       a move nobody would ever find by accident. This line is shown once, the first time the
       player is standing on the ball with a defender closing on him - the exact moment the
       move is for. One line, three seconds. */
    { id: 'feint', key: 'trick', text: 'hFeint', secs: 3, when: function (m) {
        var b = m.ball.owner;
        if (!b || b !== m.ctrl || m.state !== 'play') return false;
        if (Math.hypot(b.vx, b.vy) > 2.0) return false;
        for (var i = 0; i < m.players.length; i++) {
          var o = m.players[i];
          if (o.team === b.team || o.off || o.isGK) continue;
          var dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy);
          if (d > 3.2 || d < 0.01) continue;
          var closing = (o.vx * (-dx) + o.vy * (-dy)) / d;
          if (closing > 1.2) return true;
        }
        return false; },
      done: function (m) { return (m.stats.feints && m.stats.feints[0] + m.stats.feints[1]) > (m._f0 || 0); } },
    { id: 'set', key: 'shoot', text: 'hSet', when: function (m) { return m.state === 'setpiece'; }, done: function (m) { return m.state !== 'setpiece'; } },
    { id: 'low', key: 'sprint', text: 'hLow', when: function (m) { return m.state === 'play' && m.ctrl && m.ctrl.stamina < 0.2 && FB.input.sprint; }, done: function () { return !FB.input.sprint; } }
  ];

  function show(h) {
    current = h; shownAt = performance.now();
    $('coachText').textContent = FB.t(h.text);
    $('coachKeys').innerHTML = keysHtml(h.key);
    $('coach').hidden = false;
    pulse(h.key === 'move' ? null : h.key);
  }
  function hide() { current = null; $('coach').hidden = true; pulse(null); }
  function finish(h, m) {
    st.seen[h.id] = 1; save(); hide(); cool = 1.6;
  }

  function update(m, dt) {
    if (!m || st.off) { if (current) hide(); return; }
    if (m.paused || m.done) return;
    var mag = Math.hypot(FB.input.x, FB.input.y);
    if (mag > 0.3 && m.state === 'play') moveAcc += dt * mag;
    if (cool > 0) cool -= dt;
    if (current) {
      var secs = (performance.now() - shownAt) / 1000;
      /* five seconds, then it goes: the panel sits over the goal, and the goal is the one
         thing on this screen the player has to see. It comes back from the ? button. */
      if (current.done(m) || secs > (current.secs || 5) || (current.id === 'set' && m.state !== 'setpiece')) finish(current, m);
      else if (current.id !== 'move' && !current.when(m) && secs > 1.2) { hide(); }
      return;
    }
    if (cool > 0) return;
    m._p0 = m._p0 == null ? m.stats.passes[0] : m._p0;
    m._s0 = m._s0 == null ? m.stats.shots[0] : m._s0;
    m._f0 = m._f0 == null ? ((m.stats.feints && m.stats.feints[0] + m.stats.feints[1]) || 0) : m._f0;
    m._t0 = m._t0 == null ? m.stats.tackles[0] : m._t0;
    for (var i = 0; i < HINTS.length; i++) {
      var h = HINTS[i];
      if (st.seen[h.id]) continue;
      if (h.id === 'set' && !m.human) continue;
      if (h.when(m)) {
        m._p0 = m.stats.passes[0]; m._s0 = m.stats.shots[0]; m._t0 = m.stats.tackles[0];
        show(h); return;
      }
    }
  }

  function onStart(m) {
    moveAcc = 0; cool = 2.0; hide();
    m._p0 = m.stats.passes[0]; m._s0 = m.stats.shots[0]; m._t0 = m.stats.tackles[0];
    if (!st.intro) {
      st.intro = true; save();
      m.paused = true;
      openPanel(true);
      pausedByPanel = true;
      onClose = function () { m.paused = false; };
    }
  }

  function init(getM, rl) {
    load();
    getMatch = getM; relang = rl;
    var tabs = document.querySelectorAll('.cp-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].addEventListener('click', function () { tab(this.getAttribute('data-cp')); });
    $('cpClose').addEventListener('click', closePanel);
    $('cpGo').addEventListener('click', closePanel);
    $('cpSkipAll').addEventListener('click', function () { st.off = true; save(); closePanel(); });
    $('coachSkip').addEventListener('click', function () { st.off = true; save(); hide(); });
    $('btnControlsMenu').addEventListener('click', function () { openPanel(false); });
    $('btnControlsPause').addEventListener('click', function () { pausedByPanel = false; openPanel(false); });
    $('btnHelp').addEventListener('click', function () { openPanel(false); });
    $('cp').addEventListener('click', function (e) { if (e.target === $('cp')) closePanel(); });
    document.querySelectorAll('.lang-btn[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(function () { if (!$('cp').hidden) { buildKeys(); buildTouch(); } }, 0); });
    });
    window.addEventListener('keydown', function (e) { if (e.code === 'Escape' && !$('cp').hidden) closePanel(); });
  }

  FB.Coach = { init: init, update: update, onStart: onStart, open: function () { openPanel(false); } };
})();
