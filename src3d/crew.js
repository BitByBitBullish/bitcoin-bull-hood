// 🛞 The Reward Riders: quads up front, a couple of dirt bikes and street bikes behind, up on the back wheel through the whole avenue.
// Every quad wears what a block paid: 50, 25, 12.5, 6.25 and 3.125. They come through on their own, and every time somebody finds a real block.
// Dee lets you ride hers. Hold the wheelie while the reward keeps getting cut in half. Nobody can ever make more than 21,000 on one ride, the same math as the 21 million.
import * as THREE from "three";
import { G, $, say, ask, wait, until, way, earn, pick, rand, clamp, lerp, angDiff, toast, bubble } from "./core.js";
import { player, bull, view, shot, face, camera, headPos } from "./play.js";
import { Npc, cast, npcs } from "./cast.js";
import { Person } from "./people.js";
import { solids, hit, groundY } from "./city.js";
import { F, fit, thing } from "./kit.js";
import { P } from "./props.js";
import { fx } from "./fx.js";
import { sfx, synth } from "./audio.js";
import { mood, EXTRA_OF } from "./story.js";
import { driveOn } from "./pier.js";
import { lanes, cleared } from "./tow.js";
import { chain } from "./chain.js";
import { machine, rideOn, print, RR } from "./bikes.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", DE = "Wheelie Dee", tall = () => innerHeight > innerWidth, n0 = (n) => Math.round(n).toLocaleString("en-US");
const LO = [-17.7, 14.52], HOME = [-19.15, 12.45], BULLAT = [-16.9, 12.2], MID = 18.05, W = "#f4f6fa", K = "#101216";
const TEE = { top: "top_tee_big", topC: "#0d0e11" }, X = { on: false, next: 11, riders: [], left: [], block: 0, h: 0, met: 0, best: 0, passes: 0, ride: null }; export const crewState = X;
let scene, prints = null, mine = null, box = null, plates = [];
// ---------- who rides what ----------
const J = (head, skin, o) => ({ head, skin, hair: null, ...TEE, pants: "pants_jeans", pantC: "#1a2438", shoeC: "#e8e6e0", ...o });
const WHO = [
  ["quad", W, "#1f5ad0", K, "50", J("head_lean", "#7d4c2e", { hat: "hat_beanie", hatC: "#0d0e11", chain: 1, stubble: .6 }), { h: 1.06, up: 1.02 }],
  ["quad", K, "#eceff3", "#f7931a", "25", J("head_wide", "#a86f48", { hair: "hair_crop", beard: 1, chain: 1, pantC: "#1c1d22" }), { h: 1.02, up: .92 }],
  ["quad", W, "#c81e1e", K, "12.5", J("head_fem", "#c98f66", { hair: "hair_bun", hairC: "#1c1410", pants: "pants_slim" }), { h: .98, up: 1.06 }],
  ["quad", K, "#7a35c8", W, "6.25", J("head_long", "#5a3520", { hat: "hat_cap", hatC: "#7a35c8", stache: 1, chain: 1 }), { h: 1.05, up: .86 }],
  ["quad", W, "#f7831a", K, "3.125", J("head_wide", "#e2ad86", { hat: "hat_bucket", hatC: "#f7931a", beard: 1, hairC: "#5a3a1c" }), { h: .80, s: .66, up: .42, small: 1 }],
  ["dirt", W, "#e8641a", K, "", J("head_lean", "#c98f66", { hair: "hair_slick", hairC: "#15100c", stubble: .5 }), { h: 1.02, up: 1.12 }],
  ["dirt", W, "#2aa84a", K, "", J("head_long", "#7d4c2e", { hat: "hat_beanie", hatC: "#2aa84a", beard: 1 }), { h: 1.04, up: 1.04 }],
  ["road", W, "#c8141c", K, "", J("head_wide", "#5a3520", { hat: "hat_beanie", hatC: "#c8141c", chain: 1 }), { h: 1.06, up: .96 }],
  ["road", "#f7931a", "#15171c", "#f7931a", "", J("head_lean", "#f0c6a4", { hair: "hair_crop", hairC: "#7a5428", shades: "#111318", chain: 1 }), { h: 1.03, up: 1.0 }]
];
const wear = (p) => { for (const q of prints) p.bone("chest").add(q.clone()); return p; };
function dress(m, n) { // the plate on the nose and the one on the back
  if (m.kind === "quad") { const a = plates[0].clone(); a.scale.setScalar(.70); a.position.set(.905, .6385, 0); a.rotation.set(-PI / 2 + .47, PI / 2, 0, "YXZ"); m.inn.add(a); const b = plates[n + 1].clone(); b.position.set(-1.045, .775, 0); b.rotation.set(0, -PI / 2, 0); m.inn.add(b); }
  if (m.kind === "dirt") { const a = plates[0].clone(); a.scale.set(.80, 1.15, 1); a.position.set(.556, .975, 0); a.rotation.set(-.32, PI / 2, 0, "YXZ"); m.inn.add(a); }
}
function makeRider(i) { const [k, l, d, q, , look, o] = WHO[i], m = machine(k, l, d, q, { s: o.s }), p = wear(new Person(look, { h: o.h, w: o.h * 1.04 })); rideOn(m, p, { stand: i % 3 === 1 ? .8 : 0 }); dress(m, i); m.g.visible = false; scene.add(m.g); X.riders[i] = { i, m, p, o, c: { o: m.g, dir: -1, z: MID, s: 99 }, v: 0, z: MID, up: 0, t: 0, big: 0 }; }
export function buildCrew2(sc) {
  scene = sc; const back = (c, w, h) => { c.fillStyle = TEE.topC; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; fit(c, "RR", w / 2, h * .42, w * .96, h * .84, F.fat); fit(c, "REWARD RIDERS", w / 2, h * .90, w * .96, h * .19, F.fat); };
  prints = [print({ ...TEE, head: "head_lean", hair: null }, RR(TEE.topC), .235, .150, 760, 1.305, false), print({ ...TEE, head: "head_lean", hair: null }, back, .285, .235, 620, 1.285, true)];
  const plate = (t, bg, fg) => thing(b => b.box("paint", .30, .17, .014, "#0c0d10", 0, 0, 0).face(.275, .145, 520, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; fit(c, t, w / 2, h * .55, w * .90, h * .96, F.fat); }, 0, 0, .0085, { glow: .55 })); plates = [plate("RR", "#101216", "#fff"), ...["50", "25", "12.5", "6.25", "3.125"].map(t => plate(t, "#f7931a", "#160b00"))];
  mine = machine("quad", W, "#f7831a", K, { s: 1.17 }); dress(mine, 0); park(); sc.add(mine.g); box = { x: LO[0], z: LO[1], hx: 1.36, hz: .82, ry: 0, h: 1.1 }; solids.push(box); hit("riders", LO[0], .5, LO[1], 1.4, .8, .9);
  const n = new Npc("dee", DE, { head: "head_fem", skin: "#7d4c2e", hair: "hair_long", hairC: "#15100c", hat: "hat_cap", hatC: "#f7931a", ...TEE, pants: "pants_jeans", pantC: "#26344f", shoeC: "#e8641a", chain: 1 }, HOME[0], HOME[1], PI / 2 - .5, "arms", ["You hear them? That's them. That's ALWAYS them.", "Front wheels are extra weight.", "Somebody finds a block, we ride. That's the whole rule.", "Halvsies! Keep UP!"], { fixed: true }); wear(n.p); sc.add(n.o); hit("riders", HOME[0], 1, HOME[1], .5, 1, .5); EXTRA_OF.dee = "riders";
  { const s = thing(b => { for (const e of [-1, 1]) b.box("wood", .92, 1.12, .035, "#2a2018", 0, .56, e * .17, { rx: e * -.27 }).face(.84, 1.02, 260, (c, w, h) => { c.fillStyle = "#101216"; c.fillRect(0, 0, w, h); c.strokeStyle = "#f7931a"; c.lineWidth = w * .03; c.strokeRect(w * .04, w * .04, w * .92, h - w * .08); c.fillStyle = "#fff"; fit(c, "RR", w / 2, h * .29, w * .8, h * .44, F.fat); c.fillStyle = "#ffb02a"; fit(c, "REWARD RIDERS", w / 2, h * .57, w * .86, h * .15, F.fat); c.fillStyle = "#fff"; fit(c, "WHEELIE SCHOOL", w / 2, h * .72, w * .84, h * .13, F.sign); fit(c, "HELMETS: NO. HORNS: YES.", w / 2, h * .87, w * .84, h * .08, F.ui); }, 0, .56, e * .193, { rx: e * -.27, ry: e < 0 ? PI : 0, glow: .6 }); b.shadow(0, 0, 1.4, 1.0, .012); }); s.position.set(-15.75, groundY(-15.75, 11.9), 11.9); s.rotation.y = .35; sc.add(s); solids.push({ x: -15.75, z: 11.9, r: .42, h: 1.1 }); }
}
function park() { mine.up(0); mine.tilt.rotation.x = 0; mine.g.position.set(LO[0], -.14, LO[1]); mine.g.rotation.set(0, PI + .10, 0); }
// ---------- riding through ----------
export function call(dir = Math.random() < .5 ? -1 : 1, s0 = null) {
  if (X.riders.length < WHO.length) return false; X.on = true; X.dir = dir; X.passes++; X.said = 0; const start = s0 ?? (dir < 0 ? 64 : -90), row = [0, 5, 1, 7, 2, 6, 3, 8, 4];
  row.forEach((i, k) => { const r = X.riders[i], c = r.c; c.dir = dir; c.s = start - dir * (k * 4.3 + (i === 4 ? 5 : 0)); c.tilt = false; c.z = r.z = MID; r.side = (k % 2 ? 1 : -1); r.v = 11; r.t = .4 + k * .22; r.big = 0; r.m.up(0); r.m.g.rotation.set(0, dir < 0 ? PI : 0, 0); r.m.g.visible = true; r.done = false; driveOn(c); r.p.cur.set(r.p.goal); });
  return true;
}
export function clear() { X.on = false; X.escort = false; for (const r of X.riders) r.m.g.visible = false; X.next = G.T + rand(26, 44); }
const YELL = ["WOOOOOO!", "FRONT WHEELS ARE FOR PARKING!", "HALVSIES, KEEP UP!", "RIDE WITH US, HORNS!", "WE GOT PAID!"];
let snd = 0;
function engines(dt, list) { // two strokes, up to three of them, louder when they're close
  snd -= dt; if (snd > 0) return; snd = .064; const c = camera.position, near = list.map(m => [m, m.g.position.distanceTo(c)]).filter(q => q[1] < 46).sort((a, b) => a[1] - b[1]).slice(0, 3); if (!near.length) return; const hush = $("talk").classList.contains("show") ? .4 : 1;
  synth((t, tone, noise) => { near.forEach(([m, d], i) => { const v = .070 * hush * Math.pow(1 - d / 46, 2) / (1 + i * .5), k = m.kind === "road" ? 82 : m.kind === "dirt" ? 128 : 104, f = k * (m.s < 1 ? 1.5 : 1) * (1 + m.a * .55) * (1 + S(t * 7 + i * 2) * .05); tone(f, t + i * .017, .078, v, "sawtooth", f * .93); tone(f * 2.02, t + .012 + i * .017, .05, v * .4, "square", f * 1.8); if (!i) noise(t, .060, v * .75, 1500 + m.a * 900, .9); }); });
}
function front(r, dt) { // up, hold it there, set it down
  r.t -= dt; const o = r.o; if (r.brake) { r.goal = 0; r.t = .5; } else if (r.t < 0) { r.big = r.big ? 0 : 1; r.t = r.big ? (o.small ? rand(.35, .7) : rand(3.6, 7)) : (o.small ? rand(.5, .9) : rand(.7, 1.5)); r.goal = r.big ? o.up * rand(.88, 1.06) : 0; }
  const g = r.goal || 0, was = r.up; r.up += (g + (g ? S(G.T * 3.1 + r.i) * .06 : 0) - r.up) * (1 - Math.exp(-(g > r.up ? 3.4 : 5.2) * dt)); if (r.up < .03 && !g) { if (was >= .03 && r.m.g.position.distanceTo(camera.position) < 16) { sfx("bounce", .35); const p = r.m.g.position; fx.dust(V(p.x + r.c.dir * .7, p.y + .05, p.z), 3); } r.up = 0; } r.m.up(r.up);
}
export function stepCrew2(dt, t) {
  if (!scene) return; const p = player.pos;
  if (X.riders.length < WHO.length) { if (G.T > 3 && !G.busy && G.T > (X.bt || 0)) { X.bt = G.T + .35; makeRider(X.riders.length); } } // put together one at a time once the street is up
  const b = chain.tip && chain.tip.h; if (b && X.h && b > X.h) { X.block = b; X.next = Math.min(X.next, G.T + 1.2); } if (b) X.h = b;
  if (X.ride) stepRide(dt, t);
  if (!X.on) { if (G.T > X.next && !cleared() && !G.skip && p.y > -5 && p.y < 9 && X.riders.length === WHO.length) call(); if (!X.ride) return settle(dt); }
  else if (cleared() && !X.ride && !X.show) { clear(); return; }
  const me = X.ride, road = [], walkers = player.ride ? [] : [p]; for (const n of npcs) if (!n.off && n.o.visible && n.pos.z > 13.4 && n.pos.z < 21 && n.id !== "dee") walkers.push(n.pos); if (X.on) for (const r of X.riders) road.push(r); let live = 0;
  const cars = P.cars.filter(c => !c.ctrl); for (const r of X.riders) if (X.on && !r.done) {
    live++; const c = r.c, d = c.dir, x = c.s; let want = 12.2, z = MID + r.side * 1.35 + S(t * .8 + r.i * 1.7) * .45; r.brake = false;
    if (cars.some(q => Math.abs(q.o.position.x - x) < 8)) z = MID + .16 + r.side * .05; for (const q of [-16.9, 5.2, 9.4, 13.6]) if (Math.abs(q - x) < 3.4) z = Math.max(z, MID - .55);
    if (me) { const k = me.s + d * r.slot; want = clamp(me.v + (k - x) * d * 1.1, 2, 17); z = r.sz; }
    else for (const o of X.riders) if (o !== r && !o.done) { const q = (o.c.s - x) * d; if (q > 0 && q < 5.4) want = Math.min(want, Math.max(3, o.v + (q - 3.7) * 2)); }
    if (x > -50) for (const w of walkers) { const q = (w.x - x) * d; if (q > -1.2 && q < 11 && Math.abs(w.z - z) < 1.9) { const s = c.z >= w.z ? 1 : -1; z = clamp(w.z + s * 2.0, 14.0, 20.5); if (q > 0 && q < 4.6 && Math.abs(w.z - c.z) < 1.35) { want = 0; r.brake = true; if (w === p && G.T > (X.yo || 0)) { X.yo = G.T + 6; bubble(r.p.root, pick(["YO! HORNS! MOVE!", "Watch the paint, Goldie!", "You're standing in the FAST lane!"]), 2.2, 2.1); sfx("horn"); } } } }
    if (x < -46) z = lerp(z, d < 0 ? 16.35 : 19.1, clamp((-46 - x) / 13, 0, 1));
    r.v += clamp(want - r.v, -16 * dt, 7 * dt); const oz = c.z; c.z += clamp(z - c.z, -3.4 * dt, 3.4 * dt) * Math.min(1, r.v / 4); c.s += d * r.v * dt; const vz = (c.z - oz) / Math.max(dt, .001); r.lean = lerp(r.lean || 0, vz, 1 - Math.exp(-7 * dt)); driveOn(c); if (c.s > -47) r.m.g.rotation.y = (d < 0 ? PI : 0) - d * Math.atan2(r.lean, Math.max(4, r.v)); r.m.tilt.rotation.x = clamp(r.lean * (r.m.kind === "quad" ? .03 : .10), -.4, .4);
    r.m.roll(r.v * dt); front(r, dt); r.m.g.visible = !(d < 0 ? c.s < -86 : c.s > 66 || c.s < -88); if (r.m.g.visible) r.p.update(dt, t); if (d < 0 ? c.s < -90 : c.s > 67) { r.done = true; r.m.g.visible = false; }
    if (!me && r.i === 0 && X.said < 1 && Math.abs(x - p.x) < 9) { X.said = 1; bubble(r.p.root, X.block ? `BLOCK ${n0(X.block)}! LET'S RIDE!` : pick(YELL), 2.4, 2.2); X.block = 0; } if (!me && r.i === 4 && X.said < 2 && Math.abs(x - p.x) < 7) { X.said = 2; bubble(r.p.root, pick(["Wait UP!", "Three and an EIGHTH! That's all I GET!", "I'm SMALL, not SLOW!"]), 2.2, 1.7); }
  }
  // the cars make room
  for (const c of P.cars) { if (c.z0 === undefined) c.z0 = c.z; if (c.ctrl) continue; const x = c.o.position.x, close = X.on && X.riders.some(r => !r.done && Math.abs(r.c.s - x) < 17), tight = c.dir < 0 && x > -21 && x < 19, z = c.z0 + (close ? (c.dir < 0 ? (tight ? 0 : -.55) : .95) : 0); c.z += clamp(z - c.z, -1.3 * dt, 1.3 * dt); }
  engines(dt, [...X.riders.filter(r => X.on && !r.done && r.m.g.visible).map(r => r.m), ...(me ? [mine] : [])]);
  if (X.on && !live && !me) clear();
}
function settle(dt) { for (const c of P.cars) if (c.z0 !== undefined && !c.ctrl) c.z += clamp(c.z0 - c.z, -1.3 * dt, 1.3 * dt); }
// ---------- your turn ----------
const ERA = 2.1, PAY = [50, 25, 12.5, 6.25, 3.125, 1.5625], WHEN = ["2009", "2012", "2016", "2020", "TODAY", "NEXT"], RATE = 5000, FROM = 45;
let btn = null, held = false; const grab = (v) => { if (held !== v) { held = v; if (v) sfx("tick"); } }, mineKey = (e) => { const k = e.key.toLowerCase(); return k === " " || k === "e" || k === "enter" || k === "arrowup" || k === "w"; }, kd = (e) => { if (mineKey(e)) { e.preventDefault(); if (!e.repeat) grab(true); } }, ku = (e) => { if (mineKey(e)) grab(false); }, off = () => grab(false);
function openUi() { const u = $("ui-crew"); u.innerHTML = `<div class="cr-top"><div class="cr-l"><small class="cr-w"></small><b class="cr-p"></b><span>PER BLOCK</span></div><div class="cr-r"><small>YOUR SATS</small><b class="cr-s">0</b><span>NEVER MORE THAN 21,000</span></div><div class="cr-h"><i></i></div></div><div class="cr-g"><i></i><em></em></div>`; btn = document.createElement("button"); btn.type = "button"; btn.id = "crew-go"; btn.textContent = "HOLD: UP.  LET GO: DOWN."; u.append(btn); btn.addEventListener("pointerdown", (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* a test finger */ } grab(true); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) btn.addEventListener(n, off); btn.addEventListener("contextmenu", e => e.preventDefault()); addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", off); u.classList.add("show"); const q = (s) => u.querySelector(s); X.ui = { w: q(".cr-w"), p: q(".cr-p"), s: q(".cr-s"), h: q(".cr-h i"), a: q(".cr-g em"), top: q(".cr-top") }; }
function closeUi() { const u = $("ui-crew"); u.classList.remove("show"); u.textContent = ""; btn = null; X.ui = null; held = false; removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", off); }
const seatAt = V(0, 0, 0), DOWN = -.72;
function sit() { const m = mine, r = X.ride; m.g.updateMatrixWorld(true);
  if (r && r.flip) { // off the back, all the way around, and down on his tail
    const k = clamp((G.T - r.flip) / .62, 0, 1), q = r.off || (r.off = { p: player.ride.pos.clone(), a: bull.root.rotation.x }); player.ride.pos.set(q.p.x + 1.5 * k, lerp(q.p.y, DOWN, k * k) + S(k * PI) * .95, q.p.z); bull.root.rotation.x = lerp(q.a, -6.2832, k); player.pose = "sit"; if (k >= 1 && !r.hit) { r.hit = true; sfx("bonk"); view.shake = .7; fx.dust(V(q.p.x + 1.5, .05, MID), 12); fx.stars(headPos()); } return; }
  seatAt.set(-.26, .44, 0).applyMatrix4(m.inn.matrixWorld); player.ride.pos.copy(seatAt); player.ride.ry = m.g.rotation.y + PI / 2; bull.root.rotation.x = -m.a; }
function film(cut) { const r = X.ride, x = r.flip ? player.ride.pos.x + .2 : r.s, T = tall(), a = r.flip ? 0 : r.a / 57.3; view.shot = T ? { p: V(x + 5.6, 1.75, MID + 4.3), t: V(x - 1.4, 1.35 + a * .5, MID - .2), fov: 58, see: 1 } : { p: V(x + 3.9, 1.45, MID + 4.6), t: V(x - 1.0, 1.45 + a * .45, MID - .2), fov: 56, see: 1 }; if (cut) view.cut = true; }
function stepRide(dt, t) {
  const r = X.ride, m = mine; if (!r.go) { sit(); film(); return; } r.t += dt; const era = Math.min(PAY.length - 1, Math.floor(r.t / ERA)), up = r.a > 9;
  if (!r.flip) { r.w += ((held ? 128 : -92) + (r.a - 56) * .9) * dt; r.w *= Math.exp(-2.1 * dt); r.a += r.w * dt; if (r.a <= 0) { if (r.a < 0 && r.w < -22) { sfx("bounce", .8); view.shake = .35; fx.dust(V(r.s - 1, 0, MID), 5); } r.a = 0; r.w = Math.max(0, r.w); } if (up) { r.sats += RATE * PAY[era] / 50 * dt; r.air += dt; } if (r.a > 98) { r.flip = G.T; sfx("crash"); sfx("yell"); view.shake = 1; } }
  else { r.a = Math.min(176, r.a + 210 * dt); r.v = Math.max(0, r.v - 9 * dt); if (Math.random() < dt * 24) r.v > .5 && fx.spark(V(r.s + 1.0, .1, MID), "#ffd27a", 4, 2); if (G.T - r.flip > 2.4) r.done = true; }
  if (era !== r.era) { r.era = era; if (era) { sfx("gate"); r.pop = G.T + .5; } } r.s -= r.v * dt; m.g.position.set(r.s, -.14, MID); m.g.rotation.set(0, PI, 0); m.up(r.a / 57.3); m.roll(r.v * dt); sit(); film();
  const u = X.ui; if (u) { u.w.textContent = WHEN[era]; u.p.textContent = PAY[era] + " BTC"; u.s.textContent = n0(r.sats); u.h.style.width = (1 - (r.t % ERA) / ERA) * 100 + "%"; u.a.style.left = clamp(r.a / 100, 0, 1) * 100 + "%"; u.top.classList.toggle("cut", G.T < (r.pop || 0)); u.top.classList.toggle("up", up); btn.classList.toggle("on", held); }
  if (r.t > ERA * PAY.length) r.done = true;
}
async function rideIt() {
  const n = cast.dee, keep = { x: BULLAT[0], z: BULLAT[1] }; mood.tf = 1; await wait(.45); clear(); lanes(true); box.off = true; n.o.visible = false; const jam = cast.jamie, jv = jam.o.visible; const r = X.ride = { s: FROM, v: 7.1, a: 0, w: 0, t: 0, era: 0, sats: 0, air: 0, go: false, done: false }; player.ride = { pos: V(0, 0, 0), ry: 0 }; player.pose = "moto"; bull.root.rotation.order = "YXZ"; mine.g.position.set(r.s, -.14, MID); mine.g.rotation.set(0, PI, 0); mine.up(0);
  const slots = { 0: [5.4, -1.9], 5: [10.2, .5], 1: [8.4, -2.6], 7: [14.6, -1.2], 2: [-5.0, -2.3], 6: [18.6, 1.0], 3: [12.6, 2.0], 8: [-8.6, -1.4], 4: [-9.4, -3.0] }; if (call(-1, 40)) for (const q of X.riders) { const [a, z] = slots[q.i]; q.slot = a; q.sz = MID + z; q.c.s = r.s - a; q.c.z = q.sz; q.v = 7.1; driveOn(q.c); }
  X.said = 9; film(true); sit(); openUi(); mood.tf = 0; for (const w of ["3", "2", "1"]) { toast(w, true, .5); sfx("tick"); await wait(.55); } toast("RIDE!", true, .8); sfx("horn"); r.go = true; const stop = way(() => { r.done = true; }); await until(() => r.done, 40); stop(); closeUi(); mood.tf = 1; await wait(.45);
  X.ride = null; bull.root.rotation.x = 0; bull.root.rotation.order = "XYZ"; clear(); park(); box.off = false; lanes(false); n.o.visible = true; jam.o.visible = jv; player.ride = null; player.pose = null; player.pos.set(keep.x, 0, keep.z); player.y = null; face(...HOME); base(true); mood.tf = 0; await wait(.2); const sats = Math.min(21000, Math.round(r.sats)); if (sats) earn(sats); if (sats > X.best) X.best = sats; return { sats, flip: !!r.flip };
}
// ---------- the scene ----------
const base = (cut) => tall() ? shot(-14.2, 2.0, 18.3, -18.1, 1.15, 13.0, 50, cut) : shot(-14.4, 1.75, 17.5, -17.9, 1.15, 13.0, 50, cut);
export async function riders() {
  const n = cast.dee, first = !X.met++; player.pos.set(BULLAT[0], 0, BULLAT[1]); face(...HOME); n.p.anim = "talk"; base(); let rode = 0;
  if (first) { await say(DE, "You heard us coming, right? Everybody hears us coming."); await say(BB, "What's RR?"); await say(DE, "Reward Riders. Somebody finds a block, they get paid a reward. So we ride."); await say(BB, "Why's there a different number on every quad?"); await say(DE, "That's what a block paid. 50 at the start. Then 25. Then 12 and a half. Little guy in the back is 3 and an eighth. That's today."); }
  else await say(DE, pick(["Back for more! How's your tail?", "The horns make you top heavy. I love it."]));
  for (;;) {
    n.p.anim = "arms"; const w = await ask(DE, rode ? "Go again?" : "You want to ride mine?", [["🛞 Let me ride it", 1], ["📣 Call the whole crew", 2], ["I'm good", 0, true]]); if (!w) break;
    if (w === 2) { n.p.anim = "callout"; sfx("horn"); await say(DE, "YOOOO! BRING IT AROUND!", true); X.show = true; clear(); lanes(true); call(-1, 17); X.said = 0; const cam = (x, z) => { shot(-20.5, 1.25, 20.75, x, 1.35, z, tall() ? 60 : 55, true); view.shot.see = 1; }; cam(-9, 18.0); await wait(3.0); cam(-31, 18.0); await wait(2.8); X.show = false; lanes(false); base(true); await say(BB, "Where are they going?"); await say(DE, "Around the block. It's always the block.", true); continue; }
    if (!rode) await say(DE, "Hold it up as long as you can. The reward gets cut in half the whole way. So the START is where the money is.", true); const { sats, flip } = await rideIt(); rode++; n.p.anim = "talk";
    if (flip) await say(DE, pick(["Everybody eats the street once. Your horns are fine. The street's not.", "You went all the way over! Beautiful! Never do it again!"])); else await say(DE, sats > 15000 ? "You were BORN with a back wheel!" : sats > 6000 ? "Not bad for a guy with hooves." : "You kept that street from floating away. Real good.");
    await say(DE, `${n0(sats)} sats.`); if (!X.told) { X.told = 1; await say(BB, "What if I never put it down? From start to end?"); await say(DE, "21,000. Not one sat more."); await say(BB, "Why not?"); await say(DE, "'Cause every ride's half the last one. Half of a half of a half. You can add forever, you never get past it. That's Bitcoin. 21 million.", true); }
  }
  n.p.anim = "arms";
}
export const crewQa = { X, call, clear, riders: () => X.riders, mine: () => mine, WHO, hold: grab };
void angDiff; void C;
