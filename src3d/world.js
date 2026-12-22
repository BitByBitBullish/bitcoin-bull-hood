// True 3D hood: street, buildings, statue, carts, court, Yonkers corner.
import * as THREE from "three";
import { mat, bb, U, COL, bitcoinTexture } from "./bull.js";

export const solids = [];   // {x,z,r} circles the player cannot enter
export const clickables = []; // meshes with userData.spot
export const occluders = []; // signs, awnings, lamp poles: faded when blocking an interaction view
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
  w *= 0.8; // keep signs modest, no billboard clutter
  const h = w * (sub ? 0.34 : 0.24);
  const tex = canvasTex(1024, Math.round(1024 * h / w), (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle";
    let size = H * (sub ? 0.42 : 0.52);
    c.font = `900 ${size}px Arial, sans-serif`;
    while (c.measureText(text).width > W - 70 && size > 18) { size -= 6; c.font = `900 ${size}px Arial, sans-serif`; }
    c.fillText(text, W / 2, sub ? H * 0.34 : H / 2);
    if (sub) { let ss = H * 0.26; c.font = `800 ${ss}px Arial, sans-serif`;
      while (c.measureText(sub).width > W - 70 && ss > 14) { ss -= 4; c.font = `800 ${ss}px Arial, sans-serif`; }
      c.fillText(sub, W / 2, H * 0.74); }
  });
  const g = new THREE.Group();
  const matS = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matS);
  front.position.z = 0.03; front.castShadow = true;
  const back = front.clone(); back.rotation.y = Math.PI; back.position.z = -0.03;
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat(0x1a140c, 0.85, 0.02));
  board.castShadow = true;
  board.material = board.material.clone();
  g.add(board, front, back);
  g.userData.occluderR = Math.max(w, h) * 0.62;
  occluders.push(g);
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
  m.userData.occluderR = w * 0.55;
  occluders.push(m);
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
  g.userData.occluderR = 1.25; g.userData.occluderY = 2.4;
  occluders.push(g);
  return g;
}
// Bronze Charging Bull statue, head down, facing +z. Elongated profile
// modelled on the real Wall Street statue: long barrel body, shoulder hump,
// neck dropping to a lowered head, horns sweeping out and up, charge legs.
export function chargingBull() {
  const g = new THREE.Group();
  const bronze = (c) => mat(c, 0.3, 0.85);
  const B = 0x6e451a, BD = 0x3d2708, BL = 0xa8762f;
  const ell = (rx, ry, rz, c, x, y, z, rxr = 0) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 22), bronze(c));
    m.scale.set(rx, ry, rz); m.position.set(x, y, z); m.rotation.x = rxr;
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  // long barrel body, chest and rump (no round blobs: length dominates)
  ell(0.8, 0.92, 2.55, B, 0, 2.3, -0.35);
  ell(0.82, 0.98, 1.15, B, 0, 2.48, 1.0);          // shoulder mass
  ell(0.42, 0.36, 0.85, B, 0, 3.08, 0.7, 0.25);   // hump ridge
  ell(0.84, 0.94, 1.05, B, 0, 2.52, -2.05);          // rump
  ell(0.8, 0.72, 1.5, BD, 0, 1.62, -0.3);           // belly shadow mass
  // thick neck angling down-forward to the lowered head
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.25, 6, 18), bronze(B));
  neck.position.set(0, 1.95, 1.95); neck.rotation.x = 0.95; neck.castShadow = true; g.add(neck);
  ell(0.78, 0.85, 0.95, B, 0, 2.3, 1.55);
  // head: long skull, tapered muzzle, nostrils, eyes, ears, sweeping horns
  const head = new THREE.Group(); head.position.set(0, 1.28, 2.75); head.rotation.x = 0.42; g.add(head);
  const hell = (rx, ry, rz, c, x, y, z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), bronze(c));
    m.scale.set(rx, ry, rz); m.position.set(x, y, z); m.castShadow = true; head.add(m); return m;
  };
  hell(0.58, 0.62, 0.95, B, 0, 0.12, 0);            // skull
  hell(0.5, 0.42, 0.62, BL, 0, 0.48, -0.25);        // poll between horns
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.05, 18), bronze(BD));
  muzzle.rotation.x = Math.PI / 2 - 0.18; muzzle.position.set(0, -0.18, 0.85);
  muzzle.scale.x = 1.25; muzzle.castShadow = true; head.add(muzzle);
  hell(0.46, 0.34, 0.3, BD, 0, -0.3, 1.32);         // nose leather
  for (const sd of [-1, 1]) {
    hell(0.1, 0.08, 0.12, 0x241503, sd * 0.26, -0.28, 1.52);   // nostril
    hell(0.085, 0.085, 0.085, 0x1c1005, sd * 0.52, 0.3, 0.42); // eye
    const brow = hell(0.2, 0.1, 0.3, BD, sd * 0.5, 0.46, 0.4); brow.rotation.z = sd * 0.4;
    const ear = hell(0.42, 0.13, 0.24, BD, sd * 0.82, 0.32, -0.3); ear.rotation.z = sd * -0.35;
    // horn: out sideways first, then sweeping up to a point, like the real statue
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      pts.push(new THREE.Vector3(
        sd * (0.42 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * 1.28),
        0.52 + Math.pow(Math.max(0, t - 0.32) / 0.68, 1.6) * 1.5,
        -0.28 + Math.sin(t * Math.PI) * 0.34 - t * 0.1));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const hornGeo = new THREE.TubeGeometry(curve, 36, 1, 10, false);
    const pos = hornGeo.attributes.position, pv = new THREE.Vector3(), cen = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, Math.floor(i / 11) / 36);
      curve.getPointAt(t, cen);
      pv.fromBufferAttribute(pos, i).sub(cen).multiplyScalar(0.145 * (1 - t * 0.85)).add(cen);
      pos.setXYZ(i, pv.x, pv.y, pv.z);
    }
    hornGeo.computeVertexNormals();
    const horn = new THREE.Mesh(hornGeo, bronze(BL)); horn.castShadow = true; head.add(horn);
  }
  // legs: muscular upper, slim cannon, hoof; charge pose (fronts reaching, hinds driving)
  const legPose = [
    { x: -0.72, z: 1.35, rz: 0.55, bend: -0.5 }, { x: 0.68, z: 0.85, rz: -0.22, bend: 0.15 },
    { x: -0.7, z: -2.15, rz: -0.42, bend: 0.45 }, { x: 0.7, z: -2.5, rz: 0.5, bend: -0.4 }
  ];
  for (const L of legPose) {
    const leg = new THREE.Group(); leg.position.set(L.x, 1.95, L.z); leg.rotation.x = L.rz;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.85, 6, 14), bronze(B));
    upper.position.y = -0.55; upper.scale.z = 1.25; upper.castShadow = true; leg.add(upper);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), bronze(BD));
    knee.position.set(0, -1.18, 0.05); leg.add(knee);
    const lower = new THREE.Group(); lower.position.set(0, -1.18, 0.05); lower.rotation.x = L.bend; leg.add(lower);
    const cannon = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.72, 6, 12), bronze(BD));
    cannon.position.y = -0.42; cannon.castShadow = true; lower.add(cannon);
    const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), bronze(0x2a1a08));
    hoof.scale.set(1.05, 0.72, 1.4); hoof.position.set(0, -0.92, 0.1); hoof.castShadow = true; lower.add(hoof);
    g.add(leg);
  }
  // tail: slim, curving up over the rump with a tuft (never a screen-filling slab)
  const tailPts = [
    new THREE.Vector3(0, 3.25, -2.95), new THREE.Vector3(0.1, 4.05, -3.25),
    new THREE.Vector3(0.42, 4.55, -2.95), new THREE.Vector3(0.78, 4.62, -2.45),
    new THREE.Vector3(0.95, 4.35, -2.05)
  ];
  const tail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 30, 0.085, 8), bronze(BD));
  tail.castShadow = true; g.add(tail);
  ell(0.16, 0.3, 0.16, BD, 0.98, 4.18, -1.98);      // tuft
  // famous anatomy, polished bright by tourist hands
  for (const sx of [-0.3, 0.3]) ell(0.34, 0.44, 0.36, BL, sx, 1.28, -2.62);
  return g;
}

// Realistic ASIC bitcoin miner: long metal chassis, two front cooling fans
// with blades and grills, side vents, top handle, cable, status lights, label.
export const minerFans = [];
function asicMiner(label, bodyC = 0xb9bec6, accent = 0xf7931a) {
  const g = new THREE.Group();
  g.add(box(1.6, 1.0, 1.9, bodyC, 0, 0.56, 0, 0.38, 0.75));            // metal chassis
  g.add(box(1.66, 1.06, 0.08, 0x2a2e36, 0, 0.56, 0.96, 0.45, 0.6));    // front plate
  for (const fx of [-0.41, 0.41]) {                                     // two front fans
    const recess = cyl(0.35, 0.35, 0.06, 0x0c0e12, fx, 0.52, 1.0, 28, 0.6, 0.3);
    recess.rotation.x = Math.PI / 2; g.add(recess);
    const blades = new THREE.Group(); blades.position.set(fx, 0.52, 1.04);
    for (let b = 0; b < 7; b++) {
      const blade = box(0.13, 0.3, 0.02, 0x3d434e, 0, 0.17, 0, 0.5, 0.4);
      const holder = new THREE.Group(); holder.rotation.z = b * Math.PI * 2 / 7;
      blade.rotation.y = 0.55; holder.add(blade); blades.add(holder);
    }
    const hub = cyl(0.11, 0.11, 0.07, accent, 0, 0, 0.01, 18, 0.4, 0.5);
    hub.rotation.x = Math.PI / 2; blades.add(hub);
    g.add(blades); minerFans.push(blades);
    for (const r of [0.36, 0.27, 0.18]) {                               // protective grill rings
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 36),
        new THREE.MeshStandardMaterial({ color: 0xd7dbe2, roughness: 0.35, metalness: 0.8 }));
      ring.position.set(fx, 0.52, 1.09); g.add(ring);
    }
    for (let sp = 0; sp < 4; sp++) {                                    // grill spokes
      const spoke = box(0.03, 0.72, 0.02, 0xd7dbe2, fx, 0.52, 1.09, 0.35, 0.8);
      spoke.rotation.z = sp * Math.PI / 4; g.add(spoke);
    }
  }
  for (const sx of [-0.82, 0.82])                                       // side vents
    for (let v = 0; v < 6; v++)
      g.add(box(0.03, 0.07, 1.3, 0x22262e, sx, 0.28 + v * 0.12, -0.1, 0.5, 0.5));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.45, metalness: 0.6 }));
  handle.position.set(0, 1.06, 0.35); g.add(handle);                    // top carry handle
  const cablePts = [new THREE.Vector3(0.55, 0.75, -0.95), new THREE.Vector3(0.85, 0.45, -1.35),
    new THREE.Vector3(0.7, 0.08, -1.7), new THREE.Vector3(1.05, 0.05, -2.0)];
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 20, 0.045, 8),
    mat(0x111318, 0.7, 0.1));
  cable.castShadow = true; g.add(cable);                                // power cable
  const ledG = sph(0.045, 0x39d353, -0.68, 0.97, 1.02);                 // status lights
  ledG.material = new THREE.MeshStandardMaterial({ color: 0x39d353, emissive: 0x39d353, emissiveIntensity: 1.6 });
  const ledR = sph(0.045, 0xff4444, -0.52, 0.97, 1.02);
  ledR.material = new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xff2222, emissiveIntensity: 1.2 });
  g.add(ledG, ledR);
  const lab = sign(label, 1.45, "#101318", "#ffffff");                  // model label
  lab.position.set(0.18, 0.97, 1.03); lab.scale.setScalar(0.62); g.add(lab);
  for (const [fx, fz] of [[-0.65, 0.75], [0.65, 0.75], [-0.65, -0.75], [0.65, -0.75]])
    g.add(box(0.16, 0.12, 0.16, 0x1a1d23, fx, 0.06, fz, 0.7, 0.3));     // feet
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
  const statue = chargingBull(); statue.position.set(0, 0, 1.5); statue.rotation.y = 1.25; statue.scale.setScalar(1.08); scene.add(statue);
  const stSign = sign("CHARGING BULL", 2.6, "#14100c", "#ffd27a", "WALL STREET");
  stSign.position.set(3.9, 0.55, 4.9); stSign.rotation.y = 0.4; scene.add(stSign);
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
  // bodega interior: AK behind the counter, grill, beer fridge, menu board
  const bod = new THREE.Group(); bod.position.set(-19, 0, -11.2); scene.add(bod);
  bod.add(box(7.6, 3.0, 0.25, 0x141c14, 0, 1.5, -0.5, 0.9, 0));
  bod.add(box(4.6, 1.1, 0.9, 0x6a5136, -1.1, 0.55, 0.55, 0.7, 0.05));               // counter
  bod.add(box(1.9, 0.14, 0.85, 0x22242e, -2.2, 1.18, 0.55, 0.4, 0.6));               // grill top
  for (let i = 0; i < 5; i++) bod.add(sph(0.14, 0x8a5a34, -2.85 + i * 0.34, 1.3, 0.55, 1, 0.55, 1, 0.8, 0)); // chopped cheese on grill
  for (let i = 0; i < 3; i++) bod.add(sph(0.17, 0xffd23e, -2.6 + i * 0.45, 1.36, 0.55, 1, 0.4, 1, 0.6, 0)); // melting cheese
  const menu = sign("CHOPPED CHEESE", 3.6, "#14100c", "#ffd27a", "BACON EGG + CHEESE");
  menu.position.set(-1.6, 3.15, 0.25); bod.add(menu);
  // fridge with frozen Corona + Heineken
  bod.add(box(1.7, 2.5, 0.85, 0xd8dee6, 2.75, 1.25, 0.35, 0.35, 0.4));
  const fridgeGlass = box(1.45, 2.1, 0.08, 0x9fd4ff, 2.75, 1.3, 0.8, 0.12, 0.1);
  fridgeGlass.material = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.28, roughness: 0.15 });
  bod.add(fridgeGlass);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const green = (i + row) % 2 === 0;
    bod.add(cyl(0.09, 0.1, 0.52, green ? 0x1d7a3a : 0xf2e6b8, 2.28 + i * 0.32, 0.75 + row * 0.62, 0.72, 10, 0.2, 0.05));
    bod.add(cyl(0.045, 0.07, 0.18, green ? 0x1d7a3a : 0xf2e6b8, 2.28 + i * 0.32, 1.08 + row * 0.62, 0.72, 8, 0.2, 0.05));
  }
  const fridgeSign = sign("ICE COLD BEER", 2.2, "#0c2c4d", "#bfe2ff", "CORONA + HEINEKEN");
  fridgeSign.position.set(2.75, 3.15, 0.55); bod.add(fridgeSign);
  const ak = person(0x1d6b3a, 0x2a2f3a, 0xa8734a, 0x14100c);
  ak.position.set(-2.7, 0, -0.1); bod.add(ak);
  const akTag = sign("AK", 0.85, "#f2ead8", "#14100c");
  akTag.position.set(0, 1.32, 0.3); ak.add(akTag);
  refs.ak = ak;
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
  // Pizza shop storefront: building, counter with pies, ices freezer case inside
  const pizzaShop = new THREE.Group(); pizzaShop.position.set(-9.5, 0, 11.6); pizzaShop.rotation.y = Math.PI; scene.add(pizzaShop);
  pizzaShop.add(building(7.6, 6.2, 4.6, "#5a2e26", 0, -2.3));
  pizzaShop.children[pizzaShop.children.length - 1].position.y = 3.1;
  const pzSign = sign("PIZZA SHOP", 6.4, "#5a1408", "#ffffff", "SLICES + ITALIAN ICES");
  pzSign.position.set(0, 4.35, 0.18); pizzaShop.add(pzSign);
  const pzAwning = awning(6.6, "#b03a2a", "#f2ead8"); pzAwning.position.set(0, 3.55, 0.8); pizzaShop.add(pzAwning);
  // open storefront: dark interior, glass counter, pies on display
  pizzaShop.add(box(6.9, 3.1, 0.25, 0x1c1008, 0, 1.55, 0.02, 0.9, 0));
  pizzaShop.add(box(3.6, 1.15, 0.95, 0x8a6a4a, -1.55, 0.58, 0.75, 0.7, 0.05));       // counter
  pizzaShop.add(box(3.7, 0.75, 0.08, 0xbfe2ff, -1.55, 1.5, 1.18, 0.15, 0.1));        // glass front
  pizzaShop.add(box(3.7, 0.09, 1.0, 0xd8c9a8, -1.55, 1.92, 0.75, 0.6, 0.05));
  for (let pi = 0; pi < 3; pi++) {
    const pie = cyl(0.52, 0.52, 0.08, 0xe8b45a, -2.7 + pi * 1.15, 2.0, 0.75, 24, 0.8, 0); pizzaShop.add(pie);
    for (let i = 0; i < 6; i++) pizzaShop.add(cyl(0.1, 0.1, 0.05, 0xa02818,
      -2.7 + pi * 1.15 + Math.cos(i * 2.4) * 0.3, 2.07, 0.75 + Math.sin(i * 2.4) * 0.3, 12, 0.8, 0));
  }
  pizzaShop.add(box(1.1, 2.6, 0.16, 0x2a1c10, 3.05, 1.3, 0.12, 0.6, 0.15));          // door
  const pzWin = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), glowWin);
  pzWin.position.set(1.75, 2.2, 0.16); pizzaShop.add(pzWin);
  // Italian ices freezer case inside the shop, beside the counter
  const freezer = new THREE.Group(); freezer.position.set(1.55, 0, 0.85); pizzaShop.add(freezer);
  freezer.add(box(1.9, 1.2, 0.95, 0xe8eef2, 0, 0.6, 0, 0.35, 0.25));
  freezer.add(box(1.75, 0.55, 0.08, 0x9fd4ff, 0, 0.92, 0.5, 0.15, 0.1));
  [0xff5a8a, 0xffd23e, 0x3ec6ff, 0x7dff9a].forEach((col, i) => {
    freezer.add(cyl(0.16, 0.1, 0.34, 0xf2ead8, -0.63 + i * 0.42, 1.38, 0.08, 12, 0.7, 0));
    freezer.add(sph(0.17, col, -0.63 + i * 0.42, 1.6, 0.08, 1, 0.75, 1, 0.5, 0));
  });
  const iceSign = sign("ITALIAN ICES", 2.1, "#0c3d44", "#bfefff");
  iceSign.position.set(0, 2.15, 0.35); freezer.add(iceSign);
  const pizzaMan = person(0xf2ead8, 0x2a2f3a, 0x6e4526, 0xb03a2a);
  pizzaMan.position.set(-1.55, 0, -0.35); pizzaShop.add(pizzaMan);
  solid(-9.5, 11.2, 3.1); solid(-12.5, 11.2, 1.8); solid(-6.5, 11.2, 1.8);
  refs.pizza = pizzaShop; refs.icesFreezer = freezer;
  refs.banana = vendorCart(12.5, 6.5, Math.PI + 0.5, cart(0xc9a227, "#c9a227", "#3a2c08", "BANANAS • 500 SATS", "#3a2c08", (g) => {
    for (let b = 0; b < 4; b++) for (let i = 0; i < 3; i++) {
      const ban = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 8, 14, 2.0), mat(0xffd23e, 0.55, 0));
      ban.position.set(-0.9 + b * 0.6, 1.72, 0.1); ban.rotation.set(0.4, i * 0.7, 2.4);
      ban.castShadow = true; g.add(ban);
    }
  }), 0x39d353);

  // ---- Cee-lo table ----
  const ceelo = new THREE.Group(); ceelo.position.set(-10, 0, 2.5); scene.add(ceelo);
  const clSign = sign("CEE-LO", 2.6, "#0d2b18", "#7dff9a", "4-5-6 WINS - CASH ON THE FLOOR");
  clSign.position.set(0, 2.9, -1.7); ceelo.add(clSign);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.35 + (i % 3) * 0.32;
    const bill = box(0.55, 0.03, 0.28, i % 2 ? 0x3f7a3a : 0x9fc48a, Math.cos(a) * r, 0.04 + i * 0.012, Math.sin(a) * r, 0.9, 0);
    bill.rotation.y = a; ceelo.add(bill);
  }
  ceelo.add(cyl(0.42, 0.42, 0.16, 0x2e5c2e, 0, 0.1, 0, 16, 0.8, 0));
  refs.gangsters = [];
  const fits = [[0x1c1c22,0x2a2f3a,0x6e4526],[0xb03a2a,0x1c2a4a,0x8a5a34],[0xf2ead8,0x222222,0x5a3a22],[0x2266aa,0x14161c,0x8a5a34],[0x3a3f4a,0x2a2f3a,0x6e4526]];
  fits.forEach(([shirt, pants, skin], i) => {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    const gx = Math.cos(a) * 1.95, gz = Math.sin(a) * 1.95;
    const guy = person(shirt, pants, skin, i % 2 ? 0xb03a2a : 0x14161c);
    guy.position.set(gx, i < 2 ? -0.42 : 0, gz);
    guy.rotation.y = Math.atan2(-gx, -gz);
    if (i < 2) guy.rotation.x = 0.38;
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 18), mat(0xd79a35, 0.3, 0.8));
    chain.position.set(0, 1.42, 0.16); chain.rotation.x = 0.5; guy.add(chain);
    guy.add(box(0.16, 0.42, 0.12, 0x2a1c10, 0.34, 0.82, 0.05, 0.8, 0.1));
    const grip = box(0.1, 0.24, 0.09, 0x14161c, 0.34, 1.08, 0.05, 0.5, 0.5); grip.rotation.z = 0.35; guy.add(grip);
    ceelo.add(guy);
    refs.gangsters.push({ guy, phase: i * 1.7, crouch: i < 2 });
  });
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
    d.position.set(-10.55 + i * 0.55, 0.16, 3.3); d.castShadow = true;
    scene.add(d); refs.diceMeshes.push(d);
  }
  solid(-10, 2.5, 1.6); refs.ceelo = ceelo;



  // ---- Bitcoin mining facility storefront (west side, facing the plaza) ----
  const mineShop = new THREE.Group(); mineShop.position.set(-23.5, 0, 0.5); mineShop.rotation.y = Math.PI / 2; scene.add(mineShop);
  mineShop.add(building(8.4, 6.6, 4.8, "#26303e", 0, -2.4));
  mineShop.children[mineShop.children.length - 1].position.y = 3.3;
  const mineSign = sign("BITCOIN MINING", 10.2, "#14100c", "#f7931a", "MINERS + PARTS FOR BITCOIN");
  mineSign.position.set(0, 5.15, 0.18); mineShop.add(mineSign);
  const mineAwning = awning(7.4, "#f7931a", "#14100c"); mineAwning.position.set(0, 3.95, 0.8); mineShop.add(mineAwning);
  mineShop.add(box(7.6, 3.4, 0.25, 0x0e141c, 0, 1.7, 0.02, 0.9, 0));                 // dark interior
  // display window: real ASIC miners on shelves + parts
  const minerModels = [["ANTMINER S21", 0xb9bec6, 0xf7931a], ["WHATSMINER M60", 0x9aa4b5, 0x2266aa],
    ["AVALON Q", 0xd8d8de, 0x39d353], ["ANTMINER S19", 0x8f97a3, 0xffd23e]];
  minerModels.forEach(([label, bodyC, accent], i) => {
    const mx = -2.85 + i * 1.9;
    const low = asicMiner(label, bodyC, accent);
    low.scale.setScalar(0.78); low.position.set(mx, 0.67, 0.35); mineShop.add(low);
    const high = asicMiner(label, bodyC, accent);
    high.scale.setScalar(0.62); high.position.set(mx, 1.91, 0.3); mineShop.add(high);
  });
  mineShop.add(box(7.4, 0.1, 0.9, 0x39404f, 0, 0.62, 0.55, 0.5, 0.6));               // shelf
  mineShop.add(box(7.4, 0.1, 0.85, 0x39404f, 0, 1.86, 0.52, 0.5, 0.6));
  // parts counter: hashboards, fans, cables
  mineShop.add(box(2.6, 0.95, 0.8, 0x39404f, 2.6, 0.48, 1.15, 0.6, 0.4));
  for (let i = 0; i < 3; i++) {
    const board = box(0.7, 0.5, 0.06, 0x1d6b3a, 1.85 + i * 0.75, 1.22, 1.15, 0.5, 0.3);
    board.rotation.x = -0.35; mineShop.add(board);
  }
  const shopKeeper = person(0xf7931a, 0x2a2f3a, 0x8a5a34, 0x14100c);
  shopKeeper.position.set(-3.2, 0, 0.9); mineShop.add(shopKeeper);
  solid(-23.5, 0.5, 3.4); solid(-23.5, -3.2, 2.2); solid(-23.5, 4.2, 2.2);
  refs.mineShop = mineShop;
  // heater miners in a row in front of the mining store, bums warming hands
  const miners = new THREE.Group(); miners.position.set(-19.6, 0, 0.5); miners.rotation.y = Math.PI / 2; scene.add(miners);
  const heaterModels = [["AVALON Q HEATER", 0xd8d8de, 0xff8a3a], ["ANTMINER S21", 0xb9bec6, 0xf7931a],
    ["WHATSMINER M60", 0x9aa4b5, 0x2266aa]];
  heaterModels.forEach(([label, bodyC, accent], i) => {
    const m = asicMiner(label, bodyC, accent);
    m.scale.setScalar(1.05); m.position.set((i - 1) * 1.95, 0.02, 0); miners.add(m);
  });
  const heat = new THREE.PointLight(0xff8a3a, 16, 10, 1.9); heat.position.set(0, 1.2, 1.8); miners.add(heat);
  const minerSign = sign("MINER HEATERS", 3.4, "#2c1408", "#ffb35c", "HOT HASH");
  minerSign.position.set(0, 2.2, 0.6); miners.add(minerSign);
  const bum1 = person(0x5a4a6a, 0x2a2a33, 0x6e4526, 0x333333); bum1.position.set(-17.9, 0, -1.6); bum1.rotation.y = -1.9; scene.add(bum1);
  const bum2 = person(0x4a5a3a, 0x2a2a33, 0xa8734a, null); bum2.position.set(-17.9, 0, 2.6); bum2.rotation.y = -1.2; scene.add(bum2);
  solid(-19.6, 0.5, 2.0); refs.miners = miners;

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
  // east subway entrance (other side of the hood) — the train runs between them
  const subE = new THREE.Group(); subE.position.set(24.5, 0, 12.5); subE.rotation.y = -0.5; scene.add(subE);
  subE.add(box(4.6, 0.5, 3.4, 0x232733, 0, 0.25, 0, 0.95, 0));
  for (let i = 0; i < 4; i++) subE.add(box(3.6, 0.22, 0.7, 0x39404f, 0, 0.12 + i * 0.01, 1.3 - i * 0.62, 0.95, 0));
  subE.add(box(3.6, 1.6, 0.2, 0x0a0c12, 0, 0.8, -1.55, 1, 0));
  for (const sd of [-1, 1]) subE.add(cyl(0.06, 0.06, 3.2, 0x1d6b3a, sd * 2.1, 1.6, 1.2, 8, 0.5, 0.5));
  const subESign = sign("SUBWAY", 3.2, "#0c2c18", "#7dff9a", "BTC TRAIN");
  subESign.position.set(0, 3.5, 1.2); subE.add(subESign);
  subE.add(cyl(0.07, 0.07, 3.4, 0x1d6b3a, 0, 1.7, 1.2, 8, 0.5, 0.5));
  solid(24.5, 12.5, 2.4); refs.subwayEast = subE;
  // BTC train (hidden until a subway ride)
  const train = new THREE.Group();
  train.add(box(11, 2.6, 2.7, 0x9aa4b5, 0, 1.9, 0, 0.35, 0.7));
  train.add(box(11.05, 0.5, 2.72, 0xf7931a, 0, 1.15, 0, 0.4, 0.4));
  for (let i = 0; i < 6; i++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.95), glowWin);
    win.position.set(-4.4 + i * 1.78, 2.25, 1.37); train.add(win);
    const win2 = win.clone(); win2.position.z = -1.37; win2.rotation.y = Math.PI; train.add(win2);
  }
  const trainSign = sign("BTC TRAIN", 3.4, "#0c2c18", "#7dff9a");
  trainSign.position.set(0, 3.55, 1.2); train.add(trainSign);
  for (const wx of [-4.2, -2.6, 2.6, 4.2]) for (const wz of [-1.05, 1.05]) {
    const wheel = cyl(0.42, 0.42, 0.24, 0x14161c, wx, 0.42, wz, 16, 0.7, 0.4);
    wheel.rotation.x = Math.PI / 2; train.add(wheel);
  }
  train.visible = false; scene.add(train); refs.train = train;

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
  const courtSign = sign("STREETBALL", 3.6, "#0c2c18", "#7dff9a");
  courtSign.position.set(19.5, 4.9, -1.2); court.add(courtSign);
  for (const px of [17.9, 21.1]) {
    const pole = cyl(0.06, 0.06, 4.9, 0x39404f, px, 2.45, -1.2, 8, 0.4, 0.7);
    pole.userData.occluderR = 1.1; pole.userData.occluderY = 2.4;
    occluders.push(pole); court.add(pole);
  }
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
    const s = sign(text, 2.9, bg, fg); s.position.set(0, y, 0); s.rotation.y = ry; yonk.add(s);
  }
  const loxSub = sign("JADAKISS • STYLES P • SHEEK LOUCH", 3.7, "#0c2c18", "#c8ffd8");
  loxSub.position.set(0, 1.62, 0); loxSub.rotation.y = 0.9; yonk.add(loxSub);
  solid(-19, 14.5, 0.5);
  // pitbull statue on a plinth with gold chain collar + flowers
  const pit = new THREE.Group(); pit.position.set(-15.8, 0, 14.8); pit.rotation.y = 0.8; pit.scale.setScalar(0.8); scene.add(pit);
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
  for (const [x, z] of [[-7, -6], [7, -6], [-13, 10], [13, 11], [-24, 2], [24, -4], [5.8, 12.5], [-15.5, -6], [16, -6]])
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

  // ---- Yankee Stadium cooler water sellers (no cart, coolers like real game day) ----
  refs.coolerSellers = [];
  for (const [cx, cz, ry, shirt] of [[20.6,-5.6,2.6,0x2266aa],[23.8,-3.4,2.9,0xf2ead8]]) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; scene.add(g);
    g.add(box(1.15, 0.72, 0.75, 0x2266aa, 0, 0.36, 0.55, 0.55, 0.05));       // cooler
    g.add(box(1.0, 0.1, 0.62, 0xdff2ff, 0, 0.74, 0.55, 0.3, 0));              // ice inside
    const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.79, 0.16); g.add(lidPivot);
    lidPivot.add(box(1.22, 0.14, 0.82, 0xf2ead8, 0, 0.05, 0.39, 0.6, 0.02));  // flip-up lid
    (refs.coolerLids = refs.coolerLids || []).push(lidPivot);
    for (let i = 0; i < 5; i++) {
      g.add(cyl(0.09, 0.11, 0.44, 0x9fd4ff, -0.42 + i * 0.21, 1.08, 0.55, 10, 0.25, 0.05));
      g.add(cyl(0.05, 0.05, 0.08, 0x2266aa, -0.42 + i * 0.21, 1.34, 0.55, 8, 0.5, 0));
    }
    const seller = person(shirt, 0x1c2a4a, 0x8a5a34, 0x0c1c3d);
    seller.position.set(0, 0, -0.45); g.add(seller);
    const cs = sign("WATER! ICE COLD!", 2.6, "#0c2c4d", "#bfe2ff", "FROM THE COOLER");
    cs.position.set(0, 2.35, 0.2); g.add(cs);
    g.add(cyl(0.04, 0.04, 1.1, 0x555555, 0, 1.65, 0.2, 6, 0.4, 0.7));
    solid(cx, cz, 1.0);
    refs.coolerSellers.push(g);
  }

  // ---- squeegee window washers working the stopped cars ----
  refs.washers = [];
  for (const [wx, wz, shirt] of [[-7.5,15.4,0xe4572e],[8.5,15.2,0x39d353]]) {
    const g = new THREE.Group(); g.position.set(wx, 0, wz); g.rotation.y = Math.PI; scene.add(g);
    const guy = person(shirt, 0x2a2f3a, 0x6e4526, 0x222222); g.add(guy);
    g.add(cyl(0.34, 0.27, 0.55, 0x2266aa, 0.62, 0.28, 0.25, 14, 0.6, 0.05));  // bucket
    g.add(cyl(0.31, 0.31, 0.06, 0x9fd4ff, 0.62, 0.56, 0.25, 14, 0.25, 0));    // soapy water
    const squeegee = new THREE.Group(); squeegee.position.set(0.42, 1.25, 0.35); squeegee.rotation.z = -0.7;
    const handle = cyl(0.03, 0.03, 0.85, 0x8a6a3a, 0, 0.3, 0, 6, 0.8, 0); squeegee.add(handle);
    squeegee.add(box(0.55, 0.09, 0.05, 0x222222, 0, 0.76, 0, 0.7, 0.1));
    g.add(squeegee);
    const ws = sign("WINDOW WASH?", 2.2, "#2c1408", "#ffb35c");
    ws.position.set(0, 2.4, 0); g.add(ws);
    refs.washers.push({ group: g, squeegee, x: wx, z: wz });
  }

  // ---- Tesla robotaxis: sleek EV, no driver, ROBOTAXI sign ----
  refs.robotaxis = [];
  for (const lane of [0, 1]) {
    const car = new THREE.Group();
    const paint = lane ? 0x14161c : 0xf2f4f8;
    const bodyLow = box(4.5, 0.62, 1.95, paint, 0, 0.62, 0, 0.22, 0.35); car.add(bodyLow);
    const nose = sph(0.95, paint, 2.05, 0.62, 0, 0.75, 0.42, 1.0, 0.22, 0.35); car.add(nose);
    const tail = sph(0.95, paint, -2.05, 0.66, 0, 0.7, 0.45, 1.0, 0.22, 0.35); car.add(tail);
    const cabin = sph(1.25, 0x101824, -0.15, 1.12, 0, 1.25, 0.62, 0.78, 0.12, 0.5); car.add(cabin);
    car.add(box(0.95, 0.3, 0.42, 0x14100c, -0.15, 1.98, 0, 0.5, 0.2));
    const rs = sign("ROBOTAXI", 1.05, "#14100c", "#7dff9a");
    rs.position.set(-0.15, 1.98, 0.24); car.add(rs);
    const rs2 = sign("ROBOTAXI", 1.05, "#14100c", "#7dff9a");
    rs2.position.set(-0.15, 1.98, -0.24); rs2.rotation.y = Math.PI; car.add(rs2);
    for (const [wx, wz] of [[-1.5,0.95],[1.5,0.95],[-1.5,-0.95],[1.5,-0.95]]) {
      const wheel = cyl(0.44, 0.44, 0.28, 0x101216, wx, 0.44, wz, 20, 0.7, 0.2);
      wheel.rotation.x = Math.PI / 2; car.add(wheel);
      const hub = cyl(0.2, 0.2, 0.3, 0xc8ccd4, wx, 0.44, wz, 14, 0.3, 0.8);
      hub.rotation.x = Math.PI / 2; car.add(hub);
    }
    const lightBar = box(0.08, 0.1, 1.5, 0xdfeaff, 2.62, 0.72, 0, 0.3, 0.2);
    lightBar.material = new THREE.MeshBasicMaterial({ color: 0xeaf2ff }); car.add(lightBar);
    const tailBar = box(0.08, 0.1, 1.5, 0xff2a2a, -2.62, 0.78, 0, 0.3, 0.2);
    tailBar.material = new THREE.MeshBasicMaterial({ color: 0xff3a3a }); car.add(tailBar);
    scene.add(car);
    refs.robotaxis.push({ car, lane, offset: lane * 38 });
  }

  // ---- Charging Bull tourists: front horn line + bigger back balls line ----
  // Rob Dec 22, 2026: tourists line up at the FRONT of the bull to touch the
  // horns for luck photos, and a BIGGER line at the BACK where the front
  // person sits under the rear, faces up, and touches the balls for luck.
  // Positions are in statue-local space (head +z, rear -z), then rotated
  // into the plaza with the statue so the lines stay glued to head/rear.
  refs.tourists = [];
  const stRot = 1.25, stScale = 1.08, stCos = Math.cos(stRot), stSin = Math.sin(stRot);
  const stWorld = (lx, lz) => [stScale * (stCos * lx + stSin * lz),
    1.5 + stScale * (-stSin * lx + stCos * lz)];
  const poseArm = (guy, side, tx, ty, tz) => {
    // person() children: 2/3 left arm+hand, 7/8 right arm+hand
    const arm = guy.children[side < 0 ? 2 : 7], hand = guy.children[side < 0 ? 3 : 8];
    const shoulder = new THREE.Vector3(side * 0.33, 1.4, 0);
    const target = new THREE.Vector3(tx, ty, tz);
    const dir = target.clone().sub(shoulder), len = dir.length();
    arm.position.copy(shoulder).add(target).multiplyScalar(0.5);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    arm.scale.set(1, len / 0.68, 1);
    hand.position.copy(target);
  };
  const addPhone = (guy, flashPhase) => {
    guy.add(box(0.2, 0.34, 0.05, 0x14161c, 0, 1.62, 0.52, 0.4, 0.4));
    poseArm(guy, -1, -0.14, 1.55, 0.48);
    poseArm(guy, 1, 0.14, 1.55, 0.48);
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    flash.position.set(0, 1.72, 0.6); guy.add(flash);
    return flash;
  };
  const touristFits = [[0xff5a8a,0x2266aa,0xf2c9a0],[0x39d353,0x222222,0x8a5a34],[0xffd23e,0xb03a2a,0x6e4526],[0x3ec6ff,0xf2ead8,0xf2c9a0],
    [0xf2ead8,0x1c2a4a,0xa8734a],[0xb03a2a,0x222222,0xf2c9a0],[0x2266aa,0x3a3f4a,0x8a5a34],[0xff8a3a,0x14532d,0x6e4526],
    [0x7a4ae4,0x222222,0xf2c9a0],[0x2ab7a6,0xf2ead8,0x8a5a34],[0xe45a2a,0x1c2a4a,0x6e4526],[0x4a7ae4,0x222222,0xa8734a]];
  let fitIdx = 0;
  const addTourist = (lx, lz, faceLx, faceLz, front, opts = {}) => {
    const [shirt, pants, skin] = touristFits[fitIdx++ % touristFits.length];
    const guy = person(shirt, pants, skin, fitIdx % 3 ? 0xf2ead8 : null);
    const [bx, bz] = stWorld(lx, lz);
    guy.position.set(bx, opts.y || 0, bz);
    guy.rotation.order = "YXZ";
    guy.rotation.y = stRot + Math.atan2(faceLx - lx, faceLz - lz);
    if (opts.lean) guy.rotation.x = opts.lean;
    let flash = null;
    if (opts.phone) flash = addPhone(guy);
    if (opts.touch) poseArm(guy, opts.touch[0], opts.touch[1], opts.touch[2], opts.touch[3]);
    if (opts.sit) {
      // seated on the cobblestones, legs stretched forward, leaning back
      guy.position.y = -0.52;
      for (const [legI, shoeI, sx] of [[4, 5, -0.13], [9, 10, 0.13]]) {
        const leg = guy.children[legI], shoe = guy.children[shoeI];
        leg.rotation.x = Math.PI / 2 - 0.12; leg.position.set(sx, 0.62, 0.38);
        shoe.position.set(sx, 0.58, 0.82);
      }
    }
    scene.add(guy);
    refs.tourists.push({ guy, flash, bx, bz, front, still: !!opts.still, phase: fitIdx * 1.31 });
    return guy;
  };
  // FRONT line (5 people): toucher at the horn, photographer, 3 waiting
  addTourist(1.72, 4.05, 1.7, 3.2, true, { still: true, touch: [1, 0.28, 2.88, 0.62] });
  addTourist(-2.1, 5.9, 1.2, 3.6, true, { phone: true });
  addTourist(0.35, 6.35, 0.4, 3.4, true);
  addTourist(0.68, 7.55, 0.4, 3.4, true);
  addTourist(1.0, 8.75, 0.4, 3.4, true);
  // BACK line (7 people, bigger): sitter under the rear touching the balls,
  // photographer, 5 waiting behind
  addTourist(0.45, -3.62, 0.15, -2.62, false,
    { still: true, sit: true, lean: -0.32, touch: [1, 0.3, 2.02, 0.68] });
  addTourist(-2.2, -5.1, 0, -3.0, false, { phone: true });
  addTourist(0.45, -5.35, 0, -2.8, false);
  addTourist(0.78, -6.6, 0, -2.8, false);
  addTourist(1.1, -7.85, 0, -2.8, false);
  addTourist(1.42, -9.1, 0, -2.8, false);
  addTourist(1.74, -10.35, 0, -2.8, false);

  // ---- shell game crate (three shells, one ball) ----
  const shellG = new THREE.Group(); shellG.position.set(6.5, 0, 9.8); shellG.rotation.y = Math.PI; scene.add(shellG);
  shellG.add(box(2.6, 0.85, 1.5, 0x8a6a3a, 0, 0.43, 0, 0.9, 0));                    // crate
  shellG.add(box(2.85, 0.1, 1.7, 0x2e5c2e, 0, 0.9, 0, 0.85, 0));                    // felt top
  for (const sd of [-1, 1]) shellG.add(box(2.6, 0.12, 0.12, 0x6a4a26, 0, 0.2, sd * 0.72, 0.9, 0));
  const shells = [];
  for (let i = 0; i < 3; i++) {
    const shell = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xc9a86a, 0.45, 0.35));
    dome.castShadow = true; shell.add(dome);
    const knob = sph(0.09, 0x8a5a20, 0, 0.36, 0, 1, 1, 1, 0.4, 0.5); shell.add(knob);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24), mat(0x8a5a20, 0.4, 0.5));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; shell.add(rim);
    shell.position.set(-0.85 + i * 0.85, 0.95, 0);
    shellG.add(shell); shells.push(shell);
  }
  const shellBall = sph(0.16, 0xff3a3a, 0, 1.08, 0, 1, 1, 1, 0.4, 0.1);
  shellG.add(shellBall);
  const shellGuy = person(0x7a2a6a, 0x222222, 0x6e4526, 0xffd23e);
  shellGuy.position.set(0, 0, -1.25); shellGuy.rotation.y = 0; shellG.add(shellGuy);
  const shellSign = sign("SHELL GAME", 1.9, "#2c1408", "#ffd27a", "FIND THE BALL");
  shellSign.position.set(0, 3.0, -1.7); shellG.add(shellSign);
  solid(6.5, 9.8, 1.6);
  refs.shellGame = { group: shellG, shells, ball: shellBall, guy: shellGuy };

  // ---- traffic light over the south street (cars stop on red) ----
  const tl = new THREE.Group(); tl.position.set(3.2, 0, 14.6); scene.add(tl);
  tl.add(cyl(0.09, 0.12, 5.6, 0x2c3140, 0, 2.8, 0, 10, 0.5, 0.6));
  const arm = cyl(0.06, 0.06, 4.6, 0x2c3140, 0, 5.5, 2.2, 8, 0.5, 0.6);
  arm.rotation.x = Math.PI / 2; tl.add(arm);
  tl.add(box(0.55, 1.5, 0.45, 0x14161c, 0, 4.55, 4.3, 0.6, 0.3));
  const tlLights = {};
  [["red", 0xff2a2a, 5.05], ["yellow", 0xffd23e, 4.55], ["green", 0x39d353, 4.05]].forEach(([name, col, y]) => {
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16),
      new THREE.MeshBasicMaterial({ color: 0x222222 }));
    bulb.position.set(0, y, 4.54); tl.add(bulb);
    const bulb2 = bulb.clone(); bulb2.position.z = 4.06; bulb2.rotation.y = Math.PI; tl.add(bulb2);
    tlLights[name] = { bulbs: [bulb, bulb2], color: col };
  });
  solid(3.2, 14.6, 0.4);
  refs.traffic = tlLights;
  // crosswalk stripes under the light
  for (let i = 0; i < 5; i++) scene.add(box(0.55, 0.02, 6.4, 0xd8dee6, 1.4 + i * 0.95, 0.09, 17.5, 0.9, 0));

  // ---- YONKERS welcome sign over the south entrance ----
  const yonkSign = sign("YONKERS", 7.5, "#14100c", "#ffd27a", "BITCOIN BULL HOOD");
  yonkSign.position.set(0, 5.6, 21.5); yonkSign.rotation.y = Math.PI; scene.add(yonkSign);
  for (const sd of [-1, 1]) scene.add(cyl(0.09, 0.11, 5.6, 0x39404f, sd * 3.4, 2.8, 21.5, 10, 0.4, 0.7));

  // ---- telephone poles with sneakers hanging on the wires ----
  refs.sneakers = [];
  const poleXs = [-17, 7.5, 21];
  for (const px of poleXs) {
    const pole = new THREE.Group(); pole.position.set(px, 0, 14.2); scene.add(pole);
    pole.add(cyl(0.11, 0.15, 7.6, 0x4a3826, 0, 3.8, 0, 10, 0.9, 0));
    pole.add(box(2.6, 0.14, 0.14, 0x4a3826, 0, 7.15, 0, 0.9, 0));
    pole.add(box(2.0, 0.12, 0.12, 0x4a3826, 0, 6.55, 0, 0.9, 0));
    solid(px, 14.2, 0.4);
  }
  for (let wI = 0; wI < 2; wI++) {
    for (const wy of [7.15, 6.55]) {
      const wirePts = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        wirePts.push(new THREE.Vector3(poleXs[wI] + t * (poleXs[wI+1]-poleXs[wI]), wy - Math.sin(t * Math.PI) * 0.85, 14.2));
      }
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 32, 0.025, 5),
        mat(0x14161c, 0.7, 0.2));
      scene.add(wire);
    }
    // sneaker pair hanging by the laces mid-wire
    const pair = new THREE.Group();
    const sx = poleXs[wI] + 6 + wI * 3, sy = 7.15 - Math.sin(((6 + wI * 3) / (poleXs[wI+1]-poleXs[wI])) * Math.PI) * 0.85;
    pair.position.set(sx, sy, 14.2);
    const shoeCols = [0xff5a5a, 0x3ec6ff];
    for (const sd of [-1, 1]) {
      const shoe = new THREE.Group(); shoe.position.set(sd * 0.22, -0.85, 0); shoe.rotation.z = sd * 0.35;
      shoe.add(box(0.2, 0.16, 0.52, shoeCols[wI], 0, 0, 0.05, 0.8, 0));
      shoe.add(box(0.22, 0.07, 0.56, 0xf2ead8, 0, -0.11, 0.05, 0.8, 0));
      shoe.add(box(0.2, 0.22, 0.2, shoeCols[wI], 0, 0.1, -0.16, 0.8, 0));
      pair.add(shoe);
      pair.add(cyl(0.015, 0.015, 0.8, 0xf2ead8, sd * 0.1, -0.42, 0, 5, 0.9, 0));
    }
    scene.add(pair); refs.sneakers.push(pair);
  }

  // ---- apartment basket on a string (fire-escape building, west) ----
  const basketG = new THREE.Group(); basketG.position.set(-24.6, 0, -1.2); scene.add(basketG);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), glowWin);
  winGlow.position.set(-0.6, 7.4, 0); winGlow.rotation.y = Math.PI / 2; basketG.add(winGlow);
  const basket = new THREE.Group(); basketG.add(basket);
  basket.add(box(0.85, 0.5, 0.65, 0xa8734a, 0, 0, 0, 0.9, 0));
  basket.add(box(0.95, 0.1, 0.75, 0x8a5a34, 0, 0.28, 0, 0.9, 0));
  const bag = box(0.55, 0.62, 0.42, 0xf2ead8, 0, 0.45, 0, 0.9, 0); bag.visible = false; basket.add(bag);
  const stringMesh = cyl(0.018, 0.018, 1, 0xf2ead8, 0, 0, 0, 5, 0.9, 0); basketG.add(stringMesh);
  const deliveryKid = person(0xff8a3a, 0x2266aa, 0x8a5a34, 0xb03a2a);
  deliveryKid.scale.setScalar(0.82); deliveryKid.position.set(1.5, 0, 0.9); deliveryKid.rotation.y = -1.2;
  basketG.add(deliveryKid);
  refs.basket = { group: basketG, basket, bag, stringMesh, kid: deliveryKid, topY: 6.9, botY: 1.15 };

  // ---- NYPD-style officer wall frisk scene (north wall) ----
  const friskWall = box(6.4, 3.4, 0.35, 0x6e3b2e, -6.5, 1.7, -11.7, 0.95, 0.02);
  scene.add(friskWall);
  for (let r = 0; r < 7; r++) scene.add(box(6.4, 0.05, 0.04, 0x4a2a20, -6.5, 0.35 + r * 0.47, -11.5, 0.95, 0));
  const friskSign = sign("NYPD", 1.6, "#101c33", "#ffffff");
  friskSign.position.set(-9.2, 2.9, -11.48); scene.add(friskSign);
  solid(-6.5, -11.7, 2.6);
  // patrol car with flashing light bar
  const patrol = new THREE.Group(); patrol.position.set(-2.2, 0, -8.6); patrol.rotation.y = 0.35; scene.add(patrol);
  patrol.add(box(4.4, 0.85, 1.9, 0xf2f4f7, 0, 0.72, 0, 0.35, 0.25));
  patrol.add(box(4.42, 0.34, 1.92, 0x14264a, 0, 0.62, 0, 0.4, 0.3));
  patrol.add(box(2.3, 0.8, 1.72, 0x16202e, -0.15, 1.5, 0, 0.2, 0.4));
  const polSign = sign("POLICE", 2.2, "#14264a", "#ffffff");
  polSign.position.set(0, 0.78, 0.98); patrol.add(polSign);
  const polSign2 = polSign.clone(); polSign2.position.z = -0.98; polSign2.rotation.y = Math.PI; patrol.add(polSign2);
  const lightR = box(0.85, 0.22, 0.55, 0xff2222, -0.55, 2.02, 0, 0.3, 0.2);
  lightR.material = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 2 });
  const lightB = box(0.85, 0.22, 0.55, 0x2255ff, 0.35, 2.02, 0, 0.3, 0.2);
  lightB.material = new THREE.MeshStandardMaterial({ color: 0x2255ff, emissive: 0x2255ff, emissiveIntensity: 2 });
  patrol.add(lightR, lightB);
  for (const [wx, wz] of [[-1.55, 0.92], [1.55, 0.92], [-1.55, -0.92], [1.55, -0.92]]) {
    const wheel = cyl(0.42, 0.42, 0.28, 0x14161c, wx, 0.42, wz, 18, 0.7, 0.2);
    wheel.rotation.x = Math.PI / 2; patrol.add(wheel);
  }
  solid(-2.2, -8.6, 2.4);
  function officer(skin) {
    const cop = person(0x1c2f57, 0x16233f, skin, null);               // dark blue uniform
    cop.children[12] && cop.remove(cop.children[12]);
    const capTop = cyl(0.23, 0.25, 0.17, 0x14264a, 0, 1.98, 0, 18, 0.6, 0.1); cop.add(capTop);
    cop.add(box(0.42, 0.05, 0.3, 0x0d1830, 0, 1.9, 0.3, 0.5, 0.2));   // cap brim
    cop.add(sph(0.06, 0xffd23e, 0, 2.0, 0.24, 1, 1, 0.5, 0.3, 0.8));  // cap badge
    cop.add(sph(0.085, 0xffd23e, -0.15, 1.34, 0.25, 1, 1.15, 0.45, 0.3, 0.85)); // chest badge
    cop.add(box(0.2, 0.07, 0.04, 0xd7dbe2, 0.15, 1.34, 0.26, 0.4, 0.6));        // nameplate
    cop.add(box(0.09, 0.42, 0.04, 0x0d1830, 0, 1.18, 0.27, 0.7, 0.1));          // tie
    for (const sd of [-1, 1]) {
      cop.add(box(0.05, 0.24, 0.3, 0x7fb2e8, sd * 0.36, 1.36, 0, 0.6, 0.1));     // shoulder patches
      cop.add(box(0.04, 0.72, 0.05, 0x7fb2e8, sd * 0.24, 0.4, 0, 0.6, 0.1));     // trouser stripes
    }
    cop.add(box(0.2, 0.3, 0.12, 0x111318, 0.24, 1.22, 0.26, 0.6, 0.2));         // radio
    const ant = cyl(0.015, 0.015, 0.42, 0x111318, 0.3, 1.6, 0.26, 6, 0.6, 0.2); cop.add(ant);
    cop.add(box(0.56, 0.11, 0.38, 0x14100c, 0, 0.84, 0, 0.65, 0.15));           // duty belt
    cop.add(box(0.16, 0.3, 0.12, 0x1a1d23, 0.34, 0.68, 0.05, 0.65, 0.15));      // holster
    cop.add(box(0.14, 0.18, 0.1, 0x1a1d23, -0.34, 0.72, 0.08, 0.65, 0.15));     // pouch
    cop.add(box(0.05, 0.26, 0.05, 0xd7dbe2, -0.28, 0.66, -0.16, 0.35, 0.8));    // cuffs
    return cop;
  }
  const copMain = officer(0xf2c9a0); copMain.position.set(-3.6, 0, -7.2); scene.add(copMain);
  const copBackup = officer(0x8a5a34); copBackup.position.set(-0.6, 0, -7.4); copBackup.rotation.y = -0.7; scene.add(copBackup);
  const friskGuy = person(0xb03a2a, 0x2a2f3a, 0x8a5a34, 0x14100c);
  friskGuy.position.set(-8.6, 0, -9.2); scene.add(friskGuy);
  refs.cops = [{ guy: copMain, mode: "wait", t: 2, x: -3.6, z: -7.2, tx: 0, tz: 0, targetName: "" }];
  refs.frisk = { officer: copMain, backup: copBackup, guy: friskGuy, patrol, lightR, lightB,
    wall: { x: -6.5, z: -11.05 } };

  // ---- Yankee Stadium hat seller + ticket scalper + arrest scene ----
  function nyCap(scale = 1) {
    const cap = new THREE.Group();
    const dome = sph(0.24, 0x101c33, 0, 0.02, 0, 1, 0.72, 1, 0.65, 0.05); cap.add(dome);
    cap.add(box(0.4, 0.045, 0.3, 0x101c33, 0, -0.02, 0.3, 0.65, 0.05));       // brim
    const ny = sign("NY", 0.34, "#101c33", "#ffffff");
    ny.position.set(0, 0.05, 0.23); ny.scale.setScalar(0.8); cap.add(ny);
    cap.scale.setScalar(scale);
    return cap;
  }
  const hatStand = new THREE.Group(); hatStand.position.set(21.3, 0, -7.6); hatStand.rotation.y = -0.5; scene.add(hatStand);
  hatStand.add(box(2.6, 0.12, 1.1, 0x39404f, 0, 0.95, 0, 0.6, 0.4));          // display table
  for (const [lx, lz] of [[-1.15, 0.42], [1.15, 0.42], [-1.15, -0.42], [1.15, -0.42]])
    hatStand.add(cyl(0.05, 0.05, 0.95, 0x22262e, lx, 0.48, lz, 8, 0.5, 0.6));
  for (let i = 0; i < 6; i++) {
    const cap = nyCap(1.05);
    cap.position.set(-1.0 + (i % 3) * 1.0, 1.08 + Math.floor(i / 3) * 0.34, (i % 2) * 0.25 - 0.12);
    cap.rotation.y = (i - 2) * 0.22; hatStand.add(cap);
  }
  hatStand.add(box(2.6, 0.1, 0.8, 0x39404f, 0, 1.42, -0.32, 0.6, 0.4));       // back rack shelf
  const hatSign = sign("YANKEE HATS", 2.6, "#101c33", "#ffffff", "2,000 SATS");
  hatSign.position.set(0, 2.35, -0.2); hatStand.add(hatSign);
  hatStand.add(cyl(0.045, 0.045, 2.3, 0x39404f, -1.2, 1.15, -0.2, 8, 0.5, 0.6));
  hatStand.add(cyl(0.045, 0.045, 2.3, 0x39404f, 1.2, 1.15, -0.2, 8, 0.5, 0.6));
  const hatSeller = person(0x101c33, 0x2a2f3a, 0xa8734a, null);
  hatSeller.position.set(0, 0, -1.05); hatStand.add(hatSeller);
  const sellerCap = nyCap(1.15); sellerCap.position.set(0, 1.92, 0); hatSeller.add(sellerCap);
  solid(21.3, -7.6, 1.7);
  // ticket scalper holding tickets up, calling out
  const scalper = person(0x7a2a6e, 0x2a2a33, 0x6e4526, 0xffd23e);
  scalper.position.set(25.4, 0, -8.0); scalper.rotation.y = -2.2; scene.add(scalper);
  const tickets = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const tk = box(0.34, 0.5, 0.02, i % 2 ? 0xf2ead8 : 0xcfe0ff, (i - 1.5) * 0.16, 0, i * 0.012, 0.7, 0);
    tk.rotation.z = (i - 1.5) * 0.28; tickets.add(tk);
  }
  const tkSign = sign("TICKETS", 0.85, "#f2ead8", "#101c33");
  tkSign.position.set(0, 0.05, 0.05); tkSign.scale.setScalar(0.7); tickets.add(tkSign);
  tickets.position.set(0.42, 2.15, 0.25); tickets.rotation.z = -0.3; scalper.add(tickets);
  const scalpSign = sign("TICKETS! TICKETS!", 2.4, "#14100c", "#ffd23e");
  scalpSign.position.set(25.4, 3.15, -8.0); scalpSign.rotation.y = -0.6; scene.add(scalpSign);
  // arrest officer + patrol car with opening rear door
  const copYank = officer(0x8a5a34); copYank.position.set(18.6, 0, -9.8); scene.add(copYank);
  const patrol2 = new THREE.Group(); patrol2.position.set(17.2, 0, -10.6); patrol2.rotation.y = 0.12; scene.add(patrol2);
  patrol2.add(box(4.4, 0.85, 1.9, 0xf2f4f7, 0, 0.72, 0, 0.35, 0.25));
  patrol2.add(box(4.42, 0.34, 1.92, 0x14264a, 0, 0.62, 0, 0.4, 0.3));
  patrol2.add(box(2.3, 0.8, 1.72, 0x16202e, -0.15, 1.5, 0, 0.2, 0.4));
  const polSign3 = sign("POLICE", 2.2, "#14264a", "#ffffff");
  polSign3.position.set(0, 0.78, 0.98); patrol2.add(polSign3);
  const lightR2 = box(0.85, 0.22, 0.55, 0xff2222, -0.55, 2.02, 0, 0.3, 0.2);
  lightR2.material = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 0.3 });
  const lightB2 = box(0.85, 0.22, 0.55, 0x2255ff, 0.35, 2.02, 0, 0.3, 0.2);
  lightB2.material = new THREE.MeshStandardMaterial({ color: 0x2255ff, emissive: 0x2255ff, emissiveIntensity: 0.3 });
  patrol2.add(lightR2, lightB2);
  for (const [wx, wz] of [[-1.55, 0.92], [1.55, 0.92], [-1.55, -0.92], [1.55, -0.92]]) {
    const wheel = cyl(0.42, 0.42, 0.28, 0x14161c, wx, 0.42, wz, 18, 0.7, 0.2);
    wheel.rotation.x = Math.PI / 2; patrol2.add(wheel);
  }
  const rearDoor = new THREE.Group(); rearDoor.position.set(-1.25, 0.95, 0.97); patrol2.add(rearDoor);
  rearDoor.add(box(1.05, 1.15, 0.07, 0xf2f4f7, 0.52, 0, 0, 0.35, 0.25));
  rearDoor.add(box(0.9, 0.5, 0.08, 0x16202e, 0.52, 0.32, 0, 0.2, 0.4));
  solid(17.2, -10.6, 2.4);
  refs.yankScene = { hatStand, hatSeller, scalper, tickets, scalpSign, cop: copYank,
    patrol: patrol2, rearDoor, lightR: lightR2, lightB: lightB2,
    carHome: { x: 17.2, z: -10.6, ry: 0.12 }, scalpHome: { x: 25.4, z: -8.0 } };

  return refs;
}
