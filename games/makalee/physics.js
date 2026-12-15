/* مقاليع — physics core.
   One fixed-step simulation used by BOTH the aim preview and the live shot,
   so the dotted line can never disagree with where the stone goes. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MKPhysics = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var W = {
    H: 1000,          // world height in world units
    GROUND: 800,      // ground line
    G: 2100,          // gravity, units / s^2
    R: 22,            // stone radius
    DT: 1 / 240,      // fixed physics step
    REST: 0.42,       // ground restitution
    WALL_REST: 0.5,   // block / wall restitution
    FRICT: 0.78,      // tangential speed kept on a bounce
    ROLL: 2.6,        // rolling friction per second on the ground
    STOP_V: 34,       // speed under which a grounded stone settles
    REST_T: 0.30,     // seconds below STOP_V before the shot ends
    MAX_T: 14,        // hard cap on a shot
    MAX_SPEED: 1500,  // launch speed at full power
    MAX_DRAG: 118,    // CSS px of pull for full power
    DEADZONE: 7,      // CSS px of pull before a drag counts
    AX: 260,          // slingshot anchor x
    AY: 690           // slingshot anchor y
  };

  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* A target's centre at time t (seconds since the shot left the sling).
     Motion is analytic, so the preview can see exactly where it will be. */
  function targetAt(tg, t) {
    if (!tg.move) return { x: tg.x, y: tg.y };
    var p = tg.move.period || 3;
    return { x: tg.x, y: tg.y + (tg.move.amp || 0) * Math.sin(TAU * t / p) };
  }

  function levelTargets(level) {
    return (level.targets || []).map(function (t) {
      return { x: t.x, y: t.y, r: t.r || 26, hp: t.hp || 1, move: t.move || null, kind: t.kind || "jar" };
    });
  }

  /* Fresh shot state. `alive`/`hp` are copies so a preview never touches the
     real level. */
  function makeShot(level, vx, vy, ax, ay) {
    var tg = levelTargets(level);
    return {
      x: ax == null ? W.AX : ax,
      y: ay == null ? W.AY : ay,
      vx: vx, vy: vy, t: 0,
      rest: 0, bounces: 0, onGround: false,
      alive: tg.map(function (t) { return t.hp; }),
      targets: tg,
      done: false, end: ""
    };
  }

  function inGap(level, x) {
    var gaps = level.gaps;
    if (!gaps) return false;
    for (var i = 0; i < gaps.length; i++) {
      if (x > gaps[i][0] && x < gaps[i][1]) return true;
    }
    return false;
  }

  function groundAt(level, x) {
    return inGap(level, x) ? Infinity : W.GROUND;
  }

  /* One substep: move, then resolve against targets, blocks, ground, walls. */
  function substep(st, level, dt, events) {
    st.vy += W.G * dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.t += dt;

    var i, t, tg, p, dx, dy, d2, d, nx, ny, vn;

    /* --- targets --- */
    for (i = 0; i < st.targets.length; i++) {
      if (st.alive[i] <= 0) continue;
      tg = st.targets[i];
      p = targetAt(tg, st.t);
      dx = st.x - p.x; dy = st.y - p.y;
      d2 = dx * dx + dy * dy;
      var rr = tg.r + W.R;
      if (d2 < rr * rr) {
        st.alive[i] -= 1;
        var sp = Math.hypot(st.vx, st.vy);
        if (events) events.push({ type: st.alive[i] <= 0 ? "break" : "crack", i: i, x: p.x, y: p.y, speed: sp });
        if (st.alive[i] <= 0) {
          st.vx *= 0.9; st.vy *= 0.9;
        } else {
          st.vx *= 0.94; st.vy *= 0.94;
        }
        /* nudge the stone back out of the target so it cannot re-hit every step */
        d = Math.sqrt(d2) || 1;
        st.x = p.x + dx / d * (rr + 0.5);
        st.y = p.y + dy / d * (rr + 0.5);
      }
    }

    /* --- blocks --- */
    var blocks = level.blocks || [];
    for (i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (b.open && st.alive[0] < 0) continue;
      var cx = clamp(st.x, b.x, b.x + b.w);
      var cy = clamp(st.y, b.y, b.y + b.h);
      dx = st.x - cx; dy = st.y - cy;
      d2 = dx * dx + dy * dy;
      if (d2 >= W.R * W.R) continue;

      if (d2 > 0.0001) {
        d = Math.sqrt(d2); nx = dx / d; ny = dy / d;
        var pen = W.R - d;
        st.x += nx * pen; st.y += ny * pen;
      } else {
        /* centre inside the box: leave by the nearest face */
        var l = st.x - b.x, r = b.x + b.w - st.x;
        var u = st.y - b.y, dn = b.y + b.h - st.y;
        var m = Math.min(l, r, u, dn);
        if (m === l) { nx = -1; ny = 0; st.x = b.x - W.R; }
        else if (m === r) { nx = 1; ny = 0; st.x = b.x + b.w + W.R; }
        else if (m === u) { nx = 0; ny = -1; st.y = b.y - W.R; }
        else { nx = 0; ny = 1; st.y = b.y + b.h + W.R; }
      }
      vn = st.vx * nx + st.vy * ny;
      if (vn < 0) {
        var e = b.bounce == null ? W.WALL_REST : b.bounce;
        st.vx -= (1 + e) * vn * nx;
        st.vy -= (1 + e) * vn * ny;
        st.vx *= 0.94; st.vy *= 0.94;
        st.bounces++;
        if (events && -vn > 90) events.push({ type: "bounce", x: st.x, y: st.y, speed: -vn, block: i });
      }
    }

    /* --- ground --- */
    var gy = groundAt(level, st.x);
    st.onGround = false;
    if (st.y + W.R > gy) {
      st.y = gy - W.R;
      if (st.vy > 0) {
        if (st.vy > 150) {
          st.vy = -st.vy * W.REST;
          st.vx *= W.FRICT;
          st.bounces++;
          if (events) events.push({ type: "bounce", x: st.x, y: st.y, speed: st.vy, block: -1 });
        } else {
          st.vy = 0;
        }
      }
      st.onGround = true;
      st.vx *= Math.max(0, 1 - W.ROLL * dt);
    }

    /* --- side walls keep the stone in the level --- */
    var wW = level.w || 1700;
    if (st.x - W.R < 0) { st.x = W.R; if (st.vx < 0) { st.vx = -st.vx * W.WALL_REST; st.bounces++; if (events) events.push({ type: "bounce", x: st.x, y: st.y, speed: -st.vx, block: -2 }); } }
    if (st.x + W.R > wW) { st.x = wW - W.R; if (st.vx > 0) { st.vx = -st.vx * W.WALL_REST; st.bounces++; if (events) events.push({ type: "bounce", x: st.x, y: st.y, speed: st.vx, block: -2 }); } }

    /* --- the Nile --- */
    if (st.y > W.GROUND + 90) {
      st.done = true; st.end = "water";
      if (events) events.push({ type: "splash", x: st.x, y: W.GROUND + 90 });
      return;
    }

    /* --- rest / timeout --- */
    var sp2 = Math.hypot(st.vx, st.vy);
    if (st.onGround && sp2 < W.STOP_V) {
      st.rest += dt;
      if (st.rest > W.REST_T) { st.done = true; st.end = "rest"; }
    } else {
      st.rest = 0;
    }
    if (st.t > W.MAX_T) { st.done = true; st.end = "time"; }
  }

  function step(st, level, dt, events) {
    if (st.done) return;
    var speed = Math.hypot(st.vx, st.vy);
    var n = clamp(Math.ceil(speed * dt / 7), 1, 14);
    var sub = dt / n;
    for (var k = 0; k < n && !st.done; k++) substep(st, level, sub, events);
  }

  /* Simulate a whole shot from rest. Returns the path, what broke, and how it
     ended. `stopOnImpact` gives the aim preview: same physics, stops the moment
     the stone touches anything. */
  function simulate(level, vx, vy, opts) {
    opts = opts || {};
    var st = makeShot(level, vx, vy, opts.ax, opts.ay);
    if (opts.alive) st.alive = opts.alive.slice();
    var path = [[st.x, st.y]];
    var events = [];
    var stepCount = 0, sampleEvery = opts.sampleEvery || 6;
    var firstImpact = null;
    var maxT = opts.maxT || W.MAX_T;

    while (!st.done && st.t < maxT) {
      var before = events.length;
      step(st, level, W.DT, events);
      stepCount++;
      if (events.length > before) {
        for (var e = before; e < events.length; e++) {
          if (events[e].type === "bounce" || events[e].type === "break" || events[e].type === "crack") {
            firstImpact = events[e];
            break;
          }
        }
        if (opts.stopOnImpact && firstImpact) {
          path.push([st.x, st.y]);
          break;
        }
      }
      if (stepCount % sampleEvery === 0) path.push([st.x, st.y]);
    }
    path.push([st.x, st.y]);

    return {
      path: path,
      events: events,
      firstImpact: firstImpact,
      end: st.end,
      x: st.x, y: st.y,
      alive: st.alive,
      bounces: st.bounces,
      t: st.t
    };
  }

  /* Drag (in CSS px, from the anchor) -> launch velocity.
     Linear in distance, so power maps to range the way the player expects. */
  function velocityFromDrag(dx, dy) {
    var len = Math.hypot(dx, dy);
    if (len < W.DEADZONE) return null;
    var k = Math.min(len, W.MAX_DRAG) / W.MAX_DRAG;
    var sp = W.MAX_SPEED * k;
    return { vx: -dx / len * sp, vy: -dy / len * sp, power: k, angle: Math.atan2(dy, -dx) };
  }

  return {
    W: W, clamp: clamp, targetAt: targetAt, makeShot: makeShot,
    step: step, simulate: simulate, velocityFromDrag: velocityFromDrag,
    levelTargets: levelTargets
  };
});
