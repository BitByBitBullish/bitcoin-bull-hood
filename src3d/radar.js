// Ads for an app. Switched OFF since December 27, 2026: Ooga Booga Land allows no promotion. With it off, hood jokes go up in every one of those places.
import { drawBitcoin, fit, F } from "./kit.js";
export const RADAR = { on: false, name: "BITCOIN RADAR", url: "https://bitcoinradar.app/", line: "FREE TO DOWNLOAD", where: "IPHONE + ANDROID" };
// the app icon: orange tile, thin radar rings, white coin mark. x, y is the middle, s is the full width
export function radarIcon(c, x, y, s) {
  c.save(); c.translate(x - s / 2, y - s / 2); const r = s * .224; c.beginPath(); c.moveTo(r, 0); c.arcTo(s, 0, s, s, r); c.arcTo(s, s, 0, s, r); c.arcTo(0, s, 0, 0, r); c.arcTo(0, 0, s, 0, r); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, 0, 0, s); g.addColorStop(0, "#ff9f2e"); g.addColorStop(1, "#f7860f"); c.fillStyle = g; c.fillRect(0, 0, s, s);
  c.translate(s / 2, s / 2); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = Math.max(1, s * .006); for (const q of [.445, .295, .20]) { c.beginPath(); c.arc(0, 0, s * q, 0, 7); c.stroke(); }
  c.lineWidth = Math.max(.7, s * .004); c.strokeStyle = "rgba(255,255,255,.4)"; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * s * .05, Math.sin(a) * s * .05); c.lineTo(Math.cos(a) * s * .445, Math.sin(a) * s * .445); c.stroke(); } for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, k = i % 6 ? .425 : .41; c.beginPath(); c.moveTo(Math.cos(a) * s * k, Math.sin(a) * s * k); c.lineTo(Math.cos(a) * s * .445, Math.sin(a) * s * .445); c.stroke(); }
  c.rotate(-.243); drawBitcoin(c, 0, 0, s * .52, null, "#ffffff"); c.restore();
}
// a full sign: icon on the left, name and the free line on the right. Fills W by H
export function radarSign(c, W, H, bg = "#0b0b0d") {
  c.fillStyle = bg; c.fillRect(0, 0, W, H); const s = Math.min(H * .78, W * .34), x = H * .11 + s / 2, tx = x + s / 2 + (W - x - s / 2) / 2, tw = (W - x - s / 2) * .90; radarIcon(c, x, H / 2, s);
  c.fillStyle = "#f7931a"; fit(c, RADAR.name, tx, H * .34, tw, H * .36, F.fat); c.fillStyle = "#ffffff"; fit(c, RADAR.line, tx, H * .62, tw, H * .20, F.ui); c.fillStyle = "#c8ccd4"; fit(c, RADAR.where, tx, H * .81, tw, H * .15, F.ui);
}
