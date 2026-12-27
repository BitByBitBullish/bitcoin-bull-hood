// 🎆 The Bitcoin drop. A ball of light on top of the Bitcoin Stock Exchange that really comes down at midnight on December 31,
// by the clock of whoever is looking. Any other time you get the rehearsal, and rehearsals run on block time.
import * as THREE from "three";
import { G, $, say, ask, wait, until, tween, earn, pay, pick, lerp, clamp, toast, bubble } from "./core.js";
import { player, bull, shot, view, run } from "./play.js";
import { cast, npcs, Npc } from "./cast.js";
import { randomLook } from "./people.js";
import { screen } from "./props.js";
import { hit, lamps, groundY, solidRound } from "./city.js";
import { blocked } from "./world.js";
import { F, drawBitcoin, fit, thing, haloTex } from "./kit.js";
import { makeFolk, crowdMesh, crowdU, kitted, tor, cyl } from "./folk.js";
import { play, crowdLevel, hush } from "./march.js";
import { chain, usd } from "./chain.js";
import { U } from "./gfx.js";
import { fx } from "./fx.js";
import { sfx, beat } from "./audio.js";
import { mood, fireworks, party, shout, broke, jamieRest, EXTRA_OF } from "./story.js";
import { barge, coinBurst } from "./river.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, BB = "Bitcoin Bull", MM = "Midnight Mike", JN = "Jamie Shady Whiner";
const PZ = -14.25, PARK = 17.45, TOP = 25.4, R = 2.1, n0 = (n) => Math.round(n).toLocaleString("en-US"), two = (n) => String(n).padStart(2, "0"), tall = () => innerHeight > innerWidth;
const D = { y: PARK, mode: "clock", num: 10, last: "", hot: 0, prev: null, live: false, up: false, runs: 0, met: 0 }; let scene = null, ball, core, halo, face, crowd = null, specs = null, jspecs = null, yelled = 0, yellOk = false, mast;
export const state = D;
// ---------- the calendar: all of it works from any date ----------
export function when(d = new Date()) { // what day is it for the ball
  const y = d.getFullYear(), next = new Date(y + 1, 0, 1), left = Math.max(0, next - d), s = Math.floor(left / 1000), m = d.getMonth(), a = d.getDate();
  return { left, year: y + 1, now: y, days: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60, bday: m === 0 && a === 3 ? y - 2009 : 0, first: m === 0 && a === 1, eve: m === 11 && a === 31, party: m === 0 && a < 10 ? y : y + 1 };
}
export function wrongYear(Y) { const s = String(Y), w = s.slice(0, 2) + s[3] + s[2]; return w === s ? String(Y - 1) : w; } // he reads it off the box upside down
// ---------- build ----------
export function buildDrop(sc) {
  scene = sc; const N = 6, g = new THREE.IcosahedronGeometry(R, N - 1), n = g.attributes.position.count, bc = new Float32Array(n * 3), ce = new Float32Array(n * 3), p = g.attributes.position, c = V(0, 0, 0), q = V(0, 0, 0); for (let i = 0; i < n; i += 3) { c.set(0, 0, 0); for (let j = 0; j < 3; j++) { c.add(q.fromBufferAttribute(p, i + j)); bc[(i + j) * 3 + j] = 1; } c.normalize(); for (let j = 0; j < 3; j++) ce.set([c.x, c.y, c.z], (i + j) * 3); } g.setAttribute("aB", new THREE.BufferAttribute(bc, 3)); g.setAttribute("aC", new THREE.BufferAttribute(ce, 3)); g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const k = cv.getContext("2d"); k.fillStyle = "#000"; k.fillRect(0, 0, 256, 256); drawBitcoin(k, 128, 128, 124, null, "#fff"); const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 4;
  core = new THREE.ShaderMaterial({ fog: false, uniforms: { t: U.time, g: { value: tx }, hot: { value: 0 }, calm: { value: G.calm ? 1 : 0 } }, vertexShader: "attribute vec3 aB, aC; varying vec3 vB, vD, vW; flat varying vec3 vC; void main(){ vB = aB; vC = aC; vD = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `precision highp float; varying vec3 vB, vD, vW; flat varying vec3 vC; uniform float t, hot, calm; uniform sampler2D g;
      float h(vec3 p){ p = fract(p * vec3(12.9898, 78.233, 37.719) + .13); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      vec3 pal(float k){ return .55 + .45 * cos(6.2832 * (k + vec3(.0, .33, .67))); }
      vec3 pat(float m, vec3 c, float r){ float lo = atan(c.z, c.x), la = asin(clamp(c.y, -1., 1.)); vec3 O = vec3(1., .40, .03), Y = vec3(1., .78, .28), W = vec3(1., .95, .84);
        if (m < .5) return mix(O * .75, Y * 1.25, smoothstep(.1, .9, .5 + .5 * sin(la * 5. - t * 1.7 + r * 2.2)));
        if (m < 1.5) { float s = sin(lo * 4. + la * 7. - t * 2.4); return mix(O * .62, W * 1.35, smoothstep(.55, .75, s)) ; }
        if (m < 2.5) { float b = fract(la * 1.1 - t * .35 + floor(r * 2.) * .06); return mix(O * .55, Y * 1.7, smoothstep(.75, .95, b)); }
        if (m < 3.5) { float s = step(.5, fract(lo * 1.273 + .5 * floor(la * 4.) + t * .22)); return mix(vec3(.10, .32, 1.) * 1.1, O * 1.25, s); }
        return pal(la * .35 + lo * .16 - t * .16 + r * .08) * 1.35; }
      void main(){ vec3 c = vC, d = normalize(vD), V = normalize(cameraPosition - vW); float r = h(floor(c * 90.)), T = t / 7., a = mod(floor(T), 5.), b = mod(a + 1., 5.), f = smoothstep(.80, 1., fract(T)); vec3 col = pat(step(r, f) > .5 ? b : a, c, r); col = mix(col, pal(r + t * .5) * 1.7, hot * step(.45, fract(r * 7. + t * 1.3 * (1. - calm))));
        vec3 N = normalize(c + (vec3(h(c.xyz * 31.), h(c.yzx * 47.), h(c.zxy * 53.)) - .5) * .55); float gl = 0.; vec3 R = reflect(-V, N); gl += pow(max(dot(R, normalize(vec3(.4, .5, .77))), 0.), 26.); gl += pow(max(dot(R, normalize(vec3(-.6, .1, .8))), 0.), 30.); gl += pow(max(dot(R, normalize(vec3(.1, -.75, .65))), 0.), 22.) * .7; float fr = pow(1. - max(dot(N, V), 0.), 2.); col *= .58 + .55 * max(dot(N, V), 0.); col += vec3(1., .9, .72) * gl * 1.8 + vec3(1., .55, .2) * fr * .30;
        float tw = step(.975, h(floor(c * 60.) + floor(t * 3. + r * 9.))); col += vec3(2.2, 2., 1.6) * tw * (1. - calm * .8);
        float disc = 0., mark = 0.; for (int i = 0; i < 4; i++) { float q = float(i) * 1.5708; vec3 F = vec3(sin(q), 0., cos(q)), X = vec3(cos(q), 0., -sin(q)); if (dot(d, F) > 0.) { vec2 u = vec2(dot(d, X), d.y) / .62; float l = length(u); disc = max(disc, smoothstep(1.08, 1.02, l)); if (l < 1.) mark = max(mark, texture2D(g, u * .5 + .5).r); } }
        col = mix(col, vec3(.95, .33, .02) * (.42 + .40 * max(dot(N, V), 0.)) + gl * .5, disc * .86); vec3 fw = fwidth(vB), e3 = smoothstep(vec3(0.), fw * 1.4 + .022, vB); float e = min(e3.x, min(e3.y, e3.z)); e = mix(e, .82, smoothstep(.10, .40, max(fw.x, max(fw.y, fw.z)))); col *= mix(.22, 1., e); col = mix(col, vec3(2.7, 2.5, 2.15), smoothstep(.35, .65, mark) * mix(.80, 1., e));
        gl_FragColor = vec4(col * (1.75 + hot * .45), 1.); }` });
  ball = new THREE.Group(); ball.position.set(0, PARK, PZ); scene.add(ball); const m = new THREE.Mesh(g, core); m.name = "dropball"; ball.add(m); ball.userData.m = m;
  halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.15, .55, .13), transparent: true, opacity: .62, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(11.5); halo.position.z = -.6; ball.add(halo);
  // the mast, the collars it slides on, and the frame that holds the sign
  mast = thing(b => {
    for (const x of [-.17, .17]) for (const z of [-.17, .17]) b.cyl("metal", .035, .035, 15.2, "#5a6270", x, 20.0, PZ + z, { n: 6 }); for (let i = 0; i < 18; i++) { const y = 12.9 + i * .82, s = i % 2 ? 1 : -1; b.box("metal", .034, .92, .034, "#5a6270", 0, y, PZ + .17, { rz: s * .40 }).box("metal", .034, .92, .034, "#5a6270", .17, y, PZ, { rx: s * .40 }).box("metal", .034, .92, .034, "#5a6270", -.17, y, PZ, { rx: -s * .40 }); if (i > 2) for (const x of [-.24, .24]) b.sph("paint", .055, "#ffd79a", x, y, PZ + .22, { n: 6, glow: 4.2 }); }
    b.cyl("chrome", .30, .36, .22, "#ffc43a", 0, 27.5, PZ, { n: 18 }).cyl("metal", .02, .03, 1.5, "#8a9098", 0, 28.3, PZ, { n: 6 }).sph("paint", .12, "#ff2a18", 0, 29.1, PZ, { n: 10, glow: 6 });
    b.box("stone", 1.9, .7, 1.5, "#b8b0a0", 0, 12.75, PZ, {}).soft("paint", 8.9, 2.34, .30, .10, "#15171d", 0, 14.05, -12.62).box("chrome", 9.0, .06, .36, "#ffc43a", 0, 15.25, -12.62).box("chrome", 9.0, .06, .36, "#ffc43a", 0, 12.86, -12.62); for (const x of [-3.4, -1.7, 1.7, 3.4]) b.box("metal", .10, 2.0 + Math.abs(x) * .36, .10, "#3a3f48", x, 12.5 - Math.abs(x) * .18, -12.9); for (let i = 0; i < 21; i++) for (const y of [15.33, 12.78]) b.sph("paint", .052, "#ffd79a", -4.4 + i * .44, y, -12.44, { n: 6, glow: i % 2 ? 4.6 : 2.4 });
  }, "dropmast"); scene.add(mast); mast.traverse(o => { o.castShadow = false; }); ball.add(thing(b => { for (const s of [-1, 1]) b.cyl("chrome", s > 0 ? .34 : .52, s > 0 ? .52 : .34, .16, "#ffc43a", 0, s * (R + .02), 0, { n: 24 }); }));
  face = screen(8.5, 1.98, 122, 1.35); face.position.set(0, 14.06, -12.455); scene.add(face); draw(true); hit("drop", 0, 16.6, PZ + .6, 4.6, 4.0, 1.6);
  pointer(sc); const n1 = new Npc("midmike", MM, { head: "head_wide", skin: "#e2ad86", hair: null, hat: "hat_beanie", hatC: "#15171d", beard: 1, hairC: "#5a4632", top: "top_puffer", topC: "#1c1f27", gloves: "#f7931a", pantC: "#26344f" }, 4.65, -6.55, PI / 2 + .2, "talk", ["You wanna watch the ball drop? Say the word.", "I run the rope. One night a year I'm a legend.", "Midnight comes once a day. This midnight comes once a year.", "Don't touch the rope. Everybody touches the rope."], { fixed: true, h: 1.04 }); scene.add(n1.o); EXTRA_OF.midmike = "drop";
  n1.p.mesh.geometry = kitted(n1.p.look, [[tor(.088, .009, 0, 1.70, .0, {}, PI, 20, 6), "head", "#0c0d10", .4], [cyl(.032, .032, .03, .086, 1.672, .01, { z: PI / 2 }, 14), "head", "#0c0d10", .4], [cyl(.032, .032, .03, -.086, 1.672, .01, { z: PI / 2 }, 14), "head", "#0c0d10", .4], [cyl(.004, .004, .10, .066, 1.625, .075, { x: 1.2, z: .5 }, 6), "head", "#0c0d10", .4], [tor(.17, .022, .16, 1.10, .02, { y: PI / 2 }, 6.283, 28, 6), "chest", "#e8d0a0", .8], [tor(.15, .020, .185, 1.09, .02, { y: PI / 2 + .1 }, 6.283, 28, 6), "chest", "#dcc08a", .8]]);
}
// ---------- so nobody walks past it: a lit sign on the plaza that says look up, and two lights on the roof that point at the ball ----------
const POLE = [7.75, -6.15];
function pointer(sc) {
  const [x, z] = POLE, ry = .30, g = thing(b => {
    b.cyl("metal", .30, .36, .12, "#22262e", 0, .06, 0, { n: 20 }).cyl("metal", .055, .07, 2.2, "#3a3f48", 0, 1.15, 0, { n: 10 }).soft("paint", 2.10, 1.34, .20, .07, "#15171d", 0, 2.86, 0);
    const dr = (c, W, H) => { c.fillStyle = "#120a03"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff6e0"; fit(c, "WATCH THE", W * .60, H * .20, W * .66, H * .24, F.fat); c.fillStyle = "#ffb02a"; fit(c, "BALL DROP", W * .60, H * .48, W * .70, H * .36, F.fat); c.fillStyle = "#7dffb0"; fit(c, "NEW YEAR'S, ANY TIME YOU WANT", W * .5, H * .87, W * .92, H * .15, F.sign); c.fillStyle = "#ffb02a"; c.beginPath(); const X = W * .135, Y = H * .40, q = H * .27; c.moveTo(X, Y - q * 1.15); c.lineTo(X + q * .85, Y - q * .1); c.lineTo(X + q * .36, Y - q * .1); c.lineTo(X + q * .36, Y + q * 1.05); c.lineTo(X - q * .36, Y + q * 1.05); c.lineTo(X - q * .36, Y - q * .1); c.lineTo(X - q * .85, Y - q * .1); c.fill(); };
    for (const s of [1, -1]) b.face(1.96, 1.20, 210, dr, 0, 2.86, s * .106, { ry: s > 0 ? 0 : PI, glow: 1.15 });
    for (let i = 0; i < 26; i++) { const p = i / 26 * 6.8, [a, e] = p < 2.1 ? [p - 1.05, .67] : p < 3.4 ? [1.05, .65 - (p - 2.1)] : p < 5.5 ? [1.05 - (p - 3.4), -.67] : [-1.05, -.65 + (p - 5.5)]; b.sph("paint", .036, "#ffd79a", a, 2.86 + e, 0, { n: 6, sz: 3.2, glow: i % 2 ? 4.6 : 2.2 }); }
    b.sph("gloss", .22, "#f7931a", 0, 3.78, 0, { n: 18, glow: 1.6 }).cyl("metal", .02, .02, .1, "#8a9098", 0, 3.56, 0, { n: 6 }).halo(0, 3.78, .02, 1.5, new THREE.Color(1, .5, .12));
  }, "dropsign"); g.position.set(x, 0, z); g.rotation.y = ry; sc.add(g); solidRound(x, z, .34, 3); lamps.push({ x, y: 2.9, z: z + 1.2, color: new THREE.Color("#ffb45e"), power: 9, reach: 6 }); hit("drop", x, 2.3, z, 1.1, 1.6, .4, ry);
  beams = new THREE.Group(); for (const s of [-1, 1]) { const a = V(s * 7.6, 12.2, -11.9), b = V(s * .5, PARK, PZ), L = a.distanceTo(b) + 5, c = new THREE.CylinderGeometry(1.5, .16, L, 20, 1, true); c.translate(0, L / 2, 0); const m = new THREE.Mesh(c, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: .6 } }, vertexShader: "varying vec2 q; varying vec3 n, e; void main(){ q = uv; vec4 v = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -v.xyz; gl_Position = projectionMatrix * v; }", fragmentShader: "varying vec2 q; varying vec3 n, e; uniform float k; void main(){ float f = pow(min(1., abs(dot(normalize(n), normalize(e))) + .0001), 2.) * pow(clamp(1. - q.y, 0., 1.), 1.6) * k; gl_FragColor = vec4(vec3(1., .72, .36) * f * 2.2, f); }" })); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); m.renderOrder = 5; beams.add(m); } sc.add(beams);
}
let beams = null;
// ---------- the sign ----------
function draw(force) {
  const w = when(), f = facts2(), key = D.mode === "clock" ? w.left - w.left % 1000 + f + w.bday : D.mode + D.num + Math.floor(G.T * 3); if (!force && key === D.last) return; D.last = key; const { cv, c, t } = face.userData, W = cv.width, H = cv.height, A = "#ffb02a", dim = "#a8641a"; c.fillStyle = "#070504"; c.fillRect(0, 0, W, H); const line = (s, y, sz, col = A, mw = .94, font = F.sign) => { c.fillStyle = col; fit(c, s, W / 2, H * y, W * mw, H * sz, font); };
  if (D.mode === "count") { drawBitcoin(c, W * .12, H * .5, H * .34); drawBitcoin(c, W * .88, H * .5, H * .34); line(D.num > 0 ? String(D.num) : "0", .54, 1.05, "#fff6e0", .5, F.fat); if (D.stuck) { c.fillStyle = "#070504"; c.fillRect(W * .2, H * .74, W * .6, H * .26); line(D.stuck, .87, .19, A, .6); } }
  else if (D.mode === "up") { line("HERE SHE GOES", .30, .34, "#fff6e0"); line("BLOCK TIME. NOT CLOCK TIME.", .70, .28); }
  else if (D.mode === "happy") { const q = G.calm ? 0 : Math.floor(G.T * 3) % 2; c.fillStyle = q ? "#f7931a" : "#070504"; c.fillRect(0, 0, W, H); if (D.real) { line("HAPPY NEW YEAR", .30, .46, q ? "#17120a" : "#fff6e0", .94, F.fat); line(D.year + "   HAPPY NEW BLOCK", .74, .32, q ? "#17120a" : A, .94, F.fat); } else { line("HAPPY NEW YEAR!", .33, .56, q ? "#17120a" : "#fff6e0", .95, F.fat); line("AND HAPPY NEW BLOCK", .78, .30, q ? "#17120a" : A, .92, F.fat); } }
  else if (w.bday) { const q = Math.floor(G.T / 4) % 2; void q; line("HAPPY BIRTHDAY BITCOIN", .27, .42, "#fff6e0", .95, F.fat); line(`${w.bday} YEARS OLD TODAY`, .62, .34, A, .8, F.fat); line("BORN JANUARY 3, 2009. BLOCK 0. STILL HAS NO BOSS.", .89, .15, dim, .94, F.ui); }
  else if (w.left < 60000) { line("HAPPY " + w.year + " IN", .20, .24); line("0:" + two(Math.min(59, Math.ceil(w.left / 1000))), .63, .74, "#fff6e0", .6, F.fat); }
  else { line(w.first ? `HAPPY ${w.now}!  THE NEXT DROP IS IN` : w.eve ? "THE BITCOIN DROP.  TONIGHT.  MIDNIGHT." : "THE BITCOIN DROP  MIDNIGHT, DECEMBER 31", .115, .17, w.eve ? "#fff6e0" : A, .94); const q = [[w.days, "DAYS"], [w.h, "HOURS"], [w.m, "MINUTES"], [w.s, "SECONDS"]], bw = W * .222; q.forEach(([v, l], i) => { const x = W * .5 + (i - 1.5) * W * .238; c.fillStyle = "#1c1108"; c.fillRect(x - bw / 2, H * .235, bw, H * .555); c.fillStyle = "#fff0cc"; fit(c, i ? two(v) : String(v), x, H * .465, bw * .94, H * .50, F.fat); c.fillStyle = A; fit(c, v === 1 ? l.slice(0, -1) : l, x, H * .725, bw * .9, H * .13, F.sign); }); line(f || "TICK TOCK, NEXT BLOCK", .90, .155, "#7dffb0", .94, F.sign); }
  c.fillStyle = "rgba(0,0,0,.24)"; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1); t.needsUpdate = true;
}
const facts2 = () => { const a = []; if (chain.tip) a.push("BLOCK " + n0(chain.tip.h)); const u = usd(); if (u) a.push("BTC " + u); return a.join("     "); };
// ---------- every frame ----------
let tick = 0; export function stepDrop(dt, t) {
  if (!ball) return; const far = Math.abs(view.pos.y) > 45; ball.visible = face.visible = mast.visible = beams.visible = !far; ball.position.y = D.y; ball.rotation.y = t * .16; const q = 1 + S(t * 2.1) * .03 + D.hot * .25; halo.scale.setScalar(11.5 * q); core.uniforms.hot.value += (D.hot - core.uniforms.hot.value) * Math.min(1, dt * 4);
  if ((tick += dt) > .12 || D.mode !== "clock") { tick = 0; if (!far) draw(false); real(); } if (crowd && crowd.visible) { crowdU.ex.value += (D.ex - crowdU.ex.value) * Math.min(1, dt * 4); if (crowdU.k.value > 0) { crowdU.wave.value += dt * 14; crowdU.k.value = Math.max(0, crowdU.k.value - dt * .6); } }
}
// ---------- the real one, by the visitor's own clock ----------
const NUM = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN"];
function real() {
  const w = when(), was = D.prev; D.prev = w.left; if (D.live) return;
  if (w.left < 75000 && w.left > 14000 && !D.up && D.mode === "clock") { D.up = true; gather(); const y0 = D.y; toast("ONE MINUTE TO MIDNIGHT! Everybody look at the Stock Exchange!", true, 6); sfx("bell"); tween(9, k => { D.y = lerp(y0, TOP, k); }); shout(["It's happening! It's really happening!", "Hold my coffee! HOLD IT!", "Somebody find Jamie! Actually, don't!"], 3, 40); }
  if (w.left < 30000 && was >= 30000 && D.up) { toast("THIRTY SECONDS!", true, 3); sfx("bell2"); }
  if (w.left < 13500 && w.left > 300 && D.mode === "clock" && was !== null) { D.live = true; live(w).finally(() => { D.live = false; D.up = false; }); }
}
const outside = () => Math.abs(player.pos.y) < 5 && Math.abs(view.pos.y) < 45;
async function live(w0) {
  gather(); D.year = w0.year; D.real = true; const end = Date.now() + w0.left, left = () => end - Date.now(), y0 = D.y; tween(1.2, k => { D.y = lerp(y0, TOP, k); }); const free = !G.busy && !player.ride && !document.querySelector("#tv.show,#snap.show");
  const go = async (cine) => {
    let last = 99; if (cine) { D.home = player.pos.clone(); mood.tf = 1; await wait(.42); stage(true); cam("wide", true); mood.tf = 0; } await until(() => left() <= 10000, 20); D.mode = "count"; D.y = TOP;
    await until(() => { const l = left(), n = Math.max(0, Math.ceil(l / 1000)); D.y = lerp(PARK, TOP, clamp(l / 10000, 0, 1)); if (cine && n <= 7 && n > 4) follow(); if (n !== last && n > 0 && n <= 10) { last = D.num = n; sfx("tick"); play("hey"); if (cine) { bull.root && bubble(bull.root, NUM[n] + "!", .9, 2.7); if (n === 7) cam("ball", true); if (n === 4) cam("faces", true); if (n === 2) cam("wide", true); } else toast(String(n), true, 1.1); } return l <= 0; }, 16);
    D.num = 0; D.y = PARK; boom(true, cine || outside()); if (cine) { player.pose = "cheer"; await wait(5.2); await say(MM, `HAPPY NEW YEAR! It's ${D.year}! It worked! It actually WORKED!`); await say(BB, "It works every year."); await say(MM, "I know. I'm still surprised.", true); mood.tf = 1; await wait(.45); stage(false); player.ride = null; player.pose = null; player.pos.copy(D.home); player.ry = PI; shot(D.home.x + .6, 2.8, D.home.z + 6.4, D.home.x, 3.0, D.home.z, 50, true); mood.tf = 0; earn(2100); } else toast(`HAPPY NEW YEAR! ${D.year}! The ball dropped!`, true, 6);
  };
  if (free) await run("drop", () => go(true)); else await go(false); await wait(cineRest); D.mode = "clock"; D.hot = 0; D.real = false; draw(true);
}
const cineRest = 14;
function boom(isReal, seen) { D.mode = "happy"; D.hot = 1; D.ex = 1.3; if (!seen) return; sfx("boom"); sfx("win"); sfx("crowd"); play("chord", 2.4); crowdLevel(.24, .15); wait(7).then(() => hush()); view.shake = .5; crowdU.wave.value = -10; crowdU.k.value = 1; party("cheer", 9); fireworks(21); barge(8); for (const [s, x, y, k] of [[.5, 0, 29, 1], [3.3, -7, 27, .8], [3.9, 8, 28, .8], [6.2, 0, 30, 1.15]]) wait(s).then(() => { if (!G.skip) coinBurst(x, y, PZ - 6, k); }); fx.spark(V(0, PARK, PZ + 1.6), "#ffd27a", 60, 7, .5); const f = view.shot ? view.shot.p : player.pos; for (const [s, q] of [[0, 0], [.9, 2], [2, -2], [3.4, 0]]) wait(s).then(() => { fx.confetti(lerp(f.x, 0, .35) + q, lerp(f.z, PZ, .35), 90); sfx("crowd"); }); }
// ---------- the crowd in the plaza, made the first time somebody needs one ----------
function gather() {
  if (crowd) return; const folk = makeFolk(Array.from({ length: 14 }, (_, i) => randomLook(640 + i * 9)), .105), spots = []; let k = 0; for (let z = -9.2; z < 6; z += .92) for (let x = -9.5; x < 11.5; x += .92) { const jx = x + S(k * 7.3) * .26, jz = z + S(k * 3.9) * .22; k++; if (Math.hypot(jx, jz) < 4.4 || blocked(jx, jz, .28)) continue; if (keep(jx, jz)) continue; if (z > -3 && S(k * 12.3) > .35) continue; spots.push([jx, jz, PI + Math.atan2(jx, jz + 26) * 1 + S(k * 5.1) * .22, (k * 5 + (k >> 2)) % 14, groundY(jx, jz)]); }
  crowd = crowdMesh(folk, spots); crowd.visible = false; scene.add(crowd); crowd.add(thing(b => { for (const s of spots) b.shadow(s[0], s[1], .8, .7, s[4] + .016); }));
}
// lanes kept open so nobody ever stands in front of a camera
const keep = (x, z) => (x > 1.2 && x < 7.2 && z > -.6) || (Math.abs(x - .4) < 2.3 && z < -5.2) || (Math.abs(x - 4.8) < 1.9 && z < -4.6) || (x < -4.0 && x > -7.6 && z > 1.0);
let hid = [];
function stage(on, folks = true) {
  if (on) { if (folks) { gather(); crowd.visible = true; } if (hid.length) return; crowdU.ex.value = D.ex = .35; hid = npcs.filter(n => n.o.visible && !["midmike", "jamie"].includes(n.id) && n.pos.x > -10.5 && n.pos.x < 12.3 && n.pos.z > -10.4 && n.pos.z < 7.2); hid.forEach(n => { n.o.visible = false; n.wasHold = n.hold; n.hold = true; }); } else { if (crowd) crowd.visible = false; hid.forEach(n => { n.o.visible = true; n.hold = n.wasHold; }); hid = []; }
}
const follow = () => { if (view.shot) { view.shot.p.y = D.y - (tall() ? 1.6 : 1.2); view.shot.t.y = D.y - .4; } };
const at = (x, z, ry) => { player.ride = { pos: V(x, groundY(x, z), z), ry }; player.ry = ry; };
function cam(k, cut = true) {
  const T = tall(), y = D.y, s = (...a) => { shot(...a, cut); view.shot.see = 0; if (cut) U.see.value = 0; view.shot.up = 0; };
  if (k === "wide") { at(4.35, .9, PI + .16); if (T) s(5.9, 2.5, 7.4, .9, 11.4, -12, 46); else s(6.8, 2.2, 9.0, 1.2, 10.4, -12, 60); }
  if (k === "west") { at(-5.6, 2.4, PI - .22); if (T) s(-6.9, 1.5, 7.6, -.8, 11.6, -12, 46); else s(-7.3, 1.35, 8.6, -1.0, 9.8, -12, 58); }
  if (k === "ball") { if (T) s(3.6, y - 1.6, -5.2, .1, y - .5, PZ, 40); else s(4.2, y - 1.2, -5.0, .4, y - .3, PZ, 38); }
  if (k === "faces") { at(.35, -7.0, PI); const m = cast.midmike, j = cast.jamie; m.o.position.set(-.98, 0, -5.95); m.o.rotation.y = PI - .12; m.p.anim = "cheer"; if (T) s(.40, 1.45, -11.75, .40, 1.66, -7, 42); else s(.7, 1.5, -11.1, .5, 1.35, -7, 44); if (D.jam) { j.o.position.set(1.72, 0, -5.95); j.o.rotation.y = PI + .12; } }
}
// ---------- the glasses, fresh off the wrong truck ----------
const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abfgcd" };
function glasses(text) {
  return thing(b => { const col = ["#ff3a8a", "#ffc43a", "#39d3ff", "#7dff5a"], w = .235, h = .30, q = .052, X = [-.475, -.17, .17, .475]; [...text].forEach((ch, i) => { const c = col[i % 4], bx = (ww, hh, x, y) => b.soft("gloss", ww, hh, .05, .018, c, X[i] + x, y, 0, { glow: .75 }); for (const s of SEG[ch]) { if (s === "a") bx(w, q, 0, h / 2); if (s === "g") bx(w, q, 0, 0); if (s === "d") bx(w, q, 0, -h / 2); if (s === "b") bx(q, h / 2 + q, w / 2 - q / 2, h / 4); if (s === "c") bx(q, h / 2 + q, w / 2 - q / 2, -h / 4); if (s === "f") bx(q, h / 2 + q, -w / 2 + q / 2, h / 4); if (s === "e") bx(q, h / 2 + q, -w / 2 + q / 2, -h / 4); } }); b.box("gloss", 1.18, .030, .03, "#fbf7ee", 0, h / 2 + .035, -.01, { glow: .3 }); for (const s of [-1, 1]) b.box("gloss", .02, .03, .44, "#fbf7ee", s * .585, h / 2 + .03, -.23, { glow: .2 }); });
}
// ---------- yelling along ----------
function yeller() { const el = $("ui-drop"); el.textContent = ""; const b = document.createElement("button"); b.type = "button"; b.id = "dr-yell"; el.append(b); const f = (e) => { if (e && e.cancelable) e.preventDefault(); yell(); }, k = (e) => { if ((e.key === " " || e.key === "Enter" || e.key === "e") && !e.repeat) { e.preventDefault(); e.stopPropagation(); yell(); } }; b.addEventListener("pointerdown", f); addEventListener("keydown", k, true); return () => { removeEventListener("keydown", k, true); el.textContent = ""; }; }
const btn = (t) => { const b = $("dr-yell"); if (b) { b.textContent = t; b.classList.toggle("show", !!t); b.classList.remove("hit"); } };
function yell() { if (!yellOk) return; yellOk = false; yelled++; earn(210); play("hey"); play("clap"); const b = $("dr-yell"); if (b) b.classList.add("hit"); bubble(bull.root, NUM[D.num] + "!", .95, 2.7); D.ex = Math.min(1.1, D.ex + .10); crowdU.wave.value = -10; crowdU.k.value = .8; const h = player.ride ? player.ride.pos : player.pos; fx.spark(V(h.x, 2.9, h.z), "#ffb03a", 10, 2, .12); }
// ---------- the rehearsal ----------
const span = (w) => w.days > 1 ? `${n0(w.days)} days and ${w.h} hours` : w.days ? `One day and ${w.h} hours` : w.h ? `${w.h} hours and ${w.m} minutes` : `${w.m} minutes`;
export async function drop() {
  const m = cast.midmike, j = cast.jamie; let w = when(); if (D.live || w.left < 240000) { await say(MM, "Not now! It's the REAL one! Look UP!", true); return; } m.p.anim = "talk";
  if (!D.met++) { await say(MM, "Midnight Mike. I run the rope. See that ball up there? New Year's Eve, she comes down."); await say(BB, "I gotta wait till New Year's?"); await say(MM, "In THIS hood? It's New Year's when you say so."); } else if (w.bday) await say(MM, `It's January third! She's ${w.bday} today! We gotta drop SOMETHING!`);
  for (;;) { w = when(); const a = await ask(MM, w.eve ? "Tonight's the real one, big man. You want one more practice?" : pick(["You wanna watch the ball drop?", "Rope's oiled. Crowd's ready. You ready?"]), [["🎆 Let's watch the ball drop!", 1], ["⏳ How long till the real one?", 2], ["Not now", 0, true]]); if (!a) { await say(MM, "Suit yourself. She's not going anywhere. That's the problem with a rope.", true); return; } if (a === 1) break; await say(MM, `${span(w)}. Midnight, December 31. Your clock, wherever you are.`); await say(MM, `In blocks that's about ${n0(w.left / 6e5)}. I like blocks better. They don't care what time it is.`); }
  // here comes the merchandise
  const Y = w.party, bad = wrongYear(Y), jm = j.mode; D.jam = jm !== "gone" && D.runs > 0; // the first time it's only the ball. the salesman finds you the second time
  const old = j.pos.clone(); if (specs) specs.removeFromParent(); specs = null; stage(true, false); let bought = false;
  if (D.jam) { j.mode = "scene"; j.hold = true; j.o.visible = true; j.cig.visible = false; j.squeegee.visible = false; j.p.anim = "sell"; if (!jspecs || jspecs.year !== bad) { if (jspecs) { jspecs.head.removeFromParent(); jspecs.hand.removeFromParent(); } const a = glasses(bad), b = glasses(bad); a.scale.setScalar(.205); a.position.set(0, .096, .132); b.scale.setScalar(.40); b.position.set(-.03, -.20, .10); b.rotation.set(PI - .35, 0, PI); jspecs = { year: bad, head: a, hand: b }; } j.p.bone("head").add(jspecs.head); j.p.bone("handR").add(jspecs.hand);
    j.o.position.set(3.9, 0, -5.6); j.o.rotation.y = PI / 2 + .75; player.pos.set(6.0, 0, -5.75); player.ry = -PI / 2 + .35; m.o.position.set(4.6, 0, -7.3); const T = tall(); shot(...(T ? [5.55, 1.75, -1.75, 4.75, 1.62, -5.7, 42] : [5.5, 1.7, -1.7, 4.75, 1.40, -5.7, 44]), true); await wait(.3);
    await say(JN, `Glasses! Official New Year's glasses! 2,100 sats! Everybody's wearing them!`); await say(BB, `Those say ${bad}.`); await say(JN, +bad > Y ? `So they're EARLY! You'll look great in ${+bad - Y} years!` : "They're VINTAGE! You can't get those anymore! Nobody can!"); const b = await ask(JN, "Come on, Bull. I got four hundred of these in the car. The car got towed.", [["🕶️ Buy a pair, 2,100 sats", 1], ["No thanks", 0, true]]);
    if (b && !(await broke(JN, 2100))) { pay(2100); bought = true; specs = glasses(bad); specs.position.set(0, .345, .375); bull.head.add(specs); player.pose = "flex"; j.p.anim = "cheer"; shot(...(T ? [5.0, 1.95, -2.9, 5.95, 2.05, -5.75, 34] : [4.9, 1.9, -2.9, 5.95, 1.95, -5.75, 36]), true); player.ry = -PI * .16; fx.stars(V(6, 2.9, -5.6)); await wait(.9); await say(BB, "How do I look?"); await say(MM, `Like ${bad}.`, true); player.pose = null; } else await say(JN, "Fine! More for me! I'm wearing ALL of them!", true); }
  // up she goes
  mood.tf = 1; await wait(.42); beat(false); stage(true); m.p.anim = "cook"; D.mode = "up"; D.hot = 0; D.ex = .4; cam("wide", true); mood.tf = 0; crowdLevel(.05); await wait(.4); m.o.visible = true; toast("HAUL HER UP!", true, 1.8); sfx("chain"); const y0 = D.y; let ch = 0; await tween(3.0, k => { D.y = lerp(y0, TOP, k); if (k * 5 > ch) { ch++; sfx("chain"); } }); sfx("bell2"); await wait(.5);
  const off = yeller(); yelled = 0; D.mode = "count"; const SH = { 10: "wide", 8: "ball", 6: "faces", 4: "west", 2: "wide" };
  for (let n = 10; n >= 1; n--) { D.num = n; if (SH[n]) cam(SH[n], true); sfx("tick"); play("hey"); yellOk = true; btn(n > 1 ? `YELL ${NUM[n]}!` : "YELL ONE!"); if (n === 5 && D.jam) bubble(j.o, "SIX!", 1.1, 2.05); D.ex = .45 + (10 - n) * .05; const a = lerp(PARK + .5, TOP, n / 10), b = n > 1 ? lerp(PARK + .5, TOP, (n - 1) / 10) : PARK + .5; await tween(1.0, k => { D.y = lerp(a, b, k); if (n === 8 || n === 7) follow(); }, t => t); }
  // and that's where block time comes in
  yellOk = false; btn(""); D.stuck = "ANY SECOND NOW"; cam("faces", true); D.ex = 0; crowdLevel(0, .1); m.p.anim = "arms"; player.pose = "freeze"; await wait(1.5); bubble(bull.root, "...One?", 1.5, 2.6); await wait(1.9); player.pose = null; bubble(m.o, "It's a block. It comes when it comes.", 2.7, 2.1); D.stuck = "ANY MINUTE NOW"; await wait(2.9); D.stuck = "GIVE OR TAKE"; if (D.jam) bubble(j.o, "I got a guy who can speed it up.", 1.7, 2.05); await wait(1.9); cam("wide", true); await wait(.75);
  D.stuck = ""; D.num = 0; await tween(.22, k => { D.y = lerp(PARK + .5, PARK, k); }); boom(false, true); player.pose = "cheer"; m.p.anim = j.p.anim = "cheer"; off(); await wait(3.6); cam("west", true); await wait(2.6); cam("faces", true); m.p.anim = "cheer"; if (D.jam) bubble(j.o, `HAPPY ${bad}!`, 2.4, 2.05); player.pose = "dance"; await wait(2.6);
  D.ex = .5; player.pose = null; m.p.anim = "talk"; m.o.rotation.y = PI - .5; await say(BB, "That was amazing. When's the next one?"); await say(MM, "Ten minutes. Give or take."); const got = 3125; earn(got); toast(`+${n0(got + yelled * 210)} sats. First coins of the new block.`, false, 3.6); await say(BB, "What if it takes an hour?"); await say(MM, "Then it's an hour. Nobody ever got fired for being a block.", true);
  // put the plaza back
  mood.tf = 1; await wait(.45); stage(false); hush(); D.mode = "clock"; D.hot = 0; D.y = PARK; draw(true); m.o.position.set(m.home.x, 0, m.home.z); m.o.rotation.y = m.home.ry; m.p.anim = m.home.anim; if (D.jam) { jspecs.head.removeFromParent(); jspecs.hand.removeFromParent(); j.o.position.copy(old); j.hold = false; jamieRest(60); if (jm === "scene") j.mode = "scene"; } player.ride = null; player.pose = null; player.pos.set(6.2, 0, -7.0); player.ry = PI + .6; const T = tall(); shot(...(T ? [8.6, 2.3, -1.6, 5.4, 2.6, -7.6, 50] : [9.2, 2.3, -2.4, 5.2, 2.0, -7.2, 50]), true); D.runs++; mood.tf = 0; await wait(.5); if (bought) wait(75).then(() => { if (specs) { specs.removeFromParent(); specs = null; if (!G.busy) toast("The glasses fell apart. Two weeks early.", false, 3); } });
}
