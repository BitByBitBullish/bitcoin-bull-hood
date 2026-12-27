// The Halving Day March. Our own tune, played live by a little synth band, one voice for every man still in the parade.
import { rig } from "./audio.js";
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// [note, beats], 0 is a breath. Two tunes of 16 beats
const A = [[76, .25], [74, .25], [76, .5], [79, 1], [76, .5], [72, .5], [74, 1], [74, .25], [72, .25], [74, .5], [77, 1], [74, .5], [71, .5], [72, 1], [72, .25], [71, .25], [72, .5], [81, 1], [79, .5], [78, .25], [79, .25], [76, 1], [77, .5], [74, .5], [71, .5], [74, .5], [72, .5], [67, .5], [72, 1]];
const B = [[69, .75], [71, .25], [72, 1], [69, .5], [72, .5], [77, 1], [76, .75], [74, .25], [72, 1], [67, .5], [72, .5], [76, 1], [74, .75], [76, .25], [77, .5], [74, .5], [76, .5], [79, .5], [84, 1], [81, .5], [77, .5], [74, .5], [71, .5], [72, .5], [72, .5], [72, 1]];
const CH = { C: [48, 60, 64, 67], G: [43, 59, 65, 67], F: [41, 60, 65, 69], c: [43, 60, 64, 67], A: [45, 60, 64, 69] }, HA = "CcCGGGGCFFCcGGCC".split(""), HB = "FFFFCCCcGGCcFGCC".split("");
const roll = (t) => { const o = []; let b = 0; for (const [n, l] of t) { if (n) o.push([b, n, l]); b += l; } return o; }, TA = roll(A), TB = roll(B);
// the men, in the order they go home: 0 stays to the end
export const MEN = ["triangle", "tuba", "trumpet", "snare", "trombone", "bass", "piccolo", "trumpet", "cymbals", "sax", "trumpet", "trombone", "snare", "bells", "sax", "tuba"];
let bus = null, slap = null, crowd = null, crowdG = null, own = null, sources = [];
function wire(r) {
  if (own === r.ac) return; own = r.ac; const ac = r.ac; bus = ac.createGain(); bus.gain.value = .9; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 4; bus.connect(cp); cp.connect(r.out); slap = ac.createDelay(.5); slap.delayTime.value = .13; const sg = ac.createGain(), sf = ac.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 2600; sg.gain.value = .20; bus.connect(slap); slap.connect(sf); sf.connect(sg); sg.connect(r.out);
  crowdG = ac.createGain(); crowdG.gain.value = 0; crowdG.connect(r.out); for (const [f, q, v] of [[520, .8, .9], [1050, 1.1, .7], [2100, 1.2, .28]]) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.buffer = r.noise; s.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.value = v; l.frequency.value = .3 + f / 2400; lg.gain.value = v * .35; l.connect(lg); lg.connect(g.gain); s.connect(b); b.connect(g); g.connect(crowdG); s.start(0, f % 2); l.start(); }
}
export function crowdLevel(v, s = .6) { const r = rig(); if (!r) return; wire(r); crowdG.gain.setTargetAtTime(v, r.ac.currentTime, s / 3); }
export function hush() { if (own) { try { crowdG.gain.setTargetAtTime(0, own.currentTime, .15); } catch (e) { /* sound is a bonus */ } } }
// ---------- voices ----------
function osc(ac, type, f, t, len, vol, a, rel, f2, dest) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol * .82, t + Math.max(a, len - rel)); g.gain.exponentialRampToValueAtTime(.0004, t + len + rel); o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + rel + .03); return o; }
function hiss(ac, nb, t, len, vol, f, q, type, dest) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + len + .02); }
function brass(ac, d, n, t, len, vol, bright, det = 0) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 1.1; const base = hz(n); f.frequency.setValueAtTime(base * 1.2, t); f.frequency.linearRampToValueAtTime(base * bright, t + .045); f.frequency.exponentialRampToValueAtTime(base * bright * .5, t + Math.max(.08, len)); f.connect(d); for (const c of [-5, 6]) osc(ac, "sawtooth", base * Math.pow(2, (c + det) / 1200), t, len * .84, vol, .018, .05, null, f); }
const ting = (ac, d, t, vol, long = 1.6) => { for (const [f, v, l] of [[3136, 1, 1], [5274, .62, .8], [7930, .40, .55], [4180, .35, .9]]) osc(ac, "sine", f, t, .01, vol * v, .001, long * l, null, d); };
export function play(what, a) { const r = rig(); if (!r) return; wire(r); const t = r.ac.currentTime + .01; voice(r.ac, bus, r.noise, what, a, t); }
function voice(ac, d, nb, what, a, t) {
  if (what === "ting") ting(ac, d, t, .16, 3.4);
  if (what === "crash") { hiss(ac, nb, t, 1.5, .20, 7200, .5, "highpass", d); hiss(ac, nb, t, .5, .14, 4300, 1.4, "bandpass", d); }
  if (what === "squeak") { osc(ac, "square", 640, t, .16, .05, .01, .05, 1180, d); osc(ac, "square", 1180, t + .15, .16, .045, .01, .06, 520, d); }
  if (what === "hey") for (let i = 0; i < 9; i++) osc(ac, "sawtooth", 230 + i * 37 + Math.random() * 40, t + Math.random() * .04, .20, .016, .03, .10, 190 + i * 30, d);
  if (what === "chord") { [48, 55, 60, 64, 67, 72, 76, 79].forEach((n, i) => brass(ac, d, n, t + i * .004, a || 1.6, .055, i < 2 ? 4 : 5)); osc(ac, "sine", 110, t, .1, .5, .003, .3, 42, d); hiss(ac, nb, t, 1.9, .22, 6800, .5, "highpass", d); ting(ac, d, t, .08); }
  if (what === "clap") hiss(ac, nb, t, .07, .34, 1500, 1.4, "bandpass", d);
  if (what === "leak") { const l = a || 4; hiss(ac, nb, t, l, .12, 3400, 1.2, "bandpass", d); let q = t; while (q < t + l) { const s = .10 + Math.random() * .22, f = 95 + Math.random() * 130; osc(ac, "sawtooth", f, q, s, .13, .01, .03, f * (.55 + Math.random() * .8), d); q += s * (.7 + Math.random() * .4); } }
}
// one slice of music: everybody still here plays what falls between beat a and beat b
export function bar(a, b, at, spb, men, tune, last) { const r = rig(); if (!r) return; wire(r); score(r.ac, bus, r.noise, a, b, at, spb, men, tune, last); }
export function score(ac, d, nb, a, b, at, spb, men, tune, last) {
  const has = (i) => men > i, count = (k) => MEN.slice(0, men).filter(q => q === k).length, inn = (x) => x >= a - 1e-6 && x < b - 1e-6, T = (x) => Math.max(ac.currentTime, at(x)), wide = men >= 8, tr = count("trumpet"), tb = count("trombone"), sx = count("sax"), tu = count("tuba");
  for (let base = Math.floor(a / 16) * 16; base < b; base += 16) { const s = tune[(base / 16) % tune.length], mel = s === "A" ? TA : TB, H = s === "A" ? HA : HB;
    for (const [q, n, l] of mel) { const x = base + q; if (!inn(x) || x >= last) continue; const t = T(x), L = l * spb;
      if (tr) brass(ac, d, n, t, L, tr > 1 ? .070 : .085, 5.2); if (tr > 1) { const c = CH[H[Math.floor(q)]], h = [...c.slice(1)].reverse().find(k => k < n - 2 && k > n - 10) || n - 4; brass(ac, d, h, t, L, .042, 4.4, 4); } if (tr > 2 && l >= 1) brass(ac, d, n - 12, t, L, .038, 4.4, -4);
      if (has(6)) { osc(ac, "sine", hz(n + 12), t, L * .8, .032, .012, .04, null, d); if (l >= 1) for (let i = 0; i < 4; i++) osc(ac, "sine", hz(n + 12 + (i % 2 ? 2 : 0)), t + i * L / 4, L / 5, .026, .006, .02, null, d); }
      if (count("bells")) { osc(ac, "sine", hz(n + 12), t, .02, .055, .002, .5, null, d); osc(ac, "sine", hz(n + 12) * 2.76, t, .01, .022, .002, .18, null, d); }
      if (sx) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = hz(n) * 2.4; f.connect(d); osc(ac, "square", hz(n - 12) * 1.003, t, L * .86, .030, .02, .05, null, f); }
      if (!tr && tu && l >= .5) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 620; f.connect(d); osc(ac, "sawtooth", hz(n - 36), t, L * .8, .20, .03, .07, null, f); osc(ac, "triangle", hz(n - 36), t, L * .8, .26, .03, .07, null, d); } } // when only the tuba is left, he has to play the tune
    for (let q = 0; q < 16; q += .5) { const x = base + q; if (!inn(x) || x >= last) continue; const t = T(x), c = CH[H[Math.floor(q)]], on = q % 1 === 0;
      if (tu && tr && on) { const n = q % 2 ? c[0] + 7 > 50 ? c[0] - 5 : c[0] + 7 : c[0]; const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 480; f.connect(d); osc(ac, "sawtooth", hz(n - 12), t, spb * .55, tu > 1 ? .20 : .17, .02, .06, null, f); osc(ac, "triangle", hz(n - 12), t, spb * .55, .24, .02, .06, null, d); }
      if (tb && !on) { for (const n of c.slice(1, 1 + Math.min(3, tb + 1))) brass(ac, d, n - 12 + (n < 60 ? 12 : 0), t, spb * .32, .036, 4); }
      if (count("bass") && on) { osc(ac, "sine", q % 2 ? 78 : 92, t, .02, q % 2 ? .34 : .5, .003, .26, 44, d); hiss(ac, nb, t, .05, .06, 500, .8, "lowpass", d); }
      if (count("cymbals") && on && q % 2 === 1) hiss(ac, nb, t, .32, .075, 6500, .5, "highpass", d); if (count("cymbals") && q === 0) hiss(ac, nb, t, 1.3, .14, 5800, .5, "highpass", d);
      const v = count("snare"); if (v) { const hit = (tt, k) => { hiss(ac, nb, tt, .11, .19 * k, 3100, .7, "bandpass", d); osc(ac, "triangle", 205, tt, .01, .10 * k, .002, .07, 150, d); }; hit(t, on ? 1 : .55); if (!on) hit(t + spb * .25, .42); if (v > 1 && q % 4 === 3) { hit(t + spb * .125, .4); hit(t + spb * .375, .5); } }
      if (q % 4 === 0 && on) ting(ac, d, t, men < 4 ? .085 : .035); else if (men < 3 && q % 2 === 0 && on) ting(ac, d, t, .05); } }
}
