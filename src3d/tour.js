// Jamie's hood tour. Every place on the block is in it: one stop, one look, one line. He drives, he talks, he takes you all the way down to the river.
// If a new place gets built, give it a line in SAY and a spot in ROUTE. The test checks that nothing on the map is missing here.
import * as THREE from "three";
import { G, $, say, wait, tween, clamp, angDiff, earn, ease } from "./core.js";
import { player, view, shot, face, bull, twoShot } from "./play.js";
import { solids, groundY } from "./city.js";
import { camFree } from "./world.js";
import { cast, npcs } from "./cast.js";
import { P } from "./props.js";
import { lanes, uberHome } from "./tow.js";
import { lay } from "./pier.js";
import { tourTruck } from "./truck.js";
import { barge, yachtUp } from "./river.js";
import { label, places, ICON } from "./map.js";
import { mood, jamieRest, SPOTS, EXTRAS } from "./story.js";
import { sfx } from "./audio.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, JN = "Jamie Shady Whiner", BB = "Bitcoin Bull";
const SAY = {
  uber: "First stop. My car. You're in it.",
  banana: "Banana cart. Right next to a slippery road. Genius or villain?", shell: "Shell game. It's legal here. I think.", ceelo: "Dice. I lose there every night. I call it research.",
  parade: "The Halving Day Parade. Half the band quits every lap.", timecab: "My OTHER car. That one does time travel. Same rate.",
  subwayW: "21 St. The train only comes when there's a real block. Bring a sandwich.",
  records: "Yonkers Records. The records TALK in there. One of them told me to get a job.", boombox: "That boombox starts a block party. I was asked to leave the last one.", sauce: "Grandma Carmela, up in the window. She hit me with a slipper from there. Didn't miss.",
  mining: "Bitcoin mining store. I asked for a discount. They turned the fans on me.", heaters: "Miners blowing hot air. I slept there twice. Best Christmas I ever had.",
  domino: "Dominoes. Don't touch the table. Don't LOOK at the table.", hydrant: "The open hydrant. That's my shower. Tuesdays.", dutch: "Double dutch. I tried it once. They had to cut me out.",
  fireescape: "The fire escape. My old penthouse.", bodega: "AK's bodega. Tell him Jamie sent you. He'll charge you extra. We have history.",
  mural: "The mural. I offered to pose for it. They said no. They said it fast.", icecream: "Soft Fork ice cream. It still works with your old spoon.",
  exchange: "Bitcoin Stock Exchange. I rang that bell once. Got tased.", drop: "See the ball on the roof? Tell Mike you wanna watch it drop. Any night. It drops like everything I ever bought.", statue: "And that's the bull. The OTHER bull. Look at that line. They could be buying loosies.",
  trading: "The trading desk. It's in a cave. Diamond hands only. Mine are more like napkins.", cypher: "The Cypher Punks. I rapped for them once. They gave me a moment of silence.",
  pawn: "Pawn shop. I pawned a meme coin in there. He gave me a sandwich. HALF a sandwich.", radar: "Big billboard. I asked them to put my face on it. They blocked my number.",
  water: "Ice cold water, a thousand sats. I used to sell the ice separate.", stadium: "Yonkees Stadium! I got banned for selling hot dogs. They weren't hot. Or dogs.", hat: "Yonkees hats. REAL ones. That's how you know I'm not involved.", scalper: "That guy's got tickets. To the parking lot.",
  court: "Streetball. I'm actually very good. I hurt my knee. And my other knee. And I'm bad.", subwayE: "The other subway. I live on that train. I mean I LOVE that train.", park: "Carriage to Central Park. The horse quit. Guess who's the horse now. Don't say it.",
  robotaxi: "Robotaxi. No driver, no tips, no loosies. That's not a car. That's a lonely box.", lift: "The price elevator. Every floor, what one Bitcoin buys. Mine's next door. It goes down.",
  fight: "Fight night, downstairs. You and the Bear. I bet on both of you. I still lost.", sailor: "The Sailor Shop. Captain Mike. One product. " + (__OOGA__ ? "I asked if it comes in a small. He laughed till he coughed." : "I asked for the second best. He laughed till he coughed."),
  pizza: "Slack's got dollar slices, paid in sats. He told me get a real job. With his MOUTH full.", ices: "Italian ices. In December. That man HODLS.",
  rip: "Dead coins. I knew every one of them. I SOLD every one of them.", xrp: "That one's not dead. He's resting. Same as my bank account.",
  trench: "The Trenches. Meme coins. I'm a VERY big deal down there. Don't ask anybody down there about me.",
  boots: "Timechains. Everybody calls them " + (__OOGA__ ? "chains" : "Tims") + ". So clean you walk like the floor is lava.", blanket: "My guy Lou. Fake bags, fake movies, fake gold. I'm the lookout. That's an actual JOB. I get paid in bags.", kicks: "Sneakers on the wire. I tried to get them down once. Now there's one more pair, and it's mine.", riders: "The Reward Riders. I tried out with a shopping cart. One wheel up the whole way. That wheel's just broken.", proof: "Long Chain and his dogs, Proof and Work. I used to walk them. They walked ME. To Jersey.", rocket: "That's a real rocket. I tried to sell tickets to the moon. Turns out I sold tickets to that parking lot over there.", barber: "Fades by Sal. I got the Bitcoin cut. He took half. Said it's every four years.", river: "" };
const BIG = ["uber", "parade", "timecab", "records", "mining", "bodega", "exchange", "statue", "stadium", "court", "lift", "fight", "pizza", "riders", "trench", "rocket", "river"];
// the road: plain points he drives through, and the places he stops for along the way
const ROUTE = [[7.8, 10.2], ["uber"], [6.2, 10.2], ["banana"], [-1.0, 10.2], ["shell", "icecream"], [-5.2, 5.8], ["ceelo"], [-9.6, 7.5], [-11.4, 9.5], ["parade", "timecab"], [-17.4, 8.4], ["subwayW"], [-22.0, 2.4], ["records", "proof", "boombox", "sauce", "heaters", "mining"], [-22.1, -2.5], ["domino", "hydrant", "dutch"], [-20.0, -7.6], [-19.6, -8.9], ["fireescape", "bodega"], [-14.6, -9.9], ["mural"], [-10.4, -10.2], [-7.6, -10.15], [-3.4, -8.0], [1.2, -8.0], ["exchange", "drop"], [4.4, -4.6], [6.9, -5.9], ["statue", "trading"], [9.5, -7.55], [12.4, -8.4], ["cypher", "pawn", "radar"], [15.2, -8.1], ["water", "stadium", "hat", "scalper"], [15.9, -.6], ["court"], [16.8, 4.8], ["subwayE"], [16.3, 7.8], [17.7, 10.0], [18.6, 13.0], [20.6, 17.6],
  [27.5, 19.1], ["fight"], [32.2, 18.9], [33.6, 17.7], [31.6, 16.4], [26.0, 16.4], ["xrp"], [18.6, 16.4], ["park", "robotaxi", "kicks", "lift"], [8.0, 16.35], ["*fred", "blanket"], [-1.2, 16.35], ["sailor"], [-9.4, 16.35], ["pizza", "ices"], [-22.4, 16.35], ["riders", "boots", "barber"], [-33.4, 16.4], ["rip", "trench"], [-46, 16.6], ["*hill"], [-60, 17.0], [-73, 17.4], [-79.4, 20.2], [-81.0, 27.4], [-83.6, 34.2], [-89, 36], ["rocket"], [-104.6, 36], ["river"]];
const LOOK = { riders: [-16.2, 2.6, 18.6, -17.7, .95, 12.6, 48], rocket: [-99.6, -3.4, 33.2, -190, 13, -46, 44], sauce: [-25.2, 8.0, 2.4, -29.7, 8.35, 5.6, 31], park: [9.0, 2.0, 18.9, 13.2, 1.35, 14.4, 50], drop: [7.6, 2.0, 1.6, .6, 13.2, -15, 54], fireescape: [-22.2, 2.0, -6.0, -29.6, 5.6, -11.4, 54], "*fred": [6.0, 2.15, 20.3, 6.0, 2.42, 24.5, 46] };
// Anything on the map that nobody wrote into the road yet still gets its stop: it joins the stop it stands closest to. So the tour is never behind.
let fresh = false; function catchUp() {
  if (fresh) return; fresh = true; const have = new Set(ROUTE.flat().filter(q => typeof q === "string")); for (const e of places()) { if (have.has(e.id) || !e.cam) continue; let best = null, bd = 1e9; for (const r of ROUTE) for (const id of r) { if (typeof id !== "string" || id[0] === "*" || id === "river" || id === "uber") continue; const q = entry(id); if (!q || !q.at) continue; const d = Math.hypot(q.at[0] - e.at[0], q.at[1] - e.at[1]); if (d < bd) { bd = d; best = r; } } if (best) best.push(e.id); }
}
const lineFor = (id) => SAY[id] || `And this one's NEW! ${label(entry(id))[1]}! It's so new I haven't been thrown out of it yet.`;
export const inTour = () => (catchUp(), ROUTE).flat().filter(q => typeof q === "string" && q[0] !== "*" && entry(q)); // no place, no stop
export const stops = (big) => (big ? BIG : inTour()).length;
const entry = (id) => SPOTS.find(e => e.id === id) || EXTRAS.find(e => e.id === id);
const tag = (id, n, all) => { const e = $("stoptag"); if (!id) { e.classList.remove("show"); return; } const [i, nm] = label(entry(id)); e.textContent = ""; const b = document.createElement("b"); b.textContent = `STOP ${n} OF ${all}`; e.append(b, `${ICON[id] || i} ${nm}`); e.classList.add("show"); };
export async function tour(big = false) {
  catchUp(); const j = cast.jamie, o = P.uber, ud = o.userData, us = solids.find(s => s.x === 5.2 && s.z === 14.25), all = stops(big), want = (id) => id[0] !== "*" && !entry(id) ? false : id[0] === "*" ? !big || id === "*hill" : (!big || BIG.includes(id)) && !!entry(id); if (us) us.off = true; mood.tf = 1; await wait(.5);
  uberHome(); if (us) us.off = true; lanes(true); let yaw = PI, n = 0, ang = 0; const ride = { pos: V(0, 0, 0), ry: 0 }, at = V(0, 0, 0); o.position.set(ROUTE[0][0], 0, ROUTE[0][1]); o.rotation.set(0, yaw, 0); player.ride = ride; player.pose = "sit"; j.p.anim = "steer"; j.fixed = true; j.board.visible = false; for (const q of npcs) if (q.path) { q.tourHold = q.hold; q.hold = true; }
  const sit = () => { o.updateMatrixWorld(); ride.pos.copy(at.set(-.75, .42, 0).applyMatrix4(o.matrixWorld)); ride.ry = yaw + PI / 2; j.o.position.copy(at.set(.30, .52, 0).applyMatrix4(o.matrixWorld)); j.o.rotation.y = yaw + PI / 2; };
  const car = (on) => { o.visible = j.o.visible = bull.root.visible = on; }; // nothing of his ever stands in front of what he is showing you
  // the camera rides behind the car, a little to the side, and pulls in when a wall is in the way
  const crowd = (on) => { for (const q of npcs) if (q !== j && !q.off) { const near = !on && [-1.8, 0, 1.8, 3.2].some(f => Math.hypot(q.pos.x - o.position.x - C(yaw) * f, q.pos.z - o.position.z + S(yaw) * f) < 1.55); if (near && !q.shy) { q.shy = true; q.o.visible = false; } else if (!near && q.shy) { q.shy = false; q.o.visible = true; } } };
  const chase = (cut) => { const p = o.position, a = yaw + PI + ang; let d = 7.6; const h = () => 2.5 + d * .20; while (d > 3.6 && !camFree(p.x + C(a) * d, p.y + h(), p.z - S(a) * d)) d -= .4; view.shot = { p: V(p.x + C(a) * d, Math.max(p.y, groundY(p.x + C(a) * d, p.z - S(a) * d)) + h(), p.z - S(a) * d), t: V(p.x + C(yaw) * 3.2 * Math.max(0, C(ang)), p.y + 1.55, p.z - S(yaw) * 3.2 * Math.max(0, C(ang))), fov: 56, see: 1 }; if (cut) view.cut = true; };
  sit(); ang = 2.45; chase(true); mood.tf = 0; await say(JN, "Get in, get in! I drive standing up. It's better for my back. Why do YOU get a sunroof hole? Fine, we BOTH get one."); let road = [], away = false;
  const drive = async () => { // everything since the last stop, in one smooth line
    if (!road.length) return; if (away) { car(true); away = false; } tag(); const c = new THREE.CatmullRomCurve3([o.position.clone().setY(0), ...road.map(q => V(q[0], 0, q[1]))], false, "centripetal"), L = c.getLength(), sp = L > 40 ? 12.5 : L > 18 ? 9.5 : 6.6, q = V(0, 0, 0), tn = V(0, 0, 0); road = []; let was = 0, last = G.T; sfx("engine", Math.min(6, L / sp)); chase(true);
    await tween(L / sp + .5, k => { const dt = Math.max(.001, G.T - last); last = G.T; c.getPointAt(k, q); c.getTangentAt(clamp(k, .001, .999), tn); const y1 = Math.atan2(-tn.z, tn.x); yaw += angDiff(yaw, y1) * Math.min(1, dt * 7 + (k > .98 ? .4 : 0)); o.position.set(q.x, groundY(q.x, q.z), q.z); lay(o, yaw); ud.roll((k - was) * L); was = k; ud.body.rotation.z = S(G.T * 13) * .010; ang = .42 * S(G.T * .35) + .12; sit(); crowd(false); chase(); }, L > 40 ? (k) => ease(k) * .5 + k * .5 : ease); };
  for (const r of ROUTE.slice(1)) {
    if (typeof r[0] === "number") { road.push(r); continue; } const ids = r.filter(want); if (!ids.length) continue; await drive();
    for (const id of ids) {
      if (id === "uber") { tag(id, ++n, all); ang = 2.45; chase(true); await say(JN, SAY.uber); continue; }
      if (id === "*hill") { tag(); await say(JN, "Hold on! It's all downhill from here! Like my portfolio!"); continue; }
      if (id === "river") { tag(id, ++n, all); const y = o.position.y; view.shot = { p: V(-97.6, y + 3.0, 37.3), t: V(-134, y + 6.6, 34.4), fov: 56, see: 1 }; view.cut = true; barge(14); await wait(1.4); await say(JN, yachtUp() ? "And the river! That's my yacht. ONE of them. There's always another one." : "And the river! My yacht was right THERE a minute ago."); await say(BB, "Jamie. You drove on the pier."); await say(JN, "Sign says nobody WALKS down here. So I DROVE."); tag(); await say(JN, big ? "And those are the big ones! Five stars, right? Right? I also accept four stars and a jacket." : `And that's the WHOLE hood! All ${all}! Five stars, right? Right? I also accept four stars and a jacket.`); continue; }
      car(false); away = true; crowd(true); const e = entry(id), cam = LOOK[id] || e.cam; if (id === "icecream") tourTruck(true); if (id === "robotaxi") { P.robo.o.visible = true; P.robo.o.position.set(18.2, -.14, 16.35); } shot(...cam, true); if (id[0] !== "*") tag(id, ++n, all); await wait(.35); if (id === "*fred") { tag(); await say(JN, "Don't look at that wall. There's nothing on that wall. Look at ME."); } else await say(JN, lineFor(id)); if (id === "robotaxi") P.robo.o.visible = false; if (id === "icecream") tourTruck(false);
    }
  }
  mood.tf = 1; await wait(.5); tag(); car(true); crowd(true); lanes(false); ud.body.rotation.z = 0; uberHome(); player.ride = null; player.pose = null; player.pos.set(1.6, 0, 9.4); j.fixed = false; j.board.visible = true; j.o.position.set(3.3, 0, 9.4); j.p.anim = "talk"; face(3.3, 9.4); j.o.rotation.y = -PI / 2; for (const q of npcs) if (q.path) q.hold = q.tourHold; twoShot(j.pos); view.cut = true; mood.tf = 0; earn(210);
  await say(BB, "Tour's over, Jamie. I found 210 sats in your seat. Go get a real job and stop trying to scam people."); await say(JN, "Scam?! I'm a speaker, a broker, a driver, AND a tour guide! That's not a scam, Bull. That's a RESUME.", true); jamieRest(75);
}
export const tourQa = { ROUTE, SAY, BIG, places: () => places() };
