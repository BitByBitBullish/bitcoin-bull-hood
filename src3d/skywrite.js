// Letters and numbers made out of one line each, the way a shell maker lays out the stars, or a drone crew parks the drones.
const P = Math.PI / 180, arc = (x, y, rx, ry, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * P; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; }), turn = (w, l) => l.map(p => p.map(([x, y]) => [w - x, 1 - y]));
const SIX = [arc(.5, .30, .5, .70, 92, 180), arc(.30, .30, .30, .30, 180, 540, 30)];
const ABC = {
  0: [.64, [arc(.32, .5, .32, .5, 90, 450, 36)]], 1: [.34, [[[0, .78], [.28, 1], [.28, 0]]]], 2: [.60, [[...arc(.30, .71, .30, .29, 165, -38), [0, 0], [.60, 0]]]], 3: [.60, [arc(.28, .75, .28, .25, 155, -90), arc(.28, .26, .32, .26, 90, -155)]], 4: [.64, [[[.46, 0], [.46, 1], [0, .30], [.64, .30]]]],
  5: [.60, [[[.54, 1], [.08, 1], [.04, .54], ...arc(.28, .32, .32, .32, 128, -150)]]], 6: [.60, SIX], 7: [.58, [[[0, 1], [.58, 1], [.18, 0]]]], 8: [.60, [arc(.30, .76, .25, .24, 90, 450, 26), arc(.30, .27, .30, .27, 90, 450, 30)]], 9: [.60, turn(.60, SIX)],
  A: [.76, [[[0, 0], [.38, 1], [.76, 0]], [[.14, .35], [.62, .35]]]], B: [.64, [[[0, 0], [0, 1], [.32, 1], ...arc(.32, .76, .25, .24, 90, -90), [0, .52]], [[.32, .52], ...arc(.34, .26, .30, .26, 90, -90), [0, 0]]]], C: [.70, [arc(.37, .5, .37, .5, 48, 312, 30)]], D: [.68, [[[0, 0], [0, 1], [.28, 1], ...arc(.28, .5, .40, .5, 90, -90), [0, 0]]]],
  E: [.52, [[[.52, 1], [0, 1], [0, 0], [.52, 0]], [[0, .52], [.42, .52]]]], G: [.74, [[...arc(.37, .5, .37, .5, 50, 338, 30), [.72, .46], [.44, .46]]]], H: [.62, [[[0, 0], [0, 1]], [[.62, 0], [.62, 1]], [[0, .5], [.62, .5]]]], I: [.04, [[[.02, 0], [.02, 1]]]], L: [.52, [[[0, 1], [0, 0], [.52, 0]]]], N: [.64, [[[0, 0], [0, 1], [.64, 0], [.64, 1]]]],
  O: [.76, [arc(.38, .5, .38, .5, 90, 450, 36)]], R: [.62, [[[0, 0], [0, 1], [.32, 1], ...arc(.32, .75, .26, .25, 90, -90), [0, .5]], [[.28, .5], [.62, 0]]]], S: [.60, [[...arc(.30, .75, .29, .25, 38, 270), ...arc(.30, .25, .30, .25, 90, -142)]]], T: [.64, [[[0, 1], [.64, 1]], [[.32, 1], [.32, 0]]]], V: [.70, [[[0, 1], [.35, 0], [.70, 1]]]]
};
// one line of text, h tall, middle at 0,0. gives back a list of letters, each one a list of lines
export function write(text, h, gap = .24) { let x = 0; const out = []; for (const ch of String(text)) { if (ch === " ") { x += .5; continue; } const [w, l] = ABC[ch]; out.push({ x: x + w / 2, l: l.map(p => p.map(([a, b]) => [x + a, b])) }); x += w + gap; } x -= gap; return out.map(q => ({ x: (q.x - x / 2) * h, l: q.l.map(p => p.map(([a, b]) => [(a - x / 2) * h, (b - .5) * h])) })); }
export const wide = (text, gap = .24) => [...String(text)].reduce((s, ch) => s + (ch === " " ? .5 : ABC[ch][0] + gap), -gap); // how wide it is for every meter of height
const len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
export function dots(lines, step) { // walk down each line and leave a dot every step
  const out = []; for (const p of lines) { const L = len(p), n = Math.max(1, Math.round(L / step)), shut = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < .02 * L; for (let k = 0, i = 1, a = 0; k <= n - (shut ? 1 : 0); k++) { const d = k / n * L; let s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); while (a + s < d - 1e-6 && i < p.length - 1) { a += s; i++; s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); } const t = s ? Math.min(1, (d - a) / s) : 0; out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]); } } return out;
}
export function exactly(n, lines) { // the same, but with this many dots, no matter what it says
  let a = .05, b = 20; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; dots(lines, m).length > n ? a = m : b = m; } const o = dots(lines, b); while (o.length < n) { const q = o[Math.floor(o.length * ((o.length * .618) % 1))]; o.push([q[0], q[1]]); } return o.slice(0, n);
}
