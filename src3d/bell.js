// The trading floor bell: a big brass bell and an electric hammer that hits it about seven times a
// second while the button is down. One hit is worked out here from how brass rings, then played over and over.
// Each row: pitch, how strong, how many seconds it takes to fade. Pairs that sit close together give the clang and the shimmer.
const MODES = [[588, .46, 2.7], [590.4, .26, 2.4], [622, .17, 1.8], [1171, .62, 2.3], [1175.5, .32, 2.0], [1246, .34, 1.6], [1768, .54, 1.7], [1775, .26, 1.4], [2391, .48, 1.25], [2503, .26, 1.05], [3108, .40, .90], [3890, .32, .62], [4720, .23, .42], [5630, .16, .28], [6890, .11, .18], [8240, .07, .11]];
export const HITS_PER_SECOND = 7.2;
export function strike(sr, seed = 0) {
  const n = Math.floor(sr * 3.2), out = new Float32Array(n); let r = seed * 7919 + 17; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [f, a, d] of MODES) { // each pitch is a spinning number that slowly shrinks, much cheaper than calling sin
    const w = 2 * Math.PI * f / sr, amp = a * (.90 + rnd() * .20), ph = rnd() * 6.283, k = Math.exp(-6.9 / (d * 1.35 * sr)), cr = Math.cos(w) * k, ci = Math.sin(w) * k; let x = Math.cos(ph) * amp, y = Math.sin(ph) * amp;
    for (let i = 0; i < n; i++) { out[i] += y; const t = x * cr - y * ci; y = x * ci + y * cr; x = t; }
  }
  for (let i = 0; i < sr * .3; i++) out[i] *= 1 + 2.1 * Math.exp(-i / (sr * .026)); // the first clang is much louder than the ring after it
  let lp = 0; for (let i = 0; i < sr * .014; i++) { const e = Math.exp(-i / (sr * .0022)), w = rnd() * 2 - 1; lp += (w - lp) * .55; out[i] += (w - lp * .4) * e * 3.4; } // metal hitting metal
  const at = sr * .0006; for (let i = 0; i < at; i++) out[i] *= i / at; const tail = sr * .08; for (let i = 0; i < tail; i++) out[n - 1 - i] *= i / tail;
  let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(out[i])); for (let i = 0; i < n; i++) out[i] /= m; return out;
}
// when the hammer lands and how hard: a motor, so nearly even, with a little life in it
export function hits(seconds) { const n = Math.round(seconds * HITS_PER_SECOND), a = []; for (let i = 0; i < n; i++) a.push([i / HITS_PER_SECOND + Math.sin(i * 12.9) * .003, (i % 2 ? .90 : 1) * (.96 + .04 * Math.sin(i * 7.3)), i % 2]); a.push([n / HITS_PER_SECOND, 1, 0]); return a; }
// play the whole ring into dest. Every new hit chokes most of the one before it, like the real hammer does, and the last one rings out.
export function ring(ac, parts, dest, t, seconds, vol) {
  const g = ac.createGain(), wet = ac.createGain(), cv = ac.createConvolver(); g.gain.value = vol; wet.gain.value = .22; cv.buffer = parts.room; g.connect(dest); g.connect(cv); cv.connect(wet); wet.connect(dest); const L = hits(seconds);
  L.forEach(([at, v, k], i) => { const q = ac.createBufferSource(), a = ac.createGain(), s = t + at; q.buffer = parts.one[k]; a.gain.setValueAtTime(v, s); if (i < L.length - 1) { const n = t + L[i + 1][0]; a.gain.setValueAtTime(v, n); a.gain.setTargetAtTime(v * .10, n, .010); a.gain.setTargetAtTime(0, n + .25, .06); } q.connect(a); a.connect(g); q.start(s); if (i < L.length - 1) q.stop(t + L[i + 1][0] + .7); });
}
// a big stone room answering back
export function hall(sr, ch) { const n = Math.floor(sr * 1.3), a = new Float32Array(n); let r = 99 + ch * 31, lp = 0; for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; const w = r / 1073741823.5 - 1; lp += (w - lp) * .42; a[i] = i < sr * .012 ? 0 : lp * Math.exp(-i / (sr * .30)); } return a; }
