// Walking, tapping, bumping into things, and finding a way around them.
import * as THREE from "three";
import { solids, hits, groundY } from "./city.js";
import { npcs } from "./cast.js";
const V = (x, z) => new THREE.Vector3(x, 0, z);
// The block, the street down to the river, the park on the hill with the walk along the water, the pier, and the wide end of the pier.
const LAND = [[-29.2, 35.2, -13.3, 23.9], [-50.8, -28.9, 11.95, 23.9], [-85.1, -50.6, 11.2, 60], [-111.7, -85.0, 33.35, 38.65], [-111.7, -99.25, 27.8, 44.2]], ALL = { x0: -112, x1: 35.2, z0: -13.3, z1: 60 }, R0 = .55;
const inside = (x, z) => LAND.some(r => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
// the closest place that is his to walk on
export function tame(x, z) { if (inside(x, z)) return { x, z }; let b = null, bd = 1e9; for (const r of LAND) { const px = Math.min(r[1], Math.max(r[0], x)), pz = Math.min(r[3], Math.max(r[2], z)), d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = { x: px, z: pz }; } } return b; }
// and where the camera may float
export const camIn = (x, z) => x > -28.8 ? x < 36.5 && z > -13.7 && z < 24.3 : x > -49.9 ? z > 11.4 && z < 24.3 : x > -86.6 ? z > 10.9 && z < 60.4 : x > -150 && z > -10 && z < 80;
const loc = (s, x, z) => { const c = Math.cos(s.ry || 0), q = Math.sin(s.ry || 0), dx = x - s.x, dz = z - s.z; return [dx * c - dz * q, dx * q + dz * c]; };
function gap(s, x, z) { if (s.r !== undefined) return Math.hypot(x - s.x, z - s.z) - s.r; const [a, b] = loc(s, x, z), dx = Math.abs(a) - s.hx, dz = Math.abs(b) - s.hz; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); }
export const blocked = (x, z, pad = R0) => { if (!inside(x, z)) return true; for (const s of solids) if (!s.off && gap(s, x, z) < pad) return true; return false; };
// push a round body out of every wall it touches
export function collide(p, r = R0) {
  let hit = null; const home = tame(p.x, p.z); p.x = home.x; p.z = home.z;
  for (let k = 0; k < 3; k++) for (const s of solids) {
    if (s.off) continue; if (s.r !== undefined) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m) { const q = d || .001; p.x = s.x + dx / q * m; p.z = s.z + dz / q * m; hit = s; } continue; }
    const [a, b] = loc(s, p.x, p.z), qx = Math.max(-s.hx, Math.min(s.hx, a)), qz = Math.max(-s.hz, Math.min(s.hz, b)); let dx = a - qx, dz = b - qz, d = Math.hypot(dx, dz), nx, nz; if (d > r) continue;
    if (d > 1e-4) { nx = qx + dx / d * r; nz = qz + dz / d * r; } else { const px = s.hx - Math.abs(a), pz = s.hz - Math.abs(b); if (px < pz) { nx = (Math.sign(a) || 1) * (s.hx + r); nz = b; } else { nx = a; nz = (Math.sign(b) || 1) * (s.hz + r); } }
    const c = Math.cos(s.ry || 0), q = Math.sin(s.ry || 0); p.x = s.x + nx * c + nz * q; p.z = s.z - nx * q + nz * c; hit = s;
  } return hit;
}
// ---------- walking map ----------
const ST = .5, NX = Math.ceil((ALL.x1 - ALL.x0) / ST) + 1, NZ = Math.ceil((ALL.z1 - ALL.z0) / ST) + 1; let map = null; const cx = (i) => ALL.x0 + i * ST, cz = (j) => ALL.z0 + j * ST;
export function bakeMap() { map = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = cx(i), z = cz(j); map[j * NX + i] = blocked(x, z, R0 + .02) ? 1 : blocked(x, z, R0 + .42) ? 2 : 0; } }
const cell = (x, z) => [Math.min(NX - 1, Math.max(0, Math.round((x - ALL.x0) / ST))), Math.min(NZ - 1, Math.max(0, Math.round((z - ALL.z0) / ST)))];
export function nearestFree(x, z) { if (!blocked(x, z)) return V(x, z); for (let r = .3; r < 9; r += .3) for (let a = 0; a < 20; a++) { const nx = x + Math.cos(a / 20 * 6.283) * r, nz = z + Math.sin(a / 20 * 6.283) * r; if (!blocked(nx, nz)) return V(nx, nz); } const q = tame(x, z); return V(q.x, q.z); }
const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / .28)); for (let k = 0; k <= n; k++) if (blocked(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, R0 + .03)) return false; return true; };
export function findPath(from, to) {
  if (clear(from, to)) return [to]; let [si, sj] = cell(from.x, from.z), [gi, gj] = cell(to.x, to.z); const free = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && map[j * NX + i] !== 1; const near = (i, j) => { if (free(i, j)) return [i, j]; for (let r = 1; r < 8; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && free(i + a, j + b)) return [i + a, j + b]; return [i, j]; }; [si, sj] = near(si, sj); [gi, gj] = near(gi, gj);
  const g = new Float32Array(NX * NZ).fill(1e9), par = new Int32Array(NX * NZ).fill(-1), done = new Uint8Array(NX * NZ), heap = []; const push = (f, k) => { let i = heap.length; heap.push([f, k]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, k]; }, pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return top; };
  const S = sj * NX + si, E = gj * NX + gi; g[S] = 0; push(0, S); while (heap.length) { const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === E) break; const i = k % NX, j = (k / NX) | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const ni = i + a, nj = j + b; if (!free(ni, nj) || (a && b && (!free(ni, j) || !free(i, nj)))) continue; const q = nj * NX + ni, c = g[k] + Math.hypot(a, b) * (map[q] === 2 ? 1.5 : 1); if (c < g[q]) { g[q] = c; par[q] = k; push(c + Math.hypot(gi - ni, gj - nj), q); } } }
  if (par[E] < 0 && E !== S) return null; const pts = [to]; for (let k = E; k >= 0 && k !== S; k = par[k]) pts.push(V(cx(k % NX), cz((k / NX) | 0))); pts.push(V(from.x, from.z)); pts.reverse(); const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clear(pts[a], pts[b])) b--; out.push(pts[b]); a = b; } return out;
}
// ---------- what did the finger touch ----------
function rayBox(o, d, h) { const c = Math.cos(h.ry || 0), s = Math.sin(h.ry || 0), px = o.x - h.x, py = o.y - h.y, pz = o.z - h.z, ox = px * c - pz * s, oz = px * s + pz * c, dx = d.x * c - d.z * s, dz = d.x * s + d.z * c; let t0 = 0, t1 = 1e9; for (const [p, q, e] of [[ox, dx, h.hx], [py, d.y, h.hy], [oz, dz, h.hz]]) { if (Math.abs(q) < 1e-7) { if (Math.abs(p) > e) return -1; continue; } let a = (-e - p) / q, b = (e - p) / q; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1; } return t0; }
export function touch(ray) {
  const o = ray.origin, d = ray.direction; let best = { t: 1e9, kind: "ground" }; if (d.y < -.002) { const t = -o.y / d.y; best.t = Math.max(0, t); best.x = o.x + d.x * t; best.z = o.z + d.z * t; }
  if (d.x < 0 && (o.x < -40 || (best.x ?? -99) < -46) || o.x < -46) { best = { t: 1e9, kind: "ground" }; for (let s = 1; s < 150; s += .4) { const x = o.x + d.x * s, z = o.z + d.z * s; if (o.y + d.y * s <= groundY(x, z)) { best = { t: s, kind: "ground", x, z }; break; } } } // on the hill the ground is not flat
  if (best.x === undefined) { const l = Math.hypot(d.x, d.z) || 1; best.x = o.x + d.x / l * 24; best.z = o.z + d.z / l * 24; } // the sky: then he just goes that way
  let wall = null; for (const s of solids) { if (s.off || (s.h || 0) < 2.5 || Math.min(s.hx ?? 9, s.hz ?? 9) < .12) continue; /* you can click through a chain link fence */ const t = rayBox(o, d, { x: s.x, y: s.h / 2, z: s.z, hx: s.r ?? s.hx, hy: s.h / 2, hz: s.r ?? s.hz, ry: s.ry }); if (t > .3 && t < (wall ? wall.t : 1e9) && (s.r === undefined)) wall = { t }; }
  if (wall && wall.t < best.t) best = { t: wall.t, kind: "ground", x: o.x + d.x * wall.t, z: o.z + d.z * wall.t };
  let hb = null; for (const h of hits) { if (h.id === "court") continue; const t = rayBox(o, d, h); if (t >= 0 && t < best.t + .12 && (!hb || t < hb.t)) hb = { t, kind: "spot", id: h.id, h }; }
  for (const n of npcs) { if (n.off || !n.o.visible) continue; const low = ["sitfloor", "crouch", "shake", "sit"].includes(n.p.anim), t = rayBox(o, d, { x: n.pos.x, y: n.pos.y + (low ? .65 : .95), z: n.pos.z, hx: .34, hy: low ? .65 : .95, hz: .34, ry: 0 }); if (t >= 0 && t < best.t + .4 && (!hb || t < hb.t + (hb.kind === "spot" ? .6 : 0))) hb = { t, kind: "npc", npc: n }; }
  if (hb) { hb.x = best.x; hb.z = best.z; } return hb || best;
}
// keep the camera out of buildings
export function camFree(x, y, z) { for (const s of solids) { if (s.off || (s.h || 0) < 6 || s.r !== undefined) continue; if (y < s.h && gap(s, x, z) < .35) return false; } return true; }
export { groundY };
