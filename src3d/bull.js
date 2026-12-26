// The gold Ooga bull. Same parts and same sizes as BitByBitBullish's published character,
// melted into one smooth body, with real gold, a linked chain and the real coin.
import * as THREE from "three";
import { staticGeo } from "./models.js";
const see = (m) => m; // the bull never fades, everything else does
import { drawBitcoin } from "./kit.js";

export const U = 0.088; // one Ooga unit in metres
export function bitcoinTexture(size = 256, face = "#f7931a", glyph = "#fff", bg = null) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const c = cv.getContext("2d"); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, size, size); } drawBitcoin(c, size / 2, size / 2, size / 2, face, glyph);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function coinMesh(r = .25, bright = 1) { // a gold coin with the mark on both sides
  const g = new THREE.Group(), rim = new THREE.MeshStandardMaterial({ color: "#ffb52e", roughness: .22, metalness: 1, emissive: "#ff9a1a", emissiveIntensity: .25 * bright }), f = new THREE.MeshStandardMaterial({ map: coinMesh.t || (coinMesh.t = bitcoinTexture(256, "#f7a42a", "#fff6dc", "#f7a42a")), roughness: .3, metalness: .75, emissive: "#ff9a1a", emissiveIntensity: .30 * bright });
  const e = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .16, 40), rim); e.rotation.x = Math.PI / 2; const lip = new THREE.TorusGeometry(r * .94, r * .055, 8, 40); g.add(e); for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r * .90, 40), f); d.position.z = s * r * .085; if (s < 0) d.rotation.y = Math.PI; const l = new THREE.Mesh(lip, rim); l.position.z = s * r * .08; g.add(d, l); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function buildBull() {
  const gold = see(new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: .82, roughness: .27, clearcoat: .6, clearcoatRoughness: .18, envMapIntensity: 1.25, emissive: "#ff9a20", emissiveIntensity: .035 }), null, "gold"), leather = see(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05 }), null, "lea"), trim = see(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .3, emissive: "#ff7a10", emissiveIntensity: .35 }), null, "trim");
  gold.userData.key = "gold"; const root = new THREE.Group(), body = new THREE.Group(), tint = (t) => { t.lerp(new THREE.Color("#ffcf6a"), .10); };
  root.add(body); const M = (n, m, x, y, z, p, sx = 1) => { const q = new THREE.Mesh(M.c[n] || (M.c[n] = staticGeo(n, m === gold ? tint : null)), m); q.scale.set(U * sx, U, U); q.position.set(x * U, y * U, z * U); q.castShadow = q.receiveShadow = true; p.add(q); return q; }; M.c = {};
  const torso = new THREE.Group(); body.add(torso); M("rb_torso", gold, 0, 5, 0, torso); M("rb_cloth", leather, 0, 5, 0, torso); M("rb_trim", trim, 0, 5, 0, torso);
  const legs = [], arms = [], fore = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 2 * U, 5.2 * U, 0); body.add(hip); M("rb_leg", gold, 0, 0, 0, hip); M("rb_boot", leather, 0, 0, 0, hip); M("rb_toe", trim, 0, 0, 0, hip); legs.push(hip);
    const sh = new THREE.Group(); sh.position.set(s * 5.6 * U, 13.9 * U, 0); sh.rotation.z = s * .07; torso.add(sh); M("rb_arm", gold, 0, 0, 0, sh, s); const el = new THREE.Group(); el.position.set(0, -4.5 * U, 0); sh.add(el); M("rb_fore", gold, 0, 0, 0, el, s); arms.push(sh); fore.push(el);
  }
  const head = new THREE.Group(); head.position.y = 15 * U; torso.add(head); M("rb_head", gold, 0, 0, 0, head);
  const eyes = [], eyeM = new THREE.MeshStandardMaterial({ color: "#ff9a1f", emissive: "#ff7a00", emissiveIntensity: 1.5, roughness: .1 }), pup = new THREE.MeshStandardMaterial({ color: "#120802", roughness: .05 }), glint = new THREE.MeshBasicMaterial({ color: "#fff" });
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 1.95 * U, 3.85 * U, 3.25 * U); const a = new THREE.Mesh(new THREE.SphereGeometry(.74 * U, 20, 14), eyeM); a.scale.z = .55; const b = new THREE.Mesh(new THREE.SphereGeometry(.34 * U, 14, 10), pup); b.position.z = .34 * U; b.scale.z = .4; const c = new THREE.Mesh(new THREE.SphereGeometry(.10 * U, 8, 6), glint); c.position.set(.12 * U, .14 * U, .47 * U); e.add(a, b, c); head.add(e); eyes.push(e); }
  // chain: real links, alternating, following the same path as the published bull
  const link = new THREE.TorusGeometry(.42 * U, .13 * U, 6, 12), lm = new THREE.MeshStandardMaterial({ color: "#ffd768", roughness: .16, metalness: 1, envMapIntensity: 1.6, emissive: "#ff9a20", emissiveIntensity: .06 }), N = 50, im = new THREE.InstancedMesh(link, lm, N), at = (a) => { const f = Math.max(0, Math.cos(a)), k = Math.max(0, -Math.cos(a)); return new THREE.Vector3(Math.sin(a) * 4.55 * U, (14.05 - f * f * 2.65 + k * .75) * U, (Math.cos(a) * 3.62 + .55 + f * f * .55 - k * .72) * U); };
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, p = at(a), t = at(a + .02).sub(at(a - .02)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), t).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? Math.PI / 2 + .4 : .4)); im.setMatrixAt(i, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1.35, .95, 1))); } im.castShadow = true; im.frustumCulled = false; torso.add(im);
  const pendant = new THREE.Group(); pendant.position.set(0, 11.2 * U, 4.75 * U); const pc = coinMesh(1.78 * U, 1.1); pc.position.y = -1.55 * U; pc.rotation.x = -.08; pendant.add(pc); torso.add(pendant);
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 8.4 * U, -3.0 * U); body.add(tail); const tp = []; for (let i = 0; i <= 12; i++) { const t = i / 12; tp.push(new THREE.Vector3(Math.sin(t * 2.05) * .72 * U, -t * 6.4 * U, -Math.sin(t * Math.PI) * 1.5 * U)); }
  const tm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tp), 24, .34 * U, 9), new THREE.MeshStandardMaterial({ color: "#c98a2e", metalness: .8, roughness: .3 })); const tf = new THREE.Mesh(new THREE.SphereGeometry(.95 * U, 12, 10), new THREE.MeshStandardMaterial({ color: "#2a1a08", roughness: .9 })); tf.scale.set(.85, 1.6, .85); tf.position.set(.64 * U, -6.6 * U, 0); tail.add(tm, tf); tail.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const hand = new THREE.Object3D(); hand.position.set(0, -4.9 * U, .5 * U); hand.rotation.x = Math.PI / 2; fore[1].add(hand); const handL = new THREE.Object3D(); handL.position.copy(hand.position); handL.rotation.x = Math.PI / 2; fore[0].add(handL); const mouth = new THREE.Object3D(); mouth.position.set(.9 * U, -.8 * U, 6.9 * U); head.add(mouth); const crown = new THREE.Object3D(); crown.position.set(0, 8.2 * U, .1 * U); head.add(crown);
  return { root, body, torso, head, arms, fore, legs, tail, pendant, hand, handL, mouth, crown, eyes, eyeM, gold };
}
