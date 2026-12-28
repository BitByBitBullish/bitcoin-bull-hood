// Every real Bitcoin number in the hood comes from here: blocks, price, difficulty, hashrate and fees, all from mempool.space. It only listens and sends nothing about you.
const WS = "wss://mempool.space/api/v1/ws", REST = "https://mempool.space/api/v1/blocks"; let ws = null, back = 4000, timer = 0, ping = 0, started = false, hidden = false, said = 0;
// Every reading ages by itself. Too old means null, the same as never known, so nothing in the hood can show an old number as a new one.
// When the feed comes back, the next good reading makes it live again. Seconds each one stays good:
const GOOD = { usd: 180, was: 9000, diff: 1500, hash: 9000, difficulty: 9000, fee: 660 }, HEARD = 240, NEWS = 150, kept = {};
const live = (k) => (kept[k] && Date.now() - kept[k].at < GOOD[k] * 1000 ? kept[k].v : null), now = {};
for (const k of Object.keys(GOOD)) Object.defineProperty(now, k, { enumerable: true, get: () => live(k), set: (v) => { kept[k] = v === null || v === undefined ? null : { v, at: Date.now() }; } });
Object.defineProperty(now, "day", { enumerable: true, get: () => { const a = live("usd"), b = live("was"); return a && b ? (a / b - 1) * 100 : null; } });
// Blocks are different: a long wait for the next one is normal. So the newest block stays good while mempool.space still answers, and goes quiet
// (tip is null) when nobody has answered for a few minutes. chain.last is the last one we ever heard of, for things that say so.
let last = null, news = null, newsAt = 0;
export const chain = { recent: [], now, get fresh() { return Date.now() - said < HEARD * 1000; }, get last() { return last; }, get tip() { return this.fresh ? last : null; }, set tip(q) { last = q; if (q) said = Date.now(); }, get news() { return news && Date.now() - newsAt < NEWS * 1000 ? news : null; }, set news(q) { news = q; newsAt = Date.now(); } };
const num = (v) => (typeof v === "number" && isFinite(v) ? v : 0);
function read(b) { if (!b || !Number.isSafeInteger(b.height) || b.height < 900000) return null; const x = b.extras || {}, p = x.pool && typeof x.pool.name === "string" ? x.pool.name.replace(/[^\w .&'-]/g, "").trim().slice(0, 28) : ""; return { id: typeof b.id === "string" && /^0{8}[0-9a-f]{56}$/.test(b.id) ? b.id : "", h: b.height, at: Math.min(Date.now(), num(b.timestamp) * 1000 || Date.now()), tx: num(b.tx_count), fees: num(x.totalFees), pool: p && p !== "Unknown" ? p : "", size: num(b.size) }; }
const keep = (q) => { if (!q || !q.id) return; const r = chain.recent.filter(x => x.h !== q.h); r.push(q); chain.recent = r.sort((a, c) => c.h - a.h).slice(0, 4); };
export function take(b, live) { const q = read(b); if (!q) return; keep(q); said = Date.now(); if (last && q.h <= last.h) return; const old = last; if (live === true) q.at = Date.now(); last = q; if (live && old) chain.news = q; }
function list(a) { if (Array.isArray(a)) { let top = null; for (const b of a) { keep(read(b)); if (b && (!top || b.height > top.height)) top = b; } take(top, false); } }
function again() { clearTimeout(timer); if (hidden) return; timer = setTimeout(open, back); back = Math.min(90000, back * 1.8); }
function open() {
  close(); try { ws = new WebSocket(WS); } catch (e) { rest(); return again(); } const me = ws;
  me.onopen = () => { me.send(JSON.stringify({ action: "want", data: ["blocks"] })); clearInterval(ping); ping = setInterval(() => { if (Date.now() - said > 95000) rest(); try { me.send(JSON.stringify({ action: "ping" })); } catch (e) { /* the close handler deals with it */ } }, 45000); };
  me.onmessage = (e) => { if (typeof e.data !== "string" || e.data.length > 4e6) return; let d; try { d = JSON.parse(e.data); } catch (q) { return; } if (!d || typeof d !== "object") return; back = 4000; said = Date.now(); list(d.blocks); if (d.block) take(d.block, true); };
  me.onclose = () => { if (ws === me) { ws = null; clearInterval(ping); rest(); again(); } }; me.onerror = () => {};
}
function close() { clearInterval(ping); if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) { /* gone already */ } ws = null; } }
let asked = 0; async function rest() { if (hidden || Date.now() - asked < 55000) return; asked = Date.now(); try { const r = await fetch(REST, { credentials: "omit", referrerPolicy: "no-referrer" }); if (!r.ok) return; const a = await r.json(), was = last; let top = null; for (const b of a) { keep(read(b)); if (!top || b.height > top.height) top = b; } take(top, was && top && top.height > was.h && Date.now() / 1000 - top.timestamp < NEWS ? "read" : false); } catch (e) { /* the numbers go quiet by themselves when they get old */ } }
// ---------- price, difficulty, hashrate, fees ----------
const API = "https://mempool.space/api/v1/", next = {}, bad = {}; let slow = 0;
async function get(path, every) { // after a miss it tries again soon, then less and less often, never faster than every 25 seconds
  const n = Date.now(); if (n < (next[path] || 0)) return null; next[path] = n + every * 1000; let d = null; try { const r = await fetch(API + path.replace("$DAY", Math.floor(n / 1000) - 86400), { credentials: "omit", referrerPolicy: "no-referrer" }); if (r.ok) d = await r.json(); } catch (e) { d = null; }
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
export function startChain() { if (started) return; started = true; rest(); open(); numbers(); slow = setInterval(numbers, 30000); void slow; document.addEventListener("visibilitychange", () => { hidden = document.hidden; if (hidden) { close(); clearTimeout(timer); } else { back = 4000; asked = 0; rest(); open(); numbers(); } }); }
export const since = () => (last ? Math.max(0, (Date.now() - last.at) / 1000) : 0);
export const ago = () => { const s = Math.floor(since()), m = Math.floor(s / 60); return m < 1 ? `${s} SEC` : m < 60 ? `${m} MIN` : `${Math.floor(m / 60)} HR ${m % 60} MIN`; };
