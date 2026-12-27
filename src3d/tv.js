// The record store TV. Three real YouTube players sit side by side. Tap a name or a picture and that one starts
// right away and fills the screen, with a button on top to go back and pick another. YouTube only loads while this is open.
const $ = (id) => document.getElementById(id), YT = "https://www.youtube-nocookie.com";
const SONGS = [["DMX", "ThlhSnRk21E"], ["Mary J. Blige", "znlFu_lemsU"], ["The LOX", "fLwyvNjYUdY"]];
let tiles = [], timer = null, hintT = null;
const send = (t, m) => { try { t.f.contentWindow.postMessage(JSON.stringify({ id: t.i, channel: "widget", ...m }), YT); } catch (e) { /* not loaded yet */ } };
const cmd = (t, func, args = []) => send(t, { event: "command", func, args });
const hint = (s) => { $("tv-hint").textContent = s; };
let PICK = "";
function show(t) { $("tv").classList.toggle("playing", !!t); tiles.forEach(q => q.o.classList.toggle("on", q === t)); hint(PICK); $("tv").scrollTop = 0; }
function start(t) { // the play message has to go out inside the tap itself, or an iPhone says no
  t.stopping = false; t.want = true; cmd(t, "playVideo"); show(t); clearTimeout(hintT); hintT = setTimeout(() => { if (t.st !== 1 && t.st !== 3 && t.o.classList.contains("on")) hint("Your phone wants one more tap. Hit the red play button."); }, 2600);
}
export function back() { const t = tiles.find(q => q.o.classList.contains("on")); clearTimeout(hintT); if (t) { t.want = false; t.stopping = true; cmd(t, "stopVideo"); } show(null); }
addEventListener("message", (e) => {
  if (e.origin !== YT || !tiles.length) return; const t = tiles.find(q => q.f.contentWindow === e.source); if (!t) return; let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; }
  if (!t.ready) { t.ready = true; send(t, { event: "command", func: "addEventListener", args: ["onStateChange"] }); if (t.want) cmd(t, "playVideo"); }
  const s = d.event === "onStateChange" ? d.info : d.info && d.info.playerState; if (typeof s !== "number" || s === t.st) return; t.st = s;
  if (s !== 1 && s !== 3) { if (t.stopping) t.stopping = false; if (s === 0 && t.o.classList.contains("on")) back(); return; }
  if (t.stopping) return; t.want = true; hint(PICK); if (!t.o.classList.contains("on")) { tiles.forEach(q => { if (q !== t && (q.st === 1 || q.st === 3)) { q.stopping = true; cmd(q, "stopVideo"); } }); show(t); }
});
export function open(songs = SONGS, note = "Official videos, played by YouTube.") {
  PICK = note; const list = $("tv-list"); list.textContent = ""; tiles = songs.map(([name, id], i) => {
    const o = document.createElement("div"), f = document.createElement("iframe"), b = document.createElement("button"); o.className = "tv-tile"; f.title = `${name}, video on YouTube`; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin"; b.type = "button"; b.className = "tv-name"; b.dataset.song = id; b.textContent = name; b.setAttribute("aria-label", `Play ${name}`);
    f.src = `${YT}/embed/${id}?enablejsapi=1&rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}`; o.append(f, b); list.append(o); const t = { o, f, b, i: i + 1, st: null, ready: false, want: false, stopping: false }; b.addEventListener("click", () => start(t)); return t;
  });
  show(null); $("tv").classList.add("show"); let n = 0; clearInterval(timer); timer = setInterval(() => { if (++n > 80 || tiles.every(t => t.ready)) { clearInterval(timer); return; } tiles.forEach(t => { if (!t.ready) send(t, { event: "listening" }); }); }, 250);
}
export function close() { clearInterval(timer); clearTimeout(hintT); $("tv").classList.remove("show", "playing"); tiles = []; $("tv-list").textContent = ""; }
export const playing = () => $("tv").classList.contains("playing");
