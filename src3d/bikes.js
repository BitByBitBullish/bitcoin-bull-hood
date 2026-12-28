// The machines the Reward Riders ride: a sport quad, a dirt bike and a street bike. Our own shapes and our own colors, and no brand on any of them.
// Forward is +x. Everything hangs on "tilt", which turns around the rear axle, so a wheelie is one number.
import * as THREE from "three";
import { F, fit, slot, sheets, thing, haloTex } from "./kit.js";
import { see } from "./gfx.js";
import { blob } from "./blob.js";
import { personGeo, BIND } from "./people.js";
const PI = Math.PI, S = Math.sin, C = Math.cos, K = "#131418", ST = "#c9ced6", DK = "#2b2e35";
let paintM = null; const skin = () => paintM || (paintM = see(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .26, metalness: .04, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.2 }), null, "cp"));
export const RR = (bg = null, fg = "#fff", sub = "") => (c, W, H) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.fillStyle = fg; fit(c, "RR", W / 2, H * (sub ? .40 : .55), W * .92, H * (sub ? .74 : .98), F.fat); if (sub) fit(c, sub, W / 2, H * .87, W * .94, H * .22, F.fat); };
// a printed face bent around a round thing
export function bent(b, w, h, px, draw, r, x, y, z, o = {}) { const g = new THREE.PlaneGeometry(w, h, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r; p.setX(i, S(a) * r); p.setZ(i, C(a) * r - r); } g.computeVertexNormals(); const s = slot(w * px, h * px, draw); return b.add("sign" + sheets.indexOf(s.sheet), g, b.mat4(x, y, z, 1, 1, 1, o), "#ffffff", o.glow ?? .3, (a, q, c, d, e, f, u, v) => [s.u0 + (s.u1 - s.u0) * u, s.v0 + (s.v1 - s.v0) * v]); }
// ---------- wheels, the axle runs along z ----------
const lathe = (pts, n = 26) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
function fatTire(b, r, w, z, rim) { // quad: soft fat tire, big paddles
  b.shape("paint", lathe([[r * .56, -w * .40], [r * .74, -w * .50], [r * .90, -w * .46], [r * .955, -w * .28], [r * .965, 0], [r * .955, w * .28], [r * .90, w * .46], [r * .74, w * .50], [r * .56, w * .40]]), "#101114", 0, 0, z, { rx: PI / 2 });
  for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI, h = PI / 22; b.box("paint", .026, .036, w * .24, "#1a1b1f", C(a) * r * .968, S(a) * r * .968, z, { rz: a }); for (const s of [-1, 1]) b.box("paint", .026, .034, w * .20, "#17181c", C(a + h) * r * .966, S(a + h) * r * .966, z + s * w * .22, { rz: a + h }).box("paint", .034, .036, w * .13, "#17181c", C(a) * r * .925, S(a) * r * .925, z + s * w * .42, { rz: a }); }
  for (const s of [-1, 1]) b.shape("chrome", new THREE.TorusGeometry(r * .565, r * .030, 7, 30), rim, 0, 0, z + s * w * .37);
  b.shape("chrome", lathe([[r * .57, -w * .38], [r * .53, -w * .16], [r * .50, w * .10], [r * .53, w * .16], [r * .57, w * .38]]), rim, 0, 0, z, { rx: PI / 2 }).cyl("chrome", r * .50, r * .50, .012, rim, 0, 0, z, { rx: PI / 2, n: 24 }).cyl("chrome", r * .16, r * .18, w * .46, ST, 0, 0, z, { rx: PI / 2, n: 12 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; for (const s of [-1, 1]) b.cyl("paint", r * .085, r * .085, .016, "#0c0d10", C(a) * r * .33, S(a) * r * .33, z + s * .002, { rx: PI / 2, n: 10 }); }
}
function wireWheel(b, r, w, rim, knob) { // dirt bike
  b.shape("paint", new THREE.TorusGeometry(r - w * .46, w * .47, 10, 34), "#101114", 0, 0, 0); if (knob) for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; b.box("paint", .024, .030, w * (i % 2 ? .92 : .46), "#17181c", C(a) * (r - .006), S(a) * (r - .006), 0, { rz: a }); }
  b.shape("chrome", new THREE.TorusGeometry(r - w * .96, .013, 8, 34), rim, 0, 0, 0).cyl("chrome", .040, .040, .10, ST, 0, 0, 0, { rx: PI / 2, n: 12 }).cyl("metal", .105, .105, .006, "#9aa0aa", 0, 0, .058, { rx: PI / 2, n: 22 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, q = r - w * .96; b.cyl("chrome", .0028, .0028, q, ST, C(a) * q / 2, S(a) * q / 2, (i % 2 ? 1 : -1) * .018, { rz: a - PI / 2, n: 4 }); }
}
function castWheel(b, r, w, rim) { // street bike
  b.shape("paint", lathe([[r * .68, -w * .42], [r * .84, -w * .50], [r * .95, -w * .36], [r, 0], [r * .95, w * .36], [r * .84, w * .50], [r * .68, w * .42]], 34), "#0e0f12", 0, 0, 0, { rx: PI / 2 }).shape("gloss", lathe([[r * .69, -w * .36], [r * .64, -w * .30], [r * .62, 0], [r * .64, w * .30], [r * .69, w * .36]], 34), rim, 0, 0, 0, { rx: PI / 2 }).cyl("gloss", .045, .045, w * .8, rim, 0, 0, 0, { rx: PI / 2, n: 14 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = i / 5 * 2 * PI + s * .13; b.box("gloss", r * .60, .020, .022, rim, C(a) * r * .36, S(a) * r * .36, 0, { rz: a }); } for (const s of [-1, 1]) b.shape("metal", new THREE.TorusGeometry(r * .36, .020, 4, 26), "#aab0ba", 0, 0, s * w * .52, {});
}
const wheel = (fn) => thing(fn, "wheel");
const spring = (b, a, z, col, r = .034) => { const d = new THREE.Vector3(z[0] - a[0], z[1] - a[1], z[2] - a[2]), L = d.length(); b.tube("metal", [a, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (a[2] + z[2]) / 2], z], .014, ST, 2, 6); const e = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(e, d.clone().normalize()), pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40, w = k * 5.5 * 2 * PI, v = new THREE.Vector3(C(w) * r, (.12 + k * .70) * L, S(w) * r).applyQuaternion(q); pts.push([a[0] + v.x, a[1] + v.y, a[2] + v.z]); } b.tube("gloss", pts, .0075, col, 60, 5); };
const bars = (b, x, y, w, pad, rise = .06) => { b.tube("chrome", [[x - .09, y + .005, -w], [x - .03, y + .01, -w * .62], [x, y - rise, -.09], [x, y - rise, .09], [x - .03, y + .01, w * .62], [x - .09, y + .005, w]], .0125, ST, 26, 8); for (const s of [-1, 1]) b.tube("paint", [[x - .095, y + .005, s * (w + .02)], [x - .060, y + .008, s * (w - .055)], [x - .045, y + .009, s * (w - .115)]], .0205, K, 6, 8).tube("metal", [[x - .045, y + .012, s * (w - .12)], [x + .005, y + .012, s * (w - .09)], [x - .012, y + .008, s * (w - .005)]], .006, ST, 6, 5).box("paint", .035, .035, .045, K, x - .035, y + .008, s * (w - .15)); if (pad) b.cyl("gloss", .027, .027, w * .82, pad, x - .012, y + .030, 0, { rx: PI / 2, n: 12 }); };
// thin bent plastic, like a fender: a line seen from the side, pulled out sideways from z0 to z1
function sheet(pts, z0, z1, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, "centripetal"), N = 34, A = [0, .03, .10, .18, .26, .34, .42, .50, .58, .66, .74, .82, .90, .96, 1], L = A.length * 2, th = o.th || .016, pos = [], ix = [], P = new THREE.Vector3(), T = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const u = i / N; cv.getPointAt(u, P); cv.getTangentAt(u, T); const nx = -T.y, ny = T.x, a = z0(u), b = z1(u); for (let k = 0; k < L; k++) { const top = k < A.length, v = top ? A[k] : A[L - 1 - k], d = (top ? 0 : -th) - (o.drop || .03) * Math.pow(v, 3); pos.push(P.x + nx * d, P.y + ny * d, (a + (b - a) * v)); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < L; k++) { const q = i * L + k, r = i * L + (k + 1) % L; ix.push(q, r, q + L, r, r + L, q + L); }
  for (const i of [0, N]) for (let k = 0; k < A.length - 1; k++) { const q = i * L + k, r = q + 1, t = i * L + L - 1 - k, w = t - 1; i ? ix.push(q, r, t, r, w, t) : ix.push(q, t, r, r, t, w); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// a flat panel with real edges and real holes in it. h is a corner's roundness. M puts it in place
function panel(pts, holes, d, bev, M, h = .02) {
  const round = (l, r) => { const s = new THREE.Path(), n = l.length; for (let i = 0; i < n; i++) { const p = l[i], a = l[(i + n - 1) % n], b = l[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la * .45, lb * .45), A = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], B = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q]; i ? s.lineTo(...A) : s.moveTo(...A); s.quadraticCurveTo(p[0], p[1], ...B); } s.closePath(); return s; };
  const s = new THREE.Shape(round(pts, h).getPoints(5)); for (const q of holes) s.holes.push(round(q, h * .8)); const g = new THREE.ExtrudeGeometry(s, { depth: d - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, bev); if (M) g.applyMatrix4(M); return own(g);
}
const own = (g) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
// a closed shell pulled through boxes with soft corners: [x, y, half width, half height]
export function shell(st, e = 4.5, n = 28) {
  const pos = [], ix = [], L = st.length; for (const [x, y, w, h] of st) for (let k = 0; k < n; k++) { const a = k / n * 2 * PI + PI / n, c = C(a), s = S(a); pos.push(x, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * h, Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * w); }
  for (let i = 0; i < L - 1; i++) for (let k = 0; k < n; k++) { const q = i * n + k, r = i * n + (k + 1) % n; ix.push(q, r, q + n, r, r + n, q + n); } const m = [0, L - 1].map(i => { const [x, y] = st[i]; pos.push(x, y, 0); return pos.length / 3 - 1; }); for (let k = 0; k < n; k++) { const r = (k + 1) % n; ix.push(m[0], r, k, m[1], (L - 1) * n + k, (L - 1) * n + r); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function join(l) { const P = [], N = [], I = []; let o = 0; for (const [g, s] of l) { const p = g.attributes.position, n = g.attributes.normal, ix = g.index; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i) * s); N.push(n.getX(i), n.getY(i), n.getZ(i) * s); } for (let i = 0; i < ix.count; i += 3) s > 0 ? I.push(o + ix.getX(i), o + ix.getX(i + 1), o + ix.getX(i + 2)) : I.push(o + ix.getX(i), o + ix.getX(i + 2), o + ix.getX(i + 1)); o += p.count; } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
function repaint(g, f) { const o = g.clone(), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), Math.abs(p.getZ(i))); c.set([q.r, q.g, q.b], i * 3); } o.setAttribute("color", new THREE.BufferAttribute(c, 3)); return o; }
const two = (l) => l.flatMap(s => s.z2 ? [{ ...s }, { ...s, p: s.p && [s.p[0], s.p[1], -s.p[2]], a: s.a && [s.a[0], s.a[1], -s.a[2]], z: s.z && [s.z[0], s.z[1], -s.z[2]], turn: s.turn && [-s.turn[0], -s.turn[1], s.turn[2]] }] : [s]);
// ---------- the quad ----------
const Q = { f: [.64, .262], r: [-.60, .262], seat: [-.20, .800], bar: [.255, 1.020, .345], peg: [.10, .350, .335] };
// the face leans back. sideways, up along the lean, and out of it
const LEAN = .36, UP = new THREE.Vector3(-S(LEAN), C(LEAN), 0), OUT = new THREE.Vector3(C(LEAN), S(LEAN), 0), FACE = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), UP, OUT).setPosition(.535, .665, 0), LAMP = [.770, .800, .228], BAR = new THREE.BoxGeometry(.030, .005, .122);
const at = (z, v, o) => [.535 + UP.x * v + OUT.x * o, .665 + UP.y * v + OUT.y * o, z], TOP = (x, y, z, a) => new THREE.Matrix4().makeBasis(new THREE.Vector3(C(a), -S(a), 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(S(a), C(a), 0)).setPosition(x, y, z);
const quadParts = () => ({
  body: join([[shell([[.470, .800, .098, .100], [.400, .832, .122, .094], [.250, .836, .128, .084], [.080, .816, .108, .072], [-.100, .790, .080, .050]], 3), 1], // the tank
    [shell([[.600, .690, .152, .052], [.700, .668, .152, .054], [.860, .604, .136, .050], [.940, .566, .124, .050], [.968, .546, .112, .036]], 6), 1], // the short nose
    [panel([[-.152, 0], [.152, 0], [.116, .300], [-.116, .300]], [[[.018, .034], [.120, .034], [.092, .272], [.018, .272]], [[-.018, .034], [-.120, .034], [-.092, .272], [-.018, .272]]], .150, .010, FACE, .022), 1], // the tall face with the two windows
    ...[-1, 1].map(s => [panel([[.012, 0], [.046, 0], [.040, .046], [.018, .046]], [], .085, .006, FACE.clone().multiply(new THREE.Matrix4().makeTranslation(s > 0 ? 0 : -.058, .292, .035)), .008), 1]), // and the two little horns every Bitcoin B has on top
    ...[1, -1].flatMap(s => [
    [panel([[.600, .655], [.500, .790], [.280, .792], [.040, .760], [-.130, .750], [-.165, .690], [.020, .660], [.210, .612], [.380, .560]], [], .022, .006, new THREE.Matrix4().makeTranslation(0, 0, .128), .03), s],
    [sheet([[.262, .455], [.286, .610], [.350, .706], [.460, .748], [.610, .762], [.770, .752], [.885, .722]], u => .125 + .175 * Math.pow(Math.max(0, u - .66) / .34, 1.4), u => .572 - .085 * Math.pow(Math.max(0, u - .80) / .20, 2), { drop: .034, th: .018 }), s],
    [sheet([[-.150, .470], [-.185, .620], [-.290, .735], [-.450, .795], [-.660, .810], [-.860, .830], [-1.040, .885]], u => .06, u => .585 - .17 * Math.pow(Math.max(0, u - .55) / .45, 2) - .04 * Math.pow(Math.max(0, .3 - u) / .3, 2), { drop: .050 }), s]])]),
  frame: thing(b => {
    for (const s of [-1, 1]) { // steel tubes
      b.tube("metal", [[.60, .60, s * .10], [.56, .40, s * .13], [.44, .275, s * .15], [0, .255, s * .15], [-.28, .285, s * .14], [-.36, .55, s * .12], [-.70, .705, s * .11]], .0165, DK, 26, 7).tube("metal", [[.56, .72, s * .05], [.20, .70, s * .10], [-.30, .70, s * .12], [-.78, .745, s * .11]], .0155, DK, 18, 7);
      for (const y of [.285, .43]) b.tube("metal", [[.48, y + .02, s * .13], [.58, y - .01, s * .26], [.63, y - .02, s * .345]], .0125, ST, 6, 6).tube("metal", [[.70, y + .02, s * .13], [.68, y - .01, s * .26], [.64, y - .02, s * .345]], .0125, ST, 6, 6); b.cyl("metal", .034, .034, .19, DK, .635, .33, s * .345).tube("metal", [[.60, .40, s * .08], [.60, .36, s * .33]], .009, ST, 2, 5); spring(b, [.590, .700, s * .165], [.640, .345, s * .300], "#ffd23a", .046);
      b.tube("chrome", [[.36, .285, s * .17], [.34, .30, s * .40], [.20, .30, s * .47], [-.12, .30, s * .47], [-.27, .315, s * .40], [-.27, .30, s * .17]], .0155, ST, 28, 8).box("metal", .38, .008, .20, "#3a3e46", .02, .285, s * .33).box("metal", .11, .022, .15, ST, .10, .312, s * .335); for (let i = 0; i < 5; i++) b.box("metal", .010, .016, .15, K, .058 + i * .021, .325, s * .335);
      // two pipes: skinny, fat belly, skinny again, and the can by the back fender
      b.tube("chrome", [[.30, .44, s * .06], [.42, .40, s * .11], [.40, .33, s * .19]], .020, ST, 12, 9).tube("chrome", [[.40, .34, s * .185], [.30, .345, s * .235], [.20, .37, s * .245]], .036, ST, 8, 10).tube("chrome", [[.24, .36, s * .245], [.06, .41, s * .238], [-.10, .46, s * .228]], .056, ST, 10, 12).tube("chrome", [[-.06, .45, s * .23], [-.22, .515, s * .232], [-.34, .565, s * .245]], .038, ST, 8, 10).tube("chrome", [[-.30, .55, s * .24], [-.46, .625, s * .262], [-.54, .652, s * .27]], .019, ST, 8, 8).tube("metal", [[-.50, .640, s * .268], [-.92, .735, s * .285]], .042, "#d9dde4", 2, 14).tube("paint", [[-.915, .734, s * .285], [-.935, .738, s * .285]], .030, "#0a0a0c", 2, 10);
      b.tube("chrome", [[-.70, .74, s * .10], [-.96, .80, s * .12], [-1.015, .815, 0]], .013, ST, 12, 7).box("paint", .022, .045, .085, "#c81810", -.985, .775, s * .055, { glow: 1.9 });
      // the big round lights with the cage on them, one on each side of the nose
      const [lx, ly, lz] = [LAMP[0], LAMP[1], s * LAMP[2]], R = { rz: -PI / 2, n: 26 }; b.cyl("paint", .076, .048, .070, K, lx - .035, ly, lz, R).cyl("paint", .048, .020, .030, K, lx - .085, ly, lz, R).cyl("gloss", .064, .064, .008, "#fff3d6", lx + .002, ly, lz, { ...R, glow: 1.5 }).shape("paint", new THREE.TorusGeometry(.070, .010, 8, 28), K, lx + .006, ly, lz, { ry: PI / 2 });
      for (const o of [-.036, 0, .036]) { const q = Math.sqrt(.068 * .068 - o * o); b.box("paint", .006, .0052, q * 2, "#0a0a0c", lx + .014, ly + o, lz).box("paint", .006, q * 2, .0052, "#0a0a0c", lx + .014, ly, lz + o); } b.tube("metal", [[lx - .06, ly - .02, lz], [lx - .09, ly - .06, s * .18], [.640, .690, s * .130]], .012, DK, 6, 6);
      // behind the two windows: the radiator. and the two scoops on the nose
      for (let i = 0; i < 9; i++) b.shape("metal", BAR, "#4a4f59", ...at(s * .068, .050 + i * .026, .098), { rz: LEAN - .5 }); b.shape("paint", new THREE.BoxGeometry(.012, .262, .120), "#07080a", ...at(s * .066, .152, .070), { rz: LEAN });
      b.shape("paint", panel([[-.046, -.046], [.040, -.040], [.040, .040], [-.046, .046]], [], .010, .003, TOP(.768, .6905, s * .068, .385), .014), "#08090b", 0, 0, 0);
      b.face(.170, .062, 700, (c, W, H) => { c.fillStyle = "#101216"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; fit(c, "REWARD RIDERS", W / 2, H * .55, W * .90, H * .70, F.fat); }, .190, .706, s * .1515, { ry: s > 0 ? 0 : PI, rz: s * .12, glow: .4 });
    }
    // the front bumper: one fat bar with rubber ends, and the legs that run down under it
    b.tube("chrome", [[1.005, .490, -.165], [1.012, .490, 0], [1.005, .490, .165]], .030, "#dfe3ea", 6, 14); for (const s of [-1, 1]) { b.tube("paint", [[1.005, .490, s * .155], [.985, .490, s * .225]], .034, "#0d0e10", 3, 12).tube("chrome", [[1.000, .480, s * .120], [.955, .360, s * .092], [.860, .285, s * .078], [.600, .262, s * .075]], .0145, ST, 14, 8).tube("chrome", [[1.000, .492, s * .125], [.840, .480, s * .115], [.640, .430, s * .105]], .0125, ST, 8, 7); }
    b.tube("chrome", [[.950, .355, -.092], [.950, .355, .092]], .011, ST, 2, 7).box("chrome", .190, .008, .150, ST, .870, .300, 0, { rz: .62 });
    // the motor: two jugs with fins
    b.soft("metal", .40, .20, .25, .04, "#777d88", .10, .345, 0).cyl("metal", .098, .098, .28, "#8a909b", .00, .345, 0, { rx: PI / 2, n: 20 }).cyl("metal", .070, .070, .29, "#9aa0aa", .19, .335, 0, { rx: PI / 2, n: 18 }); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.box("metal", .135, .011, .112, "#6a707a", .235 + i * .010, .455 + i * .025, s * .063, { rz: -.35 }); b.cyl("metal", .042, .046, .045, "#a8aeb8", .30, .612, s * .063, { rz: -.35, n: 12 }).cyl("paint", .010, .010, .04, "#e8e4da", .312, .645, s * .063, { rz: -.35, n: 6 }).soft("paint", .085, .09, .08, .02, K, .02, .535, s * .055); }
    b.box("metal", .46, .055, .075, ST, -.38, .285, 0, { rz: .02 }).cyl("metal", .030, .030, .74, "#9aa0aa", Q.r[0], Q.r[1], 0, { rx: PI / 2, n: 12 }).cyl("metal", .085, .085, .012, ST, Q.r[0], Q.r[1], .10, { rx: PI / 2, n: 22 }); spring(b, [-.20, .66, 0], [-.36, .33, 0], "#e0342a", .045);
    b.soft("gloss", .74, .085, .235, .038, "#17181c", -.345, .838, 0, { rz: .03 }).soft("gloss", .22, .075, .19, .035, "#17181c", .070, .862, 0, { rz: -.16 }).cyl("chrome", .030, .030, .022, ST, .215, .902, 0, { n: 14 });
    b.tube("metal", [[.46, .62, 0], [.36, .84, 0], [.315, .955, 0]], .017, DK, 6, 8); bars(b, .345, 1.030, .400, "#f7931a"); b.soft("paint", .06, .05, .10, .012, K, .325, .990, 0);
  }, "quad"),
  F: wheel(b => { for (const s of [-1, 1]) fatTire(b, .262, .185, s * .425, "#e8ebf0"); }), R: wheel(b => { for (const s of [-1, 1]) fatTire(b, .262, .265, s * .435, "#e8ebf0"); })
});
// ---------- the dirt bike ----------
const D = { f: [.735, .345], r: [-.665, .325], seat: [-.20, .925], bar: [.300, 1.120, .345], peg: [-.06, .365, .165] };
const dirtParts = () => ({
  body: blob(two([{ p: [.17, .840, 0], r: [.190, .098, .088], c: "#fff" }, { p: [.315, .775, .100], r: [.160, .125, .026], c: "#fff", z2: 1, turn: [0, -.22, -.35] }, { p: [.700, .795, 0], r: [.285, .022, .068], c: "#fff", turn: [0, 0, -.10] }, { p: [.93, .755, 0], r: [.070, .018, .052], c: "#fff", turn: [0, 0, -.5] }, { a: [-.42, .845, 0], z: [-.93, 1.000, 0], ra: .052, rz: .030, c: "#fff" }, { p: [-.80, .958, 0], r: [.210, .022, .078], c: "#fff", turn: [0, 0, -.30] }, { p: [-.44, .750, .085], r: [.150, .100, .020], c: "#fff", z2: 1, turn: [0, .1, -.25] }, { p: [.515, .965, 0], r: [.030, .105, .092], c: "#fff", turn: [0, 0, .32] }]), { cell: .0165, k: .035 }),
  frame: thing(b => {
    for (const s of [-1, 1]) { b.tube("chrome", [[.735, .345, s * .085], [.575, .74, s * .085]], .021, ST, 2, 10).tube("gloss", [[.600, .68, s * .085], [.455, 1.045, s * .085]], .028, "#d8a21a", 2, 10).tube("metal", [[.44, .92, s * .02], [.28, .60, s * .07], [.16, .30, s * .09], [-.12, .27, s * .10], [-.17, .52, s * .10], [-.05, .80, s * .07], [.40, .90, s * .03]], .017, "#8d939d", 30, 7).tube("metal", [[-.05, .80, s * .06], [-.55, .865, s * .05]], .012, "#8d939d", 3, 6).tube("metal", [[-.14, .40, s * .09], [-.42, .36, s * .085], [-.665, .325, s * .085]], .022, ST, 6, 7).box("metal", .075, .018, .085, ST, -.06, .345, s * .165); }
    b.soft("metal", .30, .24, .17, .04, "#777d88", .03, .40, 0).cyl("metal", .092, .092, .20, "#9aa0aa", -.02, .39, 0, { rx: PI / 2, n: 20 }); for (let i = 0; i < 6; i++) b.box("metal", .135, .011, .125, "#6a707a", .115 + i * .012, .53 + i * .026, 0, { rz: -.35 });
    b.tube("chrome", [[.20, .60, -.02], [.36, .55, -.07], [.33, .36, -.11], [.12, .30, -.125]], .024, ST, 18, 9).tube("chrome", [[.33, .40, -.115], [.20, .31, -.135], [-.02, .36, -.135]], .044, ST, 10, 11).tube("chrome", [[-.02, .36, -.135], [-.22, .56, -.115], [-.36, .66, -.105]], .019, ST, 10, 8).tube("metal", [[-.33, .65, -.115], [-.70, .775, -.115]], .038, "#d9dde4", 2, 12); spring(b, [-.10, .72, 0], [-.22, .40, 0], "#f7931a", .040);
    b.soft("gloss", .66, .070, .145, .032, "#17181c", -.225, .910, 0, { rz: .02 }).tube("metal", [[-.02, .385, .10], [-.36, .40, .10], [-.665, .400, .085]], .006, ST, 8, 5).tube("metal", [[-.02, .325, .10], [-.36, .275, .10], [-.665, .250, .085]], .006, ST, 8, 5).cyl("metal", .078, .078, .008, "#c8ccd4", -.665, .325, .085, { rx: PI / 2, n: 24 });
    b.box("metal", .06, .022, .23, ST, .575, .80, 0, { rz: -.35 }).box("metal", .06, .022, .23, ST, .468, 1.040, 0, { rz: -.35 }); bars(b, .400, 1.130, .400, "#f7931a", .05);
  }, "dirt"),
  F: wheel(b => wireWheel(b, .345, .098, "#f0c23a", 1)), R: wheel(b => wireWheel(b, .325, .125, "#f0c23a", 1))
});
// ---------- the street bike ----------
const M = { f: [.735, .305], r: [-.690, .312], seat: [-.285, .815], bar: [.330, .915, .235], peg: [-.300, .400, .190] };
const roadParts = () => ({
  body: blob(two([{ p: [.500, .815, 0], r: [.190, .130, .112], c: "#fff", turn: [0, 0, -.35] }, { p: [.330, .640, .108], r: [.235, .185, .036], c: "#fff", z2: 1, turn: [0, .16, -.35] }, { p: [.100, .375, 0], r: [.330, .105, .120], c: "#fff" }, { p: [.045, .840, 0], r: [.225, .108, .130], c: "#fff" }, { p: [-.640, .850, 0], r: [.265, .048, .086], c: "#fff", turn: [0, 0, -.30] }, { p: [-.90, .935, 0], r: [.070, .024, .055], c: "#fff" }, { p: [.735, .600, 0], r: [.205, .028, .072], c: "#fff" }, { p: [.215, .60, .118], r: [.075, .050, .05], c: "#fff", z2: 1, cut: 1 }]), { cell: .017, k: .05 }),
  frame: thing(b => {
    for (const s of [-1, 1]) { b.tube("chrome", [[.735, .305, s * .095], [.625, .57, s * .095]], .022, ST, 2, 10).tube("gloss", [[.640, .53, s * .095], [.485, .86, s * .095]], .029, "#d8a21a", 2, 10).tube("metal", [[.44, .76, s * .10], [.15, .62, s * .15], [-.18, .48, s * .13]], .034, "#30333b", 10, 8).tube("metal", [[-.18, .44, s * .115], [-.44, .37, s * .115], [-.690, .312, s * .115]], .029, "#30333b", 8, 8).box("metal", .085, .016, .075, ST, -.300, .385, s * .19).tube("metal", [[-.24, .46, s * .13], [-.300, .39, s * .165]], .011, ST, 2, 5).tube("paint", [[.44, .90, s * .10], [.45, .965, s * .20]], .008, K, 3, 5).soft("gloss", .035, .055, .105, .014, K, .45, .985, s * .235); }
    b.soft("metal", .40, .30, .23, .05, "#4a4e57", .05, .50, 0).tube("chrome", [[.28, .46, -.06], [.22, .30, -.09], [-.12, .27, -.10], [-.34, .33, -.15]], .025, ST, 16, 9).tube("metal", [[-.33, .325, -.155], [-.68, .52, -.185]], .056, "#c8ccd4", 2, 16).tube("paint", [[-.675, .517, -.185], [-.695, .528, -.185]], .036, "#08080a", 2, 12);
    b.soft("gloss", .36, .058, .190, .026, "#17181c", -.285, .815, 0).soft("gloss", .22, .046, .135, .020, "#17181c", -.590, .905, 0, { rz: -.24 }).box("paint", .012, .022, .10, "#c81810", -.965, .925, 0, { glow: 2.0 }).shape("gloss", new THREE.SphereGeometry(.150, 18, 10, 0, 2 * PI, 0, PI * .5), "#0b0f16", .460, .895, 0, { rz: -.62, s: .92 });
    for (const s of [-1, 1]) b.sph("gloss", .042, "#fff6dc", .655, .795, s * .058, { sx: .5, sy: .55, sz: 1.1, glow: 3.2 }).tube("metal", [[.415, .885, s * .09], [.360, .900, s * .16], [.330, .905, s * .19]], .012, ST, 4, 6).tube("paint", [[.335, .905, s * .185], [.305, .912, s * .275]], .020, K, 3, 8);
    b.tube("metal", [[-.02, .385, .125], [-.36, .37, .125], [-.690, .380, .10]], .006, ST, 8, 5).cyl("metal", .080, .080, .008, "#c8ccd4", -.690, .312, .10, { rx: PI / 2, n: 24 });
  }, "road"),
  F: wheel(b => castWheel(b, .305, .125, "#1a1c22")), R: wheel(b => castWheel(b, .312, .185, "#1a1c22"))
});
const DEF = { quad: [Q, quadParts, 1.20], dirt: [D, dirtParts, 1.08], road: [M, roadParts, 1.14] }, made = {}; const parts = (k) => made[k] || (made[k] = DEF[k][1]());
// how each one gets its colors. l is a light color, d a strong one, k a dark one. e() keeps the edge between two colors soft
const e = (d, w = .012) => Math.min(1, Math.max(0, .5 + d / w)), X1 = new THREE.Color(), mixTo = (c, k) => { if (k > 0) X1.lerp(c, k); return X1; };
const LOOKS = {
  quad: (l, d, k) => (x, y, z) => { X1.copy(d); // one strong color all over and a stripe on the tank
    if (x < .47 && y > .80 && z < .14) { mixTo(l, e(.030 - z)); mixTo(k, e(.008 - Math.abs(z - .044))); } return X1; },
  dirt: (l, d, k) => (x, y, z) => { X1.copy(d); if (x > .46 && y > .85) return mixTo(l, 1); if (x > .08 && x < .5) mixTo(k, e(z - .055) * e(.985 - (x * .7 + y))); if (x < -.28 && y < .87) mixTo(l, e(z - .055)); return X1; },
  road: (l, d, k) => (x, y, z) => { const q = x * .75 - y; X1.copy(d); mixTo(l, e(.040 - Math.abs(q + .335))); mixTo(k, e(.012 - Math.abs(q + .262))); if (y > .78) mixTo(l, e(.030 - z) * e(.42 - x, .05)); mixTo(k, e(.405 - y)); return X1; }
};
let lit = null;
export function machine(kind, l, d, k, o = {}) {
  const [P, , k0] = DEF[kind], m = parts(kind), s = k0 * (o.s || 1), g = new THREE.Group(), tilt = new THREE.Group(), inn = new THREE.Group(); tilt.position.set(P.r[0] * s, P.r[1] * s, 0); inn.position.set(-P.r[0] * s, -P.r[1] * s, 0); inn.scale.setScalar(s); tilt.add(inn); g.add(tilt);
  const body = new THREE.Mesh(repaint(m.body, LOOKS[kind](...[l, d, k].map(q => new THREE.Color(q)))), skin()); body.castShadow = true; body.receiveShadow = true; const FW = m.F.clone(), RW = m.R.clone(); FW.position.set(P.f[0], P.f[1], 0); RW.position.set(P.r[0], P.r[1], 0); inn.add(m.frame.clone(), body, FW, RW);
  g.add(thing(b => b.shadow(0, 0, 2.5 * s, kind === "quad" ? 1.8 * s : 1.0 * s, .014))); if (!lit) lit = new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(.8, .75, .62), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); for (const z of kind === "quad" ? [-LAMP[2], LAMP[2]] : [0]) { const h = new THREE.Sprite(lit); z ? h.position.set(LAMP[0] + .04, LAMP[1], z) : h.position.set(P.f[0] + .20, .77, 0); h.scale.setScalar(z ? .34 : .62); inn.add(h); }
  return { kind, g, tilt, inn, s, P, a: 0, spin: 0, roll(dist) { this.spin -= dist / (P.f[1] * s); FW.rotation.z = this.spin * (this.a > .06 ? .0 : 1) + (this.fs || 0); RW.rotation.z = this.spin; if (this.a > .06) this.fs = FW.rotation.z; }, up(a) { this.a = a; tilt.rotation.z = a; } };
}
// a rider's body for this machine: hips on the seat, hands on the bars, feet on the pegs. stand 0 to 1 lifts him off the seat
export function rideOn(m, p, o = {}) {
  p.root.position.set(-m.P.r[0] * m.s, -m.P.r[1] * m.s, 0); p.root.rotation.set(0, PI / 2, 0); m.tilt.add(p.root); const s = m.s, { seat, bar, peg } = m.P, h = p.h || 1;
  p.over = (q, g, t) => { const a = m.a, st = o.stand || 0, back = Math.min(1, a * 1.5), y = seat[1] * s + .045 + st * .20; g[0] = 0; g[1] = y / h - .95 + S(t * 9) * .004; g[2] = (seat[0] * s - back * .16 + st * .05) / h; g[27] = .12 + st * .10; g[3] = lerp(m.kind === "road" ? .62 : .34, .10, back) + st * .20; g[4] = 0; g[5] = 0; const Z = bar[2] * s; g[9] = Z / h; g[12] = -Z / h; g[10] = g[13] = (bar[1] * s + .02) / h; g[11] = g[14] = (bar[0] * s - .045) / h; g[23] = g[24] = 1.35; g[15] = peg[2] * s / h; g[18] = -peg[2] * s / h; g[16] = g[19] = (peg[1] * s + .075) / h; g[17] = g[20] = (peg[0] * s - .03) / h; g[25] = g[26] = m.kind === "quad" ? .62 : .22; g[21] = g[22] = .05; g[6] = S(t * .8) * .16; g[7] = lerp(m.kind === "road" ? -.45 : -.18, .30, back); g[8] = 0; if (o.wave) { g[12] = -.42; g[13] = 1.72 + S(t * 9) * .06; g[14] = .05; g[24] = 1.2; } };
  p.anim = "idle"; return m;
}
const lerp = (a, b, k) => a + (b - a) * k;
// a print on a shirt: laid on the cloth by feeling where the cloth is, once, and then everybody wears the same one
export function print(look, draw, w, h, px, cy, back) {
  const pg = personGeo(look), pp = pg.attributes.position, gi = pg.index, keep = [], some = (i) => (back ? pp.getZ(i) < 0 : pp.getZ(i) > 0) && Math.abs(pp.getX(i)) < w * .5 + .05 && Math.abs(pp.getY(i) - cy) < h * .5 + .05; for (let i = 0; i < gi.count; i += 3) { const a = gi.getX(i), b = gi.getX(i + 1), c = gi.getX(i + 2); if (some(a) || some(b) || some(c)) keep.push(a, b, c); } const cg = new THREE.BufferGeometry(); cg.setAttribute("position", pp); cg.setIndex(keep); // only the cloth right there, so it's quick
  const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), NX = 10, NY = 8, s = back ? -1 : 1, pos = [], uv = [], ix = [], D = new THREE.Vector3(0, 0, -s), O = new THREE.Vector3(); let last = .12 * s;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = (i / NX - .5) * w * s, y = cy + (.5 - j / NY) * h; O.set(x, y, s); ray.set(O, D); const q = ray.intersectObject(m, false)[0]; last = q && Math.abs(q.point.z) > .05 ? q.point.z : last; pos.push(x, y - BIND.chest.y, last + s * .007 - BIND.chest.z); uv.push(i / NX, 1 - j / NY); if (i < NX && j < NY) { const a = j * (NX + 1) + i; ix.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const q = slot(w * px, h * px, draw);
  return thing(b => { b.add("sign" + sheets.indexOf(q.sheet), g, new THREE.Matrix4(), "#ffffff", .22, (a, c, d, e_, f, o, u, v) => [q.u0 + (q.u1 - q.u0) * u, q.v0 + (q.v1 - q.v0) * v]); });
}
