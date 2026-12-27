// The player: the gold bull, how he moves, how he poses, and where the camera sits.
import * as THREE from "three";
import { buildBull, coinMesh } from "./bull.js";
import { G, $, clamp, lerp, angDiff, wait, say, bubble, toast, closeTalk, ease, tween, meter } from "./core.js";
import { collide, findPath, nearestFree, blocked, camFree, BOUND } from "./world.js";
import { groundY, solids } from "./city.js";
import { npcs } from "./cast.js";
import { P } from "./props.js";
import { U } from "./gfx.js";
import { fx } from "./fx.js";
import { sfx } from "./audio.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const camera = new THREE.PerspectiveCamera(50, 1, .12, 420);
export const player = { pos: V(0, 0, 9.2), vel: V(0, 0, 0), ry: Math.PI, speed: 0, path: [], then: null, pose: null, poseT: 0, charge: 0, cool: 0, ride: null, y: null, stuck: 0, ph: 0, ring: null };
export let bull = null; export const items = {}; export const view = { yaw: 0, pitch: .20, dist: 6.4, dragT: -9, shot: null, pos: V(0, 4, 18), tgt: V(0, 1.8, 8), fov: 50, shake: 0, cut: true, up: 0 };
export function initBull(scene) { bull = buildBull(); bull.root.scale.setScalar(1.14); scene.add(bull.root); const r = new THREE.Mesh(new THREE.RingGeometry(.34, .46, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.05, .2), transparent: true, opacity: .9, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.visible = false; r.renderOrder = 7; scene.add(r); player.ring = r; const h = r.clone(); h.material = r.material.clone(); h.material.opacity = .5; scene.add(h); player.hover = h; }
// ---------- camera shots ----------
export function shot(px, py, pz, tx, ty, tz, fov = 46, cut = false) { view.shot = { p: V(px, py, pz), t: V(tx, ty, tz), fov }; const a = view.pos, d = view.shot.p.clone().sub(a), h = V(player.pos.x, player.pos.y + 1.9, player.pos.z), k = clamp(h.clone().sub(a).dot(d) / (d.lengthSq() || 1), 0, 1); if (cut || (k > .02 && k < .98 && a.clone().addScaledVector(d, k).distanceTo(h) < 1.7) || d.length() > 16) view.cut = true; }
export function freeCam(cut = false) { if (view.shot) { const s = view.shot; view.yaw = Math.atan2(view.pos.x - player.pos.x, view.pos.z - player.pos.z); view.pitch = .20; view.dist = 6.4; } view.shot = null; if (cut) view.cut = true; }
// two shot of the bull and somebody, from the clearest side
// is a lamp post or a tree trunk between the lens and them (a tall phone screen stands further back)
const post = (x, z, tx, tz) => { const k0 = innerWidth / innerHeight < .8 ? -.45 : -.05, dx = tx - x, dz = tz - z, l = dx * dx + dz * dz || 1; return solids.some(q => { if (q.r === undefined || (q.h || 0) < 4 || q.off) return false; const k = ((q.x - x) * dx + (q.z - z) * dz) / l; return k > k0 && k < .92 && Math.hypot(x + dx * k - q.x, z + dz * k - q.z) < q.r + .22; }); };
export function twoShot(o, h = 1.5, dist = 4.6) { const a = player.pos, b = o, mx = lerp(a.x, b.x, .60), mz = lerp(a.z, b.z, .60), base = Math.atan2(b.x - a.x, b.z - a.z); let best = null, bs = 1e9; for (const off of [1.38, -1.38, 1.65, -1.65, 1.1, -1.1, 2.0, -2.0]) for (const dd of [dist, dist * .82]) { const y = base + Math.PI + off, x = mx + Math.sin(y) * dd, z = mz + Math.cos(y) * dd; let s = Math.abs(Math.abs(off) - 1.38) * 2 + (dd < dist ? .5 : 0) + Math.abs(angDiff(y, view.yaw)) * .35; if (x < BOUND.x0 - .3 || x > BOUND.x1 + 1.5 || z < BOUND.z0 - .1 || z > BOUND.z1 + .5) s += 9; for (let k = 0; k < 7; k++) { const q = k / 8; if (!camFree(x + (mx - x) * q, 2, z + (mz - z) * q)) s += 5; if (blocked(x + (mx - x) * q, z + (mz - z) * q, 0)) s += .5; } for (const w of [a, b]) if (post(x, z, w.x, w.z)) s += 2.6; if (s < bs) { bs = s; best = [x, z]; } } shot(best[0], (o.y || 0) + h + .62, best[1], mx, h, mz, 44); }
export function face(x, z) { player.want = Math.atan2(x - player.pos.x, z - player.pos.z); }
export const headPos = () => bull.head.getWorldPosition(V(0, 0, 0));
export const mouthPos = () => bull.mouth.getWorldPosition(V(0, 0, 0));
// ---------- walking ----------
export function stop() { player.path = []; player.then = null; player.ring.visible = false; }
export function goTo(x, z, then = null, faceAt = null) { const d = nearestFree(x, z); if (Math.hypot(d.x - player.pos.x, d.z - player.pos.z) < .35) { stop(); if (faceAt) face(...faceAt); if (then) then(); return true; } const p = findPath(player.pos, d); if (!p) return false; player.path = p; player.then = then; player.faceAt = faceAt; player.stuck = 0; player.ring.position.set(d.x, groundY(d.x, d.z) + .05, d.z); player.ring.visible = true; view.shot && freeCam(); return true; }
export const walkTo = (x, z, faceAt) => new Promise(r => { if (!goTo(x, z, r, faceAt)) { player.pos.set(x, groundY(x, z), z); if (faceAt) face(...faceAt); r(); } });
// one story at a time, and it always hands control back
export async function run(name, fn) { if (G.busy) return; stop(); G.busy = name; document.body.classList.add("busy"); player.vel.set(0, 0, 0); try { await fn(); } catch (e) { console.error("scene " + name, e); } closeTalk(); player.pose = null; player.ride = null; player.y = null; hold(null); if (meter.on) { meter.on = false; $("meter").classList.remove("show"); } G.busy = null; document.body.classList.remove("busy"); player.y = null; freeCam(); }
export function hold(m, left = false) { const h = left ? bull.handL : bull.hand; h.clear(); if (!left) bull.handL.clear(); if (m) { m.scale.multiplyScalar(1.35); m.position.y += .17; h.add(m); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); } return m; }
// ---------- body language ----------
// tp tr ty, hp hy hr, aLx aLz eL, aRx aRz eR, lL lR, by bp  (R is the main hand)
const KEYS = ["tp", "tr", "ty", "hp", "hy", "hr", "aLx", "aLz", "eL", "aRx", "aRz", "eR", "lL", "lR", "by", "bp"], cur = Object.fromEntries(KEYS.map(k => [k, 0]));
const S = Math.sin, C = Math.cos;
const POSE = {
  dance(o, t) { const b = t * 4.8; o.by = Math.abs(S(b)) * .10; o.tr = S(b * .5) * .16; o.ty = S(b * .5) * .35; o.hp = S(b) * .16; o.hr = S(b * .5) * -.2; o.aLx = -1.5 + S(b) * .5; o.aRx = -1.5 - S(b) * .5; o.eL = o.eR = -1.1; o.aLz = -.35; o.aRz = .35; o.lL = Math.max(0, S(b * .5)) * -.5; o.lR = Math.max(0, -S(b * .5)) * -.5; },
  ball(o, t) { o.aLx = o.aRx = -1.02; o.eL = o.eR = -.55; o.aLz = .22; o.aRz = -.22; o.hp = .06; o.by = S(t * 2) * .01; }, wind(o, t) { o.aLx = o.aRx = -2.05; o.eL = o.eR = -.9; o.aLz = .22; o.aRz = -.22; o.by = -.06; o.tp = -.06; o.hp = -.1; }, shoot(o) { o.aLx = o.aRx = -2.75; o.eL = -.1; o.eR = .0; o.by = .16; o.tp = .05; o.hp = -.2; },
  eat(o, t) { o.aRx = -.80 + S(t * 5) * .06; o.eR = -.84; o.aRz = -.46; o.hp = .06 + S(t * 9) * .06; }, drink(o, t) { o.aRx = -.92; o.eR = -.98 + S(t * 6) * .03; o.aRz = -.46; o.hp = -.26 + S(t * 6) * .03; o.tp = -.08; }, offer(o, t) { o.aRx = -1.15; o.eR = -.45; o.hp = .05; }, smoke(o, t) { const k = S(t * 1.3) > 0 ? 1 : 0; o.aRx = -.9 - .66 * k; o.eR = -1.0 - .3 * k; o.aRz = -.42 * k; o.hp = -.06 - .1 * (1 - k); o.tr = .03; },
  rub(o, t) { o.aLx = -2.0 + S(t * 6) * .12; o.aRx = -2.0 - S(t * 6) * .12; o.eL = o.eR = -.35; o.hp = -.18; o.tp = .12; o.by = S(t * 6) * .01; }, balls(o, t) { o.bp = .34; o.aLx = o.aRx = -1.45 + S(t * 3) * .03; o.eL = o.eR = -.25; o.aLz = .12; o.aRz = -.12; o.hp = -.42; o.hy = .55; o.lL = o.lR = -.30; o.by = -.12; }, ring(o, t) { o.aRx = -2.3 + S(t * 22.6) * .20; o.eR = -.5; o.hp = -.15 + S(t * 22.6) * .03; o.by = Math.abs(S(t * 11.3)) * .03; }, cheer(o, t) { o.aLx = o.aRx = -2.8 + S(t * 11) * .16; o.eL = o.eR = -.25; o.aLz = -.25; o.aRz = .25; o.by = Math.abs(S(t * 7)) * .22; o.hp = -.3; },
  spray(o, t) { o.aRx = -1.6 + S(t * 2.6) * .55; o.eR = -.25; o.aRz = S(t * 3.4) * .5; o.ty = S(t * 3.4) * .15; }, dice(o, t) { o.aRx = -1.25; o.eR = -1.15 + S(t * 26) * .18; o.aRz = -.2; o.bp = .12; o.hp = .12; }, toss(o) { o.aRx = -1.35; o.eR = -.05; o.bp = .28; o.hp = .1; }, warm(o, t) { o.aLx = -1.2 + S(t * 4) * .05; o.aRx = -1.2 - S(t * 4) * .05; o.eL = o.eR = -.25; o.tp = .12; o.hp = .1; }, freeze(o, t) { o.aLx = o.aRx = -2.45; o.eL = o.eR = -1.7; o.aLz = .35; o.aRz = -.35; o.hr = S(t * 26) * .06; o.hp = .22; o.tr = S(t * 24) * .02; }, sit(o, t) { o.lL = o.lR = -1.35; o.aLx = o.aRx = -.6; o.eL = o.eR = -.5; o.hy = S(t * .6) * .25; }, stand(o, t) { o.hy = S(t * .8) * .2; }, climb(o, t) { const b = S(t * 7); o.aLx = -2.3 + b * .5; o.aRx = -2.3 - b * .5; o.eL = o.eR = -.6; o.lL = -.4 - b * .4; o.lR = -.4 + b * .4; o.hp = -.2; }, king(o, t) { o.aLx = o.aRx = .35; o.aLz = -.55; o.aRz = .55; o.eL = o.eR = -1.5; o.hp = -.12; o.tp = -.06; o.hy = S(t * .6) * .4; }, bat(o, t) { o.ty = .9; o.aLx = -1.5; o.aRx = -1.35; o.eL = -1.1; o.eR = -1.2; o.aLz = .5; o.aRz = -.2; o.hy = -.75; o.by = -.04 + S(t * 6) * .012; }, swing(o) { o.ty = -1.3; o.aLx = -1.45; o.aRx = -1.45; o.eL = -.2; o.eR = -.3; o.aLz = .4; o.aRz = -.4; o.hy = .8; }, selfie(o, t) { o.aLx = -1.35; o.aLz = -.35; o.eL = -.15; o.aRx = -2.2; o.eR = -1.3; o.aRz = .2; o.hr = .12; o.hp = -.05; o.hy = -.1; }, flex(o, t) { o.aLx = o.aRx = -1.55; o.aLz = -1.25; o.aRz = 1.25; o.eL = o.eR = -2.0; o.hp = -.08; o.by = S(t * 3) * .012; }, trade(o, t) { o.aLx = -1.05; o.aRx = -1.05; o.eL = -.5 + S(t * 17) * .08; o.eR = -.5 + C(t * 19) * .08; o.hp = .1 + S(t * 13) * .02; }, point(o, t) { o.aRx = -1.5; o.eR = -.05; o.aRz = -.15; o.hp = .02; }, slip(o, t) { o.bp = -1.35; o.by = .35; o.aLx = o.aRx = -2.6; o.lL = -.9; o.lR = -.5; }, shrug(o, t) { o.aLx = o.aRx = -.5; o.aLz = -.7; o.aRz = .7; o.eL = o.eR = -1.2; o.hr = .15; }, bump(o, t) { o.bp = -.22; o.hr = S(t * 20) * .1; o.aLz = -.3; o.aRz = .3; }
};
function stepPose(dt, t) {
  const o = Object.fromEntries(KEYS.map(k => [k, 0])); o.aLz = -.03; o.aRz = .03; o.eL = o.eR = -.12; const sp = player.speed, mv = sp > .4 && !player.ride; let rate = 11;
  if (mv && player.charge > 0) { player.ph += dt * 21; const s = S(player.ph); o.bp = .58; o.hp = .42; o.aLx = .9 + s * .3; o.aRx = .9 - s * .3; o.eL = o.eR = -.4; o.lL = s * 1.0; o.lR = -s * 1.0; o.by = Math.abs(S(player.ph)) * .08 - .04; rate = 18; }
  else if (mv) { player.ph += dt * (3.0 + sp * 1.42); const s = S(player.ph), k = Math.min(1, sp / 5); o.lL = s * (.35 + .38 * k); o.lR = -s * (.35 + .38 * k); o.aLx = -s * (.25 + .40 * k); o.aRx = s * (.25 + .40 * k); o.eL = o.eR = -.25 - .3 * k; o.by = Math.abs(C(player.ph)) * .07 * k; o.tr = s * .045; o.ty = s * .08; o.bp = .05 * k; o.hp = -.03; }
  else { o.by = S(t * 1.7) * .012; o.tp = S(t * 1.7) * .012; o.hy = S(t * .45) * .16; o.hp = S(t * .7) * .03; o.aLx = S(t * 1.2) * .03; o.aRx = -S(t * 1.2) * .03; }
  if (player.pose && POSE[player.pose]) { o.hy = 0; POSE[player.pose](o, t); rate = ["toss", "swing", "shoot", "slip"].includes(player.pose) ? 22 : 9; }
  const k = 1 - Math.exp(-rate * dt); for (const q of KEYS) cur[q] += (o[q] - cur[q]) * k; const b = bull;
  b.body.position.y = cur.by; b.body.rotation.x = cur.bp; b.torso.rotation.set(cur.tp, cur.ty, cur.tr); b.head.rotation.set(cur.hp, cur.hy, cur.hr); b.arms[1].rotation.set(cur.aRx, 0, .07 + cur.aRz); b.arms[0].rotation.set(cur.aLx, 0, -.07 + cur.aLz); b.fore[1].rotation.x = cur.eR; b.fore[0].rotation.x = cur.eL; b.legs[1].rotation.x = cur.lL; b.legs[0].rotation.x = cur.lR; if ((player.pose === 'eat' || player.pose === 'drink') && b.hand.children.length) { b.root.updateMatrixWorld(true); const h = b.hand.getWorldPosition(V(0, 0, 0)), m = b.mouth.getWorldPosition(V(0, 0, 0)).sub(h).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), m); b.hand.quaternion.copy(b.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); } else b.hand.rotation.set(Math.PI / 2, 0, 0); b.tail.rotation.z = S(t * (mv ? 6 : 2)) * .3; b.tail.rotation.x = mv ? .3 : 0; b.pendant.rotation.x = clamp(-cur.bp * .8 + S(player.ph) * (mv ? .12 : .02), -.8, .8); b.pendant.rotation.z = S(player.ph * .5) * (mv ? .08 : .01);
}
// ---------- move ----------
const input = { x: 0, y: 0 }; export { input };
export function startCharge() { if (G.busy || player.cool > 0 || player.charge > 0) return; const p = player.path; player.path = []; player.then = null; player.ring.visible = false; player.charge = 1.05; player.cool = 1.55; sfx("snort"); fx.dust(player.pos, 10); view.shot && freeCam(); if (G.laser) { player.laser = 1.1; sfx("laser"); } $("charge").classList.add("hot"); }
export let onBump = { f: null };
export function stepPlayer(dt, t) {
  const p = player; p.cool = Math.max(0, p.cool - dt); if (p.cool <= 0) $("charge").classList.remove("hot");
  if (p.ride) { p.pos.copy(p.ride.pos); if (p.ride.ry !== undefined) p.ry = p.ride.ry; p.speed = 0; p.want = undefined; }
  else {
    const des = V(0, 0, 0); let top = 5.2;
    if (p.charge > 0) { p.charge -= dt; if (input.x || input.y) { const a = Math.atan2(input.x, -input.y) + Math.PI; p.ry += angDiff(p.ry, view.yaw + Math.PI - Math.atan2(input.x, input.y)) * Math.min(1, dt * 3); } des.set(S(p.ry), 0, C(p.ry)).multiplyScalar(12.5); p.vel.lerp(des, 1 - Math.exp(-10 * dt)); if (Math.random() < dt * 22) fx.dust(p.pos, 1); }
    else if (!G.busy && (input.x || input.y)) { stop(); if (view.shot) freeCam(); const m = Math.min(1, Math.hypot(input.x, input.y)), f = view.yaw + Math.PI, a = f - Math.atan2(input.x, input.y); des.set(S(a), 0, C(a)).multiplyScalar(top * m); p.vel.lerp(des, 1 - Math.exp(-9 * dt)); }
    else if (p.path.length) { let w = p.path[0], dx = w.x - p.pos.x, dz = w.z - p.pos.z, d = Math.hypot(dx, dz); if (d < (p.path.length > 1 ? .38 : .10)) { p.path.shift(); if (!p.path.length) { p.vel.multiplyScalar(.2); p.ring.visible = false; if (p.faceAt) face(...p.faceAt); const f = p.then; p.then = null; if (f) f(); } } else { const last = p.path.length === 1 ? clamp(d / 1.1, .22, 1) : 1; des.set(dx / d, 0, dz / d).multiplyScalar(top * last); } p.vel.lerp(des, 1 - Math.exp(-11 * dt));
      p.stuck = Math.hypot(p.vel.x, p.vel.z) > 1 && p.lastP && p.pos.distanceTo(p.lastP) < dt * .6 ? p.stuck + dt : Math.max(0, p.stuck - dt); if (p.stuck > .5 && p.path.length) { const q = p.path[0]; p.pos.set(q.x, p.pos.y, q.z); p.stuck = 0; } }
    else p.vel.multiplyScalar(Math.exp(-13 * dt));
    p.lastP = (p.lastP || V(0, 0, 0)).copy(p.pos); const n = Math.max(1, Math.ceil(p.vel.length() * dt / .15)); let hit = null; for (let i = 0; i < n; i++) { p.pos.addScaledVector(p.vel, dt / n); hit = collide(p.pos) || hit; }
    p.speed = Math.hypot(p.vel.x, p.vel.z); if (p.speed < .05) p.vel.set(0, 0, 0);
    if (p.charge > 0 && hit && p.charge < .95 && p.pos.distanceTo(p.lastP) < 12.5 * dt * .45) { p.charge = 0; p.vel.set(-S(p.ry) * 4, 0, -C(p.ry) * 4); if (onBump.f) onBump.f(hit); }
    if (p.speed > .5 && p.charge <= 0) { p.want = undefined; p.ry += angDiff(p.ry, Math.atan2(p.vel.x, p.vel.z)) * Math.min(1, dt * 10); }
  }
  if (p.want !== undefined) { const d = angDiff(p.ry, p.want); p.ry += d * Math.min(1, dt * 9); if (Math.abs(d) < .01) p.want = undefined; }
  if (p.y !== null) p.pos.y = p.y; else if (!p.ride) p.pos.y += (groundY(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 14);
  bull.root.position.copy(p.pos); bull.root.rotation.y = p.ry; stepPose(dt, t); const s = 1 + S(t * 5) * .10; p.ring.scale.setScalar(s); if (p.speed > 1 && p.charge <= 0) { const k = Math.floor(p.ph / Math.PI); if (k !== p.lk) { p.lk = k; sfx("hoof"); } }
}
// The bull is never allowed to stand between the camera and what the scene is showing. If the camera is right on top of him
// and he covers the thing being looked at, he steps out of the picture until the view is clear again.
const _h = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Vector3();
function inTheWay(v) {
  if (!v.shot || !bull) return false; const c = camera.position, p = bull.root.position, flat = Math.hypot(c.x - p.x, c.z - p.z); if (flat > 2.5 || c.y - p.y > 6) return false;
  const T = v.shot.t, away = Math.hypot(T.x - p.x, T.z - p.z); bull.head.getWorldPosition(_h); if (away < .62) return flat < .75; // a close up of the bull himself
  _d.copy(T).sub(c); const L = _d.length(); _d.divideScalar(L); const covers = (x, y, z, r) => { _q.set(x - c.x, y - c.y, z - c.z); const t = _q.dot(_d), near = _q.length(); if (near < r + .35) return true; if (t < 0 || t > L - .25) return false; return Math.sqrt(Math.max(0, near * near - t * t)) < r * .92; };
  return covers(_h.x, _h.y + .25, _h.z, .62) || covers(p.x, p.y + 1.55, p.z, .72) || covers(p.x, p.y + .8, p.z, .55);
}
export function stepCamera(dt, w, h) {
  const v = view, p = player, asp = w / h; let P1, T1, fov, k;
  if (v.shot) { P1 = v.shot.p; T1 = v.shot.t; fov = v.shot.fov; k = 1 - Math.exp(-4.2 * dt); if (asp < .8 && P1.y > -20 && v.shot.see === undefined) { const q = P1.clone().sub(T1).multiplyScalar(1.24).add(T1); if (P1.y > .3) q.y = Math.max(q.y, .45); if (camFree(q.x, q.y, q.z) && camFree((q.x + P1.x) / 2, q.y, (q.z + P1.z) / 2)) P1 = q; } }
  else { // follow from behind, turn with him, but never spin when he walks at the camera
    if (p.speed > .8 && G.T - v.dragT > 1.2 && !p.ride) { const d = angDiff(v.yaw, p.ry + Math.PI); v.yaw += S(d) * (Math.abs(d) > 2.6 ? .5 : 1) * dt * 1.7 * Math.min(1, p.speed / 4); }
    if (G.T - v.dragT > 3) v.pitch = lerp(v.pitch, .20, dt * .6); const ty = p.pos.y + 1.95, cp = C(v.pitch), sp = S(v.pitch); T1 = V(p.pos.x, ty, p.pos.z); let d = 0; const want = v.dist * (asp < .8 ? 1.06 : 1); for (d = .8; d < want; d += .25) { const x = p.pos.x + S(v.yaw) * cp * d, z = p.pos.z + C(v.yaw) * cp * d, y = ty + sp * d + .2; if (!camFree(x, y, z) || x < -28.8 || x > 36.5 || z < -13.7 || z > 24.3) { d -= .3; break; } } d = Math.min(d, want); v.dd = v.dd === undefined ? d : d < v.dd ? lerp(v.dd, d, 1 - Math.exp(-14 * dt)) : lerp(v.dd, d, 1 - Math.exp(-2.5 * dt)); const lift = (want - v.dd) * .30; P1 = V(p.pos.x + S(v.yaw) * cp * v.dd, Math.max(.7, ty + sp * v.dd + .2 + lift), p.pos.z + C(v.yaw) * cp * v.dd); fov = 50; k = 1 - Math.exp(-(p.charge > 0 ? 7 : 9) * dt); }
  if (v.cut) { v.pos.copy(P1); v.tgt.copy(T1); v.cut = false; v.fov = fov; } v.pos.lerp(P1, k); v.tgt.lerp(T1, k); v.fov = lerp(v.fov, fov + (p.charge > 0 ? 9 : 0), k);
  const vf = asp < 1.35 ? 2 * Math.atan(Math.tan(v.fov * Math.PI / 360) * Math.min(1.72, 1.35 / asp)) * 180 / Math.PI : v.fov; camera.fov = Math.min(76, vf); camera.aspect = asp; const talk = document.body.classList.contains("talking"); if (talk && (v.cn = (v.cn || 0) + 1) % 6 === 1) v.card = document.getElementById("talk").offsetHeight / h; if (!talk) v.cn = 0; const up = talk ? (asp < 1 ? clamp((v.card || .3) * .36, .10, .17) : clamp((v.card || .3) * .40, .10, .25)) : meter.on ? .05 : v.shot && v.shot.up || 0; v.up = lerp(v.up, up, 1 - Math.exp(-6 * dt)); camera.setViewOffset(w, h, 0, v.up * h, w, h);
  v.shake = Math.max(0, v.shake - dt * 1.8); const sh = G.calm ? 0 : v.shake * v.shake * .30; camera.position.set(v.pos.x + (Math.random() - .5) * sh, v.pos.y + (Math.random() - .5) * sh, v.pos.z + (Math.random() - .5) * sh); camera.lookAt(v.tgt); camera.updateMatrixWorld();
  bull.body.visible = v.keep || !inTheWay(v); U.focus.value.copy(v.shot ? T1 : V(p.pos.x, p.pos.y + 1.5, p.pos.z)); U.see.value = lerp(U.see.value, v.shot ? v.shot.see ?? 1 : 1.2, Math.min(1, dt * 5));
}
