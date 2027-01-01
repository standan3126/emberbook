// Everything the person saves, kept in this phone's browser storage.
const KEY = "emberbook.v1";
const blank = () => ({ v: 1, flame: 1, level: 1, resume: "", resumeAt: 0, plan: [], have: {}, done: {}, pins: [], edits: {}, added: [], tipKept: [], tipHid: [], tipOwn: [],
  tipEvery: 40, changes: [], houses: [], draft: null, builds: [], skills: {}, skillLevel: 10, skillFound: 0, comfort: {}, mapOff: null, mapStyle: "game", mapLines: true, here: null, dug: "", fav: [], seen: [], meals: [], dessert: false, timers: [], grow: {}, bases: [], lives: {} });
export let S = blank();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* first visit, or storage blocked */ }
let bad = false;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { bad = true; } return !bad; }
export const backup = () => JSON.stringify(S);
export function restore(text) {
  const o = JSON.parse(text);
  if (!o || typeof o !== "object" || o.v !== 1 || !Array.isArray(o.plan)) throw new Error("not a backup");
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, blank(), o); save();
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
