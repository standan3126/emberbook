"""Turns the raw game export into the small files Emberbook ships in data/.

  python3 -I tools/build_data.py RAW_FOLDER

RAW_FOLDER holds game.json, height.png, shroud_levels.png and blockcolors.json (see README, "Where the
data comes from"). You only need this after a big game patch, when someone has published a newer export.
"""
import collections, json, pathlib, re, sys
import numpy as np
from PIL import Image, ImageFilter

RAW = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent
g = json.load(open(RAW / "game.json"))
I, W, R = g["items"], g["workshops"], g["recipes"]
RAR = ["Common", "Uncommon", "Rare", "Epic", "Legendary"]
GROUPS = ["Materials", "Blocks", "Weapons", "Armor", "Shields, rings & bags", "Food & potions", "Furniture & stations",
          "Seeds & plants", "Tools", "Spells & ammo", "Terrain", "Animals", "Gems & collectibles"]

def group(v):
    c, l, sl = v["c"], v.get("l") or "", v.get("st", {}).get("sl") or ""
    if l in ("Survivor", "Villager", "Crafting Assistant"): return None
    if sl in ("BlueprintMaterial_Default", "BlueprintMaterial_Roof"): return "Blocks"
    if sl in ("TerrainMaterial", "OvergrowthMaterial"): return "Terrain"
    if l in ("Seedlings", "Plants"): return "Seeds & plants"
    if "Farm Animal" in l or l == "Pet" or c == "AnimalFood": return "Animals"
    if c == "BuildTools": return "Tools" if l == "Tools" else "Furniture & stations"
    if c == "Weapons": return "Weapons"
    if c == "Equipment": return "Armor" if sl.startswith("Armour_") and sl != "Armour_Ring" else "Shields, rings & bags"
    if c == "Ammunition": return "Spells & ammo"
    if c == "Consumables": return "Food & potions"
    if c in ("Tools", "FishingRod", "Instrument"): return "Tools"
    if c in ("Collectibles", "WeaponGem", "Currency"): return "Gems & collectibles"
    if c == "Materials": return "Materials"
    return None                                   # blueprints: internal

SLOTS = {"Tiny Chest": 16, "Small Chest": 24, "Medium Chest": 32, "Large Chest": 40, "Huge Chest": 56, "Small Magic Chest": 24,
         "Medium Magic Chest": 32, "Large Magic Chest": 40, "Huge Magic Chest": 56, "Enormous Magic Chest": 72}
clean = lambda s: re.sub(r"\n{2,}", "\n", re.sub(r"%k|\[key\]", "the action key", s or "")).strip()

# --- merge the same thing listed once per level -------------------------------------------------
made = {o[0] for r in R for o in r["o"]}
bags = collections.OrderedDict()
for k, v in I.items():
    if "Outdated" in (v.get("d") or "") or not group(v): continue
    bags.setdefault((v["n"], group(v)), []).append(k)
remap, items = {}, {}
for (n, grp), ks in bags.items():
    ks.sort(key=lambda k: (k not in made, k not in g["gather"], -len(json.dumps(I[k]))))
    p, v = ks[0], I[ks[0]]
    st = v.get("st", {})
    for k in ks: remap[k] = p
    it = {"n": n, "g": GROUPS.index(grp), "r": RAR.index(v["r"]) if v["r"] in RAR else 0}
    d = clean(v.get("d"))
    if d: it["d"] = d
    for a, b in (("h", "h"), ("s", "s")):
        x = next((I[k][a] for k in ks if I[k].get(a)), None)
        if x: it[b] = x
    if v.get("l") and len(v["l"]) < 30: it["l"] = v["l"]
    lvs = sorted({tuple(I[k]["st"]["lv"]) for k in ks if I[k].get("st", {}).get("lv")})
    if lvs: it["lv"] = [min(a for a, _ in lvs), max(b for _, b in lvs)]
    lc = sorted({c for k in ks for c in I[k].get("lc", [])})
    if lc: it["lc"] = lc
    vals = [x for x in st.get("v", []) if x[0] not in ("Item Level",)]
    cf = [x for x in vals if x[0].startswith("Comfort - ")]
    if cf: it["cf"] = [cf[0][0][10:].replace("Category ", ""), int(re.sub(r"\D", "", cf[0][1]) or 0)]
    vals = [x for x in vals if not x[0].startswith("Comfort - ")]
    if vals: it["v"] = vals
    if st.get("pk"): it["pk"] = st["pk"]
    if st.get("dm"): it["dm"] = [re.sub(r"([a-z])([A-Z])", r"\1 \2", x.split("=")[0]).lower() for x in st["dm"]]
    if st.get("wt"): it["wt"] = st["wt"]
    if st.get("al") and st["al"] != "None": it["al"] = st["al"]
    if (st.get("sl") or "").startswith("Armour_"): it["sl"] = {"Head": "Head", "Feet": "Feet", "UpperBody": "Chest", "LowerBody": "Legs", "Arms": "Hands", "Ring": "Ring"}[st["sl"][7:]]
    elif st.get("sl") == "BlueprintMaterial_Roof": it["sl"] = "Roof"
    if n in SLOTS and grp == "Furniture & stations": it["ch"] = SLOTS[n]
    for f in ("rz", "uw", "sh"):
        if v.get(f): it[f] = v[f]
    items[p] = it

# --- crafting -----------------------------------------------------------------------------------
stations, sidx = [], {}
SPECIAL = {"00000000": "By hand", "fd28ca06": "Upgrade in place", "3a065d70": "Overcooking on a fire"}
NPC_NAME = {"Alchemist": "Balthazar", "Blacksmith": "Oswald Anders", "Carpenter": "Cade Hawthorn", "Hunter": "Athalan Skree", "Farmer": "Emily Fray",
            "Collector": "Alden Crowley", "Bard": "Valory", "Lunar New Year Trader": "Mei-Yin Chen", "Barber": "Elio Ricci",
            "Fisher": "Captain Melville Fontane", "Ancient Researcher": "Loraine Crim"}
def station(w):
    n = SPECIAL.get(w) or W.get(w, {}).get("n", "Other station")
    if n not in sidx: sidx[n] = len(stations); stations.append({"n": n, **({"p": NPC_NAME[n]} if n in NPC_NAME else {})})
    return sidx[n]
def unlock(u):
    out = []
    def walk(x):
        if not x: return
        for c in x.get("c", []): walk(c)
        t = x.get("t")
        if t and re.match(r"(Pick up|Reach player|Raise the|Rescue|Build \d)", t) and t not in out: out.append(t)
    walk(u)
    out.sort(key=lambda t: (t.startswith("Pick up"), ))
    return out[:4]
cats = {k: [remap[x] for x in v if x in remap] for k, v in g["categories"].items()}
basalt = next(k for k, v in items.items() if v["n"] == "Basalt"); cats["b053f0f1"].append(basalt)   # Patch #2
CN = {"ee5ae93f": "Any wood", "b053f0f1": "Any stone", "3eba025e": "Any plant fiber", "33311b69": "Any sand", "4da53a1c": "Any dirt", "eff74a47": "Any milk"}
cats = {k: {"n": CN.get(k) or " or ".join(items[i]["n"] for i in v[:3]) + ("…" if len(v) > 3 else ""), "i": v} for k, v in cats.items() if v}
# two fishing rod recipes ask for a group the export leaves empty; it can only be another rod
for k in ("228e3695", "8a07f214"): cats[k] = {"n": "Another fishing rod (check in game which)", "i": [remap[i] for i, v in I.items() if v["c"] == "FishingRod" and i in remap]}
recipes, seen = [], set()
for r in R:
    if not r["o"] or r["o"][0][0] not in remap: continue
    ing = [["@" + i[4:] if i.startswith("cat:") else remap.get(i), q] for i, q in r["i"]]
    if not ing or any(i is None for i, _ in ing): continue
    o = r["o"][0]; src = I[o[0]].get("st", {}).get("lv")
    x = {"o": remap[o[0]], "q": o[1], "w": station(r["w"]), "i": ing}
    if r["p"]:
        ps = list(dict.fromkeys(W[p]["n"] for p in r["p"] if p in W))
        if ps: x["p"] = ps
    if r["t"]: x["t"] = r["t"]
    u = unlock(r["u"])
    if u: x["u"] = u
    if src and len(set(map(str, (I[k].get("st", {}).get("lv") for k in bags[(I[o[0]]["n"], group(I[o[0]]))])))) > 1: x["lv"] = src[0]
    key = json.dumps([x["o"], x["w"], x["i"], x["q"]])
    if key in seen: continue
    seen.add(key); recipes.append(x)

# Patch #2 (1 Dec 2026) raised food ingredients to 100 per stack; the export is from November
cook = {"Kitchen", "Cooking Station", "Seafood Grill", "Mill", "Butter Churn", "Oven", "Roaster", "Coffee Brewer"}
for r in recipes:
    if stations[r["w"]]["n"] in cook:
        for i, _ in r["i"]:
            for k in ([i] if i[0] != "@" else cats[i[1:]]["i"]):
                if items[k].get("s") == 20: items[k]["s"] = 100; items[k]["p2"] = 1

# --- blocks: colour and texture -----------------------------------------------------------------
col = json.load(open(RAW / "blockcolors.json"))
def tex(n):
    n = n.lower()
    for t, ws in (("glow", ("luminescent", "beacon")), ("brick", ("brick", "citywall", "city wall")), ("timber", ("timbered",)), ("thatch", ("straw", "fiber", "leaf", "plaited")),
                  ("wood", ("wood", "bamboo")), ("metal", ("iron", "copper", "bronze", "metal block", "gold")), ("cloth", ("carpet",)),
                  ("polish", ("polished", "marble", "refined stone", "refined sand", "obsidian", "moonstone", "starlight", "ancient", "tomb"))):
        if any(w in n for w in ws): return t
    return "stone"
for k, v in items.items():
    if v["g"] == 1: v["c"] = col[k] if k in col else "#777777"; v["tx"] = "shingle" if v.get("sl") == "Roof" and tex(v["n"]) != "thatch" else tex(v["n"])

# --- map ----------------------------------------------------------------------------------------
reg = g["regions"]
def region(x, y):
    cx, cy = int(x // 16), int(y // 16); best = None
    for d in range(0, 6):
        for dx in range(-d, d + 1):
            for dy in range(-d, d + 1):
                a, b = cx + dx, cy + dy
                if 0 <= a < 80 and 0 <= b < 80 and reg["cells"][b * 80 + a] != "0": return ord(reg["cells"][b * 80 + a]) - 49
    return -1
TY = collections.OrderedDict()
def typ(name, fam): return TY.setdefault(name, [len(TY), fam])[0]
FAM = {"Ancient Spire": "Travel", "Save Point": "Travel", "Return Beacon": "Travel", "Place": "Places", "Other": "Places", "Dungeon": "Dungeons", "Cave": "Dungeons",
       "Shroud Lair": "Dungeons", "Mine": "Resources", "Boss": "Enemies", "Enemy Camp": "Enemies", "Shroud Root": "Skill points", "Elixir Well": "Skill points",
       "Flame Shrine": "Upgrades", "Gem Forge": "Upgrades"}
pts = []
for p in g["poi"]:
    if p.get("in"): continue
    c, k, n = p["c"], p.get("k"), p["t"]
    if c == "chest": t = typ({"Wood": "Wood chest", "Silver": "Silver chest", "Gold": "Gold chest", "Sarcophagus": "Sarcophagus", "Shell": "Shell chest"}.get(k, "Wood chest"), "Chests")
    elif c == "label":
        if k == "Place" and "Obelisk" in n: t = typ("Ancient Obelisk", "Skill points")
        elif "Vault —" in n: t = typ("Survivor vault", "Places")
        else: t = typ("Named place" if k in ("Place", "Other") else k, FAM.get(k, "Places"))
    elif c == "lore": t = typ("Journal page", "Collectibles")
    elif c == "special": t = typ("Unique item", "Collectibles")
    elif c == "updraft": t = typ("Updraft", "Travel")
    elif c == "fish": t = typ("Fishing spot", "Resources"); n = "Fishing spot (" + (k or "").lower() + ")"
    else: continue
    row = [round(p["x"], 1), round(p["y"], 1), t, n if c != "chest" else 0, p.get("lv") or 0]
    u = [remap[i] for i in p.get("sp", []) + ([p["i"]] if p.get("i") else []) if i in remap]
    if u: row.append(u)
    pts.append(row)
levels = collections.defaultdict(list)
for x, y, t, n, lv, *_ in pts:
    if lv: levels[region(x, y)].append(lv)
regions = [{"n": n, "lv": [int(np.percentile(levels[i], 10)), int(np.percentile(levels[i], 90))] if levels[i] else None} for i, n in enumerate(reg["names"])]
gather = collections.defaultdict(dict)
for k, a in g["gather"].items():
    if k not in remap: continue
    for j in range(0, len(a), 4):
        c = gather[remap[k]].setdefault((a[j], a[j + 1]), [0, 0]); c[0] += a[j + 2]; c[1] = max(c[1], a[j + 3])
gather = {k: [z for (x, y), (n, lv) in sorted(v.items(), key=lambda q: -q[1][0])[:110] for z in (x, y, n, lv)] for k, v in gather.items()}

# ore veins sit in the terrain itself, so they come from a second export (raw/ore/*.json: x, z in metres, blocks)
veins = {}
for f in sorted((RAW / "ore").glob("*.json")):
    slug = f.stem
    if slug in ("active-mycelium-terrain", "twigs"): continue
    k = next((k for k, v in items.items() if re.sub(r"[^a-z0-9]+", "-", v["n"].lower().replace("'", "")) == slug), None)
    if not k: print("vein without an item:", slug); continue
    c = collections.Counter()
    for a in json.load(open(f)):
        x, y = a[0] / 8, (10240 - a[1]) / 8
        if 0 <= x < 1280 and 0 <= y < 1280 and not (x < 302 and y < 314): c[(int(x // 16), int(y // 16))] += 1
    if c: gather[k] = [z for (x, y), n in c.most_common(110) for z in (x, y, n, 0)]; items[k]["ve"] = 1

# --- people -------------------------------------------------------------------------------------
def at(name, nth=0):
    m = [p for p in g["poi"] if p["t"] == name and p["c"] == "label" and not p.get("in")]
    return m[nth] if m else None
need = collections.defaultdict(collections.Counter)
for r in recipes:
    for p in r.get("p", []): need[stations[r["w"]]["n"]][p] += 1
P = [  # name, role, kind, map label, where, how
 ("Oswald Anders", "Blacksmith", "craft", "Ancient Vault — Blacksmith", "Ancient Vault, north of the start", "Quest from the Flame. Rescuing him unlocks the Summoning Staff."),
 ("Balthazar", "Alchemist", "craft", "Ancient Vault — Alchemist", "Ancient Vault, west of the Springlands Spire", "Quest from the Flame."),
 ("Athalan Skree", "Hunter", "craft", "Ancient Vault — Hunter", "Ancient Vault, east of the Springlands Spire", "Quest “Hunter Becomes The Hunted”."),
 ("Emily Fray", "Farmer", "craft", "Ancient Vault — Farmer", "Ancient Vault, north of the Springlands Spire", "Quest from Athalan."),
 ("Cade Hawthorn", "Carpenter", "craft", "Ancient Vault — Carpenter", "Ancient Vault inside the Shroud, south-west of the Low Meadows Spire", "Quest from Balthazar."),
 ("Alden Crowley", "Collector", "craft", "@hall0", "Springlands Hollow Halls", "Finish the Hollow Halls. Quest from Balthazar."),
 ("Valory", "Bard", "craft", "Ancient Vault — Bard", "Sunken Ancient City, Blackmire", "Quest “Follow The Melody”."),
 ("Mei-Yin Chen", "Lunar New Year Trader", "craft", "Ring of Rot", "Near the Ring of Rot, Low Meadows", "Quest from Cade."),
 ("Captain Melville Fontane", "Fisher", "craft", "Ol' Captain's Rest", "Ol' Captain's Rest, Veilwater Basin", "Quest from the Flame."),
 ("Loraine Crim", "Ancient Researcher", "craft", "Cinder's Ascent", "Cinder's Cradle, far north", "Part of the Cinder's Cradle main quest: find her skeleton and interact with it."),
 ("Elio Ricci", "Barber", "craft", "Night Sanctum", "Elder's Night Sanctum", "Quest “Illuminate the Night”. Changes your hair and looks."),
 ("Rochelle Anders", "Blacksmith's assistant", "assist", "Fanning Ranch", "Fanning Ranch, Nomad Highlands", "Quest from Oswald."),
 ("Lady Leclair", "Alchemist's assistant", "assist", "Glennwood's End", "House cellar in Glennwood's End, Revelwood", "Quest “Dark Rites”."),
 ("Fenrig Mills, Jr.", "Farmer's assistant", "assist", "Wolf Cave", "Wolf Cave, Springlands", "Quest “Bring Back The Pure Souls”."),
 ("Galen Yager", "Hunter's assistant", "assist", "Draconian Vulture Nest", "Draconian Vulture Nest", "Kindlewastes quest line."),
 ("Aunt Braelyn", "Carpenter's assistant", "assist", "Hidden Temple", "On the altar in the Blackmire Hidden Temple", "Quest from Cade."),
 ("Nameless One", "Collector's assistant", "assist", None, "A Drak'Dal Temple in Veilwater Basin", "Quest “A Fellow Shepherd” from Alden."),
 ("Chester Loft", "Bard's assistant", "assist", None, "Jail cell in Cromville, Veilwater Basin", "Quest from Valory."),
 ("Robert Gibson", "Villager", "villager", "Lupa's Lair", "Lupa's Lair, Nomad Highlands", "South-west of Umber Hollow."),
 ("Gabrielle Fairburn", "Villager", "villager", "Surat's Rest", "Surat's Rest, just south of the marker", "Quest starts in the Nomad Highlands."),
 ("Hannah Reed", "Villager", "villager", "Fort Kelvin", "Fort Kelvin, Revelwood", "Finish the Fort Kelvin investigation."),
 ("Hugo Vanderhall", "Villager", "villager", "@sun", "A Sun Temple in the Kindlewastes", "Needs Kindlewastes access."),
 ("Kaori Conway", "Villager", "villager", "East Lapis", "East Lapis, south-west part of town", "Kindlewastes quest."),
 ("Marianne Reed", "Villager", "villager", "@vukah", "Vukah Ceremony Hill, Low Meadows", "Quest starts in the Springlands."),
 ("Gunther Galeforth", "Villager", "villager", 'Balefire Garrison "Windward"', "Balefire Garrison “Windward”", ""),
 ("Anton Godwin", "Villager", "villager", 'Gateway Outpost "Drifa"', "Gateway Outpost “Drifa”, Albaneve Summits", "Albaneve quest."),
 ("Oscar Godwin", "Villager", "villager", "Rothstep", "Rothstep, Albaneve Summits", "Albaneve quest."),
 ("Ramone Jones", "Villager", "villager", "Pikemead's Reach", "Pikemead's Reach, Revelwood", "Revelwood quest."),
]
people = []
for n, role, kind, lab, where, how in P:
    q = None
    if lab == "@hall0": q = g["halls"]["h"][0]
    elif lab == "@vukah": q = next(p for p in g["poi"] if p["t"] == "Vukah Ceremony Hill" and p["y"] > 1000)
    elif lab == "@sun": q = None
    elif n == "Aunt Braelyn": q = next(p for p in g["poi"] if p["t"] == "Hidden Temple" and p["y"] < 600)
    elif n == "Elio Ricci": q = next(p for p in g["poi"] if p["t"] == "Night Sanctum" and p.get("k") == "Other")
    elif lab: q = at(lab); assert q, lab
    e = {"n": n, "role": role, "k": kind, "at": where, "how": how}
    if q: e["x"], e["y"] = q["x"], q["y"]
    if role in need: e["need"] = [[a, b] for a, b in need[role].most_common()]
    if role in sidx: e["rec"] = sum(1 for r in recipes if r["w"] == sidx[role])
    people.append(e)

# --- skills, quests, collections ----------------------------------------------------------------
ids = [s["id"] for s in g["skills"]]; adj = collections.defaultdict(set)
for s in g["skills"]:
    for l in s["lk"]:
        if l in ids: adj[s["id"]].add(l); adj[l].add(s["id"])
skills = [{"id": s["id"], "n": s["n"], "d": clean(s["d"]), "t": {"Root": 0, "Attribute": 1, "PassiveSkill": 2, "ActiveSkill": 3}[s["ty"]], "c": s["c"], "m": s["mx"],
           "x": round(s["x"]), "y": round(s["y"]), "l": sorted(ids.index(a) for a in adj[s["id"]]), "a": s.get("ar") or "Centre", **({"w": s["wp"]} if s.get("wp") else {})} for s in g["skills"]]
quests = collections.OrderedDict()
for q in g["quests"]:
    e = quests.setdefault(q["n"], {"n": q["n"], "m": 0, "p": [], "rw": []})
    e["m"] |= int(bool(q["m"]))
    for p in q["p"]:
        if p["n"] and p["n"] not in e["p"]: e["p"].append(p["n"])
    for r in q["rw"]:
        if r in I and I[r]["n"] not in e["rw"]: e["rw"].append(I[r]["n"])
sets = []
for s in g["sets"]:
    i = [remap[e["i"]] for e in s["e"] if e.get("i") in remap]
    if i: sets.append({"c": s["c"], "n": s["n"], "i": i})

F = [  # Flame level, survivors, sparks, materials, trophy, shroud minutes, altars, water
 (2, 0, 1, "Resin 5, Penny Bun 5, Bones 5, Shroud Liquid 5, Animal Fur 5", None, 6, 4, 1),
 (3, 2, 5, "Wax 10, Salt 10, Shroud Wood 10, Flintstone 10, Mycelium 25", "Scavenger Matron Helmet", 7, 6, 1),
 (4, 4, 10, "Goo 15, Corrupted Boar Tusk 15, Indigo Plant 15, Amber 15, Copper Ore 15", "Fell Wispwyvern Head", 8, 8, 5),
 (5, 6, 20, "Mint Mushroom Meat 20, Fossilized Bone 20, Ammonia Gland 20, Tin Ore 20, Rooibos 20", "Fell Monstrosity Head", 9, 10, 10),
 (6, 8, 30, "Enshrouded Vulture Talon 30, Saffron 30, Iron Ore 30, Lapislazuli 30, Brittle Shroud Flakes 30", "Fell Sicklescythe Head", 10, 11, 20),
 (7, 10, 30, "Wool 30, Gentian 30, Ice 30, Granite 30, Flammable Goo 30", "Fell Cyclops Head", 11, 12, 30),
 (8, None, 40, "Obsidian 40, Silver Bars 40, Mauveine 40, Wolfsbane 40, Amethyst 40", "Fell Dragon Youngling Head", 12, 13, 40),
 (9, None, 50, "Gold Ore 50, Green Vitriol Dust 30, Passionflower 30, Aquamarine 50, Pearl 30", "Hydrak'Dal Head", 13, 14, 50),
 (10, 16, 60, "Gleam Root Dust 15, Piscine Ivory Dust 10, Drak Blood 30, Shroud Sludge 10, Daylily 30", "Broken Guard Of The North Crown", 14, 15, 50),
 (11, None, 20, "Celestium Bars 10, Moonstone 15, Diamond Dust 20, Ember Carapace 15", "Vorgoth's Bound Essence", 15, 16, 50)]
byname = {}
for k, v in items.items(): byname.setdefault(v["n"].lower(), k)
flame = []
for lv, sv, sp, m, tr, mi, al, wa in F:
    mats = [["Spark", sp]] + [[re.sub(r" \d+$", "", x), int(x.split()[-1])] for x in m.split(", ")] + ([[tr, 1]] if tr else [])
    if lv == 11: mats.append(["Vorgoth's Eye", 1])
    out = []
    for n, q in mats:
        k = byname.get(n.lower())
        if not k: print("flame item not found:", n)
        out.append([k or n, q])
    flame.append({"l": lv, "s": sv, "m": out, "min": mi, "al": al, "w": wa})
halls = [{"n": h["n"], "lv": h["lv"], "x": h["x"], "y": h["y"]} for h in g["halls"]["h"]]

dump = lambda n, o: (OUT / "data" / n).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
dump("items.json", {"groups": GROUPS, "rar": RAR, "items": items})
dump("craft.json", {"stations": stations, "cats": cats, "recipes": recipes})
dump("map.json", {"types": [[n, f] for n, (i, f) in TY.items()], "pts": pts, "regions": regions, "cells": reg["cells"], "gather": gather, "halls": halls})
dump("guide.json", {"people": people, "skills": skills, "quests": list(quests.values()), "sets": sets, "flame": flame, "zones": [40, 80, 120, 160]})

# --- the map picture: drawn here from the terrain heights, coloured by region -------------------
h = np.array(Image.open(RAW / "height.png")).astype(np.float32); S = 2048
h[:314, :302] = 35     # that "island" is where the game keeps dungeon interiors
def up(a, blur=0):
    im = Image.fromarray(a.astype(np.float32)).resize((S, S), Image.BICUBIC)
    return np.array(im)
def blur(a, r):
    lo, hi = a.min(), a.max(); 
    k = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2 * r * r)); k /= k.sum(); r3 = len(k) // 2
    p = np.pad(a, r3, mode="edge")
    p = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, p); return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, p)
H = up(blur(h, 2)); fine = up(h); H = H * .75 + fine * .25
land = 1 / (1 + np.exp(-(up(blur((h > 35.5).astype(np.float32), 1)) - .5) * 14))
PAL = {"Albaneve Summits": (206, 216, 220), "Blackmire": (92, 106, 84), "Cinder's Cradle": (150, 104, 92), "Kindlewastes": (214, 176, 118), "Nomad Highlands": (186, 170, 98),
       "Revelwood": (118, 136, 84), "Springlands": (138, 170, 98), "Veilwater Basin": (98, 158, 136)}
cell = np.array([ord(c) - 49 for c in reg["cells"]]).reshape(80, 80)
wsum = np.zeros((80, 80), np.float32); rgb = np.zeros((80, 80, 3), np.float32)
for i, n in enumerate(reg["names"]):
    m = blur((cell == i).astype(np.float32), 1.3) + blur((cell == i).astype(np.float32), 5) * .02 + 1e-9
    wsum += m; rgb += m[..., None] * np.array(PAL[n], np.float32)
rgb /= wsum[..., None]
base = np.stack([up(rgb[..., c]) for c in range(3)], -1)
gy, gx = np.gradient(H); shade = np.clip(1 + (gx * -1.0 + gy * -1.0) * .55, .55, 1.4)
e = np.clip((H - 35) / 75, 0, 1); base = base * (0.86 + .3 * e)[..., None] * shade[..., None]
cont = np.abs(((H - 35) / 6) % 1 - .5) > .47; base[cont & (land > .9)] *= .9
sea = np.stack([np.full((S, S), v, np.float32) for v in (30, 66, 74)], -1)
glow = up(blur((h > 35.5).astype(np.float32), 9)); sea += (glow[..., None] * np.array([26, 46, 44], np.float32))
img = sea * (1 - land[..., None]) + base * land[..., None]
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT / "img/map.jpg", quality=80, progressive=True)
sh = np.array(Image.open(RAW / "shroud_levels.png")); sh[:314, :302] = 0; Image.fromarray(sh).save(OUT / "img/shroud.png")
print(len(items), "items", len(recipes), "recipes", len(pts), "points", len(skills), "skills", len(quests), "quests"); print(regions); print([s["n"] for s in stations])
