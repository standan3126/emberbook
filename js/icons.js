// The item and creature pictures. They all sit in one file, so the phone saves them in one go; data/icons.json says where each one starts.
let at = null, all = null; const urls = {};
export async function loadIcons() {
  const [a, b] = await Promise.all(["data/icons.json", "img/icons.bin"].map(async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); return f.endsWith("json") ? r.json() : r.blob(); }));
  all = b; at = a;
}
// k is an item, or "m.bat" for a creature. "d.", "c." and "f." before an item only tell the map what to show.
export const icon = k => { if (!k || !at) return null; if (k[1] === "." && k[0] !== "m") k = k.slice(2); const p = at[k]; return p ? urls[k] ??= URL.createObjectURL(all.slice(p[0], p[0] + p[1], "image/webp")) : null; };
