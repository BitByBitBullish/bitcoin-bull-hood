// The bottom of the hill: the tunnel the cars drive into, the pier out on the water, the old brick fronts along the shore, and Mr. Rivera, fishing.
import * as THREE from "three";
import { G, say, ask, wait, until, pick, tween, lerp, clamp } from "./core.js";
import { F, fit, rnd, thing, drawBitcoin } from "./kit.js";
import { solidRound, solidBox, lamps } from "./city.js";
import { player, shot, view } from "./play.js";
import { Npc, cast } from "./cast.js";
import { clearRiver, noShow } from "./river.js";
import { bigShow, bigOn, SECS } from "./bigshow.js";
import { dip, steep } from "./hill.js";
import { sfx } from "./audio.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", RV = "Mr. Rivera";
// ---------- the road goes down the hill and into a tunnel ----------
export const TUN = { x0: -77.4, x1: -67.6, top: -1.4 }; // the mouth, in the north wall of the hill
const HP = PI / 2, R1 = 6, R2 = 9, A1 = R1 * HP, A2 = R2 * HP;
// where a car is when it has driven s along its lane. on the flat, s is simply x
export function carPose(c, s) {
  if (c.dir < 0) { if (s > -64.3) return { x: s, z: c.z, yaw: PI }; const l = -64.3 - s, a = Math.min(l / R1, HP); return { x: -64.3 - R1 * S(a), z: 10.35 + R1 * C(a) - Math.max(0, l - A1), yaw: PI - a }; }
  if (s > -65.7) return { x: s, z: c.z, yaw: 0 }; const l = s + 65.7 + A2, a = clamp(l / R2, 0, HP); return { x: -65.7 - R2 * C(a), z: 10.1 + R2 * S(a) + Math.min(0, l), yaw: a - HP };
}
const fw = V(0, 0, 0), up = V(0, 1, 0), sd = V(0, 0, 0), M4 = new THREE.Matrix4();
export function driveOn(c) {
  const o = c.o, q = carPose(c, c.s); c.yaw = q.yaw; o.position.x = q.x; o.position.z = q.z; if (q.x > -47) { if (c.tilt) { c.tilt = false; o.rotation.set(0, c.dir < 0 ? PI : 0, 0); } o.position.y = -.14; return; }
  c.tilt = true; o.position.y = -dip(q.x) - .14 * clamp((q.z - 10.4) / 2.9, 0, 1); up.set(-steep(q.x), 1, 0).normalize(); fw.set(C(q.yaw), 0, -S(q.yaw)); fw.addScaledVector(up, -fw.dot(up)).normalize(); sd.crossVectors(fw, up); o.quaternion.setFromRotationMatrix(M4.makeBasis(fw, up, sd));
}
// lay any car on the hill, whichever way it points
export function lay(o, yaw) { up.set(-steep(o.position.x), 1, 0).normalize(); fw.set(C(yaw), 0, -S(yaw)); fw.addScaledVector(up, -fw.dot(up)).normalize(); sd.crossVectors(fw, up); o.quaternion.setFromRotationMatrix(M4.makeBasis(fw, up, sd)); }
export function tunnel(g, strip, { board, T, TT, HDR, lamp }) {
  const { x0, x1, top } = TUN, m = (x0 + x1) / 2, w = x1 - x0, back = -7, L = 10.3 - back; strip("asphalt", back, 13.4, .012, "#33343a", x1, x0); const lane = (z) => g.box("paint", .10, .01, 1.5, "#d8b24a", m, .02 - dip(m), z); for (let z = 8.5; z > back; z -= 3) lane(z);
  for (const x of [x0 - .15, x1 + .15]) g.box("tile", .3, 8.4, L, "#e4ddc8", x, top - 4.1, 10.3 - L / 2, { glow: .10 }).box("paint", .32, .22, L, "#f7931a", x, -dip(x) + 1.5, 10.3 - L / 2, { glow: .5 }); g.box("stone", w + .8, .28, L, "#3a3c42", m, top - .12, 10.3 - L / 2, { glow: .05 }).box("paint", w, 8, .2, "#040508", m, top - 4, back);
  for (let z = 8.6; z > back + 1; z -= 2.4) for (const x of [m - 2.4, m + 2.4]) g.box("paint", .5, .06, 1.2, "#ffd9a0", x, top - .30, z, { glow: 5 }); g.halo(m, top - 1.6, 9.6, 7, HDR("#ffb45e", .16)); lamp(m, top - .8, 8.6, "#ffc27a", 30, 13);
  // the front: stone frame and the sign
  g.box("stone", w + .8, .98 - top, .62, "#8a8378", m, (.98 + top) / 2, 10.3); for (const x of [x0 - .2, x1 + .2]) g.box("stone", .9, 9, .72, "#968f84", x, -3.4, 10.32);
  board(g, m, -.24, 10.74, 8.6, 1.62, { bg: "#0c5a34", border: "#f2f6ee", d: .06, px: 105, glow: .85, draw: TT(T("TUNNEL TO JERSEY", "#fff", F.sign, .46, .36), T("FREE TO GO. PAY TO COME BACK.", "#ffe08a", F.ui, .27, .76)) });
}
// ---------- the pier ----------
export const SEAT = [-109.2, 30.0, -2.97]; // the fireworks bench. it looks off the right side, where there's nothing but water and sky
const wat = (x) => -7.6 + .045 * (-86 - x), Z0 = 32.6, Z1 = 39.4, E0 = -98.5, E1 = -112.5, W0 = 27, W1 = 45, TILT = Math.atan(.045), PIN = -84.7;
export const dockY = (x) => wat(x) + .95, onDock = (x, z) => x < PIN && x >= E1 - .2 && ((z >= Z0 - .2 && z <= Z1 + .2) || (x < E0 && z >= W0 - .2 && z <= W1 + .2));
export function dock(g, { board, T, TT, HDR, lamp }) {
  const slab = (mat, a, b, z0, z1, h, y, col, r = {}) => g.box(mat, (a - b) / C(TILT), h, z1 - z0, col, (a + b) / 2, dockY((a + b) / 2) + y, (z0 + z1) / 2, { rz: -TILT, ...r });
  slab("wood", PIN, E0, Z0, Z1, .16, -.08, "#9a7a56"); slab("wood", E0, E1, W0, W1, .16, -.08, "#9a7a56"); for (let x = PIN - .7; x > E1; x -= .72) { const wide = x < E0; g.box("paint", .035, .012, wide ? W1 - W0 : Z1 - Z0, "#2a1e14", x, dockY(x) + .002, 36); }
  for (const z of [Z0 + .3, 36, Z1 - .3]) slab("wood", PIN, E0, z - .16, z + .16, .34, -.32, "#5a4230"); for (const z of [W0 + .3, 33, 39, W1 - .3]) slab("wood", E0, E1, z - .16, z + .16, .34, -.32, "#5a4230");
  const pile = (x, z) => g.cyl("wood", .17, .20, 5, "#4a382a", x, dockY(x) - 2.6, z, { n: 9 }); for (let x = -88; x > E0; x -= 5.2) { pile(x, Z0 + .1); pile(x, Z1 - .1); } for (const x of [E0 - .3, -105.5, E1 + .3]) for (const z of [W0 + .1, 33, 39, W1 - .1]) pile(x, z);
  // rails with posts, all the way around
  const railX = (a, b, z) => { slab("wood", a, b, z - .07, z + .07, .09, 1.06, "#7a5c40"); for (const y of [.42, .74]) slab("metal", a, b, z - .015, z + .015, .03, y, "#8a929c"); const n = Math.max(1, Math.round((a - b) / 2.4)); for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); g.box("wood", .13, 1.12, .13, "#6a4e36", x, dockY(x) + .54, z); } };
  const railZ = (x, z0, z1) => { const y = dockY(x); g.box("wood", .14, .09, z1 - z0, "#7a5c40", x, y + 1.06, (z0 + z1) / 2); for (const q of [.42, .74]) g.box("metal", .03, .03, z1 - z0, "#8a929c", x, y + q, (z0 + z1) / 2); const n = Math.round((z1 - z0) / 2.4); for (let i = 0; i <= n; i++) g.box("wood", .13, 1.12, .13, "#6a4e36", x, y + .54, lerp(z0, z1, i / n)); };
  railX(-86.2, E0, Z0 + .1); railX(-86.2, E0, Z1 - .1); railX(E0, E1 + .1, W0 + .1); railX(E0, E1 + .1, W1 - .1); railZ(E0, W0 + .1, Z0 + .1); railZ(E0, Z1 - .1, W1 - .1); railZ(E1 + .1, W0 + .1, W1 - .1);
  // lamps, and warm bulbs on a string between them
  const post = (x, z, real = true) => { const y = dockY(x); g.cyl("metal", .055, .09, 3.5, "#1f2a26", x, y + 1.75, z, { n: 9 }).cyl("metal", .13, .16, .3, "#1f2a26", x, y + .15, z, { n: 10 }).sph("paint", .19, "#ffe2b0", x, y + 3.66, z, { glow: 5, n: 12 }).halo(x, y + 3.66, z, 1.7, HDR("#ffb45e", .28), { ry: PI / 2 }).pool(x, z, 6, HDR("#ffb45e", .30), y + .03); solidRound(x, z, .14, 3); if (real) lamp(x, y + 3.3, z, "#ffbe72", 30, 11); return V(x, y + 3.45, z); };
  const N = [-88, -93.2, E0].map(x => post(x, Z0 + .35, x !== -93.2)), Q = [-88, -93.2, E0].map(x => post(x, Z1 - .35, x === -93.2)); const far = [post(E1 + .5, W0 + .5), post(E1 + .5, W1 - .5)]; void far; const bulbs = (a, b) => { const p = []; for (let i = 0; i <= 12; i++) { const k = i / 12; p.push(V(lerp(a.x, b.x, k), lerp(a.y, b.y, k) - S(k * PI) * .55, lerp(a.z, b.z, k))); } g.tube("paint", p, .012, "#0c0d10", 14, 4); for (let i = 1; i < 12; i++) g.sph("paint", .06, ["#ffd98a", "#ffb45e", "#fff0c8"][i % 3], p[i].x, p[i].y - .07, p[i].z, { glow: 5.5, n: 7 }); }; for (let i = 0; i < 2; i++) { bulbs(N[i], Q[i + 1]); bulbs(Q[i], N[i + 1]); }
  // the gate
  const gx = -87, gy = dockY(gx); for (const z of [Z0 - .15, Z1 + .15]) g.box("wood", .34, 7.0, .34, "#5a4230", gx, gy + 3.0, z).box("stone", .6, .7, .6, "#8a8378", gx, gy + .1, z); board(g, gx, gy + 5.85, 36, 7.2, 1.35, { ry: PI / 2, back: true, bg: "#10203c", border: "#ffcf6a", d: .10, px: 120, glow: 1.05, draw: (c, W, H) => { drawBitcoin(c, H * .56, H * .5, H * .34); drawBitcoin(c, W - H * .56, H * .5, H * .34); c.fillStyle = "#ffdc8a"; fit(c, "THE DIP PIER", W / 2, H * .38, W * .66, H * .58, F.fat); c.fillStyle = "#fff"; fit(c, "EVERYBODY SAYS BUY IT. NOBODY WALKS DOWN HERE.", W / 2, H * .82, W * .72, H * .22, F.ui); } });
  board(g, gx, gy + 4.62, 36, 5.6, .84, { ry: PI / 2, back: true, bg: "#f7931a", border: "#ffe9c0", d: .08, px: 130, glow: 1.0, draw: (c, W, H) => { c.fillStyle = "#160b00"; fit(c, "MOON ROCKET AND FREE FIREWORKS", W / 2, H * .38, W * .92, H * .46, F.fat); fit(c, "KEEP WALKING. END OF THE PIER.", W / 2, H * .77, W * .80, H * .26, F.ui); } }); for (const z of [33.6, 38.4]) g.box("metal", .03, .22, .03, "#23302b", gx, gy + 5.13, z);
  // benches: three on the shore, two at the end
  const bench = (x, z, y, w = 2.3, ry = -PI / 2) => { g.at(x, y, z, ry, () => { for (let i = 0; i < 4; i++) g.box("wood", w, .05, .11, "#8a6440", 0, .50, -.20 + i * .135); for (let i = 0; i < 3; i++) g.box("wood", w, .11, .04, "#8a6440", 0, .68 + i * .15, -.30 - i * .035, { rx: -.2 }); for (const s of [-1, 1]) g.box("metal", .07, .5, .5, "#1c2a24", s * (w / 2 - .12), .25, 0).box("metal", .06, .62, .06, "#1c2a24", s * (w / 2 - .12), .80, -.32, { rx: -.2 }).box("metal", .06, .05, .5, "#1c2a24", s * (w / 2 - .12), .74, 0); }); solidBox(x, z, w / 2, .3, ry, .9); };
  for (const z of [16, 22.4, 48, 55]) bench(-83.2, z, -dip(-83.2)); for (const z of [36, 40.4]) bench(-109.4, z, dockY(-109.4), 2.6); bench(SEAT[0], SEAT[1], dockY(SEAT[0]), 2.6, SEAT[2]);
  for (const z of [27.6, 44.6, 52]) { const y = -dip(-84.8); g.cyl("metal", .06, .10, 4.4, "#1f2a26", -84.6, y + 2.2, z, { n: 8 }).sph("paint", .22, "#ffe2b0", -84.6, y + 4.6, z, { glow: 5, n: 10 }).halo(-84.6, y + 4.6, z, 1.7, HDR("#ffb45e", .3), { ry: PI / 2 }).pool(-84.6, z, 7, HDR("#ffb45e", .30), y + .03); solidRound(-84.6, z, .16, 3); lamp(-84.6, y + 4.2, z, "#ffbe72", 30, 12); }
  // Mr. Rivera's corner: rod on the rail, cooler, bucket
  const rx = E1 + .1, rz = 42.2, ry = dockY(rx); g.tube("wood", [[rx + .55, ry + .35, rz], [rx - .1, ry + 1.15, rz], [rx - 1.6, ry + 2.55, rz], [rx - 2.6, ry + 3.0, rz]], .022, "#3a2a1c", 14, 6).tube("paint", [[rx - 2.6, ry + 3.0, rz], [rx - 3.4, ry + 1.2, rz], [rx - 3.7, wat(rx - 3.7) + .02, rz]], .006, "#d8e4ee", 10, 4).cyl("chrome", .07, .07, .06, "#c8ccd4", rx + .12, ry + .98, rz + .05, { rx: PI / 2, n: 14 }).sph("paint", .09, "#ff4a2a", rx - 3.7, wat(rx - 3.7) + .06, rz, { glow: .8, n: 10 });
  const cx = -111.1, cy = dockY(cx); g.soft("paint", .62, .44, .92, .06, "#2a6ab8", cx, cy + .23, 43.75).soft("paint", .66, .12, .96, .04, "#f2f2ea", cx, cy + .49, 43.75); solidBox(cx, 43.75, .33, .48, 0, .6); g.face(.84, .34, 300, (c, W, H) => { c.fillStyle = "#f2f2ea"; c.fillRect(0, 0, W, H); c.fillStyle = "#17120a"; fit(c, "NOT YOUR HOOK", W / 2, H * .30, W * .92, H * .42, F.fat); c.fillStyle = "#c8281c"; fit(c, "NOT YOUR FISH", W / 2, H * .74, W * .92, H * .42, F.fat); }, cx + .322, cy + .22, 43.75, { ry: PI / 2, glow: .5 });
  g.cyl("metal", .20, .15, .34, "#9aa2ac", -111.4, dockY(-111.4) + .18, 41.1, { n: 18 }).cyl("paint", .18, .18, .02, "#1a3a5a", -111.4, dockY(-111.4) + .31, 41.1, { n: 18, glow: .3 }).cyl("chrome", .11, .11, .02, "#ffb52e", -111.38, dockY(-111.4) + .33, 41.12, { n: 18, glow: .5, rx: .15 });
  // the coin viewer, free since 2009
  const vx = -111.6, vy = dockY(vx); g.cyl("metal", .07, .16, 1.15, "#5a6470", vx, vy + .57, 28.9, { n: 14 }).soft("metal", .52, .40, .34, .08, "#7a8694", vx - .02, vy + 1.36, 28.9); for (const s of [-1, 1]) g.cyl("chrome", .075, .06, .34, "#c8d0da", vx - .30, vy + 1.40, 28.9 + s * .10, { rz: PI / 2, n: 14 }); solidRound(vx, 28.9, .2, 1.4);
}
// ---------- both shores, painted: brick from before anybody here was born ----------
export function shoreFronts(scene) {
  const make = (z0, z1, seed, names) => { const W = 4096, H = 168, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"), R = rnd(seed), k = W / (z1 - z0), hy = H / 9; c.clearRect(0, 0, W, H); let x = 0, n = 0;
    while (x < W) { const w = (13 + R() * 13) * k, h = H - (R() < .3 ? 1.6 : .2 + R() * .9) * hy, y = H - h, col = ["#3a2420", "#2e2a30", "#42302a", "#2a2226"][n % 4]; c.fillStyle = col; c.fillRect(x, y, w - 2, h); c.fillStyle = "rgba(255,190,130,.10)"; c.fillRect(x, y, w - 2, 3); for (let q = 6; q < H; q += 5) { c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(x, y + q, w - 2, 1); }
      const cols = Math.max(3, Math.floor(w / 26)), rows = 3; for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const wx = x + (i + .5) * w / cols - 6, wy = y + 16 + r * 40; if (r === 1 && names[n % names.length]) continue; c.fillStyle = R() < .46 ? ["#ffc878", "#ffdca0", "#ffb45e", "#bcd4ff"][Math.floor(R() * 4)] : "#12131c"; c.beginPath(); c.moveTo(wx, wy + 26); c.lineTo(wx, wy + 6); c.quadraticCurveTo(wx + 6, wy - 3, wx + 12, wy + 6); c.lineTo(wx + 12, wy + 26); c.fill(); c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(wx + 5.5, wy + 2, 1.4, 24); }
      const t = names[n % names.length]; if (t) { c.fillStyle = "rgba(240,226,196,.88)"; fit(c, t, x + w / 2, y + 72, w * .92, 32, F.fat); } x += w; n++; }
    c.fillStyle = "#1a1a1e"; c.fillRect(0, H - 14, W, 14); for (let i = 0; i < 90; i++) { c.fillStyle = "#0e0f14"; c.fillRect(i * W / 90, H - 26, 5, 26); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const q = new THREE.PlaneGeometry(z1 - z0, 9); q.rotateY(-PI / 2); const me = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, color: new THREE.Color(1.15, 1.1, 1.1) })); me.position.set(-86.42, -3.6, (z0 + z1) / 2); me.name = "river:front"; scene.add(me); };
  make(-200, 9.9, 5, ["COLD STORAGE", null, "SUGAR HOUSE", "HASH & SONS", null, "21 MILLION CRATES", "NOT YOUR KEYS LOCKSMITH", null]); make(61.4, 250, 9, [null, "PIER 21 MILLION", null, "OLD MINT, CLOSED 2009", null, "ROPE. ANCHORS. PATIENCE."]);
}
// ---------- the man who was here first ----------
export function buildPier(scene) {
  const n = new Npc("rivera", RV, { head: "head_long", skin: "#c98f66", hair: null, hat: "hat_bucket", hatC: "#5a6a4a", stache: 1, stacheC: "#d8d4cc", hairC: "#d8d4cc", glasses: 1, top: "top_puffer", topC: "#d8a01e", pantC: "#3a4048", shoeC: "#1c3a2a" }, -111.25, 42.35, -PI / 2, "pockets", [
    "Shh. You'll scare the dip.", "I caught one coin here in 2009. I threw it back. It was small.", "One bite every ten minutes. On average. Sometimes it's an hour. You don't yell at the river.", "The Brooklyn Bridge. On MY block. A guy named Jamie sold it to me. Twice.", "See that yacht? It says rented. The guy on it says something else.", "Jamie sinks a boat, swims in, rents another one. I bring a chair now.", "Everybody wants to buy the dip. Nobody wants to carry a chair down the hill.", "My wife says sell the rod. I said it's a LONG TERM rod."], { fixed: true }); scene.add(n.o);
}
let seen = 0, dips = 0, twice = 0;
const bridgeCam = () => { const y = dockY(-109.4); if (innerHeight > innerWidth) { shot(-104.4, y + 2.9, 37.7, -140, y + 7.0, 35.5, 58, true); view.shot.see = 1; } else shot(-103.9, y + 2.5, 39.2, -140, y + 8.0, 34, 54, true); };
export async function riverLook() { // sit down, and the fireworks come to you. the bench looks where nothing is in the way
  const y = dockY(SEAT[0]), sit = () => { const T = innerHeight > innerWidth; player.ride = { pos: V(SEAT[0], y - .16, SEAT[1]), ry: SEAT[2] }; player.pose = "sit"; T ? shot(-108.55, y + 2.75, 35.6, -115.0, y + 12.4, -1.0, 60, true) : shot(-107.9, y + 2.35, 34.9, -114.4, y + 11.6, -1.0, 52, true); view.shot.see = 0; clearRiver(true); }, show = async () => { await bigShow(); await until(() => !bigOn() || G.skip, SECS + 9); if (G.skip) noShow(); };
  view.keep = false; sit(); await wait(.7); if (!seen++) await say(RV, "Best seat on the whole block. And it's free. Don't tell the landlord."); await show(); if (!twice++) await say(RV, "Twenty one in the big ending. I counted. There's never a twenty two.");
  for (;;) {
    const w = await ask("", "The show's free. So is the river.", [["🎆 Watch it again", 1], ["🌉 Look at the bridge", 2], ["🐂 Get up", 0, true]]); if (!w) break; if (w === 1) { sit(); await show(); continue; }
    clearRiver(false); noShow(); player.ride = { pos: V(-109.35, dockY(-109.4) - .16, 36), ry: -PI / 2 }; bridgeCam(); await wait(1.6);
    if (!dips++) { await say(BB, "What are you fishing for?"); await say(RV, "The dip. Everybody says buy it. I'm trying to CATCH it.", true); } else await say(RV, pick(cast.rivera.lines), true); await wait(3.0);
  }
  clearRiver(false); noShow(); player.ride = null; player.pose = null; const a = AT(); player.pos.set(a[0], dockY(a[0]), a[1]); player.ry = SEAT[2];
}
export const AT = () => [SEAT[0] - S(SEAT[2]) * 1.35, SEAT[1] - C(SEAT[2]) * 1.35]; // right behind the bench
// ---------- two lit signs, so nobody walks past it ----------
let signs = null, yell = 0;
export function pierSigns(scene) {
  signs = new THREE.Group(); const ink = "#120a03", arrow = (c, x, y, q, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, q); c.lineTo(q * .8, q * .05); c.lineTo(q * .34, q * .05); c.lineTo(q * .34, -q); c.lineTo(-q * .34, -q); c.lineTo(-q * .34, q * .05); c.lineTo(-q * .8, q * .05); c.fill(); c.restore(); };
  const make = (x, z, ry, top, big, low, col, a) => { const y = dockY(x), W0 = 2.9, H0 = 1.55, Y = 3.15, g = thing(b => { b.cyl("metal", .20, .26, .10, "#22262e", 0, .05, 0, { n: 18 }).cyl("metal", .05, .065, 2.5, "#3a3f48", 0, 1.25, 0, { n: 10 }).soft("paint", W0 + .16, H0 + .16, .20, .07, "#15171d", 0, Y, 0);
      for (const s of [1, -1]) b.face(W0, H0, 190, (c, W, H) => { c.fillStyle = ink; c.fillRect(0, 0, W, H); c.fillStyle = "#fff6e0"; fit(c, top, W * .40, H * .19, W * .70, H * .24, F.fat); c.fillStyle = col; fit(c, big, W * .40, H * .48, W * .72, H * .38, F.fat); c.fillStyle = "#7dffb0"; fit(c, low, W * .40, H * .84, W * .72, H * .20, F.sign); c.fillStyle = col; arrow(c, W * .885, H * .5, H * .34, s > 0 ? a : -a); }, 0, Y, s * .106, { ry: s > 0 ? 0 : PI, glow: 1.2 });
      const p = 2 * (W0 + H0); for (let i = 0; i < 34; i++) { let q = i / 34 * p, u, v; if (q < W0) { u = q - W0 / 2; v = H0 / 2; } else if ((q -= W0) < H0) { u = W0 / 2; v = H0 / 2 - q; } else if ((q -= H0) < W0) { u = W0 / 2 - q; v = -H0 / 2; } else { u = -W0 / 2; v = q - W0 - H0 / 2; } b.sph("paint", .038, "#ffd79a", u * 1.028, Y + v * 1.05, 0, { n: 6, sz: 3.2, glow: i % 2 ? 4.6 : 2.2 }); } }, "piersign"); g.position.set(x, y, z); g.rotation.y = ry; signs.add(g); solidRound(x, z, .24, 3); lamps.push({ x: x + S(ry) * 1.3, y: y + 2.7, z: z + C(ry) * 1.3, color: new THREE.Color("#ffb45e"), power: 10, reach: 7 }); };
  make(-111.7, 32.0, 1.22, "FREE", "FIREWORKS", "SIT ON THE BENCH", "#ffb02a", -.95); make(-106.7, 27.75, .93, "WANT TO SEE", "THE ROCKET?", "COME HERE", "#ff8a3a", 0); scene.add(signs);
}
export function stepPierSigns() { // the rocket and the fireworks need the view to themselves. and the two of them holler when you walk by
  if (!signs) return; const p = player.pos; signs.visible = G.busy !== "rocket" && G.busy !== "river" && p.x < -40; if (G.busy || p.x > -88 || G.T < yell) return; const m = cast.maybe, r = cast.rivera, d = (n) => n ? n.pos.distanceTo(p) : 99; if (Math.min(d(m), d(r)) > 19) return; yell = G.T + 11;
  if (d(m) > 3.2 && (d(m) < d(r) + 4 || Math.random() < .5)) m.bub(pick(["PSST! ROCKET! OVER HERE!", "YOU WANT TO SEE THE ROCKET? COME HERE!", "THE ROCKET'S OVER HERE, BIG GUY!"]), 3.4); else r.bub(pick(["You want fireworks? Sit on THAT bench.", "That bench over there. Sit. Fireworks. Free."]), 3.4);
}
