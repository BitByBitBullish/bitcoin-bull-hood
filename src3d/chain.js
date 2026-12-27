// The only thing this page asks anybody: "did somebody find a Bitcoin block?" It listens to mempool.space and sends nothing about you.
const WS = "wss://mempool.space/api/v1/ws", REST = "https://mempool.space/api/v1/blocks"; let ws = null, back = 4000, timer = 0, ping = 0, started = false, hidden = false, said = 0;
export const chain = { tip: null, news: null, ok: false };
const num = (v) => (typeof v === "number" && isFinite(v) ? v : 0);
function read(b) { if (!b || !Number.isSafeInteger(b.height) || b.height < 900000) return null; const x = b.extras || {}, p = x.pool && typeof x.pool.name === "string" ? x.pool.name.replace(/[^\w .&'-]/g, "").trim().slice(0, 28) : ""; return { h: b.height, at: Math.min(Date.now(), num(b.timestamp) * 1000 || Date.now()), tx: num(b.tx_count), fees: num(x.totalFees), pool: p && p !== "Unknown" ? p : "", size: num(b.size) }; }
export function take(b, live) { const q = read(b); if (!q) return; chain.ok = true; said = Date.now(); if (chain.tip && q.h <= chain.tip.h) return; const old = chain.tip; if (live) q.at = Date.now(); chain.tip = q; if (live && old) chain.news = q; }
function list(a) { if (Array.isArray(a)) { let top = null; for (const b of a) if (b && (!top || b.height > top.height)) top = b; take(top, false); } }
function again() { clearTimeout(timer); if (hidden) return; timer = setTimeout(open, back); back = Math.min(90000, back * 1.8); }
function open() {
  close(); try { ws = new WebSocket(WS); } catch (e) { rest(); return again(); } const me = ws;
  me.onopen = () => { me.send(JSON.stringify({ action: "want", data: ["blocks"] })); clearInterval(ping); ping = setInterval(() => { if (Date.now() - said > 95000) rest(); try { me.send(JSON.stringify({ action: "ping" })); } catch (e) { /* the close handler deals with it */ } }, 45000); };
  me.onmessage = (e) => { if (typeof e.data !== "string" || e.data.length > 4e6) return; let d; try { d = JSON.parse(e.data); } catch (q) { return; } if (!d || typeof d !== "object") return; back = 4000; said = Date.now(); list(d.blocks); if (d.block) take(d.block, true); };
  me.onclose = () => { if (ws === me) { ws = null; clearInterval(ping); rest(); again(); } }; me.onerror = () => {};
}
function close() { clearInterval(ping); if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) { /* gone already */ } ws = null; } }
let asked = 0; async function rest() { if (hidden || Date.now() - asked < 55000) return; asked = Date.now(); try { const r = await fetch(REST, { credentials: "omit", referrerPolicy: "no-referrer" }); if (!r.ok) return; const a = await r.json(), was = chain.tip; let top = null; for (const b of a) if (!top || b.height > top.height) top = b; take(top, !!(was && top && top.height > was.h && Date.now() / 1000 - top.timestamp < 420)); } catch (e) { if (Date.now() - said > 300000) chain.ok = false; } }
export function startChain() { if (started) return; started = true; rest(); open(); document.addEventListener("visibilitychange", () => { hidden = document.hidden; if (hidden) { close(); clearTimeout(timer); } else { back = 4000; asked = 0; rest(); open(); } }); }
export const since = () => (chain.tip ? Math.max(0, (Date.now() - chain.tip.at) / 1000) : 0);
export const ago = () => { const s = Math.floor(since()), m = Math.floor(s / 60); return m < 1 ? `${s} SEC` : m < 60 ? `${m} MIN` : `${Math.floor(m / 60)} HR ${m % 60} MIN`; };
