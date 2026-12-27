// Draws each building block's surface in code: no game art is copied.
const cache = {};
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function surface(color, kind, px = 64) {
  const key = color + kind + px; if (cache[key]) return cache[key];
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"), r = rnd([...key].reduce((a, b) => (a * 31 + b.charCodeAt(0)) % 99991, 7) + 1), u = px / 16;
  const lay = (x, y, w, h, l) => { g.fillStyle = l > 0 ? `rgba(255,255,255,${l})` : `rgba(0,0,0,${-l})`; g.fillRect(x * u, y * u, w * u, h * u); };
  g.fillStyle = color; g.fillRect(0, 0, px, px);
  const speck = (n, a) => { for (let i = 0; i < n; i++) lay(r() * 16, r() * 16, .4 + r(), .4 + r(), (r() - .5) * a); };
  const grain = () => { for (let i = 0; i < 26; i++) lay(r() * 14, r() * 16, 3 + r() * 9, .22, (r() - .6) * .3); };
  if (kind === "wood" || kind === "timber") {
    grain(); for (const y of [0, 5.3, 10.6]) { lay(0, y, 16, .5, -.35); lay(0, y + .5, 16, .35, .12); }
    if (kind === "timber") { g.fillStyle = "#e6d9bd"; g.globalAlpha = .82; g.fillRect(0, 0, px, px); g.globalAlpha = 1; speck(40, .16); g.fillStyle = color; for (const [x, y, w, h] of [[0, 0, 16, 3], [0, 0, 3, 16]]) g.fillRect(x * u, y * u, w * u, h * u); lay(0, 3, 16, .4, -.3); lay(3, 0, .4, 16, -.3); }
  } else if (kind === "brick") { speck(50, .16); for (let y = 0; y < 4; y++) { for (let x = -1; x < 3; x++) lay(x * 8 + (y % 2) * 4 + .3, y * 4 + .3, 7.400, 3.400, (r() - .45) * .3); lay(0, y * 4, 16, .4, .22); for (let x = 0; x < 3; x++) lay(x * 8 + (y % 2) * 4 - .1, y * 4, .4, 4, .22); } }
  else if (kind === "stone") { for (let y = 0; y < 16; y += 5.340) { let x = -r() * 4; while (x < 16) { const w = 4 + r() * 5; lay(x + .3, y + .3, w - .6, 4.800, (r() - .5) * .28); lay(x + .3, y + .3, w - .6, .5, .13); lay(x + w - .3, y, .5, 5.300, -.32); x += w; } lay(0, y + 5, 16, .5, -.32); } speck(60, .2); }
  else if (kind === "polish") { speck(24, .12); for (let i = 0; i < 5; i++) lay(r() * 14, r() * 16, 4 + r() * 5, .25, .13); lay(0, 0, 16, .5, .2); lay(0, 0, .5, 16, .14); lay(0, 15.500, 16, .5, -.35); lay(15.500, 0, .5, 16, -.3); }
  else if (kind === "shingle") { for (let y = 0; y < 4; y++) for (let x = -1; x < 5; x++) { const X = x * 4 + (y % 2) * 2; lay(X + .2, y * 4, 3.600, 4, (r() - .5) * .32); lay(X, y * 4 + .8, .4, 3.200, -.35); lay(X, y * 4 + 3.500, 4, .5, -.4); } }
  else if (kind === "thatch") { for (let i = 0; i < 150; i++) lay(r() * 16, r() * 14, .3, 2 + r() * 4, (r() - .5) * .42); for (const y of [5, 10.500, 15.500]) lay(0, y, 16, .45, -.25); }
  else if (kind === "metal") { speck(20, .1); lay(0, 0, 16, .7, .25); lay(0, 15.300, 16, .7, -.35); lay(0, 7.700, 16, .5, -.3); for (const x of [2, 13.200]) for (const y of [2, 5.500, 10, 13.500]) { lay(x, y, .9, .9, -.4); lay(x, y, .5, .5, .35); } }
  else if (kind === "glow") { const q = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px * .7); q.addColorStop(0, "#fffc"); q.addColorStop(1, "#fff0"); g.fillStyle = q; g.fillRect(0, 0, px, px); lay(0, 0, 16, .5, -.2); lay(0, 0, .5, 16, -.2); }
  else speck(140, .2);
  return cache[key] = c;
}
export function swatch(cv, color, kind) { const g = cv.getContext("2d"), s = surface(color, kind, 128); const n = cv.width / 2; for (let i = 0; i < 4; i++) g.drawImage(s, (i % 2) * n, (i >> 1) * n, n, n); }
