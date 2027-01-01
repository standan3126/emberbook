"""Makes the item pictures, and who drops what, where creatures live and which chests hold what.

  python3 -I tools/build_finds.py MAP_PROJECT_FOLDER

MAP_PROJECT_FOLDER is a copy of the Enshrouded Interactive Map project (see README, "Where the data comes
from"); only app/public/ is read. Run it after build_data.py and build_map.py.
Writes data/finds.json, data/icons.json and img/icons.bin. Needs numpy and Pillow.
"""
import io, json, pathlib, re, sys
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor

SRC = pathlib.Path(sys.argv[1]) / "app/public"; OUT = pathlib.Path(__file__).resolve().parent.parent
N, SEA = 1280, 567.0
h = np.fromfile(SRC / "gpu/baseHeight.bin", "<u2").reshape(N, N).astype(np.float32) / 65535 * 4096
load = lambda f: json.load(open(f))
items, index, drops = load(OUT / "data/items.json")["items"], load(SRC / "find/index.json"), load(SRC / "drops.json")
slug = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-")
slug2 = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")           # some files write an apostrophe as a dash
key = {}
for k, v in items.items():
    for s in (slug(v["n"]), slug2(v["n"])): key.setdefault(s, k)
item = lambda s: key.get(s) or key.get(s.removesuffix("-drop"))

def place(x, z, alt):                                                         # game metres -> map units, and metres below ground
    x, y = x / 8, (10240 - z) / 8
    if not (0 <= x < N and 0 <= y < N) or x < 302 and y < 314: return None    # that corner holds the dungeon interiors
    under = float(h[int(y), int(x)]) - alt if alt else 0                      # the height grid is coarse, small gaps mean nothing
    return x, y, int(under) if under > 15 else 0

def merge(rows, near=3):                                                      # joins creatures standing together into one spot
    out, grid = [], {}
    for x, y, d in sorted(rows, key=lambda a: a[2]):
        c = (int(x // near), int(y // near))
        hit = next((s for i in (-1, 0, 1) for j in (-1, 0, 1) for s in grid.get((c[0] + i, c[1] + j), ())
                    if (s[0] - x) ** 2 + (s[1] - y) ** 2 < near ** 2 and abs(s[4] - d) < 25), None)
        if hit: hit[2] += 1
        else: out.append([x, y, 1, 1, d]); grid.setdefault(c, []).append(out[-1])
    return sorted(out, key=lambda s: (s[4] > 15, -s[2]))

# --- creatures: [x * 10, y * 10, how many, 1, metres below ground] per spot, like data/spots.json ---
mobs, mi = [], {}
for s, m in index["spawns"].items():
    rows = load(SRC / f"find/spawns/{s}.json"); at = [p for p in (place(*r[:3]) for r in rows) if p]
    mi[s] = len(mobs); mobs.append({"n": m["en"], "k": s, **({"b": 1} if m["boss"] else {}), **({"in": len(rows) - len(at)} if len(at) < len(rows) else {}),
                                    "s": [z for x, y, n, o, d in merge(at) for z in (round(x * 10), round(y * 10), n, o, d)]})

# --- drops: the creature an item is named after first, then the ones with the shortest loot lists ---
bare = lambda n: set(re.findall(r"[a-z]{3,}", n.lower().replace("'", ""))) - {"head"}
def rank(k, b):
    a, c, hint = bare(items[k]["n"]), bare(mobs[mi[b]]["n"]), bare(items[k].get("h", ""))
    return (not c <= a, not a <= c, -len(c & hint), len(drops["mobs"].get(b, [])), b)
who = {}
for d in drops["items"].values():
    k = item(pathlib.Path(d["img"]).stem)
    if not k: print("drop without an item:", d["img"]); continue
    who[k] = sorted((b for b in d["by"] if b in mi), key=lambda b: rank(k, b))
for k, v in items.items():                                                    # a trophy comes from the creature it is named after
    if v["g"] == 0 and v["n"].endswith(" Head"):
        own = [b for b in mi if bare(v["n"]) <= bare(mobs[mi[b]]["n"]) and len(bare(mobs[mi[b]]["n"]) - bare(v["n"])) <= ("armored" in b)]
        if own: who[k] = sorted(own, key=lambda b: rank(k, b))
who = {k: [mi[b] for b in v] for k, v in who.items() if v}

# --- chests: most items share one of a few dozen lists ---------------------------------------------
KIND = ["wood", "silver", "gold"]; chests, ci, lists, li, holds = [], {}, [], {}, {}
for s, c in index["chests"].items():
    k = key.get(slug(c["en"])) or item(s)
    if not k: print("chest item without an item:", s); continue
    ids = set()
    for r in load(SRC / f"find/chests/{s}.json"):
        p = place(r[0], r[1], r[3])
        if not p: continue
        q = (round(p[0] * 10), round(p[1] * 10), KIND.index(r[2]), r[6] or 0, p[2])
        if q not in ci: ci[q] = len(ci); chests.extend(q)
        ids.add(ci[q])
    if not ids: continue
    t = tuple(sorted(ids)); li.setdefault(t, len(li)); holds.setdefault(k, li[t])
lists = [[b - a for a, b in zip((0, *t), t)] for t in li]                      # steps between numbers, which pack smaller
FISH = "Shimmerfin Silverback Lakehopper Stripetail Whiskerfin Sunscale Shadowtail Crimsonback Emberfin Waveleaper Yellowfin Cinderscale Shockfin Thornridge Specklefin"
fish = [key[slug(n)] for n in FISH.split()]
(OUT / "data/finds.json").write_text(json.dumps({"mobs": mobs, "drops": who, "chests": chests, "lists": lists, "holds": holds, "fish": fish}, separators=(",", ":")))

# --- pictures: every one in a single file, so a phone saves them in one go --------------------------
blob, at, want = io.BytesIO(), {}, {}
def add(name, files):
    f = next((f for f in files if f.exists()), None)
    if not f: return print("no picture:", name)
    want.setdefault(f, []).append(name)
def pack(f):
    b = io.BytesIO(); Image.open(f).convert("RGBA").save(b, "WEBP", quality=70, alpha_quality=70, method=6); return b.getvalue()
for k, v in items.items():
    s, s2 = slug(v["n"]), slug2(v["n"])
    add(k, [SRC / d / f"{x}{e}.webp" for d in ("et/items", "items") for x in (s, s2) for e in ("", "-drop")])   # et/ is twice the size
for m in mobs: add("m." + m["k"], [SRC / index["spawns"][m["k"]]["img"]])
with ThreadPoolExecutor(4) as pool:
    for names, b in zip(want.values(), pool.map(pack, want)):
        for n in names: at[n] = [blob.tell(), len(b)]
        blob.write(b)
(OUT / "img/icons.bin").write_bytes(blob.getvalue()); (OUT / "data/icons.json").write_text(json.dumps(at, separators=(",", ":")))
print(len(mobs), "creatures,", len(who), "dropped items,", len(holds), "chest items in", len(lists), "lists,", len(at), "pictures")
for f in ("data/finds.json", "data/icons.json", "img/icons.bin"): print(f, (OUT / f).stat().st_size // 1024, "KB")
