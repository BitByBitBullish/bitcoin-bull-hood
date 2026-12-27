// Renderer, lighting, glow, and street materials painted by the graphics chip at start up.
import * as THREE from "three";

export const U = { time: { value: 0 }, focus: { value: new THREE.Vector3(0, 1, 0) }, see: { value: 0 }, wet: { value: 1 } };
// Anything standing between the camera and the action melts away, so nothing ever blocks a view.
const SEE_V = "varying vec3 vSeeW;\n", SEE_F = `varying vec3 vSeeW; uniform vec3 uFocus; uniform float uSee;
float seeDither(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(.06711056, .00583715)))); }
void seeThrough(){ vec3 ab = uFocus - cameraPosition; float t = dot(vSeeW - cameraPosition, ab) / dot(ab, ab), lim = min(.72, 1. - 1.1 / length(ab)) + max(0., uSee - 1.) * .6;
  if (uSee > .01 && t < lim && vSeeW.y > .12) { float d = length(vSeeW - (cameraPosition + ab * clamp(t, 0., 1.))); float R = mix(.50, 1.05, clamp(t, 0., 1.)) ;
    float a = smoothstep(R, R * .62, d) * smoothstep(lim, lim - .08, t) * min(1., uSee); if (a > seeDither(gl_FragCoord.xy) + .02) discard; } }
`;
export function see(m, extra = null, key = "") {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, sh, r);
    sh.uniforms.uFocus = U.focus; sh.uniforms.uSee = U.see; sh.uniforms.uTime = U.time;
    sh.vertexShader = SEE_V + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 sw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        sw = instanceMatrix * sw;
      #endif
      vSeeW = (modelMatrix * sw).xyz; }`);
    sh.fragmentShader = SEE_F + sh.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nseeThrough();");
    if (extra) extra(sh);
  };
  m.customProgramCacheKey = () => "see" + key + (m.userData.key || "");
  return m;
}

// ---------- painted street materials ----------
const BAKE = `precision highp float; varying vec2 vUv; uniform int kind; uniform int pass; uniform float px;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
vec2 h2(vec2 p){ return vec2(h1(p + 1.7), h1(p + 91.3)); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  #define H(o) h1(mod(i + o, per) + per)
  return mix(mix(H(vec2(0,0)), H(vec2(1,0)), f.x), mix(H(vec2(0,1)), H(vec2(1,1)), f.x), f.y); }
float fbm(vec2 u, float s, int o){ float a = .5, r = 0., n = 0.; for (int i = 0; i < 7; i++) { if (i >= o) break; r += a * vn(u * s, s); n += a; a *= .5; s *= 2.; } return r / n; }
float vor(vec2 u, float s, out float edge){ vec2 p = u * s, i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = h2(mod(i + g, s) + s); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } edge = b - a; return a; }
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// height, plus colour (rgb), roughness, cavity
float shade(vec2 u, out vec3 c, out float ro, out float ao){
  float h = 0.; c = vec3(1.); ro = .9; ao = 1.;
  if (kind == 0) { // Belgian block
    float rows = 12., cols = 8.; float r = floor(u.y * rows); float off = mod(r, 2.) * .5 + (h1(vec2(r, 3.)) - .5) * .18; vec2 q = vec2(u.x * cols + off, u.y * rows); vec2 id = vec2(mod(floor(q.x), cols), mod(r, rows)); vec2 f = fract(q) - .5; vec2 j = (h2(id + 5.) - .5) * vec2(.06, .10);
    float asp = rows / cols; vec2 pp = vec2((f.x + j.x * .6) * asp, f.y + j.y * .5); float n = fbm(u, 24., 5); float d = rbox(pp, vec2(asp * .5 - .075, .5 - .085) - j * .15, .19) + (n - .5) * .09;
    float top = smoothstep(.03, -.22, d); float rnd = h1(id + 17.); float worn = fbm(u + .3, 40., 4);
    h = top * (.62 + .25 * rnd) + (worn - .5) * .20 * top + dot(f, h2(id + 9.) - .5) * .22 * top + (fbm(u, 60., 3) - .5) * .10 * (1. - top);
    vec3 st = mix(vec3(.50, .51, .54), vec3(.74, .70, .66), rnd); st = mix(st, vec3(.60, .50, .45), step(.86, h1(id + 41.)) * .7); st *= .70 + .55 * worn; 
    c = mix(vec3(.15, .14, .135) * (.6 + n), st, smoothstep(.0, .5, top)); ao = mix(.35, 1., smoothstep(0., .65, top)); ro = mix(.36, .50 + .28 * worn, smoothstep(0., .6, top)) - .16 * smoothstep(.52, .70, fbm(u + .5, 4., 3));
  } else if (kind == 1) { // asphalt, still wet from the rain
    float e; vor(u, 64., e); float ag = smoothstep(.0, .22, e); float g2 = fbm(u, 90., 3), big = fbm(u, 4., 4), e2, w = fbm(u + 7., 8., 4); vor(u + (w - .5) * .10, 5., e2); float crack = smoothstep(.030, .006, e2) * smoothstep(.45, .62, fbm(u + 3., 3., 3));
    float puddle = smoothstep(.545, .66, big + (g2 - .5) * .05); h = (ag * .45 + g2 * .55) * (1. - puddle * .97) - crack * 1.1; vec3 a = vec3(.60, .60, .62) * (.55 + .6 * g2) + step(.93, h1(floor(u * 160.))) * .16; c = mix(a, a * .42, puddle) * (1. - crack * .7) * (.80 + .4 * w); ro = mix(.66 - .16 * w, .045, puddle); ao = 1. - crack * .7;
  } else if (kind == 2) { // sidewalk flags
    vec2 f = fract(u * 2.); vec2 id = floor(u * 2.); float ed = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); float jt = smoothstep(.006, .016, ed); float n = fbm(u, 48., 5), b = fbm(u, 5., 5), s = h1(id + 3.); float e; vor(u, 90., e); float gum = 0.; for (int i = 0; i < 9; i++) { vec2 g = h2(vec2(float(i), 7.)); gum = max(gum, smoothstep(.0105, .0075, length(u - g))); }
    h = jt * .75 + (n - .5) * .22 * jt - gum * .05; c = vec3(.78, .77, .74) * (.74 + .20 * s) * (.72 + .5 * b) * (.86 + .28 * n) * mix(.45, 1., jt); c = mix(c, vec3(.18), gum * .8); ro = .72 - .42 * smoothstep(.50, .70, b); ao = mix(.5, 1., jt);
  } else if (kind == 3) { // brick
    float rows = 12., cols = 4.; float r = floor(u.y * rows); vec2 q = vec2(u.x * cols + mod(r, 2.) * .5, u.y * rows); vec2 id = vec2(mod(floor(q.x), cols), r); vec2 f = fract(q) - .5; float asp = rows / cols; vec2 pp = vec2(f.x * asp, f.y); float n = fbm(u, 48., 5); float d = rbox(pp, vec2(asp * .5 - .075, .5 - .085), .05) + (n - .5) * .05; float top = smoothstep(.02, -.05, d); float s = h1(id + 11.);
    h = top * (.8 + .16 * s) + (n - .5) * .25; vec3 bk = mix(vec3(.80, .74, .70), vec3(1., .96, .92), s); bk = mix(bk, vec3(.48, .42, .42), step(.90, h1(id + 77.)) * .75); bk *= .68 + .6 * n; c = mix(vec3(.62, .60, .57) * (.55 + .7 * n), bk, top); float soot = fbm(u + 2., 3., 4); c *= .72 + .42 * soot; ro = .90 - .08 * top; ao = mix(.6, 1., top);
  } else if (kind == 4) { // cut stone
    float rows = 4., cols = 2.; float r = floor(u.y * rows); vec2 q = vec2(u.x * cols + mod(r, 2.) * .5, u.y * rows); vec2 id = vec2(mod(floor(q.x), cols), r); vec2 f = fract(q); float ed = min(min(f.x, 1. - f.x) * 1.0, min(f.y, 1. - f.y) * .5); float jt = smoothstep(.006, .02, ed); float n = fbm(u, 32., 6), b = fbm(vec2(u.x, u.y * .25), 6., 5); h = jt * .8 + (n - .5) * .16; c = vec3(.94, .91, .85) * (.80 + .16 * h1(id)) * (.76 + .34 * b) * (.88 + .24 * n) * mix(.55, 1., jt); ro = .84; ao = mix(.55, 1., jt);
  } else if (kind == 5) { // roll down gate
    float s = u.y * 12.; h = pow(abs(sin(s * 3.14159)), .6); float n = fbm(u, 24., 4); c = vec3(.86) * (.72 + .4 * n) * (.65 + .4 * h); ro = .42 + .25 * n; ao = .6 + .4 * h;
  } else if (kind == 6) { // planks
    float s = u.x * 5.; float id = floor(s), f = fract(s); float jt = smoothstep(.0, .03, min(f, 1. - f)); float n = fbm(vec2(u.x * 1., u.y * .12 + h1(vec2(id, 2.))), 40., 5); h = jt * .8 + (n - .5) * .3; c = vec3(.9, .8, .68) * (.55 + .3 * h1(vec2(id, 9.)) + .5 * n) * mix(.35, 1., jt); ro = .72; ao = mix(.5, 1., jt);
  } else { // tile floor
    vec2 f = fract(u * 6.); float ed = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); float jt = smoothstep(.015, .04, ed); float ck = mod(floor(u.x * 6.) + floor(u.y * 6.), 2.); h = jt; c = mix(vec3(.28), mix(vec3(.95), vec3(.42), ck), jt); ro = .22; ao = 1.;
  }
  return h; }
void main(){ vec3 c; float ro, ao; float h = shade(vUv, c, ro, ao);
  if (pass == 0) { gl_FragColor = vec4(clamp(c, 0., 1.), 1.); return; }
  if (pass == 2) { gl_FragColor = vec4(ao, clamp(ro, .03, 1.), 0., 1.); return; }
  vec3 c2; float a, b; float hx = shade(vUv + vec2(px, 0.), c2, a, b), hy = shade(vUv + vec2(0., px), c2, a, b);
  float k = kind == 0 ? 5.2 : kind == 1 ? 2.6 : kind == 2 ? 2.4 : kind == 3 ? 4.2 : kind == 4 ? 3.0 : kind == 5 ? 5. : 3.; vec3 n = normalize(vec3((h - hx) * k * (.00098 / px), (h - hy) * k * (.00098 / px), 1.)); gl_FragColor = vec4(n * .5 + .5, 1.); }`;
export const tex = {};
export function bakeTextures(renderer, scale = 1) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ uniforms: { kind: { value: 0 }, pass: { value: 0 }, px: { value: 0 } }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: BAKE, depthTest: false, depthWrite: false, toneMapped: false });
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  [["cobble", 1024], ["asphalt", 1024], ["walk", 1024], ["brick", 1024], ["stone", 512], ["gate", 256], ["wood", 256], ["tile", 256]].forEach(([n, size], k) => {
    const s = Math.max(256, size * scale), out = {}; m.uniforms.kind.value = k; m.uniforms.px.value = 1 / s;
    ["map", "normalMap", "orm"].forEach((slot, p) => {
      const rt = new THREE.WebGLRenderTarget(s, s, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: aniso });
      m.uniforms.pass.value = p; renderer.setRenderTarget(rt); renderer.render(sc, cam); out[slot] = rt.texture;
    });
    tex[n] = out;
  });
  renderer.setRenderTarget(null); m.dispose();
}
export function texMat(name, opt = {}) {
  const t = tex[name];
  return see(new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, aoMap: t.orm, aoMapIntensity: .9, metalness: 0, roughness: 1, vertexColors: true, ...opt }));
}

// ---------- sky ----------
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.time, uMood: U.mood = { value: new THREE.Vector3(0, 0, 0) }, uCoin: U.moonCoin = { value: 0 }, uGlyph: U.glyph = { value: null }, uNear: U.moonNear = { value: 0 } },
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }",
    fragmentShader: `precision highp float; varying vec3 vD; uniform float uTime, uCoin, uNear; uniform vec3 uMood; uniform sampler2D uGlyph;
      float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 zen = vec3(.010, .020, .060), mid = vec3(.045, .070, .165), hor = vec3(.36, .20, .20);
        vec3 c = mix(mid, zen, smoothstep(.10, .75, y)); c = mix(hor, c, smoothstep(-.02, .30, y)); c += vec3(.30, .14, .04) * exp(-y * 14.) * (.7 + .3 * d.x);
        vec3 M = normalize(vec3(.42, .50, -.76)); float md = dot(d, M); 
        vec3 p = d / max(d.y + .12, .06); float cl = 0., a = .5; vec3 q = vec3(p.xz * .9 + uTime * .004, 1.); for (int i = 0; i < 5; i++) { cl += a * n(q); q *= 2.03; a *= .5; } cl = smoothstep(.44, .80, cl) * smoothstep(.02, .22, y);
        vec3 s = floor(d * 190.); float st = step(.9972, h(s)) * smoothstep(.12, .5, y) * (.5 + .5 * sin(uTime * 2. + h(s + 3.) * 40.)); st *= 1. - smoothstep(.975, .988, md); c += st * vec3(.8, .85, 1.) * .8 * (1. - cl);
        c = mix(c, vec3(.17, .15, .20) + vec3(.30, .16, .09) * exp(-y * 5.), cl * .55); c += vec3(.55, .60, .75) * pow(max(md, 0.), 60.) * .35 * (1. - cl * .5);
        float disc = smoothstep(.99895, .99920, md); vec3 mp = (d - M) * 40.; float cr = .82 + .25 * n(mp * 3. + 5.) - .18 * n(mp * 7.); c = mix(c, vec3(2.0, 1.92, 1.72) * cr * mix(1., .30, uNear), disc * (1. - cl * .55)); if (uCoin > .001 && md > .9985) { vec3 rt = normalize(cross(M, vec3(0., 1., 0.))), up = cross(rt, M); vec2 mu = vec2(dot(d, rt), dot(d, up)) / .040; float g = texture2D(uGlyph, clamp(mu * .5 + .5, 0., 1.)).r * step(length(mu), .97); c = mix(c, vec3(1.35, .60, .05) * mix(1., .72, uNear), g * uCoin * .97); } c = mix(c, c * uMood * 2.4 + uMood * .06, clamp(length(uMood), 0., .75)); gl_FragColor = vec4(c, 1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 40, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

// ---------- the final picture: soft glow, film colour, gentle vignette ----------
const FS_V = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
export class Post {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const sm = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS_V, fragmentShader: "precision highp float; varying vec2 vUv;\n" + f, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = sm({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(14.)); if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.75, 1.9, l); c /= 1. + l * .12; } return c; }
      void main(){ gl_FragColor = vec4(s(vec2(0.)) * .25 + (s(vec2(1.,1.)) + s(vec2(-1.,1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,-1.))) * .1875, 1.); }`);
    this.up = sm({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); c += texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px * vec2(1., 1.)).rgb; c += 2. * (texture2D(t, vUv + px * vec2(1., 0.)).rgb + texture2D(t, vUv + px * vec2(-1., 0.)).rgb + texture2D(t, vUv + px * vec2(0., 1.)).rgb + texture2D(t, vUv + px * vec2(0., -1.)).rgb); c += 4. * texture2D(t, vUv).rgb; gl_FragColor = vec4(c / 16., 1.); }`);
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.mix = sm({ t: { value: null }, b: { value: null }, uTime: U.time, grade: { value: new THREE.Vector4(0, 0, 0, 0) }, asp: { value: 1 }, fade: { value: 0 }, frost: { value: 0 } }, `uniform sampler2D t, b; uniform float uTime, asp, fade, frost; uniform vec4 grade;
      vec3 aces(vec3 v){ v = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777) * v; vec3 a = v * (v + .0245786) - .000090537, q = v * (.983729 * v + .4329510) + .238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * (a / q), 0., 1.); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec2 u = vUv, c = u - .5; float r2 = dot(c, c); vec3 col; col.r = texture2D(t, u + c * r2 * .006).r; col.g = texture2D(t, u).g; col.b = texture2D(t, u - c * r2 * .006).b; col += texture2D(b, u).rgb * .26;
        col *= 1.22; col = aces(col); float l = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(l), col, 1.10); col = mix(col, col * col * (3. - 2. * col), .22); col += vec3(-.006, .001, .012) * (1. - l) ; col = mix(col, grade.rgb * (l * 1.3 + .04), grade.a);
        if (frost > .01) { vec2 q = u * vec2(asp, 1.) * 26.; vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); float n = mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); float cr = abs(sin(q.x * 1.7 + n * 5.) * cos(q.y * 1.3 + n * 7.)); float e = smoothstep(.16, .46, r2 * 1.5 + (n - .5) * .12 - cr * .05); col = mix(col, vec3(.74, .90, 1.), e * frost * .85); }
        col *= 1. - smoothstep(.22, .95, r2 * 1.55) * .55; col = pow(max(col, 0.), vec3(1. / 2.2)); col += (h(u * 917. + fract(uTime)) - .5) * .018; gl_FragColor = vec4(col * (1. - fade), 1.); }`);
    this.levels = 5;
  }
  size(w, h, samples) {
    for (const k of ["hdr", ...(this.ch || []).map((_, i) => "x" + i)]) if (this[k]) this[k].dispose();
    (this.ch || []).forEach(c => c.dispose());
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.hdr = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples }); this.ch = []; let a = w, b = h;
    for (let i = 0; i < this.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.ch.push(new THREE.WebGLRenderTarget(a, b, o)); }
    this.mix.uniforms.asp.value = w / h;
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r, ac = r.autoClear; r.setRenderTarget(this.hdr); r.render(scene, camera);
    let src = this.hdr; const d = this.down.uniforms;
    this.ch.forEach((c, i) => { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.pass(this.down, c); src = c; });
    r.autoClear = false; const u = this.up.uniforms;
    for (let i = this.ch.length - 1; i > 0; i--) { u.t.value = this.ch[i].texture; u.px.value.set(1 / this.ch[i].width, 1 / this.ch[i].height); this.pass(this.up, this.ch[i - 1]); }
    r.autoClear = ac; const m = this.mix.uniforms; m.t.value = this.hdr.texture; m.b.value = this.ch[0].texture; this.pass(this.mix, null);
  }
}
