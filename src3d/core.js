// Screen, talk box, timers, money and small helpers the whole game leans on.
import * as THREE from "three";
import { sfx, quiet } from "./audio.js";
export const $ = (id) => document.getElementById(id);
export const G = { T: 0, dt: 0, busy: null, sats: 100000, bananas: 100, shitcoins: 3, visited: {}, rigs: [], luck: 0, keyNav: false, crown: false, laser: false, calm: matchMedia("(prefers-reduced-motion: reduce)").matches };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, pick = (a) => a[Math.floor(Math.random() * a.length)], rand = (a, b) => a + Math.random() * (b - a);
export const angDiff = (a, b) => { let d = (b - a) % 6.28318530718; if (d > Math.PI) d -= 6.28318530718; if (d < -Math.PI) d += 6.28318530718; return d; };
export const ease = (t) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
// ---------- waiting on game time ----------
const waits = [], tweens = [];
export const wait = (s) => new Promise(r => waits.push({ at: G.T + s, r }));
export const until = (f, max = 30) => new Promise(r => waits.push({ at: G.T + max, r, f }));
export const tween = (s, fn, e = ease) => new Promise(r => { tweens.push({ t: 0, s, fn, e, r }); });
export function stepTime(dt) {
  G.T += dt; G.dt = dt;
  for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; const k = Math.min(1, w.t / w.s); w.fn(w.e(k), k); if (k >= 1) { tweens.splice(i, 1); w.r(); } }
  for (let i = waits.length - 1; i >= 0; i--) { const w = waits[i]; if (G.T >= w.at || (w.f && w.f())) { waits.splice(i, 1); w.r(); } }
}
// ---------- money and score ----------
const chips = { sats: $("hud-sats"), bananas: $("hud-bananas"), spots: $("hud-spots"), coins: $("hud-coins") }; G.coins = 0; G.total = 21;
export function hud(pop) {
  chips.sats.textContent = `₿ ${Math.floor(G.sats).toLocaleString()} sats`; chips.bananas.textContent = `🍌 ${G.bananas}`; chips.spots.textContent = `📍 ${Object.keys(G.visited).length}/${G.total}`; chips.coins.textContent = `🪙 ${G.coins}/21`;
  if (pop && chips[pop]) { chips[pop].classList.add("pop"); setTimeout(() => chips[pop].classList.remove("pop"), 220); }
}
export function pay(n) { G.sats = Math.max(0, G.sats - n); hud("sats"); sfx("buy"); } export function earn(n) { G.sats += n; hud("sats"); sfx("coin"); }
let toastT = 0; const words = (t) => t.split(" ").length; export function toast(text, big = false, s = 3.2) { if (G.skip) return; if (words(text) > 3) s = Math.max(s, 1.3 + words(text) * .34); /* never gone before you could read it */ const t = $("toast"); t.textContent = text; t.classList.toggle("big", big); t.classList.add("show"); toastT = G.T + s; }
export const clearToast = () => { toastT = 0; $("toast").classList.remove("show"); };
export function stepToast() { if (toastT && G.T > toastT) { $("toast").classList.remove("show"); toastT = 0; } }
// ---------- the talk box: stays up until you tap ----------
const talk = $("talk"), who = $("talk-who"), txt = $("talk-text"), next = $("talk-next"), list = $("talk-choices"), back = $("talk-back"); let cur = null, typing = null; export const talkState = { open: false };
// Everything said in this scene is kept, so Back can show it again. Only the words go back. The scene waits right where it is.
const log = []; let seen = 0; export const clearLog = () => { log.length = seen = 0; }; const live = () => seen >= log.length - 1;
function look(i) { seen = i; const q = log[i]; typing = null; talk.classList.toggle("old", !live()); back.hidden = i < 1; who.textContent = q.w || ""; txt.textContent = q.t; next.textContent = live() ? talkState.label || "Next" : "Next"; }
export function backTalk() { if (!talkState.open || seen < 1) return; sfx("pop"); look(seen - 1); }
export const toLive = () => { if (talkState.open && !live()) look(log.length - 1); };
back.addEventListener("click", backTalk);
function openTalk(w, t) { log.push({ w, t }); if (log.length > 80) log.shift(); seen = log.length - 1; talk.classList.remove("old"); back.hidden = seen < 1; who.textContent = w || ""; talk.classList.add("show"); document.body.classList.add("talking"); talkState.open = true; talkState.who = w; $("status").textContent = (w ? w + ": " : "") + t; typing = { t, i: G.calm ? t.length : 0 }; txt.textContent = G.calm ? t : "\u00a0"; }
export function stepTalk(dt) { if (!typing) return; typing.i += dt * 85; const n = Math.floor(typing.i); if (n >= typing.t.length) { txt.textContent = typing.t; typing = null; } else { txt.textContent = typing.t.slice(0, n); const s = document.createElement("span"); s.style.opacity = 0; s.textContent = typing.t.slice(n); txt.appendChild(s); } }
export function reword(t) { const q = log[log.length - 1]; if (!talkState.open || q.t === t) return; q.t = t; if (live()) { typing = null; txt.textContent = t; } } // the last line, when what it says stopped being true while you were reading it
export function closeTalk() { seen = log.length - 1; talk.classList.remove("show"); document.body.classList.remove("talking"); talkState.open = false; talkState.who = null; typing = null; }
export function say(w, t, last = false) { if (G.skip) return wait(0); return new Promise(r => { list.classList.remove("show"); list.textContent = ""; next.style.display = "block"; next.textContent = talkState.label = last ? "Done" : "Next"; talk.classList.remove("asking"); openTalk(w, t); cur = { r }; if (G.keyNav) next.focus({ preventScroll: true }); }); }
const exitOf = (opts, t) => { const i = opts.findIndex(o => o[2]), n = G.skip ? (G.skip.seen[t] = (G.skip.seen[t] || 0) + 1) : 1; return n > 3 ? Math.floor(Math.random() * opts.length) : i >= 0 ? i : opts.length - 1; };
export function ask(w, t, opts) { if (G.skip) return wait(0).then(() => opts[exitOf(opts, t)][1]); return new Promise(r => { next.style.display = "none"; list.textContent = ""; list.classList.toggle("three", opts.length === 3 && opts.every(o => o[0].length < 9)); talk.classList.add("asking"); openTalk(w, t); cur = null; opts.forEach(([label, val, no], i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (no) b.className = "no"; b.addEventListener("click", () => { if (talkState.lock) return; talkState.pick = null; sfx("pop"); closeTalk(); r(val); }); list.appendChild(b); if (!i && G.keyNav) setTimeout(() => b.focus({ preventScroll: true }), 30); }); list.classList.toggle("many", opts.length > 4); list.classList.add("show"); talkState.pick = (i) => { if (!live()) return toLive(); const b = list.children[i]; if (b) b.click(); }; talkState.exit = () => { talkState.lock = false; talkState.pick = null; closeTalk(); r(opts[exitOf(opts, t)][1]); }; }); }
export function nextTalk() { if (!live()) { sfx("pop"); look(seen + 1); return; } if (typing) { txt.textContent = typing.t; typing = null; return; } if (!cur) return; const c = cur; cur = null; sfx("pop"); closeTalk(); c.r(); }
next.addEventListener("click", nextTalk);
// ---------- speech bubbles over heads, never in the way ----------
const bubs = []; export function bubble(obj, text, s = 0, h = 2.1) { if (G.skip) return; const old = bubs.find(b => b.obj === obj); if (old) { old.el.remove(); bubs.splice(bubs.indexOf(old), 1); } while (bubs.length > 2) bubs.shift().el.remove(); const el = document.createElement("div"); el.className = "bub"; el.textContent = text; $("stage").appendChild(el); bubs.push({ obj, el, h, till: G.T + (s || 2.6 + text.length * .055) }); }
let safeX = 0; const _v = new THREE.Vector3(), used = []; export function stepBubbles(cam, w, h, hide) { used.length = 0; if (bubs.length && !hide) safeX = Math.max(0, $("hud").offsetLeft - 10); /* the notch, when the phone lies on its side */ for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i]; if (G.T > b.till) { b.el.remove(); bubs.splice(i, 1); continue; } b.obj.getWorldPosition(_v); const d = _v.distanceTo(cam.position); _v.y += b.h; _v.project(cam); const on = !hide && _v.z < 1 && d < 24 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; let show = on; if (on) { const hw = b.el.offsetWidth / 2, bh = b.el.offsetHeight + 6, x = clamp((_v.x * .5 + .5) * w, hw + 6 + safeX, w - hw - 6 - safeX), y = clamp((-_v.y * .5 + .5) * h, 100, h); show = !used.some(q => Math.abs(q[0] - x) < q[2] + hw && y > q[1] - q[3] && y - bh < q[1]); /* the newest one talks, nobody talks over him */ if (show) used.push([x, y, hw, bh]); b.el.style.transform = `translate(${x - hw}px,${y - bh}px)`; } b.el.classList.toggle("on", show); } }
// ---------- hold and release, land it in the green ----------
export const meter = { on: false, held: false, t: 0, r: null, mode: "" };
export function holdMeter(label, button) { if (G.skip) return wait(0).then(() => 5); $("meter-label").textContent = label; $("meter").classList.add("show"); $("meter-fill").style.width = "0"; meter.on = true; meter.held = false; meter.t = 0; meter.btn = button; meter.mode = "power"; $("meter-green").style.display = "block"; return new Promise(r => { meter.r = r; }); }
export function holdLong(label, button, secs, tick) { if (G.skip) return wait(0).then(() => false); $("meter-label").textContent = label; $("meter").classList.add("show"); $("meter-fill").style.width = "0"; meter.on = true; meter.held = false; meter.t = 0; meter.btn = button; meter.mode = "long"; meter.secs = secs; meter.tick = tick; $("meter-green").style.display = "none"; return new Promise(r => { meter.r = r; }); }
export const power = () => { const p = (meter.t / 1.25) % 2; return 100 * (p > 1 ? 2 - p : p); };
export function stepMeter(dt) { if (!meter.on || !meter.held) return; meter.t += dt; if (meter.mode === "power") $("meter-fill").style.width = power() + "%"; else { $("meter-fill").style.width = Math.min(100, meter.t / meter.secs * 100) + "%"; if (meter.tick) meter.tick(meter.t); if (meter.t >= meter.secs) endMeter(true); } }
export function pressMeter() { if (meter.on) { meter.held = true; sfx("tick"); } } export function releaseMeter() { if (meter.on && meter.held) endMeter(meter.mode === "power" ? power() : false); }
function endMeter(v) { meter.on = meter.held = false; $("meter").classList.remove("show"); const r = meter.r; meter.r = null; if (r) r(v); }
export const inGreen = (p) => p >= 62 && p <= 82;
// ---------- the way out of anything ----------
// The X does not break a scene in half. It covers the screen, answers everything with "no thanks", and runs the clock fast until the scene has put
// everything back by itself. So nothing is ever left standing around, and it costs nothing.
const outs = new Set(); export const way = (f) => { outs.add(f); if (G.skip) wait(0).then(() => { if (outs.delete(f)) f(); }); return () => outs.delete(f); }; // games that wait for a tap say here how to leave them
export function unstick() { toLive(); if (talkState.open) { if (talkState.pick) talkState.exit(); else { typing = null; nextTalk(); } } if (meter.on) endMeter(meter.mode === "power" ? 5 : false); for (const f of [...outs]) { outs.delete(f); f(); } }
export function clearBubbles() { for (const b of bubs.splice(0)) b.el.remove(); }
export function startSkip() { G.skip = { sats: G.sats, bananas: G.bananas, shit: G.shitcoins, seen: {} }; quiet(true); unstick(); clearToast(); }
export function endSkip() { const k = G.skip; G.skip = null; if (k) { G.sats = k.sats; G.bananas = k.bananas; G.shitcoins = k.shit; hud(); } outs.clear(); talk.classList.remove("asking"); clearBubbles(); clearToast(); quiet(false); }
