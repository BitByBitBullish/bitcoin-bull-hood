// Unpacks the sculpted models. Everything ships inside the game file, nothing is fetched.
import * as THREE from "three";
import { META, DATA } from "./models.data.js";
let bytes = null;
function raw() {
  if (!bytes) { const s = atob(DATA); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
  return bytes;
}
export function unpack(name) {
  const m = META[name]; if (!m) throw new Error("no model " + name);
  const [off, nv, nf, fl] = m, lo = m.slice(4, 7), sp = m.slice(7, 10), b = raw();
  let o = b.byteOffset + off;
  const p16 = new Uint16Array(b.buffer, o, nv * 3); o += nv * 6;
  const idx = new Uint16Array(b.buffer, o, nf * 3); o += nf * 6;
  const n8 = new Int8Array(b.buffer, o, nv * 3); o += nv * 3;
  const ao = new Uint8Array(b.buffer, o, nv); o += nv;
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) pos[i] = lo[i % 3] + p16[i] / 65535 * sp[i % 3];
  const out = { nv, nf, pos, idx, nrm: n8, ao };
  if (fl & 1) { out.si = new Uint8Array(b.buffer, o, nv * 2); o += nv * 2; out.sw = new Uint8Array(b.buffer, o, nv); }
  else out.col = new Uint8Array(b.buffer, o, nv * 3);
  return out;
}
export const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
// Static sculpted mesh geometry with baked colour and crevice shading.
export function staticGeo(name, tint = null) {
  const u = unpack(name), g = new THREE.BufferGeometry(), c = new Float32Array(u.nv * 3), t = new THREE.Color();
  for (let i = 0; i < u.nv; i++) {
    t.setRGB(u.col[i * 3] / 255, u.col[i * 3 + 1] / 255, u.col[i * 3 + 2] / 255, THREE.SRGBColorSpace);
    if (tint) tint(t, u, i);
    const a = 0.32 + 0.68 * u.ao[i] / 255; c[i * 3] = t.r * a; c[i * 3 + 1] = t.g * a; c[i * 3 + 2] = t.b * a;
  }
  g.setAttribute("position", new THREE.BufferAttribute(u.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(u.nrm, 3, true));
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  g.setIndex(new THREE.BufferAttribute(u.idx, 1));
  return g;
}
