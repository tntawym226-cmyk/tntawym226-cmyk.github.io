/* مقاليع — the 60 levels.
   World: ground at y=800, slingshot at (150, 690), sky above.
   Jars sit on the ground unless a y is given; blocks are solid rectangles.
   `par` is the shot count for three stars (checked by dev/solve.js). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MK_LEVELS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var GY = 800;

  function jar(x, o) {
    o = o || {};
    var r = o.r || 34;
    return { x: x, y: o.y != null ? o.y : GY - r, r: r, hp: o.hp || 1, kind: o.kind || "jar", move: o.move || null };
  }
  function br(x, y, w, h, o) {
    o = o || {};
    return { x: x, y: y, w: w, h: h, kind: o.kind || "brick", bounce: o.bounce };
  }

  var L = [];
  function lv(o) { L.push(o); }

  /* ---------------- 1–8 · first shots ---------------- */
  lv({ w: 735, par: 1, ammo: 3, targets: [jar(551)], blocks: [] });
  lv({ w: 870, par: 1, ammo: 3, targets: [jar(686)], blocks: [] });
  lv({ w: 897, par: 1, ammo: 3, targets: [jar(569), jar(713)], blocks: [] });
  lv({ w: 953, par: 1, ammo: 3, targets: [jar(506), jar(740, { y: 655 })], blocks: [br(695, 689, 108, 111)] });
  lv({ w: 987, par: 1, ammo: 3, targets: [jar(551), jar(677), jar(803)], blocks: [] });
  lv({ w: 960, par: 1, ammo: 3, targets: [jar(623, { r: 46, hp: 2, kind: "zir" }), jar(776)], blocks: [] });
  lv({ w: 906, par: 1, ammo: 3, targets: [jar(722)], blocks: [br(582, 634, 60, 166)] });
  lv({ w: 951, par: 1, ammo: 3, targets: [jar(767, { y: 550 })], blocks: [br(740, 584, 60, 216)] });

  /* ---------------- 9–16 · walls, platforms, the Nile ---------------- */
  lv({ w: 915, par: 1, ammo: 3, targets: [jar(731)], blocks: [], gaps: [[461, 596]] });
  lv({ w: 1050, par: 1, ammo: 3, targets: [jar(765), jar(866)], blocks: [br(663, 663, 60, 137)] });
  lv({ w: 1034, par: 1, ammo: 3, targets: [jar(686, { y: 547 }), jar(830, { y: 670 })], blocks: [br(659, 581, 72, 219), br(785, 704, 99, 96)] });
  lv({ w: 995, par: 1, ammo: 3, targets: [jar(743)], blocks: [br(641, 699, 60, 101), br(785, 498, 60, 302)] });
  lv({ w: 1050, par: 1, ammo: 3, targets: [jar(653), jar(740), jar(866)], blocks: [br(551, 692, 60, 108)] });
  lv({ w: 990, par: 1, ammo: 3, targets: [jar(806)], blocks: [br(704, 541, 60, 259)] });
  lv({ w: 971, par: 1, ammo: 3, targets: [jar(767, { y: 641 })], blocks: [br(731, 675, 90, 125)], gaps: [[470, 618]] });
  lv({ w: 1095, par: 2, ammo: 4, targets: [jar(650, { r: 46, hp: 2, kind: "zir" }), jar(833), jar(911)], blocks: [br(731, 678, 60, 122)] });

  /* ---------------- 17–26 · tighter shots ---------------- */
  lv({ w: 1006, par: 1, ammo: 3, targets: [jar(695, { r: 26 }), jar(830, { r: 26 })], blocks: [] });
  lv({ w: 1003, par: 1, ammo: 3, targets: [jar(819)], blocks: [br(717, 627, 68, 26), br(717, 627, 60, 108)] });
  lv({ w: 944, par: 1, ammo: 3, targets: [jar(740, { y: 547 })], blocks: [br(695, 581, 99, 219), br(695, 462, 99, 24)] });
  lv({ w: 924, par: 1, ammo: 3, targets: [jar(740, { move: { amp: 45, period: 3.4 } })], blocks: [] });
  lv({ w: 1023, par: 1, ammo: 3, targets: [jar(668, { move: { amp: 40, period: 3 } }), jar(839, { move: { amp: 40, period: 3 } })], blocks: [] });
  lv({ w: 987, par: 1, ammo: 3, targets: [jar(803)], blocks: [br(695, 613, 60, 187)], gaps: [[506, 650]] });
  lv({ w: 1110, par: 2, ammo: 4, targets: [jar(618, { y: 684 }), jar(767, { y: 598 }), jar(911, { y: 547 })], blocks: [br(587, 718, 81, 82), br(735, 632, 81, 168), br(879, 581, 81, 219)] });
  lv({ w: 972, par: 1, ammo: 3, targets: [jar(788)], blocks: [br(686, 498, 60, 302), br(686, 440, 60, 50)] });
  lv({ w: 1044, par: 2, ammo: 4, targets: [jar(700), jar(860, { y: 655 })], blocks: [br(600, 656, 60, 144), br(790, 689, 100, 111)] });
  lv({ w: 1050, par: 1, ammo: 3, targets: [jar(717, { move: { amp: 50, period: 3.6 } }), jar(866)], blocks: [] });

  /* ---------------- 27–36 · long fields, precision ---------------- */
  lv({ w: 1149, par: 1, ammo: 3, targets: [jar(605), jar(731), jar(857), jar(965)], blocks: [] });
  lv({ w: 986, par: 1, ammo: 3, targets: [jar(794, { y: 551, r: 26 })], blocks: [br(776, 581, 60, 219)] });
  lv({ w: 1200, par: 1, ammo: 3, targets: [jar(720, { y: 655 }), jar(1000)], blocks: [br(670, 689, 100, 111), br(880, 656, 60, 144)] });
  lv({ w: 1224, par: 1, ammo: 3, targets: [jar(780), jar(920), jar(1040)], blocks: [br(620, 600, 70, 200)] });
  lv({ w: 994, par: 1, ammo: 3, targets: [jar(785, { y: 641, move: { amp: 35, period: 3 } })], blocks: [br(749, 675, 95, 125)] });
  lv({ w: 1033, par: 1, ammo: 3, targets: [jar(857, { r: 26 })], blocks: [br(740, 526, 60, 274)] });
  lv({ w: 1161, par: 3, ammo: 5, targets: [jar(689), jar(833), jar(977)], blocks: [br(587, 656, 60, 144), br(731, 656, 60, 144), br(875, 656, 60, 144)] });
  lv({ w: 1084, par: 1, ammo: 3, targets: [jar(740, { y: 612 }), jar(884, { y: 547 })], blocks: [br(704, 646, 86, 154), br(848, 581, 86, 219)], gaps: [[515, 663]] });
  lv({ w: 1042, par: 1, ammo: 3, targets: [jar(866, { r: 26 })], blocks: [br(767, 462, 60, 338)] });
  lv({ w: 1059, par: 1, ammo: 3, targets: [jar(704, { move: { amp: 43, period: 2.8 } }), jar(875, { move: { amp: 43, period: 4.2 } })], blocks: [] });

  /* ---------------- 37–45 · the hard set ---------------- */
  lv({ w: 1216, par: 1, ammo: 3, targets: [jar(659, { y: 670 }), jar(794), jar(920, { r: 46, hp: 2, kind: "zir" }), jar(1032)], blocks: [br(627, 704, 81, 96)] });
  lv({ w: 1022, par: 1, ammo: 3, targets: [jar(830, { y: 513, r: 26 })], blocks: [br(812, 545, 60, 255), br(731, 598, 60, 202)] });
  lv({ w: 1236, par: 2, ammo: 4, targets: [jar(750), jar(990), jar(1060, { r: 26 })], blocks: [br(620, 613, 60, 187), br(820, 613, 60, 187), br(880, 656, 60, 144)] });
  lv({ w: 943, par: 1, ammo: 3, targets: [jar(767, { r: 26, move: { amp: 56, period: 2.4 } })], blocks: [] });
  lv({ w: 1294, par: 3, ammo: 5, targets: [jar(700), jar(890), jar(1000), jar(1110)], blocks: [br(790, 660, 60, 140)], gaps: [[470, 582]] });
  lv({ w: 1079, par: 2, ammo: 4, targets: [jar(767, { y: 612 }), jar(884, { y: 478 })], blocks: [br(740, 646, 81, 154), br(848, 512, 81, 288), br(672, 642, 60, 158)] });
  lv({ w: 1149, par: 1, ammo: 3, targets: [jar(713, { r: 26, move: { amp: 48, period: 2.6 } }), jar(848, { r: 26, move: { amp: 48, period: 3.4 } }), jar(965)], blocks: [] });
  lv({ w: 1203, par: 1, ammo: 3, targets: [jar(821), jar(920), jar(1019, { move: { amp: 45, period: 3.2 } })], blocks: [br(713, 555, 60, 245)], gaps: [[506, 627]] });
  lv({ w: 1304, par: 2, ammo: 4, targets: [jar(600, { y: 655 }), jar(770), jar(940, { y: 660 }), jar(1120)], blocks: [br(540, 689, 77, 111), br(650, 640, 60, 160), br(880, 694, 90, 106)] });


  /* ---------------- 46–60 · the long field: motion, armour, tight ammo ---------------- */
  lv({ w: 1159, par: 2, ammo: 4, targets: [jar(675, { y: 625, r: 26, move: { amp: 53, period: 3.6 } }), jar(806, { move: { amp: 55, period: 3.8 } }), jar(913, { y: 619, move: { amp: 38, period: 3.6 } })], blocks: [br(925, 567, 61, 233)] });
  lv({ w: 1159, par: 2, ammo: 4, targets: [jar(641), jar(924, { r: 46, hp: 2, kind: "zir" })], blocks: [br(725, 701, 68, 99), br(787, 608, 88, 192)] });
  lv({ w: 1169, par: 2, ammo: 4, targets: [jar(705, { r: 46, hp: 2, kind: "zir", move: { amp: 53, period: 3.8 } }), jar(903)], blocks: [br(800, 555, 77, 245), br(645, 695, 59, 105)] });
  lv({ w: 1199, par: 2, ammo: 4, targets: [jar(870, { move: { amp: 38, period: 3.4 } }), jar(1010), jar(704, { y: 528, r: 26 })], blocks: [br(640, 548, 86, 252)] });
  lv({ w: 1244, par: 1, ammo: 3, targets: [jar(1057, { y: 554, move: { amp: 31, period: 2.6 } }), jar(932, { move: { amp: 30, period: 2.8 } })], blocks: [br(680, 544, 97, 256)] });
  lv({ w: 1184, par: 3, ammo: 5, targets: [jar(579, { y: 615, r: 46, hp: 2, kind: "zir" }), jar(805, { y: 554, r: 46, hp: 2, kind: "zir" }), jar(681, { y: 616 })], blocks: [br(854, 710, 76, 90)] });
  lv({ w: 1215, par: 3, ammo: 5, targets: [jar(716, { y: 598, r: 46, hp: 2, kind: "zir" }), jar(1019, { r: 46, hp: 2, kind: "zir", move: { amp: 54, period: 3.7 } })], blocks: [br(721, 573, 70, 227)], gaps: [[501, 630]] });
  lv({ w: 1293, par: 1, ammo: 2, targets: [jar(627), jar(1071, { move: { amp: 37, period: 3 } })], blocks: [br(1006, 556, 84, 244)] });
  lv({ w: 1257, par: 2, ammo: 3, targets: [jar(718, { r: 26 }), jar(1100), jar(833)], blocks: [] });
  lv({ w: 1291, par: 3, ammo: 5, targets: [jar(577, { r: 46, hp: 2, kind: "zir" }), jar(1045, { r: 26 }), jar(726), jar(842)], blocks: [br(822, 637, 64, 163)] });
  lv({ w: 1325, par: 3, ammo: 4, targets: [jar(1060, { move: { amp: 41, period: 3.9 } }), jar(690, { r: 46, hp: 2, kind: "zir" }), jar(862, { move: { amp: 38, period: 3.1 } })], blocks: [br(818, 567, 60, 233)] });
  lv({ w: 1336, par: 3, ammo: 4, targets: [jar(703, { move: { amp: 54, period: 2.8 } }), jar(600, { y: 645, r: 26, hp: 2, kind: "zir", move: { amp: 36, period: 3.1 } }), jar(1123, { y: 578, move: { amp: 38, period: 3.8 } })], blocks: [br(913, 653, 108, 147)] });
  lv({ w: 1364, par: 1, ammo: 2, targets: [jar(645, { y: 662 }), jar(797)], blocks: [br(1003, 649, 61, 151), br(1185, 657, 64, 143)] });
  lv({ w: 1424, par: 3, ammo: 4, targets: [jar(965, { r: 46, hp: 2, kind: "zir" }), jar(604, { y: 623 }), jar(1184, { y: 630 })], blocks: [br(909, 655, 87, 145)] });
  lv({ w: 1406, par: 2, ammo: 3, targets: [jar(1223, { move: { amp: 32, period: 3.3 } }), jar(1066, { y: 594 }), jar(757, { y: 553 })], blocks: [br(938, 587, 90, 213)] });

  L.forEach(function (l, i) { l.n = i + 1; });
  return L;
});
