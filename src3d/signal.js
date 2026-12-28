// One small calm line next to the sats when there's no connection, and one when it's back. Whoever never had a problem never sees it.
import { $ } from "./core.js";
import { chain } from "./chain.js";
let el = null, st = "", at = 0;
const put = (s, t) => { st = s; at = Date.now(); document.body.classList.toggle("nosignal", !!t); if (!t) { if (el) el.remove(); el = null; return; } if (!el) { el = document.createElement("span"); el.id = "signal"; el.className = "chip"; $("hud").appendChild(el); } el.classList.toggle("ok", s === "back"); el.textContent = $("status").textContent = t; };
export function stepSignal() {
  if (chain.gone) { if (st !== "gone") put("gone", "No signal. Bitcoin numbers are on hold."); else at = Date.now(); return; }
  if (st === "gone") { if (chain.tip && chain.now.usd) put("back", "Signal's back. Real numbers."); else if (Date.now() - at > 20000) put(""); } /* connected, but the numbers don't come: say nothing instead of something that isn't true */ else if (st === "back" && Date.now() - at > 5000) put("");
}
