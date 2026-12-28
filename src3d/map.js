// The map: tap a place, or any spot on the street, and he walks there. Painted from the same walls he bumps into, so it is always right.
import { $, G, toast, clamp } from "./core.js";
import { solids } from "./city.js";
import { SPOTS, EXTRAS, callTour } from "./story.js";
import { player, goTo, view } from "./play.js";
import { cast } from "./cast.js";
import { tame } from "./world.js";
import { F, fit } from "./kit.js";
import { sfx } from "./audio.js";
// the way down to the river is long and empty, so the paper squeezes it a little
const X0 = -50, K = .30, Z0 = 26, Q = .34, mx = (x) => (x < X0 ? X0 + (x - X0) * K : x), mz = (z) => (z > Z0 ? Z0 + (z - Z0) * Q : z), ux = (m) => (m < X0 ? X0 + (m - X0) / K : m), uz = (m) => (m > Z0 ? Z0 + (m - Z0) / Q : m);
const L = -74, R = 41, T = -20.5, B = 36.5; let s = 9, pins = [], you = null, jam = null, open = false, tick = 0;
const px = (x) => (mx(x) - L) * s, pz = (z) => (mz(z) - T) * s;
const NAME = { blanket: "Lou's blanket", rocket: "The moon rocket", drop: "Watch the ball drop", trench: "The Trenches", rip: "Dead coin memorial", xrp: "XRP, not dead", subwayW: "Subway, 21 St", subwayE: "Subway, west", heaters: "Mining heaters", boombox: "Block party", hydrant: "Open hydrant", timecab: "Jamie's time car", uber: "Jamie's Juber", robotaxi: "Robotaxi", radar: "The billboard", shell: "Shell game", river: "Fireworks on the pier", park: "Central Park", fight: "Fight night", fireescape: "Fire escape", trading: "Trading desk", exchange: "Stock Exchange", lift: "Price elevator", records: "Yonkers Records", sailor: "Sailor shop", riders: "The Reward Riders", proof: "Proof and Work" }, SKIP = ["down", "scalper"];
export const label = (e) => { const t = e.label || ""; return [[...t][0] || "📍", NAME[e.id] || e.name || t.slice(t.indexOf(" ") + 1).replace(/,.*$/, "")]; };
export const places = () => { const seen = new Set(); return [...SPOTS, ...EXTRAS].filter(e => e.at && !SKIP.includes(e.id) && !seen.has(e.id) && seen.add(e.id)); };
export const ICON = { rip: "🕯️", statue: "🐂", mining: "⚡", pizza: "🍕", uber: "🚙", exchange: "🔔", sailor: "⚓", records: "🎵", subwayE: "🚊", riders: "🛞", proof: "🐕", kicks: "👟" };
function paint(cv) {
  const W = cv.width, H = cv.height, c = cv.getContext("2d"), d = W / ((R - L) * s), k = s * d, X = (x) => (mx(x) - L) * k, Y = (z) => (mz(z) - T) * k, box = (x0, z0, x1, z1, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(X(x0), Y(z0), X(x1) - X(x0), Y(z1) - Y(z0), r * d); c.fill(); };
  c.fillStyle = "#1a2136"; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, X(-86), 0); g.addColorStop(0, "#12386a"); g.addColorStop(1, "#1a5a92"); c.fillStyle = g; c.fillRect(0, 0, X(-86), H); c.strokeStyle = "rgba(160,210,255,.22)"; c.lineWidth = 1.5 * d; for (let y = 14 * d; y < H; y += 22 * d) { c.beginPath(); for (let x = 0; x < X(-87); x += 4) c.lineTo(x, y + Math.sin(x / (9 * d) + y) * 3 * d); c.stroke(); }
  box(-86, 25, -50.3, 60, "#2f5a3a"); box(-86, 10.4, 41, 25, "#6a6c78"); box(-86, 25, -78, 60, "#6a6c78"); box(-78, 13.3, 41, 21.1, "#33363f"); box(-30, -14, 37, 10.6, "#7a7c88"); box(-26.6, -10.6, 31.5, 10.6, "#8a8a94", 8); c.fillStyle = "#24564a"; box(17.1, -3.6, 29.7, 8, "#2f6a58", 4); box(-112.5, 32.6, -86, 39.4, "#a8845a"); box(-112.5, 27, -98.5, 45, "#a8845a", 3);
  c.strokeStyle = "#e0b84a"; c.lineWidth = 2 * d; c.setLineDash([9 * d, 8 * d]); c.beginPath(); c.moveTo(X(-77), Y(17.7)); c.lineTo(X(41), Y(17.7)); c.stroke(); c.setLineDash([]);
  for (const q of solids) if (!q.off && q.r === undefined && (q.h || 0) > 6) { c.save(); c.translate(X(q.x), Y(Math.min(q.z, 30))); c.rotate(-(q.ry || 0)); c.fillStyle = "#c8895a"; const w = q.hx * 2 * k, h = q.hz * 2 * k; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = "#7a4a30"; c.lineWidth = 2 * d; c.strokeRect(-w / 2, -h / 2, w, h); c.restore(); }
  c.fillStyle = "rgba(255,255,255,.80)"; const word = (t, x, z, size, rot = 0, col) => { c.save(); c.translate(X(x), Y(z)); c.rotate(rot); if (col) c.fillStyle = col; fit(c, t, 0, 0, 400 * d, size * d, F.fat); c.restore(); }; word("SATOSHI AVE", -40, 15.4, 17, 0, "rgba(255,255,255,.55)"); word("HUDSON RIVER", -112, -2, 20, -Math.PI / 2, "rgba(210,235,255,.75)"); word("THE HILL", -68, 48, 15, 0, "rgba(220,255,220,.6)");
}
function build() {
  const pad = $("map-pad"), list = $("map-list"), box = $("map-box"), w = $("map-in").clientWidth - 24; s = Math.max(8.4, w / (R - L)); const wide = innerHeight < 480; if (wide) s = 7; pad.textContent = ""; list.textContent = ""; pins = []; const W = Math.round((R - L) * s), H = Math.round((B - T) * s); pad.style.width = W + "px"; pad.style.height = H + "px"; box.style.maxHeight = "none"; if (!wide) box.style.maxHeight = Math.max(190, Math.min(H, innerHeight * .54)) + "px"; const cv = document.createElement("canvas"), d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cv.style.width = W + "px"; cv.style.height = H + "px"; pad.appendChild(cv); paint(cv);
  const P = places().map(e => { const [i, n] = label(e); return { e, i: ICON[e.id] || i, n, x: px(e.at[0]), y: pz(e.at[1]) }; }); for (let k = 0; k < 60; k++) for (const a of P) { for (const b of P) if (a !== b) { const dx = a.x - b.x, dy = a.y - b.y, q = Math.hypot(dx, dy) || .01; if (q < 35) { const f = (35 - q) / 2 / q; a.x += (dx || .3) * f * .6; a.y += dy * f * .6; b.x -= (dx || .3) * f * .6; b.y -= dy * f * .6; } } a.x = clamp(a.x, 18, W - 18); a.y = clamp(a.y, 18, H - 18); }
  { const l = document.createElement("button"); l.type = "button"; l.className = "go"; l.textContent = "🚙 Take Jamie's tour"; l.addEventListener("click", (e) => { e.stopPropagation(); closeMap(); sfx("pop"); callTour(); }); list.appendChild(l); const h = document.createElement("a"); h.href = "https://oogabooga.land/"; h.rel = "noopener noreferrer"; h.referrerPolicy = "no-referrer"; h.className = "home"; h.textContent = "🏝️ Return to Ooga Booga Land"; h.addEventListener("click", (e) => e.stopPropagation()); list.appendChild(h); }
  const seen = (e) => e.name && !G.visited[e.name]; for (const p of P) { const go = (ev) => { ev.stopPropagation(); walk(p.e.at[0], p.e.at[1], p.n, p.e.face); }, b = document.createElement("button"); b.type = "button"; b.className = "pin" + (seen(p.e) ? " new" : ""); b.textContent = p.i; b.title = p.n; b.setAttribute("aria-label", "Walk to " + p.n); b.style.left = p.x + "px"; b.style.top = p.y + "px"; b.addEventListener("click", go); pad.appendChild(b); const l = document.createElement("button"); l.type = "button"; l.textContent = `${p.i} ${p.n}`; l.addEventListener("click", go); list.appendChild(l); pins.push(b); }
  const mark = (cls, t) => { const e = document.createElement("div"); e.className = "pin " + cls; e.textContent = t; pad.appendChild(e); return e; }; jam = mark("jam", "🚬"); you = mark("me", "🐂"); where(); box.scrollLeft = px(player.pos.x) - box.clientWidth / 2; box.scrollTop = pz(player.pos.z) - box.clientHeight / 2;
}
function where() { const p = player.pos, j = cast.jamie; you.style.left = px(p.x) + "px"; you.style.top = pz(p.z) + "px"; jam.style.display = j.o.visible && !j.off ? "flex" : "none"; jam.style.left = px(j.pos.x) + "px"; jam.style.top = pz(j.pos.z) + "px"; }
function walk(x, z, name, face) { closeMap(); sfx("pop"); const q = tame(x, z), far = Math.hypot(q.x - player.pos.x, q.z - player.pos.z); goTo(q.x, q.z, null, face || null); if (far > 16) player.hurry = 7.6; view.dragT = -9; if (name) toast(`Walking to ${name}.`, false, 2.2); }
export const mapOpen = () => open;
export function openMap() { if (open) return closeMap(); open = true; $("map").classList.add("show"); build(); clearInterval(tick); tick = setInterval(where, 250); }
export function closeMap() { open = false; clearInterval(tick); $("map").classList.remove("show"); }
export function buildMapUi() {
  $("map-x").addEventListener("click", closeMap); $("map").addEventListener("click", (e) => { if (e.target === $("map")) closeMap(); });
  $("map-pad").addEventListener("click", (e) => { const r = $("map-pad").getBoundingClientRect(); walk(ux((e.clientX - r.left) / s + L), uz((e.clientY - r.top) / s + T)); }); addEventListener("resize", () => { if (open) build(); });
}
