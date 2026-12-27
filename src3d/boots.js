// 🥾 Timechains
import * as THREE from "three";
import * as BM from "./bootmodel.js";
import { bull, player } from "./play.js";
import { M, thing, F, fit, geo, drawBitcoin } from "./kit.js";
import { lamps, hit, solidBox } from "./city.js";
import { Npc, cast } from "./cast.js";
import { Person, ANIM, lowGeo, peopleMat } from "./people.js";
import { G } from "./core.js";
export const dev = BM;
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", BM_ = "Big Merc";
const BU = .088, LIFT = .42, X0 = -18, Z0 = 24.6, W = (lx, lz) => [X0 - lx, Z0 - lz]; // shop space to street space
ANIM.tcbrush = (p, g, t) => { ANIM.idle(p, g, t); const q = S(t * 6.4), slow = S(t * .5) > .75 ? .15 : 1; g[3] = .10; g[6] = -.05; g[7] = .34; g[9] = .10; g[10] = 1.16; g[11] = .35; g[12] = -.02 + q * .085 * slow; g[13] = 1.33 + C(t * 6.4) * .02 * slow; g[14] = .37 + q * .05 * slow; g[23] = g[24] = .8; };
ANIM.tcknit = (p, g, t) => { ANIM.sit(p, g, t); g[9] = .08 + S(t * 7) * .02; g[10] = .86; g[11] = .30; g[12] = -.08 - S(t * 7) * .02; g[13] = .87 + C(t * 7) * .015; g[14] = .31; g[7] = .30; g[6] = 0; g[23] = g[24] = .9; };
ANIM.tcsnooze = (p, g, t) => { ANIM.sit(p, g, t); g[3] = -.16; g[7] = .42; g[8] = .22; g[6] = 0; g[9] = -.07; g[10] = .74; g[11] = .15; g[12] = .07; g[13] = .69; g[14] = .17; g[15] = .16; g[17] = .66; g[18] = -.10; g[20] = .70; g[21] = g[22] = -.5; g[23] = g[24] = .9; };
ANIM.tcgene = (p, g, t) => { ANIM.sitfloor(p, g, t); g[3] = .06; g[9] = .20; g[10] = .48; g[11] = .36; g[12] = -.13; g[13] = .52 + (S(t * .6) > .8 ? .16 : 0); g[14] = .30; g[23] = g[24] = .9; g[7] = -.06; g[6] = S(t * .5) * .5; };
ANIM.tcsign = (p, g, t) => { ANIM.idle(p, g, t); g[12] = -.16; g[13] = 1.25 + S(t * 2) * .02; g[14] = .34; g[9] = .16; g[10] = 1.25 + S(t * 2) * .02; g[11] = .34; g[6] = S(t * .7) * .5; };
// freeze a dressed person in a pose, as plain still geometry, so a whole line of people is one drawing
export function still(list) {
  const P = [], N = [], K = [], R = [], I = [], v = V(0, 0, 0), n = V(0, 0, 0), a = V(0, 0, 0), m = new THREE.Matrix4(); let base = 0;
  for (const [look, anim, x, y, z, ry, o = {}] of list) { const p = new Person(look, { anim, phase: o.t || 1, h: o.h, w: o.w }); p.rate = 999; p.root.position.set(x, y, z); p.root.rotation.y = ry; p.over = o.over || null; p.update(1, o.t || 1); p.root.updateMatrixWorld(true); p.mesh.skeleton.update(); const g = lowGeo(p.mesh.geometry, o.cell || .020), A = g.attributes, bm = p.mesh.skeleton.boneMatrices, ix = g.index.array, map = new Int32Array(A.position.count).fill(-1);
    for (const i of ix) { if (map[i] < 0) { map[i] = base++; v.set(0, 0, 0); n.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = A.skinWeight.getComponent(i, k); if (!w) continue; m.fromArray(bm, A.skinIndex.getComponent(i, k) * 16); a.fromBufferAttribute(A.position, i).applyMatrix4(m); v.addScaledVector(a, w); a.fromBufferAttribute(A.normal, i).transformDirection(m); n.addScaledVector(a, w); } n.normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); R.push(A.aMR.getX(i), A.aMR.getY(i)); } I.push(map[i]); } p.mesh.skeleton.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setAttribute("aMR", new THREE.Float32BufferAttribute(R, 2)); g.setIndex(I); g.computeBoundingSphere(); const q = new THREE.Mesh(g, peopleMat); q.castShadow = q.receiveShadow = true; return q;
}
export const MERC = { head: "head_wide", skin: "#a86f48", hair: null, hat: "hat_beanie", hatC: "#d88a28", beard: 1, hairC: "#1c1410", top: "top_tee_big", topC: "#efe6d2", apron: "#4a2a16", gloves: "#f6f4ee", glasses: 1, chain: 1, pantC: "#26262c", shoeC: "#cf9a50", soleC: "#a8743a" };
export const LINE = [[{ head: "head_gran", skin: "#e2ad86", hair: "hair_bun", hairC: "#d8d4cc", top: "top_puffer", topC: "#7a3a8a", glasses: 1, pantC: "#3a3a40", shoeC: "#c86a8a" }, "tcknit"], [{ head: "head_wide", skin: "#7d4c2e", hair: null, hat: "hat_bucket", hatC: "#3f7a4a", stubble: .7, top: "top_puffer", topC: "#c8281c", pantC: "#26344f", shoeC: "#e8e6e0" }, "tcsnooze"]];
let gold, wires; export const T = { merc: null };
export function buildBoots(scene) {
  buildBoots.s = scene; const N = (...a) => { const n = new Npc(...a); scene.add(n.o); return n; };
  gold = new THREE.Mesh(BM.bootGeo("gold", "mid", "shoe"), M.chrome); gold.position.set(X0 + .77, .70, Z0 + 1.12); gold.scale.setScalar(.262); scene.add(gold);
  lamps.push({ x: -17.4, y: 2.75, z: 23.5, color: new THREE.Color("#ffb45e"), power: 30, reach: 9 }, { x: -18.8, y: 2.5, z: 26.4, color: new THREE.Color("#ffb868"), power: 4, reach: 6 }); hit("boots", X0, 2.0, 25.0, 3.4, 2.0, 1.0);
  // Big Merc at his counter, brushing the same boot since this afternoon
  const m = T.merc = N("merc", "Big Merc", MERC, ...W(2.42, -3.18), PI, "tcbrush", ["Look with your eyes. Your eyes got no fingerprints."], { fixed: true, h: 1.10, w: 1.20, noLook: true, y: 0 }); const bt = new THREE.Mesh(BM.bootGeo("wheat", "plain", "shoe"), M.paint); bt.scale.setScalar(.052); bt.rotation.set(.2, -PI / 2, .1); m.boot = bt; m.p.hold(bt, "L", [-.12, -.10, .05]); m.brush = thing(b => { b.soft("wood", .052, .026, .15, .010, "#8a5028", 0, 0, 0); for (let i = 0; i < 5; i++) b.box("paint", .046, .030, .024, "#f0e2c0", 0, -.026, -.056 + i * .028); }); m.p.hold(m.brush, "R", [.02, -.10, .02]);
  // the line
  const z0 = N("gene", "Gene in the tent", { head: "head_long", skin: "#f0c6a4", hair: null, hat: "hat_beanie", hatC: "#2a4a8a", beard: 1, hairC: "#8a7a68", top: "top_hoodie", topC: "#6a5a3a", pantC: "#4a4438", shoeC: "#d8d4c8" }, ...W(.72, 2.52), PI, "tcgene", ["I been here since block zero. January 3rd, 2009. It was cold.", "I don't even like boots. I like being first.", "Mailman knows me. I get a gas bill here.", "I leave the line, I lose the spot. I missed two weddings. One was mine."], { fixed: true, y: .03 }); z0.o.position.y = .03;
  const pt = N("pete", "Spot Price Pete", { head: "head_lean", skin: "#c98f66", hair: "hair_slick", hairC: "#1c1410", stache: 1, top: "top_puffer", topC: "#f0b42a", chain: 1, pants: "pants_slim", pantC: "#1c1d22", shoeC: "#e8e6e0" }, ...W(-.42, 2.30), PI, "tcsign", ["Second in line! For sale! That's the spot price!", "I don't want the boots. I want the SPREAD.", "Spot's 2,100 sats. Futures, I sell you my cousin's spot Tuesday.", "I sold this spot nine times. I just get back in line."], { fixed: true }); const sg = thing(b => { b.box("wood", .54, .40, .012, "#b08450", 0, 0, 0).face(.53, .39, 420, (c, w, h) => { c.fillStyle = "#c89a62"; c.fillRect(0, 0, w, h); c.fillStyle = "#1a0e06"; fit(c, "MY SPOT", w / 2, h * .22, w * .8, h * .26, F.tag); c.fillStyle = "#a01c14"; fit(c, "2,100 SATS", w / 2, h * .50, w * .92, h * .30, F.tag); c.fillStyle = "#1a0e06"; fit(c, "(IT'S SECOND)", w / 2, h * .78, w * .8, h * .17, F.tag); }, 0, 0, .008, { glow: .18 }); }); sg.position.set(0, 1.33 - 1.27, .40); pt.p.bone("chest").add(sg); pt.sign = sg;
  const crowd = still([[...LINE[0], ...[W(-1.30, 2.30)].flatMap(([x, z]) => [x, 0, z]), PI], [...LINE[1], ...[W(-2.02, 2.16)].flatMap(([x, z]) => [x, 0, z]), PI - .15]]); scene.add(crowd); T.crowd = crowd; for (const n of [z0, pt]) n.hi = lowGeo(n.p.mesh.geometry, .017), n.p.mesh.geometry = n.hi; m.hi = lowGeo(m.p.mesh.geometry, .017); m.p.mesh.geometry = m.hi;
  solidBox(X0 + .75, Z0 - 2.25, 1.95, .42, 0, 1.2);
  // shoes over the wire, because somebody always does that
  wires = thing(b => { const a = V(...[W(-3.3, .3)].flatMap(([x, z]) => [x, 5.0, z])), c = V(-20, 4.42, 22.6), at = (k) => a.clone().lerp(c, k).add(V(0, -S(k * PI) * .34, 0)); b.tube("paint", Array.from({ length: 11 }, (_, i) => at(i / 10)), .012, "#0c0d10", 14, 4); [[.26, "wheat", .035], [.46, "orange", .035], [.68, "party", .035]].forEach(([k, st, s], i) => { const p = at(k); for (const g of [-1, 1]) { const L = .34 + (g > 0 ? .10 : 0) + i * .05; b.box("paint", .007, L, .007, BM.STYLES[st].lace, p.x + g * .02, p.y - L / 2, p.z).shape("paint", BM.bootGeo(st, "low", "shoe"), "#ffffff", p.x + g * .05, p.y - L - .15, p.z, { s, ry: i * 1.3 + g * .7, rx: .35, glow: .08 }); } }); }, "bootwire"); scene.add(wires);
}
import * as BS from "./bootset.js";
export { BS };
export function stepBoots(dt, t) { gold.rotation.y = t * .5; BS.stepWall(dt); }
export async function boots() { }
export function test(style, q, kind, x, y, z, ry, s) { const m = new THREE.Mesh(BM.bootGeo(style, q, kind), BM.bootMat(style, kind, 2048)); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; buildBoots.s.add(m); return m; }
const on = { style: null, m: [], up: 0 };
export function put(style, q = "hero") {
  if (!on.m.length) on.m = bull.legs.map((l, i) => { const m = new THREE.Mesh(); m.position.y = -(5.2 + LIFT) * BU; m.scale.setScalar(BU); m.castShadow = m.receiveShadow = true; l.add(m); return m; });
  bull.legs.forEach((l, i) => { l.children[1].visible = l.children[2].visible = !style; on.m[i].visible = !!style; if (style) { on.m[i].geometry = BM[i ? 'bootGeo' : 'bootGeoR'](style, q, "bull"); on.m[i].material = on.mat = on.mat && on.style === style ? on.mat : BM.bootMat(style, "bull", 2048); } on.style = style; });
  const want = style ? LIFT * BU : 0; if (on.up !== want) { bull.body.children.forEach(c => { c.position.y += want - on.up; }); on.up = want; }
}
