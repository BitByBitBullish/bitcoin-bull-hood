// 🐎 Carriage to Central Park
import { G } from "./core.js";
import { camera } from "./play.js";
import { buildPark3D, stepSet, refsP } from "./park_set.js";
let scene = null;
export function buildPark(s) { scene = s; }
export function stepPark(dt, t) { stepSet(dt, t, camera); }
export function dev() { const s = buildPark3D(scene); s.visible = true; G.sunY = -260; return refsP; }
export async function park() { }
