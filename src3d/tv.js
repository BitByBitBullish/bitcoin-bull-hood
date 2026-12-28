// The TVs. First a list drawn right here: nothing is asked from YouTube until somebody picks a video, and closing the TV is always a no.
// The first pick loads only that one player. "Other videos" after that shows real players side by side, because a tap that lands inside YouTube
// is the only one every phone and computer lets start with sound right away. Close the TV and all of it is gone, the next visit starts at the list.
const $ = (id) => document.getElementById(id), YT = "https://www.youtube-nocookie.com";
const SONGS = [["DMX", "ThlhSnRk21E"], ["Mary J. Blige", "znlFu_lemsU"], ["The LOX", "fLwyvNjYUdY"]];
let tiles = [], timer = null, LIST = [], slow = 0;
const send = (t, m) => { try { t.f.contentWindow.postMessage(JSON.stringify({ id: t.i, channel: "widget", ...m }), YT); } catch (e) { /* not loaded yet */ } };
const cmd = (t, func, args = []) => send(t, { event: "command", func, args });
const hint = (s) => { $("tv-hint").textContent = s; };
let PICK = "";
function show(t) { $("tv").classList.toggle("playing", !!t); tiles.forEach(q => q.o.classList.toggle("on", q === t)); hint(PICK); $("tv").scrollTop = 0; }
export function back() { if (tiles.length === 1 && LIST.length > 1) { load(-1); return; } const t = tiles.find(q => q.o.classList.contains("on")); if (t) { t.want = false; t.stopping = true; cmd(t, "stopVideo"); } show(null); }
addEventListener("message", (e) => {
  if (e.origin !== YT || !tiles.length) return; const t = tiles.find(q => q.f.contentWindow === e.source); if (!t) return; let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; }
  if (!t.ready) { t.ready = true; send(t, { event: "command", func: "addEventListener", args: ["onStateChange"] }); if (t.want) cmd(t, "playVideo"); }
  const s = d.event === "onStateChange" ? d.info : d.info && d.info.playerState; if (typeof s !== "number" || s === t.st) return; t.st = s;
  if (s !== 1 && s !== 3) { if (t.stopping) t.stopping = false; if (s === 0 && tiles.length > 1 && t.o.classList.contains("on")) back(); return; }
  if (t.stopping) return; t.want = true; hint(PICK); if (!t.o.classList.contains("on")) { tiles.forEach(q => { if (q !== t && (q.st === 1 || q.st === 3)) { q.stopping = true; cmd(q, "stopVideo"); } }); show(t); }
});
const label = (t) => { $("tv-title").textContent = t; };
export function open(songs = SONGS, note = "Official videos, played by YouTube.") {
  LIST = songs; PICK = note; quit(); label("Pick one. It plays from YouTube."); $("tv-close").textContent = "No thanks"; const list = $("tv-list");
  songs.forEach(([name], i) => { const b = document.createElement("button"), n = document.createElement("b"), k = document.createElement("i"), w = document.createElement("span"); b.type = "button"; b.className = "tv-pick c" + (i % 6); k.textContent = "▶"; n.textContent = name; w.textContent = "Play from YouTube"; b.append(k, n, w); b.addEventListener("click", () => load(i)); list.append(b); });
  show(null); hint("Nothing has loaded from YouTube yet. If you pick a video, YouTube's own rules apply to it."); $("tv").classList.add("show");
}
// k is the one that was picked, or -1 for all of them side by side
function load(k) {
  quit(); label("Tap a picture. It starts right away."); $("tv-close").textContent = "Back to the hood"; const list = $("tv-list");
  tiles = LIST.map((q, i) => [q, i]).filter(([, i]) => k < 0 || i === k).map(([[name, id], i]) => {
    const o = document.createElement("div"), f = document.createElement("iframe"), b = document.createElement("div"); o.className = "tv-tile"; f.title = `${name}, video on YouTube`; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin"; if (k < 0 && i > 2) f.loading = "lazy"; b.className = "tv-name"; b.dataset.song = id; b.textContent = name; b.addEventListener("click", () => { o.classList.remove("poke"); void o.offsetWidth; o.classList.add("poke"); });
    f.src = `${YT}/embed/${id}?enablejsapi=1&rel=0&playsinline=1${k < 0 ? "" : "&autoplay=1"}&origin=${encodeURIComponent(location.origin)}`; o.append(b, f); list.append(o); return { o, f, b, i: i + 1, st: null, ready: false, want: k >= 0, stopping: false };
  });
  show(k < 0 ? null : tiles[0]); if (k >= 0) { const t = tiles[0]; slow = setTimeout(() => { if (tiles[0] === t && t.st !== 1 && t.st !== 3) hint("Tap the picture to start it."); }, 2600); }
  let n = 0; timer = setInterval(() => { if (++n > 60 && n % 6) return; tiles.forEach(t => { if (!t.ready) send(t, { event: "listening" }); }); }, 250);
}
function quit() { clearInterval(timer); clearTimeout(slow); tiles = []; $("tv-list").textContent = ""; }
export function close() { quit(); $("tv").classList.remove("show", "playing"); }
export const playing = () => $("tv").classList.contains("playing");
export const first = () => tiles.length === 1; // still on the first pick, nothing else has loaded
