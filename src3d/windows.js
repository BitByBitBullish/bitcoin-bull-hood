// Every apartment window has a real looking room behind the glass: walls, floor,
// curtains, a lamp, a TV, sometimes somebody home. One draw call for all of them.
import * as THREE from "three";
import { U, see } from "./gfx.js";
const list = [];
const _q = new THREE.Vector3();
export function addWindow(batch, x, y, z, w, h, opt = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, opt.ry || 0, 0)), new THREE.Vector3(w, h, 1)).premultiply(batch.top);
  const s = opt.seed ?? Math.abs(Math.sin(list.length * 127.1 + 3.3) * 43758.5) % 1; list.push({ m, w, h, seed: s, lit: opt.lit ?? (Math.abs(Math.sin(list.length * 311.7 + 1.1) * 9631.7) % 1 < .46 ? 1 : 0) });
}
export function buildWindows(scene) {
  const g = new THREE.PlaneGeometry(1, 1), n = list.length, mat = new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: .06, metalness: .35, envMapIntensity: 1.5 });
  const im = new THREE.InstancedMesh(g, mat, n), a = new Float32Array(n * 4); list.forEach((q, i) => { im.setMatrixAt(i, q.m); a.set([q.seed, q.lit, q.w, q.h], i * 4); });
  g.setAttribute("aWin", new THREE.InstancedBufferAttribute(a, 4));
  see(mat, (sh) => {
    sh.uniforms.uTime = U.time;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aWin; flat varying vec4 vWin; varying vec3 vRay; varying vec2 vQ;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
       vWin = aWin; vQ = position.xy; { mat4 im = modelMatrix * instanceMatrix; vec3 wp = (im * vec4(position, 1.)).xyz, d = wp - cameraPosition; vec3 T = normalize(im[0].xyz), B = normalize(im[1].xyz), N = normalize(im[2].xyz); vRay = vec3(dot(d, T), dot(d, B), dot(d, N)); }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
       flat varying vec4 vWin; varying vec3 vRay; varying vec2 vQ; uniform float uTime; float wh(float n){ return fract(sin(n * 127.1 + vWin.x * 311.7) * 43758.5453); }`)
      .replace("#include <emissivemap_fragment>", `{
        vec2 sz = vWin.zw; vec3 ro = vec3(vQ * sz, 0.), rd = normalize(vRay); rd.z = min(rd.z, -.02); vec3 room = vec3(max(1.7, sz.x * .8), sz.y * .5 + .55, 3.0); ro.y += .15; ro.x += (wh(1.) - .5) * .9;
        float tx = ((rd.x > 0. ? room.x : -room.x) - ro.x) / (abs(rd.x) < 1e-3 ? 1e-3 : rd.x), ty = ((rd.y > 0. ? room.y : -room.y) - ro.y) / (abs(rd.y) < 1e-3 ? 1e-3 : rd.y), tz = -room.z / rd.z; float t = min(tx, min(ty, tz)); vec3 p = ro + rd * t;
        vec3 warm = mix(vec3(1., .66, .34), vec3(1., .82, .58), wh(2.)); if (wh(3.) > .86) warm = vec3(.35, .55, 1.) * (.75 + .25 * sin(uTime * 7. + vWin.x * 90.) * sin(uTime * 3.1)); vec3 paint = mix(vec3(.75, .62, .48), mix(vec3(.45, .58, .55), vec3(.70, .42, .38), wh(5.)), wh(4.)); vec3 c = paint;
        if (t == ty) c = rd.y > 0. ? vec3(.9, .86, .8) : vec3(.34, .22, .14); else if (t == tz) { vec2 q = p.xy; vec2 f = vec2((wh(6.) - .5) * 1.4, .25); if (abs(q.x - f.x) < .38 && abs(q.y - f.y) < .28) c = mix(vec3(.16, .11, .08), vec3(wh(7.), wh(8.), wh(9.)) * .8, step(abs(q.x - f.x), .33) * step(abs(q.y - f.y), .23)); if (q.y < -room.y + .75 && abs(q.x + f.x) < .8) c *= .38; }
        vec2 L = vec2((wh(10.) - .5) * 1.4, room.y - .1); float ld = length(vec3(p.xy - L, p.z + 1.5)); c *= warm * (.25 + 1.7 / (1. + ld * ld * .9));
        float who = step(.80, wh(11.)); if (who > .5) { float tp = -.9 / rd.z; vec3 b = ro + rd * tp; b.x -= (wh(12.) - .5) * .8 + sin(uTime * .25 + vWin.x * 50.) * .22; float hd = length((b.xy - vec2(0., -.02)) * vec2(1.15, 1.)); float bd = max(abs(b.x) - .27 + max(0., b.y + .25) * .25, b.y + .15); if (hd < .125 || bd < 0.) c *= .07; }
        float cu = wh(13.); vec2 e = abs(vQ) * 2.; if (cu > .35) { float open = mix(.35, .9, wh(14.)); float fold = .65 + .35 * sin(vQ.x * sz.x * 46. + sin(vQ.y * 9.)); if (e.x > open) c = mix(vec3(.80, .72, .60), vec3(.62, .22, .20), step(.7, wh(15.))) * fold * warm * .75; } else if (cu < .13) { float bl = step(1. - wh(16.) * 1.7, vQ.y * 2.); if (bl > .5) c = vec3(.82, .76, .66) * warm * (.45 + .4 * step(.35, fract(vQ.y * sz.y * 16.))); }
        totalEmissiveRadiance += vWin.y > .5 ? c * 1.15 : c * .035; }`);
  }, "win");
  im.frustumCulled = false; im.instanceMatrix.needsUpdate = true; scene.add(im); return im;
}
// far skyline: thousands of tiny lit windows from maths
export function skyline(scene, boxes) {
  const g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uMood: U.mood }, vertexShader: `attribute float aS; varying vec3 vP, vN, vW; flat varying float vS; void main(){ vS = aS; vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz; vN = normal; vP = position * vec3(instanceMatrix[0].x, instanceMatrix[1].y, instanceMatrix[2].z); vP = vec3(abs(vP.x), vP.y, vP.z) * 1.; vP = position; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec3 vP, vN, vW; flat varying float vS; uniform float uTime; uniform vec3 uMood; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + vS * 91.7) * 43758.5453); }
      void main(){ vec3 c = vec3(.022, .028, .055); if (abs(vN.y) < .5) { float u = abs(vN.x) > .5 ? vW.z : vW.x; vec2 q = vec2(u / 1.15, vW.y / 1.55), i = floor(q), f = fract(q); float r = h(i), fl = h(vec2(i.y, 3.)); float on = step(mix(.50, .82, vS), r * .8 + fl * .28); vec2 wd = fwidth(q); float blur = clamp(max(wd.x, wd.y) * 1.2, 0., 1.); float win = smoothstep(.16, .22, f.x) * smoothstep(.84, .78, f.x) * smoothstep(.22, .30, f.y) * smoothstep(.86, .78, f.y); win = mix(win, .38, blur);
        vec3 lc = mix(vec3(1., .66, .33), vec3(1., .86, .66), h(i + 7.)); lc = mix(lc, vec3(.55, .72, 1.), step(.92, h(i + 13.))); c += on * win * lc * (.45 + .75 * h(i + 21.)); c += vec3(.10, .055, .035) * exp(-vW.y * .06) * .8; }
        float d = length(vW.xz); vec3 fog = vec3(.13, .10, .15) + uMood * .08; c = mix(c, fog, smoothstep(40., 170., d) * .72 * exp(-vW.y * .012)); gl_FragColor = vec4(c, 1.); }` });
  const im = new THREE.InstancedMesh(g, m, boxes.length), s = new Float32Array(boxes.length); boxes.forEach((b, i) => { im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(b[0], b[3] / 2 - 1, b[1]), new THREE.Quaternion(), new THREE.Vector3(b[2], b[3], b[4] || b[2]))); s[i] = (i * .6180339) % 1; }); g.setAttribute("aS", new THREE.InstancedBufferAttribute(s, 1)); im.frustumCulled = false; scene.add(im); return im;
}
