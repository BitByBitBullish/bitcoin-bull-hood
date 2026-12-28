// The voices in Yonkers Records. They're recorded, they live in voice/ next to the game, and every word was put on the beat when it was made (sculpt/voice).
// A file only loads when somebody plays that record. Sound off, or the file isn't here yet? The words still run on the screen, at the same moments.
import { G } from "./core.js";
import { soundKit, unlock } from "./audio.js";
import { TAKES } from "./takes.js";
const LEAD = .25, MARK = .05, got = new Map(); // every file starts with a little click, so the start is exact on every phone. nobody ever hears the click
const decode = (ab) => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, k = soundKit(), a = k ? k.ac : new O(1, 1, 44100), p = a.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
export function load(name) { // gives {buf, at}: at is where the first beat is in there
  if (!got.has(name)) got.set(name, fetch(`./voice/${name}.mp3?v=${TAKES[name].v}`).then(r => { if (!r.ok) throw new Error("voice " + r.status); return r.arrayBuffer(); }).then(decode).then(buf => { const d = buf.getChannelData(0), n = Math.floor(buf.sampleRate * (LEAD - .03)); let k = 0, m = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; k = i; } } if (m < .1) k = MARK * buf.sampleRate; d.fill(0, 0, n); return { buf, at: k / buf.sampleRate + LEAD - MARK }; }).catch(() => { got.delete(name); return null; }));
  return got.get(name);
}
export const prime = () => unlock();
let live = null; export const hush = () => { if (live) live.stop(); live = null; };
// One take, and a clock that stays right when the sound goes off and on in the middle. begin(kit) says when second 0 of the take is, in the time of the kit or of the game. sync: ask it again every time the sound comes or goes.
export class Take {
  constructor(name, { rate = 1, gain = 1, from = 0, till = 1e9, begin, sync = false }) { this.o = { name, rate, gain, from, till, sync }; this.pos = from - 9; this.dark = null; this.begin = begin; this.v = null; this.dead = false; hush(); live = this; load(name).then(v => { this.v = v; }); }
  now() { // call it every frame. where the take is, in seconds
    if (this.dead) return this.pos; const kit = G.skip ? null : soundKit(), r = this.o.rate;
    if (kit) { const t = kit.ac.currentTime; if (this.dark !== false) { this.zero = this.dark === null || this.o.sync ? this.begin(kit) : t + .02 - this.pos / r; this.dark = false; this.cut(); } this.pos = (t - this.zero) * r; if (!this.src && this.v && this.pos < this.o.till) this.roll(kit); }
    else { if (this.dark !== true) { this.zero = this.dark === null || this.o.sync ? this.begin(null) : G.T - this.pos / r; this.dark = true; this.cut(); } this.pos = (G.T - this.zero) * r; }
    return this.pos;
  }
  roll({ ac, out }) { const { rate, gain, from, till } = this.o, s = ac.createBufferSource(), g = ac.createGain(), p = Math.max(from, this.pos + .03 * rate), t = this.zero + p / rate; s.buffer = this.v.buf; s.playbackRate.value = rate; g.gain.setValueAtTime(0, Math.max(0, t - .001)); g.gain.linearRampToValueAtTime(gain, t + .012); s.connect(g); g.connect(out); s.start(t, this.v.at + p, Math.max(.05, till - p)); this.src = s; this.g = g; }
  cut() { const s = this.src, g = this.g; this.src = this.g = null; if (!s) return; try { const t = g.context.currentTime; g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, t, .012); s.stop(t + .09); } catch (e) { /* already quiet */ } }
  stop() { if (this.dead) return; this.dead = true; this.cut(); if (live === this) live = null; }
}
