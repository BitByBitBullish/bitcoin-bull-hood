// Rob's good Ooga bull, ported from ~/workspace/oogaboogaland/src/characters/bitbybitbullish.js
// Same proportions, colors and part layout (u units from the source), rebuilt as smooth 3D.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const U = 0.088; // one Ooga unit in metres; bull stands about 2.3 m to the horn tips
export const COL = {
  GOLD: 0xf2ac3d, GOLD_LT: 0xffd36b, GOLD_PALE: 0xffe6a3, GOLD_DK: 0xc07f26,
  BRONZE: 0x8a5a20, DARK: 0x2a1a08, ORANGE: 0xf7931a, MUZZLE: 0xf7c66e, INNER: 0xd98a44
};
const mats = {};
export function mat(color, rough = 0.55, metal = 0.25) {
  const k = color + "/" + rough + "/" + metal;
  if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal,
    emissive: color, emissiveIntensity: metal > 0.3 ? 0.16 : 0.05 });
  return mats[k];
}
// bevelBox from the source: w,h,d and offset all in u units, front is +z
export function bb(w, h, d, color, x, y, z, bevel, rough, metal) {
  const r = Math.min((bevel || Math.min(w, h, d) * 0.22) * U, Math.min(w, h, d) * U * 0.49);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w * U, h * U, d * U, 3, Math.max(r, 0.004)), mat(color, rough, metal));
  m.position.set(x * U, y * U, z * U);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// smooth ellipsoid in u units (rx,ry,rz radii) — the Ooga voxel blocks, melted round
export function ell(rx, ry, rz, color, x, y, z, rough = 0.42, metal = 0.45) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat(color, rough, metal));
  m.scale.set(rx * U, ry * U, rz * U);
  m.position.set(x * U, y * U, z * U);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function cap(r, len, color, x, y, z, rough = 0.45, metal = 0.4) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r * U, len * U, 6, 16), mat(color, rough, metal));
  m.position.set(x * U, y * U, z * U);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function tube(points, radiusFn, colorFn, rings = 24, segs = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, rings, 1, segs, false);
  // taper + vertex colors along the tube
  const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), p = new THREE.Vector3(), center = new THREE.Vector3();
  const per = segs + 1;
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.min(rings, Math.floor(i / per)), t = ring / rings;
    curve.getPointAt(t, center);
    p.fromBufferAttribute(pos, i).sub(center).multiplyScalar(radiusFn(t)).add(center);
    pos.setXYZ(i, p.x, p.y, p.z);
    c.set(colorFn(t)); colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 }));
  m.castShadow = true;
  return m;
}
export function bitcoinTexture(size = 256, face = "#f7931a", glyph = "#ffffff") {
  // Accurate Bitcoin logo drawn as vector paths: orange #F7931A circle,
  // white B, two vertical strokes extending above and below, slight tilt.
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const c = cv.getContext("2d");
  c.fillStyle = face; c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, 7); c.fill();
  const u = size / 100;
  c.save();
  c.translate(size / 2, size / 2);
  c.rotate(14 * Math.PI / 180);
  c.fillStyle = glyph;
  // two vertical strokes, extending past the B top and bottom
  c.fillRect(-13 * u, -36 * u, 6.2 * u, 72 * u);
  c.fillRect(-1.5 * u, -36 * u, 6.2 * u, 72 * u);
  // B body: stem plus two bowls, counter holes punched with face color
  c.beginPath();
  c.moveTo(-20 * u, -29 * u);
  c.lineTo(4 * u, -29 * u);
  c.bezierCurveTo(17 * u, -29 * u, 23 * u, -21 * u, 23 * u, -13 * u);
  c.bezierCurveTo(23 * u, -6 * u, 18 * u, -1.5 * u, 12 * u, 0);
  c.bezierCurveTo(20 * u, 1.5 * u, 26 * u, 7 * u, 26 * u, 15 * u);
  c.bezierCurveTo(26 * u, 24 * u, 18 * u, 29 * u, 5 * u, 29 * u);
  c.lineTo(-20 * u, 29 * u);
  c.closePath(); c.fill();
  c.fillStyle = face;
  c.beginPath();
  c.moveTo(-8 * u, -18.5 * u); c.lineTo(3 * u, -18.5 * u);
  c.bezierCurveTo(9 * u, -18.5 * u, 12 * u, -15.5 * u, 12 * u, -12.5 * u);
  c.bezierCurveTo(12 * u, -9.5 * u, 9 * u, -6.5 * u, 3 * u, -6.5 * u);
  c.lineTo(-8 * u, -6.5 * u); c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(-8 * u, 5 * u); c.lineTo(5 * u, 5 * u);
  c.bezierCurveTo(11.5 * u, 5 * u, 15 * u, 8.5 * u, 15 * u, 12.5 * u);
  c.bezierCurveTo(15 * u, 16.5 * u, 11.5 * u, 19.5 * u, 5 * u, 19.5 * u);
  c.lineTo(-8 * u, 19.5 * u); c.closePath(); c.fill();
  c.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function coinPendant() {
  // coinFace(u, 1.68, 0.34, GOLD, BRONZE) from the source
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.68 * U, 1.68 * U, 0.68 * U, 36), mat(COL.GOLD_LT, 0.3, 0.7));
  disc.rotation.x = Math.PI / 2; disc.castShadow = true;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.66 * U, 36),
    new THREE.MeshStandardMaterial({ map: bitcoinTexture(256, "#d79a35", "#5a3812"), transparent: true, roughness: 0.35, metalness: 0.55 }));
  face.position.z = 0.36 * U;
  g.add(disc, face);
  return g;
}

export function buildBull() {
  const { GOLD, GOLD_LT, GOLD_PALE, GOLD_DK, BRONZE, DARK, ORANGE, MUZZLE, INNER } = COL;
  const root = new THREE.Group();          // feet on the ground, faces +z
  const body = new THREE.Group(); root.add(body);

  // ---- legs (source gear leg: gold-dk thigh, dark hoof boot, orange toe line) ----
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 2.0 * U, 5.2 * U, 0); body.add(hip);
    hip.add(cap(1.85, 2.6, GOLD_DK, 0, -2.3, 0));
    hip.add(ell(1.75, 1.5, 1.85, GOLD, 0, -1.1, 0.1));
    hip.add(bb(3.2, 1.1, 3.4, GOLD, 0, -3.9, 0.25, 0.4));
    hip.add(bb(3.7, 1.7, 5.4, DARK, 0, -4.55, 0.75, 0.5, 0.7, 0.05));       // hoof boot
    hip.add(bb(3.7, 0.55, 0.7, ORANGE, 0, -4.05, 3.25, 0.2));              // orange toe line
    legs.push(hip);
  }

  // ---- torso (source dress torso voxel 9 wide, 10 tall, 6 deep, base at y=5u) ----
  const torso = new THREE.Group(); torso.position.y = 5 * U; body.add(torso);
  torso.add(ell(4.6, 5.3, 3.15, GOLD, 0, 5.1, 0));                        // big round torso
  torso.add(ell(4.85, 2.5, 3.3, GOLD, 0, 8.6, 0));                        // chest/shoulders mass
  torso.add(ell(1.75, 1.55, 0.85, GOLD_LT, -2.05, 7.9, 2.85));            // pecs
  torso.add(ell(1.75, 1.55, 0.85, GOLD_LT, 2.05, 7.9, 2.85));
  torso.add(bb(2.6, 0.62, 0.55, ORANGE, -2.05, 6.35, 3.2, 0.24));
  torso.add(bb(2.6, 0.62, 0.55, ORANGE, 2.05, 6.35, 3.2, 0.24));
  torso.add(ell(1.25, 1.25, 0.55, 0xd98f2e, -1.6, 4.6, 2.95));            // abs
  torso.add(ell(1.25, 1.25, 0.55, 0xd98f2e, 1.6, 4.6, 2.95));
  torso.add(bb(9.2, 1.5, 6.2, DARK, 0, 3.55, 0, 0.45));                    // belt
  for (const x of [-3, -1, 1, 3]) torso.add(bb(0.85, 0.85, 0.4, ORANGE, x, 3.55, 3.15, 0.18));
  torso.add(bb(9.1, 3.4, 6.1, BRONZE, 0, 1.55, 0, 0.7));                   // loincloth block
  torso.add(bb(3.15, 3.35, 0.72, DARK, 0, 1.55, 3.12, 0.42));              // front flap
  torso.add(bb(3.35, 0.52, 0.82, ORANGE, 0, 3.12, 3.18, 0.2));
  torso.add(bb(1.15, 0.52, 0.82, ORANGE, 0, 0.28, 3.24, 0.2));
  for (let i = -3; i <= 3; i++) {                                          // fringe teeth
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.55 * U, 1.5 * U, 4), mat(DARK, 0.8, 0));
    tooth.position.set(i * 1.28 * U, -0.55 * U, 2.9 * U); tooth.rotation.x = Math.PI; tooth.rotation.y = Math.PI / 4;
    tooth.castShadow = true; torso.add(tooth);
  }
  // shoulders + neck (source extras)
  for (const s of [-1, 1]) {
    torso.add(ell(2.0, 1.55, 2.5, GOLD_DK, s * 4.85, 9.55, 0));
    torso.add(ell(1.7, 0.95, 2.15, GOLD, s * 4.9, 10.45, 0.08));
  }
  torso.add(ell(2.9, 1.15, 2.1, GOLD_DK, 0, 10.65, -0.35));

  // ---- arms (source gear arm: big fist, dark wrist band, gold-dk forearm, gold upper) ----
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 5.6 * U, 13.9 * U, 0); body.add(sh);
    sh.add(ell(2.35, 2.1, 2.35, GOLD, 0, -1.5, 0));                        // deltoid
    sh.add(cap(1.8, 2.2, GOLD, 0, -3.2, 0));                               // upper arm
    sh.add(cap(1.65, 2.0, GOLD_DK, 0, -5.9, 0));                           // forearm
    sh.add(bb(3.5, 1.0, 3.5, DARK, 0, -7.5, 0, 0.35));                     // wrist band
    sh.add(ell(2.25, 2.0, 2.25, GOLD, 0, -9.6, 0.15));                     // big fist
    sh.add(ell(1.8, 1.45, 0.7, GOLD_LT, 0, -9.6, 2.1));
    sh.rotation.z = s * 0.07;
    arms.push(sh);
  }

  // ---- chain + pendant (source extras, exact path) ----
  const chainPts = [];
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2, front = Math.max(0, Math.cos(a));
    chainPts.push(new THREE.Vector3(Math.sin(a) * 4.35 * U, (13.95 - front * front * 2.35) * U, (Math.cos(a) * 3.45 + 0.55) * U));
  }
  body.add(tube(chainPts, () => 0.39 * U, (t) => Math.floor(t * 28) % 2 ? GOLD_PALE : GOLD, 72, 8));
  const pendant = coinPendant();
  pendant.position.set(0, 10.35 * U, 4.28 * U);
  body.add(pendant);

  // ---- tail (source extras path) ----
  const tailPts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    tailPts.push(new THREE.Vector3(Math.sin(t * 2.05) * 0.72 * U, (8.55 - t * 6.55) * U, (-3.05 - Math.sin(t * Math.PI) * 1.35) * U));
  }
  const tail = new THREE.Group(); tail.position.set(0, 8.55 * U, -3.05 * U);
  const tailMesh = tube(tailPts.map(p => p.clone().sub(tail.position)), (t) => (0.46 - t * 0.2) * U, () => GOLD_DK, 28, 8);
  tail.add(tailMesh);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.95 * U, 12, 10), mat(DARK, 0.85, 0));
  tuft.scale.set(0.85, 1.5, 0.85); tuft.position.set(0.64 * U, -6.4 * U, -0.03 * U); tuft.castShadow = true;
  tail.add(tuft);
  body.add(tail);

  // ---- head (source headgear, exact parts; head origin at y=15u) ----
  const head = new THREE.Group(); head.position.y = 15 * U; body.add(head);
  head.add(ell(4.05, 4.1, 3.55, GOLD, 0, 3.5, -0.2));                     // round skull
  head.add(ell(3.3, 1.5, 3.1, GOLD_DK, 0, 7.1, 0.05));                     // crown
  head.add(ell(2.5, 1.05, 2.6, GOLD, 0, 7.95, 0.15));
  head.add(ell(1.8, 0.62, 1.25, BRONZE, 0, 8.55, 0.35));                  // hair tuft
  head.add(ell(1.35, 2.1, 1.5, GOLD, 0, 3.15, 3.5));                      // nose bridge
  head.add(ell(3.25, 1.95, 1.75, GOLD, 0, 0.55, 4.35));                   // wide muzzle
  head.add(ell(2.95, 1.7, 1.25, MUZZLE, 0, 0.55, 5.55));
  head.add(ell(2.6, 1.45, 0.8, 0xf2b95c, 0, 0.62, 6.35));
  head.add(bb(3.25, 0.55, 0.72, GOLD_LT, 0, 1.82, 6.72, 0.3));
  head.add(bb(2.65, 0.48, 0.52, BRONZE, 0, -0.92, 6.92, 0.2));             // mouth
  head.add(bb(3.7, 1.25, 2.7, GOLD_DK, 0, -1.72, 3.65, 0.48));             // jaw
  for (const s of [-1, 1]) {
    // horn: exact source tube path + color bands
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push(new THREE.Vector3(
        s * (2.75 + Math.sin(t * Math.PI * 0.58) * 4.9) * U,
        (7.05 + t * 1.15 + Math.sin(t * Math.PI) * 0.55 + t * t * 5.15) * U,
        (-0.55 + Math.sin(t * Math.PI) * 0.35) * U));
    }
    head.add(tube(pts, (t) => (1.32 - t * 1.13) * U,
      (t) => t < 0.28 ? BRONZE : t < 0.58 ? GOLD_DK : t < 0.86 ? GOLD : GOLD_PALE, 40, 12));
    const ear = ell(2.05, 0.95, 0.62, GOLD_DK, s * 4.9, 5.8, -0.25); ear.rotation.z = s * -0.16; head.add(ear);
    const inner = ell(1.4, 0.55, 0.3, INNER, s * 5.0, 5.8, 0.34); inner.rotation.z = s * -0.16; head.add(inner);
    const brow = bb(2.55, 0.62, 0.72, BRONZE, s * 1.95, 4.72, 3.62, 0.24); brow.rotation.z = s * 0.18; head.add(brow);
    head.add(ell(1.15, 1.7, 2.1, GOLD_DK, s * 3.3, 1.55, 2.0));            // cheek
    head.add(bb(1.15, 0.78, 0.55, DARK, s * 1.42, 0.72, 6.98, 0.34));      // nostril
    const smile = bb(1.15, 0.42, 0.48, BRONZE, s * 1.72, -0.72, 6.82, 0.18); smile.rotation.z = s * -0.38; head.add(smile);
    // orange glowing eye under the brow (look.eyeColor #ff9a1f, eyeGlow 0.55)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.62 * U, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xff9a1f, emissive: 0xff7a00, emissiveIntensity: 0.85, roughness: 0.25 }));
    eye.position.set(s * 1.95 * U, 3.85 * U, 3.35 * U); eye.scale.z = 0.55;
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.3 * U, 12, 10), mat(0x140a02, 0.3, 0));
    pupil.position.set(s * 1.95 * U, 3.85 * U, 3.72 * U); pupil.scale.z = 0.4;
    head.add(pupil);
  }
  // held item anchor in the right fist + cigarette anchor at the muzzle
  const handAnchor = new THREE.Object3D(); handAnchor.position.set(0, -10.6 * U, 1.2 * U); arms[1].add(handAnchor);
  const mouthAnchor = new THREE.Object3D(); mouthAnchor.position.set(1.6 * U, -0.7 * U, 7.1 * U); head.add(mouthAnchor);

  return { root, body, head, arms, legs, tail, pendant, handAnchor, mouthAnchor };
}
