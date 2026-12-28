// The two new storefronts across the avenue: the Sailor Shop (one product, one empty shelf, three TVs)
// and Fades by Sal, where the cut is fine and the arguments are better.
import * as THREE from "three";
import { G, say, ask, wait, until, pay, pick, $ } from "./core.js";
import { player, bull, shot, hold, headPos } from "./play.js";
import { cast, Npc } from "./cast.js";
import { thing, drawBitcoin, fit, F } from "./kit.js";
import { screen } from "./props.js";
import { dollar } from "./chain.js";
import { fx } from "./fx.js";
import { sfx } from "./audio.js";
import { mood, item, wear, openTv, broke, party } from "./story.js";
import { storms } from "./storms.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, PI = Math.PI, BB = "Bitcoin Bull", n0 = (n) => Math.floor(n).toLocaleString("en-US");
export function buildShopCast(scene) {
  const N = (...a) => { const n = new Npc(...a); scene.add(n.o); return n; };
  N("mike", __OOGA__ ? "Captain Mike" : "Captain Mike Sailor", { head: "head_wide", skin: "#d29a72", hair: "hair_crop", hairC: "#eceae4", beard: 1, stache: 1, hat: "hat_cop", hatC: "#f6f2e6", brimC: "#12141a", top: "top_coat", topC: "#16244a", shirt: "#f4f2ec", tie: "#f7931a", pantC: "#e6e2d6", shoeC: "#0c0c0e", soleC: "#0c0c0e" }, -3.25, 23.6, 2.2, "talk", ["Ahoy.", "Never sold."], { fixed: true });
  const sal = N("salb", "Sal the barber", { head: "head_wide", skin: "#c98f66", hair: "hair_slick", hairC: "#cfcac2", stache: 1, stacheC: "#cfcac2", top: "top_tee", topC: "#f2efe6", apron: "#1c2a4a", pantC: "#1c1d22", glasses: 1 }, -24.75, 27.5, PI / 2 + .3, "hips", ["Next! Not you, Jamie."], { fixed: true }); sal.p.over = (p, g, t) => { if (!sal.cut) return; g[9] = .12 + S(t * 3) * .05; g[10] = 1.62 + S(t * 2.2) * .05; g[11] = .48; g[12] = -.10 + S(t * 9) * .03; g[13] = 1.68 + S(t * 7) * .05; g[14] = .50; g[7] = -.08; };
  sal.clip = thing(b => { b.soft("paint", .05, .17, .045, .012, "#16181c", 0, 0, 0).box("chrome", .052, .03, .05, "#d8dce2", 0, .10, 0); }); sal.p.hold(sal.clip, "R", [0, -.06, .05]);
  const g = N("genesis", "Mr. Genesis", { head: "head_long", skin: "#7d4c2e", hair: null, hat: "hat_bucket", hatC: "#4a5a3a", beard: 1, hairC: "#e8e4dc", top: "top_coat", topC: "#4a5a3a", shirt: "#e8dcc0", pantC: "#3a3a34", glasses: 1 }, -28.9, 27.2, PI - .5, "sit", ["Satoshi's from this block. I went to school with the guy."], { fixed: true, y: .16 }); g.o.position.y = .16;
  N("papo", "Papo", { head: "head_wide", skin: "#c98f66", hair: "hair_crop", stubble: .8, top: "top_hoodie", topC: "#1c4ab0", chain: 1, pantC: "#26344f" }, -27.35, 26.5, PI + .9, "talk", ["I been next for two hours."], { fixed: true });
}
// ---------- the dollar slice ----------
// Everybody in the hood knows what a slice costs: a dollar. The sign works out how many sats a real dollar is, right now.
let sliceS = null, sliceV = -1, sliceT = 0; export const slice = () => dollar() || 2000;
export function buildSlice(scene) { const f = thing(b => { b.box("paint", 2.86, 1.06, .07, "#14100c", 0, 0, 0).box("paint", 2.92, .05, .09, "#ffcf4a", 0, .53, 0, { glow: .5 }).box("paint", 2.92, .05, .09, "#ffcf4a", 0, -.53, 0, { glow: .5 }); }); sliceS = screen(2.76, .96, 190, 1.25); sliceS.position.z = .04; const g = new THREE.Group(); g.add(f, sliceS); g.position.set(-12.55, 2.0, 24.6 - .06); g.rotation.y = Math.PI; scene.add(g); stepSlice(9); sliceT = 0; }
export function stepSlice(t) {
  if (t < sliceT) return; sliceT = t + .5; const v = dollar() || 0; if (v === sliceV) return; sliceV = v; const { cv, c, t: x } = sliceS.userData, w = cv.width, h = cv.height; c.fillStyle = "#1a0705"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd23a"; fit(c, "$1", w * .17, h * .45, w * .30, h * .86, F.fat); c.fillStyle = "#ff5a3a"; fit(c, "SLICE", w * .17, h * .86, w * .30, h * .20, F.fat);
  c.fillStyle = "#fff6dc"; fit(c, v ? n0(v) + " SATS" : "2,000 SATS", w * .66, h * .38, w * .62, h * .46, F.fat); c.fillStyle = "#ffb03a"; fit(c, v ? "THAT'S A DOLLAR RIGHT NOW" : "GAME PRICE, NOT THE REAL ONE", w * .66, h * .74, w * .60, h * .20, F.fat); c.fillStyle = "rgba(0,0,0,.25)"; for (let i = 0; i < h; i += 4) c.fillRect(0, i, w, 1); x.needsUpdate = true;
}
// ---------- the Sailor Shop ----------
// Captain Mike Sailor is made up: an old sea captain with one product he will never sell. His four storms are in storms.js.
// The TVs are only in the root build. The clips on them belong to other people, see THIRD-PARTY.md.
export const SAILOR = __OOGA__ ? [] : [["Best moments", "fUFnLPblsBg"], ["We call them poor, the song", "B5if2hthPCs"], ["How many chairs?", "qjjNgW4bZm8"], ["Forever, Laura", "zTPoRDrtc0s"], ["No second best", "wIhTGB3wqV0"], ["We call them poor, the interview", "zT6Lj2JdYd8"]];
let been = 0;
export async function sailor() {
  const L = __OOGA__ ? "Captain Mike" : "Captain Mike Sailor", first = !been++; if (first) { await say(L, "Ahoy, horns. Welcome to the only store on this block with one product."); await say(BB, "What else you got?"); await say(L, "There is no else."); await say(L, __OOGA__ ? "See that shelf? That's for everything else. Been empty since 2009. I swab it every morning." : "See that shelf? That's for second best. Been empty since 2009. I swab it every morning."); await say(BB, "So how much for the one product?"); await say(L, "It's not for sale. I took it through four halvings and every storm in between. Never sold. I don't even know where that button is."); if (__OOGA__) await say(L, "But I kept the ship's log. Come see what we sailed through."); }
  else await say(L, pick(["Back for the product? It's still the same product.", "Jamie came aboard asking for something cheaper. I pointed at the shelf.", "A guy offered me gold for it. I said, sir, that's what they tie to things so they sink.", "Somebody asked if we do returns. Nobody returns it. They just ask for more."]));
  const w = __OOGA__ ? "log" : await ask(L, first ? "The TVs work, two of them are SONGS. Or I show you my four storms. Which one?" : "The storms, or the TVs?", [["⛵ Your four storms", "log"], ["📺 The TVs", "tv"], ["Just looking", 0, true]]);
  if (w === "log") { player.pose = "arms"; await storms(L); player.pose = null; return; }
  if (__OOGA__ || !w) { await say(L, "Look all you want. It's still not for sale.", true); return; }
  player.pose = "arms"; openTv(SAILOR, "Real videos, played by YouTube. Not financial advice."); await until(() => !$("tv").classList.contains("show"), 1e9); player.pose = null; await say(L, pick(["Now it's stuck in your head till the next halving. You're welcome.", "Watch it again tomorrow. It's the same tomorrow. That's the whole point.", "Tell your friends. Tell your enemies. Don't tell Jamie, he'll make a coin about it."]), true);
}
// ---------- Fades by Sal ----------
let cape = null, mark = null, half = null, sat = 0, arg = 0;
const ARGUE = [["papo", "Best Yonkees team ever? Ninety eight. Not even close."], ["genesis", "Ninety SIX. And Satoshi's from this block."], ["papo", "Satoshi is NOT from this block!"], ["genesis", "I went to school with the guy! Quiet kid. Always had exact change."], ["papo", "A hot dog is a sandwich."], ["genesis", "Get out. Get out of the shop."], ["papo", "I sold one Bitcoin for a pair of sneakers in 2011."], ["genesis", "How they fit?"], ["papo", "...They're tight."], ["genesis", "I been waiting on a haircut since the first block."]];
function makeCape() { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256; const c = cv.getContext("2d"); c.fillStyle = "#14161c"; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) drawBitcoin(c, (i + (j % 2) * .5) * 73 + 36, 50 + j * 78, 20); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.LatheGeometry([[.30, 1.34], [.50, 1.28], [.70, 1.12], [.80, .86], [.86, .60], [.92, .34]].map(p => new THREE.Vector2(...p)), 48), new THREE.MeshStandardMaterial({ map: t, roughness: .55, side: THREE.DoubleSide })); m.scale.z = .86; m.position.z = .04; m.castShadow = true; m.visible = false; bull.torso.add(m); return m; }
function shave() { // press a real Bitcoin sign onto the back of his head by feeling where the head is
  const cv = document.createElement("canvas"); cv.width = cv.height = 512; const c = cv.getContext("2d"); drawBitcoin(c, 256, 256, 250, "#ff8a10", "#fff6e0"); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const h = bull.head.children[0], ray = new THREE.Raycaster(), N = 14, R = .235, pos = [], uv = [], ix = []; bull.root.updateMatrixWorld(true); const inv = bull.head.matrixWorld.clone().invert(), side = h.material.side; h.material.side = THREE.DoubleSide;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * R, y = .30 + (j / N * 2 - 1) * R, o = bull.head.localToWorld(V(x, y, -1.2)), d = bull.head.localToWorld(V(x, y, 0)).sub(o).normalize(); ray.set(o, d); const q = ray.intersectObject(h, false)[0], p = q ? q.point.applyMatrix4(inv) : V(x, y, -.2); pos.push(p.x, p.y, p.z - .009); uv.push(1 - i / N, j / N); if (i < N && j < N) { const a = j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  h.material.side = side; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .4, roughness: .5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: .42 })); bull.head.add(m); return m;
}
export async function barber() {
  const sal = cast.salb, SB = "Sal the barber"; if (G.hat) wear(null); cape = cape || makeCape(); const cam = (cut) => shot(-26.35, 1.95, 25.25, -23.75, 1.42, 27.1, 54, cut); mood.tf = 1; await wait(.5); player.ride = { pos: V(-23.5, .20, 27.0), ry: PI }; player.pose = "sit"; cape.visible = true; cam(true); mood.tf = 0; sfx("bell2"); await wait(.7);
  if (!sat++) { await say(SB, "Sit, sit. I'm Sal."); await say(BB, "Just Sal?"); await say(SB, "The rest of it costs extra."); } let first = true, wobbly = 0;
  for (;;) {
    for (let k = 0; k < 2; k++) { const [w, l] = ARGUE[arg++ % ARGUE.length]; cast[w].bub(l, 2.6); }
    const w = await ask(SB, first ? "What are we doing today, big man?" : pick(["Anything else, big man?", "Don't move. What else?", "You're looking sharp. Keep going?"]), [["₿ The Bitcoin cut, 10,000", "btc"], ["✂️ The Halving, half off", "half"], ["✨ Shape up the horns, 5,000", "horn"], ["🥤 Nutcracker, 3,000", "nut"], [__OOGA__ ? "🥤 The Blue One, 3,000" : "🥤 Nemo, 3,000", "nemo"], ["I'm good, Sal", 0, true]]); first = false;
    if (!w) { await say("Mr. Genesis", "He's leaving? I'm NEXT."); await say(SB, "You been next since the first block. Sit down.", true); break; }
    if (w === "nut" || w === "nemo") {
      if (await broke(SB, 3000)) continue; pay(3000); await say(SB, w === "nut" ? "Nutcracker. Tastes like fruit punch. That's how it gets you." : "One " + (__OOGA__ ? "Blue One" : "Nemo") + ". It's blue."); if (w === "nemo") { await say(BB, "Blue what?"); await say(SB, "Just blue."); } cape.visible = false; hold(item(w)); player.pose = "drink"; sfx("glug"); shot(-24.9, 2.0, 24.95, -23.5, 1.75, 27.0, 44); await wait(2.2); player.pose = "sit"; hold(null); await say(BB, w === "nut" ? "I don't feel anything." : "Tastes like a swimming pool. A GOOD swimming pool."); wobbly++; mood.tc.set(w === "nut" ? 1 : .2, w === "nut" ? .25 : .5, w === "nut" ? .15 : 1); mood.ta = .5; sfx("slip"); await wait(1.1); await say(BB, pick(["Now I feel EVERYTHING.", "Sal. Why are there two of you.", "I love this block. I love this CHAIR."])); await say(SB, "There it is. Drink some water.", true); cape.visible = true; cam(); mood.ta = 0; continue;
    }
    const cost = { btc: 10000, half: 5000, horn: 5000 }[w]; if (await broke(SB, cost)) continue; sal.cut = true; await say(SB, w === "btc" ? "The Bitcoin cut. Hold still. If I slip, it's Ethereum." : w === "half" ? "The Halving. Half the hair, half the price, comes around every four years." : "Shape up on the horns. Nobody breathe."); pay(cost);
    for (let i = 0; i < 13; i++) { if (i % 4 === 0) sfx("buzz"); if (i % 3 === 0) fx.chips(headPos().add(V(0, .1, 0)), ["#f0a83a", "#ffd27a", "#c8842a"], 5, 1.1); if (i === 5) cast.papo.bub("Leave some for the pigeons!", 1.8); await wait(.2); } sal.cut = false;
    if (w === "btc") { mark = mark || shave(); mark.visible = true; if (half) half.visible = false; sfx("flash"); shot(-22.6, 2.62, 28.5, -23.55, 1.95, 26.9, 44, true); await wait(.5); fx.spark(headPos(), "#ffb03a", 20, 1.4); await say(SB, "Look at that back. You could spend that head."); await say("Papo", "Okay. Okay! That's CLEAN."); cam(true); }
    else if (w === "half") { half = half || (() => { const h = thing(b => { b.soft("paint", .27, .30, .56, .07, "#1a100a", -.17, -.02, -.02); }); bull.crown.parent.add(h); h.position.copy(bull.crown.position); return h; })(); half.visible = true; if (mark) mark.visible = false; await wait(.3); shot(-24.6, 2.5, 24.9, -23.5, 2.05, 27.0, 40, true); await say(BB, "Sal. You only did one side."); await say(SB, "It's the HALVING. Come back in four years, I do the other side."); cam(true); }
    else { sfx("squeak"); for (let i = 0; i < 4; i++) { fx.spark(headPos().add(V((i % 2 ? .5 : -.5), .45, 0)), "#fff6d0", 14, 1.2); await wait(.22); } await say(SB, "Sharp. Don't hug nobody."); await say("Mr. Genesis", "I seen skyscrapers with less point on 'em."); }
  }
  mood.tf = 1; await wait(.5); cape.visible = false; mood.ta = 0; player.ride = null; player.pose = null; player.pos.set(-23.4, 0, 22.5); player.ry = PI; if (mark && mark.visible) { player.ry = 0; shot(-23.4, 2.5, 18.9, -23.4, 1.9, 22.5, 40, true); } else shot(-21.6, 2.3, 19.4, -23.4, 1.7, 22.4, 44, true); if (wobbly) G.wobble = G.T + 16; mood.tf = 0; if (mark && mark.visible) { party("cheer", 3, 14); await wait(2.2); } else await wait(.9);
}
