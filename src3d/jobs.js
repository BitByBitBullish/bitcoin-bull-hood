// Jamie Shady Whiner does every job in this hood, badly. Every time the bull catches him doing a new one, it goes on his resume.
import { toast, G } from "./core.js";
const got = new Map(); export const jobs = () => got.size;
export function job(id, title) { if (G.skip || got.has(id)) return; got.set(id, title); toast(`📄 Jamie's resume: ${title}. That's ${got.size} job${got.size > 1 ? "s" : ""} you caught him doing.`, false, 4.4); }
export const TOO = ["You do this TOO?!", "You do EVERYTHING?!", "How many jobs do you HAVE?!"]; let k = 0; export const too = () => TOO[k++ % TOO.length];
