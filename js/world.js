// The painted scenery. Every region of Embervale has its own sky, land and plants, by day and by moonlight.
const mix = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const dusk = h => mix(h, "#141f66", .56), c = h => `style="fill:light-dark(${h},${dusk(h)})"`, lit = (d, n) => `style="fill:light-dark(${d},${n})"`;
// sky: top and horizon. far, mid, near: the land, pale to strong. plants: what grows on the middle and front hills.
export const LAND = {
  "Springlands": { sky: ["#6cc9d8", "#fdf0b8"], far: "#9fd3c0", mid: "#6fb56b", near: "#3f8f4f", leaf: "#58a84c", bloom: "#ffd34d", plants: ["tree", "bush", "tree"], tile: "#8fd07a", mark: "spire" },
  "Revelwood": { sky: ["#7fd0c4", "#ffe2a0"], far: "#a5cfa0", mid: "#4f9a62", near: "#24694f", leaf: "#2f8457", bloom: "#ff9a4d", plants: ["pine", "tree", "pine"], tile: "#5dbb8a", mark: "ruin" },
  "Nomad Highlands": { sky: ["#8ad3e0", "#ffe9a6"], far: "#e0cf8e", mid: "#d9a94a", near: "#a87a35", leaf: "#c98b32", bloom: "#ff7f5c", plants: ["tree", "rock", "bush"], tile: "#f0c14f", mark: "mesa" },
  "Kindlewastes": { sky: ["#7cc8d6", "#ffd09a"], far: "#f3b67c", mid: "#e88f4e", near: "#c2612f", leaf: "#6c9a4a", bloom: "#ffd66b", plants: ["palm", "cactus", "rock"], tile: "#ff9d5c", mark: "mesa" },
  "Albaneve Summits": { sky: ["#8fc4ee", "#eaf4fb"], far: "#b9d6ee", mid: "#dcecf7", near: "#a9cbe4", leaf: "#4f8795", bloom: "#ffffff", plants: ["pine", "pine", "rock"], tile: "#9fd0f5", mark: "peak" },
  "Veilwater Basin": { sky: ["#5fd0d6", "#d9f6d2"], far: "#86d9c8", mid: "#3fb6a8", near: "#1c7f86", leaf: "#2f9f6c", bloom: "#ff8fb0", plants: ["palm", "bush", "palm"], tile: "#56d3c6", mark: "falls" },
  "Blackmire": { sky: ["#9c9ad8", "#f3cfe0"], far: "#a79ac6", mid: "#7a6aa8", near: "#4b3f7c", leaf: "#5f8f7e", bloom: "#7fe6ff", plants: ["shroom", "pine", "shroom"], tile: "#b39be6", mark: "ruin" },
  "Cinder's Cradle": { sky: ["#f58f7e", "#ffe08f"], far: "#d9798a", mid: "#a84a5f", near: "#6b2c49", leaf: "#8a3a52", bloom: "#ffb52e", plants: ["rock", "dead", "rock"], tile: "#ff7f73", mark: "volcano" }
};
export const tileOf = r => LAND[r]?.tile ?? "#f0c987";
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const PLANT = {
  tree: (l, b) => `<path d="M-4 0h8l-2-26h-4z" ${c("#7a5236")}/><circle cy="-42" r="20" ${c(l)}/><circle cx="-15" cy="-30" r="14" ${c(l)}/><circle cx="15" cy="-30" r="15" ${c(mix(l, "#0f3d4a", .28))}/><circle cx="-6" cy="-48" r="10" ${c(mix(l, "#fff3a0", .4))}/><circle cx="6" cy="-28" r="2.500" ${c(b)}/><circle cx="-14" cy="-26" r="2.500" ${c(b)}/>`,
  bush: (l, b) => `<path d="M-22 0c-4-18 12-22 16-16 4-12 22-8 20 2 10 0 10 12 6 14z" ${c(l)}/><circle cx="-10" cy="-8" r="3" ${c(b)}/><circle cx="4" cy="-14" r="3" ${c(b)}/><circle cx="12" cy="-5" r="3" ${c(b)}/>`,
  pine: l => `<path d="M-3 0h6v-10h-6z" ${c("#6a4a3c")}/><path d="M0-70C6-52 14-46 18-42H8c6 10 12 14 18 18H10c6 8 12 11 20 14-18 6-42 6-60 0 8-3 14-6 20-14h-16c6-4 12-8 18-18h-10c4-4 12-10 18-28z" ${c(l)}/><path d="M0-70C6-52 14-46 18-42H8c6 10 12 14 18 18H10c6 8 12 11 20 14-10 4-20 5-30 5z" ${c(mix(l, "#0f2d4a", .3))}/>`,
  palm: (l, b) => `<path d="M-3 0c2-22 2-36 8-54l5 1C6-36 6-20 5 0z" ${c("#a87442")}/><path d="M8-54c-16-14-32-6-36 8 12-8 22-8 36-8zM8-54c-8-18-26-22-34-14 14 0 22 6 34 14zM8-54c16-14 32-6 36 8-12-8-22-8-36-8zM8-54c6-18 24-22 32-14-12 0-20 6-32 14z" ${c(l)}/><circle cx="6" cy="-49" r="4" ${c(b)}/><circle cx="12" cy="-50" r="4" ${c(b)}/>`,
  cactus: (l, b) => `<path d="M-6 0v-44a6 6 0 0 1 12 0v14h6v-12a4 4 0 0 1 8 0v20H6V0zM-6-16h-14v-16a4 4 0 0 1 8 0v8h6z" ${c(l)}/><circle cy="-50" r="5" ${c(b)}/>`,
  rock: l => `<path d="M-24 0l6-20 14-10 16 6 12 24z" ${c("#a99a92")}/><path d="M-4-30l16 6 12 24H6z" ${c("#7f7478")}/>`,
  shroom: (l, b) => `<path d="M-5 0c2-14 2-24 0-34h10c-2 10-2 20 1 34z" ${c("#efe0d8")}/><path d="M-28-30c2-22 18-30 28-30s26 8 28 30c-18 7-38 7-56 0z" ${c("#8f6fd0")}/><circle cx="-10" cy="-42" r="5" ${lit(b, b)}/><circle cx="8" cy="-48" r="4" ${lit(b, b)}/><circle cx="14" cy="-36" r="3.500" ${lit(b, b)}/>`,
  dead: l => `<path d="M-5 0c3-20 2-34-10-50l6-2c4 6 8 12 9 18 2-12 6-22 14-32l5 4c-8 12-12 24-13 36l10-10 4 4C10-28 5-18 7 0z" ${c("#4a2438")}/>`
};
const MARK = { // the big shape on the skyline
  spire: l => `<path d="M560 300l8-170 10-44 10 44 8 170z" ${c("#6f9aa0")}/><path d="M578 86l10 44 8 170h-18z" ${c("#4c7c88")}/><path d="M552 190h52l-5 12h-42zM556 142h44l-5 10h-34z" ${c("#4c7c88")}/><circle cx="578" cy="82" r="9" ${lit("#fff6c8", "#7ff0ff")}/><circle cx="578" cy="82" r="22" ${lit("#fff6c860", "#7ff0ff40")}/>`,
  ruin: l => `<path d="M520 300v-96c0-40 30-62 52-62s52 22 52 62v96h-26v-92c0-22-14-34-26-34s-26 12-26 34v92z" ${c("#8fae9c")}/><path d="M598 300v-92c0-22-14-34-26-34v-32c22 0 52 22 52 62v96z" ${c("#6a8f86")}/><path d="M516 212c10 8 20 2 24 14 4 10-4 18-2 30-10-8-18-18-22-44z" ${c("#4f9a52")}/>`,
  mesa: l => `<path d="M470 300l16-96 20-8h78l18 12 20 92z" ${c(mix(l, "#8a3b2a", .3))}/><path d="M584 196l18 12 20 92h-52l-6-104z" ${c(mix(l, "#5f2a35", .42))}/><path d="M640 300l10-58 14-6h42l12 64z" ${c(mix(l, "#8a3b2a", .22))}/>`,
  peak: l => `<path d="M440 300L560 90l46 70 30-34 110 174z" ${c("#8fb4d6")}/><path d="M560 90l46 70 30-34 110 174H590c-20-60-10-120-30-210z" ${c("#6a92bd")}/><path d="M560 90l-42 74 18-8 12 16 14-14 12 20 14-22 18 4zM636 126l-20 24 12 2 8 12 8-12 14 4z" ${lit("#ffffff", "#cfe3ff")}/>`,
  falls: l => `<path d="M480 300c0-70 10-110 30-124 30-18 60 4 90-6 40-12 70 10 80 130z" ${c("#4fa08a")}/><path d="M600 170c40-12 70 10 80 130h-60z" ${c("#35806f")}/><path d="M556 176c2 40-4 80-6 124h34c-4-40-2-84 0-126-10 3-18 3-28 2z" ${lit("#eafffb", "#9fe6f0")}/>`,
  volcano: l => `<path d="M430 300c50-30 80-90 104-150h52c26 60 60 120 124 150z" ${c("#8a3a55")}/><path d="M586 150c26 60 60 120 124 150H580z" ${c("#642843")}/><path d="M534 150h52c2 16-8 14-8 34 0 24-8 30-10 10-2-14-8-10-10 4-4 26-12 10-10-10 2-18-14-20-14-38z" ${lit("#ffcf3f", "#ff9a2e")}/><circle cx="560" cy="120" r="18" ${c("#e9a0a0")}/><circle cx="584" cy="98" r="24" ${c("#f0b5ab")}/><circle cx="552" cy="84" r="15" ${c("#f7c9ba")}/>`
};
const float = (x, y, s, l) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0c-4 14 10 18 16 34 6 14 14 20 20 30 8-14 10-22 22-32 10-10 24-16 22-32z" ${c("#9a7f78")}/><path d="M0 0h40c2 16-12 22-22 32-12 10-14 18-22 32z" ${c("#74606a")}/><path d="M-44 0c6-12 24-12 32-10 14-6 48-4 56 10-20 8-70 8-88 0z" ${c(l)}/></g>`;
const ridge = (r, y, h, n) => { let d = `M0 ${y + r() * h}`; const w = 800 / n; for (let i = 0; i < n; i++) { const x = i * w, b = y + r() * h; d += `S${(x + w * .6).toFixed()} ${b.toFixed()} ${(x + w).toFixed()} ${(y + r() * h).toFixed()}`; } return d + "V420H0z"; };
let uid = 0;
export function scene(region, { front = "", seed = 7 } = {}) {
  const L = LAND[region] ?? LAND.Springlands, r = rnd(seed * 131 + (region?.length ?? 3) * 977), id = "sky" + ++uid, stop = h => `stop-color:light-dark(${h},${mix(dusk(h), "#1d2f6b", .25)})`;
  const row = (n, y, s, tint) => Array.from({ length: n }, (_, i) => { const k = L.plants[i % 3], z = s * (.8 + r() * .5); return `<g transform="translate(${((i + .15 + r() * .7) * 800 / n).toFixed()} ${(y + r() * 14).toFixed()}) scale(${(r() < .5 ? -z : z).toFixed(2)} ${z.toFixed(2)})">${PLANT[k](tint ? mix(L.leaf, L.far, tint) : L.leaf, L.bloom)}</g>`; }).join("");
  const stars = Array.from({ length: 34 }, () => `<circle cx="${(r() * 800).toFixed()}" cy="${(r() * 190).toFixed()}" r="${(.8 + r() * 1.6).toFixed(1)}" ${lit("#ffffff00", "#fff6d8")}/>`).join("");
  return `<svg class="scene" viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop style="${stop(L.sky[0])}"/><stop offset=".72" style="${stop(L.sky[1])}"/></linearGradient></defs><rect width="800" height="420" fill="url(#${id})"/>${stars}
  <g class="sun"><circle cx="470" cy="104" r="62" ${lit("#ffffff38", "#fff6d812")}/><circle cx="470" cy="104" r="34" ${lit("#fff3c0", "#f4ecd2")}/><circle cx="484" cy="96" r="29" ${lit("#ffffff00", mix(dusk(L.sky[0]), "#1d2f6b", .25))}/></g>
  <g ${lit("#ffffffb8", "#ffffff14")}><path d="M90 96c4-16 26-18 32-6 10-10 30-4 30 8 14 0 16 14 4 16H84c-14-2-10-18 6-18zM640 70c4-14 22-16 28-4 10-8 26-2 26 8 12 0 12 12 2 14h-62c-12-2-8-18 6-18z"/></g>
  ${float(250, 150, .6, L.mid)}${float(700, 150, .42, L.far)}
  <path d="${ridge(r, 205, 46, 6)}" ${c(L.far)}/>${MARK[L.mark](L.mid)}
  <path d="${ridge(r, 262, 24, 5)}" ${lit("#ffffff88", "#9fc4ff24")}/><path d="${ridge(r, 276, 26, 4)}" ${c(L.mid)}/>${row(9, 300, .62, .25)}
  <path d="${ridge(r, 322, 22, 5)}" ${lit("#ffffff55", "#9fc4ff1c")}/><path d="${ridge(r, 336, 26, 3)}" ${c(L.near)}/>${row(6, 372, 1.050, 0)}${front}</svg>`;
}
// The Flame Altar on the home screen; its flame grows with the player's Flame level.
export const altar = lv => `<g transform="translate(400 392)"><path d="M-120 40c0-34 30-50 60-52H60c34 2 60 18 60 52z" ${c("#7d8f86")}/><path d="M-60-12H60l10 16H-70z" ${c("#a9b8a6")}/><path d="M-34-12l-8-28h84l-8 28z" ${c("#6a7c7a")}/><path d="M-46-40h92l-6-12h-80z" ${c("#c4cdb4")}/><circle cy="-${74 + lv * 2}" r="${48 + lv * 7}" fill="#ffd98a" opacity=".22"/><g transform="translate(0 -50) scale(${(.72 + lv * .075).toFixed(2)})"><g class="burn"><path d="M0 0c-26 0-38-18-36-38C-34-58-14-64-12-92c14 8 20 20 20 32 6-4 8-10 8-18 14 12 22 26 20 42C34-14 22 0 0 0z" fill="#ff5b2e"/><path d="M0-2c-18 0-26-12-24-26 2-14 14-20 16-38 12 10 14 20 14 28 4-2 6-6 6-10 8 8 12 16 12 24C22-10 14-2 0-2z" fill="#ff9d2e"/><path d="M0-4c-10 0-15-7-14-16 1-8 9-13 11-24 9 8 17 16 17 26 0 9-5 14-14 14z" fill="#ffe27a"/></g></g></g>`;
// Wick, the little flame who reads out the tips
export const wick = `<svg class="wick" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 70C14 70 5 58 7 43 9 29 23 25 24 4c11 6 16 15 16 24 4-3 6-7 6-13 9 9 13 19 12 29C57 60 48 70 32 70z" fill="#ff5b2e"/><path d="M32 67c-12 0-19-8-18-19 1-10 11-14 13-28 9 7 11 15 11 21 3-1 5-4 5-8 6 6 8 11 8 17 0 11-8 17-19 17z" fill="#ffb02e"/><path d="M32 66c-8 0-13-5-13-12 0-8 7-12 10-20 9 6 16 12 16 20s-5 12-13 12z" fill="#ffe88f"/><g class="eyes" fill="#4a1a10"><ellipse cx="25" cy="50" rx="3" ry="4"/><ellipse cx="39" cy="50" rx="3" ry="4"/></g><path d="M28 57c2 3 6 3 8 0" fill="none" stroke="#4a1a10" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="56" r="2.500" fill="#ff8f6b"/><circle cx="44" cy="56" r="2.500" fill="#ff8f6b"/></svg>`;
export const head = (title, sub, region = "Springlands", extra = "") => `<header class="top">${scene(region)}<div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}${extra}</div></header>`;
