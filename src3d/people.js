// The people of the hood: one skeleton, mix and match clothes, faces and hair,
// real elbows and knees, and poses that blend into each other.
import * as THREE from "three";
import { unpack } from "./models.js";
import { see } from "./gfx.js";

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const BIND = { pelvis: V3(0, .95, 0), spine: V3(0, 1.10, 0), chest: V3(0, 1.27, 0), neck: V3(0, 1.48, -.01), head: V3(0, 1.575, -.004),
  sh: V3(.185, 1.415, -.005), el: V3(.407, 1.2285, -.012), wr: V3(.606, 1.061, .010), hip: V3(.092, .92, 0), kn: V3(.105, .50, .012), an: V3(.112, .09, -.022) };
const mir = (v) => V3(-v.x, v.y, v.z);
const B = BIND;
const JOINTS = [ // name, parent, bind position
  ["pelvis", -1, B.pelvis], ["spine", 0, B.spine], ["chest", 1, B.chest], ["neck", 2, B.neck], ["head", 3, B.head],
  ["uarmL", 2, B.sh], ["farmL", 5, B.el], ["handL", 6, B.wr], ["uarmR", 2, mir(B.sh)], ["farmR", 8, mir(B.el)], ["handR", 9, mir(B.wr)],
  ["thighL", 0, B.hip], ["shinL", 11, B.kn], ["footL", 12, B.an], ["thighR", 0, mir(B.hip)], ["shinR", 14, mir(B.kn)], ["footR", 15, mir(B.an)]];
const inverses = JOINTS.map(([, , p]) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));

export const peopleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: .8 });
peopleMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aMR; varying vec2 vMR; varying vec3 vRest;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMR = aMR; vRest = position;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
    varying vec2 vMR; varying vec3 vRest;
    float hh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
    .replace("#include <color_fragment>", `#include <color_fragment>
    { float fw = fwidth(vRest.y) + fwidth(vRest.x) + fwidth(vRest.z); float vis = 1. - smoothstep(.002, .008, fw);
      float weave = hh(floor(vRest * 420.)); if (vMR.x > .7) diffuseColor.rgb *= 1. + (weave - .5) * .30 * vis; }`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * vMR.x;")
    .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * vMR.y;");
};

see(peopleMat, null, "people");
function eyeGeo() {
  const rings = [0, 14, 17, 31, 34, 54, 78, 100], segs = 14, R = .0142, pos = [], col = [], idx = [];
  const cols = ["#050505", "#050505", "#5a3a1e", "#3a2412", "#d8d4ca", "#efece4", "#e4dcd2", "#c8b0a4"];
  for (let r = 0; r < rings.length; r++) for (let s = 0; s <= segs; s++) {
    const a = rings[r] * Math.PI / 180, b = s / segs * Math.PI * 2;
    pos.push(Math.sin(a) * Math.cos(b) * R, Math.sin(a) * Math.sin(b) * R, Math.cos(a) * R);
    const c = new THREE.Color(cols[r]); col.push(c.r, c.g, c.b);
    if (r && s) { const i = r * (segs + 1) + s, j = i - segs - 1; idx.push(j - 1, i - 1, i, j - 1, i, j); }
  }
  return { pos, col, idx };
}
const EYE = eyeGeo();
const cache = new Map();
const srgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

class Builder {
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.mr = []; this.si = []; this.sw = []; this.idx = []; this.n = 0; }
  part(name, color, rough = .88, metal = 0, paint = null) {
    const u = unpack(name), c = srgb(color), base = this.n;
    for (let i = 0; i < u.nv; i++) {
      const x = u.pos[i * 3], y = u.pos[i * 3 + 1], z = u.pos[i * 3 + 2];
      this.pos.push(x, y, z); this.nrm.push(u.nrm[i * 3] / 127, u.nrm[i * 3 + 1] / 127, u.nrm[i * 3 + 2] / 127);
      const a = .30 + .70 * u.ao[i] / 255; let r = c[0], g = c[1], b = c[2], rr = rough;
      if (paint) { const q = paint(x, y, z, r, g, b); r = q[0]; g = q[1]; b = q[2]; if (q[3]) rr = q[3]; }
      this.col.push(r * a, g * a, b * a); this.mr.push(rr, metal);
      this.si.push(u.si[i * 2], u.si[i * 2 + 1], 0, 0); const w = u.sw[i] / 255; this.sw.push(w, 1 - w, 0, 0);
    }
    for (let i = 0; i < u.nf * 3; i++) this.idx.push(u.idx[i] + base);
    this.n += u.nv;
  }
  // one more layer over the clothes: wide(x, y, z) says how far off the body it sits, open(x, y, z) is where it's cut away (below zero is gone, the edge is a clean line)
  layer(name, color, rough, wide, open = null, lining = null) {
    const u = unpack(name), c = srgb(color), li = lining && srgb(lining), v = []; for (let i = 0; i < u.nv; i++) { const n = [u.nrm[i * 3] / 127, u.nrm[i * 3 + 1] / 127, u.nrm[i * 3 + 2] / 127], x = u.pos[i * 3], y = u.pos[i * 3 + 1], z = u.pos[i * 3 + 2], d = wide(x, y, z), q = [x + n[0] * d, y + n[1] * d * .3, z + n[2] * d]; v.push({ q, n, a: .30 + .70 * u.ao[i] / 255, i0: u.si[i * 2], i1: u.si[i * 2 + 1], w: u.sw[i] / 255, f: open ? open(...q) : 1 }); }
    const put = (o, back) => { if (o[back ? "b" : "k"] !== undefined) return o[back ? "b" : "k"]; const s = back ? -1 : 1, k = back ? li : c, a = (back ? .8 : open ? .42 + .58 * smooth(0, .02, o.f) : 1) * o.a; /* darker along the edge, like a zipper */ this.pos.push(...o.q.map((t, j) => t - (back ? o.n[j] * .004 : 0))); this.nrm.push(...o.n.map(t => t * s)); this.col.push(k[0] * a, k[1] * a, k[2] * a); this.mr.push(rough, 0); this.si.push(o.i0, o.i1, 0, 0); this.sw.push(o.w, 1 - o.w, 0, 0); return (o[back ? "b" : "k"] = this.n++); };
    const cut = new Map(), mid = (p, r) => { const id = p.id < r.id ? p.id + "_" + r.id : r.id + "_" + p.id; if (cut.has(id)) return cut.get(id); const t = p.f / (p.f - r.f), m = (g, h) => g + (h - g) * t, near = t < .5 ? p : r, o = { q: p.q.map((g, j) => m(g, r.q[j])), n: p.n.map((g, j) => m(g, r.n[j])), a: m(p.a, r.a), i0: near.i0, i1: near.i1, w: near.w, f: 0 }; cut.set(id, o); return o; }; v.forEach((o, i) => { o.id = i; });
    for (let i = 0; i < u.nf; i++) { const t = [0, 1, 2].map(j => v[u.idx[i * 3 + j]]), out = []; for (let j = 0; j < 3; j++) { const p = t[j], r = t[(j + 1) % 3]; if (p.f >= 0) out.push(p); if (p.f >= 0 !== r.f >= 0) out.push(mid(p, r)); } for (let j = 2; j < out.length; j++) { this.idx.push(put(out[0]), put(out[j - 1]), put(out[j])); if (li) this.idx.push(put(out[0], 1), put(out[j], 1), put(out[j - 1], 1)); } }
  }
  rigid(geo, bone, color, rough = .4, metal = 0) {
    const g = geo.index ? geo : geo, p = g.attributes.position, n = g.attributes.normal, c = srgb(color), base = this.n;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nrm.push(n.getX(i), n.getY(i), n.getZ(i));
      this.col.push(...c); this.mr.push(rough, metal); this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(g.index.getX(i) + base);
    else for (let i = 0; i < p.count; i++) this.idx.push(i + base);
    this.n += p.count;
  }
  eyes(iris) {
    const ic = srgb(iris || "#4a2c14");
    for (const s of [-1, 1]) {
      const base = this.n;
      for (let i = 0; i < EYE.pos.length / 3; i++) {
        const x = EYE.pos[i * 3], y = EYE.pos[i * 3 + 1], z = EYE.pos[i * 3 + 2], ring = Math.floor(i / 15);
        this.pos.push(s * .0325 + x, 1.6685 + y, .0792 + z); this.nrm.push(x / .0142, y / .0142, z / .0142);
        const c = ring === 2 || ring === 3 ? (ring === 2 ? ic : ic.map(v => v * .5)) : [EYE.col[i * 3], EYE.col[i * 3 + 1], EYE.col[i * 3 + 2]];
        this.col.push(...c.map(v => v * .92)); this.mr.push(.12, 0); this.si.push(4, 0, 0, 0); this.sw.push(1, 0, 0, 0);
      }
      for (const k of EYE.idx) this.idx.push(k + base);
      this.n += EYE.pos.length / 3;
    }
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("aMR", new THREE.Float32BufferAttribute(this.mr, 2));
    g.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(this.si, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    g.boundingSphere = new THREE.Sphere(V3(0, .95, 0), 1.6); g.boundingBox = new THREE.Box3(V3(-1, -.4, -1), V3(1, 2.4, 1));
    return g;
  }
}
// far away people share the same points but draw about a quarter of the triangles
export function lowGeo(g, cell = .046) {
  const p = g.attributes.position, c = g.attributes.color, b = g.attributes.skinIndex, I = g.index.array, rep = new Uint32Array(p.count), seen = new Map(), q = (v) => Math.floor(v / cell) + 60;
  for (let i = 0; i < p.count; i++) { const k = ((q(p.getX(i)) * 128 + q(p.getY(i))) * 128 + q(p.getZ(i))) * 256 + (b.getX(i) & 31) * 8 + (Math.floor((c.getX(i) + c.getY(i) * 1.7 + c.getZ(i) * 2.9) * 3.2) & 7), r = seen.get(k); if (r === undefined) { seen.set(k, i); rep[i] = i; } else rep[i] = r; }
  const out = []; for (let i = 0; i < I.length; i += 3) { const x = rep[I[i]], y = rep[I[i + 1]], z = rep[I[i + 2]]; if (x !== y && y !== z && x !== z) out.push(x, y, z); }
  const l = new THREE.BufferGeometry(); for (const n in g.attributes) l.setAttribute(n, g.attributes[n]); l.setIndex(out); l.boundingSphere = g.boundingSphere; l.boundingBox = g.boundingBox; return l;
}
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function facePaint(look) {
  const fem = look.head === "head_fem" || look.head === "head_gran", lip = srgb(look.lips || (fem ? "#a8343c" : "#8a4a40"));
  return (x, y, z, r, g, b) => {
    let c = [r, g, b]; const ax = Math.abs(x);
    const blush = smooth(.030, .005, Math.hypot(ax - .045, (y - 1.636) * 1.3)) * smooth(.04, .07, z); c = mixc(c, [r * 1.12, g * .72, b * .70], blush * .55);
    const nose = smooth(.018, .004, Math.hypot(x, y - 1.638)) * smooth(.09, .11, z); c = mixc(c, [r * 1.1, g * .74, b * .72], nose * .5);
    const m = smooth(.027, .019, Math.hypot(x * .95, (y - 1.6) * 2.3)) * smooth(.080, .087, z); c = mixc(c, mixc([r, g, b], lip, fem ? .85 : .55), m);
    if (look.stubble) { const s = smooth(1.625, 1.60, y) * smooth(1.535, 1.555, y) * smooth(-.01, .03, z) * (1 - m); c = mixc(c, [r * .52, g * .52, b * .56], s * look.stubble); }
    return [...c, .52];
  };
}
export function personGeo(look) {
  const key = JSON.stringify(look); if (cache.has(key)) return cache.get(key);
  const L = { head: "head_lean", hair: "hair_crop", skin: "#c68a62", hairC: "#1c1410", top: "top_hoodie", topC: "#333a48", pants: "pants_jeans", pantC: "#26344f", shoeC: "#e8e6e0", soleC: "#f4f2ec", ...look };
  const b = new Builder(), skinP = (x, y, z, r, g, bb) => [r, g, bb, .55];
  if (L.bear) { b.part('head_bear', '#5a3a22', .95, 0, (x, y, z) => { const m = Math.hypot(x * 1.1, (y - 1.655) * 1.25, (z - .12) * .8) < .062 ? [.40, .20, .09] : z > .165 && Math.abs(y - 1.682) < .02 && Math.abs(x) < .03 ? [.01, .008, .006] : Math.hypot(Math.abs(x) - .052, y - 1.728) < .0135 && z > .1 ? [.005, .004, .004, .1] : [.105, .045, .018]; return m; }); L.hair = null; }
  else { b.part(L.head, L.skin, .55, 0, facePaint(L)); b.eyes(L.iris); }
  if (!L.bear) b.part(L.head === "head_fem" || L.thinBrow ? "brow_thin" : "brow", L.browC || L.hairC, .9);
  if (L.hair) b.part(L.hair, L.hairC, .62, 0, L.hair === "hair_curlers" ? (x, y, z, r, g, bb) => y > 1.735 || z < -.115 ? srgb("#e86aa0") : [r, g, bb] : null);
  if (L.beard) b.part("beard", L.hairC, .85); if (L.stache) b.part("stache", L.stacheC || L.hairC, .85);
  if (L.hat) b.part(L.hat, L.hatC || "#14213f", .82, 0, L.brimC ? (x, y, z, r, g, bb) => z > .098 && y < 1.75 ? srgb(L.brimC) : [r, g, bb] : null);
  if (L.top === "top_tee" || L.top === "top_tee_big") b.part("arms", L.skin, .55, 0, skinP);
  b.part("hands", L.gloves || L.skin, .55, 0, skinP);
  const stripe = L.stripe ? (x, y, z, r, g, bb) => L.stripe(x, y, z, [r, g, bb]) : null;
  b.part(L.top, L.topC, L.topR ?? .9, 0, stripe);
  if (L.top === "top_coat" || L.shirt) { b.part("shirt", L.shirt || "#e8e6e0", .85); if (L.tie) b.part("tie", L.tie, .5); }
  if (L.top === "top_uniform" && L.tie) b.part("tie", L.tie, .6);
  if (L.apron) b.part("apron", L.apron, .85);
  if (L.pants && L.baggy) b.layer(L.pants, L.pantC, .92, (x, y) => .004 + .030 * smooth(.88, .55, y) + (.0075 * Math.sin(y * 74 + x * 26) + .010) * smooth(.46, .22, y) - .012 * smooth(.16, .10, y)); /* wide legs that pile up on the boots */
  else if (L.pants) b.part(L.pants, L.pantC, .92);
  else { /* dress: bare shins */ for (const s of [-1, 1]) { const g = new THREE.CapsuleGeometry(.043, .30, 4, 10); g.translate(s * .108, .30, 0); b.rigid(g, s > 0 ? 12 : 15, L.skin, .6); } }
  b.part("shoe_top", L.shoeC, .75); b.part("shoe_sole", L.soleC, .8);
  if (L.boots) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.052, .057, .115, 18, 1, true); g.scale(1, 1, 1.22); g.translate(s * .112, .150, -.030); b.rigid(g, s > 0 ? 13 : 16, L.shoeC, .8); const t = new THREE.TorusGeometry(.0535, .0105, 8, 20); t.rotateX(Math.PI / 2); t.scale(1, 1, 1.22); t.translate(s * .112, .206, -.030); b.rigid(t, s > 0 ? 13 : 16, L.bootC || "#5a3a1e", .9); }
  if (L.jacket) { // an open one, over the shirt
    b.layer("top_coat", L.jacket, .82, (x, y) => .017 + .008 * smooth(1.15, .85, y) + .003 * Math.sin(y * 46 + x * 31), (x, y, z) => Math.min(y - .775, z < .01 ? 1 : Math.abs(x) - (y > 1.40 ? .062 + (y - 1.40) * .30 : .100 - (1.40 - y) * .010 - .038 * smooth(1.30, 1.40, y))), L.lining || "#1a1c20");
    const g = new THREE.TorusGeometry(.094, .024, 9, 26, 4.45); g.rotateZ(Math.PI / 2 - 4.45 / 2 + Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 1.35, 1); g.rotateX(.20); g.translate(0, 1.492, -.010); b.rigid(g, 2, L.jacket, .82); }
  if (L.chain) { const fat = L.top === "top_puffer" ? 1.62 : L.top.startsWith("top_hood") ? 1.42 : 1.16; const g = new THREE.TorusGeometry(.088, .0078, 7, 34); g.rotateX(Math.PI / 2); g.scale(fat, 1, 1.18 * fat); g.rotateX(.62); g.translate(0, 1.436, .034); b.rigid(g, 2, "#ffc84a", .22, 1); }
  if (L.shades) { for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.021, .021, .006, 18); g.rotateX(Math.PI / 2); g.scale(1.12, .92, 1); g.translate(s * .033, 1.667, .106); b.rigid(g, 4, L.shades, .08, .3);
      const a = new THREE.BoxGeometry(.004, .005, .10); a.translate(s * .0665, 1.671, .052); b.rigid(a, 4, "#111111", .4, .2); } const br = new THREE.BoxGeometry(.024, .004, .004); br.translate(0, 1.672, .108); b.rigid(br, 4, "#111111", .4, .2); }
  if (L.glasses) { for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(.021, .0022, 6, 22); g.translate(s * .033, 1.667, .108); b.rigid(g, 4, "#1a1a1a", .3, .2); const a = new THREE.BoxGeometry(.003, .004, .10); a.translate(s * .0665, 1.671, .055); b.rigid(a, 4, "#1a1a1a", .4, .2); }
    const br = new THREE.BoxGeometry(.022, .0035, .0035); br.translate(0, 1.670, .110); b.rigid(br, 4, "#1a1a1a", .4, .2); }
  if (L.cig) { const g = new THREE.CylinderGeometry(.0035, .0035, .055, 8); g.rotateX(Math.PI / 2 - .25); g.translate(.012, 1.597, .128); b.rigid(g, 4, "#f4f0e6", .8); const t = new THREE.SphereGeometry(.0042, 8, 6); t.translate(.012, 1.590, .156); b.rigid(t, 4, "#ff6a20", .6); }
  if (L.badge) { const g = new THREE.CylinderGeometry(.021, .021, .008, 8); g.rotateX(Math.PI / 2); g.translate(.082, 1.375, .122); b.rigid(g, 2, "#f2c04a", .22, 1);
    const h = new THREE.CylinderGeometry(.018, .018, .008, 8); h.rotateX(Math.PI / 2); h.translate(0, 1.782, .118); b.rigid(h, 4, "#f2c04a", .22, 1);
    const belt = new THREE.CylinderGeometry(.158, .160, .052, 26, 1, false); belt.scale(1, 1, .76); belt.translate(0, .935, -.002); b.rigid(belt, 0, "#101114", .45, .1);
    const add = (w, hh, dd, x, y, z, c, m = 0) => { const q = new THREE.BoxGeometry(w, hh, dd); q.translate(x, y, z); b.rigid(q, 0, c, .45, m); };
    add(.05, .13, .06, -.172, .875, .0, "#141518"); add(.045, .08, .04, .160, .905, .055, "#141518"); add(.05, .06, .035, .115, .925, .105, "#141518"); add(.05, .05, .02, 0, .935, .124, "#c8ccd2", .9);
    const rd = new THREE.BoxGeometry(.04, .07, .03); rd.translate(-.085, 1.37, .125); b.rigid(rd, 2, "#0c0d10", .5); }
  const g = b.done(); cache.set(key, g); return g;
}

// ---------- pose: 30 numbers that describe a body ----------
// 0-2 hip offset, 3 lean, 4 side lean, 5 twist, 6 head yaw, 7 head pitch, 8 head roll,
// 9-11 left hand, 12-14 right hand, 15-17 left ankle, 18-20 right ankle, 21 22 foot pitch,
// 23 24 elbow swing out, 25 26 knee out, 27 hip pitch
export const REST = [0, 0, 0, 0, 0, 0, 0, 0, 0, .27, .87, .05, -.27, .87, .05, .115, .09, -.02, -.115, .09, -.02, 0, 0, .25, .25, .12, .12, 0];
const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const uaR = B.el.clone().sub(B.sh), faR = B.wr.clone().sub(B.el), thR = B.kn.clone().sub(B.hip), snR = B.an.clone().sub(B.kn);
const LEN = { ua: uaR.length(), fa: faR.length(), th: thR.length(), sn: snR.length() };
const dirs = {}; for (const [k, v] of [["ua", uaR], ["fa", faR], ["th", thR], ["sn", snR]]) dirs[k] = { 1: v.clone().normalize(), "-1": mir(v).normalize() };
function twoBone(up, lo, end, root, target, pole, l1, l2, d1, d2, parentQ) {
  // everything in the parent bone's own space
  _a.copy(target).sub(root); let D = _a.length(); const mx = (l1 + l2) * .999; if (D > mx) { _a.multiplyScalar(mx / D); D = mx; } D = Math.max(D, Math.abs(l1 - l2) + .02);
  _a.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, 0, 1); _b.normalize();
  _c.copy(_a).multiplyScalar(x).addScaledVector(_b, h); // elbow relative to root
  _d.copy(_a).multiplyScalar(D).sub(_c).normalize(); _c.normalize();
  up.quaternion.setFromUnitVectors(d1, _c); _q.setFromUnitVectors(d2, _d);
  lo.quaternion.copy(up.quaternion).invert().multiply(_q);
  return _q; // world-ish rotation of the lower bone
}
export class Person {
  constructor(look = {}, opt = {}) {
    this.root = new THREE.Group(); this.look = look;
    this.bones = JOINTS.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; });
    JOINTS.forEach(([, p, pos], i) => { const b = this.bones[i]; b.position.copy(pos); if (p >= 0) { b.position.sub(JOINTS[p][2]); this.bones[p].add(b); } });
    this.mesh = new THREE.SkinnedMesh(personGeo(look), peopleMat); this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones, inverses.map(m => m.clone())), new THREE.Matrix4());
    this.mesh.boundingSphere = new THREE.Sphere(V3(0, .95, 0), 1.7); this.mesh.boundingBox = new THREE.Box3(V3(-1.2, -.6, -1.2), V3(1.2, 2.5, 1.2)); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.body = new THREE.Group(); this.body.add(this.mesh); this.root.add(this.body);
    const h = opt.h || 1, w = opt.w || h; this.body.scale.set(w, h, w); this.h = h;
    this.cur = Float32Array.from(REST); this.goal = Float32Array.from(REST); this.anim = opt.anim || "idle"; this.phase = opt.phase ?? Math.random() * 10;
    this.rate = 9; this.walk = 0; this.speed = 0; this.root.userData.person = this; this.face = null; this.apply();
  }
  dress(look) { this.look = look; this.mesh.geometry = personGeo(look); }
  bone(n) { return this.bones[JOINTS.findIndex(j => j[0] === n)]; }
  hold(mesh, side = "R", off = [0, -.075, .02]) { // rough palm position
    const b = this.bone("hand" + side), s = side === "L" ? 1 : -1; mesh.position.set(s * .032 + off[0], off[1], off[2]); b.add(mesh); return mesh;
  }
  apply() {
    const p = this.cur, b = this.bones;
    b[0].position.set(p[0], B.pelvis.y + p[1], p[2]); b[0].rotation.set(p[27], 0, 0);
    b[1].rotation.set(p[3] * .4, p[5] * .4, p[4] * .5); b[2].rotation.set(p[3] * .6, p[5] * .6, p[4] * .5);
    b[3].rotation.set(p[7] * .35 - p[3] * .3, p[6] * .35, 0); b[4].rotation.set(p[7] * .65 - p[3] * .3, p[6] * .65, p[8]);
    b[0].updateMatrix(); b[1].updateMatrix(); b[2].updateMatrix();
    const chest = _m.copy(b[0].matrix).multiply(b[1].matrix).multiply(b[2].matrix).invert();
    for (const s of [1, -1]) {
      const o = s > 0 ? 9 : 12, k = s > 0 ? 5 : 8;
      const t = V3(p[o], p[o + 1], p[o + 2]).applyMatrix4(chest), sh = b[k].position;
      const pole = V3(s * p[s > 0 ? 23 : 24], -.45, -.75);
      twoBone(b[k], b[k + 1], null, sh, t, pole, LEN.ua, LEN.fa, dirs.ua[s], dirs.fa[s]);
    }
    const pel = _m.copy(b[0].matrix).invert();
    for (const s of [1, -1]) {
      const o = s > 0 ? 15 : 18, k = s > 0 ? 11 : 14;
      const t = V3(p[o], p[o + 1], p[o + 2]).applyMatrix4(pel);
      const pole = V3(s * p[s > 0 ? 25 : 26], 0, 1);
      const q = twoBone(b[k], b[k + 1], null, b[k].position, t, pole, LEN.th, LEN.sn, dirs.th[s], dirs.sn[s]);
      _q2.copy(b[0].quaternion).multiply(q).invert(); _e.set(p[s > 0 ? 21 : 22], 0, 0); b[k + 2].quaternion.copy(_q2).multiply(_q.setFromEuler(_e));
    }
  }
  set(...pairs) { for (let i = 0; i < pairs.length; i += 2) this.goal[pairs[i]] = pairs[i + 1]; return this; }
  hand(side, x, y, z) { const o = side === "L" ? 9 : 12; this.goal[o] = x; this.goal[o + 1] = y; this.goal[o + 2] = z; }
  snap() { this.cur.set(this.goal); this.apply(); }
  update(dt, t) {
    const g = this.goal; g.set(REST);
    const f = ANIM[this.anim] || ANIM.idle; f(this, g, t + this.phase, dt);
    if (this.over) this.over(this, g, t, dt);
    if (this.lookAt && this.anim !== "lie") { // turn the head toward something
      const dx = this.lookAt.x - this.root.position.x, dz = this.lookAt.z - this.root.position.z; let a = Math.atan2(dx, dz) - this.root.rotation.y;
      a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.9) g[6] += Math.max(-1.05, Math.min(1.05, a));
    }
    const k = 1 - Math.exp(-this.rate * dt); for (let i = 0; i < 28; i++) this.cur[i] += (g[i] - this.cur[i]) * k;
    this.apply();
  }
  // walk toward a point, true when there
  go(x, z, sp, dt, stop = .14) {
    const r = this.root, dx = x - r.position.x, dz = z - r.position.z, d = Math.hypot(dx, dz);
    if (d < stop) { if (this.anim === "walk" || this.anim === "run") this.anim = "idle"; return true; }
    const s = Math.min(sp * dt, d); r.position.x += dx / d * s; r.position.z += dz / d * s;
    this.turn(Math.atan2(dx, dz), dt, 8); this.anim = sp > 3 ? "run" : "walk"; this.speed = sp; return false;
  }
  turn(a, dt, rate = 6) { let d = a - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * Math.min(1, dt * rate); return Math.abs(d); }
  turnTo(p, dt, rate) { return this.turn(Math.atan2(p.x - this.root.position.x, p.z - this.root.position.z), dt, rate); }
}
const S = Math.sin, C = Math.cos;
export const ANIM = {
  idle(p, g, t) { g[0] = S(t * .55) * .018; g[1] = -.012 + S(t * 1.7) * .004; g[4] = S(t * .55) * -.03; g[3] = .02 + S(t * 1.7) * .012; g[6] = S(t * .37) * .28; g[7] = S(t * .53) * .05;
    g[10] += S(t * 1.7) * .006; g[13] += S(t * 1.7) * .006; g[11] += S(t * .6) * .02; g[14] -= S(t * .6) * .02; },
  walk(p, g, t, dt) { p.walk += dt * (2.6 + p.speed * 2.1); gait(p, g, p.walk, .30, .10, .06, .22); },
  run(p, g, t, dt) { p.walk += dt * (5 + p.speed * 1.35); gait(p, g, p.walk, .42, .22, .20, .34); g[11] += .10; g[14] += .10; g[10] += .16; g[13] += .16; },
  arms(p, g, t) { ANIM.idle(p, g, t); g[9] = -.06; g[10] = 1.17; g[11] = .21; g[12] = .06; g[13] = 1.12; g[14] = .23; g[23] = g[24] = .9; },
  hips(p, g, t) { ANIM.idle(p, g, t); g[9] = .19; g[10] = 1.0; g[11] = .05; g[12] = -.19; g[13] = 1.0; g[14] = .05; g[23] = g[24] = 1.8; },
  pockets(p, g, t) { ANIM.idle(p, g, t); g[9] = .165; g[10] = .97; g[11] = .10; g[12] = -.165; g[13] = .97; g[14] = .10; g[23] = g[24] = .7; g[3] = .06; },
  phone(p, g, t) { ANIM.idle(p, g, t); g[9] = .055; g[10] = 1.50; g[11] = .40; g[12] = -.055; g[13] = 1.50; g[14] = .40; g[6] = 0; g[7] = .02; g[23] = g[24] = .55; },
  scroll(p, g, t) { ANIM.idle(p, g, t); g[12] = -.05; g[13] = 1.24; g[14] = .30; g[9] = .03; g[10] = 1.23 + S(t * 3) * .015; g[11] = .27; g[7] = .42; g[6] = 0; },
  wave(p, g, t) { ANIM.idle(p, g, t); g[12] = -.34 + S(t * 7) * .09; g[13] = 1.80; g[14] = .10; g[24] = 1.6; },
  callout(p, g, t) { ANIM.idle(p, g, t); g[12] = -.13; g[13] = 1.475; g[14] = .21; g[24] = .5; g[9] = .45; g[10] = 1.2 + S(t * 3) * .08; g[11] = .3; g[23] = 1; g[7] = -.08; },
  point(p, g, t) { ANIM.idle(p, g, t); g[12] = -.10; g[13] = 1.36; g[14] = .56; },
  talk(p, g, t) { ANIM.idle(p, g, t); g[6] *= .2; g[9] = .24 + S(t * 2.7) * .07; g[10] = 1.14 + S(t * 3.4) * .09; g[11] = .30; g[12] = -.24 + S(t * 2.2) * .07; g[13] = 1.12 + S(t * 4.1 + 1) * .10; g[14] = .30; g[23] = g[24] = .8; g[7] = S(t * 4) * .05; },
  cheer(p, g, t) { const j = Math.abs(S(t * 6)); g[1] = -.06 + j * .10; g[15 + 1] += j * .07; g[18 + 1] += j * .07; g[9] = .30; g[10] = 1.88 + S(t * 12) * .06; g[11] = .06; g[12] = -.30; g[13] = 1.88 - S(t * 12) * .06; g[14] = .06; g[23] = g[24] = 1.4; g[7] = -.22; },
  dance(p, g, t) { const b = t * 5.2, s = S(b), h = S(b * .5); g[0] = h * .075; g[1] = -.07 + Math.abs(s) * .05; g[4] = h * .16; g[5] = h * .34; g[7] = s * .12; g[9] = .26 + h * .12; g[10] = 1.22 + s * .20; g[11] = .27; g[12] = -.26 + h * .12; g[13] = 1.22 - s * .20; g[14] = .27; g[23] = g[24] = 1.1; g[16] += Math.max(0, S(b * .5)) * .10; g[19] += Math.max(0, -S(b * .5)) * .10; g[25] = g[26] = .4; },
  crouch(p, g, t) { g[1] = -.50; g[2] = -.06; g[3] = .42; g[27] = .25; g[7] = -.18; g[15] = .19; g[17] = .10; g[18] = -.19; g[20] = -.16; g[22] = .75; g[19] = .16; g[25] = g[26] = .5; g[9] = .19; g[10] = .62; g[11] = .40; g[12] = -.17; g[13] = .55 + S(t * 2.4) * .03; g[14] = .44; g[6] = S(t * .8) * .25; },
  shake(p, g, t) { ANIM.crouch(p, g, t); g[12] = -.20 + S(t * 17) * .05; g[13] = .92 + C(t * 17) * .05; g[14] = .32; },
  sit(p, g, t) { ANIM.idle(p, g, t); g[1] = -.47; g[2] = 0; g[15] = .12; g[17] = .42; g[18] = -.12; g[20] = .42; g[16] = g[19] = .09; g[9] = .14; g[10] = .62; g[11] = .30; g[12] = -.14; g[13] = .62; g[14] = .30; },
  sitfloor(p, g, t) { ANIM.idle(p, g, t); g[1] = -.82; g[27] = -.30; g[3] = -.15; g[15] = .20; g[17] = .62; g[18] = -.20; g[20] = .62; g[16] = g[19] = .09; g[25] = g[26] = .4; },
  warm(p, g, t) { ANIM.idle(p, g, t); g[3] = .20; g[9] = .12 + S(t * 5) * .025; g[10] = 1.08; g[11] = .45; g[12] = -.12 + S(t * 5 + 1) * .025; g[13] = 1.08; g[14] = .45; g[7] = .16; },
  sell(p, g, t) { ANIM.idle(p, g, t); g[12] = -.20; g[13] = 1.30 + S(t * 2.3) * .06; g[14] = .42; g[9] = .20; g[10] = 1.02; g[11] = .30; },
  cook(p, g, t) { ANIM.idle(p, g, t); g[3] = .10; g[7] = .28; g[6] *= .3; g[12] = -.10 + S(t * 9) * .06; g[13] = 1.08 + Math.abs(S(t * 9)) * .05; g[14] = .40; g[9] = .14; g[10] = 1.05; g[11] = .36; },
  wall(p, g, t) { g[2] = -.16; g[3] = .24; g[9] = .32; g[10] = 1.62; g[11] = .36; g[12] = -.32; g[13] = 1.62; g[14] = .36; g[15] = .30; g[18] = -.30; g[17] = g[20] = -.42; g[23] = g[24] = 1; g[6] = S(t * 1.2) * .5; g[7] = .1; },
  cuffed(p, g, t) { ANIM.idle(p, g, t); g[9] = .05; g[10] = .98; g[11] = -.20; g[12] = -.05; g[13] = .98; g[14] = -.20; g[3] = .10; g[7] = .28; g[23] = g[24] = 1.5; if (p.speed && p.moving) { p.walk += .001; } },
  carry(p, g, t) { ANIM.idle(p, g, t); g[9] = .15; g[10] = 1.12; g[11] = .36; g[12] = -.15; g[13] = 1.12; g[14] = .36; },
  reach(p, g, t) { ANIM.idle(p, g, t); g[9] = .16; g[10] = 1.72; g[11] = .34; g[12] = -.16; g[13] = 1.72; g[14] = .34; g[7] = -.35; g[6] = 0; g[23] = g[24] = .8; },
  drive(p, g, t) { ANIM.sit(p, g, t); g[9] = .15; g[10] = 1.0; g[11] = .42; g[12] = -.15; g[13] = 1.0; g[14] = .42; },
  steer(p, g, t) { ANIM.idle(p, g, t); g[9] = .17 + S(t * 3) * .05; g[10] = 1.14 + S(t * 3) * .05; g[11] = .42; g[12] = -.17 + S(t * 3) * .05; g[13] = 1.14 - S(t * 3) * .05; g[14] = .42; g[4] = S(t * 3) * .05; g[7] = S(t * 2.1) * .06; },
  tumble(p, g, t) { g[9] = .5; g[10] = 1.5 + S(t * 20) * .2; g[11] = .2; g[12] = -.5; g[13] = 1.5 + C(t * 20) * .2; g[14] = .2; g[15] = .3; g[17] = .2 + S(t * 18) * .2; g[18] = -.3; g[20] = -.2 + C(t * 18) * .2; g[7] = -.4; }
};
function gait(p, g, w, stride, lift, bend, arm) {
  const a = S(w), c = C(w); g[1] = -.035 + Math.abs(c) * .03 - bend * .1; g[0] = S(w) * .014; g[3] = .05 + bend * .7; g[5] = a * -.13;
  g[17] = -.02 + a * stride; g[16] = .09 + Math.max(0, c) * lift; g[21] = Math.max(0, -a) * .55 * (c > 0 ? 1 : .4) - Math.max(0, a) * .22;
  g[20] = -.02 - a * stride; g[19] = .09 + Math.max(0, -c) * lift; g[22] = Math.max(0, a) * .55 * (c < 0 ? 1 : .4) - Math.max(0, -a) * .22;
  g[11] = .05 - a * arm; g[14] = .05 + a * arm; g[10] = .90 + Math.abs(a) * .05; g[13] = .90 + Math.abs(a) * .05; g[9] = .25; g[12] = -.25;
}

// ---------- a wardrobe so nobody matches ----------
const SKINS = ["#f0c6a4", "#e2ad86", "#c98f66", "#a86f48", "#7d4c2e", "#5a3520"], HAIRS = ["#15100c", "#2a1a10", "#4a2e18", "#7a5428", "#c09050", "#8a8a8a"];
const TOPS = ["top_hoodie", "top_puffer", "top_tee", "top_coat", "top_hoodie", "top_puffer"], TC = ["#b3362c", "#2d5da8", "#e0a02a", "#3f7a4a", "#6b3f8a", "#e2ded2", "#2b2f38", "#d8683a", "#2f8a8a", "#7a2438", "#8a7a5a", "#c25a86"];
const PC = ["#26344f", "#1c1d22", "#4a4438", "#33507a", "#3a3a40", "#5a4c3a"];
export function randomLook(seed) {
  let s = (seed * 9301 + 49297) % 233280; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280, pick = (a) => a[Math.floor(R() * a.length)];
  const fem = R() < .45, top = fem && R() < .15 ? "top_dress" : pick(TOPS), l = { head: fem ? "head_fem" : pick(["head_lean", "head_wide", "head_long"]), skin: pick(SKINS), hairC: pick(HAIRS), top, topC: pick(TC), pantC: pick(PC), pants: top === "top_dress" ? null : pick(["pants_jeans", "pants_slim"]), shoeC: pick(["#e8e6e0", "#1c1c20", "#a83a30", "#5a4630"]) };
  l.hair = fem ? pick(["hair_long", "hair_bun", "hair_long", "hair_afro"]) : pick(["hair_crop", "hair_afro", "hair_slick", "hair_crop"]);
  if (R() < .28) { l.hat = pick(["hat_cap", "hat_beanie", "hat_bucket"]); l.hatC = pick(TC); if (l.hair !== "hair_long") l.hair = null; }
  if (!fem && R() < .35) { l.beard = 1; } if (!fem && R() < .5) l.stubble = .5; if (R() < .2) l.glasses = 1; if (top === "top_coat") { l.topC = pick(["#23262e", "#4a3a2a", "#5a5e66", "#7a6a50"]); l.shirt = "#dedad0"; }
  return l;
}
