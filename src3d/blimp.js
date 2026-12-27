// The blimp. One slow lap over the city, a lit screen on each side, and a crew that has opinions.
import * as THREE from "three";
import { G, pick, lerp } from "./core.js";
import { F, fit, thing, haloTex } from "./kit.js";
import { see } from "./gfx.js";
import { facts } from "./chain.js";
import { RADAR, radarSign } from "./radar.js";
import { player } from "./play.js";
import { showOn } from "./river.js";
const S = Math.sin, C = Math.cos, PI = Math.PI, W = 1024, H = 320, SEC = 5.2;
let g, prop, cv, c, tex, blink = [], u = .30, msg = -1, nextT = 0, order = 0, up = 0;
const two = (a, b, bg = "#08080c", col = "#ffb03a") => () => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = col; fit(c, a, W / 2, H * .36, W * .92, H * .44, F.fat); c.fillStyle = "#fff"; fit(c, b, W / 2, H * .76, W * .92, H * .26, F.fat); };
const JOKES = [["LOOK UP, BLOCK HEIGHTS", "THEN STACK UP"], ["THIS BLIMP RUNS ON HOT AIR", "THANK YOU, JAMIE"], ["LOST? ZOOM OUT", "WE DID. NICE UP HERE"], ["IF YOU CAN READ THIS", "YOU'RE STILL EARLY"], ["HI GRANDMA CARMELA", "SAVE US A PLATE"], ["WE HAVE NO BRAKES", "WE HAVE NO PLANS"], ["21 MILLION", "WE COUNTED FROM UP HERE"], ["WHOEVER TOOK MY PARKING SPOT", "I CAN SEE YOU"], ["JAMIE OWES THIS BLIMP", "NINE THOUSAND DOLLARS"], ["GAS FEE: ACTUAL GAS", "HELIUM IS UP"]];
let fi = 0; const real = () => { const f = facts(); if (!f.length) return two("NEXT BLOCK IN 10 MINUTES", "GIVE OR TAKE")(); const q = f[fi++ % f.length]; two(q.t, q.s, "#07090c", q.up ? "#5aff8a" : "#ff6a5a")(); };
function next() { order++; const q = order % 4; if (q === 2 && RADAR.on) radarSign(c, W, H); else if (q === 0) real(); else { msg = (msg + 1) % JOKES.length; two(...JOKES[msg], ["#08080c", "#160a24", "#06121c"][msg % 3], ["#ffb03a", "#ff8ad8", "#7ae0ff"][msg % 3])(); }
  c.globalAlpha = .22; c.fillStyle = "#000"; for (let y = 0; y < H; y += 5) c.fillRect(0, y, W, 1.6); c.globalAlpha = 1; tex.needsUpdate = true; }
export function buildBlimp(scene) {
  g = new THREE.Group(); scene.add(g); msg = Math.floor(Math.random() * JOKES.length); order = Math.floor(Math.random() * 4);
  // the bag: a smooth cigar, twelve panels, a gold nose
  const L = 9.6, R = 2.55, N = 44, pts = []; for (let i = 0; i <= N; i++) { const x = i / N, r = R * Math.pow(Math.sin(PI * Math.pow(x, .82)), .62); pts.push(new THREE.Vector2(Math.max(.001, r), (x - .5) * 2 * L)); }
  const bag = new THREE.LatheGeometry(pts, 48); bag.rotateZ(PI / 2); const p = bag.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color("#e4e2ea"), b = new THREE.Color("#b9b6c6"), o = new THREE.Color("#f08a12"), k = new THREE.Color("#23222c");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / L, th = Math.atan2(p.getZ(i), p.getY(i)); let q = Math.abs(S(th * 6)) < .10 ? b : a; if (x < -.86) q = o; else if (x > .80) q = k; else if (Math.abs(S(th * 1 + PI / 2)) > .985) q = o; col.set([q.r, q.g, q.b], i * 3); }
  bag.setAttribute("color", new THREE.BufferAttribute(col, 3)); const m = see(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .12, emissive: "#4a4456", emissiveIntensity: .8, fog: false }), null, "bl"); const body = new THREE.Mesh(bag, m); g.add(body);
  // the screens hug the curve on both sides
  cv = document.createElement("canvas"); cv.width = W; cv.height = H; c = cv.getContext("2d"); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const sm = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.55, 1.55, 1.55), fog: false });
  const rad = (x) => R * Math.pow(Math.sin(PI * Math.pow(Math.min(1, Math.max(0, x / (2 * L) + .5)), .82)), .62);
  for (const s of [-1, 1]) { const X = 5.6, pg = new THREE.PlaneGeometry(1, 1, 26, 10), q = pg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) * 2 * X, v = q.getY(i) * 1.30, r = rad(-x * s) + .06; q.setXYZ(i, x * s, S(v - .04) * r, C(v - .04) * r * s); } pg.computeVertexNormals(); g.add(new THREE.Mesh(pg, sm)); }
  // fins, gondola with lit windows, two engines
  g.add(thing(b_ => {
    for (const [ry, rx] of [[0, 0], [0, PI / 2], [0, PI], [0, -PI / 2]]) { const sh = new THREE.Shape(); sh.moveTo(6.0, 1.5); sh.lineTo(9.7, .6); sh.lineTo(9.9, 3.5); sh.lineTo(8.2, 3.7); sh.closePath(); const e = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); e.translate(0, 0, -.06); e.rotateX(rx + PI / 4); b_.shape("paint", e, "#f08a12", 0, 0, 0, { glow: .16 }); }
    b_.soft("paint", 3.6, .95, 1.25, .28, "#ece9f2", -1.0, -2.95, 0, { glow: .14 }).soft("paint", 3.7, .16, 1.32, .07, "#f08a12", -1.0, -3.30, 0, { glow: .2 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b_.box("paint", .46, .34, .02, "#ffd98a", -2.25 + i * .62, -2.86, s * .636, { glow: 2.4 }); b_.box("paint", .02, .40, .86, "#ffe2a0", -2.82, -2.88, 0, { glow: 2.0 });
    for (const s of [-1, 1]) { b_.cyl("metal", .05, .05, 1.0, "#8a8e98", .4, -2.9, s * 1.0, { rx: PI / 2 }).cyl("paint", .20, .26, .9, "#d8d5e0", .4, -2.9, s * 1.45, { rz: PI / 2, n: 18, glow: .1 }); } b_.tube("metal", [[-9.4, 0, 0], [-10.6, -1.6, .2], [-10.8, -3.4, .1]], .03, "#c8c4d0", 14, 5);
  }, "blimp"));
  prop = [-1, 1].map(s => { const q = new THREE.Mesh(new THREE.CircleGeometry(.62, 24), new THREE.MeshBasicMaterial({ color: "#c8c4d8", transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, fog: false })); q.position.set(.92, -2.9, s * 1.45); q.rotation.y = PI / 2; g.add(q); return q; });
  for (const [x, y, z, cl] of [[0, 2.7, 0, "#ff3020"], [9.6, 0, 0, "#ff3020"], [-2.9, -3.5, 0, "#ffffff"]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: cl, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(1.8); g.add(s); blink.push(s); }
  g.traverse(q => { q.castShadow = false; q.receiveShadow = false; }); next(); stepBlimp(.001, 0);
}
// it goes around the whole neighborhood, always nose first, and low enough to read
export const BLIMP = { x: 0, y: 0, z: 0 };
export function stepBlimp(dt, t) {
  if (!g) return; const low = Math.abs(player.pos.y) > 45; g.visible = !low; if (low) return; u = (u + dt / 150) % 1; const at = (q) => { const a = q * 2 * PI; return [3 + C(a) * 58, 30.5 + S(a * 2) * 1.6 + Math.max(0, S(a)) * 9, 2 + S(a) * 46]; }; const p = at(u), n = at(u + .004);
  up += ((showOn() ? 1 : 0) - up) * Math.min(1, dt * .9); /* it climbs out of the way of the fireworks */ g.position.set(p[0], p[1] + S(t * .5) * .35 + up * 30, p[2]); g.rotation.set(0, Math.atan2(n[2] - p[2], -(n[0] - p[0])), S(t * .37) * .025); BLIMP.x = p[0]; BLIMP.y = g.position.y; BLIMP.z = p[2];
  if (t > nextT) { nextT = t + SEC; next(); } const on = (t % 1.5) < .16; blink.forEach((s, i) => { s.material.opacity = i === 2 ? .55 : on ? 1 : .12; }); prop.forEach((q, i) => { q.material.opacity = .13 + S(t * 31 + i) * .05; });
}
