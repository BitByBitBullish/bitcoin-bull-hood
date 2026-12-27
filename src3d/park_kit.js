// Small shared helpers for the trip to the park: a way out of everything, a walk cycle, and time that is real time.
import * as THREE from "three";
import { G, $, say, ask, wait, tween, talkState, nextTalk, toLive, meter, pressMeter, releaseMeter } from "./core.js";
import { player, bull } from "./play.js";
import { sfx } from "./audio.js";
export class Leave extends Error {}
export const X = { out: false, wake: null, gait: 0, ph: 0, pull: 0, floor: () => 0 };
export const chk = (v) => { if (X.out) throw new Leave("leave"); return v; };
export const tell = async (...a) => { chk(); await say(...a); chk(); }, choose = async (...a) => { chk(); return chk(await ask(...a)); }, nap = async (s) => { chk(); await wait(s); chk(); }, glide = async (...a) => { chk(); await tween(...a); chk(); };
export async function frames(secs, fn) { chk(); let last = G.T; const t0 = G.T, end = G.T + secs; while (G.T < end) { const dt = Math.min(.25, G.T - last); last = G.T; if (fn(dt, Math.min(1, (G.T - t0) / secs)) === true) break; await wait(.001); chk(); } }
export const ui = () => $("ui-park"), tall = () => innerHeight > innerWidth;
export function el(tag, cls, text, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === "button") e.type = "button"; (parent || ui()).appendChild(e); return e; }
let nt = null; export function note(text, s = 4.2) { if (nt) nt.remove(); if (!text) { nt = null; return; } const e = nt = el("div", "pk-note", text); wait(s).then(() => { if (nt === e) nt = null; e.remove(); }); }
let btn = null;
export function wayOut(text) {
  X.out = false; X.wake = null; note(null); if (btn) { btn.remove(); btn = null; removeEventListener("keydown", esc, true); } document.body.classList.toggle("pkout", !!text); if (!text) return; btn = el("button", "pk-out", text); btn.addEventListener("click", () => { sfx("pop"); leaveNow(); }); addEventListener("keydown", esc, true);
}
const esc = (e) => { if (e.key === "Escape") { e.preventDefault(); leaveNow(); } };
export function leaveNow() { if (X.out) return; X.out = true; if (btn) btn.style.display = "none"; toLive(); if (talkState.open) { if (talkState.pick) { const l = document.querySelectorAll("#talk-choices button"); talkState.lock = false; if (l.length) l[l.length - 1].click(); } else { nextTalk(); nextTalk(); } } if (meter.on) { pressMeter(); releaseMeter(); } if (X.wake) { const w = X.wake; X.wake = null; w(); } }
// the bull on foot in places where the street's own walking map does not reach
export async function stroll(x, z, sp = 3.2, stop = .05) { const r = player.ride; X.gait = sp; await frames(20, (dt) => { const dx = x - r.pos.x, dz = z - r.pos.z, d = Math.hypot(dx, dz); if (d < stop) return true; const s = Math.min(d, sp * dt); r.pos.x += dx / d * s; r.pos.z += dz / d * s; r.pos.y = X.floor(r.pos.x, r.pos.z); const a = Math.atan2(dx, dz); r.ry += Math.atan2(Math.sin(a - r.ry), Math.cos(a - r.ry)) * Math.min(1, dt * 9); }); X.gait = 0; }
export function turnTo(x, z, secs = .3) { const r = player.ride, a = Math.atan2(x - r.pos.x, z - r.pos.z), a0 = r.ry, d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); return tween(secs, k => { r.ry = a0 + d * k; }); }
export function stepGait(dt) { // legs and arms while something else moves his feet
  if (!X.gait && !X.pull) return; const k = Math.min(1, (X.gait || 0) / 5); X.ph += dt * (3 + (X.gait || 0) * 1.42); const s = Math.sin(X.ph), b = bull; b.legs[1].rotation.x = s * (.38 + .36 * k); b.legs[0].rotation.x = -s * (.38 + .36 * k); b.body.position.y = Math.abs(Math.cos(X.ph)) * .07 * (.4 + k);
  if (X.pull) { b.body.rotation.x = .30 + s * .02; b.torso.rotation.y = s * .07; b.head.rotation.set(-.24 + Math.abs(s) * .05, 0, s * .05); b.arms.forEach((a, i) => a.rotation.set(.34, 0, i ? .22 : -.22)); b.fore.forEach(f => { f.rotation.x = -.62; }); } else { b.arms[0].rotation.x = -s * .5; b.arms[1].rotation.x = s * .5; b.fore.forEach(f => { f.rotation.x = -.45; }); b.torso.rotation.y = s * .08; }
  const h = Math.floor(X.ph / Math.PI); if (h !== X.h) { X.h = h; sfx("hoof"); if (X.step) X.step(); }
}
