// Jamie's Juber has been on a hydrant since yesterday. Officer Merkle has noticed. Satoshi Towing is a phone call away.
import * as THREE from "three";
import { G, say, ask, wait, until, pay, pick, tween, lerp, clamp } from "./core.js";
import { player, shot, face, view } from "./play.js";
import { cast, npcs, Npc } from "./cast.js";
import { P } from "./props.js";
import { makeTow } from "./cars.js";
import { groundY } from "./world.js";
import { solids } from "./city.js";
import { thing } from "./kit.js";
import { fx } from "./fx.js";
import { sfx } from "./audio.js";
import { mood, broke, jamieRest } from "./story.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, PI = Math.PI, BB = "Bitcoin Bull", JN = "Jamie Shady Whiner", M = "Officer Merkle", HOME = [5.2, -.14, 14.25]; let truck = null, count = 144, met = 0;
export function buildTow(scene) {
  truck = makeTow(); truck.visible = false; scene.add(truck); P.tow = truck;
  P.uber.userData.body.add(thing(b => { for (let i = 0; i < 15; i++) { const a = S(i * 7.3), c = S(i * 3.1 + 1); b.box("paint", .17, .006, .10, i % 3 ? "#f28a1e" : "#f6efe0", 1.16 + a * .16, 1.065 + i * .007, c * .56, { ry: a * 1.4, rx: c * .1, rz: a * .10 }); } b.box("paint", .16, .10, .006, "#f28a1e", .80, 1.20, -.945, { rz: .2 }).box("paint", .16, .10, .006, "#f6efe0", .52, 1.18, -.948, { rz: -.15 }).box("paint", .16, .10, .006, "#f28a1e", -.4, 1.16, -.948, { rz: .1 }); }));
  const n = new Npc("merkle", M, { head: "head_fem", skin: "#a86f48", hair: "hair_bun", hat: "hat_cop", hatC: "#1a2748", top: "top_uniform", topC: "#24386a", pantC: "#161c30", chain: 0 }, 3.55, 12.55, .5, "scroll", ["That hydrant is having a hard year."], { fixed: true }); scene.add(n.o);
  const pad = thing(b => { b.box("paint", .10, .16, .02, "#16181c", 0, 0, 0).box("paint", .088, .14, .006, "#f28a1e", 0, .005, -.013, { glow: .2 }).box("paint", .07, .006, .004, "#3a1c04", 0, .03, -.018).box("paint", .07, .006, .004, "#3a1c04", 0, .008, -.018).box("paint", .05, .006, .004, "#3a1c04", -.01, -.014, -.018); }); pad.rotation.set(-.35, 0, 0); pad.position.set(0, -.07, .06); n.p.hold(pad, "R", [.02, -.08, .06]);
}
const solid = () => solids.find(s => s.x === HOME[0] && s.z === HOME[2]);
export function uberHome() { P.towed = false; P.uber.visible = true; P.uber.position.set(...HOME); P.uber.rotation.set(0, PI, 0); const s = solid(); if (s) s.off = false; }
let empty = false; export const cleared = () => empty; export function lanes(clear) { if (clear === empty) return; empty = clear; P.cars.forEach((c, i) => { if (clear) { c.was = c.ctrl; c.ctrl = true; c.o.visible = false; c.o.position.x = c.dir * -(74 + i * 9); } else { c.ctrl = c.was; c.o.visible = true; c.o.position.x = c.dir * -(40 + (i >> 1) * 11); c.v = c.sp; } }); G.lightHold = clear ? "green" : null; }
const follow = (o, d, dist = 0) => { const k = clamp(dist, 0, 1); o.position.y = groundY(o.position.x, o.position.z); if (d) o.userData.roll(d); return k; };
export async function uber() {
  const c = cast.merkle; if (P.towed) { await say(M, pick(["Spot's open. The hydrant sends its regards.", "He'll be back. They always park back on the hydrant.", "I miss that heap already. That was my whole month."]), true); return; }
  if (!met++) { await say(M, "This heap yours?"); await say(BB, "That's Jamie's. It's a Juber. Like a real car service, but it's Jamie."); await say(M, "It's been on my hydrant since yesterday. One ticket every ten minutes. That's a hundred and forty four tickets."); await say(BB, "That's a full day of blocks."); await say(M, "And I still got ink."); }
  else await say(M, `Ticket number ${count}. I'm running out of windshield.`);
  const w = await ask(M, "So what are we doing, Bull?", [["🚨 Call the tow truck", "tow"], ["🎫 Pay one ticket, 2,000 sats", "pay"], ["I didn't see nothing", 0, true]]);
  if (!w) { count++; await say(M, `Smart bull. That's ${count}.`, true); return; }
  if (w === "pay") { if (await broke(M, 2000)) return; pay(2000); await say(M, `That's one. ${count - 1} to go.`); await say(BB, "How long till it's paid off?"); await say(M, "He gets them faster than you pay them. It's like the dollar.", true); return; }
  await tow(c);
}
async function tow(c) {
  c.p.anim = "phone"; await say(M, "Satoshi Towing? Yeah. It's the heap again."); await say(BB, "Who's Satoshi?"); await say(M, "Nobody knows. Nobody ever saw the driver. He shows up, does the job, and disappears."); c.p.anim = "scroll";
  const j = cast.jamie, o = P.uber, T = truck, far = 58, s = solid(); lanes(true); const held = npcs.filter(n => n.path && n.pos.z > 13); held.forEach(n => n.hold = true); j.mode = "scene"; j.hold = true; j.cig.visible = false; j.o.visible = true;
  T.visible = true; T.rotation.set(0, PI, 0); T.position.set(far, 0, 16.35); P.towOn = true; let px = far; const run = (x, z, ry) => { const d = px - x; px = x; T.position.set(x, 0, z); T.rotation.y = ry; T.position.y = groundY(x, z); T.userData.roll(d); T.userData.body.rotation.z = S(G.T * 15) * .006; };
  // here it comes, straight down the avenue
  shot(-5.6, 1.5, 19.0, 6, 1.6, 16.0, 50, true); sfx("engine", 4.6); await tween(3.4, k => { const x = lerp(far, -4.6, k); run(x, 16.35, PI); view.shot.t.set(clamp(x, -2.4, 9), 1.5, 16.0); }, t => 1 - (1 - t) * (1 - t)); sfx("steam");
  // backing in. beep. beep. beep.
  shot(7.6, 2.0, 18.9, .6, 1.1, 15.0, 52, true); let b = 0; await tween(3.2, k => { run(lerp(-4.6, -.98, k), lerp(16.35, 14.25, clamp(k * 1.25, 0, 1)), PI + S(clamp(k * 1.25, 0, 1) * PI) * -.42); if (k * 6 > b) { b++; sfx("beep"); } }); sfx("bonk"); view.shake = .3;
  shot(4.9, 1.15, 17.4, 2.9, .85, 14.3, 48, true); await wait(.35); sfx("chain"); const lift = k => { o.position.set(HOME[0], HOME[1] + S(k * .15) * 1.42, HOME[2]); o.rotation.z = k * .15; }; await tween(1.6, lift); await say("Satoshi Towing", "...", true); await say(M, "See? Never says a word. True professional.", true);
  // and here comes the owner
  if (s) s.off = true; j.o.position.set(15.5, 0, 11.4); j.o.rotation.y = -PI / 2; const wild = (p, g, t) => { g[9] = .34; g[12] = -.34; g[10] = 2.05 + S(t * 17) * .16; g[13] = 2.05 - S(t * 17) * .16; g[11] = .10 + S(t * 13) * .12; g[14] = .10 - S(t * 13) * .12; g[7] = -.12; };
  j.o.position.z = 10.9; shot(3.2, 1.85, 8.9, 8.4, 1.4, 10.9, 46, true); j.p.over = wild; j.bub("HEY! HEY HEY HEY!", 1.8); await dash(j, 7.3, 10.9, 4.6); j.p.anim = "callout"; j.p.over = null; await say(JN, "That's my CAR! That's my OFFICE! That's my BEDROOM!"); await say(M, "That's my HYDRANT.", true); sfx("engine", 6); sfx("horn");
  // the chase
  const gone = [["MY LOOSIES ARE IN THERE!", 1.2], ["I'LL PAY YOU IN MEME COINS!", 3.2], ["TAKE THE BULL! HE'S GOLD!", 5.1]]; let g = 0; j.o.position.set(9.6, 0, 14.6); j.p.over = wild; const x0 = -.98; const t0 = G.T; let v = 0, x = x0, last = G.T; j.fell = false;
  shot(4.6, 1.9, 20.7, 6.2, 1.25, 15.4, 52, true); const end = G.T + 9.5;
  while (G.T < end && x > -46) { const dt = Math.min(.25, G.T - last), t = G.T - t0; last = G.T; v = Math.min(t < 6.2 ? 4.7 : 9.5, v + dt * (t < 6.2 ? 1.5 : 3.2)); x -= v * dt; const z = lerp(14.25, 16.35, clamp((x0 - x) / 7, 0, 1)); run(x, z, PI + S(clamp((x0 - x) / 7, 0, 1) * PI) * .16); o.position.set(x + 6.18, groundY(x + 6.18, z) + S(.15) * 1.42, lerp(14.25, 16.35, clamp((x0 - x - 2.5) / 7, 0, 1))); o.rotation.z = .15 + S(G.T * 11) * .008; o.userData.roll(v * dt);
    if (!j.fell) { const jx = o.position.x + 3.45 + S(G.T * 1.7) * .35; j.p.go(jx, o.position.z, Math.min(6.6, v + 1.6), dt, .05); j.p.anim = "run"; j.o.rotation.y = -PI / 2; j.pos.y = groundY(j.pos.x, j.pos.z); if (g < gone.length && t > gone[g][1]) j.bub(gone[g++][0], 1.7); if (t > 6.9) { j.fell = true; j.p.over = null; sfx("slip"); j.launch(-3.4, 0, 4.6); j.stay = 1; setTimeout(() => sfx("bonk"), 650); } }
    const cx = lerp(j.pos.x, o.position.x, j.fell ? .10 : .42); view.shot.p.set(cx - 1.4, 1.85, 19.9); view.shot.t.set(cx, 1.25, 15.4); await wait(.001); }
  T.visible = o.visible = false; P.towOn = false; P.towed = true; await until(() => j.st === "home", 5); await wait(.3); mood.tf = 1; await wait(.5); o.position.set(...HOME); o.rotation.set(0, PI, 0); if (s) s.off = true; held.forEach(n => n.hold = false); j.hold = true; j.o.position.set(6.3, 0, 11.5); j.o.rotation.y = -PI / 2; player.pos.set(4.5, 0, 11.6); player.ry = PI / 2; face(6.3, 11.5); j.p.anim = "hips"; shot(4.6, 1.95, 16.3, 5.5, 1.5, 11.5, 46, true); mood.tf = 0;
  await say(JN, "They want TEN THOUSAND sats to give it back. And they won't take meme coins. I ASKED. The truck LAUGHED at me.");
  const w = await ask(JN, "You're my best friend, Bull. You're my ONLY friend. You're basically my emergency contact.", [["🤝 Lend him 10,000 sats", "lend"], ["👋 Wave goodbye to it", "wave"], ["🚇 Take the train, Jamie", "train"]]);
  if (w === "lend" && !(await broke(JN, 10000))) { pay(10000); j.p.anim = "cheer"; await say(JN, "You're a SAINT! I'm paying you back DOUBLE!"); await say(BB, "When?"); j.p.anim = "talk"; await say(JN, "Let's not ruin this.", true); mood.tf = 1; await wait(.6); uberHome(); c.p.anim = "scroll"; count = 1; shot(.6, 2.0, 16.4, 5.0, 1.25, 12.4, 50, true); mood.tf = 0; sfx("horn"); await wait(.9); await say(JN, "She's back! Look at her! Best spot on the whole block!"); await say(M, "Evening, Jamie. That's still a hydrant."); j.p.anim = "callout"; await say(JN, "OH, COME ON!", true); lanes(false); jamieRest(65); return; }
  if (w === "wave") { player.pose = "cheer"; fx.confetti(4, 12, 40); await say(BB, "Bye, heap!"); player.pose = null; await say(JN, "You're WAVING? That was my HOUSE, Bull!"); await say(BB, "Get a real job, Jamie. I hear the tow truck is hiring."); await say(JN, "I can't work there! Nobody knows who I'd be working FOR!", true); }
  else { await say(JN, w === "train" ? "The train?! There's a rat on that train with better pizza than me!" : "You're broke?! Then who do I borrow from?! This whole system is COLLAPSING!"); await say(BB, "Then ask him for a slice."); await say(JN, "I DID. He said get a real job.", true); }
  lanes(false); jamieRest(75); back();
}
async function dash(j, x, z, sp) { const end = G.T + 6; let last = G.T; while (G.T < end) { const dt = Math.min(.25, G.T - last); last = G.T; if (j.p.go(x, z, sp, dt, .15)) break; j.pos.y = groundY(j.pos.x, j.pos.z); await wait(.001); } }
async function back() { await wait(80); await until(() => !G.busy && Math.abs(player.pos.x - 5) > 13, 1e9); if (P.towed) { uberHome(); count = 1; } }
export function stepTow(t) { if (P.towOn) truck.userData.blink(t); }
