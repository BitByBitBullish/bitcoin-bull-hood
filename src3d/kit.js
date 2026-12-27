// Building blocks: one big merged mesh per material, one shared sheet for every sign.
import * as THREE from "three";
import { see, texMat, U } from "./gfx.js";
import { FONTS } from "./fonts.data.js";

export async function loadFonts() {
  await Promise.all(Object.entries(FONTS).map(async ([n, d]) => {
    const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    try { const f = new FontFace("Hood" + n, b.buffer); await f.load(); document.fonts.add(f); } catch (e) { /* system lettering steps in */ }
  }));
}
export const F = { sign: "HoodSign, Impact, sans-serif", fat: "HoodFat, Impact, sans-serif", neon: "HoodNeon, cursive", tag: "HoodTag, cursive", ui: "HoodUi, 'Arial Narrow', sans-serif" };

// ---------- the real Bitcoin mark ----------
export function drawBitcoin(c, x, y, r, face = "#f7931a", glyph = "#ffffff") {
  c.save(); c.translate(x, y); if (face) { c.fillStyle = face; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }
  // Official outline of the public domain mark, 64 unit art board, centred.
  const k = r / 32; c.scale(k, k); c.translate(-32, -32); c.fillStyle = glyph;
  c.fill(new Path2D("M46.103 27.444c.637-4.258-2.605-6.547-7.038-8.074l1.438-5.768-3.511-.875-1.4 5.616c-.923-.23-1.871-.447-2.813-.662l1.41-5.653-3.509-.875-1.439 5.766c-.764-.174-1.514-.346-2.242-.527l.004-.018-4.842-1.209-.934 3.75s2.605.597 2.55.634c1.422.355 1.679 1.296 1.636 2.042l-1.638 6.571c.098.025.225.061.365.117l-.371-.092-2.296 9.205c-.174.432-.615 1.08-1.609.834.035.051-2.552-.637-2.552-.637l-1.743 4.019 4.569 1.139c.85.213 1.683.436 2.503.646l-1.453 5.834 3.507.875 1.439-5.772c.958.26 1.888.5 2.798.726l-1.434 5.745 3.511.875 1.453-5.823c5.987 1.133 10.489.676 12.384-4.739 1.527-4.36-.076-6.875-3.226-8.515 2.294-.529 4.022-2.038 4.483-5.155zM38.081 38.692c-1.085 4.36-8.426 2.003-10.806 1.412l1.928-7.729c2.38.594 10.012 1.77 8.878 6.317zM39.167 27.381c-.99 3.966-7.1 1.951-9.082 1.457l1.748-7.01c1.982.494 8.365 1.416 7.334 5.553z"));
  c.restore();
}
// ---------- sign sheet ----------
const SHEET = 2048; export const sheets = [];
function newSheet() { const cv = document.createElement("canvas"); cv.width = cv.height = SHEET; const c = cv.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, SHEET, SHEET); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sheets.push({ cv, c, t, x: 0, y: 0, row: 0, mat: null }); return sheets[sheets.length - 1]; }
export function slot(w, h, draw) {
  w = Math.round(w); h = Math.round(h); let s = sheets.find(q => !q.sealed && ((q.x + w <= SHEET && q.y + h <= SHEET) || (q.y + q.row + h <= SHEET)));
  if (!s) s = newSheet(); if (s.x + w > SHEET) { s.x = 0; s.y += s.row; s.row = 0; }
  const c = s.c, x = s.x, y = s.y; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(c, w, h); c.restore(); s.x += w + 2; s.row = Math.max(s.row, h + 2); s.t.needsUpdate = true;
  const e = .75; return { sheet: s, u0: (x + e) / SHEET, u1: (x + w - e) / SHEET, v0: 1 - (y + h - e) / SHEET, v1: 1 - (y + e) / SHEET };
}
export const sealSheets = () => sheets.forEach(s => { s.sealed = true; }); // sets built after start up get sheets of their own
export function fit(c, text, x, y, maxW, size, font, weight = "") { c.textAlign = "center"; c.textBaseline = "middle"; do { c.font = `${weight} ${size}px ${font}`; size -= 2; } while (size > 10 && c.measureText(text).width > maxW); c.fillText(text, x, y); return size; }
export function neonText(c, text, x, y, maxW, size, col, font = F.neon) {
  c.save(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = size * .55; const s = fit(c, text, x, y, maxW, size, font); c.shadowBlur = size * .22; c.font = `${s + 2}px ${font}`; c.fillText(text, x, y); c.shadowBlur = 0; c.fillStyle = "rgba(255,255,255,.78)"; c.fillText(text, x, y); c.restore();
}

// ---------- merged world geometry ----------
export const TILE = { cobble: 1.9, asphalt: 5.5, walk: 3, brick: 1.15, stone: 2.4, gate: 1.2, wood: 1.6, tile: 2.2 };
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color(), _m = new THREE.Matrix4();
export const M = {};
const glowPatch = (sh) => {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float glow; varying float vGlow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * vGlow;");
};
export function makeMaterials() {
  for (const n of Object.keys(TILE)) M[n] = texMat(n);
  M.cobble.envMapIntensity = 1.5; M.asphalt.envMapIntensity = 2.0; M.walk.envMapIntensity = 1.2; M.tile.envMapIntensity = .6;
  const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  M.paint = see(S({ roughness: .58, metalness: 0 }), glowPatch, "g"); M.gloss = see(S({ roughness: .22, metalness: .05 }), glowPatch, "g"); M.metal = see(S({ roughness: .38, metalness: .85 }), glowPatch, "g"); M.chrome = see(S({ roughness: .12, metalness: 1 }), glowPatch, "g");
  M.glass = see(S({ roughness: .04, metalness: .1, transparent: true, opacity: .10, depthWrite: false, envMapIntensity: 1.3 }), null, "gl");
  M.halo = new THREE.MeshBasicMaterial({ map: haloTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  M.shade = new THREE.MeshBasicMaterial({ map: haloTex(), color: 0, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
let _halo; export function haloTex() { if (_halo) return _halo; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d"), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.55)"); g.addColorStop(.6, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); _halo = new THREE.CanvasTexture(cv); return _halo; }
const G = {}; // unit shapes, reused
export const geo = {
  box: () => G.box || (G.box = new THREE.BoxGeometry(1, 1, 1)), plane: () => G.plane || (G.plane = new THREE.PlaneGeometry(1, 1)),
  cyl: (n = 14, top = 1) => G["c" + n + "_" + top] || (G["c" + n + "_" + top] = new THREE.CylinderGeometry(top, 1, 1, n)), disc: () => G.disc || (G.disc = new THREE.CircleGeometry(.5, 44)), sph: (n = 16) => G["s" + n] || (G["s" + n] = new THREE.SphereGeometry(1, n, Math.ceil(n * .7))),
  soft: (w, h, d, r) => { const k = "r" + [w, h, d, r]; return G[k] || (G[k] = softBox(w, h, d, r)); }
};
function softBox(w, h, d, r) { // chamfered box with smooth looking edges, cheap
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], t = [w / 6, h / 6, d / 6];
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], inr = q.map((v, a) => { const s = Math.sign(v) || 1; return Math.abs(Math.abs(v) - H[a]) < 1e-5 ? s * (H[a] - r) : s * (Math.abs(v) < 1e-6 ? 0 : (H[a] - r)); }), dl = q.map((v, a) => Math.abs(Math.abs(v) - H[a]) < 1e-5 ? Math.sign(v) : 0), L = Math.hypot(...dl) || 1; p.setXYZ(i, ...inr.map((v, a) => v + dl[a] / L * r)); n.setXYZ(i, dl[0] / L, dl[1] / L, dl[2] / L); }
  const uv = g.attributes.uv, per = p.count / 6; for (let i = 0; i < p.count; i++) { const f = Math.floor(i / per), x = p.getX(i) / w, y = p.getY(i) / h, z = p.getZ(i) / d; const q = [[-z, y], [z, y], [x, -z], [x, z], [x, y], [-x, y]][f]; uv.setXY(i, q[0] + .5, q[1] + .5); }
  return g;
}
export class Batch {
  constructor(name) { this.name = name; this.b = {}; this.st = [new THREE.Matrix4()]; }
  get top() { return this.st[this.st.length - 1]; }
  at(x, y, z, ry, fn, s = 1) { const m = new THREE.Matrix4().makeRotationY(ry || 0).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z); this.st.push(this.top.clone().multiply(m)); fn(); this.st.pop(); }
  add(mat, g, m, color = "#ffffff", glow = 0, uv = null) {
    const k = mat, o = this.b[k] || (this.b[k] = { p: [], n: [], u: [], c: [], g: [], i: [], v: 0 }), mm = _m.copy(this.top).multiply(m); _nm.getNormalMatrix(mm);
    const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, C = g.attributes.color, base = o.v; if (color.isColor) _c.copy(color); else _c.set(color); const neg = mm.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(mm); o.p.push(_v.x, _v.y, _v.z); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); o.n.push(_n.x, _n.y, _n.z);
      if (uv) { const q = uv(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0); o.u.push(q[0], q[1]); } else if (UV) o.u.push(UV.getX(i), UV.getY(i)); else o.u.push(0, 0);
      if (C) o.c.push(_c.r * C.getX(i), _c.g * C.getY(i), _c.b * C.getZ(i)); else o.c.push(_c.r, _c.g, _c.b); o.g.push(glow);
    }
    const I = g.index; const cnt = I ? I.count : P.count; for (let i = 0; i < cnt; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; if (neg) o.i.push(base + a, base + c, base + b); else o.i.push(base + a, base + b, base + c); }
    o.v += P.count; return this;
  }
  mat4(x, y, z, sx, sy, sz, r = {}) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r.rx || 0, r.ry || 0, r.rz || 0, "YXZ")), new THREE.Vector3(sx, sy, sz)); }
  box(mat, w, h, d, col, x, y, z, r = {}) {
    const T = TILE[mat]; let uv = null; if (T) { const ox = r.uo ?? (x * .37 + z * .61) % 1, oy = r.vo ?? (y - h / 2) / T; uv = (px, py, pz, nx, ny, nz) => Math.abs(nx) > .5 ? [pz * d / T + ox, (py + .5) * h / T + oy] : Math.abs(ny) > .5 ? [px * w / T + ox, pz * d / T] : [px * w / T + ox, (py + .5) * h / T + oy]; }
    return this.add(mat, geo.box(), this.mat4(x, y, z, w, h, d, r), col, r.glow || 0, uv);
  }
  soft(mat, w, h, d, rad, col, x, y, z, r = {}) { return this.add(mat, geo.soft(w, h, d, rad), this.mat4(x, y, z, 1, 1, 1, r), col, r.glow || 0); }
  cyl(mat, rt, rb, h, col, x, y, z, r = {}) { return this.add(mat, geo.cyl(r.n || 14, +(rt / rb).toFixed(3)), this.mat4(x, y, z, rb, h, rb, r), col, r.glow || 0); }
  sph(mat, rad, col, x, y, z, r = {}) { return this.add(mat, geo.sph(r.n || 14), this.mat4(x, y, z, rad * (r.sx || 1), rad * (r.sy || 1), rad * (r.sz || 1), r), col, r.glow || 0); }
  shape(mat, g, col, x, y, z, r = {}) { const s = r.s || 1; return this.add(mat, g, this.mat4(x, y, z, s, s, s, r), col, r.glow || 0); }
  ground(mat, x0, x1, z0, z1, y, col = "#fff") { const T = TILE[mat], g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); return this.add(mat, g, this.mat4((x0 + x1) / 2, y, (z0 + z1) / 2, 1, 1, 1), col, 0, (px, py, pz) => [(px + (x0 + x1) / 2) / T, -(pz + (z0 + z1) / 2) / T]); }
  tube(mat, pts, rad, col, seg = 20, n = 6, r = {}) { return this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p))), seg, rad, n), new THREE.Matrix4(), col, r.glow || 0); }
  // flat printed face from the sign sheet
  face(w, h, px, draw, x, y, z, r = {}) { const s = slot(w * px, h * px, draw), k = "sign" + sheets.indexOf(s.sheet); return this.add(k, r.round ? geo.disc() : geo.plane(), this.mat4(x, y, z, w, h, 1, r), "#ffffff", r.glow ?? .85, (a, b, c, d, e, f, u, v) => [s.u0 + (s.u1 - s.u0) * u, s.v0 + (s.v1 - s.v0) * v]); }
  halo(x, y, z, size, col, r = {}) { return this.add("halo", geo.plane(), this.mat4(x, y, z, size * (r.sx || 1), size * (r.sy || 1), 1, r), col); }
  pool(x, z, size, col, y = .02, sx = 1, sz = 1) { const g = geo.plane(); return this.add("halo", g, this.mat4(x, y, z, size * sx, size * sz, 1, { rx: -Math.PI / 2 }), col); }
  shadow(x, z, w, d, y = .012, ry = 0) { return this.add("shade", geo.plane(), this.mat4(x, y, z, w, d, 1, { rx: -Math.PI / 2, ry }), "#000"); }
  build(scene, opt = {}) {
    const out = []; for (const [k, o] of Object.entries(this.b)) {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(o.c, 3)); g.setAttribute("glow", new THREE.Float32BufferAttribute(o.g, 1)); g.setIndex(o.v > 65535 ? new THREE.Uint32BufferAttribute(o.i, 1) : new THREE.Uint16BufferAttribute(o.i, 1));
      const mesh = new THREE.Mesh(g, matFor(k)); mesh.name = this.name + ":" + k; const flat = ["halo", "shade", "glass"].includes(k); mesh.castShadow = !flat && opt.cast !== false && !["cobble", "asphalt", "walk", "chrome", "gloss", "tile"].includes(k) && !k.startsWith("sign"); mesh.receiveShadow = !flat; if (k === "halo") mesh.renderOrder = 5; if (k === "glass") mesh.renderOrder = 4; if (k === "shade") mesh.renderOrder = 1; scene.add(mesh); out.push(mesh);
    }
    this.b = {}; return out;
  }
}
export function matFor(k) { if (k.startsWith("sign")) { const s = sheets[+k.slice(4)]; if (!s.mat) s.mat = see(new THREE.MeshStandardMaterial({ map: s.t, vertexColors: true, roughness: .5 }), glowPatch, "g"); return s.mat; } return M[k]; }
// a movable thing made from the same blocks
export function thing(fn, name = "thing") { const b = new Batch(name), g = new THREE.Group(); fn(b); b.build(g); return g; }
export const rnd = (seed) => { let s = seed * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
