// The west end: the avenue runs downhill to the river, and the far city steps aside so you can see the water.
import * as THREE from "three";
import { TILE, F } from "./kit.js";
const PI = Math.PI;
// how far the ground drops at this x. flat until the last shop, then down to the water
export const dip = (x) => { const u = -47 - x; return u <= 0 ? 0 : u < 6 ? .02 * u * u : .24 * (Math.min(u, 31) - 3); };
const CUT = [-47, -48.5, -50, -51.5, -53, -58, -64, -71, -78, -86];
export function hill(g, { board, T, TT, HDR }) {
  const strip = (mat, z0, z1, y, col, x0 = -47, x1 = -86) => { const xs = CUT.filter(x => x <= x0 && x >= x1), p = [], n = [], ix = []; xs.forEach((x, i) => { p.push(x, y - dip(x), z0, x, y - dip(x), z1); n.push(0, 1, 0, 0, 1, 0); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix.map((_, i) => ix[i - i % 3 + 2 - i % 3])); const t = TILE[mat] || 1; g.add(mat, q, new THREE.Matrix4(), col, 0, (x, y_, z) => [x / t, -z / t]); };
  strip("asphalt", 13.35, 21.05, -.14, "#33343a", -47, -78); strip("walk", 10.6, 13.2, .001, "#8f8d88"); strip("walk", 21.2, 25, .001, "#8f8d88"); strip("walk", 13.2, 21.2, .001, "#8f8d88", -78); strip("stone", 13.19, 13.35, .005, "#a8a49a", -47, -78); strip("stone", 21.05, 21.21, .005, "#a8a49a", -47, -78);
  const r = .24, ry = (x) => -dip(x); for (let x = -54.5; x > -78; x -= 3.4) g.box("paint", 1.7, .008, .12, "#d8b24a", x, ry(x) - .13, 17.72, { rz: Math.atan(r) });
  // stone walls that hold the hill up, lamps going down, and the rail at the water
  for (let x = -50; x > -86; x -= 6) { const h = dip(x - 3) + 1.1, m = x - 3; g.box("stone", 6, h, .5, "#7d766c", m, .9 - h / 2, 10.3).box("stone", 6.1, .16, .7, "#968f84", m, .95, 10.3); }
  for (let i = 0; i < 4; i++) for (const z of [11.2, 23.9]) { const x = -54.5 - i * 8.6 - (z > 20 ? 4 : 0), y = ry(x); if (x < -85) continue; g.cyl("metal", .06, .10, 4.4, "#1f2a26", x, y + 2.2, z, { n: 7 }).sph("paint", .22, "#ffe2b0", x, y + 4.6, z, { glow: 5, n: 8 }).halo(x, y + 4.6, z, 1.7, HDR("#ffb45e", .3), { ry: PI / 2 }); }
  g.box("stone", .5, 2.2, 74, "#6d675e", -86.1, -7.2, 34).box("metal", .07, .07, 74, "#23302b", -85.8, -5.75, 34).box("metal", .05, .05, 74, "#23302b", -85.8, -6.2, 34); for (let i = 0; i < 25; i++) g.box("metal", .07, 1.1, .07, "#23302b", -85.8, -6.3, -2 + i * 3);
  // a small park on the slope, bare trees and all
  strip("paint", 25, 61, -.02, "#223026"); g.box("stone", 40, 9, .6, "#5a544c", -66.5, -4.2, 61); for (const [x, z, s] of [[-55, 29, 1], [-61, 35, 1.2], [-69, 28.5, 1.1], [-76, 37, 1.3], [-82, 30, 1], [-66, 44, 1.2], [-79, 47, 1.1]]) { const y = -dip(x); g.cyl("paint", .12, .2, 2.6 * s, "#2c221c", x, y + 1.3 * s, z, { n: 6 }).sph("paint", 1.7 * s, "#33452f", x, y + 3.7 * s, z, { n: 7, sy: .9 }).sph("paint", 1.2 * s, "#3c5236", x + .9, y + 4.6 * s, z + .5, { n: 7 }); }
  // the sign at the corner
  g.cyl("metal", .045, .05, 3.0, "#7a828c", -30.6, 1.5, 12.1, { n: 8 }); board(g, -30.6, 2.72, 12.1, 1.55, .92, { ry: PI / 2, d: .04, bg: "#5a3a1e", px: 190, glow: .55, border: "#f2e8d0", draw: TT(T("HUDSON RIVER", "#fff", F.ui, .27, .22), T("BROOKLYN BRIDGE*", "#ffe0a0", F.ui, .24, .47), T("*WRONG RIVER. RIGHT BRIDGE.", "#fff", F.ui, .145, .70), T("DON'T TELL NOBODY.", "#fff", F.ui, .145, .86)) });
}
// the far city makes room: nothing stands in the river, and the roofs on the way to it stay low
export const openWest = (far) => far.filter(b => { const [x, z] = b, a = Math.atan2(z - 27, 15 - x) * 57.3; if (x < -66 && z < 190) return false; if (z === 29.5 && x < -44) return false; if (z === 5.2 && x < -50) return false; if (z < 20 && x < -40 && a > -26) { if (x < -50) return false; b[3] = Math.min(b[3], 14.5); } if (z > 34 && x < -10 && a > 0 && a < 42) b[3] = Math.min(b[3], 9.5 + (Math.abs(x * 7.3 + z) % 4)); return true; });

