// Bitcoin Bull Hood, true 3D. Camera behind Rob's Ooga bull, street level.
import * as THREE from "three";
import { buildBull, mat, COL } from "./bull.js";
import { buildWorld, solids, person, minerFans, occluders } from "./world.js";

const canvas = document.getElementById("hood");
const hud = document.getElementById("hud");
const helpEl = document.getElementById("help");
const mainBtn = document.getElementById("main-action");
const powerMeter = document.getElementById("power-meter");
const powerFill = document.getElementById("power-fill");
const speechEl = document.getElementById("speech");
const statusEl = document.getElementById("status");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 260);
camera.position.set(0, 2.9, 17.3); camera.lookAt(0, 2.0, 10.6);

scene.add(new THREE.HemisphereLight(0x9fc0ff, 0x4a3418, 1.3));
const moonLight = new THREE.DirectionalLight(0xdfe8ff, 1.5);
moonLight.position.set(28, 42, -20);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1536, 1536);
moonLight.shadow.camera.left = -38; moonLight.shadow.camera.right = 38;
moonLight.shadow.camera.top = 38; moonLight.shadow.camera.bottom = -38;
moonLight.shadow.camera.far = 120; moonLight.shadow.bias = -0.0006;
scene.add(moonLight);
const warm = new THREE.DirectionalLight(0xffb35c, 0.95);
warm.position.set(-18, 14, 26); scene.add(warm);

const refs = buildWorld(scene);
const bull = buildBull();
bull.root.scale.setScalar(1.14);
scene.add(bull.root);
// warm fill light that travels with Rob's bull so the gold always reads gold
const bullLight = new THREE.PointLight(0xffc46b, 26, 11, 1.7);
scene.add(bullLight);
// Mouse hover / tap destination ring: point where you want to go.
const hoverRing = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.58, 40),
  new THREE.MeshBasicMaterial({ color: 0xffa726, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
);
hoverRing.rotation.x = -Math.PI / 2;
hoverRing.position.y = 0.045;
hoverRing.visible = false;
scene.add(hoverRing);
let hoverUntil = 0, walkMarkerUntil = 0;

// ---------- state ----------
const player = { pos: new THREE.Vector3(0, 0, 10.6), heading: Math.PI, speed: 0, moving: false, vel: new THREE.Vector3() };
let timeScale = 1, qaNoRender = false;
let camYaw = 0, camPitch = 0.27, camDist = 6.1;
let walkTarget = null, pending = null, walkPath = [], stuckTimer = 0, lastProgressPos = null;
const keys = {};
let bananas = 100, sats = 100000, shitcoins = 3, loosieCount = 0;
const visited = {};
let speechUntil = 0, smokingUntil = 0, danceUntil = 0, climbUntil = 0, taxiRideUntil = 0, trainUntil = 0;
let heldMesh = null, heldUntil = 0;
const start = performance.now();
const HOOP = refs.hoop;
const SHOOT_SPOT = new THREE.Vector3(19.2, 0, 3.5);
const ball = { held: false, flying: false, scored: false, vel: new THREE.Vector3() };
let charging = false, chargeStart = 0, chargeKind = "shoot", suppressClickUntil = 0;
const GREEN_MIN = 62, GREEN_MAX = 82, GREEN_MID = 72;
let rolling = false;
const jamieState = { pos: new THREE.Vector3(9, 0, 13.6), mode: "roam", target: null,
  cooldownUntil: performance.now() + 25000, pitchIdx: 0, pauseUntil: 0, rideT: 0, rideStage: 0 };
const JAMIE_NPCS = [[-9,7.8],[-3.5,8.8],[6.5,7.8],[12.5,5],[-10,4.2],[-15,8],[17,8.6],[19,-8.6],[-19,-8.6],[0,7.2]];
const effects = []; // floating particles {mesh, vel, until}

// Dialogue queue: every line stays until Rob taps Next. Final line shows Done.
const speechSpeaker = document.getElementById("speech-speaker");
const speechText = document.getElementById("speech-text");
const speechNext = document.getElementById("speech-next");
const dialogueQueue = [];
let dialogueOpen = false;
let choicesOpen = false;
let actionCam = null;
let arrestCam = null; // clear side view of scalper arrest, Rob Dec 22 rule
function renderDialogue() {
  const item = dialogueQueue[0];
  if (!item) {
    dialogueOpen = false;
    speechEl.classList.remove("show");
    return;
  }
  dialogueOpen = true;
  const m = item.text.match(/^([A-Za-z][A-Za-z ]{1,24}):\s+(.*)$/s);
  speechSpeaker.textContent = m ? m[1] : "";
  speechText.textContent = m ? m[2] : item.text;
  speechNext.textContent = dialogueQueue.length > 1 ? "Next" : "Done";
  speechNext.style.display = "block";
  speechEl.classList.add("show");
  statusEl.textContent = item.text;
}
speechNext.addEventListener("click", () => {
  const item = dialogueQueue.shift();
  renderDialogue();
  if (item && item.resolve) item.resolve();
});
function say(text) {
  return new Promise(resolve => {
    dialogueQueue.push({ text, resolve });
    if (dialogueQueue.length === 1) renderDialogue();
    else speechNext.textContent = "Next";
  });
}
function dialogueBusy() { return dialogueOpen || choicesOpen || dialogueQueue.length > 0; }
function clearStaleDialogue() {
  // Movement is locked while talk is open, so stale talk cannot follow Rob.
  // This is only a safety clear for scripted rides and teleports.
  if (!dialogueQueue.length && !choicesOpen) {
    dialogueOpen = false;
    speechEl.classList.remove("show");
  }
}
function updateHud() {
  hud.textContent = `${Object.keys(visited).length}/18 spots · 🍌${bananas} · ${Math.round(sats / 1000)}k sats`;
}
function markVisited(name) {
  const was = !!visited[name]; visited[name] = true; updateHud();
  if (!was && Object.keys(visited).length === 18)
    setTimeout(() => say("You found every spot in the hood. King of Wall Street. ₿"), 5600);
}
function ding(freq = 880, ms = 420) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = ding._ac || (ding._ac = new AC());
    if (ac.state === "suspended") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.1, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + ms / 1000);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000);
  } catch (e) { /* bonus only */ }
}
function burst(pos, color, n = 14, up = 2.2) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.06, 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
    m.position.copy(pos);
    effects.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 2.4, up * (0.6 + Math.random() * 0.8), (Math.random() - 0.5) * 2.4),
      until: performance.now() + 1400 });
    scene.add(m);
  }
}
function showHeld(mesh, ms = 5200) {
  clearHeld();
  heldMesh = mesh; bull.handAnchor.add(mesh); heldUntil = performance.now() + ms;
}
function clearHeld() { if (heldMesh) { heldMesh.removeFromParent(); heldMesh = null; } }
function itemMesh(kind) {
  const g = new THREE.Group();
  if (kind === "ice") {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.36, 14), mat(0xf2ead8, 0.7, 0));
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), mat(0xff5a8a, 0.5, 0));
    top.position.y = 0.22; top.scale.y = 0.75; g.add(cup, top);
  } else if (kind === "water") {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.46, 12), mat(0x9fd4ff, 0.25, 0.05));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 10), mat(0x2266aa, 0.5, 0));
    cap.position.y = 0.28; g.add(b, cap);
  } else if (kind === "pizza") {
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.24, 0.62), new THREE.Vector2(0.24, 0.62)]);
    const slice = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }), mat(0xe8b45a, 0.8, 0));
    slice.rotation.x = -0.7; g.add(slice);
    for (const [x, y] of [[0, 0.42], [-0.1, 0.24], [0.1, 0.24]]) {
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10), mat(0xa02818, 0.8, 0));
      pep.position.set(x, y, 0.09); pep.rotation.x = Math.PI / 2 - 0.7; g.add(pep);
    }
  } else if (kind === "hat") {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 12), mat(0x101c33, 0.65, 0.05));
    dome.scale.y = 0.72; g.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.32), mat(0x101c33, 0.65, 0.05));
    brim.position.set(0, -0.03, 0.32); g.add(brim);
    const ny = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    ny.position.set(0, 0.03, 0.255); g.add(ny);
  } else if (kind === "banana") {
    const ban = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 8, 16, 2.1), mat(0xffd23e, 0.55, 0));
    ban.rotation.z = 2.2; g.add(ban);
  } else if (kind === "snack") {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.16), mat(0xe8d9b0, 0.85, 0)); g.add(s);
  } else if (kind === "sandwich") {
    const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.4, 6, 12), mat(0xe8c98a, 0.8, 0));
    roll.rotation.z = Math.PI / 2; g.add(roll);
    const filling = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.24), mat(0x8a5a34, 0.8, 0));
    filling.position.y = -0.04; g.add(filling);
    const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.28), mat(0xffd23e, 0.6, 0));
    cheese.position.y = 0.03; g.add(cheese);
  } else if (kind === "beer" || kind === "beerGreen") {
    const glass = kind === "beerGreen" ? 0x1d7a3a : 0xf2e6b8;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.52, 14), mat(glass, 0.15, 0.05));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.09, 0.24, 12), mat(glass, 0.15, 0.05));
    neck.position.y = 0.36; g.add(b, neck);
    const frost = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.13, 0.3, 14),
      new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.55, roughness: 0.9 }));
    frost.position.y = -0.08; g.add(frost);
  } else if (kind === "coin") {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 24), mat(COL.ORANGE, 0.35, 0.5));
    c.rotation.x = Math.PI / 2; g.add(c);
  }
  g.traverse(o => { o.castShadow = true; });
  return g;
}

// ---------- movement ----------
const PLAYER_R = 0.42;
function blocked(x, z, pad = PLAYER_R) {
  if (x < -27.5 || x > 27.5 || z < -12.6 || z > 19.6) return true;
  for (const s of solids) {
    const dx = x - s.x, dz = z - s.z, rr = s.r + pad;
    if (dx * dx + dz * dz < rr * rr) return true;
  }
  return false;
}
// Slide along walls: integrate, then push out of any solid circle.
// Tangential motion survives, so the bull glides around carts and lamps.
function resolveCollisions() {
  player.pos.x = Math.max(-27.5, Math.min(27.5, player.pos.x));
  player.pos.z = Math.max(-12.6, Math.min(19.6, player.pos.z));
  for (let iter = 0; iter < 3; iter++) {
    for (const s of solids) {
      const dx = player.pos.x - s.x, dz = player.pos.z - s.z;
      const rr = s.r + PLAYER_R, d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        player.pos.x = s.x + dx / d * rr;
        player.pos.z = s.z + dz / d * rr;
      }
    }
    // soft push from Jamie so bodies never snag
    const jx = player.pos.x - jamieState.pos.x, jz = player.pos.z - jamieState.pos.z;
    const jd2 = jx * jx + jz * jz;
    if (jamieState.mode !== "ride" && jd2 < 0.85 * 0.85 && jd2 > 1e-6) {
      const jd = Math.sqrt(jd2);
      player.pos.x = jamieState.pos.x + jx / jd * 0.85;
      player.pos.z = jamieState.pos.z + jz / jd * 0.85;
    }
  }
}
function nearestFree(x, z) {
  if (!blocked(x, z)) return new THREE.Vector3(x, 0, z);
  for (let r = 0.6; r < 6; r += 0.6)
    for (let a = 0; a < 12; a++) {
      const nx = x + Math.cos(a / 12 * Math.PI * 2) * r, nz = z + Math.sin(a / 12 * Math.PI * 2) * r;
      if (!blocked(nx, nz)) return new THREE.Vector3(nx, 0, nz);
    }
  return player.pos.clone();
}
// A* over a coarse grid so click-to-walk routes around carts, statue, buildings.
const GRID = { x0: -27, z0: -12, step: 0.9, nx: 61, nz: 36 };
function gridNode(i, j) { return { x: GRID.x0 + i * GRID.step, z: GRID.z0 + j * GRID.step }; }
function findPath(dest) {
  const goal = nearestFree(dest.x, dest.z);
  const si = Math.round((player.pos.x - GRID.x0) / GRID.step), sj = Math.round((player.pos.z - GRID.z0) / GRID.step);
  const gi = Math.round((goal.x - GRID.x0) / GRID.step), gj = Math.round((goal.z - GRID.z0) / GRID.step);
  const key = (i, j) => j * GRID.nx + i;
  const open = [{ i: si, j: sj, g: 0, f: 0, parent: null }];
  const seen = new Map([[key(si, sj), open[0]]]);
  const free = (i, j) => {
    if (i < 0 || j < 0 || i >= GRID.nx || j >= GRID.nz) return false;
    const n = gridNode(i, j);
    return !blocked(n.x, n.z, PLAYER_R + 0.3) || (i === gi && j === gj) || (i === si && j === sj);
  };
  let end = null, guard = 0;
  while (open.length && guard++ < 4000) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k].f < open[bi].f) bi = k;
    const cur = open.splice(bi, 1)[0];
    if (cur.i === gi && cur.j === gj) { end = cur; break; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = cur.i + di, nj = cur.j + dj;
      if (!free(ni, nj)) continue;
      if (di && dj && (!free(cur.i + di, cur.j) || !free(cur.i, cur.j + dj))) continue;
      const g = cur.g + Math.hypot(di, dj);
      const ex = seen.get(key(ni, nj));
      if (ex && ex.g <= g) continue;
      const node = { i: ni, j: nj, g, f: g + Math.hypot(gi - ni, gj - nj), parent: cur };
      seen.set(key(ni, nj), node); open.push(node);
    }
  }
  if (!end) return [goal];
  const pts = [];
  for (let n = end; n; n = n.parent) { const p = gridNode(n.i, n.j); pts.push(new THREE.Vector3(p.x, 0, p.z)); }
  pts.reverse(); pts.push(goal);
  // line-of-sight smoothing so paths look natural, not grid staircases
  const los = (a, b) => {
    const d = a.distanceTo(b), steps = Math.max(2, Math.ceil(d / 0.45));
    for (let k = 1; k < steps; k++) {
      const x = a.x + (b.x - a.x) * k / steps, z = a.z + (b.z - a.z) * k / steps;
      if (blocked(x, z, PLAYER_R + 0.22)) return false;
    }
    return true;
  };
  const smooth = [pts[0]];
  let anchor = 0;
  for (let i = 2; i < pts.length; i++) {
    if (!los(pts[anchor], pts[i])) { smooth.push(pts[i - 1]); anchor = i - 1; }
  }
  smooth.push(pts[pts.length - 1]);
  return smooth.slice(1);
}
function setWalkTarget(dest) {
  walkTarget = nearestFree(dest.x, dest.z);
  walkPath = findPath(walkTarget);
}
function facePoint(x, z) { player.heading = Math.atan2(x - player.pos.x, z - player.pos.z); }
function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
function jamiePos() { return jamieState.pos.clone(); }
function frameAction(face, label = "") {
  // Best clear view of the exact activity: bull and the person, counter,
  // hoop, dice or statue are both in frame from a raised three-quarter
  // side angle. Never a flat back view with the bull blocking the action,
  // and never framed from behind a building.
  const faceV = face.clone();
  const sep = Math.hypot(player.pos.x - faceV.x, player.pos.z - faceV.z);
  const target = player.pos.clone().multiplyScalar(0.38).add(faceV.clone().multiplyScalar(0.62));
  target.y = label === "Basketball" || label === "Streetball" ? 1.9 : 1.45;
  const backYaw = Math.atan2(player.pos.x - faceV.x, player.pos.z - faceV.z);
  // Wide three-quarter side angle, and pick the side whose whole camera
  // line is clear of lamp poles, signs, carts and buildings.
  const candidates = [0.5, 0.72, 0.95, 1.18, 1.42, 1.7].flatMap(o => [backYaw + o, backYaw - o]);
  const camProbe = (yaw) => {
    const d = Math.max(6.6, Math.min(9.6, 5.9 + sep * 0.72));
    return {
      x: target.x + Math.sin(yaw) * d,
      z: target.z + Math.cos(yaw) * d,
      d
    };
  };
  const blockScore = (yaw) => {
    const p = camProbe(yaw);
    let score = 0;
    for (let k = 1; k < 14; k++) {
      const x = p.x + (target.x - p.x) * k / 14;
      const z = p.z + (target.z - p.z) * k / 14;
      for (const sol of solids)
        if (Math.hypot(x - sol.x, z - sol.z) < sol.r * 0.72) score++;
      for (const occ of occluders) {
        const op = occ.getWorldPosition(new THREE.Vector3());
        if (occ.userData.occluderY) op.y = occ.userData.occluderY;
        if (op.y > 0.8 && op.y < 7 && Math.hypot(x - op.x, z - op.z) < (occ.userData.occluderR || 1))
          score += 6; // sign, awning or pole would block faces
      }
    }
    if (p.x < -28 || p.x > 28 || p.z < -13 || p.z > 20) score += 8;
    return score;
  };
  let yaw = candidates[0], bestScore = 1e9;
  for (const cand of candidates) {
    const score = blockScore(cand) + Math.abs(Math.abs(cand - backYaw) - 1.05) * 3;
    if (score < bestScore) { bestScore = score; yaw = cand; }
  }
  const dist = camProbe(yaw).d;
  actionCam = { target, yaw, pitch: 0.31, dist, label };
  camYaw = yaw; camPitch = 0.31; camDist = dist;
}
function frameCamera(stance, face, dist = 6.1) {
  // Kept for compatibility. Real activity framing happens on arrival in
  // frameAction, not when walking starts.
  camYaw = Math.atan2(stance.x - face.x, stance.z - face.z);
  camPitch = 0.24; camDist = dist;
}
function goDo(stance, face, fn, label, followJamie = false) {
  if (dialogueBusy()) return;
  actionCam = null;
  setWalkTarget(stance);
  pending = { stance: walkTarget.clone(), face: face.clone(), fn, label, followJamie };
}
function stepPending() {
  if (!pending) return;
  if (pending.followJamie) {
    const j = jamiePos((performance.now() - start) / 1000);
    pending.face.copy(j);
    pending.stance.set(j.x, 0, j.z - 1.7);
    if (!walkTarget || walkTarget.distanceTo(pending.stance) > 2.2) setWalkTarget(pending.stance);
  }
  const d = player.pos.distanceTo(pending.stance);
  if (d < 0.55 || (!walkTarget && d < 2.2)) {
    const { fn, face, label } = pending; pending = null; walkTarget = null; walkPath = [];
    player.vel.set(0, 0, 0);
    facePoint(face.x, face.z);
    frameAction(face, label);
    fn();
  }
}

// ---------- spots and actions ----------
const V = (x, z) => new THREE.Vector3(x, 0, z);
function buyVendor(spot, price, kind, line, stance, face) {
  if (player.pos.distanceTo(face) > 4.6) return goDo(stance, face, () => buyVendor(spot, price, kind, line, stance, face), spot);
  facePoint(face.x, face.z); frameAction(face, spot);
  if (sats < price) { say("Not enough game sats. Pawn a shitcoin or win Cee-lo bananas."); return; }
  sats -= price; markVisited(spot); showHeld(itemMesh(kind));
  say(`${line} Paid ${price.toLocaleString()} game sats. Wallet: ${sats.toLocaleString()} sats.`);
  burst(player.pos.clone().setY(2.2), 0xffd27a, 10, 1.6); updateHud();
}
const loosieLines = [
  "Jamie Miner: BITCOIN?! Bull, no! I said meme coins! I wanted a shitcoin that might pump, not real money that actually works. Ugh. Fine, I will take it, I am a bum, but I am upset about it.",
  "Jamie Miner: Bitcoin AGAIN? You are killing my business model, Bull. Meme coins have dreams. Bitcoin just sits there being valuable. Whatever, hand it over, rent is due under the bridge.",
  "Jamie Miner: Real sats again. Disgusting. I wanted a meme coin with a dog on it. But a bum cannot be picky, so thanks, I guess. I am still mad."
];
function buyLoosie() {
  const j = jamiePos((performance.now() - start) / 1000);
  if (player.pos.distanceTo(j) > 3.4)
    return goDo(V(j.x, j.z - 1.7), j, buyLoosie, "Jamie Miner", true);
  facePoint(j.x, j.z); frameAction(j, "Jamie Miner");
  if (sats < 500) { say("Not enough game sats for a loosie. Jamie says a meme coin would have been fine, which is exactly his problem."); return; }
  sats -= 500; loosieCount++; markVisited("Jamie Miner"); updateHud();
  (async () => {
    await say("Jamie Miner: Wait. Bitcoin? Why you handed me this crap? I wanted meme coins, Bull. Meme coins!");
    await say("Bitcoin Bull: Take it or leave it, Jamie.");
    await say("Jamie Miner: Fine. I will trade it for some XRP. But I am pissed doing it, Bull. Pissed.");
    smokingUntil = performance.now() + 9000;
    await say(`Bitcoin Bull lights the loosie and takes a smoke. Wallet: ${sats.toLocaleString()} sats.`);
    await say("Bitcoin Bull: There is your Bitcoin, Jamie. Now go find a real job and stop trying to scam people.");
    await say("Jamie Miner: A real job?! First Bitcoin, now career advice? I am a hustler, Bull. This is my job.");
  })();
}
function fakePrice() {
  return "$" + (97000 + Math.round(Math.sin(performance.now() / 90000) * 4200 + Math.random() * 600)).toLocaleString();
}
const MINER_CATALOG = [
  ["Antminer S21 XP", 45000, "the big boy, 270 terahash of pure heat"],
  ["Avalon Q heater miner", 30000, "hashes and heats the house, quiet as a fridge"],
  ["Bitaxe home miner", 8000, "little lottery miner for the desk"],
  ["Hashboard + fan parts kit", 12000, "spare board, fans and cables, back hashing tonight"]
];
let minerIdx = 0;
async function buyMiner() {
  facePoint(-21.5, 0.5); frameAction(V(-21.5, 0.5), "Bitcoin Mining Store");
  const [name, price, blurb] = MINER_CATALOG[minerIdx % MINER_CATALOG.length];
  minerIdx++;
  if (sats < price) {
    await say(`Mining man: ${name} is ${price.toLocaleString()} game sats, Bull. Wallet is light. Pawn a shitcoin, win some Cee-lo, come back.`);
    return;
  }
  sats -= price; markVisited("Bitcoin Mining Store"); updateHud();
  showHeld(itemMesh("coin"));
  burst(player.pos.clone().setY(2.3), 0xf7931a, 18, 2);
  await say(`Mining man: ${name}, ${blurb}. Paid in Bitcoin, ${price.toLocaleString()} game sats. No cards, no shitcoins, Bitcoin only in this store.`);
  await say(`Bitcoin Bull: Loaded up. Wallet: ${sats.toLocaleString()} sats. Heaters out front are free to warm your hands, courtesy of the hash.`);
}
let subwayRide = null;
async function rideSubway(fromEast) {
  if (subwayRide) return;
  const from = fromEast ? new THREE.Vector3(24.5, 0, 15.8) : new THREE.Vector3(-20, 0, 15.8);
  const to = fromEast ? new THREE.Vector3(-20, 0, 15.8) : new THREE.Vector3(24.5, 0, 15.8);
  await say(fromEast
    ? "Conductor: East side station. BTC train to the west side, all aboard, mind the gap."
    : "Conductor: West side station. BTC train to the east side, all aboard, mind the gap.");
  refs.train.visible = true;
  refs.train.position.copy(from); refs.train.rotation.y = fromEast ? Math.PI : 0;
  subwayRide = { from, to, t: 0, dur: 7 };
  walkTarget = null; walkPath = []; pending = null;
  ding(660, 600);
  await say("The train rumbles through the tunnel under the hood. Stations flash by: Charging Bull, Cee-lo Corner, Streetball Court. Next stop, the other side.");
  // wait for the ride to finish (frame loop moves train + bull)
  while (subwayRide) await new Promise(r => setTimeout(r, 200));
  refs.train.visible = false;
  player.pos.set(to.x + (fromEast ? 2.6 : -2.6), 0, 12.6);
  player.heading = fromEast ? -Math.PI / 2 : Math.PI / 2;
  camYaw = player.heading + Math.PI; camDist = 6.1; camPitch = 0.27;
  markVisited("Subway");
  await say(fromEast
    ? "Conductor: West side, last stop. Yonkers corner, pizza shop and the mining store this way. Stack sats, Bull."
    : "Conductor: East side, last stop. Streetball court, Yankee Stadium and the cooler waters this way. Stack sats, Bull.");
}
const SPOTS = [
  { name: "Charging Bull", face: V(0, 1.5), stance: V(1.8, 6.2), r: 12.5, label: "✋ Rub Horns + Photo Pose",
    fn: () => { ding(1320, 260); burst(V(0, 3.2), 0xffffff, 18, 1.2);
      say("You rub the charging bull horns and pose for a photo. Flash! Lucky bull, number go up."); } },
  { name: "Bitcoin Stock Exchange", face: V(0, -13), stance: V(0, -9.2), r: 7, label: "🔔 Ring Bell + Check Price",
    fn: () => { ding(880, 520); setTimeout(() => ding(1174, 520), 360);
      say(`You ring the exchange bell. DING DING DING! Bitcoin game price ${fakePrice()}. Bulls are charging.`); } },
  { name: "Trading Desk Cave", face: V(11.5, -12.2), stance: V(11.5, -8.9), r: 5.5, label: "📈 Check the Chart",
    fn: () => say("Trading desk cave chart says number go up. Diamond hands, no panic selling in this cave.") },
  { name: "Bodega", face: V(-19, -11.2), stance: V(-19, -8.6), r: 6, label: "🥪 AK's Bodega Menu",
    fn: () => bodegaMenu() },
  { name: "Pawn Shop", face: V(19, -11.5), stance: V(19, -8.2), r: 6, label: "💩 Pawn a Shitcoin for Bitcoin",
    fn: () => {
      if (shitcoins < 1) { say("Pawn man: You are out of shitcoins, Bull. Clean wallet, clean life."); return; }
      shitcoins--; sats += 25000; showHeld(itemMesh("coin")); updateHud();
      burst(player.pos.clone().setY(2.3), 0xf7931a, 18, 2);
      say(`Pawn man: One shitcoin dumped, 25,000 game sats paid. ${shitcoins} shitcoins left in your bag. Wallet: ${sats.toLocaleString()} sats.`);
    } },
  { name: "Pizza Slices", face: V(-11.1, 10.6), stance: V(-11.1, 7.6), r: 5.5, label: "🍕 Buy Pizza Slice (5,000 sats)",
    fn: () => buyVendor("Pizza Slices", 5000, "pizza", "Pizza man: One slice, 5,000 sats. Best slice in the hood, hot and ready.", V(-11.1, 7.6), V(-11.1, 10.6)) },
  { name: "Italian Ices", face: V(-7.9, 10.6), stance: V(-7.9, 7.6), r: 5.5, label: "🍧 Buy Italian Ice at Pizza Shop (2,000 sats)",
    fn: () => buyVendor("Italian Ices", 2000, "ice", "Pizza man: Italian ice from the freezer case inside the pizza shop, 2,000 sats. Rainbow, brain freeze free.", V(-7.9, 7.6), V(-7.9, 10.6)) },
  { name: "Banana Seller", face: V(12.5, 6.5), stance: V(12.5, 3.9), r: 5.5, label: "🍌 Buy Banana (500 sats)",
    fn: () => buyVendor("Banana Seller", 500, "banana", "Banana man: One banana, 500 sats. Potassium for the bull.", V(12.5, 3.9), V(12.5, 6.5)) },
  { name: "Bitcoin Mining Store", face: V(-21.5, 0.5), stance: V(-15.4, 0.5), r: 7.5, label: "⛏ Buy a Miner with Bitcoin",
    fn: () => buyMiner() },
  { name: "Water Seller", face: V(20.6, -5.6), stance: V(19.2, -4.2), r: 5.5, label: "💧 Buy Cooler Water (1,000 sats)", fn: () => buyVendor("Water Seller", 1000, "water", "Cooler man: Ice cold water, straight from the cooler. Yankee Stadium style, flip the lid, grab a bottle.", V(19.2, -4.2), V(20.6, -5.6)) },
  { name: "Subway", face: V(-20, 11), stance: V(-17.6, 9.2), r: 6, label: "🚇 Ride Subway to East Side",
    fn: () => rideSubway(false) },
  { name: "Streetball", face: V(19.5, 3.5), stance: SHOOT_SPOT, r: 8, label: "🏀 Pick Up Ball", ball: true,
    fn: () => pickUpBall() },
  { name: "Cee-lo Dice", face: V(-10, 2.5), stance: V(-10, 5.1), r: 5.5, label: "🎲 Hold Roll Cee-lo", dice: true,
    fn: () => say("Gangster: Yo Bull, jump in. Cash on the floor, dice against the wall. Hold Roll, release in the green. 4-5-6 takes the pot.") },
  { name: "Yankee Stadium", face: V(25.5, -12), stance: V(21.8, -9.4), r: 7, label: "⚾ Cheer at Yankee Stadium",
    fn: () => { ding(1046, 700); burst(V(23, 4), 0xcfe0ff, 22, 3);
      say("You cheer under the Yankee lights. Bronx energy, Bitcoin Bull energy. Same thing."); } },
  { name: "Yankee Hat Seller", face: V(21.3, -7.6), stance: V(20.2, -5.9), r: 5.5, label: "🧢 Buy Yankee Hat (2,000 sats)",
    fn: () => buyVendor("Yankee Hat Seller", 2000, "hat", "Hat man: Fresh navy Yankee hat, white NY, two thousand sats. Look like a Bronx legend, Bull.", V(20.2, -5.9), V(21.3, -7.6)) },
  { name: "Ticket Scalper", face: V(25.4, -8.0), stance: V(23.9, -6.6), r: 5.5, label: "🎟 Talk to Ticket Scalper",
    fn: () => say(arrest.phase === "sell"
      ? "Scalper: Tickets! Tickets! Best seats in the house, Bull, cash only, no questions. Hurry before the cops see me."
      : "Scalper is gone. The cop already hauled him off to jail for scalping.") },
  { name: "Bull Mural", face: V(-11.5, -11.8), stance: V(-11.5, -8.7), r: 5.5, label: "🎨 Spray the Mural Higher",
    fn: () => { burst(V(-11.5, 3.4), 0xf7931a, 20, 1.4);
      say("You spray the Bitcoin mural fresh and bright. Bitcoin only, written on the wall for everybody."); } },
  { name: "Yonkers Records", face: V(-24.5, 6), stance: V(-21.4, 6), r: 6, label: "🎵 Play the Boombox",
    fn: async () => {
      danceUntil = performance.now() + 30000;
      burst(V(-22.5, 2), 0xe2b8ff, 22, 2.6);
      openBoombox("ThlhSnRk21E");
      say("Storefront TV on. DMX, Mary J. Blige, The LOX. Pick a song on the screen, Bull dances outside. Close returns to the hood.");
    } },
  { name: "DMX Pitbull Tribute", face: V(-15.8, 14.8), stance: V(-13.6, 12.6), r: 5.5, label: "🐕 Pet the Pitbull",
    fn: () => { burst(V(-15.8, 2.1), 0xff5a8a, 16, 1.8);
      say("You pet the pitbull statue and fix his gold chain. DMX, rest in peace. Loyal forever."); } },
  { name: "Fire Escape", face: V(-26.5, -3), stance: V(-23.6, -3), r: 6, label: "🪜 Climb the Fire Escape",
    fn: () => { climbUntil = performance.now() + 5200;
      say("You climb the fire escape and look over the whole hood. King of Wall Street view."); } }
];
function spotAction(spot) {
  if (dialogueBusy()) return;
  if (player.pos.distanceTo(spot.stance) > 1.4 && !spot.ball && !spot.dice)
    return goDo(spot.stance, spot.face, () => { markVisited(spot.name); spot.fn(); }, spot.name);
  facePoint(spot.face.x, spot.face.z); frameAction(spot.face, spot.name);
  markVisited(spot.name);
  spot.fn();
}
let roboRideUntil = 0, roboStage = 0, roboStopUntil = 0;
function hailRobotaxi() {
  if (performance.now() < roboRideUntil) return;
  roboRideUntil = performance.now() + 24000;
  roboStage = 1;
  say("Robotaxi pulls up. No driver, just a screen that says welcome, Bitcoin Bull. Smooth, quiet, nobody pitching you anything.");
}
async function jamieRedLight() {
  roboStage = 2;
  jamieState.mode = "talk";
  jamieState.pos.set(player.pos.x + 2.1, 0, player.pos.z - 0.6);
  refs.jamie.position.copy(jamieState.pos);
  refs.jamie.rotation.y = Math.atan2(player.pos.x - jamieState.pos.x, player.pos.z - jamieState.pos.z);
  await say("Jamie Miner: Bull! Red light special! Window wash? Squeegee, bucket, crystal clear windshield, one dollar. I can see you in there, Bull.");
  await say("Bitcoin Bull: Jamie. Here is one dollar in meme coins. Leave me alone, you are so annoying. Go think of something related to Fred instead.");
  await say("Jamie Miner: Meme coins?! One whole dollar of meme coins... Fred. Fred. Hmm. I got ideas brewing already, Bull. You will see.");
  await say("The light turns green. The robotaxi rolls on, windshield exactly as dirty as before. Worth every meme coin.");
  jamieCooldown(60000);
  roboStage = 3;
  roboRideUntil = performance.now() + 5000;
}
function nearestCandidate() {
  if (ball.held) return { label: "🏀 Hold Shoot", hold: "shoot", fn: () => {} };
  if (player.pos.distanceTo(V(20.6, -5.6)) < 4.4)
    return { label: "💧 Buy Cooler Water (1,000 sats)", fn: () =>
      buyVendor("Yankee Stadium", 1000, "water", "Cooler man: Ice cold water, straight from the cooler. Yankee Stadium style, no cart needed.", V(19.2, -4.2), V(20.6, -5.6)) };
  for (const w of refs.washers || []) {
    if (Math.hypot(player.pos.x - w.x, player.pos.z - w.z) < 3.6)
      return { label: "🪟 Pay Window Washer (1,000 sats)", fn: () => {
        if (sats < 1000) { say("Not enough game sats for the window washer."); return; }
        sats -= 1000; updateHud();
        burst(V(w.x, 1.8), 0x9fd4ff, 16, 2);
        say("Window washer: Squeegee squeak, squeak. Clean windows, Bull. God bless, thank you for the sats.");
      } };
  }
  if (Math.hypot(player.pos.x - 6.5, player.pos.z - 9.8) < 3.6 && !shellBusy)
    return { label: "🐚 Play Shell Game (1,000 sats)", fn: () => goDo(V(6.5, 7.4), V(6.5, 9.8), () => playShellGame(), "Shell Game") };
  if (Math.hypot(player.pos.x + 17.9, player.pos.z - 0.5) < 2.0)
    return { label: "🔥 Warm Hands at Miner Heaters", fn: () => warmHands() };
  if (Math.hypot(player.pos.x - 24.5, player.pos.z - 12.5) < 5.5)
    return { label: "🚇 Ride Subway to West Side", fn: () => rideSubway(true) };
  if (Math.hypot(player.pos.x, player.pos.z + 3.4) < 3.6)
    return { label: "📸 Pose Holding Bull Balls", fn: () => goDo(V(0.55, -3.3), V(0, 0), async () => {
      burst(player.pos.clone().setY(2), 0xffffff, 22, 3);
      await say("Tourist: Yes! Hold the bull balls, smile! Wall Street luck, very famous photo!");
      await say("Bitcoin Bull: Tourists fly across the world for this. Stack sats, rub for luck, pose for the picture.");
      markVisited("Charging Bull");
    }, "Charging Bull") };
  let best = null, bd = 1e9;
  for (const s of SPOTS) {
    const d = player.pos.distanceTo(s.face);
    if (d < s.r && d < bd) { bd = d; best = s; }
  }
  const j = jamiePos((performance.now() - start) / 1000);
  const jd = player.pos.distanceTo(j);
  if (jd < 4.2 && jd < bd)
    return { label: "🪰 Jamie Miner is pestering you", fn: () => startJamiePitch(true) };
  if (roboStage === 3 && performance.now() >= roboRideUntil) {
    roboStage = 0;
    player.pos.set(2, 0, 13.2);
    say("Robotaxi: Destination reached. Thank you for riding. No tip needed, no loosies, no broker pitch.");
  }
  if (!best) {
    if (player.pos.z > 11.5 && Math.abs(player.pos.x) < 9 && performance.now() > roboRideUntil)
      return { label: "🤖 Hail Robotaxi", fn: hailRobotaxi };
    return null;
  }
  if (best.dice && player.pos.distanceTo(best.face) < 4.4)
    return { label: "🎲 Hold Roll Cee-lo (10 bananas)", hold: "dice", fn: () => spotAction(best) };
  return { label: best.label, fn: () => spotAction(best) };
}
function guideNext() {
  if (dialogueBusy()) return;
  let best = null, bd = 1e9;
  for (const s of SPOTS) {
    if (visited[s.name]) continue;
    const d = player.pos.distanceTo(s.face);
    if (d < bd) { bd = d; best = s; }
  }
  if (!visited["Jamie Miner"]) {
    const j = jamiePos((performance.now() - start) / 1000);
    if (player.pos.distanceTo(j) < bd) { startJamiePitch(true); return; }
  }
  if (!best) { say("Every spot found. King of Wall Street. ₿"); return; }
  goDo(best.stance, best.face, () => { facePoint(best.face.x, best.face.z); markVisited(best.name); best.fn(); }, best.name);
}

// Yonkers Records storefront TV: official YouTube embed, branding visible
const boomboxScreen = document.getElementById("boombox-screen");
const boomboxFrame = document.getElementById("boombox-frame");
function openBoombox(videoId) {
  boomboxFrame.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  boomboxScreen.classList.add("show");
  danceUntil = performance.now() + 240000;
}
document.querySelectorAll("#boombox-songs button[data-song]").forEach(btn =>
  btn.addEventListener("click", () => openBoombox(btn.dataset.song)));
document.getElementById("boombox-close").addEventListener("click", () => {
  boomboxFrame.src = ""; boomboxScreen.classList.remove("show"); danceUntil = 0;
});

// ---------- basketball ----------
function pickUpBall() {
  if (ball.held || ball.flying) return;
  const bp = refs.ball.position;
  if (Math.hypot(player.pos.x - bp.x, player.pos.z - bp.z) > 2.2) {
    goDo(V(bp.x, bp.z), V(bp.x, bp.z), pickUpBall, "Basketball");
    return;
  }
  ball.held = true; markVisited("Streetball");
  facePoint(HOOP.x, HOOP.z); frameAction(HOOP, "Basketball");
  setWalkTarget(SHOOT_SPOT);
  say("Ball picked up. Walking to the shooting spot, facing the hoop. Hold Shoot, release in the green.");
}
function shotError(power) {
  const off = power - GREEN_MID, inGreen = power >= GREEN_MIN && power <= GREEN_MAX;
  return { along: off * 0.05, side: inGreen ? (Math.random() - 0.5) * 0.14
    : (Math.random() - 0.5) * Math.min(1.3, 0.35 + Math.abs(off) * 0.033), inGreen };
}
function shootBall(power = GREEN_MID) {
  if (!ball.held) { pickUpBall(); return; }
  facePoint(HOOP.x, HOOP.z); walkTarget = null; pending = null;
  ball.held = false; ball.flying = true; ball.scored = false;
  const b = refs.ball;
  b.position.set(player.pos.x + Math.sin(player.heading) * 0.7, 2.15, player.pos.z + Math.cos(player.heading) * 0.7);
  const dx = HOOP.x - b.position.x, dz = HOOP.z - b.position.z;
  const dist = Math.hypot(dx, dz), flight = Math.max(0.8, Math.min(1.45, dist / 7.2));
  const se = shotError(power), ux = dx / dist, uz = dz / dist;
  const tx = HOOP.x + ux * se.along - uz * se.side, tz = HOOP.z + uz * se.along + ux * se.side;
  ball.vel.set((tx - b.position.x) / flight,
    (HOOP.y - b.position.y + 0.5 * 17 * flight * flight) / flight,
    (tz - b.position.z) / flight);
  say(se.inGreen ? "Green release! Shot is up..." :
    power < GREEN_MIN ? "Too short. Hold longer, release in the green." : "Too long. Release sooner, in the green.");
}
function stepBall(dt) {
  const b = refs.ball;
  if (ball.held) {
    b.position.set(player.pos.x + Math.sin(player.heading) * 0.85, 1.55 + Math.sin(performance.now() / 280) * 0.06,
      player.pos.z + Math.cos(player.heading) * 0.85);
    return;
  }
  if (!ball.flying && b.position.y <= 0.33 && ball.vel.lengthSq() < 0.01) return;
  const prevY = b.position.y;
  ball.vel.y -= 17 * dt;
  b.position.addScaledVector(ball.vel, dt);
  b.rotation.x += dt * 6;
  const rimD = Math.hypot(b.position.x - HOOP.x, b.position.z - HOOP.z);
  if (ball.flying && !ball.scored && ball.vel.y < 0 && prevY > HOOP.y && b.position.y <= HOOP.y && rimD < 0.3) {
    ball.scored = true; b.position.x = HOOP.x; b.position.z = HOOP.z;
    ball.vel.multiplyScalar(0.12); ball.vel.y = -2.4;
    bananas += 5; updateHud();
    say(`SWISH! Nothing but net. Plus 5 bananas. Stack: ${bananas}. Pick the ball up and shoot again.`);
    burst(HOOP.clone(), 0x7dff9a, 16, 1.6);
  } else if (ball.flying && ball.vel.y < 0 && Math.abs(b.position.y - HOOP.y) < 0.2 && rimD >= 0.3 && rimD < 0.58) {
    const nx = (b.position.x - HOOP.x) / rimD, nz = (b.position.z - HOOP.z) / rimD;
    ball.vel.set(nx * 2.4, Math.abs(ball.vel.y) * 0.3, nz * 2.4);
    say("Off the rim! No good. Chase the rebound and pick it up.");
  }
  if (b.position.x > 23.2 && b.position.y > 2.9 && b.position.y < 4.3 && Math.abs(b.position.z - HOOP.z) < 0.95 && ball.vel.x > 0) {
    b.position.x = 23.2; ball.vel.x = -Math.abs(ball.vel.x) * 0.55;
    if (!ball.scored) say("Off the backboard. Pick it up and shoot again.");
  }
  if (b.position.y < 0.32) {
    b.position.y = 0.32;
    if (Math.abs(ball.vel.y) > 1.5) ball.vel.y = Math.abs(ball.vel.y) * 0.6;
    else {
      ball.vel.y = 0;
      const fr = Math.max(0, 1 - dt * 2.2); ball.vel.x *= fr; ball.vel.z *= fr;
      if (Math.hypot(ball.vel.x, ball.vel.z) < 0.22) {
        ball.vel.set(0, 0, 0);
        if (ball.flying) { ball.flying = false; if (!ball.scored) say("Ball is loose on the court. Walk up and tap Pick Up Ball."); }
      }
    }
  }
  b.position.x = Math.max(-27, Math.min(27, b.position.x));
  b.position.z = Math.max(-12, Math.min(19, b.position.z));
}

// ---------- Cee-lo ----------
function ceelo(d) {
  const a = [...d].sort((m, n) => m - n);
  if (a[0] === 4 && a[1] === 5 && a[2] === 6) return { rank: 100, label: "4-5-6 instant win" };
  if (a[0] === 1 && a[1] === 2 && a[2] === 3) return { rank: -100, label: "1-2-3 instant lose" };
  if (a[0] === a[1] && a[1] === a[2]) return { rank: 50 + a[0], label: `triple ${a[0]}s` };
  if (a[0] === a[1]) return { rank: a[2], label: `point ${a[2]}` };
  if (a[1] === a[2]) return { rank: a[0], label: `point ${a[0]}` };
  return null;
}
const rollThree = () => [0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6));
function handRoll() {
  let d = rollThree(), h = ceelo(d), g = 0;
  while (!h && g++ < 40) { d = rollThree(); h = ceelo(d); }
  return { dice: d, hand: h };
}
function showDice(d) {
  refs.diceMeshes.forEach((m, i) => {
    m.material.map = refs.diceTex[d[i] - 1]; m.material.needsUpdate = true;
    m.rotation.set(Math.random() * 0.6, Math.random() * 0.6, 0);
    m.position.y = 1.19 + Math.random() * 0.25;
  });
}
function rollDice(power = GREEN_MID) {
  if (rolling) return;
  if (bananas < 10) { bananas = 100; updateHud(); say("Broke? The hood spots you 100 bananas. Roll again, Bull."); return; }
  rolling = true; markVisited("Cee-lo Dice"); facePoint(-10, 2.5); frameAction(V(-10, 2.5), "Cee-lo Dice");
  say("Gangster: Bull is in. 10 bananas in the pot, cash on the floor. Shoot your shot.");
  let spins = 0;
  const iv = setInterval(() => {
    showDice(rollThree());
    if (++spins < 9) return;
    clearInterval(iv);
    let mine = handRoll();
    const inGreen = power >= GREEN_MIN && power <= GREEN_MAX;
    if (inGreen && mine.hand.rank < 0) mine = handRoll(); // green release, lucky reroll
    showDice(mine.dice);
    setTimeout(() => {
      let msg;
      if (mine.hand.rank === 100) { bananas += 10; msg = `4-5-6! Instant win, Bull. Banker does not even roll. You win 10 bananas. Stack: ${bananas}`; }
      else if (mine.hand.rank === -100) { bananas -= 10; msg = `1-2-3. Instant lose. Banker takes 10 bananas. Stack: ${bananas}`; }
      else {
        const bank = handRoll(); showDice(bank.dice);
        if (mine.hand.rank > bank.hand.rank) { bananas += 10; msg = `You rolled ${mine.dice.join("-")} (${mine.hand.label}). Banker rolled ${bank.dice.join("-")} (${bank.hand.label}). You win 10 bananas. Stack: ${bananas}`; }
        else if (mine.hand.rank < bank.hand.rank) { bananas -= 10; msg = `You rolled ${mine.dice.join("-")} (${mine.hand.label}). Banker rolled ${bank.dice.join("-")} (${bank.hand.label}). Banker takes 10 bananas. Stack: ${bananas}`; }
        else msg = `Push. Both ${mine.hand.label}. Bananas stay. Stack: ${bananas}`;
      }
      say(msg); rolling = false; updateHud();
    }, 750);
  }, 95);
}


// ---------- warm hands at the miner heaters ----------
let warmUntil = 0;
async function warmHands() {
  facePoint(-19.6, 0.5); frameAction(V(-19.6, 0.5), "Miner Heaters");
  warmUntil = performance.now() + 6000;
  markVisited("Bitcoin Mining Store");
  for (let i = 0; i < 3; i++)
    setTimeout(() => burst(new THREE.Vector3(-18.4, 1.5, 0.5), 0xffc46b, 8, 1.4), i * 900);
  await say("Bitcoin Bull: It is chilly out here. Hands out, right over the miner heaters. Ahh, that hot hash air.");
  await say("The fans hum, warm air rolls over your hands, steam curls off your knuckles. Hashrate hums, sats stack, winter loses.");
}

// ---------- AK's bodega menu ----------
let eatUntil = 0;
async function bodegaBuy(name, price, kind, akLine, bullLine) {
  if (sats < price) { await say(`AK: ${name} is ${price.toLocaleString()} game sats, Bull. Come back when the wallet is heavier, I got you.`); return; }
  sats -= price; markVisited("Bodega"); updateHud();
  showHeld(itemMesh(kind), 7000);
  eatUntil = performance.now() + 5200;
  burst(player.pos.clone().setY(2.2), 0xffd27a, 12, 1.6);
  await say(akLine);
  await say(`${bullLine} Paid ${price.toLocaleString()} game sats. Wallet: ${sats.toLocaleString()} sats.`);
}
async function bodegaMenu() {
  facePoint(-19, -11.2); frameAction(V(-19, -11.2), "Bodega");
  await say("AK: Yo, Bitcoin Bull. Welcome to my bodega. Chopped cheese on the grill going viral, bacon egg and cheese any time, Coronas and Heinekens frozen in the fridge. What you want?");
  showChoices("🥪 Food off the grill", () => {
    showChoices("🧀 Chopped Cheese (3,000 sats)", () => bodegaBuy("Chopped cheese", 3000, "sandwich",
        "AK: Chopped cheese, chopped right on the grill, cheese melting, hero roll toasted. This the viral one, Bull.",
        "Bitcoin Bull takes a bite. YUM. That chopped cheese is worth every sat."),
      "🍳 Bacon Egg + Cheese (2,500 sats)", () => bodegaBuy("Bacon egg and cheese", 2500, "sandwich",
        "AK: Bacon egg and cheese, salt pepper ketchup, on a roll. Classic Yonkers breakfast, any hour.",
        "Bitcoin Bull takes a bite. YUM. Bacon egg and cheese never misses."),
      "AK", "Grill is hot, Bull. Pick one.");
  }, "🍺 Frozen beer", () => {
    showChoices("🍺 Frozen Corona (2,000 sats)", () => bodegaBuy("Frozen Corona", 2000, "beer",
        "AK: Corona out the freezer, ice crystals in the neck. Careful, brain freeze is real.",
        "Bitcoin Bull takes a sip. GLUG. Frozen Corona, ice cold."),
      "🍺 Frozen Heineken (2,000 sats)", () => bodegaBuy("Frozen Heineken", 2000, "beerGreen",
        "AK: Heineken frozen solid green, frost on the bottle. Straight from the coldest fridge in Yonkers.",
        "Bitcoin Bull takes a sip. GLUG. Frozen Heineken hits different."),
      "AK", "Fridge is freezing, Bull. Pick one.");
  }, "AK", "What you want, Bull?");
}

// ---------- Jamie Miner, persistent pest ----------
const choicesEl = document.getElementById("choices");
const choiceA = document.getElementById("choice-a");
const choiceB = document.getElementById("choice-b");
let choiceFns = [null, null];
async function showChoices(aLabel, aFn, bLabel, bFn, speaker = "Jamie Miner", prompt = "What do you say, Bull?") {
  choicesOpen = true;
  while (dialogueQueue.length) await new Promise(r => setTimeout(r, 120));
  speechEl.appendChild(choicesEl);
  speechSpeaker.textContent = speaker;
  speechText.textContent = prompt;
  speechNext.style.display = "none";
  speechEl.classList.add("show");
  choiceA.textContent = aLabel; choiceB.textContent = bLabel;
  choiceFns = [aFn, bFn]; choicesEl.style.display = "flex";
}
function hideChoices() {
  choicesEl.style.display = "none"; choiceFns = [null, null];
  // Keep movement locked briefly so the chosen action can open its talk
  // before Rob can walk away and leave stale dialogue behind.
  setTimeout(() => { if (!dialogueQueue.length) { choicesOpen = false; clearStaleDialogue(); } }, 900);
  if (!dialogueQueue.length) speechEl.classList.remove("show");
}
choiceA.addEventListener("click", () => { const f = choiceFns[0]; hideChoices(); if (f) f(); });
choiceB.addEventListener("click", () => { const f = choiceFns[1]; hideChoices(); if (f) f(); });
const choiceC = document.getElementById("choice-c");
choiceC.style.display = "none";
let choiceFnC = null;
choiceC.addEventListener("click", () => { const f = choiceFnC; choiceC.style.display = "none"; choiceFnC = null; hideChoices(); if (f) f(); });
async function showChoices3(labels, fns, speaker, prompt) {
  await showChoices(labels[0], fns[0], labels[1], fns[1], speaker, prompt);
  choiceC.textContent = labels[2]; choiceFnC = fns[2]; choiceC.style.display = "block";
}
// cigarette Jamie holds up when pitching a loosie
const jamieCig = new THREE.Group();
const jcBody = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 8), mat(0xf6f2e8, 0.8, 0));
jcBody.rotation.z = 1.1;
const jcTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a1a }));
jcTip.position.set(0.19, 0.1, 0);
jamieCig.add(jcBody, jcTip);
jamieCig.position.set(0.42, 1.05, 0.35); jamieCig.visible = false;
refs.jamie.add(jamieCig);
const JAMIE_PITCHES = [
  "Jamie Miner: Hey. Hey Bull. You got a dollar? Just a dollar. I am good for it, I swear on my meme coins.",
  "Jamie Miner: Boss, quick question. You need a paid speaker for anything? I do weddings, funerals, crypto conferences. Very motivational.",
  "Jamie Miner: Bull, between us, I am a licensed insured securities broker. Totally legit. I can double your sats by Friday.",
  "Jamie Miner: You holding any meme coins? I got a hot one, dog on it, going to the moon. Dollar to get in, Bull.",
  "Jamie Miner: Need a ride somewhere? I am an Uber driver too. Five stars, probably. Car only smells a little like loosies.",
  "Jamie Miner: Bull, I also wash windows. Squeegee, bucket, the whole setup. I will make any windshield shine, cheap."
];
function jamieCooldown(ms = 50000) {
  jamieState.mode = "roam"; jamieState.cooldownUntil = performance.now() + ms;
  jamieCig.visible = false; hideChoices();
}
async function startJamiePitch(force = false) {
  if (jamieState.mode === "talk" || jamieState.mode === "ride" || jamieState.mode === "shell") return;
  if (shellBusy || dialogueBusy()) return;
  if (!force && performance.now() < jamieState.cooldownUntil) return;
  jamieState.mode = "talk";
  const j = jamieState.pos;
  facePoint(j.x, j.z); frameAction(j, "Jamie Miner");
  refs.jamie.rotation.y = Math.atan2(player.pos.x - j.x, player.pos.z - j.z);
  const pitch = JAMIE_PITCHES[jamieState.pitchIdx % JAMIE_PITCHES.length];
  jamieState.pitchIdx++;
  await say(pitch);
  if (jamieState.mode !== "talk") return;
  if (pitch.includes("wash windows")) {
    {
      showChoices("🪟 Pay Jamie to Wash Windows (1,000 sats)", () => {
          if (sats < 1000) { say("Not enough game sats. Jamie says a meme coin would work, which is exactly his problem."); jamieCooldown(45000); return; }
          sats -= 1000; markVisited("Jamie Miner"); updateHud();
          burst(jamieState.pos.clone().setY(1.8), 0x9fd4ff, 18, 2);
          (async () => {
            await say("Jamie Miner: Look at that shine, Bull. Crystal clear. Best window washer in the hood, also a broker, also a speaker.");
            await say("Bitcoin Bull: There is your sats, Jamie. Now go find a real job and stop trying to scam people.");
            jamieCooldown(65000);
          })();
        },
        "No Thanks", async () => {
          await say("Jamie Miner: No wash? Fine. You want a loosie instead? Fresh cigarette, right here.");
          jamieCig.visible = true;
          showChoices("🚬 Buy Loosie (500 sats)", () => { jamieCig.visible = false; jamieCooldown(65000); buyLoosie(); },
            "No", () => { jamieCig.visible = false;
              say("Jamie Miner: Tough crowd. I will be back, Bull. I always come back.", 4200); jamieCooldown(45000); });
        });
    }
    return;
  }
  {
    jamieCig.visible = true;
    await say("Jamie Miner: Forget that. You want to buy a loosie? Look, fresh cigarette, right here. Five hundred sats, Bull.");
    showChoices("🚬 Buy Loosie (500 sats)", () => { jamieCig.visible = false; jamieCooldown(65000); buyLoosie(); },
      "No Thanks", async () => {
        jamieCig.visible = false;
        await say("Jamie Miner: No loosie? Fine. You need a ride somewhere? I am an Uber driver. I will take you around the block, cheap.");
        showChoices("🚕 Take Ride", () => startJamieRide(),
          "No", async () => {
            await say("Jamie Miner: No ride, no loosie, no dollar. Tough crowd. I will be back, Bull. I always come back.");
            jamieCooldown(45000);
          });
      });
  }
}
function startJamieRide() {
  hideChoices(); jamieCig.visible = false;
  jamieState.mode = "ride"; jamieState.rideT = 0; jamieState.rideStage = 0;
  markVisited("Jamie Miner");
  say("Jamie Miner: Get in, get in. Uber Jamie guided tour, whole hood, every spot. Seatbelt is decorative, do not touch it. Tap Next when you are ready and we roll.");
  taxiRideUntil = performance.now() + 90000;
}
// Guided tour: narration fires as the car passes each place. Car pauses
// while a dialogue line is open, so Rob reads at his own pace with Next.
// [car waypoint, narration, spot to pan camera toward]
const TOUR = [
  [[2,15.8], null, [0,1.5]],
  [[-8,14.6], "Jamie Miner: On your left, the window washers. Squeegee guys. I taught them everything, probably. They owe me a dollar.", [-7.5,15.4]],
  [[-17,12.8], "Jamie Miner: West side. Subway entrance, Yonkers corner, DMX pitbull. Legends, Bull. Even I do not pitch the pitbull.", [-17,13.5]],
  [[-19,5], "Jamie Miner: Bitcoin mining store. Miners and parts for Bitcoin, heaters out front warming everybody's hands. Chilly out, Bull?", [-21,0.5]],
  [[-17,-3], "Jamie Miner: Bodega up the corner, AK runs it. Chopped cheese viral, frozen Coronas in the fridge. Tell him Jamie sent you. He will charge you extra.", [-19,-11.2]],
  [[-12,-7], "Jamie Miner: Bitcoin only mural. Spray it higher if you want. I offered to paint myself on it. They said no. Their loss.", [-11.5,-11.8]],
  [[-4,-7.4], "Jamie Miner: Bitcoin Stock Exchange. Big orange coin, real Bitcoin symbol. Ring the bell sometime, Bull. Very official.", [0,-13]],
  [[3,-7], "Jamie Miner: Charging Bull statue, Wall Street style. Tourists in line front and back, one under the back holding the balls. Rub the horns for luck.", [0,1.5]],
  [[11,-7], "Jamie Miner: Trading Desk Cave and the pawn shop. Pawn takes shitcoins, gives Bitcoin. I pawned a meme coin there once. Got nothing. Nothing, Bull.", [15,-11.5]],
  [[18,-5], "Jamie Miner: Yankee Stadium lights. Cooler guys selling water outside, ice cold, no cart. That is the real New York way.", [23,-8]],
  [[22,1], "Jamie Miner: Streetball court. Pick up the ball, hold Shoot, release in the green. Even you can make that one, Bull.", [22.9,3.5]],
  [[21,8], "Jamie Miner: East subway entrance. BTC train runs under the whole hood to the west side. Robotaxis too. That car is coming for my job, Bull.", [24.5,12.5]],
  [[14,11.5], "Jamie Miner: Banana cart, shell game crate. Shell man is fair, mostly. When I run it, well. You know how that goes.", [9,10]],
  [[6,10.8], "Jamie Miner: Pizza shop. Slices and Italian ices inside, freezer case by the counter. Best slice in Yonkers, probably.", [-9.5,10.6]],
  [[-2,9.6], "Jamie Miner: Cee-lo circle. Gangsters, cash on the floor. Hold Roll, release in the green. Do not bet your chain, Bull.", [-10,2.5]],
  [[2,14.6], "Jamie Miner: And that is the whole hood, Bull. Every spot. Five stars for the tour, right? Right?", [0,1.5]]
];
let tourLook = null;
function stepJamie(dt, t) {
  if (jamieState.mode === "shell") return;
  const now = performance.now();
  const j = jamieState.pos;
  if (jamieState.mode === "ride") {
    // pause the tour while Rob is reading dialogue
    if (!dialogueBusy()) jamieState.rideT += dt;
    const rt = jamieState.rideT;
    const segDur = 5.4, total = segDur * (TOUR.length - 1);
    const seg = Math.min(TOUR.length - 2, Math.floor(rt / segDur));
    const fRaw = Math.min(1, rt / segDur - seg);
    const fLin = Math.max(0, Math.min(1, (fRaw - 0.14) / 0.72)); // slow stop at each spot
    const f = fLin * fLin * (3 - 2 * fLin);
    const [x1, z1] = TOUR[seg][0], [x2, z2] = TOUR[seg + 1][0];
    const tx = x1 + (x2 - x1) * f, tz = z1 + (z2 - z1) * f;
    refs.taxi.position.set(tx, 0, tz);
    refs.taxi.rotation.y = Math.atan2(x2 - x1, z2 - z1) - Math.PI / 2;
    player.heading = Math.atan2(x2 - x1, z2 - z1);
    // bull visible in the passenger seat, Jamie driving beside him
    const px = Math.cos(player.heading), pz = -Math.sin(player.heading);
    player.pos.set(tx + px * 0.42, 0.82, tz + pz * 0.42);
    j.set(tx - px * 0.42 + Math.sin(player.heading) * 0.35, 0.62, tz - pz * 0.42 + Math.cos(player.heading) * 0.35);
    refs.jamie.rotation.y = player.heading;
    walkTarget = null; walkPath = []; pending = null;
    // elevated camera outside/behind the car, panning toward each spot
    const look = TOUR[seg + 1][2] || TOUR[seg][2];
    tourLook = new THREE.Vector3(look[0], 1.8, look[1]);
    const spotYaw = Math.atan2(tx - look[0], tz - look[1]);
    const behindYaw = player.heading + Math.PI;
    let dy = (spotYaw - behindYaw) % (Math.PI * 2);
    if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2;
    const desiredYaw = behindYaw + dy * 0.62;
    camYaw = angleLerp(camYaw, desiredYaw, 1 - Math.exp(-1.7 * dt));
    camDist += (11.5 - camDist) * Math.min(1, dt * 1.6);
    camPitch += (0.42 - camPitch) * Math.min(1, dt * 1.6);
    if (jamieState.rideStage <= seg + 1 && TOUR[seg + 1][1] && fRaw > 0.55) {
      jamieState.rideStage = seg + 2;
      say(TOUR[seg + 1][1]);
    }
    if (rt >= total && !dialogueBusy()) {
      tourLook = null; camDist = 6.1; camPitch = 0.27;
      player.pos.set(2, 0, 13.2); j.set(4.2, 0, 13.8);
      refs.taxi.position.set(2, 0, 16.2); refs.taxi.rotation.y = 0;
      (async () => {
        await say("Bitcoin Bull: Tour is over, Jamie. Go find a real job and stop trying to scam people.");
        await say("Jamie Miner: Scam? Bull, I am a hustler with many jobs. Speaker, broker, driver, window washer. That is basically a resume.");
        jamieCooldown(70000);
      })();
      jamieState.mode = "talk";
    }
    refs.jamie.position.copy(j);
    return;
  }
  if (jamieState.mode === "talk") { refs.jamie.position.copy(j); return; }
  // roam: pest NPCs, then come bother the player
  if (!jamieState.target || j.distanceTo(jamieState.target) < 0.8) {
    if (now > jamieState.pauseUntil) {
      const toPlayer = !dialogueBusy() && now > jamieState.cooldownUntil && player.pos.distanceTo(j) < 26;
      if (toPlayer) jamieState.target = player.pos.clone();
      else {
        const npc = JAMIE_NPCS[Math.floor(Math.random() * JAMIE_NPCS.length)];
        jamieState.target = new THREE.Vector3(npc[0] + (Math.random()-0.5)*1.6, 0, npc[1] + (Math.random()-0.5)*1.6);
      }
      jamieState.pauseUntil = now + 2600 + Math.random() * 2600;
    }
  }
  if (jamieState.target && now > jamieState.pauseUntil - 2600) {
    const d = j.distanceTo(jamieState.target);
    const nearPlayer = player.pos.distanceTo(j) < 3.1;
    if (nearPlayer && now > jamieState.cooldownUntil) { startJamiePitch(); }
    else if (d > 0.85) {
      const dir = jamieState.target.clone().sub(j).setY(0).normalize();
      j.addScaledVector(dir, Math.min(d, 2.35 * dt));
      refs.jamie.rotation.y = Math.atan2(dir.x, dir.z);
      j.y = Math.abs(Math.sin(t * 8)) * 0.05;
    } else if (player.pos.distanceTo(j) < 9 && Math.random() < dt * 0.12) {
      say(JAMIE_PITCHES[Math.floor(Math.random() * JAMIE_PITCHES.length)], 4200);
      jamieState.pauseUntil = now + 5000;
    }
  }
  refs.jamie.position.copy(j);
}

// ---------- charge (hold shoot / roll) ----------
function startCharge(kind) {
  if (charging) return;
  if (kind === "shoot" && !ball.held) return;
  chargeKind = kind; charging = true; chargeStart = performance.now();
  walkTarget = null; pending = null;
  if (kind === "shoot") { facePoint(HOOP.x, HOOP.z); frameAction(HOOP, "Basketball"); }
  else { facePoint(-10, 2.5); frameAction(V(-10, 2.5), "Cee-lo Dice"); }
  powerMeter.style.display = "block";
  powerMeter.querySelector(".power-label").textContent =
    kind === "dice" ? "Hold Roll, release in the green" : "Hold Shoot, release in the green";
}
function releaseCharge() {
  if (!charging) return;
  charging = false;
  const power = Math.max(0, Math.min(100, (performance.now() - chargeStart) / 14));
  powerMeter.style.display = "none";
  suppressClickUntil = performance.now() + 450;
  if (chargeKind === "dice") rollDice(power); else shootBall(power);
}

// ---------- input ----------
let helpGone = false;
function dismissHelp() {
  if (helpGone) return; helpGone = true;
  helpEl.classList.add("gone");
  setTimeout(() => helpEl.style.display = "none", 600);
}
setTimeout(dismissHelp, 9000);
window.addEventListener("keydown", (e) => {
  if (dialogueBusy() && e.key !== "Enter") { keys[e.key.toLowerCase()] = false; return; }
  if (dialogueBusy() && e.key === "Enter") { speechNext.click(); return; }
  keys[e.key.toLowerCase()] = true; dismissHelp();
  if (e.key === " ") { e.preventDefault(); if (!e.repeat) { const c = nearestCandidate(); if (c && c.hold) startCharge(c.hold); } }
  if (e.key.toLowerCase() === "e" && !e.repeat) { const c = nearestCandidate(); if (c && !c.hold) c.fn(); }
  if (e.key.toLowerCase() === "g" && !e.repeat) guideNext();
  if (e.key.toLowerCase() === "b" && !e.repeat) pickUpBall();
});
window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
  if (e.key === " ") releaseCharge();
});
const joy = { x: 0, y: 0, active: false };
const joyEl = document.getElementById("joystick");
const joyKnob = document.getElementById("joystick-knob");
function joySet(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  joy.x = dx; joy.y = dy;
  joyKnob.style.transform = `translate(calc(-50% + ${dx * 34}px), calc(-50% + ${dy * 34}px))`;
}
joyEl.addEventListener("pointerdown", (e) => { e.preventDefault(); if (dialogueBusy()) return; joy.active = true; joyEl.setPointerCapture(e.pointerId); joySet(e); dismissHelp(); });
joyEl.addEventListener("pointermove", (e) => { if (joy.active) joySet(e); });
const joyOff = () => { joy.active = false; joy.x = 0; joy.y = 0; joyKnob.style.transform = "translate(-50%,-50%)"; };
joyEl.addEventListener("pointerup", joyOff);
joyEl.addEventListener("pointercancel", joyOff);
let currentCandidate = null;
mainBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); if (dialogueBusy()) return; dismissHelp();
  if (currentCandidate && currentCandidate.hold) startCharge(currentCandidate.hold);
});
mainBtn.addEventListener("pointerup", (e) => {
  e.preventDefault(); if (dialogueBusy() && !charging) return;
  if (charging) releaseCharge();
  else if (currentCandidate) currentCandidate.fn();
});
document.getElementById("guide").addEventListener("click", () => { if (!dialogueBusy()) guideNext(); });
document.getElementById("fullscreen").addEventListener("click", () => {
  const stage = document.getElementById("stage");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (stage.requestFullscreen) stage.requestFullscreen();
});
// drag to look, tap to walk
const raycaster = new THREE.Raycaster();
let drag = null;
canvas.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
  canvas.setPointerCapture(e.pointerId);
});
function groundHit(e) {
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
  hit.x = Math.max(-27, Math.min(27, hit.x));
  hit.z = Math.max(-12.4, Math.min(19.4, hit.z));
  return hit;
}
canvas.addEventListener("pointermove", (e) => {
  // Mouse point-to-walk: hover ring shows exactly where a click will send him.
  if (!drag && e.pointerType === "mouse" && !dialogueBusy()) {
    const hit = groundHit(e);
    if (hit) {
      const dest = nearestFree(hit.x, hit.z);
      hoverRing.position.set(dest.x, 0.045, dest.z);
      hoverRing.visible = true;
      hoverUntil = performance.now() + 250;
      canvas.style.cursor = "pointer";
    }
  }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  // Drag look only after a deliberate drag, so normal point-and-click
  // walking is never stolen by camera movement.
  if (drag.moved > 18) {
    actionCam = null;
    camYaw -= dx * 0.0055;
    camPitch = Math.max(0.08, Math.min(0.95, camPitch + dy * 0.004));
    dismissHelp();
  }
  drag.x = e.clientX; drag.y = e.clientY;
});
canvas.addEventListener("pointerleave", () => { hoverRing.visible = false; });
canvas.addEventListener("pointerup", (e) => {
  const wasDrag = drag && drag.moved > 18;
  drag = null;
  if (wasDrag || performance.now() < suppressClickUntil || dialogueBusy()) return;
  dismissHelp();
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  // tap a spot first
  let bestSpot = null, bestDist = 1e9;
  for (const s of SPOTS) {
    const p = new THREE.Vector3(s.face.x, 1.6, s.face.z);
    const d = raycaster.ray.distanceToPoint(p);
    const along = raycaster.ray.direction.dot(p.clone().sub(raycaster.ray.origin));
    if (along > 0 && d < Math.max(3.2, along * 0.16) && d < bestDist) { bestDist = d; bestSpot = s; }
  }
  const j = jamiePos((performance.now() - start) / 1000);
  if (raycaster.ray.distanceToPoint(new THREE.Vector3(j.x, 1.4, j.z)) < 1.6) { buyLoosie(); return; }
  if (bestSpot) {
    // frame bull and object clearly on arrival
    camYaw = Math.atan2(bestSpot.stance.x - bestSpot.face.x, bestSpot.stance.z - bestSpot.face.z);
    spotAction(bestSpot); return;
  }
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(ground, hit)) {
    hit.x = Math.max(-27, Math.min(27, hit.x));
    hit.z = Math.max(-12.4, Math.min(19.4, hit.z));
    // generous zones: court, coolers, washers, cars
    if (hit.x > 15 && hit.z > -3 && hit.z < 10) { camYaw = Math.PI / 2; pickUpBall(); return; }
    if (Math.hypot(hit.x - 20.6, hit.z + 5.6) < 4) { spotAction(SPOTS.find(s2 => s2.name === "Water Seller")); return; }
    if (Math.hypot(hit.x - 6.5, hit.z - 9.8) < 3.0) { goDo(V(6.5, 7.4), V(6.5, 9.8), () => playShellGame(), "Shell Game"); return; }
    if (Math.hypot(hit.x + 19.6, hit.z - 0.5) < 3.2) { goDo(V(-17.4, 0.5), V(-19.6, 0.5), () => warmHands(), "Miner Heaters"); return; }
    for (const w of refs.washers || [])
      if (Math.hypot(hit.x - w.x, hit.z - w.z) < 3.4) { goDo(V(w.x, w.z - 2), V(w.x, w.z), () => {
        if (sats >= 1000) { sats -= 1000; updateHud(); say("Window washer: Squeegee squeak, squeak. Clean windows, Bull. Thank you for the sats."); }
        else say("Not enough game sats for the window washer."); }, "Window Washer"); return; }
    if (hit.z > 14.5) { goDo(V(hit.x, 13.2), V(hit.x, 17), () => hailRobotaxi(), "Robotaxi"); return; }
    pending = null; actionCam = null; setWalkTarget(V(hit.x, hit.z));
    hoverRing.position.set(walkTarget.x, 0.045, walkTarget.z);
    hoverRing.visible = true; walkMarkerUntil = performance.now() + 4000;
  }
});
canvas.addEventListener("wheel", (e) => {
  camDist = Math.max(4.5, Math.min(13, camDist + Math.sign(e.deltaY) * 0.8));
}, { passive: true });

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize); resize();

// cigarette for the loosie sequence
const cig = new THREE.Group();
const cigBody = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), mat(0xf6f2e8, 0.8, 0));
cigBody.rotation.z = Math.PI / 2 - 0.35;
const cigTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0xff6a1a }));
cigTip.position.set(0.2, 0.08, 0);
cig.add(cigBody, cigTip); cig.visible = false;
bull.mouthAnchor.add(cig);
let lastSmoke = 0;

// ---------- shell game: three shells, one ball, sometimes Jamie rigs it ----------
let shellBusy = false, shellRound = 0;
const SHELL_X = [-0.85, 0, 0.85];
async function playShellGame() {
  if (shellBusy) return;
  if (sats < 1000) { await say("Shell man: Thousand sats to play, Bull. Wallet is light, come back heavier."); return; }
  shellBusy = true; shellRound++;
  facePoint(6.5, 9.8); frameAction(V(6.5, 9.8), "Shell Game");
  const jamieRuns = shellRound % 3 === 0;
  const SG = refs.shellGame;
  if (jamieRuns) {
    jamieState.mode = "shell";
    jamieState.pos.set(6.5, 0, 11.05);
    refs.jamie.position.set(6.5, 0, 11.05); refs.jamie.rotation.y = Math.PI;
    SG.guy.visible = false;
  }
  const op = jamieRuns ? "Jamie Miner" : "Shell man";
  sats -= 1000; updateHud();
  let ballSlot = Math.floor(Math.random() * 3);
  const order = [0, 1, 2]; // order[slot] = shell index sitting in that slot
  SG.shells.forEach((sh, i) => { sh.position.set(SHELL_X[i], 0.95, 0); sh.rotation.x = 0; });
  SG.ball.visible = true;
  SG.ball.position.set(SHELL_X[ballSlot], 1.08, 0);
  await say(jamieRuns
    ? "Jamie Miner: Bull! Shell game, my new business. Ball under this shell, watch close, thousand sats, double your money. Totally legit, licensed and insured."
    : "Shell man: Three shells, one ball. Watch the ball, Bull. Thousand sats in, two thousand if you pick right. Keep your eyes on it.");
  await say(`${op}: Ball goes under... now we shuffle. Fast hands, faster eyes.`);
  SG.ball.visible = false;
  // trackable shuffle: swap adjacent shells in arcs, ball slot follows its shell
  const swaps = 7 + Math.floor(Math.random() * 3);
  for (let k = 0; k < swaps; k++) {
    const a = Math.floor(Math.random() * 2), b = a + 1;
    const shA = SG.shells[order[a]], shB = SG.shells[order[b]];
    const xA = SHELL_X[a], xB = SHELL_X[b];
    const dur = 340, t0 = performance.now();
    await new Promise(res => {
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / dur);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        shA.position.x = xA + (xB - xA) * e; shA.position.z = Math.sin(t * Math.PI) * 0.34;
        shB.position.x = xB + (xA - xB) * e; shB.position.z = -Math.sin(t * Math.PI) * 0.34;
        if (t < 1) requestAnimationFrame(step); else { shA.position.z = 0; shB.position.z = 0; res(); }
      };
      step();
    });
    [order[a], order[b]] = [order[b], order[a]];
    if (ballSlot === a) ballSlot = b; else if (ballSlot === b) ballSlot = a;
  }
  const guess = await new Promise(res => {
    showChoices3(["🐚 Left shell", "🐚 Middle shell", "🐚 Right shell"],
      [() => res(0), () => res(1), () => res(2)], op, "Where is the ball, Bull? Pick a shell.");
  });
  // lift guessed shell, then the real one
  const lift = async (slot) => {
    const sh = SG.shells[order[slot]];
    sh.position.y = 1.55; sh.rotation.x = -0.5;
    await new Promise(r => setTimeout(r, 650));
  };
  if (jamieRuns) {
    // rigged: ball was palmed, no shell has it — bull catches him
    await lift(guess);
    await say("Jamie Miner: Ooh, so close, Bull. Ball was... uh... let me check the other shells.");
    for (let slot = 0; slot < 3; slot++) if (slot !== guess) await lift(slot);
    await say("Bitcoin Bull: Jamie. None of the shells has the ball. You palmed it. I saw your hand.");
    sats += 1000; updateHud();
    await say("Jamie Miner: Palmed is such a strong word. I was holding it for safekeeping. Fine, take your thousand back, Bull. No harm, no foul.");
    await say("Bitcoin Bull: Get a real job, Jamie, and stop trying to scam people. Shells, loosies, broker, speaker. Enough.");
    await say("Jamie Miner: A real job cannot handle this much talent, Bull. But fine, I am going, I am going.");
    jamieState.mode = "roam"; jamieState.cooldownUntil = performance.now() + 45000;
    SG.guy.visible = true;
  } else if (guess === ballSlot) {
    SG.ball.visible = true; SG.ball.position.set(SHELL_X[ballSlot], 1.08, 0);
    await lift(guess);
    sats += 2000; updateHud();
    burst(player.pos.clone().setY(2.2), 0xffd27a, 16, 2);
    await say(`Shell man: There it is! Sharp eyes, Bull. Two thousand sats, paid. Wallet: ${sats.toLocaleString()} sats.`);
  } else {
    await lift(guess);
    SG.ball.visible = true; SG.ball.position.set(SHELL_X[ballSlot], 1.08, 0);
    await lift(ballSlot);
    await say(`Shell man: Ball was under the ${["left", "middle", "right"][ballSlot]} shell, Bull. Thousand sats stays with me. Run it back?`);
  }
  await new Promise(r => setTimeout(r, 500));
  SG.shells.forEach((sh, i) => { sh.position.set(SHELL_X[i], 0.95, 0); sh.rotation.x = 0; });
  SG.ball.visible = true; SG.ball.position.set(0, 1.08, 0);
  shellBusy = false;
}

// ---------- police wall frisk: full visible sequence, repeats ----------
// Phases: wait -> approach -> order (guy to wall) -> hands (hands flat on
// wall, feet spread) -> frisk (pat arms, torso, waistband, pockets, legs)
// -> release (let go, officer steps back) -> reset.
const frisk = { phase: "wait", t: 2.5, said: false };
function poseLimb(guy, armIdx, handIdx, shoulder, hand) {
  const arm = guy.children[armIdx], handM = guy.children[handIdx];
  const dir = new THREE.Vector3().subVectors(hand, shoulder);
  const len = dir.length();
  arm.position.copy(shoulder).addScaledVector(dir, 0.5);
  arm.scale.set(1, len / 0.68, 1);
  arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  handM.position.copy(hand);
}
function poseLeg(guy, legIdx, shoeIdx, hip, foot) {
  const leg = guy.children[legIdx], shoe = guy.children[shoeIdx];
  const dir = new THREE.Vector3().subVectors(foot, hip);
  leg.position.copy(hip).addScaledVector(dir, 0.5);
  leg.scale.set(1, dir.length() / 0.78, 1);
  leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  shoe.position.set(foot.x, 0.045, foot.z + 0.05);
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function walkGuy(guy, tx, tz, sp, dt, t) {
  const dx = tx - guy.position.x, dz = tz - guy.position.z, d = Math.hypot(dx, dz);
  if (d < 0.12) { guy.position.y = 0; return true; }
  guy.position.x += dx / d * sp * dt; guy.position.z += dz / d * sp * dt;
  guy.rotation.y = Math.atan2(dx, dz);
  guy.position.y = Math.abs(Math.sin(t * 10)) * 0.07;
  return false;
}
function resetPose(guy) {
  poseLimb(guy, 2, 3, V3(-0.33, 1.42, 0), V3(-0.36, 0.74, 0.02));
  poseLimb(guy, 7, 8, V3(0.33, 1.42, 0), V3(0.36, 0.74, 0.02));
  poseLeg(guy, 4, 5, V3(-0.13, 0.78, 0), V3(-0.14, 0.06, 0));
  poseLeg(guy, 9, 10, V3(0.13, 0.78, 0), V3(0.14, 0.06, 0));
  guy.rotation.x = 0;
}
function handsOnWall(guy, k) { // k 0..1 raise into wall pose
  const L = (a, b) => a + (b - a) * k;
  guy.rotation.order = "YXZ"; guy.rotation.y = Math.PI; guy.rotation.x = 0.22 * k;
  poseLimb(guy, 2, 3, V3(-0.33, 1.42, 0), V3(L(-0.36, -0.58), L(0.74, 1.92), L(0.02, 0.52)));
  poseLimb(guy, 7, 8, V3(0.33, 1.42, 0), V3(L(0.36, 0.58), L(0.74, 1.92), L(0.02, 0.52)));
  poseLeg(guy, 4, 5, V3(-0.13, 0.78, 0), V3(L(-0.14, -0.42), 0.06, L(0, -0.38)));
  poseLeg(guy, 9, 10, V3(0.13, 0.78, 0), V3(L(0.14, 0.42), 0.06, L(0, -0.38)));
}
function stepCops(dt, t) {
  const F = refs.frisk; if (!F) return;
  const cop = F.officer, guy = F.guy;
  const flash = Math.sin(t * 9) > 0;
  F.lightR.material.emissiveIntensity = flash ? 2.6 : 0.25;
  F.lightB.material.emissiveIntensity = flash ? 0.25 : 2.6;
  frisk.t -= dt;
  const nearPlayer = Math.hypot(player.pos.x + 6.5, player.pos.z + 10) < 17;
  if (frisk.phase === "wait") {
    cop.rotation.y = -0.9; guy.rotation.y = 1.2;
    if (frisk.t <= 0) { frisk.phase = "approach"; frisk.said = false; }
  } else if (frisk.phase === "approach") {
    if (walkGuy(cop, -7.7, -8.6, 3.4, dt, t)) {
      frisk.phase = "order"; frisk.t = 1.6;
      if (nearPlayer && !dialogueBusy()) say("Officer: Hold up. Hands where I can see them. Face the wall, hands flat on the wall.");
    }
  } else if (frisk.phase === "order") {
    cop.rotation.y = Math.atan2(guy.position.x - cop.position.x, guy.position.z - cop.position.z);
    poseLimb(cop, 7, 8, V3(0.33, 1.42, 0), V3(0.42, 1.25, 0.55)); // pointing hand
    if (walkGuy(guy, F.wall.x, F.wall.z, 2.2, dt, t) && frisk.t <= 0) {
      frisk.phase = "hands"; frisk.t = 1.4; resetPose(cop);
    }
  } else if (frisk.phase === "hands") {
    guy.position.set(F.wall.x, 0, F.wall.z);
    handsOnWall(guy, Math.min(1, 1.4 - frisk.t) );
    walkGuy(cop, F.wall.x + 0.62, F.wall.z + 0.95, 2.6, dt, t);
    if (frisk.t <= 0) { frisk.phase = "frisk"; frisk.t = 9; }
  } else if (frisk.phase === "frisk") {
    guy.position.set(F.wall.x, 0, F.wall.z);
    handsOnWall(guy, 1);
    cop.position.set(F.wall.x + 0.62, 0, F.wall.z + 0.95);
    cop.rotation.order = "YXZ"; cop.rotation.y = Math.PI + 0.35;
    const el = 9 - frisk.t;                       // pat sequence, 9 seconds
    const pats = [ // [time, hand target in officer space, crouch]
      [0.0, V3(-0.25, 1.75, 0.55), 0], [1.1, V3(0.15, 1.7, 0.55), 0],      // arms / shoulders
      [2.2, V3(-0.3, 1.3, 0.6), 0], [3.3, V3(0.1, 1.25, 0.6), 0],          // torso sides
      [4.4, V3(-0.35, 0.95, 0.62), 0.08], [5.5, V3(0.05, 0.9, 0.62), 0.08],// waistband / pockets
      [6.6, V3(-0.3, 0.55, 0.6), 0.34], [7.7, V3(0.0, 0.35, 0.58), 0.45],  // legs down
      [8.6, V3(-0.1, 1.0, 0.5), 0.05]];
    let cur = pats[0];
    for (const p of pats) if (el >= p[0]) cur = p;
    const patBob = Math.sin(t * 13) * 0.045;
    cop.position.y = -cur[2];
    cop.rotation.x = 0.14 + cur[2] * 0.5;
    poseLimb(cop, 7, 8, V3(0.33, 1.42, 0),
      V3(cur[1].x, cur[1].y + patBob + cur[2], cur[1].z));                  // patting hand
    poseLimb(cop, 2, 3, V3(-0.33, 1.42, 0), V3(-0.45, 1.55, 0.5));         // hand on his back
    if (!frisk.said && el > 4.5 && nearPlayer && !dialogueBusy()) {
      frisk.said = true; say("Guy: I ain't got nothing on me, officer. Check for yourself.");
    }
    if (frisk.t <= 0) {
      frisk.phase = "release"; frisk.t = 2.2; resetPose(cop); cop.position.y = 0; cop.rotation.x = 0;
      if (nearPlayer && !dialogueBusy()) say("Officer: You're clean. Hands down, you're good to go. Stay safe.");
    }
  } else if (frisk.phase === "release") {
    handsOnWall(guy, Math.max(0, frisk.t / 2.2));
    walkGuy(cop, -4.6, -8.2, 2.4, dt, t);
    if (frisk.t <= 0) { frisk.phase = "reset"; resetPose(guy); }
  } else if (frisk.phase === "reset") {
    const a = walkGuy(guy, -8.6, -9.2, 2.4, dt, t);
    const b = walkGuy(cop, -3.6, -7.2, 2.8, dt, t);
    if (a && b) { frisk.phase = "wait"; frisk.t = 16 + Math.random() * 14; }
  }
}
// ---------- scalper arrest: cuff, load into patrol car, drive to jail ----------
const arrest = { phase: "sell", t: 26, said: false };
function stepArrest(dt, t) {
  const Y = refs.yankScene; if (!Y) return;
  const cop = Y.cop, sc = Y.scalper, car = Y.patrol;
  arrest.t -= dt;
  const nearPlayer = Math.hypot(player.pos.x - 22, player.pos.z + 7) < 18;
  const lightsOn = ["load", "drive"].includes(arrest.phase);
  const flash = Math.sin(t * 10) > 0;
  Y.lightR.material.emissiveIntensity = lightsOn ? (flash ? 2.8 : 0.25) : 0.3;
  Y.lightB.material.emissiveIntensity = lightsOn ? (flash ? 0.25 : 2.8) : 0.3;
  if (arrest.phase === "sell") {
    sc.position.set(Y.scalpHome.x, Math.abs(Math.sin(t * 3.2)) * 0.06, Y.scalpHome.z);
    sc.rotation.y = -2.2 + Math.sin(t * 0.9) * 0.45;
    poseLimb(sc, 7, 8, V3(0.33, 1.42, 0), V3(0.48, 2.05 + Math.sin(t * 6) * 0.07, 0.2)); // tickets up
    poseLimb(sc, 2, 3, V3(-0.33, 1.42, 0), V3(-0.55, 1.15, 0.35));                       // waving people over
    Y.tickets.visible = true; Y.scalpSign.visible = true;
    cop.rotation.y = 0.8;
    if (arrest.t <= 0) { arrest.phase = "catch"; arrest.said = false; }
  } else if (arrest.phase === "catch") {
    if (walkGuy(cop, sc.position.x - 1.15, sc.position.z + 0.5, 4.4, dt, t)) {
      arrest.phase = "cuff"; arrest.t = 3.4; resetPose(sc);
      Y.tickets.visible = false; Y.scalpSign.visible = false;
      if (nearPlayer && !dialogueBusy()) say("Officer: Got you. Scalping tickets outside the stadium. Turn around, hands behind your back.");
    }
  } else if (arrest.phase === "cuff") {
    sc.rotation.y = 2.4;                                            // facing away
    const k = Math.min(1, (3.4 - arrest.t) / 1.2);
    poseLimb(sc, 2, 3, V3(-0.33, 1.42, 0), V3(-0.36 + 0.28 * k, 1.1 - 0.28 * k, -0.02 - 0.3 * k));
    poseLimb(sc, 7, 8, V3(0.33, 1.42, 0), V3(0.36 - 0.28 * k, 1.1 - 0.28 * k, -0.02 - 0.3 * k));
    cop.position.set(sc.position.x - 0.85, 0, sc.position.z + 0.55);
    cop.rotation.y = Math.atan2(sc.position.x - cop.position.x, sc.position.z - cop.position.z);
    poseLimb(cop, 7, 8, V3(0.33, 1.42, 0), V3(0.3, 0.95 + Math.sin(t * 9) * 0.03, 0.62)); // cuffing hands
    poseLimb(cop, 2, 3, V3(-0.33, 1.42, 0), V3(-0.4, 1.3, 0.5));
    if (!arrest.said && arrest.t < 1.6 && nearPlayer && !dialogueBusy()) {
      arrest.said = true; say("Scalper: Come on, officer, I was just helping fans out. Officer: Tell it to the judge. You are under arrest.");
    }
    if (arrest.t <= 0) { arrest.phase = "walk"; resetPose(cop); }
  } else if (arrest.phase === "walk") {
    // cuffed hands stay behind back, officer walks him to the patrol car
    poseLimb(sc, 2, 3, V3(-0.33, 1.42, 0), V3(-0.08, 0.82, -0.32));
    poseLimb(sc, 7, 8, V3(0.33, 1.42, 0), V3(0.08, 0.82, -0.32));
    const doorX = car.position.x - 0.4, doorZ = car.position.z + 1.9;
    const done = walkGuy(sc, doorX, doorZ, 2.5, dt, t);
    walkGuy(cop, sc.position.x - 0.8, sc.position.z + 0.45, 2.9, dt, t);
    poseLimb(cop, 7, 8, V3(0.33, 1.42, 0), V3(0.45, 1.2, 0.45));   // guiding his arm
    if (done) { arrest.phase = "load"; arrest.t = 3.6; }
  } else if (arrest.phase === "load") {
    const el = 3.6 - arrest.t;
    Y.rearDoor.rotation.y = el < 0.7 ? -1.85 * (el / 0.7)               // door opens
      : el > 2.7 ? -1.85 * Math.max(0, 1 - (el - 2.7) / 0.6) : -1.85;   // then closes
    if (el > 0.7 && el <= 2.7) {                                        // into the back seat
      const k = (el - 0.7) / 2.0;
      sc.position.x += (car.position.x - 0.72 - sc.position.x) * Math.min(1, dt * 3.2);
      sc.position.z += (car.position.z + 0.58 - sc.position.z) * Math.min(1, dt * 3.2);
      sc.position.y = -0.3 * k;                                        // seated
      sc.rotation.y = 0.12;
      poseLeg(sc, 4, 5, V3(-0.13, 0.78, 0), V3(-0.2, 0.5, 0.55));
      poseLeg(sc, 9, 10, V3(0.13, 0.78, 0), V3(0.2, 0.5, 0.55));
    }
    cop.position.set(car.position.x + 0.9, 0, car.position.z + 1.75);
    cop.rotation.y = Math.PI + 0.4;
    if (arrest.t <= 0) {
      arrest.phase = "drive"; arrest.t = 7;
      if (nearPlayer && !dialogueBusy()) say("Officer: In you go. Next stop, jail. No more scalping outside Yankee Stadium.");
    }
  } else if (arrest.phase === "drive") {
    Y.rearDoor.rotation.y = 0;
    car.rotation.y += (Math.PI / 2 - car.rotation.y) * Math.min(1, dt * 1.6);
    car.position.z += dt * 7.5;                                         // drives south away
    sc.position.set(car.position.x - 0.72, -0.3, car.position.z + 0.58);
    walkGuy(cop, Y.carHome.x + 1.4, Y.carHome.z + 2.6, 3.0, dt, t);
    if (arrest.t <= 0) { arrest.phase = "gone"; arrest.t = 20; sc.visible = false; car.visible = false; }
  } else if (arrest.phase === "gone") {
    if (arrest.t <= 0) {                                                // reset for next time
      car.position.set(Y.carHome.x, 0, Y.carHome.z); car.rotation.y = Y.carHome.ry; car.visible = true;
      sc.position.set(Y.scalpHome.x, 0, Y.scalpHome.z); sc.visible = true; resetPose(sc);
      cop.position.set(18.6, 0, -9.8); resetPose(cop);
      arrest.phase = "sell"; arrest.t = 30 + Math.random() * 20;
    }
  }
}
// Clear arrest view: when Rob is on the stadium side watching, frame the
// cuffing, walk to the car, open rear door, seating and drive away from a
// clear south side angle. Signs and poles on any sight line fade out below.
function updateArrestCam() {
  const Y = refs.yankScene;
  const phases = ["catch", "cuff", "walk", "load", "drive"];
  const okLabels = [null, "Ticket Scalper", "Yankee Hat Seller", "Yankee Stadium", "Water Seller"];
  if (!Y || !phases.includes(arrest.phase) || player.moving ||
      !okLabels.includes(actionCam ? actionCam.label : null)) { arrestCam = null; return; }
  const sc = Y.scalper.position, cop = Y.cop.position, car = Y.patrol.position;
  let target, prefYaw, dist, pitch = 0.3;
  if (arrest.phase === "catch" || arrest.phase === "cuff") {
    target = new THREE.Vector3((sc.x + cop.x) / 2, 1.2, (sc.z + cop.z) / 2);
    prefYaw = 0.38; dist = 5.3; // south-east: scalper back and cuffed hands face camera, cop beside him
  } else if (arrest.phase === "walk") {
    target = new THREE.Vector3((sc.x + cop.x) / 2, 1.2, (sc.z + cop.z) / 2);
    prefYaw = 0.22; dist = 6.8;
  } else if (arrest.phase === "load") {
    target = new THREE.Vector3(car.x - 0.25, 1.15, car.z + 0.85);
    prefYaw = -0.15; dist = 6.0; // due south: open rear door faces camera
  } else {
    target = new THREE.Vector3(car.x, 1.15, car.z);
    prefYaw = 0.42; dist = 8.6; pitch = 0.34;
  }
  if (Math.hypot(player.pos.x - target.x, player.pos.z - target.z) > 19 || player.pos.x < 8) {
    arrestCam = null; return;
  }
  // Pick the clearest nearby side angle, penalizing signs, poles and solids
  // anywhere on the camera line, same as interaction framing.
  const candidates = [0, -0.18, 0.18, -0.36, 0.36].map(o => prefYaw + o);
  let yaw = prefYaw, best = 1e9;
  for (const cand of candidates) {
    const cx = target.x + Math.sin(cand) * dist, cz = target.z + Math.cos(cand) * dist;
    let score = Math.abs(cand - prefYaw) * 12;
    if (cx < -28 || cx > 28 || cz < -13 || cz > 20) score += 10;
    // Never put Rob's own bull between camera and the arrest.
    {
      const abx = target.x - cx, abz = target.z - cz;
      const tt = Math.max(0, Math.min(1, ((player.pos.x - cx) * abx + (player.pos.z - cz) * abz) / (abx * abx + abz * abz)));
      const px = cx + abx * tt, pz = cz + abz * tt;
      if (tt > 0.05 && tt < 0.95 && Math.hypot(player.pos.x - px, player.pos.z - pz) < 2.1) score += 40;
    }
    for (let k = 1; k < 14; k++) {
      const x = cx + (target.x - cx) * k / 14, z = cz + (target.z - cz) * k / 14;
      for (const sol of solids)
        if (Math.hypot(x - sol.x, z - sol.z) < sol.r * 0.62) score += 2;
      for (const occ of occluders) {
        const op = occ.getWorldPosition(new THREE.Vector3());
        if (occ.userData.occluderY) op.y = occ.userData.occluderY;
        if (op.y > 0.8 && op.y < 7 && Math.hypot(x - op.x, z - op.z) < (occ.userData.occluderR || 1))
          score += 6;
      }
    }
    if (score < best) { best = score; yaw = cand; }
  }
  const door = new THREE.Vector3(car.x - 0.7, 1.1, car.z + 1.0);
  arrestCam = { target, yaw, pitch, dist, label: "Scalper Arrest",
    points: [target,
      new THREE.Vector3(sc.x, 1.25, sc.z),
      new THREE.Vector3(cop.x, 1.25, cop.z), door] };
}
window.__hoodArrest = (phase) => { arrest.phase = phase || "cuff";
  arrest.t = phase === "load" ? 2.2 : phase === "cuff" ? 2.0 : 3.2;
  const Y = refs.yankScene;
  Y.tickets.visible = false; Y.scalpSign.visible = false;
  Y.patrol.position.set(Y.carHome.x, 0, Y.carHome.z); Y.patrol.rotation.y = Y.carHome.ry;
  Y.patrol.visible = true; Y.scalper.visible = true;
  if (arrest.phase === "cuff") {
    Y.scalper.position.set(Y.scalpHome.x, 0, Y.scalpHome.z);
    player.pos.set(22.0, 0, -4.0);
  }
  if (arrest.phase === "load") {
    Y.scalper.position.set(Y.patrol.position.x - 0.4, 0, Y.patrol.position.z + 1.9);
    player.pos.set(20.4, 0, -4.2);
  }
  walkTarget = null; walkPath = []; pending = null; player.vel.set(0, 0, 0);
  return arrest.phase; };

window.__hoodFrisk = () => { frisk.phase = "hands"; frisk.t = 0.01;
  const F = refs.frisk; F.guy.position.set(F.wall.x, 0, F.wall.z);
  F.officer.position.set(F.wall.x + 0.62, 0, F.wall.z + 0.95); return frisk.phase; };

// ---------- main loop ----------
let last = performance.now(), walkPhase = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000) * timeScale; last = now;
  for (const f of minerFans) f.rotation.z -= dt * 14; // ASIC fans spinning
  const t = (now - start) / 1000;

  // input direction relative to camera
  let ix = 0, iz = 0;
  if (keys["w"] || keys["arrowup"]) iz += 1;
  if (keys["s"] || keys["arrowdown"]) iz -= 1;
  if (joy.active && Math.hypot(joy.x, joy.y) > 0.18) { ix += joy.x; iz += -joy.y; }
  if (keys["q"]) ix -= 1;
  if (keys["e"] && keys["w"]) ix += 1;
  if (keys["a"] || keys["arrowleft"]) { actionCam = null; camYaw += dt * 2.1; }
  if (keys["d"] || keys["arrowright"]) { actionCam = null; camYaw -= dt * 2.1; }
  const scriptedRide = jamieState.mode === "ride" || !!subwayRide || performance.now() < roboRideUntil;
  if (dialogueBusy() && !scriptedRide) {
    // Forced talk: finish Next/Done here before moving anywhere.
    ix = 0; iz = 0; joy.x = 0; joy.y = 0;
    if (!pending) { walkTarget = null; walkPath = []; }
  }
  // smooth acceleration toward desired velocity, wall-slide collisions
  const desired = new THREE.Vector3();
  if (ix || iz) {
    walkTarget = null; walkPath = []; pending = null; actionCam = null;
    const fwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    desired.copy(fwd).multiplyScalar(iz).addScaledVector(right, ix);
    if (desired.lengthSq() > 0) desired.multiplyScalar(5.4 / Math.max(1, desired.length()));
  } else if (walkPath.length) {
    const wp = walkPath[0];
    const d = Math.hypot(wp.x - player.pos.x, wp.z - player.pos.z);
    if (d < 0.75) walkPath.shift();
    else {
      const slow = walkPath.length === 1 ? Math.min(1, d / 1.6 + 0.25) : 1;
      desired.set((wp.x - player.pos.x) / d, 0, (wp.z - player.pos.z) / d).multiplyScalar(5.4 * slow);
    }
    if (!walkPath.length) walkTarget = null;
  }
  const accel = 1 - Math.exp(-9 * dt);
  player.vel.lerp(desired, accel);
  if (player.vel.lengthSq() < 0.002 && desired.lengthSq() === 0) player.vel.set(0, 0, 0);
  const speedNow = Math.hypot(player.vel.x, player.vel.z);
  player.moving = speedNow > 0.35;
  if (speedNow > 0.25) {
    const targetHeading = Math.atan2(player.vel.x, player.vel.z);
    let dh = (targetHeading - player.heading) % (Math.PI * 2);
    if (dh > Math.PI) dh -= Math.PI * 2; if (dh < -Math.PI) dh += Math.PI * 2;
    player.heading += dh * Math.min(1, dt * 9);
  }
  const sub = Math.max(2, Math.ceil(dt / 0.016));
  for (let k = 0; k < sub; k++) {
    player.pos.addScaledVector(player.vel, dt / sub);
    resolveCollisions();
  }
  player.speed = speedNow;
  // stuck recovery: repath if click-walk makes no progress, never grind
  if (walkPath.length) {
    if (!lastProgressPos) lastProgressPos = player.pos.clone();
    if (player.pos.distanceTo(lastProgressPos) > 0.6) { lastProgressPos.copy(player.pos); stuckTimer = 0; }
    else {
      stuckTimer += dt;
      if (stuckTimer > 1.1) {
        stuckTimer = 0; lastProgressPos.copy(player.pos);
        if (walkPath.length > 1 && player.pos.distanceTo(walkPath[0]) < 2.6) walkPath.shift();
        else if (walkTarget) {
          // sidestep around whatever is snagging, then repath
          const wp = walkPath[0] || walkTarget;
          const dx = wp.x - player.pos.x, dz = wp.z - player.pos.z, dl = Math.hypot(dx, dz) || 1;
          const side = nearestFree(player.pos.x - dz / dl * 2.2, player.pos.z + dx / dl * 2.2);
          walkPath = [side, ...findPath(walkTarget)];
        }
      }
    }
  } else { stuckTimer = 0; lastProgressPos = null; }
  stepPending();
  if (ball.held && walkTarget && walkTarget.distanceTo(SHOOT_SPOT) < 0.1 && player.pos.distanceTo(SHOOT_SPOT) < 0.6)
    { facePoint(HOOP.x, HOOP.z); if (!actionCam) frameAction(HOOP, "Basketball"); }

  // bull pose + walk animation
  bull.root.position.copy(player.pos);
  bull.root.rotation.y = player.heading;
  if (player.moving) walkPhase += dt * (4 + player.speed * 1.15);
  const swing = player.moving ? Math.sin(walkPhase) * 0.62 : 0;
  const settle = Math.min(1, dt * 10);
  bull.legs[0].rotation.x += (swing - bull.legs[0].rotation.x) * settle;
  bull.legs[1].rotation.x += (-swing - bull.legs[1].rotation.x) * settle;
  const dancing = now < danceUntil;
  const eating = now < eatUntil, warming = now < warmUntil;
  const armSwing = dancing ? Math.sin(t * 10) * 0.9 - 1.9 : (player.moving ? -swing * 0.8 : Math.sin(t * 1.6) * 0.05);
  const armTarget0 = warming ? -1.25 + Math.sin(t * 7) * 0.08 : armSwing;
  const armTarget1 = eating ? -2.15 + Math.sin(t * 3.2) * 0.22
    : warming ? -1.25 + Math.cos(t * 7) * 0.08
    : (dancing ? Math.cos(t * 10) * 0.9 - 1.9 : -armSwing);
  bull.arms[0].rotation.x += (armTarget0 - bull.arms[0].rotation.x) * settle;
  bull.arms[1].rotation.x += (armTarget1 - bull.arms[1].rotation.x) * settle;
  bull.body.position.y = player.moving ? Math.abs(Math.sin(walkPhase)) * 0.09 : Math.sin(t * 1.8) * 0.02;
  bull.body.rotation.z = player.moving ? Math.sin(walkPhase) * 0.045 : 0;
  bull.tail.rotation.z = Math.sin(t * (player.moving ? 6 : 2.2)) * 0.35;
  bull.head.rotation.y = Math.sin(t * 0.7) * 0.06;
  bull.pendant.rotation.x = Math.sin(t * 2.4) * 0.08;

  stepJamie(dt, t);
  bullLight.position.set(player.pos.x, 3.4, player.pos.z + 1.2);
  if (subwayRide) {
    subwayRide.t += dt;
    const k = Math.min(1, subwayRide.t / subwayRide.dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const px = subwayRide.from.x + (subwayRide.to.x - subwayRide.from.x) * e;
    refs.train.position.set(px, Math.abs(Math.sin(now / 90)) * 0.05, 15.8);
    player.pos.set(px, 0.55, 15.8);
    player.heading = subwayRide.to.x > subwayRide.from.x ? Math.PI / 2 : -Math.PI / 2;
    camYaw = angleLerp(camYaw, player.heading + Math.PI, 1 - Math.exp(-3 * dt));
    camDist = 9.5; camPitch = 0.22;
    if (k >= 1) subwayRide = null;
  }

  // taxi loop on the south street
  const taxiT = (t * 4.2) % 76;
  if (jamieState.mode === "ride") {
    // Jamie is driving, stepJamie owns the taxi
  } else {
    refs.taxi.position.x = -34 + taxiT;
    refs.taxi.position.z = 18.4;
    refs.taxi.rotation.y = 0;
  }

  // traffic light cycle: green 8s, yellow 2s, red 7s
  const tlPhase = t % 17;
  const tlState = tlPhase < 8 ? "green" : tlPhase < 10 ? "yellow" : "red";
  if (refs.traffic) for (const [name, L] of Object.entries(refs.traffic))
    for (const b of L.bulbs) b.material.color.setHex(name === tlState ? L.color : 0x222222);
  const carsStopped = tlState === "red";
  // window washers hustle to stopped cars at the red light
  (refs.washers || []).forEach((w, i) => {
    const homeX = i ? 8.5 : -7.5, homeZ = i ? 15.2 : 15.4;
    const tx = carsStopped ? (i ? 5.6 : -1.8) : homeX;
    const tz = carsStopped ? 16.1 : homeZ;
    w.group.position.x += (tx - w.group.position.x) * Math.min(1, dt * 1.8);
    w.group.position.z += (tz - w.group.position.z) * Math.min(1, dt * 1.8);
    w.group.rotation.y = carsStopped ? Math.PI : Math.PI;
  });
  // robotaxis loop the south street, washers work the stopped cars
  for (const r of refs.robotaxis || []) {
    const dir = r.lane ? -1 : 1;
    const span = 76;
    let rx = ((t * 5.2 + r.offset) % span) - span / 2;
    if (dir < 0) rx = -rx;
    const rz = r.lane ? 19.6 : 17.2;
    if (performance.now() < roboRideUntil && r.lane === 0) {
      if (roboStage === 1 && now > roboRideUntil - 19000) { jamieRedLight(); }
      const rt = roboStage === 2 ? 0.36 : 1 - (roboRideUntil - now) / 24000;
      const ang = rt * Math.PI * 2;
      const cx = Math.sin(ang) * 17, cz = 9 + Math.cos(ang) * 7.5;
      r.car.position.set(cx, 0, cz);
      r.car.rotation.y = Math.atan2(Math.cos(ang) * 17, -Math.sin(ang) * 7.5) - Math.PI / 2;
      player.pos.set(cx, 0.5, cz);
      player.heading = Math.atan2(Math.cos(ang), -Math.sin(ang) * 0.44);
      walkTarget = null; walkPath = []; pending = null;
    } else {
      // stop at the red light, roll on green
      if (r.x === undefined) r.x = rx;
      const stopX = r.lane ? 6.5 : -2.5;
      const approaching = r.lane ? (r.x > stopX && r.x < stopX + 9) : (r.x < stopX && r.x > stopX - 9);
      if (!(tlState !== "green" && approaching && Math.abs(r.x - stopX) < 0.6))
        r.x += dir * dt * 5.2;
      if (r.x > 38) r.x = -38; if (r.x < -38) r.x = 38;
      r.car.position.set(r.x, 0, rz);
      r.car.rotation.y = dir > 0 ? 0 : Math.PI;
    }
  }
  (refs.coolerLids || []).forEach((lid, i) => {
    const cycle = (t * 0.35 + i * 0.5) % 1;
    lid.rotation.x = cycle < 0.45 ? -Math.sin(cycle / 0.45 * Math.PI) * 1.85 : 0;
  });
  for (const tr of refs.tourists || []) {
    if (!tr.still) {   // horn toucher + seated balls toucher stay in contact
      const shuffle = Math.sin(t * 0.45 + tr.phase) * 0.22;
      tr.guy.position.x = tr.bx + shuffle * 0.4;
      tr.guy.position.z = tr.bz + (tr.front ? shuffle : -shuffle);
    }
    if (tr.flash) {
      const cyc = (t * 0.4 + tr.phase) % 1;
      tr.flash.material.opacity = cyc < 0.05 ? 0.95 : 0;
      tr.flash.scale.setScalar(cyc < 0.05 ? 2.4 : 1);
    }
  }
  for (const g of refs.gangsters || []) {
    g.guy.position.y = (g.crouch ? -0.42 : 0) + Math.abs(Math.sin(t * 2.2 + g.phase)) * 0.05;
    g.guy.rotation.z = Math.sin(t * 1.6 + g.phase) * 0.04;
  }
  for (const w of refs.washers || []) {
    w.squeegee.rotation.z = -0.7 + Math.sin(t * 3.2 + w.x) * 0.45;
    w.group.position.y = Math.abs(Math.sin(t * 3.2 + w.x)) * 0.04;
  }
  // apartment basket on a string: lower, delivery kid loads it, pull up
  if (refs.basket) {
    const B = refs.basket, cyc = (t % 26) / 26;
    let by;
    if (cyc < 0.32) by = B.topY - (B.topY - B.botY) * (cyc / 0.32);            // lowering
    else if (cyc < 0.52) by = B.botY;                                            // kid loads delivery
    else if (cyc < 0.84) by = B.botY + (B.topY - B.botY) * ((cyc - 0.52) / 0.32); // pulling up
    else by = B.topY;
    B.basket.position.set(0.55, by, 0);
    B.basket.rotation.z = Math.sin(t * 1.4) * 0.06;
    B.bag.visible = cyc >= 0.42 && cyc < 0.9;
    const strLen = Math.max(0.1, 7.6 - by);
    B.stringMesh.scale.y = strLen;
    B.stringMesh.position.set(0.55, by + strLen / 2 + 0.3, 0);
    const kidNear = cyc > 0.3 && cyc < 0.6;
    B.kid.position.x += ((kidNear ? 1.05 : 1.9) - B.kid.position.x) * Math.min(1, dt * 2.5);
    B.kid.position.y = kidNear ? Math.abs(Math.sin(t * 6)) * 0.05 : 0;
    B.kid.rotation.y = kidNear ? -1.57 : -0.6;
  }
  (refs.sneakers || []).forEach((pair, i) => { pair.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.09; });
  stepCops(dt, t);
  stepArrest(dt, t);
  updateArrestCam();
  stepBall(dt / 2); stepBall(dt / 2);

  // smoking
  const smoking = now < smokingUntil;
  cig.visible = smoking;
  if (smoking && now - lastSmoke > 260) {
    lastSmoke = now;
    const p = new THREE.Vector3(); bull.mouthAnchor.getWorldPosition(p);
    burst(p.add(new THREE.Vector3(0.25, 0.15, 0)), 0xcfd6e4, 2, 0.9);
  }
  if (heldMesh && now > heldUntil) clearHeld();

  // particles
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.mesh.position.addScaledVector(e.vel, dt);
    e.vel.y -= dt * 0.7;
    e.mesh.material.opacity = Math.max(0, (e.until - now) / 1400);
    if (now > e.until) { e.mesh.removeFromParent(); effects.splice(i, 1); }
  }

  // action button
  currentCandidate = nearestCandidate();
  if (currentCandidate) {
    mainBtn.style.display = "block";
    if (mainBtn.textContent !== currentCandidate.label) mainBtn.textContent = currentCandidate.label;
  } else mainBtn.style.display = "none";
  if (charging) powerFill.style.width = Math.min(100, (now - chargeStart) / 14) + "%";

  // camera behind the bull while walking; locked clear action view at activities
  const viewCam = arrestCam || actionCam;
  if (player.moving && !drag && !viewCam) camYaw = angleLerp(camYaw, player.heading + Math.PI, 1 - Math.exp(-2.2 * dt));
  if (viewCam && !player.moving) {
    camYaw = angleLerp(camYaw, viewCam.yaw, 1 - Math.exp(-5 * dt));
    camPitch += (viewCam.pitch - camPitch) * Math.min(1, dt * 5);
    camDist += (viewCam.dist - camDist) * Math.min(1, dt * 5);
  }
  const climb = now < climbUntil ? 4.6 : 0;
  const camTarget = viewCam && !player.moving
    ? viewCam.target.clone()
    : player.pos.clone().add(new THREE.Vector3(0, 2.1 + climb * 0.5, 0));
  if (tourLook && jamieState.mode === "ride") camTarget.lerp(tourLook, 0.38);
  // pull the camera in rather than letting a statue/sign fill the screen
  let effDist = camDist;
  const camAnchor = viewCam && !player.moving ? viewCam.target : player.pos;
  const camAt = (d) => new THREE.Vector3(
    camAnchor.x + Math.sin(camYaw) * Math.cos(camPitch) * d,
    Math.max(1.35, camTarget.y + Math.sin(camPitch) * d + climb),
    camAnchor.z + Math.cos(camYaw) * Math.cos(camPitch) * d);
  let camPos = camAt(effDist);
  while (!viewCam && effDist > 3.1 && solids.some(s => {
    const dx = camPos.x - s.x, dz = camPos.z - s.z, rr = s.r * 0.82;
    return dx * dx + dz * dz < rr * rr;
  })) { effDist -= 0.45; camPos = camAt(effDist); }
  camera.position.lerp(camPos, 1 - Math.exp(-6.5 * dt));
  camera.lookAt(camTarget);

  if (hoverRing.visible) {
    const pulse = 1 + Math.sin(now / 160) * 0.14;
    hoverRing.scale.setScalar(pulse);
    if (now > hoverUntil && now > walkMarkerUntil) hoverRing.visible = false;
    if (walkTarget && player.pos.distanceTo(walkTarget) < 0.7) hoverRing.visible = false;
  }

  // Clear interaction view (Rob Dec 21 rule): any sign, awning or pole
  // between camera and bull/person fades out during dialogue/activities.
  {
    const active = !!(viewCam || dialogueBusy());
    // During the arrest, check sight lines to scalper, cop and car door too,
    // not only the frame center, so no sign covers any of them.
    const sightPoints = arrestCam ? arrestCam.points : [camTarget];
    for (const occ of occluders) {
      let block = false;
      if (active) {
        const op = occ.getWorldPosition(new THREE.Vector3());
        if (occ.userData.occluderY) op.y = occ.userData.occluderY;
        const a = camera.position;
        for (const b of sightPoints) {
          const ab = new THREE.Vector3().subVectors(b, a);
          const tt = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(op, a).dot(ab) / ab.lengthSq()));
          const closest = a.clone().addScaledVector(ab, tt);
          // Ground-plane distance: a pole or sign in the sight line blocks
          // the view even when its registered height differs from the line.
          if (tt > (arrestCam ? 0.02 : 0.08) && tt < 0.92 &&
              Math.hypot(closest.x - op.x, closest.z - op.z) < (occ.userData.occluderR || 1) * (arrestCam ? 1.7 : 1)) { block = true; break; }
        }
      }
      const want = block ? 0.1 : 1;
      occ.traverse(m => {
        if (m.isMesh && m.material && "opacity" in m.material) {
          if (m.userData.occMat !== true) { m.material = m.material.clone(); m.userData.occMat = true; }
          const tr = want < 1 || m.material.opacity < 0.99;
          if (m.material.transparent !== tr) { m.material.transparent = tr; m.material.needsUpdate = true; }
          m.material.opacity = arrestCam && block ? want
            : m.material.opacity + (want - m.material.opacity) * Math.min(1, dt * 9);
          m.castShadow = m.material.opacity > 0.5;
        }
      });
    }
  }
  renderer.render(scene, camera);
}
updateHud();
requestAnimationFrame(frame);

// QA hooks for screenshots and logic tests
window.__hood = {
  player, ball, SPOTS, visited,
  state: () => ({ bananas, sats, shitcoins, visited: Object.keys(visited), held: ball.held,
    pos: player.pos.toArray(), heading: player.heading, moving: player.moving,
    arrestPhase: arrest.phase, arrestCam: arrestCam ? { yaw: arrestCam.yaw, dist: arrestCam.dist, target: arrestCam.target.toArray() } : null,
    actionLabel: actionCam ? actionCam.label : null, camYaw, camDist, camPos: camera.position.toArray(), occFaded: occluders.filter(o=>{let f=false;o.traverse(m=>{if(m.isMesh&&m.material.opacity<0.5)f=true});return f}).length, occTotal: occluders.length }),
  teleport: (x, z, heading, yaw, pitch, dist) => {
    player.pos.set(x, 0, z); walkTarget = null; pending = null;
    if (heading !== undefined) player.heading = heading;
    camYaw = yaw !== undefined ? yaw : player.heading + Math.PI;
    if (pitch !== undefined) camPitch = pitch;
    if (dist !== undefined) camDist = dist;
    camera.position.set(player.pos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      1.2 + Math.sin(camPitch) * camDist,
      player.pos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist);
    camera.lookAt(player.pos.x, 2.1, player.pos.z);
    renderer.render(scene, camera);
  },
  action: (name) => { const s = SPOTS.find(s => s.name === name); if (s) spotAction(s); },
  buyLoosie, pickUpBall, shootBall, rollDice, guideNext, startJamiePitch, startJamieRide, jamieState, dialogueBusy, frameAction, say,
  setTimeScale: (v) => { timeScale = v; }, setNoRender: (v) => { qaNoRender = v; },
  walkTo: (x, z) => setWalkTarget(new THREE.Vector3(x, 0, z)),
  pathInfo: () => ({ path: walkPath.length, target: walkTarget ? walkTarget.toArray() : null, speed: player.speed }),
  setBall: (x, z) => { refs.ball.position.set(x, 0.32, z); ball.held = false; ball.flying = false; ball.vel.set(0, 0, 0); }
};

// Screenshot scenarios: ?qa=basketball|buying|jamie|bodega|mining|ceelo|statue|phone
(function qaScenario() {
  const qa = new URLSearchParams(location.search).get("qa");
  if (!qa) return;
  dismissHelp();
  const place = (x, z, face, label) => {
    player.pos.set(x, 0, z); walkTarget = null; walkPath = []; pending = null;
    facePoint(face.x, face.z); frameAction(face, label);
    camYaw = actionCam.yaw; camPitch = actionCam.pitch; camDist = actionCam.dist;
    camera.position.set(
      actionCam.target.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      actionCam.target.y + Math.sin(camPitch) * camDist,
      actionCam.target.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist);
    camera.lookAt(actionCam.target);
  };
  setTimeout(() => {
    if (qa === "basketball") {
      refs.ball.position.set(SHOOT_SPOT.x, 0.32, SHOOT_SPOT.z);
      place(SHOOT_SPOT.x, SHOOT_SPOT.z, HOOP, "Basketball");
      ball.held = true; markVisited("Streetball");
      say("Ball picked up. Facing the hoop. Hold Shoot, release in the green.");
    } else if (qa === "buying") {
      place(-11.1, 7.6, V(-11.1, 10.6), "Pizza Slices");
      buyVendor("Pizza Slices", 5000, "pizza", "Pizza man: One slice, 5,000 sats. Best slice in the hood, hot and ready.", V(-11.1, 7.6), V(-11.1, 10.6));
    } else if (qa === "jamie") {
      jamieState.pos.set(3.2, 0, 10.6); refs.jamie.position.copy(jamieState.pos);
      jamieState.cooldownUntil = 0;
      place(1.2, 10.6, jamieState.pos, "Jamie Miner");
      startJamiePitch(true);
    } else if (qa === "bodega") {
      place(-19, -8.6, V(-19, -11.2), "Bodega");
      bodegaMenu();
    } else if (qa === "mining") {
      place(-15.4, 0.5, V(-21.5, 0.5), "Bitcoin Mining Store");
      buyMiner();
    } else if (qa === "ceelo") {
      place(-10, 5.1, V(-10, 2.5), "Cee-lo Dice");
      say("Gangster: Yo Bull, jump in. Cash on the floor, dice against the wall. Hold Roll, release in the green. 4-5-6 takes the pot.");
    } else if (qa === "statue") {
      place(1.8, 6.2, V(0, 1.5), "Charging Bull");
      say("You rub the charging bull horns and pose for a photo. Flash! Lucky bull, number go up.");
    } else if (qa === "phone") {
      player.pos.set(0, 0, 10.6); player.heading = Math.PI;
      actionCam = null; camYaw = 0; camPitch = 0.27; camDist = 6.1;
      hoverRing.position.set(3, 0.045, 7); hoverRing.visible = true;
      hoverUntil = performance.now() + 60000; walkMarkerUntil = hoverUntil;
    }
  }, 450);
})();
