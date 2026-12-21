// Bitcoin Bull Hood, true 3D. Camera behind Rob's Ooga bull, street level.
import * as THREE from "three";
import { buildBull, mat, COL } from "./bull.js";
import { buildWorld, solids, person } from "./world.js";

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
renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 260);

scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x3a2c18, 0.95));
const moonLight = new THREE.DirectionalLight(0xdfe8ff, 1.5);
moonLight.position.set(28, 42, -20);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1536, 1536);
moonLight.shadow.camera.left = -38; moonLight.shadow.camera.right = 38;
moonLight.shadow.camera.top = 38; moonLight.shadow.camera.bottom = -38;
moonLight.shadow.camera.far = 120; moonLight.shadow.bias = -0.0006;
scene.add(moonLight);
const warm = new THREE.DirectionalLight(0xffb35c, 0.55);
warm.position.set(-18, 14, 26); scene.add(warm);

const refs = buildWorld(scene);
const bull = buildBull();
scene.add(bull.root);

// ---------- state ----------
const player = { pos: new THREE.Vector3(0, 0, 12.6), heading: Math.PI, speed: 0, moving: false };
let camYaw = 0, camPitch = 0.27, camDist = 6.9;
let walkTarget = null, pending = null;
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

function say(text, ms = 5400) {
  speechEl.textContent = text;
  speechEl.classList.add("show");
  speechUntil = performance.now() + ms;
  statusEl.textContent = text;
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
  } else if (kind === "banana") {
    const ban = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 8, 16, 2.1), mat(0xffd23e, 0.55, 0));
    ban.rotation.z = 2.2; g.add(ban);
  } else if (kind === "snack") {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.16), mat(0xe8d9b0, 0.85, 0)); g.add(s);
  } else if (kind === "coin") {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 24), mat(COL.ORANGE, 0.35, 0.5));
    c.rotation.x = Math.PI / 2; g.add(c);
  }
  g.traverse(o => { o.castShadow = true; });
  return g;
}

// ---------- movement ----------
function blocked(x, z) {
  if (x < -27.5 || x > 27.5 || z < -12.6 || z > 19.6) return true;
  for (const s of solids) {
    const dx = x - s.x, dz = z - s.z;
    if (dx * dx + dz * dz < (s.r + 0.42) * (s.r + 0.42)) return true;
  }
  return false;
}
function tryMove(dx, dz) {
  if (!blocked(player.pos.x + dx, player.pos.z)) player.pos.x += dx;
  if (!blocked(player.pos.x, player.pos.z + dz)) player.pos.z += dz;
}
function facePoint(x, z) { player.heading = Math.atan2(x - player.pos.x, z - player.pos.z); }
function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
function jamiePos() { return jamieState.pos.clone(); }
function goDo(stance, face, fn, label, followJamie = false) {
  walkTarget = stance.clone();
  pending = { stance: stance.clone(), face: face.clone(), fn, label, followJamie };
  say(`Walking to ${label}. I will line you up.`);
}
function stepPending() {
  if (!pending) return;
  if (pending.followJamie) {
    const j = jamiePos((performance.now() - start) / 1000);
    pending.face.copy(j);
    pending.stance.set(j.x, 0, j.z - 1.7);
    walkTarget = pending.stance.clone();
  }
  const d = player.pos.distanceTo(pending.stance);
  if (d < 0.55 || (!walkTarget && d < 2.2)) {
    const { fn, face } = pending; pending = null; walkTarget = null;
    facePoint(face.x, face.z);
    fn();
  }
}

// ---------- spots and actions ----------
const V = (x, z) => new THREE.Vector3(x, 0, z);
function buyVendor(spot, price, kind, line, stance, face) {
  if (player.pos.distanceTo(face) > 4.6) return goDo(stance, face, () => buyVendor(spot, price, kind, line, stance, face), spot);
  facePoint(face.x, face.z);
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
  facePoint(j.x, j.z);
  if (sats < 500) { say("Not enough game sats for a loosie. Jamie says a meme coin would have been fine, which is exactly his problem."); return; }
  sats -= 500; loosieCount++; markVisited("Jamie Miner"); updateHud();
  say(loosieLines[Math.min(loosieCount - 1, 2)] + ` Wallet: ${sats.toLocaleString()} sats.`, 4600);
  smokingUntil = performance.now() + 4600;
  setTimeout(() => say("Bitcoin Bull: There is your Bitcoin, Jamie. Smoke break is over. Now go find a real job."), 4700);
  setTimeout(() => say("Jamie Miner: A real job?! First you pay me in Bitcoin like a normal person, now career advice? I wanted meme coins and freedom, Bull. Freedom!"), 9600);
}
function fakePrice() {
  return "$" + (97000 + Math.round(Math.sin(performance.now() / 90000) * 4200 + Math.random() * 600)).toLocaleString();
}
const SPOTS = [
  { name: "Charging Bull", face: V(0, 1.5), stance: V(0, 6.4), r: 7.5, label: "✋ Rub Horns + Photo Pose",
    fn: () => { ding(1320, 260); burst(V(0, 3.2), 0xffffff, 18, 1.2);
      say("You rub the charging bull horns and pose for a photo. Flash! Lucky bull, number go up."); } },
  { name: "Bitcoin Stock Exchange", face: V(0, -13), stance: V(0, -9.2), r: 7, label: "🔔 Ring Bell + Check Price",
    fn: () => { ding(880, 520); setTimeout(() => ding(1174, 520), 360);
      say(`You ring the exchange bell. DING DING DING! Bitcoin game price ${fakePrice()}. Bulls are charging.`); } },
  { name: "Trading Desk Cave", face: V(11.5, -12.2), stance: V(11.5, -8.9), r: 5.5, label: "📈 Check the Chart",
    fn: () => say("Trading desk cave chart says number go up. Diamond hands, no panic selling in this cave.") },
  { name: "Bodega", face: V(-19, -11.5), stance: V(-19, -8.2), r: 6, label: "🛒 Buy a Snack (1,500 sats)",
    fn: () => buyVendor("Bodega", 1500, "snack", "Bodega man: One snack, 1,500 game sats. Coffee is on the house for the Bitcoin Bull.", V(-19, -8.2), V(-19, -11.5)) },
  { name: "Pawn Shop", face: V(19, -11.5), stance: V(19, -8.2), r: 6, label: "💩 Pawn a Shitcoin for Bitcoin",
    fn: () => {
      if (shitcoins < 1) { say("Pawn man: You are out of shitcoins, Bull. Clean wallet, clean life."); return; }
      shitcoins--; sats += 25000; showHeld(itemMesh("coin")); updateHud();
      burst(player.pos.clone().setY(2.3), 0xf7931a, 18, 2);
      say(`Pawn man: One shitcoin dumped, 25,000 game sats paid. ${shitcoins} shitcoins left in your bag. Wallet: ${sats.toLocaleString()} sats.`);
    } },
  { name: "Pizza Slices", face: V(-9, 9.5), stance: V(-9, 6.9), r: 5.5, label: "🍕 Buy Pizza Slice (5,000 sats)",
    fn: () => buyVendor("Pizza Slices", 5000, "pizza", "Pizza man: One slice, 5,000 sats. Best slice in the hood, hot and ready.", V(-9, 6.9), V(-9, 9.5)) },
  { name: "Water Seller", face: V(-3.5, 10.5), stance: V(-3.5, 7.9), r: 5.5, label: "💧 Buy Water (1,000 sats)",
    fn: () => buyVendor("Water Seller", 1000, "water", "Water man: Ice cold water, 1,000 sats. Bitcoin only, no fiat. Stay hydrated, Bull.", V(-3.5, 7.9), V(-3.5, 10.5)) },
  { name: "Italian Ices", face: V(6.5, 9.5), stance: V(6.5, 6.9), r: 5.5, label: "🍧 Buy Italian Ice (2,000 sats)",
    fn: () => buyVendor("Italian Ices", 2000, "ice", "Italian ices man: One rainbow ice, 2,000 sats. Brain freeze free, just like the sign says.", V(6.5, 6.9), V(6.5, 9.5)) },
  { name: "Banana Seller", face: V(12.5, 6.5), stance: V(10.4, 4.6), r: 5.5, label: "🍌 Buy Banana (500 sats)",
    fn: () => buyVendor("Banana Seller", 500, "banana", "Banana seller: Fresh banana, 500 sats. Potassium for a charging bull.", V(10.4, 4.6), V(12.5, 6.5)) },
  { name: "Miner Heaters", face: V(-16, 5.5), stance: V(-13.6, 7.6), r: 6, label: "🔥 Warm Hands at Miners",
    fn: () => { burst(V(-15, 1.6), 0xff8a3a, 16, 2.6);
      say("You warm your hands at the miner heaters. Hot hash, honest work. The bums nod respectfully."); } },
  { name: "Subway", face: V(-20, 11), stance: V(-17.6, 9.2), r: 6, label: "🚇 Ride the BTC Train",
    fn: () => { trainUntil = performance.now() + 5200; ding(660, 600);
      say("You board the BTC train. Next stop, east side. Mind the gap, stack sats."); } },
  { name: "Streetball", face: V(19.5, 3.5), stance: SHOOT_SPOT, r: 8, label: "🏀 Pick Up Ball", ball: true,
    fn: () => pickUpBall() },
  { name: "Cee-lo Dice", face: V(-10, 2.5), stance: V(-10, 5.1), r: 5.5, label: "🎲 Hold Roll Cee-lo", dice: true,
    fn: () => say("At the Cee-lo table. Hold Roll, release in the green. 4-5-6 takes it all.") },
  { name: "Yankee Stadium", face: V(25.5, -12), stance: V(21.8, -9.4), r: 7, label: "⚾ Cheer at Yankee Stadium",
    fn: () => { ding(1046, 700); burst(V(23, 4), 0xcfe0ff, 22, 3);
      say("You cheer under the Yankee lights. Bronx energy, Bitcoin Bull energy. Same thing."); } },
  { name: "Bull Mural", face: V(-11.5, -11.8), stance: V(-11.5, -8.7), r: 5.5, label: "🎨 Spray the Mural Higher",
    fn: () => { burst(V(-11.5, 3.4), 0xf7931a, 20, 1.4);
      say("You spray the Bitcoin mural fresh and bright. Bitcoin only, written on the wall for everybody."); } },
  { name: "Yonkers Records", face: V(-24.5, 6), stance: V(-21.4, 6), r: 6, label: "🎵 Play the Boombox",
    fn: () => { danceUntil = performance.now() + 5200; ding(523, 300); setTimeout(() => ding(659, 300), 300); setTimeout(() => ding(784, 500), 600);
      burst(V(-22.5, 2), 0xe2b8ff, 16, 2.4);
      say("Boombox on. Yonkers in the house. DMX Way, Mary J. Blige Blvd, The LOX Corner. Names on the signs, respect forever."); } },
  { name: "DMX Pitbull Tribute", face: V(-15.8, 14.8), stance: V(-15.8, 11.9), r: 5.5, label: "🐕 Pet the Pitbull",
    fn: () => { burst(V(-15.8, 2.1), 0xff5a8a, 16, 1.8);
      say("You pet the pitbull statue and fix his gold chain. DMX, rest in peace. Loyal forever."); } },
  { name: "Fire Escape", face: V(-26.5, -3), stance: V(-23.6, -3), r: 6, label: "🪜 Climb the Fire Escape",
    fn: () => { climbUntil = performance.now() + 5200;
      say("You climb the fire escape and look over the whole hood. King of Wall Street view."); } }
];
function spotAction(spot) {
  if (player.pos.distanceTo(spot.stance) > 1.4 && !spot.ball && !spot.dice)
    return goDo(spot.stance, spot.face, () => { markVisited(spot.name); spot.fn(); }, spot.name);
  facePoint(spot.face.x, spot.face.z);
  markVisited(spot.name);
  spot.fn();
}
function nearestCandidate() {
  if (ball.held) return { label: "🏀 Hold Shoot", hold: "shoot", fn: () => {} };
  let best = null, bd = 1e9;
  for (const s of SPOTS) {
    const d = player.pos.distanceTo(s.face);
    if (d < s.r && d < bd) { bd = d; best = s; }
  }
  const j = jamiePos((performance.now() - start) / 1000);
  const jd = player.pos.distanceTo(j);
  if (jd < 4.2 && jd < bd)
    return { label: "🪰 Jamie Miner is pestering you", fn: () => startJamiePitch(true) };
  if (!best) return null;
  if (best.dice && player.pos.distanceTo(best.face) < 4.4)
    return { label: "🎲 Hold Roll Cee-lo (10 bananas)", hold: "dice", fn: () => spotAction(best) };
  return { label: best.label, fn: () => spotAction(best) };
}
function guideNext() {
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

// ---------- basketball ----------
function pickUpBall() {
  if (ball.held || ball.flying) return;
  const bp = refs.ball.position;
  if (Math.hypot(player.pos.x - bp.x, player.pos.z - bp.z) > 2.2) {
    goDo(V(bp.x, bp.z), V(bp.x, bp.z), pickUpBall, "Basketball");
    return;
  }
  ball.held = true; markVisited("Streetball");
  walkTarget = SHOOT_SPOT.clone();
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
  rolling = true; markVisited("Cee-lo Dice");
  say("Cee-lo. 10 bananas on the table. 4-5-6 takes it all.");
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


// ---------- Jamie Miner, persistent pest ----------
const choicesEl = document.getElementById("choices");
const choiceA = document.getElementById("choice-a");
const choiceB = document.getElementById("choice-b");
let choiceFns = [null, null];
function showChoices(aLabel, aFn, bLabel, bFn) {
  choiceA.textContent = aLabel; choiceB.textContent = bLabel;
  choiceFns = [aFn, bFn]; choicesEl.style.display = "flex";
}
function hideChoices() { choicesEl.style.display = "none"; choiceFns = [null, null]; }
choiceA.addEventListener("click", () => { const f = choiceFns[0]; hideChoices(); if (f) f(); });
choiceB.addEventListener("click", () => { const f = choiceFns[1]; hideChoices(); if (f) f(); });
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
  "Jamie Miner: Need a ride somewhere? I am an Uber driver too. Five stars, probably. Car only smells a little like loosies."
];
function jamieCooldown(ms = 50000) {
  jamieState.mode = "roam"; jamieState.cooldownUntil = performance.now() + ms;
  jamieCig.visible = false; hideChoices();
}
function startJamiePitch(force = false) {
  if (jamieState.mode === "talk" || jamieState.mode === "ride") return;
  if (!force && performance.now() < jamieState.cooldownUntil) return;
  jamieState.mode = "talk";
  const j = jamieState.pos;
  facePoint(j.x, j.z);
  refs.jamie.rotation.y = Math.atan2(player.pos.x - j.x, player.pos.z - j.z);
  const pitch = JAMIE_PITCHES[jamieState.pitchIdx % JAMIE_PITCHES.length];
  jamieState.pitchIdx++;
  say(pitch, 4600);
  setTimeout(() => {
    if (jamieState.mode !== "talk") return;
    jamieCig.visible = true;
    say("Jamie Miner: Forget that. You want to buy a loosie? Look, fresh cigarette, right here. Five hundred sats, Bull.", 5200);
    showChoices("🚬 Buy Loosie (500 sats)", () => { jamieCig.visible = false; jamieCooldown(65000); buyLoosie(); },
      "No Thanks", () => {
        jamieCig.visible = false;
        say("Jamie Miner: No loosie? Fine. You need a ride somewhere? I am an Uber driver. I will take you around the block, cheap.", 5200);
        showChoices("🚕 Take Ride", () => startJamieRide(),
          "No", () => {
            say("Jamie Miner: No ride, no loosie, no dollar. Tough crowd. I will be back, Bull. I always come back.", 4600);
            jamieCooldown(45000);
          });
      });
  }, 4700);
}
function startJamieRide() {
  hideChoices(); jamieCig.visible = false;
  jamieState.mode = "ride"; jamieState.rideT = 0; jamieState.rideStage = 0;
  markVisited("Jamie Miner");
  say("Jamie Miner: Get in, get in. Uber Jamie, at your service. Seatbelt is decorative, do not touch it.", 4800);
  taxiRideUntil = performance.now() + 16000;
}
const RIDE_LINES = [
  [3.2, "Jamie Miner: So while I got you, I am also a paid speaker. If you need help motivating anybody, I am your guy. Very inspiring, Bull."],
  [7.0, "Jamie Miner: And I am a licensed insured securities broker. Licensed, insured, all the words. Your sats could be working harder."],
  [10.8, "Jamie Miner: I know a meme coin, Bull. Dog on it. This ride could pay for itself if you get in now."]
];
function stepJamie(dt, t) {
  const now = performance.now();
  const j = jamieState.pos;
  if (jamieState.mode === "ride") {
    jamieState.rideT += dt;
    const rt = jamieState.rideT;
    // taxi loop around the block: south street, east, north, west, back
    const path = [[-20,16.2],[20,16.2],[24,8],[24,-7],[10,-8.6],[-14,-8.6],[-23,-2],[-23,10],[-12,15.2],[2,15.6]];
    const total = 15.5, seg = Math.min(path.length - 2, Math.floor(rt / total * (path.length - 1)));
    const f = Math.min(1, (rt / total * (path.length - 1)) - seg);
    const [x1,z1] = path[seg], [x2,z2] = path[seg+1];
    const tx = x1 + (x2-x1)*f, tz = z1 + (z2-z1)*f;
    refs.taxi.position.set(tx, 0, tz);
    refs.taxi.rotation.y = Math.atan2(x2-x1, z2-z1) - Math.PI/2;
    // bull rides in the back, Jamie drives
    player.pos.set(tx - Math.sin(refs.taxi.rotation.y + Math.PI/2) * 0.4, 0.55, tz - Math.cos(refs.taxi.rotation.y + Math.PI/2) * 0.4);
    player.heading = Math.atan2(x2-x1, z2-z1);
    j.set(tx + Math.sin(player.heading) * 0.9, 0.35, tz + Math.cos(player.heading) * 0.9);
    refs.jamie.rotation.y = player.heading;
    walkTarget = null; pending = null;
    for (const [at, line] of RIDE_LINES)
      if (rt >= at && jamieState.rideStage < RIDE_LINES.indexOf(RIDE_LINES.find(r=>r[0]===at)) + 1) {
        jamieState.rideStage++; say(line, 5200);
      }
    if (rt >= total) {
      player.pos.set(2, 0, 13.2); j.set(4.2, 0, 13.8);
      refs.taxi.position.set(2, 0, 16.2); refs.taxi.rotation.y = 0;
      say("Bitcoin Bull: Ride is over, Jamie. Go find a real job and stop trying to scam people.", 5200);
      setTimeout(() => say("Jamie Miner: Scam? Bull, I am a hustler with many jobs. Speaker, broker, driver. That is basically a resume.", 5200), 5300);
      jamieCooldown(70000);
    }
    refs.jamie.position.copy(j);
    return;
  }
  if (jamieState.mode === "talk") { refs.jamie.position.copy(j); return; }
  // roam: pest NPCs, then come bother the player
  if (!jamieState.target || j.distanceTo(jamieState.target) < 0.8) {
    if (now > jamieState.pauseUntil) {
      const toPlayer = now > jamieState.cooldownUntil && player.pos.distanceTo(j) < 26;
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
  if (kind === "shoot") facePoint(HOOP.x, HOOP.z); else facePoint(-10, 2.5);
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
setTimeout(dismissHelp, 5000);
window.addEventListener("keydown", (e) => {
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
document.querySelectorAll(".pad button").forEach(btn => {
  const dir = btn.dataset.dir;
  const on = (e) => { e.preventDefault(); keys["pad-" + dir] = true; dismissHelp(); };
  const off = () => keys["pad-" + dir] = false;
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("pointerleave", off);
});
let currentCandidate = null;
mainBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); dismissHelp();
  if (currentCandidate && currentCandidate.hold) startCharge(currentCandidate.hold);
});
mainBtn.addEventListener("pointerup", (e) => {
  e.preventDefault();
  if (charging) releaseCharge();
  else if (currentCandidate) currentCandidate.fn();
});
document.getElementById("guide").addEventListener("click", guideNext);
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
canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved > 6) {
    camYaw -= dx * 0.0055;
    camPitch = Math.max(0.08, Math.min(0.95, camPitch + dy * 0.004));
    dismissHelp();
  }
  drag.x = e.clientX; drag.y = e.clientY;
});
canvas.addEventListener("pointerup", (e) => {
  const wasDrag = drag && drag.moved > 8;
  drag = null;
  if (wasDrag || performance.now() < suppressClickUntil) return;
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
    if (along > 0 && d < 2.6 && d < bestDist) { bestDist = d; bestSpot = s; }
  }
  const j = jamiePos((performance.now() - start) / 1000);
  if (raycaster.ray.distanceToPoint(new THREE.Vector3(j.x, 1.4, j.z)) < 1.6) { buyLoosie(); return; }
  if (bestSpot) { spotAction(bestSpot); return; }
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(ground, hit)) {
    hit.x = Math.max(-27, Math.min(27, hit.x));
    hit.z = Math.max(-12.4, Math.min(19.4, hit.z));
    if (!blocked(hit.x, hit.z)) { walkTarget = V(hit.x, hit.z); pending = null; }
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

// ---------- main loop ----------
let last = performance.now(), walkPhase = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const t = (now - start) / 1000;

  // input direction relative to camera
  let ix = 0, iz = 0;
  if (keys["w"] || keys["arrowup"] || keys["pad-up"]) iz += 1;
  if (keys["s"] || keys["arrowdown"] || keys["pad-down"]) iz -= 1;
  if (keys["a"] || keys["pad-left"]) ix -= 1;
  if (keys["d"] || keys["pad-right"]) ix += 1;
  if (keys["arrowleft"]) camYaw += dt * 1.9;
  if (keys["arrowright"]) camYaw -= dt * 1.9;
  player.moving = false;
  if (ix || iz) {
    walkTarget = null; pending = null;
    const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const move = fwd.multiplyScalar(iz).add(right.multiplyScalar(-ix));
    if (move.lengthSq() > 0) {
      move.normalize();
      const targetHeading = Math.atan2(move.x, move.z);
      player.heading = angleLerp(player.heading, targetHeading, Math.min(1, dt * 10));
      tryMove(move.x * 5.2 * dt, move.z * 5.2 * dt);
      player.moving = true;
    }
  } else if (walkTarget) {
    const d = player.pos.distanceTo(walkTarget);
    if (d < 0.35) walkTarget = null;
    else {
      const dir = walkTarget.clone().sub(player.pos).setY(0).normalize();
      player.heading = angleLerp(player.heading, Math.atan2(dir.x, dir.z), Math.min(1, dt * 8));
      const step = Math.min(d, 5.2 * dt);
      const before = player.pos.clone();
      tryMove(dir.x * step, dir.z * step);
      player.moving = player.pos.distanceTo(before) > 0.001;
      if (!player.moving) walkTarget = null; // blocked, stop instead of grinding
    }
  }
  stepPending();
  if (ball.held && walkTarget && walkTarget.distanceTo(SHOOT_SPOT) < 0.1 && player.pos.distanceTo(SHOOT_SPOT) < 0.6)
    facePoint(HOOP.x, HOOP.z);

  // bull pose + walk animation
  bull.root.position.copy(player.pos);
  bull.root.rotation.y = player.heading;
  if (player.moving) walkPhase += dt * 9.5;
  const swing = player.moving ? Math.sin(walkPhase) * 0.62 : 0;
  const settle = Math.min(1, dt * 10);
  bull.legs[0].rotation.x += (swing - bull.legs[0].rotation.x) * settle;
  bull.legs[1].rotation.x += (-swing - bull.legs[1].rotation.x) * settle;
  const dancing = now < danceUntil;
  const armSwing = dancing ? Math.sin(t * 10) * 0.9 - 1.9 : (player.moving ? -swing * 0.8 : Math.sin(t * 1.6) * 0.05);
  bull.arms[0].rotation.x += (armSwing - bull.arms[0].rotation.x) * settle;
  bull.arms[1].rotation.x += ((dancing ? Math.cos(t * 10) * 0.9 - 1.9 : -armSwing) - bull.arms[1].rotation.x) * settle;
  bull.body.position.y = player.moving ? Math.abs(Math.sin(walkPhase)) * 0.09 : Math.sin(t * 1.8) * 0.02;
  bull.body.rotation.z = player.moving ? Math.sin(walkPhase) * 0.045 : 0;
  bull.tail.rotation.z = Math.sin(t * (player.moving ? 6 : 2.2)) * 0.35;
  bull.head.rotation.y = Math.sin(t * 0.7) * 0.06;
  bull.pendant.rotation.x = Math.sin(t * 2.4) * 0.08;

  stepJamie(dt, t);

  // taxi loop on the south street
  const taxiT = (t * 4.2) % 76;
  if (jamieState.mode === "ride") {
    // Jamie is driving, stepJamie owns the taxi
  } else {
    refs.taxi.position.x = -34 + taxiT;
    refs.taxi.position.z = 18.4;
    refs.taxi.rotation.y = 0;
  }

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
  if (speechUntil && now > speechUntil) { speechEl.classList.remove("show"); speechUntil = 0; }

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

  // camera behind the bull, drag to orbit, auto-follow heading gently
  if (player.moving && !drag) camYaw = angleLerp(camYaw, player.heading + Math.PI, dt * 1.6);
  const climb = now < climbUntil ? 4.6 : 0;
  const camTarget = player.pos.clone().add(new THREE.Vector3(0, 2.1 + climb * 0.5, 0));
  const camPos = new THREE.Vector3(
    player.pos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    1.2 + Math.sin(camPitch) * camDist + climb,
    player.pos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist);
  camera.position.lerp(camPos, Math.min(1, dt * 7 + 0.25));
  camera.lookAt(camTarget);

  renderer.render(scene, camera);
}
updateHud();
say("Welcome to Bitcoin Bull Hood. Tap the street to walk. Tap a shop or person and your bull walks there and does it.", 6000);
requestAnimationFrame(frame);

// QA hooks for screenshots and logic tests
window.__hood = {
  player, ball, SPOTS, visited,
  state: () => ({ bananas, sats, shitcoins, visited: Object.keys(visited), held: ball.held,
    pos: player.pos.toArray(), heading: player.heading }),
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
  buyLoosie, pickUpBall, shootBall, rollDice, guideNext, startJamiePitch, startJamieRide, jamieState,
  setBall: (x, z) => { refs.ball.position.set(x, 0.32, z); ball.held = false; ball.flying = false; ball.vel.set(0, 0, 0); }
};
