// 🛞 The Reward Riders: quads up front, a couple of dirt bikes and street bikes behind, up on the back wheel through the whole avenue.
// Every quad wears what a block paid: 50, 25, 12.5, 6.25 and 3.125. They come through on their own, and every time somebody finds a real block.
// Dee lets you ride hers. Hold the wheelie while the reward keeps getting cut in half. Nobody can ever make more than 21,000 on one ride, the same math as the 21 million.
import * as THREE from "three";
import { G, $, say, ask, wait, until, way, earn, tween, pick, rand, clamp, lerp, angDiff, toast, bubble } from "./core.js";
import { player, bull, view, shot, face, camera, headPos } from "./play.js";
import { Npc, cast, npcs } from "./cast.js";
import { Person } from "./people.js";
import { solids, hit, groundY } from "./city.js";
import { F, fit, thing } from "./kit.js";
import { P } from "./props.js";
import { fx } from "./fx.js";
import { sfx, synth } from "./audio.js";
import { mood, EXTRA_OF, jamieRest } from "./story.js";
import { U } from "./gfx.js";
import { driveOn, carPose, dockY } from "./pier.js";
import { MID, FROM, END, STRAIGHT, RAMP, LAND, sAt, path, hop, put, buildRun, showRun } from "./pierrun.js";
import { barge, waterY, jamRiver } from "./river.js";
import { lanes, cleared } from "./tow.js";
import { chain } from "./chain.js";
import { machine, rideOn, print, RR } from "./bikes.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", DE = "Wheelie Dee", tall = () => innerHeight > innerWidth, n0 = (n) => Math.round(n).toLocaleString("en-US");
const LO = [-17.7, 14.52], HOME = [-19.15, 12.45], BULLAT = [-16.9, 12.2], W = "#f4f6fa", K = "#101216";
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
  buildRun(sc, PAY); mine = machine("quad", W, "#f7831a", K, { s: 1.17 }); dress(mine, 0); park(); sc.add(mine.g); box = { x: LO[0], z: LO[1], hx: 1.36, hz: .82, ry: 0, h: 1.1 }; solids.push(box); hit("riders", LO[0], .5, LO[1], 1.4, .8, .9);
  const n = new Npc("dee", DE, { head: "head_fem", skin: "#7d4c2e", hair: "hair_long", hairC: "#15100c", hat: "hat_cap", hatC: "#f7931a", ...TEE, pants: "pants_jeans", pantC: "#26344f", shoeC: "#e8641a", chain: 1 }, HOME[0], HOME[1], PI / 2 - .5, "arms", ["You hear them? That's them. That's ALWAYS them.", "Front wheels are extra weight.", "Somebody finds a block, we ride. That's the whole rule.", "Halvsies! Keep UP!"], { fixed: true }); wear(n.p); sc.add(n.o); hit("riders", HOME[0], 1, HOME[1], .5, 1, .5); EXTRA_OF.dee = "riders";
  { const s = thing(b => { for (const e of [-1, 1]) b.box("wood", .92, 1.12, .035, "#2a2018", 0, .56, e * .17, { rx: e * -.27 }).face(.84, 1.02, 260, (c, w, h) => { c.fillStyle = "#101216"; c.fillRect(0, 0, w, h); c.strokeStyle = "#f7931a"; c.lineWidth = w * .03; c.strokeRect(w * .04, w * .04, w * .92, h - w * .08); c.fillStyle = "#fff"; fit(c, "RR", w / 2, h * .29, w * .8, h * .44, F.fat); c.fillStyle = "#ffb02a"; fit(c, "REWARD RIDERS", w / 2, h * .57, w * .86, h * .15, F.fat); c.fillStyle = "#fff"; fit(c, "WHEELIE SCHOOL", w / 2, h * .72, w * .84, h * .13, F.sign); fit(c, "HELMETS: NO. HORNS: YES.", w / 2, h * .87, w * .84, h * .08, F.ui); }, 0, .56, e * .193, { rx: e * -.27, ry: e < 0 ? PI : 0, glow: .6 }); b.shadow(0, 0, 1.4, 1.0, .012); }); s.position.set(-15.75, groundY(-15.75, 11.9), 11.9); s.rotation.y = .35; sc.add(s); solids.push({ x: -15.75, z: 11.9, r: .42, h: 1.1 }); }
}
function park() { mine.up(0); mine.tilt.rotation.x = 0; mine.g.position.set(LO[0], -.14, LO[1]); mine.g.rotation.set(0, PI + .10, 0); }
// ---------- riding through ----------
// Everything that can be in the way, as boxes on the road: what's parked, the cars, people, the bull. A rider looks ahead and takes the free strip that costs him the least.
let still = null; const parked = () => still || (still = solids.filter(s => s !== box && s.z + (s.r ?? s.hz) > 13.9 && s.z - (s.r ?? s.hz) < 21.2 && s.x > -64 && s.x < 66).map(s => ({ x: s.x, z: s.z, hx: s.r ?? s.hx, hz: s.r ?? s.hz, v: 0, m: .16 })));
const wide = (r) => r.m.kind === "quad" ? .72 * (r.o.s || 1) : .42;
function inTheRoad(me) {
  const l = [...parked()]; if (box && !box.off) l.push({ x: box.x, z: box.z, hx: box.hx, hz: box.hz, v: 0, m: .16 }); if (P.hold) l.push({ x: P.hold.x, z: P.hold.z, hx: .5, hz: .5, v: 0, m: .2 }); if (me) l.push({ x: me.s, z: MID, hx: 1.3, hz: .85, v: -me.v, m: .1 });
  for (const c of P.cars) if (c.o.visible) l.push({ x: c.o.position.x, z: c.o.position.z, hx: 2.4, hz: .97, v: c.ctrl ? 0 : c.dir * c.v, m: .16, car: true });
  if (!player.ride && player.pos.z > 12.8 && player.pos.z < 22) l.push({ x: player.pos.x, z: player.pos.z, hx: .55, hz: .62, v: 0, m: .42, bull: true }); for (const n of npcs) if (!n.off && n.o.visible && n.id !== "dee" && n.pos.z > 13.4 && n.pos.z < 21) l.push({ x: n.pos.x, z: n.pos.z, hx: .35, hz: .38, v: 0, m: .35 }); return l;
}
function steer(r, wish, list) { // where to, and how fast he may go on the way there
  const c = r.c, d = c.dir, w = wide(r), lo = 14.05 + w, hi = 20.95 - w, near = [], cuts = []; let a = lo, b = hi;
  for (const o of list) { const q = (o.x - c.s) * d, shut = r.v - o.v * d; if (q + o.hx < -1.35 || q - o.hx > (o.v * d < -1 ? 4 + (8 - o.v * d) * 1.35 : 3.2 + Math.max(r.v, shut) * .85)) continue; /* somebody coming at him counts from far away */ const u = o.z - o.hz - w - o.m, v = o.z + o.hz + w + o.m, g = q - o.hx - 1.25; near.push([o, u, v, g]); cuts.push([u, v]); if (g < .25) { if (c.z < (u + v) / 2) { if (c.z < u + o.m) b = Math.min(b, Math.max(u, c.z)); } else if (c.z > v - o.m) a = Math.max(a, Math.min(v, c.z)); } } // next to him right now: stay on this side of it
  const ok = (z) => z >= a - .001 && z <= b + .001 && !cuts.some(([u, v]) => z > u + .001 && z < v - .001); let best = null, bc = 1e9; for (const z of [clamp(wish, a, b), c.z, ...cuts.flat()]) if (ok(z)) { const k = Math.abs(z - wish) + Math.abs(z - c.z) * .7; if (k < bc) { bc = k; best = z; } }
  let top = 99, bull = false; for (const [o, u, v, g] of near) if (c.z > u + .04 && c.z < v - .04) { const lat = best === null ? 9 : Math.abs(best - c.z), deep = Math.min(c.z - u, v - c.z), k = g < .1 ? (deep > o.m * .9 ? 0 : 99) : Math.max(0, g - .35) / Math.max(.2, lat / 2.7) + Math.max(0, o.v * d); if (g > -o.hx * 2 - 2.4 && k < top) { top = k; bull = !!o.bull; } }
  return [best === null ? c.z : best, top, bull];
}
export function call(dir = Math.random() < .5 ? -1 : 1, s0 = null) {
  while (X.riders.length < WHO.length) makeRider(X.riders.length); /* somebody came straight here with a link and they are not all put together yet: do it now, never an empty street */ X.on = true; X.dir = dir; X.passes++; X.said = 0; X.low = X.ride ? -1 : X.show ? 0 : Math.floor(Math.random() * 4); /* one of the quads keeps all four on the ground, so you see his face */ const start = s0 ?? (dir < 0 ? 64 : -90), row = [0, 5, 1, 7, 2, 6, 3, 8, 4];
  row.forEach((i, k) => { const r = X.riders[i], c = r.c; c.dir = dir; c.s = start - dir * (k * 4.3 + (i === 4 ? 5 : 0)); c.tilt = false; c.z = r.z = MID; r.side = (k % 2 ? 1 : -1); r.v = 11; r.wait = r.out = 0; r.t = .4 + k * .22; r.big = 0; r.m.up(0); r.m.g.rotation.set(0, dir < 0 ? PI : 0, 0); r.m.g.visible = true; r.done = false; driveOn(c); r.p.cur.set(r.p.goal); });
  return true;
}
export function clear() { X.on = false; P.moto = null; X.escort = false; for (const r of X.riders) r.m.g.visible = false; X.next = G.T + rand(26, 44); }
const YELL = ["WOOOOOO!", "FRONT WHEELS ARE FOR PARKING!", "HALVSIES, KEEP UP!", "RIDE WITH US, HORNS!", "WE GOT PAID!"];
let snd = 0;
function engines(dt, list) { // two strokes, up to three of them, louder when they're close
  snd -= dt; if (snd > 0) return; snd = .064; const c = camera.position, near = list.map(m => [m, m.g.position.distanceTo(c)]).filter(q => q[1] < 46).sort((a, b) => a[1] - b[1]).slice(0, 3); if (!near.length) return; const hush = $("talk").classList.contains("show") ? .4 : 1;
  synth((t, tone, noise) => { near.forEach(([m, d], i) => { const v = .070 * hush * Math.pow(1 - d / 46, 2) / (1 + i * .5), k = m.kind === "road" ? 82 : m.kind === "dirt" ? 128 : 104, f = k * (m.s < 1 ? 1.5 : 1) * (1 + m.a * .55) * (1 + S(t * 7 + i * 2) * .05); tone(f, t + i * .017, .078, v, "sawtooth", f * .93); tone(f * 2.02, t + .012 + i * .017, .05, v * .4, "square", f * 1.8); if (!i) noise(t, .060, v * .75, 1500 + m.a * 900, .9); }); });
}
function front(r, dt) { // up, hold it there, set it down
  r.t -= dt; const o = r.o; if (r.brake || X.low === r.i) { r.goal = 0; r.t = .5; } else if (r.t < 0) { r.big = r.big ? 0 : 1; r.t = r.big ? (o.small ? rand(.35, .7) : rand(3.6, 7)) : (o.small ? rand(.5, .9) : rand(.7, 1.5)); r.goal = r.big ? o.up * rand(.88, 1.06) : 0; }
  const g = r.goal || 0, was = r.up; r.up += (g + (g ? S(G.T * 3.1 + r.i) * .06 : 0) - r.up) * (1 - Math.exp(-(g > r.up ? 3.4 : 5.2) * dt)); if (r.up < .03 && !g) { if (was >= .03 && r.m.g.position.distanceTo(camera.position) < 16) { sfx("bounce", .35); const p = r.m.g.position; fx.dust(V(p.x + r.c.dir * .7, p.y + .05, p.z), 3); } r.up = 0; } r.m.up(r.up);
}
export function stepCrew2(dt, t) {
  if (!scene) return; const p = player.pos;
  if (X.riders.length < WHO.length) { if ((G.T > 3 && !G.busy || G.busy === "riders") && G.T > (X.bt || 0)) { X.bt = G.T + .35; makeRider(X.riders.length); } } // put together one at a time once the street is up
  const b = chain.tip && chain.tip.h; if (b && X.h && b > X.h && chain.hot === b) { X.block = b; X.next = Math.min(X.next, G.T + 1.2); } if (b) X.h = b;
  if (X.ride) stepRide(dt, t);
  if (!X.on) { if (G.T > X.next && !P.truck.busy && !cleared() && !G.skip && p.y > -5 && p.y < 9 && X.riders.length === WHO.length) call(); if (!X.ride) return settle(dt); }
  else if (cleared() && !X.ride && !X.show) { clear(); return; }
  const me = X.ride, list = X.on ? inTheRoad(me) : []; let live = 0;
  for (const r of X.riders) if (X.on && !r.done) {
    live++; const c = r.c, d = c.dir, x = c.s; let want = 12.2, z = MID + r.side * 1.35 + S(t * .8 + r.i * 1.7) * .45; r.brake = false;
    if (P.cars.some(q => !q.ctrl && Math.abs(q.o.position.x - x) < 8)) z = MID + .16 + r.side * .05;
    if (me) { const k = me.s + d * r.slot; want = clamp(me.v + (k - x) * d * 1.1, 2, 17); z = r.sz; }
    else for (const o of X.riders) if (o !== r && !o.done) { const q = (o.c.s - x) * d; if (q > 0 && q < 5.4) want = Math.min(want, Math.max(3, o.v + (q - 3.7) * 2)); }
    if (me && x < -46) z = MID + (x > sAt(-98.6) ? r.side2 : r.spot[1]); else if (x < -46) z = lerp(z, d < 0 ? 16.35 : 19.1, clamp((-46 - x) / 13, 0, 1)); let out = 0, shy = false;
    if (me && x <= -64) { r.out = 0; const left = x - sAt(r.spot[0]); want = Math.min(want, Math.sqrt(Math.max(0, left - .05) * 9)); if (left < 7) r.brake = true; }
    else if (x > -64) { if (r.out) { c.z += C(c.yaw) * r.out; r.out = 0; } const [to, top, bull] = steer(r, z, list); z = to; if (top < want) { want = top; r.brake = top < 5; shy = bull && top < 4; } }
    else { // down in the bend there's no strip to pick, so he leans out around him, or waits behind a car
      for (const q of P.cars) if (q.o.visible && !q.ctrl && q.dir === d) { const g = (q.s - x) * d; if (g > 0 && g < 9) want = Math.min(want, Math.max(0, (g - 4.4) * 1.6)); }
      const lane = d < 0 ? 16.35 : 19.1; if (d > 0 || x <= -64.3) { if (d < 0) r.out = (r.out || 0) - (c.z - lane); c.z = lane; } z = c.z;
      if (!player.ride) { let am = 9; for (const k of [8, 6.6, 5.3, 4.1, 3, 2, 1, .1, -.8, -1.7]) { const q = carPose(c, x + d * k), nx = S(q.yaw), nz = C(q.yaw), ex = p.x - q.x, ez = p.z - q.z, side = ex * nx + ez * nz, al = Math.abs(ex * nz - ez * nx) ; if (Math.abs(side) > 1.95 || al > .8) continue; if (al < am) { am = al; out = side - (side >= 0 ? 1 : -1) * 1.85; } if (k > .5 && Math.abs(side - (r.out || 0)) < 1.35) { want = Math.min(want, Math.max(0, k - 2.1) * 1.7); shy = r.brake = true; } } }
    }
    r.out = lerp(r.out || 0, out, 1 - Math.exp(-3 * dt)); if (shy && G.T > (X.yo || 0)) { X.yo = G.T + 6; bubble(r.p.root, pick(["YO! HORNS! MOVE!", "Watch the paint, Goldie!", "You're standing in the FAST lane!"]), 2.2, 2.1); sfx("horn"); }
    if (want === 0) r.v = Math.max(0, r.v - 30 * dt); r.wait = r.v < .4 && !me ? (r.wait || 0) + dt : 0; if (r.wait > 9) { fx.dust(V(r.m.g.position.x, r.m.g.position.y + .3, r.m.g.position.z), 10); r.wait = 0; r.done = true; r.m.g.visible = false; continue; } // nobody waits forever
    r.v += clamp(want - r.v, -16 * dt, 7 * dt); const oz = c.z; c.z += me && x <= -64 ? clamp(z - c.z, -4.6 * dt, 4.6 * dt) * clamp(r.v / 3, 0, 1) : clamp(z - c.z, -3.4 * dt, 3.4 * dt) * clamp(r.v / 4, .34, 1); c.s += d * r.v * dt; const vz = (c.z - oz) / Math.max(dt, .001); r.lean = lerp(r.lean || 0, vz, 1 - Math.exp(-7 * dt)); if (me && c.s < -47) { c.tilt = true; put(c.o, path(c.s, c.z - MID), -Math.atan2(r.lean, Math.max(4, r.v))); } else driveOn(c); if (Math.abs(r.out) > .01) { r.m.g.position.x += S(c.yaw) * r.out; r.m.g.position.z += C(c.yaw) * r.out; } if (c.s > -47) r.m.g.rotation.y = (d < 0 ? PI : 0) - d * Math.atan2(r.lean, Math.max(4, r.v)); r.m.tilt.rotation.x = clamp(r.lean * (r.m.kind === "quad" ? .03 : .10), -.4, .4);
    r.m.roll(r.v * dt); front(r, dt); r.m.g.visible = !!me || !(d < 0 ? c.s < -86 : c.s > 66 || c.s < -88); { const sh = r.m.g.position.distanceTo(camera.position) < 13; if (sh !== r.sh) { r.sh = sh; if (!r.cast) { r.cast = []; r.m.g.traverse(o => { if (o.isMesh && o.castShadow) r.cast.push(o); }); } for (const o of r.cast) o.castShadow = sh; } } /* far down the road nobody sees his shadow, the same as the people */ if (r.m.g.visible) r.p.update(dt, t); if (!me && (d < 0 ? c.s < -90 : c.s > 67)) { r.done = true; r.m.g.visible = false; }
    if (!me && r.i === 0 && X.said < 1 && Math.abs(x - p.x) < 9) { X.said = 1; bubble(r.p.root, X.block ? `BLOCK ${n0(X.block)}! LET'S RIDE!` : pick(X.low === 0 ? ["SOMEBODY'S GOTTA DRIVE STRAIGHT!", ...YELL.filter(q => !q.startsWith("FRONT"))] : YELL), 2.4, 2.2); X.block = 0; } if (!me && r.i === 4 && X.said < 2 && Math.abs(x - p.x) < 7) { X.said = 2; bubble(r.p.root, pick(["Wait UP!", "Three and an EIGHTH! That's all I GET!", "I'm SMALL, not SLOW!"]), 2.2, 1.7); }
  }
  P.moto = X.on && !me ? X.riders.filter(r => !r.done && r.c.s > -64).map(r => r.m.g.position) : null; // and the cars don't run them over
  // the cars make room
  for (const c of P.cars) { if (c.own) continue; if (c.z0 === undefined) c.z0 = c.z; if (c.ctrl) continue; const x = c.o.position.x, close = X.on && X.riders.some(r => !r.done && Math.abs(r.c.s - x) < 17), tight = c.dir < 0 && x > -21 && x < 19, by = around(c), z = c.z0 + (by ? by : close ? (c.dir < 0 ? (tight ? 0 : -.55) : .95) : 0); c.z += clamp(z - c.z, -1.3 * dt, 1.3 * dt); }
  engines(dt, [...X.riders.filter(r => X.on && !r.done && r.m.g.visible).map(r => r.m), ...(me ? [mine] : [])]);
  if (X.on && !live && !me) clear();
}
const around = (c) => { const i = P.truck; return i.park && !i.ctrl && Math.abs(c.o.position.x - i.o.position.x) < 12.5 ? (c.dir < 0 ? 1.2 : .55) : 0; }; // the ice cream truck is at the curb: go around it, and the other side gives him room
function settle(dt) { for (const c of P.cars) if (!c.own && !c.ctrl) { if (c.z0 === undefined) c.z0 = c.z; c.z += clamp(c.z0 + around(c) - c.z, -1.5 * dt, 1.5 * dt); } }
// ---------- your turn ----------
const PAY = [50, 25, 12.5, 6.25, 3.125, 1.5625], WHEN = ["2009", "2012", "2016", "2020", "TODAY", "NEXT"], LAP = (FROM - END) / PAY.length, RATE = 21000 / PAY.reduce((a, p) => a + p / 50, 0) / LAP; // every stretch of the road pays half of the last one, and all of it together is 21,000
let btn = null, held = false; const grab = (v) => { if (held !== v) { held = v; if (v) sfx("tick"); } }, mineKey = (e) => { const k = e.key.toLowerCase(); return k === " " || k === "e" || k === "enter" || k === "arrowup" || k === "w"; }, kd = (e) => { if (mineKey(e)) { e.preventDefault(); if (!e.repeat) grab(true); } }, ku = (e) => { if (mineKey(e)) grab(false); }, off = () => grab(false);
function openUi() { const u = $("ui-crew"); u.innerHTML = `<div class="cr-top"><div class="cr-l"><small class="cr-w"></small><b class="cr-p"></b><span>PER BLOCK</span></div><div class="cr-r"><small>YOUR SATS</small><b class="cr-s">0</b><span>NEVER MORE THAN 21,000</span></div><div class="cr-h"><i></i></div></div><div class="cr-g"><i></i><em></em></div>`; btn = document.createElement("button"); btn.type = "button"; btn.id = "crew-go"; btn.textContent = "HOLD: UP.  LET GO: DOWN."; u.append(btn); btn.addEventListener("pointerdown", (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* a test finger */ } grab(true); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) btn.addEventListener(n, off); btn.addEventListener("contextmenu", e => e.preventDefault()); addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", off); u.classList.add("show"); const q = (s) => u.querySelector(s); X.ui = { w: q(".cr-w"), p: q(".cr-p"), s: q(".cr-s"), h: q(".cr-h i"), a: q(".cr-g em"), top: q(".cr-top") }; }
function closeUi() { const u = $("ui-crew"); u.classList.remove("show"); u.textContent = ""; btn = null; X.ui = null; held = false; removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", off); }
const seatAt = V(0, 0, 0), DOWN = -.58;
function sit() { const m = mine, r = X.ride; m.g.updateMatrixWorld(true);
  if (r && r.flip) { // off the back, all the way around, and down on his tail
    const k = clamp((G.T - r.flip) / .62, 0, 1), q = r.off || (r.off = { p: player.ride.pos.clone(), a: bull.root.rotation.x, w: path(r.s) }), g = q.w.y + DOWN; player.ride.pos.set(q.p.x - q.w.fx * 1.5 * k, lerp(q.p.y, g, k * k) + S(k * PI) * .95, q.p.z - q.w.fz * 1.5 * k); bull.root.rotation.x = lerp(q.a, -6.2832, k); player.pose = "sit"; if (k >= 1 && !r.hit) { r.hit = true; sfx("bonk"); view.shake = .7; fx.dust(V(player.ride.pos.x, q.w.y + .2, player.ride.pos.z), 12); fx.stars(headPos()); } return; }
  seatAt.set(-.26, .44, 0).applyMatrix4(m.inn.matrixWorld); player.ride.pos.copy(seatAt); player.ride.ry = (r ? r.yaw : PI) + PI / 2; bull.root.rotation.x = -m.a - (r ? r.nose : 0); }
function film(cut) { // the camera rides the same road behind him. at the ramp it hangs back and lets him go
  const r = X.ride, T = tall(), a = r.flip ? 0 : r.a / 57.3, late = clamp((sAt(-88) - r.s) / 15, 0, 1), bend = clamp((-50 - r.s) / 16, 0, 1), w = r.w0 || path(r.s), b = path(r.s + (T ? 5.6 : 3.9) + 2.2 * bend + 2.6 * late, lerp(T ? 4.1 : 4.4, 2.25, bend)), x = player.ride.pos.x, z = player.ride.pos.z, y = w.y + .14 + r.hop * .75, f = r.flip ? -.2 : T ? 1.4 : 1.0;
  view.shot = { p: V(b.x, b.y + (T ? 1.89 : 1.59) + .55 * late, b.z), t: V((r.flip ? x : w.x) + w.fx * f, y + (T ? 1.35 : 1.45) + a * (T ? .5 : .45), (r.flip ? z : w.z) + w.fz * f - .2 * (1 - bend)), fov: T ? 58 : 56, see: 1 }; if (cut) view.cut = true; }
const ROAD = (s) => s > -46 ? 8.6 : s > -70 ? 9.8 : s > STRAIGHT ? 8.2 : 9.7; // down the hill he picks up speed, around the bend he doesn't
function stepRide(dt, t) {
  const r = X.ride, m = mine; if (!r.go) { sit(); film(); return; } if (r.end) { r.end += dt; r.v = Math.max(0, r.v - 13 * dt); } r.t += dt; const gone = FROM - r.s, era = clamp(Math.floor(gone / LAP), 0, PAY.length - 1), up = r.a > 9 || r.hop > .2, x = -88 - (STRAIGHT - r.s), pier = r.s < STRAIGHT;
  if (!r.flip) {
    r.w += ((held && !r.end ? 128 : -92) + (r.a - 56) * .9) * dt; r.w *= Math.exp(-2.1 * dt); r.a += r.w * dt; if (r.a <= 0) { if (r.a < 0 && r.w < -22) { sfx("bounce", .8); view.shake = .35; const q = path(r.s - 1); fx.dust(V(q.x, q.y + .14, q.z), 5); } r.a = 0; r.w = Math.max(0, r.w); } if (r.a > 98) { if (r.hop > .05 || r.fly) { r.a = 97; r.w = -20; } else { r.flip = G.T; sfx("crash"); sfx("yell"); view.shake = 1; } } // nobody falls off in the air
    if (!r.end) r.v += clamp((pier && x < LAND ? Math.sqrt(Math.max(.02, r.s - END) * 24) : ROAD(r.s)) - r.v, -14 * dt, 4 * dt);
  } else { r.a = Math.min(176, r.a + 210 * dt); r.v = Math.max(0, r.v - 9 * dt); const q = path(r.s + 1); if (Math.random() < dt * 24) r.v > .5 && fx.spark(V(q.x, q.y + .24, q.z), "#ffd27a", 4, 2); if (G.T - r.flip > 2.4) r.done = true; }
  const go = Math.min(r.v * dt, r.s - END); r.s -= go; if (up && !r.flip && !r.end) { r.sats += RATE * PAY[era] / 50 * go; r.air += dt; }
  if (era !== r.era) { r.era = era; if (era) { sfx("gate"); r.pop = G.T + .5; } }
  const w = r.w0 = path(r.s), [h, k] = pier ? hop(-88 - (STRAIGHT - r.s)) : [0, 0], was = r.hop; r.hop = h; r.yaw = w.yaw; r.nose = put(m.g, w, 0, h ? clamp(Math.atan(k), -.20, .36) : 0, h); m.up(r.a / 57.3); m.roll(go); sit(); film();
  // the end of the pier
  if (!r.show && r.s < -74) { r.show = 1; barge(15); } const J = X.jam; if (J) stepJam(J, r, dt);
  if (h && !r.fly && k < .36 && x < RAMP[1]) { r.fly = 1; sfx("whoosh"); } if (was > 0 && !h && r.fly === 1) { r.fly = 2; sfx("crash", .5); sfx("bounce", 1); view.shake = .9; fx.dust(V(w.x, w.y + .1, w.z), 16); if (cast.rivera) cast.rivera.bub("HEY! You'll scare the DIP!", 2.6); } if (r.fly === 2 && r.v > 2 && Math.random() < dt * 40) { const q = path(r.s + 1.2); fx.dust(V(q.x, q.y + .1, q.z), 2); }
  if (!r.end && !r.flip && r.s <= END + .06) { r.end = .001; sfx("win"); sfx("crowd"); } const cam = J && J.st >= 2 && !r.flip ? jamCam(J, r) : r.end || r.fly === 2 && !r.flip; if (cam === true) { r.last = (r.last || 0) + dt; const y = dockY(-99), T = tall(); view.shot = T ? { p: V(-97.6, y + 3.0, 37.4), t: V(-112, y + 4.2, 34.9), fov: 62, see: 1 } : { p: V(-98.2, y + 2.5, 38.0), t: V(-112, y + 3.6, 34.8), fov: 56, see: 1 }; if (!r.cut) { r.cut = 1; view.cut = true; } if (r.end && !r.yo) { r.yo = 1; X.riders.forEach((q, i) => { if (i % 3 === 0) bubble(q.p.root, pick(["YOOOOO!", "TO THE RIVER!", "THAT'S how you ride!"]), 2.4, 2.1); }); } if (r.end && r.last > 3.4) r.done = true; }
  const u = X.ui; if (u) { u.w.textContent = WHEN[era]; u.p.textContent = PAY[era] + " BTC"; u.s.textContent = n0(Math.min(21000, r.sats)); u.h.style.width = (1 - clamp((FROM - r.s) / LAP - era, 0, 1)) * 100 + "%"; u.a.style.left = clamp(r.a / 100, 0, 1) * 100 + "%"; u.top.classList.toggle("cut", G.T < (r.pop || 0)); u.top.classList.toggle("up", up); btn.classList.toggle("on", held); btn.parentNode.classList.toggle("film", !!J && J.st > 1 && J.st < 5); if (r.end || J && J.st >= 2) { btn.style.visibility = "hidden"; u.a.parentNode.style.visibility = "hidden"; } }
}
// ---------- somebody is always selling something at the end of the pier ----------
// Jamie stands on the last bench, right where the road ends. The quad comes off the ramp, he goes over the rail, and the camera goes with him.
const JX = -109.35, JZ = 36, SPLASH = [-117.4, 34.9], LEAP = .95, FLY = 1.10;
function stepJam(J, r, dt) {
  const j = cast.jamie, y0 = dockY(JX) + .53; J.t += dt;
  if (J.st === 0) { if (r.s < sAt(-86)) { J.st = 1; j.bub(pick(["Fresh fish! Slightly used!", "Pier for sale! One owner!", "Boat tours! Bring your own boat!"]), 1.7); } }
  else if (J.st === 1) { if (r.fly === 1 && !r.flip && r.hop && -88 - (STRAIGHT - r.s) < -93.8) { J.st = 2; J.t = 0; j.p.anim = "cheer"; j.bub("NOPE! NOPE! NOPE!", 1.5); sfx("yell"); } }
  else if (J.st === 2) { // turn around, one look, and over he goes
    const k = clamp((J.t - LEAP) / FLY, 0, 1), x = lerp(JX, SPLASH[0], k), z = lerp(JZ, SPLASH[1], k); j.o.rotation.y = lerp(PI / 2, -PI / 2, clamp((J.t - .55) / .32, 0, 1)); j.o.position.set(x, lerp(y0, waterY(x) - .9, k * k) + S(k * PI) * 2.1, z); if (k > 0) j.p.anim = "tumble"; j.p.body.rotation.x = k * .9;
    if (k >= 1) { J.st = 3; J.t = 0; J.wet = true; j.o.visible = false; sfx("spray"); sfx("glug"); view.shake = .5; const y = waterY(x); jamRiver.splash(x, z); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; fx.puff(x, y + .2, z, C(a) * 1.7, 3.2 + Math.random() * 3.2, S(a) * 1.7, "#b8d4f4", .45, 1.5, 1.2, 1.5); } } }
  else if (J.st === 3) { const x = SPLASH[0], z = SPLASH[1]; jamRiver.wade(x, -.2, z, 0); if (J.t > .85) { J.st = 4; J.t = 0; j.p.anim = "cheer"; j.p.body.rotation.x = 0; j.o.rotation.y = PI / 2 - .35; j.o.visible = true; jamRiver.splash(x, z, .5); sfx("spray"); j.bub(pick(["IT'S FREEZING!", "COLD! COLD! COLD!", "WHO PUT A RIVER HERE?"]), 1.6); } }
  else if (J.st === 4) { const x = SPLASH[0], z = SPLASH[1], by = -(1 - clamp(J.t / .3, 0, 1)) * 1.4 + S(G.T * 2.6) * .07; j.o.position.set(x, waterY(x) + by - 1.02, z); j.o.rotation.z = S(G.T * 3.1) * .08; jamRiver.wade(x, -.1, z, G.T); if (J.t > 1.8 && !J.two) { J.two = 1; j.p.anim = "wave"; j.bub(pick(["PIER'S STILL FOR SALE!", "I MEANT TO DO THAT!", "NO REFUNDS!"]), 1.6); } if (J.t > 3.3) J.st = 5; }
}
function jamCam(J, r) { // 2: from over the water, looking back at all of it coming. 3 and 4: over the rail, down at him. then everybody
  if (J.st > 4) { key(); return true; } const T = tall(), y = dockY(-111), one = J.st === 2 && J.t < LEAP + FLY * .52, id = one ? 1 : 2; if (J.cam !== id) { J.cam = id; view.cut = true; U.see.value = 0; } key(cast.jamie.pos, one ? 26 : 16);
  view.shot = one ? T ? { p: V(-113.9, y + 1.36, 37.0), t: V(-108, y + 1.80, 36.0), fov: 53, see: 0 } : { p: V(-114.1, y + 1.36, 37.5), t: V(-108, y + 1.66, 36.1), fov: 46, see: 0 }
    : T ? { p: V(-111.6, y + 2.35, 36.9), t: V(-117.2, y - .05, 34.95), fov: 56, see: 0 } : { p: V(-111.6, y + 2.3, 37.4), t: V(-117.2, y + .15, 34.95), fov: 44, see: 0 };
  return false;
}
const key = (p, k = 9, x = -1.1, y = 2.5, z = 1.2) => { G.key = p ? (G.key || V(0, 0, 0)).set(p.x + x, p.y + y, p.z + z) : null; G.bullLight.intensity = p ? k : 9; }; // the bull's own light, borrowed
function jamIn() { // he's always there. if somebody just knocked him over, or he's swimming home from a yacht, that part is over now
  const j = cast.jamie; if (j.st !== "home") { j.st = "home"; j.p.body.rotation.x = 0; j.p.body.position.y = 0; j.p.rate = 7; } jamRiver.hold(true); X.jam = { st: 0, t: 0, mode: j.mode, pos: j.pos.clone(), ry: j.o.rotation.y, vis: j.o.visible, board: j.board.visible }; j.mode = "scene"; j.hold = true; j.o.visible = true; j.board.visible = j.cig.visible = j.squeegee.visible = false; j.o.position.set(JX, dockY(JX) + .53, JZ); j.o.rotation.set(0, PI / 2, 0); j.p.anim = "sell";
}
function jamOut() { const J = X.jam, j = cast.jamie; X.jam = null; key(); jamRiver.hold(false); if (!J) return false; j.p.body.rotation.x = 0; j.o.position.copy(J.pos); j.o.rotation.set(0, J.ry, 0); j.o.visible = J.vis; j.board.visible = J.board; j.hold = false; jamieRest(45); if (J.mode === "scene") j.mode = "scene"; return !!J.wet; }
// where everybody rides on the way down, and where they stop: x and how far left of the middle
const LINE = { 0: [5.4, -1.9, 1, -101.6, -3.0], 5: [10.2, .5, 1, -104.7, -3.3], 1: [8.4, -2.6, 0, -103.0, 2.9], 7: [14.6, -1.2, 1, -107.5, -4.6], 2: [-5.2, -2.3, 1, -96.8, -2.0], 6: [18.6, 1.0, 0, -107.4, 4.8], 3: [12.6, 2.0, 0, -106.2, 2.6], 8: [-9.0, -1.4, 1, -93.4, -2.0], 4: [-12.4, -3.0, 1, -90.4, -2.0] };
async function rideIt() {
  const n = cast.dee, keep = { x: BULLAT[0], z: BULLAT[1] }; mood.tf = 1; await wait(.45); clear(); lanes(true); box.off = true; n.o.visible = false; const jam = cast.jamie, jv = jam.o.visible; const r = X.ride = { s: FROM, v: 7.1, a: 0, w: 0, t: 0, era: 0, sats: 0, air: 0, hop: 0, nose: 0, yaw: PI, go: false, done: false }; player.ride = { pos: V(0, 0, 0), ry: 0 }; player.pose = "moto"; bull.root.rotation.order = "YXZ"; mine.g.position.set(r.s, -.14, MID); mine.g.rotation.set(0, PI, 0); mine.up(0);
  if (call(-1, 40)) for (const q of X.riders) { const [a, z, right, ex, el] = LINE[q.i]; q.slot = a; q.sz = MID + z; q.side2 = right ? -2.0 : 1.6; q.spot = [ex, el]; q.c.s = r.s - a; q.c.z = q.sz; q.v = 7.1; driveOn(q.c); }
  showRun(true); jamIn(); const near = npcs.filter(q => !q.fixed && !q.off && q.o.visible && q !== jam && q.pos.x < -56); for (const q of near) q.o.visible = false; // the road is his
  X.said = 9; film(true); sit(); openUi(); mood.tf = 0; for (const w of ["3", "2", "1"]) { toast(w, true, .5); sfx("tick"); await wait(.55); } toast("RIDE!", true, .8); sfx("horn"); r.go = true; const stop = way(() => { r.done = true; }); await until(() => r.done, 50); stop(); closeUi(); mood.tf = 1; await wait(.45);
  const wet = jamOut(); showRun(false); for (const q of near) q.o.visible = true; X.ride = null; bull.root.rotation.x = 0; bull.root.rotation.order = "XYZ"; clear(); park(); box.off = false; lanes(false); n.o.visible = true; jam.o.visible = jv; player.ride = null; player.pose = null; player.pos.set(keep.x, 0, keep.z); player.y = null; face(...HOME); base(true); mood.tf = 0; await wait(.2); const sats = Math.min(21000, Math.round(r.sats)); if (sats) earn(sats); if (sats > X.best) X.best = sats; return { sats, flip: !!r.flip, wet };
}
// ---------- the scene ----------
const base = (cut) => { tall() ? shot(-15.0, 1.7, 15.8, -18.35, 1.3, 12.75, 42, cut) : shot(-14.4, 1.75, 17.5, -17.9, 1.15, 13.0, 50, cut); view.shot.see = 0; };
export async function riders() {
  const n = cast.dee, first = !X.met++; P.hold = V(-14.3, 0, 17.7); /* the cars wait while they talk, the camera stands in the road */ const stop = way(() => { P.hold = null; }); player.pos.set(BULLAT[0], 0, BULLAT[1]); face(...HOME); n.p.anim = "talk"; base(); let rode = 0;
  if (first) { await say(DE, "You heard us coming, right? Everybody hears us coming."); await say(BB, "What's RR?"); await say(DE, "Reward Riders. Somebody finds a block, they get paid a reward. So we ride."); await say(BB, "Why's there a different number on every quad?"); await say(DE, "That's what a block paid. 50 at the start. Then 25. Then 12 and a half. Little guy in the back is 3 and an eighth. That's today."); }
  else await say(DE, pick(["Back for more! How's your tail?", "The horns make you top heavy. I love it."]));
  for (;;) {
    n.p.anim = "arms"; const w = await ask(DE, rode ? "Go again?" : "You want to ride mine?", [["🛞 Let me ride it", 1], ["👀 Just watch them go by", 2], ["I'm good", 0, true]]); if (!w) break;
    if (w === 2) { n.p.anim = "callout"; sfx("horn"); await say(DE, "YOOOO! BRING IT AROUND!", true); X.show = true; clear(); lanes(true); call(-1, 44); X.said = 0; const lead = X.riders[0].m.g.position; await tween(2.9, () => { const T = tall(); view.cut = true; U.see.value = 0; key(lead, 20, -3.4, 1.9, 1.0); view.shot = { p: V(lead.x - (T ? 4.4 : 3.9), 1.02, lead.z + (T ? .62 : 1.05)), t: V(lead.x + .4, T ? .98 : .96, lead.z - (T ? .05 : .15)), fov: T ? 46 : 42, see: 0 }; }, k => k); key(); const cam = (x, z) => { shot(-20.5, 1.25, 20.75, x, 1.35, z, tall() ? 40 : 55, true); view.shot.see = 0; U.see.value = 0; }; cam(-9, 18.0); await wait(3.0); cam(-31, 18.0); await wait(2.8); X.show = false; lanes(false); base(true); await say(BB, "Where are they going?"); await say(DE, "Around the block. It's always the block.", true); continue; }
    if (!rode) { await say(DE, "The whole crew rides with you. All the way down to the pier. There's a ramp. Don't think about the ramp."); await say(DE, "Hold it up as long as you can. The reward gets cut in half the whole way. So the START is where the money is.", true); } const { sats, flip, wet } = await rideIt(); rode++; n.p.anim = "talk";
    if (flip) await say(DE, pick(["Everybody eats the street once. Your horns are fine. The street's not.", "You went all the way over! Beautiful! Never do it again!"])); else await say(DE, sats > 15000 ? "You were BORN with a back wheel!" : sats > 6000 ? "Not bad for a guy with hooves." : "You kept that street from floating away. Real good.");
    if (wet && !X.splash) { X.splash = 1; await say(BB, "I think Jamie's in the river."); await say(DE, "Again?"); }
    await say(DE, `${n0(sats)} sats.`); if (!X.told) { X.told = 1; await say(BB, "What if I never put it down? From start to end?"); await say(DE, "21,000. Not one sat more."); await say(BB, "Why not?"); await say(DE, "'Cause every ride's half the last one. Half of a half of a half. You can add forever, you never get past it. That's Bitcoin. 21 million.", true); }
  }
  stop(); P.hold = null; n.p.anim = "arms";
}
export const crewQa = { X, cars: () => P.cars, call, clear, riders: () => X.riders, mine: () => mine, WHO, hold: grab };
void angDiff; void C;
