// The little plate under the big sign over the avenue. Most towns tell you how high up they are. This one counts real blocks, live from mempool.space.
import { screen } from "./props.js";
import { chain } from "./chain.js";
import { F, fit } from "./kit.js";
let a = null, shown = -1;
export function buildSign(scene) { a = screen(4.6, .46, 130, .95); a.position.set(2.1, 5.46, 13.045); const b = new a.constructor(a.geometry, a.material); b.position.set(2.1, 5.46, 12.955); b.rotation.y = Math.PI; scene.add(a, b); stepSign(); }
export function stepSign() {
  const h = chain.tip ? chain.tip.h : 0; if (h === shown) return; shown = h; const { cv, c, t } = a.userData, W = cv.width, H = cv.height; c.fillStyle = "#0c0e16"; c.fillRect(0, 0, W, H); c.strokeStyle = "#f7931a"; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = "#ffb03a"; fit(c, h ? `ELEVATION: ${h.toLocaleString("en-US")} BLOCKS` : "ELEVATION: GOING UP", W / 2, H * .55, W * .94, H * .72, F.fat); t.needsUpdate = true;
}
