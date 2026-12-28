"""Makes the game-style map, the height lines and the exact resource spots.

  python3 -I tools/build_map.py MAP_PROJECT_FOLDER

MAP_PROJECT_FOLDER is a copy of the Enshrouded Interactive Map project (see README, "Where the data comes
from"); only app/public/gpu/baseHeight.bin and app/public/find/ are read. Run it after build_data.py.
Writes img/gamemap.jpg, data/height.bin and data/spots.json. Needs numpy and Pillow.
"""
import gzip, json, pathlib, re, sys
import numpy as np
from PIL import Image

SRC = pathlib.Path(sys.argv[1]) / "app/public"; OUT = pathlib.Path(__file__).resolve().parent.parent
N, SEA = 1280, 567.0                              # one map unit = 8 m; the sea bed is flat at 567 m
h = np.fromfile(SRC / "gpu/baseHeight.bin", "<u2").reshape(N, N).astype(np.float32) / 65535 * 4096
h[:314, :302] = np.median(h[h < 580])             # that "island" is where the game keeps dungeon interiors
h = np.maximum(h, SEA)

# --- heights for the phone: half metres above the sea bed, as differences along each row, gzipped --
q = np.round((h - SEA) * 2).astype(np.int32)
d = np.diff(q, axis=1, prepend=0); z = np.where(d < 0, -2 * d - 1, 2 * d).astype(np.uint16)
(OUT / "data/height.bin").write_bytes(gzip.compress((z >> 8).astype(np.uint8).tobytes() + (z & 255).astype(np.uint8).tobytes(), 9, mtime=0))

# --- the picture: brown low, pale high, like the map in the game. Drawn here, no game art ---------
S = 2560
H = np.array(Image.fromarray(h).resize((S, S), Image.BICUBIC))
RAMP = [(567, 47, 53, 58), (585, 60, 57, 53), (640, 74, 64, 53), (700, 92, 80, 65), (760, 112, 100, 81), (840, 136, 126, 103), (920, 153, 147, 122),
        (1000, 167, 164, 140), (1200, 176, 175, 153), (1650, 200, 201, 186)]
r = np.array(RAMP, np.float32)
img = np.stack([np.interp(H, r[:, 0], r[:, c]) for c in (1, 2, 3)], -1)
gy, gx = np.gradient(H)
img *= np.clip(1 - (gx + gy) * .012, .78, 1.16)[..., None]
lv = np.floor((H - .01) / 32); edge = np.zeros_like(lv, bool)
edge[:, 1:] |= lv[:, 1:] != lv[:, :-1]; edge[1:] |= lv[1:] != lv[:-1]
img[edge & (H > SEA + 4)] *= .72
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT / "img/gamemap.jpg", quality=80, progressive=True)

# --- exact spots: [x * 10, y * 10, amount, in the open?, metres below ground] per spot ------------
items = json.load(open(OUT / "data/items.json"))["items"]
slug = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-")
key = {}
for k, v in items.items(): key.setdefault(slug(v["n"]), k)

def merge(rows, near):
    """Joins spots closer than `near` map units, keeping the place of the best one."""
    out, grid = [], {}
    for x, y, n, o, d in sorted(rows, key=lambda a: (-a[3], a[4] > 5, -a[2])):
        c = (int(x // near), int(y // near))
        hit = next((s for i in (-1, 0, 1) for j in (-1, 0, 1) for s in grid.get((c[0] + i, c[1] + j), ())
                    if (s[0] - x) ** 2 + (s[1] - y) ** 2 < near ** 2 and abs(s[4] - d) < 25), None)
        if hit: hit[2] += n
        else: out.append([x, y, n, o, d]); grid.setdefault(c, []).append(out[-1])
    return out

spots = {}
ok = lambda x, y: 0 <= x < N and 0 <= y < N and not (x < 302 and y < 314)
for f in sorted((SRC / "find/ore").glob("*.json")):          # [x, z, blocks, blocks in the open, depth, height]
    k = key.get(f.stem)
    if not k: continue
    rows = [(a[0] / 8, (10240 - a[1]) / 8, a[2], int(a[3] > 0), a[4]) for a in json.load(open(f)) if a[2] >= 5]
    spots[k] = merge([a for a in rows if ok(*a[:2])], 2)
for f in sorted((SRC / "find/gather").glob("*.json")):       # [x, z, one or more [x, z, height]]
    k = key.get(f.stem)
    if not k or k in spots or items[k]["g"] not in (0, 5, 7, 9, 10): continue
    rows = []
    for a in json.load(open(f)):
        at = a[-1] if isinstance(a[-1], list) else [a[0], a[1], None]
        for px, pz, alt in at if isinstance(at[0], list) else [at]:
            x, y = px / 8, (10240 - pz) / 8
            if not ok(x, y): continue
            under = float(h[int(y), int(x)]) - alt if alt else 0   # the height grid is coarse, so small gaps mean nothing
            rows.append((x, y, 1, 1, int(under) if under > 15 else 0))
    rows = merge(rows, 3)
    if 3 <= len(rows) <= 1500: spots[k] = rows                # past that it simply grows everywhere
spots = {k: [int(z) for x, y, n, o, d in v for z in (round(x * 10), round(y * 10), n, o, d)] for k, v in spots.items() if v}
(OUT / "data/spots.json").write_text(json.dumps(spots, separators=(",", ":")))
print(len(spots), "resources", sum(len(v) for v in spots.values()) // 5, "spots")
for f in ("img/gamemap.jpg", "data/height.bin", "data/spots.json"): print(f, (OUT / f).stat().st_size // 1024, "KB")
