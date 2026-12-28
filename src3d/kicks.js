// 👟 Sneakers on the wire. Two kids tie old pairs together and throw them up over the low line, one after another, when the bull walks by.
// What it teaches: once it's up there it stays up there, every new pair on top makes the old ones harder to get down, and there are 21. That's all of them.
// The low wire is the phone line. Nobody here throws anything at the power line, and they say so. Laces and Stitch are made up, and so are the sneakers.
import * as THREE from "three";
import { G, say, ask, wait, until, earn, pick, rand, clamp, lerp, holdMeter, inGreen, bubble } from "./core.js";
import { player, bull, shot, view, face, camera } from "./play.js";
import { Npc, cast, npcs } from "./cast.js";
import { solidRound, groundY, lamps } from "./city.js";
import { see } from "./gfx.js";
import { fx } from "./fx.js";
import { sfx } from "./audio.js";
import { jamieRest, EXTRA_OF } from "./story.js";
import { job, too } from "./jobs.js";
import { shell, join } from "./bikes.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", LA = "Laces", SI = "Stitch", JN = "Jamie Shady Whiner", tall = () => innerHeight > innerWidth;
const BULL = [17.0, 10.0], AT = { laces: [18.65, 10.55, .25], stitch: [19.95, 11.0, -.35] }, MAX = 21, N = MAX + 2, GR = 9;
// where the low line hangs, the same curve the poles use
const XS = [-31, -14.6, 14.6, 31], lineY = (x) => { const i = Math.max(0, XS.findIndex((q, k) => x >= q && x < XS[k + 1])), L = XS[i + 1] - XS[i]; return 7.3 - S((x - XS[i]) / L * PI) * L * .034; }, NEAR = 12.2, FAR = 13.5;
const START = [[-22.4, NEAR], [-8.6, FAR], [-7.9, NEAR], [5.9, NEAR], [6.6, FAR], [17.9, FAR], [21.6, NEAR], [28.3, FAR]]; // up there before you came
const NEXT = [[19.2, NEAR], [18.5, NEAR], [19.9, FAR], [20.3, NEAR], [18.7, FAR], [17.7, NEAR], [20.9, FAR], [19.3, FAR], [21.0, NEAR], [17.0, FAR], [16.9, NEAR], [21.7, FAR], [19.75, NEAR]];
const COL = ["#e4405a", "#3ab8ff", "#ffd23a", "#f4f2ec", "#39c36a", "#ff7a1e", "#8a5aff", "#17181d", "#ff5a9a", "#1fc8b4", "#c8281c", "#2d5da8", "#b8e04a", "#ff9ac0", "#5a3520", "#7ad0ff", "#e8641e", "#4a34c8", "#d8d0b8", "#c01880"], GOLD = "#ffb52e", BOWL = "#b0202c";
const X = { n: 0, next: 2, act: null, met: 0, seen: {}, won: 0, on: false, said: 0 }; export const kicksState = X; let up, soles, cords, kids = [], pairs = [], scene;
// ---------- one sneaker: a high top, forward is +z, hanging from its tongue ----------
function sneaker() {
  const box = (w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(rz); g.translate(x, y, z); return [g, 1]; }, collar = shell([[.105, .076, .044, .068], [.160, .084, .0415, .061], [.200, .089, .041, .059], [.210, .089, .036, .053]], 3, 22); collar.rotateZ(PI / 2);
  const cloth = join([[shell([[-.146, .066, .026, .034], [-.126, .084, .040, .060], [-.070, .088, .046, .068], [-.010, .080, .047, .060], [.040, .066, .048, .046], [.090, .052, .049, .034], [.132, .046, .044, .026]], 3, 22), 1], [collar, 1]]);
  const white = join([[shell([[-.156, .020, .036, .015], [-.140, .018, .046, .019], [-.060, .018, .050, .020], [.040, .018, .053, .019], [.110, .019, .054, .020], [.150, .023, .044, .020], [.168, .027, .028, .013]], 6, 22), 1], [shell([[.094, .050, .0505, .036], [.128, .046, .048, .032], [.152, .040, .039, .025], [.166, .036, .024, .015]], 3, 22), 1], // the sole and the toe
    ...[0, 1, 2, 3, 4].map(i => box(.011, .007, .066 - i * .002, -.028 + i * .023, .153 - i * .0165, 0, -.62)), box(.012, .075, .050, -.022, .200, 0, .22), ...[-1, 1].flatMap(s => [box(.011, .066, .004, -.052, .086, s * .0465, -.25), box(.011, .062, .004, -.028, .083, s * .0470, -.25)])]); // laces, the tongue, and two bars on the side like the Bitcoin B has
  for (const g of [cloth, white]) { g.translate(.012, -.222, 0); g.rotateZ(-.30); g.rotateY(-PI / 2); g.scale(1.55, 1.55, 1.55); } return [cloth, white];
}
const mode = (q, m) => { q.mode = m; q.t = 0; };
function up21(q, x, z) { q.at = V(x, lineY(x), z); q.P.copy(q.at); }
// ---------- build ----------
export function buildKicks(sc) {
  scene = sc; const [a, b] = sneaker(), cord = new THREE.CylinderGeometry(.0065, .0065, 1, 5, 1, true); cord.translate(0, -.5, 0); const mat = (o, k) => see(new THREE.MeshStandardMaterial({ roughness: .52, envMapIntensity: .9, ...o }), null, k); const I = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = false; sc.add(q); return q; };
  up = I(a, mat({ color: "#fff", emissive: "#fff", emissiveIntensity: .035 }, "kk"), N * 2); soles = I(b, mat({ color: "#f6f4ee", emissive: "#f6f4ee", emissiveIntensity: .10 }, "kk"), N * 2); cords = I(cord, mat({ color: "#f6f4ee", emissive: "#f6f4ee", emissiveIntensity: .16 }, "kk"), N * 2);
  for (let i = 0; i < N; i++) { const q = { i, P: V(0, -50, 0), from: V(0, 0, 0), v: V(0, 0, 0), at: null, a: [0, 0], w: [0, 0], L: [rand(.40, .50), rand(.56, .68)], yaw: [rand(0, 6.28), rand(0, 6.28)], ph: rand(0, 9), mode: "off", t: 0 }; pairs.push(q); tint(q, i === MAX - 1 ? GOLD : i < MAX ? COL[i % COL.length] : BOWL); }
  START.forEach(([x, z], i) => { up21(pairs[i], x, z); mode(pairs[i], "wire"); }); X.n = START.length;
  lamps.push({ x: 19.6, y: 5.6, z: 10.9, color: new THREE.Color("#ffd9a8"), power: 11, reach: 7 }); // so you can see what's hanging up there
  const K = (id, name, look, l, h) => { const [x, z, ry] = AT[id], n = new Npc(id, name, look, x, z, ry, "idle", l, { h, fixed: true }); sc.add(n.o); EXTRA_OF[id] = "kicks"; n.arm = 0; n.k = 0; solidRound(x, z, .26, .9); n.p.over = (p, g, t) => { const k = n.k, q = 1 - k; if (!X.on || k) g[7] = lerp(g[7], -.30 + S(t * .7 + x) * .10, .75 * q + .35 * k); if (k > .01) { sling(g, n.arm, k); } }; kids.push(n); return n; };
  K("laces", LA, { head: "head_fem", skin: "#8a5636", hair: "hair_bun", hairC: "#17110d", top: "top_tee", topC: "#39c3d3", pants: "pants_slim", pantC: "#26344f", shoeC: "#ffd23a", soleC: "#f6f4ee" }, ["Once it's up, it's up.", "Low wire only. Low one's the phone.", "Twenty one pairs. I counted. Then HE counted."], .78);
  K("stitch", SI, { head: "head_lean", skin: "#f0c6a4", hair: "hair_crop", hairC: "#a8481e", top: "top_hoodie", topC: "#f7931a", pants: "pants_slim", pantC: "#1c1d22", shoeC: "#c8281c", soleC: "#f6f4ee" }, ["My mom's gonna ask where my sneakers went.", "You got hooves. That's so lucky.", "Nobody ever got one down. NOBODY."], .72);
}
const cc = new THREE.Color(); function tint(q, c) { cc.set(c); up.setColorAt(q.i * 2, cc); up.setColorAt(q.i * 2 + 1, cc); if (up.instanceColor) up.instanceColor.needsUpdate = true; }
// an arm that swings from the shoulder: 0 hangs down, more is forward, PI is straight up
function sling(g, a, k) { g[12] = lerp(g[12], -.21, k); g[13] = lerp(g[13], 1.38 - .56 * C(a), k); g[14] = lerp(g[14], .04 + .56 * S(a), k); g[24] = lerp(g[24], .3, k); g[3] = lerp(g[3], -.10 + S(a) * .10, k); g[7] = lerp(g[7], -.35, k); }
const handOf = (n) => n.p.bone("handR").getWorldPosition(V(0, 0, 0)), hoof = () => bull.hand.getWorldPosition(V(0, 0, 0)), horn = () => V(.60, .52, .02).applyMatrix4(bull.head.matrixWorld);
// ---------- flying ----------
// up in an arc from here to there, and what happens when it gets there
function fly(q, to, peak, then) { const top = Math.max(q.P.y, to.y) + peak, vy = Math.sqrt(2 * GR * (top - q.P.y)), T = (vy + Math.sqrt(2 * GR * (top - to.y))) / GR; q.from.copy(q.P); q.v.set((to.x - q.P.x) / T, vy, (to.z - q.P.z) / T); q.T = T; q.to = to; q.then = then; q.spin = 15; q.a[1] = q.a[0] + PI; mode(q, "air"); sfx("whoosh"); return T; }
function wrap(q) { q.P.copy(q.to); q.w = [rand(12, 14.5), rand(11.5, 14)]; mode(q, "wire"); sfx("tick"); }
function stepPairs(dt, t) {
  const h = Math.min(dt, .05);
  for (const q of pairs) {
    if (q.mode === "off") continue; q.t += dt;
    if (q.mode === "hand") { q.P.copy(q.hold()); const s = q.lag ? q.lag() : 0; q.a[0] = lerp(q.a[0], s, 1 - Math.exp(-14 * dt)); q.a[1] = lerp(q.a[1], s * 1.15, 1 - Math.exp(-10 * dt)); }
    else if (q.mode === "air") { const u = Math.min(q.t, q.T); q.P.set(q.from.x + q.v.x * u, q.from.y + q.v.y * u - GR / 2 * u * u, q.from.z + q.v.z * u); q.a[0] += q.spin * dt; q.a[1] = lerp(q.a[1], q.a[0] + PI, .5); if (q.t >= q.T) { const f = q.then; q.then = null; f(q); } }
    else if (q.mode === "horn") { q.P.copy(horn()); }
    else if (q.mode === "floor") { if (q.t > 1.4) { mode(q, "off"); q.P.y = -50; } continue; }
    if (q.mode === "wire" || q.mode === "horn") for (let s = dt; s > 0; s -= h) for (const i of [0, 1]) { q.w[i] += (-9.8 / q.L[i] * S(q.a[i]) - 1.15 * q.w[i]) * Math.min(s, h); const was = Math.floor((q.a[i] + PI) / (2 * PI)); q.a[i] += q.w[i] * Math.min(s, h); if (!i && Math.floor((q.a[i] + PI) / (2 * PI)) !== was && q.at) sfx("tick", .6); }
  }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "XYZ"), P1 = V(0, 0, 0), O1 = V(1, 1, 1), SC = V(1, 1, 1); let still = 0;
function lay(t) {
  for (const q of pairs) for (const i of [0, 1]) {
    const k = q.i * 2 + i; if (q.mode === "off") { M.makeScale(0, 0, 0); up.setMatrixAt(k, M); soles.setMatrixAt(k, M); cords.setMatrixAt(k, M); continue; }
    const free = q.mode === "wire", a = q.a[i] + (free ? S(t * 1.35 + q.ph + i * .8) * .055 : 0), L = q.mode === "hand" ? q.L[i] * .55 : q.L[i], x = (i ? 1 : -1) * (free ? .045 : .03), fl = q.mode === "floor"; P1.set(q.P.x + x + (fl ? i * .34 : 0), q.P.y - C(a) * L * (fl ? 0 : 1), q.P.z + S(a) * L * (fl ? 0 : 1) + (fl ? i * .1 : 0));
    E.set(fl ? 0 : -a, q.yaw[i] + (free ? S(t * .6 + q.ph * 2 + i) * .30 : q.mode === "air" ? q.t * 3 : 0), 0); Q.setFromEuler(E); M.compose(P1, Q, O1); up.setMatrixAt(k, M); soles.setMatrixAt(k, M); E.set(fl ? PI / 2 : -a, 0, 0); Q.setFromEuler(E); SC.set(1, fl ? .01 : L, 1); M.compose(q.P, Q, SC); cords.setMatrixAt(k, M);
  }
  up.instanceMatrix.needsUpdate = soles.instanceMatrix.needsUpdate = cords.instanceMatrix.needsUpdate = true;
}
// ---------- somebody winds up and lets go ----------
const spare = () => pairs.slice(0, MAX).find(q => q.mode === "off"), place = () => { const l = NEXT.filter(([x, z]) => !pairs.some(q => q.at && q.mode !== "off" && Math.abs(q.at.x - x) < .3 && q.at.z === z)); return l[0] || [rand(16.6, 22), Math.random() < .5 ? NEAR : FAR]; };
function grabPair(q, n) { q.hold = () => handOf(n); q.lag = () => n.arm * .9; q.at = null; q.a = [0, 0]; mode(q, "hand"); }
function toLine(q, done) { const [x, z] = place(); q.at = V(x, lineY(x), z); return fly(q, q.at, .55, (p) => { wrap(p); X.n++; for (const o of pairs) if (o !== p && o.mode === "wire" && Math.abs(o.P.x - p.P.x) < 1.2) o.w[0] += rand(-1.6, 1.6); if (done) done(); }); }
// the arm: two swings back and forth, then all the way up. u is seconds since the start, it lets go at 1.36
const armAt = (u) => u < 1.05 ? S(u * 7.6 - 1.2) * lerp(.35, 1.0, clamp(u / .9, 0, 1)) : u < 1.38 ? lerp(-.35, 2.9, Math.pow((u - 1.05) / .33, 1.3)) : 2.9;
const YES = ["THAT'S UP THERE FOREVER!", "OHHH! CLEAN!", "Try and get THAT down!", "My cousin's never gonna believe it!", "WRAPPED it!"], LET = ["Watch this one!", "Low wire! Low wire!", "Here it goes!", "Stand back, Bull!"];
function stepAct(dt, t) {
  const a = X.act; if (!a) return; a.t += dt; const n = a.kid; n.k = Math.min(1, n.k + dt * 5); n.arm = armAt(a.t); n.p.turn ? n.o.rotation.y = lerp(n.o.rotation.y, 0, 1 - Math.exp(-8 * dt)) : 0;
  if (!a.gone && a.t > 1.36) { a.gone = true; a.end = a.t + toLine(a.q, () => { a.hit = true; }) + 1.5; }
  if (a.hit && !a.cheer) { a.cheer = true; n.k = 0; for (const k of kids) k.p.anim = "cheer"; const last = X.n >= MAX; if (!X.on) { if (last) { cast.laces.bub("TWENTY ONE! THAT'S ALL OF 'EM!", 3); X.said = t + 3.2; } else (kids[0] === n ? kids[1] : kids[0]).bub(Math.random() < .5 ? `Number ${X.n}!` : pick(YES), 2.1); if (Math.hypot(player.pos.x - 19, player.pos.z - 11) < 14) sfx("yell", .4); } }
  if (a.gone && a.t > a.end) { X.act = null; rest(); }
}
function rest() { for (const n of kids) { n.p.anim = "idle"; n.k = 0; n.arm = 0; n.o.rotation.y = X.on ? n.id === "laces" ? -2.45 : -2.70 : AT[n.id][2]; } }
// nobody walks through the picture while they talk
let hid = []; function room(on) { for (const n of npcs) { if (n.fixed || n.off || kids.includes(n) || n === cast.jamie) continue; const o = n.o.position, inside = on && (n.path && o.x > 14.8 && o.x < 24.5 && o.z > 7.6 && o.z < 13.2 || Math.hypot(o.x - camera.position.x, o.z - camera.position.z) < 3.6); /* and nobody from the court has his head in the lens */ if (inside && n.o.visible) { n.o.visible = false; hid.push(n); } else if (!inside && hid.includes(n)) { n.o.visible = true; hid = hid.filter(q => q !== n); } } }
export function stepKicks(dt, t) {
  if (!up) return; if (X.on || hid.length) room(X.on); const p = player.pos, d = Math.hypot(p.x - 19.3, p.z - 11);
  if (!X.act && !X.on && !G.busy && !player.ride && d < 17 && t > X.next && X.n < MAX) { const q = spare(); if (q) { const n = kids[X.n % 2]; grabPair(q, n); X.act = { kid: n, q, t: 0 }; X.next = t + rand(6.5, 10); if (d < 10 && Math.random() < .6) n.bub(pick(LET), 1.3); } }
  if (X.said && t > X.said && !G.busy) { X.said = 0; cast.stitch.bub("No more. Not ONE more. EVER.", 3); }
  stepAct(dt, t); stepPairs(dt, t); if (d < 60 || (still = (still + 1) % 12) === 0) lay(t);
}
// ---------- the scene ----------
const base = (cut) => { tall() ? shot(22.9, 1.75, 7.6, 18.25, 1.25, 10.65, 41, cut) : shot(22.5, 1.65, 8.2, 18.3, 1.30, 10.6, 46, cut); view.shot.see = 0; }, sky = (cut) => { tall() ? shot(23.3, 1.2, 7.1, 18.25, 3.35, 11.0, 62, cut) : innerHeight < 481 ? shot(23.0, 1.2, 7.7, 19.8, 3.55, 12.7, 58, cut) : shot(23.4, 1.2, 7.9, 18.6, 3.75, 11.8, 58, cut); view.shot.see = 0; }, wires = (cut) => { tall() ? shot(17.6, 4.3, 8.0, 19.3, 6.55, 12.7, 52, cut) : shot(17.0, 4.6, 8.2, 19.5, 6.45, 12.7, 52, cut); view.shot.see = 0; };
const landed = (q) => until(() => q.mode !== "air" && q.mode !== "hand", 5);
async function throwOne() {
  const q = spare(); if (!q) return; player.pos.set(17.75, 0, 9.75); player.ry = 0; face(17.9, 13); q.hold = hoof; q.lag = () => S(G.T * 7.6) * .7; q.at = null; mode(q, "hand"); player.pose = "sling"; sky(true); const p = await holdMeter("Hold, then let go in the green", "👟 Hold to swing it");
  player.pose = "fling"; await wait(.16); const drop = () => { mode(q, "off"); q.P.y = -50; };
  if (inGreen(p)) { toLine(q); await landed(q); player.pose = "cheer"; for (const n of kids) n.p.anim = "cheer"; sfx("cheer"); wires(true); await wait(1.7); sky(true); const last = X.n >= MAX; if (last) { sfx("win"); fx.confetti(18.6, 11, 80); } player.pose = "flex"; base(true); await say(LA, last ? "TWENTY ONE! And it's the GOLD one! That's ALL of them!" : `IT'S UP! Number ${X.n}! That's up there FOREVER!`); player.pose = null; if (!X.won++) { await say(BB, "What if I want them back?"); await say(SI, "You should've thought about that BEFORE you threw them."); earn(2100); } if (last) { await say(BB, "So what do we throw now?"); await say(SI, "Nothing. There's no more. That's what makes them special.", true); } }
  else if (p < 62) { fly(q, V(0, 0, 0).copy(horn()), 1.9, (o) => { o.w = [9, 8]; mode(o, "horn"); sfx("bonk"); fx.stars(horn()); }); await landed(q); player.pose = "stand"; await wait(.7); base(true); for (const n of kids) n.p.anim = "cheer"; await say(SI, "It's on his HORN! Leave it! LEAVE IT!"); await say(BB, "It's a good look.", true); drop(); player.pose = null; }
  else { fly(q, V(21.4, 13, 27), 2.4, drop); await until(() => q.mode === "off", 4); sfx("crash"); player.pose = "stand"; await wait(.5); base(true); await say("Somebody's window", "HEY! I'm SLEEPING up here!"); await say(LA, "Too much hoof, Bull. Everybody look at the ground.", true); player.pose = null; }
  for (const n of kids) n.p.anim = "idle"; player.pos.set(BULL[0], 0, BULL[1]); face(18.8, 10.6);
}
async function why() {
  wires(); await say(BB, "Why do people even do this?"); await say(LA, "Nobody knows who threw the first pair."); await say(SI, "He threw it, he walked away, and nobody ever saw him again."); base(true); await say(BB, "...Satoshi?"); await say(SI, "What size is he?", true);
}
// Jamie wants them down. He makes it worse, which is the whole lesson
async function jamie() {
  const j = cast.jamie, jm = j.mode, old = j.pos.clone(), ory = j.o.rotation.y, over = j.p.over, board = j.board.visible, full = X.n >= MAX, q = full ? pairs[MAX] : spare(); j.mode = "scene"; j.hold = true; j.o.visible = true; j.board.visible = false; j.cig.visible = j.squeegee.visible = false; const jx = 17.75, jz = 12.05; let k = 0, arm = 0; j.p.over = (p, g) => { if (k > .01) sling(g, arm, k); };
  await say(LA, "Down? You don't. My uncle tried. The phone company tried."); j.p.anim = "walk"; j.p.speed = 1.8; j.o.rotation.y = 1.8; const t0 = G.T; await until(() => { const u = clamp((G.T - t0) / 1.3, 0, 1); j.o.position.set(lerp(14.9, jx, u), 0, lerp(12.5, jz, u)); j.o.position.y = groundY(j.o.position.x, j.o.position.z); return u >= 1; }, 3); j.p.anim = "sell"; j.o.rotation.y = 2.2; base(true);
  await say(JN, full ? "Twenty one? I brought one more! Number twenty two! Nobody's counting!" : "FREE SNEAKERS! Vintage! I knock 'em down, I sell 'em, everybody wins!"); job("sneakers", "Sneaker rescue"); await say(BB, too()); await say(JN, full ? "Watch and learn. It's all in the wrist." : "I'll hit 'em with THESE. Knock 'em right off. It's science.", true); if (full) tint(q, BOWL); else tint(q, BOWL);
  j.p.anim = "idle"; j.o.rotation.y = 0; q.hold = () => handOf(j); q.lag = () => arm * .9; q.at = null; q.a = [0, 0]; mode(q, "hand"); sky(true); const s0 = G.T; await until(() => { const u = G.T - s0; k = Math.min(1, u * 5); arm = armAt(u); return u > 1.36; }, 3);
  if (!full) { toLine(q); await landed(q); wires(true); await wait(1.9); k = 0; j.p.anim = "shake"; for (const n of kids) n.p.anim = "cheer"; base(true); j.o.rotation.y = 2.2; await say(JN, "...Those were bowling shoes. I gotta give those BACK."); for (const n of kids) n.p.anim = "idle"; await say(LA, "He tried to take one down and now there's one MORE on top!"); await say(BB, "That's how a block works. Everything that lands on top makes the old ones harder to undo."); await say(JN, "So how do I undo MINE?"); await say(SI, "You wait here till everybody else goes home.", true); }
  else { const x = 19.0; fly(q, V(x, lineY(x), NEAR), .5, (o) => { sfx("bonk"); o.P.copy(o.to); fly(o, j.pos.clone().add(V(0, 1.75, .1)), .35, (r) => { sfx("bonk"); fx.stars(j.pos.clone().add(V(0, 1.9, 0))); r.P.set(j.pos.x + .55, groundY(j.pos.x, j.pos.z) + .30, j.pos.z - .45); mode(r, "floor"); }); }); await until(() => q.mode === "floor", 5); k = 0; j.p.anim = "shake"; view.shake = .4; bubble(j.p.bone("head"), "OW!", 1.2, .42); await wait(.9); for (const n of kids) n.p.anim = "cheer"; base(true); j.o.rotation.y = 2.2; await say(LA, "REJECTED!"); await say(JN, "Come ON! It's ONE extra! Who's gonna know?"); await say(SI, "EVERYBODY. Everybody's counting."); for (const n of kids) n.p.anim = "idle"; await say(BB, "Twenty one. Not one more. That's the whole point.", true); }
  if (q.mode === "hand" || q.mode === "air" && full) { mode(q, "off"); q.P.y = -50; } k = 0; j.p.over = over || null; j.board.visible = board; j.o.position.copy(old); j.o.rotation.set(0, ory, 0); j.p.anim = "idle"; j.hold = false; jamieRest(60); if (jm === "scene") j.mode = "scene";
}
export async function kicks() {
  X.on = true; if (X.act) { const a = X.act; X.act = null; if (!a.gone) { mode(a.q, "off"); a.q.P.y = -50; } } rest(); const first = !X.met++; let did = 0; player.pos.set(BULL[0], 0, BULL[1]); face(18.8, 10.6); base();
  if (first) { await say(LA, "Yo, Bull! You got any old sneakers?"); await say(BB, "I got hooves."); await say(SI, "Use ours! You tie them together and you let it FLY!"); await say(LA, "The LOW wire. Low one's the phone. Top one's the power, and nobody messes with the top one."); } else await say(SI, pick(["He's back! The horn guy's back!", "Bull! Count 'em! Count how many!"]));
  for (;;) {
    const full = X.n >= MAX, j = cast.jamie, jam = j.mode !== "gone" && j.st === "home", ok = (k) => X.seen[k] ? " ✓" : "", w = await ask(LA, full ? "That's 21 pairs. That's all there'll ever be." : did ? pick(["What else?", "Your arm okay?"]) : `${X.n} pairs up there. You wanna throw one?`, [...(full ? [] : [["👟 Throw a pair", "throw"]]), ...(jam ? [[(full ? "🎳 Let Jamie try number 22" : "🪜 How do you get them down?") + ok(full ? "full" : "down"), "jamie"]] : []), ["🤔 Who started this?" + ok("why"), "why"], ["I'm good", 0, true]]); if (!w) { await say(SI, pick(["Bye, Bull! Look UP when you walk!", "Tell your friends! Not the ones with nice sneakers!"]), true); break; }
    if (w === "throw") await throwOne(); if (w === "why") { await why(); X.seen.why = 1; } if (w === "jamie") { X.seen[full ? "full" : "down"] = 1; await jamie(); } did++; rest(); player.pos.set(BULL[0], 0, BULL[1]); face(18.8, 10.6); base(true);
  }
  for (const q of pairs) if (q.mode !== "wire" && q.mode !== "off") { if (q.at) { q.P.copy(q.at); q.a = [0, 0]; q.w = [0, 0]; mode(q, "wire"); } else { mode(q, "off"); q.P.y = -50; } } X.n = pairs.slice(0, MAX).filter(q => q.mode === "wire").length; X.on = false; rest(); X.next = G.T + 9;
}
export const kicksQa = { X, pairs: () => pairs, kids: () => kids, MAX, wires, sky, base, lineY };
