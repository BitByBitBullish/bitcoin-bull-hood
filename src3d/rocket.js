// 🚀 The moon rocket. It stands on a pad out in the river, across from the pier. The way up is the whole history of Bitcoin: how high it is, is the
// block number, and the four rings it flies through are the four halvings. The bottom half comes back and two big arms catch it.
// Professor Maybe has a theory about who Satoshi is. He never says a name. Nobody knows, and the fact card says so.
import * as THREE from "three";
import { G, $, say, ask, wait, tween, earn, pick, lerp, clamp, toast, bubble } from "./core.js";
import { player, bull, shot, view, camera } from "./play.js";
import { Npc, cast } from "./cast.js";
import { solidBox, hit, lamps } from "./city.js";
import { dockY } from "./pier.js";
import { waterY, lightWater, clearRiver, barge } from "./river.js";
import { rewardAt, coins } from "./taxi.js";
import { F, drawBitcoin, fit, thing, haloTex } from "./kit.js";
import { U } from "./gfx.js";
import { chain } from "./chain.js";
import { fx } from "./fx.js";
import { sfx, synth } from "./audio.js";
import { mood, EXTRA_OF } from "./story.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", PM = "Professor Maybe", n0 = (n) => Math.round(n).toLocaleString("en-US"), tall = () => innerHeight > innerWidth;
const PAD = V(-212.2, waterY(-212.2) + 3.4, -60), YAW = .849, R = 2.0, BH = 22, CATCH = 27; // the front of everything faces the pier
const at = (x, y, z) => V(PAD.x + C(YAW) * x + S(YAW) * z, PAD.y + y, PAD.z - S(YAW) * x + C(YAW) * z); // a place on the pad: right, up, toward the pier
export const MOON = V(.42, .50, -.76).normalize();
const D = { trips: 0, met: 0, told: 0, flying: false, arm: 34, open: 1 }; let scene = null, pad, booster, ship, flameB, flameS, armL, armR, arms, rings = [], glow, board = null, far = null; export const state = D;
// ---------- far away things don't get lost in the street fog ----------
const clear = new Map(); const noFog = (g) => { g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; const m = o.material; if (!clear.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.fog = false; clear.set(m, c); } o.material = clear.get(m); }); return g; };
// a picture wrapped around the round body
function wrap(w, h, y, a, px, draw) { const cv = document.createElement("canvas"); cv.width = w * px; cv.height = h * px; draw(cv.getContext("2d"), cv.width, cv.height); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const th = w / (R + .02), g = new THREE.CylinderGeometry(R + .02, R + .02, h, 20, 1, true, a - th / 2, th), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, color: new THREE.Color(1.15, 1.15, 1.15) })); m.position.y = y; m.renderOrder = 2; return m; }
function makeFlame(r, len) {
  const g = new THREE.CylinderGeometry(r * .55, r * 1.25, len, 22, 14, true); g.translate(0, -len / 2, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.time, k: { value: 0 } }, vertexShader: "varying vec2 q; varying vec3 n, e; uniform float t, k; void main(){ q = vec2(uv.x, 1. - uv.y); vec3 p = position; float w = sin(q.y * 9. - t * 31.) * .07 * q.y; p.xz *= 1. + w; p.y *= .25 + .75 * k; vec4 v = modelViewMatrix * vec4(p, 1.); n = normalMatrix * normal; e = -v.xyz; gl_Position = projectionMatrix * v; }",
    fragmentShader: "varying vec2 q; varying vec3 n, e; uniform float t, k; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } void main(){ float f = pow(min(1., abs(dot(normalize(n), normalize(e))) + .0001), 1.3), y = clamp(q.y, 0., 1.), d = .72 + .28 * sin(y * 34. - t * 46.); vec3 c = mix(vec3(3.2, 2.9, 2.3), vec3(3.0, 1.15, .18), smoothstep(.0, .38, y)); c = mix(c, vec3(1.5, .28, .04), smoothstep(.45, 1., y)); float a = f * pow(clamp(1. - y, 0., 1.), 1.15) * mix(1., d, smoothstep(.08, .3, y)) * k * (.92 + .08 * h(vec2(floor(t * 40.), 1.))); gl_FragColor = vec4(c * a, a); }" })); m.renderOrder = 6; m.visible = false;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(2.2, 1.1, .35), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(r * 9); s.position.y = -r; s.renderOrder = 6; m.add(s); m.userData.s = s; m.userData.r = r; return m;
}
const burn = (f, k) => { f.visible = k > .01; f.material.uniforms.k.value = k; f.userData.s.scale.setScalar(f.userData.r * (5 + 6 * k) * (1 + S(G.T * 41) * .05)); f.userData.s.material.color.setRGB(2.2 * k, 1.1 * k, .35 * k); };
// ---------- build ----------
export function buildRocket(sc) {
  scene = sc; pad = new THREE.Group(); pad.position.copy(PAD); pad.rotation.y = YAW; sc.add(pad); far = pad; const ST = "#c8ced8", DK = "#1a1c22", OR = "#f7931a", wy = -3.4;
  // the platform and the tower
  pad.add(noFog(thing(b => {
    b.box("paint", 14, 1.5, 9.6, "#5a606c", 3, -.75, 0, { glow: .10 }).box("paint", 14.2, .3, 9.8, OR, 3, .02, 0, { glow: .30 }).box("paint", 13.4, .32, 9.0, "#474c57", 3, .05, 0, { glow: .10 }); for (const x of [-2.6, 8.6]) for (const z of [-3.4, 3.4]) b.cyl("paint", 1.1, 1.3, 7, "#3a3f48", x, wy - .4, z, { n: 14, glow: .06 }); for (let i = 0; i < 8; i++) for (const z of [-4.8, 4.8]) b.sph("paint", .13, "#ffd79a", -3.8 + i * 1.94, .32, z, { n: 6, glow: 6 });
    b.face(13.8, 1.24, 66, (c, W, H) => { c.fillStyle = "#14161c"; c.fillRect(0, 0, W, H); drawBitcoin(c, H * .8, H * .5, H * .40); drawBitcoin(c, W - H * .8, H * .5, H * .40); c.fillStyle = "#ffcf6a"; fit(c, "PAD 21.  EVERYBODY SAYS TO THE MOON.  WE BROUGHT A ROCKET.", W / 2, H * .54, W * .86, H * .70, F.fat); }, 3, -.80, 4.92, { glow: 1.6 });
    b.cyl("paint", 3.0, 3.5, 1.5, "#2a2e37", 0, .85, 0, { n: 28, glow: .06 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.box("paint", .5, .5, .9, "#6a7280", S(a) * 2.5, 1.7, C(a) * 2.5, { ry: a, glow: .1 }); }
    const TX = 8.2, w = 1.4, TH = 47; for (const x of [-w, w]) for (const z of [-w, w]) b.box("paint", .42, TH, .42, "#4a515e", TX + x, TH / 2, z, { glow: .16 }); for (let i = 0; i < 15; i++) { const y = 1.6 + i * 3.06, L = Math.hypot(3.06, 2 * w), a = Math.atan2(3.06, 2 * w) * (i % 2 ? 1 : -1); for (const s of [-w, w]) b.box("paint", L, .20, .20, "#5a6270", TX, y + 1.53, s, { rz: a, glow: .16 }).box("paint", .20, .20, L, "#5a6270", TX + s, y + 1.53, 0, { rx: a, glow: .16 }); b.box("paint", 3.2, .22, 3.2, "#3c424e", TX, y, 0, { glow: .12 }); if (i % 2) b.sph("paint", .17, "#fff0c8", TX - w - .1, y, w + .1, { n: 6, glow: 7 }); }
    b.box("paint", 4, .8, 4, "#3a3f48", TX, TH + .2, 0, { glow: .12 }).cyl("paint", .10, .16, 6, "#8a92a0", TX, TH + 3.4, 0, { n: 8, glow: .2 }).sph("paint", .5, "#ff2a18", TX, TH + 6.6, 0, { n: 10, glow: 8 }).soft("paint", 5.0, 5.0, .4, .16, "#15171d", TX, TH - 3.8, w + .5).face(4.6, 4.6, 80, (c, W, H) => { c.fillStyle = "#0c0d11"; c.fillRect(0, 0, W, H); drawBitcoin(c, W / 2, H / 2, W * .45); }, TX, TH - 3.8, w + .74, { glow: 1.7 });
    for (const [x, z] of [[9.6, 4.4], [-3.6, -4.4], [9.6, -4.4]]) { b.cyl("paint", .12, .16, 6.4, "#5a6270", x, 3.2, z, { n: 7, glow: .1 }).box("paint", 1.2, .7, .4, "#fff4d8", x, 6.5, z, { glow: 6 }).halo(x, 6.5, z + .1, 7, new THREE.Color(1, .82, .5)); }
  }, "rocketpad")));
  // the two arms, on a carriage that rides the tower
  arms = new THREE.Group(); arms.position.set(6.7, D.arm, 0); pad.add(arms); arms.add(noFog(thing(b => { b.box("paint", 3.8, 2.3, 5.4, OR, 1.3, 0, 0, { glow: .30 }); })));
  const arm = (s) => { const g = new THREE.Group(); g.position.set(-.4, 0, s * 2.5); g.add(noFog(thing(b => { b.box("paint", 10.4, .42, .42, "#e8ecf2", -5.1, .75, 0, { glow: .35 }).box("paint", 10.4, .42, .42, "#e8ecf2", -5.1, -.75, 0, { glow: .35 }); for (let i = 0; i < 6; i++) b.box("paint", .22, 1.6, .22, OR, -.6 - i * 1.7, 0, 0, { rz: i % 2 ? .5 : -.5, glow: .5 }); b.box("paint", 3.4, .3, .9, "#22252d", -6.6, 1.05, s * -.2, { glow: .1 }).sph("paint", .22, "#7dffb0", -10.3, 1.1, 0, { n: 8, glow: 6 }); }))); arms.add(g); return g; }; armL = arm(1); armR = arm(-1);
  // the bottom half
  booster = new THREE.Group(); booster.add(noFog(thing(b => {
    b.cyl("paint", R, R, BH, ST, 0, BH / 2, 0, { n: 40, glow: .26 }).cyl("paint", R + .02, R + .02, 1.5, DK, 0, BH - .75, 0, { n: 40, glow: .06 }).cyl("paint", R + .03, R + .03, .5, OR, 0, BH - 2.3, 0, { n: 40, glow: .6 }).cyl("paint", R + .02, R + .16, 1.7, "#3a3e48", 0, .85, 0, { n: 40, glow: .06 }).cyl("paint", R + .03, R + .03, .4, OR, 0, 2.2, 0, { n: 40, glow: .6 }); for (let i = 1; i < 8; i++) b.cyl("paint", R + .012, R + .012, .05, "#9aa2b0", 0, 2.2 + i * 2.2, 0, { n: 40, glow: .15 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.box("paint", 1.9, .24, 1.5, "#4a505c", S(a) * (R + .85), BH - 1.6, C(a) * (R + .85), { ry: a + PI / 2, glow: .14 }); } for (let i = 0; i < 7; i++) { const a = i / 6 * 2 * PI, q = i === 6 ? 0 : 1.15; b.cyl("paint", .34, .52, .8, "#5a5048", S(a) * q, -.30, C(a) * q, { n: 12, glow: .10 }); }
  }, "booster"))); const V_ = (c, W, H) => { c.fillStyle = "#17120a"; const s = [..."HODL"]; s.forEach((l, i) => { c.font = `${H * .25}px ${F.fat}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(l, W / 2, H * (.13 + i * .25)); }); }; for (const a of [0, PI]) booster.add(wrap(2.6, 11, 10.6, a, 40, V_)); flameB = makeFlame(1.7, 17); booster.add(flameB);
  // the top half, with the coin on it
  ship = new THREE.Group(); const nose = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const k = i / 14; return new THREE.Vector2(Math.max(.001, R * Math.pow(1 - k * k, .62)), k * 6.2); }), 40); ship.add(noFog(thing(b => {
    b.cyl("paint", R, R, 10.6, ST, 0, 5.3, 0, { n: 40, glow: .30 }).shape("paint", nose, "#e2e6ee", 0, 10.6, 0, { glow: .30 }).cyl("paint", R + .03, R + .03, .42, OR, 0, 10.5, 0, { n: 40, glow: .6 }).cyl("paint", R + .03, R + .03, .42, OR, 0, .5, 0, { n: 40, glow: .6 }); for (const s of [-1, 1]) b.soft("paint", 1.5, 3.4, .22, .08, "#8a92a0", s * (R + .55), 2.2, 0, { glow: .22, rz: s * .10 }).soft("paint", 1.0, 2.2, .20, .08, "#8a92a0", s * (R + .02), 11.7, 0, { glow: .22, rz: s * .34 }); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI; b.cyl("paint", .40, .60, .9, "#5a5048", S(a) * .9, -.35, C(a) * .9, { n: 12, glow: .1 }); } b.sph("paint", .14, "#ff2a18", 0, 16.8, 0, { n: 8, glow: 7 });
  }, "ship"))); for (const a of [0, PI]) ship.add(wrap(4.3, 4.3, 6.2, a, 90, (c, W, H) => { c.clearRect(0, 0, W, H); drawBitcoin(c, W / 2, H / 2, W * .48); })); flameS = makeFlame(1.3, 11); ship.add(flameS); pad.add(booster, ship);
  // four rings in the sky, one for every halving
  [["210,000", "50", "25"], ["420,000", "25", "12.5"], ["630,000", "12.5", "6.25"], ["840,000", "6.25", "3.125"]].forEach(([h, a, z], i) => { const g = noFog(thing(b => { const N = 30; for (let k = 0; k < N; k++) { const q = k / N * 2 * PI; b.at(S(q) * 7, 0, C(q) * 7, q, () => b.soft("paint", 1.2, 1.2, 1.2, .12, k % 2 ? OR : "#ffc45a", 0, 0, 0, { glow: 1.1 })); } b.soft("paint", 13.4, 4.0, .4, .16, "#15171d", 0, -3.2, 7.4).face(13, 3.6, 60, (c, W, H) => { c.fillStyle = "#0d0906"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffb02a"; fit(c, "BLOCK " + h, W / 2, H * .29, W * .92, H * .44, F.fat); c.fillStyle = "#fff6e0"; fit(c, `NEW COINS: ${a} DOWN TO ${z}`, W / 2, H * .75, W * .92, H * .34, F.fat); }, 0, -3.2, 7.64, { glow: 1.5 }); }, "ring" + i)); g.position.y = RY[i]; g.visible = false; pad.add(g); rings.push(g); });
  { const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, 256, 256); drawBitcoin(c, 128, 128, 122, null, "#fff"); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; U.glyph.value = t; }
  stack(); setArms(34, 1);
  // Professor Maybe, his coat and his board
  const px = -104.4, pz = 28.9, y = dockY(px), n = new Npc("maybe", PM, { head: "head_long", skin: "#f0c6a4", hair: "hair_afro", hairC: "#f2f0ea", glasses: 1, stache: 1, stacheC: "#f2f0ea", top: "top_coat", topC: "#f2f4f6", shirt: "#7ab0d8", tie: "#f7931a", pants: "pants_slim", pantC: "#4a4438", shoeC: "#3a2a1c" }, px, pz, .55, "talk", ["Three. Two. One. ...I like to practice.", "It's not a conspiracy if you have STRING.", "I used to have two theories. I ran out of string.", "Everybody says to the moon. I said fine. I'll build something."], { fixed: true, y }); sc.add(n.o); EXTRA_OF.maybe = "rocket";
  const bx = -101.9, bz = 28.35, by = dockY(bx); board = thing(b => { for (const s of [-1, 1]) b.box("wood", .06, 2.2, .06, "#7a5430", s * .72, 1.05, -.04, { rx: -.07 }); b.box("wood", .06, 2.0, .06, "#7a5430", 0, .96, -.50, { rx: .22 }).soft("wood", 1.96, 1.40, .07, .02, "#8a5a30", 0, 1.52, 0, { rx: -.07 }).face(1.84, 1.28, 330, theory, 0, 1.52, .042, { rx: -.07, glow: .75 }); }, "theory"); board.position.set(bx, by, bz); board.rotation.y = -.42; sc.add(board); solidBox(bx, bz, .95, .4, -.42, 2); lamps.push({ x: bx - .8, y: by + 3.0, z: bz + 1.6, color: new THREE.Color("#ffd9a0"), power: 12, reach: 7 }); hit("rocket", bx, by + 1.3, bz, 1.0, 1.0, .4, -.42);
}
const RY = [74, 112, 150, 188];
function theory(c, W, H) { // the board: pins, string, and not one name
  c.fillStyle = "#b98a56"; c.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? "rgba(70,40,14,.18)" : "rgba(255,226,170,.16)"; c.fillRect((i * 97.3) % W, (i * 57.7) % H, 3, 2); }
  const note = (x, y, w, h, r, col, lines, ink = "#17120a") => { c.save(); c.translate(W * x, H * y); c.rotate(r); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(-W * w / 2 + 4, -H * h / 2 + 5, W * w, H * h); c.fillStyle = col; c.fillRect(-W * w / 2, -H * h / 2, W * w, H * h); c.fillStyle = ink; lines.forEach((l, i) => fit(c, l, 0, H * h * ((i + .5) / lines.length - .5) * .88, W * w * .9, H * h * .86 / lines.length, F.tag)); c.restore(); };
  const P = [[.17, .22], [.80, .20], [.15, .70], [.82, .72], [.50, .90]]; c.strokeStyle = "#d01c1c"; c.lineWidth = 4; for (const p of P) { c.beginPath(); c.moveTo(W * p[0], H * p[1]); c.lineTo(W * .5, H * .47); c.stroke(); } c.beginPath(); c.moveTo(W * .17, H * .22); c.lineTo(W * .15, H * .70); c.lineTo(W * .5, H * .90); c.lineTo(W * .82, H * .72); c.lineTo(W * .80, H * .20); c.stroke();
  note(.17, .20, .27, .20, -.06, "#fff3a8", ["LIKES", "ROCKETS"]); note(.81, .18, .28, .20, .05, "#c8ecff", ["LIKES THE", "LETTER X"]); note(.15, .70, .25, .22, .05, "#ffd0dc", ["NEVER", "SLEEPS"]); note(.84, .72, .27, .24, -.05, "#d8ffc8", ["ONLY 9", "PAGES!!"]); note(.50, .90, .36, .13, .02, "#fff", ["I KNOW A GUY"]);
  c.fillStyle = "#f4f0e4"; c.fillRect(W * .355, H * .17, W * .29, H * .60); c.fillStyle = "#23262e"; c.fillRect(W * .37, H * .19, W * .26, H * .41); c.fillStyle = "#0a0b0f"; c.beginPath(); c.arc(W * .5, H * .36, W * .058, 0, 7); c.fill(); c.beginPath(); c.ellipse(W * .5, H * .60, W * .105, H * .145, 0, PI, 0); c.fill(); c.fillStyle = "#ffb02a"; fit(c, "?", W * .5, H * .37, W * .1, H * .17, F.fat); c.fillStyle = "#17120a"; fit(c, "SATOSHI", W * .5, H * .69, W * .26, H * .12, F.fat);
  for (const p of [...P, [.5, .185]]) { c.fillStyle = "#e02a1c"; c.beginPath(); c.arc(W * p[0], H * (p[1] - .075), 8, 0, 7); c.fill(); }
}
// ---------- where the parts are ----------
function setArms(y, open) { D.arm = y; D.open = open; arms.position.y = y; armL.rotation.y = open * .62; armR.rotation.y = -open * .62; }
function stack() { booster.visible = ship.visible = true; booster.position.set(0, 2.0, 0); booster.rotation.set(0, 0, 0); ship.position.set(0, 2.0 + BH, 0); ship.rotation.set(0, 0, 0); ship.scale.setScalar(1); if (ship.parent !== pad) pad.add(ship); burn(flameB, 0); burn(flameS, 0); }
export function stepRocket(dt, t) { if (!pad) return; const cp = camera.position; pad.visible = cp.x < -30 || cp.y > 14 || D.flying; void dt; void t; }
// ---------- noise, smoke and light ----------
const roar = (len, v = 1) => synth((t, tone, noise) => { noise(t, len, .40 * v, 110, .5, "lowpass", 55); noise(t, len, .17 * v, 420, .6, "bandpass", 170); for (let i = 0; i < len * 7; i++) noise(t + i / 7 + Math.random() * .08, .05, .06 * v, 1500 + Math.random() * 1600, 1.2); });
const world = (g, x = 0, y = 0, z = 0) => g.localToWorld(V(x, y, z));
function plume(p, k, wide) { for (let i = 0; i < 2; i++) { const a = Math.random() * 2 * PI, q = wide * (7 + Math.random() * 12); fx.puff(p.x + S(a) * 1.5, p.y, p.z + C(a) * 1.5, S(a) * q, wide ? .8 + Math.random() * 2 : -7, C(a) * q, ["#ffb070", "#c8b8b0", "#a8a4b0"][i + (Math.random() < .3 ? 1 : 0)], 3.2 * k, 3.4, 2.4 + Math.random() * 1.2, .9); } }
// ---------- the board that says how high it is ----------
const DATES = [[0, "JAN 3, 2009"], [210000, "NOV 28, 2012"], [420000, "JUL 9, 2016"], [630000, "MAY 11, 2020"], [840000, "APR 19, 2024"]];
function altitude(h, now) { const d = DATES.filter(q => h >= q[0]).pop(); $("tb-when").textContent = now ? "DATE" : "LAST MILESTONE"; $("tb-date").textContent = now ? "TODAY" : d[1]; $("tb-block").textContent = now && !chain.tip ? "THE NEWEST ONE" : n0(h); $("tb-reward").textContent = rewardAt(h); $("tb-what").textContent = "COINS SO FAR"; $("tb-price").textContent = now && !chain.tip ? "ABOUT 20 MILLION" : coins(h); }
const show = (on) => $("timeboard").classList.toggle("show", on);
const heightOf = (y) => { const Y = [16, ...RY], H = [0, 210000, 420000, 630000, 840000]; for (let i = 1; i < 5; i++) if (y <= Y[i]) return Math.max(0, lerp(H[i - 1], H[i], (y - Y[i - 1]) / (Y[i] - Y[i - 1]))); return 840000 + (y - RY[3]) * 500; };
const snap = (p, t, fov) => { shot(p.x, p.y, p.z, t.x, t.y, t.z, fov, true); view.shot.see = 0; U.see.value = 0; view.keep = false; };
const pierCam = (cut) => { const y = dockY(-101), t = at(tall() ? 1.5 : 3, 21, 0); shot(-100.6, y + 2.5, 33.6, t.x, t.y, t.z, tall() ? 40 : 38, cut); view.shot.see = 0; };
const seats = () => { const y = dockY(-107); player.ride = { pos: V(-106.9, y, 31.4), ry: -PI + YAW }; player.pose = null; const n = cast.maybe; n.o.position.set(-104.3, dockY(-104.3), 28.9); };
// ---------- three, two, one ----------
async function launch() {
  const n = cast.maybe, fog = scene.fog.density, ringing = new Set(); D.flying = true; document.body.classList.add("rocket"); let y = 0, v = 0;
  const pass = (py) => RY.forEach((q, i) => { if (py > q && !ringing.has(i)) { ringing.add(i); sfx("ding"); sfx("whoosh"); toast(["FIRST HALVING! Half the new coins. Still going up.", "SECOND HALVING! And there goes the bottom half!", "THIRD HALVING! Half again!", "FOURTH HALVING! 3.125 a block!"][i], false, 2.4); } });
  try {
    mood.tf = 1; await wait(.42); scene.fog.density = .0012; clearRiver(true); stack(); setArms(34, .12); rings.forEach(r => { r.visible = true; }); seats(); bull.root.visible = true; pierCam(true); n.o.rotation.y = -PI + YAW + .1; n.p.anim = "point"; mood.tf = 0; await wait(1.0);
    for (const k of [3, 2, 1]) { toast(String(k), true, .9); sfx("tick"); bubble(k % 2 ? n.o : bull.root, ["", "ONE!", "TWO!", "THREE!"][k], .9, k % 2 ? 2.05 : 2.7); if (k === 2) tween(1.4, q => setArms(34, lerp(.12, 1, q))); await wait(.95); }
    // fire
    roar(9); view.shake = .5; { const p = at(tall() ? -9 : -15, 4.2, tall() ? 30 : 25), t = at(tall() ? 0 : 3, 12.5, 0); snap(p, t, tall() ? 62 : 54); }
    await tween(1.7, k => { burn(flameB, clamp(k * 1.4, 0, 1)); plume(at(0, 1.6, 0), 1, 1); lightWater(PAD.x, 6, PAD.z, 1.6, .75, .25, k); view.shake = Math.max(view.shake, .25 + k * .25); }, t => t);
    // up, slow at first, like it's thinking about it
    let last = G.T; const move = (acc, top) => { const d = Math.min(.05, G.T - last); last = G.T; v = Math.min(top, v + acc * d); y += v * d; booster.position.y = 2.0 + y; ship.position.y = 2.0 + BH + y; };
    await tween(3.0, k => { move(3.2, 14); burn(flameB, 1); const b = world(booster, 0, -2, 0); if (y < 26) plume(at(0, 1.6, 0), 1, .9 - y * .02); plume(b, .55, 0); lightWater(b.x, b.y + 6, b.z, 1.6, .75, .25, 1); view.shake = Math.max(view.shake, .34 * (1 - k)); }, t => t);
    // the pier: everybody looks up
    last = G.T; pierCam(true); n.p.anim = "cheer"; bubble(n.o, "GO, BABY, GO!", 2.0, 2.05); show(true); await tween(2.4, () => { move(3.6, 17); const b = world(booster, 0, -2, 0), m = world(booster, 0, 14, 0); burn(flameB, 1); plume(b, .6, 0); lightWater(b.x, b.y, b.z, 1.6, .75, .25, clamp(1.2 - y / 60, .15, 1)); view.shot.t.lerp(m, .10); altitude(heightOf(16 + y), false); }, t => t);
    // right next to it, through the first two rings
    y = Math.max(y, 38); last = G.T; { const t0 = G.T; while (booster.position.y + BH < RY[1] + 3 && G.T - t0 < 14) { await tween(.05, () => {}); move(2.0, 15); chase(booster, 19, last - t0); burn(flameB, 1); plume(world(booster, 0, -3, 0), .7, 0); const top = booster.position.y + BH; pass(top); altitude(heightOf(top), false); } }
    // the bottom half lets go
    sfx("crash"); sfx("whoosh"); view.shake = .5; { const p = world(booster, 0, BH, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; fx.puff(p.x, p.y, p.z, S(a) * 9, 1, C(a) * 9, "#ffe0b0", 1.6, 3, 1.3, 1.6); } } let by = booster.position.y, sy = ship.position.y, bv = v, sv = v; last = G.T; roar(3, .7);
    await tween(2.3, k => { const d = Math.min(.05, G.T - last); last = G.T; burn(flameB, Math.max(0, .3 - k * 2)); burn(flameS, clamp(k * 4, 0, 1)); bv -= 11 * d; sv += 3 * d; by += bv * d * .6; sy += sv * d * .42; booster.position.y = by; booster.rotation.z = S(k * 2) * .12; ship.position.y = sy; const p = at(tall() ? -14 : -20, 0, tall() ? 34 : 27), m = at(0, 0, 0); m.y = PAD.y + lerp(by + BH, sy, .5) + 2; p.y = m.y - 3; snap(p, m, 52); altitude(heightOf(sy), false); if (k > .3) plume(world(ship, 0, -2, 0), .4, 0); }, t => t);
    await caught(n);
    // and the top half keeps going
    show(true); rings.forEach(r => { r.visible = true; }); sy = RY[2] - 26; ship.position.y = sy; v = 13; last = G.T; roar(8, .6); const t1 = G.T; while (sy < RY[3] + 8 && G.T - t1 < 12) { await tween(.05, () => {}); const d = Math.min(.05, G.T - last); last = G.T; v = Math.min(17, v + 2 * d); sy += v * d; ship.position.y = sy; burn(flameS, 1); chase(ship, 6, G.T - t1); plume(world(ship, 0, -2, 0), .5, 0); pass(sy + 8); altitude(heightOf(sy + 8), false); }
    await moon();
    // what the two of them saw
    mood.tf = 1; await wait(.4); U.moonNear.value = 0; show(false); view.shake = 0; scene.fog.density = fog; seats(); n.p.anim = "cheer"; const Y = dockY(-105), h = Math.hypot(MOON.x, MOON.z), mx = MOON.x / h, mz = MOON.z / h, X = -105.8, Z = 34.6; player.ride = { pos: V(X - .9, dockY(X), Z - 1.4), ry: Math.atan2(mx, mz) }; n.o.position.set(X + 1.5, dockY(X), Z - 1.9); n.o.rotation.y = Math.atan2(mx, mz); player.pose = "cheer"; const cx = X + mx * 4.6, cz = Z + mz * 4.6; shot(cx + .6, Y + 1.35, cz, X + .3, Y + 1.75, Z - 1.6, tall() ? 52 : 50, true); view.shot.see = 0; mood.tf = 0; await wait(2.6);
  } finally { clearRiver(false); document.body.classList.remove("rocket"); show(false); rings.forEach(r => { r.visible = false; }); scene.fog.density = fog; D.flying = false; burn(flameB, 0); burn(flameS, 0); if (ship.parent !== pad) pad.add(ship); ship.scale.setScalar(1); ship.visible = false; booster.visible = true; booster.rotation.set(0, 0, 0); booster.position.set(0, CATCH - (BH - 1.6) + 1.1, 0); setArms(CATCH, 0); U.moonCoin.value = 1; U.moonNear.value = 0; n.p.anim = "talk"; }
}
function chase(g, up, k) { const T = tall(), a = .25 + k * .05, d = T ? 40 : 33, o = world(g, 0, up, 0), p = at(S(a - .5) * d, 0, C(a - .5) * d); p.y = o.y - 5.5; const t = o.clone(); if (!T) { const r = at(4, 0, 0).sub(at(0, 0, 0)); t.add(r); } snap(p, t, T ? 58 : 56); view.shake = Math.max(view.shake, .12); }
// ---------- two big arms and a lot of nerve ----------
async function caught(n) {
  const T = tall(), end = CATCH - (BH - 1.6) + 1.1; clearRiver(true); show(false); rings.forEach(r => { r.visible = false; }); setArms(CATCH, 1); booster.position.set(0, 104, 0); booster.rotation.set(0, 0, .07); toast("Here comes the bottom half. Watch the arms!", false, 3.4); roar(6.5, .8); let lit = 0;
  await tween(4.6, (e, k) => { const q = 1 - Math.pow(1 - k, 2.1), by = lerp(104, end + .5, q); booster.position.set(lerp(-9, 0, Math.min(1, q * 1.08)), by, 0); booster.rotation.z = lerp(.10, 0, clamp(k * 1.25, 0, 1)); const f = clamp((k - .28) * 4, 0, 1) * (1 - .35 * k); burn(flameB, f); if (f > .1) { const b = world(booster, 0, -2, 0); plume(b, .5, 0); if (by < 40) plume(at(0, 1.6, 0), .8, .7); lightWater(b.x, 6, b.z, 1.6, .75, .25, f * clamp(1.4 - by / 80, 0, 1)); if (!lit++) sfx("boom"); }
    const p = at(T ? -17 : -23, T ? 17 : 13, T ? 36 : 29), t = at(T ? 2 : 4, 0, 0); t.y = PAD.y + clamp(by + 10, 20, 60) * .72 + 4; snap(p, t, T ? 60 : 56); view.shake = Math.max(view.shake, f * .22); setArms(CATCH, lerp(1, .22, clamp((k - .62) / .34, 0, 1))); });
  await tween(.45, k => { booster.position.y = lerp(end + .5, end, k); setArms(CATCH, lerp(.22, 0, k)); burn(flameB, .6 * (1 - k)); }); sfx("bonk"); sfx("chain"); view.shake = .7; burn(flameB, 0); { const p = world(arms, -8, 1, 2.4); for (let i = 0; i < 3; i++) fx.spark(p, "#ffd27a", 16, 7, .5); } toast("CAUGHT IT!", true, 2.4); sfx("win"); sfx("crowd"); barge(9);
  const c = at(T ? -11 : -15, 24, T ? 26 : 19), m = at(T ? 2 : 4, 21, 0); await tween(2.7, k => { snap(at(lerp(T ? -11 : -15, T ? -8 : -10, k), 24, lerp(T ? 26 : 19, T ? 28 : 22, k)), m, 56); booster.rotation.z = S(k * 16) * .012 * (1 - k); }); void c; void n;
}
// ---------- all the way ----------
async function moon() {
  scene.add(ship); const o = V(-150, 40, -40), rt = V(0, 0, 0).crossVectors(MOON, V(0, 1, 0)).normalize(), up = V(0, 0, 0).crossVectors(rt, MOON), T = tall(), q = new THREE.Quaternion(), M4 = new THREE.Matrix4(); D.air = 1; const aim = (fov) => { const t = o.clone().addScaledVector(MOON, 60); snap(o, t, fov); }; const h1 = chain.tip ? chain.tip.h : 840000; let was = V(0, 0, 0), p = V(0, 0, 0); roar(4, .5);
  await tween(5.2, (e, k) => { const d = lerp(70, 330, k), s = Math.pow(1 - k, 1.25) * .9 + .012, off = Math.pow(1 - k, 1.5); was.copy(p); p.copy(o).addScaledVector(MOON, d).addScaledVector(rt, -off * 9 * (T ? .55 : 1)).addScaledVector(up, -off * (T ? 10 : 6.5)); ship.position.copy(p); ship.scale.setScalar(s); if (k > .01) { const dir = p.clone().sub(was).addScaledVector(up, off * .8).normalize(), x = V(0, 0, 0).crossVectors(dir, MOON.clone().negate()).normalize(), z = V(0, 0, 0).crossVectors(x, dir); M4.makeBasis(x, dir, z); q.setFromRotationMatrix(M4); ship.quaternion.copy(q); } burn(flameS, 1); U.moonNear.value = Math.min(1, k * 6); aim(lerp(17, 9, e)); altitude(lerp(840000, h1, k), k > .97); }, t => t * t * (3 - 2 * t));
  ship.visible = false; sfx("ding"); view.shake = .35; await tween(1.5, k => { U.moonCoin.value = k * (1 + S(k * 26) * .25 * (1 - k)); aim(9); }); U.moonCoin.value = 1; if (tall()) show(false); toast(chain.tip ? `Block ${n0(chain.tip.h)}. Told you it was going to the moon.` : "Told you it was going to the moon.", true, 3.2); sfx("win"); await wait(2.8);
}
// ---------- the scene ----------
export async function rocket() {
  const n = cast.maybe, y = dockY(-104.4); n.p.anim = "talk"; if (D.trips) { /* a new top half is on, the bottom one is the same one he caught */ mood.tf = 1; await wait(.4); stack(); setArms(34, .12); mood.tf = 0; await wait(.3); }
  const home = () => { n.o.position.set(-104.4, y, 28.9); n.o.rotation.y = .55; n.p.anim = "talk"; }, talkCam = (cut) => { const T = tall(); T ? shot(-101.6, y + 2.1, 34.2, -105.0, y + 1.75, 29.0, 46, cut) : shot(-100.7, y + 1.95, 33.2, -104.6, y + 1.55, 28.9, 50, cut); };
  if (!D.met++) { await say(PM, "You're standing in the splash zone. Good spot."); await say(BB, "Is that a real rocket?"); await say(PM, "Everybody in this hood yells TO THE MOON. I'm the only one who built something."); }
  else if (D.trips) await say(PM, "New top. Same bottom. I catch it and use it again. My wife does that with foil.");
  for (;;) {
    const w = await ask(PM, D.trips ? "Again?" : "So. You here for the launch, or for the TRUTH?", [["🚀 Launch it!", 1], ["🕵️ Who's Satoshi?", 2], ["Not now", 0, true]]); if (!w) { await say(PM, "It's not going anywhere. Well. It is.", true); break; }
    if (w === 2) { await truth(n, y); talkCam(true); continue; }
    if (!D.told) await say(PM, "Watch the numbers. How high it is, that's the block. Every ring is a halving."); await launch(); D.trips++;
    if (G.skip) { home(); break; } player.pose = null; n.p.anim = "arms"; await say(BB, "It's on the MOON. The Bitcoin is on the moon."); await say(BB, "And the bottom came back, and it just CAUGHT it?! Like a slice?!"); await say(PM, "With two arms. Now ask yourself. A guy who can do THAT..."); await say(PM, "...you think he couldn't write nine pages?"); await say(BB, D.told ? "It's still only a theory, Professor." : "You got a theory, Professor?"); await say(PM, "I got a BOARD. With STRING.", true);
    mood.tf = 1; await wait(.42); home(); earn(2100); player.ride = null; player.pose = null; player.pos.set(-105.8, dockY(-105.8), 31.4); player.ry = PI - .5; talkCam(true); mood.tf = 0; await wait(.4); break;
  }
  home(); view.keep = false; player.ride = null; player.pose = null; player.pos.set(-105.8, dockY(-105.8), 31.4); player.y = null;
}
async function truth(n, y) {
  D.told = 1; const T = tall(); T ? shot(-101.5, y + 1.8, 32.6, -102.75, y + 1.36, 28.4, 42, true) : shot(-101.9, y + 1.62, 31.0, -102.4, y + 1.42, 28.4, 46, true); n.p.anim = "point"; n.o.position.set(-103.55, dockY(-103.55), 28.5); n.o.rotation.y = .5; await wait(.4);
  await say(PM, "I'm not saying a name. I NEVER say a name."); await say(PM, "But he builds rockets. And that man REALLY likes the letter X."); await say(BB, "Didn't that guy say it's not him?"); await say(PM, "EXACTLY what Satoshi would say!"); await say(PM, "And Satoshi disappeared. Know who's got no free time? A guy with ROCKETS."); await say(BB, "So can you prove it?"); await say(PM, "Nobody can. That's the best part. Bitcoin doesn't need to know who made it. It works either way.", true); n.p.anim = "talk";
}
export const rocketQa = { state: D, launch, stack, setArms, parts: () => ({ pad, booster, ship, rings, board }), PAD, at };
