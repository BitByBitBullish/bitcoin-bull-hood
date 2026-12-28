// The long way home: down the avenue, down the hill, around the bend, through the gate, off the ramp and onto the end of the pier.
// s is how far along the road somebody is, and on the avenue it's simply x. lat is how far left of the middle.
import * as THREE from "three";
import { clamp } from "./core.js";
import { F, fit, thing } from "./kit.js";
import { dip, steep } from "./hill.js";
import { dockY, onDock } from "./pier.js";
const S = Math.sin, C = Math.cos, PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const MID = 18.05, FROM = 45, R = 8, A = R * PI / 2, B1 = -72, L2 = 1.95, STRAIGHT = B1 - A - L2 - A; // where the pier straight starts
export const sAt = (x) => STRAIGHT - (-88 - x), END = sAt(-106.4), RAMP = [-90.2, -93.0], LAND = -102.6; // sAt only counts on the pier
const flat = (x, z) => x > -47 ? -.14 : onDock(x, z) ? dockY(x) : -dip(x) - .14 * clamp((x + 78.6) / 1.2, 0, 1);
export function path(s, lat = 0) {
  let x, z, yaw = PI, q = B1 - s; if (q <= 0) { x = s; z = MID + lat; } else if (q < A) { const a = q / R, r = R - lat; x = B1 - r * S(a); z = MID + R - r * C(a); yaw = PI + a; } else if ((q -= A) < L2) { x = B1 - R + lat; z = MID + R + q; yaw = PI * 1.5; }
  else if ((q -= L2) < A) { const a = q / R, r = R + lat; x = -88 + r * C(a); z = 28 + r * S(a); yaw = PI * 1.5 - a; } else { x = -88 - (q - A); z = 36 + lat; }
  return { x, y: flat(x, z), z, yaw, fx: C(yaw), fz: -S(yaw) };
}
// up the ramp and through the air. how high, and how steep
export function hop(x) { if (x > RAMP[0] || x <= LAND) return [0, 0]; const k = 1.05 / (RAMP[0] - RAMP[1]), u = RAMP[1] - x; if (u < 0) return [(RAMP[0] - x) * k, k]; const w = RAMP[1] - LAND, c = (1.05 + k * w) / (w * w); return [1.05 + k * u - c * u * u, k - 2 * c * u]; }
const fw = V(0, 0, 0), up = V(0, 1, 0), sd = V(0, 0, 0), M4 = new THREE.Matrix4(), Z = V(0, 0, 1), Q = new THREE.Quaternion();
// puts somebody on the road the way the road lies there. turn is a little steering, nose is the nose up or down
export function put(o, p, turn = 0, nose = 0, lift = 0) {
  o.position.set(p.x, p.y + lift, p.z); const yaw = p.yaw + turn; up.set(p.x < -47 && !onDock(p.x, p.z) ? -steep(p.x) : 0, 1, 0).normalize(); fw.set(C(yaw), 0, -S(yaw)); fw.addScaledVector(up, -fw.dot(up)).normalize(); sd.crossVectors(fw, up); o.quaternion.setFromRotationMatrix(M4.makeBasis(fw, up, sd)); if (nose) o.quaternion.multiply(Q.setFromAxisAngle(Z, nose)); return Math.asin(clamp(fw.y, -1, 1)) + nose;
}
let all = null;
export function buildRun(scene, pay) { // the ramp, and a painted line at every halving. they only come out for the ride
  all = new THREE.Group(); all.visible = false; const [a, b] = RAMP, len = a - b, h = 1.05, slope = Math.atan2(h, len), L = Math.hypot(h, len), y0 = dockY(a), tilt = Math.atan(.045);
  const ramp = thing(g => { g.box("wood", L, .07, 2.1, "#b98a55", -len / 2, h / 2 + .03, 0, { rz: -slope }); for (let i = 0; i < 4; i++) g.box("paint", .16, .012, 2.1, i % 2 ? "#12141a" : "#f7931a", -len * (.18 + i * .22), h * (.18 + i * .22) + .076, 0, { rz: -slope }); for (const z of [-.95, .95]) { g.box("wood", .09, h, .09, "#6a4c2c", -len + .06, h / 2, z).box("wood", .09, h * .5, .09, "#6a4c2c", -len * .5, h * .25, z).box("wood", len, .08, .05, "#6a4c2c", -len / 2, .06, z); } g.face(1.9, .62, 260, (c, w, H) => { c.fillStyle = "#101216"; c.fillRect(0, 0, w, H); c.fillStyle = "#f7931a"; fit(c, "TO THE MOON. OR THE RIVER.", w / 2, H * .54, w * .92, H * .6, F.fat); }, -len - .02, h * .55, 0, { ry: -PI / 2, glow: .7 }); });
  ramp.position.set(a, y0, 36); ramp.rotation.z = tilt * 0; all.add(ramp);
  pay.slice(1).forEach((p, i) => { const s = FROM - (FROM - END) / pay.length * (i + 1), q = path(s), l = thing(g => { g.face(5.0, 1.25, 150, (c, w, H) => { c.fillStyle = "#f7931a"; c.fillRect(0, 0, w, H); for (let x = 0; x < w; x += H * .5) { c.fillStyle = "#12141a"; c.fillRect(x, 0, H * .25, H * .13); c.fillRect(x + H * .25, H * .87, H * .25, H * .13); } c.fillStyle = "#160b00"; fit(c, `HALVING: ${p} BTC`, w / 2, H * .53, w * .90, H * .62, F.fat); }, 0, .016, 0, { rx: -PI / 2, glow: .75 }); }); const o = new THREE.Group(); put(o, q); l.rotation.y = -PI / 2; o.add(l); all.add(o); });
  scene.add(all);
}
export const showRun = (on) => { if (all) all.visible = on; };
