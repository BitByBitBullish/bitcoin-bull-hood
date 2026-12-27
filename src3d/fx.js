// Sparks, smoke, steam, confetti, fireworks. All drawn in two calls.
import * as THREE from "three";
import { haloTex, geo } from "./kit.js";
const MAX = 520; let glowM, softM, chipM; const parts = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), C = new THREE.Color(), E = new THREE.Euler();
export function buildFx(scene) {
  const mk = (g, m, n) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; i.setColorAt(0, C.set("#fff")); i.renderOrder = 6; scene.add(i); return i; };
  glowM = mk(geo.plane(), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), MAX); softM = mk(geo.plane(), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .16 }), MAX); chipM = mk(new THREE.BoxGeometry(1, .08, .6), new THREE.MeshStandardMaterial({ roughness: .5 }), MAX);
}
const r = (a) => (Math.random() - .5) * 2 * a;
function add(p) { if (parts.length >= MAX) parts.shift(); parts.push({ t: 0, g: 0, drag: 0, grow: 0, rot: Math.random() * 6, spin: r(6), ...p }); }
export const fx = {
  spark(p, col = "#ffd27a", n = 14, sp = 2.4, size = .10) { for (let i = 0; i < n; i++) add({ k: 0, x: p.x + r(.12), y: p.y + r(.12), z: p.z + r(.12), vx: r(sp), vy: Math.random() * sp * 1.1, vz: r(sp), g: 4.5, s: size * (.6 + Math.random()), life: .5 + Math.random() * .6, c: col }); },
  smoke(p, col = "#c8ccd8", n = 2, size = .16, up = .5, life = 1.8) { for (let i = 0; i < n; i++) add({ k: 1, x: p.x + r(.05), y: p.y + r(.04), z: p.z + r(.05), vx: r(.16), vy: up * (.7 + Math.random() * .6), vz: r(.16), s: size, grow: size * 2.2, life: life * (.7 + Math.random() * .5), c: col }); },
  dust(p, n = 8) { for (let i = 0; i < n; i++) add({ k: 1, x: p.x + r(.4), y: p.y + .1, z: p.z + r(.4), vx: r(1.2), vy: .5 + Math.random() * .6, vz: r(1.2), drag: 2, s: .35, grow: 1.1, life: .8 + Math.random() * .5, c: "#8a8276" }); },
  chips(p, cols, n = 26, sp = 3.4) { for (let i = 0; i < n; i++) add({ k: 2, x: p.x + r(.3), y: p.y + r(.2), z: p.z + r(.3), vx: r(sp), vy: 1.5 + Math.random() * sp, vz: r(sp), g: 5, drag: 1.3, s: .09 + Math.random() * .05, life: 1.6 + Math.random() * 1.2, c: cols[i % cols.length] }); },
  confetti(x, z, n = 90) { const cols = ["#f7931a", "#ffd27a", "#ffffff", "#39d353", "#3ab8ff", "#ff5a8a"]; for (let i = 0; i < n; i++) add({ k: 2, x: x + r(9), y: 5 + Math.random() * 6, z: z + r(7), vx: r(.8), vy: -.6, vz: r(.8), g: 1.6, drag: .9, s: .17 + Math.random() * .08, life: 5 + Math.random() * 2, c: cols[i % 6] }); },
  firework(x, y, z, col) { for (let i = 0; i < 42; i++) { const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), q = 5.5 + Math.random() * 1.8; add({ k: 0, x, y, z, vx: Math.sin(b) * Math.cos(a) * q, vy: Math.cos(b) * q, vz: Math.sin(b) * Math.sin(a) * q, g: 2.2, drag: 1.1, s: 1.25, hot: 3.2, life: 1.5 + Math.random() * .8, c: i % 5 ? col : '#ffffff' }); } add({ k: 0, x, y, z, vx: 0, vy: 0, vz: 0, s: 13, hot: 1.4, life: .32, c: col }); },
  puff(x, y, z, vx, vy, vz, c, s, grow, life, drag = 0) { add({ k: 1, x, y, z, vx, vy, vz, c, s, grow, life, drag }); }, // big smoke with somewhere to go
  flash(p) { add({ k: 0, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, s: 2.6, life: .16, c: "#ffffff" }); },
  steam(p) { add({ k: 1, x: p.x + r(.15), y: p.y, z: p.z + r(.15), vx: .18 + r(.10), vy: 1.0 + Math.random() * .5, vz: r(.12), s: .3, grow: .75, life: 2.6 + Math.random(), c: "#aeb6c8" }); },
  stars(p) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add({ k: 0, x: p.x + Math.cos(a) * .5, y: p.y, z: p.z + Math.sin(a) * .5, vx: Math.cos(a) * .7, vy: .5, vz: Math.sin(a) * .7, s: .28, life: .9, c: "#ffe04a" }); } },
  water(p, dir, n = 12) { for (let i = 0; i < n; i++) add({ k: 0, x: p.x, y: p.y, z: p.z, vx: dir.x + r(.7), vy: 1 + Math.random() * 1.2, vz: dir.z + r(.7), g: 6, s: .07, life: .6, c: "#7ab8ff" }); }
};
export function stepFx(dt, cam) {
  const n = [0, 0, 0], im = [glowM, softM, chipM]; for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; } p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k === 2 && p.y < .03) { p.y = .03; p.vx = p.vz = 0; p.spin = 0; } const f = p.t / p.life, m = im[p.k]; let s = p.s + p.grow * p.t; if (p.k === 0) s *= 1 - f * f; if (p.k === 2) { p.rot += p.spin * dt; Q.setFromEuler(E.set(p.rot, p.rot * .7, p.rot * 1.3)); s *= f > .8 ? (1 - f) * 5 : 1; } else Q.copy(cam.quaternion); M4.compose(S.set(p.x, p.y, p.z), Q, new THREE.Vector3(s, s, s)); m.setMatrixAt(n[p.k], M4); C.set(p.c); if (p.k === 0) C.multiplyScalar(1.6 * (p.hot || 1) * (1 - f)); if (p.k === 1) C.multiplyScalar((1 - f) * Math.min(1, p.t * 5) * .9); m.setColorAt(n[p.k], C); n[p.k]++; }
  im.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
}
