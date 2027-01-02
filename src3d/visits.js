// How many people come by, which places they like and about how long they stay. Only numbers.
// No names, no cookies, nothing saved on your phone or computer. It asks a small free counter, Abacus, to add one. That's all it ever asks.
// Only on the whole hood's own page. In the Ooga Booga Land version build.mjs puts visits-none.js here, and that page has no permission to call the counter.
// Put ?me at the end of the link and that visit isn't counted.
import { G, $ } from "./core.js";
import { SPOTS, EXTRAS } from "./story.js";
const COUNTER = "https://abacus.jasoncameron.dev/hit/tbb-90f6cf5e94ca/", q = new URLSearchParams(location.search), nav = navigator;
const on = location.hostname === "bitbybitbullish.github.io" && !q.has("qa") && !q.has("me") && !nav.webdriver && nav.doNotTrack !== "1" && !nav.globalPrivacyControl;
const told = new Set(), MARKS = [1, 3, 5, 10, 20, 30, 60]; let sec = 0, last = Date.now();
const day = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; };
const add = (k) => { fetch(COUNTER + k, { mode: "no-cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", keepalive: true }).catch(() => {}); };
// each thing one time per visit: once for today and once for all time
function tell(k) { if (!on || told.has(k)) return; told.add(k); try { add(day() + "." + k); add("all." + k); } catch (e) { /* the hood never waits for a counter */ } }
const device = () => !matchMedia("(pointer:coarse)").matches ? "computer" : Math.min(screen.width, screen.height) < 600 ? "phone" : "tablet";
// which site sent them, and only these six answers
const from = () => { let h = ""; try { h = new URL(document.referrer).hostname; } catch (e) { return "direct"; } return h === location.hostname ? "" : /(^|\.)(t\.co|x\.com|twitter\.com)$/.test(h) ? "x" : /(^|\.)github\.com$/.test(h) ? "github" : /(^|\.)oogabooga\.land$/.test(h) ? "ooga" : /(^|\.)google\./.test(h) ? "google" : "other"; };
// roughly where, from the clock on the phone: a side of the country or a side of the world, nothing closer
const where = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; return /^America\/(New_York|Detroit|Indiana|Kentucky)/.test(z) ? "us-east" : /^America\/(Chicago|Menominee|North_Dakota)/.test(z) ? "us-central" : /^America\/(Denver|Boise|Phoenix)/.test(z) ? "us-mountain" : z === "America/Los_Angeles" ? "us-west" : ({ America: "americas", Europe: "europe", Asia: "asia", Africa: "africa", Australia: "pacific", Pacific: "pacific" })[z.split("/")[0]] || "elsewhere"; };
// the page opened
export function visitOpen() {
  const n = document.createElement("div"); n.id = "loading-note"; n.textContent = "Visits get counted. No names, no cookies."; $("loading-box").appendChild(n);
  tell("open"); tell("on-" + device()); tell("where-" + where()); const f = from(), go = q.get("go") || ""; if (f) tell("from-" + f); if (/^[a-z]{2,12}$/.test(go)) tell("link-" + go);
}
export const visitNo3d = () => tell("no-3d");
// the hood is up and he can walk
export function visitIn() {
  tell("got-in"); last = Date.now();
  G.came = (id) => { if (SPOTS.some(s => s.id === id) || EXTRAS.some(s => s.id === id) || ["jamie", "grandma", "photo", "coins"].includes(id)) tell("place-" + id); };
  for (const k of ["pointerdown", "pointermove", "keydown", "touchstart", "wheel"]) addEventListener(k, () => { last = Date.now(); }, { passive: true });
  // only while the page is in front of somebody: a tab left open on a desk stops counting after 4 minutes
  setInterval(() => { if (document.hidden || Date.now() - last > 240e3) return; sec += 5; const m = MARKS.find(x => sec === x * 60); if (m) tell("stayed-" + m); }, 5000);
}
