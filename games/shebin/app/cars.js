// Procedural car models. Axes: x right, y up, z forward.
import * as THREE from './three.module.min.js';

export const CARS = [
  { id: 'family', name: 'سيدان عائلية', price: 0, body: 'sedan', len: 4.5, wid: 1.85, accel: 5.2, top: 150, grip: 9, steer: 2.5, tank: 45, burn: 1, color: '#d93a2f', note: 'متوازنة وسهلة، عربيتك الأولى' },
  { id: 'hatch', name: 'هاتشباك صغيرة', price: 350, body: 'hatch', len: 3.9, wid: 1.7, accel: 4.6, top: 140, grip: 9.5, steer: 2.9, tank: 35, burn: 0.7, color: '#2f7fd9', note: 'اقتصادية وخفيفة في الزحمة' },
  { id: 'taxi', name: 'تاكسي', price: 700, body: 'sedan', taxi: true, len: 4.4, wid: 1.8, accel: 4.8, top: 145, grip: 9, steer: 2.5, tank: 45, burn: 0.9, color: '#f4f4f1', note: 'عربية الشغل، رخيصة في البنزين' },
  { id: 'police', name: 'عربية شرطة', price: 2600, body: 'sedan', police: true, len: 4.5, wid: 1.85, accel: 6.2, top: 180, grip: 10, steer: 2.6, tank: 55, burn: 1.2, color: '#f4f4f1', note: 'شرطة: تسارع وسرعة عالية، وثابتة على الطريق' },
  { id: 'van', name: 'فان نقل', price: 900, body: 'van', len: 5.2, wid: 2, accel: 3.6, top: 110, grip: 7, steer: 2, tank: 70, burn: 1.5, color: '#f4f4f1', note: 'تقيل وكبير وتنكه كبير' },
  { id: 'pickup', name: 'بيك أب', price: 1300, body: 'pickup', len: 5.1, wid: 1.9, accel: 4.0, top: 120, grip: 8, steer: 2.2, tank: 65, burn: 1.4, color: '#d8d2c0', note: 'قوي وتتحمل الطرق الوعرة' },
  { id: 'sport', name: 'سبورت', price: 1900, body: 'sport', len: 4.4, wid: 1.9, accel: 7.4, top: 200, grip: 10.5, steer: 2.7, tank: 50, burn: 1.6, color: '#f2b705', note: 'سريعة ونيترو قوي' },
  { id: 'suv', name: 'جيب 4x4', price: 3000, body: 'suv', len: 4.7, wid: 1.95, accel: 5.2, top: 165, grip: 10, steer: 2.4, tank: 80, burn: 1.8, color: '#27323f', note: 'ثابتة على الأرض وتنكها كبير' },
  { id: 'coupe', name: 'كوبيه رياضي', price: 5000, body: 'coupe', len: 4.5, wid: 1.92, accel: 8.2, top: 215, grip: 11, steer: 2.7, tank: 55, burn: 2, color: '#7b2fd9', note: 'تسارع عالي وتثبيت ممتاز' },
  { id: 'super', name: 'سوبركار', price: 9000, body: 'super', len: 4.6, wid: 2, accel: 10.5, top: 260, grip: 12, steer: 2.8, tank: 60, burn: 2.6, color: '#e11d48', note: 'أسرع عربية في اللعبة' },
  { id: 'microbus', name: 'ميكروباص خط', price: 1600, body: 'microbus', len: 5.4, wid: 2.05, accel: 3.2, top: 115, grip: 6.5, steer: 1.9, tank: 75, burn: 1.6, color: '#eef0f2', note: 'ميكروباص الخط: تقيل، تنكه كبير، بياخد ١٤ راكب' },
  { id: 'tuktuk', name: 'توك توك', price: 450, body: 'tuktuk', len: 2.7, wid: 1.4, accel: 2.6, top: 60, grip: 7.5, steer: 3.4, tank: 12, burn: 0.5, color: '#2f9d57', note: 'توك توك: خفيف، بيلف في أضيق حارة، وصوته مميز' },
  { id: 'tricycle', name: 'تروسيكل', price: 250, body: 'tricycle', len: 2.9, wid: 1.3, accel: 2.0, top: 45, grip: 6.8, steer: 3.2, tank: 10, burn: 0.45, color: '#1f6fb2', note: 'تروسيكل حمل: بطيء بس بيشيل ويعدي من أي حتة' },
  { id: 'moto', name: 'موتوسيكل', price: 300, body: 'moto', len: 2.1, wid: 0.8, accel: 8.0, top: 175, grip: 8.5, steer: 3.6, tank: 14, burn: 0.5, color: '#c1272d', lean: true, note: 'أسرع حاجة في الزحمة، بس بيميل في اللف وبيتعب بسرعة' },
];
export const COLORS = ['#d93a2f', '#2f7fd9', '#f4f4f1', '#1c1c1f', '#f2b705', '#2f9d57', '#7b2fd9', '#8a8f98'];

// Per-body shape parameters (z measured from car centre, y from ground).
const SHAPES = {
  sedan:  { g: 0.2,  belt: 0.96, trunk: 0.99, hood: 0.88, roof: 1.4, zB: -1.15, zRB: -0.86, zRF: 0.3, zF: 0.9, noseLow: 0.52, wheel: 0.34, rim: 0.5, round: 0.05 },
  hatch:  { g: 0.2,  belt: 0.9,  trunk: 1.22, hood: 0.86, roof: 1.5,  zB: -0.95, zRB: -0.85, zRF: 0.15, zF: 0.72, noseLow: 0.5,  wheel: 0.32, rim: 0.46, round: 0.06 },
  microbus: { g: 0.3, belt: 1.02, trunk: 2.0, hood: 1.06, roof: 2.15, zB: -2.5, zRB: -2.45, zRF: 1.05, zF: 1.55, noseLow: 0.66, wheel: 0.36, rim: 0.52, round: 0.07 },
  van:    { g: 0.28, belt: 1.05, trunk: 1.9,  hood: 1.0,  roof: 2.1,  zB: -2.45, zRB: -2.42, zRF: 1.0, zF: 1.5,  noseLow: 0.62, wheel: 0.35, rim: 0.5, round: 0.08 },
  pickup: { g: 0.3,  belt: 1.02, trunk: 1.02, hood: 1.0,  roof: 1.85, zB: -0.35, zRB: -0.3,  zRF: 0.5,  zF: 0.9, noseLow: 0.62, wheel: 0.4,  rim: 0.55, round: 0.06, bed: true },
  sport:  { g: 0.14, belt: 0.72, trunk: 0.84, hood: 0.7,  roof: 1.2,  zB: -0.8,  zRB: -0.55, zRF: 0.18, zF: 0.7, noseLow: 0.4,  wheel: 0.33, rim: 0.46, round: 0.05, spoiler: true },
  suv:    { g: 0.3,  belt: 1.1,  trunk: 1.4,  hood: 1.1,  roof: 1.78, zB: -1.2,  zRB: -1.1,  zRF: 0.4,  zF: 0.9, noseLow: 0.6,  wheel: 0.4,  rim: 0.56, round: 0.07 },
  coupe:  { g: 0.14, belt: 0.74, trunk: 0.9,  hood: 0.7,  roof: 1.27, zB: -0.82, zRB: -0.5,  zRF: 0.08, zF: 0.62, noseLow: 0.42, wheel: 0.34, rim: 0.5, round: 0.05, spoiler: true },
  super:  { g: 0.1,  belt: 0.66, trunk: 0.82, hood: 0.62, roof: 1.08, zB: -0.55, zRB: -0.28, zRF: 0.18, zF: 0.55, noseLow: 0.34, wheel: 0.35, rim: 0.5, round: 0.04, spoiler: true, wing: true },
};

const matCache = {};
function M(key, make) { return matCache[key] || (matCache[key] = make()); }

// A thumbnail pass builds a car, renders it, and throws it away. Geometries are always made
// per car, so they can go straight back; materials and textures are only freed when they did
// not come out of the shared cache above, or the next car would be handed a dead resource.
export function disposeCar(root) {
  const keep = new Set(Object.values(matCache));
  const geos = new Set(), mats = new Set(), texs = new Set();
  const maps = ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'specularMap', 'envMap'];
  root.traverse((o) => {
    if (o.geometry && !keep.has(o.geometry)) geos.add(o.geometry);
    const m = o.material;
    for (const mm of (Array.isArray(m) ? m : (m ? [m] : []))) {
      if (!mm || keep.has(mm)) continue;
      mats.add(mm);
      for (const k of maps) { const t = mm[k]; if (t && !keep.has(t)) texs.add(t); }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
  return { geos: geos.size, mats: mats.size, texs: texs.size };
}

export function plateTexture() {
  return M('plate', () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#f3f0e6'; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#1a3d8f'; x.fillRect(0, 0, 256, 34);
    x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center';
    x.fillText('مصر  EGYPT', 128, 26);
    x.fillStyle = '#111'; x.font = 'bold 56px sans-serif';
    x.fillText('١٢٣٤ ش ب ن', 128, 96);
    x.strokeStyle = '#222'; x.lineWidth = 5; x.strokeRect(3, 3, 250, 122);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  });
}

function extrude(shapePts, depth, bevel, mat, bevelSize) {
  const s = new THREE.Shape();
  shapePts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const b = bevelSize == null ? 0.05 : bevelSize;
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 4, steps: 1, curveSegments: 4 });
  g.translate(0, 0, -(depth - b * 2) / 2);
  g.rotateY(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = false;
  return m;
}

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; return m;
}

function buildCarInner(def, colorHex, lod) {
  if (def.body === 'moto') return buildMoto(def, colorHex, lod);
  if (def.body === 'tuktuk') return buildTuk(def, colorHex, lod);
  if (def.body === 'tricycle') return buildTri(def, colorHex, lod);
  const S = SHAPES[def.body === 'sedan' && def.taxi ? 'sedan' : def.body];
  const L = def.len, W = def.wid;
  const sx = L / 4.5; // scale z shapes relative to a 4.5m car
  const z = (v) => v * (L / 4.5);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const interior = new THREE.Group(); interior.visible = false; root.add(interior);
  // Contact shadow: the sun's shadow alone leaves the car looking like it hovers
  // once the camera is 8 m back. Two triangles of soft darkness fix the grounding.
  {
    const tex = M('contact', () => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const x = c.getContext('2d');
      x.save(); x.translate(64, 64); x.scale(1, 1.35);
      const g2 = x.createRadialGradient(0, 0, 4, 0, 0, 60);
      g2.addColorStop(0, 'rgba(255,255,255,0.92)'); g2.addColorStop(0.55, 'rgba(255,255,255,0.5)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g2; x.beginPath(); x.arc(0, 0, 60, 0, 7); x.fill(); x.restore();
      const t = new THREE.CanvasTexture(c); return t;
    });
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, L * 1.16), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false }));
    contact.rotation.x = -Math.PI / 2; contact.position.y = 0.04; contact.renderOrder = 2; contact.frustumCulled = false;
    if (!lod) root.add(contact);
  }

  // a car body is a clearcoated panel: the highlight that runs along the shoulder line is what
  // separates paint from painted plastic, so the clearcoat is strong and the base is smoother
  const paint = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(colorHex || def.color).multiplyScalar(0.86), metalness: 0.12, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.28, specularIntensity: 0.6 });
  // glass reads as a wet, glossy surface: low metalness so the specular stays white (a high
  // metalness tints the reflection with the dark base colour and the highlight disappears),
  // low roughness + a clearcoat for the sky glint that says "new car" at a glance
  const glass = M('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x1d2a3a, metalness: 0.16, roughness: 0.08, envMapIntensity: 1.15, clearcoat: 1, clearcoatRoughness: 0.06, specularIntensity: 1, transparent: true, opacity: 0.94 }));
  const dark = M('dark', () => new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.7, metalness: 0.3 }));
  const chrome = M('chrome', () => new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.15, metalness: 1, envMapIntensity: 1.4 }));
  const smoke = M('smoke', () => new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.35, metalness: 0.6, envMapIntensity: 0.9 }));
  const tire = M('tire', () => new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 }));
  const head = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2c8, emissiveIntensity: 0.4, roughness: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x8c0d16, emissive: 0xd81620, emissiveIntensity: 0.3, roughness: 0.24, metalness: 0.1 });
  const rev = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xffffff, emissiveIntensity: 0.0, roughness: 0.3 });

  // Hull (below the beltline): side profile extruded across the width.
  const g = S.g, bl = S.belt, nz = L / 2;
  const hull = [
    [-nz + 0.12, g], [-nz, g + 0.18], [-nz - 0.01, S.trunk - 0.08], [-nz + 0.1, S.trunk],
    [z(S.zB), S.trunk], [z(S.zF) - 0.15, bl + 0.02], [z(S.zF) + 0.3, S.hood], [nz - 0.35, S.hood - 0.04],
    [nz - 0.04, S.noseLow + 0.06], [nz, g + 0.28], [nz - 0.14, g],
  ];
  if (!lod) {
    // a small kick-up at the tail instead of the old 0.4 m stub, which left the
    // lamps floating above the rear panel
    hull[2] = [-nz + 0.02, g + 0.52]; hull[3] = [-nz + 0.06, S.trunk - 0.02];
  }
  if (S.bed) {
    // pickup: lower rear deck for the bed
    hull.splice(2, 3, [-nz - 0.01, S.belt - 0.05], [-nz + 0.05, S.belt + 0.02], [z(S.zB), S.belt + 0.02]);
  }
  const hullMesh = extrude(hull, W * 0.99, 0, paint, 0.095 + S.round * 0.35);
  hullMesh.name = 'hull'; body.add(hullMesh);

  // Greenhouse (glass) + roof panel + pillars
  const cab = [[z(S.zB), bl], [z(S.zRB), S.roof - 0.04], [z(S.zRF), S.roof - 0.04], [z(S.zF), bl]];
  const cabin = extrude(cab, W * 0.86, 0, glass, 0.045); cabin.castShadow = true; cabin.name = 'cabin'; body.add(cabin);
  if (!lod && cabin.geometry && cabin.geometry.attributes.position) {
    const pa = cabin.geometry.attributes.position; const y0 = bl, y1 = Math.max(bl + 0.01, S.roof - 0.04);
    for (let i = 0; i < pa.count; i++) { const t = Math.min(1, Math.max(0, (pa.getY(i) - y0) / (y1 - y0))); pa.setX(i, pa.getX(i) * (1 - 0.22 * t)); }
    pa.needsUpdate = true; cabin.geometry.computeVertexNormals();
  }
  // the roof panel sits ON the cabin top, not above it: the glass is squeezed 22% at the top,
  // so a panel kept at the cabin's base width sticks out on every side and reads as a box
  // glued on. Match the tapered width and drop the profile by the same 4 cm.
  const roof = extrude([[z(S.zRB) - 0.04, S.roof - 0.14], [z(S.zRB) - 0.02, S.roof - 0.04], [z(S.zRF) + 0.03, S.roof - 0.04], [z(S.zRF) + 0.06, S.roof - 0.14]], W * 0.86, 0, paint, 0.05);
  if (!lod) roof.scale.x = 0.78;
  roof.name = 'roof';
  body.add(roof);
  // body-colour B pillar and window-line trim
  const zc = (z(S.zRB) + z(S.zRF)) / 2;
  // B pillar: two posts at the sides of the cabin, NOT one band across it. A full-width slab
  // sits behind the rear screen and reads as a red line cutting the glass from the chase camera,
  // which is where the player looks all race. It also has to follow the glass's 22% squeeze:
  // a straight post pokes out of the taper and shows as a red triangle at the top corner.
  // Each post is 0.8% proud of the glass so it still reads as painted metal, not decal.
  const pillW = W * 0.86, ptw = 0.075;
  for (const sd of [-1, 1]) {
    const pill = extrude([[zc - 0.085, bl], [zc - 0.085, S.roof - 0.05], [zc - 0.015, S.roof - 0.05], [zc - 0.015, bl]], ptw, 0, paint, 0);
    pill.geometry.translate(sd * (pillW / 2 - ptw / 2), 0, 0);
    const pa = pill.geometry.attributes.position; const y0 = bl, y1 = Math.max(bl + 0.01, S.roof - 0.04);
    for (let i = 0; i < pa.count; i++) { const t = Math.min(1, Math.max(0, (pa.getY(i) - y0) / (y1 - y0))); pa.setX(i, pa.getX(i) * (1 - 0.22 * t) * (lod ? 1 : 1.008)); }
    pa.needsUpdate = true; pill.geometry.computeVertexNormals();
    pill.name = 'pill'; body.add(pill);
  }
  // window sill trim only along the doors, not a bright strip the length of the car
  if (!lod) for (const sd of [-1, 1]) body.add(box(0.02, 0.022, (z(S.zF) - z(S.zB)) * 0.86, chrome, sd * W * 0.435, bl + 0.012, (z(S.zF) + z(S.zB)) / 2));

  if (S.bed) {
    const bedZ0 = -nz, bedZ1 = z(S.zB) - 0.05;
    body.add(box(W * 0.98, 0.5, 0.06, paint, 0, S.belt + 0.25, bedZ1)); // headboard
    body.add(box(0.06, 0.34, bedZ1 - bedZ0, paint, W * 0.49, S.belt + 0.17, (bedZ0 + bedZ1) / 2));
    body.add(box(0.06, 0.34, bedZ1 - bedZ0, paint, -W * 0.49, S.belt + 0.17, (bedZ0 + bedZ1) / 2));
    body.add(box(W * 0.98, 0.34, 0.06, paint, 0, S.belt + 0.17, bedZ0 + 0.04));
    body.add(box(W * 0.9, 0.04, bedZ1 - bedZ0, dark, 0, S.belt + 0.03, (bedZ0 + bedZ1) / 2));
  }

  // Rocker shadow line under the doors, so the flank has a waist instead of
  // running as one flat wall down to the road
  if (!S.bed) {
    body.add(box(W * 0.94, 0.16, (z(S.zF) - z(S.zB)) * 1.02, dark, 0, g + 0.02, (z(S.zF) + z(S.zB)) / 2 - 0.05));
  }
  // Door shut lines
  if (!lod) for (const sd of [-1, 1]) {
    body.add(box(0.012, bl - g - 0.2, 0.012, dark, sd * (W / 2 + 0.005), (bl + g) / 2 + 0.05, zc - 0.05));
    body.add(box(0.012, bl - g - 0.25, 0.012, dark, sd * (W / 2 + 0.005), (bl + g) / 2 + 0.05, z(S.zF) - 0.55));
    // handle
    body.add(box(0.03, 0.03, 0.16, chrome, sd * (W / 2 + 0.01), bl - 0.12, zc + 0.35));
    // mirror
    const mir = box(0.1, 0.1, 0.16, paint, sd * (W / 2 + 0.07), bl + 0.12, z(S.zF) - 0.18); body.add(mir);
  }

  // Front / rear details, anchored on the hull's real faces. The old code placed
  // them at -nz +- 0.03, which is inside the beveled shell, so the plate and lamps
  // were partly buried and only their edges showed.
  const bbH = hullMesh.geometry.boundingBox || (hullMesh.geometry.computeBoundingBox(), hullMesh.geometry.boundingBox);
  const RZ = bbH.min.z, FZ = bbH.max.z;
  const fbox = (w, h, d, mat, x, y) => { const m = box(w, h, d, mat, x, y, FZ + d / 2 - 0.022); body.add(m); return m; };
  const rbox = (w, h, d, mat, x, y) => { const m = box(w, h, d, mat, x, y, RZ - d / 2 + 0.022); body.add(m); return m; };
  // Grille: a recessed housing with slats and a chrome frame, not one flat black panel -
  // a single dark rectangle is what made the nose read as unfinished
  if (!lod) {
    const gy = S.noseLow + 0.13, gw = W * 0.5, gh = 0.17;
    fbox(gw + 0.05, gh + 0.05, 0.05, dark, 0, gy);
    for (let i = 0; i < 3; i++) fbox(gw, 0.016, 0.075, smoke, 0, gy - gh / 2 + 0.038 + i * 0.05);
    fbox(gw + 0.06, 0.016, 0.08, chrome, 0, gy + gh / 2 + 0.014);
    fbox(gw + 0.06, 0.013, 0.08, chrome, 0, gy - gh / 2 - 0.014);
  }
  // Front bumper. A single dark bar the width of the nose is what read as "a black rectangle
  // stuck on the front": the intake is now an opening in a bumper instead. Body-colour wings
  // close the corners, a body-colour bar with a chrome rub strip separates it from the grille,
  // and two fog lamps sit in the wings.
  if (!lod) {
    // the intake is a narrow opening in the paint, not a bar the width of the nose; the fog
    // lamps sit straight on the body either side of it (a body-colour "wing" box out here
    // stood proud of the hull's front face and showed its own side as a red fin)
    fbox(W * 0.52, 0.13, 0.075, dark, 0, g + 0.2);
    for (const sd of [-1, 1]) {
      fbox(0.14, 0.08, 0.09, dark, sd * W * 0.33, g + 0.2);                  // fog housing
      fbox(0.09, 0.05, 0.098, head, sd * W * 0.33, g + 0.2);                 // fog lens
    }
    // the bar and its trim stay inside the hull's front face: at W*0.94 they overhung the
    // bevel and the end of the bar showed as a step at the corner
    fbox(W * 0.86, 0.075, 0.085, paint, 0, g + 0.28);                        // bumper bar
    fbox(W * 0.8, 0.01, 0.092, smoke, 0, g + 0.318);                         // rubber rub strip
  } else {
    fbox(W * 0.86, 0.13, 0.08, dark, 0, g + 0.2);
  }
  fbox(W * 0.9, 0.045, 0.07, paint, 0, g + 0.12);                            // splitter lip under it
  const hlW = def.body === 'super' ? 0.34 : 0.26;
  const pas = def.body === 'sedan' || def.body === 'hatch' || def.body === 'sport' || def.body === 'coupe' || def.body === 'super';
  for (const sd of [-1, 1]) {
    // a lamp is a recessed lens in a dark housing with a chrome brow, not a white sticker:
    // the housing is 4 cm wider and sits 2 cm back, so the lens reads as inset
    fbox(hlW + 0.05, 0.155, 0.045, dark, sd * (W / 2 - hlW / 2 - 0.1), S.noseLow + 0.18);
    fbox(hlW, 0.105, 0.075, head, sd * (W / 2 - hlW / 2 - 0.1), S.noseLow + 0.18);
    fbox(hlW + 0.02, 0.018, 0.085, chrome, sd * (W / 2 - hlW / 2 - 0.1), S.noseLow + 0.245);
    if (!pas) {
      rbox(0.4, 0.12, 0.06, tail, sd * (W / 2 - 0.25), S.belt - 0.02 + (S.bed ? 0.05 : 0));
      rbox(0.1, 0.05, 0.055, rev, sd * (W / 2 - 0.55), S.belt - 0.12);
    }
  }
  if (pas && !lod) {
    // Rear cluster: two lens blocks at the corners, body colour between them, a
    // chrome strip above. One long glowing bar read as a sticker at chase distance.
    const ly = S.belt - 0.14;
    for (const sd of [-1, 1]) {
      rbox(W * 0.31, 0.14, 0.055, tail, sd * W * 0.295, ly);
      rbox(W * 0.1, 0.06, 0.06, rev, sd * W * 0.13, ly - 0.01);
    }
  } else if (pas) {
    for (const sd of [-1, 1]) rbox(W * 0.3, 0.12, 0.05, tail, sd * W * 0.3, S.belt - 0.14);
  }
  if (!lod) {
    // rear bumper: a body-colour bar over a dark valance, so the tail has a waist
    rbox(W * 0.94, 0.16, 0.08, paint, 0, g + 0.4);
    rbox(W * 0.88, 0.16, 0.09, dark, 0, g + 0.19);
  }
  if (!lod) {
    const pipeG = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12); pipeG.rotateX(Math.PI / 2);
    for (const sd of [-1, 1]) {
      const ex = new THREE.Mesh(pipeG, chrome); ex.castShadow = false;
      ex.position.set(sd * W * 0.27, g + 0.11, RZ - 0.04); body.add(ex);
    }
    if (!S.bed) {
      body.add(box(W * 0.86, 0.014, 0.014, dark, 0, S.trunk + 0.006, z(S.zB) + 0.05));
      const lip = box(W * 0.78, 0.03, 0.09, paint, 0, S.trunk + 0.015, RZ + 0.1); lip.rotation.x = 0.1; body.add(lip);
    }
    // roof antenna, the little silhouette detail that reads at distance
    const ant = box(0.02, 0.22, 0.02, dark, 0, S.roof + 0.11, z(S.zRB) + 0.18); ant.rotation.x = -0.22; body.add(ant);
  }
  const plateM = plateTexture();
  if (!lod) {
    // the plate used to sit 8 mm BEHIND the intake's front face, so only the strip under it
    // showed. Smaller, and proud of the bumper face so the whole plate reads.
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.17), plateM); pf.position.set(0, g + 0.2, FZ + 0.072); body.add(pf);
    const pr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), plateM); pr.position.set(0, g + 0.52, RZ - 0.06); pr.rotation.y = Math.PI; body.add(pr);
  }

  if (S.spoiler && !S.wing) {
    body.add(box(W * 0.8, 0.04, 0.22, paint, 0, S.trunk + 0.16, -nz + 0.2));
    for (const sd of [-1, 1]) body.add(box(0.05, 0.16, 0.12, dark, sd * W * 0.3, S.trunk + 0.07, -nz + 0.2));
  }
  if (S.wing) {
    body.add(box(W * 0.96, 0.05, 0.34, dark, 0, S.trunk + 0.42, -nz + 0.22));
    for (const sd of [-1, 1]) {
      body.add(box(0.05, 0.4, 0.2, dark, sd * W * 0.3, S.trunk + 0.2, -nz + 0.25));
      body.add(box(0.05, 0.12, 0.34, paint, sd * W * 0.48, S.trunk + 0.42, -nz + 0.22));
    }
    // front splitter + side skirts
    body.add(box(W * 0.98, 0.04, 0.3, dark, 0, g + 0.04, nz - 0.1));
    for (const sd of [-1, 1]) body.add(box(0.05, 0.1, L * 0.5, dark, sd * (W / 2 - 0.01), g + 0.1, 0));
  }
  if (def.body === 'coupe') {
    body.add(box(W * 0.98, 0.04, 0.28, dark, 0, g + 0.04, nz - 0.1));
    // racing stripe
    const st = box(0.34, 0.012, L * 0.84, new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.35, metalness: 0.2 }), 0, S.hood + 0.004, 0);
    st.position.z = 0.0; st.position.y = S.trunk > S.hood ? S.hood + 0.008 : S.hood + 0.008; body.add(st);
  }
  let policeMats = null;
  if (def.police) {
    policeMats = [];
    const mkLamp = (col, x) => {
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4, roughness: 0.3 });
      policeMats.push(m);
      body.add(box(0.34, 0.1, 0.22, m, x, S.roof + 0.08, zc - 0.05));
      return m;
    };
    body.add(box(0.82, 0.05, 0.26, new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.6 }), 0, S.roof + 0.02, zc - 0.05));
    mkLamp(0xff2020, -0.2);
    mkLamp(0x2040ff, 0.2);
  }
  if (def.taxi) {
    const sign = box(0.5, 0.17, 0.2, new THREE.MeshStandardMaterial({ color: 0xffc800, emissive: 0xffa800, emissiveIntensity: 0.5, roughness: 0.4 }), 0, S.roof + 0.1, zc);
    body.add(sign);
    for (const sd of [-1, 1]) body.add(box(0.012, W > 1 ? 0.1 : 0.1, L * 0.5, new THREE.MeshStandardMaterial({ color: 0x151515 }), sd * (W / 2 + 0.008), bl - 0.2, 0));
  }
  if (def.body === 'van' || def.body === 'microbus') {
    for (const sd of [-1, 1]) body.add(box(0.02, 0.5, 1.6, glass, sd * (W / 2 + 0.003), S.belt + 0.45, -1.1));
  }

  // Door seams + beltline crease: reads as a real body instead of one smooth block
  if (!lod) {
    // a panel gap is body paint in shadow, not black tape: same hue, two steps down
    const seam = new THREE.MeshStandardMaterial({ color: paint.color.clone().multiplyScalar(0.46), roughness: 0.85, metalness: 0.1 });
    const y0 = S.g + 0.16, y1 = S.belt - 0.04, hh = Math.max(0.12, y1 - y0);
    const zDoor = (S.zRF + S.zRB) / 2;
    for (const sd of [-1, 1]) {
      for (const dz of [zDoor - 0.02, zDoor + 0.62]) {
        if (dz > S.zF - 0.1 || dz < S.zB + 0.1) continue;
        body.add(box(0.010, hh, 0.016, seam, sd * (W / 2 + 0.003), y0 + hh / 2, dz));
      }
      // the beltline crease only spans the door: a full-length strip floats off the body where the nose tapers
      body.add(box(0.009, 0.020, 0.60, seam, sd * (W / 2 + 0.002), S.belt - 0.02, zDoor + 0.30));
    }
  }

  // Wheels
  const wr = S.wheel, ww = 0.27;
  const wheels = [];
  const wz = L * 0.31, track = W / 2 - 0.12;
  const tireGeo = new THREE.CylinderGeometry(wr, wr, ww, 28); tireGeo.rotateZ(Math.PI / 2);
  const treadGeo = new THREE.TorusGeometry(wr - 0.03, 0.05, 8, 28); treadGeo.rotateY(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wr * S.rim * 1.3, wr * S.rim * 1.3, ww + 0.02, 24); rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(ww + 0.03, wr * 0.86, 0.05);
  const archGeo = new THREE.CylinderGeometry(wr + 0.1, wr + 0.1, 0.012, 20); archGeo.rotateZ(Math.PI / 2);
  const rimMat = M('rim', () => new THREE.MeshStandardMaterial({ color: 0x7d848e, roughness: 0.4, metalness: 0.75, envMapIntensity: 0.7 }));
  const hubMat = M('hub', () => new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.62, metalness: 0.4 }));
  const discMat = M('disc', () => new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 0.4, metalness: 0.9 }));
  for (const [sx2, sz2] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(sx2 * track, wr, sz2 * wz);
    const spin = new THREE.Group(); piv.add(spin);
    const t = new THREE.Mesh(tireGeo, tire); t.castShadow = true; spin.add(t);
    spin.add(new THREE.Mesh(treadGeo, tire));
    const rim = new THREE.Mesh(rimGeo, rimMat); rim.position.x = sx2 * 0.01; spin.add(rim);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(wr * S.rim * 1.28, wr * S.rim * 1.28, 0.02, 20).rotateZ(Math.PI / 2), hubMat); well.position.x = sx2 * 0.055; spin.add(well);
    if (!lod) { const disc = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.36, wr * 0.36, ww + 0.03, 14).rotateZ(Math.PI / 2), discMat); spin.add(disc);
    for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(spokeGeo, rimMat); sp.rotation.x = (i / 5) * Math.PI; spin.add(sp); } }
    const arch = new THREE.Mesh(archGeo, dark); arch.position.x = sx2 * 0.121; piv.add(arch);
    root.add(piv);
    wheels.push({ piv, spin, front: sz2 > 0, side: sx2 });
  }

  // Wheel arches: a dark eyebrow over each wheel so the wheel is not half-buried in a flat flank
  if (!lod) {
    const archMat = M('arch', () => new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.85, metalness: 0.15 }));
    for (const w of wheels) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(S.wheel + 0.085, 0.038, 6, 12, Math.PI), archMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(w.piv.position.x * 1.01, w.piv.position.y + 0.01, w.piv.position.z);
      arch.castShadow = false; arch.receiveShadow = false; body.add(arch);
    }
  }
  // Cockpit interior (for first-person view)
  if (lod) { root.userData = { wheels, wheelR: wr, body, interior, len: L, wid: W, paint, tail, head, rev, police: policeMats, steerWheel: new THREE.Group(), eye: new THREE.Vector3(), roofY: S.roof }; return root; }
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.8, metalness: 0.12, emissive: 0x14181e, emissiveIntensity: 1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x5a6068, roughness: 0.45, metalness: 0.5, emissive: 0x0d1014, emissiveIntensity: 1 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.95, emissive: 0x0e1114, emissiveIntensity: 1 });
  const rimDark = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.55, metalness: 0.15, emissive: 0x0a0c0f, emissiveIntensity: 1 });
  const cz = z(S.zRF) + 0.02;
  const cowl = z(S.zF) - 0.22;
  const shelfLen = Math.max(0.5, cowl - (cz + 0.3));
  const cabinLight = new THREE.PointLight(0xfff0d8, 1.5, 3.4, 2); cabinLight.position.set(0, S.roof - 0.22, cz + 0.1); interior.add(cabinLight);
  const shelf = box(W * 0.95, 0.17, shelfLen, dashMat, 0, bl + 0.05, cz + 0.3 + shelfLen / 2);
  shelf.rotation.x = -0.05; interior.add(shelf);
  interior.add(box(W * 0.95, 0.045, shelfLen * 0.92, dashMat, 0, bl + 0.155, cz + 0.3 + shelfLen / 2));
  interior.add(box(W * 0.95, 0.05, 0.16, rimDark, 0, bl + 0.12, cowl));
  interior.add(box(W * 0.9, 0.022, shelfLen * 0.86, trimMat, 0, bl + 0.135, cz + 0.3 + shelfLen * 0.52));
  const cTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d');
    x.fillStyle = '#080b10'; x.fillRect(0, 0, 512, 192);
    const dial = (cx, cy, rad, ticks, label) => {
      x.strokeStyle = '#3b4653'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, rad, Math.PI * 0.75, Math.PI * 2.25); x.stroke();
      x.strokeStyle = '#e2bd6b'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, rad - 6, Math.PI * 0.75, Math.PI * 2.25); x.stroke();
      for (let i = 0; i <= ticks; i++) {
        const a = Math.PI * 0.75 + (i / ticks) * Math.PI * 1.5;
        const r0 = rad - 12, r1 = rad - (i % 4 === 0 ? 24 : 18);
        x.strokeStyle = i % 4 === 0 ? '#e8eef6' : '#8b98a8'; x.lineWidth = i % 4 === 0 ? 4 : 2;
        x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke();
      }
      x.fillStyle = '#cfd8e4'; x.font = 'bold 20px system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText(label, cx, cy + rad * 0.55);
    };
    dial(132, 96, 78, 20, 'km/h');
    dial(378, 96, 78, 16, 'RPM');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshBasicMaterial({ map: cTex, side: THREE.DoubleSide }));
  cluster.position.set(-W * 0.19, bl + 0.21, cz + 0.44); cluster.rotation.x = -0.1; interior.add(cluster);
  const nSpd = box(0.005, 0.072, 0.004, new THREE.MeshBasicMaterial({ color: 0xff5a2b }), 0, 0.045, 0.006);
  const nRpm = box(0.005, 0.066, 0.004, new THREE.MeshBasicMaterial({ color: 0x7fd8ff }), 0, 0.04, 0.006);
  const dialSpd = new THREE.Group(); dialSpd.position.set(-W * 0.19 - 0.04, bl + 0.205, cz + 0.428); dialSpd.rotation.x = -0.22; dialSpd.add(nSpd);
  const dialRpm = new THREE.Group(); dialRpm.position.set(-W * 0.19 + 0.04, bl + 0.205, cz + 0.428); dialRpm.rotation.x = -0.22; dialRpm.add(nRpm);
  interior.add(dialSpd); interior.add(dialRpm);
  interior.add(box(0.52, 0.05, 0.24, dashMat, -W * 0.19, bl + 0.285, cz + 0.46));
  const wheelG = new THREE.Group(); wheelG.position.set(-W * 0.19, bl + 0.08, cz + 0.62); wheelG.rotation.x = -0.3;
  wheelG.add(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.023, 12, 32), rimDark));
  for (const ang of [0, Math.PI * 0.5, Math.PI]) { const sp = box(0.17, 0.045, 0.03, trimMat, 0, 0, 0); sp.position.set(Math.cos(ang) * 0.085, Math.sin(ang) * 0.085, 0); sp.rotation.z = ang; wheelG.add(sp); }
  wheelG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.035, 16), trimMat));
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.3, 10), rimDark);
  col.rotation.x = Math.PI / 2; col.position.set(0, 0, -0.16); wheelG.add(col);
  interior.add(wheelG);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.15), new THREE.MeshBasicMaterial({ color: 0x14304a }));
  scr.position.set(0.02, bl + 0.21, cz + 0.4); scr.rotation.x = -0.35; scr.rotation.y = Math.PI; interior.add(scr);
  interior.add(box(0.3, 0.22, 0.07, dashMat, 0.02, bl + 0.17, cz + 0.44));
  for (let v = 0; v < 3; v++) interior.add(box(0.07, 0.016, 0.01, trimMat, -0.06 + v * 0.07, bl + 0.29, cz + 0.41));
  interior.add(box(0.05, 0.16, 0.05, rimDark, 0.02, bl + 0.09, cz + 0.34));
  interior.add(box(0.06, 0.05, 0.06, trimMat, 0.02, bl + 0.18, cz + 0.34));
  for (const sd of [-1, 1]) {
    interior.add(box(0.035, 0.42, Math.max(0.5, (cz - z(S.zRB)) * 0.9), seatMat, sd * W * 0.455, bl - 0.1, cz - 0.18));
    interior.add(box(0.07, 0.045, 0.34, dashMat, sd * W * 0.44, bl + 0.06, cz - 0.2));
  }
  for (const sd of [-1, 1]) {
    const ap = box(0.05, 0.55, 0.06, rimDark, sd * W * 0.44, bl + 0.32, cowl + 0.05); ap.rotation.x = -0.38; interior.add(ap);
    interior.add(box(0.05, 0.03, shelfLen, dashMat, sd * W * 0.465, bl + 0.13, cz + 0.3 + shelfLen / 2));
  }
  interior.add(box(W * 0.9, 0.04, 0.12, rimDark, 0, S.roof - 0.005, z(S.zRF) - 0.03));
  interior.add(box(W * 0.9, 0.05, 0.09, paint, 0, S.roof + 0.02, z(S.zRF) + 0.02));
  interior.add(box(0.24, 0.07, 0.03, rimDark, 0, S.roof - 0.1, z(S.zRF) - 0.08));
  interior.add(box(W * 0.86, 0.06, 0.5, paint, 0, S.hood - 0.02, cowl + 0.42));
  for (const sd of [-1, 1]) {
    interior.add(box(0.16, 0.09, 0.05, paint, sd * (W * 0.52), bl + 0.12, cowl - 0.08));
    interior.add(box(0.14, 0.07, 0.01, new THREE.MeshBasicMaterial({ color: 0x8fa8bd }), sd * (W * 0.52), bl + 0.12, cowl - 0.1));
  }
  root.userData = {
    paint, tail, head, rev, police: policeMats, wheels, body, interior, steerWheel: wheelG,
    eye: new THREE.Vector3(-W * 0.19, S.roof - 0.2, cz - 0.5), needles: [dialSpd, dialRpm],
    wheelR: wr, len: L, wid: W, roofY: S.roof, front: nz, back: -nz,
  };
  return root;
}

export function setCarColor(car, hex) { car.userData.paint.color.set(hex); }


/* ---------------------------------------------------------------------------
   Two- and three-wheelers. Each has its own body, its own cockpit and its own
   eye height, so the inside view does not look like a sedan.
   ------------------------------------------------------------------------- */
function wheelUnit(radius, width, x, y, z, tm, rm) {
  const piv = new THREE.Group(); piv.position.set(x, y, z);
  const spin = new THREE.Group(); piv.add(spin);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20).rotateZ(Math.PI / 2), tm); t.castShadow = true; spin.add(t);
  spin.add(new THREE.Mesh(new THREE.TorusGeometry(radius - 0.04, 0.045, 6, 20).rotateY(Math.PI / 2), tm));
  spin.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width + 0.02, 14).rotateZ(Math.PI / 2), rm));
  return { piv, spin, radius, front: z > 0 };
}
function wheelMats() {
  return {
    tire: M('tire', () => new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 })),
    rim: M('rim', () => new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.25, metalness: 1 })),
  };
}
function partMats(hex) {
  return {
    paint: new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0.45, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.07, envMapIntensity: 1.1 }),
    dark: M('dark', () => new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.7, metalness: 0.3 })),
    chrome: M('chrome', () => new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.15, metalness: 1, envMapIntensity: 1.4 })),
    seat: M('seat', () => new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.92 })),
    glass: M('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x0b1018, metalness: 0.9, roughness: 0.06, envMapIntensity: 1.6, transparent: true, opacity: 0.85 })),
    head: new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2c8, emissiveIntensity: 0.5, roughness: 0.2 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x8a0a14, emissive: 0xff1020, emissiveIntensity: 0.6, roughness: 0.3 }),
    rev: new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3 }),
  };
}
function rod(len, r, mat, x, y, z, rx, rz) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.castShadow = true; return m;
}

/* motorcycle: handlebars and a single round speedo, no dashboard */
function buildMoto(def, colorHex, lod) {
  const m = partMats(colorHex || def.color), w = wheelMats();
  const root = new THREE.Group(), body = new THREE.Group(), interior = new THREE.Group();
  interior.visible = false; root.add(body, interior);
  const half = def.len / 2, R = 0.31;
  const wf = wheelUnit(R, 0.1, 0, R, half - 0.3, w.tire, w.rim), wr = wheelUnit(R, 0.12, 0, R, -half + 0.3, w.tire, w.rim);
  body.add(wf.piv, wr.piv);
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), m.paint); tank.scale.set(1, 0.8, 1.5); tank.position.set(0, 0.74, 0.12); tank.castShadow = true; body.add(tank);
  body.add(box(0.3, 0.11, 0.6, m.seat, 0, 0.74, -0.4));
  body.add(box(0.24, 0.2, 0.3, m.dark, 0, 0.42, -0.02));
  body.add(rod(0.66, 0.035, m.chrome, 0.09, 0.5, half - 0.42, 0.34));
  body.add(rod(0.66, 0.035, m.chrome, -0.09, 0.5, half - 0.42, 0.34));
  body.add(rod(0.42, 0.03, m.chrome, 0, 0.9, half - 0.5, 0.3));
  body.add(box(0.62, 0.045, 0.05, m.chrome, 0, 1.02, half - 0.42));
  body.add(box(0.1, 0.09, 0.05, m.dark, 0.3, 1.02, half - 0.42));
  body.add(box(0.1, 0.09, 0.05, m.dark, -0.3, 1.02, half - 0.42));
  body.add(box(0.19, 0.13, 0.1, m.head, 0, 0.92, half - 0.3));
  body.add(box(0.15, 0.07, 0.06, m.tail, 0, 0.66, -half + 0.16));
  body.add(box(0.3, 0.03, 0.4, m.paint, 0, 0.88, half - 0.24));
  if (!lod) {
    const ex = rod(0.85, 0.055, m.chrome, 0.17, 0.34, -0.5, Math.PI / 2);
    body.add(ex);
    body.add(rod(0.06, 0.02, m.chrome, 0.22, 1.12, half - 0.42, 0, 0.4));
    body.add(rod(0.06, 0.02, m.chrome, -0.22, 1.12, half - 0.42, 0, -0.4));
    body.add(box(0.02, 0.09, 0.05, m.chrome, 0, 1.1, -half + 0.1));
  }
  const bar = new THREE.Group(); bar.position.set(0, 1.0, half - 0.44);
  bar.add(box(0.6, 0.045, 0.045, m.dark, 0, 0, 0));
  const speedo = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 16), m.chrome);
  speedo.rotation.x = Math.PI / 2; speedo.position.set(0, 0.05, -0.1); bar.add(speedo);
  interior.add(bar);
  interior.add(box(0.34, 0.16, 0.42, m.paint, 0, 0.82, 0.05));
  for (const sd of [-1, 1]) interior.add(box(0.03, 0.12, 0.03, m.chrome, sd * 0.26, 1.12, -0.14));
  root.userData = { paint: m.paint, tail: m.tail, head: m.head, rev: m.rev, wheels: [wf, wr], body, interior, steerWheel: bar, eye: new THREE.Vector3(0, 1.34, -0.28), wheelR: R, len: def.len, wid: def.wid, roofY: 1.1, front: half, back: -half };
  return root;
}

/* tuk-tuk: canopy over a bench, handlebars, one front wheel */
function buildTuk(def, colorHex, lod) {
  const m = partMats(colorHex || def.color), w = wheelMats();
  const root = new THREE.Group(), body = new THREE.Group(), interior = new THREE.Group();
  interior.visible = false; root.add(body, interior);
  const half = def.len / 2, W = def.wid, R = 0.25;
  const wf = wheelUnit(R, 0.09, 0, R, half - 0.26, w.tire, w.rim);
  const wr1 = wheelUnit(R, 0.11, W / 2 - 0.12, R, -half + 0.4, w.tire, w.rim);
  const wr2 = wheelUnit(R, 0.11, -W / 2 + 0.12, R, -half + 0.4, w.tire, w.rim);
  body.add(wf.piv, wr1.piv, wr2.piv);
  body.add(box(W * 0.8, 0.6, 0.86, m.paint, 0, 0.62, half - 0.5));
  body.add(box(W * 0.9, 0.48, 1.24, m.paint, 0, 0.5, -0.12));
  body.add(box(W * 0.9, 0.05, 1.26, m.dark, 0, 0.26, -0.12));
  body.add(box(W * 0.84, 0.44, 0.05, m.glass, 0, 1.06, half - 0.88));
  body.add(box(W * 0.96, 0.07, 1.92, m.paint, 0, 1.44, -0.16));
  body.add(box(W * 0.86, 0.09, 0.46, m.seat, 0, 0.72, -0.66));
  body.add(box(W * 0.86, 0.36, 0.05, m.seat, 0, 0.9, -0.9));
  body.add(box(0.48, 0.045, 0.045, m.chrome, 0, 1.02, half - 0.74));
  body.add(box(0.15, 0.11, 0.07, m.head, 0, 0.86, half - 0.08));
  body.add(box(0.13, 0.09, 0.05, m.tail, 0, 0.62, -half + 0.08));
  for (const sd of [-1, 1]) {
    body.add(box(0.06, 0.52, 0.06, m.chrome, sd * (W / 2 - 0.1), 1.16, -half + 0.35));
    body.add(box(0.05, 0.05, 1.7, m.paint, sd * (W / 2 - 0.03), 1.34, -0.2));
    if (!lod) body.add(box(0.04, 0.34, 0.9, m.paint, sd * (W / 2 - 0.01), 0.66, -0.35));
  }
  const bar = new THREE.Group(); bar.position.set(0, 1.0, half - 0.76);
  bar.add(box(0.46, 0.045, 0.045, m.dark, 0, 0, 0));
  interior.add(bar);
  interior.add(box(W * 0.9, 0.14, 0.1, m.paint, 0, 1.0, half - 0.86));
  interior.add(box(W * 0.9, 0.03, 1.4, m.paint, 0, 1.4, -0.2));
  root.userData = { paint: m.paint, tail: m.tail, head: m.head, rev: m.rev, wheels: [wf, wr1, wr2], body, interior, steerWheel: bar, eye: new THREE.Vector3(0, 1.2, -0.1), wheelR: R, len: def.len, wid: W, roofY: 1.46, front: half, back: -half };
  return root;
}

/* cargo tricycle: front cowl, single seat, open load bed at the back */
function buildTri(def, colorHex, lod) {
  const m = partMats(colorHex || def.color), w = wheelMats();
  const root = new THREE.Group(), body = new THREE.Group(), interior = new THREE.Group();
  interior.visible = false; root.add(body, interior);
  const half = def.len / 2, W = def.wid, R = 0.26;
  const wf = wheelUnit(R, 0.08, 0, R, half - 0.26, w.tire, w.rim);
  const wr1 = wheelUnit(R, 0.1, W / 2 - 0.1, R, -half + 0.42, w.tire, w.rim);
  const wr2 = wheelUnit(R, 0.1, -W / 2 + 0.1, R, -half + 0.42, w.tire, w.rim);
  body.add(wf.piv, wr1.piv, wr2.piv);
  body.add(box(0.36, 0.42, 0.78, m.paint, 0, 0.5, half - 0.42));
  body.add(box(0.44, 0.11, 0.5, m.seat, 0, 0.72, 0.2));
  body.add(box(0.5, 0.32, 0.05, m.glass, 0, 0.9, half - 0.34));
  body.add(box(W * 0.94, 0.5, 1.34, m.paint, 0, 0.46, -half + 0.78));
  body.add(box(W * 0.88, 0.05, 1.24, m.dark, 0, 0.24, -half + 0.78));
  body.add(box(W * 0.94, 0.32, 0.05, m.paint, 0, 0.68, -half + 0.12));
  body.add(box(0.44, 0.04, 0.04, m.chrome, 0, 1.0, half - 0.4));
  body.add(box(0.13, 0.1, 0.07, m.head, 0, 0.84, half - 0.06));
  body.add(box(0.11, 0.08, 0.05, m.tail, 0, 0.5, -half + 0.08));
  for (const sd of [-1, 1]) if (!lod) body.add(box(0.05, 0.28, 1.34, m.paint, sd * (W / 2 - 0.02), 0.66, -half + 0.78));
  const bar = new THREE.Group(); bar.position.set(0, 0.98, half - 0.42);
  bar.add(box(0.42, 0.045, 0.045, m.dark, 0, 0, 0));
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), m.chrome);
  sp.rotation.x = Math.PI / 2; sp.position.set(0, 0.04, -0.08); bar.add(sp);
  interior.add(bar);
  interior.add(box(0.4, 0.1, 0.3, m.paint, 0, 0.9, half - 0.5));
  root.userData = { paint: m.paint, tail: m.tail, head: m.head, rev: m.rev, wheels: [wf, wr1, wr2], body, interior, steerWheel: bar, eye: new THREE.Vector3(0, 1.14, 0.24), wheelR: R, len: def.len, wid: W, roofY: 1.0, front: half, back: -half };
  return root;
}


/* ---------------------------------------------------------------- traffic LOD bake */
/* A traffic car is ~38 separate meshes and they all move as one rigid body. Baking the shell
   into one geometry per material turns 38 draw calls into a handful. Two things are never
   touched: the wheels (they spin) and any material with a map (the merge drops UVs). The
   bake happens at the root of a traffic car (LOD only): those never animate their body. */
function mergePositions(list) {
  const pos = [], idx = [], nor = [];
  let off = 0, allNormals = true;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal;
    if (!n) allNormals = false;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setIndex(idx);
  // keep the source normals: recomputing them smooths the hard edges the car was modelled
  // with and shifts the shading. Only fall back when a part shipped without normals.
  if (allNormals && nor.length === pos.length) m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  else m.computeVertexNormals();
  return m;
}

function bakeBody(group, keep) {
  if (!group) return 0;
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const byMat = new Map(), drop = [];
  group.traverse((o) => {
    if (!o.isMesh || keep.has(o)) return;
    if (Array.isArray(o.material) || !o.material || o.material.map) return;
    const geo = o.geometry.clone();
    rel.multiplyMatrices(inv, o.matrixWorld);
    geo.applyMatrix4(rel);
    let l = byMat.get(o.material);
    if (!l) byMat.set(o.material, l = []);
    l.push(geo);
    drop.push(o);
  });
  if (!drop.length) return 0;
  for (const o of drop) if (o.parent) o.parent.remove(o);
  for (const [mat, geos] of byMat) {
    const m = new THREE.Mesh(mergePositions(geos), mat);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  return drop.length;
}

export function buildCar(def, colorHex, lod) {
  const root = buildCarInner(def, colorHex, lod);
  if (root && root.userData && root.userData.body) {
    try {
      const keep = new Set();
      const mark = (o) => { if (o && o.traverse) o.traverse((c) => keep.add(c)); };
      for (const w of (root.userData.wheels || [])) mark(w.piv || w);
      if (root.userData.steerWheel) mark(root.userData.steerWheel);
      if (root.userData.interior) mark(root.userData.interior);
      if (lod) {
        // a traffic car is one rigid body: bake the whole root
        bakeBody(root, keep);
      } else {
        // the player's car keeps its body group as the unit: the cockpit camera hides it with
        // body.visible = false, and the crash dents are added to it, so the bake stays inside
        bakeBody(root.userData.body, keep);
      }
    } catch (e) { /* a car that cannot be baked still drives */ }
  }
  return root;
}
