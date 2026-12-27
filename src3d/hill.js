// The west end: the avenue runs downhill to the river, and the far city steps aside so you can see the water.
import * as THREE from "three";
import { TILE, F } from "./kit.js";
import { solidRound } from "./city.js";
import { TUN, tunnel, dock, onDock, dockY } from "./pier.js";
const PI = Math.PI;
// how far the ground drops at this x. flat until the last shop, then down to the water
export const dip = (x) => { const u = -47 - x; return u <= 0 ? 0 : u < 6 ? .02 * u * u : .24 * (Math.min(u, 31) - 3); };
export const steep = (x) => { const u = -47 - x; return u <= 0 || u >= 31 ? 0 : u < 6 ? .04 * u : .24; };
export const shoreY = (x, z) => { if (onDock(x, z)) return dockY(x); if (x < -86) return -7.6 + .045 * (-86 - x); const s = x > -78 ? Math.min(1, Math.max(0, (z - 13.05) / .3)) * Math.min(1, Math.max(0, (21.35 - z) / .3)) : 0; return -.14 * s - dip(x); };
const CUT = [-47, -48.5, -50, -51.5, -53, -58, -64, -71, -78, -86];
export function hill(g, { board, T, TT, HDR, lamp }) {
  const strip = (mat, z0, z1, y, col, x0 = -47, x1 = -86) => { const xs = [x0, ...CUT.filter(x => x < x0 && x > x1), x1], p = [], n = [], ix = []; xs.forEach((x, i) => { p.push(x, y - dip(x), z0, x, y - dip(x), z1); n.push(0, 1, 0, 0, 1, 0); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix.map((_, i) => ix[i - i % 3 + 2 - i % 3])); const t = TILE[mat] || 1; g.add(mat, q, new THREE.Matrix4(), col, 0, (x, y_, z) => [x / t, -z / t]); };
  strip("asphalt", 13.35, 21.05, -.14, "#33343a", -47, -78); strip("walk", 10.6, 13.2, .001, "#8f8d88"); strip("walk", 21.2, 25, .001, "#8f8d88"); strip("walk", 13.2, 21.2, .001, "#8f8d88", -78); strip("stone", 13.19, 13.35, .005, "#a8a49a", -47, -78); strip("stone", 21.05, 21.21, .005, "#a8a49a", -47, -78);
  // the faces of the curbs, and the step where the street ends, so nothing shines through from behind
  const riser = (z, s) => { const xs = CUT.filter(x => x >= -78), p = [], n = [], ix = []; xs.forEach((x, i) => { p.push(x, .006 - dip(x), z, x, -.16 - dip(x), z); n.push(0, 0, s, 0, 0, s); if (i) { const k = i * 2; s > 0 ? ix.push(k, k - 2, k - 1, k, k - 1, k + 1) : ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix); g.add("stone", q, new THREE.Matrix4(), "#a8a49a", 0, (x, y) => [x / 2.4, y / 2.4]); }; riser(13.35, 1); riser(21.05, -1); g.box("stone", .16, .22, 7.9, "#a8a49a", -78, -.105 - dip(-78), 17.2);
  const r = .24, ry = (x) => -dip(x); for (let x = -54.5; x > -78; x -= 3.4) g.box("paint", 1.7, .008, .12, "#d8b24a", x, ry(x) - .13, 17.72, { rz: Math.atan(r) });
  // stone walls that hold the hill up, lamps going down, and the rail at the water
  for (const [a, b] of [[-50, -56], [-56, -62], [-62, TUN.x1 + .4], [TUN.x0 - .4, -82], [-82, -86.4]]) { const h = dip(b) + 1.7, m = (a + b) / 2; g.box("stone", a - b, h, .5, "#7d766c", m, .9 - h / 2, 10.3); } g.box("stone", 36.6, .16, .7, "#968f84", -68.2, .95, 10.3);
  tunnel(g, strip, { board, T, TT, HDR, lamp }); dock(g, { board, T, TT, HDR, lamp });
  for (let i = 0; i < 4; i++) for (const z of [11.2, 23.9]) { const x = -54.5 - i * 8.6 - (z > 20 ? 4 : 0), y = ry(x); if (x < -85 || (z < 20 && x < TUN.x1 + 1 && x > TUN.x0 - 1)) continue; g.cyl("metal", .06, .10, 4.4, "#1f2a26", x, y + 2.2, z, { n: 7 }).sph("paint", .22, "#ffe2b0", x, y + 4.6, z, { glow: 5, n: 8 }).halo(x, y + 4.6, z, 1.7, HDR("#ffb45e", .3), { ry: PI / 2 }); solidRound(x, z, .16, 3); lamp(x, y + 4.2, z, "#ffbe72", 32, 12); }
  for (const [z0, z1] of [[-3, 32.5], [39.5, 71]]) { const l = z1 - z0, m = (z0 + z1) / 2; g.box("stone", .5, 2.2, l, "#6d675e", -86.1, -7.2, m).box("metal", .07, .07, l, "#23302b", -85.8, -5.75, m).box("metal", .05, .05, l, "#23302b", -85.8, -6.2, m); for (let z = z0; z <= z1 + .1; z += l / Math.round(l / 3)) g.box("metal", .07, 1.1, .07, "#23302b", -85.8, -6.3, z); }
  // a small park on the slope, bare trees and all
  strip("paint", 25, 61, -.02, "#223026"); strip("walk", 25, 60.7, .004, "#8f8d88", -78); strip("walk", 34.4, 37.6, .004, "#8f8d88", -52, -78); g.box("stone", 40, 9, .6, "#5a544c", -66.5, -4.2, 61); for (const [x, z, s] of [[-54.5, 30.5, 1], [-62, 41.5, 1.2], [-70.5, 42.5, 1.1], [-55.5, 43, 1.1], [-66, 50, 1.2], [-75, 50, 1.1], [-58.5, 53, 1.25], [-72, 57, 1], [-52.5, 36.8, .9]]) { const y = -dip(x); solidRound(x, z, .4, 3); g.cyl("paint", .12, .2, 2.6 * s, "#2c221c", x, y + 1.3 * s, z, { n: 6 }); for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, r = (i % 3) * .52 * s; g.sph("paint", (1.25 - (i % 4) * .13) * s, ["#33452f", "#3c5236", "#2c3d2a"][i % 3], x + Math.cos(a) * r, y + (3.1 + (i % 5) * .42) * s, z + Math.sin(a) * r, { n: 11, sy: .82 }); } }
  // the sign at the corner
  g.cyl("metal", .045, .05, 3.0, "#7a828c", -30.70, 1.5, 12.1, { n: 8 }); board(g, -30.6, 2.72, 12.1, 1.55, .92, { ry: PI / 2, d: .04, bg: "#5a3a1e", px: 190, glow: .55, border: "#f2e8d0", draw: TT(T("HUDSON RIVER", "#fff", F.ui, .27, .22), T("BROOKLYN BRIDGE*", "#ffe0a0", F.ui, .24, .47), T("*WRONG RIVER. RIGHT BRIDGE.", "#fff", F.ui, .145, .70), T("DON'T TELL NOBODY.", "#fff", F.ui, .145, .86)) });
}
// the far city makes room: nothing stands in the river, and the roofs on the way to it stay low
export const openWest = (far) => far.filter(b => { const [x, z] = b, a = Math.atan2(z - 27, 15 - x) * 57.3; if (x < -66 && z < 190) return false; if (z === 29.5 && x < -44) return false; if (z === 5.2 && x < -50) return false; if (z < 20 && x < -40 && a > -26) { if (x < -50) return false; b[3] = Math.min(b[3], 14.5); } if (z > 34 && x < -10 && a > 0 && a < 42) b[3] = Math.min(b[3], 9.5 + (Math.abs(x * 7.3 + z) % 4)); return true; });

