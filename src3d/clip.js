// DJ Halving's own music video. Our song, our words, our street. Nothing is loaded and nothing in here comes from anybody else.
// The beat is made on the spot, note by note. It runs at the speed of the bull's knees, so every bounce lands on the beat.
// There's a horn in it. It plays 21 notes. Go ahead, count HORN.
import * as THREE from "three";
import { G, $, say, wait, until, clamp, lerp } from "./core.js";
import { player, view, shot, face, headPos } from "./play.js";
import { cast, npcs } from "./cast.js";
import { groundY } from "./city.js";
import { P } from "./props.js";
import { fx } from "./fx.js";
import { soundKit, sfx, beat } from "./audio.js";
import { mood, party, jamieRest } from "./story.js";
import { speak, hush, prime, canTalk, guess } from "./voice.js";
import { CAST } from "./verses.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = Math.sin, PI = Math.PI, DJ = "DJ Halving", tall = () => innerWidth / innerHeight < .8;
const BEAT = PI / 4.8, S16 = BEAT / 4, BAR = BEAT * 4, BARS = 14, LAST = BARS * 16, END = BARS * BAR + 1.7; // the dance pose in play.js is sin(t * 4.8)
// ---------- the words. A bar each ----------
const SONG = [
  [1, "Ten minutes, give or take, give or take."], [2, "New block, hot out the oven like a cake."], [3, "Twenty one million. The most they can make."], [4, "Don't trust me. Verify. Go on, I can wait."],
  [5, "Your keys, your coins. Your lock, your door."], [6, "Gave 'em to a guy? They're not yours anymore."], [7, "He had a nice smile and a marble floor."], [8, "Now he's in Miami and you're mopping a store."],
  [9, "Grandma runs a node right next to the sauce."], [10, "Checks every block. Nobody's her boss."], [11, "Jamie brought a fake. She told him get lost."], [12, "Twenty two million? Not at any cost."],
  [13, "Ten minutes? I got time for a steak."]];
// ---------- the band. Every sound goes through one knob, so it can all stop at once ----------
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function tone(K, f, t, len, vol, type = "sine", f2 = 0, cut = 0) { const { ac, to } = K, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + len); if (cut) { const b = ac.createBiquadFilter(); b.type = "lowpass"; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(cut * .35, t + len); o.connect(b); b.connect(g); } else o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
function hiss(K, t, len, vol, f, q = 1, type = "bandpass", f2 = 0) { const { ac, to, noiseB } = K, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, len * .2)); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + len + .02); }
const kick = (K, t, v = 1) => { tone(K, 148, t, .27, .50 * v, "sine", 43); tone(K, 96, t, .10, .10 * v, "triangle", 60); hiss(K, t, .012, .10 * v, 2800, .8); }, snare = (K, t, v = 1) => { hiss(K, t, .18, .30 * v, 1850, .7); hiss(K, t, .07, .12 * v, 5200, .8); tone(K, 196, t, .11, .17 * v, "triangle", 124); };
const horn = (K, m, t, len) => { const f = hz(m); for (const d of [.996, 1.005]) tone(K, f * d, t, len, .060, "sawtooth", 0, 2300); tone(K, f / 2, t, len, .045, "square", 0, 900); };
const moo = (K, t) => { const { ac, to } = K, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(87, t); o.frequency.linearRampToValueAtTime(131, t + .22); o.frequency.linearRampToValueAtTime(82, t + .9); f.type = "lowpass"; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(950, t + .28); f.frequency.linearRampToValueAtTime(260, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.30, t + .08); g.gain.linearRampToValueAtTime(.0004, t + .95); o.connect(f); f.connect(g); g.connect(to); o.start(t); o.stop(t + 1); };
const HORN = [[1, 0, 72, 2], [1, 3, 75, 1], [1, 4, 77, 3], [1, 10, 75, 1], [1, 12, 80, 2], [2, 0, 77, 3], [2, 6, 75, 1], [2, 8, 72, 4], [3, 0, 70, 2], [3, 3, 73, 1], [3, 4, 77, 3], [3, 10, 80, 1], [3, 12, 82, 2], [4, 0, 79, 3], [4, 6, 76, 1], [4, 8, 72, 4], [13, 0, 72, 2], [13, 3, 75, 1], [13, 6, 80, 2], [14, 0, 77, 4], [14, 2, 65, 6]]; // bar, step, note, how long
const CH = [[41, [0, 3, 7, 10, 14]], [37, [0, 4, 7, 11]], [34, [0, 3, 7, 10]], [36, [0, 4, 7, 10]]], KICK = [[0, 7, 10], [0, 3, 10, 13]], MOO = { 28: 1, 60: 1, 228: 1 };
const drumsOn = (b, s) => b > 0 && b < 13 && !(b === 8 && s > 11) && !(b === 12 && s > 7), kicks = (n) => { const b = n >> 4, s = n & 15; return b > 12 ? (b === 13 ? s === 0 || s === 3 || s === 6 : s === 0) : drumsOn(b, s) && KICK[b & 1].includes(s); };
function strike(K, n, t) { // one sixteenth of a bar
  const b = n >> 4, s = n & 15, hook = b >= 1 && b <= 4, [r, ch] = CH[(b + 3) % 4], tt = t + (s & 1 ? S16 * .16 : 0), dr = drumsOn(b, s), chord = (at, len, v) => { for (const q of ch) { const f = hz(r + 24 + q); tone(K, f, at, len, v, "sine"); tone(K, f * 2, at, len * .5, v * .22, "triangle"); } };
  if (kicks(n)) { kick(K, tt); const m = r + (s === 10 ? 12 : s === 13 ? 10 : 0), l = S16 * (s === 0 ? 4 : 2.4); tone(K, hz(m), tt, l, .27, "triangle"); tone(K, hz(m + 12), tt, l, .085, "sawtooth", 0, 620); }
  if (dr) { if (s === 4 || s === 12) snare(K, tt); else if (s === (b & 1 ? 9 : 15)) snare(K, tt, .22); if (s % 2 === 0) hiss(K, tt, .034, s % 4 === 2 ? .075 : .046, 8300, 1, "highpass"); if (hook && s === 14) hiss(K, tt, .19, .055, 7600, .8, "highpass"); if (!hook && s % 4 === 3) hiss(K, tt, .026, .028, 9200, 1, "highpass"); }
  if (b < 13 && (hook ? s === 0 || s === 6 || s === 10 : s === 2 || (s === 10 && b % 2))) chord(tt, hook ? .62 : .5, hook ? .034 : .028); if (n === LAST) chord(tt, 1.5, .045);
  if (b === 0) { if (s === 8 || s === 10) hiss(K, tt, .11, .20, s === 8 ? 900 : 3200, 3, "bandpass", s === 8 ? 3400 : 800); if (s === 12 || s === 14 || s === 15) snare(K, tt, .5 + (s - 12) * .16); } if (b === 8 && s > 11) hiss(K, tt, .09, .17, s % 2 ? 3000 : 900, 3, "bandpass", s % 2 ? 900 : 3000); if (b === 12 && (s === 8 || s === 11)) snare(K, tt, .8);
  for (const [hb, hs, m, l] of HORN) if (hb === b && hs === s) horn(K, m, tt, l * S16 * 1.5); if (MOO[n]) moo(K, tt); if (Math.random() < .35) hiss(K, tt + Math.random() * S16, .010, .020, 3000 + Math.random() * 4000, 3); // dust on the needle
}
// ---------- the clock. With sound it follows the sound, without it the same song runs quiet ----------
const C = { id: 0, on: false, pos: 0, n: 0, dark: true, s0: 0, bus: null, kick: 0, step: -1, cut: -1, sing: false, low: false };
function clock() {
  const kit = G.skip ? null : soundKit(); if (!kit) { C.dark = true; C.pos += G.dt; } else {
    const now = kit.ac.currentTime; if (!C.bus) { C.bus = kit.ac.createGain(); C.bus.connect(kit.out); C.low = false; } if (C.dark) { C.dark = false; C.s0 = now + .05 - C.pos; C.n = Math.max(C.n, Math.ceil(C.pos / S16 - .01)); } C.pos = Math.max(C.pos, now - C.s0);
    const low = C.sing && canTalk(); if (low !== C.low) { C.low = low; C.bus.gain.setTargetAtTime(low ? .60 : 1, now, .05); } // make room for the voice
    while (C.n <= LAST + 15 && C.s0 + C.n * S16 < now + .24) { const t = C.s0 + C.n * S16; if (t > now - .03) strike({ ac: kit.ac, to: C.bus, noiseB: kit.noiseB }, C.n, Math.max(t, now + .004)); C.n++; }
  }
  const st = Math.floor(C.pos / S16); if (st !== C.step) { C.step = st; if (kicks(st)) C.kick = 1; } C.kick *= Math.exp(-G.dt * 9);
}
function silence() { const b = C.bus; C.bus = null; hush(); if (!b) return; try { b.gain.cancelScheduledValues(0); b.gain.setTargetAtTime(0, b.context.currentTime, .012); } catch (e) { /* already quiet */ } setTimeout(() => b.disconnect(), 140); }
// ---------- the picture ----------
let ui = null, cap, card, flash, grain, sp = []; const el = (tag, cls, txt, dad) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; if (dad) dad.append(e); return e; };
function dust() { const c = el("canvas"); c.width = c.height = 160; const x = c.getContext("2d"), d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return `url(${c.toDataURL()})`; }
function openUi() { closeUi(); ui = el("div", "ui"); ui.id = "ui-clip"; $("hood").after(ui); grain = el("i", "clip-grain", "", ui); grain.style.backgroundImage = dust(); flash = el("i", "clip-flash", "", ui); el("i", "clip-bar", "", ui); el("i", "clip-bar low", "", ui); cap = el("p", "clip-words", "", ui); card = el("div", "clip-card", "", ui); el("b", "", "“Ten Minutes, Give or Take”", card); el("span", "", "DJ Halving", card); el("span", "", "with the Bitcoin Bull on moo", card); el("span", "", "Yonkers Records", card); }
function closeUi() { if (ui) ui.remove(); ui = null; sp = []; }
const lay = (text) => { cap.textContent = ""; sp = text.split(" ").map((w, i) => { if (i) cap.append(" "); return el("span", "", w, cap); }); $("status").textContent = "DJ Halving: " + text; }, light = (i) => sp.forEach((e, k) => { e.className = k < i ? "on" : k === i ? "on now" : ""; });
async function sing(id) {
  const here = () => C.id === id && C.on; for (const [b, text] of SONG) {
    await until(() => !here() || C.pos >= b * BAR - .03, 1e9); if (!here()) return; lay(text); const left = Math.max(1.4, (b + 1) * BAR - C.pos - .14), rate = clamp((guess(text) - .35) / (left - .35), .9, 1.5); // the rhyme lands before the next bar
    if (canTalk()) { C.sing = true; await speak(text, { ...CAST.dj, rate }, (i) => { if (here()) light(i); }); C.sing = false; } else { const t0 = C.pos, w = text.split(" ").map(q => 2 + q.length), all = w.reduce((m, q) => m + q, 0); let sum = 0; const at = w.map(q => { const r = sum / all; sum += q; return Math.round(r * left / S16) * S16; }), end = left; let k = -1; await until(() => { while (here() && k + 1 < at.length && C.pos - t0 >= at[k + 1]) light(++k); return !here() || C.pos - t0 >= end; }, 1e9); } // no voice here? then the words land on the beat by themselves
    if (!here()) return; light(sp.length); if (b === 4 || b === 8) await until(() => !here() || C.pos >= (b + 1) * BAR - .2, 3); }
}
// ---------- the shots. When, where the bull is, where the camera starts, where it ends ----------
const HOME = [-25.2, 0, 7, PI / 2], FE = [-29.3, 7.62, -9.25, PI / 2], ST = [.5, 0, 7.8, .3], CO = [-20.6, 0, -6.5, .6]; let eddie = null, jam = null, hidden = [];
const vis = (n, on) => { if (n) n.o.visible = on; };
const CUTS = () => { const T = tall(); return [
  [0, HOME, "dance", [-20.8, 6.6, 3.6, -25.8, 1.0, 6.8], [-20.4, 2.2, 7.0, -25.8, 1.6, 6.9], 54],
  [1, HOME, "dance", [-23.2, .5, 7.7, -25.2, 1.6, 7.0], [-23.5, .5, 7.2, -25.2, 1.7, 7.0], 70],
  [1.5, HOME, "king", [-22.9, 1.9, 7.7, -25.2, 1.62, 7.0], [-23.3, 1.9, 7.4, -25.2, 1.66, 7.0], 46],
  [2, HOME, "dance", [-30.7, 1.95, 6.8, -34.5, 1.92, 6.8], T ? [-31.5, 1.95, 6.8, -34.5, 1.92, 6.8] : [-31.9, 2.05, 6.8, -34.5, 2.0, 6.8], 43],
  [2.5, ST, "dance", [-22.3, 1.6, 5.8, -24.8, 1.36, 5.2], [-22.8, 1.6, 5.6, -24.8, 1.40, 5.2], 40],
  [3, ST, "flex", [2.0, .7, 11.0, .4, 1.95, 7], [1.4, .7, 10.6, .4, 2.0, 7], 58, () => { if (!G.calm) fx.confetti(.5, 6, 70); }],
  [4, HOME, "point", [-22.7, 2.0, 7.6, -25.2, 1.60, 7.0], [-23.1, 2.0, 7.2, -25.2, 1.68, 7.0], 50],
  [4.5, HOME, "dance", [-20.6, 1.2, 7.8, -25.8, 1.5, 6.9], [-20.6, 1.2, 6.6, -25.8, 1.5, 6.9], 50],
  [5, CO, "king", [-18.2, .7, -2.9, -20.8, 1.7, -7], [-18.9, .8, -3.9, -20.8, 1.8, -7], 60],
  [6, CO, "shrug", [-18.0, 1.95, -4.7, -20.6, 1.55, -6.5], [-18.4, 1.95, -4.4, -20.6, 1.55, -6.5], 46],
  [7, HOME, "dance", [-6.6, 1.75, 6.3, -6, 1.20, 9.2], [-6.4, 1.70, 7.1, -6, 1.32, 9.2], 42, () => { if (eddie) { eddie.party = 0; eddie.p.anim = "talk"; } }],
  [8, HOME, "shrug", [-6.4, 1.70, 7.1, -6, 1.32, 9.2], [-6.4, 1.70, 7.1, -6, 1.32, 9.2], 42, () => { vis(eddie, false); if (eddie) fx.dust(V(-6, 0, 9.2), 10); }],
  [8.5, HOME, "shrug", [-22.7, 1.85, 7.4, -25.2, 1.5, 7.0], [-22.7, 1.85, 7.0, -25.2, 1.5, 7.0], 50, () => vis(eddie, true)],
  [9, FE, "king", [-25.6, 8.6, 3.0, -29.9, 8.5, 5.75], [-26.8, 8.6, 3.9, -29.9, 8.6, 5.75], 36],
  [10, FE, "king", [-24.6, 9.4, -6.6, -29.3, 9.3, -9.6], [-25.6, 9.6, -7.2, -29.3, 9.4, -9.6], 44],
  [11, FE, "king", ...(jam ? [[-18.4, 1.65, -4.5, -20.6, 1.30, -6.5], [-18.8, 1.65, -4.8, -20.6, 1.34, -6.5], 44] : [[-25.6, 9.0, 4.4, -29.9, 8.4, 5.75], [-26.2, 9.0, 4.6, -29.9, 8.4, 5.75], 40])], [11.5, FE, "king", [-27.0, 8.3, 4.4, -29.9, 8.42, 5.75], [-27.6, 8.3, 4.7, -29.9, 8.5, 5.75], 38],
  [12, HOME, "stand", [-31.6, 1.5, 6.6, -34.5, 1.35, 6.4], [-32.4, 1.25, 6.35, -34.5, 1.09, 6.18], 40],
  [12.5, HOME, "cheer", [-21.4, .5, 7.8, -25.8, 1.7, 6.9], [-21.4, .5, 6.8, -25.8, 1.7, 6.9], 58],
  [13, HOME, "point", [-22.9, 1.0, 7.6, -25.2, 1.75, 7.0], [-23.5, 1.2, 7.2, -25.2, 1.9, 7.0], 56],
  [14, HOME, "king", [-20.6, 1.3, 7.2, -25.8, 1.6, 6.9], [-20.2, 5.2, 5.0, -25.8, 1.2, 6.9], 52, () => { fx.spark(headPos(), "#ffd27a", 24, 2.6); }]].filter(Boolean); };
const A = V(0, 0, 0), B = V(0, 0, 0), LOOKS = [[1, .55, .12], [.25, .45, 1], [1, .35, .10], [1, .62, .16]]; let cuts = [];
function film() {
  const b = C.pos / BAR; let k = C.cut; while (k + 1 < cuts.length && cuts[k + 1][0] <= b + .004) k++;
  if (k !== C.cut) { C.cut = k; const [at, [x, y, z, ry], pose, a, , fov, f] = cuts[k]; player.ride.pos.set(x, y || groundY(x, z), z); player.ride.ry = ry; player.pose = pose; shot(...a, fov, true); view.fov = fov; if (f && !G.skip) f(); C.lit = at % 1 ? .10 : .30; mood.tc.set(...LOOKS[b < 1 || b >= 13 ? 0 : b < 5 ? 0 : b < 9 ? 1 : 2]); mood.ta = .42; ui.classList.toggle("carded", b < 2.99 && b >= 0 || b >= 13); }
  const q = cuts[k], next = cuts[k + 1] ? cuts[k + 1][0] : BARS + 1, u = clamp((b - q[0]) / (next - q[0]), 0, 1), v = view.shot; if (v) { v.p.lerpVectors(A.set(q[3][0], q[3][1], q[3][2]), B.set(q[4][0], q[4][1], q[4][2]), u); v.t.lerpVectors(A.set(q[3][3], q[3][4], q[3][5]), B.set(q[4][3], q[4][4], q[4][5]), u); v.fov = q[5] - (G.calm ? 0 : C.kick * 1.6); }
  C.lit *= Math.exp(-G.dt * 8); flash.style.opacity = G.calm ? 0 : C.lit.toFixed(3); if (!G.calm) grain.style.transform = `translate(${Math.floor(Math.random() * 70)}px,${Math.floor(Math.random() * 70)}px)`; card.classList.toggle("on", ui.classList.contains("carded") && b > .12); if (b > BARS + .12 && sp.length) { cap.textContent = ""; sp = []; }
}
// the crew: everybody bounces on the same beat, the rest of the block does what it wants
const bounce = (i) => (p, g) => { const b = C.pos * 4.8 + (i % 2) * PI, s = S(b), h = S(b * .5), hot = C.cut >= 0 && (C.pos / BAR < 5 || C.pos / BAR >= 12.5), k = hot ? 1 : .55; g[0] = h * .075 * k; g[1] = -.07 + Math.abs(s) * .05; g[4] = h * .15 * k; g[5] = h * .30 * k; g[6] = 0; g[7] = .02 + (1 - Math.abs(s)) * .17; g[25] = g[26] = .4; if (!hot) { g[9] = -.06; g[10] = 1.17; g[11] = .21; g[12] = .06; g[13] = 1.12; g[14] = .23; g[23] = g[24] = .9; return; } /* arms crossed, nodding */ g[9] = .27 + h * .12; g[10] = (i % 3 === 1 ? 1.75 : 1.24) + s * .16; g[11] = .27; g[12] = -.27 + h * .12; g[13] = (i % 3 === 2 ? 1.75 : 1.24) - s * .16; g[14] = .27; g[23] = g[24] = 1.1; };
export async function playClip() {
  prime(); const id = ++C.id, me = player.pos.clone(), keep = view.keep, was = { a: mood.ta, c: mood.tc.clone() }, crew = [["dj", -24.7, 5.25, 1.45], ["kid2", -26.5, 5.75, 1.5], ["kid1", -27.3, 7.75, 1.6], ["kid3", -27.1, 4.75, 1.4]].map(([k, x, z, ry]) => ({ n: cast[k], x, z, ry })).filter(q => q.n && !q.n.off && (q.n.st === "home" || q.n === cast.dj)), old = npcs.map(n => [n, n.pa, n.party]);
  for (const q of crew) Object.assign(q, { p: q.n.pos.clone(), r: q.n.o.rotation.y, h: q.n.hold, f: q.n.fixed, o: q.n.p.over, a: q.n.p.anim }); const j = cast.jamie, jo = j.mode !== "gone" && j.mode !== "scene" && j.st === "home" && j.o.visible ? { m: j.mode, p: j.pos.clone(), r: j.o.rotation.y, o: j.p.over, b: j.board.visible } : null; eddie = cast.shellman && !cast.shellman.off && cast.shellman.o.visible ? cast.shellman : null; jam = null;
  mood.tf = 1; await wait(.45);
  try {
    beat(false); openUi(); party("dance", END + 3); crew.forEach((q, i) => { const n = q.n; n.party = 0; n.hold = n.fixed = true; n.o.position.set(q.x, groundY(q.x, q.z), q.z); n.o.rotation.y = q.ry; n.p.anim = "scroll"; /* eyes front */ n.p.over = bounce(i); });
    if (jo && !G.skip) { jam = j; j.mode = "scene"; j.hold = true; j.party = 0; j.board.visible = j.cig.visible = j.squeegee.visible = false; j.o.position.set(-20.6, groundY(-20.6, -6.5), -6.5); j.o.rotation.y = .75; j.p.anim = "sell"; }
    player.ride = { pos: me.clone(), ry: PI / 2 }; view.keep = true; Object.assign(C, { on: true, pos: 0, n: 0, dark: true, kick: 0, step: -1, cut: -1, sing: false, lit: 0 }); cuts = CUTS(); film(); await wait((PI - (G.T * 4.8) % PI) / 4.8); mood.tf = 0; sing(id);
    await until(() => { if (G.skip) return true; clock(); film(); if (C.pos > END - .5) mood.tf = 1; return C.pos >= END && (!C.sing || C.pos > END + 3); }, 1e9);
  } finally {
    C.on = false; C.id++; silence(); closeUi(); vis(eddie, true); eddie = null; mood.ta = was.a; mood.tc.copy(was.c); view.keep = keep;
    for (const [n, pa, till] of old) if (n.party) { n.pa = pa; n.party = till || .001; } for (const q of crew) { const n = q.n; n.o.position.copy(q.p); n.o.rotation.y = q.r; n.hold = q.h; n.fixed = q.f; n.p.over = q.o; n.p.anim = q.a; const o = old.find(e => e[0] === n); n.pa = o[1]; n.party = o[2]; }
    if (jam) { j.p.over = jo.o; j.board.visible = jo.b; j.o.position.copy(jo.p); j.o.rotation.set(0, jo.r, 0); j.hold = false; jamieRest(60); jam = null; }
    player.ride = null; player.pose = null; player.pos.copy(me); face(-30, 8.0); if (G.T < (P.disco || 0)) beat(true); shot(-21.9, 2.2, 5.0, -29.2, 1.9, 7.7, 48, true); mood.tf = 0; await wait(.35);
  }
  if (!G.skip) { sfx("crowd"); await say(DJ, C.seen++ ? "Same video. Same 21 notes on the horn. That's how you know it's real." : "That horn plays 21 notes. I looked for one more. There isn't one.", true); }
}
C.seen = 0; export const clipQa = { C, SONG, HORN, CUTS, BAR, S16, LAST, END, strike };
