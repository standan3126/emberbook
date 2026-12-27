// Writes files.json: every file the phone has to save for offline use.
import { readdirSync, writeFileSync } from "node:fs";
const out = ["./"], walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; e.isDirectory() ? walk(p) : /\.(txt|DS_Store)$/.test(p) || out.push(p); } };
for (const d of ["css", "js", "data", "img", "fonts", "vendor"]) walk(d);
out.push("manifest.webmanifest"); writeFileSync("files.json", JSON.stringify(out.sort(), null, 1)); console.log(out.length, "files");
