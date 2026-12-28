// 🍦 The Soft Fork ice cream truck. It drives around: down the avenue, over to the curb, everybody under four feet tall comes running and gets in line, and then it's off again.
// Down the hill, through the tunnel, back up the other side of the street, and around again. The song is our own, and it's twenty one notes long.
import * as THREE from "three";
import { G, say, ask, wait, until, way, pay, pick, rand, lerp, clamp } from "./core.js";
import { player, shot, hold, face, headPos, view, camera } from "./play.js";
import { cast, Npc } from "./cast.js";
import { P } from "./props.js";
import { groundY, hits, lamps } from "./city.js";
import { addWheels } from "./cars.js";
import { findPath } from "./world.js";
import { F, drawBitcoin, fit, thing } from "./kit.js";
import { fx } from "./fx.js";
import { sfx, truckSong } from "./audio.js";
import { mood, broke, item } from "./story.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", FF = "Frosty Frank";
const LANE = 16.35, BACK = 19.1, CURB = 15.25; // going west, going east, and pulled over
// where it pulls over: the middle of the truck, the line, where they come from, where they go and eat it
const STOPS = [
  { x: -5.0, line: [[-4.05, 13.1], [-3.2, 12.5], [-2.3, 12.35], [-1.45, 12.5], [-.6, 12.7]], from: [[-20.6, 9.6], [-14.2, -9.4], [11.8, 6.4], [2.4, -7.6], [9.2, 9.4], [-24.4, 1.4]], eat: [[-8.0, 9.4], [-.2, 9.6], [1.6, 11.4], [-9.0, 12.6], [2.6, 8.2]] },
  { x: 20.0, line: [[20.95, 13.1], [20.95, 12.25], [20.9, 11.4], [20.8, 10.55], [20.9, 9.7]], from: [[31.4, 11.2], [12.0, 5.4], [30.2, 7.6], [9.4, 9.2], [16.4, 6.2], [33.4, 12.8]], eat: [[17.4, 11.6], [16.2, 12.8], [18.0, 8.8], [28.2, 13.3], [15.6, 11.0]] }];
const KEY = V(0, 0, 0), T = { c: null, next: 0, todo: true, t: 0, quiet: 0, gone: false, show: false, serve: 0, call: false }, kids = []; let cone = null, warm = null; export const truckQa = { T, STOPS, kids };
export const parked = () => !!(T.c && T.c.park && !T.c.ctrl);
const at = (lx, lz) => [T.c.o.position.x - lx, T.c.o.position.z - lz], stopAt = () => STOPS[T.next];
// what the big button, the map and the camera want to know. it's always about the place where he pulls over next
export const TRUCK = { id: "icecream", label: "🍦 Soft Fork ice cream", get at() { return [stopAt().x - 1.2, 12.95]; }, r: 2.4, get face() { return [stopAt().x + .5, 16]; }, away: () => !parked(), get cam() { const x = stopAt().x, T1 = innerHeight > innerWidth; return T1 ? [x + .5, 2.35, 8.3, x - .30, 1.75, 14.6, 53] : [x + 1.3, 2.25, 9.5, x - .05, 1.85, 14.8, 50]; }, fn: icecream };
export function buildTruck(scene) {
  const tr = new THREE.Group(), body = new THREE.Group(); tr.add(body); scene.add(tr); const W = "#e2ddd2", PK = "#ff7aa8", OR = "#f7931a", MT = "#8ae0c8";
  body.add(thing(b => {
    b.box("paint", 4.9, .26, 1.5, "#15171b", 0, .56, 0).soft("gloss", 3.7, .82, 2.08, .07, W, -.55, 1.08, 0).soft("gloss", 3.7, .34, 2.08, .07, W, -.55, 2.66, 0).box("gloss", .10, 1.2, 2.02, W, -2.33, 2.0, 0).box("gloss", .10, 1.2, 2.02, W, 1.25, 2.0, 0).box("gloss", 3.5, 1.2, .06, W, -.55, 2.0, -.99).box("gloss", .62, 1.2, .06, W, .92, 2.0, .99).box("gloss", .62, 1.2, .06, W, -2.02, 2.0, .99).box("paint", 3.4, .02, 1.9, "#2a2c33", -.55, 1.02, 0).box("paint", 3.4, 1.2, .03, "#d8a878", -.55, 2.0, -.94, { glow: .05 });
    b.soft("gloss", 1.25, 1.75, 1.98, .16, W, 1.86, 1.62, 0).soft("gloss", .55, .72, 1.92, .12, W, 2.55, 1.02, 0).box("gloss", .03, .74, 1.62, "#05070a", 2.475, 1.92, 0, { rz: .10 }); for (const s of [-1, 1]) b.box("gloss", .72, .66, .03, "#05070a", 1.92, 1.94, s * .985).box("metal", .04, .04, .24, "#2a2d33", 2.35, 1.8, s * 1.06).soft("paint", .08, .30, .18, .03, "#15171b", 2.38, 1.95, s * 1.20).cyl("chrome", .12, .12, .04, "#fff", 2.83, 1.10, s * .66, { rz: PI / 2, glow: 2.6 }).box("paint", .02, .10, .24, "#ff9a10", 2.83, .84, s * .70, { glow: 1.4 }).box("paint", .02, .14, .16, "#c01810", -2.42, 1.0, s * .84, { glow: 1.6 });
    b.soft("chrome", .16, .20, 2.06, .05, "#d8dce2", 2.84, .62, 0).box("chrome", .03, .22, .8, "#aeb4bc", 2.835, 1.06, 0); for (const s of [-1, 1]) { b.box("gloss", 5.1, .16, .012, PK, .12, 1.30, s * 1.045).box("gloss", 5.1, .07, .012, OR, .12, 1.17, s * 1.045).box("gloss", 5.1, .07, .012, MT, .12, 1.09, s * 1.045); for (let i = 0; i < 34; i++) b.box("paint", .075, .022, .012, [PK, OR, MT, "#ffd23a", "#7a5aff"][i % 5], -2.25 + (i * .619) % 3.4, .78 + (i * .37) % .24, s * 1.045, { rz: i * 1.3 }); for (let i = 0; i < 17; i++) b.sph("gloss", .035, ["#ffe0a0", "#ff9ac0", "#a0ffe0"][i % 3], -2.3 + i * .22, 2.86, s * 1.02, { n: 8, glow: 1.7 }); }
    b.box("chrome", 2.26, .05, .44, "#d8dce2", -.55, 1.49, 1.18).soft("gloss", 2.34, .05, .70, .02, PK, -.55, 2.62, 1.34, { rx: .32 }); for (let i = 0; i < 6; i++) b.box("gloss", .19, .056, .702, W, -1.53 + i * .39, 2.622, 1.34, { rx: .32 }); b.box("metal", .5, .55, .5, "#c8ccd2", -1.3, 1.75, -.60).cyl("chrome", .035, .03, .14, "#d8dce2", -1.42, 1.60, -.30, { n: 10 }).cyl("chrome", .035, .03, .14, "#d8dce2", -1.18, 1.60, -.30, { n: 10 }).box("paint", 1.3, .03, .28, "#e8c890", -.1, 1.52, -.72); for (let i = 0; i < 6; i++) b.cyl("paint", .052, .02, .19, "#d89a4a", -.6 + i * .2, 1.64, -.72, { n: 10 });
    b.box("paint", 2.7, .86, .16, "#15171b", .10, 3.26, 0); const sign = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#c8306c"); g.addColorStop(1, "#c8600a"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; fit(c, "SOFT FORK", w / 2, h * .42, w * .92, h * .72, F.fat); c.fillStyle = "#3a1404"; fit(c, "ICE CREAM  ·  BACKWARDS COMPATIBLE", w / 2, h * .85, w * .9, h * .17, F.sign); }; for (const s of [-1, 1]) b.face(2.62, .78, 190, sign, .10, 3.26, s * .085, { ry: s < 0 ? PI : 0, glow: .30 });
    b.face(.58, 1.04, 330, (c, w, h) => { c.fillStyle = "#fff8ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#e0407a"; fit(c, "MENU", w / 2, h * .09, w * .8, h * .12, F.fat); c.fillStyle = "#2a1404"; [["SOFT FORK", "3,000"], ["HARD FORK", "6,000"], ["LIGHTNING POP", "2,000"]].forEach(([a, p], i) => { fit(c, a, w / 2, h * (.24 + i * .17), w * .92, h * .10, F.fat); c.fillStyle = "#e0641e"; fit(c, p + " SATS", w / 2, h * (.315 + i * .17), w * .8, h * .065, F.sign); c.fillStyle = "#2a1404"; }); c.fillStyle = "#c01810"; fit(c, "NO MEME COINS", w / 2, h * .80, w * .92, h * .10, F.fat); fit(c, "STOP ASKING, JAMIE", w / 2, h * .90, w * .9, h * .07, F.sign); }, .92, 2.02, 1.025, { ry: 0, glow: .10 }); b.face(1.2, .30, 260, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#c01810"; fit(c, "WATCH FOR CHILDREN", w / 2, h * .34, w * .94, h * .50, F.fat); c.fillStyle = "#222"; fit(c, "AND ONE LARGE BULL", w / 2, h * .76, w * .9, h * .36, F.sign); }, -2.445, 1.35, 0, { ry: -PI / 2, glow: .3 }); b.shadow(0, 0, 7.6, 4.0);
  }));
  cone = new THREE.Group(); cone.position.set(-1.75, 2.80, 0); body.add(cone); cone.add(thing(b => {
    const swirl = (x, y, z, s) => b.at(x, y, z, 0, () => { b.cyl("paint", .34, .06, .95, "#d8923a", 0, .48, 0, { n: 18, glow: .06 }); for (let i = 0; i < 5; i++) b.shape("paint", new THREE.TorusGeometry(.10 + i * .058, .013, 5, 20), "#a8641e", 0, .18 + i * .18, 0, { rx: PI / 2 }); for (let i = 0; i < 5; i++) b.shape("gloss", new THREE.TorusGeometry(.30 - i * .058, .135 - i * .012, 10, 26), i % 2 ? "#fff6e4" : "#fffdf6", 0, 1.0 + i * .175, 0, { rx: PI / 2 + .08, glow: .22 }); b.cyl("gloss", .012, .09, .26, "#fffdf6", .02, 1.92, 0, { n: 12, rz: -.25, glow: .22 }); }, s);
    swirl(0, 0, 0, 1.02); b.cyl("paint", .30, .30, .05, "#5a2f14", .33, 1.32, .30, { rx: PI / 2, ry: -.4, n: 30 }); b.face(.54, .54, 220, (c, w, h) => { c.fillStyle = "#5a2f14"; c.fillRect(0, 0, w, h); drawBitcoin(c, w / 2, h / 2, w * .5, "#5a2f14", "#ffb84a"); }, .318, 1.32, .33, { ry: -.4, round: true, glow: .5 });
  }));
  const ws = addWheels(tr, [1.75, -1.55], .92, 1.08); tr.userData.body = body; tr.userData.roll = (d) => { for (const [w, s] of ws) w.rotation.y += d / .38 * s; }; tr.position.set(60, -.14, LANE); tr.rotation.y = PI;
  const c = T.c = P.truck = { o: tr, dir: -1, sp: 6.0, v: 6, name: "truck", own: true, z: LANE, hit: { id: "car:truck", x: 60, y: 1.5, z: LANE, hx: 2.75, hy: 1.6, hz: 1.2, ry: 0 }, tall: 1.6, turn: (east) => { if (east) { c.dir = -1; c.s = 62; c.z = LANE; tr.rotation.set(0, PI, 0); T.next = 1 - T.next; T.todo = true; } else { c.dir = 1; c.s = -93; c.z = BACK; } } }; hits.push(c.hit); P.cars.push(c);
  warm = { x: 60, y: 1.9, z: 13.2, color: new THREE.Color("#ffd0b0"), power: 0, reach: 7 }; lamps.push(warm);
  const n = new Npc("frank", FF, { head: "head_wide", skin: "#f0c6a4", hair: null, hat: "hat_paper", stache: 1, stacheC: "#5a3a20", top: "top_tee", topC: "#b8b4a8", apron: "#d85a88", pantC: "#fff" }, 60, 14, PI, "hips", ["When I park, the song stops. That's the rule."], { fixed: true, y: .5 }); n.off = true; n.o.visible = false; scene.add(n.o);
  [["pip", "Pip", { head: "head_lean", skin: "#e2ad86", hair: "hair_crop", hairC: "#a8582a", top: "top_tee", topC: "#39c3d3", pants: "pants_slim", pantC: "#26344f" }, .70, ["I got four quarters and a button!", "One scoop is a hundred million licks. I counted."]],
   ["coco", "Coco", { head: "head_fem", skin: "#5a3520", hair: "hair_afro", top: "top_tee", topC: "#ff5a8a", pants: "pants_slim", pantC: "#f4f0e4" }, .66, ["I was FIRST. Ask anybody. Don't ask Milo.", "You can't skip ahead. That's what a line IS."]],
   ["milo", "Milo", { head: "head_lean", skin: "#a86f48", hair: null, hat: "hat_cap", hatC: "#2a6ac8", top: "top_hoodie", topC: "#ffd23a", pants: "pants_jeans", pantC: "#33507a" }, .76, ["My sister said get her one. I'm gonna eat it.", "I heard that song from my BATHTUB."]],
   ["zee", "Zee", { head: "head_fem", skin: "#c98f66", hair: "hair_bun", hairC: "#1c1410", top: "top_hoodie", topC: "#7a5aff", pants: "pants_slim", pantC: "#1c1d22" }, .72, ["Is the soft one still ice cream? It IS? Okay good.", "No cutting, mister. Even if you're gold."]],
   ["tiny", "Tiny", { head: "head_wide", skin: "#7d4c2e", hair: "hair_crop", top: "top_tee_big", topC: "#39a04a", pants: "pants_jeans", pantC: "#26344f" }, .84, ["They call me Tiny. It's a joke.", "I'm getting two. One for now and one for the walk to the couch."]]
  ].forEach(([id, name, look, h, lines], i) => { const q = new Npc(id, name, { shoeC: "#f4f4ee", ...look }, 70, 13, 0, "idle", lines, { fixed: true, h }); q.off = true; q.o.visible = false; scene.add(q.o); kids.push({ n: q, i, st: "off", sp: 3.9 + (i * 7 % 5) * .16, t: 0, path: [], slot: i }); });
}
// ---------- the kids ----------
const seen = (x, z) => { const c = camera.position, d = Math.hypot(x - c.x, z - c.z); if (d > 40) return false; const q = V(x, 1, z).project(camera); return q.z < 1 && Math.abs(q.x) < 1.08 && Math.abs(q.y) < 1.1; };
const road = (k, to) => { const p = k.n.pos; k.path = findPath(V(p.x, 0, p.z), V(to[0], 0, to[1])) || [V(to[0], 0, to[1])]; };
const go = (k, sp, dt) => { const p = k.path[0]; if (!p) return true; if (k.n.p.go(p.x, p.z, sp, dt, k.path.length > 1 ? .35 : .12)) k.path.shift(); k.n.pos.y = groundY(k.n.pos.x, k.n.pos.z); return !k.path.length; };
const lick = (p, g, t) => { g[12] = -.09; g[13] = 1.47 + S(t * 5) * .03; g[14] = .27; g[7] = .10 + S(t * 5) * .06; };
function kidOff(k) { k.st = "off"; k.n.off = true; k.n.o.visible = false; k.n.p.over = null; if (k.cone) k.cone.visible = false; }
function cones(k) { if (!k.cone) { k.cone = item(k.i % 2 ? "cone2" : "cone"); k.cone.scale.setScalar(1.1); k.n.p.hold(k.cone, "R"); } k.cone.visible = true; k.n.p.over = lick; }
function callKids() { const s = stopAt(), free = s.from.map(q => [q, (seen(...q) ? 50 : 0) + Math.random() * 6 + Math.max(0, 11 - Math.hypot(q[0] - s.line[0][0], q[1] - s.line[0][1])) * 5]).sort((a, b) => a[1] - b[1]).map(q => q[0]); T.line = []; kids.forEach((k, i) => { const f = free[i % free.length]; kidOff(k); k.st = "soon"; k.t = i * .55; k.f = [f[0] + (i % 2) * .5, f[1] + (i % 3) * .4]; }); }
const near = (n, d) => !G.busy && n.pos.distanceTo(player.pos) < d;
const YES = ["ICE CREAM!", "WAIT FOR ME!", "IT'S HERE! IT'S HERE!", "MOM! MOM! TWO THOUSAND SATS!", "RUN! RUN! RUN!"], WANT = ["One soft fork, please!", "SPRINKLES! ALL the sprinkles!", "The pink one! No, the white one! No, the pink one!", "Do you take Lightning?", "My mom said I could get two! She did NOT say that!"], GOT = ["YESSS!", "It's so GOOD!", "BRAIN! MY BRAIN!", "Best block EVER!", "Mine's bigger than yours!"];
function stepKids(dt, t) {
  const c = T.c, s = stopAt(), line = T.line || [];
  for (const k of kids) { const n = k.n; if (k.st === "off") continue; k.t -= dt;
    if (k.st === "soon") { if (k.t > 0) continue; n.off = false; n.o.visible = true; n.pos.set(k.f[0], groundY(...k.f), k.f[1]); k.st = "run"; k.slot = line.length; line.push(k); road(k, s.line[k.slot]); if (near(n, 22)) n.bub(YES[k.i], 2.2); }
    else if (k.st === "run" || k.st === "step") { if (go(k, k.st === "run" ? k.sp : 1.5, dt)) { k.st = "line"; k.t = rand(.5, 2); n.p.anim = k.slot ? "cheer" : "idle"; } }
    else if (k.st === "line") { const a = s.line[k.slot], b = k.slot ? s.line[k.slot - 1] : [a[0], 16]; n.p.turn(Math.atan2(b[0] - a[0], b[1] - a[1]), dt, 6); if (k.t < 0) { k.t = rand(1.6, 4); n.p.anim = pick(k.slot ? ["idle", "cheer", "hips", "wave", "idle"] : ["reach", "idle"]); } }
    else if (k.st === "away") { if (go(k, 1.45, dt)) { k.st = "eat"; k.t = rand(8, 14); n.p.anim = "idle"; } }
    else if (k.st === "eat") { n.p.turn(k.i * 1.3, dt, 3); if (k.t < 0) { k.st = "home"; road(k, s.from.slice().sort((a, b) => Math.hypot(b[0] - camera.position.x, b[1] - camera.position.z) - Math.hypot(a[0] - camera.position.x, a[1] - camera.position.z))[k.i % 3]); } }
    else if (k.st === "home") { const done = go(k, 1.7, dt); if (done || !seen(n.pos.x, n.pos.z) && n.pos.distanceTo(player.pos) > 9) kidOff(k); }
  }
  // one at a time, up to the window
  const f = line[0]; if (!c.park || !f || G.busy === "icecream") return; if (f.st !== "line") { T.serve = 0; return; } const was = T.serve; T.serve += dt; const on = (x) => was < x && T.serve >= x, fr = cast.frank;
  if (on(.4)) { f.n.p.anim = "reach"; f.t = 9; if (near(f.n, 12)) f.n.bub(pick(WANT), 2.0); } if (on(1.7)) { fr.p.anim = "reach"; if (near(fr, 12) && Math.random() < .6) fr.bub(pick(["One cone, coming up!", "NEXT!", "Two thousand sats, boss.", "No meme coins, kid."]), 1.6); }
  if (on(2.9)) { cones(f); fr.p.anim = "hips"; f.n.p.anim = "cheer"; if (near(f.n, 12)) { sfx("coin", .35); f.n.bub(pick(GOT), 1.8); } }
  if (T.serve > 3.9) { T.serve = 0; line.shift(); f.st = "away"; road(f, s.eat[f.i]); line.forEach((k, i) => { k.slot = i; if (k.st === "line" || k.st === "step") { k.st = "step"; road(k, s.line[i]); } else road(k, s.line[i]); }); }
}
// ---------- the truck, every frame. how fast it goes and what it stops for is in the traffic, same as every car ----------
const LINES = { roll: ["CAN'T STOP HERE! NEXT BLOCK!", "FOLLOW THE SONG!", "WATCH THE ICE CREAM!"] };
export const holler = () => pick(LINES.roll);
function fresh() { const c = T.c; c.park = false; c.stop = undefined; c.hit.id = "car:truck"; T.serve = 0; T.line = []; kids.forEach(kidOff); cast.frank.off = true; cast.frank.o.visible = false; }
export function stepTruck(dt, t) {
  const c = T.c, o = c.o, fr = cast.frank; if (T.show) { pose(fr); return; } // the tour parked it for a picture
  if (G.busy === "robotaxi" && !c.ctrl) { c.ctrl = c.mine = true; o.visible = false; } if (c.mine && G.busy !== "robotaxi") { c.mine = c.ctrl = false; o.visible = true; o.position.x = 60; }
  if (c.ctrl) { if (!T.gone) { T.gone = true; fresh(); } warm.power = 0; song(0, dt); return; }
  if (T.gone) { T.gone = false; c.dir = -1; o.position.set(60, -.14, LANE); o.rotation.set(0, PI, 0); c.s = c.px = 60; c.tilt = false; c.z = LANE; c.v = c.sp; T.todo = true; }
  const s = stopAt(), d = c.dir < 0 ? c.s - s.x : 999; if (d < -3 && T.todo && !c.park) T.todo = false; c.busy = !!c.park || T.todo && d < 40 && d > -3; if (T.todo && c.dir < 0 && (c.stop !== undefined || d < 60 && !(P.moto && d > 23))) { c.stop = s.x; if (d < 23 && !(T.line && T.line.on === s)) { callKids(); T.line.on = s; } }
  const over = c.dir < 0 && c.stop !== undefined && d < 8.5, z = c.dir < 0 ? (over ? CURB : LANE) : BACK, was = c.z; if (c.s > -60) c.z += clamp(z - c.z, -1, 1) * Math.min(1, dt * .42 * Math.max(over ? .9 : .5, c.v));
  if (c.s > -47 && !c.tilt) o.rotation.y = (c.dir < 0 ? PI : 0) - c.dir * -1 * clamp((c.z - was) / Math.max(dt, .001) / Math.max(1.6, c.v), -.3, .3) * .8;
  if (!c.park && c.stop !== undefined && d < .25 && c.v < .3) { c.park = true; T.t = 0; T.serve = 0; T.call = false; c.hit.id = "icecream"; fr.off = false; fr.o.visible = true; fr.p.anim = "wave"; if (player.pos.distanceTo(o.position) < 34 && (!G.busy || G.busy === "icecream")) sfx("icebell"); }
  if (c.park) { T.t += dt; if (T.t > 1.8 && fr.p.anim === "wave") fr.p.anim = "hips"; const close = player.pos.distanceTo(o.position) < 8, line = T.line || []; if (G.busy !== "icecream" && T.t > (close ? 80 : 32) && (!line.length || T.t > 60)) { c.park = false; c.stop = undefined; T.todo = false; c.hit.id = "car:truck"; fr.off = true; fr.o.visible = false; line.forEach(k => { k.st = "away"; road(k, s.eat[k.i]); }); T.line.length = 0; } }
  const fold = clamp((-58 - c.s) / 9, 0, 1); cone.rotation.z = fold * fold * (3 - 2 * fold) * 1.62; o.userData.body.position.y = c.park ? 0 : Math.abs(S(t * 9)) * .008 * Math.min(1, c.v); // the big cone lies down for the tunnel
  if (G.busy === "icecream") { const q = player.pos; G.key = KEY.set(q.x - .9, q.y + 2.6, q.z - 2.1); } else if (G.key === KEY) G.key = null; // his light stays on him, off the sign
  warm.x = o.position.x + .3; warm.z = o.position.z - 2.0; warm.power += ((c.park ? 7 : 0) - warm.power) * Math.min(1, dt * 3); pose(fr); stepKids(dt, t);
  const far = camera.position.distanceTo(o.position), low = player.pos.y < -7 || player.pos.y > 9; song(c.park || t < T.quiet || low || G.busy && G.busy !== "icecream" ? 0 : Math.pow(clamp(1 - far / 52, 0, 1), 1.5), dt);
}
let vol = 0; function song(v, dt) { vol += clamp(v - vol, -dt * 1.6, dt * .9); truckSong(vol); }
function pose(fr) { const [x, z] = at(-.55, .25); fr.pos.set(x, T.c.o.position.y + .64, z); if (fr.p.anim !== "x") fr.o.rotation.y = PI; }
export function tourTruck(on) { const c = T.c, o = c.o, fr = cast.frank, s = STOPS[0]; T.show = on; if (on) { o.visible = true; o.position.set(s.x, -.14, CURB); o.rotation.set(0, PI, 0); cone.rotation.z = 0; T.next = 0; fr.off = false; fr.o.visible = true; fr.p.anim = "wave"; kids.forEach((k, i) => { const a = s.line[i], b = i ? s.line[i - 1] : [a[0], 16]; k.n.off = false; k.n.o.visible = true; k.n.pos.set(a[0], groundY(...a), a[1]); k.n.o.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); k.n.p.anim = i % 2 ? "cheer" : "idle"; }); } else { o.visible = false; T.gone = false; fresh(); T.gone = true; } }
// ---------- somebody wants ice cream and the truck is not here ----------
async function hail() {
  const c = T.c, s = stopAt(), T1 = innerHeight > innerWidth, d = c.s - s.x; if (!(c.dir < 0 && T.todo && d > 6 && d < 48)) { mood.tf = 1; await wait(.42); fresh(); c.dir = -1; c.tilt = false; let x = s.x + 33; while (P.cars.some(q => q !== c && q.dir < 0 && !q.ctrl && Math.abs(q.o.position.x - x) < 7.5) && x < 60) x += 2; c.o.position.set(x, -.14, LANE); c.o.rotation.set(0, PI, 0); c.s = c.px = x; c.z = LANE; c.v = 5; T.todo = true; mood.tf = 0; }
  G.lightHold = "green"; const stop = way(() => { G.lightHold = null; }); T1 ? shot(s.x + 1.2, 3.5, 5.0, s.x + 2.3, 1.35, 14.4, 60, true) : shot(s.x + 1.5, 3.1, 6.0, s.x + 2.3, 1.45, 14.6, 56, true); view.shot.see = 0; player.ry = PI / 2; player.pose = null; await until(() => parked(), 22); stop(); G.lightHold = null; await wait(.8);
}
// ---------- the Soft Fork truck ----------
let ate = 0;
async function icecream() {
  if (!parked()) { await hail(); const e = TRUCK; shot(...e.cam, true); view.shot.see = 0; } if (!parked()) return; T.t = 0; const zee = kids.find(k => k.st === "line"); if (zee) zee.n.bub("HEY! There's a LINE!", 2.2);
  if (!ate++) { await say(FF, "Welcome to Soft Fork! It's ice cream, but better, and it still works with all your old spoons!"); await say(BB, "That song's been stuck in my head all day."); await say(FF, "Twenty one notes. There's never gonna be a twenty two."); }
  let first = true; for (;;) {
    const w = await ask(FF, first ? "What are we having, big fella?" : "Anything else?", [["🍦 Soft Fork cone, 3,000", "soft"], ["🍨 The Hard Fork, 6,000", "hard"], ["⚡ Lightning pop, 2,000", "pop"], ["🔇 Stop the song, 5,000", "hush"], ["I'm good, Frank", 0, true]]); first = false; if (!w) { await say(FF, "Tell your friends! Tell Jamie NOTHING!", true); return; }
    const cost = { soft: 3000, hard: 6000, pop: 2000, hush: 5000 }[w]; if (await broke(FF, cost)) continue; pay(cost); const close = () => { shot(player.pos.x - 1.15, 2.1, player.pos.z - 2.65, player.pos.x, 1.72, player.pos.z + .1, 42); view.shot.see = 0; };
    if (w === "soft") { hold(item("cone")); player.pose = "offer"; await wait(.5); close(); face(player.pos.x - 1.2, player.pos.z - 3); player.pose = "eat"; for (let i = 0; i < 4; i++) { sfx("crunch"); await wait(.42); } hold(null); player.pose = "freeze"; mood.tc.set(.55, .8, 1); mood.ta = .45; sfx("laser"); await say(BB, "BRAIN! MY BRAIN!"); mood.ta = 0; player.pose = null; await say(FF, "That's the upgrade kicking in. Totally optional. You could've said no."); }
    else if (w === "hard") { hold(item("cone")); const two = item("cone2"); hold(two, true); player.pose = "ball"; close(); face(player.pos.x - 1.2, player.pos.z - 3); await say(FF, "The Hard Fork! One cone goes in, two cones come out!"); await say(BB, "Which one's the real one?"); await say(FF, "They BOTH say they are."); player.pose = "eat"; for (let i = 0; i < 3; i++) { sfx("crunch"); await wait(.4); } await say(BB, "This one's real. The other one tastes like a lawsuit."); hold(null); player.pose = null; }
    else if (w === "pop") { hold(item("pop")); player.pose = "offer"; close(); face(player.pos.x - 1.2, player.pos.z - 3); await wait(.45); player.pose = "eat"; await wait(.18); hold(null); sfx("laser"); fx.flash(headPos()); fx.spark(headPos(), "#ffe04a", 26, 3); player.pose = "flex"; await say(BB, "It's gone. I paid and it was just... gone."); player.pose = null; await say(FF, "Instant! Tiny! Almost no fee! That's the Lightning pop."); }
    else { T.quiet = G.T + 150; sfx("tick"); await wait(.5); await say(FF, "Fine. I'll drive quiet."); await say("Everybody on the block", "THANK YOU!"); await say(FF, "For two minutes. Then the song's back. The kids gotta know."); }
    T.t = 0; shot(...TRUCK.cam); view.shot.see = 0;
  }
}
