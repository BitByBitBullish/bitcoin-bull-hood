// True 3D hood: street, buildings, statue, carts, court, Yonkers corner.
import * as THREE from "three";
import { mat, bb, U, COL, bitcoinTexture } from "./bull.js";

export const solids = [];   // {x,z,r} circles the player cannot enter
export const clickables = []; // meshes with userData.spot
function solid(x, z, r) { solids.push({ x, z, r }); }
function box(w, h, d, color, x, y, z, rough = 0.85, metal = 0.02) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough, metal));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, color, x, y, z, seg = 14, rough = 0.7, metal = 0.1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, rough, metal));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function sph(r, color, x, y, z, sx = 1, sy = 1, sz = 1, rough = 0.6, metal = 0.1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat(color, rough, metal));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function canvasTex(w, h, draw) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function sign(text, w, bg = "#14100c", fg = "#ffd27a", sub = null) {
  const h = w * (sub ? 0.34 : 0.24);
  const tex = canvasTex(1024, Math.round(1024 * h / w), (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle";
    let size = H * (sub ? 0.42 : 0.52);
    c.font = `900 ${size}px Arial, sans-serif`;
    while (c.measureText(text).width > W - 70 && size > 18) { size -= 6; c.font = `900 ${size}px Arial, sans-serif`; }
    c.fillText(text, W / 2, sub ? H * 0.34 : H / 2);
    if (sub) { c.font = `800 ${H * 0.26}px Arial, sans-serif`; c.fillText(sub, W / 2, H * 0.74); }
  });
  const g = new THREE.Group();
  const matS = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matS);
  front.position.z = 0.03; front.castShadow = true;
  const back = front.clone(); back.rotation.y = Math.PI; back.position.z = -0.03;
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat(0x1a140c, 0.85, 0.02));
  board.castShadow = true;
  g.add(board, front, back);
  return g;
}
function windowTex(base, litRatio = 0.45) {
  return canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
      const lit = Math.random() < litRatio;
      c.fillStyle = lit ? "#ffd98a" : "#1b2438";
      c.fillRect(28 + x * 80, 26 + y * 60, 46, 36);
      c.strokeStyle = "rgba(0,0,0,0.55)"; c.lineWidth = 4; c.strokeRect(28 + x * 80, 26 + y * 60, 46, 36);
      c.beginPath(); c.moveTo(51 + x * 80, 26 + y * 60); c.lineTo(51 + x * 80, 62 + y * 60); c.stroke();
    }
  });
}
function building(w, h, d, color, x, z, rotY = 0) {
  const tex = windowTex(color); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, Math.round(w / 7)), Math.max(1, Math.round(h / 9)));
  const side = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  const roof = mat(0x11141f, 0.95, 0);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roof, roof, side, side]);
  m.position.set(x, h / 2, z); m.rotation.y = rotY; m.castShadow = true; m.receiveShadow = true;
  return m;
}
function awning(w, c1, c2) {
  const tex = canvasTex(256, 128, (c, W, H) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? c1 : c2; c.fillRect(i * W / 8, 0, W / 8, H); }
  });
  tex.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 1.7),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }));
  m.rotation.x = 0.42; m.castShadow = true;
  return m;
}
export function person(shirt, pants, skin = 0x8a5a34, hat = null) {
  const g = new THREE.Group();
  g.add(cyl(0.21, 0.26, 0.78, shirt, 0, 1.12, 0));                 // torso
  g.add(sph(0.21, skin, 0, 1.74, 0));                               // head
  for (const s of [-1, 1]) {
    g.add(cyl(0.075, 0.065, 0.68, shirt, s * 0.33, 1.12, 0));       // arms
    g.add(sph(0.075, skin, s * 0.33, 0.74, 0));
    g.add(cyl(0.1, 0.085, 0.78, pants, s * 0.13, 0.39, 0));         // legs
    g.add(box(0.17, 0.09, 0.3, 0x1a1a1a, s * 0.13, 0.045, 0.05));  // shoes
    const eye = sph(0.028, 0x140a02, s * 0.075, 1.78, 0.19); eye.castShadow = false; g.add(eye);
  }
  if (hat) { g.add(cyl(0.3, 0.32, 0.05, hat, 0, 1.9, 0)); g.add(cyl(0.2, 0.22, 0.16, hat, 0, 1.98, 0)); }
  return g;
}
function cart(color, canopy1, canopy2, signText, signBg, goods) {
  const g = new THREE.Group();
  g.add(box(2.6, 1.05, 1.3, color, 0, 0.85, 0));
  g.add(box(2.8, 0.1, 1.5, 0xe8e2d2, 0, 1.42, 0));
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 24), mat(0x222222, 0.8, 0.1));
    wheel.position.set(s * 1.05, 0.42, 0.72); wheel.castShadow = true; g.add(wheel);
    g.add(cyl(0.05, 0.05, 1.5, 0x555555, s * 1.25, 2.1, 0.55, 8, 0.4, 0.7));
    g.add(cyl(0.05, 0.05, 1.5, 0x555555, s * 1.25, 2.1, -0.55, 8, 0.4, 0.7));
  }
  const can = awning(3.1, canopy1, canopy2); can.position.set(0, 2.95, 0); can.scale.z = 1.35; g.add(can);
  const s = sign(signText, 2.7, signBg, "#ffffff"); s.position.set(0, 2.35, 0.72); g.add(s);
  if (goods) goods(g);
  return g;
}
function lamp(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(cyl(0.07, 0.1, 4.4, 0x1c1f26, 0, 2.2, 0, 10, 0.5, 0.6));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc46b, emissiveIntensity: 2.2 }));
  bulb.position.y = 4.55; g.add(bulb);
  const glow = new THREE.PointLight(0xffc46b, 14, 13, 1.8); glow.position.y = 4.5; g.add(glow);
  solid(x, z, 0.35);
  return g;
}
// Bronze Charging Bull statue, head down, facing +z
export function chargingBull() {
  const g = new THREE.Group();
  const bronze = (c) => mat(c, 0.32, 0.85);
  const B = 0x8a5a24, BD = 0x5f3c14, BL = 0xc98d3e;
  const plinth = cyl(2.5, 2.8, 0.55, 0x3a3f4a, 0, 0.27, 0, 28, 0.9, 0.05); g.add(plinth);
  const bodyM = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), bronze(B));
  bodyM.scale.set(1.05, 1.0, 2.05); bodyM.position.set(0, 2.15, -0.25); bodyM.castShadow = true; g.add(bodyM);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), bronze(BL));
  hump.scale.set(1.0, 0.95, 1.15); hump.position.set(0, 2.75, 0.85); hump.castShadow = true; g.add(hump);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 18), bronze(B));
  rump.scale.set(1.02, 1.0, 1.0); rump.position.set(0, 2.3, -1.75); rump.castShadow = true; g.add(rump);
  // head lowered, charging
  const head = new THREE.Group(); head.position.set(0, 1.55, 1.95); head.rotation.x = 0.5; g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 18), bronze(B));
  skull.scale.set(0.95, 0.9, 1.15); skull.castShadow = true; head.add(skull);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), bronze(BD));
  muzzle.scale.set(0.95, 0.8, 1.0); muzzle.position.set(0, -0.28, 0.72); muzzle.castShadow = true; head.add(muzzle);
  for (const s of [-1, 1]) {
    head.add(sph(0.09, 0x2a1a08, s * 0.24, -0.3, 1.14));
    head.add(sph(0.09, 0x1c1005, s * 0.5, 0.22, 0.52));            // eye
    const ear = sph(0.3, BD, s * 0.78, 0.28, -0.15, 1.25, 0.5, 0.7); ear.material = bronze(BD); head.add(ear);
    // big curved horn
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push(new THREE.Vector3(s * (0.55 + Math.sin(t * 1.9) * 1.15), 0.45 + t * t * 1.25, -0.1 + Math.sin(t * Math.PI) * 0.25));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const hornGeo = new THREE.TubeGeometry(curve, 32, 1, 10, false);
    const pos = hornGeo.attributes.position, p = new THREE.Vector3(), cen = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, Math.floor(i / 11) / 32);
      curve.getPointAt(t, cen);
      p.fromBufferAttribute(pos, i).sub(cen).multiplyScalar(0.17 * (1 - t * 0.82)).add(cen);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    hornGeo.computeVertexNormals();
    const horn = new THREE.Mesh(hornGeo, bronze(BL)); horn.castShadow = true; head.add(horn);
  }
  // legs in charge pose
  const legPose = [
    { x: -0.62, z: 1.05, rz: 0.5 }, { x: 0.62, z: 0.75, rz: -0.35 },
    { x: -0.66, z: -1.7, rz: -0.45 }, { x: 0.66, z: -1.95, rz: 0.55 }
  ];
  for (const L of legPose) {
    const leg = new THREE.Group(); leg.position.set(L.x, 1.85, L.z); leg.rotation.x = L.rz;
    const upper = cyl(0.3, 0.2, 1.15, B, 0, -0.55, 0, 14, 0.32, 0.85); upper.material = bronze(B); leg.add(upper);
    const lower = cyl(0.17, 0.13, 1.0, BD, 0, -1.45, 0.12, 12, 0.32, 0.85); lower.material = bronze(BD); leg.add(lower);
    leg.add(box(0.34, 0.22, 0.52, 0x3a2410, 0, -1.95, 0.22));
    g.add(leg);
  }
  // tail up curved with tuft
  const tailPts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    tailPts.push(new THREE.Vector3(Math.sin(t * 2.4) * 0.35, 2.7 + Math.sin(t * Math.PI * 0.85) * 1.5 - t * 0.7, -2.55 - Math.sin(t * Math.PI) * 0.55));
  }
  const tailCurve = new THREE.CatmullRomCurve3(tailPts);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.09, 8), bronze(BD));
  tail.castShadow = true; g.add(tail);
  g.add(sph(0.24, 0x3a2410, tailPts[12].x, tailPts[12].y - 0.25, tailPts[12].z, 0.8, 1.5, 0.8));
  return g;
}

export function buildWorld(scene) {
  const refs = {};
  // sky, stars, moon
  scene.background = new THREE.Color(0x0a1024);
  scene.fog = new THREE.Fog(0x0a1024, 55, 130);
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2, e = 0.25 + Math.random() * 1.2, r = 115;
    sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcdd8ff, size: 0.55, fog: false })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xf4ecd2, fog: false }));
  moon.position.set(52, 44, -95); moon.lookAt(0, 4, 0); scene.add(moon);

  // ground: cobblestone plaza + asphalt street + sidewalks
  const cobble = canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = "#232733"; c.fillRect(0, 0, W, H);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = 42 + Math.random() * 26;
      c.fillStyle = `rgb(${v},${v + 4},${v + 14})`;
      c.beginPath(); c.roundRect(x * 64 + 4 + (y % 2) * 18 - 9, y * 64 + 4, 56, 56, 14); c.fill();
    }
  });
  cobble.wrapS = cobble.wrapT = THREE.RepeatWrapping; cobble.repeat.set(16, 11);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(62, 42),
    new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.95 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0, 1); plaza.receiveShadow = true; scene.add(plaza);
  const asphalt = box(62, 0.06, 7, 0x191c24, 0, 0.03, 17.5, 0.98, 0); scene.add(asphalt);
  for (let x = -28; x <= 28; x += 4) scene.add(box(2.0, 0.02, 0.28, 0xf7c948, x, 0.075, 17.5, 0.8, 0));
  for (const z of [-10.5, 13.2]) scene.add(box(62, 0.14, 2.6, 0x3d4353, 0, 0.07, z, 0.95, 0));

  // perimeter skyline
  const skyCols = ["#232b42", "#2a2340", "#1e2a3a", "#33263a", "#24304a"];
  for (let i = 0; i < 15; i++) {
    const x = -52 + i * 7.4 + (Math.random() - 0.5) * 2, h = 17 + Math.random() * 22;
    scene.add(building(6.4, h, 6, skyCols[i % 5], x, -34 - Math.random() * 8));
  }
  for (let i = 0; i < 6; i++) {
    scene.add(building(6, 14 + Math.random() * 16, 6, skyCols[(i + 2) % 5], -40 - Math.random() * 6, -18 + i * 9, Math.PI / 2));
    scene.add(building(6, 14 + Math.random() * 16, 6, skyCols[(i + 1) % 5], 40 + Math.random() * 6, -18 + i * 9, Math.PI / 2));
  }

  // ---- Bitcoin Stock Exchange (north center) ----
  const ex = new THREE.Group(); ex.position.set(0, 0, -15); scene.add(ex);
  ex.add(box(17, 7.5, 5, 0x8d8271, 0, 3.75, -2.5, 0.9, 0.02));
  for (let i = 0; i < 7; i++) ex.add(cyl(0.42, 0.48, 6.4, 0xd8cfba, -7.2 + i * 2.4, 3.7, 1.1, 16, 0.75, 0.02));
  ex.add(box(17.6, 0.8, 4.6, 0xa79a80, 0, 7.3, -0.4, 0.85, 0.02));
  const pedShape = new THREE.Shape([new THREE.Vector2(-8.8, 0), new THREE.Vector2(8.8, 0), new THREE.Vector2(0, 2.9)]);
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 4.2, bevelEnabled: false }),
    mat(0xb3a487, 0.85, 0.02));
  ped.position.set(0, 7.7, -2.5); ped.castShadow = true; ex.add(ped);
  const btcTex = bitcoinTexture(256);
  const btcDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.22, 40), mat(COL.ORANGE, 0.4, 0.3));
  btcDisc.rotation.x = Math.PI / 2; btcDisc.position.set(0, 8.75, 1.85); ex.add(btcDisc);
  const btcFace = new THREE.Mesh(new THREE.CircleGeometry(1.24, 40),
    new THREE.MeshStandardMaterial({ map: btcTex, transparent: true, roughness: 0.4,
      emissive: 0xffffff, emissiveMap: btcTex, emissiveIntensity: 0.35 }));
  btcFace.position.set(0, 8.75, 1.98); ex.add(btcFace);
  const exSign = sign("BITCOIN STOCK EXCHANGE", 11.5, "#14100c", "#ffd27a");
  exSign.position.set(0, 6.55, 1.62); ex.add(exSign);
  for (let i = 0; i < 3; i++) ex.add(box(13 - i * 1.6, 0.28, 1.1, 0x6d6350, 0, 0.14 + i * 0.26, 2.6 - i * 0.55, 0.9, 0));
  ex.add(box(3.2, 4.6, 0.25, 0x2a1d0c, 0, 2.9, 0.12, 0.6, 0.2));
  const glowWin = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 0.9 });
  for (const wx of [-5.6, -3.2, 3.2, 5.6]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), glowWin);
    win.position.set(wx, 3.4, 0.06); ex.add(win);
  }
  solid(0, -13.4, 4.6); solid(-6.5, -13.4, 3); solid(6.5, -13.4, 3);
  refs.exchange = ex;

  // ---- Charging Bull statue plaza center ----
  const statue = chargingBull(); statue.position.set(0, 0, 1.5); statue.rotation.y = 0.55; statue.scale.setScalar(1.22); scene.add(statue);
  const stSign = sign("CHARGING BULL", 3.4, "#14100c", "#ffd27a", "WALL STREET");
  stSign.position.set(0, 0.62, 5.1); scene.add(stSign);
  scene.add(cyl(3.6, 3.8, 0.16, 0x2c3140, 0, 0.08, 1.5, 36, 0.95, 0));
  solid(0, 1.5, 3.1);
  refs.statue = statue;

  // ---- north row shops ----
  function shop(x, z, w, h, color, signText, signBg, awn1, awn2, rotY = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
    g.add(building(w, h, 5, color, 0, -2.5));
    g.children[g.children.length - 1].position.y = h / 2;
    const s = sign(signText, Math.min(w * 0.92, 8.5), signBg, "#ffffff");
    s.position.set(0, 3.6, 0.15); g.add(s);
    const aw = awning(w * 0.8, awn1, awn2); aw.position.set(0, 2.95, 0.75); g.add(aw);
    g.add(box(1.5, 2.5, 0.18, 0x20180e, -w * 0.22, 1.25, 0.1, 0.6, 0.15));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.34, 1.7), glowWin);
    win.position.set(w * 0.18, 1.45, 0.08); g.add(win);
    solid(x, z - 1.2, w * 0.42);
    return g;
  }
  refs.bodega = shop(-19, -11.5, 9, 10, "#3a2f4a", "BODEGA", "#123d22", "#1d6b3a", "#f2ead8");
  refs.pawn = shop(19, -11.5, 9, 10, "#4a3226", "PAWN SHOP", "#3d1414", "#8a2a2a", "#f2ead8");
  const pawnSub = sign("SHITCOINS → BITCOIN", 6.4, "#14100c", "#f7931a");
  pawnSub.position.set(19, 2.55, -11.3); scene.add(pawnSub);
  refs.records = shop(-24.5, 6, 8, 9, "#26324a", "YONKERS RECORDS", "#1a1440", "#4a3aff", "#f2ead8", Math.PI / 2);
  solid(-24.5, 6, 3.4);

  // trading cave + mural on north wall
  const cave = new THREE.Group(); cave.position.set(11.5, 0, -12.2); scene.add(cave);
  cave.add(box(7.5, 6.5, 2.2, 0x4a4238, 0, 3.25, -1.1, 0.98, 0));
  const caveMouth = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24, 0, Math.PI), mat(0x0a0806, 1, 0));
  caveMouth.position.set(0, 0.02, 0.06); cave.add(caveMouth);
  cave.add(box(4.2, 2.6, 0.1, 0x0a0806, 0, 1.3, 0.03, 1, 0));
  const chartTex = canvasTex(512, 300, (c, W, H) => {
    c.fillStyle = "#0c1420"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#39d353"; c.lineWidth = 9; c.beginPath();
    c.moveTo(20, H - 50);
    for (let i = 1; i <= 10; i++) c.lineTo(20 + i * (W - 50) / 10, H - 50 - i * i * 2.1 - Math.random() * 26);
    c.stroke();
    c.fillStyle = "#39d353"; c.font = "900 44px Arial"; c.fillText("BTC NUMBER GO UP", 24, 58);
  });
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.1),
    new THREE.MeshStandardMaterial({ map: chartTex, emissive: 0xffffff, emissiveMap: chartTex, emissiveIntensity: 0.55 }));
  chart.position.set(0, 2.5, 0.12); cave.add(chart);
  const caveSign = sign("TRADING DESK CAVE", 6.2, "#14100c", "#39d353");
  caveSign.position.set(0, 5.6, 0.15); cave.add(caveSign);
  solid(11.5, -12, 3.4); refs.cave = cave;

  const muralWall = box(8, 6.5, 1.6, 0x3c3648, -11.5, 3.25, -12.6, 0.95, 0); scene.add(muralWall);
  const muralTex = canvasTex(640, 480, (c, W, H) => {
    c.fillStyle = "#2c2740"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#f7931a"; c.beginPath(); c.arc(W / 2, H / 2 - 30, 120, 0, 7); c.fill();
    c.fillStyle = "#ffffff"; c.strokeStyle = "#ffffff"; c.lineWidth = 15;
    for (const dx of [-17, 7]) { c.beginPath(); c.moveTo(W / 2 + dx, H / 2 - 190); c.lineTo(W / 2 + dx, H / 2 + 130); c.stroke(); }
    c.font = "900 150px Arial"; c.textAlign = "center"; c.fillText("B", W / 2 + 5, H / 2 + 28);
    c.fillStyle = "#ffd27a"; c.font = "900 52px Arial"; c.fillText("BITCOIN ONLY", W / 2, H - 42);
    c.strokeStyle = "#39d353"; c.lineWidth = 10; c.beginPath();
    c.moveTo(30, H - 120); c.lineTo(180, H - 190); c.lineTo(300, H - 150); c.lineTo(470, H - 300); c.lineTo(610, H - 360); c.stroke();
  });
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.1),
    new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.85 }));
  mural.position.set(-11.5, 3.1, -11.75); scene.add(mural);
  solid(-11.5, -12.4, 3.4); refs.mural = mural;

  // ---- vendor carts (south plaza, facing north) ----
  function vendorCart(x, z, rotY, build, keeperShirt) {
    const g = build; g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
    const keeper = person(keeperShirt, 0x2a2f3a, 0x6e4526, 0x222222);
    keeper.position.set(x + Math.sin(rotY + Math.PI) * 1.25, 0, z + Math.cos(rotY + Math.PI) * 1.25);
    keeper.rotation.y = rotY; scene.add(keeper);
    solid(x, z, 1.7);
    return g;
  }
  refs.pizza = vendorCart(-9, 9.5, Math.PI, cart(0xb03a2a, "#b03a2a", "#f2ead8", "PIZZA • 5,000 SATS", "#5a1408", (g) => {
    const pie = cyl(0.62, 0.62, 0.09, 0xe8b45a, -0.6, 1.55, 0.1, 24, 0.8, 0); g.add(pie);
    for (let i = 0; i < 7; i++) g.add(cyl(0.11, 0.11, 0.05, 0xa02818, -0.6 + Math.cos(i * 2.4) * 0.36, 1.62, 0.1 + Math.sin(i * 2.4) * 0.36, 12, 0.8, 0));
    g.add(box(0.9, 0.12, 0.9, 0xd8c9a8, 0.75, 1.53, 0, 0.9, 0));
  }), 0xf2ead8);
  refs.water = vendorCart(-3.5, 10.5, Math.PI, cart(0x2266aa, "#2266aa", "#f2ead8", "WATER • BTC ONLY", "#0c2c4d", (g) => {
    for (let i = 0; i < 6; i++) {
      g.add(cyl(0.11, 0.13, 0.52, 0x9fd4ff, -0.9 + i * 0.36, 1.74, 0.15, 10, 0.25, 0.05));
      g.add(cyl(0.06, 0.06, 0.1, 0x2266aa, -0.9 + i * 0.36, 2.05, 0.15, 8, 0.5, 0));
    }
  }), 0xf7931a);
  refs.ices = vendorCart(6.5, 9.5, Math.PI, cart(0x1a8a9a, "#1a8a9a", "#f2ead8", "ITALIAN ICES", "#0c3d44", (g) => {
    const cols = [0xff5a8a, 0xffd23e, 0x3ec6ff];
    cols.forEach((col, i) => {
      g.add(cyl(0.2, 0.13, 0.42, 0xf2ead8, -0.7 + i * 0.7, 1.68, 0.15, 12, 0.7, 0));
      g.add(sph(0.21, col, -0.7 + i * 0.7, 1.95, 0.15, 1, 0.75, 1, 0.5, 0));
      const straw = cyl(0.03, 0.03, 0.55, 0xff2a6a, -0.62 + i * 0.7, 2.12, 0.15, 6, 0.6, 0);
      straw.rotation.z = -0.4; g.add(straw);
    });
  }), 0xffe28a);
  refs.banana = vendorCart(12.5, 6.5, Math.PI + 0.5, cart(0xc9a227, "#c9a227", "#3a2c08", "BANANAS • 500 SATS", "#3a2c08", (g) => {
    for (let b = 0; b < 4; b++) for (let i = 0; i < 3; i++) {
      const ban = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 8, 14, 2.0), mat(0xffd23e, 0.55, 0));
      ban.position.set(-0.9 + b * 0.6, 1.72, 0.1); ban.rotation.set(0.4, i * 0.7, 2.4);
      ban.castShadow = true; g.add(ban);
    }
  }), 0x39d353);

  // ---- Cee-lo table ----
  const ceelo = new THREE.Group(); ceelo.position.set(-10, 0, 2.5); scene.add(ceelo);
  ceelo.add(box(2.6, 0.16, 1.7, 0x14532d, 0, 0.95, 0, 0.9, 0));
  ceelo.add(box(2.3, 0.85, 1.4, 0x3a2410, 0, 0.45, 0, 0.9, 0));
  const clSign = sign("CEE-LO", 2.4, "#0c2c18", "#7dff9a", "4-5-6 WINS");
  clSign.position.set(0, 2.15, 0); ceelo.add(clSign);
  ceelo.add(cyl(0.05, 0.05, 1.3, 0x555555, -1.1, 1.55, 0, 8, 0.4, 0.7));
  ceelo.add(cyl(0.05, 0.05, 1.3, 0x555555, 1.1, 1.55, 0, 8, 0.4, 0.7));
  const banker = person(0x222222, 0x111111, 0x8a5a34, 0x39d353);
  banker.position.set(-10, 0, 0.9); banker.rotation.y = 0; scene.add(banker);
  refs.diceMeshes = [];
  const diceTex = (n) => canvasTex(128, 128, (c, W, H) => {
    c.fillStyle = "#f6f2e8"; c.fillRect(0, 0, W, H); c.fillStyle = "#14100c";
    const P = { 1: [[64, 64]], 2: [[36, 36], [92, 92]], 3: [[32, 32], [64, 64], [96, 96]],
      4: [[36, 36], [92, 36], [36, 92], [92, 92]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]],
      6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]] }[n];
    for (const [x, y] of P) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }
  });
  refs.diceTex = [1, 2, 3, 4, 5, 6].map(diceTex);
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshStandardMaterial({ map: refs.diceTex[i + 3], roughness: 0.5 }));
    d.position.set(-10.55 + i * 0.55, 1.19, 2.5); d.castShadow = true;
    scene.add(d); refs.diceMeshes.push(d);
  }
  solid(-10, 2.5, 1.6); refs.ceelo = ceelo;

  // ---- miner heaters ----
  const miners = new THREE.Group(); miners.position.set(-16, 0, 5.5); miners.rotation.y = 0.7; scene.add(miners);
  for (let i = 0; i < 3; i++) {
    const m = box(1.5, 1.1, 1.9, 0x2c3140, (i - 1) * 1.85, 0.62, 0, 0.5, 0.6); miners.add(m);
    const fan = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xf7931a, emissive: 0xf7931a, emissiveIntensity: 0.85 }));
    fan.position.set((i - 1) * 1.85, 0.68, 0.98); miners.add(fan);
    const hub = cyl(0.14, 0.14, 0.1, 0x14100c, (i - 1) * 1.85, 0.68, 1.0, 12, 0.5, 0.4);
    hub.rotation.x = Math.PI / 2; miners.add(hub);
  }
  const heat = new THREE.PointLight(0xff8a3a, 16, 10, 1.9); heat.position.set(0, 1.2, 1.8); miners.add(heat);
  const minerSign = sign("MINER HEATERS", 4.6, "#2c1408", "#ffb35c", "HOT HASH");
  minerSign.position.set(0, 2.5, 0.6); miners.add(minerSign);
  const bum1 = person(0x5a4a6a, 0x2a2a33, 0x6e4526, 0x333333); bum1.position.set(-14.6, 0, 7.6); bum1.rotation.y = -2.4; scene.add(bum1);
  const bum2 = person(0x4a5a3a, 0x2a2a33, 0xa8734a, null); bum2.position.set(-17.6, 0, 7.4); bum2.rotation.y = 2.7; scene.add(bum2);
  solid(-16, 5.5, 2.4); refs.miners = miners;

  // ---- subway entrance ----
  const sub = new THREE.Group(); sub.position.set(-20, 0, 11); sub.rotation.y = 0.5; scene.add(sub);
  sub.add(box(4.6, 0.5, 3.4, 0x232733, 0, 0.25, 0, 0.95, 0));
  for (let i = 0; i < 4; i++) sub.add(box(3.6, 0.22, 0.7, 0x39404f, 0, 0.12 + i * 0.01, 1.3 - i * 0.62, 0.95, 0));
  sub.add(box(3.6, 1.6, 0.2, 0x0a0c12, 0, 0.8, -1.55, 1, 0));
  for (const s of [-1, 1]) {
    sub.add(cyl(0.06, 0.06, 3.2, 0x1d6b3a, s * 2.1, 1.6, 1.2, 8, 0.5, 0.5));
    const rail = cyl(0.045, 0.045, 3.4, 0x9aa4b5, s * 2.1, 1.15, -0.2, 8, 0.35, 0.8);
    rail.rotation.x = Math.PI / 2 - 0.32; sub.add(rail);
  }
  const subSign = sign("SUBWAY", 3.8, "#0c2c18", "#7dff9a", "BTC TRAIN");
  subSign.position.set(0, 3.5, 1.2); sub.add(subSign);
  sub.add(cyl(0.07, 0.07, 3.4, 0x1d6b3a, 0, 1.7, 1.2, 8, 0.5, 0.5));
  solid(-20, 11, 2.4); refs.subway = sub;

  // ---- streetball court (east) ----
  const court = new THREE.Group(); scene.add(court);
  const courtFloor = box(11, 0.08, 10, 0x1e4d3a, 19.5, 0.04, 3.5, 0.95, 0); court.add(courtFloor);
  const lineMat = mat(0xf2ead8, 0.8, 0);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.85, 40), lineMat);
  ring.rotation.x = -Math.PI / 2; ring.position.set(19.5, 0.1, 3.5); court.add(ring);
  court.add(box(0.14, 0.02, 10, 0xf2ead8, 19.5, 0.1, 3.5, 0.8, 0));
  court.add(cyl(0.11, 0.14, 3.9, 0x39404f, 23.6, 1.95, 3.5, 12, 0.4, 0.7));
  court.add(box(0.12, 1.25, 1.9, 0xf2ead8, 23.35, 3.55, 3.5, 0.6, 0.05));
  court.add(box(0.06, 0.62, 0.85, 0xe4572e, 23.27, 3.35, 3.5, 0.6, 0.05));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 28), mat(0xe4572e, 0.4, 0.6));
  rim.rotation.x = Math.PI / 2; rim.position.set(22.95, 3.05, 3.5); rim.castShadow = true; court.add(rim);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.19, 0.42, 10, 3, true),
    new THREE.MeshBasicMaterial({ color: 0xf2ead8, wireframe: true, transparent: true, opacity: 0.85 }));
  net.position.set(22.95, 2.82, 3.5); court.add(net);
  const courtSign = sign("STREETBALL", 4.6, "#0c2c18", "#7dff9a");
  courtSign.position.set(19.5, 3.4, -1.2); court.add(courtSign);
  court.add(cyl(0.06, 0.06, 3.4, 0x39404f, 17.6, 1.7, -1.2, 8, 0.4, 0.7));
  court.add(cyl(0.06, 0.06, 3.4, 0x39404f, 21.4, 1.7, -1.2, 8, 0.4, 0.7));
  for (let i = 0; i < 3; i++) {
    const fan = person([0x2266aa, 0xb03a2a, 0xf2ead8][i], 0x2a2f3a, [0x6e4526, 0xa8734a, 0x8a5a34][i], null);
    fan.position.set(17 + i * 1.6, 0, 8.9); fan.rotation.y = Math.PI; scene.add(fan);
  }
  solid(23.6, 3.5, 0.5); refs.court = court;
  refs.hoop = new THREE.Vector3(22.95, 3.05, 3.5);

  // basketball
  const ballTex = canvasTex(256, 128, (c, W, H) => {
    c.fillStyle = "#e06a1e"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#2a1408"; c.lineWidth = 5;
    for (const x of [0, 64, 128, 192]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();
  });
  refs.ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.65 }));
  refs.ball.castShadow = true; refs.ball.position.set(18.4, 0.32, 4.6); scene.add(refs.ball);

  // ---- Yankee Stadium corner (northeast) ----
  const yank = new THREE.Group(); yank.position.set(25.5, 0, -12); yank.rotation.y = -0.6; scene.add(yank);
  yank.add(building(9, 7, 4, "#26324a", 0, -2));
  yank.children[yank.children.length - 1].position.y = 3.5;
  const yankSign = sign("YANKEE STADIUM", 7.6, "#0c1c3d", "#cfe0ff");
  yankSign.position.set(0, 5.4, 0.15); yank.add(yankSign);
  for (const s of [-1, 1]) {
    yank.add(cyl(0.09, 0.12, 9.5, 0x39404f, s * 4.6, 4.75, 0.6, 10, 0.4, 0.7));
    const bank = box(1.7, 1.0, 0.25, 0x222222, s * 4.6, 9.7, 0.6, 0.6, 0.4); yank.add(bank);
    for (let r = 0; r < 2; r++) for (let cc = 0; cc < 4; cc++) {
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
      bulb.position.set(s * 4.6 - 0.6 + cc * 0.4, 9.45 + r * 0.5, 0.74); yank.add(bulb);
    }
    const flood = new THREE.PointLight(0xdfeaff, 20, 22, 1.9);
    flood.position.set(s * 4.6, 9.5, 2.5); yank.add(flood);
  }
  solid(25.5, -12, 4); refs.yankee = yank;

  // ---- Yonkers corner: street signs, pitbull tribute, boombox ----
  const yonk = new THREE.Group(); yonk.position.set(-19, 0, 14.5); scene.add(yonk);
  const signDefs = [
    ["DMX WAY", "#14100c", "#ffd27a", 3.3, 0.35],
    ["MARY J. BLIGE BLVD", "#1a0c2c", "#e2b8ff", 2.75, -0.3],
    ["THE LOX CORNER", "#0c2c18", "#7dff9a", 2.2, 0.9]
  ];
  yonk.add(cyl(0.07, 0.09, 3.8, 0x39404f, 0, 1.9, 0, 10, 0.4, 0.7));
  for (const [text, bg, fg, y, ry] of signDefs) {
    const s = sign(text, 3.6, bg, fg); s.position.set(0, y, 0); s.rotation.y = ry; yonk.add(s);
  }
  const loxSub = sign("JADAKISS • STYLES P • SHEEK LOUCH", 4.6, "#0c2c18", "#c8ffd8");
  loxSub.position.set(0, 1.62, 0); loxSub.rotation.y = 0.9; yonk.add(loxSub);
  solid(-19, 14.5, 0.5);
  // pitbull statue on a plinth with gold chain collar + flowers
  const pit = new THREE.Group(); pit.position.set(-15.8, 0, 14.8); pit.rotation.y = 0.8; scene.add(pit);
  pit.add(cyl(1.05, 1.25, 0.7, 0x3a3f4a, 0, 0.35, 0, 20, 0.9, 0.05));
  const pitBody = sph(0.62, 0x6a6f7a, 0, 1.25, -0.1, 0.85, 0.9, 1.35, 0.45, 0.55); pit.add(pitBody);
  pit.add(sph(0.42, 0x767c88, 0, 1.72, 0.72, 1, 0.92, 1, 0.45, 0.55));
  pit.add(box(0.52, 0.34, 0.55, 0x5d626e, 0, 1.56, 1.12, 0.45, 0.55));
  pit.add(sph(0.09, 0x14100c, 0, 1.62, 1.42));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), mat(0x5d626e, 0.5, 0.5));
    ear.position.set(s * 0.27, 2.18, 0.62); ear.rotation.z = s * -0.25; ear.castShadow = true; pit.add(ear);
    pit.add(sph(0.055, 0x14100c, s * 0.17, 1.82, 1.08));
    pit.add(cyl(0.13, 0.11, 0.72, 0x6a6f7a, s * 0.34, 0.95, 0.55, 10, 0.45, 0.55));
    pit.add(cyl(0.15, 0.12, 0.72, 0x6a6f7a, s * 0.38, 0.95, -0.72, 10, 0.45, 0.55));
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 24), mat(COL.GOLD_LT, 0.3, 0.8));
  collar.position.set(0, 1.52, 0.55); collar.rotation.x = 1.15; pit.add(collar);
  const pitCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 24), mat(COL.ORANGE, 0.4, 0.3));
  pitCoin.rotation.x = Math.PI / 2 - 0.35; pitCoin.position.set(0, 1.14, 0.92); pit.add(pitCoin);
  const pitFace = new THREE.Mesh(new THREE.CircleGeometry(0.165, 24),
    new THREE.MeshStandardMaterial({ map: bitcoinTexture(128), transparent: true }));
  pitFace.position.set(0, 1.15, 0.955); pitFace.rotation.x = -0.35; pit.add(pitFace);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    pit.add(sph(0.13, [0xff5a8a, 0xffd23e, 0xffffff][i % 3], Math.cos(a) * 1.35, 0.14, Math.sin(a) * 1.35, 1, 0.8, 1, 0.7, 0));
  }
  const dmxSign = sign("DMX", 2.2, "#14100c", "#ffd27a", "REST IN PEACE");
  dmxSign.position.set(0, 0.45, 1.32); pit.add(dmxSign);
  solid(-15.8, 14.8, 1.5); refs.pitbull = pit;
  // boombox
  const boom = new THREE.Group(); boom.position.set(-22.5, 0, 11.5); boom.rotation.y = 1.1; scene.add(boom);
  boom.add(box(1.7, 1.0, 0.55, 0x22242e, 0, 0.75, 0, 0.5, 0.4));
  for (const s of [-1, 1]) {
    const spk = cyl(0.34, 0.34, 0.1, 0x11131a, s * 0.48, 0.75, 0.3, 20, 0.6, 0.3);
    spk.rotation.x = Math.PI / 2; boom.add(spk);
    const cone = cyl(0.16, 0.16, 0.12, 0xf7931a, s * 0.48, 0.75, 0.32, 16, 0.5, 0.3);
    cone.rotation.x = Math.PI / 2; boom.add(cone);
  }
  boom.add(box(0.55, 0.4, 0.08, 0x39404f, 0, 0.85, 0.3, 0.4, 0.5));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 20, Math.PI), mat(0x9aa4b5, 0.35, 0.8));
  handle.position.set(0, 1.28, 0); boom.add(handle);
  solid(-22.5, 11.5, 1.1); refs.boombox = boom;

  // ---- fire escape (west building) ----
  const fe = new THREE.Group(); fe.position.set(-26.5, 0, -3); fe.rotation.y = Math.PI / 2; scene.add(fe);
  fe.add(building(9, 13, 5, "#3a2c3c", 0, -2.5));
  fe.children[fe.children.length - 1].position.y = 6.5;
  for (let lvl = 0; lvl < 3; lvl++) {
    const y = 2.6 + lvl * 3.1;
    fe.add(box(6.4, 0.12, 1.3, 0x2c3140, 0, y, 0.75, 0.5, 0.7));
    for (let i = 0; i <= 10; i++) fe.add(cyl(0.03, 0.03, 1.0, 0x4a5265, -3.1 + i * 0.62, y + 0.5, 1.35, 6, 0.4, 0.8));
    fe.add(cyl(0.04, 0.04, 6.4, 0x4a5265, 0, y + 1.0, 1.35, 6, 0.4, 0.8)).children;
    const railTop = fe.children[fe.children.length - 1]; railTop.rotation.z = Math.PI / 2;
    if (lvl < 2) for (let sIdx = 0; sIdx < 6; sIdx++)
      fe.add(box(0.9, 0.08, 0.34, 0x39404f, -2.4 + sIdx * 0.85, y + 0.35 + sIdx * 0.48, 0.75, 0.5, 0.7));
  }
  const feSign = sign("FIRE ESCAPE", 3.6, "#2c1408", "#ffb35c");
  feSign.position.set(0, 1.7, 0.2); fe.add(feSign);
  solid(-26.5, -3, 3.2); refs.fireEscape = fe;

  // east building behind court + south backdrop buildings
  scene.add(building(8, 12, 6, "#2a3450", 28.5, 9, Math.PI / 2));
  scene.add(building(10, 11, 6, "#33263a", -14, 24.5));
  scene.add(building(10, 13, 6, "#24304a", 2, 25.5));
  scene.add(building(10, 10, 6, "#2c2a42", 17, 24.5));

  // lamps
  for (const [x, z] of [[-7, -6], [7, -6], [-13, 10], [13, 11], [-24, 2], [24, -4], [3.4, 12.5], [-19, -6], [16, -6]])
    scene.add(lamp(x, z));

  // ---- taxi on the south street ----
  const taxi = new THREE.Group();
  taxi.add(box(4.3, 0.85, 1.85, 0xf7c948, 0, 0.72, 0, 0.35, 0.25));
  taxi.add(box(2.3, 0.8, 1.7, 0xf7c948, -0.15, 1.5, 0, 0.35, 0.25));
  taxi.add(box(2.15, 0.62, 1.74, 0x16202e, -0.15, 1.52, 0, 0.2, 0.4));
  taxi.add(box(0.9, 0.34, 0.5, 0x14100c, -0.15, 2.08, 0, 0.5, 0.2));
  const taxiSign = sign("TAXI", 0.95, "#14100c", "#f7c948");
  taxiSign.position.set(-0.15, 2.08, 0.27); taxi.add(taxiSign);
  const taxiSign2 = taxiSign.clone(); taxiSign2.position.z = -0.27; taxiSign2.rotation.y = Math.PI; taxi.add(taxiSign2);
  for (const [wx, wz] of [[-1.45, 0.92], [1.45, 0.92], [-1.45, -0.92], [1.45, -0.92]]) {
    const wheel = cyl(0.42, 0.42, 0.3, 0x14161c, wx, 0.42, wz, 18, 0.85, 0.05);
    wheel.rotation.x = Math.PI / 2; taxi.add(wheel);
    const hub = cyl(0.18, 0.18, 0.32, 0x9aa4b5, wx, 0.42, wz, 12, 0.35, 0.8);
    hub.rotation.x = Math.PI / 2; taxi.add(hub);
  }
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
    hl.position.set(2.16, 0.78, s * 0.6); hl.rotation.y = Math.PI / 2; taxi.add(hl);
  }
  taxi.position.set(-14, 0, 18.4);
  scene.add(taxi); refs.taxi = taxi;

  // ---- Jamie Miner, pacing the south sidewalk ----
  const jamie = person(0x6a5a2a, 0x3a3325, 0xa8734a, 0x2a2a2a);
  const jamieSign = sign("LOOSIES FOR MEME COINS!", 2.5, "#3d1414", "#ffb3b3");
  jamieSign.position.set(0, 2.45, 0.1); jamie.add(jamieSign);
  jamie.add(cyl(0.035, 0.035, 0.9, 0x8a6a3a, 0, 1.95, 0.05, 6, 0.8, 0));
  scene.add(jamie); refs.jamie = jamie;

  return refs;
}
