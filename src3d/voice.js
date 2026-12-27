// Talking out loud with the voices that already live in the phone or computer. Only voices that work on the device itself are used,
// so not one word is sent anywhere. No voice, or the sound is off? The words still run on the screen at the same speed.
import { G, wait, until } from "./core.js";
import { isMuted, unlock } from "./audio.js";
const SS = typeof window !== "undefined" ? window.speechSynthesis : null; let list = [], live = null, ready = false, dud = 0;
const load = () => { try { list = (SS.getVoices() || []).filter(v => v.localService && /^en([-_]|$)/i.test(v.lang)); } catch (e) { list = []; } };
if (SS) { load(); try { SS.addEventListener("voiceschanged", load); } catch (e) { SS.onvoiceschanged = load; } addEventListener("pagehide", () => hush()); document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); }); }
// Every character asks for voices by name, best one first. If none of them is on this device it takes a regular one and bends the pitch.
function find(names) { if (!list.length) load(); for (const n of names) { const v = list.find(q => q.name.toLowerCase().startsWith(n.toLowerCase())); if (v) return v; } return list.find(v => v.default) || list.find(v => /en[-_]US/i.test(v.lang)) || list[0] || null; }
export const canTalk = () => { if (!SS || dud > 1 || isMuted() || G.skip) return false; if (!list.length) load(); return list.length > 0; };
// phones only allow talking after a tap, so this runs inside the tap
export function prime() { dud = 0; if (!SS || ready || isMuted()) return; load(); try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; SS.speak(u); ready = true; } catch (e) { /* no voice here */ } }
export function hush() { const l = live; live = null; try { if (SS && (SS.speaking || SS.pending)) SS.cancel(); } catch (e) { /* fine */ } if (l) l.end(); }
export const guess = (text, rate = 1) => .35 + text.split(/\s+/).reduce((a, w) => a + .13 + Math.min(.42, w.length * .040), 0) / rate; // seconds a line takes
// Say one line. onWord gets the number of the word being said. It always comes back, even if the device never answers.
export async function speak(text, who, onWord = () => { }) {
  const was = SS && SS.speaking; hush(); if (was) await wait(.09); /* some browsers drop a line that comes right behind a stop */ const rate = who.rate || 1, words = [...text.matchAll(/\S+/g)].map(m => m.index), secs = guess(text, rate), t0 = G.T; let k = -1, done = false, heard = false, began = false; const hit = (i) => { if (i > k && i < words.length) { k = i; onWord(i); } }, me = { end: () => { done = true; } }; live = me;
  let u = null; if (canTalk()) { try { u = new SpeechSynthesisUtterance(text); const v = find(who.names || []), own = v && (who.names || []).some(n => v.name.toLowerCase().startsWith(n.toLowerCase())); if (v) { u.voice = v; u.lang = v.lang; } u.rate = rate; u.pitch = own ? who.fine || 1 : who.pitch || 1; u.volume = 1; u.onboundary = (e) => { if (live !== me || (e.name && e.name !== "word")) return; began = heard = true; let i = 0; while (i + 1 < words.length && words[i + 1] <= e.charIndex) i++; hit(i); }; u.onstart = () => { began = true; dud = 0; }; u.onend = () => { if (u) me.end(); }; u.onerror = () => { if (!u) return; if (live === me && !began) { u = null; dud++; } else me.end(); }; me.u = u; SS.speak(u); } catch (e) { u = null; } }
  const drop = () => { u = null; try { SS.cancel(); } catch (e) { /* fine */ } };
  await until(() => { if (done || live !== me) return true; const s = G.T - t0; if (!heard) hit(Math.floor(s / secs * words.length)); if (u && isMuted()) drop(); if (u && !began && s > 2) { dud++; drop(); } /* it never started talking, so the words go on without it */ return !u && s >= secs; }, u ? secs * 2.4 + 3 : secs + 1);
  if (live === me) { hit(words.length - 1); live = null; if (!done && u) { try { SS.cancel(); } catch (e) { /* fine */ } } unlock(); await wait(.04); return true; } return false;
}
