// Every real Bitcoin number in the hood comes from here: blocks, price, difficulty, hashrate and fees, all from mempool.space. It only listens and sends nothing about you.
const WS = "wss://mempool.space/api/v1/ws", REST = "https://mempool.space/api/v1/blocks"; let ws = null, back = 4000, timer = 0, ping = 0, started = false, hidden = false, said = 0;
// ---------- the signal ----------
// The browser itself can say that there's no connection. Then nothing is live. A lift or a tunnel gets GRACE seconds, after that every number goes quiet at once
// and "right now" only comes back with a number that was really read after that. A browser can be wrong about it, so a real answer always beats what it says.
const GRACE = 8, RIGHTNOW = { usd: 1, fee: 1 }; let off = 0, from = 0, heard = 0, read0 = 0, gone = false, away = false, hid = 0; // off: no connection since. from: only what's read after this counts. away: a block may have been found while nobody listened
const dark = () => off > 0 && Date.now() - Math.max(off, heard) >= GRACE * 1000;
function hear() { const n = Date.now(); if (dark()) { from = n; news = null; chain.until = 0; if (!plan) comeback(); } heard = n; if (off && navigator.onLine !== false) off = 0; }
// Every reading ages by itself. Too old means null, the same as never known, so nothing in the hood can show an old number as a new one.
// When the feed comes back, the next good reading makes it live again. Seconds each one stays good:
const GOOD = { usd: 180, was: 9000, diff: 1500, hash: 9000, difficulty: 9000, fee: 660 }, HEARD = 240, NEWS = 150, kept = {};
const good = (k, cut) => !!kept[k] && Date.now() - kept[k].at < GOOD[k] * 1000 && !(RIGHTNOW[k] && (cut || kept[k].at < from)), live = (k) => (!dark() && good(k) ? kept[k].v : null), now = {};
for (const k of Object.keys(GOOD)) Object.defineProperty(now, k, { enumerable: true, get: () => live(k), set: (v) => { kept[k] = v === null || v === undefined ? null : { v, at: Date.now() }; } });
Object.defineProperty(now, "day", { enumerable: true, get: () => { const a = live("usd"), b = live("was"); return a && b ? (a / b - 1) * 100 : null; } });
// Blocks are different: a long wait for the next one is normal. So the newest block stays good while mempool.space still answers, and goes quiet
// (tip is null) when nobody has answered for a few minutes. chain.last is the last one we ever heard of, for things that say so.
// chain.hot is the last one we heard the moment it was found. One that was found while the phone was away never gets a party.
let last = null, news = null, newsAt = 0;
export const chain = { recent: [], now, hot: 0, until: 0, get gone() { return dark(); }, get fresh() { return !dark() && read0 >= from && Date.now() - said < HEARD * 1000; }, get last() { return last; }, get tip() { return this.fresh ? last : null; }, set tip(q) { last = q; if (q) { said = read0 = Date.now(); chain.hot = q.h; } }, get news() { return news && !dark() && Date.now() - newsAt < NEWS * 1000 ? news : null; }, set news(q) { news = q; newsAt = Date.now(); } };
const num = (v) => (typeof v === "number" && isFinite(v) ? v : 0);
function read(b) { if (!b || !Number.isSafeInteger(b.height) || b.height < 900000) return null; const x = b.extras || {}, p = x.pool && typeof x.pool.name === "string" ? x.pool.name.replace(/[^\w .&'-]/g, "").trim().slice(0, 28) : ""; return { id: typeof b.id === "string" && /^0{8}[0-9a-f]{56}$/.test(b.id) ? b.id : "", h: b.height, at: Math.min(Date.now(), num(b.timestamp) * 1000 || Date.now()), tx: num(b.tx_count), fees: num(x.totalFees), pool: p && p !== "Unknown" ? p : "", size: num(b.size) }; }
const keep = (q) => { if (!q || !q.id) return; const r = chain.recent.filter(x => x.h !== q.h); r.push(q); chain.recent = r.sort((a, c) => c.h - a.h).slice(0, 4); };
export function take(b, live) { const q = read(b); if (!q) return; keep(q); said = read0 = Date.now(); if (last && q.h <= last.h) return; const old = last; if (live === true) q.at = Date.now(); last = q; if (live && old) { chain.hot = q.h; chain.news = q; } }
function list(a) { if (Array.isArray(a)) { let top = null; for (const b of a) { keep(read(b)); if (b && (!top || b.height > top.height)) top = b; } take(top, false); if (top) away = false; } }
function again() { clearTimeout(timer); if (hidden || plan) return; timer = setTimeout(open, back); back = Math.min(off ? 15000 : 90000, back * 1.8); }
let born = 0, spoke = 0; const poke = () => { try { ws.send(JSON.stringify({ action: "ping" })); } catch (e) { /* the close handler deals with it */ } };
function open() {
  close(); clearTimeout(timer); born = Date.now(); try { ws = new WebSocket(WS); } catch (e) { rest(); return again(); } const me = ws; setTimeout(() => { if (ws === me && me.readyState === 0) { close(); rest(); again(); } }, 12000); // stuck at the door: let it go and knock again
  me.onopen = () => { me.send(JSON.stringify({ action: "want", data: ["blocks"] })); clearInterval(ping); ping = setInterval(() => { if (Date.now() - said > 95000) rest(); if (Date.now() - Math.max(born, spoke) > 100000) return open(); /* an iPhone can keep a dead socket open for hours */ poke(); }, 45000); };
  me.onmessage = (e) => { if (typeof e.data !== "string" || e.data.length > 4e6) return; let d; try { d = JSON.parse(e.data); } catch (q) { return; } if (!d || typeof d !== "object") return; const late = off || away; hear(); back = 4000; said = spoke = Date.now(); list(d.blocks); if (d.block) take(d.block, !late); };
  me.onclose = () => { if (ws === me) { ws = null; clearInterval(ping); rest(); again(); } }; me.onerror = () => {};
}
function close() { clearInterval(ping); if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) { /* gone already */ } ws = null; } }
// One question at a time for each address, and none of them can hang forever. Never from the browser's own cache: an old copy is not a real answer. Gives undefined when a comeback threw the question away.
let busy = {}; async function ask(key, url) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), plan && tries < 4 ? 4500 : 25000); busy[key] = c; let d = null; try { const r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: c.signal }); if (r.ok) d = await r.json(); } catch (e) { d = null; }
  clearTimeout(t); if (busy[key] !== c) return undefined; delete busy[key]; if (d) hear(); return d;
}
let asked = 0; async function rest(soon) { if (hidden || busy.blocks || (!soon && Date.now() - asked < 55000)) return; asked = Date.now(); const late = off || away, a = await ask("blocks", REST), was = last; if (!Array.isArray(a)) return; /* the numbers go quiet by themselves when they get old */ let top = null; for (const b of a) { keep(read(b)); if (b && (!top || b.height > top.height)) top = b; } take(top, was && !late && !away && top && top.height > was.h && Date.now() / 1000 - top.timestamp < NEWS ? "read" : false); if (top) away = false; }
// ---------- price, difficulty, hashrate, fees ----------
const API = "https://mempool.space/api/v1/", next = {}, bad = {};
async function get(path, every) { // after a miss it tries again soon, then less and less often, never faster than every 25 seconds
  const n = Date.now(); if (busy[path] || n < (next[path] || 0)) return null; next[path] = n + every * 1000; const d = await ask(path, API + path.replace("$DAY", Math.floor(n / 1000) - 86400)); if (d === undefined) return null;
  if (d) { if (bad[path]) for (const k in bad) if (bad[k]) next[k] = 0; bad[path] = 0; } else { bad[path] = (bad[path] || 0) + 1; next[path] = n + Math.min(every, 25 * 2 ** (bad[path] - 1)) * 1000; } return d;
}
const between = (v, a, b) => (typeof v === "number" && isFinite(v) && v >= a && v <= b ? v : null);
export async function numbers() {
  if (hidden) return; const p = await get("prices", 110); if (p) { const v = between(p.USD, 100, 1e9); if (v) now.usd = v; }
  const h = await get("historical-price?currency=USD&timestamp=$DAY", 3500); if (h && Array.isArray(h.prices) && h.prices[0]) { const v = between(h.prices[0].USD, 100, 1e9); if (v) now.was = v; }
  const d = await get("difficulty-adjustment", 580); if (d) { const c = between(d.difficultyChange, -80, 320), l = between(d.remainingBlocks, 0, 2016); if (c !== null && l !== null) now.diff = { change: c, left: Math.round(l), next: num(d.nextRetargetHeight), last: between(d.previousRetarget, -80, 320) }; }
  const m = await get("mining/hashrate/3d", 3500); if (m) { const v = between(m.currentHashrate, 1e18, 1e24); if (v) now.hash = v / 1e18; const q = between(m.currentDifficulty, 1e12, 1e18); if (q) now.difficulty = q; }
  const f = await get("fees/recommended", 290); if (f) { const v = between(f.fastestFee, .1, 5000); if (v) now.fee = v; }
}
// short true lines for tickers, blimps and boats. Only what is really known right now
export const usd = () => (chain.now.usd ? "$" + Math.round(chain.now.usd).toLocaleString("en-US") : null);
export const dollar = () => (chain.now.usd ? Math.round(1e8 / chain.now.usd) : null); // one real dollar, in sats, right now
export const pct = (v) => `${v < 0 ? "▼" : "▲"} ${Math.abs(v).toFixed(1)}%`;
export function facts() {
  const n = chain.now, out = []; if (n.usd) out.push({ k: "price", t: `BTC ${usd()}`, s: n.day === null ? "RIGHT NOW" : `${pct(n.day)} IN 24 HOURS`, up: n.day === null ? 1 : n.day >= 0 });
  if (chain.tip) out.push({ k: "block", t: `BLOCK ${chain.tip.h.toLocaleString("en-US")}`, s: chain.tip.pool ? `FOUND BY ${chain.tip.pool.toUpperCase().slice(0, 18)}` : `FOUND ${ago()} AGO`, up: 1 });
  if (n.hash) out.push({ k: "hash", t: `HASHRATE ${Math.round(n.hash).toLocaleString("en-US")} EH/S`, s: "MACHINES GUESSING ALL NIGHT", up: 1 });
  if (n.diff) out.push({ k: "diff", t: `DIFFICULTY ${pct(n.diff.change)}`, s: `EXPECTED IN ${n.diff.left.toLocaleString("en-US")} BLOCK${n.diff.left === 1 ? "" : "S"}`, up: n.diff.change >= 0 });
  if (n.fee) out.push({ k: "fee", t: `FEES ${n.fee} SAT/VB`, s: n.fee <= 3 ? "CHEAPER THAN THE BUS" : "TRAFFIC ON THE CHAIN", up: n.fee <= 3 }); return out;
}
// ---------- gone and back ----------
// Back means: ask right away, and because a phone says "online" before it really is, again after 2, 5 and 10 seconds, only for what's still missing.
// Still no answer at all? Every 12 seconds for a minute and then once a minute, till there is one. With the first answer the slow timers take over.
// One burst for each time it comes back, and never two within 6 seconds, also when the signal goes on and off all the time.
const KEY = { prices: "usd", "historical-price?currency=USD&timestamp=$DAY": "was", "difficulty-adjustment": "diff", "mining/hashrate/3d": "hash", "fees/recommended": "fee" }; let tries = 0, plan = 0, burst = 0, renew = false, beat = 0, poked = 0;
const missing = () => !ws || ws.readyState !== 1 || spoke < Math.max(born, from) || read0 < burst || Object.values(KEY).some(k => !good(k, dark()));
function lost(since) { if (!off) off = typeof since === "number" ? since : Date.now(); gone = away = true; halt(); }
const halt = () => { clearTimeout(plan); plan = 0; if (!ws && started) again(); };
function comeback() { if (hidden) return; if (navigator.onLine !== false) gone = false; clearTimeout(plan); back = 4000; tries = 0; plan = setTimeout(go, Math.max(0, burst + 6000 - Date.now())); }
function go() {
  if (hidden) return halt(); const n = Date.now(), k = tries++; if (k && !missing()) return halt();
  if (!k) { burst = n; const old = Object.values(busy); busy = {}; old.forEach(c => c.abort()); } if (!ws || renew || (n - born > 2500 && (ws.readyState !== 1 || spoke < Math.max(born, from)))) { renew = false; open(); }
  if (!chain.tip || (k && read0 < burst)) rest(true); const cut = dark(); for (const p in KEY) if (!good(KEY[p], cut)) next[p] = bad[p] = 0; numbers(); if (k < 3 || off) plan = setTimeout(go, [2000, 3000, 5000][k] || (k < 9 ? 12000 : 60000)); else halt();
}
function look() { // once a second. Events get lost on a phone, and its clock stops when the screen is locked, so it also looks by itself
  const n = Date.now(), nap = n - beat > 20000; beat = n; if (hidden) return; if (navigator.onLine === false) { if (!off) lost(); if (n - poked > 4000 && ws && ws.readyState === 1) { poked = n; poke(); } } else if (gone || nap) { away = renew = true; comeback(); }
}
export function startChain() {
  if (started) return; started = true; beat = Date.now(); if (navigator.onLine === false) lost(); rest(); open(); numbers(); setInterval(numbers, 30000); setInterval(look, 1000);
  addEventListener("offline", lost); addEventListener("online", () => { renew = true; comeback(); }); addEventListener("pageshow", (e) => { if (e.persisted) comeback(); });
  document.addEventListener("visibilitychange", () => { hidden = document.hidden; beat = Date.now(); if (hidden) { hid = beat; away = true; close(); clearTimeout(timer); clearTimeout(plan); plan = 0; } else { if (beat - hid > 30000) { news = null; chain.until = 0; } if (navigator.onLine === false) lost(hid); comeback(); } });
}
export const since = () => (last ? Math.max(0, (Date.now() - last.at) / 1000) : 0);
export const ago = () => { const s = Math.floor(since()), m = Math.floor(s / 60); return m < 1 ? `${s} SEC` : m < 60 ? `${m} MIN` : `${Math.floor(m / 60)} HR ${m % 60} MIN`; };
